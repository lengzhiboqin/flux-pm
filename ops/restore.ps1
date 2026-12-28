<#
.SYNOPSIS
  从 ops\backup.ps1 生成的备份 zip/目录恢复 PostgreSQL 数据库到指定目标库。

.DESCRIPTION
  - -TargetDatabase 必填；默认拒绝覆盖生产库（flux_pm），必须显式传 -ConfirmProdRestore 并先停 API/Worker。
  - 恢复前校验 dump 的 SHA256；使用 pg_restore --clean --if-exists --single-transaction。
  - 恢复动作使用现有应用账号 flux_pm_app；如果目标库不存在，会用仅本机的 postgres 管理员口令文件建库（OWNER=flux_pm_app）。
  - 恢复后核对 __flux_migrations、admin 账号与备份 manifest 中的全部表计数。
  - 不打印密码/配置内容；推荐先用 ops\drill-restore.ps1 还原到临时库演练。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File ops\restore.ps1 -BackupPath D:\flux-pm-data\backups\flux-pm-backup-20261228-170000.zip -TargetDatabase flux_pm_restore_drill
  powershell -ExecutionPolicy Bypass -File ops\restore.ps1 -BackupPath <zip> -TargetDatabase flux_pm -ConfirmProdRestore
#>
param(
  [Parameter(Mandatory = $true)][string]$BackupPath,
  [Parameter(Mandatory = $true)][string]$TargetDatabase,
  [string]$EnvFile = 'D:\flux-pm\.env.local',
  [string]$PgBin = 'C:\PostgreSQL\16\bin',
  [string]$BackupDir = 'D:\flux-pm-data\backups',
  [string]$AdminPasswordFile = 'D:\flux-pm-data\secrets\postgres-admin-password-5433.txt',
  [switch]$ConfirmProdRestore,
  [switch]$KeepExtracted,
  [switch]$Json
)

$ErrorActionPreference = 'Stop'
$startedAt = Get-Date
$extractDir = $null
$logPath = Join-Path $BackupDir 'restore.log'
$report = [ordered]@{
  ok = $false
  backupPath = $BackupPath
  targetDatabase = $TargetDatabase
  prodDatabase = ''
  startedAt = (Get-Date).ToString('o')
  durationSeconds = 0
  verification = [ordered]@{}
  error = ''
}

function Write-Log([string]$Message) {
  try {
    if (-not (Test-Path -LiteralPath $BackupDir)) { New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null }
    $line = ('{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message)
    Add-Content -LiteralPath $logPath -Value $line -Encoding UTF8
  } catch { }
}

function Say([string]$Message) {
  if (-not $Json) { Write-Host $Message }
}

function Fail([string]$Message, [int]$Code = 1) {
  $script:report.ok = $false
  $script:report.error = $Message
  $script:report.durationSeconds = [math]::Round(((Get-Date) - $script:startedAt).TotalSeconds, 1)
  Write-Log ("FAIL target={0} error={1}" -f $TargetDatabase, $Message)
  if ($Json) { Write-Output (($script:report | ConvertTo-Json -Depth 8)) }
  else { [Console]::Error.WriteLine('恢复失败：' + $Message) }
  exit $Code
}

function Read-EnvFile([string]$Path) {
  $map = @{}
  if (-not (Test-Path -LiteralPath $Path)) { return $map }
  foreach ($raw in (Get-Content -LiteralPath $Path -Encoding UTF8)) {
    $line = $raw.Trim()
    if (-not $line -or $line.StartsWith('#')) { continue }
    if ($line.StartsWith('export ')) { $line = $line.Substring(7).Trim() }
    $idx = $line.IndexOf('=')
    if ($idx -lt 1) { continue }
    $key = $line.Substring(0, $idx).Trim()
    $val = $line.Substring($idx + 1).Trim()
    if ($val.Length -ge 2) {
      $first = $val[0]; $last = $val[$val.Length - 1]
      if (($first -eq '"' -and $last -eq '"') -or ($first -eq "'" -and $last -eq "'")) {
        $val = $val.Substring(1, $val.Length - 2)
      }
    }
    $map[$key] = $val
  }
  return $map
}

function Resolve-DbParams([hashtable]$EnvMap) {
  $url = ''
  if ($EnvMap.ContainsKey('DATABASE_URL')) { $url = [string]$EnvMap['DATABASE_URL'] }
  $hostValue = '127.0.0.1'; $portValue = 5433; $userValue = ''; $passValue = ''; $dbValue = ''
  if ($url) {
    $uri = [System.Uri]$url
    if ($uri.UserInfo) {
      $parts = $uri.UserInfo.Split(':', 2)
      $userValue = [System.Uri]::UnescapeDataString($parts[0])
      if ($parts.Length -gt 1) { $passValue = [System.Uri]::UnescapeDataString($parts[1]) }
    }
    if ($uri.Host) { $hostValue = $uri.Host }
    if ($uri.Port -gt 0) { $portValue = $uri.Port }
    $dbValue = [System.Uri]::UnescapeDataString($uri.AbsolutePath.TrimStart('/'))
  }
  if ($EnvMap.ContainsKey('PGHOST') -and $EnvMap['PGHOST']) { $hostValue = [string]$EnvMap['PGHOST'] }
  if ($EnvMap.ContainsKey('PGPORT') -and $EnvMap['PGPORT']) { $portValue = [int]$EnvMap['PGPORT'] }
  if ($EnvMap.ContainsKey('PGUSER') -and $EnvMap['PGUSER']) { $userValue = [string]$EnvMap['PGUSER'] }
  if ($EnvMap.ContainsKey('PGPASSWORD') -and $EnvMap['PGPASSWORD']) { $passValue = [string]$EnvMap['PGPASSWORD'] }
  if (-not $dbValue -and $EnvMap.ContainsKey('PGDATABASE')) { $dbValue = [string]$EnvMap['PGDATABASE'] }
  return @{ Host = $hostValue; Port = [int]$portValue; User = $userValue; Password = $passValue; Database = $dbValue }
}

function Invoke-Psql([string]$User, [string]$Password, [string]$Db, [string]$Sql, [int]$TimeoutSec = 30) {
  $old = $env:PGPASSWORD
  try {
    $env:PGPASSWORD = $Password
    $out = & $script:psql '-w' '-h' $script:db.Host '-p' ([string]$script:db.Port) '-U' $User '-d' $Db '-At' '-v' 'ON_ERROR_STOP=1' '-c' $Sql 2>&1 | Out-String
    return @{ Code = $LASTEXITCODE; Output = $out.Trim() }
  } finally {
    if ($null -eq $old) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue } else { $env:PGPASSWORD = $old }
  }
}

function Get-AdminPassword([string]$Path) {
  if (-not $Path -or -not (Test-Path -LiteralPath $Path)) { return '' }
  $lines = Get-Content -LiteralPath $Path -Encoding UTF8
  foreach ($line in $lines) {
    if ($line -match '密码[：:]\s*(\S+)\s*$') { return $matches[1] }
  }
  $first = ($lines | Where-Object { $_.Trim() -and -not $_.Trim().StartsWith('#') } | Select-Object -First 1)
  if ($first) { return ([string]$first).Trim() }
  return ''
}

function Get-Sha256([string]$Path) {
  return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
}

try {
  if (-not (Test-Path -LiteralPath $BackupPath)) { throw "备份文件不存在：$BackupPath" }
  if ($TargetDatabase -notmatch '^[A-Za-z0-9_]+$') { throw '目标库名只允许字母、数字、下划线。' }
  if (@('postgres', 'template0', 'template1') -contains $TargetDatabase.ToLowerInvariant()) { throw '不能恢复系统库（postgres/template0/template1）。' }

  $pgRestore = Join-Path $PgBin 'pg_restore.exe'
  $script:psql = Join-Path $PgBin 'psql.exe'
  foreach ($exe in @($pgRestore, $script:psql)) {
    if (-not (Test-Path -LiteralPath $exe)) { throw "找不到 PostgreSQL 工具：$exe" }
  }
  if (-not (Test-Path -LiteralPath $BackupDir)) { New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null }

  $envMap = Read-EnvFile $EnvFile
  $script:db = Resolve-DbParams $envMap
  if (-not $script:db.User -or -not $script:db.Password) { throw "无法从 $EnvFile 解析数据库账号。" }
  if ($script:db.User -notmatch '^[A-Za-z0-9_]+$') { throw '数据库账号名格式异常，无法安全用于建库。' }
  $prodDb = $script:db.Database
  $report.prodDatabase = $prodDb

  if ($TargetDatabase.ToLowerInvariant() -eq $prodDb.ToLowerInvariant()) {
    if (-not $ConfirmProdRestore) {
      Fail ("拒绝覆盖生产库 {0}。如确认要恢复生产库，请先停止 API/Worker 与生产守护，再传 -ConfirmProdRestore 显式确认。演练请用 -TargetDatabase flux_pm_restore_drill。" -f $prodDb) 2
    }
    Say ("[WARN] 正在恢复生产库 {0}！请确认 API/Worker 已停止，恢复完成后重新启动并验证。" -f $prodDb)
    Write-Log ("WARN production restore requested target={0}" -f $TargetDatabase)
  }

  $sourcePath = (Resolve-Path -LiteralPath $BackupPath).Path
  $isZip = $false
  if (Test-Path -LiteralPath $sourcePath -PathType Leaf) {
    if ([System.IO.Path]::GetExtension($sourcePath).ToLowerInvariant() -ne '.zip') { throw '备份路径应为 .zip 文件或包含 manifest.json 的目录。' }
    $isZip = $true
  }

  if ($isZip) {
    $extractDir = Join-Path ([System.IO.Path]::GetTempPath()) ('flux-pm-restore-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Force -Path $extractDir | Out-Null
    Expand-Archive -LiteralPath $sourcePath -DestinationPath $extractDir -Force
    $workDir = $extractDir
  } else {
    $workDir = $sourcePath
  }

  $manifestPath = Join-Path $workDir 'manifest.json'
  if (-not (Test-Path -LiteralPath $manifestPath)) { throw "备份中缺少 manifest.json：$manifestPath" }
  $manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $dumpName = [string]$manifest.dumpFile
  if (-not $dumpName) { $dumpName = ([string]$manifest.database) + '.dump' }
  $dumpPath = Join-Path $workDir $dumpName
  if (-not (Test-Path -LiteralPath $dumpPath)) {
    $dumpCandidates = @(Get-ChildItem -LiteralPath $workDir -Filter '*.dump' -File)
    if ($dumpCandidates.Count -eq 0) { throw "备份中找不到 dump 文件（$dumpName）。" }
    $dumpPath = $dumpCandidates[0].FullName
  }
  $dumpBytes = (Get-Item -LiteralPath $dumpPath).Length
  $dumpSha = Get-Sha256 $dumpPath
  if ($manifest.dumpSha256 -and ($dumpSha -ne ([string]$manifest.dumpSha256).ToLowerInvariant())) {
    throw ("dump 校验失败：manifest SHA256={0}，实际={1}" -f $manifest.dumpSha256, $dumpSha)
  }
  if ($manifest.database -and ([string]$manifest.database).ToLowerInvariant() -ne $TargetDatabase.ToLowerInvariant() -and (-not $Json)) {
    Say ("[info] 备份来源库为 {0}，将恢复到目标库 {1}。" -f $manifest.database, $TargetDatabase)
  }
  Write-Log ("START backup={0} dumpSha256={1} target={2}" -f $sourcePath, $dumpSha, $TargetDatabase)
  Say ("[restore] 备份：{0}" -f $sourcePath)
  Say ("[restore] dump 校验通过（{0} 字节，SHA256 {1}）；目标库：{2}" -f $dumpBytes, $dumpSha.Substring(0, 12), $TargetDatabase)

  # 目标库是否存在 / 所有者检查。
  $existsRes = Invoke-Psql $script:db.User $script:db.Password 'postgres' ("select count(*) from pg_database where datname = '{0}';" -f $TargetDatabase.ToLowerInvariant())
  if ($existsRes.Code -ne 0) { throw ("连接 PostgreSQL 检查目标库失败：{0}" -f $existsRes.Output) }
  $targetExists = ([int]$existsRes.Output) -gt 0
  $createdDatabase = $false
  $adminPass = ''

  if ($targetExists) {
    $ownerRes = Invoke-Psql $script:db.User $script:db.Password 'postgres' ("select pg_get_userbyid(datdba) from pg_database where datname = '{0}';" -f $TargetDatabase.ToLowerInvariant())
    if ($ownerRes.Code -ne 0) { throw ("读取目标库所有者失败：{0}" -f $ownerRes.Output) }
    $owner = $ownerRes.Output.Trim()
    if ($owner -ne $script:db.User) {
      throw ("目标库 {0} 的所有者是 {1}，不是当前应用账号 {2}；为避免误操作已拒绝。请改用应用账号拥有的库或先由管理员调整所有者。" -f $TargetDatabase, $owner, $script:db.User)
    }
    $connRes = Invoke-Psql $script:db.User $script:db.Password 'postgres' ("select count(*) from pg_stat_activity where datname = '{0}' and pid <> pg_backend_pid();" -f $TargetDatabase.ToLowerInvariant())
    if ($connRes.Code -eq 0 -and [int]$connRes.Output -gt 0) {
      Say ("[WARN] 目标库 {0} 当前还有 {1} 个其他连接；如果恢复被阻塞或失败，请先停止连接该库的 API/Worker。" -f $TargetDatabase, $connRes.Output)
    }
  } else {
    $adminPass = Get-AdminPassword $AdminPasswordFile
    if (-not $adminPass) {
  throw ("目标库 {0} 不存在，且应用账号 {1} 没有 CREATEDB 权限。需要提供本机 postgres 管理员口令文件（-AdminPasswordFile，默认 D:\flux-pm-data\secrets\postgres-admin-password-5433.txt）来创建 OWNER={1} 的空库。" -f $TargetDatabase, $script:db.User)
    }
    $adminCheck = Invoke-Psql 'postgres' $adminPass 'postgres' 'select 1;'
    if ($adminCheck.Code -ne 0) { throw 'postgres 管理员口令无法连接 5433 实例，无法创建目标库；请检查 -AdminPasswordFile。' }
    $createRes = Invoke-Psql 'postgres' $adminPass 'postgres' ("CREATE DATABASE ""{0}"" OWNER ""{1}"" ENCODING 'UTF8';" -f $TargetDatabase, $script:db.User)
    if ($createRes.Code -ne 0) { throw ("创建目标库 {0} 失败：{1}" -f $TargetDatabase, $createRes.Output) }
    $createdDatabase = $true
    Say ("[restore] 已创建空目标库 {0}（OWNER={1}）。" -f $TargetDatabase, $script:db.User)
  }

  $restoreStart = Get-Date
  $oldPass = $env:PGPASSWORD
  $restoreOut = ''
  $restoreCode = 1
  try {
    $env:PGPASSWORD = $script:db.Password
    $restoreOut = (& $pgRestore '--clean' '--if-exists' '--no-owner' '--no-privileges' '--single-transaction' '--exit-on-error' ('--host=' + $script:db.Host) ('--port=' + [string]$script:db.Port) ('--username=' + $script:db.User) ('--dbname=' + $TargetDatabase) $dumpPath 2>&1 | Out-String)
    $restoreCode = $LASTEXITCODE
  } finally {
    if ($null -eq $oldPass) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue } else { $env:PGPASSWORD = $oldPass }
  }
  if ($restoreCode -ne 0) {
    $tail = (($restoreOut -split "`r?`n") | Where-Object { $_.Trim() } | Select-Object -Last 12) -join "`n"
    if ($createdDatabase -and $adminPass) {
      Invoke-Psql 'postgres' $adminPass 'postgres' ("DROP DATABASE IF EXISTS ""{0}"" WITH (FORCE);" -f $TargetDatabase) | Out-Null
    }
    throw ("pg_restore 失败（exit={0}）：`n{1}" -f $restoreCode, $tail)
  }
  $restoreSeconds = [math]::Round(((Get-Date) - $restoreStart).TotalSeconds, 1)

  # 恢复后核对。
  $verify = [ordered]@{}
  $verifyFailures = @()
  $tblRes = Invoke-Psql $script:db.User $script:db.Password $TargetDatabase "select tablename from pg_tables where schemaname='public' order by tablename;"
  if ($tblRes.Code -ne 0) { throw ("恢复后读取目标库表清单失败：{0}" -f $tblRes.Output) }
  $restoredTables = @($tblRes.Output -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  $restoredCounts = [ordered]@{}
  foreach ($tbl in $restoredTables) {
    if ($tbl -notmatch '^[A-Za-z0-9_]+$') { continue }
    $cRes = Invoke-Psql $script:db.User $script:db.Password $TargetDatabase ("select count(*) from public." + '"' + $tbl + '"' + ";")
    if ($cRes.Code -ne 0) { throw ("恢复后统计表 {0} 失败：{1}" -f $tbl, $cRes.Output) }
    $restoredCounts[$tbl] = [int]$cRes.Output
  }
  $verify.tableCounts = $restoredCounts
  $migrations = if ($restoredCounts.Contains('__flux_migrations')) { $restoredCounts['__flux_migrations'] } else { 0 }
  $verify.migrations = $migrations
  if ($migrations -le 0) { $verifyFailures += '目标库缺少 __flux_migrations 记录' }

  $adminCount = 0
  if ($restoredCounts.Contains('users')) {
    $aRes = Invoke-Psql $script:db.User $script:db.Password $TargetDatabase "select count(*) from public.users where role = 'admin' and disabled = false;"
    if ($aRes.Code -eq 0) { $adminCount = [int]$aRes.Output } else { $verifyFailures += '无法核对 admin 账号' }
  }
  $verify.adminUsers = $adminCount
  if (($restoredCounts.Contains('users')) -and ($restoredCounts['users'] -gt 0) -and ($adminCount -le 0)) {
    $verifyFailures += '目标库有用户但没有可用 admin 账号'
  }

  if ($manifest.tableCounts) {
    foreach ($prop in $manifest.tableCounts.PSObject.Properties) {
      $expected = [int]$prop.Value
      $actual = if ($restoredCounts.Contains($prop.Name)) { [int]$restoredCounts[$prop.Name] } else { -1 }
      if ($actual -ne $expected) {
        $verifyFailures += ("表 {0} 计数不一致：manifest={1}，恢复后={2}" -f $prop.Name, $expected, $actual)
      }
    }
  }
  $verify.mismatches = $verifyFailures
  $verify.ok = ($verifyFailures.Count -eq 0)
  $report.verification = $verify
  $report.backupDatabase = [string]$manifest.database
  $report.dumpSha256 = $dumpSha
  $report.restoreSeconds = $restoreSeconds
  $report.createdDatabase = $createdDatabase

  if ($verifyFailures.Count -gt 0) {
    if ($createdDatabase -and $adminPass) {
      Invoke-Psql 'postgres' $adminPass 'postgres' ("DROP DATABASE IF EXISTS ""{0}"" WITH (FORCE);" -f $TargetDatabase) | Out-Null
      Write-Log ("WARN dropped created target {0} after verification failure" -f $TargetDatabase)
    }
    throw ("恢复后核对失败：{0}" -f ($verifyFailures -join '; '))
  }

  $duration = [math]::Round(((Get-Date) - $startedAt).TotalSeconds, 1)
  $report.ok = $true
  $report.durationSeconds = $duration
  $report.generatedAt = (Get-Date).ToString('o')
  Write-Log ("OK target={0} backup={1} duration={2}s restore={3}s tables={4} migrations={5} adminUsers={6}" -f $TargetDatabase, $sourcePath, $duration, $restoreSeconds, $restoredTables.Count, $migrations, $adminCount)
  Say ("[OK] 恢复完成：目标库 {0}；耗时 {1}s（其中 pg_restore {2}s）；表 {3} 张；迁移记录 {4} 条；admin {5} 个；核对与 manifest 一致。" -f $TargetDatabase, $duration, $restoreSeconds, $restoredTables.Count, $migrations, $adminCount)
  if ($Json) { Write-Output (($report | ConvertTo-Json -Depth 8)) }
  exit 0
} catch {
  $msg = $_.Exception.Message
  if (-not $report.error) {
    $report.ok = $false
    $report.error = $msg
    $report.durationSeconds = [math]::Round(((Get-Date) - $startedAt).TotalSeconds, 1)
    Write-Log ("FAIL target={0} error={1}" -f $TargetDatabase, $msg)
  }
  if ($Json) { Write-Output (($report | ConvertTo-Json -Depth 8)) }
  else { [Console]::Error.WriteLine('恢复失败：' + $msg) }
  exit 1
} finally {
  if ($extractDir -and (Test-Path -LiteralPath $extractDir) -and (-not $KeepExtracted)) {
    Remove-Item -LiteralPath $extractDir -Recurse -Force -ErrorAction SilentlyContinue
  }
}

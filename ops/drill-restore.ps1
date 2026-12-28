<#
.SYNOPSIS
  恢复演练：把最新（或指定）备份还原到临时库，核对表计数/迁移/admin，然后删除临时库。

.DESCRIPTION
  - 默认使用 D:\flux-pm-data\backups 下最新的 flux-pm-backup-*.zip。
  - 还原目标默认 flux_pm_restore_drill；脚本强制禁止把临时库名设成生产库（flux_pm）。
  - 不连接/不修改生产库；核对恢复后的全部表计数与备份 manifest 是否一致。
  - 记录耗时（目标 < 30 分钟）与结果到 backups\restore-drill.log 和 restore-drill-latest.json。
  - 演练结束后 DROP 临时库（除非显式 -KeepDatabase）。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File ops\drill-restore.ps1
  powershell -ExecutionPolicy Bypass -File ops\drill-restore.ps1 -BackupPath D:\flux-pm-data\backups\flux-pm-backup-20261228-170000.zip
#>
param(
  [string]$BackupPath = '',
  [string]$DrillDatabase = 'flux_pm_restore_drill',
  [string]$BackupDir = 'D:\flux-pm-data\backups',
  [string]$EnvFile = 'D:\flux-pm\.env.local',
  [string]$PgBin = 'C:\PostgreSQL\16\bin',
  [string]$AdminPasswordFile = 'D:\flux-pm-data\secrets\postgres-admin-password-5433.txt',
  [switch]$KeepDatabase,
  [string]$ReportPath = '',
  [switch]$Json
)

$ErrorActionPreference = 'Stop'
$startedAt = Get-Date
$logPath = Join-Path $BackupDir 'restore-drill.log'
if (-not $ReportPath) { $ReportPath = Join-Path $BackupDir 'restore-drill-latest.json' }
$report = [ordered]@{
  ok = $false
  startedAt = (Get-Date).ToString('o')
  drillDatabase = $DrillDatabase
  backupPath = ''
  backupSha256 = ''
  backupCreatedAt = ''
  backupDatabase = ''
  elapsedSeconds = 0
  withinTarget30Min = $false
  dropped = $false
  verification = [ordered]@{}
  error = ''
}

function Write-Log([string]$Message) {
  try {
    if (-not (Test-Path -LiteralPath $BackupDir)) { New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null }
    Add-Content -LiteralPath $logPath -Value (('{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message)) -Encoding UTF8
  } catch { }
}

function Say([string]$Message) { if (-not $Json) { Write-Host $Message } }

function Fail([string]$Message, [int]$Code = 1) {
  $script:report.ok = $false
  $script:report.error = $Message
  $script:report.elapsedSeconds = [math]::Round(((Get-Date) - $script:startedAt).TotalSeconds, 1)
  Write-Log ("FAIL drill={0} error={1}" -f $DrillDatabase, $Message)
  if ($Json) { Write-Output (($script:report | ConvertTo-Json -Depth 8)) }
  else { [Console]::Error.WriteLine('恢复演练失败：' + $Message) }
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
      if (($first -eq '"' -and $last -eq '"') -or ($first -eq "'" -and $last -eq "'")) { $val = $val.Substring(1, $val.Length - 2) }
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

function Invoke-Psql([string]$User, [string]$Password, [string]$Db, [string]$Sql) {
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

function Get-Sha256([string]$Path) { return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() }

function Read-ManifestFromZip([string]$ZipPath) {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zip = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
  try {
    $entry = $zip.Entries | Where-Object { $_.FullName.Replace('\', '/') -eq 'manifest.json' } | Select-Object -First 1
    if (-not $entry) { throw '备份 zip 缺少 manifest.json。' }
    $reader = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
    try { $text = $reader.ReadToEnd() } finally { $reader.Dispose() }
    return ($text | ConvertFrom-Json)
  } finally {
    $zip.Dispose()
  }
}

function Read-ManifestFromDir([string]$DirPath) {
  $p = Join-Path $DirPath 'manifest.json'
  if (-not (Test-Path -LiteralPath $p)) { throw "备份目录缺少 manifest.json：$p" }
  return (Get-Content -LiteralPath $p -Raw -Encoding UTF8 | ConvertFrom-Json)
}

$adminPass = ''
try {
  if (-not (Test-Path -LiteralPath $BackupDir)) { New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null }
  $envMap = Read-EnvFile $EnvFile
  $script:db = Resolve-DbParams $envMap
  if (-not $script:db.User -or -not $script:db.Password) { throw "无法从 $EnvFile 解析数据库账号。" }
  $prodDb = $script:db.Database
  if ($DrillDatabase -notmatch '^[A-Za-z0-9_]+$') { throw '临时库名只允许字母、数字、下划线。' }
  if ($DrillDatabase.ToLowerInvariant() -eq $prodDb.ToLowerInvariant() -or $DrillDatabase -match '^flux_pm$') {
    throw ("恢复演练禁止使用生产库名（{0}）；请使用临时库名，如 flux_pm_restore_drill。" -f $DrillDatabase)
  }
  if (@('postgres', 'template0', 'template1') -contains $DrillDatabase.ToLowerInvariant()) { throw '不能使用系统库作为演练临时库。' }

  $script:psql = Join-Path $PgBin 'psql.exe'
  $pgRestoreExe = Join-Path $PgBin 'pg_restore.exe'
  foreach ($exe in @($script:psql, $pgRestoreExe)) { if (-not (Test-Path -LiteralPath $exe)) { throw "找不到 PostgreSQL 工具：$exe" } }
  $restoreScript = Join-Path $PSScriptRoot 'restore.ps1'
  if (-not (Test-Path -LiteralPath $restoreScript)) { throw "找不到恢复脚本：$restoreScript" }

  if (-not $BackupPath) {
    $latest = Get-ChildItem -LiteralPath $BackupDir -Filter 'flux-pm-backup-*.zip' -File | Sort-Object Name -Descending | Select-Object -First 1
    if (-not $latest) { throw "备份目录 $BackupDir 中没有 flux-pm-backup-*.zip，请先运行 ops\backup.ps1。" }
    $BackupPath = $latest.FullName
  }
  if (-not (Test-Path -LiteralPath $BackupPath)) { throw "备份路径不存在：$BackupPath" }
  $backupFull = (Resolve-Path -LiteralPath $BackupPath).Path
  $report.backupPath = $backupFull

  $manifest = $null
  if (Test-Path -LiteralPath $backupFull -PathType Leaf) {
    if ([System.IO.Path]::GetExtension($backupFull).ToLowerInvariant() -ne '.zip') { throw '备份文件应为 .zip（或传备份目录路径）。' }
    $report.backupSha256 = Get-Sha256 $backupFull
    $sidecar = $backupFull + '.sha256'
    if (Test-Path -LiteralPath $sidecar) {
      $expected = ((Get-Content -LiteralPath $sidecar -Encoding UTF8 | Select-Object -First 1) -split '\s+')[0].Trim().ToLowerInvariant()
      if ($expected -and ($expected -ne $report.backupSha256)) { throw ("备份 zip 校验失败：sidecar={0}，实际={1}" -f $expected, $report.backupSha256) }
    }
    $manifest = Read-ManifestFromZip $backupFull
  } else {
    $manifest = Read-ManifestFromDir $backupFull
    $report.backupSha256 = ''
  }
  $report.backupCreatedAt = [string]$manifest.createdAt
  $report.backupDatabase = [string]$manifest.database
  $manifestCounts = [ordered]@{}
  if ($manifest.tableCounts) {
    foreach ($prop in $manifest.tableCounts.PSObject.Properties) { $manifestCounts[$prop.Name] = [int]$prop.Value }
  }
  if ($manifestCounts.Count -eq 0) { throw '备份 manifest 缺少 tableCounts，无法核对恢复完整性。' }

  $adminPass = Get-AdminPassword $AdminPasswordFile
  if (-not $adminPass) { throw "需要本机 postgres 管理员口令文件来创建/清理演练临时库：$AdminPasswordFile" }
  $adminCheck = Invoke-Psql 'postgres' $adminPass 'postgres' 'select 1;'
  if ($adminCheck.Code -ne 0) { throw 'postgres 管理员口令无法连接 5433 实例（请检查 -AdminPasswordFile）。' }

  Say ("[drill] 备份：{0}" -f $backupFull)
  Say ("[drill] 备份时刻 {0}，来源库 {1}；演练临时库 {2}（生产库 {3} 不会被连接或修改）" -f $manifest.createdAt, $manifest.database, $DrillDatabase, $prodDb)

  $preExists = Invoke-Psql $script:db.User $script:db.Password 'postgres' ("select count(*) from pg_database where datname = '{0}';" -f $DrillDatabase.ToLowerInvariant())
  if ($preExists.Code -eq 0 -and [int]$preExists.Output -gt 0) {
    $dropPre = Invoke-Psql 'postgres' $adminPass 'postgres' ("DROP DATABASE IF EXISTS ""{0}"" WITH (FORCE);" -f $DrillDatabase)
    if ($dropPre.Code -ne 0) { throw ("清理已有演练临时库 {0} 失败：{1}" -f $DrillDatabase, $dropPre.Output) }
    Say ("[drill] 已清理上次残留的临时库 {0}" -f $DrillDatabase)
  }

  $restoreStart = Get-Date
  $psArgs = @(
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $restoreScript,
    '-BackupPath', $backupFull,
    '-TargetDatabase', $DrillDatabase,
    '-EnvFile', $EnvFile,
    '-PgBin', $PgBin,
    '-BackupDir', $BackupDir,
    '-AdminPasswordFile', $AdminPasswordFile
  )
  $restoreOut = (& powershell.exe @psArgs 2>&1 | Out-String)
  $restoreCode = $LASTEXITCODE
  $restoreSeconds = [math]::Round(((Get-Date) - $restoreStart).TotalSeconds, 1)
  if ($restoreCode -ne 0) {
    $tail = (($restoreOut -split "`r?`n") | Where-Object { $_.Trim() } | Select-Object -Last 10) -join "`n"
    throw ("restore.ps1 执行失败（exit={0}）：`n{1}" -f $restoreCode, $tail)
  }
  $report.restoreSeconds = $restoreSeconds

  # 独立核对恢复后的关键表与 manifest。
  $restoredCounts = [ordered]@{}
  $tblRes = Invoke-Psql $script:db.User $script:db.Password $DrillDatabase "select tablename from pg_tables where schemaname='public' order by tablename;"
  if ($tblRes.Code -ne 0) { throw ("读取演练库表清单失败：{0}" -f $tblRes.Output) }
  $tables = @($tblRes.Output -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  foreach ($tbl in $tables) {
    if ($tbl -notmatch '^[A-Za-z0-9_]+$') { continue }
    $cRes = Invoke-Psql $script:db.User $script:db.Password $DrillDatabase ("select count(*) from public." + '"' + $tbl + '"' + ";")
    if ($cRes.Code -ne 0) { throw ("统计演练库表 {0} 失败：{1}" -f $tbl, $cRes.Output) }
    $restoredCounts[$tbl] = [int]$cRes.Output
  }
  $mismatches = @()
  foreach ($key in $manifestCounts.Keys) {
    $actual = if ($restoredCounts.Contains($key)) { [int]$restoredCounts[$key] } else { -1 }
    if ($actual -ne $manifestCounts[$key]) { $mismatches += ("{0}: manifest={1}, restored={2}" -f $key, $manifestCounts[$key], $actual) }
  }
  foreach ($key in $restoredCounts.Keys) {
    if (-not $manifestCounts.Contains($key)) { $mismatches += ("{0}: manifest 中不存在，restored={1}" -f $key, $restoredCounts[$key]) }
  }
  $adminRes = Invoke-Psql $script:db.User $script:db.Password $DrillDatabase "select count(*) from public.users where role = 'admin' and disabled = false;"
  $adminCount = if ($adminRes.Code -eq 0) { [int]$adminRes.Output } else { 0 }
  $migrations = if ($restoredCounts.Contains('__flux_migrations')) { [int]$restoredCounts['__flux_migrations'] } else { 0 }
  if ($migrations -le 0) { $mismatches += '__flux_migrations 为空' }
  if ($manifestCounts.Contains('users') -and $manifestCounts['users'] -gt 0 -and $adminCount -le 0) { $mismatches += '缺少可用 admin 账号' }

  $report.verification = [ordered]@{
    manifestTableCounts = $manifestCounts
    restoredTableCounts = $restoredCounts
    migrations = $migrations
    adminUsers = $adminCount
    mismatches = $mismatches
    ok = ($mismatches.Count -eq 0)
  }

  if ($mismatches.Count -gt 0) { throw ("恢复演练核对不一致：" + ($mismatches -join '; ')) }

  if (-not $KeepDatabase) {
    $dropRes = Invoke-Psql 'postgres' $adminPass 'postgres' ("DROP DATABASE IF EXISTS ""{0}"" WITH (FORCE);" -f $DrillDatabase)
    if ($dropRes.Code -ne 0) { throw ("删除演练临时库 {0} 失败：{1}" -f $DrillDatabase, $dropRes.Output) }
    $existsAfter = Invoke-Psql $script:db.User $script:db.Password 'postgres' ("select count(*) from pg_database where datname = '{0}';" -f $DrillDatabase.ToLowerInvariant())
    if ($existsAfter.Code -ne 0 -or [int]$existsAfter.Output -ne 0) { throw '演练临时库删除后仍然存在，请人工检查。' }
    $report.dropped = $true
  } else {
    $report.dropped = $false
  }

  $elapsed = [math]::Round(((Get-Date) - $startedAt).TotalSeconds, 1)
  $report.elapsedSeconds = $elapsed
  $report.withinTarget30Min = ($elapsed -lt 1800)
  $report.ok = $true
  $report.finishedAt = (Get-Date).ToString('o')

  $jsonText = ($report | ConvertTo-Json -Depth 10)
  $enc = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($ReportPath, $jsonText + "`n", $enc)

  Write-Log ("OK backup={0} drill={1} elapsed={2}s restore={3}s tables={4} migrations={5} adminUsers={6} dropped={7} report={8}" -f $backupFull, $DrillDatabase, $elapsed, $restoreSeconds, $tables.Count, $migrations, $adminCount, $report.dropped, $ReportPath)
  Say ("[OK] 恢复演练通过：{0} 秒（目标 < 1800 秒）；临时库 {1}；表 {2} 张；迁移 {3} 条；admin {4} 个；与备份 manifest 计数完全一致；临时库已删除={5}。" -f $elapsed, $DrillDatabase, $tables.Count, $migrations, $adminCount, $report.dropped)
  Say ("[OK] 演练报告：{0}" -f $ReportPath)
  if ($Json) { Write-Output $jsonText }
  exit 0
} catch {
  $msg = $_.Exception.Message
  $report.ok = $false
  $report.error = $msg
  $report.elapsedSeconds = [math]::Round(((Get-Date) - $script:startedAt).TotalSeconds, 1)
  Write-Log ("FAIL drill={0} error={1}" -f $DrillDatabase, $msg)
  if ($adminPass) {
    try { Invoke-Psql 'postgres' $adminPass 'postgres' ("DROP DATABASE IF EXISTS ""{0}"" WITH (FORCE);" -f $DrillDatabase) | Out-Null } catch { }
  }
  if ($Json) { Write-Output (($report | ConvertTo-Json -Depth 10)) }
  else { [Console]::Error.WriteLine('恢复演练失败：' + $msg) }
  exit 1
}

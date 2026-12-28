<#
.SYNOPSIS
  备份 flux-pm PostgreSQL 数据库（pg_dump 自定义格式）并打包为 zip。

.DESCRIPTION
  - 默认备份真实库 flux_pm（读取 D:\flux-pm\.env.local 的 DATABASE_URL；不打印密码）。
  - 输出到 D:\flux-pm-data\backups\flux-pm-backup-YYYYMMDD-HHMMSS.zip，内含：
      <database>.dump、config/.env.local、config/prod.env（如存在）、manifest.json
  - 同步生成 .zip.sha256；写 backups\backup.log；默认保留最近 14 份。
  - 带并发锁；失败以非零退出码结束。
  - 备份 zip 内含本机配置（可能含密钥），只允许保存在本机管理员目录，不要提交 Git/外传。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File ops\backup.ps1
  powershell -ExecutionPolicy Bypass -File ops\backup.ps1 -Database flux_pm_test -BackupDir D:\flux-pm-data\prod-stage6-test\backups
#>
param(
  [string]$Database = '',
  [string]$BackupDir = 'D:\flux-pm-data\backups',
  [string]$EnvFile = 'D:\flux-pm\.env.local',
  [string]$AppRoot = 'D:\flux-pm',
  [string]$ProdEnvFile = '',
  [int]$Keep = 14,
  [string]$PgBin = 'C:\PostgreSQL\16\bin',
  [switch]$PassThru
)

$ErrorActionPreference = 'Stop'
$script:StartedAt = Get-Date
$script:LogFile = Join-Path $BackupDir 'backup.log'

function Write-Log([string]$Message) {
  try {
    if (-not (Test-Path -LiteralPath $BackupDir)) {
      New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
    }
    $line = ('{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message)
    Add-Content -LiteralPath $script:LogFile -Value $line -Encoding UTF8
  } catch {
    # 日志写失败不影响主流程判断，但输出到控制台。
    Write-Host ('[backup] ' + $Message)
  }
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
      $first = $val[0]
      $last = $val[$val.Length - 1]
      if (($first -eq '"' -and $last -eq '"') -or ($first -eq "'" -and $last -eq "'")) {
        $val = $val.Substring(1, $val.Length - 2)
      }
    }
    $map[$key] = $val
  }
  return $map
}

function Resolve-DbParams([hashtable]$EnvMap, [string]$OverrideDatabase) {
  $url = ''
  if ($EnvMap.ContainsKey('DATABASE_URL')) { $url = [string]$EnvMap['DATABASE_URL'] }
  $hostValue = '127.0.0.1'
  $portValue = 5433
  $userValue = ''
  $passValue = ''
  $dbValue = ''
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
  if ($OverrideDatabase) { $dbValue = $OverrideDatabase }
  if (-not $hostValue -or -not $userValue -or -not $passValue -or -not $dbValue) {
    throw "无法从 $EnvFile 解析数据库连接参数（需要 DATABASE_URL 或 PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE）。"
  }
  return @{
    Host = $hostValue
    Port = [int]$portValue
    User = $userValue
    Password = $passValue
    Database = $dbValue
  }
}

function Invoke-WithPgPassword([string]$Password, [scriptblock]$Action) {
  $old = $env:PGPASSWORD
  try {
    $env:PGPASSWORD = $Password
    & $Action
  } finally {
    if ($null -eq $old) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
    else { $env:PGPASSWORD = $old }
  }
}

function Get-Sha256([string]$Path) {
  return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
}

function Write-Utf8NoBom([string]$Path, [string]$Text) {
  $enc = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, $Text, $enc)
}

$result = $null
$lockStream = $null
$lockPath = Join-Path $BackupDir 'backup.lock'
$stageDir = $null
$tempDump = $null

try {
  if ($Keep -lt 1) { throw '保留份数 -Keep 至少为 1。' }
  if ($Database -and ($Database -notmatch '^[A-Za-z0-9_]+$')) { throw '数据库名只允许字母、数字、下划线。' }
  New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

  # 并发锁：同一时间只允许一个备份进程。
  try {
    $lockStream = [System.IO.File]::Open($lockPath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None)
    $lockInfo = [System.Text.Encoding]::UTF8.GetBytes(("pid={0} startedAt={1}`n" -f $PID, (Get-Date).ToString('o')))
    $lockStream.Write($lockInfo, 0, $lockInfo.Length)
    $lockStream.Flush()
  } catch {
    Write-Log ('FAIL cannot acquire lock (another backup may be running): lock=' + $lockPath)
    [Console]::Error.WriteLine('已有备份正在运行（锁文件：' + $lockPath + '）。如果确认没有备份进程，请人工检查后删除该锁文件再重试。')
    exit 1
  }

  $db = Resolve-DbParams (Read-EnvFile $EnvFile) $Database
  $dbName = $db.Database
  $pgDump = Join-Path $PgBin 'pg_dump.exe'
  $pgRestore = Join-Path $PgBin 'pg_restore.exe'
  $psql = Join-Path $PgBin 'psql.exe'
  foreach ($exe in @($pgDump, $pgRestore, $psql)) {
    if (-not (Test-Path -LiteralPath $exe)) { throw "找不到 PostgreSQL 工具：$exe（请检查 -PgBin）。" }
  }

  $timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  $baseName = "flux-pm-backup-$timestamp"
  $zipPath = Join-Path $BackupDir ($baseName + '.zip')
  $shaPath = $zipPath + '.sha256'
  $stageDir = Join-Path $BackupDir ('.staging-' + $baseName)
  $tempDump = Join-Path $stageDir ($dbName + '.dump')
  $configDir = Join-Path $stageDir 'config'
  New-Item -ItemType Directory -Force -Path $configDir | Out-Null

  Write-Log ("START database={0} host={1}:{2} backupDir={3}" -f $dbName, $db.Host, $db.Port, $BackupDir)
  Write-Host ("[backup] 开始备份数据库 {0} -> {1}" -f $dbName, $zipPath)

  $dumpArgs = @(
    '--format=custom',
    '--no-owner',
    '--no-privileges',
    '--compress=6',
    ('--file=' + $tempDump),
    ('--host=' + $db.Host),
    ('--port=' + [string]$db.Port),
    ('--username=' + $db.User),
    ('--dbname=' + $dbName)
  )
  $dumpOutput = $null
  $dumpCode = 1
  Invoke-WithPgPassword $db.Password {
    $script:dumpOutput = (& $pgDump @dumpArgs 2>&1 | Out-String)
    $script:dumpCode = $LASTEXITCODE
  }
  if ($dumpCode -ne 0 -or -not (Test-Path -LiteralPath $tempDump)) {
    throw ("pg_dump 失败（exit={0}）：{1}" -f $dumpCode, ($dumpOutput.Trim()))
  }
  $dumpBytes = (Get-Item -LiteralPath $tempDump).Length
  if ($dumpBytes -le 0) { throw 'pg_dump 生成的 dump 文件为空。' }
  $dumpSha = Get-Sha256 $tempDump

  $tocOutput = $null
  $tocCode = 1
  Invoke-WithPgPassword $db.Password {
    $script:tocOutput = (& $pgRestore '--list' $tempDump 2>&1 | Out-String)
    $script:tocCode = $LASTEXITCODE
  }
  if ($tocCode -ne 0) { throw ("pg_restore --list 校验失败（exit={0}）：{1}" -f $tocCode, ($tocOutput.Trim())) }
  $tocEntries = @($tocOutput -split "`r?`n" | Where-Object { $_.Trim() -and -not $_.TrimStart().StartsWith(';') }).Count

  # 备份时刻的只读表计数（用于恢复演练精确核对，不涉及数据内容）。
  $tableCounts = [ordered]@{}
  $tableListOutput = $null
  $tableListCode = 1
  Invoke-WithPgPassword $db.Password {
    $script:tableListOutput = (& $psql '-w' '-h' $db.Host '-p' ([string]$db.Port) '-U' $db.User '-d' $dbName '-At' '-c' "select tablename from pg_tables where schemaname='public' order by tablename;" 2>&1 | Out-String)
    $script:tableListCode = $LASTEXITCODE
  }
  if ($tableListCode -ne 0) { throw ("读取源库表清单失败（exit={0}）：{1}" -f $tableListCode, ($tableListOutput.Trim())) }
  foreach ($tbl in ($tableListOutput -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object { $_ -and ($_ -match '^[A-Za-z0-9_]+$') })) {
    $countText = ''
    $countCode = 1
    Invoke-WithPgPassword $db.Password {
      $script:countText = (& $psql '-w' '-h' $db.Host '-p' ([string]$db.Port) '-U' $db.User '-d' $dbName '-At' '-c' ("select count(*) from public." + '"' + $tbl + '"' + ";") 2>&1 | Out-String)
      $script:countCode = $LASTEXITCODE
    }
    if ($countCode -ne 0) { throw ("读取源库表 $tbl 计数失败：$countText") }
    $tableCounts[$tbl] = [int]$countText.Trim()
  }

  # 配置副本（仅本机保存；zip 内含密钥，不要外传/提交）。
  Copy-Item -LiteralPath $EnvFile -Destination (Join-Path $configDir '.env.local') -Force
  $copiedConfigFiles = @('config/.env.local')
  $prodEnvResolved = $ProdEnvFile
  if (-not $prodEnvResolved) {
    $defaultProdEnv = 'D:\flux-pm-data\prod\prod.env'
    if (Test-Path -LiteralPath $defaultProdEnv) { $prodEnvResolved = $defaultProdEnv }
  }
  if ($prodEnvResolved -and (Test-Path -LiteralPath $prodEnvResolved)) {
    Copy-Item -LiteralPath $prodEnvResolved -Destination (Join-Path $configDir 'prod.env') -Force
    $copiedConfigFiles += 'config/prod.env'
  }

  $appVersion = ''
  $pkgPath = Join-Path $AppRoot 'package.json'
  if (Test-Path -LiteralPath $pkgPath) {
    try { $appVersion = [string]((Get-Content -LiteralPath $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json).version) } catch { $appVersion = '' }
  }
  $gitCommit = ''
  $gitBranch = ''
  $gitDirty = $false
  try {
    $gitCommit = (& git -C $AppRoot rev-parse HEAD 2>$null | Out-String).Trim()
    $gitBranch = (& git -C $AppRoot rev-parse --abbrev-ref HEAD 2>$null | Out-String).Trim()
    $dirtyText = (& git -C $AppRoot status --porcelain 2>$null | Out-String)
    $gitDirty = [bool]($dirtyText.Trim())
  } catch { }

  $createdAt = (Get-Date).ToString('o')
  $files = @(
    [ordered]@{ path = ($dbName + '.dump'); bytes = $dumpBytes; sha256 = $dumpSha },
    [ordered]@{ path = 'config/.env.local'; bytes = (Get-Item -LiteralPath (Join-Path $configDir '.env.local')).Length; sha256 = (Get-Sha256 (Join-Path $configDir '.env.local')) }
  )
  if ($copiedConfigFiles -contains 'config/prod.env') {
    $files += [ordered]@{ path = 'config/prod.env'; bytes = (Get-Item -LiteralPath (Join-Path $configDir 'prod.env')).Length; sha256 = (Get-Sha256 (Join-Path $configDir 'prod.env')) }
  }

  $manifest = [ordered]@{
    schemaVersion = 1
    product = 'flux-pm'
    appVersion = $appVersion
    createdAt = $createdAt
    createdAtLocal = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')
    host = $env:COMPUTERNAME
    database = $dbName
    sourceServer = ("{0}:{1}" -f $db.Host, $db.Port)
    dumpFile = ($dbName + '.dump')
    dumpBytes = $dumpBytes
    dumpSha256 = $dumpSha
    tocEntries = $tocEntries
    tableCounts = $tableCounts
    configFiles = $copiedConfigFiles
    gitCommit = $gitCommit
    gitBranch = $gitBranch
    gitDirty = $gitDirty
    files = $files
    retention = [ordered]@{ keep = $Keep; backupDir = $BackupDir }
    archiveFile = ($baseName + '.zip')
    archiveSha256File = ($baseName + '.zip.sha256')
    sensitive = '本备份包含 config/.env.local（可能含数据库密码/Gitee Token/模型密钥等），仅允许保存在本机管理员目录；不要提交 Git、不要外传或打印内容。'
    restoreHint = '使用 ops\restore.ps1 -BackupPath <zip> -TargetDatabase <临时库> 恢复；演练见 ops\drill-restore.ps1。'
  }
  $manifestPath = Join-Path $stageDir 'manifest.json'
  Write-Utf8NoBom $manifestPath (($manifest | ConvertTo-Json -Depth 8) + "`n")

  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  Compress-Archive -Path (Join-Path $stageDir '*') -DestinationPath $zipPath -CompressionLevel Optimal
  if (-not (Test-Path -LiteralPath $zipPath)) { throw 'Compress-Archive 未生成 zip。' }

  # 校验 zip 内必需条目。
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
  try {
    $entryNames = @($zip.Entries | ForEach-Object { $_.FullName.Replace('\', '/') })
  } finally {
    $zip.Dispose()
  }
  foreach ($required in @(($dbName + '.dump'), 'manifest.json', 'config/.env.local')) {
    if ($entryNames -notcontains $required) { throw "备份 zip 缺少必需条目：$required" }
  }

  $zipBytes = (Get-Item -LiteralPath $zipPath).Length
  $zipSha = Get-Sha256 $zipPath
  Write-Utf8NoBom $shaPath (("{0}  {1}`n" -f $zipSha, ($baseName + '.zip')))

  # 清理旧备份（按文件名时间戳倒序保留最近 Keep 份）。
  $removed = 0
  $allZips = @(Get-ChildItem -LiteralPath $BackupDir -Filter 'flux-pm-backup-*.zip' -File | Sort-Object Name -Descending)
  if ($allZips.Count -gt $Keep) {
    foreach ($old in ($allZips | Select-Object -Skip $Keep)) {
      try {
        Remove-Item -LiteralPath $old.FullName -Force
        if (Test-Path -LiteralPath ($old.FullName + '.sha256')) { Remove-Item -LiteralPath ($old.FullName + '.sha256') -Force }
        $removed += 1
      } catch {
        Write-Log ("WARN failed to prune old backup {0}: {1}" -f $old.Name, $_.Exception.Message)
      }
    }
  }

  $duration = [math]::Round(((Get-Date) - $script:StartedAt).TotalSeconds, 1)
  Write-Log ("OK file={0} bytes={1} sha256={2} database={3} dumpBytes={4} tocEntries={5} duration={6}s removedOld={7}" -f $zipPath, $zipBytes, $zipSha, $dbName, $dumpBytes, $tocEntries, $duration, $removed)
  Write-Host ("[OK] 备份完成：{0}" -f $zipPath)
  Write-Host ("     大小 {0} 字节；SHA256 {1}" -f $zipBytes, $zipSha)
  Write-Host ("     数据库 {0}；dump {1} 字节；TOC {2} 项；耗时 {3}s；清理旧备份 {4} 份" -f $dbName, $dumpBytes, $tocEntries, $duration, $removed)
  $result = [ordered]@{
    ok = $true
    database = $dbName
    backupPath = $zipPath
    sha256Path = $shaPath
    bytes = $zipBytes
    sha256 = $zipSha
    dumpBytes = $dumpBytes
    dumpSha256 = $dumpSha
    tocEntries = $tocEntries
    tableCounts = $tableCounts
    durationSeconds = $duration
    removedOld = $removed
    manifest = $manifest
  }
} catch {
  $msg = $_.Exception.Message
  Write-Log ('FAIL ' + $msg)
  [Console]::Error.WriteLine('备份失败：' + $msg)
  exit 1
} finally {
  if ($stageDir -and (Test-Path -LiteralPath $stageDir)) {
    Remove-Item -LiteralPath $stageDir -Recurse -Force -ErrorAction SilentlyContinue
  }
  if ($lockStream) {
    try { $lockStream.Dispose() } catch { }
  }
  if (Test-Path -LiteralPath $lockPath) {
    try { Remove-Item -LiteralPath $lockPath -Force -ErrorAction SilentlyContinue } catch { }
  }
}

if ($PassThru) { $result }
exit 0

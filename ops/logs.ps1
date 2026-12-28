<#
.SYNOPSIS
  查看 flux-pm 生产日志最近 N 行（只读）。

.DESCRIPTION
  日志位置：
    <ProdRoot>\logs\api.log / worker.log / web.log / watchdog.log
    <BackupDir>\backup.log / restore.log / restore-drill.log
  -Name 可选 all / api / worker / web / watchdog / backup / restore / drill。
  -Pattern 可选正则过滤（例如 'error|fail|timeout|502|504'）。不修改任何文件。

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File ops\logs.ps1 -Lines 100
  powershell -NoProfile -ExecutionPolicy Bypass -File ops\logs.ps1 -Name web -Pattern 'ERROR|WARN' -Lines 200
#>
param(
  [string]$ProdRoot = 'D:\flux-pm-data\prod',
  [ValidateSet('all', 'api', 'worker', 'web', 'watchdog', 'backup', 'restore', 'drill')]
  [string]$Name = 'all',
  [int]$Lines = 80,
  [string]$Pattern = '',
  [string]$BackupDir = ''
)

$ErrorActionPreference = 'Continue'

function Read-EnvFile([string]$Path) {
  $map = @{}
  if (-not (Test-Path -LiteralPath $Path)) { return $map }
  foreach ($raw in (Get-Content -LiteralPath $Path -Encoding UTF8)) {
    $line = $raw.Trim()
    if (-not $line -or $line.StartsWith('#')) { continue }
    $idx = $line.IndexOf('=')
    if ($idx -lt 1) { continue }
    $map[$line.Substring(0, $idx).Trim()] = $line.Substring($idx + 1).Trim()
  }
  return $map
}

$prodRootResolved = $ProdRoot
if (Test-Path -LiteralPath $prodRootResolved) {
  try { $prodRootResolved = (Resolve-Path -LiteralPath $prodRootResolved).Path } catch { }
}
$prodEnvPath = Join-Path $prodRootResolved 'prod.env'
$prodEnv = Read-EnvFile $prodEnvPath
if (-not $BackupDir) {
  if ($prodEnv.ContainsKey('PROD_BACKUP_DIR') -and $prodEnv['PROD_BACKUP_DIR']) { $BackupDir = $prodEnv['PROD_BACKUP_DIR'] } else { $BackupDir = 'D:\flux-pm-data\backups' }
}

$logDir = Join-Path $prodRootResolved 'logs'
$files = @(
  @{ key = 'api'; path = (Join-Path $logDir 'api.log') },
  @{ key = 'worker'; path = (Join-Path $logDir 'worker.log') },
  @{ key = 'web'; path = (Join-Path $logDir 'web.log') },
  @{ key = 'watchdog'; path = (Join-Path $logDir 'watchdog.log') },
  @{ key = 'backup'; path = (Join-Path $BackupDir 'backup.log') },
  @{ key = 'restore'; path = (Join-Path $BackupDir 'restore.log') },
  @{ key = 'drill'; path = (Join-Path $BackupDir 'restore-drill.log') }
)
if ($Name -ne 'all') { $files = @($files | Where-Object { $_.key -eq $Name }) }

foreach ($item in $files) {
  Write-Host ("===== {0} : {1} =====" -f $item.key, $item.path)
  if (-not (Test-Path -LiteralPath $item.path)) {
    Write-Host '(文件不存在)'
    continue
  }
  $content = @(Get-Content -LiteralPath $item.path -Encoding UTF8 -Tail ([math]::Max(1, $Lines)) -ErrorAction SilentlyContinue)
  if ($Pattern) {
    try { $content = @($content | Where-Object { $_ -match $Pattern }) }
    catch { Write-Host ('正则表达式无效：' + $Pattern); exit 2 }
  }
  if ($content.Count -eq 0) { Write-Host '(无匹配行)' }
  else { $content | ForEach-Object { Write-Host $_ } }
}
exit 0

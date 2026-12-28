<#
.SYNOPSIS
  演示环境 -> 生产环境切换（由 JACK 在合并后执行；支持 -WhatIf 预演与逐项确认）。

.DESCRIPTION
  切换顺序（保留 PostgreSQL 5433 与所有数据/仓库，不删除演示文件）：
    1. 停演示守护（D:\flux-pm-data\watchdog.vbs 的 wscript 进程）；
    2. 停演示 API(8790)/Worker/Vite(5173)；
    3. 把启动文件夹里的 FluxPM Demo.lnk 改名停用（保留备份，不删除）；
    4. 启动生产守护 <ProdRoot>\watchdog-prod.vbs，等待生产 API/Worker/HTTPS 就绪；
    5. 调用 ops\status.ps1 验证并打印结果。
  重要：生产与演示共用真实库 flux_pm 与 8790 端口，绝不可同时跑两套 Worker。
  本脚本不会在未确认的情况下执行：默认逐项确认（ConfirmImpact=High）；-WhatIf 只打印计划。

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File ops\windows\cutover-prod.ps1 -WhatIf
  powershell -NoProfile -ExecutionPolicy Bypass -File ops\windows\cutover-prod.ps1 -Confirm:$false
#>
[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = 'High')]
param(
  [string]$ProdRoot = 'D:\flux-pm-data\prod',
  [string]$AppRoot = '',
  [string]$StartupDir = '',
  [string]$DemoWatchdogVbs = 'D:\flux-pm-data\watchdog.vbs',
  [string]$DemoShortcutName = 'FluxPM Demo.lnk',
  [switch]$SkipDemoShortcutRename,
  [switch]$NoStartWatchdog,
  [int]$WaitTimeoutSec = 90
)

$ErrorActionPreference = 'Stop'
$prodRootResolved = [System.IO.Path]::GetFullPath($ProdRoot)
$logDir = Join-Path $prodRootResolved 'logs'
$cutoverLog = Join-Path $logDir 'cutover.log'

function Write-CutoverLog([string]$Message) {
  try {
    if (-not (Test-Path -LiteralPath $logDir)) { New-Item -ItemType Directory -Force -Path $logDir | Out-Null }
    Add-Content -LiteralPath $cutoverLog -Value (('{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message)) -Encoding UTF8
  } catch { }
}

function Fail([string]$Message) {
  Write-CutoverLog ('FAIL ' + $Message)
  [Console]::Error.WriteLine('切换中止：' + $Message)
  exit 1
}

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

function Normalize-Cmd([string]$Text) {
  if (-not $Text) { return '' }
  return $Text.Replace('/', '\').ToLowerInvariant()
}

function Get-NodeProcesses {
  $result = @()
  try {
    $procs = Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue
    foreach ($p in $procs) {
      $result += [pscustomobject]@{ Id = [int]$p.ProcessId; Cmd = [string]$p.CommandLine; Norm = (Normalize-Cmd ([string]$p.CommandLine)) }
    }
  } catch { }
  return $result
}

function Get-ListenerPid([int]$Port) {
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($listener) { return [int]$listener.OwningProcess }
  return 0
}

function Test-ApiHealth([int]$Port) {
  try {
    $r = Invoke-WebRequest -Uri ("http://127.0.0.1:{0}/api/health" -f $Port) -UseBasicParsing -TimeoutSec 4
    return ($r.StatusCode -eq 200 -and ([string]$r.Content -match '"status"\s*:\s*"ok"'))
  } catch { return $false }
}

try {
  $prodEnvPath = Join-Path $prodRootResolved 'prod.env'
  if (-not (Test-Path -LiteralPath $prodEnvPath)) { Fail ("找不到 {0}；请先运行 ops\windows\install-prod.ps1 -ProdRoot {1}" -f $prodEnvPath, $prodRootResolved) }
  $prodEnv = Read-EnvFile $prodEnvPath
  if (-not $AppRoot) {
    if ($prodEnv.ContainsKey('PROD_APP_DIR') -and $prodEnv['PROD_APP_DIR']) { $AppRoot = [string]$prodEnv['PROD_APP_DIR'] } else { $AppRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path }
  }
  if (Test-Path -LiteralPath $AppRoot) { $AppRoot = (Resolve-Path -LiteralPath $AppRoot).Path }
  $apiPort = if ($prodEnv.ContainsKey('API_PORT') -and $prodEnv['API_PORT']) { [int]$prodEnv['API_PORT'] } else { 8790 }

  foreach ($required in @(
    (Join-Path $prodRootResolved 'watchdog-prod.vbs'),
    (Join-Path $prodRootResolved 'ensure-prod.ps1'),
    (Join-Path $prodRootResolved 'run-api-prod.cmd'),
    (Join-Path $prodRootResolved 'run-worker-prod.cmd'),
    (Join-Path $prodRootResolved 'run-web-prod.cmd'),
    (Join-Path $AppRoot 'ops\status.ps1')
  )) {
    if (-not (Test-Path -LiteralPath $required)) { Fail ("生产环境尚未安装完整，缺少 {0}。请先运行 install-prod.ps1。" -f $required) }
  }

  if (-not $StartupDir) { $StartupDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup' }
  $demoWatchdogNorm = Normalize-Cmd ([System.IO.Path]::GetFullPath($DemoWatchdogVbs))

  # 1) 停演示守护（wscript watchdog.vbs）
  $watchdogs = @(Get-CimInstance Win32_Process -Filter "Name='wscript.exe'" -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -and ((Normalize-Cmd ([string]$_.CommandLine)).Contains($demoWatchdogNorm))
  })
  if ($watchdogs.Count -gt 0) {
    foreach ($w in $watchdogs) {
      if ($PSCmdlet.ShouldProcess(("wscript pid={0} ({1})" -f $w.ProcessId, $DemoWatchdogVbs), '停止演示守护')) {
        Stop-Process -Id ([int]$w.ProcessId) -Force -ErrorAction SilentlyContinue
        Write-CutoverLog ("stopped demo watchdog pid={0}" -f $w.ProcessId)
      }
    }
  } else {
    Write-Host '[cutover] 未发现正在运行的演示守护（可能已停止）。'
  }

  # 2) 停演示 API / Worker / Vite
  $nodes = Get-NodeProcesses
  $prodApiNeedle = Normalize-Cmd ([System.IO.Path]::GetFullPath((Join-Path $AppRoot 'apps\api\dist\index.js')))
  $prodWorkerNeedle = Normalize-Cmd ([System.IO.Path]::GetFullPath((Join-Path $AppRoot 'apps\worker\dist\index.js')))
  $apiPid = Get-ListenerPid $apiPort
  if ($apiPid -gt 0) {
    $apiProc = $nodes | Where-Object { $_.Id -eq $apiPid } | Select-Object -First 1
    if (-not $apiProc -or ($apiProc.Norm -notmatch 'apps\\api\\dist\\index\.js')) {
      Fail ("端口 {0} 被非预期进程 pid={1} 占用，已中止；请人工确认后再切换。" -f $apiPort, $apiPid)
    }
    if ($apiProc.Norm.Contains($prodApiNeedle)) {
      Write-Host ("[cutover] 端口 {0} 上已经是生产 API（pid={1}），跳过停止。" -f $apiPort, $apiPid)
    } elseif ($PSCmdlet.ShouldProcess(("API pid={0} (port {1})" -f $apiPid, $apiPort), '停止演示 API')) {
      Stop-Process -Id $apiPid -Force -ErrorAction SilentlyContinue
      Write-CutoverLog ("stopped demo API pid={0}" -f $apiPid)
    }
  } else {
    Write-Host ("[cutover] 端口 {0} 当前没有监听（演示 API 可能已停止）。" -f $apiPort)
  }

  $workers = @($nodes | Where-Object { $_.Norm -match 'apps\\worker\\dist\\index\.js' -and (-not $_.Norm.Contains($prodWorkerNeedle)) })
  if ($workers.Count -gt 0) {
    foreach ($w in $workers) {
      if ($PSCmdlet.ShouldProcess(("Worker pid={0}" -f $w.Id), '停止演示 Worker')) {
        Stop-Process -Id $w.Id -Force -ErrorAction SilentlyContinue
        Write-CutoverLog ("stopped demo worker pid={0}" -f $w.Id)
      }
    }
  } else {
    Write-Host '[cutover] 未发现正在运行的 Worker。'
  }

  $vitePid = Get-ListenerPid 5173
  if ($vitePid -gt 0) {
    $viteProc = $nodes | Where-Object { $_.Id -eq $vitePid } | Select-Object -First 1
    if ($viteProc -and ($viteProc.Norm -match 'vite')) {
      if ($PSCmdlet.ShouldProcess(("Vite pid={0} (port 5173)" -f $vitePid), '停止演示 Vite 5173')) {
        Stop-Process -Id $vitePid -Force -ErrorAction SilentlyContinue
        Write-CutoverLog ("stopped demo vite pid={0}" -f $vitePid)
      }
    } else {
      Write-Host ("[cutover] 端口 5173 被非 Vite 进程 pid={0} 占用，未处理。" -f $vitePid)
    }
  }

  # 3) 停用演示开机启动快捷方式（改名保留，不删除）
  if (-not $SkipDemoShortcutRename) {
    $demoShortcut = Join-Path $StartupDir $DemoShortcutName
    if (Test-Path -LiteralPath $demoShortcut) {
      $disabledName = $DemoShortcutName + '.disabled-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
      $disabledPath = Join-Path $StartupDir $disabledName
      if ($PSCmdlet.ShouldProcess($demoShortcut, ("重命名为 {0}（停用演示开机自启，保留备份）" -f $disabledName))) {
        Rename-Item -LiteralPath $demoShortcut -NewName $disabledName
        Write-CutoverLog ("renamed demo startup shortcut to {0}" -f $disabledName)
      }
    } else {
      Write-Host ("[cutover] 启动文件夹中未找到 {0}（可能已停用）。" -f $DemoShortcutName)
    }
  } else {
    Write-Host '[cutover] -SkipDemoShortcutRename：不改启动文件夹里的演示快捷方式。'
  }

  # 4) 启动生产守护
  if (-not $NoStartWatchdog) {
    $watchdogVbs = Join-Path $prodRootResolved 'watchdog-prod.vbs'
    if ($PSCmdlet.ShouldProcess($watchdogVbs, '启动生产守护（wscript, 每 30 秒检查）')) {
      Start-Process -FilePath 'wscript.exe' -ArgumentList ('"' + $watchdogVbs + '"') -WorkingDirectory $prodRootResolved -WindowStyle Hidden | Out-Null
      Write-CutoverLog 'started production watchdog'
    }
  } else {
    Write-Host '[cutover] -NoStartWatchdog：不启动生产守护。'
  }

  if ($WhatIfPreference) {
    Write-Host '[WhatIf] 以上为切换预演，未停止/启动任何进程，也未修改任何快捷方式。'
    exit 0
  }

  # 5) 等待并验证生产栈
  Write-Host ("[cutover] 等待生产服务就绪（最多 {0} 秒）..." -f $WaitTimeoutSec)
  $deadline = (Get-Date).AddSeconds($WaitTimeoutSec)
  $ready = $false
  $httpsPort = if ($prodEnv.ContainsKey('PROD_HTTPS_PORT') -and $prodEnv['PROD_HTTPS_PORT']) { [int]$prodEnv['PROD_HTTPS_PORT'] } else { 8443 }
  $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
  do {
    $apiOk = Test-ApiHealth $apiPort
    $httpsOk = $false
    try {
      if ($curl) {
        $hOut = (& $curl.Source '-sk' '--fail' '--max-time' '3' ("https://127.0.0.1:{0}/api/health" -f $httpsPort) 2>$null | Out-String)
        $httpsOk = ($LASTEXITCODE -eq 0) -and ([string]$hOut -match '"status"\s*:\s*"ok"')
      } else {
        $r = Invoke-WebRequest -Uri ("https://127.0.0.1:{0}/api/health" -f $httpsPort) -UseBasicParsing -TimeoutSec 3
        $httpsOk = ($r.StatusCode -eq 200)
      }
    } catch { $httpsOk = $false }
    if ($apiOk -and $httpsOk) { $ready = $true; break }
    Start-Sleep -Seconds 2
  } while ((Get-Date) -lt $deadline)

  $statusScript = Join-Path $AppRoot 'ops\status.ps1'
  & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $statusScript -ProdRoot $prodRootResolved -AppRoot $AppRoot
  $statusCode = $LASTEXITCODE
  if (-not $ready -or $statusCode -ne 0) {
    Write-CutoverLog ("cutover verification FAILED ready={0} statusExit={1}" -f $ready, $statusCode)
    [Console]::Error.WriteLine('切换后验证未全部通过。可回滚：停生产守护后，把启动文件夹里的 FluxPM Demo.lnk.disabled-* 改回原名并重启演示守护（见 docs\50 回滚说明）。')
    exit 1
  }
  Write-CutoverLog 'cutover verified OK'
  Write-Host '[OK] 演示 -> 生产切换完成，生产 HTTPS 站点与 API/Worker 已就绪。'
  Write-Host '     请用浏览器访问 https://192.168.1.51:8443（自签证书需首次信任/继续前往）并登录验收。'
  exit 0
} catch {
  Fail $_.Exception.Message
}

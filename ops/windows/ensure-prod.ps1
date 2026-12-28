<#
.SYNOPSIS
  flux-pm 生产守护单次检查：确保 PG 5433、生产 API、生产 Worker、HTTPS 站点存活，并每天自动备份。

.DESCRIPTION
  由 <ProdRoot>\watchdog-prod.vbs 每 30 秒调用一次；也可手动执行（故障排查/干跑）。
  - 单实例：通过 <ProdRoot>\run\ensure.lock 独占锁避免并发执行。
  - 只记录“动作/异常”到 <ProdRoot>\logs\watchdog.log；健康时不刷日志。
  - 只管理由生产启动脚本拉起、命令行包含 <AppRoot> 绝对路径的进程；不会误杀演示环境的
    API/Worker/Vite（它们默认从 D:\flux-pm 以相对路径启动）。
  - 检测到其他 Worker 进程时默认拒绝再启动生产 Worker（避免两套 Worker 抢同一数据库任务）；
    仅在隔离测试库 dry-run 时设置 PROD_ALLOW_COEXIST_WORKER=1。
  - 每天自动调用 ops\backup.ps1（当天未备份或距上次 >24h，且距上次失败超过 1 小时）。

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File ops\windows\ensure-prod.ps1 -ProdRoot D:\flux-pm-data\prod
#>
param(
  [string]$ProdRoot = 'D:\flux-pm-data\prod',
  [string]$AppRoot = '',
  [switch]$AllowOtherWorkers
)

$ErrorActionPreference = 'Continue'
$script:ProdRoot = [System.IO.Path]::GetFullPath($ProdRoot)
$script:LogDir = Join-Path $script:ProdRoot 'logs'
$script:RunDir = Join-Path $script:ProdRoot 'run'
$script:WatchdogLog = Join-Path $script:LogDir 'watchdog.log'
$script:StatePath = Join-Path $script:RunDir 'ensure-state.json'
$script:State = @{}
$script:StateDirty = $false
$script:LockStream = $null

function Ensure-Dir([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { New-Item -ItemType Directory -Force -Path $Path | Out-Null }
}

function Add-ActionLog([string]$Message) {
  try {
    Ensure-Dir $script:LogDir
    $line = ('{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message)
    Add-Content -LiteralPath $script:WatchdogLog -Value $line -Encoding UTF8
  } catch { }
}

function Log-Once([string]$Key, [string]$Message) {
  $old = ''
  if ($script:State.ContainsKey($Key)) { $old = [string]$script:State[$Key] }
  if ($old -ne $Message) {
    $script:State[$Key] = $Message
    $script:StateDirty = $true
    if ($Message) { Add-ActionLog $Message }
  }
}

function Clear-Once([string]$Key) {
  if ($script:State.ContainsKey($Key) -and [string]$script:State[$Key]) {
    $script:State[$Key] = ''
    $script:StateDirty = $true
  }
}

function Load-State {
  Ensure-Dir $script:RunDir
  if (Test-Path -LiteralPath $script:StatePath) {
    try {
      $obj = Get-Content -LiteralPath $script:StatePath -Raw -Encoding UTF8 | ConvertFrom-Json
      foreach ($p in $obj.PSObject.Properties) { $script:State[$p.Name] = [string]$p.Value }
    } catch { $script:State = @{} }
  }
}

function Save-State {
  if (-not $script:StateDirty) { return }
  try {
    Ensure-Dir $script:RunDir
    $json = ($script:State | ConvertTo-Json -Depth 4)
    $enc = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($script:StatePath, $json + "`n", $enc)
    $script:StateDirty = $false
  } catch { }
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

function Get-EnvInt([hashtable]$Map, [string]$Key, [int]$Fallback) {
  if ($Map.ContainsKey($Key) -and $Map[$Key]) {
    $parsed = 0
    if ([int]::TryParse([string]$Map[$Key], [ref]$parsed)) { return $parsed }
  }
  return $Fallback
}

function Test-Truthy([string]$Value) {
  if (-not $Value) { return $false }
  return (@('1', 'true', 'yes', 'on') -contains $Value.Trim().ToLowerInvariant())
}

function Test-PortListening([int]$Port) {
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  return [bool]$listener
}

function Get-ListenerPid([int]$Port) {
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($listener) { return [int]$listener.OwningProcess }
  return 0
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

function Get-ExpectedProcesses([string]$ScriptPath) {
  Ensure-Dir $script:RunDir
  $needle = Normalize-Cmd ([System.IO.Path]::GetFullPath($ScriptPath))
  $all = @(Get-NodeProcesses)
  return @($all | Where-Object { $_.Norm -and $_.Norm.Contains($needle) } | Sort-Object Id)
}

function Get-AllWorkerProcesses {
  $all = @(Get-NodeProcesses)
  return @($all | Where-Object { $_.Norm -match 'apps\\worker\\dist\\index\.js' })
}

function Get-ForeignWorkerProcesses([string]$WorkerScriptPath) {
  $needle = Normalize-Cmd ([System.IO.Path]::GetFullPath($WorkerScriptPath))
  return @(@(Get-AllWorkerProcesses) | Where-Object { -not $_.Norm.Contains($needle) })
}

function Stop-PidSafe([int]$ProcessId, [string]$Label) {
  if ($ProcessId -le 0) { return }
  try {
    Stop-Process -Id $ProcessId -Force -ErrorAction Stop
    Add-ActionLog ("$Label stopped pid=$ProcessId")
  } catch {
    Add-ActionLog ("$Label stop pid=$ProcessId FAILED: " + $_.Exception.Message)
  }
}

function Test-ApiHealth([int]$Port, [int]$TimeoutSec = 3) {
  try {
    $r = Invoke-WebRequest -Uri ("http://127.0.0.1:{0}/api/health" -f $Port) -UseBasicParsing -TimeoutSec $TimeoutSec
    if ($r.StatusCode -eq 200 -and ([string]$r.Content -match '"status"\s*:\s*"ok"')) { return $true }
  } catch { }
  return $false
}

function Test-HttpsSite([int]$Port, [int]$TimeoutSec = 4) {
  # 自签证书：用 Windows 自带 curl.exe -sk（PowerShell 5.1 的 .NET TLS 回调在后台线程不可用）。
  $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
  if ($curl) {
    try {
      $hOut = (& $curl.Source '-sk' '--fail' '--max-time' ([string]$TimeoutSec) ("https://127.0.0.1:{0}/api/health" -f $Port) 2>$null | Out-String)
      if ($LASTEXITCODE -ne 0 -or ([string]$hOut -notmatch '"status"\s*:\s*"ok"')) { return $false }
      $iOut = (& $curl.Source '-sk' '--fail' '--max-time' ([string]$TimeoutSec) ("https://127.0.0.1:{0}/" -f $Port) 2>$null | Out-String)
      if ($LASTEXITCODE -ne 0 -or ([string]$iOut -notmatch 'id="app"')) { return $false }
      return $true
    } catch { return $false }
  }
  try {
    if ($PSVersionTable.PSVersion.Major -ge 6) {
      $h = Invoke-WebRequest -Uri ("https://127.0.0.1:{0}/api/health" -f $Port) -UseBasicParsing -TimeoutSec $TimeoutSec -SkipCertificateCheck
      $idx = Invoke-WebRequest -Uri ("https://127.0.0.1:{0}/" -f $Port) -UseBasicParsing -TimeoutSec $TimeoutSec -SkipCertificateCheck
      return ($h.StatusCode -eq 200 -and ([string]$h.Content -match '"status"\s*:\s*"ok"') -and $idx.StatusCode -eq 200 -and ([string]$idx.Content -match 'id="app"'))
    }
  } catch { }
  return $false
}

function Test-HttpEndpoint([int]$HttpPort, [bool]$ExpectRedirect, [int]$TimeoutSec = 4) {
  $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
  $url = ("http://127.0.0.1:{0}/" -f $HttpPort)
  if ($curl) {
    try {
      $out = (& $curl.Source '-s' '-o' 'NUL' '-w' '%{http_code}|%{redirect_url}' '--max-time' ([string]$TimeoutSec) $url 2>$null | Out-String).Trim()
      $parts = $out -split '\|', 2
      $code = 0
      if (-not [int]::TryParse($parts[0], [ref]$code)) { return $false }
      if ($ExpectRedirect) {
        return (($code -eq 301 -or $code -eq 302) -and $parts.Length -gt 1 -and $parts[1] -match '^https://')
      }
      return ($code -eq 200)
    } catch { }
  }
  try {
    $req = [System.Net.HttpWebRequest]::Create($url)
    $req.Method = 'GET'
    $req.Timeout = $TimeoutSec * 1000
    $req.AllowAutoRedirect = $false
    $resp = $req.GetResponse()
    $code = [int]$resp.StatusCode
    $loc = [string]$resp.Headers['Location']
    $resp.Close()
    if ($ExpectRedirect) { return (($code -eq 301 -or $code -eq 302) -and $loc -match '^https://') }
    return ($code -eq 200)
  } catch [System.Net.WebException] {
    if ($_.Exception.Response) {
      $code = [int]$_.Exception.Response.StatusCode
      $loc = [string]$_.Exception.Response.Headers['Location']
      if ($ExpectRedirect) { return (($code -eq 301 -or $code -eq 302) -and $loc -match '^https://') }
      return ($code -eq 200)
    }
    return $false
  } catch { return $false }
}

function Start-ProdCmd([string]$CmdFile, [string]$Label) {
  $cmdPath = Join-Path $script:ProdRoot $CmdFile
  if (-not (Test-Path -LiteralPath $cmdPath)) {
    Add-ActionLog ("$Label start FAILED: missing $cmdPath (run ops\windows\install-prod.ps1)")
    return $false
  }
  try {
    $argLine = '/c ""' + $cmdPath + '" "' + $script:ProdRoot + '" "' + $script:AppRoot + '""'
    Start-Process -FilePath 'cmd.exe' -ArgumentList $argLine -WorkingDirectory $script:AppRoot -WindowStyle Hidden | Out-Null
    return $true
  } catch {
    Add-ActionLog ("$Label start FAILED to launch cmd: " + $_.Exception.Message)
    return $false
  }
}

function Wait-Until([scriptblock]$Condition, [int]$TimeoutSeconds, [int]$IntervalMs = 500) {
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  do {
    if (& $Condition) { return $true }
    Start-Sleep -Milliseconds $IntervalMs
  } while ((Get-Date) -lt $deadline)
  return [bool](& $Condition)
}

function Ensure-Postgres([int]$PgPort, [string]$PgStartVbs) {
  if (Test-PortListening $PgPort) { Clear-Once 'pgIssue'; return $true }
  Add-ActionLog ("PG {0} not listening; starting via {1}" -f $PgPort, $PgStartVbs)
  if (Test-Path -LiteralPath $PgStartVbs) {
    try { Start-Process -FilePath 'wscript.exe' -ArgumentList @(('"' + $PgStartVbs + '"')) -WindowStyle Hidden | Out-Null } catch { }
  } else {
    Add-ActionLog ("PG start FAILED: script not found: " + $PgStartVbs)
    return $false
  }
  $ok = Wait-Until { Test-PortListening $PgPort } 15 1000
  if ($ok) { Add-ActionLog ("PG {0} started" -f $PgPort); Clear-Once 'pgIssue' }
  else { Add-ActionLog ("PG {0} start FAILED" -f $PgPort) }
  return $ok
}

function Ensure-Api([int]$ApiPort, [string]$ApiScript) {
  $expected = @(Get-ExpectedProcesses $ApiScript)
  if ($expected.Count -gt 1) {
    foreach ($extra in ($expected | Select-Object -Skip 1)) { Stop-PidSafe $extra.Id 'API duplicate' }
    $expected = @(Get-ExpectedProcesses $ApiScript)
  }
  $listenerPid = Get-ListenerPid $ApiPort
  $listenerIsOurs = ($listenerPid -gt 0) -and (@($expected | ForEach-Object { $_.Id }) -contains $listenerPid)
  $healthy = Test-ApiHealth $ApiPort
  if ($healthy -and $listenerIsOurs) { Clear-Once 'apiConflict'; Clear-Once 'apiIssue'; return }

  if ($healthy -and -not $listenerIsOurs) {
    Log-Once 'apiConflict' ("API port {0} is healthy but listener pid={1} is not the production API ({2}); not starting a second API. Stop the demo API or free the port before cutover." -f $ApiPort, $listenerPid, $ApiScript)
    return
  }

  if ($expected.Count -gt 0) {
    Start-Sleep -Seconds 2
    if (Test-ApiHealth $ApiPort) { Clear-Once 'apiIssue'; return }
    foreach ($p in $expected) { Stop-PidSafe $p.Id 'API unhealthy' }
    Start-Sleep -Milliseconds 800
    $listenerPid = Get-ListenerPid $ApiPort
    if ($listenerPid -gt 0) {
      Log-Once 'apiConflict' ("API port {0} still held by pid={1} after stopping unhealthy production API; not starting another API." -f $ApiPort, $listenerPid)
      return
    }
    Add-ActionLog ("API {0} unhealthy; restarting" -f $ApiPort)
    if (Start-ProdCmd 'run-api-prod.cmd' 'API') {
      $ok = Wait-Until { Test-ApiHealth $ApiPort } 15 500
      if ($ok) { Add-ActionLog ("API {0} restarted OK" -f $ApiPort); Clear-Once 'apiConflict'; Clear-Once 'apiIssue' }
      else { Add-ActionLog ("API {0} restart FAILED (health check timeout)" -f $ApiPort) }
    }
    return
  }

  if ($listenerPid -gt 0) {
    Log-Once 'apiConflict' ("API port {0} held by pid={1} which is not the production API ({2}); not starting a second API." -f $ApiPort, $listenerPid, $ApiScript)
    return
  }

  Add-ActionLog ("API {0} not running; starting" -f $ApiPort)
  if (Start-ProdCmd 'run-api-prod.cmd' 'API') {
    $ok = Wait-Until { Test-ApiHealth $ApiPort } 15 500
    if ($ok) { Add-ActionLog ("API {0} started OK" -f $ApiPort); Clear-Once 'apiConflict'; Clear-Once 'apiIssue' }
    else { Add-ActionLog ("API {0} start FAILED (health check timeout)" -f $ApiPort) }
  }
}

function Ensure-Worker([string]$WorkerScript, [bool]$AllowCoexist) {
  $expected = @(Get-ExpectedProcesses $WorkerScript)
  if ($expected.Count -gt 1) {
    foreach ($extra in ($expected | Select-Object -Skip 1)) { Stop-PidSafe $extra.Id 'Worker duplicate' }
    $expected = @(Get-ExpectedProcesses $WorkerScript)
  }
  $others = @(Get-ForeignWorkerProcesses $WorkerScript)
  $otherPids = ($others | ForEach-Object { $_.Id }) -join ','

  if ($expected.Count -eq 1) {
    Clear-Once 'workerBlocked'
    if ($others.Count -gt 0) {
      if ($AllowCoexist) {
        Log-Once 'workerCoexist' ("Another worker process is running (pid={0}) while production Worker pid={1} is up; PROD_ALLOW_COEXIST_WORKER=1 (test-only)." -f $otherPids, $expected[0].Id)
      } else {
        Log-Once 'workerCoexist' ("WARNING: another worker process is running (pid={0}) in addition to production Worker pid={1}; they may compete for the same database tasks. Stop the extra Worker." -f $otherPids, $expected[0].Id)
      }
    } else { Clear-Once 'workerCoexist' }
    return
  }

  if ($others.Count -gt 0 -and -not $AllowCoexist) {
    Log-Once 'workerBlocked' ("Other worker process detected (pid={0}); refusing to start production Worker to avoid two Workers sharing tasks. Stop demo/other Worker first, or set PROD_ALLOW_COEXIST_WORKER=1 only for an isolated test database." -f $otherPids)
    return
  }
  Clear-Once 'workerBlocked'

  Add-ActionLog 'Worker not running; starting'
  if (Start-ProdCmd 'run-worker-prod.cmd' 'Worker') {
    $ok = Wait-Until { @(Get-ExpectedProcesses $WorkerScript).Count -ge 1 } 8 500
    if ($ok) {
      Add-ActionLog 'Worker started OK'
      if ($others.Count -gt 0) {
        Log-Once 'workerCoexist' ("Another worker process is running (pid={0}) alongside production Worker; PROD_ALLOW_COEXIST_WORKER=1 (test-only)." -f $otherPids)
      }
    } else {
      Add-ActionLog 'Worker start FAILED (process not found)'
    }
  }
}

function Ensure-Web([int]$HttpsPort, [int]$HttpPort, [bool]$HttpRedirect, [string]$WebScript) {
  $expected = @(Get-ExpectedProcesses $WebScript)
  if ($expected.Count -gt 1) {
    foreach ($extra in ($expected | Select-Object -Skip 1)) { Stop-PidSafe $extra.Id 'Web duplicate' }
    $expected = @(Get-ExpectedProcesses $WebScript)
  }
  $httpsPid = Get-ListenerPid $HttpsPort
  $httpPid = if ($HttpPort -ne 0) { Get-ListenerPid $HttpPort } else { 0 }
  $expectedIds = @($expected | ForEach-Object { $_.Id })
  $httpsOurs = ($httpsPid -gt 0) -and ($expectedIds -contains $httpsPid)
  $httpOurs = ($HttpPort -eq 0) -or (($httpPid -gt 0) -and ($expectedIds -contains $httpPid))
  $httpsOk = Test-HttpsSite $HttpsPort
  $httpOk = if ($HttpPort -eq 0) { $true } else { Test-HttpEndpoint $HttpPort $HttpRedirect }

  if ($httpsOk -and $httpsOurs -and $httpOk -and $httpOurs) {
    Clear-Once 'webConflict'; Clear-Once 'webIssue'; return
  }

  if ($httpsPid -gt 0 -and -not $httpsOurs) {
    Log-Once 'webConflict' ("HTTPS port {0} is held by pid={1} which is not the production site ({2}); not starting a second site." -f $HttpsPort, $httpsPid, $WebScript)
    return
  }
  if ($HttpPort -ne 0 -and $httpPid -gt 0 -and -not $httpOurs -and -not $httpsOurs) {
    Log-Once 'webConflict' ("HTTP port {0} is held by pid={1} which is not the production site ({2}); not starting." -f $HttpPort, $httpPid, $WebScript)
    return
  }
  if ($HttpPort -ne 0 -and $httpPid -gt 0 -and -not $httpOurs -and $httpsOurs) {
    Log-Once 'webHttpConflict' ("HTTP port {0} is held by another process pid={1}; HTTPS is up but HTTP redirect check is skipped until the port is free." -f $HttpPort, $httpPid)
  }

  $needRestart = $false
  if ($expected.Count -gt 0) {
    Start-Sleep -Seconds 2
    $httpsOk = Test-HttpsSite $HttpsPort
    $httpOk = if ($HttpPort -eq 0) { $true } else { Test-HttpEndpoint $HttpPort $HttpRedirect }
    if ($httpsOk -and $httpOk) { Clear-Once 'webIssue'; return }
    $needRestart = $true
  } elseif ($httpsPid -eq 0 -and ($HttpPort -eq 0 -or $httpPid -eq 0)) {
    $needRestart = $true
  } elseif (-not $httpsOk -or -not $httpOk) {
    # 端口被非生产进程占用的情况已在上面记录，避免反复重启。
    return
  }

  if ($needRestart) {
    if ($expected.Count -gt 0) {
      foreach ($p in $expected) { Stop-PidSafe $p.Id 'Web unhealthy' }
      Start-Sleep -Milliseconds 800
    }
    $httpsPidNow = Get-ListenerPid $HttpsPort
    if ($httpsPidNow -gt 0) {
      Log-Once 'webConflict' ("HTTPS port {0} still held by pid={1} after stopping production site; not restarting." -f $HttpsPort, $httpsPidNow)
      return
    }
    Add-ActionLog ("HTTPS site {0}/{1} not healthy; starting" -f $HttpsPort, $HttpPort)
    if (Start-ProdCmd 'run-web-prod.cmd' 'Web') {
      $ok = Wait-Until { (Test-HttpsSite $HttpsPort) -and (($HttpPort -eq 0) -or (Test-HttpEndpoint $HttpPort $HttpRedirect)) } 15 500
      if ($ok) { Add-ActionLog ("HTTPS site {0}/{1} started OK" -f $HttpsPort, $HttpPort); Clear-Once 'webConflict'; Clear-Once 'webIssue' }
      else { Add-ActionLog ("HTTPS site {0}/{1} start FAILED" -f $HttpsPort, $HttpPort) }
    }
  }
}

function Ensure-DailyBackup([string]$BackupDir, [string]$BackupDatabase, [string]$AppRoot) {
  $need = $false
  $latest = $null
  if (Test-Path -LiteralPath $BackupDir) {
    $latest = Get-ChildItem -LiteralPath $BackupDir -Filter 'flux-pm-backup-*.zip' -File -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
  }
  $now = Get-Date
  if (-not $latest) { $need = $true }
  else {
    if ($latest.LastWriteTime.Date -lt $now.Date) { $need = $true }
    if (($now - $latest.LastWriteTime).TotalHours -gt 24) { $need = $true }
  }
  if (-not $need) { return }

  # 失败后 1 小时内不反复重试，避免每 30 秒刷日志/占资源。
  if ($script:State.ContainsKey('lastBackupAttempt') -and $script:State['lastBackupAttempt'] -and $script:State.ContainsKey('lastBackupResult') -and $script:State['lastBackupResult'] -ne 'ok') {
    $lastAttempt = [datetime]::MinValue
    if ([datetime]::TryParse([string]$script:State['lastBackupAttempt'], [ref]$lastAttempt)) {
      if (($now - $lastAttempt).TotalMinutes -lt 60) { return }
    }
  }

  $backupScript = Join-Path $AppRoot 'ops\backup.ps1'
  if (-not (Test-Path -LiteralPath $backupScript)) {
    Log-Once 'backupIssue' ("Daily backup FAILED: missing script " + $backupScript)
    return
  }
  $script:State['lastBackupAttempt'] = $now.ToString('o')
  $script:State['lastBackupResult'] = 'running'
  $script:StateDirty = $true
  Save-State

  $envFile = Join-Path $AppRoot '.env.local'
  $psArgs = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $backupScript, '-BackupDir', $BackupDir, '-EnvFile', $envFile, '-AppRoot', $AppRoot)
  if ($BackupDatabase) { $psArgs += @('-Database', $BackupDatabase) }
  $prodEnv = Join-Path $script:ProdRoot 'prod.env'
  if (Test-Path -LiteralPath $prodEnv) { $psArgs += @('-ProdEnvFile', $prodEnv) }

  Add-ActionLog ("Daily backup starting (database={0}, dir={1})" -f ($(if ($BackupDatabase) { $BackupDatabase } else { 'default' })), $BackupDir)
  $started = Get-Date
  $out = ''
  $code = 1
  try {
    $out = (& powershell.exe @psArgs 2>&1 | Out-String)
    $code = $LASTEXITCODE
  } catch {
    $out = $_.Exception.Message
    $code = 1
  }
  $elapsed = [math]::Round(((Get-Date) - $started).TotalSeconds, 1)
  $newLatest = Get-ChildItem -LiteralPath $BackupDir -Filter 'flux-pm-backup-*.zip' -File -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
  if ($code -eq 0 -and $newLatest) {
    $script:State['lastBackupAttempt'] = (Get-Date).ToString('o')
    $script:State['lastBackupResult'] = 'ok'
    $script:StateDirty = $true
    Clear-Once 'backupIssue'
    Add-ActionLog ("Daily backup OK file={0} bytes={1} elapsed={2}s" -f $newLatest.Name, $newLatest.Length, $elapsed)
  } else {
    $script:State['lastBackupAttempt'] = (Get-Date).ToString('o')
    $script:State['lastBackupResult'] = 'fail'
    $script:StateDirty = $true
    $tail = (($out -split "`r?`n") | Where-Object { $_.Trim() } | Select-Object -Last 1)
    Log-Once 'backupIssue' ("Daily backup FAILED exit={0} elapsed={1}s detail={2} (will retry after 60min)" -f $code, $elapsed, $tail)
  }
  Save-State
}

# ------------------------------- 主流程 -------------------------------
try {
  Ensure-Dir $script:ProdRoot
  Ensure-Dir $script:LogDir
  Ensure-Dir $script:RunDir
  Load-State

  # 单实例锁：拿不到锁说明上一轮还在运行，直接安静退出。
  $lockPath = Join-Path $script:RunDir 'ensure.lock'
  try {
    $script:LockStream = [System.IO.File]::Open($lockPath, [System.IO.FileMode]::OpenOrCreate, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None)
  } catch {
    exit 0
  }

  $prodEnvFile = Join-Path $script:ProdRoot 'prod.env'
  $prodEnv = Read-EnvFile $prodEnvFile
  if (-not $prodEnv.ContainsKey('PROD_APP_DIR') -and -not $AppRoot) {
    # 兼容空模板/缺省配置
  }
  if ($AppRoot) { $script:AppRoot = [System.IO.Path]::GetFullPath($AppRoot) }
  elseif ($prodEnv.ContainsKey('PROD_APP_DIR') -and $prodEnv['PROD_APP_DIR']) { $script:AppRoot = [System.IO.Path]::GetFullPath([string]$prodEnv['PROD_APP_DIR']) }
  else { $script:AppRoot = 'D:\flux-pm' }

  $apiPort = Get-EnvInt $prodEnv 'API_PORT' 8790
  if ($apiPort -eq 8790 -and $prodEnv.ContainsKey('PORT') -and $prodEnv['PORT'] -and -not $prodEnv.ContainsKey('API_PORT')) { $apiPort = Get-EnvInt $prodEnv 'PORT' 8790 }
  $httpsPort = Get-EnvInt $prodEnv 'PROD_HTTPS_PORT' 8443
  $httpPort = Get-EnvInt $prodEnv 'PROD_HTTP_PORT' 8080
  $httpRedirect = $true
  if ($prodEnv.ContainsKey('PROD_HTTP_REDIRECT')) { $httpRedirect = Test-Truthy ([string]$prodEnv['PROD_HTTP_REDIRECT']) }
  $pgPort = Get-EnvInt $prodEnv 'PROD_PG_PORT' 5433
  $pgStartVbs = if ($prodEnv.ContainsKey('PROD_PG_START_VBS') -and $prodEnv['PROD_PG_START_VBS']) { [string]$prodEnv['PROD_PG_START_VBS'] } else { 'D:\flux-pm-data\start-pg.vbs' }
  $backupDir = if ($prodEnv.ContainsKey('PROD_BACKUP_DIR') -and $prodEnv['PROD_BACKUP_DIR']) { [System.IO.Path]::GetFullPath([string]$prodEnv['PROD_BACKUP_DIR']) } else { 'D:\flux-pm-data\backups' }
  $backupDatabase = if ($prodEnv.ContainsKey('PROD_BACKUP_DATABASE')) { [string]$prodEnv['PROD_BACKUP_DATABASE'] } else { '' }
  $allowCoexist = $AllowOtherWorkers.IsPresent -or (Test-Truthy ([string]$(if ($prodEnv.ContainsKey('PROD_ALLOW_COEXIST_WORKER')) { $prodEnv['PROD_ALLOW_COEXIST_WORKER'] } else { '0' })))

  $apiScript = Join-Path $script:AppRoot 'apps\api\dist\index.js'
  $workerScript = Join-Path $script:AppRoot 'apps\worker\dist\index.js'
  $webScript = Join-Path $script:AppRoot 'ops\prod-server.mjs'

  Ensure-Postgres $pgPort $pgStartVbs | Out-Null
  Ensure-Api $apiPort $apiScript
  Ensure-Worker $workerScript $allowCoexist
  Ensure-Web $httpsPort $httpPort $httpRedirect $webScript
  Ensure-DailyBackup $backupDir $backupDatabase $script:AppRoot
  Save-State
  exit 0
} catch {
  Add-ActionLog ('ensure-prod ERROR: ' + $_.Exception.Message)
  Save-State
  exit 1
} finally {
  if ($script:LockStream) {
    try { $script:LockStream.Dispose() } catch { }
  }
}

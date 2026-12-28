<#
.SYNOPSIS
  安装 flux-pm v2.0.0 生产运行环境（目录、证书、prod.env、启动脚本、生产守护与开机启动快捷方式）。

.DESCRIPTION
  - 默认生产根目录 D:\flux-pm-data\prod；应用目录默认为脚本所在仓库根（合并在 D:\flux-pm 时为 D:\flux-pm）。
  - 不停止演示守护/演示 API/Worker/Vite，不删除旧快捷方式；本脚本只安装文件，不启动服务。
  - 默认会在当前用户“启动”文件夹创建/更新快捷方式 FluxPM Prod.lnk（不改 FluxPM Demo.lnk）。
  - 干跑/测试请使用独立 -ProdRoot、-StartupDir 和 -NoStartup（或 -NoStartup 不碰启动文件夹）。
  - 真实切换由 JACK 在合并后执行，见 docs\50 与 ops\windows\cutover-prod.ps1。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File ops\windows\install-prod.ps1
  powershell -ExecutionPolicy Bypass -File ops\windows\install-prod.ps1 -ProdRoot D:\flux-pm-data\prod-stage6-test -NoStartup -HttpsPort 8445 -HttpPort 8081 -ApiPort 8791 -BackupDir D:\flux-pm-data\prod-stage6-test\backups -BackupDatabase flux_pm_test -AllowOtherWorkers
#>
param(
  [string]$ProdRoot = 'D:\flux-pm-data\prod',
  [string]$AppRoot = '',
  [string]$StartupShortcutName = 'FluxPM Prod.lnk',
  [string]$StartupDir = '',
  [switch]$NoStartup,
  [switch]$NoCert,
  [string]$CertDir = '',
  [string]$LanIp = '192.168.1.51',
  [int]$HttpsPort = 8443,
  [int]$HttpPort = 8080,
  [int]$ApiPort = 8790,
  [string]$BindHost = '0.0.0.0',
  [string]$BackupDir = 'D:\flux-pm-data\backups',
  [string]$BackupDatabase = '',
  [switch]$AllowOtherWorkers,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

function Fail([string]$Message) {
  [Console]::Error.WriteLine($Message)
  exit 1
}

function Set-EnvLine([string]$Text, [string]$Key, [string]$Value) {
  $lines = @($Text -split "`r?`n")
  $found = $false
  $pattern = '^' + [regex]::Escape($Key) + '='
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match $pattern) {
      $lines[$i] = $Key + '=' + $Value
      $found = $true
    }
  }
  if (-not $found) { $lines += ($Key + '=' + $Value) }
  return ($lines -join "`r`n")
}

function Write-Utf8NoBom([string]$Path, [string]$Text) {
  $enc = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, $Text, $enc)
}

function Write-Ascii([string]$Path, [string]$Text) {
  $enc = New-Object System.Text.ASCIIEncoding
  [System.IO.File]::WriteAllText($Path, $Text, $enc)
}

try {
  if ($HttpsPort -lt 1 -or $HttpsPort -gt 65535 -or $HttpPort -lt 0 -or $HttpPort -gt 65535 -or $ApiPort -lt 1 -or $ApiPort -gt 65535) {
    Fail '端口参数不合法（HTTPS/API 需 1-65535，HTTP 可为 0-65535）。'
  }
  if (-not $AppRoot) {
    $AppRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
  } else {
    if (-not (Test-Path -LiteralPath $AppRoot)) { Fail "应用目录不存在：$AppRoot" }
    $AppRoot = (Resolve-Path -LiteralPath $AppRoot).Path
  }
  if ($AppRoot -match '[^\x00-\x7F]') { Fail "应用目录包含非 ASCII 字符，Windows 批处理脚本可能无法正确解析：$AppRoot。请把仓库放在纯英文路径（如 D:\flux-pm）。" }
  $ProdRoot = [System.IO.Path]::GetFullPath($ProdRoot)
  if ($ProdRoot -match '[^\x00-\x7F]') { Fail "生产根目录包含非 ASCII 字符：$ProdRoot。请使用纯英文路径。" }

  $windowsDir = Join-Path $AppRoot 'ops\windows'
  $prodServerScript = Join-Path $AppRoot 'ops\prod-server.mjs'
  $prodRunScript = Join-Path $AppRoot 'ops\prod-run.mjs'
  $templateEnv = Join-Path $windowsDir 'prod.env.example'
  $ensureTemplate = Join-Path $windowsDir 'ensure-prod.ps1'
  foreach ($required in @($prodServerScript, $prodRunScript, $templateEnv, $ensureTemplate)) {
    if (-not (Test-Path -LiteralPath $required)) { Fail "缺少安装所需文件：$required（请确认在合并后的仓库根目录运行本脚本）。" }
  }
  foreach ($artifact in @((Join-Path $AppRoot 'apps\api\dist\index.js'), (Join-Path $AppRoot 'apps\worker\dist\index.js'), (Join-Path $AppRoot 'apps\web\dist\index.html'))) {
    if (-not (Test-Path -LiteralPath $artifact)) {
      Fail "缺少构建产物：$artifact。请先在应用目录执行 pnpm install 与 pnpm build 后再安装生产环境。"
    }
  }

  $nodeCmd = Get-Command node.exe -ErrorAction SilentlyContinue
  $nodeExe = if ($nodeCmd -and $nodeCmd.Source) { $nodeCmd.Source } else { 'C:\Program Files\nodejs\node.exe' }
  if (-not (Test-Path -LiteralPath $nodeExe)) { Fail "找不到 node.exe（期望 $nodeExe）。" }

  foreach ($dir in @($ProdRoot, (Join-Path $ProdRoot 'logs'), (Join-Path $ProdRoot 'certs'), (Join-Path $ProdRoot 'run'))) {
    if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  }

  # 1) 证书
  $certDirResolved = if ($CertDir) { [System.IO.Path]::GetFullPath($CertDir) } else { Join-Path $ProdRoot 'certs' }
  $certFile = Join-Path $certDirResolved 'lan.crt'
  $keyFile = Join-Path $certDirResolved 'lan.key'
  if (-not $NoCert) {
    if ((Test-Path -LiteralPath $certFile) -and (Test-Path -LiteralPath $keyFile)) {
      Write-Host ("[install] 已存在证书，不覆盖：{0}" -f $certFile)
    } else {
      Write-Host ("[install] 生成自签 LAN 证书到 {0} ..." -f $certDirResolved)
      $genCert = Join-Path $AppRoot 'ops\generate-cert.ps1'
      # 直接在进程内调用脚本，避免通过 powershell.exe -File 传递数组参数时被拆成位置参数（会把 127.0.0.1 误当成证书文件名）。
      & $genCert -CertDir $certDirResolved -IP @($LanIp, '127.0.0.1') -Dns @('localhost')
      if (-not $?) { Fail '生成证书失败；请查看上方 openssl 输出。' }
    }
  } else {
    if (-not ((Test-Path -LiteralPath $certFile) -and (Test-Path -LiteralPath $keyFile))) {
      Write-Host ("[install] -NoCert 已跳过证书生成；请确保之后提供 {0} 与 {1}。" -f $certFile, $keyFile)
    }
  }

  # 2) prod.env（不存在时才写；-Force 时先备份旧文件再重写）
  $prodEnvPath = Join-Path $ProdRoot 'prod.env'
  $wroteProdEnv = $false
  if ((Test-Path -LiteralPath $prodEnvPath) -and (-not $Force)) {
    Write-Host ("[install] prod.env 已存在，保留原文件：{0}（如需按参数重写请加 -Force）" -f $prodEnvPath)
  } else {
    if (Test-Path -LiteralPath $prodEnvPath) {
      $bak = $prodEnvPath + '.bak-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
      Copy-Item -LiteralPath $prodEnvPath -Destination $bak -Force
      Write-Host ("[install] 已备份旧 prod.env 到 {0}" -f $bak)
    }
    $content = Get-Content -LiteralPath $templateEnv -Raw -Encoding UTF8
    $originList = ("https://{0}:{1},https://localhost:{1},https://127.0.0.1:{1}" -f $LanIp, $HttpsPort)
    $content = Set-EnvLine $content 'PROD_APP_DIR' $AppRoot
    $content = Set-EnvLine $content 'API_PORT' ([string]$ApiPort)
    $content = Set-EnvLine $content 'PORT' ([string]$ApiPort)
    $content = Set-EnvLine $content 'PROD_API_UPSTREAM' ("http://127.0.0.1:{0}" -f $ApiPort)
    $content = Set-EnvLine $content 'WEB_ORIGIN' $originList
    $content = Set-EnvLine $content 'PROD_HTTPS_PORT' ([string]$HttpsPort)
    $content = Set-EnvLine $content 'PROD_HTTP_PORT' ([string]$HttpPort)
    $content = Set-EnvLine $content 'PROD_BIND_HOST' $BindHost
    $content = Set-EnvLine $content 'PROD_CERT_FILE' $certFile
    $content = Set-EnvLine $content 'PROD_KEY_FILE' $keyFile
    $content = Set-EnvLine $content 'PROD_BACKUP_DIR' $BackupDir
    $content = Set-EnvLine $content 'PROD_BACKUP_DATABASE' $BackupDatabase
    $content = Set-EnvLine $content 'PROD_ALLOW_COEXIST_WORKER' $(if ($AllowOtherWorkers.IsPresent) { '1' } else { '0' })
    Write-Utf8NoBom $prodEnvPath $content
    $wroteProdEnv = $true
    Write-Host ("[install] 已写入 prod.env（非敏感覆盖配置）：{0}" -f $prodEnvPath)
  }

  # 3) 运行脚本（从模板替换路径）
  $cmdTemplates = @('run-api-prod.cmd', 'run-worker-prod.cmd', 'run-web-prod.cmd')
  foreach ($name in $cmdTemplates) {
    $tpl = Join-Path $windowsDir $name
    if (-not (Test-Path -LiteralPath $tpl)) { Fail "缺少模板：$tpl" }
    $text = Get-Content -LiteralPath $tpl -Raw -Encoding UTF8
    $text = $text.Replace('__PROD_ROOT__', $ProdRoot).Replace('__APP_ROOT__', $AppRoot).Replace('__NODE_EXE__', $nodeExe)
    $target = Join-Path $ProdRoot $name
    Write-Ascii $target $text
    Write-Host ("[install] 已生成 {0}" -f $target)
  }

  Copy-Item -LiteralPath $ensureTemplate -Destination (Join-Path $ProdRoot 'ensure-prod.ps1') -Force
  Write-Host ("[install] 已复制 ensure-prod.ps1 到 {0}" -f (Join-Path $ProdRoot 'ensure-prod.ps1'))

  $watchdogTpl = Join-Path $windowsDir 'watchdog-prod.vbs'
  if (-not (Test-Path -LiteralPath $watchdogTpl)) { Fail "缺少模板：$watchdogTpl" }
  $vbsText = (Get-Content -LiteralPath $watchdogTpl -Raw -Encoding UTF8).Replace('__PROD_ROOT__', $ProdRoot)
  $watchdogVbs = Join-Path $ProdRoot 'watchdog-prod.vbs'
  Write-Ascii $watchdogVbs $vbsText
  Write-Host ("[install] 已生成 {0}" -f $watchdogVbs)

  # 4) 开机启动快捷方式（只写 FluxPM Prod.lnk；不碰 FluxPM Demo.lnk / FluxPM PostgreSQL.lnk / 其他快捷方式）
  $shortcutPath = ''
  if ($NoStartup) {
    Write-Host '[install] -NoStartup：未创建启动文件夹快捷方式。'
  } else {
    if (-not $StartupDir) {
      $StartupDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup'
    }
    if (-not (Test-Path -LiteralPath $StartupDir)) { New-Item -ItemType Directory -Force -Path $StartupDir | Out-Null }
    $shortcutPath = Join-Path $StartupDir $StartupShortcutName
    if ((Test-Path -LiteralPath $shortcutPath) -and (-not $Force)) {
      Write-Host ("[install] 启动快捷方式已存在，未覆盖：{0}（如需覆盖请加 -Force）" -f $shortcutPath)
    } else {
      if ($StartupShortcutName -match 'Demo') { Fail '拒绝写入名称包含 Demo 的启动快捷方式；请使用独立名称（默认 FluxPM Prod.lnk）。' }
      $ws = New-Object -ComObject WScript.Shell
      $lnk = $ws.CreateShortcut($shortcutPath)
      $lnk.TargetPath = Join-Path $env:SystemRoot 'System32\wscript.exe'
      $lnk.Arguments = '"' + $watchdogVbs + '"'
      $lnk.WorkingDirectory = $ProdRoot
      $lnk.WindowStyle = 7
      $lnk.Description = 'FluxPM production watchdog (API/Worker/PG/HTTPS/daily backup)'
      $lnk.Save()
      Write-Host ("[install] 已创建启动快捷方式：{0} -> wscript.exe `"{1}`"" -f $shortcutPath, $watchdogVbs)
    }
  }

  Write-Host ''
  Write-Host '[OK] 生产环境安装完成（未停止演示环境、未启动任何服务）。'
  Write-Host ("     生产根目录：{0}" -f $ProdRoot)
  Write-Host ("     应用目录  ：{0}" -f $AppRoot)
  Write-Host ("     prod.env  ：{0}" -f $prodEnvPath)
  Write-Host ("     证书      ：{0}" -f $certFile)
  Write-Host ("     HTTPS/HTTP/API 端口：{0}/{1}/{2}" -f $HttpsPort, $HttpPort, $ApiPort)
  Write-Host ("     备份目录  ：{0}" -f $BackupDir)
  if ($shortcutPath) { Write-Host ("     启动快捷方式：{0}" -f $shortcutPath) }
  Write-Host '     下一步：确认已执行 pnpm build；切换时按 docs\50 或使用 ops\windows\cutover-prod.ps1（先停演示守护/服务，再启动生产守护）。'
  exit 0
} catch {
  Fail ('安装失败：' + $_.Exception.Message)
}

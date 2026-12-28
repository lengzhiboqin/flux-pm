<#
.SYNOPSIS
  flux-pm 运行包首次初始化：生成/检查 .env.local，执行数据库迁移并创建第一个管理员。

.DESCRIPTION
  面向下载 GitHub 运行包后的新环境，不依赖 pnpm / tsx / drizzle-kit 等开发工具：
  - .env.local 不存在时从 ops\windows\runtime.env.example 生成；未传 -DatabaseUrl 时只复制模板并提示先填写；
  - 传入 -DatabaseUrl / -AdminPassword 等参数时直接写入 .env.local（未传密钥时自动生成随机值）；
  - 使用运行包内自包含的 node packages\db\dist\migrate-cli.js 幂等执行 packages\db\drizzle\*.sql；
  - 使用 node apps\api\dist\seed.js 幂等迁移并在系统无任何用户时创建 ADMIN_* 管理员；
  - 不覆盖已有 .env.local（除非显式 -ForceEnv 且同时提供 -DatabaseUrl 与 -AdminPassword）；
  - 不打印密码、密钥或数据库连接串内容。

.EXAMPLE
  # 先生成 .env.local 模板，手工编辑后再运行本脚本
  powershell -ExecutionPolicy Bypass -File ops\init-runtime.ps1

  # 一步生成配置并初始化数据库与管理员
  powershell -ExecutionPolicy Bypass -File ops\init-runtime.ps1 `
    -DatabaseUrl "postgres://flux_pm_app:数据库密码@127.0.0.1:5433/flux_pm" `
    -AdminPassword "至少8位的强密码"
#>
param(
  [string]$AppRoot = '',
  [string]$TemplateFile = '',
  [string]$EnvFile = '',
  [string]$DatabaseUrl = '',
  [string]$SessionSecret = '',
  [string]$ModelKeySecret = '',
  [string]$AdminUsername = '',
  [string]$AdminPassword = '',
  [string]$AdminDisplayName = '',
  [switch]$ForceEnv,
  [switch]$SkipMigrate,
  [switch]$SkipSeed
)

$ErrorActionPreference = 'Stop'

function Fail([string]$Message) {
  [Console]::Error.WriteLine($Message)
  exit 1
}

function Write-Utf8NoBom([string]$Path, [string]$Text) {
  $enc = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, $Text, $enc)
}

function Set-EnvLine([string]$Text, [string]$Key, [string]$Value) {
  $lines = @($Text -split "`r?`n")
  $found = $false
  $pattern = '^\s*' + [regex]::Escape($Key) + '\s*='
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match $pattern) {
      $lines[$i] = $Key + '=' + $Value
      $found = $true
    }
  }
  if (-not $found) { $lines += ($Key + '=' + $Value) }
  return ($lines -join "`r`n")
}

function Format-EnvValue([string]$Value) {
  if ($Value -match '[\s#]') {
    if ($Value -match '"' -and $Value -match "'") {
      Fail '配置值同时包含单引号与双引号，无法安全写入 .env.local；请改用其他字符。'
    }
    if ($Value -match '"') { return ("'" + $Value + "'") }
    return ('"' + $Value + '"')
  }
  return $Value
}

function Read-EnvMap([string]$Path) {
  $map = @{}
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

function Get-EnvValue([hashtable]$Map, [string]$Key) {
  if ($Map.ContainsKey($Key)) { return [string]$Map[$Key] }
  return ''
}

try {
  if (-not $AppRoot) {
    $AppRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
  } else {
    if (-not (Test-Path -LiteralPath $AppRoot)) { Fail "应用目录不存在：$AppRoot" }
    $AppRoot = (Resolve-Path -LiteralPath $AppRoot).Path
  }

  $migrateCli = Join-Path $AppRoot 'packages\db\dist\migrate-cli.js'
  $seedCli = Join-Path $AppRoot 'apps\api\dist\seed.js'
  if (-not $TemplateFile) { $TemplateFile = Join-Path $AppRoot 'ops\windows\runtime.env.example' }
  if (-not $EnvFile) { $EnvFile = Join-Path $AppRoot '.env.local' }
  $EnvFile = [System.IO.Path]::GetFullPath($EnvFile)

  if (-not $SkipMigrate -and -not (Test-Path -LiteralPath $migrateCli)) { Fail "缺少运行迁移脚本：$migrateCli（请确认使用完整运行包）" }
  if (-not $SkipSeed -and -not (Test-Path -LiteralPath $seedCli)) { Fail "缺少管理员初始化脚本：$seedCli（请确认使用完整运行包）" }

  $nodeCmd = Get-Command node.exe -ErrorAction SilentlyContinue
  $nodeExe = if ($nodeCmd -and $nodeCmd.Source) { $nodeCmd.Source } else { 'C:\Program Files\nodejs\node.exe' }
  if (-not (Test-Path -LiteralPath $nodeExe)) { Fail "找不到 node.exe（期望 $nodeExe）。请先安装 Node.js 24。" }
  & $nodeExe -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)"
  if ($LASTEXITCODE -ne 0) { Fail ('需要 Node.js 24 或更高版本；当前：' + (& $nodeExe --version)) }

  $envExists = Test-Path -LiteralPath $EnvFile
  if ($envExists -and -not $ForceEnv) {
    Write-Host ("[init] 使用已有 .env.local（不覆盖）：{0}" -f $EnvFile)
  } else {
    if (-not (Test-Path -LiteralPath $TemplateFile)) { Fail "缺少环境模板：$TemplateFile" }
    if ($ForceEnv -and [string]::IsNullOrWhiteSpace($DatabaseUrl)) {
      Fail '使用 -ForceEnv 时必须同时提供 -DatabaseUrl 与 -AdminPassword，避免覆盖已有配置。'
    }
    $content = Get-Content -LiteralPath $TemplateFile -Raw -Encoding UTF8
    if ([string]::IsNullOrWhiteSpace($DatabaseUrl)) {
      if ($envExists) { Fail '使用 -ForceEnv 时必须同时提供 -DatabaseUrl 与 -AdminPassword。' }
      Write-Utf8NoBom $EnvFile $content
      Write-Host ("[init] 已从模板生成 {0}" -f $EnvFile)
      Write-Host '       请编辑该文件，至少填写 DATABASE_URL、SESSION_SECRET、MODEL_KEY_SECRET、ADMIN_USERNAME、ADMIN_PASSWORD、ADMIN_DISPLAY_NAME，'
      Write-Host '       然后重新运行本脚本完成数据库迁移与管理员初始化。'
      Write-Host '       （.env.local 含密钥，只留本机，不要提交 Git 或外传。）'
      exit 0
    }

    if ($AdminPassword.Length -lt 8) { Fail '初始化管理员需要 -AdminPassword（至少 8 位）。' }
    if ([string]::IsNullOrWhiteSpace($AdminUsername)) { $AdminUsername = 'admin' }
    if ([string]::IsNullOrWhiteSpace($AdminDisplayName)) { $AdminDisplayName = '管理员' }
    if ([string]::IsNullOrWhiteSpace($SessionSecret)) {
      $SessionSecret = (& $nodeExe -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))").Trim()
    }
    if ([string]::IsNullOrWhiteSpace($ModelKeySecret)) {
      $ModelKeySecret = (& $nodeExe -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64'))").Trim()
    }

    $content = Set-EnvLine $content 'DATABASE_URL' (Format-EnvValue $DatabaseUrl)
    $content = Set-EnvLine $content 'SESSION_SECRET' (Format-EnvValue $SessionSecret)
    $content = Set-EnvLine $content 'MODEL_KEY_SECRET' (Format-EnvValue $ModelKeySecret)
    $content = Set-EnvLine $content 'ADMIN_USERNAME' (Format-EnvValue $AdminUsername)
    $content = Set-EnvLine $content 'ADMIN_PASSWORD' (Format-EnvValue $AdminPassword)
    $content = Set-EnvLine $content 'ADMIN_DISPLAY_NAME' (Format-EnvValue $AdminDisplayName)
    if ($envExists) {
      $bak = $EnvFile + '.bak-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
      Copy-Item -LiteralPath $EnvFile -Destination $bak -Force
      Write-Host ("[init] 已备份原 .env.local：{0}" -f $bak)
    }
    Write-Utf8NoBom $EnvFile $content
    Write-Host ("[init] 已生成 {0}（含随机密钥；未打印任何密钥值）" -f $EnvFile)
  }

  $map = Read-EnvMap $EnvFile
  $dbUrl = Get-EnvValue $map 'DATABASE_URL'
  if (-not $dbUrl -or $dbUrl -match 'replace-with') {
    Fail '请先在 .env.local 中填写真实 DATABASE_URL（当前为空或仍是模板占位符），再重新运行本脚本。'
  }
  if ($dbUrl -notmatch '^postgres(ql)?://') {
    Fail 'DATABASE_URL 格式不正确，应形如 postgres://用户:密码@127.0.0.1:5433/flux_pm。'
  }
  $sessionSecretVal = Get-EnvValue $map 'SESSION_SECRET'
  if (-not $sessionSecretVal -or $sessionSecretVal -match 'replace-with') {
    Fail '请先在 .env.local 中填写 SESSION_SECRET（随机 32 字节 hex），再重新运行本脚本。'
  }
  $modelKeyVal = Get-EnvValue $map 'MODEL_KEY_SECRET'
  if (-not $modelKeyVal -or $modelKeyVal -match 'replace-with') {
    Fail '请先在 .env.local 中填写 MODEL_KEY_SECRET（随机 32 字节 base64 或强口令），再重新运行本脚本。'
  }
  $adminPassVal = Get-EnvValue $map 'ADMIN_PASSWORD'
  if (-not $adminPassVal -or $adminPassVal -match 'replace-with' -or $adminPassVal.Length -lt 8) {
    Fail '请先在 .env.local 中填写 ADMIN_PASSWORD（至少 8 位且不能是模板占位符），再重新运行本脚本。'
  }

  Push-Location -LiteralPath $AppRoot
  try {
    if (-not $SkipMigrate) {
      Write-Host '[init] 正在执行数据库迁移（幂等）...'
      & $nodeExe $migrateCli
      if ($LASTEXITCODE -ne 0) { Fail ('数据库迁移失败（exit=' + $LASTEXITCODE + '）。请检查 DATABASE_URL 与 PostgreSQL 服务。') }
    } else {
      Write-Host '[init] -SkipMigrate：跳过数据库迁移。'
    }
    if (-not $SkipSeed) {
      Write-Host '[init] 正在初始化管理员（系统已有用户时自动跳过）...'
      & $nodeExe $seedCli
      if ($LASTEXITCODE -ne 0) { Fail ('管理员初始化失败（exit=' + $LASTEXITCODE + '）。') }
    } else {
      Write-Host '[init] -SkipSeed：跳过管理员初始化。'
    }
  } finally {
    Pop-Location
  }

  Write-Host ''
  Write-Host '[OK] 运行包初始化完成。'
  Write-Host '     下一步：安装并启动生产守护（见 README.md）：'
  Write-Host '       powershell -ExecutionPolicy Bypass -File ops\windows\install-prod.ps1'
  Write-Host '       wscript.exe "D:\flux-pm-data\prod\watchdog-prod.vbs"'
  Write-Host '     然后用浏览器打开 HTTPS 地址登录（管理员账号来自 .env.local 的 ADMIN_*）。'
  exit 0
} catch {
  Fail ('初始化失败：' + $_.Exception.Message)
}

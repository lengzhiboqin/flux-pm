<#
.SYNOPSIS
  生成 flux-pm 生产用自签 LAN HTTPS 证书（RSA 2048，默认 825 天）。

.DESCRIPTION
  使用 Git 自带的 openssl（或 -OpenSSL 指定路径）生成自签证书与私钥。
  默认输出到 D:\flux-pm-data\prod\certs\lan.crt / lan.key，SAN 包含
  IP:192.168.1.51、IP:127.0.0.1、DNS:localhost 和当前主机名。
  已存在证书时不覆盖，除非显式传 -Force。不打印私钥内容。

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File ops\generate-cert.ps1
  powershell -ExecutionPolicy Bypass -File ops\generate-cert.ps1 -CertDir D:\flux-pm-data\prod-stage6-test\certs -Force
#>
param(
  [string]$CertDir = 'D:\flux-pm-data\prod\certs',
  [string[]]$IP = @('192.168.1.51', '127.0.0.1'),
  [string[]]$Dns = @('localhost'),
  [string]$CertFile = 'lan.crt',
  [string]$KeyFile = 'lan.key',
  [int]$Days = 825,
  [string]$OpenSSL = '',
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

function Fail([string]$Message) {
  [Console]::Error.WriteLine($Message)
  exit 1
}

if ($Days -lt 1 -or $Days -gt 3650) { Fail '有效期 -Days 需要在 1–3650 天之间。' }
if ([string]::IsNullOrWhiteSpace($CertDir)) { Fail '证书目录不能为空。' }

$opensslExe = $OpenSSL
if ([string]::IsNullOrWhiteSpace($opensslExe)) {
  $candidates = @(
    'C:\Program Files\Git\usr\bin\openssl.exe',
    'C:\Program Files\Git\mingw64\bin\openssl.exe',
    'C:\Program Files\OpenSSL-Win64\bin\openssl.exe'
  )
  foreach ($c in $candidates) {
    if (Test-Path -LiteralPath $c) { $opensslExe = $c; break }
  }
  if ([string]::IsNullOrWhiteSpace($opensslExe)) {
    $cmd = Get-Command openssl.exe -ErrorAction SilentlyContinue
    if ($cmd) { $opensslExe = $cmd.Source }
  }
}
if ([string]::IsNullOrWhiteSpace($opensslExe) -or -not (Test-Path -LiteralPath $opensslExe)) {
  Fail '找不到 openssl.exe。请确认已安装 Git for Windows（默认 C:\Program Files\Git\usr\bin\openssl.exe），或用 -OpenSSL 指定路径。'
}

$certPath = Join-Path $CertDir $CertFile
$keyPath = Join-Path $CertDir $KeyFile
if ((Test-Path -LiteralPath $certPath) -or (Test-Path -LiteralPath $keyPath)) {
  if (-not $Force) {
    Fail "证书或私钥已存在（$certPath / $keyPath）。为避免误覆盖，未做任何改动；如确认要重新生成，请加 -Force（重新生成后需要重启生产站点并重新在浏览器/手机信任新证书）。"
  }
}

$allIps = @()
foreach ($item in $IP) {
  $v = ([string]$item).Trim()
  if ($v -and ($allIps -notcontains $v)) { $allIps += $v }
}
$allDns = @()
foreach ($item in $Dns) {
  $v = ([string]$item).Trim()
  if ($v -and ($allDns -notcontains $v)) { $allDns += $v }
}
$hostName = $env:COMPUTERNAME
if ($hostName -and ($allDns -notcontains $hostName)) { $allDns += $hostName }
if ($allIps.Count -eq 0 -and $allDns.Count -eq 0) {
  Fail 'SAN 至少要有一个 IP 或 DNS 条目。'
}

New-Item -ItemType Directory -Force -Path $CertDir | Out-Null
$tempDir = Join-Path $CertDir ('.tmp-gen-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null
$configPath = Join-Path $tempDir 'openssl-san.cnf'
$tempCert = Join-Path $tempDir 'lan.crt'
$tempKey = Join-Path $tempDir 'lan.key'

try {
  $cn = if ($allDns.Count -gt 0) { $allDns[0] } else { $allIps[0] }
  $altLines = @()
  for ($i = 0; $i -lt $allIps.Count; $i++) { $altLines += ("IP.{0} = {1}" -f ($i + 1), $allIps[$i]) }
  for ($i = 0; $i -lt $allDns.Count; $i++) { $altLines += ("DNS.{0} = {1}" -f ($i + 1), $allDns[$i]) }

  $config = @"
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
x509_extensions = v3_req

[dn]
CN = $cn
O = flux-pm LAN

[v3_req]
basicConstraints = critical,CA:TRUE
keyUsage = critical,digitalSignature,keyEncipherment,keyCertSign
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
$($altLines -join "`n")
"@
  [System.IO.File]::WriteAllText($configPath, $config, (New-Object System.Text.UTF8Encoding($false)))

  $reqArgs = @(
    'req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-nodes',
    '-days', [string]$Days,
    '-keyout', $tempKey,
    '-out', $tempCert,
    '-config', $configPath
  )
  $reqLog = Join-Path $tempDir 'req.log'
  $oldEap = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & $opensslExe @reqArgs 2>$reqLog | Out-Null
  $reqCode = $LASTEXITCODE
  $ErrorActionPreference = $oldEap
  if ($reqCode -ne 0) {
    $detail = ''
    if (Test-Path -LiteralPath $reqLog) { $detail = ((Get-Content -LiteralPath $reqLog -Encoding UTF8 | Where-Object { $_ -notmatch '^[.*+]+$' } | Select-Object -Last 3) -join ' ') }
    Fail ("openssl 生成证书失败（exit={0}）：{1}" -f $reqCode, $detail)
  }
  if (-not (Test-Path -LiteralPath $tempCert) -or -not (Test-Path -LiteralPath $tempKey)) {
    Fail 'openssl 没有生成预期的证书或私钥文件。'
  }

  $ErrorActionPreference = 'Continue'
  $summary = @(& $opensslExe x509 -in $tempCert -noout -subject -issuer -dates -fingerprint -sha256 -ext subjectAltName 2>&1 | ForEach-Object { [string]$_ })
  $summaryCode = $LASTEXITCODE
  $ErrorActionPreference = $oldEap
  if ($summaryCode -ne 0) { Fail 'openssl 读取新证书信息失败。' }
  $summaryText = ($summary | Out-String)
  $sanLine = ($summary | Where-Object { $_ -match 'DNS:|IP Address:' } | Out-String)
  foreach ($ipItem in $allIps) {
    if ($sanLine -notmatch [regex]::Escape($ipItem)) { Fail "生成的证书 SAN 缺少 IP:$ipItem" }
  }
  foreach ($dnsItem in $allDns) {
    if ($sanLine -notmatch ('DNS:' + [regex]::Escape($dnsItem))) { Fail "生成的证书 SAN 缺少 DNS:$dnsItem" }
  }

  Move-Item -LiteralPath $tempCert -Destination $certPath -Force
  Move-Item -LiteralPath $tempKey -Destination $keyPath -Force

  Write-Host '[OK] 已生成自签 LAN HTTPS 证书（未输出私钥内容）'
  Write-Host ("证书：{0}" -f $certPath)
  Write-Host ("私钥：{0}（仅本机保存，权限敏感，不要提交 Git 或外传）" -f $keyPath)
  Write-Host ("有效期：{0} 天" -f $Days)
  $summary | ForEach-Object { Write-Host ([string]$_) }
} finally {
  if (Test-Path -LiteralPath $tempDir) {
    Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction SilentlyContinue
  }
}

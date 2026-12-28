<#
.SYNOPSIS
  flux-pm 生产状态自检（只读，不修改任何状态）：PG、API、Worker、HTTPS、HTTP 跳转、磁盘、备份、版本。

.DESCRIPTION
  默认读取 D:\flux-pm-data\prod\prod.env 的端口/路径配置；也可用参数覆盖（dry-run 测试）。
  全部正常输出 OK 并退出 0；有 FAIL 退出 1；WARN 不影响退出码。支持 -Json 输出机器可读结果。
  不会打印密码/token；不会启动/停止/修改任何服务或文件。

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File ops\status.ps1
  powershell -NoProfile -ExecutionPolicy Bypass -File ops\status.ps1 -ProdRoot D:\flux-pm-data\prod-stage6-test -AppRoot <worktree> -ApiPort 8791 -HttpsPort 8445 -HttpPort 8081 -Json
#>
param(
  [string]$ProdRoot = 'D:\flux-pm-data\prod',
  [string]$AppRoot = '',
  [int]$ApiPort = 0,
  [int]$HttpsPort = 0,
  [int]$HttpPort = -1,
  [string]$HttpRedirect = '',
  [string]$EnvFile = '',
  [string]$PgBin = 'C:\PostgreSQL\16\bin',
  [string]$BackupDir = '',
  [string]$CertFile = '',
  [switch]$Json
)

$ErrorActionPreference = 'Continue'
$checks = @()

function Add-Check([string]$Name, [string]$Status, [string]$Message) {
  $script:checks += [ordered]@{ name = $Name; status = $Status; ok = ($Status -ne 'FAIL'); message = $Message }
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

function Test-Truthy([string]$Value) {
  if (-not $Value) { return $false }
  return (@('1', 'true', 'yes', 'on') -contains $Value.Trim().ToLowerInvariant())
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
      $result += [pscustomobject]@{ Id = [int]$p.ProcessId; Norm = (Normalize-Cmd ([string]$p.CommandLine)) }
    }
  } catch { }
  return $result
}

function Invoke-HttpsInsecure([string]$Url, [int]$TimeoutSec = 4) {
  # 自签证书：用 Windows 自带 curl.exe -sk（PowerShell 5.1 的 .NET TLS 回调在后台线程不可用）。
  $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
  if ($curl) {
    try {
      $out = (& $curl.Source '-sk' '--max-time' ([string]$TimeoutSec) '-w' "`n%{http_code}" $Url 2>$null | Out-String)
      $text = $out.TrimEnd("`r", "`n")
      $idx = $text.LastIndexOf("`n")
      if ($idx -lt 0) { return @{ Ok = $false; Code = 0; Body = ''; Error = 'curl 输出格式异常' } }
      $body = $text.Substring(0, $idx)
      $code = 0
      [void][int]::TryParse($text.Substring($idx + 1).Trim(), [ref]$code)
      return @{ Ok = ($code -eq 200); Code = $code; Body = $body; Error = '' }
    } catch {
      return @{ Ok = $false; Code = 0; Body = ''; Error = $_.Exception.Message }
    }
  }
  try {
    if ($PSVersionTable.PSVersion.Major -ge 6) {
      $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec $TimeoutSec -SkipCertificateCheck
      return @{ Ok = ($r.StatusCode -eq 200); Code = [int]$r.StatusCode; Body = [string]$r.Content; Error = '' }
    }
  } catch {
    return @{ Ok = $false; Code = 0; Body = ''; Error = $_.Exception.Message }
  }
  return @{ Ok = $false; Code = 0; Body = ''; Error = '找不到 curl.exe' }
}

function Test-HttpEndpoint([int]$Port, [bool]$ExpectRedirect, [int]$TimeoutSec = 4) {
  $url = ("http://127.0.0.1:{0}/" -f $Port)
  $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
  if ($curl) {
    try {
      $out = (& $curl.Source '-s' '-o' 'NUL' '-w' '%{http_code}|%{redirect_url}' '--max-time' ([string]$TimeoutSec) $url 2>$null | Out-String).Trim()
      $parts = $out -split '\|', 2
      $code = 0
      if (-not [int]::TryParse($parts[0], [ref]$code)) { return @{ Ok = $false; Detail = 'curl parse failed' } }
      if ($ExpectRedirect) {
        $loc = if ($parts.Length -gt 1) { $parts[1] } else { '' }
        return @{ Ok = (($code -eq 301 -or $code -eq 302) -and $loc -match '^https://'); Detail = ("HTTP {0} -> {1}" -f $code, $loc) }
      }
      return @{ Ok = ($code -eq 200); Detail = ("HTTP {0}" -f $code) }
    } catch { }
  }
  try {
    $req = [System.Net.HttpWebRequest]::Create($url)
    $req.Method = 'GET'; $req.Timeout = $TimeoutSec * 1000; $req.AllowAutoRedirect = $false
    $resp = $req.GetResponse()
    $code = [int]$resp.StatusCode
    $loc = [string]$resp.Headers['Location']
    $resp.Close()
    if ($ExpectRedirect) { return @{ Ok = (($code -eq 301 -or $code -eq 302) -and $loc -match '^https://'); Detail = ("HTTP {0} -> {1}" -f $code, $loc) } }
    return @{ Ok = ($code -eq 200); Detail = ("HTTP {0}" -f $code) }
  } catch [System.Net.WebException] {
    if ($_.Exception.Response) {
      $code = [int]$_.Exception.Response.StatusCode
      $loc = [string]$_.Exception.Response.Headers['Location']
      if ($ExpectRedirect) { return @{ Ok = (($code -eq 301 -or $code -eq 302) -and $loc -match '^https://'); Detail = ("HTTP {0} -> {1}" -f $code, $loc) } }
      return @{ Ok = ($code -eq 200); Detail = ("HTTP {0}" -f $code) }
    }
    return @{ Ok = $false; Detail = $_.Exception.Message }
  } catch {
    return @{ Ok = $false; Detail = $_.Exception.Message }
  }
}

try {
  $prodRootResolved = $ProdRoot
  if ($prodRootResolved -and (Test-Path -LiteralPath $prodRootResolved)) {
    try { $prodRootResolved = (Resolve-Path -LiteralPath $prodRootResolved).Path } catch { }
  }
  $prodEnvPath = Join-Path $prodRootResolved 'prod.env'
  $prodEnv = Read-EnvFile $prodEnvPath

  if (-not $AppRoot) {
    if ($prodEnv.ContainsKey('PROD_APP_DIR') -and $prodEnv['PROD_APP_DIR']) { $AppRoot = [string]$prodEnv['PROD_APP_DIR'] } else { $AppRoot = 'D:\flux-pm' }
  }
  if (Test-Path -LiteralPath $AppRoot) { $AppRoot = (Resolve-Path -LiteralPath $AppRoot).Path }
  if (-not $EnvFile) { $EnvFile = Join-Path $AppRoot '.env.local' }

  $apiPortValue = if ($PSBoundParameters.ContainsKey('ApiPort')) { $ApiPort } elseif ($prodEnv.ContainsKey('API_PORT') -and $prodEnv['API_PORT']) { [int]$prodEnv['API_PORT'] } else { 8790 }
  $httpsPortValue = if ($PSBoundParameters.ContainsKey('HttpsPort')) { $HttpsPort } elseif ($prodEnv.ContainsKey('PROD_HTTPS_PORT') -and $prodEnv['PROD_HTTPS_PORT']) { [int]$prodEnv['PROD_HTTPS_PORT'] } else { 8443 }
  $httpPortValue = if ($PSBoundParameters.ContainsKey('HttpPort')) { $HttpPort } elseif ($prodEnv.ContainsKey('PROD_HTTP_PORT') -and $prodEnv['PROD_HTTP_PORT'] -ne '') { [int]$prodEnv['PROD_HTTP_PORT'] } else { 8080 }
  $redirectRaw = if ($HttpRedirect) { $HttpRedirect } elseif ($prodEnv.ContainsKey('PROD_HTTP_REDIRECT')) { [string]$prodEnv['PROD_HTTP_REDIRECT'] } else { '1' }
  $httpRedirectValue = Test-Truthy $redirectRaw
  if (-not $BackupDir) {
    if ($prodEnv.ContainsKey('PROD_BACKUP_DIR') -and $prodEnv['PROD_BACKUP_DIR']) { $BackupDir = [string]$prodEnv['PROD_BACKUP_DIR'] } else { $BackupDir = 'D:\flux-pm-data\backups' }
  }
  if (-not $CertFile) {
    if ($prodEnv.ContainsKey('PROD_CERT_FILE') -and $prodEnv['PROD_CERT_FILE']) { $CertFile = [string]$prodEnv['PROD_CERT_FILE'] } else { $CertFile = 'D:\flux-pm-data\prod\certs\lan.crt' }
  }

  # 1) PostgreSQL 5433
  $db = $null
  if (-not (Test-Path -LiteralPath $EnvFile)) {
    Add-Check 'postgresql' 'FAIL' ("找不到环境文件 {0}，无法读取数据库连接串。" -f $EnvFile)
  } else {
    $db = Resolve-DbParams (Read-EnvFile $EnvFile)
    $psql = Join-Path $PgBin 'psql.exe'
    if (-not (Test-Path -LiteralPath $psql)) {
      Add-Check 'postgresql' 'FAIL' ("找不到 psql：{0}" -f $psql)
    } else {
      $old = $env:PGPASSWORD
      try {
        $env:PGPASSWORD = $db.Password
        $out = (& $psql '-w' '-h' $db.Host '-p' ([string]$db.Port) '-U' $db.User '-d' $db.Database '-At' '-c' 'select 1;' 2>&1 | Out-String).Trim()
        $code = $LASTEXITCODE
      } finally {
        if ($null -eq $old) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue } else { $env:PGPASSWORD = $old }
      }
      if ($code -eq 0 -and $out -eq '1') {
        Add-Check 'postgresql' 'OK' ("{0}:{1}/{2} 可连接（psql select 1 = 1）" -f $db.Host, $db.Port, $db.Database)
      } else {
        Add-Check 'postgresql' 'FAIL' ("{0}:{1}/{2} 连接失败：{3}" -f $db.Host, $db.Port, $db.Database, ($out -replace "`r?`n", ' '))
      }
    }
  }

  # 2) API 健康
  $apiVersion = ''
  try {
    $r = Invoke-WebRequest -Uri ("http://127.0.0.1:{0}/api/health" -f $apiPortValue) -UseBasicParsing -TimeoutSec 5
    $payload = $null
    try { $payload = $r.Content | ConvertFrom-Json } catch { }
    $ok = ($r.StatusCode -eq 200) -and ($payload -and $payload.ok -eq $true -and $payload.data -and $payload.data.status -eq 'ok')
    if ($ok) {
      $apiVersion = [string]$payload.data.version
      Add-Check 'api' 'OK' ("http://127.0.0.1:{0}/api/health 200，status=ok，version={1}，database={2}" -f $apiPortValue, $apiVersion, $payload.data.database)
    } else {
      Add-Check 'api' 'FAIL' ("http://127.0.0.1:{0}/api/health 返回异常（HTTP {1}）" -f $apiPortValue, $r.StatusCode)
    }
  } catch {
    Add-Check 'api' 'FAIL' ("http://127.0.0.1:{0}/api/health 无法访问：{1}" -f $apiPortValue, $_.Exception.Message)
  }

  # 3) Worker 进程数
  $allNodes = Get-NodeProcesses
  $workerNeedle = Normalize-Cmd ([System.IO.Path]::GetFullPath((Join-Path $AppRoot 'apps\worker\dist\index.js')))
  $prodWorkers = @($allNodes | Where-Object { $_.Norm.Contains($workerNeedle) })
  $allWorkers = @($allNodes | Where-Object { $_.Norm -match 'apps\\worker\\dist\\index\.js' })
  $otherWorkers = @($allWorkers | Where-Object { -not $_.Norm.Contains($workerNeedle) })
  $prodIds = ($prodWorkers | ForEach-Object { $_.Id }) -join ','
  $otherIds = ($otherWorkers | ForEach-Object { $_.Id }) -join ','
  if ($prodWorkers.Count -eq 1 -and $otherWorkers.Count -eq 0) {
    Add-Check 'worker' 'OK' ("生产 Worker 1 个（pid={0}），无其他 Worker 进程" -f $prodIds)
  } elseif ($prodWorkers.Count -eq 1 -and $otherWorkers.Count -gt 0) {
    Add-Check 'worker' 'WARN' ("生产 Worker 1 个（pid={0}），但另有其他 Worker 进程（pid={1}）；请确认它们不在同一数据库抢任务（切换后应停掉演示 Worker）" -f $prodIds, $otherIds)
  } elseif ($prodWorkers.Count -gt 1) {
    Add-Check 'worker' 'FAIL' ("生产 Worker 进程数={0}（pid={1}，应为 1）" -f $prodWorkers.Count, $prodIds)
  } else {
    Add-Check 'worker' 'FAIL' ("生产 Worker 未运行（应为 1 个；其他 Worker 进程 pid={0}）" -f $(if ($otherIds) { $otherIds } else { '无' }))
  }

  # 4) HTTPS 站点（首页 + /api/health，自签证书跳过校验）
  $h = Invoke-HttpsInsecure ("https://127.0.0.1:{0}/api/health" -f $httpsPortValue) 5
  $idx = Invoke-HttpsInsecure ("https://127.0.0.1:{0}/" -f $httpsPortValue) 5
  $hp = $null
  try { $hp = $h.Body | ConvertFrom-Json } catch { }
  $hOk = $h.Ok -and ($hp -and $hp.ok -eq $true -and $hp.data -and $hp.data.status -eq 'ok')
  $iOk = $idx.Ok -and ([string]$idx.Body -match 'id="app"')
  if ($hOk -and $iOk) {
    Add-Check 'https' 'OK' ("https://127.0.0.1:{0}/ 首页 200 且 /api/health 经反代返回 ok（version={1}）" -f $httpsPortValue, [string]$hp.data.version)
  } else {
    Add-Check 'https' 'FAIL' ("https://127.0.0.1:{0} 检查失败：healthOk={1} indexOk={2}；health={3} index={4}" -f $httpsPortValue, $hOk, $iOk, ($h.Error + ' HTTP ' + $h.Code), ($idx.Error + ' HTTP ' + $idx.Code))
  }

  # 5) 证书有效期与 SAN 摘要
  if (Test-Path -LiteralPath $CertFile) {
    $opensslCandidates = @('C:\Program Files\Git\usr\bin\openssl.exe', 'C:\Program Files\Git\mingw64\bin\openssl.exe')
    $opensslExe = ''
    foreach ($c in $opensslCandidates) { if (Test-Path -LiteralPath $c) { $opensslExe = $c; break } }
    if ($opensslExe) {
      $certOut = (& $opensslExe x509 -in $CertFile -noout -enddate -ext subjectAltName 2>&1 | Out-String)
      $notAfter = ''
      if ($certOut -match 'notAfter=(.+)') { $notAfter = $matches[1].Trim() }
      $daysLeft = $null
      if ($notAfter) {
        try {
          $normDate = ($notAfter -replace '\s+', ' ')
          $parsedDate = [datetime]::ParseExact($normDate, 'MMM d HH:mm:ss yyyy GMT', [System.Globalization.CultureInfo]::InvariantCulture)
          $daysLeft = [math]::Floor(($parsedDate.ToUniversalTime() - [datetime]::UtcNow).TotalDays)
        } catch { }
      }
      $sanText = ''
      $sanLine = ($certOut -split "`r?`n" | Where-Object { $_ -match 'IP Address:|DNS:' } | Select-Object -First 1)
      if ($sanLine) { $sanText = $sanLine.Trim() }
      if ($null -ne $daysLeft) {
        if ($daysLeft -le 0) { Add-Check 'certificate' 'FAIL' ("证书已过期：{0}" -f $CertFile) }
        elseif ($daysLeft -lt 30) { Add-Check 'certificate' 'WARN' ("证书剩余 {0} 天（{1}），建议尽快轮换；SAN：{2}" -f $daysLeft, $notAfter, $sanText) }
        else { Add-Check 'certificate' 'OK' ("{0}，剩余 {1} 天；SAN：{2}" -f $notAfter, $daysLeft, $sanText) }
      } else {
        Add-Check 'certificate' 'OK' ("证书存在：{0}（未解析到到期时间）" -f $CertFile)
      }
    } else {
      Add-Check 'certificate' 'WARN' ("证书存在：{0}（未找到 openssl，跳过有效期检查）" -f $CertFile)
    }
  } else {
    Add-Check 'certificate' 'FAIL' ("找不到证书文件：{0}" -f $CertFile)
  }

  # 6) HTTP 8080 跳转 / 直出
  if ($httpPortValue -eq 0) {
    Add-Check 'http' 'WARN' 'HTTP 端口已设为 0（未监听 HTTP；只提供 HTTPS）'
  } else {
    $httpRes = Test-HttpEndpoint $httpPortValue $httpRedirectValue 4
    if ($httpRedirectValue) {
      if ($httpRes.Ok) { Add-Check 'http' 'OK' ("http://127.0.0.1:{0}/ 已跳转 HTTPS：{1}" -f $httpPortValue, $httpRes.Detail) }
      else { Add-Check 'http' 'FAIL' ("http://127.0.0.1:{0}/ 未按预期 301/302 跳转 HTTPS：{1}" -f $httpPortValue, $httpRes.Detail) }
    } else {
      if ($httpRes.Ok) { Add-Check 'http' 'OK' ("http://127.0.0.1:{0}/ 直出 HTTP 200（PROD_HTTP_REDIRECT=0 排障模式）" -f $httpPortValue) }
      else { Add-Check 'http' 'FAIL' ("http://127.0.0.1:{0}/ HTTP 直出失败：{1}" -f $httpPortValue, $httpRes.Detail) }
    }
  }

  # 7) 磁盘空间
  try {
    $driveLetter = ''
    if ($prodRootResolved -match '^([A-Za-z]):') { $driveLetter = $matches[1].ToUpperInvariant() }
    if (-not $driveLetter -and $AppRoot -match '^([A-Za-z]):') { $driveLetter = $matches[1].ToUpperInvariant() }
    if (-not $driveLetter) { $driveLetter = 'D' }
    $disk = Get-CimInstance Win32_LogicalDisk -Filter ("DeviceID='{0}:'" -f $driveLetter) -ErrorAction SilentlyContinue
    if ($disk) {
      $freeGb = [math]::Round($disk.FreeSpace / 1GB, 2)
      $totalGb = [math]::Round($disk.Size / 1GB, 2)
      $pct = if ($disk.Size -gt 0) { [math]::Round(($disk.FreeSpace / $disk.Size) * 100, 1) } else { 0 }
      if ($freeGb -ge 5 -and $pct -ge 10) { Add-Check 'disk' 'OK' ("{0}: 剩余 {1} GB / 共 {2} GB（{3}%）" -f $driveLetter, $freeGb, $totalGb, $pct) }
      elseif ($freeGb -lt 1) { Add-Check 'disk' 'FAIL' ("{0}: 剩余空间过少 {1} GB（{2}%），请立即清理日志/备份/工作区" -f $driveLetter, $freeGb, $pct) }
      else { Add-Check 'disk' 'WARN' ("{0}: 剩余 {1} GB / 共 {2} GB（{3}%），建议清理旧文件" -f $driveLetter, $freeGb, $totalGb, $pct) }
    } else {
      Add-Check 'disk' 'WARN' ("未读取到磁盘 {0}: 的信息" -f $driveLetter)
    }
  } catch {
    Add-Check 'disk' 'WARN' ('磁盘检查失败：' + $_.Exception.Message)
  }

  # 8) 最近备份（24 小时内）
  try {
    if (-not (Test-Path -LiteralPath $BackupDir)) {
      Add-Check 'backup' 'FAIL' ("备份目录不存在：{0}" -f $BackupDir)
    } else {
      $latest = Get-ChildItem -LiteralPath $BackupDir -Filter 'flux-pm-backup-*.zip' -File -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
      if (-not $latest) {
        Add-Check 'backup' 'FAIL' ("备份目录 {0} 中没有 flux-pm-backup-*.zip" -f $BackupDir)
      } else {
        $ageHours = [math]::Round(((Get-Date) - $latest.LastWriteTime).TotalHours, 2)
        $sizeMb = [math]::Round($latest.Length / 1MB, 2)
        $hasSha = Test-Path -LiteralPath ($latest.FullName + '.sha256')
        if ($ageHours -gt 24) {
          Add-Check 'backup' 'FAIL' ("最近备份 {0} 已 {1} 小时前（>24h），大小 {2} MB；请检查每日备份任务" -f $latest.Name, $ageHours, $sizeMb)
        } elseif (-not $hasSha) {
          Add-Check 'backup' 'WARN' ("最近备份 {0}：{1} 小时前，{2} MB（缺少 .sha256 校验文件）" -f $latest.Name, $ageHours, $sizeMb)
        } else {
          Add-Check 'backup' 'OK' ("最近备份 {0}：{1} 小时前，{2} MB，校验文件存在" -f $latest.Name, $ageHours, $sizeMb)
        }
      }
    }
  } catch {
    Add-Check 'backup' 'WARN' ('备份检查失败：' + $_.Exception.Message)
  }

  # 9) git 提交与版本
  try {
    $pkgVersion = ''
    $pkgPath = Join-Path $AppRoot 'package.json'
    if (Test-Path -LiteralPath $pkgPath) {
      try { $pkgVersion = [string]((Get-Content -LiteralPath $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json).version) } catch { }
    }
    $gitCommit = ''
    $gitBranch = ''
    $dirtyCount = 0
    try {
      $gitCommit = (& git -C $AppRoot rev-parse --short HEAD 2>$null | Out-String).Trim()
      $gitBranch = (& git -C $AppRoot rev-parse --abbrev-ref HEAD 2>$null | Out-String).Trim()
      $dirtyText = (& git -C $AppRoot status --porcelain 2>$null | Out-String).Trim()
      if ($dirtyText) { $dirtyCount = @($dirtyText -split "`r?`n" | Where-Object { $_.Trim() }).Count }
    } catch { }
    if (-not $gitCommit) {
      Add-Check 'version' 'WARN' ("version={0}；无法读取 git 提交（{1} 可能不是 git 仓库）" -f $pkgVersion, $AppRoot)
    } elseif ($dirtyCount -gt 0) {
      Add-Check 'version' 'WARN' ("version={0}，commit={1}（{2}），工作区有 {3} 个未提交改动" -f $pkgVersion, $gitCommit, $gitBranch, $dirtyCount)
    } else {
      Add-Check 'version' 'OK' ("version={0}，commit={1}（{2}），工作区干净" -f $pkgVersion, $gitCommit, $gitBranch)
    }
  } catch {
    Add-Check 'version' 'WARN' ('版本检查失败：' + $_.Exception.Message)
  }

  $failCount = @($checks | Where-Object { $_.status -eq 'FAIL' }).Count
  $warnCount = @($checks | Where-Object { $_.status -eq 'WARN' }).Count
  $overall = ($failCount -eq 0)
  $report = [ordered]@{
    ok = $overall
    generatedAt = (Get-Date).ToString('o')
    prodRoot = $prodRootResolved
    appRoot = $AppRoot
    ports = [ordered]@{ api = $apiPortValue; https = $httpsPortValue; http = $httpPortValue; httpRedirect = $httpRedirectValue }
    summary = [ordered]@{ fail = $failCount; warn = $warnCount; ok = @($checks | Where-Object { $_.status -eq 'OK' }).Count }
    checks = $checks
  }

  if ($Json) {
    Write-Output ($report | ConvertTo-Json -Depth 6)
  } else {
    Write-Host ("flux-pm 生产状态自检  {0}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
    Write-Host ("生产根目录：{0}；应用目录：{1}；端口 API={2} HTTPS={3} HTTP={4}" -f $prodRootResolved, $AppRoot, $apiPortValue, $httpsPortValue, $httpPortValue)
    foreach ($c in $checks) {
      Write-Host ("[{0}] {1}: {2}" -f $c.status, $c.name, $c.message)
    }
    $verdict = if ($overall) { 'OK（无 FAIL，可继续观察 WARN）' } else { 'FAIL（存在必须处理的问题）' }
    Write-Host ("结果：{0}；OK={1} WARN={2} FAIL={3}" -f $verdict, $report.summary.ok, $warnCount, $failCount)
  }
  if ($overall) { exit 0 } else { exit 1 }
} catch {
  if ($Json) {
    Write-Output ((@{ ok = $false; error = $_.Exception.Message; checks = $checks } | ConvertTo-Json -Depth 6))
  } else {
    Write-Host ('[FAIL] status 自检异常：' + $_.Exception.Message)
  }
  exit 1
}

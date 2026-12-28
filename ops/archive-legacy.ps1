<#
.SYNOPSIS
  旧系统数据只读归档：复制旧 .flux-pm 运行数据到 D:\flux-pm-data\archive\legacy-flux-pm-20261227 并生成 zip/清单/SHA256。

.DESCRIPTION
  - 源目录默认 D:\flux-pm\.recovery\backup-20261227-phase0\flux-pm-home；只读取，不修改/不删除源目录。
  - 归档目录默认 D:\flux-pm-data\archive\legacy-flux-pm-20261227（不在 git 仓库内）：
      flux-pm-home\                  只读解压副本（便于直接查看）
      legacy-flux-pm-home-20261227.zip  只读压缩包（含 flux-pm-home\）
      legacy-flux-pm-home-20261227.zip.sha256
      legacy-archive-manifest.json   文件数/大小/逐文件 SHA256/敏感文件提示/来源/时间/归档人
      SHA256SUMS.txt
  - 自动检查敏感配置（只记录路径，不打印内容）、源目录是否被改动、是否位于 git 仓库、
    是否存在旧系统自启动快捷方式/进程/8788 端口（只读核对，不删除任何快捷方式或进程）。
  - 归档只读，不写回生产库。

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File ops\archive-legacy.ps1
#>
param(
  [string]$Source = 'D:\flux-pm\.recovery\backup-20261227-phase0\flux-pm-home',
  [string]$ArchiveRoot = 'D:\flux-pm-data\archive\legacy-flux-pm-20261227',
  [string]$ArchiveId = 'legacy-flux-pm-20261227',
  [string]$RepoRoot = 'D:\flux-pm',
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

function Fail([string]$Message) {
  [Console]::Error.WriteLine($Message)
  exit 1
}

function Get-Sha256([string]$Path) {
  return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
}

function Get-TreeInfo([string]$Root) {
  $rootFull = (Resolve-Path -LiteralPath $Root).Path.TrimEnd('\')
  $files = @(Get-ChildItem -LiteralPath $rootFull -Recurse -Force -File | Sort-Object FullName)
  $list = @()
  $total = 0L
  $hashInput = New-Object System.Text.StringBuilder
  foreach ($f in $files) {
    $rel = $f.FullName.Substring($rootFull.Length).TrimStart('\').Replace('\', '/')
    $sha = Get-Sha256 $f.FullName
    $list += [ordered]@{ path = $rel; bytes = [long]$f.Length; sha256 = $sha }
    $total += [long]$f.Length
    [void]$hashInput.Append(($rel + '|' + $f.Length + '|' + $sha + "`n"))
  }
  $treeSha = ''
  try {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($hashInput.ToString())
    $alg = [System.Security.Cryptography.SHA256]::Create()
    try {
      $treeSha = ([BitConverter]::ToString($alg.ComputeHash($bytes)) -replace '-', '').ToLowerInvariant()
    } finally { $alg.Dispose() }
  } catch { }
  return @{ Files = $list; Count = $list.Count; TotalBytes = $total; TreeSha256 = $treeSha }
}

function Write-Utf8NoBom([string]$Path, [string]$Text) {
  $enc = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, $Text, $enc)
}

function Set-ReadOnlyFile([string]$Path) {
  try {
    $item = Get-Item -LiteralPath $Path -Force
    if (-not $item.PSIsContainer) { $item.Attributes = $item.Attributes -bor [System.IO.FileAttributes]::ReadOnly }
  } catch { }
}

try {
  if (-not (Test-Path -LiteralPath $Source)) { Fail "源目录不存在：$Source" }
  $sourceFull = (Resolve-Path -LiteralPath $Source).Path
  $archiveFull = [System.IO.Path]::GetFullPath($ArchiveRoot)
  if (Test-Path -LiteralPath $archiveFull) {
    $existing = @(Get-ChildItem -LiteralPath $archiveFull -Force -ErrorAction SilentlyContinue)
    if ($existing.Count -gt 0 -and (-not $Force)) {
      Fail ("归档目录已存在且非空：{0}。为避免覆盖只读归档，未做任何改动；如确认要重建请加 -Force（会先删除该归档目录内容）。" -f $archiveFull)
    }
    if ($existing.Count -gt 0 -and $Force) {
      Remove-Item -LiteralPath $archiveFull -Recurse -Force
    }
  }
  New-Item -ItemType Directory -Force -Path $archiveFull | Out-Null

  Write-Host ("[archive] 读取源目录（只读）：{0}" -f $sourceFull)
  $before = Get-TreeInfo $sourceFull
  if ($before.Count -eq 0) { Fail '源目录为空，无法归档。' }

  $extractDir = Join-Path $archiveFull 'flux-pm-home'
  $robocopy = Join-Path $env:SystemRoot 'System32\robocopy.exe'
  if (Test-Path -LiteralPath $robocopy) {
    $rcOut = (& $robocopy $sourceFull $extractDir '/E' '/COPY:DAT' '/R:1' '/W:1' '/NFL' '/NDL' '/NJH' '/NJS' '/NP' 2>&1 | Out-String)
    $rc = $LASTEXITCODE
    if ($rc -ge 8) { Fail ("robocopy 复制失败（exit={0}）：{1}" -f $rc, $rcOut.Trim()) }
  } else {
    New-Item -ItemType Directory -Force -Path $extractDir | Out-Null
    Copy-Item -Path (Join-Path $sourceFull '*') -Destination $extractDir -Recurse -Force
  }
  if (-not (Test-Path -LiteralPath $extractDir)) { Fail '复制后未找到归档解压目录。' }

  $copied = Get-TreeInfo $extractDir
  if ($copied.Count -ne $before.Count) {
    Fail ("复制后文件数不一致：源={0}，归档={1}" -f $before.Count, $copied.Count)
  }
  $beforeMap = @{}
  foreach ($f in $before.Files) { $beforeMap[$f.path] = $f.sha256 }
  foreach ($f in $copied.Files) {
    if (-not $beforeMap.ContainsKey($f.path)) { Fail ("归档多出文件：{0}" -f $f.path) }
    if ($beforeMap[$f.path] -ne $f.sha256) { Fail ("归档文件内容不一致：{0}" -f $f.path) }
  }

  # 设为只读（文件属性）。
  foreach ($f in (Get-ChildItem -LiteralPath $extractDir -Recurse -Force -File)) { Set-ReadOnlyFile $f.FullName }

  # 打包 zip（含顶层 flux-pm-home 目录）。
  $zipPath = Join-Path $archiveFull ("legacy-flux-pm-home-20261227.zip")
  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  # 用 .NET ZipFile 打包（Compress-Archive 会跳过隐藏文件，如 worktree 的 .git 文件）。
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [System.IO.Compression.ZipFile]::CreateFromDirectory(
    $extractDir,
    $zipPath,
    [System.IO.Compression.CompressionLevel]::Optimal,
    $true
  )
  if (-not (Test-Path -LiteralPath $zipPath)) { Fail '压缩归档失败：未生成 zip。' }
  $zipBytes = (Get-Item -LiteralPath $zipPath).Length
  $zipSha = Get-Sha256 $zipPath
  $shaPath = $zipPath + '.sha256'
  Write-Utf8NoBom $shaPath ("{0}  {1}`n" -f $zipSha, (Split-Path $zipPath -Leaf))

  # 敏感配置识别（只记录路径，绝不输出/记录内容）。
  $sensitiveNamePattern = '(^|[\\/._-])(auth|oauth|token|tokens|secret|secrets|credential|credentials|password|passwd|cookie|session)([\\/._-]|$)'
  $sensitiveFiles = @()
  $contentPattern = '("(access_token|refresh_token|client_secret|password|token|secret)"\s*:|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{20,}|gitee_[A-Za-z0-9]{10,}|sk-[A-Za-z0-9]{16,})'
  foreach ($f in $before.Files) {
    $reasons = @()
    if ($f.path -match $sensitiveNamePattern) { $reasons += 'sensitive-name' }
    if ($f.path -match '(^|/)oauth-app\.json$') { $reasons += 'oauth-app-config' }
    $full = Join-Path $extractDir ($f.path.Replace('/', '\'))
    if ((Test-Path -LiteralPath $full) -and $f.bytes -lt 1048576) {
      try {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        if (@('.json', '.txt', '.md', '.vbs', '.cmd', '.ps1', '.yaml', '.yml', '.ini', '.config', '.bak', '') -contains $ext) {
          $text = Get-Content -LiteralPath $full -Raw -Encoding UTF8 -ErrorAction SilentlyContinue
          if ($text -and ($text -match $contentPattern)) { $reasons += 'sensitive-content-pattern' }
        }
      } catch { }
    }
    if ($reasons.Count -gt 0) {
      $sensitiveFiles += [ordered]@{ path = $f.path; reasons = @($reasons | Select-Object -Unique) }
    }
  }

  # 源目录是否保持未改动。
  $after = Get-TreeInfo $sourceFull
  $sourceUnmodified = ($before.TreeSha256 -eq $after.TreeSha256) -and ($before.Count -eq $after.Count)

  # 是否在 git 仓库内 / 源目录是否被忽略。
  $insideGitRepo = $false
  $dir = $archiveFull
  for ($i = 0; $i -lt 10; $i++) {
    if (Test-Path -LiteralPath (Join-Path $dir '.git')) { $insideGitRepo = $true; break }
    $parent = Split-Path $dir -Parent
    if (-not $parent -or $parent -eq $dir) { break }
    $dir = $parent
  }
  $sourceIgnored = $false
  $sourceTracked = $false
  try {
    & git -C $RepoRoot check-ignore -q '.recovery' 2>$null
    $sourceIgnored = ($LASTEXITCODE -eq 0)
    $trackedOut = (& git -C $RepoRoot ls-files '.recovery' 2>$null | Out-String).Trim()
    $sourceTracked = [bool]$trackedOut
  } catch { }

  # 旧系统自启动/进程/端口只读核对。
  $startupDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup'
  $startupNames = @()
  $legacyStartupMatches = @()
  if (Test-Path -LiteralPath $startupDir) {
    $ws = $null
    try { $ws = New-Object -ComObject WScript.Shell } catch { }
    foreach ($item in (Get-ChildItem -LiteralPath $startupDir -Force -ErrorAction SilentlyContinue)) {
      if ($item.Name -in @('desktop.ini')) { continue }
      $startupNames += $item.Name
      $target = ''
      $argsText = ''
      if ($item.Extension -ieq '.lnk' -and $ws) {
        try { $sc = $ws.CreateShortcut($item.FullName); $target = [string]$sc.TargetPath; $argsText = [string]$sc.Arguments } catch { }
      }
      $probe = ($item.Name + ' ' + $target + ' ' + $argsText)
      if ($probe -match '(flux-pm-home|start-loop\.vbs|run-scan\.vbs|open-console\.vbs|\.flux-pm\b|loop\.mjs|scan\.mjs)') {
        $legacyStartupMatches += [ordered]@{ name = $item.Name; target = $target; arguments = $argsText }
      }
    }
  }
  $legacyProcesses = @()
  try {
    $procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue
    foreach ($p in $procs) {
      $cmd = [string]$p.CommandLine
      if (-not $cmd) { continue }
      if ($cmd -match '(flux-pm-home|start-loop\.vbs|run-scan\.vbs|open-console\.vbs|\\\.flux-pm\\|flux-pm\\server\\loop|flux-pm\\server\\scan)') {
        $legacyProcesses += [ordered]@{ pid = [int]$p.ProcessId; name = [string]$p.Name; commandLine = $cmd }
      }
    }
  } catch { }
  $port8788 = $false
  try {
    $l = Get-NetTCPConnection -LocalPort 8788 -State Listen -ErrorAction SilentlyContinue
    $port8788 = [bool]$l
  } catch { }

  $now = Get-Date
  $manifest = [ordered]@{
    schemaVersion = 1
    archiveId = $ArchiveId
    archivedAt = $now.ToString('o')
    archivedAtLocal = $now.ToString('yyyy-MM-dd HH:mm:ss zzz')
    archivedBy = $env:USERNAME
    host = $env:COMPUTERNAME
    source = [ordered]@{
      path = $sourceFull
      fileCount = $before.Count
      totalBytes = $before.TotalBytes
      treeSha256 = $before.TreeSha256
      unmodifiedAfterArchive = $sourceUnmodified
      insideRepoWorkingTree = $true
      ignoredByGit = $sourceIgnored
      trackedByGit = $sourceTracked
    }
    archive = [ordered]@{
      root = $archiveFull
      extractedDir = $extractDir
      zipFile = $zipPath
      zipBytes = $zipBytes
      zipSha256 = $zipSha
      zipSha256File = $shaPath
      fileCount = $copied.Count
      totalBytes = $copied.TotalBytes
      treeSha256 = $copied.TreeSha256
      readOnly = $true
      outsideGitRepo = (-not $insideGitRepo)
    }
    files = $copied.Files
    sensitive = [ordered]@{
      containsSensitiveConfig = ($sensitiveFiles.Count -gt 0)
      sensitiveFileCount = $sensitiveFiles.Count
      files = $sensitiveFiles
      handling = '仅限本机管理员只读查阅；不要提交 Git、不要外传、不要在聊天/文档/截图里打印内容。'
    }
    legacyRuntimeCheck = [ordered]@{
      startShortcutNames = $startupNames
      legacyStartupShortcutMatches = $legacyStartupMatches
      legacyProcessMatches = $legacyProcesses
      port8788Listening = $port8788
      note = '只读核对，未删除任何快捷方式/进程；如发现旧自启动或旧进程，交由 JACK/主人决定处理。'
    }
    notes = '旧系统数据只读归档，不迁移、不写回生产库；解压副本与 zip 内文件已设为只读。'
  }
  $manifestPath = Join-Path $archiveFull 'legacy-archive-manifest.json'
  Write-Utf8NoBom $manifestPath (($manifest | ConvertTo-Json -Depth 8) + "`n")
  $sumsPath = Join-Path $archiveFull 'SHA256SUMS.txt'
  $sums = @(
    ("{0}  {1}" -f $zipSha, (Split-Path $zipPath -Leaf)),
    ("{0}  legacy-archive-manifest.json" -f (Get-Sha256 $manifestPath))
  ) -join "`n"
  Write-Utf8NoBom $sumsPath ($sums + "`n")

  Set-ReadOnlyFile $zipPath
  Set-ReadOnlyFile $shaPath
  Set-ReadOnlyFile $manifestPath
  Set-ReadOnlyFile $sumsPath

  Write-Host '[OK] 旧系统数据只读归档完成'
  Write-Host ("     归档目录：{0}" -f $archiveFull)
  Write-Host ("     源目录：{0}（{1} 个文件，{2} 字节；未改动={3}）" -f $sourceFull, $before.Count, $before.TotalBytes, $sourceUnmodified)
  Write-Host ("     zip：{0}（{1} 字节；SHA256 {2}）" -f $zipPath, $zipBytes, $zipSha)
  Write-Host ("     解压副本：{0}（文件已设为只读）" -f $extractDir)
  Write-Host ("     清单：{0}" -f $manifestPath)
  Write-Host ("     敏感配置：{0} 个路径（仅记录路径，不显示内容）" -f $sensitiveFiles.Count)
  foreach ($s in $sensitiveFiles | Select-Object -First 20) { Write-Host ("       - {0} [{1}]" -f $s.path, ($s.reasons -join ',')) }
  Write-Host ("     git：归档目录在 git 仓库内={0}；源目录被 .gitignore 忽略={1}，被 git 跟踪={2}" -f $insideGitRepo, $sourceIgnored, $sourceTracked)
  Write-Host ("     旧运行核对：匹配到的启动快捷方式 {0} 个，旧进程 {1} 个，8788 监听={2}" -f $legacyStartupMatches.Count, $legacyProcesses.Count, $port8788)
  exit 0
} catch {
  Fail ('归档失败：' + $_.Exception.Message)
}

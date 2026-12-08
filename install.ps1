<#
.SYNOPSIS
  CLI installer for ASCII Wallpapers for Antigravity (Windows).

.EXAMPLE
  irm https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.ps1 | iex

.EXAMPLE
  $env:ASCII_WALLPAPERS_ACTION = "uninstall"; irm https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.ps1 | iex

.EXAMPLE
  .\install.ps1 -Action status
#>
param(
  [ValidateSet('install', 'uninstall', 'restore', 'status', 'verify')]
  [string]$Action = $(if ($env:ASCII_WALLPAPERS_ACTION) { $env:ASCII_WALLPAPERS_ACTION } else { 'install' }),

  [string]$Path = $(if ($env:ANTIGRAVITY_APP_PATH) { $env:ANTIGRAVITY_APP_PATH } else { '' }),

  [string]$Ref = $(if ($env:ASCII_WALLPAPERS_REF) { $env:ASCII_WALLPAPERS_REF } else { 'main' })
)

$ErrorActionPreference = 'Stop'

# Prevent a one-shot $env:ASCII_WALLPAPERS_ACTION = "uninstall" from sticking across subsequent runs in the same shell.
if (Test-Path Env:ASCII_WALLPAPERS_ACTION) {
  Remove-Item Env:ASCII_WALLPAPERS_ACTION -ErrorAction SilentlyContinue
}

$RepoOwner = 'erlttt0'
$RepoName = 'antigravity-ascii-wallpapers'
$BaseUrl = "https://raw.githubusercontent.com/$RepoOwner/$RepoName/$Ref"
$Files = @(
  'manage-wallpapers.cjs',
  'ascii-wallpapers.js',
  'model-slider.js',
  'wallpaper-scenes.js',
  'wallpapers-main.js',
  'version.json'
)

function Resolve-NodeExecutable {
  $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
  if ($nodeCmd -and $nodeCmd.Source) {
    return $nodeCmd.Source
  }

  $candidates = @()
  if ($env:ProgramFiles) {
    $candidates += (Join-Path $env:ProgramFiles 'nodejs\node.exe')
  }
  if (${env:ProgramFiles(x86)}) {
    $candidates += (Join-Path ${env:ProgramFiles(x86)} 'nodejs\node.exe')
  }
  if ($env:LOCALAPPDATA) {
    $candidates += (Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe')
  }
  if ($env:NVM_SYMLINK) {
    $candidates += (Join-Path $env:NVM_SYMLINK 'node.exe')
  }
  if ($env:USERPROFILE) {
    $candidates += (Join-Path $env:USERPROFILE 'scoop\shims\node.exe')
  }

  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path -LiteralPath $candidate)) {
      return $candidate
    }
  }

  return $null
}

function Invoke-WallpaperInstaller {
  Write-Host ""
  Write-Host "ASCII Wallpapers for Antigravity" -ForegroundColor White
  Write-Host ""

  # 1. Check Node.js 18+
  $nodeExe = Resolve-NodeExecutable
  if (-not $nodeExe) {
    Write-Host "Error: Node.js 18 or newer is required, but 'node' was not found." -ForegroundColor Red
    Write-Host "Install via winget: winget install OpenJS.NodeJS.LTS" -ForegroundColor Yellow
    Write-Host "Or download from:   https://nodejs.org" -ForegroundColor Yellow
    return 1
  }

  $nodeMajor = [int](& $nodeExe -p "process.versions.node.split('.')[0]")
  if ($nodeMajor -lt 18) {
    $nodeVer = & $nodeExe -v
    Write-Host "Error: Node.js 18+ is required (found $nodeVer). Please upgrade Node.js." -ForegroundColor Red
    return 1
  }

  # 2. Block if Antigravity is currently running
  if ($Action -in @('install', 'uninstall', 'restore')) {
    $running = Get-Process -Name 'Antigravity' -ErrorAction SilentlyContinue
    if ($running) {
      Write-Host "Error: Cannot $Action while Antigravity is running." -ForegroundColor Red
      Write-Host "Close Antigravity completely (including the system tray icon) and try again." -ForegroundColor Yellow
      return 1
    }
  }

  # 3. Reuse local repo files if run from a clone, otherwise download to a temp folder
  $workDir = $null
  $tempDir = $null

  if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot 'manage-wallpapers.cjs')) -and (Test-Path (Join-Path $PSScriptRoot 'ascii-wallpapers.js'))) {
    $workDir = $PSScriptRoot
  } else {
    $tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("ascii-wallpapers-" + [System.Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
    $workDir = $tempDir

    Write-Host "==> Downloading ASCII Wallpapers ($Ref)..." -ForegroundColor Cyan
    foreach ($file in $Files) {
      $url = "$BaseUrl/$file"
      $dest = Join-Path $workDir $file
      Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing
    }
  }

  try {
    Write-Host "==> Running '$Action'..." -ForegroundColor Cyan
    $scriptPath = Join-Path $workDir 'manage-wallpapers.cjs'
    $nodeArgs = @($scriptPath, $Action)
    if ($Path) {
      $nodeArgs += $Path
    }

    & $nodeExe @nodeArgs | Out-Host
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) {
      return $exitCode
    }

    Write-Host ""
    if ($Action -eq 'install') {
      Write-Host "Done! Reopen Antigravity and click Themes (or press Ctrl+Alt+W)." -ForegroundColor Green
    } elseif ($Action -in @('uninstall', 'restore')) {
      Write-Host "Done! Reopen Antigravity to use the original stock look." -ForegroundColor Green
    }

    return 0
  } finally {
    if ($tempDir -and (Test-Path $tempDir)) {
      Remove-Item -Path $tempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
}

$installerExitCode = Invoke-WallpaperInstaller
if ($PSCommandPath) {
  exit $installerExitCode
}
$global:LASTEXITCODE = $installerExitCode

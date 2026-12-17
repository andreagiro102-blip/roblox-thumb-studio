<#
.SYNOPSIS
  BloxThumb Studio — 1-Command Windows Installer & Launcher

.EXAMPLE
  .\install.ps1
  .\install.ps1 -GlobalLink -SetupMcp
  .\install.ps1 -NoStart
#>
param(
  [string]$InstallDir = "$HOME\bloxthumb-studio",
  [string]$RepoUrl = "https://github.com/andreagiro102-blip/roblox-thumb-studio.git",
  [switch]$GlobalLink,
  [switch]$SetupMcp,
  [switch]$NoStart
)

$ErrorActionPreference = "Stop"

Write-Host "`n=== BloxThumb Studio Installer ===" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js non trovato. Installa Node.js 20+ (winget install OpenJS.NodeJS.LTS) e riprova." -ForegroundColor Red
  exit 1
}

# If run from inside an existing cloned repo, use it directly
if ((Test-Path ".\package.json") -and (Select-String -Path ".\package.json" -Pattern '"bloxthumb-studio"' -Quiet)) {
  $TargetDir = (Get-Location).Path
  Write-Host "[1/4] Cartella BloxThumb rilevata: $TargetDir" -ForegroundColor Green
} else {
  $TargetDir = $InstallDir
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Git non trovato. Installa Git (winget install Git.Git) oppure scarica lo ZIP da GitHub." -ForegroundColor Red
    exit 1
  }
  if (Test-Path "$TargetDir\.git") {
    Write-Host "[1/4] Aggiornamento repository in $TargetDir..." -ForegroundColor Yellow
    Set-Location $TargetDir
    git pull --ff-only
  } else {
    Write-Host "[1/4] Clonazione repository in $TargetDir..." -ForegroundColor Yellow
    git clone $RepoUrl $TargetDir
    Set-Location $TargetDir
  }
}

Write-Host "[2/4] Installazione dipendenze npm..." -ForegroundColor Yellow
npm install

Write-Host "[3/4] Build Web Studio..." -ForegroundColor Yellow
npm run build

if ($GlobalLink) {
  Write-Host "[+] Registrazione comando globale 'bloxthumb'..." -ForegroundColor Yellow
  npm link
}

if ($SetupMcp) {
  Write-Host "[+] Configurazione automatica MCP per gli agenti rilevati..." -ForegroundColor Yellow
  node bin/bloxthumb.js setup --all
}

Write-Host "[4/4] Installazione completata!" -ForegroundColor Green
Write-Host "Avvio rapido: .\Start-BloxThumb.bat oppure 'npm start'" -ForegroundColor DarkGray

if (-not $NoStart) {
  node bin/bloxthumb.js start
}

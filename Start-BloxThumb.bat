@echo off
setlocal
title BloxThumb Studio
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [BloxThumb] Node.js non trovato su questo PC.
  echo Scarica Node.js LTS da: https://nodejs.org/
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [BloxThumb] Installazione dipendenze (prima esecuzione)...
  call npm install
  if errorlevel 1 (
    echo [BloxThumb] Errore durante npm install.
    pause
    exit /b 1
  )
)

node bin\bloxthumb.js start %*
if errorlevel 1 pause

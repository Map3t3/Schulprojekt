@echo off
setlocal

cd /d "%~dp0"

if not exist "node_modules" (
  echo [Dashboard] Installiere Abhaengigkeiten...
  call npm install
  if errorlevel 1 (
    echo [Dashboard] Installation fehlgeschlagen.
    pause
    exit /b 1
  )
)

echo [Dashboard] Starte Entwicklungsserver...
call npm run dev

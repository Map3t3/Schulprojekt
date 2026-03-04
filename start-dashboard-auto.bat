@echo off
setlocal

cd /d "%~dp0"

if not exist "node_modules" (
  echo [Auto-Start] Installiere Abhaengigkeiten...
  call npm install
  if errorlevel 1 (
    echo [Auto-Start] Installation fehlgeschlagen.
    pause
    exit /b 1
  )
)

:restart
echo.
echo [Auto-Start] Starte Dashboard-Server auf http://127.0.0.1:5173/
call npm run dev -- --host 127.0.0.1 --port 5173

echo.
echo [Auto-Start] Server wurde beendet. Neustart in 2 Sekunden...
timeout /t 2 /nobreak >nul
goto restart

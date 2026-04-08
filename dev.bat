@echo off
REM HeroSiege MVP - Dev Server Launcher
REM Vite dev server (default: http://localhost:5173)

cd /d "%~dp0"

if not exist "node_modules" (
    echo [dev.bat] node_modules not found. Running npm install first...
    call npm install
    if errorlevel 1 (
        echo [dev.bat] npm install failed.
        pause
        exit /b 1
    )
)

if not exist "src\data\sheets.json" (
    echo [dev.bat] sheets.json not found. Building tables from Google Sheets...
    call npm run build:tables
    if errorlevel 1 (
        echo [dev.bat] build:tables failed.
        pause
        exit /b 1
    )
)

echo [dev.bat] Starting Vite dev server on http://localhost:5173
echo [dev.bat] Press Ctrl+C to stop.
echo.
call npm run dev

pause

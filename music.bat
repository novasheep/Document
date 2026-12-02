@echo off
chcp 65001 >nul 2>&1
setlocal
rem ------------------------------------------------------------
rem  Scan docs\assets\music\songs\ and rebuild the playlist JSON.
rem  Put mp3 files there, then double-click this file.
rem ------------------------------------------------------------
set "SCRIPT_DIR=%~dp0"
where node >nul 2>&1
if not %ERRORLEVEL%==0 (
    echo [ERROR] Node.js not found.
    pause
    exit /b 1
)
node "%SCRIPT_DIR%scripts\build_music.js"
echo.
pause
endlocal
@echo off
chcp 65001 >nul 2>&1
setlocal

rem ============================================================
rem  Document 一键同步（双击运行）
rem  作用：暂存 -> 提交 -> 拉取 -> 推送，随后 GitHub Actions 自动部署
rem  用法：直接双击即可；带参数运行可自定义提交信息
rem      sync.bat "feat: 新增一篇文章"
rem ============================================================

set "SCRIPT_DIR=%~dp0"

where pwsh >nul 2>&1
if %ERRORLEVEL%==0 (
    pwsh -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%scripts\sync.ps1" %*
    goto :end
)

where powershell >nul 2>&1
if %ERRORLEVEL%==0 (
    powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%scripts\sync.ps1" %*
    goto :end
)

echo [错误] 未找到 PowerShell，无法执行同步脚本。
echo         请安装 PowerShell 7：https://aka.ms/powershell
echo.
pause

:end
endlocal

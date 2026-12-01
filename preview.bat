@echo off
chcp 65001 >nul 2>&1
setlocal

rem ============================================================
rem  Document 本地预览（双击运行）
rem  在 http://localhost:3000 启动静态服务器指向 docs/ 目录
rem  关闭窗口即停止服务
rem ============================================================

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

where python >nul 2>&1
if not %ERRORLEVEL%==0 (
    echo [错误] 未找到 python，请先安装 Python 3.9+ 并勾选 "Add to PATH"。
    echo         下载地址：https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)

echo ============================================================
echo   本地预览：http://localhost:3000
echo   修改 Markdown 后刷新浏览器即可看到效果
echo   按 Ctrl+C 停止服务
echo ============================================================
echo.

start "" http://localhost:3000
python -m http.server 3000 --directory docs

echo.
echo 预览服务已停止。
pause
endlocal

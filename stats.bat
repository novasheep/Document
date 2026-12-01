@echo off
chcp 65001 >nul 2>&1
setlocal

rem ============================================================
rem  重新生成项目统计（双击运行）
rem  输出：docs/stats/README.md 与 data/stats.json
rem ============================================================

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

where python >nul 2>&1
if not %ERRORLEVEL%==0 (
    echo [错误] 未找到 python，请先安装 Python 3.9+。
    echo.
    pause
    exit /b 1
)

echo 正在统计仓库数据...
echo.
python code\analyze_docs.py
set "RESULT=%ERRORLEVEL%"
echo.
if not "%RESULT%"=="0" (
    echo [失败] 统计脚本返回错误，请检查上面的输出。
) else (
    echo [完成] 打开 docs/stats/README.md 查看，或运行 preview.bat 本地预览。
)
echo.
pause
endlocal

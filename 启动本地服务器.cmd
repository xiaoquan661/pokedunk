@echo off
setlocal EnableExtensions
title 口袋灌篮2 · 本地服务器
cd /d "%~dp0"

rem 默认端口 8123；可传入其他端口，例如：启动本地服务器.cmd 8000
set "PORT=%~1"
if not defined PORT set "PORT=8123"
echo %PORT%| findstr /r "^[0-9][0-9]*$" >nul
if errorlevel 1 (
  echo [错误] 端口必须是数字，例如：启动本地服务器.cmd 8123
  pause
  exit /b 1
)

rem 优先使用 Windows 的 py 启动器，其次使用 python
set "PY="
py -3 --version >nul 2>&1
if not errorlevel 1 set "PY=py -3"
if not defined PY (
  python --version >nul 2>&1
  if not errorlevel 1 set "PY=python"
)
if not defined PY (
  echo [错误] 没有找到 Python 3。
  echo 请先安装 Python 3，并在安装时勾选 "Add Python to PATH"。
  echo 下载地址：https://www.python.org/downloads/
  pause
  exit /b 1
)

netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo [提示] 端口 %PORT% 已被占用。
  echo 如果服务器已经在运行，直接打开：http://127.0.0.1:%PORT%/
  echo 也可以换一个端口：启动本地服务器.cmd 8124
  pause
  exit /b 1
)

echo ============================================
echo   口袋灌篮2 · 本地开发服务器
echo.
echo   地址：http://127.0.0.1:%PORT%/
echo   根目录：%CD%
echo.
echo   关闭此窗口即可停止服务器。
echo ============================================
echo.

rem 第二个参数写 nobrowser 可跳过自动打开浏览器
if /i not "%~2"=="nobrowser" (
  start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://127.0.0.1:%PORT%/"
)

%PY% -m http.server %PORT% --bind 127.0.0.1
echo.
echo 服务器已停止。
pause
@echo off
echo ========================================
echo  疫苗接种管理平台 - 前端启动脚本
echo ========================================
echo.

cd /d "%~dp0frontend"

echo [1/2] 安装依赖...
call npm install

echo.
echo ========================================
echo  启动前端开发服务器...
echo  地址: http://localhost:3000
echo ========================================
echo.

call npm run dev

pause

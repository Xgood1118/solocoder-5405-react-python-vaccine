@echo off
echo ========================================
echo  疫苗接种管理平台 - 一键启动
echo ========================================
echo.

echo 启动后端服务 (端口 8000)...
start "后端服务" cmd /k "cd /d %~dp0backend && pip install -r requirements.txt && python run.py"

echo 等待后端启动...
timeout /t 5 /nobreak >nul

echo 启动前端服务 (端口 3000)...
start "前端服务" cmd /k "cd /d %~dp0frontend && npm install && npm run dev"

echo.
echo ========================================
echo  服务已启动
echo  前端: http://localhost:3000
echo  后端: http://localhost:8000
echo  API文档: http://localhost:8000/docs
echo ========================================
echo.
pause

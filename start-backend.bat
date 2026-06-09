@echo off
echo ========================================
echo  疫苗接种管理平台 - 后端启动脚本
echo ========================================
echo.

cd /d "%~dp0backend"

echo [1/2] 检查 Python 环境...
python --version
if errorlevel 1 (
    echo 错误: 未找到 Python，请先安装 Python 3.8+
    pause
    exit /b 1
)

echo.
echo [2/2] 安装依赖...
pip install -r requirements.txt

echo.
echo ========================================
echo  启动后端服务...
echo  地址: http://localhost:8000
echo  API 文档: http://localhost:8000/docs
echo ========================================
echo.

python run.py

pause

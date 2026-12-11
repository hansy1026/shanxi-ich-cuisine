@echo off
chcp 65001 >nul
echo 正在启动《三晋七味 · 中餐入遗》本地 2.5D 视差网站预览服务...
start "" http://127.0.0.1:8124
python "%~dp0scripts\dev_server.py" --port 8124 --bind 127.0.0.1 --directory "%~dp0site"
pause

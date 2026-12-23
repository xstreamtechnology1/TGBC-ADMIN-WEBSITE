@echo off
title Throne of Grace Admin Dashboard Server
echo ======================================================
echo   Throne of Grace Admin Dashboard Server Running
echo   Opening browser to: http://localhost:8000
echo ======================================================
cd /d "%~dp0"
start http://localhost:8000
node server.js
pause

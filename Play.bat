@echo off
cd /d "%~dp0"
if not exist node_modules\vite call npm install
call npm run dev -- --open
if errorlevel 1 pause

@echo off
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js or serve this directory with a local HTTP server.
 pause
 exit /b 1
)
node serve.cjs
if errorlevel 1 pause

@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js from https://nodejs.org/ and try again.
 pause
 exit /b 1
)
set PORT=4174
echo Use the Wi-Fi address below on your phone. Press Ctrl+C to stop.
node server.cjs --lan --open
pause

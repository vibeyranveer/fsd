@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required. Install Node.js and add it to PATH.
  pause
  exit /b 1
)
echo BidBox is starting at http://localhost:8080
node server.mjs
pause

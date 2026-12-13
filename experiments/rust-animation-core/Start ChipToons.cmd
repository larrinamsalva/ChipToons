@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Node.js is required. See START-HERE.txt.
 pause
 exit /b 1
)
if not exist "node_modules\@playwright\test\package.json" (
 echo The editor can open now, but rendering needs Playwright and Chromium.
 choice /C YN /M "Install the renderer dependencies now"
 if errorlevel 2 goto launch
 call npm install --no-audit --no-fund
 if errorlevel 1 goto installfailed
 call npx playwright install chromium
 if errorlevel 1 goto installfailed
)
:launch
node studio-server.mjs --open
pause
exit /b
:installfailed
echo Dependency setup failed. Check the message above and START-HERE.txt.
pause
exit /b 1

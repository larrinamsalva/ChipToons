@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || goto missing
call npm install --no-audit --no-fund
if errorlevel 1 goto failed
call npx playwright install chromium
if errorlevel 1 goto failed
echo Renderer browser setup complete. Python, FFmpeg and eSpeak NG must also be installed.
pause
exit /b 0
:missing
echo Install Node.js first.
pause
exit /b 1
:failed
echo Setup did not complete. See the error above.
pause
exit /b 1

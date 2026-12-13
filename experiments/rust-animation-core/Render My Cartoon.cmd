@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
 echo Drag a saved chiptoons-project.json file onto this launcher.
 pause
 exit /b 1
)
where node >nul 2>&1 || goto missing
where python >nul 2>&1 || goto missing
where espeak-ng >nul 2>&1 || goto missing
where ffmpeg >nul 2>&1 || goto missing
where ffprobe >nul 2>&1 || goto missing
if not exist "node_modules\@playwright\test\package.json" goto missing
echo Select movie resolution:
echo 1. 720p HD
echo 2. 1080p Full HD
choice /C 12 /N /M "Choose 1 or 2: "
set "QUALITY=720p"
if errorlevel 2 set "QUALITY=1080p"
set "OUT=%~dp0render-%RANDOM%-%RANDOM%"
node "%~dp0custom_render.mjs" "%~f1" "%OUT%" "%QUALITY%"
if errorlevel 1 (
 echo Render did not complete. See the error above.
 pause
 exit /b 1
)
echo Movie verified. Output folder: "%OUT%"
explorer "%OUT%"
pause
exit /b 0
:missing
echo Required local tools are missing. Open START-HERE.txt for setup.
pause
exit /b 1

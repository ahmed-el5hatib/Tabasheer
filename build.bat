@echo off
rem Builds ONE installer: dist\Whiteboard-Setup-1.3.22.exe  (see README.md for what needs internet).
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.12 or newer from https://nodejs.org first & pause & exit /b 1)
node -e "const[a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a==22&&b>=12)?0:1)" || (echo Node 22.12 or newer is required. & node -v & pause & exit /b 1)
if "%MAKENSIS%"=="" if exist "%ProgramFiles(x86)%\NSIS\makensis.exe" set "MAKENSIS=%ProgramFiles(x86)%\NSIS\makensis.exe"
if "%MAKENSIS%"=="" if exist "%ProgramFiles%\NSIS\makensis.exe" set "MAKENSIS=%ProgramFiles%\NSIS\makensis.exe"
echo Step 1 of 2: npm ci (needs internet: npm packages, and the Electron download on first build)
call npm ci || (echo npm ci failed & pause & exit /b 1)
echo Step 2 of 2: packaging and building the installer (needs NSIS 3.13 or newer)
call node scripts/build-installer.js || (echo build failed & pause & exit /b 1)
echo.
if not exist "Releases" mkdir "Releases"
copy /Y "dist\Whiteboard-Setup-1.3.22.exe" "Releases\" >nul || (echo copy to Releases failed & pause & exit /b 1)
echo Done: dist\Whiteboard-Setup-1.3.22.exe
echo Copy for GitHub Releases: %CD%\Releases\Whiteboard-Setup-1.3.22.exe
pause

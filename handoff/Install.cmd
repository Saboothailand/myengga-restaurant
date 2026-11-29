@echo off
setlocal
pushd "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 22 or later: https://nodejs.org/
 pause
 exit /b 1
)
node install.mjs
set result=%errorlevel%
popd
pause
exit /b %result%

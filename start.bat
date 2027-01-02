@echo off
cd /d "%~dp0"
node --version
if errorlevel 1 goto fail
if not exist node_modules\.bin\astro.cmd call npm.cmd ci
if errorlevel 1 goto fail
call npm.cmd run dev -- --open
if not errorlevel 1 exit /b
:fail
echo Install Node.js 24 LTS, then run npm ci in this folder.
pause

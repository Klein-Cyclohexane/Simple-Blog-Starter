@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe python -m venv .venv
if errorlevel 1 goto fail
.venv\Scripts\python.exe -c "import markdown_it" 2>nul
if errorlevel 1 .venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto fail
.venv\Scripts\python.exe blog.py serve --open
if not errorlevel 1 exit /b
:fail
echo Check that Python 3.11 or newer is on PATH and dependencies installed.
pause

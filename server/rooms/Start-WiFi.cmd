@echo off
setlocal
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
  where py >nul 2>&1
  if errorlevel 1 (python -m venv .venv) else (py -3 -m venv .venv)
)
if not exist .venv\Scripts\python.exe (
  echo Install Python 3.11 or newer, then run this again.
  pause
  exit /b 1
)
.venv\Scripts\python.exe -c "import aiohttp" 2>nul
if errorlevel 1 (
  .venv\Scripts\python.exe -m pip install -r requirements.txt
  if errorlevel 1 goto finish
)
.venv\Scripts\python.exe -B serve.py --bind 0.0.0.0
:finish
pause

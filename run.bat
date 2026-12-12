@echo off
rem One-step launcher for Windows: sets up .venv on first run, then opens the app.
cd /d "%~dp0"
if not exist ".venv\Scripts\pythonw.exe" (
  echo Setting up Tasker Journal for the first time...
  python -m venv .venv || (echo Python 3 is required: https://www.python.org/downloads/ & pause & exit /b 1)
  ".venv\Scripts\pip" install -q -r requirements.txt
)
start "" ".venv\Scripts\pythonw.exe" app.py

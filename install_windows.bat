@echo off
rem Adds "Tasker Journal" to the Start menu (and Desktop) so it opens by search or click.
rem The shortcut runs the code in this folder: keep the folder where it is, or re-run after moving it.
cd /d "%~dp0"
if not exist ".venv\Scripts\pythonw.exe" (
  echo Setting up Python environment...
  python -m venv .venv || (echo Python 3 is required: https://www.python.org/downloads/ & pause & exit /b 1)
  ".venv\Scripts\pip" install -q -r requirements.txt
)
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$d = (Get-Location).Path;" ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "foreach ($dir in @([Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Desktop'))) {" ^
  "  $s = $ws.CreateShortcut((Join-Path $dir 'Tasker Journal.lnk'));" ^
  "  $s.TargetPath = Join-Path $d '.venv\Scripts\pythonw.exe';" ^
  "  $s.Arguments = '\"' + (Join-Path $d 'app.py') + '\"';" ^
  "  $s.WorkingDirectory = $d;" ^
  "  $s.IconLocation = Join-Path $d 'assets\icon.ico';" ^
  "  $s.Description = 'Tasker Journal - routine tracker';" ^
  "  $s.Save() }"
echo.
echo Installed! Press the Windows key and type "Tasker" to open it.
pause

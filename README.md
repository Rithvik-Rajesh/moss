# Tasker Journal

A tiny, low-power desktop routine tracker. Python + the OS's native webview (no Electron, no bundled browser).
Organic / botanical palette with a retro film-grain feel.

## Run

```bash
./run.sh        # first run sets up .venv automatically
```

Or manually:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python app.py
```

## Install as a Mac app

```bash
./build_app.sh
```

This puts **Tasker Journal.app** in `~/Applications`. Find it with Spotlight (⌘ Space → "Tasker"), or drag it to the Dock.
It runs the code in this folder, so keep the folder where it is. Re-run the script if you move it.

## Demo

```bash
.venv/bin/python demo.py
```

Opens the app with ~5 months of generated history (stored in `~/.tasker-journal-demo`, separate from your real data).

## Where data lives

All routines and tracked time: `~/.tasker-journal/data.json` (plain JSON, easy to back up).
Only the currently running timer is kept separately, inside the app's web storage.

## Features
- Routine tasks with start date, end date, optional time of day, daily duration and total target
- Today view with live countdown timers (pause, switch between tasks)
- Tags with time-spent breakdowns
- Weekly / monthly / yearly reports
- Streaks, consistency score and gentle nudges
- Native notifications for incomplete tasks

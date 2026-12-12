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

Data is stored as plain JSON in `~/.tasker-journal/data.json`.

## Features
- Routine tasks with start date, end date, optional time of day, daily duration and total target
- Today view with live countdown timers (pause, switch between tasks)
- Tags with time-spent breakdowns
- Weekly / monthly / yearly reports
- Streaks, consistency score and gentle nudges
- Native notifications for incomplete tasks

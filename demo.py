"""Open Tasker Journal with generated demo data.

Writes to ~/.tasker-journal-demo (never your real data) and launches the app.
Dates are relative to today, so the demo always looks current.
    .venv/bin/python demo.py          # regenerate + open
    .venv/bin/python demo.py --keep   # open existing demo data
"""
import json
import os
import random
import sys
from datetime import date, timedelta
from pathlib import Path

DEMO_HOME = Path.home() / ".tasker-journal-demo"

ROUTINES = [
    # name, tags, daily min, time, weekdays (0=Sun) or [], days ago started, days until end, reliability
    ("Morning reading", ["learning", "mind"], 30, "07:00", [], 160, 60, .85),
    ("Yoga & stretch", ["health", "body"], 20, "06:30", [], 120, 90, .75),
    ("Deep work: side project", ["craft"], 90, "10:00", [1, 2, 3, 4, 5], 100, 80, .7),
    ("Spanish practice", ["learning", "language"], 25, "19:30", [], 75, 120, .65),
    ("Evening walk", ["health", "outdoors"], 40, "18:00", [], 200, 30, .8),
    ("Sketchbook", ["craft", "mind"], 30, "", [0, 3, 6], 50, 45, .6),
    ("Guitar", ["music"], 20, "21:00", [2, 4, 6], 30, 150, .7),
]
# check-off routines: name, tags, time, weekdays, days ago, days ahead, reliability
CHECKS = [
    ("Drink 2L of water", ["health"], "", [], 90, 90, .8),
    ("Journal a page", ["mind"], "22:00", [], 60, 120, .7),
    ("Plan tomorrow", ["craft"], "21:30", [0, 1, 2, 3, 4], 40, 60, .75),
]


def build(seed=7):
    rnd = random.Random(seed)
    today = date.today()
    tasks, logs = [], []
    for i, (name, tags, daily, time, days, ago, ahead, rel) in enumerate(ROUTINES):
        start, end = today - timedelta(days=ago), today + timedelta(days=ahead)
        n_days = sum(1 for k in range((end - start).days + 1)
                     if not days or (start + timedelta(k)).isoweekday() % 7 in days)
        tid = f"demo{i}"
        tasks.append({"id": tid, "name": name, "tags": tags, "start": start.isoformat(),
                      "end": end.isoformat(), "daily": daily, "time": time, "days": days,
                      "total": round(n_days * daily / 60)})
        for k in range(ago, 0, -1):  # history up to yesterday
            d = today - timedelta(days=k)
            if days and d.isoweekday() % 7 not in days:
                continue
            # habits get steadier over time: older days are a bit less reliable
            p = rel * (0.75 + 0.25 * (1 - k / ago))
            roll = rnd.random()
            if roll < p:
                secs = daily * 60 + rnd.randint(0, daily * 25)
            elif roll < p + .15:
                secs = int(daily * 60 * rnd.uniform(.2, .9))
            else:
                continue
            logs.append({"task": tid, "date": d.isoformat(), "seconds": secs})
    for j, (name, tags, time, days, ago, ahead, rel) in enumerate(CHECKS):
        start, end, tid = today - timedelta(days=ago), today + timedelta(days=ahead), f"check{j}"
        tasks.append({"id": tid, "kind": "check", "name": name, "tags": tags, "start": start.isoformat(),
                      "end": end.isoformat(), "daily": 0, "time": time, "days": days, "total": 0})
        for k in range(ago, 0, -1):
            d = today - timedelta(days=k)
            if (not days or d.isoweekday() % 7 in days) and (k <= 5 or rnd.random() < rel):
                logs.append({"task": tid, "date": d.isoformat(), "seconds": 0, "done": True})
    logs.append({"task": "check0", "date": today.isoformat(), "seconds": 0, "done": True})
    # a recent clean streak so the streak counter shows something
    for k in range(1, 6):
        d = (today - timedelta(days=k)).isoformat()
        for t in [t for t in tasks if t.get("kind") != "check"]:
            wd = (today - timedelta(days=k)).isoweekday() % 7
            if t["days"] and wd not in t["days"]:
                continue
            log = next((l for l in logs if l["task"] == t["id"] and l["date"] == d), None)
            if log:
                log["seconds"] = max(log["seconds"], t["daily"] * 60)
            else:
                logs.append({"task": t["id"], "date": d, "seconds": t["daily"] * 60})
    # partial progress today
    for t, frac in zip(tasks[:3], (1.0, .55, .3)):
        logs.append({"task": t["id"], "date": today.isoformat(), "seconds": int(t["daily"] * 60 * frac)})
    return {"tasks": tasks, "logs": logs, "settings": {"notify": False, "remind_every_min": 60}}


if __name__ == "__main__":
    if "--export" in sys.argv:  # write demo JSON somewhere (used for README screenshots)
        Path(sys.argv[sys.argv.index("--export") + 1]).write_text(json.dumps(build()))
        sys.exit()
    DEMO_HOME.mkdir(exist_ok=True)
    f = DEMO_HOME / "data.json"
    if "--keep" not in sys.argv or not f.exists():
        f.write_text(json.dumps(build(), indent=1))
        print("Demo data written to", f)
    os.environ["TASKER_HOME"] = str(DEMO_HOME)
    sys.path.insert(0, str(Path(__file__).parent))
    import runpy
    runpy.run_path(str(Path(__file__).parent / "app.py"), run_name="__main__")

"""Tasker Journal - a tiny, low-power routine tracker.

Uses the OS's native webview (WebKit on macOS) through pywebview, so there is
no bundled browser engine. All data lives in one JSON file.
"""
import json
import os
import platform
import subprocess
import threading
import uuid
from pathlib import Path

import webview

DATA_DIR = Path(os.environ.get("TASKER_HOME", Path.home() / ".tasker-journal"))
DATA_FILE = DATA_DIR / "data.json"
UI_DIR = Path(__file__).parent / "ui"

_lock = threading.Lock()


def _load():
    if DATA_FILE.exists():
        try:
            return json.loads(DATA_FILE.read_text())
        except json.JSONDecodeError:
            pass
    return {"tasks": [], "logs": [], "settings": {"notify": True, "remind_every_min": 60}}


def _save(data):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    tmp = DATA_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=1))
    tmp.replace(DATA_FILE)


class Api:
    """Methods here are callable from JS as window.pywebview.api.<name>()."""

    def load(self):
        with _lock:
            return _load()

    def save_task(self, task):
        with _lock:
            data = _load()
            if not task.get("id"):
                task["id"] = uuid.uuid4().hex[:10]
                data["tasks"].append(task)
            else:
                data["tasks"] = [task if t["id"] == task["id"] else t for t in data["tasks"]]
            _save(data)
            return task

    def delete_task(self, task_id):
        with _lock:
            data = _load()
            data["tasks"] = [t for t in data["tasks"] if t["id"] != task_id]
            data["logs"] = [l for l in data["logs"] if l["task"] != task_id]
            _save(data)
            return True

    def add_time(self, task_id, date, seconds):
        """Accumulate tracked seconds for a task on a given day (YYYY-MM-DD)."""
        seconds = int(seconds)
        if seconds <= 0:
            return False
        with _lock:
            data = _load()
            for log in data["logs"]:
                if log["task"] == task_id and log["date"] == date:
                    log["seconds"] += seconds
                    break
            else:
                data["logs"].append({"task": task_id, "date": date, "seconds": seconds})
            _save(data)
            return True

    def set_done(self, task_id, date, done):
        """Tick / untick a check-off routine for a day."""
        with _lock:
            data = _load()
            data["logs"] = [l for l in data["logs"]
                            if not (l["task"] == task_id and l["date"] == date and "done" in l)]
            if done:
                data["logs"].append({"task": task_id, "date": date, "seconds": 0, "done": True})
            _save(data)
            return True

    def save_settings(self, settings):
        with _lock:
            data = _load()
            data["settings"].update(settings)
            _save(data)
            return data["settings"]

    def notify(self, title, message):
        """Native notification: macOS (osascript), Windows (toast via PowerShell), Linux (notify-send)."""
        system = platform.system()
        try:
            if system == "Darwin":
                esc = lambda s: str(s).replace("\\", "\\\\").replace('"', '\\"')
                subprocess.Popen(["osascript", "-e",
                                  f'display notification "{esc(message)}" with title "{esc(title)}" sound name "Glass"'])
            elif system == "Windows":
                # Text goes in via environment variables, so no quoting or injection issues.
                env = dict(os.environ, TJ_TITLE=str(title), TJ_MSG=str(message))
                subprocess.Popen(["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", _WIN_TOAST],
                                 env=env, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            elif system == "Linux":
                subprocess.Popen(["notify-send", str(title), str(message)])
        except OSError:
            return False
        return True


# Windows 10/11 toast. Uses PowerShell's registered app id so no installer/registration is needed.
_WIN_TOAST = r"""
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null
$t = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
$n = $t.GetElementsByTagName('text')
$n.Item(0).AppendChild($t.CreateTextNode($env:TJ_TITLE)) > $null
$n.Item(1).AppendChild($t.CreateTextNode($env:TJ_MSG)) > $null
$id = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($id).Show([Windows.UI.Notifications.ToastNotification]::new($t))
"""

if __name__ == "__main__":
    webview.create_window(
        "Tasker Journal",
        str(UI_DIR / "index.html"),
        js_api=Api(),
        width=1100,
        height=760,
        min_size=(820, 600),
        background_color="#efe6d2",
    )
    webview.start()

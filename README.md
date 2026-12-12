<div align="center">

<img src="assets/icon.svg" width="112" alt="Tasker Journal icon">

# Tasker Journal

### A quiet routine tracker for building habits, one day at a time.

Timed routines. Check-off habits. Streaks, tags and almanac reports.<br>
A native desktop app for **macOS, Windows and Linux** that stays light on your battery and keeps your data on your machine.

![macOS](https://img.shields.io/badge/macOS-11%2B-5b6b3a?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-5b6b3a?style=flat-square)
![Linux](https://img.shields.io/badge/Linux-GTK%20%7C%20Qt-5b6b3a?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.9%2B-8a9a5b?style=flat-square)
![Offline](https://img.shields.io/badge/100%25-offline-c9a03d?style=flat-square)
![No Electron](https://img.shields.io/badge/no-Electron-b5653a?style=flat-square)

[**Get started**](#-get-started) · [Features](#-features) · [The science](#-why-it-works--the-evidence) · [Screenshots](#-a-closer-look) · [FAQ](#-faq)

<br>

<img src="assets/screenshots/today.png" width="880" alt="Today view">

</div>

---

## ✦ Why Tasker Journal

Most productivity apps are loud. They want your attention, your account and your data.
Tasker Journal does the opposite. It's a calm, paper-and-film notebook that shows you **what's due today**, times it, and quietly keeps the record.

<table>
<tr>
<td width="33%" valign="top">

### 🌿 Calm by design
Organic palette, film-grain texture, typewriter numerals. Built to be a pleasure to open every morning.

</td>
<td width="33%" valign="top">

### 🔋 Light on power
Runs in your OS's own web view (WebKit on Mac, Edge WebView2 on Windows). No bundled browser, no background servers, no GPU animations while idle.

</td>
<td width="33%" valign="top">

### 🔒 Yours, offline
One plain JSON file on your disk. No account, no cloud, no tracking. Back it up by copying a file.

</td>
</tr>
</table>

---

## ✦ Features

| | |
|---|---|
| ⏱ **Timed routines** | Set a daily duration and a total goal. Press play and the timer counts down what's left for the day. |
| ✓ **Check-off routines** | Some habits aren't about time, like *drink 2L of water* or *plan tomorrow*. Just tick them off. |
| 🔀 **Switch freely** | Pause anytime. Starting another routine pauses the current one automatically. Progress is saved every minute. |
| 📅 **Seasons & rhythms** | Each routine has a start date, an end date, an optional time of day and optional weekdays (e.g. *Mon–Fri only*). |
| 🏷 **Tags** | Group routines by *health*, *learning*, *craft*. See exactly where your hours go. |
| 🎞 **7-day film strip** | Your week as a strip of film frames: green when fully done, amber when partly done. |
| 🔥 **Streaks** | Current and best streak. A day counts when every routine scheduled for it is complete. |
| 📊 **Almanac** | Week, month and year reports: time per day, % of plan, completion rate, perfect days, breakdowns by tag and by routine. |
| 🧭 **Pace guidance** | Each routine tells you how many minutes a day you need to reach its total goal before it ends. |
| 🔔 **Native notifications** | macOS Notification Center, Windows toasts or Linux desktop alerts. A nudge when a routine's scheduled time passes, regular reminders while things are still open, and a note when you hit your goal. |
| 🧮 **Nothing hard-coded** | Every number on screen is calculated from your own history. |

---

## ✦ Why it works: the evidence

Tasker Journal's design follows peer-reviewed research on habit formation, much of it from UK universities.

> **Habits take time, and a missed day is fine.**
> In a 12-week study at **University College London**, participants repeated a daily behaviour in the same context. On average it took **66 days** for the behaviour to become automatic, with a range of **18 to 254 days** across people. Importantly, **missing a single day did not materially affect** how the habit formed.
> — Lally, van Jaarsveld, Potts & Wardle (2010), *European Journal of Social Psychology*, 40(6), 998–1009.

**In the app:** routines run for a *season* (start to end date) rather than as open-ended to-dos, so you commit to the 2–3 months that habit formation actually needs. The film strip and streaks reward consistency, but your best streak is kept, so one bad day never wipes out your progress.

> **Repeat the same action in the same context.**
> UCL researchers writing in the **British Journal of General Practice** recommend a simple formula for lasting behaviour change: choose an action, link it to a consistent cue, and repeat it daily until it becomes automatic.
> — Gardner, Lally & Wardle (2012), *"Making health habitual: the psychology of 'habit-formation' and general practice"*, *BJGP*, 62(605), 664–666.

**In the app:** each routine can have a **time of day** and **specific weekdays**, so the cue is built in, and a notification arrives right on time.

> **Plan *when*, and follow-through improves substantially.**
> A meta-analysis of 94 studies found that "if-then" plans saying *when and where* you'll act had a medium-to-large effect on reaching goals (*d* = 0.65).
> — Gollwitzer & Sheeran (2006), *Advances in Experimental Social Psychology*, 38, 69–119.

> **Monitoring your progress helps you reach goals.**
> A meta-analysis led by the **University of Sheffield** (138 studies, more than 19,000 participants) found that prompting people to monitor their progress improved goal attainment, and the effect was stronger when progress was **physically recorded**.
> — Harkin et al. (2016), *Psychological Bulletin*, 142(2), 198–229.

**In the app:** timers record your progress automatically, and the Today ring, film strip and Almanac reflect it straight back to you.

---

## ✦ A closer look

<table>
<tr>
<td width="50%"><img src="assets/screenshots/routines.png" alt="Routines"><p align="center"><b>Routines</b><br><sub>Season, rhythm, consistency and pace at a glance</sub></p></td>
<td width="50%"><img src="assets/screenshots/editor.png" alt="Routine editor"><p align="center"><b>Routine editor</b><br><sub>Timed or check-off, dates, weekdays, tags</sub></p></td>
</tr>
<tr>
<td width="50%"><img src="assets/screenshots/almanac-week.png" alt="Almanac week"><p align="center"><b>Almanac · Week</b><br><sub>Time per day, % of plan, perfect days</sub></p></td>
<td width="50%"><img src="assets/screenshots/almanac-year.png" alt="Almanac year"><p align="center"><b>Almanac · Year</b><br><sub>Your year, month by month</sub></p></td>
</tr>
</table>

<sub>Screenshots use the built-in demo data (see below).</sub>

---

## ✦ Get started

You'll need **Python 3.9+** ([download](https://www.python.org/downloads/)). Everything else installs itself on the first run.

<table>
<tr>
<th width="33%">🍎 macOS</th><th width="33%">🪟 Windows 10 / 11</th><th width="33%">🐧 Linux</th>
</tr>
<tr>
<td valign="top">

**Install as an app**
```bash
./build_app.sh
```
Adds **Tasker Journal.app** to `~/Applications`. Open it from Spotlight (`⌘ Space` → *Tasker*) or the Dock.

**Or just run it**
```bash
./run.sh
```

</td>
<td valign="top">

**Install as an app**

Double-click **`install_windows.bat`**.

Adds **Tasker Journal** to the Start menu and Desktop. Press `⊞ Win` and type *Tasker*.

**Or just run it**

Double-click **`run.bat`**.

</td>
<td valign="top">

**Run it**
```bash
./run.sh
```
pywebview needs GTK or Qt. See [pywebview's install guide](https://pywebview.flowrl.com/guide/installation.html). Notifications use `notify-send`.

</td>
</tr>
</table>

> The app runs the code in the folder you downloaded, so keep that folder where it is. If you move it, re-run the installer.

**Try it with demo data**

```bash
.venv/bin/python demo.py          # macOS / Linux
.venv\Scripts\python demo.py      # Windows
```

This generates about 5 months of realistic history in a separate demo folder. Your real data is never touched.

---

## ✦ How it's built

```
app.py          Python backend: JSON storage, native notifications (pywebview)
ui/index.html   Layout
ui/style.css    Organic / retro-film theme
ui/app.js       Timers, streaks, almanac, reminders
demo.py         Demo data generator
build_app.sh          macOS: builds the .app bundle + icon
install_windows.bat   Windows: Start-menu + Desktop shortcuts
run.sh / run.bat      One-step launchers
```

| | |
|---|---|
| **Runtime** | Python + [pywebview](https://pywebview.flowrl.com/) using the system web view: WebKit (macOS), Edge WebView2 (Windows), GTK/Qt (Linux) |
| **Dependencies** | One (`pywebview`) |
| **Storage** | `~/.tasker-journal/data.json` (Windows: `%USERPROFILE%\.tasker-journal\data.json`) |
| **Notifications** | `osascript` on macOS, PowerShell toasts on Windows, `notify-send` on Linux. No extra installs. |

---

## ✦ FAQ

**Where is my data?**
In `~/.tasker-journal/data.json` on Mac/Linux, or `C:\Users\<you>\.tasker-journal\data.json` on Windows: plain, readable JSON. Copy it to back up. Only the timer that's currently running is kept separately, in the app's web storage.

**Does it count time while the app is closed?**
No. Closing the app saves the running timer's progress. When you reopen it, the timer resumes from there.

**I don't see notifications.**
Use *Settings → Send a test notification*.
- **macOS:** the first time, allow notifications from *Script Editor* in System Settings → Notifications.
- **Windows:** make sure notifications are on in Settings → System → Notifications, and Focus / Do Not Disturb is off. Toasts appear under *Windows PowerShell*.

**What counts toward a streak?**
A day counts when every routine scheduled for it is complete. Days with nothing scheduled don't break your streak.

---

<div align="center">
<sub>Made slowly, like moss. 🌿</sub>
</div>

/* Tasker Journal – front end. Everything shown is derived from stored data. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const DAY_MS = 864e5;
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

let db = { tasks: [], logs: [], settings: {} };
let timer = null;          // { id, startedAt }
let tickHandle = null;
const notified = new Set(); // "date|taskId|kind"

/* ---------- api bridge (falls back to localStorage in a plain browser) ---------- */
const api = {
  async call(name, ...args) {
    if (window.pywebview?.api) return window.pywebview.api[name](...args);
    return localApi[name](...args);
  },
};
const localApi = {
  _get() { return JSON.parse(localStorage.getItem("tj") || '{"tasks":[],"logs":[],"settings":{"notify":true,"remind_every_min":60}}'); },
  _set(d) { localStorage.setItem("tj", JSON.stringify(d)); },
  load() { return this._get(); },
  save_task(t) { const d = this._get(); if (!t.id) { t.id = Math.random().toString(36).slice(2, 12); d.tasks.push(t); } else d.tasks = d.tasks.map(x => x.id === t.id ? t : x); this._set(d); return t; },
  delete_task(id) { const d = this._get(); d.tasks = d.tasks.filter(t => t.id !== id); d.logs = d.logs.filter(l => l.task !== id); this._set(d); return true; },
  add_time(task, date, s) { const d = this._get(); const l = d.logs.find(l => l.task === task && l.date === date); l ? l.seconds += s : d.logs.push({ task, date, seconds: s }); this._set(d); return true; },
  save_settings(s) { const d = this._get(); Object.assign(d.settings, s); this._set(d); return d.settings; },
  notify(title, body) { if ("Notification" in window) Notification.requestPermission().then(p => p === "granted" && new Notification(title, { body })); return true; },
};

/* ---------- date helpers ---------- */
const iso = d => d.toLocaleDateString("en-CA");
const today = () => iso(new Date());
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / DAY_MS);
const fmtDate = (d, o) => d.toLocaleDateString(undefined, o);

const fmtClock = s => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
  return (h ? h + ":" : "") + String(m).padStart(h ? 2 : 1, "0") + ":" + String(sec).padStart(2, "0");
};
const fmtDur = s => {
  const m = Math.round(s / 60);
  if (m < 60) return m + "m";
  return Math.floor(m / 60) + "h" + (m % 60 ? " " + (m % 60) + "m" : "");
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- model ---------- */
const isActiveOn = (t, date) => {
  if (date < t.start || (t.end && date > t.end)) return false;
  return !t.days?.length || t.days.includes(parse(date).getDay());
};
const activeDaysCount = (t, from, to) => {
  let n = 0;
  for (let d = parse(from); iso(d) <= to; d = addDays(d, 1)) if (isActiveOn(t, iso(d))) n++;
  return n;
};
const loggedOn = (id, date) => db.logs.find(l => l.task === id && l.date === date)?.seconds || 0;
const loggedTotal = id => db.logs.reduce((a, l) => a + (l.task === id ? l.seconds : 0), 0);
const running = id => timer?.id === id ? (Date.now() - timer.startedAt) / 1000 : 0;
const doneToday = id => loggedOn(id, today()) + running(id);
const target = t => t.daily * 60;
const dayMet = (t, date) => loggedOn(t.id, date) + (date === today() ? running(t.id) : 0) >= target(t);
const taskById = id => db.tasks.find(t => t.id === id);

/* a day "counts" when every routine scheduled that day hit its daily target */
function dayStatus(date) {
  const act = db.tasks.filter(t => isActiveOn(t, date));
  if (!act.length) return null;
  return act.every(t => dayMet(t, date));
}

function streaks() {
  const first = db.tasks.reduce((m, t) => (!m || t.start < m ? t.start : m), null);
  if (!first) return { cur: 0, best: 0 };
  let cur = 0, best = 0, run = 0, broken = false;
  // walk backwards for current
  let d = new Date();
  if (dayStatus(iso(d)) !== true) d = addDays(d, -1); // today still in progress doesn't break it
  for (; iso(d) >= first; d = addDays(d, -1)) {
    const s = dayStatus(iso(d));
    if (s === null) continue;
    if (s) cur++; else break;
  }
  // walk forwards for best
  for (let x = parse(first); iso(x) <= today(); x = addDays(x, 1)) {
    const s = dayStatus(iso(x));
    if (s === null) continue;
    if (s) best = Math.max(best, ++run); else if (iso(x) !== today()) run = 0;
  }
  return { cur, best: Math.max(best, cur) };
}

/* ---------- timer ---------- */
async function flush() {
  if (!timer) return;
  const secs = Math.floor((Date.now() - timer.startedAt) / 1000);
  if (secs <= 0) return;
  timer.startedAt += secs * 1000;
  await api.call("add_time", timer.id, today(), secs);
  const l = db.logs.find(l => l.task === timer.id && l.date === today());
  l ? l.seconds += secs : db.logs.push({ task: timer.id, date: today(), seconds: secs });
}

async function toggle(id) {
  const wasMine = timer?.id === id;
  if (timer) { await flush(); timer = null; }
  if (!wasMine) timer = { id, startedAt: Date.now() };
  localStorage.setItem("tj-timer", JSON.stringify(timer));
  clearInterval(tickHandle);
  if (timer) tickHandle = setInterval(tick, 1000);
  renderToday();
}

let ticks = 0;
function tick() {
  if (!timer) return;
  const t = taskById(timer.id);
  if (!t) return toggle(timer.id);
  const left = target(t) - doneToday(t.id);
  // update only the live bits — cheap DOM work once a second
  const el = $(`[data-task="${t.id}"]`);
  if (el) {
    $(".clock", el).firstChild.nodeValue = fmtClock(Math.abs(left));
    $(".bar i", el).style.width = Math.min(100, doneToday(t.id) / target(t) * 100) + "%";
  }
  const np = $("#nowPlaying .t");
  if (np) np.textContent = fmtClock(Math.abs(left));
  if (left <= 0 && !notified.has(today() + "|" + t.id + "|done")) {
    notified.add(today() + "|" + t.id + "|done");
    notify("Daily goal reached 🌿", `${t.name}: ${t.daily} min done. Keep going or take a breath.`);
    renderToday(); renderSide();
  }
  if (++ticks % 60 === 0) flush(); // checkpoint every minute so nothing is lost
}

/* ---------- notifications ---------- */
function notify(title, body) {
  if (db.settings.notify !== false) api.call("notify", title, body);
}

let lastNag = Date.now();
function checkReminders() {
  const now = new Date(), d = today();
  const hm = now.toTimeString().slice(0, 5);
  const todo = db.tasks.filter(t => isActiveOn(t, d) && !dayMet(t, d));
  for (const t of todo) {
    const key = d + "|" + t.id + "|time";
    if (t.time && hm >= t.time && !notified.has(key) && timer?.id !== t.id) {
      notified.add(key);
      const left = Math.ceil((target(t) - doneToday(t.id)) / 60);
      notify(`Time for ${t.name}`, `Scheduled at ${t.time} · ${left} min left today.`);
    }
  }
  const every = (db.settings.remind_every_min || 60) * 6e4;
  if (todo.length && !timer && Date.now() - lastNag >= every) {
    lastNag = Date.now();
    const mins = Math.ceil(todo.reduce((a, t) => a + target(t) - doneToday(t.id), 0) / 60);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const leftInDay = Math.floor((end - now) / 6e4);
    notify(`${todo.length} routine${todo.length > 1 ? "s" : ""} still open`,
      `${fmtDur(mins * 60)} to go, ${fmtDur(leftInDay * 60)} left in the day. ${todo.map(t => t.name).join(", ")}`);
  }
  if (d !== renderedDay) render(); // midnight rollover
}

/* ---------- motivation copy (chosen from live state) ---------- */
function nudge(done, total, started, st) {
  if (!total) return "Nothing scheduled today. Plant a new routine?";
  if (done === total) return st.cur > 1 ? `All done — ${st.cur} days in a row. The roots are deepening.` : "Everything done today. Rest well.";
  const hrs = 24 - new Date().getHours();
  if (!started) return st.cur ? `Your ${st.cur}-day streak is waiting on you. Start with the smallest one.` : "A fresh day. Pick one routine and press play.";
  return `${done} of ${total} complete, ${hrs}h left in the day. Small steps count.`;
}
const QUOTES = [
  "Grow slowly, like a tree. Every ring is a day you showed up.",
  "Moss doesn't rush, and still covers mountains.",
  "Water the routine, not the mood.",
  "Seasons repeat. So can you.",
  "A path is made by walking it every day.",
];

/* ---------- render ---------- */
let renderedDay = null;
function render() { renderedDay = today(); renderSide(); renderToday(); renderTasks(); renderStats(); }

function renderSide() {
  const st = streaks();
  $("#streak").textContent = st.cur + (st.cur === 1 ? " day" : " days");
  $("#best").textContent = "best · " + st.best;
  const first = db.tasks.reduce((m, t) => (!m || t.start < m ? t.start : m), null);
  $("#est").textContent = first ? parse(first).getFullYear() : new Date().getFullYear();
  $("#quote").textContent = QUOTES[Math.floor(Date.now() / DAY_MS) % QUOTES.length];
}

const PLAY = '<svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>';
const PAUSE = '<svg viewBox="0 0 16 16"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>';

function renderToday() {
  const d = today();
  $("#todayTitle").textContent = fmtDate(new Date(), { weekday: "long", month: "long", day: "numeric" });
  const list = db.tasks.filter(t => isActiveOn(t, d))
    .sort((a, b) => (a.time || "99") .localeCompare(b.time || "99"));
  const done = list.filter(t => dayMet(t, d)).length;
  const started = list.some(t => doneToday(t.id) > 0);
  $("#nudge").textContent = nudge(done, list.length, started, streaks());

  const totalT = list.reduce((a, t) => a + target(t), 0);
  const totalD = list.reduce((a, t) => a + Math.min(target(t), doneToday(t.id)), 0);
  const pct = totalT ? totalD / totalT : 0;
  const C = 2 * Math.PI * 42;
  $("#ringArc").style.strokeDasharray = C;
  $("#ringArc").style.strokeDashoffset = C * (1 - pct);
  $("#ringPct").textContent = Math.round(pct * 100) + "%";

  const np = $("#nowPlaying");
  if (timer && taskById(timer.id)) {
    const t = taskById(timer.id);
    np.classList.remove("hidden");
    np.innerHTML = `<div class="spool"></div><div><small>now rolling</small><h2>${esc(t.name)}</h2></div>
      <div class="t">${fmtClock(Math.abs(target(t) - doneToday(t.id)))}</div>`;
  } else np.classList.add("hidden");

  if (!list.length) {
    $("#todayList").innerHTML = `<div class="card empty">No routines today.<br><br><button class="btn" onclick="openEditor()">+ Plant one</button></div>`;
    return;
  }
  const row = t => {
    const left = target(t) - doneToday(t.id), met = left <= 0, on = timer?.id === t.id;
    const tt = t.total ? `${fmtDur(loggedTotal(t.id))} / ${t.total}h total` : `${fmtDur(loggedTotal(t.id))} so far`;
    return `<div class="card task ${met ? "done" : ""} ${on ? "running" : ""}" data-task="${t.id}">
      <div class="stripe"></div>
      <div><h4>${esc(t.name)}</h4>
        <div class="meta">${t.time ? "⏰ " + t.time + " · " : ""}${t.daily} min daily · ${tt}
          ${(t.tags || []).map(g => `<span class="tag">${esc(g)}</span>`).join("")}</div>
        <div class="bar"><i style="width:${Math.min(100, doneToday(t.id) / target(t) * 100)}%"></i></div></div>
      <div class="clock">${fmtClock(Math.abs(left))}<small>${met ? (left < 0 ? "extra" : "done ✓") : "remaining"}</small></div>
      <button class="play" onclick="toggle('${t.id}')" title="${on ? "Pause" : "Start"}">${on ? PAUSE : PLAY}</button>
    </div>`;
  };
  const open = list.filter(t => !dayMet(t, d)), closed = list.filter(t => dayMet(t, d));
  $("#todayList").innerHTML = open.map(row).join("") +
    (closed.length ? `<p class="section-label">Completed</p>` + closed.map(row).join("") : "");
}

function renderTasks() {
  const d = today();
  if (!db.tasks.length) { $("#taskList").innerHTML = `<div class="card empty">No routines yet.</div>`; return; }
  $("#taskList").innerHTML = [...db.tasks].sort((a, b) => a.name.localeCompare(b.name)).map(t => {
    const sched = activeDaysCount(t, t.start, t.end);
    const past = t.start <= d ? activeDaysCount(t, t.start, d < t.end ? d : t.end) : 0;
    const hit = Array.from({ length: Math.max(0, daysBetween(t.start, d < t.end ? d : t.end) + 1) }, (_, i) => iso(addDays(parse(t.start), i)))
      .filter(x => isActiveOn(t, x) && dayMet(t, x)).length;
    const goal = (t.total || 0) * 3600, spent = loggedTotal(t.id);
    const remainDays = d <= t.end ? activeDaysCount(t, d > t.start ? d : t.start, t.end) : 0;
    const pace = goal && remainDays ? Math.max(0, goal - spent) / remainDays : 0;
    const status = d < t.start ? `starts in ${daysBetween(d, t.start)} days` : d > t.end ? "finished" : `${daysBetween(d, t.end)} days left`;
    return `<div class="card task" onclick="openEditor('${t.id}')" style="cursor:pointer">
      <div class="stripe"></div>
      <div><h4>${esc(t.name)}</h4>
        <div class="meta">${fmtDate(parse(t.start), { month: "short", day: "numeric" })} → ${fmtDate(parse(t.end), { month: "short", day: "numeric", year: "numeric" })}
          · ${status} · ${t.days?.length ? t.days.map(i => WEEKDAYS[i]).join(" ") : "every day"}
          ${(t.tags || []).map(g => `<span class="tag">${esc(g)}</span>`).join("")}</div>
        <div class="meta">Hit ${hit} of ${past} days so far · ${sched} days planned${pace ? ` · needs ${fmtDur(pace)}/day to reach ${t.total}h` : ""}</div>
        <div class="bar"><i style="width:${goal ? Math.min(100, spent / goal * 100) : (sched ? past / sched * 100 : 0)}%"></i></div></div>
      <div class="clock">${fmtDur(spent)}<small>${goal ? "of " + t.total + "h" : "tracked"}</small></div>
      <span></span></div>`;
  }).join("");
}

/* ---------- stats ---------- */
let period = "week", offset = 0;
function range() {
  const n = new Date();
  if (period === "week") {
    const s = addDays(n, -((n.getDay() + 6) % 7) + offset * 7);
    return [s, addDays(s, 6), fmtDate(s, { month: "short", day: "numeric" }) + " – " + fmtDate(addDays(s, 6), { month: "short", day: "numeric", year: "numeric" })];
  }
  if (period === "month") {
    const s = new Date(n.getFullYear(), n.getMonth() + offset, 1);
    return [s, new Date(s.getFullYear(), s.getMonth() + 1, 0), fmtDate(s, { month: "long", year: "numeric" })];
  }
  const s = new Date(n.getFullYear() + offset, 0, 1);
  return [s, new Date(s.getFullYear(), 11, 31), String(s.getFullYear())];
}

function renderStats() {
  const [s, e, label] = range();
  const from = iso(s), to = iso(e), now = today();
  $("#rangeLabel").textContent = label;
  $("#next").disabled = offset >= 0;
  const logs = db.logs.filter(l => l.date >= from && l.date <= to);
  const total = logs.reduce((a, l) => a + l.seconds, 0) + (timer ? running(timer.id) : 0);

  // completion & planned time, only for days up to today
  let planned = 0, met = 0, scheduled = 0, perfect = 0, counted = 0;
  for (let d = s; iso(d) <= to && iso(d) <= now; d = addDays(d, 1)) {
    const ds = iso(d);
    for (const t of db.tasks) if (isActiveOn(t, ds)) { scheduled++; planned += target(t); if (dayMet(t, ds)) met++; }
    const st = dayStatus(ds);
    if (st !== null) { counted++; if (st) perfect++; }
  }
  const kpi = (v, l) => `<div class="card kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`;
  $("#kpis").innerHTML =
    kpi(fmtDur(total), `tracked${planned ? " · " + Math.round(total / planned * 100) + "% of plan" : ""}`) +
    kpi(scheduled ? Math.round(met / scheduled * 100) + "%" : "–", `routines completed (${met}/${scheduled})`) +
    kpi(counted ? `${perfect}/${counted}` : "–", "perfect days");

  // chart buckets
  let buckets = [];
  if (period === "year") {
    buckets = Array.from({ length: 12 }, (_, m) => {
      const a = iso(new Date(s.getFullYear(), m, 1)), b = iso(new Date(s.getFullYear(), m + 1, 0));
      return { label: fmtDate(new Date(s.getFullYear(), m, 1), { month: "short" }), from: a, to: b };
    });
  } else {
    for (let d = s; iso(d) <= to; d = addDays(d, 1))
      buckets.push({ label: period === "week" ? fmtDate(d, { weekday: "short" }) : String(d.getDate()), from: iso(d), to: iso(d) });
  }
  buckets.forEach(b => {
    b.v = logs.filter(l => l.date >= b.from && l.date <= b.to).reduce((a, l) => a + l.seconds, 0);
    if (timer && now >= b.from && now <= b.to) b.v += running(timer.id);
    b.met = b.from === b.to && dayStatus(b.from) === true;
  });
  const max = Math.max(1, ...buckets.map(b => b.v));
  $("#chart").innerHTML = buckets.map((b, i) => `<div class="col ${b.met ? "met" : ""}" title="${b.label}: ${fmtDur(b.v)}">
    <i style="height:${b.v / max * 85}%"></i><span>${period === "month" && i % Math.ceil(buckets.length / 15) ? "" : b.label}</span></div>`).join("");

  // by tag / task
  const byTask = {}, byTag = {};
  for (const l of logs) byTask[l.task] = (byTask[l.task] || 0) + l.seconds;
  if (timer && now >= from && now <= to) byTask[timer.id] = (byTask[timer.id] || 0) + running(timer.id);
  for (const [id, sec] of Object.entries(byTask)) {
    const tags = taskById(id)?.tags?.length ? taskById(id).tags : ["untagged"];
    for (const g of tags) byTag[g] = (byTag[g] || 0) + sec;
  }
  const hbars = obj => {
    const rows = Object.entries(obj).sort((a, b) => b[1] - a[1]);
    if (!rows.length) return `<p class="empty">No time logged in this period.</p>`;
    const top = rows[0][1];
    return rows.map(([k, v]) => `<div class="hbar"><div class="top"><b>${esc(k)}</b><span>${fmtDur(v)} · ${Math.round(v / total * 100)}%</span></div>
      <div class="bar"><i style="width:${v / top * 100}%"></i></div></div>`).join("");
  };
  $("#byTag").innerHTML = hbars(byTag);
  $("#byTask").innerHTML = hbars(Object.fromEntries(Object.entries(byTask).map(([id, v]) => [taskById(id)?.name || "deleted", v])));
}

/* ---------- editor ---------- */
let editing = null, pickedDays = [];
function openEditor(id) {
  const t = id ? taskById(id) : null;
  editing = t;
  const f = $("#taskForm");
  f.reset();
  $("#edTitle").textContent = t ? "Edit routine" : "New routine";
  $("#delTask").style.visibility = t ? "visible" : "hidden";
  const d = new Date();
  f.name.value = t?.name || "";
  f.start.value = t?.start || today();
  f.end.value = t?.end || iso(new Date(d.getFullYear(), d.getMonth() + 1, d.getDate()));
  f.daily.value = t?.daily || "";
  f.time.value = t?.time || "";
  f.total.value = t?.total || "";
  f.tags.value = (t?.tags || []).join(", ");
  pickedDays = [...(t?.days || [])];
  drawDays();
  $("#tagList").innerHTML = [...new Set(db.tasks.flatMap(t => t.tags || []))].map(g => `<option value="${esc(g)}">`).join("");
  hint();
  $("#editor").showModal();
}
function drawDays() {
  $("#daysPick").innerHTML = WEEKDAYS.map((w, i) => `<button type="button" data-d="${i}" class="${pickedDays.includes(i) ? "on" : ""}">${w}</button>`).join("");
}
function hint() {
  const f = $("#taskForm");
  if (!f.start.value || !f.end.value || !f.daily.value || f.end.value < f.start.value) { $("#totalHint").textContent = ""; return; }
  const n = activeDaysCount({ start: f.start.value, end: f.end.value, days: pickedDays }, f.start.value, f.end.value);
  const h = Math.round(n * f.daily.value / 60 * 10) / 10;
  $("#totalHint").textContent = `(${n} days × ${f.daily.value} min = ${h}h — leave blank to use this)`;
  f.total.placeholder = h;
}

$("#daysPick").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const i = +b.dataset.d;
  pickedDays = pickedDays.includes(i) ? pickedDays.filter(x => x !== i) : [...pickedDays, i].sort();
  drawDays(); hint();
});
["start", "end", "daily"].forEach(n => $("#taskForm")[n].addEventListener("input", hint));
$("#cancelEd").onclick = () => $("#editor").close();
$("#newTask").onclick = () => openEditor();
$("#delTask").onclick = async () => {
  if (!editing || !confirm(`Delete "${editing.name}" and all its tracked time?`)) return;
  if (timer?.id === editing.id) { timer = null; clearInterval(tickHandle); }
  await api.call("delete_task", editing.id);
  db = await api.call("load");
  $("#editor").close(); render();
};
$("#taskForm").addEventListener("submit", async e => {
  const f = e.target;
  if (f.end.value < f.start.value) { e.preventDefault(); alert("End date must be after the start date."); return; }
  const t = {
    ...(editing || {}),
    name: f.name.value.trim(), start: f.start.value, end: f.end.value,
    daily: +f.daily.value, time: f.time.value, days: pickedDays,
    total: f.total.value ? +f.total.value : +f.total.placeholder || 0,
    tags: [...new Set(f.tags.value.split(",").map(s => s.trim().toLowerCase()).filter(Boolean))],
  };
  await api.call("save_task", t);
  db = await api.call("load");
  render();
});

/* ---------- nav / settings ---------- */
$$("nav button").forEach(b => b.onclick = () => {
  $$("nav button").forEach(x => x.classList.toggle("on", x === b));
  $$(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + b.dataset.view));
  if (b.dataset.view === "stats") renderStats();
  if (b.dataset.view === "tasks") renderTasks();
});
$$("#period button").forEach(b => b.onclick = () => {
  $$("#period button").forEach(x => x.classList.toggle("on", x === b));
  period = b.dataset.p; offset = 0; renderStats();
});
$("#prev").onclick = () => { offset--; renderStats(); };
$("#next").onclick = () => { if (offset < 0) { offset++; renderStats(); } };
$("#sNotify").onchange = async e => db.settings = await api.call("save_settings", { notify: e.target.checked });
$("#sEvery").onchange = async e => db.settings = await api.call("save_settings", { remind_every_min: Math.max(5, +e.target.value || 60) });
$("#testNotify").onclick = () => api.call("notify", "Tasker Journal", "Notifications are working 🌱");

/* ---------- boot ---------- */
let booted = false;
async function boot() {
  if (booted) { db = await api.call("load"); return render(); } // native bridge arrived late
  booted = true;
  db = await api.call("load");
  $("#sNotify").checked = db.settings.notify !== false;
  $("#sEvery").value = db.settings.remind_every_min || 60;
  // resume a timer left running (time while the app was closed is not counted)
  const saved = JSON.parse(localStorage.getItem("tj-timer") || "null");
  if (saved && taskById(saved.id)) toggle(saved.id); else localStorage.removeItem("tj-timer");
  render();
  checkReminders();
  setInterval(checkReminders, 6e4);
  window.addEventListener("beforeunload", flush);
}
window.addEventListener("pywebviewready", boot);
setTimeout(() => { if (!booted && !window.pywebview) boot(); }, 1200); // plain-browser fallback

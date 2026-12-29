/*
 * StudyFlow - Student Productivity & Academic Management App (web prototype)
 * Manage class schedules, assignments, deadlines and study progress.
 * Data is stored in the browser with localStorage.
 */

const STORAGE_KEY = "studyflow-state-v1";
const COLORS = ["#6c4cf1", "#2563eb", "#16a34a", "#d97706", "#db2777", "#0891b2"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

/* ---------- Date helpers (local time) ---------- */

const pad = (n) => String(n).padStart(2, "0");
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysBetween = (a, b) => Math.round((b - a) / 86400000);
const fmtDate = (k) => fromKey(k).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- Sample data ---------- */

function sampleState() {
  const t = today();
  const k = (n) => toKey(addDays(t, n));
  const courses = [
    { id: "c1", name: "Software Testing", day: 1, start: "08:00", end: "09:40", room: "Lab 2", goal: 4, color: COLORS[0] },
    { id: "c2", name: "Database Systems", day: 2, start: "10:00", end: "11:40", room: "Room 3.04", goal: 3, color: COLORS[1] },
    { id: "c3", name: "Web Programming", day: 3, start: "13:00", end: "15:30", room: "Lab 1", goal: 4, color: COLORS[2] },
    { id: "c4", name: "Indonesian History", day: 4, start: "09:00", end: "10:40", room: "Room 2.11", goal: 3, color: COLORS[3] },
    { id: "c5", name: "Research Methods", day: 5, start: "14:00", end: "15:40", room: "Room 1.02", goal: 2, color: COLORS[4] }
  ];
  const tasks = [
    { id: uid(), title: "Write test cases for login module", course: "c1", due: k(1), priority: "high", type: "assignment", notes: "At least 15 cases, include negative tests.", done: false },
    { id: uid(), title: "ERD for library system", course: "c2", due: k(3), priority: "medium", type: "assignment", notes: "", done: false },
    { id: uid(), title: "Midterm exam", course: "c2", due: k(9), priority: "high", type: "exam", notes: "Chapters 1 to 6.", done: false },
    { id: uid(), title: "Landing page with responsive layout", course: "c3", due: k(5), priority: "medium", type: "project", notes: "", done: false },
    { id: uid(), title: "Read chapter on the colonial economy", course: "c4", due: k(-1), priority: "low", type: "reading", notes: "", done: false },
    { id: uid(), title: "Literature review outline", course: "c5", due: k(12), priority: "medium", type: "assignment", notes: "", done: false },
    { id: uid(), title: "Bug report practice", course: "c1", due: k(-3), priority: "medium", type: "assignment", notes: "", done: true }
  ];
  const sessions = [];
  const plan = [[0, "c1", 50], [1, "c2", 25], [1, "c3", 50], [2, "c4", 25], [3, "c1", 25], [4, "c3", 75], [5, "c5", 25], [6, "c2", 50]];
  plan.forEach(([ago, course, minutes]) => sessions.push({ course, minutes, date: k(-ago) }));
  return { courses, tasks, sessions };
}

/* ---------- State ---------- */

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* storage unavailable or corrupted */ }
  return sampleState();
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
}

let state = load();
const ui = { view: "dashboard", calMonth: today(), selectedDay: toKey(today()), status: "open", editingId: null };

const $ = (id) => document.getElementById(id);
const courseById = (id) => state.courses.find((c) => c.id === id);
const courseName = (id) => courseById(id)?.name || "General";
const courseColor = (id) => courseById(id)?.color || "#94a3b8";
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2200);
}

/* ---------- Navigation ---------- */

function go(view) {
  ui.view = view;
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
  document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  render();
}

$("nav").addEventListener("click", (e) => { const b = e.target.closest("button[data-view]"); if (b) go(b.dataset.view); });
document.addEventListener("click", (e) => {
  const l = e.target.closest("[data-view-link]");
  if (l) go(l.dataset.viewLink);
  if (e.target.closest("[data-open-task]")) openTask();
});

function render() {
  renderCourseOptions();
  if (ui.view === "dashboard") renderDashboard();
  if (ui.view === "calendar") renderCalendar();
  if (ui.view === "tasks") renderTasks();
  if (ui.view === "focus") renderFocus();
  if (ui.view === "courses") renderCourses();
}

function renderCourseOptions() {
  const opts = state.courses.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  $("form-course").innerHTML = opts + `<option value="">General</option>`;
  $("timer-course").innerHTML = opts;
  $("log-course").innerHTML = opts;
  const current = $("task-course").value;
  $("task-course").innerHTML = `<option value="all">All courses</option>` + opts;
  $("task-course").value = [...$("task-course").options].some((o) => o.value === current) ? current : "all";
}

/* ---------- Dashboard ---------- */

function weekMinutes() {
  const start = addDays(today(), -6);
  return state.sessions.filter((s) => fromKey(s.date) >= start).reduce((a, s) => a + s.minutes, 0);
}

function renderDashboard() {
  const t = today();
  const hour = new Date().getHours();
  $("greeting").textContent = hour < 11 ? "Good morning!" : hour < 15 ? "Good afternoon!" : hour < 19 ? "Good evening!" : "Hello, night owl!";
  $("today-label").textContent = t.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const open = state.tasks.filter((x) => !x.done);
  $("st-week").textContent = open.filter((x) => { const d = daysBetween(t, fromKey(x.due)); return d >= 0 && d <= 7; }).length;
  $("st-overdue").textContent = open.filter((x) => fromKey(x.due) < t).length;
  $("st-done").textContent = state.tasks.filter((x) => x.done).length;
  const mins = weekMinutes();
  $("st-time").textContent = (mins / 60).toFixed(1) + "h";

  const classes = state.courses.filter((c) => c.day === t.getDay()).sort((a, b) => a.start.localeCompare(b.start));
  $("today-classes").innerHTML = classes.length
    ? classes.map((c) => `<li><div><strong>${escapeHtml(c.name)}</strong><div class="meta">${c.start}–${c.end} · ${escapeHtml(c.room || "-")}</div></div><span class="tag" style="background:${c.color}22;color:${c.color}">Class</span></li>`).join("")
    : `<li class="empty">No classes today. A good day to catch up on tasks.</li>`;

  const upcoming = open.slice().sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
  $("upcoming").innerHTML = upcoming.length
    ? upcoming.map((x) => {
        const d = daysBetween(t, fromKey(x.due));
        const when = d < 0 ? `<span class="tag overdue">${-d}d overdue</span>` : d === 0 ? `<span class="tag high">Today</span>` : `<span class="tag">${d}d left</span>`;
        return `<li><div><strong>${escapeHtml(x.title)}</strong><div class="meta">${escapeHtml(courseName(x.course))} · ${fmtDate(x.due)}</div></div>${when}</li>`;
      }).join("")
    : `<li class="empty">No upcoming deadlines. Nice work!</li>`;

  const goal = state.courses.reduce((a, c) => a + Number(c.goal || 0), 0) * 60;
  $("goal-label").textContent = `${(mins / 60).toFixed(1)}h of ${(goal / 60).toFixed(0)}h`;
  $("goal-bar").style.width = goal ? Math.min(100, (mins / goal) * 100) + "%" : "0%";
}

/* ---------- Calendar ---------- */

function eventsOn(key) {
  const d = fromKey(key);
  const classes = state.courses.filter((c) => c.day === d.getDay())
    .map((c) => ({ kind: "class", label: c.name, detail: `${c.start}–${c.end} · ${c.room || "-"}`, sort: c.start }));
  const deadlines = state.tasks.filter((x) => x.due === key)
    .map((x) => ({ kind: x.type === "exam" ? "exam" : "deadline", label: x.title, detail: `${courseName(x.course)}${x.done ? " · done" : ""}`, sort: "99" }));
  return [...classes, ...deadlines].sort((a, b) => a.sort.localeCompare(b.sort));
}

function renderCalendar() {
  const m = ui.calMonth;
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  $("cal-title").textContent = first.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const start = addDays(first, -((first.getDay() + 6) % 7)); // weeks start on Monday
  const todayKey = toKey(today());

  let html = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div class="dow">${d}</div>`).join("");
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    const key = toKey(d);
    const evs = eventsOn(key);
    const cls = ["day", d.getMonth() !== m.getMonth() ? "other" : "", key === todayKey ? "today" : "", key === ui.selectedDay ? "selected" : "", evs.length ? "has-ev" : ""].join(" ");
    html += `<button class="${cls}" data-day="${key}"><span class="num">${d.getDate()}</span>${evs.slice(0, 3).map((e) => `<span class="ev ${e.kind}">${escapeHtml(e.label)}</span>`).join("")}${evs.length > 3 ? `<span class="ev">+${evs.length - 3} more</span>` : ""}</button>`;
  }
  $("calendar").innerHTML = html;

  const evs = eventsOn(ui.selectedDay);
  $("day-title").textContent = fromKey(ui.selectedDay).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  $("day-events").innerHTML = evs.length
    ? evs.map((e) => `<li><div><strong>${escapeHtml(e.label)}</strong><div class="meta">${escapeHtml(e.detail)}</div></div><span class="tag ev ${e.kind}">${e.kind}</span></li>`).join("")
    : `<li class="empty">Nothing scheduled.</li>`;
}

$("calendar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-day]");
  if (!b) return;
  ui.selectedDay = b.dataset.day;
  const d = fromKey(ui.selectedDay);
  if (d.getMonth() !== ui.calMonth.getMonth()) ui.calMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  renderCalendar();
});
$("cal-prev").addEventListener("click", () => { ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth() - 1, 1); renderCalendar(); });
$("cal-next").addEventListener("click", () => { ui.calMonth = new Date(ui.calMonth.getFullYear(), ui.calMonth.getMonth() + 1, 1); renderCalendar(); });
$("cal-today").addEventListener("click", () => { ui.calMonth = today(); ui.selectedDay = toKey(today()); renderCalendar(); });

/* ---------- Tasks ---------- */

function renderTasks() {
  const q = $("task-search").value.trim().toLowerCase();
  const course = $("task-course").value;
  const sort = $("task-sort").value;
  const t = today();

  let list = state.tasks.filter((x) =>
    (ui.status === "all" || (ui.status === "done" ? x.done : !x.done)) &&
    (course === "all" || x.course === course) &&
    (!q || x.title.toLowerCase().includes(q) || (x.notes || "").toLowerCase().includes(q))
  );
  list.sort((a, b) => sort === "priority"
    ? PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.due.localeCompare(b.due)
    : a.due.localeCompare(b.due) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  $("task-list").innerHTML = list.length
    ? list.map((x) => {
        const d = daysBetween(t, fromKey(x.due));
        const overdue = !x.done && d < 0 ? `<span class="tag overdue">Overdue</span>` : "";
        return `<li class="task ${x.done ? "done" : ""}" data-id="${x.id}">
          <input type="checkbox" ${x.done ? "checked" : ""} aria-label="Mark as done" />
          <div class="body"><div class="title">${escapeHtml(x.title)}</div>
            <div class="meta"><span style="color:${courseColor(x.course)}">● ${escapeHtml(courseName(x.course))}</span><span>${fmtDate(x.due)}</span><span class="tag ${x.priority}">${x.priority}</span><span class="tag">${x.type}</span>${overdue}</div>
          </div></li>`;
      }).join("")
    : `<li class="empty-state">No tasks here. Add one with “+ New task”.</li>`;
}

$("task-search").addEventListener("input", renderTasks);
$("task-course").addEventListener("change", renderTasks);
$("task-sort").addEventListener("change", renderTasks);
$("task-status").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-status]");
  if (!b) return;
  ui.status = b.dataset.status;
  document.querySelectorAll("#task-status button").forEach((x) => x.classList.toggle("active", x === b));
  renderTasks();
});
$("task-list").addEventListener("change", (e) => {
  if (e.target.type !== "checkbox") return;
  const task = state.tasks.find((x) => x.id === e.target.closest(".task").dataset.id);
  task.done = e.target.checked;
  save();
  toast(task.done ? "Task completed 🎉" : "Task reopened");
  renderTasks();
});
$("task-list").addEventListener("click", (e) => {
  const body = e.target.closest(".body");
  if (body) openTask(body.closest(".task").dataset.id);
});

const taskDialog = $("task-dialog");
const taskForm = $("task-form");

function openTask(id = null) {
  if (!state.courses.length) { toast("Add a course first"); go("courses"); return; }
  renderCourseOptions();
  ui.editingId = id;
  const x = id ? state.tasks.find((t) => t.id === id) : null;
  $("task-dialog-title").textContent = x ? "Edit task" : "New task";
  taskForm.title.value = x?.title || "";
  taskForm.course.value = x ? x.course : state.courses[0].id;
  taskForm.due.value = x?.due || toKey(addDays(today(), 7));
  taskForm.priority.value = x?.priority || "medium";
  taskForm.type.value = x?.type || "assignment";
  taskForm.notes.value = x?.notes || "";
  $("task-delete").hidden = !x;
  $("task-error").textContent = "";
  taskDialog.showModal();
}

taskForm.addEventListener("submit", (e) => {
  const title = taskForm.title.value.trim();
  if (!title) { e.preventDefault(); $("task-error").textContent = "Please enter a title."; return; }
  const data = { title, course: taskForm.course.value, due: taskForm.due.value, priority: taskForm.priority.value, type: taskForm.type.value, notes: taskForm.notes.value.trim() };
  if (ui.editingId) Object.assign(state.tasks.find((t) => t.id === ui.editingId), data);
  else state.tasks.push({ id: uid(), done: false, ...data });
  save();
  toast(ui.editingId ? "Task updated" : "Task added");
  render();
});
$("task-cancel").addEventListener("click", () => taskDialog.close());
$("task-delete").addEventListener("click", () => {
  state.tasks = state.tasks.filter((t) => t.id !== ui.editingId);
  save();
  taskDialog.close();
  toast("Task deleted");
  render();
});

/* ---------- Focus timer & progress ---------- */

const timer = { minutes: 25, left: 25 * 60, running: false, handle: null };

function drawTimer() {
  $("timer").textContent = `${pad(Math.floor(timer.left / 60))}:${pad(timer.left % 60)}`;
  $("timer-start").textContent = timer.running ? "Pause" : "Start";
  document.title = timer.running ? `${$("timer").textContent} · StudyFlow` : "StudyFlow | Student Productivity & Academic Management App (Prototype)";
}

function stopTimer() { clearInterval(timer.handle); timer.running = false; drawTimer(); }

$("timer-mode").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-min]");
  if (!b) return;
  stopTimer();
  timer.minutes = Number(b.dataset.min);
  timer.left = timer.minutes * 60;
  document.querySelectorAll("#timer-mode button").forEach((x) => x.classList.toggle("active", x === b));
  drawTimer();
});

$("timer-start").addEventListener("click", () => {
  if (timer.running) return stopTimer();
  if (!state.courses.length) { toast("Add a course first"); return; }
  timer.running = true;
  timer.handle = setInterval(() => {
    timer.left -= 1;
    if (timer.left <= 0) {
      stopTimer();
      if (timer.minutes >= 25) {
        logSession($("timer-course").value, timer.minutes);
        toast(`Session done! ${timer.minutes} minutes logged.`);
      } else {
        toast("Break over. Back to work!");
      }
      timer.left = timer.minutes * 60;
    }
    drawTimer();
  }, 1000);
  drawTimer();
});

$("timer-reset").addEventListener("click", () => { stopTimer(); timer.left = timer.minutes * 60; drawTimer(); });

function logSession(course, minutes) {
  state.sessions.push({ course, minutes, date: toKey(today()) });
  save();
  if (ui.view === "focus") renderFocus();
}

const logDialog = $("log-dialog");
$("timer-log").addEventListener("click", () => {
  if (!state.courses.length) { toast("Add a course first"); return; }
  renderCourseOptions();
  logDialog.showModal();
});
$("log-cancel").addEventListener("click", () => logDialog.close());
$("log-form").addEventListener("submit", () => {
  const f = $("log-form");
  const minutes = Math.max(5, Math.min(600, Number(f.minutes.value) || 0));
  logSession(f.course.value, minutes);
  toast(`${minutes} minutes logged`);
});

function renderFocus() {
  drawTimer();
  const t = today();
  const days = [...Array(7)].map((_, i) => addDays(t, i - 6));
  const totals = days.map((d) => state.sessions.filter((s) => s.date === toKey(d)).reduce((a, s) => a + s.minutes, 0));
  const max = Math.max(60, ...totals);
  $("bars").innerHTML = days.map((d, i) => `<div class="bar"><b>${totals[i] ? totals[i] + "m" : ""}</b><div class="track"><span style="height:${(totals[i] / max) * 100}%"></span></div><small>${DAY_SHORT[d.getDay()]}</small></div>`).join("");
  $("week-total").textContent = `${(totals.reduce((a, b) => a + b, 0) / 60).toFixed(1)} hours`;

  const start = addDays(t, -6);
  $("course-progress").innerHTML = state.courses.length
    ? state.courses.map((c) => {
        const mins = state.sessions.filter((s) => s.course === c.id && fromKey(s.date) >= start).reduce((a, s) => a + s.minutes, 0);
        const goal = Number(c.goal || 0) * 60;
        const ct = state.tasks.filter((x) => x.course === c.id);
        const done = ct.filter((x) => x.done).length;
        const pctTime = goal ? Math.min(100, (mins / goal) * 100) : 0;
        return `<div class="course-row"><div class="top"><strong style="color:${c.color}">${escapeHtml(c.name)}</strong><span class="muted">${(mins / 60).toFixed(1)}h / ${c.goal}h goal · ${done}/${ct.length} tasks done</span></div><div class="progress"><span style="width:${pctTime}%;background:${c.color}"></span></div></div>`;
      }).join("")
    : `<p class="muted">Add courses to track progress.</p>`;
}

/* ---------- Courses ---------- */

function renderCourses() {
  $("course-grid").innerHTML = state.courses.length
    ? state.courses.map((c) => {
        const open = state.tasks.filter((x) => x.course === c.id && !x.done).length;
        return `<div class="course-card" style="border-top-color:${c.color}"><h3>${escapeHtml(c.name)}</h3><p>${DAY_NAMES[c.day]} · ${c.start}–${c.end}</p><p>${escapeHtml(c.room || "No room set")}</p><p>${open} open task${open === 1 ? "" : "s"} · ${c.goal}h weekly goal</p><button class="remove" data-remove="${c.id}">Remove course</button></div>`;
      }).join("")
    : `<p class="muted">No courses yet.</p>`;
}

$("course-grid").addEventListener("click", (e) => {
  const b = e.target.closest("[data-remove]");
  if (!b) return;
  const id = b.dataset.remove;
  const name = courseName(id);
  if (!window.confirm(`Remove ${name}? Its tasks will move to General.`)) return;
  state.courses = state.courses.filter((c) => c.id !== id);
  state.tasks.forEach((t) => { if (t.course === id) t.course = ""; });
  save();
  toast(`${name} removed`);
  render();
});

const courseDialog = $("course-dialog");
$("btn-add-course").addEventListener("click", () => { $("course-form").reset(); $("course-error").textContent = ""; courseDialog.showModal(); });
$("course-cancel").addEventListener("click", () => courseDialog.close());
$("course-form").addEventListener("submit", (e) => {
  const f = $("course-form");
  const name = f.name.value.trim();
  if (!name) { e.preventDefault(); $("course-error").textContent = "Please enter a course name."; return; }
  if (f.end.value <= f.start.value) { e.preventDefault(); $("course-error").textContent = "End time must be after start time."; return; }
  state.courses.push({ id: uid(), name, day: Number(f.day.value), start: f.start.value, end: f.end.value, room: f.room.value.trim(), goal: Number(f.goal.value) || 0, color: COLORS[state.courses.length % COLORS.length] });
  save();
  toast("Course added");
  render();
});

/* ---------- Reset ---------- */

$("btn-reset").addEventListener("click", () => {
  if (!window.confirm("Restore the sample data? Your changes will be replaced.")) return;
  state = sampleState();
  save();
  toast("Sample data restored");
  render();
});

/* ---------- Start ---------- */

go("dashboard");

/* ══════════════════════════════════════════════════════════════
   App layer — DOM, navigation and the game loop.
   ══════════════════════════════════════════════════════════════ */

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

const State = {
  categoryId: null,
  difficulty: "easy",
  count: 5,
  timeLimit: 20,         // editable seconds-per-question, defaults to the selected difficulty's
  timerEnabled: true,    // off = untimed: no countdown, no auto-timeout
  quiz: null,
  timer: null,
  deadline: 0,
  locked: true,
  lastResult: null,
  reviewFilter: "all",
  lbMetric: "xp",
  attemptId: null       // set while a quiz is running through the sync backend
};

/* ══ Account sync ═════════════════════════════════════════════
   An account is required to play: nothing past the sign-in gate
   renders until the server confirms a session. Once signed in, the
   authenticated player's progress is synced into Store.data.players
   as a normal player entry (id "acct:<userId>") so every existing
   render function keeps working unchanged — there is always exactly
   one player, the signed-in account. ════════════════════════════ */
const Auth = { user: null };

function mergeAccountPlayer(player) {
  Store.data.players = [player];
  Store.data.activeId = player.id;
  Store.save();
}

function clearAccountPlayer() {
  Store.data.players = [];
  Store.data.activeId = null;
  Store.save();
}

/* The app is browsable without an account; actually playing requires one.
   A single blank "guest" player backs the read-only chrome/home stats for
   signed-out visitors without touching any stored data. */
const GUEST_PLAYER = Store.blankPlayer("Guest", "🎓");
function currentPlayer() { return Store.player() || GUEST_PLAYER; }

/* Opens the sign-in overlay over the (already-rendered) app. */
function openGate() {
  paintGateForm("login");
  showGate();
}

/* Gate a play action behind sign-in. Returns true if allowed to proceed. */
function requireLogin() {
  if (Auth.user) return true;
  openGate();
  return false;
}

function gateSubmit(mode) {
  return async () => {
    const username = ($("#authUser").value || "").trim();
    const password = $("#authPass").value || "";
    const err = $("#authError");
    err.style.display = "none";
    try {
      const data = mode === "login" ? await Api.login(username, password) : await Api.signup(username, password);
      Auth.user = data.user;
      mergeAccountPlayer(data.player);
      hideGate();
      startApp();
    } catch (e) {
      err.textContent = e.message;
      err.style.display = "block";
    }
  };
}

function paintGateForm(mode) {
  $("#gateBody").innerHTML = `
    <p style="color:var(--ink-2);margin-bottom:18px">Create a free account to play. Your XP, badges
      and history save on the server and sync to any device you sign in from.</p>
    <div class="review-filter" id="authTabs">
      <button class="chip ${mode === "login" ? "is-on" : ""}" data-tab="login">Sign in</button>
      <button class="chip ${mode === "signup" ? "is-on" : ""}" data-tab="signup">Create account</button>
    </div>
    <label class="field"><span>Username</span>
      <input id="authUser" maxlength="20" autocomplete="username" placeholder="3-20 letters, numbers, _">
    </label>
    <label class="field"><span>Password</span>
      <span class="pw-field">
        <input id="authPass" type="password" autocomplete="${mode === "login" ? "current-password" : "new-password"}" placeholder="${mode === "login" ? "Your password" : "At least 8 characters"}">
        <button type="button" class="pw-toggle" id="authPwToggle" aria-label="Show password" aria-pressed="false">Show</button>
      </span>
    </label>
    <p id="authError" style="display:none;color:var(--coral);font-size:13.5px;margin:-4px 0 14px"></p>
    <button class="btn btn-primary" id="authSubmit" style="width:100%">${mode === "login" ? "Sign in" : "Create account"}</button>
    <button class="link-btn" type="button" id="forgotLink" style="display:block;margin:14px auto 0">Forgot password?</button>`;

  $$("#authTabs .chip").forEach(c => c.addEventListener("click", () => paintGateForm(c.dataset.tab)));
  const submit = gateSubmit(mode);
  $("#authSubmit").addEventListener("click", submit);
  $("#authPass").addEventListener("keydown", e => { if (e.key === "Enter") submit(); });
  wirePwToggle("#authPass", "#authPwToggle");
  $("#forgotLink").addEventListener("click", paintForgotForm);
  $("#authUser").focus({ preventScroll: true });
}

/* Reusable show/hide for a password field. mousedown preventDefault keeps
   focus in the field while toggling; aria-pressed/label keep it accessible. */
function wirePwToggle(passSel, toggleSel) {
  const pass = $(passSel);
  const pwToggle = $(toggleSel);
  if (!pass || !pwToggle) return;
  pwToggle.addEventListener("mousedown", e => e.preventDefault());
  pwToggle.addEventListener("click", () => {
    const show = pass.type === "password";
    pass.type = show ? "text" : "password";
    pwToggle.textContent = show ? "Hide" : "Show";
    pwToggle.setAttribute("aria-pressed", String(show));
    pwToggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
    pass.focus({ preventScroll: true });
  });
}

/* ── Forgot password: request a reset link by email ────────────── */
function paintForgotForm() {
  $("#gateBody").innerHTML = `
    <p style="color:var(--ink-2);margin-bottom:18px">Enter your username or recovery email. If
      there's a recovery email on the account, we'll send a link to reset your password.</p>
    <label class="field"><span>Username or email</span>
      <input id="forgotAccount" autocomplete="username" placeholder="Your username or email">
    </label>
    <p id="forgotMsg" style="display:none;font-size:13.5px;margin:-4px 0 14px"></p>
    <button class="btn btn-primary" id="forgotSubmit" style="width:100%">Send reset link</button>
    <button class="link-btn" type="button" id="backToLogin" style="display:block;margin:14px auto 0">Back to sign in</button>`;

  const msg = $("#forgotMsg");
  const doForgot = async () => {
    msg.style.display = "none";
    try {
      const r = await Api.forgotPassword(($("#forgotAccount").value || "").trim());
      msg.style.color = r.configured === false ? "var(--coral)" : "var(--ink-2)";
      msg.textContent = r.message;
      msg.style.display = "block";
    } catch (e) {
      msg.style.color = "var(--coral)";
      msg.textContent = e.message;
      msg.style.display = "block";
    }
  };
  $("#forgotSubmit").addEventListener("click", doForgot);
  $("#forgotAccount").addEventListener("keydown", e => { if (e.key === "Enter") doForgot(); });
  $("#backToLogin").addEventListener("click", () => paintGateForm("login"));
  $("#forgotAccount").focus({ preventScroll: true });
}

/* ── Reset password: reached from the emailed link (?reset=TOKEN) ─ */
function paintResetForm(token) {
  $("#gateBody").innerHTML = `
    <p style="color:var(--ink-2);margin-bottom:18px">Choose a new password for your account.</p>
    <label class="field"><span>New password</span>
      <span class="pw-field">
        <input id="resetPass" type="password" autocomplete="new-password" placeholder="At least 8 characters">
        <button type="button" class="pw-toggle" id="resetPwToggle" aria-label="Show password" aria-pressed="false">Show</button>
      </span>
    </label>
    <p id="resetMsg" style="display:none;font-size:13.5px;margin:-4px 0 14px"></p>
    <button class="btn btn-primary" id="resetSubmit" style="width:100%">Update password</button>`;

  wirePwToggle("#resetPass", "#resetPwToggle");
  const msg = $("#resetMsg");
  const doReset = async () => {
    msg.style.display = "none";
    try {
      await Api.resetPassword(token, $("#resetPass").value || "");
      // Drop the token from the URL so a refresh doesn't reopen this form.
      history.replaceState(null, "", location.pathname);
      paintGateForm("login");
      toast("✅", "Password updated", "Sign in with your new password.");
    } catch (e) {
      msg.style.color = "var(--coral)";
      msg.textContent = e.message;
      msg.style.display = "block";
    }
  };
  $("#resetSubmit").addEventListener("click", doReset);
  $("#resetPass").addEventListener("keydown", e => { if (e.key === "Enter") doReset(); });
  $("#resetPass").focus({ preventScroll: true });
}

/* `inert` keeps keyboard/AT focus from reaching anything behind the
   overlay, not just hiding it visually. */
function showGate() {
  $("#gate").hidden = false;
  $("#topbar").inert = true;
  $("#main").inert = true;
  $(".tabbar").inert = true;
}
function hideGate() {
  $("#gate").hidden = true;
  $("#topbar").inert = false;
  $("#main").inert = false;
  $(".tabbar").inert = false;
}

async function initAuth() {
  try {
    const { user, player } = await Api.me();
    if (user) {
      Auth.user = user;
      mergeAccountPlayer(player);
      startApp();
      return;
    }
  } catch (e) { /* no session, or backend not running */ }
  // No account (or backend down): browse as a guest; playing prompts sign-in.
  enterGuest();
}

function signOut() {
  Api.logout().catch(() => {});
  State.quiz = null;
  State.attemptId = null;
  enterGuest(); // back to browsing as a guest, not a locked-out gate
}

/* ══ Boot ═════════════════════════════════════════════════════ */
function boot() {
  Store.load();
  applyTheme(Store.theme() || currentTheme() || osTheme());

  renderCategories();
  wireEvents();
  watchOutsideTheme();
  startBoard(); // the hero board animates for everyone, signed in or not

  // A reset link from email (…/?reset=TOKEN) opens the set-new-password form
  // over the browsable app, so it can be dismissed back to browsing.
  const resetToken = new URLSearchParams(location.search).get("reset");
  if (resetToken) { enterGuest(); paintResetForm(resetToken); showGate(); return; }

  initAuth();
}

/* Renders the browsable shell for whoever's here — signed-in account or
   guest. Safe to call repeatedly (after sign-in or sign-out). */
function renderShell() {
  renderDaily();
  renderPlayerChrome();
  renderHome();
  renderRecoveryBanner(); // shows only for a signed-in account with no email
}

/* Runs once a session is confirmed and the account's player is loaded. */
function startApp() {
  renderShell();
  navigate("home");

  if (!Store.canPersist) {
    setTimeout(() => toast("💾", "Progress stays in this tab",
      "This browser is blocking saved data, so your session's local cache resets when you close it."), 900);
  }
}

/* Signed-out browsing: the whole app is explorable; playing prompts sign-in. */
function enterGuest() {
  Auth.user = null;
  clearAccountPlayer();
  hideGate();
  renderShell();
  navigate("home");
}

/* ══ Recovery-email banner ════════════════════════════════════════
   Nudges a signed-in account with no recovery email to add one, so a
   forgotten password can be reset. Dismissible for the session. ═══ */
function renderRecoveryBanner() {
  const home = $("#screen-home");
  let banner = $("#recoveryBanner");
  let dismissed = false;
  try { dismissed = sessionStorage.getItem("ss_recovery_dismissed") === "1"; } catch (e) {}

  const needed = Auth.user && !Auth.user.email && !dismissed;
  if (!needed) { if (banner) banner.remove(); return; }
  if (banner) return; // already showing

  banner = document.createElement("div");
  banner.id = "recoveryBanner";
  banner.className = "recovery-banner";
  banner.innerHTML = `
    <div class="rb-main">
      <span class="rb-icon" aria-hidden="true">🔒</span>
      <div class="rb-copy">
        <strong>Add a recovery email</strong>
        <span>So you can get back in if you ever forget your password.</span>
      </div>
      <button class="rb-dismiss" id="rbDismiss" type="button" aria-label="Dismiss">✕</button>
    </div>
    <form class="rb-form" id="rbForm">
      <input id="rbEmail" type="email" autocomplete="email" placeholder="you@example.com" aria-label="Recovery email">
      <button class="btn btn-gold btn-sm" type="submit">Save</button>
    </form>
    <p class="rb-msg" id="rbMsg" hidden></p>`;
  home.insertBefore(banner, home.firstElementChild);

  $("#rbDismiss").addEventListener("click", () => {
    try { sessionStorage.setItem("ss_recovery_dismissed", "1"); } catch (e) {}
    banner.remove();
  });
  $("#rbForm").addEventListener("submit", async e => {
    e.preventDefault();
    const m = $("#rbMsg");
    m.hidden = true;
    try {
      const r = await Api.setEmail(($("#rbEmail").value || "").trim());
      Auth.user.email = r.user.email;
      banner.remove();
      toast("📧", "Recovery email added", r.mailConfigured
        ? "You can now reset your password if you forget it."
        : "Saved. Reset emails will work once the server has an email provider set up.");
    } catch (err) {
      m.textContent = err.message;
      m.style.color = "var(--coral)";
      m.hidden = false;
    }
  });
}

/* ══ Theme ════════════════════════════════════════════════════ */
function currentTheme() { return document.documentElement.dataset.theme || null; }
function osTheme() { return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; }

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === "dark";
  $("#themeToggle").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
}

/* The page may be embedded somewhere with its own theme control, which
   also writes data-theme. Follow it rather than fighting it. */
function watchOutsideTheme() {
  new MutationObserver(() => {
    const theme = currentTheme();
    if (theme && theme !== Store.theme()) {
      Store.setTheme(theme);
      applyTheme(theme);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

/* ══ Navigation ═══════════════════════════════════════════════ */
function navigate(name) {
  const id = "screen-" + name;
  $$(".screen").forEach(s => s.classList.toggle("is-active", s.id === id));
  $$(".tab").forEach(t => t.classList.toggle("is-on", t.dataset.nav === name));
  document.body.classList.toggle("in-quiz", name === "quiz");

  if (name === "profile") renderProfile();
  if (name === "board") renderLeaderboard();
  if (name === "home") { renderHome(); renderDaily(); }

  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}

/* ══ Split-flap board (hero) ══════════════════════════════════ */
const BOARD_COLS = 12;
const BOARD_LINES = [
  ["GEOGRAPHY   ", "NOW BOARDING"],
  ["MATHEMATICS ", "12 SEC LEFT "],
  ["SCIENCE     ", "STREAK  x14 "],
  ["HISTORY     ", "LEVEL 6 XP+ "],
  ["FILM AND TV ", "ON THE CLOCK"],
  ["DAILY  x2 XP", "10 QUESTIONS"]
];

function boardCells(row) {
  const el = $(`.board-row[data-row="${row}"]`);
  if (el.children.length !== BOARD_COLS) {
    el.innerHTML = "";
    for (let i = 0; i < BOARD_COLS; i++) {
      const c = document.createElement("span");
      c.className = "board-cell";
      el.appendChild(c);
    }
  }
  return Array.from(el.children);
}

function flipRow(row, text, gold) {
  const cells = boardCells(row);
  const chars = text.padEnd(BOARD_COLS, " ").slice(0, BOARD_COLS).split("");
  cells.forEach((cell, i) => {
    const ch = chars[i];
    if (cell.textContent === ch) return;
    setTimeout(() => {
      cell.classList.remove("is-flip");
      void cell.offsetWidth;
      cell.classList.add("is-flip");
      cell.classList.toggle("is-gold", !!gold);
      cell.classList.toggle("is-blank", ch === " ");
      setTimeout(() => { cell.textContent = ch; }, 90);
    }, i * 45);
  });
}

let boardTick = 0;
let boardStarted = false;
function startBoard() {
  if (boardStarted) return; // sign-out/in within one page load must not stack intervals
  boardStarted = true;
  flipRow(1, "SPLIT SECOND", true);
  const cycle = () => {
    const pair = BOARD_LINES[boardTick % BOARD_LINES.length];
    flipRow(2, pair[0]);
    setTimeout(() => flipRow(3, pair[1], true), 260);
    boardTick++;
  };
  cycle();
  setInterval(cycle, 4200);
}

/* ══ Flap digit groups (score strip) ══════════════════════════ */
function setFlap(el, value) {
  const pad = parseInt(el.dataset.pad || "3", 10);
  const str = String(Math.max(0, Math.round(value))).padStart(pad, "0").slice(-Math.max(pad, String(value).length));
  const chars = str.split("");

  while (el.children.length < chars.length) {
    const d = document.createElement("span");
    d.className = "digit";
    d.textContent = "0";
    el.appendChild(d);
  }
  while (el.children.length > chars.length) el.removeChild(el.lastChild);

  Array.from(el.children).forEach((d, i) => {
    if (d.textContent === chars[i]) return;
    d.classList.remove("is-flip");
    void d.offsetWidth;
    d.classList.add("is-flip");
    setTimeout(() => { d.textContent = chars[i]; }, 90);
  });
}

/* ══ Home ═════════════════════════════════════════════════════ */
function renderCategories() {
  const grid = $("#catGrid");
  grid.innerHTML = "";
  CATEGORIES.forEach(cat => {
    const bank = (BANKS[cat.id] || []).length;
    const deep = !!GENERATORS[cat.id];
    const btn = document.createElement("button");
    btn.className = "cat";
    btn.type = "button";
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", "false");
    btn.dataset.cat = cat.id;
    btn.style.setProperty("--cat-accent", cat.accent);
    btn.innerHTML = `
      <span class="cat-ico">${cat.icon}</span>
      <span class="cat-name">${cat.name}</span>
      <span class="cat-n">${deep ? bank + "+ questions" : bank + " questions"}</span>`;
    btn.addEventListener("click", () => selectCategory(cat.id));
    grid.appendChild(btn);
  });
}

function selectCategory(id) {
  State.categoryId = id;
  $$(".cat").forEach(c => {
    const on = c.dataset.cat === id;
    c.classList.toggle("is-on", on);
    c.setAttribute("aria-checked", on ? "true" : "false");
  });
  updateLaunch();
}

function updateLaunch() {
  const cat = CATEGORIES.find(c => c.id === State.categoryId);
  const d = DIFF[State.difficulty];
  const btn = $("#startBtn");
  if (!cat) {
    $("#launchSummary").textContent = "Choose a subject to begin.";
    btn.disabled = true;
    return;
  }
  btn.disabled = false;
  const timing = State.timerEnabled ? `${State.timeLimit}s each` : "untimed";
  $("#launchSummary").innerHTML =
    `<b>${cat.name}</b> · ${d.label} · ${State.count} questions · ${timing} · ${d.mult}× XP`;
}

const TIME_STEP = 5, TIME_MIN = 5, TIME_MAX = 120;

function setTimeLimit(value) {
  const n = Math.round(value);
  State.timeLimit = Math.min(TIME_MAX, Math.max(TIME_MIN, Number.isFinite(n) ? n : DIFF[State.difficulty].seconds));
  $("#timeInput").value = State.timeLimit;
  updateLaunch();
}

function setTimerEnabled(on) {
  State.timerEnabled = on;
  $$("#timerToggle .seg-btn").forEach(b => {
    const isOn = (b.dataset.timer === "on") === on;
    b.classList.toggle("is-on", isOn);
    b.setAttribute("aria-checked", isOn ? "true" : "false");
  });
  $("#timeStepperWrap").hidden = !on;
  updateLaunch();
}

function renderHome() {
  const p = currentPlayer();
  $("#statQuizzes").textContent = p.quizzes;
  $("#statAccuracy").textContent = p.answered ? Math.round(p.correct / p.answered * 100) + "%" : "—";
  $("#statBest").textContent = p.bestStreak;
}

/* ══ Daily challenge ══════════════════════════════════════════ */
function renderDaily() {
  const p = currentPlayer();
  const key = todayKey();
  const daily = buildDaily(key);
  const done = p.daily.lastDate === key;
  const card = $("#dailyCard");

  card.classList.toggle("is-done", done);
  $("#dailyDate").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long", day: "numeric", month: "long"
  });
  $("#dailyHead").textContent = done ? "Today's challenge is done" : "Today's challenge";
  $("#dailyDesc").textContent = done
    ? "Come back after midnight for a fresh set. You can still replay it as practice."
    : `${daily.questions.length} questions across four subjects, mixed difficulty. Double XP, one scored attempt.`;
  $("#dailyTags").innerHTML = daily.categories
    .map(c => `<span class="daily-tag">${c.icon} ${c.name}</span>`).join("");
  $("#dailyStreakN").textContent = p.daily.streak || 0;
  $("#dailyBtn").textContent = done ? "Replay as practice" : "Start daily";
}

async function startDaily() {
  if (!requireLogin()) return;
  State.attemptId = null;

  let data;
  try { data = await Api.startQuiz({ daily: true }); }
  catch (e) { toast("🚫", "Could not start", e.message); return; }

  State.attemptId = data.attemptId;
  launchQuiz(new Quiz({
    categoryId: "daily", categoryName: "Daily challenge", icon: "📅",
    difficulty: "mixed", daily: data.daily, questions: data.questions
  }));
}

/* ══ Starting a quiz ══════════════════════════════════════════ */
async function startBuiltQuiz() {
  const cat = CATEGORIES.find(c => c.id === State.categoryId);
  if (!cat) return;
  if (!requireLogin()) return;

  State.attemptId = null;

  let data;
  try {
    data = await Api.startQuiz({
      categoryId: cat.id, difficulty: State.difficulty, count: State.count,
      timeLimit: State.timeLimit, untimed: !State.timerEnabled
    });
  } catch (e) { toast("🚫", "Could not start", e.message); return; }

  State.attemptId = data.attemptId;
  launchQuiz(new Quiz({
    categoryId: data.categoryId, categoryName: data.categoryName, icon: data.icon,
    difficulty: data.difficulty, daily: false, questions: data.questions,
    timeLimit: data.timeLimit, untimed: data.untimed
  }));
}

/* ══ Scan a photo into a quiz ═════════════════════════════════ */
const ScanState = { file: null };

function pickScanPhoto() { $("#scanInput").click(); }

function onScanFileChosen(file) {
  ScanState.file = file || null;
  setScanError("");
  const preview = $("#scanPreview");
  const go = $("#scanGoBtn");
  if (!file) { preview.hidden = true; go.hidden = true; return; }

  const url = URL.createObjectURL(file);
  const img = $("#scanThumb");
  img.onload = () => URL.revokeObjectURL(url);
  img.src = url;
  $("#scanFileName").textContent = file.name || "Photo selected";
  preview.hidden = false;
  go.hidden = false;
}

function setScanStatus(text) {
  const el = $("#scanStatus");
  el.textContent = text;
  el.hidden = !text;
}
function setScanError(text) {
  const el = $("#scanError");
  el.textContent = text;
  el.hidden = !text;
}

async function startScanQuiz() {
  const file = ScanState.file;
  if (!file) return;
  if (!requireLogin()) return;

  State.attemptId = null;
  setScanError("");
  setScanStatus("Reading your photo — this can take a few seconds…");
  $("#scanGoBtn").disabled = true;
  $("#scanChooseBtn").disabled = true;

  let data;
  try {
    data = await Api.scan(file, 10, { untimed: !State.timerEnabled, timeLimit: State.timeLimit });
  } catch (e) {
    setScanStatus("");
    setScanError(e.message);
    $("#scanGoBtn").disabled = false;
    $("#scanChooseBtn").disabled = false;
    return;
  }

  setScanStatus("");
  $("#scanGoBtn").disabled = false;
  $("#scanChooseBtn").disabled = false;

  State.attemptId = data.attemptId;
  toast("📷", "Photo read", `Found ${data.questions.length} question${data.questions.length === 1 ? "" : "s"} in your photo.`);
  launchQuiz(new Quiz({
    categoryId: data.categoryId, categoryName: data.categoryName, icon: data.icon,
    difficulty: data.difficulty, daily: false, questions: data.questions,
    timeLimit: data.timeLimit, untimed: data.untimed
  }));
}

function launchQuiz(quiz) {
  State.quiz = quiz;
  CheatWatch.start();
  navigate("quiz");

  $("#qhCat").textContent = quiz.categoryName;
  $("#qhDiff").textContent = quiz.difficulty === "mixed" ? "Mixed" : DIFF[quiz.difficulty].label;
  $("#qhTotal").textContent = quiz.questions.length;

  setFlap($("#flapScore"), 0);
  setFlap($("#flapStreak"), 0);
  setFlap($("#flapCorrect"), 0);
  $("#streakFlame").classList.remove("is-lit");

  renderQuestion();
}

/* ══ The game loop ════════════════════════════════════════════ */
function renderQuestion() {
  const quiz = State.quiz;
  const qq = quiz.current();
  const card = $("#qcard");

  State.locked = false;
  $("#nextBtn").hidden = true;
  $("#feedback").className = "feedback";
  $("#feedback").innerHTML = "";

  $("#qhIndex").textContent = quiz.index + 1;
  $("#progressFill").style.width = (quiz.index / quiz.questions.length * 100) + "%";
  $("#qTag").textContent = `Question ${quiz.index + 1} · ${DIFF[qq.difficulty].label}`;
  $("#qText").textContent = qq.text;

  const wrap = $("#answers");
  wrap.innerHTML = "";
  qq.options.forEach((opt, i) => {
    const b = document.createElement("button");
    b.className = "ans";
    b.type = "button";
    b.dataset.i = i;
    b.innerHTML = `
      <span class="ans-key">${"ABCD"[i]}</span>
      <span class="ans-text"></span>
      <span class="ans-mark"></span>`;
    b.querySelector(".ans-text").textContent = opt;
    b.addEventListener("click", () => submitAnswer(i));
    wrap.appendChild(b);
  });

  card.classList.remove("is-entering", "is-shake");
  void card.offsetWidth;
  card.classList.add("is-entering");

  startTimer(quiz.seconds(), quiz.untimed);
}

function startTimer(seconds, untimed) {
  stopTimer();
  const arc = $("#timerArc");
  const num = $("#timerNum");
  const C = 119.38;

  /* `seconds` here is still the real (generous) backstop even when
     untimed — State.deadline needs a real value for elapsed-time math
     in submitAnswer, it's just never shown or raced against. */
  State.deadline = Date.now() + seconds * 1000;

  arc.classList.toggle("is-untimed", !!untimed);
  arc.style.transition = "none";
  arc.style.strokeDashoffset = "0";
  arc.classList.remove("is-warn", "is-crit");
  num.classList.remove("is-crit");
  num.textContent = untimed ? "∞" : seconds;
  void arc.offsetWidth;
  arc.style.transition = "";

  if (untimed) return; // no visible countdown, no auto-submit on expiry

  const tick = () => {
    const left = Math.max(0, State.deadline - Date.now());
    const secs = Math.ceil(left / 1000);
    num.textContent = secs;
    arc.style.strokeDashoffset = C * (1 - left / (seconds * 1000));

    const ratio = left / (seconds * 1000);
    arc.classList.toggle("is-warn", ratio <= 0.5 && ratio > 0.25);
    arc.classList.toggle("is-crit", ratio <= 0.25);
    num.classList.toggle("is-crit", ratio <= 0.25);

    if (left <= 0) { stopTimer(); submitAnswer(-1); }
  };

  tick();
  State.timer = setInterval(tick, 250);
}

function stopTimer() {
  if (State.timer) { clearInterval(State.timer); State.timer = null; }
}

function submitAnswer(chosen) {
  if (State.locked) return;
  State.locked = true;
  stopTimer();

  const quiz = State.quiz;
  const msLeft = Math.max(0, State.deadline - Date.now());
  const res = quiz.answer(chosen, msLeft);

  /* reveal */
  const buttons = $$("#answers .ans");
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === res.answerIndex) {
      b.classList.add("is-right");
      b.querySelector(".ans-mark").innerHTML =
        `<svg viewBox="0 0 24 24"><path d="M4 12.6 9.2 18 20 6.6"/></svg>`;
    } else if (i === chosen) {
      b.classList.add("is-wrong");
      b.querySelector(".ans-mark").innerHTML =
        `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
    } else {
      b.classList.add("is-faded");
    }
  });

  if (!res.isRight) {
    const card = $("#qcard");
    card.classList.remove("is-shake");
    void card.offsetWidth;
    card.classList.add("is-shake");
  }

  /* score strip */
  setFlap($("#flapScore"), quiz.score);
  setFlap($("#flapStreak"), quiz.streak);
  setFlap($("#flapCorrect"), quiz.correct);
  $("#streakFlame").classList.toggle("is-lit", quiz.streak >= 3);

  if (res.isRight) pingXp(res.xpGain);

  /* feedback */
  const fb = $("#feedback");
  const bits = [];
  if (res.isRight) {
    bits.push(`<span class="fb-badge">Correct</span>`);
    const extras = [];
    if (res.speedBonus > 0) extras.push(`${res.speedBonus} for speed`);
    if (res.streakBonus > 0) extras.push(`${res.streakBonus} for the streak`);
    bits.push(`<span>${res.fact
      ? escapeHtml(res.fact)
      : `+${res.points} points${extras.length ? ", including " + extras.join(" and ") : ""}.`}</span>`);
    bits.push(`<span class="fb-xp">+${res.xpGain} XP</span>`);
    fb.className = "feedback is-shown ok";
  } else {
    const correctText = quiz.current().options[res.answerIndex];
    bits.push(`<span class="fb-badge">${res.timedOut ? "Time" : "Missed"}</span>`);
    bits.push(`<span>The answer is <b>${escapeHtml(correctText)}</b>.${res.fact ? " " + escapeHtml(res.fact) : ""}</span>`);
    fb.className = "feedback is-shown " + (res.timedOut ? "out" : "no");
  }
  fb.innerHTML = bits.join("");

  const next = $("#nextBtn");
  next.hidden = false;
  next.textContent = quiz.isLast() ? "See results" : "Next question";
  next.focus({ preventScroll: true });
}

function nextQuestion() {
  const quiz = State.quiz;
  if (quiz.advance()) renderQuestion();
  else finishQuiz();
}

function pingXp(amount) {
  const anchor = $("#flapScore").getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "ping";
  el.textContent = "+" + amount + " XP";
  el.style.left = (anchor.left + anchor.width / 2) + "px";
  el.style.top = (anchor.top - 6) + "px";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

/* ══ Finishing ════════════════════════════════════════════════ */
async function finishQuiz() {
  stopTimer();
  CheatWatch.stop();
  const summary = State.quiz.summary();
  State.lastResult = summary;

  const attemptId = State.attemptId;
  State.attemptId = null;

  let result;
  try {
    result = await Api.submitQuiz({
      attemptId,
      answers: State.quiz.log.map(l => ({ chosen: l.chosen, elapsedMs: l.ms })),
      flags: CheatWatch.flags()
    });
  } catch (e) {
    toast("🚫", "Sync failed", e.message);
    renderPlayerChrome();
    renderResults(summary, []);
    navigate("results");
    return;
  }

  State.lastResult = result.summary;
  mergeAccountPlayer(result.player);
  renderPlayerChrome();
  renderResults(result.summary, result.unlocked);
  navigate("results");

  if (result.leveledUp) setTimeout(() => showLevelUp(result.level), 700);
  (result.unlocked || []).forEach((a, i) => {
    setTimeout(() => toast(a.icon, a.name, a.desc), 1400 + i * 700);
  });
  if (!result.verified) {
    setTimeout(() => toast("⚠️", "Run flagged",
      (result.reasons && result.reasons[0]) || "This run looked automated and is marked unverified."), 2200);
  }
}

function renderResults(s, unlocked) {
  const v = verdictFor(s.pct, s.total);

  $("#resEyebrow").textContent = s.daily ? "Daily challenge complete" : `${s.categoryName} · ${s.difficulty === "mixed" ? "Mixed" : DIFF[s.difficulty].label}`;
  $("#resPct").textContent = s.pct + "%";
  $("#resFrac").textContent = `${s.correct} of ${s.total}`;
  $("#resVerdict").textContent = v.title;
  $("#resNote").textContent = v.note;
  $("#resScore").textContent = s.score.toLocaleString();
  $("#resXP").textContent = "+" + s.xp;
  $("#resStreak").textContent = s.bestStreak;
  $("#resTime").textContent = s.avgTime.toFixed(1) + "s";

  const arc = $("#resArc");
  arc.style.transition = "none";
  arc.style.strokeDashoffset = "326.73";
  void arc.offsetWidth;
  arc.style.transition = "";
  setTimeout(() => { arc.style.strokeDashoffset = 326.73 * (1 - s.pct / 100); }, 60);

  const un = $("#resUnlocks");
  if (unlocked && unlocked.length) {
    un.hidden = false;
    un.innerHTML = unlocked.map((a, i) => `
      <div class="unlock">
        <span class="unlock-ico" style="animation-delay:${i * 0.12}s">${a.icon}</span>
        <span><span class="unlock-name">${a.name}</span><br><span class="unlock-desc">${a.desc}</span></span>
      </div>`).join("");
  } else {
    un.hidden = true;
    un.innerHTML = "";
  }

  State.reviewFilter = "all";
  $$("#reviewFilter .chip").forEach(c => c.classList.toggle("is-on", c.dataset.filter === "all"));
  renderReview();
}

function renderReview() {
  const s = State.lastResult;
  const list = $("#reviewList");
  const f = State.reviewFilter;

  const rows = s.log.filter(l =>
    f === "all" || (f === "wrong" ? !l.isRight : l.isRight));

  if (!rows.length) {
    list.innerHTML = `<div class="empty"><b>Nothing here</b>${f === "wrong" ? "You did not miss a single one." : "No correct answers this round."}</div>`;
    return;
  }

  list.innerHTML = rows.map(l => {
    const n = s.log.indexOf(l) + 1;
    const cls = l.isRight ? "" : (l.timedOut ? "out" : "no");
    const yours = l.timedOut
      ? `<span class="rev-val skip">Ran out of time</span>`
      : `<span class="rev-val ${l.isRight ? "ok" : "no"}">${escapeHtml(l.chosenText)}</span>`;
    const answer = l.isRight ? "" :
      `<div class="rev-a"><span class="rev-lab">Answer</span><span class="rev-val ok">${escapeHtml(l.correct)}</span></div>`;
    return `
      <li class="rev ${cls}">
        <span class="rev-n">${String(n).padStart(2, "0")}</span>
        <div>
          <p class="rev-q">${escapeHtml(l.text)}</p>
          <div class="rev-a"><span class="rev-lab">You</span>${yours}</div>
          ${answer}
          ${l.fact ? `<p class="rev-fact">${escapeHtml(l.fact)}</p>` : ""}
        </div>
      </li>`;
  }).join("");
}

/* ══ Player chrome (top bar) ══════════════════════════════════ */
function renderPlayerChrome() {
  if (!Auth.user) {
    // Guest: the level pod becomes a sign-in prompt (clicking it opens the gate).
    $("#levelNum").textContent = "·";
    $("#levelTitle").textContent = "Guest";
    $("#xpFill").style.width = "0%";
    $("#xpText").textContent = "Sign in to save";
    $("#levelRing").style.setProperty("--p", "0%");
    $("#avatarGlyph").textContent = "🎓";
    return;
  }
  const p = Store.player();
  const li = Store.levelInfo(p.xp);

  $("#levelNum").textContent = li.level;
  $("#levelTitle").textContent = li.title;
  $("#xpFill").style.width = li.pct + "%";
  $("#xpText").textContent = `${li.into} / ${li.need} XP`;
  $("#levelRing").style.setProperty("--p", li.pct + "%");
  $("#avatarGlyph").textContent = p.glyph;
}

/* ══ Profile ══════════════════════════════════════════════════ */
function renderProfile() {
  const p = Store.player();
  const li = Store.levelInfo(p.xp);

  $("#profGlyph").textContent = p.glyph;
  $("#profName").textContent = p.name;
  $("#profTitle").textContent = `${li.title} · Level ${li.level}`;
  $("#profXpFill").style.width = li.pct + "%";
  $("#profXp").textContent = `${p.xp.toLocaleString()} XP total · ${li.need - li.into} to level ${li.level + 1}`;

  const acc = p.answered ? Math.round(p.correct / p.answered * 100) : 0;
  const favId = Object.keys(p.categoryPlays).sort((a, b) => p.categoryPlays[b] - p.categoryPlays[a])[0];
  const fav = CATEGORIES.find(c => c.id === favId);

  const stats = [
    ["Quizzes played", p.quizzes],
    ["Questions answered", p.answered.toLocaleString()],
    ["Accuracy", acc + "%"],
    ["Best streak", p.bestStreak],
    ["Perfect runs", p.perfectRuns],
    ["Daily streak", p.daily.streak || 0],
    ["Favourite subject", fav ? fav.icon + " " + fav.name : "—"]
  ];
  $("#profStats").innerHTML = stats.map(([l, n]) =>
    `<div class="pstat"><span class="pstat-n">${n}</span><span class="pstat-l">${l}</span></div>`).join("");

  /* badges */
  const earned = ACHIEVEMENTS.filter(a => p.achievements[a.id]).length;
  $("#achCount").textContent = earned;
  $("#achTotal").textContent = ACHIEVEMENTS.length;
  $("#achGrid").innerHTML = ACHIEVEMENTS.map(a => {
    const got = !!p.achievements[a.id];
    let bar = "";
    if (!got && a.progress) {
      const { cur, max } = a.progress(p);
      bar = `<div class="ach-bar"><i style="width:${Math.round(cur / max * 100)}%"></i></div>
             <span class="ach-desc">${cur} / ${max}</span>`;
    }
    return `
      <div class="ach ${got ? "earned" : "locked"}">
        <span class="ach-ico">${a.icon}</span>
        <span class="ach-name">${a.name}</span>
        <span class="ach-desc">${a.desc}</span>
        ${bar}
      </div>`;
  }).join("");

  /* history */
  const list = $("#histList");
  if (!p.history.length) {
    list.innerHTML = `<div class="empty"><b>No quizzes yet</b>Finish a round and it lands here with the score and XP.</div>`;
    return;
  }
  list.innerHTML = p.history.map(h => {
    const pct = Math.round(h.correct / h.total * 100);
    const tone = pct >= 80 ? "good" : pct >= 50 ? "mid" : "low";
    const label = h.daily ? "Daily" : (h.difficulty === "mixed" ? "Mixed" : DIFF[h.difficulty].label);
    return `
      <div class="hrow">
        <span class="hrow-ico">${h.icon}</span>
        <div class="hrow-main">
          <div class="hrow-cat">${escapeHtml(h.categoryName)}${h.verified === false ? ' <span title="Flagged: timing or tab/devtools activity looked automated" style="opacity:.8">⚠️ unverified</span>' : ""}</div>
          <div class="hrow-meta">${label} · ${h.correct}/${h.total} · ${timeAgo(h.ts)}</div>
        </div>
        <span class="hrow-xp">+${h.xp} XP</span>
        <span class="hrow-pct ${tone}">${pct}%</span>
      </div>`;
  }).join("");
}

/* ══ Leaderboard ══════════════════════════════════════════════ */
async function renderLeaderboard() {
  const metric = State.lbMetric;
  const key = metric === "streak" ? "bestStreak" : metric === "accuracy" ? "accuracy" : "xp";
  const unit = metric === "xp" ? "XP" : metric === "streak" ? "streak" : "accuracy";
  const list = $("#lbList");

  let rows = [];
  try {
    const data = await Api.leaderboard(metric);
    rows = (data.rows || []).map(r => ({ ...r, you: !!(Auth.user && r.name === Auth.user.username) }));
  } catch (e) {
    list.innerHTML = `<div class="empty"><b>Leaderboard unavailable</b>Couldn't reach the server — try again shortly.</div>`;
    return;
  }

  if (!rows.length) {
    list.innerHTML = `<div class="empty"><b>No scores yet</b>Be the first — finish a quiz and you'll show up here.</div>`;
    return;
  }

  list.innerHTML = rows.map((r, i) => {
    const val = key === "accuracy" ? r.accuracy + "%" : (r[key] || 0).toLocaleString();
    const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : String(i + 1);
    const flag = r.account && r.verifiedPct < 100 ? ' <span title="Some runs flagged as unverified">⚠️</span>' : "";
    return `
      <li class="lb ${r.you ? "is-you" : ""}" style="animation-delay:${Math.min(i, 12) * 0.035}s">
        <span class="lb-rank ${i < 3 ? "top" : ""}">${medal}</span>
        <span class="lb-av">${r.glyph}</span>
        <span>
          <span class="lb-name">${escapeHtml(r.name)}${r.you ? " — you" : ""}${flag}</span>
          <span class="lb-sub">${r.quizzes} quizzes · ${r.accuracy}% accuracy</span>
        </span>
        <span class="lb-val">${val}<small>${unit}</small></span>
      </li>`;
  }).join("");
}

/* ══ Modals ═══════════════════════════════════════════════════ */
function openModal(title, html) {
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML = html;
  $("#modal").hidden = false;
}
function closeModal() { $("#modal").hidden = true; }

function openAvatarPicker() {
  const p = Store.player();
  openModal("Your player card", `
    <label class="field"><span>Display name</span>
      <input id="editName" maxlength="20" value="${escapeAttr(p.name)}" autocomplete="off">
    </label>
    <label class="field"><span>Avatar</span></label>
    <div class="glyph-grid" id="glyphGrid">
      ${GLYPHS.map(g => `<button class="glyph ${g === p.glyph ? "is-on" : ""}" data-g="${g}">${g}</button>`).join("")}
    </div>
    <button class="btn btn-primary" id="saveProfile" style="width:100%;margin-top:18px">Save changes</button>`);

  let chosen = p.glyph;
  $$("#glyphGrid .glyph").forEach(b => b.addEventListener("click", () => {
    chosen = b.dataset.g;
    $$("#glyphGrid .glyph").forEach(x => x.classList.toggle("is-on", x === b));
  }));

  $("#saveProfile").addEventListener("click", () => {
    p.name = ($("#editName").value || "").trim() || p.name;
    p.glyph = chosen;
    Store.save();
    closeModal();
    renderPlayerChrome(); renderProfile();
    toast("✅", "Player card saved", p.name + " · " + p.glyph);
    Api.saveProfile(p.name, p.glyph).catch(() => {});
  });
}

function confirmQuit() {
  openModal("Quit this quiz?", `
    <p style="color:var(--ink-2);margin-bottom:18px">
      The round ends here and nothing is scored. Your XP and streak stay as they were.
    </p>
    <div style="display:flex;gap:10px">
      <button class="btn btn-ghost" id="stayBtn" style="flex:1">Keep playing</button>
      <button class="btn btn-primary" id="reallyQuit" style="flex:1">Quit quiz</button>
    </div>`);
  $("#stayBtn").addEventListener("click", closeModal);
  $("#reallyQuit").addEventListener("click", () => {
    stopTimer();
    CheatWatch.stop();
    State.quiz = null;
    State.attemptId = null;
    closeModal();
    navigate("home");
  });
}

/* ══ Toasts & level up ════════════════════════════════════════ */
function toast(icon, title, sub) {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<span class="toast-ico">${icon}</span>
    <span><span class="toast-title">${escapeHtml(title)}</span><br><span class="toast-sub">${escapeHtml(sub)}</span></span>`;
  $("#toastStack").appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function showLevelUp(level) {
  const li = Store.levelInfo(Store.player().xp);
  $("#luNum").textContent = level;
  $("#luTitle").textContent = li.title;
  $("#luSub").textContent = `Next level needs ${li.need} XP.`;
  const el = $("#levelup");
  el.hidden = false;
  setTimeout(() => { el.hidden = true; }, 2200);
}

/* ══ Events ═══════════════════════════════════════════════════ */
function wireEvents() {
  $$("[data-nav]").forEach(el => {
    el.addEventListener("click", e => {
      e.preventDefault();
      // Guests browse everything except their own profile — that prompts sign-in.
      if (el.dataset.nav === "profile" && !Auth.user) { openGate(); return; }
      if (State.quiz && el.dataset.nav !== "quiz" && $("#screen-quiz").classList.contains("is-active")) {
        confirmQuit();
        return;
      }
      navigate(el.dataset.nav);
    });
    if (el.tagName !== "BUTTON" && el.tagName !== "A") {
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (el.dataset.nav === "profile" && !Auth.user) { openGate(); return; }
          navigate(el.dataset.nav);
        }
      });
    }
  });

  $("#themeToggle").addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    Store.setTheme(next);
    applyTheme(next);
  });

  $$("#diffSeg .seg-btn").forEach(b => b.addEventListener("click", () => {
    State.difficulty = b.dataset.diff;
    $$("#diffSeg .seg-btn").forEach(x => {
      x.classList.toggle("is-on", x === b);
      x.setAttribute("aria-checked", x === b ? "true" : "false");
    });
    setTimeLimit(DIFF[State.difficulty].seconds); // reset to that difficulty's default; still editable after
  }));

  $$("#timerToggle .seg-btn").forEach(b => b.addEventListener("click", () => setTimerEnabled(b.dataset.timer === "on")));

  $("#timeMinus").addEventListener("click", () => setTimeLimit(State.timeLimit - TIME_STEP));
  $("#timePlus").addEventListener("click", () => setTimeLimit(State.timeLimit + TIME_STEP));
  $("#timeInput").addEventListener("change", () => setTimeLimit(parseInt($("#timeInput").value, 10)));

  $$("#countSeg .seg-btn").forEach(b => b.addEventListener("click", () => {
    State.count = parseInt(b.dataset.count, 10);
    $$("#countSeg .seg-btn").forEach(x => {
      x.classList.toggle("is-on", x === b);
      x.setAttribute("aria-checked", x === b ? "true" : "false");
    });
    updateLaunch();
  }));

  $("#startBtn").addEventListener("click", startBuiltQuiz);
  $("#dailyBtn").addEventListener("click", startDaily);
  $("#scanChooseBtn").addEventListener("click", pickScanPhoto);
  $("#scanInput").addEventListener("change", e => onScanFileChosen(e.target.files && e.target.files[0]));
  $("#scanGoBtn").addEventListener("click", startScanQuiz);
  $("#nextBtn").addEventListener("click", nextQuestion);
  $("#quitBtn").addEventListener("click", confirmQuit);

  $("#againBtn").addEventListener("click", () => {
    const s = State.lastResult;
    if (s && s.categoryId === "daily") startDaily();
    else if (s && s.categoryId === "scan") navigate("home"); // no stored photo to replay — pick a new one
    else if (s) { State.categoryId = s.categoryId; selectCategory(s.categoryId); startBuiltQuiz(); }
    else navigate("home");
  });
  $("#homeBtn").addEventListener("click", () => { State.quiz = null; navigate("home"); });

  $$("#reviewFilter .chip").forEach(c => c.addEventListener("click", () => {
    State.reviewFilter = c.dataset.filter;
    $$("#reviewFilter .chip").forEach(x => x.classList.toggle("is-on", x === c));
    renderReview();
  }));

  $$("#lbFilter .chip").forEach(c => c.addEventListener("click", () => {
    State.lbMetric = c.dataset.lb;
    $$("#lbFilter .chip").forEach(x => x.classList.toggle("is-on", x === c));
    renderLeaderboard();
  }));

  $("#signOutBtn").addEventListener("click", signOut);
  $("#profAvatar").addEventListener("click", openAvatarPicker);
  $("#clearHistBtn").addEventListener("click", () => {
    Store.clearHistory();
    renderProfile();
    toast("🧹", "History cleared", "Your XP, level and badges are untouched.");
  });

  $$("#modal [data-close]").forEach(el => el.addEventListener("click", closeModal));
  $("#gateClose").addEventListener("click", hideGate);
  $("#gateScrim").addEventListener("click", hideGate);

  document.addEventListener("keydown", e => {
    if (!$("#gate").hidden && e.key === "Escape") { hideGate(); return; }
    if (!$("#modal").hidden && e.key === "Escape") { closeModal(); return; }
    if (!$("#screen-quiz").classList.contains("is-active")) return;

    if (!State.locked) {
      const map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
      const i = map[e.key.toLowerCase()];
      if (i !== undefined && i < State.quiz.current().options.length) {
        e.preventDefault();
        submitAnswer(i);
      }
    } else if (e.key === "Enter" && !$("#nextBtn").hidden) {
      e.preventDefault();
      nextQuestion();
    }
  });
}

/* ══ Small helpers ════════════════════════════════════════════ */
function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function escapeAttr(s) { return escapeHtml(s); }

function timeAgo(ts) {
  const secs = Math.floor((Date.now() - ts) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return mins + (mins === 1 ? " min ago" : " mins ago");
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + (hrs === 1 ? " hour ago" : " hours ago");
  const days = Math.floor(hrs / 24);
  if (days < 7) return days + (days === 1 ? " day ago" : " days ago");
  return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

document.addEventListener("DOMContentLoaded", boot);

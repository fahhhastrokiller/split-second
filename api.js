/* ══════════════════════════════════════════════════════════════
   Thin client for the sync/anti-cheat backend (server/). Every call
   is same-origin; the session lives in an httpOnly cookie, never in
   page JS. No DOM in here.
   ══════════════════════════════════════════════════════════════ */

async function apiRequest(url, method, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "same-origin"
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
  return data;
}

/* Scan uploads use the raw image bytes as the body (not JSON), so
   this bypasses apiRequest's JSON wrapping but keeps the same
   same-origin/error-handling shape. */
async function apiRequestBinary(url, file) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": file.type || "image/jpeg" },
    body: file,
    credentials: "same-origin"
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
  return data;
}

const Api = {
  signup(username, password) { return apiRequest("/api/auth/signup", "POST", { username, password }); },
  login(username, password) { return apiRequest("/api/auth/login", "POST", { username, password }); },
  logout() { return apiRequest("/api/auth/logout", "POST", {}); },
  me() { return apiRequest("/api/auth/me", "GET"); },
  setEmail(email) { return apiRequest("/api/account/email", "PUT", { email }); },
  forgotPassword(account) { return apiRequest("/api/auth/forgot", "POST", { account }); },
  resetPassword(token, password) { return apiRequest("/api/auth/reset", "POST", { token, password }); },
  saveProfile(name, glyph) { return apiRequest("/api/profile", "PUT", { name, glyph }); },
  startQuiz(body) { return apiRequest("/api/quiz/start", "POST", body); },
  submitQuiz(body) { return apiRequest("/api/quiz/submit", "POST", body); },
  leaderboard(metric) { return apiRequest("/api/leaderboard?metric=" + encodeURIComponent(metric), "GET"); },
  scan(file, count, timing) {
    const params = new URLSearchParams({ count: String(count) });
    if (timing && timing.untimed) params.set("untimed", "true");
    else if (timing && timing.timeLimit) params.set("timeLimit", String(timing.timeLimit));
    return apiRequestBinary("/api/scan?" + params.toString(), file);
  }
};

/* ── Lightweight cheat signals, collected only while a quiz is live.
   Both are soft, client-reported signals a determined cheater could
   defeat — the server's own answer-key replay is what actually
   stops a fabricated score; these just flag a run as unverified. ── */
const CheatWatch = {
  active: false,
  tabSwitches: 0,
  devtoolsEvents: 0,
  baseGapW: 0,
  baseGapH: 0,

  start() {
    this.active = true;
    this.tabSwitches = 0;
    this.devtoolsEvents = 0;
    /* Some browser chrome (embedded panes, zoom, OS scaling, extensions'
       side panels) leaves a permanent gap between outer and inner size
       that has nothing to do with devtools. Baseline it at quiz start
       and only flag a gap that *grows* well beyond that during play. */
    this.baseGapW = window.outerWidth - window.innerWidth;
    this.baseGapH = window.outerHeight - window.innerHeight;
  },
  stop() { this.active = false; },
  flags() { return { tabSwitches: this.tabSwitches, devtoolsEvents: this.devtoolsEvents }; }
};

document.addEventListener("visibilitychange", () => {
  if (CheatWatch.active && document.hidden) CheatWatch.tabSwitches++;
});

/* A docked or undocked devtools panel opened mid-quiz grows the gap
   between outer and inner window size well past wherever it started;
   this is a heuristic, not a guarantee. */
setInterval(() => {
  if (!CheatWatch.active) return;
  const dw = (window.outerWidth - window.innerWidth) - CheatWatch.baseGapW;
  const dh = (window.outerHeight - window.innerHeight) - CheatWatch.baseGapH;
  if (dw > 180 || dh > 180) CheatWatch.devtoolsEvents++;
}, 1000);

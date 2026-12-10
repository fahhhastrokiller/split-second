/* ══════════════════════════════════════════════════════════════
   Persistence: players, XP, history, theme — a same-device cache of
   the signed-in account's data. The leaderboard itself is server-side
   (server/server.js, GET /api/leaderboard) since it spans every real
   account, not just this device's cache of one.
   ══════════════════════════════════════════════════════════════ */

const STORE_KEY = "splitsecond.v1";

const LEVEL_TITLES = [
  [1, "Rookie"], [2, "Apprentice"], [3, "Contender"], [4, "Quick Study"],
  [5, "Sharpshooter"], [6, "Specialist"], [7, "Strategist"], [8, "Virtuoso"],
  [9, "Prodigy"], [10, "Master"], [12, "Grandmaster"], [15, "Luminary"], [20, "Legend"]
];

const GLYPHS = ["🎓", "🦉", "🐙", "🦊", "🚀", "⚡", "🧠", "🎯", "🔭", "🧭", "🐝", "🦁", "🌵", "🎲", "🛰️", "🐋"];

const Store = {
  data: null,
  /* False when the browser refuses localStorage (private mode, or an
     embedded frame with storage blocked). The app still runs; progress
     just lives in memory until the tab closes, and we say so. */
  canPersist: true,

  /* ── lifecycle ──────────────────────────────────────────── */
  load() {
    let raw = null;
    try {
      localStorage.setItem(STORE_KEY + ".probe", "1");
      localStorage.removeItem(STORE_KEY + ".probe");
      raw = localStorage.getItem(STORE_KEY);
    } catch (e) {
      this.canPersist = false;
    }

    if (raw) {
      try { this.data = JSON.parse(raw); } catch (e) { this.data = null; }
    }
    /* No default guest player: every player here is a signed-in account,
       synced in once the server confirms a session. Until then, players
       stays empty and the app shows nothing but the sign-in gate. */
    if (!this.data || !Array.isArray(this.data.players)) {
      this.data = { theme: null, activeId: null, players: [] };
    }
    if (this.data.activeId && !this.data.players.some(p => p.id === this.data.activeId)) {
      this.data.activeId = this.data.players.length ? this.data.players[0].id : null;
    }
    return this.data;
  },

  save() {
    if (!this.canPersist) return;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(this.data));
    } catch (e) {
      this.canPersist = false;
    }
  },

  /* ── players ────────────────────────────────────────────── */
  blankPlayer(name, glyph) {
    return {
      id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name,
      glyph: glyph,
      createdAt: Date.now(),
      xp: 0,
      quizzes: 0,
      answered: 0,
      correct: 0,
      bestStreak: 0,
      perfectRuns: 0,
      fastAnswers: 0,
      comebacks: 0,
      categoryPlays: {},
      achievements: {},
      history: [],
      daily: { lastDate: null, streak: 0, bestPct: 0, plays: 0 }
    };
  },

  createPlayer(name, glyph) {
    const p = this.blankPlayer(name, glyph);
    this.data.players.push(p);
    this.save();
    return p;
  },

  deletePlayer(id) {
    if (this.data.players.length <= 1) return false;
    this.data.players = this.data.players.filter(p => p.id !== id);
    if (this.data.activeId === id) this.data.activeId = this.data.players[0].id;
    this.save();
    return true;
  },

  setActive(id) { this.data.activeId = id; this.save(); },

  player() { return this.data.players.find(p => p.id === this.data.activeId); },

  /* ── theme ──────────────────────────────────────────────── */
  /* null means "no saved preference" — the caller follows the OS. */
  theme() { return this.data.theme || null; },
  setTheme(t) { this.data.theme = t; this.save(); },

  /* ── levels ─────────────────────────────────────────────── */
  xpForLevel(level) {          // XP needed to advance FROM this level
    return 100 + (level - 1) * 60;
  },

  levelInfo(xp) {
    let level = 1, spent = 0;
    while (xp - spent >= this.xpForLevel(level) && level < 99) {
      spent += this.xpForLevel(level);
      level++;
    }
    const into = xp - spent;
    const need = this.xpForLevel(level);
    let title = LEVEL_TITLES[0][1];
    for (const [lv, t] of LEVEL_TITLES) if (level >= lv) title = t;
    return { level, into, need, title, pct: Math.min(100, Math.round(into / need * 100)) };
  },

  /* ── recording a finished quiz ──────────────────────────── */
  recordQuiz(result) {
    const p = this.player();
    p.xp += result.xp;
    p.quizzes += 1;
    p.answered += result.total;
    p.correct += result.correct;
    p.bestStreak = Math.max(p.bestStreak, result.bestStreak);
    p.fastAnswers += result.fastAnswers;
    if (result.correct === result.total && result.total >= 5) p.perfectRuns += 1;
    if (result.comeback) p.comebacks += 1;
    p.categoryPlays[result.categoryId] = (p.categoryPlays[result.categoryId] || 0) + 1;

    p.history.unshift({
      ts: Date.now(),
      categoryId: result.categoryId,
      categoryName: result.categoryName,
      icon: result.icon,
      difficulty: result.difficulty,
      total: result.total,
      correct: result.correct,
      score: result.score,
      xp: result.xp,
      bestStreak: result.bestStreak,
      avgTime: result.avgTime,
      daily: !!result.daily
    });
    if (p.history.length > 60) p.history.length = 60;

    if (result.daily) {
      const today = todayKey();
      const d = p.daily;
      d.streak = d.lastDate === yesterdayKey() ? d.streak + 1 : (d.lastDate === today ? d.streak : 1);
      d.lastDate = today;
      d.plays += 1;
      d.bestPct = Math.max(d.bestPct, Math.round(result.correct / result.total * 100));
    }

    this.save();
    return p;
  },

  clearHistory() {
    const p = this.player();
    p.history = [];
    this.save();
  }
};

/* ── date helpers ─────────────────────────────────────────── */
function todayKey(d) {
  const t = d || new Date();
  return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
}
function yesterdayKey() {
  const t = new Date();
  t.setDate(t.getDate() - 1);
  return todayKey(t);
}

/* Deterministic RNG so the daily challenge is the same all day. */
function seededRng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/* ══════════════════════════════════════════════════════════════
   Split Second — accounts, sync and anti-cheat backend.

   Serves the static site plus a JSON API under /api/*. The API is
   the sole authority over XP, score and history: the client never
   writes those fields directly, it only reports what happened
   during a quiz attempt the server itself issued, and the server
   re-scores that attempt from the answer key it kept.
   ══════════════════════════════════════════════════════════════ */

require("./loadEnv");

const path = require("path");
const crypto = require("crypto");
const express = require("express");
const cookieParser = require("cookie-parser");

const db = require("./db");
const auth = require("./auth");
const engine = require("./quizEngine");
const cheat = require("./cheat");
const ocr = require("./ocr");
const scanQuiz = require("./scanQuiz");
const visionScan = require("./visionScan");
const mailer = require("./mailer");

const ROOT = path.join(__dirname, "..");
const PORT = process.env.PORT || 8787;
const ATTEMPT_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours to finish a quiz once started

const app = express();
app.disable("x-powered-by");
// Behind a hosting proxy (Render/Railway/etc), trust it so req.ip is the real
// visitor's IP (per-user rate limiting) and secure cookies are recognised.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(express.json({ limit: "64kb" }));
app.use(cookieParser());
app.use(auth.readSession);

/* ── tiny rate limiter for auth endpoints ─────────────────────── */
const hits = new Map(); // ip -> [timestamps]
function rateLimit(max, windowMs) {
  return (req, res, next) => {
    const ip = req.ip;
    const now = Date.now();
    const list = (hits.get(ip) || []).filter(t => now - t < windowMs);
    if (list.length >= max) return res.status(429).json({ error: "Too many attempts. Try again shortly." });
    list.push(now);
    hits.set(ip, list);
    next();
  };
}

/* ── static site (explicit allow-list — never hand out /server) ── */
const PUBLIC_FILES = [
  "index.html", "styles.css", "fonts-inline.css",
  "data-banks.js", "data-generators.js", "quiz.js",
  "store.js", "achievements.js", "app.js", "api.js"
];
app.get("/", (req, res) => res.sendFile(path.join(ROOT, "index.html")));
PUBLIC_FILES.forEach(f => {
  app.get("/" + f, (req, res) => res.sendFile(path.join(ROOT, f)));
});

/* ── helpers ───────────────────────────────────────────────────── */
function publicUser(user) {
  return { id: user.id, username: user.username, email: user.email || null };
}

function sha256(s) { return crypto.createHash("sha256").update(String(s)).digest("hex"); }

function getOrCreatePlayer(state, userId, username) {
  if (!state.players[userId]) {
    state.players[userId] = engine.blankPlayer("acct:" + userId, username, "🎓");
  }
  return state.players[userId];
}

function sweepAttempts(state) {
  const now = Date.now();
  for (const id of Object.keys(state.attempts)) {
    if (now - state.attempts[id].createdAt > ATTEMPT_TTL_MS) delete state.attempts[id];
  }
}

/* ── auth ──────────────────────────────────────────────────────── */
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

app.post("/api/auth/signup", rateLimit(10, 60 * 1000), async (req, res) => {
  const username = String((req.body && req.body.username) || "").trim();
  const password = String((req.body && req.body.password) || "");

  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ error: "Usernames are 3-20 letters, numbers or underscores." });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  const exists = db.read(s => s.users.some(u => u.username.toLowerCase() === username.toLowerCase()));
  if (exists) return res.status(409).json({ error: "That username is taken." });

  const passwordHash = await auth.hashPassword(password);
  const user = { id: crypto.randomUUID(), username, passwordHash, createdAt: Date.now() };

  const player = await db.mutate(state => {
    state.users.push(user);
    return getOrCreatePlayer(state, user.id, username);
  });

  auth.setSessionCookie(res, auth.issueToken(user.id));
  res.json({ user: publicUser(user), player });
});

app.post("/api/auth/login", rateLimit(20, 60 * 1000), async (req, res) => {
  const username = String((req.body && req.body.username) || "").trim();
  const password = String((req.body && req.body.password) || "");

  const user = db.read(s => s.users.find(u => u.username.toLowerCase() === username.toLowerCase()));
  if (!user) return res.status(401).json({ error: "Wrong username or password." });

  const ok = await auth.verifyPassword(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Wrong username or password." });

  const player = await db.mutate(state => getOrCreatePlayer(state, user.id, user.username));

  auth.setSessionCookie(res, auth.issueToken(user.id));
  res.json({ user: publicUser(user), player });
});

app.post("/api/auth/logout", (req, res) => {
  auth.clearSessionCookie(res);
  res.json({ ok: true });
});

app.get("/api/auth/me", (req, res) => {
  if (!req.userId) return res.json({ user: null, player: null });
  const found = db.read(s => {
    const user = s.users.find(u => u.id === req.userId);
    if (!user) return null;
    return { user, player: getOrCreatePlayer(s, user.id, user.username) };
  });
  if (!found) return res.json({ user: null, player: null });
  res.json({ user: publicUser(found.user), player: found.player });
});

/* ── account recovery email + password reset ───────────────────── */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_TTL_MS = 60 * 60 * 1000; // a reset link is valid for 1 hour

/* Add (or change) the recovery email on the signed-in account. */
app.put("/api/account/email", auth.requireAuth, async (req, res) => {
  const email = String((req.body && req.body.email) || "").trim();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }
  const lower = email.toLowerCase();

  const result = await db.mutate(state => {
    const taken = state.users.some(u => u.id !== req.userId && (u.email || "").toLowerCase() === lower);
    if (taken) return { error: "That email is already linked to another account." };
    const user = state.users.find(u => u.id === req.userId);
    if (!user) return { error: "Account not found." };
    user.email = email;
    return { user };
  });
  if (result.error) return res.status(409).json({ error: result.error });

  // Best-effort confirmation — also proves the address is deliverable.
  if (mailer.configured()) {
    mailer.send({ to: email, ...mailer.emailAddedEmail(result.user.username) })
      .catch(e => console.error("Confirmation email failed:", e.message));
  }
  res.json({ user: publicUser(result.user), mailConfigured: mailer.configured() });
});

/* Start a password reset. Always answers the same way whether or not the
   account exists, so this endpoint can't be used to discover usernames. */
app.post("/api/auth/forgot", rateLimit(5, 10 * 60 * 1000), async (req, res) => {
  const account = String((req.body && req.body.account) || "").trim().toLowerCase();
  if (!account) return res.status(400).json({ error: "Enter your username or email." });

  // Generate + store a token for a matching account, then try to email it.
  // Done whether or not mail is configured, so that in local development the
  // link is logged to the console (see mailer.js) and recovery stays testable.
  const prepared = await db.mutate(state => {
    const user = state.users.find(u =>
      u.username.toLowerCase() === account || (u.email || "").toLowerCase() === account);
    if (!user || !user.email) return null; // never reveal which case this was
    const token = crypto.randomBytes(32).toString("hex");
    user.reset = { tokenHash: sha256(token), expires: Date.now() + RESET_TTL_MS };
    return { to: user.email, username: user.username, token };
  });

  if (prepared) {
    const base = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
    const link = `${base}/?reset=${prepared.token}`;
    try { await mailer.send({ to: prepared.to, ...mailer.resetEmail(prepared.username, link) }); }
    catch (e) { console.error("Reset email failed:", e.message); }
  }

  // Whether mail is set up at all is a server-wide fact (not account-specific),
  // so it's safe to report without leaking whether any account exists.
  res.json({ ok: true, configured: mailer.configured(),
    message: mailer.configured()
      ? "If that account has a recovery email on file, a reset link is on its way."
      : "Password recovery email isn't set up on this server yet — ask the owner to turn it on." });
});

/* Finish a password reset using the token from the emailed link. */
app.post("/api/auth/reset", rateLimit(10, 10 * 60 * 1000), async (req, res) => {
  const token = String((req.body && req.body.token) || "");
  const password = String((req.body && req.body.password) || "");
  if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });
  if (!token) return res.status(400).json({ error: "This reset link is invalid or has expired." });

  const hash = sha256(token);
  const passwordHash = await auth.hashPassword(password); // hash outside the sync mutation

  const result = await db.mutate(state => {
    const user = state.users.find(u => u.reset && u.reset.tokenHash === hash);
    if (!user || user.reset.expires < Date.now()) {
      return { error: "This reset link is invalid or has expired." };
    }
    user.passwordHash = passwordHash;
    delete user.reset; // single use
    return { ok: true };
  });
  if (result.error) return res.status(400).json({ error: result.error });
  res.json({ ok: true });
});

/* ── profile ───────────────────────────────────────────────────── */
app.put("/api/profile", auth.requireAuth, async (req, res) => {
  const name = String((req.body && req.body.name) || "").trim().slice(0, 20);
  const glyph = req.body && req.body.glyph;

  const player = await db.mutate(state => {
    const user = state.users.find(u => u.id === req.userId);
    const p = getOrCreatePlayer(state, req.userId, user ? user.username : "Player");
    if (name) p.name = name;
    if (typeof glyph === "string" && engine.GLYPHS.includes(glyph)) p.glyph = glyph;
    return p;
  });
  res.json({ player });
});

/* ── quiz attempts ─────────────────────────────────────────────── */
const COUNT_OPTIONS = [5, 10, 20, 50];
const DIFF_OPTIONS = ["easy", "medium", "hard"];
const TIME_LIMIT_MIN = 5;
const TIME_LIMIT_MAX = 120;

/* Shared by /api/quiz/start and /api/scan so the on/off timer and
   editable limit work identically on both. `untimed` wins outright —
   timeLimit is then null, and Quiz/replay() fall back to the fixed
   UNTIMED_SECONDS backstop internally. Otherwise an explicit value is
   clamped to a sane range, or the difficulty's own default is used. */
function resolveTiming(input, difficulty) {
  const untimed = input.untimed === true || input.untimed === "true" || input.untimed === "1";
  if (untimed) return { untimed: true, timeLimit: null };

  const raw = Number(input.timeLimit);
  const timeLimit = Number.isFinite(raw)
    ? Math.min(TIME_LIMIT_MAX, Math.max(TIME_LIMIT_MIN, Math.round(raw)))
    : engine.DIFF[difficulty] ? engine.DIFF[difficulty].seconds : engine.DIFF.medium.seconds;
  return { untimed: false, timeLimit };
}

app.post("/api/quiz/start", auth.requireAuth, (req, res) => {
  const body = req.body || {};

  const result = db.mutate(state => {
    sweepAttempts(state);
    const user = state.users.find(u => u.id === req.userId);
    const player = getOrCreatePlayer(state, req.userId, user ? user.username : "Player");

    let attempt;
    if (body.daily) {
      const key = engine.todayKey();
      const scored = player.daily.lastDate !== key;
      const daily = engine.buildDaily(key);
      attempt = {
        id: crypto.randomUUID(), userId: req.userId,
        categoryId: "daily", categoryName: "Daily challenge", icon: "📅",
        difficulty: "mixed", daily: scored,
        questions: daily.questions, createdAt: Date.now(), consumed: false
      };
    } else {
      const cat = engine.CATEGORIES.find(c => c.id === body.categoryId);
      const difficulty = DIFF_OPTIONS.includes(body.difficulty) ? body.difficulty : null;
      const count = COUNT_OPTIONS.includes(Number(body.count)) ? Number(body.count) : null;
      if (!cat || !difficulty || !count) return { error: "Invalid quiz settings." };

      const { timeLimit, untimed } = resolveTiming(body, difficulty);

      /* Avoid repeating a question this player has already been asked in
         this category — across difficulties, so switching difficulty
         doesn't resurface one they've already seen. Falls back to repeats
         only once the category is genuinely exhausted (buildQuestions'
         own behavior when passed excludeKeys). */
      const seenForCat = (player.seenQuestions && player.seenQuestions[cat.id]) || [];
      const questions = engine.buildQuestions(cat.id, difficulty, count, Math.random, seenForCat);
      if (!questions.length) return { error: "That combination has no questions yet." };

      player.seenQuestions = player.seenQuestions || {};
      const updatedSeen = new Set(seenForCat);
      questions.forEach(q => updatedSeen.add(q.text.toLowerCase()));
      player.seenQuestions[cat.id] = Array.from(updatedSeen).slice(-500);

      attempt = {
        id: crypto.randomUUID(), userId: req.userId,
        categoryId: cat.id, categoryName: cat.name, icon: cat.icon,
        difficulty, daily: false, timeLimit, untimed,
        questions, createdAt: Date.now(), consumed: false
      };
    }

    state.attempts[attempt.id] = attempt;
    return { attempt };
  });

  result.then(r => {
    if (r.error) return res.status(400).json({ error: r.error });
    const a = r.attempt;
    res.json({
      attemptId: a.id, categoryId: a.categoryId, categoryName: a.categoryName,
      icon: a.icon, difficulty: a.difficulty, daily: a.daily,
      timeLimit: a.timeLimit, untimed: !!a.untimed,
      questions: a.questions
    });
  });
});

app.post("/api/quiz/submit", auth.requireAuth, (req, res) => {
  const body = req.body || {};
  const attemptId = String(body.attemptId || "");
  const answers = Array.isArray(body.answers) ? body.answers.slice(0, 50) : [];
  const flags = body.flags || {};

  const outcome = db.mutate(state => {
    const attempt = state.attempts[attemptId];
    if (!attempt || attempt.userId !== req.userId) return { error: "Unknown or expired attempt.", status: 404 };
    if (attempt.consumed) return { error: "This attempt was already submitted.", status: 409 };
    attempt.consumed = true; // one-shot, regardless of what happens below

    const user = state.users.find(u => u.id === req.userId);
    const player = getOrCreatePlayer(state, req.userId, user ? user.username : "Player");

    const { summary, perQuestion } = engine.replay(attempt, answers);
    const verdict = cheat.evaluate(perQuestion, flags);

    const { leveledUp, level, unlocked } = engine.recordQuiz(player, summary);
    if (player.history[0]) player.history[0].verified = verdict.verified;
    player.verifiedQuizzes = (player.verifiedQuizzes || 0) + (verdict.verified ? 1 : 0);
    player.flaggedQuizzes = (player.flaggedQuizzes || 0) + (verdict.verified ? 0 : 1);

    return { summary, unlocked, leveledUp, level, verified: verdict.verified, reasons: verdict.reasons, player };
  });

  outcome.then(r => {
    if (r.error) return res.status(r.status || 400).json({ error: r.error });
    res.json(r);
  });
});

/* ── scan a photo into a quiz ──────────────────────────────────── */
const SCAN_MAX_QUESTIONS = 20;
const SCAN_MIN_QUESTIONS = 3;

app.post("/api/scan", auth.requireAuth, rateLimit(6, 5 * 60 * 1000),
  express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "15mb" }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) {
      return res.status(400).json({ error: "No image received." });
    }

    /* The photo is only ever held in memory for this one request —
       never written to disk, and for the vision path, never sent
       anywhere but Anthropic's API for this one call. */
    const requested = Math.min(SCAN_MAX_QUESTIONS, Math.max(1, Math.floor(Number(req.query.count)) || 10));
    let questions = [];

    if (process.env.ANTHROPIC_API_KEY) {
      try {
        questions = await visionScan.scanWithVision(req.body, req.headers["content-type"], requested);
      } catch (e) {
        console.error("Vision scan failed, falling back to local OCR:", e.message);
      }
    }

    if (!questions.length) {
      let text;
      try {
        text = await ocr.recognize(req.body);
      } catch (e) {
        return res.status(500).json({ error: "Could not read that image. Try a clearer, well-lit photo." });
      }
      questions = scanQuiz.questionsFromText(text, requested, engine.shuffled, Math.random);
    }

    if (questions.length < SCAN_MIN_QUESTIONS) {
      return res.status(422).json({
        error: "Couldn't find enough to quiz on in that photo. A glossary, a vocab list, or full " +
          "sentences work best — and make sure the text is in focus and right-side up."
      });
    }

    const { timeLimit, untimed } = resolveTiming(req.query, "mixed");

    const attempt = await db.mutate(state => {
      sweepAttempts(state);
      const a = {
        id: crypto.randomUUID(), userId: req.userId,
        categoryId: "scan", categoryName: "Scanned notes", icon: "📷",
        difficulty: "mixed", daily: false, timeLimit, untimed,
        questions, createdAt: Date.now(), consumed: false
      };
      state.attempts[a.id] = a;
      return a;
    });

    res.json({
      attemptId: attempt.id, categoryId: attempt.categoryId, categoryName: attempt.categoryName,
      icon: attempt.icon, difficulty: attempt.difficulty, daily: attempt.daily,
      timeLimit: attempt.timeLimit, untimed: !!attempt.untimed,
      questions: attempt.questions
    });
  }
);

/* ── leaderboard ───────────────────────────────────────────────── */
app.get("/api/leaderboard", (req, res) => {
  const metric = ["xp", "streak", "accuracy"].includes(req.query.metric) ? req.query.metric : "xp";
  const key = metric === "streak" ? "bestStreak" : metric === "accuracy" ? "accuracy" : "xp";

  const rows = db.read(s => Object.values(s.players).map(p => {
    const total = (p.verifiedQuizzes || 0) + (p.flaggedQuizzes || 0);
    return {
      name: p.name, glyph: p.glyph, xp: p.xp, bestStreak: p.bestStreak,
      accuracy: p.answered ? Math.round(p.correct / p.answered * 100) : 0,
      quizzes: p.quizzes,
      verifiedPct: total ? Math.round((p.verifiedQuizzes || 0) / total * 100) : 100,
      real: true, account: true
    };
  }));

  rows.sort((a, b) => (b[key] || 0) - (a[key] || 0) || b.xp - a.xp);
  res.json({ rows: rows.slice(0, 50) });
});

app.listen(PORT, () => {
  console.log(`Split Second server running at http://localhost:${PORT}`);
});

/* ══════════════════════════════════════════════════════════════
   Quiz engine — assembly, timing and scoring. No DOM in here.
   ══════════════════════════════════════════════════════════════ */

const DIFF = {
  easy:   { label: "Easy",   seconds: 20, mult: 1 },
  medium: { label: "Medium", seconds: 15, mult: 1.5 },
  hard:   { label: "Hard",   seconds: 10, mult: 2.5 }
};

const BASE_POINTS = 100;
const MAX_SPEED_BONUS = 60;
const STREAK_STEP = 15;
const STREAK_CAP = 10;

/* Internal backstop for an untimed quiz — never shown to the player,
   just a sane ceiling so elapsed-time scoring and the server's
   anti-cheat timing check still have a number to work with. */
const UNTIMED_SECONDS = 600;

/* ── Assembly ───────────────────────────────────────────────── */

function shuffled(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Shuffle the four options and remember where the answer landed. */
function prepare(question, rng) {
  const opts = shuffled(question.options, rng);
  return {
    text: question.text,
    options: opts,
    answerIndex: opts.indexOf(question.correct),
    correct: question.correct,
    difficulty: question.difficulty,
    fact: question.fact || ""
  };
}

/**
 * Assemble a question set. Curated questions at the requested
 * difficulty come first; generators top up; adjacent difficulties
 * fill any remaining gap. Returns fewer than `count` only when the
 * category genuinely has nothing left — the caller reports that.
 *
 * `excludeKeys` (optional) is an iterable of lowercased question text
 * already shown to this player, so a repeat play of the same category
 * surfaces unseen questions first. If the category doesn't have enough
 * fresh ones left, previously-seen questions fill the remainder rather
 * than returning a short quiz — repeats are a last resort, not a block.
 */
function buildQuestions(categoryId, difficulty, count, rng, excludeKeys) {
  const bank = BANKS[categoryId] || [];
  const gen = GENERATORS[categoryId];

  const fill = (seen, out) => {
    const add = raw => {
      const key = raw.text.toLowerCase();
      if (seen.has(key) || out.length >= count) return false;
      /* A generator can occasionally collide two options onto the same
         string. Such a question has two right answers, so drop it. */
      if (new Set(raw.options).size !== raw.options.length) return false;
      seen.add(key);
      out.push(prepare(raw, rng));
      return true;
    };

    shuffled(bank.filter(x => x.difficulty === difficulty), rng).forEach(add);

    if (gen && out.length < count) {
      for (let i = 0; i < count * 40 && out.length < count; i++) {
        add(gen(difficulty, rng));
      }
    }

    if (out.length < count) {
      const nearby = difficulty === "medium" ? ["hard", "easy"]
        : difficulty === "easy" ? ["medium", "hard"] : ["medium", "easy"];
      for (const d of nearby) {
        shuffled(bank.filter(x => x.difficulty === d), rng).forEach(add);
        if (gen) for (let i = 0; i < count * 20 && out.length < count; i++) add(gen(d, rng));
        if (out.length >= count) break;
      }
    }

    return out;
  };

  const out = fill(new Set(excludeKeys || []), []);

  /* Ran out of unseen questions — top up with ones already seen rather
     than hand back a shorter-than-requested quiz. */
  if (excludeKeys && out.length < count) {
    fill(new Set(out.map(q => q.text.toLowerCase())), out);
  }

  return out;
}

/* The daily challenge: same 10 questions for everyone, all day. */
function buildDaily(dateKey) {
  const rng = seededRng("daily-" + dateKey);
  const cats = shuffled(CATEGORIES, rng).slice(0, 4);
  const plan = ["easy", "easy", "medium", "medium", "medium", "medium", "hard", "hard", "medium", "hard"];
  const seen = new Set();
  const questions = [];

  plan.forEach((diff, i) => {
    const cat = cats[i % cats.length];
    const set = buildQuestions(cat.id, diff, 6, rng);
    const fresh = set.find(qq => !seen.has(qq.text.toLowerCase()));
    if (fresh) { seen.add(fresh.text.toLowerCase()); questions.push(fresh); }
  });

  return { categories: cats, questions };
}

/* ── The quiz itself ────────────────────────────────────────── */

function Quiz(config) {
  this.categoryId = config.categoryId;
  this.categoryName = config.categoryName;
  this.icon = config.icon;
  this.difficulty = config.difficulty;      // "easy" | "medium" | "hard" | "mixed"
  this.daily = !!config.daily;
  this.questions = config.questions;
  this.timeLimit = config.timeLimit || null; // optional seconds override for every question
  this.untimed = !!config.untimed;           // true: no countdown, no auto-timeout

  this.index = 0;
  this.score = 0;
  this.xp = 0;
  this.correct = 0;
  this.streak = 0;
  this.bestStreak = 0;
  this.fastAnswers = 0;
  this.missRun = 0;
  this.hadTripleMiss = false;
  this.comeback = false;
  this.totalMs = 0;
  this.log = [];
}

Quiz.prototype.current = function () {
  return this.questions[this.index];
};

Quiz.prototype.seconds = function () {
  if (this.untimed) return UNTIMED_SECONDS;
  if (this.timeLimit) return this.timeLimit;
  return (DIFF[this.current().difficulty] || DIFF.medium).seconds;
};

Quiz.prototype.isLast = function () {
  return this.index >= this.questions.length - 1;
};

/**
 * Record an answer. `chosen` is an option index, or -1 when the
 * clock ran out. `msLeft` is time remaining on that question.
 */
Quiz.prototype.answer = function (chosen, msLeft) {
  const qq = this.current();
  const limit = this.seconds() * 1000;
  const elapsed = Math.max(0, limit - Math.max(0, msLeft));
  const timedOut = chosen === -1;
  const isRight = !timedOut && chosen === qq.answerIndex;
  const mult = (DIFF[qq.difficulty] || DIFF.medium).mult;

  this.totalMs += elapsed;

  let points = 0, xpGain = 0, speedBonus = 0, streakBonus = 0;

  if (isRight) {
    this.correct++;
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    if (elapsed < 3000) this.fastAnswers++;

    speedBonus = Math.round(MAX_SPEED_BONUS * Math.max(0, msLeft) / limit);
    streakBonus = Math.min(this.streak - 1, STREAK_CAP) * STREAK_STEP;
    points = Math.round((BASE_POINTS + speedBonus + streakBonus) * mult);
    xpGain = Math.round(points / 10);

    this.score += points;
    this.xp += xpGain;

    if (this.hadTripleMiss && this.streak >= 5) this.comeback = true;
    this.missRun = 0;
  } else {
    this.streak = 0;
    this.missRun++;
    if (this.missRun >= 3) this.hadTripleMiss = true;
  }

  this.log.push({
    text: qq.text,
    options: qq.options,
    answerIndex: qq.answerIndex,
    chosen: chosen,
    correct: qq.correct,
    chosenText: timedOut ? null : qq.options[chosen],
    isRight: isRight,
    timedOut: timedOut,
    difficulty: qq.difficulty,
    fact: qq.fact,
    ms: elapsed
  });

  return {
    isRight, timedOut, points, xpGain, speedBonus, streakBonus,
    answerIndex: qq.answerIndex, streak: this.streak, fact: qq.fact
  };
};

Quiz.prototype.advance = function () {
  this.index++;
  return this.index < this.questions.length;
};

Quiz.prototype.summary = function () {
  const total = this.questions.length;
  const pct = total ? Math.round(this.correct / total * 100) : 0;

  let xp = this.xp;
  if (total >= 5 && this.correct === total) xp += 50;   // perfect-run bonus
  if (this.daily) xp *= 2;                              // daily pays double

  return {
    categoryId: this.categoryId,
    categoryName: this.categoryName,
    icon: this.icon,
    difficulty: this.difficulty,
    daily: this.daily,
    total: total,
    correct: this.correct,
    pct: pct,
    score: this.score,
    xp: Math.round(xp),
    baseXp: this.xp,
    perfect: total >= 5 && this.correct === total,
    bestStreak: this.bestStreak,
    fastAnswers: this.fastAnswers,
    comeback: this.comeback,
    avgTime: total ? this.totalMs / total / 1000 : 0,
    log: this.log
  };
};

/* Verdict copy for the results screen. */
function verdictFor(pct, total) {
  if (pct === 100) return { title: "Perfect board.", note: `Every one of the ${total} questions, clean. Nothing left to flip.` };
  if (pct >= 90) return { title: "Near flawless.", note: "One or two slipped past. That is elite territory." };
  if (pct >= 75) return { title: "Strong round.", note: "Well above the line. Push the difficulty up and see what holds." };
  if (pct >= 60) return { title: "Solid footing.", note: "You know the material. Speed and streaks are where the points hide." };
  if (pct >= 40) return { title: "Room to run.", note: "The review below shows exactly which ones to take back." };
  if (pct > 0) return { title: "Rough board.", note: "Try the same category one difficulty down and build the streak from there." };
  return { title: "Reset and go again.", note: "Nothing landed this round. The review below is the whole map." };
}

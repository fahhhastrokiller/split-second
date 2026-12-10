/* ══════════════════════════════════════════════════════════════
   Loads the client's own game-logic files (data banks, generators,
   quiz scoring, store, achievements) into a sandboxed context so
   the server scores quizzes with the exact same code the browser
   runs — no second implementation to drift out of sync, and no
   edits to the client files themselves.
   ══════════════════════════════════════════════════════════════ */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const FILES = ["data-banks.js", "data-generators.js", "quiz.js", "store.js", "achievements.js"];

const sandbox = { console };
vm.createContext(sandbox);
for (const file of FILES) {
  const code = fs.readFileSync(path.join(ROOT, file), "utf8");
  vm.runInContext(code, sandbox, { filename: file });
}

/* Top-level `const`/`let` bindings in a vm context live in the
   script's lexical scope, not as properties of the sandbox object —
   only `function`/`var` declarations attach to it. Pull each binding
   out by evaluating it as an expression in that same context. */
const BINDINGS = [
  "CATEGORIES", "DIFF", "ACHIEVEMENTS", "GLYPHS", "UNTIMED_SECONDS",
  "buildQuestions", "buildDaily", "verdictFor", "shuffled",
  "Quiz", "Store", "evaluateAchievements",
  "todayKey", "yesterdayKey"
];
const pulled = {};
for (const name of BINDINGS) pulled[name] = vm.runInContext(name, sandbox);

const {
  CATEGORIES, DIFF, ACHIEVEMENTS, GLYPHS, UNTIMED_SECONDS,
  buildQuestions, buildDaily, verdictFor, shuffled,
  Quiz, Store, evaluateAchievements,
  todayKey, yesterdayKey
} = pulled;

/* Score a quiz server-side from the attempt's real answer key and the
   client's reported (chosen, elapsedMs) pairs. Mirrors exactly what
   Quiz.prototype.answer does in the browser — same inputs, same math. */
function replay(attempt, answers) {
  const quiz = new Quiz({
    categoryId: attempt.categoryId,
    categoryName: attempt.categoryName,
    icon: attempt.icon,
    difficulty: attempt.difficulty,
    daily: attempt.daily,
    questions: attempt.questions,
    timeLimit: attempt.timeLimit,
    untimed: attempt.untimed
  });

  const perQuestion = [];
  const count = Math.min(answers.length, attempt.questions.length);

  for (let i = 0; i < count; i++) {
    const qq = attempt.questions[i];
    const limitMs = (attempt.untimed ? UNTIMED_SECONDS : (attempt.timeLimit || (DIFF[qq.difficulty] || DIFF.medium).seconds)) * 1000;
    const rawElapsed = Number(answers[i] && answers[i].elapsedMs);
    const elapsed = Number.isFinite(rawElapsed) ? Math.max(0, Math.min(limitMs, rawElapsed)) : limitMs;
    const chosenRaw = answers[i] ? answers[i].chosen : -1;
    const chosen = Number.isInteger(chosenRaw) && chosenRaw >= 0 && chosenRaw < qq.options.length ? chosenRaw : -1;
    const msLeft = Math.max(0, limitMs - elapsed);

    const outOfRange = Number.isFinite(rawElapsed) && (rawElapsed < 0 || rawElapsed > limitMs + 50);
    const tooFast = chosen !== -1 && rawElapsed < 150; // faster than a human reaction

    quiz.answer(chosen, msLeft);
    perQuestion.push({ outOfRange, tooFast });
    quiz.advance();
  }

  /* Any unanswered tail counts as timeouts, same as a client that quit early. */
  for (let i = count; i < attempt.questions.length; i++) {
    quiz.answer(-1, 0);
    perQuestion.push({ outOfRange: false, tooFast: false });
    quiz.advance();
  }

  return { summary: quiz.summary(), perQuestion };
}

/* Runs Store.recordQuiz + evaluateAchievements against one player
   record in isolation (no localStorage exists in this sandbox; the
   store's own try/catch around it already degrades harmlessly). */
function recordQuiz(playerRecord, summary) {
  Store.data = { theme: null, activeId: playerRecord.id, players: [playerRecord] };
  const before = Store.levelInfo(playerRecord.xp).level;
  Store.recordQuiz(summary);
  const after = Store.levelInfo(playerRecord.xp).level;
  const unlocked = evaluateAchievements(playerRecord, summary);
  return { leveledUp: after > before, level: after, unlocked };
}

function blankPlayer(id, name, glyph) {
  const p = Store.blankPlayer(name, glyph);
  p.id = id;
  return p;
}

module.exports = {
  CATEGORIES, DIFF, ACHIEVEMENTS, GLYPHS,
  buildQuestions, buildDaily, verdictFor, shuffled,
  replay, recordQuiz, blankPlayer,
  levelInfo: xp => Store.levelInfo(xp),
  todayKey, yesterdayKey
};

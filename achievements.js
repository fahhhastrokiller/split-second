/* ══════════════════════════════════════════════════════════════
   Badges. Each one is checked after a quiz ends; countable ones
   also report progress so the locked state still tells you how
   far along you are.
   ══════════════════════════════════════════════════════════════ */

const ACHIEVEMENTS = [
  {
    id: "first-steps", icon: "🎯", name: "First buzz", desc: "Finish your first quiz.",
    test: p => p.quizzes >= 1,
    progress: p => ({ cur: Math.min(p.quizzes, 1), max: 1 })
  },
  {
    id: "perfect-five", icon: "✨", name: "Clean sheet", desc: "Get every question right in a 5-question quiz.",
    test: (p, r) => !!r && r.total >= 5 && r.correct === r.total
  },
  {
    id: "flawless-long", icon: "💎", name: "Flawless run", desc: "Get every question right in a 20+ question quiz.",
    test: (p, r) => !!r && r.total >= 20 && r.correct === r.total
  },
  {
    id: "streak-10", icon: "🔥", name: "On a roll", desc: "Reach a streak of 10 correct answers.",
    test: p => p.bestStreak >= 10,
    progress: p => ({ cur: Math.min(p.bestStreak, 10), max: 10 })
  },
  {
    id: "streak-25", icon: "🌋", name: "Unstoppable", desc: "Reach a streak of 25 correct answers.",
    test: p => p.bestStreak >= 25,
    progress: p => ({ cur: Math.min(p.bestStreak, 25), max: 25 })
  },
  {
    id: "speed-30", icon: "⚡", name: "Split second", desc: "Answer 30 questions in under 3 seconds each.",
    test: p => p.fastAnswers >= 30,
    progress: p => ({ cur: Math.min(p.fastAnswers, 30), max: 30 })
  },
  {
    id: "marathon", icon: "🏔️", name: "Marathon", desc: "Complete a 50-question quiz.",
    test: (p, r) => !!r && r.total >= 50
  },
  {
    id: "hard-mode", icon: "🗡️", name: "Hard yards", desc: "Score 80% or better on a hard quiz.",
    test: (p, r) => !!r && r.difficulty === "hard" && r.correct / r.total >= 0.8
  },
  {
    id: "polymath", icon: "🧠", name: "Polymath", desc: "Play every category at least once.",
    test: p => CATEGORIES.every(c => p.categoryPlays[c.id]),
    progress: p => ({ cur: CATEGORIES.filter(c => p.categoryPlays[c.id]).length, max: CATEGORIES.length })
  },
  {
    id: "century", icon: "💯", name: "Century", desc: "Answer 100 questions in total.",
    test: p => p.answered >= 100,
    progress: p => ({ cur: Math.min(p.answered, 100), max: 100 })
  },
  {
    id: "scholar", icon: "📚", name: "Scholar", desc: "Answer 500 questions in total.",
    test: p => p.answered >= 500,
    progress: p => ({ cur: Math.min(p.answered, 500), max: 500 })
  },
  {
    id: "level-5", icon: "🚀", name: "Sharpshooter", desc: "Reach level 5.",
    test: p => Store.levelInfo(p.xp).level >= 5,
    progress: p => ({ cur: Math.min(Store.levelInfo(p.xp).level, 5), max: 5 })
  },
  {
    id: "level-10", icon: "👑", name: "Mastery", desc: "Reach level 10.",
    test: p => Store.levelInfo(p.xp).level >= 10,
    progress: p => ({ cur: Math.min(Store.levelInfo(p.xp).level, 10), max: 10 })
  },
  {
    id: "daily-3", icon: "📅", name: "Regular", desc: "Complete the daily challenge 3 days running.",
    test: p => p.daily.streak >= 3,
    progress: p => ({ cur: Math.min(p.daily.streak, 3), max: 3 })
  },
  {
    id: "daily-7", icon: "🗓️", name: "Habit formed", desc: "Complete the daily challenge 7 days running.",
    test: p => p.daily.streak >= 7,
    progress: p => ({ cur: Math.min(p.daily.streak, 7), max: 7 })
  },
  {
    id: "night-owl", icon: "🦉", name: "Night owl", desc: "Finish a quiz between midnight and 5am.",
    test: (p, r) => { const h = new Date().getHours(); return !!r && h >= 0 && h < 5; }
  },
  {
    id: "comeback", icon: "🪃", name: "Comeback", desc: "Miss three in a row, then win five in a row in the same quiz.",
    test: (p, r) => !!r && r.comeback
  },
  {
    id: "specialist", icon: "🎖️", name: "Specialist", desc: "Play the same category 10 times.",
    test: p => Object.values(p.categoryPlays).some(n => n >= 10),
    progress: p => {
      const best = Object.values(p.categoryPlays).reduce((a, b) => Math.max(a, b), 0);
      return { cur: Math.min(best, 10), max: 10 };
    }
  }
];

/* Returns the badges unlocked by this result (and records them). */
function evaluateAchievements(player, result) {
  const fresh = [];
  ACHIEVEMENTS.forEach(a => {
    if (player.achievements[a.id]) return;
    let ok = false;
    try { ok = !!a.test(player, result); } catch (e) { ok = false; }
    if (ok) {
      player.achievements[a.id] = Date.now();
      fresh.push(a);
    }
  });
  if (fresh.length) Store.save();
  return fresh;
}

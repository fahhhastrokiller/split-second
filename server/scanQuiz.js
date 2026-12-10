/* ══════════════════════════════════════════════════════════════
   Turns OCR'd textbook/notebook text into multiple-choice questions
   with plain heuristics — no AI model involved, so quality tracks
   how cleanly the page scans and how it's structured. Two patterns
   do almost all the work:
     - glossary-style "Term: definition" or "Term is definition" lines
     - any other sentence, which becomes a fill-in-the-blank by
       removing its longest non-stopword
   Output matches the shape the rest of the app already uses for a
   question: {text, options, answerIndex, correct, difficulty, fact}.
   ══════════════════════════════════════════════════════════════ */

const STOPWORDS = new Set(`
the a an and or but if then else when while is are was were be been being
of to in on at by for with from as into onto over under about above below
this that these those it its he she they we you your their his her
not no yes do does did doing done can could shall should will would may
might must than so such very just
`.trim().split(/\s+/));

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanLine(line) {
  return line.replace(/\s+/g, " ").trim();
}

/* "Term: definition" / "Term - definition" / "Term — definition" */
const PAIR_RE = /^(?:\d+[.)]\s*)?([A-Za-z][A-Za-z0-9 '’()/-]{1,48}?)\s*[:\-–—]\s*(.{4,160})$/;
/* "Term is/are/means/refers to definition" */
const IS_RE = /^([A-Za-z][A-Za-z0-9 '’()/-]{1,48}?)\s+(?:is|are|means|refers to)\s+(.{4,160})$/i;

function extractPairs(lines) {
  const pairs = [];
  const seen = new Set();
  for (const raw of lines) {
    const line = cleanLine(raw);
    if (line.length < 8 || line.length > 200) continue;
    const m = line.match(PAIR_RE) || line.match(IS_RE);
    if (!m) continue;
    const term = cleanLine(m[1]).replace(/[.:;,]+$/, "");
    const def = cleanLine(m[2]).replace(/[.:;,]+$/, "");
    if (term.length < 2 || def.length < 3 || /^\d+$/.test(term)) continue;
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    pairs.push({ term, def, line: line.toLowerCase() });
  }
  return pairs;
}

/* Sentences with no term:definition structure still make a usable
   fill-in-the-blank question by blanking their longest content word.
   `usedLines` skips sentences already turned into a pair question —
   same source line, so a blank would just retest the same fact. */
function extractBlanks(text, usedLines) {
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.?!])\s+(?=[A-Z0-9])/)
    .map(s => cleanLine(s))
    .filter(s => s.length >= 20 && s.length <= 200 && s.split(" ").length >= 6);

  const blanks = [];
  const seen = new Set();
  for (const s of sentences) {
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    if ([...usedLines].some(line => key.includes(line) || line.includes(key))) continue;
    const words = s.match(/[A-Za-z][A-Za-z'-]{3,}/g) || [];
    const candidates = words.filter(w => !STOPWORDS.has(w.toLowerCase()));
    if (!candidates.length) continue;
    candidates.sort((a, b) => b.length - a.length);
    const target = candidates[0];
    const re = new RegExp("\\b" + escapeRegex(target) + "\\b");
    if (!re.test(s)) continue;
    seen.add(key);
    blanks.push({ sentence: s.replace(re, "____"), answer: target });
  }
  return blanks;
}

/* Scrambles a word as an absolute last resort, only reached when the
   scanned page had almost no other usable text to draw wrong answers
   from — a real distractor from the page is always preferred. */
function scrambled(word, rng) {
  const letters = word.split("");
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const out = letters.join("");
  return out === word ? word + "?" : out;
}

function buildOptions(correct, pool, shuffled, rng) {
  const used = new Set([correct.toLowerCase()]);
  const options = [correct];
  for (const candidate of shuffled(pool, rng)) {
    if (options.length >= 4) break;
    if (used.has(candidate.toLowerCase())) continue;
    used.add(candidate.toLowerCase());
    options.push(candidate);
  }
  while (options.length < 4) {
    const filler = scrambled(correct, rng);
    if (used.has(filler.toLowerCase())) continue;
    used.add(filler.toLowerCase());
    options.push(filler);
  }
  return shuffled(options, rng);
}

/**
 * Builds up to `count` quiz questions from raw OCR text. Returns
 * fewer than `count` when the page just doesn't have enough usable
 * content — the caller decides what "enough" means.
 */
function questionsFromText(text, count, shuffled, rng) {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length);
  const pairs = extractPairs(lines);
  const blanks = extractBlanks(text, new Set(pairs.map(p => p.line)));

  const defPool = pairs.map(p => p.def);
  const wordPool = blanks.map(b => b.answer).concat(pairs.map(p => p.term));

  const out = [];

  for (const p of shuffled(pairs, rng)) {
    if (out.length >= count) break;
    const options = buildOptions(p.def, defPool, shuffled, rng);
    if (new Set(options).size !== options.length) continue;
    out.push({
      text: `What best matches "${p.term}"?`,
      options,
      answerIndex: options.indexOf(p.def),
      correct: p.def,
      difficulty: "easy",
      fact: ""
    });
  }

  for (const b of shuffled(blanks, rng)) {
    if (out.length >= count) break;
    const options = buildOptions(b.answer, wordPool, shuffled, rng);
    if (new Set(options).size !== options.length) continue;
    out.push({
      text: `Fill in the blank: ${b.sentence}`,
      options,
      answerIndex: options.indexOf(b.answer),
      correct: b.answer,
      difficulty: "medium",
      fact: ""
    });
  }

  return shuffled(out, rng);
}

module.exports = { questionsFromText };

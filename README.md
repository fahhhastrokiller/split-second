# Split Second

A quiz arena built like a departure board. Pick a subject, beat the clock, climb the board.

Anyone can explore the app; an account is only needed to **play** (and to save XP,
badges and history). Run the backend in `server/`:

```
cd server
npm install
npm start
```

Then open `http://localhost:8787`. The app opens straight to the arena — visitors can
browse the home screen and leaderboard freely. Starting a quiz (or opening the profile)
brings up a dismissible sign-in / create-account overlay; actual play, scoring and sync
still require a confirmed session (the quiz/scan API endpoints stay auth-protected).

## What's in it

**Playing**
- 10 categories, three difficulties, quizzes of 5 / 10 / 20 / 50 questions
- Per-question countdown, editable before you start (default 20s easy, 15s medium, 10s hard;
  adjustable from 5s to 120s with the +/− stepper or by typing a value) — the server enforces
  whatever limit you set, including for the anti-cheat timing check, not just the display
- A Timer On/Off toggle next to it turns the countdown off entirely for an untimed run — no
  ring, no auto-submit on expiry, answer at your own pace. Applies to a built quiz and to a
  scanned-photo quiz alike (there's no separate timer control on the Scan card)
- Instant feedback: the chosen answer and the right answer are both marked. Wrong answers show
  the correct one plus a worked solution where there's one to show — especially for maths,
  where the actual calculation is spelled out (e.g. "15% of 200 = 15/100 × 200 = 30")
- Score, streak counter and correct-count on a split-flap board that flips as the numbers move
- Answer with the mouse, or press `1`–`4` / `A`–`D`, then click "Next question" (or press
  `Enter`) when you're ready to move on — nothing advances on its own

**Progression**
- XP and levels, with titles from Rookie up to Legend
- 18 badges, each showing its progress while still locked
- Daily challenge: 10 questions across four subjects, the same set for everyone all day,
  double XP for the first scored attempt, and a consecutive-day streak
- Quiz history, per-player stats, and a real leaderboard across every account on the server
- Account sign-in (required — see **Accounts and anti-cheat** below) that syncs XP, badges
  and history to the server, following you to any device you sign in from
- **Scan your notes**: snap or upload a photo of a textbook page or notebook and get a quiz
  built from it — see **Scan to quiz** below

**Interface**
- Dark and light themes; the scoreboard casing stays dark in both, the way a real one does
- Responsive to 375px
- Keyboard focus is visible throughout, and `prefers-reduced-motion` is respected

## Where the questions come from

Two sources, combined at run time:

- **Curated banks** (`data-banks.js`) — roughly 200 hand-written questions, tagged by difficulty,
  some with a follow-up fact shown after you answer.
- **Generators** (`data-generators.js`) — data tables (countries, elements, authors, directors,
  acronyms, vocabulary) plus procedural maths, expanded into questions with distractors drawn from
  the same table so wrong options stay plausible.

`buildQuestions()` fills from the curated bank at the requested difficulty first, tops up from the
generator, then borrows from adjacent difficulties. Every category can fill a 50-question marathon
at any difficulty. Questions whose options collide on the same string are dropped rather than shown.

**No repeats across plays.** For a signed-in account, the server remembers which questions it has
already shown that player in each category (across all difficulties, so switching difficulty
doesn't resurface one already seen) and builds future quizzes from the unseen remainder first.
Only once a category is genuinely exhausted does a quiz reuse an already-seen question, rather than
coming back short — this doesn't apply to the daily challenge (the same set for everyone, every
day) or a scanned-photo quiz (freshly generated from that photo each time).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Markup for all five screens, plus the sign-in gate |
| `styles.css` | Tokens, both themes, layout, animation |
| `data-banks.js` | Curated questions and the category list |
| `data-generators.js` | Reference tables and procedural generators |
| `store.js` | localStorage cache of the signed-in account: XP, levels, history |
| `achievements.js` | Badge definitions and evaluation |
| `quiz.js` | Question assembly, timing, scoring — no DOM |
| `api.js` | Fetch wrapper for the sync backend, and the client-side cheat-signal collector |
| `app.js` | DOM rendering, navigation, the game loop |
| `server/` | Required accounts/sync/anti-cheat/scan backend (Node/Express) — see below |

## Storage

A signed-in account's progress lives on the server, in `server/data/db.json`, and follows
that account to any browser or device it signs in from. `localStorage` (key `splitsecond.v1`)
is used only as a same-device cache of that one account's data between page loads — there
are no local-only guest players. "Clear history" on the profile screen wipes only the quiz
log on the server — XP, level and badges survive.

## Accounts and anti-cheat

The sign-in gate covers the whole app on load; signing in or creating an account is the only
way past it. The server is then the sole authority over that account's XP, score and
history — the client reports what happened during a quiz, but never gets to just declare a
result:

- **Server-issued questions.** `POST /api/quiz/start` builds the question set and keeps the
  real answer key server-side, tied to a one-time attempt id.
- **Server-side re-scoring.** `POST /api/quiz/submit` replays the submitted answers against
  that answer key using the same scoring code the browser runs (`quiz.js`, loaded into the
  server's own sandboxed context) — a client can't just report a fake score or XP total.
- **Replay protection.** Each attempt id can be submitted once; resubmitting an already-graded
  attempt is rejected.
- **Timing checks.** An answer reported faster than a human reaction time, or with an elapsed
  time outside the question's own clock, is flagged.
- **Soft signals.** The client also reports whether the tab lost focus or devtools appeared to
  open mid-quiz. These are easier to spot than to guarantee, so they only mark a run
  "unverified" (shown with a ⚠️ in history and on the leaderboard) rather than reject it —
  the score itself is already tamper-proof via server-side re-scoring regardless.

## Scan to quiz

The "Quiz your own notes" card on the home screen takes a photo (camera on mobile, file
picker on desktop) and turns it into a real quiz, through the same server-authoritative,
anti-cheat attempt flow as everything else — `POST /api/scan` reads the photo and returns
an `attemptId` and questions exactly like `POST /api/quiz/start` does, so playing, scoring,
XP, badges and the leaderboard all work identically to a built-in category.

There are two ways it reads the photo, and the server picks automatically based on whether
`ANTHROPIC_API_KEY` is configured:

- **Free, local, no API key** (default): `server/ocr.js` reads the image with
  [tesseract.js](https://github.com/naptha/tesseract.js), a free, local OCR engine, then
  `server/scanQuiz.js` turns the extracted text into multiple-choice questions with plain
  heuristics — no language model, so quality depends entirely on how the page is structured.
  It looks for two patterns: glossary-style lines ("**Term: definition**" or
  "**Term is definition**") become "What best matches *Term*?", with other definitions from
  the same photo as wrong answers; any other full sentence becomes a fill-in-the-blank by
  removing its longest key word. tesseract.js downloads its English language model (~5MB)
  once, the first time a photo is scanned, and caches it in `server/` — that first scan needs
  internet, every one after doesn't.
- **Higher quality, costs a fraction of a cent per scan**: if `ANTHROPIC_API_KEY` is set
  (see below), `server/visionScan.js` sends the photo straight to Claude (Haiku 5.5), which
  reads it directly — handwriting, layout, diagrams, anything plain OCR struggles with — and
  writes properly-phrased questions itself, including ones that connect two facts from the
  page. If this call fails for any reason (bad/expired key, no credit, network issue), the
  scan silently falls back to the free local path above rather than erroring out.

Either way: the photo is only ever held in memory for that one request, never written to
disk, and for the vision path, never sent anywhere but Anthropic's API for that one call. A
page with too little usable content won't produce enough questions and the card shows an
error asking for a clearer or more text-heavy photo — neither path fabricates content to meet
a quota.

Best results: a glossary, a vocab list, or a paragraph of full sentences, well-lit and
right-side up. Messy handwriting and diagrams work meaningfully better with the vision path;
the free OCR path is pickier about those.

### Setting up the vision path (optional)

1. Get a key from [console.anthropic.com](https://console.anthropic.com) → Settings → API
   Keys → "Create Key" (starts with `sk-ant-api03-`). Billing is pay-as-you-go, no
   subscription.
2. Copy `server/.env.example` to `server/.env` and fill in `ANTHROPIC_API_KEY=` with that key.
   `.env` is gitignored — it's never committed, and `server/loadEnv.js` loads it into
   `process.env` on startup (a real environment variable, if one is already set, always wins
   over the file).
3. Restart the server. That's it — no code changes, no toggle to flip.

Without a key, scanning still works exactly as before via the free local OCR path.

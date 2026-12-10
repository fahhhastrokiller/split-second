/* ══════════════════════════════════════════════════════════════
   Optional upgrade over the free local OCR + heuristics in
   scanQuiz.js: if ANTHROPIC_API_KEY is set, Claude reads the photo
   directly (handwriting, diagrams, layout — things plain OCR
   struggles with) and writes the quiz questions itself, instead of
   a regex guessing at "Term: definition" lines.

   Used only when a key is configured; server.js falls back to the
   free path on any error here (missing/invalid key, no credit,
   network issue) so scanning never hard-depends on this.
   ══════════════════════════════════════════════════════════════ */

const Anthropic = require("@anthropic-ai/sdk");
const { zodOutputFormat } = require("@anthropic-ai/sdk/helpers/zod");
const { z } = require("zod");

const MODEL = "claude-haiku-5-5"; // cheap and plenty capable for reading a page and writing a quiz

const QuestionSchema = z.object({
  text: z.string().describe("The question, e.g. 'What best matches X?' or a fill-in-the-blank sentence with ____"),
  options: z.array(z.string()).length(4).describe("Exactly four answer choices"),
  correctIndex: z.number().int().min(0).max(3).describe("Index into options of the correct answer"),
  difficulty: z.enum(["easy", "medium", "hard"]),
  fact: z.string().default("").describe("Optional one-line extra context shown after answering; empty string if none")
});

const ScanResultSchema = z.object({
  questions: z.array(QuestionSchema)
});

const SYSTEM_PROMPT = `You read a photo of a student's textbook page or handwritten notes and turn it into a
multiple-choice quiz.

Rules:
- Only use facts actually present in the photo. Never invent content that isn't there.
- Each question needs exactly 4 options, exactly one of them correct.
- Wrong answers should be plausible, ideally drawn from other real material on the same page
  (other terms, other numbers, other names) rather than random nonsense.
- difficulty: "easy" for a direct, simple recall question, "medium" for a definition or specific
  fact, "hard" only if it requires connecting two different parts of the page.
- If the photo is blurry, mostly a diagram, or just doesn't have enough readable factual content
  to responsibly write at least 3 good questions, return an empty questions array rather than
  making something up.`;

function client() {
  return new Anthropic(); // reads ANTHROPIC_API_KEY from the environment
}

/**
 * Reads an image and returns up to `count` quiz questions, in the
 * same shape the rest of the app uses:
 * {text, options, answerIndex, correct, difficulty, fact}
 */
async function scanWithVision(buffer, mediaType, count) {
  const response = await client().messages.parse({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    output_config: { effort: "low", format: zodOutputFormat(ScanResultSchema) },
    messages: [{
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: mediaType, data: buffer.toString("base64") } },
        { type: "text", text: `Generate up to ${count} multiple-choice questions from this photo.` }
      ]
    }]
  });

  const parsed = response.parsed_output;
  if (!parsed) throw new Error("Vision scan returned no parseable output.");

  return parsed.questions.slice(0, count).map(q => ({
    text: q.text,
    options: q.options,
    answerIndex: q.correctIndex,
    correct: q.options[q.correctIndex],
    difficulty: q.difficulty,
    fact: q.fact || ""
  }));
}

module.exports = { scanWithVision };

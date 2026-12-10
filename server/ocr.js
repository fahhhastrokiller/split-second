/* ══════════════════════════════════════════════════════════════
   OCR via tesseract.js, free and fully local — no API key, no
   image ever leaves this machine. One worker is started lazily and
   reused across requests so each scan only pays recognition time,
   not the ~2-4s worker/model startup cost.
   ══════════════════════════════════════════════════════════════ */

const { createWorker } = require("tesseract.js");

let workerPromise = null;

function getWorker() {
  if (!workerPromise) workerPromise = createWorker("eng");
  return workerPromise;
}

/* Recognizes text in an image buffer. Never persists the image —
   tesseract.js reads it into memory and it is discarded after. */
async function recognize(buffer) {
  const worker = await getWorker();
  const { data } = await worker.recognize(buffer);
  return data.text || "";
}

module.exports = { recognize };

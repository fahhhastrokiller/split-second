/* ══════════════════════════════════════════════════════════════
   Persistence: a single JSON file on disk, written atomically.
   Small enough user base that a real database would be overkill;
   a write queue keeps concurrent requests from corrupting it.
   ══════════════════════════════════════════════════════════════ */

const fs = require("fs");
const path = require("path");

// Defaults to server/data locally. On a host with a persistent disk, set
// DATA_DIR to the disk's mount path (e.g. /var/data) so accounts survive
// restarts and redeploys.
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function blank() {
  return { users: [], players: {}, attempts: {} };
}

let state = null;
let queue = Promise.resolve();

function load() {
  if (state) return state;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    try {
      state = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
    } catch (e) {
      state = blank();
    }
  } else {
    state = blank();
  }
  state.users = state.users || [];
  state.players = state.players || {};
  state.attempts = state.attempts || {};
  return state;
}

function persist() {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(state));
  fs.renameSync(tmp, DB_FILE);
}

/* Every mutation runs through this so writes never interleave. */
function mutate(fn) {
  queue = queue.then(() => {
    load();
    const result = fn(state);
    persist();
    return result;
  });
  return queue;
}

function read(fn) {
  load();
  return fn(state);
}

module.exports = { mutate, read };

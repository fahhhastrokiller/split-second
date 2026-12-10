/* ══════════════════════════════════════════════════════════════
   Loads server/.env (KEY=VALUE per line, # comments, blank lines
   ignored) into process.env, for secrets like ANTHROPIC_API_KEY.
   A real environment variable always wins over the file. No
   dependency on the `dotenv` package for something this small —
   and this file is never written anywhere else, including logs.
   ══════════════════════════════════════════════════════════════ */

const fs = require("fs");
const path = require("path");

const ENV_FILE = path.join(__dirname, ".env");

function load() {
  if (!fs.existsSync(ENV_FILE)) return;
  const lines = fs.readFileSync(ENV_FILE, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && !(key in process.env)) process.env[key] = value;
  }
}

load();

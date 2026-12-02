import {existsSync, watch} from "node:fs";
import path from "node:path";
import {ENTRIES, ROOT} from "./lib/fvtt-config.mjs";
import {sync} from "./dev-sync.mjs";

const DEBOUNCE_MS = 250;

let timer;
let running = false;
const pending = new Set();

async function flush() {
  if (running) {
    timer = setTimeout(flush, DEBOUNCE_MS);
    return;
  }
  if (!pending.size) return;
  const entries = [...pending];
  pending.clear();
  running = true;
  try {
    await sync(entries);
  } catch (error) {
    console.error(error.message);
  }
  running = false;
}

function schedule(entry) {
  pending.add(entry);
  clearTimeout(timer);
  timer = setTimeout(flush, DEBOUNCE_MS);
}

console.log("Initial sync...");
await sync();

for (const entry of ENTRIES) {
  const target = path.join(ROOT, entry);
  if (!existsSync(target)) continue;
  watch(target, {recursive: true}, (_event, filename) => {
    if (filename && path.basename(filename) === ".DS_Store") return;
    schedule(entry);
  });
}

process.on("SIGINT", () => process.exit(0));
process.on("SIGTERM", () => process.exit(0));

console.log(`Watching ${ENTRIES.join(", ")}. Ctrl+C to stop.`);

import {cp, mkdir} from "node:fs/promises";
import {existsSync} from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {ENTRIES, MODULE_ID, ROOT, TARGET} from "./lib/fvtt-config.mjs";

/** Copy the given top-level entries (default: all) into Data/modules/<id>. */
export async function sync(entries = ENTRIES) {
  await mkdir(TARGET, {recursive: true});
  for (const entry of entries) {
    const source = path.join(ROOT, entry);
    if (!existsSync(source)) {
      console.warn(`Skipping ${entry} (not present).`);
      continue;
    }
    await cp(source, path.join(TARGET, entry), {recursive: true, force: true});
  }
  console.log(`Synced ${entries.join(", ")} -> ${TARGET}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await sync();
  console.log(`${MODULE_ID} synced.`);
}

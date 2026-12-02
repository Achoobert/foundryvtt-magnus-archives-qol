#!/usr/bin/env node
/**
 * Compiles yml_source/<pack>/ into the LevelDB packs module.json declares.
 * yml_source/ is the source of truth; packs/ is build output.
 *
 * Run: pnpm packs:build
 */
import {existsSync} from "node:fs";
import {readFile, rm} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {compilePack} from "@foundryvtt/foundryvtt-cli";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const {packs} = JSON.parse(await readFile(path.join(ROOT, "module.json"), "utf8"));
const SOURCE_DIR = path.join(ROOT, "yml_source");

const missing = packs.filter((pack) => !existsSync(path.join(SOURCE_DIR, pack.name)));
if (missing.length) {
  console.error(`No YAML source for: ${missing.map((pack) => pack.name).join(", ")} (run pnpm packs:import).`);
  process.exit(1);
}

for (const pack of packs) {
  const dest = path.join(ROOT, pack.path);
  await rm(dest, {recursive: true, force: true});
  await compilePack(path.join(SOURCE_DIR, pack.name), dest, {yaml: true, recursive: true});
  console.log(`Compiled yml_source/${pack.name} -> ${pack.path}`);
}

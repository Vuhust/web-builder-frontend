#!/usr/bin/env node
/**
 * Sync src/i18n/language.txt → messages/en.json + messages/vi.json (next-intl)
 * Edit language.txt, then: npm run i18n:sync
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "src/i18n/language.txt");
const outDir = path.join(root, "messages");

function setNested(obj, key, value) {
  const parts = key.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur[parts[i]] = cur[parts[i]] || {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

const raw = fs.readFileSync(src, "utf8");
const en = {};
const vi = {};

for (const line of raw.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eq = trimmed.indexOf("=");
  if (eq < 0) continue;
  const key = trimmed.slice(0, eq).trim();
  const rest = trimmed.slice(eq + 1).trim();
  const pipe = rest.indexOf("|");
  if (pipe < 0) continue;
  setNested(en, key, rest.slice(0, pipe).trim());
  setNested(vi, key, rest.slice(pipe + 1).trim());
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "en.json"), JSON.stringify(en, null, 2) + "\n");
fs.writeFileSync(path.join(outDir, "vi.json"), JSON.stringify(vi, null, 2) + "\n");
console.log("Synced language.txt → messages/en.json + messages/vi.json");

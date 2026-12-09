// Validate the shipped audio pack, its coverage, and cache-version integrity.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { basename, resolve } from "node:path";
const directory = resolve("apps/web/public/audio/id");
const manifest = JSON.parse(await readFile(resolve(directory, "manifest.json"), "utf8"));
assert(Number.isInteger(manifest.total) && manifest.total > 0, "Audio pack must cover at least one phrase.");
const entries = Object.entries(manifest.clips);
assert.equal(entries.length, manifest.total, "Every listed phrase needs a shipped audio clip.");
for (const [text, asset] of entries) {
  assert(text.trim(), "Audio phrase must not be empty.");
  const url = new URL(asset, "https://local.invalid");
  assert.equal(url.origin, "https://local.invalid", "Built-in audio must be hosted with the app.");
  assert(url.pathname.startsWith("/audio/id/"), "Unexpected audio path.");
  const bytes = await readFile(resolve(directory, basename(url.pathname)));
  assert(bytes.length > 44, "Audio file is empty or truncated.");
  assert.equal(url.searchParams.get("v"), createHash("sha1").update(bytes).digest("hex").slice(0, 8), "Audio cache version must match the actual file.");
}
console.log(`${entries.length}/${manifest.total} shipped audio clips verified.`);

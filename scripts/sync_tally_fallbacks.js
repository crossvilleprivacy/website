#!/usr/bin/env node
"use strict";

/**
 * Copy docs/dossier-tallies.json into the static fallback numbers and dates in
 * the HTML ([data-tally], [data-tally-datetime], tally aria-labels).
 * Run after compute_dossier_tallies.js.
 *
 *   node scripts/sync_tally_fallbacks.js          # write
 *   node scripts/sync_tally_fallbacks.js --check  # list stale pages, exit 1 if any
 */

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
/* Pages are written in content/; scripts/site/build.js turns them into the site. */
const pages = path.join(root, "content");
const t = JSON.parse(fs.readFileSync(path.join(root, "docs", "dossier-tallies.json"), "utf8"));
const check = process.argv.includes("--check");
let stale = 0;

const value = (key, page) => {
  if (!(key in t)) throw new Error(`${page}: unknown tally key ${key}`);
  return String(t[key]);
};

for (const page of fs.readdirSync(pages).filter((n) => n.endsWith(".html"))) {
  const file = path.join(pages, page);
  const html = fs.readFileSync(file, "utf8");
  const next = html
    .replace(/(<span[^>]*\bdata-tally="([^"]+)"[^>]*>)[^<]*(<\/span>)/g, (m, open, key, close) => open + value(key, page) + close)
    .replace(
      /<time datetime="[^"]*" data-tally-datetime="([^"]+)">[^<]*<\/time>/g,
      (m, key) => `<time datetime="${t.as_of}" data-tally-datetime="${key}">${value(key, page)}</time>`
    )
    .replace(/(aria-label="[^"]*allies as of )[A-Z][a-z]+ \d+, \d{4}"/g, (m, lead) => `${lead}${t.as_of_long}"`);
  if (next === html) continue;
  stale += 1;
  console.log(`${page}: ${check ? "stale" : "updated"}`);
  if (!check) fs.writeFileSync(file, next);
}
if (check && stale) process.exit(1);
console.log(stale ? "tally fallbacks synced" : "tally fallbacks up to date");

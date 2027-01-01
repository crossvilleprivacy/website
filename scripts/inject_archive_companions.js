#!/usr/bin/env node
"use strict";

/**
 * Insert dated archive companions beside live citation <a> tags.
 * Reads docs/source-archives.json (Wayback first, archive.today fallback). Idempotent.
 *
 *   node scripts/inject_archive_companions.js
 */

var fs = require("fs");
var path = require("path");
var archives = require("../assets/source-archives.js");

var root = path.join(__dirname, "..");
/* Pages are written in content/; scripts/site/build.js turns them into the site. */
var pages = path.join(root, "content");
var catalog = JSON.parse(fs.readFileSync(path.join(root, "docs", "source-archives.json"), "utf8"));

fs.readdirSync(pages)
  .filter(function (name) {
    return name.endsWith(".html");
  })
  .forEach(function (name) {
    var file = path.join(pages, name);
    var raw = fs.readFileSync(file, "utf8");
    var result = archives.injectIntoHtml(raw, catalog);
    if (result.added) {
      fs.writeFileSync(file, result.html);
    }
    process.stdout.write(name + ": +" + result.added + "\n");
  });

"use strict";
/* Small HTML helpers. No dependencies: the live pages are plain, balanced HTML. */

const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;

/** Return the outer HTML of the element whose opening tag starts at index i. */
function elementAt(html, i) {
  const open = /^<([a-zA-Z][\w-]*)\b[^>]*>/.exec(html.slice(i, i + 4000));
  if (!open) return "";
  const tag = open[1];
  if (VOID.test(tag)) return open[0];
  const re = new RegExp("<(/?)" + tag + "\\b[^>]*>", "gi");
  re.lastIndex = i;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(i, re.lastIndex);
  }
  return "";
}

/** First element whose opening tag contains `marker` (e.g. id="map"). */
function byMarker(html, marker, tag) {
  const at = html.indexOf(marker);
  if (at < 0) return "";
  const start = html.lastIndexOf("<" + (tag || ""), at);
  return elementAt(html, start);
}

/** The <section> that holds the heading or element with this id. */
function sectionOf(html, id) {
  const labelled = html.indexOf('aria-labelledby="' + id + '"');
  if (labelled >= 0) {
    const start = html.lastIndexOf("<", labelled);
    if (/^<section\b/.test(html.slice(start, start + 9))) return elementAt(html, start);
  }
  const at = html.indexOf('id="' + id + '"');
  if (at < 0) return "";
  return elementAt(html, html.lastIndexOf("<section", at));
}

/** Every outermost element of a tag name. */
function all(html, tag, test) {
  const out = [];
  const re = new RegExp("<" + tag + "\\b[^>]*>", "gi");
  let m;
  while ((m = re.exec(html))) {
    if (test && !test(m[0])) continue;
    const el = elementAt(html, m.index);
    if (!el) continue;
    out.push(el);
    re.lastIndex = m.index + el.length;
  }
  return out;
}

const inner = (el) => el.replace(/^<[^>]*>/, "").replace(/<\/[\w-]+>\s*$/, "");
const attr = (el, name) => {
  const m = new RegExp("^<[^>]*?\\s" + name + '="([^"]*)"').exec(el);
  return m ? m[1] : "";
};
const noArchive = (s) => s.replace(/\s*<a class="source-archive"[\s\S]*?<\/a>/g, "");
const text = (s) =>
  noArchive(s)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:?!])/g, "$1")
    .trim();
const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ids = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const num = (n) => Number(n).toLocaleString("en-US");

const MON = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** 2026-12-31 -> Dec. 31, 2026 · 2026-12 -> December 2026 · 2026 -> 2026 */
function dateLabel(iso) {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(iso || "");
  if (!m) return "";
  if (m[3]) return MON[m[2] - 1] + " " + Number(m[3]) + ", " + m[1];
  if (m[2]) return MONTHS[m[2] - 1] + " " + m[1];
  return m[1];
}

function csv(textIn) {
  const rows = [];
  let row = [], f = "", q = false;
  const t = textIn.replace(/^\uFEFF/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}

module.exports = { elementAt, byMarker, sectionOf, all, inner, attr, noArchive, text, esc, ids, num, dateLabel, csv, MON, MONTHS };

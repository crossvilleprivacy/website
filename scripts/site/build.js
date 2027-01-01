#!/usr/bin/env node
"use strict";
/*
 * Builds the public site in the repo root from content/*.html and docs/.
 *
 *   node scripts/site/build.js            build, then check links and the search log
 *
 * Hand-edited:  content/, docs/, scripts/site/*, site.css, site.js
 * Generated:    *.html in the root, stories/, data/, sitemap.xml
 */
const fs = require("fs");
const path = require("path");
const L = require("./lib.js");
const { esc, num, text, dateLabel } = L;
const { newsCard } = require("../../site.js");

const ROOT = path.join(__dirname, "..", "..");
const OUT = ROOT;
const SITE = "https://crossvilleprivacy.org/";
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const json = (f) => JSON.parse(read(f));
const warnings = [];

/* ------------------------------------------------------------------ inputs */
const OLD = {};
for (const p of ["index", "national", "tennessee", "records", "council", "cumberland", "flock", "why",
  "officials", "election", "printables", "resources", "sources", "petition"]) OLD[p] = read("content/" + p + ".html");

const T = json("docs/dossier-tallies.json");
const ARCH = json("docs/source-archives.json").archives;
const TN = json("docs/Tennessee_Flock_Index.json").records;
const Dossier = require("../../assets/dossier-lookup.js");
const Cancel = require("../../assets/cancel-lookup.js");

/* ------------------------------------------------- links: old pages -> new */
/* While a page is being put together, internal links are written old:page#id.
   The last step turns each one into a real link, so nothing can point nowhere. */
function take(page, html) {
  return html
    .replace(/(href)="#([^"]*)"/g, (m, a, id) => `${a}="old:${page}#${id}"`)
    .replace(/(href)="([a-z]+)\.html(#[^"]*)?"/g, (m, a, p, h) => (OLD[p] ? `${a}="old:${p}${h || "#"}"` : m))
    .replace(/\b(href|src|poster|data-csv-url|data-json-url|data-svg-url)="(docs|assets|printables)\//g, '$1="root:$2/')
    .replace(/\sdata-archive-skip="1"/g, "");
}

const SPECIAL = {
  "index#": "index.html", "index#top": "index.html",
  "index#recent-news": "news.html", "index#pitch": "cameras.html", "index#docs-archive": "cameras.html",
  "index#toc": "index.html#sitemap", "index#toc-full": "index.html#sitemap", "index#archives-hub": "index.html#sitemap",
  "index#proof": "cameras.html", "index#trust": "index.html#about", "index#faq-quick": "cameras.html#faq",
  "index#act-now": "act.html", "index#counter": "act.html", "index#what-can-i-do": "act.html",
  "index#action": "act.html#contacts", "index#email-template": "act.html#email", "index#august-agenda-letter": "act.html#email",
  "index#council-show-up": "act.html#show-up", "index#renewal-countdown": "act.html#show-up", "index#ask-before-renewal": "council.html#ask-before-renewal",
  "index#abuse": "tennessee.html", "index#tn-glance": "tennessee.html", "index#national-tally": "cases.html",
  "index#cancellations": "cases.html?type=exit", "index#politicians": "officials.html", "index#state-alpr": "tennessee.html#state-alpr",
  "index#records": "records.html", "index#regional": "tennessee.html#regional", "index#allies": "resources.html",
  "index#sources": "sources.html", "index#foia": "records.html#foia", "index#printables": "printables.html",
  "index#national-cases-teaser": "cases.html", "index#cumberland-act": "cumberland.html", "index#cumberland-county-track": "cumberland.html",
  "index#petition-spotlight": "petition.html", "index#network-sharing-spotlight": "records.html#network-sharing",
  "index#camera-spread": "cameras.html#camera-spread", "index#tpra-search-log": "records.html#search-log", "index#signed-contract": "records.html#signed-contract",
  "national#": "cases.html", "national#top": "cases.html", "national#toc": "cases.html", "national#databases": "cases.html",
  "national#dossier-tally": "cases.html#how-counted", "national#nationwide-misuse": "cases.html?type=misuse",
  "national#nationwide-misuse-heading": "cases.html?type=misuse", "national#misuse-lookup": "cases.html?type=misuse",
  "national#wrongful-lookup": "cases.html?type=wrongful", "national#cancellations": "cases.html?type=exit",
  "national#cancellations-section": "cases.html?type=exit", "national#cancel-lookup": "cases.html?type=exit",
  "national#sources": "sources.html", "national#camera-spread": "cases.html#camera-spread",
  "national#officials-who-ended-flock": "cases.html#officials-who-ended-flock",
  "tennessee#": "tennessee.html", "tennessee#misuse-lookup": "tennessee.html?type=misuse", "tennessee#wrongful-lookup": "tennessee.html?type=wrongful",
  "tennessee#cancel-lookup": "tennessee.html?type=exit", "tennessee#tn-watch-lookup": "tennessee.html?type=watch",
  "tennessee#tn-lookup": "tennessee.html", "tennessee#tn-tally": "tennessee.html", "tennessee#tn-glance": "tennessee.html",
  "tennessee#cancellations-section": "tennessee.html#regional",
  "records#": "records.html",
  "cumberland#meetings": "cumberland.html#commission-show-up", "cumberland#districts": "cumberland.html#find-district",
  "cumberland#commission-countdown": "cumberland.html#commission-show-up", "flock#toc-full": "flock.html", "sources#toc-full": "sources.html",
  "index#pitch-story-heading": "tennessee.html", "index#ask-hierarchy-heading": "act.html",
  "index#kyle-alpr-spotlight": "why.html#kyle-alpr", "index#eff-lmao-spotlight": "news.html", "index#nov-council-race": "election.html",
  "index#sheboygan-cancel-spotlight": "news.html",
  "national#sarasota-misuse": "cases.html?type=misuse",
  "national#sarasota-waiters": "cases.html?type=misuse",
  "national#milledgeville-misuse": "cases.html?type=misuse",
  "national#milledgeville-sellers": "cases.html?type=misuse",
  "national#goodyear-flock": "cases.html?type=misuse",
  "national#sumter-misuse": "cases.html?type=misuse&q=sumter",
  "national#sumter-almany": "cases.html?type=misuse&q=sumter",
};
const storyOf = {};            // "national#bibb-flock" -> "stories/bibb-flock.html"
const pageIds = {};            // "cameras.html" -> Set of ids
const PREFER = { index: ["cameras.html", "law.html", "act.html", "news.html", "tennessee.html"] };

function resolve(ref) {
  const [page, id = ""] = ref.split("#");
  const key = page + "#" + id;
  if (SPECIAL[key]) return SPECIAL[key];
  if (storyOf[key]) return storyOf[key];
  if (!id || id === "top" || id === "toc" || id === "on-this-page" || id === "site-contact") return page + ".html";
  const order = [page + ".html", ...(PREFER[page] || []), ...Object.keys(pageIds)];
  for (const p of order) if (pageIds[p] && pageIds[p].has(id)) return p + "#" + id;
  for (const p of ["tennessee", "national"]) if (storyOf[p + "#" + id]) return storyOf[p + "#" + id];
  warnings.push("no home for " + key);
  return page === "national" ? "cases.html" : page + ".html";
}
/* Names the source pages use for themselves, in words a reader would use. */
const plainLabels = (html) => html.split(/(<script[\s\S]*?<\/script>|<pre[\s\S]*?<\/pre>|<[^>]+>)/).map((t) => (t[0] === "<" ? t : t
  .replace(/\bHome (?:news card|news|feed|spotlight|writeup)\b/g, "News").replace(/\bDossier: (?=Flock dossier|$)/g, "More: ").replace(/\b(?:Flock dossier(?: writeup)?|dossier writeup)\b/g, "Flock page").replace(/\bCEO dossier\b/g, "section on Flock’s CEO")
  .replace(/\b(?:City Council|Officials|Records|Council) writeup\b/g, (m) => m.replace(" writeup", "")).replace(/\bwriteups\b/g, "stories").replace(/\bwriteup\b/g, "story"))).join("");
/** Finish a page: depth 0 for the root, 1 for stories/. */
function finish(html, depth) {
  const up = depth < 0 ? "/" : "../".repeat(depth);
  return plainLabels(html)
    .replace(/old:([a-z]+)(#[^"]*)?/g, (m, p, h) => up + resolve(p + (h || "#")))
    .replace(/root:(docs|assets|printables)\//g, up + "$1/")
    .replace(/@\//g, up)
    /* lines that point at sections the home page used to hold */
    .replace(/Background research and an email template are on the <a href="[^"]*">home page<\/a>\./, `The background is on the <a href="${up}cameras.html">cameras page</a>, and there is an <a href="${up}act.html">email you can send</a>.`)
    .replace(/(<a href="(?:\.\.\/)?law\.html#fourth">)home page<\/a>/g, "$1law page</a>");
}

/* ------------------------------------------------------------------ cases */
const archiveFor = (url) => {
  const a = ARCH[url] || ARCH[url.replace(/\/$/, "")] || ARCH[url + "/"];
  return a ? [a.wayback || a.archive_today || "", dateLabel((a.captured || "").slice(0, 10))] : ["", ""];
};
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
const srcs = (urls) => (urls || []).map((u) => [host(u), u, ...archiveFor(u)]);

const ACTION = {
  "Terminated": "Ended the contract", "Non-renewal": "Did not renew", "Pre-install cancel": "Canceled before install",
  "Rescinded": "Took back approval", "Paused": "Paused", "Suspended": "Suspended", "Expired": "Let it expire",
  "Removed": "Cameras removed", "Removal ordered": "Ordered removed", "Council vote": "Council vote",
  "Vendor-swap recommendation": "Recommended switching vendors",
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const now = new Date(T.as_of + "T12:00:00");
const cases = [];
for (const r of Dossier.recordsFromMisuse(json("docs/Flock_Safety_ALPR_Misuse_Master_Database.json"), now)) {
  const o = r.Outcome_Label;
  const g = r.Personnel_Convicted ? "convicted" : r.Personnel_Charged || /charged|indicted/i.test(o) ? "charged"
    : /fired|resign/i.test(o) ? "fired" : "other";
  const tags = [];
  if (/fired|resign/i.test(o)) tags.push("fired");
  if (r.Personnel_Charged || /charged|indicted/i.test(o)) tags.push("charged");
  if (r.Personnel_Convicted) tags.push("convicted");
  if (!tags.length) tags.push("other");
  cases.push({ k: "misuse", id: r.Case_ID, p: r.Agency.replace(/\s*\([A-Z]{2}\)$/, ""), s: r.State,
    d: r.Year ? r.Year + (r.Month ? "-" + String(r.Month).padStart(2, "0") : "") : "", o: cap(o), g, f: tags, u: r.Source_URLs });
}
for (const r of Dossier.recordsFromWrongful(json("docs/AI_Wrongful_Enforcement_Database.json"))) {
  const suit = /^y/i.test(r.Lawsuit);
  cases.push({ k: "wrongful", id: "ID " + r.Wrongful_ID, p: r.City, s: r.State, d: r.Year ? String(r.Year) : "",
    o: r.Technology.replace("ALPR", "Plate reader") + (r.Settlement ? " · $" + num(r.Settlement) + " settlement" : suit ? " · lawsuit filed" : ""),
    f: [r.Settlement ? "paid" : "", suit ? "suit" : "nosuit"].filter(Boolean), u: r.Source_URLs });
}
for (const r of Cancel.recordsFromDossier(json("docs/Flock_Municipal_Cancellations_Database.json"))) {
  cases.push({ k: "exit", id: r.Case_ID, p: r.Jurisdiction, s: r.State, d: r.Action_Date, o: ACTION[r.Action_Type] || r.Action_Type,
    f: [Cancel.isClearExit(r) ? "ended" : "partial"], c: r.Camera_Count || 0, r: String(r.Primary_Reasons || "").split(";").map((s) => s.trim()).filter((s) => s && !/terminat|\bvote\b/i.test(s)).join("; "), u: r.Source_URLs });
}
for (const r of TN) if (r.Kind === "watch") {
  cases.push({ k: "watch", id: "", p: r.Place, s: "TN", d: r.Date, o: r.What, f: ["watch"], w: (r.Writeup || "").slice(1), u: r.Source_URLs });
}

/* ---------------------------------------------------------------- stories */
const CASE_RE = /\b(?:FLK|ALPR|CAN)-\d{4}-\d+[A-Z]?\b/g;
const WRONG_RE = /wrongful ID (\d+)/gi;
const stories = [];
function collect(page, sectionStart, topic) {
  const sec = L.elementAt(OLD[page], OLD[page].indexOf(sectionStart));
  for (const a of L.all(sec, "article")) {
    const id = L.attr(a, "id");
    if (!id) continue;
    const h = (a.match(/<h3\b[\s\S]*?<\/h3>/) || [""])[0];
    const body = L.inner(a).replace(h, "");
    const plain = text(a);
    const cs = new Set(plain.match(CASE_RE) || []);
    for (const m of plain.matchAll(WRONG_RE)) cs.add("ID " + m[1]);
    const stories1 = { id, page, title: text(h).replace(/\s+\(/g, " ("), body, topic, cases: [...cs], order: stories.length,
      d: L.attr(a, "data-sort-date") || (body.match(/datetime="(\d{4}-\d{2}-\d{2})"/) || [])[1] || "",
      dated: !!L.attr(a, "data-sort-date"),
      link: (h.match(/href="(https?:[^"]+)"/) || body.match(/href="(https?:[^"]+)"/) || [])[1] || "" };
    if (!stories.find((s) => s.id === id)) stories.push(stories1);
    for (const inner of [id, ...L.ids(a)]) storyOf[page + "#" + inner] = storyOf[page + "#" + inner] || "stories/" + id + ".html";
  }
  return sec;
}
const secTnAbuse = collect("tennessee", '<section aria-labelledby="abuse"', "misuse");
const secTnRegional = collect("tennessee", '<section id="cancellations-section"', "tennessee");
const secNatMisuse = collect("national", '<section id="nationwide-misuse"', "misuse");
const secNatExit = collect("national", '<section id="cancellations-section"', "exit");

/* Bare aliases left between articles on the National page: aim them at the same city. */
for (const m of (secNatMisuse + secNatExit).replace(/<article\b[\s\S]*?<\/article>/g, "").matchAll(/<span id="([^"]+)" hidden>/g)) {
  const first = m[1].split("-")[0];
  const s = stories.find((x) => x.id.startsWith(first + "-")) || stories.find((x) => x.title.toLowerCase().includes(first)) || stories.find((x) => text(x.body).toLowerCase().includes(first));
  if (s && !storyOf["national#" + m[1]]) storyOf["national#" + m[1]] = "stories/" + s.id + ".html";
}

/* Kind of story: decided by the case IDs it cites, then by the section it was in. */
for (const s of stories) {
  const kinds = new Set(s.cases.map((c) => (c.startsWith("CAN") ? "exit" : c.startsWith("ID") ? "wrongful" : "misuse")));
  s.kind = kinds.has("misuse") && s.topic !== "exit" ? "misuse" : kinds.has("wrongful") && !kinds.has("exit") ? "wrongful"
    : kinds.has("exit") || s.topic === "exit" ? "exit" : "other";
}
/* Case -> story: the writeup that is most specifically about that case. */
const byCase = {};
for (const s of stories) for (const c of s.cases) {
  const cur = byCase[c];
  if (!cur || s.cases.length < cur.cases.length) byCase[c] = s;
}
const tnWriteup = {};
for (const r of TN) if (r.Writeup && storyOf["tennessee" + r.Writeup]) tnWriteup[r.Kind === "watch" ? r.Writeup.slice(1) : r.ID] = r.Writeup.slice(1);
for (const c of cases) {
  let s = byCase[c.id];
  if (c.s === "TN" && tnWriteup[c.id || c.w]) s = stories.find((x) => storyOf["tennessee#" + tnWriteup[c.id || c.w]] === "stories/" + x.id + ".html") || s;
  if (s) { c.t = s.id; (s.recs = s.recs || []).push(c); }
}
for (const c of cases) {          // "(Illinois), IL" -> "IL"
  const full = Cancel.stateName(c.s);
  if (full) c.p = c.p.replace(new RegExp("\\s*\\((?:" + full + "|" + c.s + ")\\)$|,\\s*" + full + "$"), "");
}
const caseJson = cases.map((c) => {
  const o = { k: c.k, id: c.id, p: c.p, s: c.s, d: c.d, l: dateLabel(c.d), o: c.o, f: c.f };
  if (c.t) o.t = c.t;
  else { o.u = srcs(c.u); if (c.r) o.r = c.r; }
  if (c.c) o.c = c.c;
  return o;
}).sort((a, b) => (b.d || "0").localeCompare(a.d || "0"));

/* ------------------------------------------------------------------- news */
const newsHtml = L.byMarker(OLD.index, 'class="recent-news-list"', "ul");
const news = L.all(newsHtml, "li", (t) => /data-geo=/.test(t)).map((li) => {
  const a = (li.match(/<div>\s*(<a [\s\S]*?<\/a>)/) || [])[1];
  const note = L.inner((li.match(/<span class="note">[\s\S]*?<\/span>\s*(?=<p|<\/div>)/) || ["<i></i>"])[0].trim());
  const s = L.all(li, "span", (t) => /source-cite-item/.test(t)).map((x) => {
    const u = x.match(/href="([^"]+)"[^>]*class="news-cite-outlet">([^<]+)/) || ["", "", (x.match(/<span class="news-cite-outlet">([^<]+)/) || [])[1]];
    const ar = x.match(/class="source-archive" href="([^"]+)"[\s\S]*?<time[^>]*>([^<]+)/) || [];
    return [u[2] || "", u[1] || "", ar[1] || "", (ar[2] || "").replace(/^Archived on /i, "")];
  }).filter((x) => x[0]);
  const w = [...li.matchAll(/<a href="([^"]+)" class="news-cite-writeup">([^<]+)/g)].map((m) => [m[1], m[2]]);
  let t = text(a);
  const hl = L.attr(a, "href");
  if (!s.length && /^https?:/.test(hl)) s.push([host(hl), hl, ...archiveFor(hl)]);
  if (!s.length) console.log("warn: news card has no source: " + t);
  return { i: L.attr(li, "id"), g: L.attr(li, "data-geo"), d: (li.match(/datetime="([^"]+)"/) || [])[1], up: /news-update/.test(li) ? 1 : 0,
    t, h: L.attr(a, "href"), n: note, s, w };
});
function newsTopic(x) {
  const ids = (x.t + " " + text(x.n)).match(CASE_RE) || [];
  const st = x.w.map((w) => stories.find((s) => storyOf[w[0].replace(".html", "")] === "stories/" + s.id + ".html")).find(Boolean);
  if (/wrongful ID/i.test(text(x.n))) return "wrongful";
  if (ids.length) return ids[0].startsWith("CAN") ? "exit" : "misuse";
  if (st && st.kind !== "other") return st.kind;
  if (/\b(cancel|ends?|drops?|terminat|non-renew|suspend|paus|remov)/i.test(x.t) && x.g !== "local" && !/bill|senat|lawsuit/i.test(x.t)) return "exit";
  return "other";
}
for (const x of news) { x.k = newsTopic(x); if (!x.i) delete x.i; if (!x.up) delete x.up; }
for (const li of L.all(newsHtml, "li")) { const own = L.attr(li, "id"); if (own) for (const x of L.ids(li)) if (x !== own) SPECIAL["index#" + x] = "news.html#" + own; }
const newsOut = (raw) => news.map((x) => {
  const done = (h) => (raw ? h : finish(h, 0));
  const r = (h) => done(take("index", `href="${h}"`)).slice(6, -1);
  return { ...x, l: dateLabel(x.d), h: r(x.h), n: done(take("index", x.n)), w: x.w.map(([h, l]) => [r(h), l]) };
});

/* ------------------------------------------------------ public search log */
const logRows = L.csv(read("docs/TPRA_Flock_Query_Records.csv")).slice(1).filter((r) => r.length > 4);
(function scan() {          // same rules the public file must already pass
  const caseRe = /\b\d{2}-\d{5,7}\b|\b(?:CV|NA)-[A-Za-z0-9]/i;
  const plateRe = /\b(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{5,8}\b/;
  const bad = logRows.filter((r) => !/^Officer-\d+$/.test(r[1]) || !/^(yes|no|unknown)$/.test(r[4]) || caseRe.test(r[3]) || plateRe.test(r[3]));
  if (bad.length) { console.error("STOP: the search log failed its privacy scan (" + bad.length + " rows)."); process.exit(1); }
})();
const reasons = [], rIdx = new Map();
const log = logRows.map((r) => {
  if (!rIdx.has(r[3])) { rIdx.set(r[3], reasons.length); reasons.push(r[3]); }
  const p = r[2].split("/");
  const iso = p.length === 3 ? p[2] + "-" + p[0] + "-" + p[1] : p[1] + "-" + p[0];
  return [Number(r[0]), Number(r[1].slice(8)), iso, rIdx.get(r[3]), r[4][0]];
});
const byOfficer = {}, caseFlag = { y: 0, n: 0, u: 0 };
for (const r of log) { byOfficer[r[1]] = (byOfficer[r[1]] || 0) + 1; caseFlag[r[4]]++; }
const officers = Object.entries(byOfficer).sort((a, b) => b[1] - a[1]);
const LOG = { total: log.length, officers: officers.length, top: officers[0], top5: officers.slice(0, 5).reduce((s, x) => s + x[1], 0),
  noCase: caseFlag.n, noCasePct: Math.round((caseFlag.n / log.length) * 100) };
const latest = [];
for (const r of [...log].sort((a, b) => b[2].localeCompare(a[2]) || b[0] - a[0])) {
  const why = reasons[r[3]];
  if (!why || why === "[redacted]" || r[2].length < 10 || latest.some((x) => x.why === why)) continue;
  latest.push({ when: dateLabel(r[2]), who: "Officer-" + r[1], why, c: { y: "Listed", n: "None", u: "Unknown" }[r[4]] });
  if (latest.length === 10) break;
}

/* ------------------------------------------------------------ outside searches */
const agencies = L.csv(read("docs/Crossville_Network_Searches_by_Agency.csv")).slice(1).filter((r) => r[0])
  .map((r) => [r[0].replace(/^\[DEACTIVATED\] - (.*)$/, "$1 (no longer active)"), Number(r[1])]);
const states = L.csv(read("docs/Crossville_Network_Searches_by_State.csv")).slice(1).filter((r) => r[0]).map((r) => [r[0], Number(r[1]), Number(r[2])]);
const misuseTable = L.byMarker(OLD.records, 'class="data-table network-misuse-table"', "table");
const flagged = new Set([...misuseTable.matchAll(/<th scope="row">([^<]+)/g)].map((m) => text(m[1])));
const NET = { total: agencies.reduce((s, a) => s + a[1], 0), agencies: agencies.length, flagged: flagged.size };
const misuseRows = [...misuseTable.matchAll(/<th scope="row">([^<]+)[\s\S]*?class="num">([\d,]+)[\s\S]*?<ul[^>]*>([\s\S]*?)<\/ul>/g)]
  .map((m) => ({ name: text(m[1]), n: Number(m[2].replace(/,/g, "")), cases: L.all(m[3], "li").map((x) => L.inner(x)) }));
if (misuseRows.length !== flagged.size) warnings.push("home page misuse list: read " + misuseRows.length + " of " + flagged.size + " agencies");
NET.flaggedSearches = misuseRows.reduce((s, r) => s + r.n, 0);
const plainName = (n) => n.replace(" (no longer active)", "").trim();
for (const f of flagged) if (!agencies.some((a) => plainName(a[0]) === f)) warnings.push("flagged agency not in CSV: " + f);

/* ------------------------------------------------------------------ pages */
const STATE = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
const STATE_BY_LENGTH = Object.keys(STATE).sort((a, b) => STATE[b].length - STATE[a].length);
/* The last code in the name is the state. "SD" after another code means school district. */
const stateOf = (n) => {
  const c = (n.match(/\b[A-Z]{2}\b/g) || []).filter((x) => STATE[x]);
  if (c.length > 1 && c[c.length - 1] === "SD") c.pop();
  return c.pop() || STATE_BY_LENGTH.find((x) => n.includes(STATE[x])) || "";
};
const byState = {};
for (const a of agencies) { a.st = stateOf(a[0]); const t = byState[a.st] = byState[a.st] || [0, 0]; t[0]++; t[1] += a[1]; }
for (const s of states) {
  const code = Object.keys(STATE).find((c) => STATE[c] === s[0]) || "", t = byState[code] || [0, 0];
  if (t[0] !== s[1] || t[1] !== s[2]) warnings.push("state totals differ from the state CSV: " + s.join(", ") + " here " + t.join(", "));
}
const agencyStates = states.map((s) => [Object.keys(STATE).find((c) => STATE[c] === s[0]), s[0], s[1]]).filter((s) => s[0] && s[2]).sort((a, b) => a[1].localeCompare(b[1]));
const ctx = { agencyStates, OLD, L, take, T, TN, ROOT, cases, stories, news, newsCard, newsOut, LOG, officers, latest, NET, misuseRows, agencies, states, flagged,
  secTnAbuse, secTnRegional, secNatMisuse, secNatExit, storyOf, byCase, srcs, warnings };
const pages = require("./pages.js")(ctx);

for (const [name, p] of Object.entries(pages)) pageIds[name] = new Set(L.ids(p.html));
for (const r of json("docs/Election_2026_Scorecard.json").records) pageIds["election.html"].add("score-" + r.Slug); // rows drawn by the page's script
pageIds["news.html"] = new Set([...pageIds["news.html"], ...news.map((x) => x.i).filter(Boolean)]);

/* Nothing is ever deleted here. Files left from an older build are listed at the end. */
const written = new Set();
fs.mkdirSync(path.join(OUT, "stories"), { recursive: true });
fs.mkdirSync(path.join(OUT, "data", "moved"), { recursive: true });
const write = (f, s) => { written.add(f); fs.writeFileSync(path.join(OUT, f), s); };

/* Long reference pages: each boxed topic folds under its heading. The id stays on the box, so links still land. */
function fold(html) {
  let out = "", i = 0;
  const re = /<(?:article|div)\b[^>]*class="(?:panel|case)[^"]*"[^>]*>/g;
  for (let m; (m = re.exec(html));) {
    const box = L.elementAt(html, m.index), h = box.match(/^<[^>]*>\s*((?:<div class="tag">[^<]*<\/div>\s*)?)(<h3\b[\s\S]*?<\/h3>)/);
    if (!h || text(box).length < 500) continue;
    const close = box.match(/<\/[a-z]+>\s*$/)[0];
    out += html.slice(i, m.index) + m[0].replace(/class="/, 'class="folds ') + "<details><summary>" + L.noArchive(h[2]) + "</summary>" + h[1] + box.slice(h[0].length, -close.length) + "</details>" + close;
    i = re.lastIndex = m.index + box.length;
  }
  return out + html.slice(i);
}
for (const [name, p] of Object.entries(pages)) write(name, finish(["flock.html", "why.html", "sources.html"].includes(name) ? fold(p.html) : p.html, name === "404.html" ? -1 : 0));
const storyPage = require("./story.js")(ctx);
for (const s of stories) write("stories/" + s.id + ".html", finish(storyPage(s), 1));

write("data/news.json", JSON.stringify(newsOut()));
write("data/cases.json", JSON.stringify(caseJson));
write("data/log.json", JSON.stringify({ reasons, rows: log }));
write("data/agencies.json", JSON.stringify(agencies.map((a) => [a[0], a[1], flagged.has(plainName(a[0])) ? 1 : 0, a.st])));

/* Where each old anchor went, so old links and printed cards keep working. */
const quiet = warnings.length;
for (const p of Object.keys(OLD)) {
  const map = {};
  for (const id of new Set(L.ids(OLD[p]))) {
    const to = resolve(p + "#" + id);
    if (to !== p + ".html#" + id) map[id] = to;
  }
  write("data/moved/" + p + ".json", JSON.stringify(map));
}
const lost = [...new Set(warnings.splice(quiet))];

/* Site search index: the full text of every page section, story, case, official, speech, and records request.
   News, agencies, and the police log are searched from their own data files, so they are never out of step.
   Row: [title, link, label, text, kind]. Kinds: p page section, s story or case, o person, speech, or request. */
const find = [], flat = (s) => text(String(s || "").replace(/<(script|style|noscript|select|svg)\b[\s\S]*?<\/\1>/g, " ").replace(/<\/(p|li|td|th|h\d|div|dt|dd|summary|figcaption)>/g, " ")).replace(/\s+/g, " ").trim();
let sourceRows = [];
for (const [name, p] of Object.entries(pages)) {
  if (name === "national.html" || name === "404.html") continue;
  const main = (p.html.match(/<main[^>]*>([\s\S]*)<\/main>/) || ["", ""])[1];
  if (name === "sources.html") {
    sourceRows = L.all(main, "li").map(flat).filter((s) => s.length > 3);
    find.push([p.title, name, "Page", "bibliography citations archived copies", "p"]);
    continue;
  }
  /* Lists drawn from a data file are searched from that file instead. */
  const body = main.replace(/<table class="tbl (?:ranked|bars|log)[\s\S]*?<\/table>/g, " ").replace(/<ul class="news[\s\S]*?<\/ul>/g, " ").replace(/<tbody[\s\S]*?<\/tbody>/g, (t) => (/class="(rowbtn|flag)"|data-l="Officer"/.test(t) || ["stories.html"].includes(name) ? " " : t));
  const heads = [...body.matchAll(/<h[123]\b([^>]*)>([\s\S]*?)<\/h[123]>|<summary>([\s\S]*?)<\/summary>/g)];
  let id = "";
  heads.forEach((m, i) => {
    const title = flat(m[2] || m[3]), before = body.slice(i ? heads[i - 1].index : 0, m.index);
    const own = ((m[1] || "").match(/id="([^"]+)"/) || [])[1], near = [...before.matchAll(/<(?!input|select|label|button)[a-z]+\b[^>]*\bid="([^"]+)"/g)].pop();
    id = own || (near ? near[1] : id);
    const words = flat(body.slice(m.index + m[0].length, i + 1 < heads.length ? heads[i + 1].index : body.length));
    if (name === "stories.html") { if (!i) find.push([p.title, name, "Page", "", "p"]); return; }
    if (title) find.push([title, name + (i && id ? "#" + id : ""), i ? p.title : "Page", words, "p"]);
  });
}
for (const s of stories) find.push([s.title, "stories/" + s.id + ".html", s.cases.slice(0, 2).join(", ") || "Story", flat(s.body) + " " + s.cases.join(" "), "s"]);
for (const c of caseJson) if (!c.t) find.push([c.p + ", " + c.s + ": " + c.o, "cases.html?case=" + encodeURIComponent(c.id || c.p), c.id || "Tennessee", [c.r, STATE[c.s], (c.u || []).map((u) => u[0]).join(" ")].filter(Boolean).join(" "), "s"]);
for (const o of json("docs/Politician_Stances.json").records) {
  const w = (o.Writeup || "").match(/^([a-z]+)\.html(#.+)/);
  find.push([o.Name, w ? resolve(w[1] + w[2]) : "officials.html", o.Office, o.What + " " + (STATE[o.State] || ""), "o"]);
}
for (const o of json("docs/Election_2026_Scorecard.json").records) find.push([o.Name + ": 2026 election answer", "election.html#score-" + o.Slug, o.Office, [o.Race, o.Answer, o.Forum_Answer].filter(Boolean).join(" "), "o"]);
for (const o of json("docs/Council_Speeches_3min.json").speeches) find.push([o.title, "council.html#speech-picker", "Speech, script " + o.variant, [o.focus_note, o.opening, o.body].join(" ").replace(/\s+/g, " "), "o"]);
for (const o of json("docs/TPRA_Request_Templates.json").templates) find.push([o.title, "records.html#foia", "Records request", o.summary + " " + String(o.body).replace(/\s+/g, " "), "o"]);
write("data/search.json", JSON.stringify({ rows: find, sources: sourceRows }));
/* Nothing may be missing from search: every story, case, and official needs a row. */
{
  const have = new Set(find.map((r) => r[1])), names = new Set(find.map((r) => r[0]));
  for (const s of stories) if (!have.has("stories/" + s.id + ".html")) warnings.push("not in search: " + s.id);
  for (const c of caseJson) if (c.t ? !have.has("stories/" + c.t + ".html") : !have.has("cases.html?case=" + encodeURIComponent(c.id || c.p))) warnings.push("not in search: " + c.id);
  for (const n of Object.keys(pages)) if (n !== "national.html" && n !== "404.html" && !find.some((r) => r[1].split("#")[0] === n)) warnings.push("page not in search: " + n);
}

/* ---------------------------------------------------------------- sitemap */
{
  const row = (loc, mod) => "  <url><loc>" + SITE + loc + "</loc>" + (mod ? "<lastmod>" + mod + "</lastmod>" : "") + "</url>\n";
  const newest = news.map((x) => x.d).filter((d) => d.length === 10).sort().pop();
  write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + Object.keys(pages).filter((n) => n !== "national.html" && n !== "404.html").map((n) => row(n === "index.html" ? "" : n, { "index.html": newest, "news.html": newest, "cases.html": T.as_of }[n])).join("")
    + stories.map((s) => row("stories/" + s.id + ".html", s.dated ? s.d : "")).join("") + "</urlset>\n");
}

/* ----------------------------------------------------------------- checks */
const made = new Set([...Object.keys(pages), ...stories.map((s) => "stories/" + s.id + ".html")]);
let links = 0;
const broken = new Set();
for (const f of made) {
  const html = fs.readFileSync(path.join(OUT, f), "utf8");
  if (/(old|root):[a-z]/.test(html.replace(/https?:\S+/g, ""))) broken.add(f + " has an unfinished link");
  const dup = L.ids(html).filter((x, i, a) => a.indexOf(x) !== i);
  if (dup.length) broken.add(f + " repeats id " + [...new Set(dup)].join(", "));
  for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const u = m[1].replace(/&amp;/g, "&");
    if (/^(https?:|mailto:|tel:|sms:|data:|javascript:|$)/.test(u)) continue;
    links++;
    const [file, hash] = u.split("#");
    const target = file ? path.normalize(file[0] === "/" ? file.slice(1).split("?")[0] || "index.html" : path.join(path.dirname(f), file.split("?")[0])) : f;
    if (!fs.existsSync(path.join(OUT, decodeURIComponent(target)))) broken.add(f + " -> " + u);
    else if (hash && made.has(target)) {
      const ok = pageIds[target] ? pageIds[target].has(hash) : fs.readFileSync(path.join(OUT, target), "utf8").includes('id="' + hash + '"');
      if (!ok) broken.add(f + " -> missing #" + hash + " in " + target);
    }
  }
}
console.log(`pages ${Object.keys(pages).length} · stories ${stories.length} · news ${news.length} · cases ${cases.length} · log rows ${log.length} (scan clean) · internal links ${links}`);
if (lost.length) console.log("old anchors with no exact home (they fall back to the page): " + lost.length + "\n  " + lost.map((x) => x.replace("no home for ", "")).join("  "));
for (const w of [...new Set(warnings)]) console.log("warn: " + w);
if (broken.size) { console.log("BROKEN " + broken.size + "\n" + [...broken].slice(0, 60).join("\n")); process.exitCode = 1; }
else console.log("links OK");
const stale = ["stories", "data", "data/moved"].flatMap((d) => fs.readdirSync(path.join(OUT, d), { withFileTypes: true }).filter((e) => e.isFile()).map((e) => d + "/" + e.name)).filter((f) => !written.has(f));
if (stale.length) console.log("left over from an older build, safe to remove by hand: " + stale.join(", "));

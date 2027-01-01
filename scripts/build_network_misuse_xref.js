#!/usr/bin/env node
"use strict";
/**
 * Cross-reference Crossville's Flock network audit (agency CSV) against the
 * misuse catalog and write the highlight block into records.html between
 *   <!-- network-misuse:start --> and <!-- network-misuse:end -->.
 *
 * Re-run after editing the misuse JSON or the agency CSV:
 *   node scripts/build_network_misuse_xref.js
 *   node scripts/build_network_misuse_xref.js --check   (exit 1 if records.html is stale)
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const MISUSE = path.join(ROOT, "docs/Flock_Safety_ALPR_Misuse_Master_Database.json");
const AGENCY_CSV = path.join(ROOT, "docs/Crossville_Network_Searches_by_Agency.csv");
const RECORDS = path.join(ROOT, "content/records.html");
const WRITEUP_PAGES = ["national.html", "tennessee.html"];
const ARCHIVES = path.join(ROOT, "docs/source-archives.json");
const archiveLib = require("../assets/source-archives.js");

// Flock org names that differ from the auto-match pattern ("Place ST PD/SO").
const ORG_OVERRIDES = {
  "FLK-2026-026": ["Savannah PD - GA"],
  "FLK-2026-034": ["[DEACTIVATED] - Chandler AZ PD"],
  "FLK-2026-054": ["Colleton County SO (SC)"],
  "FLK-2026-163": ["Colleton County SO (SC)"],
  "FLK-2026-073": ["Charlotte Mecklenburg NC PD"],
  "FLK-2026-085": ["Georgia Dept. of Corrections Intelligence Unit (GA)"],
  "FLK-2026-086": ["Bibb County SO GA"],
  "FLK-2026-110": ["Indianapolis Metro PD IN"],
  "FLK-2026-143": ["[DEACTIVATED] - Macon County NC SO"],
  "FLK-2026-152": ["Village of Bloomingdale IL PD"],
  "FLK-2025-026": ["Buford City Schools GA"],
  "FLK-2026-083": ["Dekalb County SO (GA)"],
  "FLK-2026-113": ["[DEACTIVATED] - Stow MA PD"],
  "FLK-2026-166": ["Indiana State Police IN PD"],
  "FLK-2026-176": ["Jones County SO - GA"],
  "FLK-2026-178": ["Newport Beach PD CA"],
};
// Checked by hand against the agency CSV: this agency is not in it. Any other
// unmatched case stops the build, so a new case is never dropped silently.
const NOT_IN_AUDIT = new Set([
  "FLK-2020-038", // Lenexa KS
  "FLK-2023-034", // Costa Mesa CA
  "FLK-2025-022", // Columbine Valley CO
  "FLK-2025-024", // King County SO / Covington WA: contract policing, not a clean match
  "FLK-2026-068", // Hahira GA
  "FLK-2026-070", // Wrightsville Beach NC
  "FLK-2026-094", // Prairie Grove IL
  "FLK-2026-102", // Ogeechee Circuit DA GA
  "FLK-2026-116", // San Jose CA
  "FLK-2026-151", // Forest Park GA (Ohio and Illinois cities of that name are listed)
  "FLK-2026-153", // Swampscott MA
  "FLK-2026-161", // Anna IL (the Texas city is listed)
]);
// Same-place orgs the pattern catches that are different agencies.
const ORG_EXCLUDE = /\b(ISD|Public Schools|Junior College|Park District|Airport)\b/i;
// Civil-suit / false-stop rows are wrongful-enforcement stories, not personnel misuse.
const SKIP_BUCKET = /Civil Lawsuit|Documented False Stop/i;

function readCsv(file) {
  return fs
    .readFileSync(file, "utf8")
    .replace(/^﻿/, "")
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const i = line.lastIndexOf(",");
      return { name: line.slice(0, i).replace(/^"|"$/g, "").trim(), n: Number(line.slice(i + 1)) || 0 };
    });
}

const norm = (s) => s.toLowerCase().replace(/[’']/g, "").replace(/\./g, "").replace(/\s+/g, " ").trim();

function autoMatch(row, orgs) {
  const ag = row.Agency_Jurisdiction.replace(/\s*\([^)]*\)\s*$/, "");
  const hits = [];
  for (const part of ag.split(/\s*(?:\/|&)\s*/)) {
    const type = /sheriff/i.test(part) ? "so" : /police|\bpd\b/i.test(part) ? "pd" : "";
    const core = norm(
      part.replace(/(Police Department|Police Dept\.?|Sheriff['’]s (Office|Department)|Division of Police|\bPD\b|City of)/gi, "")
    );
    const st = row.State.toLowerCase();
    for (const o of orgs) {
      const n = norm(o.name);
      if (!n.startsWith(core + " ") || !n.includes(` ${st} `) || ORG_EXCLUDE.test(o.name)) continue;
      if (type && !n.includes(` ${type}`) && !(type === "pd" ? /police/ : /sheriff/).test(n)) continue;
      hits.push(o.name);
    }
  }
  return hits;
}

function displayOrg(name) {
  const inactive = /\[(inactive|deactivated)\]/i.test(name);
  const clean = name.replace(/\[(inactive|deactivated)\]\s*-?\s*/gi, "").replace(/\s+/g, " ").trim();
  return { clean, inactive };
}

function outcomeLabel(bucket) {
  return bucket
    .replace(/Terminated \/ Resigned/g, "fired or resigned")
    .replace(/Terminated/g, "fired")
    .replace(/Criminally Charged/g, "charged")
    .replace(/Internal Disciplinary Action/g, "disciplined")
    .replace(/Relieved of Duty/g, "relieved of duty")
    .replace(/Under Investigation/g, "under investigation")
    .replace(/\b(Resigned|Suspended|Sentenced|Indicted|Disciplined)\b/g, (w) => w.toLowerCase())
    .replace(/pending termination/g, "pending firing")
    .replace(/ \(count not published\)/, "");
}

function writeupAnchors() {
  const map = {};
  for (const page of WRITEUP_PAGES) {
    const html = fs.readFileSync(path.join(ROOT, "content", page), "utf8");
    const re = /<article\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g;
    let m;
    while ((m = re.exec(html))) {
      for (const id of m[2].match(/FLK-\d{4}-\d{3}/g) || []) {
        if (!map[id]) map[id] = `${page}#${m[1]}`;
      }
    }
  }
  return map;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (n) => n.toLocaleString("en-US");

function build() {
  const rows = JSON.parse(fs.readFileSync(MISUSE, "utf8")).verified_incidents;
  const orgs = readCsv(AGENCY_CSV);
  const byName = new Map(orgs.map((o) => [o.name, o]));
  const total = orgs.reduce((s, o) => s + o.n, 0);
  const anchors = writeupAnchors();

  const unplaced = [];
  const groups = new Map(); // key = cleaned agency label
  for (const r of rows) {
    if (SKIP_BUCKET.test(r.Outcome_Bucket || "")) continue;
    if (NOT_IN_AUDIT.has(r.Case_ID)) continue;
    const names = r.Case_ID in ORG_OVERRIDES ? ORG_OVERRIDES[r.Case_ID] : autoMatch(r, orgs);
    if (!names.length) unplaced.push(`${r.Case_ID} ${r.Agency_Jurisdiction} (${r.State})`);
    for (const name of names) {
      const o = byName.get(name);
      if (!o) throw new Error(`${r.Case_ID}: org not in CSV: ${name}`);
      const { clean, inactive } = displayOrg(name);
      // Fold duplicate Flock orgs for one agency (e.g. "… SO (2)").
      const key = clean.replace(/\s*\(\d+\)$/, "");
      if (!groups.has(key)) groups.set(key, { label: key, inactive: false, orgs: new Set(), n: 0, cases: [] });
      const g = groups.get(key);
      if (!g.orgs.has(name)) {
        g.orgs.add(name);
        g.n += o.n;
      }
      g.inactive = g.inactive || inactive;
      if (!g.cases.some((c) => c.Case_ID === r.Case_ID)) g.cases.push(r);
    }
    // Same-place duplicate org rows (e.g. Indian River County FL SO (2)).
  }
  if (unplaced.length) {
    console.error(
      "No Flock org matched for:\n  " +
        unplaced.join("\n  ") +
        "\nLook each one up in docs/Crossville_Network_Searches_by_Agency.csv, then add it to ORG_OVERRIDES (listed under another name) or NOT_IN_AUDIT (not listed)."
    );
    process.exit(1);
  }
  for (const g of groups.values()) {
    for (const o of orgs) {
      if (!g.orgs.has(o.name) && displayOrg(o.name).clean.replace(/\s*\(\d+\)$/, "") === g.label) {
        g.orgs.add(o.name);
        g.n += o.n;
      }
    }
  }

  const list = [...groups.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
  const sum = list.reduce((s, g) => s + g.n, 0);
  // A case can cover two agencies; count it once.
  const cases = new Set(list.flatMap((g) => g.cases.map((c) => c.Case_ID))).size;
  const states = new Set(list.flatMap((g) => g.cases.map((c) => c.State)).filter((s) => s !== "DC"));
  const hasDc = list.some((g) => g.cases.some((c) => c.State === "DC"));
  const tn = list.filter((g) => g.cases.some((c) => c.State === "TN"));

  const caseCell = (c) => {
    const w = anchors[c.Case_ID];
    const src = c.Source_URL
      ? `<a href="${esc(c.Source_URL)}" target="_blank" rel="noopener">${esc(new URL(c.Source_URL).hostname.replace(/^www\./, ""))}</a>`
      : "";
    const wl = w ? ` · <a href="${esc(w)}">writeup</a>` : "";
    return `<li>${esc(outcomeLabel(c.Outcome_Bucket))} (${c.Resolution_Year || c.Year}) · ${src}${wl} <span class="network-misuse-id">${c.Case_ID}</span></li>`;
  };

  const trs = list
    .map(
      (g) => `                <tr>
                  <th scope="row">${esc(g.label)}${g.inactive ? ' <span class="network-misuse-flag">no longer active</span>' : ""}</th>
                  <td class="num">${fmt(g.n)}</td>
                  <td><ul class="network-misuse-cases">${g.cases
                    .sort((a, b) => (b.Resolution_Year || b.Year) - (a.Resolution_Year || a.Year))
                    .map(caseCell)
                    .join("")}</ul></td>
                </tr>`
    )
    .join("\n");

  const top = list.slice(0, 3).map((g) => `${esc(g.label)} (${fmt(g.n)})`);
  const tnNames = tn.map((g) => `${esc(g.label)} (${fmt(g.n)} searches)`);
  const tnList = tnNames.length > 2 ? `${tnNames.slice(0, -1).join(", ")}, and ${tnNames[tnNames.length - 1]}` : tnNames.join(" and ");
  const tnLine = tn.length
    ? ` In Tennessee, that includes ${tnList}.`
    : "";

  build.agencyCount = list.length;
  return `<!-- network-misuse:start -->
        <h3 id="network-misuse">Agencies with misuse cases that searched Crossville’s cameras</h3>
        <p><strong>${list.length} agencies</strong> with a documented plate-reader misuse case (an employee fired, charged, resigned, suspended, disciplined, or investigated) also ran searches that included Crossville’s cameras: <strong>${fmt(sum)} searches</strong>, about ${((sum / total) * 100).toFixed(1)}% of the total. Their ${cases} cases span ${hasDc ? "Washington, D.C., and " : ""}${states.size} states. The most searches came from ${top.slice(0, -1).join(", ")}, and ${top[top.length - 1]}.${tnLine}</p>
        <p>The search counts cover every user at each agency, not the employee in the case. Nothing in the audit shows that any of those cases involved Crossville’s cameras. It does show that agencies with an employee fired, charged, or investigated over plate-reader use kept the same access to Crossville’s cameras as every other agency on the network.</p>
        <div class="audit-log-table-wrap network-misuse-wrap">
          <table class="data-table network-misuse-table">
            <caption class="visually-hidden">Agencies with documented plate-reader misuse cases and their searches that included Crossville’s Flock cameras</caption>
            <thead>
              <tr>
                <th scope="col">Agency (Flock name)</th>
                <th scope="col" class="num">Searches that included Crossville</th>
                <th scope="col">Misuse case, as reported</th>
              </tr>
            </thead>
            <tbody>
${trs}
            </tbody>
          </table>
        </div>
        <p class="note">Searches: Crossville PD network audit, April 2023 through Oct. 29, 2026. Cases: the <a href="national.html#misuse-lookup">misuse table</a>. Counts are for the agency’s whole Flock account. A charge or investigation is not a finding of guilt.</p>
        <!-- network-misuse:end -->`;
}

// Dated archive companions beside each outlet link (same output as inject_archive_companions.js).
const block = archiveLib.injectIntoHtml(build(), JSON.parse(fs.readFileSync(ARCHIVES, "utf8"))).html;
const html = fs.readFileSync(RECORDS, "utf8");
const re = /<!-- network-misuse:start -->[\s\S]*?<!-- network-misuse:end -->/;
if (!re.test(html)) {
  console.error("records.html is missing the network-misuse markers");
  process.exit(1);
}
const next = html
  .replace(re, block)
  .replace(/(<a href="#network-misuse">)\d+( agencies with)/, `$1${build.agencyCount}$2`);
if (process.argv.includes("--check")) {
  if (next !== html) {
    console.error("records.html network-misuse block is stale; run node scripts/build_network_misuse_xref.js");
    process.exit(1);
  }
  console.log("network-misuse block up to date");
} else {
  fs.writeFileSync(RECORDS, next);
  console.log("wrote records.html network-misuse block");
}

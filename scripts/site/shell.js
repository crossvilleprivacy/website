"use strict";
const { esc } = require("./lib.js");

/* Bump when site.css or site.js changes, so browsers fetch the new copy. */
const V = "24";

const MAP_URL = "https://www.google.com/maps/dir/?api=1&amp;destination=Crossville+City+Hall,+392+North+Main+Street,+Crossville,+TN+38555";

const MAIN = [["news.html", "News"], ["records.html", "Records"], ["cases.html", "Cases"], ["cameras.html", "Cameras"], ["tennessee.html", "Tennessee"], ["act.html", "Take action"]];

const ICON = {
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4"/>',
  records: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 15.5h6"/>',
  cases: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  act: '<path d="M4 20V10l8-6 8 6v10M4 20h16M9 20v-6h6v6"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.4-4.4"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

const SITEMAP = `
      <div><h2>Crossville</h2><ul>
        <li><a href="@/cameras.html">The cameras and what they cost</a></li>
        <li><a href="@/records.html">City records</a></li>
        <li><a href="@/council.html">City Council and speeches</a></li>
        <li><a href="@/election.html">2026 election answers</a></li>
        <li><a href="@/cumberland.html">Cumberland County</a></li></ul></div>
      <div><h2>Everywhere else</h2><ul>
        <li><a href="@/news.html">News</a></li>
        <li><a href="@/cases.html">National cases</a></li>
        <li><a href="@/tennessee.html">Tennessee</a></li>
        <li><a href="@/officials.html">Where officials stand</a></li></ul></div>
      <div><h2>Background</h2><ul>
        <li><a href="@/why.html">Why it matters</a></li>
        <li><a href="@/law.html">The law and the liability</a></li>
        <li><a href="@/flock.html">Flock and Axon, the companies</a></li>
        <li><a href="@/sources.html">Sources</a></li></ul></div>
      <div><h2>Do something</h2><ul>
        <li><a href="@/petition.html">Sign the petition</a></li>
        <li><a href="@/act.html">Email, call, or show up</a></li>
        <li><a href="@/printables.html">Print cards and flyers</a></li>
        <li><a href="@/records.html#foia">Request records</a></li>
        <li><a href="@/resources.html">Maps and neighbor groups</a></li></ul></div>`;

const DEADLINE = `<aside class="deadline" data-deadline aria-label="Contract deadline">
  <div class="wrap"><p><strong>The Flock contract renews for two more years unless City Council sends notice in January.</strong>
  <span>Next: work session <b data-next="work">first Tuesday, 5 PM</b>, then council <b data-next="council">second Tuesday, 6 PM</b>.</span></p>
  <a href="@/act.html">What you can do</a></div>
</aside>`;

/* Everything in the sitemap that the main menu does not already list. */
const REST = [...SITEMAP.matchAll(/<a href="@\/([^"]+)"[^>]*>[^<]*<\/a>/g)].filter((m) => !MAIN.some(([h]) => h === m[1]) && m[1] !== "petition.html").map((m) => m[0]).join("");

function shell(o) {
  const section = o.section || o.name;
  const site = "https://crossvilleprivacy.org/";
  const url = site + (o.canonical || (o.name === "index.html" ? "" : o.name));
  const crumbs = [["Home", site]].concat(o.crumb ? [[o.crumb[0], site + o.crumb[1]]] : [], o.name === "index.html" ? [] : [[o.title, url]]);
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "WebSite", "@id": site + "#website", url: site, name: "CrossvillePrivacy.org", description: "Public-records research on Flock Safety license plate cameras in Crossville and Cumberland County, Tennessee.", inLanguage: "en-US" },
    { "@type": "WebPage", "@id": url + "#webpage", url, name: o.title, description: o.desc, isPartOf: { "@id": site + "#website" }, ...(o.date ? { dateModified: o.date } : {}) },
    ...(crumbs.length > 1 ? [{ "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }] : []),
    ...(o.faq ? [{ "@type": "FAQPage", "@id": url + "#faq", mainEntity: o.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] : []),
  ] };
  const cur = (h) => (h === section ? ' aria-current="page"' : "");
  const tab = (h, n, l) => `<a href="@/${h}"${cur(h)}>${icon(n)}<span>${l}</span></a>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<script>(function(){try{var s=localStorage.getItem("crossville-theme");document.documentElement.setAttribute("data-theme",s==="light"||s==="dark"?s:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"))}catch(e){}})();</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${esc(o.title)} · CrossvillePrivacy.org</title>
<meta name="description" content="${esc(o.desc)}" />
${o.noindex ? '<meta name="robots" content="noindex" />\n' : ""}<link rel="canonical" href="${url}" />
<meta property="og:url" content="${url}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="CrossvillePrivacy.org" />
<meta property="og:title" content="${esc(o.title)}" />
<meta property="og:description" content="${esc(o.desc)}" />
<meta property="og:image" content="https://crossvilleprivacy.org/assets/hero-main-street.jpg" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="theme-color" content="#12304f" />
<meta name="referrer" content="strict-origin-when-cross-origin" />
<link rel="icon" href="root:assets/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="root:assets/apple-touch-icon.png" />
<link rel="preload" href="root:assets/fonts/figtree-700.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="@/site.css?v=${V}" />
${o.noindex ? "" : `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n`}${o.head || ""}</head>
<body data-base="@/" data-root="root:docs/" data-page="${o.name}"${o.cls ? ` class="${o.cls}"` : ""}>
<a class="skip" href="#main">Skip to the page</a>
<header class="top"><div class="wrap">
  <a class="brand" href="@/index.html"><img src="root:assets/brand-mark.png" width="28" height="28" alt="" />Crossville<span>Privacy</span></a>
  <nav class="mainnav" aria-label="Main">${MAIN.map(([h, l]) => `<a href="@/${h}"${cur(h)}>${l}</a>`).join("")}<a href="#sitemap" data-more>More</a></nav>
  <div class="tools">
    <button type="button" data-search aria-label="Search the site">${icon("search")}<span>Search</span></button>
    <button type="button" data-theme-toggle aria-label="Switch between light and dark"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>
    <a class="btn btn-primary sign" href="@/petition.html">Sign the petition</a>
    <button type="button" class="burger" data-menu aria-expanded="false" aria-controls="menu" aria-label="Menu"><i></i></button>
  </div>
</div>
<nav class="menu" id="menu" aria-label="Menu" hidden><div class="wrap">
  <div class="menu-main">${MAIN.map(([h, l]) => `<a href="@/${h}"${cur(h)}>${l}</a>`).join("")}</div>
  <a class="btn btn-primary" href="@/petition.html">Sign the petition</a>
  <div class="menu-rest">${REST}</div>
</div></nav></header>
${o.noDeadline ? "" : DEADLINE}
<main id="main">
${o.body}
</main>
<footer class="foot" id="sitemap"><div class="wrap">
  <nav class="sitemap" aria-label="Every page">${SITEMAP}
  </nav>
  <div class="fine" id="about">
    <p><strong>CrossvillePrivacy.org</strong> is independent research by Crossville residents. It is not affiliated with the City of Crossville, Crossville Police Department, Cumberland County, or Flock Safety. It is not legal advice. “Has not published” means no public city document was found. </p>
    <p><strong>Seen something?</strong> Send tips, documents, camera sightings, and corrections with a source to <a href="mailto:info@crossvilleprivacy.org">info@crossvilleprivacy.org</a>.</p>
    <p><strong>No illegal activity.</strong> This site does not condone or encourage vandalism, property damage, trespassing, or any other illegal act. Do not touch the cameras.</p>
  </div>
</div></footer>
<script src="@/site.js?v=${V}"></script>
${(o.scripts || []).join("\n")}
</body>
</html>
`;
}

const campaign = (calls) => `<script src="root:assets/campaign-ux.js"></script>
<script>(function(c){if(c){${calls.map((x) => `c.${x}(document);`).join("")}}})(window.CrossvilleCampaign);</script>`;

module.exports = { shell, MAP_URL, campaign, icon };

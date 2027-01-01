"use strict";
const { shell, MAP_URL, campaign } = require("./shell.js");

module.exports = function (ctx) {
  const { OLD, L, take, T, cases, stories, news, newsCard, newsOut, LOG, officers, latest, NET, misuseRows, agencies, agencyStates, states, storyOf } = ctx;
  const { esc, num, text, sectionOf, byMarker, inner, all, dateLabel } = L;
  const out = {};

  /* Body of an old section without its wrapper and small label. */
  const sec = (page, id, drop) => {
    let h = sectionOf(OLD[page], id);
    if (!h) { ctx.warnings.push("section missing: " + page + "#" + id); return ""; }
    const own = (/^<section\b[^>]*\sid="([^"]+)"/.exec(h) || [])[1];
    h = inner(h).trim().replace(/^<div class="wrap(?:-narrow)?"[^>]*>([\s\S]*)<\/div>$/, "$1");
    h = h.replace(/<span class="section-label">[\s\S]*?<\/span>\s*/g, "");
    for (const d of drop || []) h = h.replace(d, "");
    return `<section${own ? ` id="${own}"` : ""}>${take(page, h)}</section>`;
  };
  const toc = (items) => `<ol class="toc-list">${items.map(([id, l]) => `<li><a href="#${id}">${l}</a></li>`).join("")}</ol>`;
  const oldToc = (page) => take(page, all(byMarker(OLD[page], 'id="toc"', "nav"), "ol").join(""))
    .replace(/<li><a href="[^"]*#toc-full">[\s\S]*?<\/li>/, "").replace(new RegExp('href="old:' + page + "#", "g"), 'href="#');

  /* Reading layout: contents on the left on a desktop, folded up on a phone. */
  /* Agencies with a misuse case, for the home page. Same rows, sources, and stories as the Records table. */
  const isTn = (r) => /\bTN\b/.test(r.name);
  const agencyName = (n) => n.replace(/^(.+) ([A-Z]{2}) (PD|SO)$/, (m, place, st, kind) => place + ", " + st + (kind === "PD" ? " police" : " sheriff’s office"));
  const troubleList = (rows) => `<ul class="troublelist">${rows.map((r) => `<li><p class="who"><b>${esc(agencyName(r.name))}</b><span>${num(r.n)} searches</span></p>${r.cases.map((c) =>
    `<p class="what">${take("records", c.replace(/\s*<span class="network-misuse-id">[\s\S]*?<\/span>/, "").replace(/(<a class="source-archive"[^>]*>)[\s\S]*?<\/a>/g, "$1archived</a>").replace(">writeup</a>", ">full story</a>"))}</p>`).join("")}</li>`).join("")}</ul>`;

  const doc = (o) => {
    out[o.name] = { title: o.title, html: shell({ ...o, body: `<div class="wrap"><header class="head"><h1>${o.h1 || esc(o.title)}</h1>${o.lede ? `<p class="lede">${o.lede}</p>` : ""}</header></div>
<div class="wrap doc">
  <details class="contents" data-contents open><summary>On this page</summary>${o.toc}</details>
  <div class="prose">${o.content}</div>
</div>` }) };
  };
  const wide = (o) => { out[o.name] = { title: o.title, html: shell(o) }; };

  const cards = newsOut(true);
  const local = cards.filter((x) => x.g !== "national");
  const national = cards.filter((x) => x.g === "national");

  /* ================================================================ home */
  /* The two record tables appear on the home page and on Records. */
  const sizes = (n) => `<label class="short">Rows<select name="size">${[10, 15, 25, 50, 100].map((x) => `<option${x === n ? " selected" : ""}>${x}</option>`).join("")}</select></label>`;
  const agencyTable = (n) => `<div data-table="agencies">
      <h3 id="agencies">Every agency</h3>
      <form class="filters"><label>Search<input type="search" name="agency" placeholder="City, agency, or state" autocomplete="off" spellcheck="false" /></label>
        <label>State<select name="st"><option value="">All states</option>${agencyStates.map((s) => `<option value="${s[0]}">${s[1]} (${num(s[2])})</option>`).join("")}<option value="-">Federal or unclear</option></select></label>
        <label>Sort<select name="sort"><option value="">Most searches</option><option value="low">Fewest searches</option><option value="name">Agency, A to Z</option></select></label>
        ${sizes(n)}
        <label class="check"><input type="checkbox" name="flag" /> Only agencies with a misuse case</label>
        <button class="btn" type="reset">Clear</button></form>
      <p class="count" data-count role="status">${num(NET.agencies)} agencies, ${num(NET.total)} searches</p>
      <table class="tbl ranked"><thead><tr><th scope="col" class="n">Rank</th><th scope="col">Agency</th><th scope="col" class="n">Searches</th><th scope="col" class="n">Share</th></tr></thead><tbody>${agencies.slice(0, n).map((a, i) => `<tr><td class="n">${i + 1}</td><td>${esc(a[0])}</td><td class="n">${num(a[1])}</td><td class="n">${((a[1] / NET.total) * 100).toFixed(2)}%</td></tr>`).join("")}</tbody></table>
      <div class="pager" data-pager></div>
      <p class="note">Names are as Flock lists them. <a href="root:docs/Crossville_Network_Searches_by_Agency.csv" download>Download all agencies (CSV)</a></p>
    </div>`;
  const logFilters = (n) => `<form class="filters">
      <label>Search<input type="search" name="q" placeholder="Reason, officer, row, or hash" autocomplete="off" spellcheck="false" /></label>
      <label>Month<select name="month"><option value="">All months</option></select></label>
      <label>Officer<select name="officer"><option value="">All officers</option></select></label>
      <label>Case number<select name="case"><option value="">Any</option><option value="n">None listed</option><option value="y">Listed</option><option value="u">Unknown</option></select></label>
      <label>Sort<select name="sort"><option value="">Newest first</option><option value="old">Oldest first</option><option value="reason">Reason, A to Z</option></select></label>
      ${sizes(n)}
      <button class="btn" type="reset">Clear</button>
    </form>
    <p class="count" data-count role="status">${num(LOG.total)} lookups</p>
    <table class="tbl log"><caption class="sr">What Crossville police typed when they searched</caption><thead><tr><th scope="col">Date</th><th scope="col">Officer</th><th scope="col">Reason typed</th><th scope="col">Case number</th></tr></thead>
      <tbody>${latest.map((r) => `<tr><td data-l="Date">${r.when}</td><td data-l="Officer">${r.who}</td><td data-l="Reason">${esc(r.why)}</td><td data-l="Case number">${r.c}</td></tr>`).join("")}</tbody></table>
    <div class="pager" data-pager></div>`;
  const faq = [];
  const q = (s, a) => faq.push([s, text(a)]) && `<details><summary>${s}</summary><p>${a}</p></details>`;
  wide({
    name: "index.html", title: "Flock cameras in Crossville, Tennessee", cls: "home",
    desc: "What city records show about Crossville’s Flock license plate cameras: who searches them, what they cost, the latest news, and what residents can do.",
    body: `
<section class="lead">
  <img class="lead-photo" src="@/img/main-street.jpg" width="1600" height="1000" alt="" fetchpriority="high" />
  <div class="wrap">
  <div class="lead-text">
    <a class="plate" href="@/records.html#agencies" aria-label="${num(NET.total)} outside searches. Search every agency."><span>Crossville · Tennessee</span><b>${num(NET.total)}</b><span class="go">outside searches: see who</span></a>
    <h1>Agencies in 47 states searched Crossville’s license plate cameras ${(NET.total / 1e6).toFixed(1)} million times.</h1>
    <p>That is from the police department’s own Flock records, April 2023 through October 2026. Most searches swept thousands of camera networks at once, so a search does not mean someone was after a Crossville driver. It does mean our cameras were open to them.</p>
    <p class="credit">Main Street, Crossville. Photo: <a href="https://commons.wikimedia.org/wiki/File:Crossville-Main-Street-tn1.jpg" target="_blank" rel="noopener">Brian Stansberry</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, cropped and darkened.</p>
  </div>
  <div class="do">
    <h2 id="do">What you can do this month</h2>
    <ol class="steps">
      <li><h3><a href="@/petition.html">Sign the petition</a></h3><p>It asks council to send Flock notice and let the contract end in February.</p></li>
      <li><h3><a href="@/act.html#email">Email the council</a></h3><p>The letter is written. Copy it, add your name, and send it.</p></li>
      <li><h3><a href="@/act.html#show-up">Show up</a></h3><p>Work session <b data-next="work">first Tuesday, 5 PM</b>. Council <b data-next="council">second Tuesday, 6 PM</b>. City Hall, 392 N. Main Street. <a href="@/council.html#speech-picker">Three-minute speeches</a> are ready to read.</p></li>
    </ol>
    <a class="btn btn-primary only-phone" href="@/petition.html">Sign the petition</a>
  </div>
</div></section>

<section><div class="wrap">
  <h2 id="who-searched">Who searched our cameras</h2>
  <div class="split even">
    <figure class="netmap media-break--map" data-network-map data-csv-url="root:docs/Crossville_Network_Searches_by_State.csv">
      <img src="root:assets/network-search-heatmap.svg" width="959" height="801" loading="lazy" alt="U.S. map shaded by how many searches each state’s agencies ran on Crossville’s cameras. Georgia, Texas, Florida, and Illinois are darkest." />
      <figcaption>Darker states searched more. Gray states ran none. Choose a state to see its numbers and list its agencies.</figcaption>
    </figure>
    ${agencyTable(10)}
  </div>
  <div class="trouble">
    <h3 id="misuse-agencies">${NET.flagged} of these agencies have had a plate-reader misuse case</h3>
    <p>At each one, an employee resigned or was fired, charged, disciplined, or investigated. Together these agencies ran <b>${num(NET.flaggedSearches)}</b> searches that included Crossville’s cameras, about 1 in ${Math.round(NET.total / NET.flaggedSearches)}.</p>
    <p class="note">Search counts cover the whole agency, not the employee in the case. Nothing in the records shows that any of these cases involved Crossville’s cameras. A charge or investigation is not a finding of guilt.</p>
    <div class="split even">
      <div><h4 class="colhead">Most searches</h4>${troubleList(misuseRows.filter((r) => !isTn(r)).slice(0, 5))}</div>
      <div><h4 class="colhead">In Tennessee</h4>${troubleList(misuseRows.filter(isTn))}</div>
    </div>
    <p><a class="go" href="@/records.html#network-misuse">See all ${NET.flagged} agencies</a></p>
  </div>
</div></section>

<section class="band"><div class="wrap">
  <h2 id="city-records">From the city’s own records</h2>
  <ul class="points across">
      <li><b>${LOG.noCasePct}%</b> of Crossville police lookups list no case number. <a href="@/records.html#search-log">The log</a></li>
      <li><b>5 of ${LOG.officers}</b> officers ran half of them. High volume is not, by itself, misuse.</li>
      <li><b>$78,500</b> paid to Flock so far, in three checks. <a href="@/cameras.html#cost">The invoices</a></li>
      <li><b>Forever</b> is how long the signed contract lets Flock use Crossville’s data in aggregated form. <a href="@/records.html#signed-contract">Read it</a></li>
    </ul>
  <div data-table="log">
    <h3 id="police-searched">What our police typed when they searched</h3>
    ${logFilters(10)}
  </div>
  <p><a class="go" href="@/records.html#search-log">Charts by month and officer, and what is left out</a></p>
</div></section>

<section><div class="wrap">
  <h2>News</h2>
  <div class="split even">
    <div><h3 class="colhead">Crossville and Tennessee</h3><ul class="news">${local.slice(0, 7).map((x) => newsCard(x, "")).join("")}</ul>
      <p><a class="go" href="@/news.html?place=near">More from Tennessee</a></p></div>
    <div><h3 class="colhead">Around the country</h3><ul class="news">${national.slice(0, 7).map((x) => newsCard(x, "")).join("")}</ul>
      <p><a class="go" href="@/news.html">All ${num(news.length)} stories</a></p></div>
  </div>
  <p class="note">Headlines summarize the linked outlet. A charge, arrest, or accusation is not a finding of guilt.</p>
</div></section>

<section class="band"><div class="wrap">
  <h2>It has gone wrong in other places</h2>
  <div class="trio">
    <a href="@/cases.html?type=misuse"><b>${num(T.misuse_count)}</b><span>police misuse cases</span><small>${T.fired_count} people fired or resigned, ${T.charged_count} charged or arrested, ${T.convicted_count} convicted or sentenced. One person can be in more than one count.</small></a>
    <a href="@/cases.html?type=wrongful"><b>${num(T.wrongful_count)}</b><span>wrong stops and arrests</span><small>Plate readers or facial recognition pointed police at the wrong person. ${T.lawsuit_count} led to lawsuits.</small></a>
    <a href="@/cases.html?type=exit"><b>${num(T.clear_exits)}</b><span>cities and agencies ended Flock</span><small>Another ${T.other_cancels} paused, suspended, or changed course. ${T.tn_clear_exits} of the exits are in Tennessee.</small></a>
  </div>
  <p class="note">As of ${T.as_of_long}. A charge or arrest is not a finding of guilt.</p>
</div></section>

<section><div class="wrap">
  <div class="faq"><h2 id="short-answers">Short answers</h2>
    ${q("Do police need a warrant to use these?", `No. Plates are scanned automatically, and a search usually takes a typed reason. <a href="@/law.html#fourth">More on the law</a>`)}
    ${q("How many cameras are there?", `The contract covers 10. The police chief told council in October 2026 that seven were operating. <a href="@/cameras.html#map">Map and site list</a>`)}
    ${q("Would switching to Axon fix it?", `No. That changes the company. It does not stop the scanning. <a href="@/flock.html#not-just-flock">Cities that switched</a>`)}
    ${q("Can I cover my plate?", `No. Tennessee law prohibits it. <a href="https://law.justia.com/codes/tennessee/title-55/chapter-4/part-1/section-55-4-110/" target="_blank" rel="noopener">T.C.A. § 55-4-110</a>`)}
    ${q("“I have nothing to hide.”", `Eight common lines about these cameras, answered: <a href="@/why.html#talking-points">why it matters</a>.`)}
  </div>
</div></section>`,
    faq, scripts: ['<script src="root:assets/network-map.js" defer></script>'] });

  /* ================================================================ news */
  wide({
    name: "news.html", title: "News",
    desc: "Flock and license plate reader news from Crossville, Tennessee, and the rest of the country, newest first.",
    body: `<div class="wrap"><header class="head"><h1>News</h1><p class="lede">Crossville first if you want it, or everything at once. Newest on top.</p></header>
<form class="filters" data-news-filters>
  <label>Search<input type="search" name="q" placeholder="City, agency, or outlet" autocomplete="off" /></label>
  <label>Place<select name="place"><option value="">Everywhere</option><option value="local">Crossville</option><option value="near">Crossville and Tennessee</option><option value="national">Outside Tennessee</option></select></label>
  <label>About<select name="about"><option value="">Anything</option><option value="misuse">Police misuse</option><option value="exit">Cities leaving Flock</option><option value="wrongful">Wrong stops</option><option value="other">Laws, courts, and the company</option></select></label>
  <label>Month<select name="month"><option value="">Any month</option></select></label>
  <button class="btn" type="reset">Clear</button>
</form>
<p class="count" data-news-count role="status">${num(news.length)} stories</p>
<ul class="news long" data-news>${cards.slice(0, 40).map((x) => newsCard(x, "")).join("")}</ul>
<p><button class="btn" type="button" data-news-more hidden>Show 40 more</button></p>
<noscript><p>Turn on JavaScript to search and see older stories. <a href="@/stories.html">Every story on one page</a>.</p></noscript>
<p class="note">Headlines summarize the linked outlet. A charge, arrest, or accusation is not a finding of guilt.</p></div>` });

  /* ============================================================= records */
  const wrapTable = (h) => h;
  const misuse = byMarker(OLD.records, 'class="audit-log-table-wrap network-misuse-wrap"', "div");
  const months = [];
  const misuseIntro = OLD.records.slice(OLD.records.indexOf('<h3 id="network-misuse"'), OLD.records.indexOf('<div class="audit-log-table-wrap network-misuse-wrap"'));
  const logSection = sectionOf(OLD.records, "search-log");
  const redact = all(byMarker(logSection, 'class="redact-count-grid"', "div"), "div", (t) => /redact-count-card/.test(t))
    .map((c) => { const n = text((c.match(/class="num">([\s\S]*?)<\/span>/) || [])[1]); const l = text((c.match(/class="cap">([\s\S]*?)<\/span>/) || [])[1]); return `<li>${n} ${l.charAt(0).toLowerCase() + l.slice(1)}</li>`; }).join("");
  const correction = take("records", (logSection.match(/<p class="note"><strong>Correction[\s\S]*?<\/p>/) || [""])[0]);
  const para = (re) => take("records", (all(sectionOf(OLD.records, "network-sharing"), "p").find((p) => re.test(text(p))) || ""));

  wide({
    name: "records.html", title: "City records",
    desc: "Search Crossville’s Flock records: every agency that searched the city’s cameras, every lookup by Crossville police, the signed contract, and templates to request more.",
    body: `<div class="wrap"><header class="head"><h1>City records</h1><p class="lede">Crossville produced these files under the Tennessee Public Records Act. Search them yourself.</p></header>
<nav class="jump" aria-label="On this page"><a href="#network-sharing">Who searched our cameras</a><a href="#search-log">What our police searched</a><a href="#network-misuse">Agencies with misuse cases</a><a href="#signed-contract">The contract</a><a href="#foia">Request records</a><a href="#records">All documents</a></nav></div>

<section aria-labelledby="network-sharing"><div class="wrap">
  <h2 id="network-sharing">Who searched our cameras</h2>
  <div class="split">
    <div>
      ${para(/^Crossville PD does not keep/)}
      ${para(/^Crossville’s Flock network audit lists/)}
      ${para(/^Most of these searches/)}
    </div>
    <figure class="netmap media-break--map" data-network-map data-csv-url="root:docs/Crossville_Network_Searches_by_State.csv">
      <img src="root:assets/network-search-heatmap.svg" width="959" height="801" loading="lazy" alt="U.S. map shaded by how many searches each state’s agencies ran on Crossville’s cameras. Georgia, Texas, Florida, and Illinois are darkest, each with more than 1.5 million. Montana, Alaska, and Hawaii had none." />
      <figcaption>Searches by the agency’s state, April 2023 through Oct. 29, 2026. Darker states searched more, gray states not at all. Choose a state for its numbers. <a href="root:assets/network-search-heatmap.png" download>Save the map</a></figcaption>
    </figure>
  </div>
  <div class="split even tables">
    ${agencyTable(15)}
    <div data-table="states">
      <h3>Every state</h3>
      <form class="filters"><label>Search<input type="search" name="q" placeholder="State" autocomplete="off" /></label>
        <label>Sort<select name="sort"><option value="2">Most searches</option><option value="1">Most agencies</option><option value="0">State, A to Z</option></select></label>
        <p class="hint">Choose a state to list its agencies.</p>
        <button class="btn" type="reset">Clear</button></form>
      <p class="count" data-count role="status">${states.filter((s) => s[2] && !/^No state/.test(s[0])).length - 1} states and Washington, D.C. ran searches</p>
      <table class="tbl bars"><thead><tr><th scope="col">State</th><th scope="col" class="n">Agencies</th><th scope="col" class="n">Searches</th></tr></thead>
      <tbody>${states.map((s, i) => `<tr${i >= 15 ? ' hidden' : ""} data-v="${s[1]},${s[2]}"><td><span style="--w:${Math.max(0.5, (s[2] / states[0][2]) * 100).toFixed(1)}%">${/^No state/.test(s[0]) ? esc(s[0]) : `<button type="button" class="rowbtn">${esc(s[0])}</button>`}</span></td><td class="n">${num(s[1])}</td><td class="n">${num(s[2])}</td></tr>`).join("")}</tbody></table>
      <p><button class="btn" type="button" data-states-all>Show all ${states.length} rows</button></p>
      <p class="note">348,067 searches by federal, multi-state, or unclear agencies are not on the map. <a href="root:docs/Crossville_Network_Searches_by_State.csv" download>Download states (CSV)</a></p>
    </div>
  </div>
</div></section>

<section class="band" aria-labelledby="search-log"><div class="wrap">
  <h2 id="search-log">What our police searched</h2>
  <div class="split">
    <div>
      <p>Crossville police ran <strong>${num(LOG.total)} lookups</strong> from July 2023 through November 2026. ${num(LOG.noCase)} of them (${LOG.noCasePct}%) list no case number. Five of ${LOG.officers} officers ran half of them, and Officer-${LOG.top[0]} ran ${num(LOG.top[1])}, about ten times a typical officer. High volume can mean a detective, a busy assignment, or a shared login. It is not, by itself, a finding of misuse.</p>
      <p>Reasons appear as officers typed them, spelling included. Our issue is mass surveillance, not the police, so we replaced officers’ names with numbers and removed plates and case numbers. <strong>We did that. The city and the department did not.</strong></p>
    </div>
    <details class="fold"><summary>What we left out, and how to check us</summary>
      <p>So nobody can use this to find a victim, these entries show only “[redacted]” and a month:</p>
      <ul>${redact}</ul>
      <p>Any reason that names a person is hidden too. Each row carries a SHA-256 hash of the city’s original row. Choose a row to see its hash. Case number “Unknown” means the city’s export did not make it clear.</p>
      ${correction}
    </details>
  </div>
  <div data-table="log">
    <div class="logtop">
      <div class="chart"><h3>Lookups by month</h3><div class="columns" data-months></div></div>
      <div class="chart"><h3>Busiest officers</h3><div class="hbars" data-officers></div></div>
    </div>
    ${logFilters(15)}
  </div>
  <p class="note"><a href="root:docs/TPRA_Flock_Query_Records.csv" download>Download the redacted log (CSV)</a>. Other cities’ logs: <a href="https://haveibeenflocked.com/" target="_blank" rel="noopener">Have I Been Flocked</a>.</p>
  <noscript><p>Turn on JavaScript to search these tables, or download the CSV files.</p></noscript>
</div></section>

<section><div class="wrap">
  ${take("records", misuseIntro).replace("<h3 id", "<h2 id").replace("</h3>", "</h2>").replace("<p>", '<div class="prose wideprose"><p>')}</div>
  ${take("records", inner(misuse)).replace('class="data-table network-misuse-table"', 'class="tbl misusetbl"').replace(/<td>/g, '<td data-l="Case">').replace(/<td class="num">/g, '<td class="n" data-l="Searches">').replace(/class="num"/g, 'class="n"').replace(/class="visually-hidden"/g, 'class="sr"').replace(/<table class="tbl misusetbl"[\s\S]*?<\/table>/, (m) => `<div class="scrollbox" tabindex="0" role="region" aria-label="Agencies with misuse cases, scrollable list">${m}</div>`)}
</div></section>

<section class="band"><div class="wrap prose wideprose">${sec("records", "signed-contract")}</div></section>
<section><div class="wrap prose wideprose">${sec("records", "foia")}</div></section>
<section class="band"><div class="wrap prose wideprose">${sec("records", "records", [/<figure class="media-break">[\s\S]*?<\/figure>/])}</div></section>`,
    scripts: ['<script src="root:assets/network-map.js"></script>', campaign(["initTpraPicker"])] });

  /* =============================================================== cases */
  const stateName = require("../../assets/cancel-lookup.js").stateName;
  const stateOpts = [...new Set(cases.map((c) => c.s).filter(Boolean))].map((s) => [stateName(s) || s, s]).sort()
    .map(([n, s]) => `<option value="${s}">${n}</option>`).join("");
  const count = (k, st) => cases.filter((c) => c.k === k && (!st || c.s === st)).length;
  const caseApp = (st) => `<div class="cases" id="case-list" data-cases${st ? ` data-state="${st}"` : ""}>
  <div class="tabs" role="group" aria-label="Kind of case">
    <button type="button" data-type="misuse" aria-pressed="true">Police misuse <b>${count("misuse", st)}</b></button>
    <button type="button" data-type="exit" aria-pressed="false">Left or paused Flock <b>${count("exit", st)}</b></button>
    <button type="button" data-type="wrongful" aria-pressed="false">Wrong stops <b>${count("wrongful", st)}</b></button>
    ${st ? `<button type="button" data-type="watch" aria-pressed="false">Kept or undecided <b>${count("watch", st)}</b></button>` : ""}
  </div>
  <form class="filters">
    <label>Search<input type="search" name="q" placeholder="${st ? "City or county" : "City, agency, or case ID"}" autocomplete="off" /></label>
    ${st ? "" : `<label>State<select name="state"><option value="">All states</option>${stateOpts}</select></label>`}
    <label>Result<select name="result"></select></label>
    <button class="btn" type="reset">Clear</button>
  </form>
  <p class="count" data-count role="status">${count(st ? "exit" : "misuse", st)} cases</p>
  <div class="master">
    <div><ul class="rows" data-rows></ul><div class="pager" data-pager></div></div>
    <div class="pane" data-pane tabindex="-1" aria-live="polite"><p class="hintbox">Choose a case to read it here.</p></div>
  </div>
  <noscript><style>.cases > :not(noscript) { display: none; }</style><p>Turn on JavaScript to search the cases. Without it, read them by kind: <a href="@/stories.html#misuse">police misuse</a>, <a href="@/stories.html#exit">cities leaving Flock</a>, and <a href="@/stories.html#wrongful">wrong stops</a>.</p></noscript>
</div>`;

  const natExit = ctx.secNatExit;
  const pulled = take("national", byMarker(natExit, 'id="officials-who-ended-flock"', "div"));
  const howNote = take("national", (sectionOf(OLD.national, "databases").match(/<p class="dossier-tally-note">[\s\S]*?<\/p>/) || [""])[0]);
  wide({
    name: "cases.html", title: "Cases across the country",
    desc: `${T.misuse_count} police misuse cases, ${T.wrongful_count} wrong stops, and ${T.cancel_count} cities and agencies that left or paused Flock. Search by city or state.`,
    body: `<div class="wrap"><header class="head"><h1>Cases across the country</h1><p class="lede"><a href="@/cases.html?type=misuse#case-list" data-go="misuse">Officers who were fired or charged</a>, <a href="@/cases.html?type=wrongful#case-list" data-go="wrongful">drivers stopped by mistake</a>, and <a href="@/cases.html?type=exit#case-list" data-go="exit">places that quit Flock</a>. A charge or arrest is not a finding of guilt.</p></header>
${caseApp("")}
</div>
<section class="band"><div class="wrap prose wideprose" id="how-counted">
  <h2>How these are counted</h2>${howNote}
  <p class="note">Download the lists: <a href="root:docs/Flock_Safety_ALPR_Misuse_Master_Database.json">misuse</a>, <a href="root:docs/AI_Wrongful_Enforcement_Database.json">wrong stops</a>, <a href="root:docs/Flock_Municipal_Cancellations_Database.json">exits</a> (JSON). <a href="@/stories.html">Every story on one page</a>.</p>
</div></section>
<section><div class="wrap prose wideprose">${pulled}</div></section>
<section class="band"><div class="wrap prose wideprose">${sec("national", "camera-spread")}</div></section>` });

  /* =========================================================== every story */
  const listOf = (ss) => `<ul class="links">${ss.map((s) => `<li><a href="@/stories/${s.id}.html">${esc(s.title)}</a>${s.dated ? ` <small>${dateLabel(s.d)}</small>` : ""}</li>`).join("")}</ul>`;
  const groups = [["misuse", "Police misuse"], ["exit", "Cities and agencies leaving Flock"], ["wrongful", "Wrong stops"], ["other", "Laws, courts, and the company"]];
  doc({ name: "stories.html", section: "cases.html", title: "Every story", lede: "All of them on one page, newest first.",
    desc: "Every Flock and plate reader story on CrossvillePrivacy.org.",
    toc: toc(groups.map(([k, l]) => [k, l])),
    content: groups.map(([k, l]) => `<section><h2 id="${k}">${l}</h2>${listOf(stories.filter((s) => s.kind === k).sort((a, b) => b.d.localeCompare(a.d)))}</section>`).join("") });

  /* =========================================================== tennessee */
  const region = stories.filter((s) => s.page === "tennessee");
  const tnPlain = (h) => take("tennessee", inner(h).replace(/<article class="(?:panel|case)[^"]*" id=[\s\S]*?<\/article>/g, "").replace(/<span class="section-label">[\s\S]*?<\/span>/g, "")
    .trim().replace(/^<div class="wrap">([\s\S]*)<\/div>$/, "$1")).replace(/<span id="[^"]*" hidden><\/span>/g, "").replace(/<aside class="sixty-second"[\s\S]*?<\/aside>/, "");
  wide({
    name: "tennessee.html", title: "Tennessee",
    desc: "Flock in Tennessee: misuse cases, wrong stops, and which cities and counties kept it, paused it, or ended it.",
    body: `<div class="wrap"><header class="head"><h1>Tennessee</h1><p class="lede"><a href="@/tennessee.html?type=exit#case-list" data-go="exit">${T.tn_clear_exits} Tennessee cities and counties have ended Flock</a>. <a href="@/tennessee.html?type=watch#case-list" data-go="watch">Others, Crossville included, still have it</a>. Here is what happened in each place.</p></header>
<nav class="jump" aria-label="On this page"><a href="#tn-cases">Cases</a><a href="#regional">East Tennessee</a><a href="#abuse">Misuse and wrong stops</a><a href="#politicians">Officials</a><a href="#state-alpr">State laws compared</a><a href="#camera-spread">Camera map, then and now</a></nav>
<h2 id="tn-cases" class="sr">Tennessee cases</h2>
${caseApp("TN")}
</div>
<section class="band"><div class="wrap">
  <div class="prose wideprose">${tnPlain(ctx.secTnRegional)}</div>
  <h3>Every Tennessee story</h3>${listOf(region).replace('class="links"', 'class="links cols"')}
</div></section>
<section><div class="wrap prose wideprose">${tnPlain(ctx.secTnAbuse)}</div></section>
<section class="band"><div class="wrap prose wideprose">${sec("tennessee", "politicians")}</div></section>
<section><div class="wrap prose wideprose">${sec("tennessee", "state-alpr")}</div></section>
<section class="band"><div class="wrap prose wideprose">${sec("tennessee", "camera-spread")}</div></section>` });

  /* ============================================================= cameras */
  doc({ name: "cameras.html", title: "Crossville’s cameras", lede: '<a href="#overview">How the city got Flock</a>, <a href="#city-locations">where the cameras are</a>, <a href="#cost">what they cost</a>, and <a href="#not-published">what the city has not published</a>.',
    desc: "How Crossville got Flock license plate cameras, where they are, what the city pays, and answers to common questions.",
    toc: toc([["overview", "How Crossville got Flock"], ["map", "Camera map"], ["city-locations", "The 10 planned sites"], ["cost", "What it costs"], ["officials", "Who is in charge"], ["claims", "Claims and records"],
      ["solve-crime", "Does it solve crime?"], ["oversight", "Missing oversight"], ["portal", "Transparency page"], ["audit-logs", "Changed audit logs"], ["hibf", "Have I Been Flocked"], ["who-is-flock", "Who is Flock?"], ["media", "Videos"], ["faq", "Questions and answers"]]),
    content: `<ul class="keyfacts"><li><b>10</b> cameras in the contract</li><li><b>7</b> operating, the chief told council in October 2026</li><li><b>$25,000</b> paid in 2025</li><li><b>2 years</b> added if council does nothing</li></ul>`
      + ["overview", "map", "cost", "officials", "claims", "solve-crime", "oversight", "portal", "audit-logs", "hibf", "who-is-flock", "media", "faq"].map((id) => sec("index", id)).join("\n") });

  /* ================================================================= law */
  doc({ name: "law.html", title: "The law and the liability", lede: '<a href="#fourth">What the Fourth Amendment has to do with a plate reader</a>, and <a href="#liability">who pays when a stop goes wrong</a>.',
    desc: "How the Fourth Amendment applies to plate readers, and why Crossville taxpayers carry the risk.",
    toc: toc([["fourth", "The Fourth Amendment"], ["liability", "Who pays when it goes wrong"], ["not-just-flock", "If the city switches vendors"]]),
    content: ["fourth", "liability"].map((id) => sec("index", id)).join("\n") + sec("index", "not-just-flock") + `<p><a class="go" href="old:tennessee#state-alpr">How Tennessee’s law compares with other states</a></p>` });

  /* ================================================================= act */
  const actSec = sectionOf(OLD.index, "action");
  const letter = text("") || (actSec.match(/<pre class="letter-pre"[^>]*>([\s\S]*?)<\/pre>/) || [])[1];
  const letterTo = (actSec.match(/data-agenda-mailto href="([^"]+)"/) || [])[1];
  const people = all(actSec, "div", (t) => /class="contact-card"/.test(t)).join("");
  const counter = sectionOf(OLD.index, "counter");
  wide({
    name: "act.html", title: "Take action",
    desc: "Sign the petition, email Crossville City Council with a ready letter, and find the next meeting.",
    noDeadline: true,
    body: `<div class="wrap"><header class="head"><h1>Ask council to let the contract end</h1><p class="lede">Crossville’s Flock contract renews for two more years unless the city sends written notice in January. Council has not voted to send it.</p></header>
<div class="split act">
  <ol class="steps big">
    <li><h2>Sign the petition</h2><p>Residents of Crossville and Cumberland County, asking council to send the notice and take the cameras down.</p><p><a class="btn btn-primary" href="@/petition.html">Sign the petition</a></p></li>
    <li id="email"><h2>Email the council</h2><p>Copy this letter and send it from your own email. Mayor Pro-tem Fox and Councilmembers Wyatt and Kelsey have no published city email. City Hall can forward it, or use the <a href="https://crossvilletn.gov/form_citycouncilmember/" target="_blank" rel="noopener">council contact form</a>.</p>
      <p class="row"><button class="btn btn-primary" type="button" data-copy="#letter">Copy the letter</button><a class="btn" href="${letterTo}" data-mail-body="#letter">Open in my email app</a></p>
      <details class="fold"><summary>Read the letter</summary><pre id="letter">${letter}</pre></details></li>
    <li id="show-up"><h2>Show up and speak</h2><p>In person counts for more than email. You get three minutes.</p>
      <p class="row"><a class="btn btn-primary" href="@/council.html#speech-picker">Pick a speech</a><a class="btn" href="https://crossvilletn.gov/city-council/" target="_blank" rel="noopener">Register to comment</a></p></li>
    <li><h2>Tell a neighbor</h2><p class="row"><button class="btn" type="button" data-copy-link="https://crossvilleprivacy.org/petition.html">Copy the petition link</button><a class="btn" href="sms:?&amp;body=Crossville%E2%80%99s%20Flock%20camera%20contract%20renews%20in%20February%20unless%20council%20acts.%20https%3A%2F%2Fcrossvilleprivacy.org%2Fpetition.html">Text it</a><a class="btn" href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fcrossvilleprivacy.org%2Fpetition.html" target="_blank" rel="noopener">Facebook</a><a class="btn" href="@/printables.html">Print cards and flyers</a></p></li>
  </ol>
  <aside class="side">
    <section class="when"><h2>Next meetings</h2>
      <dl><dt>Work session</dt><dd data-next="work">First Tuesday, 5 PM</dd><dt>Council meeting</dt><dd data-next="council">Second Tuesday, 6 PM</dd></dl>
      <p>City Hall council chambers<br />392 North Main Street</p>
      <p class="row"><a class="btn" href="${MAP_URL}" target="_blank" rel="noopener">Directions</a></p></section>
    <section><h2>What to ask for</h2><ol><li><strong>End the contract and take the cameras down.</strong> Do not replace them with Axon or another plate reader.</li><li>If council will not: a recorded public vote before any renewal, monthly use reports, a written search policy, and a public camera map.</li></ol>
      <p><a href="@/council.html#ask-before-renewal">More questions to ask</a></p></section>
    <section><h2>Outside city limits?</h2><p>The county does not run its own cameras, as far as we can tell, but the city’s can scan you on the way in. <a href="@/cumberland.html">Find your commissioner</a>.</p></section>
  </aside>
</div></div>
<section class="band"><div class="wrap"><h2 id="contacts">Call or email city officials</h2><div class="people">${take("index", people)}</div></div></section>
<section><div class="wrap prose wideprose">${take("index", byMarker(counter, 'class="warn-box"', "div"))}<p>Other lawful ways to help: <a href="@/records.html#foia">request records</a>, or add a camera to the <a href="https://deflock.org/" target="_blank" rel="noopener">DeFlock</a> map.</p></div></section>` });

  /* ====================================================== reference pages */
  const mainOf = (page, drop) => {
    let m = OLD[page].slice(OLD[page].indexOf("<main"), OLD[page].indexOf("</main>")).replace(/^<main[^>]*>/, "");
    m = m.replace(byMarker(m, 'class="hero"', "section"), "");
    const nav = byMarker(m, 'id="toc"', "nav");
    if (nav) m = m.replace(nav, "");
    m = m.replace(/<details id="toc-full">[\s\S]*?<\/details>/, "").replace(/<span class="section-label">[\s\S]*?<\/span>\s*/g, "");
    for (const d of drop || []) m = m.replace(d, "");
    return take(page, m);
  };
  const ref = (o) => doc({ ...o, toc: o.toc || oldToc(o.page), name: o.page + ".html", content: mainOf(o.page, o.drop) });
  const run = (file, call) => `<script src="root:assets/${file}"></script>\n<script>${call}</script>`;

  ref({ page: "council", section: "act.html", title: "City Council", lede: '<a href="#members">Who sits on council</a>, <a href="#council-show-up">when they meet</a>, <a href="#oct13-council">what they have said about Flock</a>, and <a href="#speech-picker">a speech you can read</a>.',
    desc: "Crossville City Council members, meeting times, what they have said about Flock, and three-minute speeches.",
    toc: toc([["council-show-up", "Meeting times"], ["members-heading", "Council members"], ["oct13-council-heading", "October: the motion to cancel"], ["nov-ballot-heading", "Who won in November"], ["speech-picker", "Three-minute speeches"], ["ask-before-renewal", "Questions to ask"]]),
    scripts: [campaign(["initSpeechPicker", "fillCouncilMeetingNext"])] });
  ref({ page: "cumberland", section: "act.html", title: "Cumberland County", lede: "The county does not run its own plate readers, as far as we can tell. Find your commissioner and ask them to keep it that way.",
    desc: "Find your Cumberland County commissioner, commission meeting times, and what to ask about plate readers.",
    scripts: [campaign(["initDistrictFinder", "fillCommissionMeetingNext"])] });
  ref({ page: "election", section: "act.html", title: "2026 election answers", lede: "What each candidate said about Flock before the Nov. 3 vote. Not an endorsement.",
    desc: "Who won Crossville’s 2026 city election and what each candidate said about Flock.",
    scripts: [run("election-scorecard.js", "ElectionScorecard.initElectionScorecard();")] });
  ref({ page: "officials", section: "cases.html", title: "Where officials stand", lede: "Members of Congress, governors, mayors, and sheriffs on the record about Flock and plate readers.",
    desc: "Search what elected officials have said and done about Flock and license plate readers.",
    scripts: [run("politician-lookup.js", "PoliticianLookup.initPoliticianLookup();")] });
  ref({ page: "flock", section: "cameras.html", title: "Flock and Axon, the companies", lede: "What the product does, what the company tells police and councils, and why switching to Axon does not fix it.",
    desc: "What Flock’s cameras and search tools do, how the company sells them, security findings, and why switching to Axon is not a fix." });
  ref({ page: "why", section: "cameras.html", title: "Why it matters", lede: "The question is not whether today’s officials would misuse this. It is whether to build a record of everywhere residents drive, and hand it to whoever comes next.",
    desc: "Eight common arguments for plate readers, answered, and what governments have done with tools like these." });
  ref({ page: "printables", section: "act.html", title: "Print cards and flyers", lede: "Business cards, letter-size flyers, and a yard sign, ready to print.", desc: "Free printable cards, flyers, and a yard sign about Flock cameras in Crossville." });
  ref({ page: "resources", section: "act.html", title: "Maps and neighbor groups", lede: "East Tennessee groups first, then national ones, maps, and search tools.", desc: "East Tennessee privacy groups, camera maps, and search tools." });
  ref({ page: "sources", section: "records.html", title: "Sources", lede: "Every document and article cited on this site, with an archived copy.",
    desc: "Every source cited on CrossvillePrivacy.org, with archived copies." , cls: "srcpage" });
  out["sources.html"].html = out["sources.html"].html.replace('<div class="prose">', '<div class="prose" data-list-filter><form class="filters"><label>Find a source<input type="search" name="q" placeholder="Outlet, city, or topic" autocomplete="off" /></label></form><p class="count" data-count role="status"></p>');

  const pet = mainOf("petition").replace(/<h1 id="petition">[\s\S]*?<\/h1>/, "").replace(/<p class="lede">[\s\S]*?<\/p>/, "").replace(/<h2>Sign<\/h2>/, '<h2 id="sign">Sign</h2>');
  out["petition.html"] = { title: "Petition", html: shell({ name: "petition.html", section: "act.html", title: "Petition: let the Flock contract end", noDeadline: true,
    desc: "Crossville’s Flock camera contract runs out in February 2027. Ask City Council to let it end and take the cameras down.",
    body: `<div class="wrap petition"><header class="head"><h1 id="petition">Let the Flock contract end</h1><p class="lede">The contract runs out in February 2027. City staff told council at the <a href="old:council#oct6-work-session">October 6 work session</a> that invoices would not be paid past that point without a council decision. Sign to ask the Crossville City Council to let it end.</p><p class="row only-phone"><a class="btn btn-primary" href="#sign">Go to the form</a></p></header><div class="prose">${pet}</div></div>`,
    scripts: ['<script src="root:assets/petition.js" defer></script>'] }) };

  /* Old address of the National page: send each bookmark to the new place. */
  out["national.html"] = { title: "Moved", html: shell({ name: "national.html", section: "cases.html", title: "National cases", desc: "National cases are now one searchable list.", canonical: "cases.html", noindex: true,
    head: '<script>if(!location.hash)location.replace("cases.html"+location.search)</script>\n',
    body: `<div class="wrap"><header class="head"><h1>National cases</h1><p class="lede"><a href="@/cases.html">Go to the searchable list of cases</a>.</p></header></div>` }) };
  /* Shown by GitHub Pages for any address that does not exist. Its links start at the site root. */
  out["404.html"] = { title: "Page not found", html: shell({ name: "404.html", section: "", title: "Page not found", desc: "That page does not exist.", noindex: true,
    body: `<div class="wrap"><header class="head"><h1>That page is not here</h1><p class="lede">It may have moved. Search for it, or start from one of these.</p></header>
<p class="row"><button class="btn btn-primary" type="button" data-search>Search the site</button><a class="btn" href="@/index.html">Home</a><a class="btn" href="@/news.html">News</a><a class="btn" href="@/records.html">City records</a><a class="btn" href="@/cases.html">Cases</a></p></div>` }) };
  return out;
};

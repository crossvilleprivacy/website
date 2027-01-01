"use strict";
const { shell } = require("./shell.js");

const KIND = { misuse: ["Police misuse", "misuse"], wrongful: ["Wrong stops", "wrongful"], exit: ["Cities leaving Flock", "exit"], other: ["More Flock news", ""] };

module.exports = function (ctx) {
  const { L, take, stories, srcs } = ctx;
  const { esc, text, dateLabel } = L;
  const stateOf = (s) => (s.page === "tennessee" ? "TN" : s.recs && s.recs[0] ? s.recs[0].s : "");
  const byState = {};
  for (const s of stories) { const st = stateOf(s); if (st) (byState[st] = byState[st] || []).push(s); }
  const NAME = require("../../assets/cancel-lookup.js").stateName;

  return function (s) {
    const st = stateOf(s);
    const near = (byState[st] || []).filter((x) => x !== s).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 6);
    const more = near.length ? near : stories.filter((x) => x !== s && x.kind === s.kind).slice(0, 6);
    const [label, type] = KIND[s.kind];
    const recs = (s.recs || []).slice(0, 8);
    const body = take(s.page, s.body).replace(/<h4\b/g, '<h2 class="sub"').replace(/<\/h4>/g, "</h2>").replace(/<div class="tag">[\s\S]*?<\/div>/, "");
    const first = (text(body.replace(/<p class="sources">[\s\S]*$/, "")).match(/^.{0,180}\S*/) || [""])[0];
    const facts = recs.map((c) => `<dl class="facts">
        <dt>Place</dt><dd>${esc(c.p)}${c.s ? ", " + esc(c.s) : ""}</dd>
        <dt>What happened</dt><dd>${esc(c.o)}</dd>
        ${c.d ? `<dt>Latest date</dt><dd>${dateLabel(c.d)}</dd>` : ""}
        ${c.c ? `<dt>Cameras</dt><dd>${c.c}</dd>` : ""}
        ${c.r ? `<dt>Reasons given</dt><dd>${esc(c.r)}</dd>` : ""}
        ${c.id ? `<dt>Record</dt><dd><a href="@/cases.html?case=${encodeURIComponent(c.id)}">${c.id.startsWith("ID") ? "Wrongful " + c.id : c.id}</a></dd>` : ""}
      </dl>`).join("");
    return shell({
      name: "stories/" + s.id + ".html", section: s.page === "tennessee" ? "tennessee.html" : "cases.html",
      title: s.title, desc: first, crumb: s.page === "tennessee" ? ["Tennessee", "tennessee.html"] : ["Cases", "cases.html"], date: s.dated ? s.d : "",
      body: `<div class="wrap story">
  <article id="story" data-story="${s.id}">
    <p class="crumb"><a href="@/${s.page === "tennessee" ? "tennessee.html" : "cases.html" + (type ? "?type=" + type : "")}">${s.page === "tennessee" ? "Tennessee" : label}</a>${s.dated ? ` <time datetime="${s.d}">${dateLabel(s.d)}</time>` : ""}</p>
    <h1>${esc(s.title)}</h1>
    <div class="prose">${body}</div>
  </article>
  <aside class="side">
    ${facts ? `<section><h2>At a glance</h2>${facts}</section>` : ""}
    <p class="row">${s.link ? `<a class="btn" href="${s.link}" target="_blank" rel="noopener">Read the original</a>` : ""}<button class="btn" type="button" data-copy-link>Copy link</button></p>
    ${more.length ? `<section><h2>${near.length ? "More from " + esc(NAME(st) || st) : "More like this"}</h2><ul class="links">${more.map((x) => `<li><a href="@/stories/${x.id}.html">${esc(x.title)}</a></li>`).join("")}</ul></section>` : ""}
  </aside>
</div>` });
  };
};

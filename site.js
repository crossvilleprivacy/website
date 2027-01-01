/* CrossvillePrivacy.org: every page loads this one script. */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  /* Used by build.js for the first stories and by the News page for the rest. */
  function newsCard(x, up) {
    var out = /^https?:/.test(x.h);
    var fix = function (h) { return /^(https?:|mailto:|#)/.test(h) ? h : up + h; };
    var s = (x.s || []).map(function (c) {
      if (!c[1]) return "<span>" + esc(c[0]) + "</span>"; /* an email or paper record with no link */
      return '<span><a href="' + fix(c[1]) + '"' + (/^https?:/.test(c[1]) ? ' target="_blank" rel="noopener"' : "") + ">" + esc(c[0]) + "</a>" +
        (c[2] ? ' <a class="source-archive" href="' + c[2] + '" target="_blank" rel="noopener">archived ' + esc(c[3]) + "</a>" : "") + "</span>";
    }).join("");
    var w = (x.w || []).slice(0, 1).map(function (c) { return '<a class="full" href="' + fix(c[0]) + '">Full story</a>'; }).join("");
    return "<li" + (x.i ? ' id="' + x.i + '"' : "") + ' data-g="' + x.g + '"><p class="when"><time datetime="' + x.d + '">' + x.l + "</time>" +
      (x.g === "local" ? ' <b class="tagged">Crossville</b>' : x.g === "tennessee" ? ' <b class="tagged">Tennessee</b>' : "") +
      (x.up ? " <i>Update</i>" : "") + "</p>" +
      '<a class="hed" href="' + fix(x.h) + '"' + (out ? ' target="_blank" rel="noopener"' : "") + ">" + esc(x.t) + "</a>" +
      (x.n ? '<p class="sum">' + x.n + "</p>" : "") + (s || w ? '<p class="cites">' + w + s + "</p>" : "") + "</li>";
  }
  if (typeof module === "object" && module.exports) { module.exports = { newsCard: newsCard }; return; }

  var doc = document, body = doc.body, base = body.getAttribute("data-base") || "", docs = body.getAttribute("data-root");
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var fmt = function (n) { return Number(n).toLocaleString("en-US"); };
  var params = new URLSearchParams(location.search);
  var get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r; }); };
  var getJson = function (u) { return get(u).then(function (r) { return r.json(); }); };
  var later = function (fn) { var t; return function () { clearTimeout(t); t = setTimeout(fn, 140); }; };
  var wide = window.matchMedia("(min-width: 62rem)");
  /* Same length in and out, so a match position in plain() is a position in the original. */
  var plain = function (s) { return String(s).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/[\u00c0-\u024f]/g, function (c) { return c.normalize("NFD").charAt(0); }); };
  var words = function (q) { return plain(q).replace(/["“”,;]/g, " ").split(/\s+/).filter(Boolean); };
  /* A word matches from its start: "ice" finds ICE, not police. Two letters must be the whole word: GA, TN. */
  var tests = {};
  var wordTest = function (w) { return tests[w] || (tests[w] = new RegExp("(^|[^a-z0-9])" + w.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&") + (/^[a-z]{2}$/.test(w) ? "(?![a-z0-9])" : ""))); };
  var hasAll = function (hay, ws) { return ws.every(function (w) { return wordTest(w).test(hay); }); };
  function setUrl(p) {
    Object.keys(p).forEach(function (k) { if (p[k]) params.set(k, p[k]); else params.delete(k); });
    var q = params.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
  }

  /* ------------------------------------------------------- old addresses */
  function goToHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id || doc.getElementById(id)) return;
    var page = body.getAttribute("data-page");
    if (page.indexOf("/") > 0) return;
    getJson(base + "data/moved/" + page.replace(".html", ".json")).then(function (m) {
      if (m[id]) location.replace(base + m[id]);
    }).catch(function () {});
  }
  goToHash();
  window.addEventListener("hashchange", goToHash);
  /* Tables load after the browser has jumped to #section. Hold the spot until the page settles or the reader moves. */
  if (location.hash.length > 1 && window.ResizeObserver) {
    var hold = new ResizeObserver(function () { var t = doc.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); });
    var letGo = function () { hold.disconnect(); };
    hold.observe(body);
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (n) { window.addEventListener(n, letGo, { once: true, passive: true }); });
    setTimeout(letGo, 6000);
  }
  /* ------------------------------------------- folded topics on long pages */
  var folds = $$(".folds > details");
  if (folds.length) {
    var unfold = function () {
      var t = location.hash.length > 1 && doc.getElementById(decodeURIComponent(location.hash.slice(1))), d;
      if (!t) return;
      if (t.classList.contains("folds")) t.firstElementChild.open = true;
      for (d = t.closest("details"); d; d = d.parentNode.closest("details")) d.open = true;
      t.scrollIntoView();
    };
    unfold();
    window.addEventListener("hashchange", unfold);
    /* A second click on the same link does not change the address, so open it here. */
    doc.addEventListener("click", function (e) { var a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) setTimeout(unfold, 0); });
    window.addEventListener("beforeprint", function () { folds.forEach(function (d) { d.open = true; }); });
    var foldAll = doc.createElement("button"), prose = $(".doc > .prose"), after = $(":scope > .count", prose);
    foldAll.type = "button"; foldAll.className = "btn foldall"; foldAll.textContent = "Open every topic";
    foldAll.addEventListener("click", function () {
      var open = foldAll.textContent.indexOf("Open") === 0;
      folds.forEach(function (d) { d.open = open; });
      foldAll.textContent = open ? "Close every topic" : "Open every topic";
    });
    prose.insertBefore(foldAll, after ? after.nextSibling : prose.firstChild);
  }
  /* Wide written tables become stacked rows on a phone; each cell needs its column name. */
  $$(".prose table:not(.tbl)").forEach(function (t) {
    var heads = $$("thead th", t).map(function (h) { return h.textContent.trim(); });
    if (heads.length < 3) return;
    t.classList.add("stack");
    $$("tbody tr", t).forEach(function (r) { $$("th,td", r).forEach(function (c, i) { c.setAttribute("data-l", heads[i] || ""); }); });
  });

  /* --------------------------------------------------------------- theme */
  $("[data-theme-toggle]").addEventListener("click", function () {
    var t = doc.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    doc.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("crossville-theme", t); } catch (e) {}
  });

  /* ------------------------------------------------------- next meetings */
  function nth(y, m, n) { return new Date(y, m, 1 + ((9 - new Date(y, m, 1).getDay()) % 7) + (n - 1) * 7); }
  function nextMeeting(n, hour) {
    var now = new Date();
    for (var i = 0; i < 3; i++) {
      var d = nth(now.getFullYear(), now.getMonth() + i, n);
      d.setHours(hour);
      if (d.getTime() > now.getTime() - 36e5) return d;
    }
  }
  var meet = { work: [1, 17, "5 PM"], council: [2, 18, "6 PM"] };
  $$("[data-next]").forEach(function (el) {
    var m = meet[el.getAttribute("data-next")], d = nextMeeting(m[0], m[1]);
    if (d) el.textContent = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + ", " + m[2];
  });
  var strip = $("[data-deadline]");
  if (strip && Date.now() > new Date(2027, 1, 1).getTime()) strip.hidden = true; // the January window has closed

  /* ------------------------------------------------------ copy and share */
  function copied(btn, text) {
    var was = btn.textContent;
    var say = function (t) { btn.textContent = t; setTimeout(function () { btn.textContent = was; }, 1800); };
    if (!navigator.clipboard) return say("Select the text to copy it");
    navigator.clipboard.writeText(text).then(function () { say("Copied"); }, function () { say("Could not copy"); });
  }
  doc.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy-link],[data-copy],[data-more],[data-search],[data-show-all],button.video-facade");
    if (!b) return;
    if (b.hasAttribute("data-copy-link")) copied(b, b.getAttribute("data-copy-link") || location.href.split("#")[0]);
    else if (b.hasAttribute("data-copy")) copied(b, $(b.getAttribute("data-copy")).textContent);
    else if (b.hasAttribute("data-more")) { if (openMore()) e.preventDefault(); }
    else if (b.hasAttribute("data-search")) openSearch();
    else if (b.hasAttribute("data-show-all")) {
      var box = b.closest("[data-fold-table],[data-table],section");
      $$("[data-extra]", box).forEach(function (r) { r.hidden = false; });
      b.parentNode.remove();
    } else play(b);
  });
  $$("[data-mail-body]").forEach(function (a) {
    a.href += "&body=" + encodeURIComponent($(a.getAttribute("data-mail-body")).textContent);
  });

  /* -------------------------------------------------------------- videos */
  function play(b) {
    var y = b.getAttribute("data-youtube-id"), r = b.getAttribute("data-rumble-id");
    if (!y && !r) return;
    var f = doc.createElement("iframe");
    f.src = y ? "https://www.youtube-nocookie.com/embed/" + y + "?autoplay=1&rel=0" : "https://rumble.com/embed/" + r + "/";
    f.title = b.getAttribute("data-youtube-title") || b.getAttribute("data-rumble-title") || "Video";
    f.allow = "autoplay; encrypted-media; picture-in-picture";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    b.replaceWith(f);
  }
  $$("button.video-facade[data-youtube-id]").forEach(function (b) {
    if ($("img", b)) return;
    var i = new Image();
    i.loading = "lazy"; i.alt = ""; i.referrerPolicy = "no-referrer"; i.className = "video-poster-thumb";
    i.src = "https://i.ytimg.com/vi/" + b.getAttribute("data-youtube-id") + "/hqdefault.jpg";
    b.prepend(i);
  });

  /* ------------------------------------------------------------- dialogs */
  function dialog(cls, label) {
    var d = doc.createElement("dialog");
    if (!d.showModal) return null;
    d.className = cls; d.setAttribute("aria-label", label);
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-close]") || e.target.closest("a[href]")) d.close(); });
    body.appendChild(d);
    return d;
  }
  /* ---------------------------------------------------------- phone menu */
  var burger = $("[data-menu]"), menu = $("#menu");
  function setMenu(open) {
    if (menu.hidden === !open) return;
    menu.hidden = !open;
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Close the menu" : "Menu");
    doc.documentElement.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { setMenu(menu.hidden); });
  doc.addEventListener("click", function (e) { if (!menu.hidden && (e.target.closest("#menu a") || !e.target.closest(".top"))) setMenu(false); });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); burger.focus(); } });
  window.matchMedia("(min-width: 70rem)").addEventListener("change", function () { setMenu(false); });

  var STATES = {};
  "ALalabama|AKalaska|AZarizona|ARarkansas|CAcalifornia|COcolorado|CTconnecticut|DEdelaware|DCdistrict of columbia|FLflorida|GAgeorgia|HIhawaii|IDidaho|ILillinois|INindiana|IAiowa|KSkansas|KYkentucky|LAlouisiana|MEmaine|MDmaryland|MAmassachusetts|MImichigan|MNminnesota|MSmississippi|MOmissouri|MTmontana|NEnebraska|NVnevada|NHnew hampshire|NJnew jersey|NMnew mexico|NYnew york|NCnorth carolina|NDnorth dakota|OHohio|OKoklahoma|ORoregon|PApennsylvania|RIrhode island|SCsouth carolina|SDsouth dakota|TNtennessee|TXtexas|UTutah|VTvermont|VAvirginia|WAwashington|WVwest virginia|WIwisconsin|WYwyoming".split("|").forEach(function (s) { STATES[s.slice(0, 2)] = s.slice(2); });
  var more, search;
  function openMore() {
    if (!more) {
      more = dialog("sheet", "Every page");
      if (!more) return false;
      more.innerHTML = '<div class="dialogtop"><h2>Every page</h2><button class="btn" type="button" data-close>Close</button></div><nav class="sitemap">' + $(".foot .sitemap").innerHTML + "</nav>";
    }
    more.showModal();
    return true;
  }
  function openSearch() {
    if (!search) {
      search = dialog("sheet searchbox", "Search the site");
      if (!search) return;
      search.innerHTML = '<div class="dialogtop"><input type="search" aria-label="Search the site" placeholder="City, agency, person, case ID, or topic" autocomplete="off" spellcheck="false" /><button class="btn" type="button" data-close>Close</button></div><p class="count" role="status"></p><div class="found"></div>';
      var inp = $("input", search), out = $(".found", search), say = $(".count", search), D = {}, open = {}, vocab;
      var load = function (k, f, ready) {
        return getJson(base + "data/" + f).then(function (d) { D[k] = ready(d); draw(); }, function () { D[k] = []; D.bad = true; draw(); });
      };
      var mark = function (s, ws) {
        var p = plain(s), cuts = [];
        ws.forEach(function (w) { var re = new RegExp(wordTest(w).source, "g"), m; while ((m = re.exec(p))) { var a = m.index + m[1].length; cuts.push([a, a + w.length]); re.lastIndex = a + w.length; } });
        cuts.sort(function (a, b) { return a[0] - b[0]; });
        var at = 0, h = "";
        cuts.forEach(function (c) { if (c[0] < at) return; h += esc(s.slice(at, c[0])) + "<mark>" + esc(s.slice(c[0], c[1])) + "</mark>"; at = c[1]; });
        return h + esc(s.slice(at));
      };
      /* A line of the text around the first matched word. */
      var snip = function (r, ws) {
        var at = -1;
        ws.forEach(function (w) { var m = wordTest(w).exec(r.body); if (m && !wordTest(w).test(r.head) && (at < 0 || m.index < at)) at = m.index; });
        if (at < 0) return "";
        var a = Math.max(0, at - 50), s = r[3].slice(a, at + 110);
        if (a) s = s.replace(/^\S*\s/, "");
        if (at + 110 < r[3].length) s = s.replace(/\s\S*$/, "") + " …";
        return '<span class="snip">' + (a ? "… " : "") + mark(s, ws) + "</span>";
      };
      /* "How much does it cost?" means "cost". */
      var FILL = " a an and any are at be been can could did do does for from get has have how i if in is it its many me much my of on or our should so that the their them there they this to us was we were what when where which who whose why will with would you your ";
      var ask = function (q) {
        var all = words(q.replace(/[?!]/g, " ")).map(function (w) { return w.replace(/^[.'(]+|[.'):]+$/g, ""); }).filter(Boolean), few = all.filter(function (w) { return FILL.indexOf(" " + w + " ") < 0; });
        return few.length ? few : all;
      };
      var hunt = function (ws) {
        var phrase = ws.join(" "), R = { p: [], s: [], o: [], news: [], ag: [], log: 0, src: 0 };
        (D.site || []).forEach(function (r) {
          var t = hasAll(r.head, ws);
          if (!t && !hasAll(r.head + " " + r.body, ws)) return;
          R[r[4]].push([(t ? 0 : 1000) + (t ? r.head.indexOf(phrase) >= 0 ? 0 : 200 : r.body.indexOf(phrase) >= 0 ? 0 : 200) + (r[2] === "Page" ? -100 : 0) + Math.min(99, r[0].length / 3), r]);
        });
        ["p", "s", "o"].forEach(function (k) { R[k].sort(function (a, b) { return a[0] - b[0]; }); });
        R.news = (D.news || []).filter(function (x) { return hasAll(x.hay, ws); });
        R.ag = (D.ag || []).filter(function (a) { return hasAll(a.hay, ws); });
        if (D.log) { var hit = D.log.low.map(function (t) { return hasAll(t, ws); }); var off = /officer/.test(phrase); D.log.rows.forEach(function (r) { if (hit[r[3]] || (off && hasAll(D.log.low[r[3]] + " officer-" + r[1] + ".", ws))) R.log++; }); }
        R.src = (D.src || []).filter(function (t) { return hasAll(t, ws); }).length;
        R.n = R.p.length + R.s.length + R.o.length + R.news.length + R.ag.length + R.log + R.src;
        return R;
      };
      /* No results: try the word without its ending, then the closest spelling used on the site. */
      var near1 = function (a, b, max) {
        if (Math.abs(a.length - b.length) > max) return 9;
        var prev = [], i, j;
        for (j = 0; j <= b.length; j++) prev[j] = j;
        for (i = 1; i <= a.length; i++) { var row = [i], low = i; for (j = 1; j <= b.length; j++) { row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); low = Math.min(low, row[j]); } if (low > max) return 9; prev = row; }
        return prev[b.length];
      };
      var repair = function (ws) {
        if (!vocab) {
          vocab = {};
          var eat = function (t) { (t.match(/[a-z]{4,}/g) || []).forEach(function (w) { vocab[w] = (vocab[w] || 0) + 1; }); };
          D.site.forEach(function (r) { eat(r.head); eat(r.body); }); D.news.forEach(function (x) { eat(x.hay); }); D.ag.forEach(function (a) { eat(a.hay); }); D.log.low.forEach(eat);
        }
        var all = Object.keys(vocab);
        return ws.map(function (w) {
          if (w.length < 4 || /\d/.test(w) || all.some(function (v) { return v.indexOf(w) === 0; })) return w;
          var stem = w.replace(/(ations?|lations?|ings?|ed|es|s)$/, "");
          if (stem.length > 3 && all.some(function (v) { return v.indexOf(stem) === 0; })) return stem;
          var max = w.length > 7 ? 2 : 1, best = w, d = 9;
          all.forEach(function (v) { var x = near1(w, v, max); if (x < d || (x === d && x < 9 && vocab[v] > vocab[best])) { d = x; best = v; } });
          return best;
        });
      };
      var part = function (key, name, total, items, more) {
        return total ? '<section><h3>' + name + " <small>" + fmt(total) + "</small></h3>" + (items.length ? '<ul class="links">' + items.join("") + "</ul>" : "") + (more || "") + "</section>" : "";
      };
      var group = function (key, name, list, ws, n) {
        var k = open[key] ? 200 : n;
        return part(key, name, list.length, list.slice(0, k).map(function (h) { var r = h[1]; return '<li><a href="' + base + esc(r[1]) + '">' + mark(r[0], ws) + "</a> <small>" + esc(r[2]) + "</small>" + snip(r, ws) + "</li>"; }),
          list.length > k && !open[key] ? '<p><button class="btn" type="button" data-more-of="' + key + '">Show ' + (list.length > 200 ? "200 of " : "all ") + fmt(list.length) + "</button></p>" : "");
      };
      var goTo = function (href, label) { return '<p><a class="go" href="' + base + href + '">' + label + "</a></p>"; };
      var draw = function () {
        var ws = ask(inp.value);
        out.innerHTML = ""; say.textContent = "";
        if (!ws.length) return;
        var ready = D.site && D.news && D.ag && D.log, R = hunt(ws), fixed = "";
        if (!R.n && !ready) { say.textContent = "Searching"; return; }
        if (!R.n && !D.bad) { var ws2 = repair(ws); if (ws2.join() !== ws.join()) { var R2 = hunt(ws2); if (R2.n) { fixed = "Nothing for “" + inp.value.trim() + "”. Showing “" + ws2.join(" ") + "”: "; ws = ws2; R = R2; } } }
        var q = encodeURIComponent(ws.join(" "));
        say.textContent = (R.n ? fixed + fmt(R.n) + (R.n === 1 ? " result" : " results") : "Nothing found. Try one word, such as a city or an agency.") + (D.bad ? " Part of the search did not load. Reload the page to search everything." : "");
        /* Groups with a match in a title come first, then groups that only mention the words. */
        var top = function (list) { return list.length && list[0][0] < 1000 ? 0 : 1; };
        var parts = [[top(R.p), group("p", "Pages", R.p, ws, 5)], [top(R.s), group("s", "Stories and cases", R.s, ws, 6)],
          [R.news.some(function (x) { return hasAll(plain(x.t), ws); }) ? 0 : 1, part("news", "News", R.news.length, R.news.slice(0, 5).map(function (x) { var w = x.w && x.w[0], h = w ? w[0] : x.h, off = /^https?:/.test(h); return '<li><a href="' + (off ? esc(h) : base + esc(h)) + '"' + (off ? ' target="_blank" rel="noopener"' : "") + ">" + mark(x.t, ws) + "</a> <small>" + x.l + "</small></li>"; }), goTo("news.html?q=" + q, R.news.length > 5 ? "All " + fmt(R.news.length) + " news stories" : "See in News"))],
          [0, part("ag", "Agencies that searched our cameras", R.ag.length, R.ag.slice(0, 5).map(function (a) { return '<li><a href="' + base + "records.html?agency=" + encodeURIComponent(a[0]) + '#agencies">' + mark(a[0], ws) + "</a> <small>" + fmt(a[1]) + " searches</small></li>"; }), R.ag.length > 5 ? goTo("records.html?agency=" + q + "#agencies", "All " + fmt(R.ag.length) + " agencies") : "")],
          [0, part("log", "Crossville police lookups", R.log, [], goTo("records.html?log=" + q + "#search-log", "See " + (R.log === 1 ? "the lookup" : "all " + fmt(R.log)) + (R.log === 1 ? "" : " lookups")))],
          [top(R.o), group("o", "Officials, speeches, and records requests", R.o, ws, 5)],
          [2, part("src", "Sources", R.src, [], goTo("sources.html?q=" + q, "See " + fmt(R.src) + (R.src === 1 ? " cited source" : " cited sources")))]];
        out.innerHTML = parts.map(function (x, i) { return [x[0] * 10 + i, x[1]]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }).join("");
      };
      inp.addEventListener("input", later(function () { open = {}; draw(); search.scrollTop = 0; }));
      out.addEventListener("click", function (e) { var b = e.target.closest("[data-more-of]"); if (b) { open[b.getAttribute("data-more-of")] = true; draw(); } });
      load("site", "search.json", function (d) { D.src = d.sources.map(plain); d.rows.forEach(function (r) { r.head = plain(r[0] + " " + r[2]); r.body = plain(r[3]); }); return d.rows; });
      load("news", "news.json", function (d) { d.forEach(function (x) { x.hay = plain(x.t + " " + (x.g === "local" ? "Crossville " : "") + x.n.replace(/<[^>]+>/g, " ") + " " + x.s.map(function (s) { return s[0]; }).join(" ") + " " + x.l); }); return d; });
      load("ag", "agencies.json", function (d) { d.forEach(function (a) { a.hay = plain(a[0]) + " " + (STATES[a[3]] || ""); }); return d; });
      load("log", "log.json", function (d) { d.low = d.reasons.map(plain); return d; });
    }
    search.showModal();
    $("input", search).focus();
  }
  doc.addEventListener("keydown", function (e) {
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(doc.activeElement.tagName)) { e.preventDefault(); openSearch(); }
  });

  /* ---------------------------------------------------- contents (phones) */
  var contents = $("[data-contents]");
  if (contents) {
    if (!wide.matches) contents.open = false;
    contents.addEventListener("click", function (e) { if (e.target.closest("a") && !wide.matches) contents.open = false; });
    var links = $$('a[href^="#"]', contents), seen = {};
    var io = window.IntersectionObserver && new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var on = links.filter(function (a) { return seen[a.hash.slice(1)]; })[0];
      if (on) links.forEach(function (a) { a.classList.toggle("on", a === on); });
    }, { rootMargin: "-10% 0px -60% 0px" });
    if (io) links.forEach(function (a) { var t = doc.getElementById(a.hash.slice(1)); if (t) io.observe(t); });
  }

  /* --------------------------------------------------- long table folding */
  $$("[data-fold-table]").forEach(function (box) {
    var n = Number(box.getAttribute("data-fold-table"));
    $$("tbody tr", box).forEach(function (r, i) { if (i >= n) { r.hidden = true; r.setAttribute("data-extra", ""); } });
  });
  $$("[data-list-filter]").forEach(function (box) {
    var items = $$("li", box).map(function (li) { return [li, li.textContent.toLowerCase()]; }), inp = $("input", box), say = $("[data-count]", box);
    var groups = $$(".panel", box);
    items.forEach(function (i) { i[1] = plain(i[1]); });
    $("form", box).addEventListener("submit", function (e) { e.preventDefault(); });
    var sift = function () {
      var ws = words(inp.value), n = 0;
      items.forEach(function (i) { var ok = hasAll(i[1], ws); i[0].hidden = !ok; if (ok) n++; });
      groups.forEach(function (g) {
        g.hidden = ws.length > 0 && !$("li:not([hidden])", g);
        if (g.classList.contains("folds")) g.firstElementChild.open = ws.length > 0;
      });
      say.textContent = ws.length ? fmt(n) + (n === 1 ? " match" : " matches") : "";
    };
    inp.addEventListener("input", later(sift));
    if (params.get("q")) { inp.value = params.get("q"); sift(); }
  });

  /* ------------------------------------------------------- pager (shared) */
  function pager(el, page, pages, go) {
    el.innerHTML = "";
    if (pages < 2) return;
    [["Previous", page - 1], ["Next", page + 1]].forEach(function (b, i) {
      var x = doc.createElement("button");
      x.type = "button"; x.className = "btn"; x.textContent = b[0];
      x.disabled = b[1] < 0 || b[1] >= pages;
      x.addEventListener("click", function () { go(b[1]); });
      el.appendChild(x);
      if (!i) { var s = doc.createElement("span"); s.textContent = "Page " + fmt(page + 1) + " of " + fmt(pages); el.appendChild(s); }
    });
  }
  function watchForm(form, fn) {
    form.addEventListener("submit", function (e) { e.preventDefault(); fn(); });
    form.addEventListener("input", later(fn));
    form.addEventListener("reset", function () { setTimeout(fn, 0); });
  }
  function keepInView(el) { if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" }); }
  var failed = "This did not load. Check your connection and reload the page.";

  /* ---------------------------------------------------------------- news */
  var feed = $("[data-news]");
  if (feed) {
    var nf = $("[data-news-filters]"), moreNews = $("[data-news-more]"), nc = $("[data-news-count]");
    getJson(base + "data/news.json").then(function (all) {
      var months = {}, shown = 40, list = all;
      all.forEach(function (x) { months[x.d.slice(0, 7)] = (months[x.d.slice(0, 7)] || 0) + 1; x.hay = (x.t + " " + (x.g === "local" ? "Crossville " : "") + x.n.replace(/<[^>]+>/g, " ") + " " + x.s.map(function (s) { return s[0]; }).join(" ") + " " + x.l); x.hay = plain(x.hay); });
      Object.keys(months).sort().reverse().forEach(function (m) {
        var p = m.split("-"), o = new Option(new Date(p[0], p[1] - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" }) + " (" + months[m] + ")", m);
        nf.elements.month.add(o);
      });
      ["q", "place", "about", "month"].forEach(function (k) { if (params.get(k)) nf.elements[k].value = params.get(k); });
      var draw = function (first) {
        if (!first) shown = 40;
        var f = nf.elements, ws = words(f.q.value), pl = f.place.value;
        list = all.filter(function (x) {
          return (!pl || x.g === pl || (pl === "near" && x.g !== "national")) && (!f.about.value || x.k === f.about.value) &&
            (!f.month.value || x.d.slice(0, 7) === f.month.value) && hasAll(x.hay, ws);
        });
        paint();
        if (!first) setUrl({ q: f.q.value, place: pl, about: f.about.value, month: f.month.value });
      };
      var paint = function () {
        feed.innerHTML = list.slice(0, shown).map(function (x) { return newsCard(x, base); }).join("");
        nc.textContent = list.length ? fmt(list.length) + (list.length === 1 ? " story" : " stories") : "No stories match. Clear a filter to see more.";
        moreNews.hidden = shown >= list.length;
      };
      var id = location.hash.slice(1), at = all.findIndex(function (x) { return id && x.i === id; });
      if (at >= 40) shown = at + 10;
      if (at >= 0 || location.search) { draw(true); if (at >= 0) doc.getElementById(id).scrollIntoView(); }
      else moreNews.hidden = false;
      moreNews.addEventListener("click", function () {
        var from = shown; shown += 40; paint();
        var next = feed.children[from]; if (next) $(".hed", next).focus({ preventScroll: true });
      });
      watchForm(nf, function () { draw(); });
    }).catch(function () { nc.textContent = "The newest stories are below. " + failed; });
  }

  /* Record tables are big. On the home page they load when the reader gets close. */
  function near(el, fn) {
    if (!window.IntersectionObserver || body.getAttribute("data-page") !== "index.html") return fn();
    var io2 = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io2.disconnect(); fn(); } }, { rootMargin: "900px 0px" });
    io2.observe(el);
  }
  /* ------------------------------------------------------------ agencies */
  var ag = $('[data-table="agencies"]');
  if (ag) near(ag, function () {
    getJson(base + "data/agencies.json").then(function (all) {
      var form = $("form", ag), page = 0, total = 0, f = form.elements, stName = {};
      $$("option", f.st).forEach(function (o) { stName[o.value] = o.textContent.replace(/ \(.*/, "").toLowerCase(); });
      all.forEach(function (a, i) { a.rank = i + 1; total += a[1]; a.hay = plain(a[0]) + " " + (stName[a[3]] || ""); });
      var byName = all.slice().sort(function (a, b) { return a[0].trim().localeCompare(b[0].trim()); }), byLow = all.slice().reverse();
      if (params.get("agency")) f.agency.value = params.get("agency");
      if (params.get("st")) f.st.value = params.get("st");
      if (params.get("flag")) f.flag.checked = true;
      if (params.get("order")) f.sort.value = params.get("order");
      var share = function () { setUrl({ agency: f.agency.value.trim(), st: f.st.value, flag: f.flag.checked ? "1" : "", order: f.sort.value }); };
      var draw = function (p) {
        page = p || 0;
        var ws = words(f.agency.value), flag = f.flag.checked, st = f.st.value, size = Number(f.size.value), sum = 0;
        var list = (f.sort.value === "name" ? byName : f.sort.value === "low" ? byLow : all).filter(function (a) {
          if ((flag && !a[2]) || (st && a[3] !== (st === "-" ? "" : st))) return false;
          var toks = a.hay;
          return hasAll(toks, ws);
        });
        list.forEach(function (a) { sum += a[1]; });
        $("[data-count]", ag).textContent = list.length ? fmt(list.length) + (list.length === 1 ? " agency, " : " agencies, ") + fmt(sum) + " searches" : "No agency by that name searched Crossville’s cameras.";
        $("tbody", ag).innerHTML = list.slice(page * size, page * size + size).map(function (a) {
          var pct = a[1] / total * 100;
          return '<tr><td class="n">' + fmt(a.rank) + "</td><td>" + esc(a[0]) + (a[2] ? ' <a class="flag" href="' + base + 'records.html#network-misuse">misuse case</a>' : "") + '</td><td class="n">' + fmt(a[1]) + '</td><td class="n">' + (pct < 0.01 ? "under 0.01" : pct.toFixed(2)) + "%</td></tr>";
        }).join("");
        pager($("[data-pager]", ag), page, Math.ceil(list.length / size), draw);
      };
      draw();
      watchForm(form, function () { draw(); share(); });
      /* Choosing a state on the map lists that state's agencies. */
      doc.addEventListener("click", function (e) {
        var s = e.target.closest && e.target.closest(".network-map-state"); if (!s) return;
        var n = s.getAttribute("data-state").toLowerCase(), code = Object.keys(stName).filter(function (k) { return k && stName[k] === n; })[0];
        if (!code) return;
        f.st.value = f.st.value === code ? "" : code; f.agency.value = "";
        draw(); share();
      });
    }).catch(function () { $("[data-count]", ag).textContent = failed; });
  });

  /* -------------------------------------------------------------- states */
  var stb = $('[data-table="states"]');
  if (stb) {
    var sf = $("form", stb), sAll = $("[data-states-all]", stb), sCount = $("[data-count]", stb), sSay = sCount.textContent, sOpen = false;
    var sRows = $$("tbody tr", stb).map(function (r) { var v = r.getAttribute("data-v").split(","); return [r.cells[0].textContent.trim(), Number(v[0]), Number(v[1]), r]; });
    var drawStates = function () {
      var k = Number(sf.elements.sort.value), ws = words(sf.elements.q.value), n = 0;
      sRows.sort(function (a, b) { return k ? b[k] - a[k] : a[0].localeCompare(b[0]); }).forEach(function (r) {
        var ok = hasAll(r[0].toLowerCase(), ws);
        if (ok) n++;
        r[3].hidden = !ok || (!sOpen && n > 15);
        r[3].parentNode.appendChild(r[3]);
      });
      sAll.parentNode.hidden = n <= 15;
      sAll.textContent = sOpen ? "Show 15 rows" : "Show all " + n + " rows";
      sCount.textContent = ws.length ? (n ? fmt(n) + (n === 1 ? " match" : " matches") : "No state by that name.") : sSay;
    };
    watchForm(sf, drawStates);
    sAll.addEventListener("click", function () { sOpen = !sOpen; drawStates(); });
    $("tbody", stb).addEventListener("click", function (e) {
      var b = e.target.closest(".rowbtn"), pick = ag && $("form", ag).elements.st; if (!b) return;
      var o = $$("option", pick).filter(function (x) { return x.textContent.replace(/ \(.*/, "") === b.textContent; })[0];
      if (!o) return;
      pick.value = o.value; pick.dispatchEvent(new Event("input", { bubbles: true }));
      if (!wide.matches) $("#agencies").scrollIntoView();
    });
  }

  /* ---------------------------------------------------------- search log */
  var lg = $('[data-table="log"]');
  if (lg) near(lg, function () {
    getJson(base + "data/log.json").then(function (d) {
      var form = $("form", lg), rows = d.rows, reasons = d.reasons, low = reasons.map(plain), size = 15, page = 0, hashes;
      var loadHashes = function () {
        return hashes || (hashes = get(docs + "TPRA_Flock_Query_Records.csv").then(function (r) { return r.text(); }).then(function (t) {
          var m = {}; t.split(/\r?\n/).forEach(function (l) { var a = l.match(/^(\d+),.*,([0-9a-f]{64})$/); if (a) m[a[1]] = a[2]; }); return m;
        }));
      };
      if (params.get("log")) form.elements.q.value = params.get("log");
      rows.sort(function (a, b) { return a[2] < b[2] ? 1 : a[2] > b[2] ? -1 : b[0] - a[0]; });
      var oldest = rows.slice().reverse(), shown = function (r) { return low[r[3]] && low[r[3]][0] !== "["; }, byReason = rows.filter(shown).sort(function (a, b) { return low[a[3]].localeCompare(low[b[3]]); }).concat(rows.filter(function (r) { return !shown(r); }));
      var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      var when = function (s) { var p = s.split("-"); return p[2] ? MON[p[1] - 1].slice(0, 3) + " " + Number(p[2]) + ", " + p[0] : MON[p[1] - 1].slice(0, 3) + " " + p[0]; };
      var flag = { y: "Listed", n: "None", u: "Unknown" };
      var months = {}, offs = {};
      rows.forEach(function (r) { var m = r[2].slice(0, 7); months[m] = (months[m] || 0) + 1; offs[r[1]] = (offs[r[1]] || 0) + 1; });
      var mk = Object.keys(months).sort(), ok = Object.keys(offs).sort(function (a, b) { return offs[b] - offs[a]; });
      var mLabel = function (m) { return MON[m.slice(5) - 1] + " " + m.slice(0, 4); };
      mk.slice().reverse().forEach(function (m) { form.elements.month.add(new Option(mLabel(m) + " (" + fmt(months[m]) + ")", m)); });
      ok.slice().sort(function (a, b) { return a - b; }).forEach(function (o) { form.elements.officer.add(new Option("Officer-" + o + " (" + fmt(offs[o]) + ")", o)); });

      var top = Math.max.apply(null, mk.map(function (m) { return months[m]; }));
      var mBox = $("[data-months]", lg), oBox = $("[data-officers]", lg);
      if (mBox) {
      mBox.innerHTML = mk.map(function (m) {
        return '<button type="button" style="--m:' + Number(m.slice(5)) + '" data-m="' + m + '" aria-label="' + mLabel(m) + ": " + months[m] + ' lookups" data-tip="' + mLabel(m) + ": " + fmt(months[m]) + '"><i style="height:' + (months[m] / top * 100).toFixed(1) + '%"></i>' + (m.slice(5) === "01" || m === mk[0] ? "<span>" + m.slice(0, 4) + "</span>" : "") + "</button>";
      }).join("");
      oBox.innerHTML = ok.slice(0, 8).map(function (o) {
        return '<button type="button" data-o="' + o + '"><span>Officer-' + o + '</span><i style="--w:' + (offs[o] / offs[ok[0]] * 100).toFixed(1) + '%"></i><b>' + fmt(offs[o]) + "</b></button>";
      }).join("");
      mBox.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { var f = form.elements.month; f.value = f.value === b.dataset.m ? "" : b.dataset.m; draw(); shareLog(); } });
      oBox.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { var f = form.elements.officer; f.value = f.value === b.dataset.o ? "" : b.dataset.o; draw(); shareLog(); } });
      }

      /* The city's export lists one search several times. Show matching rows once, with a count. */
      var group = function (list) {
        var out = [];
        list.forEach(function (r) {
          var g = out[out.length - 1], k = r[1] + "|" + r[2] + "|" + r[3] + "|" + r[4];
          if (g && g.k === k) g.rows.push(r[0]); else out.push({ k: k, r: r, rows: [r[0]] });
        });
        return out;
      };
      var paint = function (list, p, groups) {
        page = p; groups = groups || group(list);
        $("[data-count]", lg).textContent = list.length ? fmt(list.length) + (list.length === 1 ? " lookup" : " lookups") : "No lookups match. Clear a filter to see more.";
        $("tbody", lg).innerHTML = groups.slice(page * size, page * size + size).map(function (g) {
          var r = g.r;
          return '<tr><td data-l="Date"><button type="button" class="rowbtn" data-row="' + g.rows.join(",") + '" aria-expanded="false">' + when(r[2]) + '</button></td><td data-l="Officer">Officer-' + r[1] + '</td><td data-l="Reason">' + (esc(reasons[r[3]]) || "<em>left blank</em>") + (g.rows.length > 1 ? ' <span class="times">' + g.rows.length + " rows</span>" : "") + '</td><td data-l="Case number">' + flag[r[4]] + "</td></tr>";
        }).join("");
        pager($("[data-pager]", lg), page, Math.ceil(groups.length / size), function (n) { paint(list, n, groups); keepInView($("table", lg)); });
        var f = form.elements;
        if (!mBox) return;
        $$("button", mBox).forEach(function (b) { b.classList.toggle("dim", !!f.month.value && b.dataset.m !== f.month.value); b.setAttribute("aria-pressed", b.dataset.m === f.month.value); });
        $$("button", oBox).forEach(function (b) { b.classList.toggle("dim", !!f.officer.value && b.dataset.o !== f.officer.value); b.setAttribute("aria-pressed", b.dataset.o === f.officer.value); });
      };
      var draw = function () {
        var f = form.elements, q = f.q.value.trim().toLowerCase(), ws = words(q);
        size = Number(f.size.value);
        var base1 = (f.sort.value === "old" ? oldest : f.sort.value === "reason" ? byReason : rows).filter(function (r) { return (!f.month.value || r[2].slice(0, 7) === f.month.value) && (!f.officer.value || String(r[1]) === f.officer.value) && (!f["case"].value || r[4] === f["case"].value); });
        if (/^[0-9a-f]{8,64}$/.test(q) && /[a-f]/.test(q)) {
          loadHashes().then(function (h) { paint(base1.filter(function (r) { return (h[r[0]] || "").indexOf(q) === 0; }), 0); });
          return;
        }
        paint(!q ? base1 : base1.filter(function (r) { return /^\d+$/.test(q) ? String(r[0]) === q : hasAll(low[r[3]] + " officer-" + r[1], ws); }), 0);
      };
      $("tbody", lg).addEventListener("click", function (e) {
        var b = e.target.closest("[data-row]"); if (!b) return;
        var tr = b.closest("tr"), n = tr.nextElementSibling;
        if (n && n.className === "detail") { n.remove(); b.setAttribute("aria-expanded", "false"); return; }
        var x = doc.createElement("tr"); x.className = "detail";
        var ids = b.dataset.row.split(",");
        x.innerHTML = '<td colspan="4">SHA-256 hash of each original row<ul></ul></td>';
        tr.after(x); b.setAttribute("aria-expanded", "true");
        $("ul", x).textContent = "Loading";
        loadHashes().then(function (h) {
          $("ul", x).innerHTML = ids.map(function (i) { return "<li>Row " + fmt(i) + " <code>" + (h[i] || "not found") + "</code></li>"; }).join("");
        }, function () { $("ul", x).textContent = failed; });
      });
      var keys = { log: "q", month: "month", officer: "officer", number: "case", sort: "sort" };
      var shareLog = function () { var p = {}; Object.keys(keys).forEach(function (k) { p[k] = form.elements[keys[k]].value.trim(); }); setUrl(p); };
      Object.keys(keys).forEach(function (k) { if (params.get(k)) form.elements[keys[k]].value = params.get(k); });
      draw();
      watchForm(form, function () { draw(); shareLog(); });
    }).catch(function () { $("[data-count]", lg).textContent = failed; });
  });

  /* --------------------------------------------------------------- cases */
  var app = $("[data-cases]");
  if (app) {
    var lock = app.getAttribute("data-state");
    getJson(base + "data/cases.json").then(function (all) {
      if (lock) all = all.filter(function (c) { return c.s === lock; });
      var form = $("form", app), rowsEl = $("[data-rows]", app), pane = $("[data-pane]", app), size = 20, page = 0, list = [], sel, type = params.get("type") || "";
      var RESULT = {
        misuse: [["", "Any result"], ["fired", "Fired or resigned"], ["charged", "Charged or arrested"], ["convicted", "Convicted or sentenced"], ["other", "Something else"]],
        exit: [["", "Any result"], ["ended", "Ended Flock"], ["partial", "Paused, suspended, or other"]],
        wrongful: [["", "Any result"], ["suit", "Lawsuit filed"], ["paid", "Settlement paid"], ["nosuit", "No lawsuit on record"]],
        watch: [["", "Any result"]]
      };
      all.forEach(function (c) { c.hay = (c.p + " " + c.s + " " + c.id + " " + c.o + " " + (c.r || "")).toLowerCase(); });
      var want = params.get("case");
      if (want) { sel = all.filter(function (c) { return c.id === want || (!c.id && c.p === want); })[0]; if (sel) type = sel.k; }
      if (!RESULT[type] || (!lock && type === "watch")) type = "misuse";
      if (lock && !params.get("type") && !want) type = "exit";
      if (params.get("q")) form.elements.q.value = params.get("q");
      if (form.elements.state && params.get("state")) form.elements.state.value = params.get("state");

      function setType(t) {
        type = t;
        $$("[data-type]", app).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.type === t); });
        var r = form.elements.result; r.innerHTML = ""; RESULT[t].forEach(function (o) { r.add(new Option(o[1], o[0])); });
        r.closest("label").hidden = RESULT[t].length < 2;
      }
      var where = function (c) { return esc(c.p) + (c.s && c.p.slice(-c.s.length - 2) !== ", " + c.s ? ", " + c.s : ""); };
      function facts(c) {
        var src = (c.u || []).map(function (s) { return '<li><a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + "</a>" + (s[2] ? ' <a class="source-archive" href="' + esc(s[2]) + '" target="_blank" rel="noopener">archived ' + s[3] + "</a>" : "") + "</li>"; }).join("");
        return '<div class="prose"><h2>' + where(c) + "</h2><p>" + esc(c.o) + (c.l ? ", " + c.l : "") + ".</p>" +
          (c.c ? "<p>Cameras: " + c.c + ".</p>" : "") + (c.r ? "<p>Reasons given: " + esc(c.r) + ".</p>" : "") +
          (src ? "<h3>Sources</h3><ul>" + src + "</ul>" : "") + '<p class="note">' + esc(c.id.indexOf("ID") === 0 ? "Wrongful " + c.id : c.id) + "</p></div>";
      }
      function show(c, li, quiet) {
        sel = c;
        $$("[aria-current]", rowsEl).forEach(function (x) { x.removeAttribute("aria-current"); });
        $$(".inline", rowsEl).forEach(function (x) { x.remove(); });
        if (li) $("a", li).setAttribute("aria-current", "true");
        if (!quiet) setUrl({ "case": c.id || c.p, type: "" });
        var put = function (html) {
          if (wide.matches) { pane.innerHTML = html; pane.scrollTop = 0; }
          else if (li) { var d = doc.createElement("div"); d.className = "inline"; d.innerHTML = html; li.appendChild(d); }
        };
        if (!c.t) return put(facts(c));
        var url = base + "stories/" + c.t + ".html";
        if (!wide.matches) { if (!quiet) location.href = url; return; }
        pane.innerHTML = '<p class="hintbox">Loading</p>';
        get(url).then(function (r) { return r.text(); }).then(function (t) {
          if (sel !== c) return;
          var a = new DOMParser().parseFromString(t, "text/html").getElementById("story");
          /* story pages sit one folder down: re-aim their relative links */
          $$("[href],[src]", a).forEach(function (n) {
            ["href", "src"].forEach(function (k) { var v = n.getAttribute(k); if (v && !/^(https?:|mailto:|tel:|#|data:)/.test(v)) n.setAttribute(k, new URL(v, new URL(url, location.href)).href); });
          });
          $$("[id]", a).forEach(function (n) { n.removeAttribute("id"); });
          put('<p class="row panetop"><a class="btn" href="' + url + '">Open full page</a></p>' + a.innerHTML.replace("<h1", "<h2").replace("</h1>", "</h2>"));
        }).catch(function () { location.href = url; });
      }
      function paint(p) {
        page = p;
        $("[data-count]", app).textContent = list.length ? fmt(list.length) + (list.length === 1 ? " case" : " cases") : "No cases match. Clear a filter to see more.";
        rowsEl.innerHTML = list.slice(page * size, page * size + size).map(function (c, i) {
          return '<li><a href="' + (c.t ? base + "stories/" + c.t + ".html" : "?case=" + encodeURIComponent(c.id || c.p)) + '" data-i="' + (page * size + i) + '"' + (c === sel ? ' aria-current="true"' : "") + "><b>" + where(c) + "</b><span>" + esc(c.o) + "</span>" + (c.l ? "<time>" + c.l + "</time>" : "") + "</a></li>";
        }).join("");
        pager($("[data-pager]", app), page, Math.ceil(list.length / size), function (n) { paint(n); keepInView(rowsEl); });
      }
      function draw(first) {
        var f = form.elements, ws = words(f.q.value), st = f.state ? f.state.value : "", res = f.result.value;
        list = all.filter(function (c) { return c.k === type && (!st || c.s === st) && (!res || c.f.indexOf(res) >= 0) && hasAll(c.hay, ws); });
        var at = first && sel ? list.indexOf(sel) : -1;
        paint(at > 0 ? Math.floor(at / size) : 0);
        if (!first) setUrl({ q: f.q.value, state: st, type: type, "case": "" });
        if (first && sel) { var a = $('[data-i="' + at + '"]', rowsEl); show(sel, a && a.parentNode, true); if (!wide.matches && a) a.scrollIntoView({ block: "center" }); }
        else if (wide.matches && list.length) show(list[0], rowsEl.firstElementChild, true);
      }
      rowsEl.addEventListener("click", function (e) {
        var a = e.target.closest("a[data-i]");
        if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        var c = list[a.dataset.i];
        if (!wide.matches && c.t) return;
        e.preventDefault();
        if (!wide.matches && $(".inline", a.parentNode)) { $(".inline", a.parentNode).remove(); return; }
        show(c, a.parentNode);
      });
      $$("[data-type]", app).forEach(function (b) { b.addEventListener("click", function () { setType(b.dataset.type); draw(); }); });
      /* The groups named in the page intro open their own list. */
      $$(".lede [data-go]").forEach(function (a) { a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault(); form.reset(); setType(a.dataset.go); draw(); app.scrollIntoView();
      }); });
      setType(type);
      draw(true);
      watchForm(form, function () { draw(); });
    }).catch(function () { $("[data-count]", app).textContent = failed; });
  }

  /* Older helpers write links as docs/... from the site root. Re-aim them here. */
  if (docs !== "docs/" && window.MutationObserver) {
    var aim = function () { $$('a[href^="docs/"],a[href^="assets/"]').forEach(function (a) { a.setAttribute("href", docs.replace(/docs\/$/, "") + a.getAttribute("href")); }); };
    new MutationObserver(later(aim)).observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
  }
})();

/**
 * Interactive state map for records.html#network-sharing.
 * Swaps the static <img> for the inline SVG and shows a cursor-following
 * popup with each state's searches and agencies. Keeps the <img> if a fetch fails.
 */
(function () {
  "use strict";

  var NUM = typeof Intl !== "undefined" ? new Intl.NumberFormat("en-US") : null;
  function fmt(n) {
    return NUM ? NUM.format(n) : String(n);
  }

  function splitCsvLine(line) {
    var out = [];
    var field = "";
    var inQuotes = false;
    for (var i = 0; i < line.length; i += 1) {
      var ch = line.charAt(i);
      if (inQuotes) {
        if (ch === '"' && line.charAt(i + 1) === '"') {
          field += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        out.push(field);
        field = "";
      } else {
        field += ch;
      }
    }
    out.push(field);
    return out;
  }

  function parseStates(text) {
    var lines = String(text || "").replace(/^﻿/, "").split(/\r?\n/).filter(Boolean);
    var byName = {};
    lines.slice(1).forEach(function (line) {
      var f = splitCsvLine(line);
      if (f.length < 3) {
        return;
      }
      byName[f[0].trim()] = {
        agencies: Number(f[1]) || 0,
        searches: Number(f[2]) || 0,
      };
    });
    return byName;
  }

  function init(fig) {
    var img = fig.querySelector("img");
    var svgUrl = fig.getAttribute("data-svg-url") || (img && img.getAttribute("src"));
    var csvUrl = fig.getAttribute("data-csv-url");
    if (!svgUrl || !csvUrl || typeof fetch !== "function") {
      return;
    }
    Promise.all([
      fetch(svgUrl).then(function (r) {
        if (!r.ok) throw new Error("svg");
        return r.text();
      }),
      fetch(csvUrl).then(function (r) {
        if (!r.ok) throw new Error("csv");
        return r.text();
      }),
    ])
      .then(function (res) {
        build(fig, img, res[0], parseStates(res[1]));
      })
      .catch(function () {
        /* keep the static image */
      });
  }

  function build(fig, img, svgText, stats) {
    var doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    var svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg") {
      return;
    }
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.setAttribute("class", "network-map-svg");
    svg.setAttribute("focusable", "false");

    var shapes = Array.prototype.slice.call(
      svg.querySelectorAll("path, circle")
    ).filter(function (el) {
      var t = el.querySelector("title");
      return t && /:\s/.test(t.textContent);
    });
    if (!shapes.length) {
      return;
    }

    // Rank among states and D.C. that ran any searches.
    var ranked = Object.keys(stats)
      .filter(function (k) {
        return stats[k].searches > 0 && !/^No state/i.test(k);
      })
      .sort(function (a, b) {
        return stats[b].searches - stats[a].searches;
      });
    var mappedTotal = ranked.reduce(function (s, k) {
      return s + stats[k].searches;
    }, 0);

    shapes.forEach(function (el) {
      var t = el.querySelector("title");
      var name = t.textContent.split(":")[0].trim();
      el.removeChild(t);
      el.setAttribute("data-state", name);
      el.classList.add("network-map-state");
    });

    var wrap = document.createElement("div");
    wrap.className = "network-map";
    wrap.appendChild(document.importNode(svg, true));
    img.replaceWith(wrap);
    fig.classList.add("is-interactive");

    var tip = document.createElement("div");
    tip.className = "network-map-tip";
    tip.setAttribute("role", "status");
    tip.hidden = true;
    document.body.appendChild(tip);

    var current = null;

    function fill(name) {
      var s = stats[name] || { agencies: 0, searches: 0 };
      tip.textContent = "";
      var h = document.createElement("strong");
      h.textContent = name;
      tip.appendChild(h);
      var lines = [];
      if (!s.searches) {
        lines.push("No searches of Crossville’s cameras.");
      } else {
        var rank = ranked.indexOf(name) + 1;
        var pct = mappedTotal ? (s.searches / mappedTotal) * 100 : 0;
        lines.push(fmt(s.searches) + " searches");
        lines.push(
          fmt(s.agencies) + (s.agencies === 1 ? " agency" : " agencies")
        );
        lines.push(
          "#" + rank + " of " + ranked.length + " · " +
            (pct < 0.1 ? "under 0.1" : pct.toFixed(1)) + "% of mapped searches"
        );
      }
      lines.forEach(function (text) {
        var p = document.createElement("span");
        p.textContent = text;
        tip.appendChild(p);
      });
    }

    function place(x, y) {
      var pad = 14;
      var w = tip.offsetWidth;
      var hgt = tip.offsetHeight;
      var left = x + pad;
      var top = y + pad;
      if (left + w > window.innerWidth - 8) left = x - w - pad;
      if (top + hgt > window.innerHeight - 8) top = y - hgt - pad;
      tip.style.left = Math.max(8, left) + "px";
      tip.style.top = Math.max(8, top) + "px";
    }

    function show(el, x, y) {
      if (current !== el) {
        if (current) current.classList.remove("is-hover");
        current = el;
        el.classList.add("is-hover");
        // Lift the hovered shape so its outline is not covered by neighbors.
        if (el.parentNode && el.nodeName.toLowerCase() === "path") {
          el.parentNode.appendChild(el);
        }
        fill(el.getAttribute("data-state"));
      }
      tip.hidden = false;
      place(x, y);
    }

    function hide() {
      if (current) current.classList.remove("is-hover");
      current = null;
      tip.hidden = true;
    }

    var mapSvg = wrap.querySelector("svg");
    mapSvg.addEventListener("pointermove", function (e) {
      var el = e.target.closest ? e.target.closest(".network-map-state") : null;
      if (el) {
        show(el, e.clientX, e.clientY);
      } else {
        hide();
      }
    });
    mapSvg.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "touch") hide();
    });
    // Belt and braces: any pointer movement outside the map hides the popup,
    // even if the browser skipped pointerleave (fast exits, re-ordered paths).
    document.addEventListener("pointermove", function (e) {
      if (current && !mapSvg.contains(e.target)) hide();
    }, { passive: true });
    // Pointer left the window entirely.
    document.addEventListener("pointerout", function (e) {
      if (!e.relatedTarget) hide();
    });
    window.addEventListener("blur", hide);
    mapSvg.addEventListener("pointerdown", function (e) {
      var el = e.target.closest ? e.target.closest(".network-map-state") : null;
      if (el) {
        show(el, e.clientX, e.clientY);
      }
    });
    document.addEventListener("pointerdown", function (e) {
      if (!wrap.contains(e.target)) hide();
    });
    window.addEventListener("scroll", function () {
      if (!tip.hidden && !(mapSvg.matches && mapSvg.matches(":hover"))) hide();
    }, { passive: true });
  }

  function start() {
    var figs = document.querySelectorAll("figure[data-network-map]");
    Array.prototype.forEach.call(figs, init);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

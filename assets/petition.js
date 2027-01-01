(function () {
  "use strict";

  var form = document.getElementById("petition-form");
  if (!form) return;

  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var endpoint = local ? "http://127.0.0.1:8787" : form.getAttribute("data-endpoint");
  // Cloudflare's always-pass test key for local previews.
  var sitekey = local ? "1x00000000000000000000AA" : form.getAttribute("data-sitekey");

  var statusEl = document.getElementById("petition-status");
  var button = form.querySelector("button[type=submit]");
  var widgetId = null;

  function say(msg, kind) {
    statusEl.textContent = msg;
    statusEl.className = "petition-status" + (kind ? " is-" + kind : "");
  }

  window.petitionTurnstileReady = function () {
    widgetId = window.turnstile.render("#petition-turnstile", {
      sitekey: sitekey,
      action: "sign",
      size: window.innerWidth < 360 ? "compact" : "flexible",
      theme: document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light",
    });
  };

  var ts = document.createElement("script");
  ts.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=petitionTurnstileReady";
  ts.async = true;
  var blockedMsg = "Your browser or a privacy extension blocked the spam check, so the form can’t be sent. " +
    "Allow challenges.cloudflare.com for this page and reload, or email info@crossvilleprivacy.org with your name, address, and ZIP to sign.";
  ts.onerror = function () { say(blockedMsg, "error"); };
  setTimeout(function () {
    if (widgetId === null) say(blockedMsg, "error");
  }, 12000);
  document.head.appendChild(ts);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;

    var token = window.turnstile && widgetId !== null ? window.turnstile.getResponse(widgetId) : "";
    if (!token) {
      say("Please wait for the spam check under the form to finish, then press Sign again.", "error");
      return;
    }

    var areaEl = form.querySelector("input[name=area]:checked");
    var body = {
      name: form.elements.name.value,
      address: form.elements.address.value,
      zip: form.elements.zip.value,
      area: areaEl ? areaEl.value : "",
      consent: form.elements.consent.checked,
      website: form.elements.website.value,
      token: token,
    };

    button.disabled = true;
    say("Sending…");

    fetch(endpoint + "/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(function (r) {
        return r.json().catch(function () { return { ok: false }; });
      })
      .then(function (out) {
        if (out.ok) {
          form.reset();
          form.hidden = true;
          say("Thank you. Your signature is in. Please share this page with a neighbor.", "ok");
          statusEl.focus();
        } else {
          say(out.error || "Something went wrong. Please try again.", "error");
          if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
          button.disabled = false;
        }
      })
      .catch(function () {
        say("Could not reach the petition server. Check your connection, or email info@crossvilleprivacy.org to sign.", "error");
        if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
        button.disabled = false;
      });
  });
})();

// Petition backend for crossvilleprivacy.org/petition.html
// POST /sign stores one signature after a Turnstile check. Nothing else is exposed:
// no counts, and the reply is identical for new and duplicate signatures.
// Stores no IP addresses, user agents, or other browser data.

const AREAS = new Set(["city", "county", "other"]);
const ZIP_RE = /^\d{5}$/;
const MAX_BODY = 8192;

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim());
  if (!allowed.includes(origin)) return null;
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body, status, cors, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...(cors || {}), ...extra },
  });
}


async function turnstileOk(token, env) {
  if (!env.TURNSTILE_SECRET || !token) return false;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  if (!res.ok) return false;
  const out = await res.json();
  return out.success === true;
}

async function sign(request, env, cors) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > MAX_BODY) return json({ ok: false, error: "That submission is too large." }, 413, cors);

  let data;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) throw new Error("too large");
    data = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "Something went wrong reading the form. Please try again." }, 400, cors);
  }

  // Honeypot: real people never see this field. Pretend success, store nothing.
  if (clean(data.website, 200)) return json({ ok: true }, 200, cors);

  const name = clean(data.name, 100);
  const address = clean(data.address, 200);
  const zip = clean(data.zip, 10);
  const area = clean(data.area, 10);

  if (name.length < 3 || !/\s/.test(name)) return json({ ok: false, error: "Please enter your first and last name." }, 400, cors);
  if (address.length < 5) return json({ ok: false, error: "Please enter your street address." }, 400, cors);
  if (!ZIP_RE.test(zip)) return json({ ok: false, error: "Please enter a 5-digit ZIP code." }, 400, cors);
  if (!AREAS.has(area)) return json({ ok: false, error: "Please choose where you live." }, 400, cors);
  if (data.consent !== true) return json({ ok: false, error: "Please check the box to confirm your name and address can go to the City Council." }, 400, cors);

  if (!(await turnstileOk(clean(data.token, 4096), env))) {
    return json({ ok: false, error: "The spam check did not go through. Please reload the page and try again." }, 403, cors);
  }

  await env.DB.prepare(
    "INSERT INTO signatures (name, address, zip, area, signed_at, dedupe_key) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(dedupe_key) DO NOTHING"
  )
    .bind(name, address, zip, area, new Date().toISOString(), `${key(name)}|${key(address)}|${zip}`)
    .run();

  return json({ ok: true }, 200, cors);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return cors ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 });
    }

    try {
      if (url.pathname === "/sign" && request.method === "POST") {
        if (!cors) return json({ ok: false, error: "Forbidden" }, 403, null);
        return await sign(request, env, cors);
      }
    } catch (err) {
      console.error(err);
      return json({ ok: false, error: "The petition server had a problem. Please try again in a few minutes." }, 500, cors);
    }

    return new Response("Not found", { status: 404 });
  },
};

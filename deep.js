// Cloudflare Worker entry. The original app handles its existing API routes.
import app from "./src/worker/index.ts";

const LOGIN = "/_web/access";
const COOKIE = "__Host-web-access";
const encoder = new TextEncoder();
const noStore = { "Cache-Control": "private, no-store", "Referrer-Policy": "strict-origin" };

function isInstagramRequest(request) {
  const ua = request.headers.get("User-Agent") || "";
  const isIgUa = /\bInstagram\b/i.test(ua) || /\bFBAN\/Instagram\b/i.test(ua) || (/\bFB_IAB\/FB4A\b/i.test(ua) && /Instagram/i.test(ua));
  if (!isIgUa) return false;

  // Optional soft check: if Referer is present, allow instagram.com or same-origin.
  // Many Instagram in-app navigations omit Referer, so missing Referer is allowed.
  const referer = request.headers.get("Referer");
  if (!referer) return true;
  try {
    const refUrl = new URL(referer);
    const reqOrigin = new URL(request.url).origin;
    return refUrl.origin === reqOrigin || /(^|\.)instagram\.com$/i.test(refUrl.hostname);
  } catch {
    return false;
  }
}

function forbiddenErrorPage() {
  const nonce = crypto.randomUUID();
  const headers = {
    ...noStore,
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": `default-src 'none'; base-uri 'none'; frame-ancestors 'none'; style-src 'nonce-${nonce}'`
  };
  return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=980">
<title>403 Forbidden</title>
<style nonce="${nonce}">
  html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
  body { margin: 8px; color: #000; background: #fff; font: 16px/1.16 "Noto Serif", serif; }
  h1 { font-size: 2em; margin: .67em 0; }
  p { margin: 1em 0; }
</style>
</head>
<body>
<h1>Forbidden</h1>
<p>You don't have permission to access this resource.</p>
<p>Additionally, a 403 Forbidden error was encountered while trying to use an ErrorDocument to handle the request.</p>
</body>
</html>`, { status: 403, headers });
}

function signingKey(env, origin) {
  // A change to either entry method invalidates outstanding grants.
  const material = JSON.stringify([env.WEB_SESSION_KEY, origin, env.WEB, env.WEB_USER, env.WEB_PASSWORD]);
  return crypto.subtle.importKey("raw", encoder.encode(material), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function sign(key, message) {
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

async function grant(key, scope, seconds) {
  const value = scope + "." + (Math.floor(Date.now() / 1000) + seconds);
  const signature = btoa(String.fromCharCode(...await sign(key, value)));
  return COOKIE + "=" + value + "." + signature +
    "; Max-Age=" + seconds + "; Path=/; Secure; HttpOnly; SameSite=Lax";
}

async function authorized(request, key, scope) {
  const cookie = (request.headers.get("Cookie") || "").split(/;\s*/).find(s => s.startsWith(COOKIE + "="));
  if (!cookie) return false;
  const token = cookie.slice(COOKIE.length + 1);
  const match = /^(entry|resources)\.(\d{10})\.([a-zA-Z0-9+/]{43}=)$/.exec(token);
  if (!match || match[1] !== scope || Number(match[2]) * 1000 <= Date.now()) return false;
  const signature = Uint8Array.from(atob(match[3]), c => c.charCodeAt(0));
  return crypto.subtle.verify("HMAC", key, signature, encoder.encode(scope + "." + match[2]));
}

// Best-effort edge throttling. Only a short-lived counter under a keyed digest
// is cached. The submitted credentials are never cached or passed to the app.
async function attemptCounter(request, key, origin) {
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip || !globalThis.caches?.default) return null;
  const id = await sign(key, "attempts:" + ip);
  const url = origin + "/_web/attempts/" + Array.from(id, n => n.toString(16).padStart(2, "0")).join("");
  const cache = caches.default;
  const previous = await cache.match(url);
  const count = previous ? Number(await previous.text()) : 0;
  return {
    blocked: count >= 5,
    failed: () => cache.put(url, new Response(String(count + 1), { headers: { "Cache-Control": "public, max-age=60" } })),
    clear: () => count && cache.delete(url)
  };
}

async function login(request, env, origin, key) {
  if (request.headers.get("Origin") !== origin) return new Response(null, { status: 403, headers: noStore });
  const type = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/x-www-form-urlencoded" || !request.body || Number(request.headers.get("Content-Length")) > 4096) {
    return new Response(null, { status: 400, headers: noStore });
  }
  const counter = await attemptCounter(request, key, origin);
  if (counter?.blocked) return accessPage(429);
  const bytes = new Uint8Array(4096);
  let size = 0;
  for await (const chunk of request.body) {
    if (size + chunk.length > bytes.length) return new Response(null, { status: 413, headers: noStore });
    bytes.set(chunk, size);
    size += chunk.length;
  }
  const data = new URLSearchParams(new TextDecoder().decode(bytes.subarray(0, size)));
  const supplied = [data.get("user"), data.get("password")];
  const expected = await sign(key, JSON.stringify([env.WEB_USER, env.WEB_PASSWORD]));
  const matches = await crypto.subtle.verify("HMAC", key, expected, encoder.encode(JSON.stringify(supplied)));
  if (!matches || data.getAll("user").length !== 1 || data.getAll("password").length !== 1) {
    await counter?.failed();
    return accessPage(401);
  }
  await counter?.clear();
  // Exchange this short-lived redirect ticket for a resource-only cookie on GET /.
  return new Response(null, { status: 303, headers: {
    ...noStore, Location: "/", "Set-Cookie": await grant(key, "entry", 45)
  } });
}

async function homepage(env, origin, key, method) {
  const home = await env.ASSETS.fetch(new Request(origin + "/", { method }));
  if (!home.ok) return new Response(null, { status: 503, headers: noStore });
  const headers = new Headers(home.headers);
  headers.set("Cache-Control", noStore["Cache-Control"]);
  headers.set("Referrer-Policy", noStore["Referrer-Policy"]);
  headers.set("Set-Cookie", await grant(key, "resources", 7200));
  return new Response(home.body, { status: home.status, headers });
}

// Keep navigations out of the existing service worker's offline homepage cache.
// Other fetch events still reach its original asset caching logic.
async function serviceWorker(env, origin) {
  const original = await env.ASSETS.fetch(origin + "/service-worker.js");
  if (!original.ok || !/javascript/i.test(original.headers.get("Content-Type") || "")) {
    return new Response(null, { status: 404, headers: noStore });
  }
  const guard = 'self.addEventListener("fetch", e => { if (e.request.mode === "navigate") e.stopImmediatePropagation(); });\n';
  const stream = original.body.pipeThrough(new TransformStream({
    start(controller) { controller.enqueue(encoder.encode(guard)); }
  }));
  return new Response(stream, { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, origin } = url;
    const read = request.method === "GET" || request.method === "HEAD";
    if (!env.WEB_USER || !env.WEB_PASSWORD || !env.WEB_SESSION_KEY || env.WEB_SESSION_KEY.length < 32) {
      return new Response("Site access is temporarily unavailable.", { status: 503, headers: noStore });
    }
    const key = await signingKey(env, origin);
    if (pathname === LOGIN && request.method === "POST") return login(request, env, origin, key);
    if (read) {
      const isDeeplink = Boolean(env.WEB && /^[A-Za-z0-9_-]+$/.test(env.WEB) && pathname === "/" + env.WEB);
      if (isDeeplink) {
        if (!isInstagramRequest(request)) return forbiddenErrorPage();
        return homepage(env, origin, key, request.method);
      }
      if (url.href === origin + "/" && await authorized(request, key, "entry")) {
        return homepage(env, origin, key, request.method);
      }
      if (pathname === "/service-worker.js" && request.method === "GET" &&
          (request.headers.get("Service-Worker") === "script" || request.headers.get("Sec-Fetch-Dest") === "serviceworker")) {
        return serviceWorker(env, origin);
      }
      if (request.headers.get("Sec-Fetch-Mode") === "navigate" ||
          request.headers.get("Accept")?.includes("text/html")) return accessPage();
    }
    if (!await authorized(request, key, "resources")) {
      return read ? accessPage() : new Response(null, { status: 401, headers: noStore });
    }
    const api = pathname.startsWith("/api/");
    if (!api && !read) return new Response(null, { status: 405, headers: noStore });
    const response = api ? await app.fetch(request, env, ctx) : await env.ASSETS.fetch(request);
    // A missing asset or unknown API path can fall back to the SPA document.
    if (/text\/html/i.test(response.headers.get("Content-Type") || "")) {
      await response.body?.cancel();
      return accessPage();
    }
    return response;
  }
};

function accessPage(status = 200) {
  const nonce = crypto.randomUUID();
  const error = status === 429 ? "Too many attempts. Try again in one minute."
    : status === 401 ? "Check your username and password and try again." : "";
  const headers = {
    ...noStore,
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": `default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'`
  };
  if (status === 429) headers["Retry-After"] = "60";
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in</title>
<style nonce="${nonce}">
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; min-height: 100svh; padding: 24px 16px;
    display: flex; color: #142f3f;
    background: radial-gradient(ellipse at 12% 0, #fff3e4, transparent 54%),
                radial-gradient(ellipse at 95% 100%, #d3eaeb, transparent 58%), #f0f5f7;
    font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  main {
    margin: auto; width: min(100%, 432px); min-width: 0; overflow: hidden;
    display: grid; grid-template-columns: minmax(0, 1fr);
    border-radius: 26px; background: #fff;
    box-shadow: 0 28px 72px -30px #123c5052, 0 4px 14px #1637460a;
  }
  .landscape { position: relative; width: 100%; aspect-ratio: 8 / 3; background: #b9d9d8; }
  .scene { position: absolute; inset: 0; width: 100%; height: 100%; }
  form { align-self: center; min-width: 0; padding: 28px clamp(22px, 7vw, 38px) 36px; }
  h1 { margin: 0; font-size: 32px; line-height: 1.2; letter-spacing: -.04em; }
  form svg {
    width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor;
    stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
  }
  .site { display: flex; gap: 7px; align-items: center; margin: 7px 0 0; color: #516978; font-size: 14px; }
  .site svg { width: 16px; height: 16px; }
  .site bdi { overflow-wrap: anywhere; min-width: 0; }
  .field { margin-top: 18px; }
  .site + .field { margin-top: 26px; }
  label { display: block; margin-bottom: 7px; font-size: 14px; font-weight: 600; }
  .control { position: relative; color: #627986; }
  .control > svg { position: absolute; left: 15px; top: 16px; pointer-events: none; }
  .control:focus-within { color: #076876; }
  input, button { font: inherit; color: inherit; appearance: none; -webkit-tap-highlight-color: transparent; }
  input {
    display: block; width: 100%; height: 52px; padding: 0 14px 0 46px;
    border: 1px solid #c5d3d9; border-radius: 12px; background: #fbfdfe;
    color: #142f3f; caret-color: #076876; transition: border-color .15s, box-shadow .15s;
  }
  input:focus { outline: none; background: #fff; border-color: #087586; box-shadow: 0 0 0 3px #08758620; }
  #password { padding-right: 50px; }
  button { display: flex; align-items: center; justify-content: center; padding: 0; border: 0; cursor: pointer; }
  button:focus-visible { outline: 3px solid #2497ac; outline-offset: 3px; }
  #reveal { position: absolute; right: 4px; top: 4px; width: 44px; height: 44px; border-radius: 9px; background: none; }
  #reveal[aria-pressed="false"] .slash, #reveal[hidden], .site[hidden] { display: none; }
  .go {
    width: 100%; height: 52px; margin-top: 26px; gap: 10px;
    border-radius: 12px; background: #075b66; color: #fff; font-weight: 600;
    box-shadow: 0 5px 12px -5px #08546366; transition: background .15s;
  }
  @media (hover: hover) {
    #reveal:hover { background: #e8f2f4; }
    .go:hover { background: #064d58; }
  }
  .go:active { background: #073f48; }
  [role="alert"] { margin: 16px 0 -6px; padding: 10px 12px; color: #982d31; background: #fff2f0; border-radius: 9px; font-size: 14px; }
  @media (min-width: 820px) {
    main { width: min(100%, 884px); min-height: 510px; grid-template-columns: 46% minmax(0, 1fr); }
    .landscape { aspect-ratio: auto; }
    form { padding: 44px clamp(40px, 6vw, 58px); }
    h1 { font-size: 36px; }
  }
  @media (max-height: 670px) {
    body { padding-block: 12px; }
    main { min-height: 0; }
    form { padding-block: 22px; }
    .site + .field, .go { margin-top: 18px; }
  }
  @media (max-width: 819px) and (max-height: 560px) {
    .landscape { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    input, .go { transition: none; }
  }
</style>
</head>
<body>
<main>
  <div class="landscape">
    <svg class="scene" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stop-color="#478da8"/><stop offset=".48" stop-color="#addee0"/>
          <stop offset=".78" stop-color="#ffdfb5"/><stop offset="1" stop-color="#ffa589"/>
        </linearGradient>
        <radialGradient id="glow">
          <stop stop-color="#fff7c9"/><stop offset="1" stop-color="#ffd599" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="lake" x2="0" y2="1">
          <stop stop-color="#fde1ba"/><stop offset=".19" stop-color="#92c9c9"/>
          <stop offset=".58" stop-color="#4694a3"/><stop offset="1" stop-color="#155168"/>
        </linearGradient>
        <linearGradient id="ridge" x2="0" y2="1">
          <stop stop-color="#396884"/><stop offset="1" stop-color="#709eaa"/>
        </linearGradient>
        <path id="pine" d="M0 0l-4 14 2-1-5 11 4-2-6 12 5-2-7 13 10-2v5h2v-5l10 2-7-13 5 2-6-12 4 2-5-11 2 1z"/>
        <g id="grove">
          <use href="#pine" transform="translate(0 14) scale(.7)"/><use href="#pine" x="10"/>
          <use href="#pine" transform="translate(21 10) scale(.8)"/><use href="#pine" transform="translate(28 19) scale(.6)"/>
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0h480v280H0z"/>
      <circle fill="url(#glow)" cx="279" cy="209" r="130"/>
      <circle fill="#fff9d8" cx="279" cy="209" r="32"/>
      <g fill="#fff7df" opacity=".65">
        <path d="M30 112l51-4 17-5 18 1 33 6 61 2zm282 50 48-3 25-6 10 3 14-2 44 8zM0 175l73-7 70 7zm188 31 37-3 23 2 65 1z"/>
      </g>
      <path fill="#eaa487" d="M0 230l93-32 55 27 40-28 13 7 15-10 32 26 9-3 20 13 32-21 10 4 28-24 38 29 95-29v85H0z"/>
      <path fill="#fbceb0" d="M154 222l34-25 13 7 15-10 32 26-31-17 6 8-14-5-17 9 5-8-9-4zm155-13 10 4 28-24 23 18-23-10-13 14 2-7-17 15z"/>
      <path fill="#ac8990" d="M0 195l100 29 42-14 20 12 22-4 36 20 19-6 35 13 41-21 10 2 59-32 96 12v70H0z"/>
      <path fill="url(#ridge)" d="M0 184l38 19 46-36 23 17 10-3 35 35 24 7 23 17 52 22H0zm480-14-27 19-23-11-55 41-16-6-66 38-32 14h219z"/>
      <path fill="#ffd9b3" d="M38 203l46-36 23 17 10-3 35 35-33-23 5 10-23-10-18-17-13 19 1-9zm337 16 55-41 23 11-22-3-17 21 1-11-15 16 1-7z"/>
      <path fill="#335b75" opacity=".65" d="M0 224l84-57-33 57 47-20 30 19 36 9 43 26H0zm480-12-50-34 12 36-28-7-31 26-40 15 63-7 74 21z"/>
      <path fill="url(#lake)" d="M0 260h480v220H0z"/>
      <path fill="#fff0bd" opacity=".65" d="M224 260h107l-21 5 10 3-52 5 39 3-6 3-28 2 23 3-16 5-36-4 11-3-24-3 24-4-16-3 10-4z"/>
      <path fill="#6aa8af" opacity=".5" d="M0 260h216l-44 9 17 4-60 15 29 3-64 21L0 347zm480 0H323l95 15-35 5 24 4-69 26 44 1 98 44z"/>
      <path fill="#27576b" d="M0 197q43 7 76 25l44 9 40 18 67 13H0zm480 16-39 2-33 17-42 7-58 23h172z"/>
      <g fill="#163e52">
        <path d="M0 225l70 20 94 23H0zm480-7-59 22-79 27h138z"/>
        <use href="#grove" transform="translate(24 195) scale(1.35)"/>
        <use href="#grove" transform="translate(70 222) scale(.8)"/>
        <use href="#grove" transform="translate(97 239) scale(.54)"/>
        <use href="#grove" transform="translate(381 238) scale(.53)"/>
        <use href="#grove" transform="translate(400 218) scale(.85)"/>
        <use href="#grove" transform="translate(432 190) scale(1.45)"/>
      </g>
      <g fill="none" stroke-linecap="round">
        <path stroke="#fff2c8" stroke-width="2" d="M210 268h76m-25 6h43m-116 10h58m-22 6h62m-17 7h47m-120 12h41m20 7h29m-64 11h49m-37 13h14m25 17h28"/>
        <path stroke="#d4f1e7" opacity=".64" d="M91 279h69m15-11h22m127 6h58m-89 15h67m-284 8h45m190 9h75m-271 9h46m94 28h72m-178 35h52m5 17h22m55-14h43m-89 41h88"/>
        <path stroke="#364d5b" stroke-width="1.8" d="M174 168q6-1 10 4 3-7 10-9m1 17q4-1 7 2 2-5 7-6m-44 5q4 0 6 3 2-4 6-5"/>
      </g>
      <g transform="translate(242 301)">
        <path fill="#195063" opacity=".45" d="M-16 2h33l-8 3-6 1 6 2-14 1 4 2-5 3-8-5 8-3z"/>
        <path fill="#123447" d="M-22-6h44l-6 6h-30zM0-46h1.5v41H0z"/>
        <path fill="#fff8df" d="M-2-44v36h-16q13-16 16-36z"/>
        <path fill="#ed7651" d="M4-36 18-8H4z"/>
      </g>
      <g fill="#102f41">
        <path d="M0 276l43 9 40 33 41 14 28 37 32 16 19 27H0zm480 33-49 11-17 31-53 22-45 47-48 12-22 18h234z"/>
        <use href="#grove" transform="translate(0 209) scale(2.9)"/>
        <use href="#grove" transform="translate(88 291) scale(1.3)"/>
        <use href="#grove" transform="translate(369 310) scale(1.55)"/>
        <use href="#grove" transform="translate(420 233) scale(2.6)"/>
        <use href="#grove" transform="translate(128 337) scale(1.3)"/>
        <use href="#grove" transform="translate(314 345) scale(1.65)"/>
      </g>
      <path fill="#0b2637" d="M0 317l64 48 53 31 28 33 31 11 19 17 48 23H0zm480 41-65 33-48 43-31 9-41 37h185z"/>
      <path stroke="#97d2d4" stroke-linecap="round" opacity=".55" d="M170 415h40m10 13h16m34 25h52m-119 6h45"/>
    </svg>
  </div>
  <form method="post" action="${LOGIN}" aria-labelledby="heading">
    <h1 id="heading">Sign in</h1>
    <p class="site" hidden>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
      </svg>
      <bdi id="host" dir="ltr"></bdi>
    </p>
    <div class="field">
      <label for="user">Username</label>
      <div class="control">
        <input required id="user" name="user" maxlength="128" autocomplete="username"
          autocapitalize="none" spellcheck="false" enterkeyhint="next">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>
        </svg>
      </div>
    </div>
    <div class="field">
      <label for="password">Password</label>
      <div class="control">
        <input required id="password" name="password" type="password" maxlength="256"
          autocomplete="current-password" enterkeyhint="go">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>
        </svg>
        <button hidden id="reveal" type="button" aria-label="Show password" aria-pressed="false" aria-controls="password">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M2 12S5.5 5.5 12 5.5 22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/>
            <circle cx="12" cy="12" r="3"/><path class="slash" d="M4 4 20 20"/>
          </svg>
        </button>
      </div>
    </div>
    ${error ? '<p role="alert">' + error + '</p>' : ''}
    <button class="go" type="submit">
      Continue
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
    </button>
  </form>
</main>
<script nonce="${nonce}">
  const host = document.getElementById("host");
  host.textContent = location.hostname;
  host.parentElement.hidden = !host.textContent;

  const toggle = document.getElementById("reveal");
  const field = document.getElementById("password");
  toggle.hidden = false;
  toggle.addEventListener("pointerdown", event => event.preventDefault());
  toggle.addEventListener("click", () => {
    const visible = field.type === "password";
    field.type = visible ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(visible));
    toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
  });
</script>
</body>
</html>`, { status, headers });
}

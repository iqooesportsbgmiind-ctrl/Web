// Cloudflare Worker entry. The original app handles its existing API routes.
import app from "./src/worker/index.ts";

const LOGIN = "/_web/access";
const COOKIE = "__Host-web-access";
const encoder = new TextEncoder();
const noStore = { "Cache-Control": "private, no-store", "Referrer-Policy": "strict-origin" };

function isInstagramRequest(request) {
  const ua = request.headers.get("User-Agent") || "";
  const isIgUa = /\bInstagram\b/i.test(ua) || /\bFBAN\/Instagram\b/i.test(ua) || /\bFB_IAB\/FB4A\b/i.test(ua) && /Instagram/i.test(ua);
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

function instagramOnlyBlockedPage() {
  const nonce = crypto.randomUUID();
  const headers = {
    ...noStore,
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": `default-src 'none'; base-uri 'none'; frame-ancestors 'none'; style-src 'nonce-${nonce}'`
  };
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Instagram only</title>
<style nonce="${nonce}">
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f2f5fb;color:#172140;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .card{max-width:400px;width:100%;background:#fff;border-radius:20px;padding:28px;box-shadow:0 16px 40px -18px #1e285742;text-align:center}
  h1{margin:0 0 10px;font-size:22px}
  p{margin:0;color:#55617b;font-size:15px}
</style>
</head>
<body>
  <main class="card">
    <h1>Open in Instagram</h1>
    <p>This link can only be opened inside the Instagram app.</p>
  </main>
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
        if (!isInstagramRequest(request)) return instagramOnlyBlockedPage();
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
<title>Private access</title>
<style nonce="${nonce}">
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:24px 16px;
    background:radial-gradient(ellipse at top,#e0e6ff,transparent 65%),#f2f5fb;color:#172140;
    font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  main{width:min(100%,420px);min-width:0;overflow:hidden;background:white;border-radius:26px;
    box-shadow:0 22px 64px -20px #1e285742,0 3px 9px #2737670b}
  .header{display:block;width:100%;height:auto;background:#253477}
  form{padding:28px clamp(22px,7vw,38px) 36px}
  h1{margin:0;font-size:clamp(26px,7vw,30px);letter-spacing:-.035em;line-height:1.25}
  p{margin:8px 0 26px;color:#55617b;font-size:15px}
  .field{position:relative;margin-top:20px}
  input,button{font:inherit;color:inherit;appearance:none;-webkit-tap-highlight-color:transparent}
  input{width:100%;min-width:0;height:56px;background:#fff;padding:0 15px;border-radius:12px;
    border:1px solid #b7c0d2;transition:box-shadow .14s,border-color .14s}
  input:focus{outline:0;border-color:#394bcc;box-shadow:0 0 0 1px #394bcc}
  input[type=password],#password{padding-right:54px}
  label{position:absolute;left:11px;top:50%;transform:translateY(-50%);padding:0 5px;color:#58647c;
    background:#fff;cursor:text;transition:top .14s,font-size .14s,color .14s}
  input:focus+label,input:not(:placeholder-shown)+label,input:autofill+label{top:0;font-size:13px;font-weight:600}
  input:focus+label{color:#394bcc}
  button{display:flex;align-items:center;justify-content:center;cursor:pointer;border:0}
  button:focus-visible{outline:3px solid #768aff;outline-offset:3px}
  button svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
  #reveal{position:absolute;right:5px;top:5px;height:46px;width:44px;padding:0;border-radius:9px;background:transparent;color:#56637c}
  #reveal:hover{background:#f1f4fc}
  #reveal[aria-pressed=false] .slash{display:none}
  #reveal[hidden]{display:none}
  .go{width:100%;height:54px;margin-top:26px;border-radius:12px;gap:10px;font-weight:600;color:#fff;
    background:#3648c8;box-shadow:0 7px 15px -7px #223cb780}
  .go:hover{background:#2d3db5}
  .go:active{background:#243396}
  [role=alert]{font-size:14px;line-height:1.4;color:#ad2537;margin:14px 0 -4px}
  @media(max-height:640px){body{padding-block:12px}.header{height:88px;object-fit:cover}form{padding-block:21px}p{margin-bottom:20px}}
  @media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<main>
  <svg aria-hidden="true" class="header" viewBox="0 0 420 144" preserveAspectRatio="xMidYMid slice" fill="none">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#19285f"/><stop offset="1" stop-color="#7374e6"/></linearGradient>
      <linearGradient id="light" x2="0" y2="1"><stop stop-color="#fffbea"/><stop offset="1" stop-color="#ffc987"/></linearGradient>
      <linearGradient id="path" x2="0" y2="1"><stop stop-color="#ffda90"/><stop offset="1" stop-color="#f8a981"/></linearGradient>
      <path id="spark" d="M0-5 1-1 5 0 1 1 0 5-1 1-5 0-1-1Z"/>
    </defs>
    <path fill="url(#sky)" d="M0 0h420v144H0z"/>
    <g stroke="#c4ccff" opacity=".19"><circle cx="210" cy="90" r="63"/><circle cx="210" cy="90" r="91"/><circle cx="210" cy="90" r="121"/></g>
    <g fill="#f6f4ff"><use href="#spark" x="65" y="42"/><use href="#spark" x="155" y="68"/>
      <use href="#spark" x="274" y="31"/><use href="#spark" x="353" y="58"/>
      <circle cx="29" cy="62" r="1.3"/><circle cx="107" cy="23" r="1.6"/><circle cx="125" cy="52" r="1"/>
      <circle cx="194" cy="19" r="1.2"/><circle cx="306" cy="57" r="1.3"/><circle cx="387" cy="26" r="1.7"/></g>
    <path fill="#9097f1" d="M0 63Q43 59 96 90T213 96Q275 98 339 70T420 63V144H0Z"/>
    <path fill="#5659bc" d="M0 92Q37 88 75 75T175 97L262 97Q299 71 352 88T420 76V144H0Z"/>
    <path fill="#343989" d="M0 104Q46 80 119 98T247 104Q313 87 345 98T420 90V144H0Z"/>
    <path fill="#1f2d68" d="M0 109Q46 135 129 114T286 114Q349 132 420 107V144H0Z"/>
    <path fill="#8995ec" d="M175 104V66a35 35 0 0 1 70 0v38z"/>
    <path fill="url(#light)" d="M181 104V66a29 29 0 0 1 58 0v38z"/>
    <path fill="#4148ad" d="M181 104V66a29 29 0 0 1 29-29v61z"/>
    <circle fill="#fff3ba" cx="203" cy="75" r="2.2"/>
    <path fill="url(#path)" d="M181 104H239C165 116 299 121 271 144H181C245 122 136 121 181 104"/>
  </svg>
  <form method="post" action="${LOGIN}">
    <h1>Private access</h1>
    <p>Enter the username and password shared by the site owner.</p>
    <div class="field">
      <input required id="user" name="user" placeholder=" " maxlength="128" autocomplete="username"
        autocapitalize="none" spellcheck="false" enterkeyhint="next">
      <label for="user">Username</label>
    </div>
    <div class="field">
      <input required id="password" name="password" type="password" placeholder=" " maxlength="256"
        autocomplete="current-password" enterkeyhint="go">
      <label for="password">Password</label>
      <button hidden id="reveal" type="button" aria-label="Show password" aria-pressed="false" aria-controls="password">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12S5.5 5.5 12 5.5 22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/>
          <circle cx="12" cy="12" r="3"/><path class="slash" d="M4 4 20 20"/></svg>
      </button>
    </div>
    ${error ? '<p role="alert">' + error + '</p>' : ''}
    <button class="go" type="submit">Continue<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>
  </form>
</main>
<script nonce="${nonce}">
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

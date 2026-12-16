const CACHE_NAME = "iqoo-bgmi-site-v1";
const PRECACHE_URLS = [
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Card-01.webp",
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Card-02.webp",
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Card-03.webp",
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Card-04.webp",
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Card-05.webp",
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Card-06.webp",
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Cards-Button.webp",
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/audio/Always.mp3",
"https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/audio/Tap%20Sound.mp3",
"https://upload.wikimedia.org/wikipedia/commons/9/99/Battlegrounds_Mobile_India%2C_BGMI_LOGO_white_-_1082x360.png",
"https://static.wixstatic.com/media/75a354_044ccfbabec0424d811f7c8be8f75fef~mv2.jpg/v1/fill/w_1000%2Ch_523%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01/75a354_044ccfbabec0424d811f7c8be8f75fef~mv2.jpg",
"https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=Inter:wght@400;500;600;700;800&display=swap"
];
const ALLOWED_HOSTS = new Set(["raw.githubusercontent.com","upload.wikimedia.org","static.wixstatic.com","staticg.sportskeeda.com","fonts.googleapis.com","fonts.gstatic.com"]);
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const page = await fetch("/", { cache: "reload" });
      if (page.ok) {
        await cache.put("/", page.clone());
        const html = await page.clone().text();
        const matches = html.match(/(?:src|href)="[^"]+"/g) || [];
        const paths = matches.map((item) => item.slice(item.indexOf("=") + 2, -1)).filter((path) => path.startsWith("/assets/"));
        await Promise.allSettled(paths.map(async (path) => { const response = await fetch(path); if (response.ok) await cache.put(path, response); }));
      }
    } catch {}
    await Promise.allSettled(PRECACHE_URLS.map(async (url) => {
      let response;
      try { response = await fetch(url); } catch { response = await fetch(url, { mode: "no-cors" }); }
      if (response.ok || response.type === "opaque") await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("iqoo-bgmi-site-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) return;
  if (url.origin !== self.location.origin && !ALLOWED_HOSTS.has(url.hostname)) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedPage = await cache.match("/");
      if (cachedPage) return cachedPage;
      try {
        const fresh = await fetch(request);
        if (fresh.ok) await cache.put("/", fresh.clone());
        return fresh;
      } catch {
        return Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try { const fresh = await fetch(request); if (fresh.ok || fresh.type === "opaque") await cache.put(request, fresh.clone()); return fresh; }
    catch { return Response.error(); }
  })());
});
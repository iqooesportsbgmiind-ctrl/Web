const CACHE_NAME = "iqoo-bgmi-site-v6";
const CACHE_PREFIX = "iqoo-bgmi-site-";
const ASSET_VERSION = "20261216-4";
const ASSET_ROOT = "https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/";
const PRECACHE_URLS = [
  ...Array.from({ length: 6 }, (_, i) => ASSET_ROOT + "Cards/Card-" + String(i + 1).padStart(2, "0") + ".webp?v=" + ASSET_VERSION),
  ASSET_ROOT + "Cards/Cards-Button.webp?v=" + ASSET_VERSION,
  ASSET_ROOT + "Confirmation/Miravix-2K.webp?v=" + ASSET_VERSION,
  ASSET_ROOT + "Background-6.webp?v=" + ASSET_VERSION,
  ASSET_ROOT + "Home.Bottom.webp?v=" + ASSET_VERSION,
  ASSET_ROOT + "Confirmation/popup.webp?v=" + ASSET_VERSION,
  ASSET_ROOT + "Confirmation/Close.webp?v=" + ASSET_VERSION,
  ASSET_ROOT + "Confirmation/button.webp?v=" + ASSET_VERSION,
  ASSET_ROOT + "audio/Always.mp3?v=" + ASSET_VERSION,
  ASSET_ROOT + "audio/Tap%20Sound.mp3?v=" + ASSET_VERSION,
  "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=Inter:wght@400;500;600;700;800&display=swap"
];
const ALLOWED_HOSTS = new Set(["raw.githubusercontent.com","fonts.googleapis.com","fonts.gstatic.com"]);
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(PRECACHE_URLS.map(async (url) => {
      if (await cache.match(url)) return;
      const response = await fetch(url, { cache: "reload" });
      if (response.ok || response.type === "opaque") await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request, { cache: "no-store" });
        if (fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("/", fresh.clone());
        }
        return fresh;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match("/")) || Response.error();
      }
    })());
    return;
  }
  const isVersionedAsset = url.hostname === "raw.githubusercontent.com" && url.searchParams.has("v");
  if (url.origin !== self.location.origin && !ALLOWED_HOSTS.has(url.hostname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (isVersionedAsset) {
      // A versioned URL is immutable; reuse its valid cache across page loads.
      const cached = await cache.match(request);
      if (cached) return cached;
      let failure;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const fresh = await fetch(request, { cache: "reload" });
          if (fresh.ok || fresh.type === "opaque") {
            await cache.put(request, fresh.clone());
            return fresh;
          }
          failure = fresh;
          if (fresh.status === 404 || fresh.status === 403 || fresh.status === 429) break;
        } catch {
          // Retry once on a transient network error.
        }
      }
      return failure || Response.error();
    }
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const fresh = await fetch(request);
      if (fresh.ok || fresh.type === "opaque") await cache.put(request, fresh.clone());
      return fresh;
    } catch {
      return Response.error();
    }
  })());
});

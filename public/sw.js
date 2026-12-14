/* USE PLAYER — YouTube-Grade Offline-First Service Worker
 * Developer: Joseph MR
 * Caches App Shell, Next.js bundles, fonts, icons, workers, and local AI pack
 * so the app opens and runs 100% offline after the very first visit.
 */

const SW_VERSION = "use-player-v1.0.0";
const SHELL_CACHE = `${SW_VERSION}-shell`;
const ASSET_CACHE = `${SW_VERSION}-assets`;
const WORKER_CACHE = `${SW_VERSION}-workers`;
const FONT_CACHE = `${SW_VERSION}-fonts`;
const RUNTIME_CACHE = `${SW_VERSION}-runtime`;

const SCOPE_PATH = new URL(self.registration.scope).pathname.replace(/\/$/, "");
const withBase = (p) => `${SCOPE_PATH}${p}`;

const PRECACHE_SHELL = [
  withBase("/"),
  withBase("/manifest.webmanifest"),
  withBase("/favicon.png"),
  withBase("/icons/icon-192.png"),
  withBase("/icons/icon-512.png"),
  withBase("/icons/apple-touch-icon.png"),
  withBase("/images/ambient-glass-bg.jpg"),
  withBase("/images/ai-polar-bg.jpg"),
  withBase("/images/gallery-room-bg.jpg"),
];

const PRECACHE_WORKERS = [
  withBase("/workers/pdf.worker.min.mjs"),
  withBase("/workers/tesseract.worker.min.js"),
  withBase("/workers/indexer.worker.js"),
  withBase("/ai/knowledge-pack.json"),
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await Promise.allSettled(
        PRECACHE_SHELL.map((url) =>
          fetch(url, { cache: "reload" }).then((res) => {
            if (res.ok) return shell.put(url, res);
          })
        )
      );
      const workers = await caches.open(WORKER_CACHE);
      await Promise.allSettled(
        PRECACHE_WORKERS.map((url) =>
          fetch(url).then((res) => {
            if (res.ok) return workers.put(url, res);
          })
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => !k.startsWith(SW_VERSION))
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (data.type === "CACHE_URLS" && Array.isArray(data.urls)) {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(ASSET_CACHE);
        await Promise.allSettled(
          data.urls.map(async (u) => {
            try {
              const existing = await cache.match(u);
              if (existing) return;
              const res = await fetch(u);
              if (res.ok) await cache.put(u, res);
            } catch (_) {}
          })
        );
      })()
    );
  }
  if (data.type === "GET_CACHE_STATS") {
    event.waitUntil(
      (async () => {
        const keys = await caches.keys();
        let entries = 0;
        for (const k of keys) {
          const c = await caches.open(k);
          const reqs = await c.keys();
          entries += reqs.length;
        }
        const clients = await self.clients.matchAll();
        clients.forEach((cl) =>
          cl.postMessage({ type: "CACHE_STATS", version: SW_VERSION, caches: keys.length, entries })
        );
      })()
    );
  }
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res && res.ok) {
      cache.put(request, res.clone()).catch(() => {});
    }
    return res;
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request)
    .then((res) => {
      if (res && res.ok) cache.put(request, res.clone()).catch(() => {});
      return res;
    })
    .catch(() => null);
  return cached || (await fetchPromise) || new Response("Offline", { status: 503 });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Never intercept API routes for caching
  if (url.pathname.includes("/api/")) {
    event.respondWith(
      fetch(req).catch(
        () =>
          new Response(JSON.stringify({ ok: false, offline: true, error: "ERR-4001" }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
          })
      )
    );
    return;
  }

  // Navigation requests -> serve cached App Shell offline (YouTube PWA style)
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            const shell = await caches.open(SHELL_CACHE);
            shell.put(withBase("/"), res.clone()).catch(() => {});
            shell.put(req, res.clone()).catch(() => {});
          }
          return res;
        } catch (_) {
          const shell = await caches.open(SHELL_CACHE);
          const cached =
            (await shell.match(req)) ||
            (await shell.match(withBase("/"))) ||
            (await caches.match(withBase("/")));
          if (cached) return cached;
          return new Response(
            "<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><title>USE PLAYER</title><body style='background:#07080d;color:#fff;font-family:sans-serif;display:grid;place-items:center;height:100vh;margin:0'><div><h1>USE PLAYER</h1><p>افتح التطبيق مرة واحدة بالإنترنت لحفظه للعمل أوفلاين.</p></div></body></html>",
            { headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        }
      })()
    );
    return;
  }

  // Next.js static chunks & immutable assets
  if (
    url.origin === self.location.origin &&
    (url.pathname.includes("/_next/static/") ||
      url.pathname.includes("/icons/") ||
      url.pathname.includes("/images/"))
  ) {
    event.respondWith(cacheFirst(req, ASSET_CACHE));
    return;
  }

  // Workers, WASM, OCR traineddata, local AI KB
  if (
    url.pathname.includes("/workers/") ||
    url.pathname.includes("/ai/") ||
    url.pathname.endsWith(".wasm") ||
    url.pathname.endsWith(".traineddata") ||
    url.pathname.endsWith(".traineddata.gz")
  ) {
    event.respondWith(cacheFirst(req, WORKER_CACHE));
    return;
  }

  // Google Fonts / font files
  if (
    url.hostname.includes("fonts.googleapis.com") ||
    url.hostname.includes("fonts.gstatic.com") ||
    /\.(woff2?|ttf|otf)$/i.test(url.pathname)
  ) {
    event.respondWith(cacheFirst(req, FONT_CACHE));
    return;
  }

  // Same-origin other assets
  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(req, RUNTIME_CACHE));
  }
});

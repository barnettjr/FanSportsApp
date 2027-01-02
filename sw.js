/**
 * RosterIQ Service Worker (v2.10.0)
 * ---------------------------------------------------------------------------
 * - Enables full Android Chrome / Edge / Samsung Internet PWA installation
 * - Strictly same-origin GET only (never intercepts MLB API, FantasyPros, or Google OAuth/Drive)
 * - Network-first with offline cache fallback so new deployments load fresh immediately
 */

const CACHE_NAME = "rosteriq-shell-v2.10.0";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest?v=2.10.0",
  "./styles.css?v=2.10.0",
  "./js/vendor.js?v=2.10.0",
  "./js/analytics.js?v=2.10.0",
  "./js/engine.js?v=2.10.0",
  "./js/app.js?v=2.10.0",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Never intercept cross-origin requests (Google OAuth/Drive, MLB Stats API, FantasyPros, RSS)
  if (url.origin !== self.location.origin) return;

  // Network-first strategy: always pull fresh files when online, fall back to cache when offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req, { ignoreSearch: false });
        if (cached) return cached;
        if (req.mode === "navigate") {
          return (await caches.match("./index.html")) || (await caches.match("./"));
        }
        throw new Error("Offline and not cached");
      })
  );
});

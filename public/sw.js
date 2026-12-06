/**
 * Service Worker for BeyondLGTM PWA
 *
 * Strategy:
 * - Runtime caching: challenge pages cached as user visits them
 * - Offline fallback: serves offline.html for failed navigations
 * - No precaching (Next.js hashed filenames change every build)
 * - Zero dependencies, hand-written Cache API
 */

const CACHE_VERSION = "v1";
const CHALLENGE_CACHE = `challenges-${CACHE_VERSION}`;
const SESSION_CACHE = `session-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";

// Install: nothing to precache — app shell comes from HTTP cache
self.addEventListener("install", () => {
  self.skipWaiting();
});

// Activate: clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CHALLENGE_CACHE && key !== SESSION_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: network-first with offline fallback
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle GET navigation requests
  if (request.method !== "GET") return;

  // Static assets: let browser HTTP cache handle it
  const dest = request.destination;
  if (
    dest === "script" ||
    dest === "style" ||
    dest === "font" ||
    dest === "image"
  ) {
    return;
  }

  // API requests: don't cache
  if (request.url.includes("/api/")) return;

  // Challenge pages: cache as we go
  if (request.url.includes("/challenge/")) {
    event.respondWith(cacheFirstOrNetwork(request, CHALLENGE_CACHE));
    return;
  }

  // Login/dashboard pages: short-lived cache
  if (
    request.url.includes("/login") ||
    request.url.includes("/dashboard")
  ) {
    event.respondWith(cacheFirstOrNetwork(request, SESSION_CACHE));
    return;
  }

  // Other navigations: offline fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CHALLENGE_CACHE).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(OFFLINE_URL))
  );
});

/**
 * Try cache first, then network.
 * Used for challenge pages that users may revisit offline.
 */
async function cacheFirstOrNetwork(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) {
    // Serve cached, update in background
    fetch(request).catch(() => {});
    return cached;
  }
  return fetch(request).catch(() => caches.match(OFFLINE_URL));
}

// Skip waiting for new SW to control tabs immediately
self.addEventListener("activate", () => {
  self.clients.claim();
});

// Service worker: makes the installed app open instantly and keep working offline.
// The page is fetched fresh whenever there's a connection, so an upload shows up straight away, and comes from
// the cache when there isn't. Scripts, data and the map library are served from the cache and refreshed in the
// background, so a change reaches people on their next visit at the latest (sooner when ?v= is bumped).
// Walking routes, address search and map tiles always go to the network.
const CACHE = "parkupp";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") e.respondWith(pageFirst(req));
  else if (url.origin === location.origin || url.hostname === "cdnjs.cloudflare.com") e.respondWith(cachedThenRefresh(req, e));
});

async function pageFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put("./", res.clone()); // one copy of the page, whatever ?lat=… it was opened with
    return res;
  } catch {
    return (await cache.match("./")) || Response.error();
  }
}

async function cachedThenRefresh(req, e) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  const refresh = fetch(req).then(async (res) => {
    if (res.ok || res.type === "opaque") {
      // Drop older versions of the same file (app.js?v=old) so the cache doesn't grow with every upload
      const path = new URL(req.url).pathname;
      for (const old of await cache.keys()) {
        if (new URL(old.url).pathname === path && old.url !== req.url) await cache.delete(old);
      }
      await cache.put(req, res.clone());
    }
    return res;
  });
  if (!cached) return refresh;
  e.waitUntil(refresh.catch(() => {})); // offline: keep the cached copy
  return cached;
}

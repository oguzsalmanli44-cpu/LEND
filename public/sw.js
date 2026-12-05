// Minimal service worker: lets LEND be installed and open the last version offline.
const CACHE = "lend-v1";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(["/"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // Network first, so updates show right away; fall back to the cached page when offline.
  e.respondWith(
    fetch(e.request).then(res => {
      if (e.request.mode === "navigate") caches.open(CACHE).then(c => c.put("/", res.clone()));
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("/")))
  );
});

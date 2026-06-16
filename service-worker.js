const CACHE_NAME = "cykel-data-pro-v5-2-2";
const ASSETS = ["./", "./index.html", "./manifest.json", "./service-worker.js", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-1024.png", "./icons/icon-180.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);

  // Lad CDN'er og kort-tiles gå direkte på netværket. Det løser typisk PWA/kort-problemer i installeret app.
  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }

  // HTML skal være network-first, så installeret PWA ikke hænger i gammel version.
  if (req.mode === "navigate" || req.destination === "document") {
    event.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE_NAME).then(cache => cache.put("./", copy));
      return res;
    }).catch(() => caches.match(req).then(cached => cached || caches.match("./"))));
    return;
  }

  event.respondWith(caches.match(req).then(cached => cached || fetch(req).then(res => {
    const copy = res.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
    return res;
  })));
});

const CACHE_NAME = "marjao-pwa-v100-86";
const APP_SHELL = [
  "./",
  "./index.html",
  "./suppliers.html",
  "./suppliers.js",
  "./suppliers.json",
  "./style.css",
  "./script.js",
  "./jack-catalogs.js",
  "./hydraulic-engine.js",
  "./equipment-decision-engine.js",
  "./circuit-logic-model.js",
  "./circuit-logic-validator.js",
  "./circuit-logic-engine.js",
  "./circuit-logic-workbench.js",
  "./manifest.webmanifest",
  "./assets/marjao-logo.svg",
  "./assets/marjao-logo.png",
  "./assets/marjao-icon-192.png",
  "./assets/marjao-icon-512.png",
  "./assets/marjao-icon-maskable-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/favicon-32.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith("/suppliers.json")) {
    event.respondWith(
      fetch(request, { cache: "no-cache" }).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request))
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        return response;
      }).catch(() => caches.match(request).then(cached => cached || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});

const CACHE_NAME = "uranai-m-v20261212a";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./deep-dive-data.js",
  "./kanji-data.js",
  "./sanmeigaku-data.js",
  "./sanmeigaku-analysis.js",
  "./fortune-analysis.js",
  "./fortune-extra.js",
  "./fortune-texts.js",
  "./compat.js",
  "./app.js",
  "./qrcode.min.js",
  "./icon.svg",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached || caches.match("./index.html"));
      return cached || fetchPromise;
    })
  );
});

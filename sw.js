const CACHE_VERSION = "v1.1.0";
const SHELL_CACHE = `provida-shell-${CACHE_VERSION}`;
const DATA_CACHE = `provida-data-${CACHE_VERSION}`;

const APP_SHELL_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/favicon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./css/tokens.css",
  "./css/layout.css",
  "./css/components.css",
  "./js/app.js",
  "./js/config.js",
  "./js/auth.js",
  "./js/state.js",
  "./js/srs.js",
  "./js/audio.js",
  "./js/loader.js",
  "./js/views/home.js",
  "./js/views/dashboard.js",
  "./js/views/cyrillic.js",
  "./js/views/flashcards.js",
  "./js/views/builder.js",
  "./js/views/reader.js",
  "./js/views/dictionary.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== DATA_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes("/data/")) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).catch(() =>
          request.mode === "navigate" ? caches.match("./index.html") : undefined
        )
    )
  );
});
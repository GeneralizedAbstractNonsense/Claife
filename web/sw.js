const CACHE = "claife-web-v6";
const APP_SHELL = ["./", "./index.html", "./styles.css", "./ux.css", "./domain.js", "./app.js", "./manifest.webmanifest", "./icon.png", "./icon-192.png", "./apple-touch-icon.png"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(key => key.startsWith("claife-web-") && key !== CACHE).map(key => caches.delete(key)))
).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match("./index.html"))));
});

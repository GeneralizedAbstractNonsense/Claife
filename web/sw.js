const CACHE = "claife-web-v15";
const APP_SHELL = ["./", "./index.html", "./styles.css", "./ux.css", "./domain.js", "./food-groups.js", "./app.js", "./manifest.webmanifest", "./icon.png", "./icon-192.png", "./apple-touch-icon.png"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(key => key.startsWith("claife-web-") && key !== CACHE).map(key => caches.delete(key)))
).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        return caches.open(CACHE).then(cache => cache.put(event.request, copy)).then(() => response);
      }
      return response;
    }).catch(async () => (await caches.match(event.request)) || caches.match("./index.html")));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      return caches.open(CACHE).then(cache => cache.put(event.request, copy)).then(() => response);
    }
    return response;
  })));
});

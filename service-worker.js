const C = "vinted-exact-v1";
const FICHIERS = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FICHIERS)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// Réseau d’abord pour l’appli ; les appels au relais (autre origine) ne sont jamais mis en cache.
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        const copie = r.clone();
        caches.open(C).then(c => c.put(e.request, copie));
        return r;
      })
      .catch(() => caches.match(e.request).then(m => m || caches.match("index.html")))
  );
});

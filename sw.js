// Haku Wallet: guarda la portada para abrir rápido; los datos siempre vienen de Google.
var C = 'haku-shell-v2', F = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];
var OK = F.map(function (x) { return new URL(x, location.href).pathname; });
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(F); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== C; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  // Solo la portada: la página del widget y su descarga van directo a internet.
  if (u.origin !== location.origin || OK.indexOf(u.pathname) < 0) return;
  // Se guarda sin lo que va después de "?", para que cada toque del widget no deje una copia.
  e.respondWith(fetch(e.request).then(function (r) { if (r.ok) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(u.pathname, cp); }); } return r; }).catch(function () { return caches.match(u.pathname); }));
});

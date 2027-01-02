// Haku Wallet: guarda la portada para abrir rápido; los datos siempre vienen de Google.
var C = 'haku-shell-v4', F = ['./', 'index.html', 'manifest.webmanifest', 'haku.png', 'montserrat.woff2', 'app-192.png'];
var OK = F.map(function (x) { return new URL(x, location.href).pathname; });
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(F.map(function (x) { return new Request(x, { cache: 'reload' }); })); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== C; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  // Solo la portada: la página del widget y su descarga van directo a internet.
  if (u.origin !== location.origin || OK.indexOf(u.pathname) < 0) return;
  if (e.request.method !== 'GET') return;
  // Abre con la copia guardada, sin esperar a internet, y la renueva por detrás para la próxima vez.
  var nueva = caches.open(C).then(function (c) { return fetch(u.pathname, { cache: 'no-cache' }).then(function (r) { if (r.ok) c.put(u.pathname, r.clone()); return r; }); });
  e.waitUntil(nueva.catch(function () {}));
  e.respondWith(caches.match(u.pathname).then(function (r) { return r || nueva; }));
});

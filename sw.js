// Service worker : permet d'utiliser l'appli hors ligne (à la salle, sans réseau)
// Incrémente VERSION à chaque mise à jour pour forcer le rafraîchissement du cache.
const VERSION = 'v1.0.0';
const CACHE = 'appli-sport-' + VERSION;

const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/util.js', 'js/data.js', 'js/store.js', 'js/plan.js', 'js/nutrition.js', 'js/workout.js',
  'js/views/ui.js', 'js/views/onboarding.js', 'js/views/home.js', 'js/views/session.js', 'js/views/planning.js',
  'js/views/nutrition.js', 'js/views/progress.js', 'js/views/library.js', 'js/views/settings.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('appli-sport-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Polices Google : cache d'abord, puis réseau
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); c.put(req, res.clone()); return res; } catch { return hit || Response.error(); }
    }));
    return;
  }

  if (url.origin !== location.origin) return;

  // Fichiers de l'appli : réseau d'abord (pour avoir les mises à jour), cache si hors ligne
  e.respondWith(
    fetch(req)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
  );
});

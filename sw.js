// ATL Pontal — Service Worker v1.0
const CACHE = 'atl-pontal-v1';

// Ficheiros essenciais para funcionar offline
const ASSETS = [
  '/',
  '/index.html',
  'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];

// Instalar: guardar assets em cache
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => {
      // Cache local assets (externos podem falhar sem problema)
      return cache.addAll(['/index.html']).catch(() => {});
    })
  );
  self.skipWaiting();
});

// Activar: limpar caches antigos
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: network first, cache fallback
self.addEventListener('fetch', e => {
  // Ignorar requests não-GET e requests de extensão de browser
  if (e.request.method !== 'GET') return;
  if (!e.request.url.startsWith('http')) return;

  e.respondWith(
    fetch(e.request)
      .then(res => {
        // Guardar cópia em cache se for um recurso nosso
        if (res.ok && (e.request.url.includes(self.location.origin) || e.request.url.includes('fonts.googleapis') || e.request.url.includes('cdnjs'))) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => {
        // Offline: servir da cache
        return caches.match(e.request).then(cached => {
          if (cached) return cached;
          // Fallback para o index.html (SPA)
          if (e.request.destination === 'document') {
            return caches.match('/index.html');
          }
        });
      })
  );
});

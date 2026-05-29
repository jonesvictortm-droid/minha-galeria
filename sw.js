// =============================================
// SERVICE WORKER — Minha Galeria PWA
// Estratégia: Cache First para assets,
//             Network First para fotos remotas
// =============================================

const CACHE_NAME = 'galeria-v1';
const CACHE_STATIC = 'galeria-static-v1';
const CACHE_IMAGES = 'galeria-images-v1';

// Arquivos essenciais para funcionar offline
const STATIC_ASSETS = [
  './galeria-fotos.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// ---- INSTALL: pré-cacheia assets estáticos ----
self.addEventListener('install', event => {
  console.log('[SW] Instalando...');
  event.waitUntil(
    caches.open(CACHE_STATIC)
      .then(cache => {
        console.log('[SW] Cacheando assets estáticos');
        // Cacheia cada arquivo individualmente para não falhar tudo se um não existir
        return Promise.allSettled(
          STATIC_ASSETS.map(url =>
            cache.add(url).catch(err => console.warn('[SW] Não cacheou:', url, err))
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

// ---- ACTIVATE: limpa caches antigos ----
self.addEventListener('activate', event => {
  console.log('[SW] Ativando...');
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_STATIC && key !== CACHE_IMAGES)
          .map(key => {
            console.log('[SW] Removendo cache antigo:', key);
            return caches.delete(key);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// ---- FETCH: intercepta requisições ----
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Ignora requisições não-GET
  if (event.request.method !== 'GET') return;

  // Ignora extensões do browser e chrome-extension
  if (url.protocol === 'chrome-extension:') return;

  // Fotos externas (picsum, etc) → Cache First com fallback
  if (url.hostname.includes('picsum') || url.hostname.includes('unsplash')) {
    event.respondWith(cacheFirstImage(event.request));
    return;
  }

  // Assets locais → Cache First
  if (url.pathname.includes('galeria-fotos') || url.pathname.includes('manifest')) {
    event.respondWith(cacheFirst(event.request));
    return;
  }

  // Demais → Network First
  event.respondWith(networkFirst(event.request));
});

// Estratégia: Cache First (assets estáticos)
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_STATIC);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('<h2>Offline</h2><p>Sem conexão. Abra quando online.</p>', {
      headers: { 'Content-Type': 'text/html' }
    });
  }
}

// Estratégia: Cache First para imagens (com limite de cache)
async function cacheFirstImage(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_IMAGES);
      // Limita cache de imagens a 100 entradas
      cache.put(request, response.clone());
      trimCache(CACHE_IMAGES, 100);
    }
    return response;
  } catch {
    // Retorna placeholder SVG cinza se offline
    return new Response(
      `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
        <rect width="200" height="200" fill="#242424"/>
        <text x="50%" y="50%" text-anchor="middle" fill="#666" font-size="14" dy=".3em">📷 Offline</text>
      </svg>`,
      { headers: { 'Content-Type': 'image/svg+xml' } }
    );
  }
}

// Estratégia: Network First (dados dinâmicos)
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_STATIC);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response('Offline', { status: 503 });
  }
}

// Limita o tamanho do cache de imagens
async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    // Remove os mais antigos
    const toDelete = keys.slice(0, keys.length - maxItems);
    await Promise.all(toDelete.map(key => cache.delete(key)));
  }
}

// ---- BACKGROUND SYNC (futuro: upload de fotos) ----
self.addEventListener('sync', event => {
  if (event.tag === 'sync-photos') {
    console.log('[SW] Background sync: fotos');
  }
});

// ---- PUSH NOTIFICATIONS (futuro) ----
self.addEventListener('push', event => {
  if (!event.data) return;
  const data = event.data.json();
  self.registration.showNotification(data.title || 'Galeria', {
    body: data.body || 'Nova memória disponível!',
    icon: './icon-192.png',
    badge: './icon-72.png',
    vibrate: [200, 100, 200],
    data: { url: data.url || './' }
  });
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data.url || './')
  );
});

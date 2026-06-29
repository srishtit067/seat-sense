/**
 * SeatSense Service Worker
 * Enables offline caching and PWA functionality.
 */

const CACHE_NAME = 'seatsense-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './data.js',
  './charts.js',
  './app.js',
  './firebase-config.js',
  './notifications.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// External CDN resources to cache
const CDN_ASSETS = [
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js'
];

/**
 * Install event — cache all static assets.
 */
self.addEventListener('install', event => {
  console.log('[SW] Installing SeatSense Service Worker...');
  
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Caching app assets...');
      // Cache local assets first (these should always work)
      return cache.addAll(ASSETS_TO_CACHE).then(() => {
        // Try to cache CDN assets, but don't fail if they're unavailable
        return Promise.allSettled(
          CDN_ASSETS.map(url => cache.add(url).catch(err => {
            console.warn(`[SW] Failed to cache CDN asset: ${url}`, err);
          }))
        );
      });
    })
  );
  
  // Activate immediately
  self.skipWaiting();
});

/**
 * Activate event — clean up old caches.
 */
self.addEventListener('activate', event => {
  console.log('[SW] Activating SeatSense Service Worker...');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log(`[SW] Removing old cache: ${name}`);
            return caches.delete(name);
          })
      );
    })
  );
  
  // Take control of all pages immediately
  self.clients.claim();
});

/**
 * Fetch event — serve from cache, fallback to network.
 * Uses a "Cache First, Network Fallback" strategy for static assets
 * and "Network First, Cache Fallback" for API calls.
 */
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  
  // Skip non-GET requests
  if (event.request.method !== 'GET') return;
  
  // Skip Firebase/Google API requests (always go to network)
  if (url.hostname.includes('firebase') || 
      url.hostname.includes('googleapis.com') && url.pathname.includes('/v1/')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        // Serve from cache, but also update cache in background
        event.waitUntil(
          fetch(event.request).then(networkResponse => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, networkResponse);
              });
            }
          }).catch(() => {
            // Network failed, cached version will be served
          })
        );
        return cachedResponse;
      }

      // Not in cache, try network
      return fetch(event.request).then(networkResponse => {
        // Cache successful responses for future offline use
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      }).catch(() => {
        // Both cache and network failed
        // For navigation requests, show offline page
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
      });
    })
  );
});

/**
 * Push notification event (for future server-side push).
 */
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : {};
  
  const options = {
    body: data.body || 'Seats are now available!',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    vibrate: [200, 100, 200],
    data: data,
    actions: [
      { action: 'view', title: 'View Seats' },
      { action: 'dismiss', title: 'Dismiss' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'SeatSense', options)
  );
});

/**
 * Notification click handler.
 */
self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  if (event.action === 'view' || !event.action) {
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then(windowClients => {
        // Focus existing window if available
        for (const client of windowClients) {
          if (client.url.includes('seat-sense') && 'focus' in client) {
            return client.focus();
          }
        }
        // Open new window
        return clients.openWindow('./');
      })
    );
  }
});

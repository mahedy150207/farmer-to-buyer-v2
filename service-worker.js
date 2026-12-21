const CACHE_NAME = 'krishi-bazar-shell-v1';
const APP_SHELL = [
  './',
  './index.html',
  './market.html',
  './crop.html',
  './login.html',
  './farmer.html',
  './farmer-profile.html',
  './buyer.html',
  './admin.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/config.js',
  './js/api.js',
  './js/ui.js',
  './js/home.js',
  './js/market.js',
  './js/crop.js',
  './js/auth.js',
  './js/farmer.js',
  './js/farmer-profile.js',
  './js/buyer.js',
  './js/admin.js',
  './js/pwa.js',
  './images/pwa-icon-192.png',
  './images/pwa-icon-512.png',
  './images/apple-touch-icon.png',
  './images/hero-farmer.jpg',
  './images/logo.png',
  './images/pin.png',
  './images/about/deal.jpg',
  './images/about/delivery.jpg',
  './images/about/farmer.jpg',
  './images/about/market.jpg',
  './images/categories/dairy.jpg',
  './images/categories/fish.jpg',
  './images/categories/fruit.jpg',
  './images/categories/meat.jpg',
  './images/categories/rice.jpg',
  './images/categories/spice.jpg',
  './images/categories/veg.jpg',
  './images/farmers/abdul-karim.jpg',
  './images/farmers/anwar-hossain.jpg',
  './images/farmers/farida-khatun.jpg',
  './images/farmers/jahangir-alam.jpg',
  './images/farmers/motaleb-hossain.jpg',
  './images/farmers/nurul-haque.jpg',
  './images/farmers/rahima-begum.jpg',
  './images/farmers/salma-akter.jpg',
  './images/farmers/shafiqul-islam.jpg',
  './images/products/beef.jpg',
  './images/products/cauliflower.jpg',
  './images/products/chicken.jpg',
  './images/products/chilli.jpg',
  './images/products/eggs.jpg',
  './images/products/fish.jpg',
  './images/products/potato.jpg',
  './images/products/tomato.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('krishi-bazar-shell-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)));
          }
          return response;
        })
        .catch(async () => (await caches.match(request, { ignoreSearch: true })) || caches.match('./index.html'))
    );
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    const refresh = fetch(request).then(response => {
      if (response.ok && response.type === 'basic') cache.put(request, response.clone());
      return response;
    });
    if (cached) {
      event.waitUntil(refresh.catch(error => console.warn('PWA cache refresh failed:', error)));
      return cached;
    }
    return refresh;
  })());
});

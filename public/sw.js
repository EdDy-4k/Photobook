const CACHE_NAME = 'photobook-studio-v1';

// When the app is installed, save the main files
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(['/']);
    })
  );
});

// When the app needs a file, try the internet first. If offline, use the saved copy!
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
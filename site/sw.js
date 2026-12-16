const version = 'sl-eventhub-staging-0.2.1';
const shell = ['./','./index.html','./style.css?v=0.2.1','./app.js?v=0.2.1','./qr.js?v=0.2.1','./engine.js?v=0.2.1','./manifest.webmanifest?v=0.2.1','./icon.svg','./legasi-akhir-2027.webp'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('sl-eventhub-staging-') && key !== version)
    .map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !shell.some(path => new URL(path,self.registration.scope).href === url.href)) return;
  event.respondWith(fetch(event.request).catch(() => caches.open(version).then(cache => cache.match(event.request))));
});

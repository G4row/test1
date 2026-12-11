/* WSK Toolbox — service worker: the whole app works offline (e.g. at work without Wi-Fi).
   After changing any file, raise VERSION so phones pick up the new files. */
var VERSION = 'wsk-toolbox-13';
var FILES = [
  './', './index.html', './hub.html', './manifest.json', './core/theme.css', './core/i18n.js', './core/schema.js',
  './core/store.js', './core/apps.js', './core/bridge.js', './core/shell.js', './core/rain.js', './core/globe.js',
  './core/locations.js', './core/barcode.js', './core/menu.js', './app/login.js', './app/hub.js', './lib/xlsx.full.min.js',
  './fonts/JetBrainsMono.ttf', './fonts/VT323.ttf', './icons/favicon-32.png', './icons/apple-touch-icon.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-192.png', './icons/icon-maskable-512.png',
  './templates/WSK_master.xlsx', './wsk/abc.html', './wsk/advanced.js', './wsk/form.html', './wsk/i18n.js',
  './wsk/icons/apple-touch-icon.png', './wsk/icons/favicon-32.png', './wsk/icons/icon-192.png', './wsk/icons/icon-512.png',
  './wsk/icons/icon-maskable-192.png', './wsk/icons/icon-maskable-512.png', './wsk/inbound.html', './wsk/index.html',
  './wsk/inventory.html', './wsk/layout.html', './wsk/locations.html', './wsk/mod.html', './wsk/outbound.html',
  './wsk/picking.html', './wsk/qr.html', './wsk/root.js', './wsk/session.js', './wsk/stopwatch.html', './wsk/style.css',
  './wsk/warehouse.js', './sector/index.html', './rep2/css/style.css', './rep2/favicon.svg', './rep2/index.html',
  './rep2/js/app.js', './rep2/js/i18n.js', './rep2/js/rain.js', './rep2/js/store.js', './g4r2o0w/css/style.css',
  './g4r2o0w/data/cities.js', './g4r2o0w/data/coffeeshops.js', './g4r2o0w/favicon.svg', './g4r2o0w/index.html',
  './g4r2o0w/js/app.js', './g4r2o0w/js/config.js', './g4r2o0w/js/i18n.js', './g4r2o0w/js/rain.js', './g4r2o0w/js/store.js',
  './budget/index.html', './route/index.html', './route/plan2.html', './route/plan-switch.js', './core/plan.js',
  './heat/index.html'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('wsk-toolbox-') === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Cache first (fast + offline), then refresh the cached copy in the background.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      }).catch(function () {
        return hit || (req.mode === 'navigate' ? cache.match('./index.html') : Response.error());
      });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net;
    });
  }));
});

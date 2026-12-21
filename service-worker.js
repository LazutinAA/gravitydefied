const CACHE = "gravity-defied-root-v40";
const CORE = [
  "./index.html", "./web/", "./web/index.html", "./web/style.css", "./web/game.js",
  "./web/physics.js", "./web/levels.js", "./web/level-editor.js", "./web/fpmath.js", "./web/progress.js", "./web/records.js", "./web/settings.js", "./web/selection.js",
  "./web/manifest.webmanifest", "./web/icon.svg",
  "./assets/levels.mrg", "./res/drawable-hdpi/gd.png",
  "./res/drawable-hdpi/s_wheel1.png", "./res/drawable-hdpi/s_wheel2.png",
  "./res/drawable-hdpi/s_bluearm.png", "./res/drawable-hdpi/s_bluebody.png",
  "./res/drawable-hdpi/s_blueleg.png", "./res/drawable-hdpi/s_engine.png",
  "./res/drawable-hdpi/s_fender.png", "./res/drawable-hdpi/s_helmet.png",
  "./res/drawable-hdpi/s_steering.png",
  "./res/drawable-hdpi/s_flag_start0.png", "./res/drawable-hdpi/s_flag_start1.png",
  "./res/drawable-hdpi/s_flag_start2.png", "./res/drawable-hdpi/s_flag_finish0.png",
  "./res/drawable-hdpi/s_flag_finish1.png", "./res/drawable-hdpi/s_flag_finish2.png"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok && new URL(event.request.url).origin === self.location.origin) {
      const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy));
    }
    return response;
  })));
});

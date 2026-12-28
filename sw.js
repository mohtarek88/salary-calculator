/* Salary Calculator _ Mahmoud Wageeh - offline cache */
var CACHE = "salary-calculator-v9";
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-192.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./favicon.ico",
  "./favicon-32.png",
  "./favicon-180.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === CACHE ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;

  /* The page itself: network first, so a new version shows on the first launch.
     The cached copy is refreshed from the network and kept as the offline fallback. */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put("./index.html", copy);
          }).catch(function () {});
        }
        return response;
      }).catch(function () {
        return caches.match("./index.html").then(function (hit) {
          if (hit) return hit;
          return caches.match(request).then(function (fallback) {
            return fallback || new Response("", { status: 504, statusText: "offline" });
          });
        });
      })
    );
    return;
  }

  /* Everything else (icons, manifest): cache first. */
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (response) {
        var copy = response.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(request, copy);
        }).catch(function () {});
        return response;
      }).catch(function () {
        return new Response("", { status: 504, statusText: "offline" });
      });
    })
  );
});

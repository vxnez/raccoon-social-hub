const CACHE_NAME = "vaan-afk-shell-v2";
const SHELL_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/favicon.svg",
  "./assets/icon.svg",
  "./assets/raccoon-avatar.svg",
  "./assets/grid.svg",
  "./assets/vaan/vaan%20(1).jpg",
  "./assets/vaan/vaan%20(2).jpg",
  "./assets/vaan/vaan%20(3).jpg",
  "./assets/vaan/vaan%20(4).jpg",
  "./assets/vaan/vaan%20(5).jpg",
];
const BASE_URL = new URL("./", self.location.href);

function fetchAndCache(request) {
  return fetch(request).then((response) => {
    if (!response.ok) return response;
    return caches.open(CACHE_NAME)
      .then((cache) => cache.put(request, response.clone()))
      .then(() => response);
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_FILES.map((path) => new URL(path, BASE_URL))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("vaan-afk-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    if (self.navigator.onLine === false) {
      event.respondWith(
        caches.match(request).then((cached) => cached || caches.match(new URL("./index.html", BASE_URL))),
      );
      return;
    }

    const refresh = fetchAndCache(request);
    event.waitUntil(refresh.then(() => undefined, (error) => {
      console.warn("No se pudo actualizar la página en caché.", error);
    }));
    event.respondWith(
      caches.match(request).then((cached) => cached || refresh).catch(async (error) => {
        const fallback = await caches.match(new URL("./index.html", BASE_URL));
        if (fallback) return fallback;
        throw error;
      }),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetchAndCache(request)),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destination = event.notification.data && event.notification.data.url;
  if (!destination) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => "focus" in client);
      if (existing) return existing.focus().then(() => existing.navigate(destination));
      return self.clients.openWindow(destination);
    }),
  );
});

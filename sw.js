const CACHE_NAME = "vaan-afk-shell-v16";
const RUNTIME_CACHE = "vaan-afk-runtime-v10";
const SHELL_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/favicon.svg",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/brands/tiktok.svg",
  "./assets/brands/twitch.svg",
  "./assets/brands/instagram.svg",
  "./assets/brands/discord.svg",
  "./assets/brands/kick.svg",
  "./assets/brands/tiktok-dark.svg",
  "./assets/brands/kick-dark.svg",
  "./assets/vaan/vaan%20(1).jpg",
  "./assets/vaan/vaan%20(2).jpg",
  "./assets/vaan/vaan%20(3).jpg",
  "./assets/vaan/vaan%20(4).jpg",
  "./assets/vaan/vaan%20(5).jpg",
];
// Patrones que se cachean en tiempo de ejecución (stale-while-revalidate)
const RUNTIME_PATTERNS = [
  /\/assets\/vaan\//,            // fotos del carrusel
  /fonts\.googleapis\.com/,      // Google Fonts CSS
  /fonts\.gstatic\.com/,         // archivos de fuente woff2
];
const BASE_URL = new URL("./", self.location.href);

function isRuntime(url) {
  return RUNTIME_PATTERNS.some((pattern) => pattern.test(url));
}

function fetchAndCache(request, cacheName) {
  return fetch(request).then((response) => {
    if (!response.ok || response.status !== 200) return response;
    return caches.open(cacheName).then((cache) => {
      cache.put(request, response.clone());
      return response;
    });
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
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("vaan-afk-") && key !== CACHE_NAME && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Solo peticiones GET del mismo origen o fuentes externas
  if (request.method !== "GET") return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.origin !== self.location.origin && !isRuntime(url)) return;

  // Navegaciones: network-first con fallback a cache (shell)
  if (request.mode === "navigate") {
    if (!navigator.onLine) {
      event.respondWith(
        caches.match(request).then((cached) => cached || caches.match(new URL("./index.html", BASE_URL))),
      );
      return;
    }
    const refresh = fetchAndCache(request, CACHE_NAME);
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

  // Recursos de tiempo de ejecución: stale-while-revalidate
  if (isRuntime(url)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) => {
        return cache.match(request).then((cached) => {
          const fetchPromise = fetchAndCache(request, RUNTIME_CACHE).catch(() => cached);
          return cached || fetchPromise;
        });
      }),
    );
    return;
  }

  // Resto de assets del shell: cache-first
  event.respondWith(
    caches.match(request).then((cached) => cached || fetchAndCache(request, CACHE_NAME)),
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
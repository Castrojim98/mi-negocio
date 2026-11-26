// Mi Negocio — permite abrir la app sin internet.
// Al cambiar la app, sube el número de versión para que la tablet tome los archivos nuevos.
const VERSION = "mi-negocio-v1";
const ARCHIVOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ARCHIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== VERSION).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

// Responde de inmediato con lo guardado en la tablet y, si hay internet,
// actualiza la copia en segundo plano para la próxima vez que se abra.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const guardado = await cache.match(req, { ignoreSearch: true });
      const deRed = fetch(req)
        .then((resp) => {
          if (resp && resp.ok) cache.put(req, resp.clone());
          return resp;
        })
        .catch(() => null);

      if (guardado) {
        event.waitUntil(deRed);
        return guardado;
      }
      const resp = await deRed;
      if (resp) return resp;
      if (req.mode === "navigate") {
        const inicio = await cache.match("./index.html");
        if (inicio) return inicio;
      }
      return new Response("Sin conexión", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    })
  );
});

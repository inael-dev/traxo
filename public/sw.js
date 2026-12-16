const VERSION = "v2.0";
const STATIC = `traxo-static-${VERSION}`;
const PAGES = `traxo-pages-${VERSION}`;
const VIDEOS = "traxo-videos-v1"; // mesmo nome de VIDEO_CACHE em lib/data/media.ts
const KEEP = [STATIC, PAGES, VIDEOS];

const PAGE_TIMEOUT_MS = 3500;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Outras origens e a API vão direto para a rede, sem passar por aqui.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/videos/") && url.pathname.endsWith(".mp4")) {
    e.respondWith(video(e, req, url));
    return;
  }

  if (req.mode === "navigate") {
    e.respondWith(page(req));
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/_next/image") ||
    /\.(png|jpg|jpeg|svg|ico|woff2?)$/.test(url.pathname);
  if (isStatic) {
    e.respondWith(cacheFirst(req));
  }
  // O resto (dados de navegação do Next) segue pela rede.
});

async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const cached = await cache.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

// Página: rede primeiro; se o sinal estiver ruim ou sem rede, usa a última cópia.
async function page(req) {
  const cache = await caches.open(PAGES);
  const cached = await cache.match(req, { ignoreSearch: true });

  const network = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });

  if (!cached) return network;

  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), PAGE_TIMEOUT_MS));
  try {
    const res = await Promise.race([network, timeout]);
    return res && res.ok ? res : cached;
  } catch {
    return cached;
  }
}

// Vídeo: o player pede pedaços (Range). Com o arquivo inteiro guardado,
// os pedaços saem da cópia local; sem ele, a rede atende e o arquivo é guardado.
async function video(e, req, url) {
  const cache = await caches.open(VIDEOS);
  const cached = await cache.match(url.pathname);

  if (!cached) {
    e.waitUntil(
      fetch(url.pathname)
        .then((res) => (res.status === 200 ? cache.put(url.pathname, res) : undefined))
        .catch(() => {})
    );
    return fetch(req);
  }

  const blob = await cached.blob();
  const size = blob.size;
  const base = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes" };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");

  if (!range) {
    return new Response(blob, { status: 200, headers: { ...base, "Content-Length": String(size) } });
  }

  let start;
  let end;
  if (range[1] === "") {
    // "bytes=-N": os últimos N bytes
    start = Math.max(0, size - Number(range[2]));
    end = size - 1;
  } else {
    start = Number(range[1]);
    end = range[2] === "" ? size - 1 : Math.min(Number(range[2]), size - 1);
  }
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }

  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      ...base,
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
    },
  });
}

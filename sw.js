/* 箱根駅伝シミュレーションゲーム PWA service worker
   index.html（地図画像埋め込み済み）とアイコンをキャッシュしてオフライン起動できるようにする。
   ゲームを更新したら CACHE_NAME のバージョンを上げること。 */
const CACHE_NAME = "hakone-ekiden-pwa-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* Google Fonts 等の外部リクエストはネットワーク優先。
     オフライン時は失敗しても端末フォントで表示される（index.html側でフォールバック済み）。 */
  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(req).catch(() => new Response("", { status: 504 })));
    return;
  }

  /* 同一オリジン：キャッシュ優先、なければネットワーク＋キャッシュ保存。
     ナビゲーションで失敗したらキャッシュ済み index.html を返す。 */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached || caches.match("./index.html"));
      return cached || network;
    })
  );
});

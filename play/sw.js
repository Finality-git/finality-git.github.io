// Immortal Dynasty web: keep the game's pictures and sounds on the device.
//
// The web host only lets a browser keep files for 10 minutes, so without this
// every backdrop downloads again and the screen sits dark until it arrives.
// The app never has this problem: its art ships inside it.
//
// Only art (images and audio under this folder) goes through here, cache first.
// The page, the game code and anything on another server (saves, accounts)
// are left to the network as usual.
//
// Changed a picture but kept its file name? Bump ART_CACHE so players fetch it again.
const ART_CACHE = "id-art-v1";
const ART = /\.(webp|png|jpe?g|gif|svg|mp3|ogg|wav|m4a)$/i;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("id-art-") && k !== ART_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (!ART.test(url.pathname)) return;
  event.respondWith(
    caches.open(ART_CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => {});
      return res;
    }),
  );
});

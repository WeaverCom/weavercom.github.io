// Weaver offline cache, build 7242c517d633. Pages are served network-first (new deploys show up at once),
// hashed assets cache-first; fonts are cached the first time they're used. Only this site's own files are
// cached; requests to other sites (the user's AI provider, Firebase) never pass through here.
const CACHE = "weaver-7242c517d633";
const FILES = ["./","theme-init.js","favicon.png","logo.svg","icon-512.png","manifest.webmanifest","assets/anthropic-C2a4-ZeV.js","assets/dist-js-7_GiIzBy.js","assets/dist-js-AKfhfq76.js","assets/dist-js-BooX9lCu.js","assets/dist-js-C5acRcCg.js","assets/dist-js-DkrSQlii.js","assets/gemini-Dq8sty6k.js","assets/index-CAtwSGXU.css","assets/index-nBdIWw4X.js","assets/node.browser-CEb7PsdT.js","assets/node.browser-CHTtYWow.js","assets/openai-B1aJJimJ.js","assets/openai-BqAldQdJ.js","assets/pack-BY0CYEMD.js","assets/pack-C0py5mJJ.js","assets/sdk-DoN7ckG-.js","assets/tools-BgJiBGix.js","assets/web-D29Tf4kp.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("weaver-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put("./", copy));
          return r;
        })
        .catch(() => caches.match("./")),
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(
      (hit) =>
        hit ||
        fetch(e.request).then((r) => {
          if (r.ok && url.pathname.includes("/assets/")) {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return r;
        }),
    ),
  );
});

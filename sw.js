// Weaver offline cache, build a9eb53606f9c. Pages are served network-first (new deploys show up at once),
// hashed assets cache-first; fonts are cached the first time they're used. Only this site's own files are
// cached; requests to other sites (the user's AI provider, Firebase) never pass through here.
const CACHE = "weaver-a9eb53606f9c";
const FILES = ["./","theme-init.js","favicon.png","logo.svg","icon-512.png","manifest.webmanifest","assets/anthropic-CnfmIpDp.js","assets/dist-js-CKRJnypo.js","assets/dist-js-CnGQxGr3.js","assets/dist-js-DqyHsB63.js","assets/dist-js-DuIlmmsf.js","assets/dist-js-H6ZcT0wG.js","assets/drag-measure-B5_im6FD.js","assets/gemini-SP48S0rZ.js","assets/index-CYoM0Eq1.css","assets/index-Cok8bTg0.js","assets/layout-fetched-BjUu1VtI.js","assets/measure-D-kvpX9A.js","assets/node.browser-B6NPx_wi.js","assets/node.browser-BX2F3rlL.js","assets/openai-CYtG-X0B.js","assets/openai-eUrpB-Tr.js","assets/pack-BY0CYEMD.js","assets/pack-C0py5mJJ.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/sdk-MVaNA8td.js","assets/tools-BoTHNJcy.js","assets/web-BgSuOefX.js"];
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

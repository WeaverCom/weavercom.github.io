// Weaver offline cache, build 6a0e30dc1072. Pages are served network-first (new deploys show up at once),
// hashed assets cache-first; fonts and sounds are cached the first time they're used. Only this site's own files are
// cached; requests to other sites (the user's AI provider, Firebase) never pass through here.
// Earlier builds' caches stay while a page from before the deploy may still be open: the site no longer has the
// files that page hasn't loaded yet. They go once a page of this build is the only one open.
const CACHE = "weaver-6a0e30dc1072";
const FILES = ["./","theme-init.js","favicon.png","logo.svg","icon-512.png","manifest.webmanifest","assets/CampaignsView-CwIgwVSy.js","assets/HelpView-Bv8we7UF.js","assets/PacksView-CWDyaeHD.js","assets/SettingsView-CIGbhU-r.js","assets/Workshop-BOzBmlnb.js","assets/anthropic-CxbiPhg7.js","assets/argon2-CT6eWjKm.js","assets/decompress-W8FIgzvw.js","assets/dist-B7rG4it5.js","assets/dist-C8C2ir2P.js","assets/dist-CIrhS16d.js","assets/dist-CXR3uoo1.js","assets/dist-DUoORJZU.js","assets/dist-js-BrUfsf1S.js","assets/dist-js-ChW-zLbA.js","assets/dist-js-D-dCDIBs.js","assets/dist-js-DVTZOkze.js","assets/dist-js-ja1t2det.js","assets/drag-measure-CH-k3XUS.js","assets/es-kPvrz_JV.js","assets/gemini-CKhWmEa4.js","assets/index-BKqMksvM.js","assets/index-ScdPsA3H.css","assets/layout-fetched-CD1wXExf.js","assets/measure-Cqd_LZEb.js","assets/node.browser-DUvYU60e.js","assets/node.browser-x6rFuOPc.js","assets/openai-BJoUOqI5.js","assets/openai-DOdipJDG.js","assets/pack-CPU3QiwY.js","assets/pack-goje30Bm.js","assets/pt-DI2UBldw.js","assets/rolldown-runtime-BLXQ4ufn.js","assets/sdk-BbnRG8f6.js","assets/tools-Dw48l2JH.js","assets/undoHistory-fkoTd8UC.js","assets/web-8nBgRs2G.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => (f.startsWith("assets/") ? f : new Request(f, { cache: "no-cache" }))))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(self.clients.claim());
});
// A page sends the paths of the scripts and styles it runs on, and is told whether they are this build's.
// Its fonts are kept too: on a first visit they load before this worker can see them.
self.addEventListener("message", (e) => {
  if (e.data?.type !== "weaver-build" || !e.ports[0]) return;
  const mine = new Set(FILES.map((f) => new URL(f, self.registration.scope).pathname));
  const current = e.data.files.every((f) => mine.has(f));
  e.ports[0].postMessage(current);
  if (!current) return;
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(e.data.fonts.map(async (f) => (await cache.match(f)) || cache.add(f).catch(() => undefined)));
      if ((await self.clients.matchAll({ type: "window", includeUncontrolled: true })).length > 1) return;
      for (const k of await caches.keys()) if (k.startsWith("weaver-") && k !== CACHE) await caches.delete(k);
    })(),
  );
});
// This build's files first, then those an earlier build left for its open pages.
const cached = async (request) => (await (await caches.open(CACHE)).match(request)) || caches.match(request);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          if (r.ok) {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put("./", copy));
          }
          return r;
        })
        .catch(() => cached("./")),
    );
    return;
  }
  e.respondWith(
    cached(e.request).then(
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

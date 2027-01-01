// Weaver offline cache, build 1a01a4a3e05d. Pages are served network-first (new deploys show up at once),
// hashed assets cache-first; fonts and sounds are cached the first time they're used. Only this site's own files are
// cached; requests to other sites (the user's AI provider, Firebase) never pass through here.
// Earlier builds' caches stay while a page from before the deploy may still be open: the site no longer has the
// files that page hasn't loaded yet. They go once a page of this build is the only one open.
const CACHE = "weaver-1a01a4a3e05d";
const FILES = ["./","theme-init.js","favicon.png","logo.svg","icon-512.png","manifest.webmanifest","assets/Adventures-_CvTsESp.js","assets/AssistantPanel-B32THIgu.js","assets/Blocks-DINxzGhs.js","assets/Bridge-DvMAPGPJ.js","assets/CampaignsView-CpdkyEEq.js","assets/CharacterView-De09gvv1.js","assets/Compendium-C8Nz5S-i.js","assets/ConnectWizard-CmdOi9En.js","assets/ContentRules-cNLgRHzV.js","assets/DisplayScreen-BkSvwJUg.js","assets/HelpView-CNHCCFhg.js","assets/MapView-pfl99DBV.js","assets/Markdown-15Bch1q0.js","assets/PacksView-BQK-iCi2.js","assets/PlayView-D7mo-nfT.js","assets/Rolls-C0tKdKYF.js","assets/SettingsView-DNKumemV.js","assets/ShareOnline-DyPm2HWX.js","assets/SystemGoals-DS4vkNqZ.js","assets/SystemView-D-KxmVJ-.js","assets/UndoRedo-BkjgO1cI.js","assets/Workshop-qmN9C6Ey.js","assets/anthropic-DWZBJwkm.js","assets/apply-C4-hR5Cm.js","assets/argon2-CH1I7eir.js","assets/decode-B3WkpEdR.js","assets/decompress-W8FIgzvw.js","assets/dist-5eWu1J1n.js","assets/dist-C8C2ir2P.js","assets/dist-CIrhS16d.js","assets/dist-CXR3uoo1.js","assets/dist-DUoORJZU.js","assets/dist-js-9yrvx8J6.js","assets/dist-js-C3aVBq1d.js","assets/dist-js-CivNO7wP.js","assets/dist-js-Cok2Fnwh.js","assets/dist-js-DWJTeUSR.js","assets/drag-measure-Dgvn7thX.js","assets/es-BZDyHfby.js","assets/folder-open-0GWw4bMV.js","assets/gemini-DTAWaZR0.js","assets/index-CMEEz6x-.js","assets/index-DxbNRar8.css","assets/layout-fetched-D91p1uRb.js","assets/lightbulb-vApSnqdU.js","assets/measure-bQZIYc2K.js","assets/node.browser-CO8_eINO.js","assets/node.browser-Dz1JZxZO.js","assets/node.browser-xeDuzJSh.js","assets/openai-Ds6ghwIj.js","assets/openai-XXWvnv7H.js","assets/pack-C-zOupBs.js","assets/pack-CJi0KDKk.js","assets/pack-CWMXHZNC.js","assets/palette-DpUCwJbd.js","assets/progress-CamnR_QO.js","assets/providers-D0kJ7sop.js","assets/pt-CV-3QKWp.js","assets/quickstart-BynA3fYu.js","assets/redo-2-Caua591s.js","assets/rich-D1XLCKI1.js","assets/sdk-CPvcjnkk.js","assets/sheet-CxKxC_8z.js","assets/tools-BTpQ7g0H.js","assets/undoHistory-3n8AHqQC.js","assets/undoKeys-Dfi7nl8F.js","assets/web-DZ5aP1pa.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => (f.startsWith("assets/") ? f : new Request(f, { cache: "no-cache" }))))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(self.clients.claim());
});
// A page sends the paths of the scripts and styles it runs on, and is told whether they are this build's.
// Its fonts are kept too: on a first visit they load before this worker can see them.
const keepFonts = async (fonts) => {
  const cache = await caches.open(CACHE);
  await Promise.all(fonts.map(async (f) => (await cache.match(f)) || cache.add(f).catch(() => undefined)));
};
self.addEventListener("message", (e) => {
  if (e.data?.type === "weaver-fonts") e.waitUntil(keepFonts(e.data.fonts));
  if (e.data?.type !== "weaver-build" || !e.ports[0]) return;
  const mine = new Set(FILES.map((f) => new URL(f, self.registration.scope).pathname));
  const current = e.data.files.every((f) => mine.has(f));
  e.ports[0].postMessage(current);
  if (!current) return;
  // Only now, with the page loaded: a reload that's under way when workers switch can hang for good.
  self.skipWaiting();
  e.waitUntil(
    (async () => {
      await keepFonts(e.data.fonts);
      if (self.registration.waiting || (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).length > 1) return;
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

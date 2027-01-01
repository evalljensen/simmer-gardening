const CACHE = 'simmer-gardens-v41';
const files = [
  './',
  'index.html',
  'manifest.json',
  'style.css',
  'icon.svg',
  'garden-32.png',
  'garden-192.png',
  'garden-512.png',
  'favicon.svg',
  'apple-touch-icon.png',
  'icons.svg',
  'app.js',
  'atlas.js',
  'starter.js',
  'ui.js',
  'analysis.js',
  'analytics.js',
  'metrics.js',
  'month.js',
  'traits.js',
  'vision.js',
  'balance.js',
  'care.js',
  'reading.js',
  'essays.js',
  'readingFigures.js',
  'garden.js',
  'planner.js',
  'orders.js',
  'buying.js',
  'photos.js',
  'library.js',
  'guidebook.js',
  'elevation.js',
  'flowers.js',
  'survey.js',
  'timeline.js',
  // Example attachments
  'plans/scatter-seeds.pdf',
  'plans/jasmine.pdf',
  'plans/dried-flowers.pdf',
  'plans/after-the-crocuses.html',
  'plans/after-the-crocuses.pdf',
  'plans/after-the-crocuses.csv',
  'plans/edibles-2027.pdf',
  'plans/mail-order-2027.pdf',
  'plans/mail-order-2027.xlsx',
  'plans/winter-by-area.pdf',
  'plans/winter-buying.html',
  'plans/winter-buying.pdf',
  'plans/winter-buying.csv',
  ...[...'BCDEFGHIKLMN'].map((key) => 'plans/winter/' + key + '.jpg'),
  'plans/nursery/winter.png',
  'plans/nursery/february-order.csv',
  'plans/nursery/spring.png',
  'plans/nursery/summer.png',
  // End example attachments
];
const covers = files
  .filter((file) => file.endsWith('.pdf'))
  .map((file) => file.replace('plans/', 'plans/covers/').replace(/\.pdf$/, '.jpg'));
const data = [
  'garden',
  'guide_orders',
  'guide_pages',
  'encyclopedia',
  'plantings',
  'bulb_inventory',
  'intentions',
  'preferences',
  'maintenance_rules',
  'care',
  'absent_plants',
  'media',
  'observations',
  'monthly_plan',
  'growing_methods',
  'planting_ideas',
  'suppliers',
  'design',
  'credits',
];
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      await c.addAll(
        [...files, ...covers, ...data.map((f) => 'data/' + f + '.json')].map(
          (f) => new Request(new URL(f, self.registration.scope), { cache: 'reload' }),
        ),
      );
      const books = await (await c.match('data/guide_pages.json')).json();
      const extra = Object.keys(books).filter(id => !files.includes('plans/'+id+'.pdf'));
      if (extra.length) await c.addAll(extra.flatMap(id => ['plans/'+id+'.pdf','plans/covers/'+id+'.jpg']));
      const pages = Object.values(books).flat().map(p => p.image);
      for (let start = 0; start < pages.length; start += 6)
        await c.addAll(pages.slice(start, start + 6));
      const credits = await (await c.match('data/credits.json')).json();
      for (const key of Object.keys(credits)) await c.add('images/' + key + '.jpg').catch(() => {});
      const media = await (await c.match('data/media.json')).json();
      await Promise.all(
        media.filter((f) => f.path?.startsWith('yard/')).map((f) => c.add(f.path).catch(() => {})),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if ((k.startsWith('simmer-gardens-') || k === 'garden-compact-layering-v1') && k !== CACHE)
          await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    (async () => {
      const c = await caches.open(CACHE);
      const cached = await c.match(req, { ignoreSearch: true });
      if (cached && /\/(images|yard|plans\/(?:nursery|pages))\//.test(req.url)) return cached;
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (!res.ok && cached) return cached;
        if (res.ok) await c.put(req, res.clone()).catch(() => {});
        return res;
      } catch (e) {
        if (cached) return cached;
        throw e;
      }
    })(),
  );
});

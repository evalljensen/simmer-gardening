// Run from the directory to package, including a private copy for local use.
import fs from 'node:fs';
const read = (f) => fs.readFileSync(f, 'utf8');
const encode = (buf) => Buffer.from(buf).toString('base64');
const inline = (file) => encode(fs.readFileSync(file));
const data = Object.fromEntries(
  fs
    .readdirSync('data')
    .filter((f) => f.endsWith('.json'))
    .map((f) => [f.slice(0, -5), JSON.parse(read('data/' + f))]),
);
const paths = [
  ...Object.keys(data.credits).map((k) => 'images/' + k + '.jpg'),
  ...data.media.map((x) => x.path).filter(Boolean),
];
const images = Object.fromEntries(
  paths.map((f) => {
    if (!/^(images|walks|yard)\/[\w-]+\.jpg$/.test(f)) throw Error('Unexpected image path');
    return [f, 'data:image/jpeg;base64,' + inline(f)];
  }),
);
const plans = {};
for (const { image } of Object.values(data.guide_pages).flat()) {
  if (!/^plans\/pages\/[a-z0-9-]+\.webp$/.test(image)) throw Error('Invalid page asset');
  plans[image] = { type: 'image/webp', content: inline(image) };
}
const guides = (data.garden.journal_notes || []).filter((entry) => entry.guide || entry.pdfPages);
for (const { id, sheets, order, pdfPages, workbook } of [...(data.garden.journal_plans || []), ...guides]) {
  if (!/^[a-z0-9-]+$/.test(id)) throw Error('Unexpected plan id');
  if (sheets) {
    if (!/^[a-z0-9-]+$/.test(order)) throw Error('Unexpected order id');
    const csv = 'plans/nursery/' + order + '.csv';
    plans[csv] = { type: 'text/csv;charset=utf-8', content: inline(csv) };
    for (const sheet of sheets) {
      if (!/^[a-z0-9-]+$/.test(sheet.id)) throw Error('Unexpected sheet id');
      const image = 'plans/nursery/' + sheet.id + '.png';
      plans[image] = { type: 'image/png', content: inline(image) };
    }
    continue;
  }
  const cover = 'plans/covers/' + id + '.jpg';
  plans[cover] = { type: 'image/jpeg', content: inline(cover) };
  const path = 'plans/' + id;
  if (pdfPages) {
    if (workbook) {
      plans[path + '.xlsx'] = {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        content: inline(path + '.xlsx'),
      };
    }
    plans[path + '.pdf'] = { type: 'application/pdf', content: inline(path + '.pdf') };
    continue;
  }
  const html = read(path + '.html').replace(/\.\.\/((?:images|yard)\/[\w-]+\.jpg)/g, (_, file) => {
    if (!images[file]) throw Error('Missing plan photo ' + file);
    return images[file];
  }).replace(/src="(winter\/[A-N]\.jpg|nursery\/winter\.png)"/g, (_, file) =>
    `src="data:image/${file.endsWith('.png') ? 'png' : 'jpeg'};base64,${inline('plans/' + file)}"`);
  plans[path + '.html'] = { type: 'text/html;charset=utf-8', content: encode(html) };
  plans[path + '.pdf'] = { type: 'application/pdf', content: inline(path + '.pdf') };
  plans[path + '.csv'] = { type: 'text/csv;charset=utf-8', content: inline(path + '.csv') };
}
const imports = Object.fromEntries(
  fs
    .readdirSync('.')
    .filter((f) => f.endsWith('.js') && f !== 'sw.js')
    .map((f) => {
      const src = read(f)
        .replace(/from (['"])\.\//g, 'from $1')
        .replaceAll('icons.svg#', '#');
      return [f, 'data:text/javascript;base64,' + encode(src)];
    }),
);
const json = (x) => JSON.stringify(x).replaceAll('<', '\\u003c');
const scripts = [
  '<script id="simmer-bundle" type="application/json">' + json({ data, images, plans }) + '</script>',
  '<script type="importmap">' + json({ imports }) + '</script>',
  '<script type="module">import "app.js"</script>',
].join('\n');
const page = read('index.html')
  .replaceAll('icons.svg#', '#')
  .replace(/<link[^>]*rel="manifest"[^>]*>/, '')
  .replaceAll('?v=april', '')
  .replaceAll('garden-32.png', 'data:image/png;base64,' + inline('garden-32.png'))
  .replaceAll('favicon.svg', 'data:image/svg+xml;base64,' + inline('favicon.svg'))
  .replaceAll('apple-touch-icon.png', 'data:image/png;base64,' + inline('apple-touch-icon.png'))
  .replaceAll('icon.svg', 'data:image/svg+xml;base64,' + inline('icon.svg'))
  .replace(/<link[^>]*rel="stylesheet"[^>]*>/, () => '<style>' + read('style.css') + '</style>')
  .replace(
    '<body>',
    () =>
      '<body><div hidden>' +
      read('icons.svg') +
      '</div><!-- ' +
      read('LICENSE-lucide.txt').replaceAll('--', '–') +
      ' -->',
  )
  .replace(/<script type="module" src="app.js"><\/script>/, () => scripts);
fs.writeFileSync(process.argv[2] || 'Simmer-Gardens.html', page);

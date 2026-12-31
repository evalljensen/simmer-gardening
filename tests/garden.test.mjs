import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  files,
  established,
  range,
  inventory,
  trialOptions,
  comparison,
  tasks,
  notebook,
  comparePrice,
  ideaWindows,
  located,
} from '../garden.js';
const d = Object.fromEntries(
  files.map((f) => [
    f,
    JSON.parse(readFileSync(new URL('../data/' + f + '.json', import.meta.url))),
  ]),
);
d.encyclopedia.push(...d.design.candidates);
const names = d.garden.sections.map((s) => s.name);
const cherry = 'Cherry tree border',
  lawn = 'Flowering lawn';
const numbers = (v) => v.blooms.map((r) => r.length);
test('each area has a working guide, and every idea has a placement, a profile and a schedule', () => {
  assert.deepEqual(names.sort(), Object.keys(d.design.areas).sort());
  const options = trialOptions(d);
  for (const name of names) {
    const guide = d.design.areas[name];
    assert.ok(guide.steps && guide.aim && guide.check);
    for (const id of Object.keys(guide.ideas)) {
      const p = d.encyclopedia.find((p) => p.id === id);
      assert.ok(p?.calendar.flowering?.length && p.calendar.planting?.length, id);
      assert.ok(
        options.some((x) => x.plant_id === id) ||
          d.bulb_inventory.some((row) => row.plant_id === id && located(row) === name),
        id,
      );
      assert.ok(
        p.buy ||
          d.monthly_plan.shopping.some((x) => x.plant_id === id) ||
          d.bulb_inventory.some((x) => x.plant_id === id),
        id,
      );
    }
    assert.ok(comparison(d, name, {}).changes.length);
  }
});
test('repeated and shared records count once per profile, including foundation rosemary', () => {
  const v = inventory(d);
  assert.equal(v.plants.length, 46);
  assert.deepEqual(numbers(v), [1, 8, 19, 23, 19, 15, 8, 7, 2, 1, 0, 0]);
  assert.deepEqual(numbers(inventory(d, cherry)), [0, 2, 4, 5, 3, 2, 1, 1, 0, 0, 0, 0]);
  assert.equal(inventory(d, 'Back herb garden').plants[0].id, 'rosemary');
  assert.equal(v.plants.filter((p) => p.id === 'rosemary').length, 1);
  assert.equal(inventory(d, 'Carport trough').plants.length, 0);
});
test('spring planting is complete, including gifts and the tentative Blue Marlin split', () => {
  const order = d.bulb_inventory.filter((e) => e.plant_id.startsWith('crocus-'));
  assert.equal(order.length, 7);
  assert.equal(
    order.reduce((n, e) => n + (e.purchased_quantity || 0), 0),
    970,
  );
  assert.ok(order.every((e) => e.quantity === null && e.status === 'planted'));
  assert.ok(order.every((e) => inventory(d).base.has(e.plant_id)));
  assert.ok(!trialOptions(d).some((e) => order.some((x) => x.plant_id === e.plant_id)));
  const marlin = order.find((e) => e.plant_id === 'crocus-blue-marlin');
  assert.equal(marlin.location_status, 'tentative');
  const side = 'Full-shade side yard';
  assert.ok(inventory(d, cherry).base.has(marlin.plant_id));
  for (const id of [marlin.plant_id, 'iris', 'striped-squill', 'muscari-plumosum'])
    assert.ok(inventory(d, side).base.has(id));
  assert.equal(d.plantings.find((e) => e.location === side && e.plant_id === 'iris').quantity, 2);
  assert.deepEqual([...inventory(d, lawn).base], ['ipheion-jessie', 'narcissus-pueblo']);
  assert.deepEqual(
    inventory(d, lawn, 'purchased').added.map((p) => p.id),
    ['english-daisy'],
  );
  assert.ok(!inventory(d, 'all', 'planned').base.has('saffron-crocus'));
  for (const year of [2026, 2027])
    assert.ok(
      !tasks(d, year).some(
        (t) =>
          t.plant_id !== 'saffron-crocus' &&
          /remaining purchased bulbs|crocus|muscari|squill/i.test(t.title),
      ),
    );
});
test('roadside groups and shared views do not increase garden totals', () => {
  const road = 'Roadside border';
  assert.ok(inventory(d, road).base.has('crocus-mixed'));
  assert.ok(!inventory(d).base.has('crocus-mixed'));
  assert.deepEqual(
    d.plantings
      .filter((e) => e.plant_id === 'blueberry')
      .map((e) => [e.location, e.quantity, !!e.inventory_subset]),
    [
      [null, 5, false],
      [road, 3, true],
      ['Opposite curved border', 1, true],
      ['Back path', 1, true],
    ],
  );
  assert.equal(inventory(d).plants.filter((p) => p.id === 'blueberry').length, 1);
  for (const id of ['wild-rose', 'azalea', 'dogwood', 'rhododendron', 'hydrangea'])
    assert.ok(inventory(d, 'Backyard').base.has(id));
  assert.ok(inventory(d, 'Raised retaining wall').base.has('japanese-maple'));
  assert.ok(inventory(d, 'Back herb garden').base.has('mint'));
  assert.ok(!inventory(d, 'Patio').base.has('rosemary'));
  for (const id of ['sword-fern', 'rhododendron', 'moss'])
    assert.ok(inventory(d, 'Back path').base.has(id));
});
test('walks link to real profiles and distinguish observations from estimates', () => {
  assert.equal(new Set(d.media.map((f) => f.id)).size, d.media.length);
  for (const f of d.media) {
    assert.ok(f.areas.every((a) => names.includes(a)));
    assert.ok((f.plants || []).every((id) => d.encyclopedia.some((p) => p.id === id)));
    assert.ok((f.blooms || []).every((id) => f.plants.includes(id)));
    if (f.path) {
      assert.equal(f.path, 'yard/' + f.id + '.jpg');
      const photo = readFileSync(new URL('../' + f.path, import.meta.url));
      assert.equal(photo.readUInt16BE(0), 0xffd8);
      for (const tag of ['Exif', 'GPSLatitude', 'GPSLongitude', 'http://ns.adobe'])
        assert.ok(!photo.includes(tag));
    }
  }
  assert.deepEqual(d.media.find((f) => f.id === 'full-11').areas, ['Back path']);
  assert.ok(
    d.observations.some(
      (n) => n.kind === 'Flowering' && n.area === 'Backyard' && n.plant === 'hydrangea',
    ),
  );
});
test('old backyard notes and valid trials survive while completed bulb trials drop out', () => {
  const old = 'Backyard upper garden';
  const saved = notebook(d, {
    notes: [{ area: old, plant: '', date: '2026-06-15', kind: 'Survey', note: 'Stones' }],
    trials: { geranium: old, 'crocus-blue-pearl': lawn, 'striped-squill': cherry },
    methods: {},
    checks: {},
  });
  assert.deepEqual(saved.trials, { geranium: 'Backyard' });
  assert.equal(saved.notes[0].area, 'Backyard');
});
test('the cherry combination is isolated from other trial placements and does not change planted stock', () => {
  const { ids, changes } = comparison(d, cherry, {});
  assert.deepEqual(ids, ['hardy-fuchsias', 'japanese-anemones', 'geranium']);
  assert.deepEqual(
    changes.slice(-3).map((x) => [x.m, x.before, x.after]),
    [
      ['Aug', 1, 4],
      ['Sep', 0, 3],
      ['Oct', 0, 3],
    ],
  );
  assert.ok(!comparison(d, cherry, { geranium: 'Hillside' }).ids.includes('geranium'));
  assert.equal(inventory(d, cherry).plants.length, 7);
  assert.equal(comparison(d, 'Vegetable garden', {}).phase, 'harvest');
});
test('shopping and care respect specific years, crop methods and research holds', () => {
  const current = tasks(d, 2026),
    next = tasks(d, 2027, { tomatoes: ['Buy seeds'] });
  assert.ok(current.some((t) => t.title === 'Repair sprinklers'));
  assert.ok(!next.some((t) => t.title === 'Repair sprinklers'));
  assert.ok(next.some((t) => t.section === 'Back path'));
  assert.ok(next.some((t) => t.title.startsWith('Buy seeds') && t.plant_id === 'tomatoes'));
  assert.ok(!next.some((t) => t.plant_id === 'autumn-flowering-crocuses'));
  const saffron = next.filter((t) => t.plant_id === 'saffron-crocus');
  assert.deepEqual(
    saffron.map((t) => [t.group, t.months]),
    [
      ['shopping', [6, 7, 8]],
      ['planting', [8, 9]],
    ],
  );
  assert.ok(inventory(d, 'all', 'planned').added.some((p) => p.id === 'saffron-crocus'));
  assert.ok(!inventory(d, 'all').base.has('saffron-crocus'));
});
test('annual windows join across December and January', () => {
  assert.equal(range([2, 11, 12, 1, 2, 7]), 'Jul, Nov–Feb');
  assert.equal(range([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 'Year-round');
  assert.deepEqual(ideaWindows({ method: 'Direct sow', months: [1, 3] }).purchase, [12, 2]);
});
test('notebook round trip accepts only valid choices and known areas', () => {
  const raw = {
    trials: {
      geranium: cherry,
      'autumn-flowering-crocuses': lawn,
      'crocus-blue-pearl': 'Carport trough',
    },
    checks: { spring: true },
    notes: [
      {
        date: '2026-06-01',
        area: cherry,
        plant: 'geranium',
        note: 'First buds',
        kind: 'Site note',
      },
    ],
    methods: { peas: [], fake: ['no'] },
  };
  const restored = notebook(d, raw);
  assert.deepEqual(restored.trials, { geranium: cherry });
  assert.deepEqual(restored.methods, { peas: [] });
  assert.deepEqual(restored.notes, raw.notes);
  assert.throws(() => notebook(d, { ...raw, notes: [{}] }));
});
test('the bulk price target strictly exceeds 30 percent', () => {
  assert.equal(comparePrice(200, 100, 70).meetsTarget, false);
  assert.equal(comparePrice(200, 100, 69.99).meetsTarget, true);
  assert.equal(comparePrice(0, 100, 70), null);
});
test('reference images are attributed and available offline', () => {
  const images = readdirSync(new URL('../images/', import.meta.url));
  assert.deepEqual(
    images.sort(),
    Object.keys(d.credits)
      .map((k) => k + '.jpg')
      .sort(),
  );
  for (const credit of Object.values(d.credits))
    assert.ok(credit.author && credit.license && credit.url.startsWith('https://'));
});

import { monthlyEvidence } from '../timeline.js';
test('a survey, a single quiet visit and a repeated gap are distinct from a confirmed bloom', () => {
  const row = { area: cherry, date: '2026-05-02', kind: 'No bloom seen' };
  const may = (rows) => monthlyEvidence(rows, cherry, 2026)[4].status;
  assert.equal(
    may([
      { ...row, area: lawn },
      { ...row, date: '2025-05-02' },
    ]),
    'Unseen',
  );
  assert.equal(may([{ ...row, kind: 'Survey' }]), 'Survey only');
  assert.equal(may([row, row, { ...row, date: '2026-05-12', plant: 'apple' }]), 'Revisit');
  const two = [row, { ...row, date: '2026-05-12' }];
  assert.equal(may(two), 'Check gap');
  assert.equal(may([...two, { ...row, kind: 'Flowering' }]), 'Flowering');
});
test('camera plans are proposals linked to named viewpoints and valid source frames', () => {
  const plan = d.garden.camera_plan;
  assert.equal(plan.length, 10);
  assert.equal(plan.filter((x) => !x.optional).length, 6);
  for (const c of plan)
    assert.ok(
      d.garden.sections
        .find((a) => a.name === c.area)
        .viewpoints.some((p) => p.name === c.viewpoint),
    );
  for (const s of d.garden.sections)
    for (const spot of s.viewpoints || [])
      for (const id of spot.frames)
        assert.ok(
          d.media.some((f) => f.id === id && f.areas.includes(s.name)),
          id,
        );
});

import { layerFor, simultaneous } from '../balance.js';
import { analysis } from '../analysis.js';
import { D, local, state, now } from '../ui.js';
import { journal, journalNoteForm } from '../library.js';
import { openAlbum, inspirationAlbum } from '../vision.js';

test('dated wishes and personal notes stay out of the evidence and survive notebook exports', () => {
  Object.assign(D, d);
  const legacy = { checks: {}, notes: [], trials: {}, methods: {} };
  const draft = { date: '2026-12-18', kind: 'Wish', area: 'all', note: 'I want <white> flowers.' };
  assert.deepEqual(notebook(d, legacy).journalNotes, []);
  const restored = notebook(d, { ...legacy, journalNotes: [{ ...draft, guide: true }] });
  assert.deepEqual(restored.journalNotes, [draft]);
  assert.deepEqual(restored.notes, []);
  assert.deepEqual(notebook(d, restored), restored);
  for (const invalid of [{ date: '2026-02-29' }, { kind: 'Flowering' }, { note: ' ' }, { area: 'elsewhere' }])
    assert.throws(() => notebook(d, { ...legacy, journalNotes: [{ ...draft, ...invalid }] }));
  const previous = local.journalNotes;
  const evidence = JSON.stringify([D.observations, D.plantings, local.notes, local.trials]);
  try {
    local.journalNotes = restored.journalNotes;
    const html = journal();
    assert.match(html, /I want &lt;white&gt; flowers/);
    assert.match(html, /id="journal\/winter-fragrance"[\s\S]*?datetime="2026-12-19"/);
    assert.match(html, /id="journal\/brent-beckys-quality"[\s\S]*?datetime="2026-12-20"/);
    assert.ok(html.indexOf('brent-beckys-quality') < html.indexOf('winter-fragrance'));
    assert.ok(html.indexOf('winter-fragrance') < html.indexOf('I want &lt;white&gt;'));
    assert.ok(html.indexOf('I want &lt;white&gt;') < html.indexOf('id="journal/nursery-guides"'));
    assert.match(journalNoteForm('0'), /value="2026-12-18"/);
    assert.equal(JSON.stringify([D.observations, D.plantings, local.notes, local.trials]), evidence);
  } finally {
    local.journalNotes = previous;
  }
});

test('mail-order calendar and PDF share the December 21 entry above the December 20 area plan', () => {
  Object.assign(D, d);
  const html = journal((file) => 'bundle/' + file);
  assert.match(html, /id="journal\/mail-order-2027"[\s\S]*?datetime="2026-12-21"[\s\S]*?id="journal\/winter-by-area"[\s\S]*?datetime="2026-12-20"/);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const ext of ['pdf', 'xlsx']) {
    const path = 'plans/mail-order-2027.' + ext;
    assert.ok(html.includes('href="bundle/' + path + '"'));
    assert.ok(sw.includes(path));
    assert.ok(readFileSync(new URL('../' + path, import.meta.url)).length > 0);
  }
});

test('area guide links directly to the cached PDF in site and portable journals', () => {
  Object.assign(D, d);
  const path = 'plans/winter-by-area.pdf';
  const html = journal((file) => 'bundle/' + file);
  assert.ok(html.includes('id="journal/winter-by-area"'));
  assert.ok(html.includes('href="bundle/' + path + '"'));
  assert.ok(html.includes('Open 5-page PDF'));
  assert.ok(!html.includes('winter-by-area.html') && !html.includes('winter-by-area.csv'));
  assert.ok(readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes(path));
  assert.equal(readFileSync(new URL('../' + path, import.meta.url)).toString('ascii', 0, 5), '%PDF-');
});

test('winter buying guide covers every map letter and its three price scenarios agree', () => {
  Object.assign(D, d);
  const winter = d.garden.journal_plans.find((p) => p.id === 'nursery-guides').sheets[0];
  const cache = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const guide = readFileSync(new URL('../plans/winter-buying.html', import.meta.url), 'utf8');
  const site = journal();
  for (const ext of ['html', 'pdf', 'csv']) {
    const path = 'plans/winter-buying.' + ext;
    assert.ok(site.includes(`href="${path}"`) && cache.includes(path));
  }
  const rows = readFileSync(new URL('../plans/winter-buying.csv', import.meta.url), 'utf8')
    .trim().split(/\r?\n/).slice(1).map((row) => row.slice(1, -1).split('","'));
  assert.equal(rows.length, 14);
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
  for (const [key, area, , , , base, extra, full, cost, subtotal, max] of rows) {
    const plant = winter.plants.find((p) => p.key === key);
    assert.equal(plant.area, +area);
    assert.equal(parseInt(plant.label), +full);
    assert.equal(+base + +extra, +full);
    assert.equal((cost * base).toFixed(2), subtotal);
    assert.equal((cost * full).toFixed(2), max);
    assert.ok(guide.includes(`id="plant-${key}"`));
  }
  for (const [index, count, budget] of [[4, 11, 14997], [5, 28, 33633], [7, 68, 101764]]) {
    assert.equal(rows.reduce((sum, r) => sum + Number(r[index]), 0), count);
    assert.equal(rows.reduce((sum, r) => sum + Math.round(r[8] * 100) * r[index], 0), budget);
  }
});

test('the December 20 nursery sheets match the original shopping list and remain available offline', () => {
  Object.assign(D, d);
  const guides = D.garden.journal_plans.find((entry) => entry.id === 'nursery-guides');
  const plan = D.garden.journal_plans.find((entry) => entry.id === 'after-the-crocuses');
  assert.equal(guides.date, '2026-12-20');
  assert.equal(guides.related, plan.id);
  const html = journal();
  assert.ok(html.includes('href="#journal/nursery-guides"'));
  assert.ok(html.includes('<time datetime="2026-12-20">December 20, 2026</time>'));
  assert.ok(html.indexOf(guides.title) < html.indexOf(plan.title));
  const cache = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const sheets = guides.sheets;
  assert.deepEqual(sheets.map((s) => s.id), ['winter', 'spring', 'summer']);
  assert.equal((html.match(/<img src="plans\/nursery\//g) || []).length, 3);
  assert.ok(html.indexOf('Open planting plan') < html.indexOf('class="nursery-sheets"'));
  assert.match(html, /Print all 3 sheets/);
  const [winter, spring, summer] = sheets;
  const csv = readFileSync(new URL('../plans/after-the-crocuses.csv', import.meta.url), 'utf8');
  const rows = csv.trim().split('\n').slice(1).map((line) => line.slice(1, -1).split('","'));
  const order = 'plans/nursery/' + guides.order + '.csv';
  assert.ok(cache.includes(order));
  assert.ok(html.includes(`href="${order}" download=`));
  const lines = readFileSync(new URL('../' + order, import.meta.url), 'utf8').trim().split('\n').slice(1);
  assert.equal(winter.plants.length, lines.length);
  const totals = [0, 0, 0];
  const byArea = {};
  for (const [i, row] of lines.entries()) {
    const [zone, name, latin, original, extra, total] = row.slice(1, -1).split('","');
    const plant = winter.plants[i];
    assert.equal(+original + +extra, +total);
    assert.equal(plant.label, `${total} × ${name}`);
    assert.equal(plant.botanical, latin);
    assert.ok(plant.site.startsWith('#' + zone + ' '));
    if (+extra) assert.ok(plant.portion.endsWith(extra + ' optional'));
    totals[0] += +original;
    totals[1] += +extra;
    totals[2] += +total;
    byArea[zone] = (byArea[zone] || 0) + +extra;
  }
  assert.deepEqual(totals, [28, 40, 68]);
  assert.equal(byArea[7], 30);
  assert.equal(byArea[2], 10);
  const allPlants = sheets.flatMap((s) => s.plants);
  assert.equal(new Set(allPlants.map((p) => p.label.split(' × ')[1])).size, 28);
  assert.equal(allPlants.length, 28);
  for (const [phase, zone, name, latin, qty] of rows) {
    const sheet = phase.startsWith('Now') ? winter : phase.startsWith('Autumn') ? summer : spring;
    const plant = sheet.plants.find((p) => p.label.endsWith(' × ' + name));
    assert.ok(plant?.site.startsWith('#' + zone + ' '), name);
    assert.equal(plant.botanical, latin);
    if (sheet !== winter) assert.equal(plant.label, qty + ' × ' + name);
  }
  assert.equal(spring.plants.filter((p) => p.label.includes('Peony')).length, 2);
  assert.match(spring.tip, /potted peonies in May/);
  assert.match(summer.tip, /October or November/);
  for (const sheet of sheets) {
    const path = 'plans/nursery/' + sheet.id + '.png';
    assert.ok(cache.includes(`'${path}'`));
    assert.ok(html.includes(`href="${path}" download=`));
    assert.ok(html.includes(`src="${path}"`));
    const png = readFileSync(new URL('../' + path, import.meta.url));
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    assert.equal(png.readUInt32BE(16), 2400);
    assert.equal(png.readUInt32BE(20), 3600);
  }
});

test('each planting map shows the right areas, plant keys and seasonal quantities', () => {
  Object.assign(D, d);
  const { sheets } = d.garden.journal_plans.find((p) => p.id === 'nursery-guides');
  function checkViewBox(bounds) {
    const [x, y, w, h] = bounds.split(' ').map(Number);
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1200 && y + h <= 1800);
  }
  for (const sheet of sheets) {
    assert.equal(new Set(sheet.plants.map((p) => p.key)).size, sheet.plants.length);
    assert.deepEqual(new Set(sheet.plants.map((p) => p.area)), new Set(sheet.beds.map((b) => b.area)));
    for (const bed of sheet.beds) {
      checkViewBox(bed.diagram);
      let total = 0;
      let optional = 0;
      for (const p of sheet.plants.filter((p) => p.area === bed.area)) {
        checkViewBox(p.symbol);
        assert.ok(p.site.startsWith(`#${bed.area} ${bed.name} · `));
        total += parseInt(p.label);
        optional += p.portion === 'Optional' ? 1 : Number(p.portion?.match(/(\d+) optional/)[1] || 0);
      }
      assert.equal(parseInt(bed.quantity), total - optional);
      assert.equal(Number(bed.quantity.match(/(\d+) optional/)?.[1] || 0), optional);
    }
  }
  try {
    for (const area of [1, 2, 3, 7, 10]) {
      state.nurseryArea = area;
      const html = journal().split('<div class="nursery-sheets">')[0];
      assert.equal((html.match(/class="bed-map"/g) || []).length, area <= 2 ? 3 : 2);
      for (const plant of sheets.flatMap((s) => s.plants))
        assert.equal(html.includes(plant.label), plant.area === area, plant.label);
    }
  } finally {
    state.nurseryArea = 0;
  }
});

test('the December journal plan links to all three public files without recording a survey', () => {
  Object.assign(D, d);
  const before = JSON.stringify([D.observations, local, D.plantings]);
  const html = journal();
  const id = 'after-the-crocuses';
  assert.ok(html.includes(`href="#journal/${id}"`));
  assert.match(html, /<time datetime="2026-12-19">December 19, 2026<\/time> · Planting proposal/);
  const cache = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const ext of ['html', 'pdf', 'csv']) {
    const path = `plans/${id}.${ext}`;
    assert.ok(html.includes(`href="${path}"`));
    assert.ok(cache.includes(`'${path}'`));
    const file = readFileSync(new URL('../' + path, import.meta.url));
    if (ext === 'pdf') assert.equal(file.subarray(0, 5).toString(), '%PDF-');
    if (ext === 'csv') assert.equal(file.toString().trim().split('\n').slice(1).length, 23);
    if (ext === 'html') {
      const plan = file.toString();
      assert.ok(plan.includes(`href="../#journal/${id}"`));
      const photos = [...plan.matchAll(/<img\s+src="\.\.\/(yard\/[^"]+)"/g)];
      assert.equal(photos.length, 5);
      for (const [, path] of photos) assert.ok(d.media.some((f) => f.path === path));
    }
  }
  assert.ok(journal((file) => 'blob:portable/' + file).includes(`href="blob:portable/plans/${id}.html"`));
  assert.equal(JSON.stringify([D.observations, local, D.plantings]), before);
});

test('the retired placeholder is absent and its notes survive as unassigned history', () => {
  const old = 'Full-sun garden';
  assert.ok(!names.includes(old));
  assert.equal(names.length, 16);
  const saved = notebook(d, {
    methods: {},
    checks: {},
    trials: { geranium: old },
    notes: [
      { area: old, kind: 'Site note', date: '2026-03-01', plant: '', note: 'Check this corner' },
    ],
  });
  assert.deepEqual(saved.trials, {});
  assert.equal(saved.notes[0].area, 'all');
  assert.match(saved.notes[0].note, /Check this corner/);
});
test('same-day flower color matches need distinct plants, one area and exact dates', () => {
  const row = {
    date: '2026-04-23',
    area: 'Backyard',
    plant: 'azalea',
    colors: ['pink'],
    kind: 'Flowering',
    peak: true,
    note: 'Peak',
  };
  const other = { ...row, plant: 'dogwood', peak: false };
  for (const difference of [
    { date: '2026-04-24' },
    { date: '2026-06-23' },
    { date: '2025-04-23' },
    { area: cherry },
    { plant: '' },
    { plant: 'azalea' },
    { date_precision: 'month' },
    { colors: ['white'] },
    { kind: 'No bloom seen' },
  ]) {
    assert.deepEqual(simultaneous([row, { ...other, ...difference }]), []);
  }
  assert.deepEqual(simultaneous([row, other].map((n) => ({ ...n, area: 'all' }))), []);
  const hits = simultaneous([row, other, row]);
  assert.equal(hits.length, 1);
  assert.deepEqual([...hits[0].ids], ['azalea', 'dogwood']);
  const saved = notebook(d, {
    notes: [row, { ...other, colors: ['pink', 'bogus'] }],
    checks: {},
    methods: {},
    trials: {},
  });
  assert.deepEqual(saved.notes[0], row);
  assert.deepEqual(saved.notes[1].colors, ['pink']);
  assert.equal(simultaneous(saved.notes).length, 1);
  assert.deepEqual(simultaneous(d.observations), []);
});
test('evidence, dimensions and proposed accents stay separate in every area', () => {
  Object.assign(D, d);
  const prev = { ...state };
  try {
    assert.deepEqual([0.5, 1, 3, 8, null].map(layerFor), [0, 1, 2, 3, 4]);
    assert.deepEqual(d.plantings.find((e) => e.plant_id === 'azalea').measured_ft, {
      height: 4,
      spread: 6,
    });
    const area = 'Backyard';
    Object.assign(local.trials, { bergenia: area, 'moss-phlox': area });
    for (const a of ['all', ...names]) {
      Object.assign(state, { area: a, mode: 'planned', tab: 'overview', focus: 4 });
      const html = analysis();
      assert.doesNotMatch(html, /Bergenia|Emerald Pink|Walnut first|Full-sun garden|undefined|NaN/);
      assert.match(html, /Height balance/);
      assert.equal((html.match(/data-focus=/g) || []).length, 12);
      for (const tab of ['inventory', 'seasons', 'height', 'plan', 'vision']) {
        state.tab = tab;
        assert.doesNotMatch(analysis(), /undefined|NaN|Full-sun garden/);
      }
    }
    Object.assign(state, { area, tab: 'overview' });
    assert.match(analysis(), /Peak date still open/);
    assert.match(analysis(), /4 ft tall × 6 ft wide/);
    state.tab = 'vision';
    assert.match(analysis(), /Bergenia/);
    const april = inventory(d, area, 'planned', local.trials).blooms[3];
    for (const id of Object.keys(local.trials)) {
      assert.ok(april.some((x) => x.id === id));
      assert.ok(!inventory(d, area).base.has(id));
    }
    for (const n of d.observations.filter((n) => n.frame)) {
      assert.ok(
        d.media.some(
          (f) =>
            f.id === n.frame &&
            f.kind === 'survey' &&
            f.date === n.date &&
            f.areas.includes(n.area),
        ),
      );
    }
  } finally {
    Object.assign(state, prev);
    local.trials = {};
  }
});
test('walnut is the first design choice and private references never enter surveys', () => {
  Object.assign(D, d);
  const title = 'Walnut first';
  const groups = d.design.inspiration;
  assert.equal(new Set(groups.map((g) => g.title)).size, groups.length);
  assert.ok(groups.every((g) => g.areas.every((a) => names.includes(a))));
  assert.ok(groups.some((g) => g.kind === 'ai'));
  assert.ok(groups.some((g) => g.title === title && g.areas.includes('Patio')));
  assert.doesNotMatch(
    JSON.stringify([...inventory(d, 'Patio', 'planned').plants, ...d.bulb_inventory]),
    /walnut/i,
  );
  const before = d.media.length;
  assert.throws(() => openAlbum([{ title, images: ['https://example.org'] }]));
  assert.throws(() => openAlbum([{ title: 'unknown', images: ['/9j/'] }]));
  try {
    openAlbum([{ title, images: ['/9j/2Q=='] }]);
    assert.match(inspirationAlbum(), /data-reference=/);
    assert.equal(d.media.length, before);
  } finally {
    openAlbum(null);
  }
  assert.doesNotMatch(inspirationAlbum(), /data-reference=/);
});

import {
  careRows,
  monthlyPruning,
  careGuide,
  feedingRows,
  mulchRows,
  gardenCare,
  stepCareMonth,
  careLink,
  careSummary,
  pruningCalendar,
  generalCalendar,
} from '../care.js';

test('every established profile has a single care guide and feeding review, including local mixtures', () => {
  Object.assign(D, d);
  const existing = [...new Set(established(d).map((r) => r.plant_id))].sort();
  const { guides, sources } = d.care;
  const lastKnown = d.plantings.filter(r => r.status === 'unconfirmed').map(r => r.plant_id);
  assert.deepEqual(guides.flatMap((g) => g.plants).sort(), [...existing, ...lastKnown].sort());
  assert.deepEqual(
    feedingRows(d)
      .flatMap((f) => f.plants)
      .sort(),
    existing,
  );
  for (const id of existing) {
    const html = careGuide(id);
    assert.match(html, /How much/);
    assert.match(html, /When to skip/);
    assert.doesNotMatch(html, /undefined|NaN/);
  }
  assert.equal(careGuide('saffron-crocus'), '');
  for (const g of guides) {
    assert.ok(g.care && g.note && g.sources.length && g.windows.length);
    assert.ok(g.sources.every((key) => sources[key]?.url.startsWith('https://')));
    assert.equal(new Set(g.windows.map((w) => w.kind)).size, g.windows.length);
    for (const w of g.windows) {
      assert.ok(w.when && w.limit && w.how && w.title && w.months.length);
      assert.ok(w.months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12));
    }
  }
  for (const f of feedingRows(d)) {
    assert.ok(f.when && f.skip && f.food && f.summary && sources[f.source]?.url);
    assert.ok(Number.isInteger(f.month) && f.month >= 1 && f.month <= 12);
  }
  assert.match(careGuide('hydrangea'), /Type unknown/);
  assert.match(careGuide('hydrangea'), /old wood/);
  assert.match(careGuide('hydrangea'), /new wood/);
  assert.match(careGuide('english-shrub-roses'), /⅓/);
});
test('month, group, area, work and variety filters retain only matching established plants', () => {
  Object.assign(D, d);
  const ids = (filters) =>
    new Set(careRows(d, filters).flatMap((r) => r.profiles.map((x) => x.p.id)));
  assert.equal(ids({ group: 'fruit' }).size, 12);
  assert.deepEqual(
    [...ids({ area: 'Lower rose garden', kind: 'main', month: 2 })],
    ['english-shrub-roses'],
  );
  assert.deepEqual([...ids({ area: 'Lower rose garden', kind: 'main', month: 7 })], []);
  assert.deepEqual([...ids({ search: 'Blue Marlin', area: cherry })], ['crocus-blue-marlin']);
  assert.ok(ids({ area: 'Backyard' }).has('dogwood'));
  assert.ok(!ids({ area: 'unassigned' }).has('japanese-maple'));
  assert.ok(!ids({ area: 'unassigned' }).has('blueberry'));
  assert.ok(ids({ area: 'Raised retaining wall' }).has('japanese-maple'));
  assert.ok(ids({ area: 'Backyard', group: 'woody' }).has('rhododendron'));
  for (const area of names) {
    assert.deepEqual(ids({ area }), inventory(d, area).base, area);
    assert.deepEqual(new Set(feedingRows(d, area).flatMap((f) => f.plants)), ids({ area }));
    assert.deepEqual(new Set(mulchRows(d, area).flatMap((m) => m.plants)), ids({ area }));
  }
  assert.match(pruningCalendar(3, 'Backyard'), /data-guide="hydrangea"/);
  assert.doesNotMatch(generalCalendar(4, 'Backyard'), /Camellia/);
});
test('important pruning jobs appear once per window, with configurable reminder preferences', () => {
  const year = 2027,
    march = monthlyPruning(d, 3, year, {});
  const ids = (rows) => rows.map((r) => r.profiles[0].p.id);
  assert.deepEqual(ids(march).slice(0, 3), ['english-shrub-roses', 'rhododendron', 'camellia']);
  const key = march[0].key;
  const checked = { [key]: true, 'care-remind-camellia-light': false };
  assert.equal(monthlyPruning(d, 2, year, checked)[0].done, true);
  assert.equal(monthlyPruning(d, 3, year, checked)[0].done, true);
  assert.equal(monthlyPruning(d, 3, year + 1, checked)[0].done, false);
  assert.ok(!ids(monthlyPruning(d, 5, year, checked)).includes('camellia'));
  const all = (checks) =>
    Array.from({ length: 12 }, (_, i) => ids(monthlyPruning(d, i + 1, year, checks))).flat();
  assert.ok(!all({}).includes('japanese-maple'));
  assert.ok(all({ 'care-remind-japanese-maple-light': true }).includes('japanese-maple'));
  assert.ok(!tasks(d, year).some((t) => t.group === 'pruning'));
});
test('annual feeding decisions clear the prompt, seasonal care stays independent', () => {
  Object.assign(D, d);
  const old = local.checks;
  try {
    local.checks = {};
    const march = feedingRows(d, 'all', 3)
      .filter((f) => f.remind)
      .flatMap((f) => f.plants);
    assert.ok(march.includes('english-shrub-roses') && march.includes('apple'));
    assert.ok(!feedingRows(d).some((f) => f.remind && f.plants.includes('japanese-maple')));
    assert.match(careSummary(3, 2027), /Annual feeding check/);
    for (const id of march) local.checks['care-reviewed-2027-' + id] = true;
    assert.doesNotMatch(careSummary(3, 2027), /Annual feeding check/);
    assert.match(careSummary(3, 2027), /frost/);
    assert.match(careSummary(3, 2028), /Annual feeding check/);
    assert.match(careSummary(8, 2027), /moisture/);
    assert.match(careSummary(9, 2027), /fallen fruit/);
  } finally {
    local.checks = old;
  }
});
test('care history keeps plant tags, preserves old completions and permits unchecking', () => {
  const notes = ['Pruning', 'Feeding', 'Mulching'].map((kind) => ({
    area: 'Backyard',
    kind,
    date: '2027-04-01',
    plant: 'hydrangea',
    specimen: 'By the chair',
    note: 'No action today',
  }));
  const restored = notebook(d, {
    methods: {},
    trials: {},
    notes,
    checks: { '2027-2-Prune English shrub roses': true, '2027-1-Prune apple trees': true },
  });
  assert.deepEqual(restored.notes, notes);
  assert.equal(restored.checks['care-done-2027-apple-main'], true);
  assert.equal(monthlyPruning(d, 3, 2027, restored.checks)[0].done, true);
  restored.checks['care-done-2027-english-shrub-roses-main'] = false;
  assert.equal(monthlyPruning(d, 3, 2027, notebook(d, restored).checks)[0].done, false);
});

import { books, gardenLibrary, readingNotes, readingPreview, bookNoteForm } from '../reading.js';
import { essays } from '../essays.js';
import { bloomOverlap, shadowLength } from '../readingFigures.js';

test('each month is a self-contained illustrated essay with no reading assignments', () => {
  Object.assign(D, d);
  const saved = { ...state };
  try {
    assert.equal(essays.length, 12);
    assert.deepEqual(books[0].pages, { 3: 2, 4: 34, 5: 68 });
    for (const [index, essay] of essays.entries()) {
      const month = index + 1;
      state.readingMonth = month;
      assert.ok(names.includes(essay.area));
      assert.ok(essay.opening && essay.explanation && essay.close && essay.caption);
      const html = gardenLibrary();
      const preview = readingPreview(month);
      assert.ok(html.includes(essay.title) && preview.includes(essay.title));
      assert.ok(preview.includes(`data-read-essay="${month}"`));
      assert.match(html, /class="lesson-figure"/);
      assert.match(html, /dgoJL227ZpkC/);
      assert.match(html, /class="essay-sources"/);
      assert.equal((html.match(/data-reading-month=/g) || []).length, 14);
      assert.doesNotMatch(
        html + preview,
        /undefined|NaN|type="checkbox"|data-check=|data-book-|Add note| of 3 read/,
      );
      const page = books[0].pages[month];
      assert.equal(html.includes('begins on p.'), !!page);
      if (page) assert.ok(html.includes('begins on p. ' + page));
    }
  } finally {
    Object.assign(state, saved);
  }
});

test('illustrations use inclusive bloom days and the shadow of a ten-foot point', () => {
  assert.deepEqual([1, 6, 10, 15, 16, 21].map(bloomOverlap), [5, 10, 6, 1, 0, 0]);
  assert.ok(Math.abs(shadowLength(45) - 10) < 0.001);
  assert.equal(shadowLength(30).toFixed(1), '17.3');
  assert.equal(shadowLength(60).toFixed(1), '5.8');
});
test('former reading tasks become private notes and saved ideas stay in vision', () => {
  const empty = { checks: {}, notes: [], methods: {}, trials: {} };
  assert.deepEqual(notebook(d, empty).reading, {});
  const reading = {
    '2027-4-allison': { target: 'idea', area: 'Backyard', note: 'Try pink <b>near the steps</b>' },
    '2027-4-tilth': {
      target: 'task',
      area: 'Backyard',
      note: 'Compare notes on the first flowers',
    },
    '2027-4-stewart': { target: 'note', area: 'Backyard', note: 'Color wheel' },
  };
  const stored = notebook(d, { ...empty, reading });
  assert.deepEqual(stored.reading, {
    ...reading,
    '2027-4-tilth': { ...reading['2027-4-tilth'], target: 'note' },
  });
  assert.deepEqual(notebook(d, stored).reading, stored.reading);
  assert.deepEqual(stored.notes, []);
  const saved = local.reading;
  try {
    local.reading = stored.reading;
    assert.match(readingNotes('Backyard'), /Try pink &lt;b&gt;/);
    assert.doesNotMatch(readingNotes('Backyard'), /Color wheel|Compare notes/);
    assert.equal(readingNotes('Patio'), '');
    assert.match(readingNotes(), /Color wheel/);
    assert.match(readingNotes(), /Compare notes/);
    assert.doesNotMatch(bookNoteForm('2027-4-tilth'), /value="task"|This month/);
    assert.doesNotMatch(readingPreview(4), /Compare notes/);
    assert.doesNotMatch(readingPreview(3), /Compare notes/);
    assert.doesNotMatch(readingPreview(5), /Compare notes/);
    for (const key of ['2027-13-tilth', '2027-1-invented', '<b>'])
      assert.throws(() => notebook(d, { ...empty, reading: { [key]: reading['2027-4-allison'] } }));
  } finally {
    local.reading = saved;
  }
});

import { calendarMetrics, metrics, observationsFor, summary } from '../metrics.js';
import { traits } from '../traits.js';

test('all eight monthly rows follow the selected inventory and area, including empty beds', () => {
  Object.assign(D, d);
  const plans = { 'daphne-odora': 'Patio', bergenia: 'Backyard', salvia: 'Lower rose garden' };
  for (const a of ['all', ...names]) {
    for (const mode of ['planted', 'purchased', 'planned']) {
      const v = inventory(d, a, mode, plans);
      const year = calendarMetrics(v, a);
      assert.equal(year.length, 12);
      year.forEach((rows, i) => {
        assert.equal(Object.keys(rows).length, 8);
        assert.deepEqual([...rows.bloom.profiles], v.blooms[i]);
        assert.deepEqual([...rows.food.profiles], v.harvest[i]);
        for (const [key, row] of Object.entries(rows)) {
          assert.equal(row.count, metrics[key].diversity ? row.groups.size : row.profiles.size);
          for (const p of row.profiles) {
            assert.ok(v.plants.includes(p));
            if (mode === 'planted') assert.ok(v.base.has(p.id));
          }
        }
        for (const p of rows.forage.profiles) assert.ok(rows.bloom.profiles.has(p));
        assert.ok(rows.texture.count <= 4 && rows.height.count <= 4);
      });
    }
  }
  const year = calendarMetrics(inventory(d), 'all');
  assert.deepEqual(summary(year, 'bloom').peak, [4]);
  assert.deepEqual(summary(year, 'food').peak, [8, 9]);
  assert.equal(year[7].food.count, 11);
  assert.equal(year[0].evergreen.count, 10);
  assert.ok(year.every((month) => month.evergreen.count === year[0].evergreen.count));
  assert.ok(
    established(d).every((e) => traits(d.encyclopedia.find((p) => p.id === e.plant_id)).texture),
  );
  assert.ok(!inventory(d, cherry).harvest[7].some((p) => p.id === 'apple'));
  assert.ok(inventory(d, 'Hillside').harvest[7].some((p) => p.id === 'apple'));
});

test('scent separates seasonal blossom, foliage, uncertain roses and opt-in daphne', () => {
  Object.assign(D, d);
  const area = 'Full-shade side yard';
  const trials = { 'daphne-odora': area };
  const cal = (mode) => calendarMetrics(inventory(d, area, mode, trials), area);
  for (const mode of ['planted', 'purchased']) {
    const year = cal(mode);
    assert.deepEqual(summary(year, 'scent').covered, [1, 2, 3]);
    assert.deepEqual(
      [...year[1].scent.profiles].map((p) => p.id),
      ['sweet-box'],
    );
  }
  assert.deepEqual(summary(cal('planned'), 'scent').peak, [2, 3]);
  assert.ok(!inventory(d, area, 'planned').plants.some((p) => p.id === 'daphne-odora'));
  assert.equal(
    calendarMetrics(inventory(d, 'Lower rose garden'), 'Lower rose garden')[6].scent.count,
    0,
  );
  const herbs = calendarMetrics(inventory(d, 'Back herb garden'), 'Back herb garden');
  assert.equal(herbs[0].scent.groups.get('Aromatic leaves')[0].id, 'rosemary');
  assert.equal(herbs[6].scent.count, 2);
  const all = calendarMetrics(inventory(d), 'all');
  assert.equal(all[0].scent.count, 2);
  assert.equal(all[0].scent.groups.get('Aromatic leaves').length, 1);
  assert.ok(!tasks(d, 2027).some((t) => t.plant_id === 'daphne-odora'));
});

test('backyard layers, forage and texture keep conditional evidence separate', () => {
  Object.assign(D, d);
  const year = calendarMetrics(inventory(d, 'Backyard'), 'Backyard');
  const april = year[3];
  assert.equal(april.color.count, 2);
  assert.deepEqual(
    april.color.groups
      .get('pink')
      .map((p) => p.id)
      .sort(),
    ['azalea', 'dogwood'],
  );
  assert.ok(april.height.groups.get('Upper · 3–8 ft').some((p) => p.id === 'azalea'));
  assert.equal(year[6].forage.count, 0);
  assert.ok(year[6].forage.other.get('Depends on flower form').some((p) => p.id === 'hydrangea'));
  assert.ok(year[6].forage.other.has('Woody cover'));
  assert.ok(year[11].evergreen.other.has('evergreen or deciduous'));
  const wall = 'Raised retaining wall';
  const maple = calendarMetrics(inventory(d, wall), wall);
  assert.equal(maple[0].texture.count, 0);
  assert.equal(maple[6].texture.groups.get('Divided')[0].id, 'japanese-maple');
  const saffron = traits(d.encyclopedia.find((p) => p.id === 'saffron-crocus'));
  assert.equal(saffron.inLeaf(1), true);
  assert.equal(saffron.inLeaf(8), false);
});

test('sensory and harvest notes round-trip without altering estimates or blending years', () => {
  Object.assign(D, d);
  const sample = {
    area: 'Back herb garden',
    note: 'By the window',
    date: '2026-06-12',
    plant: 'rosemary',
  };
  const notes = [
    { ...sample, kind: 'Fragrance', strength: 'Across the path' },
    { ...sample, kind: 'Harvest', ounces: 3.25 },
    { ...sample, kind: 'Harvest', ounces: 0.75 },
    { ...sample, kind: 'Harvest', date: '2025-06-04', ounces: 2 },
    { ...sample, kind: 'Pollinator visit' },
  ];
  const saved = notebook(d, { notes, trials: {}, methods: {}, checks: {} });
  assert.deepEqual(saved.notes, notes);
  assert.deepEqual(observationsFor(notes, 'Backyard', 6, 'Harvest'), []);
  assert.deepEqual(observationsFor(notes, 'all', 2, 'Fragrance'), []);
  const prev = { ...state };
  const oldNotes = local.notes;
  try {
    local.notes = notes;
    Object.assign(state, {
      area: sample.area,
      tab: 'seasons',
      metric: 'food',
      focus: 6,
      mode: 'planted',
    });
    const html = analysis();
    assert.match(html, /2026 · 4 oz/);
    assert.match(html, /2025 · 2 oz/);
    assert.doesNotMatch(html, /2026 · 6 oz/);
    state.metric = 'scent';
    assert.match(analysis(), /Across the path/);
    state.metric = 'forage';
    assert.match(analysis(), /By the window/);
    assert.equal(inventory(d, sample.area).harvest[5].length, 2);
  } finally {
    Object.assign(state, prev);
    local.notes = oldNotes;
  }
});

test('a pink repeat changes the monthly plan even when the number of colors stays level', () => {
  Object.assign(D, d);
  const prev = { ...state };
  const oldTrials = local.trials;
  try {
    Object.assign(state, {
      area: 'Backyard',
      tab: 'plan',
      metric: 'color',
      focus: 4,
      mode: 'planned',
    });
    local.trials = { bergenia: 'Backyard' };
    const html = analysis();
    assert.match(html, /2 existing → 2 projected/);
    assert.match(html, /pink · 2 → 3 profiles/);
    assert.match(html, /data-metric="color" data-period="4" class="density-\d gain"/);
    state.tab = 'seasons';
    assert.doesNotMatch(analysis(), /2 → 3 profiles|Bergenia|added profile/);
  } finally {
    Object.assign(state, prev);
    local.trials = oldTrials;
  }
});

import { monthlyOrders } from '../buying.js';
import { guideRows, buyingRows, zoneFor, onList, priority, setPriority } from '../orders.js';
import { calendar, shopping, dashboard, agenda } from '../planner.js';
import { places, selectArea, atlas } from '../atlas.js';

test('the 2027 guide orders reconcile to each journal plan and every atlas number', () => {
  Object.assign(D, d);
  const expected = {
    'scatter-seeds': [9, 108, 5605],
    'edibles-2027': [20, 173, 6918],
    'mail-order-2027': [14, 236, 26850],
    'winter-by-area': [14, 68, 101764],
    'after-the-crocuses': [14, 125, 0],
  };
  const ids = [...d.garden.journal_notes, ...d.garden.journal_plans].map((n) => n.id);
  assert.deepEqual(Object.keys(d.guide_orders.guides), Object.keys(expected));
  const zones = [...places.map((p, i) => String(i + 1)), 'dog'];
  for (const [plan, totals] of Object.entries(expected)) {
    assert.ok(ids.includes(plan));
    const rows = guideRows({ plan });
    assert.deepEqual([rows.length,
      rows.reduce((s, r) => s + Object.values(r.zones).reduce((n, q) => n + q, 0), 0),
      rows.reduce((s, r) => s + (r.cents ?? 0), 0)], totals);
    for (const row of rows) {
      assert.ok(row.month >= 1 && row.month <= 12 && row.buy && row.plant);
      for (const [key, qty] of Object.entries(row.zones))
        assert.ok(zones.includes(key) && Number.isInteger(qty) && qty > 0);
      if (row.url) assert.equal(new URL(row.url).protocol, 'https:');
    }
  }
  for (const zone of zones) assert.ok(guideRows({ plan: 'edibles-2027', zone }).length);
  assert.equal(new Set(guideRows().map((row) => row.key)).size, guideRows().length);
  const path = 'plans/edibles-2027.pdf';
  const html = journal((name) => 'bundle/' + name);
  assert.match(html, /id="journal\/edibles-2027"[\s\S]*?datetime="2026-12-21"/);
  assert.ok(html.includes('href="bundle/' + path + '"'));
  assert.ok(html.includes('data-guide-plan="edibles-2027"'));
  assert.equal(readFileSync(new URL('../' + path, import.meta.url)).toString('ascii', 0, 5), '%PDF-');
  const worker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const asset of [path, 'orders.js', 'buying.js', 'guide_orders']) assert.ok(worker.includes(asset));
});

test('calendar and shopping share one notebook check for a split pack and leave inventory intact', () => {
  Object.assign(D, d);
  const saved = { ...state }, checks = local.checks;
  const before = JSON.stringify([d.plantings, d.bulb_inventory]);
  try {
    local.checks = {};
    Object.assign(state, { calendar: 'buying', shop: 'buying', calendarMonth: 4, calendarYear: 2027,
      buyZone: 'dog', buySource: 'edibles-2027', buyStatus: 'all', buyPane: 'month', buyTiming: 'buy' });
    const [cucumber] = guideRows({ zone: 'dog', month: 4 });
    assert.deepEqual(cucumber.zones, { 6: 1, dog: 2 });
    for (const html of [calendar(), shopping()]) {
      assert.match(html, /All PDF guides/);
      assert.doesNotMatch(html, /PDF shopping|Buy &amp; plant|Buy & plant/);
      assert.match(html, /Dog pen × 2/);
      assert.match(html, /#6 Patio × 1/);
      assert.doesNotMatch(html, /data-check="guide-2027-edibles-2027-T"/);
      assert.doesNotMatch(html, /Little Finger/);
    }
    state.buyTiming = 'plant';
    for (const html of [calendar(), shopping()]) {
      assert.match(html, /Little Finger/);
      assert.doesNotMatch(html, /Spacemaster 80/);
    }
    state.buyTiming = 'buy';
    local.checks[cucumber.key] = true;
    assert.equal(guideRows({ zone: '6', month: 4, status: 'purchased' }).length, 1);
    assert.equal(guideRows({ zone: 'dog', month: 4, status: 'needed' }).length, 0);
    assert.equal(notebook(d, local).checks[cucumber.key], true);
    Object.assign(state, { buySource: 'all', buyZone: '6', buyStatus: 'purchased' });
    assert.match(calendar(), /Spacemaster 80/);
    state.calendarYear = 2026;
    assert.doesNotMatch(calendar(), /Spacemaster 80/);
    assert.equal(JSON.stringify([d.plantings, d.bulb_inventory]), before);
  } finally {
    local.checks = checks;
    Object.assign(state, saved);
  }
});

test('Buying combines calendar and PDF orders before filtering and preserves separate trial placements', () => {
  Object.assign(D, d);
  const saved = { ...state }, checks = local.checks, trials = local.trials;
  try {
    local.checks = {};
    local.trials = {};
    Object.assign(state, { calendar: 'buying', shop: 'buying', calendarMonth: 0, buyZone: 'all',
      buySource: 'all', calendarYear: 2027, buyStatus: 'all' });
    const all = buyingRows([]).rows;
    assert.equal(all.filter((r) => r.guide).length, guideRows().length);
    assert.equal(all.filter((r) => r.plant_id === 'peas').length, 1);
    assert.ok(all.some((r) => !r.guide && r.plant_id === 'edible-flowering-onions'));
    assert.equal(new Set(all.map((r) => r.key)).size, all.length);
    assert.ok(monthlyOrders([]).buy.some(row => row.review));
    assert.ok(!monthlyOrders([]).plant.some(row => row.review));
    const [pea] = all.filter((r) => r.plant_id === 'peas');
    local.checks[pea.key] = true;
    assert.ok(!buyingRows([], { status: 'needed' }).rows.some((r) => r.plant_id === 'peas'));
    assert.equal(buyingRows([], { source: 'calendar', status: 'purchased' }).rows[0].linked[0].key, pea.key);
    assert.equal(buyingRows([], { source: 'pdf' }).rows.length, guideRows().length);
    assert.equal(buyingRows([], { source: 'edibles-2027' }).rows.length, 20);
    assert.equal(buyingRows([], { year: 2026 }).rows.filter((r) => r.guide).length, 0);
    assert.equal(buyingRows([], { month: 2, zone: 'dog' }).rows.length, 2);
    assert.equal(buyingRows([], { month: 3, zone: 'dog' }).rows.length, 0);
    local.trials.peas = 'Patio';
    assert.ok(buyingRows(['peas'], { zone: '6', status: 'needed' }).rows.some((r) => r.plant_id === 'peas'));
    assert.doesNotMatch(calendar(), /Choose growing methods/);
    assert.doesNotMatch(shopping(), /Compare a bulk price/);
    state.shop = 'tools';
    assert.match(shopping(), /Choose growing methods/);
    assert.match(shopping(), /Compare a bulk price/);
    state.year = 2027;
    state.month = 4;
    assert.match(dashboard(), /data-buy-period="4"/);
    for (const r of guideRows()) {
      assert.ok(r.plantMonths.every((m) => Number.isInteger(m) && m >= 1 && m <= 12));
      if (r.plant_id) assert.ok(D.encyclopedia.some((p) => p.id === r.plant_id));
    }
  } finally {
    Object.assign(state, saved);
    local.checks = checks;
    local.trials = trials;
  }
});

test('Atlas covers every section once, including the four shared numbers and area-specific actions', () => {
  Object.assign(D, d);
  const names = places.flatMap((p) => p.slice(2));
  assert.deepEqual(names.slice().sort(), D.garden.sections.map((s) => s.name).sort());
  assert.ok(D.garden.navigation.includes('Atlas'));
  assert.ok(!D.garden.navigation.includes('Garden Sections'));
  try {
    for (const name of names) {
      selectArea(name);
      const html = atlas();
      const zone = zoneFor(name);
      assert.ok(html.includes(`value="${name}" selected`));
      assert.ok(html.includes(`data-buy-zone="${zone}"`));
      assert.ok(html.includes(`data-copy="${name}"`));
      assert.ok(html.includes(`data-note-area="${name}"`));
      assert.equal((html.match(/data-place="/g) || []).length, 12);
      assert.equal((html.match(/<option value=/g) || []).length, names.length);
      assert.doesNotMatch(html, /atlas-card|atlas-months|data-cell=|atlas-directory/);
      assert.ok(html.includes(`data-area="${name}"`));
      assert.equal((html.match(/class="atlas-plan"/g) || []).length, 1);
      assert.match(html, /Garden-wide records/);
      assert.match(html, /Locations to confirm/);
    }
    assert.equal(zoneFor('Carport baskets'), '3');
    assert.equal(zoneFor('Hillside'), '8');
  } finally {
    selectArea('Backyard');
  }
});

test('every Journal PDF has an always-visible first page linked to its own file', () => {
  Object.assign(D, d);
  const entries = [
    ...d.garden.journal_notes.filter((n) => n.pdfPages || n.guide),
    ...d.garden.journal_plans.filter((p) => !p.sheets),
  ];
  for (const prefix of ['', 'bundle/']) {
    const html = journal((file) => prefix + file);
    assert.equal(html.match(/class="pdf-cover"/g).length, entries.length);
    for (const { id } of entries) {
      const article = html.split(`id="journal/${id}"`)[1].split('</article>')[0];
      const cover = article.split('class="pdf-cover"')[1].split('</a>')[0];
      assert.ok(cover.includes(`href="${prefix}plans/${id}.pdf"`));
      const image = 'plans/covers/' + id + '.jpg';
      assert.ok(cover.includes(`src="${prefix}${image}"`));
      assert.equal(readFileSync(new URL('../' + image, import.meta.url)).readUInt16BE(), 0xffd8);
    }
  }
});

test('monthly priorities, completions and optional proposals use separate records', () => {
  Object.assign(D, d);
  const saved = { ...local };
  const previous = { ...state };
  try {
    Object.assign(local, { checks: {}, trials: {}, methods: {} });
    const winter = agenda(12, 2026);
    assert.equal(winter.todo[0].title, 'Repair sprinklers');
    local.checks[winter.todo[0].key] = true;
    assert.equal(agenda(12, 2026).todo[0].title, 'Repair drip irrigation');
    assert.ok(!agenda(12, 2027).jobs.some(t => t.title === 'Repair sprinklers'));
    const roses = agenda(2, 2027).todo[0];
    assert.equal(roses.guide, 'english-shrub-roses');
    local.checks[roses.key] = true;
    assert.ok(!agenda(3, 2027).todo.some(t => t.key === roses.key));
    assert.ok(agenda(3, 2027).pending.includes('english-shrub-roses'));
    assert.ok(agenda(9, 2027).options.some(t => t.plant === 'peonies'));
    for (let month = 1; month <= 12; month++) {
      Object.assign(state, { year: 2027, month });
      const a = agenda();
      assert.equal(new Set(a.jobs.map(t => t.key)).size, a.jobs.length);
      assert.ok(a.options.every(t => !a.jobs.includes(t)));
      const html = dashboard();
      assert.equal((html.match(/class="job-group"/g) || []).length, 3);
      assert.equal((html.match(/class="decision"/g) || []).length, 2);
      assert.doesNotMatch(html, /Spring planting complete|undefined|NaN/);
      for (const job of a.todo) local.checks[job.key] = true;
      assert.match(dashboard(), /Your checklist is clear|Review feeding needs/);
    }
  } finally {
    Object.assign(local, saved);
    Object.assign(state, previous);
  }
});

test('a purchased multi-zone packet gives one planting job in the right month and year', () => {
  Object.assign(D, d);
  const checks = local.checks;
  const row = guideRows({ plan: 'edibles-2027', zone: 'dog', month: 4 })[0];
  try {
    const inPlan = (m, y) => agenda(m, y).todo.filter(t => t.key === 'sow-' + row.key);
    local.checks = {};
    assert.equal(inPlan(6, 2027).length, 0);
    const planted = inventory(d).plants.length;
    local.checks[row.key] = true;
    assert.equal(inPlan(4, 2027).length, 0);
    assert.equal(inPlan(6, 2028).length, 0);
    const jobs = inPlan(6, 2027);
    assert.equal(jobs.length, 1);
    assert.match(jobs[0].site, /#6 × 1 · Dog pen × 2/);
    local.checks[jobs[0].key] = true;
    assert.equal(inPlan(6, 2027).length, 0);
    assert.equal(inventory(d).plants.length, planted);
  } finally {
    local.checks = checks;
  }
});

test('month analysis keeps all eight planted measures, area and evidence separate from trials', () => {
  Object.assign(D, d);
  const prev = { ...state };
  const trials = local.trials;
  try {
    local.trials = { bergenia: 'Backyard' };
    Object.assign(state, { tab: 'snapshot', year: 2027, mode: 'planned' });
    for (const area of ['all', ...names]) {
      Object.assign(state, { area, focus: 4, month: 4 });
      const html = analysis();
      assert.match(html, /April <span>2027/);
      assert.equal((html.match(/data-dimension=/g) || []).length, 8);
      assert.equal((html.match(/data-month-pick=/g) || []).length, 8 * 12);
      assert.doesNotMatch(html, /Bergenia|undefined|NaN/);
      if (area === 'Backyard') assert.match(html, /exact overlap is still open/);
    }
    Object.assign(state, { area: 'all', month: 1, focus: 1 });
    assert.match(analysis(), /data-note-area="Full-shade side yard" data-for-plant="sweet-box"/);
  } finally {
    Object.assign(state, prev);
    local.trials = trials;
  }
});

import { profile, library } from '../library.js';
import { gapIdeas } from '../analytics.js';
import { createNotePR, singleNote } from '../scripts/note-pr.mjs';

test('all encyclopedia profiles give cutting guidance and filters follow traits', () => {
  Object.assign(D, d);
  const old = { ...state };
  try {
    for (const p of d.encyclopedia) assert.match(profile(p.id), /profile-steps/, p.id);
    assert.match(profile('hydrangea'), /first strong pair of live buds/);
    assert.match(profile('narcissus-pueblo'), /Never tie or cut them green/);
    Object.assign(state, { trait: 'scent', facet: 'Aromatic leaves', scope: 'all', search: '' });
    assert.match(library(), /Rosemary/);
    assert.doesNotMatch(library(), /Winter daphne/);
    Object.assign(state, { trait: 'color', facet: 'pink' });
    assert.match(library(), /Azalea/);
    assert.doesNotMatch(library(), /Aromatic leaves/);
    Object.assign(state, { trait: 'food', facet: 'Orchard fruit' });
    assert.match(library(), /Apple/);
    assert.doesNotMatch(library(), /data-plant="mint"/);
  } finally { Object.assign(state, old); }
});

test('one bed explains its own seasonal windows and limits proposals to the target month', () => {
  Object.assign(D, d);
  const old = { ...state };
  const trials = local.trials;
  try {
    local.trials = {};
    Object.assign(state, { tab: 'seasons', metric: 'scent', focus: 2, area: 'Full-shade side yard' });
    const html = analysis();
    assert.match(html, /Sweet box \(Christmas box\)[\s\S]*?Jan–Mar/);
    assert.doesNotMatch(html, /metric-compare|data-compare-area|data-test-here/);
    assert.match(gapIdeas('scent', 2, 'Backyard'), /data-test-here="daphne-odora"/);
    assert.doesNotMatch(gapIdeas('scent', 8, 'Backyard'), /data-test-here="daphne-odora"/);
    const winter = gapIdeas('food', 2);
    assert.match(winter, /Mâche/);
    assert.match(winter, /Miner’s lettuce/);
    assert.match(winter, /data-buy-zone="7"/);
    assert.doesNotMatch(gapIdeas('food', 7), /Mâche/);
    assert.match(gapIdeas('food', 7, 'Backyard'), /Swiss chard/);
    assert.match(gapIdeas('food', 7, 'Vegetable garden'), /Pick Jul 2028/);
    assert.doesNotMatch(gapIdeas('food', 7, 'Carport baskets'), /data-guide-plan/);
    assert.deepEqual(local.trials, {});
  } finally { Object.assign(state, old); local.trials = trials; }
});

test('compact tools share buying controls and retain every schedule and library', () => {
  Object.assign(D, d);
  const old = { ...state };
  try {
    Object.assign(state, { calendar: 'flowering', shop: 'buying', calendarMonth: 0 });
    assert.match(calendar(), /id="calendar"/);
    assert.match(calendar(), /Include plans/);
    for (const key of ['flowering', 'harvest', 'buying', 'pruning', 'care', 'ideas']) {
      state.calendar = key;
      assert.doesNotMatch(calendar(), /data-calendar=|undefined|NaN/);
    }
    for (const key of ['buying', 'inventory', 'ideas', 'nurseries']) {
      state.shop = key;
      assert.match(shopping(), /id="shop"/);
      assert.doesNotMatch(shopping(), /data-shop=|undefined|NaN/);
    }
  } finally { Object.assign(state, old); }
});

test('note PR helper accepts only one reviewed note, commits to a branch and opens a PR', () => {
  const note = { date: '2026-12-19', area: 'Backyard', kind: 'Note', note: 'Private test' };
  assert.throws(() => singleNote(local, d.garden));
  assert.throws(() => singleNote({ ...note, checks: {} }, d.garden));
  assert.throws(() => singleNote({ ...note, area: 'Invalid' }, d.garden));
  const calls = [];
  const fake = (endpoint, method, payload) => {
    calls.push({ endpoint, method, payload });
    if (endpoint.endsWith('commits/main')) return { sha: 'current' };
    if (endpoint.endsWith('?ref=current'))
      return { sha: 'file', content: Buffer.from(JSON.stringify(d.garden)).toString('base64') };
    return { html_url: 'test-pr' };
  };
  assert.equal(createNotePR(note, 'owner/garden', fake), 'test-pr');
  const [, , branch, update, pr] = calls;
  assert.match(branch.payload.ref, /^refs\/heads\/journal\/note-/);
  assert.equal(update.payload.branch, pr.payload.head);
  assert.equal(update.method, 'PUT');
  assert.equal(pr.payload.base, 'main');
  const published = JSON.parse(Buffer.from(update.payload.content, 'base64').toString());
  assert.throws(() => singleNote(note, published));
  assert.equal(published.journal_notes.shift().note, note.note);
  assert.deepEqual(published, d.garden);
});

import { reader, comparisonHint } from '../guidebook.js';
import { pageFor, pageOrders, hasWindow, benefit } from '../orders.js';

test('each Journal page has a readable local copy, valid links and an exit to the app', () => {
  Object.assign(D, d);
  const prev = { ...state };
  const books = Object.entries(d.guide_pages);
  assert.equal(books.length, 8);
  assert.equal(books.flatMap(([,pages]) => pages).length, 69);
  try {
    for (const [id, pages] of books) {
      for (const [i, page] of pages.entries()) {
        Object.assign(state, { bookId: id, bookPage: i+1, bookZoom: 1 });
        const html = reader(path => 'bundle/' + path);
        assert.ok(html.includes('bundle/' + page.image));
        assert.ok(html.includes('bundle/plans/' + id + '.pdf'));
        assert.match(html, /data-exit-guide/);
        assert.match(html, /Read as text/);
        assert.ok(page.text.length > 100);
        const image = readFileSync(new URL('../' + page.image, import.meta.url));
        assert.equal(image.toString('ascii', 8, 12), 'WEBP');
        for (const [to,,x,y,w,h] of page.links) {
          assert.ok(typeof to === 'number' ? !!pages[to - 1] : to.startsWith('https://'));
          assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= 100.01 && y+h <= 100.01);
        }
      }
    }
  } finally {
    Object.assign(state, prev);
  }
});

test('reference PDFs use named chapters and atlas links without adding shopping decisions', () => {
  Object.assign(D, d);
  const prev = { ...state };
  try {
    for (const [id, count] of [['jasmine', 3], ['dried-flowers', 5]]) {
      const note = d.garden.journal_notes.find(n => n.id === id);
      assert.equal(note.pdfPages, count);
      const chapters = d.guide_orders.references[id].pages;
      assert.equal(chapters.length, count);
      assert.equal(d.guide_pages[id].length, count);
      assert.deepEqual(guideRows({ plan: id }), []);
      for (const [i, chapter] of chapters.entries()) {
        Object.assign(state, { bookId: id, bookPage: i + 1, bookZoom: 1 });
        const html = reader(path => path);
        assert.ok(html.includes(chapter.title));
        for (const z of chapter.zones) assert.ok(html.includes('data-atlas-area="' + places[z - 1][2] + '"'));
        assert.doesNotMatch(html, /data-my-list|data-guide-plan|shopping items|data-save-order/);
      }
    }
  } finally { Object.assign(state, prev); }
});

test('scatter seeds separates regional planting maps, packet orders and the daisy comparison', () => {
  Object.assign(D, d);
  const prev = { ...state };
  const plan = 'scatter-seeds';
  try {
    const pages = d.guide_pages[plan];
    assert.equal(pages.length, d.garden.journal_notes.find(n => n.id === plan).pdfPages);
    const maps = pages.map((_, i) => pageOrders(plan, i+1).map(r => r.id).join(''));
    assert.deepEqual(maps.slice(0, 9), ['', '', '', '', 'GHFEI', 'DHFEC', 'DABC', 'EC', 'ABC']);
    assert.ok(maps.slice(9).every(ids => !ids));
    const rows = guideRows({ plan });
    assert.equal(rows.filter(r => r.month === 1).length, 7);
    assert.equal(rows.filter(r => r.month === 2).length, 2);
    assert.equal(rows.filter(r => r.plantMonths.includes(3)).length, 9);
    assert.equal(rows.filter(r => r.id === 'C').length, 1);
    assert.deepEqual(rows.find(r => r.id === 'C').zones, {1: 6, 2: 6, 3: 5, 10: 4});
    assert.match(journal(), /href="#journal\/scatter-seeds\/page\/11">Daisies by color/);
    Object.assign(state, { bookId: plan, bookPage: 1, bookZoom: 1 });
    assert.match(reader(path => path), /data-turn="11">Daisies by color/);
    assert.equal(pages.length, 17);
    for (let n = 11; n <= pages.length; n++) {
      state.bookPage = n;
      const html = reader(path => path);
      assert.match(html, /11 \/ 17 · Daisies by color/);
      assert.doesNotMatch(html, /data-save-order|data-my-list|data-guide-plan/);
      assert.match(html, /data-atlas-area=/);
      if (n === 11) assert.match(html, /aria-label="Page 12 · Painted daisy/);
      if (n > 11) {
        assert.equal(pages[10].links.filter(([to]) => to === n).length, 3);
        assert.ok(pages[n-1].links.some(([to]) => to === 11));
      }
    }
  } finally { Object.assign(state, prev); }
});

test('every shopping split links to its actual layout and winter chapters reuse the same orders', () => {
  Object.assign(D, d);
  for (const row of guideRows()) {
    for (const zone of Object.keys(row.zones)) {
      const n = pageFor(row.guide, zone);
      const list = pageOrders(row.guide, n);
      assert.equal(list.filter(r => r.key === row.key).length, 1, row.name + ' #' + zone);
      assert.ok(d.guide_pages[row.guide][n - 1]);
      if (row.guide !== 'after-the-crocuses') {
        const text = d.guide_pages[row.guide][n - 1].text.split('WAYS TO SAVE')[1];
        assert.match(text, new RegExp('^' + row.id + '( |$)', 'm'));
      }
      assert.ok(comparisonHint(row,zone));
    }
  }
  const keys = rows => rows.map(r => r.key).sort();
  const portraits = d.guide_pages['winter-buying'].flatMap((_,i) => pageOrders('winter-buying',i+1));
  assert.deepEqual(keys(portraits), keys(guideRows({plan: 'winter-by-area'})));
  assert.equal(pageOrders('edibles-2027',12).map(r => r.id).join(''), 'REH');
});

test('Journal ideas match the target bed and season, with spring after autumn planting', () => {
  Object.assign(D, d);
  const snowdrop = guideRows().find(r => r.id === 'P' && r.guide === 'mail-order-2027');
  assert.match(benefit(snowdrop), /Jan–Mar 2028/);
  assert.ok(hasWindow(snowdrop, 2));
  assert.ok(!hasWindow(snowdrop, 4));
  assert.match(gapIdeas('bloom', 2, 'Full-shade side yard'), /Giant snowdrop/);
  assert.doesNotMatch(gapIdeas('bloom', 8, 'Full-shade side yard'), /Giant snowdrop/);
  assert.doesNotMatch(gapIdeas('bloom', 2, 'Carport baskets'), /data-save-order/);
  assert.match(gapIdeas('food', 7, 'Backyard'), /data-book="edibles-2027" data-sheet="12"/);
  assert.doesNotMatch(gapIdeas('food', 3, 'Backyard'), /Swiss chard/);
});

test('Shopping opens all readable guides directly without buying filters', () => {
  Object.assign(D, d);
  const prev = { ...state };
  try {
    Object.assign(state, { shop: 'buying', buyPane: 'guides' });
    const html = shopping(path => 'bundle/' + path);
    assert.doesNotMatch(html, /id="(buyZone|buySource|orderPeriod|calendarYear|buyStatus)"/);
    for (const id of Object.keys(d.guide_pages)) {
      assert.ok(html.includes(`href="bundle/plans/${id}.pdf" data-book="${id}"`));
      assert.ok(html.includes(`src="bundle/plans/covers/${id}.jpg"`));
    }
    assert.match(html, /Will buy.*Maybe.*Sounds cool/);
  } finally {
    Object.assign(state, prev);
  }
});

test('list choices are exclusive and survive notebook restore, moves, purchase and undo', () => {
  Object.assign(D, d);
  const prev = { ...state }, checks = local.checks, priorities = local.priorities;
  const key = 'guide-2027-edibles-2027-R';
  try {
    Object.assign(state, { shop: 'buying', buyPane: 'lists', calendarYear: 2027, calendarMonth: 2,
      buyStatus: 'saved', buyZone: 'all', buySource: 'all', bookId: 'edibles-2027', bookPage: 12 });
    local.checks = { ['list-' + key]: true };
    local.priorities = {};
    for (const tier of ['cool','maybe','will']) {
      setPriority(key, tier);
      assert.equal(local.checks['list-' + key], undefined);
      assert.equal(priority(key), tier);
      assert.equal(onList(key), true);
      assert.deepEqual(notebook(d, local).priorities, { [key]: tier });
      assert.equal((shopping().match(/class="guide-order /g) || []).length, 1);
      assert.ok(reader(path => path).includes(`value="${tier}" selected`));
      assert.deepEqual(monthlyOrders([]).buy.map(row => row.key), [key]);
      assert.equal(monthlyOrders([]).plant.length, 0);
    }
    setPriority(key, 'made-up');
    assert.equal(priority(key), 'will');
    local.checks[key] = true;
    assert.equal(onList(key), false);
    assert.equal(monthlyOrders([]).buy.length, 0);
    assert.match(shopping(), /data-list-months="4" data-phase="plant"/);
    state.calendarMonth = 4;
    assert.deepEqual(monthlyOrders([]).plant.map(row => row.key), [key]);
    local.checks[key] = false;
    assert.equal(priority(key), 'will');
    assert.equal(onList(key), true);
    setPriority(key, '');
    assert.equal(onList(key), false);
    assert.deepEqual(monthlyOrders([]).plant, []);
    assert.deepEqual(notebook(d, { ...local, priorities: {
      [key]: ['cool'], junk: 'will', 'buy-2027-onion': 'other', 'buy-2027-garlic': 'maybe',
    } }).priorities, { 'buy-2027-garlic': 'maybe' });
  } finally {
    local.checks = checks;
    local.priorities = priorities;
    Object.assign(state, prev);
  }
});

test('an old list opens as Maybe and a purchase adds one planting job without changing inventory', () => {
  Object.assign(D, d);
  const prev = { ...state }, checks = local.checks, priorities = local.priorities;
  const before = inventory(d).plants.length;
  const row = guideRows().find(r => r.key === 'guide-2027-edibles-2027-R');
  const selected = () => buyingRows([], { source: 'all', year: 2027, zone: 'all', month: 0, status: 'saved' }).rows;
  const reminders = () => agenda(4, 2027).jobs.filter(t => t.key === 'sow-' + row.key);
  try {
    local.checks = {};
    local.priorities = {};
    Object.assign(state, { month: 2, year: 2027, calendarYear: 2027, calendarMonth: 0, buySource: 'all',
      buyZone: 'all', buyStatus: 'saved', shop: 'buying', buyPane: 'lists' });
    assert.equal(selected().length, 0);
    assert.doesNotMatch(dashboard(), /data-only-saved/);
    local.checks['list-' + row.key] = true;
    local.checks = notebook(d, local).checks;
    assert.deepEqual(selected().map(r => r.key), [row.key]);
    assert.match(dashboard(), /data-only-saved/);
    assert.equal(priority(row.key), 'maybe');
    assert.match(shopping(), /<b>Maybe<\/b><span>1<\/span><strong>\$4.99/);
    assert.match(shopping(), /data-list-months="2" data-phase="buy"/);
    assert.match(shopping(), /data-sheet="12"/);
    assert.match(shopping(), /data-sheet="8"/);
    assert.equal(reminders().length, 0);
    local.checks[row.key] = true;
    assert.equal(selected().length, 0);
    assert.equal(reminders().length, 1);
    assert.equal(inventory(d).plants.length, before);
    local.checks[row.key] = false;
    assert.equal(selected().length, 1);
    assert.equal(reminders().length, 0);
  } finally {
    local.checks = checks;
    local.priorities = priorities;
    Object.assign(state, prev);
  }
});

test('Atlas separates tentative plants, unknown beds and totals without repeating bulb history', () => {
  Object.assign(D, d);
  try {
    selectArea('Full-shade side yard');
    const html = atlas();
    const [confirmed, possible] = html.split('<h3>To confirm here</h3>');
    assert.match(confirmed, /data-plant="striped-squill"/);
    assert.doesNotMatch(confirmed, /data-plant="crocus-blue-marlin"/);
    assert.match(possible, /data-plant="crocus-blue-marlin"/);
    const unknown = html.split('data-keep="atlas-unknown"')[1].split('</details>')[0];
    const totals = html.split('data-keep="atlas-totals"')[1].split('</details>')[0];
    assert.doesNotMatch(unknown, /data-plant="(blueberry|japanese-maple|rhododendron)"/);
    assert.match(totals, /data-plant="blueberry"/);
    assert.match(totals, /data-plant="japanese-maple"/);
    assert.equal((totals.match(/Spring planting complete/g) || []).length, 1);
    assert.equal((unknown.match(/Planted, exact beds unknown/g) || []).length, 1);
    assert.doesNotMatch(unknown, /A few hundred corms were given away/);
    assert.ok(html.includes('data-return-map'));
    assert.match(unknown, /data-plant="crocus-blue-pearl"/);
  } finally {
    selectArea('Backyard');
  }
});

test('five blueberries and five mapped Japanese maples reconcile to their garden totals', () => {
  Object.assign(D, d);
  const mapped = {
    blueberry: { 'Roadside border': 3, 'Opposite curved border': 1, 'Back path': 1 },
    'japanese-maple': {
      'Opposite curved border': 1, 'Cherry tree border': 1, Backyard: 1, Patio: 1, 'Raised retaining wall': 1,
    },
  };
  for (const [id, sites] of Object.entries(mapped)) {
    const records = d.plantings.filter(row => row.plant_id === id);
    const total = records.find(r => !r.location);
    const splits = records.filter(r => r.inventory_subset);
    assert.equal(total.quantity, 5);
    assert.deepEqual(Object.fromEntries(splits.map(r => [r.location, r.quantity])), sites);
    assert.equal(splits.reduce((sum,r) => sum + r.quantity, 0), total.quantity);
    assert.equal(inventory(d).plants.filter(p => p.id === id).length, 1);
    assert.ok(!inventory(d, 'unassigned').base.has(id));
    for (const area of Object.keys(sites)) {
      const v = inventory(d, area);
      assert.ok(v.base.has(id));
      if (id === 'blueberry') assert.ok(v.harvest[6].some(p => p.id === id));
    }
    const incomplete = { ...d, plantings: d.plantings.filter(r => r !== splits[0]) };
    assert.ok(inventory(incomplete, 'unassigned').base.has(id));
    assert.ok(careRows(incomplete, { area: 'unassigned' }).some(r => r.guide.plants.includes(id)));
  }
});

test('last known currant is visible for identification but excluded from forecasts and jobs', () => {
  Object.assign(D, d);
  const row = d.plantings.find(r => r.plant_id === 'currant');
  assert.equal(row.status, 'unconfirmed');
  assert.equal(row.location, 'Backyard');
  for (const area of ['all', row.location, 'unassigned']) {
    const v = inventory(d, area);
    assert.ok(!v.base.has('currant'));
    assert.ok(!v.harvest.flat().some(p => p.id === 'currant'));
    assert.ok(!careRows(d, { area }).some(r => r.guide.plants.includes('currant')));
    assert.ok(!feedingRows(d, area).some(f => f.plants.includes('currant')));
  }
  selectArea(row.location);
  assert.match(atlas(), /To confirm here[\s\S]*?data-plant="currant"[\s\S]*?Japanese maple/);
  assert.match(profile('currant'), /Presence unconfirmed/);
  assert.match(careGuide('currant'), /How much/);
  assert.doesNotMatch(careGuide('currant'), /Remind me|Log pruning|Log feeding|Log mulching|data-check=/);
  const restored = { ...d, plantings: d.plantings.map(r => r === row ? { ...r, status: 'existing' } : r) };
  assert.ok(inventory(restored, row.location).base.has('currant'));
  assert.ok(careRows(restored, { area: row.location }).some(r => r.guide.plants.includes('currant')));
});

test('mulch advice covers each established profile once and separates exclusions from seasonal work', () => {
  Object.assign(D, d);
  const profiles = [...new Set(established(d).map(r => r.plant_id))].sort();
  const mulch = mulchRows(d);
  assert.deepEqual(mulch.flatMap(m => m.plants).sort(), profiles);
  for (const item of mulch) {
    assert.ok(item.material && item.when && item.skip && d.care.sources[item.source]?.url);
    assert.ok(item.months.every(m => Number.isInteger(m) && m >= 1 && m <= 12));
  }
  for (const id of profiles) {
    assert.match(careGuide(id), /Fertilizer · .*Mulch · .*Log mulching/s);
    assert.match(careLink(id), /Fertilizer.*Mulch/s);
  }
  const active = m => mulchRows(d, 'all', m).flatMap(r => r.plants);
  assert.ok(active(4).includes('hydrangea') && active(10).includes('hydrangea'));
  assert.ok(!active(7).includes('hydrangea'));
  assert.ok(active(5).includes('strawberry') && !active(3).includes('strawberry'));
  assert.deepEqual(mulchRows(d, 'all', 10, 'Blue Marlin')[0].plants, ['crocus-blue-marlin']);
  assert.match(careGuide('crocus-blue-marlin'), /flowering lawn unmulched/);
  for (const id of ['iris','moss','rosemary','ceanothus']) {
    assert.match(careGuide(id), /Leave clear/);
    assert.ok(!mulch.some(m => m.plants.includes(id) && m.months.length));
  }
});

test('care arrows wrap across years and enter All year at each end', () => {
  assert.deepEqual(stepCareMonth(12, 2026, 1), {month:1, year:2027});
  assert.deepEqual(stepCareMonth(1, 2027, -1), {month:12, year:2026});
  assert.deepEqual(stepCareMonth(0, 2027, -1), {month:12, year:2027});
  assert.deepEqual(stepCareMonth(0, 2027, 1), {month:1, year:2027});
  assert.deepEqual(stepCareMonth(4, 2027, 1), {month:5, year:2027});
});

test('care icons expose filtered schedules, review year and links from calendar and month', () => {
  Object.assign(D, d);
  const old = { ...state };
  try {
    Object.assign(state, { page:'Care', careSearch:'hydrangea', reviewMonth:4, reviewArea:'Backyard', reviewYear:2028, year:2027 });
    for (const pane of ['all','prune','food','mulch','season']) {
      state.carePane = pane;
      const html = gardenCare();
      assert.equal((html.match(/data-care-view=/g) || []).length, 5);
      assert.match(html, /data-offset="-1".*aria-label="Care month, April 2028" id="reviewMonth".*data-offset="1"/s);
      assert.equal((html.match(/id="reviewMonth"/g) || []).length, 1);
      assert.doesNotMatch(html, /data-today|class="care-tools"/);
      assert.equal(html.includes('aria-controls="careSearch"'), pane !== 'season');
      assert.doesNotMatch(html, /data-care-view="library"|reading-preview|class="shelf"/);
      assert.ok(html.includes('data-care-view="' + pane + '" aria-pressed="true"'));
      assert.doesNotMatch(html, /id="(?:carePane|careKind|careArea|reviewArea)"|data-care-group|Whole garden|All work|undefined|NaN/);
      if (pane === 'food' || pane === 'mulch') {
        assert.match(html, /Hydrangea/);
        assert.doesNotMatch(html, /data-for-plant="camellia"/);
      }
      if (pane === 'food') assert.match(html, /care-reviewed-2028-hydrangea/);
      if (pane === 'mulch') assert.match(html, /Apr–May, Oct–Nov.*2 in.*data-observe="Mulching"/s);
    }
    assert.equal(state.year, 2027);
    assert.match(generalCalendar(4, 'Backyard'), /data-review="mulch" data-period="4" data-review-area="Backyard"/);
    state.month = 4;
    assert.match(dashboard(), /data-review="mulch" data-period="4"/);
  } finally { Object.assign(state, old); }
});

test('Garden care opens on the local month with compact locations and All year still available', () => {
  Object.assign(D, d);
  const today = now();
  assert.equal(state.reviewMonth, today.month);
  assert.equal(state.reviewYear, today.year);
  const old = { ...state };
  try {
    Object.assign(state, { page:'Care', carePane:'all', careSearch:'', reviewArea:'all' });
    const current = gardenCare();
    assert.match(current, /<option value="now" selected>This month<\/option><option value="0" >All year/);
    assert.doesNotMatch(current, /reading-preview|data-read-essay/);
    state.reviewMonth = 4;
    const april = gardenCare();
    assert.match(april, /<details class="care-plant" data-care-plant="hydrangea"[^>]*>\s*<summary class="care-name">.*?<strong>Hydrangea<\/strong> <small>\(Backyard\)<\/small>/s);
    assert.match(april, /<strong>Japanese maple<\/strong> <small>\(Cherry tree border \+4\)<\/small>.*?Raised retaining wall/s);
    const unique = new Set([...april.matchAll(/data-care-plant="([^"]+)"/g)].map(m => m[1]));
    assert.ok(april.includes(`aria-label="Care month, April ${state.reviewYear}"`));
    assert.ok(april.includes(`>${unique.size} plants</span>`));
    assert.match(dashboard(), /data-offset="-1".*data-today.*data-offset="1"/s);
    assert.match(april, /<h2>.*?Pruning<span>.*?cut-hydrangea.*?<h2>.*?Fertilize<span>.*?food-hydrangea.*?<h2>.*?Mulch<span>.*?mulch-hydrangea.*?<h2>.*?Seasonal care<span>/s);
    state.reviewYear = today.year + 1;
    state.reviewMonth = today.month;
    assert.doesNotMatch(gardenCare(), /value="now" selected/);
  } finally { Object.assign(state, old); }
});

test('quiet months stay selected, with a shortcut to the next matching care or the full year', () => {
  Object.assign(D, d);
  const old = { ...state };
  try {
    Object.assign(state, { page:'Care', carePane:'food', careSearch:'hydrangea',
      reviewArea:'Backyard', reviewMonth:12, reviewYear:2026, month:12 });
    assert.match(gardenCare(), /No fertilizer checks scheduled for December.*data-next-care="4" data-year="2027".*Show all year/s);
    state.carePane = 'mulch';
    state.careSearch = 'iris';
    state.reviewArea = 'all';
    const iris = gardenCare();
    assert.match(iris, /Show all year/);
    assert.doesNotMatch(iris, /data-next-care/);
    state.careSearch = 'no such plant';
    assert.match(gardenCare(), /No matching plants/);
    for (const html of [generalCalendar(12, 'Backyard'), dashboard()]) {
      assert.match(html, /data-review="food" data-period="12"/);
      assert.match(html, /data-review="mulch" data-period="12"/);
    }
  } finally { Object.assign(state, old); }
});

test('All starts collapsed with monthly previews and opens matching sections for a plant search', () => {
  Object.assign(D, d);
  const old = { ...state };
  try {
    Object.assign(state, { page:'Care', carePane:'all', careSearch:'', reviewArea:'all', reviewYear:2027 });
    const groups = html => html.match(/<details class="care-section"[^>]*>/g) || [];
    for (let month = 0; month <= 12; month++) {
      state.reviewMonth = month;
      const html = gardenCare();
      const headings = groups(html);
      assert.ok(headings.length);
      for (const heading of headings) assert.doesNotMatch(heading, /\bopen\b/);
      const previews = html.match(/<\/h2>\s*<small>[^<]+<\/small><\/summary>/g) || [];
      assert.equal(previews.length, month ? headings.length : 0);
    }
    state.reviewMonth = 4;
    assert.equal(groups(gardenCare()).length, 4);
    state.careSearch = 'hydrangea';
    const matches = groups(gardenCare());
    assert.equal(matches.length, 3);
    for (const heading of matches) assert.match(heading, /\bopen\b/);
    state.careSearch = '';
    state.carePane = 'mulch';
    const mulch = gardenCare();
    assert.equal(groups(mulch).length, 0);
    assert.match(mulch, /data-care-plant="hydrangea"/);
  } finally { Object.assign(state, old); }
});

test('All groups by task, with each plant once per relevant section and no Reading', () => {
  Object.assign(D, d);
  const old = { ...state };
  try {
    Object.assign(state, { page:'Care', carePane:'all', careSearch:'', reviewMonth:0, reviewArea:'all' });
    const html = gardenCare();
    const ids = h => [...new Set([...h.matchAll(/data-care-plant="([^"]+)"/g)].map(m => m[1]))].sort();
    assert.deepEqual(ids(html), [...new Set(established(d).map(e=>e.plant_id))].sort());
    assert.doesNotMatch(html, /reading-preview|data-read-essay/);
    assert.equal((html.match(/class="care-section"/g) || []).length, 4);
    for (const t of d.care.seasonal) assert.ok(html.includes(t.title));
    assert.match(html, /cut-hydrangea.*<strong>Hydrangea<\/strong>.*food-hydrangea.*mulch-hydrangea/s);
    assert.doesNotMatch(html, /data-care-plant="currant"|data-care-group|trim-feature|trim-filters/);
    state.reviewArea = 'Backyard';
    state.careSearch = 'hydrangea';
    for (const [month, pruning, food, mulch] of [[4,true,true,true],[7,true,false,false],[10,false,false,true],[1,false,false,false]]) {
      state.reviewMonth = month;
      const text = gardenCare();
      assert.equal(text.includes('cut-hydrangea'),pruning);
      assert.equal(text.includes('food-hydrangea'),food);
      assert.equal(text.includes('mulch-hydrangea'),mulch);
      assert.match(text,/data-clear-area/);
      assert.doesNotMatch(text,/class="care-season"/);
    }
    state.careSearch = '';
    state.reviewArea = 'all';
    for (let month=1;month<=12;month++) {
      state.reviewMonth=month;
      const h=gardenCare();
      const expected = new Set([
        ...careRows(d,{month}).flatMap(row=>row.profiles.map(x=>x.p.id)),
        ...feedingRows(d,'all',month).flatMap(r=>r.plants),
        ...mulchRows(d,'all',month).flatMap(r=>r.plants),
      ]);
      assert.deepEqual(ids(h),[...expected].sort());
      assert.doesNotMatch(h, /reading-preview|data-read-essay/);
      for (const section of h.split('class="care-section"').slice(1)) {
        assert.equal(ids(section).length, (section.match(/data-care-plant=/g) || []).length);
      }
    }
  } finally { Object.assign(state, old); }
});

test('products and local suppliers are linked only where a purchase makes sense', () => {
  Object.assign(D,d);
  const { feeding, mulching, materials, shops } = d.care;
  for (const item of [...feeding,...mulching]) {
    const product = materials[item.materialId];
    assert.ok(product?.name);
    if (product.shop) assert.match(shops[product.shop].url, /^https:\/\//);
    if (product.url) assert.match(product.url, /^https:\/\//);
  }
  assert.match(careGuide('english-shrub-roses'),/Rose &amp; Flower Food 5‑6‑3.*skynursery.com.*dirtexchange.us\/products\/arborist-chips/s);
  assert.match(careGuide('blueberry'),/Acid Lovers 3‑4‑3.*Medium Fine Bark/s);
  assert.match(careGuide('strawberry'),/Fruit, Berry &amp; Vine Food.*HealthiStraw Garden Straw/s);
  for (const id of ['iris','moss','rosemary']) {
    assert.match(careGuide(id),/No purchase needed/);
    assert.doesNotMatch(careGuide(id),/skynursery.com|dirtexchange.us|drearth.com/);
  }
});

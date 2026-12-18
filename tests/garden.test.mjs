import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  files,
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
  files.map((f) => [f, JSON.parse(readFileSync(new URL('../data/' + f + '.json', import.meta.url)))]),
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
  assert.equal(v.plants.length, 35);
  assert.deepEqual(numbers(v), [1, 2, 12, 21, 19, 14, 7, 6, 2, 1, 0, 0]);
  assert.deepEqual(numbers(inventory(d, cherry)), [0, 1, 3, 5, 3, 2, 1, 1, 0, 0, 0, 0]);
  assert.equal(inventory(d, 'Back herb garden').plants[0].id, 'rosemary');
  assert.equal(v.plants.filter((p) => p.id === 'rosemary').length, 1);
  assert.equal(inventory(d, 'Carport trough').plants.length, 0);
});
test('unallocated bulbs remain garden-wide until assigned, with intended daisies on the lawn', () => {
  const id = 'crocus-blue-pearl',
    trials = { [id]: cherry };
  assert.ok(inventory(d, 'all', 'purchased').plants.some((p) => p.id === id));
  assert.equal(inventory(d, lawn, 'purchased').plants.length, 3);
  assert.equal(inventory(d, lawn, 'planted', trials).plants.length, 2);
  assert.equal(inventory(d, cherry, 'purchased', trials).added[0].id, id);
  assert.equal(inventory(d, lawn, 'purchased', trials).added[0].id, 'english-daisy');
  assert.ok(!inventory(d, 'all', 'planned').plants.some((p) => p.id === 'narcissus-thalia'));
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
  assert.equal(inventory(d, cherry).plants.length, 6);
  assert.equal(comparison(d, 'Vegetable garden', {}).phase, 'harvest');
});
test('shopping and care respect specific years, crop methods and research holds', () => {
  const current = tasks(d, 2026),
    next = tasks(d, 2027, { tomatoes: ['Buy seeds'] });
  assert.ok(current.some((t) => t.title === 'Repair sprinklers'));
  assert.ok(!next.some((t) => t.title === 'Repair sprinklers'));
  assert.ok(next.some((t) => t.section === 'Back path'));
  assert.ok(next.some((t) => t.title.startsWith('Buy seeds') && t.plant_id === 'tomatoes'));
  assert.ok(
    !next.some((t) => t.plant_id === 'saffron-crocus' || t.plant_id === 'autumn-flowering-crocuses'),
  );
});
test('annual windows join across December and January', () => {
  assert.equal(range([2, 11, 12, 1, 2, 7]), 'Jul, Nov–Feb');
  assert.equal(range([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 'Year-round');
  assert.deepEqual(ideaWindows({ method: 'Direct sow', months: [1, 3] }).purchase, [12, 2]);
});
test('notebook round trip accepts only valid choices and known areas', () => {
  const raw = {
    trials: { geranium: cherry, 'saffron-crocus': lawn, 'crocus-blue-pearl': 'Carport trough' },
    checks: { spring: true },
    notes: [
      { date: '2026-06-01', area: cherry, plant: 'geranium', note: 'First buds', kind: 'Site note' },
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

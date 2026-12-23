// The source inventory is read-only. Trial placements can create reminders but never change planted stock.
export const files = [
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
export const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
export const monthName = (m) =>
  new Date(2026, m - 1, 1).toLocaleDateString('en-US', { month: 'long' });
export const research = (id) => id === 'autumn-flowering-crocuses';
export const matches = (area, location) =>
  area === 'all' || (area === 'unassigned' ? !location : area === location);
export const established = (d) => [
  // A last-known site is evidence to check, not evidence of a living plant.
  ...d.plantings.filter(r => r.status !== 'unconfirmed'),
  ...d.bulb_inventory.filter((x) => x.status === 'planted'),
];
export const purchased = (d) => d.bulb_inventory.filter((x) => x.status === 'purchased');
export const wishlist = (d) =>
  d.intentions.filter(
    (x) => x.status !== 'not_interested' && !purchased(d).some((b) => b.plant_id === x.plant_id),
  );
export const needsReview = (x) => research(x.plant_id) || x.status === 'interested';
export const located = (x) => x.location || x.locations?.join(' & ') || x.intended_location;
// Garden totals and the individual planting locations describe the same plants.
export function fullyMapped(total, records) {
  if (!total.quantity || located(total)) return false;
  const mapped = records.filter(r => r.plant_id === total.plant_id && r.inventory_subset && located(r));
  return mapped.reduce((n, r) => n + (r.quantity || 0), 0) >= total.quantity;
}
export const areaLabel = (x) =>
  (x.location_status === 'tentative' ? 'Likely · ' : '') +
  (located(x) || x.candidate_locations?.join(' or ') || 'Garden-wide');
export const petals = ['pink', 'white', 'blue', 'violet', 'red', 'orange', 'yellow', 'green'];
export const currentArea = (name) => (name === 'Backyard upper garden' ? 'Backyard' : name);
export const plantedHere = (e, area) => {
  // A local mix can describe part of a garden-wide inventory without adding a variety.
  if (area === 'all') return !e.area_only;
  if (e.locations?.length) return e.locations.includes(area);
  return matches(area, e.location);
};
export const byId = (d, id) => d.encyclopedia.find((p) => p.id === id);
export const range = (ms) => {
  const set = new Set(ms);
  if (!set.size) return 'No window recorded';
  if (set.size === 12) return 'Year-round';
  return months
    .flatMap((label, i) => {
      if (!set.has(i + 1) || set.has(i || 12)) return [];
      let end = i + 1;
      while (set.has((end % 12) + 1)) end = (end % 12) + 1;
      return [label + (end === i + 1 ? '' : '–' + months[end - 1])];
    })
    .join(', ');
};
export const trialOptions = (d) =>
  [...purchased(d), ...wishlist(d)]
    .concat(
      d.design.candidates.map((p) => ({ plant_id: p.id, plant: p.name, status: 'interested' })),
    )
    .filter(
      (e) =>
        !located(e) && !research(e.plant_id) && byId(d, e.plant_id)?.calendar?.flowering?.length,
    );
export function inventory(d, area = 'all', mode = 'planted', trials = {}) {
  const existing = established(d);
  const extras = mode === 'planted' ? [] : purchased(d);
  if (mode === 'planned')
    extras.push(
      ...wishlist(d)
        .concat(d.design.candidates.map((p) => ({ plant_id: p.id, status: 'interested' })))
        .filter((e) => !needsReview(e) || (!research(e.plant_id) && trials[e.plant_id])),
    );
  const base = new Set(existing
    .filter(e => plantedHere(e, area) && !(area === 'unassigned' && fullyMapped(e, existing)))
    .map(e => e.plant_id));
  for (const id of d.design.areas[area]?.shared || [])
    if (existing.some((e) => e.plant_id === id)) base.add(id);
  const assigned = (e) => located(e) || trials[e.plant_id];
  const additions = extras.filter((e) => matches(area, assigned(e)));
  const added = new Set(additions.map((e) => e.plant_id));
  const plants = d.encyclopedia.filter((p) => base.has(p.id) || added.has(p.id));
  // Keep a local harvest hold out of other beds sharing the same profile.
  const harvestHolds = new Map(
    existing
      .filter(
        (e) =>
          e.harvest_hold &&
          plantedHere(e, area) &&
          !existing.some(
            (other) =>
              other.plant_id === e.plant_id && !other.harvest_hold && plantedHere(other, area),
          ),
      )
      .map((e) => [e.plant_id, e.harvest_hold]),
  );
  const series = (key) =>
    months.map((_, i) =>
      plants.filter(
        (p) => p.calendar?.[key]?.includes(i + 1) && (key !== 'harvest' || !harvestHolds.has(p.id)),
      ),
    );
  const blooms = series('flowering'),
    harvest = series('harvest');
  return {
    plants,
    base,
    blooms,
    harvest,
    harvestHolds,
    unplaced: extras.filter((e) => !assigned(e)),
    added: plants.filter((p) => !base.has(p.id)),
    unknown: plants.filter((p) => !p.calendar?.flowering?.length),
  };
}
export function tasks(d, year, methods = {}) {
  const entries = [];
  function add(title, group, ms, note = '', plant_id, section, phase = group, priority) {
    if (ms?.length) entries.push({ title, group, months: ms, note, plant_id, section, phase, priority });
  }
  const owned = purchased(d);
  for (const t of d.monthly_plan.tasks) {
    if (t.completed || (t.year && t.year !== year)) continue;
    const sow = /sow English daisies/i.test(t.title),
      bulbs = /remaining purchased bulbs/i.test(t.title);
    if (sow && !owned.some((x) => x.plant_id === 'english-daisy')) continue;
    if (bulbs && !owned.some((x) => !x.unit)) continue;
    const group =
      t.phase ||
      (/prune/i.test(t.title)
        ? 'pruning'
        : /plant|sow/i.test(t.title)
          ? 'planting'
          : 'maintenance');
    add(
      t.title,
      group,
      t.months,
      t.note,
      sow ? 'english-daisy' : undefined,
      t.section || (/lawn|daisies/i.test(t.title) ? 'Flowering lawn' : undefined),
      group,
      t.priority,
    );
  }
  if (
    !d.monthly_plan.tasks.some(
      (t) => /remaining purchased bulbs/i.test(t.title) && (!t.year || t.year === year),
    )
  ) {
    for (const x of owned.filter((x) => !x.unit))
      add(
        'Plant ' + x.plant,
        'planting',
        byId(d, x.plant_id)?.calendar.planting,
        'Check the remaining stock first.',
        x.plant_id,
        located(x),
      );
  }
  add(
    'Mow the flowering lawn',
    'maintenance',
    [6, 7, 8, 9],
    'Wait for bulb foliage to yellow naturally. Stop before autumn bulbs emerge.',
    null,
    'Flowering lawn',
  );
  add(
    'Winterize sprinklers',
    'maintenance',
    [10],
    'Aim for October 15, ahead of freezing weather.',
  );
  for (const e of wishlist(d).filter((e) => !needsReview(e))) {
    const id = e.plant_id,
      path = d.growing_methods.pathways[id],
      selected = methods[id] ?? d.growing_methods.selected[id] ?? [];
    const order = d.monthly_plan.shopping.find((x) => x.plant_id === id);
    if (path && selected.length) {
      for (const [label, ms, phase] of path)
        if (selected.includes(label))
          add(
            label + ' · ' + e.plant,
            ['shopping', 'starts'].includes(phase) ? 'shopping' : 'planting',
            ms,
            '',
            id,
            e.location,
            phase,
          );
    } else {
      add('Buy ' + e.plant, 'shopping', order?.months, order?.note, id, e.location);
      if (!path)
        add(
          'Plant ' + e.plant,
          'planting',
          byId(d, id)?.calendar.planting,
          'From your wish list',
          id,
          e.location,
        );
    }
  }
  for (const [section, guide] of Object.entries(d.design.areas)) {
    for (const [ms, title, note] of guide.jobs || [])
      add(title, 'maintenance', ms, note, undefined, section);
  }
  return entries;
}
export function ideaWindows(p) {
  const plant = [...new Set(p.months || [])];
  const purchase = p.already_owned
    ? []
    : [
        ...new Set(
          (p.phases?.length ? p.phases : [{ method: p.method, months: plant }]).flatMap((x) =>
            (x.months || []).map((m) =>
              /sow|start indoors/i.test(x.method) ? (m === 1 ? 12 : m - 1) : m,
            ),
          ),
        ),
      ];
  return { plant, purchase };
}

// Compare against planted stock only. A preview must not reassign a trial
// already placed elsewhere, or assume a wishlist plant is in the ground.
export function comparison(d, area, trials) {
  const candidates = Object.keys(d.design.areas[area].ideas);
  const base = inventory(d, area);
  const ids = candidates
    .filter((id) => !base.base.has(id) && (!trials[id] || trials[id] === area))
    .slice(0, 3);
  const selection = { ...trials, ...Object.fromEntries(ids.map((id) => [id, area])) };
  const included = (p) => ids.includes(p.id);
  const after = inventory(
    {
      ...d,
      bulb_inventory: d.bulb_inventory.filter(
        (e) => e.status === 'planted' || ids.includes(e.plant_id),
      ),
      intentions: d.intentions.filter((e) => ids.includes(e.plant_id)),
      design: { ...d.design, candidates: d.design.candidates.filter(included) },
    },
    area,
    'planned',
    selection,
  );
  const phase =
    area === 'Vegetable garden' || d.design.areas[area].focus === 'harvest' ? 'harvest' : 'blooms';
  const changes = months
    .map((m, i) => ({ m, before: base[phase][i].length, after: after[phase][i].length }))
    .filter((x) => x.after > x.before);
  return { ids, changes, phase };
}

export const isCareNote = (kind) => kind === 'Pruning' || kind === 'Feeding' || kind === 'Mulching';
export const scentStrengths = ['Only up close', 'At arm’s length', 'Across the path'];
export const shoppingLists = { will: 'Will buy', maybe: 'Maybe', cool: 'Sounds cool' };

// Keep imports portable without trusting HTML, arbitrary keys or stale area names.
export function notebook(d, raw) {
  const object = (x) => x && typeof x === 'object' && !Array.isArray(x);
  if (
    !object(raw) ||
    ![raw.trials, raw.methods, raw.checks].every(object) ||
    !Array.isArray(raw.notes)
  )
    throw Error('Notebook');
  const known = new Set(Object.keys(d.design.areas));
  const choices = trialOptions(d);
  const trials = Object.fromEntries(
    Object.entries(raw.trials)
      .map(([id, area]) => [id, currentArea(area)])
      .filter(([id, area]) => {
        const row = choices.find((q) => q.plant_id === id);
        return (
          row &&
          known.has(area) &&
          (!row.candidate_locations || row.candidate_locations.includes(area))
        );
      }),
  );
  const checks = Object.fromEntries(
    Object.entries(raw.checks).filter(
      ([key, done]) => typeof done === 'boolean' && key !== '__proto__',
    ),
  );
  // Carry completed jobs from the former monthly list into their seasonal windows.
  for (const [name, done] of Object.entries(checks)) {
    const previous = /^(\d{4})-[12]-Prune (English shrub roses|apple trees)$/.exec(name);
    if (!done || !previous) continue;
    const id = previous[2] === 'apple trees' ? 'apple' : 'english-shrub-roses';
    checks['care-done-' + previous[1] + '-' + id + '-main'] ??= true;
  }
  const methods = Object.fromEntries(
    Object.entries(d.growing_methods.pathways).flatMap(([id, rows]) =>
      Array.isArray(raw.methods[id])
        ? [[id, rows.map((r) => r[0]).filter((label) => raw.methods[id].includes(label))]]
        : [],
    ),
  );
  const notes = raw.notes.map(
    ({ area, kind, date, plant, note, colors, peak, specimen, strength, ounces }) => {
      if (area === 'Full-sun garden' && typeof note === 'string') {
        note = '[Archived area] ' + note;
        area = 'all';
      }
      area = currentArea(area);
      if (
        (area !== 'all' && !known.has(area)) ||
        (!isCareNote(kind) &&
          ![
            'Fragrance',
            'Pollinator visit',
            'Harvest',
            'Flowering',
            'No bloom seen',
            'Site note',
            'Survey',
          ].includes(kind)) ||
        typeof note !== 'string' ||
        typeof date !== 'string' ||
        !/^\d{4}-\d\d-\d\d$/.test(date) ||
        typeof plant !== 'string' ||
        (plant && !byId(d, plant))
      )
        throw Error('Observation');
      const record = { area, kind, date, plant, note };
      if (kind === 'Fragrance' && scentStrengths.includes(strength)) record.strength = strength;
      if (kind === 'Harvest' && Number.isFinite(ounces) && ounces > 0 && ounces <= 100000)
        record.ounces = ounces;
      if (isCareNote(kind) && typeof specimen === 'string' && specimen.trim())
        record.specimen = specimen.trim().slice(0, 80);
      if (kind === 'Flowering') {
        const valid = Array.isArray(colors) ? colors.filter((c) => petals.includes(c)) : [];
        if (valid.length) record.colors = [...new Set(valid)];
        if (peak === true && plant) record.peak = true;
      }
      return record;
    },
  );
  // An idea written down in the garden isn't evidence of a plant or a bloom.
  if (raw.journalNotes !== undefined && !Array.isArray(raw.journalNotes))
    throw Error('Journal notes');
  const journalNotes = (raw.journalNotes ?? []).map(({ date, kind, area, note }) => {
    const day = new Date(date + 'T00:00:00Z');
    if (
      typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(day.getTime()) ||
      day.toISOString().slice(0, 10) !== date ||
      !['Note', 'Wish'].includes(kind) ||
      (area !== 'all' && !known.has(area)) ||
      typeof note !== 'string' ||
      !note.trim() ||
      note.length > 3200
    )
      throw Error('Journal note');
    return { date, kind, area, note: note.trim() };
  });
  // Reading notes are plans or reflections. Keep them outside survey evidence.
  if (raw.reading !== undefined && !object(raw.reading)) throw Error('Reading notes');
  const reading = Object.fromEntries(
    Object.entries(raw.reading ?? {}).map(([key, entry]) => {
      if (
        !/^\d{4}-(?:[1-9]|1[0-2])-(?:allison|tilth|stewart)$/.test(key) ||
        !object(entry) ||
        !['note', 'idea', 'task'].includes(entry.target) ||
        (entry.area !== 'all' && !known.has(entry.area)) ||
        typeof entry.note !== 'string' ||
        !entry.note.trim() ||
        entry.note.length > 800
      )
        throw Error('Reading note');
      // Retire the old reading reminder while preserving everything the gardener wrote.
      const target = entry.target === 'task' ? 'note' : entry.target;
      return [key, { area: entry.area, note: entry.note.trim(), target }];
    }),
  );
  const priorities = Object.fromEntries(
    Object.entries(object(raw.priorities) ? raw.priorities : {}).filter(([key, choice]) =>
      /^(guide|buy)-\d{4}-[a-z0-9-]+$/i.test(key) && typeof choice === 'string' && Object.hasOwn(shoppingLists, choice)),
  );
  return { checks, trials, methods, notes, reading, journalNotes, priorities };
}

// Compare equal grades using equivalent totals, including delivery.
export function comparePrice(quantity, usual, offer) {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    !(usual > 0) ||
    !(offer >= 0) ||
    ![usual, offer].every(Number.isFinite)
  )
    return null;
  const discount = (100 * (usual - offer)) / usual;
  return { price: offer / quantity, discount, meetsTarget: offer * 100 < usual * 70 };
}

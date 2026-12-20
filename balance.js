import { months, monthName, range, established, plantedHere } from './garden.js';
import {
  D,
  state as S,
  local,
  plant,
  icon,
  esc,
  link,
  rule,
  colorInfo,
  flowerPaint,
  size,
  dimensions,
} from './ui.js';

export const layers = [
  'Low · under 1 ft',
  'Middle · 1–3 ft',
  'Upper · 3–8 ft',
  'Tall · 8 ft+',
  'Unknown height',
];
export function layerFor(feet) {
  if (feet == null) return 4;
  return feet < 1 ? 0 : feet < 3 ? 1 : feet < 8 ? 2 : 3;
}
const record = (p) => established(D).find((e) => e.plant_id === p.id && plantedHere(e, S.area));
const measure = (p) => record(p)?.measured_ft;
export function level(p, area = S.area) {
  const measured = D.plantings.find(
    (e) => e.measured_ft && e.plant_id === p.id && plantedHere(e, area),
  );
  const bounds = dimensions(p, 'height');
  return layerFor(
    measured?.measured_ft.height ?? (bounds ? (bounds[0] + bounds[1]) / 60.96 : null),
  );
}
const height = (p) =>
  measure(p)
    ? measure(p).height + ' ft measured'
    : size(p) === 'Unknown'
      ? 'Height unknown'
      : size(p) + ' est.';
const tentative = (p) => S.area !== 'all' && record(p)?.location_status === 'tentative';
const petal = (c) => `<i class="petal" style="background:${c}" aria-hidden="true"></i>`;
function paint(p) {
  const colors = p.flower_colors;
  if (colors?.length === 2 && colors.every((c) => flowerPaint[c]))
    return `linear-gradient(90deg,${flowerPaint[colors[0]]} 50%,${flowerPaint[colors[1]]} 50%)`;
  return colorInfo(p)[1];
}
const swatch = (p) => petal(paint(p));

// A match requires two distinct subjects and one dated observation per subject.
// General notes, pooled locations and calendar estimates cannot prove overlap.
export function simultaneous(rows) {
  const visits = new Map();
  for (const n of rows) {
    if (
      n.kind !== 'Flowering' ||
      !n.plant ||
      n.area === 'all' ||
      !n.area ||
      !n.date ||
      (n.date_precision && n.date_precision !== 'day')
    )
      continue;
    for (const color of n.colors || []) {
      const key = JSON.stringify([n.area, n.date, color]);
      if (!visits.has(key)) visits.set(key, { area: n.area, date: n.date, color, ids: new Set() });
      visits.get(key).ids.add(n.plant);
    }
  }
  return [...visits.values()].filter((v) => v.ids.size > 1);
}

const allBlooms = () =>
  [...D.observations, ...local.notes]
    .filter((n) => n.kind === 'Flowering' && (S.area === 'all' || n.area === S.area))
    .sort((a, b) => b.date.localeCompare(a.date));
const byMonth = (notes, m) => notes.filter((n) => Number(n.date.slice(5, 7)) === m);
function seasonBands(v, notes) {
  const max = Math.max(1, ...v.blooms.map((row) => row.length));
  return `<div class="year-stack">${[
    ['Winter', [12, 1, 2]],
    ['Spring', [3, 4, 5]],
    ['Summer', [6, 7, 8]],
    ['Fall', [9, 10, 11]],
  ]
    .map(
      ([name, ms]) =>
        `<section><b>${name}</b><div>${ms
          .map((m) => {
            const row = v.blooms[m - 1],
              observed = byMonth(notes, m);
            const sorted = [...row].sort((a, b) => level(a) - level(b));
            const label =
              monthName(m) +
              ' · ' +
              row.length +
              ' estimated · ' +
              observed.length +
              ' observations';
            return `<button data-focus="${m}" title="${label}" aria-label="${label}" aria-pressed="${m === S.focus}"><strong>${row.length}</strong><span>${sorted.map((p) => `<i style="height:${100 / max}%;background:${paint(p)}"></i>`).join('')}</span>
 ${months[m - 1]}<i class="visit-dot ${observed.length ? 'seen' : ''}"></i></button>`;
          })
          .join('')}</div></section>`,
    )
    .join('')}</div>`;
}

function azaleaCheck(notes) {
  const p = plant('azalea'),
    measured = measure(p);
  const peak = notes.find((n) => n.plant === 'azalea' && n.peak && n.colors?.includes('pink'));
  const matches = simultaneous(notes).find(
    (v) => v.date === peak?.date && v.color === 'pink' && v.ids.has('azalea'),
  );
  const other = matches
    ? [...matches.ids]
        .filter((id) => id !== 'azalea')
        .map((id) => link(plant(id)))
        .join(', ')
    : '';
  const message = peak
    ? `Latest peak · ${esc(peak.date)}. ${other ? 'Pink also recorded that day on ' + other + '. Check the view from the patio.' : 'No second pink plant recorded here on that date.'}`
    : 'Peak date still open. The dogwood’s estimated pink window overlaps, but the azalea was the only visible pink at peak.';
  return `<article class="azalea"><div><small class="eyebrow">From your garden · ${range(p.calendar.flowering)} estimate</small>
 <h3>${swatch(p)} Neon pink azalea</h3><b>${measured.height} ft tall × ${measured.spread} ft wide</b><p>${message}</p>
 <div class="controls"><button class="outline" data-observe="Flowering" data-for-plant="azalea">Log azalea peak</button>
 <button class="text" data-tab="vision">Explore pink pairings ${icon('ArrowRight', 14)}</button></div></div></article>`;
}
function sightingPhoto(n) {
  const i = D.media.findIndex((f) => f.kind === 'survey' && f.id === n.frame && f.path);
  if (i < 0 || !n.frame) return '';
  return `<button data-frame="${i}"><img src="${esc(D.media[i].path)}" alt="${esc(D.media[i].title)}" loading="lazy"></button>`;
}
function dated(notes) {
  const sightings = byMonth(notes, S.focus);
  const together = simultaneous(sightings);
  return (
    rule(
      'Seen in ' + monthName(S.focus),
      '<button class="inline" data-observe="Flowering">' +
        icon('Plus', 15) +
        ' Log a bloom</button>',
    ) +
    (sightings.length
      ? sightings
          .map(
            (
              n,
            ) => `<div class="sighting">${sightingPhoto(n)}<small>${esc(n.date)} · ${esc(n.area === 'all' ? 'Whole garden' : n.area)}${n.peak ? ' · Peak' : ''}</small><div>
 ${(n.colors || []).map((c) => petal(flowerPaint[c]) + esc(c)).join(' ')} ${n.plant ? link(plant(n.plant)) : ''}</div><p>${esc(n.note)}</p></div>`,
          )
          .join('')
      : '<p>No dated bloom observations this month. A missing record leaves the month open.</p>') +
    together
      .map(
        (t) =>
          `<p class="hint">Same-day ${esc(t.color)} · ${esc(t.area)}, ${esc(t.date)} · ${[...t.ids].map((id) => link(plant(id))).join(' and ')}</p>`,
      )
      .join('')
  );
}
function monthly(v) {
  const row = v.blooms[S.focus - 1];
  const families = new Map();
  for (const p of row) {
    const name = colorInfo(p)[0].toLowerCase().replace('pale blue', 'blue');
    const family = name.includes('/')
      ? 'mixed'
      : name.includes('unknown')
        ? 'unknown'
        : name.includes('pink')
          ? 'pink'
          : ['purple', 'lilac'].includes(name)
            ? 'violet'
            : name;
    if (!families.has(family)) families.set(family, []);
    families.get(family).push(p);
  }
  const known = [...families].filter(([k]) => !['unknown', 'mixed'].includes(k));
  const single = known.filter(([, ps]) => ps.length === 1).map(([c]) => c);
  const repeats = known.filter(([, ps]) => ps.length > 1).map(([c, ps]) => c + ' × ' + ps.length);
  const title = rule(monthName(S.focus) + ' palette', '<span class="count">Estimated</span>');
  return (
    title +
    (row.length
      ? `<div class="month-palette">${[...families.values()]
          .flat()
          .map(
            (p) =>
              `<div>${swatch(p)}<div>${link(p)}${tentative(p) ? '<small>Location tentative</small>' : ''}</div><div>${esc(colorInfo(p)[0])}<small>${height(p)}</small></div></div>`,
          )
          .join('')}</div>
 <p class="muted">${repeats.length ? (S.area === 'all' ? 'Across areas' : 'Possible repeats') + ' · ' + esc(repeats.join(', ')) + '. ' : ''}${single.length ? 'Single colors · ' + esc(single.join(', ')) + '. ' : ''}${known.length ? 'Shared months alone cannot confirm simultaneous bloom.' : 'Check flower colors on site.'}</p>`
      : '<p>No estimated bloom windows this month.</p>')
  );
}
function layerChart(v) {
  const active = v.blooms[S.focus - 1];
  const rows = layers.map((label, i) => ({
    label,
    ps: v.plants.filter((p) => level(p) === i),
    on: active.filter((p) => level(p) === i),
  }));
  const total = Math.max(1, ...rows.map((x) => x.ps.length));
  const empty = rows
    .slice(0, 4)
    .filter((r) => !r.on.length)
    .map((r) => r.label.split(' ·')[0].toLowerCase());
  return (
    rule(
      'Height balance',
      '<button class="text" data-tab="height">View profile ' + icon('ArrowRight', 14) + '</button>',
    ) +
    `<p>Estimated in flower in ${monthName(S.focus)} / all recorded profiles in each layer</p>
 <div class="layer-plot">${[3, 2, 1, 0, 4]
   .map((i) => {
     const r = rows[i];
     return `<div><span>${r.label}</span><div class="layer-line"><div style="width:${(100 * r.ps.length) / total}%">${r.on.map((p) => `<i style="background:${paint(p)};width:${100 / r.ps.length}%" title="${esc(p.name)}"></i>`).join('')}</div></div><b>${r.on.length} / ${r.ps.length}</b></div>`;
   })
   .join(
     '',
   )}</div><p class="muted">${active.length && empty.length ? 'No bloom estimated at these heights · ' + empty.join(', ') + '. ' : ''}Heights use garden measurements when available, then typical mature midpoints. Each plant profile counts once, regardless of spread or quantity.</p>`
  );
}

export function inventoryList(v) {
  return (
    rule('Recorded plants', `<span class="count">${v.plants.length} profiles</span>`) +
    v.plants
      .map((p) => {
        const r = record(p);
        return `<div class="item"><div>${link(p)}<small>${esc(r?.location_basis || (S.area === 'all' ? 'Garden record' : 'Shared planting'))}</small></div><div>${tentative(p) ? '<b>Location tentative</b>' : r?.quantity ? (r.quantity_kind === 'minimum' ? 'At least ' : '') + esc(r.quantity) + ' ' + esc(r.unit || 'recorded') : ''}<small>${height(p)}</small></div></div>`;
      })
      .join('')
  );
}

export function balance(v) {
  const notes = allBlooms();
  const noWindows = v.blooms.flatMap((ps, i) => (!ps.length ? [i + 1] : []));
  const banner = !v.plants.length
    ? `<p class="hint">No plant profiles assigned here yet. The site photos and observations below can help identify what grows here.</p>`
    : '';
  return (
    banner +
    `<div class="balance-grid"><section class="year-column"><div class="calendar-block">${rule('Bloom calendar', `<span class="count">${v.plants.length} profiles</span>`)}
 <p>Select a month to compare flower colors and heights.</p>
 ${seasonBands(v, notes)}<div class="b-key"><span>${petal('#f196b6')}Estimated flowers</span><span>${petal('#c2c9c5')}Unknown color</span><span><i class="visit-dot seen"></i>Observed bloom</span></div></div>
 <button class="metric-lead" data-tab="seasons"><span>${icon('ChartNoAxesColumn', 22)}</span><span><b>Explore all eight analytics</b><small>Fragrance, harvest, texture, pollinators & more</small></span>${icon('ArrowRight', 18)}</button>
 ${S.area === 'Backyard' ? azaleaCheck(notes) : ''}
 <div class="dated-block">${dated(notes)}</div></section>
 <section class="month-column"><div class="palette-block" aria-live="polite">${monthly(v)}</div><div class="height-block">${layerChart(v)}</div></section></div>
 ${
   v.plants.length
     ? `<details class="panel"><summary>Where records are missing</summary>
 <p>${noWindows.length ? 'No estimated blooms in ' + range(noWindows) + '.' : 'Windows span all twelve months.'} Check the area in person to verify.</p>
 ${v.unknown.length ? `<p>No flowering calendar · ${v.unknown.map((p) => link(p)).join(', ')}. This includes plants grown for foliage.</p>` : ''}
 <p>Mixed petals count as one profile. Nearby areas, approximate locations and undated sightings cannot establish overlap. Compare the same view on the same day.</p></details>`
     : ''
 }`
  );
}

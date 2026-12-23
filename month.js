import { D, state as S, local, esc, icon, areaName, plant, view, flowerPaint } from './ui.js';
import { monthName, months } from './garden.js';
import { calendarMetrics, monthlyMetrics, metrics, observationsFor } from './metrics.js';
import { layers } from './balance.js';
import { gardenStory, groupRows, observationKinds, recordPanel } from './analytics.js';
import { monthlyPruning, careChecks } from './care.js';
import { areaPhoto } from './survey.js';

export function monthBar() {
  return `<div class="month-bar">
    <h1 aria-live="polite" aria-atomic="true">${monthName(S.month)} <span>${S.year}</span></h1>
    <div class="month-switch">
      <button id="previous-month" data-offset="-1" aria-label="Previous month">${icon('ChevronLeft', 20)}</button>
      <button id="current-month" data-today aria-label="Return to this month">Today</button>
      <button id="next-month" data-offset="1" aria-label="Next month">${icon('ChevronRight', 20)}</button>
    </div>
  </div>`;
}

// A small seasonal illustration, independent of the estimated plant counts.
export function seasonArt(month) {
  const season = Math.floor((month % 12) / 3);
  const palettes = [
    ['#2e654c', '#638961', '#9ba56a', '#b74632'],
    ['#50794a', '#7d9951', '#aac879', '#f3b1b7'],
    ['#296751', '#539274', '#a5b875', '#fffce5'],
    ['#834a29', '#bb6b34', '#db9d52', '#842e2a'],
  ];
  const [dark, mid, light, fruit] = palettes[season];
  const leaf = (x, y, a, s, tint) =>
    `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
      <path d="M0 0 Q-7 -17 -1 -34 Q3 -46 20 -64 C24 -32 23 -15 0 0" fill="${tint}"/>
      <path d="M0 0Q10 -25 17 -54M6 -18l-5 -11m9 0 9 -12" stroke="#fff" stroke-opacity=".32" fill="none" stroke-width="1.1"/></g>`;
  const berry = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})">
      ${
        [1, 2].includes(season)
          ? [0, 72, 144, 216, 288]
              .map(
                (r) => `<ellipse rx="8" ry="12" cy="-9" transform="rotate(${r})" fill="${fruit}"/>`,
              )
              .join('') + '<circle r="5" fill="#d79734"/>'
          : `<circle r="7.4" fill="${fruit}"/><circle r="2" cx="-2" cy="-3" fill="#fff" opacity=".42"/><circle r="1.5" cx="3" cy="3" fill="#562e22"/>`
      }
    </g>`;
  return `<svg class="season-art" viewBox="0 0 190 190" aria-hidden="true">
    <path d="M126 211Q98 126 134 44M111 150Q82 97 44 77M112 123Q132 94 176 79M119 79Q90 62 89 42M111 169Q84 145 62 143" fill="none" stroke="${dark}" stroke-width="2.4"/>
    ${leaf(128, 58, 12, 0.9, mid)}${leaf(123, 76, -46, 1, dark)}${leaf(118, 85, 48, 1.17, mid)}
    ${leaf(113, 115, -39, 0.85, light)}${leaf(110, 142, 53, 1.24, dark)}${leaf(115, 161, 80, 0.98, mid)}
    ${leaf(63, 87, -80, 0.87, mid)}${leaf(75, 101, -28, 0.92, dark)}${leaf(90, 119, -84, 1.03, light)}
    ${leaf(93, 152, -91, 0.95, dark)}${leaf(112, 172, -70, 0.88, mid)}${leaf(121, 190, 40, 0.94, light)}
    ${berry(76, 135, 0.96)}${berry(91, 142, 0.86)}${berry(87, 127, 0.7)}
    ${berry(132, 99, 0.86)}${berry(148, 91, 0.93)}${berry(145, 106, 1)}
    ${berry(85, 48, 0.78)}${berry(96, 60, 0.91)}
  </svg>`;
}

const labels = {
  bloom: ['In bloom', 'Flower2'],
  color: ['Flower colors', 'Flower2'],
  height: ['Heights in bloom', 'ChartNoAxesColumn'],
  scent: ['Scent', 'Leaf'],
  food: ['Edibles to pick', 'Apple'],
  texture: ['Foliage texture', 'Trees'],
  forage: ['Pollinators', 'Sprout'],
  evergreen: ['Evergreens', 'TreeDeciduous'],
};
const primary = ['bloom', 'color', 'height', 'scent', 'food'];
const names = (row) => [...row.profiles].map((p) => p.name);
function brief(k, row) {
  if (!row.count)
    return (
      {
        bloom: 'No bloom window recorded',
        color: 'No petal colors recorded',
        height: 'No flowering layer recorded',
        food: 'No picking window recorded',
        scent: 'No known scent source',
        forage: 'No forage window recorded',
      }[k] || 'No estimate this month'
    );
  const list = [...row.groups.keys()];
  if (k === 'color')
    return list
      .map(
        (name) =>
          `<span class="flower-dot" style="--petal:${flowerPaint[name] || '#bfbfbf'}">${esc(name)}</span>`,
      )
      .join(' ');
  if (k === 'height')
    return layers
      .filter((l) => list.includes(l))
      .map((l) => l.split(' · ')[1])
      .join(' · ');
  if (k === 'scent') {
    const leaves = row.groups.get('Aromatic leaves')?.length || 0;
    return [
      row.count > leaves ? 'Floral scents ' + (row.count - leaves) : '',
      leaves ? 'Aromatic foliage ' + leaves : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (k === 'texture') return list.join(' · ');
  const plants = names(row);
  return (
    esc(plants.slice(0, 2).join(' · ')) + (plants.length > 2 ? ' +' + (plants.length - 2) : '')
  );
}

function caption(k, row) {
  const [label, symbol] = labels[k];
  return `<span class="signal-icon">${icon(symbol, 19)}</span>
    <span class="signal-info"><b>${label}</b><small>${brief(k, row)}</small></span>`;
}

export function gardenGlance() {
  const data = monthlyMetrics(view('all', 'planted'), 'all', S.month);
  return `<section class="glance"><small class="kicker">Existing plants · Estimates</small>
    <h2>In the garden</h2>
    ${primary
      .map(
        (k) => `<button data-snapshot="${k}" class="signal" style="--tone:${metrics[k].ink}">
      ${caption(k, data[k])}${icon('ChevronRight', 16)}</button>`,
      )
      .join('')}
    <button class="text more-link" data-page="Analysis">Explore analysis ${icon('ArrowRight', 16)}</button>
  </section>`;
}

function yearStrip(k, year) {
  const peak = Math.max(1, ...year.map((m) => m[k].count));
  return `<div class="year-strip" role="group" aria-label="${labels[k][0]} by month">
    ${year
      .map((m, i) => {
        const n = m[k].count;
        return `<button id="${k}-month-${i + 1}" data-month-pick="${i + 1}" aria-pressed="${i + 1 === S.focus}" aria-label="${monthName(i + 1)} · ${n}">
        <b>${n || '–'}</b><i style="height:${Math.round((46 * n) / peak)}px"></i>
        <span>${months[i][0]}<em>${months[i].slice(1)}</em></span></button>`;
      })
      .join('')}
  </div>`;
}

function metricDetail(k, v, year) {
  const row = year[S.focus - 1][k];
  const kind = observationKinds[k];
  const notes = kind
    ? observationsFor([...D.observations, ...local.notes], S.area, S.focus, kind)
    : [];
  const story = row.count ? gardenStory(row, year, k, notes) : '';
  return `<details data-dimension="${k}" data-keep="metric-${k}" style="--tone:${metrics[k].ink}">
    <summary class="signal">${caption(k, row)}
      <strong>${row.count || '–'}</strong>${icon('ChevronRight', 16)}</summary>
    <div class="measure-content">
      ${yearStrip(k, year)}
      ${story ? `<p>${esc(story)}</p>` : ''}
      ${groupRows(row.groups, v)}
      <small>${metrics[k].note}</small>
      <button class="text more-link" data-snapshot="${k}" data-lens="seasons" data-site="${esc(S.area)}">Compare all months ${icon('ArrowRight', 14)}</button>
      ${recordPanel(kind, notes)}
    </div>
  </details>`;
}

// Give one field check with evidence behind it. A possible flower window
// alone doesn't confirm that two plants share the same view on the same day.
function fieldCheck(v, year) {
  const m = S.focus;
  const row = year[m - 1];
  const action = (kind, label, id = '', where = S.area) =>
    `<button class="text" data-observe="${kind}" data-note-area="${esc(where)}" data-for-plant="${id}">${label} ${icon('ArrowRight', 15)}</button>`;
  const specific = S.area !== 'all';
  const site = D.design.areas[S.area];
  if (!v.plants.length)
    return [
      'Start with a site check',
      'No plants have been assigned here yet. Record the existing plants and how much sun reaches this spot.',
      action('Site note', 'Add a site note'),
    ];
  if (row.color.profiles.has(plant('azalea')) && ['Backyard', 'all'].includes(S.area)) {
    if (!specific)
      return [
        'Check the backyard pinks',
        'The azalea and dogwood could flower this month. Look from the patio when the azalea peaks to see whether both pinks are visible together.',
        '<button class="text" data-snapshot="color" data-site="Backyard">See backyard colors →</button>',
      ];
    const notes = observationsFor([...D.observations, ...local.notes], S.area, m, 'Flowering');
    return [
      'Does the azalea have a match?',
      gardenStory(row.color, year, 'color', notes),
      action('Flowering', 'Log the azalea', 'azalea'),
    ];
  }
  if (row.scent.profiles.has(plant('sweet-box')))
    return [
      'Look for Christmas box',
      'Try the shaded side yard by the drive. Check the shrub’s location and see how far its winter scent travels.',
      action('Fragrance', 'Log scent', 'sweet-box', 'Full-shade side yard'),
    ];
  if (!row.bloom.count) {
    const upcoming = Array.from({ length: 11 }, (_, i) => (m + i) % 12).find(
      (i) => year[i].bloom.count,
    );
    const when =
      upcoming == null
        ? ''
        : ` The next likely bloom is ${names(year[upcoming].bloom)[0]} in ${monthName(upcoming + 1)}.`;
    return [
      'Check the quiet spots',
      (row.evergreen.count
        ? 'Look at the gaps between evergreens.'
        : 'Check the bed for foliage or flowers missing from the records.') + when,
      action('Site note', 'Record what you see'),
    ];
  }
  const crops = [...row.food.profiles].filter((p) => !row.food.groups.get('Herbs')?.includes(p));
  if (crops.length)
    return [
      'Check for ripe fruit',
      `${crops
        .slice(0, 3)
        .map((p) => p.name)
        .join(', ')} may be in season. Verify the plant and ripeness before picking.`,
      action('Harvest', 'Log a harvest', crops[0].id),
    ];
  if (specific && site?.check && S.area !== 'Backyard')
    return ['What to check here', site.fieldCue || site.check, action('Site note', 'Record a site check')];
  return [
    'Check what’s flowering',
    `Look for ${names(row.bloom).slice(0, 3).join(', ')}. Record flowering from one spot to see what overlaps.`,
    action('Flowering', 'Log a bloom'),
  ];
}

function monthActions(v, year) {
  const [title, detail, button] = fieldCheck(v, year);
  const pruning = monthlyPruning(D, S.focus, S.year, local.checks).filter(
    (r) => !r.done && (S.area === 'all' || r.sites.some((s) => s.area === S.area)),
  );
  const { pending } = careChecks(S.focus, S.year, S.area);
  const shot = S.area === 'all' ? null : areaPhoto(S.area);
  return `<div class="month-side">
    <section class="field-check">
      ${
        shot
          ? `<button class="walk-thumb" data-frame="${D.media.indexOf(shot)}">
        <img src="${esc(shot.path)}" alt="${esc(shot.title)}"><span>Garden walk · ${esc(shot.date)} ${icon('ArrowUpRight', 13)}</span></button>`
          : ''
      }
      <div><small class="kicker">Field check · ${months[S.focus - 1]}</small>
        <h2>${esc(title)}</h2><p>${esc(detail)}</p>${button}</div>
    </section>
    <section class="month-links">
      <h2>What can I do?</h2>
      ${pruning.length ? `<button data-guide="${pruning[0].profiles[0].p.id}">${icon('Scissors')}<span>${esc(pruning[0].name)} · pruning guide<small>${esc(pruning[0].w.remind || pruning[0].w.title)}</small></span>${icon('ChevronRight', 16)}</button>` : ''}
      ${pending.length ? `<button data-review="food" data-review-area="${esc(S.area)}" data-period="${S.focus}">${icon('Droplets')}Review feeding · ${pending.length}${icon('ChevronRight', 16)}</button>` : ''}
      <button data-page="Dashboard">${icon('ListChecks')}Garden checklist ${icon('ChevronRight', 16)}</button>
      <button data-tab="seasons">${icon('ChartColumnIncreasing')}Compare the year ${icon('ChevronRight', 16)}</button>
      <button data-tab="plan">${icon('Shovel')}Try a planting plan ${icon('ChevronRight', 16)}</button>
    </section>
  </div>`;
}
export function snapshot(v) {
  const year = calendarMetrics(v, S.area);
  return `<div class="month-layout snapshot-layout">
    <section class="measures">
      <div class="list-heading"><h2>What’s here</h2><small>${v.plants.length} plant types</small></div>
      <p>${esc(areaName(S.area))} · Estimated for ${monthName(S.focus)}</p>
      ${[...primary, 'texture', 'forage', 'evergreen'].map((k) => metricDetail(k, v, year)).join('')}
      <small>Counts show plant types, distinct flower colors, height layers or textures. A dash means there’s no matching estimate.</small>
    </section>
    ${monthActions(v, year)}
  </div>`;
}

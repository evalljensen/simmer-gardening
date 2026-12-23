import { byId, months, monthName, range, purchased, research, inventory } from './garden.js';
import { lawnPalette, bulbHeights } from './flowers.js';

export const D = {};
export const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" aria-hidden="true" class="icon"><use href="icons.svg#${name}"/></svg>`;
export const labels = { all: 'Whole garden', unassigned: 'Unassigned' };
export const areaName = (key) => labels[key] || key;
export const section = (a) => D.garden.sections.find((s) => s.name === a);
export const plant = (id) => byId(D, id);
export const options = (entries, current) =>
  entries
    .map(
      ([v, label]) =>
        `<option value="${esc(v)}" ${String(v) === String(current) ? 'selected' : ''}>${esc(label)}</option>`,
    )
    .join('');
export const areas = (a, loose = false) =>
  options(
    [
      ['all', labels.all],
      ...(loose ? [['unassigned', labels.unassigned]] : []),
      ...D.garden.sections.map((s) => [s.name, s.name]),
    ],
    a,
  );
export const monthOptions = (m) =>
  options([[0, 'All year'], ...months.map((_, i) => [i + 1, monthName(i + 1)])], m);
export const monthSwitch = (center = `<button id="current-month" data-today aria-label="Return to this month" title="This month">${icon('CalendarDays', 18)}</button>`) =>
    `<div class="month-switch">
      <button id="previous-month" data-offset="-1" aria-label="Previous month">${icon('ChevronLeft', 20)}</button>
      ${center}
      <button id="next-month" data-offset="1" aria-label="Next month">${icon('ChevronRight', 20)}</button>
    </div>`;
export const sectionHeader = (title, key, choices) =>
  `<div class="section-head"><h1>${title}</h1>
    <select id="${key}" aria-label="${title} view">${options(choices, state[key])}</select></div>`;
export const tabs = (key, items, current) =>
  `<div class="tabs">${items.map(([id, label]) => `<button data-${key}="${id}" aria-pressed="${id === current}">${label}</button>`).join('')}</div>`;
export const link = (p, label) =>
  `<button class="text" data-plant="${esc(p.id)}">${esc(label || p.name)}</button>`;
export const external = (url, label) =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('ArrowUpRight', 13)}</a>`;
export const heading = (title, sub = '') =>
  `<header><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</header>`;
export const rule = (title, action = '') => `<div class="rule"><h2>${title}</h2>${action}</div>`;
export const dimensions = (p, key) =>
  p['mature_' + key + '_range_cm'] ||
  D.design.estimates[p.id]?.[key === 'height' ? 0 : 1] ||
  (key === 'height' && bulbHeights[p.id]) ||
  (p[key + '_cm'] ? [p[key + '_cm'], p[key + '_cm']] : null);
export const inches = (n) =>
  n >= 60 ? +((n / 30.48) * 2).toFixed(0) / 2 + ' ft' : Math.round(n / 2.54) + '″';
export const size = (p, key = 'height') => {
  const r = dimensions(p, key);
  if (!r) return 'Unknown';
  const ft = r[0] >= 60;
  return (
    [
      ...new Set(r.map((n) => (ft ? +((n / 30.48) * 2).toFixed(0) / 2 : Math.round(n / 2.54)))),
    ].join('–') + (ft ? ' ft' : '″')
  );
};
export const buy = (id) =>
  D.monthly_plan.shopping.find((t) => t.plant_id === id)?.months || plant(id)?.buy;
export const stock = (id) => purchased(D).find((e) => e.plant_id === id);
export const safety = (id) =>
  research(id)
    ? 'Research only. Verify true Crocus identity and cat safety before purchase. Exclude toxic Colchicum. Never harvest unidentified flowers.'
    : {
        'japanese-anemones': 'Irritant sap. Keep away from children and pets.',
        hostas: 'Toxic to cats and dogs if eaten.',
        peonies: 'Toxic to pets if eaten.',
        garlic: 'Alliums are toxic to cats and dogs.',
        'edible-flowering-onions': 'Alliums are toxic to cats and dogs.',
        'saffron-crocus':
          'Choose labeled Crocus sativus only. Avoid toxic Colchicum. Keep corms away from children and pets.',
        azalea: 'Toxic if ingested. Keep children and pets away.',
        rhododendron: 'Toxic if ingested. Keep children and pets away.',
        pieris: 'Toxic if ingested. Keep children and pets away.',
        'narcissus-pueblo': 'Toxic if eaten, particularly the bulbs.',
      }[id] || plant(id)?.toxicity;
export const now = () => {
  const [month, day, year] = new Date()
    .toLocaleDateString('en-US', { timeZone: D.garden?.starter ? D.garden.timeZone || undefined : 'America/Los_Angeles' })
    .split('/')
    .map(Number);
  return { month, day, year };
};
const today = now();
export const state = {
  page: 'Dashboard',
  bookId: '',
  bookPage: 1,
  bookZoom: 1,
  walkMonth: today.month,
  walkYear: today.year,
  nurseryArea: 0,
  spot: '',
  area: 'all',
  flowerFilter: 'all',
  trees: 4,
  ideasView: 'album',
  albumChapter: 'Back patio',
  calendarMode: 'planted',
  mode: 'planted',
  tab: 'snapshot',
  focus: today.month,
  metric: 'bloom',
  month: today.month,
  year: today.year,
  calendar: 'flowering',
  calendarYear: 0,
  calendarMonth: 0,
  buyPane: 'guides',
  buyTiming: 'buy',
  buyZone: 'all',
  buySource: 'all',
  buyStatus: 'all',
  calendarArea: 'all',
  readingMonth: today.month,
  carePane: 'all',
  reviewArea: 'all',
  reviewMonth: today.month,
  reviewYear: today.year,
  careSearch: '',
  careSearchOpen: false,
  shop: 'buying',
  ideaMonth: today.month,
  search: '',
  scope: 'all',
  trait: 'all',
  facet: 'all',
  ideaSearch: '',
  kind: 'all',
};
export const local = { priorities: {}, reading: {}, trials: {}, checks: {}, methods: {}, notes: [], journalNotes: [] };
export const storageKey = 'simmer-gardens-v1';
export const view = (area = state.area, mode = state.mode) =>
  inventory(D, area, mode, local.trials);
export const flowerPaint = {
  pink: '#ee99b6',
  white: '#fffdf3',
  blue: '#6896dc',
  violet: '#8772bc',
  purple: '#8772bc',
  red: '#c8453e',
  orange: '#ed9455',
  yellow: '#f2cf56',
  green: '#92b577',
};
export const colorInfo = (p) =>
  lawnPalette[p.id] || [
    p.id === 'azalea' ? 'Neon pink' : p.flower_colors?.join(' / ') || 'Colour unknown',
    p.id === 'azalea' ? '#ea2876' : flowerPaint[p.flower_colors?.[0]] || '#c2c9c5',
  ];
export const picture = (id, alt = '', cls = '') =>
  D.credits[id]
    ? `<img src="images/${id}.jpg" alt="${esc(alt)}" class="${cls}" loading="lazy">`
    : `<span class="placeholder ${cls}">${icon('Flower2', 27)}</span>`;
export const source = (id) =>
  D.credits[id]
    ? `<button class="credit" data-credit="${id}">Reference photo ${icon('ArrowUpRight', 12)}</button>`
    : '';
export const est =
  'Windows are Seattle estimates. Actual flowering, harvest and mature size vary with cultivar and site.';
export const actionCheck = (key, title, note = '') =>
  `<label class="task"><input type="checkbox" data-check="${esc(key)}" ${local.checks[key] ? 'checked' : ''}><span><b>${esc(title)}</b>${note ? `<small>${esc(note)}</small>` : ''}</span></label>`;
export const calendarHead = (m = 0) =>
  `<div class="track head"><span></span>${months.map((x, i) => `<span class="${i + 1 === m ? 'this' : ''}">${x[0]}<i>${x.slice(1)}</i></span>`).join('')}</div>`;
export function track(label, ms, color = '#437765', m = 0, projected = false, mark = '') {
  const timing = range(ms);
  return `<div class="track ${projected ? 'projected' : ''}"><div>${label}${projected ? '<small>Planned</small>' : ''}<span class="sr">${timing}</span></div>${months.map((x, i) => `<span title="${x} · ${timing}" class="${i + 1 === m ? 'this' : ''}">${ms?.includes(i + 1) ? `<b style="--bar:${color}">${mark}</b>` : ''}</span>`).join('')}</div>`;
}

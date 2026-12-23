import { isCareNote, established, fullyMapped, months, monthName, range, byId, plantedHere } from './garden.js';
import {
  D,
  state as S,
  local,
  now,
  monthSwitch,
  areaName,
  esc,
  options,
  icon,
  calendarHead,
  track,
  external,
  link,
  plant,
} from './ui.js';
import { plantFrame, frameLink, plantPhoto } from './survey.js';

const kinds = { main: 'Main prune', light: 'Light trim', clean: 'Cleanup', check: 'Inspect first' };
const kindLabel = (k) => `<span class="trim-label trim-${k}">${kinds[k]}</span>`;

// Include local descriptions such as the roadside mix even when they are
// already counted in another garden-wide profile. Group only identical work.
function locations(d, id) {
  const records = established(d).filter((e) => e.plant_id === id);
  if (!records.length) return [];
  const list = Object.entries(d.design.areas).flatMap(([area, guide]) => {
    const here = records.filter((r) => plantedHere(r, area));
    if (!here.length && !guide.shared?.includes(id)) return [];
    return [
      { area, likely: here.length > 0 && here.every((r) => r.location_status === 'tentative') },
    ];
  });
  const total = records.find((r) => !r.location && r.quantity);
  const split = records.some(r => r.location && r.inventory_subset && r.quantity);
  if (!list.length || (total && split && !fullyMapped(total, records)))
    list.push({ area: 'unassigned', likely: false });
  return list;
}
export function careRows(
  d,
  { area = 'all', month = 0, kind = 'all', group = 'all', search = '' } = {},
) {
  const terms = search.toLowerCase().trim().split(/\s+/);
  return d.care.guides
    .flatMap((g) => {
      if (group !== 'all' && g.group !== group) return [];
      const profiles = g.plants.flatMap((id) => {
        const p = byId(d, id);
        const sites = locations(d, id).filter((s) => area === 'all' || s.area === area);
        const words = [
          p.name,
          p.botanical_name,
          ...sites.map((s) => areaName(s.area)),
          ...established(d)
            .filter((e) => e.plant_id === id)
            .flatMap((r) => [r.plant, r.details]),
        ]
          .join(' ')
          .toLowerCase();
        return sites.length &&
          terms.every(
            (t) =>
              words.includes(t) ||
              (t.length > 3 && t.endsWith('s') && words.includes(t.slice(0, -1))),
          )
          ? [{ p, sites }]
          : [];
      });
      if (!profiles.length) return [];
      const sites = [...new Map(profiles.flatMap((p) => p.sites.map((s) => [s.area, s]))).values()];
      return g.windows
        .filter((w) => (!month || w.months.includes(month)) && (kind === 'all' || kind === w.kind))
        .map((w) => ({
          profiles,
          sites,
          guide: g,
          w,
          name: profiles.length === 1 ? profiles[0].p.name : g.name,
        }));
    })
    .sort((a, b) => a.w.months[0] - b.w.months[0] || a.name.localeCompare(b.name));
}

const sitesText = (sites) =>
  sites.map((s) => (s.likely ? 'Likely · ' : '') + areaName(s.area)).join(' · ');
const careNotes = (ids) =>
  local.notes
    .filter((n) => isCareNote(n.kind) && ids.includes(n.plant))
    .sort((a, b) => b.date.localeCompare(a.date));
export const guideFor = (id) =>
  D.care.guides.find((g) => g.plants.includes(id)) || null;
function fieldTips() {
  return `<details class="trim-basics"><summary>Before you cut · Timing, tools & safety</summary><p>Use the months to plan a visit. Let frost, bud break, flowering and harvest decide the day. A two-month range gives you a choice of dates for one main prune. Check the last cut before taking more.</p>
 <p><b>Choose the cut.</b> For a shorter shoot, cut just above a healthy bud or side branch. To thin, take a whole branch back to its origin just outside the swollen collar. Leave the collar intact. Avoid flush cuts, long stubs and topping.</p>
 <p><b>Stop early.</b> Use sharp, clean tools and eye protection. Clean tools between plants and disinfect between suspect cuts. Pause for active nests, severe frost, drought stress or signs of disease. Leave large limbs, overhead cuts and steep banks to professionals. Keep away from power lines.</p></details>`;
}

function chart(rows) {
  const year = months.map((_, i) => rows.filter((r) => r.w.months.includes(i + 1)));
  const max = Math.max(1, ...year.map((rs) => rs.length));
  return `<div class="trim-chart">${year
    .map((rs, i) => {
      const pressed = S.reviewMonth === i + 1;
      return `<button data-care-month="${i + 1}" aria-pressed="${pressed}" aria-label="${monthName(i + 1)} · ${rs.length} tasks"><strong>${rs.length}</strong><span>${Object.keys(
        kinds,
      )
        .map(
          (k) =>
            `<i class="trim-${k}" style="height:${(100 * rs.filter((r) => r.w.kind === k).length) / max}%"></i>`,
        )
        .join('')}</span>${months[i]}</button>`;
    })
    .join('')}</div>`;
}

const guideButton = (id, title) =>
  `<button class="text" data-guide="${id}">${esc(title)} ${icon('ArrowUpRight', 14)}</button>`;
const careViews = [
  ['all', 'ListChecks', 'All'],
  ['prune', 'Scissors', 'Pruning'],
  ['food', 'Sprout', 'Fertilizer'],
  ['mulch', 'Shovel', 'Mulch'],
  ['season', 'CalendarDays', 'Seasonal'],
];

// Build each plant once. Month selection applies separately to each kind of care.
function carePlants(rows, pane, month) {
  const entries = new Map();
  for (const { guide, profiles, w } of rows) {
    for (const { p, sites } of profiles) {
      if (!entries.has(p.id)) {
        const food = D.care.feeding.find(f => f.id === guide.feed);
        const mulch = D.care.mulching.find(m => m.id === guide.mulch);
        entries.set(p.id, {
          p, sites, cuts: [],
          food: (pane === 'all' || pane === 'food') && (!month || food.month === month) && food,
          mulch: (pane === 'all' || pane === 'mulch') && (!month || mulch.months.includes(month)) && mulch,
        });
      }
      if ((pane === 'all' || pane === 'prune') && (!month || w.months.includes(month)))
        entries.get(p.id).cuts.push(w);
    }
  }
  return D.care.guides.flatMap(g => g.plants.map(id => entries.get(id)))
    .filter(e => e && (e.cuts.length || e.food || e.mulch));
}

function cutTask(p, cuts) {
  const recent = careNotes([p.id]).find(n => n.kind === 'Pruning' &&
    (S.reviewArea === 'all' || n.area === S.reviewArea || n.area === 'all'));
  return {
    key: 'cut-' + p.id, label: 'Pruning', symbol: 'Scissors',
    preview: cuts.map(w => esc(w.title)).join(' · '),
    schedule: cuts.map(w =>
      `<span><b>${range(w.months)}</b> · ${esc(w.title)}</span>`).join(''),
    instructions: cuts.map(w => `<p>${kindLabel(w.kind)} · ${range(w.months)}</p>
      <p>${esc(w.when)} ${esc(w.how)}</p><p><b>Limit</b> · ${esc(w.limit)}</p>`).join('') +
      (recent ? `<small>Last cut · ${esc(recent.date)} · ${esc(recent.specimen || areaName(recent.area))} · ${esc(recent.note)}</small>` : ''),
  };
}

function soilTask(p, item, feed) {
  const material = D.care.materials[item.materialId];
  const shop = D.care.shops[material.shop];
  const year = S.reviewYear || S.year;
  const reviewed = feed && reviewDone(year, p.id);
  const cue = feed ? (shop ? material.name : item.summary) : item.material;
  const date = feed && item.remind ? monthName(item.month) + ' if needed' : feed ? feedWindow(item) : mulchWindow(item);
  const status = reviewed ? `<small>Reviewed for ${year}</small>` : '';
  return {
    key: (feed ? 'food-' : 'mulch-') + p.id, label: feed ? 'Fertilizer' : 'Mulch',
    symbol: feed ? 'Sprout' : 'Shovel',
    preview: (feed && shop ? 'If needed · ' : '') + esc(cue) + status,
    schedule: `<b>${date}</b> · ${esc(cue)}
      ${shop ? `<span class="care-store">${external(shop.url, (feed ? 'Ask ' : '') + shop.name)}</span>` : ''}
      ${!feed && !shop && item.months.length ? `<small>${esc(material.name)}</small>` : ''}${status}`,
    timing: date,
    instructions: `${soilAdvice(item, feed)}${careActions(p.id, S.reviewArea, feed)}`,
  };
}

function carePlant({ p, sites }, task) {
  const place = (sites[0].likely ? 'likely ' : '') + areaName(sites[0].area) + (sites.length > 1 ? ` +${sites.length - 1}` : '');
  const timing = task.timing && S.reviewMonth ? `<p><b>${task.label} · ${task.timing}</b></p>` : '';
  return `<details class="care-plant" data-care-plant="${p.id}" data-keep="${task.key}">
    <summary class="care-name">
      ${plantPhoto(p)}
      <span><span><strong>${esc(p.name)}</strong> <small>(${esc(place)})</small></span>
        <span class="care-preview">${S.carePane === 'all' ? '' : icon(task.symbol, 15)}<span>${S.reviewMonth ? task.preview : task.schedule}</span></span>
      </span>
      ${icon('ChevronRight', 17)}
    </summary>
    <div class="care-body">
      ${sites.length > 1 ? `<p class="care-sites">${esc(sitesText(sites))}</p>` : ''}
      <div class="care-instructions">${timing}${task.instructions}</div>
      ${guideButton(p.id, 'Full care guide & reminders')}
    </div>
  </details>`;
}

// A plant can appear under different headings, once per type of work.
function careSection(key, title, symbol, rows, names) {
  if (!names.length) return '';
  const searching = !!S.careSearch.trim();
  const preview = names.slice(0, 3).join(', ') + (names.length > 3 ? '…' : '');
  const scope = searching ? 'search' : S.reviewArea;
  return `<details class="care-section" data-keep="section-${key}-${S.reviewYear}-${S.reviewMonth}-${esc(scope)}"${searching ? ' open' : ''}>
    <summary><h2>${icon(symbol, 17)}${title}<span>${names.length}</span>${icon('ChevronRight', 16)}</h2>
      ${S.reviewMonth ? `<small>${esc(preview)}</small>` : ''}</summary>
    ${rows}
  </details>`;
}

function plantList(plants, pane) {
  const sections = [
    ['prune', 'Pruning', 'Scissors', e => e.cuts.length && cutTask(e.p, e.cuts)],
    ['food', 'Fertilize', 'Sprout', e => e.food && soilTask(e.p, e.food, true)],
    ['mulch', 'Mulch', 'Shovel', e => e.mulch && soilTask(e.p, e.mulch, false)],
  ];
  return sections.map(([key, title, symbol, taskFor]) => {
    if (pane !== 'all' && pane !== key) return '';
    const names = [], rows = [];
    for (const entry of plants) {
      const task = taskFor(entry);
      if (!task) continue;
      names.push(entry.p.name);
      rows.push(carePlant(entry, task));
    }
    if (pane !== 'all') return `<div class="care-list">${rows.join('')}</div>`;
    return careSection(key, title, symbol, rows.join(''), names);
  }).join('');
}

export function stepCareMonth(month, year, offset) {
  // From All year, enter the selected year at its nearest end.
  if (!month) return { month: offset < 0 ? 12 : 1, year };
  const date = new Date(year, month - 1 + offset, 1);
  return { month: date.getMonth() + 1, year: date.getFullYear() };
}

function careMonthPicker(month) {
  const today = now();
  const current = month === today.month && S.reviewYear === today.year;
  const choices = [['now', 'This month'], [0, 'All year'], ...months.map((_, i) => [i + 1, monthName(i + 1)])];
  const period = month ? monthName(month) : 'All year';
  return monthSwitch(`<label class="care-period">
    <span aria-hidden="true" data-short="${month ? months[month - 1] : period}">${period}</span>
    <span aria-hidden="true">${S.reviewYear}</span>${icon('ChevronRight', 14)}
    <select aria-label="Care month, ${period} ${S.reviewYear}" id="reviewMonth">${options(choices, current ? 'now' : month)}</select>
  </label>`);
}

function seasonalSection(month) {
  const tasks = D.care.seasonal.filter(t => !month || t.months.includes(month));
  const rows = tasks.map(t => `<details class="care-season" data-keep="season-${month}-${esc(t.title)}">
    <summary><span>${!month ? `<small>${range(t.months)}</small>` : ''}${esc(t.title)}</span>${icon('ChevronRight', 16)}</summary>
    <p>${esc(t.action)}</p>
  </details>`).join('');
  return careSection('season', 'Seasonal care', 'CalendarDays', rows, tasks.map(t => t.title));
}

function emptyCare(rows, pane, month) {
  if (!rows.length) return `<div class="empty"><h3>No matching plants</h3>
    <button class="text" data-clear-care>Clear search and area</button></div>`;
  const topic = { all: 'care', food: 'fertilizer checks', mulch: 'mulch checks', prune: 'pruning' }[pane];
  const next = months.map((_, i) => (month + i) % 12 + 1).find(m => carePlants(rows, pane, m).length);
  const year = S.reviewYear + (next < month ? 1 : 0);
  return `<div class="empty care-empty"><h3>No ${topic} scheduled for ${monthName(month)}</h3>
    ${next ? `<button class="text" data-next-care="${next}" data-year="${year}">Next · ${monthName(next)} ${icon('ArrowRight', 15)}</button>` : ''}
    <button class="text" data-clear-care="year">Show all year</button></div>`;
}

export function gardenCare() {
  const { carePane: pane, reviewMonth: month, reviewArea: area, careSearch: query } = S;
  const byPlant = pane !== 'season';
  const rows = byPlant ? careRows(D, { area, search: query }) : [];
  const plants = byPlant ? carePlants(rows, pane, month) : [];
  const count = plants.length ? `${plants.length} ${plants.length === 1 ? 'plant' : 'plants'}` : '';
  const searching = S.careSearchOpen || !!query;
  const header = `<section class="pruning">
    <div class="care-heading">
      <div><h1>Garden care</h1><span role="status" aria-atomic="true">${count}</span></div>
      ${careMonthPicker(month)}
    </div>
    <div class="care-toolbar">
      <div class="care-views" role="group" aria-label="Garden care view">
        ${careViews.map(([key, symbol, name]) =>
          `<button data-care-view="${key}" aria-pressed="${pane === key}">${icon(symbol, 20)}${name}</button>`).join('')}
      </div>
      ${byPlant ? `<button id="care-find" aria-controls="careSearch" aria-expanded="${searching}" aria-label="${searching ? 'Clear and close search' : 'Find a plant'}">${icon(searching ? 'X' : 'Search', 19)}</button>
      <label class="care-search">${icon('Search', 17)}<input type="search" id="careSearch" aria-label="Find a plant" placeholder="Find a plant" value="${esc(query)}"></label>` : ''}
    </div>`;
  if (pane === 'season') return header + seasonal(month) + '</section>';
  const includeSeason = pane === 'all' && !query.trim() && area === 'all';
  return `${header}
    ${area !== 'all' ? `<button class="care-context" data-clear-area aria-label="Clear area · ${esc(areaName(area))}">${esc(areaName(area))} ${icon('X',14)}</button>` : ''}
    ${pane === 'prune' ? `<details class="care-calendar" data-keep="prune-chart">
      <summary>Pruning calendar</summary>${chart(rows)}
      <div class="trim-legend">${Object.keys(kinds).map(kindLabel).join('')}</div>
      <p>Pick a month to see the work in season. Make a main cut once within its window, only if needed.</p>
      ${fieldTips()}</details>` : ''}
    ${pane === 'food' ? feedingHelp() : ''}
    ${pane === 'mulch' ? '<p class="care-tip">Depths include existing mulch. Top up only where it’s thin.</p>' : ''}
    ${plants.length ? plantList(plants, pane) : emptyCare(rows, pane, month)}
    ${includeSeason ? seasonalSection(month) : ''}
  </section>`;
}

// One completion covers a full seasonal window, including both months of a rose prune.
const reminderKey = (g, w) => 'care-remind-' + g.plants[0] + '-' + w.kind;
const enabled = (g, w, checks) => checks[reminderKey(g, w)] ?? !!w.remind;
const completeKey = (g, w, year) => 'care-done-' + year + '-' + g.plants[0] + '-' + w.kind;

export function monthlyPruning(d, month, year, checks) {
  const priority = ['english-shrub-roses', 'rhododendron', 'camellia', 'hydrangea', 'azalea'];
  const rank = (r) => {
    const n = priority.indexOf(r.guide.plants[0]);
    return n < 0 ? priority.length : n;
  };
  return careRows(d, { month })
    .filter(({ guide, w }) => enabled(guide, w, checks))
    .map((r) => {
      const key = completeKey(r.guide, r.w, year);
      return { ...r, key, done: !!checks[key] };
    })
    .sort((a, b) => rank(a) - rank(b));
}
export function pruningCalendar(month, area) {
  const rows = careRows(D, { area, month });
  return `<div class="bar"><h2>Pruning · ${month ? monthName(month) : 'All year'}</h2><button class="outline" data-pruning="${esc(area)}" data-period="${month}">Full schedule ${icon('ArrowRight', 15)}</button></div>
 <p>Each band is one seasonal window. Check the plant before cutting. Select a name for instructions and reminder settings.</p>
 <div class="trim-legend">${Object.keys(kinds).map(kindLabel).join('')}</div>
 ${
   rows.length
     ? calendarHead(month) +
       rows
         .map(({ name, w, profiles }) => {
           const p = profiles[0].p;
           const label =
             profiles.length > 1
               ? `<details><summary>${esc(name)}</summary>${profiles.map(({ p }) => guideButton(p.id, p.name)).join('<br>')}</details>`
               : guideButton(p.id, p.name);
           return `<div class="trim-calendar trim-${w.kind}">${track(label, w.months, 'var(--work)', month)}<small>${kinds[w.kind]} · ${range(w.months)} · ${esc(w.title)}</small></div>`;
         })
         .join('')
     : '<p class="empty">No pruning window here for this selection.</p>'
 }`;
}
// Show the cut relative to the buds, with the retained stem below the dashed line.
function cutDiagram(rose) {
  const bud = `<path d="M99 103Q74 92 78 74Q98 77 99 103" fill="#527a47"/>`;
  return `<svg class="trim-sketch" viewBox="0 0 340 143" role="img" aria-label="${rose ? 'Make a sloping cut about a quarter inch above an outward bud with the high side nearest the bud.' : 'Remove a spent head just above the first strong pair of buds. Keep the live stem below.'}">
 <path d="M100 143V12" stroke="#856441" stroke-width="9"/>
 ${
   rose
     ? ''
     : `<g fill="#bf9c88">${[
         [-24, 7],
         [24, 7],
         [-12, -3],
         [10, -4],
         [0, 11],
       ]
         .map(([x, y]) => `<circle cx="${100 + x}" cy="${24 + y}" r="13"/>`)
         .join('')}</g>${bud}`
 }
 <g transform="translate(200 0) scale(-1 1)">${bud}</g>
 <path d="${rose ? 'M73 79L126 48' : 'M74 61H125'}" stroke="#bf553d" stroke-dasharray="5 3" stroke-width="3"/>
 <path d="M132 57H163M132 95H163" stroke="#8c9789"/>
 <g font-size="13" fill="#294839"><text x="172" y="61" fill="#9e3c25">${rose ? 'Cut ¼ in above bud' : 'Cut above the pair'}</text><text x="172" y="99">${rose ? 'Outward-facing bud' : 'Keep both live buds'}</text></g></svg>`;
}
function hydrangeas() {
  return `<section class="hydrangea-types"><h3>Which stems make the flowers?</h3>
 <p>Old wood means stems that lived through winter. New wood means shoots grown this spring. Color and head shape alone can mislead. Use a plant label or confirmed identification before changing your cut.</p>
 <details open><summary>Type unknown · your backyard</summary><p>Leave the framework over winter. When buds wake up, use this cut only for the dry heads. Skip even that if you cannot see a healthy pair yet.</p>${cutDiagram(false)}</details>
 <details><summary>Bigleaf, mountain or oakleaf · old wood</summary><p>Preserve last year’s stems. Check for <i>H. macrophylla</i>, <i>H. serrata</i> or <i>H. quercifolia</i> on the label. For a crowded, established shrub, take one of the oldest stems at the base just after flowering. Finish before new buds set. Keep the remaining stems long. For reblooming bigleaf types, this also saves the early flush.</p></details>
 <details><summary>Panicle or smooth · new wood</summary><p>Look for <i>H. paniculata</i> or <i>H. arborescens</i>. Once confirmed, thin weak or crossing growth in late winter or early spring before shoots lengthen. On an established shrub, shorten last year’s long shoots by about a third above strong buds. Leave a sturdy framework to hold the flowers. A ground-level cut is unnecessary.</p></details>
 <details><summary>Climbing hydrangea</summary><p>After flowering, shorten only shoots overhanging the path or windows. Keep attached main stems and the upper flowering wood. Spread major reductions over several years.</p></details></section>`;
}
export function careGuide(id) {
  const g = guideFor(id);
  if (!g) return '';
  const p = plant(id),
    photo = plantFrame(id),
    records = careNotes([id]);
  const sites = locations(D, id);
  const current = sites.length > 0;
  const area = S.page === 'Calendar' ? S.calendarArea : S.page === 'Care' ? S.reviewArea : 'all';
  const chosen =
    sites.find((s) => s.area === area)?.area || (sites.length === 1 ? sites[0].area : 'all');
  return `<div class="care-guide" data-care-id="${esc(id)}">
 <small class="eyebrow">Garden care</small><h1>${esc(p.name)}</h1><p>${current ? esc(sitesText(sites)) : 'Reference only · Presence unconfirmed'}</p>
 <div class="trim-note">${esc(g.note)}</div>
 <div class="trim-actions">${current ? `<button class="primary" data-observe="Pruning" data-for-plant="${id}" data-note-area="${chosen === 'unassigned' ? 'all' : esc(chosen)}">${icon('NotebookPen', 15)} Log pruning</button>` : ''}${link(p, 'Plant profile')}</div>
 ${plantSoilCare(g, id, current ? chosen : null)}
 ${records.length ? `<section class="trim-previous"><b>Previous care</b>${records.map((n) => `<p>${esc(n.date)} · ${esc(n.kind)} · ${esc(areaName(n.area))}${n.specimen ? ' · ' + esc(n.specimen) : ''}<br>${esc(n.note)}</p>`).join('')}</section>` : ''}
 ${id === 'hydrangea' ? hydrangeas() : ''}
 ${g.windows
   .map(
     (
       w,
     ) => `<section class="cut-plan"><div>${kindLabel(w.kind)} · ${range(w.months)}</div><h3>${esc(w.title)}</h3>
 <p>${esc(w.when)}</p><p class="trim-limit"><b>How much</b> · ${esc(w.limit)}</p><p>${esc(w.how)}</p>
 ${id === 'english-shrub-roses' && w.kind === 'main' ? cutDiagram(true) : ''}
 ${current ? `<label class="choice trim-opt"><input type="checkbox" data-check="${reminderKey(g, w)}" ${enabled(g, w, local.checks) ? 'checked' : ''}> Remind me in This month · ${range(w.months)}</label>` : ''}</section>`,
   )
   .join('')}
 <section class="cut-plan"><h3>Ongoing care</h3><p>${esc(g.care)}</p></section>
 ${photo ? frameLink(photo) : ''}
 ${fieldTips()}${
   g.sources.length
     ? `<div class="trim-sources"><b>Further reading</b>${g.sources
         .map((k) => {
           const s = D.care.sources[k];
           return external(s.url, s.label);
         })
         .join('')}</div>`
     : ''
 }
 </div>`;
}
// Reference-only care does not create jobs for plants outside the inventory.
const referenceCuts = {
  peonies: 'After flowering, clip spent heads above a strong leaf. After fall dieback, cut herbaceous stems near the soil and discard diseased leaves. Keep woody tree peony stems.',
  'tree-peonies': 'Keep the woody framework. When buds swell in spring, remove confirmed dead tips to a live bud. Clip spent flowers above leaves after bloom.',
  'autumn-flowering-crocuses': 'Confirm the species first. Flag the patch and keep all green leaves until they die naturally, even if leaves and flowers appear in different seasons. Never harvest unknown corms.',
  'saffron-crocus': 'Protect the leaves through winter and spring. Let them die back completely before clearing or mowing. Only verified Crocus sativus produces edible saffron stigmas. Toxic Colchicum looks similar.',
  artichokes: 'Cut tight buds before they open, taking a short stem. After the last side buds, cut spent stalks at the base. Leave healthy basal growth.',
  'edible-flowering-onions': 'After bloom, clip spent stems to limit seeding. Leave enough green foliage to feed the bulb. Confirm the edible species and keep alliums away from pets.',
  garlic: 'For hardneck garlic, snip the scape after it curls. Keep the leaves. When several lower leaves brown and upper leaves are green, lift one test bulb to check the wrappers.',
  thyme: 'After bloom shear lightly above green leaves. Leave green shoots on every stem and avoid cutting into bare old wood.',
  sage: 'After frost risk and once buds break in spring, shorten leggy shoots to a leafy pair. Leave green growth below every cut.',
  peas: 'Train vines up supports as they grow. Pick regularly. Cut finished healthy vines at soil level after harvest.',
  'climbing-beans': 'Guide vines onto supports. Pinch the growing tip only when it outgrows the support. Cut exhausted vines at soil level after harvest.',
  cucumbers: 'Tie in climbing stems as they grow. Remove diseased leaves with clean tools on a dry day. Leave healthy foliage to shade the fruit.',
  tomatoes: 'Identify the habit first. Leave bush types intact. For a trained indeterminate vine, pinch out small unwanted side shoots while retaining leaf cover. Clear leaves touching soil.',
  basil: 'Once established, pinch the tip above a pair of leaves to branch. Remove flower spikes as they form for a longer leaf harvest. Leave most of the plant each time.',
  'hardy-fuchsias': 'Leave stems through winter. In spring, wait for new shoots before trimming dead tips to live growth. Only remove fully dead stems at the base.',
  'japanese-anemones': 'Cut spent flower stems near the base in fall or late winter before new leaves emerge. Wear gloves to avoid irritating sap.',
  'silver-foliage-plants': 'Identify the species before cutting. Woody shrubs, grasses and soft perennials need different treatment. Leave live stems and crowns intact.',
  asparagus: 'After the spring harvest, leave all green fern growth to replenish the crown. Cut yellowed, dead fronds near the soil in late fall or winter.',
  dahlias: 'After bloom follow spent flowers down to a leaf pair and snip above it. Cut back blackened stems after frost. Keep tubers protected from winter wet and freezing.',
  'english-daisy': 'Deadhead spent flowers if you want fewer seedlings. Mow around flowering patches and any green bulb leaves mixed through the lawn.',
  'daphne-odora': 'Keep pruning to a minimum. Just after bloom, trim a stray shoot above a leaf if essential. Avoid old wood. Wear gloves and keep toxic cuttings away from children and pets.',
  geranium: 'For hardy cranesbills, remove tired flower stems after the first flush. Trim sprawling growth to fresh basal leaves. Water during regrowth.',
  brunnera: 'After the spring flowers fade, remove spent stalks to limit seedlings. Leave healthy foliage. Clear dead leaves before new growth starts.',
  salvia: 'Identify the species. For herbaceous salvias, snip spent spikes to the next leafy pair after bloom. Leave woody types intact until spring regrowth shows.',
  viola: 'Pinch spent flower stems at their base as blooms fade. Shorten leggy stems above leafy growth and water during recovery.',
  'trailing-fuchsia': 'Pinch soft tips in spring for branching. Remove faded flowers during summer. Confirm hardiness before winter and shelter tender plants before frost.',
  bergenia: 'Trim winter-damaged leaves at their base before spring flowers. Cut spent stalks after bloom. Keep the evergreen center and surface rhizomes intact.',
  'moss-phlox': 'Once the spring display ends, lightly trim flowering tips above green growth. Avoid cutting into bare woody stems.',
};
const springBulb = /^(crocus-|narcissus-|ipheion-|muscari-|striped-squill|white-camassia)/;
export function careLink(id) {
  const guide = guideFor(id);
  const bulb = springBulb.test(id);
  const info = bulb
    ? 'Mow around each patch while any leaves are green. Leaves use sunlight to refill the bulb or corm for next year’s flowers. Never tie or cut them green. Mow over a patch only once its leaves have yellowed and collapsed naturally, often six weeks or more after bloom.'
    : guide?.note || referenceCuts[id];
  if (!info) return '';
  const title = bulb ? 'When can I mow?' : id === 'hydrangea' ? 'Should I cut it back?' : 'When and how to cut';
  const first = guide?.windows[0];
  return `<section class="profile-steps">
    <h3>${title}</h3><p>${esc(info)}</p>
    ${guide ? `<p><b>${range(first.months)} · ${esc(first.title)}</b></p>
      <p>${esc(first.when)} ${esc(first.how)}</p><p><b>Limit</b> · ${esc(first.limit)}</p>
      ${guide.windows.slice(1).map(w => `<details><summary>${range(w.months)} · ${esc(w.title)}</summary>
        <p>${esc(w.when)} ${esc(w.how)}</p><p><b>Limit</b> · ${esc(w.limit)}</p></details>`).join('')}
      ${soilDates(guide)}
      <button class="profile-care" data-guide="${id}">${icon('Sprout', 19)}
        <span>${id === 'hydrangea' ? 'See cuts by hydrangea type' : locations(D, id).length ? 'Full care guide & reminders' : 'Care guide'}</span>${icon('ChevronRight', 16)}</button>` : ''}
  </section>`;
}

export function careChecks(month, year, area = 'all') {
  const ids = feedingRows(D, area, month)
    .filter((f) => f.remind)
    .flatMap((f) => f.plants);
  const pending = ids.filter((id) => !reviewDone(year, id));
  const seasonal = D.care.seasonal.filter((t) => t.months.includes(month));
  return { pending, seasonal };
}

export function careSummary(month, year, area = 'all') {
  const { pending, seasonal } = careChecks(month, year, area);
  if (!pending.length && !seasonal.length) return '';
  return `<div class="trim-general">${pending.length ? `<button class="text" data-review="food" data-review-area="${esc(area)}" data-period="${month}">${icon('Sprout', 16)} Annual feeding check · ${pending.length} left ${icon('ArrowRight', 14)}</button>` : ''}
 ${seasonal.map((t) => `<div><input type="checkbox" aria-label="${esc(t.title)}" data-check="season-${year}-${month}-${esc(t.title)}" ${local.checks['season-' + year + '-' + month + '-' + t.title] ? 'checked' : ''}><button class="text" data-review="season" data-period="${month}">${esc(t.title)} ${icon('ArrowRight', 14)}</button></div>`).join('')}</div>`;
}
function seasonal(month) {
  const tasks = D.care.seasonal.filter((t) => !month || t.months.includes(month));
  return (
    '<p>Use these Seattle windows to plan a check. Let the forecast and actual soil moisture guide the work.</p>' +
    tasks
      .map(
        (t) =>
          `<div class="cut-plan"><small class="eyebrow">${range(t.months)}</small><h3>${esc(t.title)}</h3><p>${esc(t.action)}</p></div>`,
      )
      .join('')
  );
}
export function generalCalendar(month, area, year = S.year) {
  const guide = (type, label, period) =>
    `<button class="text" data-review="${type}" data-period="${period}" data-review-area="${esc(area)}">${label} ${icon('ArrowRight', 14)}</button>`;
  const feeding = feedingRows(D, area, month);
  const checks = feeding.filter(f => f.remind);
  const mulch = mulchRows(D, area, month).filter(m => m.months.length);
  const windows = new Map();
  for (const m of mulch) {
    const dates = range(m.months);
    if (!windows.has(dates)) windows.set(dates, []);
    windows.get(dates).push(m.title);
  }
  return `<div class="trim-preview">
    ${month ? `<h3>${monthName(month)} · ${year}</h3>${careSummary(month, year, area)}` :
      checks.length ? `<h3>Annual feeding checks</h3>${checks.map(f => `<p>${months[f.month - 1]} · ${esc(f.title)}</p>`).join('')}` : ''}
    ${guide('food', 'Fertilizer guide', month)}
    ${windows.size ? `<h3>Mulch · check depth first</h3>${[...windows].map(([dates,titles]) =>
      `<p><b>${dates}</b> · ${esc(titles.join(' · '))}</p>`).join('')}` : ''}
    ${guide('mulch', 'Mulch by plant', month)}
    ${month ? '' : `<h3>Garden-wide care</h3>${D.care.seasonal.map(t => `<p>${range(t.months)} · ${esc(t.title)}</p>`).join('')}`}
    ${guide('season', 'Seasonal tasks', month)}</div>`;
}

// A plant can have several pruning windows but just one guide for each soil treatment.
function soilRows(d, type, area, month, search) {
  const profiles = new Map();
  for (const { guide, profiles: matches } of careRows(d, { area, search })) {
    for (const { p } of matches) profiles.set(p.id, guide[type]);
  }
  const feed = type === 'feed';
  const records = feed ? d.care.feeding : d.care.mulching;
  return records.flatMap(item => {
    const dates = feed ? [item.month] : item.months;
    if (month && !dates.includes(month)) return [];
    const plants = [...profiles].filter(([, group]) => group === item.id).map(([id]) => id);
    if (!plants.length) return [];
    const all = d.care.guides.filter(g => g[type] === item.id).flatMap(g => g.plants);
    const title = plants.length === all.length && plants.length > 1
      ? item.title : plants.map(id => byId(d, id).name).join(', ');
    return [{ ...item, plants, title }];
  }).sort((a, b) => (feed ? a.month - b.month : (a.months[0] || 13) - (b.months[0] || 13)));
}
export function feedingRows(d, area = 'all', month = 0, search = '') {
  return soilRows(d, 'feed', area, month, search);
}
export function mulchRows(d, area = 'all', month = 0, search = '') {
  return soilRows(d, 'mulch', area, month, search);
}
const feedKey = (year, id) => 'care-reviewed-' + year + '-' + id;
const reviewDone = (year, id) => !!local.checks[feedKey(year, id)];
const mulchWindow = m => m.months.length ? range(m.months) : 'Leave clear';
const feedWindow = f => monthName(f.month) + (f.remind ? ' check' : ' · Usually skip');
function soilDates(g) {
  const f = D.care.feeding.find(f => f.id === g.feed);
  const m = D.care.mulching.find(m => m.id === g.mulch);
  return `<p class="soil-dates"><b>Fertilizer</b> · ${feedWindow(f)}<br><b>Mulch</b> · ${mulchWindow(m)}</p>`;
}
function soilAdvice(item, feed) {
  const material = D.care.materials[item.materialId];
  const shop = D.care.shops[material.shop];
  const source = D.care.sources[item.source];
  const product = material.url ? external(material.url, material.name) : esc(material.name);
  return `<p><b>What to use</b> · ${esc(feed ? item.food : item.material)}${!feed && item.months.length ? ' Count existing mulch toward this depth.' : ''}</p>
    <div class="supply-note">${shop ? `<b>${feed ? 'If needed' : 'Where to get it'}</b> · ${product} · ${external(shop.url,shop.name)}<small>${esc(shop.note)}${feed ? ' Match nutrients to your soil test and follow the label.' : ''}</small>` : product}</div>
    <p><b>When</b> · ${esc(item.when)}</p>
    <p><b>When to skip</b> · ${esc(item.skip)}</p>${external(source.url, source.label)}`;
}
function careActions(id, area, feed) {
  const year = S.page === 'Care' ? S.reviewYear || S.year : S.year;
  const kind = feed ? 'Feeding' : 'Mulching';
  const last = careNotes([id]).find(n => n.kind === kind && (area === 'all' || n.area === area));
  const name = esc(plant(id).name);
  return `<div class="food-actions">
    ${feed ? `<label class="choice"><input type="checkbox" data-check="${feedKey(year, id)}" ${reviewDone(year, id) ? 'checked' : ''}>${name} · reviewed for ${year}</label>` : `<span>${name}</span>`}
    <button class="text" data-observe="${kind}" data-for-plant="${id}" data-note-area="${area === 'unassigned' ? 'all' : esc(area)}">Log ${kind.toLowerCase()} ${icon('NotebookPen', 14)}</button>
  </div>${last ? `<small class="food-last">Last entry · ${esc(last.date)} · ${esc(last.specimen || areaName(last.area))} · ${esc(last.note)}</small>` : ''}`;
}
function plantSoilCare(g, id, area) {
  const food = D.care.feeding.find(f => f.id === g.feed);
  const mulch = D.care.mulching.find(m => m.id === g.mulch);
  return `<div class="plant-soil">
    <details><summary>${icon('Sprout',16)} Fertilizer · ${feedWindow(food)}</summary>
      ${soilAdvice(food, true)}
      ${area ? `<small>Check after reviewing all plants in this profile, even if you skipped feeding.</small>${careActions(id, area, true)}` : ''}
    </details>
    <details><summary>${icon('Shovel',16)} Mulch · ${mulchWindow(mulch)}</summary>
      ${soilAdvice(mulch, false)}
      ${area ? careActions(id, area, false) : ''}
    </details>
  </div>`;
}

function feedingHelp() {
  const year = S.reviewYear || S.year;
  const years = [...new Set([now().year - 1, now().year, now().year + 1, year])].sort();
  return `<details class="care-calendar" data-keep="feeding-help"><summary>Annual check · ${year} · Fertilize only if needed</summary>
    <p>Check last season’s growth, soil tests and what you already added, including compost. Use the label rate on moist soil. Avoid stressed plants and heavy rain.</p>
    <p>If the label calls for split doses, divide the seasonal amount as directed. Mark a plant reviewed after checking all its locations, even if you skip feeding.</p>
    <label>Review year <select id="reviewYear">${options(years.map(y => [y, y]), year)}</select></label>
  </details>`;
}

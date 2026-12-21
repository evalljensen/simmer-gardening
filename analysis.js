import { analytics } from './analytics.js';
import { balance, inventoryList } from './balance.js';
import { vision } from './vision.js';
import { repeatViews, cameraPlan } from './timeline.js';
import { frames, album, areaPhoto, plantFrame } from './survey.js';
import { months, monthName, range, trialOptions, located, comparison } from './garden.js';
import {
  D,
  areaName,
  areas,
  section,
  plant,
  esc,
  icon,
  link,
  rule,
  picture,
  tabs,
  dimensions,
  size,
  state as S,
  local,
  view,
  stock,
  buy,
  safety,
  colorInfo,
  flowerPaint,
  est,
  calendarHead,
  track,
  actionCheck,
  options,
} from './ui.js';
import { lawnPalette, lawnFlowerIcon } from './flowers.js';
import { elevation } from './elevation.js';
const guide = () => D.design.areas[S.area];

const goal = () =>
  !guide()?.focus && !['all', 'Vegetable garden', 'Flowering lawn'].includes(S.area);
const windowOf = (rows) => rows.flatMap((r, i) => (r.length ? [i + 1] : []));
const gapMonths = (rows) => rows.flatMap((r, i) => (r.length ? [] : [i + 1]));
export const cover = (a) => {
  const key = D.design.areas[a]?.image;
  return D.credits[key]
    ? key
    : {
        all: 'garden',
        'Backyard foundation beds': 'rhododendron',
        'Vegetable garden': 'veg',
        Patio: 'pear',
        Hillside: 'apple',
        Backyard: 'shade',
        'Opposite curved border': 'sweet-cherry',
        'Lower rose garden': 'english-shrub-roses',
      }[a] || 'cherry';
};
function hero(v) {
  const a = S.area,
    shot = areaPhoto(a);
  const current = !['plan', 'vision'].includes(S.tab);
  const label = current
    ? 'Existing garden'
    : S.tab === 'vision'
      ? 'Design vision'
      : 'Planning only';
  return `<div class="bar"><div class="picker">${icon('Map', 17)}<select aria-label="Garden area" id="area">${areas(a)}</select></div>
 <div class="switch primary-view">${tabs(
   'tab',
   [
     ['overview', 'What’s here'],
     ['vision', 'My vision'],
     ['plan', 'Planting plan'],
   ],
   current ? 'overview' : S.tab,
 )}</div></div>
 <section class="hero ${current ? '' : 'future'}" ${current && shot ? `style="--cover:url('${esc(shot.path)}')"` : ''}>
 <div class="cap">${icon(current ? 'MapPin' : 'Sprout', 16)} ${label} · ${a === 'all' ? 'Seattle, WA' : esc(section(a).sunlight || 'Light to confirm')}</div>
 <h1>${areaName(a)}</h1>
 <p>${current ? `${v.plants.length} recorded profiles · ${v.plants.length - v.unknown.length} bloom calendars` : S.tab === 'vision' ? 'Goals and inspiration for this space.' : 'Test future additions separately from existing plants.'}</p>
 <div class="cycle"><button data-move="-1" aria-label="Previous area">${icon('ChevronLeft')}</button><button data-move="1" aria-label="Next area">${icon('ChevronRight')}</button></div>
 ${current && shot ? `<button class="credit" data-frame="${D.media.indexOf(shot)}">Your garden ${icon('ArrowUpRight', 12)}</button>` : ''}</section>
 ${
   current
     ? tabs(
         'tab',
         [
           ['overview', 'Balance'],
           ['seasons', 'Analytics'],
           ['height', 'Height & layers'],
           ['inventory', 'Plants'],
           ['areaMap', 'All areas'],
           ['walk', 'Through time'],
         ],
         S.tab,
       )
     : ''
 }`;
}
function chart(v) {
  const counts = v.blooms.map((row) => row.length);
  const top = Math.max(...counts, goal() ? 6 : 3);
  const tall = top > 9,
    step = tall ? Math.ceil(top / 5) : 1,
    max = Math.ceil(top / step) * step;
  const highest = Math.max(...counts),
    peak = counts.flatMap((n, i) => (n === highest ? [i + 1] : []));
  const gaps = gapMonths(v.blooms),
    met = counts.filter((n) => n >= 4).length;
  const notes = [...D.observations, ...local.notes].filter(
    (n) => n.kind === 'Flowering' && (S.area === 'all' || S.area === n.area),
  );
  const focus = S.focus,
    shown = v.blooms[focus - 1],
    seen = notes.filter((n) => Number(n.date.slice(5, 7)) === focus);
  const grid = Array.from(
    { length: max / step + 1 },
    (_, i) =>
      `<div class="line" style="bottom:${((i * step) / max) * 100}%"><span>${i * step}</span></div>`,
  ).join('');
  const hasAdded = v.added.length > 0;
  const stats = highest
    ? `${range(peak)} peak · ${highest} profiles${goal() ? ' · ' + met + (met === 1 ? ' month' : ' months') + ' with 4+' : ''}`
    : 'No flowering windows in this selection';
  return `<div class="overview"><section class="plot">
 ${rule('Bloom succession', `<span class="count">${v.plants.length} profiles</span>`)}
 <p class="muted">${stats}</p>
 <div class="chart">${grid}${goal() ? `<div class="band" style="bottom:${400 / max}%;height:${100 / max}%"></div>` : ''}
 ${v.blooms
   .map((row, i) => {
     const base = row.filter((p) => v.base.has(p.id)).length;
     const title =
       monthName(i + 1) +
       ' · ' +
       row.length +
       ' profiles' +
       (row.length ? ' — ' + row.map((p) => p.name).join(', ') : '');
     return `<button data-focus="${i + 1}" aria-label="${esc(title)}" title="${esc(title)}" aria-pressed="${focus === i + 1}">
 <span class="barbox" style="height:${(row.length * 100) / max}%"><strong>${row.length || '–'}</strong><i style="height:${((row.length - base) * 100) / (row.length || 1)}%"></i></span><span class="tick">${months[i]}</span></button>`;
   })
   .join('')}</div>
 <div class="legend"><span><i></i>Planted</span>${hasAdded ? '<span><i class="forecast"></i>Projected</span>' : ''}${goal() ? '<span><i class="goal"></i>Goal · 4–5 in bloom</span>' : ''}</div>
 <p class="muted">Choose a month to see the plants. Each profile counts once, regardless of quantity.</p></section>
 <section class="composition">${rule(
   'Estimated flowers',
   `<select id="focus" aria-label="Bloom month">${options(
     months.map((_, i) => [i + 1, monthName(i + 1)]),
     focus,
   )}</select>`,
 )}
 ${shown.length ? `<div class="gallery">${shown.map((p) => `<button data-plant="${p.id}" title="${esc(p.name)}">${plantPhoto(p, true)}<span>${esc(p.name)}${v.base.has(p.id) ? '' : ' *'}</span></button>`).join('')}</div>` : empty('No bloom window recorded for ' + monthName(focus) + '.', v.plants.length ? 'Check the garden for flowers missing from these estimates.' : 'Start by recording what grows here.')}
 ${shown.some((p) => !v.base.has(p.id)) ? '<small>* Projected addition</small>' : ''}
 ${seen.length ? `<p class="hint">Observed in ${months[focus - 1]} · ${seen.map((n) => esc(n.date) + ' ' + esc(plant(n.plant)?.name || n.note)).join(', ')}</p>` : ''}
 <button class="inline" data-observe="Flowering">${icon('Plus', 15)} Log a bloom</button></section></div>
 <div class="finding">${icon('Sprout', 23)}<div><b>${gaps.length ? (highest ? 'No recorded bloom window in ' + range(gaps) : 'Inventory check') : 'Bloom windows span all twelve months'}</b>
 <p>${insight(v)}${v.unknown.length ? ' ' + v.unknown.length + ' profiles have no recorded flowering months.' : ''}</p></div>${guide() && comparison(D, S.area, local.trials).changes.length ? '<button class="outline" data-preview>Compare a combination ' + icon('ArrowRight', 15) + '</button>' : ''}</div>`;
}
export const empty = (title, msg = '') =>
  `<div class="empty">${icon('Leaf', 22)}<p>${esc(title)}</p><small>${esc(msg)}</small></div>`;
export function plantPhoto(p, bloom = false) {
  const frame = plantFrame(p.id, bloom);
  if (frame)
    return `<img src="${esc(frame.path)}" alt="${esc(frame.title)} · Your garden" loading="lazy">`;
  const id = photoKey(p.id);
  if (
    D.credits[id] &&
    !(
      bloom &&
      [
        'strawberry',
        'raspberry',
        'sweet-box',
        'pear',
        'tomatoes',
        'cucumbers',
        'climbing-beans',
        'evergreen-huckleberry',
        'basil',
        'japanese-maple',
        'grape',
        'currant',
        'dappled-willow',
      ].includes(id)
    )
  )
    return picture(id, p.name + ' reference');
  return `<span class="placeholder" style="--tint:${colorInfo(p)[1]}">${lawnPalette[p.id] ? lawnFlowerIcon({ plant_id: p.id }) : icon('Flower2', 30)}</span>`;
}
export const photoKey = (id) =>
  id === 'trailing-fuchsia'
    ? 'hardy-fuchsias'
    : D.credits[id]
      ? id
      : id.startsWith('crocus-')
        ? id === 'crocus-jeanne-d-arc'
          ? 'crocus-white'
          : 'crocus'
        : id === 'english-daisy'
          ? 'daisy'
          : id;
function insight(v) {
  if (S.area === 'Vegetable garden' || guide()?.focus === 'harvest')
    return 'Harvest windows cover ' + range(windowOf(v.harvest)) + '. ' + guide().review;
  if (!v.plants.length && guide()?.focus) return guide().review;
  if (!v.plants.length)
    return 'This area has no assigned plants yet. Verify its light and existing plants before treating the chart as a gap.';
  if (S.area === 'all')
    return 'A busy spring across the garden can hide a quiet border. Compare individual beds in All areas. Unassigned plants only contribute here.';
  if (guide().review) return guide().review;
  const thin = v.blooms.flatMap((r, i) => (i >= 5 && i <= 9 && r.length < 4 ? [i + 1] : []));
  const sparse = v.blooms.flatMap((r, i) => (r.length === 1 && i >= 5 && i <= 9 ? [i + 1] : []));
  return (
    (thin.length
      ? 'Below four flowering profiles in ' + range(thin) + '. '
      : 'At least four flowering profiles from June through October. ') +
    (sparse.length
      ? 'Just one in ' +
        range(sparse) +
        ' (' +
        esc([...new Set(sparse.map((m) => v.blooms[m - 1][0].name))].join(', ')) +
        '). '
      : '') +
    'Check actual overlap before filling gaps.'
  );
}
function planButton(id) {
  const assigned = local.trials[id];
  if (located(stock(id) || {})) return '<small>Already in the purchased view</small>';
  const label =
    assigned === S.area ? 'Remove from plan' : assigned ? 'Move from ' + assigned : 'Add to plan';
  return `<button class="outline" data-trial="${id}">${icon(assigned === S.area ? 'X' : 'Plus', 15)} ${label}</button>`;
}
function recommendations() {
  const v = view(S.area, 'planned');
  const picks = Object.entries(guide().ideas).filter(([id]) => !v.base.has(id) || id === 'hostas');
  if (!picks.length) return '';
  return `${rule('Planting ideas')}
 <div class="cards suggestions">${picks
   .map(([id, why]) => {
     const p = plant(id),
       owned = stock(id),
       ms = p.calendar.flowering;
     const newMonths = ms.filter((m) => !v.blooms[m - 1].some((q) => q.id !== id));
     const gain = ms.filter((m) => v.blooms[m - 1].filter((q) => q.id !== id).length === 3);
     return `<article><button class="cardphoto" data-plant="${id}">${plantPhoto(p, true)}<span>${owned ? 'On hand' : range(ms) + ' bloom'}</span></button>
 <h3>${link(p)}</h3><p>${esc(why)}</p>
 <div class="timing"><span>${owned ? 'Owned' : 'Buy'} <b>${owned ? quantity(owned) : range(buy(id))}</b></span><span>Plant <b>${range(p.calendar.planting)}</b></span></div>
 <small>${owned ? 'Bloom ' + range(ms) + ' · ' : ''}${size(p)} tall${newMonths.length ? ' · Fills ' + range(newMonths) : ''}${goal() && gain.length ? ' · Reaches four in ' + range(gain) : ''}</small>
 ${planButton(id)}</article>`;
   })
   .join(
     '',
   )}</div><p class="muted">Projections use mature plants and compare each idea with the rest of your full plan. Check drainage, space, cultivar and safety for cats and children before buying. Reference photos may show related varieties.</p>`;
}
export function quantity(e) {
  if (e.quantity == null && e.status === 'planted') {
    return (
      (e.purchased_quantity != null
        ? e.purchased_quantity + ' ' + (e.unit || 'bulbs') + ' bought · '
        : '') + 'Planted count unknown'
    );
  }
  return e.quantity == null ? 'Quantity unknown' : e.quantity + ' ' + (e.unit || 'bulbs');
}
const familiesFor = (p) =>
  colorInfo(p)[0]
    .toLowerCase()
    .split(' / ')
    .map((c) => {
      if (c.includes('unknown')) return 'unknown';
      if (c.includes('pink')) return 'pink';
      if (c.includes('blue')) return 'blue';
      if (c === 'cream') return 'white';
      return ['purple', 'lilac'].includes(c) ? 'violet' : c;
    });
function heatmap() {
  const rows = D.garden.sections.map((s) => [s.name, view(s.name, 'planted')]);
  const families = new Set(rows.flatMap(([, v]) => v.blooms.flat(1).flatMap(familiesFor)));
  const key = S.flowerFilter;
  const cell = (a, plants, i) => {
    const matches = plants.filter((p) => key === 'all' || familiesFor(p).includes(key));
    const label = `${a} · ${months[i]} · ${matches.length} estimated${matches.length ? ' · ' + matches.map((p) => p.name).join(', ') : ''}`;
    return `<button class="cell c${Math.min(5, matches.length)}" data-area="${esc(a)}" data-cell="${i + 1}" title="${esc(label)}" aria-label="${esc(label)}">${matches.length || '–'}</button>`;
  };
  const filter = `<select aria-label="Flower color" id="flowerFilter">${options([['all', 'All colors'], ...[...families].sort().map((c) => [c, c === 'violet' ? 'Purple / violet' : c[0].toUpperCase() + c.slice(1)])], key)}</select>`;
  return `${rule('Across the garden', filter)}
 <p>Choose a month to inspect that area. Counts show estimated flowering profiles for existing plants. Mixed flowers appear under each of their colors.</p>
 <div class="heat ${key === 'all' ? '' : 'one-hue'}" style="--petal:${flowerPaint[key] || '#c2c9c5'}"><div></div>${months.map((m) => `<small>${m[0]}<i>${m.slice(1)}</i></small>`).join('')}
 ${rows.map(([a, v]) => `<button class="text" data-area="${esc(a)}">${esc(a)}</button>${v.blooms.map((ps, i) => cell(a, ps, i)).join('')}`).join('')}</div>
 <p class="muted">A dash means there is no matching window on file. Shared profiles count once garden-wide. Check dated sightings for real overlap.</p>`;
}
function fieldNotes() {
  const g = guide(),
    walk = frames(S.area),
    shot = areaPhoto(S.area);
  if (!g.field && !walk.length) return '';
  return `<section class="field">${shot ? `<button class="snapshot" data-frame="${D.media.indexOf(shot)}"><img loading="lazy" src="${esc(shot.path)}" alt="${esc(shot.title)}"><span>Garden walk ${icon('ArrowUpRight', 13)}</span></button>` : ''}<div><h3>${esc(g.zone || 'Site notes')} · ${esc(S.area)}</h3><p>${esc(g.field || walk[0].note)}</p>${walk.length ? '<button class="inline" data-tab="walk">View garden walk ' + icon('ArrowRight', 14) + '</button>' : ''}</div></section>`;
}
function steps(v) {
  const g = guide();
  const picks = Object.keys(local.trials).filter((id) => local.trials[id] === S.area);
  const moving = trialOptions(D).filter(
    (e) => !e.candidate_locations || e.candidate_locations.includes(S.area),
  );
  const extras = v.added.map((p) => p.id);
  return `<div class="steps">${rule('From survey to planting')}
 ${[
   ['Check the site', g.check],
   [
     'Choose the plants',
     'Try the ideas below. Check mature spread against actual bed width and confirm pet safety before ordering.',
   ],
   ['Test the layout', g.steps],
   [
     'Review the result',
     'Record first flowers and gaps in the journal. Check the planting again after the first summer and before ordering more.',
   ],
 ]
   .map(([k, n], i) => actionCheck(S.area + '-' + i, '0' + (i + 1) + '  ·  ' + k, n))
   .join('')}</div>
 ${g.review ? `<p class="hint">${g.review}</p>` : ''}
 ${recommendations()}
 ${springSummary(S.area)}
 ${rule('Test a placement')}<p>Allocate one purchase or wish to a single area. Changing the area moves the entire group. Trials stay on this device and never change your inventory.</p>
 <form id="placement" class="bar"><select name="id" aria-label="Trial plant">${options(
   moving.map((e) => [
     e.plant_id,
     e.plant +
       (stock(e.plant_id) ? ' · purchased' : '') +
       (local.trials[e.plant_id] ? ' · ' + local.trials[e.plant_id] : ''),
   ]),
   '',
 )}</select><button class="primary">Place here</button></form>
 ${picks.map((id) => `<div class="item">${link(plant(id))}${planButton(id)}</div>`).join('')}
 ${extras.length ? rule('In this projection') + schedule(extras) : '<p class="muted">Select Full plan to review trials and intended purchases.</p>'}`;
}
export function schedule(ids) {
  return (
    calendarHead() +
    ids
      .map((id) => {
        const p = plant(id);
        return `<h4>${link(p)} ${stock(id) ? '· On hand' : ''}</h4>${stock(id) ? '' : track('Buy', buy(id), '#b0784a')}${track('Plant', p.calendar.planting)}${track('Bloom', p.calendar.flowering, '#b06b8f')}${p.calendar.harvest?.length ? track('Harvest', p.calendar.harvest, '#647baa') : ''}`;
      })
      .join('')
  );
}
function seasonal(v) {
  return `${rule('Seasonal profile')}<div class="seasons">${[
    ['Winter', [12, 1, 2]],
    ['Spring', [3, 4, 5]],
    ['Summer', [6, 7, 8]],
    ['Autumn', [9, 10, 11]],
  ]
    .map(([k, ms]) => {
      const count = (rows) => new Set(ms.flatMap((m) => rows[m - 1])).size;
      return `<section><small>${range(ms)}</small><h3>${k}</h3><p>${count(v.blooms)} flowering · ${count(v.harvest)} harvest</p><div>${ms.map((m) => `<button data-focus="${m}" class="text">${months[m - 1]} ${v.blooms[m - 1].length}</button>`).join('')}</div></section>`;
    })
    .join('')}</div>
 ${rule('Flowering by plant')}<p>Colour follows recorded petals where available. Grey marks unknown colour. Select a name for photos and planting details.</p>
 ${timeline(v, 'flowering')}${rule('Harvest windows')}${timeline(v, 'harvest')}
 ${palette(v)}
 ${rule('Winter structure')}${foliage(v)}`;
}
function timeline(v, phase) {
  const rows = v.plants
    .filter((p) => p.calendar[phase]?.length && (phase !== 'harvest' || !v.harvestHolds.has(p.id)))
    .sort((a, b) => a.calendar[phase][0] - b.calendar[phase][0]);
  return rows.length
    ? calendarHead() +
        rows
          .map((p) =>
            track(
              link(p),
              p.calendar[phase],
              phase === 'flowering' ? colorInfo(p)[1] : '#8baf6c',
              0,
              !v.base.has(p.id),
            ),
          )
          .join('')
    : empty('No windows recorded for this selection.');
}
function foliage(v) {
  return [
    'evergreen',
    'semi-evergreen',
    'deciduous',
    'persistent groundcover',
    'likely evergreen',
    'evergreen or deciduous',
    'tender perennial',
    'unknown',
  ]
    .map((type) => {
      const ps = v.plants.filter((p) => (p.foliage_type || 'unknown') === type);
      return ps.length
        ? `<div class="item"><b class="capitalize">${type}</b><div>${ps.map((p) => link(p)).join(' · ')}</div></div>`
        : '';
    })
    .join('');
}
function heights(v) {
  const measured = D.plantings.filter((e) => e.measured_ft && v.base.has(e.plant_id));
  const known = v.plants
    .filter((p) => dimensions(p, 'height'))
    .sort((a, b) => dimensions(a, 'height')[1] - dimensions(b, 'height')[1]);
  const missing = v.plants.filter((p) => !dimensions(p, 'height'));
  return `${measured.map((e) => `<p class="hint">Measured in the garden · ${link(plant(e.plant_id))} · ${e.measured_ft.height} ft tall × ${e.measured_ft.spread} ft wide</p>`).join('')}${rule('Typical mature height')}<p>Estimated height from ground to canopy, shortest to tallest. The drawings use the midpoint of each range. Numbered labels match the list below.</p>
 ${known.length ? elevation(known) : empty('No recorded height ranges.')}
 ${missing.length ? `<p class="hint">No height estimate for ${missing.map((p) => link(p)).join(', ')}. Measure these on site, especially trained fruit trees.</p>` : ''}
 ${rule('Layering & spread')}<p>Use mature width to check spacing. Canopies may overlap. Bed measurements are still pending.</p>
 ${[...known, ...missing].map((p, i) => `<div class="role"><b>${i < known.length ? i + 1 : '–'}</b>${plantPhoto(p)}<div>${link(p)}${v.base.has(p.id) ? '' : ' · projected'}<small>${esc(p.design_interest || p.sunlight || '')}</small></div><div>Height <b>${size(p)}</b><br>Spread <b>${size(p, 'spread')}</b></div></div>`).join('')}${rule('Foliage persistence')}${foliage(v)}`;
}
function planning(v, whole) {
  const instructions = whole
    ? rule('Projected additions') +
      (v.added.length ? schedule(v.added.map((p) => p.id)) : 'No projected additions in this view.')
    : steps(v);
  return `<div class="bar"><h2>Compare projections</h2><div class="switch">${tabs(
    'mode',
    [
      ['planted', 'Existing'],
      ['purchased', '+ Purchased'],
      ['planned', 'Full plan'],
    ],
    S.mode,
  )}</div></div>
 <p class="muted">${S.mode === 'planted' ? 'Existing plants only.' : (S.mode === 'planned' ? 'Includes purchases, definite wishes and trial placements.' : 'Includes purchases and their trial placements.') + ' ' + v.unplaced.length + ' unplaced items count only in the whole garden.'} Suggestions below stay outside the inventory.</p>
 ${analytics(v)}
 <div class="plan-blooms">${chart(v)}</div>
 <details class="panel"><summary>Height and seasonal profile</summary>${heights(v)}${seasonal(v)}</details>
 ${instructions}`;
}
export function analysis() {
  const v = view(S.area, S.tab === 'plan' ? S.mode : 'planted');
  const whole = S.area === 'all';
  const site = () => (whole ? '' : fieldNotes());
  const content = {
    overview: () => balance(v) + springSummary(S.area) + site(),
    height: () => heights(v),
    seasons: () =>
      analytics(v) +
      '<details class="panel"><summary>Seasons, plant calendars & color palette</summary>' +
      seasonal(v) +
      '</details>',
    areaMap: heatmap,
    inventory: () =>
      site() +
      springSummary(S.area) +
      inventoryList(v) +
      '<button class="outline" data-observe="Site note">Add site note</button>',
    walk: () =>
      (whole
        ? '<button class="primary" data-walk="Back path">Compare the switchbacks</button>'
        : repeatViews(S.area)) +
      cameraPlan() +
      album(S.area),
    vision,
    plan: () => planning(v, whole),
  };
  return (
    hero(v) +
    content[S.tab]() +
    (S.tab === 'vision'
      ? ''
      : `<p class="footnote">${est} Missing windows do not establish absence. ${whole ? '' : 'Area assignments may be provisional.'} <button class="text" data-atlas-area="${esc(S.area)}">See inventory in Atlas</button></p>`)
  );
}
export function previewPlan() {
  const { ids, changes, phase } = comparison(D, S.area, local.trials);
  const missing = ids.filter((id) => !local.trials[id] && !located(stock(id) || {}));
  const names = ids
    .map(
      (id) =>
        `<div>${plantPhoto(plant(id))}<b>${esc(plant(id).name)}</b><small>${stock(id) ? 'On hand' : 'Buy ' + range(buy(id))}</small><small>Plant ${range(plant(id).calendar.planting)}</small></div>`,
    )
    .join('');
  return `<h2>${S.area}</h2><p>${guide().aim}</p><div class="gallery compare">${names}</div>
 ${rule(phase === 'blooms' ? 'Flowering profiles' : 'Harvest profiles')}
 <div class="legend"><span><i></i>Planted</span><span><i class="forecast"></i>Proposed</span></div>
 ${changes.map(({ m, before, after }) => `<div class="delta"><span>${m}</span><span><i style="width:${(100 * before) / Math.max(...changes.map((x) => x.after))}%"></i><i style="width:${(100 * (after - before)) / Math.max(...changes.map((x) => x.after))}%"></i></span><b>${before} → ${after}</b></div>`).join('')}
 <small>Only months affected by this combination are shown. Other trials are excluded. ${est}</small>
 <p class="hint">${guide().check}</p>
 <p>${guide().steps}</p><p class="muted">Confirm space and child and pet safety first. ${ids.map(safety).filter(Boolean).map(esc).join(' ')}</p>
 <button class="primary" data-combo>${missing.length ? 'Try in full plan' : 'Show full plan'} ${icon('ArrowRight', 16)}</button>`;
}

export function springSummary(area) {
  const report = D.garden.spring_planting;
  const note = area === 'all' ? report.summary : report.areas[area];
  if (!note) return '';
  return `<section class="planting-done"><h3>${icon('Check', 18)} Spring planting complete</h3><p>${esc(note)}</p></section>`;
}
function palette(v) {
  const groups = new Map();
  for (const p of v.plants.filter((p) => p.calendar.flowering?.length)) {
    const [label, colour] = colorInfo(p);
    if (!groups.has(label)) groups.set(label, { colour, plants: [] });
    groups.get(label).plants.push(p);
  }
  if (!groups.size) return '';
  return (
    rule('Flower colours') +
    `<div class="palette">${[...groups].map(([label, { colour, plants }]) => `<div class="item"><i style="background:${colour}"></i><b>${label} · ${plants.length}</b><div>${plants.map((p) => link(p)).join(', ')}</div></div>`).join('')}</div>`
  );
}

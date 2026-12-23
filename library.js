import { guideSummary } from './guidebook.js';
import { hues } from './metrics.js';
import { level, layers } from './balance.js';
import { readingNotes } from './reading.js';
import { careLink } from './care.js';
import { inspirationAlbum } from './vision.js';
import { album, plantFrame, frameLink } from './survey.js';
import { traits } from './traits.js';
import {
  isCareNote,
  scentStrengths,
  petals,
  range,
  months,
  areaLabel,
  established,
  located,
} from './garden.js';
import {
  D,
  state as S,
  local,
  view,
  areaName,
  esc,
  icon,
  link,
  rule,
  areas,
  sectionHeader,
  external,
  options,
  heading,
  plant,
  now,
  size,
  buy,
  colorInfo,
  est,
  safety,
} from './ui.js';
import { suppliers, ideas } from './planner.js';
import { quantity, plantPhoto, photoKey, empty } from './analysis.js';
import { encyclopediaPhotos } from './photos.js';

// These categories use the same traits, color aliases and height bands as Analysis.
// A possible scent is a research lead and is excluded from the scented-plant list.
const filters = {
  all: ['All traits'],
  food: ['Edible', 'Crop', p => [traits(p).crop]],
  scent: ['Scented', 'Scent source', p => [traits(p).scent === 'Varies by cultivar' ? '' : traits(p).scent]],
  color: ['Flower color', 'Color', hues],
  height: ['Height', 'Height band', p => [layers[level(p, 'all')]]],
  bloom: ['Bloom', 'Month', p => p.calendar.flowering?.map(m => months[m - 1]) || []],
  texture: ['Texture', 'Leaf shape', p => [traits(p).texture]],
  forage: ['Pollinators', 'Food source', p => [traits(p).forage]],
  evergreen: ['Winter foliage', 'Persistence', p => [p.foliage_type?.includes('evergreen') && p.foliage_type]],
};
const values = p => filters[S.trait][2]?.(p).filter(Boolean) || [];
const titleCase = s => s[0].toUpperCase() + s.slice(1);
function cardTrait(p) {
  const names = values(p).map(titleCase).join(' / ');
  const t = traits(p);
  const leaf = S.trait === 'scent' && t.scent === 'Aromatic leaves';
  const timing = S.trait === 'food' ? p.calendar.harvest : leaf
    ? months.flatMap((_,i) => t.inLeaf(i+1) ? [i+1] : []) : p.calendar.flowering;
  if (S.trait === 'height') return size(p) + ' tall';
  if (['texture','evergreen'].includes(S.trait)) return names;
  if (S.trait === 'bloom') return 'Bloom · ' + range(timing);
  return (names || 'Bloom') + ' · ' + range(timing);
}
export function library() {
  const included = new Set(view('all', S.scope).plants.map((p) => p.id));
  const pool = D.encyclopedia.filter(p => (S.scope === 'all' || included.has(p.id) ||
    D.plantings.some(e => e.area_only && e.plant_id === p.id)) && (S.trait === 'all' || values(p).length));
  const facets = [...new Set(pool.flatMap(values))];
  const order = S.trait === 'height' ? layers : S.trait === 'bloom' ? months : null;
  if (order) facets.sort((a,b) => order.indexOf(a) - order.indexOf(b));
  else facets.sort();
  const uncertain = D.plantings.filter(e => e.status === 'unconfirmed');
  const records = [...established(D), ...uncertain];
  const list = pool.filter(p => (S.facet === 'all' || values(p).includes(S.facet)) &&
    [p.name, p.botanical_name, p.id, p.sunlight, ...records
      .filter(e => e.plant_id === p.id).flatMap(e => [located(e), e.details])]
      .join(' ').toLowerCase().includes(S.search.trim().toLowerCase()));
  const [,label] = filters[S.trait];
  const planted = view('all','planted').base;
  const status = id => {
    if (planted.has(id) || D.plantings.some(e => e.area_only && e.plant_id === id)) return 'Planted';
    return uncertain.some(e => e.plant_id === id) ? 'Presence unconfirmed' : 'Reference';
  };
  return heading('Plant encyclopedia') +
    `<div class="library-search"><input id="search" type="search" placeholder="Plant, botanical name or area" aria-label="Search plants" value="${esc(S.search)}">
    <select id="scope" aria-label="Inventory">${options([
      ['all','All plants'], ['planted','Planted'], ['purchased','With purchases'], ['planned','Full plan'],
    ], S.scope)}</select></div>
    <div class="plan-fields">
      <label>Explore by<select id="trait">${options(Object.entries(filters).map(([id, f]) => [id, f[0]]), S.trait)}</select></label>
      ${label ? `<label>${label}<select id="facet">${options([['all','All'], ...facets.map(f => [f,titleCase(f)])], S.facet)}</select></label>` : ''}
    </div>
    <div class="plan-summary"><span aria-live="polite">${list.length} plant${list.length === 1 ? '' : 's'} · Estimates</span>
      <button class="text" data-reset-library>Clear filters</button></div>
    ${S.trait === 'scent' ? '<p class="muted">Cultivar-dependent scents are excluded.</p>' : ''}
    <div class="cards library">${list.map(p => `<button data-plant="${p.id}">${plantPhoto(p)}
      <b>${esc(p.name)}</b><small>${status(p.id)} · ${esc(p.botanical_name || 'Group to research')}</small>
      <span>${esc(cardTrait(p))}</span></button>`).join('')}</div>` +
    (list.length ? '' : empty('No matching plants.', 'Clear filters to search the full encyclopedia.'));
}

export function credit(key) {
  const c = D.credits[key];
  return `<p class="muted">${external(c.url, c.title)} · ${esc(c.author)} · ${c.licenseURL ? external(c.licenseURL, c.license) : esc(c.license)}</p>`;
}
export function profile(id) {
  const p = plant(id),
    photo = photoKey(id),
    shot = plantFrame(id);
  const recs = [...D.plantings, ...D.bulb_inventory, ...D.intentions].filter(
    (e) => e.plant_id === id,
  );
  const lastKnown = recs.find(e => e.status === 'unconfirmed');
  const rows = [
    ...recs
      .filter((e) => e.measured_ft)
      .map((e) => [
        'Measured in ' + e.location,
        e.measured_ft.height + ' ft tall × ' + e.measured_ft.spread + ' ft wide',
      ]),
    ['Sunlight', p.sunlight],
    ['Mature height', size(p)],
    ['Mature spread', size(p, 'spread')],
    ['Foliage', p.foliage_type],
    ['Leaf texture · estimate', traits(p).texture],
    ['Fragrance · estimate', traits(p).scent],
    ['Potential forage', traits(p).forage],
    ['Possible habitat', traits(p).habitat],
    ['Flower colour', colorInfo(p)[0]],
    ['Order', buy(id)?.length && range(buy(id))],
    ...Object.entries(p.calendar)
      .filter(([, ms]) => ms?.length)
      .map(([k, ms]) => [k.replaceAll('_', ' '), range(ms)]),
  ];
  return `<h1>${esc(p.name)}</h1><p><i>${esc(p.botanical_name)}</i></p>
 ${lastKnown ? `<p class="hint"><b>Presence unconfirmed</b> · ${esc(lastKnown.details)} Excluded from planted estimates and reminders.</p>` : ''}
 ${careLink(id)}
 ${shot ? frameLink(shot) : D.credits[photo] ? `<img class="detail" alt="${esc(p.name)} reference" src="images/${photo}.jpg">${credit(photo)}<small>Illustrative reference. Cultivar and flower colour may differ.</small>` : ''}
 <p>${esc(p.design_interest)}</p><div class="facts">${rows
   .filter(([k, v]) => v)
   .map(([k, v]) => `<div><small class="capitalize">${k}</small>${esc(v)}</div>`)
   .join('')}</div>
 ${[p.size_note, p.timing_note || est, p.maintenance, p.propagation]
   .filter(Boolean)
   .map((n) => '<p>' + esc(n) + '</p>')
   .join('')}
 <p class="hint">${esc(safety(id) || 'Safety unverified. Check the exact species for child and pet safety before planting.')}</p>
 ${rule(lastKnown || view('all', 'planted').base.has(id) ? 'Garden record' : 'Planning record')}${recs.map((e) => `<div class="item"><div><b>${esc(areaLabel(e))}</b> · ${esc(e.status.replaceAll('_', ' '))}${D.bulb_inventory.includes(e) && (e.status === 'purchased' || e.status === 'planted') ? ' · ' + quantity(e) : e.quantity != null ? ' · ' + (e.quantity_kind === 'minimum' ? 'at least ' : '') + e.quantity : ''}<small>${esc(e.details || e.plant)}</small><small>${esc(e.location_basis)}</small></div></div>`).join('') || '<p>Idea only.</p>'}
 ${local.trials[id] ? '<p>Trial · ' + esc(local.trials[id]) + '</p>' : ''}
 ${D.suppliers.nurseries.some((n) => n.plant_ids.includes(id)) ? rule('Where to look') + suppliers(id) : ''}
 ${
   globalThis.document?.getElementById('simmer-bundle')
     ? ''
     : `${rule('More reference photos')}<div data-cultivar-photo="${esc(p.botanical_name || p.name)}"><a target="_blank" rel="noopener">Look up flowers</a></div>
 ${encyclopediaPhotos(p, true)}<p class="muted">Online matches from Wikimedia Commons. Check source and identification.</p>`
 }`;
}
export function inspiration() {
  return (
    sectionHeader('Inspiration', 'ideasView', [['album', 'Design album'], ['catalog', 'Planting ideas']]) +
    `<details class="panel"><summary>Your design preferences</summary>${Object.entries(
      D.preferences.confirmed,
    )
      .map(
        ([key, values]) =>
          `<h4 class="capitalize">${key}</h4><p>${values.map(esc).join(' · ')}</p>`,
      )
      .join('')}</details>` +
    (S.ideasView === 'album' ? inspirationAlbum() : ideas('all'))
  );
}
function seattleDate() {
  const { month, day, year } = now();
  return [year, month, day].map((n) => String(n).padStart(2, '0')).join('-');
}
export function journalNoteForm(index = '') {
  const today = seattleDate();
  const entry = local.journalNotes[index];
  return `<h2>${entry ? 'Edit note' : 'Write a note'}</h2>
    <form id="journal-note" data-index="${esc(index)}">
      <label>What’s on your mind?<textarea name="note" maxlength="3200" rows="5" required autofocus>${esc(entry?.note)}</textarea></label>
      <label>Date of the thought<input type="date" name="date" required max="${today}" value="${esc(entry?.date || today)}"></label>
      <label>Type<select name="kind">${options([['Note', 'Note'], ['Wish', 'Wish']], entry?.kind || 'Note')}</select></label>
      <label>Area<select name="area">${areas(entry?.area || (S.page === 'Analysis' ? S.area : 'all'))}</select></label>
      <small>Saved in this browser. Export this note below, or back up all saved data in Journal.</small>
      <button class="primary">Save note</button>
      <button class="outline" value="export" type="submit">${icon('Download',16)} Save &amp; export this note</button>
    </form>`;
}
export function noteForm(kind, id = '', area = S.area) {
  const today = seattleDate();
  return `<h2>${isCareNote(kind) ? 'Log ' + kind.toLowerCase() : 'New observation'}</h2><form id="note"><label>Observed on<input name="date" type="date" value="${today}" max="${today}" required></label>
 <label>Area<select name="area">${areas(area)}</select></label>
 <label>Type<select name="kind">${options(
   [
     'Flowering',
     'No bloom seen',
     'Harvest',
     'Fragrance',
     'Pollinator visit',
     'Site note',
     'Survey',
     'Pruning',
     'Feeding',
     'Mulching',
   ].map((n) => [n, n]),
   kind,
 )}</select></label>
 <label>Plant<select name="plant">${options([['', 'General note'], ...D.encyclopedia.map((p) => [p.id, p.name]).sort((a, b) => a[1].localeCompare(b[1]))], id)}</select></label>
 <label id="scent-fields" ${kind === 'Fragrance' ? '' : 'hidden'}>Where could you smell it?
 <select name="strength">${options([['', 'Unrecorded'], ...scentStrengths.map((x) => [x, x])], '')}</select></label>
 <label id="weight-fields" ${kind === 'Harvest' ? '' : 'hidden'}>Weight in ounces (optional)
 <input name="ounces" type="number" min="0.01" max="100000" step="0.01" inputmode="decimal" ${kind === 'Harvest' ? '' : 'disabled'}></label>
 <div id="care-fields" ${isCareNote(kind) ? '' : 'hidden'}><label>Individual plant or tag (optional)<input name="specimen" list="specimens" maxlength="80" placeholder="e.g. Maple by the wall"></label>
 <datalist id="specimens">${[...new Set(local.notes.filter((n) => isCareNote(n.kind) && n.specimen && (!id || n.plant === id)).map((n) => n.specimen))].map((v) => `<option value="${esc(v)}"></option>`).join('')}</datalist></div>
 <div id="flower-fields"  ${kind === 'Flowering' ? '' : 'hidden'}>
 <label>Flower color<select name="flowerColor">${options([['', 'Unknown'], ...petals.map((c) => [c, c === 'violet' ? 'Purple / violet' : c])], id === 'azalea' ? 'pink' : '')}</select></label>
 <label class="choice"><input type="checkbox" name="peak" ${id === 'azalea' ? 'checked' : ''}> Peak bloom for this plant</label>
 <small>Log a separate entry for each plant seen in bloom together on the same day.</small></div>
 <label>${isCareNote(kind) ? 'What did you do or skip, and how much did you cut or apply?' : 'What did you notice?'}<textarea name="note" maxlength="1600" required rows="3"></textarea></label>
 <small>For a whole-bed check, leave Plant on General note. Select the actual visit date. Saved in this browser only.</small><button class="primary">Save observation</button></form>`;
}
function februaryNotes() {
  return `<details><summary>February layout and soil check · #7 and #2</summary>
    <h3>#7 · Right of the drive when facing the house</h3>
    <p>Start with three sections along the driveway. A strip about 9 × 30 ft is a rough interpretation of the car lengths. Check the actual open ground after allowing for roots, bulbs, sweet box, the two irises and car doors. The full planting needs roughly 170–190 sq ft of clear pockets. Leave space for the optional spring iris in brighter light.</p>
    <p><b>Check the brittle soil first.</b> On a dry day run the drip line as usual. After an hour, check several places a few inches down beside and between emitters. Soil that crumbles while damp may be fine. If the surface is wet and the root ball is dry, check for clogs, move an emitter beside each new pot and try shorter watering cycles with pauses. Recheck before planting the next group. Skip hard, root-bound or waterlogged spots.</p>
    <p><b>Try one section first.</b> In roughly 9 × 10 ft of open ground, set one sword fern toward the fence, four ‘White-Ness’ on the brighter edge, four ‘Niveum’ in filtered shade and three inside-out flowers in the coolest watered gaps. These 12 count toward the winter total. Keep the two low groundcovers in separate patches. Repeat twice only where the first group fits.</p>
    <p><b>Full side yard · 40 plants.</b> Three groups of 12, one more fern in a clear 4 ft pocket and the three original lilyturfs at the lightest end. In the darkest stretch, expect mostly foliage. Spread a thin layer of leaf compost on bare soil and mulch lightly, keeping stems, crowns and bulb tips clear. Check root balls through the first two summers.</p>
    <h3>#2 · Summer flowers beneath the cherries</h3>
    <p>If the 3 × 7 ft opening gets morning sun after leaf-out, stagger three tall white bellflowers at the back with four blue balloon flowers toward the front. Flag the balloon flowers so their late spring shoots stay undisturbed. Use a separate damp, airy pocket for three white astilbes with their own drip. In deep shade, skip the sunny row. Keep the original coral bells where they have space and moisture.</p>
    <p>Keep the existing groundcover. Make small clear openings and keep regrowth off new crowns. Work by hand, stay away from trunk flares and move the plant if you hit a woody root. Avoid tilling or adding soil over tree roots.</p>
    <p><b>By February 25</b> plant hardy, outdoor-grown pots only if the ground drains freely and no hard freeze is forecast. Mark the remaining spots for March or April. Astilbes prefer spring or autumn and can wait.</p>
    <small>Growing references · ${external('https://www.savingwater.org/lawn-garden/watering-irrigation/', 'Seattle watering')}
    · ${external('https://www.rhs.org.uk/plants/types/perennials/planting', 'Perennial timing')}
    · ${external('https://plants.ces.ncsu.edu/plants/epimedium-x-youngianum-niveum/', 'Niveum')}
    · ${external('https://xeraplants.com/genus/vancouveria/', 'Inside-out flower')}
    · ${external('https://plants.ces.ncsu.edu/plants/campanula-persicifolia/', 'Bellflower')}
    · ${external('https://plants.ces.ncsu.edu/plants/platycodon-grandiflorus/', 'Balloon flower')}
    · ${external('https://www.rhs.org.uk/plants/astilbe/growing-guide', 'Astilbe')}</small>
  </details>`;
}
// The view boxes use the map's 1200 × 1800 design grid. Reuse the same seasonal
// PNG for the whole sheet, the enlarged diagram and the plant portraits.
function mapDetail(url, viewBox) {
  return `<svg aria-hidden="true" viewBox="${esc(viewBox)}" overflow="hidden">
    <image href="${url}" width="1200" height="1800"/></svg>`;
}
function nurseryPlants(sheet, bed, url) {
  return sheet.plants
    .filter((p) => !bed || p.area === bed.area)
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((p) => `<li>
      ${bed ? mapDetail(url, p.symbol) : ''}
      <div><b><span class="${bed ? 'sr' : 'map-key'}">${esc(p.key)}</span> ${esc(p.label)}</b>
      ${p.portion ? `<small>${esc(p.portion)}</small>` : ''}<i>${esc(p.botanical)}</i>
      ${esc(bed ? p.site.split(' · ').at(-1) : p.site)}<small>${esc(p.season)}</small></div>
    </li>`).join('');
}
function bedMaps(plan, area, fileUrl) {
  return plan.sheets.map((sheet) => {
    const bed = sheet.beds.find((b) => b.area === area);
    if (!bed) return '';
    const url = esc(fileUrl('plans/nursery/' + sheet.id + '.png'));
    const bulbs = sheet.id === 'summer';
    return `<section class="bed-map">
      <div>
        <h3>${esc(sheet.title)} · ${esc(bed.quantity)}</h3>
        <p>${esc(sheet.timing)}${bulbs ? ' · Plant October–November' : ''}</p>
        <a href="${url}" target="_blank" rel="noopener">
          ${mapDetail(url, bed.diagram)}
          Full ${esc(sheet.id)} map ${icon('ArrowUpRight', 14)}
        </a>
        <a class="save-map" href="${url}" download="Simmer-${esc(sheet.id)}-2027.png">${icon('Download', 14)} Save map</a>
        <small>${bulbs ? 'Each dot marks one bulb or corm. Each oval is a group.' : 'Each letter marks one plant. Outlined letters are optional.'}</small>
      </div>
      <ul>${nurseryPlants(sheet, bed, url)}</ul>
    </section>`;
  }).join('');
}
function illustratedGuides(plan, date, fileUrl) {
  const related = D.garden.journal_plans.find((entry) => entry.id === plan.related);
  const beds = new Map(plan.sheets.flatMap((s) => s.beds.map((b) => [b.area, '#' + b.area + ' ' + b.name])));
  const choices = [[0, 'All areas'], ...[...beds].sort(([a], [b]) => a - b)];
  const sheets = plan.sheets.map((sheet) => {
    const url = esc(fileUrl('plans/nursery/' + sheet.id + '.png'));
    return `<figure>
      <a href="${url}" target="_blank" rel="noopener" aria-label="Open ${esc(sheet.title)} at full size">
        <img src="${url}" alt="${esc(sheet.title)} planting map. ${esc(sheet.beds.map((b) => b.name + ' · ' + b.quantity).join('. '))}" width="2400" height="3600">
        <b>${esc(sheet.title)} ${icon('ArrowUpRight', 14)}</b>
      </a>
      <figcaption>${esc(sheet.timing)}<small>${esc(sheet.quantity)}</small>
        <a href="${url}" download="Simmer-${esc(sheet.id)}-2027.png" aria-label="Save ${esc(sheet.title)} image">${icon('Download', 15)} Save image</a>
      </figcaption>
    </figure>`;
  }).join('');
  const lists = plan.sheets.map((sheet) => `<section>
    <h3>${esc(sheet.title)} · ${esc(sheet.timing)}</h3>
    <p>${esc(sheet.tip)}</p>
    <ul>${nurseryPlants(sheet)}</ul>
  </section>`).join('');
  return `<article class="nursery" id="journal/${esc(plan.id)}" aria-labelledby="title-${esc(plan.id)}">
    <div>
      <small><time datetime="${esc(plan.date)}">${date}</time> · Proposed planting maps</small>
      <h2 id="title-${esc(plan.id)}"><a href="#journal/${esc(plan.id)}" title="Link to this journal entry">${esc(plan.title)}</a></h2>
      <p>${esc(plan.note)}</p>
      ${related ? `<div class="controls">
        <a href="${esc(fileUrl('plans/' + related.id + '.html'))}" target="_blank" rel="noopener">Open planting plan ${icon('ArrowUpRight', 16)}</a>
        <a href="#journal/${esc(related.id)}">${esc(related.title)} · Journal entry ↓</a>
      </div>` : ''}
      <label class="map-picker">Planting maps
        <select id="nurseryArea">${options(choices, S.nurseryArea)}</select>
      </label>
    </div>
    ${S.nurseryArea ? bedMaps(plan, S.nurseryArea, fileUrl) : ''}
    <div class="nursery-sheets">${sheets}</div>
    <div>
      <small>Layouts are approximate. Check clear space and sunlight before buying. AI illustrations show mature plants. Bloom dates are estimates for Seattle.</small>
      <div class="controls">
        <a class="primary" href="${esc(fileUrl('plans/nursery/' + plan.order + '.csv'))}" download="Simmer-February-2027.csv">${icon('Download', 15)} February order (CSV)</a>
        <button class="outline" data-print-guides>Print all ${plan.sheets.length} sheets</button>
      </div>
      <p><b>Winter quantities include the optional plants.</b> The CSV separates the original 28 from the extra 30 in #7 and 10 in #2. Check the drip coverage before repeating a group. The December 19 plan keeps its original quantities.</p>
      ${februaryNotes()}
      <details class="plant-list"><summary>All areas · Plant names, placements and spacing</summary>${lists}</details>
    </div>
  </article>`;
}
function pdfCover(entry, fileUrl) {
  const path = fileUrl('plans/' + entry.id + '.pdf');
  const image = fileUrl('plans/covers/' + entry.id + '.jpg');
  return `<a class="pdf-cover" href="${esc(path)}" data-book="${esc(entry.id)}"
    aria-label="Open ${esc(entry.title || 'journal guide')} (PDF)">
    <img src="${esc(image)}" alt="">
    <span>PDF ${icon('ArrowRight', 12)}</span>
  </a>`;
}
function journalPlan(plan, fileUrl) {
  const photo = D.media.find((f) => f.id === plan.photo);
  const path = 'plans/' + plan.id;
  const date = new Date(plan.date + 'T00:00:00Z').toLocaleDateString('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  if (plan.sheets) return illustratedGuides(plan, date, fileUrl);
  const maps = D.garden.journal_plans.find((entry) => entry.related === plan.id && entry.sheets);
  return `<article class="journal-plan" id="journal/${esc(plan.id)}" aria-labelledby="title-${esc(plan.id)}">
    ${photo?.path ? `<img src="${esc(photo.path)}" alt="${esc(photo.title)}">` : ''}
    <div>
      ${pdfCover(plan, fileUrl)}
      <small><time datetime="${esc(plan.date)}">${date}</time> · Planting proposal</small>
      <h2 id="title-${esc(plan.id)}"><a href="#journal/${esc(plan.id)}" title="Link to this journal entry">${esc(plan.title)}</a></h2>
      <b>${esc(plan.area)}</b>
      <p>${esc(plan.note)}</p>
      ${guideSummary(plan.id)}
      ${maps ? `<a href="#journal/${esc(maps.id)}">Seasonal planting maps and updated quantities ↑</a>` : ''}
      <div class="controls">
        <a class="primary" href="${esc(fileUrl(path + '.html'))}" target="_blank" rel="noopener">Interactive plan ${icon('ArrowUpRight', 16)}</a>
        <a class="outline" href="${esc(fileUrl(path + '.pdf'))}" data-book="${esc(plan.id)}">Read guide (PDF) ${icon('ArrowRight', 16)}</a>
        ${D.guide_orders.guides[plan.id] ? `<button class="outline" data-guide-plan="${esc(plan.id)}">Browse options</button>` : ''}
        <a class="outline" href="${esc(fileUrl(path + '.csv'))}" download="${esc(plan.id)}-shopping.csv">Shopping list (CSV) ${icon('Download', 16)}</a>
      </div>
    </div>
  </article>`;
}
function journalNotes(fileUrl) {
  const notes = [...local.journalNotes, ...(D.garden.journal_notes || [])]
    .sort((a, b) => b.date.localeCompare(a.date));
  return `<section class="journal-notes" id="journal/notes" aria-label="Journal notes">${notes.map((n) => {
    const index = local.journalNotes.indexOf(n);
    const date = new Date(n.date + 'T00:00:00Z').toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
    const time = `<time datetime="${esc(n.date)}">${date}</time>`;
    return `<article ${n.id ? `id="journal/${esc(n.id)}"` : ''}>
      <div>${n.id ? `<a href="#journal/${esc(n.id)}">${time}</a>` : time}
        <small>${esc(n.kind)} · ${index === -1 ? D.garden.starter ? 'Garden file' : 'Published' : 'This browser'}${n.area && n.area !== 'all' ? ' · ' + esc(areaName(n.area)) : ''}</small></div>
      <div>${index === -1 && (n.pdfPages || n.guide) ? pdfCover(n, fileUrl) : ''}
        ${n.title ? `<h3>${esc(n.title)}</h3>` : ''}<p>${esc(n.note)}</p>
        ${index === -1 ? guideSummary(n.id) : ''}
        ${n.pdfPages ? `<div class="controls">
          <a class="primary" data-book="${esc(n.id)}" href="${esc(fileUrl('plans/' + n.id + '.pdf'))}">Open ${esc(n.pdfPages)}-page PDF ${icon('ArrowRight', 15)}</a>
          ${D.guide_orders.guides[n.id] ? `<button type="button" class="outline" data-guide-plan="${esc(n.id)}">Browse options</button>` : ''}
          ${n.workbook ? `<a class="outline" download="${esc(n.id)}.xlsx" href="${esc(fileUrl('plans/' + n.id + '.xlsx'))}">${icon('Download', 15)} Orders &amp; calendar (Excel)</a>` : ''}
        </div>` : ''}
        ${n.guide ? `<div class="controls">
          <a class="primary" target="_blank" rel="noopener" href="${esc(fileUrl('plans/' + n.id + '.html'))}">Guide &amp; calculator ${icon('ArrowUpRight', 15)}</a>
          <a class="outline" data-book="${esc(n.id)}" href="${esc(fileUrl('plans/' + n.id + '.pdf'))}">14-page PDF ${icon('ArrowRight', 15)}</a>
          <button type="button" class="outline" data-guide-plan="winter-by-area">Browse options</button>
          <a class="outline" download="Simmer-winter-prices.csv" href="${esc(fileUrl('plans/' + n.id + '.csv'))}">${icon('Download', 15)} Price list</a>
        </div>` : ''}
        ${n.plants?.map((id) => link(plant(id))).join(' · ') || ''}
        ${index === -1 ? '' : `<button class="text" data-journal-note="${index}">Edit</button>
          <button class="text" data-export-note="${index}">Export</button>
          <button class="text" data-remove-note="${index}">Delete</button>`}
      </div>
    </article>`;
  }).join('')}</section>`;
}
export function journal(fileUrl = (path) => path) {
  const all = [...D.observations, ...local.notes].sort((a, b) => b.date.localeCompare(a.date));
  return (
    heading('Garden journal') +
    `<div class="controls"><button class="primary" data-journal-note>${icon('Plus', 16)} Write a note</button><button class="outline" data-observe="Site note">Add observation</button></div>
 <div class="journal-backup"><button class="text" data-export>${icon('Download', 16)} Back up notebook</button>
   <button class="text" data-import>${icon('Upload', 16)} Restore backup</button>
   <input hidden type="file" id="notebook" accept=".json,application/json">
 </div>
 <small>Back up all local data as JSON. Use Export on a note for a separate copy.</small>
 ${journalNotes(fileUrl)}
 ${(D.garden.journal_plans || []).map((plan) => journalPlan(plan, fileUrl)).join('')}
 ${D.garden.starter ? '<p>Open <button class="text" data-page="Shopping List">Shopping → PDF guides</button> to plan a guide with Astra. Notes and observations you add here stay in this browser.</p>' :
 '<p class="muted">Published plans are available on the website. Your own notes, trials, task checks and growing methods stay in this browser. Export a copy before moving devices or clearing site data.</p>' + readingNotes()}
 ${D.garden.starter && !all.length ? '' : `${rule('Survey coverage')}${[...new Set(all.map((n) => n.date.slice(0, 4)))].map((y) => `<h4>${y}</h4><div class="survey">${months.map((m, i) => `<span class="${all.some((n) => n.kind.toLowerCase() === 'survey' && n.date.startsWith(y) && Number(n.date.slice(5, 7)) === i + 1) ? 'recorded' : ''}">${m}</span>`).join('')}</div>`).join('')}
 <p class="muted">Green indicates a survey. A survey alone says nothing about flowering.</p>
 ${album('all')}`}
 ${rule('Observations')}${all.map((n) => `<article class="entry"><small>${esc(n.date)}${n.date_precision === 'month' ? ' · approximate' : ''} · ${esc(n.kind)}${n.strength ? ' · ' + esc(n.strength) : ''}${n.ounces ? ' · ' + n.ounces + ' oz' : ''}${n.specimen ? ' · ' + esc(n.specimen) : ''}${n.peak ? ' · Peak' : ''}${n.colors?.length ? ' · ' + esc(n.colors.join(' / ')) : ''} ${n.area ? ' · ' + esc(areaName(n.area)) : ''}</small>${n.plant ? link(plant(n.plant)) : ''}<p>${esc(n.note)}</p>${local.notes.includes(n) ? '<button class="inline" data-delete="' + local.notes.indexOf(n) + '">Delete</button>' : ''}</article>`).join('')}`
  );
}

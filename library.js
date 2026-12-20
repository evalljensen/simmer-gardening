import { readingNotes } from './reading.js';
import { careLink } from './care.js';
import { inspirationAlbum } from './vision.js';
import { areaPhoto, album, plantFrame, frameLink } from './survey.js';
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
  tabs,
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
import { springSummary, quantity, cover, plantPhoto, photoKey, empty } from './analysis.js';
import { encyclopediaPhotos } from './photos.js';

export function sections() {
  return (
    heading(
      'Garden sections',
      'Location notes include approximate and provisional assignments. Open an area to see current plants.',
    ) +
    `<div class="cards regions">${D.garden.sections
      .map((s) => {
        const v = view(s.name, 'planted'),
          frame = areaPhoto(s.name);
        return `<article><button data-area="${s.name}" class="cardphoto"><img src="${frame ? esc(frame.path) : 'images/' + cover(s.name) + '.jpg'}" loading="lazy" alt="">${frame ? '<span>Garden walk</span>' : '<span>Illustration</span>'}</button><h3><button class="text" data-area="${s.name}">${s.name} ${icon('ArrowUpRight', 15)}</button></h3><p>${s.sunlight || 'Light to confirm'} · ${v.plants.length} profiles</p>
 <details><summary>Inventory & site notes</summary><p>${esc(D.design.areas[s.name]?.field)}</p>${springSummary(s.name)}<p>${
   v.plants
     .map((p) => {
       const record = D.plantings.find((e) => e.location === s.name && e.plant_id === p.id);
       return link(p) + (record?.quantity ? ' × ' + record.quantity : '');
     })
     .join(', ') || 'No assigned plants yet.'
 }</p>
 ${[
   s.dimensions_note,
   s.irrigation,
   s.grass_health && 'Grass · ' + s.grass_health,

   s.research_constraint,
 ]
   .filter(Boolean)
   .map((v) => '<p>' + esc(v) + '</p>')
   .join(
     '',
   )}<button class="inline" data-copy="${s.name}">Copy interview prompt</button></details></article>`;
      })
      .join('')}</div>` +
    springSummary('all') +
    rule('Garden-wide & unassigned records') +
    established(D)
      .filter((x) => !located(x))
      .map(
        (e) =>
          `<div class="item"><div>${link(plant(e.plant_id))}<p>${esc(e.details)}</p></div></div>`,
      )
      .join('') +
    `<p class="footnote">Images without a Garden walk label are illustrative references. ${esc(D.garden.source)}</p>`
  );
}
export function library() {
  const included = new Set(view('all', S.scope).plants.map((p) => p.id));
  const list = D.encyclopedia.filter(
    (p) =>
      (S.scope === 'all' ||
        included.has(p.id) ||
        D.plantings.some((e) => e.area_only && e.plant_id === p.id)) &&
      [
        p.name,
        p.botanical_name,
        p.id,
        p.sunlight,
        ...established(D)
          .filter((e) => e.plant_id === p.id)
          .flatMap((e) => [located(e), e.details]),
      ]
        .join(' ')
        .toLowerCase()
        .includes(S.search.trim().toLowerCase()),
  );
  return (
    heading('Plant encyclopedia') +
    `<div class="controls"><input id="search" type="search" placeholder="Plant, botanical name or area" aria-label="Search plants" value="${esc(S.search)}"><select id="scope" aria-label="Inventory">${options(
      [
        ['all', 'All plants'],
        ['planted', 'Planted'],
        ['purchased', 'With purchases'],
        ['planned', 'Full plan'],
      ],
      S.scope,
    )}</select></div><p class="muted">${list.length} profiles · Includes preliminary estimates and reference images.</p>
 <div class="cards library">${list.map((p) => `<button data-plant="${p.id}">${plantPhoto(p)}<b>${esc(p.name)}</b><small>${plantFrame(p.id) ? 'Your garden · ' : ''}${esc(p.botanical_name || 'Group to research')}</small><span>${p.calendar.flowering?.length ? 'Bloom · ' + range(p.calendar.flowering) : esc(p.foliage_type || 'Timing unknown')}</span></button>`).join('')}</div>` +
    (list.length ? '' : empty('No matching plants.'))
  );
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
  return `<h1>${esc(p.name)}</h1><p><i>${esc(p.botanical_name)}</i></p>${careLink(id)}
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
 ${rule(view('all', 'planted').base.has(id) ? 'Garden record' : 'Planning record')}${recs.map((e) => `<div class="item"><div><b>${esc(areaLabel(e))}</b> · ${esc(e.status.replaceAll('_', ' '))}${D.bulb_inventory.includes(e) && (e.status === 'purchased' || e.status === 'planted') ? ' · ' + quantity(e) : e.quantity != null ? ' · ' + (e.quantity_kind === 'minimum' ? 'at least ' : '') + e.quantity : ''}<small>${esc(e.details || e.plant)}</small><small>${esc(e.location_basis)}</small></div></div>`).join('') || '<p>Idea only.</p>'}
 ${local.trials[id] ? '<p>Trial · ' + esc(local.trials[id]) + '</p>' : ''}
 ${D.suppliers.nurseries.some((n) => n.plant_ids.includes(id)) ? rule('Where to look') + suppliers(id) : ''}
 ${
   document.getElementById('simmer-bundle')
     ? ''
     : `${rule('More reference photos')}<div data-cultivar-photo="${esc(p.botanical_name || p.name)}"><a target="_blank" rel="noopener">Look up flowers</a></div>
 ${encyclopediaPhotos(p, true)}<p class="muted">Online matches from Wikimedia Commons. Check source and identification.</p>`
 }`;
}
export function inspiration() {
  return (
    heading(
      'Inspiration',
      'Design references and planting ideas are kept outside your inventory.',
    ) +
    tabs(
      'ideas-view',
      [
        ['album', 'Design album'],
        ['catalog', 'Planting ideas'],
      ],
      S.ideasView,
    ) +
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
export function noteForm(kind, id = '', area = S.area) {
  const { month, day, year } = now(),
    today = [year, month, day].map((n) => String(n).padStart(2, '0')).join('-');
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
function journalPlan(plan, fileUrl) {
  const photo = D.media.find((f) => f.id === plan.photo);
  const path = 'plans/' + plan.id;
  const date = new Date(plan.date + 'T00:00:00Z').toLocaleDateString('en-US', {
    dateStyle: 'long', timeZone: 'UTC',
  });
  return `<article class="journal-plan" id="journal/${esc(plan.id)}" aria-labelledby="title-${esc(plan.id)}">
    ${photo?.path ? `<img src="${esc(photo.path)}" alt="${esc(photo.title)}">` : ''}
    <div>
      <small><time datetime="${esc(plan.date)}">${date}</time> · Planting proposal</small>
      <h2 id="title-${esc(plan.id)}"><a href="#journal/${esc(plan.id)}" title="Link to this journal entry">${esc(plan.title)}</a></h2>
      <b>${esc(plan.area)}</b>
      <p>${esc(plan.note)}</p>
      <div class="controls">
        <a class="primary" href="${esc(fileUrl(path + '.html'))}" target="_blank" rel="noopener">Interactive plan ${icon('ArrowUpRight', 16)}</a>
        <a class="outline" href="${esc(fileUrl(path + '.pdf'))}" target="_blank" rel="noopener">Printable guide (PDF) ${icon('ArrowUpRight', 16)}</a>
        <a class="outline" href="${esc(fileUrl(path + '.csv'))}" download="${esc(plan.id)}-shopping.csv">Shopping list (CSV) ${icon('Download', 16)}</a>
      </div>
    </div>
  </article>`;
}
export function journal(fileUrl = (path) => path) {
  const all = [...D.observations, ...local.notes].sort((a, b) => b.date.localeCompare(a.date));
  return (
    heading('Garden journal') +
    `<div class="controls"><button class="primary" data-observe="Site note">${icon('Plus', 16)} Add observation</button><button class="outline" data-export>${icon('Download', 16)} Export my data</button><button class="outline" data-import>Import data</button><input hidden type="file" id="notebook" accept=".json,application/json"></div>
 ${(D.garden.journal_plans || []).map((plan) => journalPlan(plan, fileUrl)).join('')}
 <p class="muted">Published plans are available on the website. Your own notes, trials, task checks and growing methods stay in this browser. Export a copy before moving devices or clearing site data.</p>
 ${readingNotes()}
 ${rule('Survey coverage')}${[...new Set(all.map((n) => n.date.slice(0, 4)))].map((y) => `<h4>${y}</h4><div class="survey">${months.map((m, i) => `<span class="${all.some((n) => n.kind.toLowerCase() === 'survey' && n.date.startsWith(y) && Number(n.date.slice(5, 7)) === i + 1) ? 'recorded' : ''}">${m}</span>`).join('')}</div>`).join('')}
 <p class="muted">Green indicates a survey. A survey alone says nothing about flowering.</p>
 ${album('all')}
 ${rule('Observations')}${all.map((n) => `<article class="entry"><small>${esc(n.date)}${n.date_precision === 'month' ? ' · approximate' : ''} · ${esc(n.kind)}${n.strength ? ' · ' + esc(n.strength) : ''}${n.ounces ? ' · ' + n.ounces + ' oz' : ''}${n.specimen ? ' · ' + esc(n.specimen) : ''}${n.peak ? ' · Peak' : ''}${n.colors?.length ? ' · ' + esc(n.colors.join(' / ')) : ''} ${n.area ? ' · ' + esc(areaName(n.area)) : ''}</small>${n.plant ? link(plant(n.plant)) : ''}<p>${esc(n.note)}</p>${local.notes.includes(n) ? '<button class="inline" data-delete="' + local.notes.indexOf(n) + '">Delete</button>' : ''}</article>`).join('')}`
  );
}

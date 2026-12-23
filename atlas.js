import { personalAtlas } from './starter.js';
import { areaPhoto } from './survey.js';
import { established, located, plantedHere } from './garden.js';
import { springSummary } from './analysis.js';
import { D, esc, view, link, icon, options, section, plant } from './ui.js';

const examplePlaces = [
  [52, 26, 'Flowering lawn', 'Opposite curved border'],
  [71, 32, 'Cherry tree border'],
  [29, 36, 'Carport trough', 'Carport baskets'],
  [10, 48, 'Vegetable garden'],
  [49, 59, 'Back herb garden', 'Backyard foundation beds'],
  [72, 66, 'Patio'],
  [10, 18, 'Full-shade side yard'],
  [43, 80, 'Back path', 'Hillside'],
  [54, 94, 'Lower rose garden'],
  [45, 10, 'Roadside border'],
  [11, 61, 'Raised retaining wall'],
  [32, 68, 'Backyard'],
];
export let places = examplePlaces;
let selected = 11, selectedArea = places[selected][2],
  privateGuide = '';
export function configureAtlas(garden) {
  const name = selectedArea;
  places = garden.atlas ? garden.sections.map(s => [...(s.pin || [null,null]), s.name]) : examplePlaces;
  selectPlace(garden.atlas ? 0 : 11);
  selectArea(name);
}
export function selectPlace(i) {
  selected = Number(i);
  selectedArea = places[selected][2];
}
export function selectArea(name) {
  const i = places.findIndex((p) => p.slice(2).includes(name));
  if (i >= 0) {
    selected = i;
    selectedArea = name;
  }
}
export async function loadGuide(file) {
  if (!file) {
    privateGuide = '';
    return;
  }
  const bytes = await file.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('');
  // Only mount the reviewed standalone export. Never execute arbitrary uploaded HTML.
  if (
    hex !== 'f4bad6f5b44e8b1fb24551af26b87f095cf88af0eb11a6e6ad29ed049058c3c7' &&
    hex !== 'c74d0b7b2facaf2d972532baa73ae12485f23b0280e8e690ffa0c5519077b10e' &&
    hex !== 'f9977e58dcdb5c2a623f7aee9feed2e2ace2d04900eaa5ff68d4c03be0bc4012'
  )
    throw Error('Unrecognized guide');
  privateGuide = new TextDecoder().decode(bytes).replace(', "Full-sun garden"', '');
}
export function mountGuide() {
  const frame = document.getElementById('atlas-frame');
  if (frame) frame.srcdoc = privateGuide;
}
// A total with known placements (e.g. all five blueberries) is not a sixth
// plant to place. Group the remaining spring corms under one planting report.
function gardenRecords(records) {
  const totals = [], unplaced = [], crocuses = [];
  for (const row of records.filter(r => !located(r))) {
    if (records.some(r => r.plant_id === row.plant_id && located(r))) totals.push(row);
    else if (row.plant_id.startsWith('crocus-')) crocuses.push(row);
    else unplaced.push(row);
  }
  const notes = rows => rows.map(r =>
    `<p>${link(plant(r.plant_id))} · ${esc(r.details)}</p>`).join('');
  return `<div class="atlas-records">
    ${unplaced.length || crocuses.length ? `<details data-keep="atlas-unknown">
      <summary>Locations to confirm</summary>
      ${notes(unplaced)}
      ${crocuses.length ? `<p><b>Spring crocuses</b> · Planted, exact beds unknown.</p>
        <p>${crocuses.map(r => link(plant(r.plant_id))).join(' · ')}</p>` : ''}
    </details>` : ''}
    <details data-keep="atlas-totals"><summary>Garden-wide records</summary>
      <p class="muted">These totals include plants already shown in individual areas.</p>
      ${notes(totals)}
      ${springSummary('all')}
      <p class="footnote">${esc(D.garden.source)}</p>
    </details>
    <details data-keep="atlas-private"><summary>Private terrain map</summary>
      <p>${globalThis.document?.getElementById('atlas-data') ? 'View contours and aerial imagery.' : 'Open your saved atlas HTML file to view contours and aerial imagery. It stays in this tab until you close it or refresh.'}</p>
      <button class="outline" id="atlas-open">Open private atlas</button>
      <input type="file" id="atlas-file" accept=".html" hidden>
    </details>
  </div>`;
}

function bedInventory(name, plants, records) {
  const here = records.filter(r => plantedHere(r, name));
  const confirmed = [], possible = [];
  const lastKnown = D.plantings.filter(r => r.status === 'unconfirmed' && r.location === name);
  for (const p of plants) {
    const matches = here.filter(r => r.plant_id === p.id);
    const row = matches.find(r => r.location_status !== 'tentative');
    if (!row) {
      possible.push(link(p));
      continue;
    }
    // Never attribute a shared pack to each of its locations.
    const count = row.quantity && row.location === name
      ? (row.quantity_kind === 'minimum' ? ' × at least ' : ' × ') + row.quantity : '';
    confirmed.push(link(p, p.name + count.replaceAll(' ', '\u00a0')));
  }
  return `${confirmed.length ? `<h3>Planted here</h3><p class="atlas-plants">${confirmed.join(' · ')}</p>` : ''}
    ${possible.length || lastKnown.length ? '<h3>To confirm here</h3>' : ''}
    ${possible.length ? `<p class="atlas-plants">${possible.join(' · ')}</p>` : ''}
    ${lastKnown.map(r => `<p>${link(plant(r.plant_id))} · ${esc(r.details)}</p>`).join('')}`;
}

function siteNotes(s) {
  const facts = [s.dimensions_note, s.irrigation && 'Water · ' + s.irrigation,
    s.grass_health && 'Grass · ' + s.grass_health, s.research_constraint].filter(Boolean);
  return `<details class="atlas-notes"><summary>Site notes & planting history</summary>
    ${facts.map((fact) => '<p>' + esc(fact) + '</p>').join('')}
    ${springSummary(s.name)}
    <button class="text" data-observe="Site note" data-note-area="${esc(s.name)}">Add site note</button>
    <button class="text" data-copy="${esc(s.name)}">Copy interview prompt</button></details>`;
}

export function atlas() {
  if (privateGuide)
    return '<button class="outline" id="atlas-close">Close private atlas</button><iframe title="Private garden atlas" id="atlas-frame" name="simmer-private-guide" sandbox="allow-scripts allow-modals allow-popups"></iframe>';
  const name = selectedArea, s = section(name),
    entries = places.flatMap((p, i) => p.slice(2).map((a) => [a, '#' + (i + 1) + ' ' + a])),
    nearby = places[selected].slice(2).filter((a) => a !== name),
    g = D.design.areas[name];
  const planted = view(name, 'planted'),
    shot = areaPhoto(name);
  const records = established(D);
  if (D.garden.atlas) return personalAtlas(selected, bedInventory(name, planted.plants, records), shot);
  return `<section class="atlas">
 <h1>Garden atlas</h1>
 <p class="atlas-hint">Pick a map number or choose a bed by name.</p>
 <div class="atlas-grid"><div class="atlas-plan">
 <svg viewBox="0 0 200 320" aria-label="Illustrative garden plan, driveway at top, roses at bottom" role="img">
 <path fill="#c9dab1" d="M5 12Q66 -12 102 25L189 105L160 311H5Z"/>
 <path fill="#ddd7c6" d="M40 7L82 10L79 100H31Z"/>
 <path fill="#275744" d="M32 89H80V126H157V180H32Z"/>
 <path fill="#efebd9" d="M115 180H160V225Q92 236 115 180"/>
 <path d="M57 184H113" stroke="#809949" stroke-width="6" stroke-dasharray="8 1"/>
 <path d="M5 178H32V210H5Z" fill="#aba693"/>
 <path fill="#88ac83" d="M5 227Q90 246 166 225L160 310H5Z"/>
 ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M5 ${229 + i * 11}q80 19 155 -1" fill="none" stroke="#547e5b" stroke-width=".6"/>`).join('')}
 <path d="M24 235Q230 251 91 259T90 280L146 293" fill="none" stroke="#fffcde" stroke-dasharray="4 2" stroke-width="3"/>
 ${[
   [22, 37],
   [20, 67],
   [99, 51],
   [120, 69],
   [146, 91],
   [165, 114],
   [27, 208],
   [45, 220],
   [141, 222],
 ]
   .map(
     ([x, y], i) =>
       `<circle cx="${x}" cy="${y}" r="16" fill="${i % 2 ? '#67925c' : '#407350'}" opacity=".88"/><circle cx="${x - 3}" cy="${y - 4}" r="9" fill="#dceaaa" opacity=".25"/>`,
   )
   .join('')}
 ${Array.from({ length: 15 }, (_, i) => `<circle cx="${14 + i * 10}" cy="${301 + (i % 3)}" r="4" fill="${i % 2 ? '#db9398' : '#b45569'}"/>`).join('')}
 <g fill="#98465b"><circle cx="16" cy="193" r="14"/><circle cx="27" cy="194" r="14"/><circle cx="22" cy="202" r="12"/></g>
 <g text-anchor="middle" font-size="8" fill="#203b30"><text x="58" y="52">Drive</text><text x="94" y="156" fill="white">HOUSE</text><text x="58" y="200">Yard</text><text x="99" y="208">Herbs</text><text x="144" y="195">Patio</text></g></svg>
 ${places.map(([x, y, n], i) => `<button data-place="${i}" aria-label="#${i + 1} ${esc(n)}" title="${esc(n)}" aria-pressed="${selected === i}" style="left:${x}%;top:${y}%">${i + 1}</button>`).join('')}</div>
 <div class="atlas-detail" aria-live="polite">
 <div class="atlas-selector">
 <select aria-label="Atlas area" id="atlasArea">${options(entries, name)}</select>
 <button class="text" data-return-map>${icon('Map',16)} Map</button></div>
 ${nearby.length ? `<p>Also at #${selected + 1} · ${nearby.map((a) => `<button class="text" data-atlas-area="${esc(a)}">${esc(a)}</button>`).join(' · ')}</p>` : ''}
 <div class="atlas-photo">${shot ? `<button class="atlas-yard" data-frame="${D.media.indexOf(shot)}"><img src="${esc(shot.path)}" alt="${esc(shot.title)}"><span class="credit">Your garden ${icon('ArrowUpRight', 12)}</span></button>` : '<span class="placeholder">Garden photo pending</span>'}</div>
 <h2>${esc(s.sunlight || 'Light to confirm')}</h2>
 <p>${esc(g.field)}</p>
 ${bedInventory(name, planted.plants, records)}
 <div class="controls"><button class="primary" data-area="${esc(name)}">Analyze area</button>
 <button class="outline" data-buy-zone="${selected + 1}">Shopping · #${selected + 1}</button>
 <button class="text" data-vision="${esc(name)}">My vision</button>
 <button class="text" data-walk="${esc(name)}">Through time</button></div>
 ${siteNotes(s)}
 </div></div>
 <p class="footnote">Schematic only. Check slope conditions before disturbing the bank.</p>
 ${gardenRecords(records)}</section>`;
}

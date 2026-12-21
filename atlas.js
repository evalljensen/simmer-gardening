import { areaPhoto } from './survey.js';
import { D, esc, view, link, icon } from './ui.js';

export const places = [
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
let selected = 11,
  privateGuide = '';
export function selectPlace(i) {
  selected = Number(i);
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
export function atlas() {
  if (privateGuide)
    return '<button class="outline" id="atlas-close">Close private atlas</button><iframe title="Private garden atlas" id="atlas-frame" name="simmer-private-guide" sandbox="allow-scripts allow-modals allow-popups"></iframe>';
  const [, , name, ...nearby] = places[selected],
    g = D.design.areas[name];
  const planted = view(name, 'planted'),
    shot = areaPhoto(name);
  const counts = planted.blooms.map((xs) => xs.length);
  return `<section class="atlas">
 <div class="atlas-top"><h1>Garden atlas</h1><div class="controls">
 <button class="outline" id="atlas-open">Open private atlas</button><input type="file" id="atlas-file" accept=".html" hidden></div></div>
 <p>Explore the garden from the flowering lawn to the lower roses. Choose a number to see what grows there. <button class="text" data-walk="Back path">Compare July and December ${icon('ArrowUpRight', 14)}</button></p>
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
 ${places.map(([x, y, n], i) => `<button data-place="${i}" aria-label="${esc(n)}" aria-pressed="${selected === i}" style="left:${x}%;top:${y}%">${i + 1}</button>`).join('')}</div>
 <div aria-live="polite"><div class="atlas-photo">${shot ? `<button class="atlas-yard" data-frame="${D.media.indexOf(shot)}"><img src="${esc(shot.path)}" alt="${esc(shot.title)}"><span class="credit">Your garden ${icon('ArrowUpRight', 12)}</span></button>` : '<span class="placeholder">Garden photo pending</span>'}</div>
 <h2>${selected + 1}. ${esc(name)}</h2><p>${esc(g.field)}</p>
 ${
   planted.plants.length
     ? `<p class="atlas-plants">${planted.plants
         .map((p) => {
           const row = D.plantings.find((x) => x.location === name && x.plant_id === p.id);
           const tentative = D.bulb_inventory.some(
             (x) => x.plant_id === p.id && x.location_status === 'tentative',
           );
           return (
             link(p) + (row?.quantity ? ' × ' + row.quantity : '') + (tentative ? ' (likely)' : '')
           );
         })
         .join(' · ')}</p>`
     : ''
 }
 <strong>Estimated flowering groups</strong>
 <div class="atlas-months">${counts.map((n, i) => `<button data-area="${esc(name)}" data-cell="${i + 1}" title="Month ${i + 1}, ${n} groups"><span>${n}</span><i style="height:${3 + (n * 42) / Math.max(...counts, 1)}px"></i>${'JFMAMJJASOND'[i]}</button>`).join('')}</div>
 <div class="controls"><button class="primary" data-area="${esc(name)}">Analyze garden</button><button class="outline" data-vision="${esc(name)}">My vision</button></div><button class="outline" data-walk="${esc(name)}">Through time ${icon('ArrowRight', 14)}</button>
 ${nearby.map((a) => `<button class="outline" data-area="${esc(a)}">${esc(a)} →</button> `).join('')}</div></div>
 <p class="muted">Schematic only. Check slope conditions before disturbing the bank. ${document.getElementById('atlas-data') ? 'Open the private atlas for contours and aerial imagery.' : 'Your local terrain guide stays in this tab until closed or refreshed.'}</p></section>`;
}

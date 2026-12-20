import { readingNotes } from './reading.js';
import { D, state as S, esc, icon, options, rule, plant, link, size } from './ui.js';
import { range } from './garden.js';

// Local imports only contribute JPEGs to an existing design group.
// Use a separate collection so these images can never become survey evidence.
let privateAlbum = [];
export function openAlbum(groups) {
  if (!groups) {
    privateAlbum = [];
    return;
  }
  if (!Array.isArray(groups) || !groups.length || groups.length > D.design.inspiration.length)
    throw Error('Album');
  const photos = [];
  for (const { title, images } of groups) {
    if (
      !D.design.inspiration.some((g) => g.title === title) ||
      !Array.isArray(images) ||
      !images.length ||
      images.length > 32
    )
      throw Error('Group');
    for (const bytes of images) {
      if (
        typeof bytes !== 'string' ||
        !bytes.startsWith('/9j/') ||
        bytes.length > 3000000 ||
        /[^A-Za-z0-9+/=]/.test(bytes)
      )
        throw Error('JPEG');
      photos.push({ kind: 'inspiration', group: title, path: 'data:image/jpeg;base64,' + bytes });
    }
  }
  privateAlbum = photos;
}
function albumControl() {
  if (D.media.some((f) => f.kind === 'inspiration')) return '';
  return privateAlbum.length
    ? `<button id="close-album" class="outline">Close private photos</button>`
    : `<div class="bar"><button id="import-album" class="outline">Open private photos</button><input type="file" id="album-file" accept=".json" hidden><small>Optional · Simmer-Inspiration.json stays in this tab.</small></div>`;
}
const album = () => (privateAlbum.length ? privateAlbum : D.media);
const examples = (group) =>
  album().filter((f) => f.kind === 'inspiration' && f.group === group.title);
const type = (group) => (group.kind === 'ai' ? 'AI study' : 'Inspiration');

function board(groups) {
  return `<div class="mood-board">${groups
    .map((group) => {
      const photos = examples(group);
      return `<article><small class="eyebrow">${type(group)} · ${esc(group.chapter)}</small>
 <h3>${esc(group.title)}</h3><p>${esc(group.caption)}</p>
 ${photos.length ? `<div class="idea-strip">${photos.map((f, i) => `<button data-reference="${album().indexOf(f)}"><img loading="lazy" src="${esc(f.path)}" alt="${esc(group.title)} · example ${i + 1}"></button>`).join('')}</div>` : ''}
 </article>`;
    })
    .join('')}</div>`;
}
export function referenceView(index) {
  const f = album()[index];
  if (f?.kind !== 'inspiration') return '';
  const group = D.design.inspiration.find((g) => g.title === f.group);
  const photos = examples(group),
    i = photos.indexOf(f);
  const move = (step, label) =>
    `<button class="outline" data-reference="${album().indexOf(photos[(i + step + photos.length) % photos.length])}">${label}</button>`;
  return `<small class="eyebrow">${type(group)} · ${esc(group.chapter)}</small><h2>${esc(group.title)}</h2>
 <img class="reference-large" src="${esc(f.path)}" alt="${esc(group.title)}">
 ${photos.length > 1 ? `<div class="bar">${move(-1, 'Previous')}<span>${i + 1} / ${photos.length}</span>${move(1, 'Next')}</div>` : ''}<p>${esc(group.caption)}</p>`;
}
export function inspirationAlbum() {
  const chapters = [...new Set(D.design.inspiration.map((g) => g.chapter))];
  const rows = D.design.inspiration.filter((g) => g.chapter === S.albumChapter);
  const areas = [...new Set(rows.flatMap((g) => g.areas))];
  return `<div class="bar"><div class="picker">${icon('Images')}<select id="albumChapter" aria-label="Inspiration chapter">${options(
    chapters.map((c) => [c, c]),
    S.albumChapter,
  )}</select></div>
 <div class="controls">${areas.map((a) => `<button class="text" data-vision="${esc(a)}">${esc(a)} vision ${icon('ArrowUpRight', 14)}</button>`).join('')}</div></div>
 ${albumControl()}${S.albumChapter === 'Back patio' ? patioStudy() : ''}
 ${board(rows)}`;
}

// Relationships only. The tree symbols encode two possibilities, never planting coordinates.
function patioStudy() {
  const crown = (x, y, r, i) =>
    i >= S.trees
      ? ''
      : `<g transform="translate(${x} ${y})" fill="${i === 0 ? '#36634b' : i < 4 ? '#73944f' : '#dae2b5'}" stroke="#416447" stroke-width="1.5" ${i >= 4 ? 'stroke-dasharray="4 4"' : ''}>
 <circle r="${r}"/><path d="M-9 -2L0 4L10 -7M0 4V12" fill="none" stroke="${i < 4 ? '#c9d89f' : '#809862'}" stroke-width="2"/>
 <circle r="${r - 5}" fill="none" opacity=".25" stroke="white"/></g>`;
  return `<div class="patio-study"><svg viewBox="0 0 430 320" role="img" aria-label="Concept for a planted edge enclosing upper dining and a lower stone seating circle. ${S.trees === 4 ? 'Four trees.' : 'Four trees and two optional positions.'}">
 <path fill="#dfe8cd" d="M0 0H430V320H0Z"/>
 <path fill="#a8bb83" d="M0 0H430V320H220Q416 213 321 65Q230 7 66 70L0 172Z"/>
 <path fill="#f7f1de" d="M0 32H270Q328 32 326 83L313 127H168L78 174L0 160Z"/>
 <path d="M0 125Q136 118 174 232Q199 303 76 320" fill="none" stroke="#f7f1de" stroke-width="35"/>
 <path d="M177 143Q250 121 315 149" fill="none" stroke="#91a568" stroke-width="25" stroke-linecap="round"/>
 <path d="M166 153Q250 130 316 156" fill="none" stroke="#898580" stroke-width="11" stroke-dasharray="22 2"/>
 <g fill="#b69b76" stroke="#85694c" stroke-width="1.5"><rect x="47" y="65" width="87" height="38" rx="12"/>
 ${[57, 84, 111].map((x) => `<rect x="${x}" y="50" width="15" height="10" rx="3"/><rect x="${x}" y="108" width="15" height="10" rx="3"/>`).join('')}</g>
 <ellipse cx="234" cy="236" rx="77" ry="62" fill="#c7d6b5"/>
 ${[0, 50, 100, 150, 250, 300].map((angle) => `<path d="M211 185 Q234 175 254 184 L249 197 Q230 192 216 198Z" fill="#aaa295" stroke="#827b70" transform="rotate(${angle} 234 236)"/>`).join('')}
 ${[
   [53, 240, 40],
   [366, 45, 31],
   [391, 154, 29],
   [325, 284, 27],
   [386, 98, 20],
   [374, 224, 23],
 ]
   .map(([x, y, r], i) => crown(x, y, r, i))
   .join('')}
 <g fill="#233f2e" font-family="Georgia,serif" font-size="17" text-anchor="middle"><text x="224" y="90">Upper dining</text><text x="238" y="136" font-size="14">Planted divide</text>
 <text x="234" y="232">Stone</text><text x="234" y="251">seats</text><text x="53" y="298">Walnut</text><text x="98" y="186" font-size="15">Opening</text><text x="347" y="212" transform="rotate(-73 347 212)" font-size="15">Fruit border</text></g></svg>
 <div><small class="eyebrow">Patio concept · Not to scale</small><h2>Four trees, or six?</h2><div class="switch"><div class="tabs">${[4, 6].map((n) => `<button data-trees="${n}" aria-pressed="${S.trees === n}">${n} trees</button>`).join('')}</div></div>
 <p>Start with the walnut. Allow for its full canopy, then test a fig or prune plum along the fruit border. ${S.trees === 4 ? 'Four trees leave longer gaps for lower planting and walking access.' : 'Dashed circles show two extra trees. Check canopy clearance and shade on the lower border first.'}</p>
 <p>Keep the table up top. Leave an opening into the shade for the children’s stone circle. Check where nuts will fall and keep any lower firepit clear of both the canopy and the seats.</p>
 <small>Illustrative layout only. Check grade, roots, utilities and drainage before lifting concrete.</small></div></div>
 <details class="panel"><summary>When to measure, buy and plant</summary>
 <h4>Summer · Mark the shade</h4><p>Trace the afternoon shadow at the table and the stone circle. Measure the space and locate the existing pear and sour cherry before counting new trees.</p>
 <h4>Fall · Check the fit</h4><p>Take a measured drawing to a local fruit nursery. Compare mature canopy widths, walnut species, pollination, rootstocks and compatible neighbors. Confirm the site and finish hardscape work before reserving trees.</p>
 <h4>Late winter to spring · Plant in stages</h4><p>For Seattle, ask about dormant bare-root stock in late winter. Plant only in workable, well-drained soil. Wait until frost risk has passed for a tender potted fig. Start with the walnut if its spread and nut drop fit the site, then reassess space for fruit.</p>
 <h4>First dry season · Review</h4><p>Check soil moisture through summer. Photograph from the table when trees are in leaf before filling the last gaps.</p></details>`;
}
function springStudy() {
  const azalea = plant('azalea');
  return (
    rule('Test pink at three heights') +
    `<p>Take flowering pots to the lawn edge during peak pink. Compare the view from the table on the same day before buying a group.</p>
 <div class="pink-study">${[azalea, plant('bergenia'), plant('moss-phlox')].map((p, i) => `<div><i style="--h:${[100, 31, 10][i]}%;--paint:${['#ef226e', '#c93d76', '#f091b5'][i]}"></i><small>${i ? 'Trial idea' : 'In place'}</small>${link(p)}<span>${i ? size(p) : '4 ft'} · ${range(p.calendar.flowering)}</span></div>`).join('')}</div>
 <p class="muted">Estimated windows. Bergenia suits bright partial shade. Try moss phlox only on a sunny, free-draining edge. Neither is a confirmed match for the azalea.</p>`
  );
}

function scentIdeas() {
  return `<section class="panel"><small class="eyebrow">Saved for later</small>
    <h3>Winter fragrance along the paths</h3>
    <p><b>Christmas box</b> is another name for ${link(plant('sweet-box'))}. The garden record suggests the shady side yard, though its exact position is uncertain.</p>
    <p><b>Winter daphne</b> (<i>Daphne odora</i>) could carry the scent into early spring in a sheltered, well-drained spot with morning sun. All parts are poisonous if eaten, so any future spot should be out of reach of children and pets.</p>
    <p>For a future scent map, compare which fragrances reach the doors and paths through the seasons.</p></section>`;
}

export function vision() {
  if (S.area === 'all') return rule('Garden vision') + scentIdeas() + readingNotes(S.area) + inspirationAlbum();
  const g = D.design.areas[S.area],
    groups = D.design.inspiration.filter((group) => group.areas.includes(S.area));
  return `<section class="vision-summary"><small class="eyebrow">${g.vision ? 'My vision' : 'Suggested direction'} · ${esc(S.area)}</small>
 <h2>${esc(g.aim)}</h2>${g.vision ? `<p>${esc(g.vision)}</p>` : ''}</section>
 ${S.area === 'Full-shade side yard' ? scentIdeas() : ''}
 ${readingNotes(S.area)}
 ${S.area === 'Patio' ? patioStudy() : S.area === 'Backyard' ? springStudy() : ''}
 <div class="bar"><button class="primary" data-tab="plan">Explore planting options ${icon('ArrowRight', 15)}</button><button class="text" data-page="Inspiration">All inspiration ${icon('ArrowUpRight', 14)}</button></div>
 ${groups.length ? rule('From the inspiration album') + board(groups) : ''}`;
}

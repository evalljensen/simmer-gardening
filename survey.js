import { D, esc, rule, icon, link, plant, picture, colorInfo } from './ui.js';
import { lawnPalette, lawnFlowerIcon } from './flowers.js';

export const frames = (area) =>
  D.media.filter((f) => f.kind === 'survey' && (area === 'all' || f.areas.includes(area)));
export function areaPhoto(area) {
  const list = frames(area).filter((f) => f.path);
  return list.find((f) => f.cover?.includes(area)) || list[0];
}
export const plantFrame = (id, bloom = false) =>
  D.media.find((f) => f.kind === 'survey' && f.path && (bloom ? f.blooms : f.plants)?.includes(id));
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
export const stamp = (f) =>
  f.date +
  (Number.isFinite(f.seconds)
    ? ' · ' + Math.floor(f.seconds / 60) + ':' + String(f.seconds % 60).padStart(2, '0')
    : '');
export const frameLink = (f) => `<button class="yard-photo" data-frame="${D.media.indexOf(f)}">
  <img class="detail" src="${esc(f.path)}" alt="${esc(f.title)}">
  <small>Your garden · ${esc(f.source)} · ${stamp(f)} ${icon('ArrowUpRight', 14)}</small></button>`;
export function album(area) {
  const records = frames(area);
  if (!records.length) return '';
  const sources = [...new Set(records.map((f) => f.source))];
  return (
    rule(area === 'all' ? 'Garden walks' : 'From the garden walk') +
    sources
      .map(
        (source) =>
          `<h3>${esc(source)}</h3><div class="film">${records
            .filter((f) => f.source === source)
            .map(
              (f) =>
                `<button class="walk-card" data-frame="${D.media.indexOf(f)}">
        ${f.path ? `<img loading="lazy" src="${esc(f.path)}" alt="${esc(f.title)}">` : ''}
        <small>${stamp(f)} · ${esc(f.areas[0])}</small>
        <b>${esc(f.title)} ${icon('ArrowUpRight', 14)}</b>
        <span>${esc(f.note)}</span>
      </button>`,
            )
            .join('')}</div>`,
      )
      .join('')
  );
}
export function lightbox(n) {
  const f = D.media[n],
    list = frames('all'),
    i = list.indexOf(f);
  const next = (offset) => D.media.indexOf(list[(i + offset + list.length) % list.length]);
  return `<h2>${esc(f.title)}</h2>
 <p>${esc(f.source)} · ${stamp(f)}</p>
 ${f.path ? `<img class="still" src="${esc(f.path)}" alt="${esc(f.title)}">` : ''}
 <p>${esc(f.note)}</p>
 ${f.plants?.length ? `<p>Related profiles · ${f.plants.map((id) => link(plant(id))).join(' · ')}</p>` : ''}
 <div class="controls">${f.areas.map((a) => `<button class="inline" data-visit="${esc(a)}">${esc(a)} ${icon('ArrowUpRight', 15)}</button>`).join('')}</div>
 <div class="bar"><button class="outline" data-frame="${next(-1)}">${icon('ChevronLeft', 14)} Previous</button><small>${i + 1} / ${list.length}</small><button class="outline" data-frame="${next(1)}">Next ${icon('ChevronRight', 14)}</button></div>`;
}

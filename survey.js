import { D, esc, rule, icon } from './ui.js';

export const frames = (area) =>
  D.media.filter((f) => f.kind === 'survey' && (area === 'all' || f.areas.includes(area)));
const stamp = (f) =>
  f.date + ' · ' + Math.floor(f.seconds / 60) + ':' + String(f.seconds % 60).padStart(2, '0');
export function album(area) {
  const photos = frames(area);
  if (!photos.length) return '';
  return (
    rule(area === 'all' ? 'Garden walks' : 'From the garden walk') +
    '<div class="film">' +
    photos
      .map(
        (f) =>
          `<button data-frame="${D.media.indexOf(f)}"><img loading="lazy" src="${esc(f.path)}" alt="${esc(f.title)}"><b>${esc(f.title)} ${icon('ArrowUpRight', 14)}</b><small>${stamp(f)}</small></button>`,
      )
      .join('') +
    '</div>'
  );
}
export function lightbox(n) {
  const f = D.media[n],
    list = frames('all'),
    i = list.indexOf(f);
  const next = (offset) => D.media.indexOf(list[(i + offset + list.length) % list.length]);
  return `<h2>${esc(f.title)}</h2>
 <p>${esc(f.source)} · ${stamp(f)}</p>
 <img class="still" src="${esc(f.path)}" alt="${esc(f.title)}">
 <p>${esc(f.note)}</p>
 <div class="controls">${f.areas.map((a) => `<button class="inline" data-visit="${esc(a)}">${esc(a)} ${icon('ArrowUpRight', 15)}</button>`).join('')}</div>
 <div class="bar"><button class="outline" data-frame="${next(-1)}">${icon('ChevronLeft', 14)} Previous</button><small>${i + 1} / ${list.length}</small><button class="outline" data-frame="${next(1)}">Next ${icon('ChevronRight', 14)}</button></div>`;
}

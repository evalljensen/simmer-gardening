import { dimensions, esc, size, colorInfo } from './ui.js';
// Botanical silhouettes are schematic. A seeded sequence keeps every plant
// stable across renders. Width is illustrative, only height is scaled.
function silhouette(p, idx) {
  let seed = idx + 23;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const paint = ['#345844', '#517253', '#789663', '#99ac72', '#688755'];
  const green = () => paint[Math.floor(rand() * 5)];
  const flower =
    {
      camellia: '#e994a5',
      rhododendron: '#eeacbd',
      'hardy-fuchsias': '#df4781',
      'japanese-anemones': '#fffef1',
      hostas: '#c1afe0',
      azalea: '#ee5488',
    }[p.id] || colorInfo(p)[1];
  const height = dimensions(p, 'height')[1];
  const bloom = (x, y, r) =>
    `<g transform="translate(${x} ${y}) scale(${r / 5})">${repeat(5, (i) => `<ellipse cy="-2.2" rx="2.2" ry="2.7" fill="${flower}" stroke="#0002" stroke-width=".3" transform="rotate(${i * 72})"/>`)}<circle r="1.25" fill="#dcaa49"/></g>`;
  const leaf = (x, y, r, angle) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${r / 10})"><path d="M0 0 Q-6 -4 0 -10 Q5 -6 0 0" fill="${green()}"/><path stroke="#fff5" stroke-width=".3" d="M0 0V-8"/></g>`;
  if (
    height <= 90 ||
    !p.foliage_type ||
    ['acanthus', 'japanese-anemones', 'sword-fern'].includes(p.id)
  ) {
    return (
      repeat(7, (i) => {
        const x = 10 + i * 13,
          y = i === 3 ? 8 : 18 + rand() * 42;
        return (
          `<path d="M50 100Q${x} 80 ${x} ${y}" stroke="#567441" stroke-width="1.6" fill="none"/>` +
          (p.calendar.flowering?.length ? bloom(x, y, 8) : '')
        );
      }) +
      repeat(30, (i) =>
        leaf(50 + (rand() - 0.5) * 22, 100, 18 + rand() * 42, (i % 2 ? 1 : -1) * rand() * 75),
      )
    );
  }
  const tree = height >= 400;
  return (
    `<path d="M46 100L50 20L54 100 M50 85L14 42L50 79L80 25L52 86" fill="#766145"/>` +
    repeat(58, (i) => {
      const a = rand() * 6.28,
        r = Math.sqrt(rand()),
        x = 50 + 37 * r * Math.cos(a),
        y = tree ? 33 + 23 * r * Math.sin(a) : 49 + 36 * r * Math.sin(a);
      return (
        `<ellipse cx="${x}" cy="${y}" rx="10" ry="11" fill="${green()}"/>` +
        repeat(5, () => leaf(x + rand() * 10 - 5, y + rand() * 10 - 5, 10, rand() * 360))
      );
    }) +
    (p.calendar.flowering?.length
      ? repeat(27, () => {
          const a = rand() * 6.28,
            r = Math.sqrt(rand());
          return bloom(
            50 + r * Math.cos(a) * 37,
            (tree ? 32 : 50) + r * Math.sin(a) * (tree ? 23 : 37),
            3 + rand() * 2,
          );
        })
      : '')
  );
}
export function elevation(known) {
  const top = Math.max(...known.map((p) => dimensions(p, 'height')[1]));
  const unit = top > 150 ? 30.48 : 2.54;
  const step = Math.ceil(top / unit / 5),
    ceiling = step * 5 * unit;
  const ticks = Array.from(
    { length: 6 },
    (_, i) =>
      `<div class="line" style="bottom:${i * 20}%"><span>${i * step}${unit > 3 ? '′' : '″'}</span></div>`,
  ).join('');
  return `<div class="elevation">${known
    .map((p, i) => {
      const [lo, hi] = dimensions(p, 'height');
      return `${i % 4 === 0 ? '<div class="group">' + ticks : ''}<button data-plant="${p.id}" title="${esc(p.name)} · ${size(p)}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" style="height:${(50 * (lo + hi)) / ceiling}%" aria-hidden="true">${silhouette(p, i)}</svg>
 <i style="bottom:${(lo * 100) / ceiling}%;height:${((hi - lo) * 100) / ceiling}%"></i>
 <span>${i + 1}. ${esc(p.name)}<small>${size(p)}</small></span></button>${i % 4 === 3 || i === known.length - 1 ? '</div>' : ''}`;
    })
    .join(
      '',
    )}</div><small>Shared vertical scale · Brackets show the estimated range. Forms and colours are illustrative.</small>`;
}

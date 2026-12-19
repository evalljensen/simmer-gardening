// Original illustrations for the monthly essays. All dimensions are illustrative.
const wood = '#885f42',
  green = '#456849',
  leaf = '#83a06a',
  berry = '#b74267',
  water = '#7fb4be';
const line = (d, color = wood, width = 2, dash = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash || 'none'}"/>`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const box = (x, y, w, h, c, r = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const label = (x, y, text, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="#303f35" font-family="Arial,sans-serif" font-size="13" font-weight="500">${text}</text>`;
const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const blade = (x, y, a, scale = 1, c = leaf) =>
  group(
    `translate(${x} ${y}) rotate(${a}) scale(${scale})`,
    fill('M0 0Q-17 -14 0 -32Q17 -14 0 0', c) + line('M0 0V-25', '#edecc7', 1),
  );
function flower(x, y, r = 1, c = berry) {
  return group(
    `translate(${x} ${y}) scale(${r})`,
    repeat(5, (i) => group(`rotate(${72 * i})`, dot(0, -6, 5, c))) + dot(0, 0, 3, '#f6cc76'),
  );
}
const both = (left, right) => label(85, 186, left) + label(255, 186, right);
const floor = line('M15 156H325', '#b2aa95', 1.5);
const divider = line('M170 12V162', '#d3d2c5', 1, '2 5');

function maple() {
  const stones = repeat(3, (i) =>
    repeat(4, (j) =>
      box(
        17 + j * 77 + (i % 2) * 8,
        116 + i * 18,
        74,
        16,
        ['#c8bcaa', '#ded6c5', '#cdc9bb'][(i + j) % 3],
        5,
      ),
    ),
  );
  return (
    stones +
    fill(
      'M45 117Q76 94 53 64L42 43Q62 60 68 73L85 46L113 25Q78 61 76 79Q111 78 155 55Q223 26 280 81Q212 32 154 65Q108 88 75 86L77 117Z',
      '#765239',
    ) +
    line(
      'M84 49L60 24M67 30L42 24M97 38L91 16M109 28L134 17M126 70Q143 38 158 23M146 42L128 26M170 53L201 18M184 38L178 19M205 48Q248 12 299 52M264 33L280 15M260 65Q303 62 319 107M289 70L314 60M151 61L177 78L231 79M192 79L219 67M111 78L138 91L160 92',
      wood,
      2.5,
    ) +
    [
      [61, 26],
      [106, 24],
      [149, 30],
      [192, 25],
      [265, 21],
      [302, 51],
      [306, 86],
      [225, 76],
    ]
      .map(([x, y]) => repeat(4, (i) => blade(x + i * 4, y + 3 * i, 40 * i - 35, 0.45, '#9a5056')))
      .join('') +
    label(211, 108, 'Low, open branch')
  );
}
function rose() {
  return (
    floor +
    line('M27 155Q111 34 303 121', wood, 7) +
    [
      [68, 111],
      [116, 85],
      [166, 81],
      [226, 91],
      [277, 111],
    ]
      .map(([x, y], i) => {
        const h = [50, 45, 57, 50, 40][i];
        return (
          line(`M${x} ${y}q-10 -22 3 -${h}`, green, 3) +
          blade(x - 2, y - 18, -55, 0.76) +
          blade(x - 1, y - 27, 62, 0.68, green) +
          flower(x + 3, y - h, 1.2, i % 2 ? berry : '#dc8366')
        );
      })
      .join('') +
    label(176, 137, 'Last year’s cane') +
    line('M169 92V120', '#978979', 1, '2 3')
  );
}
function cherries() {
  const tree = line(
    'M122 154Q115 109 126 73M122 114L76 73M97 92L58 92M125 83L155 58M124 89L111 48M108 103L90 51',
    wood,
    4,
  );
  const crocuses = repeat(
    3,
    (i) =>
      line(`M${32 + i * 17} 156l-5 -26 M${32 + i * 17} 156l6 -29`, green, 2) +
      dot(31 + i * 17, 131, 5, '#9373a7'),
  );
  return (
    floor +
    divider +
    repeat(2, (i) =>
      group(
        `translate(${i * 170} 0)`,
        dot(40, 43, 16, '#ecc674') +
          line(
            i ? 'M34 65L34 76M46 62L48 71M58 54L66 66' : 'M34 66L33 119M46 62L60 119M58 54L87 118',
            '#d6aa48',
            2,
            '4 4',
          ) +
          tree +
          (i
            ? repeat(6, (j) =>
                dot(51 + j * 17, [85, 68, 76, 51, 72, 65][j], 23, [green, leaf, '#638154'][j % 3]),
              ) + box(37, 148, 108, 8, '#a0a894')
            : crocuses),
      ),
    ) +
    both('Before leaf-out', 'After leaf-out')
  );
}
function hydrangea() {
  const buds = (x, y) => blade(x, y, -40, 0.52) + blade(x, y, 40, 0.52);
  return (
    divider +
    floor +
    line('M83 155L85 44M84 98L55 68M84 127L116 84', wood, 5) +
    buds(85, 44) +
    buds(55, 68) +
    buds(116, 84) +
    line('M197 152Q218 141 254 155L295 151', wood, 6) +
    line('M252 153Q269 87 249 48', green, 4) +
    repeat(3, (i) => blade(258, 139 - i * 21, i % 2 ? -58 : 48, 1.2, i % 2 ? green : leaf)) +
    repeat(6, (i) =>
      flower(249 + 18 * Math.cos(i * 1.05), 46 + 13 * Math.sin(i * 1.05), 0.92, '#8c7eb5'),
    ) +
    flower(248, 46, 1.1, '#ac9ed4') +
    both('Buds on old wood', 'New spring shoot')
  );
}
function herbs() {
  const pores = (wet) =>
    box(21, 28, 128, 123, wet ? '#a0cdd0' : '#fcf9e9', 10) +
    repeat(4, (i) =>
      repeat(4, (j) => {
        const x = 39 + j * 30 + (i % 2) * 4,
          y = 45 + i * 29;
        return (
          dot(x, y, 15, wet ? '#c6dee0' : '#a0cdd0') +
          dot(x, y, 12, ['#b7936e', '#caa27d', '#9b795e'][(i + j) % 3])
        );
      }),
    ) +
    line('M84 12Q60 50 94 106L84 136M82 70L53 90L42 113M88 94L118 117', '#70512f', 3);
  return (
    divider +
    pores(false) +
    group('translate(170 0)', pores(true)) +
    both('Air and water', 'Water fills the gaps')
  );
}
function leafPair() {
  return (
    divider +
    repeat(2, (i) =>
      group(
        `translate(${85 + 170 * i} 148)`,
        fill('M0 -12C-83 -50 -32 -116 0 -132C32 -116 83 -50 0 -12', '#e1d575') +
          line(
            'M0 9V-126' +
              repeat(
                6,
                (n) =>
                  `M0 -${21 + n * 15}q-24 -13 -${[24, 33, 37, 38, 31, 19][n]} -27 M0 -${21 + n * 15}q24 -13 ${[24, 33, 37, 38, 31, 19][n]} -27`,
              ),
            i ? '#bcad50' : green,
            i ? 1.5 : 3,
          ),
      ),
    ) +
    both('Pale between veins', 'Evenly pale')
  );
}
function canes() {
  const berryBunch = (x, y) =>
    repeat(6, (i) =>
      dot(x + (i % 3) * 6, y + Math.floor(i / 3) * 6, 4, i % 2 ? '#bf4766' : '#a4314a'),
    ) + dot(x + 6, y + 11, 4, berry);
  return (
    floor +
    divider +
    repeat(2, (i) =>
      group(
        `translate(${170 * i} 0)`,
        line('M55 162Q86 142 111 165M79 154L85 167', wood, 3) +
          line('M78 156Q57 64 102 36', i ? wood : green, 4) +
          (i
            ? repeat(3, (j) => {
                const x = j === 2 ? 84 : 74,
                  y = 127 - j * 36,
                  side = j % 2 ? -1 : 1;
                return (
                  line(`M${x} ${y}l${36 * side} -24v13`, green, 2.5) +
                  blade(x + 21 * side, y - 12, side * 27, 0.8) +
                  berryBunch(x + 36 * side - 6, y - 10)
                );
              })
            : repeat(5, (j) =>
                blade(
                  [73, 73, 73, 80, 95][j],
                  134 - j * 23,
                  j % 2 ? -54 : 51,
                  1.1,
                  j % 2 ? leaf : green,
                ),
              )),
      ),
    ) +
    both('First summer', 'Second summer')
  );
}
function bulbs() {
  const roots = repeat(6, (i) =>
    line(`M${71 + i * 5} 132q${(i - 3) * 8} 7 ${(i - 3) * 10} 26`, '#a48258', 1.5),
  );
  return (
    divider +
    roots +
    group('translate(170 0)', roots) +
    repeat(5, (i) => {
      const w = 56 - i * 10;
      return fill(
        `M85 22C85 56 ${85 - w * 1.9} 120 85 134C${85 + w * 1.9} 120 85 22 85 22Z`,
        ['#a37447', '#f7dfab', '#bd9755', '#fff1c6', '#d2b776'][i],
      );
    }) +
    blade(85, 116, 0, 1.65) +
    box(64, 128, 42, 7, wood) +
    blade(251, 65, -8, 1.4) +
    blade(257, 67, 29, 1.16, green) +
    fill('M255 57C177 59 179 140 255 135C329 140 330 56 255 57Z', '#9e734e') +
    fill('M255 64C190 63 193 131 255 128C315 131 319 63 255 64Z', '#f2d5a3') +
    both('Bulb · daffodil', 'Corm · crocus')
  );
}
function moss() {
  return (
    divider +
    floor +
    repeat(2, (i) =>
      group(
        `translate(${85 + i * 170} 151)`,
        line('M0 0Q-12 -76 0 -112', green, 3) +
          repeat(7, (j) =>
            blade(
              -5,
              -j * 14,
              (j % 2 ? -1 : 1) * (i ? 52 : 15),
              1.08,
              i ? (j % 2 ? leaf : green) : '#948455',
            ),
          ),
      ),
    ) +
    both('Dry shoot', 'After rain')
  );
}
function pear() {
  return (
    floor +
    line('M164 155V115L112 83M164 115L216 83', wood, 12) +
    line('M112 83L80 46M216 83L245 42', green, 8) +
    line('M103 88L117 76M208 77L221 89', '#dca468', 6) +
    blade(87, 58, -65, 1.25) +
    blade(242, 52, 70, 1.25) +
    flower(80, 45, 1.6, '#d68b90') +
    flower(245, 42, 1.6, '#d68b90') +
    line('M101 41Q163 3 222 39', '#93643e', 1.7, '3 4') +
    fill('M224 40l-6 -9l-5 8Z', wood) +
    label(67, 111, 'Red Bartlett') +
    label(272, 111, 'Bosc') +
    label(164, 182, 'Shared roots')
  );
}

const drawings = {
  maple,
  rose,
  cherries,
  hydrangea,
  herbs,
  berries: leafPair,
  canes,
  bulbs,
  moss,
  pear,
};
const graphic = (body, description) =>
  `<svg role="img" aria-label="${description}" viewBox="0 0 340 198">${body}</svg>`;

export function bloomOverlap(start) {
  // Inclusive days. Azalea flowers from April 6 through 15, companion for ten days.
  return Math.max(0, Math.min(15, start + 9) - Math.max(6, start) + 1);
}
export const shadowLength = (degrees) => 10 / Math.tan((degrees * Math.PI) / 180);

export function illustration(id, value, caption) {
  if (id === 'pink') {
    const days = bloomOverlap(value),
      left = Math.max(6, value);
    const message = days ? `${days} day${days === 1 ? '' : 's'} together` : 'No overlap';
    const body =
      repeat(30, (i) => box(21 + 10 * i, 41, 1, 106, '#dbd5c9')) +
      label(22, 28, 'Azalea · April 6–15', 'start') +
      box(71, 42, 100, 26, '#d63478') +
      box(21 + 10 * (value - 1), 88, 100, 26, '#b9779d') +
      (days ? box(21 + 10 * (left - 1), 42, 10 * days, 72, '#763055', 1) : '') +
      label(22, 137, `Companion · April ${value}–${value + 9}`, 'start') +
      line('M21 150H321', '#b4b9a6', 1) +
      [1, 5, 10, 15, 20, 25, 30].map((n) => label(26 + 10 * (n - 1), 171, n)).join('');
    return (
      graphic(body, `April 6–15 compared with April ${value}–${value + 9}. ${message}.`) +
      `<output>${message}</output>`
    );
  }
  if (id === 'shade') {
    const distance = shadowLength(value),
      end = 96 + 10 * distance;
    const x = 96 - 50 * Math.cos((value * Math.PI) / 180),
      y = 56 - 50 * Math.sin((value * Math.PI) / 180);
    const body =
      floor +
      box(96, 151, end - 96, 10, '#799287') +
      line('M96 156V56', wood, 4) +
      line(`M${x} ${y}L${end} 156`, '#c78828', 2, '4 4') +
      dot(x, y, 8, '#e8ad43') +
      dot(96, 56, 6, green) +
      label(64, 119, '10 ft') +
      label(36, 54, value + '°') +
      label((96 + end) / 2, 182, distance.toFixed(1) + ' ft');
    return (
      graphic(body, `Sun at ${value} degrees. Shadow reaches ${distance.toFixed(1)} feet.`) +
      `<output>${distance.toFixed(1)} ft of shadow</output>`
    );
  }
  return graphic(drawings[id](), caption);
}
export function figure(article) {
  const { id, caption } = article;
  const control =
    id === 'pink'
      ? ['Companion’s first day in April', 1, 21, 10]
      : id === 'shade'
        ? ['Sun angle above the horizon', 25, 70, 60]
        : null;
  return `<figure class="lesson-figure"><div class="illustration">${illustration(id, control?.[3], caption)}</div>
 ${control ? `<label>${control[0]}<input type="range" data-figure="${id}" min="${control[1]}" max="${control[2]}" value="${control[3]}"></label>` : ''}
 <figcaption>${caption}</figcaption></figure>`;
}

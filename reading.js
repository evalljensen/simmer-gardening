import { months, monthName } from './garden.js';
import {
  state as S,
  local,
  now,
  areas,
  areaName,
  esc,
  icon,
  external,
  rule,
  options,
  actionCheck,
} from './ui.js';
import { areaPhoto } from './survey.js';

// Chapter starts are specific to the linked edition. Do not interpolate other pages.
export const books = [
  {
    id: 'allison',
    title: '365 Days of Gardening',
    by: 'Christine Allison · HarperCollins, 1995',
    icon: 'Flower2',
    url: 'https://books.google.com/books/about/365_Days_of_Gardening.html?id=dgoJL227ZpkC',
    pages: { 3: 2, 4: 34, 5: 68 },
  },
  { id: 'tilth', title: 'Tilth', by: 'Regional guide · Edition unconfirmed', icon: 'Sprout' },
  {
    id: 'stewart',
    title: 'Martha Stewart',
    by: 'Month-by-month guide · Edition unconfirmed',
    icon: 'Leaf',
  },
];

// These are original questions for this garden, not summaries of the books.
export const readings = [
  [
    'Raised retaining wall',
    'The shape of the maple',
    'From the patio, trace the branches of the Japanese maple against the wall. Which low branches give the tree its shape?',
    'Look for a winter observation you can make without pruning.',
    'Check how to protect shallow roots in wet soil.',
    'Sketch the outline you want to keep when the leaves return.',
  ],
  [
    'Lower rose garden',
    'Thirteen roses, different needs',
    'Before reaching for the pruners, compare the buds and vigor of the roses by the wall. Which ones actually rebloom?',
    'Find a rose tip and note which type of rose it assumes.',
    'Check the local frost guidance before choosing a pruning day.',
    'Look for a way to stagger the bushes in height.',
  ],
  [
    'Cherry tree border',
    'First color under the cherries',
    'Look for Blue Marlin in the cherry border and side yard. Which clumps can you identify from their flowers?',
    'Choose one March entry to try on a short garden walk.',
    'Look for advice on leaving green bulb foliage intact.',
    'Notice how a repeated color might connect both sides of the driveway.',
  ],
  [
    'Backyard',
    'A companion for the pink azalea',
    'When the big azalea turns pink, what else is pink on that exact day? Photograph the dogwood and rhododendrons from the same spot.',
    'Pick one April tip about watching for signs of spring.',
    'Check which spring conditions can move bloom dates in Seattle.',
    'Look for a way to repeat one strong color across a border.',
  ],
  [
    'Backyard',
    'What flowers at the same time?',
    'Compare this month’s blooms with the azalea’s actual peak. Which shrubs overlap, and which come a few weeks too late?',
    'Choose one observation to repeat next May.',
    'Check when a finished rhododendron can be tidied without losing new buds.',
    'Look for a quieter color or a foliage texture to set off the pink.',
  ],
  [
    'Back herb garden',
    'A border for the table',
    'Stand by the patio and look along the herb bed. Where could a low edible edge fit without blocking the windows?',
    'Find a small herb-growing idea to try in a pot.',
    'Check which herbs prefer a drier root zone than mint.',
    'Look for a way to repeat a leaf shape along the stone.',
  ],
  [
    'Roadside border',
    'Blueberries along the road',
    'Visit the three roadside blueberries on a warm day. Is the root zone evenly moist under the mulch?',
    'Pick one summer watering tip to assess against the actual soil.',
    'Check advice for berries in a dry Northwest summer.',
    'Consider how the planting looks from the road as the fruit ripens.',
  ],
  [
    'Patio',
    'Shade for the stone circle',
    'At snack time, map the shade over the concrete. Where would the stone seats, table and fruit trees fit if you lifted part of the slab?',
    'Find a cooling idea to test with a movable chair.',
    'Check mature spread and water needs before choosing the walnut.',
    'Sketch a circle of seats with a clear route back to the table.',
  ],
  [
    'Vegetable garden',
    'A second season',
    'Look along the raspberry row. Where could you fit a short autumn crop without disturbing new canes?',
    'Choose a late-season tip to compare with the space you have.',
    'Check the Seattle sowing window before ordering seed.',
    'Look for a way to make an edible border attractive after harvest.',
  ],
  [
    'Flowering lawn',
    'A spring map in autumn',
    'Use last spring’s photos to mark the gaps between the planted bulbs. Where do you still need evidence before buying more?',
    'Look for a bulb tip that fits an established lawn.',
    'Check drainage and planting depth for cool, wet soil.',
    'Sketch two or three drifts that follow the curve of the drive.',
  ],
  [
    'Back path',
    'The path after rain',
    'From firm ground, see where water collects on the steps. Which mossy rocks can stay and which treads need clearing?',
    'Find an autumn cleanup idea worth keeping.',
    'Check how to protect soil on a wet slope.',
    'Look for a rhythm of evergreen shapes along the turns.',
  ],
  [
    'Patio',
    'The winter view from the table',
    'Look back at the patio from indoors. Which view should the new fruit border frame, and where would you keep open sky?',
    'Pick a winter entry that gives you something to notice outdoors.',
    'Compare winter light with what a fruit tree will need in summer.',
    'Sketch the view through a future canopy, leaving room for the table.',
  ],
];
const keyFor = (book, month, year) => `${year}-${month}-${book.id}`;
const page = (book, m) => (book.pages?.[m] ? ` · p. ${book.pages[m]}` : '');

export function readingPreview(m, y) {
  const read = books.filter((b) => local.checks['read-' + keyFor(b, m, y)]).length;
  const [area, title] = readings[m - 1];
  return `<button class="reading-preview" data-review="library" data-period="${m}">
 ${icon('BookOpenText', 22)}<span><small>${monthName(m)} reading · ${esc(area)}</small>
 <strong>${esc(title)}</strong><small>${esc(books[0].title)}${page(books[0], m)}${read ? ' · ' + read + ' of ' + books.length + ' read' : ''}</small></span>${icon('ArrowRight', 18)}</button>
 ${books
   .map((book) => {
     const key = keyFor(book, m, y),
       entry = local.reading[key];
     return entry?.target === 'task'
       ? actionCheck('book-task-' + key, entry.note, book.title + ' · ' + areaName(entry.area))
       : '';
   })
   .join('')}`;
}
function bookCard(book, index, m, y) {
  const key = keyFor(book, m, y),
    checked = !!local.checks['read-' + key],
    entry = local.reading[key];
  const today = now();
  const daily = book.id === 'allison';
  const date =
    daily && m === today.month && y === today.year
      ? ' · Look for ' + monthName(m) + ' ' + today.day
      : '';
  return `<article class="book-card book-${book.id}">
 <div class="book-band">${icon(book.icon, 22)}<span>${monthName(m)}${page(book, m)}</span></div>
 <h3>${esc(book.title)}</h3><small>${esc(book.by)}</small>
 <p>${esc(readings[m - 1][3 + index])}</p>
 ${daily ? `<small>${external(book.url, 'Google Books')}${date}</small>` : ''}
 ${entry ? `<p class="book-excerpt">${esc(entry.note)}</p><small>${esc(areaName(entry.area))} · ${destination(entry, m)}</small>` : ''}
 <div class="book-actions">
 <label class="choice"><input type="checkbox" data-check="read-${key}" aria-label="Read ${esc(book.title)} for ${monthName(m)} ${y}" ${checked ? 'checked' : ''}>Read</label>
 <button class="text" data-book-note="${key}">${icon('NotebookPen', 15)} ${entry ? 'Edit note' : 'Add note'}</button>
 </div></article>`;
}
export function gardenLibrary() {
  const m = S.readingMonth,
    y = S.year;
  const [area, title, question] = readings[m - 1],
    photo = areaPhoto(area);
  const year = now().year;
  return `<div class="shelf"><div class="bar"><h2>Garden library</h2>
 <select aria-label="Reading year" id="year">${options(
   [...new Set([year - 1, year, year + 1, y])].sort().map((n) => [n, n]),
   y,
 )}</select></div>
 <div class="reading-months">${months.map((name, i) => `<button data-reading-month="${i + 1}" aria-label="${monthName(i + 1)}" aria-pressed="${m === i + 1}">${name}</button>`).join('')}</div>
 <div class="reading-question">
 <div><small>${monthName(m)} · ${esc(area)}</small><h2>${esc(title)}</h2><p>${esc(question)}</p>
 <button class="text" data-area="${esc(area)}" data-cell="${m}">Explore this area ${icon('ArrowRight', 14)}</button></div>
 ${photo ? `<figure><img src="${esc(photo.path)}" alt="${esc(photo.title)}"><figcaption>Garden walk · ${esc(photo.date)}</figcaption></figure>` : ''}</div>
 <p class="muted">Choose a daily entry or the month’s chapter. The questions below are for your garden. Page numbers refer to the linked edition.</p>
 <div class="book-grid">${books.map((b, i) => bookCard(b, i, m, y)).join('')}</div></div>`;
}
function destination(entry, m) {
  const arrow = icon('ArrowRight', 13);
  if (entry.target === 'idea')
    return `<button class="text" data-vision="${esc(entry.area)}">My vision ${arrow}</button>`;
  if (entry.target === 'task')
    return `<button class="text" data-book-tasks="${m}">${monthName(m)} tasks ${arrow}</button>`;
  return `<button class="text" data-page="Journal">Journal ${arrow}</button>`;
}
const targetNames = { note: 'Journal only', idea: 'My vision', task: 'This month' };
export function bookNoteForm(key) {
  const [year, month, id] = key.split('-'),
    book = books.find((b) => b.id === id);
  const saved = local.reading[key];
  return `<small class="eyebrow">${monthName(+month)} ${year} · Reading note</small>
 <h2>${esc(book.title)}</h2>
 <form id="book-note"><input type="hidden" name="key" value="${esc(key)}">
 <label>What would you like to remember or try?<textarea name="note" maxlength="800" rows="4" required>${esc(saved?.note)}</textarea></label>
 <label>Garden area<select name="area">${areas(saved?.area || readings[month - 1][0])}</select></label>
 <label>Where should this note appear?<select name="target">${options(Object.entries(targetNames), saved?.target || 'note')}</select></label>
 <small>All notes appear in Journal. A task appears only in ${monthName(+month)} ${year}. An idea stays in the selected area’s vision.</small>
 <div class="controls"><button class="primary">Save note</button>${saved ? `<button type="button" class="text" data-book-remove="${esc(key)}">Delete note</button>` : ''}</div></form>`;
}
export function readingNotes(area) {
  const entries = Object.entries(local.reading)
    .filter(([, e]) => !area || (e.target === 'idea' && (area === 'all' || e.area === area)))
    .sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true }));
  if (!entries.length) return '';
  return (
    rule(area ? 'Ideas from your reading' : 'Reading notes') +
    entries
      .map(([key, entry]) => {
        const [year, month, id] = key.split('-');
        return `<article class="entry book-entry"><small>${monthName(+month)} ${year} · ${esc(books.find((b) => b.id === id).title)} · ${esc(areaName(entry.area))} · ${targetNames[entry.target]}</small>
 <p>${esc(entry.note)}</p><button class="text" data-book-note="${key}">Edit note</button></article>`;
      })
      .join('')
  );
}

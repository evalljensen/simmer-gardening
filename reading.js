import { months, monthName } from './garden.js';
import { state as S, local, areas, areaName, esc, icon, external, rule, options, D } from './ui.js';
import { essays } from './essays.js';
import { figure } from './readingFigures.js';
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

const references = {
  crocus: { label: 'RHS · Crocuses', url: 'https://www.rhs.org.uk/plants/crocus/growing-guide' },
  phenology: {
    label: 'USA National Phenology Network · Seasonal timing',
    url: 'https://www.usanpn.org/about/phenology',
  },
  sun: { label: 'NOAA · Solar angles', url: 'https://gml.noaa.gov/grad/solcalc/' },
  mossLife: {
    label: 'RHS · Mosses in gardens',
    url: 'https://www.rhs.org.uk/biodiversity/algae-lichens-liverworts-moss',
  },
  pear: {
    label: 'University of Minnesota Extension · Pears',
    url: 'https://extension.umn.edu/fruit/growing-pears',
  },
  pollination: {
    label: 'RHS · Fruit pollination',
    url: 'https://www.rhs.org.uk/advice/beginners-guide/fruit-basics/fruit-pollination',
  },
};

export function readingPreview(month) {
  const essay = essays[month - 1];
  return `<button class="reading-preview" data-review="library" data-period="${month}">
 ${icon('BookOpenText', 22)}<span><small>${monthName(month)} reading · ${esc(essay.topic)}</small><strong>${esc(essay.title)}</strong></span>${icon('ArrowRight', 18)}</button>`;
}

function gardenPhoto(essay) {
  const photo =
    D.media.find((f) => f.kind === 'survey' && f.id === essay.photo && f.path) ||
    areaPhoto(essay.area);
  if (photo)
    return `<figure class="essay-photo"><img src="${esc(photo.path)}" alt="${esc(photo.title)}"><figcaption>${esc(photo.title)} · ${esc(photo.date)}</figcaption></figure>`;
  // The vegetable garden has no public walkthrough frame.
  if (essay.id === 'canes' && D.credits.raspberry)
    return `<figure class="essay-photo"><img src="images/raspberry.jpg" alt="Raspberries on a cane"><figcaption><button data-credit="raspberry">Reference photo ${icon('ArrowUpRight', 13)}</button></figcaption></figure>`;
  return '';
}
function furtherReading(essay, m) {
  const [daily, regional, design] = books;
  const page = daily.pages[m];
  return `<section class="essay-sources"><h3>Further reading</h3>
 <div>${essay.sources
   .map((id) => {
     const ref = references[id] || D.care.sources[id];
     return external(ref.url, ref.label);
   })
   .join('')}</div>
 <details><summary>${icon('BookOpen', 15)} On the bookshelf</summary>
 <p>${external(daily.url, daily.title)} · ${esc(daily.by)}${page ? ` · ${monthName(m)} begins on p. ${page}` : ''}</p>
 <p>${esc(regional.title)} · ${esc(regional.by)}</p><p>${esc(design.title)} · ${esc(design.by)}</p>
 <small>These essays were written for your Seattle garden. The books are separate reading companions.</small>
 </details></section>`;
}
export function gardenLibrary() {
  const m = S.readingMonth,
    essay = essays[m - 1],
    previous = m === 1 ? 12 : m - 1,
    next = (m % 12) + 1;
  const photo = gardenPhoto(essay);
  return `<div class="shelf">
 <div class="reading-months" role="group" aria-label="Monthly essays">${months.map((name, i) => `<button data-reading-month="${i + 1}" aria-label="${monthName(i + 1)} · ${esc(essays[i].title)}" aria-pressed="${m === i + 1}">${name}</button>`).join('')}</div>
 <article class="garden-essay" aria-labelledby="essay-title">
 <header class="essay-intro">
 <div><small class="eyebrow">${monthName(m)} · ${esc(essay.topic)}</small>
 <h2 id="essay-title" aria-live="polite">${esc(essay.title)}</h2>
 <p>${esc(essay.lead)}</p>
 <small class="essay-place">${icon('MapPin', 14)} ${esc(essay.area)}</small></div>
 ${photo}</header>
 <div class="essay-layout">
 <p>${esc(essay.opening)}</p>
 ${figure(essay)}
 <section><h3>${esc(essay.heading)}</h3>
 <p>${esc(essay.explanation)}</p>
 <p>${esc(essay.close)}</p></section></div>
 ${furtherReading(essay, m)}
 </article>
 <div class="essay-pager">${[previous, next].map((n, i) => `<button data-reading-month="${n}"><small>${i ? '' : '← '}${monthName(n)}${i ? ' →' : ''}</small>${esc(essays[n - 1].title)}</button>`).join('')}</div></div>`;
}

// Earlier versions saved book-specific notes. They remain editable in Journal and My vision.
const targetNames = { note: 'Journal', idea: 'My vision' };
export function bookNoteForm(key) {
  const [year, month, id] = key.split('-'),
    book = books.find((b) => b.id === id);
  const saved = local.reading[key];
  return `<small class="eyebrow">${monthName(+month)} ${year} · Reading note</small>
 <h2>${esc(book.title)}</h2>
 <form id="book-note"><input type="hidden" name="key" value="${esc(key)}">
 <label>Note<textarea name="note" maxlength="800" rows="4" required>${esc(saved.note)}</textarea></label>
 <label>Garden area<select name="area">${areas(saved.area)}</select></label>
 <label>Show in<select name="target">${options(
   [
     ['note', 'Journal'],
     ['idea', 'Journal and My vision'],
   ],
   saved.target,
 )}</select></label>
 <div class="controls"><button class="primary">Save note</button><button type="button" class="text" data-book-remove="${esc(key)}">Delete note</button></div></form>`;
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

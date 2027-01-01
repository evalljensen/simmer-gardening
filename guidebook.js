import { D, state as S, view, options, esc, icon } from './ui.js';
import { monthName, months, range } from './garden.js';
import { addButton, areaCheck, benefit, dollars, guideRows, hasWindow, onList,
  orderSource, privateChoice, pageOrders, pageZones, primaryArea, zoneName } from './orders.js';

const winterChapters = ['Winter shopping', 'Full order', 'Suppliers', 'Planting depths',
  'Map key', '#7 · Fern & inside-out flower', '#7 · White flowers', '#7 · Brighter edge',
  '#2 · Shade', '#2 · Morning sun', '#1 · Lawn curve', '#3 · Trough', '#10 · Road', 'Photo index'];
const seasonalChapters = ['The five areas', '#1 · Lawn curve', '#7 & #2 · Shade', '#3 & #10 · Carport & road',
  'Quantities', 'Season comparison', 'Schedule'];
const chapter = (id, n) => {
  const title = D.guide_orders.references?.[id]?.pages[n-1]?.title ||
    D.guide_orders.guides[id]?.pages?.[n-1]?.title;
  if (title) return title;
  if (D.garden.starter) return pageZones(id,n).map(zoneName).join(' · ') || 'Guide';
  if (id === 'winter-buying') return winterChapters[n-1];
  if (id === 'after-the-crocuses') return seasonalChapters[n-1];
  return pageZones(id, n).map(zoneName).join(' · ') || 'Guide';
};

export function guideSummary(id, inReader = false) {
  const key = orderSource(id);
  const guide = D.guide_orders.guides[key];
  if (!guide) return '';
  const rows = guideRows({ plan: key });
  const saved = rows.filter(r => onList(r.key)).length;
  const bought = rows.filter(r => r.checked).length;
  const shortcut = guide.pages?.findIndex(p => p?.shortcut && p.title) ?? -1;
  const jump = shortcut < 0 ? '' : inReader
    ? `<button class="text" data-turn="${shortcut+1}">${esc(guide.pages[shortcut].title)} ${icon('ArrowRight', 15)}</button>`
    : `<a href="#journal/${esc(id)}/page/${shortcut+1}">${esc(guide.pages[shortcut].title)} ${icon('ArrowRight', 15)}</a>`;
  const description = guide.description || !D.garden.starter && {
    'winter-buying': 'How to choose and plant the same 68 plants as the area guide. Both use one list.',
    'winter-by-area': 'The 68-plant layout. The winter buying guide explains the same order.',
    'after-the-crocuses': 'Only seasonal extras are listed. Use the newer winter guide for the first order.',
    'edibles-2027': 'Compare picking windows by area. One seed pack can supply several beds.',
    'mail-order-2027': 'Compare flower windows. Check the seasonal plan for overlapping bulb orders.',
  }[id] || 'These are suggestions. Save a plant to consider it for this bed.';
  return `<div class="guide-summary"><b>${esc(guide.title)} · ${rows.length} options</b>
    <span>${esc(description)}</span>${jump}${saved || bought ? `<small>${saved} saved · ${bought} purchased</small>` : ''}</div>`;
}

function pageLinks(page) {
  return page.links.map(([to,label,x,y,w,h]) => {
    const style = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
    if (typeof to === 'number')
      return `<button style="${style}" data-turn="${to}" aria-label="Page ${to}${label ? ' · ' + esc(label) : ''}"></button>`;
    if (!to.startsWith('https://')) return '';
    return `<a style="${style}" href="${esc(to)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label || new URL(to).hostname)}"></a>`;
  }).join('');
}

// Compare a proposal with the recorded inventory in this bed. The PDF's dates
// are an illustration of what could change, never inventory or purchase evidence.
export function comparisonHint(row, zone) {
  if (zone === 'dog') return 'Three proposed planters. No planted inventory recorded here.';
  const current = view(primaryArea(zone), 'planted');
  if (!current.plants.length) return 'Check what is growing here first. Inventory is incomplete.';
  const dates = row.pick ? current.harvest : current.blooms;
  const active = months.flatMap((_,i) => hasWindow(row, i+1) ? [i+1] : []);
  if (!active.length) return 'Adds foliage. Check mature spread before planting.';
  const gaps = active.filter(m => !dates[m-1].length);
  const type = row.pick ? 'harvest' : 'bloom';
  if (gaps.length) return `Could fill ${range(gaps)}. No ${type} estimated here then.`;
  const first = dates[active[0]-1];
  return `Overlaps ${first[0].name}${first.length > 1 ? ' and ' + (first.length-1) + ' more' : ''} in ${monthName(active[0])}.`;
}

function decision(row, zone) {
  const price = row.cents == null ? 'Price open' : dollars(row.cents);
  const parts = Object.entries(row.zones);
  const letter = /^[A-Z]$/.test(row.id) ? `<i aria-label="Map ${row.id}">${row.id}</i>` : '';
  return `<article class="guide-choice">
    <div class="choice-head"><b>${letter}${esc(row.name)}</b>${addButton(row)}</div>
    <span>${price} · Buy ${months[row.month-1]} ${D.guide_orders.year} · ${esc(row.plant)}</span>
    <small>${esc(row.buy)} · ${benefit(row)}</small>
    <small>${parts.map(([z,n]) => esc(zoneName(z)) + ' × ' + n).join(' · ')}</small>
    ${row.status || row.note ? `<small>${esc([row.status,row.note].filter(Boolean).join(' · '))}</small>` : ''}
    <div><p>${esc(comparisonHint(row, zone))}</p>${areaCheck(row, zone)} ${privateChoice(row)}</div></article>`;
}

function referenceLinks(page) {
  const areas = page.zones.filter(z => primaryArea(z) !== 'all').map(z =>
    `<button class="text" data-atlas-area="${esc(primaryArea(z))}">${esc(zoneName(z))} ${icon('ArrowRight', 15)}</button>`);
  return `${page.tip ? `<p>${esc(page.tip)}</p>` : ''}
    ${areas.length ? `<div><h2>Related areas in the atlas</h2></div>${areas.join('')}` : ''}`;
}

export function reader(fileUrl) {
  const { bookId: id, bookPage: n, bookZoom: zoom } = S;
  const pages = D.guide_pages[id];
  const page = pages[n-1];
  const source = orderSource(id);
  const guide = D.guide_orders.guides[source];
  const zones = pageZones(id,n);
  const rows = pageOrders(id,n);
  const choices = zones.map(z => {
    const group = rows.filter(r => r.zones[z]);
    if (!group.length) return '';
    return `${zones.length > 1 ? '<h3>'+esc(zoneName(z))+'</h3>' : ''}${group.map(r => decision(r,z)).join('')}`;
  }).join('');
  const title = !D.garden.starter && id === 'winter-buying' ? 'Winter buying guide' :
    !D.garden.starter && id === 'after-the-crocuses' ? 'After the crocuses' : guide?.title || D.garden.journal_notes?.find(n => n.id === id)?.title || 'Journal PDF';
  const label = chapter(id,n);
  const reference = D.guide_orders.references?.[id]?.pages[n-1] ||
    guide?.pages?.[n-1]?.reference;
  const count = rows.length;
  const saved = rows.filter(r => onList(r.key)).length;
  const turn = (step,arrow,text)=>`<button data-turn="${n+step}" aria-label="${text} page" ${!pages[n+step-1]?'disabled':''}>${icon(arrow,18)}</button>`;
  return `<div class="book-head"><h1>${esc(title)}</h1>
    <a href="${esc(fileUrl('plans/'+id+'.pdf'))}" download="${id}.pdf">${icon('Download',16)} Save PDF</a></div>
    <div class="book-controls">
      ${turn(-1,'ChevronLeft','Previous')}
      <select id="bookPage" aria-label="Page">${options(pages.map((_,i)=>[i+1, (i+1)+' / '+pages.length+' · '+chapter(id,i+1)]), n)}</select>
      ${turn(1,'ChevronRight','Next')}
      <button data-zoom id="zoom-page" title="Change magnification" aria-label="Zoom page, currently ${zoom} times">${zoom === 1 ? '2×' : zoom === 2 ? '3×' : 'Fit'}</button>
    </div>
    <div class="book-layout">
      <div class="page-column">
        <div class="page-scroller" tabindex="0" role="region" aria-label="Scrollable page · ${zoom}×">
          <div class="paper" style="width:${zoom*100}%">
            <img src="${esc(fileUrl(page.image))}" alt="Page ${n} · ${esc(label)}" width="1683" height="2178">
            ${pageLinks(page)}
          </div>
        </div>
        <details class="page-text"><summary>Read as text</summary><p>${esc(page.text)}</p></details>
      </div>
      <section class="page-decisions">
        ${reference ? referenceLinks(reference) : `<div><h2>${choices ? zones.length === 1 ? esc(zoneName(zones[0])) : 'On this page' : 'Shopping options'}</h2>
          <button class="text" data-my-list>My lists ${icon('ArrowRight',15)}</button></div>
        ${choices ? `<p class="guide-summary">${count} ${count === 1 ? 'option' : 'options'} · ${saved} saved${rows.some(r=>Object.keys(r.zones).length>1) ? ' · Shared packs count once' : ''}</p>` : guideSummary(id, true)}
        ${choices || (guide ? '<p>Select an area page above to compare the suggested plants with your garden.</p>' :
          '<p>This PDF has no linked shopping items yet. Ask your agent to connect its orders to your atlas.</p>')}
        ${saved ? `<button class="outline" data-my-list>${icon('ShoppingBasket',16)} View my lists</button>` : ''}
        ${guide ? `<button class="${saved ? 'text' : 'outline'}" data-guide-plan="${source}" ${zones.length === 1 ? 'data-buy-zone="'+zones[0]+'"' : ''}>${zones.length===1 ? 'Browse all options for this area' : 'Browse all options in this guide'}</button>` : ''}`}
        <button class="text" data-exit-guide>${icon('X',16)} Close guide</button>
      </section>
    </div>`;
}

import { places } from './atlas.js';
import { months, monthName, range, needsReview, wishlist } from './garden.js';
import {
  D, state as S, local, icon, esc, options, monthOptions, external, actionCheck, rule,
  now, plant, stock, safety, buy, link,
} from './ui.js';

export const zoneName = (id) => id === 'dog' ? 'Dog pen' : '#' + id + ' ' + places[id - 1][2];
export const dollars = (cents) => '$' + (cents / 100).toFixed(2);
export const calendarYear = () => S.calendarYear || Math.max(now().year, D.guide_orders.year);
export const zoneFor = (area) => {
  const i = places.findIndex((p) => p.slice(2).includes(area));
  return i < 0 ? 'unassigned' : String(i + 1);
};
// The dog pen has a buying plan but no confirmed inventory area.
export const primaryArea = (zone) => zone === 'unassigned' ? zone : places[Number(zone) - 1]?.[2] || 'all';
export const onList = key => !!local.checks['list-' + key] && !local.checks[key];
const visible = (checked, status, key) =>
  status === 'saved' ? onList(key) : status === 'all' || checked === (status === 'purchased');

// One check per order, including orders split across multiple atlas areas.
export function guideRows({ plan = 'all', zone = 'all', month = 0, status = 'all' } = {}) {
  const { year, guides } = D.guide_orders;
  const rows = [];
  for (const [id, guide] of Object.entries(guides)) {
    if (plan !== 'all' && id !== plan) continue;
    for (const item of guide.orders) {
      if (month && item.month !== month) continue;
      if (zone !== 'all' && !item.zones[zone]) continue;
      const key = `guide-${year}-${id}-${item.id}`;
      const checked = !!local.checks[key];
      if (visible(checked, status, key)) rows.push({ ...item, key, checked, guide: id, title: guide.title });
    }
  }
  return rows.sort((a, b) => a.month - b.month);
}

export function buyingRows(trials, {
  source = S.buySource, month = S.calendarMonth, zone = S.buyZone, status = S.buyStatus, year = calendarYear(),
} = {}) {
  const guides = year === D.guide_orders.year ? guideRows() : [];
  const includeCalendar = source === 'all' || source === 'calendar';
  const plans = guides.filter((r) =>
    (source === 'all' || source === 'pdf' || source === r.guide) &&
    (zone === 'all' || r.zones[zone]) && visible(r.checked, status, r.key));
  const rows = plans.filter((r) => !month || r.month === month);
  if (includeCalendar) {
    const wants = wishlist(D);
    for (const id of trials)
      if (!wants.some((e) => e.plant_id === id)) wants.push({ plant_id: id, plant: plant(id).name });
    for (const entry of wants) {
      const id = entry.plant_id, area = local.trials[id] || entry.location;
      // Match before month and status filters so a checked or out-of-month packet
      // never comes back as a second, generic purchase. Keep independent trials.
      const matches = guides.filter((r) => r.plant_id === id && (!area || r.zones[zoneFor(area)]));
      if (source === 'all' && matches.length) continue;
      const linked = matches.filter((r) =>
        (zone === 'all' || r.zones[zone]) && visible(r.checked, status, r.key));
      if (matches.length ? !linked.length : zone !== 'all' && zone !== zoneFor(area)) continue;
      const window = buy(id) || [];
      if (month && !window.includes(month)) continue;
      const key = 'buy-' + year + '-' + id;
      const checked = linked.length ? linked.every((r) => r.checked) : !!local.checks[key];
      if (status !== 'all' && needsReview(entry) && !area) continue;
      if (!linked.length && !visible(checked, status, key)) continue;
      rows.push({
        key, checked, plant_id: id, name: entry.plant, area, linked, window,
        review: needsReview(entry) && !area,
        month: month || window[0] || 13,
      });
    }
  }
  rows.sort((a, b) => Number(!!a.review) - Number(!!b.review) || a.month - b.month);
  return { rows, plans, includeCalendar };
}

// Both winter PDFs describe one order. The earlier planting plan contributes
// only the later seasonal extras. The dog pen has no measured inventory.
export const orderSource = id => id === 'winter-buying' ? 'winter-by-area' : id;
const front = ['7', '2', '1', '3', '10'];
// The order of the letters on each printed page differs from purchase order.
const layoutKeys = {
  'edibles-2027': ['ABC', 'DEF', 'GHC', 'IJK', 'LBM', 'NPO', 'FQ', 'RD', 'LBC', 'ST', 'GQ', 'REH', 'IPT'],
  'mail-order-2027': ['BRTP', 'EZFTP', 'GHIJ', 'KLN', 'LNJ'],
  'winter-by-area': ['ABCDE', 'FGHI', 'JK', 'LM', 'N'],
  'winter-buying': ['', '', '', '', '', 'AB', 'CD', 'E', 'FG', 'HI', 'JK', 'LM', 'N', ''],
};
export function pageZones(id, page) {
  if (id === 'edibles-2027') return [page === 13 ? 'dog' : String(page)];
  if (id === 'after-the-crocuses') return ({ 2: ['1'], 3: ['7','2'], 4: ['3','10'] })[page] || [];
  if (id === 'winter-buying') {
    const zone = ['7','7','7','2','2','1','3','10'][page - 6];
    return zone ? [zone] : [];
  }
  return front[page-1] ? [front[page-1]] : [];
}
export function pageOrders(id, page) {
  const zones = pageZones(id, page);
  const rows = guideRows({ plan: orderSource(id) }).filter(r => zones.some(z => r.zones[z]));
  const keys = layoutKeys[id]?.[page-1];
  if (keys == null) return rows;
  return [...keys].map(letter => rows.find(r => r.id === letter)).filter(Boolean);
}
export function pageFor(id, zone) {
  if (id === 'edibles-2027') return zone === 'dog' ? 13 : Number(zone);
  if (id === 'after-the-crocuses') return zone === '1' ? 2 : ['2','7'].includes(zone) ? 3 : 4;
  return front.indexOf(zone) + 1;
}
export const hasWindow = (r, month) => {
  const [a,b=a] = r.pick || r.bloom || [];
  return a && (b < a ? month >= a || month <= b : month >= a && month <= b);
};
// A fall-planted bulb with a spring bloom belongs to the following season.
const nextSeason = r => !!r.followingYear || (r.bloom?.length && r.plantMonths[0] > r.bloom[0]);
export function benefit(r) {
  const [a,b=a] = r.pick || r.bloom || [];
  if (!a) return 'Foliage';
  const time = months[a-1] + (a === b ? '' : '–' + months[b-1]);
  const { year } = D.guide_orders;
  const season = nextSeason(r) ? year + 1 : b < a ? year + '–' + String(year + 1).slice(-2) : year;
  return r.pick ? 'Pick ' + time + ' ' + season : 'Bloom ' + time + (nextSeason(r) ? ' ' + season : '');
}
export function addButton(row) {
  if (row.checked) return `<span class="bought-label">${icon('Check', 15)} Purchased</span>`;
  const saved = onList(row.key);
  return `<button class="choose-item" data-save-order="${esc(row.key)}" aria-pressed="${saved}"
    aria-label="${saved ? 'Remove from my list' : 'Add to my list'} · ${esc(row.name)}">
    ${icon(saved ? 'Check' : 'Plus', 15)} ${saved ? 'On my list' : 'Add to list'}</button>`;
}
export function guideLink(row, zone, label = 'See layout') {
  return `<button class="text" data-book="${esc(row.guide)}" data-sheet="${pageFor(row.guide,zone)}" aria-label="${label} · ${esc(zoneName(zone))}">${label} ${icon('ArrowRight', 13)}</button>`;
}
export function areaCheck(row, zone) {
  if (!zone || zone === 'dog') return '';
  const m = (row.pick || row.bloom)?.[0] || row.plantMonths[0];
  const key = row.pick ? 'food' : row.bloom?.length ? 'bloom' : 'texture';
  const year = D.guide_orders.year + (nextSeason(row) ? 1 : 0);
  return `<button class="text" data-check-site="${esc(primaryArea(zone))}" data-when="${m}" data-measure="${key}" data-for-year="${year}" aria-label="Analysis · ${esc(zoneName(zone))} in ${monthName(m)}">Analysis · ${months[m-1]} ${icon('ArrowRight', 13)}</button>`;
}

function sourceLink(row) {
  return `<a href="#journal/${esc(row.guide)}">Journal · ${esc(row.title)}</a>`;
}

function calendarRow(row) {
  const id = row.plant_id, p = plant(id);
  const note = D.monthly_plan.shopping.find((t) => t.plant_id === id)?.note;
  const timing = (row.review ? 'Review ' : 'Buy ') + range(row.window) + ' · Plant ' + range(p.calendar.planting);
  const supplier = D.suppliers.nurseries.find((n) => n.products?.[id]);
  const info = [row.area, note, safety(id)].filter(Boolean).join(' · ');
  const title = row.review || row.linked.length
    ? `<div class="order-title"><b>${esc(row.name)}</b><small>${esc(timing)}</small></div>`
    : actionCheck(row.key, row.name, timing);
  return `<article class="guide-order calendar-order">${title}
    ${info ? `<p>${esc(info)}</p>` : ''}
    ${row.linked.map((r) => actionCheck(r.key, r.name, r.title + ' · Order in ' + monthName(r.month))).join('')}
    <div class="order-links">${!row.review && !row.linked.length ? addButton(row) : ''}
      ${link(p, 'Plant profile')}
      ${supplier ? external(supplier.products[id], supplier.name) : ''}
    </div></article>`;
}

function orderRow(row) {
  const split = Object.entries(row.zones).map(([id, n]) =>
    `<div><span class="${id === S.buyZone ? 'selected' : ''}">${esc(zoneName(id))} × ${n}</span>
      ${guideLink(row, id, 'PDF')} ${areaCheck(row, id)}</div>`).join('');
  const cost = row.cents == null ? 'Price open' : dollars(row.cents);
  const p = row.plant_id && plant(row.plant_id);
  const detail = [row.note, p && safety(p.id)].filter(Boolean).join(' · ');
  return `<article class="guide-order pdf-order">
    ${actionCheck(row.key, row.name, row.buy + ' · ' + cost + ' · ' + row.plant + ' · ' + benefit(row))}
    <div class="order-zones">${split}</div>
    ${detail ? `<p>${esc(detail)}</p>` : ''}
    <div class="order-links">
      ${addButton(row)}
      ${sourceLink(row)}
      ${row.url ? external(row.url, row.supplier) : ''}
      ${row.alternative ? external(row.alternative, 'Brent & Becky’s') : ''}
      ${p ? link(p, 'Plant profile') : ''}
      ${row.status ? `<small>${esc(row.status)}</small>` : ''}
    </div></article>`;
}

export function calendarHeader() {
  const current = now().year;
  const years = [...new Set([current - 1, current, current + 1, D.guide_orders.year, calendarYear()])].sort();
  return `<label>Year<select id="calendarYear">${options(years.map((y) => [y, y]), calendarYear())}</select></label>`;
}

export function buyingFilters(rows) {
  const { guides, year } = D.guide_orders;
  const zones = places.map((p, i) => [i + 1, zoneName(String(i + 1))]);
  const priced = rows.length && rows.every((r) => r.cents != null && (S.buyStatus === 'saved' || r.guide === rows[0].guide));
  const total = priced ? dollars(rows.reduce((sum, r) => sum + r.cents, 0)) : '';
  const sources = [['all', 'All sources'], ['calendar', 'Garden calendar'], ['pdf', 'All PDF guides']];
  const filter = (key, label, html) =>
    `<label>${label}<select id="${key}">${html}</select></label>`;
  const zoneOptions = [['all', 'All zones'], ...zones, ['dog', 'Dog pen'], ['unassigned', 'Unassigned']];
  const summary = [
    S.buySource !== 'all' && (guides[S.buySource]?.title || sources.find(([id]) => id === S.buySource)?.[1]),
    S.buyZone !== 'all' && zoneOptions.find(([id]) => String(id) === S.buyZone)?.[1],
  ].filter(Boolean).join(' · ');
  const pending = buyingRows(Object.keys(local.trials).filter(id => !stock(id)), { status: 'saved', source: 'all', zone: 'all', month: 0 }).rows;
  return `<div class="list-intro">
    <span>${S.buyStatus === 'saved' ? 'Check after buying. Look in Plant &amp; sow when due.' : 'Add ideas to your list. Check after buying.'}</span>
    <button class="text" ${S.buyStatus === 'saved' ? 'data-reset-buying' : 'data-my-list data-list-year=' + calendarYear()}>${S.buyStatus === 'saved' ? 'Browse ideas' : 'My list · ' + pending.length} →</button>
  </div><div class="plan-fields">
    ${filter('calendarMonth', 'Order month', monthOptions(S.calendarMonth))}
    ${filter('buyStatus', 'Status', options([['all','All ideas'], ['saved','My list'], ['needed','Not bought'], ['purchased','Purchased']], S.buyStatus))}
    ${calendarHeader()}
    </div>
    <details class="buy-filters" data-keep="filters">
      <summary>${esc(summary || 'Filter by zone or PDF guide')}</summary>
      <div class="plan-fields">
        ${filter('buyZone', 'Zone', options(zoneOptions, S.buyZone))}
        ${filter('buySource', 'Source', options(sources, S.buySource) +
          `<optgroup label="PDF guides · ${year}">${options(Object.entries(guides).map(([id, g]) => [id, 'PDF · ' + g.title]), S.buySource)}</optgroup>`)}
      </div>
    </details>
    <div class="buy-summary"><strong>${rows.length} item${rows.length === 1 ? '' : 's'}${total ? ' · ' + total + ' for full packs' : ''}</strong>
      <button class="text" data-reset-buying>Reset filters</button></div>
    ${calendarYear() !== year && S.buySource !== 'calendar' ? `<button class="text" data-buy-year="${year}">PDF guides are for ${year} · Show ${year} →</button>` : ''}`;
}

export function buyingList(rows) {
  let previous = '';
  const items = rows.map((r) => {
    const heading = r.review ? 'Research before buying' : r.month === 13 ? 'Check timing' : monthName(r.month);
    const start = previous !== heading;
    previous = heading;
    return (start && (!S.calendarMonth || r.review) ? rule(heading) : '') + (r.guide ? orderRow(r) : calendarRow(r));
  }).join('');
  if (!items && S.buyStatus === 'saved') return '<p class="muted">No saved items in this view. Choose Browse ideas to find plants by area or PDF.</p>';
  return items || '<p class="muted">No purchases match these filters. Check the planting schedule or reset the filters.</p>';
}

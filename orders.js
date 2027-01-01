import { places } from './atlas.js';
import { months, monthName, needsReview, wishlist, shoppingLists } from './garden.js';
import {
  D, state as S, local, icon, esc, options,
  now, plant, buy,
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
// The former single list expressed interest without committing to a purchase.
export const priority = key => local.priorities[key] || (local.checks['list-' + key] ? 'maybe' : '');
export const onList = key => !!priority(key) && !local.checks[key];
export function setPriority(key, choice) {
  if (choice && !Object.hasOwn(shoppingLists, choice)) return;
  delete local.checks['list-' + key];
  if (choice) local.priorities[key] = choice;
  else delete local.priorities[key];
}
export const rank = row => row.checked ? 4 : ({ will: 0, maybe: 1, cool: 2 })[priority(row.key)] ?? 3;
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
      if (status === 'needed' && needsReview(entry) && !area && !onList(key)) continue;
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
export const orderSource = id => !D.garden?.starter && id === 'winter-buying' ? 'winter-by-area' : id;
const front = ['7', '2', '1', '3', '10'];
// The order of the letters on each printed page differs from purchase order.
const layoutKeys = {
  'edibles-2027': ['ABC', 'DEF', 'GHC', 'IJK', 'LBM', 'NPO', 'FQ', 'RD', 'LBC', 'ST', 'GQ', 'REH', 'IPT'],
  'mail-order-2027': ['BRTP', 'EZFTP', 'GHIJ', 'KLN', 'LNJ'],
  'winter-by-area': ['ABCDE', 'FGHI', 'JK', 'LM', 'N'],
  'winter-buying': ['', '', '', '', '', 'AB', 'CD', 'E', 'FG', 'HI', 'JK', 'LM', 'N', ''],
};
// New guides record the printed area and ordered item IDs per page.
const sheets = id => D.guide_orders?.guides?.[id]?.pages;
export function pageZones(id, page) {
  if (sheets(id)) {
    const zone = sheets(id)[page-1]?.zone;
    return zone && (places[Number(zone)-1] || zone === 'dog') ? [String(zone)] : [];
  }
  if (D.garden?.starter) return [];
  if (id === 'edibles-2027') return [page === 13 ? 'dog' : String(page)];
  if (id === 'after-the-crocuses') return ({ 2: ['1'], 3: ['7','2'], 4: ['3','10'] })[page] || [];
  if (id === 'winter-buying') {
    const zone = ['7','7','7','2','2','1','3','10'][page - 6];
    return zone ? [zone] : [];
  }
  return layoutKeys[id] && front[page-1] ? [front[page-1]] : [];
}
export function pageOrders(id, page) {
  const zones = pageZones(id, page);
  const rows = guideRows({ plan: orderSource(id) }).filter(r => zones.some(z => r.zones[z]));
  const keys = sheets(id) ? sheets(id)[page-1]?.items : layoutKeys[id]?.[page-1];
  if (keys == null) return rows;
  return [...keys].map(letter => rows.find(r => r.id === letter)).filter(Boolean);
}
export function pageFor(id, zone, item) {
  if (sheets(id)) {
    const n = sheets(id).findIndex(p => String(p?.zone) === String(zone) &&
      (!item || !p.items || p.items.includes(item)));
    return n < 0 ? 1 : n+1;
  }
  if (id === 'edibles-2027') return zone === 'dog' ? 13 : Number(zone);
  if (id === 'after-the-crocuses') return zone === '1' ? 2 : ['2','7'].includes(zone) ? 3 : 4;
  return Math.max(1, front.indexOf(zone) + 1);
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
export function privateShopURL() {
  const url = D.garden?.private_shop;
  return !D.garden?.starter && /^https:\/\/[a-z0-9.-]+\.chatgpt\.site\/$/.test(url || '') ? url : '';
}
// Only the existing public guide SKU travels to the owner-private shop.
export function privateChoice(row) {
  const base = privateShopURL();
  if (!base || !row.guide || !row.id) return '';
  return `<a class="text" rel="noopener noreferrer" target="_blank"
    href="${esc(base)}?item=${encodeURIComponent(row.guide + '-' + row.id)}">View in private shop ${icon('ArrowUpRight', 14)}</a>`;
}
export function addButton(row) {
  if (row.checked) return `<span class="bought-label">${icon('Check', 15)} Purchased</span>`;
  const choice = priority(row.key);
  return `<label class="list-picker" data-tier="${choice}">
    <span aria-hidden="true">${choice ? shoppingLists[choice] : 'Save to list'}</span>${icon('ChevronRight', 14)}
    <select data-save-order="${esc(row.key)}" aria-label="Choose a list for ${esc(row.name)}">
      ${choice ? '' : '<option disabled selected value="">Save to list</option>'}
      ${options(Object.entries(shoppingLists), choice)}
      ${choice ? '<option value="">Remove from lists</option>' : ''}
    </select></label>`;
}
export function guideLink(row, zone, label = 'See layout') {
  return `<button class="text" data-book="${esc(row.guide)}" data-sheet="${pageFor(row.guide,zone,row.id)}" aria-label="${label} · ${esc(zoneName(zone))}">${label} ${icon('ArrowRight', 13)}</button>`;
}
export function areaCheck(row, zone) {
  if (!zone || zone === 'dog') return '';
  const m = (row.pick || row.bloom)?.[0] || row.plantMonths[0];
  const key = row.pick ? 'food' : row.bloom?.length ? 'bloom' : 'texture';
  const year = D.guide_orders.year + (nextSeason(row) ? 1 : 0);
  return `<button class="text" data-check-site="${esc(primaryArea(zone))}" data-when="${m}" data-measure="${key}" data-for-year="${year}" aria-label="Analysis · ${esc(zoneName(zone))} in ${monthName(m)}">Analysis · ${months[m-1]} ${icon('ArrowRight', 13)}</button>`;
}

export function calendarHeader() {
  const current = now().year;
  const years = [...new Set([current - 1, current, current + 1, D.guide_orders.year, calendarYear()])].sort();
  return `<label>Year<select id="calendarYear">${options(years.map((y) => [y, y]), calendarYear())}</select></label>`;
}

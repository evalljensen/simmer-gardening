import { places } from './atlas.js';
import { monthName, range, needsReview, wishlist } from './garden.js';
import {
  D, state as S, local, esc, options, monthOptions, external, actionCheck, rule,
  now, plant, safety, buy, link,
} from './ui.js';

const zoneName = (id) => id === 'dog' ? 'Dog pen' : '#' + id + ' ' + places[id - 1][2];
const dollars = (cents) => '$' + (cents / 100).toFixed(2);
export const calendarYear = () => S.calendarYear || Math.max(now().year, D.guide_orders.year);
export const zoneFor = (area) => {
  const i = places.findIndex((p) => p.slice(2).includes(area));
  return i < 0 ? 'unassigned' : String(i + 1);
};
// The dog pen has a buying plan but no confirmed inventory area.
export const primaryArea = (zone) => zone === 'unassigned' ? zone : places[Number(zone) - 1]?.[2] || 'all';
const visible = (checked, status) => status === 'all' || checked === (status === 'purchased');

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
      if (visible(checked, status)) rows.push({ ...item, key, checked, guide: id, title: guide.title });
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
    (zone === 'all' || r.zones[zone]) && visible(r.checked, status));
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
        (zone === 'all' || r.zones[zone]) && visible(r.checked, status));
      if (matches.length ? !linked.length : zone !== 'all' && zone !== zoneFor(area)) continue;
      const window = buy(id) || [];
      if (month && !window.includes(month)) continue;
      const key = 'buy-' + year + '-' + id;
      const checked = linked.length ? linked.every((r) => r.checked) : !!local.checks[key];
      if (!visible(checked, status) || (status !== 'all' && needsReview(entry) && !area)) continue;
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

function sourceLink(row) {
  return `<a href="#journal/${esc(row.guide)}">PDF · ${esc(row.title)}</a>`;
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
    <div class="order-links">${link(p, 'Plant profile')}
      ${supplier ? external(supplier.products[id], supplier.name) : ''}
    </div></article>`;
}

function orderRow(row) {
  const split = Object.entries(row.zones).map(([id, n]) =>
    `<span class="${id === S.buyZone ? 'selected' : ''}">${esc(zoneName(id))} × ${n}</span>`).join('');
  const cost = row.cents == null ? 'Price open' : dollars(row.cents);
  const p = row.plant_id && plant(row.plant_id);
  const detail = [row.note, p && safety(p.id)].filter(Boolean).join(' · ');
  return `<article class="guide-order pdf-order">
    ${actionCheck(row.key, row.name, row.buy + ' · ' + cost + ' · ' + row.plant)}
    <div class="order-zones">${split}</div>
    ${detail ? `<p>${esc(detail)}</p>` : ''}
    <div class="order-links">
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
  const priced = rows.length && rows.every((r) => r.cents != null && r.guide === rows[0].guide);
  const total = priced ? dollars(rows.reduce((sum, r) => sum + r.cents, 0)) : '';
  const sources = [['all', 'All sources'], ['calendar', 'Garden calendar'], ['pdf', 'All PDF guides']];
  const filter = (key, label, html) =>
    `<label>${label}<select id="${key}">${html}</select></label>`;
  const zoneOptions = [['all', 'All zones'], ...zones, ['dog', 'Dog pen'], ['unassigned', 'Unassigned']];
  const summary = [
    S.buySource !== 'all' && (guides[S.buySource]?.title || sources.find(([id]) => id === S.buySource)?.[1]),
    S.buyZone !== 'all' && zoneOptions.find(([id]) => String(id) === S.buyZone)?.[1],
  ].filter(Boolean).join(' · ');
  return `<div class="plan-fields">
    ${filter('calendarMonth', 'Order month', monthOptions(S.calendarMonth))}
    ${filter('buyStatus', 'Status', options([['all','All items'], ['needed','Still needed'], ['purchased','Purchased']], S.buyStatus))}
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
  return items || '<p class="muted">No purchases match these filters. Check the planting schedule or reset the filters.</p>';
}

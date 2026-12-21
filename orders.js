import { places } from './atlas.js';
import { monthName } from './garden.js';
import { D, state as S, local, esc, options, monthOptions, external, actionCheck, rule } from './ui.js';

const zoneName = (id) => id === 'dog' ? 'Dog pen' : '#' + id + ' ' + places[id - 1][2];
const dollars = (cents) => '$' + (cents / 100).toFixed(2);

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
      if ((status === 'needed' && checked) || (status === 'purchased' && !checked)) continue;
      rows.push({ ...item, key, checked, guide: id, title: guide.title });
    }
  }
  return rows.sort((a, b) => a.month - b.month);
}

function orderRow(row, zone) {
  const split = Object.entries(row.zones).map(([id, n]) =>
    `<span class="${id === zone ? 'selected' : ''}">${esc(zoneName(id))} × ${n}</span>`).join('');
  const cost = row.cents == null ? 'Price open' : dollars(row.cents);
  return `<article class="guide-order">
    ${actionCheck(row.key, row.name, row.buy + ' · ' + cost + ' · ' + row.plant)}
    <div class="order-zones">${split}</div>
    ${row.note ? `<p>${esc(row.note)}</p>` : ''}
    <div class="order-links">
      <a href="#journal/${esc(row.guide)}">${esc(row.title)}</a>
      ${row.url ? external(row.url, row.supplier) : ''}
      ${row.alternative ? external(row.alternative, 'Brent & Becky’s') : ''}
      ${row.status ? `<small>${esc(row.status)}</small>` : ''}
    </div></article>`;
}

function list(rows, zone) {
  let previous = 0;
  return rows.map((row) => {
    const start = previous !== row.month;
    previous = row.month;
    return (start ? rule(monthName(row.month) + ' ' + D.guide_orders.year) : '') + orderRow(row, zone);
  }).join('');
}

export function guideShopping() {
  const { guides, year } = D.guide_orders;
  const zones = places.map((p, i) => [i + 1, zoneName(String(i + 1))]);
  const rows = guideRows({
    plan: S.guidePlan, month: S.guideMonth, zone: S.guideZone, status: S.guideStatus,
  });
  const priced = rows.length && rows.every((r) => r.cents != null && r.guide === rows[0].guide);
  const total = priced ? dollars(rows.reduce((sum, r) => sum + r.cents, 0)) : '';
  return `<div class="controls order-filters">
    <select aria-label="Guide" id="guidePlan">${options([['all', 'All guides'],
      ...Object.entries(guides).map(([id, g]) => [id, g.title])], S.guidePlan)}</select>
    <select aria-label="Order month" id="guideMonth">${monthOptions(S.guideMonth)}</select>
    <select aria-label="Atlas zone" id="guideZone">${options([['all', 'All zones'], ...zones, ['dog', 'Dog pen']], S.guideZone)}</select>
    <select aria-label="Order status" id="guideStatus">${options([['all','All orders'], ['needed','Still needed'], ['purchased','Purchased']], S.guideStatus)}</select>
    </div>
    <div class="order-info"><strong>${year} · ${rows.length} order${rows.length === 1 ? '' : 's'}${total ? ' · ' + total + ' for full packs' : ''}</strong>
    <details><summary>How to read this list</summary>
    <p>Shop or check stock in the month shown. The quantities by zone are planting spots. Check a shared order once to mark it purchased across all its zones. Checks stay in your notebook and leave planted counts unchanged.</p>
    <p>Catalog estimates exclude tax and delivery. Edibles share packets. Bulbs use the lower price where available. The winter list includes all 68 plants once at full price. Compare overlapping camas and triteleia before combining plans.</p></details></div>
    ${rows.length ? list(rows, S.guideZone) : '<p>No orders match these filters. Try All year or All zones.</p>'}`;
}

export function guidePreview(context) {
  const { year } = D.guide_orders;
  const calendar = context === 'calendar';
  const zone = !calendar || S.calendarArea === 'all' ? 'all'
    : String(places.findIndex((p) => p.slice(2).includes(S.calendarArea)) + 1);
  const rows = calendar && S.year !== year ? [] : guideRows({
    month: calendar ? S.calendarMonth : 0, zone, status: calendar ? 'all' : S.shop,
  });
  const button = `<button class="text" data-${context}="guides">PDF shopping · ${year} →</button>`;
  if (!rows.length) return calendar ? button : '';
  const label = calendar ? 'Scheduled guide orders' :
    S.shop === 'needed' ? 'Guide orders still needed' : S.shop === 'purchased' ? 'Purchased from guides' : 'Guide orders';
  return `<div class="order-preview">${button}<details ${calendar && rows.length <= 5 ? 'open' : ''}>
    <summary>${label} (${rows.length})</summary>
    ${list(rows, zone)}</details></div>`;
}

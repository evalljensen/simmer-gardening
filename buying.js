import { D, state as S, esc, icon, options, plant, external, link, safety } from './ui.js';
import { months, monthName, range, shoppingLists } from './garden.js';
import { places } from './atlas.js';
import {
  addButton, areaCheck, benefit, buyingRows, calendarYear, dollars, guideLink,
  onList, priority, zoneName,
} from './orders.js';

const captions = {
  'edibles-2027': ['Edibles', 'Fruit, herbs and vegetables for 12 areas and the dog pen.'],
  'mail-order-2027': ['Bulbs & bare roots', 'Irises, snowdrops and saffron across five front beds.'],
  'winter-by-area': ['Winter perennials', 'Where to put 68 plants across five beds.'],
  'winter-buying': ['Winter buying guide', 'Sizes, prices and planting depths for the same winter order.'],
  'after-the-crocuses': ['After the crocuses', 'Peonies and other seasonal extras for the front garden.'],
};
// Journal entries are the catalog. A rendered guide can be read before its
// proposed orders have been mapped, without inheriting another bed's choices.
export const guidePrompt = 'Read AGENTS.md. Ask which atlas beds I want to plan, what is there now, my budget and when I can plant. Make a PDF buying guide with a layout, quantities, prices and timing for each bed. Show me the draft. Once I approve, add it to Journal, link its orders and check it in Shopping → PDF guides. Keep proposals separate from planted stock. Keep my copy private.';
function bookshelf(fileUrl) {
  const entries = [
    ...(D.garden.journal_notes || []).filter(n => n.pdfPages || n.guide),
    ...(D.garden.journal_plans || []).filter(n => !n.sheets),
  ].filter(n => /^[a-z0-9-]+$/.test(n.id) && D.guide_pages[n.id]?.length);
  if (!entries.length) return `<section class="first-guide">
    ${icon('BookOpen',28)}<h2>Make your first PDF guide</h2>
    <p>Start with one bed in <button class="text" data-page="Atlas">Garden atlas</button>. Tell Astra or your coding agent what’s growing there and what you’d like to add.</p>
    <p>The agent builds a PDF with a layout, quantities, prices and planting dates. After you approve it, the agent adds it to <button class="text" data-page="Journal">Journal</button> and links the orders.</p>
    <p>Once your app updates, the cover appears here automatically. Open it to save plants to your lists.</p>
    <button class="primary" data-guide-prompt>Copy prompt for Astra</button>
    <details><summary>Read the prompt</summary><p>${esc(guidePrompt)}</p></details>
  </section>`;
  const order = Object.keys(captions);
  entries.sort((a,b) => order.indexOf(a.id) - order.indexOf(b.id));
  return `<p class="shop-intro">Open a buying guide to save plants to <b>Will buy</b>, <b>Maybe</b> or <b>Sounds cool</b>.</p>
    <div class="guide-shelf">${entries.map(entry => {
      const { id } = entry;
      const [title, note] = (!D.garden.starter && Object.hasOwn(captions,id) && captions[id]) || [entry.title || D.guide_orders.guides[id]?.title || 'Garden guide', entry.summary || entry.date];
      const pages = D.guide_pages[id];
      return `<article class="shelf-entry">
        <a href="${esc(fileUrl('plans/' + id + '.pdf'))}" data-book="${id}" aria-label="Open ${esc(title)} PDF">
          <span class="shelf-paper"><img alt="" src="${esc(fileUrl('plans/covers/' + id + '.jpg'))}"></span>
          <span class="shelf-caption">
            <small>${D.guide_orders.references?.[id] ? 'Reference PDF' : 'PDF'} · ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}</small><b>${esc(title)}</b><span>${esc(note)}</span>
          </span>${icon('ChevronRight', 18)}
        </a>
      </article>`;
    }).join('')}</div>`;
}

// Preserve a single order for packets used across several beds. Calendar-only
// matches point to the same order keys as their source guide.
function uniqueOrders(rows) {
  return [...new Map(rows.flatMap(r => r.linked?.length ? r.linked : [r]).map(r => [r.key, r])).values()];
}
const plantingMonths = row => row.plantMonths || plant(row.plant_id)?.calendar.planting || [];
export function monthlyOrders(trials) {
  const m = S.calendarMonth;
  const data = buyingRows(trials, { month: 0, status: 'all' });
  const rows = uniqueOrders(data.rows);
  const buy = rows.filter(row => {
    if (S.buyStatus === 'saved' && !onList(row.key)) return false;
    if (S.buyStatus === 'needed' && (row.checked || (row.review && !onList(row.key)))) return false;
    if (S.buyStatus === 'purchased' && !row.checked) return false;
    return !m || (row.window ? row.window.includes(m) : row.month === m);
  });
  // An April planting can come from a February order, including a checked one.
  const plant = rows.filter(row => {
    if (row.review) return false;
    if (S.buyStatus === 'saved' && !row.checked && !onList(row.key)) return false;
    if (S.buyStatus === 'purchased' && !row.checked) return false;
    const dates = plantingMonths(row);
    return m ? dates.includes(m) : dates.length > 0;
  });
  return { buy, plant };
}

const listYears = year => [...new Set([year - 1, year, year + 1, D.guide_orders.year])].sort();

function periodHeader() {
  const year = calendarYear(), m = S.calendarMonth;
  const years = listYears(year);
  const select = years.map(y => {
    const choices = ['All year', ...months.map((_,i) => monthName(i+1))];
    return `<optgroup label="${y}">${options(choices.map((name,i) => [y+'-'+i, name+' '+y]), year+'-'+m)}</optgroup>`;
  }).join('');
  return `<div class="order-period">
    <button data-period-step="-1" aria-label="Previous month">${icon('ChevronLeft')}</button>
    <label class="period-choice">
      <span>${m ? monthName(m) : 'All year'} ${year}</span>${icon('ChevronRight',16)}
      <select id="orderPeriod" aria-label="Choose a month or a full year">${select}</select>
    </label>
    <button data-period-step="1" aria-label="Next month">${icon('ChevronRight')}</button>
  </div>`;
}

function filters() {
  const zone = S.buyZone, source = S.buySource, guides = D.guide_orders.guides;
  const areas = [['all','All areas'], ...places.map((_, i) => [i+1, zoneName(String(i+1))]),
    ...(D.garden.atlas ? [] : [['dog','Dog pen']]), ['unassigned','Unassigned']];
  const sources = [['all','All sources'], ['calendar','Garden calendar'], ['pdf','All PDF guides'],
    ...Object.entries(guides).map(([id,g])=>[id, g.title])];
  const active = [
    zone !== 'all' && areas.find(([k])=>String(k)===zone)?.[1],
    source !== 'all' && sources.find(([k])=>k===source)?.[1],
    S.buyStatus === 'saved' && (S.buyTiming === 'plant' ? 'Saved & purchased' : 'Saved'),
    S.buyStatus === 'needed' && S.buyTiming === 'buy' && 'Not bought',
  ].filter(Boolean);
  return `<details class="buy-filters" data-keep="filters">
    <summary>Filter${active.length ? ' · ' + active.length : ''}</summary>
    <div class="filter-body"><div class="plan-fields">
      <label>Area<select id="buyZone">${options(areas,zone)}</select></label>
      <label>Source<select id="buySource">${options(sources,source)}</select></label>
    </div>
    <label class="choice"><input type="checkbox" id="savedOnly" ${S.buyStatus === 'saved' ? 'checked' : ''}>Only my lists${S.buyTiming === 'plant' ? ' & purchases' : ''}</label>
    </div>
  </details>
  ${active.length ? `<div class="active-scope">
    ${guides[source] ? `<button class="text" data-book="${source}">${icon('BookOpen',15)} ${esc(guides[source].title)} PDF</button>` : ''}
    <span>${esc(active.filter(x => x !== guides[source]?.title).join(' · '))}</span>
    <button class="text" data-reset-buying>Clear</button>
  </div>` : ''}`;
}

function purchase(row) {
  return `<label class="buy-check"><input type="checkbox" data-check="${esc(row.key)}"
    aria-label="Purchased · ${esc(row.name)}" ${row.checked ? 'checked' : ''}>
    ${row.checked ? 'Purchased · undo' : 'Mark purchased'}</label>`;
}

function orderCard(row, list = false) {
  const { key, guide, plant_id: id } = row;
  const p = id && plant(id);
  const cost = row.cents == null ? '' : dollars(row.cents);
  const zones = Object.entries(row.zones || {});
  const planting = row.review ? '' : row.plant || (plantingMonths(row).length ? 'Plant ' + range(plantingMonths(row)) : '');
  const buy = row.window ? range(row.window) : months[row.month-1];
  const restock = /sold out|out of stock/i.test(row.status) && !row.checked;
  const dates = [buy && (row.review ? 'Review ' : 'Buy ') + buy, planting, restock && 'Check stock'].filter(Boolean).join(' · ');
  const note = row.note || (!guide && D.monthly_plan.shopping.find(t => t.plant_id === id)?.note);
  const vendor = !guide && D.suppliers.nurseries.find(n => n.products?.[id]);
  const detail = [note, row.status, p && safety(p.id)].filter(Boolean).join(' · ');
  const direct = list && (row.checked || priority(key) === 'will');
  return `<article class="guide-order ${guide ? 'pdf-order' : 'calendar-order'}">
    <details data-keep="item-${esc(key)}">
      <summary><span class="order-title"><b>${esc(row.name)}</b><small>${esc(dates)}</small></span>
        ${cost ? `<strong>${cost}</strong>` : ''}${icon('ChevronRight',16)}</summary>
      <div class="order-detail">
        ${guide ? `<b>${esc(row.buy)} · ${benefit(row)}</b>` : ''}
        ${detail ? `<p>${esc(detail)}</p>` : ''}
        <div class="order-links">
          ${row.url ? external(row.url, row.supplier) : ''}
          ${row.alternative ? external(row.alternative, 'Brent & Becky’s') : ''}
          ${vendor ? external(vendor.products[id], vendor.name) : ''}
          ${p ? link(p, 'Plant profile') : ''}
          ${guide ? `<a href="#journal/${guide}">Journal · ${esc(row.title)}</a>` : ''}
        </div>
        ${zones.filter(([z]) => z !== 'dog').map(([z]) =>
          `<div class="order-analysis">${esc(zoneName(z))} ${areaCheck(row,z)}</div>`).join('')}
        ${direct || row.review ? '' : purchase(row)}
      </div>
    </details>
    <div class="order-actions">
      <div class="order-places">${zones.length ? zones.map(([z,n]) =>
        guideLink(row, z, esc(zoneName(z)) + ' × ' + n + ' · PDF')).join('') :
        esc(row.area || (row.review ? 'Research first' : 'Garden calendar'))}</div>
      ${row.review ? '' : row.checked && direct ? purchase(row) : addButton(row)}
    </div>
    ${direct && !row.checked && !row.review ? purchase(row) : ''}
  </article>`;
}

function subtotal(rows) {
  const priced = rows.filter(r => r.cents != null);
  if (!priced.length) return '';
  const amount = dollars(priced.reduce((total,r) => total+r.cents,0));
  return amount + (priced.length < rows.length ? ' + ' + (rows.length-priced.length) + ' unpriced' : '');
}

function myLists(rows) {
  const saved = rows.filter(r => onList(r.key));
  const bought = rows.filter(r => r.checked);
  // A short list may have no work in the currently selected month.
  const dates = (items) => items.flat().filter(m => m >= 1 && m <= 12).sort((a,b) => a-b);
  const orderDates = dates(saved.map(r => r.window || r.month));
  const relevant = orderDates.length ? orderDates : dates([...saved, ...bought].map(plantingMonths));
  const start = S.calendarMonth || (S.year === calendarYear() ? S.month : 1);
  const next = relevant.find(m => m >= start) || relevant[0];
  const groups = [...Object.entries(shoppingLists), ['bought','Purchased']];
  return `<div class="lists-head">
    ${next ? `<button class="text" data-list-months="${next}" data-phase="${orderDates.length ? 'buy' : 'plant'}">${icon('CalendarDays',16)} My lists by month</button>` : '<span>My shopping lists</span>'}
    <label class="period-choice">${calendarYear()} ${icon('ChevronRight',15)}
      <select id="calendarYear" aria-label="List year">${options(listYears(calendarYear()).map(y=>[y,y]),calendarYear())}</select>
    </label></div>
    ${!saved.length && !bought.length ? `<div class="list-empty">Choose <b>Save to list</b> on a plant to put it here.
      <button class="text" data-buy-pane="guides">Open PDF guides ${icon('ArrowRight',15)}</button></div>` : ''}
    ${groups.map(([value, title]) => {
      const items = value === 'bought' ? bought : saved.filter(r => priority(r.key) === value);
      const amount = subtotal(items);
      return `<details class="priority-group" data-tier="${value}" data-keep="group-${value}" ${value !== 'bought' && items.length ? 'open' : ''}>
        <summary><i></i><b>${title}</b><span>${items.length}</span><strong>${amount}</strong>${icon('ChevronRight',17)}</summary>
        ${items.map(r => orderCard(r,true)).join('') || '<p>No items yet.</p>'}
      </details>`;
    }).join('')}
    <small class="list-foot">Guide prices cover full packs before tax and shipping. Lists stay on this device. Back them up in Journal.</small>`;
}

function monthly(trials) {
  const groups = monthlyOrders(trials);
  const phase = S.buyTiming;
  const rows = groups[phase];
  const when = r => phase === 'plant' ? plantingMonths(r)[0] : r.month;
  // Keep a plant in place while its list or purchase status changes.
  if (!S.calendarMonth) rows.sort((a,b) => when(a)-when(b));
  const tab = (name, label) => `<button data-buy-timing="${name}" aria-pressed="${phase === name}">${label} <span>${groups[name].length}</span></button>`;
  return `${periodHeader()}
    <div class="month-tools"><div class="order-switch">${tab('buy','Buy')}${tab('plant','Plant')}</div>${filters()}</div>
    ${Object.keys(D.guide_orders.guides).length && calendarYear() !== D.guide_orders.year ? `<button class="text other-year" data-buy-year="${D.guide_orders.year}">See the ${D.guide_orders.year} PDF plans →</button>` : ''}
    ${!rows.length ? `<p class="list-empty">No ${phase === 'plant' ? 'planting dates' : 'orders'} for this selection.
      ${S.buyStatus !== 'all' || S.buyZone !== 'all' || S.buySource !== 'all' ? '<button class="text" data-reset-buying>Show all options</button>' : ''}</p>` : ''}
    ${rows.map((r,i) => {
      const group = !S.calendarMonth && (!i || when(rows[i-1]) !== when(r));
      return (group ? `<h3 class="order-month">${when(r) === 13 ? 'Check timing' : monthName(when(r))}</h3>` : '') + orderCard(r);
    }).join('')}`;
}

export function buying(trials, fileUrl) {
  const rows = buyingRows(trials, { month: 0, status: 'all', source: 'all', zone: 'all' }).rows;
  const saved = rows.filter(r => onList(r.key)).length;
  const tabs = [['guides','PDF guides'], ['month','By month'], ['lists','My lists']];
  const shop = !D.garden.starter && /^https:\/\/[a-z0-9.-]+\.chatgpt\.site\/$/.test(D.garden.private_shop || '')
    ? `<a class="private-shop" href="${esc(D.garden.private_shop)}" rel="noopener noreferrer" target="_blank">
       ${icon('ShoppingBasket', 21)}<span><b>Open private shop</b><small>Sign in for recommendations, synced lists and alerts. Lists below stay on this device.</small></span>${icon('ArrowUpRight', 17)}
     </a>` : '';
  return `<section class="buying">${shop}
    <div class="shop-tabs">${tabs.map(([id,label]) =>
      `<button data-buy-pane="${id}" aria-pressed="${S.buyPane === id}">${label}${id === 'lists' && saved ? ` <span>${saved}</span>` : ''}</button>`).join('')}
    </div>
    ${S.buyPane === 'lists' ? myLists(rows) : S.buyPane === 'month' ? monthly(trials) : bookshelf(fileUrl)}
  </section>`;
}

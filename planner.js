import { guideShopping, guidePreview } from './orders.js';
import { readingPreview } from './reading.js';
import { pruningReminders, pruningCalendar, careSummary, generalCalendar } from './care.js';
import {
  monthName,
  range,
  tasks,
  areaLabel,
  matches,
  wishlist,
  needsReview,
  ideaWindows,
} from './garden.js';
import {
  D,
  state as S,
  local,
  now,
  view,
  icon,
  link,
  rule,
  areas,
  esc,
  options,
  monthOptions,
  heading,
  tabs,
  plant,
  external,
  stock,
  safety,
  buy,
  areaName,
  actionCheck,
  calendarHead,
  track,
  colorInfo,
  est,
} from './ui.js';
import { empty, plantPhoto, quantity, springSummary } from './analysis.js';
import { ideaThumb } from './photos.js';
const order = (id) => D.monthly_plan.shopping.find((t) => t.plant_id === id);
const inPlan = () => Object.keys(local.trials).filter((id) => !stock(id));
const methods = (id) => local.methods[id] ?? D.growing_methods.selected[id] ?? [];
const money = (n) => (n == null ? '' : ' · $' + n.toFixed(2));
const groups = {
  shopping: 'Shopping',
  planting: 'Plant & sow',
  maintenance: 'Seasonal care',
  propagation: 'Propagate & divide',
};
const current = () => now().month === S.month && now().year === S.year;
function reminders() {
  const rows = tasks(D, S.year, local.methods);
  for (const id of inPlan()) {
    const p = plant(id);
    if (!rows.some((t) => t.plant_id === id)) {
      rows.push(
        { title: 'Buy ' + p.name, months: buy(id), group: 'shopping', plant_id: id },
        { title: 'Plant ' + p.name, months: p.calendar.planting, group: 'planting', plant_id: id },
      );
    }
  }
  return rows.map((t) => ({ ...t, section: t.section || local.trials[t.plant_id] }));
}
export function dashboard() {
  const rows = reminders().filter((t) => t.months?.includes(S.month));
  const v = view('all', 'planted');
  const title = monthName(S.month) + ' ' + S.year;
  return `<div class="bar">${heading(title)}<div class="controls"><button data-offset="-1" aria-label="Previous month">${icon('ChevronLeft')}</button><button data-today>This month</button><button data-offset="1" aria-label="Next month">${icon('ChevronRight')}</button></div></div>
 ${pruningReminders(S.month, S.year)}
 ${careSummary(S.month, S.year)}
 ${current() ? springSummary('all') : ''}
 <p>${current() ? 'Your garden this month' : 'Monthly preview'} · Seattle, WA</p><div class="columns"><div>
 ${
   Object.entries(groups)
     .map(([k, label]) => {
       const items = rows.filter((x) => x.group === k);
       return items.length
         ? rule(label) +
             items
               .map((t) =>
                 actionCheck(
                   S.year + '-' + S.month + '-' + t.title,
                   t.title,
                   [t.section, t.note].filter(Boolean).join(' · '),
                 ),
               )
               .join('')
         : '';
     })
     .join('') || empty('No tasks in this window.')
 }
 <p class="muted">These tasks are saved by month on this device. Update the inventory separately. Choose seed or starter activities in Calendar.</p></div><div>
 ${readingPreview(S.month)}
 ${[
   ['Harvest', v.harvest],
   ['Flowering', v.blooms],
 ]
   .map(
     ([label, series]) =>
       rule(label + ' · estimated') +
       (series[S.month - 1]
         .map(
           (p) =>
             `<div class="item">${link(p)}<small>${range(p.calendar[label.toLowerCase()])}</small></div>`,
         )
         .join('') || '<p class="muted">No window recorded.</p>'),
   )
   .join('')}
 ${rule('From your plan')}<p>${inPlan().length ? 'Check your trial placements before ordering.' : 'Explore plant combinations by area.'}</p><button class="outline" data-page="Analysis">Garden analysis ${icon('ArrowRight', 16)}</button></div></div><p class="footnote">${est}</p>`;
}
function methodsPanel() {
  return `<details class="panel"><summary>Choose growing methods</summary><p>Tick the steps you want on This month. Leave a crop blank for the general shopping reminder only.</p><div class="cards">${Object.entries(
    D.growing_methods.pathways,
  )
    .map(
      ([id, rows]) =>
        `<div><h3>${plant(id).name}</h3>${rows.map(([label, ms]) => `<label class="choice"><input type="checkbox" data-method="${id}" value="${label}" ${methods(id).includes(label) ? 'checked' : ''}>${label} · ${range(ms)}</label>`).join('')}</div>`,
    )
    .join('')}</div></details>`;
}
export function calendar() {
  const m = S.calendarMonth,
    a = S.calendarArea,
    k = S.calendar,
    active = (ms) => ms?.length && (!m || ms.includes(m));
  let h =
    heading('Calendar', 'Seattle · ' + (k === 'guides' ? D.guide_orders.year : S.year)) +
    tabs(
      'calendar',
      [
        ['acquire', 'Buy & plant'],
        ['guides', 'PDF shopping'],
        ['harvest', 'Harvest'],
        ['flowering', 'Flowering'],
        ['pruning', 'Pruning'],
        ['care', 'Care'],
        ['ideas', 'Shopping ideas'],
      ],
      k,
    );
  if (k === 'guides') return h + guideShopping();
  h += `<div class="controls"><select aria-label="Month" id="calendarMonth">${monthOptions(m)}</select><select aria-label="Area" id="calendarArea">${areas(a, true)}</select><select aria-label="Year" id="year">${options(
      [now().year - 1, now().year, now().year + 1].map((y) => [y, y]),
      S.year,
    )}</select></div>`;
  if (k === 'pruning') return h + pruningCalendar(m, a);
  if (k === 'care') h += generalCalendar(m, a);
  if (k === 'ideas') return h + ideas('calendar');
  let body = '';
  if (k === 'acquire' || k === 'care') {
    const paths = D.growing_methods.pathways;
    if (k === 'acquire')
      h +=
        guidePreview('calendar') +
        methodsPanel() +
        '<p class="muted">Seed and starter routes are alternatives. A check marks selected activities.</p>';
    const lines = new Map();
    const add = (name, row) => lines.set(name, (lines.get(name) || '') + row);
    for (const t of reminders()) {
      if (!matches(a, t.section) || !active(t.months)) continue;
      const acquire = ['shopping', 'planting'].includes(t.group);
      if (acquire !== (k === 'acquire') || (acquire && paths[t.plant_id])) continue;
      add(
        t.plant_id ? link(plant(t.plant_id)) : groups[t.group],
        track(esc(t.title), t.months, t.group === 'shopping' ? '#ae7852' : '#57856e', m),
      );
    }
    if (k === 'acquire')
      for (const [id, rows] of Object.entries(paths)) {
        if (!matches(a, local.trials[id])) continue;
        for (const [label, ms, phase] of rows)
          if (active(ms))
            add(
              link(plant(id)),
              track(
                (methods(id).includes(label) ? '✓ ' : '') + label,
                ms,
                {
                  starts: '#c79966',
                  direct: '#5ea197',
                  seed_starting: '#9283ab',
                  shopping: '#ae7852',
                  planting: '#57856e',
                }[phase],
                m,
              ),
            );
      }
    body = [...lines].map(([name, tracks]) => `<h4>${name}</h4>${tracks}`).join('');
  } else {
    const v = view(a, S.calendarMode);
    h +=
      tabs(
        'calendar-mode',
        [
          ['planted', 'In the garden'],
          ['planned', 'Plan preview'],
        ],
        S.calendarMode,
      ) +
      (S.calendarMode === 'planned'
        ? '<p class="muted">Stripes mark projected additions. Unallocated purchases and wishes appear in Unassigned.</p>'
        : '<p class="muted">Estimated windows for existing plants. Dated sightings appear in Analysis and Journal.</p>');
    body = v.plants
      .filter((p) => active(p.calendar[k]) && (k !== 'harvest' || !v.harvestHolds.has(p.id)))
      .sort((p, q) => p.calendar[k][0] - q.calendar[k][0])
      .map((p) =>
        track(
          link(p),
          p.calendar[k],
          k === 'flowering' ? colorInfo(p)[1] : '#779761',
          m,
          !v.base.has(p.id),
        ),
      )
      .join('');
  }
  return (
    h +
    (body
      ? calendarHead(m) + body
      : k === 'care'
        ? ''
        : empty('No matching windows.', 'Try All year or Whole garden.')) +
    `<p class="footnote">${est}</p>`
  );
}
const ideaCaution = (p) => (/saffron/i.test(p.name) ? safety('saffron-crocus') : p.caution);
function ideaMatch(p) {
  const aliases = {
    Tomato: 'tomatoes',
    Cucumber: 'cucumbers',
    'Japanese anemone': 'japanese-anemones',
    'Geranium Rozanne': 'geranium',
    'Brunnera Jack Frost': 'brunnera',
    Salvia: 'salvia',
    Violas: 'viola',
    'Globe artichokes': 'artichokes',
    'Garden strawberry': 'strawberry',
  };
  return (
    plant(aliases[p.name]) ||
    D.encyclopedia.find((q) => q.name.toLowerCase() === p.name.toLowerCase())
  );
}
export function ideas(context) {
  const cal = context === 'calendar',
    shop = context === 'shop',
    m = cal ? S.calendarMonth : S.ideaMonth;
  const rows = D.planting_ideas.ideas.filter((p) => {
    const w = ideaWindows(p);
    if (cal && S.calendarArea !== 'all') {
      const id = ideaMatch(p)?.id;
      const assigned = p.location || local.trials[id];
      if (
        S.calendarArea === 'unassigned'
          ? assigned
          : assigned
            ? assigned !== S.calendarArea
            : !Object.hasOwn(D.design.areas[S.calendarArea].ideas, id)
      )
        return false;
    }
    if (
      !cal &&
      ((S.kind !== 'all' && (p.kind || 'decorative') !== S.kind) ||
        !(p.name + ' ' + p.category).toLowerCase().includes(S.ideaSearch.trim().toLowerCase()))
    )
      return false;
    if ((shop || cal) && (p.completed || /saffron crocus/i.test(p.name))) return false;
    return shop
      ? w.purchase.length && (!m || w.purchase.includes(m))
      : !m || w.purchase.includes(m) || w.plant.includes(m);
  });
  const filters = `<div class="controls"><input id="ideaSearch" type="search" placeholder="Search ideas" aria-label="Search ideas" value="${esc(S.ideaSearch)}"><select id="ideaMonth" aria-label="Idea month">${monthOptions(m)}</select><select id="kind" aria-label="Kind">${options(
    [
      ['all', 'All types'],
      ['edible', 'Edible'],
      ['decorative', 'Ornamental'],
    ],
    S.kind,
  )}</select></div>`;
  const explanation =
    'Seed shopping is estimated one month before sowing. Other stock uses planting months. Confirm species and pet safety, especially bulbs and alliums.';
  return (
    (cal ? '' : filters) +
    `<p class="muted">${rows.length} ideas · ${explanation}</p>` +
    (cal
      ? '<p>Brown marks buying and green marks planting. An area includes its suggestions and assigned trials.</p>'
      : '') +
    ([...new Set(rows.map((p) => p.category))]
      .map(
        (category) =>
          rule(esc(category)) +
          (cal ? calendarHead(m) : '') +
          rows
            .filter((p) => p.category === category)
            .map((p) => {
              const w = ideaWindows(p),
                match = ideaMatch(p),
                img = match && D.credits[match.id] ? plantPhoto(match) : ideaThumb(p),
                name = match ? link(match, p.name) : esc(p.name);
              const note = [p.succession, ideaCaution(p)].filter(Boolean).map(esc).join(' · ');
              if (cal)
                return `<h4>${name}</h4>${w.purchase.length ? track('Buy', w.purchase, '#ae7852', m) : ''}${track('Plant', w.plant, '#57856e', m)}<small>${note}</small>`;
              return `<div class="catalog">${img}<div><b>${name}</b><small>${(p.phases || [{ method: p.method, months: w.plant }]).map((x) => esc(x.method) + ' · ' + range(x.months)).join(' / ')}</small><small>${note}</small></div><span>${/saffron crocus/i.test(p.name) ? 'Order ' + range(buy('saffron-crocus')) : p.completed ? 'Planted' : p.already_owned ? 'On hand' : 'Buy ' + range(w.purchase)}</span></div>`;
            })
            .join(''),
      )
      .join('') || empty('No ideas match those filters.')) +
    `<p class="footnote">${esc(D.planting_ideas.source)}</p>`
  );
}
const shopItem = (id, name, sub) =>
  `<button class="catalog" data-plant="${id}">${plantPhoto(plant(id))}<span><b>${esc(name)}</b><small>${esc(sub)}</small></span>${icon('ChevronRight', 16)}</button>`;
export function suppliers(id) {
  const ns = D.suppliers.nurseries.filter((n) => !id || n.plant_ids.includes(id));
  return (
    ns
      .map(
        (n) =>
          `<div class="item"><div>${external(n.products?.[id] || n.url, n.name)}<small>${esc(n.focus)} · ${esc(n.relationship)}</small></div></div>`,
      )
      .join('') + (ns.length ? '<p class="muted">' + esc(D.suppliers.note) + '</p>' : '')
  );
}
export function shopping() {
  let h =
    heading('Shopping', 'Ordering windows, stock on hand and specialty nurseries.') +
    tabs(
      'shop',
      [
        ['needed', 'Needed'],
        ['guides', 'PDF shopping'],
        ['purchased', 'Purchased'],
        ['all', 'All'],
        ['ideas', 'Ideas'],
        ['nurseries', 'Nurseries'],
      ],
      S.shop,
    );
  if (S.shop === 'guides') return h + guideShopping();
  if (S.shop === 'ideas') return h + ideas('shop');
  if (S.shop === 'nurseries')
    return (
      h +
      suppliers() +
      rule('Purchase history') +
      D.suppliers.history
        .map((x) =>
          shopItem(x.plant_id, plant(x.plant_id).name, x.supplier + ' · Verify remaining stock'),
        )
        .join('')
    );
  h += guidePreview('shop') + priceForm();
  const month = now().month;
  if (S.shop !== 'needed') h += springSummary('all');
  if (S.shop !== 'purchased') {
    const items = wishlist(D);
    for (const id of inPlan())
      if (!items.some((e) => e.plant_id === id))
        items.push({ plant_id: id, plant: plant(id).name });
    const sections = new Map();
    for (const e of items) {
      const id = e.plant_id,
        ms = buy(id),
        a = local.trials[id],
        research = needsReview(e) && !a;
      const key = research
        ? 100
        : ms?.length
          ? Math.min(...ms.map((m) => (m - month + 12) % 12))
          : 99;
      const sub = [
        'Order ' + range(ms),
        'Plant ' + range(plant(id).calendar.planting),
        a && 'Trial · ' + a,
        order(id)?.note,
        safety(id),
      ]
        .filter(Boolean)
        .join(' · ');
      const supplier = D.suppliers.nurseries.find((n) => n.products?.[id]);
      const product = supplier
        ? external(supplier.products[id], 'Check availability at ' + supplier.name)
        : '';
      sections.set(key, (sections.get(key) || '') + shopItem(id, e.plant, sub) + product);
    }
    for (const [offset, rows] of [...sections].sort(([x], [y]) => x - y))
      h +=
        rule(
          offset === 100
            ? 'Research before buying'
            : offset === 99
              ? 'Check timing'
              : offset === 0
                ? 'Order now · ' + monthName(month)
                : monthName(((month + offset - 1) % 12) + 1) +
                  (month + offset > 12 ? ' next year' : ''),
        ) + rows;
  }
  if (S.shop !== 'needed')
    for (const [key, label] of [
      ['purchased', 'Awaiting planting'],
      ['planted', 'Already planted'],
      ['uncertain', 'Check stock before ordering'],
    ]) {
      const group = D.bulb_inventory.filter((e) => e.status === key);
      if (!group.length) continue;
      h +=
        rule(label) +
        group
          .map((e) =>
            shopItem(
              e.plant_id,
              e.plant,
              [
                quantity(e) + money(e.costUSD),
                local.trials[e.plant_id] ? 'Trial · ' + local.trials[e.plant_id] : areaLabel(e),
                key === 'purchased' ? 'Plant ' + range(plant(e.plant_id).calendar.planting) : null,
              ]
                .filter(Boolean)
                .join(' · '),
            ),
          )
          .join('');
    }
  return (
    h +
    '<p class="footnote">These are estimated ordering windows. Verify price and availability with the nursery. Trial plants are optional.</p>'
  );
}

function priceForm() {
  return `<details class="panel"><summary>Compare a bulk price</summary>
 <p>Compare the same count, grade and cultivar. Include shipping in both totals and check a second nursery or a previous receipt for the usual price.</p>
 <form id="prices"><div class="controls">
 <label>Quantity<input name="count" type="number" min="1" required></label>
 <label>Usual total ($)<input name="usual" type="number" min=".01" step=".01" required></label>
 <label>Offer total ($)<input name="offer" type="number" min="0" step=".01" required></label>
 <button class="primary">Compare</button></div>
 <output aria-live="polite">Your target is a saving above 30%.</output></form></details>`;
}

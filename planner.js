import { buying } from './buying.js';
import { onList, priority, rank, buyingRows, guideRows, calendarHeader, calendarYear, zoneFor } from './orders.js';
import { readingPreview } from './reading.js';
import { monthlyPruning, pruningCalendar, careChecks, generalCalendar, mulchRows } from './care.js';
import {
  monthName,
  range,
  tasks,
  areaLabel,
  matches,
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
  sectionHeader,
  plant,
  external,
  stock,
  safety,
  buy,
  areaName,
  calendarHead,
  track,
  colorInfo,
  est,
} from './ui.js';
import { empty, plantPhoto, quantity, springSummary } from './analysis.js';
import { monthBar, seasonArt, gardenGlance } from './month.js';
import { ideaThumb } from './photos.js';
const inPlan = () => Object.keys(local.trials).filter((id) => !stock(id));
const methods = (id) => local.methods[id] ?? D.growing_methods.selected[id] ?? [];
const money = (n) => (n == null ? '' : ' · $' + n.toFixed(2));
const groups = {
  shopping: 'Shopping',
  planting: 'Plant & sow',
  maintenance: 'Seasonal care',
  propagation: 'Propagate & divide',
};
function reminders(year = S.year) {
  const rows = tasks(D, year, local.methods);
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
// Reuse the original notebook keys. Pruning is a single decision for the
// whole window. Monthly maintenance and a shopping suggestion are independent.
export function agenda(month = S.month, year = S.year) {
  const { pending, seasonal } = careChecks(month, year);
  const care = seasonal.map((t) => ({
    key: `season-${year}-${month}-${t.title}`,
    title: t.title,
    note: t.action,
    group: 'Seasonal care',
    cue: t.action.split('. ')[0] + '.',
    window: t.months,
  }));
  const pruning = monthlyPruning(D, month, year, local.checks).map((r) => ({
    key: r.key,
    title: r.name,
    note: r.w.remind || r.w.title,
    group: 'Pruning · ' + range(r.w.months),
    guide: r.profiles[0].p.id,
    main: r.w.kind === 'main',
    site: r.sites.map((s) => (s.likely ? 'Likely · ' : '') + areaName(s.area)).join(' · '),
  }));
  const options = [];
  const ordered = year === D.guide_orders.year ? guideRows({ status: 'purchased' }) : [];
  for (const t of reminders(year)) {
    if (!t.months?.includes(month)) continue;
    if (t.group === 'shopping' && !methods(t.plant_id).length) continue;
    const item = {
      key: `${year}-${month}-${t.title}`,
      title: t.title,
      note: t.note,
      group: groups[t.group],
      site: t.section,
      plant: t.plant_id,
      required: t.priority === 'required',
      planting: t.group === 'planting',
      window: t.months,
    };
    const choice = t.plant_id && !stock(t.plant_id);
    if (choice) {
      if (!ordered.some((r) => r.plant_id === t.plant_id)) options.push(item);
    } else care.push(item);
  }
  // Only an order the gardener checked off can contribute a guide planting job.
  for (const r of ordered.filter((r) => r.plantMonths.includes(month))) {
    care.push({
      key: 'sow-' + r.key,
      title: r.name,
      group: 'Purchased · ' + r.title,
      planting: true,
      cue: r.plant,
      site: Object.entries(r.zones)
        .map(([id, n]) => (id === 'dog' ? 'Dog pen' : '#' + id) + ' × ' + n)
        .join(' · '),
      note: [r.plant, r.note].filter(Boolean).join(' · '),
      plant: r.plant_id,
      window: r.plantMonths,
    });
  }
  const purchases = buyingRows(inPlan(), {
    source: 'all',
    month,
    year,
    zone: 'all',
    status: 'needed',
  }).rows;
  // Required repairs, purchased plants and the main pruning window take
  // precedence over recurring checks. Never rank a wish as work to do.
  const priority = (t) => (t.required ? 0 : t.planting ? 1 : t.main ? 2 : 3);
  const jobs = [...care.slice(0, seasonal.length), ...pruning, ...care.slice(seasonal.length)].sort(
    (a, b) => priority(a) - priority(b),
  );
  return { care, pruning, pending, purchases, options, jobs, todo: remaining(jobs) };
}

const remaining = (items) => items.filter((t) => !local.checks[t.key]);
const check = (t) =>
  `<input type="checkbox" aria-label="${esc(t.title)}" data-check="${esc(t.key)}" ${local.checks[t.key] ? 'checked' : ''}>`;
function mulchLink() {
  const current = mulchRows(D, 'all', S.month).length > 0;
  return `<button class="text" data-review="mulch" data-period="${current ? S.month : 0}">${current ? monthName(S.month) + ' mulch checks' : 'Mulch by plant'} →</button>`;
}
function jobRow(t) {
  return `<div class="job-row">
    <label>${check(t)}<span><b>${esc(t.title)}</b>
      <small>${esc([t.site, t.note].filter(Boolean).join(' · '))}</small></span></label>
    ${
      t.guide
        ? `<button class="text" data-guide="${esc(t.guide)}">How to prune ${icon('ArrowUpRight', 14)}</button>`
        : t.plant
          ? link(plant(t.plant), 'Plant details')
          : ''
    }
  </div>`;
}

export function jobInfo(key) {
  const t = agenda().jobs.find((t) => t.key === key);
  if (!t) return '';
  return `<small class="eyebrow">${esc(t.group)} · ${range(t.window)}</small><h2>${esc(t.title)}</h2>
    <p>${esc(t.site || 'Whole garden')}</p><p>${esc(t.note)}</p>
    <small>${t.required ? 'Required this season. ' : ''}Checks are saved for ${monthName(S.month)} ${S.year} on this device.</small>
    ${t.plant ? link(plant(t.plant)) : ''}
    ${/mulch/i.test(t.title) ? mulchLink() : ''}
    <div class="controls"><button class="primary" data-complete="${esc(t.key)}">${icon('Check')} Mark done</button>
      <button class="outline" data-observe="Site note" data-note-area="${esc(t.site && D.design.areas[t.site] ? t.site : 'all')}">Add observation</button></div>`;
}

function nextJob({ jobs, todo, pending }) {
  const t = todo[0];
  const current = now().month === S.month && now().year === S.year;
  const title = t?.guide
    ? 'Check ' + t.title
    : t?.title || (pending.length ? 'Review feeding needs' : 'Your checklist is clear');
  const cue = t
    ? t.cue || t.note || t.site
    : pending.length
      ? 'Feed only if the plant needs it.'
      : 'See what’s growing this month.';
  const detail = t?.guide ? `data-guide="${t.guide}"` : t ? `data-job="${esc(t.key)}"` : '';
  return `<section class="next-job">
    ${seasonArt(S.month)}
    <div class="job-label">${current ? 'Start here' : monthName(S.month) + ' preview'}<span>${todo.length ? todo.length + ' left' : jobs.length + ' done'}</span></div>
    <div class="job-copy" aria-live="polite"><h2>${esc(title)}</h2><p>${esc(cue)}</p></div>
    <div class="job-buttons">${
      t
        ? `<button class="primary" ${detail}>${t.guide ? 'Prune guide' : 'Details'} ${icon('ArrowRight', 15)}</button>
       <button class="job-done" id="complete-first" data-complete="${esc(t.key)}">${icon('Check', 17)} Done</button>`
        : pending.length
          ? `<button class="primary" data-review="food" data-period="${S.month}">Review ${pending.length} plants</button>`
          : `<button class="primary" data-page="Analysis">Explore the garden ${icon('ArrowRight', 16)}</button>`
    }
    </div>
  </section>`;
}

function checklist(data) {
  const { care, pruning, pending, purchases, options, jobs, todo } = data;
  const saved = purchases.filter(r => onList(r.key)).sort((a,b) => rank(a) - rank(b));
  const definite = saved.filter(r => priority(r.key) === 'will').length;
  const fold = (id, symbol, label, count, hint, content) =>
    `<details class="job-group" data-keep="${id}">
       <summary>${icon(symbol, 20)}<span><b>${label}</b><small>${esc(hint)}</small></span>
         <span class="job-total ${count ? 'has-work' : ''}">${count}</span>${icon('ChevronRight', 16)}</summary>
       <div>${content}</div>
     </details>`;
  const summary = (list, empty) => {
    const next = remaining(list);
    if (!next.length) return list.length ? 'All done' : empty;
    if (next[0] === todo[0] && next.length > 1) return 'Also · ' + next[1].title;
    return next[0].title;
  };
  const plantJobs = care.filter((t) => t.planting);
  const upkeep = care.filter((t) => !t.planting);
  const count = (list) => remaining(list).length;
  const jobsDone = jobs.length - todo.length;
  return `<section class="work-list">
    <div class="list-heading"><h2>Monthly checklist</h2>
      <span aria-live="polite">${jobsDone} of ${jobs.length} done</span></div>
    <progress aria-label="Jobs complete" max="${jobs.length || 1}" value="${jobsDone}"></progress>
    ${fold(
      'care',
      'Sprout',
      'Garden care',
      count(upkeep),
      summary(upkeep, 'No scheduled jobs'),
      upkeep.map(jobRow).join('') +
        `<div class="care-links">${mulchLink()}<button class="text" data-review="season" data-period="${S.month}">Seasonal care guide →</button></div>`,
    )}
    ${fold(
      'prune',
      'Scissors',
      'Pruning',
      count(pruning),
      summary(pruning, 'No reminders this month'),
      (pruning.length
        ? '<p>Check the plant before cutting. Mark done once for the entire pruning window.</p>'
        : '') +
        pruning.map(jobRow).join('') +
        `<button class="text" data-pruning="all" data-period="${S.month}">Full pruning schedule →</button>`,
    )}
    ${fold(
      'plant',
      'Shovel',
      'Plant & sow',
      count(plantJobs),
      summary(plantJobs, options.length ? 'Optional ideas available' : 'No planting due'),
      plantJobs.map(jobRow).join('') +
        (options.length
          ? '<h3>Optional plans</h3><p>Only if you have the plants or seeds. These stay outside your checklist.</p>' +
            options.map(jobRow).join('')
          : '') +
        `<button class="text" data-plant-schedule>See planting dates →</button>`,
    )}
    <small class="work-note">Checks stay on this device. Update planted inventory separately.</small>
    <h2>Decisions</h2>
    <button class="decision" data-buy-period="${S.month}" ${saved.length ? 'data-only-saved="yes"' : ''}>${icon('ShoppingBasket', 20)}
      <span><b>${saved.length ? 'Shopping · My lists' : 'Shopping ideas'}</b><small>${
        saved.length ? (definite ? definite + ' to buy · ' : 'Considering · ') + esc(saved.slice(0, 3).map(r => r.name).join(' · ')) :
        purchases.length ? 'None saved for this month' : 'No open orders for this month'
      }</small></span>
      <span class="job-total">${saved.length || purchases.length}</span>${icon('ChevronRight', 16)}
    </button>
    <button class="decision" data-review="food" data-period="${pending.length ? S.month : 0}">${icon('Sprout', 20)}
      <span><b>Fertilizer</b><small>${pending.length ? 'Annual review · Feed only if needed' : 'No annual reviews left this month'}</small></span>
      <span class="job-total">${pending.length}</span>${icon('ChevronRight', 16)}
    </button>
  </section>`;
}

export function dashboard() {
  const data = agenda();
  return `<div class="monthly">
    ${monthBar()}
    <div class="month-layout">
      ${nextJob(data)}
      ${checklist(data)}
      <div class="month-side">
        ${gardenGlance()}
        ${readingPreview(S.month)}
        <button class="text observe-link" data-observe="Site note" data-note-area="all">${icon('NotebookPen')} Record a garden observation</button>
      </div>
    </div>
  </div>`;
}

function methodsPanel() {
  return `<details class="panel"><summary>Choose growing methods</summary><p>Select seed and starter steps for This month. Ticks on the planting schedule show your chosen methods.</p><div class="cards">${Object.entries(
    D.growing_methods.pathways,
  )
    .map(
      ([id, rows]) =>
        `<div><h3>${plant(id).name}</h3>${rows.map(([label, ms]) => `<label class="choice"><input type="checkbox" data-method="${id}" value="${label}" ${methods(id).includes(label) ? 'checked' : ''}>${label} · ${range(ms)}</label>`).join('')}</div>`,
    )
    .join('')}</div></details>`;
}
function plantingCalendar({ plans, includeCalendar }) {
  const m = S.calendarMonth;
  const active = (ms) => ms?.length && (!m || ms.includes(m));
  const inZone = (area) => S.buyZone === 'all' || S.buyZone === zoneFor(area);
  const lines = new Map();
  const add = (name, label, ms, color) => {
    if (active(ms)) lines.set(name, (lines.get(name) || '') + track(esc(label), ms, color, m));
  };
  for (const r of plans) {
    const name = `<a href="#journal/${esc(r.guide)}">${esc(r.name)}</a>`;
    add(name, r.plant, r.plantMonths, '#57856e');
  }
  if (includeCalendar && !['purchased','saved'].includes(S.buyStatus)) {
    const paths = D.growing_methods.pathways;
    const colors = {
      starts: '#c79966', direct: '#5ea197', seed_starting: '#9283ab',
      shopping: '#ae7852', planting: '#57856e',
    };
    for (const t of reminders(calendarYear())) {
      if (!inZone(t.section) || !['shopping', 'planting'].includes(t.group) || paths[t.plant_id]) continue;
      add(t.plant_id ? link(plant(t.plant_id)) : groups[t.group], t.title, t.months, colors[t.group]);
    }
    for (const [id, steps] of Object.entries(paths)) {
      if (!inZone(local.trials[id])) continue;
      for (const [label, ms, phase] of steps)
        add(link(plant(id)), (methods(id).includes(label) ? '✓ ' : '') + label, ms, colors[phase]);
    }
  }
  return `<details class="buy-schedule" data-keep="schedule"><summary>Planting schedule${m ? ' · ' + monthName(m) : ''}</summary>
    <p class="muted">Guide dates show when to sow or plant. Calendar windows include alternative growing methods.</p>
    ${lines.size ? calendarHead(m) + [...lines].map(([name, tracks]) => `<h4>${name}</h4>${tracks}`).join('') :
      '<p>No timing recorded for this selection.</p>'}</details>`;
}

function buyingTools() {
  return `<div class="plan-fields"><label>Month<select id="calendarMonth">${monthOptions(S.calendarMonth)}</select></label>
    ${calendarHeader()}</div>
    <div class="buy-tools">${plantingCalendar(buyingRows(inPlan()))}</div>
    ${methodsPanel()}${priceForm()}
    <p class="muted">Guide prices exclude delivery and tax. Check stock and compare the two camas and triteleia proposals before combining orders.</p>`;
}

export function calendar(fileUrl = path => path) {
  const m = S.calendarMonth,
    a = S.calendarArea,
    k = S.calendar,
    active = (ms) => ms?.length && (!m || ms.includes(m));
  let h = sectionHeader('Calendar', 'calendar', [
    ['flowering', 'Flowering'],
    ['harvest', 'Harvest'],
    ...(D.garden.starter ? [] : [['pruning', 'Pruning'], ['care', 'Seasonal care']]),
    ['buying', 'Buying'],
    ...(D.garden.starter ? [] : [['ideas', 'Planting ideas']]),
  ]);
  if (k === 'buying') return h + buying(inPlan(), fileUrl);
  const windows = k === 'flowering' || k === 'harvest';
  h += `<div class="plan-fields">
    <label>Month<select id="calendarMonth">${monthOptions(m)}</select></label>
    <label>Area<select id="calendarArea">${areas(a, true)}</select></label>
    ${k === 'care' ? calendarHeader() : ''}
  </div>`;
  if (windows) h += `<div class="plan-summary">
    <span>${S.calendarMode === 'planned' ? 'Striped = projected' : 'Estimated windows'}</span>
    <label><input type="checkbox" id="preview-calendar" ${S.calendarMode === 'planned' ? 'checked' : ''}> Include plans</label>
    </div>`;
  if (k === 'pruning') return h + pruningCalendar(m, a);
  if (k === 'care') h += generalCalendar(m, a, calendarYear());
  if (k === 'ideas') return h + ideas('calendar');
  let body = '';
  if (k === 'care') {
    const lines = new Map();
    for (const t of reminders(calendarYear())) {
      if (!matches(a, t.section) || !active(t.months) || ['shopping', 'planting'].includes(t.group)) continue;
      const name = t.plant_id ? link(plant(t.plant_id)) : groups[t.group];
      lines.set(name, (lines.get(name) || '') + track(esc(t.title), t.months, '#57856e', m));
    }
    body = [...lines].map(([name, tracks]) => `<h4>${name}</h4>${tracks}`).join('');
  } else {
    const v = view(a, S.calendarMode);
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
        : D.garden.starter && !D.plantings.length ? '<p>Confirm the plants in your <button class="text" data-page="Atlas">garden atlas</button> with Astra to see seasonal dates here.</p>' : empty('No matching windows.', 'Try All year or Whole garden.')) +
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
export function shopping(fileUrl = path => path) {
  if (D.garden.starter) return '<h1>Shopping</h1>' + buying(inPlan(),fileUrl);
  let h = sectionHeader('Shopping', 'shop', [
    ['buying', S.shop === 'buying' ? 'More' : 'Shopping planner'],
    ['tools', 'Buying tools'],
    ['inventory', 'Inventory'],
    ['ideas', 'Ideas'],
    ['nurseries', 'Nurseries'],
  ]);
  if (S.shop === 'buying') return h + buying(inPlan(), fileUrl);
  if (S.shop === 'tools') return h + buyingTools();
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
  h += '<p>Recorded stock and planting history. Review purchases in Shopping → My lists → Purchased.</p>' +
    springSummary('all');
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
  return h;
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

import { gardenLibrary } from './reading.js';
import { isCareNote, established, fullyMapped, months, monthName, range, byId, plantedHere } from './garden.js';
import {
  D,
  state as S,
  local,
  now,
  sectionHeader,
  monthOptions,
  areaName,
  areas,
  esc,
  options,
  rule,
  icon,
  calendarHead,
  track,
  external,
  link,
  plant,
} from './ui.js';
import { plantFrame, frameLink } from './survey.js';

const kinds = { main: 'Main prune', light: 'Light trim', clean: 'Cleanup', check: 'Inspect first' };
const kindLabel = (k) => `<span class="trim-label trim-${k}">${kinds[k]}</span>`;

// Include local descriptions such as the roadside mix even when they are
// already counted in another garden-wide profile. Group only identical work.
function locations(d, id) {
  const records = established(d).filter((e) => e.plant_id === id);
  if (!records.length) return [];
  const list = Object.entries(d.design.areas).flatMap(([area, guide]) => {
    const here = records.filter((r) => plantedHere(r, area));
    if (!here.length && !guide.shared?.includes(id)) return [];
    return [
      { area, likely: here.length > 0 && here.every((r) => r.location_status === 'tentative') },
    ];
  });
  const total = records.find((r) => !r.location && r.quantity);
  const split = records.some(r => r.location && r.inventory_subset && r.quantity);
  if (!list.length || (total && split && !fullyMapped(total, records)))
    list.push({ area: 'unassigned', likely: false });
  return list;
}
export function careRows(
  d,
  { area = 'all', month = 0, kind = 'all', group = 'all', search = '' } = {},
) {
  const terms = search.toLowerCase().trim().split(/\s+/);
  return d.care.guides
    .flatMap((g) => {
      if (group !== 'all' && g.group !== group) return [];
      const profiles = g.plants.flatMap((id) => {
        const p = byId(d, id);
        const sites = locations(d, id).filter((s) => area === 'all' || s.area === area);
        const words = [
          p.name,
          p.botanical_name,
          ...sites.map((s) => areaName(s.area)),
          ...established(d)
            .filter((e) => e.plant_id === id)
            .flatMap((r) => [r.plant, r.details]),
        ]
          .join(' ')
          .toLowerCase();
        return sites.length &&
          terms.every(
            (t) =>
              words.includes(t) ||
              (t.length > 3 && t.endsWith('s') && words.includes(t.slice(0, -1))),
          )
          ? [{ p, sites }]
          : [];
      });
      if (!profiles.length) return [];
      const sites = [...new Map(profiles.flatMap((p) => p.sites.map((s) => [s.area, s]))).values()];
      return g.windows
        .filter((w) => (!month || w.months.includes(month)) && (kind === 'all' || kind === w.kind))
        .map((w) => ({
          profiles,
          sites,
          guide: g,
          w,
          name: profiles.length === 1 ? profiles[0].p.name : g.name,
        }));
    })
    .sort((a, b) => a.w.months[0] - b.w.months[0] || a.name.localeCompare(b.name));
}

const sitesText = (sites) =>
  sites.map((s) => (s.likely ? 'Likely · ' : '') + areaName(s.area)).join(' · ');
const careNotes = (ids) =>
  local.notes
    .filter((n) => isCareNote(n.kind) && ids.includes(n.plant))
    .sort((a, b) => b.date.localeCompare(a.date));
export const guideFor = (id) =>
  D.care.guides.find((g) => g.plants.includes(id)) || null;
function fieldTips() {
  return `<details class="trim-basics"><summary>Before you cut · Timing, tools & safety</summary><p>Use the months to plan a visit. Let frost, bud break, flowering and harvest decide the day. A two-month range gives you a choice of dates for one main prune. Check the last cut before taking more.</p>
 <p><b>Choose the cut.</b> For a shorter shoot, cut just above a healthy bud or side branch. To thin, take a whole branch back to its origin just outside the swollen collar. Leave the collar intact. Avoid flush cuts, long stubs and topping.</p>
 <p><b>Stop early.</b> Use sharp, clean tools and eye protection. Clean tools between plants and disinfect between suspect cuts. Pause for active nests, severe frost, drought stress or signs of disease. Leave large limbs, overhead cuts and steep banks to professionals. Keep away from power lines.</p></details>`;
}

function feature(id, question, answer) {
  const f = plantFrame(id, true);
  return `<button class="trim-feature" data-guide="${id}">${f ? `<img src="${esc(f.path)}" alt="${esc(f.title)}">` : ''}
 <span><small>${esc(plant(id).name)}</small><strong>${question}</strong><span>${answer}</span></span>${icon('ArrowUpRight', 18)}</button>`;
}

function chart(rows) {
  const year = months.map((_, i) => rows.filter((r) => r.w.months.includes(i + 1)));
  const max = Math.max(1, ...year.map((rs) => rs.length));
  return `<div class="trim-chart">${year
    .map((rs, i) => {
      const pressed = S.careMonth === i + 1;
      return `<button data-care-month="${i + 1}" aria-pressed="${pressed}" aria-label="${monthName(i + 1)} · ${rs.length} tasks"><strong>${rs.length}</strong><span>${Object.keys(
        kinds,
      )
        .map(
          (k) =>
            `<i class="trim-${k}" style="height:${(100 * rs.filter((r) => r.w.kind === k).length) / max}%"></i>`,
        )
        .join('')}</span>${months[i]}</button>`;
    })
    .join('')}</div>`;
}

const guideButton = (id, title) =>
  `<button class="text" data-guide="${id}">${esc(title)} ${icon('ArrowUpRight', 14)}</button>`;
function row({ name, profiles, sites, w }) {
  const first = profiles[0].p;
  const recent = careNotes(profiles.map((x) => x.p.id)).find(
    (n) =>
      n.kind === 'Pruning' && (S.careArea === 'all' || n.area === S.careArea || n.area === 'all'),
  );
  return `<article class="trim-row"><div class="trim-identity">${kindLabel(w.kind)}<b>${range(w.months)}</b><h3>${esc(name)}</h3><small>${esc(sitesText(sites))}</small></div>
 <div><strong>${esc(w.title)}</strong><p>${esc(w.when)}</p>
 <p class="trim-limit"><b>How much</b> · ${esc(w.limit)}</p>
 ${recent ? `<p class="trim-previous">Last log · ${esc(plant(recent.plant).name)} · ${esc(areaName(recent.area))} · ${esc(recent.date)}${recent.specimen ? ' · ' + esc(recent.specimen) : ''}<br>${esc(recent.note)}</p>` : ''}
 ${profiles.length === 1 ? guideButton(first.id, 'How to prune & care') : `<details><summary>Care for ${profiles.length} plant profiles</summary>${profiles.map(({ p }) => guideButton(p.id, p.name)).join(' ')}</details>`}
 </div></article>`;
}

export function gardenCare() {
  const base = careRows(D, {
    area: S.careArea,
    kind: S.careKind,
    group: S.careGroup,
    search: S.careSearch,
  });
  const shown = base.filter((r) => !S.careMonth || r.w.months.includes(S.careMonth));
  const filtered =
    S.careGroup !== 'all' || S.careKind !== 'all' || S.careArea !== 'all' || S.careSearch;
  const header = `<section class="pruning">
    ${sectionHeader('Garden care', 'carePane', [
      ['prune', 'Pruning'], ['food', 'Feeding'], ['season', 'Seasonal tasks'], ['library', 'Reading'],
    ])}`;
  if (S.carePane === 'library') return header + gardenLibrary() + '</section>';
  if (S.carePane !== 'prune') return header + carePane() + '</section>';
  return `${header}
 <div class="trim-filters"><input type="search" id="careSearch" aria-label="Find plant" placeholder="Find a plant or variety" value="${esc(S.careSearch)}">
 <select id="careArea" aria-label="Pruning area">${areas(S.careArea, true)}</select>
 <select id="careKind" aria-label="Type of work">${options([['all', 'All work'], ...Object.entries(kinds)], S.careKind)}</select>
 <button class="text" data-clear-pruning>Reset</button></div>
 ${collection(base)}<div class="trim-year"><div class="bar"><h2>Seasonal schedule</h2><div class="trim-shortcuts"><button data-care-month="0" aria-pressed="${S.careMonth === 0}">All year</button><button data-care-month="${now().month}" aria-pressed="${S.careMonth === now().month}">This month</button></div></div>
 ${chart(base)}
 <div class="trim-legend">${Object.keys(kinds).map(kindLabel).join('')}</div></div>
 <p class="muted">Select a month to see what to check. Each bar counts tasks in season. Do a main prune once within its window, only if needed.</p>
 ${fieldTips()}
 ${!filtered ? `<div class="trim-features">${feature('hydrangea', 'Cut it way back?', 'Keep live stems until you know the type.')}${feature('english-shrub-roses', 'Shape or deadhead?', 'When to cut the 13 roses by the wall.')}</div>` : ''}
 <div aria-live="polite">${rule(S.careMonth ? monthName(S.careMonth) : 'All year', `<span class="count">${shown.length} ${shown.length === 1 ? 'task' : 'tasks'}</span>`)}</div>
 ${shown.length ? shown.map(row).join('') : `<div class="empty"><h3>No scheduled work for this selection</h3><p>${base.length ? 'Leave healthy growth alone. You can still check care instructions for the rest of the year.' : 'Only identified inventory profiles have care guides. Try another area or search.'}</p>${base.length ? '<button class="outline" data-care-month="0">Show all months</button>' : '<button class="outline" data-clear-pruning>Clear filters</button>'}</div>`}
 <button class="inline" data-page="Plant Encyclopedia">Explore the encyclopedia →</button></section>`;
}

// One completion covers a full seasonal window, including both months of a rose prune.
const reminderKey = (g, w) => 'care-remind-' + g.plants[0] + '-' + w.kind;
const enabled = (g, w, checks) => checks[reminderKey(g, w)] ?? !!w.remind;
const completeKey = (g, w, year) => 'care-done-' + year + '-' + g.plants[0] + '-' + w.kind;

export function monthlyPruning(d, month, year, checks) {
  const priority = ['english-shrub-roses', 'rhododendron', 'camellia', 'hydrangea', 'azalea'];
  const rank = (r) => {
    const n = priority.indexOf(r.guide.plants[0]);
    return n < 0 ? priority.length : n;
  };
  return careRows(d, { month })
    .filter(({ guide, w }) => enabled(guide, w, checks))
    .map((r) => {
      const key = completeKey(r.guide, r.w, year);
      return { ...r, key, done: !!checks[key] };
    })
    .sort((a, b) => rank(a) - rank(b));
}
export function pruningCalendar(month, area) {
  const rows = careRows(D, { area, month });
  return `<div class="bar"><h2>Pruning · ${month ? monthName(month) : 'All year'}</h2><button class="outline" data-pruning="${esc(area)}" data-period="${month}">Full schedule ${icon('ArrowRight', 15)}</button></div>
 <p>Each band is one seasonal window. Check the plant before cutting. Select a name for instructions and reminder settings.</p>
 <div class="trim-legend">${Object.keys(kinds).map(kindLabel).join('')}</div>
 ${
   rows.length
     ? calendarHead(month) +
       rows
         .map(({ name, w, profiles }) => {
           const p = profiles[0].p;
           const label =
             profiles.length > 1
               ? `<details><summary>${esc(name)}</summary>${profiles.map(({ p }) => guideButton(p.id, p.name)).join('<br>')}</details>`
               : guideButton(p.id, p.name);
           return `<div class="trim-calendar trim-${w.kind}">${track(label, w.months, 'var(--work)', month)}<small>${kinds[w.kind]} · ${range(w.months)} · ${esc(w.title)}</small></div>`;
         })
         .join('')
     : '<p class="empty">No pruning window here for this selection.</p>'
 }`;
}
function plantIndex(rows) {
  const entries = new Map(rows.flatMap(({ profiles }) => profiles.map(({ p }) => [p.id, p])));
  if (!entries.size) return '';
  return `<div class="trim-index">${[...entries.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => guideButton(p.id, p.name))
    .join('')}</div>`;
}
function collection(rows) {
  const labels = {
    all: 'All plants',
    fruit: 'Fruit & berries',
    woody: 'Trees & shrubs',
    soft: 'Herbs, bulbs & more',
  };
  const fruit = S.careGroup === 'fruit',
    trees = S.careGroup === 'woody';
  return `<div class="trim-groups">${Object.entries(labels)
    .map(
      ([key, label]) =>
        `<button data-care-group="${key}" aria-pressed="${S.careGroup === key}">${label}</button>`,
    )
    .join('')}</div>
 ${fruit ? `<p>About ${D.care.fruit_estimate} fruit plants across the garden, by your estimate. Individual counts and some locations are still open. Check each graft, cane or vine before cutting.</p>` : ''}
 ${trees ? '<p>Ornamental trees and shrubs include your pink dogwood, Japanese maples and camellias. Fruit trees have their own filter.</p>' : ''}
 ${S.careSearch || S.careGroup !== 'all' ? plantIndex(rows) : ''}`;
}
// Show the cut relative to the buds, with the retained stem below the dashed line.
function cutDiagram(rose) {
  const bud = `<path d="M99 103Q74 92 78 74Q98 77 99 103" fill="#527a47"/>`;
  return `<svg class="trim-sketch" viewBox="0 0 340 143" role="img" aria-label="${rose ? 'Make a sloping cut about a quarter inch above an outward bud with the high side nearest the bud.' : 'Remove a spent head just above the first strong pair of buds. Keep the live stem below.'}">
 <path d="M100 143V12" stroke="#856441" stroke-width="9"/>
 ${
   rose
     ? ''
     : `<g fill="#bf9c88">${[
         [-24, 7],
         [24, 7],
         [-12, -3],
         [10, -4],
         [0, 11],
       ]
         .map(([x, y]) => `<circle cx="${100 + x}" cy="${24 + y}" r="13"/>`)
         .join('')}</g>${bud}`
 }
 <g transform="translate(200 0) scale(-1 1)">${bud}</g>
 <path d="${rose ? 'M73 79L126 48' : 'M74 61H125'}" stroke="#bf553d" stroke-dasharray="5 3" stroke-width="3"/>
 <path d="M132 57H163M132 95H163" stroke="#8c9789"/>
 <g font-size="13" fill="#294839"><text x="172" y="61" fill="#9e3c25">${rose ? 'Cut ¼ in above bud' : 'Cut above the pair'}</text><text x="172" y="99">${rose ? 'Outward-facing bud' : 'Keep both live buds'}</text></g></svg>`;
}
function hydrangeas() {
  return `<section class="hydrangea-types"><h3>Which stems make the flowers?</h3>
 <p>Old wood means stems that lived through winter. New wood means shoots grown this spring. Color and head shape alone can mislead. Use a plant label or confirmed identification before changing your cut.</p>
 <details open><summary>Type unknown · your backyard</summary><p>Leave the framework over winter. When buds wake up, use this cut only for the dry heads. Skip even that if you cannot see a healthy pair yet.</p>${cutDiagram(false)}</details>
 <details><summary>Bigleaf, mountain or oakleaf · old wood</summary><p>Preserve last year’s stems. Check for <i>H. macrophylla</i>, <i>H. serrata</i> or <i>H. quercifolia</i> on the label. For a crowded, established shrub, take one of the oldest stems at the base just after flowering. Finish before new buds set. Keep the remaining stems long. For reblooming bigleaf types, this also saves the early flush.</p></details>
 <details><summary>Panicle or smooth · new wood</summary><p>Look for <i>H. paniculata</i> or <i>H. arborescens</i>. Once confirmed, thin weak or crossing growth in late winter or early spring before shoots lengthen. On an established shrub, shorten last year’s long shoots by about a third above strong buds. Leave a sturdy framework to hold the flowers. A ground-level cut is unnecessary.</p></details>
 <details><summary>Climbing hydrangea</summary><p>After flowering, shorten only shoots overhanging the path or windows. Keep attached main stems and the upper flowering wood. Spread major reductions over several years.</p></details></section>`;
}
export function careGuide(id) {
  const g = guideFor(id);
  if (!g) return '';
  const p = plant(id),
    photo = plantFrame(id),
    records = careNotes([id]);
  const sites = locations(D, id);
  const current = sites.length > 0;
  const area = S.page === 'Calendar' ? S.calendarArea : S.page === 'Care' ? S.careArea : 'all';
  const chosen =
    sites.find((s) => s.area === area)?.area || (sites.length === 1 ? sites[0].area : 'all');
  return `<div class="care-guide" data-care-id="${esc(id)}">
 <small class="eyebrow">Garden care</small><h1>${esc(p.name)}</h1><p>${current ? esc(sitesText(sites)) : 'Reference only · Presence unconfirmed'}</p>
 <div class="trim-note">${esc(g.note)}</div>
 <div class="trim-actions">${current ? `<button class="primary" data-observe="Pruning" data-for-plant="${id}" data-note-area="${chosen === 'unassigned' ? 'all' : esc(chosen)}">${icon('NotebookPen', 15)} Log pruning</button>` : ''}${link(p, 'Plant profile')}</div>
 ${records.length ? `<section class="trim-previous"><b>Previous care</b>${records.map((n) => `<p>${esc(n.date)} · ${esc(n.kind)} · ${esc(areaName(n.area))}${n.specimen ? ' · ' + esc(n.specimen) : ''}<br>${esc(n.note)}</p>`).join('')}</section>` : ''}
 ${id === 'hydrangea' ? hydrangeas() : ''}
 ${g.windows
   .map(
     (
       w,
     ) => `<section class="cut-plan"><div>${kindLabel(w.kind)} · ${range(w.months)}</div><h3>${esc(w.title)}</h3>
 <p>${esc(w.when)}</p><p class="trim-limit"><b>How much</b> · ${esc(w.limit)}</p><p>${esc(w.how)}</p>
 ${id === 'english-shrub-roses' && w.kind === 'main' ? cutDiagram(true) : ''}
 ${current ? `<label class="choice trim-opt"><input type="checkbox" data-check="${reminderKey(g, w)}" ${enabled(g, w, local.checks) ? 'checked' : ''}> Remind me in This month · ${range(w.months)}</label>` : ''}</section>`,
   )
   .join('')}
 <section class="cut-plan"><h3>Ongoing care</h3><p>${esc(g.care)}</p></section>
 ${plantFood(g, id, current ? chosen : null)}
 ${photo ? frameLink(photo) : ''}
 ${fieldTips()}${
   g.sources.length
     ? `<div class="trim-sources"><b>Further reading</b>${g.sources
         .map((k) => {
           const s = D.care.sources[k];
           return external(s.url, s.label);
         })
         .join('')}</div>`
     : ''
 }
 </div>`;
}
// Reference-only care does not create jobs for plants outside the inventory.
const referenceCuts = {
  peonies: 'After flowering, clip spent heads above a strong leaf. After fall dieback, cut herbaceous stems near the soil and discard diseased leaves. Keep woody tree peony stems.',
  'tree-peonies': 'Keep the woody framework. When buds swell in spring, remove confirmed dead tips to a live bud. Clip spent flowers above leaves after bloom.',
  'autumn-flowering-crocuses': 'Confirm the species first. Flag the patch and keep all green leaves until they die naturally, even if leaves and flowers appear in different seasons. Never harvest unknown corms.',
  'saffron-crocus': 'Protect the leaves through winter and spring. Let them die back completely before clearing or mowing. Only verified Crocus sativus produces edible saffron stigmas. Toxic Colchicum looks similar.',
  artichokes: 'Cut tight buds before they open, taking a short stem. After the last side buds, cut spent stalks at the base. Leave healthy basal growth.',
  'edible-flowering-onions': 'After bloom, clip spent stems to limit seeding. Leave enough green foliage to feed the bulb. Confirm the edible species and keep alliums away from pets.',
  garlic: 'For hardneck garlic, snip the scape after it curls. Keep the leaves. When several lower leaves brown and upper leaves are green, lift one test bulb to check the wrappers.',
  thyme: 'After bloom shear lightly above green leaves. Leave green shoots on every stem and avoid cutting into bare old wood.',
  sage: 'After frost risk and once buds break in spring, shorten leggy shoots to a leafy pair. Leave green growth below every cut.',
  peas: 'Train vines up supports as they grow. Pick regularly. Cut finished healthy vines at soil level after harvest.',
  'climbing-beans': 'Guide vines onto supports. Pinch the growing tip only when it outgrows the support. Cut exhausted vines at soil level after harvest.',
  cucumbers: 'Tie in climbing stems as they grow. Remove diseased leaves with clean tools on a dry day. Leave healthy foliage to shade the fruit.',
  tomatoes: 'Identify the habit first. Leave bush types intact. For a trained indeterminate vine, pinch out small unwanted side shoots while retaining leaf cover. Clear leaves touching soil.',
  basil: 'Once established, pinch the tip above a pair of leaves to branch. Remove flower spikes as they form for a longer leaf harvest. Leave most of the plant each time.',
  'hardy-fuchsias': 'Leave stems through winter. In spring, wait for new shoots before trimming dead tips to live growth. Only remove fully dead stems at the base.',
  'japanese-anemones': 'Cut spent flower stems near the base in fall or late winter before new leaves emerge. Wear gloves to avoid irritating sap.',
  'silver-foliage-plants': 'Identify the species before cutting. Woody shrubs, grasses and soft perennials need different treatment. Leave live stems and crowns intact.',
  asparagus: 'After the spring harvest, leave all green fern growth to replenish the crown. Cut yellowed, dead fronds near the soil in late fall or winter.',
  dahlias: 'After bloom follow spent flowers down to a leaf pair and snip above it. Cut back blackened stems after frost. Keep tubers protected from winter wet and freezing.',
  'english-daisy': 'Deadhead spent flowers if you want fewer seedlings. Mow around flowering patches and any green bulb leaves mixed through the lawn.',
  'daphne-odora': 'Keep pruning to a minimum. Just after bloom, trim a stray shoot above a leaf if essential. Avoid old wood. Wear gloves and keep toxic cuttings away from children and pets.',
  geranium: 'For hardy cranesbills, remove tired flower stems after the first flush. Trim sprawling growth to fresh basal leaves. Water during regrowth.',
  brunnera: 'After the spring flowers fade, remove spent stalks to limit seedlings. Leave healthy foliage. Clear dead leaves before new growth starts.',
  salvia: 'Identify the species. For herbaceous salvias, snip spent spikes to the next leafy pair after bloom. Leave woody types intact until spring regrowth shows.',
  viola: 'Pinch spent flower stems at their base as blooms fade. Shorten leggy stems above leafy growth and water during recovery.',
  'trailing-fuchsia': 'Pinch soft tips in spring for branching. Remove faded flowers during summer. Confirm hardiness before winter and shelter tender plants before frost.',
  bergenia: 'Trim winter-damaged leaves at their base before spring flowers. Cut spent stalks after bloom. Keep the evergreen center and surface rhizomes intact.',
  'moss-phlox': 'Once the spring display ends, lightly trim flowering tips above green growth. Avoid cutting into bare woody stems.',
};
const springBulb = /^(crocus-|narcissus-|ipheion-|muscari-|striped-squill|white-camassia)/;
export function careLink(id) {
  const guide = guideFor(id);
  const bulb = springBulb.test(id);
  const info = bulb
    ? 'Mow around each patch while any leaves are green. Leaves use sunlight to refill the bulb or corm for next year’s flowers. Never tie or cut them green. Mow over a patch only once its leaves have yellowed and collapsed naturally, often six weeks or more after bloom.'
    : guide?.note || referenceCuts[id];
  if (!info) return '';
  const title = bulb ? 'When can I mow?' : id === 'hydrangea' ? 'Should I cut it back?' : 'When and how to cut';
  const first = guide?.windows[0];
  return `<section class="profile-steps">
    <h3>${title}</h3><p>${esc(info)}</p>
    ${guide ? `<p><b>${range(first.months)} · ${esc(first.title)}</b></p>
      <p>${esc(first.when)} ${esc(first.how)}</p><p><b>Limit</b> · ${esc(first.limit)}</p>
      ${guide.windows.slice(1).map(w => `<details><summary>${range(w.months)} · ${esc(w.title)}</summary>
        <p>${esc(w.when)} ${esc(w.how)}</p><p><b>Limit</b> · ${esc(w.limit)}</p></details>`).join('')}
      <button class="profile-care" data-guide="${id}">${icon('Sprout', 19)}
        <span>${id === 'hydrangea' ? 'See cuts by hydrangea type' : locations(D, id).length ? 'Full care guide & reminders' : 'Care guide'}</span>${icon('ChevronRight', 16)}</button>` : ''}
  </section>`;
}

// A review is a decision for the year. It never means that fertilizer is required.
export function feedingRows(d, area = 'all', month = 0) {
  const ids = new Set(careRows(d, { area }).flatMap((r) => r.profiles.map(({ p }) => p.id)));
  return d.care.feeding
    .flatMap((f) => {
      if (month && f.month !== month) return [];
      const plants = d.care.guides
        .filter((g) => g.feed === f.id)
        .flatMap((g) => g.plants.filter((id) => ids.has(id)));
      if (!plants.length) return [];
      const title = area === 'all' ? f.title : plants.map((id) => byId(d, id).name).join(', ');
      return [{ ...f, plants, title }];
    })
    .sort((a, b) => a.month - b.month);
}
const feedKey = (year, id) => 'care-reviewed-' + year + '-' + id;
const reviewDone = (year, id) => !!local.checks[feedKey(year, id)];
function foodDetails(f) {
  const source = D.care.sources[f.source];
  return `<p><b>${monthName(f.month)} review</b> · ${esc(f.when)}</p><p><b>What to use</b> · ${esc(f.food)}</p><p><b>When to skip</b> · ${esc(f.skip)}</p>${external(source.url, source.label)}`;
}
function feedCheck(year, id) {
  return `<label class="choice"><input type="checkbox" data-check="${feedKey(year, id)}" ${reviewDone(year, id) ? 'checked' : ''}>${esc(plant(id).name)} · reviewed for ${year}</label>`;
}
const logFood = (id, area) =>
  `<button class="text" data-observe="Feeding" data-for-plant="${id}" data-note-area="${area === 'unassigned' ? 'all' : esc(area)}">Log feeding ${icon('NotebookPen', 14)}</button>`;
function plantFood(g, id, area) {
  const f = D.care.feeding.find((f) => f.id === g.feed);
  const controls = area ? `${feedCheck(S.year, id)}
    <small>Check after reviewing all plants in this profile, even if you skipped feeding.</small>${logFood(id, area)}` : '';
  return `<section class="cut-plan"><h3>Feeding</h3>${foodDetails(f)}${controls}</section>`;
}

export function careChecks(month, year, area = 'all') {
  const ids = feedingRows(D, area, month)
    .filter((f) => f.remind)
    .flatMap((f) => f.plants);
  const pending = ids.filter((id) => !reviewDone(year, id));
  const seasonal = D.care.seasonal.filter((t) => t.months.includes(month));
  return { pending, seasonal };
}

export function careSummary(month, year, area = 'all') {
  const { pending, seasonal } = careChecks(month, year, area);
  if (!pending.length && !seasonal.length) return '';
  return `<div class="trim-general">${pending.length ? `<button class="text" data-review="food" data-review-area="${esc(area)}" data-period="${month}">${icon('Sprout', 16)} Annual feeding check · ${pending.length} left ${icon('ArrowRight', 14)}</button>` : ''}
 ${seasonal.map((t) => `<div><input type="checkbox" aria-label="${esc(t.title)}" data-check="season-${year}-${month}-${esc(t.title)}" ${local.checks['season-' + year + '-' + month + '-' + t.title] ? 'checked' : ''}><button class="text" data-review="season" data-period="${month}">${esc(t.title)} ${icon('ArrowRight', 14)}</button></div>`).join('')}</div>`;
}
function feeding(month, area) {
  const rows = feedingRows(D, area, month);
  return `<div class="trim-note"><strong>One check a year. Feed only if needed.</strong>
 <p>Use a soil test and last season’s growth. Count compost and fertilizer already in the soil or pot. Use the labeled rate for the plant and area, on moist soil. Avoid feeding drought-stressed plants or applying before heavy rain.</p>
 <p>If the label calls for split applications, divide the seasonal amount. Never compress several doses into one. A reviewed plant drops out of the annual reminder, even if you chose to skip.</p></div>
 ${
   rows.length
     ? rows
         .map(
           (
             f,
           ) => `<article class="food-row"><div><small class="eyebrow">${monthName(f.month)} · ${f.remind ? 'Annual check' : 'Usually skip'}</small><h3>${esc(f.title)}</h3></div><div>${foodDetails(f)}<details ${f.remind ? 'open' : ''}><summary>Reviewed for ${S.year} · ${f.plants.filter((id) => reviewDone(S.year, id)).length} of ${f.plants.length}</summary>
 <small>Check after reviewing the whole profile across the garden.</small>
 ${f.plants
   .map((id) => {
     const previous = careNotes([id]).find((r) => r.kind === 'Feeding');
     return `<div class="food-actions">${feedCheck(S.year, id)}${logFood(id, area)}</div>
 ${previous ? `<small class="food-last">Last entry · ${esc(previous.date)} · ${esc(previous.specimen || areaName(previous.area))} · ${esc(previous.note)}</small>` : ''}`;
   })
   .join('')}</details></div></article>`,
         )
         .join('')
     : '<p>No feeding review scheduled in this selection. Choose All year for plant-specific advice.</p>'
 }`;
}
function seasonal(month) {
  const tasks = D.care.seasonal.filter((t) => !month || t.months.includes(month));
  return (
    '<p>Use these Seattle windows to plan a check. Let the forecast and actual soil moisture guide the work.</p>' +
    tasks
      .map(
        (t) =>
          `<div class="cut-plan"><small class="eyebrow">${range(t.months)}</small><h3>${esc(t.title)}</h3><p>${esc(t.action)}</p></div>`,
      )
      .join('')
  );
}
export function generalCalendar(month, area, year = S.year) {
  if (month) return `<div class="trim-preview"><h3>${monthName(month)} · ${year}</h3>
    ${careSummary(month, year, area)}
    <button class="text" data-review="food" data-period="${month}" data-review-area="${esc(area)}">Feeding guide ${icon('ArrowRight', 14)}</button>
    <button class="text" data-review="season" data-period="${month}">Seasonal tasks ${icon('ArrowRight', 14)}</button></div>`;
  const checks = feedingRows(D, area, month).filter((f) => f.remind);
  const tasks = D.care.seasonal.filter((t) => !month || t.months.includes(month));
  return `<div class="trim-preview">${checks.length ? `<h3>Annual feeding checks</h3>${checks.map((f) => `<p>${months[f.month - 1]} · ${esc(f.title)}</p>`).join('')}` : ''}
 <button class="text" data-review="food" data-period="${month}" data-review-area="${esc(area)}">Feeding guide ${icon('ArrowRight', 14)}</button>
 <h3>Garden-wide care</h3>${tasks.map((t) => `<p>${range(t.months)} · ${esc(t.title)}</p>`).join('')}
 <button class="text" data-review="season" data-period="${month}">Seasonal tasks ${icon('ArrowRight', 14)}</button></div>`;
}
function carePane() {
  const food = S.carePane === 'food';
  return `<div class="controls"><select aria-label="Care month" id="reviewMonth">${monthOptions(S.reviewMonth)}</select>
 ${
   food
     ? `<select aria-label="Feeding area" id="reviewArea">${areas(S.reviewArea, true)}</select><select aria-label="Review year" id="year">${options(
         [...new Set([now().year - 1, now().year, now().year + 1, S.year])].sort().map((y) => [y, y]),
         S.year,
       )}</select>`
     : ''
 }
 <button class="outline" data-review="${S.carePane}" data-period="0" data-review-area="${esc(S.reviewArea)}">Show all year</button></div>
 ${food ? feeding(S.reviewMonth, S.reviewArea) : seasonal(S.reviewMonth)}`;
}

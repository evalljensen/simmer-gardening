import { addButton, benefit, dollars, guideLink, guideRows, hasWindow } from './orders.js';
import { areas, safety, areaName, D, esc, flowerPaint, icon, link, local, plant, state as S, view } from './ui.js';
import {
  established,
  monthName,
  months,
  plantedHere,
  range,
  trialOptions,
  inventory,
} from './garden.js';
import { calendarMetrics, metrics, monthlyMetrics, observationsFor, summary } from './metrics.js';
import { simultaneous } from './balance.js';

export const observationKinds = {
  bloom: 'Flowering',
  height: 'Flowering',
  color: 'Flowering',
  scent: 'Fragrance',
  food: 'Harvest',
  forage: 'Pollinator visit',
};
const observationLabels = {
  Flowering: 'Log a bloom',
  Fragrance: 'Log scent',
  Harvest: 'Log harvest',
  'Pollinator visit': 'Log a visit',
};
const unit = (n, noun) =>
  n === 1 ? noun : noun === 'color family' ? 'color families' : noun + 's';
const plural = (n, noun) => n + ' ' + unit(n, noun);

function matrix(year, base) {
  const head = months
    .map(
      (name, i) =>
        `<button data-column="${i + 1}" aria-pressed="${i + 1 === S.focus}" aria-label="${monthName(i + 1)}"><span>${name[0]}</span><span>${name.slice(1)}</span></button>`,
    )
    .join('');
  const rows = Object.entries(metrics)
    .map(([key, metric]) => {
      const { max, counts } = summary(year, key);
      const cells = counts
        .map((n, i) => {
          const m = i + 1;
          const selected = key === S.metric && m === S.focus;
          const before = base[i][key].count;
          const delta = year[i][key].profiles.size - base[i][key].profiles.size;
          const label = `${monthName(m)} · ${metric.title} · ${plural(n, metric.unit)}${delta ? ' · ' + before + ' existing · ' + plural(delta, 'added profile') : ''}`;
          const intensity = n ? Math.ceil((n / max) * 4) : 0;
          return `<button data-metric="${key}" data-period="${m}" class="density-${intensity}${delta ? ' gain' : ''}" aria-pressed="${selected}" title="${esc(label)}" aria-label="${esc(label)}">${n || '–'}</button>`;
        })
        .join('');
      return `<div class="metric-row" style="--tone:${metric.ink}">
      <button data-metric="${key}" aria-pressed="${key === S.metric}">${metric.label}</button>${cells}</div>`;
    })
    .join('');
  return `<div class="metric-matrix"><div class="metric-row metric-month"><span>Month</span>${head}</div>${rows}
    <p>Darker means more within a row. A dash means no estimate.${year !== base ? ' Gold corners show added plants, including repeats of a color, layer or texture.' : ''}</p></div>`;
}

export function colorStory(row, notes) {
  const has = id => row.profiles.has(plant(id));
  const multiple = name => row.groups.get(name)?.length > 1;

  const repeated = [...row.groups.keys()].filter(multiple);
  const matches = simultaneous(notes);
  if (has('azalea') && S.area === 'Backyard') {
    const peak = notes.find(
      (n) => n.peak && n.plant === 'azalea' && n.colors?.includes('pink'),
    );
    if (peak) {
      const together = matches.find(
        (n) => n.date === peak.date && n.color === 'pink' && n.ids.has('azalea'),
      );
      return together
        ? `The azalea shared its peak pink with ${[...together.ids]
            .filter((id) => id !== 'azalea')
            .map((id) => plant(id).name)
            .join(', ')} on ${peak.date}.`
        : `The azalea peaked on ${peak.date}. No second pink plant was recorded here on the same day.`;
    }
  }
  if (matches.length) {
    const match = matches[0];
    return `Your notes show ${match.color} on ${match.ids.size} plants in ${match.area} on ${match.date}.`;
  }
  if (has('azalea') && S.area === 'Backyard')
    return 'You saw only the azalea’s pink at peak. The dogwood shares a calendar window, but the exact overlap is still open.';
  if (repeated.length)
    return (
      'Possible repeats in ' +
      repeated.join(', ') +
      '. ' +
      (S.area === 'all'
        ? 'These may be in different beds.'
        : 'A dated sighting of both plants can confirm a pairing.')
    );
  return 'One big splash of color can outweigh several small flowers. The size of the display is still unknown.';
}

const meaning = {
  bloom: 'Plant types in flower. A drift of one variety counts once.',
  color: 'Different flower colors. Three pink plants still count as one color.',
  height: 'Bands of flowering plants by height. Under 1 ft, 1–3 ft, 3–8 ft and 8 ft or taller. Uses measured heights or estimated mature midpoints.',
  scent: 'Plants with scented flowers or aromatic leaves. Leaves usually need a touch.',
  food: 'Crops in their picking window. Each crop counts once, regardless of yield. Confirm identity before eating.',
  texture: 'Leaf shapes on view. Fine sprays, simple leaves, large bold leaves or divided foliage.',
  forage: 'Plants likely to offer nectar or pollen. Visits need a sighting.',
  evergreen: 'Plant types expected to hold foliage through winter. The number stays constant.',
};
const roles = {
  bloom: 'flowers', color: 'flower colors', height: 'flowering layers', scent: 'fragrance',
  food: 'edibles', texture: 'foliage contrast', forage: 'pollinator food', evergreen: 'winter foliage',
};
const season = (year, key, p) =>
  year.flatMap((r, i) => r[key].profiles.has(p) ? [i + 1] : []);
const missed = (year, key) => year.flatMap((r, i) =>
  r[key].count && (key !== 'scent' || [...r.scent.groups.keys()].some(g => g.endsWith('blossom')))
    ? [] : [i + 1]);

// Each name links to the same profile as Encyclopedia. Use the actual metric's
// windows (including foliage and picking holds), not a default bloom date.
function seasonRows(v, year, key, row, inactive) {
  const groups = new Map();
  const records = established(D);
  for (const month of year) {
    for (const [name, plants] of month[key].groups) {
      for (const p of plants) {
        if (row.profiles.has(p) === inactive) continue;
        if (!groups.has(name)) groups.set(name, new Set());
        groups.get(name).add(p);
      }
    }
  }
  return [...groups].map(([name, plants]) => {
    const lines = [...plants].map(p => {
      const tentative = S.area !== 'all' && records.some(r =>
        r.plant_id === p.id && plantedHere(r, S.area) && r.location_status === 'tentative');
      const status = !v.base.has(p.id) ? 'Projected' : tentative ? 'Likely location' : '';
      const timing = range(season(year, key, p));
      return `<div>${link(p)}<span>${status ? '<small>' + status + '</small>' : ''}${timing}</span></div>`;
    });
    return `<div class="season-rows"><b>${mark(name)}${esc(name[0].toUpperCase() + name.slice(1))}</b>${lines.join('')}</div>`;
  }).join('');
}

export function metricReading(v, year, key, base = year) {
  const row = year[S.focus - 1][key];
  const current = monthName(S.focus);
  const kind = observationKinds[key];
  const notes = kind ? observationsFor([...D.observations, ...local.notes], S.area, S.focus, kind) : [];
  const gaps = missed(year, key);
  const missing = key === 'scent' ? 'No scented bloom estimated' : 'No estimate';
  const existing = base[S.focus - 1][key];
  const repeats = metrics[key].diversity ? [...row.groups].flatMap(([name, ps]) => {
    const count = existing.groups.get(name)?.length;
    return count && ps.length > count ? [name + ' · ' + count + ' → ' + ps.length + ' profiles'] : [];
  }) : [];
  const later = seasonRows(v, year, key, row, true);
  const inPlan = S.tab === 'plan';
  const count = matchingOrders(key, S.focus, S.area).length;
  const elsewhere = key === 'scent' ? 'Other scent sources' : key === 'food' ? 'Other harvests' : 'Other plants';
  const selected = row.count ? seasonRows(v, year, key, row, false)
    : `<p>No ${roles[key]} estimated here in ${current}.</p>`;
  return `<section class="reading-detail">
    <p class="metric-key">${meaning[key]}</p>
    ${base === year ? '' : `<b>${existing.count} existing → ${row.count} projected</b>
      ${repeats.length ? `<p>${esc(repeats.join(' / '))}</p>` : ''}`}
    ${selected}
    ${key === 'color' && row.count ? `<p>${esc(colorStory(row, notes))}</p>` : ''}
    ${later ? `<details class="rest-year" data-keep="rest-${key}" ${!row.count || ['food','scent'].includes(key) ? 'open' : ''}>
      <summary>${elsewhere} this year</summary>${later}</details>` : ''}
    ${row.other.size ? `<details class="metric-extra" data-keep="extra-${key}" ${key === 'scent' ? 'open' : ''}>
      <summary>${key === 'forage' ? 'Habitat & uncertain flowers' : key === 'scent' ? 'Check these for scent · excluded from count' : 'What’s excluded'}</summary>
      ${groupRows(row.other, v)}</details>` : ''}
    <div class="opportunity">
      <span>${gaps.length ? missing + ' · ' + range(gaps) : 'Estimates cover all 12 months'}</span>
      ${inPlan ? '' : `<button class="text" data-ideas-for="${key}">Ideas for ${roles[key]} in ${current}${count ? ' · ' + count + ' from Journal' : ''} ${icon('ArrowRight', 15)}</button>`}
    </div>
    ${inPlan ? monthIdeas(v, row) + daphneTrial() : recordPanel(kind, notes)}
  </section>`;
}

// Optional experiments are restricted to this garden's suggested locations.
// Validate the month against the same computation as the chart before showing one.
const additionalSites = {
  'daphne-odora': ['Backyard', 'Backyard foundation beds', 'Cherry tree border', 'Opposite curved border', 'Back path', 'Raised retaining wall'],
  thyme: ['Backyard', 'Vegetable garden'],
  'ipheion-alberto-castillo': ['Flowering lawn', 'Cherry tree border', 'Opposite curved border'],
  'narcissus-thalia': ['Cherry tree border', 'Opposite curved border', 'Backyard'],
};
const siteTests = {
  'daphne-odora': 'Only in sheltered bright partial shade with excellent drainage, away from play and pets. Toxic if eaten.',
  thyme: 'Test one pot on a sunny, freely draining edge. Brush the leaves to release their scent.',
  'ipheion-alberto-castillo': 'Check your stock first. Use a bright patch that can stay unmown until leaves die back.',
  'narcissus-thalia': 'Check your stock first. Try a bright pocket away from pets and food beds. Bulbs are toxic if eaten.',
};
function experiment(key, m, area) {
  const site = D.design.areas[area];
  if (!site) return '';
  const v = view(area, 'planted');
  const here = monthlyMetrics(v, area, m)[key];
  const options = trialOptions(D).filter(e => !e.candidate_locations || e.candidate_locations.includes(area));
  const picks = [];
  for (const { plant_id: id } of options) {
    const reason = site.ideas[id] || (additionalSites[id]?.includes(area) && siteTests[id]);
    if (!reason || v.base.has(id) || (local.trials[id] && local.trials[id] !== area)) continue;
    const p = plant(id);
    const plan = inventory(D, area, 'planned', { ...local.trials, [id]: area });
    const row = monthlyMetrics(plan, area, m)[key];
    if (!row.profiles.has(p)) continue;
    const groups = [...row.groups].flatMap(([name, list]) => list.includes(p) ? [name] : []);
    const gain = Number(groups.some(name => !here.groups.has(name))) + (key === 'scent' && !groups.includes('Aromatic leaves') ? 2 : 0);
    const timing = range(season(calendarMetrics(plan, area), key, p));
    picks.push({ gain, html: `<article><b>${link(p)}</b> · ${timing}
      <small>${esc(groups.join(' / '))} · Plant ${range(p.calendar.planting)}</small>
      <p>${esc(reason)}</p>${safety(id) && !siteTests[id] ? `<p>${esc(safety(id))}</p>` : ''}
      <button class="outline" data-site="${esc(area)}" data-test-here="${id}" data-measure="${key}" data-when="${m}">${local.trials[id] ? 'View trial' : 'Try in plan'} ${icon('ArrowRight',14)}</button>
    </article>` });
  }
  return picks.sort((a,b) => Number(b.gain) - Number(a.gain)).slice(0,3).map(item => item.html).join('');
}

function fieldIdea(key, m, area) {
  const shade = ['Full-shade side yard','Back path','Raised retaining wall'].includes(area);
  const winter = [11,12,1,2].includes(m);
  if (key === 'scent') {
    if (winter) return 'For winter scent, smell flowering Christmas box at a nursery. Try a pot in sheltered, well-drained shade off the path. Check how far its scent carries before planting.';
    if ([3,4,5].includes(m)) return 'Try a pot of fragrant sweet violets in light shade. Smell the flowers first and keep runners contained. Check that they are still open in your target week.';
    return shade
      ? 'On a brighter shaded edge, smell a fragrant hosta in bloom before choosing one. Keep hostas out of reach of dogs and cats. Most hostas have little scent.'
      : 'For scent on touch, try a potted herb by a sunny path. For perfume in the air, smell a flowering plant from a few steps away during the target week.';
  }
  if (key === 'food') {
    if (['Roadside border','Carport trough','Carport baskets'].includes(area))
      return 'Check splash, runoff and light before growing food here. Only consider a clean, food-safe planter away from traffic spray and car fluids. Use fresh potting mix.';
    if (winter) return 'For winter leaves, start mâche in late summer in a bright, clean planter. Protect it from slugs and heavy rain. Aim for plants already established before daylight drops.';
    if (shade) return 'Check light after leaf-out. Try a pot of parsley in the brightest pocket with steady moisture. In deep shade, move the pot to light and keep this bed for foliage.';
    return 'Try loose-leaf lettuce in a clean planter with morning sun. Sow small batches about a fortnight apart, starting 4–6 weeks before your target harvest. Shade it from summer heat.';
  }
  return {
    bloom: 'Visit a nursery during this exact week and test a flowering pot in an open pocket. Match light, drainage and mature spread before committing.',
    color: 'Take a picture from one viewpoint at peak bloom. Repeat one visible color lower down using a pot in flower on the same day.',
    height: 'Mark the heights of flowers already visible. Hold a flowering pot at the missing level and check the sightline before filling it.',
    texture: 'Compare a broad leaf with the smallest leaf already in view. Try a potted fern beside a leafy mass in shade, or fine grass on a sunny edge.',
    forage: 'Try a single open flower with a visible center. Count visits over ten minutes on a warm, still day before repeating it.',
    evergreen: 'Photograph the bed in winter. Test a small evergreen in a bare spot and check the mature width against emerging bulbs.',
  }[key];
}

// The guide's first-year picking dates differ from mature plant profiles.
// Only its named beds qualify. Shared atlas numbers do not imply a shared crop.
const edibleSites = {
  'Flowering lawn': [1, 'Use the sunny outer curve, away from lawn treatments, bulbs and pet access.'],
  'Cherry tree border': [2, 'Use clean boxes on the bright perimeter with their own drip. Keep off the tree roots.'],
  'Carport trough': [3, 'Keep Trout Run ornamental. Use separate garden-side boxes only if safe from exhaust, roof runoff and road spray.'],
  'Vegetable garden': [4, 'Use the sunny beds above the maple wall. Keep garlic away from pets.'],
  'Back herb garden': [5, 'Use the sunny dry lip and a separate chive pot away from dogs and bulbs.'],
  Patio: [6, 'Use movable containers with 6–8 hours of sun. Protect pets from tomato foliage and unripe fruit.'],
  'Full-shade side yard': [7, 'Try two raised trays on drip in the brightest spot right of the driveway. Keep them clear of iris and bulbs. Move them if seedlings stretch.'],
  'Back path': [8, 'Use a stable landing off the path. Keep water off the bank and leave the vines intact.'],
  'Lower rose garden': [9, 'Only use a sunny, untreated strip clear of drift and systemic rose treatments.'],
  'Roadside border': [10, 'Use clean raised containers well away from traffic dust, splash and runoff. Skip this site if unsure.'],
  'Raised retaining wall': [11, 'Use removable trays only on firm ground beyond the maple roots. Leave the wall cap and drainage clear.'],
  Backyard: [12, 'Use labeled boxes on the sunny side of the lawn, away from toxic azalea and rhododendron foliage and clear of dogwood roots.'],
};
function matchingOrders(key, m, area) {
  const site = edibleSites[area];
  if (!site || !['food', 'bloom'].includes(key)) return [];
  return guideRows({ zone: String(site[0]) })
    .filter(r => (key === 'food' ? r.pick : r.bloom) && hasWindow(r, m));
}

function guideIdeas(key, m, area) {
  const matches = matchingOrders(key, m, area);
  if (!matches.length) return '';
  const [zone, caution] = edibleSites[area];
  const food = key === 'food';
  const list = matches.map(r => {
    const cost = r.cents == null ? 'Price open' : dollars(r.cents);
    return `<article><b>${esc(r.name)}</b>
      <small>${benefit(r)} · Order ${months[r.month-1]} ${D.guide_orders.year} · ${cost}</small>
      <p>${esc(r.plant)} · #${zone} × ${r.zones[zone]}${food && r.id === 'D' ? ' · First-year crop may be light' : ''}</p>
      ${r.note || r.status ? `<small>${esc([r.note, r.status].filter(Boolean).join(' · '))}</small>` : ''}
      <div class="order-links">${addButton(r)} ${guideLink(r, String(zone), esc(r.title) + ' PDF')}</div>
    </article>`;
  }).join('');
  return `<section class="guide-harvest"><h3>Journal plans · #${zone}</h3>
    <p>${food ? esc(caution) : 'Estimated bloom times. Check the site and compare overlapping bulb options before ordering.'}</p>
    <small>Saving a proposal adds the full order to My list. Planted totals stay the same.</small>
    ${list}
    <div class="order-links"><button class="outline" ${food ? 'data-guide-plan="edibles-2027"' : ''} data-buy-zone="${zone}">Shop ${food ? 'edibles in ' : ''}#${zone}</button>
    <button class="text" data-my-list>My list ${icon('ArrowRight',14)}</button></div>
    </section>`;
}

export function gapIdeas(key, m, area = S.area) {
  const year = calendarMetrics(view(area, 'planted'), area);
  const row = year[m - 1][key];
  const gaps = missed(year, key);
  const guide = guideIdeas(key, m, area);
  const ideas = experiment(key, m, area);
  return `<div class="gap-ideas" data-measure="${key}" data-when="${m}" data-site="${esc(area)}">
    <small class="kicker">Suggestions · ${esc(areaName(area))}</small>
    <h2>${monthName(m)} · ${roles[key]}</h2>
    <p>${row.count ? 'Estimated here · ' + esc([...row.profiles].map(p => p.name).join(', ')) :
      'No matching estimate. Check what’s actually here before you buy.'}</p>
    ${gaps.length ? `<h3>${key === 'scent' ? 'Months without a scented flower estimate' : 'Months without an estimate'}</h3>
      <div class="gap-months">${gaps.map(n => `<button data-site="${esc(area)}" data-gap="${key}" data-when="${n}" aria-pressed="${m === n}">${months[n-1]}</button>`).join('')}</div>` : ''}
    ${guide}
    ${ideas ? `<p>These ideas fit the estimated window. Trials change your plan and may add shopping suggestions. Your planted inventory stays the same.</p>${ideas}` : guide ? '' :
      `<h3>${area === 'all' ? 'Choose an area for planting trials' : 'A small test for this spot'}</h3>
      <p>${esc(fieldIdea(key,m,area))}</p>
      <small>Verify the plant, site and safety for children and pets. This idea is outside the forecast.</small>
      ${area === 'all' ? `<label>Area<select id="ideaArea" data-measure="${key}" data-when="${m}">${areas('all')}</select></label>` : ''}`}
    </div>`;
}


const textureMarks = {
  Fine: '<path d="M3 22Q9 11 23 4M7 17L6 9M11 13L11 5M15 10L16 3M7 17L16 18M11 13L20 14M16 9L23 9"/>',
  Leafy: '<path d="M5 20Q1 4 22 3Q22 23 5 20ZM2 23L17 8M9 16L8 10M13 12L18 13"/>',
  Bold: '<path d="M12 23C10 16 -2 14 3 5Q8 0 12 6Q18 0 22 6C26 15 14 17 12 23ZM12 22V6M12 13L6 9M12 16L18 11"/>',
  Divided: '<path d="M12 23V16L3 17L7 13L1 6L10 10L12 1L15 10L23 6L18 13L22 17L12 16"/>',
};

function mark(name) {
  if (textureMarks[name])
    return `<svg aria-hidden="true" viewBox="0 0 25 25">${textureMarks[name]}</svg>`;
  return `<i style="--swatch:${flowerPaint[name] || 'var(--tone)'}"></i>`;
}

export function groupRows(groups, v) {
  const planted = established(D);
  return [...groups]
    .map(([name, members]) => {
      const chips = members.map((p) => {
        const rows = planted.filter((e) => e.plant_id === p.id && plantedHere(e, S.area));
        const status = !v.base.has(p.id)
          ? 'Projected'
          : S.area !== 'all' && rows.some((e) => e.location_status === 'tentative')
            ? 'Tentative'
            : '';
        return `<span>${link(p)}${status ? ` <small>${status}</small>` : ''}</span>`;
      });
      return `<div class="metric-group"><b>${mark(name)}${esc(name[0].toUpperCase() + name.slice(1))}</b><div>${chips.join('')}</div></div>`;
    })
    .join('');
}

export function recordPanel(kind, notes) {
  if (!kind) return '';
  const sightings = notes
    .map(
      (n) =>
        `<li><small>${esc(n.date)} · ${esc(areaName(n.area || 'all'))}</small>
      ${n.plant ? link(plant(n.plant)) : ''} ${esc(n.strength)}
      ${n.ounces ? `<b>${n.ounces} oz</b>` : ''} <p>${esc(n.note)}</p></li>`,
    )
    .join('');
  const weights = new Map();
  for (const n of notes.filter((n) => n.ounces)) {
    const year = n.date.slice(0, 4);
    weights.set(year, (weights.get(year) || 0) + n.ounces);
  }
  return `<section class="metric-evidence">
    <div><h3>Recorded in ${monthName(S.focus)}</h3><button class="inline" data-observe="${kind}">${icon('Plus', 15)} ${observationLabels[kind]}</button></div>
    ${[...weights].map(([year, oz]) => `<p><b>${year} · ${+oz.toFixed(2)} oz</b> from weighed harvests this month</p>`).join('')}
    ${sightings ? `<ul>${sightings}</ul>` : `<p>No ${kind.toLowerCase()} records for this month in the selected area. Estimates stay separate from observations.</p>`}
  </section>`;
}

function compareAreas(mode) {
  const key = S.metric;
  const byArea = D.garden.sections
    .map(({ name }) => {
      const v = view(name, mode);
      const row = monthlyMetrics(v, name, S.focus)[key];
      return {
        name,
        count: row.count,
        size: v.plants.length,
        sample: [...row.profiles].slice(0, 2).map((p) => p.name),
      };
    })
    .sort((a, b) => b.count - a.count || b.size - a.size);
  const max = byArea[0].count || 1;
  function button({ name, count, sample, size }) {
    return `<button data-compare-area="${esc(name)}" aria-pressed="${S.area === name}">
      <span>${esc(name)}<small>${size ? esc(sample.join(' · ')) || 'No estimate' : 'No profiles assigned'}</small></span>
      <i><i style="width:${(count / max) * 100}%"></i></i><b>${count || '–'}</b>${icon('ChevronRight', 14)}</button>`;
  }
  const show = Math.min(3, byArea.filter((a) => a.count).length);
  return `<section class="metric-compare">
    <h3>${metrics[key].label} across areas</h3>
    <p>${monthName(S.focus)} · ${mode === 'planted' ? 'Existing' : 'Projected'} · Select an area to explore it.</p>
    ${byArea.slice(0, show).map(button).join('')}
    ${!show ? '<p>No area has a matching estimate. Some records are garden-wide only.</p>' : ''}
    <details><summary>${byArea.length - show} more areas</summary>${byArea.slice(show).map(button).join('')}</details>
    <small>Shared plantings can appear in more than one bed. Tentative locations are included. Whole-garden totals also include unplaced profiles.</small>
  </section>`;
}

// Compare one eligible trial against the current full plan, without moving
// plants placed elsewhere or adding suggestions to the inventory.
function monthIdeas(v, row) {
  if (S.area === 'all' || S.tab !== 'plan' || S.mode !== 'planned') return '';
  const choices = new Set(trialOptions(D).map((e) => e.plant_id));
  const ideas = Object.entries(D.design.areas[S.area].ideas).flatMap(([id, reason]) => {
    if (!choices.has(id) || v.base.has(id) || (local.trials[id] && local.trials[id] !== S.area))
      return [];
    const inPlan = local.trials[id] === S.area;
    const trial = { ...local.trials };
    if (inPlan) delete trial[id];
    else trial[id] = S.area;
    const alternative = inventory(D, S.area, 'planned', trial);
    const other = monthlyMetrics(alternative, S.area, S.focus)[S.metric];
    const after = inPlan ? row : other;
    if (!after.profiles.has(plant(id))) return [];
    const roles = [...after.groups]
      .filter(([, ps]) => ps.includes(plant(id)))
      .map(([name]) => name);
    return [
      `<article><b>${link(plant(id))} · ${esc(roles.join(' / '))}</b>
      <p>${esc(reason)}</p>
      <button class="outline" data-trial="${id}">${inPlan ? 'Remove trial' : 'Try here'}</button>
      <small>${row.count === other.count ? 'Repeats an existing group' : metrics[S.metric].label + ' · ' + row.count + ' → ' + other.count}</small></article>`,
    ];
  });
  return ideas.length
    ? `<section class="metric-ideas"><h3>Test a change for ${monthName(S.focus)}</h3>
    <p>Each trial changes this plan only. Check space, light and safety before planting.</p>${ideas.join('')}</section>`
    : '';
}

function daphneTrial() {
  if (![2,3].includes(S.focus) || !additionalSites['daphne-odora'].includes(S.area) || S.metric !== 'scent' || S.tab !== 'plan' || S.mode !== 'planned') return '';
  const where = local.trials['daphne-odora'];
  const placed = where === S.area;
  return `<section class="hint">
    <b>Fragrance idea · ${link(plant('daphne-odora'), 'Daphne odora')}</b>
    <p>A sheltered, well-drained site could bring strong scent in February and March. Toxic if eaten. Keep away from children and pets.</p>
    ${where ? `<p>Trial placement · ${esc(where)}</p>` : ''}
    ${
      S.area === 'all'
        ? 'Select an area to try a placement.'
        : `<button class="outline" data-trial="daphne-odora">${placed ? 'Remove trial' : where ? 'Move trial here' : 'Try in this area'}</button>`
    }
  </section>`;
}

export function analytics(v) {
  const mode = S.tab === 'plan' ? S.mode : 'planted';
  const key = S.metric;
  const metric = metrics[key];
  const year = calendarMetrics(v, S.area);
  const base = mode === 'planted' ? year : calendarMetrics(view(S.area, 'planted'), S.area);
  const label = { planted: 'Existing plants', purchased: 'With purchases', planned: 'Full plan' }[mode];
  return `<section class="metrics" style="--tone:${metric.ink}">
    <div class="metrics-heading">
      <div><small>${label} · ${esc(areaName(S.area))}</small><h2>Year at a glance</h2></div>
      <button class="text" data-tab="${S.tab === 'plan' ? 'seasons' : 'plan'}">${S.tab === 'plan' ? 'Back to existing' : 'Compare plan'} ${icon('ArrowRight', 15)}</button>
    </div>
    <p>Tap a cell for plants and dates. Colors, heights and leaf forms count groups. Other rows count plant types.</p>
    <div class="year-reading">${matrix(year, base)}
      <section class="year-selection" aria-live="polite">
        <div class="metric-nav"><h3>${metric.title} · ${months[S.focus - 1]}</h3>
          <button aria-label="Previous month" data-month-step="-1">${icon('ChevronLeft', 16)}</button>
          <button aria-label="Next month" data-month-step="1">${icon('ChevronRight', 16)}</button></div>
        ${metricReading(v, year, key, base)}
      </section>
    </div>
    ${S.area === 'all' ? `<details data-keep="compare-areas"><summary>Compare garden areas</summary>${compareAreas(mode)}</details>` : ''}
    </section>`;
}

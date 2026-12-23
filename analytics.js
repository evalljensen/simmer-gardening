import { areaName, D, esc, flowerPaint, icon, link, local, plant, state as S, view } from './ui.js';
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
    <p>Shading compares months within each row. A dash means no matching estimate.${year !== base ? ' Gold corners show added plants, including repeats of a color, layer or texture.' : ''}</p></div>`;
}

export function gardenStory(row, year, key, notes) {
  const has = (id) => row.profiles.has(plant(id));
  const hasGroup = (name) => row.groups.has(name);
  const active = (test) => {
    const hits = year.flatMap((r, i) => (test(r[key]) ? [i + 1] : []));
    return hits.length ? range(hits) : '';
  };
  const multiple = (name) => row.groups.get(name)?.length > 1;
  switch (key) {
    case 'bloom': {
      if (S.tab !== 'plan' && row.count && notes.length)
        return `${plural(notes.length, 'bloom record')} in ${monthName(S.focus)} across the journal. Compare the dated flowers below with the monthly estimate.`;
      const single = active((r) => r.count === 1);
      return single
        ? 'One profile carries the display in ' +
            single +
            '. A short flowering spell could leave part of that month quiet.'
        : 'The bloom calendar counts varieties and groups. A single large shrub can still dominate a bed.';
    }
    case 'color': {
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
    case 'height':
      return row.count > 1
        ? 'Flowering spans more than one layer. Look at the lowest and highest together to see what bridges the gap.'
        : 'A low drift and a taller flowering shrub can create contrast even if they share a color.';
    case 'scent': {
      const flowers = active((r) => [...r.groups.keys()].some((k) => k.endsWith('blossom')));
      if (has('sweet-box'))
        return 'Christmas box can perfume the shaded side passage in winter. Its exact spot by the driveway is still tentative.';
      if (hasGroup('Aromatic leaves') && row.groups.size === 1)
        return 'This month’s scent comes from foliage. It is easiest to notice beside a path, where leaves get brushed.';
      if (flowers)
        return (
          'Estimated scented blossom in ' +
          flowers +
          '. Wind and shelter can make the same shrub smell stronger near a door.'
        );
      return 'Flower color alone says little about scent. The fragrance of many roses, azaleas and rhododendrons depends on the cultivar.';
    }
    case 'food': {
      const fruit = active((r) => r.groups.has('Orchard fruit') || r.groups.has('Berries & vines'));
      if (fruit)
        return (
          'Fruit picking could span ' +
          fruit +
          '. Compare that run with the herb season to spot the change from leaves to fruit.'
        );
      if (has('rosemary'))
        return 'Rosemary stretches the herb season into winter. A picking window can include small snips even when growth has slowed.';
      return 'The harvest calendar estimates when a crop might be ready. Only weighed harvests contribute to your yield record.';
    }
    case 'texture':
      if (hasGroup('Bold') && (hasGroup('Fine') || hasGroup('Divided')))
        return `${row.groups.get('Bold')[0].name} brings broad leaves, while ${(row.groups.get('Divided') || row.groups.get('Fine'))[0].name} adds finer detail. The contrast works best in one sightline.`;
      if (has('japanese-maple'))
        return 'The maple’s divided leaves stand out against the solid face of the stone wall. A broad leaf nearby would echo that contrast.';
      return 'Texture comes from the scale and shape of foliage. A single leaf shape can unify a border, while a contrasting shape draws the eye.';
    case 'forage': {
      const nectar = active((r) => [...r.groups.keys()].some((k) => k.startsWith('Nectar')));
      return (
        (!nectar
          ? 'No likely nectar window recorded here.'
          : 'Possible nectar in ' + nectar + '.') +
        ' Double flowers can hide the center from visitors, so flower count alone can overstate the food supply.'
      );
    }
    case 'evergreen': {
      if (row.count && row.groups.size > 1)
        return `${[...row.groups.values()].map((ps) => ps[0].name).join(' · ')}. These carry ${row.groups.size} different leaf textures into winter.${S.area === 'all' ? ' Compare beds to see where they occur together.' : ''}`;
      const resting = year.filter((r) => !r.bloom.count).length;
      return resting && row.count
        ? `Persistent foliage helps hold the view together through ${plural(resting, 'month')} without a recorded bloom window.`
        : 'A low fern and a tall conifer contribute different shapes even when neither is in flower. The winter baseline stays constant across the year.';
    }
  }
}

function highlight(year, base, notes, total) {
  const key = S.metric;
  const metric = metrics[key];
  const row = year[S.focus - 1][key];
  const { peak, covered, gaps, max } = summary(year, key);
  const existing = base[S.focus - 1][key];
  const prev = existing.count;
  const repeats = metric.diversity
    ? [...row.groups].flatMap(([name, ps]) => {
        const count = existing.groups.get(name)?.length;
        return count && ps.length > count
          ? [name + ' · ' + count + ' → ' + ps.length + ' profiles']
          : [];
      })
    : [];
  const changed = year.flatMap((m, i) =>
    m[key].profiles.size > base[i][key].profiles.size ? [i + 1] : [],
  );
  const story = total
    ? gardenStory(row, year, key, notes)
    : 'This area has no assigned profiles in this view. Its seasons are still unknown.';
  return `<section class="metric-highlight" aria-live="polite">
    <small>${monthName(S.focus)} · ${metric.label}</small>
    <h3><strong>${row.count}</strong> ${unit(row.count, metric.unit)}</h3>
    ${year === base ? '' : `<b>${prev} existing → ${row.count} projected</b>`}
    ${repeats.length ? `<p class="metric-repeats">${esc(repeats.join(' / '))}</p>` : ''}
    <p>${esc(story)}</p>
    <dl><div><dt>Across the year</dt><dd>${covered.length} of 12 months</dd></div>
    ${max ? `<div><dt>${peak.length === 12 ? 'Steady' : 'Peak · ' + max}</dt><dd>${range(peak)}</dd></div>` : ''}
    ${gaps.length ? `<div><dt>No estimate</dt><dd>${range(gaps)}</dd></div>` : ''}
    ${changed.length ? `<div><dt>Plan adds to</dt><dd>${range(changed)}</dd></div>` : ''}</dl>
  </section>`;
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
    ${S.area !== 'all' ? '<button class="text" data-compare-area="all">View whole garden ' + icon('ArrowRight', 15) + '</button>' : ''}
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
  if (S.metric !== 'scent' || S.tab !== 'plan' || S.mode !== 'planned') return '';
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
  const row = year[S.focus - 1][key];
  const kind = observationKinds[key];
  const notes = kind
    ? observationsFor([...D.observations, ...local.notes], S.area, S.focus, kind)
    : [];
  const where = esc(areaName(S.area));
  const label = { planted: 'Existing plants', purchased: 'With purchases', planned: 'Full plan' }[
    mode
  ];
  const empty = v.plants.length
    ? 'No matching estimate for this month.'
    : 'No plants assigned in this view.';
  const extra = row.other.size
    ? `<details class="metric-extra" ${!row.count || key === 'forage' ? 'open' : ''}>
    <summary>${key === 'forage' ? 'Habitat & uncertain flowers' : 'Outside the count'}</summary>
    ${key === 'forage' ? '<p>Woody cover and ground shelter may offer refuge. Hollow or pithy stems can support nesting if left standing. These are year-round habitat possibilities.</p>' : ''}
    ${groupRows(row.other, v)}</details>`
    : '';
  return `<section class="metrics" style="--tone:${metric.ink}">
    <div class="metrics-heading">
      <div><small>${label} · ${where}</small><h2>Year at a glance</h2></div>
      <button class="text" data-tab="${S.tab === 'plan' ? 'seasons' : 'plan'}">${S.tab === 'plan' ? 'Back to existing' : 'Compare plan'} ${icon('ArrowRight', 15)}</button>
    </div>
    <p>Select a row or month to see the plants behind each estimate.</p>
    <div class="metric-top">${matrix(year, base)}${highlight(year, base, notes, v.plants.length)}</div>
    <div class="metric-bottom">
      <div><div class="metric-nav"><h3>${metric.title} · ${months[S.focus - 1]}</h3>
        <button aria-label="Previous month" data-month-step="-1">${icon('ChevronLeft', 16)}</button>
        <button aria-label="Next month" data-month-step="1">${icon('ChevronRight', 16)}</button></div>
        <p>${metric.note}</p>
        ${row.count ? groupRows(row.groups, v) : `<p class="metric-zero">${empty}</p>`}
        ${extra}${monthIdeas(v, row)}${daphneTrial()}${mode === 'planted' ? recordPanel(kind, notes) : ''}
      </div>
      ${compareAreas(mode)}
    </div></section>`;
}

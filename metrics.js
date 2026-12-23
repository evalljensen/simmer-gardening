import { months } from './garden.js';
import { colorInfo } from './ui.js';
import { layers, level } from './balance.js';
import { traits } from './traits.js';

// Label, unit, ink and interpretation for each row of the same calendar.
// Some rows measure diversity (distinct groups), others count plant profiles.
export const metrics = {
  bloom: {
    label: 'Bloom',
    title: 'Bloom succession',
    unit: 'flowering profile',
    ink: '#9d4564',
    note: 'Each plant profile counts once, even for a drift of bulbs. Estimated windows can overlap without flowers opening on the same day.',
  },
  color: {
    label: 'Colors',
    title: 'Flower colors',
    unit: 'color family',
    ink: '#b54d34',
    diversity: true,
    note: 'Distinct petal and bract colors in the bloom estimates. A multicolor profile can appear in two groups. A repeat needs a second plant in the same sightline.',
  },
  height: {
    label: 'Heights',
    title: 'Layers in flower',
    unit: 'flowering layer',
    ink: '#605890',
    diversity: true,
    note: 'Four height bands for plants estimated in flower. Garden measurements take priority over midpoints of mature ranges. Trained fruit trees often lack reliable heights.',
  },
  scent: {
    label: 'Fragrance',
    title: 'Scent in the garden',
    unit: 'scent source',
    ink: '#895387',
    note: 'Flower fragrance follows the bloom window. Aromatic leaves usually need a brush or a touch. Air temperature, wind and distance affect what you can smell.',
  },
  food: {
    label: 'Harvest',
    title: 'Edible harvests',
    unit: 'harvest profile',
    ink: '#986016',
    note: 'Each crop counts once in its typical picking window. Actual yields depend on age, pollination and weather. Confirm identity before eating anything.',
  },
  texture: {
    label: 'Leaf forms',
    title: 'Foliage textures',
    unit: 'leaf texture',
    ink: '#617330',
    diversity: true,
    note: 'Fine sprays, leafy masses, bold leaves and divided forms give four ways to contrast foliage. Leaf windows are broad estimates, especially for bulbs and tender plants.',
  },
  forage: {
    label: 'Pollinators',
    title: 'Pollinator forage',
    unit: 'forage candidate',
    ink: '#996027',
    note: 'Likely nectar or pollen sources in flower. Weather, flower form and cultivar affect access. Actual visitors need a sighting. Shelter is shown separately.',
  },
  evergreen: {
    label: 'Evergreen',
    title: 'Winter structure',
    unit: 'evergreen profile',
    ink: '#216458',
    note: 'Profiles marked evergreen form the same baseline every month. The count describes variety. Canopy area and winter leaf retention have yet to be measured.',
  },
};

export function hues(p) {
  const names = colorInfo(p)[0].toLowerCase().split(' / ');
  const aliases = {
    'neon pink': 'pink',
    'pale blue': 'blue',
    purple: 'violet',
    lilac: 'violet',
    cream: 'white',
  };
  return [...new Set(names.filter((c) => !c.includes('unknown')).map((c) => aliases[c] || c))];
}

function bucket() {
  return { groups: new Map(), profiles: new Set(), other: new Map(), count: 0 };
}

function collect(row, key, p) {
  if (!row.groups.has(key)) row.groups.set(key, []);
  row.groups.get(key).push(p);
  row.profiles.add(p);
}

// Conditional matches and missing records never increase a score.
function aside(row, key, p) {
  if (!row.other.has(key)) row.other.set(key, []);
  row.other.get(key).push(p);
}

export function monthlyMetrics(v, area, month) {
  const result = Object.fromEntries(Object.keys(metrics).map((id) => [id, bucket()]));
  const { bloom, color, height, scent, food, texture, forage, evergreen } = result;
  const active = new Set(v.blooms[month - 1]);
  const harvest = new Set(v.harvest[month - 1]);
  for (const p of v.plants) {
    const t = traits(p);
    const flowering = active.has(p);
    if (flowering) {
      collect(bloom, 'In flower', p);
      const paints = hues(p);
      if (!paints.length) aside(color, 'Color unrecorded', p);
      for (const hue of paints) collect(color, hue, p);
      const band = level(p, area);
      if (band < 4) collect(height, layers[band], p);
      else aside(height, 'Height unrecorded', p);
      if (t.forage === 'Depends on flower form') aside(forage, t.forage, p);
      else if (t.forage) collect(forage, t.forage, p);
      else aside(forage, 'Forage value unverified', p);
    } else if (!p.calendar.flowering?.length) aside(bloom, 'No flower calendar', p);

    if (t.scent === 'Varies by cultivar') {
      if (flowering || !p.calendar.flowering?.length) aside(scent, t.scent, p);
    } else if (t.scent && (t.scent === 'Aromatic leaves' ? t.inLeaf(month) : flowering)) {
      collect(scent, t.scent, p);
    }
    if (v.harvestHolds.has(p.id)) {
      aside(food, v.harvestHolds.get(p.id), p);
    } else if (harvest.has(p)) collect(food, t.crop || 'Other harvest', p);
    else if (t.crop && !p.calendar.harvest?.length) aside(food, 'No picking window', p);
    if (t.inLeaf(month)) collect(texture, t.texture, p);
    else if (!t.texture) aside(texture, 'Texture unassigned', p);
    if (t.habitat) aside(forage, t.habitat, p);
    if (p.foliage_type === 'evergreen') {
      collect(evergreen, t.texture || 'Other foliage', p);
    } else if (
      [
        'likely evergreen',
        'semi-evergreen',
        'evergreen or deciduous',
        'persistent groundcover',
      ].includes(p.foliage_type)
    ) {
      aside(evergreen, p.foliage_type, p);
    } else if (!p.foliage_type) aside(evergreen, 'Persistence unrecorded', p);
  }
  for (const [id, row] of Object.entries(result)) {
    row.count = metrics[id].diversity ? row.groups.size : row.profiles.size;
  }
  return result;
}

export const calendarMetrics = (v, area) => months.map((_, i) => monthlyMetrics(v, area, i + 1));

export function summary(year, id) {
  const counts = year.map((m) => m[id].count);
  const max = Math.max(...counts);
  const matching = (match) => counts.flatMap((n, i) => (match(n) ? [i + 1] : []));
  return {
    max,
    counts,
    peak: matching((n) => n && n === max),
    gaps: matching((n) => !n),
    covered: matching((n) => n > 0),
  };
}

export function observationsFor(notes, area, month, kind) {
  return notes
    .filter(
      (n) =>
        n.kind === kind &&
        (area === 'all' || n.area === area) &&
        Number(n.date.slice(5, 7)) === month,
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

import {
  D,
  esc,
  icon,
  link,
  local,
  now,
  options,
  plant,
  rule,
  section,
  state as S,
  view,
} from './ui.js';
import { months } from './garden.js';
import { frames, stamp } from './survey.js';

export function monthlyEvidence(records, area, year) {
  const visits = records.filter((r) => r.area === area && r.date.startsWith(year + '-'));
  return months.map((_, i) => {
    const month = visits.filter((r) => Number(r.date.slice(5, 7)) === i + 1);
    const blooms = month.filter((r) => r.kind === 'Flowering');
    const quiet = new Set(
      month.filter((r) => r.kind === 'No bloom seen' && !r.plant).map((r) => r.date),
    );
    const surveyed = month.some(
      (r) => r.kind === 'survey' || r.kind === 'Survey' || r.kind === 'Site note',
    );
    const status = blooms.length
      ? 'Flowering'
      : quiet.size >= 2
        ? 'Check gap'
        : quiet.size
          ? 'Revisit'
          : surveyed
            ? 'Survey only'
            : 'Unseen';
    return { status, blooms, quiet: quiet.size };
  });
}
function evidence(area) {
  const records = [...D.observations, ...local.notes, ...frames(area).map((f) => ({ ...f, area }))];
  const years = [
    ...new Set([
      now().year,
      ...records.filter((x) => x.area === area).map((r) => +r.date.slice(0, 4)),
    ]),
  ].sort((a, b) => b - a);
  const year = years.includes(S.walkYear) ? S.walkYear : years[0];
  const data = monthlyEvidence(records, area, year);
  const current = data[S.walkMonth - 1],
    expected = view(area, 'planted').blooms[S.walkMonth - 1];
  const message = {
    Flowering:
      'Recorded flowers · ' +
      current.blooms
        .map((b) => esc(plant(b.plant)?.name || b.note) + ' (' + esc(b.date) + ')')
        .join(', '),
    'Check gap':
      'Two or more visits on distinct days found no blooms. Check foliage value, light and moisture before testing a single addition.',
    Revisit:
      'One visit found no flowers. Check the full bed again in a week or two before considering a change.',
    'Survey only': 'There is a survey or site note here. Flowering was not checked across the bed.',
    Unseen: 'No bloom check recorded. A missing observation does not establish a gap.',
  }[current.status];
  return `${rule(
    'What flowered here?',
    `<select id="walkYear" aria-label="Survey year">${options(
      years.map((y) => [y, y]),
      year,
    )}</select>`,
  )}
 <div class="evidence">${data.map(({ status }, i) => `<button data-survey-month="${i + 1}" data-status="${status}" aria-pressed="${S.walkMonth === i + 1}"><b>${months[i]}</b><span>${status}</span></button>`).join('')}</div>
 <p><b>${months[S.walkMonth - 1]} ${year}</b> · ${message}</p>
 <p class="muted">Expected from planted profiles · ${expected.map((p) => link(p)).join(' · ') || 'No flowering window listed'}</p>
 <div class="controls"><button class="outline" data-observe="Flowering">Log a bloom</button><button class="outline" data-observe="No bloom seen">No blooms seen</button><button class="inline" data-tab="plan">Review planting plan ${icon('ArrowRight', 14)}</button></div>`;
}
function comparison(slides) {
  const shots = slides.filter((f) => f.path);
  if (shots.length < 2)
    return slides
      .map(
        (f) =>
          `<button class="yard-photo" data-frame="${D.media.indexOf(f)}">${f.path ? `<img class="detail" src="${esc(f.path)}" alt="${esc(f.title)}">` : ''}<small>${esc(f.title)} · ${stamp(f)} ${icon('ArrowUpRight', 13)}</small></button>`,
      )
      .join('');
  const first = shots[0],
    last = shots.at(-1);
  return `<div class="split-view">
 <img alt="${esc(last.title)}" src="${esc(last.path)}">
 <img alt="${esc(first.title)}" src="${esc(first.path)}">
 <i></i><input aria-label="Compare earlier and later views" id="seasonSlide" type="range" value="50" min="0" max="100">
 </div><div class="bar">${[first, last].map((f) => `<button class="text" data-frame="${D.media.indexOf(f)}">${stamp(f)} ${icon('ArrowUpRight', 12)}</button>`).join('')}</div>
 <small>Drag to compare. Handheld viewpoints differ slightly.</small>`;
}
export function repeatViews(area) {
  const g = section(area);
  const spots = g.viewpoints || [
    {
      name: area,
      guide:
        'Pick one safe position. Repeat the same framing with the ground and a fixed landmark in view.',
      frames: frames(area)
        .slice(0, 1)
        .map((f) => f.id),
    },
  ];
  const point = spots.find((p) => p.name === S.spot) || spots[0];
  const slides = point.frames
    .map((id) => D.media.find((f) => f.id === id))
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date));
  return `<section class="repeat">
 <div class="bar"><h2>Through the seasons</h2><select id="spot" aria-label="Photo viewpoint">${options(
   spots.map((p) => [p.name, p.name]),
   point.name,
 )}</select></div>
 <p>${esc(point.guide)}</p>
 ${comparison(slides)}
 ${evidence(area)}
 </section>`;
}
export function cameraPlan() {
  return `<details class="panel camera-plan"><summary>Future cameras · 6 core views + 4 optional</summary>
 <p>Start with one fixed daytime still per view each day at a consistent local hour. Keep the original timestamp and view number. Take a new baseline if the camera moves. Aim inside the garden and mask windows, roads and neighbouring property.</p>
 <p>Compare weekly frames in spring and monthly frames through the year. Confirm small flowers and fruit up close. Check a quiet bed twice on different days before considering a planting trial. The camera plan is a proposal. No devices are connected.</p>
 ${D.garden.camera_plan.map((c, i) => `${i === 6 ? '<h3>Optional views</h3>' : ''}<div class="item"><b>${i + 1}</b><div><button class="text" data-walk="${esc(c.area)}">${esc(c.area)} · ${esc(c.viewpoint)}</button><small>${esc(c.goal)}</small></div></div>`).join('')}
 </details>`;
}

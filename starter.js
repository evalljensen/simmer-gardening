// First garden views use the owner's records only. A draft may have no profiles or guides.
import { D, state as S, local, esc, options, areas, icon, link, view, actionCheck, track, calendarHead } from './ui.js';
import { monthName, range } from './garden.js';
import { monthBar } from './month.js';
import { guideRows, onList } from './orders.js';

export const installHelp = `<details class="install-help"><summary>iPhone · Add to Home Screen</summary>
  <p>Open your own garden link in Safari. Tap Share (the square with an up arrow, sometimes under …). Scroll down and tap View More or More if needed.</p>
  <p>Choose Add to Home Screen. If missing, use Edit Actions. Turn on Open as Web App if offered, then tap Add. Open the new icon while online.</p>
  <p>Safari and the Home Screen app can have separate storage. Back up any saved notebook in Journal first and restore it in the app if needed.</p></details>`;

// Interpolate contours between cell centers. Use about eight intervals and
// avoid implying fine changes on almost level ground.
function contours(rows, low, high, unit) {
  const min = unit === 'm' ? .5 : 2;
  const interval = Math.max(min, Math.ceil((high-low) / 8 / min) * min);
  const w = 100 / rows[0].length, h = 100 / rows.length;
  let path = '';
  for (let z = Math.floor(low/interval)*interval + interval; z < high; z+=interval) {
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) {
      const v = [rows[i-1][j-1], rows[i-1][j], rows[i][j], rows[i][j-1]];
      const cuts = [];
      for (let k=0; k<4; k++) {
        const a=v[k], b=v[(k+1)%4];
        if ((a>=z)===(b>=z)) continue;
        const t=(z-a)/(b-a);
        const x=w*(j-.5+[t,1,1-t,0][k]), y=h*(i-.5+[0,t,1,1-t][k]);
        cuts.push(x.toFixed(2)+' '+y.toFixed(2));
      }
      if (cuts.length===4 && (v[0]>=z)===(v.reduce((sum,n)=>sum+n,0)>=4*z)) cuts.push(cuts.shift());
      for (let n=0; n<cuts.length; n+=2) path+='M'+cuts[n]+'L'+cuts[n+1];
    }
  }
  return {interval,path};
}

// Rows run from the top landmark to the bottom. The source grid must already
// be clipped and oriented to the sketch. Never synthesize elevations from pins.
export function terrainViews(t, top = 'Top', bottom = 'Bottom') {
  const rows = t?.grid;
  if (!t?.source || !t.date || !t.resolution || !['m','ft'].includes(t.unit) ||
      !Array.isArray(rows) || rows.length < 2 || rows.length > 100 ||
      !Array.isArray(rows[0]) || rows[0].length < 2 || rows[0].length > 100 ||
      !rows.every(row => Array.isArray(row) && row.length === rows[0].length && row.every(h => Number.isFinite(h) && Math.abs(h) < 100000))) return null;
  const values = rows.flat(), low = Math.min(...values), high = Math.max(...values);
  const ratio = h => high === low ? .5 : (h-low)/(high-low);
  const label = h => esc(Number(h.toFixed(2))) + ' ' + t.unit;
  const lines = contours(rows,low,high,t.unit);
  const w = 100/rows[0].length, h = 100/rows.length;
  const relief = rows.map((row,i) => row.map((height,j) =>
    `<rect x="${w*j}" y="${h*i}" width="${w+.02}" height="${h+.02}" fill="hsl(${172-125*ratio(height)} 34% ${48+40*ratio(height)}%)"/>`).join('')).join('');
  const column = Math.floor(rows[0].length/2);
  const section = (column + .5) * w;
  const change = rows.at(-1)[column] - rows[0][column];
  const summary = Math.abs(change) < (t.unit==='m' ? .5 : 2)
    ? 'The two ends are at similar heights.'
    : `The ${esc(bottom || 'bottom')} end is about ${label(Math.abs(change))} ${change > 0 ? 'higher' : 'lower'} than the ${esc(top || 'top')} end.`;
  const points = rows.map((row,i) => `${i*300/(rows.length-1)},${72-ratio(row[column])*62}`).join(' ');
  return {
    map: `<svg role="img" aria-label="Ground elevation, low teal to high sand" viewBox="0 0 100 100"><g shape-rendering="crispEdges">${relief}</g><path d="${lines.path}" fill="none" stroke="#1c493b" opacity=".56" stroke-width=".24"/>
      <path d="M${section} 0V100" stroke="#194534" stroke-width=".55" stroke-dasharray="1.4 1.2"/></svg>`,
    key: `<p class="relief-key"><span>Low · ${label(low)}</span><span>High · ${label(high)}</span></p>
      ${lines.path ? `<small>Each contour marks ${label(lines.interval)} of elevation change.</small>` : ''}
      <h3>Ground profile</h3>
      <p>${summary}</p>
      <svg viewBox="0 0 300 84" role="img" aria-label="Elevation down the middle of the map, from ${label(rows[0][column])} to ${label(rows.at(-1)[column])}">
        <polygon points="0,84 ${points} 300,84" fill="#dce8cb"/>
        <polyline points="${points}" stroke="#346651" stroke-width="2" fill="none"/></svg>
      <small>${esc(top || 'Top')} → ${esc(bottom || 'Bottom')} along the dashed line. Vertical scale exaggerated.</small>
      <p class="footnote">${esc(t.source)} · ${esc(t.date)} · ${esc(t.resolution)}. Approximate ground heights. Verify grades on site.</p>`
  };
}
function sketch(slope) {
  const angle = {'Top to bottom':90,'Bottom to top':-90,'Left to right':0,'Right to left':180}[slope];
  return `<svg viewBox="0 0 100 100" role="img" aria-label="Approximate garden sketch ${esc(slope)}">
    <path stroke="#afc8a4" stroke-dasharray="1 1" stroke-width=".4" d="M20 0v100M40 0v100M60 0v100M80 0v100M0 20h100M0 40h100M0 60h100M0 80h100"/>
    ${Number.isFinite(angle) ? `<path transform="rotate(${angle} 50 50)" d="M10 40h80m-7-5 7 5-7 5" fill="none" stroke="#568375" stroke-width="1.3"/>` : ''}</svg>`;
}

export function personalAtlas(index, inventory, photo) {
  const { atlas:a, sections } = D.garden, bed = sections[index];
  const relief = a.request === 'skip' ? null : terrainViews(a.terrain, a.top, a.bottom);
  const starting = a.provisional && sections.length === 1 && !bed.pin;
  const pins = new Map();
  sections.forEach((s,i) => {
    if (!s.pin) return;
    const key = s.pin.join(',');
    if (!pins.has(key)) pins.set(key, []);
    pins.get(key).push(i);
  });
  const field = (title, value) => value ? `<h3>${title}</h3><p>${esc(value)}</p>` : '';
  const question = !bed.planted && !inventory.trim() ? 'What grows here now? One plant name or a photo in your Astra chat is enough.' :
    'You can tell Astra about changes whenever you spot them.';
  const notes = [...local.notes, ...D.observations].filter(n => n.area === bed.name && n.kind === 'Site note');
  return `<section class="atlas first-atlas"><h1>Garden atlas</h1>
    <p>${starting ? esc([D.garden.region,a.land].filter(Boolean).join(' · ') || D.garden.name) : (relief ? 'Ground elevations with approximate bed positions.' : 'Sketch only · no measured elevations.') + ' Pick a pin or a name.'}</p>
    <div class="atlas-grid"><div>
      ${starting && !relief ? '<p>We don’t have reliable elevations for this spot yet. You can still start with one plant.</p>' : `<b class="map-edge">${esc(a.top || 'Top of map')}</b>
      <div class="atlas-plan">${relief?.map || sketch(a.slope)}
        ${[...pins.values()].map(ids => {
          const i = ids.includes(index) ? index : ids[0], [x,y] = sections[i].pin;
          const next = ids[(ids.indexOf(i) + (i===index ? 1 : 0)) % ids.length];
          return `<button style="left:clamp(21px,${Number(x)}%,100% - 21px);top:clamp(21px,${Number(y)}%,100% - 21px)" data-place="${next}" aria-pressed="${index===i}" aria-label="${esc(ids.map(n=>sections[n].name).join(', '))}">${i+1}${ids.length>1?'+':''}</button>`;
        }).join('')}
      </div>
      <b class="map-edge">${esc(a.bottom || 'Bottom of map')}</b>`}
      ${relief?.key || ''}
      ${a.slope ? `<p>Reported slope · ${esc(a.slope)}</p>` : ''}
      ${!starting && a.land ? `<p>${esc(a.land)}</p>` : ''}
      ${!starting && !relief && a.request==='lookup' ? '<small>Elevation lookup pending.</small>' : ''}
      ${!relief && a.request==='file' ? '<small>Share your map and a known distance privately with Astra to align the terrain.</small>' : ''}
    </div>
    <div class="atlas-detail"><div class="atlas-selector" ${starting ? 'hidden' : ''}>
      <select id="atlasArea" aria-label="Atlas area">${options(sections.map((s,i)=>[s.name,'#'+(i+1)+' '+s.name+(s.pin?'':' · Pin pending')]),bed.name)}</select>
      <button class="text" data-return-map>Map</button></div>
      ${photo ? `<img class="bed-photo" alt="${esc(photo.title)}" src="${esc(photo.path)}">` : ''}
      ${field('Location',bed.position)}${field('Growing conditions',bed.conditions)}
      ${inventory}${field('Reported growing here',bed.planted)}${field('To identify',bed.uncertain)}
      ${field('Bought · waiting to plant',bed.bought)}${field('Ideas for later',bed.wishes)}
      ${field('Evidence & changes',bed.evidence)}
      ${notes.map(n=>field(esc(n.date)+' · Site note',n.note)).join('')}
      <p class="hint">${question}</p>
      <div class="controls"><button class="primary" data-observe="Site note" data-note-area="${esc(bed.name)}">Add site note</button>
      </div>
      <small>Notes stay in Journal on this device.</small>
      <div class="controls" ${starting && !inventory.trim() ? 'hidden' : ''}><button class="outline" data-area="${esc(bed.name)}">Analyze area</button>
      ${Object.keys(D.guide_orders.guides).length ?
        `<button class="text" data-buy-zone="${index+1}">Shopping · #${index+1}</button>` :
        '<button class="text" data-page="Shopping List">Plan a PDF guide</button>'}</div>
    </div></div></section>`;
}

export function firstMonth() {
  const { garden:g, monthly_plan:plan } = D;
  const month = S.month, year = S.year;
  const starting = g.atlas.provisional && g.sections.length===1 && !g.sections[0].pin;
  const orders = year === D.guide_orders.year ? guideRows() : [];
  const buy = orders.filter(r => !r.checked && r.month===month);
  const plant = orders.filter(r => r.checked && r.plantMonths.includes(month));
  const tasks = plan.tasks.filter(t => (!t.year || t.year === year) && t.months.includes(month));
  const flowers = view('all','planted').blooms[month-1];
  return `<section class="first-month">${monthBar()}<h2>${esc(g.name)}</h2>
    <p>${starting ? esc(g.region) : (g.region ? esc(g.region)+' · ' : '') + g.sections.length + (g.sections.length===1?' area':' areas') + ' in your atlas.'}</p>
    ${g.climate ? `<p>${esc(g.climate)}</p>` : ''}
    <button class="primary" data-page="Atlas">${icon('Map')} Open garden atlas</button>
    ${g.goals ? `<p>${esc(g.goals)}</p>` : ''}
    ${!D.plantings.length ? '<p class="hint">When you’re ready, tell Astra about one plant or share a photo.</p>' : ''}
    ${flowers.length ? `<h3>Possible blooms</h3>${flowers.map(p=>link(p)).join(' · ')}` : ''}
    ${tasks.map((t,i)=>actionCheck('task-'+year+'-'+month+'-'+(t.id||i),t.title,t.note)).join('')}
    ${plant.length ? '<h3>Plant &amp; sow</h3>'+plant.map(r=>actionCheck('sow-'+r.key,r.name,r.plant)).join('') : ''}
    <h3>Shopping</h3>
    ${buy.length ? `<button class="text" data-buy-period="${month}" ${buy.some(r=>onList(r.key))?'data-only-saved="yes"':''}>Review ${monthName(month)} orders →</button>` : '<button class="text" data-page="Shopping List">Open PDF guides →</button>'}
    <p><button class="text" data-page="Journal">Open Journal →</button></p></section>`;
}

export function firstAnalysis() {
  const v=view(S.area,'planted');
  const group = (heading,key,tone) => {
    const rows = v.plants.filter(p=>p.calendar?.[key]?.length && (key!=='harvest'||!v.harvestHolds.has(p.id)));
    return `<h2>${heading}</h2>${rows.length?calendarHead(S.month)+rows.map(p=>track(link(p),p.calendar[key],tone,S.month)).join(''):'<p>No confirmed windows yet.</p>'}`;
  };
  return `<h1>Analysis</h1><label>Area<select id="area">${areas(S.area)}</select></label>
    <p>${v.plants.length} confirmed plant profiles. Ask Astra to add local flowering and harvest dates for any gaps.</p>
    ${group('In bloom','flowering','#ad5277')}${group('Harvest','harvest','#507355')}
    <button class="outline" data-atlas-area="${esc(S.area)}">Check the atlas</button>`;
}

export function firstProfile(p) {
  return `<h2>${esc(p.name)}</h2><p>${esc(p.botanical_name)}</p>
    ${Object.entries(p.calendar || {}).filter(([,ms])=>ms.length).map(([k,ms])=>`<p>${esc(k)} · ${esc(range(ms))}</p>`).join('')}
    <p>${esc(p.design_interest)}</p><button class="text" data-observe="Site note" data-for-plant="${esc(p.id)}">Add site note</button>`;
}

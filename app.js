import { zoneFor, primaryArea } from './orders.js';
import { illustration } from './readingFigures.js';
import { bookNoteForm } from './reading.js';
import { gardenCare, careGuide } from './care.js';
import { atlas, selectPlace, selectArea, loadGuide, mountGuide } from './atlas.js';
import { referenceView, openAlbum } from './vision.js';
import { lightbox } from './survey.js';
import {
  isCareNote,
  comparePrice,
  files,
  months,
  comparison,
  located,
  notebook,
  currentArea,
} from './garden.js';
import { D, local, state as S, storageKey, icon, now, plant, view } from './ui.js';
import { analysis, previewPlan } from './analysis.js';
import { dashboard, calendar, shopping } from './planner.js';
import { library, inspiration, journal, profile, credit, noteForm, journalNoteForm } from './library.js';
import { loadEncyclopediaPhotos, loadIdeaImages, loadCultivarPhotos } from './photos.js';
const packed = document.getElementById('simmer-bundle');
const bundle = packed ? JSON.parse(packed.textContent) : null;
// In the portable edition, create each attachment URL once, on the first Journal visit.
const planUrls = new Map();
function planUrl(path) {
  const file = bundle?.plans?.[path];
  if (!file) return path;
  if (!planUrls.has(path)) {
    const bytes = Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0));
    planUrls.set(path, URL.createObjectURL(new Blob([bytes], { type: file.type })));
  }
  return planUrls.get(path);
}
const assets = (html) =>
  bundle
    ? html.replace(/(?:images|walks|yard)\/[\w-]+\.jpg/g, (path) => bundle.images[path] || path)
    : html;
const $ = (s) => document.querySelector(s),
  main = $('main'),
  dialog = $('dialog');
const routes = {
  Dashboard: ['House', 'This month', dashboard],
  Calendar: ['CalendarDays', 'Calendar', calendar],
  'Shopping List': ['ShoppingBasket', 'Shopping', shopping],
  Care: ['Sprout', 'Garden care', gardenCare],
  Atlas: ['Trees', 'Garden atlas', atlas],
  Analysis: ['ChartNoAxesColumn', 'Analysis', analysis],
  'Plant Encyclopedia': ['Leaf', 'Encyclopedia', library],
  Inspiration: ['Images', 'Inspiration', inspiration],
  Journal: ['BookOpen', 'Journal', () => journal(planUrl)],
};
let timer;
function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => ($('#toast').textContent = ''), 4000);
}
function save(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(local));
    if (message) toast(message);
  } catch {
    toast('Storage unavailable. Export your changes before leaving.');
  }
}
function render(top = false) {
  if ((S.page !== 'Journal' && isJournalLink()) ||
      (location.hash === '#buying' && (S.page !== 'Shopping List' || S.shop !== 'buying')) ||
      (location.hash === '#atlas' && S.page !== 'Atlas'))
    history.replaceState(history.state, '', location.href.split('#')[0]);
  const saved = document.activeElement;
  const pos = saved?.type === 'search' ? saved.selectionStart : null;
  const active = $('nav [aria-current]');
  if (!active || active.dataset.page !== S.page) {
    $('nav').innerHTML = Object.entries(routes)
      .map(
        ([key, [i, title]]) =>
          `<button data-page="${key}" ${S.page === key ? 'aria-current="page"' : ''}>${icon(i)}${title}</button>`,
      )
      .join('');

    $('nav [aria-current]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  document.title = routes[S.page][1] + ' · Simmer Gardens';
  main.innerHTML = assets(routes[S.page][2]());
  if (S.page === 'Atlas') mountGuide();
  if (!bundle) loadIdeaImages();
  if (top) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  } else if (saved?.id && document.getElementById(saved.id)) {
    const el = document.getElementById(saved.id);
    el.focus({ preventScroll: true });
    if (pos != null) el.setSelectionRange(pos, pos);
  }
}
function modal(html) {
  $('#modal').innerHTML = assets(html);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function go(page) {
  S.page = page;
  if (page === 'Inspiration') {
    S.ideasView = 'album';
    S.ideaMonth = 0;
    S.kind = 'all';
    S.ideaSearch = '';
  }
  if (page === 'Shopping List') {
    S.ideaMonth = now().month;
    S.kind = 'all';
    S.ideaSearch = '';
  }
  render(true);
}
function area(name, m, tab = 'overview') {
  S.area = name;
  S.page = 'Analysis';
  S.tab = tab;
  S.spot = '';
  if (tab !== 'plan') S.mode = 'planted';
  const counts = view(name, 'planted').blooms.map((a) => a.length);
  S.focus =
    m ||
    (['seasons', 'plan'].includes(tab)
      ? S.focus
      : Math.max(...counts)
        ? counts.indexOf(Math.max(...counts)) + 1
        : now().month);
  render(true);
}
function trial(id, remove) {
  const old = local.trials[id];
  if (remove) {
    delete local.trials[id];
  } else local.trials[id] = S.area;
  S.mode = 'planned';
  const msg = remove
    ? 'Removed from plan'
    : old && old !== S.area
      ? 'Moved from ' + old
      : 'Added to plan · ' + S.area;
  save(msg + ' · ' + plant(id).name);
  render();
}
async function importNotebook(input) {
  const file = input.files?.[0];
  if (!file) return;
  input.value = '';
  try {
    const restored = notebook(D, JSON.parse(await file.text()));
    if (
      !confirm(
        'Replace the saved journal, reading notes, checkmarks, growing methods and trials in this browser with the chosen file?',
      )
    )
      return;
    Object.assign(local, restored);
    save('Notebook restored');
    render();
  } catch {
    toast('Could not read this notebook. Select an exported Simmer JSON file.');
  }
}
function exportData() {
  const a = document.createElement('a');
  a.download = 'simmer-garden-notebook.json';
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(local, null, 2)], { type: 'application/json' }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.journalNote !== undefined) return modal(journalNoteForm(d.journalNote));
  if (d.removeNote !== undefined) {
    if (!confirm('Delete this journal note from this browser?')) return;
    local.journalNotes.splice(Number(d.removeNote), 1);
    save('Note deleted');
    return render();
  }
  if (d.printGuides !== undefined) {
    const article = b.closest('.nursery');
    try {
      await Promise.all([...article.querySelectorAll('img')].map((img) => img.decode()));
    } catch {
      return toast('Wait for the planting maps to load, then try printing again.');
    }
    article.classList.add('print-guides');
    window.addEventListener('afterprint', () => article.classList.remove('print-guides'), { once: true });
    window.print();
    return;
  }
  if (b.id === 'close') {
    dialog.close();
    return;
  }
  if (b.id === 'refresh-app') {
    location.reload();
    return;
  }
  if (b.id === 'import-album') return $('#album-file').click();
  if (b.id === 'close-album') {
    openAlbum(null);
    return render();
  }
  if (b.id === 'atlas-open') {
    const embedded = $('#atlas-data');
    if (!embedded) return $('#atlas-file').click();
    await loadGuide(new Blob([JSON.parse(embedded.textContent)]));
    return render();
  }
  if (b.id === 'atlas-close') {
    await loadGuide(null);
    return render();
  }
  if (d.atlasArea) {
    await loadGuide(null);
    selectArea(d.atlasArea);
    go('Atlas');
    const target = main.querySelector(d.atlasArea === 'all' ? '.atlas-directory' : '.atlas-detail');
    target?.scrollIntoView({ block: 'start' });
    return;
  }
  if (d.place !== undefined) {
    selectPlace(d.place);
    render();
    main.querySelector('[data-place][aria-pressed=true]').focus({ preventScroll: true });
    if (innerWidth <= 720) main.querySelector('.atlas-detail').scrollIntoView({ block: 'start' });
    return;
  }
  if (d.bookNote) return modal(bookNoteForm(d.bookNote));
  if (d.bookRemove) {
    if (!confirm('Delete this reading note?')) return;
    delete local.reading[d.bookRemove];
    dialog.close();
    save('Reading note deleted');
    return render();
  }
  if (d.readingMonth) {
    const paging = b.closest('.essay-pager');
    S.readingMonth = Number(d.readingMonth);
    render(!!paging);
    main
      .querySelector('[data-reading-month="' + d.readingMonth + '"]')
      .focus({ preventScroll: true });
    return;
  }
  if (d.review) {
    S.carePane = d.review;
    if (d.review === 'library') {
      S.readingMonth = Number(d.period || S.readingMonth);
    } else if (d.review !== 'prune') {
      S.reviewMonth = Number(d.period || 0);
      S.reviewArea = d.reviewArea || 'all';
    }
    if (S.page !== 'Care') return go('Care');
    render();
    main.querySelector('.tabs [data-review="' + d.review + '"]').focus({ preventScroll: true });
    return;
  }
  if (d.careGroup) {
    S.careGroup = d.careGroup;
    render();
    main.querySelector('[data-care-group="' + S.careGroup + '"]').focus({ preventScroll: true });
    return;
  }
  if (d.guide) return modal(careGuide(d.guide));
  if (d.careMonth !== undefined) {
    S.careMonth = Number(d.careMonth);
    render();
    const selector = S.careMonth ? '.trim-chart ' : '.trim-shortcuts ';
    main
      .querySelector(selector + '[data-care-month="' + S.careMonth + '"]')
      ?.focus({ preventScroll: true });
    return;
  }
  if (d.pruning || d.clearPruning !== undefined) {
    S.carePane = 'prune';
    S.careMonth = Number(d.period ?? now().month);
    S.careArea = d.pruning || 'all';
    S.careKind = 'all';
    S.careGroup = 'all';
    S.careSearch = '';
    if (dialog.open) dialog.close();
    return go('Care');
  }
  if (d.buyYear) {
    S.calendarYear = Number(d.buyYear);
    return render();
  }
  if (d.resetBuying !== undefined || d.buyZone || d.guidePlan || d.buyPeriod) {
    S.buySource = Object.hasOwn(D.guide_orders.guides, d.guidePlan) ? d.guidePlan : 'all';
    S.buyZone = d.buyZone || 'all';
    S.calendarArea = primaryArea(S.buyZone);
    S.buyStatus = d.buyPeriod ? 'needed' : 'all';
    S.calendarYear = d.buyPeriod ? S.year : D.guide_orders.year;
    S.calendarMonth = Number(d.buyPeriod || 0);
    if (d.resetBuying !== undefined) return render();
    S.shop = 'buying';
    return go('Shopping List');
  }
  if (d.page) {
    if (d.page === 'Analysis') {
      S.mode = 'planted';
      S.tab = 'overview';
    }
    return go(d.page);
  }
  if (d.vision) return area(d.vision, 0, 'vision');
  if (d.reference !== undefined) return modal(referenceView(Number(d.reference)));
  if (d.frame !== undefined) return modal(lightbox(Number(d.frame)));
  if (d.visit) {
    dialog.close();
    return area(d.visit);
  }
  if (d.walk) {
    S.area = d.walk;
    S.spot = '';
    S.tab = 'walk';
    S.mode = 'planted';
    return go('Analysis');
  }
  if (d.surveyMonth) {
    S.walkMonth = Number(d.surveyMonth);
    render();
    main.querySelector('[data-survey-month="' + S.walkMonth + '"]').focus({ preventScroll: true });
    return;
  }
  if (d.compareArea) return area(d.compareArea, S.focus, S.tab);
  if (d.metric || d.column || d.monthStep) {
    if (d.metric) S.metric = d.metric;
    if (d.column || d.period) S.focus = Number(d.column || d.period);
    if (d.monthStep) S.focus = ((S.focus + Number(d.monthStep) + 11) % 12) + 1;
    const target = d.column
      ? '[data-column="' + S.focus + '"]'
      : d.monthStep
        ? '[data-month-step="' + d.monthStep + '"]'
        : '[data-metric="' + S.metric + '"]' + (d.period ? '[data-period="' + S.focus + '"]' : '');
    render();
    main.querySelector(target)?.focus({ preventScroll: true });
    return;
  }
  if (d.area) return area(d.area, Number(d.cell));
  if (d.move) {
    const list = ['all', ...Object.keys(D.design.areas)];
    return area(
      list[(list.indexOf(S.area) + Number(d.move) + list.length) % list.length],
      0,
      S.tab,
    );
  }
  if (d.plant) {
    modal(profile(d.plant));
    if (!bundle) {
      loadEncyclopediaPhotos();
      loadCultivarPhotos();
    }
    return;
  }
  if (d.credit)
    return modal(
      '<h2>Reference photo</h2><img class="detail" src="images/' +
        d.credit +
        '.jpg" alt="">' +
        credit(d.credit) +
        '<p>Illustrative example from Wikimedia Commons. Your survey photos stay separate.</p>',
    );
  if (d.preview !== undefined) return modal(previewPlan());
  if (d.combo !== undefined) {
    const { ids, changes } = comparison(D, S.area, local.trials);
    for (const id of ids)
      if (!located(D.bulb_inventory.find((e) => e.plant_id === id) || {}))
        local.trials[id] = S.area;
    S.mode = 'planned';
    S.tab = 'plan';
    const best = changes.sort((a, b) => b.after - b.before - (a.after - a.before))[0];
    S.focus = months.indexOf(best.m) + 1;
    dialog.close();
    save('Full plan updated. Remove individual trials below.');
    render(true);
    return;
  }
  if (d.observe) return modal(noteForm(d.observe, d.forPlant, d.noteArea));
  if (d.copy) {
    const s = d.copy,
      prompt =
        'Help me inventory the ' +
        s +
        ' at Simmer Gardens. Review ' +
        view(s, 'planted')
          .plants.map((p) => p.name)
          .join(', ') +
        '. Ask about dimensions, sun, soil, quantities, heights, colours and desired changes, then propose updates to the inventory.';
    try {
      await navigator.clipboard.writeText(prompt);
      toast('Copied interview prompt');
    } catch {
      window.prompt('Copy this prompt', prompt);
    }
    return;
  }
  if (d.trees) {
    S.trees = Number(d.trees);
    render();
    document.querySelector('[data-trees][aria-pressed=true]').focus({ preventScroll: true });
    return;
  }
  if (d.trial) return trial(d.trial, local.trials[d.trial] === S.area);
  if (d.export !== undefined) return exportData();
  if (d.import !== undefined) return $('#notebook').click();
  if (d.delete !== undefined) {
    if (!confirm('Delete this local observation?')) return;
    local.notes.splice(Number(d.delete), 1);
    save();
    return render();
  }
  if (d.offset) {
    const date = new Date(S.year, S.month - 1 + Number(d.offset), 1);
    S.month = date.getMonth() + 1;
    S.year = date.getFullYear();
    return render();
  }
  if (d.today !== undefined) {
    S.month = now().month;
    S.year = now().year;
    return render();
  }
  if (d.focus) {
    const old = S.tab;
    S.focus = Number(d.focus);
    S.tab = old === 'plan' ? 'plan' : 'overview';
    render(old !== S.tab);
    document.querySelector('[data-focus="' + S.focus + '"]')?.focus({ preventScroll: true });
    return;
  }
  for (const k of ['mode', 'tab', 'calendar', 'shop', 'ideasView', 'calendarMode'])
    if (d[k]) {
      S[k] = d[k];
      if (k === 'tab') S.mode = d[k] === 'plan' ? 'planned' : 'planted';
      render(k === 'tab');
      const btn = document.querySelector(
        'button[data-' + k.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase()) + '][aria-pressed=true]',
      );
      btn?.focus({ preventScroll: true });
      if (btn) btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return;
    }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  if (e.target.id === 'journal-note') {
    data.note = data.note.trim();
    if (!data.note) return toast('Write a note before saving.');
    const { index } = e.target.dataset;
    if (index === '') local.journalNotes.unshift(data);
    else local.journalNotes[Number(index)] = data;
    dialog.close();
    save('Note saved in Journal');
    return render();
  }
  if (e.target.id === 'book-note') {
    const { area, note, target, key } = data;
    if (!note.trim()) return toast('Write a note before saving.');
    local.reading[key] = { area, note: note.trim(), target };
    dialog.close();
    save('Reading note saved to Journal');
    return render();
  }
  if (e.target.id === 'prices') {
    const result = comparePrice(+data.count, +data.usual, +data.offer);
    e.target.querySelector('output').textContent = result
      ? '$' +
        result.price.toFixed(3) +
        ' each · ' +
        Math.abs(result.discount).toFixed(1) +
        '% ' +
        (result.discount < 0 ? 'more' : 'saved') +
        ' · ' +
        (result.meetsTarget ? 'Above your 30% target' : 'Does not exceed 30%')
      : 'Check the numbers entered.';
  }
  if (e.target.id === 'placement') trial(data.id, false);
  if (e.target.id === 'note') {
    if (!data.note.trim()) return toast('Add a note before saving.');
    if (data.kind === 'Flowering') {
      if (data.flowerColor) data.colors = [data.flowerColor];
      if (data.peak && data.plant) data.peak = true;
      else delete data.peak;
      if (S.page === 'Analysis' && (S.area === 'all' || S.area === data.area))
        S.focus = Number(data.date.slice(5, 7));
    } else delete data.peak;
    if (data.kind !== 'Fragrance' || !data.strength) delete data.strength;
    if (data.kind === 'Harvest' && data.ounces) data.ounces = Number(data.ounces);
    else delete data.ounces;
    if (S.page === 'Analysis' && S.tab === 'seasons' && (S.area === 'all' || data.area === S.area))
      S.focus = Number(data.date.slice(5, 7));
    if (!isCareNote(data.kind) || !data.specimen?.trim()) delete data.specimen;
    else data.specimen = data.specimen.trim();
    delete data.flowerColor;
    local.notes.unshift(data);
    save('Observation saved in Journal');
    dialog.close();
    render();
  }
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.figure) {
    const plot = e.target.closest('figure').querySelector('.illustration');
    plot.innerHTML = illustration(e.target.dataset.figure, e.target.valueAsNumber);
    return;
  }
  if (e.target.id === 'seasonSlide') {
    e.target.parentElement.style.setProperty('--split', Number(e.target.value) + '%');
    return;
  }
  if (e.target.type === 'search') {
    S[e.target.id] = e.target.value;
    render();
  }
});
document.addEventListener('change', async (e) => {
  const { id, value, dataset, checked } = e.target;
  if (e.target.name === 'kind' && e.target.form?.id === 'note') {
    $('#scent-fields').hidden = value !== 'Fragrance';
    $('#weight-fields').hidden = value !== 'Harvest';
    e.target.form.elements.ounces.disabled = value !== 'Harvest';
    $('#flower-fields').hidden = value !== 'Flowering';
    $('#care-fields').hidden = !isCareNote(value);
    return;
  }
  if (id === 'album-file') {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 50_000_000) throw Error('Album too large');
      openAlbum(JSON.parse(await file.text()));
      render();
    } catch {
      e.target.value = '';
      toast('Choose the Simmer-Inspiration.json file.');
    }
    return;
  }
  if (id === 'notebook') return importNotebook(e.target);
  if (dataset.check) {
    local.checks[dataset.check] = checked;
    save();
    if (dataset.check.startsWith('care-')) render();
    if (/^(guide|buy)-/.test(dataset.check) && S.buyStatus !== 'all') render();
    return;
  }
  if (dataset.method) {
    const k = dataset.method;
    local.methods[k] = [...document.querySelectorAll('[data-method="' + k + '"]:checked')].map(
      (el) => el.value,
    );
    save('This month updated');
    return;
  }
  if (id === 'atlasArea') {
    selectArea(value);
    render();
    return;
  }
  if (id === 'area') return area(value, 0, S.tab === 'areaMap' ? 'overview' : S.tab);
  if (
    ![
      'focus',
      'calendarArea',
      'buySource',
      'buyZone',
      'calendarYear',
      'calendarMonth',
      'buyStatus',
      'careArea',
      'careKind',
      'nurseryArea',
      'reviewMonth',
      'reviewArea',
      'albumChapter',
      'flowerFilter',
      'year',
      'scope',
      'spot',
      'walkYear',
      'ideaMonth',
      'kind',
    ].includes(id)
  )
    return;
  if (id === 'buyZone') S.calendarArea = primaryArea(value);
  if (id === 'calendarArea') S.buyZone = value === 'all' ? 'all' : zoneFor(value);
  if (id === 'buySource' && !['all', 'calendar'].includes(value)) S.calendarYear = D.guide_orders.year;
  S[id] = typeof S[id] === 'number' ? Number(value) : value;
  render();
});
function isJournalLink() {
  return location.hash === '#journal' || location.hash.startsWith('#journal/');
}
function openAppLink() {
  if (!D.garden) return;
  if (location.hash === '#buying') {
    S.shop = 'buying';
    return go('Shopping List');
  }
  if (location.hash === '#atlas') return go('Atlas');
  if (!isJournalLink()) return;
  if (S.page !== 'Journal') go('Journal');
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
window.addEventListener('hashchange', openAppLink);
let refreshing = false,
  fingerprint = '',
  registration;
async function load() {
  if (refreshing) return;
  refreshing = true;
  try {
    const entries = await Promise.all(
      files.map(async (f) => {
        if (bundle) return [f, structuredClone(bundle.data[f])];
        const r = await fetch('data/' + f + '.json', { cache: 'no-store' });
        if (!r.ok) throw Error(f);
        return [f, await r.json()];
      }),
    );
    const fresh = JSON.stringify(entries);
    if (fingerprint !== fresh) {
      Object.assign(D, Object.fromEntries(entries));
      D.encyclopedia.push(...D.design.candidates);
      if (!fingerprint) {
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey));
          if (saved) Object.assign(local, notebook(D, saved));
        } catch {
          toast('Local notes unavailable');
        }
      }
      if (!fingerprint && (isJournalLink() || ['#atlas', '#buying'].includes(location.hash))) openAppLink();
      else render();
      fingerprint = fresh;
    }
    $('#freshness').textContent = bundle
      ? 'Personal copy'
      : navigator.onLine
        ? 'Loaded ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        : 'Offline copy';
  } catch (err) {
    console.error(err);
    if (!fingerprint)
      main.textContent = 'Unable to load garden. Check your connection and refresh. ' + err.message;
    $('#freshness').textContent = 'Update unavailable';
  } finally {
    refreshing = false;
  }
}
$('footer').innerHTML =
  `<div>${icon('MapPin', 16)} Seattle, WA</div><small>Zone 8b · estimated</small><small id="freshness">Loading…</small><button id="refresh-app" aria-label="Refresh garden" title="Refresh garden">${icon('RefreshCw', 16)}</button>`;
load();
if (!bundle && 'serviceWorker' in navigator) {
  const controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) location.reload();
  });
  navigator.serviceWorker
    .register('./sw.js', { updateViaCache: 'none' })
    .then((r) => (registration = r))
    .catch(() => toast('Offline installation unavailable'));
}
window.addEventListener('online', load);
window.addEventListener('offline', () => ($('#freshness').textContent = 'Offline copy'));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !bundle) {
    load();
    registration?.update().catch(() => {});
  }
});

window.addEventListener('message', (e) => {
  const frame = $('#atlas-frame');
  if (
    frame &&
    e.source === frame.contentWindow &&
    D.garden.sections.some((s) => s.name === currentArea(e.data?.simmerArea))
  )
    area(currentArea(e.data.simmerArea));
});
main.addEventListener('change', async (e) => {
  if (e.target.id !== 'atlas-file' || !e.target.files.length) return;
  try {
    await loadGuide(e.target.files[0]);
    if (S.page === 'Atlas') render();
  } catch {
    toast('Choose the original Simmer-Garden-Atlas.html file.');
    e.target.value = '';
  }
});

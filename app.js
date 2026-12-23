import { installHelp, firstMonth, firstAnalysis, firstProfile } from './starter.js';
import { guidePrompt } from './buying.js';
import { gapIdeas } from './analytics.js';
import { reader } from './guidebook.js';
import { zoneFor, primaryArea, setPriority, calendarYear, guideRows, addButton } from './orders.js';
import { illustration } from './readingFigures.js';
import { bookNoteForm, gardenLibrary } from './reading.js';
import { gardenCare, careGuide, stepCareMonth } from './care.js';
import { atlas, configureAtlas, selectPlace, selectArea, loadGuide, mountGuide } from './atlas.js';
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
  shoppingLists,
  currentArea,
} from './garden.js';
import { D, local, state as S, storageKey, esc, icon, now, plant, view } from './ui.js';
import { analysis, previewPlan } from './analysis.js';
import { dashboard, calendar, shopping, jobInfo } from './planner.js';
import { library, inspiration, journal, profile, credit, noteForm, journalNoteForm } from './library.js';
import { loadEncyclopediaPhotos, loadIdeaImages, loadCultivarPhotos } from './photos.js';
const packed = document.getElementById('simmer-bundle');
const bundle = packed ? JSON.parse(packed.textContent) : null;
// In the portable edition, create each attachment URL once, when the first guide opens.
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
  dialog = $('#detail-dialog'),
  menu = $('#garden-menu');
const routes = {
  Guide: ['BookOpen', 'Guide', () => reader(planUrl), 'guide'],
  Dashboard: ['House', 'This month', dashboard, 'month', 'Pick the next garden job'],
  Analysis: [
    'ChartNoAxesColumn',
    'Analysis',
    analysis,
    'analysis',
    'See what’s in season and where to look',
  ],
  Calendar: ['CalendarDays', 'Calendar', () => calendar(planUrl), 'calendar', 'Plan the year by month or area'],
  'Shopping List': [
    'ShoppingBasket',
    'Shopping',
    () => shopping(planUrl),
    'buying',
    'Buy from your lists and PDF guides',
  ],
  Care: ['Sprout', 'Garden care', gardenCare, 'care', 'Pruning, fertilizer, mulch and seasonal advice'],
  Reading: ['BookOpenText', 'Reading', gardenLibrary, 'reading', 'Monthly garden essays and books'],
  Atlas: ['Map', 'Garden atlas', atlas, 'atlas', 'Find a bed and see what grows there'],
  'Plant Encyclopedia': ['Leaf', 'Encyclopedia', library, 'plants', 'Look up a plant'],
  Inspiration: [
    'Images',
    'Inspiration',
    inspiration,
    'inspiration',
    'Explore ideas for the garden',
  ],
  Journal: [
    'BookOpen',
    'Journal',
    () => journal(planUrl),
    'journal',
    'Read notes, observations and PDFs',
  ],
};
const navigationButton = (key, hint = false) => {
  const [symbol, title, , , description] = routes[key];
  return `<button data-page="${key}">${icon(symbol, 19)}<span>${title}${hint ? '<small>' + description + '</small>' : ''}</span></button>`;
};
function configureGarden() {
  const g = D.garden;
  configureAtlas(g);
  if (!g.starter) return;
  routes.Dashboard[2] = firstMonth;
  routes.Analysis[2] = firstAnalysis;
  for (const key of ['Inspiration', 'Care', 'Reading', 'Plant Encyclopedia']) delete routes[key];
  const date = now();
  Object.assign(S, { year: date.year, month: date.month, focus: date.month });
  const title = document.createElement('span');
  title.textContent = g.name;
  title.className = 'garden-name';
  $('.brand').lastChild.replaceWith(title);
  $('.brand').setAttribute('aria-label', g.name+', back to this month');
  $('footer').innerHTML = `<div>${esc(g.region || g.name)}</div><small id="freshness">Loading…</small>${installHelp}`;
  navigation();
}
function navigation() {
  $('#shortcuts').innerHTML = ['Dashboard', 'Analysis', 'Calendar', 'Shopping List']
    .map((page) => navigationButton(page))
    .join('');
  $('nav').innerHTML = [
    ['In the garden', ['Dashboard', 'Analysis', 'Care']],
    ['Plan ahead', ['Calendar', 'Shopping List', 'Atlas']],
    ['Explore & record', ['Plant Encyclopedia', 'Inspiration', 'Reading', 'Journal']],
  ]
    .map(
      ([label, pages]) =>
        `<div class="menu-label">${label}</div>${pages.filter(p=>routes[p]).map((p) => navigationButton(p, true)).join('')}`,
    )
    .join('');
}
navigation();
menu.addEventListener('close', () => $('#open-menu').setAttribute('aria-expanded', 'false'));
menu.addEventListener('click', (e) => {
  if (e.target === menu && e.clientX >= menu.getBoundingClientRect().right) menu.close();
});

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
// A priority change can move an order between groups or remove it entirely.
function detailState() {
  return new Map([...main.querySelectorAll('details[data-keep]')].map(el => [el.dataset.keep, el.open]));
}
function restoreDetails(open) {
  for (const el of main.querySelectorAll('details[data-keep]')) {
    if (open.has(el.dataset.keep)) el.open = open.get(el.dataset.keep);
  }
}
function render(top = false) {
  const saved = document.activeElement;
  const pos = saved?.type === 'search' ? saved.selectionStart : null;
  const open = detailState();
  for (const button of document.querySelectorAll('nav [data-page], #shortcuts [data-page]')) {
    if (button.dataset.page === S.page) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  renderReturn();
  document.title = routes[S.page][1] + ' · ' + (D.garden.starter ? D.garden.name : 'Simmer Gardens');
  main.innerHTML = assets(routes[S.page][2]());
  if (!top) restoreDetails(open);
  if (S.page === 'Atlas') mountGuide();
  if (!bundle) loadIdeaImages();
  if (top) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  } else if (saved?.id && document.getElementById(saved.id)) {
    const el = document.getElementById(saved.id);
    el.focus({ preventScroll: true });
    if (pos != null) el.setSelectionRange(pos, pos);
  } else if (saved?.dataset.check) {
    main.querySelector('[data-check="' + CSS.escape(saved.dataset.check) + '"]')?.focus({ preventScroll: true });
  }
}
// Keep navigation in this tab. History stores only a key, never notebook contents.
// Snapshot before handlers change a destination's filters or the selected month.
const visits = new Map();
const session = Date.now();
let serial = 0, visit;
history.scrollRestoration = 'manual';
function remember(trigger) {
  if (!visit) return;
  const ideas = dialog.open && panel.querySelector('.gap-ideas');
  visit.ideas = ideas ? { ...ideas.dataset, scroll: dialog.scrollTop } : null;
  visit.state = { ...S };
  visit.scroll = window.scrollY;
  const paper = main.querySelector('.page-scroller');
  if (paper) visit.pan = [paper.scrollLeft, paper.scrollTop];
  visit.atlas = $('#atlasArea')?.value;
  visit.named = detailState();
  visit.open = [...main.querySelectorAll('details')].map(el => el.open);
  const origin = trigger?.closest('button, a, select');
  visit.trigger = origin && main.contains(origin)
    ? [...main.querySelectorAll('button, a, select')].indexOf(origin) : -1;
}
function enter(hash, replace = false) {
  const id = ++serial;
  visit = { parent: replace ? null : visit?.id, id };
  visits.set(id, visit);
  history[replace ? 'replaceState' : 'pushState']({ session, id }, '', hash || location.href);
}
function renderReturn() {
  const secondary = !['Dashboard', 'Analysis'].includes(S.page);
  const previous = visits.get(visit?.parent)?.state;
  const back = $('#page-back');
  document.documentElement.classList.toggle('secondary-page', secondary);
  $('#shortcuts').hidden = secondary;
  back.hidden = S.page === 'Dashboard' || (!secondary && !previous);
  const label = previous ? routes[previous.page][1] : 'This month';
  const title = previous?.page === S.page || !secondary ? 'Back' : 'Back to ' + label;
  back.innerHTML = icon('ArrowLeft', 18) + '<span>' +
    (title === 'Back' ? title : '<span class="back-to">Back to </span>' + label) + '</span>';
  back.setAttribute('aria-label', title);
  if (S.page === 'Guide') {
    back.innerHTML = icon('X', 18) + '<span>Close guide</span>';
    back.setAttribute('aria-label', 'Close guide');
  }
  document.documentElement.classList.toggle('reading-guide', S.page === 'Guide');
}
function restore(entry) {
  visit = entry;
  Object.assign(S, visit.state);
  if (visit.atlas) selectArea(visit.atlas);
  render(true);
  main.querySelectorAll('details').forEach((el, i) => {
    if (!el.dataset.keep) el.open = !!visit.open[i];
  });
  restoreDetails(visit.named);
  const trigger = main.querySelectorAll('button, a, select')[visit.trigger];
  trigger?.focus({ preventScroll: true });
  if (visit.pan) main.querySelector('.page-scroller')?.scrollTo(...visit.pan);
  window.scrollTo(0, visit.scroll);
  if (visit.ideas) {
    const { measure, when, site, scroll } = visit.ideas;
    modal(gapIdeas(measure, Number(when), site));
    dialog.scrollTop = scroll;
  }
}

// Keep an open plant profile beneath a guide or observation form.
const panels = [];
const panel = $('#modal');
const panelBack = $('#detail-back');
function updatePanel() {
  panelBack.hidden = !panels.length;
  panelBack.innerHTML = icon('ArrowLeft', 16) + ' Back';
  if (panels.length) panelBack.focus({ preventScroll: true });
}
dialog.addEventListener('close', () => { if (!dialog.open) panels.length = 0; });
function modal(html) {
  if (dialog.open) {
    panels.push({ nodes: [...panel.childNodes], y: dialog.scrollTop, focus: document.activeElement });
  } else panels.length = 0;
  panel.innerHTML = assets(html);
  updatePanel();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function previousPanel() {
  const previous = panels.pop();
  if (!previous) return dialog.close();
  panel.replaceChildren(...previous.nodes);
  updatePanel();
  previous.focus?.focus({ preventScroll: true });
  dialog.scrollTop = previous.y;
}
function resetCare() {
  const { month, year } = now();
  Object.assign(S, { carePane: 'all', reviewMonth: month, reviewYear: year, reviewArea: 'all', careSearch: '', careSearchOpen: false });
}
function go(page, fromLink = false) {
  if (menu.open) menu.close();
  if (dialog.open) dialog.close();
  if (!fromLink) enter('#' + routes[page][3]);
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
function area(name, m, tab = 'snapshot') {
  S.area = name;
  S.tab = tab;
  S.spot = '';
  if (tab !== 'plan') S.mode = 'planted';
  S.focus = S.month = m || S.month;
  go('Analysis');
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
        'Replace the saved journal, reading notes, shopping lists, checkmarks, growing methods and trials in this browser with the chosen file?',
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
function exportData(entry) {
  const a = document.createElement('a');
  a.download = entry ? 'garden-note-' + entry.date + '.json' : 'simmer-garden-notebook.json';
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(entry || local, null, 2)], { type: 'application/json' }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const sheetHash = (id,n) => '#journal/' + id + '/page/' + n;
function turnPage(n) {
  if (!D.guide_pages[S.bookId]?.[n - 1]) return;
  S.bookPage = n;
  history.replaceState(history.state, '', sheetHash(S.bookId, n));
  render(true);
  $('#bookPage').focus({ preventScroll: true });
}
function setOrderPeriod(year, month) {
  S.calendarYear = year;
  S.calendarMonth = month;
  if (year !== D.guide_orders.year && S.buySource !== 'calendar') S.buySource = 'all';
  render();
}
function leaveGuide() {
  if (visits.has(visit.parent)) return history.back();
  enter('#journal/' + S.bookId, true);
  openAppLink();
}
document.addEventListener('keydown', (event) => {
  if (S.page !== 'Guide' || menu.open || dialog.open) return;
  if (event.key === 'Escape') leaveGuide();
  if (event.target.closest('select, .page-scroller')) return;
  if (event.key === 'ArrowRight') turnPage(S.bookPage + 1);
  if (event.key === 'ArrowLeft') turnPage(S.bookPage - 1);
});
document.addEventListener('click', async (e) => {
  const book = e.target.closest('[data-book]');
  if (book && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
    const { book: id, sheet } = book.dataset;
    if (!Object.hasOwn(D.guide_pages, id)) return;
    e.preventDefault();
    remember(book);
    enter(sheetHash(id, Number(sheet || 1)));
    return openAppLink();
  }
  const anchor = e.target.closest('a[href^="#journal"]');
  if (anchor && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    remember(anchor);
    enter(anchor.hash);
    return openAppLink();
  }
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (b.id === 'detail-back') return previousPanel();
  if (S.page === 'Guide' && (b.id === 'page-back' || d.exitGuide !== undefined)) return leaveGuide();
  if (b.id === 'page-back') {
    if (visits.has(visit.parent)) return history.back();
    return $('.brand').click();
  }
  if (!dialog.open || b.closest('.gap-ideas')) remember(b);
  if (b.id === 'open-menu') {
    b.setAttribute('aria-expanded', 'true');
    menu.showModal();
    menu.scrollTop = 0;
    return;
  }
  if (b.id === 'close-menu') return menu.close();
  if (!D.garden) return;
  if (d.turn) return turnPage(Number(d.turn));
  if (d.zoom !== undefined) {
    S.bookZoom = S.bookZoom % 3 + 1;
    main.querySelector('.paper').style.width = S.bookZoom * 100 + '%';
    main.querySelector('.page-scroller').setAttribute('aria-label', 'Scrollable page · ' + S.bookZoom + '×');
    b.textContent = S.bookZoom === 3 ? 'Fit' : S.bookZoom + 1 + '×';
    b.setAttribute('aria-label', 'Zoom page, currently ' + S.bookZoom + ' times');
    return;
  }
  if (d.myList !== undefined) {
    Object.assign(S, { shop: 'buying', buyPane: 'lists', buySource: 'all', buyStatus: 'all', calendarArea: 'all',
      buyZone: 'all', calendarMonth: 0, calendarYear: D.guide_orders.year });
    return go('Shopping List');
  }
  if (d.buyPane || d.listMonths !== undefined) {
    const pane = d.buyPane || 'month';
    if (pane === S.buyPane) return;
    if (pane === 'month') {
      if (!S.calendarMonth && S.buySource === 'all' && S.buyZone === 'all')
        S.calendarMonth = S.year === calendarYear() ? S.month : 1;
      if (d.listMonths) Object.assign(S, {
        calendarMonth: Number(d.listMonths), buyTiming: d.phase,
        buyStatus: 'saved', buySource: 'all', buyZone: 'all', calendarArea: 'all',
      });
    }
    S.buyPane = pane;
    return go(S.page);
  }
  if (d.buyTiming) {
    S.buyTiming = d.buyTiming;
    render();
    main.querySelector('[data-buy-timing][aria-pressed=true]').focus({ preventScroll: true });
    return;
  }
  if (d.periodStep) {
    const step = Number(d.periodStep);
    const next = S.calendarMonth ? S.calendarMonth + step : step > 0 ? 1 : 12;
    setOrderPeriod(calendarYear() + (next === 13 ? 1 : next === 0 ? -1 : 0), next === 13 ? 1 : next || 12);
    main.querySelector('[data-period-step="' + step + '"]').focus({ preventScroll: true });
    return;
  }
  if (d.checkSite) {
    S.year = Number(d.forYear);
    S.metric = d.measure;
    area(d.checkSite, Number(d.when));
    if (D.garden.starter) return;
    const detail = main.querySelector('[data-dimension="' + S.metric + '"]');
    detail.open = true;
    detail.scrollIntoView({ block: 'start' });
    return;
  }
  if (d.resetLibrary !== undefined) {
    Object.assign(S, { search: '', trait: 'all', facet: 'all', scope: 'all' });
    render();
    return $('#search').focus({ preventScroll: true });
  }
  if (d.ideasFor) return modal(gapIdeas(d.ideasFor, S.focus));
  if (d.gap) {
    panel.innerHTML = gapIdeas(d.gap, Number(d.when), d.site);
    panel.querySelector('[data-gap][aria-pressed=true]')?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
    return;
  }
  if (d.testHere) {
    local.trials[d.testHere] = d.site;
    save('Trial in plan · ' + plant(d.testHere).name);
    S.metric = d.measure;
    S.mode = 'planned';
    return area(d.site, Number(d.when), 'plan');
  }
  if (d.job) return modal(jobInfo(d.job));
  if (d.complete) {
    local.checks[d.complete] = true;
    if (dialog.open) dialog.close();
    save('Done · Uncheck in the monthly checklist to undo');
    return render();
  }
  if (d.plantSchedule !== undefined) {
    Object.assign(S, { buySource: 'all', buyZone: 'all', calendarArea: 'all', buyStatus: 'all',
      calendarYear: S.year, calendarMonth: S.month, shop: 'buying', buyPane: 'month', buyTiming: 'plant' });
    return go('Shopping List');
  }
  if (d.home !== undefined) {
    S.focus = S.month = now().month;
    S.year = now().year;
    return go('Dashboard', S.page === 'Dashboard');
  }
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
    await registration?.update().catch(() => {});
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
  if (d.returnMap !== undefined) {
    main.querySelector('[data-place][aria-pressed=true]')?.focus({ preventScroll: true });
    return main.querySelector('.atlas-plan').scrollIntoView({ block: 'start' });
  }
  if (d.atlasArea) {
    await loadGuide(null);
    selectArea(d.atlasArea);
    if (S.page === 'Atlas') {
      render();
      return $('#atlasArea').focus({ preventScroll: true });
    }
    go('Atlas');
    if (d.atlasArea !== 'all' && innerWidth <= 720)
      main.querySelector('.atlas-detail').scrollIntoView({ block: 'start' });
    return;
  }
  if (d.place !== undefined) {
    selectPlace(d.place);
    render();
    if (innerWidth <= 720) {
      $('#atlasArea').focus({ preventScroll: true });
      main.querySelector('.atlas-detail').scrollIntoView({ block: 'start' });
    } else main.querySelector('[data-place][aria-pressed=true]').focus({ preventScroll: true });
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
  if (d.readEssay) {
    S.readingMonth = Number(d.readEssay);
    return go('Reading');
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
  if (b.id === 'care-find') {
    S.careSearchOpen = b.getAttribute('aria-expanded') !== 'true';
    if (!S.careSearchOpen) S.careSearch = '';
    render();
    $(S.careSearchOpen ? '#careSearch' : '#care-find').focus({ preventScroll: true });
    return;
  }
  if (d.careView) {
    if (d.careView === S.carePane) return;
    S.carePane = d.careView;
    render();
    main.querySelector(`[data-care-view="${S.carePane}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (d.review) {
    if (S.page !== 'Care') S.reviewYear = Number($('#calendarYear')?.value || S.year);
    S.carePane = d.review;
    S.reviewMonth = Number(d.period ?? S.month);
    S.reviewArea = d.reviewArea || 'all';
    S.careSearch = '';
    S.careSearchOpen = false;
    return go('Care');
  }
  if (d.nextCare || d.clearArea !== undefined || d.clearCare !== undefined) {
    if (d.nextCare) {
      S.reviewMonth = Number(d.nextCare);
      S.reviewYear = Number(d.year);
    } else if (d.clearCare === 'year') S.reviewMonth = 0;
    else {
      S.reviewArea = 'all';
      if (d.clearCare !== undefined) S.careSearch = '';
    }
    render();
    $('.care-section:not([open]) > summary, .care-name, .care-empty button')?.focus({ preventScroll: true });
    return;
  }
  if (d.guide) {
    if (panels.at(-1)?.nodes.some(n => n.dataset?.careId === d.guide))
      return previousPanel();
    return modal(careGuide(d.guide));
  }
  if (d.careMonth !== undefined) {
    S.reviewMonth = Number(d.careMonth);
    render();
    main.querySelector(`[data-care-month="${S.reviewMonth}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (d.pruning) {
    Object.assign(S, { carePane: 'prune', reviewYear: Number($('#calendarYear')?.value || S.year), reviewMonth: Number(d.period ?? now().month),
      reviewArea: d.pruning, careSearch: '', careSearchOpen: false });
    return go('Care');
  }
  if (d.buyYear) {
    return setOrderPeriod(Number(d.buyYear), S.calendarMonth);
  }
  if (d.resetBuying !== undefined || d.buyZone || d.guidePlan || d.buyPeriod) {
    S.buySource = Object.hasOwn(D.guide_orders.guides, d.guidePlan) ? d.guidePlan : 'all';
    S.buyZone = d.buyZone || 'all';
    S.calendarArea = primaryArea(S.buyZone);
    S.buyStatus = d.onlySaved ? 'saved' : d.buyPeriod ? 'needed' : 'all';
    if (d.resetBuying !== undefined) {
      render();
      const filters = main.querySelector('.buy-filters');
      filters.open = false;
      filters.querySelector('summary').focus({preventScroll:true});
      return;
    }
    S.buyPane = 'month';
    S.buyTiming = 'buy';
    S.calendarYear = d.buyPeriod ? S.year : D.guide_orders.year;
    S.calendarMonth = Number(d.buyPeriod || 0);
    S.shop = 'buying';
    return go('Shopping List');
  }
  if (d.page) {
    if (d.page === S.page) {
      menu.close();
      window.scrollTo(0, 0);
      return;
    }
    if (d.page === 'Analysis') return area(S.area);
    if (d.page === 'Care') resetCare();
    if (d.page === 'Reading') S.readingMonth = S.month;
    if (d.page === 'Shopping List') Object.assign(S, {
      shop: 'buying', buyPane: 'guides', buyTiming: 'buy', buySource: 'all', buyZone: 'all',
      buyStatus: 'all', calendarArea: 'all', calendarYear: D.guide_orders.year, calendarMonth: 0,
    });
    return go(d.page);
  }
  if (d.snapshot) {
    S.metric = d.snapshot;
    area(d.site || 'all', S.month, d.lens || 'snapshot');
    if (!d.lens) {
      const detail = main.querySelector('[data-dimension="' + d.snapshot + '"]');
      detail.open = true;
      detail.querySelector('summary').focus({ preventScroll: true });
      detail.scrollIntoView({ block: 'nearest' });
    }
    return;
  }
  if (d.vision) return area(d.vision, 0, 'vision');
  if (d.reference !== undefined && dialog.open) {
    panel.innerHTML = assets(referenceView(Number(d.reference)));
    return;
  }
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
  if (d.monthPick) {
    S.metric = b.closest('[data-dimension]').dataset.dimension;
    S.focus = S.month = Number(d.monthPick);
    return render();
  }
  if (d.metric || d.column) {
    if (d.metric) S.metric = d.metric;
    if (d.column || d.period) S.focus = Number(d.column || d.period);
    S.month = S.focus;
    const target = d.column
      ? '[data-column="' + S.focus + '"]'
      : '[data-metric="' + S.metric + '"]' + (d.period ? '[data-period="' + S.focus + '"]' : '');
    render();
    main.querySelector(target)?.focus({ preventScroll: true });
    const nav = main.querySelector('.year-selection');
    if (nav && nav.getBoundingClientRect().top > innerHeight - 185)
      nav.scrollIntoView({ block: 'start' });
    return;
  }
  if (d.area) return area(d.area, Number(d.cell));
  if (d.plant) {
    if (panels.at(-1)?.nodes.some(n => n.dataset?.profile === d.plant))
      return previousPanel();
    modal(D.garden.starter ? firstProfile(plant(d.plant)) : profile(d.plant));
    panel.firstElementChild.dataset.profile = d.plant;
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
    S.focus = S.month = months.indexOf(best.m) + 1;
    dialog.close();
    save('Full plan updated. Remove individual trials below.');
    render(true);
    return;
  }
  if (d.observe) return modal(noteForm(d.observe, d.forPlant, d.noteArea));
  if (d.copy || d.guidePrompt !== undefined) {
    const s = d.copy,
      prompt = d.guidePrompt !== undefined ? guidePrompt :
        'Help me inventory the ' +
        s +
        ' in my garden. Review ' +
        view(s, 'planted')
          .plants.map((p) => p.name)
          .join(', ') +
        '. Ask what is growing there, how many, where each plant sits, what is uncertain and what has changed. Keep purchases and wishes separate. Confirm my inventory and map positions before updating the atlas.';
    try {
      await navigator.clipboard.writeText(prompt);
      toast('Prompt copied');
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
  if (d.exportNote !== undefined) return exportData(local.journalNotes[Number(d.exportNote)]);
  if (d.export !== undefined) return exportData();
  if (d.import !== undefined) return $('#notebook').click();
  if (d.delete !== undefined) {
    if (!confirm('Delete this local observation?')) return;
    local.notes.splice(Number(d.delete), 1);
    save();
    return render();
  }
  if (S.page === 'Care' && d.offset) {
    const date = stepCareMonth(S.reviewMonth, S.reviewYear, Number(d.offset));
    S.reviewMonth = date.month;
    S.reviewYear = date.year;
    return render();
  }
  if (d.offset || d.monthStep) {
    const date = new Date(S.year, S.month - 1 + Number(d.offset || d.monthStep), 1);
    S.focus = S.month = date.getMonth() + 1;
    S.year = date.getFullYear();
    render();
    if (d.monthStep) main.querySelector('[data-month-step="' + d.monthStep + '"]')?.focus({ preventScroll: true });
    return;
  }
  if (d.today !== undefined) {
    S.focus = S.month = now().month;
    S.year = now().year;
    return render();
  }
  if (d.focus) {
    const old = S.tab;
    S.focus = S.month = Number(d.focus);
    S.tab = old === 'plan' ? 'plan' : 'overview';
    if (old !== S.tab) return go('Analysis');
    render();
    document.querySelector('[data-focus="' + S.focus + '"]')?.focus({ preventScroll: true });
    return;
  }
  for (const k of ['mode', 'tab'])
    if (d[k]) {
      S[k] = d[k];
      if (k === 'tab') S.mode = d[k] === 'plan' ? 'planned' : 'planted';
      if (k === 'tab') return go(S.page);
      render();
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
    save('Note saved on this device · Journal');
    if (e.submitter?.value === 'export') exportData(data);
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
        S.focus = S.month = Number(data.date.slice(5, 7));
    } else delete data.peak;
    if (data.kind !== 'Fragrance' || !data.strength) delete data.strength;
    if (data.kind === 'Harvest' && data.ounces) data.ounces = Number(data.ounces);
    else delete data.ounces;
    if (S.page === 'Analysis' && S.tab === 'seasons' && (S.area === 'all' || data.area === S.area))
      S.focus = S.month = Number(data.date.slice(5, 7));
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
  if (!dialog.open) remember(e.target);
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
  if (id === 'orderPeriod') {
    const [year, month] = value.split('-').map(Number);
    return setOrderPeriod(year, month);
  }
  if (id === 'savedOnly') {
    S.buyStatus = checked ? 'saved' : 'all';
    return render();
  }
  if (dataset.saveOrder) {
    const key = dataset.saveOrder;
    setPriority(key, value);
    save(value ? 'Saved to ' + shoppingLists[value] : 'Removed from lists');
    if (dialog.open) {
      const name = e.target.closest('article').querySelector('b').textContent;
      e.target.closest('.list-picker').outerHTML = addButton({key, name});
      dialog.querySelector('[data-save-order="' + CSS.escape(key) + '"]')?.focus({preventScroll:true});
      return;
    }
    const paper = main.querySelector('.page-scroller');
    const pan = paper && [paper.scrollLeft, paper.scrollTop];
    render();
    if (pan) main.querySelector('.page-scroller')?.scrollTo(...pan);
    if (value && main.querySelector('.priority-group')) {
      main.querySelector('.priority-group[data-tier="' + value + '"]').open = true;
    }
    const field = main.querySelector('[data-save-order="' + CSS.escape(key) + '"]');
    if (field && field.getClientRects().length) field.focus({ preventScroll: true });
    return;
  }
  if (dataset.check) {
    local.checks[dataset.check] = checked;
    const purchase = dataset.check.startsWith('guide-') && guideRows().find(r => r.key === dataset.check);
    let message = '';
    if (purchase) {
      const reminder = purchase.plantMonths.length ? ' · See Plant & sow' : '';
      message = checked ? 'Purchased · ' + purchase.plant + reminder : 'Purchase undone';
    }
    save(message);
    if (S.page === 'Dashboard' || dataset.check.startsWith('care-')) return render();
    if (/^(guide|buy)-/.test(dataset.check)) {
      render();
      if (!checked) {
        const order = main.querySelector('[data-save-order="' + CSS.escape(dataset.check) + '"]');
        const group = order?.closest('.priority-group');
        if (group) group.open = true;
      }
    }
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
  if (id === 'trait' || id === 'scope') S.facet = 'all';
  if (id === 'ideaArea' && value !== 'all') {
    panel.innerHTML = gapIdeas(dataset.measure, Number(dataset.when), value);
    dialog.scrollTop = 0;
    return;
  }
  if (id === 'bookPage') return turnPage(Number(value));
  if (id === 'reviewMonth' && value === 'now') {
    const date = now();
    S.reviewMonth = date.month;
    S.reviewYear = date.year;
    return render();
  }
  if (id === 'preview-calendar') {
    S.calendarMode = checked ? 'planned' : 'planted';
    return render();
  }
  if (['calendar', 'shop', 'ideasView'].includes(id)) {
    S[id] = value;
    if (id === 'calendar' && value === 'buying') Object.assign(S, { buyPane: 'month', buyTiming: 'buy' });
    if (id === 'shop' && value === 'tools') {
      S.buyZone = S.buySource = S.buyStatus = S.calendarArea = 'all';
    }
    return render();
  }
  if (id === 'atlasArea') {
    selectArea(value);
    render();
    return;
  }
  if (id === 'area') {
    S.area = value;
    S.spot = '';
    if (S.tab === 'areaMap') S.tab = 'snapshot';
    return render();
  }
  if (id === 'analysisView') {
    S.tab = value;
    S.mode = value === 'plan' ? 'planned' : 'planted';
    return go('Analysis');
  }
  if (
    ![
      'focus',
      'calendarArea',
      'buySource',
      'buyZone',
      'calendarYear',
      'calendarMonth',
      'nurseryArea',
      'reviewMonth',
      'reviewArea',
      'albumChapter',
      'flowerFilter',
      'reviewYear',
      'scope',
      'trait',
      'facet',
      'spot',
      'walkYear',
      'ideaMonth',
      'kind',
    ].includes(id)
  )
    return;
  if (id === 'calendarYear' && e.target.closest('.lists-head')) return setOrderPeriod(Number(value), S.calendarMonth);
  if (id === 'buyZone') S.calendarArea = primaryArea(value);
  if (id === 'calendarArea') S.buyZone = value === 'all' ? 'all' : zoneFor(value);
  if (id === 'buySource' && !['all', 'calendar'].includes(value)) S.calendarYear = D.guide_orders.year;
  S[id] = typeof S[id] === 'number' ? Number(value) : value;
  if (id === 'focus') S.month = S.focus;
  render();
});
function isJournalLink() {
  return location.hash === '#journal' || location.hash.startsWith('#journal/');
}
function openAppLink() {
  if (!D.garden) return;
  const sheet = location.hash.match(/^#journal\/([a-z0-9-]+)\/page\/(\d+)$/);
  if (sheet && Object.hasOwn(D.guide_pages, sheet[1]) && D.guide_pages[sheet[1]][Number(sheet[2])-1]) {
    Object.assign(S, { bookId: sheet[1], bookPage: Number(sheet[2]), bookZoom: 1 });
    return go('Guide', true);
  }
  if (!isJournalLink()) {
    const page = Object.keys(routes).find(k => routes[k][3] === (location.hash.slice(1) || 'month'));
    if (!page) return go('Dashboard', true);
    if (page === 'Guide') return go('Journal', true);
    if (page === 'Care') resetCare();
    if (page === 'Shopping List') S.shop = 'buying';
    if (page === 'Analysis') Object.assign(S, { tab: 'snapshot', mode: 'planted', focus: S.month });
    return go(page, true);
  }
  go('Journal', true);
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
window.addEventListener('popstate', (event) => {
  if (!D.garden) return;
  remember();
  menu.close();
  dialog.close();
  const stored = event.state?.session === session && visits.get(event.state.id);
  if (stored?.state) return restore(stored);
  enter(location.hash, true);
  openAppLink();
});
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
      if (fingerprint) configureAtlas(D.garden);
      if (!fingerprint) {
        configureGarden();
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey));
          if (saved) Object.assign(local, notebook(D, saved));
        } catch {
          toast('Local notes unavailable');
        }
      }
      if (!fingerprint) enter(location.hash, true);
      if (!fingerprint && (isJournalLink() || Object.values(routes).some(r => '#' + r[3] === location.hash))) openAppLink();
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
  `<div>${icon('MapPin', 16)} Seattle, WA</div><small>Zone 8b · estimated</small><small id="freshness">Loading…</small>${installHelp}
    ${bundle ? '' : '<a class="start-link" href="./onboarding/">Start your own garden →</a>'}`;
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

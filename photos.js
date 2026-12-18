import { D, esc } from './ui.js';
const cultivarPhotoCache = new Map();
const bloomReferences = {
  'blue marlin': 'https://brentandbeckysbulbs.com/product/crocus-chrys-blue-marlin/',
  barr: 'https://brentandbeckysbulbs.com/product/tommasinianus-barrs-purple/',
  'blue pearl':
    'https://www.chicagobotanic.org/plant-information/plant-finder/crocus-chrysanthus-blue-pearl-blue-pearl-spring-crocus',
};
function bloomMatch(name, title, description, categories = '') {
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const t = clean(title + ' ' + description + ' ' + categories),
    words = clean(name)
      .split(' ')
      .filter((w) => !['ssp', 'subsp', 'var'].includes(w));
  return (
    words.every((w) => t.includes(w)) &&
    /\b(flower|flowers|flowering|bloom|blooms|blossom|petals|inflorescence)\b/.test(t) &&
    !/\b(bulb|bulbs|corm|corms|rhizome|tuber|tubers|dormant|packaging|packet|seeds|illustration|diagram)\b/.test(
      clean(title + ' ' + description),
    )
  );
}
export function loadCultivarPhotos() {
  for (const el of document.querySelectorAll('[data-cultivar-photo]')) {
    const name = el.dataset.cultivarPhoto,
      link = el.querySelector('a');
    const ref = Object.entries(bloomReferences).find(([k]) => name.toLowerCase().includes(k));
    if (ref) {
      link.href = ref[1];
      link.textContent = 'View cultivar flowers';
    } else {
      link.href =
        'https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=' +
        encodeURIComponent(name + ' flowers in bloom');
      link.textContent = 'Find bloom photo';
    }
    if (!cultivarPhotoCache.has(name)) {
      const q = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: name.replaceAll("'", '') + ' flower OR flowering filetype:bitmap',
        gsrnamespace: '6',
        gsrlimit: '25',
        prop: 'imageinfo|categories',
        cllimit: '50',
        iiprop: 'url|extmetadata',
        iiextmetadatafilter: 'Artist|LicenseShortName|ImageDescription',
        iiurlwidth: '320',
        format: 'json',
        origin: '*',
      });
      cultivarPhotoCache.set(
        name,
        fetch('https://commons.wikimedia.org/w/api.php?' + q)
          .then((r) => r.json())
          .then((d) => {
            const strip = (s) => (s || '').replace(/<[^>]*>/g, ' ');
            const match = Object.values(d.query?.pages || {}).find((p) => {
              const i = p.imageinfo?.[0];
              return (
                i?.thumburl &&
                i.extmetadata?.LicenseShortName?.value &&
                bloomMatch(
                  name,
                  p.title,
                  strip(i.extmetadata?.ImageDescription?.value),
                  p.categories?.map((c) => c.title).join(' '),
                )
              );
            });
            return match?.imageinfo?.[0] || null;
          })
          .catch(() => null),
      );
    }
    cultivarPhotoCache.get(name).then((info) => {
      if (!info?.thumburl || !el.isConnected) return;
      const img = document.createElement('img');
      img.alt = name + ' in bloom';
      img.loading = 'lazy';
      img.src = info.thumburl;
      const fallback = link.href;
      link.href = info.descriptionurl || fallback;
      link.textContent = 'Photo source';
      link.title = [
        (info.extmetadata?.Artist?.value || '').replace(/<[^>]*>/g, ' '),
        info.extmetadata?.LicenseShortName?.value,
      ]
        .filter(Boolean)
        .join(' · ');
      link.prepend(img);
      img.onerror = () => {
        img.remove();
        link.href = fallback;
        link.textContent = 'View bloom photos';
      };
    });
  }
}
const encyclopediaPhotoCache = new Map();
const photoPlain = (v) => {
  return (v || '').replace(/<[^>]*>/g, ' ');
};
export function encyclopediaPhotos(p, full = false) {
  return (
    '<div class="encyclopedia-photos ' +
    (full ? 'full' : 'preview') +
    '" data-encyclopedia-photo="' +
    esc(p.id) +
    '" data-full="' +
    full +
    '"><small>Loading botanical photographs…</small></div>'
  );
}
async function findEncyclopediaPhotos(p) {
  const name = p.botanical_name || p.name;
  const terms = name
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/ +/)
    .filter(Boolean);
  const q = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: name + ' filetype:bitmap',
    gsrnamespace: '6',
    gsrlimit: '12',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ImageDescription',
    iiurlwidth: '480',
    format: 'json',
    origin: '*',
  });
  const d = await fetch('https://commons.wikimedia.org/w/api.php?' + q).then((r) => r.json());
  return Object.values(d.query?.pages || {})
    .filter((x) => {
      const i = x.imageinfo?.[0];
      const t = (x.title + ' ' + photoPlain(i?.extmetadata?.ImageDescription?.value)).toLowerCase();
      return (
        i?.thumburl &&
        i.descriptionurl &&
        i.extmetadata?.LicenseShortName?.value &&
        terms.every((w) => t.includes(w))
      );
    })
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .slice(0, 8);
}
let photoQueue = [],
  photoRunning = 0;
function pumpEncyclopediaPhotos() {
  while (photoRunning < 3 && photoQueue.length) {
    const { p, resolve } = photoQueue.shift();
    photoRunning++;
    findEncyclopediaPhotos(p)
      .then(resolve)
      .catch(() => resolve([]))
      .finally(() => {
        photoRunning--;
        pumpEncyclopediaPhotos();
      });
  }
}
export function loadEncyclopediaPhotos() {
  const boxes = document.querySelectorAll('[data-encyclopedia-photo]');
  const run = (el) => {
    const p = D.encyclopedia.find((x) => x.id === el.dataset.encyclopediaPhoto);
    if (!p) return;
    if (!encyclopediaPhotoCache.has(p.id)) {
      encyclopediaPhotoCache.set(
        p.id,
        new Promise((resolve) => {
          photoQueue.push({ p, resolve });
          pumpEncyclopediaPhotos();
        }),
      );
    }
    encyclopediaPhotoCache.get(p.id).then((rows) => {
      if (!el.isConnected) return;
      el.replaceChildren();
      if (!rows.length) {
        const a = document.createElement('a');
        a.href =
          'https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=' +
          encodeURIComponent(p.botanical_name || p.name);
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = 'Find botanical photographs';
        el.append(a);
        return;
      }
      for (const row of rows.slice(0, el.dataset.full === 'true' ? 8 : 1)) {
        const info = row.imageinfo[0],
          meta = info.extmetadata,
          fig = document.createElement('figure'),
          link = document.createElement('a'),
          img = document.createElement('img'),
          cap = document.createElement('figcaption');
        link.href = info.descriptionurl;
        link.target = '_blank';
        link.rel = 'noopener';
        img.src = info.thumburl;
        img.alt = photoPlain(meta.ImageDescription?.value).slice(0, 160) || row.title;
        img.loading = 'lazy';
        img.onerror = () => fig.remove();
        link.append(img);
        cap.textContent = [photoPlain(meta.Artist?.value), meta.LicenseShortName?.value]
          .filter(Boolean)
          .join(' · ');
        const license = meta.LicenseUrl?.value;
        if (license && /^https?:\/\//i.test(license)) {
          const l = document.createElement('a');
          l.href = license;
          l.textContent = ' License';
          l.target = '_blank';
          l.rel = 'noopener';
          cap.append(l);
        }
        fig.append(link, cap);
        el.append(fig);
      }
    });
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) {
            observer.unobserve(e.target);
            run(e.target);
          }
      },
      { rootMargin: '300px' },
    );
    boxes.forEach((el) => observer.observe(el));
  } else boxes.forEach(run);
}
export const ideaThumb = (p) =>
  '<span class="idea-thumb" data-idea-image="' + esc(p.name) + '" aria-hidden="true"></span>';
const ideaImageCache = new Map();
let ideaObserver;
export function loadIdeaImages() {
  ideaObserver?.disconnect();
  const elements = document.querySelectorAll('[data-idea-image]');
  if (!elements.length) return;
  if (!('IntersectionObserver' in window)) return elements.forEach(loadIdeaImage);
  ideaObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          loadIdeaImage(entry.target);
        }
    },
    { rootMargin: '250px' },
  );
  elements.forEach((el) => ideaObserver.observe(el));
}
function loadIdeaImage(el) {
  const name = el.dataset.ideaImage;
  if (!ideaImageCache.has(name)) {
    const q = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: name + ' plant',
      gsrlimit: '1',
      prop: 'pageimages',
      pithumbsize: '96',
      format: 'json',
      origin: '*',
    });
    ideaImageCache.set(
      name,
      fetch('https://en.wikipedia.org/w/api.php?' + q)
        .then((r) => r.json())
        .then((d) => Object.values(d.query?.pages || {})[0]?.thumbnail?.source || null)
        .catch(() => null),
    );
  }
  ideaImageCache.get(name).then((url) => {
    if (!url || !el.isConnected) return;
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.src = url;
    img.onerror = () => img.remove();
    el.append(img);
  });
}

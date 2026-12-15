/* Andrés Felipe Marín — portfolio. Vanilla JS, no build step. */
(() => {
'use strict';

/* ───────────── config ───────────── */
const CONFIG = {
  instagram: 'andresfmarin',
  formEndpoint: '',          // optional: https://formspree.io/f/XXXXXXXX  (leave empty to use mailto)
  heroIds: window.HERO_DEFAULT,           // assets/data/site-defaults.js (the admin can override the list)
  panoId: 'tiempo-recobrado',
  shopUrl: 'assets/data/shop.json'
};
let EMAIL = '';                                     // the contact address comes from the admin (Seller & legal → e-mail), never from the code

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

const WORKS = window.WORKS;                                   // the LIVE list: works.js + what the admin added/edited/hid (see applyData)
const BASE = WORKS.slice();                                   // the works as shipped in works.js
BASE.forEach(w => { Object.defineProperty(w, '_orig', { value: JSON.parse(JSON.stringify(w)), enumerable: false }); });
const byId = new Map(WORKS.map(w => [w.id, w]));
const orderIndex = new Map(WORKS.map((w, i) => [w.id, i]));
const SHOP = { features: { shop: true, circle: false }, settings: {}, seller: {}, pod: { enabled: false, products: [] }, ready: false, podReady: false, loaded: false };

/* ───────────── i18n ───────────── */
let lang = (() => {
  const s = store.get('afm-lang'); if (s && I18N[s]) return s;
  const n = (navigator.language || 'en').slice(0, 2).toLowerCase(); return I18N[n] ? n : 'en';
})();
const LOCALE = { en: 'en-IE', es: 'es-CO', de: 'de-DE' };
const t = (k, v) => {
  let s = (I18N[lang] && I18N[lang][k]) ?? I18N.en[k] ?? k;
  if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => (v[x] ?? ''));
  return s;
};
const langHooks = [];
const onLang = fn => langHooks.push(fn);

function applyStaticLang() {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  $$('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.title = t('meta.title');
  const md = $('meta[name=description]'); if (md) md.content = t('meta.description');
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  const fr = $('#foot-rights'); if (fr) fr.textContent = t('footer.rights', { year: new Date().getFullYear() });
}
function setLang(l) {
  if (!I18N[l]) return; lang = l; store.set('afm-lang', l);
  applyStaticLang(); langHooks.forEach(fn => fn());
}

/* ───────────── helpers ───────────── */
const num = (n, d = 1) => { const r = Math.round(n * 10 ** d) / 10 ** d; return new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: d }).format(r); };
const money = n => new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: SHOP.settings.currency || 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
const titleOf = w => (w.title === 'Untitled' ? t('title.untitled') : w.title);
const yearOf = w => w.yearLabel || (w.year ? String(w.year) : t('work.undated'));
const mediumOf = w => (w.medium ? t('medium.' + w.medium) : '');
function sizeOf(w) {
  if (!w.wcm) return '';
  const s = `${num(w.hcm)} × ${num(w.wcm)} cm`;
  return lang === 'en' ? `${s} (${num(w.hcm / 2.54, 0)} × ${num(w.wcm / 2.54, 0)} in)` : s;
}
const sizeShort = w => (w.wcm ? `${num(w.hcm)} × ${num(w.wcm)} cm` : '');
const isForSale = w => w.status === 'available' && w.price > 0;
/* images: shipped works live in assets/img/works/; works added through the admin live in Google Drive (w.img.drive = file id) or at any address (w.img.t / w.img.l) */
function imgUrl(w, k) {
  const i = w.img;
  if (i && i[k]) return i[k];
  if (i && i.drive && /^[\w-]{10,}$/.test(i.drive)) return `https://lh3.googleusercontent.com/d/${i.drive}=w${k === 't' ? 800 : 2000}`;
  return `assets/img/works/${k === 't' ? 'thumb' : 'large'}/${w.id}.webp`;
}
const thumb = w => imgUrl(w, 't');
const large = w => imgUrl(w, 'l');
const altOf = w => [titleOf(w), yearOf(w) !== t('work.undated') ? yearOf(w) : '', mediumOf(w)].filter(Boolean).join(', ');
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200);
}
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) {} ta.remove(); }
  toast(msg || t('contact.copied'));
}
const el = (tag, attrs = {}, kids = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v == null) continue; if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v; else n.setAttribute(k, v); }
  (Array.isArray(kids) ? kids : [kids]).forEach(c => c && n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
  return n;
};
function imgReady(img) {
  const done = () => img.classList.add('ready');
  if (img.complete && img.naturalWidth) done(); else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
}

/* ───────────── theme ───────────── */
function setTheme(th) {
  document.documentElement.dataset.theme = th; store.set('afm-theme', th);
  const m = $('meta[name=theme-color]'); if (m) m.content = th === 'light' ? '#f2f2f0' : '#0e0d0b';
}
$('#theme').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));
setTheme(document.documentElement.dataset.theme || 'dark');

/* ───────────── header / nav ───────────── */
const bar = $('#bar');
const onScroll = () => bar.classList.toggle('scrolled', scrollY > 12);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
$$('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

const burger = $('#burger'), menu = $('#menu');
function toggleMenu(open) {
  burger.setAttribute('aria-expanded', String(open)); menu.hidden = !open;
  document.documentElement.classList.toggle('viewing', open);
}
burger.addEventListener('click', () => toggleMenu(burger.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', e => { if (e.target.closest('a')) toggleMenu(false); });

// links that start a contact intent
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-intent]'); if (!a) return;
  setIntent(a.dataset.intent);
});

// active section highlighting
const navLinks = new Map($$('[data-nav]').map(a => [a.dataset.nav, a]));
const secObs = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) { navLinks.forEach(a => a.classList.remove('on')); const a = navLinks.get(e.target.id); if (a) a.classList.add('on'); } });
}, { rootMargin: '-45% 0px -50% 0px' });
['work', 'shop', 'circle', 'about', 'cv', 'contact'].forEach(id => { const s = document.getElementById(id); if (s) secObs.observe(s); });

// reveal on scroll
const rvObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.sec-head, .pano-head, .prose, .facts, .tl, .contact-side, .card, .cv-actions').forEach(n => { n.classList.add('rv'); rvObs.observe(n); });

/* ───────────── hero ───────────── */
const hero = { i: 0, timer: null, items: [] };
const SITE = { rev: 0, preview: false, heroIds: CONFIG.heroIds.slice(), cv: null, sig: '' };   // what is currently on screen
function buildHero() {
  hero.items = SITE.heroIds.map(id => byId.get(id)).filter(Boolean);
  if (hero.i >= hero.items.length) hero.i = 0;
  const key = lang + '|' + hero.items.map(w => w.id + '|' + large(w) + '|' + titleOf(w)).join(',');
  if (key === hero.key && $('#hero-frame').children.length) { renderHeroLabel(); return; }          // nothing changed: do not flash the pictures
  hero.key = key;
  const frame = $('#hero-frame'), dots = $('#hero-dots');
  frame.innerHTML = ''; dots.innerHTML = '';
  hero.items.forEach((w, i) => {
    const img = el('img', { src: large(w), alt: altOf(w), decoding: 'async', fetchpriority: i === 0 ? 'high' : 'low', loading: i === 0 ? 'eager' : 'lazy' });
    const slide = el('div', { class: 'slide' + (i === hero.i ? ' on' : ''), 'data-i': i }, img);
    slide.addEventListener('click', () => openWork(w.id));
    frame.appendChild(slide);
    const d = el('button', { type: 'button', role: 'tab', 'aria-selected': String(i === hero.i), 'aria-label': titleOf(w) });
    d.addEventListener('click', () => { showHero(i); restartHero(); });
    dots.appendChild(d);
  });
  renderHeroLabel();
}
function renderHeroLabel() {
  const w = hero.items[hero.i]; if (!w) return;
  const label = $('#hero-label'); label.innerHTML = '';
  const a = el('a', { href: '#/work/' + w.id, 'aria-label': t('hero.open') + ': ' + titleOf(w) }, el('span', { class: 't', text: titleOf(w) }));
  a.addEventListener('click', e => { e.preventDefault(); openWork(w.id); });
  const meta = [yearOf(w), mediumOf(w), sizeShort(w)].filter(Boolean).join(' · ');
  label.append(a, el('span', { class: 'meta-line', text: meta }));
}
function showHero(i) {
  hero.i = (i + hero.items.length) % hero.items.length;
  $$('#hero-frame .slide').forEach((s, k) => s.classList.toggle('on', k === hero.i));
  $$('#hero-dots button').forEach((d, k) => d.setAttribute('aria-selected', String(k === hero.i)));
  renderHeroLabel();
}
function restartHero() {
  clearInterval(hero.timer);
  if (reduceMotion || hero.items.length < 2) return;
  hero.timer = setInterval(() => { if (!document.hidden && !hero.paused) showHero(hero.i + 1); }, 6500);
}
const heroArt = $('#hero-art');
heroArt.addEventListener('mouseenter', () => { hero.paused = true; });
heroArt.addEventListener('mouseleave', () => { hero.paused = false; $$('#hero-frame img').forEach(i => i.style.transform = ''); });
heroArt.addEventListener('focusin', () => { hero.paused = true; });
heroArt.addEventListener('focusout', () => { hero.paused = false; });
if (finePointer && !reduceMotion) {
  heroArt.addEventListener('mousemove', e => {
    const r = heroArt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    $$('#hero-frame .slide.on img').forEach(i => { i.style.transform = `translate3d(${x * -12}px,${y * -10}px,0)`; });
  });
}

/* ───────────── the long drawing (panorama) ───────────── */
const pano = { sc: $('#pano-sc'), img: $('#pano-img'), bar: $('#pano-bar'), m: $('#pano-m') };
function buildPano() {
  const w = byId.get(CONFIG.panoId); $('#pano').hidden = !w; if (!w) return;
  pano.img.alt = `${titleOf(w)}, ${yearOf(w)}`;
  pano.img.src = large(w); imgReady(pano.img);
  const ruler = $('#ruler'); ruler.innerHTML = '';
  for (let i = 0; i <= 10; i++) ruler.appendChild(el('span', { style: `left:calc(var(--u) * ${i})`, text: i === 10 ? '10 m' : String(i) }));
  updatePano();
}
function updatePano() {
  const sc = pano.sc, imgW = pano.img.offsetWidth || 1, u = imgW / 10, left = pano.img.offsetLeft;
  const center = sc.scrollLeft + sc.clientWidth / 2;
  const m = Math.max(0, Math.min(10, (center - left) / u));
  pano.m.textContent = num(m, 1);
  const max = sc.scrollWidth - sc.clientWidth || 1;
  const frac = sc.scrollLeft / max, vis = Math.min(1, sc.clientWidth / sc.scrollWidth);
  pano.bar.style.width = (vis * 100) + '%'; pano.bar.style.transform = `translateX(${frac * (1 / vis - 1) * 100}%)`;
}
pano.sc.addEventListener('scroll', () => requestAnimationFrame(updatePano), { passive: true });
addEventListener('resize', () => requestAnimationFrame(updatePano));
(() => { // mouse drag
  let down = false, sx = 0, sl = 0, moved = 0;
  pano.sc.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = 0; sx = e.clientX; sl = pano.sc.scrollLeft; pano.sc.classList.add('drag'); pano.sc.setPointerCapture(e.pointerId); });
  pano.sc.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); pano.sc.scrollLeft = sl - dx; });
  const end = () => { down = false; pano.sc.classList.remove('drag'); };
  pano.sc.addEventListener('pointerup', end); pano.sc.addEventListener('pointercancel', end);
  pano.sc.addEventListener('click', e => { if (moved < 5 && e.target === pano.img) openWork(CONFIG.panoId); moved = 0; });
  pano.sc.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { pano.sc.scrollBy({ left: 240, behavior: 'smooth' }); e.preventDefault(); } if (e.key === 'ArrowLeft') { pano.sc.scrollBy({ left: -240, behavior: 'smooth' }); e.preventDefault(); } });
})();
$('#pano-prev').addEventListener('click', () => pano.sc.scrollBy({ left: -pano.sc.clientWidth * .8, behavior: 'smooth' }));
$('#pano-next').addEventListener('click', () => pano.sc.scrollBy({ left: pano.sc.clientWidth * .8, behavior: 'smooth' }));
$('#pano-open').addEventListener('click', () => openWork(CONFIG.panoId));

/* ───────────── work: filters, grid, list ───────────── */
const F = { cat: 'all', medium: 'all', sort: 'newest', q: '', view: ['carousel', 'grid', 'list'].includes(store.get('afm-view')) ? store.get('afm-view') : 'carousel' };
let tiles = [], rows = [];
const gridEl = $('#grid'), listUl = $('#list-ul');

function buildControls() {
  const chips = $('#chips'); chips.innerHTML = '';
  [['all', 'work.filter.all'], ['painting', 'work.filter.painting'], ['drawing', 'work.filter.drawing']].forEach(([v, k]) => {
    const b = el('button', { type: 'button', class: 'chip', 'data-v': v, 'aria-pressed': String(F.cat === v), text: t(k) });
    b.addEventListener('click', () => { F.cat = v; renderWork(); syncControls(); });
    chips.appendChild(b);
  });
  const fm = $('#f-medium'); fm.innerHTML = '';
  [['all', 'work.medium.all'], ['oil', 'work.medium.oil'], ['pastel', 'work.medium.pastel'], ['pencil', 'work.medium.pencil'], ['etching', 'work.medium.etching']].forEach(([v, k]) => fm.appendChild(el('option', { value: v, text: t(k) })));
  fm.value = F.medium;
  const fs = $('#f-sort'); fs.innerHTML = '';
  [['newest', 'work.sort.newest'], ['oldest', 'work.sort.oldest']].forEach(([v, k]) => fs.appendChild(el('option', { value: v, text: t(k) })));
  fs.value = F.sort;
  $$('#views button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === F.view)));
}
function syncControls() { $$('#chips .chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.v === F.cat))); }
$('#f-medium').addEventListener('change', e => { F.medium = e.target.value; renderWork(); });
$('#f-sort').addEventListener('change', e => { F.sort = e.target.value; renderWork(); });
$('#q').addEventListener('input', e => { F.q = e.target.value.trim().toLowerCase(); renderWork(); });
$('#reset').addEventListener('click', () => { Object.assign(F, { cat: 'all', medium: 'all', q: '' }); $('#q').value = ''; $('#f-medium').value = 'all'; syncControls(); renderWork(); });
$$('#views button').forEach(b => b.addEventListener('click', () => { F.view = b.dataset.view; store.set('afm-view', F.view); $$('#views button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderWork(); }));

function buildWorkNodes() {
  gridEl.innerHTML = ''; listUl.innerHTML = ''; tiles = []; rows = [];
  WORKS.forEach(w => {
    // grid tile
    const img = el('img', { src: thumb(w), alt: altOf(w), loading: 'lazy', decoding: 'async', width: 600, height: Math.round(600 / w.r) });
    const frame = el('span', { class: 'frame', style: `--c:${w.c}` }, img);
    const cap = el('span', { class: 'cap' }, [el('em', { text: titleOf(w) }), el('i', { class: 'ci', text: isForSale(w) ? money(w.price) : (w.year || '') })]);
    const a = el('a', { class: 'tile', href: '#/work/' + w.id, 'aria-label': t('work.open', { title: titleOf(w) }) }, [frame, cap]);
    a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openWork(w.id); });
    imgReady(img);
    tiles.push({ w, a, frame, img, cap });
    gridEl.appendChild(a);
    // list row
    const r = el('a', { href: '#/work/' + w.id }, [el('span', { class: 't', text: titleOf(w) }), el('span', { class: 'y', text: yearOf(w) }), el('span', { class: 'm', text: mediumOf(w) }), el('span', { class: 's', text: isForSale(w) ? money(w.price) : sizeShort(w) })]);
    r.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openWork(w.id); });
    r.addEventListener('mouseenter', () => lpShow(w)); r.addEventListener('mouseleave', lpHide);
    const li = el('li', {}, r); listUl.appendChild(li);
    rows.push({ w, li, r });
  });
}
function passes(w) {
  if (F.cat !== 'all' && w.cat !== F.cat) return false;
  if (F.medium !== 'all' && w.family !== F.medium) return false;
  if (F.q && !(titleOf(w) + ' ' + (w.year || '')).toLowerCase().includes(F.q)) return false;
  return true;
}
function sorted(list) {
  const dir = F.sort === 'oldest' ? 1 : -1;
  return [...list].sort((a, b) => {
    const ya = a.w ? a.w.year : a.year, yb = b.w ? b.w.year : b.year;
    if (!ya && !yb) return orderIndex.get((a.w || a).id) - orderIndex.get((b.w || b).id);
    if (!ya) return 1; if (!yb) return -1;
    return (ya - yb) * dir || orderIndex.get((a.w || a).id) - orderIndex.get((b.w || b).id);
  });
}
function visibleWorks() { return sorted(WORKS.filter(passes)); }

function renderWork() {
  const vis = sorted(tiles.filter(x => passes(x.w)));
  const visSet = new Set(vis.map(x => x.w.id));
  // order DOM
  sorted(tiles).forEach(x => gridEl.appendChild(x.a));
  sorted(rows).forEach(x => listUl.appendChild(x.li));
  tiles.forEach(x => { x.a.hidden = !visSet.has(x.w.id); });
  rows.forEach(x => { x.li.hidden = !visSet.has(x.w.id); });
  const n = vis.length;
  $('#work-count').textContent = n === 1 ? t('work.count.one') : t('work.count', { n });
  $('#empty').hidden = n > 0;
  $('#carousel').hidden = F.view !== 'carousel' || n === 0;
  gridEl.hidden = F.view !== 'grid' || n === 0;
  $('#list').hidden = F.view !== 'list' || n === 0;
  if (F.view === 'grid') layoutGrid();
  if (window.AFM && window.AFM.carousel) window.AFM.carousel.refresh();
}
function layoutGrid() {
  if (gridEl.hidden) return;
  const W = gridEl.clientWidth; if (!W) return;
  const gap = W < 560 ? 8 : 14, target = W < 560 ? 150 : W < 900 ? 210 : 270;
  gridEl.style.setProperty('--gap', gap + 'px');
  const vis = tiles.filter(x => !x.a.hidden).sort((a, b) => [...gridEl.children].indexOf(a.a) - [...gridEl.children].indexOf(b.a));
  let row = [], sum = 0;
  const place = (items, h) => items.forEach(x => { const w = Math.floor(x.w.r * h); x.a.style.width = w + 'px'; x.frame.style.height = Math.round(h) + 'px'; });
  vis.forEach((x, i) => {
    row.push(x); sum += x.w.r;
    const wAtTarget = sum * target + gap * (row.length - 1);
    if (wAtTarget >= W) { const h = (W - gap * (row.length - 1) - row.length) / sum; place(row, h); row = []; sum = 0; }
  });
  if (row.length) place(row, Math.min(target, (W - gap * (row.length - 1)) / sum));
}
let rz; new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(layoutGrid); }).observe(gridEl);

// list hover preview
const lp = $('#lp'), lpImg = $('img', lp); const lpPos = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 };
function lpShow(w) { if (!finePointer) return; lpImg.src = thumb(w); lp.classList.add('on'); if (!lpPos.raf) lpTick(); }
function lpHide() { lp.classList.remove('on'); }
function lpTick() {
  lpPos.x += (lpPos.tx - lpPos.x) * .16; lpPos.y += (lpPos.ty - lpPos.y) * .16;
  lp.style.transform = `translate3d(${lpPos.x}px,${lpPos.y}px,0)`;
  lpPos.raf = lp.classList.contains('on') || Math.abs(lpPos.tx - lpPos.x) > .5 ? requestAnimationFrame(lpTick) : 0;
}
addEventListener('mousemove', e => { lpPos.tx = e.clientX + 28; lpPos.ty = Math.max(70, Math.min(innerHeight - 330, e.clientY - 120)); }, { passive: true });

/* ───────────── shop section & Collector's Circle ───────────── */
function renderShop() {
  const sec = $('#shop'), link = $$('[data-nav="shop"], .shop-link');
  const items = WORKS.filter(isForSale);
  const show = SHOP.features.shop !== false && items.length > 0;
  const pod = $('#pod-show'); if (window.AFM && window.AFM.prints && window.AFM.prints.showcase) window.AFM.prints.showcase(pod); else if (pod) pod.hidden = true;   // prints & merchandise, one example each
  const podShow = !!(pod && !pod.hidden);
  sec.hidden = !(show || podShow); link.forEach(a => { a.hidden = !(show || podShow); });
  $('#shop-originals').hidden = !show; const lede = $('#shop .sec-head .lead'); if (lede) lede.hidden = !show;
  if (!show) return;
  const g = $('#shop-grid'); g.innerHTML = '';
  sorted(items).forEach(w => {
    const ship = SHOP.ready || SHOP.settings.shippingEU != null ? shipFor(w) : null;
    const img = el('img', { src: thumb(w), alt: altOf(w), loading: 'lazy', decoding: 'async' }); imgReady(img);
    const media = el('a', { class: 'sc-media', href: '#/work/' + w.id, style: `--c:${w.c}` }, img);
    media.addEventListener('click', e => { e.preventDefault(); openWork(w.id); });
    const buy = el('button', { type: 'button', class: 'btn btn-primary sm', text: SHOP.ready ? t('shop.buy') : t('shop.cta.enquire') });
    buy.addEventListener('click', () => buyOrEnquire(w));
    const det = el('button', { type: 'button', class: 'link-btn', text: t('shop.details') });
    det.addEventListener('click', () => openWork(w.id));
    g.appendChild(el('article', { class: 'sc' }, [
      media,
      el('div', { class: 'sc-body' }, [
        el('h3', {}, el('a', { href: '#/work/' + w.id, text: titleOf(w) })),
        el('p', { class: 'sc-meta', text: [yearOf(w), mediumOf(w), sizeShort(w)].filter(Boolean).join(' · ') }),
        el('p', { class: 'sc-price', text: money(w.price) }),
        el('p', { class: 'sc-note', text: shipLine(w, ship) }),
        el('div', { class: 'sc-actions' }, [buy, det])
      ])
    ]));
    $('h3 a', g.lastChild).addEventListener('click', e => { e.preventDefault(); openWork(w.id); });
  });
  const vatEl = $('#shop-vat'); vatEl.textContent = vatLine();
}
const shipFor = w => (w.shipping != null ? w.shipping : SHOP.settings.shippingEU);
function shipLine(w, ship) {
  if (ship == null) return t('shop.shipping.other');
  return (ship === 0 ? t('shop.shipping.free') : t('shop.shipping.eu', { price: money(ship) })) + ' · ' + t('shop.shipping.other');
}
function vatLine() { const v = SHOP.seller.vat; return v === 'included' ? t('shop.vat.included') : v === 'exempt' ? t('shop.vat.exempt') : v === 'outside' ? t('shop.vat.outside') : ''; }
function renderCircle() {
  const on = !!SHOP.features.circle; $('#circle').hidden = !on; $$('.circle-link').forEach(a => { a.hidden = !on; });
}
function buyOrEnquire(w) { if (SHOP.ready && window.AFM.checkout) window.AFM.checkout(w.id); else goContact({ intent: 'acquire', work: w.id }); }

/* prints & merchandise: needs the backend (it prices the order, takes the PayPal payment and sends it to the print partner) */
const podProducts = () => (SHOP.pod.products || []).filter(p => p.enabled && podPriced(p));
const podPriced = p => {
  const priced = p.sizes && p.sizes.length ? p.sizes.some(s => (s.price > 0 ? s.price : p.price) > 0) : p.price > 0;
  return priced && !!p.skuTemplate && (p.kind === 'digital' || (p.shipEU !== null && p.shipEU !== '' && p.shipEU >= 0));
};
function computePodReady() {
  const s = SHOP.settings, c = SHOP.seller;
  SHOP.podReady = !!(SHOP.pod.enabled && /^https:\/\/script\.google\.com\/macros\/s\//.test(s.backendUrl || '') && s.paypalClientId && s.podDelivery && c.street && c.postcode && c.city && c.country && (c.vat === 'included' || c.vat === 'exempt' || c.vat === 'outside') && (s.returnCost === 'seller' || String(s.returnCostEstimate || '').trim()) && podProducts().length);
}
function computeReady() {
  const s = SHOP.settings, c = SHOP.seller;
  SHOP.ready = !!(SHOP.features.shop !== false && s.paypalClientId && s.shippingEU != null && s.delivery && c.street && c.postcode && c.city && c.country && (c.vat === 'included' || c.vat === 'exempt' || c.vat === 'outside') && (s.returnCost === 'seller' || String(s.returnCostEstimate || '').trim()));
}
/* works the visitor has just paid for stay "reserved" in this browser for 3 days, even if shop.json still says "available" */
const PAID_KEY = 'afm-paid', PAID_TTL = 3 * 864e5;
function paidIds() {
  let o = {}; try { o = JSON.parse(store.get(PAID_KEY) || '{}') || {}; } catch (e) { o = {}; }
  const now = Date.now(); Object.keys(o).forEach(k => { if (!(now - o[k] < PAID_TTL)) delete o[k]; }); return o;
}
function markPaid(id) { const o = paidIds(); o[id] = Date.now(); store.set(PAID_KEY, JSON.stringify(o)); const w = byId.get(id); if (w) w.status = 'reserved'; }
/* ───────────── site data ─────────────
 * Everything Andrés edits in the admin (prices, availability, texts, new works, CV …) is ONE document.
 * Order of sources:  assets/data/shop.json (shipped with the site)  →  the copy cached in this browser  →  the live copy from the backend.
 * The page draws at once from the first two and swaps in the live copy as soon as the backend answers. */
const CACHE_KEY = 'afm-site', DRAFT_KEY = 'afm-draft';
const PREVIEW = /[?&]preview=1\b/.test(location.search);
const _I18N0 = {};                                           // original wording of every text the admin overrode (so it can be undone)
function applyTexts(texts) {
  Object.keys(_I18N0).forEach(l => { Object.entries(_I18N0[l]).forEach(([k, v]) => { if (v === undefined) delete I18N[l][k]; else I18N[l][k] = v; }); delete _I18N0[l]; });
  Object.entries(texts && typeof texts === 'object' ? texts : {}).forEach(([l, o]) => {
    if (!I18N[l] || !o || typeof o !== 'object') return;
    Object.entries(o).forEach(([k, v]) => { if (typeof v !== 'string' || !v.trim()) return; const z = _I18N0[l] || (_I18N0[l] = {}); if (!(k in z)) z[k] = I18N[l][k]; I18N[l][k] = v; });
  });
}
const replaceProps = (obj, src) => { Object.keys(obj).forEach(k => delete obj[k]); Object.assign(obj, src || {}); };
const SHOP_DEFAULT = { features: { shop: true, circle: false }, pod: { enabled: false, products: [] } };
const WORK_FIELDS = ['title', 'year', 'yearLabel', 'cat', 'medium', 'family', 'r', 'c', 'wcm', 'hcm', 'note', 'img', 'status', 'price', 'shipping', 'prints', 'printFile', 'apparelFile', 'edition'];
const ADDED = new Map();
const pickFields = o => { const r = {}; WORK_FIELDS.forEach(k => { if (o && o[k] !== undefined && o[k] !== null && o[k] !== '') r[k] = o[k]; }); return r; };
function applyData(d) {
  d = d && typeof d === 'object' ? d : {};
  applyTexts(d.texts);
  replaceProps(SHOP.features, Object.assign({}, SHOP_DEFAULT.features, d.features)); replaceProps(SHOP.settings, d.settings); replaceProps(SHOP.seller, d.seller);
  SHOP.pod = d.pod && typeof d.pod === 'object' ? d.pod : { enabled: false, products: [] };
  // works: the shipped ones (reset first, so nothing stale survives in a tab that is already open), edits, hidden ones, and new ones in front
  const W = d.works || {}, edits = W.edits || {}, hidden = new Set(W.hidden || []), items = d.items || {};
  BASE.forEach(w => { Object.keys(w).forEach(k => delete w[k]); Object.assign(w, JSON.parse(JSON.stringify(w._orig))); Object.assign(w, pickFields(edits[w.id])); });
  const added = (Array.isArray(W.added) ? W.added : []).filter(a => a && /^[\w-]+$/.test(a.id || '') && a.title && a.r > 0).map(a => {
    const w = ADDED.get(a.id) || ADDED.set(a.id, {}).get(a.id);                                // same object every time, so open dialogs keep pointing at the live work
    Object.keys(w).forEach(k => delete w[k]); return Object.assign(w, { status: 'inquire', family: 'oil', cat: 'painting', c: '#888888' }, { id: a.id }, pickFields(a));
  });
  const live = added.concat(BASE.filter(w => !hidden.has(w.id))).filter((w, i, arr) => arr.findIndex(x => x.id === w.id) === i);
  WORKS.length = 0; live.forEach(w => WORKS.push(w));
  byId.clear(); orderIndex.clear(); WORKS.forEach((w, i) => { byId.set(w.id, w); orderIndex.set(w.id, i); });
  Object.entries(items).forEach(([id, it]) => { const w = byId.get(id); if (w) Object.assign(w, pickFields(it)); });
  const paid = paidIds(); Object.keys(paid).forEach(id => { const w = byId.get(id); if (w && w.status === 'available') w.status = 'reserved'; });
  SITE.rev = d.rev || 0; SITE.cv = d.cv && typeof d.cv === 'object' ? d.cv : null;
  SITE.heroIds = Array.isArray(d.hero && d.hero.ids) && d.hero.ids.length ? d.hero.ids : CONFIG.heroIds.slice();
  EMAIL = String(SHOP.seller.email || '').trim(); if (typeof showEmail === 'function') showEmail();
  computeReady(); computePodReady();
  // rebuild the work tiles only when something they show has changed (prices, titles, images, new works …)
  const sig = JSON.stringify([WORKS.map(w => [w.id, w.title, w.year, w.yearLabel, w.status, w.price, w.cat, w.family, w.medium, w.wcm, w.hcm, w.r, w.c, w.img]), I18N[lang]]);
  const rebuild = sig !== SITE.sig; SITE.sig = sig;
  applyStaticLang();
  if (rebuild) { buildWorkNodes(); }
  buildHero(); buildPano(); renderCV(); renderWork(); renderShop(); renderCircle(); renderViewerIfOpen(); fillWorkSelect(); try { renderFiles(); } catch (e) { /* form not ready */ }
  if (V.el.hidden && /^#\/work\//.test(location.hash)) route();       // a link to a work that has just appeared
  window.dispatchEvent(new CustomEvent('afm:data', { detail: { rev: SITE.rev } }));
}
const fetchJson = async (url, ms = 8000) => {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { cache: 'no-store', signal: ac.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(tm); }
};
const readCache = () => { try { const c = JSON.parse(store.get(CACHE_KEY) || 'null'); return c && c.data && c.rev ? c : null; } catch (e) { return null; } };
const backendOf = d => { const u = d && d.settings && d.settings.backendUrl; return /^https:\/\/script\.google\.com\/macros\/s\//.test(u || '') ? u : ''; };
let remoteRun = null;
async function fetchRemote(base) {
  const url = backendOf(base) || backendOf(readCache() && readCache().data);
  if (!url) return false;
  const j = await fetchJson(url + (url.includes('?') ? '&' : '?') + 'action=site&since=' + SITE.rev, 12000);
  if (!j || !j.ok || !j.data || !(j.rev > SITE.rev)) return false;
  const d = j.data; d.settings = Object.assign({}, base && base.settings, d.settings);          // the backend address always survives
  store.set(CACHE_KEY, JSON.stringify({ rev: j.rev, data: d }));
  applyData(d); return true;
}
function previewBanner() {
  if ($('#afm-prev')) return;
  const b = el('div', { id: 'afm-prev', role: 'status' }, [el('span', { text: 'PREVIEW · only you see this. Nothing is published until you press “Save & publish” in the admin.' }), el('a', { href: 'admin/', text: 'Back to the admin' })]);
  const back = b.querySelector('a');
  back.addEventListener('click', e => { try { if (window.opener && !window.opener.closed) { e.preventDefault(); window.opener.focus(); window.close(); } } catch (err) { /* no admin tab to go back to: the link opens the admin here */ } });
  document.body.appendChild(b);
}
async function loadShop(fresh) {
  if (PREVIEW) {
    SITE.preview = true; previewBanner();
    let d = null; try { d = JSON.parse(store.get(DRAFT_KEY) || 'null'); } catch (e) { /* no draft */ }
    if (d) { applyData(d); SHOP.loaded = true; return; }
  }
  const base = await fetchJson(CONFIG.shopUrl + '?v=' + Date.now());           // file:// or offline → null: the catalogue still works
  const cached = readCache();
  const first = cached && cached.rev > ((base && base.rev) || 0) ? Object.assign({}, cached.data) : base;
  if (first) first.settings = Object.assign({}, base && base.settings, first.settings);
  applyData(first || {});
  SHOP.loaded = true;
  if (!SITE.preview) { const run = remoteRun = fetchRemote(first || base); if (fresh) await run; }
}
/* ───────────── viewer ───────────── */
const V = { el: $('#viewer'), stage: $('#v-stage'), img: $('#v-img'), scene: $('#scene'), id: null, zoomed: false, scale: false, last: null, nav: [] };
const inertEls = () => [$('#main'), $('#bar'), $('.foot'), $('#menu')].filter(Boolean);
function setInert(on) { inertEls().forEach(n => on ? n.setAttribute('inert', '') : n.removeAttribute('inert')); }
function navList() { const v = visibleWorks(); return v.some(w => w.id === V.id) ? v : sorted(WORKS); }

function openWork(id, { push = true } = {}) {
  const w = byId.get(id); if (!w) return;
  const was = !V.el.hidden;
  if (!was) {
    V.last = document.activeElement; V.el.hidden = false; document.documentElement.classList.add('viewing'); setInert(true);
    requestAnimationFrame(() => V.el.classList.add('open'));
  }
  V.id = id; V.zoomed = false; V.scale = false;
  renderViewer(w);
  const url = '#/work/' + id;
  if (push) { if (was) history.replaceState({ work: id }, '', url); else history.pushState({ work: id }, '', url); }
  if (!was) setTimeout(() => $('#v-close').focus({ preventScroll: true }), 60);
}
function closeViewer({ fromPop = false, replace = false, hash = '' } = {}) {
  if (V.el.hidden) return;
  V.el.classList.remove('open');
  const finish = () => { V.el.hidden = true; document.documentElement.classList.remove('viewing'); setInert(false); resetZoom(); };
  reduceMotion ? finish() : setTimeout(finish, 280);
  if (!fromPop) {
    if (history.state && history.state.work && !replace) history.back();
    else history.replaceState(null, '', location.pathname + location.search + hash);
  }
  if (V.last && V.last.focus) setTimeout(() => V.last.focus({ preventScroll: true }), 300);
}
function route() {
  const m = location.hash.match(/^#\/work\/([\w-]+)/);
  if (m && byId.has(m[1])) openWork(m[1], { push: false }); else closeViewer({ fromPop: true });
}
addEventListener('popstate', route);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function renderViewerIfOpen() { if (!V.el.hidden && V.id) renderViewer(byId.get(V.id)); }
function renderViewer(w) {
  const list = navList(), i = list.findIndex(x => x.id === w.id);
  $('#v-count').textContent = `${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  $('#v-kicker').textContent = w.cat === 'painting' ? t('work.filter.painting') : t('work.filter.drawing');
  $('#v-title').textContent = titleOf(w);
  const dl = $('#v-facts'); dl.innerHTML = '';
  const row = (k, v) => v && dl.appendChild(el('div', {}, [el('dt', { text: k }), el('dd', { text: v })]));
  row(t('detail.year'), w.year || w.yearLabel ? yearOf(w) : '');
  row(t('detail.medium'), mediumOf(w));
  row(t('detail.size'), sizeOf(w));
  if (!w.year && !w.medium && !w.wcm) row(t('detail.year'), t('detail.missing'));
  if (isForSale(w)) row(t('detail.price'), money(w.price) + (vatLine() ? ' — ' + vatLine() : ''));
  const st = w.status || 'inquire';
  const stEl = $('#v-status'); stEl.textContent = t('detail.status.' + st); stEl.className = 'v-status ' + st;
  const primary = $('#v-primary'); primary.onclick = null;
  if (isForSale(w)) { primary.textContent = SHOP.ready ? t('detail.cta.buy.price', { price: money(w.price) }) : t('detail.cta.inquire'); primary.onclick = () => buyOrEnquire(w); }
  else if (st === 'sold' || st === 'collection' || st === 'nfs' || st === 'reserved') { primary.textContent = t('detail.cta.similar'); primary.onclick = () => goContact({ intent: 'acquire', work: w.id }); }
  else { primary.textContent = t('detail.cta.inquire'); primary.onclick = () => goContact({ intent: 'acquire', work: w.id }); }
  $('#v-commission').onclick = () => goContact({ intent: 'commission', work: w.id });
  const pb = $('#v-prints'); pb.hidden = !(SHOP.podReady && w.prints && window.AFM.prints); pb.onclick = () => window.AFM.prints && window.AFM.prints.open(w.id);
  $('#v-scale').hidden = !w.wcm;
  $('#v-prev').onclick = () => openWork(list[(i - 1 + list.length) % list.length].id);
  $('#v-next').onclick = () => openWork(list[(i + 1) % list.length].id);
  renderStage(w); updateViewerButtons();
  // warm neighbours
  const nx = list[(i + 1) % list.length], pv = list[(i - 1 + list.length) % list.length];
  if (nx && pv) { new Image().src = large(nx); new Image().src = large(pv); }
}
function updateViewerButtons() {
  $('#v-zoom').textContent = V.zoomed ? t('detail.zoomout') : t('detail.zoom');
  $('#v-scale').textContent = V.scale ? t('detail.scale.off') : t('detail.scale');
  $('#v-caption').hidden = !V.scale;
  $('#v-zoom').hidden = V.scale;
}
function renderStage(w) {
  resetZoom();
  if (V.scale) { renderScene(w); return; }
  V.scene.hidden = true; V.img.hidden = false;
  V.img.classList.remove('ready'); V.img.alt = altOf(w);
  V.img.src = thumb(w);
  const big = new Image(); big.onload = () => { if (V.id === w.id) { V.img.src = large(w); } };
  big.src = large(w);
  V.img.onload = () => V.img.classList.add('ready');
  if (V.img.complete && V.img.naturalWidth) V.img.classList.add('ready');
}
function resetZoom() { V.zoomed = false; V.stage.classList.remove('zoomed', 'drag', 'wide'); V.img.style.width = ''; V.img.style.height = ''; V.stage.scrollLeft = 0; V.stage.scrollTop = 0; }
function zoomAt(cx, cy) {
  if (V.scale) return;
  if (V.zoomed) { resetZoom(); updateViewerButtons(); return; }
  const r = V.img.getBoundingClientRect(); if (!r.width) return;
  const fx = cx == null ? .5 : (cx - r.left) / r.width, fy = cy == null ? .5 : (cy - r.top) / r.height;
  const factor = Math.min(3, Math.max(1.8, V.img.naturalWidth / r.width));
  V.zoomed = true; V.stage.classList.add('zoomed', 'wide');
  V.img.style.width = Math.round(r.width * factor) + 'px'; V.img.style.height = 'auto';
  V.stage.scrollLeft = fx * V.img.offsetWidth - V.stage.clientWidth / 2;
  V.stage.scrollTop = fy * V.img.offsetHeight - V.stage.clientHeight / 2;
  updateViewerButtons();
}
(() => { // stage pointer: click-to-zoom, drag-to-pan (mouse), swipe (touch)
  const st = V.stage; let down = false, sx = 0, sy = 0, sl = 0, stp = 0, moved = 0, t0 = 0;
  st.addEventListener('pointerdown', e => { if (e.button) return; down = true; moved = 0; sx = e.clientX; sy = e.clientY; sl = st.scrollLeft; stp = st.scrollTop; t0 = Date.now(); if (e.pointerType === 'mouse' && V.zoomed) { st.classList.add('drag'); st.setPointerCapture(e.pointerId); } });
  st.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy; moved = Math.max(moved, Math.hypot(dx, dy)); if (e.pointerType === 'mouse' && V.zoomed) { st.scrollLeft = sl - dx; st.scrollTop = stp - dy; } });
  st.addEventListener('pointerup', e => {
    if (!down) return; down = false; st.classList.remove('drag');
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (e.pointerType === 'touch' && !V.zoomed && !V.scale && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - t0 < 700) { (dx < 0 ? $('#v-next') : $('#v-prev')).click(); return; }
    if (moved < 6 && !V.scale && e.target === V.img) zoomAt(e.clientX, e.clientY);
  });
  st.addEventListener('pointercancel', () => { down = false; st.classList.remove('drag'); });
})();
$('#v-zoom').addEventListener('click', () => zoomAt());
$('#v-scale').addEventListener('click', () => { V.scale = !V.scale; renderStage(byId.get(V.id)); updateViewerButtons(); });
$('#v-close').addEventListener('click', () => closeViewer());
$('#v-share').addEventListener('click', () => copyText(location.href.split('#')[0] + '#/work/' + V.id, t('detail.copied')));
addEventListener('keydown', e => {
  if (!$('#checkout').hidden) return;
  if (V.el.hidden) { if (e.key === 'Escape' && !menu.hidden) toggleMenu(false); return; }
  if (e.key === 'Escape') closeViewer();
  else if (e.key === 'ArrowRight' && !V.zoomed) $('#v-next').click();
  else if (e.key === 'ArrowLeft' && !V.zoomed) $('#v-prev').click();
  else if (e.key === 'Tab') { // focus trap
    const f = $$('button:not([hidden]), a[href], [tabindex="0"]', V.el).filter(n => !n.disabled && n.offsetParent !== null);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  }
});
addEventListener('resize', () => { if (!V.el.hidden && V.scale) renderScene(byId.get(V.id)); });

function renderScene(w) {
  V.img.hidden = true; V.scene.hidden = false; V.scene.innerHTML = '';
  const W = V.stage.clientWidth || innerWidth * .7, H = V.stage.clientHeight || innerHeight * .8;
  const floor = Math.max(48, Math.round(H * .09));
  const hang = Math.min(Math.max(145 - w.hcm / 2, 20), 140);              // bottom of the work above the floor (cm)
  const sceneH = Math.max(175, hang + w.hcm);
  const sceneW = w.wcm + 45 + 60;
  const s = Math.min((H - floor - 70) / sceneH, (W - 80) / sceneW);
  V.scene.style.setProperty('--floor', floor + 'px'); V.scene.style.setProperty('--s', s.toFixed(4) + 'px');
  const inner = el('div', { class: 'scene-inner' });
  const human = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  human.setAttribute('class', 'human'); human.setAttribute('viewBox', '0 0 60 175');
  human.setAttribute('aria-hidden', 'true'); human.innerHTML = '<use href="#human"/>';
  const hw = el('div', { class: 'hwrap' }, [human, el('span', { class: 'hnote', text: '1,75 m'.replace(',', lang === 'en' ? '.' : ',') })]);
  const img = el('img', { src: w.wcm * s > 520 ? large(w) : thumb(w), alt: altOf(w) });
  const art = el('div', { class: 'art', style: `width:${w.wcm * s}px;height:${w.hcm * s}px;margin-bottom:${hang * s}px;--c:${w.c}` }, [img,
    el('span', { class: 'dim-w', text: `${num(w.wcm)} cm` }), el('span', { class: 'dim-h', text: `${num(w.hcm)} cm` })]);
  inner.append(hw, art); V.scene.appendChild(inner);
}

/* ───────────── CV ───────────── */
const { edu: EDU, exh: EXH } = window.CV_DEFAULT;   // assets/data/site-defaults.js; the admin can override both lists
function renderCV() {
  const cv = SITE.cv || {}, EDUL = Array.isArray(cv.edu) ? cv.edu : EDU, EXHL = Array.isArray(cv.exh) ? cv.exh : EXH;
  const eduText = e => (e.text ? (e.text[lang] || e.text.en || '') : t(e.k));
  const edu = $('#cv-edu'); edu.innerHTML = '';
  EDUL.forEach(e => edu.appendChild(el('li', {}, [el('span', { class: 'yr', text: e.y }), el('div', {}, el('p', { class: 'ti', text: eduText(e) }))])));
  const exh = $('#cv-exh'); exh.innerHTML = '';
  EXHL.forEach(x => exh.appendChild(el('li', {}, [
    el('span', { class: 'yr', text: String(x.y) }),
    el('div', {}, [
      el('p', { class: 'ti' }, el('em', { text: x.title })),
      el('p', { class: 'de', text: `${t('cv.what.' + x.what)} — ${x.venue}, ${x.place}` }),
      el('span', { class: 'badge' + (x.kind === 'solo' ? ' solo' : ''), text: t('cv.kind.' + x.kind) })
    ])
  ])));
}

/* ───────────── contact / enquiry form ───────────── */
const form = $('#cform');
const GREET = { en: 'Hello Andrés,', es: 'Hola Andrés,', de: 'Hallo Andrés,' };
function getIntent() { return form.elements.intent.value; }
function setIntent(v) {
  const r = $$('input[name=intent]', form).find(x => x.value === v); if (r) r.checked = true;
  $$('.grp', form).forEach(g => { g.hidden = !g.dataset.for.split(' ').includes(v); });
  $('#msg-hint').hidden = v !== 'commission';
  $('#msg-label').textContent = v === 'commission' ? t('contact.commission.idea') : t('contact.message');
  form.elements.message.placeholder = v === 'hello' ? t('contact.hello.ph') : '';
}
$$('input[name=intent]', form).forEach(r => r.addEventListener('change', () => setIntent(r.value)));
function fillWorkSelect() {
  const sel = $('#f-work'), cur = sel.value; sel.innerHTML = '';
  sel.appendChild(el('option', { value: '', text: t('contact.work.none') }));
  sorted(WORKS).forEach(w => sel.appendChild(el('option', { value: w.id, text: `${titleOf(w)} — ${yearOf(w)}` })));
  sel.value = cur;
  const cm = $('#f-cmedium'), cv = cm.value; cm.innerHTML = '';
  [['', 'contact.commission.medium.any'], ['oil', 'work.medium.oil'], ['pastel', 'work.medium.pastel'], ['pencil', 'work.medium.pencil'], ['etching', 'work.medium.etching']].forEach(([v, k]) => cm.appendChild(el('option', { value: v, text: t(k) })));
  cm.value = cv;
}
function goContact({ intent = 'hello', work = null, message = '' } = {}) {
  if (!V.el.hidden) closeViewer({ replace: true, hash: '#contact' });
  setIntent(intent); fillWorkSelect();
  if (work) $('#f-work').value = work;
  if (message) form.elements.message.value = message;
  setTimeout(() => {
    $('#contact').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    setTimeout(() => (form.elements.name.value ? form.elements.message : form.elements.name).focus({ preventScroll: true }), reduceMotion ? 0 : 650);
  }, V.el.hidden ? 0 : 340);
}
/* reference files for commissions. A web page cannot attach files to a mailto link, so: with a form service they travel in the POST,
   otherwise the visitor is told which files to attach to the email that opens. */
const REF = { max: 5, bytes: 10 * 1024 * 1024 };
let refFiles = [], refUrls = [];
const fInput = $('#f-files'), fList = $('#flist'), fNote = $('#files-note'), fErr = $('#files-err'), fDrop = $('#drop');
const refOk = f => /^image\//.test(f.type) || f.type === 'application/pdf' || /\.(jpe?g|png|webp|gif|heic|heif|avif|pdf)$/i.test(f.name);
const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function renderFiles() {
  refUrls.forEach(u => URL.revokeObjectURL(u)); refUrls = [];
  fList.replaceChildren(...refFiles.map((f, i) => {
    const th = el('span', { class: 'fthumb' });
    if (/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type)) { const u = URL.createObjectURL(f); refUrls.push(u); th.appendChild(el('img', { src: u, alt: '' })); }
    else th.textContent = /pdf$/i.test(f.name) ? 'PDF' : '•';
    const rm = el('button', { type: 'button', class: 'link-btn', text: t('contact.files.remove'), 'aria-label': `${t('contact.files.remove')}: ${f.name}` });
    rm.addEventListener('click', () => { refFiles.splice(i, 1); renderFiles(); fInput.focus(); });
    return el('li', {}, [th, el('span', { class: 'fname', text: f.name }), el('span', { class: 'fsize mono', text: fmtSize(f.size) }), rm]);
  }));
  fNote.textContent = refFiles.length ? t(CONFIG.formEndpoint || useBackend() ? 'contact.files.note.send' : 'contact.files.note.mail') : '';
}
function addFiles(list) {
  const bad = [];
  for (const f of list) {
    if (refFiles.length >= REF.max) { bad.push(t('contact.files.max')); break; }
    if (!refOk(f)) { bad.push(`${f.name}: ${t('contact.files.type')}`); continue; }
    if (f.size > REF.bytes) { bad.push(`${f.name}: ${t('contact.files.big')}`); continue; }
    if (refFiles.some(x => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified)) continue;
    refFiles.push(f);
  }
  fErr.textContent = bad.join(' · ');
  renderFiles();
}
function clearFiles() { refFiles = []; fErr.textContent = ''; fInput.value = ''; renderFiles(); }
fInput.addEventListener('change', () => { addFiles([...fInput.files]); fInput.value = ''; });
['dragenter', 'dragover'].forEach(ev => fDrop.addEventListener(ev, e => { e.preventDefault(); fDrop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => fDrop.addEventListener(ev, e => { e.preventDefault(); fDrop.classList.remove('over'); }));
fDrop.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files) addFiles([...e.dataTransfer.files]); });
const sendFiles = () => getIntent() === 'commission' ? refFiles : [];
onLang(renderFiles);

/* the free Google Apps Script backend (backend/SETUP.md): sends the form, files included, straight to Andrés's inbox */
const useBackend = () => /^https:\/\/script\.google\.com\/macros\/s\//.test(SHOP.settings.backendUrl || '');
async function backend(body) {
  await shopReady;
  if (!useBackend()) throw new Error('nobackend');
  const r = await fetch(SHOP.settings.backendUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });   // text/plain: no CORS preflight
  return r.json();
}
const toBase64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(blob); });
/* phone photos are 4–10 MB: shrink images to 1800 px JPEG before they are uploaded (a reference does not need more) */
async function packFile(f) {
  let blob = f, name = f.name, type = f.type || 'application/octet-stream';
  if (/^image\/(jpeg|png|webp)$/.test(f.type) && window.createImageBitmap) {
    try {
      const bmp = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      const out = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
      if (out && (k < 1 || out.size < f.size)) { blob = out; name = name.replace(/\.\w+$/, '') + '.jpg'; type = 'image/jpeg'; }
    } catch (e) { /* keep the original */ }
  }
  return { name, type, size: blob.size, data: await toBase64(blob) };
}
const PACK_MAX = 12 * 1048576;
function buildMail() {
  const f = form.elements, intent = getIntent(), w = byId.get(f.work.value);
  const lines = [GREET[lang], '', f.message.value.trim(), '', '—'];
  lines.push(`${t('mail.line.from')}: ${f.name.value.trim()} <${f.email.value.trim()}>`);
  if (w && intent !== 'hello') lines.push(`${t('mail.line.work')}: ${titleOf(w)} (${yearOf(w)}) ${location.href.split('#')[0]}#/work/${w.id}`);
  if (w && isForSale(w) && intent === 'acquire') lines.push(`${t('mail.line.price')}: ${money(w.price)}`);
  if (intent === 'commission') {
    const mv = f.medium.value; if (mv) lines.push(`${t('mail.line.medium')}: ${t('work.medium.' + mv)}`);
    if (f.size.value.trim()) lines.push(`${t('mail.line.size')}: ${f.size.value.trim()}`);
    if (f.budget.value.trim()) lines.push(`${t('mail.line.budget')}: ${f.budget.value.trim()}`);
    if (f.date.value.trim()) lines.push(`${t('mail.line.date')}: ${f.date.value.trim()}`);
    if (f.reflink.value.trim()) lines.push(`${t('mail.line.refs')}: ${f.reflink.value.trim()}`);
    if (refFiles.length) lines.push(`${t('mail.line.files')}: ${refFiles.map(x => x.name).join(', ')}`);
  }
  if (intent === 'acquire') {
    lines.push(`${t('mail.line.type')}: ${t('contact.acquire.' + f.atype.value)}`);
    if (f.country.value.trim()) lines.push(`${t('mail.line.country')}: ${f.country.value.trim()}`);
  }
  let subject = t('mail.subject.' + intent); if (w && intent !== 'hello') subject += ' — ' + titleOf(w);
  return { subject, body: lines.join('\n') };
}
function validate() {
  let ok = true; const f = form.elements;
  const mark = (inp, bad, msgKey) => {
    const fld = inp.closest('.field'); fld.classList.toggle('invalid', bad);
    let er = $('.err', fld); if (bad && !er) { er = el('span', { class: 'err', role: 'alert' }); fld.appendChild(er); }
    if (er) { if (bad) er.textContent = t(msgKey); else er.remove(); }
    if (bad) ok = false;
  };
  mark(f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()), 'contact.invalid.email');
  mark(f.message, f.message.value.trim().length < 3, 'contact.invalid.message');
  return ok;
}
form.addEventListener('submit', async e => {
  e.preventDefault(); if (f_hp()) return;
  const status = $('#status'); status.className = 'status'; status.textContent = '';
  if (!validate()) { const bad = $('.invalid input, .invalid textarea', form); if (bad) bad.focus(); return; }
  const { subject, body } = buildMail();
  await shopReady;
  if (useBackend()) {
    const btn = $('#send'); btn.disabled = true; btn.textContent = t('contact.sending');
    try {
      const files = await Promise.all(sendFiles().map(packFile));
      if (files.reduce((n, f) => n + f.size, 0) > PACK_MAX) { status.textContent = t('contact.files.total'); status.classList.add('bad'); btn.disabled = false; btn.textContent = t('contact.send'); return; }
      const j = await backend({ action: 'contact', name: form.elements.name.value.trim(), email: form.elements.email.value.trim(), subject, message: body, hp: form.elements._gotcha.value, files });
      if (!j || !j.ok) throw new Error((j && j.error) || 'bad');
      status.textContent = t('contact.sent'); status.classList.add('ok'); form.reset(); clearFiles(); setIntent('hello'); $('#fallback').hidden = true;
    } catch (err) { status.textContent = t(err && err.message === 'rate' ? 'contact.rate' : 'contact.error'); status.classList.add('bad'); $('#fallback').hidden = false; }
    btn.disabled = false; btn.textContent = t('contact.send'); return;
  }
  if (CONFIG.formEndpoint) {
    const btn = $('#send'); btn.disabled = true; btn.textContent = t('contact.sending');
    try {
      const files = sendFiles(), data = { name: form.elements.name.value, email: form.elements.email.value, _subject: subject, message: body };
      let r;
      if (files.length) {
        const fd = new FormData(); Object.entries(data).forEach(([k, v]) => fd.append(k, v)); files.forEach(f => fd.append('attachment', f, f.name));
        r = await fetch(CONFIG.formEndpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: fd });
      } else r = await fetch(CONFIG.formEndpoint, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error('bad');
      status.textContent = t('contact.sent'); status.classList.add('ok'); form.reset(); clearFiles(); setIntent('hello');
    } catch (err) { status.textContent = t('contact.error'); status.classList.add('bad'); $('#fallback').hidden = false; }
    btn.disabled = false; btn.textContent = t('contact.send'); return;
  }
  const enc = s => encodeURIComponent(s.replace(/\n/g, '\r\n'));
  const href = `mailto:${EMAIL}?subject=${enc(subject)}&body=${enc(body)}`;
  $('#fallback').hidden = false;
  const fb = $('#fb-files'), files = sendFiles(); fb.hidden = !files.length;
  if (files.length) fb.replaceChildren(el('p', { text: t('contact.files.attachnow') }), el('ul', {}, files.map(f => el('li', { text: `${f.name} (${fmtSize(f.size)})` }))));
  if (href.length > 1900) toast(t('contact.help.fallback'));
  location.href = href;
});
const f_hp = () => !!form.elements._gotcha.value;
$('#copy-msg').addEventListener('click', () => { if (validate()) { const { subject, body } = buildMail(); copyText(`${subject}\n\n${body}`); } });
const mailLink = $('#email-link');
function showEmail() { const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(EMAIL); mailLink.textContent = ok ? EMAIL : ''; if (ok) mailLink.href = 'mailto:' + EMAIL; else mailLink.removeAttribute('href'); [$('#copy-email'), $('#copy-email-2')].forEach(b => { if (b) b.hidden = !ok; }); }
showEmail();
[$('#copy-email'), $('#copy-email-2')].forEach(b => b.addEventListener('click', () => copyText(EMAIL)));

/* ───────────── Collector's Circle ───────────── */
$('#circle-join').addEventListener('click', () => goContact({ intent: 'hello', message: t('circle.msg') }));

/* ───────────── init ───────────── */
function renderAll() {
  buildControls(); buildHero(); buildPano(); renderWork(); renderCV(); renderShop(); renderCircle(); fillWorkSelect(); setIntent(getIntent());
  renderViewerIfOpen();
}
applyStaticLang();
buildWorkNodes(); renderAll(); restartHero();
onLang(() => { buildControls(); buildWorkNodes(); renderAll(); });
const shopReady = loadShop();
route();
setTimeout(layoutGrid, 120);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layoutGrid(); updatePano(); });

window.AFM = { thumb, allWorks: () => WORKS, heroIds: () => SITE.heroIds, refreshShop: () => renderShop(), backend, useBackend, podProducts, shopReady, t, money, titleOf, yearOf, mediumOf, sizeOf, byId, SHOP, EMAIL, toast, copyText, goContact, openWork, closeViewer, shipFor, vatLine, get lang() { return lang; }, LOCALE, onLang, isForSale, loadShop, markPaid, visibleWorks, reduceMotion, CONFIG, thumb, large, SITE, applyData, PREVIEW };
})();

/* Create a product: pick a product for a work (fine art print, postcard, T-shirt, hoodie, tote bag, mug, numbered digital edition),
   choose the whole artwork or a detail of it, see it on the product, and pay with PayPal. The order is priced, paid and sent to the
   print partner by the free backend (backend/Code.gs): the browser never decides a price. For a detail the browser cuts the picture
   out of the best image it can read (a 4000 px "master" if the admin made one, else the website picture) and sends that small JPEG
   along with the order; the backend checks it. Loaded after shop.js, which provides the overlay (A.coShell). */
(() => {
'use strict';
const A = window.AFM; if (!A || !A.coShell) return;
const { t, money, titleOf, SHOP, byId } = A, sh = A.coShell, EU = sh.EU, el = sh.el;
const $ = (s, r = document) => r.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, kids = []) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); kids.forEach(c => n.appendChild(c)); return n; };
const MIN_DPI = 100, GOOD_DPI = 150, GREAT_DPI = 200, OUT_MAX = 4096, CUT_BYTES = 5.5e6;   // lowest dpi we allow, thresholds for the quality words, longest side of the detail image, size limit

const S = { id: null, pid: null, size: null, color: null, qty: 1, country: '', busy: false, design: 'full', cut: null, src: null, prev: '', fill: false };   // what the visitor has chosen
const prodLabel = p => (p.label && (p.label[A.lang] || p.label.en)) || t('prints.kind.' + p.kind);
const sizesOf = p => (p.sizes || []).filter(s => unitOf(p, s) > 0);
const unitOf = (p, s) => Number(s && s.price > 0 ? s.price : p.price) || 0;
const current = () => { const p = A.podProducts().find(x => x.id === S.pid); return p ? { p, size: sizesOf(p).find(s => s.key === S.size) || null, color: (p.colors || []).find(c => c.key === S.color) || null } : null; };
/* the print area in cm: the paper size for prints and postcards, otherwise the area set for the product */
const areaOf = (p, size) => size && size.w > 0 && size.h > 0 ? { w: +size.w, h: +size.h } : p.areaW > 0 && p.areaH > 0 ? { w: +p.areaW, h: +p.areaH } : null;
const cutAllowed = c => !!(c && c.p.kind !== 'digital' && c.p.cutout && areaOf(c.p, c.size));
function totals() {
  const c = current(); if (!c) return null;
  const digital = c.p.kind === 'digital', qty = digital ? 1 : S.qty, unit = unitOf(c.p, c.size);
  const ship = digital ? 0 : Math.round((Number(c.p.shipEU || 0) + Number(c.p.shipExtra || 0) * (qty - 1)) * 100) / 100;
  return { ...c, digital, qty, unit, ship, design: S.design === 'cut' && cutAllowed(c) ? 'cut' : 'full', total: Math.round((unit * qty + ship) * 100) / 100 };
}
/* a mug or bottle is printed exactly as its file (Gelato: drinkware files must match the print area), and its print area has a fixed shape:
   a work of a very different shape would sit small in it, so such a product opens on the biggest detail that fills the area (the customer can move it
   or choose the whole artwork, which is then sent on a white background of the area's shape) */
const drink = p => p.kind === 'mug';
const offShape = (p, w, a) => !!(a && w && +w.r > 0 && Math.abs(Math.log(+w.r / (a.w / a.h))) > .14);
/* a product that comes upright and landscape (the card pack) opens on the size of the same orientation as the work */
const sizeFor = (p, w) => { const ss = sizesOf(p); return (w && +w.r > 0 && ss.find(s => s.w > 0 && s.h > 0 && (s.w > s.h) === (+w.r > 1))) || ss[0] || null; };
function choose(pid) {
  const p = A.podProducts().find(x => x.id === pid); if (!p) return;
  S.pid = pid; S.size = (sizeFor(p, byId.get(S.id)) || {}).key || null; S.color = (defColor(p) || {}).key || null; S.qty = 1; S.cut = null;
  if (drink(p) && p.cutout && offShape(p, byId.get(S.id), areaOf(p, sizesOf(p)[0]))) { S.design = 'cut'; S.fill = true; }
  else if (S.fill) { S.design = 'full'; S.fill = false; }
}

/* ───────────── the picture a detail is cut from ───────────── */
function loadSource(w) {
  if (S.src && S.src.id === w.id) return S.src.p;
  const rec = { id: w.id, st: 'loading', url: '', img: null, w: 0, h: 0, kind: '' };
  rec.p = (async () => {
    let url = '';
    if (A.useBackend()) {                                                     // the sharp copy the admin made (about 4000 px), if there is one
      try {
        await A.shopReady;
        const j = await (await fetch(SHOP.settings.backendUrl + '?action=master&id=' + encodeURIComponent(w.id))).json();
        if (j && j.ok && j.b64) { const bin = atob(j.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); url = URL.createObjectURL(new Blob([u8], { type: j.mime || 'image/jpeg' })); rec.kind = 'master'; }
      } catch (e) { /* fall back to the website picture */ }
    }
    if (!url) { url = A.large(w); rec.kind = 'web'; }
    const img = new Image(); if (/^https?:/i.test(url) && !url.startsWith(location.origin)) img.crossOrigin = 'anonymous';
    img.src = url; await img.decode();
    Object.assign(rec, { url, img, w: img.naturalWidth, h: img.naturalHeight, st: 'ok' });
    return rec;
  })().catch(() => { rec.st = 'fail'; return rec; });
  if (S.src && S.src.url && S.src.url.startsWith('blob:')) URL.revokeObjectURL(S.src.url);
  S.src = rec; return rec.p;
}
/* the limits of the frame for the current source and print area (all sizes are fractions of the picture) */
function geom(c) {
  const a = areaOf(c.p, c.size), s = S.src; if (!a || !s || s.st !== 'ok') return null;
  const ar = a.w / a.h, k = s.w / s.h, max = Math.min(1, ar / k), min = Math.max(.06, (a.w / 2.54 * MIN_DPI) / s.w);
  return { a, ar, k, max, min, ok: min <= max };
}
const frameOf = g => { const f = S.cut; return { x: f.x, y: f.y, w: f.w, h: f.w * g.k / g.ar }; };
function clampCut(g) {
  const f = S.cut; f.w = Math.min(g.max, Math.max(g.min, f.w)); const h = f.w * g.k / g.ar;
  f.x = Math.min(1 - f.w, Math.max(0, f.x)); f.y = Math.min(1 - h, Math.max(0, f.y));
}
function initCut(g) {                                                         // a frame in the middle of the picture, medium zoom (the biggest one when it should fill the area)
  const w = S.fill ? g.max : g.min + (g.max - g.min) * .45; S.cut = { w, x: .5 - w / 2, y: .5 - (w * g.k / g.ar) / 2 }; clampCut(g);
}
const dpiOf = g => Math.min(OUT_MAX, Math.round(S.src.w * S.cut.w)) / (g.a.w / 2.54);
const levelOf = dpi => dpi >= GREAT_DPI ? 'great' : dpi >= GOOD_DPI ? 'good' : 'ok';
const toBase64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(blob); });
function draw(g, width) {                                                     // the chosen detail on a canvas
  const s = S.src, f = frameOf(g), outW = Math.max(1, Math.round(width)), outH = Math.max(1, Math.round(outW / g.ar));
  const cv = document.createElement('canvas'); cv.width = outW; cv.height = outH;
  const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(s.img, f.x * s.w, f.y * s.h, f.w * s.w, f.h * s.h, 0, 0, outW, outH);
  return cv;
}
async function makeCut(c) {                                                   // the image that goes with the order
  const g = geom(c); if (!g || !g.ok || !S.cut) throw new Error('cut_bad');
  const cv = draw(g, Math.min(OUT_MAX, Math.round(S.src.w * S.cut.w))); let q = .92, blob;
  for (;;) { blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', q)); if (!blob) throw new Error('cut_bad'); if (blob.size <= CUT_BYTES || q < .7) break; q -= .1; }
  if (blob.size > CUT_BYTES) throw new Error('cut_big');
  const f = frameOf(g); return { b64: await toBase64(blob), crop: { x: f.x, y: f.y, w: f.w, h: f.h } };
}
async function makeFit(c, w) {                                               // the whole work on a white background of the print area's shape (mug, bottle, card)
  const a = areaOf(c.p, c.size), s = await loadSource(w); if (!a || !s || s.st !== 'ok') throw new Error('cut_bad');
  const ar = a.w / a.h, k = s.w / s.h;
  let outW = k >= ar ? s.w : s.h * ar, outH = outW / ar; const f = Math.min(1, OUT_MAX / Math.max(outW, outH)); outW = Math.round(outW * f); outH = Math.round(outH * f);
  const dw = k >= ar ? outW : outH * k, dh = dw / k;
  const cv = document.createElement('canvas'); cv.width = outW; cv.height = outH;
  const cx = cv.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, outW, outH); cx.imageSmoothingQuality = 'high'; cx.drawImage(s.img, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
  let q = .92, blob;
  for (;;) { blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', q)); if (!blob) throw new Error('cut_bad'); if (blob.size <= CUT_BYTES || q < .7) break; q -= .1; }
  if (blob.size > CUT_BYTES) throw new Error('cut_big');
  return { b64: await toBase64(blob), crop: { x: 0, y: 0, w: 1, h: 1 } };
}
/* the back of a two-sided card (product.back): a classic postcard back with the work's title and the artist's name, address lines and a stamp box.
   Drawn in the browser at 300 dpi and sent with the order; the backend checks it like a detail (JPEG, shape, sharpness, size). */
const BACK_INK = '#2b2823', BACK_LINE = '#a7a196', ARTIST = 'Andrés Felipe Marín';
const backFonts = () => Promise.all(['italic 380 40px Fraunces', '400 20px "Plex Mono"'].map(f => document.fonts && document.fonts.load ? document.fonts.load(f).catch(() => null) : null));
function drawBack(cx, W, H, a, w) {                                       // always the classic landscape layout (W > H); an upright card gets it turned, see makeBack()
  const u = W / (Math.max(a.w, a.h) * 10), m = 10 * u;                     // u = pixels per mm; 10 mm margin (the corners are rounded 8 mm)
  cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, W, H);
  const line = (x1, y1, x2, y2, wd) => { cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.lineWidth = wd * u; cx.strokeStyle = BACK_LINE; cx.stroke(); };
  const sw = 22 * u, shh = 26 * u; cx.lineWidth = .3 * u; cx.strokeStyle = BACK_LINE; cx.strokeRect(W - m - sw, m, sw, shh);   // stamp box
  const fit = (text, font, size, max) => { let z = size; do { cx.font = font.replace('#', (z * u).toFixed(1)); z -= .2; } while (cx.measureText(text).width > max && z > 2.2); return cx.measureText(text).width <= max ? text : text.slice(0, Math.max(1, Math.floor(text.length * max / cx.measureText(text).width) - 1)) + '…'; };
  const credit = (x, y, max, align) => {
    cx.fillStyle = BACK_INK; cx.textBaseline = 'alphabetic'; cx.textAlign = align || 'left';
    const title = titleOf(w) || '', t1 = fit(title, 'italic 380 #px Fraunces, Georgia, serif', 4.6, max); cx.fillText(t1, x, y);
    const by = (ARTIST + (w.year ? ' · ' + w.year : '')).toUpperCase(), sp = 'letterSpacing' in cx;
    if (sp) cx.letterSpacing = (.35 * u).toFixed(1) + 'px';
    const t2 = fit(by, '400 #px "Plex Mono", ui-monospace, monospace', 2.3, max); cx.fillText(t2, x, y + 5.6 * u);
    if (sp) cx.letterSpacing = '0px';
  };
  const mid = W / 2; line(mid, 14 * u, mid, H - 14 * u, .3);              // message on the left, address on the right, a line between
  for (let i = 0; i < 4; i++) { const y = H * .46 + i * 11 * u; line(mid + 6 * u, y, W - m, y, .25); }
  credit(m, H - m - 6 * u, mid - m - 6 * u);
}
async function makeBack(c, w) {
  const a = areaOf(c.p, c.size); if (!a) throw new Error('cut_bad');
  await backFonts();
  const W = Math.round(a.w / 2.54 * 300), H = Math.round(a.h / 2.54 * 300), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  if (W >= H) drawBack(cv.getContext('2d'), W, H, a, w);
  else {                                                                      // upright card: the landscape back turned a quarter clockwise (its top along the card's right edge)
    const lc = document.createElement('canvas'); lc.width = H; lc.height = W; drawBack(lc.getContext('2d'), H, W, a, w);
    const cx = cv.getContext('2d'); cx.translate(W, 0); cx.rotate(Math.PI / 2); cx.drawImage(lc, 0, 0);
  }
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)); if (!blob) throw new Error('cut_bad');
  return toBase64(blob);
}
function backView(c, w) {                                                    // the back, shown beside the front in the big preview
  const a = areaOf(c.p, c.size); if (!a) return null;
  const lw = Math.max(a.w, a.h), lh = Math.min(a.w, a.h);                    // shown the way it is read: landscape
  const W = 420, H = Math.round(W * lh / lw), cv = el('canvas', { class: 'pm-back', width: W, height: H, role: 'img', 'aria-label': t('prints.back') });
  const paint = () => drawBack(cv.getContext('2d'), W, H, a, w); paint(); backFonts().then(paint);
  cv.style.aspectRatio = `${lw} / ${lh}`; cv.style.borderRadius = `${(80 / lw).toFixed(1)}% / ${(80 / lh).toFixed(1)}%`; return cv;
}
let prevTimer = 0;
function schedulePreview(view) {                                              // the detail shown on the product while the frame moves
  if (prevTimer) return;
  prevTimer = requestAnimationFrame(() => {
    prevTimer = 0; const c = current(), g = c && geom(c); if (!g || !S.cut) return;
    try { S.prev = draw(g, 480).toDataURL('image/jpeg', .82); } catch (e) { S.prev = ''; }
    if (S.prev) view.querySelectorAll('.pm-art').forEach(n => setArt(n, S.prev));
  });
}
const setArt = (n, url) => { if (n.tagName.toLowerCase() === 'image') n.setAttribute('href', url); else n.src = url; };

/* ───────────── pictures of the product ───────────── */
const TEE = { vb: '0 0 400 440', body: 'M128 24C150 46 250 46 272 24L352 60L394 136L338 162L320 130L320 408Q320 420 308 420L92 420Q80 420 80 408L80 130L62 162L6 136L48 60Z', rib: 'M128 24C150 52 250 52 272 24C262 18 240 14 200 14C160 14 138 18 128 24Z', art: [140, 104, 120, 130] };
const HOOD = { vb: '0 0 400 470', body: 'M142 50L70 92L12 326L62 344L88 214L88 440Q88 452 100 452L300 452Q312 452 312 440L312 214L338 344L388 326L330 92L258 50C240 70 160 70 142 50Z', rib: 'M140 52C128 6 272 6 260 52C246 82 154 82 140 52Z', art: [146, 118, 108, 120] };
const GOODS = {
  tote: { vb: '0 0 400 440', body: 'M64 150L336 150L352 408Q353 424 337 424L63 424Q47 424 48 408Z', handle: 'M138 152C128 28 272 28 262 152', ties: [], art: [104, 200, 192, 176] },
  mug: { vb: '0 0 400 330', body: 'M78 52L292 52L292 262Q292 286 268 286L102 286Q78 286 78 262Z', handle: 'M292 92C372 86 372 244 292 238', ties: [], art: [108, 84, 154, 170], rim: true }
};
function garment(kind, w, color) {
  const g = kind === 'hoodie' ? HOOD : TEE, hex = (color && color.hex) || '#e8e6e0', dark = lum(hex) < .35;
  const [ax, ay, aw, ah] = g.art, id = 'pg' + Math.random().toString(36).slice(2, 7);
  const root = svg('svg', { viewBox: g.vb, role: 'img', 'aria-label': prodLabel({ kind, label: null }) + ' — ' + titleOf(w), class: 'pm-garment' });
  const defs = svg('defs', {}, [
    svg('linearGradient', { id: id + 'g', x1: '0', y1: '0', x2: '1', y2: '1' }, [svg('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': dark ? '.10' : '.28' }), svg('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': dark ? '.32' : '.16' })]),
    svg('clipPath', { id: id + 'c' }, [svg('rect', { x: ax, y: ay, width: aw, height: ah })])]);
  root.appendChild(defs);
  root.appendChild(svg('path', { d: g.body, fill: hex, stroke: 'rgba(0,0,0,.35)', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }));
  root.appendChild(svg('path', { d: g.body, fill: `url(#${id}g)` }));
  root.appendChild(svg('path', { d: g.rib, fill: shade(hex, dark ? 1.25 : .86), stroke: 'rgba(0,0,0,.3)', 'stroke-width': '1.2' }));
  if (kind === 'hoodie') {
    root.appendChild(svg('path', { d: 'M122 352L278 352L298 414L102 414Z', fill: 'none', stroke: 'rgba(0,0,0,.28)', 'stroke-width': '1.5' }));
    ['M178 78L173 150', 'M222 78L227 150'].forEach(d => root.appendChild(svg('path', { d, stroke: dark ? '#d8d6d0' : '#777', 'stroke-width': '3', 'stroke-linecap': 'round', fill: 'none' })));
  }
  root.appendChild(svg('image', { class: 'pm-art', href: artOf(w), x: ax, y: ay, width: aw, height: ah, preserveAspectRatio: 'xMidYMid meet', 'clip-path': `url(#${id}c)` }));
  return root;
}
function goods(kind, w, color) {                                              // tote bag, mug (a mug is white; its colour is the handle and the inside)
  const g = GOODS[kind], accent = (color && color.hex) || (kind === 'tote' ? '#e6dcc8' : '#f1f0ec'), hex = kind === 'mug' ? '#f4f3ef' : accent, dark = lum(hex) < .35;
  const [ax, ay, aw, ah] = g.art, id = 'pg' + Math.random().toString(36).slice(2, 7);
  const root = svg('svg', { viewBox: g.vb, role: 'img', 'aria-label': prodLabel({ kind, label: null }) + ' — ' + titleOf(w), class: 'pm-garment' });
  root.appendChild(svg('defs', {}, [
    svg('linearGradient', { id: id + 'g', x1: '0', y1: '0', x2: '1', y2: '1' }, [svg('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': dark ? '.10' : '.30' }), svg('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': dark ? '.32' : '.18' })]),
    svg('clipPath', { id: id + 'c' }, [svg('rect', { x: ax, y: ay, width: aw, height: ah })])]));
  root.appendChild(svg('path', { d: g.handle, fill: 'none', stroke: kind === 'mug' ? accent : shade(hex, dark ? 1.3 : .8), 'stroke-width': kind === 'mug' ? 22 : 13, 'stroke-linecap': 'round' }));
  g.ties.forEach(d => root.appendChild(svg('path', { d, fill: 'none', stroke: shade(hex, dark ? 1.3 : .8), 'stroke-width': 10, 'stroke-linecap': 'round' })));
  root.appendChild(svg('path', { d: g.body, fill: hex, stroke: 'rgba(0,0,0,.35)', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }));
  root.appendChild(svg('path', { d: g.body, fill: `url(#${id}g)` }));
  if (g.rim) root.appendChild(svg('ellipse', { cx: 185, cy: 52, rx: 107, ry: 13, fill: kind === 'mug' ? accent : shade(hex, dark ? 1.2 : .88), stroke: 'rgba(0,0,0,.3)', 'stroke-width': '1.2' }));
  root.appendChild(svg('image', { class: 'pm-art', href: artOf(w), x: ax, y: ay, width: aw, height: ah, preserveAspectRatio: 'xMidYMid meet', 'clip-path': `url(#${id}c)` }));
  return root;
}
const lum = hex => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex); if (!m) return .8; const [r, g, b] = [1, 2, 3].map(i => parseInt(m[i], 16) / 255); return .2126 * r + .7152 * g + .0722 * b; };
const shade = (hex, f) => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex); if (!m) return hex; return '#' + [1, 2, 3].map(i => Math.max(0, Math.min(255, Math.round(parseInt(m[i], 16) * f))).toString(16).padStart(2, '0')).join(''); };
let showCut = false;                                                          // the big preview shows the chosen detail, the small cards always show the whole work
const artOf = w => showCut && S.prev ? S.prev : A.thumb(w);
let fillArt = false;                                                          // the artwork covers the print area (mug, bottle opening on the biggest detail)

/* a real photo of the product (uploaded in the admin) with the artwork placed into the print area; every photo product is drawn this way instead of the sketch */
const PH_ID = /^[\w-]{10,}$/, PH_SRC = /^assets\/img\/products\/[\w-]+\.(?:webp|jpe?g|png)$/;
// a product can have a photo uploaded in the admin (p.photo, in Google Drive) and built-in photos shipped with the site (p.photos, assets/img/products/);
// a photo that shows one colour is used for that colour only, the uploaded one wins
const builtin = p => { const k = String(p.skuTemplate || ''); return (k && (window.PRODUCT_PHOTOS || []).find(e => e && e.match && k.includes(e.match))) || null; };   // site-defaults.js
const photoList = p => p.kind === 'digital' ? [] : [p.photo, ...((builtin(p) || {}).photos || (Array.isArray(p.photos) ? p.photos : []))].filter(f => f && (PH_ID.test(f.drive || '') || PH_SRC.test(f.src || '')));
function photoFor(p, c) {
  const all = photoList(p), keys = new Set((p.colors || []).map(x => x.key));
  return all.find(f => c && f.color === c.key) || all.find(f => !f.color || !c || !keys.has(f.color)) || null;
}
const photoOn = (p, c) => !!photoFor(p, c);
const defColor = p => { const f = photoList(p).find(x => x.color); return (p.colors || []).find(c => f && c.key === f.color) || (p.colors || [])[0] || null; };   // open on a colour that has a photo
const photoAspect = p => { if (p.areaW > 0 && p.areaH > 0) return p.areaW / p.areaH; const z = (p.sizes || []).find(s => s.w > 0 && s.h > 0); return z ? z.w / z.h : 1; };
const HEX6 = /^#[\da-f]{6}$/i, rid = p => p + Math.random().toString(36).slice(2, 7);
function photoMock(p, w, mini, color) {
  const f = photoFor(p, color), pa = f.pa > 0 ? +f.pa : 1, W = 1000, H = W / pa, ar = f.ar > 0 ? +f.ar : photoAspect(p);
  const wrap = Array.isArray(f.clip) && f.clip.length === 4, cap = wrap ? 300 : 100;      // a wrap print (mug, bottle) may be wider than the photo; the clip shows the visible side
  const fw = Math.max(5, Math.min(cap, +f.w || 40)); let fh = fw * pa / ar; const fwf = fh > cap ? cap * ar / pa : fw; fh = Math.min(fh, cap);
  const fx = wrap ? Math.max(-200, Math.min(100, +f.x || 0)) : Math.max(0, Math.min(100 - fwf, +f.x || 0)), fy = wrap ? Math.max(-200, Math.min(100, +f.y || 0)) : Math.max(0, Math.min(100 - fh, +f.y || 0));
  const root = svg('svg', { viewBox: `0 0 ${W} ${H.toFixed(1)}`, role: 'img', 'aria-label': prodLabel(p) + ' — ' + titleOf(w), class: 'pm-garment pm-ph' }), defs = svg('defs', {});
  root.appendChild(defs);
  const photo = svg('image', { href: f.src ? f.src : `https://lh3.googleusercontent.com/d/${f.drive}=w${mini ? 520 : 1100}`, x: 0, y: 0, width: W, height: H.toFixed(1), preserveAspectRatio: 'xMidYMid meet' });
  const hex = color && HEX6.test(color.hex || '') ? color.hex : '';
  const tint = (bg) => {                                                   // the chosen colour laid over a neutral picture, its folds and shadows kept
    const id = rid('pt');
    defs.appendChild(svg('filter', { id, x: 0, y: 0, width: 1, height: 1, 'color-interpolation-filters': 'sRGB' }, [
      svg('feFlood', { 'flood-color': hex, result: 'c' }), svg('feBlend', { in: 'c', in2: 'SourceGraphic', mode: 'multiply', result: 'm' }), svg('feComposite', { in: 'm', in2: 'SourceAlpha', operator: 'in', result: 't' }),
      ...(bg ? [svg('feFlood', { 'flood-color': '#ffffff', result: 'w' }), svg('feMerge', {}, [svg('feMergeNode', { in: 'w' }), svg('feMergeNode', { in: 't' })])] : [])]));
    return `url(#${id})`;
  };
  if (f.tint && hex) photo.setAttribute('filter', tint(true));
  root.appendChild(photo);
  if (f.accent && hex && PH_SRC.test(f.accent)) root.appendChild(svg('image', { href: f.accent, x: 0, y: 0, width: W, height: H.toFixed(1), preserveAspectRatio: 'xMidYMid meet', filter: tint(false) }));
  const blend = f.blend === 'normal' ? 'normal' : f.blend === 'auto' ? (lum(hex || '#ffffff') > .55 ? 'multiply' : 'normal') : 'multiply';
  const ax = fx / 100 * W, ay = fy / 100 * H, aw = fwf / 100 * W, ah = fh / 100 * H, n1 = v => v.toFixed(1);
  if (!wrap) {
    const art = svg('image', { class: 'pm-art', href: artOf(w), x: n1(ax), y: n1(ay), width: n1(aw), height: n1(ah), preserveAspectRatio: fillArt ? 'xMidYMid slice' : 'xMidYMid meet' });
    if (blend === 'multiply') art.style.mixBlendMode = 'multiply';
    root.appendChild(art); return root;
  }
  // a round product (mug, bottle): the flat print is wrapped around a cylinder, so it narrows towards the sides and follows the curve of the rim;
  // only the visible half shows, drawn in thin vertical strips, with a little shading and shine on top
  const [cx, cy, cw, ch] = f.clip.map(Number), X = cx / 100 * W, Y = cy / 100 * H, R = cw / 100 * W / 2, CH = ch / 100 * H, C = X + R;
  const cv = Math.max(0, Math.min(10, +f.curve || 0)) / 100 * H, ry = Math.max(cv, .01), AC = ax + aw / 2, N = mini ? 20 : 44, cid = rid('pc'), gid = rid('pg');
  defs.appendChild(svg('clipPath', { id: cid }, [svg('path', { d: `M${n1(X)} ${n1(Y)}A${n1(R)} ${n1(ry)} 0 0 0 ${n1(X + 2 * R)} ${n1(Y)}L${n1(X + 2 * R)} ${n1(Y + CH)}A${n1(R)} ${n1(ry)} 0 0 1 ${n1(X)} ${n1(Y + CH)}Z` })]));
  defs.appendChild(svg('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: n1(X), y1: 0, x2: n1(X + 2 * R), y2: 0 }, [[0, '#000', .3], [.14, '#000', .08], [.27, '#fff', 0], [.33, '#fff', .2], [.4, '#fff', 0], [.7, '#000', 0], [.88, '#000', .1], [1, '#000', .34]]
    .map(([o, c, a]) => svg('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }))));
  const g = svg('g', { 'clip-path': `url(#${cid})` }), strips = svg('g', {}), href = artOf(w);
  if (blend === 'multiply') strips.style.mixBlendMode = 'multiply';
  for (let k = 0; k < N; k++) {
    const t0 = -Math.PI / 2 + k * Math.PI / N, t1 = t0 + Math.PI / N, d0 = C + R * Math.sin(t0), dw = R * (Math.sin(t1) - Math.sin(t0)), sw = R * Math.PI / N;
    const s0 = AC + R * t0 - ax; if (s0 + sw < 0 || s0 > aw) continue;     // this part of the circle has no print
    const over = 4, vw = sw * (dw + over) / dw, dy = cv * Math.cos((t0 + t1) / 2);
    strips.appendChild(svg('svg', { x: n1(d0), y: n1(ay + dy), width: (dw + over).toFixed(2), height: n1(ah), viewBox: `${s0.toFixed(2)} 0 ${vw.toFixed(2)} ${n1(ah)}`, preserveAspectRatio: 'none' },
      [svg('image', { class: 'pm-art', href, x: 0, y: 0, width: n1(aw), height: n1(ah), preserveAspectRatio: fillArt ? 'xMidYMid slice' : 'xMidYMid meet' })]));
  }
  g.appendChild(strips);
  // the shading covers the artwork only: where the work sits inside the print area (it keeps its own proportions), mapped onto the cylinder
  const war = showCut || fillArt ? ar : (+w.r > 0 ? +w.r : ar), pw = war > ar ? aw : ah * war, ph = war > ar ? aw / war : ah, px = ax + (aw - pw) / 2, py = ay + (ah - ph) / 2;
  const onCyl = s => C + R * Math.sin(Math.max(-Math.PI / 2, Math.min(Math.PI / 2, (s - AC) / R))), sx0 = onCyl(px), sx1 = onCyl(px + pw);
  if (sx1 - sx0 > 1) g.appendChild(svg('rect', { x: n1(sx0), y: n1(py), width: n1(sx1 - sx0), height: n1(ph + cv), fill: `url(#${gid})` }));
  root.appendChild(g); return root;
}

function mockup(w, c, mini) {
  showCut = !mini && S.design === 'cut' && !!S.prev && cutAllowed(c);
  fillArt = !showCut && drink(c.p) && !!c.p.cutout && offShape(c.p, w, areaOf(c.p, c.size)) && (mini || S.design === 'cut');   // small cards and the moment before the detail is ready
  const box = el('div', { class: 'pm pm-' + c.p.kind + (mini ? ' pm-mini' : '') });
  const img = () => el('img', { class: 'pm-art', src: artOf(w), alt: '', draggable: 'false' });
  if (photoOn(c.p, c.color)) { box.appendChild(photoMock(c.p, w, mini, c.color)); }
  else if (c.p.kind === 'tee' || c.p.kind === 'hoodie') { box.appendChild(garment(c.p.kind, w, c.color)); }
  else if (GOODS[c.p.kind]) { box.appendChild(goods(c.p.kind, w, c.color)); }
  else if (c.p.kind === 'postcard') {
    const s = c.size, sw = s && s.w > 0 ? +s.w : 14.8, shh = s && s.h > 0 ? +s.h : 10.5, r = c.p.back ? `;border-radius:${(80 / sw).toFixed(1)}% / ${(80 / shh).toFixed(1)}%` : '';
    box.appendChild(el('div', { class: 'pm-card' + (c.p.back ? ' pm-card2' : ''), style: `aspect-ratio:${sw} / ${shh}${r}` }, img()));
    if (c.p.back && !mini) { const b = backView(c, w); if (b) { box.classList.add('pm-two'); if (sw > shh) box.classList.add('pm-land'); box.appendChild(b); } }
  } else if (c.p.kind === 'digital') {
    box.appendChild(el('div', { class: 'pm-screen' }, [img(), el('span', { class: 'pm-badge mono', text: 'Nº 1' })]));
  } else {
    // a print on a wall (also the look of any new kind of paper product); the paper grows with the chosen size, the artwork keeps its own proportions with a white margin
    const all = (c.p.sizes || []).filter(s => s.w && s.h), maxH = Math.max(...all.map(s => s.h), 1), s = c.size && c.size.w ? c.size : all[0] || { w: 21, h: 29.7 };
    const ph = 30 + 58 * (s.h / maxH);
    box.appendChild(el('div', { class: 'pm-paper', style: `height:${ph.toFixed(1)}%;aspect-ratio:${s.w} / ${s.h}` }, img()));
    if (!mini) box.appendChild(el('span', { class: 'pm-size mono', text: s.label || s.key }));
  }
  showCut = false; fillArt = false; return box;
}

/* ───────────── the panel ───────────── */
let panel = null;
const landscape = p => { const z = (p.sizes || []).find(s => s.w > 0 && s.h > 0); return z ? z.w > z.h : p.areaW > p.areaH; };
const fits = (p, w) => p.kind !== 'print' || !(+w.r > 0) || landscape(p) === (+w.r > 1);         // a landscape work opens on the landscape print, an upright one on the portrait print
function open(id, pid) {
  const w = byId.get(id), prods = A.podProducts(); if (!w || !prods.length) return;
  if (S.id !== id || !prods.some(p => p.id === S.pid)) { S.id = id; S.design = 'full'; S.prev = ''; choose((prods.find(p => fits(p, w)) || prods[0]).id); }
  if (pid && pid !== S.pid && prods.some(p => p.id === pid)) choose(pid);
  S.busy = false;
  sh.open(body => render(body, w), { wide: true });
  loadSource(w).then(() => { if (panel && panel.w === w && !S.busy && !sh.el.hidden && panel.refresh) panel.refresh(); });
}
function render(body, w) {
  panel = { w, body };
  body.innerHTML = '';
  $('#co-title').textContent = t('prints.title');
  const cur = el('div', { class: 'pr' });
  const view = el('div', { class: 'pr-view' }), form = el('div', { class: 'pr-form' });
  cur.append(view, form); body.appendChild(cur);

  const other = el('button', { type: 'button', class: 'link-btn pr-other', text: t('prints.pick.change') }); other.addEventListener('click', () => { if (!S.busy) pickWork(S.pid); });
  form.appendChild(el('div', {}, [el('h3', { class: 'pr-work', text: titleOf(w) }), other, el('p', { class: 'dim', text: t('prints.lede') })]));
  const chipsBox = el('div', { class: 'pr-block' }), design = el('div', { class: 'pr-block pr-design' }), dyn = el('div', { class: 'pr-dyn' }), foot = el('div', { class: 'pr-foot' });
  form.append(chipsBox, design, dyn, foot);

  const prods = A.podProducts();
  chipsBox.appendChild(el('span', { class: 'lbl', text: t('prints.product') }));
  const pg = el('div', { class: 'pr-cards', role: 'radiogroup', 'aria-label': t('prints.product') });
  prods.forEach(p => {
    const first = { p, size: sizeFor(p, w), color: defColor(p) };
    const lowest = Math.min(...(sizesOf(p).length ? sizesOf(p).map(s => unitOf(p, s)) : [unitOf(p)]));
    const b = el('button', { type: 'button', class: 'pr-card', role: 'radio', 'aria-checked': String(p.id === S.pid) }, [mockup(w, first, true), el('span', { class: 'pr-card-t', text: prodLabel(p) }), el('span', { class: 'pr-card-p', text: t('prints.from', { price: money(lowest) }) })]);
    b.addEventListener('click', () => { if (S.busy) return; choose(p.id); refresh(); }); pg.appendChild(b);
  });
  chipsBox.appendChild(pg);

  const note = el('p', { class: 'fine' }), mock = el('p', { class: 'fine pr-mock', text: t('prints.mock.note') });
  const sum = el('dl', { class: 'co-sum' });
  const flow = el('div', { class: 'co-flow' });
  const linkEl = (key, label) => `<a href="${sh.LEGAL(key)}" target="_blank" rel="noopener">${label}</a>`;
  const c1 = el('label', { class: 'check' }, [el('input', { type: 'checkbox', id: 'pr-c1' }), el('span', { html: t('checkout.accept.terms', { link: linkEl('terms', t('checkout.link.terms')) }) })]);
  const c2 = el('label', { class: 'check' }, [el('input', { type: 'checkbox', id: 'pr-c2' }), el('span', { html: t('checkout.accept.privacy', { privacy: linkEl('privacy', t('checkout.link.privacy')), withdrawal: linkEl('withdrawal', t('checkout.link.withdrawal')) }) })]);
  const c3 = el('label', { class: 'check', hidden: '' }, [el('input', { type: 'checkbox', id: 'pr-c3' }), el('span', { text: t('prints.digital.consent') })]);
  const c4 = el('label', { class: 'check', hidden: '' }, [el('input', { type: 'checkbox', id: 'pr-c4' }), el('span', { text: t('prints.cut.consent') })]);
  const go = el('button', { type: 'button', class: 'btn btn-primary co-go', id: 'pr-go', disabled: '' });
  const pp = el('div', { id: 'pr-pp', class: 'co-pp' }), status = el('p', { class: 'co-status', id: 'pr-status', role: 'status', 'aria-live': 'polite' });
  flow.append(c1, c2, c3, c4, el('p', { class: 'fine', text: t('checkout.paypal.note') }), go, pp, status);
  foot.append(note, sum, flow, mock);

  const cutOn = () => { const tt = totals(); return !!tt && tt.design === 'cut'; };
  const cutReady = () => { const c = current(), g = c && geom(c); return !!(g && g.ok && S.cut); };
  const sync = () => { const tt = current(), d = tt && tt.p.kind === 'digital'; go.disabled = S.busy || !(c1.querySelector('input').checked && c2.querySelector('input').checked && (!d || c3.querySelector('input').checked) && (!cutOn() || (c4.querySelector('input').checked && cutReady())) && (d || EU.includes(S.country))); };
  [c1, c2, c3, c4].forEach(c => c.addEventListener('change', sync));

  /* the frame over the picture: drag it, zoom with the slider, arrow keys and +/- also work */
  function cropper(g) {
    const s = S.src, box = el('div', { class: 'cr' });
    const stage = el('div', { class: 'cr-stage', style: `aspect-ratio:${s.w} / ${s.h};width:min(100%,${Math.round(340 * s.w / s.h)}px)`, tabindex: '0', role: 'group', 'aria-label': t('prints.cut.label') });
    const im = el('img', { src: s.url, alt: '', draggable: 'false' }), frame = el('div', { class: 'cr-frame' });
    stage.append(im, frame);
    const q = el('p', { class: 'cr-q', role: 'status' }), zoom = el('input', { type: 'range', min: '0', max: '100', step: '1', 'aria-label': t('prints.cut.zoom') });
    const place = () => {
      clampCut(g); const f = frameOf(g);
      frame.style.cssText = `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%`;
      zoom.value = g.max > g.min ? String(Math.round((g.max - f.w) / (g.max - g.min) * 100)) : '0';
      const dpi = dpiOf(g); q.className = 'cr-q q-' + levelOf(dpi); q.textContent = t('prints.cut.q.' + levelOf(dpi), { dpi: Math.round(dpi) });
      schedulePreview(view);
    };
    const resize = v => { const f = S.cut, h0 = f.w * g.k / g.ar, cx = f.x + f.w / 2, cy = f.y + h0 / 2; f.w = g.max - (g.max - g.min) * v; const h = f.w * g.k / g.ar; f.x = cx - f.w / 2; f.y = cy - h / 2; place(); };
    zoom.disabled = !(g.max - g.min > .01);
    zoom.addEventListener('input', () => resize(+zoom.value / 100));
    frame.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); frame.setPointerCapture(e.pointerId); stage.classList.add('drag');
      const r = stage.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, x0 = S.cut.x, y0 = S.cut.y;
      const move = ev => { S.cut.x = x0 + (ev.clientX - sx) / r.width; S.cut.y = y0 + (ev.clientY - sy) / r.height; place(); };
      const up = () => { stage.classList.remove('drag'); frame.removeEventListener('pointermove', move); frame.removeEventListener('pointerup', up); frame.removeEventListener('pointercancel', up); };
      frame.addEventListener('pointermove', move); frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up);
    });
    stage.addEventListener('pointerdown', e => {                              // a tap outside the frame puts it there
      if (e.target === frame) return; const r = stage.getBoundingClientRect(), f = frameOf(g);
      S.cut.x = (e.clientX - r.left) / r.width - f.w / 2; S.cut.y = (e.clientY - r.top) / r.height - f.h / 2; place();
    });
    stage.addEventListener('keydown', e => {
      const st = e.shiftKey ? .1 : .02, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
      if (d) { e.preventDefault(); S.cut.x += d[0] * S.cut.w * 2; S.cut.y += d[1] * S.cut.w * 2; place(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); resize(Math.min(1, +zoom.value / 100 + .06)); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); resize(Math.max(0, +zoom.value / 100 - .06)); }
    });
    box.append(stage, el('label', { class: 'cr-zoom' }, [el('span', { class: 'lbl', text: t('prints.cut.zoom') }), zoom]), q, el('p', { class: 'fine', text: t('prints.cut.help') }));
    place(); return box;
  }

  function refresh() {
    const tt = totals(); if (!tt) return;
    [...pg.children].forEach((b, i) => b.setAttribute('aria-checked', String(prods[i].id === S.pid)));
    const g = cutAllowed(tt) ? geom(tt) : null;
    if (S.design === 'cut' && (!cutAllowed(tt) || (g && !g.ok) || (S.src && S.src.st === 'fail'))) S.design = 'full';   // a detail that cannot be made well is not offered
    if (S.design === 'cut' && g && g.ok && !S.cut) initCut(g);
    if (S.design === 'cut' && g && g.ok && S.cut) clampCut(g);
    view.replaceChildren(mockup(w, tt));
    if (S.design === 'cut' && g && g.ok) schedulePreview(view);
    /* design: the whole artwork or a detail of it */
    design.innerHTML = '';
    if (cutAllowed(tt)) {
      const loading = S.src && S.src.st === 'loading', failed = S.src && S.src.st === 'fail', tooSmall = g && !g.ok;
      design.appendChild(el('span', { class: 'lbl', text: t('prints.design') }));
      const grp = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': t('prints.design') });
      [['full', t('prints.design.full'), false], ['cut', t('prints.design.cut'), !!(failed || tooSmall)]].forEach(([k, label, off]) => {
        const b = el('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(S.design === k && !(k === 'cut' && off)), text: label }); if (off) b.disabled = true;
        b.addEventListener('click', () => { if (S.busy) return; S.design = k; S.fill = false; if (k === 'cut') S.cut = null; refresh(); }); grp.appendChild(b);
      });
      design.appendChild(grp);
      if (failed) design.appendChild(el('p', { class: 'fine', text: t('prints.cut.fail') }));
      else if (tooSmall) design.appendChild(el('p', { class: 'fine', text: t('prints.cut.small') }));
      else if (S.design === 'cut') {
        if (loading || !g) design.appendChild(el('p', { class: 'fine', text: t('prints.cut.loading') }));
        else design.appendChild(cropper(g));
      }
    }
    dyn.innerHTML = '';
    if (sizesOf(tt.p).length) {
      const gs = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': t('prints.size') });
      sizesOf(tt.p).forEach(s => { const b = el('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(s.key === S.size), text: tt.p.kind === 'tee' || tt.p.kind === 'hoodie' ? (s.label || s.key) : `${s.label || s.key}${unitOf(tt.p, s) ? ' · ' + money(unitOf(tt.p, s)) : ''}` }); b.addEventListener('click', () => { if (S.busy) return; S.size = s.key; if (S.cut) S.cut = null; refresh(); }); gs.appendChild(b); });
      dyn.appendChild(el('div', { class: 'pr-block' }, [el('span', { class: 'lbl', text: t('prints.size') }), gs]));
    }
    if ((tt.p.colors || []).length) {
      const gc = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': t('prints.color') });
      tt.p.colors.forEach(cl => { const b = el('button', { type: 'button', class: 'sw', role: 'radio', 'aria-checked': String(cl.key === S.color), title: cl.label || cl.key, 'aria-label': cl.label || cl.key, style: `--hex:${/^#[\da-f]{3,8}$/i.test(cl.hex) ? cl.hex : '#999'}` }); b.addEventListener('click', () => { if (S.busy) return; S.color = cl.key; refresh(); }); gc.appendChild(b); });
      dyn.appendChild(el('div', { class: 'pr-block' }, [el('span', { class: 'lbl', text: `${t('prints.color')}: ${tt.color ? (tt.color.label || tt.color.key) : ''}` }), gc]));
    }
    if (!tt.digital) {
      const q = el('select', { id: 'pr-qty' }); for (let i = 1; i <= 5; i++) q.appendChild(el('option', { value: i, text: String(i) })); q.value = S.qty;
      q.addEventListener('change', () => { S.qty = +q.value; refresh(); });
      const sel = el('select', { id: 'pr-country' }); sel.appendChild(el('option', { value: '', text: '—' }));
      EU.map(cc => [cc, sh.regionName(cc)]).sort((a, b) => a[1].localeCompare(b[1], A.lang)).forEach(([cc, n]) => sel.appendChild(el('option', { value: cc, text: n })));
      sel.appendChild(el('option', { value: 'OTHER', text: t('checkout.country.other') })); sel.value = S.country || '';
      sel.addEventListener('change', () => { S.country = sel.value; refresh(); });
      dyn.appendChild(el('div', { class: 'row2' }, [el('label', { class: 'field' }, [el('span', { class: 'lbl', text: t('prints.qty') }), q]), el('label', { class: 'field' }, [el('span', { class: 'lbl', text: t('checkout.country') }), sel])]));
      if (S.country === 'OTHER') dyn.appendChild(el('p', { class: 'co-other', text: t('checkout.other.note') }));
    }
    const cur2 = SHOP.settings.currency || 'EUR', now = totals();
    note.textContent = now.digital ? t('prints.digital.note') : now.p.days ? t('prints.delivery.days', { days: now.p.days }) : t('prints.delivery', { delivery: SHOP.settings.podDelivery || '' });
    sum.replaceChildren(
      el('div', {}, [el('dt', { text: `${prodLabel(now.p)}${now.size ? ' · ' + (now.size.label || now.size.key) : ''}${now.color ? ' · ' + (now.color.label || now.color.key) : ''}${now.design === 'cut' ? ' · ' + t('prints.design.cut.short') : ''}${now.qty > 1 ? ' × ' + now.qty : ''}` }), el('dd', { text: money(now.unit * now.qty) })]),
      ...(now.digital ? [] : [el('div', {}, [el('dt', { text: t('checkout.shipping') }), el('dd', { text: now.ship === 0 ? '0 ' + (cur2 === 'EUR' ? '€' : cur2) : money(now.ship) })])]),
      el('div', { class: 'tot' }, [el('dt', { text: t('checkout.total') }), el('dd', { text: money(now.total) })]));
    c3.hidden = !now.digital; c4.hidden = now.design !== 'cut';
    const physOk = now.digital || EU.includes(S.country);
    flow.hidden = !physOk;
    go.textContent = t('checkout.continue', { total: money(now.total) });
    sync();
  }
  panel.refresh = refresh;
  go.addEventListener('click', () => pay(w, go, pp, status, [c1, c2, c3, c4], form));
  refresh();
}

/* ───────────── payment ───────────── */
async function pay(w, go, pp, status, checks, form) {
  const tt = totals(); if (!tt) return;
  const cur = SHOP.settings.currency || 'EUR';
  S.busy = true; go.hidden = true; form.classList.add('pr-busy'); form.querySelectorAll('button.chip, button.sw, button.pr-card, select, input').forEach(n => { n.disabled = true; });
  status.className = 'co-status'; status.textContent = t('checkout.loading');
  let lastErr = '';
  const bad = (msg) => { status.className = 'co-status bad'; status.textContent = msg; };
  const cutErr = e => /^cut_/.test(e || '');
  try {
    const paypal = await sh.loadSdk(); status.textContent = '';
    paypal.Buttons({
      style: { layout: 'vertical', shape: 'pill', label: 'buynow' },
      createOrder: async () => {
        const body = { action: 'create', workId: w.id, productId: tt.p.id, size: tt.size ? tt.size.key : '', color: tt.color ? tt.color.key : '', qty: tt.qty, title: titleOf(w), lang: A.lang };
        if (tt.design === 'cut') {
          status.className = 'co-status'; status.textContent = t('prints.cut.preparing');
          try { const c = await makeCut(tt); body.design = 'cut'; body.cut = c.b64; body.crop = c.crop; } catch (e) { lastErr = 'cut_bad'; throw e; }
          status.textContent = '';
        } else if ((drink(tt.p) || tt.p.back) && tt.p.cutout && areaOf(tt.p, tt.size)) {    // the whole work, sent in the exact shape of the print area (mug, bottle, card)
          status.className = 'co-status'; status.textContent = t('prints.cut.preparing');
          try { const c = await makeFit(tt, w); body.design = 'cut'; body.cut = c.b64; body.crop = c.crop; } catch (e) { lastErr = 'cut_bad'; throw e; }
          status.textContent = '';
        }
        if (tt.p.back) { try { body.back = await makeBack(tt, w); } catch (e) { lastErr = 'cut_bad'; throw e; } }
        const j = await A.backend(body);
        if (!j || !j.ok) { lastErr = (j && j.error) || 'bad'; throw new Error(lastErr); }
        if (Number(j.total).toFixed(2) !== tt.total.toFixed(2) || j.currency !== cur) { lastErr = 'price_changed'; throw new Error(lastErr); }   // what the server charges must be what is shown
        return j.orderId;
      },
      onShippingChange: (data, actions) => {
        const cc = data && data.shipping_address && data.shipping_address.country_code;
        if (!tt.digital && cc && !EU.includes(cc)) return actions.reject();
        return actions.resolve ? actions.resolve() : undefined;
      },
      onApprove: async data => {
        status.className = 'co-status'; status.textContent = t('prints.processing');
        try {
          const j = await A.backend({ action: 'capture', orderId: data.orderID });
          if (!j || !j.ok) { const e = (j && j.error) || ''; return bad(e === 'price_changed' ? t('checkout.mismatch') : e === 'not_eu' ? t('checkout.badcountry') : e === 'sold_out' ? t('prints.soldout') : cutErr(e) ? t('prints.err.cut') : t('prints.err.maybe')); }
          done(w, j, tt.digital);
        } catch (e) { bad(t('prints.err.maybe')); }
      },
      onCancel: () => { status.className = 'co-status'; status.textContent = t('checkout.cancelled'); },
      onError: () => { bad(lastErr === 'sold_out' ? t('prints.soldout') : lastErr === 'price_changed' ? t('checkout.mismatch') : cutErr(lastErr) ? t('prints.err.cut') : t('checkout.failed')); }
    }).render('#pr-pp');
  } catch (e) { bad(t('checkout.error')); S.busy = false; go.hidden = false; form.classList.remove('pr-busy'); form.querySelectorAll('button.chip, button.sw, button.pr-card, select, input').forEach(n => { n.disabled = false; }); }
}
function done(w, j, digital) {
  const b = panel.body; b.innerHTML = '';
  b.appendChild(el('h3', { class: 'co-ok', text: t('checkout.success.title') }));
  b.appendChild(el('p', { text: t(digital ? 'prints.success.digital' : 'prints.success.text') }));
  b.appendChild(el('p', { class: 'mono', text: `${t('checkout.success.ref')}: ${j.ref || ''}${j.code ? ' · ' + j.code : ''}` }));
  const c = el('button', { type: 'button', class: 'btn btn-primary', text: t('checkout.close') }); c.addEventListener('click', sh.close);
  b.appendChild(el('div', { class: 'co-actions' }, c)); S.busy = false; panel = null;
}

/* product first: choose the work that goes on it, then the usual steps (whole artwork or a detail, preview, order) */
function pickWork(pid) {
  const p = A.podProducts().find(x => x.id === pid), all = A.allWorks().filter(w => w.prints);
  if (!p || !all.length) return;
  const works = [...all.filter(w => fits(p, w)), ...all.filter(w => !fits(p, w))];   // works of the print's shape first
  sh.open(body => {
    body.innerHTML = ''; panel = null;
    $('#co-title').textContent = t('prints.pick.title');
    const q = el('input', { type: 'search', class: 'pr-pick-q', placeholder: t('prints.pick.search'), 'aria-label': t('prints.pick.search') });
    const grid = el('div', { class: 'pr-pick', role: 'list' });
    const draw = () => {
      const s = q.value.trim().toLowerCase(); grid.replaceChildren();
      works.filter(w => !s || titleOf(w).toLowerCase().includes(s) || String(w.year || '').includes(s)).forEach(w => {
        const b = el('button', { type: 'button', class: 'pr-pick-w', role: 'listitem' }, [el('img', { src: A.thumb(w), alt: '', loading: 'lazy', decoding: 'async' }), el('span', { text: titleOf(w) })]);
        b.addEventListener('click', () => open(w.id, pid)); grid.appendChild(b);
      });
    };
    q.addEventListener('input', draw);
    body.append(el('p', { class: 'dim', text: t('prints.pick.lede', { product: prodLabel(p) }) }), q, grid); draw();
  }, { wide: true });
}

/* the shop section: every product once, each with a different work on it; a click opens that work with that product chosen */
function showcase(box) {
  if (!box) return;
  const grid = box.querySelector('.pod-show-grid'), prods = A.podProducts().filter(p => p.kind !== 'digital');
  const works = A.allWorks().filter(w => w.prints), hero = (A.heroIds() || []).map(id => works.find(w => w.id === id)).filter(Boolean);
  const pool = [...new Set([...hero, ...works])];
  box.hidden = !(SHOP.podReady && prods.length && pool.length);
  if (box.hidden || !grid) return;
  grid.replaceChildren();
  const covers = new Set(prods.map(p => !p.photo && ((builtin(p) || {}).cover || {}).work).filter(Boolean)), free = pool.filter(w => !covers.has(w.id));
  const pick = free.length ? free : pool; let k = 0;                          // the drawn examples use works the cover photos don't show
  const used = new Set();
  prods.forEach(p => {
    const w = pick.find(x => !used.has(x.id) && fits(p, x)) || pick[k % pick.length]; k++; used.add(w.id);
    const first = { p, size: sizeFor(p, w), color: defColor(p) };
    const lowest = Math.min(...(sizesOf(p).length ? sizesOf(p).map(s => unitOf(p, s)) : [unitOf(p)]));
    const cv = !p.photo && (builtin(p) || {}).cover, cw = cv && PH_SRC.test(cv.src || '') ? A.allWorks().find(x => x.id === cv.work) : null;   // a finished example photo, when there is one
    const pic = cw ? el('div', { class: 'pm pm-mini pm-cover' }, el('img', { src: cv.src, alt: prodLabel(p) + ' — ' + titleOf(cw), loading: 'lazy', decoding: 'async' })) : mockup(w, first, true);
    const b = el('button', { type: 'button', class: 'pr-card pod-show-card' }, [pic, el('span', { class: 'pr-card-t', text: prodLabel(p) }), el('span', { class: 'pr-card-p', text: t('prints.from', { price: money(lowest) }) }), el('span', { class: 'pod-show-ex', text: t('prints.show.example', { title: titleOf(cw || w) }) })]);
    b.addEventListener('click', () => pickWork(p.id));
    grid.appendChild(b);
  });
}

A.prints = { open, showcase, pickWork };
if (A.refreshShop) A.refreshShop();                                          // the data may have arrived before this file
A.onLang(() => { if (panel && !sh.el.hidden && panel.body.querySelector('.pr') && !$('#pr-pp .paypal-buttons') && !S.busy) render(panel.body, panel.w); });
})();

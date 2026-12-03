/* Carousel view: the works hang on the inside of a curved gallery wall. Drag, ← →, the buttons, the slider or a
   sideways scroll walk you round; clicking a painting opens the normal viewer. Plain CSS 3D, no libraries. */
(() => {
'use strict';
const A = window.AFM; if (!A) return;
const $ = (s, r = document) => r.querySelector(s);
const root = $('#carousel'); if (!root) return;
const stage = $('#car-stage'), ring = $('#car-ring');
const kick = $('#car-kick'), titleEl = $('#car-title'), metaEl = $('#car-meta'), priceEl = $('#car-price'), lookBtn = $('#car-look');
const countEl = $('#car-count'), range = $('#car-range'), live = $('#car-live');
const t = A.t, reduce = A.reduceMotion;

/* world units (≈ px at the focused painting when zoom = 1) */
const GAP = 170;
const CAM = .3;                                   // how far in front of the ring centre the camera stands (× radius)
const TH = 0.95;                                  // paintings further round than this (rad) are not drawn
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let items = [], sig = '', L = 1, R = 1500, k = .7, cz = 0, pp = 900;
let u = 0, vel = 0, snapT = null, dragging = false, focus = -1;
let raf = 0, last = 0, inView = true, suppressClick = 0, liveT = 0;

const thumbUrl = w => `assets/img/works/thumb/${w.id}.webp`;
const wrap = d => d - L * Math.round(d / L);

/* ───────────── build ───────────── */
function pick() {
  const vis = A.visibleWorks();
  const fit = vis.filter(w => w.wcm && w.hcm && w.wcm <= 260 && w.hcm <= 260);   // the 10 m panorama has its own section
  return fit.length ? fit : vis;
}
function build(list) {
  ring.innerHTML = ''; items = [];
  const ms = list.map(w => Math.max(w.wcm || 50, w.hcm || 50)).sort((a, b) => a - b);
  const med = ms[Math.floor(ms.length / 2)] || 50;
  let acc = 0;
  list.forEach((w, i) => {
    const wc = w.wcm || 50, hc = w.hcm || 50, m = Math.max(wc, hc);
    const target = clamp(Math.pow(m / med, .35) * 330, 270, 420);     // bigger works hang a little bigger, never absurdly so
    const aw = Math.round(wc >= hc ? target : target * wc / hc), ah = Math.round(wc >= hc ? target * hc / wc : target);
    const sw = aw + GAP;
    const el = document.createElement('div'); el.className = 'cs'; el.style.display = 'none';
    el.style.setProperty('--sw', sw + 'px'); el.style.setProperty('--aw', aw + 'px'); el.style.setProperty('--ah', ah + 'px');
    el.style.setProperty('--c', w.c || '#555');
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cs-art' + (w.cat === 'painting' ? '' : ' paper'); btn.tabIndex = -1;
    const frame = document.createElement('span'); frame.className = 'cs-frame';
    const img = document.createElement('img'); img.alt = ''; img.draggable = false; img.decoding = 'async';
    frame.appendChild(img); btn.appendChild(frame);
    const plaque = document.createElement('span'); plaque.className = 'cs-plaque';
    const pb = document.createElement('b'), pi = document.createElement('i'); plaque.append(pb, pi);
    el.append(btn, plaque); ring.appendChild(el);
    btn.addEventListener('click', () => { if (performance.now() < suppressClick) return; A.openWork(w.id); });
    items.push({ i, w, aw, ah, sw, p: acc + sw / 2, el, btn, img, pb, pi, vis: false, src: false, d: 0 });
    acc += sw;
  });
  L = acc || 1;
  R = clamp(L / (2 * Math.PI), 900, 1500);
  labels();
  range.max = String(Math.max(0, items.length - 1));
  range.disabled = items.length < 2;
}
function labels() {
  items.forEach(it => {
    it.pb.textContent = A.titleOf(it.w); it.pi.textContent = A.yearOf(it.w) || '';
    it.btn.setAttribute('aria-label', [A.titleOf(it.w), A.yearOf(it.w), A.mediumOf(it.w)].filter(Boolean).join(', '));
  });
  kick.textContent = t('car.walking'); lookBtn.querySelector('span').textContent = t('car.look');
  updateCaption();
}

/* ───────────── geometry ───────────── */
function layout() {
  const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
  k = Math.min(.64 * H / 440, (W < 700 ? .74 : .56) * W / 440);                     // screen px per world unit at the focused painting
  const E = -CAM * R;                                             // camera sits CAM·R in front of the ring centre, towards the focused wall
  const dist = R + E, P = k * dist, c = P - E;                    // perspective distance, ring centre depth
  pp = P; cz = c;                                                         // kept out of the ring itself: an element behind the camera plane is not drawn
  render();
}

/* ───────────── render ───────────── */
function render() {
  let best = 0, bd = Infinity;
  for (const it of items) {
    const d = wrap(it.p - u), th = d / R, a = Math.abs(th);
    it.d = d;
    if (Math.abs(d) < bd) { bd = Math.abs(d); best = it.i; }
    if (!it.src && a < 1.5) { it.src = true; it.img.src = thumbUrl(it.w); }   // start loading a little before a painting comes into view
    const vis = a < TH;
    if (vis !== it.vis) { it.vis = vis; it.el.style.display = vis ? '' : 'none'; }
    if (!vis) continue;
    it.el.style.zIndex = String(Math.round((1 - a / TH) * 1000));
    it.el.style.transform = `perspective(${pp.toFixed(1)}px) translateZ(${cz.toFixed(1)}px) rotateY(${(-th).toFixed(4)}rad) translateZ(${-R}px)`;
    it.el.style.setProperty('--f', Math.max(0, 1 - a / .62).toFixed(3));
  }
  setFocus(best);
}
function setFocus(i) {
  if (i === focus || !items[i]) return;
  if (items[focus]) items[focus].btn.tabIndex = -1;
  focus = i; items[i].btn.tabIndex = 0;
  updateCaption();
}
function updateCaption() {
  const it = items[focus]; if (!it) return;
  const w = it.w;
  titleEl.textContent = A.titleOf(w);
  metaEl.textContent = [A.yearOf(w), A.mediumOf(w), A.sizeOf(w)].filter(Boolean).join(' · ');
  priceEl.textContent = A.isForSale(w) ? A.money(w.price) : ''; priceEl.hidden = !priceEl.textContent;
  countEl.textContent = `${String(focus + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
  if (+range.value !== focus) range.value = String(focus);
  clearTimeout(liveT); liveT = setTimeout(() => { live.textContent = `${titleEl.textContent}, ${metaEl.textContent}`; }, 600);
}

/* ───────────── motion ───────────── */
function nearestDelta() { let b = 0, bd = Infinity; for (const it of items) { const d = wrap(it.p - u); if (Math.abs(d) < bd) { bd = Math.abs(d); b = d; } } return b; }
function request() { if (!raf && inView && !root.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
function tick(ts) {
  raf = 0;
  const dt = Math.min(.05, Math.max(.001, (ts - last) / 1000)); last = ts;
  let moving = dragging;
  if (!dragging) {
    if (Math.abs(vel) > 40 && !reduce) { u += vel * dt; vel *= Math.exp(-dt * 3.4); snapT = null; moving = true; }
    else {
      vel = 0; if (snapT === null) snapT = u + nearestDelta();
      const diff = snapT - u;
      if (Math.abs(diff) > .3) { u += diff * (1 - Math.exp(-dt * (reduce ? 80 : 6))); moving = true; } else { u = snapT; snapT = null; }
    }
  }
  render();
  if (moving) { raf = requestAnimationFrame(tick); }
}
function goTo(i) { if (!items.length) return; i = (i % items.length + items.length) % items.length; snapT = u + wrap(items[i].p - u); vel = 0; request(); }
const step = dir => goTo((focus < 0 ? 0 : focus) + dir);

/* ───────────── input ───────────── */
let down = null;
stage.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.target.closest('.car-ui')) return;
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, lt: e.timeStamp, v: 0 };
});
stage.addEventListener('pointermove', e => {
  if (!down || e.pointerId !== down.id) return;
  if (!dragging) {
    const ax = Math.abs(e.clientX - down.x), ay = Math.abs(e.clientY - down.y);
    if (ax < 7 || ax < ay) return;
    dragging = true; vel = 0; snapT = null; stage.classList.add('drag'); try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    request();
  }
  const dx = e.clientX - down.lx, dt = (e.timeStamp - down.lt) / 1000;
  u -= dx / k;
  if (dt > 0) down.v = .75 * down.v + .25 * (-dx / k / dt);
  down.lx = e.clientX; down.lt = e.timeStamp;
});
const endDrag = e => {
  if (!down || (e && e.pointerId !== down.id)) return;
  if (dragging) { dragging = false; stage.classList.remove('drag'); vel = clamp(down.v, -5000, 5000); suppressClick = performance.now() + 120; request(); }
  down = null;
};
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('wheel', e => {
  if (e.ctrlKey) return;
  const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);   // sideways scroll walks; plain vertical scroll still scrolls the page
  if (!dx) return;
  e.preventDefault(); vel = clamp(vel + dx * 7, -4500, 4500); snapT = null; request();
}, { passive: false });
stage.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const key = e.key;
  if (key === 'ArrowRight') { step(1); e.preventDefault(); }
  else if (key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  else if (key === 'Home') { goTo(0); e.preventDefault(); }
  else if (key === 'End') { goTo(items.length - 1); e.preventDefault(); }
  else if (key === 'Enter' && e.target === stage && items[focus]) { A.openWork(items[focus].w.id); e.preventDefault(); }
});
$('#car-prev').addEventListener('click', () => step(-1));
$('#car-next').addEventListener('click', () => step(1));
lookBtn.addEventListener('click', () => { if (items[focus]) A.openWork(items[focus].w.id); });
range.addEventListener('input', () => goTo(+range.value));

/* ───────────── lifecycle ───────────── */
function refresh() {
  if (root.hidden) { if (raf) { cancelAnimationFrame(raf); raf = 0; } return; }
  const list = pick(), s = list.map(w => w.id).join('|');
  if (s !== sig) {
    const keep = items[focus] && items[focus].w.id;
    sig = s; build(list); focus = -1;
    const at = keep ? items.findIndex(it => it.w.id === keep) : -1;
    u = items.length ? items[at >= 0 ? at : 0].p : 0; vel = 0; snapT = null;
  }
  layout(); updateCaption(); request();
}
new ResizeObserver(() => { if (!root.hidden) layout(); }).observe(stage);
new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) request(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }, { rootMargin: '120px' }).observe(root);
A.onLang(() => { if (items.length) labels(); });
A.carousel = { refresh };
refresh();
})();

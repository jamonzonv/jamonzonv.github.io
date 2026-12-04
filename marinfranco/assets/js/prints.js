/* Prints & merchandise: pick a product for a work (fine art print, postcard, T-shirt, hoodie, numbered digital edition),
   see it, and pay with PayPal. The order is priced, paid and sent to the print partner by the free backend (backend/Code.gs):
   the browser never decides a price. Loaded after shop.js, which provides the overlay (A.coShell). */
(() => {
'use strict';
const A = window.AFM; if (!A || !A.coShell) return;
const { t, money, titleOf, SHOP, byId } = A, sh = A.coShell, EU = sh.EU, el = sh.el;
const $ = (s, r = document) => r.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, kids = []) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); kids.forEach(c => n.appendChild(c)); return n; };

const S = { id: null, pid: null, size: null, color: null, qty: 1, country: '', busy: false };   // what the visitor has chosen
const prodLabel = p => (p.label && (p.label[A.lang] || p.label.en)) || t('prints.kind.' + p.kind);
const sizesOf = p => (p.sizes || []).filter(s => unitOf(p, s) > 0);
const unitOf = (p, s) => Number(s && s.price > 0 ? s.price : p.price) || 0;
const current = () => { const p = A.podProducts().find(x => x.id === S.pid); return p ? { p, size: sizesOf(p).find(s => s.key === S.size) || null, color: (p.colors || []).find(c => c.key === S.color) || null } : null; };
function totals() {
  const c = current(); if (!c) return null;
  const digital = c.p.kind === 'digital', qty = digital ? 1 : S.qty, unit = unitOf(c.p, c.size);
  const ship = digital ? 0 : Math.round((Number(c.p.shipEU || 0) + Number(c.p.shipExtra || 0) * (qty - 1)) * 100) / 100;
  return { ...c, digital, qty, unit, ship, total: Math.round((unit * qty + ship) * 100) / 100 };
}
function choose(pid) {
  const p = A.podProducts().find(x => x.id === pid); if (!p) return;
  S.pid = pid; S.size = (sizesOf(p)[0] || {}).key || null; S.color = ((p.colors || [])[0] || {}).key || null; S.qty = 1;
}

/* ───────────── pictures of the product ───────────── */
const TEE = { vb: '0 0 400 440', body: 'M128 24C150 46 250 46 272 24L352 60L394 136L338 162L320 130L320 408Q320 420 308 420L92 420Q80 420 80 408L80 130L62 162L6 136L48 60Z', rib: 'M128 24C150 52 250 52 272 24C262 18 240 14 200 14C160 14 138 18 128 24Z', art: [140, 104, 120, 130] };
const HOOD = { vb: '0 0 400 470', body: 'M142 50L70 92L12 326L62 344L88 214L88 440Q88 452 100 452L300 452Q312 452 312 440L312 214L338 344L388 326L330 92L258 50C240 70 160 70 142 50Z', rib: 'M140 52C128 6 272 6 260 52C246 82 154 82 140 52Z', art: [146, 118, 108, 120] };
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
  const im = svg('image', { href: `assets/img/works/thumb/${w.id}.webp`, x: ax, y: ay, width: aw, height: ah, preserveAspectRatio: 'xMidYMid meet', 'clip-path': `url(#${id}c)` });
  root.appendChild(im);
  return root;
}
const lum = hex => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex); if (!m) return .8; const [r, g, b] = [1, 2, 3].map(i => parseInt(m[i], 16) / 255); return .2126 * r + .7152 * g + .0722 * b; };
const shade = (hex, f) => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex); if (!m) return hex; return '#' + [1, 2, 3].map(i => Math.max(0, Math.min(255, Math.round(parseInt(m[i], 16) * f))).toString(16).padStart(2, '0')).join(''); };

function mockup(w, c) {
  const box = el('div', { class: 'pm pm-' + c.p.kind });
  const img = () => el('img', { src: `assets/img/works/thumb/${w.id}.webp`, alt: '', draggable: 'false' });
  if (c.p.kind === 'tee' || c.p.kind === 'hoodie') { box.appendChild(garment(c.p.kind, w, c.color)); }
  else if (c.p.kind === 'postcard') {
    const s = c.size, ratio = s && s.w && s.h ? s.w / s.h : 1.4;
    box.appendChild(el('div', { class: 'pm-card', style: `aspect-ratio:${ratio}` }, img()));
  } else if (c.p.kind === 'digital') {
    box.appendChild(el('div', { class: 'pm-screen' }, [img(), el('span', { class: 'pm-badge mono', text: 'Nº 1' })]));
  } else {
    // a print on a wall; the paper grows with the chosen size, the artwork keeps its own proportions with a white margin (as it is printed)
    const all = (c.p.sizes || []).filter(s => s.w && s.h), maxH = Math.max(...all.map(s => s.h), 1), s = c.size && c.size.w ? c.size : all[0] || { w: 21, h: 29.7 };
    const ph = 30 + 58 * (s.h / maxH);
    box.appendChild(el('div', { class: 'pm-paper', style: `height:${ph.toFixed(1)}%;aspect-ratio:${s.w} / ${s.h}` }, img()));
    box.appendChild(el('span', { class: 'pm-size mono', text: s.label || s.key }));
  }
  return box;
}

/* ───────────── the panel ───────────── */
let panel = null;
function open(id) {
  const w = byId.get(id), prods = A.podProducts(); if (!w || !prods.length) return;
  if (S.id !== id || !prods.some(p => p.id === S.pid)) { S.id = id; choose(prods[0].id); }
  S.busy = false;
  sh.open(body => render(body, w), { wide: true });
}
function render(body, w) {
  panel = { w, body };
  body.innerHTML = '';
  $('#co-title').textContent = t('prints.title');
  const cur = el('div', { class: 'pr' });
  const view = el('div', { class: 'pr-view' }), form = el('div', { class: 'pr-form' });
  cur.append(view, form); body.appendChild(cur);

  form.appendChild(el('div', {}, [el('h3', { class: 'pr-work', text: titleOf(w) }), el('p', { class: 'dim', text: t('prints.lede') })]));
  const chipsBox = el('div', { class: 'pr-block' }), dyn = el('div', { class: 'pr-dyn' }), foot = el('div', { class: 'pr-foot' });
  form.append(chipsBox, dyn, foot);

  const prods = A.podProducts();
  chipsBox.appendChild(el('span', { class: 'lbl', text: t('prints.product') }));
  const pg = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': t('prints.product') });
  prods.forEach(p => {
    const b = el('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(p.id === S.pid), text: `${prodLabel(p)} · ${t('prints.from', { price: money(Math.min(...(sizesOf(p).length ? sizesOf(p).map(s => unitOf(p, s)) : [unitOf(p)]))) })}` });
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
  const go = el('button', { type: 'button', class: 'btn btn-primary co-go', id: 'pr-go', disabled: '' });
  const pp = el('div', { id: 'pr-pp', class: 'co-pp' }), status = el('p', { class: 'co-status', id: 'pr-status', role: 'status', 'aria-live': 'polite' });
  flow.append(c1, c2, c3, el('p', { class: 'fine', text: t('checkout.paypal.note') }), go, pp, status);
  foot.append(note, sum, flow, mock);

  const sync = () => { const d = (current() || {}).p && current().p.kind === 'digital'; go.disabled = S.busy || !(c1.querySelector('input').checked && c2.querySelector('input').checked && (!d || c3.querySelector('input').checked) && (d || EU.includes(S.country))); };
  [c1, c2, c3].forEach(c => c.addEventListener('change', sync));

  function refresh() {
    const tt = totals(); if (!tt) return;
    [...pg.children].forEach((b, i) => b.setAttribute('aria-checked', String(prods[i].id === S.pid)));
    view.replaceChildren(mockup(w, tt));
    dyn.innerHTML = '';
    if (sizesOf(tt.p).length) {
      const g = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': t('prints.size') });
      sizesOf(tt.p).forEach(s => { const b = el('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(s.key === S.size), text: tt.p.kind === 'tee' || tt.p.kind === 'hoodie' ? (s.label || s.key) : `${s.label || s.key}${unitOf(tt.p, s) ? ' · ' + money(unitOf(tt.p, s)) : ''}` }); b.addEventListener('click', () => { if (S.busy) return; S.size = s.key; refresh(); }); g.appendChild(b); });
      dyn.appendChild(el('div', { class: 'pr-block' }, [el('span', { class: 'lbl', text: t('prints.size') }), g]));
    }
    if ((tt.p.colors || []).length) {
      const g = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': t('prints.color') });
      tt.p.colors.forEach(cl => { const b = el('button', { type: 'button', class: 'sw', role: 'radio', 'aria-checked': String(cl.key === S.color), title: cl.label || cl.key, 'aria-label': cl.label || cl.key, style: `--hex:${/^#[\da-f]{3,8}$/i.test(cl.hex) ? cl.hex : '#999'}` }); b.addEventListener('click', () => { if (S.busy) return; S.color = cl.key; refresh(); }); g.appendChild(b); });
      dyn.appendChild(el('div', { class: 'pr-block' }, [el('span', { class: 'lbl', text: `${t('prints.color')}: ${tt.color ? (tt.color.label || tt.color.key) : ''}` }), g]));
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
    const cur = SHOP.settings.currency || 'EUR';
    note.textContent = tt.digital ? t('prints.digital.note') : t('prints.delivery', { delivery: SHOP.settings.podDelivery || '' });
    sum.replaceChildren(
      el('div', {}, [el('dt', { text: `${prodLabel(tt.p)}${tt.size ? ' · ' + (tt.size.label || tt.size.key) : ''}${tt.color ? ' · ' + (tt.color.label || tt.color.key) : ''}${tt.qty > 1 ? ' × ' + tt.qty : ''}` }), el('dd', { text: money(tt.unit * tt.qty) })]),
      ...(tt.digital ? [] : [el('div', {}, [el('dt', { text: t('checkout.shipping') }), el('dd', { text: tt.ship === 0 ? '0 ' + (cur === 'EUR' ? '€' : cur) : money(tt.ship) })])]),
      el('div', { class: 'tot' }, [el('dt', { text: t('checkout.total') }), el('dd', { text: money(tt.total) })]));
    c3.hidden = !tt.digital;
    const physOk = tt.digital || EU.includes(S.country);
    flow.hidden = !physOk;
    go.textContent = t('checkout.continue', { total: money(tt.total) });
    sync();
  }
  go.addEventListener('click', () => pay(w, go, pp, status, [c1, c2, c3], form));
  refresh();
}

/* ───────────── payment ───────────── */
async function pay(w, go, pp, status, checks, form) {
  const tt = totals(); if (!tt) return;
  const cur = SHOP.settings.currency || 'EUR';
  S.busy = true; go.hidden = true; form.querySelectorAll('button.chip, button.sw, select, input').forEach(n => { n.disabled = true; });
  status.className = 'co-status'; status.textContent = t('checkout.loading');
  let lastErr = '';
  const bad = (msg) => { status.className = 'co-status bad'; status.textContent = msg; };
  try {
    const paypal = await sh.loadSdk(); status.textContent = '';
    paypal.Buttons({
      style: { layout: 'vertical', shape: 'pill', label: 'buynow' },
      createOrder: async () => {
        const j = await A.backend({ action: 'create', workId: w.id, productId: tt.p.id, size: tt.size ? tt.size.key : '', color: tt.color ? tt.color.key : '', qty: tt.qty, title: titleOf(w), lang: A.lang });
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
          if (!j || !j.ok) { const e = (j && j.error) || ''; return bad(e === 'price_changed' ? t('checkout.mismatch') : e === 'not_eu' ? t('checkout.badcountry') : e === 'sold_out' ? t('prints.soldout') : t('prints.err.maybe')); }
          done(w, j, tt.digital);
        } catch (e) { bad(t('prints.err.maybe')); }
      },
      onCancel: () => { status.className = 'co-status'; status.textContent = t('checkout.cancelled'); },
      onError: () => { bad(lastErr === 'sold_out' ? t('prints.soldout') : lastErr === 'price_changed' ? t('checkout.mismatch') : t('checkout.failed')); }
    }).render('#pr-pp');
  } catch (e) { bad(t('checkout.error')); S.busy = false; go.hidden = false; form.querySelectorAll('button.chip, button.sw, select, input').forEach(n => { n.disabled = false; }); }
}
function done(w, j, digital) {
  const b = panel.body; b.innerHTML = '';
  b.appendChild(el('h3', { class: 'co-ok', text: t('checkout.success.title') }));
  b.appendChild(el('p', { text: t(digital ? 'prints.success.digital' : 'prints.success.text') }));
  b.appendChild(el('p', { class: 'mono', text: `${t('checkout.success.ref')}: ${j.ref || ''}${j.code ? ' · ' + j.code : ''}` }));
  const c = el('button', { type: 'button', class: 'btn btn-primary', text: t('checkout.close') }); c.addEventListener('click', sh.close);
  b.appendChild(el('div', { class: 'co-actions' }, c)); S.busy = false; panel = null;
}

A.prints = { open };
A.onLang(() => { if (panel && !sh.el.hidden && panel.body.querySelector('.pr') && !$('#pr-pp .paypal-buttons') && !S.busy) render(panel.body, panel.w); });
})();

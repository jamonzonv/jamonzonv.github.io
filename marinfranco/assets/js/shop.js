/* Checkout (PayPal Smart Buttons). Loaded after app.js.
   The PayPal SDK is only fetched after the buyer clicks "Continue" (two-step, privacy-friendly). */
(() => {
'use strict';
const A = window.AFM; if (!A) return;
const { t, money, titleOf, yearOf, mediumOf, sizeOf, byId, SHOP } = A;
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, attrs = {}, kids = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v == null) continue; if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v; else n.setAttribute(k, v); }
  (Array.isArray(kids) ? kids : [kids]).forEach(c => c && n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
  return n;
};
const EU = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];
const PP_LOCALE = { en: 'en_GB', es: 'es_ES', de: 'de_DE' };
const co = { el: $('#checkout'), body: $('#co-body'), id: null, country: '', last: null, sdk: null };
const LEGAL = k => `legal.html#${k}`;

function regionName(cc) { try { return new Intl.DisplayNames([A.LOCALE[A.lang]], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; } }
function setInert(on) {
  ['#main', '#bar', '.foot', '#viewer'].forEach(s => { const n = $(s); if (n) on ? n.setAttribute('inert', '') : n.removeAttribute('inert'); });
}
function totals(w) {
  const price = Number(w.price), ship = Number(A.shipFor(w) || 0);
  return { price, ship, total: Math.round((price + ship) * 100) / 100 };
}
function loadSdk() {
  if (co.sdk) return co.sdk;
  const cur = SHOP.settings.currency || 'EUR';
  const url = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(SHOP.settings.paypalClientId)}&currency=${cur}&intent=capture&components=buttons&locale=${PP_LOCALE[A.lang] || 'en_GB'}`;
  co.sdk = new Promise((res, rej) => {
    if (window.paypal && window.paypal.Buttons) return res(window.paypal);
    const s = document.createElement('script'); s.src = url; s.async = true;
    s.onload = () => (window.paypal && window.paypal.Buttons ? res(window.paypal) : rej(new Error('sdk')));
    s.onerror = () => { co.sdk = null; rej(new Error('load')); };
    document.head.appendChild(s);
  });
  return co.sdk;
}

async function openCheckout(id) {
  co.last = document.activeElement;
  await A.loadShop();                       // re-check availability and price right before checkout
  const w = byId.get(id);
  co.id = id; co.el.hidden = false; setInert(true); co.el.firstElementChild.classList.remove('wide'); $('#co-title').textContent = t('checkout.title');
  document.documentElement.classList.add('viewing');
  requestAnimationFrame(() => co.el.classList.add('open'));
  if (!w || !A.isForSale(w) || !SHOP.ready) { renderMessage(t('checkout.unavailable'), true); return; }
  renderForm(w);
  setTimeout(() => $('#co-close').focus({ preventScroll: true }), 60);
}
/* a bare shell other modules (prints.js) can fill: same overlay, focus handling and PayPal loader */
function openShell(render, { wide = false } = {}) {
  co.last = document.activeElement; co.id = null;
  co.el.hidden = false; setInert(true); co.el.firstElementChild.classList.toggle('wide', wide);
  document.documentElement.classList.add('viewing');
  requestAnimationFrame(() => co.el.classList.add('open'));
  render(co.body);
  setTimeout(() => $('#co-close').focus({ preventScroll: true }), 60);
}
function closeCheckout() {
  if (co.el.hidden) return;
  co.el.classList.remove('open');
  setTimeout(() => { co.el.hidden = true; co.body.innerHTML = ''; co.el.firstElementChild.classList.remove('wide'); }, 250);
  const viewerOpen = !$('#viewer').hidden;
  $('#viewer').removeAttribute('inert');
  if (!viewerOpen) { setInert(false); document.documentElement.classList.remove('viewing'); }
  else ['#main', '#bar', '.foot'].forEach(s => $(s) && $(s).setAttribute('inert', ''));
  if (co.last && co.last.focus) co.last.focus({ preventScroll: true });
}
$('#co-close').addEventListener('click', closeCheckout);
co.el.addEventListener('click', e => { if (e.target === co.el) closeCheckout(); });
addEventListener('keydown', e => {
  if (co.el.hidden) return;
  if (e.key === 'Escape') { closeCheckout(); e.stopPropagation(); }
  else if (e.key === 'Tab') {
    const f = [...co.el.querySelectorAll('button, a[href], input, select, [tabindex="0"]')].filter(n => !n.disabled && n.offsetParent !== null);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  }
}, true);

function renderMessage(msg, enquire = false, ok = false) {
  co.body.innerHTML = '';
  co.body.appendChild(el('p', { class: 'co-msg' + (ok ? ' ok' : ''), role: ok ? 'status' : 'alert', text: msg }));
  const row = el('div', { class: 'co-actions' });
  if (enquire) { const b = el('button', { type: 'button', class: 'btn btn-primary', text: t('checkout.other.cta') }); b.addEventListener('click', () => { closeCheckout(); A.goContact({ intent: 'acquire', work: co.id }); }); row.appendChild(b); }
  const c = el('button', { type: 'button', class: 'btn btn-ghost', text: t('checkout.close') }); c.addEventListener('click', closeCheckout); row.appendChild(c);
  co.body.appendChild(row);
}

function renderForm(w) {
  const b = co.body; b.innerHTML = '';
  const { price, ship, total } = totals(w);
  const cur = SHOP.settings.currency || 'EUR';
  // item
  b.appendChild(el('div', { class: 'co-item' }, [
    el('img', { src: `assets/img/works/thumb/${w.id}.webp`, alt: '' }),
    el('div', {}, [
      el('p', { class: 'mono', text: t('checkout.order') }),
      el('h3', { text: titleOf(w) }),
      el('p', { class: 'dim', text: [yearOf(w), mediumOf(w), sizeOf(w)].filter(Boolean).join(' · ') })
    ])
  ]));
  // country
  const sel = el('select', { id: 'co-country' });
  sel.appendChild(el('option', { value: '', text: '—' }));
  EU.map(cc => [cc, regionName(cc)]).sort((a, b2) => a[1].localeCompare(b[1], A.lang)).forEach(([cc, n]) => sel.appendChild(el('option', { value: cc, text: n })));
  sel.appendChild(el('option', { value: 'OTHER', text: t('checkout.country.other') }));
  sel.value = co.country || '';
  b.appendChild(el('label', { class: 'field' }, [el('span', { class: 'lbl', text: t('checkout.country') }), sel]));
  const other = el('div', { class: 'co-other', hidden: '' }, [el('p', { text: t('checkout.other.note') })]);
  const ob = el('button', { type: 'button', class: 'btn btn-primary', text: t('checkout.other.cta') });
  ob.addEventListener('click', () => { closeCheckout(); A.goContact({ intent: 'acquire', work: w.id }); });
  other.appendChild(ob); b.appendChild(other);
  // totals
  const sum = el('dl', { class: 'co-sum' }, [
    el('div', {}, [el('dt', { text: t('checkout.artwork') }), el('dd', { text: money(price) })]),
    el('div', {}, [el('dt', { text: t('checkout.shipping') }), el('dd', { text: ship === 0 ? '0 ' + (cur === 'EUR' ? '€' : cur) : money(ship) })]),
    el('div', { class: 'tot' }, [el('dt', { text: t('checkout.total') }), el('dd', { text: money(total) })])
  ]);
  const flow = el('div', { class: 'co-flow', hidden: '' });
  flow.appendChild(sum);
  const vat = SHOP.seller.vat === 'included' ? t('checkout.vat.included') : SHOP.seller.vat === 'exempt' ? t('checkout.vat.exempt') : SHOP.seller.vat === 'outside' ? t('checkout.vat.outside') : '';
  if (vat) flow.appendChild(el('p', { class: 'fine', text: vat }));
  flow.appendChild(el('p', { class: 'fine', text: t('checkout.delivery', { delivery: SHOP.settings.delivery }) }));
  // consent
  const linkEl = (key, label) => `<a href="${LEGAL(key)}" target="_blank" rel="noopener">${label}</a>`;
  const c1 = el('label', { class: 'check' }, [el('input', { type: 'checkbox', id: 'co-c1' }), el('span', { html: t('checkout.accept.terms', { link: linkEl('terms', t('checkout.link.terms')) }) })]);
  const c2 = el('label', { class: 'check' }, [el('input', { type: 'checkbox', id: 'co-c2' }), el('span', { html: t('checkout.accept.privacy', { privacy: linkEl('privacy', t('checkout.link.privacy')), withdrawal: linkEl('withdrawal', t('checkout.link.withdrawal')) }) })]);
  flow.append(c1, c2);
  flow.appendChild(el('p', { class: 'fine', text: t('checkout.paypal.note') }));
  const go = el('button', { type: 'button', class: 'btn btn-primary co-go', id: 'co-go', disabled: '', text: t('checkout.continue', { total: money(total) }) });
  const pp = el('div', { id: 'co-pp', class: 'co-pp' });
  const status = el('p', { class: 'co-status', id: 'co-status', role: 'status', 'aria-live': 'polite' });
  flow.append(go, pp, status);
  b.appendChild(flow);

  const sync = () => { go.disabled = !($('#co-c1').checked && $('#co-c2').checked); };
  c1.addEventListener('change', sync); c2.addEventListener('change', sync);
  sel.addEventListener('change', () => {
    co.country = sel.value;
    const isOther = sel.value === 'OTHER', isEU = EU.includes(sel.value);
    other.hidden = !isOther; flow.hidden = !isEU;
  });
  if (co.country) sel.dispatchEvent(new Event('change'));

  go.addEventListener('click', async () => {
    go.hidden = true; [c1, c2, sel].forEach(n => { const i = n.matches('select') ? n : n.querySelector('input'); i.disabled = true; });
    status.textContent = t('checkout.loading');
    try {
      const paypal = await loadSdk(); status.textContent = '';
      paypal.Buttons({
        style: { layout: 'vertical', shape: 'pill', label: 'buynow' },
        createOrder: (data, actions) => actions.order.create({
          intent: 'CAPTURE',
          purchase_units: [{
            reference_id: w.id, custom_id: w.id,
            description: `${titleOf(w)} (${yearOf(w)})`.slice(0, 127),
            amount: { currency_code: cur, value: total.toFixed(2), breakdown: { item_total: { currency_code: cur, value: price.toFixed(2) }, shipping: { currency_code: cur, value: ship.toFixed(2) } } },
            items: [{ name: titleOf(w).slice(0, 127), unit_amount: { currency_code: cur, value: price.toFixed(2) }, quantity: '1', category: 'PHYSICAL_GOODS', sku: w.id }]
          }],
          application_context: { shipping_preference: 'GET_FROM_FILE', user_action: 'PAY_NOW', brand_name: 'Andrés Felipe Marín' }
        }),
        onShippingChange: (data, actions) => {
          const cc = data && data.shipping_address && data.shipping_address.country_code;
          if (cc && !EU.includes(cc)) return actions.reject();
          return actions.resolve ? actions.resolve() : undefined;
        },
        onApprove: async (data, actions) => {
          const bad = msg => { status.className = 'co-status bad'; status.textContent = msg; };
          try {
            const order = await actions.order.get();
            const pu = order && order.purchase_units && order.purchase_units[0];
            const cc = pu && pu.shipping && pu.shipping.address && pu.shipping.address.country_code;
            if (!cc || !EU.includes(cc)) return bad(t('checkout.badcountry'));
            // last look at the live catalogue, then compare what PayPal holds with what the seller is asking now
            await A.loadShop();
            const now = totals(w), amt = pu.amount;
            if (!A.isForSale(w) || !SHOP.ready || !amt || amt.currency_code !== cur || pu.custom_id !== w.id || Number(amt.value).toFixed(2) !== now.total.toFixed(2)) return bad(t('checkout.mismatch'));
            const done = await actions.order.capture();
            if (done && done.status && done.status !== 'COMPLETED') throw new Error('status');
            showSuccess(w, (done && done.id) || data.orderID);
          } catch (e) { bad(t('checkout.failed')); }
        },
        onCancel: () => { status.className = 'co-status'; status.textContent = t('checkout.cancelled'); },
        onError: () => { status.className = 'co-status bad'; status.textContent = t('checkout.failed'); }
      }).render('#co-pp');
    } catch (e) {
      status.className = 'co-status bad'; status.textContent = t('checkout.error');
      const eb = el('button', { type: 'button', class: 'btn btn-ghost sm', text: t('checkout.other.cta') });
      eb.addEventListener('click', () => { closeCheckout(); A.goContact({ intent: 'acquire', work: w.id }); });
      flow.appendChild(eb);
    }
  });
}
function showSuccess(w, ref) {
  A.markPaid(w.id);                            // keep it reserved in this browser until the admin marks it sold
  co.body.innerHTML = '';
  co.body.appendChild(el('h3', { class: 'co-ok', text: t('checkout.success.title') }));
  co.body.appendChild(el('p', { text: t('checkout.success.text') }));
  co.body.appendChild(el('p', { class: 'mono', text: `${t('checkout.success.ref')}: ${ref}` }));
  const c = el('button', { type: 'button', class: 'btn btn-primary', text: t('checkout.close') }); c.addEventListener('click', closeCheckout);
  co.body.appendChild(el('div', { class: 'co-actions' }, c));
  A.loadShop();
}

A.checkout = openCheckout;
A.coShell = { open: openShell, close: closeCheckout, loadSdk, EU, regionName, LEGAL, el };
A.onLang(() => { if (!co.el.hidden && co.id && !$('#co-pp .paypal-buttons') && $('#co-country')) { const w = byId.get(co.id); if (w) renderForm(w); } });
})();

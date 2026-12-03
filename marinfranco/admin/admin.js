/* Shop admin — static page. Edits assets/data/shop.json and publishes it by committing to GitHub with a personal access token.
   Nothing is sent anywhere except api.github.com, and only when you press Publish / Test connection. */
(() => {
'use strict';
const WORKS = window.WORKS || [];
const $ = (s, r = document) => r.querySelector(s);
const store = (area) => ({ get(k) { try { return window[area].getItem(k); } catch (e) { return null; } }, set(k, v) { try { window[area].setItem(k, v); } catch (e) {} }, del(k) { try { window[area].removeItem(k); } catch (e) {} } });
const ls = store('localStorage'), ss = store('sessionStorage');
const el = (tag, attrs = {}, kids = []) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v == null || v === false) continue; if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v); }
  (Array.isArray(kids) ? kids : [kids]).forEach(c => c != null && n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
  return n;
};

/* ───────────── UI strings (EN / ES) ───────────── */
const ADM = {
  en: {
    'view': 'View site', 'publish': 'Publish', 'tab.works': 'Works', 'tab.shop': 'Shop settings', 'tab.seller': 'Seller & legal', 'tab.features': 'Features', 'tab.publish': 'Publish',
    'st.title': 'Shop status', 'st.ready': 'Checkout is LIVE: visitors can pay with PayPal.', 'st.notready': 'Checkout is OFF until every item below is green. Meanwhile “Buy” opens the enquiry form, so nothing breaks.',
    'st.paypal': 'PayPal Client ID', 'st.ship': 'EU shipping price', 'st.delivery': 'Delivery time', 'st.address': 'Seller address', 'st.vat': 'VAT statement', 'st.forsale': '{n} works for sale', 'st.unsaved': 'Unpublished changes',
    'w.search': 'Search by title', 'w.status': 'Status', 'w.all': 'All', 'w.cat': 'Type', 'w.paint': 'Paintings', 'w.draw': 'Drawings & prints', 'w.count': '{n} shown',
    'w.th.work': 'Work', 'w.th.status': 'Status', 'w.th.price': 'Price (EUR)', 'w.th.ship': 'Shipping (EUR)', 'w.th.note': 'Internal note',
    's.inquire': 'On request (default)', 's.available': 'Available — for sale', 's.reserved': 'Reserved', 's.sold': 'Sold', 's.collection': 'Private collection', 's.nfs': 'Not for sale',
    'w.price.req': 'Set a price to list this work in the shop.', 'w.ship.ph': 'default', 'w.bulk': 'Bulk edit selected', 'w.bulk.apply': 'Apply to selected', 'w.sel': 'Select all shown', 'w.sel1': '{n} selected', 'w.bulk.price': 'Price (optional)',
    'sh.title': 'PayPal & shipping', 'sh.client': 'PayPal Client ID', 'sh.client.help': 'Public ID from developer.paypal.com → Apps & Credentials → your app. Use the Sandbox ID to test, the Live ID to sell. It is safe to publish (it is not a password). You need the artist’s PayPal Business account for this.',
    'sh.ship': 'Shipping inside the EU (EUR, flat per order)', 'sh.ship.help': '0 = free shipping. Can be overridden per work in the Works tab. Shipping outside the EU is handled by enquiry.',
    'sh.delivery': 'Delivery time statement', 'sh.delivery.ph': 'e.g. within 10 working days after payment', 'sh.delivery.help': 'Required by EU law before an order. It appears in checkout and in the terms.',
    'sh.return': 'Who pays return shipping after a withdrawal?', 'sh.return.buyer': 'The buyer', 'sh.return.seller': 'The seller', 'sh.form': 'Contact-form provider (optional)', 'sh.form.help': 'Only if you enable a form service such as Formspree in app.js; it is then named in the privacy policy.',
    'se.title': 'Seller & legal details', 'se.help': 'These details feed the legal notice (Impressum), terms, withdrawal information and privacy policy. They must be accurate. Have a lawyer or tax adviser review the texts before the shop goes live.',
    'se.name': 'Full legal name', 'se.street': 'Street and number', 'se.postcode': 'Postcode', 'se.city': 'City', 'se.country': 'Country', 'se.email': 'Email', 'se.phone': 'Phone (optional)', 'se.vat': 'VAT treatment', 'se.vat.unset': '— not set —', 'se.vat.included': 'Prices include statutory VAT', 'se.vat.exempt': 'No VAT charged (small business exemption)', 'se.vat.outside': 'Shipped from outside the EU (import VAT and duties paid by the buyer)', 'se.vat.help': 'The small-business exemption is only open to businesses established in the EU. If the work ships from outside the EU (for example from Colombia or Chile), choose “Shipped from outside the EU”. Ask a tax adviser which option applies to you.',
    'sh.estimate': 'Estimated maximum cost of returning a work', 'sh.estimate.help': 'e.g. €150. Required by EU law when the buyer pays return shipping and the work cannot go by ordinary post (framed or large works). Ask your carrier for a quote.', 'st.return': 'Return-cost estimate',
    'sh.verify': 'Before you ship any order: open the payment in your PayPal account and check that the amount equals price + shipping, the work name/ID is right, the delivery address is in the EU and the work was not already sold. Refund any mismatch. Then email the buyer the order confirmation with the terms and withdrawal information, and set the work to “Sold” here.',
    'pu.conflict': 'shop.json on the server has changed since you opened this page (another device or a manual edit). Publishing now will overwrite those changes. Publish anyway?', 'pu.cancelled': 'Cancelled. Nothing was published.',
    'se.vatid': 'VAT ID (if any)',
    'ft.title': 'Features', 'ft.shop': 'Shop', 'ft.shop.d': 'Shows the Shop section as soon as at least one work is “Available” with a price.', 'ft.circle': 'Collector’s Circle', 'ft.circle.d': 'Shows a supporters list section (first look at new work, studio news). No payments and no returns.',
    'ft.invest': 'About “shares” in artworks: selling fractions of artworks that pay out when the work is sold is generally a regulated investment product in the EU, Colombia and Chile (prospectus / licence / AML rules). It is deliberately NOT built into this site. Talk to a securities lawyer first.',
    'pu.title': 'Publish to the website', 'pu.help': 'Publishing commits assets/data/shop.json to your GitHub repository. GitHub Pages then updates the live site in about a minute. Only someone with a token that can write to the repository can publish.',
    'pu.repo': 'Repository (owner/name)', 'pu.branch': 'Branch', 'pu.path': 'File path in the repository', 'pu.token': 'GitHub token', 'pu.remember': 'Remember the token on this device (only on your own, private computer)', 'pu.test': 'Test connection', 'pu.go': 'Publish now', 'pu.download': 'Download shop.json', 'pu.import': 'Import shop.json',
    'pu.how': 'How to create the token: GitHub → Settings → Developer settings → Fine-grained tokens → Generate. Select ONLY this repository, permission “Contents: Read and write”, short expiry. Paste it above.',
    'pu.ok': 'Published. Live in about a minute.', 'pu.fail': 'Failed', 'pu.norepo': 'Enter the repository, branch, path and token first.', 'pu.testok': 'Connected to {repo}.', 'pu.draft': 'Unpublished changes were found on this device.', 'pu.restore': 'Restore', 'pu.discard': 'Discard',
    'pu.local': 'Could not load shop.json from the server (are you on a file:// address?). Using defaults. You can still import a file.', 'pu.imported': 'Imported.', 'pu.nochange': 'Nothing changed since the last publish.'
  },
  es: {
    'view': 'Ver sitio', 'publish': 'Publicar', 'tab.works': 'Obras', 'tab.shop': 'Tienda', 'tab.seller': 'Vendedor y legal', 'tab.features': 'Funciones', 'tab.publish': 'Publicar',
    'st.title': 'Estado de la tienda', 'st.ready': 'El pago está ACTIVO: los visitantes pueden pagar con PayPal.', 'st.notready': 'El pago está DESACTIVADO hasta que todo lo de abajo esté en verde. Mientras tanto «Comprar» abre el formulario de consulta.',
    'st.paypal': 'ID de cliente de PayPal', 'st.ship': 'Precio de envío en la UE', 'st.delivery': 'Plazo de entrega', 'st.address': 'Dirección del vendedor', 'st.vat': 'Declaración de IVA', 'st.forsale': '{n} obras a la venta', 'st.unsaved': 'Cambios sin publicar',
    'w.search': 'Buscar por título', 'w.status': 'Estado', 'w.all': 'Todas', 'w.cat': 'Tipo', 'w.paint': 'Pinturas', 'w.draw': 'Dibujos y grabados', 'w.count': '{n} mostradas',
    'w.th.work': 'Obra', 'w.th.status': 'Estado', 'w.th.price': 'Precio (EUR)', 'w.th.ship': 'Envío (EUR)', 'w.th.note': 'Nota interna',
    's.inquire': 'Bajo consulta (por defecto)', 's.available': 'Disponible — a la venta', 's.reserved': 'Reservada', 's.sold': 'Vendida', 's.collection': 'Colección privada', 's.nfs': 'No está a la venta',
    'w.price.req': 'Pon un precio para listar esta obra en la tienda.', 'w.ship.ph': 'por defecto', 'w.bulk': 'Edición en lote', 'w.bulk.apply': 'Aplicar a las seleccionadas', 'w.sel': 'Seleccionar todas las mostradas', 'w.sel1': '{n} seleccionadas', 'w.bulk.price': 'Precio (opcional)',
    'sh.title': 'PayPal y envío', 'sh.client': 'ID de cliente de PayPal', 'sh.client.help': 'ID público de developer.paypal.com → Apps & Credentials → tu app. Usa el ID Sandbox para probar y el Live para vender. Es seguro publicarlo (no es una contraseña). Hace falta la cuenta PayPal Business del artista.',
    'sh.ship': 'Envío dentro de la UE (EUR, tarifa fija por pedido)', 'sh.ship.help': '0 = envío gratis. Se puede cambiar por obra en la pestaña Obras. Los envíos fuera de la UE se gestionan por consulta.',
    'sh.delivery': 'Plazo de entrega', 'sh.delivery.ph': 'p. ej. en un plazo de 10 días laborables tras el pago', 'sh.delivery.help': 'Obligatorio por ley en la UE antes de un pedido. Aparece en el pago y en las condiciones.',
    'sh.return': '¿Quién paga la devolución tras un desistimiento?', 'sh.return.buyer': 'El comprador', 'sh.return.seller': 'El vendedor', 'sh.form': 'Proveedor del formulario (opcional)', 'sh.form.help': 'Solo si activas un servicio como Formspree en app.js; se nombra en la política de privacidad.',
    'se.title': 'Datos del vendedor y legales', 'se.help': 'Estos datos alimentan el aviso legal (Impressum), las condiciones, la información de desistimiento y la política de privacidad. Deben ser exactos. Que un abogado o asesor fiscal revise los textos antes de abrir la tienda.',
    'se.name': 'Nombre legal completo', 'se.street': 'Calle y número', 'se.postcode': 'Código postal', 'se.city': 'Ciudad', 'se.country': 'País', 'se.email': 'Correo electrónico', 'se.phone': 'Teléfono (opcional)', 'se.vat': 'Tratamiento del IVA', 'se.vat.unset': '— sin definir —', 'se.vat.included': 'Los precios incluyen el IVA legal', 'se.vat.exempt': 'Sin IVA (exención para pequeñas empresas)', 'se.vat.outside': 'Envío desde fuera de la UE (IVA de importación y aranceles a cargo del comprador)', 'se.vat.help': 'La exención para pequeños negocios solo existe para empresas establecidas en la UE. Si la obra se envía desde fuera de la UE (por ejemplo desde Colombia o Chile), elige «Envío desde fuera de la UE». Consulta con un asesor fiscal cuál te corresponde.',
    'sh.estimate': 'Coste máximo estimado de devolver una obra', 'sh.estimate.help': 'p. ej. 150 €. Exigido por la ley de la UE cuando el comprador paga la devolución y la obra no puede ir por correo ordinario (obras enmarcadas o grandes). Pide un presupuesto a tu transportista.', 'st.return': 'Estimación del coste de devolución',
    'sh.verify': 'Antes de enviar cualquier pedido: abre el pago en tu cuenta de PayPal y comprueba que el importe es precio + envío, que el nombre/ID de la obra es correcto, que la dirección de entrega está en la UE y que la obra no se había vendido ya. Reembolsa cualquier diferencia. Luego envía al comprador por correo la confirmación del pedido con las condiciones y la información de desistimiento, y marca aquí la obra como «Vendida».',
    'pu.conflict': 'shop.json en el servidor ha cambiado desde que abriste esta página (otro dispositivo o una edición manual). Si publicas ahora se sobrescribirán esos cambios. ¿Publicar de todos modos?', 'pu.cancelled': 'Cancelado. No se publicó nada.',
    'se.vatid': 'NIF-IVA (si lo hay)',
    'ft.title': 'Funciones', 'ft.shop': 'Tienda', 'ft.shop.d': 'Muestra la sección Tienda en cuanto haya al menos una obra «Disponible» con precio.', 'ft.circle': 'Círculo de coleccionistas', 'ft.circle.d': 'Muestra una sección de lista de seguidores (primera mirada a obra nueva, noticias del taller). Sin pagos ni rendimientos.',
    'ft.invest': 'Sobre «participaciones» en obras: vender fracciones de obras que pagan cuando la obra se vende suele ser un producto de inversión regulado en la UE, Colombia y Chile (folleto / licencia / prevención de blanqueo). Está deliberadamente SIN incluir en este sitio. Consulta antes a un abogado de mercado de valores.',
    'pu.title': 'Publicar en el sitio web', 'pu.help': 'Publicar sube assets/data/shop.json a tu repositorio de GitHub. GitHub Pages actualiza el sitio en cerca de un minuto. Solo puede publicar quien tenga un token con permiso de escritura.',
    'pu.repo': 'Repositorio (propietario/nombre)', 'pu.branch': 'Rama', 'pu.path': 'Ruta del archivo en el repositorio', 'pu.token': 'Token de GitHub', 'pu.remember': 'Recordar el token en este dispositivo (solo en tu ordenador personal)', 'pu.test': 'Probar conexión', 'pu.go': 'Publicar ahora', 'pu.download': 'Descargar shop.json', 'pu.import': 'Importar shop.json',
    'pu.how': 'Cómo crear el token: GitHub → Settings → Developer settings → Fine-grained tokens → Generate. Elige SOLO este repositorio, permiso «Contents: Read and write», caducidad corta. Pégalo arriba.',
    'pu.ok': 'Publicado. Visible en cerca de un minuto.', 'pu.fail': 'Error', 'pu.norepo': 'Primero indica repositorio, rama, ruta y token.', 'pu.testok': 'Conectado a {repo}.', 'pu.draft': 'Se encontraron cambios sin publicar en este dispositivo.', 'pu.restore': 'Restaurar', 'pu.discard': 'Descartar',
    'pu.local': 'No se pudo cargar shop.json del servidor (¿estás en una dirección file://?). Se usan valores por defecto. Aún puedes importar un archivo.', 'pu.imported': 'Importado.', 'pu.nochange': 'Sin cambios desde la última publicación.'
  }
};
let L = ls.get('afm-admin-lang') || ((navigator.language || 'en').startsWith('es') ? 'es' : 'en');
const tx = (k, v) => (ADM[L][k] ?? ADM.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v?.[x] ?? '');

/* ───────────── state ───────────── */
const DEFAULTS = () => ({
  version: 1, features: { shop: true, circle: false },
  settings: { currency: 'EUR', paypalClientId: '', paypalSandbox: false, shippingEU: null, delivery: '', returnCost: 'buyer', returnCostEstimate: '', formProvider: '' },
  seller: { name: 'Andrés Felipe Marín Franco', street: '', postcode: '', city: '', country: '', email: 'andresfelipe_marin@hotmail.com', phone: '', vat: 'unset', vatId: '' },
  items: {}
});
let S = DEFAULTS(), baseline = '', serverSnap = null, tab = 'works';
const WF = { q: '', status: 'all', cat: 'all', sel: new Set() };

function clean(o) {
  const c = JSON.parse(JSON.stringify(o)); const items = {};
  Object.entries(c.items || {}).forEach(([id, it]) => {
    const r = {};
    if (it.status && it.status !== 'inquire') r.status = it.status;
    if (it.price > 0) r.price = Number(it.price);
    if (it.shipping !== '' && it.shipping != null && !isNaN(it.shipping)) r.shipping = Number(it.shipping);
    if (it.note && it.note.trim()) r.note = it.note.trim();
    if (Object.keys(r).length) items[id] = r;
  });
  c.items = items;
  c.settings.shippingEU = c.settings.shippingEU === '' || c.settings.shippingEU == null || isNaN(c.settings.shippingEU) ? null : Number(c.settings.shippingEU);
  return c;
}
const snapshot = () => JSON.stringify(clean(S));
const dirty = () => snapshot() !== baseline;
function persistDraft() { if (dirty()) ls.set('afm-admin-draft', snapshot()); else ls.del('afm-admin-draft'); }
function merge(d) {
  const base = DEFAULTS();
  S = { version: 1, features: { ...base.features, ...(d.features || {}) }, settings: { ...base.settings, ...(d.settings || {}) }, seller: { ...base.seller, ...(d.seller || {}) }, items: { ...(d.items || {}) } };
}
const item = id => (S.items[id] ||= {});
const forSale = () => WORKS.filter(w => (S.items[w.id] || {}).status === 'available' && S.items[w.id].price > 0).length;

/* ───────────── status card ───────────── */
function checks() {
  const s = S.settings, c = S.seller;
  return [
    ['st.paypal', !!s.paypalClientId], ['st.ship', s.shippingEU !== null && s.shippingEU !== '' && !isNaN(s.shippingEU)], ['st.delivery', !!(s.delivery || '').trim()],
    ['st.address', !!(c.street && c.postcode && c.city && c.country)], ['st.vat', c.vat === 'included' || c.vat === 'exempt' || c.vat === 'outside'], ['st.return', s.returnCost === 'seller' || !!String(s.returnCostEstimate || '').trim()]
  ];
}
function renderStatus() {
  const card = $('#status-card'); card.innerHTML = '';
  const ready = checks().every(x => x[1]);
  card.appendChild(el('h2', { text: tx('st.title') }));
  card.appendChild(el('p', { class: 'big', text: ready ? tx('st.ready') : tx('st.notready') }));
  const ul = el('ul'); checks().forEach(([k, ok]) => ul.appendChild(el('li', { class: 'pillbox' + (ok ? ' ok' : ''), text: tx(k) })));
  ul.appendChild(el('li', { class: 'pillbox ok', text: tx('st.forsale', { n: forSale() }) }));
  if (dirty()) ul.appendChild(el('li', { class: 'pillbox', text: tx('st.unsaved') }));
  card.appendChild(ul);
  persistDraft();
}

/* ───────────── tabs ───────────── */
function renderTabs() {
  const nav = $('#tabs'); nav.innerHTML = '';
  ['works', 'shop', 'seller', 'features', 'publish'].forEach(k => nav.appendChild(el('button', { type: 'button', class: 'chip', role: 'tab', 'aria-pressed': String(tab === k), text: tx('tab.' + k), onclick: () => { tab = k; renderTabs(); renderPanel(); } })));
  $('#top-publish').textContent = tx('publish'); $('#t-view').textContent = tx('view');
  document.querySelectorAll('[data-alang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.alang === L)));
}
document.querySelectorAll('[data-alang]').forEach(b => b.addEventListener('click', () => { L = b.dataset.alang; ls.set('afm-admin-lang', L); document.documentElement.lang = L; renderAll(); }));
$('#top-publish').addEventListener('click', () => { tab = 'publish'; renderTabs(); renderPanel(); });

const field = (label, input, help) => el('label', { class: 'field' }, [el('span', { class: 'lbl', text: label }), input, help ? el('small', { class: 'help', text: help }) : null]);
const bind = (obj, key, input, { num = false } = {}) => { input.value = obj[key] ?? ''; input.addEventListener('input', () => { obj[key] = num ? (input.value === '' ? null : Number(input.value)) : input.value; renderStatus(); }); return input; };

function renderPanel() {
  const p = $('#panel'); p.innerHTML = '';
  ({ works: panelWorks, shop: panelShop, seller: panelSeller, features: panelFeatures, publish: panelPublish })[tab](p);
}

/* works */
const STATUSES = ['inquire', 'available', 'reserved', 'sold', 'collection', 'nfs'];
function panelWorks(p) {
  const bar = el('div', { class: 'tbar' });
  const q = el('input', { type: 'search', value: WF.q, placeholder: tx('w.search') }); q.addEventListener('input', () => { WF.q = q.value.toLowerCase(); fillRows(); });
  const st = el('select'); [['all', tx('w.all')], ...STATUSES.map(s => [s, tx('s.' + s)])].forEach(([v, l]) => st.appendChild(el('option', { value: v, text: l }))); st.value = WF.status; st.addEventListener('change', () => { WF.status = st.value; fillRows(); });
  const ct = el('select'); [['all', tx('w.all')], ['painting', tx('w.paint')], ['drawing', tx('w.draw')]].forEach(([v, l]) => ct.appendChild(el('option', { value: v, text: l }))); ct.value = WF.cat; ct.addEventListener('change', () => { WF.cat = ct.value; fillRows(); });
  const count = el('span', { class: 'cnt' });
  // bulk
  const bs = el('select'); STATUSES.forEach(s => bs.appendChild(el('option', { value: s, text: tx('s.' + s) })));
  const bp = el('input', { type: 'number', min: '0', step: '1', placeholder: '€' });
  const selAll = el('input', { type: 'checkbox' });
  const selLbl = el('span', { class: 'cnt' });
  const apply = el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('w.bulk.apply'), onclick: () => { WF.sel.forEach(id => { const it = item(id); it.status = bs.value; if (bp.value !== '') it.price = Number(bp.value); }); fillRows(); renderStatus(); } });
  bar.append(field(tx('w.search'), q), field(tx('w.status'), st), field(tx('w.cat'), ct), el('div', { class: 'grow' }, count),
    el('div', { class: 'bulk' }, [el('label', { class: 'check' }, [selAll, el('span', { text: tx('w.sel') })]), field(tx('w.status'), bs), field(tx('w.bulk.price'), bp), apply, selLbl]));
  p.appendChild(bar);
  const tbl = el('table', { class: 'wt' }); tbl.appendChild(el('thead', {}, el('tr', {}, ['', '', tx('w.th.work'), tx('w.th.status'), tx('w.th.price'), tx('w.th.ship'), tx('w.th.note')].map(h => el('th', { text: h })))));
  const body = el('tbody'); tbl.appendChild(body); p.appendChild(tbl);
  let shown = [];
  selAll.addEventListener('change', () => { shown.forEach(w => selAll.checked ? WF.sel.add(w.id) : WF.sel.delete(w.id)); fillRows(); });
  function fillRows() {
    body.innerHTML = '';
    shown = WORKS.filter(w => (WF.cat === 'all' || w.cat === WF.cat) && (!WF.q || w.title.toLowerCase().includes(WF.q)) && (WF.status === 'all' || ((S.items[w.id] || {}).status || 'inquire') === WF.status));
    count.textContent = tx('w.count', { n: shown.length }); selLbl.textContent = tx('w.sel1', { n: WF.sel.size });
    shown.forEach(w => {
      const it = S.items[w.id] || {}, tr = el('tr');
      const mark = () => { const cur = S.items[w.id] || {}; tr.className = (cur.status === 'available' && !(cur.price > 0) ? 'bad ' : '') + (cur.status === 'available' && cur.price > 0 ? 'sale' : ''); };
      const cb = el('input', { type: 'checkbox' }); cb.checked = WF.sel.has(w.id); cb.addEventListener('change', () => { cb.checked ? WF.sel.add(w.id) : WF.sel.delete(w.id); selLbl.textContent = tx('w.sel1', { n: WF.sel.size }); });
      const sel = el('select'); STATUSES.forEach(s => sel.appendChild(el('option', { value: s, text: tx('s.' + s) }))); sel.value = it.status || 'inquire';
      const price = el('input', { type: 'number', min: '0', step: '1', placeholder: '—' }); price.value = it.price ?? '';
      const ship = el('input', { type: 'number', min: '0', step: '1', placeholder: tx('w.ship.ph') }); ship.value = it.shipping ?? '';
      const note = el('input', { type: 'text', class: 'note', placeholder: '' }); note.value = it.note || '';
      const warn = el('div', { class: 'sub', text: '' });
      const upd = () => { const cur = item(w.id); cur.status = sel.value; cur.price = price.value === '' ? undefined : Number(price.value); cur.shipping = ship.value === '' ? undefined : Number(ship.value); cur.note = note.value; warn.textContent = cur.status === 'available' && !(cur.price > 0) ? tx('w.price.req') : ''; mark(); renderStatus(); };
      [sel, price, ship, note].forEach(n => n.addEventListener('input', upd)); sel.addEventListener('change', upd);
      tr.append(el('td', {}, cb), el('td', {}, el('img', { src: `../assets/img/works/thumb/${w.id}.webp`, alt: '', loading: 'lazy' })),
        el('td', {}, [el('div', { class: 'ti', text: w.title }), el('div', { class: 'sub', text: [w.yearLabel || w.year || '—', w.wcm ? `${w.hcm} × ${w.wcm} cm` : ''].filter(Boolean).join(' · ') }), warn]),
        el('td', {}, sel), el('td', {}, price), el('td', {}, ship), el('td', {}, note));
      mark(); if (sel.value === 'available' && !(price.value > 0)) warn.textContent = tx('w.price.req');
      body.appendChild(tr);
    });
  }
  fillRows();
}

/* shop settings */
function panelShop(p) {
  const s = S.settings;
  const card = el('div', { class: 'ad-card' }, el('h3', { text: tx('sh.title') }));
  card.appendChild(field(tx('sh.client'), bind(s, 'paypalClientId', el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false' })), tx('sh.client.help')));
  const g = el('div', { class: 'ad-grid' });
  g.appendChild(field(tx('sh.ship'), bind(s, 'shippingEU', el('input', { type: 'number', min: '0', step: '1' }), { num: true }), tx('sh.ship.help')));
  const rc = el('select'); [['buyer', tx('sh.return.buyer')], ['seller', tx('sh.return.seller')]].forEach(([v, l]) => rc.appendChild(el('option', { value: v, text: l }))); rc.value = s.returnCost || 'buyer'; rc.addEventListener('change', () => { s.returnCost = rc.value; renderStatus(); });
  g.appendChild(field(tx('sh.return'), rc));
  g.appendChild(field(tx('sh.estimate'), bind(s, 'returnCostEstimate', el('input', { type: 'text', placeholder: '€150', autocomplete: 'off' })), tx('sh.estimate.help')));
  card.appendChild(g);
  card.appendChild(field(tx('sh.delivery'), bind(s, 'delivery', el('input', { type: 'text', placeholder: tx('sh.delivery.ph') })), tx('sh.delivery.help')));
  card.appendChild(field(tx('sh.form'), bind(s, 'formProvider', el('input', { type: 'text' })), tx('sh.form.help')));
  card.appendChild(el('p', { class: 'ad-warn', text: tx('sh.verify') }));
  p.appendChild(card);
}

/* seller */
function panelSeller(p) {
  const c = S.seller;
  const card = el('div', { class: 'ad-card' }, [el('h3', { text: tx('se.title') }), el('p', { class: 'ad-warn', text: tx('se.help') })]);
  const g = el('div', { class: 'ad-grid' });
  [['name', 'se.name', 'text'], ['street', 'se.street', 'text'], ['postcode', 'se.postcode', 'text'], ['city', 'se.city', 'text'], ['country', 'se.country', 'text'], ['email', 'se.email', 'email'], ['phone', 'se.phone', 'text'], ['vatId', 'se.vatid', 'text']]
    .forEach(([k, lab, type]) => g.appendChild(field(tx(lab), bind(c, k, el('input', { type })))));
  const vat = el('select'); [['unset', tx('se.vat.unset')], ['included', tx('se.vat.included')], ['exempt', tx('se.vat.exempt')], ['outside', tx('se.vat.outside')]].forEach(([v, l]) => vat.appendChild(el('option', { value: v, text: l }))); vat.value = c.vat || 'unset'; vat.addEventListener('change', () => { c.vat = vat.value; renderStatus(); });
  g.appendChild(field(tx('se.vat'), vat, tx('se.vat.help')));
  card.appendChild(g); p.appendChild(card);
}

/* features */
function panelFeatures(p) {
  const card = el('div', { class: 'ad-card' }, el('h3', { text: tx('ft.title') }));
  const toggle = (key, title, desc) => { const cb = el('input', { type: 'checkbox' }); cb.checked = !!S.features[key]; cb.addEventListener('change', () => { S.features[key] = cb.checked; renderStatus(); }); return el('label', { class: 'ad-toggle' }, [cb, el('span', {}, [el('b', { text: title }), el('small', { class: 'help', text: desc })])]); };
  card.append(toggle('shop', tx('ft.shop'), tx('ft.shop.d')), toggle('circle', tx('ft.circle'), tx('ft.circle.d')), el('p', { class: 'ad-warn', text: tx('ft.invest') }));
  p.appendChild(card);
}

/* publish */
function ghDefaults() {
  const host = location.hostname, m = host.match(/^([^.]+)\.github\.io$/);
  const pre = location.pathname.replace(/admin\/?(index\.html)?$/, '').replace(/^\//, '');
  return { repo: m ? `${m[1]}/${host}` : '', branch: 'main', path: pre + 'assets/data/shop.json' };
}
function getGH() { const d = ghDefaults(), j = JSON.parse(ls.get('afm-admin-gh') || '{}'); return { ...d, ...j, token: ss.get('afm-admin-token') || ls.get('afm-admin-token') || '' }; }
function panelPublish(p) {
  const gh = getGH();
  const card = el('div', { class: 'ad-card' }, [el('h3', { text: tx('pu.title') }), el('p', { class: 'help', text: tx('pu.help') })]);
  const repo = el('input', { type: 'text', value: gh.repo, placeholder: 'owner/repo' }), br = el('input', { type: 'text', value: gh.branch }), path = el('input', { type: 'text', value: gh.path });
  const token = el('input', { type: 'password', value: gh.token, autocomplete: 'off', spellcheck: 'false' });
  const rem = el('input', { type: 'checkbox' }); rem.checked = !!ls.get('afm-admin-token');
  const g = el('div', { class: 'ad-grid' }, [field(tx('pu.repo'), repo), field(tx('pu.branch'), br), field(tx('pu.path'), path)]);
  const log = el('div', { class: 'ad-log', role: 'status', 'aria-live': 'polite' });
  const say = (m, cls = '') => { log.innerHTML = ''; log.appendChild(el('span', { class: cls, text: m })); };
  const read = () => { const v = { repo: repo.value.trim(), branch: br.value.trim() || 'main', path: path.value.trim().replace(/^\//, ''), token: token.value.trim() }; ls.set('afm-admin-gh', JSON.stringify({ repo: v.repo, branch: v.branch, path: v.path })); if (rem.checked) { ls.set('afm-admin-token', v.token); ss.del('afm-admin-token'); } else { ss.set('afm-admin-token', v.token); ls.del('afm-admin-token'); } return v; };
  const headers = t => ({ Authorization: `Bearer ${t}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });
  const test = el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pu.test'), onclick: async () => {
    const v = read(); if (!v.repo || !v.token) return say(tx('pu.norepo'), 'bad');
    try { const r = await fetch(`https://api.github.com/repos/${v.repo}`, { headers: headers(v.token) }); if (!r.ok) throw new Error(r.status + ' ' + r.statusText); say(tx('pu.testok', { repo: v.repo }), 'ok'); } catch (e) { say(tx('pu.fail') + ': ' + e.message, 'bad'); }
  } });
  const go = el('button', { type: 'button', class: 'btn btn-primary', text: tx('pu.go'), onclick: async () => {
    const v = read(); if (!v.repo || !v.token || !v.path) return say(tx('pu.norepo'), 'bad');
    const api = `https://api.github.com/repos/${v.repo}/contents/${v.path.split('/').map(encodeURIComponent).join('/')}`;
    const content = JSON.stringify(clean(S), null, 2) + '\n';
    try {
      go.disabled = true; say('…');
      let sha; const cur = await fetch(`${api}?ref=${encodeURIComponent(v.branch)}`, { headers: headers(v.token), cache: 'no-store' });
      if (cur.ok) {
        const cj = await cur.json(); sha = cj.sha;
        if (serverSnap && cj.content) {            // somebody else (another device, a manual commit) changed shop.json since this page loaded?
          let rs = null; const keep = S;
          try { merge(JSON.parse(decodeURIComponent(escape(atob(cj.content.replace(/\s/g, '')))))); rs = snapshot(); } catch (e) { rs = null; } finally { S = keep; }
          if (rs !== null && rs !== serverSnap && !confirm(tx('pu.conflict'))) { say(tx('pu.cancelled')); return; }
        }
      } else if (cur.status !== 404) throw new Error(cur.status + ' ' + cur.statusText);
      const r = await fetch(api, { method: 'PUT', headers: { ...headers(v.token), 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Update shop data (admin)', content: btoa(unescape(encodeURIComponent(content))), branch: v.branch, ...(sha ? { sha } : {}) }) });
      if (!r.ok) throw new Error(r.status + ' ' + ((await r.json().catch(() => ({}))).message || r.statusText));
      const j = await r.json(); baseline = serverSnap = snapshot(); persistDraft(); renderStatus();
      say(tx('pu.ok') + (j.commit && j.commit.html_url ? '\n' + j.commit.html_url : ''), 'ok');
    } catch (e) { say(tx('pu.fail') + ': ' + e.message, 'bad'); } finally { go.disabled = false; }
  } });
  const dl = el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pu.download'), onclick: () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(clean(S), null, 2) + '\n'], { type: 'application/json' })), download: 'shop.json' }); document.body.appendChild(a); a.click(); a.remove(); } });
  const file = el('input', { type: 'file', accept: 'application/json', hidden: true, onchange: async () => { try { merge(JSON.parse(await file.files[0].text())); say(tx('pu.imported'), 'ok'); renderAll(); } catch (e) { say(tx('pu.fail') + ': ' + e.message, 'bad'); } } });
  const imp = el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pu.import'), onclick: () => file.click() });
  card.append(g, field(tx('pu.token'), token), el('label', { class: 'check' }, [rem, el('span', { text: tx('pu.remember') })]), el('p', { class: 'help', text: tx('pu.how') }), el('div', { class: 'ad-actions' }, [test, go, dl, imp, file]), log);
  p.appendChild(card);
}
addEventListener('beforeunload', e => { if (dirty() && !ls.get('afm-admin-draft')) { e.preventDefault(); e.returnValue = ''; } });

/* ───────────── init ───────────── */
function renderAll() { document.documentElement.lang = L; renderTabs(); renderStatus(); renderPanel(); }
(async () => {
  let loaded = false;
  try { const r = await fetch('../assets/data/shop.json?v=' + Date.now(), { cache: 'no-store' }); if (r.ok) { merge(await r.json()); loaded = true; } } catch (e) { /* offline or file:// */ }
  baseline = snapshot(); if (loaded) serverSnap = baseline;
  renderAll();
  if (!loaded) $('#status-card').appendChild(el('p', { class: 'help', text: tx('pu.local') }));
  const draft = ls.get('afm-admin-draft');
  if (draft && draft !== baseline) {
    const box = el('div', { class: 'ad-warn' }, [el('span', { text: tx('pu.draft') + ' ' }),
      el('button', { type: 'button', class: 'link-btn', text: tx('pu.restore'), onclick: () => { try { merge(JSON.parse(draft)); } catch (e) {} box.remove(); renderAll(); } }), ' · ',
      el('button', { type: 'button', class: 'link-btn', text: tx('pu.discard'), onclick: () => { ls.del('afm-admin-draft'); box.remove(); renderStatus(); } })]);
    $('.ad-main').insertBefore(box, $('#status-card'));
  }
})();
})();

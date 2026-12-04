/* Offline test of Code.gs: the Google services, PayPal and the print partners are replaced by simple fakes.
   Run:  node backend/test.js
   It proves the logic (pricing, checks, order of steps, e-mails). It cannot prove that PayPal, Prodigi or Gelato accept the
   requests; do the sandbox walk-through in backend/SETUP.md for that. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'Code.gs'), 'utf8');

const SHOP = {
  settings: { currency: 'EUR' },
  pod: {
    enabled: true,
    products: [
      { id: 'print', kind: 'print', provider: 'prodigi', label: { en: 'Fine art print' }, skuTemplate: 'GLOBAL-FAP-{size}', shipEU: 7.5, shipExtra: 3, enabled: true, sizes: [{ key: 'A3', label: 'A3', price: 60 }, { key: 'A2', label: 'A2', price: 95 }] },
      { id: 'tee', kind: 'tee', provider: 'gelato', label: { en: 'T-shirt' }, skuTemplate: 'tee_{size}_{color}', shipEU: 6, shipExtra: 2, enabled: true, price: 32, sizes: [{ key: 'm', label: 'M' }, { key: 'l', label: 'L' }], colors: [{ key: 'black', label: 'Black' }] },
      { id: 'edition', kind: 'digital', label: { en: 'Digital edition' }, skuTemplate: 'digital', price: 40, enabled: true },
      { id: 'off', kind: 'print', provider: 'prodigi', skuTemplate: 'X', shipEU: 1, price: 5, enabled: false }
    ]
  },
  items: { 'bahia-solano': { prints: true, edition: 2 }, 'nope': { prints: false } }
};

function world(extraProps) {
  const props = Object.assign({ OWNER_EMAIL: 'andres@example.com', SITE_URL: 'https://site.test', PAYPAL_MODE: 'sandbox', PAYPAL_CLIENT_ID: 'CLIENTID12345', PAYPAL_SECRET: 'sec', PRODIGI_KEY: 'pk', GELATO_KEY: 'gk' }, extraProps || {});
  const cache = {}, mails = [], calls = [], rows = [], paypal = { orders: {} };
  const resp = (code, body) => ({ getResponseCode: () => code, getContentText: () => typeof body === 'string' ? body : JSON.stringify(body), getBlob: () => blob(Buffer.from('JPEGDATA'), 'image/jpeg', 'x.jpg') });
  const blob = (bytes, type, name) => ({ bytes, type, name, setName(n) { this.name = n; return this; }, getAs(t) { return blob(Buffer.from('%PDF'), t, this.name); } });
  const ctx = {
    console, JSON, Math, Date, parseInt, Array, Object, String, Number, RegExp, Error, Buffer,
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    MailApp: { sendEmail: o => mails.push(o), getRemainingDailyQuota: () => 99 },
    SpreadsheetApp: { create: () => ({ getId: () => 'SHEET1', getActiveSheet: () => ({ appendRow: r => rows.push(r) }) }), openById: () => ({ getActiveSheet: () => ({ appendRow: r => rows.push(r) }) }) },
    Utilities: {
      base64Encode: s => Buffer.from(s).toString('base64'), base64Decode: s => [...Buffer.from(s, 'base64')],
      newBlob: (bytes, type, name) => blob(Buffer.from(bytes), type, name), getUuid: () => 'uuid-' + Math.random().toString(16).slice(2),
      computeHmacSha256Signature: (m, k) => [...require('crypto').createHmac('sha256', k).update(m).digest()].map(b => (b > 127 ? b - 256 : b)),
      formatDate: () => '2026-12-04'
    },
    UrlFetchApp: {
      fetch(url, o) {
        o = o || {}; calls.push({ url, method: (o.method || 'get').toLowerCase(), headers: o.headers || {}, body: o.payload });
        if (url.startsWith('https://site.test/assets/data/shop.json')) return resp(200, SHOP);
        if (url.startsWith('https://site.test/assets/img/works/print/')) return resp(200, 'img');
        if (url.endsWith('/v1/oauth2/token')) return resp(200, { access_token: 'TOKEN', expires_in: 32000 });
        if (url.endsWith('/v2/checkout/orders') && o.method === 'post') {
          const b = JSON.parse(o.payload), id = 'ORDER' + (Object.keys(paypal.orders).length + 1) + 'ABCDEFGH';
          paypal.orders[id] = { id, status: 'CREATED', purchase_units: [Object.assign({}, b.purchase_units[0])], payer: { email_address: 'buyer@example.com', name: { given_name: 'Eva', surname: 'Muster' } } };
          return resp(201, { id, status: 'CREATED' });
        }
        let m = url.match(/\/v2\/checkout\/orders\/(\w+)\/capture$/);
        if (m) { paypal.orders[m[1]].status = 'COMPLETED'; return resp(201, { status: 'COMPLETED', id: m[1] }); }
        m = url.match(/\/v2\/checkout\/orders\/(\w+)$/);
        if (m) return resp(200, paypal.orders[m[1]]);
        if (url === 'https://api.sandbox.prodigi.com/v4.0/Orders') return resp(200, { outcome: 'Created', order: { id: 'ord_123' } });
        if (url === 'https://order.gelatoapis.com/v4/orders') return resp(200, { id: 'gel-1' });
        return resp(404, 'unexpected ' + url);
      }
    }
  };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const post = b => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }).text);
  const get = p => JSON.parse(ctx.doGet({ parameter: p }).text);
  /** pretend the buyer approved the order on PayPal's page */
  const approve = (id, cc) => { paypal.orders[id].status = 'APPROVED'; paypal.orders[id].purchase_units[0].shipping = { name: { full_name: 'Eva Muster' }, address: { address_line_1: 'Hauptstr. 1', postal_code: '10115', admin_area_2: 'Berlin', country_code: cc || 'DE' } }; };
  return { post, get, props, mails, calls, rows, paypal, approve, cache };
}

let n = 0; const ok = (m) => { n++; console.log('ok  ' + m); };

/* health */
{ const w = world(); const h = w.get({}); assert(h.ok && h.owner && h.site && h.paypal.secret && !h.live && h.paypal.clientId === 'CLIENTID'); assert(!JSON.stringify(h).includes('sec"')); ok('health shows settings, no secrets'); }

/* contact + attachments */
{
  const w = world(); const data = Buffer.from('hello').toString('base64');
  const r = w.post({ action: 'contact', name: 'Eva', email: 'eva@example.com', subject: 'Commission', message: 'A portrait please', files: [{ name: 'ref one.jpg', type: 'image/jpeg', data }] });
  assert(r.ok && r.files === 1); const m = w.mails[0];
  assert.strictEqual(m.to, 'andres@example.com'); assert.strictEqual(m.replyTo, 'eva@example.com'); assert(m.attachments.length === 1 && m.attachments[0].name === 'ref one.jpg' && m.attachments[0].bytes.toString() === 'hello');
  assert(w.post({ action: 'contact', name: 'x', email: 'bad', message: 'hi there' }).error === 'invalid');
  assert(w.post({ action: 'contact', name: 'x', email: 'a@b.co', message: 'hi there', files: [{ name: 'evil.exe', data }] }).error === 'file_type');
  assert(w.post({ action: 'contact', name: 'bot', email: 'a@b.co', message: 'spam', hp: 'x' }).ok && w.mails.length === 1);
  for (let i = 0; i < 4; i++) w.post({ action: 'contact', name: 'x', email: 'rate@b.co', message: 'hi there' });
  assert(w.post({ action: 'contact', name: 'x', email: 'rate@b.co', message: 'hi there' }).error === 'rate');
  ok('contact: mail with attachment, reply-to, validation, honeypot, rate limit');
}

/* create: prices come from the catalogue, not the browser */
{
  const w = world();
  const r = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 2, title: 'Bahía Solano', lang: 'es', price: 1 });
  assert(r.ok && r.total === 60 * 2 + 7.5 + 3, JSON.stringify(r));
  const body = JSON.parse(w.calls.find(c => c.url.endsWith('/v2/checkout/orders') && c.method === 'post').body), pu = body.purchase_units[0];
  assert.strictEqual(pu.amount.value, '130.50'); assert.strictEqual(pu.amount.breakdown.shipping.value, '10.50'); assert.strictEqual(pu.custom_id, 'p1|bahia-solano|print|A3|-|2|es'); assert.strictEqual(body.application_context.shipping_preference, 'GET_FROM_FILE');
  assert.strictEqual(w.post({ action: 'create', workId: 'nope', productId: 'print', size: 'A3', qty: 1 }).error, 'work_not_offered');
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'off', qty: 1 }).error, 'product_off');
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A9', qty: 1 }).error, 'bad_size');
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'tee', size: 'm', qty: 1 }).error, 'bad_color');
  assert.strictEqual(w.post({ action: 'create', workId: 'bad id!', productId: 'print', size: 'A3', qty: 1 }).error, 'invalid');
  ok('create: server-side price + shipping, rejects unknown work/product/size/colour');
}

/* capture: dry run (default) */
{
  const w = world(); const c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A2', qty: 1, title: 'Bahía Solano', lang: 'en' });
  assert(!w.post({ action: 'capture', orderId: c.orderId }).ok);                       // not approved yet
  w.approve(c.orderId, 'DE');
  const r = w.post({ action: 'capture', orderId: c.orderId });
  assert(r.ok && r.status === 'dry-run' && /^AFM-/.test(r.ref), JSON.stringify(r));
  assert(!w.calls.some(x => x.url.includes('prodigi')), 'no call to the printer in dry-run');
  assert(w.mails.length === 2 && w.mails[0].to === 'andres@example.com' && w.mails[1].to === 'buyer@example.com' && /TEST MODE/.test(w.mails[0].body) && /GLOBAL-FAP-A2/.test(w.mails[0].body));
  assert(/legal\.html#withdrawal/.test(w.mails[1].body)); assert(w.rows.length === 2 && w.rows[1][3] === 'dry-run');   // header + the order
  const again = w.post({ action: 'capture', orderId: c.orderId }); assert(again.ok && again.repeat && w.mails.length === 2, 'retry does not repeat anything');
  ok('capture: dry-run mails Andrés + buyer, writes the ledger, retry is idempotent');
}

/* capture: live Prodigi */
{
  const w = world({ POD_LIVE: 'yes' }); const c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1, title: 'Bahía Solano', lang: 'de' }); w.approve(c.orderId, 'FR');
  const r = w.post({ action: 'capture', orderId: c.orderId }); assert(r.ok && r.status === 'sent' && r.partnerId === 'ord_123', JSON.stringify(r));
  const call = w.calls.find(x => x.url === 'https://api.sandbox.prodigi.com/v4.0/Orders'), b = JSON.parse(call.body);
  assert.strictEqual(call.headers['X-API-Key'], 'pk'); assert.strictEqual(b.items[0].sku, 'GLOBAL-FAP-A3'); assert.strictEqual(b.items[0].assets[0].url, 'https://site.test/assets/img/works/print/bahia-solano.jpg'); assert.strictEqual(b.recipient.address.countryCode, 'FR'); assert.strictEqual(b.recipient.address.townOrCity, 'Berlin'); assert.strictEqual(b.items[0].sizing, 'fitPrintArea');
  assert(/Prodigi|Sent to the print partner/.test(w.mails[0].body)); ok('capture: live Prodigi order has the right SKU, file URL, address');
}

/* capture: live Gelato apparel */
{
  const w = world({ POD_LIVE: 'yes', GELATO_DRAFT: 'no' }); const c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'tee', size: 'l', color: 'black', qty: 2, title: 'Bahía Solano' }); w.approve(c.orderId, 'ES');
  assert.strictEqual(c.total, 32 * 2 + 6 + 2);
  const r = w.post({ action: 'capture', orderId: c.orderId }); assert(r.ok && r.status === 'sent' && r.partnerId === 'gel-1', JSON.stringify(r));
  const b = JSON.parse(w.calls.find(x => x.url.includes('gelatoapis')).body);
  assert.strictEqual(b.orderType, 'order'); assert.strictEqual(b.items[0].productUid, 'tee_l_black'); assert.strictEqual(b.items[0].quantity, 2); assert.strictEqual(b.shippingAddress.firstName, 'Eva'); assert.strictEqual(b.shippingAddress.lastName, 'Muster'); assert.strictEqual(b.shippingAddress.country, 'ES'); ok('capture: live Gelato apparel order');
}

/* capture: refusals leave the money untouched */
{
  const w = world(); let c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1 }); w.approve(c.orderId, 'US');
  assert.strictEqual(w.post({ action: 'capture', orderId: c.orderId }).error, 'not_eu'); assert(!w.calls.some(x => x.url.endsWith('/capture')), 'not captured');
  c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1 }); w.approve(c.orderId, 'DE');
  SHOP.pod.products[0].sizes[0].price = 70; delete w.cache.shop;                          // Andrés raises the price in between (and the 30 s catalogue cache has expired)
  assert.strictEqual(w.post({ action: 'capture', orderId: c.orderId }).error, 'price_changed'); assert(!w.calls.some(x => x.url.endsWith('/capture')), 'not captured'); SHOP.pod.products[0].sizes[0].price = 60;
  delete w.cache.shop; w.paypal.orders[c.orderId].purchase_units[0].amount.value = '1.00';                    // tampered order amount
  assert.strictEqual(w.post({ action: 'capture', orderId: c.orderId }).error, 'price_changed');
  ok('capture: refuses non-EU, changed price and tampered amounts without taking payment');
}

/* printer failure never loses the sale */
{
  const w = world({ POD_LIVE: 'yes', PRODIGI_KEY: '' }); const c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1 }); w.approve(c.orderId, 'DE');
  const r = w.post({ action: 'capture', orderId: c.orderId }); assert(r.ok && r.status === 'failed'); assert(/ACTION NEEDED/.test(w.mails[0].body) && /^⚠/.test(w.mails[0].subject)); ok('capture: printer problem → payment kept, Andrés gets an ACTION NEEDED e-mail');
}

/* digital edition + certificate */
{
  const w = world(); const mk = () => { const c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'edition', qty: 1, title: 'Bahía Solano', lang: 'en' }); w.approve(c.orderId, 'DE'); return c; };
  const c1 = mk(); assert.strictEqual(JSON.parse(w.calls.find(x => x.url.endsWith('/v2/checkout/orders') && x.method === 'post').body).application_context.shipping_preference, 'NO_SHIPPING');
  const r1 = w.post({ action: 'capture', orderId: c1.orderId }); assert(r1.ok && r1.status === 'digital' && r1.edition === 1 && /^ED-BAHIA-SOLANO-1-/.test(r1.code), JSON.stringify(r1));
  const buyerMail = w.mails.find(m => m.to === 'buyer@example.com'); assert(buyerMail.attachments.length === 2 && /pdf$/.test(buyerMail.attachments[1].name));
  const v = w.get({ action: 'verify', code: r1.code }); assert(v.valid && v.n === 1 && v.of === 2 && v.work === 'Bahía Solano'); assert(!w.get({ action: 'verify', code: 'ED-FAKE-1-AAAAAAAA' }).valid);
  const r2 = w.post({ action: 'capture', orderId: mk().orderId }); assert(r2.edition === 2);
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'edition', qty: 1 }).error, 'sold_out'); ok('digital edition: numbered, certificate attached, verifiable, edition size enforced');
}

console.log('\nall ' + n + ' groups passed');

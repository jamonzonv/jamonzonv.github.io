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
  const cache = {}, mails = [], calls = [], rows = [], paypal = { orders: {} }, sleeps = [];
  /* a tiny in-memory Google Drive: folders hold folders and files; files have a name, content, sharing, trash flag */
  let fid = 0; const byId = {};
  const mkFile = (name, content, mime, parent) => { const f = { id: 'F' + (++fid), name, content: Buffer.isBuffer(content) ? content : Buffer.from(String(content)), mime, parent, trashed: false, sharing: null, created: new Date(Date.UTC(2026, 11, 5, 10, 0, fid)) };
    const o = { getId: () => f.id, getName: () => f.name, getSize: () => f.content.length, getDateCreated: () => f.created, setContent(c) { f.content = Buffer.from(String(c)); return o; }, setTrashed(t) { f.trashed = t; return o; }, setSharing(a, p) { f.sharing = [a, p]; return o; }, getBlob: () => ({ getDataAsString: () => f.content.toString(), bytes: f.content, name: f.name, setName(n) { this.name = n; return this; } }), _f: f };
    byId[f.id] = { kind: 'file', o, f }; parent._files.push(o); return o; };
  const iter = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const mkFolder = (name, parent) => { const d = { id: 'D' + (++fid), name, _files: [], _dirs: [] };
    const o = { getId: () => d.id, createFolder: n => mkFolder(n, d), getFoldersByName: n => iter(d._dirs.filter(x => x.getName() === n)), getName: () => name,
      getFiles: () => iter(d._files.filter(x => !x._f.trashed)), getFilesByName: n => iter(d._files.filter(x => !x._f.trashed && x.getName() === n)),
      createFile: (a, b2, c) => (typeof a === 'string' ? mkFile(a, b2, c || 'text/plain', d) : mkFile(a.name, a.bytes, a.type, d)), _d: d };
    if (parent) parent._dirs.push(o); byId[d.id] = { kind: 'dir', o }; return o; };
  const drive = { _root: null, createFolder: n => { const o = mkFolder(n, null); drive._root = o; return o; }, getFolderById: id => { if (!byId[id] || byId[id].kind !== 'dir') throw new Error('not found'); return byId[id].o; }, Access: { ANYONE_WITH_LINK: 'LINK' }, Permission: { VIEW: 'VIEW' } };
  const resp = (code, body) => ({ getResponseCode: () => code, getContentText: () => typeof body === 'string' ? body : JSON.stringify(body), getBlob: () => blob(Buffer.from('JPEGDATA'), 'image/jpeg', 'x.jpg') });
  const blob = (bytes, type, name) => ({ bytes, type, name, setName(n) { this.name = n; return this; }, getAs(t) { return blob(Buffer.from('%PDF'), t, this.name); } });
  const ctx = {
    console, JSON, Math, Date, parseInt, Array, Object, String, Number, RegExp, Error, Buffer,
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    DriveApp: drive,
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    MailApp: { sendEmail: o => mails.push(o), getRemainingDailyQuota: () => 99 },
    SpreadsheetApp: { create: () => ({ getId: () => 'SHEET1', getActiveSheet: () => ({ appendRow: r => rows.push(r) }) }), openById: () => ({ getActiveSheet: () => ({ appendRow: r => rows.push(r) }) }) },
    Utilities: {
      base64Encode: s => Buffer.from(s).toString('base64'), base64Decode: s => [...Buffer.from(s, 'base64')],
      newBlob: (bytes, type, name) => blob(Buffer.from(bytes), type, name), getUuid: () => 'uuid-' + Math.random().toString(16).slice(2),
      computeHmacSha256Signature: (m, k) => [...require('crypto').createHmac('sha256', k).update(m).digest()].map(b => (b > 127 ? b - 256 : b)),
      formatDate: () => '2026-12-04', sleep: ms => sleeps.push(ms)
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
  return { post, get, props, mails, calls, rows, paypal, approve, cache, drive, sleeps, byId };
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

/* ───── admin without GitHub: password, content store, history, uploads ───── */
const KEY = 'k'.repeat(24);
{
  const w = world({ ADMIN_KEY: KEY });
  assert.strictEqual(world().post({ action: 'admin_login', key: 'whatever' }).error, 'not_configured');                       // no key set → admin is off
  assert.strictEqual(world({ ADMIN_KEY: 'short' }).post({ action: 'admin_login', key: 'short' }).error, 'not_configured');    // too short to be safe
  let r = w.post({ action: 'admin_login', key: 'wrong' }); assert.strictEqual(r.error, 'denied'); assert(w.sleeps.length === 1, 'slows down guessing');
  r = w.post({ action: 'admin_login', key: KEY.slice(0, -1) + 'x' }); assert.strictEqual(r.error, 'denied');
  r = w.post({ action: 'admin_login', key: KEY }); assert(r.ok && r.rev === 0 && r.data == null && r.health.admin.key === true && !JSON.stringify(r).includes(KEY));
  for (let i = 0; i < 10; i++) w.post({ action: 'admin_login', key: 'nope' + i });                                             // 10 wrong in a row (the right key resets the count) → locked, even for the right key
  assert.strictEqual(w.post({ action: 'admin_login', key: KEY }).error, 'locked');
  assert.strictEqual(w.post({ action: 'admin_save', key: 'x', data: {}, baseRev: 0 }).error, 'locked');
  ok('admin: login needs a long key, wrong keys are slowed and then locked, other actions are locked too');
}
{
  const w = world({ ADMIN_KEY: KEY }), A = o => w.post(Object.assign({ key: KEY }, o));
  assert(w.get({ action: 'site' }).empty, 'nothing published yet');
  let r = A({ action: 'admin_save', baseRev: 0, data: { features: { shop: true }, items: { x: { price: 100, status: 'available' } }, evil: '<script>', texts: { en: { 'hero.title': 'Hi' } } } });
  assert(r.ok && r.rev === 1, JSON.stringify(r));
  const pub = w.get({ action: 'site' }); assert(pub.ok && pub.rev === 1 && pub.data.items.x.price === 100 && pub.data.texts.en['hero.title'] === 'Hi' && pub.data.version === 2 && !('evil' in pub.data) && !('key' in pub.data));
  assert(w.get({ action: 'site', since: '1' }).unchanged, 'the site only downloads when something changed');
  assert.strictEqual(A({ action: 'admin_save', baseRev: 0, data: { items: {} } }).error, 'conflict');                          // stale page → no silent overwrite
  assert.strictEqual(A({ action: 'admin_save', baseRev: 1, data: [] }).error, 'invalid');
  assert.strictEqual(A({ action: 'admin_save', baseRev: 1, data: { items: 'x' } }).error, 'invalid');
  assert.strictEqual(A({ action: 'admin_save', baseRev: 1, data: { texts: { en: { a: 'x'.repeat(460000) } } } }).error, 'too_big');
  assert.strictEqual(w.post({ action: 'admin_save', baseRev: 1, data: {} }).error, 'denied', 'no key, no save');
  r = A({ action: 'admin_save', baseRev: 1, data: { items: { x: { price: 120 } } } }); assert(r.ok && r.rev === 2);
  assert.strictEqual(w.get({ action: 'site' }).data.items.x.price, 120);
  // a cold cache (Apps Script restarts) still serves the same data from Drive
  Object.keys(w.cache).forEach(k => delete w.cache[k]); assert.strictEqual(w.get({ action: 'site' }).data.items.x.price, 120);
  // the orders code now prices from the stored data, not from the website's file
  ok('content store: save → public read, "unchanged" shortcut, conflicts and bad data refused, survives a cold cache');
}
{
  const w = world({ ADMIN_KEY: KEY }), A = o => w.post(Object.assign({ key: KEY }, o));
  A({ action: 'admin_save', baseRev: 0, data: { pod: SHOP.pod, items: SHOP.items, settings: { currency: 'EUR' } } });
  const r = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1, title: 'x' });
  assert(r.ok && r.total === SHOP.pod.products[0].sizes[0].price + 7.5, JSON.stringify(r));
  assert(!w.calls.some(c => c.url.startsWith('https://site.test/assets/data/shop.json')), 'prices were read from the backend, not fetched from the website');
  A({ action: 'admin_save', baseRev: 1, data: { pod: SHOP.pod, items: { 'bahia-solano': { prints: false } }, settings: { currency: 'EUR' } } }); delete w.cache.shop;
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1 }).error, 'work_not_offered');   // "prints" switched off in the admin takes effect at once
  ok('orders use the admin-saved data (instant publishing), no fetch from the website');
}
{
  const w = world({ ADMIN_KEY: KEY }), A = o => w.post(Object.assign({ key: KEY }, o));
  for (let i = 0; i < 45; i++) A({ action: 'admin_save', baseRev: i, data: { items: { x: { price: i } } } });
  const h = A({ action: 'admin_history' }); assert(h.ok && h.items.length === 40 && h.items[0].rev === 44 && h.items[39].rev === 5, h.items.length + ' ' + h.items[0].rev);
  const r = A({ action: 'admin_restore', rev: 30, baseRev: 45 }); assert(r.ok && r.rev === 46);
  assert.strictEqual(w.get({ action: 'site' }).data.items.x.price, 29, 'rev 30 held the data saved with i = 29');
  assert.strictEqual(A({ action: 'admin_restore', rev: 2, baseRev: 46 }).error, 'not_found');    // pruned
  assert.strictEqual(A({ action: 'admin_restore', rev: 30, baseRev: 3 }).error, 'conflict');
  ok('history keeps the last 40 versions, restore creates a new revision (undo of the undo works), old ones are pruned');
}
{
  const w = world({ ADMIN_KEY: KEY }), A = o => w.post(Object.assign({ key: KEY }, o));
  const b64 = Buffer.from('fake-jpeg-bytes').toString('base64');
  const r = A({ action: 'admin_upload', name: 'Mi cuadro (1).jpg', mime: 'image/jpeg', b64 });
  assert(r.ok && r.id && /^[\w.\-]+$/.test(r.name.replace(/^\d{8}-\d{6}-/, '')) && r.size === 15, JSON.stringify(r));
  assert.deepStrictEqual(w.byId[r.id].f.sharing, ['LINK', 'VIEW'], 'shared so the website can show it');
  assert.strictEqual(A({ action: 'admin_upload', name: 'x.exe', mime: 'application/x-msdownload', b64 }).error, 'bad_file');
  assert.strictEqual(A({ action: 'admin_upload', name: 'x.jpg', mime: 'image/jpeg', b64: '' }).error, 'too_big');
  assert.strictEqual(w.post({ action: 'admin_upload', name: 'x.jpg', mime: 'image/jpeg', b64 }).error, 'denied');
  ok('uploads: images only, shared by link, needs the key');
}
{
  const f = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing';
  const w = world({ POD_LIVE: 'yes', ADMIN_KEY: KEY }); const A = o => w.post(Object.assign({ key: KEY }, o));
  A({ action: 'admin_save', baseRev: 0, data: { pod: SHOP.pod, items: { 'bahia-solano': { prints: true, printFile: f } }, settings: { currency: 'EUR' } } });
  const c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1 }); w.approve(c.orderId, 'DE'); const r = w.post({ action: 'capture', orderId: c.orderId });
  assert(r.ok, JSON.stringify(r)); const b = JSON.parse(w.calls.find(x => x.url === 'https://api.sandbox.prodigi.com/v4.0/Orders').body);
  assert.strictEqual(b.items[0].assets[0].url, 'https://drive.usercontent.google.com/download?id=1AbCdEfGhIjKlMnOpQrStUvWxYz&export=download');
  ok('a Google Drive share link as print file is turned into a direct download address for the printer');
}

/* ───── high-quality originals in the shared Drive folder ───── */
{
  const w = world({ ADMIN_KEY: KEY, POD_LIVE: 'yes' }), A = o => w.post(Object.assign({ key: KEY }, o));
  w.props.DRIVE_FOLDER_ID = w.drive.createFolder('WebMarin').getId();
  A({ action: 'admin_save', baseRev: 0, data: { pod: SHOP.pod, items: { 'bahia-solano': { prints: true, edition: 2 } }, settings: { currency: 'EUR' } } });
  const b64 = Buffer.from('HUGE-ORIGINAL-BYTES').toString('base64');
  assert.strictEqual(A({ action: 'admin_upload', kind: 'original', workId: 'bad id!', mime: 'image/jpeg', b64 }).error, 'bad_file');
  assert.strictEqual(A({ action: 'admin_upload', kind: 'original', workId: 'bahia-solano', mime: 'application/pdf', b64 }).error, 'bad_file');
  assert.strictEqual(w.post({ action: 'admin_upload', kind: 'original', workId: 'bahia-solano', mime: 'image/jpeg', b64 }).error, 'denied');
  let r = A({ action: 'admin_upload', kind: 'original', workId: 'bahia-solano', mime: 'image/jpeg', b64 }); assert(r.ok && r.name === 'bahia-solano.jpg', JSON.stringify(r));
  assert.strictEqual(w.byId[r.id].f.sharing, null, 'not public until an order needs it');
  const first = r.id; r = A({ action: 'admin_upload', kind: 'original', workId: 'bahia-solano', mime: 'image/tiff', b64 }); assert(r.ok && r.name === 'bahia-solano.tif' && w.byId[first].f.trashed, 'a new original replaces the old one');
  assert.deepStrictEqual(A({ action: 'admin_originals' }).items.map(x => x.name), ['bahia-solano.tif']);
  // a file dropped into the folder by hand (Drive for desktop) is found too, whatever the extension / capital letters
  w.drive.getFolderById(w.props.DRIVE_FOLDER_ID).getFoldersByName('originals').next().createFile('Cerro-Mecana.JPG', 'x', 'image/jpeg');
  assert.deepStrictEqual(A({ action: 'admin_originals' }).items.map(x => x.name), ['bahia-solano.tif', 'Cerro-Mecana.JPG']);
  // an order uses it: the printer gets a Drive download address, and only now the file is shared
  const c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1 }); w.approve(c.orderId, 'DE');
  const cap = w.post({ action: 'capture', orderId: c.orderId }); assert(cap.ok && cap.status === 'sent', JSON.stringify(cap));
  const body = JSON.parse(w.calls.find(x => x.url === 'https://api.sandbox.prodigi.com/v4.0/Orders').body), url = body.items[0].assets[0].url;
  assert(url.startsWith('https://drive.usercontent.google.com/download?id=' + r.id) && !url.includes('site.test'), url);
  assert.deepStrictEqual(w.byId[r.id].f.sharing, ['LINK', 'VIEW']);
  // the numbered digital edition attaches the original itself (straight from Drive)
  const e = w.post({ action: 'create', workId: 'bahia-solano', productId: 'edition', qty: 1, title: 'B' }); w.approve(e.orderId, 'DE'); const er = w.post({ action: 'capture', orderId: e.orderId });
  assert(er.ok && er.status === 'digital'); const att = w.mails.find(m => m.to === 'buyer@example.com' && m.attachments && m.attachments.length === 2 && /edition-1\.jpg$/.test(m.attachments[0].name));
  assert(att && att.attachments[0].bytes.toString() === 'HUGE-ORIGINAL-BYTES', 'the buyer gets the full-quality file');
  // a work without an original keeps using the site's print folder; an address set in the admin wins over the original
  assert.strictEqual(w.post({ action: 'create', workId: 'nope', productId: 'print', size: 'A3', qty: 1 }).error, 'work_not_offered');
  ok('originals: upload/replace, hand-dropped files found, print order links the Drive original, digital edition attaches it');
}

console.log('\nall ' + n + ' groups passed');

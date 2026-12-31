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
      { id: 'print', kind: 'print', provider: 'prodigi', label: { en: 'Fine art print' }, skuTemplate: 'GLOBAL-FAP-{size}', shipEU: 7.5, shipExtra: 3, enabled: true, sizes: [{ key: 'A3', label: 'A3', price: 60, w: 29.7, h: 42 }, { key: 'A2', label: 'A2', price: 95, w: 42, h: 59.4 }], cutout: true },
      { id: 'tee', kind: 'tee', provider: 'gelato', label: { en: 'T-shirt' }, skuTemplate: 'tee_{size}_{color}', shipEU: 6, shipExtra: 2, enabled: true, price: 32, cutout: true, areaW: 30, areaH: 40, sizes: [{ key: 'm', label: 'M' }, { key: 'l', label: 'L' }], colors: [{ key: 'black', label: 'Black' }] },
      { id: 'edition', kind: 'digital', label: { en: 'Digital edition' }, skuTemplate: 'digital', price: 40, enabled: true },
      { id: 'tote', kind: 'tote', provider: 'gelato', label: { en: 'Tote bag' }, skuTemplate: 'tote_natural', shipEU: 5, shipExtra: 1, enabled: true, price: 25, cutout: true, areaW: 30, areaH: 30 },
      { id: 'cards', kind: 'postcard', provider: 'gelato', label: { en: 'Pack of 10 postcards' }, skuTemplate: 'pack_of_cards_qt_10_pcs_pf_a6_upt_300-gsm-110lb-uncoated_cl_4-4_ct_none_prt_none_sft_none_set_round-8mm_{size}_ept_premium', shipEU: 3.9, shipExtra: 0.6, enabled: true, cutout: true, back: 'postcard', sizes: [{ key: 'A6', label: 'A6', price: 16.9, w: 10.5, h: 14.8, sku: 'ver' }, { key: 'A6-h', label: 'A6 landscape', price: 16.9, w: 14.8, h: 10.5, sku: 'hor' }] },
      { id: 'off', kind: 'print', provider: 'prodigi', skuTemplate: 'X', shipEU: 1, price: 5, enabled: false }
    ]
  },
  items: { 'bahia-solano': { prints: true, edition: 2 }, 'nope': { prints: false } }
};

function world(extraProps) {
  const props = Object.assign({ OWNER_EMAIL: 'andres@example.com', SITE_URL: 'https://site.test', PAYPAL_MODE: 'sandbox', PAYPAL_CLIENT_ID: 'CLIENTID12345', PAYPAL_SECRET: 'sec', PRODIGI_KEY: 'pk', GELATO_KEY: 'gk' }, extraProps || {});
  const cache = {}, mails = [], calls = [], rows = [], paypal = { orders: {} }, sleeps = [], gelato = {};
  /* a tiny in-memory Google Drive: folders hold folders and files; files have a name, content, sharing, trash flag */
  let fid = 0; const byId = {};
  const mkFile = (name, content, mime, parent) => { const f = { id: 'F' + (++fid), name, content: Buffer.isBuffer(content) ? content : Buffer.from(String(content)), mime, parent, trashed: false, sharing: null, created: new Date(Date.now() - 3600000 + fid * 1000) };
    const o = { getId: () => f.id, getName: () => f.name, getSize: () => f.content.length, getDateCreated: () => f.created, setContent(c) { f.content = Buffer.from(String(c)); return o; }, setTrashed(t) { f.trashed = t; return o; }, setSharing(a, p) { f.sharing = [a, p]; return o; }, setName(n) { f.name = n; return o; }, setDescription(d) { f.description = d; return o; }, getBlob: () => ({ getBytes: () => [...f.content], getDataAsString: () => f.content.toString(), bytes: f.content, name: f.name, setName(n) { this.name = n; return this; } }), _f: f };
    byId[f.id] = { kind: 'file', o, f }; parent._files.push(o); return o; };
  const iter = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const mkFolder = (name, parent) => { const d = { id: 'D' + (++fid), name, _files: [], _dirs: [] };
    const o = { getId: () => d.id, createFolder: n => mkFolder(n, d), getFoldersByName: n => iter(d._dirs.filter(x => x.getName() === n)), getName: () => name,
      getFiles: () => iter(d._files.filter(x => !x._f.trashed)), getFilesByName: n => iter(d._files.filter(x => !x._f.trashed && x.getName() === n)),
      createFile: (a, b2, c) => (typeof a === 'string' ? mkFile(a, b2, c || 'text/plain', d) : mkFile(a.name, a.bytes, a.type, d)), _d: d };
    if (parent) parent._dirs.push(o); byId[d.id] = { kind: 'dir', o }; return o; };
  const drive = { _root: null, createFolder: n => { const o = mkFolder(n, null); drive._root = o; return o; }, getFolderById: id => { if (!byId[id] || byId[id].kind !== 'dir') throw new Error('not found'); return byId[id].o; }, Access: { ANYONE_WITH_LINK: 'LINK' }, Permission: { VIEW: 'VIEW' } };
  /* a tiny spreadsheet: sheets of rows (row 1 = header); "rows" is the first sheet (the order ledger) */
  const mkSheet = (name, data) => ({ name, data, getName: () => name, appendRow(r) { data.push(r.slice()); }, getLastRow: () => data.length, getLastColumn: () => data.reduce((m, r) => Math.max(m, r.length), 0),
    getRange(r, c, nr, nc) { nr = nr || 1; nc = nc || 1; return {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, k) => { const v = (data[r - 1 + i] || [])[c - 1 + k]; return v === undefined ? '' : v; })),
      setValues: v => v.forEach((row, i) => row.forEach((x, k) => { while (data.length < r + i) data.push([]); data[r - 1 + i][c - 1 + k] = x; })) }; } });
  const sheets = [mkSheet('Sheet1', rows)];
  const book = { getId: () => 'SHEET1', getSheets: () => sheets, getActiveSheet: () => sheets[0], getSheetByName: n => sheets.find(x => x.name === n) || null, insertSheet: n => { const x = mkSheet(n, []); sheets.push(x); return x; } };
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
    SpreadsheetApp: { create: () => book, openById: id => { if (id !== 'SHEET1') throw new Error('no sheet'); return book; } },
    Utilities: {
      base64Encode: s => Buffer.from(s).toString('base64'), base64Decode: s => [...Buffer.from(s, 'base64')],
      newBlob: (bytes, type, name) => blob(Buffer.from(bytes), type, name), getUuid: () => 'uuid-' + Math.random().toString(16).slice(2),
      computeHmacSha256Signature: (m, k) => [...require('crypto').createHmac('sha256', k).update(m).digest()].map(b => (b > 127 ? b - 256 : b)),
      formatDate: (d, tz, f) => { const p = n => String(n).padStart(2, '0'); return f.replace('yyyy', d.getUTCFullYear()).replace('MM', p(d.getUTCMonth() + 1)).replace('dd', p(d.getUTCDate())).replace('HH', p(d.getUTCHours())).replace('mm', p(d.getUTCMinutes())).replace('ss', p(d.getUTCSeconds())).replace(/\bM\b/, d.getUTCMonth() + 1); }, sleep: ms => sleeps.push(ms)
    },
    UrlFetchApp: {
      fetchAll(reqs) { return reqs.map(q => ctx.UrlFetchApp.fetch(q.url, q)); },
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
        if (m) { const o = paypal.orders[m[1]]; o.status = 'COMPLETED'; const pay = { captures: [{ id: 'CAP' + m[1], status: 'COMPLETED', seller_receivable_breakdown: { paypal_fee: { value: '1.23' } } }] }; o.purchase_units[0].payments = pay; return resp(201, { status: 'COMPLETED', id: m[1], purchase_units: [{ payments: pay }] }); }
        m = url.match(/\/v2\/checkout\/orders\/(\w+)$/);
        if (m) return resp(200, paypal.orders[m[1]]);
        if (url === 'https://api.sandbox.prodigi.com/v4.0/Orders') return resp(200, { outcome: 'Created', order: { id: 'ord_123' } });
        if (url === 'https://order.gelatoapis.com/v4/orders') return resp(200, { id: 'gel-1' });
        m = url.match(/^https:\/\/order\.gelatoapis\.com\/v4\/orders\/([\w-]+)$/);
        if (m) return gelato[m[1]] ? resp(200, gelato[m[1]]) : resp(404, 'no order');
        return resp(404, 'unexpected ' + url);
      }
    }
  };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const post = b => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }).text);
  const get = p => JSON.parse(ctx.doGet({ parameter: p }).text);
  /** pretend the buyer approved the order on PayPal's page */
  const approve = (id, cc) => { paypal.orders[id].status = 'APPROVED'; paypal.orders[id].purchase_units[0].shipping = { name: { full_name: 'Eva Muster' }, address: { address_line_1: 'Hauptstr. 1', postal_code: '10115', admin_area_2: 'Berlin', country_code: cc || 'DE' } }; };
  return { post, get, props, mails, calls, rows, paypal, approve, cache, drive, sleeps, byId, ctx, sheets, gelato };
}

let n = 0; const ok = (m) => { n++; console.log('ok  ' + m); };

/* health */
{ const w = world(); const h = w.get({}); assert(h.ok && h.owner && h.site && h.paypal.secret && !h.live && h.paypal.clientId === 'CLIENTID'); assert(!JSON.stringify(h).includes('sec"')); ok('health shows settings, no secrets'); }
{ const h1 = world({ POD_LIVE: ' Yes ', GELATO_DRAFT: 'No', PAYPAL_MODE: 'LIVE ' }).get({}); assert(h1.live && h1.liveSet && !h1.gelato.draft && h1.paypal.mode === 'live', JSON.stringify(h1));
  const h2 = world({ POD_LIVE: 'maybe', GELATO_DRAFT: 'nope', PAYPAL_MODE: 'sandbox' }).get({}); assert(!h2.live && h2.liveSet && h2.gelato.draft && h2.paypal.mode === 'sandbox');
  const h3 = world({ POD_LIVE: 'on', GELATO_DRAFT: 'Off' }).get({}); assert(h3.live && !h3.gelato.draft, 'on / off are understood too');
  ok('switches typed by hand: case and spaces ignored, unclear values stay on the safe side'); }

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
  assert.strictEqual(pu.amount.value, '130.50'); assert.strictEqual(pu.amount.breakdown.shipping.value, '10.50'); assert.strictEqual(pu.custom_id, 'p1|bahia-solano|print|A3|-|2|es|f'); assert.strictEqual(body.application_context.shipping_preference, 'GET_FROM_FILE');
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
  const buyerMail = w.mails.find(m => m.to === 'buyer@example.com'); assert(buyerMail.attachments.length === 3 && /^certificate-.*pdf$/.test(buyerMail.attachments[1].name) && /^Invoice-\d{4}-0001\.pdf$/.test(buyerMail.attachments[2].name), buyerMail.attachments.map(x => x.name).join());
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
  assert(er.ok && er.status === 'digital'); const att = w.mails.find(m => m.to === 'buyer@example.com' && m.attachments && m.attachments.length === 3 && /edition-1\.jpg$/.test(m.attachments[0].name));
  assert(att && att.attachments[0].bytes.toString() === 'HUGE-ORIGINAL-BYTES', 'the buyer gets the full-quality file');
  // a work without an original keeps using the site's print folder; an address set in the admin wins over the original
  assert.strictEqual(w.post({ action: 'create', workId: 'nope', productId: 'print', size: 'A3', qty: 1 }).error, 'work_not_offered');
  ok('originals: upload/replace, hand-dropped files found, print order links the Drive original, digital edition attaches it');
}

/* ───── a detail of the work chosen by the customer ───── */
const jpeg = (w, h, pad) => Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xFF, 0xC0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]), Buffer.alloc(pad || 400, 7), Buffer.from([0xFF, 0xD9])]);
const cutWorld = props => {
  const w = world(Object.assign({ ADMIN_KEY: KEY, POD_LIVE: 'yes' }, props || {})), A = o => w.post(Object.assign({ key: KEY }, o));
  w.props.DRIVE_FOLDER_ID = w.drive.createFolder('WebMarin').getId();
  A({ action: 'admin_save', baseRev: 0, data: { pod: SHOP.pod, items: { 'bahia-solano': { prints: true, edition: 2 }, 'cerro-mecana': { prints: true } }, settings: { currency: 'EUR' } } });
  const dir = n => w.drive.getFolderById(w.props.DRIVE_FOLDER_ID).getFoldersByName(n).next();
  return { w, A, dir };
};
{
  const jh = jpeg(1200, 1600); const sz = ctxSize(jh); assert(sz.w === 1200 && sz.h === 1600);
  function ctxSize(b) { return world().ctx.jpegSize_([...b].map(x => (x > 127 ? x - 256 : x))); }   // Apps Script hands out signed bytes
  assert.strictEqual(ctxSize(Buffer.from('not a jpeg at all')), null);
  const { w, A, dir } = cutWorld();
  const cut = jh.toString('base64'), crop = { x: 0.2, y: 0.1, w: 0.5, h: 0.5 };
  const c = w.post({ action: 'create', workId: 'bahia-solano', productId: 'tee', size: 'm', color: 'black', qty: 1, title: 'Bahía', design: 'cut', cut, crop });
  assert(c.ok && c.total === 32 + 6, JSON.stringify(c));
  const pu = JSON.parse(w.calls.find(x => x.url.endsWith('/v2/checkout/orders') && x.method === 'post').body).purchase_units[0];
  assert(/\|c$/.test(pu.custom_id), pu.custom_id);
  const saved = dir('cutouts').getFilesByName('cut-' + c.orderId + '.jpg'); assert(saved.hasNext(), 'the detail image is stored in Drive');
  const file = saved.next(); assert.strictEqual(file._f.sharing, null, 'private until paid'); assert(/"crop":\[0\.2,0\.1,0\.5,0\.5\]/.test(file._f.description) && /1200x1600/.test(file._f.description));
  w.approve(c.orderId, 'DE'); const r = w.post({ action: 'capture', orderId: c.orderId });
  assert(r.ok && r.status === 'sent', JSON.stringify(r));
  const g = JSON.parse(w.calls.find(x => x.url === 'https://order.gelatoapis.com/v4/orders').body);
  assert.strictEqual(g.items[0].files[0].url, 'https://drive.usercontent.google.com/download?id=' + file.getId() + '&export=download&confirm=t');
  assert.strictEqual(file._f.name, 'paid-' + c.orderId + '.jpg'); assert.deepStrictEqual(file._f.sharing, ['LINK', 'VIEW'], 'shared by an unguessable link only now, for the printer');
  assert(!JSON.stringify(g).includes('bahia-solano.jpg') && !g.items[0].files[0].url.includes('site.test'), 'not the work\'s own file');
  const lr = w.rows[w.rows.length - 1]; assert.strictEqual(lr[15], 'cut'); const mail = w.mails.find(m => m.to === 'andres@example.com'); assert(/DETAIL chosen by the customer/.test(mail.body) && /paid-/.test(mail.body));
  const rep2 = w.post({ action: 'capture', orderId: c.orderId }); assert(rep2.repeat && w.calls.filter(x => x.url === 'https://order.gelatoapis.com/v4/orders').length === 1, 'a retry is never sent twice');
  // the whole artwork is still ordered the old way
  const full = w.post({ action: 'create', workId: 'bahia-solano', productId: 'tee', size: 'm', color: 'black', qty: 1, title: 'B' });
  assert(full.ok && !dir('cutouts').getFilesByName('cut-' + full.orderId + '.jpg').hasNext());
  ok('detail order: image checked and stored, printer gets the detail (not the original), made public only when paid, ledger + mail say so');
}
{
  const { w } = cutWorld(), mk = (cut, extra) => w.post(Object.assign({ action: 'create', workId: 'bahia-solano', productId: 'tee', size: 'm', color: 'black', qty: 1, design: 'cut', cut }, extra || {}));
  const b = (x, y) => jpeg(x, y).toString('base64');
  assert.strictEqual(mk(undefined).error, 'cut_missing');
  assert.strictEqual(mk(Buffer.from('x'.repeat(300)).toString('base64')).error, 'cut_bad');                 // not a JPEG
  assert.strictEqual(mk(b(1600, 1600)).error, 'cut_shape');                                                     // proportions of the print area are kept
  assert.strictEqual(mk(b(600, 800)).error, 'cut_small');                                                       // 51 dpi: would print blurry
  assert.strictEqual(mk('A'.repeat(9 * 1048576)).error, 'cut_big');
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'edition', qty: 1, design: 'cut', cut: b(1200, 1600) }).error, 'cut_off');   // no detail for a digital edition
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A3', qty: 1, design: 'cut', cut: b(1100, 1556) }).ok, true);   // paper: the area is the paper size (A3 → 94 dpi)
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'print', size: 'A2', qty: 1, design: 'cut', cut: b(1100, 1556) }).error, 'cut_small');   // the same image is too small for A2
  assert.strictEqual(w.post({ action: 'create', workId: 'bahia-solano', productId: 'tote', qty: 1, design: 'cut', cut: b(1100, 1100) }).ok, true);
  assert.strictEqual(w.calls.filter(x => x.url.endsWith('/v2/checkout/orders') && x.method === 'post').length, 2, 'no PayPal order was created for a refused image');
  ok('detail order: wrong, too small, badly shaped or oversized images are refused before any money moves; sizes are checked against the print area');
}
{
  const { w, dir } = cutWorld(), cutB = jpeg(1200, 1600).toString('base64');
  const mk = () => w.post({ action: 'create', workId: 'bahia-solano', productId: 'tee', size: 'm', color: 'black', qty: 1, design: 'cut', cut: cutB });
  const a = mk(), b = mk(); w.approve(b.orderId, 'DE'); w.post({ action: 'capture', orderId: b.orderId });   // b is paid, a is abandoned
  const fa = dir('cutouts').getFilesByName('cut-' + a.orderId + '.jpg').next(), fb = dir('cutouts').getFilesByName('paid-' + b.orderId + '.jpg').next();
  fa._f.created = new Date(Date.now() - 5 * 86400000); fb._f.created = new Date(Date.now() - 5 * 86400000);
  const c = mk(); assert(c.ok);
  assert(fa._f.trashed && !fb._f.trashed, 'an unpaid detail older than 3 days is removed, a paid one stays');
  w.approve(c.orderId, 'DE'); dir('cutouts').getFilesByName('cut-' + c.orderId + '.jpg').next().setTrashed(true);
  const before = w.calls.filter(x => x.url.endsWith('/capture')).length;
  assert.strictEqual(w.post({ action: 'capture', orderId: c.orderId }).error, 'cut_missing');
  assert.strictEqual(w.calls.filter(x => x.url.endsWith('/capture')).length, before, 'the payment is not captured when the detail image is gone');
  ok('detail order: abandoned images are pruned, paid ones kept; a missing image stops the payment');
}
{
  const { w, dir } = cutWorld(), front = jpeg(1240, 1748).toString('base64'), back = jpeg(1240, 1748).toString('base64');
  const mk = extra => w.post(Object.assign({ action: 'create', workId: 'bahia-solano', productId: 'cards', size: 'A6', qty: 2, title: 'Bahía', design: 'cut', cut: front, back }, extra || {}));
  assert.strictEqual(mk({ back: undefined }).error, 'cut_missing', 'a two-sided card needs its back');
  assert.strictEqual(mk({ back: jpeg(1748, 1240).toString('base64') }).error, 'cut_shape', 'the back has the shape of the card');
  assert.strictEqual(mk({ back: jpeg(300, 423).toString('base64') }).error, 'cut_small', 'the back is sharp enough');
  const c = mk(); assert(c.ok && c.total === 38.3, JSON.stringify(c));
  const bf = dir('cutouts').getFilesByName('back-' + c.orderId + '.jpg'); assert(bf.hasNext(), 'the back is stored');
  const file = bf.next(); assert.strictEqual(file._f.sharing, null, 'private until paid');
  w.approve(c.orderId, 'DE'); const r = w.post({ action: 'capture', orderId: c.orderId }); assert(r.ok && r.status === 'sent', JSON.stringify(r));
  const g = JSON.parse(w.calls.find(x => x.url === 'https://order.gelatoapis.com/v4/orders').body), it = g.items[0];
  assert.strictEqual(it.productUid, 'pack_of_cards_qt_10_pcs_pf_a6_upt_300-gsm-110lb-uncoated_cl_4-4_ct_none_prt_none_sft_none_set_round-8mm_ver_ept_premium');
  assert.deepStrictEqual(it.files.map(f => f.type), ['default', 'back']); assert.strictEqual(it.quantity, 2);
  assert.strictEqual(it.files[1].url, 'https://drive.usercontent.google.com/download?id=' + file.getId() + '&export=download&confirm=t');
  assert.strictEqual(file._f.name, 'paidback-' + c.orderId + '.jpg'); assert.deepStrictEqual(file._f.sharing, ['LINK', 'VIEW']);
  assert(/Back of the card: https:\/\/drive/.test(w.mails.find(m => m.to === 'andres@example.com').body));
  const h = w.post({ action: 'create', workId: 'bahia-solano', productId: 'cards', size: 'A6-h', qty: 1, design: 'cut', cut: jpeg(1748, 1240).toString('base64'), back: jpeg(1748, 1240).toString('base64') }); assert(h.ok, JSON.stringify(h));
  const x = mk(); w.approve(x.orderId, 'DE'); dir('cutouts').getFilesByName('back-' + x.orderId + '.jpg').next().setTrashed(true);
  assert.strictEqual(w.post({ action: 'capture', orderId: x.orderId }).error, 'cut_missing', 'no capture without the back');
  const t = w.post({ action: 'create', workId: 'bahia-solano', productId: 'tee', size: 'm', color: 'black', qty: 1, title: 'B' }); w.approve(t.orderId, 'DE'); w.post({ action: 'capture', orderId: t.orderId });
  const gt = JSON.parse(w.calls.filter(x => x.url === 'https://order.gelatoapis.com/v4/orders').pop().body); assert.strictEqual(gt.items[0].files.length, 1, 'one-sided products send one file');
  ok('two-sided cards: the back is checked, stored, sent to Gelato as type "back" with the front, made public only when paid');
}
{
  const { w, A, dir } = cutWorld(), m = jpeg(4000, 2800, 5000).toString('base64');
  assert.strictEqual(A({ action: 'admin_upload', kind: 'master', workId: 'bahia-solano', mime: 'image/png', b64: m }).error, 'bad_file');
  assert.strictEqual(A({ action: 'admin_upload', kind: 'master', workId: 'bahia-solano', mime: 'image/jpeg', b64: Buffer.from('nope nope').toString('base64') }).error, 'too_big');
  assert.strictEqual(w.post({ action: 'admin_upload', kind: 'master', workId: 'bahia-solano', mime: 'image/jpeg', b64: m }).error, 'denied');
  const r = A({ action: 'admin_upload', kind: 'master', workId: 'bahia-solano', mime: 'image/jpeg', b64: m }); assert(r.ok && r.name === 'bahia-solano.jpg', JSON.stringify(r));
  const old = r.id; A({ action: 'admin_upload', kind: 'master', workId: 'bahia-solano', mime: 'image/jpeg', b64: m }); assert(w.byId[old].f.trashed, 'replaces the previous master');
  assert.deepStrictEqual(A({ action: 'admin_originals' }).masters, ['bahia-solano']);
  const g = w.get({ action: 'master', id: 'bahia-solano' }); assert(g.ok && g.mime === 'image/jpeg' && Buffer.from(g.b64, 'base64').equals(Buffer.from(m, 'base64')), 'customers\' browsers can read the master');
  assert.strictEqual(w.get({ action: 'master', id: 'cerro-mecana' }).error, 'no_master');
  assert.strictEqual(w.get({ action: 'master', id: 'nope' }).error, 'work_not_offered');
  assert.strictEqual(w.get({ action: 'master', id: '../x' }).error, 'invalid');
  assert.strictEqual(dir('masters').getFiles().hasNext(), true);
  ok('masters: uploaded by the admin (JPEG only, replaced on re-upload), served only for works that offer products, listed in the admin');
}

/* ───── admin: orders, invoices, password, bookkeeping ───── */
{
  const { w, A } = cutWorld({ SHOP_SELLER: '' });
  A({ action: 'admin_save', baseRev: 1, data: { pod: SHOP.pod, items: { 'bahia-solano': { prints: true, edition: 5 } }, settings: { currency: 'EUR' }, seller: { name: 'Andrés Felipe Marín', street: 'Atelierweg 1', postcode: '10115', city: 'Berlin', country: 'Deutschland', email: 'shop@example.com', vat: 'exempt' } } });
  const buy = (extra) => { const c = w.post(Object.assign({ action: 'create', workId: 'bahia-solano', productId: 'tee', size: 'm', color: 'black', qty: 1, title: 'Bahía Solano', lang: 'de' }, extra || {})); w.approve(c.orderId, 'DE'); return { c, r: w.post({ action: 'capture', orderId: c.orderId }) }; };
  const a = buy();
  assert(a.r.ok && a.r.invoice === '2026-0001' || /^\d{4}-0001$/.test(a.r.invoice), JSON.stringify(a.r));
  const own = w.mails.filter(m => m.to === 'andres@example.com').pop(), cust = w.mails.filter(m => m.to === 'buyer@example.com').pop();
  assert(/Invoice: \d{4}-0001/.test(own.body) && own.attachments.length === 1 && /^Rechnung-\d{4}-0001\.pdf$/.test(own.attachments[0].name), 'Andrés gets the invoice');
  assert(/Rechnung \d{4}-0001/.test(cust.body) && cust.attachments.some(x => /^Rechnung-/.test(x.name)), 'the customer gets the invoice, in German');
  const head = w.rows[0], last = w.rows[w.rows.length - 1], col = h => last[head.indexOf(h)];
  assert.strictEqual(head.length, 31); assert.strictEqual(col('mode'), 'sandbox', 'a test payment is marked as one'); assert(/^\d{4}-0001$/.test(col('invoice')) && col('capture id') === 'CAP' + a.c.orderId && col('paypal fee') === 1.23 && col('payment') === 'COMPLETED' && col('lang') === 'de' && col('unit') === 32 && col('shipping') === 6);
  assert(/Bahía Solano — T-shirt, M, Black/.test(col('item')), col('item'));
  const b2 = buy(); assert(/^\d{4}-0002$/.test(b2.r.invoice), 'numbers follow on without gaps');
  // the invoice itself
  const invFile = w.byId[col('invoice file')].f; assert(/^Rechnung-/.test(invFile.name));
  // status from Gelato and PayPal
  w.gelato['gel-1'] = { id: 'gel-1', fulfillmentStatus: 'shipped', items: [{ fulfillments: [{ trackingCode: 'TRK1', trackingUrl: 'https://track.example/TRK1' }] }], receipts: [{ transactionType: 'order', totalInclVat: 14.5 }] };
  w.paypal.orders[a.c.orderId].purchase_units[0].payments.refunds = [{ status: 'COMPLETED', amount: { value: '10.00' } }];
  assert.strictEqual(w.post({ action: 'admin_orders' }).error, 'denied');
  const o = A({ action: 'admin_orders', refresh: 'force' }); assert(o.ok && o.orders.length === 2 && o.checked === 4, 'checked ' + o.checked + ' ' + o.orders.length);
  const oa = o.orders.find(x => x.paypal === a.c.orderId);
  assert(oa.partnerStatus === 'shipped' && oa.tracking[0].code === 'TRK1' && oa.tracking[0].url === 'https://track.example/TRK1' && oa.cost === 14.5 && oa.refunded === 10 && oa.fee === 1.23 && /drive\.google\.com\/file\/d\//.test(oa.invoiceUrl), JSON.stringify(oa));
  assert(o.paypal === 'sandbox' && o.gelatoDraft === true && o.live === true);
  assert(o.orders.every(x => x.test === true), 'sandbox orders are test orders');
  const again = A({ action: 'admin_orders', refresh: 'auto' }); assert.strictEqual(again.checked, 0, 'just checked: not asked again for 30 minutes');
  w.gelato['gel-1'].fulfillmentStatus = 'delivered'; A({ action: 'admin_orders', refresh: 'force' });
  const n0 = w.calls.filter(x => /gelatoapis\.com\/v4\/orders\/gel-1/.test(x.url)).length; A({ action: 'admin_orders', refresh: 'force' });
  assert.strictEqual(w.calls.filter(x => /gelatoapis\.com\/v4\/orders\/gel-1/.test(x.url)).length, n0, 'a delivered order is not asked about again');
  // an invoice for an older order (paid before invoices existed)
  w.rows.push([new Date('2026-11-02T10:00:00Z'), 'AFM-OLD00001', 'OLDPAYPAL0001', 'sent', 'Cerro Mecana', 'tote', 'tote_natural', 2, 55, 'EUR', 'Eva Muster', 'eva@example.com', JSON.stringify({ address_line_1: 'Hauptstr. 1', postal_code: '10115', admin_area_2: 'Berlin', country_code: 'DE' }), 'gel-9', '', 'full']);
  const iv = A({ action: 'admin_invoice', ref: 'AFM-OLD00001' }); assert(iv.ok && /^2026-0003$/.test(iv.invoice) && /drive\.google/.test(iv.url), JSON.stringify(iv));
  assert.strictEqual(A({ action: 'admin_invoice', ref: 'AFM-OLD00001' }).invoice, iv.invoice, 'asked again: the same invoice, no new number');
  assert.strictEqual(A({ action: 'admin_invoice', ref: 'NOPE' }).error, 'not_found');
  // bookkeeping
  const pdf = Buffer.from('%PDF-1.4 receipt').toString('base64');
  assert.strictEqual(A({ action: 'admin_book_add', entry: { type: 'expense', category: 'exp.goods', date: '2026-12-01', amount: 40, party: 'Gelato' } }).ok, true);
  const e2 = A({ action: 'admin_book_add', entry: { type: 'expense', category: 'exp.material', date: '2026-12-03', amount: '12.50', party: 'Boesner', description: 'Canvas' }, file: { name: 'quittung.pdf', mime: 'application/pdf', b64: pdf } });
  assert(e2.ok && /drive\.google/.test(e2.receipt));
  assert.strictEqual(A({ action: 'admin_book_add', entry: { type: 'expense', category: 'inc.shop', date: '2026-12-03', amount: 5 } }).error, 'invalid', 'category must fit the type');
  assert.strictEqual(A({ action: 'admin_book_add', entry: { type: 'income', category: 'inc.originals', date: '2026-13-40', amount: 5 } }).error, 'invalid');
  assert.strictEqual(A({ action: 'admin_book_add', entry: { type: 'income', category: 'inc.originals', date: '2026-12-03', amount: -5 } }).error, 'invalid');
  assert.strictEqual(A({ action: 'admin_book_add', entry: { type: 'expense', category: 'exp.other', date: '2026-12-03', amount: 5 }, file: { name: 'x.exe', mime: 'application/x-msdownload', b64: pdf } }).error, 'bad_file');
  assert.strictEqual(w.post({ action: 'admin_book_add', entry: { type: 'income', category: 'inc.other', date: '2026-12-03', amount: 5 } }).error, 'denied');
  A({ action: 'admin_book_add', entry: { type: 'income', category: 'inc.originals', date: '2025-06-01', amount: 900, party: 'Collector' } });
  const bk = A({ action: 'admin_books', year: 2026 }); assert(bk.ok && bk.orders.length === 3 && bk.entries.length === 2, JSON.stringify(bk).slice(0, 300));
  assert(bk.entries.find(x => x.category === 'exp.material').amount === 12.5 && bk.entries.every(x => x.status === 'ok'));
  assert.strictEqual(A({ action: 'admin_books', year: 2025 }).entries.length, 1);
  assert(A({ action: 'admin_book_void', id: e2.id }).ok); assert.strictEqual(A({ action: 'admin_books', year: 2026 }).entries.find(x => x.id === e2.id).status, 'void', 'voided, never deleted');
  // a new admin password
  assert.strictEqual(A({ action: 'admin_password', newKey: 'short' }).error, 'weak_key');
  assert.strictEqual(A({ action: 'admin_password', newKey: KEY }).error, 'same_key');
  assert.strictEqual(w.post({ action: 'admin_password', key: 'wrong-wrong-wrong-wrong', newKey: 'a-brand-new-long-password' }).error, 'denied');
  assert(A({ action: 'admin_password', newKey: 'a-brand-new-long-password' }).ok);
  assert.strictEqual(A({ action: 'admin_orders' }).error, 'denied', 'the old password stops working');
  assert(w.post({ action: 'admin_orders', key: 'a-brand-new-long-password' }).ok);
  ok('admin: orders with PayPal + Gelato status, tracking, costs and refunds; invoices (numbered, PDF to buyer + Andrés, also for old orders); bookkeeping entries with receipts, voiding; password change');
}

console.log('\nall ' + n + ' groups passed');

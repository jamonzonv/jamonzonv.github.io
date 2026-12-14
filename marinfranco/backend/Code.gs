/**
 * Andrés Felipe Marín — site backend.  A free Google Apps Script web app (no server, no card, no domain).
 *
 *   contact   the contact / commission form, with reference files attached, sent as an e-mail to Andrés
 *   create    a print / merchandise order: re-prices it from the public shop.json and creates the PayPal order
 *   capture   takes the PayPal payment, then sends the order to the print partner (Prodigi or Gelato)
 *   health    shows which settings are in place (no secrets)
 *   verify    certificate lookup for numbered digital editions
 *   site      the published website data (prices, availability, texts, new works): the site reads it, the admin writes it
 *   admin_*   sign-in, save, image upload, originals list, history and restore for the admin page (needs ADMIN_KEY)
 *
 * Setup: backend/SETUP.md.  Secrets live in Project Settings → Script properties, never in this file or on the site.
 * Everything here runs on Google's servers under the account that deploys it.
 */

const VERSION = '1.3.0';
const EU = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];
const FILE_OK = /\.(jpe?g|png|webp|gif|heic|heif|avif|pdf)$/i;
const LIMITS = { files: 6, fileBytes: 9 * 1048576, totalBytes: 14 * 1048576, message: 8000, perEmailPerHour: 4, allPerHour: 40 };

/* ───────────── entry points ───────────── */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'verify') return json_(verify_(p.code));
    if (p.action === 'site') return json_(siteGet_(p));
    if (p.action === 'master') return json_(masterGet_(p));
    return json_(health_());
  } catch (err) { return json_(fail_(err)); }
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }
  try {
    switch (b && b.action) {
      case 'contact': return json_(contact_(b));
      case 'create': return json_(createOrder_(b));
      case 'capture': return json_(captureOrder_(b));
      case 'admin_login': return json_(adminLogin_(b));
      case 'admin_save': return json_(adminSave_(b));
      case 'admin_upload': return json_(adminUpload_(b));
      case 'admin_originals': return json_(adminOriginals_(b));
      case 'admin_history': return json_(adminHistory_(b));
      case 'admin_restore': return json_(adminRestore_(b));
      default: return json_({ ok: false, error: 'unknown_action' });
    }
  } catch (err) { return json_(fail_(err)); }
}

/* ───────────── small helpers ───────────── */
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const prop_ = (k, d) => { const v = PropertiesService.getScriptProperties().getProperty(k); return v == null || v === '' ? (d === undefined ? '' : d) : v; };
const setProp_ = (k, v) => PropertiesService.getScriptProperties().setProperty(k, v);
const err_ = (code, detail) => { const e = new Error(code); e.code = code; e.detail = detail; return e; };
const round2_ = n => Math.round(n * 100) / 100;
const int_ = (v, lo, hi) => Math.min(hi, Math.max(lo, parseInt(v, 10) || lo));
const clean_ = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
const siteUrl_ = () => prop_('SITE_URL').replace(/\/+$/, '');
const owner_ = () => prop_('OWNER_EMAIL');
function fail_(err) {
  const code = err && err.code ? err.code : 'server';
  if (code === 'server') console.error(err && err.stack || err);
  return { ok: false, error: code, detail: err && err.detail ? String(err.detail).slice(0, 300) : undefined };
}
function throttle_(key, max) {
  const cache = CacheService.getScriptCache(), n = parseInt(cache.get(key) || '0', 10);
  if (n >= max) throw err_('rate');
  cache.put(key, String(n + 1), 3600);
}
function http_(url, opt) {
  const o = Object.assign({ muteHttpExceptions: true }, opt || {});
  const r = UrlFetchApp.fetch(url, o), txt = r.getContentText(); let j = null;
  try { j = JSON.parse(txt); } catch (e) { /* not json */ }
  return { code: r.getResponseCode(), json: j, text: txt };
}

/* ───────────── health ───────────── */
function health_() {
  const mode = prop_('PAYPAL_MODE', 'sandbox');
  return {
    ok: true, version: VERSION,
    owner: !!owner_(), site: !!siteUrl_(),
    paypal: { mode, clientId: prop_('PAYPAL_CLIENT_ID').slice(0, 8), secret: !!prop_('PAYPAL_SECRET') },
    prodigi: { key: !!prop_('PRODIGI_KEY'), sandbox: prop_('PRODIGI_SANDBOX', 'yes') === 'yes' },
    gelato: { key: !!prop_('GELATO_KEY'), draft: prop_('GELATO_DRAFT', 'yes') === 'yes' },
    live: prop_('POD_LIVE') === 'yes',
    admin: { key: prop_('ADMIN_KEY').length >= 16, folder: !!prop_('DRIVE_FOLDER_ID'), saved: !!prop_('SITE_REV') },
    mailQuota: (() => { try { return MailApp.getRemainingDailyQuota(); } catch (e) { return null; } })()
  };
}

/* ───────────── contact form ───────────── */
function contact_(b) {
  if (b.hp) return { ok: true };                                   // honeypot: pretend all is well
  if (!owner_()) throw err_('not_configured', 'OWNER_EMAIL');
  const name = clean_(b.name, 120), email = clean_(b.email, 160), subject = clean_(b.subject, 200);
  const message = String(b.message || '').replace(/\u0000/g, '').slice(0, LIMITS.message);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.trim().length < 3) throw err_('invalid');
  throttle_('rl:' + email.toLowerCase(), LIMITS.perEmailPerHour);
  throttle_('rl:all', LIMITS.allPerHour);
  const files = Array.isArray(b.files) ? b.files : [];
  if (files.length > LIMITS.files) throw err_('too_many_files');
  let total = 0;
  const blobs = files.map(f => {
    const fname = clean_(f && f.name, 120).replace(/[\\/:*?"<>|]+/g, '_') || 'file';
    if (!FILE_OK.test(fname)) throw err_('file_type', fname);
    const bytes = Utilities.base64Decode(String(f.data || ''));
    if (bytes.length > LIMITS.fileBytes) throw err_('file_big', fname);
    total += bytes.length; if (total > LIMITS.totalBytes) throw err_('files_big');
    return Utilities.newBlob(bytes, clean_(f.type, 80) || 'application/octet-stream', fname);
  });
  const opt = { to: owner_(), replyTo: email, name: 'Website — ' + (name || email), subject: '[Website] ' + (subject || 'Message'), body: message + '\n\n—\nSent from the website contact form. Reply to answer ' + name + ' <' + email + '>.' };
  if (blobs.length) opt.attachments = blobs;
  MailApp.sendEmail(opt);
  return { ok: true, files: blobs.length };
}

/* ───────────── catalogue (the public shop.json is the single source of truth for prices) ───────────── */
function loadShop_() {
  const stored = readSite_();                                       // the admin's data lives in this backend: no fetch from the website needed
  if (stored) return stored;
  const cache = CacheService.getScriptCache(), hit = cache.get('shop');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* refetch */ } }
  if (!siteUrl_()) throw err_('not_configured', 'SITE_URL');
  const r = http_(siteUrl_() + '/assets/data/shop.json?v=' + Date.now());
  if (r.code !== 200 || !r.json) throw err_('catalogue');
  try { cache.put('shop', JSON.stringify(r.json), 30); } catch (e) { /* too big: skip caching */ }
  return r.json;
}

/** Re-prices an order from the catalogue. Never trusts a price that came from the browser. */
function quote_(shop, q) {
  const pod = shop.pod || {};
  if (!pod.enabled) throw err_('pod_off');
  const item = (shop.items || {})[q.workId];
  if (!item || !item.prints) throw err_('work_not_offered');
  const prod = (pod.products || []).find(p => p.id === q.productId && p.enabled);
  if (!prod) throw err_('product_off');
  const sizes = prod.sizes || [], colors = prod.colors || [];
  const size = sizes.length ? sizes.find(s => s.key === q.size) : null;
  if (sizes.length && !size) throw err_('bad_size');
  const color = colors.length ? colors.find(c => c.key === q.color) : null;
  if (colors.length && !color) throw err_('bad_color');
  const digital = prod.kind === 'digital';
  const design = q.design === 'cut' ? 'cut' : 'full';                // 'cut' = a detail of the work chosen by the customer (an image made in the browser)
  const area = size && Number(size.w) > 0 && Number(size.h) > 0 ? { w: Number(size.w), h: Number(size.h) } : Number(prod.areaW) > 0 && Number(prod.areaH) > 0 ? { w: Number(prod.areaW), h: Number(prod.areaH) } : null;
  if (design === 'cut' && (digital || !prod.cutout)) throw err_('cut_off');
  if (design === 'cut' && !area) throw err_('no_area');
  if (digital) { const cap = Number(item.edition || prod.edition || 0); if (cap && parseInt(prop_('ed_' + q.workId, '0'), 10) >= cap) throw err_('sold_out'); }   // refuse before any money moves
  const qty = digital ? 1 : int_(q.qty, 1, 5);
  const unit = Number(size && size.price != null && size.price !== '' ? size.price : prod.price);
  if (!(unit > 0)) throw err_('no_price');
  const ship = digital ? 0 : round2_(Number(prod.shipEU || 0) + Number(prod.shipExtra || 0) * (qty - 1));
  if (!digital && !(Number(prod.shipEU) >= 0 && prod.shipEU !== null && prod.shipEU !== '')) throw err_('no_shipping');
  const cur = (shop.settings && shop.settings.currency) || 'EUR';
  const sku = String(prod.skuTemplate || '').replace('{size}', size ? size.sku || size.key : '').replace('{color}', color ? color.sku || color.key : '');
  if (!sku) throw err_('no_sku');
  const back = !digital && !!prod.back;                              // a two-sided card: the browser also sends the back (title, artist, address lines, stamp box)
  if (back && !area) throw err_('no_area');
  return { prod, item, size, color, qty, unit, ship, total: round2_(unit * qty + ship), currency: cur, sku, digital, design, area, back };
}

/* ───────────── PayPal (server side: the price is decided here) ───────────── */
const ppBase_ = () => prop_('PAYPAL_MODE', 'sandbox') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
function ppToken_() {
  const cache = CacheService.getScriptCache(), hit = cache.get('pptoken');
  if (hit) return hit;
  if (!prop_('PAYPAL_CLIENT_ID') || !prop_('PAYPAL_SECRET')) throw err_('not_configured', 'PAYPAL');
  const r = http_(ppBase_() + '/v1/oauth2/token', { method: 'post', payload: 'grant_type=client_credentials', headers: { Authorization: 'Basic ' + Utilities.base64Encode(prop_('PAYPAL_CLIENT_ID') + ':' + prop_('PAYPAL_SECRET')) } });
  if (r.code !== 200 || !r.json || !r.json.access_token) throw err_('paypal_auth');
  cache.put('pptoken', r.json.access_token, Math.min(Math.max((r.json.expires_in || 600) - 120, 60), 21000));
  return r.json.access_token;
}
function pp_(method, path, body, requestId) {
  const headers = { Authorization: 'Bearer ' + ppToken_() };
  if (requestId) headers['PayPal-Request-Id'] = requestId;
  const o = { method, headers, contentType: 'application/json' };
  if (body !== undefined) o.payload = JSON.stringify(body);
  return http_(ppBase_() + path, o);
}

/** custom_id carries the order's parameters; it is re-priced from the catalogue again at capture time. */
const packRef_ = q => ['p1', q.workId, q.productId, q.size || '-', q.color || '-', q.qty, q.lang || 'en', q.design === 'cut' ? 'c' : 'f'].join('|');
function unpackRef_(s) {
  const a = String(s || '').split('|');
  if (a[0] !== 'p1' || a.length < 7) throw err_('bad_ref');
  return { workId: a[1], productId: a[2], size: a[3] === '-' ? '' : a[3], color: a[4] === '-' ? '' : a[4], qty: a[5], lang: a[6], design: a[7] === 'c' ? 'cut' : 'full' };
}
const SAFE_ID = /^[\w-]{1,80}$/;

function createOrder_(b) {
  throttle_('rl:create', 150);
  const q = { workId: String(b.workId || ''), productId: String(b.productId || ''), size: String(b.size || ''), color: String(b.color || ''), qty: b.qty, lang: /^(en|es|de)$/.test(b.lang) ? b.lang : 'en', design: b.design === 'cut' ? 'cut' : 'full' };
  if (!SAFE_ID.test(q.workId) || !SAFE_ID.test(q.productId) || !/^[\w.-]{0,40}$/.test(q.size + q.color)) throw err_('invalid');
  const shop = loadShop_(), z = quote_(shop, q);
  q.qty = z.qty;
  let cut = null;
  if (z.design === 'cut') { throttle_('rl:cut', 60); cut = checkCut_(b.cut, z.area); }   // refuse a bad image before any money moves
  const back = z.back ? checkCut_(b.back, z.area) : null;              // the back of a card: the same checks (JPEG, shape, sharpness, size)
  const title = clean_(b.title, 90) || q.workId;
  const label = clean_(z.prod.label && (z.prod.label.en || z.prod.label) || z.prod.kind, 40);
  const name = (label + ' — ' + title).slice(0, 127);
  const v = n => n.toFixed(2), cur = z.currency;
  const pu = {
    reference_id: q.workId, custom_id: packRef_(q), description: name,
    amount: { currency_code: cur, value: v(z.total), breakdown: { item_total: { currency_code: cur, value: v(z.unit * z.qty) }, shipping: { currency_code: cur, value: v(z.ship) } } },
    items: [{ name, unit_amount: { currency_code: cur, value: v(z.unit) }, quantity: String(z.qty), category: z.digital ? 'DIGITAL_GOODS' : 'PHYSICAL_GOODS', sku: z.sku.slice(0, 127) }]
  };
  const r = pp_('post', '/v2/checkout/orders', { intent: 'CAPTURE', purchase_units: [pu], application_context: { shipping_preference: z.digital ? 'NO_SHIPPING' : 'GET_FROM_FILE', user_action: 'PAY_NOW', brand_name: 'Andrés Felipe Marín' } });
  if (r.code >= 300 || !r.json || !r.json.id) throw err_('paypal_create', r.text);
  if (cut) saveCut_(r.json.id, cut, b.crop);
  if (back) saveCut_(r.json.id, back, null, 'back');
  return { ok: true, orderId: r.json.id, total: z.total, currency: cur };
}

function captureOrder_(b) {
  const id = String(b.orderId || '');
  if (!/^[A-Z0-9]{10,32}$/i.test(id)) throw err_('invalid');
  const done = prop_('o_' + id);
  if (done) return Object.assign({ ok: true, repeat: true }, JSON.parse(done));          // a retry: report the earlier result
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const again = prop_('o_' + id); if (again) return Object.assign({ ok: true, repeat: true }, JSON.parse(again));
    const got = pp_('get', '/v2/checkout/orders/' + id);
    if (got.code !== 200 || !got.json) throw err_('paypal_get');
    const ord = got.json, pu = ord.purchase_units && ord.purchase_units[0];
    if (!pu || ord.status !== 'APPROVED') throw err_('not_approved', ord.status);
    const q = unpackRef_(pu.custom_id), shop = loadShop_(), z = quote_(shop, q);   // price as it is *now*
    if (!pu.amount || pu.amount.currency_code !== z.currency || Number(pu.amount.value).toFixed(2) !== z.total.toFixed(2)) throw err_('price_changed');
    const ship = pu.shipping || {}, addr = ship.address || {};
    if (!z.digital && EU.indexOf(addr.country_code) < 0) throw err_('not_eu');
    if (z.design === 'cut') { if (!cutFor_(id)) throw err_('cut_missing'); q.cut = id; }
    if (z.back) { if (!cutFor_(id, 'back')) throw err_('cut_missing'); q.back = id; }
    const cap = pp_('post', '/v2/checkout/orders/' + id + '/capture', {}, 'cap-' + id);
    if (cap.code >= 300 || !cap.json || cap.json.status !== 'COMPLETED') throw err_('paypal_capture', cap.text);
    const buyer = { name: (ship.name && ship.name.full_name) || (ord.payer && ord.payer.name && [ord.payer.name.given_name, ord.payer.name.surname].filter(Boolean).join(' ')) || '', email: (ord.payer && ord.payer.email_address) || '', phone: (ord.payer && ord.payer.phone && ord.payer.phone.phone_number && ord.payer.phone.phone_number.national_number) || '', address: addr };
    const desc = String(pu.description || ''), title = desc.indexOf(' — ') > -1 ? desc.split(' — ').slice(1).join(' — ') : desc;   // set by us in createOrder_, not by the browser
    const result = fulfil_(id, q, z, shop, buyer, { title });
    setProp_('o_' + id, JSON.stringify(result));
    return Object.assign({ ok: true }, result);
  } finally { lock.releaseLock(); }
}

/* ───────────── a customer's chosen detail of a work ───────────── */
/** Width and height of a JPEG, read from its header. null when it is not a JPEG. */
function jpegSize_(b) {
  if (!b || b.length < 4 || (b[0] & 255) !== 0xFF || (b[1] & 255) !== 0xD8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if ((b[i] & 255) !== 0xFF) { i++; continue; }
    const m = b[i + 1] & 255;
    if (m === 0xFF) { i++; continue; }
    if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    const len = ((b[i + 2] & 255) << 8) | (b[i + 3] & 255);
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: ((b[i + 5] & 255) << 8) | (b[i + 6] & 255), w: ((b[i + 7] & 255) << 8) | (b[i + 8] & 255) };
    i += 2 + len;
  }
  return null;
}
/** The image the browser made of the chosen detail: a JPEG, not too big, sharp enough for the print area, with the right proportions. */
function checkCut_(b64, area) {
  if (typeof b64 !== 'string' || b64.length < 100) throw err_('cut_missing');
  if (b64.length > CUT_MAX * 1.4) throw err_('cut_big');
  let bytes; try { bytes = Utilities.base64Decode(b64); } catch (e) { throw err_('cut_bad'); }
  if (bytes.length > CUT_MAX) throw err_('cut_big');
  const d = jpegSize_(bytes);
  if (!d || !(d.w > 0 && d.h > 0)) throw err_('cut_bad');
  if (Math.abs((d.w / d.h) / (area.w / area.h) - 1) > 0.04) throw err_('cut_shape');
  if (d.w / (area.w / 2.54) < CUT_MIN_DPI || d.h / (area.h / 2.54) < CUT_MIN_DPI) throw err_('cut_small', d.w + 'x' + d.h);
  return { bytes, w: d.w, h: d.h };
}
/* file names in the Drive folder cutouts: cut-<PayPal id>.jpg (a detail) and back-<PayPal id>.jpg (the back of a card); paid-… and paidback-… once paid */
const cutNames_ = (ppId, kind) => kind === 'back' ? ['back-' + ppId + '.jpg', 'paidback-' + ppId + '.jpg'] : ['cut-' + ppId + '.jpg', 'paid-' + ppId + '.jpg'];
function saveCut_(ppId, cut, crop, kind) {
  const dir = sub_('cutouts'), limit = Date.now() - CUT_KEEP_DAYS * 86400000, it = dir.getFiles();
  while (it.hasNext()) { const f = it.next(), n = f.getName(); if ((n.indexOf('cut-') === 0 || n.indexOf('back-') === 0) && f.getDateCreated().getTime() < limit) f.setTrashed(true); }   // images of orders that were never paid
  const f = dir.createFile(Utilities.newBlob(cut.bytes, 'image/jpeg', cutNames_(ppId, kind)[0]));
  const c = crop && typeof crop === 'object' ? ['x', 'y', 'w', 'h'].map(k => Math.round(Math.min(1, Math.max(0, Number(crop[k]) || 0)) * 1000) / 1000) : null;
  try { f.setDescription(JSON.stringify({ px: cut.w + 'x' + cut.h, crop: c })); } catch (e) { /* not important */ }
}
function cutFor_(ppId, kind) {
  if (!prop_('DRIVE_FOLDER_ID')) return null;
  const dir = sub_('cutouts');
  for (const n of cutNames_(ppId, kind)) { const it = dir.getFilesByName(n); if (it.hasNext()) return it.next(); }
  return null;
}

/* ───────────── print partners ───────────── */
/** A Google Drive share link or file id becomes a direct-download address the printer can fetch. */
function driveDirect_(f) {
  const m = String(f).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
  return m ? 'https://drive.usercontent.google.com/download?id=' + m[1] + '&export=download' : f;
}
/** The high-quality original of a work: the file <work-id>.jpg (or .png/.tif/…) in the Drive folder "originals". null when there is none. */
function originalFor_(workId) {
  if (!prop_('DRIVE_FOLDER_ID')) return null;
  try {
    const want = String(workId).toLowerCase(), it = sub_('originals').getFiles();
    while (it.hasNext()) { const f = it.next(); if (f.getName().replace(/\.[^.]+$/, '').toLowerCase() === want) return f; }
  } catch (e) { console.error('originals: ' + e); }
  return null;
}
/** Where the print partner downloads the file from. Order of preference: an address set in the admin → the original in Drive → the site's own print folder. */
function printUrl_(shop, workId, prod, share, q) {
  if (q && q.cut) {                                                          // a detail chosen by the customer: its own image, not the work's original
    const cf = cutFor_(q.cut); if (!cf) throw err_('cut_missing');
    if (share !== false) { try { cf.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.error('sharing: ' + e); } }
    return 'https://drive.usercontent.google.com/download?id=' + cf.getId() + '&export=download&confirm=t';
  }
  const it = (shop.items || {})[workId] || {};
  const own = prod.kind === 'tee' || prod.kind === 'hoodie' ? it.apparelFile : '';
  const f = driveDirect_(own || it.printFile || '');
  if (f) return /^https:\/\//.test(f) ? f : siteUrl_() + '/' + String(f).replace(/^\/+/, '');
  const o = originalFor_(workId);
  if (o) {
    if (share !== false) { try { o.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.error('sharing: ' + e); } }   // the printer fetches it by link; the link is unguessable
    return 'https://drive.usercontent.google.com/download?id=' + o.getId() + '&export=download&confirm=t';
  }
  return siteUrl_() + '/assets/img/works/print/' + workId + '.jpg';
}
/** The back of a two-sided card, made in the customer's browser and checked when the order was created. */
function backUrl_(q, share) {
  const bf = cutFor_(q.back, 'back'); if (!bf) throw err_('cut_missing');
  if (share !== false) { try { bf.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.error('sharing: ' + e); } }
  return 'https://drive.usercontent.google.com/download?id=' + bf.getId() + '&export=download&confirm=t';
}
/** The same file as bytes (for the digital edition e-mailed to the buyer): straight from Drive when it is there, else downloaded. */
function printBlob_(shop, workId, prod) {
  const it = (shop.items || {})[workId] || {};
  if (!it.printFile) { const o = originalFor_(workId); if (o) return o.getBlob(); }
  return UrlFetchApp.fetch(printUrl_(shop, workId, prod)).getBlob();
}
function splitName_(full) { const p = clean_(full, 120).split(/\s+/); return { first: p.shift() || '', last: p.join(' ') || p[0] || '-' }; }

function sendToProdigi_(ref, q, z, shop, buyer) {
  const key = prop_('PRODIGI_KEY'); if (!key) throw err_('not_configured', 'PRODIGI_KEY');
  const base = prop_('PRODIGI_SANDBOX', 'yes') === 'yes' ? 'https://api.sandbox.prodigi.com/v4.0' : 'https://api.prodigi.com/v4.0';
  const a = buyer.address;
  const payload = {
    merchantReference: ref, idempotencyKey: ref, shippingMethod: z.prod.shippingMethod || 'Standard',
    recipient: { name: buyer.name, email: buyer.email, phoneNumber: buyer.phone || undefined, address: { line1: a.address_line_1 || '', line2: a.address_line_2 || '', postalOrZipCode: a.postal_code || '', countryCode: a.country_code, townOrCity: a.admin_area_2 || '', stateOrCounty: a.admin_area_1 || '' } },
    items: [{ merchantReference: ref + '-1', sku: z.sku, copies: z.qty, sizing: z.prod.sizing || 'fitPrintArea', assets: [{ printArea: 'default', url: printUrl_(shop, q.workId, z.prod, undefined, q) }] }]
  };
  return { payload, send: () => http_(base + '/Orders', { method: 'post', contentType: 'application/json', headers: { 'X-API-Key': key }, payload: JSON.stringify(payload) }), ok: r => r.code < 300 && r.json && (r.json.outcome === 'Created' || r.json.outcome === 'CreatedWithIssues'), id: r => r.json && r.json.order && r.json.order.id };
}
function sendToGelato_(ref, q, z, shop, buyer) {
  const key = prop_('GELATO_KEY'); if (!key) throw err_('not_configured', 'GELATO_KEY');
  const a = buyer.address, n = splitName_(buyer.name);
  const payload = {
    orderType: prop_('GELATO_DRAFT', 'yes') === 'yes' ? 'draft' : 'order', orderReferenceId: ref, customerReferenceId: ref, currency: z.currency,
    items: [{ itemReferenceId: ref + '-1', productUid: z.sku, files: [{ type: 'default', url: printUrl_(shop, q.workId, z.prod, undefined, q) }].concat(q.back ? [{ type: 'back', url: backUrl_(q) }] : []), quantity: z.qty }],
    shipmentMethodUid: z.prod.shippingMethod || 'normal',
    shippingAddress: { firstName: n.first, lastName: n.last, addressLine1: a.address_line_1 || '', addressLine2: a.address_line_2 || '', city: a.admin_area_2 || '', postCode: a.postal_code || '', state: a.admin_area_1 || '', country: a.country_code, email: buyer.email, phone: buyer.phone || '' }
  };
  return { payload, send: () => http_('https://order.gelatoapis.com/v4/orders', { method: 'post', contentType: 'application/json', headers: { 'X-API-KEY': key }, payload: JSON.stringify(payload) }), ok: r => r.code < 300 && r.json && !!r.json.id, id: r => r.json && r.json.id };
}

/** After the money is taken: ledger, print order, e-mails. A problem with the printer never loses the sale — Andrés is told what to do. */
function fulfil_(paypalId, q, z, shop, buyer, req) {
  const ref = 'AFM-' + paypalId.slice(-8).toUpperCase();
  const title = clean_(req && req.title, 90) || q.workId;
  const res = { ref, status: 'manual', provider: z.prod.provider || '', note: '' };
  let printOrder = null, partner = null;
  if (q.cut) { try { const cf = cutFor_(q.cut); if (cf && cf.getName().indexOf('cut-') === 0) cf.setName('paid-' + q.cut + '.jpg'); } catch (e) { console.error(e); } }   // paid: no longer pruned
  if (q.back) { try { const bf = cutFor_(q.back, 'back'); if (bf && bf.getName().indexOf('back-') === 0) bf.setName('paidback-' + q.back + '.jpg'); } catch (e) { console.error(e); } }
  try {
    if (z.digital) {
      res.status = 'digital'; Object.assign(res, deliverDigital_(ref, q, z, shop, buyer, title));
    } else if (prop_('POD_LIVE') !== 'yes') {
      res.status = 'dry-run'; res.note = 'POD_LIVE is not "yes": nothing was sent to the printer.';
      partner = (z.prod.provider === 'gelato' ? sendToGelato_ : sendToProdigi_)(ref, q, z, shop, buyer);
    } else {
      partner = (z.prod.provider === 'gelato' ? sendToGelato_ : sendToProdigi_)(ref, q, z, shop, buyer);
      printOrder = partner.send();
      if (partner.ok(printOrder)) { res.status = 'sent'; res.partnerId = partner.id(printOrder); }
      else { res.status = 'failed'; res.note = 'The print partner refused the order: ' + String(printOrder.text).slice(0, 400); }
    }
  } catch (e) { res.status = 'failed'; res.note = 'Could not reach the print partner: ' + (e.code || e.message) + (e.detail ? ' (' + e.detail + ')' : ''); }
  try { ledger_([new Date(), ref, paypalId, res.status, title, z.prod.id, z.sku, z.qty, z.total, z.currency, buyer.name, buyer.email, JSON.stringify(buyer.address), res.partnerId || '', res.note, z.design]); } catch (e) { console.error(e); }
  try { mailOrder_(res, ref, paypalId, q, z, shop, buyer, title, partner); } catch (e) { console.error(e); }
  delete res.attachments;                                                     // blobs must not end up in the stored result
  return res;
}

/* ───────────── e-mails and ledger ───────────── */
const T = {
  en: { subj: 'Your order', hello: 'Thank you for your order.', ship: 'Andrés will have it made and shipped to the address you gave PayPal. You will receive tracking information from the print partner when it ships.', digital: 'Your numbered digital edition and its certificate are attached.', terms: 'Terms, withdrawal information and the model withdrawal form', total: 'Total paid', item: 'Item', ref: 'Order reference', bye: 'Questions? Just reply to this e-mail.' },
  es: { subj: 'Tu pedido', hello: 'Gracias por tu pedido.', ship: 'Andrés lo hará producir y enviar a la dirección que indicaste en PayPal. Recibirás el seguimiento del socio de impresión cuando se envíe.', digital: 'Adjuntamos tu edición digital numerada y su certificado.', terms: 'Condiciones, información sobre el desistimiento y formulario modelo de desistimiento', total: 'Total pagado', item: 'Artículo', ref: 'Referencia del pedido', bye: '¿Dudas? Responde a este correo.' },
  de: { subj: 'Ihre Bestellung', hello: 'Vielen Dank für Ihre Bestellung.', ship: 'Andrés lässt sie anfertigen und an die bei PayPal angegebene Adresse versenden. Die Sendungsverfolgung erhalten Sie vom Druckpartner, sobald versandt wird.', digital: 'Ihre nummerierte digitale Edition und das Zertifikat sind angehängt.', terms: 'AGB, Widerrufsbelehrung und Muster-Widerrufsformular', total: 'Gesamtbetrag', item: 'Artikel', ref: 'Bestellnummer', bye: 'Fragen? Antworten Sie einfach auf diese E-Mail.' }
};
function mailOrder_(res, ref, paypalId, q, z, shop, buyer, title, partner) {
  const when = { sent: 'Sent to the print partner.', 'dry-run': 'TEST MODE: nothing was sent to the printer (set POD_LIVE to "yes" to go live).', failed: 'ACTION NEEDED: the order was NOT placed with the printer. The customer has paid. Place it by hand (the print order is below) or refund in PayPal.', manual: 'Place this order by hand.', digital: 'Digital edition delivered by e-mail.' }[res.status];
  const lines = [
    when, res.note, '',
    'Order ' + ref + '  (PayPal ' + paypalId + ')', 'Work: ' + title + '  [' + q.workId + ']',
    'Item: ' + (z.prod.label && z.prod.label.en || z.prod.kind) + (z.size ? ' / ' + z.size.key : '') + (z.color ? ' / ' + z.color.key : '') + ' × ' + z.qty,
    'SKU: ' + z.sku + '  via ' + (z.prod.provider || '—'), 'Paid: ' + z.total.toFixed(2) + ' ' + z.currency + '  (items ' + (z.unit * z.qty).toFixed(2) + ' + shipping ' + z.ship.toFixed(2) + ')',
    'Customer: ' + buyer.name + ' <' + buyer.email + '>' + (buyer.phone ? '  ' + buyer.phone : ''),
    'Ship to: ' + [buyer.address.address_line_1, buyer.address.address_line_2, buyer.address.postal_code, buyer.address.admin_area_2, buyer.address.admin_area_1, buyer.address.country_code].filter(Boolean).join(', '),
    'Design: ' + (z.design === 'cut' ? 'a DETAIL chosen by the customer (image in the Drive folder cutouts, named paid-' + paypalId + '.jpg)' : 'the whole artwork'),
    'Print file: ' + (z.digital ? '' : printUrl_(shop, q.workId, z.prod, false, q)),
    q.back ? 'Back of the card: ' + backUrl_(q, false) + '  (Drive folder cutouts, paidback-' + paypalId + '.jpg)' : undefined, ''
  ];
  if (partner && res.status !== 'sent') lines.push('Print order (for a manual order):', JSON.stringify(partner.payload, null, 1));
  if (res.partnerId) lines.push('Partner order id: ' + res.partnerId);
  lines.push('', 'Before it ships: check the payment in PayPal, and send the customer the terms + withdrawal information if this e-mail was not sent to them (see README).');
  MailApp.sendEmail({ to: owner_(), subject: (res.status === 'failed' ? '⚠ ' : '') + 'Shop order ' + ref + ' — ' + res.status, body: lines.filter(l => l !== undefined).join('\n') });
  if (buyer.email) {
    const t = T[q.lang] || T.en, base = siteUrl_();
    const body = [t.hello, '', t.item + ': ' + title + ' — ' + (z.prod.label && (z.prod.label[q.lang] || z.prod.label.en) || z.prod.kind) + (z.size ? ' (' + (z.size.label || z.size.key) + ')' : '') + (z.color ? ', ' + (z.color.label || z.color.key) : '') + ' × ' + z.qty,
      t.total + ': ' + z.total.toFixed(2) + ' ' + z.currency, t.ref + ': ' + ref, '', z.digital ? t.digital : t.ship, '', t.terms + ': ' + base + '/legal.html#withdrawal', base + '/legal.html#terms', '', t.bye, 'Andrés Felipe Marín'].join('\n');
    const opt = { to: buyer.email, replyTo: owner_(), name: 'Andrés Felipe Marín', subject: t.subj + ' ' + ref, body };
    if (res.attachments) opt.attachments = res.attachments;
    MailApp.sendEmail(opt);
  }
}
function ledger_(row) {
  let id = prop_('LEDGER_ID'), ss;
  if (id) ss = SpreadsheetApp.openById(id);
  else { ss = SpreadsheetApp.create('Marín Franco — shop orders'); id = ss.getId(); setProp_('LEDGER_ID', id); ss.getActiveSheet().appendRow(['time', 'ref', 'paypal', 'status', 'work', 'product', 'sku', 'qty', 'total', 'currency', 'customer', 'email', 'address', 'partner id', 'note', 'design']); }
  ss.getActiveSheet().appendRow(row);
}

/* ───────────── numbered digital editions + certificate ───────────── */
function signKey_() { let k = prop_('SIGN_SECRET'); if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); setProp_('SIGN_SECRET', k); } return k; }
function sign_(msg) { return Utilities.computeHmacSha256Signature(msg, signKey_()).map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('').slice(0, 8).toUpperCase(); }

function deliverDigital_(ref, q, z, shop, buyer, title) {
  const cap = Number(z.item.edition || z.prod.edition || 0);                           // 0 = open edition
  const key = 'ed_' + q.workId, n = parseInt(prop_(key, '0'), 10) + 1;
  if (cap && n > cap) throw err_('sold_out');
  setProp_(key, String(n));
  const code = ('ED-' + q.workId + '-' + n + '-' + sign_(q.workId + '|' + n)).toUpperCase().slice(0, 60);
  const date = Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd');
  setProp_('v_' + code, JSON.stringify({ work: title, n, of: cap || 0, date, id: q.workId }));
  const html = '<div style="font-family:Georgia,serif;padding:48px;border:2px solid #222"><p style="letter-spacing:.2em;font-size:12px">CERTIFICATE OF A NUMBERED DIGITAL EDITION</p><h1 style="font-weight:400;font-style:italic">' + esc_(title) + '</h1><p>Andrés Felipe Marín</p><p style="font-size:22px">Edition ' + n + (cap ? ' of ' + cap : '') + '</p><p>Issued ' + date + '<br>Certificate code <b>' + code + '</b></p><p style="font-size:13px">Check this certificate at ' + esc_(siteUrl_()) + '/verify.html#' + code + '<br>The file is licensed for private, non-commercial use. Copyright stays with the artist.</p></div>';
  const cert = Utilities.newBlob(html, 'text/html', 'certificate.html').getAs('application/pdf').setName('certificate-' + code + '.pdf');
  const img = printBlob_(shop, q.workId, z.prod).setName(q.workId + '-edition-' + n + '.jpg');
  return { code, edition: n, attachments: [img, cert] };
}
const esc_ = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function verify_(code) {
  const c = clean_(code, 80).toUpperCase(), v = c && prop_('v_' + c);
  return v ? Object.assign({ ok: true, valid: true, code: c }, JSON.parse(v)) : { ok: true, valid: false };
}


/* ───────────── site content store: replaces "publish through GitHub" ─────────────
 * The admin saves ONE json document (prices, availability, shop and seller settings, prints & merch products, texts, new works, CV).
 * It lives in the Google Drive folder given by DRIVE_FOLDER_ID (default: a new folder "WebMarin"):
 *   site-data/site.json        the live document          history/site-r00012.json  the last 40 versions (undo)
 *   uploads/                   images added through the admin (shared as "anyone with the link": they are shown on the website)
 * The website reads it with  ?action=site  (cached); only someone with ADMIN_KEY can change it. */
const IMG_ORIG = /^image\/(jpeg|png|webp|tiff)$/;
const SITE_KEYS = ['version', 'rev', 'updated', 'features', 'settings', 'seller', 'items', 'pod', 'works', 'texts', 'cv', 'hero'];
const CUT_MAX = 6 * 1048576, CUT_MIN_DPI = 90, MASTER_MAX = 9 * 1048576, CUT_KEEP_DAYS = 3;   // a customer's chosen detail: size limit, lowest accepted print resolution, days an unpaid one is kept
const SITE_MAX = 450000, HISTORY_KEEP = 40, UPLOAD_MAX = 24 * 1048576, IMG_OK = /^image\/(jpeg|png|webp|gif)$/;

/** Run this once from the editor (Run → makeAdminKey → View → Logs) to create the admin password. */
function makeAdminKey() {
  if (prop_('ADMIN_KEY').length >= 16) { console.log('ADMIN_KEY is already set. To replace it, delete the script property ADMIN_KEY and run this again.'); return; }
  const k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 28);
  setProp_('ADMIN_KEY', k);
  console.log('Your admin key (copy it now, keep it private): ' + k);
}

function adminCheck_(key) {
  const real = prop_('ADMIN_KEY');
  if (real.length < 16) throw err_('not_configured', 'ADMIN_KEY (at least 16 characters: run makeAdminKey)');
  const cache = CacheService.getScriptCache(), fails = parseInt(cache.get('adm_fail') || '0', 10);
  if (fails >= 10) throw err_('locked');                                     // 10 wrong keys in 15 minutes: wait
  const a = String(key == null ? '' : key);
  let diff = a.length ^ real.length;                                         // compare in constant time
  for (let i = 0; i < real.length; i++) diff |= (a.charCodeAt(i) || 0) ^ real.charCodeAt(i);
  if (diff !== 0) { cache.put('adm_fail', String(fails + 1), 900); Utilities.sleep(1200); throw err_('denied'); }
  if (fails) cache.remove('adm_fail');
}

function root_() {
  const id = prop_('DRIVE_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { throw err_('folder_not_found', 'DRIVE_FOLDER_ID'); } }
  const f = DriveApp.createFolder('WebMarin'); setProp_('DRIVE_FOLDER_ID', f.getId()); return f;
}
function sub_(name) {
  const r = root_(), it = r.getFoldersByName(name);
  return it.hasNext() ? it.next() : r.createFolder(name);
}
function siteFile_() { const it = sub_('site-data').getFilesByName('site.json'); return it.hasNext() ? it.next() : null; }
function cacheDrop_() { CacheService.getScriptCache().remove('site:n'); }
function readSite_() {                                                       // the live document, or null before the first save
  const cache = CacheService.getScriptCache(), n = parseInt(cache.get('site:n') || '0', 10);
  if (n) {
    let txt = '';
    for (let i = 0; i < n && txt !== null; i++) { const c = cache.get('site:' + i); txt = c == null ? null : txt + c; }
    if (txt) { try { return JSON.parse(txt); } catch (e) { /* fall through to Drive */ } }
  }
  if (!prop_('SITE_REV')) return null;                                       // nothing saved yet: skip Drive entirely (also keeps the shop working without the folder)
  const f = siteFile_(); if (!f) return null;
  const txt = f.getBlob().getDataAsString(), data = JSON.parse(txt);
  const parts = txt.match(/[\s\S]{1,30000}/g) || [];
  try { parts.forEach((c, i) => cache.put('site:' + i, c, 600)); cache.put('site:n', String(parts.length), 600); } catch (e) { /* cache full: fine */ }
  return data;
}
const pad_ = n => ('00000' + n).slice(-5);
function sanitizeSite_(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw err_('invalid');
  const o = {}; SITE_KEYS.forEach(k => { if (d[k] !== undefined) o[k] = d[k]; });
  ['features', 'settings', 'seller', 'items', 'pod', 'works', 'texts', 'cv', 'hero'].forEach(k => { if (o[k] != null && (typeof o[k] !== 'object' || Array.isArray(o[k]))) throw err_('invalid', k); });
  if (JSON.stringify(o).length > SITE_MAX) throw err_('too_big');
  o.version = 2; return o;
}
function snapshot_(cur) {
  const h = sub_('history');
  h.createFile('site-r' + pad_(cur.rev || 0) + '.json', JSON.stringify(cur), 'application/json');
  const files = [], it = h.getFiles(); while (it.hasNext()) files.push(it.next());
  files.sort((a, b) => (a.getName() < b.getName() ? 1 : -1)).slice(HISTORY_KEEP).forEach(f => f.setTrashed(true));
}
function saveSite_(data, baseRev) {
  const next = sanitizeSite_(data), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const cur = readSite_(), curRev = cur && cur.rev ? cur.rev : 0;
    if (Number(baseRev || 0) !== curRev) throw err_('conflict', String(curRev));   // somebody else saved since this admin page was loaded
    next.rev = curRev + 1; next.updated = new Date().toISOString();
    if (cur) snapshot_(cur);
    const txt = JSON.stringify(next), f = siteFile_();
    if (f) f.setContent(txt); else sub_('site-data').createFile('site.json', txt, 'application/json');
    setProp_('SITE_REV', String(next.rev)); cacheDrop_();
    return { ok: true, rev: next.rev, updated: next.updated };
  } finally { lock.releaseLock(); }
}

function siteGet_(p) {                                                       // public
  const cur = readSite_();
  if (!cur) return { ok: true, empty: true };
  if (p && p.since && Number(p.since) >= (cur.rev || 0)) return { ok: true, unchanged: true, rev: cur.rev };
  return { ok: true, rev: cur.rev, data: cur };
}
function adminLogin_(b) {
  adminCheck_(b.key);
  const cur = readSite_();
  return { ok: true, rev: cur ? cur.rev : 0, data: cur, health: health_(), version: VERSION };
}
function adminSave_(b) { adminCheck_(b.key); return saveSite_(b.data, b.baseRev); }
function adminUpload_(b) {
  adminCheck_(b.key);
  const mime = clean_(b.mime, 60);
  if (b.kind === 'original') return adminUploadOriginal_(b, mime);
  if (b.kind === 'master') return adminUploadMaster_(b, mime);
  if (!IMG_OK.test(mime)) throw err_('bad_file');
  const bytes = Utilities.base64Decode(String(b.b64 || ''));
  if (!bytes.length || bytes.length > UPLOAD_MAX) throw err_('too_big');
  const name = clean_(b.name, 100).replace(/[^\w.\-]+/g, '_') || 'image';
  const file = sub_('uploads').createFile(Utilities.newBlob(bytes, mime, Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd-HHmmss') + '-' + name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, id: file.getId(), name: file.getName(), size: bytes.length };
}
function adminHistory_(b) {
  adminCheck_(b.key);
  const out = [], it = sub_('history').getFiles();
  while (it.hasNext()) { const f = it.next(), m = f.getName().match(/^site-r(\d+)\.json$/); if (m) out.push({ rev: parseInt(m[1], 10), time: f.getDateCreated().toISOString(), size: f.getSize() }); }
  return { ok: true, items: out.sort((a, c) => c.rev - a.rev) };
}
function adminRestore_(b) {
  adminCheck_(b.key);
  const it = sub_('history').getFilesByName('site-r' + pad_(parseInt(b.rev, 10) || 0) + '.json');
  if (!it.hasNext()) throw err_('not_found');
  const data = JSON.parse(it.next().getBlob().getDataAsString());
  return saveSite_(data, b.baseRev);                                          // restoring creates a NEW revision, so it can be undone too
}

/** The full-quality file of a work, kept in the Drive folder "originals" as <work-id>.<ext>. It is NOT public until a print order needs it. */
function adminUploadOriginal_(b, mime) {
  const id = clean_(b.workId, 80);
  if (!/^[\w-]+$/.test(id) || !IMG_ORIG.test(mime)) throw err_('bad_file');
  const bytes = Utilities.base64Decode(String(b.b64 || ''));
  if (!bytes.length || bytes.length > UPLOAD_MAX) throw err_('too_big');
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/tiff': 'tif' }[mime], dir = sub_('originals');
  const old = dir.getFiles(); while (old.hasNext()) { const f = old.next(); if (f.getName().replace(/\.[^.]+$/, '').toLowerCase() === id.toLowerCase()) f.setTrashed(true); }   // replaces the previous original
  const file = dir.createFile(Utilities.newBlob(bytes, mime, id + '.' + ext));
  return { ok: true, id: file.getId(), name: file.getName(), size: bytes.length };
}
function adminOriginals_(b) {
  adminCheck_(b.key);
  const out = [], it = sub_('originals').getFiles();
  while (it.hasNext()) { const f = it.next(); out.push({ name: f.getName(), size: f.getSize(), id: f.getId() }); }
  const masters = [], mi = sub_('masters').getFiles();
  while (mi.hasNext()) masters.push(mi.next().getName().replace(/\.[^.]+$/, '').toLowerCase());
  return { ok: true, items: out.sort((a, c) => (a.name.toLowerCase() < c.name.toLowerCase() ? -1 : 1)), masters: masters.sort() };
}
/** A medium-size JPEG of a work (about 4000 px, made in the admin from the original). Customers' browsers cut their chosen detail from it; the real original never leaves Drive. */
function adminUploadMaster_(b, mime) {
  const id = clean_(b.workId, 80);
  if (!/^[\w-]+$/.test(id) || mime !== 'image/jpeg') throw err_('bad_file');
  const bytes = Utilities.base64Decode(String(b.b64 || ''));
  if (!bytes.length || bytes.length > MASTER_MAX || !jpegSize_(bytes)) throw err_('too_big');
  const dir = sub_('masters'), old = dir.getFilesByName(id + '.jpg'); while (old.hasNext()) old.next().setTrashed(true);
  const file = dir.createFile(Utilities.newBlob(bytes, 'image/jpeg', id + '.jpg'));
  return { ok: true, id: file.getId(), name: file.getName(), size: bytes.length };
}
function masterGet_(p) {                                                     // public: only for works that offer prints
  throttle_('rl:master', 900);
  const id = clean_(p.id, 80); if (!SAFE_ID.test(id)) throw err_('invalid');
  const it0 = ((loadShop_().items || {})[id] || {});
  if (!it0.prints) throw err_('work_not_offered');
  if (!prop_('DRIVE_FOLDER_ID')) return { ok: false, error: 'no_master' };
  const it = sub_('masters').getFilesByName(id + '.jpg');
  if (!it.hasNext()) return { ok: false, error: 'no_master' };
  return { ok: true, mime: 'image/jpeg', b64: Utilities.base64Encode(it.next().getBlob().getBytes()) };
}

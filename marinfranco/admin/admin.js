/* Admin — static page. Sign in with the admin key; everything is stored in the free Google Apps Script backend (backend/Code.gs),
   so Publish is instant and no GitHub account or token is involved. This file is the core (state, login, saving, shop panels);
   admin-content.js adds the editors for works, texts, CV, "Ask Claude" and backups. */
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
    'view': 'View site', 'publish': 'Save & publish', 'tab.works': 'Works', 'tab.shop': 'Shop settings', 'tab.seller': 'Seller & legal', 'tab.features': 'Features', 'tab.publish': 'Publish',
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
    'se.name': 'Full legal name', 'se.street': 'Street and number', 'se.postcode': 'Postcode', 'se.city': 'City', 'se.country': 'Country', 'se.email': 'Email', 'se.phone': 'Phone (optional)', 'se.vat': 'VAT treatment', 'se.vat.unset': '— not set —', 'se.vat.included': 'Prices include statutory VAT', 'se.vat.exempt': 'No VAT charged (small business exemption)', 'se.vat.outside': 'Shipped from outside the EU (import VAT and duties paid by the buyer)', 'se.vat.help': 'The small-business exemption is only open to businesses established in the EU. If the work ships from outside the EU (for example from Colombia), choose “Shipped from outside the EU”. Ask a tax adviser which option applies to you.',
    'sh.estimate': 'Estimated maximum cost of returning a work', 'sh.estimate.help': 'e.g. €150. Required by EU law when the buyer pays return shipping and the work cannot go by ordinary post (framed or large works). Ask your carrier for a quote.', 'st.return': 'Return-cost estimate',
    'sh.verify': 'Before you ship any order: open the payment in your PayPal account and check that the amount equals price + shipping, the work name/ID is right, the delivery address is in the EU and the work was not already sold. Refund any mismatch. Then email the buyer the order confirmation with the terms and withdrawal information, and set the work to “Sold” here.',
    'pu.conflict': 'shop.json on the server has changed since you opened this page (another device or a manual edit). Publishing now will overwrite those changes. Publish anyway?', 'pu.cancelled': 'Cancelled. Nothing was published.',
    'se.vatid': 'VAT ID (if any)',
    'ft.title': 'Features', 'ft.shop': 'Shop', 'ft.shop.d': 'Shows the Shop section as soon as at least one work is “Available” with a price.', 'ft.circle': 'Collector’s Circle', 'ft.circle.d': 'Shows a supporters list section (first look at new work, studio news). No payments and no returns.',
    'ft.invest': 'About “shares” in artworks: selling fractions of artworks that pay out when the work is sold is generally a regulated investment product in the EU and Colombia (prospectus / licence / AML rules). It is deliberately NOT built into this site. Talk to a securities lawyer first.',
    'pu.title': 'Publish to the website', 'pu.help': 'Publishing commits assets/data/shop.json to your GitHub repository. GitHub Pages then updates the live site in about a minute. Only someone with a token that can write to the repository can publish.',
    'pu.repo': 'Repository (owner/name)', 'pu.branch': 'Branch', 'pu.path': 'File path in the repository', 'pu.token': 'GitHub token', 'pu.remember': 'Remember the token on this device (only on your own, private computer)', 'pu.test': 'Test connection', 'pu.go': 'Publish now', 'pu.download': 'Download shop.json', 'pu.import': 'Import shop.json',
    'pu.how': 'How to create the token: GitHub → Settings → Developer settings → Fine-grained tokens → Generate. Select ONLY this repository, permission “Contents: Read and write”, short expiry. Paste it above.',
    'pu.ok': 'Published. Live in about a minute.', 'pu.fail': 'Failed', 'pu.norepo': 'Enter the repository, branch, path and token first.', 'pu.testok': 'Connected to {repo}.', 'pu.draft': 'Unpublished changes were found on this device.', 'pu.restore': 'Restore', 'pu.discard': 'Discard',
    'pu.local': 'Could not load shop.json from the server (are you on a file:// address?). Using defaults. You can still import a file.', 'pu.imported': 'Imported.', 'pu.nochange': 'Nothing changed since the last publish.',
    'tab.pod': 'Prints & merch', 'w.th.prints': 'Prints', 'w.bulk.prints': 'Prints & merch', 'w.bulk.nochange': '— no change —', 'w.bulk.pon': 'Offer prints & merch', 'w.bulk.poff': 'Stop offering',
    'st.pod': 'Prints & merch', 'st.pod.ready': 'Prints & merch are LIVE on the site.', 'st.pod.notready': 'Prints & merch stay hidden until every item is green.', 'st.pod.off': 'Prints & merch are switched off (see the Prints & merch tab).',
    'pc.backend': 'Backend address', 'pc.delivery': 'Prints delivery time', 'pc.products': 'A sellable product', 'pc.works': '{n} works offered',
    'pd.title': 'Prints, merchandise & digital editions', 'pd.help': 'Visitors can order a print, postcard, T-shirt, hoodie or numbered digital edition of every work you switch on in the Works tab. The server re-prices every order from the numbers below, takes the payment with PayPal and sends the order to the print partner. Until the backend is set up nothing is shown on the website.',
    'rc.title': 'Set everything up for me', 'rc.help': 'One click fills in the products chosen for this shop (fine art prints in portrait and landscape, pack of 10 postcards, T-shirt, hoodie, tote bag, mug with colour inside, water bottle) with recommended prices, shipping, all colours and sizes, delivery times from Gelato, product photos and the return rule, and switches prints & merch on. Change any price afterwards. Nothing is published until you press Save & publish.', 'rc.btn': 'Fill in the recommended setup', 'rc.q': 'Replace the product list with the recommended setup? Photos you uploaded yourself are kept.', 'rc.works': 'Also offer products on every work? (You can switch single works off in the Works tab.)', 'rc.done': 'Done: products, prices, shipping and delivery are filled in{w}. Check the prices, then press Save & publish.', 'rc.done.w': ' and {n} works now offer products', 'pd.ph.builtin': 'This product already has built-in photos ({n}) with the artwork placed on them. Upload your own only if you want to replace them.', 'pd.enabled': 'Offer prints & merchandise on the website', 'pd.enabled.d': 'Needs the backend (backend/SETUP.md), the PayPal Client ID (Shop settings), the seller details and at least one product that is ready.',
    'pd.backend': 'Backend address (Google Apps Script web app URL)', 'pd.backend.help': 'Starts with https://script.google.com/macros/s/ and ends with /exec. Safe to publish.', 'pd.test': 'Test backend', 'pd.delivery': 'Delivery time statement for prints & merch', 'pd.delivery.ph': 'e.g. made to order, 5–10 working days after payment', 'pd.delivery.help': 'Shown in the checkout and the terms. Made-to-order items usually take longer than originals.',
    'pd.t.url': 'The address does not look like a Google Apps Script web app URL.', 'pd.t.fail': 'Could not reach the backend: {e}', 'pd.t.ok': 'The backend answers (version {v}).', 'pd.t.paypal': 'PayPal: {mode} mode, secret {sec}', 'pd.t.mismatch': 'The PayPal Client ID here starts “{a}” but the backend has “{b}”. Both must come from the same PayPal app and the same mode (sandbox or live).', 'pd.t.match': 'PayPal Client ID matches the backend.', 'pd.t.printers': 'Prodigi key: {p} · Gelato key: {g}', 'pd.t.live': 'LIVE: real orders go to the printer.', 'pd.t.dry': 'TEST MODE: nothing is sent to the printer yet (set POD_LIVE to “yes” when you are ready).', 'pd.t.mail': 'E-mails left today: {n}', 'pd.t.cfg': 'OWNER_EMAIL set: {o} · SITE_URL set: {s}', 'yes': 'yes', 'no': 'NO',
    'pd.prod.title': 'Products', 'pd.prod.none': 'No products yet.', 'pd.prod.starter': 'Add the starter products', 'pd.prod.enabled': 'Sell this product', 'pd.prod.label': 'Name ({lang})', 'pd.prod.provider': 'Print partner', 'pd.prod.none.p': 'None (digital)', 'pd.prod.sku': 'Product code (SKU) template', 'pd.prod.sku.help': 'The print partner’s own code for this product. Write {size} and {color} where they belong, e.g. GLOBAL-FAP-{size}. Take exact codes from the partner’s catalogue (Prodigi: SKU, Gelato: product UID). Test in the partner’s sandbox.',
    'pd.prod.ship': 'Shipping inside the EU (EUR, per order)', 'pd.prod.shipx': 'Extra shipping per additional item (EUR)', 'pd.prod.price': 'Price (EUR)', 'pd.prod.price.help': 'Used for every size that has no price of its own. Include VAT as chosen in Seller & legal.', 'pd.prod.edition': 'Edition size (0 = open edition)', 'pd.prod.edition.help': 'The certificate says “No. 7 of 50”. A work can override this in the file list below.',
    'pd.prod.sizes': 'Sizes', 'pd.prod.sizes.help': 'One per line: key | label | price | width cm | height cm | optional SKU. Leave a part empty to skip it.', 'pd.prod.colors': 'Colours', 'pd.prod.colors.help': 'One per line: key | label | #hex colour | optional SKU.',
    'sv.bar': 'You have changes that are not saved yet. Until you press Save & publish they only exist on this device.', 'pu.autorestored': 'Your unpublished changes were restored. Press Save & publish to keep them.', 'pu.dtf': 'The T-shirt and hoodie now use DTF printing ({n} products updated). Press Save & publish to keep it.', 'pu.landscape': 'Fine art prints now come in portrait and landscape. Press Save & publish to keep it.', 'pu.bottle': 'Customers can now choose a detail for the water bottle too. Press Save & publish to keep it.', 'pu.cards': 'The pack of 10 postcards (artwork on the front, postcard back on the reverse) is now in the shop. Press Save & publish to keep it.', 'pu.cards.wait': 'The pack of 10 postcards is ready but still switched off: first update the backend (paste the new Code.gs in Apps Script and deploy a new version), then open this admin page again and it switches on by itself.', 'pv.podoff': 'Prints & merch are switched off (Prints & merch tab → “Offer prints & merchandise on the website”)', 'pv.nowork': 'at least one work with “Prints” ticked (Works tab)', 'pv.hidden': 'Preview opened in a new tab. The product button stays hidden until these are done: {x}', 'pv.opened': 'Preview opened in a new tab. Open a work that has “Prints” ticked to see “Create a product”.', 'pd.ph.title': 'Product photo (optional)', 'pd.ph.help': 'A plain front photo of the real product, for example from the Gelato product page: a light product on a plain or transparent background. It replaces the drawing in the shop window. After choosing it, drag the frame to where the print goes.', 'pd.ph.choose': 'Choose a photo', 'pd.ph.change': 'Change photo', 'pd.ph.remove': 'Use the drawing again', 'pd.ph.busy': 'Uploading the photo…', 'pd.ph.fail': 'The photo could not be uploaded: {e}', 'pd.ph.size': 'Size of the print area on the photo', 'pd.ph.blend': 'Blend the artwork into the photo (best for light products; switch off for dark ones)', 'pd.ph.drag': 'Drag the frame onto the printable area. Arrow keys move it, + and − change its size.', 'pd.ph.frame': 'Where the artwork goes on the photo', 'pd.prod.remove': 'Remove this product', 'pd.prod.remove.q': 'Remove “{n}” from the list? Nothing else changes.', 'pd.prod.ok': 'Ready to sell', 'pd.prod.miss': 'Missing: {x}', 'pd.m.price': 'price', 'pd.m.sku': 'product code (SKU)',     'pd.uid.bad': 'That does not look like a Gelato product UID. Copy the whole text, without spaces.', 'pd.uid.double': 'This product prints on both sides or on many pages (cards, calendars, books). That is not supported yet: ask Claude to add it.', 'pd.uid.dup': 'This product is already in the list.', 'pd.uid.added': 'Added: {n}. Now set its price and shipping, then tick “Sell this product”.', 'pd.uid.size': 'Added the size {s} to {n}.', 'pd.uid.color': 'Added the colour {s} to {n}.', 'pd.sz.title': 'Sizes and prices', 'pd.sz.help': 'Gelato fills in the sizes for you; the only thing to type is the price of each size. Remove a size you do not want to sell with ✕. The code is the part of the Gelato product code that belongs to that size.', 'pd.sz.name': 'Size', 'pd.sz.price': 'Price €', 'pd.sz.w': 'Width cm', 'pd.sz.h': 'Height cm', 'pd.sz.code': 'Gelato code', 'pd.sz.add': '+ Add a size', 'pd.sz.all': 'Same price for every size:', 'pd.sz.apply': 'Apply', 'pd.sz.del': 'Remove this size', 'pd.sz.empty': 'No sizes yet. Paste a Gelato product code below, or add a size.', 'pd.cl.title': 'Colours', 'pd.cl.help': 'Filled in from Gelato. The colour square only tints the picture in the shop: change it if it is not quite right. Remove a colour you do not want to sell with ✕.', 'pd.cl.name': 'Colour', 'pd.cl.code': 'Gelato code', 'pd.cl.hex': 'Colour square', 'pd.cl.add': '+ Add a colour', 'pd.cl.del': 'Remove this colour', 'pd.cl.count': '({n})', 'pd.cl.empty': 'No colours yet. Paste a Gelato product code below, or add a colour.', 'pd.ph.color': 'This photo shows the colour', 'pd.ph.color.any': 'Every colour (the same photo for all)', 'pd.ph.color.help': 'The other colours are drawn in their own colour instead of this photo, so a white T-shirt photo is not shown for the black one.', 'pd.uid.title': 'Add products from Gelato', 'pd.uid.help': 'Open the product in Gelato and copy its Product UID, a long text with underscores such as flat_a3_200-gsm-80lb-uncoated_4-0_ver, and paste it here. You can paste many codes at once, one per line, or choose the price list file from Gelato (CSV, text or Excel): I pick out every product code in it, set up the product, sizes, colours and print area, and you only type the prices. Another size or colour of a product you already have is added to that product.', 'pd.uid.ph': 'Paste one or many Gelato product codes here', 'pd.uid.add': 'Add products', 'pd.uid.file': 'Choose a price list file…', 'pd.uid.reading': 'Reading the file…', 'pd.uid.none': 'I could not find any Gelato product code in that. A code is a long text with underscores, for example flat_a3_200-gsm-80lb-uncoated_4-0_ver.', 'pd.uid.fail': 'I could not read that file. Save it as CSV, or copy the codes out of it and paste them here.', 'pd.uid.done': 'Read {n} codes. Added {p} new products, {s} sizes and {c} colours.', 'pd.uid.dupn': '{d} codes needed nothing new: they only combine sizes and colours that are already there.', 'pd.uid.skipped': '{x} codes were skipped because they print on both sides or on many pages (not supported yet).', 'pd.uid.badn': '{x} did not look like product codes.',
    'pd.prod.cutout': 'Customers may choose a detail of the work', 'pd.prod.cutout.help': 'Besides the whole artwork, the buyer can pick a part of it with a frame. The detail picture is cut in their browser and checked by the backend.', 'pd.prod.area.w': 'Print area: width (cm)', 'pd.prod.area.h': 'Print area: height (cm)', 'pd.prod.area.help': 'The part of the product that is printed (see the product page at your print partner). It sets the shape of the frame and the sharpness check. For paper products the chosen paper size is used instead.', 'pd.m.area': 'print area (cm)', 'pd.prod.addmissing': 'Add the new starter products ({n})', 'pd.m.ship': 'EU shipping', 'pd.m.sizepl': '{size} in the code', 'pd.m.colorpl': '{color} in the code',
    'pd.files.title': 'Image files for printing', 'pd.files.help': 'The printer needs a large, sharp file (an A0 print needs roughly 5000 × 7000 px). Leave a field empty to use the default path assets/img/works/print/<id>.jpg (apparel: the same file). Or paste any public https:// address. The printer downloads the file from that address, so anyone who knows it can download it too: use hard-to-guess file names. The script tools/make-print-files.py prepares the files and fills this list for you. Many large files do not belong in the website repository: see backend/SETUP.md.', 'pd.files.none': 'Switch “Prints” on for some works in the Works tab first.',
    'pd.files.print': 'Print file (URL or path)', 'pd.files.apparel': 'Apparel file (optional)', 'pd.files.edition': 'Edition size'
  },
  es: {
    'view': 'Ver sitio', 'publish': 'Guardar y publicar', 'tab.works': 'Obras', 'tab.shop': 'Tienda', 'tab.seller': 'Vendedor y legal', 'tab.features': 'Funciones', 'tab.publish': 'Publicar',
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
    'se.name': 'Nombre legal completo', 'se.street': 'Calle y número', 'se.postcode': 'Código postal', 'se.city': 'Ciudad', 'se.country': 'País', 'se.email': 'Correo electrónico', 'se.phone': 'Teléfono (opcional)', 'se.vat': 'Tratamiento del IVA', 'se.vat.unset': '— sin definir —', 'se.vat.included': 'Los precios incluyen el IVA legal', 'se.vat.exempt': 'Sin IVA (exención para pequeñas empresas)', 'se.vat.outside': 'Envío desde fuera de la UE (IVA de importación y aranceles a cargo del comprador)', 'se.vat.help': 'La exención para pequeños negocios solo existe para empresas establecidas en la UE. Si la obra se envía desde fuera de la UE (por ejemplo desde Colombia), elige «Envío desde fuera de la UE». Consulta con un asesor fiscal cuál te corresponde.',
    'sh.estimate': 'Coste máximo estimado de devolver una obra', 'sh.estimate.help': 'p. ej. 150 €. Exigido por la ley de la UE cuando el comprador paga la devolución y la obra no puede ir por correo ordinario (obras enmarcadas o grandes). Pide un presupuesto a tu transportista.', 'st.return': 'Estimación del coste de devolución',
    'sh.verify': 'Antes de enviar cualquier pedido: abre el pago en tu cuenta de PayPal y comprueba que el importe es precio + envío, que el nombre/ID de la obra es correcto, que la dirección de entrega está en la UE y que la obra no se había vendido ya. Reembolsa cualquier diferencia. Luego envía al comprador por correo la confirmación del pedido con las condiciones y la información de desistimiento, y marca aquí la obra como «Vendida».',
    'pu.conflict': 'shop.json en el servidor ha cambiado desde que abriste esta página (otro dispositivo o una edición manual). Si publicas ahora se sobrescribirán esos cambios. ¿Publicar de todos modos?', 'pu.cancelled': 'Cancelado. No se publicó nada.',
    'se.vatid': 'NIF-IVA (si lo hay)',
    'ft.title': 'Funciones', 'ft.shop': 'Tienda', 'ft.shop.d': 'Muestra la sección Tienda en cuanto haya al menos una obra «Disponible» con precio.', 'ft.circle': 'Círculo de coleccionistas', 'ft.circle.d': 'Muestra una sección de lista de seguidores (primera mirada a obra nueva, noticias del taller). Sin pagos ni rendimientos.',
    'ft.invest': 'Sobre «participaciones» en obras: vender fracciones de obras que pagan cuando la obra se vende suele ser un producto de inversión regulado en la UE y Colombia (folleto / licencia / prevención de blanqueo). Está deliberadamente SIN incluir en este sitio. Consulta antes a un abogado de mercado de valores.',
    'pu.title': 'Publicar en el sitio web', 'pu.help': 'Publicar sube assets/data/shop.json a tu repositorio de GitHub. GitHub Pages actualiza el sitio en cerca de un minuto. Solo puede publicar quien tenga un token con permiso de escritura.',
    'pu.repo': 'Repositorio (propietario/nombre)', 'pu.branch': 'Rama', 'pu.path': 'Ruta del archivo en el repositorio', 'pu.token': 'Token de GitHub', 'pu.remember': 'Recordar el token en este dispositivo (solo en tu ordenador personal)', 'pu.test': 'Probar conexión', 'pu.go': 'Publicar ahora', 'pu.download': 'Descargar shop.json', 'pu.import': 'Importar shop.json',
    'pu.how': 'Cómo crear el token: GitHub → Settings → Developer settings → Fine-grained tokens → Generate. Elige SOLO este repositorio, permiso «Contents: Read and write», caducidad corta. Pégalo arriba.',
    'pu.ok': 'Publicado. Visible en cerca de un minuto.', 'pu.fail': 'Error', 'pu.norepo': 'Primero indica repositorio, rama, ruta y token.', 'pu.testok': 'Conectado a {repo}.', 'pu.draft': 'Se encontraron cambios sin publicar en este dispositivo.', 'pu.restore': 'Restaurar', 'pu.discard': 'Descartar',
    'pu.local': 'No se pudo cargar shop.json del servidor (¿estás en una dirección file://?). Se usan valores por defecto. Aún puedes importar un archivo.', 'pu.imported': 'Importado.', 'pu.nochange': 'Sin cambios desde la última publicación.',
    'tab.pod': 'Impresiones y merch', 'w.th.prints': 'Impresiones', 'w.bulk.prints': 'Impresiones y merch', 'w.bulk.nochange': '— sin cambios —', 'w.bulk.pon': 'Ofrecer impresiones y merch', 'w.bulk.poff': 'Dejar de ofrecer',
    'st.pod': 'Impresiones y merch', 'st.pod.ready': 'Impresiones y merch están ACTIVAS en el sitio.', 'st.pod.notready': 'Impresiones y merch siguen ocultas hasta que todo esté en verde.', 'st.pod.off': 'Impresiones y merch están desactivadas (pestaña Impresiones y merch).',
    'pc.backend': 'Dirección del backend', 'pc.delivery': 'Plazo de entrega de impresiones', 'pc.products': 'Un producto listo para vender', 'pc.works': '{n} obras ofrecidas',
    'pd.title': 'Impresiones, merchandising y ediciones digitales', 'pd.help': 'Los visitantes pueden pedir una impresión, postal, camiseta, sudadera o edición digital numerada de cada obra que actives en la pestaña Obras. El servidor vuelve a calcular el precio de cada pedido con los números de abajo, cobra con PayPal y envía el pedido al socio de impresión. Hasta que el backend esté configurado no se muestra nada en el sitio.',
    'rc.title': 'Configúralo todo por mí', 'rc.help': 'Un clic rellena los productos elegidos para esta tienda (impresiones artísticas en vertical y horizontal, paquete de 10 postales, camiseta, sudadera, bolsa de tela, taza con interior de color, botella de agua) con precios recomendados, envío, todos los colores y tallas, plazos de entrega de Gelato, fotos de producto y la regla de devolución, y activa impresiones y merch. Después puedes cambiar cualquier precio. No se publica nada hasta que pulses Guardar y publicar.', 'rc.btn': 'Rellenar la configuración recomendada', 'rc.q': '¿Reemplazar la lista de productos por la configuración recomendada? Se conservan las fotos que subiste tú.', 'rc.works': '¿Ofrecer productos también en todas las obras? (Puedes desactivar obras sueltas en la pestaña Obras.)', 'rc.done': 'Hecho: productos, precios, envío y entrega rellenados{w}. Revisa los precios y pulsa Guardar y publicar.', 'rc.done.w': ' y {n} obras ofrecen ahora productos', 'pd.ph.builtin': 'Este producto ya tiene fotos integradas ({n}) con la obra colocada. Sube una propia solo si quieres reemplazarlas.', 'pd.enabled': 'Ofrecer impresiones y merchandising en el sitio', 'pd.enabled.d': 'Necesita el backend (backend/SETUP.md), el ID de cliente de PayPal (Tienda), los datos del vendedor y al menos un producto listo.',
    'pd.backend': 'Dirección del backend (URL de la aplicación web de Google Apps Script)', 'pd.backend.help': 'Empieza con https://script.google.com/macros/s/ y termina en /exec. Es seguro publicarla.', 'pd.test': 'Probar backend', 'pd.delivery': 'Plazo de entrega de impresiones y merch', 'pd.delivery.ph': 'p. ej. bajo pedido, 5–10 días laborables tras el pago', 'pd.delivery.help': 'Aparece en el pago y en las condiciones. Los productos bajo pedido suelen tardar más que los originales.',
    'pd.t.url': 'La dirección no parece una URL de aplicación web de Google Apps Script.', 'pd.t.fail': 'No se pudo conectar con el backend: {e}', 'pd.t.ok': 'El backend responde (versión {v}).', 'pd.t.paypal': 'PayPal: modo {mode}, clave secreta {sec}', 'pd.t.mismatch': 'El ID de cliente de PayPal de aquí empieza por «{a}» pero el del backend por «{b}». Ambos deben ser de la misma app de PayPal y del mismo modo (sandbox o live).', 'pd.t.match': 'El ID de cliente de PayPal coincide con el del backend.', 'pd.t.printers': 'Clave de Prodigi: {p} · clave de Gelato: {g}', 'pd.t.live': 'ACTIVO: los pedidos reales van a la imprenta.', 'pd.t.dry': 'MODO DE PRUEBA: todavía no se envía nada a la imprenta (pon POD_LIVE en «yes» cuando estés listo).', 'pd.t.mail': 'Correos disponibles hoy: {n}', 'pd.t.cfg': 'OWNER_EMAIL definido: {o} · SITE_URL definido: {s}', 'yes': 'sí', 'no': 'NO',
    'pd.prod.title': 'Productos', 'pd.prod.none': 'Todavía no hay productos.', 'pd.prod.starter': 'Añadir los productos iniciales', 'pd.prod.enabled': 'Vender este producto', 'pd.prod.label': 'Nombre ({lang})', 'pd.prod.provider': 'Socio de impresión', 'pd.prod.none.p': 'Ninguno (digital)', 'pd.prod.sku': 'Plantilla del código de producto (SKU)', 'pd.prod.sku.help': 'El código propio del socio de impresión para este producto. Escribe {size} y {color} donde corresponda, p. ej. GLOBAL-FAP-{size}. Toma los códigos exactos del catálogo del socio (Prodigi: SKU, Gelato: product UID). Pruébalo en el sandbox del socio.',
    'pd.prod.ship': 'Envío dentro de la UE (EUR, por pedido)', 'pd.prod.shipx': 'Envío extra por cada artículo adicional (EUR)', 'pd.prod.price': 'Precio (EUR)', 'pd.prod.price.help': 'Se usa para cada talla o tamaño sin precio propio. Incluye el IVA según lo elegido en Vendedor y legal.', 'pd.prod.edition': 'Tirada de la edición (0 = abierta)', 'pd.prod.edition.help': 'El certificado dice «N.º 7 de 50». Una obra puede cambiarlo en la lista de archivos de abajo.',
    'pd.prod.sizes': 'Tamaños / tallas', 'pd.prod.sizes.help': 'Una por línea: clave | nombre | precio | ancho cm | alto cm | SKU opcional. Deja vacía una parte para omitirla.', 'pd.prod.colors': 'Colores', 'pd.prod.colors.help': 'Uno por línea: clave | nombre | color #hex | SKU opcional.',
    'sv.bar': 'Tienes cambios sin guardar. Hasta que pulses Guardar y publicar solo existen en este dispositivo.', 'pu.autorestored': 'Se recuperaron tus cambios sin publicar. Pulsa Guardar y publicar para conservarlos.', 'pu.dtf': 'La camiseta y la sudadera ahora usan impresión DTF ({n} productos actualizados). Pulsa Guardar y publicar para conservarlo.', 'pu.landscape': 'Las impresiones de arte ahora vienen en vertical y horizontal. Pulsa Guardar y publicar para conservarlo.', 'pu.bottle': 'Ahora los clientes también pueden elegir un detalle para la botella. Pulsa Guardar y publicar para conservarlo.', 'pu.cards': 'El paquete de 10 postales (la obra delante, el reverso de postal detrás) ya está en la tienda. Pulsa Guardar y publicar para conservarlo.', 'pu.cards.wait': 'El paquete de 10 postales está listo pero aún apagado: primero actualiza el backend (pega el nuevo Code.gs en Apps Script e implementa una versión nueva) y luego vuelve a abrir esta página de administración: se enciende sola.', 'pv.podoff': 'Impresiones y merch están desactivados (pestaña Impresiones y merch → «Ofrecer impresiones y merchandising en el sitio»)', 'pv.nowork': 'al menos una obra con «Impresiones» marcada (pestaña Obras)', 'pv.hidden': 'La vista previa se abrió en otra pestaña. El botón de producto sigue oculto hasta completar: {x}', 'pv.opened': 'La vista previa se abrió en otra pestaña. Abre una obra con «Impresiones» marcada para ver «Crea tu producto».', 'pd.ph.title': 'Foto del producto (opcional)', 'pd.ph.help': 'Una foto frontal y sencilla del producto real, por ejemplo de la página del producto en Gelato: producto claro sobre fondo liso o transparente. Sustituye al dibujo en la ventana de la tienda. Después de elegirla, arrastra el marco hasta donde va la impresión.', 'pd.ph.choose': 'Elegir una foto', 'pd.ph.change': 'Cambiar la foto', 'pd.ph.remove': 'Volver a usar el dibujo', 'pd.ph.busy': 'Subiendo la foto…', 'pd.ph.fail': 'No se pudo subir la foto: {e}', 'pd.ph.size': 'Tamaño de la zona de impresión en la foto', 'pd.ph.blend': 'Fundir la obra con la foto (mejor para productos claros; desactívalo en los oscuros)', 'pd.ph.drag': 'Arrastra el marco hasta la zona imprimible. Las flechas lo mueven; + y − cambian su tamaño.', 'pd.ph.frame': 'Dónde va la obra en la foto', 'pd.prod.remove': 'Quitar este producto', 'pd.prod.remove.q': '¿Quitar «{n}» de la lista? No cambia nada más.', 'pd.prod.ok': 'Listo para vender', 'pd.prod.miss': 'Falta: {x}', 'pd.m.price': 'precio', 'pd.m.sku': 'código de producto (SKU)',     'pd.uid.bad': 'Eso no parece un UID de producto de Gelato. Copia el texto completo, sin espacios.', 'pd.uid.double': 'Este producto se imprime por las dos caras o en muchas páginas (tarjetas, calendarios, libros). Todavía no es compatible: pide a Claude que lo añada.', 'pd.uid.dup': 'Este producto ya está en la lista.', 'pd.uid.added': 'Añadido: {n}. Ahora pon el precio y el envío y marca «Vender este producto».', 'pd.uid.size': 'Se añadió el tamaño {s} a {n}.', 'pd.uid.color': 'Se añadió el color {s} a {n}.', 'pd.sz.title': 'Tamaños y precios', 'pd.sz.help': 'Gelato rellena los tamaños por ti; lo único que escribes es el precio de cada tamaño. Quita con ✕ un tamaño que no quieras vender. El código es la parte del código de producto de Gelato que corresponde a ese tamaño.', 'pd.sz.name': 'Tamaño', 'pd.sz.price': 'Precio €', 'pd.sz.w': 'Ancho cm', 'pd.sz.h': 'Alto cm', 'pd.sz.code': 'Código Gelato', 'pd.sz.add': '+ Añadir un tamaño', 'pd.sz.all': 'Mismo precio para todos los tamaños:', 'pd.sz.apply': 'Aplicar', 'pd.sz.del': 'Quitar este tamaño', 'pd.sz.empty': 'Aún no hay tamaños. Pega abajo un código de producto de Gelato o añade un tamaño.', 'pd.cl.title': 'Colores', 'pd.cl.help': 'Rellenados desde Gelato. El cuadrado de color solo tiñe la imagen en la tienda: cámbialo si no es exacto. Quita con ✕ un color que no quieras vender.', 'pd.cl.name': 'Color', 'pd.cl.code': 'Código Gelato', 'pd.cl.hex': 'Cuadrado de color', 'pd.cl.add': '+ Añadir un color', 'pd.cl.del': 'Quitar este color', 'pd.cl.count': '({n})', 'pd.cl.empty': 'Aún no hay colores. Pega abajo un código de producto de Gelato o añade un color.', 'pd.ph.color': 'Esta foto muestra el color', 'pd.ph.color.any': 'Todos los colores (la misma foto para todos)', 'pd.ph.color.help': 'Los demás colores se dibujan en su propio color en lugar de esta foto; así la foto de la camiseta blanca no se muestra para la negra.', 'pd.uid.title': 'Añadir productos desde Gelato', 'pd.uid.help': 'Abre el producto en Gelato, copia su Product UID, un texto largo con guiones bajos como flat_a3_200-gsm-80lb-uncoated_4-0_ver, y pégalo aquí. Puedes pegar muchos códigos a la vez, uno por línea, o elegir el archivo de lista de precios de Gelato (CSV, texto o Excel): yo saco todos los códigos de producto, preparo el producto, los tamaños, los colores y la zona de impresión, y tú solo escribes los precios. Otro tamaño o color de un producto que ya tienes se añade a ese producto.', 'pd.uid.ph': 'Pega aquí uno o varios códigos de producto de Gelato', 'pd.uid.add': 'Añadir productos', 'pd.uid.file': 'Elegir un archivo de lista de precios…', 'pd.uid.reading': 'Leyendo el archivo…', 'pd.uid.none': 'No encontré ningún código de producto de Gelato ahí. Un código es un texto largo con guiones bajos, por ejemplo flat_a3_200-gsm-80lb-uncoated_4-0_ver.', 'pd.uid.fail': 'No pude leer ese archivo. Guárdalo como CSV o copia los códigos y pégalos aquí.', 'pd.uid.done': 'Leídos {n} códigos. Añadidos {p} productos nuevos, {s} tamaños y {c} colores.', 'pd.uid.dupn': '{d} códigos no aportaron nada nuevo: solo combinan tamaños y colores que ya están.', 'pd.uid.skipped': 'Se omitieron {x} códigos porque se imprimen por las dos caras o en muchas páginas (aún no es compatible).', 'pd.uid.badn': '{x} no parecían códigos de producto.',
    'pd.prod.cutout': 'Los clientes pueden elegir un detalle de la obra', 'pd.prod.cutout.help': 'Además de la obra completa, el comprador puede elegir una parte con un marco. El detalle se recorta en su navegador y el backend lo comprueba.', 'pd.prod.area.w': 'Zona de impresión: ancho (cm)', 'pd.prod.area.h': 'Zona de impresión: alto (cm)', 'pd.prod.area.help': 'La parte del producto que se imprime (mira la ficha del producto en tu socio de impresión). Define la forma del marco y la comprobación de nitidez. En los productos de papel se usa el tamaño de papel elegido.', 'pd.m.area': 'zona de impresión (cm)', 'pd.prod.addmissing': 'Añadir los productos nuevos del inicio ({n})', 'pd.m.ship': 'envío UE', 'pd.m.sizepl': '{size} en el código', 'pd.m.colorpl': '{color} en el código',
    'pd.files.title': 'Archivos de imagen para imprimir', 'pd.files.help': 'La imprenta necesita un archivo grande y nítido (una impresión A0 necesita unos 5000 × 7000 px). Deja un campo vacío para usar la ruta por defecto assets/img/works/print/<id>.jpg (ropa: el mismo archivo). O pega cualquier dirección pública https://. La imprenta descarga el archivo de esa dirección, así que cualquiera que la conozca también puede descargarlo: usa nombres de archivo difíciles de adivinar. El script tools/make-print-files.py prepara los archivos y rellena esta lista por ti. Muchos archivos grandes no deben ir en el repositorio del sitio: ver backend/SETUP.md.', 'pd.files.none': 'Activa «Impresiones» en algunas obras en la pestaña Obras primero.',
    'pd.files.print': 'Archivo de impresión (URL o ruta)', 'pd.files.apparel': 'Archivo para ropa (opcional)', 'pd.files.edition': 'Tirada'
  }
};
let L = ls.get('afm-admin-lang') || ((navigator.language || 'en').startsWith('es') ? 'es' : 'en');
const tx = (k, v) => (ADM[L][k] ?? ADM.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v?.[x] ?? '');

/* ───────────── state ───────────── */
const A_SIZES = [['A6', 10.5, 14.8], ['A5', 14.8, 21], ['A4', 21, 29.7], ['A3', 29.7, 42], ['A2', 42, 59.4], ['A1', 59.4, 84.1], ['A0', 84.1, 118.9]];
const aSizes = keys => A_SIZES.filter(a => keys.includes(a[0])).map(([key, w, h]) => ({ key, label: `${key} · ${w} × ${h} cm`, w, h, price: null }));
const tshirtSizes = () => ['S', 'M', 'L', 'XL', 'XXL'].map(key => ({ key, label: key }));
const GEL_SIZES = () => [['S', 's'], ['M', 'm'], ['L', 'l'], ['XL', 'xl'], ['XXL', '2xl']].map(([key, sku]) => ({ key, label: key, sku }));
/* the recommended shop: Gelato products chosen by the giver, prices recommended from Gelato's own price lists (Dec 2026, product + shipping cost),
   and delivery times from the Gelato product pages (the product photos are built in: PRODUCT_PHOTOS in assets/data/site-defaults.js).
   Colour codes other than ceramic-yellow (mug), natural (tote) and light-blue (T-shirt) are derived from the colour names: check them with a Gelato test order. */
const PRINT_LABEL = { ver: { en: 'Fine art print, portrait', es: 'Impresión de arte, vertical', de: 'Fine-Art-Druck, hochkant' }, hor: { en: 'Fine art print, landscape', es: 'Impresión de arte, horizontal', de: 'Fine-Art-Druck, quer' } };
const recommendedProducts = () => [
  { id: 'print', kind: 'print', provider: 'gelato', label: PRINT_LABEL.ver, skuTemplate: 'flat_{size}_200-gsm-80lb-uncoated_4-0_ver', shipEU: 8.9, shipExtra: 0.9, enabled: true, cutout: true, days: '3–5',
    sizes: [{ key: 'A3', label: 'A3 · 29.7 × 42 cm', w: 29.7, h: 42, price: 29, sku: 'a3' }, { key: '40x60', label: '40 × 60 cm', w: 40, h: 60, price: 39, sku: '400x600-mm-16x24-inch' }, { key: 'A2', label: 'A2 · 42 × 59.4 cm', w: 42, h: 59.4, price: 45, sku: 'a2' }, { key: 'A0', label: 'A0 · 84.1 × 118.9 cm', w: 84.1, h: 118.9, price: 79, sku: 'a0' }] },
  { id: 'print-h', kind: 'print', provider: 'gelato', label: PRINT_LABEL.hor, skuTemplate: 'flat_{size}_200-gsm-80lb-uncoated_4-0_hor', shipEU: 8.9, shipExtra: 0.9, enabled: true, cutout: true, days: '3–5',
    sizes: [{ key: 'A3', label: 'A3 · 42 × 29.7 cm', w: 42, h: 29.7, price: 29, sku: 'a3' }, { key: '40x60', label: '60 × 40 cm', w: 60, h: 40, price: 39, sku: '400x600-mm-16x24-inch' }, { key: 'A2', label: 'A2 · 59.4 × 42 cm', w: 59.4, h: 42, price: 45, sku: 'a2' }, { key: 'A0', label: 'A0 · 118.9 × 84.1 cm', w: 118.9, h: 84.1, price: 79, sku: 'a0' }] },
  { id: 'tee', kind: 'tee', provider: 'gelato', label: { en: 'T-shirt', es: 'Camiseta', de: 'T-Shirt' }, skuTemplate: 'apparel_product_gca_t-shirt_gsc_crewneck_gcu_unisex_gqa_heavy-weight_gsi_{size}_gco_{color}_gpr_4-0-dtf_gildan_5000', shipEU: 4.9, shipExtra: 1.5, price: 29, enabled: true, cutout: true, areaW: 30.5, areaH: 40.6, days: '4–6',
    sizes: [['S', 's', 29], ['M', 'm', 29], ['L', 'l', 29], ['XL', 'xl', 29], ['XXL', '2xl', 31], ['3XL', '3xl', 33]].map(([key, sku, price]) => ({ key, label: key, sku, price })),
    colors: [{ key: 'black', label: 'Black', hex: '#25282a' }, { key: 'white', label: 'White', hex: '#ffffff' }, { key: 'navy', label: 'Navy', hex: '#1f2a44' }, { key: 'sport-grey', label: 'Sport Grey', hex: '#97999b' }, { key: 'natural', label: 'Natural', hex: '#f0e7d6' }, { key: 'light-pink', label: 'Light Pink', hex: '#e4c6d4' }, { key: 'sand', label: 'Sand', hex: '#dacec0' }, { key: 'daisy', label: 'Daisy', hex: '#fed141' }, { key: 'ash', label: 'Ash', hex: '#c8c9c7' }, { key: 'kiwi', label: 'Kiwi', hex: '#b3d57d' }, { key: 'light-blue', label: 'Light Blue', hex: '#9bb8d3' }, { key: 'gold', label: 'Gold', hex: '#fca311' }, { key: 'carolina-blue', label: 'Carolina Blue', hex: '#7ba4db' }, { key: 'azalea', label: 'Azalea', hex: '#dd74a1' }, { key: 'orange', label: 'Orange', hex: '#fe5001' }, { key: 'graphite-heather', label: 'Graphite Heather', hex: '#707372' }, { key: 'military-green', label: 'Military Green', hex: '#5e7461' }, { key: 'irish-green', label: 'Irish Green', hex: '#00a74a' }, { key: 'royal', label: 'Royal', hex: '#007ee0' }, { key: 'dark-heather', label: 'Dark Heather', hex: '#595a61' }, { key: 'heliconia', label: 'Heliconia', hex: '#ce0f69' }, { key: 'red', label: 'Red', hex: '#d50032' }, { key: 'garnet', label: 'Garnet', hex: '#7d2935' }, { key: 'maroon', label: 'Maroon', hex: '#6f263d' }, { key: 'cardinal-red', label: 'Cardinal Red', hex: '#8a1538' }, { key: 'forest-green', label: 'Forest Green', hex: '#273b33' }, { key: 'purple', label: 'Purple', hex: '#4e008e' }] },
  { id: 'hoodie', kind: 'hoodie', provider: 'gelato', label: { en: 'Hoodie', es: 'Sudadera con capucha', de: 'Kapuzenpullover' }, skuTemplate: 'apparel_product_gca_hoodie_gsc_pullover_gcu_unisex_gqa_prm_gsi_{size}_gco_{color}_gpr_4-0-dtf_tee-jays_5162', shipEU: 6.9, shipExtra: 2, price: 119, enabled: true, cutout: true, areaW: 28, areaH: 35, days: '4–7',
    sizes: GEL_SIZES().map(z => ({ ...z, price: 119 })),
    colors: [{ key: 'black', label: 'Black', hex: '#25282a' }, { key: 'ink', label: 'Ink', hex: '#3c3f4a' }, { key: 'cement', label: 'Cement', hex: '#c4b6a6' }, { key: 'powder-grey', label: 'Powder Grey', hex: '#666564' }] },
  { id: 'tote', kind: 'tote', provider: 'gelato', label: { en: 'Tote bag', es: 'Bolsa de tela', de: 'Stoffbeutel' }, skuTemplate: 'bag_product_bsc_tote-bag_bqa_prm_bsi_std-t_bco_{color}_bpr_4-0', shipEU: 4.9, shipExtra: 1.5, price: 34, enabled: true, cutout: true, areaW: 25.4, areaH: 25.4, days: '4–6',
    colors: [{ key: 'natural', label: 'Natural', hex: '#fff0d9' }, { key: 'black', label: 'Black', hex: '#1b1b1f' }] },
  { id: 'mug', kind: 'mug', provider: 'gelato', label: { en: 'Mug, colour inside', es: 'Taza con interior de color', de: 'Tasse, innen farbig' }, skuTemplate: 'mug_product_msz_11-oz_mmat_ceramic-{color}_cl_4-0', shipEU: 4.9, shipExtra: 1.9, price: 19.9, enabled: true, cutout: true, areaW: 20, areaH: 9.6, days: '3–5',
    colors: [{ key: 'yellow', label: 'Yellow', hex: '#f2c14e' }, { key: 'blue', label: 'Blue', hex: '#0d2a6b' }, { key: 'pink', label: 'Pink', hex: '#e6a9bd' }, { key: 'green', label: 'Green', hex: '#9fd35c' }, { key: 'red', label: 'Red', hex: '#d22b2b' }, { key: 'black', label: 'Black', hex: '#2a2725' }] },
  CARDS(),
  { id: 'bottle', kind: 'mug', provider: 'gelato', label: { en: 'Water bottle', es: 'Botella de agua', de: 'Trinkflasche' }, skuTemplate: 'bottle_product_bsz_17-oz_bmat_stainless-steel-white_cl_4-0', shipEU: 7.9, shipExtra: 3, price: 32, enabled: true, cutout: true, areaW: 8.7, areaH: 11, days: '3–5' }
];
/* the giver's pack of 10 postcards: A6, 300 g matte, rounded corners, premium envelopes, printed on both sides (Gelato "cl_4-4"):
   the artwork on the front, a postcard back on the reverse (made in the customer's browser: product.back, see drawBack() in prints.js).
   Upright and landscape are the two sizes ("_ver" / "_hor"); a work opens on its own orientation. Gelato cost (Dec 2026): 5.97 € + shipping 2.80 € (+0.51 € per extra pack). */
const CARDS_TPL = 'pack_of_cards_qt_10_pcs_pf_a6_upt_300-gsm-110lb-uncoated_cl_4-4_ct_none_prt_none_sft_none_set_round-8mm_{size}_ept_premium';
const CARDS = () => ({ id: 'cards', kind: 'postcard', provider: 'gelato', label: { en: 'Postcards, pack of 10', es: 'Postales, paquete de 10', de: 'Postkarten, 10er-Pack' }, skuTemplate: CARDS_TPL, shipEU: 3.9, shipExtra: 0.6, enabled: true, cutout: true, back: 'postcard', days: '3–5',
  sizes: [{ key: 'A6', label: 'A6 · 10.5 × 14.8 cm', w: 10.5, h: 14.8, price: 16.9, sku: 'ver' }, { key: 'A6-h', label: 'A6 · 14.8 × 10.5 cm', w: 14.8, h: 10.5, price: 16.9, sku: 'hor' }] });
const EDITION = () => ({ id: 'edition', kind: 'digital', provider: '', label: { en: 'Numbered digital edition', es: 'Edición digital numerada', de: 'Nummerierte digitale Edition' }, skuTemplate: 'digital', price: null, edition: 0, enabled: false });
const POD_DELIVERY = 'Made to order by our print partner (Gelato) and shipped within the EU; usually delivered within 3–7 working days after payment, depending on the product.';
const starterPod = () => ({ enabled: false, products: [...recommendedProducts().map(p => ({ ...p, enabled: false })), EDITION()] });
/* one click: the recommended products, prices, shipping, delivery and return rules; keeps photos uploaded in the admin and the digital edition */
function applyRecommended(allOnWorks) {
  const old = new Map((S.pod.products || []).map(p => [p.id, p]));
  const next = recommendedProducts().map(p => { const o = old.get(p.id); if (o && o.photo) p.photo = o.photo; return p; });
  next.push(old.get('edition') || EDITION());
  S.pod.products = next; S.pod.enabled = true;
  if (!String(S.settings.podDelivery || '').trim()) S.settings.podDelivery = POD_DELIVERY;
  if (S.settings.returnCost !== 'seller' && !String(S.settings.returnCostEstimate || '').trim()) { S.settings.returnCost = 'buyer'; S.settings.returnCostEstimate = '€20'; }
  let n = 0; if (allOnWorks) allWorks().filter(w => !w._hidden).forEach(w => { const it = item(w.id); if (!it.prints) { it.prints = true; n++; } });
  return n;
}

const DEFAULTS = () => ({
  version: 2, features: { shop: true, circle: false },
  settings: { currency: 'EUR', paypalClientId: '', paypalSandbox: false, shippingEU: null, delivery: '', returnCost: 'buyer', returnCostEstimate: '', formProvider: '', backendUrl: '', podDelivery: '', hosting: '' },
  seller: { name: 'Andrés Felipe Marín Franco', street: '', postcode: '', city: '', country: '', email: '', phone: '', vat: 'unset', vatId: '' },
  items: {}, pod: starterPod(),
  works: { added: [], edits: {}, hidden: [] }, texts: { en: {}, es: {}, de: {} }, cv: null, hero: { ids: [] }
});
let S = DEFAULTS(), baseline = '', tab = 'works', REV = 0;
const WF = { q: '', status: 'all', cat: 'all', vis: 'all', sel: new Set() };

function clean(o) {
  const c = JSON.parse(JSON.stringify(o)); const items = {};
  Object.entries(c.items || {}).forEach(([id, it]) => {
    const r = {};
    if (it.status && it.status !== 'inquire') r.status = it.status;
    if (it.price > 0) r.price = Number(it.price);
    if (it.shipping !== '' && it.shipping != null && !isNaN(it.shipping)) r.shipping = Number(it.shipping);
    if (it.note && it.note.trim()) r.note = it.note.trim();
    if (it.prints) {
      r.prints = true;
      ['printFile', 'apparelFile'].forEach(k => { if (it[k] && String(it[k]).trim()) r[k] = String(it[k]).trim(); });
      if (it.edition > 0) r.edition = Math.floor(Number(it.edition));
    }
    if (Object.keys(r).length) items[id] = r;
  });
  c.items = items;
  const nn = v => (v === '' || v == null || isNaN(v) ? null : Number(v));
  c.pod = c.pod && typeof c.pod === 'object' ? c.pod : { enabled: false, products: [] };
  c.pod.enabled = !!c.pod.enabled;
  c.pod.products = (c.pod.products || []).map(p => {
    ['shipEU', 'shipExtra', 'price', 'edition', 'areaW', 'areaH'].forEach(k => { if (k in p) p[k] = nn(p[k]); });
    if (p.kind === 'digital') { delete p.cutout; delete p.areaW; delete p.areaH; } else p.cutout = !!p.cutout;
    p.enabled = !!p.enabled; p.skuTemplate = String(p.skuTemplate || '').trim();
    const nb = (v, d, lo, hi) => Math.max(lo, Math.min(hi, isNaN(v) || v === '' || v == null ? d : Number(v)));
    if (p.kind === 'digital' || !Array.isArray(p.photos)) delete p.photos;
    else {
      p.photos = p.photos.filter(f => f && PH_SRC.test(f.src || '')).map(f => { const wr = Array.isArray(f.clip) && f.clip.length === 4, o = { src: f.src, pa: r2(nb(f.pa, 1, .2, 5)), x: r2(nb(f.x, 30, wr ? -200 : 0, 100)), y: r2(nb(f.y, 22, wr ? -200 : 0, 100)), w: r2(nb(f.w, 40, 5, wr ? 300 : 100)), blend: f.blend === 'normal' ? 'normal' : 'multiply' }; if (f.color && (p.colors || []).some(c => c.key === f.color)) o.color = String(f.color); if (Array.isArray(f.clip) && f.clip.length === 4) o.clip = f.clip.map(v => r2(nb(v, 0, 0, 100))); return o; });
      if (!p.photos.length) delete p.photos;
    }
    if (p.days != null && String(p.days).trim()) p.days = String(p.days).trim().slice(0, 24); else delete p.days;
    if (p.kind === 'digital' || !p.photo || !PH_ID.test(p.photo.drive || '')) delete p.photo;
    else { const f = p.photo, n = (v, d, lo, hi) => Math.max(lo, Math.min(hi, isNaN(v) || v === '' || v == null ? d : Number(v))); p.photo = { drive: f.drive, pa: r2(n(f.pa, 1, .2, 5)), x: r2(n(f.x, 30, 0, 100)), y: r2(n(f.y, 22, 0, 100)), w: r2(n(f.w, 40, 5, 100)), blend: f.blend === 'normal' ? 'normal' : 'multiply' }; if (f.color && (p.colors || []).some(c => c.key === f.color)) p.photo.color = String(f.color); }
    p.sizes = (p.sizes || []).filter(z => z && String(z.key || '').trim() && String(z.label || z.key).trim()); p.sizes.forEach(sz => { ['price', 'w', 'h'].forEach(k => { if (k in sz) sz[k] = nn(sz[k]); }); if (sz.sku === '') delete sz.sku; });
    if (p.colors) { p.colors = p.colors.filter(z => z && String(z.key || '').trim() && String(z.label || z.key).trim()); p.colors.forEach(c => { c.hex = hex6(c.hex); if (c.sku === '') delete c.sku; }); }
    return p;
  });
  const W = c.works || {}, ed = {}, nz = v => v !== '' && v != null && !(typeof v === 'number' && isNaN(v));
  Object.entries(W.edits || {}).forEach(([id, e]) => { const r = {}; Object.entries(e || {}).forEach(([k, v]) => { if (nz(v)) r[k] = v; }); if (Object.keys(r).length) ed[id] = r; });
  c.works = {}; const added = (W.added || []).filter(a => a && a.id && a.title);
  if (added.length) c.works.added = added; if (Object.keys(ed).length) c.works.edits = ed; if ((W.hidden || []).length) c.works.hidden = [...new Set(W.hidden)];
  if (!Object.keys(c.works).length) delete c.works;
  const tt = {}; ['en', 'es', 'de'].forEach(l => { const o = {}; Object.entries((c.texts || {})[l] || {}).forEach(([k, v]) => { if (typeof v === 'string' && v.trim() && !(window.I18N && I18N[l] && I18N[l][k] === v)) o[k] = v; }); if (Object.keys(o).length) tt[l] = o; });
  if (Object.keys(tt).length) c.texts = tt; else delete c.texts;
  if (!c.cv || (!Array.isArray(c.cv.edu) && !Array.isArray(c.cv.exh))) delete c.cv;
  if (!c.hero || !(c.hero.ids || []).length) delete c.hero;
  c.version = 2; delete c.rev; delete c.updated;
  c.settings.backendUrl = String(c.settings.backendUrl || '').trim(); c.settings.podDelivery = String(c.settings.podDelivery || '').trim();
  c.settings.shippingEU = c.settings.shippingEU === '' || c.settings.shippingEU == null || isNaN(c.settings.shippingEU) ? null : Number(c.settings.shippingEU);
  return c;
}
const snapshot = () => JSON.stringify(clean(S));
const dirty = () => snapshot() !== baseline;
function persistDraft() { const sn = snapshot(); ls.set('afm-draft', sn); if (sn !== baseline) { ls.set('afm-admin-draft', sn); ls.set('afm-admin-draft-rev', String(REV)); } else { ls.del('afm-admin-draft'); ls.del('afm-admin-draft-rev'); } }   // afm-draft feeds the "Preview" of the site
function merge(d) {
  const base = DEFAULTS();
  const pod = d.pod && typeof d.pod === 'object' ? { enabled: !!d.pod.enabled, products: Array.isArray(d.pod.products) ? d.pod.products : [] } : base.pod;
  const w = d.works || {}, tx3 = d.texts || {};
  S = { version: 2, features: { ...base.features, ...(d.features || {}) }, settings: { ...base.settings, ...(d.settings || {}) }, seller: { ...base.seller, ...(d.seller || {}) }, items: { ...(d.items || {}) }, pod: { ...(d.pod || {}), ...pod },
    works: { added: Array.isArray(w.added) ? w.added : [], edits: w.edits && typeof w.edits === 'object' ? w.edits : {}, hidden: Array.isArray(w.hidden) ? w.hidden : [] },
    texts: { en: { ...(tx3.en || {}) }, es: { ...(tx3.es || {}) }, de: { ...(tx3.de || {}) } }, cv: d.cv && typeof d.cv === 'object' ? d.cv : null, hero: { ids: Array.isArray(d.hero && d.hero.ids) ? d.hero.ids : [] } };
}
const item = id => (S.items[id] ||= {});
/* the works as the site will show them: shipped works with the edits applied, plus the ones added in the admin (hidden ones are flagged, not removed) */
const WORK_EDIT_KEYS = ['title', 'year', 'yearLabel', 'cat', 'medium', 'family', 'r', 'c', 'wcm', 'hcm', 'img'];
function allWorks() {
  const hid = new Set(S.works.hidden || []);
  const base = WORKS.map(w => { const e = S.works.edits[w.id] || {}, o = { ...w }; WORK_EDIT_KEYS.forEach(k => { if (e[k] !== undefined && e[k] !== '' && e[k] !== null) o[k] = e[k]; }); o._hidden = hid.has(w.id); o._edited = !!Object.keys(e).length; return o; });
  return S.works.added.map(a => ({ status: 'inquire', cat: 'painting', family: 'oil', c: '#888888', ...a, _added: true, _hidden: hid.has(a.id) })).concat(base);
}
const imgSrc = (w, k) => {
  const i = w.img;
  if (i && i[k]) return /^(https?:|data:|blob:)/.test(i[k]) ? i[k] : '../' + i[k];
  if (i && i.drive && /^[\w-]{10,}$/.test(i.drive)) return `https://lh3.googleusercontent.com/d/${i.drive}=w${k === 't' ? 400 : 1600}`;
  return `../assets/img/works/${k === 't' ? 'thumb' : 'large'}/${w.id}.webp`;
};
const forSale = () => allWorks().filter(w => !w._hidden && (S.items[w.id] || {}).status === 'available' && S.items[w.id].price > 0).length;

/* ───────────── status card ───────────── */
function checks() {
  const s = S.settings, c = S.seller;
  return [
    ['st.paypal', !!s.paypalClientId], ['st.ship', s.shippingEU !== null && s.shippingEU !== '' && !isNaN(s.shippingEU)], ['st.delivery', !!(s.delivery || '').trim()],
    ['st.address', !!(c.street && c.postcode && c.city && c.country)], ['st.vat', c.vat === 'included' || c.vat === 'exempt' || c.vat === 'outside'], ['st.return', s.returnCost === 'seller' || !!String(s.returnCostEstimate || '').trim()]
  ];
}
const num0 = v => v !== null && v !== '' && v !== undefined && !isNaN(v);
function podMissing(p) {
  const m = [], priced = p.sizes && p.sizes.length ? p.sizes.some(z => (z.price > 0 ? z.price : p.price) > 0) : p.price > 0;
  if (!priced) m.push(tx('pd.m.price'));
  if (!p.skuTemplate) m.push(tx('pd.m.sku'));
  else {
    if (p.sizes && p.sizes.length && p.kind !== 'digital' && !p.skuTemplate.includes('{size}') && !p.sizes.every(z => z.sku)) m.push(tx('pd.m.sizepl'));
    if (p.colors && p.colors.length && !p.skuTemplate.includes('{color}') && !p.colors.every(z => z.sku)) m.push(tx('pd.m.colorpl'));
  }
  if (p.kind !== 'digital' && !(num0(p.shipEU) && p.shipEU >= 0)) m.push(tx('pd.m.ship'));
  if (p.kind !== 'digital' && p.cutout && !((p.areaW > 0 && p.areaH > 0) || ((p.sizes || []).length && p.sizes.every(z => z.w > 0 && z.h > 0)))) m.push(tx('pd.m.area'));
  return m;
}
const podSellable = p => p.enabled && !podMissing(p).length;
const podOffered = () => allWorks().filter(w => !w._hidden && (S.items[w.id] || {}).prints).length;
function podChecks() {
  const s = S.settings, c = S.seller, pd = S.pod;
  return [
    ['pc.backend', /^https:\/\/script\.google\.com\/macros\/s\//.test(s.backendUrl || '')], ['st.paypal', !!s.paypalClientId], ['pc.delivery', !!String(s.podDelivery || '').trim()],
    ['st.address', !!(c.street && c.postcode && c.city && c.country)], ['st.vat', c.vat === 'included' || c.vat === 'exempt' || c.vat === 'outside'], ['st.return', s.returnCost === 'seller' || !!String(s.returnCostEstimate || '').trim()],
    ['pc.products', (pd.products || []).some(podSellable)]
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
  if (!S.pod.enabled) card.appendChild(el('p', { class: 'help', text: tx('st.pod.off') }));
  else {
    const pc = podChecks(), pr = pc.every(x => x[1]);
    card.appendChild(el('p', { class: 'big', text: tx(pr ? 'st.pod.ready' : 'st.pod.notready') }));
    const u2 = el('ul'); pc.forEach(([k, ok]) => u2.appendChild(el('li', { class: 'pillbox' + (ok ? ' ok' : ''), text: tx(k) })));
    u2.appendChild(el('li', { class: 'pillbox ok', text: tx('pc.works', { n: podOffered() }) })); card.appendChild(u2);
  }
  let bar = $('#save-bar');
  if (!bar) { bar = el('div', { id: 'save-bar', role: 'status', hidden: true }, [el('span', { id: 'save-bar-t' }), el('button', { type: 'button', class: 'btn btn-primary sm', id: 'save-bar-b', onclick: () => publish() })]); document.body.appendChild(bar); }
  bar.hidden = !dirty(); $('#save-bar-t').textContent = tx('sv.bar'); $('#save-bar-b').textContent = tx('publish'); $('#top-publish').classList.toggle('dirty', dirty());
  persistDraft();
}

/* ───────────── tabs ───────────── */
function renderTabs() {
  const nav = $('#tabs'); nav.innerHTML = '';
  ['works', 'texts', 'cv', 'shop', 'pod', 'orders', 'books', 'seller', 'features', 'claude', 'backups'].forEach(k => nav.appendChild(el('button', { type: 'button', class: 'chip', role: 'tab', 'aria-pressed': String(tab === k), text: tx('tab.' + k), onclick: () => { tab = k; renderTabs(); renderPanel(); } })));
  $('#top-publish').textContent = tx('publish'); $('#t-view').textContent = tx('view'); $('#t-prev').textContent = tx('preview'); $('#t-out').textContent = tx('signout');
  document.querySelectorAll('[data-alang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.alang === L)));
}
document.querySelectorAll('[data-alang]').forEach(b => b.addEventListener('click', () => { L = b.dataset.alang; ls.set('afm-admin-lang', L); document.documentElement.lang = L; renderAll(); }));
$('#top-publish').addEventListener('click', () => publish());
$('#t-out').addEventListener('click', () => signOut());
function previewWhy() {
  if (!S.pod.enabled) return [tx('pv.podoff')];
  const why = podChecks().filter(c => !c[1]).map(c => tx(c[0]));
  if (!podOffered()) why.push(tx('pv.nowork'));
  return why;
}
$('#t-prev').addEventListener('click', () => { persistDraft(); window.open('../?preview=1', 'afm-preview'); const why = previewWhy(); toast(why.length ? tx('pv.hidden', { x: why.join(', ') }) : tx('pv.opened'), 12000); });

const field = (label, input, help) => el('label', { class: 'field' }, [el('span', { class: 'lbl', text: label }), input, help ? el('small', { class: 'help', text: help }) : null]);
const bind = (obj, key, input, { num = false } = {}) => { input.value = obj[key] ?? ''; input.addEventListener('input', () => { obj[key] = num ? (input.value === '' ? null : Number(input.value)) : input.value; renderStatus(); }); return input; };

function renderPanel() {
  const p = $('#panel'); p.innerHTML = '';
  ({ works: panelWorks, shop: panelShop, pod: panelPod, seller: panelSeller, features: panelFeatures, ...ADMIN.panels })[tab](p);
}

/* works */
const STATUSES = ['inquire', 'available', 'reserved', 'sold', 'collection', 'nfs'];
function panelWorks(p) {
  const bar = el('div', { class: 'tbar' });
  const q = el('input', { type: 'search', value: WF.q, placeholder: tx('w.search') }); q.addEventListener('input', () => { WF.q = q.value.toLowerCase(); fillRows(); });
  const st = el('select'); [['all', tx('w.all')], ...STATUSES.map(s => [s, tx('s.' + s)])].forEach(([v, l]) => st.appendChild(el('option', { value: v, text: l }))); st.value = WF.status; st.addEventListener('change', () => { WF.status = st.value; fillRows(); });
  const ct = el('select'); [['all', tx('w.all')], ['painting', tx('w.paint')], ['drawing', tx('w.draw')]].forEach(([v, l]) => ct.appendChild(el('option', { value: v, text: l }))); ct.value = WF.cat; ct.addEventListener('change', () => { WF.cat = ct.value; fillRows(); });
  const vs = el('select'); [['all', tx('w.all')], ['shown', tx('w.vis.shown')], ['hidden', tx('w.vis.hidden')]].forEach(([v, l]) => vs.appendChild(el('option', { value: v, text: l }))); vs.value = WF.vis; vs.addEventListener('change', () => { WF.vis = vs.value; fillRows(); });
  const count = el('span', { class: 'cnt' });
  // bulk
  const bs = el('select'); STATUSES.forEach(s => bs.appendChild(el('option', { value: s, text: tx('s.' + s) })));
  const bp = el('input', { type: 'number', min: '0', step: '1', placeholder: '€' });
  const bpr = el('select'); [['', tx('w.bulk.nochange')], ['on', tx('w.bulk.pon')], ['off', tx('w.bulk.poff')]].forEach(([v, l]) => bpr.appendChild(el('option', { value: v, text: l })));
  const bvis = el('select'); [['', tx('w.bulk.nochange')], ['show', tx('w.bulk.show')], ['hide', tx('w.bulk.hide')]].forEach(([v, l]) => bvis.appendChild(el('option', { value: v, text: l })));
  const selAll = el('input', { type: 'checkbox' });
  const selLbl = el('span', { class: 'cnt' });
  const apply = el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('w.bulk.apply'), onclick: () => { WF.sel.forEach(id => { const it = item(id); it.status = bs.value; if (bp.value !== '') it.price = Number(bp.value); if (bpr.value) it.prints = bpr.value === 'on' ? true : undefined; if (bvis.value) { const h = S.works.hidden.filter(x => x !== id); if (bvis.value === 'hide') h.push(id); S.works.hidden = h; } }); fillRows(); renderStatus(); } });
  bar.append(el('button', { type: 'button', class: 'btn btn-primary sm', text: tx('w.add'), onclick: () => window.ADMIN.editWork && window.ADMIN.editWork(null, fillRows) }), field(tx('w.search'), q), field(tx('w.status'), st), field(tx('w.cat'), ct), field(tx('w.vis'), vs), el('div', { class: 'grow' }, count),
    el('div', { class: 'bulk' }, [el('label', { class: 'check' }, [selAll, el('span', { text: tx('w.sel') })]), field(tx('w.status'), bs), field(tx('w.bulk.price'), bp), field(tx('w.bulk.prints'), bpr), field(tx('w.vis'), bvis), apply, selLbl]));
  p.appendChild(bar);
  const tbl = el('table', { class: 'wt' }); tbl.appendChild(el('thead', {}, el('tr', {}, ['', '', tx('w.th.work'), tx('w.th.shown'), tx('w.th.status'), tx('w.th.price'), tx('w.th.ship'), tx('w.th.prints'), tx('w.th.note'), ''].map(h => el('th', { text: h })))));
  const body = el('tbody'); tbl.appendChild(body); p.appendChild(tbl);
  let shown = [];
  selAll.addEventListener('change', () => { shown.forEach(w => selAll.checked ? WF.sel.add(w.id) : WF.sel.delete(w.id)); fillRows(); });
  function fillRows() {
    body.innerHTML = '';
    shown = allWorks().filter(w => (WF.cat === 'all' || w.cat === WF.cat) && (!WF.q || w.title.toLowerCase().includes(WF.q)) && (WF.status === 'all' || ((S.items[w.id] || {}).status || 'inquire') === WF.status) && (WF.vis === 'all' || (WF.vis === 'hidden') === !!w._hidden));
    count.textContent = tx('w.count', { n: shown.length }); selLbl.textContent = tx('w.sel1', { n: WF.sel.size });
    shown.forEach(w => {
      const it = S.items[w.id] || {}, tr = el('tr');
      const mark = () => { const cur = S.items[w.id] || {}; tr.className = (cur.status === 'available' && !(cur.price > 0) ? 'bad ' : '') + (cur.status === 'available' && cur.price > 0 ? 'sale' : ''); };
      const cb = el('input', { type: 'checkbox' }); cb.checked = WF.sel.has(w.id); cb.addEventListener('change', () => { cb.checked ? WF.sel.add(w.id) : WF.sel.delete(w.id); selLbl.textContent = tx('w.sel1', { n: WF.sel.size }); });
      const sel = el('select'); STATUSES.forEach(s => sel.appendChild(el('option', { value: s, text: tx('s.' + s) }))); sel.value = it.status || 'inquire';
      const price = el('input', { type: 'number', min: '0', step: '1', placeholder: '—' }); price.value = it.price ?? '';
      const ship = el('input', { type: 'number', min: '0', step: '1', placeholder: tx('w.ship.ph') }); ship.value = it.shipping ?? '';
      const note = el('input', { type: 'text', class: 'note', placeholder: '' }); note.value = it.note || '';
      const pr = el('input', { type: 'checkbox', 'aria-label': tx('w.th.prints') }); pr.checked = !!it.prints;
      const warn = el('div', { class: 'sub', text: '' });
      const on = el('input', { type: 'checkbox', class: 'sw-toggle', role: 'switch', 'aria-label': tx('w.th.shown') + ': ' + w.title }); on.checked = !w._hidden; tr.classList.toggle('off', !on.checked);
      on.addEventListener('change', () => { const h = S.works.hidden.filter(x => x !== w.id); if (!on.checked) h.push(w.id); S.works.hidden = h; tr.classList.toggle('off', !on.checked); renderStatus(); });
      const upd = () => { const cur = item(w.id); cur.status = sel.value; cur.price = price.value === '' ? undefined : Number(price.value); cur.shipping = ship.value === '' ? undefined : Number(ship.value); cur.note = note.value; cur.prints = pr.checked ? true : undefined; warn.textContent = cur.status === 'available' && !(cur.price > 0) ? tx('w.price.req') : ''; mark(); renderStatus(); };
      [sel, price, ship, note, pr].forEach(n => n.addEventListener('input', upd)); sel.addEventListener('change', upd);
      tr.append(el('td', {}, cb), el('td', {}, el('img', { src: imgSrc(w, 't'), alt: '', loading: 'lazy' })),
        el('td', {}, [el('div', { class: 'ti', text: w.title }), (w._hidden || w._added || w._edited) ? el('div', { class: 'badges' }, [w._added ? el('span', { class: 'bdg new', text: tx('w.badge.new') }) : null, w._hidden ? el('span', { class: 'bdg off', text: tx('w.badge.hidden') }) : null, w._edited ? el('span', { class: 'bdg', text: tx('w.badge.edited') }) : null]) : null, el('div', { class: 'sub', text: [w.yearLabel || w.year || '—', w.wcm ? `${w.hcm} × ${w.wcm} cm` : ''].filter(Boolean).join(' · ') }), warn]),
        el('td', { class: 'shown' }, on), el('td', {}, sel), el('td', {}, price), el('td', {}, ship), el('td', { class: 'pr' }, pr), el('td', {}, note), el('td', {}, el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('w.edit'), onclick: () => window.ADMIN.editWork && window.ADMIN.editWork(w.id, fillRows) })));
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

/* add a product by pasting its Gelato product UID: the kind, size/colour placeholders and a first guess of the print area are read from the code itself */
const UID_LABEL = {
  tee: { en: 'T-shirt', es: 'Camiseta', de: 'T-Shirt' }, hoodie: { en: 'Hoodie', es: 'Sudadera con capucha', de: 'Kapuzenpullover' },
  tote: { en: 'Tote bag', es: 'Bolsa de tela', de: 'Stoffbeutel' }, mug: { en: 'Mug', es: 'Taza', de: 'Tasse' }, print: { en: 'Print', es: 'Impresión', de: 'Druck' }
};
const UID_PAPER = { a0: [84.1, 118.9], a1: [59.4, 84.1], a2: [42, 59.4], a3: [29.7, 42], a4: [21, 29.7], a5: [14.8, 21], a6: [10.5, 14.8] };
/* colour names Gelato uses in its product codes (gco_…) → an approximate garment colour; only used to tint the picture in the shop and editable by hand */
const UID_HEX = {
  white: '#f4f3ef', black: '#1a1a1a', navy: '#1f2a44', 'light-blue': '#a9c4e4', natural: '#e6dcc8', grey: '#9a9a98', red: '#b3261e', green: '#2e6b3a', yellow: '#e8c547', pink: '#e8a0b8',
  ink: '#1f2b3d', 'sport-grey': '#9a9ea3', ash: '#cfd0d0', 'ash-grey': '#cfd0d0', 'ice-grey': '#d4d6d8', 'dark-heather': '#3f4246', 'heather-grey': '#a4a6a8', 'dark-grey': '#4a4c50', charcoal: '#3b3e42', 'light-grey': '#cfd0d0',
  'carolina-blue': '#7bafd4', 'royal-blue': '#2a4ea6', royal: '#2a4ea6', sapphire: '#1e87c4', 'indigo-blue': '#3f5f7e', 'stone-blue': '#5d7585', 'heather-navy': '#3a4660', 'tropical-blue': '#1fa3c4', 'sky-blue': '#8fc1e8', turquoise: '#2bb3b1', teal: '#1d6f77',
  'cardinal-red': '#8e1c2b', 'cherry-red': '#a2192e', maroon: '#5b1f2c', burgundy: '#5b1f2c', orange: '#e0702c', 'texas-orange': '#b8662f', gold: '#e8b32c', daisy: '#f1d24a', 'sunshine-yellow': '#f2cf3b',
  lime: '#8bc34a', kiwi: '#8fc065', 'irish-green': '#2f9e58', 'kelly-green': '#2f9e58', 'forest-green': '#234a30', 'military-green': '#5a6040', olive: '#6a6b3e', 'mint-green': '#a3d7bd', 'dark-green': '#234a30',
  purple: '#5a3a86', violet: '#8a74c4', lavender: '#c3b6e0', orchid: '#d9b4d6', sand: '#d8c9a8', cream: '#efe6d0', beige: '#d8c9a8', khaki: '#b2a27a',
  'light-pink': '#f0c8d4', heliconia: '#d4457f', azalea: '#e7799f', 'safety-pink': '#ee6a97', coral: '#f0826a', brown: '#5a3d2b', 'dark-chocolate': '#3b2a22', 'brown-savana': '#7a5a3a'
};
const mixHex = (hex, to, t) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), a = h(hex), b = h(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function uidHex(name) {
  const n = String(name || '').toLowerCase();
  if (UID_HEX[n]) return UID_HEX[n];
  const words = n.split(/[-_ ]+/), base = ['white', 'black', 'navy', 'blue', 'red', 'green', 'yellow', 'orange', 'pink', 'purple', 'grey', 'gray', 'brown', 'sand', 'natural', 'gold', 'maroon', 'olive', 'teal', 'lime', 'mint']
    .find(k => words.includes(k) || (k.length > 3 && n.includes(k)));
  if (!base) return '#9a9a98';
  let hex = UID_HEX[base] || (base === 'gray' ? UID_HEX.grey : UID_HEX.blue || '#3b6fb6');
  if (base === 'blue') hex = '#3b6fb6';
  if (words.includes('light') || words.includes('pale')) hex = mixHex(hex, '#ffffff', .45);
  if (words.includes('dark') || words.includes('deep')) hex = mixHex(hex, '#000000', .35);
  return hex;
}
const uidTitle = w => String(w || '').replace(/[-_]+/g, ' ').replace(/^./, c => c.toUpperCase());
const uidNum = n => String(Math.round(n * 10) / 10);
function parseUid(raw, products, opts) {
  opts = opts || {};
  const uid = String(raw || '').trim();
  if (!/^[a-z0-9][a-z0-9_.\-]{8,220}$/i.test(uid) || !uid.includes('_')) return { error: 'bad' };
  const cardPack = /^pack_of_cards_/.test(uid) && /_cl_4-4_/.test(uid) && /_(ver|hor)(_|$)/.test(uid) && !!UID_PAPER[(uid.match(/_pf_([a-z0-9]+)_/) || [])[1]];   // two-sided, handled below
  if (!cardPack && (/(^|_)4-4(_|$)/.test(uid) || /^(wall_calendar|calendar|photo_book|photobook|pack_of_cards|cards_|folded)/i.test(uid))) return { error: 'double' };
  const seg = key => { const m = uid.match(new RegExp('(?:^|_)' + key + '_([^_]+)')); return m ? m[1] : ''; };
  const idFor = b => { let id = b, n = 1; const have = new Set(products.map(x => x.id)); while (have.has(id)) id = b + '-' + (++n); return id; };
  const common = { provider: 'gelato', shipEU: null, shipExtra: null, enabled: false };
  const sameAll = tpl => products.filter(x => x.skuTemplate === tpl), sameTpl = tpl => { const all = sameAll(tpl); return all.find(x => x.kind === 'print') || all[0]; };   // a size goes to the main print product
  const mk = (kind, label, tpl, extra) => ({ id: idFor(kind), kind, label: label, skuTemplate: tpl, price: null, ...common, ...extra });
  if (cardPack) {   // two-sided card pack: art front + postcard back
    const tpl = uid.replace(/_(ver|hor)(_|$)/, '_{size}$2'), d = UID_PAPER[uid.match(/_pf_([a-z0-9]+)_/)[1]], qn = (uid.match(/_qt_(\d+)_/) || [])[1] || '10', key = uid.match(/_pf_([a-z0-9]+)_/)[1].toUpperCase();
    if (products.some(x => x.skuTemplate === tpl)) return { error: 'dup' };
    return { product: { ...mk('postcard', { en: 'Postcards, pack of ' + qn, es: 'Postales, paquete de ' + qn, de: 'Postkarten, ' + qn + 'er-Pack' }, tpl, { cutout: true, back: 'postcard' }), id: idFor('cards'),
      sizes: [{ key, label: key + ' · ' + uidNum(d[0]) + ' × ' + uidNum(d[1]) + ' cm', w: d[0], h: d[1], price: null, sku: 'ver' }, { key: key + '-h', label: key + ' · ' + uidNum(d[1]) + ' × ' + uidNum(d[0]) + ' cm', w: d[1], h: d[0], price: null, sku: 'hor' }] } };
  }
  if (/^apparel_product_/.test(uid)) {
    const cat = seg('gca'), kind = /hood|sweat|zip/.test(cat) ? 'hoodie' : 'tee', size = seg('gsi'), color = seg('gco');
    const tpl = uid.replace(/(_gsi_)[^_]+/, '$1{size}').replace(/(_gco_)[^_]+/, '$1{color}');
    const col = color ? { key: color, label: uidTitle(color), hex: uidHex(color) } : null, sz = size ? { key: uidSizeLabel(size), label: uidSizeLabel(size), sku: size } : null, old = sameTpl(tpl);
    if (old) {
      const adds = [];
      if (col && !(old.colors || []).some(c => c.key === col.key)) adds.push({ kind: 'color', item: col, name: col.label });
      if (sz && !(old.sizes || []).some(z => String(z.sku || z.key).toLowerCase() === size || String(z.key).toLowerCase() === size)) adds.push({ kind: 'size', item: sz, name: sz.label });
      if (!adds.length) return { error: 'dup' };
      return { merge: old.id, kind: adds[0].kind, item: adds[0].item, name: adds[0].name, adds };
    }
    const area = kind === 'hoodie' ? [28, 35] : [30, 40], base = UID_LABEL[kind] || { en: uidTitle(cat), es: uidTitle(cat), de: uidTitle(cat) };
    const maker = uid.split('_').slice(-2).map(x => x.replace(/(^|-)([a-z])/g, (m, a, b) => a + b.toUpperCase())).join(' ');
    const label = products.some(x => x.label && x.label.en === base.en) ? { en: base.en + ' · ' + maker, es: base.es + ' · ' + maker, de: base.de + ' · ' + maker } : base;   // a second T-shirt from another maker gets its maker in the name
    return { product: mk(kind, label, tpl, { cutout: true, areaW: area[0], areaH: area[1], sizes: size ? (opts.exact ? [sz] : GEL_SIZES()) : [], colors: col ? [col] : [] }) };
  }
  if (/^flat_/.test(uid)) {
    const frag = (uid.match(/^flat_([^_]+)_/) || [])[1] || '', tpl = uid.replace(/^flat_[^_]+_/, 'flat_{size}_'), hor = /_hor$/.test(uid);
    let w = 0, h = 0, key = '', label = '';
    const m = frag.match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)-(mm|cm|in|inch)/);
    if (UID_PAPER[frag.split('-')[0]]) { const d = UID_PAPER[frag.split('-')[0]]; [w, h] = hor ? [d[1], d[0]] : d; key = frag.split('-')[0].toUpperCase(); label = key + ' · ' + uidNum(w) + ' × ' + uidNum(h) + ' cm'; }
    else if (m) { const f = m[3] === 'mm' ? .1 : m[3] === 'cm' ? 1 : 2.54; [w, h] = hor ? [+m[2] * f, +m[1] * f] : [+m[1] * f, +m[2] * f]; key = m[1] + 'x' + m[2]; label = uidNum(w) + ' × ' + uidNum(h) + ' cm'; }
    else { key = frag || 'size'; label = uidTitle(frag); }
    const size = { key, label, price: null, sku: frag }; if (w && h) { size.w = w; size.h = h; }
    const old = sameTpl(tpl);
    if (old) { if (sameAll(tpl).some(o => (o.sizes || []).some(z => z.key === key || z.sku === frag))) return { error: 'dup' }; return { merge: old.id, kind: 'size', item: size, name: label }; }
    return { product: mk('print', UID_LABEL.print, tpl, { cutout: !!(w && h), sizes: [size] }) };
  }
  if (/^bottle_/.test(uid)) {
    if (sameTpl(uid)) return { error: 'dup' };
    const oz = (seg('bsz').match(/^(\d+)/) || [])[1], t = 'Water bottle' + (oz ? ' ' + oz + ' oz' : '');
    return { product: mk('mug', { en: t, es: 'Botella de agua' + (oz ? ' ' + oz + ' oz' : ''), de: 'Trinkflasche' + (oz ? ' ' + oz + ' oz' : '') }, uid, { cutout: false }) };
  }
  if (/^mug_/.test(uid)) {
    if (sameTpl(uid)) return { error: 'dup' };
    const travel = /travel/.test(uid), oz = (seg('msz').match(/^(\d+)/) || [])[1], t = (travel ? 'Travel mug' : 'Mug') + (oz ? ' ' + oz + ' oz' : '');
    return { product: mk('mug', { en: t, es: t, de: t }, uid, travel ? { cutout: false } : { cutout: true, areaW: 21, areaH: 9 }) };
  }
  if (/^bag_/.test(uid)) {
    const color = seg('bco'), tpl = uid.replace(/(_bco_)[^_]+/, '$1{color}'), col = color ? { key: color, label: uidTitle(color), hex: uidHex(color) } : null, old = sameTpl(tpl);
    if (old) { if (col && !(old.colors || []).some(c => c.key === col.key)) return { merge: old.id, kind: 'color', item: col, name: col.label }; return { error: 'dup' }; }
    return { product: mk('tote', UID_LABEL.tote, color ? tpl : uid, { cutout: true, areaW: 30, areaH: 30, colors: col ? [col] : [] }) };
  }
  if (sameTpl(uid)) return { error: 'dup' };
  const t = uidTitle(uid.split('_')[0]);
  return { product: mk('print', { en: t, es: t, de: t }, uid, { cutout: false }) };
}

/* Gelato sizes (…gsi_2xl…) → what the shop shows; the code fragment stays as it is for the order */
const uidSizeLabel = s => String(s || '').toUpperCase();
const SIZE_RANK = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', '4XL', '5XL'];
function sortSizes(p) {
  const z = p.sizes || [];
  if (z.length > 1 && z.every(s => s.w > 0 && s.h > 0)) z.sort((x, y) => x.w * x.h - y.w * y.h);
  else if (z.length > 1 && z.every(s => SIZE_RANK.includes(String(s.key).toUpperCase()))) z.sort((x, y) => SIZE_RANK.indexOf(String(x.key).toUpperCase()) - SIZE_RANK.indexOf(String(y.key).toUpperCase()));
}
/* put the result of parseUid into the product list: a new product, or a size / colour added to one that exists */
function applyUid(r, products) {
  if (r.merge) {
    const t = products.find(x => x.id === r.merge);
    (r.adds || [{ kind: r.kind, item: r.item }]).forEach(a => { const f = a.kind === 'size' ? 'sizes' : 'colors'; (t[f] = t[f] || []).push(a.item); });
    sortSizes(t); return t;
  }
  sortSizes(r.product);
  products.splice(Math.max(0, products.findIndex(x => x.kind === 'digital')) || products.length, 0, r.product); return r.product;
}
/* every Gelato product code in a piece of text (a pasted list, a CSV, the text of a spreadsheet) */
const UID_START = /^(apparel_product|flat|mug|bottle|bag|wall_calendar|calendar|photo_book|photobook|pack_of_cards|cards|folded)_/;
function uidTokens(text) {
  const t = String(text || '').trim();
  if (/^\S+$/.test(t)) return [t.toLowerCase()];                           // one thing pasted: judge it as it is
  const seen = new Set();
  (t.toLowerCase().match(/[a-z0-9][a-z0-9.\-]*(?:_[a-z0-9.\-]+){2,}/g) || []).forEach(u => { if (u.length <= 220 && (UID_START.test(u) || (u.split('_').length >= 5 && /(^|_)\d-\d(_|$)/.test(u)))) seen.add(u); });
  return [...seen];
}
function importUids(text, products) {
  const toks = uidTokens(text), exact = toks.length > 1, n = { codes: toks.length, products: 0, sizes: 0, colors: 0, dup: 0, bad: 0, double: 0, last: null, error: '' };
  toks.forEach(u => {
    const r = parseUid(u, products, { exact });
    if (r.error) { n[r.error]++; n.error = r.error; return; }
    const t = applyUid(r, products); n.last = r;
    if (r.merge) (r.adds || [r]).forEach(a => { n[a.kind === 'size' ? 'sizes' : 'colors']++; }); else n.products++;
    n.lastProduct = t;
  });
  return n;
}
/* Gelato "full price list" CSV (semicolon or comma separated, with a Color column like "Black, #25282A"): adds the colours to the product the file name belongs to.
   The colour square comes from the file; costs are not read; the Gelato colour code is guessed from the name (check it with a Gelato test order). */
function parseCsv(text) {
  const t = String(text || '').replace(/^\uFEFF/, ''), first = t.split(/\r?\n/, 1)[0] || '', d = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === d) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim()));
}
function priceListTarget(name, products) {
  const n = String(name || '').toLowerCase().replace(/[_\-\s.]+/g, ' ');
  if (/gildan 5000/.test(n)) return products.find(x => x.kind === 'tee' && /gildan_5000/.test(x.skuTemplate || ''));
  if (/tee jays 5162|tee-jays 5162/.test(n)) return products.find(x => x.kind === 'hoodie' && /tee-jays_5162/.test(x.skuTemplate || ''));
  if (/tote/.test(n)) return products.find(x => x.kind === 'tote');
  return null;
}
function importPriceList(text, products, fileName) {
  const rows = parseCsv(text), head = (rows[0] || []).map(h => h.toLowerCase()), ci = head.indexOf('color') >= 0 ? head.indexOf('color') : head.indexOf('colour');
  if (ci < 0 || !head.includes('product price')) return null;                        // not a Gelato price list
  const seen = new Map();
  rows.slice(1).forEach(r => { const m = /^(.+?),\s*(#[0-9a-f]{3,6})$/i.exec(r[ci] || ''); if (m && !seen.has(m[1])) seen.set(m[1], m[2].toLowerCase()); });
  const t = priceListTarget(fileName, products), n = { colors: 0, dup: 0, total: seen.size, product: t, reason: '' };
  if (!t) n.reason = 'product';
  else if (!seen.size) n.reason = 'nocolors';
  if (n.reason) return n;
  t.colors = t.colors || [];
  seen.forEach((hex, name) => {
    const key = slugKey(name);
    if (t.colors.some(c => c.key === key)) { n.dup++; return; }
    t.colors.push({ key, label: name.replace(/^./, c => c.toUpperCase()), hex: hex6(hex) }); n.colors++;
  });
  return n;
}
/* the text inside a .xlsx file (a zip of XML files): enough to find the Gelato codes in it */
async function xlsxText(file) {
  const u = new Uint8Array(await file.arrayBuffer()), dv = new DataView(u.buffer), dec = new TextDecoder();
  let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  const count = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true), out = '';
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!/^xl\/(sharedStrings|worksheets\/[^/]+)\.xml$/.test(name)) continue;
    const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), data = u.subarray(start, start + csz);
    out += '\n' + (meth === 0 ? dec.decode(data) : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
  }
  return out;
}
async function readCodeFile(file) {
  if (file.size > 12 * 1024 * 1024) throw new Error('too big');
  return /\.xlsx$/i.test(file.name) ? xlsxText(file) : file.text();
}

/* sizes and colours as small tables: Gelato fills them in, the only thing to type is the price of each size */
const slugKey = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '');
const uniqKey = (list, base, self) => { const b = base || 'x'; let k = b, n = 1; while (list.some(z => z !== self && z.key === k)) k = b + '-' + (++n); return k; };
const hex6 = h => /^#[0-9a-f]{6}$/i.test(h || '') ? h : (/^#[0-9a-f]{3}$/i.test(h || '') ? '#' + h.slice(1).split('').map(c => c + c).join('') : '#cccccc');
function sizesEditor(prod, refresh) {
  const list = () => (prod.sizes = prod.sizes || []), auto = new WeakSet(), box = el('div', { class: 'field pd-rows' }), body = el('div', { class: 'pd-rowlist' });
  const dims = () => prod.kind === 'print' || list().some(z => z.w > 0 || z.h > 0);
  const numIn = (z, k, ph, label, step) => { const i = el('input', { type: 'number', min: '0', step, placeholder: ph, 'aria-label': label }); i.value = z[k] ?? ''; i.addEventListener('input', () => { z[k] = i.value === '' ? null : Number(i.value); refresh(); }); return i; };
  const draw = (focusLast) => {
    body.innerHTML = ''; const d = dims();
    if (!list().length) body.appendChild(el('p', { class: 'help', text: tx('pd.sz.empty') }));
    else {
      body.appendChild(el('div', { class: 'pd-row pd-head' + (d ? ' dim' : '') }, [tx('pd.sz.name'), tx('pd.sz.price'), d ? tx('pd.sz.w') : null, d ? tx('pd.sz.h') : null, tx('pd.sz.code'), ''].filter(x => x !== null).map(t => el('span', { text: t }))));
      list().forEach(z => {
        const nm = el('input', { type: 'text', placeholder: tx('pd.sz.name'), 'aria-label': tx('pd.sz.name') }); nm.value = z.label || z.key || '';
        nm.addEventListener('input', () => { z.label = nm.value; if (auto.has(z)) z.key = uniqKey(list(), slugKey(nm.value) || 'size', z); refresh(); });
        const code = el('input', { type: 'text', class: 'mono-ta', spellcheck: 'false', autocomplete: 'off', placeholder: tx('pd.sz.code'), 'aria-label': tx('pd.sz.code') }); code.value = z.sku || (auto.has(z) ? '' : z.key || '');
        code.addEventListener('input', () => { const v = code.value.trim(); if (v) z.sku = v; else delete z.sku; refresh(); });
        const pr = numIn(z, 'price', '€', tx('pd.sz.price'), '0.01'); pr.classList.add('pd-price');
        const del = el('button', { type: 'button', class: 'link-btn pd-del', title: tx('pd.sz.del'), 'aria-label': tx('pd.sz.del') + ': ' + (z.label || z.key), text: '✕', onclick: () => { list().splice(list().indexOf(z), 1); draw(); refresh(); } });
        body.appendChild(el('div', { class: 'pd-row' + (d ? ' dim' : '') }, [nm, pr, d ? numIn(z, 'w', 'cm', tx('pd.sz.w'), '0.1') : null, d ? numIn(z, 'h', 'cm', tx('pd.sz.h'), '0.1') : null, code, del]));
      });
    }
    if (focusLast) { const f = body.querySelectorAll('.pd-row:not(.pd-head) input[type=text]:not(.mono-ta)'); if (f.length) f[f.length - 1].focus(); }
  };
  const all = el('input', { type: 'number', min: '0', step: '0.01', placeholder: '€', 'aria-label': tx('pd.sz.all') });
  const tools = el('div', { class: 'ad-actions pd-rowtools' }, [
    el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pd.sz.add'), onclick: () => { const z = { key: uniqKey(list(), 'size'), label: '', price: null }; auto.add(z); list().push(z); draw(true); refresh(); } }),
    el('span', { class: 'pd-all' }, [el('span', { text: tx('pd.sz.all') }), all, el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pd.sz.apply'), onclick: () => { if (all.value === '') return; list().forEach(z => { z.price = Number(all.value); }); draw(); refresh(); } })])
  ]);
  box.append(el('span', { class: 'lbl', text: tx('pd.sz.title') }), el('small', { class: 'help', text: tx('pd.sz.help') }), body, tools);
  draw(); return box;
}
function colorsEditor(prod, refresh) {
  const list = () => (prod.colors = prod.colors || []), auto = new WeakSet(), box = el('div', { class: 'field pd-rows' }), body = el('div', { class: 'pd-rowlist pd-scroll' }), count = el('span', { class: 'help' });
  const draw = (focusLast) => {
    body.innerHTML = ''; count.textContent = list().length ? tx('pd.cl.count', { n: list().length }) : '';
    if (!list().length) body.appendChild(el('p', { class: 'help', text: tx('pd.cl.empty') }));
    list().forEach(z => {
      const sw = el('input', { type: 'color', class: 'pd-sw', 'aria-label': tx('pd.cl.hex') + ': ' + (z.label || z.key), title: tx('pd.cl.hex') }); sw.value = hex6(z.hex);
      sw.addEventListener('input', () => { z.hex = sw.value; refresh(); });
      const nm = el('input', { type: 'text', placeholder: tx('pd.cl.name'), 'aria-label': tx('pd.cl.name') }); nm.value = z.label || z.key || '';
      nm.addEventListener('input', () => { z.label = nm.value; if (auto.has(z)) z.key = uniqKey(list(), slugKey(nm.value) || 'color', z); refresh(); });
      const code = el('input', { type: 'text', class: 'mono-ta', spellcheck: 'false', autocomplete: 'off', placeholder: tx('pd.cl.code'), 'aria-label': tx('pd.cl.code') }); code.value = z.sku || (auto.has(z) ? '' : z.key || '');
      code.addEventListener('input', () => { const v = code.value.trim(); if (v) z.sku = v; else delete z.sku; refresh(); });
      const del = el('button', { type: 'button', class: 'link-btn pd-del', title: tx('pd.cl.del'), 'aria-label': tx('pd.cl.del') + ': ' + (z.label || z.key), text: '✕', onclick: () => { list().splice(list().indexOf(z), 1); draw(); refresh(); } });
      body.appendChild(el('div', { class: 'pd-row pd-crow' }, [sw, nm, code, del]));
    });
    if (focusLast) { const f = body.querySelectorAll('.pd-crow input[type=text]:not(.mono-ta)'); if (f.length) f[f.length - 1].focus(); }
  };
  const add = el('div', { class: 'ad-actions pd-rowtools' }, el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pd.cl.add'), onclick: () => { const z = { key: uniqKey(list(), 'color'), label: '', hex: '#9a9a98' }; auto.add(z); list().push(z); draw(true); refresh(); } }));
  box.append(el('span', { class: 'lbl' }, [tx('pd.cl.title') + ' ', count]), el('small', { class: 'help', text: tx('pd.cl.help') }), body, add);
  draw(); return box;
}

/* prints, merchandise & digital editions */

/* product photo: a real photo of the Gelato product plus the frame where the artwork goes (the site draws the work into that frame) */
const PH_ID = /^[\w-]{10,}$/, PH_SRC = /^assets\/img\/products\/[\w-]+\.(?:webp|jpe?g|png)$/, r2 = v => Math.round(v * 100) / 100;
const phUrl = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
const areaAspect = p => { if (p.areaW > 0 && p.areaH > 0) return p.areaW / p.areaH; const z = (p.sizes || []).find(s => s.w > 0 && s.h > 0); return z ? z.w / z.h : 1; };
const blobB64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(blob); });
async function prepPhoto(file) {
  const bmp = await createImageBitmap(file);
  const enc = async side => {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, w, h);
    let alpha = false; const d = g.getImageData(0, 0, w, h).data; for (let i = 3; i < d.length; i += 28) if (d[i] < 250) { alpha = true; break; }
    const mime = alpha ? 'image/png' : 'image/jpeg', blob = await new Promise(res => c.toBlob(res, mime, 0.9));
    if (!blob) throw new Error('encode');
    return { blob, mime, pa: w / h, alpha };
  };
  let r = await enc(1400); if (r.blob.size > 3500000) r = await enc(900);
  return { ...r, url: URL.createObjectURL(r.blob), name: (file.name || 'product').replace(/\.\w+$/, '').replace(/[^\w-]+/g, '_').slice(0, 40) + (r.alpha ? '.png' : '.jpg') };
}
function photoBlock(prod) {
  const box = el('div', { class: 'field pd-ph' }), body = el('div'), msg = el('p', { class: 'pd-state', role: 'status' });
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true });
  box.append(el('span', { class: 'lbl', text: tx('pd.ph.title') }), body, file);
  const bi = (window.PRODUCT_PHOTOS || []).find(e => e && e.match && String(prod.skuTemplate || '').includes(e.match)), nb = bi ? bi.photos.length : (prod.photos || []).length;   // site-defaults.js
  if (nb) box.insertBefore(el('p', { class: 'help', text: tx('pd.ph.builtin', { n: nb }) }), body);
  let localUrl = '';
  const draw = () => {
    body.innerHTML = '';
    const ph = prod.photo, ok = !!(ph && PH_ID.test(ph.drive || ''));
    body.appendChild(el('small', { class: 'help', text: tx('pd.ph.help') }));
    const bar = el('div', { class: 'ad-actions' }, el('button', { type: 'button', class: 'btn btn-ghost', text: tx(ok ? 'pd.ph.change' : 'pd.ph.choose'), onclick: () => file.click() }));
    if (ok) bar.appendChild(el('button', { type: 'button', class: 'link-btn', text: tx('pd.ph.remove'), onclick: () => { delete prod.photo; localUrl = ''; draw(); renderStatus(); } }));
    body.append(bar, msg);
    if (!ok) return;
    const pa = ph.pa > 0 ? ph.pa : 1;
    const stage = el('div', { class: 'pd-ph-stage' }, el('img', { src: localUrl || phUrl(ph.drive, 800), alt: '', draggable: 'false' }));
    stage.style.aspectRatio = String(pa);
    const frame = el('div', { class: 'pd-ph-frame', tabindex: '0', role: 'group', 'aria-label': tx('pd.ph.frame') }); stage.appendChild(frame);
    const place = () => {
      const ar = areaAspect(prod); ph.w = Math.max(5, Math.min(100, +ph.w || 40));
      let h = ph.w * pa / ar; if (h > 100) { h = 100; ph.w = h * ar / pa; }
      ph.x = Math.max(0, Math.min(100 - ph.w, +ph.x || 0)); ph.y = Math.max(0, Math.min(100 - h, +ph.y || 0));
      frame.style.cssText = `left:${ph.x}%;top:${ph.y}%;width:${ph.w}%;height:${h}%`;
    };
    let drag = null;
    frame.addEventListener('pointerdown', e => { frame.setPointerCapture(e.pointerId); const r = stage.getBoundingClientRect(); drag = { px: e.clientX, py: e.clientY, x: ph.x, y: ph.y, rw: r.width || 1, rh: r.height || 1 }; e.preventDefault(); });
    frame.addEventListener('pointermove', e => { if (!drag) return; ph.x = drag.x + (e.clientX - drag.px) / drag.rw * 100; ph.y = drag.y + (e.clientY - drag.py) / drag.rh * 100; place(); });
    const end = () => { if (drag) { drag = null; renderStatus(); } };
    frame.addEventListener('pointerup', end); frame.addEventListener('pointercancel', end);
    const sl = el('input', { type: 'range', min: '5', max: '100', step: '0.5' }); sl.value = String(ph.w);
    sl.addEventListener('input', () => { ph.w = Number(sl.value); place(); renderStatus(); });
    frame.addEventListener('keydown', e => {
      const st = e.shiftKey ? 5 : 1, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
      if (mv) { ph.x += mv[0]; ph.y += mv[1]; } else if (e.key === '+' || e.key === '=') ph.w += 1; else if (e.key === '-') ph.w -= 1; else return;
      e.preventDefault(); place(); sl.value = String(ph.w); renderStatus();
    });
    const bl = el('input', { type: 'checkbox' }); bl.checked = ph.blend !== 'normal'; bl.addEventListener('change', () => { ph.blend = bl.checked ? 'multiply' : 'normal'; renderStatus(); });
    body.append(el('small', { class: 'help', text: tx('pd.ph.drag') }), stage, field(tx('pd.ph.size'), sl), el('label', { class: 'check' }, [bl, el('span', { text: tx('pd.ph.blend') })]));
    if ((prod.colors || []).length > 1) {
      const cs = el('select'); cs.appendChild(el('option', { value: '', text: tx('pd.ph.color.any') })); prod.colors.forEach(c => cs.appendChild(el('option', { value: c.key, text: c.label || c.key })));
      cs.value = (prod.colors || []).some(c => c.key === ph.color) ? ph.color : ''; cs.addEventListener('change', () => { if (cs.value) ph.color = cs.value; else delete ph.color; renderStatus(); });
      body.appendChild(field(tx('pd.ph.color'), cs, tx('pd.ph.color.help')));
    }
    place();
  };
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0]; file.value = ''; if (!f) return;
    msg.className = 'pd-state'; msg.textContent = tx('pd.ph.busy');
    try {
      const p = await prepPhoto(f);
      const j = await api('admin_upload', { name: 'product-' + prod.id + '-' + p.name, mime: p.mime, b64: await blobB64(p.blob) });
      if (!j || !j.ok) throw new Error(errText(j));
      const keep = prod.photo && PH_ID.test(prod.photo.drive || '') ? prod.photo : null;
      prod.photo = { drive: j.id, pa: r2(p.pa), x: keep ? keep.x : 30, y: keep ? keep.y : 22, w: keep ? keep.w : 40, blend: keep && keep.blend === 'normal' ? 'normal' : 'multiply' };
      localUrl = p.url; msg.textContent = ''; draw(); renderStatus();
    } catch (e) { msg.className = 'pd-state bad'; msg.textContent = tx('pd.ph.fail', { e: e.message }); }
  });
  draw(); return box;
}

function panelPod(p) {
  const s = S.settings, pd = S.pod;
  /* 1 · switch + backend */
  const rcBtn = el('button', { type: 'button', class: 'btn btn-primary', text: tx('rc.btn'), onclick: () => {
    if ((pd.products || []).length && !confirm(tx('rc.q'))) return;
    const n = applyRecommended(confirm(tx('rc.works')));
    renderStatus(); renderPanel(); toast(tx('rc.done', { w: n ? tx('rc.done.w', { n }) : '' }), 7000);
  } });
  p.appendChild(el('div', { class: 'ad-card ad-rc' }, [el('h3', { text: tx('rc.title') }), el('p', { class: 'help', text: tx('rc.help') }), el('div', { class: 'ad-actions' }, rcBtn)]));
  const top = el('div', { class: 'ad-card' }, [el('h3', { text: tx('pd.title') }), el('p', { class: 'help', text: tx('pd.help') })]);
  const en = el('input', { type: 'checkbox' }); en.checked = !!pd.enabled; en.addEventListener('change', () => { pd.enabled = en.checked; renderStatus(); });
  top.appendChild(el('label', { class: 'ad-toggle' }, [en, el('span', {}, [el('b', { text: tx('pd.enabled') }), el('small', { class: 'help', text: tx('pd.enabled.d') })])]));
  const url = bind(s, 'backendUrl', el('input', { type: 'url', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://script.google.com/macros/s/…/exec' }));
  top.appendChild(field(tx('pd.backend'), url, tx('pd.backend.help')));
  const log = el('div', { class: 'ad-log', role: 'status', 'aria-live': 'polite' });
  const line = (m, cls = '') => log.appendChild(el('div', { class: cls, text: m }));
  const test = el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pd.test'), onclick: async () => {
    log.innerHTML = ''; const u = (s.backendUrl || '').trim();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/.+/.test(u)) return line(tx('pd.t.url'), 'bad');
    test.disabled = true; line('…');
    try {
      const r = await fetch(u + (u.includes('?') ? '&' : '?') + 'action=health', { cache: 'no-store' });
      const j = await r.json(); log.innerHTML = '';
      if (!j || !j.ok) throw new Error('unexpected answer');
      const yn = b => (b ? tx('yes') : tx('no'));
      line(tx('pd.t.ok', { v: j.version || '?' }), 'ok');
      line(tx('pd.t.cfg', { o: yn(j.owner), s: yn(j.site) }), j.owner && j.site ? 'ok' : 'bad');
      line(tx('pd.t.paypal', { mode: j.paypal && j.paypal.mode, sec: yn(j.paypal && j.paypal.secret) }), j.paypal && j.paypal.secret ? 'ok' : 'bad');
      const mine = (s.paypalClientId || '').slice(0, 8), theirs = (j.paypal && j.paypal.clientId) || '';
      if (mine && theirs) line(mine === theirs ? tx('pd.t.match') : tx('pd.t.mismatch', { a: mine, b: theirs }), mine === theirs ? 'ok' : 'bad');
      line(tx('pd.t.printers', { p: yn(j.prodigi && j.prodigi.key), g: yn(j.gelato && j.gelato.key) }), (j.prodigi && j.prodigi.key) || (j.gelato && j.gelato.key) ? 'ok' : 'bad');
      line(j.live ? tx('pd.t.live') : tx('pd.t.dry'), j.live ? 'ok' : '');
      if (j.mailQuota != null) line(tx('pd.t.mail', { n: j.mailQuota }));
    } catch (e) { log.innerHTML = ''; line(tx('pd.t.fail', { e: e.message }), 'bad'); } finally { test.disabled = false; }
  } });
  top.appendChild(el('div', { class: 'ad-actions' }, test)); top.appendChild(log);
  top.appendChild(field(tx('pd.delivery'), bind(s, 'podDelivery', el('input', { type: 'text', placeholder: tx('pd.delivery.ph') })), tx('pd.delivery.help')));
  p.appendChild(top);

  /* 2 · products */
  const prodCard = el('div', { class: 'ad-card' }, el('h3', { text: tx('pd.prod.title') }));
  if (!pd.products.length) prodCard.append(el('p', { class: 'help', text: tx('pd.prod.none') }), el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pd.prod.starter'), onclick: () => { pd.products = starterPod().products; renderStatus(); renderPanel(); } }));
  pd.products.forEach(prod => {
    const box = el('fieldset', { class: 'pd-prod' });
    const status = el('span', { class: 'pd-state' }), refresh = () => { const m = podMissing(prod); status.className = 'pd-state ' + (m.length ? 'bad' : 'ok'); status.textContent = m.length ? tx('pd.prod.miss', { x: m.join(', ') }) : tx('pd.prod.ok'); renderStatus(); };
    const on = el('input', { type: 'checkbox' }); on.checked = !!prod.enabled; on.addEventListener('change', () => { prod.enabled = on.checked; refresh(); });
    box.appendChild(el('legend', {}, [el('label', { class: 'ad-toggle' }, [on, el('span', {}, [el('b', { text: (prod.label && prod.label[L]) || prod.label?.en || prod.id }), el('small', { class: 'help' }, status)])])]));
    const g = el('div', { class: 'ad-grid' });
    const mk = (obj, key, input, opts) => { bind(obj, key, input, opts); input.addEventListener('input', refresh); return input; };
    prod.label = prod.label || {};
    ['en', 'es', 'de'].forEach(lg => g.appendChild(field(tx('pd.prod.label', { lang: lg.toUpperCase() }), mk(prod.label, lg, el('input', { type: 'text' })))));
    const pv = el('select'); [['prodigi', 'Prodigi'], ['gelato', 'Gelato'], ['', tx('pd.prod.none.p')]].forEach(([v, l]) => pv.appendChild(el('option', { value: v, text: l }))); pv.value = prod.provider || ''; pv.addEventListener('change', () => { prod.provider = pv.value; });
    g.appendChild(field(tx('pd.prod.provider'), pv));
    g.appendChild(field(tx('pd.prod.sku'), mk(prod, 'skuTemplate', el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: prod.kind === 'digital' ? 'digital' : 'GLOBAL-FAP-{size}' })), tx('pd.prod.sku.help')));
    g.appendChild(field(tx('pd.prod.price'), mk(prod, 'price', el('input', { type: 'number', min: '0', step: '0.01' }), { num: true }), tx('pd.prod.price.help')));
    if (prod.kind !== 'digital') {
      g.appendChild(field(tx('pd.prod.ship'), mk(prod, 'shipEU', el('input', { type: 'number', min: '0', step: '0.01' }), { num: true })));
      g.appendChild(field(tx('pd.prod.shipx'), mk(prod, 'shipExtra', el('input', { type: 'number', min: '0', step: '0.01' }), { num: true })));
    } else g.appendChild(field(tx('pd.prod.edition'), mk(prod, 'edition', el('input', { type: 'number', min: '0', step: '1' }), { num: true }), tx('pd.prod.edition.help')));
    if (prod.kind !== 'digital') {
      const cut = el('input', { type: 'checkbox' }); cut.checked = !!prod.cutout; cut.addEventListener('change', () => { prod.cutout = cut.checked; refresh(); });
      g.appendChild(el('div', { class: 'field' }, [el('label', { class: 'check' }, [cut, el('span', { text: tx('pd.prod.cutout') })]), el('small', { class: 'help', text: tx('pd.prod.cutout.help') })]));
      g.appendChild(field(tx('pd.prod.area.w'), mk(prod, 'areaW', el('input', { type: 'number', min: '0', step: '0.1' }), { num: true }), tx('pd.prod.area.help')));
      g.appendChild(field(tx('pd.prod.area.h'), mk(prod, 'areaH', el('input', { type: 'number', min: '0', step: '0.1' }), { num: true })));
    }
    box.appendChild(g);
    if (prod.kind !== 'digital') box.appendChild(photoBlock(prod));
    if (prod.kind !== 'digital') {
      box.appendChild(sizesEditor(prod, refresh));
      if (prod.kind === 'tee' || prod.kind === 'hoodie' || (prod.colors && prod.colors.length)) box.appendChild(colorsEditor(prod, refresh));
    }
    box.appendChild(el('div', { class: 'ad-actions' }, el('button', { type: 'button', class: 'link-btn', text: tx('pd.prod.remove'), onclick: () => { if (confirm(tx('pd.prod.remove.q', { n: (prod.label && (prod.label[L] || prod.label.en)) || prod.id }))) { pd.products.splice(pd.products.indexOf(prod), 1); renderStatus(); renderPanel(); } } })));
    refresh(); prodCard.appendChild(box);
  });
  const have = new Set(pd.products.map(x => x.id)), missing = starterPod().products.filter(x => !have.has(x.id));
  if (pd.products.length && missing.length) prodCard.append(el('div', { class: 'ad-actions' }, [el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pd.prod.addmissing', { n: missing.map(x => x.label.en).join(', ') }), onclick: () => { pd.products.push(...missing); renderStatus(); renderPanel(); } })]));

  /* add products: paste one or many Gelato product codes, or choose the price list file from Gelato */
  const uidIn = el('textarea', { rows: '3', autocomplete: 'off', spellcheck: 'false', class: 'mono-ta', placeholder: tx('pd.uid.ph'), 'aria-label': tx('pd.uid.title') }), uidMsg = el('p', { class: 'pd-state', role: 'status' });
  const uidFile = el('input', { type: 'file', accept: '.csv,.tsv,.txt,.xlsx,.json,text/csv,text/plain', hidden: true });
  const uidRun = (text, fileName) => {
    const pl = importPriceList(text, pd.products, fileName);
    if (pl) {
      const nm = pl.product && ((pl.product.label && (pl.product.label[L] || pl.product.label.en)) || pl.product.id);
      uidMsg.className = 'pd-state ' + (pl.reason ? 'bad' : 'ok');
      uidMsg.textContent = pl.reason === 'product' ? 'This looks like a Gelato price list, but I cannot tell which of your products it belongs to. Use the file with the name Gelato gave it (it contains the product name), and make sure the product is in your list (T-shirt Gildan 5000, hoodie Tee Jays 5162, tote bag).'
        : pl.reason === 'nocolors' ? 'This price list has no colours with a colour square, so there is nothing to add.'
        : 'Price list read for “' + nm + '”: ' + pl.colors + ' new colours added (' + pl.dup + ' were already there). The colour squares come from the file; the Gelato colour codes are guessed from the names, so check them with a Gelato test order.';
      uidIn.value = ''; renderStatus(); const keep = uidMsg.textContent, cls = uidMsg.className; renderPanel(); const m2 = $('.pd-uid .pd-state'); if (m2) { m2.className = cls; m2.textContent = keep; } return;
    }
    const n = importUids(text, pd.products);
    if (!n.codes) { uidMsg.className = 'pd-state bad'; uidMsg.textContent = tx('pd.uid.none'); return; }
    if (n.codes === 1) {
      if (n.error) { uidMsg.className = 'pd-state bad'; uidMsg.textContent = tx('pd.uid.' + n.error); return; }
      const r = n.last, t = n.lastProduct, nm = (t.label && (t.label[L] || t.label.en)) || t.id;
      toast(r.merge ? tx(r.kind === 'size' ? 'pd.uid.size' : 'pd.uid.color', { s: r.name, n: nm }) : tx('pd.uid.added', { n: nm }));
    } else {
      const ok = n.products + n.sizes + n.colors > 0;
      uidMsg.className = 'pd-state ' + (ok ? 'ok' : 'bad');
      uidMsg.textContent = tx('pd.uid.done', { n: n.codes, p: n.products, s: n.sizes, c: n.colors }) + (n.dup ? ' ' + tx('pd.uid.dupn', { d: n.dup }) : '') + (n.double ? ' ' + tx('pd.uid.skipped', { x: n.double }) : '') + (n.bad ? ' ' + tx('pd.uid.badn', { x: n.bad }) : '');
      if (ok) toast(uidMsg.textContent, 6500);
    }
    uidIn.value = ''; renderStatus(); const keep = uidMsg.textContent, cls = uidMsg.className; renderPanel(); const m2 = $('.pd-uid .pd-state'); if (m2 && n.codes > 1) { m2.className = cls; m2.textContent = keep; }
  };
  uidFile.addEventListener('change', async () => {
    const f = uidFile.files && uidFile.files[0]; uidFile.value = ''; if (!f) return;
    uidMsg.className = 'pd-state'; uidMsg.textContent = tx('pd.uid.reading');
    try { uidRun(await readCodeFile(f), f.name); } catch (e) { uidMsg.className = 'pd-state bad'; uidMsg.textContent = tx('pd.uid.fail'); }
  });
  prodCard.append(el('div', { class: 'pd-uid' }, [el('h3', { text: tx('pd.uid.title') }), el('p', { class: 'help', text: tx('pd.uid.help') }), uidIn, el('div', { class: 'ad-actions' }, [el('button', { type: 'button', class: 'btn btn-primary', text: tx('pd.uid.add'), onclick: () => uidRun(uidIn.value) }), el('button', { type: 'button', class: 'btn btn-ghost', text: tx('pd.uid.file'), onclick: () => uidFile.click() })]), uidFile, uidMsg]));
  p.appendChild(prodCard);

  /* 3 · files per work */
  const fc = el('div', { class: 'ad-card' }, [el('h3', { text: tx('pd.files.title') }), el('p', { class: 'help', text: tx('pd.files.help') })]);
  const offered = allWorks().filter(w => !w._hidden && (S.items[w.id] || {}).prints);
  if (!offered.length) fc.appendChild(el('p', { class: 'ad-warn', text: tx('pd.files.none') }));
  else {
    const t = el('table', { class: 'wt pf' }); t.appendChild(el('thead', {}, el('tr', {}, ['', tx('w.th.work'), tx('pd.files.print'), tx('pd.files.apparel'), tx('pd.files.edition'), tx('pd.files.orig')].map(h => el('th', { text: h })))));
    const tb = el('tbody'); t.appendChild(tb);
    offered.forEach(w => {
      const it = item(w.id), pf = el('input', { type: 'text', placeholder: tx('pd.files.ph'), spellcheck: 'false' }), af = el('input', { type: 'text', placeholder: '', spellcheck: 'false' }), ed = el('input', { type: 'number', min: '0', step: '1', placeholder: '—' });
      pf.value = it.printFile || ''; af.value = it.apparelFile || ''; ed.value = it.edition > 0 ? it.edition : '';
      const upd = () => { it.printFile = pf.value; it.apparelFile = af.value; it.edition = ed.value === '' ? undefined : Number(ed.value); renderStatus(); };
      [pf, af, ed].forEach(n => n.addEventListener('input', upd));
      tb.appendChild(el('tr', {}, [el('td', {}, el('img', { src: imgSrc(w, 't'), alt: '', loading: 'lazy' })), el('td', {}, el('div', { class: 'ti', text: w.title })), el('td', {}, pf), el('td', {}, af), el('td', {}, ed), window.ADMIN.origCell ? window.ADMIN.origCell(w) : el('td')]));
    });
    fc.appendChild(t);
  }
  p.appendChild(fc);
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
  const HOSTS = [['', tx('se.host.unset')], ['cloudflare', 'Cloudflare'], ['netlify', 'Netlify'], ['github', 'GitHub Pages'], ['vercel', 'Vercel'], ['__other', tx('se.host.other')]];
  const host = el('select'); HOSTS.forEach(([v, l]) => host.appendChild(el('option', { value: v, text: l })));
  const known = HOSTS.some(h => h[0] === S.settings.hosting && h[0] !== '__other');
  const hostOther = el('input', { type: 'text', placeholder: 'Name (Company, Country)', value: known ? '' : (S.settings.hosting || '') });
  host.value = known ? S.settings.hosting : (S.settings.hosting ? '__other' : ''); hostOther.hidden = host.value !== '__other';
  host.addEventListener('change', () => { hostOther.hidden = host.value !== '__other'; S.settings.hosting = host.value === '__other' ? hostOther.value : host.value; renderStatus(); });
  hostOther.addEventListener('input', () => { S.settings.hosting = hostOther.value; renderStatus(); });
  g.appendChild(el('div', { class: 'field' }, [el('span', { class: 'lbl', text: tx('se.host') }), host, hostOther, el('small', { class: 'help', text: tx('se.host.help') })]));
  card.appendChild(g); p.appendChild(card);
}

/* features */
function panelFeatures(p) {
  const card = el('div', { class: 'ad-card' }, el('h3', { text: tx('ft.title') }));
  const toggle = (key, title, desc) => { const cb = el('input', { type: 'checkbox' }); cb.checked = !!S.features[key]; cb.addEventListener('change', () => { S.features[key] = cb.checked; renderStatus(); }); return el('label', { class: 'ad-toggle' }, [cb, el('span', {}, [el('b', { text: title }), el('small', { class: 'help', text: desc })])]); };
  card.append(toggle('shop', tx('ft.shop'), tx('ft.shop.d')), toggle('circle', tx('ft.circle'), tx('ft.circle.d')), el('p', { class: 'ad-warn', text: tx('ft.invest') }));
  p.appendChild(card);
}

/* ───────────── backend: sign-in, saving ───────────── */
const KEY_STORE = 'afm-admin-key', URL_STORE = 'afm-admin-backend';
let KEY = '', BACKEND = '', HEALTH = null, busy = false;
const okUrl = u => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.test((u || '').trim());
async function api(action, body = {}) {
  const r = await fetch(BACKEND, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, key: KEY, ...body }) });
  return r.json();
}
const errText = j => tx('err.' + (j && j.error), { d: j && j.detail }) !== 'err.' + (j && j.error) ? tx('err.' + j.error, { d: j.detail }) : tx('err.other', { e: (j && j.error) || '?' });
function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms || 4200); }

async function publish() {
  if (busy) return;
  const btn = $('#top-publish'); busy = true; btn.disabled = true;
  try {
    if (!S.settings.backendUrl) S.settings.backendUrl = BACKEND;
    let j = await api('admin_save', { data: clean(S), baseRev: REV });
    if (j && j.error === 'conflict') {
      if (!confirm(tx('pu.conflict', { n: j.detail }))) { toast(tx('pu.cancelled')); return; }
      j = await api('admin_save', { data: clean(S), baseRev: parseInt(j.detail, 10) || 0 });
    }
    if (!j || !j.ok) { toast(tx('pu.fail') + ': ' + errText(j)); return; }
    REV = j.rev; baseline = snapshot(); persistDraft(); renderStatus(); toast(tx('pu.ok', { n: REV }));
    if (window.ADMIN.afterSave) window.ADMIN.afterSave();
  } catch (e) { toast(tx('pu.fail') + ': ' + (e.message || e)); } finally { busy = false; btn.disabled = false; }
}
function signOut() { ss.del(KEY_STORE); ls.del(KEY_STORE); KEY = ''; location.reload(); }

function showLogin(baked, msg) {
  let box = $('#login'); if (box) box.remove();
  const key = el('input', { type: 'password', autocomplete: 'current-password', spellcheck: 'false', 'aria-label': tx('lg.key') });
  const url = el('input', { type: 'url', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://script.google.com/macros/s/…/exec', value: BACKEND });
  const rem = el('input', { type: 'checkbox' }); rem.checked = !!ls.get(KEY_STORE);
  const err = el('p', { class: 'lg-err', role: 'alert', text: msg || '' });
  const go = el('button', { type: 'submit', class: 'btn btn-primary', text: tx('lg.go') });
  const form = el('form', { class: 'lg-card', onsubmit: async e => {
    e.preventDefault(); err.textContent = '';
    BACKEND = url.value.trim(); KEY = key.value;
    if (!okUrl(BACKEND)) { err.textContent = tx('lg.badurl'); return; }
    go.disabled = true; go.textContent = tx('lg.checking');
    try {
      const j = await api('admin_login');
      if (!j || !j.ok) { err.textContent = errText(j); return; }
      ls.set(URL_STORE, BACKEND); (rem.checked ? ls : ss).set(KEY_STORE, KEY); (rem.checked ? ss : ls).del(KEY_STORE);
      enter(j, baked);
    } catch (x) { err.textContent = tx('lg.network'); } finally { go.disabled = false; go.textContent = tx('lg.go'); }
  } }, [
    el('span', { class: 'mono', text: 'Admin' }), el('h1', { text: 'Andrés Felipe Marín' }), el('p', { class: 'help', text: tx('lg.help') }),
    field(tx('lg.key'), key), okUrl(BACKEND) ? null : field(tx('lg.url'), url, tx('lg.url.help')),
    el('label', { class: 'check' }, [rem, el('span', { text: tx('lg.remember') })]), err, go,
    el('p', { class: 'help', text: tx('lg.lost') })
  ]);
  if (okUrl(BACKEND)) form.appendChild(el('button', { type: 'button', class: 'link-btn', text: tx('lg.changeurl'), onclick: () => { BACKEND = ''; showLogin(baked); } }));
  document.body.appendChild(el('div', { id: 'login', class: 'lg' }, form)); key.focus();
}
/* the giver chose DTF printing (direct-to-film) for the T-shirt and the hoodie: Gelato's codes say so with "_gpr_4-0-dtf_" instead of "_gpr_4-0_" */
function toDtf() {
  let n = 0;
  (S.pod.products || []).forEach(p => { const k = String(p.skuTemplate || ''); if (/_gpr_4-0_(gildan_5000|tee-jays_5162)$/.test(k)) { p.skuTemplate = k.replace('_gpr_4-0_', '_gpr_4-0-dtf_'); n++; } });
  return n;
}
/* the giver wants fine art prints in landscape too: next to an upright Gelato poster ("_ver") add the same poster lying down ("_hor"),
   same prices, shipping and switches, the sizes turned (w ↔ h); the upright one is then called "portrait" */
function addLandscape() {
  const list = S.pod.products || [], ver = list.find(p => p.kind === 'print' && /^flat_\{size\}_.+_ver$/.test(String(p.skuTemplate || '')));
  if (!ver) return 0;
  const tpl = ver.skuTemplate.replace(/_ver$/, '_hor');
  if (list.some(p => p.skuTemplate === tpl)) return 0;
  const turn = z => { const o = { ...z }; if (z.w > 0 && z.h > 0) { o.w = z.h; o.h = z.w; o.label = String(z.label || z.key).replace(/(\d+(?:[.,]\d+)?)\s*×\s*(\d+(?:[.,]\d+)?)/, '$2 × $1'); } return o; };
  const hor = JSON.parse(JSON.stringify(ver)); hor.skuTemplate = tpl; hor.sizes = (ver.sizes || []).map(turn); hor.label = { ...PRINT_LABEL.hor }; delete hor.photo; delete hor.photos;
  let id = ver.id + '-h', n = 1; while (list.some(p => p.id === id)) id = ver.id + '-h' + (++n); hor.id = id;
  if (!ver.label || ver.label.en === 'Fine art print') ver.label = { ...PRINT_LABEL.ver };
  list.splice(list.indexOf(ver) + 1, 0, hor); S.pod.products = list;
  return 1;
}
/* once: the bottle's print area is upright (87 × 110 mm, Gelato), so a customer may choose a detail that fills it; settings.upgrades remembers it was done */
function bottleCut() {
  const done = Array.isArray(S.settings.upgrades) ? S.settings.upgrades : [];
  if (done.includes('bottle-cut')) return 0;
  S.settings.upgrades = [...done, 'bottle-cut'];
  const b = (S.pod.products || []).find(p => /^bottle_product_bsz_17-oz/.test(String(p.skuTemplate || '')));
  if (!b) return 0;
  b.cutout = true; if (!(b.areaW > 0 && b.areaH > 0)) { b.areaW = 8.7; b.areaH = 11; }
  return 1;
}
/* once: the giver's two-sided pack of 10 postcards joins the shop (after the prints), unless a card pack is already there.
   Only a backend of version 1.3.0 or newer sends the back to Gelato: with an older one the pack is added switched off ("waitBackend"),
   and it is switched on by itself at the first login after the backend was updated. Returns 'on', 'wait' or ''. */
const verAtLeast = (v, min) => { const a = String(v || '0').split('.').map(Number), b = min.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; } return true; };
function addCards(version) {
  const ready = verAtLeast(version, '1.3.0'), list = S.pod.products || [];
  const waiting = list.find(p => p.waitBackend);
  if (waiting) { if (!ready) return 'wait'; delete waiting.waitBackend; waiting.enabled = true; return 'on'; }
  const done = Array.isArray(S.settings.upgrades) ? S.settings.upgrades : [];
  if (done.includes('cards')) return '';
  S.settings.upgrades = [...done, 'cards'];
  if (list.some(p => /^pack_of_cards_/.test(String(p.skuTemplate || '')))) return '';
  let id = 'cards', n = 1; while (list.some(p => p.id === id)) id = 'cards-' + (++n);
  const prints = list.filter(p => p.kind === 'print'), at = prints.length ? list.indexOf(prints[prints.length - 1]) + 1 : 0;
  list.splice(at, 0, ready ? { ...CARDS(), id } : { ...CARDS(), id, enabled: false, waitBackend: true }); S.pod.products = list;
  return ready ? 'on' : 'wait';
}
function enter(j, baked) {
  const first = !j.data;                                   // nothing saved in the backend yet: start from the file that ships with the site
  const draft = ls.get('afm-admin-draft'), draftRev = ls.get('afm-admin-draft-rev');   // read BEFORE rendering: rendering writes a fresh draft
  merge(j.data || baked || {}); REV = j.rev || 0; HEALTH = j.health || null;
  if (!S.settings.backendUrl) S.settings.backendUrl = BACKEND;
  baseline = first ? '' : snapshot();
  const moved = toDtf(), landscape = addLandscape(), bottle = bottleCut(), cards = addCards(j.version);      // after the baseline, so the change shows as unsaved until Save & publish
  const lg = $('#login'); if (lg) lg.remove();
  $('.ad-main').hidden = false; $('.ad-bar').hidden = false;
  renderAll();
  if (moved || landscape || bottle || cards) toast([moved ? tx('pu.dtf', { n: moved }) : '', landscape ? tx('pu.landscape') : '', bottle ? tx('pu.bottle') : '', cards ? tx(cards === 'on' ? 'pu.cards' : 'pu.cards.wait') : ''].filter(Boolean).join(' '));
  if (draft && draft !== baseline && draft !== snapshot() && draftRev === String(REV)) {   // made on the version that is live now: nothing to clash with, so bring it back
    try { merge(JSON.parse(draft)); renderAll(); toast(tx('pu.autorestored')); return; } catch (e) { /* fall through to the question below */ }
  }
  if (draft && draft !== baseline && draft !== snapshot()) {
    const box = el('div', { class: 'ad-warn' }, [el('span', { text: tx('pu.draft') + ' ' }),
      el('button', { type: 'button', class: 'link-btn', text: tx('pu.restore'), onclick: () => { try { merge(JSON.parse(draft)); } catch (e) { /* ignore */ } box.remove(); renderAll(); } }), ' · ',
      el('button', { type: 'button', class: 'link-btn', text: tx('pu.discard'), onclick: () => { ls.del('afm-admin-draft'); box.remove(); renderStatus(); } })]);
    $('.ad-main').insertBefore(box, $('#status-card'));
  }
}
addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

/* ───────────── what the content editors (admin-content.js) can use ───────────── */
function renderAll() { document.documentElement.lang = L; renderTabs(); renderStatus(); renderPanel(); }
window.ADMIN = {
  panels: {}, panelWorks, el, $, ls, ss, field, bind, tx, toast, api, publish, renderStatus, renderPanel, renderAll, allWorks, imgSrc, clean, snapshot, merge, dirty,
  get S() { return S; }, get L() { return L; }, get REV() { return REV; }, set REV(v) { REV = v; }, get HEALTH() { return HEALTH; }, get BACKEND() { return BACKEND; },
  markSaved() { baseline = snapshot(); persistDraft(); renderStatus(); },
  setKey(k) { KEY = k; if (ls.get(KEY_STORE)) ls.set(KEY_STORE, k); if (ss.get(KEY_STORE)) ss.set(KEY_STORE, k); },   // after a password change
  addStrings(o) { Object.keys(o).forEach(l => Object.assign(ADM[l] || (ADM[l] = {}), o[l])); }
};

/* ───────────── start ───────────── */
$('.ad-main').hidden = true; $('.ad-bar').hidden = true;
window.ADMIN.start = async () => {
  let baked = null;
  try { const r = await fetch('../assets/data/shop.json?v=' + Date.now(), { cache: 'no-store' }); if (r.ok) baked = await r.json(); } catch (e) { /* file:// or offline */ }
  BACKEND = ls.get(URL_STORE) || (baked && baked.settings && baked.settings.backendUrl) || '';
  KEY = ss.get(KEY_STORE) || ls.get(KEY_STORE) || '';
  if (KEY && okUrl(BACKEND)) {
    try { const j = await api('admin_login'); if (j && j.ok) return enter(j, baked); showLogin(baked, errText(j)); } catch (e) { showLogin(baked, tx('lg.network')); }
  } else showLogin(baked);
};
})();

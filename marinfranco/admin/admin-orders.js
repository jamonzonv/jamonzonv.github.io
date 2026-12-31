/* Admin, part 3: the Orders tab (every paid order with its payment and production status, tracking, invoice), the Bookkeeping tab
   (a helper for the German "Anlage EÜR": shop income, PayPal fees and Gelato costs come in by themselves, other income and expenses
   are added by hand with their receipt) and the form to change the admin password. All data comes from the backend (backend/Code.gs:
   admin_orders, admin_invoice, admin_books, admin_book_add, admin_book_void, admin_password); none of it is part of the public site data.
   Loaded after admin-content.js. */
(() => {
'use strict';
const X = window.ADMIN, { el, tx } = X;

X.addStrings({
  en: {
    'tab.orders': 'Orders', 'tab.books': 'Bookkeeping', 'tab.backups': 'Backups & password',
    'or.title': 'Orders', 'or.help': 'Every paid order from the shop, newest first. Payment status comes from PayPal, production and tracking from Gelato. It is checked again when you open this tab (at most every 30 minutes per order) or when you press Refresh.',
    'or.refresh': 'Refresh now', 'or.loading': 'Loading orders…', 'or.checking': 'Asking PayPal and Gelato…', 'or.none': 'No orders yet.', 'or.sheet': 'Open the order spreadsheet',
    'or.f.all': 'All', 'or.f.attention': 'Needs attention', 'or.f.way': 'On the way', 'or.f.done': 'Done',
    'or.t.month': 'Orders this month', 'or.t.revenue': 'Revenue this month', 'or.t.way': 'On the way', 'or.t.attention': 'Need attention',
    'or.mode.sandbox': 'PayPal: TEST mode (sandbox), no real money', 'or.mode.live': 'PayPal: live, real payments', 'or.mode.draft': 'Gelato: orders arrive as DRAFTS (nothing is printed until you approve them in Gelato)', 'or.mode.gelato': 'Gelato: orders are printed and shipped automatically', 'or.mode.off': 'Orders are NOT sent to Gelato (POD_LIVE is off): you get an e-mail instead',
    'or.pay.COMPLETED': 'Paid', 'or.pay.REFUNDED': 'Refunded', 'or.pay.PARTIALLY_REFUNDED': 'Partly refunded', 'or.pay.PENDING': 'Payment pending', 'or.pay.DECLINED': 'Payment declined', 'or.pay.FAILED': 'Payment failed',
    'or.p.digital': 'Digital: sent by e-mail', 'or.p.dry': 'Test mode: not sent to Gelato', 'or.p.failed': 'Not placed: Gelato refused it (see the e-mail)', 'or.p.manual': 'Place it by hand (see the e-mail)', 'or.p.sent': 'Sent to Gelato',
    'or.p.draft': 'Draft in Gelato: approve it there', 'or.p.created': 'Received by Gelato', 'or.p.passed': 'In production', 'or.p.in_production': 'In production', 'or.p.printed': 'Printed', 'or.p.shipped': 'Shipped', 'or.p.delivered': 'Delivered',
    'or.p.canceled': 'Cancelled', 'or.p.cancelled': 'Cancelled', 'or.p.failed2': 'Failed at Gelato', 'or.p.on_hold': 'On hold at Gelato', 'or.p.pending_approval': 'Waiting for approval in Gelato', 'or.p.not_connected': 'Gelato: not connected',
    'or.cancel.refund': 'Cancelled but not refunded: refund the customer in PayPal?',
    'or.track': 'Track parcel {c}', 'or.inv': 'Invoice {n}', 'or.inv.make': 'Make invoice', 'or.inv.made': 'Invoice {n} made.', 'or.money': 'Gelato {c} · PayPal fee {f} · left for you {l}', 'or.money.part': 'PayPal fee {f}',
    'or.refunded': 'refunded {a}', 'or.paypal': 'PayPal', 'or.gelato': 'Gelato', 'or.checked': 'checked {t}', 'or.detail': 'detail chosen by the customer',
    'bo.title': 'Bookkeeping (helper for the Anlage EÜR)', 'bo.help': 'Shop income, PayPal fees and Gelato costs come in from the orders by themselves. Add everything else here: sales of originals or commissions paid outside the shop, and every business expense (paint, canvas, frames, postage, equipment …) with a photo or PDF of the receipt. The totals per category are what goes into the Anlage EÜR of the tax return (ELSTER).',
    'bo.warn': 'This is a helper, not tax advice. Check the totals with a tax advisor (Steuerberater) or the ELSTER help before you file. Keep all invoices and receipts for the legal retention period (8–10 years): they are in your Google Drive, folder WebMarin → bookkeeping and invoices.',
    'bo.year': 'Year', 'bo.loading': 'Loading…', 'bo.income': 'Income', 'bo.expense': 'Expenses', 'bo.profit': 'Profit (income minus expenses)', 'bo.cat': 'Category', 'bo.euer': 'Anlage EÜR (guide)', 'bo.sum': 'Amount',
    'bo.ku': 'Small business limit (§ 19 UStG): {a} of 25,000 € this year. Above 25,000 € the small business scheme ends from next year; above 100,000 € during the year it ends at once. Talk to a tax advisor before you get close.',
    'bo.gelato.auto': 'Gelato costs are taken from the orders ({a}). Download the matching Gelato invoices (Gelato → Billing) and keep them; if you add a Gelato invoice here as “Printing & production” with Gelato as the supplier, the automatic Gelato costs are no longer counted (no double counting).',
    'bo.gelato.manual': 'You added Gelato invoices yourself ({b}), so the Gelato costs from the orders ({a}) are not counted.',
    'or.test': 'Test payment, no real money', 'bo.tests': '{n} test order(s) paid in PayPal sandbox are not counted: no real money.',
    'bo.missing': '{n} order(s) have no PayPal fee or Gelato cost yet: open the Orders tab and press Refresh now.',
    'bo.add': 'Add income or an expense', 'bo.type': 'Type', 'bo.t.expense': 'Expense', 'bo.t.income': 'Income', 'bo.date': 'Date paid', 'bo.party': 'From / to whom', 'bo.party.ph': 'e.g. Boesner, Gelato, a collector', 'bo.desc': 'What for', 'bo.amount': 'Amount in EUR (what you actually paid or received)', 'bo.file': 'Receipt or invoice (PDF or photo)', 'bo.save': 'Add', 'bo.saving': 'Saving…', 'bo.saved': 'Added.',
    'bo.list': 'All entries of the year', 'bo.void': 'Cancel entry', 'bo.void.q': 'Cancel this entry? It stays in the records, marked as cancelled, and is no longer counted.', 'bo.voided': 'cancelled', 'bo.receipt': 'receipt', 'bo.invoice': 'invoice', 'bo.auto': 'from the shop', 'bo.csv': 'Download as CSV (for Excel or a tax advisor)', 'bo.e.amount': 'Please enter the amount.', 'bo.e.file': 'The file is too large (15 MB at most).',
    'cat.inc.shop': 'Shop sales (prints, merch, digital editions)', 'cat.inc.originals': 'Sale of originals', 'cat.inc.commission': 'Commissions', 'cat.inc.other': 'Other business income',
    'cat.exp.goods': 'Printing & production (Gelato, print shops)', 'cat.exp.material': 'Art materials (paint, canvas, paper, frames)', 'cat.exp.fees': 'Fees (PayPal, bank)', 'cat.exp.shipping': 'Postage & packaging', 'cat.exp.equipment': 'Equipment up to 800 € net', 'cat.exp.software': 'Website, software, phone & internet', 'cat.exp.travel': 'Business travel', 'cat.exp.ads': 'Advertising, exhibitions, fairs', 'cat.exp.studio': 'Studio rent', 'cat.exp.education': 'Books, courses, training', 'cat.exp.other': 'Other business expenses',
    'pw.title': 'Admin password', 'pw.help': 'Choose a new password for this admin page: at least 16 characters (a short sentence is easy to remember). Save it in your password manager first. It works at once on every device; other devices ask for it the next time.', 'pw.new': 'New password', 'pw.again': 'New password again', 'pw.go': 'Change password', 'pw.ok': 'Password changed. Use the new one from now on.', 'pw.short': 'At least 16 characters, please.', 'pw.diff': 'The two passwords are not the same.',
    'err.weak_key': 'The password needs at least 16 characters.', 'err.same_key': 'That is the current password.', 'err.not_found': 'Not found.', 'err.invalid': 'Something is missing or wrong in the form.', 'err.rate': 'Too many tries. Wait an hour.'
  },
  es: {
    'tab.orders': 'Pedidos', 'tab.books': 'Contabilidad', 'tab.backups': 'Copias y contraseña',
    'or.title': 'Pedidos', 'or.help': 'Todos los pedidos pagados de la tienda, los más nuevos primero. El estado del pago viene de PayPal; la producción y el seguimiento, de Gelato. Se vuelve a consultar al abrir esta pestaña (como mucho cada 30 minutos por pedido) o al pulsar Actualizar.',
    'or.refresh': 'Actualizar ahora', 'or.loading': 'Cargando pedidos…', 'or.checking': 'Consultando PayPal y Gelato…', 'or.none': 'Aún no hay pedidos.', 'or.sheet': 'Abrir la hoja de pedidos',
    'or.f.all': 'Todos', 'or.f.attention': 'Requieren atención', 'or.f.way': 'En camino', 'or.f.done': 'Terminados',
    'or.t.month': 'Pedidos este mes', 'or.t.revenue': 'Ingresos este mes', 'or.t.way': 'En camino', 'or.t.attention': 'Requieren atención',
    'or.mode.sandbox': 'PayPal: modo de PRUEBA (sandbox), sin dinero real', 'or.mode.live': 'PayPal: activo, pagos reales', 'or.mode.draft': 'Gelato: los pedidos llegan como BORRADORES (no se imprime nada hasta que los apruebes en Gelato)', 'or.mode.gelato': 'Gelato: los pedidos se imprimen y envían solos', 'or.mode.off': 'Los pedidos NO se envían a Gelato (POD_LIVE está apagado): recibes un correo en su lugar',
    'or.pay.COMPLETED': 'Pagado', 'or.pay.REFUNDED': 'Reembolsado', 'or.pay.PARTIALLY_REFUNDED': 'Reembolsado en parte', 'or.pay.PENDING': 'Pago pendiente', 'or.pay.DECLINED': 'Pago rechazado', 'or.pay.FAILED': 'Pago fallido',
    'or.p.digital': 'Digital: enviado por correo', 'or.p.dry': 'Modo de prueba: no enviado a Gelato', 'or.p.failed': 'No realizado: Gelato lo rechazó (ver el correo)', 'or.p.manual': 'Hazlo a mano (ver el correo)', 'or.p.sent': 'Enviado a Gelato',
    'or.p.draft': 'Borrador en Gelato: apruébalo allí', 'or.p.created': 'Recibido por Gelato', 'or.p.passed': 'En producción', 'or.p.in_production': 'En producción', 'or.p.printed': 'Impreso', 'or.p.shipped': 'Enviado', 'or.p.delivered': 'Entregado',
    'or.p.canceled': 'Cancelado', 'or.p.cancelled': 'Cancelado', 'or.p.failed2': 'Falló en Gelato', 'or.p.on_hold': 'En espera en Gelato', 'or.p.pending_approval': 'Esperando aprobación en Gelato', 'or.p.not_connected': 'Gelato: no conectado',
    'or.cancel.refund': 'Cancelado pero no reembolsado: ¿reembolsar al cliente en PayPal?',
    'or.track': 'Seguir paquete {c}', 'or.inv': 'Factura {n}', 'or.inv.make': 'Crear factura', 'or.inv.made': 'Factura {n} creada.', 'or.money': 'Gelato {c} · comisión PayPal {f} · te queda {l}', 'or.money.part': 'Comisión PayPal {f}',
    'or.refunded': 'reembolsado {a}', 'or.paypal': 'PayPal', 'or.gelato': 'Gelato', 'or.checked': 'consultado {t}', 'or.detail': 'detalle elegido por el cliente',
    'bo.title': 'Contabilidad (ayuda para el Anlage EÜR)', 'bo.help': 'Los ingresos de la tienda, las comisiones de PayPal y los costes de Gelato llegan solos desde los pedidos. Añade aquí todo lo demás: ventas de originales o encargos cobrados fuera de la tienda y cada gasto del negocio (pintura, lienzos, marcos, envíos, equipo…) con una foto o PDF del recibo. Los totales por categoría son lo que va en el Anlage EÜR de la declaración (ELSTER).',
    'bo.warn': 'Esto es una ayuda, no asesoría fiscal. Comprueba los totales con un asesor fiscal (Steuerberater) o la ayuda de ELSTER antes de presentarla. Guarda todas las facturas y recibos durante el plazo legal (8–10 años): están en tu Google Drive, carpeta WebMarin → bookkeeping e invoices.',
    'bo.year': 'Año', 'bo.loading': 'Cargando…', 'bo.income': 'Ingresos', 'bo.expense': 'Gastos', 'bo.profit': 'Beneficio (ingresos menos gastos)', 'bo.cat': 'Categoría', 'bo.euer': 'Anlage EÜR (orientación)', 'bo.sum': 'Importe',
    'bo.ku': 'Límite de pequeña empresa (§ 19 UStG): {a} de 25.000 € este año. Por encima de 25.000 € el régimen termina a partir del año siguiente; por encima de 100.000 € durante el año termina en ese momento. Habla con un asesor antes de acercarte.',
    'bo.gelato.auto': 'Los costes de Gelato se toman de los pedidos ({a}). Descarga las facturas de Gelato correspondientes (Gelato → Billing) y guárdalas; si añades aquí una factura de Gelato como «Impresión y producción» con Gelato como proveedor, los costes automáticos de Gelato dejan de contarse (sin contar dos veces).',
    'bo.gelato.manual': 'Añadiste facturas de Gelato tú mismo ({b}), así que los costes de Gelato de los pedidos ({a}) no se cuentan.',
    'or.test': 'Pago de prueba, sin dinero real', 'bo.tests': '{n} pedido(s) de prueba pagados en PayPal sandbox no se cuentan: no es dinero real.',
    'bo.missing': '{n} pedido(s) aún no tienen comisión de PayPal o coste de Gelato: abre la pestaña Pedidos y pulsa Actualizar ahora.',
    'bo.add': 'Añadir un ingreso o un gasto', 'bo.type': 'Tipo', 'bo.t.expense': 'Gasto', 'bo.t.income': 'Ingreso', 'bo.date': 'Fecha del pago', 'bo.party': 'De / a quién', 'bo.party.ph': 'p. ej. Boesner, Gelato, un coleccionista', 'bo.desc': 'Concepto', 'bo.amount': 'Importe en EUR (lo que realmente pagaste o cobraste)', 'bo.file': 'Recibo o factura (PDF o foto)', 'bo.save': 'Añadir', 'bo.saving': 'Guardando…', 'bo.saved': 'Añadido.',
    'bo.list': 'Todas las entradas del año', 'bo.void': 'Anular entrada', 'bo.void.q': '¿Anular esta entrada? Se queda en los registros marcada como anulada y ya no se cuenta.', 'bo.voided': 'anulada', 'bo.receipt': 'recibo', 'bo.invoice': 'factura', 'bo.auto': 'de la tienda', 'bo.csv': 'Descargar como CSV (para Excel o un asesor)', 'bo.e.amount': 'Indica el importe.', 'bo.e.file': 'El archivo es demasiado grande (máx. 15 MB).',
    'cat.inc.shop': 'Ventas de la tienda (láminas, merch, ediciones digitales)', 'cat.inc.originals': 'Venta de originales', 'cat.inc.commission': 'Encargos', 'cat.inc.other': 'Otros ingresos del negocio',
    'cat.exp.goods': 'Impresión y producción (Gelato, imprentas)', 'cat.exp.material': 'Material artístico (pintura, lienzos, papel, marcos)', 'cat.exp.fees': 'Comisiones (PayPal, banco)', 'cat.exp.shipping': 'Envíos y embalaje', 'cat.exp.equipment': 'Equipo hasta 800 € netos', 'cat.exp.software': 'Web, software, teléfono e internet', 'cat.exp.travel': 'Viajes de trabajo', 'cat.exp.ads': 'Publicidad, exposiciones, ferias', 'cat.exp.studio': 'Alquiler del taller', 'cat.exp.education': 'Libros, cursos, formación', 'cat.exp.other': 'Otros gastos del negocio',
    'pw.title': 'Contraseña de administración', 'pw.help': 'Elige una contraseña nueva para esta página: al menos 16 caracteres (una frase corta se recuerda fácil). Guárdala primero en tu gestor de contraseñas. Vale al instante en todos los dispositivos; los demás la pedirán la próxima vez.', 'pw.new': 'Contraseña nueva', 'pw.again': 'Repite la contraseña nueva', 'pw.go': 'Cambiar contraseña', 'pw.ok': 'Contraseña cambiada. Usa la nueva a partir de ahora.', 'pw.short': 'Al menos 16 caracteres, por favor.', 'pw.diff': 'Las dos contraseñas no coinciden.',
    'err.weak_key': 'La contraseña necesita al menos 16 caracteres.', 'err.same_key': 'Esa es la contraseña actual.', 'err.not_found': 'No encontrado.', 'err.invalid': 'Falta algo o hay un error en el formulario.', 'err.rate': 'Demasiados intentos. Espera una hora.'
  }
});

/* where each category goes in the Anlage EÜR (a guide; the form changes a little every year) */
const CATS = { income: ['inc.shop', 'inc.originals', 'inc.commission', 'inc.other'], expense: ['exp.goods', 'exp.material', 'exp.fees', 'exp.shipping', 'exp.equipment', 'exp.software', 'exp.travel', 'exp.ads', 'exp.studio', 'exp.education', 'exp.other'] };
const EUER = {
  income: ku => ku ? 'Betriebseinnahmen als umsatzsteuerlicher Kleinunternehmer' : 'Umsatzsteuerpflichtige Betriebseinnahmen',
  'exp.goods': 'Waren, Rohstoffe und Hilfsstoffe / bezogene Fremdleistungen', 'exp.material': 'Waren, Rohstoffe und Hilfsstoffe', 'exp.fees': 'Übrige unbeschränkt abziehbare Betriebsausgaben',
  'exp.shipping': 'Übrige unbeschränkt abziehbare Betriebsausgaben', 'exp.equipment': 'Geringwertige Wirtschaftsgüter (GWG)', 'exp.software': 'Telekommunikation / übrige Betriebsausgaben',
  'exp.travel': 'Reisekosten', 'exp.ads': 'Werbekosten', 'exp.studio': 'Raumkosten (Miete)', 'exp.education': 'Fortbildungskosten', 'exp.other': 'Übrige unbeschränkt abziehbare Betriebsausgaben'
};
const errOf = j => { const e = (j && j.error) || 'other', m = tx('err.' + e, { d: j && j.detail }); return m === 'err.' + e ? (e + (j && j.detail ? ' (' + j.detail + ')' : '')) : m; };
const eur = n => (Number(n) || 0).toLocaleString(X.L === 'es' ? 'es-ES' : 'de-DE', { style: 'currency', currency: 'EUR' });
const day = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString(X.L === 'es' ? 'es-ES' : 'de-DE'); };
const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener', text });
const toB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(f); });

/* ───────────── Orders ───────────── */
const ATTN = /^(draft|failed|on_hold|pending_approval|not_connected)$/;
function prodState(o, modes) {                                   // [text, group, tone]  group: attention | way | done | test
  const ps = String(o.partnerStatus || '').toLowerCase();
  if (o.status === 'digital' || ps === 'digital') return [tx('or.p.digital'), 'done', 'ok'];
  if (o.status === 'dry-run') return [tx('or.p.dry'), o.test ? 'test' : 'attention', o.test ? '' : 'bad'];   // paid for real but not sent to Gelato: needs a hand
  if (o.status === 'failed') return [tx('or.p.failed'), 'attention', 'bad'];
  if (o.status === 'manual') return [tx('or.p.manual'), 'attention', 'bad'];
  if (/^cancel+ed$/.test(ps)) return o.payment === 'REFUNDED' ? [tx('or.p.canceled'), 'done', ''] : [tx('or.cancel.refund'), 'attention', 'bad'];
  if (ps === 'delivered') return [tx('or.p.delivered'), 'done', 'ok'];
  if (ps === 'failed') return [tx('or.p.failed2'), 'attention', 'bad'];
  if (ATTN.test(ps)) return [tx('or.p.' + ps), 'attention', 'bad'];
  if (!ps) return [tx('or.p.sent'), 'way', ''];
  return [tx('or.p.' + ps) === 'or.p.' + ps ? ps : tx('or.p.' + ps), 'way', ps === 'shipped' ? 'ok' : ''];          // an unknown Gelato status: shown as it is
}
X.panels.orders = p => {
  const st = { orders: null, modes: {}, filter: 'all', busy: false, ledger: '' };
  const head = el('div', { class: 'ad-card' }), tiles = el('div', { class: 'or-tiles' }), bar = el('div', { class: 'tbar or-bar' }), list = el('div', { class: 'or-list' }), log = el('p', { class: 'ad-log', role: 'status' });
  head.append(el('h3', { text: tx('or.title') }), el('p', { class: 'help', text: tx('or.help') }));
  const modeBox = el('div', { class: 'or-modes' }); head.append(modeBox, tiles);
  const refresh = el('button', { type: 'button', class: 'btn btn-ghost', text: tx('or.refresh'), onclick: () => load('force') });
  const chips = el('div', { class: 'chips', role: 'radiogroup' });
  bar.append(chips, refresh);
  p.append(head, bar, log, list);

  async function load(mode) {
    if (st.busy) return; st.busy = true; refresh.disabled = true; log.textContent = mode === 'force' ? tx('or.checking') : tx('or.loading');
    try {
      const j = await X.api('admin_orders', { refresh: mode });
      if (!j || !j.ok) { log.textContent = errOf(j); return; }
      st.orders = j.orders; st.modes = { paypal: j.paypal, gelatoDraft: j.gelatoDraft, live: j.live }; st.ledger = j.ledger; log.textContent = '';
      draw();
    } catch (e) { log.textContent = e.message; } finally { st.busy = false; refresh.disabled = false; }
  }
  function draw() {
    const m = st.modes, os = st.orders || [];
    modeBox.replaceChildren(
      el('span', { class: 'pillbox' + (m.paypal === 'live' ? ' ok' : ''), text: tx(m.paypal === 'live' ? 'or.mode.live' : 'or.mode.sandbox') }),
      el('span', { class: 'pillbox' + (m.live && !m.gelatoDraft ? ' ok' : ''), text: tx(!m.live ? 'or.mode.off' : m.gelatoDraft ? 'or.mode.draft' : 'or.mode.gelato') }),
      st.ledger ? link(st.ledger, tx('or.sheet')) : '');
    const now = new Date(), thisMonth = o => { const d = new Date(o.time); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); };
    const group = o => prodState(o, m)[1];
    const mon = os.filter(o => thisMonth(o) && !o.test === (m.paypal === 'live')), rev = mon.reduce((s, o) => s + (o.total || 0) - (o.refunded || 0), 0);
    const count = g => os.filter(o => group(o) === g).length;
    tiles.replaceChildren(...[[tx('or.t.month'), String(mon.length)], [tx('or.t.revenue'), eur(rev)], [tx('or.t.way'), String(count('way'))], [tx('or.t.attention'), String(count('attention')), count('attention') ? 'bad' : '']]
      .map(([k, v, c]) => el('div', { class: 'or-tile' + (c ? ' ' + c : '') }, [el('span', { class: 'lbl', text: k }), el('b', { text: v })])));
    chips.replaceChildren(...['all', 'attention', 'way', 'done'].map(f => el('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(st.filter === f), text: tx('or.f.' + f) + (f === 'all' ? '' : ' (' + count(f) + ')'), onclick: () => { st.filter = f; draw(); } })));
    const shown = os.filter(o => st.filter === 'all' || group(o) === st.filter);
    list.replaceChildren(...(shown.length ? shown.map(row) : [el('p', { class: 'help', text: tx('or.none') })]));
  }
  function row(o) {
    const m = st.modes, [ptext, , ptone] = prodState(o, m), pay = o.payment || 'COMPLETED';
    const payTone = pay === 'COMPLETED' ? 'ok' : /REFUND/.test(pay) ? '' : 'bad';
    const badge = (t, tone) => el('span', { class: 'pillbox' + (tone === 'ok' ? ' ok' : tone === 'bad' ? ' bad' : ' mid'), text: t });
    const lines = [];
    lines.push(el('div', { class: 'or-top' }, [el('b', { text: day(o.time) }), el('span', { class: 'mono', text: o.ref }), el('span', { class: 'or-sum', text: eur(o.total) + (o.refunded ? ' (' + tx('or.refunded', { a: eur(o.refunded) }) + ')' : '') })]));
    lines.push(el('div', { text: (o.item || ((o.work || '') + ' — ' + (o.product || ''))) + (o.qty > 1 ? ' × ' + o.qty : '') + (o.design === 'cut' && !o.item ? ' · ' + tx('or.detail') : '') }));
    lines.push(el('div', { class: 'faint' }, [String(o.customer || ''), o.city || o.country ? ' · ' + [o.city, o.country].filter(Boolean).join(', ') : '', o.email ? ' · ' : '', o.email ? el('a', { href: 'mailto:' + o.email, text: o.email }) : '']));
    lines.push(el('div', { class: 'badges' }, [badge(tx('or.pay.' + pay) === 'or.pay.' + pay ? pay : tx('or.pay.' + pay), payTone), badge(ptext, ptone), o.test ? badge(tx('or.test'), '') : '']));
    const acts = [];
    (o.tracking || []).forEach(t => acts.push(t.url ? link(t.url, tx('or.track', { c: t.code })) : el('span', { text: tx('or.track', { c: t.code }) })));
    if (o.invoice) acts.push(o.invoiceUrl ? link(o.invoiceUrl, tx('or.inv', { n: o.invoice })) : el('span', { text: tx('or.inv', { n: o.invoice }) }));
    else {
      const b = el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('or.inv.make'), onclick: async () => {
        b.disabled = true; const j = await X.api('admin_invoice', { ref: o.ref }).catch(e => ({ error: e.message }));
        if (!j || !j.ok) { b.disabled = false; X.toast(errOf(j)); return; }
        o.invoice = j.invoice; o.invoiceUrl = j.url; X.toast(tx('or.inv.made', { n: j.invoice })); draw();
      } });
      acts.push(b);
    }
    if (o.capture) acts.push(link('https://www.' + (m.paypal === 'live' ? '' : 'sandbox.') + 'paypal.com/activity/payment/' + encodeURIComponent(o.capture), tx('or.paypal')));
    if (o.partnerId) acts.push(el('span', { class: 'faint' }, [link('https://dashboard.gelato.com/', tx('or.gelato')), ' ', el('span', { class: 'mono', text: String(o.partnerId) })]));
    lines.push(el('div', { class: 'or-acts' }, acts));
    if (o.cost != null || o.fee != null) {
      const left = (o.total || 0) - (o.refunded || 0) - (o.cost || 0) - (o.fee || 0);
      lines.push(el('div', { class: 'faint', text: o.cost != null ? tx('or.money', { c: eur(o.cost), f: eur(o.fee || 0), l: eur(left) }) : tx('or.money.part', { f: eur(o.fee) }) }));
    }
    if (o.note) lines.push(el('div', { class: 'faint', text: o.note }));
    return el('div', { class: 'or-row' }, lines);
  }
  load('auto');
};

/* ───────────── Bookkeeping ───────────── */
X.panels.books = p => {
  const thisYear = new Date().getFullYear(), st = { year: thisYear, data: null };
  const ku = (X.S.seller || {}).vat === 'exempt';
  const yearSel = el('select', { onchange: () => { st.year = +yearSel.value; load(); } });
  for (let y = thisYear; y >= Math.min(2026, thisYear); y--) yearSel.appendChild(el('option', { value: y, text: String(y) }));
  const sum = el('div', { class: 'ad-card' }), entries = el('div', { class: 'ad-card' }), log = el('p', { class: 'ad-log', role: 'status' });
  const intro = el('div', { class: 'ad-card' }, [el('h3', { text: tx('bo.title') }), el('p', { class: 'help', text: tx('bo.help') }), el('p', { class: 'ad-warn', text: tx('bo.warn') }), X.field(tx('bo.year'), yearSel)]);
  p.append(intro, log, sum, addForm(), entries);

  async function load() {
    log.textContent = tx('bo.loading'); sum.replaceChildren(); entries.replaceChildren();
    try { const j = await X.api('admin_books', { year: st.year }); if (!j || !j.ok) { log.textContent = errOf(j); return; } st.data = j; log.textContent = ''; draw(); }
    catch (e) { log.textContent = e.message; }
  }
  function rowsOf(d) {
    const tests = d.orders.filter(o => o.test).length; d = { ...d, orders: d.orders.filter(o => !o.test) };   // sandbox payments are no real money
    const manual = d.entries.filter(e => e.status !== 'void');
    const gelatoManual = manual.filter(e => e.type === 'expense' && e.category === 'exp.goods' && /gelato/i.test(e.party || ''));
    const rows = [];
    d.orders.forEach(o => {
      const net = (o.total || 0) - (o.refunded || 0);
      if (net) rows.push({ auto: true, date: o.time.slice(0, 10), type: 'income', category: 'inc.shop', party: o.customer, description: (o.item || o.work) + ' · ' + o.ref, amount: net, link: o.invoiceUrl, linkText: o.invoice ? tx('bo.invoice') + ' ' + o.invoice : '' });
      if (o.fee) rows.push({ auto: true, date: o.time.slice(0, 10), type: 'expense', category: 'exp.fees', party: 'PayPal', description: o.ref, amount: o.fee });
      if (o.cost && !gelatoManual.length) rows.push({ auto: true, date: o.time.slice(0, 10), type: 'expense', category: 'exp.goods', party: 'Gelato', description: o.ref, amount: o.cost });
    });
    d.entries.forEach(e => rows.push({ ...e, link: e.receipt, linkText: e.receipt ? tx('bo.receipt') : '' }));
    rows.sort((a, b) => (a.date < b.date ? 1 : -1));
    const gelatoAuto = d.orders.reduce((s, o) => s + (o.cost || 0), 0), gelatoBooked = gelatoManual.reduce((s, e) => s + e.amount, 0);
    const missing = d.orders.filter(o => o.fee == null || (o.partnerId && o.cost == null && o.status === 'sent')).length;
    return { rows, gelatoAuto, gelatoBooked, gelatoManual: gelatoManual.length > 0, missing, tests };
  }
  function draw() {
    const r = rowsOf(st.data), live = r.rows.filter(x => x.status !== 'void');
    const tot = t => live.filter(x => x.type === t).reduce((s, x) => s + x.amount, 0), inc = tot('income'), exp = tot('expense');
    const byCat = {}; live.forEach(x => { byCat[x.category] = (byCat[x.category] || 0) + x.amount; });
    const tbl = el('table', { class: 'bo-table' }, [el('tr', {}, [el('th', { text: tx('bo.cat') }), el('th', { text: tx('bo.euer') }), el('th', { class: 'n', text: tx('bo.sum') })])]);
    const sect = (type, label) => {
      tbl.appendChild(el('tr', { class: 'bo-sect' }, [el('td', { text: label }), el('td'), el('td', { class: 'n', text: eur(type === 'income' ? inc : exp) })]));
      CATS[type].filter(c => byCat[c]).forEach(c => tbl.appendChild(el('tr', {}, [el('td', { text: tx('cat.' + c) }), el('td', { class: 'faint', text: type === 'income' ? EUER.income(ku) : EUER[c] }), el('td', { class: 'n', text: eur(byCat[c]) })])));
    };
    sect('income', tx('bo.income')); sect('expense', tx('bo.expense'));
    tbl.appendChild(el('tr', { class: 'bo-sect bo-total' }, [el('td', { text: tx('bo.profit') }), el('td'), el('td', { class: 'n', text: eur(inc - exp) })]));
    sum.replaceChildren(el('h3', { text: String(st.year) }), tbl,
      el('p', { class: 'help', text: r.gelatoManual ? tx('bo.gelato.manual', { a: eur(r.gelatoAuto), b: eur(r.gelatoBooked) }) : tx('bo.gelato.auto', { a: eur(r.gelatoAuto) }) }),
      r.missing ? el('p', { class: 'help bad', text: tx('bo.missing', { n: r.missing }) }) : '',
      r.tests ? el('p', { class: 'help', text: tx('bo.tests', { n: r.tests }) }) : '',
      ku ? el('p', { class: 'help' + (inc > 20000 ? ' bad' : ''), text: tx('bo.ku', { a: eur(inc) }) }) : '',
      el('div', { class: 'ad-actions' }, el('button', { type: 'button', class: 'btn btn-ghost', text: tx('bo.csv'), onclick: () => csv(r.rows) })));
    const list = el('div', { class: 'bo-list' }, r.rows.map(x => el('div', { class: 'bk-row bo-row' + (x.status === 'void' ? ' bo-void' : '') }, [
      el('b', { text: day(x.date) }), el('span', { class: x.type === 'income' ? 'ok' : '', text: (x.type === 'income' ? '+ ' : '− ') + eur(x.amount) }),
      el('span', { text: tx('cat.' + x.category) }), el('span', { class: 'faint', text: [x.party, x.description].filter(Boolean).join(' · ') + (x.auto ? ' (' + tx('bo.auto') + ')' : '') + (x.status === 'void' ? ' — ' + tx('bo.voided') : '') }),
      x.link ? link(x.link, x.linkText || tx('bo.receipt')) : '',
      !x.auto && x.status !== 'void' ? el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('bo.void'), onclick: async () => { if (!confirm(tx('bo.void.q'))) return; const j = await X.api('admin_book_void', { id: x.id }); if (!j.ok) { X.toast(errOf(j)); return; } load(); } }) : ''])));
    entries.replaceChildren(el('h3', { text: tx('bo.list') }), list);
  }
  function csv(rows) {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', num = n => (Number(n) || 0).toFixed(2).replace('.', ',');
    const lines = [['Datum', 'Art', 'Kategorie', 'Anlage EÜR', 'Partner', 'Beschreibung', 'Betrag EUR', 'Beleg', 'Status'].map(q).join(';')];
    rows.forEach(x => lines.push([x.date, x.type === 'income' ? 'Einnahme' : 'Ausgabe', tx('cat.' + x.category), x.type === 'income' ? EUER.income(ku) : EUER[x.category], x.party, x.description, num(x.amount), x.link || '', x.status === 'void' ? 'storniert' : (x.auto ? 'Shop' : '')].map((v, i) => (i === 6 ? v : q(v))).join(';')));
    const a = el('a', { href: URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' })), download: 'EUER-' + st.year + '.csv' });
    document.body.appendChild(a); a.click(); a.remove();
  }
  function addForm() {
    const type = el('select'), cat = el('select'), date = el('input', { type: 'date', value: new Date().toISOString().slice(0, 10) });
    const party = el('input', { type: 'text', maxlength: '100', placeholder: tx('bo.party.ph') }), desc = el('input', { type: 'text', maxlength: '300' });
    const amount = el('input', { type: 'number', min: '0.01', step: '0.01', inputmode: 'decimal' }), file = el('input', { type: 'file', accept: 'application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif' });
    const msg = el('p', { class: 'ad-log', role: 'status' });
    ['expense', 'income'].forEach(t => type.appendChild(el('option', { value: t, text: tx('bo.t.' + t) })));
    const fill = () => { cat.replaceChildren(...CATS[type.value].map(c => el('option', { value: c, text: tx('cat.' + c) }))); };
    type.addEventListener('change', fill); fill();
    const go = el('button', { type: 'submit', class: 'btn btn-primary', text: tx('bo.save') });
    const form = el('form', { class: 'ad-card', onsubmit: async e => {
      e.preventDefault(); msg.textContent = '';
      if (!(Number(amount.value) > 0)) { msg.textContent = tx('bo.e.amount'); return; }
      const f = file.files[0]; if (f && f.size > 15 * 1048576) { msg.textContent = tx('bo.e.file'); return; }
      go.disabled = true; go.textContent = tx('bo.saving');
      try {
        const body = { entry: { type: type.value, category: cat.value, date: date.value, party: party.value, description: desc.value, amount: Number(amount.value) } };
        if (f) body.file = { name: f.name, mime: f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg'), b64: await toB64(f) };
        const j = await X.api('admin_book_add', body);
        if (!j || !j.ok) { msg.textContent = errOf(j); return; }
        X.toast(tx('bo.saved')); party.value = ''; desc.value = ''; amount.value = ''; file.value = '';
        if (+date.value.slice(0, 4) !== st.year) { st.year = +date.value.slice(0, 4); if ([...yearSel.options].some(o => +o.value === st.year)) yearSel.value = st.year; }
        load();
      } catch (x) { msg.textContent = x.message; } finally { go.disabled = false; go.textContent = tx('bo.save'); }
    } }, [el('h3', { text: tx('bo.add') }), el('div', { class: 'ad-grid' }, [X.field(tx('bo.type'), type), X.field(tx('bo.cat'), cat), X.field(tx('bo.date'), date), X.field(tx('bo.amount'), amount), X.field(tx('bo.party'), party), X.field(tx('bo.desc'), desc), X.field(tx('bo.file'), file)]), el('div', { class: 'ad-actions' }, go), msg]);
    return form;
  }
  load();
};

/* ───────────── a new admin password (at the end of the Backups tab) ───────────── */
const backups = X.panels.backups;
X.panels.backups = p => {
  if (backups) backups(p);
  const a = el('input', { type: 'password', autocomplete: 'new-password', minlength: '16' }), b = el('input', { type: 'password', autocomplete: 'new-password', minlength: '16' });
  const msg = el('p', { class: 'ad-log', role: 'status' }), go = el('button', { type: 'submit', class: 'btn btn-primary', text: tx('pw.go') });
  p.appendChild(el('form', { class: 'ad-card', onsubmit: async e => {
    e.preventDefault(); msg.textContent = '';
    if (a.value.length < 16) { msg.textContent = tx('pw.short'); return; }
    if (a.value !== b.value) { msg.textContent = tx('pw.diff'); return; }
    go.disabled = true;
    try {
      const j = await X.api('admin_password', { newKey: a.value });
      if (!j || !j.ok) { msg.textContent = errOf(j); return; }
      X.setKey(a.value); a.value = ''; b.value = ''; msg.textContent = tx('pw.ok'); X.toast(tx('pw.ok'));
    } catch (x) { msg.textContent = x.message; } finally { go.disabled = false; }
  } }, [el('h3', { text: tx('pw.title') }), el('p', { class: 'help', text: tx('pw.help') }), el('div', { class: 'ad-grid' }, [X.field(tx('pw.new'), a), X.field(tx('pw.again'), b)]), el('div', { class: 'ad-actions' }, go), msg]));
};

X.start();          // sign in and show the admin (last admin script: every tab is registered now)
})();

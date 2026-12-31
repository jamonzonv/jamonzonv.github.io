/* Renders the legal documents from LEGAL (assets/js/legal-data.js) + seller data (assets/data/shop.json). */
(() => {
'use strict';
const DOCS = ['impressum', 'terms', 'withdrawal', 'privacy'];
const UPDATED = '2026-12-04';
const $ = s => document.querySelector(s);
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
let lang = store.get('afm-lang'); if (!LEGAL[lang]) { const n = (navigator.language || 'en').slice(0, 2).toLowerCase(); lang = LEGAL[n] ? n : 'en'; }
let seller = {}, settings = {}, pod = {};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = () => LEGAL[lang];
const missing = () => `<span class="missing">${esc(L()['ui.missing'])}</span>`;
const val = v => (v && String(v).trim() ? esc(String(v).trim()) : missing());

const HOSTS = { github: 'GitHub Pages (GitHub, Inc., USA)', cloudflare: 'Cloudflare (Cloudflare, Inc., USA)', netlify: 'Netlify (Netlify, Inc., USA)', vercel: 'Vercel (Vercel, Inc., USA)' };
const PARTNER = { prodigi: 'Prodigi', gelato: 'Gelato' };
const partnerNames = () => [...new Set((pod.products || []).filter(p => p.enabled && PARTNER[p.provider]).map(p => PARTNER[p.provider]))].join(', ');
function vars() {
  const addr = [seller.street, [seller.postcode, seller.city].filter(Boolean).join(' '), seller.country].map(x => (x || '').trim());
  const address = addr.some(Boolean) ? addr.filter(Boolean).map(esc).join('\n') + (addr.every(Boolean) ? '' : '\n' + missing()) : missing();
  const ui = L();
  let vatline = seller.vat === 'included' ? esc(ui['ui.vat.included']) : seller.vat === 'exempt' ? esc(ui['ui.vat.exempt']) : seller.vat === 'outside' ? esc(ui['ui.vat.outside']) : `${esc(ui['ui.vat.unset'])} ${missing()}`;
  if (seller.vatId) vatline += `\n${esc(ui['ui.vatid'])}: ${esc(seller.vatId)}`;
  return {
    name: val(seller.name), address, email: val(seller.email),
    phoneline: seller.phone ? `${lang === 'de' ? 'Telefon' : lang === 'es' ? 'Teléfono' : 'Phone'}: ${esc(seller.phone)}` : '',
    vatline, delivery: val(settings.delivery),
    returncostline: settings.returnCost === 'seller' ? esc(ui['ui.returncost.seller'])
      : settings.returnCostEstimate && String(settings.returnCostEstimate).trim() ? esc(ui['ui.returncost.buyer.est'].replace('{estimate}', String(settings.returnCostEstimate).trim()))
      : `${esc(ui['ui.returncost.buyer'])} ${missing()}`,
    customsline: seller.vat === 'outside' ? esc(ui['ui.customs']) : '',
    controllernote: seller.vat === 'outside' ? `${esc(ui['ui.controller.outside'])} ${missing()}` : '',
    formsentence: settings.backendUrl && pod.enabled ? esc(ui['ui.forms.backend']) : settings.formProvider ? esc(ui['ui.forms']).replace('{provider}', esc(settings.formProvider)) : '',
    partners: partnerNames() || missing(), poddelivery: val(settings.podDelivery || settings.delivery),
    hosting: settings.hosting ? esc(HOSTS[settings.hosting] || settings.hosting) : missing(),
    loadsentence: settings.backendUrl ? esc(ui['ui.load.backend']) : '',
    provider: esc(settings.formProvider || ''), date: ''
  };
}
const fill = (s, v) => esc(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

function render() {
  const ui = L(); const v = vars();
  const doc = DOCS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'impressum';
  document.documentElement.lang = lang;
  $('#back').textContent = ui['ui.back']; $('#print').textContent = ui['ui.print'];
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  const tabs = $('#tabs'); tabs.innerHTML = '';
  ['impressum', 'terms', 'withdrawal', 'privacy'].forEach(k => {
    const a = document.createElement('a'); a.href = '#' + k; a.className = 'chip'; a.setAttribute('aria-pressed', String(k === doc)); a.textContent = ui['ui.tabs.' + k]; tabs.appendChild(a);
  });
  const d = ui[doc]; let h = `<h1>${esc(d.title)}</h1>`;
  if (d.intro) h += `<p class="intro">${esc(d.intro)}</p>`;
  const sections = d.sections.slice(), extra = pod.enabled && ui.addendum && ui.addendum[doc] ? ui.addendum[doc] : [];
  if (doc === 'withdrawal') sections.splice(sections.length - 1, 0, ...extra); else sections.push(...extra);   // the model withdrawal form stays last
  sections.forEach(sec => {
    h += `<h2>${esc(sec.h)}</h2>`;
    const inForm = doc === 'withdrawal' && sec.h === ui.withdrawal.sections[ui.withdrawal.sections.length - 1].h;
    const paras = sec.p.map(p => fill(p, v)).filter(p => p.trim());
    h += inForm ? `<div class="form-box">${paras.map(p => `<p>${p}</p>`).join('')}</div>` : paras.map(p => `<p>${p}</p>`).join('');
  });
  const date = new Intl.DateTimeFormat({ en: 'en-GB', es: 'es-ES', de: 'de-DE' }[lang], { dateStyle: 'long' }).format(new Date(UPDATED));
  h += `<p class="legal-note">${esc(ui['ui.updated']).replace('{date}', esc(date))}</p>`;
  $('#doc').innerHTML = h;
  document.title = `${d.title} · Andrés Felipe Marín`;
}
document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; store.set('afm-lang', lang); render(); }));
$('#theme').addEventListener('click', () => { const th = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = th; store.set('afm-theme', th); });
$('#print').addEventListener('click', () => print());
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
/* the data comes from the same places as on the site: the file shipped with it, the copy cached in this browser, then the live copy from the backend */
const useData = d => { seller = d.seller || {}; settings = d.settings || {}; pod = d.pod || {}; render(); };
(async () => {
  let base = {}; try { const r = await fetch('assets/data/shop.json?v=' + Date.now(), { cache: 'no-store' }); if (r.ok) base = await r.json(); } catch (e) { /* offline */ }
  let c = null; try { c = JSON.parse(store.get('afm-site') || 'null'); } catch (e) { /* none */ }
  const cur = c && c.data && c.rev > (base.rev || 0) ? c.data : base; cur.settings = Object.assign({}, base.settings, cur.settings);
  useData(cur);
  const url = /^https:\/\/script\.google\.com\/macros\/s\//.test(cur.settings.backendUrl || '') ? cur.settings.backendUrl : '';
  if (!url) return;
  try {
    const j = await (await fetch(url + (url.includes('?') ? '&' : '?') + 'action=site&since=' + (cur.rev || 0))).json();
    if (j && j.ok && j.data && j.rev > (cur.rev || 0)) { j.data.settings = Object.assign({}, base.settings, j.data.settings); store.set('afm-site', JSON.stringify({ rev: j.rev, data: j.data })); useData(j.data); }
  } catch (e) { /* keep what is shown */ }
})();
render();
})();

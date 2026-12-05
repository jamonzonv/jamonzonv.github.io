# Andrés Felipe Marín — portfolio site

A static, build-free portfolio (HTML, CSS and vanilla JS) for any static host (Cloudflare, Netlify, GitHub Pages…).
It has the full archive of 95 works, a 10 m "Tiempo Recobrado" panorama with a scale ruler, a true-scale wall view,
a CV (online + PDF), contact / commission / acquire forms (with file attachments), an optional shop with PayPal checkout
for originals, **an optional "Create a product" feature (prints, postcards, T-shirts, hoodies, aprons, tote bags, mugs, numbered digital editions, made to order by print partners, with the whole artwork or a detail the customer cuts out)**,
**an admin page (`/admin/`, protected by a key) where the artist adds works, switches them on/off, sets for-sale status and prices, edits
texts, CV and home slideshow, and publishes instantly**, and EU legal pages. EN / ES / DE, dark and light theme.

**Start here:** `HANDOVER.md` / `HANDOVER.es.md` (the artist's guide), `backend/SETUP.md` (one-time setup of the free backend),
`CLAUDE.md` (briefing for an AI assistant that works on the files).

```
index.html            the site
legal.html            legal notice, terms, withdrawal, privacy (EN/ES/DE; filled from the live admin data)
admin/                the admin (noindex): admin.js (login, publish, shop/seller/prints panels), admin-content.js (works, texts, CV, Ask Claude, backups)
verify.html           checks a numbered digital edition's certificate code
backend/Code.gs       the free Google Apps Script backend: stores the admin's data in Google Drive, form mail, print orders; SETUP.md explains it; test.js tests it offline
404.html              not-found page (needs the site at a domain root, see "Hosting")
assets/data/works.js  the archive shipped with the site: titles, years, media, sizes, image names
assets/data/site-defaults.js   default home slideshow (HERO_DEFAULT) and CV lists (CV_DEFAULT)
assets/data/shop.json a SNAPSHOT of the admin data shipped with the site (first paint / offline); the live copy is in Google Drive (see "Shop and admin")
assets/js/            app.js (site), carousel.js (3D gallery view), shop.js (checkout of originals), prints.js (prints & merch), i18n.js (all UI text), legal-*.js
assets/img/works/     thumb/ (900 px) and large/ (2000 px) webp, one pair per shipped work
assets/AndresFelipeMarin-CV.pdf   the downloadable CV
tools/add-work.py     adds a work from a photo (webp pair + entry in works.js)
tools/build-deploy.py checks the site and builds dist/ and marinfranco-upload.zip (only public files)
tools/cv-source.html  editable CV; print it to PDF to regenerate the file above
tools/make-print-files.py  older helper for print files kept inside the site (now superseded by the Drive folder `originals/`)
CLAUDE.md             briefing for an AI assistant;   HANDOVER*.md   the artist's guide
```

## Hosting

Any static host works: upload the **zip** that `python3 tools/build-deploy.py` creates (`marinfranco-upload.zip`; it leaves out the backend code, tools and notes and adds a `_headers` file with security headers).
Cloudflare (Workers & Pages → project → upload) and Netlify (drag the zip onto the Deploy page) both take it as it is.
For GitHub Pages copy the *contents* of this folder to the root of a repository named `<username>.github.io`
and enable Pages (Settings → Pages → `main` / root).

Whichever host is used, **name it in the admin (Seller & legal → Website host)**: the privacy policy must name the real provider, because it receives the visitors' IP addresses.
If the address differs from `marinfranco.github.io`, update the URLs in the `<head>` of `index.html`: canonical, `og:url`, `og:image`, JSON-LD.

`404.html` and the font paths in it use root-absolute URLs, so it works at a domain root, not under a sub-path such as `jamonzonv.github.io/marinfranco/`. Everything else works in both cases.

## Everyday editing

Most things are done in the admin (`/admin/`, no upload needed). Files are only for structural changes or for an AI assistant (`CLAUDE.md`).

| I want to… | Do this |
|---|---|
| Add a work | admin → Works → *Add a work* (photo, details, for-sale answer, optional original). From files: `python3 tools/add-work.py photo.jpg --title … --year … --medium … --size …` |
| Change a title, size, year, medium, price or status | admin → Works → *Edit* / the row (files: `assets/data/works.js`) |
| Hide / show a work | admin → Works → the *On website* switch |
| Change any wording (all 3 languages) | admin → Texts (files: `assets/js/i18n.js`) |
| Update the CV | admin → CV for the web version (files: `CV_DEFAULT` in `assets/data/site-defaults.js`); for the PDF edit `tools/cv-source.html` (Chrome → Print → Save as PDF, A4, margins none, background graphics on → replace `assets/AndresFelipeMarin-CV.pdf`) |
| Change the home slideshow | admin → Works → Home-page slideshow (files: `HERO_DEFAULT` in `assets/data/site-defaults.js`) |
| Change e-mail / Instagram | `CONFIG` at the top of `assets/js/app.js` (`emailParts`, `instagram`), plus the seller e-mail in the admin (Seller & legal) |
| Go back after a mistake | admin → Backups → *Show the history* → Restore |
| Ask Claude for anything else | admin → Ask Claude (builds the prompt) |

## Shop and admin

Open `https://<site>/admin/` and sign in with the admin key (set once in the backend, see `backend/SETUP.md`). Every work can be set to *On request*, *Available* (needs a price), *Reserved*, *Sold*,
*Private collection* or *Not for sale*, and switched on or off for the website. Changes are kept as a draft in the browser until **Publish**, which sends them to the backend; the site shows them on the next page load.
**Preview** shows the draft on the real site (only to the admin). Every Publish keeps the previous version (the last 40) and **Backups** restores any of them.

**Where the data lives.** The backend (a free Google Apps Script web app) keeps one data document in the artist's Google Drive folder:
`site-data/site.json`, plus `history/` (old versions), `uploads/` (photos added in the admin) and `originals/` (full-quality files, private).
The site loads `assets/data/shop.json` (the snapshot shipped with it), then the copy cached in the browser, then the live copy from the backend, and applies it.
There is **no GitHub token and no secret in the browser**: the admin key is checked on the server (constant-time compare, lockout after 10 wrong tries per 15 minutes) and every write needs it.
`python3 tools/build-deploy.py --bake` copies the live data into `shop.json` before packaging. The public site finds the backend through `settings.backendUrl` in the shipped `shop.json`: set it once (`python3 tools/build-deploy.py --backend <Web app URL>` or edit the file) and upload the zip; see `backend/SETUP.md`, step 9.

### When does the "Buy" button actually take money?

Only when *all* of these are filled in on the admin, otherwise "Buy" simply opens the enquiry form:

- PayPal **Client ID** (Shop settings) – from developer.paypal.com → Apps & Credentials → create an app with
  Andrés's *PayPal Business* account. A *Sandbox* Client ID only accepts PayPal's test accounts, so it is safe for trying things out; use the *Live* ID to sell. The Client ID is public; it is not a password. Never paste the Secret anywhere.
- Shipping price inside the EU, and the delivery-time statement.
- Seller address (Impressum) and the VAT mode: *VAT included*, *small-business exemption* (only for businesses established in the EU) or *shipped from outside the EU* (import VAT and duties are then paid by the buyer, and the legal pages say so).
- If the buyer pays return shipping: an estimate of the maximum cost of returning a work (EU law requires it for goods that cannot go by ordinary post, e.g. framed works).
- At least one work marked *Available* with a price.

Payments go straight from the buyer to Andrés's PayPal account; the site never sees card data. Checkout is limited
to shipping addresses inside the EU. Before capturing a payment the page re-reads the live data from the backend and compares price,
shipping, currency and availability with the order PayPal holds.

**This is a static site, so those checks run in the visitor's browser and cannot be tamper-proof.** The seller is the
real safeguard. **Before shipping any order:**

1. Open the payment in the PayPal account and check: amount = price + shipping, the work's name/ID, the delivery address is in the EU, and the work was not already sold. Refund anything that does not match.
2. Email the buyer an order confirmation that includes the terms and the withdrawal information (with the model form), at the latest when the work is delivered. EU law wants this on a durable medium; PayPal's receipt does not contain it.
3. Set the work to *Sold* in the admin and publish.

A work that was just paid for stays *Reserved* in that buyer's browser for 3 days, even before you publish.

### Legal pages

`legal.html` contains **templates** for: legal notice (Impressum), terms for distance sales, information on the
right of withdrawal with the model withdrawal form, and a GDPR privacy policy. Red "to be completed" markers show what is still missing (address, VAT, delivery time).
**Have a lawyer or the relevant chamber/tax adviser review them before the first real sale**, particularly:
the VAT/customs treatment for the place he ships from (a seller shipping from outside the EU, for example from Bogotá, cannot use the EU small-business exemption, charges no EU VAT but leaves import VAT and duties to the buyer, and may need an EU representative under GDPR Art. 27), the choice of governing law (the templates deliberately leave it open), the withdrawal exclusion for commissioned/personalised works, and
the German text against the official model forms. They are not legal advice.

## Prints, merchandise and digital editions (print on demand)

Visitors can open a work and press **Create a product**: they pick a **fine art print (A5–A0)**, **postcard**, **T-shirt**, **hoodie**, **apron**, **tote bag**, **mug** or a **numbered digital edition**, choose **the whole artwork or a detail** (a frame they drag and zoom over the picture, with a live preview on the product and a print-quality line), see the price and pay. It is offered for every work
Andrés switches on (admin → Works → *Prints* column). The order is paid with PayPal and sent automatically to a
print-on-demand partner (Gelato for everything; Prodigi is an optional alternative for paper), which makes and ships it. No stock, no monthly fee:
the customer pays first, then Andrés pays the partner for that one order.

**It needs the free backend** (`backend/Code.gs`, a Google Apps Script web app) because prices and payments must be checked on a server
that visitors cannot tamper with. Step-by-step instructions for a non-technical person: **`backend/SETUP.md`**.
Until the admin's *Prints & merch* checks are all green (backend address, PayPal Client ID, delivery time, seller address,
VAT, return cost, at least one sellable product) the buttons are simply not shown.

- **Admin → Prints & merch**: backend address (+ "Test backend" button), products (price, EU shipping, partner product codes, sizes, colours), numbered-edition size, and the image file for each work.
- **Digital edition** (an "NFT-style" alternative without any blockchain): a numbered high-resolution file plus a PDF certificate, e-mailed at once; the certificate code is checked at `verify.html`. The terms state that it is *not* an NFT, share or investment.
- **Details (cutouts)**: the detail is cut in the visitor's browser from a sharp 4096 px copy that the admin makes when the original is uploaded (`masters/` in Drive; otherwise from the website picture), sent with the order, and validated by the backend (JPEG, shape of the print area, at least 90 dpi); it is stored in `cutouts/` and handed to the print partner as the print file. Products opt in with *Customers may choose a detail* and a *print area* (cm) in the admin.
- **Print files**: put the full-quality file of each work into the Drive folder `originals/`, named `<work id>.<ext>` (or choose it when adding a work in the admin). When an order needs it, the backend makes that one file downloadable by an unguessable link and passes the link to the print partner; digital editions attach the file directly. Other options, in order of priority: an explicit address entered in the admin (Prints & merch → print file; a Google Drive share link is converted automatically), or the older route of `python3 tools/make-print-files.py <folder> --enable`, which keeps sharp JPEGs under hard-to-guess names inside the site (`assets/img/works/print/`, publicly reachable by anyone who knows the address). An A0 print needs ≈ 5000 × 7000 px.
- **Safety**: the server re-prices every order from the stored admin data (never from what the browser sends), creates the PayPal order itself and re-checks the amount before capturing it; test mode (`POD_LIVE` empty) accepts orders but does not send anything to the printers; if a printer refuses an order after payment the sale is kept and Andrés gets an "ACTION NEEDED" e-mail with the full order; a retried payment is never sent twice; physical items ship inside the EU only.
- **Tests**: `node backend/test.js` runs the whole backend flow offline with faked Google/PayPal/Prodigi/Gelato services.
- **Easy guides:** `START-HERE.html` (open it with a double click: step-by-step set-up of the backend with the code and a Copy button), `HANDOVER.html` / `HANDOVER.es.html`, `backend/SETUP.html`. `python3 tools/make-guides.py` regenerates them from `Code.gs` and the `.md` files.
- **Not yet verified against the real services**: the print-partner order messages were written from the partners' public API descriptions without being able to reach them from the build environment. Run them in each partner's sandbox first (`SETUP.md`, step 3 and 4).

Legal: when prints are enabled the legal pages gain an annex (made-to-order terms, withdrawal rules including the waiver for digital downloads, data passed to PayPal / Google / the print partner). VAT/OSS for prints, merchandise and digital goods is its own topic: see the reminders at the end of `SETUP.md` and ask a tax adviser.

## Gallery views

*Carousel* (default, a 3D curved gallery you walk round by dragging, ← →, the slider or sideways scroll), *Grid* and *List*.
The choice is remembered per visitor. Clicking a painting in the carousel opens the normal flat viewer.
The 10 m panorama is left out of the carousel (it has its own section).

## Collector's Circle (the "Invest" idea)

The admin switch *Features → Collector's Circle* shows a section where supporters can ask to be listed and kept
informed. It takes **no payment and promises no return**. Selling fractional shares of artworks with a payout when the
work sells is very likely a regulated investment offer (prospectus / crowdfunding / licensing rules in the EU and
Colombia), so it is deliberately not part of this site. If Andrés wants to explore that, talk to a lawyer first, or use a licensed platform.

## Contact form

Three ways, from best to simplest (the form uses the first one that is set up):

1. **Own backend (recommended, free, with attachments):** set up `backend/Code.gs` (see `backend/SETUP.md`, step 1: only `OWNER_EMAIL` is needed for this), paste its address in the admin (Prints & merch → Backend address) and publish. The form then has a real "Send" button; the message and the visitor's reference files arrive in Andrés's inbox as one e-mail, with the visitor as *reply-to*. Rate-limited and spam-protected. The privacy policy names Google Apps Script automatically when the backend is on.
2. A form service such as formspree.io: put its URL into `CONFIG.formEndpoint` in `app.js` and enter the provider name in the admin (Shop settings → contact-form provider) so the privacy policy mentions it.
3. Nothing set up: the form opens the visitor's e-mail app with the message pre-filled (and has copy buttons as a fallback).

**Reference files (commission form).** Visitors can add up to 5 images/PDFs (10 MB each) and a reference link.
A web page *cannot* attach files to a `mailto:` e-mail, so the files need a backend:
with the **own backend**, images are shrunk in the browser (max 1800 px) and sent with the message (max 6 files, 12 MB in total) and arrive as real attachments;
with `CONFIG.formEndpoint` set, the files are sent as a multipart upload (check that your form
provider accepts file uploads, some only on paid plans, and add its limits to the caps in `REF` in `app.js` if lower);
with neither, the visitor sees a list of the files to attach to the e-mail that opens. Reference files go to the mail/form
provider, so the privacy policy names it (automatically for the backend, via the admin's provider field for a form service).

## Please confirm with Andrés

- The spelling of his legal name (the shop settings say *Andrés Felipe Marín Franco*), e-mail and Instagram handle.
- The short about text and CV list (taken from the old WordPress site).
- Size order: dimensions are shown as height × width, as on the old site.
- Where he ships from (Berlin = inside the EU, so *VAT included* or the small-business exemption can apply; Bogotá = outside the EU, so choose *shipped from outside the EU*).
- Whether the e-mail address should be public (it is lightly obfuscated against scrapers).

## Credits

Fonts: Fraunces, Inter, IBM Plex Mono (SIL Open Font License), self-hosted. No trackers, no cookies, no third-party scripts.
The only external requests are to the artist's own backend (Google Apps Script) to load the current prices, availability and texts and to send forms and orders,
to Google's image servers (`googleusercontent.com`) for works added through the admin, and to PayPal while a visitor pays. The privacy policy states this
(it is generated from the admin's settings) and has to be reviewed by a lawyer before the first sale.

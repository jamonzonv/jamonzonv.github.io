# Andrés Felipe Marín — portfolio site

A static, build-free portfolio (HTML, CSS and vanilla JS) meant to live at **`marinfranco.github.io`**.
It has the full archive of 95 works, a 10 m "Tiempo Recobrado" panorama with a scale ruler, a true-scale wall view,
a CV (online + PDF), contact / commission / acquire forms (with file attachments), an optional shop with PayPal checkout
for originals, **optional prints / postcards / T-shirts / hoodies / numbered digital editions made to order by print partners**,
an admin page for prices and availability, and EU legal pages. EN / ES / DE, dark and light theme.

```
index.html            the site
legal.html            legal notice, terms, withdrawal, privacy (EN/ES/DE; filled from shop.json)
admin/                shop admin (noindex) – prices, availability, shop & seller settings, prints & merch, publishing
verify.html           checks a numbered digital edition's certificate code
backend/Code.gs       the free Google Apps Script backend (form mail with attachments, print orders); SETUP.md explains it; test.js tests it offline
404.html              not-found page (needs the site at a domain root, see "Hosting")
assets/data/works.js  the archive: titles, years, media, sizes, image names
assets/data/shop.json the ONLY file the admin changes: statuses, prices, shop + seller settings, feature switches
assets/js/            app.js (site), carousel.js (3D gallery view), shop.js (checkout of originals), prints.js (prints & merch), i18n.js (all UI text), legal-*.js
assets/img/works/     thumb/ (900 px) and large/ (2000 px) webp, one pair per work
assets/AndresFelipeMarin-CV.pdf   the downloadable CV
tools/cv-source.html  editable CV; print it to PDF to regenerate the file above
tools/make-print-files.py  prepares the full-resolution images for printing (see "Prints, merchandise")
```

## Hosting (GitHub Pages)

1. Create a **public** repository named exactly `<username>.github.io` under the GitHub account that should own the site
   (the username decides the address: an account called `marinfranco` gives `marinfranco.github.io`).
   If the address differs from `marinfranco.github.io`, update the URLs in the `<head>` of `index.html`: canonical, `og:url`, `og:image`, JSON-LD.
2. Copy the *contents* of this folder (not the folder itself) to the repository root and push to `main`. (`tools/` is only needed for regenerating the CV.)
3. Settings → Pages → Deploy from branch → `main` / root. The site is live after a minute.

`404.html` and the font paths in it use root-absolute URLs, so it works at a domain root (`marinfranco.github.io`),
not under a sub-path such as `jamonzonv.github.io/marinfranco/`. Everything else works in both cases.

## Everyday editing

| I want to… | Do this |
|---|---|
| Change a title, size, year or medium | edit the entry in `assets/data/works.js` |
| Add a work | add two images with the same name to `assets/img/works/thumb/` (900 px wide) and `large/` (2000 px), add an entry to `works.js` |
| Change any wording (all 3 languages) | `assets/js/i18n.js`; the about text and CV list are also in `app.js` (`EXH`, `EDU`) |
| Update the CV | edit `app.js` (`EXH`/`EDU`) for the web version and `tools/cv-source.html` for the PDF (open in Chrome → Print → Save as PDF, A4, margins none, background graphics on → replace `assets/AndresFelipeMarin-CV.pdf`) |
| Change e-mail / Instagram | `CONFIG` at the top of `assets/js/app.js` (`emailParts`, `instagram`), plus the seller e-mail in the admin (Seller & legal) |
| Change the hero slideshow | `CONFIG.heroIds` in `app.js` |

## Shop and admin

Open `https://<site>/admin/`. Every work can be set to *On request*, *Available* (needs a price), *Reserved*, *Sold*,
*Private collection* or *Not for sale*. Changes are saved as a draft in the browser; **Publish** writes
`assets/data/shop.json` to the repository (the site then updates within about a minute).

**Publishing needs a GitHub token** (the admin is a static page, there is no server):
GitHub → Settings → Developer settings → Fine-grained personal access tokens → *Generate new token* →
repository access: only `marinfranco.github.io` → Permissions → **Contents: Read and write**.
Paste it into the admin when asked. It stays in this browser tab (or in the browser if "remember" is ticked, which you should only do on your own private computer) and is
only ever sent to `api.github.com`. Choose a short expiry and share the token with nobody. If `shop.json` was changed elsewhere since you opened the admin, Publish asks before overwriting it. Use **Download shop.json** as a fallback and commit the file by hand.

### When does the "Buy" button actually take money?

Only when *all* of these are filled in on the admin, otherwise "Buy" simply opens the enquiry form:

- PayPal **Client ID** (Shop settings) – from developer.paypal.com → Apps & Credentials → create an app with
  Andrés's *PayPal Business* account. A *Sandbox* Client ID only accepts PayPal's test accounts, so it is safe for trying things out; use the *Live* ID to sell. The Client ID is public; it is not a password. Never paste the Secret anywhere.
- Shipping price inside the EU, and the delivery-time statement.
- Seller address (Impressum) and the VAT mode: *VAT included*, *small-business exemption* (only for businesses established in the EU) or *shipped from outside the EU* (import VAT and duties are then paid by the buyer, and the legal pages say so).
- If the buyer pays return shipping: an estimate of the maximum cost of returning a work (EU law requires it for goods that cannot go by ordinary post, e.g. framed works).
- At least one work marked *Available* with a price.

Payments go straight from the buyer to Andrés's PayPal account; the site never sees card data. Checkout is limited
to shipping addresses inside the EU. Before capturing a payment the page re-reads `shop.json` and compares price,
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

Visitors can order a **fine art print (A5–A0)**, **postcard**, **T-shirt**, **hoodie** or a **numbered digital edition** of any work
Andrés switches on (admin → Works → *Prints* column). The order is paid with PayPal and sent automatically to a
print-on-demand partner (Prodigi for paper, Gelato for garments), which makes and ships it. No stock, no monthly fee:
the customer pays first, then Andrés pays the partner for that one order.

**It needs the free backend** (`backend/Code.gs`, a Google Apps Script web app) because prices and payments must be checked on a server
that visitors cannot tamper with. Step-by-step instructions for a non-technical person: **`backend/SETUP.md`**.
Until the admin's *Prints & merch* checks are all green (backend address, PayPal Client ID, delivery time, seller address,
VAT, return cost, at least one sellable product) the buttons are simply not shown.

- **Admin → Prints & merch**: backend address (+ "Test backend" button), products (price, EU shipping, partner product codes, sizes, colours), numbered-edition size, and the image file for each work.
- **Digital edition** (an "NFT-style" alternative without any blockchain): a numbered high-resolution file plus a PDF certificate, e-mailed at once; the certificate code is checked at `verify.html`. The terms state that it is *not* an NFT, share or investment.
- **Print files**: put the full-resolution images in a folder and run `python3 tools/make-print-files.py <folder> --enable`. It saves sharp JPEGs under hard-to-guess names in `assets/img/works/print/`, tells you the biggest print size each image supports and fills `shop.json`. (The printer needs a public web address, so anybody who knows a file's address can download it. An A0 print needs ≈ 5000 × 7000 px.)
- **Safety**: the server re-prices every order from the published `shop.json`, creates the PayPal order itself and re-checks the amount before capturing it; test mode (`POD_LIVE` empty) accepts orders but does not send anything to the printers; if a printer refuses an order after payment the sale is kept and Andrés gets an "ACTION NEEDED" e-mail with the full order; a retried payment is never sent twice; physical items ship inside the EU only.
- **Tests**: `node backend/test.js` runs the whole backend flow offline with faked Google/PayPal/Prodigi/Gelato services.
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

Fonts: Fraunces, Inter, IBM Plex Mono (SIL Open Font License), self-hosted. No trackers, no cookies, no external requests
until a visitor sends a message through the backend form, starts a PayPal checkout or checks a certificate.

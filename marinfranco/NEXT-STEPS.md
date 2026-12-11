# NEXT-STEPS: where we stopped (for the next Claude session)

Read `CLAUDE.md` first (architecture, data layers, rules). This file is the *state*: what is done, what is open, what is unverified. Last updated 2026-12-11.

## The project in three lines
- A gift for the artist **Andrés Felipe Marín Franco**: portfolio + shop (static HTML/CSS/JS, EN/ES/DE) in `marinfranco/`. The giver is not technical, wants everything free and professional, and buys the domain at the very end.
- Test site: `https://marinfranco.marinfranco1987.workers.dev/` (Cloudflare Workers static assets; the giver uploads `marinfranco-upload.zip` there). Admin: `/admin/`.
- Backend: Google Apps Script web app (`backend/Code.gs`, VERSION 1.2.0). Its public address is already in `assets/data/shop.json` → `settings.backendUrl`. **Changing `Code.gs` means the giver must redeploy it** (Apps Script → Deploy → Manage deployments → New version).

## Done
- Site, admin (works, texts, CV, hero, Seller & legal, Shop settings, Prints & merch), backend (PayPal + Gelato order flow, Drive storage, history, orders ledger), legal pages EN/ES/DE (**need a lawyer's review**), guides (`START-HERE.html`, `HANDOVER*.html`, `backend/SETUP.html`).
- Part 1 of START-HERE finished by the giver: backend deployed, signed in to the admin. (A black admin page in the normal browser window was a cache/extension problem; a private window works.)
- Prints & merch (latest work): products are tables, not text boxes. Per-size prices, colour list, **bulk import** of Gelato product codes (paste many / CSV / TXT / XLSX, `importUids()` in `admin/admin.js`), real product photos with a draggable print frame (`photo` on a product, optional `photo.color`), Save & publish bar with draft recovery, preview banner. Starter products: postcard, print (A3 / 40×60 / A2 / A0), T-shirt Gildan 5000 light-blue, hoodie Tee-Jays 5162 ink, tote natural, mug 11 oz, travel mug 15 oz, numbered digital edition. Apron was dropped on purpose.

## Open (in this order)
1. Giver presses **Save & publish** once and checks that `site-data/` and `history/` appear in the Drive folder `WebMarin-project`.
2. Giver fills **Seller & legal** and **Shop settings** in the admin (the real name/address/VAT are entered there, **never in this public repo**). VAT treatment stays "unset" until a tax advisor decides (Einzelunternehmer im Nebengewerbe, PayPal business account type was discussed).
3. **Part 2 test mode:** script properties `GELATO_KEY`, `GELATO_DRAFT=yes`, `PAYPAL_MODE=sandbox`, `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `POD_LIVE` empty; PayPal sandbox buyer account; press *Test backend*. The PayPal **Client ID** also goes in the admin (Shop settings); the **Secret** only in the script properties.
4. Prices, shipping and "Sell this product" per product, tick the works that offer products, test purchases (sandbox first, then 2–3 real merch orders).
5. Wrap-up: share the Drive folder with Andrés, buy the domain (update `SITE_URL`, no trailing slash), lawyer check of the legal texts.

## Information still needed from the giver
- ~~Gelato price-list file~~ DONE for the Gildan 5000 T-shirt (2026-12-11): the admin importer now reads that CSV (27 colours with colour squares). Colour codes are guessed from the names (unverified). Costs are NOT read: front-only cost 7.39 € white, 8.39–8.49 € coloured, 2XL +0.3, 3XL ~+2, 4XL/5XL ~20 €; shipping 4.19 €. Still wanted: the same file for hoodie, tote, mugs, prints.
- (old) Gelato **price-list file** (the "Download full price list" link on each Gelato product page) or the names of the 27 Gildan 5000 colours, so the T-shirt can offer all colours. The importer reads only the product codes, not the costs (the file layout is unknown).
- Tee-Jays 5162 hoodie sizes and colours, card-pack back design, Gelato calendar template.

## Not built (ideas)
13-picture calendar, two-sided / many-page products (`4-4` codes, calendars, books are refused with a message), Gelato API catalogue import (endpoint shapes unverified), margin helper (sale price vs Gelato cost), auto-mark-sold.

## Unverified (never tested against the real services)
Gelato UIDs and size fragments (`2xl`, `3xl` …), Tee-Jays sizes / colour squares / print areas, guessed print areas for tee / hoodie / tote / mugs, real Gelato product photos in the placer, Google `lh3` image serving, real PayPal and Gelato behaviour, Gelato API shapes. Colour squares for colour names the admin does not know are guesses from the words in the name.

## Rules from the giver
- Never ask for or store secrets (Gelato key, PayPal secret, admin key) in chat or in the repo. The artist's e-mail was shared privately: do not put it in the repo or in outside requests.
- The repo is public (GitHub Pages name): no personal data in it. Deliver everything as files for the giver (GitHub is only the working copy).
- Develop on branch `claude/jolly-wozniak-mb5mb2`, open a draft PR, end commits with the attribution trailers of the session.

## How to work on it
- Build the upload zip: `python3 tools/build-deploy.py` → `marinfranco-upload.zip`. Regenerate the guides after doc edits: `python3 tools/make-guides.py`.
- Backend tests: `node backend/test.js` (20 groups).
- Browser tests (Playwright is pre-installed, `NODE_PATH=$(npm root -g)`, serve `marinfranco/` with `python3 -m http.server 8765` started in the same shell call) lived in the old session's scratch folder and are **not in the repo**. Rewrite what you need: admin login, product tables, bulk import (a 27 colours × 8 sizes paste, a CSV, an XLSX), photo colour matching in the shop.
- The sandbox cannot reach Google, PayPal, Gelato or workers.dev. The deployed site can only be checked by the giver.

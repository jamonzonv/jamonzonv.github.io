# NEXT-STEPS: where we stopped (for the next Claude session)

Read `CLAUDE.md` first (architecture, data layers, rules). This file is the *state*: what is done, what is open, what is unverified. Last updated 2026-12-11 (end of session 2).

## The project in three lines
- A gift for the artist **Andrés Felipe Marín Franco**: portfolio + shop (static HTML/CSS/JS, EN/ES/DE) in `marinfranco/`. The giver is not technical, wants everything free and professional, and buys the domain at the very end.
- Test site: `https://marinfranco.marinfranco1987.workers.dev/` (Cloudflare Workers static assets; the giver uploads `marinfranco-upload.zip` there). Admin: `/admin/`.
- Backend: Google Apps Script web app (`backend/Code.gs`, VERSION 1.2.0). Its public address is already in `assets/data/shop.json` → `settings.backendUrl`. **Changing `Code.gs` means the giver must redeploy it** (Apps Script → Deploy → Manage deployments → New version).

## Done
- Site, admin (works, texts, CV, hero, Seller & legal, Shop settings, Prints & merch), backend (PayPal + Gelato order flow, Drive storage, history, orders ledger), legal pages EN/ES/DE (**need a lawyer's review**), guides (`START-HERE.html`, `HANDOVER*.html`, `backend/SETUP.html`).
- Part 1 of START-HERE finished by the giver: backend deployed, signed in to the admin. (A black admin page in the normal browser window was a cache/extension problem; a private window works.)
- Prints & merch (latest work): products are tables, not text boxes. Per-size prices, colour list, **bulk import** of Gelato product codes (paste many / CSV / TXT / XLSX, `importUids()` in `admin/admin.js`), real product photos with a draggable print frame (`photo` on a product, optional `photo.color`), Save & publish bar with draft recovery, preview banner. Starter products: postcard, print (A3 / 40×60 / A2 / A0), T-shirt Gildan 5000 light-blue, hoodie Tee-Jays 5162 ink, tote natural, mug 11 oz, travel mug 15 oz, numbered digital edition. Apron was dropped on purpose.

## Open (in this order) — state at the end of the 2026-12-11 session
Done by the giver: latest zip uploaded (includes the Gelato T-shirt CSV importer); Save & publish works (`site.json` dated 2026-12-11 is in Drive); PayPal sandbox app + Gelato key created and the **script properties are saved** (`PAYPAL_MODE=sandbox`, `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `GELATO_KEY`, `GELATO_DRAFT=yes`, `POD_LIVE` empty). Not yet confirmed by the giver: that the same Client ID is in the admin (Shop settings), that Seller & legal is filled, and that the T-shirt CSV import was run in the admin (expect "26 new colours").
1. Giver: admin → Shop settings → paste the sandbox **Client ID**; fill **Seller & legal**; run the T-shirt CSV import; Save & publish; press **Prints & merch → Test backend** and report the exact message (no keys).
2. Fix whatever Test backend complains about (Gelato key, Client ID/secret mismatch, mode).
3. Prices, EU shipping and "Sell this product" per product (a product needs both before it shows); tick "Prints" on the works that offer products; then sandbox test purchases with the PayPal sandbox buyer (whole artwork and detail); then `POD_LIVE=yes` with `GELATO_DRAFT=yes` and check the draft order in the Gelato dashboard.
4. Wrap-up: share the Drive folder with Andrés, buy the domain (update `SITE_URL`), lawyer check of the legal texts, live PayPal/Gelato switch (see backend/SETUP.md).

## Ideas agreed in principle, not built yet
- **Ready-made product previews on every work page** (a row of T-shirt / hoodie / mug / tote / print with the artwork already placed; click opens that product; whole picture by default, detail cutting stays optional; no per-work setup; per-work switch-off). Question left open to the giver: does "logo" mean the artwork or a logo of their own (which products, where)? Real-looking previews need a plain front photo of each product uploaded in the admin (Prints & merch → Product photo).
- Margin helper using the Gelato costs. T-shirt Gildan 5000 front-only cost (from the giver's CSV): white 7.39 €, coloured 8.39–8.49 €, 2XL +0.30, 3XL about +2, 4XL/5XL about 20 € (skip or price high); shipping 4.19 €; sleeves/neck labels cost extra. Colour codes in the importer are guessed from the names (only light-blue, white, black known to be right): verify with a Gelato draft order.

## Email handling (changed 2026-12-12)
The artist's address is no longer in the code. The contact section shows the e-mail from the admin (Seller & legal → e-mail) and hides it when empty; `admin.js` default, `shop.json`, backend guide and `tools/cv-source.html` now hold a placeholder (type the real address into the CV source again before regenerating the PDF). It still exists in old git history; erasing that would need a history rewrite.

## Known issue
- The giver once saw a completely black page in normal Chrome and Firefox (incognito fine; admin had the same earlier). It later worked by itself. Not reproduced: a clean browser and a deliberately broken cached copy both render all 95 works. If it returns: ask them to hard-refresh (Ctrl+Shift+R), clear site data, disable dark-mode extensions, and say whether it is the site or `/admin/`; consider making app.js forget a broken `afm-site` / `afm-draft` copy in localStorage and show a visible error.

## Information still needed from the giver
- The same Gelato price-list CSV for the hoodie, tote, both mugs, prints and postcard (costs + codes); plain front product photos; answer on "logo".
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

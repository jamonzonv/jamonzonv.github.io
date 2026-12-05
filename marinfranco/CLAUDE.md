# CLAUDE.md — guide for working on this website

This is the portfolio and shop website of the artist **Andrés Felipe Marín (Franco)**. The person you are talking to is Andrés or someone helping him; **assume he is not a programmer**. Explain in plain language what you change and why, in the language he writes to you (English, Spanish or German). Keep changes small, tell him which files you touched, and never make a change he did not ask for.

## What this project is

- A **static website**: plain HTML, CSS and JavaScript. **No build step, no frameworks, no npm packages.** Keep it that way.
- Three languages (EN / ES / DE), dark and light theme, mobile first, accessible (keyboard, screen readers, reduced motion).
- No trackers, no cookies, no third-party scripts. The only external requests are to Andrés's own backend (a free Google Apps Script web app), to Google Drive image servers (works added through the admin), and to PayPal while a visitor pays. Do not add others (fonts are self-hosted). Any new external request changes the privacy policy: ask first.
- A free **backend** (`backend/Code.gs`, Google Apps Script) does everything that needs a server: it stores the data edited in the admin, sends the contact form mail, prices and takes print-on-demand orders with PayPal.

## Map of the folder

```
index.html               the site (one page: hero, work, pano, about, CV, shop, contact; #/work/<id> opens the viewer)
legal.html, verify.html  legal pages (generated from the seller data), certificate check for numbered digital editions
404.html
assets/css/style.css     all styles; colours, spacing, fonts are CSS variables at the top
assets/js/app.js         the site: works grid/list/carousel, viewer, hero, CV, contact form, shop section; applyData() merges live data
assets/js/carousel.js    3D carousel view         assets/js/shop.js    PayPal checkout for originals
assets/js/prints.js      "Create a product" dialog (products, whole artwork or a detail cut in the browser, PayPal)    assets/js/i18n.js    EVERY visible text in EN/ES/DE (flat keys)
assets/js/legal*.js      legal texts + renderer
assets/data/works.js     the catalogue (window.WORKS), newest first: id, title, year, cat, medium, family, r, c, wcm, hcm, status, price …
assets/data/site-defaults.js   default home slideshow (HERO_DEFAULT) and CV lists (CV_DEFAULT)
assets/data/shop.json    a SNAPSHOT of the admin data (see "Where content lives"); tools/build-deploy.py --bake refreshes it
assets/img/works/thumb|large/<id>.webp   900 px and 2000 px pictures, one pair per work in works.js
admin/                   the admin page (admin.js core + shop panels, admin-content.js works/texts/CV/Ask Claude/backups)
backend/Code.gs          the backend; backend/SETUP.md explains it; backend/test.js tests it offline (node backend/test.js)
tools/add-work.py        add a work from a photo      tools/build-deploy.py   check the site and build the upload zip
tools/make-print-files.py, tools/cv-source.html (the CV as a printable page → PDF in assets/)
```

## Where content lives (important)

There are two layers, and the second one wins:

1. **Files in this folder**: `works.js` (works), `i18n.js` (texts), `site-defaults.js` (home slideshow, CV), `shop.json` (snapshot).
2. **Live data edited in the admin page** (`/admin/`), stored by the backend in Google Drive (`WebMarin/site-data/site.json`, with history). It contains: `items` (status, price, shipping, prints, print files per work id), `works.added` (works added in the admin; their photos are in Drive: `img.drive` = Drive file id), `works.edits` (changed fields of shipped works), `works.hidden` (ids switched off), `texts.{en,es,de}` (overrides of i18n keys), `cv` (replacement lists), `hero.ids`, `settings`, `seller`, `features`, `pod` (prints & merch products), `rev`. The site loads layer 1, then the cached copy, then the live copy, and `applyData()` in `app.js` applies it.

Rules of thumb:
- Texts, CV entries, prices, availability, adding/hiding a work and the home slideshow are **admin jobs**. If Andrés asks for one of these, tell him which admin tab does it (Works / Texts / CV). Change the files only when he insists or when the change is structural (new sections, new text keys, new languages, new fields).
- You **cannot see or change the live data** from this folder. If you change `works.js` or `i18n.js`, remember that an admin override of the same item hides your change. When debugging "my change does not show", check the admin Texts / Works first.
- Never commit or write secrets (PayPal secret, API keys, the admin key) anywhere. The admin key is only in the Apps Script properties and in Andrés's password manager.

## Everyday tasks

- **Add a work** (shipped in files): `python3 tools/add-work.py photo.jpg --title "…" --year 2026 --medium oil_canvas --size 50x70 [--status nfs|inquire|available --price 800] [--originals <folder>]`. It writes thumb/large webp and the entry at the top of `works.js`. Media keys live in `i18n.js` as `medium.<key>`; a new medium needs a name in all three languages first.
- **Change a text**: find the key in `assets/js/i18n.js`, change EN, ES and DE together. Keep `{placeholders}` (`{year}`, `{n}` …) exactly. If you translate for Andrés, show him the translations first.
- **CV**: `assets/data/site-defaults.js` (`CV_DEFAULT.exh`, newest first; `what` and `kind` are keys `cv.what.*` / `cv.kind.*`); the printable CV is `tools/cv-source.html` → print to PDF → `assets/AndresFelipeMarin-CV.pdf`.
- **Look and feel**: `assets/css/style.css`. Test narrow (390 px) and wide (1440 px) windows, both themes, and `prefers-reduced-motion`.
- **New feature**: describe the plan, cost and risks in plain language first and wait for his OK. Prefer small, dependency-free code in the style of the existing files (2-space indent, `'use strict'`, `el()` helper for DOM, text via `t('key')` and `textContent`, never `innerHTML` with data).
- **Prices / sold**: status values are `inquire` (on request), `available` (needs a price; shows Buy), `reserved`, `sold`, `collection`, `nfs` (not for sale). Normally set in the admin.

## Test before you hand back

- Run the site locally: `python3 -m http.server 8000` in this folder, open <http://localhost:8000>. Check the browser console is clean.
- After editing `works.js`, `i18n.js` or any JS: `python3 tools/build-deploy.py` runs the checks (valid JSON/JS, every work has images, ES/DE have every EN text) and builds the package.
- After editing `backend/Code.gs` (only if asked): `node backend/test.js` must pass. The backend must then be redeployed by hand (Apps Script → Deploy → Manage deployments → New version), which you cannot do: tell him.
- If a Playwright/Chromium is available, drive the page and look at screenshots; otherwise describe what you verified and what you could not.

## Publishing

`python3 tools/build-deploy.py` creates `dist/` and `marinfranco-upload.zip` (only public files: no backend code, tools, notes or print originals). Andrés uploads the zip to the host (Cloudflare: Workers & Pages → the project → upload; Netlify: drop onto the Deploy page). `--bake` first copies the live admin data into `assets/data/shop.json`. `--backend <Web app URL>` writes the backend address into `shop.json` (`settings.backendUrl`): the public site finds its backend only there, so it must be set once before the first upload (it is public, not a secret). Admin-page changes need **no** upload: they are live when he presses Publish.

## Guardrails

- Do not change `backend/Code.gs`, the `admin/` folder, `legal-data.js` or the legal wording unless he explicitly asks. Legal texts need a lawyer's review; say so.
- Do not remove or weaken: the price re-check before payment, the EU-only shipping check, the withdrawal/terms consent in checkout (including the extra consent for a customer-chosen detail), the validation of the detail image in the backend (JPEG, shape of the print area, minimum dpi, size), the honeypot and rate limits.
- Do not put prints or originals into the website folder (`assets/img/works/print/` is excluded from the package): the originals live in the shared Drive folder `originals/`, named `<work id>.<ext>`.
- Image URLs of admin-added works come from `imgUrl()` in `app.js` / `imgSrc()` in `admin/admin.js` (Google Drive `lh3.googleusercontent.com/d/<id>=w<size>`); if pictures of new works ever stop showing, those two functions are the place to look.
- Keep everything free and in English in code comments. Do not add analytics, ads, cookies banners that are not needed, or CDNs.
- Be honest about what you could not test (PayPal, print partners and Google Drive cannot be reached from a normal Claude session).

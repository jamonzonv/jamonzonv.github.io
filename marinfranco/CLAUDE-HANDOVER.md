# Andrés Felipe Marín: website & shop. Handover for a Claude session

*Written 2026-12-14. At the start of a Claude session say: "Read CLAUDE-HANDOVER.md, then help me with …".*

---

## For you (the person reading this)

This is your website: a portfolio and shop in English, Spanish and German. You can change it yourself, or with the help of Claude, without being a programmer.

- **Website:** https://marinfranco.marinfranco1987.workers.dev/
- **Admin page:** the same address + `/admin/` (you sign in with the admin password).
- **Most everyday things need no Claude and no files**: texts, prices, availability, adding or hiding works, the CV, the home slideshow, products and prices of prints & merch, orders, invoices and bookkeeping are all done in the admin page. Press **Save & publish** and the website changes within a minute.
- **Claude is for:** new features, changes to the design, problems ("this does not work"), and explanations ("how does X work?", "where do I find Y?").

### How to start a Claude session on the website code

The whole website (code, pictures, backend code, helper tools) is in the folder **`marinfranco`** in this Google Drive, under **My Drive / Meine Ablage**. On a Windows computer with *Google Drive for desktop* it is at **`I:\Meine Ablage\marinfranco`** (the drive letter can differ). This file is in that folder too, as `CLAUDE-HANDOVER.md`. No GitHub account is needed.

1. **Once:** install the **Claude desktop app** (claude.ai/download; Claude Code needs a Pro plan or higher) and **Python 3** (python.org → Downloads; during the installation tick "Add python.exe to PATH"). Claude can help with this.
2. **Once:** in Google Drive for desktop, right-click the `marinfranco` folder → *Offline access* → *Available offline*, so all files are really on the computer.
3. Open the Claude desktop app → **Code** → choose the folder **`marinfranco`** as the working folder.
4. In your first message write: *"Read CLAUDE-HANDOVER.md, CLAUDE.md and NEXT-STEPS.md, then help me with …"*, in your own language (English, Spanish or German).
5. When Claude has made a change, it builds the file **`marinfranco-upload.zip`** in that folder. Upload it to Cloudflare: Workers & Pages → the project `marinfranco` → upload / deploy a new version.
6. If Claude changed the **backend** (`backend/Code.gs`), you also have to put the new code into Google Apps Script yourself. Claude will tell you when, and the steps are at the end of this file.
7. **Before bigger changes** ask Claude to make a backup copy of the folder (for example `marinfranco-backup-2027-01-10`). Google Drive also keeps older versions of each file for 30 days (right-click a file → *Manage versions*).

**Never paste passwords or keys into the chat** (admin password, PayPal secret, Gelato key). Claude does not need them.

---

## For Claude (read this first)

You are helping **Andrés Felipe Marín (Franco)**, the artist, or a friend of his. **Assume he is not a programmer.** Explain in plain language, in the language he writes in (EN / ES / DE), keep changes small, say which files you touched, and do not make changes he did not ask for. Prefer giving him files to upload over asking him to use git or GitHub.

### Start here
1. Your working folder **is** the project (`marinfranco`, the folder that holds `index.html`, `CLAUDE.md`, `NEXT-STEPS.md`). It lives in Google Drive (synced to the computer); it is **not a git repository**: there is no history to fall back on. Before larger changes make a copy of the folder, and never delete files you did not create. Ignore the git/commit/branch parts of the other guides.
2. The folder is a copy, taken on 2026-12-14, of the GitHub repository `jamonzonv/jamonzonv.github.io` (folder `marinfranco/`, branch `claude/jolly-wozniak-mb5mb2`), which belongs to the person who built the site. From now on, this Drive folder is the one in use; the GitHub copy is not kept up to date.
3. Read **`CLAUDE.md`** (architecture, rules, guardrails) and **`NEXT-STEPS.md`** (what is done, open and unverified) before changing anything.
4. Tools: Python 3 (for `tools/*.py`; `tools/add-work.py` also needs Pillow: `pip install pillow`), Node.js only for `node backend/test.js` (optional, install if a backend change is asked for). On Windows use `python` / `py` instead of `python3`. Run the local preview with `python -m http.server 8000` in this folder.

### What the project is
- A **static website** (plain HTML/CSS/JS, no build step, no frameworks, no npm). EN/ES/DE, dark/light theme, mobile first, accessible. No trackers, cookies or third-party scripts.
- Hosted on **Cloudflare Workers** (static assets): `https://marinfranco.marinfranco1987.workers.dev/`. Deploy = upload `marinfranco-upload.zip`, built by `python3 tools/build-deploy.py`.
- A free **backend**, `backend/Code.gs` (Google Apps Script web app, **version 1.4.0**). It stores the admin data in Google Drive, sends the contact form, prices and takes shop orders with **PayPal**, sends print-on-demand orders to **Gelato**, makes **invoices** (PDF), keeps an **order spreadsheet** (ledger) and a **bookkeeping** sheet. Tests run offline: `node backend/test.js` (all groups must pass).
- **Two layers of content**: the files (`assets/data/works.js`, `assets/js/i18n.js`, `assets/data/site-defaults.js`, `assets/data/shop.json`), and on top of them the **live data edited in the admin** (stored in Drive, wins over the files). You cannot see the live data from the repository. If "my change does not show", an admin override is the first suspect. Public read-only: `GET <backend URL>?action=site` and `?action=health` (the backend URL is in `assets/data/shop.json` → `settings.backendUrl`).

### State on 2026-12-14 (end of the build sessions)
- **Working and tested end to end with a PayPal sandbox purchase:** checkout → PayPal (sandbox) → backend capture → Gelato **draft** order → order e-mail with invoice PDF to the buyer and to Andrés → invoice saved in Drive (`<backend main folder>/invoices/2026/`) → order visible in Admin → Orders.
- **Script properties** in Apps Script (names only; never ask for the values): `PAYPAL_MODE=sandbox`, `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `GELATO_KEY`, `GELATO_DRAFT=yes` (Gelato receives drafts only: nothing is printed until a draft is confirmed in the Gelato dashboard), `POD_LIVE=yes` (orders are sent to Gelato at all), `OWNER_EMAIL`, `DRIVE_FOLDER_ID`, `SITE_URL`, `ADMIN_KEY` (the admin password), `LEDGER_ID`, `inv_<year>` (invoice counter: never edit).
- The **deployed** backend is the first 1.4.0. The repository's `Code.gs` is a little newer (still 1.4.0): it reads the switches leniently ("Yes", "on", spaces), trims the PayPal keys and says why PayPal refused a sign-in. Deploying it is optional (see "Updating the backend").
- Shop products (admin → Prints & merch): fine art print portrait + landscape, two-sided pack of 10 postcards, T-shirt (Gildan 5000, DTF), hoodie (Tee Jays 5162, DTF), tote, mug 11 oz, water bottle, numbered digital edition. Originals are sold through `assets/js/shop.js`, which uses client-side PayPal capture: those sales are **not** in the order ledger and must be added in Bookkeeping by hand.

### Going live (real money): still to do
1. PayPal: create the **Live** app at developer.paypal.com (Apps & Credentials → **Live**), put its Client ID + Secret into the script properties and the Client ID into admin → Shop settings, set `PAYPAL_MODE=live`.
2. Gelato: after a few checked draft orders, set `GELATO_DRAFT=no`, so orders are printed and charged to the Gelato account automatically.
3. Legal texts (`legal.html`, generated from Seller & legal) and the invoice wording should be checked by a lawyer / tax advisor. Claude must not present them as legal or tax advice.
4. Optional: own domain (about 10–15 €/year), or the free `marinfranco.pages.dev` (Cloudflare Pages). After any address change: update script property `SITE_URL` and the site files (ask Claude).

### Still unverified (see NEXT-STEPS.md)
Gelato: the `_hor` postcard code, whether one design is printed on all 10 cards, the hoodie print area and some colour codes, and where exactly the v4 order answer puts tracking and receipts (`gelatoInfo_` reads several places). Invoice PDF layout looks right in tests; check a real one.

### Rules (from the owner and the project)
- Never ask for, write or commit secrets (PayPal secret, Gelato key, admin password). Never put personal data (e-mail addresses, home address) into the repository: it is public.
- No analytics, ads, CDNs, cookies, or new external services without asking (any new one changes the privacy policy).
- Do not weaken: the price re-check before payment, the EU-only shipping check, the consents in checkout, the validation of customer-chosen details, the honeypot and rate limits.
- Do not touch `backend/Code.gs`, `admin/`, the legal texts or `legal-data.js` unless asked.
- Be honest about what could not be tested (PayPal, Gelato and Google Drive cannot be reached from a Claude session; the backend's public `?action=health` can).
- After code changes: `python3 tools/build-deploy.py` (checks + zip), and for backend changes `node backend/test.js` and then `python3 tools/make-guides.py` (puts the new Code.gs into `START-HERE.html`, from where it is copied).

---

## Updating the backend (when Claude changed `backend/Code.gs`)

1. Open **`START-HERE.html`** in the `marinfranco` folder (double-click it; Claude refreshes it with `tools/make-guides.py` after a backend change) and copy the backend code.
2. Go to script.google.com → the project → `Code.gs` → select everything → delete → paste → **Save** (💾).
3. **Deploy → Manage deployments** (not "New deployment") → select the active deployment → click the **pencil ✏** → Version: **New version** → **Deploy**. The web app address stays the same.
4. Tell Claude "deployed": it can check the version at `<backend URL>?action=health`.

Script properties (settings like `POD_LIVE`) work immediately after **Save script properties**; they need no deploy.

## Where things are in Google Drive
In the backend's main folder (the one `DRIVE_FOLDER_ID` points to): `site-data` (the admin data and its history), `invoices/<year>` (invoice PDFs), `bookkeeping/<year>` (uploaded receipts), `cutouts` (customer-chosen details and postcard backs), `originals` (print files, named `<work id>.<ext>`), and the order spreadsheet with the sheets for orders and "Bookkeeping". Keep invoices and receipts for the legal retention period (8–10 years in Germany).

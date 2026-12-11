# Backend setup: admin, contact form, prints, merchandise and digital editions

The website itself is static (plain files on any free host). A small free **backend** behind it does everything that needs a server:

1. **The admin**: Andrés signs in with a key and changes works, prices, availability, texts, the CV and the shop settings. The changes are stored by the backend and go live **the moment he presses Publish**. No GitHub, no tokens, no uploads of files.
2. **The contact / commission form with attachments** (a visitor's reference images arrive in Andrés's inbox).
3. **Create a product** (prints, postcards, T-shirts, hoodies, tote bags, mugs and numbered digital editions): a visitor opens a work, picks a product, chooses the **whole artwork or a detail** they cut out themselves, sees the price and pays. The order is priced on the server, paid with PayPal, then sent automatically to a print-on-demand partner (the detail image is cut in the visitor's browser and checked by the backend).

Instead of renting a server we use **Google Apps Script**: a small program that lives in a Google account, runs for free, can send e-mail (with attachments), keep files in Google Drive, call other services and keep a spreadsheet. The file is `backend/Code.gs`. You paste it in once.

> **Everything except the admin is optional.** Without a payment setup the shop section simply asks visitors to enquire; the Prints & merch button stays hidden until all the checks in the admin are green.

---

## What it costs

| Part | Cost |
|---|---|
| Website hosting (Cloudflare, Netlify …) | free |
| Google Apps Script + Drive (the backend and its storage) | free (consumer Gmail limit: about 100 e-mails a day, 15 GB of Drive) |
| PayPal | a fee on every sale that is paid to Andrés (percentage + fixed fee, check PayPal's current rates). Nothing if nobody buys. |
| Print partner (Gelato; Prodigi is an optional alternative for paper) | no monthly fee. For every order Andrés pays the partner the production + shipping price. The customer pays Andrés through PayPal first. **The price on the website must cover: partner price + partner shipping + PayPal fee + VAT (if any) + Andrés's margin.** |
| A domain name (optional, recommended at the end) | about 10–21 € a year |

So the fixed cost is **0 €** (plus the domain); you only pay per order, and each order is paid for by the customer first.

---

## What Andrés needs

- A **Google account** (free Gmail is fine). The backend runs inside it, and the e-mails to Andrés and to buyers are sent from it. Orders and messages can be delivered to any other address (for example the Hotmail one): that is the `OWNER_EMAIL` setting.
- A **Google Drive folder** that Andrés can open too (for example `WebMarin`, shared with his own Google address). The backend keeps its files in it: the published data, the version history, the photos uploaded in the admin and the **high-quality originals** (see "Originals" below).
- A **PayPal Business account** (free) to receive the money.
- A free **Gelato** account (prints, postcards, T-shirts, hoodies, tote bags, mugs: Gelato makes the paper products too, so one partner is enough). A Prodigi account is optional, only if you prefer it for paper.

---

## Step 1: put the backend online (15 minutes)

1. Open <https://script.google.com> signed in to the Google account from above → **New project**. Name it `marinfranco-backend`.
2. Delete the little sample code in the editor. Open `backend/Code.gs`, copy **all** of it and paste it in. Save (disk icon).
3. **The Drive folder.** In Google Drive open (or create) the folder, e.g. `WebMarin`. Open it and look at the address bar: `https://drive.google.com/drive/folders/`**`1AbC…xyz`**. The long part after `folders/` is the folder ID. (If the folder is on your PC as `G:\Meine Ablage\WebMarin`, it is the same folder.) The backend will create six folders **inside** it and touch nothing else:
   `site-data` (the live data), `history` (the last 40 versions), `uploads` (photos added in the admin), `originals` (full-quality files), `masters` (a sharp 4000 px copy of each work, used for details, made by the admin) and `cutouts` (the details customers chose; unpaid ones are deleted after 3 days).
4. Left menu → **Project settings** (gear) → *Script properties* → **Add script property**. Add these (names must be exact):

   | Name | Value | Needed for |
   |---|---|---|
   | `OWNER_EMAIL` | where messages and orders should arrive, e.g. `andresfelipe_marin@hotmail.com` | everything |
   | `DRIVE_FOLDER_ID` | the folder ID from step 3 | admin, originals |
   | `SITE_URL` | the website address **without** a trailing slash, e.g. `https://marinfranco.com` (used in e-mails and certificate links) | e-mails |
   | `PAYPAL_MODE` | `sandbox` (testing) or `live` | prints |
   | `PAYPAL_CLIENT_ID` | the PayPal app's Client ID (the same one that is in the admin, same mode) | prints |
   | `PAYPAL_SECRET` | the PayPal app's **Secret** (never goes anywhere else) | prints |
   | `PRODIGI_KEY` | *optional*: API key from the Prodigi dashboard (only if a product uses Prodigi) | prints / postcards |
   | `PRODIGI_SANDBOX` | *optional*: `yes` while testing, `no` for real orders | prints / postcards |
   | `GELATO_KEY` | API key from the Gelato dashboard | all products |
   | `GELATO_DRAFT` | `yes` = Gelato only creates a *draft* order (nothing is produced), `no` = real order | all products |
   | `POD_LIVE` | leave **empty** until everything is tested. `yes` = orders are really sent to the printer | go-live switch |

   (`ADMIN_KEY` is created in the next step; you do not type it yourself.)
5. **The admin key.** In the editor, choose the function **`makeAdminKey`** in the drop-down above the code and press **Run**. Google asks for permission (see step 7 for the warning, it is the same). Open **Execution log** (bottom): it shows `Your admin key (copy it now …): …`. Copy the key, keep it in a password manager. This is the password for the admin page. It is also stored as the script property `ADMIN_KEY`; it can be replaced any time (delete the property, run `makeAdminKey` again).
6. **Deploy** (top right) → **New deployment** → gear icon → type **Web app**.
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - **Deploy**.
7. Google asks for permission: **Review permissions** → pick the account → "Google hasn't verified this app" → **Advanced** → **Go to marinfranco-backend (unsafe)** → **Allow**. (This warning is normal for your own scripts; it is your own program in your own account. It wants to send e-mail, read and write the Drive folder, call PayPal/printers and keep the order spreadsheet.)
8. Copy the **Web app URL** (it ends in `/exec`).
9. **Tell the website where its backend is (once).** The public pages find the backend through the website's own file `assets/data/shop.json`. Open that file in Notepad and paste the Web app URL between the quotes in the line `"backendUrl": ""`, save, put the website into a zip again (the files themselves, with `index.html` at the top level, not inside another folder) and upload it as before. (With Python: `python3 tools/build-deploy.py --backend <URL>` does the editing and builds `marinfranco-upload.zip`.) Without this step the website works as a plain portfolio but shows no prices from the admin and the shop stays off.
10. Open the website's **/admin/** page, paste the URL into *Backend address* if it is not filled in already, enter the admin key, tick *Stay signed in on this device* only on your own computer. In **Backups** you will see the backend version and "Drive folder: set · Admin key: set".

> **Changing `Code.gs` later:** paste the new code, then **Deploy → Manage deployments → pencil → Version: New version → Deploy**. The URL stays the same. If the new code uses a new Google permission, run any function once in the editor to grant it.

### How the admin and its storage work

- The admin keeps **one data document** (prices, availability, shop and seller settings, prints & merch products, texts, new and edited works, hidden works, the CV, the home slideshow). **Publish** saves it in `WebMarin/site-data/site.json`. The website asks the backend for it (`?action=site`), keeps a copy in the visitor's browser, and shows changes within seconds.
- **History:** every Publish keeps the previous version in `history` (the last 40). Admin → **Backups** restores any of them; restoring creates a new version, so it can be undone too.
- **Two people at once:** if someone else published after you opened the page, the admin warns before overwriting.
- **Photos** added in the admin are shrunk in the browser (2400 px), saved in `uploads` and shared as "anyone with the link" (they are shown on the website). The site loads them as `https://lh3.googleusercontent.com/d/<file id>=w800` (thumbnail) / `=w2000` (large). *Please check once that a newly added work shows its picture; if Google ever changes this address scheme, only the function `imgUrl` in `assets/js/app.js` and `imgSrc` in `admin/admin.js` need to change.*
- **Safety of the key:** 10 wrong keys in 15 minutes lock the admin for 15 minutes (a wrong key also costs a one-second delay). The key is compared in constant time and is never stored in the browser unless "stay signed in" is ticked. Anyone with the key can change the website, so treat it like a bank password.
- **Optional speed-up:** `python3 tools/build-deploy.py --bake` copies the live data into the package, so the page also shows everything instantly when the backend is slow to wake up.

---

## Step 2: PayPal (sandbox first)

1. <https://developer.paypal.com> → log in with the PayPal Business account → **Apps & Credentials** → switch to **Sandbox** → **Create App** (type *Merchant*). Copy **Client ID** and **Secret**.
2. Admin → **Shop settings** → *PayPal Client ID* = the sandbox Client ID. Script property `PAYPAL_CLIENT_ID` = the same, `PAYPAL_SECRET` = the secret, `PAYPAL_MODE` = `sandbox`.
3. Admin → **Prints & merch** → **Test backend** must say "PayPal Client ID matches the backend".
4. Later, to sell for real: do the same with the **Live** tab, set `PAYPAL_MODE` = `live`, and publish the live Client ID in the admin. (A sandbox ID with a live secret, or the other way round, fails; the admin test warns about it.)

PayPal's *sandbox* gives you fake buyer accounts (Dashboard → Testing tools → Sandbox accounts). Use one to pay for a test order.

---

## Step 3: print partners

> ⚠️ **Verify this part in each partner's sandbox before you go live.** The order messages in `Code.gs` follow the public APIs of Prodigi (v4) and Gelato (v4) as they were known when this was written, but they could not be run against the real services during development (no access from the build environment). A field that changed or that I remembered wrongly shows up as an "ACTION NEEDED" e-mail when the partner refuses the order; the customer's payment is never lost (see "Safety" below).

### Prodigi (optional alternative for fine art prints and postcards)
Skip this section if Gelato makes your paper products too (the admin's starter products already use Gelato for all of them).
1. Create an account at prodigi.com. Dashboard → **API** → copy the **sandbox** key (and later the live key). Put the sandbox key in `PRODIGI_KEY`, `PRODIGI_SANDBOX` = `yes`.
2. Find the product codes (**SKU**) in Prodigi's product catalogue / SKU list (fine art prints and greeting cards/postcards come in fixed sizes; choose the paper you like). In the admin → Prints & merch, write the SKU in *Product code template*, using `{size}` where the size changes, e.g. `GLOBAL-FAP-{size}`. If the codes do not follow a pattern, put the exact code for each size on its line of the *Sizes* box (sixth column).
3. Prodigi shipping is charged to you per order; look at the price for a sample order in the dashboard and put your selling price + shipping accordingly.

### Gelato (all products: prints, postcards, T-shirts, hoodies, tote bags, mugs)
1. Create an account at gelato.com → API → create a key. Put it in `GELATO_KEY` (script properties only, never anywhere else). Keep `GELATO_DRAFT` = `yes` while testing.
2. Find the **product UID** of the print, postcard, T-shirt, hoodie, tote bag or mug you want in Gelato's product catalogue (dashboard sidebar → *Product catalog* → open the product; the UID is on the product page, and Gelato's API can list them too). Pick only a few top products; each product is one line in the admin → Prints & merch. **The starter products in the admin carry guessed print areas: replace them with the real values from Gelato's product page.** UIDs contain size and colour, so write the template with `{size}` and `{color}`, and the *Sizes and prices* / *Colours* tables translate them (the *Gelato code* column is the exact fragment Gelato expects for that size/colour; the admin fills it in when you paste Gelato codes).
3. **The starter products already contain the codes the artist chose** (T-shirt Gildan 5000 light blue, hoodie Tee-Jays 5162 premium ink, prints A3 / 40 × 60 cm / A2 / A0 and postcard 13 × 18 cm on 200 gsm uncoated paper, mug 11 oz, travel mug 15 oz, tote bag natural); sizes use Gelato's own fragments (`s`, `m`, `l`, `xl`, `2xl`, `a3`, `a2`, `a0` …), and the print areas are first guesses. **To add products:** admin → Prints & merch → bottom of the product list → *Add products from Gelato* → paste one Product UID, many of them (one per line) or choose a file (CSV, text or Excel, e.g. Gelato's *Download full price list*) → Add products. The admin finds every Gelato code in the text, groups them per product, and fills in the kind, the sizes (T-shirts: S … 5XL), the colours (name, Gelato code and an approximate colour square for the picture in the shop) and a first guess of the print area; flat prints get their paper size and dimensions. You then only type the price of each size (*Sizes and prices* table; *Same price for every size* fills them all) and the shipping, and remove with ✕ the sizes and colours you do not want to sell. A second product of the same kind from another maker is named after the maker (e.g. *T-shirt · Gildan 64000*). Anything the admin does not recognise becomes a plain product to complete by hand. The price-list **costs** are not read (their layout is not known); only the product codes are. **Not supported yet:** products that print on both sides or on many pages (card packs with `4-4`, wall calendars, books); the admin refuses their UIDs with a clear message.
4. Gelato prints exactly the one image file it receives for the product's print area: it does not crop. For the **whole artwork** that file is the work's original (or an `apparelFile` set in the admin). For a **detail** the customer chose, the website cuts it from the picture in their browser and the backend stores it (`cutouts/`), checks its shape against the print area and its sharpness, and hands that file to Gelato instead. Check the result in Gelato's draft order preview.
5. **Print area (cm)** is set per product in the admin (*Print area: width / height*). It gives the frame its shape and the backend its sharpness check (at least 90 dpi at the print area). For paper products (prints, postcards) the chosen paper size is used instead. Tick *Customers may choose a detail* on every product where details make sense.

### Details chosen by customers: the sharp "detail picture"
The website only has a 2000 px picture of each work. A detail cut from that is soft on a big product, so the admin makes a second, sharper copy:

- When Andrés uploads the **high-quality original** of a work (add/edit a work, or Prints & merch → *Upload the sharp file…*), the admin also makes a **4096 px JPEG** (the "detail picture") in `WebMarin/masters/<work id>.jpg`. The Prints & merch table shows *Detail picture ready* (green) or *No detail picture yet* (amber). Without it customers can still choose details, but only as sharp as the website picture allows (the quality line under the frame tells them).
- If a detail would be too soft for the chosen product or size, it is not offered; the customer can still order the whole artwork.
- Files copied into `originals/` by hand do **not** create a detail picture: upload the file through the admin once.


### Originals: where the high-quality images live
The printer needs a large, sharp file (an A0 print needs about 5000 × 7000 px; A2 about 2500 × 3500 px). The website only carries small web versions. The full-quality originals live in your Drive folder:

- Put the original of each work in `WebMarin/originals/` and **name it exactly like the work**: `bahia-solano.jpg`, `cerro-mecana.tif` … (the admin shows the exact file name for every work: Prints & merch → *Original in Drive*, and in the add/edit dialog of a work). Any extension works (jpg, png, tif, webp); capital letters do not matter.
- Or upload it in the admin (add/edit a work → *High-quality original*, up to about 20 MB; larger files: copy them into the folder yourself from your computer, e.g. `G:\Meine Ablage\WebMarin\originals`).
- When an order arrives, the backend makes **that one file** downloadable by link (an unguessable address) and hands it to the printer; a numbered digital edition e-mails the same file to the buyer. Files that never sold are never public.
- The *Original and detail picture* column in Prints & merch shows green (found) / red (missing) for every work that offers prints, and whether its detail picture exists. **A work that offers prints without an original cannot be fulfilled.** The two address fields next to it are only for special cases and win over the original.
- Drive may show a "can't scan for viruses" page for files over about 25 MB. The address the backend gives the printer includes `confirm=t` to skip that page, which is the usual trick, but it is **not verified** against the real partners: this is exactly what the first live test order checks (Step 4). If a printer cannot fetch a huge file, use a smaller JPEG (quality 85–90) for that work.

---

## Step 4: test, then go live

1. In the admin → **Prints & merch**: fill the product table (prices, EU shipping, SKUs), the delivery-time statement, tick **Offer prints & merchandise**, tick the works that should offer prints (Works tab → *Prints* column), put their originals in `originals`, and **Publish**. All the pills in the status card must be green.
2. Open the site → a work → **Create a product** → pick a product → pay with a *sandbox* PayPal buyer. Do it once with *The whole artwork* and once with *A detail I choose*: in the dry-run e-mail the detail order says "Design: a DETAIL chosen by the customer" and the image sits in `WebMarin/cutouts/` as `paid-<order>.jpg`.
3. You should receive (a) an e-mail "Shop order … — dry-run" at `OWNER_EMAIL` and (b) a confirmation e-mail at the buyer's address. With `POD_LIVE` empty **nothing is sent to the printer**; the e-mail tells you so and shows the print-file address. A new row appears in the spreadsheet *Marín Franco — shop orders* (created automatically in the Google Drive of the account).
4. Set `POD_LIVE` = `yes`, keep `GELATO_DRAFT` = `yes` (and `PRODIGI_SANDBOX` = `yes` if you use Prodigi), and place another test order. Open the partner's dashboard: the order should be there, with the right file. Fix any field the partner complains about (the e-mail to Andrés includes the full order that was sent).

### The real test: buying 2–3 items yourself with real money

Do this when step 4 works. It proves PayPal live, the printers and the shipping end to end, and it is cheap if you pick the right items.

1. **Two PayPal accounts.** You cannot pay yourself: the *seller* is Andrés's (or your test) PayPal Business account, the *buyer* must be a **different** PayPal account (a friend's, or a second personal one) with a funded balance or card.
2. **Go live in four places:** PayPal **Live** app (Client ID in the admin → Shop settings, Client ID + Secret in the script properties, `PAYPAL_MODE` = `live`); (only if you use Prodigi: its **live** key with `PRODIGI_SANDBOX` = `no`); Gelato key with `GELATO_DRAFT` = `no` (use `yes` first: Gelato then creates a draft you can inspect without producing anything); `POD_LIVE` = `yes`. Redeploy the backend only if you pasted new code; script properties apply immediately.
3. **Cheapest, most informative items:** a postcard (A6), a small A5 print and one T-shirt, all from Gelato. Together they test a paper product, a garment and different shipping prices; add one *detail* order (a customer-chosen cutout) to test that path too. Ship them **to your own address in the EU**. (A numbered digital edition tests the e-mail + certificate path without any shipping.)
4. **Lower the prices temporarily?** Do not: the real price is part of what you test (partner cost, PayPal fee, margin). If you want to avoid the margin question, test with a *discount* by refunding the difference afterwards.
5. **What to check on each order:** the e-mail to Andrés and to the buyer; the PayPal activity (amount = price + shipping); the order in the partner's dashboard (right product, size, colour, address and **the right image, not cropped**); the production/shipping status; and finally the parcel itself (colour, sharpness, size, packaging).
6. **Money back:** you can refund the PayPal payment at any time (PayPal keeps its fixed fee in many cases; check PayPal's current rules). The partner's cost is not refunded once production has started, so expect to spend roughly the partner prices (about 3–25 € per item plus shipping) plus any PayPal fees you cannot recover.
7. **Afterwards:** mark the test orders in the spreadsheet, set `PAYPAL_MODE` and prices to the real ones, and tell nobody the live links before you are happy.

---

## What the backend does, and its safety rules

- **The browser never decides a price.** When a visitor pays, the server reads the prices from the data Andrés published in the admin, recomputes the total, creates the PayPal order itself and, after the buyer approves, checks the amount again before capturing the money. If the price changed in between, nothing is captured.
- **The Secret never leaves Google.** Keys live in *Script properties*, not in the repository or the browser.
- **If the printer is down after payment, the sale is kept.** The customer has paid, Andrés gets an e-mail "ACTION NEEDED" with the complete print order, and can place it by hand or refund in PayPal.
- **No double orders.** A retry of the same PayPal payment returns the first result and is never sent twice.
- **Spam limits:** at most 4 messages per hour per e-mail address, 40 per hour in total, a hidden honeypot field, 150 payment attempts per hour.
- **Delivery only inside the EU** for physical items (the server checks the shipping country that PayPal returns).
- **Digital editions** are numbered, limited to the edition size chosen (the server refuses before any money moves when the edition is sold out), delivered by e-mail with a PDF certificate, and the buyer must tick the immediate-delivery/withdrawal-waiver box. Certificates can be checked at `verify.html`.

Limits to keep in mind: about 100 e-mails a day with a free Gmail account (an order uses 2, a message 1); a request may run for up to 6 minutes; the first call after a quiet period can take a few seconds; the admin data document is limited to about 450 KB (plenty for hundreds of works); uploads to the admin are limited to about 24 MB per file.

---

## If something does not work

Every error comes back as a short code (shown to the visitor or in the admin as a friendly message). Most useful ones:

| Code | Meaning / fix |
|---|---|
| `denied` / `locked` | Wrong admin key / too many wrong keys, wait 15 minutes. |
| `not_configured` | A script property is missing (the message says which); for the admin: run `makeAdminKey`. |
| `conflict` | Somebody published after you opened the admin page. |
| `folder_not_found` | `DRIVE_FOLDER_ID` is wrong or the folder is not in the Google account that owns the script. |
| `catalogue` | No published data yet (publish once in the admin), and the website's `assets/data/shop.json` could not be read from `SITE_URL`. |
| `pod_off` / `work_not_offered` / `product_off` | Prints & merch not ticked in the admin / the work is not ticked / the product is not enabled, or you did not publish. |
| `no_price` / `no_shipping` / `no_sku` | Product table incomplete (the admin shows what is missing). |
| `price_changed` | The price on the site changed while the buyer was paying. Nothing was charged. |
| `cut_off` / `no_area` | A detail was ordered for a product that does not offer details / has no print area set. Fix in the admin (the product line) and publish. |
| `cut_missing` / `cut_big` / `cut_bad` / `cut_shape` / `cut_small` | The detail image was missing, too large, not a JPEG, the wrong shape for the print area, or not sharp enough (below 90 dpi). Nothing was charged; the customer is asked to choose the detail again. |
| `no_master` | (harmless) the work has no detail picture; the site uses the website picture instead. |
| `not_eu` | The shipping address is outside the EU. |
| `sold_out` | The numbered edition is full. |
| ACTION NEEDED e-mail | The partner refused the order or could not be reached. The e-mail holds the details. |

To see what happened inside: Apps Script → **Executions** (left menu). Errors there show the exact line.

The offline test suite (no Google account needed) is in `backend/test.js`: run `node backend/test.js` after any change to `Code.gs`; it fakes Google (Drive included), PayPal, Prodigi and Gelato and checks the whole flow (admin key and lockout, saving, history, uploads, originals, pricing, retries, refusals, edition numbering, failures).

---

## Legal and tax reminders (please have these reviewed)

- Made-to-order items from a print partner are normally still subject to the **14-day right of withdrawal** (they are standard, not personalised, products). The texts in the legal pages say so. A lawyer should review them.
- **VAT**: selling prints, merchandise and digital downloads to EU consumers has VAT rules of its own (the One-Stop-Shop scheme; for digital services sold from outside the EU there is no sales threshold). Ask a tax adviser which treatment applies, and set *VAT treatment* in the admin accordingly. Prices on the site are the final consumer prices.
- **Data protection**: buyer data goes to PayPal, Google and the print partner. The legal addendum (shown automatically when prints are enabled) describes this; check it against the partners' real data locations.
- A numbered digital edition is **not** an NFT, a share or an investment, and the terms say so. Do not promote it as such.

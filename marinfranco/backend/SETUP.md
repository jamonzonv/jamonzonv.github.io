# Backend setup: contact form with attachments, prints, merchandise and digital editions

The website itself is static (GitHub Pages). Two things need a small server behind it:

1. **The contact / commission form with attachments** (so a visitor's reference images arrive in Andrés's inbox).
2. **Prints, postcards, T-shirts, hoodies and numbered digital editions**: the order is priced on the server, paid with PayPal, then sent automatically to a print-on-demand partner.

Instead of renting a server we use **Google Apps Script**: a small program that lives in a Google account, runs for free, can send e-mail (with attachments), call other services and keep a spreadsheet. The file is `backend/Code.gs`. You paste it in once.

> **Everything here is optional.** Without a backend the site keeps working: the form opens the visitor's e-mail program and the originals can still be bought with PayPal (see the main README). The Prints & merch button simply stays hidden until all the checks in the admin are green.

---

## What it costs

| Part | Cost |
|---|---|
| GitHub Pages (the website) | free |
| Google Apps Script (the backend) | free (consumer Gmail limit: about 100 e-mails a day) |
| PayPal | a fee on every sale that is paid to Andrés (percentage + fixed fee, check PayPal's current rates). Nothing if nobody buys. |
| Print partner (Prodigi, Gelato) | no monthly fee. For every order Andrés pays the partner the production + shipping price (card on file with the partner). The customer pays Andrés through PayPal. **The price on the website must cover: partner price + partner shipping + PayPal fee + VAT (if any) + Andrés's margin.** |
| A domain name (optional) | about 10 € a year; not needed |

So the fixed cost is **0 €**; you only pay per order, and each order is paid for by the customer first.

---

## What Andrés needs

- A **Google account** (free Gmail is fine). The backend runs inside it, and the e-mails to Andrés and to buyers are sent from it. Orders and messages can be delivered to any other address (for example the Hotmail one): that is the `OWNER_EMAIL` setting.
- A **PayPal Business account** (free) to receive the money.
- A free **Prodigi** account (prints, postcards) and/or a free **Gelato** account (T-shirts, hoodies).
- A GitHub token for the admin page (already described in the main README).

---

## Step 1: put the backend online (15 minutes)

1. Open <https://script.google.com> signed in to the Google account from above → **New project**. Name it `marinfranco-backend`.
2. Delete the little sample code in the editor. Open `backend/Code.gs` from this repository, copy **all** of it and paste it in. Save (disk icon).
3. Left menu → **Project settings** (gear) → *Script properties* → **Add script property**. Add these (names must be exact):

   | Name | Value | Needed for |
   |---|---|---|
   | `OWNER_EMAIL` | where messages and orders should arrive, e.g. `andresfelipe_marin@hotmail.com` | everything |
   | `SITE_URL` | the website address **without** a trailing slash, e.g. `https://marinfranco.github.io` | prints (the server reads prices from `shop.json` there) |
   | `PAYPAL_MODE` | `sandbox` (testing) or `live` | prints |
   | `PAYPAL_CLIENT_ID` | the PayPal app's Client ID (the same one that is in the admin, same mode) | prints |
   | `PAYPAL_SECRET` | the PayPal app's **Secret** (never goes anywhere else, never into the repository) | prints |
   | `PRODIGI_KEY` | API key from the Prodigi dashboard | prints / postcards |
   | `PRODIGI_SANDBOX` | `yes` while testing, `no` for real orders | prints / postcards |
   | `GELATO_KEY` | API key from the Gelato dashboard | T-shirts / hoodies |
   | `GELATO_DRAFT` | `yes` = Gelato only creates a *draft* order (nothing is produced), `no` = real order | T-shirts / hoodies |
   | `POD_LIVE` | leave **empty** until everything is tested. `yes` = orders are really sent to the printer | go-live switch |

   Only `OWNER_EMAIL` is needed for the contact form with attachments.
4. **Deploy** (top right) → **New deployment** → gear icon → type **Web app**.
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - **Deploy**. Google asks for permission: **Review permissions** → pick the account → "Google hasn't verified this app" → **Advanced** → **Go to marinfranco-backend (unsafe)** → **Allow**. (This warning is normal for your own scripts; it is your own program in your own account. It wants to send e-mail, call PayPal/printers and keep the order spreadsheet.)
5. Copy the **Web app URL** (it ends in `/exec`).
6. Open the site's **admin → Prints & merch**, paste the URL into *Backend address* and press **Test backend**. You should see green lines such as "The backend answers" and "OWNER_EMAIL set: yes". Then press **Publish**.

From now on **the contact form sends mail directly through the backend**, including attachments (images are shrunk in the visitor's browser to at most 1800 px; total size limit 12 MB; up to 6 files). The visitor's address is set as *reply-to*, so Andrés just presses Reply.

> **Changing `Code.gs` later:** paste the new code, then **Deploy → Manage deployments → pencil → Version: New version → Deploy**. The URL stays the same.

---

## Step 2: PayPal (sandbox first)

1. <https://developer.paypal.com> → log in with the PayPal Business account → **Apps & Credentials** → switch to **Sandbox** → **Create App** (type *Merchant*). Copy **Client ID** and **Secret**.
2. Admin → **Shop settings** → *PayPal Client ID* = the sandbox Client ID. Script property `PAYPAL_CLIENT_ID` = the same, `PAYPAL_SECRET` = the secret, `PAYPAL_MODE` = `sandbox`.
3. **Test backend** in the admin must say "PayPal Client ID matches the backend".
4. Later, to sell for real: do the same with the **Live** tab, set `PAYPAL_MODE` = `live`, and publish the live Client ID in the admin. (A sandbox ID with a live secret, or the other way round, fails; the admin test warns about it.)

PayPal's *sandbox* gives you fake buyer accounts (Dashboard → Testing tools → Sandbox accounts). Use one to pay for a test order.

---

## Step 3: print partners

> ⚠️ **Verify this part in each partner's sandbox before you go live.** The order messages in `Code.gs` follow the public APIs of Prodigi (v4) and Gelato (v4) as they were known when this was written, but they could not be run against the real services during development (no access from the build environment). A field that changed or that I remembered wrongly shows up as "ACTION NEEDED" e-mail when the partner refuses the order; the customer's payment is never lost (see "Safety" below).

### Prodigi (fine art prints, postcards)
1. Create an account at prodigi.com. Dashboard → **API** → copy the **sandbox** key (and later the live key). Put the sandbox key in `PRODIGI_KEY`, `PRODIGI_SANDBOX` = `yes`.
2. Find the product codes (**SKU**) in Prodigi's product catalogue / SKU list (fine art prints and greeting cards/postcards come in fixed sizes; choose the paper you like). In the admin → Prints & merch, write the SKU in *Product code template*, using `{size}` where the size changes, e.g. `GLOBAL-FAP-{size}`. If the codes do not follow a pattern, put the exact code for each size on its line of the *Sizes* box (sixth column).
3. Prodigi shipping is charged to you per order; look at the price for a sample order in the dashboard and put your selling price + shipping accordingly.

### Gelato (T-shirts, hoodies)
1. Create an account at gelato.com → API → create a key. Put it in `GELATO_KEY`. Keep `GELATO_DRAFT` = `yes` while testing.
2. Find the **product UID** of the T-shirt/hoodie you want in Gelato's catalogue. UIDs contain size and colour, so write the template with `{size}` and `{color}`, and use the *Sizes* / *Colours* boxes to translate (the optional last column is the exact fragment Gelato expects for that size/colour).
3. The artwork on the garment is placed by the partner as a print file (`apparelFile`, or the work's `printFile`). Check the result in Gelato's draft order preview.

### Print files (important)
- The printer downloads a **public** image from the website (or any public address). Use `tools/make-print-files.py`: it takes the full-resolution images, saves a sharp JPEG with a **hard-to-guess name** into `assets/img/works/print/` and fills the admin data. An A0 print needs about 5000 × 7000 px; A2 about 2500 × 3500 px.
- Anyone who knows that address can download the file. Don't share or link it anywhere.
- GitHub Pages repositories should stay below about 1 GB. 95 works × 10 MB is too much: offer prints only for the works Andrés wants (admin → Works → *Prints* column), or put the files into a **GitHub Release** (up to 2 GB per file, free) and paste the `https://github.com/.../releases/download/...` address into the work's *Print file* field.

---

## Step 4: test, then go live

1. In the admin → **Prints & merch**: fill the product table (prices, EU shipping, SKUs), the delivery-time statement, tick **Offer prints & merchandise**, tick the works that should offer prints (Works tab → *Prints*), and **Publish**. All the pills in the status card must be green.
2. Open the site → a work → **Prints & merch** → pick a product → pay with a *sandbox* PayPal buyer.
3. You should receive (a) an e-mail "Shop order … — dry-run" at `OWNER_EMAIL` and (b) a confirmation e-mail at the buyer's address. With `POD_LIVE` empty **nothing is sent to the printer**; the e-mail tells you so. A new row appears in the spreadsheet *Marín Franco — shop orders* (created automatically in the Google Drive of the account).
4. Set `POD_LIVE` = `yes`, keep `PRODIGI_SANDBOX` = `yes` and `GELATO_DRAFT` = `yes`, and place another test order. Open the partner's dashboard: the order should be there. Fix any field the partner complains about (the e-mail to Andrés includes the full order that was sent).
5. For real: `PAYPAL_MODE` = `live` (+ live Client ID/Secret and the live Client ID in the admin), `PRODIGI_SANDBOX` = `no` with the live Prodigi key, `GELATO_DRAFT` = `no`. Place one real order yourself (you can refund it).

---

## What the backend does, and its safety rules

- **The browser never decides a price.** When a visitor pays, the server reads the prices from the public `shop.json`, recomputes the total, creates the PayPal order itself and, after the buyer approves, checks the amount again before capturing the money. If the price changed in between, nothing is captured.
- **The Secret never leaves Google.** Keys live in *Script properties*, not in the repository or the browser.
- **If the printer is down after payment, the sale is kept.** The customer has paid, Andrés gets an e-mail "ACTION NEEDED" with the complete print order, and can place it by hand or refund in PayPal.
- **No double orders.** A retry of the same PayPal payment returns the first result and is never sent twice.
- **Spam limits:** at most 4 messages per hour per e-mail address, 40 per hour in total, a hidden honeypot field, 150 payment attempts per hour.
- **Delivery only inside the EU** for physical items (the server checks the shipping country that PayPal returns).
- **Digital editions** are numbered, limited to the edition size chosen (the server refuses before any money moves when the edition is sold out), delivered by e-mail with a PDF certificate, and the buyer must tick the immediate-delivery/withdrawal-waiver box. Certificates can be checked at `verify.html`.

Limits to keep in mind: about 100 e-mails a day with a free Gmail account (an order uses 2, a message 1); a request may run for up to 6 minutes; the first call after a quiet period can take a few seconds.

---

## If something does not work

Every error comes back as a short code (shown to the visitor as a friendly message). Most useful ones:

| Code | Meaning / fix |
|---|---|
| `not_configured` | A script property is missing (the message says which). |
| `catalogue` | The server could not read `shop.json` from `SITE_URL` (wrong address, site not published yet). |
| `pod_off` / `work_not_offered` / `product_off` | Prints & merch not ticked in the admin / the work is not ticked / the product is not enabled, or you did not publish. Prices are cached for 30 seconds. |
| `no_price` / `no_shipping` / `no_sku` | Product table incomplete (the admin shows what is missing). |
| `price_changed` | The price on the site changed while the buyer was paying. Nothing was charged. |
| `not_eu` | The shipping address is outside the EU. |
| `sold_out` | The numbered edition is full. |
| ACTION NEEDED e-mail | The partner refused the order or could not be reached. The e-mail holds the details. |

To see what happened inside: Apps Script → **Executions** (left menu). Errors there show the exact line.

The offline test suite (no Google account needed) is in `backend/test.js`: run `node backend/test.js` after any change to `Code.gs`; it fakes Google, PayPal, Prodigi and Gelato and checks the whole flow (pricing, retries, refusals, edition numbering, failures).

---

## Legal and tax reminders (please have these reviewed)

- Made-to-order items from a print partner are normally still subject to the **14-day right of withdrawal** (they are standard, not personalised, products). The texts in the legal pages say so. A lawyer should review them.
- **VAT**: selling prints, merchandise and digital downloads to EU consumers has VAT rules of its own (the One-Stop-Shop scheme; for digital services sold from outside the EU there is no sales threshold). Ask a tax adviser which treatment applies, and set *VAT treatment* in the admin accordingly. Prices on the site are the final consumer prices.
- **Data protection**: buyer data goes to PayPal, Google and the print partner. The legal addendum (shown automatically when prints are enabled) describes this; check it against the partners' real data locations.
- A numbered digital edition is **not** an NFT, a share or an investment, and the terms say so. Do not promote it as such.

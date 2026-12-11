# Your website: how to run it (for Andrés)

*(Versión en español: `HANDOVER.es.md`)*

This is the short guide. Everything you do day to day happens on **one page: `/admin/`** of your website. You never need to touch any code.

## 1. Sign in

1. Open **your website address + `/admin/`** (for example `https://…/admin/`).
2. Enter your **admin key**. The first time on a device it also asks for the **backend address** (a long link ending in `/exec`). You were given both; keep them in a password manager.
3. Tick *Stay signed in* only on your own computer.

The key is like a bank password: whoever has it can change your website. If it ever leaks, replace it (Apps Script → Project settings → delete the `ADMIN_KEY` property → run `makeAdminKey`) and tell nobody the new one.

## 2. The most important buttons (top right)

- **Save & publish** (top right; a bar at the bottom of the screen also shows it while something is unsaved) stores everything you changed **and** puts it live **immediately**. There is no separate Save button: until you press it, your changes only exist as a draft on this device, and visitors see nothing. If you reload the page, the draft is restored for you.
- **Preview** opens your site in a new tab showing your unpublished changes (only you see it).
- **View site** opens the real site. **Sign out** locks the admin.

Version history: every Publish keeps the previous version. **Backups → Show the history → Restore** undoes anything (even a mistake you made yesterday).

## 3. Works

*Works* tab = every painting and drawing, one row each.

- **＋ Add a work**: choose the photo (drop it in), type the title, year, medium, size, and answer **“Is it for sale?”**:
  - *No — not for sale*
  - *On request* (visitors can ask about it)
  - *Yes — for sale* (shows the price and a Buy button; needs a price)
  - *Reserved*, *Sold*, *In a private collection*
  Optionally choose the **high-quality original** (see section 7). Save, then **Save & publish**.
- **On website switch** (every row): switch a work off to hide it from the website without deleting anything; switch it on and it comes back with its price and details. You can also hide or show many at once with the bulk tools.
- **Status and price** are right in the row. **Prints**: tick it if visitors may press *Create a product* on that work (prints, postcards, T-shirts, hoodies, tote bags, mugs; the whole artwork or a detail they choose).
- **Edit**: change title, year, size, medium, photo… “Undo my changes” returns a shipped work to its original details. Works you added can be deleted.
- **Home-page slideshow** (the card above the table): choose and order the pictures on the top of the home page.

## 4. Texts, CV, settings

- **Texts**: every wording of the site in English, Spanish and German. Pick the part of the site, change the text, Publish. “Restore the original” puts the first version back. Keep words in `{ }` as they are.
- **CV**: education and exhibitions. Press *Edit this list*, add an entry (it goes to the top), sort by year, Publish.
- **Shop settings, Seller & legal, Features**: PayPal, shipping, VAT, your address, the privacy policy's hosting provider. The green/red dots at the top show what is still missing before checkout can open.
- **Prints & merch**: to add products, scroll to the bottom of the list (*Add products from Gelato*) and paste one **Product UID** from Gelato, many of them at once (one per line), or choose the price-list file from Gelato (CSV, text or Excel): the admin finds every product code in it and sets up the products, **sizes**, **colours** and print areas; you only type the **price of each size** (the *Same price for every size* button helps) and the shipping. ✕ removes a size or colour you do not want to sell. Under each product the *product photo* can be tied to the colour it shows. Products, prices, shipping, *Customers may choose a detail* and the *print area* of each product, and the list of **originals** (green = found, red = missing) with the **detail picture** (green = sharp details possible, amber = missing: upload the sharp file once).
  **Product photos:** under each physical product you can upload a plain photo of the real Gelato product (light product on a plain or transparent background). Then drag the dashed frame to where the print goes and set its size. Customers then see their artwork on that real photo instead of a drawing. *Use the drawing again* removes the photo; *Remove this product* takes a product out of the list.

## 5. When someone buys

- **A print / T-shirt / postcard / digital edition:** you get an e-mail “Shop order …” with everything (what, who, address, amount). The order goes to the print partner automatically; the buyer gets a confirmation. Nothing to do unless an e-mail says **ACTION NEEDED**: then the partner refused the order, the customer has already paid, and the e-mail contains the full order so you can place it by hand or refund in PayPal.
- **An original artwork** paid through PayPal: PayPal e-mails you. Check the amount and the address, then arrange the shipping and set the work to **Sold** in the admin and Publish. (Until then it stays *reserved* in that buyer’s browser only.)
- Customer messages (contact and commission form) arrive in your inbox; press Reply.

## 6. Ask Claude (anything the admin cannot do)

The **Ask Claude** tab builds ready-to-send prompts: choose what you want (add a work, change a text, add an exhibition, change the look, add a feature, fix something), fill in the details, press **Copy the prompt** and paste it into your Claude session that has access to the shared folder `WebMarin`. The prompt already tells Claude what this project is and what the rules are, and Claude reads the file `CLAUDE.md` in the folder.

When Claude has changed files, ask it to run `python3 tools/build-deploy.py`. That creates **`marinfranco-upload.zip`** in the folder: upload that zip to your hosting (Cloudflare: your project → upload; Netlify: drag onto the Deploy page). Things you change in the admin do **not** need an upload.

## 7. The folder `WebMarin` and the high-quality images

Your shared Google Drive folder (`G:\Meine Ablage\WebMarin` on the PC that has Drive for desktop) holds everything:

- the website files and these guides,
- **`originals/`**: **the full-quality files of your works.** Name each file exactly like the work (the admin shows the name: e.g. `bahia-solano.jpg`). They are used for prints and for digital editions. They are never shown on the website and only become downloadable by an unguessable link when someone orders that work.
- **`masters/`**: a sharp 4096 px copy of each work that the admin makes for you when you upload the high-quality original. Customers cut their "detail" from it. Leave it alone.
- `uploads/` (the photos you added in the admin), `site-data/` (your live data), `history/` (the last 40 versions), `cutouts/` (the details customers chose; unpaid ones disappear after 3 days). Leave these four alone.

For a sharp A0 print the file should be about 5000 × 7000 px. A small file still works for small prints.

**Tip for details:** to let customers choose sharp details, upload the original through the admin (Works → edit a work, or Prints & merch → *Upload the sharp file…*) instead of only copying it into the folder: the admin then also makes the *detail picture*.

## 8. If something looks wrong

1. A change is not visible: did you press **Save & publish**? Reload the site (Ctrl+F5).
2. Wrong key / locked: wait 15 minutes after too many wrong tries.
3. A new work shows no picture: tell Claude (“the pictures of works added in the admin do not show”); the website’s address scheme for Drive pictures may need adjusting.
4. Anything else: use **Backups** to go back, or open **Ask Claude → Something is wrong / broken**.

## 9. Legal, tax, money

The legal pages are templates; a lawyer should review them before the first real sale. VAT / import VAT / small-business rules need a tax adviser. Every print order costs you the partner’s price; the customer pays you first through PayPal. Details: `backend/SETUP.md`.

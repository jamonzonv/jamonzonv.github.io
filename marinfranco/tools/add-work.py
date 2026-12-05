#!/usr/bin/env python3
"""Add a work to the site's catalogue from a photo.

    python3 tools/add-work.py photo.jpg --title "Cerro Nuevo" --year 2026 --medium oil_canvas --size 50x70
    python3 tools/add-work.py scan.png --title "Study" --year 2025 --cat drawing --medium pencil_ink --size 21x29.7 --status available --price 450

What it does (nothing else is touched):
  1. makes assets/img/works/thumb/<id>.webp (900 px) and assets/img/works/large/<id>.webp (2000 px) from the photo,
  2. works out the picture's proportions and main colour,
  3. adds the entry at the TOP of assets/data/works.js (newest first),
  4. optionally copies the full-quality photo as <id>.<ext> into a folder of originals (--originals DIR, or the environment variable
     AFM_ORIGINALS), which is where the print orders pick it up (see backend/SETUP.md, "Originals").

--size is WIDTH x HEIGHT in centimetres (the artwork, not the frame).
--status: nfs (not for sale) | inquire (on request, default) | available (for sale, needs --price) | reserved | sold | collection.
--medium must exist as medium.<name> in assets/js/i18n.js (oil_canvas, oil_cardboard, oil_paper, oil_wood, oil_mdf, pencil_ink,
pencil_pastel_ink, ink_pastel, ink_pencil, etching ...). A new medium needs its name in EN/ES/DE added to i18n.js first, and --family.
Needs Pillow:  pip install pillow
"""
import argparse, json, os, re, shutil, sys, unicodedata

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit('This tool needs Pillow:  pip install pillow')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORKS_JS = os.path.join(ROOT, 'assets', 'data', 'works.js')
I18N_JS = os.path.join(ROOT, 'assets', 'js', 'i18n.js')
IMG = os.path.join(ROOT, 'assets', 'img', 'works')
STATUSES = ['nfs', 'inquire', 'available', 'reserved', 'sold', 'collection']
FAMILY = {'etching': 'etching', 'ink_pastel': 'pastel', 'pencil_pastel_ink': 'pastel', 'ink_pencil': 'pencil', 'pencil_ink': 'pencil'}


def slugify(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:56] or 'work'


def load_works():
    txt = open(WORKS_JS, encoding='utf-8').read()
    m = re.search(r'window\.WORKS\s*=\s*(\[.*\])\s*;\s*$', txt, re.S)
    if not m:
        sys.exit('Could not read assets/data/works.js (expected "window.WORKS = [ ... ];").')
    return txt[:m.start()], json.loads(m.group(1))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('photo')
    ap.add_argument('--title', required=True)
    ap.add_argument('--year', type=int, required=True)
    ap.add_argument('--medium', required=True)
    ap.add_argument('--size', help='WIDTHxHEIGHT in cm, e.g. 50x70')
    ap.add_argument('--cat', choices=['painting', 'drawing'], default='painting')
    ap.add_argument('--status', choices=STATUSES, default='inquire')
    ap.add_argument('--price', type=float)
    ap.add_argument('--family', choices=['oil', 'pastel', 'pencil', 'etching'])
    ap.add_argument('--year-label', dest='year_label')
    ap.add_argument('--id')
    ap.add_argument('--originals', default=os.environ.get('AFM_ORIGINALS'))
    a = ap.parse_args()

    if a.status == 'available' and not (a.price and a.price > 0):
        sys.exit('A work that is for sale needs --price.')
    i18n = open(I18N_JS, encoding='utf-8').read()
    if not re.search(r'["\']medium\.' + re.escape(a.medium) + r'["\']\s*:', i18n):
        sys.exit('Unknown medium "%s": add "medium.%s" in EN, ES and DE to assets/js/i18n.js first.' % (a.medium, a.medium))
    family = a.family or ('oil' if a.medium.startswith('oil_') else FAMILY.get(a.medium))
    if not family:
        sys.exit('Please give --family (oil, pastel, pencil or etching) for the medium "%s".' % a.medium)
    head, works = load_works()
    wid = a.id or slugify(a.title)
    used = {w['id'] for w in works}
    base, n = wid, 2
    while wid in used:
        wid = '%s-%d' % (base, n)
        n += 1
    try:
        Image.MAX_IMAGE_PIXELS = None
        im = ImageOps.exif_transpose(Image.open(a.photo)).convert('RGB')
    except Exception as e:  # noqa: BLE001
        sys.exit('Could not open the photo (%s). Save it as JPG or PNG first.' % e)
    W, H = im.size
    avg = im.resize((1, 1), Image.LANCZOS).getpixel((0, 0))
    os.makedirs(os.path.join(IMG, 'thumb'), exist_ok=True)
    os.makedirs(os.path.join(IMG, 'large'), exist_ok=True)
    t = im.copy(); t.thumbnail((900, 900), Image.LANCZOS); t.save(os.path.join(IMG, 'thumb', wid + '.webp'), 'WEBP', quality=76, method=6)
    l = im.copy(); l.thumbnail((2000, 2000), Image.LANCZOS); l.save(os.path.join(IMG, 'large', wid + '.webp'), 'WEBP', quality=82, method=6)

    rec = {'id': wid, 'title': a.title, 'year': a.year, 'cat': a.cat, 'medium': a.medium, 'family': family,
           'r': round(W / H, 4), 'c': '#%02x%02x%02x' % avg, 'status': a.status}
    if a.year_label:
        rec['yearLabel'] = a.year_label
    if a.price and a.status == 'available':
        rec['price'] = int(a.price) if a.price == int(a.price) else a.price
    if a.size:
        m = re.match(r'^\s*([\d.,]+)\s*[x×]\s*([\d.,]+)\s*$', a.size)
        if not m:
            sys.exit('--size must look like 50x70 (width x height in cm).')
        rec['wcm'] = float(m.group(1).replace(',', '.')); rec['hcm'] = float(m.group(2).replace(',', '.'))
    works.insert(0, rec)
    open(WORKS_JS, 'w', encoding='utf-8').write(head + 'window.WORKS = ' + json.dumps(works, ensure_ascii=False, indent=1) + ';\n')

    if a.originals:
        os.makedirs(a.originals, exist_ok=True)
        ext = os.path.splitext(a.photo)[1].lower() or '.jpg'
        shutil.copyfile(a.photo, os.path.join(a.originals, wid + ext))
        print('original copied to', os.path.join(a.originals, wid + ext))
    print('added "%s" as %s  (%d x %d px, colour %s)' % (a.title, wid, W, H, rec['c']))
    print('now run:  python3 tools/build-deploy.py   and upload the package it creates.')


if __name__ == '__main__':
    main()

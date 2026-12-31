#!/usr/bin/env python3
"""Prepare the full-resolution images for printing.

Usage:
    python3 tools/make-print-files.py  <folder with the full-resolution images>  [--enable] [--dry-run]

What it does, for every image in the folder:
  1. finds the work it belongs to (the file name matches the work's id or title, e.g. "Bahía Solano.tif" or "bahia-solano.jpg");
  2. saves a sharp sRGB JPEG (quality 92, no resizing) as  assets/img/works/print/<id>-<random>.jpg
     The random part makes the web address hard to guess. The printer has to download the file from a public address,
     so anybody who knows the address can download it too — keep these file names private.
  3. writes the path into assets/data/shop.json (items.<id>.printFile) and, with --enable, also switches "Prints & merch" on for that work.
  4. tells you the largest print size this resolution supports (at a good 150 dpi).

Running it again keeps the existing file name of a work (so addresses already used do not change).
Needs Python 3 and Pillow:  pip install pillow
"""
import json, os, re, secrets, sys, unicodedata
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is missing. Install it with:  pip install pillow")

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/img/works/print"
SHOP = ROOT / "assets/data/shop.json"
EXTS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp", ".bmp"}
SIZES = [("A0", 84.1, 118.9), ("A1", 59.4, 84.1), ("A2", 42.0, 59.4), ("A3", 29.7, 42.0), ("A4", 21.0, 29.7), ("A5", 14.8, 21.0), ("A6", 10.5, 14.8)]


def slug(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def load_works():
    txt = (ROOT / "assets/data/works.js").read_text(encoding="utf-8")
    body = txt[txt.index("["): txt.rindex("]") + 1]
    works = json.loads(body)
    index = {}
    for w in works:
        index[slug(w["id"])] = w
        index.setdefault(slug(w["title"]), w)
    return works, index


def best_size(w, h):
    long_px, short_px = max(w, h), min(w, h)
    for name, a, b in SIZES:                      # biggest A size that still gets >= 150 dpi
        if long_px / (b / 2.54) >= 150 and short_px / (a / 2.54) >= 150:
            return name
    return "smaller than A6"


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    enable, dry = "--enable" in argv, "--dry-run" in argv
    if len(args) != 1 or not Path(args[0]).is_dir():
        sys.exit(__doc__)
    works, index = load_works()
    shop = json.loads(SHOP.read_text(encoding="utf-8"))
    items = shop.setdefault("items", {})
    OUT.mkdir(parents=True, exist_ok=True)
    done, unmatched = 0, []
    for f in sorted(Path(args[0]).iterdir()):
        if f.suffix.lower() not in EXTS:
            continue
        w = index.get(slug(f.stem))
        if not w:
            unmatched.append(f.name)
            continue
        it = items.setdefault(w["id"], {})
        existing = it.get("printFile") or ""
        name = Path(existing).name if existing.startswith("assets/img/works/print/") else f"{w['id']}-{secrets.token_hex(5)}.jpg"
        with Image.open(f) as im:
            im.load()
            px = im.size
            if not dry:
                rgb = im.convert("RGB")
                rgb.save(OUT / name, "JPEG", quality=92, subsampling=0, optimize=True, dpi=(300, 300))
        it["printFile"] = f"assets/img/works/print/{name}"
        if enable:
            it["prints"] = True
        done += 1
        print(f"✓ {w['title']:<40} {px[0]}×{px[1]} px  → up to {best_size(*px)} at 150 dpi   {name}")
    if not dry:
        SHOP.write_text(json.dumps(shop, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\n{done} work(s) prepared{' (dry run, nothing written)' if dry else ''}.")
    if unmatched:
        print("No matching work for: " + ", ".join(unmatched))
        print("Rename these files to the work's id (see assets/data/works.js) or its exact title and run again.")


if __name__ == "__main__":
    main(sys.argv[1:])

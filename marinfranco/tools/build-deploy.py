#!/usr/bin/env python3
"""Check the site and build the upload package.

    python3 tools/build-deploy.py                 check + build dist/ and marinfranco-upload.zip
    python3 tools/build-deploy.py --bake          first download the live data (prices, texts, new works ...) from the backend
                                                  into assets/data/shop.json, so the package also shows it when the backend is slow
    python3 tools/build-deploy.py --backend URL   write the backend address (https://script.google.com/macros/s/.../exec) into
                                                  assets/data/shop.json, THEN build. Needed once: the public site finds its backend there.
                                                  Combined with --bake it is also the address the live data is downloaded from.

The package holds ONLY what the public website needs (no backend code, tools, notes or big print files). Upload the zip to the host
(Cloudflare: "Upload assets" / Pages direct upload; Netlify: drag it onto the Deploy page).
Nothing is sent anywhere except the one read-only request of --bake.
"""
import argparse, datetime, json, os, re, shutil, sys, urllib.request, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')
ZIP = os.path.join(ROOT, 'marinfranco-upload.zip')
KEEP_FILES = ['index.html', '404.html', 'legal.html', 'verify.html']
KEEP_DIRS = ['assets', 'admin']
SKIP_DIRS = {os.path.join('assets', 'img', 'works', 'print')}      # big print files belong in the Drive "originals" folder, not on the site
LIMIT_FILE = 25 * 1024 * 1024
LIMIT_COUNT = 20000
problems, notes = [], []


def p(path):
    return os.path.join(ROOT, *path.split('/'))


def read(path):
    return open(p(path), encoding='utf-8').read()


def set_backend(url):
    if not re.match(r'^https://script\.google\.com/macros/s/[\w-]+/exec$', url or ''):
        sys.exit('The backend address must look like https://script.google.com/macros/s/.../exec (the "Web app URL" of the deployment).')
    shop_path = p('assets/data/shop.json')
    cur = json.load(open(shop_path, encoding='utf-8'))
    if (cur.get('settings') or {}).get('backendUrl') != url:
        cur.setdefault('settings', {})['backendUrl'] = url
        json.dump(cur, open(shop_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        open(shop_path, 'a').write('\n')
        notes.append('backend address written into assets/data/shop.json')


def bake(backend):
    shop_path = p('assets/data/shop.json')
    cur = json.load(open(shop_path, encoding='utf-8')) if os.path.exists(shop_path) else {}
    url = backend or (cur.get('settings') or {}).get('backendUrl')
    if not url or not url.startswith('https://script.google.com/macros/s/'):
        sys.exit('--bake needs the backend address: pass --backend https://script.google.com/macros/s/.../exec')
    req = urllib.request.Request(url + ('&' if '?' in url else '?') + 'action=site', headers={'User-Agent': 'build-deploy'})
    with urllib.request.urlopen(req, timeout=60) as r:
        j = json.loads(r.read().decode('utf-8'))
    if not j.get('ok') or not j.get('data'):
        sys.exit('The backend has no published data yet (publish once in the admin first).')
    d = j['data']
    d.setdefault('settings', {})['backendUrl'] = url
    d['rev'] = j.get('rev', d.get('rev', 0))
    json.dump(d, open(shop_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(shop_path, 'a').write('\n')
    notes.append('baked live data (version %s) into assets/data/shop.json' % d['rev'])


def check():
    # works catalogue
    txt = read('assets/data/works.js')
    m = re.search(r'window\.WORKS\s*=\s*(\[.*\])\s*;\s*$', txt, re.S)
    if not m:
        problems.append('assets/data/works.js cannot be read'); return
    works = json.loads(m.group(1)); ids = [w['id'] for w in works]
    if len(ids) != len(set(ids)):
        problems.append('duplicate work ids in works.js: ' + ', '.join(sorted({i for i in ids if ids.count(i) > 1})))
    for w in works:
        for k in ('thumb', 'large'):
            if not os.path.exists(p('assets/img/works/%s/%s.webp' % (k, w['id']))):
                problems.append('missing image assets/img/works/%s/%s.webp' % (k, w['id']))
        if w.get('status') == 'available' and not (w.get('price') or 0) > 0:
            problems.append('"%s" is for sale but has no price' % w['id'])
    notes.append('%d works in the catalogue' % len(works))
    # languages must have the same keys
    i18n = read('assets/js/i18n.js')
    langs = {}
    for lang in ('en', 'es', 'de'):
        mm = re.search(r'["\']%s["\']\s*:\s*\{(.*?)\n \}' % lang, i18n, re.S)
        langs[lang] = set(re.findall(r'^\s*"([\w.]+)"\s*:', mm.group(1), re.M)) if mm else set()
    base = langs['en']
    for lang in ('es', 'de'):
        miss = sorted(base - langs[lang])
        if miss and base:
            problems.append('%s is missing texts: %s' % (lang.upper(), ', '.join(miss[:8]) + (' …' if len(miss) > 8 else '')))
    # the shipped data file must be valid JSON
    try:
        json.loads(read('assets/data/shop.json'))
    except Exception as e:  # noqa: BLE001
        problems.append('assets/data/shop.json is not valid JSON: %s' % e)
    # JavaScript syntax, when Node is available
    node = shutil.which('node')
    if node:
        import subprocess
        files = [os.path.join(dp, f) for base_dir in ('assets/js', 'assets/data', 'admin') for dp, _, fs in os.walk(p(base_dir)) for f in fs if f.endswith('.js')]
        for f in files:
            r = subprocess.run([node, '--check', f], capture_output=True, text=True)
            if r.returncode:
                problems.append('JavaScript error in %s: %s' % (os.path.relpath(f, ROOT), r.stderr.strip().splitlines()[0] if r.stderr.strip() else '?'))
        notes.append('%d JavaScript files checked' % len(files))
    else:
        notes.append('Node.js not found: JavaScript syntax was not checked')


def build():
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)
    for f in KEEP_FILES:
        if os.path.exists(p(f)):
            shutil.copy2(p(f), os.path.join(DIST, f))
        else:
            problems.append('missing file ' + f)
    for d in KEEP_DIRS:
        src = p(d)
        for dp, dn, fs in os.walk(src):
            rel = os.path.relpath(dp, ROOT)
            if rel in SKIP_DIRS:
                dn[:] = []; continue
            os.makedirs(os.path.join(DIST, rel), exist_ok=True)
            for f in fs:
                if f.startswith('.') or f.endswith(('.py', '.md')):
                    continue
                shutil.copy2(os.path.join(dp, f), os.path.join(DIST, rel, f))
    with open(os.path.join(DIST, '_headers'), 'w') as h:
        h.write('/admin/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n')
        # pages, scripts, styles and data: the browser asks the host each time whether it still has the newest copy (a quick "not changed"
        # answer when nothing changed), so visitors get a new upload at once instead of an old copy from their browser
        for path in ('/', '/assets/js/*', '/assets/css/*', '/assets/data/*'):
            h.write('%s\n  Cache-Control: no-cache\n' % path)
    count = size = 0
    for dp, _, fs in os.walk(DIST):
        for f in fs:
            fp = os.path.join(dp, f); sz = os.path.getsize(fp); count += 1; size += sz
            if sz > LIMIT_FILE:
                problems.append('%s is larger than 25 MB (the host refuses it): %s' % (os.path.relpath(fp, DIST), '%.1f MB' % (sz / 1048576)))
    if count > LIMIT_COUNT:
        problems.append('%d files: more than the host allows' % count)
    if os.path.exists(ZIP):
        os.remove(ZIP)
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for dp, _, fs in os.walk(DIST):
            for f in sorted(fs):
                fp = os.path.join(dp, f); z.write(fp, os.path.relpath(fp, DIST))
    notes.append('%d files, %.1f MB in dist/; zip %.1f MB' % (count, size / 1048576, os.path.getsize(ZIP) / 1048576))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--bake', action='store_true')
    ap.add_argument('--backend')
    a = ap.parse_args()
    if a.backend:
        set_backend(a.backend)
    if a.bake:
        bake(a.backend)
    check()
    if problems:
        print('PROBLEMS (nothing was built):')
        for x in problems:
            print('  ✗', x)
        sys.exit(1)
    build()
    if problems:
        print('PROBLEMS:')
        for x in problems:
            print('  ✗', x)
        sys.exit(1)
    for x in notes:
        print('  ✓', x)
    print('\nReady: upload', os.path.relpath(ZIP, os.getcwd()), '(built', datetime.datetime.now().strftime('%Y-%m-%d %H:%M') + ')')


if __name__ == '__main__':
    main()

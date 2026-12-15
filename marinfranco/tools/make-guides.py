#!/usr/bin/env python3
"""Make the guides that can be opened with a double click (a browser opens them; .md files need a special program).

    python3 tools/make-guides.py

Writes, next to the sources:
    START-HERE.html        the very easy set-up guide for the backend; it contains backend/Code.gs with a Copy button,
                           so nothing has to be opened or typed (regenerate it after every change of Code.gs)
    HANDOVER.html, HANDOVER.es.html, backend/SETUP.html     the same text as the .md files, as web pages
None of these are part of the website package (build-deploy.py only takes the site files).
Needs the Python package "markdown" (pip install markdown) for the three converted pages.
"""
import html, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def p(*a): return os.path.join(ROOT, *a)
def read(*a):
    with open(p(*a), encoding='utf-8') as f: return f.read()
def write(path, text):
    with open(p(path), 'w', encoding='utf-8', newline='\n') as f: f.write(text)

CSS = """
:root{color-scheme:light}
*{box-sizing:border-box}
body{margin:0;background:#f4f2ec;color:#1d1b17;font:18px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:860px;margin:0 auto;padding:2rem 1.2rem 5rem}
h1{font-size:2rem;line-height:1.2;margin:.2em 0 .4em}
h2{font-size:1.5rem;margin:2.2em 0 .6em;padding-top:.6em;border-top:2px solid #d9d4c7}
h3{font-size:1.15rem;margin:1.6em 0 .4em}
a{color:#a8431e}
code{background:#e9e5d8;border-radius:4px;padding:.05em .35em;font:.9em ui-monospace,Consolas,monospace;word-break:break-word}
pre{background:#1f1d19;color:#eee;padding:1rem;border-radius:8px;overflow:auto}pre code{background:none;color:inherit}
table{border-collapse:collapse;width:100%;margin:1em 0;font-size:.95rem}
th,td{border:1px solid #d3cdbd;padding:.5rem .6rem;text-align:left;vertical-align:top}th{background:#ebe7da}
blockquote{margin:1em 0;padding:.6rem 1rem;border-left:5px solid #d08a2e;background:#fbf1de;border-radius:0 8px 8px 0}
.lead{font-size:1.1rem}
.step{background:#fff;border:1px solid #ddd8c9;border-radius:14px;padding:1.2rem 1.3rem 1.1rem 4.3rem;margin:1.1rem 0;position:relative;box-shadow:0 1px 0 #e6e1d3}
.step>.n{position:absolute;left:1rem;top:1rem;width:2.4rem;height:2.4rem;border-radius:50%;background:#a8431e;color:#fff;font-weight:700;display:grid;place-items:center;font-size:1.15rem}
.step h3{margin:.1em 0 .5em;font-size:1.25rem}
.step ol,.step ul{padding-left:1.3rem;margin:.5em 0}.step li{margin:.35em 0}
.box{border-radius:10px;padding:.8rem 1rem;margin:1rem 0}
.info{background:#e7f1fb;border:1px solid #b9d4ee}.warn{background:#fdf0d8;border:1px solid #ecc57f}.ok{background:#e4f4e6;border:1px solid #a9d6ae}.bad{background:#fbe6e3;border:1px solid #eab0a8}
button.copy{font:inherit;font-weight:600;background:#a8431e;color:#fff;border:0;border-radius:999px;padding:.55rem 1.2rem;cursor:pointer}
button.copy.big{font-size:1.15rem;padding:.8rem 1.6rem}button.copy:hover{background:#8a3414}button.copy.done{background:#2e7d46}
button.mini{font:.8rem system-ui;background:#fff;border:1px solid #b9b3a2;border-radius:6px;padding:.15rem .5rem;cursor:pointer;margin-left:.4rem}
kbd{background:#fff;border:1px solid #b9b3a2;border-bottom-width:2px;border-radius:5px;padding:.05em .4em;font:.85em ui-monospace,Consolas,monospace}
textarea.code{width:100%;height:16rem;font:12px/1.4 ui-monospace,Consolas,monospace;border:1px solid #b9b3a2;border-radius:8px;padding:.6rem;background:#fff;color:#222}
details{margin:.8rem 0}summary{cursor:pointer;font-weight:600}
.small{font-size:.9rem;color:#5b564a}
.nowrap{white-space:nowrap}
@media(max-width:640px){body{font-size:17px}main{padding:1.2rem .8rem 4rem}.step{padding:3.7rem 1rem 1rem}.step>.n{left:1rem;top:.9rem}.nowrap{white-space:normal}table{display:block;overflow-x:auto}button.copy.big{width:100%}}
@media print{button{display:none}textarea.code{display:none}}
"""

COPY_JS = """
function copyText(text, btn, label) {
  const done = () => { if (!btn) return; const old = btn.dataset.old || btn.textContent; btn.dataset.old = old; btn.textContent = label || 'Copied ✓'; btn.classList.add('done'); setTimeout(() => { btn.textContent = old; btn.classList.remove('done'); }, 2200); };
  const fallback = () => { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { alert('Copying did not work. Please select the text and press Ctrl+C.'); } t.remove(); };
  if (navigator.clipboard && window.isSecureContext !== false) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const src = b.getAttribute('data-copy'); const el = src.charAt(0) === '#' ? document.querySelector(src) : null;
  copyText(el ? el.value : src, b, b.classList.contains('mini') ? 'Copied ✓' : 'Copied ✓ now paste it');
});
"""

def page(title, body, lang='en'):
    return ('<!DOCTYPE html>\n<html lang="%s"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<meta name="robots" content="noindex"><title>%s</title><style>%s</style></head><body><main>\n%s\n</main><script>%s</script></body></html>\n'
            % (lang, html.escape(title), CSS, body, COPY_JS))

def prop_row(name, what):
    return '<tr><td class="nowrap"><code>%s</code> <button class="mini" type="button" data-copy="%s">Copy name</button></td><td>%s</td></tr>' % (name, name, what)

START = """
<p class="small">Marín Franco website · set-up guide · written for someone who has never done this before</p>
<h1>Start here: put the website's “engine” online</h1>
<p class="lead">The website itself is only pictures and texts. To <b>save what you change in the admin</b>, to <b>receive messages from the contact form</b> and later to <b>take orders</b>, it needs a small free program that lives in <b>your own Google account</b>. You paste it in once. You do not have to understand it: you only <b>copy and paste</b>.</p>
<div class="box info"><b>Part 1</b> (about 15 minutes) gives you the admin, saving to your Drive folder and the contact form. <b>Part 2</b> (orders with Gelato and PayPal) can wait until Part 1 works. Everything is free.</div>
<div class="box warn"><b>Keep secret:</b> the admin key, the Gelato key and the PayPal secret are like bank passwords. Never paste them into a chat, an e-mail or the website. They only go into the two places this guide tells you.</div>

<h2>Part 1: the engine</h2>

<div class="step"><span class="n">1</span><h3>Open Google Apps Script</h3>
<ol>
<li>Open <a href="https://script.google.com" target="_blank" rel="noopener">script.google.com</a> in your browser. Use <b>the Google account that owns the folder <code>WebMarin</code></b> (the account you share with Andrés).</li>
<li>Click <b>New project</b> (top left). A page with a few lines of code opens.</li>
<li>Click the name <b>Untitled project</b> at the top, type <code>marinfranco-backend</code> and press OK.</li>
</ol></div>

<div class="step"><span class="n">2</span><h3>Paste the code</h3>
<ol>
<li>Click once inside the big code area (where the few lines are). Press <kbd>Ctrl</kbd>+<kbd>A</kbd> (selects everything), then <kbd>Delete</kbd>. The area is empty now.</li>
<li>Press this button: <button class="copy big" type="button" data-copy="#code">Copy the code</button></li>
<li>Click inside the empty code area and press <kbd>Ctrl</kbd>+<kbd>V</kbd> (paste). Many lines appear.</li>
<li>Press <kbd>Ctrl</kbd>+<kbd>S</kbd> to save.</li>
</ol>
<p class="small">This is code version <b>@@VERSION@@</b> (@@LINES@@ lines). On a Mac use <kbd>Cmd</kbd> instead of <kbd>Ctrl</kbd>.</p>
<details><summary>Show the code (you do not have to read it)</summary><textarea id="code" class="code" readonly spellcheck="false">@@CODE@@</textarea></details>
</div>

<div class="step"><span class="n">3</span><h3>Find the number of your Drive folder</h3>
<p><b>Which folder?</b> The folder called <code>WebMarin</code>: the shared folder you gave Andrés access to, the one where you extracted the project (you will see <code>index.html</code>, <code>admin</code>, <code>assets</code>, <code>backend</code>… inside it). It is <b>not</b> the <code>backend</code> folder inside it, and it is not the Apps Script page. The program will create its own sub-folders (<code>site-data</code>, <code>history</code>, <code>uploads</code>, <code>originals</code>…) inside <code>WebMarin</code>.</p>
<ol>
<li>Open <a href="https://drive.google.com" target="_blank" rel="noopener">drive.google.com</a> <b>in your browser</b> (the number can only be seen there, not in the Windows folder window). Open the folder <code>WebMarin</code>; it is the same folder as <code>G:\\Meine Ablage\\WebMarin</code> on your PC.</li>
<li>Look at the web address at the top of the browser. It looks like <code>https://drive.google.com/drive/folders/<b>1AbCdEf…xyz</b></code></li>
<li>The long part after <code>folders/</code> is the <b>folder ID</b> (the “number”). Select it, copy it and keep it ready for the next step. (If the address has a <code>?</code> at the end, copy only what comes before it.)</li>
</ol>
<p class="small">Not sure you are in the right folder? It is the one that contains <code>index.html</code> and <code>admin</code> directly. If you see only one folder called <code>WebMarin-project</code> or <code>marinfranco</code> inside it, that is fine too: still copy the ID of <code>WebMarin</code>, the one one level above.</p></div>

<div class="step"><span class="n">4</span><h3>Give the program three settings</h3>
<ol>
<li>In Apps Script click the <b>gear icon “Project settings”</b> in the menu on the left.</li>
<li>Scroll down to <b>Script properties</b> and click <b>Add script property</b>. Type the <b>name</b> exactly as below (the little button copies it) and the <b>value</b>. Repeat for each line, then press <b>Save script properties</b>.</li>
</ol>
<table><tr><th>Name</th><th>Value</th></tr>
@@ROWS1@@
</table>
<p class="small">Names must be written exactly like this: capital letters and an underscore. The website address can be changed later.</p></div>

<div class="step"><span class="n">5</span><h3>Create your admin password</h3>
<ol>
<li>Click the <b>&lt; &gt; “Editor”</b> icon in the left menu to go back to the code.</li>
<li>At the top there is a drop-down list of function names. Choose <code>makeAdminKey</code>, then press <b>Run</b>.</li>
<li>Google asks for permission. Click <b>Review permissions</b> → choose your account → if it says <i>“Google hasn't verified this app”</i> click <b>Advanced</b> → <b>Go to marinfranco-backend (unsafe)</b> → <b>Allow</b>. This warning is normal: it is your own program in your own account. (It needs to read and write your Drive folder and to send e-mail.)</li>
<li>If nothing seems to happen after you allowed it, press <b>Run</b> once more.</li>
<li>At the bottom, in the <b>Execution log</b>, you will see a line <code>Your admin key (copy it now …): …</code>. <b>Copy that key</b> and save it in a safe place (a password manager or a note only you can open). It is the password of the admin page.</li>
</ol></div>

<div class="step"><span class="n">6</span><h3>Switch it on (“Deploy”)</h3>
<ol>
<li>Top right: blue button <b>Deploy</b> → <b>New deployment</b>.</li>
<li>Click the <b>gear icon</b> next to “Select type” and choose <b>Web app</b>.</li>
<li>Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b>. (“Anyone” only lets people reach the website's engine; nobody can change anything without the admin key.)</li>
<li>Press <b>Deploy</b>. Copy the <b>Web app URL</b>, it ends with <code>/exec</code>.</li>
</ol></div>

<div class="step"><span class="n">7</span><h3>Send the address to me</h3>
<p>Paste the <b>Web app URL</b> into our chat (it is not a secret). I put it into the website and give you a new ready-to-upload file. Then:</p>
<ol>
<li>Upload that file to Cloudflare as you did before.</li>
<li>Open your website address followed by <code>/admin/</code>, enter the admin key from step 5. Under <b>Backups</b> it should say “Drive folder: set · Admin key: set”.</li>
</ol></div>

<div class="box ok"><b>Part 1 is done.</b> You can now add works, change prices, texts and the CV in the admin. Press <b>Save &amp; publish</b> and it is live at once. The contact form with attachments works too.</div>

<h2>Part 2: orders (do this later, with Gelato and PayPal)</h2>
<p>Add these in the same place as step 4 (Project settings → Script properties). Everything stays in <b>test mode</b> until you are happy.</p>
<table><tr><th>Name</th><th>Value</th></tr>
@@ROWS2@@
</table>
<ol>
<li><b>Gelato key:</b> you have it already. It goes <b>only</b> here (as <code>GELATO_KEY</code>), nowhere else.</li>
<li><b>PayPal test keys:</b> open <a href="https://developer.paypal.com" target="_blank" rel="noopener">developer.paypal.com</a>, log in with the PayPal Business account → <b>Apps &amp; Credentials</b> → choose <b>Sandbox</b> → <b>Create App</b>. Copy the <b>Client ID</b> and the <b>Secret</b>. The Client ID also goes into the admin (<b>Shop settings → PayPal Client ID</b>).</li>
<li><b>Products:</b> in the admin open <b>Prints &amp; merch</b>. The Gelato product codes you chose are already filled in. For every product enter your price and the shipping price, tick <b>Sell this product</b>, tick the works that should offer products (Works tab, column <i>Prints</i>), then <b>Publish</b>. The page shows what is still missing. <b>More products later:</b> at the bottom of the product list use <b>Add products from Gelato</b>: paste a <b>Product UID</b> (or many, one per line, or choose Gelato's price-list file) and press Add products. The admin fills in sizes and colours; you only type the price of each size.</li>
<li><b>Product photos (optional):</b> under each product you can upload a plain photo of the real Gelato product, then drag the dashed frame to where the print goes. Customers then see the artwork on your real product instead of a drawing.</li>
<li>Press <b>Test backend</b> in the same page: it should say that PayPal and Gelato are connected.</li>
<li>Place a test order on the website with a PayPal <i>sandbox</i> buyer. You receive an e-mail; with <code>POD_LIVE</code> empty nothing is sent to Gelato.</li>
</ol>
<div class="box warn">Real money only after all tests: <code>PAYPAL_MODE</code> = <code>live</code> (with the live keys), <code>GELATO_DRAFT</code> = <code>no</code>, <code>POD_LIVE</code> = <code>yes</code>. Do it together with me; <code>backend/SETUP.html</code> has the full checklist.</div>

<h2>Later: when I send you a new <code>Code.gs</code></h2>
<ol>
<li>Open your project at <a href="https://script.google.com" target="_blank" rel="noopener">script.google.com</a>.</li>
<li>Repeat <b>step 2</b> (select all, delete, paste the new code, save). A new <b>START-HERE.html</b> always contains the newest code.</li>
<li><b>Deploy → Manage deployments</b> → the pencil icon ✏ → <b>Version: New version</b> → <b>Deploy</b>. The web address stays the same. (If Google asks for a new permission, run any function once and allow it.)</li>
</ol>

<h2>If something does not work</h2>
<ul>
<li><b>I cannot find “Script properties”:</b> click the gear icon (Project settings) on the left and scroll down.</li>
<li><b>No window opens when I press Run:</b> allow pop-ups for script.google.com.</li>
<li><b>The Execution log is empty:</b> choose <code>makeAdminKey</code> in the drop-down and press <b>Run</b> first.</li>
<li><b>The admin says the key is wrong:</b> copy the key again, without spaces before or after. After 10 wrong tries the admin waits 15 minutes.</li>
<li><b>Anything else:</b> tell me what you see (a screenshot helps) and I will tell you the next click.</li>
</ul>
"""

def start_here():
    code = read('backend', 'Code.gs')
    m = re.search(r"VERSION\s*=\s*'([^']+)'", code)
    version = m.group(1) if m else '?'
    rows1 = '\n'.join([
        prop_row('OWNER_EMAIL', 'the e-mail address where messages and orders should arrive (the artist\'s address)'),
        prop_row('DRIVE_FOLDER_ID', 'the folder ID from step 3'),
        prop_row('SITE_URL', 'the address of the website, <b>without</b> a “/” at the end (the address you see when you open the site)'),
    ])
    rows2 = '\n'.join([
        prop_row('GELATO_KEY', 'your Gelato API key <b>(secret)</b>'),
        prop_row('GELATO_DRAFT', '<code>yes</code>: Gelato only creates a <i>draft</i> order, nothing is printed or charged while testing'),
        prop_row('PAYPAL_MODE', '<code>sandbox</code> (testing)'),
        prop_row('PAYPAL_CLIENT_ID', 'Client ID of the PayPal <i>sandbox</i> app'),
        prop_row('PAYPAL_SECRET', 'Secret of the same PayPal app <b>(secret)</b>'),
        prop_row('POD_LIVE', '<b>leave empty</b> until everything is tested'),
    ])
    body = (START.replace('@@VERSION@@', html.escape(version)).replace('@@LINES@@', str(code.count('\n') + 1))
            .replace('@@ROWS1@@', rows1).replace('@@ROWS2@@', rows2)
            .replace('@@CODE@@', '\n' + html.escape(code, quote=False)))
    write('START-HERE.html', page('Start here: set up the website engine', body))
    return version

def convert(md_name, out_name, lang):
    try:
        import markdown
    except ImportError:
        print('skipped %s (pip install markdown)' % out_name); return
    text = read(md_name)
    title = (re.search(r'^#\s+(.+)$', text, re.M) or [None, out_name])[1]
    body = markdown.markdown(text, extensions=['tables', 'fenced_code', 'sane_lists'])
    write(out_name, page(re.sub(r'[`*]', '', title), body, lang))

if __name__ == '__main__':
    v = start_here()
    convert('HANDOVER.md', 'HANDOVER.html', 'en')
    convert('HANDOVER.es.md', 'HANDOVER.es.html', 'es')
    convert(os.path.join('backend', 'SETUP.md'), os.path.join('backend', 'SETUP.html'), 'en')
    print('START-HERE.html contains Code.gs version', v)

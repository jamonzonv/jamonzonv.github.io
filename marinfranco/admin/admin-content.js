/* Admin, part 2: the editors for works (add / edit / hide / for sale), the home slideshow, texts, CV, "Ask Claude" and backups.
   admin.js (loaded first) provides window.ADMIN: the state S, sign-in, saving and the shop panels. */
(() => {
'use strict';
const X = window.ADMIN, { el, $, field, tx } = X;
const I = window.I18N || { en: {}, es: {}, de: {} };

/* ───────────── strings ───────────── */
X.addStrings({
  en: {
    'se.host': 'Website host (for the privacy policy)', 'se.host.unset': '— not set —', 'se.host.other': 'Another provider…', 'se.host.help': 'Where the website files are hosted. The privacy policy must name the real provider, because it receives visitors’ IP addresses.',
    'w.th.shown': 'On website', 'w.vis': 'Visibility', 'w.vis.shown': 'Shown on the website', 'w.vis.hidden': 'Hidden', 'w.bulk.show': 'Show on the website', 'w.bulk.hide': 'Hide from the website',
    'tab.texts': 'Texts', 'tab.cv': 'CV', 'tab.claude': 'Ask Claude', 'tab.backups': 'Backups', 'preview': 'Preview', 'signout': 'Sign out',
    'lg.help': 'Sign in with the admin key. Your changes go live the moment you press Publish.', 'lg.key': 'Admin key', 'lg.go': 'Sign in', 'lg.checking': 'Checking…', 'lg.remember': 'Stay signed in on this device (only on your own computer)',
    'lg.url': 'Backend address', 'lg.url.help': 'The address ending in /exec that you got when you set up the backend (backend/SETUP.md). You only enter it once on each device.', 'lg.badurl': 'That does not look like a backend address (https://script.google.com/macros/s/…/exec).', 'lg.network': 'Could not reach the backend. Check your internet connection and the address.',
    'lg.lost': 'Lost the key? Open the backend project at script.google.com → Project Settings → Script properties → ADMIN_KEY.', 'lg.changeurl': 'Use a different backend address',
    'err.denied': 'Wrong key.', 'err.locked': 'Too many wrong keys. Wait 15 minutes and try again.', 'err.not_configured': 'The backend has no admin key yet. In the backend project run the function makeAdminKey (backend/SETUP.md, step “Admin key”).',
    'err.conflict': 'Somebody saved a newer version in the meantime.', 'err.too_big': 'Too much data or file too large.', 'err.bad_file': 'This file type is not allowed (use JPG, PNG or WebP).', 'err.invalid': 'The data was refused as invalid ({d}).', 'err.folder_not_found': 'The Drive folder in DRIVE_FOLDER_ID cannot be opened.', 'err.not_found': 'Not found (the version may be older than the last 40).', 'err.other': 'Error: {e}',
    'pu.conflict': 'Somebody (maybe you on another device) published a newer version (no. {n}) after you opened this page. Publishing now will replace it with your version. Publish anyway?', 'pu.ok': 'Published. Version {n} is live now.',
    'w.add': '＋ Add a work', 'w.edit': 'Edit', 'w.badge.new': 'new', 'w.badge.hidden': 'hidden', 'w.badge.edited': 'edited',
    'we.title.new': 'Add a work', 'we.title.edit': 'Edit work', 'we.image': 'Photo of the work', 'we.image.help': 'JPG, PNG or WebP. It is shrunk to 2400 px on the long side in your browser before it is uploaded. For prints, keep the large original file separately (see the Prints & merch tab).', 'we.image.pick': 'Choose a photo or drop it here', 'we.image.replace': 'Replace the photo', 'we.image.err': 'This photo could not be read. Save it as JPG and try again.',
    'we.name': 'Title', 'we.year': 'Year', 'we.yearlabel': 'Year, written out (optional)', 'we.yearlabel.help': 'e.g. 2016–2018 for a long project. Leave empty normally.', 'we.cat': 'Type', 'we.medium': 'Medium', 'we.medium.new': '＋ A new medium…', 'we.family': 'Group in the filter', 'we.mname': 'Name of the medium ({lang})',
    'we.w': 'Width (cm)', 'we.h': 'Height (cm)', 'we.size.help': 'The size is used for the room view and for the wall scene. Measure the artwork itself, not the frame.',
    'we.hide': 'Hide this work from the website', 'we.hide.help': 'It stays here and can come back any time.', 'we.sale': 'Is it for sale?',
    'we.sale.nfs': 'No — not for sale', 'we.sale.inquire': 'On request — visitors can ask about it', 'we.sale.available': 'Yes — for sale (shows a price and a Buy button)', 'we.sale.reserved': 'Reserved for someone', 'we.sale.sold': 'Sold', 'we.sale.collection': 'In a private collection',
    'we.price': 'Price (EUR)', 'we.ship': 'Shipping inside the EU (EUR, optional)', 'we.ship.help': 'Empty = the standard price from Shop settings.', 'we.prints': 'Also offer prints & merch of this work', 'we.prints.help': 'Needs the Prints & merch tab to be set up.',
    'we.save': 'Save', 'we.cancel': 'Cancel', 'we.delete': 'Delete this work', 'we.delete.q': 'Delete “{t}” from the website? The photo stays in your Google Drive folder.', 'we.reset': 'Undo my changes to this work', 'we.reset.q': 'Go back to the original details of “{t}”?',
    'we.e.title': 'Please give the work a title.', 'we.e.image': 'Please choose a photo of the work.', 'we.e.price': 'A work that is for sale needs a price.', 'we.e.year': 'The year looks wrong.', 'we.e.mname': 'Please type the medium name in English, Spanish and German.', 'we.uploading': 'Uploading the photo…', 'we.saved': 'Saved here. Press Publish to put it on the website.',
    'hs.title': 'Slideshow on the home page', 'hs.help': 'The big pictures at the top of the home page. {n} works are shown, in this order.', 'hs.default': 'Using the default selection.', 'hs.custom': 'Customise', 'hs.reset': 'Back to the default selection', 'hs.add': 'Add a work…', 'hs.up': 'Move up', 'hs.down': 'Move down', 'hs.remove': 'Remove',
    'tx.title': 'Texts on the website', 'tx.help': 'Change any wording of the site, in all three languages. A field that is empty or identical to the original keeps the original text. Keep placeholders such as {year} or {n} exactly as they are. The legal pages are generated from the seller details and cannot be edited here.',
    'tx.group': 'Part of the site', 'tx.search': 'Search a word', 'tx.g.home': 'Home page', 'tx.g.about': 'About', 'tx.g.work': 'Works & viewer', 'tx.g.cv': 'CV headings', 'tx.g.shop': 'Shop & Circle', 'tx.g.contact': 'Contact form & e-mails', 'tx.g.checkout': 'Prints & checkout', 'tx.g.menu': 'Menu, footer, titles', 'tx.g.all': 'Everything',
    'tx.n': '{n} texts', 'tx.changed': 'changed', 'tx.reset': 'Restore the original', 'tx.ph': 'The placeholders (the words in { }) must stay exactly as in the original.', 'tx.orig': 'Original',
    'cv.title': 'CV', 'cv.help': 'Education and exhibitions as shown in the CV section. Until you change a list it shows the default one.', 'cv.edu': 'Education', 'cv.exh': 'Exhibitions', 'cv.default': 'Using the default list.', 'cv.edit': 'Edit this list', 'cv.back': 'Back to the default list', 'cv.add': '＋ Add an entry', 'cv.sort': 'Sort by year, newest first',
    'cv.year': 'Year', 'cv.etitle': 'Title of the exhibition', 'cv.what': 'What was shown', 'cv.kind': 'Kind', 'cv.venue': 'Place / institution', 'cv.city': 'City, country', 'cv.text': 'Text ({lang})', 'cv.remove.q': 'Remove this entry?',
    'ai.title': 'Ask Claude to change the website', 'ai.help': 'Anything this admin page cannot do (new sections, a different look, new features) can be done by your own Claude session, working on the project folder. Choose what you want, fill in the details, copy the prompt and paste it into Claude. Everything you need to tell Claude about this project is in the prompt.',
    'ai.task': 'What do you want to do?', 'ai.lang': 'Claude should answer in', 'ai.t.work': 'Add a new work (a painting or drawing)', 'ai.t.text': 'Change a text on the site', 'ai.t.cv': 'Add an exhibition to the CV', 'ai.t.price': 'Change availability or prices of works', 'ai.t.layout': 'Change the look (colours, fonts, layout)', 'ai.t.feature': 'Add a new feature or section', 'ai.t.fix': 'Something is wrong / broken', 'ai.t.free': 'Something else (free request)',
    'ai.f.photo': 'File name of the photo in the project folder', 'ai.f.title': 'Title', 'ai.f.year': 'Year', 'ai.f.medium': 'Medium', 'ai.f.size': 'Size (width × height in cm)', 'ai.f.sale': 'For sale?', 'ai.f.sale.no': 'No, not for sale', 'ai.f.sale.ask': 'On request', 'ai.f.sale.yes': 'Yes, for sale', 'ai.f.price': 'Price in EUR',
    'ai.f.where': 'Where on the site (section or the sentence as it is now)', 'ai.f.new': 'How it should read (the new text, in the languages you have)', 'ai.f.exh': 'Exhibition: year, title, place, solo or group show', 'ai.f.what': 'Describe what you want', 'ai.f.which': 'Which works and what should change',
    'ai.prompt': 'Your prompt (copy it and paste it into Claude)', 'ai.copy': 'Copy the prompt', 'ai.copied': 'Copied. Paste it into your Claude session.', 'ai.brief': 'Project briefing only', 'ai.brief.help': 'Paste this at the start of a new Claude chat to tell Claude what this project is and what the rules are. The prompts above already include it.', 'ai.brief.copy': 'Copy the briefing',
    'ai.admin.note': 'Tip: texts, the CV, works, prices and the home slideshow are quicker to change with the tabs of this page. Ask Claude for anything beyond that.',
    'bk.title': 'Backups & history', 'bk.help': 'Every time you press Publish the previous version is kept (the last 40). You can go back to any of them. Restoring creates a new version, so you can always undo it.', 'bk.now': 'Live version: {n}', 'bk.none': 'Nothing has been published yet.',
    'bk.show': 'Show the history', 'bk.restore': 'Restore', 'bk.restore.q': 'Restore version {n}? Your unpublished changes on this page will be lost.', 'bk.restored': 'Version {n} restored and published as version {m}.', 'bk.empty': 'No older versions yet.', 'bk.ver': 'Version {n}', 'bk.size': '{n} KB',
    'bk.dl': 'Download everything (JSON)', 'bk.dl.site': 'Download shop.json for the site files', 'bk.dl.site.help': 'The website reads its data live from the backend. This file is the same data, to put into assets/data/shop.json so the page also works when the backend is slow. tools/build-deploy.py can do it for you.', 'bk.import': 'Import a JSON file', 'bk.imported': 'Imported. Press Publish to make it live.', 'bk.importfail': 'That file could not be read.',
    'bk.backend': 'Backend', 'bk.backend.v': 'Backend version {v}. Drive folder: {f}. Admin key: {k}.', 'bk.yes': 'set', 'bk.no': 'missing',
    'pd.files.help': 'The printer needs a large, sharp file (an A0 print needs roughly 5000 × 7000 px). The easiest way: keep the full-quality original of each work in your shared Google Drive folder “originals” and name it exactly like the work (the file name is shown below, e.g. bahia-solano.jpg). The order then uses it automatically, and the numbered digital edition sends that same file to the buyer. The two address fields are only for special cases: anything you type there wins over the original.',
    'pd.files.orig': 'Original and detail picture', 'pd.files.ph': 'empty = the original in Drive',
    'or.found': 'Found: {n} ({s})', 'or.missing': 'Missing. Name the file {n}', 'ms.ready': 'Detail picture ready (sharp details possible).', 'ms.missing': 'No detail picture yet: customers can only cut details from the website picture (lower quality). Upload the sharp file to make it.', 'ms.err': 'The original was saved, but this browser could not read the file to make the detail picture. Use a JPG, PNG or WebP file.', 'or.up': 'Upload the sharp file…', 'or.up.busy': 'Uploading…', 'or.toobig': 'This file is too large to upload here (about 20 MB at most). Copy it by hand into the Drive folder “originals” and name it {n}.', 'or.done': 'Saved in Drive (original and detail picture).', 'or.check': 'Checking the Drive folder…', 'or.nobackend': 'Could not read the folder.',
    'we.orig': 'High-quality original (optional)', 'we.orig.help': 'Kept in your Drive folder “originals”, never shown on the website. It is what gets printed and what buyers of a digital edition receive. Up to about 20 MB here; larger files: copy them into that folder yourself and name them {n}.', 'we.orig.pick': 'Choose the original file', 'we.orig.chosen': 'Will be saved with the work: {n}'
  },
  es: {
    'se.host': 'Alojamiento del sitio (para la política de privacidad)', 'se.host.unset': '— sin definir —', 'se.host.other': 'Otro proveedor…', 'se.host.help': 'Dónde están alojados los archivos del sitio. La política de privacidad debe nombrar al proveedor real, porque recibe las direcciones IP de los visitantes.',
    'w.th.shown': 'En el sitio', 'w.vis': 'Visibilidad', 'w.vis.shown': 'Visibles en el sitio', 'w.vis.hidden': 'Ocultas', 'w.bulk.show': 'Mostrar en el sitio', 'w.bulk.hide': 'Ocultar del sitio',
    'tab.texts': 'Textos', 'tab.cv': 'CV', 'tab.claude': 'Pedir a Claude', 'tab.backups': 'Copias', 'preview': 'Vista previa', 'signout': 'Salir',
    'lg.help': 'Entra con la clave de administrador. Los cambios se publican en el momento en que pulsas Publicar.', 'lg.key': 'Clave de administrador', 'lg.go': 'Entrar', 'lg.checking': 'Comprobando…', 'lg.remember': 'Mantener la sesión en este dispositivo (solo en tu propio ordenador)',
    'lg.url': 'Dirección del backend', 'lg.url.help': 'La dirección que termina en /exec que obtuviste al configurar el backend (backend/SETUP.md). Solo se introduce una vez en cada dispositivo.', 'lg.badurl': 'Eso no parece una dirección de backend (https://script.google.com/macros/s/…/exec).', 'lg.network': 'No se pudo contactar con el backend. Revisa tu conexión y la dirección.',
    'lg.lost': '¿Perdiste la clave? Abre el proyecto del backend en script.google.com → Configuración del proyecto → Propiedades de la secuencia de comandos → ADMIN_KEY.', 'lg.changeurl': 'Usar otra dirección de backend',
    'err.denied': 'Clave incorrecta.', 'err.locked': 'Demasiadas claves incorrectas. Espera 15 minutos e inténtalo de nuevo.', 'err.not_configured': 'El backend todavía no tiene clave de administrador. En el proyecto del backend ejecuta la función makeAdminKey (backend/SETUP.md, paso «Clave de administrador»).',
    'err.conflict': 'Alguien guardó una versión más reciente mientras tanto.', 'err.too_big': 'Demasiados datos o archivo demasiado grande.', 'err.bad_file': 'Este tipo de archivo no está permitido (usa JPG, PNG o WebP).', 'err.invalid': 'Los datos se rechazaron por no ser válidos ({d}).', 'err.folder_not_found': 'No se puede abrir la carpeta de Drive de DRIVE_FOLDER_ID.', 'err.not_found': 'No encontrado (la versión puede ser anterior a las últimas 40).', 'err.other': 'Error: {e}',
    'pu.conflict': 'Alguien (quizá tú en otro dispositivo) publicó una versión más reciente (n.º {n}) después de que abrieras esta página. Si publicas ahora, la sustituirás por tu versión. ¿Publicar de todos modos?', 'pu.ok': 'Publicado. La versión {n} ya está en línea.',
    'w.add': '＋ Añadir una obra', 'w.edit': 'Editar', 'w.badge.new': 'nueva', 'w.badge.hidden': 'oculta', 'w.badge.edited': 'editada',
    'we.title.new': 'Añadir una obra', 'we.title.edit': 'Editar obra', 'we.image': 'Foto de la obra', 'we.image.help': 'JPG, PNG o WebP. Se reduce a 2400 px en el lado largo en tu navegador antes de subirla. Para impresiones, guarda aparte el archivo grande original (ver pestaña Impresiones y merch).', 'we.image.pick': 'Elige una foto o suéltala aquí', 'we.image.replace': 'Cambiar la foto', 'we.image.err': 'No se pudo leer esta foto. Guárdala como JPG e inténtalo de nuevo.',
    'we.name': 'Título', 'we.year': 'Año', 'we.yearlabel': 'Año escrito a mano (opcional)', 'we.yearlabel.help': 'p. ej. 2016–2018 para un proyecto largo. Normalmente se deja vacío.', 'we.cat': 'Tipo', 'we.medium': 'Técnica', 'we.medium.new': '＋ Una técnica nueva…', 'we.family': 'Grupo en el filtro', 'we.mname': 'Nombre de la técnica ({lang})',
    'we.w': 'Ancho (cm)', 'we.h': 'Alto (cm)', 'we.size.help': 'El tamaño se usa para la vista en sala y la escena en la pared. Mide la obra, no el marco.',
    'we.hide': 'Ocultar esta obra en el sitio', 'we.hide.help': 'Se queda aquí y puede volver cuando quieras.', 'we.sale': '¿Está a la venta?',
    'we.sale.nfs': 'No — no está a la venta', 'we.sale.inquire': 'Bajo consulta — los visitantes pueden preguntar', 'we.sale.available': 'Sí — a la venta (muestra precio y botón de compra)', 'we.sale.reserved': 'Reservada para alguien', 'we.sale.sold': 'Vendida', 'we.sale.collection': 'En una colección privada',
    'we.price': 'Precio (EUR)', 'we.ship': 'Envío dentro de la UE (EUR, opcional)', 'we.ship.help': 'Vacío = el precio estándar de Ajustes de tienda.', 'we.prints': 'Ofrecer también impresiones y merch de esta obra', 'we.prints.help': 'Requiere configurar la pestaña Impresiones y merch.',
    'we.save': 'Guardar', 'we.cancel': 'Cancelar', 'we.delete': 'Eliminar esta obra', 'we.delete.q': '¿Eliminar «{t}» del sitio? La foto se queda en tu carpeta de Google Drive.', 'we.reset': 'Deshacer mis cambios en esta obra', 'we.reset.q': '¿Volver a los datos originales de «{t}»?',
    'we.e.title': 'Escribe un título para la obra.', 'we.e.image': 'Elige una foto de la obra.', 'we.e.price': 'Una obra a la venta necesita un precio.', 'we.e.year': 'El año parece incorrecto.', 'we.e.mname': 'Escribe el nombre de la técnica en inglés, español y alemán.', 'we.uploading': 'Subiendo la foto…', 'we.saved': 'Guardado aquí. Pulsa Publicar para ponerlo en el sitio.',
    'hs.title': 'Presentación de la página de inicio', 'hs.help': 'Las imágenes grandes de arriba en la página de inicio. Se muestran {n} obras, en este orden.', 'hs.default': 'Usando la selección por defecto.', 'hs.custom': 'Personalizar', 'hs.reset': 'Volver a la selección por defecto', 'hs.add': 'Añadir una obra…', 'hs.up': 'Subir', 'hs.down': 'Bajar', 'hs.remove': 'Quitar',
    'tx.title': 'Textos del sitio', 'tx.help': 'Cambia cualquier texto del sitio, en los tres idiomas. Un campo vacío o igual al original conserva el texto original. Mantén los marcadores como {year} o {n} exactamente como están. Las páginas legales se generan con los datos del vendedor y no se editan aquí.',
    'tx.group': 'Parte del sitio', 'tx.search': 'Buscar una palabra', 'tx.g.home': 'Página de inicio', 'tx.g.about': 'Sobre mí', 'tx.g.work': 'Obras y visor', 'tx.g.cv': 'Títulos del CV', 'tx.g.shop': 'Tienda y Círculo', 'tx.g.contact': 'Formulario y correos', 'tx.g.checkout': 'Impresiones y pago', 'tx.g.menu': 'Menú, pie, títulos', 'tx.g.all': 'Todo',
    'tx.n': '{n} textos', 'tx.changed': 'cambiado', 'tx.reset': 'Restaurar el original', 'tx.ph': 'Los marcadores (las palabras entre { }) deben quedar exactamente como en el original.', 'tx.orig': 'Original',
    'cv.title': 'CV', 'cv.help': 'Formación y exposiciones como aparecen en la sección CV. Mientras no cambies una lista, se muestra la de por defecto.', 'cv.edu': 'Formación', 'cv.exh': 'Exposiciones', 'cv.default': 'Usando la lista por defecto.', 'cv.edit': 'Editar esta lista', 'cv.back': 'Volver a la lista por defecto', 'cv.add': '＋ Añadir una entrada', 'cv.sort': 'Ordenar por año, la más reciente primero',
    'cv.year': 'Año', 'cv.etitle': 'Título de la exposición', 'cv.what': 'Qué se mostró', 'cv.kind': 'Tipo', 'cv.venue': 'Lugar / institución', 'cv.city': 'Ciudad, país', 'cv.text': 'Texto ({lang})', 'cv.remove.q': '¿Quitar esta entrada?',
    'ai.title': 'Pide a Claude que cambie el sitio', 'ai.help': 'Todo lo que esta página de administración no puede hacer (secciones nuevas, otro aspecto, funciones nuevas) lo puede hacer tu propia sesión de Claude trabajando sobre la carpeta del proyecto. Elige qué quieres, completa los datos, copia el prompt y pégalo en Claude. Todo lo que Claude necesita saber de este proyecto va dentro del prompt.',
    'ai.task': '¿Qué quieres hacer?', 'ai.lang': 'Claude debe responder en', 'ai.t.work': 'Añadir una obra nueva (pintura o dibujo)', 'ai.t.text': 'Cambiar un texto del sitio', 'ai.t.cv': 'Añadir una exposición al CV', 'ai.t.price': 'Cambiar disponibilidad o precios de obras', 'ai.t.layout': 'Cambiar el aspecto (colores, tipografías, diseño)', 'ai.t.feature': 'Añadir una función o sección nueva', 'ai.t.fix': 'Algo está mal / roto', 'ai.t.free': 'Otra cosa (petición libre)',
    'ai.f.photo': 'Nombre del archivo de la foto en la carpeta del proyecto', 'ai.f.title': 'Título', 'ai.f.year': 'Año', 'ai.f.medium': 'Técnica', 'ai.f.size': 'Tamaño (ancho × alto en cm)', 'ai.f.sale': '¿A la venta?', 'ai.f.sale.no': 'No, no está a la venta', 'ai.f.sale.ask': 'Bajo consulta', 'ai.f.sale.yes': 'Sí, a la venta', 'ai.f.price': 'Precio en EUR',
    'ai.f.where': 'Dónde en el sitio (sección o la frase tal como está ahora)', 'ai.f.new': 'Cómo debe quedar (el texto nuevo, en los idiomas que tengas)', 'ai.f.exh': 'Exposición: año, título, lugar, individual o colectiva', 'ai.f.what': 'Describe lo que quieres', 'ai.f.which': 'Qué obras y qué debe cambiar',
    'ai.prompt': 'Tu prompt (cópialo y pégalo en Claude)', 'ai.copy': 'Copiar el prompt', 'ai.copied': 'Copiado. Pégalo en tu sesión de Claude.', 'ai.brief': 'Solo el briefing del proyecto', 'ai.brief.help': 'Pega esto al empezar un chat nuevo con Claude para explicarle qué es este proyecto y cuáles son las reglas. Los prompts de arriba ya lo incluyen.', 'ai.brief.copy': 'Copiar el briefing',
    'ai.admin.note': 'Consejo: textos, CV, obras, precios y la presentación de inicio se cambian más rápido con las pestañas de esta página. Pide a Claude lo que vaya más allá.',
    'bk.title': 'Copias e historial', 'bk.help': 'Cada vez que pulsas Publicar se guarda la versión anterior (las últimas 40). Puedes volver a cualquiera. Restaurar crea una versión nueva, así que siempre se puede deshacer.', 'bk.now': 'Versión en línea: {n}', 'bk.none': 'Todavía no se ha publicado nada.',
    'bk.show': 'Ver el historial', 'bk.restore': 'Restaurar', 'bk.restore.q': '¿Restaurar la versión {n}? Se perderán los cambios sin publicar de esta página.', 'bk.restored': 'Versión {n} restaurada y publicada como versión {m}.', 'bk.empty': 'Aún no hay versiones anteriores.', 'bk.ver': 'Versión {n}', 'bk.size': '{n} KB',
    'bk.dl': 'Descargar todo (JSON)', 'bk.dl.site': 'Descargar shop.json para los archivos del sitio', 'bk.dl.site.help': 'El sitio lee sus datos en vivo desde el backend. Este archivo contiene los mismos datos, para ponerlo en assets/data/shop.json y que la página también funcione si el backend va lento. tools/build-deploy.py puede hacerlo por ti.', 'bk.import': 'Importar un archivo JSON', 'bk.imported': 'Importado. Pulsa Publicar para ponerlo en línea.', 'bk.importfail': 'No se pudo leer ese archivo.',
    'bk.backend': 'Backend', 'bk.backend.v': 'Versión del backend {v}. Carpeta de Drive: {f}. Clave de administrador: {k}.', 'bk.yes': 'definida', 'bk.no': 'falta',
    'pd.files.help': 'La imprenta necesita un archivo grande y nítido (una impresión A0 necesita unos 5000 × 7000 px). Lo más fácil: guarda el original en máxima calidad de cada obra en tu carpeta compartida de Google Drive «originals» y llámalo exactamente como la obra (abajo se muestra el nombre, p. ej. bahia-solano.jpg). El pedido lo usa automáticamente, y la edición digital numerada envía ese mismo archivo al comprador. Los dos campos de dirección son solo para casos especiales: lo que escribas ahí tiene prioridad sobre el original.',
    'pd.files.orig': 'Original e imagen de detalle', 'pd.files.ph': 'vacío = el original en Drive',
    'or.found': 'Encontrado: {n} ({s})', 'or.missing': 'Falta. Llama al archivo {n}', 'ms.ready': 'Imagen de detalle lista (se pueden elegir detalles nítidos).', 'ms.missing': 'Aún no hay imagen de detalle: los clientes solo pueden recortar detalles de la imagen del sitio (menor calidad). Sube el archivo nítido para crearla.', 'ms.err': 'El original se guardó, pero este navegador no pudo leer el archivo para crear la imagen de detalle. Usa un archivo JPG, PNG o WebP.', 'or.up': 'Subir el archivo nítido…', 'or.up.busy': 'Subiendo…', 'or.toobig': 'Este archivo es demasiado grande para subirlo aquí (unos 20 MB como máximo). Cópialo a mano a la carpeta de Drive «originals» y llámalo {n}.', 'or.done': 'Guardado en Drive (original e imagen de detalle).', 'or.check': 'Comprobando la carpeta de Drive…', 'or.nobackend': 'No se pudo leer la carpeta.',
    'we.orig': 'Original en alta calidad (opcional)', 'we.orig.help': 'Se guarda en tu carpeta de Drive «originals» y nunca se muestra en el sitio. Es lo que se imprime y lo que reciben quienes compran una edición digital. Hasta unos 20 MB aquí; archivos más grandes: cópialos tú a esa carpeta y llámalos {n}.', 'we.orig.pick': 'Elegir el archivo original', 'we.orig.chosen': 'Se guardará con la obra: {n}'
  }
});

/* ───────────── small helpers ───────────── */
const slug = s => String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 56) || 'work';
const effText = (l, k) => (X.S.texts[l] && X.S.texts[l][k]) || (I[l] && I[l][k]) || (I.en && I.en[k]) || '';
const listOf = a => a.map(w => w.id);
const L3 = ['en', 'es', 'de'];
const FAMILIES = [['oil', 'work.medium.oil'], ['pastel', 'work.medium.pastel'], ['pencil', 'work.medium.pencil'], ['etching', 'work.medium.etching']];
const famOf = key => {
  const w = (window.WORKS || []).find(x => x.medium === key); if (w && w.family) return w.family;
  const a = X.S.works.added.find(x => x.medium === key); if (a && a.family) return a.family;
  return /^oil/.test(key) ? 'oil' : /etching/.test(key) ? 'etching' : /pastel/.test(key) ? 'pastel' : 'pencil';
};
const mediaKeys = () => {
  const ks = new Set(Object.keys(I.en).filter(k => /^medium\.[\w]+$/.test(k)).map(k => k.slice(7)));
  L3.forEach(l => Object.keys(X.S.texts[l] || {}).forEach(k => { if (/^medium\.[\w]+$/.test(k)) ks.add(k.slice(7)); }));
  return [...ks];
};
const dl = (name, text, type = 'application/json') => { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.appendChild(a); a.click(); a.remove(); };
const copy = async text => { try { await navigator.clipboard.writeText(text); } catch (e) { const t = el('textarea', { style: 'position:fixed;opacity:0' }); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) { /* ignore */ } t.remove(); } };

/* ───────────── modal ───────────── */
function modal(title, body, foot) {
  const prev = document.activeElement;
  const root = el('div', { class: 'ad-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('div', { class: 'ad-dlg' }, [el('h2', { text: title }), body, foot]));
  const close = () => { root.remove(); document.removeEventListener('keydown', onKey); document.body.classList.remove('modal-open'); if (prev && prev.focus) prev.focus(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey); document.body.classList.add('modal-open'); document.body.appendChild(root);
  const f = root.querySelector('input,select,textarea,button'); if (f) f.focus();
  return { close, root };
}

/* ───────────── pictures: shrink in the browser, work out ratio and main colour, upload to Drive ───────────── */
async function readPhoto(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
  const s = document.createElement('canvas'); s.width = s.height = 8; const sg = s.getContext('2d'); sg.drawImage(c, 0, 0, 8, 8);
  const px = sg.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < px.length; i += 4) { r += px[i]; gg += px[i + 1]; b += px[i + 2]; }
  const n = px.length / 4, hex = '#' + [r, gg, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('');
  const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9));
  if (!blob) throw new Error('encode');
  return { blob, r: Math.round((bmp.width / bmp.height) * 10000) / 10000, c: hex, url: URL.createObjectURL(blob), name: (file.name || 'work').replace(/\.\w+$/, '') + '.jpg' };
}
const toB64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(blob); });
async function uploadPhoto(p) {
  const j = await X.api('admin_upload', { name: p.name, mime: 'image/jpeg', b64: await toB64(p.blob) });
  if (!j || !j.ok) throw Object.assign(new Error('upload'), { j });
  return j.id;
}

/* ───────────── high-quality originals (Google Drive folder "originals") ───────────── */
const ORIG = { map: null, masters: new Set(), busy: null };
const stem = n => String(n).replace(/\.[^.]+$/, '').toLowerCase();
const mb = n => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const ORIG_MAX = 20 * 1048576;
function loadOriginals(force) {
  if (ORIG.map && !force) return Promise.resolve(ORIG.map);
  if (!ORIG.busy || force) ORIG.busy = X.api('admin_originals').then(j => { if (!j || !j.ok) throw new Error((j && j.error) || 'x'); ORIG.map = new Map(j.items.map(f => [stem(f.name), f])); ORIG.masters = new Set(j.masters || []); return ORIG.map; }).finally(() => { ORIG.busy = null; });
  return ORIG.busy;
}
async function sendOriginal(workId, file) {
  if (file.size > ORIG_MAX) throw Object.assign(new Error('big'), { big: true });
  const mime = file.type || (/\.tiff?$/i.test(file.name) ? 'image/tiff' : /\.png$/i.test(file.name) ? 'image/png' : /\.webp$/i.test(file.name) ? 'image/webp' : 'image/jpeg');
  const j = await X.api('admin_upload', { kind: 'original', workId, mime, b64: await toB64(file) });
  if (!j || !j.ok) throw Object.assign(new Error('upload'), { j });
  await loadOriginals(true); return j;
}
/* the "detail picture": about 4000 px, made here from the sharp file. Visitors' browsers cut their chosen detail from it; the original itself never leaves Drive */
async function makeMaster(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 4096 / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
  let q = 0.9, blob; for (;;) { blob = await new Promise(res => c.toBlob(res, 'image/jpeg', q)); if (!blob) throw new Error('encode'); if (blob.size <= 8.5 * 1048576 || q < 0.6) break; q -= 0.1; }
  return blob;
}
async function sendMaster(workId, file) {
  const blob = await makeMaster(file);
  const j = await X.api('admin_upload', { kind: 'master', workId, mime: 'image/jpeg', b64: await toB64(blob) });
  if (!j || !j.ok) throw Object.assign(new Error('upload'), { j });
  await loadOriginals(true); return j;
}
/** The original (when it is small enough to upload here) and the detail picture. Returns what happened to each. */
async function sendBoth(workId, file) {
  const r = { orig: 'skip', master: 'skip' };
  if (file.size <= ORIG_MAX) { try { await sendOriginal(workId, file); r.orig = 'ok'; } catch (e) { r.orig = 'err'; r.origErr = e; } } else r.orig = 'big';
  try { await sendMaster(workId, file); r.master = 'ok'; } catch (e) { r.master = 'err'; r.masterErr = e; }
  return r;
}
const fileName = id => id + '.jpg';
X.origCell = w => {
  const td = el('td', { class: 'orig' }), st = el('div', { class: 'pd-state', role: 'status' }), pick = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/tiff', hidden: true });
  const ms = el('div', { class: 'pd-state', role: 'status' });
  const draw = () => {
    const f = ORIG.map && ORIG.map.get(w.id.toLowerCase()); st.className = 'pd-state ' + (f ? 'ok' : 'bad'); st.textContent = f ? tx('or.found', { n: f.name, s: mb(f.size) }) : tx('or.missing', { n: fileName(w.id) });
    const m = ORIG.masters.has(w.id.toLowerCase()); ms.className = 'pd-state ' + (m ? 'ok' : 'warn'); ms.textContent = tx(m ? 'ms.ready' : 'ms.missing');
  };
  const btn = el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('or.up'), onclick: () => pick.click() });
  pick.addEventListener('change', async () => {
    const f = pick.files[0]; if (!f) return; btn.disabled = true; btn.textContent = tx('or.up.busy');
    const r = await sendBoth(w.id, f); btn.disabled = false; btn.textContent = tx('or.up'); draw();
    const bad = r.orig === 'err' ? r.origErr : r.master === 'err' ? r.masterErr : null;
    if (r.orig === 'big') { st.className = 'pd-state bad'; st.textContent = tx('or.toobig', { n: fileName(w.id) }); }
    if (bad) { st.className = 'pd-state bad'; st.textContent = bad.j ? tx('err.' + bad.j.error) : (r.master === 'err' && r.orig !== 'err' ? tx('ms.err') : tx('or.nobackend')); }
    else X.toast(tx('or.done'));
  });
  st.className = 'pd-state'; st.textContent = tx('or.check'); td.append(st, ms, btn, pick);
  loadOriginals().then(draw).catch(() => { st.className = 'pd-state bad'; st.textContent = tx('or.nobackend'); });
  return td;
};

/* ───────────── add / edit a work ───────────── */
const SALE = ['nfs', 'inquire', 'available', 'reserved', 'sold', 'collection'];
X.editWork = function editWork(id, done) {
  const S = X.S, cur = id ? X.allWorks().find(w => w.id === id) : null, isNew = !cur;
  const it0 = (id && S.items[id]) || {};
  const d = cur ? { title: cur.title, year: cur.year ?? '', yearLabel: cur.yearLabel || '', cat: cur.cat || 'painting', medium: cur.medium || '', wcm: cur.wcm ?? '', hcm: cur.hcm ?? '', hidden: !!cur._hidden }
    : { title: '', year: new Date().getFullYear(), yearLabel: '', cat: 'painting', medium: 'oil_canvas', wcm: '', hcm: '', hidden: false };
  const sale = { status: it0.status || (isNew ? 'inquire' : 'inquire'), price: it0.price ?? '', shipping: it0.shipping ?? '', prints: !!it0.prints };
  let photo = null;

  const err = el('p', { class: 'lg-err', role: 'alert' });
  /* photo */
  const prev = el('img', { alt: '', class: 'we-prev' }); if (cur) prev.src = X.imgSrc(cur, 't'); else prev.hidden = true;
  const fileIn = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
  const pick = el('button', { type: 'button', class: 'dz', text: cur ? tx('we.image.replace') : tx('we.image.pick'), onclick: () => fileIn.click() });
  const take = async f => {
    if (!f) return; err.textContent = '';
    try { photo = await readPhoto(f); prev.src = photo.url; prev.hidden = false; pick.textContent = tx('we.image.replace'); } catch (e) { err.textContent = tx('we.image.err'); }
  };
  fileIn.addEventListener('change', () => take(fileIn.files[0]));
  ['dragenter', 'dragover'].forEach(ev => pick.addEventListener(ev, e => { e.preventDefault(); pick.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => pick.addEventListener(ev, e => { e.preventDefault(); pick.classList.remove('over'); }));
  pick.addEventListener('drop', e => take(e.dataTransfer && e.dataTransfer.files[0]));
  const photoBox = el('div', { class: 'we-photo' }, [prev, el('div', {}, [pick, el('small', { class: 'help', text: tx('we.image.help') }), fileIn])]);

  /* details */
  const title = el('input', { type: 'text', value: d.title, maxlength: 120 });
  const year = el('input', { type: 'number', min: '1900', max: '2100', step: '1', value: d.year });
  const ylab = el('input', { type: 'text', value: d.yearLabel });
  const cat = el('select'); [['painting', tx('w.paint')], ['drawing', tx('w.draw')]].forEach(([v, l]) => cat.appendChild(el('option', { value: v, text: l }))); cat.value = d.cat;
  const med = el('select'); const fillMed = () => { med.innerHTML = ''; mediaKeys().forEach(k => med.appendChild(el('option', { value: k, text: effText(X.L, 'medium.' + k) || k }))); med.appendChild(el('option', { value: '__new', text: tx('we.medium.new') })); };
  fillMed(); med.value = mediaKeys().includes(d.medium) ? d.medium : mediaKeys()[0];
  const newMed = el('div', { class: 'ad-grid', hidden: true });
  const mn = {}; L3.forEach(l => { mn[l] = el('input', { type: 'text', maxlength: 60 }); newMed.appendChild(field(tx('we.mname', { lang: l.toUpperCase() }), mn[l])); });
  const fam = el('select'); FAMILIES.forEach(([v, k]) => fam.appendChild(el('option', { value: v, text: effText('en', k) }))); newMed.appendChild(field(tx('we.family'), fam));
  med.addEventListener('change', () => { newMed.hidden = med.value !== '__new'; });
  const wcm = el('input', { type: 'number', min: '0', step: '0.1', value: d.wcm }), hcm = el('input', { type: 'number', min: '0', step: '0.1', value: d.hcm });

  /* sale: the question that matters for every work */
  const st = el('select'); SALE.forEach(s => st.appendChild(el('option', { value: s, text: tx('we.sale.' + s) }))); st.value = sale.status;
  const price = el('input', { type: 'number', min: '0', step: '1', value: sale.price, placeholder: '€' }), ship = el('input', { type: 'number', min: '0', step: '1', value: sale.shipping });
  const prints = el('input', { type: 'checkbox' }); prints.checked = sale.prints;
  const priceBox = el('div', { class: 'ad-grid' }, [field(tx('we.price'), price), field(tx('we.ship'), ship, tx('we.ship.help'))]);
  const syncSale = () => { priceBox.hidden = st.value !== 'available'; }; st.addEventListener('change', syncSale); syncSale();
  const saleBox = el('fieldset', { class: 'we-sale' }, [el('legend', { text: tx('we.sale') }), st, priceBox,
    el('label', { class: 'check' }, [prints, el('span', { text: tx('we.prints') })]), el('small', { class: 'help', text: tx('we.prints.help') })]);

  const hide = el('input', { type: 'checkbox' }); hide.checked = d.hidden;
  let orig = null;
  const oIn = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/tiff', hidden: true }), oSt = el('div', { class: 'pd-state' });
  const oBtn = el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('we.orig.pick'), onclick: () => oIn.click() });
  oIn.addEventListener('change', () => { orig = oIn.files[0] || null; oSt.className = 'pd-state' + (orig && orig.size > ORIG_MAX ? ' bad' : ' ok'); oSt.textContent = orig ? (orig.size > ORIG_MAX ? tx('or.toobig', { n: fileName(id || slug(title.value || 'work')) }) : tx('we.orig.chosen', { n: orig.name + ' (' + mb(orig.size) + ')' })) : ''; });
  const origBox = el('fieldset', { class: 'we-sale' }, [el('legend', { text: tx('we.orig') }), el('small', { class: 'help', text: tx('we.orig.help', { n: fileName(id || '<id>') }) }), el('div', { class: 'ad-actions' }, [oBtn, oIn]), oSt]);
  if (id) loadOriginals().then(m => { const f = m.get(id.toLowerCase()); if (f && !orig) { oSt.className = 'pd-state ok'; oSt.textContent = tx('or.found', { n: f.name, s: mb(f.size) }); } }).catch(() => {});
  const body = el('div', { class: 'we' }, [photoBox,
    el('div', { class: 'ad-grid' }, [field(tx('we.name'), title), field(tx('we.year'), year), field(tx('we.yearlabel'), ylab, tx('we.yearlabel.help')), field(tx('we.cat'), cat), field(tx('we.medium'), med)]),
    newMed, el('div', { class: 'ad-grid' }, [field(tx('we.w'), wcm), field(tx('we.h'), hcm)]), el('small', { class: 'help', text: tx('we.size.help') }),
    saleBox, origBox, el('label', { class: 'check' }, [hide, el('span', {}, [tx('we.hide'), ' — ', el('small', { text: tx('we.hide.help') })])]), err]);

  const save = el('button', { type: 'button', class: 'btn btn-primary', text: tx('we.save') });
  const cancel = el('button', { type: 'button', class: 'btn btn-ghost', text: tx('we.cancel'), onclick: () => m.close() });
  const extra = [];
  if (cur && cur._added) extra.push(el('button', { type: 'button', class: 'btn btn-ghost danger', text: tx('we.delete'), onclick: () => {
    if (!confirm(tx('we.delete.q', { t: cur.title }))) return;
    S.works.added = S.works.added.filter(a => a.id !== id); delete S.items[id]; S.works.hidden = S.works.hidden.filter(h => h !== id); S.hero.ids = S.hero.ids.filter(h => h !== id);
    m.close(); X.renderStatus(); done && done(); X.renderPanel();
  } }));
  if (cur && !cur._added && cur._edited) extra.push(el('button', { type: 'button', class: 'btn btn-ghost', text: tx('we.reset'), onclick: () => {
    if (!confirm(tx('we.reset.q', { t: cur.title }))) return; delete S.works.edits[id]; m.close(); X.renderStatus(); done && done(); X.renderPanel();
  } }));
  const m = modal(tx(isNew ? 'we.title.new' : 'we.title.edit'), body, el('div', { class: 'ad-actions we-foot' }, [save, cancel, ...extra]));

  save.addEventListener('click', async () => {
    err.textContent = '';
    const t = title.value.trim(), y = year.value === '' ? '' : Number(year.value);
    if (!t) return void (err.textContent = tx('we.e.title'));
    if (y !== '' && !(y >= 1900 && y <= 2100)) return void (err.textContent = tx('we.e.year'));
    if (isNew && !photo) return void (err.textContent = tx('we.e.image'));
    if (st.value === 'available' && !(Number(price.value) > 0)) return void (err.textContent = tx('we.e.price'));
    let medium = med.value, family = fam.value;
    if (medium === '__new') {
      if (!L3.every(l => mn[l].value.trim())) return void (err.textContent = tx('we.e.mname'));
      medium = ('m_' + slug(mn[L3[0]].value).replace(/-/g, '_')).slice(0, 40); family = fam.value;
      L3.forEach(l => { S.texts[l]['medium.' + medium] = mn[l].value.trim(); });
    } else family = famOf(medium);
    save.disabled = true; const old = save.textContent;
    try {
      let img = null;
      if (photo) { save.textContent = tx('we.uploading'); img = { drive: await uploadPhoto(photo) }; }
      const f = { title: t, year: y, yearLabel: ylab.value.trim(), cat: cat.value, medium, family, wcm: wcm.value === '' ? '' : Number(wcm.value), hcm: hcm.value === '' ? '' : Number(hcm.value) };
      if (isNew) {
        let wid = slug(t), n = 2; const used = new Set(X.allWorks().map(w => w.id)); while (used.has(wid)) wid = slug(t) + '-' + n++;
        const rec = { id: wid, ...f, r: photo.r, c: photo.c, img }; Object.keys(rec).forEach(k => { if (rec[k] === '' || rec[k] === undefined) delete rec[k]; });
        S.works.added.unshift(rec); id = wid;
      } else if (cur._added) {
        const rec = S.works.added.find(a => a.id === id); Object.assign(rec, f); Object.keys(f).forEach(k => { if (f[k] === '') delete rec[k]; });
        if (img) Object.assign(rec, { img, r: photo.r, c: photo.c });
      } else {
        const base = (window.WORKS || []).find(w => w.id === id), e = {};
        Object.keys(f).forEach(k => { const b = base[k] ?? ''; if (String(f[k]) !== String(b)) e[k] = f[k] === '' ? '' : f[k]; });
        if (img) Object.assign(e, { img, r: photo.r, c: photo.c });
        // an emptied optional field (year, size, year label) must also clear the shipped value: stored as null and applied by the site
        S.works.edits[id] = e; if (!Object.keys(e).length) delete S.works.edits[id];
      }
      const it = S.items[id] || (S.items[id] = {});
      it.status = st.value; it.price = st.value === 'available' ? Number(price.value) : (price.value === '' ? undefined : Number(price.value)); it.shipping = ship.value === '' ? undefined : Number(ship.value); it.prints = prints.checked ? true : undefined;
      S.works.hidden = S.works.hidden.filter(h => h !== id); if (hide.checked) S.works.hidden.push(id);
      if (orig) { save.textContent = tx('or.up.busy'); const r = await sendBoth(id, orig), bad = r.orig === 'err' ? r.origErr : r.master === 'err' ? r.masterErr : null; if (bad) X.toast(bad.j ? tx('err.' + bad.j.error) : tx('or.nobackend')); else if (r.orig === 'big') X.toast(tx('or.toobig', { n: fileName(id) })); }
      m.close(); X.renderStatus(); done && done(); X.renderPanel(); X.toast(tx('we.saved'));
    } catch (e) { err.textContent = e.j ? (tx('err.' + e.j.error, { d: e.j.detail }) !== 'err.' + e.j.error ? tx('err.' + e.j.error, { d: e.j.detail }) : tx('err.other', { e: e.j.error })) : (e.message || String(e)); }
    finally { save.disabled = false; save.textContent = old; }
  });
};

/* ───────────── home slideshow + works tab ───────────── */
function heroCard(p) {
  const S = X.S, def = window.HERO_DEFAULT || [], custom = S.hero.ids.length > 0, ids = custom ? S.hero.ids : def;
  const all = X.allWorks(), by = new Map(all.map(w => [w.id, w]));
  const card = el('details', { class: 'ad-card hs' }, [el('summary', {}, el('h3', { text: tx('hs.title') }))]);
  card.appendChild(el('p', { class: 'help', text: tx('hs.help', { n: ids.filter(i => by.has(i) && !by.get(i)._hidden).length }) }));
  const redraw = () => { const open = card.open; const n = heroCard(document.createElement('div')); card.replaceWith(n); n.open = open; };
  if (!custom) {
    card.append(el('p', { class: 'help', text: tx('hs.default') }), el('div', { class: 'ad-actions' }, el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('hs.custom'), onclick: () => { S.hero.ids = [...def]; X.renderStatus(); redraw(); } })));
  } else {
    const ol = el('ol', { class: 'hs-list' });
    ids.forEach((id, i) => { const w = by.get(id); if (!w) return;
      ol.appendChild(el('li', {}, [el('img', { src: X.imgSrc(w, 't'), alt: '' }), el('span', { class: 'ti', text: w.title + (w._hidden ? ' (' + tx('w.badge.hidden') + ')' : '') }),
        el('button', { type: 'button', class: 'ico', 'aria-label': tx('hs.up'), text: '↑', disabled: i === 0, onclick: () => { [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; X.renderStatus(); redraw(); } }),
        el('button', { type: 'button', class: 'ico', 'aria-label': tx('hs.down'), text: '↓', disabled: i === ids.length - 1, onclick: () => { [ids[i + 1], ids[i]] = [ids[i], ids[i + 1]]; X.renderStatus(); redraw(); } }),
        el('button', { type: 'button', class: 'ico', 'aria-label': tx('hs.remove'), text: '✕', onclick: () => { ids.splice(i, 1); if (!ids.length) S.hero.ids = []; X.renderStatus(); redraw(); } })])); });
    const add = el('select', { 'aria-label': tx('hs.add') }); add.appendChild(el('option', { value: '', text: tx('hs.add') }));
    all.filter(w => !w._hidden && !ids.includes(w.id)).forEach(w => add.appendChild(el('option', { value: w.id, text: w.title + (w.year ? ' — ' + w.year : '') })));
    add.addEventListener('change', () => { if (add.value) { ids.push(add.value); X.renderStatus(); redraw(); } });
    card.append(ol, el('div', { class: 'ad-actions' }, [add, el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('hs.reset'), onclick: () => { S.hero.ids = []; X.renderStatus(); redraw(); } })]));
  }
  p.appendChild(card); return card;
}
X.panels.works = p => { heroCard(p); X.panelWorks(p); };

/* ───────────── texts ───────────── */
const GROUPS = { home: ['hero', 'pano'], about: ['about'], work: ['work', 'car', 'detail', 'title', 'medium'], cv: ['cv'], shop: ['shop', 'circle'], contact: ['contact', 'mail'], checkout: ['prints', 'checkout'], menu: ['nav', 'footer', 'meta', 'skip', 'theme', 'lang'] };
const TF = { g: 'about', q: '' };
const phOf = s => (String(s).match(/\{\w+\}/g) || []).sort().join(',');
X.panels.texts = p => {
  const S = X.S;
  const head = el('div', { class: 'ad-card' }, [el('h3', { text: tx('tx.title') }), el('p', { class: 'help', text: tx('tx.help') })]);
  const gsel = el('select'); [...Object.keys(GROUPS), 'all'].forEach(g => gsel.appendChild(el('option', { value: g, text: tx('tx.g.' + g) }))); gsel.value = TF.g;
  const q = el('input', { type: 'search', value: TF.q, placeholder: tx('tx.search') });
  const cnt = el('span', { class: 'cnt' });
  const bar = el('div', { class: 'tbar' }, [field(tx('tx.group'), gsel), field(tx('tx.search'), q), el('div', { class: 'grow' }, cnt)]);
  const list = el('div', { class: 'tx-list' });
  p.append(head, bar, list);
  const keys = () => {
    const all = new Set(Object.keys(I.en)); L3.forEach(l => Object.keys(S.texts[l] || {}).forEach(k => all.add(k)));
    const pre = TF.g === 'all' ? null : GROUPS[TF.g], needle = TF.q.trim().toLowerCase();
    return [...all].filter(k => (!pre || pre.includes(k.split('.')[0])) && (!needle || k.toLowerCase().includes(needle) || L3.some(l => effText(l, k).toLowerCase().includes(needle))));
  };
  function fill() {
    list.innerHTML = ''; const ks = keys(); cnt.textContent = tx('tx.n', { n: ks.length });
    ks.slice(0, 200).forEach(k => {
      const row = el('div', { class: 'tx-row' }), changed = () => L3.some(l => S.texts[l][k]);
      const reset = el('button', { type: 'button', class: 'link-btn', text: tx('tx.reset'), onclick: () => { L3.forEach(l => delete S.texts[l][k]); X.renderStatus(); fill(); } });
      const warn = el('small', { class: 'tx-warn', text: tx('tx.ph'), hidden: true });
      const mark = () => { row.classList.toggle('chg', changed()); reset.hidden = !changed(); warn.hidden = !L3.some(l => { const v = S.texts[l][k]; return v && phOf(v) !== phOf(I[l] && I[l][k] || I.en[k] || ''); }); };
      row.appendChild(el('div', { class: 'tx-key' }, [el('code', { text: k }), reset]));
      const grid = el('div', { class: 'tx-langs' });
      L3.forEach(l => {
        const orig = (I[l] && I[l][k]) || (I.en && I.en[k]) || '';
        const ta = el('textarea', { rows: Math.min(9, Math.max(1, Math.ceil(effText(l, k).length / 44))), spellcheck: 'true', 'aria-label': k + ' ' + l.toUpperCase(), placeholder: orig });
        ta.value = effText(l, k);
        ta.addEventListener('input', () => { const v = ta.value; if (!v.trim() || v === orig) delete S.texts[l][k]; else S.texts[l][k] = v; mark(); X.renderStatus(); });
        grid.appendChild(el('label', { class: 'tx-f' }, [el('span', { class: 'lang-tag', text: l.toUpperCase() }), ta]));
      });
      row.append(grid, warn); mark(); list.appendChild(row);
    });
  }
  gsel.addEventListener('change', () => { TF.g = gsel.value; fill(); }); q.addEventListener('input', () => { TF.q = q.value; fill(); });
  fill();
};

/* ───────────── CV ───────────── */
const defCV = () => window.CV_DEFAULT || { edu: [], exh: [] };
const eduFromDefault = () => defCV().edu.map(e => ({ y: e.y, text: { en: effText('en', e.k), es: effText('es', e.k), de: effText('de', e.k) } }));
const cvKeys = pre => Object.keys(I.en).filter(k => k.startsWith(pre)).map(k => k.slice(pre.length));
X.panels.cv = p => {
  const S = X.S;
  p.appendChild(el('div', { class: 'ad-card' }, [el('h3', { text: tx('cv.title') }), el('p', { class: 'help', text: tx('cv.help') })]));
  const section = (key, title, makeDefault, rowFn, blank) => {
    const card = el('div', { class: 'ad-card' }, el('h3', { text: title })); p.appendChild(card);
    const custom = S.cv && Array.isArray(S.cv[key]);
    if (!custom) { card.append(el('p', { class: 'help', text: tx('cv.default') }), el('div', { class: 'ad-actions' }, el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('cv.edit'), onclick: () => { S.cv = S.cv || {}; S.cv[key] = makeDefault(); X.renderStatus(); X.renderPanel(); } }))); return; }
    const arr = S.cv[key], box = el('div', { class: 'cv-list' });
    const redraw = () => { X.renderStatus(); X.renderPanel(); };
    card.appendChild(el('div', { class: 'ad-actions' }, [
      el('button', { type: 'button', class: 'btn btn-primary sm', text: tx('cv.add'), onclick: () => { arr.unshift(blank()); redraw(); } }),
      key === 'exh' ? el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('cv.sort'), onclick: () => { arr.sort((a, b) => (Number(b.y) || 0) - (Number(a.y) || 0)); redraw(); } }) : null,
      el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('cv.back'), onclick: () => { delete S.cv[key]; if (!Object.keys(S.cv).length) S.cv = null; redraw(); } })]));
    arr.forEach((e, i) => {
      const tools = el('div', { class: 'cv-tools' }, [
        el('button', { type: 'button', class: 'ico', 'aria-label': tx('hs.up'), text: '↑', disabled: i === 0, onclick: () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; redraw(); } }),
        el('button', { type: 'button', class: 'ico', 'aria-label': tx('hs.down'), text: '↓', disabled: i === arr.length - 1, onclick: () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; redraw(); } }),
        el('button', { type: 'button', class: 'ico', 'aria-label': tx('hs.remove'), text: '✕', onclick: () => { if (confirm(tx('cv.remove.q'))) { arr.splice(i, 1); redraw(); } } })]);
      box.appendChild(el('div', { class: 'cv-row' }, [rowFn(e), tools]));
    });
    card.appendChild(box);
  };
  const inp = (obj, k, type = 'text') => { const i = el('input', { type, value: obj[k] ?? '' }); i.addEventListener('input', () => { obj[k] = type === 'number' ? (i.value === '' ? '' : Number(i.value)) : i.value; X.renderStatus(); }); return i; };
  const sel = (obj, k, pre) => { const s = el('select'); cvKeys(pre).forEach(v => s.appendChild(el('option', { value: v, text: effText(X.L, pre + v) }))); s.value = obj[k] || cvKeys(pre)[0]; obj[k] = s.value; s.addEventListener('change', () => { obj[k] = s.value; X.renderStatus(); }); return s; };
  section('edu', tx('cv.edu'), eduFromDefault, e => {
    e.text = e.text || { en: '', es: '', de: '' };
    return el('div', { class: 'ad-grid' }, [field(tx('cv.year'), inp(e, 'y')), ...L3.map(l => field(tx('cv.text', { lang: l.toUpperCase() }), inp(e.text, l)))]);
  }, () => ({ y: '', text: { en: '', es: '', de: '' } }));
  section('exh', tx('cv.exh'), () => JSON.parse(JSON.stringify(defCV().exh)), e => el('div', { class: 'ad-grid' }, [
    field(tx('cv.year'), inp(e, 'y', 'number')), field(tx('cv.etitle'), inp(e, 'title')), field(tx('cv.what'), sel(e, 'what', 'cv.what.')), field(tx('cv.kind'), sel(e, 'kind', 'cv.kind.')), field(tx('cv.venue'), inp(e, 'venue')), field(tx('cv.city'), inp(e, 'place'))
  ]), () => ({ y: new Date().getFullYear(), title: '', what: 'paintings', kind: 'group', venue: '', place: '' }));
};

/* ───────────── Ask Claude ───────────── */
const BRIEF = `You are helping Andrés Felipe Marín (an artist, Berlin / Bogotá) maintain his portfolio and shop website. The project folder is the folder you have been given access to (it contains index.html, assets/, admin/, backend/, tools/ and CLAUDE.md).

FIRST read CLAUDE.md in the project root. It explains the structure, the conventions, how to test and how to publish.

Ground rules:
- It is a static site: plain HTML, CSS and JavaScript. No build step, no frameworks, no new dependencies.
- The site has three languages (EN / ES / DE). Every visible text lives in assets/js/i18n.js; keep the three languages in step. The works are listed in assets/data/works.js.
- Prices, availability, texts, the CV, the home slideshow and works added through the admin page are stored online (a free Google Apps Script backend) and are layered on top of these files. If I ask for something the admin page can already do (a text, a price, a new work), tell me to use the admin page, or make the change in the files only if I insist.
- Do not touch backend/Code.gs, the admin/ folder or the legal texts unless I explicitly ask. Never write keys, passwords or tokens into any file.
- Keep changes small and tell me in plain language what you changed and which files. I am not a programmer.
- When you are done, run  python3 tools/build-deploy.py  : it checks the site and creates the upload package (dist/ and a zip). Tell me which file to upload.`;
const LANGS = { en: 'English', es: 'Spanish', de: 'German' };
const TASKS = {
  work: { f: [['photo', 'text'], ['title', 'text'], ['year', 'number'], ['medium', 'text'], ['size', 'text'], ['sale', 'sale'], ['price', 'number']],
    run: v => `Task: add a new work to the site.\n- Photo: the file "${v.photo || '<file name>'}" in the project folder\n- Title: ${v.title}\n- Year: ${v.year}\n- Medium: ${v.medium}\n- Size (width × height, cm): ${v.size}\n- For sale: ${v.sale === 'yes' ? 'YES, price ' + (v.price || '?') + ' EUR (status "available")' : v.sale === 'ask' ? 'on request (status "inquire")' : 'NO, not for sale (status "nfs")'}\nUse  python3 tools/add-work.py  (see CLAUDE.md) to create the thumbnail and large images and the entry in assets/data/works.js. If the medium does not exist yet, add its name in all three languages to assets/js/i18n.js (key medium.<name>). Then show me how it looks (run the site locally and describe or screenshot it).` },
  text: { f: [['where', 'text'], ['new', 'area']], run: v => `Task: change a text on the site.\n- Where / current wording: ${v.where}\n- New wording: ${v.new}\nFind the text in assets/js/i18n.js (all three languages), change it and keep the three languages consistent. If I only gave one language, translate the others and show me the translations before saving.` },
  cv: { f: [['exh', 'area']], run: v => `Task: add an exhibition to the CV.\n${v.exh}\nThe CV lists are in assets/data/site-defaults.js (window.CV_DEFAULT.exh, newest first) and the labels in assets/js/i18n.js (cv.what.*, cv.kind.*). Add the entry with the right kind (solo or group). Keep the list sorted by year, newest first.` },
  price: { f: [['which', 'area']], run: v => `Task: change availability or prices.\n${v.which}\nThe status of a work is one of: inquire (on request), available (for sale, needs a price), reserved, sold, collection, nfs (not for sale). It is set in assets/data/works.js (fields status and price) — but remember the admin page overrides these values, so prefer telling me to use the admin page.` },
  layout: { f: [['what', 'area']], run: v => `Task: change the look of the site.\n${v.what}\nThe styles are in assets/css/style.css (colours and spacing are CSS variables at the top). Check the result on a phone-sized and a desktop-sized window, in the dark and the light theme, and show me before/after.` },
  feature: { f: [['what', 'area']], run: v => `Task: add a feature or section.\n${v.what}\nBefore writing code, tell me in plain language how you would do it and what it costs (money, risk, maintenance). Wait for my OK. Keep it accessible (keyboard, screen readers), fast, and translated into EN / ES / DE.` },
  fix: { f: [['what', 'area']], run: v => `Task: something is wrong.\n${v.what}\nFirst reproduce the problem (run the site locally), tell me the cause in plain language, then fix it with the smallest change and check that nothing else broke.` },
  free: { f: [['what', 'area']], run: v => `Task:\n${v.what}` }
};
X.panels.claude = p => {
  const card = el('div', { class: 'ad-card' }, [el('h3', { text: tx('ai.title') }), el('p', { class: 'help', text: tx('ai.help') }), el('p', { class: 'help', text: tx('ai.admin.note') })]);
  const task = el('select'); Object.keys(TASKS).forEach(k => task.appendChild(el('option', { value: k, text: tx('ai.t.' + k) })));
  const lang = el('select'); Object.entries(LANGS).forEach(([k, v]) => lang.appendChild(el('option', { value: k, text: v }))); lang.value = X.L === 'es' ? 'es' : 'en';
  const fields = el('div', { class: 'ad-grid' });
  const out = el('textarea', { class: 'mono-ta', rows: 16, readonly: true, 'aria-label': tx('ai.prompt') });
  const vals = {};
  const NAMES = { photo: 'ai.f.photo', title: 'ai.f.title', year: 'ai.f.year', medium: 'ai.f.medium', size: 'ai.f.size', sale: 'ai.f.sale', price: 'ai.f.price', where: 'ai.f.where', new: 'ai.f.new', exh: 'ai.f.exh', what: 'ai.f.what', which: 'ai.f.which' };
  const build = () => { const T = TASKS[task.value]; out.value = BRIEF + '\n\n---\n\n' + T.run(vals) + `\n\nPlease answer me in ${LANGS[lang.value]}.`; };
  const drawFields = () => {
    fields.innerHTML = ''; (TASKS[task.value].f).forEach(([k, type]) => {
      let inp;
      if (type === 'sale') { inp = el('select'); [['no', tx('ai.f.sale.no')], ['ask', tx('ai.f.sale.ask')], ['yes', tx('ai.f.sale.yes')]].forEach(([v, l]) => inp.appendChild(el('option', { value: v, text: l }))); vals[k] = vals[k] || 'ask'; inp.value = vals[k]; }
      else if (type === 'area') { inp = el('textarea', { rows: 4 }); inp.value = vals[k] || ''; }
      else { inp = el('input', { type, value: vals[k] ?? '' }); }
      inp.addEventListener('input', () => { vals[k] = inp.value; build(); }); inp.addEventListener('change', () => { vals[k] = inp.value; build(); });
      fields.appendChild(field(tx(NAMES[k]), inp));
    }); build();
  };
  task.addEventListener('change', drawFields); lang.addEventListener('change', build);
  const copyBtn = el('button', { type: 'button', class: 'btn btn-primary', text: tx('ai.copy'), onclick: async () => { await copy(out.value); X.toast(tx('ai.copied')); } });
  card.append(el('div', { class: 'ad-grid' }, [field(tx('ai.task'), task), field(tx('ai.lang'), lang)]), fields, field(tx('ai.prompt'), out), el('div', { class: 'ad-actions' }, copyBtn));
  const brief = el('div', { class: 'ad-card' }, [el('h3', { text: tx('ai.brief') }), el('p', { class: 'help', text: tx('ai.brief.help') }), el('textarea', { class: 'mono-ta', rows: 12, readonly: true, text: BRIEF }),
    el('div', { class: 'ad-actions' }, el('button', { type: 'button', class: 'btn btn-ghost', text: tx('ai.brief.copy'), onclick: async () => { await copy(BRIEF); X.toast(tx('ai.copied')); } }))]);
  p.append(card, brief); drawFields();
};

/* ───────────── backups ───────────── */
X.panels.backups = p => {
  const card = el('div', { class: 'ad-card' }, [el('h3', { text: tx('bk.title') }), el('p', { class: 'help', text: tx('bk.help') }),
    el('p', { class: 'big', text: X.REV ? tx('bk.now', { n: X.REV }) : tx('bk.none') })]);
  const h = X.HEALTH;
  if (h) card.appendChild(el('p', { class: 'help', text: tx('bk.backend.v', { v: h.version || '?', f: h.admin && h.admin.folder ? tx('bk.yes') : tx('bk.no'), k: h.admin && h.admin.key ? tx('bk.yes') : tx('bk.no') }) }));
  const list = el('div', { class: 'bk-list' }), log = el('div', { class: 'ad-log', role: 'status' });
  const show = el('button', { type: 'button', class: 'btn btn-ghost', text: tx('bk.show'), onclick: async () => {
    show.disabled = true; list.innerHTML = '';
    try {
      const j = await X.api('admin_history');
      if (!j.ok) throw new Error(j.error);
      if (!j.items.length) list.appendChild(el('p', { class: 'help', text: tx('bk.empty') }));
      j.items.forEach(v => list.appendChild(el('div', { class: 'bk-row' }, [el('b', { text: tx('bk.ver', { n: v.rev }) }), el('span', { text: new Date(v.time).toLocaleString(X.L) }), el('span', { class: 'faint', text: tx('bk.size', { n: Math.max(1, Math.round(v.size / 1024)) }) }),
        el('button', { type: 'button', class: 'btn btn-ghost sm', text: tx('bk.restore'), onclick: async () => {
          if (!confirm(tx('bk.restore.q', { n: v.rev }))) return;
          const r = await X.api('admin_restore', { rev: v.rev, baseRev: X.REV });
          if (!r.ok) { log.textContent = tx('err.' + r.error) !== 'err.' + r.error ? tx('err.' + r.error) : r.error; return; }
          const lg = await X.api('admin_login'); X.merge(lg.data || {}); X.REV = lg.rev; X.markSaved(); X.renderAll(); X.toast(tx('bk.restored', { n: v.rev, m: lg.rev }));
        } })])));
    } catch (e) { log.textContent = e.message; } finally { show.disabled = false; }
  } });
  const file = el('input', { type: 'file', accept: 'application/json', hidden: true, onchange: async () => { try { X.merge(JSON.parse(await file.files[0].text())); X.toast(tx('bk.imported')); X.renderAll(); } catch (e) { log.textContent = tx('bk.importfail'); } } });
  card.append(el('div', { class: 'ad-actions' }, [show]), list, log);
  const tools = el('div', { class: 'ad-card' }, [
    el('div', { class: 'ad-actions' }, [
      el('button', { type: 'button', class: 'btn btn-ghost', text: tx('bk.dl'), onclick: () => dl('afm-site-data.json', JSON.stringify({ ...X.clean(X.S), rev: X.REV }, null, 2) + '\n') }),
      el('button', { type: 'button', class: 'btn btn-ghost', text: tx('bk.dl.site'), onclick: () => dl('shop.json', JSON.stringify({ ...X.clean(X.S), rev: X.REV }, null, 2) + '\n') }),
      el('button', { type: 'button', class: 'btn btn-ghost', text: tx('bk.import'), onclick: () => file.click() }), file]),
    el('p', { class: 'help', text: tx('bk.dl.site.help') })]);
  p.append(card, tools);
};

/* X.start() is called at the end of admin-orders.js, the last admin script, so every tab is registered before sign-in */
})();

# Tu sitio web: cómo manejarlo (para Andrés)

*(English version: `HANDOVER.md`)*

Esta es la guía corta. Todo lo del día a día se hace en **una sola página: `/admin/`** de tu sitio. No necesitas tocar código.

## 1. Entrar

1. Abre **la dirección de tu sitio + `/admin/`** (por ejemplo `https://…/admin/`).
2. Escribe tu **clave de administrador**. La primera vez en un aparato también pide la **dirección del backend** (un enlace largo que termina en `/exec`). Te dieron las dos cosas; guárdalas en un gestor de contraseñas.
3. Marca *Mantener la sesión* solo en tu propio computador.

La clave es como la contraseña del banco: quien la tenga puede cambiar tu sitio. Si alguna vez se filtra, cámbiala (Apps Script → Configuración del proyecto → borra la propiedad `ADMIN_KEY` → ejecuta `makeAdminKey`) y no se la digas a nadie.

## 2. Los botones más importantes (arriba a la derecha)

- **Guardar y publicar** (arriba a la derecha; una barra al pie de la pantalla también lo muestra mientras algo esté sin guardar) guarda todo lo que cambiaste **y** lo pone en línea **al instante**. No hay un botón Guardar aparte: hasta que lo pulses, tus cambios solo existen como borrador en este dispositivo y los visitantes no ven nada. Si recargas la página, el borrador se recupera solo.
- **Vista previa** abre tu sitio en otra pestaña con los cambios sin publicar (solo la ves tú).
- **Ver sitio** abre el sitio real. **Salir** vuelve a bloquear el admin.

Historial: cada vez que publicas se guarda la versión anterior. **Copias → Mostrar el historial → Restaurar** deshace cualquier cosa (incluso un error de ayer).

## 3. Obras

La pestaña *Obras* es cada pintura y dibujo, una fila por obra.

- **＋ Añadir una obra**: elige la foto (arrástrala), escribe título, año, técnica, medidas y contesta **«¿Está a la venta?»**:
  - *No — no está en venta*
  - *Bajo consulta* (los visitantes pueden preguntar por ella)
  - *Sí — en venta* (muestra el precio y el botón de compra; necesita un precio)
  - *Reservada*, *Vendida*, *En colección privada*
  Opcionalmente elige el **original en alta calidad** (ver sección 7). Guarda y luego **Publica**.
- **Interruptor «En el sitio»** (en cada fila): apaga una obra para ocultarla del sitio sin borrar nada; enciéndela y vuelve con su precio y sus datos. También puedes ocultar o mostrar muchas a la vez con las herramientas de selección.
- **Estado y precio** están en la misma fila. **Impresiones**: márcala si los visitantes pueden pulsar *Crear un producto* en esa obra (láminas, postales, camisetas, sudaderas, bolsas de tela, tazas; la obra completa o un detalle que ellos eligen).
- **Editar**: cambia título, año, medidas, técnica, foto… «Deshacer mis cambios» devuelve una obra original del sitio a sus datos de fábrica. Las obras que tú añadiste se pueden borrar.
- **Presentación de la portada** (la tarjeta encima de la tabla): elige y ordena las imágenes que aparecen arriba en la página de inicio.

## 4. Textos, CV, ajustes

- **Textos**: todas las frases del sitio en inglés, español y alemán. Elige la parte del sitio, cambia el texto, Publica. «Restaurar el original» devuelve la primera versión. Deja tal cual las palabras entre `{ }`.
- **CV**: estudios y exposiciones. Pulsa *Editar esta lista*, añade una entrada (va arriba), ordena por año, Publica.
- **Ajustes de la tienda, Vendedor y legal, Funciones**: PayPal, envíos, IVA, tu dirección, el proveedor de alojamiento de la política de privacidad. Los puntos verdes/rojos de arriba muestran lo que aún falta para abrir el pago.
- **Impresiones y merchandising**: para añadir productos, baja al final de la lista (*Añadir productos desde Gelato*) y pega un **Product UID** de Gelato, muchos a la vez (uno por línea) o elige el archivo de lista de precios de Gelato (CSV, texto o Excel): el admin encuentra todos los códigos de producto y prepara los productos, los **tamaños**, los **colores** y las zonas de impresión; tú solo escribes el **precio de cada tamaño** (el botón *Mismo precio para todos los tamaños* ayuda) y el envío. Con ✕ quitas un tamaño o color que no quieras vender. En cada producto, la *foto del producto* puede asignarse al color que muestra. Productos, precios, envíos, *Los clientes pueden elegir un detalle* y la *zona de impresión* de cada producto, y la lista de **originales** (verde = encontrado, rojo = falta) con la **imagen de detalle** (verde = detalles nítidos posibles, ámbar = falta: sube el archivo nítido una vez).
  **Fotos de producto:** bajo cada producto físico puedes subir una foto sencilla del producto real de Gelato (producto claro sobre fondo liso o transparente). Después arrastra el marco discontinuo hasta donde va la impresión y ajusta su tamaño. Los clientes verán su obra sobre esa foto real en lugar de un dibujo. *Volver a usar el dibujo* quita la foto; *Quitar este producto* lo saca de la lista.

## 5. Cuando alguien compra

- **Lámina / camiseta / postal / edición digital:** te llega un correo «Shop order …» con todo (qué, quién, dirección, importe). El pedido pasa solo al socio de impresión y el comprador recibe su confirmación. No tienes que hacer nada, salvo que un correo diga **ACTION NEEDED**: entonces el socio rechazó el pedido, el cliente ya pagó y el correo trae el pedido completo para que lo hagas a mano o devuelvas el dinero en PayPal.
- **Una obra original** pagada por PayPal: PayPal te manda un correo. Revisa el importe y la dirección, organiza el envío, pon la obra en **Vendida** en el admin y Publica. (Hasta entonces solo queda *reservada* en el navegador de ese comprador.)
- Los mensajes de clientes (contacto y encargos) llegan a tu correo; pulsa Responder.

## 6. Pedirle a Claude (todo lo que el admin no puede)

La pestaña **Pedir a Claude** prepara prompts listos para enviar: elige lo que quieres (añadir una obra, cambiar un texto, añadir una exposición, cambiar el diseño, añadir una función, arreglar algo), rellena los datos, pulsa **Copiar el prompt** y pégalo en tu sesión de Claude que tiene acceso a la carpeta compartida `WebMarin`. El prompt ya le cuenta a Claude qué es este proyecto y cuáles son las reglas, y Claude lee el archivo `CLAUDE.md` de la carpeta.

Cuando Claude haya cambiado archivos, pídele que ejecute `python3 tools/build-deploy.py`. Eso crea **`marinfranco-upload.zip`** en la carpeta: sube ese zip a tu alojamiento (Cloudflare: tu proyecto → subir; Netlify: arrástralo a la página Deploy). Lo que cambias en el admin **no** necesita subir nada.

## 7. La carpeta `WebMarin` y las imágenes en alta calidad

Tu carpeta compartida de Google Drive (`G:\Meine Ablage\WebMarin` en el PC que tiene Drive para escritorio) contiene todo:

- los archivos del sitio y estas guías,
- **`originals/`**: **los archivos de máxima calidad de tus obras.** Nombra cada archivo exactamente como la obra (el admin te muestra el nombre, por ejemplo `bahia-solano.jpg`). Se usan para las impresiones y las ediciones digitales. Nunca se muestran en el sitio y solo se vuelven descargables, por un enlace imposible de adivinar, cuando alguien pide esa obra.
- **`masters/`**: una copia nítida de 4096 px de cada obra que el admin crea por ti cuando subes el original de alta calidad. Los clientes recortan su «detalle» de ahí. Déjala quieta.
- `uploads/` (las fotos que subiste en el admin), `site-data/` (tus datos en vivo), `history/` (las últimas 40 versiones), `cutouts/` (los detalles que eligieron los clientes; los no pagados desaparecen a los 3 días). Esas cuatro déjalas quietas.

Para una lámina A0 nítida el archivo debería medir unos 5000 × 7000 px. Un archivo pequeño sirve para láminas pequeñas.

**Consejo para los detalles:** para que los clientes puedan elegir detalles nítidos, sube el original a través del admin (Obras → editar una obra, o Impresiones y merchandising → *Subir el archivo nítido…*) en lugar de solo copiarlo a la carpeta: así el admin crea también la *imagen de detalle*.

## 8. Si algo se ve mal

1. Un cambio no se ve: ¿pulsaste **Guardar y publicar**? Recarga el sitio (Ctrl+F5).
2. Clave incorrecta / bloqueado: espera 15 minutos tras muchos intentos fallidos.
3. Una obra nueva no muestra imagen: díselo a Claude («las imágenes de obras añadidas en el admin no se ven»); puede que haya que ajustar la forma de las direcciones de las imágenes de Drive.
4. Cualquier otra cosa: usa **Copias** para volver atrás o abre **Pedir a Claude → Algo está mal / roto**.

## 9. Legal, impuestos, dinero

Los textos legales son plantillas; un abogado debe revisarlos antes de la primera venta real. El IVA, el IVA de importación y las reglas de pequeño empresario requieren un asesor fiscal. Cada pedido de impresión te cuesta el precio del socio; el cliente te paga primero por PayPal. Detalles: `backend/SETUP.md`.

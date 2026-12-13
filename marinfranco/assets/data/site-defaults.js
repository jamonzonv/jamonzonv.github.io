// What the site shows until the admin overrides it: the home-page slideshow and the CV lists (education and exhibitions).
window.HERO_DEFAULT = ['cerro-mecana', 'prowling-the-flowers-of-evil', 'saturday-night-wrist', 'tigrillo-lanudo-entre-heliconias', 'dark-medieval-times-hstkveld', 'bahia-solano'];
// edu: k = key of the text in i18n.js (cv.edu.N). In the admin, an edited entry carries its own text in three languages instead.
// exh: what = cv.what.* key, kind = cv.kind.* key (see i18n.js).
window.CV_DEFAULT = {
  edu: [{ y: '2013–2015', k: 'cv.edu.2' }, { y: '2006–2010', k: 'cv.edu.1' }],
  exh: [
  { y: 2018, title: 'Mírala', what: 'drawings_print', kind: 'group', venue: 'Casa Rat Trap', place: 'Bogotá, Colombia' },
  { y: 2018, title: 'Colours from Beyond', what: 'painting_installation', kind: 'group', venue: 'Más Allá', place: 'Bogotá, Colombia' },
  { y: 2015, title: 'Houses of the Holy', what: 'paintings', kind: 'solo', venue: 'Alanus Hochschule', place: 'Alfter, Germany' },
  { y: 2014, title: 'Durcheinander', what: 'paintings', kind: 'group', venue: 'Künstler Forum', place: 'Bonn, Germany' },
  { y: 2014, title: '%100 Mixed Media', what: 'paintings', kind: 'group', venue: 'Werkshalle der Firma Schoeller Eitorf AG', place: 'Eitorf, Germany' },
  { y: 2010, title: 'Hvis lyset tar oss (If the light takes us)', what: 'drawings', kind: 'thesis', venue: 'Museum of Contemporary Art', place: 'Bogotá, Colombia' },
  { y: 2010, title: 'Bastard son of God', what: 'paintings', kind: 'solo', venue: 'Art Projects room, Universidad de los Andes', place: 'Bogotá, Colombia' },
  { y: 2009, title: 'Hvis lyset tar oss (If the light takes us)', what: 'drawings', kind: 'final', venue: 'Universidad de los Andes', place: 'Bogotá, Colombia' }
]
};
// Built-in product photos (assets/img/products/), found by the Gelato product code (skuTemplate). They win over photos stored with the data,
// so new photos reach the site without pressing anything in the admin; a photo uploaded in the admin still wins over these.
// Each photo: pa = width / height of the photo, x / y / w = the print area on the photo in % (a wrap print may be wider than the photo),
// clip = the visible side of a round product [x, y, w, h] in %, curve = how much the print bends on a round product (% of the photo height),
// ar = width / height of the print area when the product has none set, tint = a neutral photo coloured in the chosen colour (colours without their own photo),
// accent = a second, transparent picture of the coloured parts only (the inside and handle of a mug), coloured in the chosen colour.
// Print areas from Gelato: mug 11 oz (also colour inside) 200 × 96 mm and bottle 17 oz 87 × 110 mm, one side (support.gelato.com, printable area for mugs);
// premium tote 25.4 × 25.4 cm and crewneck T-shirts 30.5 × 40.6 cm (gelato.com product pages); the Tee Jays 5162 hoodie is not confirmed.
// cover = a finished example photo shown in the shop, work = the id of the work on it.
(function () {
  const P = 'assets/img/products/', TEE = { pa: 1, x: 33.5, y: 25, w: 33 };
  window.PRODUCT_PHOTOS = [
    { match: '_4-0_hor', photos: [{ src: P + 'poster-landscape.webp', pa: 1, x: 10.71, y: 20.14, w: 74.43, blend: 'multiply' }] },
    { match: 'flat_', photos: [{ src: P + 'poster.webp', pa: 1, x: 21.57, y: 9.14, w: 52.57, blend: 'multiply' }] },
    { match: 'gildan_5000', cover: { src: P + 'cover-tee.webp', work: 'dark-medieval-times-hstkveld' }, photos: [
      { src: P + 'tee-black.webp', color: 'black', ...TEE, blend: 'normal' }, { src: P + 'tee-white.webp', color: 'white', ...TEE, blend: 'multiply' },
      { src: P + 'tee-dark-heather.webp', color: 'dark-heather', ...TEE, blend: 'normal' }, { src: P + 'tee-orange.webp', color: 'orange', ...TEE, blend: 'normal' },
      { src: P + 'tee-irish-green.webp', color: 'irish-green', ...TEE, blend: 'normal' }, { src: P + 'tee-maroon.webp', color: 'maroon', ...TEE, blend: 'normal' },
      { src: P + 'tee-tint.webp', tint: true, ...TEE, blend: 'auto' }] },
    { match: 'tee-jays_5162', cover: { src: P + 'cover-hoodie.webp', work: 'bahia-solano' }, photos: [
      { src: P + 'hoodie-black.webp', color: 'black', pa: 1, x: 43.7, y: 28, w: 13, blend: 'normal' },
      { src: P + 'hoodie-powder-grey.webp', color: 'powder-grey', pa: 0.8003, x: 42.95, y: 24.7, w: 15, blend: 'normal' }] },
    { match: 'tote-bag', photos: [
      { src: P + 'tote-natural.webp', color: 'natural', pa: 0.574, x: 21.6, y: 52, w: 55.4, blend: 'multiply' },
      { src: P + 'tote-black.webp', color: 'black', pa: 0.5933, x: 23.6, y: 47, w: 53.9, blend: 'normal' }] },
    { match: 'mug_product_msz_11-oz', cover: { src: P + 'cover-mug.webp', work: 'los-angeles' }, photos: [
      { src: P + 'mug-white.webp', accent: P + 'mug-accent.webp', pa: 1, x: -11.25, y: 28.5, w: 114.2, ar: 200 / 96, blend: 'multiply', clip: [20.7, 25.5, 50.3, 62], curve: 2.2 }] },
    { match: 'bottle_product_bsz_17-oz', cover: { src: P + 'cover-bottle.webp', work: 'tigrillo-lanudo-entre-heliconias' }, photos: [
      { src: P + 'bottle-white.webp', pa: 1, x: 37.65, y: 45, w: 24.9, ar: 87 / 110, blend: 'multiply', clip: [40.6, 30, 19, 53], curve: 0.8 }] }
  ];
})();

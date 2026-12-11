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

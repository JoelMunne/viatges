# Viatges en grup

Web per organitzar un viatge en grup: calendari, itinerari, reserves, pagaments amb comprovants i resum econòmic.

- `index.html`: pàgina d'inici per crear o obrir un viatge.
- `viatge.html#<nom>`: la pàgina d'un viatge (és l'enllaç que es comparteix).
- Les dades de cada viatge es xifren al navegador (AES-GCM amb una clau derivada de la contrasenya amb PBKDF2) abans d'enviar-les. El servidor (`servidor/api.gs`, Google Apps Script) només guarda dades xifrades.
- `geo/`: on hi ha terra i aigua (`m`) i per on passen les vies de tren (`v`), en imatges petites de 15° per 15°. Serveixen perquè els vaixells vagin per l'aigua al mapa. Surten de [Natural Earth](https://www.naturalearthdata.com) (domini públic). Els camins per carretera són d'OSRM i els de tren, de BRouter, tots dos amb dades d'OpenStreetMap. Després, `js/precisio.js` els ajusta metre a metre al riu, al mar o a la via amb les peces del mapa ([OpenFreeMap](https://openfreemap.org), [OpenMapTiles](https://openmaptiles.org), © OpenStreetMap).
- `ocr/`: llegeix el text de les fotos, les captures i els PDF escanejats dins del navegador, sense enviar-los enlloc. És [Tesseract.js](https://github.com/naptha/tesseract.js) amb les dades de castellà de Tesseract (llicència Apache 2.0).
- `js/icones.js`: les icones són [Material Symbols](https://fonts.google.com/icons), de Google (llicència Apache 2.0).
- Logos de les companyies: els de les aerolínies els serveixen webs públiques de vols, i d'allà en surten també els colors de l'avió de cada vol al mapa (`js/aerolinies.js`). Els de trens, busos, vaixells i cotxes de tot el món són la icona de la web o de l'app de cada companyia, o el seu logo a Wikimedia Commons o a la Viquipèdia, i si la companyia no és a la llista, la icona de la web que es diu com ella (`js/companyies.js`); si no n'hi ha cap, el que surt al bitllet o a la captura que té adjuntada la reserva, retallat dins del navegador (`js/logodoc.js`). Són marques de cada companyia i no es guarden en aquest repositori.
- Cada transport demana les seves dades (`js/detalls.js`): el vol, el terminal i l'equipatge; el tren, el cotxe i la classe; el vaixell, el moll i a quina hora cal ser-hi; el cotxe o la moto de lloguer, qui condueix, la fiança o els cascos. Es desen amb la reserva a `mes`. Un lloguer de més d'un dia no és un trajecte (`js/lloguer.js`): surt com una barra al calendari, i els trajectes que es fan amb ell es treuen d'on es dorm.
- La foto de dalt de cada reserva (`js/cobertes.js`) és la d'allò que és: un avió de l'aerolínia, un tren o un vaixell de la companyia, l'activitat (Viquipèdia i Wikimedia Commons, amb l'autor) o, si és un allotjament sense foto lliure, el mapa del punt on és. Si no se'n troba cap, una de triada a mà (Pexels). També se n'hi pot posar una de pròpia, que es desa xifrada.
- Noms de les xarxes de transport del món (`js/companyies-mon.js`): [name-suggestion-index](https://github.com/osmlab/name-suggestion-index) d'OpenStreetMap, llicència BSD-3-Clause.
- El globus petit del Resum (`js/globus.js`) és un dibuix propi; els punts de terra surten de Natural Earth (domini públic).
- Fusos horaris per coordenades: [tz-lookup](https://github.com/photostructure/tz-lookup) (domini públic, CC0)

La foto de `img/enllac.jpg` (la que surt en enviar l'enllaç) és [Rice Terrace in Ubud](https://commons.wikimedia.org/wiki/File:Rice_Terrace_in_Ubud.jpg), de Rarioj, de domini públic; la ruta dibuixada a sobre i la icona són pròpies.

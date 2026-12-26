# Viatges en grup

Web per organitzar un viatge en grup: calendari, itinerari, reserves, pagaments amb comprovants i resum econòmic.

- `index.html`: pàgina d'inici per crear o obrir un viatge.
- `viatge.html#<nom>`: la pàgina d'un viatge (és l'enllaç que es comparteix).
- Les dades de cada viatge es xifren al navegador (AES-GCM amb una clau derivada de la contrasenya amb PBKDF2) abans d'enviar-les. El servidor (`servidor/api.gs`, Google Apps Script) només guarda dades xifrades.
- `geo/`: on hi ha terra i aigua (`m`) i per on passen les vies de tren (`v`), en imatges petites de 15° per 15°. Serveixen perquè els vaixells vagin per l'aigua al mapa. Surten de [Natural Earth](https://www.naturalearthdata.com) (domini públic). Els camins per carretera són d'OSRM i els de tren, de BRouter, tots dos amb dades d'OpenStreetMap. Després, `js/precisio.js` els ajusta metre a metre al riu, al mar o a la via amb les peces del mapa ([OpenFreeMap](https://openfreemap.org), [OpenMapTiles](https://openmaptiles.org), © OpenStreetMap).
- `ocr/`: llegeix el text de les fotos, les captures i els PDF escanejats dins del navegador, sense enviar-los enlloc. És [Tesseract.js](https://github.com/naptha/tesseract.js) amb les dades de castellà de Tesseract (llicència Apache 2.0).
- `js/icones.js`: les icones són [Material Symbols](https://fonts.google.com/icons), de Google (llicència Apache 2.0).
- Logos de les companyies: els de les aerolínies els serveixen webs públiques de vols; els de trens, busos, vaixells i cotxes són la icona de la web de cada companyia (`js/companyies.js`) o, si no n'hi ha, el que surt al bitllet que s'ha pujat, retallat dins del navegador (`js/logodoc.js`). Són marques de cada companyia i no es guarden en aquest repositori.
- Fusos horaris per coordenades: [tz-lookup](https://github.com/photostructure/tz-lookup) (domini públic, CC0)

La foto de `img/enllac.jpg` (la que surt en enviar l'enllaç) és [Rice Terrace in Ubud](https://commons.wikimedia.org/wiki/File:Rice_Terrace_in_Ubud.jpg), de Rarioj, de domini públic; la ruta dibuixada a sobre i la icona són pròpies.

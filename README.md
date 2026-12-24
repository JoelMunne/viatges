# Viatges en grup

Web per organitzar un viatge en grup: calendari, itinerari, reserves, pagaments amb comprovants i resum econòmic.

- `index.html`: pàgina d'inici per crear o obrir un viatge.
- `viatge.html#<nom>`: la pàgina d'un viatge (és l'enllaç que es comparteix).
- Les dades de cada viatge es xifren al navegador (AES-GCM amb una clau derivada de la contrasenya amb PBKDF2) abans d'enviar-les. El servidor (`servidor/api.gs`, Google Apps Script) només guarda dades xifrades.
- `geo/`: on hi ha terra i aigua (`m`) i per on passen les vies de tren (`v`), en imatges petites de 15° per 15°. Serveixen perquè els vaixells vagin per l'aigua al mapa. Surten de [Natural Earth](https://www.naturalearthdata.com) (domini públic). Els camins per carretera són d'OSRM i els de tren, de BRouter, tots dos amb dades d'OpenStreetMap.

La foto de `img/enllac.jpg` (la que surt en enviar l'enllaç) és [Rice Terrace in Ubud](https://commons.wikimedia.org/wiki/File:Rice_Terrace_in_Ubud.jpg), de Rarioj, de domini públic; la ruta dibuixada a sobre i la icona són pròpies.

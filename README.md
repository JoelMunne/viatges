# Viatges en grup

Web per organitzar un viatge en grup: calendari, itinerari, reserves, pagaments amb comprovants i resum econòmic.

- `index.html`: pàgina d'inici per crear o obrir un viatge.
- `viatge.html#<nom>`: la pàgina d'un viatge (és l'enllaç que es comparteix).
- Les dades de cada viatge es xifren al navegador (AES-GCM amb una clau derivada de la contrasenya amb PBKDF2) abans d'enviar-les. El servidor (`servidor/api.gs`, Google Apps Script) només guarda dades xifrades.

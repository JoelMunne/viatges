/* Comú a la pàgina d'inici i a la de cada viatge: xifrat, connexió amb el servidor i sessions.
   Tot el contingut d'un viatge es xifra aquí, al navegador, abans d'enviar-lo. */
var VW = (function(){
  var API = window.VW_API || 'https://script.google.com/macros/s/AKfycbzk39u9hgOdxOFzDttPR6sB47Gr-zChkjYKuseLC_bDEwsl71XQZiTPg3IGI1_ED31ueg/exec';
  var CLIENT = '942061935064-1vmhu6mhd3o0erqlulgoo8iomfgeliqm.apps.googleusercontent.com';
  var ITER = 310000, enc = new TextEncoder(), dec = new TextDecoder();
  var S = window.crypto && window.crypto.subtle;

  function b64(bytes){ var s = '', u = new Uint8Array(bytes); for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function deB64(t){ var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function hex(bytes){ return Array.prototype.map.call(new Uint8Array(bytes), function(b){ return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function aleat(n){ return crypto.getRandomValues(new Uint8Array(n)); }

  function post(a, dades){
    var cos = Object.assign({ a: a }, dades || {});
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cos), redirect: 'follow' })
      .catch(function(){ throw new Error('No hi ha connexió amb el servidor. Comprova internet i torna-ho a provar.'); })
      .then(function(r){ if (!r.ok) throw new Error('El servidor no respon (' + r.status + '). Torna-ho a provar.'); return r.json(); })
      .then(function(j){ if (j && j.error) throw new Error(j.error); return j; });
  }

  /* contrasenya + sal → clau que obre la clau de dades (kek) i una clau per identificar-se al servidor (auth) */
  function derivar(pass, sal, iter){
    if (!S) return Promise.reject(new Error('Aquest navegador no pot xifrar. Obre la web amb un navegador actualitzat (https).'));
    return S.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits'])
      .then(function(k){ return S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deB64(sal), iterations: iter }, k, 512); })
      .then(function(bits){ var b = new Uint8Array(bits);
        return S.importKey('raw', b.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']).then(function(kek){ return { kek: kek, auth: hex(b.slice(32)) }; }); });
  }
  function sha(t){ return S.digest('SHA-256', enc.encode(t)).then(hex); }
  function clauDades(raw){ return S.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  function xifrar(clau, bytes){ var iv = aleat(12); return S.encrypt({ name: 'AES-GCM', iv: iv }, clau, bytes).then(function(ct){ return { iv: b64(iv), ct: b64(ct) }; }); }
  function desxifrar(clau, x){ return S.decrypt({ name: 'AES-GCM', iv: deB64(x.iv) }, clau, deB64(x.ct)).then(function(b){ return new Uint8Array(b); }); }

  /* ---------- sessions guardades en aquest dispositiu ---------- */
  function llegirSessions(){ try { return JSON.parse(localStorage.getItem('vw-sessions') || '{}') || {}; } catch (e) { return {}; } }
  function guardarSessions(s){ try { localStorage.setItem('vw-sessions', JSON.stringify(s)); } catch (e) { } }
  function sessio(id){ return llegirSessions()[id] || null; }
  /* extra: { foto, inici, final } per pintar la targeta del viatge a la pàgina d'inici */
  function recordar(id, auth, dekB64, nom, extra){ var s = llegirSessions(), a = s[id] || {};
    s[id] = Object.assign({}, a, extra || {}, { auth: auth, dek: dekB64, nom: nom || a.nom || id, vist: Date.now() }); guardarSessions(s); }
  function retocar(id, extra){ var s = llegirSessions(); if (!s[id]) return; Object.assign(s[id], extra); guardarSessions(s); }
  function oblidar(id){ var s = llegirSessions(); delete s[id]; guardarSessions(s); try { sessionStorage.removeItem('vw-tmp-' + id); localStorage.removeItem('vw-cache-' + id); } catch (e) { } }
  /* còpia local (xifrada, igual que al servidor) per obrir el viatge a l'instant; només als dispositius on es recorda la sessió */
  function desaCache(id, v, dades){ if (!sessio(id)) return; try { var t = JSON.stringify({ v: v, d: dades }); if (t.length < 3e6) localStorage.setItem('vw-cache-' + id, t); } catch (e) { try { localStorage.removeItem('vw-cache-' + id); } catch (e2) { } } }
  function llegeixCache(id){ try { return JSON.parse(localStorage.getItem('vw-cache-' + id) || 'null'); } catch (e) { return null; } }
  /* obert sense «recordar»: només dura mentre la pestanya és oberta */
  function temporal(id, auth, dekB64){ try { sessionStorage.setItem('vw-tmp-' + id, JSON.stringify({ auth: auth, dek: dekB64 })); } catch (e) { } }
  function sessioTmp(id){ try { return JSON.parse(sessionStorage.getItem('vw-tmp-' + id) || 'null'); } catch (e) { return null; } }
  function viatgesRecordats(){ var s = llegirSessions(); return Object.keys(s).map(function(id){ return { id: id, nom: s[id].nom, vist: s[id].vist, port: s[id].port, inici: s[id].inici, final: s[id].final }; }).sort(function(a, b){ return (b.vist || 0) - (a.vist || 0); }); }

  /* un nom de viatge per posar-lo ben gran: «Sud-est» no es pot partir pel guionet */
  function titol(t){ return String(t || '').split(/\s+/).map(function(w){ return /.-./.test(w) && w.length < 18 ? '<span class="nb">' + esc(w) + '</span>' : esc(w); }).join(' '); }

  /* ---------- un viatge obert ---------- */
  function Viatge(id, auth, dek, dekB64){ this.id = id; this.auth = auth; this.dek = dek; this.dekB64 = dekB64; this.v = 0; this.estat = null; }
  Viatge.prototype.carregar = function(){ var self = this;
    return post('llegir', { id: self.id, auth: self.auth, si: self.estat ? self.v : 0 }).then(function(r){
      if (r.igual) return false;
      return desxifrar(self.dek, r.dades).then(function(b){ self.estat = JSON.parse(dec.decode(b)); self.v = r.v; desaCache(self.id, r.v, r.dades); return true; }); }); };
  /* aplica un canvi sobre l'última versió; si algú altre ha desat mentrestant, es torna a aplicar */
  /* per anar de pressa: primer es prova de desar directament sobre la versió que ja es té (un sol viatge al servidor);
     només si algú altre ha desat mentrestant es torna a llegir i a aplicar. La web pot mostrar el canvi abans que el servidor contesti */
  Viatge.prototype.canviar = function(fn){ var self = this, intent = 0, mostrat = false;
    function prova(rapid){
      return (rapid && self.estat && self.v > 0 ? Promise.resolve() : self.carregar()).then(function(){
        var nou = JSON.parse(JSON.stringify(self.estat)), res = fn(nou), xx;
        if (!mostrat && window.VW && VW.previsualitza) { mostrat = true; try { VW.previsualitza(nou); } catch (e) { } }
        return xifrar(self.dek, enc.encode(JSON.stringify(nou))).then(function(x){ xx = x; return post('desar', { id: self.id, auth: self.auth, v: self.v, dades: x }); })
          .then(function(r){
            if (r.conflicte) { if (++intent > 4) throw new Error('Algú altre està desant canvis ara mateix. Torna-ho a provar.'); self.v = -1; return prova(false); }
            self.estat = nou; self.v = r.v; desaCache(self.id, r.v, xx);
            if (mostrat && window.VW && VW.desat) { try { VW.desat(); } catch (e) { } }
            return res; });
      }); }
    return prova(true).catch(function(e){ if (mostrat && window.VW && VW.errorDesant) { try { VW.errorDesant(e); } catch (e2) { } } throw e; }); };
  /* arxius: una capçalera amb el nom i el tipus + el contingut, tot xifrat */
  Viatge.prototype.pujar = function(f){ var self = this;   // f = { nom, mime, b64 }
    var cap = enc.encode(JSON.stringify({ nom: f.nom, mime: f.mime })), cos = deB64(f.b64), tot = new Uint8Array(4 + cap.length + cos.length);
    new DataView(tot.buffer).setUint32(0, cap.length); tot.set(cap, 4); tot.set(cos, 4 + cap.length);
    return xifrar(self.dek, tot).then(function(x){ return post('pujar', { id: self.id, auth: self.auth, dades: x.iv + '.' + x.ct }); }).then(function(r){ return r.fid; }); };
  Viatge.prototype.baixar = function(fid){ var self = this;
    return post('baixar', { id: self.id, auth: self.auth, fid: fid }).then(function(r){ var p = r.dades.split('.'); return desxifrar(self.dek, { iv: p[0], ct: p[1] }); })
      .then(function(tot){ var n = new DataView(tot.buffer).getUint32(0), cap = JSON.parse(dec.decode(tot.slice(4, 4 + n)));
        return { nom: cap.nom, mime: cap.mime, b64: b64(tot.slice(4 + n)) }; }); };
  /* una versió anterior del viatge, xifrada amb la mateixa clau i guardada com un arxiu més, o com uns quants trossos (js/recuperar.js) */
  Viatge.prototype.copia = function(fids){ var self = this; return Promise.all(fids.map(function(f){ return post('baixar', { id: self.id, auth: self.auth, fid: f }); })).then(function(R){ var p = R.map(function(r){ return String(r.dades).replace(/\s+/g, ''); }).join('').split('.'); return desxifrar(self.dek, { iv: p[0], ct: p[1] }); }).then(function(b){ return JSON.parse(dec.decode(b)); }); };
  /* un mateix comprovant pot servir per a més d'un pagament: només s'esborra quan ja no surt enlloc del viatge */
  Viatge.prototype.esborrar = function(fids){ var tot = JSON.stringify(this.estat || {}); fids = (fids || []).filter(function(f, i, a){ return f && a.indexOf(f) === i && tot.indexOf('"' + f + '"') < 0; }); if (!fids.length) return Promise.resolve();
    return post('esborrar', { id: this.id, auth: this.auth, fids: fids }).catch(function(){}); };
  /* el nom i les dates es poden veure sense contrasenya (a la pantalla d'entrar), i la foto només si el propietari n'ha triat una (la que surt sola pot dir on aneu); la resta, no */
  Viatge.prototype.publicar = function(){ var c = (this.estat && this.estat.config) || {}, pub = { nom: c.nom || '', inici: c.inici || '', final: c.final || '', foto: c.portada || '' };
    if (this._pub === JSON.stringify(pub)) return; this._pub = JSON.stringify(pub);
    return post('pub', { id: this.id, auth: this.auth, pub: pub }).catch(function(){}); };
  /* recuperació amb Google: el propietari guarda (o treu) la clau del viatge al servidor */
  Viatge.prototype.custodia = function(activa){
    return post('custodia', { id: this.id, auth: this.auth, google: tokenGoogle(), dek: activa ? this.dekB64 : undefined, treure: !activa }); };
  Viatge.prototype.eliminar = function(){ var self = this;
    return post('eliminar', { id: self.id, auth: self.auth, confirma: self.id, google: tokenGoogle() }).then(function(){ oblidar(self.id); }); };
  Viatge.prototype.canviarContrasenya = function(nova){ var self = this, sal = b64(aleat(16)), d;
    return derivar(nova, sal, ITER).then(function(x){ d = x; return xifrar(d.kek, deB64(self.dekB64)); })
      .then(function(emb){ return sha(d.auth).then(function(ver){ return post('clau', { id: self.id, auth: self.auth, sal: sal, iter: ITER, nouVer: ver, emb: emb, google: tokenGoogle() }); }); })
      .then(function(){ self.auth = d.auth; if (sessio(self.id)) recordar(self.id, d.auth, self.dekB64); }); };

  function infoPublica(id){ return post('sal', { id: id }).then(function(r){ return r.pub || null; }); }
  function info(id){ return post('sal', { id: id }); }
  /* contrasenya perduda: el propietari, amb Google, rep la clau del viatge i n'hi posa una de nova */
  function restablir(id, nova, google){
    var sal = b64(aleat(16)), d, raw;
    return post('recuperar', { id: id, google: google }).then(function(r){ raw = deB64(r.dek); return derivar(nova, sal, ITER); })
      .then(function(x){ d = x; return Promise.all([xifrar(d.kek, raw), sha(d.auth)]); })
      .then(function(a){ return post('restablir', { id: id, google: google, sal: sal, iter: ITER, nouVer: a[1], emb: a[0] }); })
      .then(function(){ return clauDades(raw); })
      .then(function(dek){ var v = new Viatge(id, d.auth, dek, b64(raw)); return v.carregar().then(function(){ return v; }); });
  }
  function obrir(id, pass){
    var s; return post('sal', { id: id }).then(function(r){ s = r; return derivar(pass, r.sal, r.iter); })
      .then(function(d){ return post('llegir', { id: id, auth: d.auth }).then(function(r){
        return desxifrar(d.kek, r.emb).then(function(raw){ return clauDades(raw).then(function(dek){
          var v = new Viatge(id, d.auth, dek, b64(raw));
          return desxifrar(dek, r.dades).then(function(b){ v.estat = JSON.parse(dec.decode(b)); v.v = r.v; return v; }); }); })
        .catch(function(e){ if (/operation|decrypt/i.test(String(e && (e.name + e.message)))) throw new Error('No s’ha pogut desxifrar el viatge.'); throw e; }); }); });
  }
  function obrirSessio(id){ var s = sessio(id) || sessioTmp(id); if (!s) return Promise.resolve(null);
    return clauDades(deB64(s.dek)).then(function(dek){ var v = new Viatge(id, s.auth, dek, s.dek), c = sessio(id) && llegeixCache(id);
      var delServidor = function(){ return v.carregar().then(function(){ return v; }); };
      if (!c || !c.d) return delServidor();
      // s'obre a l'instant amb la còpia local i, tot seguit, la web comprova si hi ha res de nou
      return desxifrar(dek, c.d).then(function(b){ v.estat = JSON.parse(dec.decode(b)); v.v = c.v; v.deCache = true; return v; }).catch(delServidor); })
      .catch(function(e){ if (/incorrecta|No existeix/.test(e.message)) { oblidar(id); return null; } throw e; }); }
  function crear(id, pass, estat, google, custodia){
    var sal = b64(aleat(16)), raw = aleat(32), d, dek;
    return derivar(pass, sal, ITER).then(function(x){ d = x; return clauDades(raw); }).then(function(k){ dek = k; return Promise.all([xifrar(d.kek, raw), xifrar(dek, enc.encode(JSON.stringify(estat))), sha(d.auth)]); })
      .then(function(a){ return post('crear', { id: id, sal: sal, iter: ITER, ver: a[2], emb: a[0], dades: a[1], google: google, custodia: custodia ? b64(raw) : undefined }); })
      .then(function(r){ var v = new Viatge(id, d.auth, dek, b64(raw)); v.estat = estat; v.v = r.v; return v; });
  }
  /* ---------- inici de sessió amb Google (només per al propietari) ---------- */
  var gis = null;
  function carregarGIS(){
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
    if (!gis) gis = new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function(){ ok(); }; s.onerror = function(){ gis = null; ko(new Error('No s’ha pogut carregar l’inici de sessió de Google. Comprova la connexió.')); }; document.head.appendChild(s); });
    return gis; }
  /* pinta el botó de Google dins «el»; crida «fet(token, correu)» quan s'ha iniciat la sessió */
  function botoGoogle(el, fet){
    return carregarGIS().then(function(){
      google.accounts.id.initialize({ client_id: CLIENT, callback: function(r){ var c = correuToken(r.credential);
        try { sessionStorage.setItem('vw-google', r.credential); } catch (e) { } fet(r.credential, c); }, auto_select: false, cancel_on_tap_outside: true });
      google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'ca', width: Math.min(320, el.clientWidth || 320) }); }); }
  function correuToken(t){ try { var p = String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return (JSON.parse(decodeURIComponent(escape(atob(p + '==='.slice((p.length + 3) % 4))))).email || '').toLowerCase(); } catch (e) { return ''; } }
  function tokenGoogle(){ try { return sessionStorage.getItem('vw-google') || ''; } catch (e) { return ''; } }
  function sortirGoogle(){ try { sessionStorage.removeItem('vw-google'); } catch (e) { } try { google.accounts.id.disableAutoSelect(); } catch (e) { } }

  /* codi de creador (ja no es fa servir; es manté per als viatges antics) */
  function resumCodi(codi, sal){ sal = sal || b64(aleat(16));
    return S.importKey('raw', enc.encode(codi), 'PBKDF2', false, ['deriveBits']).then(function(k){ return S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deB64(sal), iterations: 100000 }, k, 256); })
      .then(function(b){ return { sal: sal, h: hex(b) }; }); }
  /* ---------- fotos de portada (Pexels, ús lliure) ---------- */
  var PX = 'https://images.pexels.com/photos/';
  var FOTOS = [
    { id: 'platja', nom: 'Platja tropical', src: PX + '3319712/pexels-photo-3319712.jpeg', pos: 'center 62%' },
    { id: 'illes', nom: 'Illes i penya-segats', src: PX + '573849/pexels-photo-573849.jpeg', pos: 'center 55%' },
    { id: 'cala', nom: 'Cala', src: PX + '36532574/pexels-photo-36532574/free-photo-of-stunning-aerial-view-of-mallorca-s-pristine-cove.jpeg', pos: 'center 50%' },
    { id: 'poble', nom: 'Poble de costa', src: PX + '6510108/pexels-photo-6510108.jpeg', pos: 'center 55%' },
    { id: 'temples', nom: 'Temples i globus', src: PX + '9256408/pexels-photo-9256408.jpeg', pos: 'center 60%' },
    { id: 'llac', nom: 'Llac de muntanya', src: PX + '9389047/pexels-photo-9389047.jpeg', pos: 'center 55%' },
    { id: 'fiord', nom: 'Fiord', src: PX + '10630770/pexels-photo-10630770.jpeg', pos: 'center 55%' },
    { id: 'aurora', nom: 'Aurora boreal', src: PX + '26646276/pexels-photo-26646276/free-photo-of-dawn-by-the-stream.jpeg', pos: 'center 40%' },
    { id: 'neu', nom: 'Neu', src: PX + '31348697/pexels-photo-31348697/free-photo-of-solo-skier-on-scenic-snow-covered-mountain-slope.jpeg', pos: 'center 45%' },
    { id: 'desert', nom: 'Desert', src: PX + '28829635/pexels-photo-28829635/free-photo-of-golden-sahara-desert-dunes-at-sunset.jpeg', pos: 'center 55%' },
    { id: 'carretera', nom: 'Carretera', src: PX + '18514240/pexels-photo-18514240/free-photo-of-highway-through-desert.jpeg', pos: 'center 50%' },
    { id: 'nit', nom: 'Ciutat de nit', src: PX + '9513906/pexels-photo-9513906.jpeg', pos: 'center 55%' },
    { id: 'teulades', nom: 'Teulades', src: PX + '16414115/pexels-photo-16414115/free-photo-of-dense-architecture-of-city.jpeg', pos: 'center 50%' },
    { id: 'roma', nom: 'Ciutat antiga', src: PX + '12496253/pexels-photo-12496253.jpeg', pos: 'center 50%' },
    { id: 'japo', nom: 'Japó', src: PX + '26946364/pexels-photo-26946364/free-photo-of-kiyomizu-temple-in-kyoto.jpeg', pos: 'center 40%' },
    { id: 'turons', nom: 'Turons i vinyes', src: PX + '28520318/pexels-photo-28520318/free-photo-of-stunning-aerial-view-of-rolling-hills-in-tuscany.jpeg', pos: 'center 50%' },
    { id: 'safari', nom: 'Safari', src: PX + '39565529/pexels-photo-39565529/free-photo-of-majestic-giraffes-in-mikumi-national-park-tanzania.jpeg', pos: 'center 55%' },
    { id: 'acampada', nom: 'Acampada', src: PX + '10111886/pexels-photo-10111886.jpeg', pos: 'center 55%' }];
  function foto(id){ for (var i = 0; i < FOTOS.length; i++) if (FOTOS[i].id === id) return FOTOS[i]; return FOTOS[0]; }
  function fotoUrl(id, w){ return foto(id).src + '?auto=compress&cs=tinysrgb&w=' + (w || 1600); }
  function fotoAtzar(llevat){ var c = FOTOS.filter(function(f){ return f.id !== llevat; }); return c[Math.floor(Math.random() * c.length)].id; }
  /* posa la foto de fons a un element amb un degradat al damunt perquè el text es llegeixi; la canvia quan ja s'ha carregat */
  function fons(el, id, grad, w){ if (!el) return; var f = foto(id), u = fotoUrl(f.id, w || (window.innerWidth > 900 ? 1920 : 1100));
    if (el.dataset.foto === f.id) return; el.dataset.foto = f.id;
    var posa = function(){ if (el.dataset.foto !== f.id) return; el.style.backgroundImage = (grad ? grad + ',' : '') + 'url("' + u + '")'; el.style.backgroundPosition = f.pos || 'center'; el.style.backgroundSize = 'cover'; };
    var im = new Image(); im.onload = im.onerror = posa; im.src = u; if (im.complete) posa(); }

  function slug(t){ return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* tipus d'activitats i altres despeses que es proposen en crear un viatge (el propietari en pot afegir més) */
  var SUBS_DEF = [{ sub: 'menjar', n: 'Menjar i beure', ic: '🍜' }, { sub: 'despl', n: 'Taxis i desplaçaments', ic: '🛺' }, { sub: 'entrades', n: 'Activitats i entrades', ic: '🎟️' },
    { sub: 'compres', n: 'Compres', ic: '🛍️' }, { sub: 'altres', n: 'Altres', ic: '💸' }];
  var TIPUS_T_DEF = [{ n: 'Vol', ic: '✈️', m: 'avio' }, { n: 'Bus', ic: '🚌', m: 'carretera' }, { n: 'Tren', ic: '🚆', m: 'tren' }, { n: 'Vaixell / ferri', ic: '⛴️', m: 'vaixell' },
    { n: 'Minibus / transfer', ic: '🚐', m: 'carretera' }, { n: 'Cotxe de lloguer', ic: '🚗', m: 'carretera' }, { n: 'Moto de lloguer', ic: '🛵', m: 'carretera' }, { n: 'Altres', ic: '🧭', m: 'carretera' }];
  var TIPUS_A_DEF = [{ n: 'Hotel', ic: '🏨' }, { n: 'Hostal / alberg', ic: '🛏️' }, { n: 'Apartament', ic: '🏢' }, { n: 'Casa / Airbnb', ic: '🏡' },
    { n: 'Resort', ic: '🏝️' }, { n: 'Homestay', ic: '🛖' }, { n: 'Càmping', ic: '🏕️' }, { n: 'Altres', ic: '🏠' }];
  /* selector d'emojis: es tria tocant-ne un (no cal copiar-lo ni enganxar-lo) */
  var EMOJIS = ['🍜','🍣','🍕','🍔','🥗','🥐','🍦','☕','🍹','🍺','🍷','🥥',
    '✈️','🚆','🚇','🚌','🚐','🚕','🚗','🛵','🚲','🛺','⛴️','🚤','🛶','🚠','🚁','🧭',
    '🏨','🏢','🏠','🏡','🏝️','🛖','🏕️','⛺','🏯','🏰','🛏️','🛌',
    '🎟️','🏛️','🛕','⛩️','🗺️','🏖️','🌋','🤿','🏄','🧗','🥾','🎢','🎭','🎤','💆','🐘','🐒','📸',
    '🛍️','🎁','👕','🕶️','💊','🧴','🧺','🚿','✂️','📱','🔌','📦','🧳','💸','💶','💳','🧾','🏷️','⭐','❤️','🎉','⚽'];
  function triaEmoji(btn, cb){
    var vell = document.getElementById('emojipop'); if (vell) { var era = vell._btn === btn; vell.remove(); if (era) return; }
    var pop = document.createElement('div'); pop.id = 'emojipop'; pop._btn = btn; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Tria una icona');
    var ja = {}; pop.innerHTML = EMOJIS.filter(function(e){ var k = icoDe(e) || e; if (ja[k]) return false; ja[k] = 1; return true; }).map(function(e){ return '<button type="button" data-em="' + e + '" aria-label="' + e + '">' + icE(e) + '</button>'; }).join('');
    document.body.appendChild(pop);
    var r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    var x = Math.max(8, Math.min(r.left, vw - w - 8)), y = r.bottom + 6; if (y + h > vh - 8) y = Math.max(8, r.top - h - 6);
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
    var tanca = function(){ pop.remove(); document.removeEventListener('mousedown', fora, true); document.removeEventListener('keydown', esc2, true); window.removeEventListener('scroll', tanca, true); };
    var fora = function(e){ if (!pop.contains(e.target) && e.target !== btn && !btn.contains(e.target)) tanca(); };
    var esc2 = function(e){ if (e.key === 'Escape') { e.stopPropagation(); tanca(); btn.focus(); } };
    pop.addEventListener('click', function(e){ var b = e.target.closest('[data-em]'); if (!b) return; cb(b.dataset.em); tanca(); btn.focus(); });
    setTimeout(function(){ document.addEventListener('mousedown', fora, true); document.addEventListener('keydown', esc2, true); window.addEventListener('scroll', tanca, true); }, 0);
    var p0 = pop.querySelector('button'); if (p0) p0.focus();
  }
  /* un botó amb l'emoji triat: guarda el valor a data-v */
  function botoEmoji(btn, def){ btn.dataset.v = btn.dataset.v || def || '🏷️'; btn.innerHTML = icE(btn.dataset.v);
    btn.onclick = function(){ triaEmoji(btn, function(e){ btn.dataset.v = e; btn.innerHTML = icE(e); }); }; }
  return { SUBS_DEF: SUBS_DEF, TIPUS_T_DEF: TIPUS_T_DEF, TIPUS_A_DEF: TIPUS_A_DEF, EMOJIS: EMOJIS, triaEmoji: triaEmoji, botoEmoji: botoEmoji, post: post, obrir: obrir, obrirSessio: obrirSessio, crear: crear, recordar: recordar, retocar: retocar, temporal: temporal, oblidar: oblidar, FOTOS: FOTOS, foto: foto, fotoUrl: fotoUrl, fotoAtzar: fotoAtzar, fons: fons, sessio: sessio, sessioTmp: sessioTmp, titol: titol, viatgesRecordats: viatgesRecordats,
    infoPublica: infoPublica, info: info, restablir: restablir, resumCodi: resumCodi, botoGoogle: botoGoogle, tokenGoogle: tokenGoogle, correuToken: correuToken, sortirGoogle: sortirGoogle, slug: slug, esc: esc, b64: b64, deB64: deB64, ID: /^[a-z0-9][a-z0-9-]{2,39}$/,
    PLATAFORMES: ['Booking', 'Airbnb', 'Trip.com', 'Agoda', 'Hostelworld', 'Expedia', 'Skyscanner', 'Kiwi.com', 'Gotogate', '12Go', 'Klook', 'GetYourGuide', 'Directe'] };
})();

/* ---------- tocar fora d'una finestra la tanca ----------
   …però només si s'hi ha tocat de debò. Si se selecciona un text arrossegant (per copiar-lo o per enganxar-n'hi un altre a sobre) i es deixa anar fora, el navegador també en diu «clic»,
   i la finestra es tancava amb tot el que s'hi havia escrit. */
(function(){ var baix = null; ['pointerdown', 'mousedown', 'touchstart'].forEach(function(t){ document.addEventListener(t, function(e){ baix = e.target; }, true); });
  document.addEventListener('click', function(e){ var f = e.target, b = baix; baix = null; if (b && b !== f && f.matches && f.matches('.scrim,.wsc,#wiz,#obr,#fabbg')) { e.stopPropagation(); e.preventDefault(); } }, true); })();

/* desplaçar suaument fins a un punt, sense passar-se mai del final: el Safari de l'iPhone no s'hi atura sol, i quedava un tros en blanc */
function suauFins(e, a){ var w = e === document.scrollingElement || e === document.documentElement, H = e.scrollHeight - (w ? window.innerHeight : e.clientHeight), W = e.scrollWidth - e.clientWidth, o = { behavior: window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' };
  if (a.top != null) o.top = Math.max(0, Math.min(H, Math.round(a.top))); if (a.left != null) o.left = Math.max(0, Math.min(W, Math.round(a.left))); (w ? window : e).scrollTo(o); }

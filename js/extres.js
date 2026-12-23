/* Mapa, Notes, ajudes, Excel, tipus que tria el propietari i configuració. Els diners (Despeses i Resum) són a diners.js.
   Les dades van, com tota la resta, xifrades dins de l'estat del viatge. */

/* si el navegador tenia guardada la pàgina d'abans i aquests scripts ja són els nous, es torna a demanar (un sol cop per versió) */
var VW_VERSIO = '1798037904';   // la posa build.py
(function(){ var sc = document.currentScript, v = sc && (/[?&]v=(\w+)/.exec(sc.src) || [])[1]; if (!v || v === VW_VERSIO) return;
  try { if (sessionStorage.getItem('vw-recarregat') === VW_VERSIO) return; sessionStorage.setItem('vw-recarregat', VW_VERSIO); location.reload(); } catch (e) { } })();

/* =================== «servidor»: notes =================== */
function nouIdG(S, k, p){ S.seq = S.seq || {};
  var mx = Math.max.apply(null, [S.seq[p] || 0].concat((S[k] || []).map(function(x){ return parseInt(String(x.id).slice(1), 10) || 0; })));
  S.seq[p] = mx + 1; return p + (mx + 1); }
function elementG(S, k, id){ var o = (S[k] || []).filter(function(x){ return x.id === id; })[0]; if (!o) throw new Error('Ja no existeix. Torna a carregar la pàgina.'); return o; }
SERV.webNota = function(o){
  var nous = o.fitxersNous || [], treure = o.treure || [];
  return Promise.all(nous.map(function(f){ return VIATGE.pujar(f).then(function(fid){ return { id: fid, nom: f.nom, mime: f.mime }; }); })).then(function(pujats){
    var fora = [];
    return VIATGE.canviar(function(S){
      var L = S.notes = S.notes || [], titol = String(o.titol || '').trim().slice(0, 120), text = String(o.text || '').slice(0, 20000);
      if (!titol) throw new Error('Posa-li un títol.');
      var v = o.id ? elementG(S, 'notes', o.id) : null;
      var arx = ((v && v.arxius) || []).filter(function(a){ if (treure.indexOf(a.id) >= 0) { fora.push(a.id); return false; } return true; }).concat(pujats);
      var nou = { id: v ? v.id : nouIdG(S, 'notes', 'N'), titol: titol, text: text, arxius: arx, creat: v ? v.creat : new Date().toISOString(), actualitzat: new Date().toISOString() };
      if (v) L[L.indexOf(v)] = nou; else L.push(nou);
    }).then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); })
      .catch(function(e){ VIATGE.esborrar(pujats.map(function(p){ return p.id; })); throw e; });
  });
};
SERV.webEliminarNota = function(id){ var fora = [];
  return VIATGE.canviar(function(S){ var o = elementG(S, 'notes', id); fora = (o.arxius || []).map(function(a){ return a.id; }); S.notes.splice(S.notes.indexOf(o), 1); })
    .then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); }); };

/* =================== utilitats de la pàgina =================== */
function dataLlarga(n){ return fdL(n).replace(/^./, function(c){ return c.toUpperCase(); }); }
function desarAmb(prom, missatge){ var y = window.scrollY; guardant(true);
  return prom.then(function(d){ D = d; VER = JSON.stringify(d); guardant(false); tancar(); pintar(); window.scrollTo(0, y); if (missatge) toast(missatge); return d; })
    .catch(function(e){ treuPantalla(false); pastillaDesant(false); var er = $('#err'); if (er) er.textContent = e.message; throw e; }); }
function enllacos(t){ return esc(t).replace(/(https?:\/\/[^\s<]+)/g, function(u){ return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'; }).replace(/\n/g, '<br>'); }
function obrirFull(titol, cos, peu){
  OBERT = true;
  $('#modal').innerHTML = '<div class="scrim" id="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(titol) + '"><header><h2>' + esc(titol) + '</h2><button class="x" id="xf" aria-label="Tancar">✕</button></header>' +
    cos + '<div class="err" id="err" role="alert"></div><div class="foot">' + peu + '</div></div></div>';
  $('#xf').onclick = tancar; if ($('#cancel')) $('#cancel').onclick = tancar;
  $('#scrim').addEventListener('click', function(e){ if (e.target.id === 'scrim') tancar(); });
}
function memo(k, v){ try { if (v === undefined) return localStorage.getItem('vw-' + k + '-' + ID); localStorage.setItem('vw-' + k + '-' + ID, v); } catch (e) { return null; } }

/* el botó «Afegir» també obre les despeses del dia a dia (data-new="dia:menjar"…) */
var formulariAnt = formulari;
formulari = function(k, o){ if (String(k).indexOf('dia:') === 0) return formDespesa(null, null, String(k).slice(4)); return formulariAnt(k, o); };

/* =================== pestanyes =================== */
var NOUS_TABS = { mapa: function(){ return pintarMapa(); }, desp: function(){ return pintarDespeses(); }, notes: function(){ return pintarNotes(); } };
var pintarAnt = pintar;
pintar = function(){
  if (!D) return;
  var fab = $('#fab'), nota = TAB === 'notes';
  fab.innerHTML = '<span style="font-size:20px;line-height:1">＋</span> ' + (nota ? 'Nota' : 'Afegir'); fab.dataset.nou = nota ? 'notes' : '';
  menuAfegir();
  if (!NOUS_TABS[TAB]) { pintarAnt.apply(this, arguments); fab.classList.remove('hide'); return; }
  pintarCap(); fab.classList.remove('hide'); tancarFab();
  $('#main').innerHTML = NOUS_TABS[TAB]();
  if (TAB === 'mapa') dibuixarMapa();
  if (typeof posaFoto === 'function' && !(CFG && CFG.foto)) posaFoto();
};
/* el menú «Afegir», en dos grups perquè es vegi la diferència: les reserves i les activitats surten al calendari i a l'itinerari (les reserves només les afegeix qui pot editar);
   les despeses del dia a dia (un taxi, un sopar…) només compten als comptes. «Tornar diners a algú» només surt a la pestanya Despeses */
function menuAfegir(){ var m = $('#fabmenu'); if (!m || !D) return; var res = potEditar();
  var b = function(k, ic, n, c, sol){ return '<button data-new="' + esc(k) + '"' + (sol ? ' class="sol"' : '') + '><i style="--c:' + c + '" aria-hidden="true">' + ic + '</i><span>' + esc(n) + '</span></button>'; }, g = function(t, s){ return '<p class="fm-g"><b>' + t + '</b>' + s + '</p>'; };
  var plans = subsG().filter(function(c){ return c.sub === 'entrades'; }), dia = subsG().filter(function(c){ return c.sub !== 'entrades'; }), bs = function(L){ return L.map(function(c, i){ return b('dia:' + c.sub, c.ic, c.n, c.c, i === L.length - 1 && L.length % 2); }).join(''); };   // si l'últim queda sol a la fila, l'omple
  var h = '<b class="fm-t">Què vols afegir?</b>' + (res ? g(plans.length ? 'Reserves i plans' : 'Reserves', 'surten al calendari i a l’itinerari') + b('allotjaments', '🏨', 'Allotjament', '#0E8C7A') + b('transports', '✈️', 'Vol, tren, bus…', '#E58E1A') + bs(plans) + g('Despeses del dia a dia', 'només als comptes') + bs(dia) : bs(dia.concat(plans))) +
    (TAB === 'desp' && hiHaDespeses() ? '<button class="fm-torna" data-new="dia:tornar"><i style="--c:#1B2640" aria-hidden="true">🤝</i><span>Tornar diners a algú</span></button>' : '');
  if (m._h !== h) { m._h = h; m.innerHTML = h; } }
/* a l'iPhone una data o una hora sense omplir surt en blanc: s'apunta aquí i l'estil hi posa un text */
function datesBuides(a){ $$('input[type=date],input[type=time]', a).forEach(function(i){ i.dataset.buit = i.value ? '' : i.type === 'date' ? 'Tria el dia' : 'Hora'; }); }
['input', 'change'].forEach(function(t){ document.addEventListener(t, function(e){ if (e.target && /^(date|time)$/.test(e.target.type)) datesBuides(document); }); });
$('#fab').onclick = function(){
  if (this.dataset.nou === 'notes') return formNota(null);
  obrirFab($('#fabmenu').classList.contains('hide')); };

/* =================== NOTES I DOCUMENTS =================== */
function pintarNotes(){
  var N = llista('notes').slice().sort(function(a, b){ return (b.actualitzat || '').localeCompare(a.actualitzat || ''); });
  var h = '<div class="bar"><h2>Notes i documents</h2></div>';
  if (!N.length) return h + '<div class="empty">Guarda aquí la informació útil del viatge: l’assegurança, telèfons d’emergència, adreces, enllaços, PDF o fotos. Toca el botó verd per crear la primera nota.</div>';
  return h + '<div class="notes">' + N.map(function(n){
    return '<article class="nota"><header><h3>' + esc(n.titol) + '</h3><button class="chipbtn" data-nedit="' + esc(n.id) + '">Editar</button></header>' +
      (n.text ? '<div class="n-text">' + enllacos(n.text) + '</div>' : '') +
      ((n.arxius || []).length ? '<div class="files">' + n.arxius.map(function(a){ return '<button class="chipbtn" data-fitxer="' + esc(a.id) + '">📄 ' + esc(a.nom) + '</button>'; }).join('') + '</div>' : '') +
      '<small class="hint">Actualitzada ' + esc(fdC(dn((n.actualitzat || '').slice(0, 10)))) + '</small></article>'; }).join('') + '</div>';
}
function formNota(n){
  var treure = [], nous = [];
  obrirFull(n ? 'Nota' : 'Nova nota', '<section><div class="fg">' + F('n_tit', 'Títol', { v: n ? n.titol : '', ph: 'Assegurança de viatge', full: 1 }) +
    '<label class="f full"><span>Text</span><textarea id="n_text" rows="7" placeholder="Número de pòlissa, telèfon d’assistència 24 h, enllaços…">' + esc(n ? n.text : '') + '</textarea></label></div>' +
    '<h3>Arxius <small class="opc">opcional</small></h3><div class="files" id="n_arx"></div><label class="drop mini" style="margin-top:8px"><span class="gran">' + CLIP + '</span><span>Afegir un PDF o una foto</span><input type="file" id="n_file" multiple></label></section>',
    (n ? '<button class="btn del" id="n_del">' + ICO_PAPERERA + 'Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var arx = function(){ var vells = ((n && n.arxius) || []).filter(function(a){ return treure.indexOf(a.id) < 0; });
    $('#n_arx').innerHTML = vells.map(function(a){ return '<span class="chipbtn">📄 ' + esc(a.nom) + ' <button class="xs" data-ntreu="' + esc(a.id) + '" aria-label="Treure ' + esc(a.nom) + '">✕</button></span>'; }).join('') +
      nous.map(function(f, i){ return '<span class="chipbtn nou">📄 ' + esc(f.name) + ' <button class="xs" data-nnou="' + i + '" aria-label="Treure ' + esc(f.name) + '">✕</button></span>'; }).join(''); };
  arx();
  $('#n_file').onchange = function(){ Array.prototype.forEach.call(this.files || [], function(f){ if (f.size > 15 * 1024 * 1024) { $('#err').textContent = f.name + ' és massa gran (màxim 15 MB).'; return; } nous.push(f); }); this.value = ''; arx(); };
  $('#n_arx').onclick = function(e){ var t = e.target.closest('[data-ntreu]'); if (t) { treure.push(t.dataset.ntreu); arx(); return; } var u = e.target.closest('[data-nnou]'); if (u) { nous.splice(+u.dataset.nnou, 1); arx(); } };
  if (!n && !petita()) setTimeout(function(){ var c = $('#n_tit'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this; b.disabled = true; b.textContent = nous.length ? 'Pujant arxius…' : 'Desant…';
    Promise.all(nous.map(function(f){ return reduirImatge(f); })).then(function(fx){
      return desarAmb(call('webNota', { id: n ? n.id : '', titol: val('n_tit'), text: $('#n_text').value, fitxersNous: fx, treure: treure }), 'Nota desada'); })
      .catch(function(){ b.disabled = false; b.textContent = 'Desar'; }); };
  if (n) $('#n_del').onclick = function(){ confirmar('Eliminar aquesta nota' + ((n.arxius || []).length ? ' i els seus arxius' : '') + '?', 'Eliminar', function(){ desarAmb(call('webEliminarNota', n.id), 'Nota eliminada').catch(function(){}); }); };
}

document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-nedit]'); if (!t || !D) return;
  var n = llista('notes').filter(function(x){ return x.id === t.dataset.nedit; })[0]; if (n) formNota(n); });

/* =================== MAPA DE LA RUTA (pestanya pròpia) =================== */
/* MapLibre + OpenFreeMap: mapa vectorial gratuït, sense clau ni compte */
var MLV = 'https://unpkg.com/maplibre-gl@4.7.1/dist/';
function carregarMapLibre(){ if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (!document.querySelector('link[data-ml]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = MLV + 'maplibre-gl.css'; l.dataset.ml = 1; document.head.appendChild(l); }
  return new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = MLV + 'maplibre-gl.js'; s.onload = function(){ ok(window.maplibregl); }; s.onerror = function(){ ko(new Error('No s’ha pogut carregar el mapa.')); }; document.head.appendChild(s); }); }
var GEO = (function(){ try { return JSON.parse(localStorage.getItem('vw-geo2') || '{}'); } catch (e) { return {}; } })(), GEOQ = Promise.resolve();
/* tots els llocs possibles amb aquest nom (n'hi pot haver més d'un: «Ha Long» també és un poble de Sud-àfrica) */
function geocodifica(q){ q = String(q || '').trim(); if (!q) return Promise.resolve([]); var k = q.toLowerCase();
  if (k in GEO) return Promise.resolve(GEO[k]);
  // OpenStreetMap (Nominatim) demana com a màxim una consulta per segon: van en fila
  var p = GEOQ.then(function(){ return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=ca&q=' + encodeURIComponent(q)).then(function(r){ return r.json(); }); })
    .then(function(j){ var v = (j || []).map(function(x){ return [+x.lat, +x.lon]; }); GEO[k] = v; try { localStorage.setItem('vw-geo2', JSON.stringify(GEO)); } catch (e) { } return v; })
    .catch(function(){ return []; });
  GEOQ = p.then(function(){ return new Promise(function(ok){ setTimeout(ok, 1100); }); }); return p; }
function geocodificaAdreca(adr, ref){ return geocodifica(adr).then(function(C){ if (C.length) return C;
  return cercaPhoton(adr, ref ? { lat: ref[0], lon: ref[1] } : null).then(function(R){ return R.slice(0, 3).map(function(x){ return [x.lat, x.lon]; }); }).catch(function(){ return []; }); }); }
function km(a, b){ var R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn2 = (b[1] - a[1]) * r;
  var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn2 / 2) * Math.sin(dn2 / 2); return 2 * R * Math.asin(Math.sqrt(h)); }
/* de tots els candidats, el més proper a la parada anterior (si n'hi ha un de raonablement a prop) */
function triaLloc(C, ref, max){ if (!C.length) return null; if (!ref) return C[0];
  // el més conegut (Nominatim els dona per ordre d'importància) que quedi a una distància raonable
  var m = C.filter(function(x){ return km(x, ref) <= (max || 5000); })[0];
  return m || (max ? null : C[0]); }
/* un aeroport o una estació no són una parada: «Aeroport de Hanoi» és Hanoi si Hanoi surt en algun altre lloc del viatge; si no, no compta */
var NO_CIUTAT = /aeroport|airport|aeropuerto|estaci[óo]n?|station/i;
function netejaCiutats(ev){ var C = {}; ev.forEach(function(e){ var c = String(e.c || '').trim(); if (c && !NO_CIUTAT.test(c) && !C[c.toLowerCase()]) C[c.toLowerCase()] = c; });
  return function(x){ var c = String(x || '').trim(); if (!NO_CIUTAT.test(c)) return c;
    return C[c.replace(new RegExp(NO_CIUTAT.source, 'ig'), '').replace(/internacional|international/ig, '').trim().replace(/^(de la |de l[’']|del |de |d[’']|of )/i, '').trim().toLowerCase()] || ''; }; }
/* cada parada de la ruta, amb els dies que s'hi està i les nits que s'hi dorm */
function paradesRuta(){
  var T = trams(), ev = [];
  T.forEach(function(l){   // sense hora, se suposa que és de dia (i que s'arriba després de sortir)
    var s = l.h0 ? hm(l.h0) : l.h1 && l.d1 === l.d0 ? hm(l.h1) - 1 : l.hs < 1440 ? l.hs : 600;
    ev.push(l.eo = { n: l.d0, h: s, c: l.o }); ev.push(l.ed = { n: l.d1, h: l.h1 ? hm(l.h1) + .5 : l.d1 === l.d0 ? s + 1 : l.hs < 1440 ? l.hs : 600, c: l.de }); });
  llista('allotjaments').forEach(function(a){ if (dn(a.entrada) != null) ev.push({ n: dn(a.entrada), h: 2000, c: a.ciutat, a: a }); });
  ev.sort(function(a, b){ return a.n - b.n || a.h - b.h; });
  var P = [], ini = null, fi = null, neta = netejaCiutats(ev);
  ev.forEach(function(e){ var c = neta(e.c); if (!c) return;
    var u = P[P.length - 1]; if (u && u.c.toLowerCase() === c.toLowerCase()) { if (e.n != null) u.n2 = e.n; } else P.push(u = { c: c, n1: e.n, n2: e.n, h1: e.h });
    e.p = u; });
  // la ciutat d'on se surt i on s'acaba tornant no són parades
  var casa = T.length ? neta(T[0].o).toLowerCase() : '';
  if (P.length && P[0].c.toLowerCase() === casa) ini = P.shift();
  if (P.length && P[P.length - 1].c.toLowerCase() === casa) fi = P.pop();
  // a quina parada correspon cada sortida, arribada i entrada a l'allotjament (−1 = abans de la primera, P.length = la tornada a casa)
  ev.forEach(function(e){ e.i = !e.p ? null : e.p === ini ? -1 : e.p === fi ? P.length : P.indexOf(e.p); });
  var R = P.map(function(p, i){
    var fi = P[i + 1] ? P[i + 1].n1 : Infinity;
    var H = llista('allotjaments').filter(function(a){ var e = dn(a.entrada); return String(a.ciutat || '').trim().toLowerCase() === p.c.toLowerCase() && e != null && dn(a.sortida) != null && e >= p.n1 && e < fi; });
    var e = H.length ? Math.min.apply(null, H.map(function(a){ return dn(a.entrada); })) : p.n1, s = H.length ? Math.max.apply(null, H.map(function(a){ return dn(a.sortida); })) : p.n2;
    var nits = H.reduce(function(a, h){ return a + Math.max(0, dn(h.sortida) - dn(h.entrada)); }, 0);
    var dies = rangCurt(e, s);
    return { c: p.c, i: i, e: e, s: s, nits: nits, dies: dies, estada: nits ? nits + (nits === 1 ? ' nit' : ' nits') : 'En trànsit', H: H, n1: p.n1, n2: p.n2, h1: p.h1 }; });
  R.T = T; R.ev = ev; R.ini = ini; R.fi = fi; return R;
}
function curtDia(n){ var d = dd(n); return d.getUTCDate() + ' ' + MO[d.getUTCMonth()]; }
function rangCurt(a, b){ if (a == null) return ''; if (b == null || a === b) return curtDia(a); return dd(a).getUTCMonth() === dd(b).getUTCMonth() ? dd(a).getUTCDate() + ' – ' + curtDia(b) : curtDia(a) + ' – ' + curtDia(b); }
/* un full de calendari petit, amb el mes i el dia */
function full(n){ return '<span class="dx-dt" aria-hidden="true"><i>' + MO[dd(n).getUTCMonth()] + '</i><b>' + dd(n).getUTCDate() + '</b></span>'; }
var MAPA = null, TINTA = '#1B2640';   // un sol color a tot el mapa: més net
function pintarMapa(){
  var P = paradesRuta(), h = '<div class="bar"><h2>Mapa de la ruta ' + (P.length ? infoBtn('Cada punt és una parada, amb el seu número d’ordre. Els blancs són llocs de pas, on no es fa nit.<br><br>Toca’n un per veure quins dies hi sou i on dormiu. Si n’hi ha de molt junts surten en un sol punt: toca’l per separar-los.') : '') + '</h2></div>';
  if (!P.length) return h + '<div class="empty">Quan hi hagi transports o allotjaments, aquí veuràs la ruta del viatge en un mapa.</div>';
  return h + '<div class="mapa-gran" id="mapa"><p class="hint" style="padding:16px">Carregant el mapa…</p></div>';
}
/* amb què es va d'una parada a la següent */
var MODES = { avio: { n: 'Avió', ic: '✈️' }, tren: { n: 'Tren', ic: '🚆' }, carretera: { n: 'Carretera', ic: '🚌' }, vaixell: { n: 'Vaixell', ic: '⛴️' }, cap: { n: 'Sense transport apuntat', ic: '' } };
function modeDe(tipus){ var t = String(tipus || '').toLowerCase(); return /vol|avi/.test(t) ? 'avio' : /tren/.test(t) ? 'tren' : /vaixell|ferri|ferry|barca|llanxa/.test(t) ? 'vaixell' : 'carretera'; }
function tramEntre(a, b){ var A = a.c.toLowerCase(), B = b.c.toLowerCase(), T = trams();
  return T.filter(function(x){ return String(x.o || '').trim().toLowerCase() === A && String(x.de || '').trim().toLowerCase() === B && (b.e == null || x.d1 <= b.e) && (a.e == null || x.d0 >= a.e); })[0]
    || T.filter(function(x){ return String(x.o || '').trim().toLowerCase() === A && String(x.de || '').trim().toLowerCase() === B; })[0]
    || T.filter(function(x){ return String(x.de || '').trim().toLowerCase() === B && x.d1 >= (a.e == null ? -1e9 : a.e) && x.d1 <= (b.s == null ? 1e9 : b.s); })[0] || null; }
function idParada(p){ return 'p-' + p.i; }   // la mateixa parada, a l'itinerari
/* corba suau entre dues parades (com les rutes dels vols) */
function corba(a, b){ var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], k = .18;
  var cx = mx - dy * k, cy = my + dx * k, out = []; for (var t = 0; t <= 1.0001; t += .05) { var u = 1 - t; out.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]); } return out; }
/* els números d'un punt: «3», «1 · 10» o, si van seguits, «2 – 5» */
function numsParada(S){ var N = S.map(function(p){ return p.i + 1; }), n = N.length;
  return n > 2 && N[n - 1] - N[0] === n - 1 ? N[0] + '–' + N[n - 1] : n > 3 ? N.slice(0, 2).join(' · ') + ' +' + (n - 2) : N.join(' · '); }
/* primer, els punts; la informació, en tocar-los (surt en una fitxa a baix del mapa) */
function dibuixarMapa(){
  var el = $('#mapa'); if (!el) return;
  var P = paradesRuta(), viu = function(){ return $('#mapa') === el; }, clau = function(p){ return p.c.toLowerCase(); };
  carregarMapLibre().then(function(ml){
    if (!viu()) return; el.innerHTML = '';
    if (MAPA) { try { MAPA.remove(); } catch (e) { } }
    var m = MAPA = new ml.Map({ container: el, style: 'https://tiles.openfreemap.org/styles/liberty', center: [105, 14], zoom: 3.2, attributionControl: false });
    m.addControl(new ml.AttributionControl({ compact: true }), 'bottom-left');
    m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
    var plega = function(){ var at = el.querySelector('.maplibregl-ctrl-attrib'); if (at) { at.classList.remove('maplibregl-compact-show'); at.removeAttribute('open'); } };
    m.once('load', plega); m.once('idle', plega);
    var punts = window.__MAPA_PUNTS = [], llocs = {}, grups = [], icones = [], hotels = [], sel = null, mogut = false, tFit = null, tEnd = null;
    var caixa = document.createElement('div'); caixa.className = 'mfit'; caixa.hidden = true; el.appendChild(caixa);
    // si algú ja està mirant el mapa, no se li mou sol
    ['dragstart', 'zoomstart'].forEach(function(t){ m.on(t, function(e){ if (e.originalEvent) mogut = true; }); });
    var enquadra = function(){ clearTimeout(tFit); if (mogut) return; tFit = setTimeout(function(){ if (!viu() || mogut) return; var Q = punts.filter(Boolean); if (!Q.length) return;
      var b = new ml.LngLatBounds(), p = petita() ? 46 : 70; Q.forEach(function(ll){ b.extend(ll); }); m.fitBounds(b, { padding: { top: p, bottom: Math.max(82, p + 14), left: p, right: p }, maxZoom: 9, duration: 500 }); }, 60); };

    /* ---- la fitxa ---- */
    var tanca = function(){ caixa.hidden = true; sel = null; endreca(); };
    var linia = function(b, s, id, act, n){ return '<div class="mf-f' + (act ? ' act' : '') + '">' + (n == null ? '' : full(n)) + '<span><b>' + b + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span>' + (id ? '<button class="chipbtn" data-anar="' + id + '">Itinerari →</button>' : '') + '</div>'; };
    var fitxa = function(num, tit, files, peu, nav, c){ var ft = c && fotoDe(c);   // el lloc surt amb la mateixa foto que a l'itinerari
      caixa.className = 'mfit' + (ft ? ' amb-foto' : ''); caixa.dataset.foto = c || ''; caixa.style.setProperty('--c', c && color(c) || TINTA);
      caixa.innerHTML = '<header class="mf-cap">' + (ft ? fotoHtml(ft) : '') + (num ? '<span class="mp-n">' + num + '</span>' : '') + '<b>' + esc(tit) + '</b>' + (nav ? '<button data-mf="-1" aria-label="Parada anterior">‹</button><button data-mf="1" aria-label="Parada següent">›</button>' : '') + '<button data-mf="x" aria-label="Tancar">✕</button></header>' + files + (peu ? '<div class="mf-peu">' + peu + '</div>' : '');
      caixa.hidden = false; posaFotos(); };
    var maps = function(adr){ return '<a class="chipbtn" target="_blank" rel="noopener" href="' + mapaUrl(adr) + '">Google Maps</a>'; };
    /* k = lloc · i = parada (en un lloc on es passa dues vegades, la que s'està mirant) · va = el mapa s'hi mou */
    var tria = function(k, i, va){ var L = llocs[k]; if (!L) return;
      sel = { k: k, i: i };
      fitxa(numsParada(L.G), L.c, L.G.map(function(p){ return linia(esc(p.dies || 'Sense data'), window.punts([p.estada].concat(p.H.map(function(h){ return h.nom; }))), idParada(p), L.G.length > 1 && p.i === i, p.e); }).join(''),
        (L.hotel ? maps(L.hotel.adreca) : '') + (CREADOR ? '<button class="chipbtn" data-mf="lloc">' + (L.fix ? 'Canviar on surt' : 'No és aquí?') + '</button>' : ''), P.length > 1, L.c);
      var q = m.project(L.ll), alt = caixa.offsetHeight + 24, sota = q.y > el.clientHeight - alt - 20, amagat = L.el.style.visibility === 'hidden';
      if (va || sota || amagat) { mogut = true; m.easeTo({ center: L.ll, zoom: va || amagat ? zoomSol(L) : m.getZoom(), offset: [0, -alt / 2], duration: 600 }); }
      endreca(); };
    /* el zoom que cal perquè un punt no quedi enganxat amb un altre */
    var zoomSol = function(L){ var q = m.project(L.ll), d = Infinity; Object.keys(llocs).forEach(function(k){ if (k === L.k) return; var o = m.project(llocs[k].ll); d = Math.min(d, Math.hypot(o.x - q.x, o.y - q.y)); });
      return d < 52 ? Math.min(14, m.getZoom() + Math.log(52 / Math.max(d, .2)) / Math.LN2) : m.getZoom(); };
    caixa.onclick = function(e){ var b = e.target.closest('[data-mf]'); if (!b) return; e.stopPropagation(); var a = b.dataset.mf;
      if (a === 'x') tanca();
      else if (a === 'lloc') { var L = llocs[sel.k]; formLloc(L.c, L.hotel); }
      else { for (var j = 1; j <= P.length; j++) { var i = (sel.i + +a * j + P.length * j) % P.length; if (llocs[clau(P[i])]) { tria(clau(P[i]), i, true); return; } } } };
    m.on('click', function(){ if (!caixa.hidden) tanca(); });
    el.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !caixa.hidden) tanca(); });

    /* ---- els punts ---- */
    var punt = function(cl, n, nom, titol, fer){ var b = document.createElement('button'); b.type = 'button'; b.className = 'mp ' + cl; b.title = titol; b.setAttribute('aria-label', titol);
      b.innerHTML = '<span class="mp-n">' + n + '</span>' + (nom ? '<span class="mp-t">' + esc(nom) + '</span>' : ''); b.onclick = function(e){ e.stopPropagation(); fer(); }; return b; };
    // un sol punt per lloc: si s'hi passa dues vegades, porta els dos números
    var posa = function(c, ll, fix, hotel){ var k = c.toLowerCase(), G = P.filter(function(p){ return clau(p) === k; }); if (llocs[k]) llocs[k].mk.remove();
      var e = punt(G.every(function(p){ return !p.nits; }) ? 'tr' : '', numsParada(G), G[0].c, G[0].c + ': ' + G.map(function(p){ return [p.dies, p.estada].filter(Boolean).join(', '); }).join(' i '), function(){ tria(k, G[0].i); });
      llocs[k] = { k: k, c: G[0].c, G: G, ll: ll, fix: fix, hotel: hotel, el: e, nits: G.reduce(function(a, p){ return a + p.nits; }, 0), mk: new ml.Marker({ element: e }).setLngLat(ll).addTo(m) }; };
    var toca = function(a, b){ return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; }, caixaDe = function(x, y, w, h){ return { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 }; };
    /* endreça el que es veu: els punts que es toquen van junts en un de sol, i cada nom es posa on no tapa res (si no hi cap, no surt) */
    var endreca = function(){ clearTimeout(tEnd); tEnd = setTimeout(function(){ if (!viu()) return;
      grups.forEach(function(g){ g.remove(); }); grups = [];
      var B = Object.keys(llocs).map(function(k){ var L = llocs[k], q = m.project(L.ll); L.el.classList.toggle('sel', !!sel && sel.k === k); return { L: L, el: L.el, x: q.x, y: q.y, w: L.el.offsetWidth, h: L.el.offsetHeight, pr: L.nits }; });
      var par = B.map(function(x, i){ return i; }), arrel = function(i){ return par[i] === i ? i : (par[i] = arrel(par[i])); };
      for (var i = 0; i < B.length; i++) for (var j = i + 1; j < B.length; j++) if (Math.abs(B[i].x - B[j].x) < (B[i].w + B[j].w) / 2 + 2 && Math.abs(B[i].y - B[j].y) < (B[i].h + B[j].h) / 2 + 2) par[arrel(i)] = arrel(j);
      var comp = {}, V = []; B.forEach(function(x, i){ (comp[arrel(i)] = comp[arrel(i)] || []).push(x); });
      Object.keys(comp).forEach(function(c){ var C = comp[c]; C.forEach(function(x){ x.el.style.visibility = C.length > 1 ? 'hidden' : ''; }); if (C.length < 2) { V.push(C[0]); return; }
        var S = [].concat.apply([], C.map(function(x){ return x.L.G; })).sort(function(a, b){ return a.i - b.i; }), noms = []; S.forEach(function(p){ if (noms.indexOf(p.c) < 0) noms.push(p.c); });
        var b = new ml.LngLatBounds(); C.forEach(function(x){ b.extend(x.L.ll); });
        var e = punt('grup', numsParada(S), noms.length > 2 ? noms[0] + ' i ' + (noms.length - 1) + ' més' : noms.join(' i '), noms.join(', ') + ': toca per separar-los', function(){ mogut = true; m.fitBounds(b, { padding: petita() ? 64 : 130, maxZoom: 14, duration: 700 }); });
        var g = new ml.Marker({ element: e }).setLngLat(b.getCenter()).addTo(m), q = m.project(b.getCenter()); grups.push(g); V.push({ el: e, x: q.x, y: q.y, w: e.offsetWidth, h: e.offsetHeight, pr: 1e3 }); });
      var W = el.clientWidth, H = el.clientHeight - (caixa.hidden ? 0 : caixa.offsetHeight + 12), ocup = V.map(function(v){ return caixaDe(v.x, v.y, v.w, v.h); });
      ocup.push({ x0: W - 50, x1: W, y0: 0, y1: 80 }, { x0: 0, x1: 42, y0: el.clientHeight - 38, y1: el.clientHeight });   // els botons de zoom i la «i» de baix
      V.sort(function(a, b){ return b.el.classList.contains('sel') - a.el.classList.contains('sel') || b.pr - a.pr; }).forEach(function(v){ var t = v.el.querySelector('.mp-t'); if (!t) return;
        var w = t.offsetWidth, h = t.offsetHeight, g = v.el.classList.contains('sel') ? 8 : 3, l = [['b', v.x, v.y + v.h / 2 + g + h / 2], ['d', v.x + v.w / 2 + g + w / 2, v.y], ['e', v.x - v.w / 2 - g - w / 2, v.y], ['a', v.x, v.y - v.h / 2 - g - h / 2]].filter(function(o){ o.r = caixaDe(o[1], o[2], w, h);
          return o.r.x0 > 3 && o.r.x1 < W - 3 && o.r.y0 > 3 && o.r.y1 < H - 3 && !ocup.some(function(x){ return toca(o.r, x); }); })[0];
        t.dataset.p = l ? l[0] : 'x'; if (l) ocup.push(l.r); });
      // el transport de cada tram i els altres hotels de la ciutat, només on hi caben
      icones.forEach(function(x){ var a = m.project(x.a), b = m.project(x.b), q = m.project(x.mk.getLngLat()), r = caixaDe(q.x, q.y, 28, 28), be = Math.hypot(a.x - b.x, a.y - b.y) > 90 && !ocup.some(function(o){ return toca(r, o); }); x.mk.getElement().style.visibility = be ? '' : 'hidden'; if (be) ocup.push(r); });
      var z = m.getZoom(); hotels.forEach(function(h){ var q = m.project(h.getLngLat()), r = caixaDe(q.x, q.y, 16, 16); h.getElement().style.visibility = z >= 8.5 && !ocup.some(function(o){ return toca(r, o); }) ? '' : 'hidden'; });
    }, 40); };
    m.on('moveend', endreca);
    /* el mapa de fons també porta noms de ciutats: el de les nostres parades no s'hi repeteix (sortia mig tapat darrere el punt) */
    var FONS = { label_city: 12e3, label_city_capital: 25e3, label_town: 3e3, label_country_1: 4e4, label_country_2: 4e4, label_country_3: 4e4 }, filtre0 = {}, tFons = null;
    var noRepetir = function(){ clearTimeout(tFons); tFons = setTimeout(function(){ var Q = punts.filter(Boolean); if (!viu() || !Q.length) return;
      Object.keys(FONS).forEach(function(id){ if (!m.getLayer(id)) return; if (!(id in filtre0)) filtre0[id] = m.getFilter(id) || null;
        var lluny = ['>', ['distance', { type: 'MultiPoint', coordinates: Q }], FONS[id]]; try { m.setFilter(id, filtre0[id] ? ['all', filtre0[id], lluny] : lluny); } catch (e) { } }); }, 250); };
    /* les línies entre parades, segons el transport */
    var refer = function(){
      var ok = P.map(function(p, i){ return punts[i] ? { p: p, ll: punts[i] } : null; }).filter(Boolean), feats = []; icones.forEach(function(x){ x.mk.remove(); }); icones = [];
      ok.slice(1).forEach(function(B, n){ var A = ok[n], l = tramEntre(A.p, B.p); if (!l) return;   // sense transport apuntat: no es dibuixa cap línia
        var md = modeDe(l.t.tipus), lin = md === 'avio' ? corba(A.ll, B.ll) : [A.ll, B.ll];
        feats.push({ type: 'Feature', properties: { c: TINTA, m: md }, geometry: { type: 'LineString', coordinates: lin } });
        if (km([A.ll[1], A.ll[0]], [B.ll[1], B.ll[0]]) < 10) return;
        var e = document.createElement('button'), tit = l.o + ' → ' + l.de; e.type = 'button'; e.className = 'mk-m'; e.textContent = tIcon(l.t.tipus); e.title = (l.t.tipus || MODES[md].n) + ': ' + tit; e.setAttribute('aria-label', e.title);
        e.onclick = function(ev){ ev.stopPropagation(); sel = null; fitxa('', tit, linia(esc([l.h0, l.h1].filter(Boolean).join(' – ') + (l.h1 && l.d1 > l.d0 ? ' (+' + (l.d1 - l.d0) + ')' : '') || l.t.tipus), window.punts([l.torn ? 'Tornada' : l.t.tipus, [l.t.companyia, l.num].filter(Boolean).join(' ')]), cardId('T', l.t.id, l.torn), false, l.d0), '', false); endreca(); };
        icones.push({ mk: new ml.Marker({ element: e }).setLngLat(md === 'avio' ? lin[10] : [(A.ll[0] + B.ll[0]) / 2, (A.ll[1] + B.ll[1]) / 2]).addTo(m), a: A.ll, b: B.ll }); });
      var src = m.getSource('ruta'); if (src) src.setData({ type: 'FeatureCollection', features: feats });
      endreca(); enquadra(); noRepetir(); };
    m.on('load', function(){
      // noms en català o en anglès (no en l'alfabet de cada país)
      (m.getStyle().layers || []).forEach(function(ly){ if (ly.type === 'symbol' && ly.layout && ly.layout['text-field']) {
        try { m.setLayoutProperty(ly.id, 'text-field', ['coalesce', ['get', 'name:ca'], ['get', 'name_en'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]); } catch (e) { } } });
      // el fons, més suau perquè destaquin els punts: de lluny només països i capitals; ciutats, regions i mars, quan t'hi acostes
      ['label_city', 'label_state', 'water_name_point_label', 'water_name_line_label'].forEach(function(id){ var ly = m.getLayer(id); if (ly) m.setLayerZoomRange(id, 6, ly.maxzoom || 24); });
      (m.getStyle().layers || []).forEach(function(ly){ if (ly.type === 'symbol' && /^(label_|water_name)/.test(ly.id)) m.setPaintProperty(ly.id, 'text-opacity', ['interpolate', ['linear'], ['zoom'], 5, .6, 9, .9]); });
      m.addSource('ruta', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      // cada mitjà de transport es dibuixa diferent: avió en arc i ratllat, tren com una via, carretera continu, vaixell a punts
      var cap = { 'line-cap': 'round', 'line-join': 'round' }, f = function(md){ return ['==', ['get', 'm'], md]; };
      m.addLayer({ id: 'ruta-vora', type: 'line', source: 'ruta', layout: cap, paint: { 'line-color': '#fff', 'line-width': 7, 'line-opacity': .85 } });
      m.addLayer({ id: 'ruta-avio', type: 'line', source: 'ruta', filter: f('avio'), layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 2.6, 'line-dasharray': [3, 2] } });
      m.addLayer({ id: 'ruta-carretera', type: 'line', source: 'ruta', filter: f('carretera'), layout: cap, paint: { 'line-color': ['get', 'c'], 'line-width': 3.6 } });
      m.addLayer({ id: 'ruta-tren', type: 'line', source: 'ruta', filter: f('tren'), layout: cap, paint: { 'line-color': ['get', 'c'], 'line-width': 6 } });
      m.addLayer({ id: 'ruta-tren-t', type: 'line', source: 'ruta', filter: f('tren'), layout: { 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 2.4, 'line-dasharray': [1.2, 1.4] } });
      m.addLayer({ id: 'ruta-vaixell', type: 'line', source: 'ruta', filter: f('vaixell'), layout: cap, paint: { 'line-color': ['get', 'c'], 'line-width': 5, 'line-dasharray': [0, 1.8] } });
      // les parades, en ordre: cada nom es busca a prop de l'anterior
      var vist = {};
      P.reduce(function(cad, p, i){ return cad.then(function(){
        if (!viu()) return; var k = p.c.toLowerCase();
        if (vist[k]) { punts[i] = vist[k]; refer(); return; }
        // si l'allotjament d'aquella parada té una ubicació concreta, el punt va directament a l'hotel.
        // Ordre: 1) l'adreça de l'hotel triada al cercador  2) l'adreça de l'hotel trobada (a prop d'on toca)  3) on l'ha posat algú a mà  4) el nom del lloc
        var manual = llocDe(p.c), H = p.H.filter(function(h){ return h.adreca; });
        var desada = H.map(function(h){ var l = llocDe('@' + h.adreca); return l && { l: l, h: h }; }).filter(Boolean)[0];
        if (desada) { punts[i] = vist[k] = [desada.l.lon, desada.l.lat]; posa(p.c, punts[i], true, desada.h); refer(); return; }
        var ref = null; for (var j = i - 1; j >= 0 && !ref; j--) ref = punts[j]; ref = ref ? [ref[1], ref[0]] : null;
        var aprop = manual ? [manual.lat, manual.lon] : ref;
        return (H.length ? geocodificaAdreca(H[0].adreca, aprop) : Promise.resolve([])).then(function(C1){
          var ll = triaLloc(C1, aprop, manual ? 80 : 5000); if (ll) return { ll: ll, h: H[0] };
          if (manual) return { ll: [manual.lat, manual.lon], fix: true };
          return geocodifica(p.c).then(function(C){ var x = triaLloc(C, ref); return x && { ll: x }; }); })
          .then(function(r){ if (!r || !viu()) return; var ll = r.ll;
            punts[i] = vist[k] = [ll[1], ll[0]]; posa(p.c, punts[i], !!r.fix, r.h); refer(); }); }); }, Promise.resolve())
      .then(function(){ // els hotels, al seu lloc exacte (si l'adreça es troba prop de la ciutat)
        if (!viu()) return;
        if (MAPA_OBRE != null) { if (P[MAPA_OBRE]) tria(clau(P[MAPA_OBRE]), MAPA_OBRE, true); MAPA_OBRE = null; }
        P.forEach(function(p, i){ if (!punts[i]) return; p.H.forEach(function(a){
          var fx = a.adreca && llocDe('@' + a.adreca);
          (fx ? Promise.resolve([[fx.lat, fx.lon]]) : a.adreca ? geocodificaAdreca(a.adreca, [punts[i][1], punts[i][0]]) : geocodifica(a.nom + ', ' + a.ciutat)).then(function(C){ var ll = triaLloc(C, [punts[i][1], punts[i][0]], fx ? 400 : 80); if (!ll || !viu() || km(ll, [punts[i][1], punts[i][0]]) < .3) return;
            var d = punt('mp-h', '', '', (a.nom || 'Allotjament') + ', ' + a.ciutat, function(){ sel = null; fitxa('', a.nom || 'Allotjament', linia(rangCurt(dn(a.entrada), dn(a.sortida)) || 'Sense data', esc([plural(Math.max(0, dn(a.sortida) - dn(a.entrada)), 'nit', 'nits'), a.ciutat].filter(Boolean).join(' · ')), cardId('A', a.id)), a.adreca ? maps(a.adreca) : '', false); endreca(); });
            var hm2 = new ml.Marker({ element: d }).setLngLat([ll[1], ll[0]]).addTo(m); hotels.push(hm2); endreca(); }); }); }); });
    });
  }).catch(function(e){ if (!viu()) return;
    el.innerHTML = '<p class="hint" style="padding:16px">' + esc(e.message) + '</p>'; });
}

/* =================== UBICACIONS: cercador de llocs =================== */
/* quan s'escriu una ciutat, un poble o una adreça es proposen llocs reals (com el cercador d'un mapa).
   La ubicació triada es desa al viatge (llocs: nom → coordenades) i el mapa la fa servir tal qual. */
function llocDe(nom){ var L = (D && D.llocs) || {}; return L[String(nom || '').trim().toLowerCase()] || null; }
SERV.webLlocs = function(llista2){
  return VIATGE.canviar(function(S){ potEditarS(S); var L = S.llocs = S.llocs || {};
    (llista2 || []).slice(0, 20).forEach(function(x){ var k = String(x.clau || '').trim().toLowerCase().slice(0, 200), la = +x.lat, lo = +x.lon;
      if (!k || !(la >= -90 && la <= 90) || !(lo >= -180 && lo <= 180)) return;
      L[k] = { lat: Math.round(la * 1e5) / 1e5, lon: Math.round(lo * 1e5) / 1e5, nom: String(x.nom || '').slice(0, 160) }; });
    if (Object.keys(L).length > 600) throw new Error('Massa ubicacions desades.');
  }).then(function(){ return SV.copia(VIATGE.estat); });
};
var TIPUS_LLOC = { city: 'ciutat', town: 'poble', village: 'poble', hamlet: 'poble', island: 'illa', islet: 'illa', state: 'regió', province: 'província', region: 'regió', county: 'comarca',
  suburb: 'barri', neighbourhood: 'barri', quarter: 'barri', hotel: 'hotel', hostel: 'alberg', guest_house: 'pensió', motel: 'motel', apartment: 'apartament', resort: 'resort',
  aerodrome: 'aeroport', airport: 'aeroport', station: 'estació', bus_station: 'estació de bus', ferry_terminal: 'port', bay: 'badia', beach: 'platja', peak: 'muntanya', volcano: 'volcà',
  national_park: 'parc nacional', country: 'país', attraction: 'lloc d’interès', museum: 'museu', house: 'adreça', residential: 'carrer', primary: 'carrer', secondary: 'carrer', tertiary: 'carrer' };
function centreViatge(){ var L = (D && D.llocs) || {}, pts = Object.keys(L).filter(function(k){ return k[0] !== '@'; }).map(function(k){ return L[k]; });
  if (!pts.length && window.__MAPA_PUNTS) pts = window.__MAPA_PUNTS.filter(Boolean).map(function(p){ return { lat: p[1], lon: p[0] }; });
  if (!pts.length) return null;
  return { lat: pts.reduce(function(a, p){ return a + p.lat; }, 0) / pts.length, lon: pts.reduce(function(a, p){ return a + p.lon; }, 0) / pts.length }; }
var CERCA_CACHE = {};
function cercaPhoton(q, prop){ q = String(q || '').trim(); if (q.length < 2) return Promise.resolve([]);
  var c = prop || centreViatge(), url = 'https://photon.komoot.io/api/?limit=8&lang=en&q=' + encodeURIComponent(q) + (c ? '&lat=' + c.lat.toFixed(3) + '&lon=' + c.lon.toFixed(3) + '&zoom=5&location_bias_scale=0.3' : '');
  if (CERCA_CACHE[url]) return Promise.resolve(CERCA_CACHE[url]);
  return fetch(url).then(function(r){ return r.json(); }).then(function(j){
    var vist = {}, out = (j.features || []).filter(function(f){ var p = f.properties || {}; return p.osm_key !== 'highway' || p.type === 'house'; }).map(function(f){ var p = f.properties || {}, t = TIPUS_LLOC[p.osm_value] || '';
      var adr = [p.street ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '', p.city && p.city !== p.name ? p.city : '', p.state && p.state !== p.name && p.state !== p.city ? p.state : '', p.country && p.country !== p.name ? p.country : ''].filter(Boolean);
      return { nom: p.name || adr[0] || q, sub: [t].concat(adr).filter(Boolean).join(', '), adreca: [p.name].concat(adr).filter(Boolean).join(', '), ciutat: p.city || p.county || '',
        etiqueta: [p.name].concat(adr.slice(-2)).filter(Boolean).join(', '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }; })
      .filter(function(x){ var k = x.adreca + '|' + Math.round(x.lat * 100) + Math.round(x.lon * 100); if (vist[k]) return false; vist[k] = 1; return true; });
    CERCA_CACHE[url] = out; return out; }); }
/* llista de propostes sota un camp. mode 'ciutat' (el camp queda amb el nom) o 'adreca' (queda l'adreça sencera) */
function cercadorLloc(inp, mode, onTria){
  if (!inp || inp.dataset.cerca) return; inp.dataset.cerca = 1; inp.removeAttribute('list'); inp.setAttribute('autocomplete', 'off');
  var caixa = document.createElement('div'); caixa.className = 'sug'; caixa.hidden = true; caixa.setAttribute('role', 'listbox');
  var marca = document.createElement('small'); marca.className = 'loc-ok'; marca.hidden = true;
  inp.insertAdjacentElement('afterend', caixa); caixa.insertAdjacentElement('afterend', marca);
  var t = null, sel = -1, items = [], ultim = '';
  var posaMarca = function(){ var ll = inp._ll; marca.hidden = !ll; if (ll) marca.textContent = '📍 ' + (ll.nom || 'Ubicació triada'); };
  if (mode === 'ciutat' && inp.value && llocDe(inp.value)) { inp._ll = llocDe(inp.value); posaMarca(); }
  var pinta = function(){
    caixa.hidden = !items.length;
    caixa.innerHTML = items.map(function(x, i){ return '<button type="button" role="option" class="sug-i' + (i === sel ? ' act' : '') + '" data-i="' + i + '"><b>' + esc(x.nom) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join(''); };
  var tria = function(x){
    inp.value = mode === 'adreca' ? x.adreca : x.nom; inp._ll = x.lat != null ? { lat: x.lat, lon: x.lon, nom: x.etiqueta || x.sub } : llocDe(x.nom);
    items = []; pinta(); posaMarca(); ultim = inp.value; if (onTria) onTria(x); };
  inp.addEventListener('input', function(){
    if (inp.value === ultim) return; ultim = inp.value; inp._ll = null; posaMarca(); clearTimeout(t); sel = -1;
    var q = inp.value.trim(); if (q.length < 2) { items = []; pinta(); return; }
    var ja = mode === 'ciutat' ? ciutatsUsades().filter(function(c){ return c.toLowerCase().indexOf(q.toLowerCase()) === 0 && c.toLowerCase() !== q.toLowerCase(); }).slice(0, 3)
      .map(function(c){ var l = llocDe(c); return { nom: c, sub: 'Ja és al viatge' + (l && l.nom ? ' · ' + l.nom : ''), lat: l ? l.lat : null, lon: l ? l.lon : null, etiqueta: l && l.nom }; }) : [];
    items = ja; pinta();
    t = setTimeout(function(){ cercaPhoton(q).then(function(R){ if (inp.value.trim() !== q) return; items = ja.concat(R).slice(0, 8); pinta(); }).catch(function(){}); }, 280); });
  inp.addEventListener('keydown', function(e){ if (caixa.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; pinta(); }
    else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); tria(items[sel]); } else if (e.key === 'Escape') { e.stopPropagation(); items = []; pinta(); } });
  caixa.addEventListener('mousedown', function(e){ e.preventDefault(); });
  caixa.addEventListener('click', function(e){ var b = e.target.closest('[data-i]'); if (b) tria(items[+b.dataset.i]); });
  inp.addEventListener('blur', function(){ setTimeout(function(){ items = []; pinta(); }, 150); });
}
/* al formulari de transports i allotjaments: ciutats i adreça amb cercador; en desar, també es desen les ubicacions */
var formulariAnt2 = formulari;
formulari = function(k, o){
  var r = formulariAnt2(k, o); if (String(k).indexOf('dia:') === 0) return r;
  ['f_origen', 'f_desti', 't_origen', 't_desti', 'f_ciutat'].forEach(function(id){ cercadorLloc($('#' + id), 'ciutat'); });
  cercadorLloc($('#f_adreca'), 'adreca', function(x){ var c = $('#f_ciutat'); if (c && !c.value.trim() && x.ciutat) { c.value = x.ciutat; c.dispatchEvent(new Event('input')); } });
  var sv = $('#save'); if (sv) { var desarOrig = sv.onclick;
    sv.onclick = function(){ var b = this, L = [];
      ['f_origen', 'f_desti', 't_origen', 't_desti', 'f_ciutat', 'f_adreca'].forEach(function(id){ var e = $('#' + id); if (!e || !e._ll || !e.value.trim()) return;
        var cl = (id === 'f_adreca' ? '@' : '') + e.value.trim().toLowerCase(), v = llocDe(cl);
        if (!v || v.lat !== e._ll.lat || v.lon !== e._ll.lon) L.push({ clau: cl, lat: e._ll.lat, lon: e._ll.lon, nom: e._ll.nom }); });
      if (!L.length || !potEditar()) return desarOrig.call(b);
      b.disabled = true; SENSE_PREVIS++; call('webLlocs', L).then(function(d){ D = d; VER = JSON.stringify(d); }).catch(function(){}).then(function(){ SENSE_PREVIS--; b.disabled = false; desarOrig.call(b); }); }; }
  return r;
};
/* al mapa: tocar un lloc per dir on és de veritat */
function formLloc(nom, hotel){
  var clau = hotel ? '@' + hotel.adreca : nom, ara = llocDe(clau), P = paradesRuta(), i = P.map(function(p){ return p.c.toLowerCase(); }).indexOf(nom.toLowerCase()), pts = window.__MAPA_PUNTS || [];
  var veí = null; for (var j = i - 1; j >= 0 && !veí; j--) veí = pts[j]; for (j = i + 1; j < pts.length && !veí; j++) veí = pts[j];
  obrirFull('On és ' + (hotel ? hotel.nom || 'l’allotjament' : nom) + '?', '<section><p class="hint" style="margin-top:0">' + (hotel ? 'A ' + esc(nom) + ' el mapa marca directament l’allotjament. ' : '') + (ara ? 'Ara surt a <b>' + esc(ara.nom || nom) + '</b>.' : 'Ara el mapa l’ha col·locat automàticament.') + ' Busca el lloc correcte i toca’l.</p>' +
    '<label class="f full"><span>' + (hotel ? 'Adreça o nom de l’allotjament' : 'Ciutat, poble, illa o adreça') + '</span><input id="l_q" value="' + esc(hotel ? hotel.adreca : nom) + '" autocomplete="off"></label><div class="sug sug-fix" id="l_res"><p class="hint">Buscant…</p></div></section>',
    '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button>');
  var t = null, R = [], prop = veí ? { lat: veí[1], lon: veí[0] } : null;
  var busca = function(){ var q = $('#l_q').value.trim(); if (q.length < 2) { $('#l_res').innerHTML = ''; return; }
    cercaPhoton(q, prop).then(function(x){ if (!$('#l_q') || $('#l_q').value.trim() !== q) return; R = x;
      $('#l_res').innerHTML = R.length ? R.map(function(x, i){ return '<button type="button" class="sug-i" data-li="' + i + '"><b>' + esc(x.nom) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join('') : '<p class="hint">No s’ha trobat res. Prova amb un altre nom o afegeix-hi el país.</p>'; })
      .catch(function(){ if ($('#l_res')) $('#l_res').innerHTML = '<p class="hint">No s’ha pogut buscar. Comprova la connexió.</p>'; }); };
  $('#l_q').oninput = function(){ clearTimeout(t); t = setTimeout(busca, 280); };
  $('#l_res').onclick = function(e){ var b = e.target.closest('[data-li]'); if (!b) return; var x = R[+b.dataset.li];
    desarAmb(call('webLlocs', [{ clau: clau, lat: x.lat, lon: x.lon, nom: x.etiqueta || x.sub }]), nom + ': ubicació desada').catch(function(){}); };
  busca(); setTimeout(function(){ var q = $('#l_q'); if (q) { q.focus(); q.select(); } }, 30);
}

/* =================== BOTONS D'INFORMACIÓ =================== */
/* els textos explicatius no ocupen espai: queden dins d'un botó «i» petit al costat del títol, i només es veuen si es toca */
var INFOS = [];
function infoBtn(html){ INFOS.push(html); return '<button type="button" class="ibtn" data-info="' + (INFOS.length - 1) + '" aria-label="Més informació" aria-expanded="false">i</button>'; }
function infoitza(arrel){
  if (!arrel) return;
  $$('p.hint', arrel).forEach(function(p){
    if (p.id || p.dataset.noinfo || p.closest('#informe') || p.textContent.trim().length < 40) return;
    var prev = p.previousElementSibling, h = null;
    if (prev && /^H[23]$/.test(prev.tagName)) h = prev;
    else if (prev && prev.classList.contains('bar')) h = prev.querySelector('h2');
    else if (p.classList.contains('expl')) { var box = p.closest('.panel, section, .sheet'); h = box && box.querySelector('h2, h3'); }
    else if (p.closest('.sheet section')) h = p.closest('section').querySelector('h3');
    if (!h) return;
    var ja = h.querySelector('.ibtn');
    if (ja) INFOS[+ja.dataset.info] += '<br><br>' + p.innerHTML; else h.insertAdjacentHTML('beforeend', ' ' + infoBtn(p.innerHTML));
    p.remove(); });
}
/* ajudes per als títols de tota la web (s'afegeixen soles al costat de cada títol) */
var AJUDES = {
  'Calendari': 'Cada setmana és una fila. Les barres són els allotjaments i els transports, i el color de cada dia és la ciutat on sou. Toca qualsevol cosa per anar-la a veure a l’itinerari. Amb − i + canvies la mida; a «Personalitzat» tries què es veu.',
  'Itinerari': 'La ruta sencera, parada per parada i amb els mateixos números que el mapa: on dormiu, què hi feu i com aneu d’un lloc a l’altre.<br><br>A dalt teniu tot el viatge d’una ullada: el cercle verd vol dir que ja hi teniu on dormir i, a ratlles, el que encara falta. Toca una parada per anar-hi.<br><br>Toca qualsevol cosa per veure’n el localitzador, els bitllets i les notes. El que surt amb ratlles és el que encara falta per reservar.<br><br>Els diners són a «Despeses»: si en una reserva hi ha gent que encara ha de pagar, surt un avís taronja que t’hi porta.<br><br>Les fotos són de Wikimedia Commons.',
  'Despeses': 'Tot el que costa el viatge. Toca una despesa per veure qui ha pagat, marcar un pagament o editar-la.<br><br>Sempre hi ha algú que avança els diners. La resta li torna la seva part de dues maneres:<br><b>Ara</b>: cadascú li paga i hi penja el comprovant. És el normal en hotels i vols.<br><b>Al final del viatge</b>: queda apuntat i es passen comptes al final. És el normal en menjars, taxis i compres.<br><br>Cada cercle és una persona: <b>taronja</b> si ha de pagar ara, <b>blau</b> si ho farà al final i <b>verd</b> si ja ha pagat o és qui ha avançat els diners.<br><br>A <b>Qui deu a qui</b> hi ha tot el que falta per pagar.<br><br>Un vol, un tren o un bus entre ciutats s’afegeix com a reserva, i així surt al calendari i al mapa. Un taxi o un tuk-tuk per la ciutat, com a «Taxis i desplaçaments».',
  'Per pagar ara': 'Les parts que cadascú encara ha de tornar a qui va avançar els diners. Toca la persona quan hagi fet el bizum o la transferència, i penja-hi el comprovant. Si una persona en deu més d’una a la mateixa, es paguen totes juntes.',
  'Al final del viatge': 'Les despeses apuntades per passar comptes al final (menjars, taxis, compres…). En lloc de tornar-les una per una, la web calcula els mínims pagaments perquè tothom quedi en paus. Canvia sol cada cop que s’apunta una despesa. Toca la persona quan ho hagi pagat.',
  'Resum econòmic': 'Quant costa el viatge per persona i en què se’n van els diners. «p.p.» vol dir per persona. Amb «Descarregar Excel» tens un full de càlcul amb tot el detall per mirar-lo o enviar-lo.',
  'En què se’n va': 'Quina part dels diners va a cada cosa. Passa per sobre d’un tipus (o toca’l) per veure’n el percentatge al formatge.',
  'Despesa per dia i persona': 'El que costa cada dia, de mitjana, a cada persona. L’allotjament es reparteix entre les nits i els transports compten el dia que surten (amb «Sense transports» els amagues, perquè els vols fan pujar molt la barra). Toca un dia per veure’n el detall.',
  'Comptes de cada persona': '<b>Li costa</b>: la seva part de totes les despeses. <b>Ha pagat</b>: els diners que ha posat (també les reserves que paga ell), descomptant els que ja li han tornat. <b>Saldo</b>: el que encara ha de pagar o el que li han de tornar. Toca una persona per veure a qui.',
  'Cost per nit i persona a cada lloc': 'El preu de l’allotjament dividit entre les nits i les persones que hi dormen. Va bé per veure quins llocs han sortit més cars.',
  'Import de les activitats': 'El preu per persona de cada activitat reservada.',
  'Idees': 'Una IA gratuïta proposa com omplir el que encara falta. Només hi enviem la ruta (llocs i dates), quants sou i el preu mitjà de les nits: cap nom, cap reserva i cap adreça.<br><br>Els preus són orientatius. A «Preus» tens els d’avui, amb les dates ja posades (Google Flights, Booking o Rome2Rio).<br><br>Si en poses una a l’itinerari queda com a «per reservar» i no compta als diners fins que hi apunteu la reserva de debò.',
  'Notes i documents': 'Informació útil per a tothom: l’assegurança, telèfons, adreces, enllaços… Hi pots adjuntar PDF o fotos. Tot es desa xifrat amb la contrasenya del viatge.',
  'Quan paga la resta': '<b>Ara</b>: cadascú torna la seva part a qui ho ha pagat i hi penja el comprovant. Va bé per a hotels i vols.<br><b>Al final del viatge</b>: ningú paga res encara; es descompta quan passeu comptes. Va bé per a menjars, taxis i compres.<br><br>Ho pots canviar sempre que vulguis: els pagaments ja fets no es perden.',
  'Arxius': 'Bitllets, confirmacions, factures… en PDF o foto. Es desen xifrats i tothom del viatge els pot obrir.',
  'Tornada': 'Si el bitllet inclou la tornada, posa-la aquí i sortirà també al calendari, a l’itinerari i al mapa.',
  'Entre qui es reparteix': 'Toca els noms per treure o posar gent. Amb «A parts iguals» l’import es divideix igual entre els marcats; amb «Imports concrets» poses quant li toca a cadascú (per exemple, si cadascú ha menjat una cosa diferent).',
  'A qui': 'Apunta els diners que una persona torna a una altra. Els comptes es tornen a calcular sols.'
};
function ajudesTitols(arrel){
  $$('h2, h3', arrel).forEach(function(h){ if (h.querySelector('.ibtn') || h.closest('#informe')) return;
    var n = Array.prototype.filter.call(h.childNodes, function(x){ return x.textContent.trim(); })[0]; if (!n) return;
    var t = n.textContent.replace(/[^\wÀ-ÿ’' ·-]/g, '').replace(/\s+/g, ' ').trim();
    var k = AJUDES[t] ? t : null; if (!k) return;
    if (k) h.insertAdjacentHTML('beforeend', ' ' + infoBtn(AJUDES[k])); });
}
var IPOP = null;
function tancaInfo(){ if (IPOP) { IPOP.remove(); IPOP = null; } $$('.ibtn[aria-expanded="true"]').forEach(function(b){ b.setAttribute('aria-expanded', 'false'); }); }
document.addEventListener('click', function(e){
  var b = e.target.closest('.ibtn');
  if (!b) { if (IPOP && !e.target.closest('.ipop')) tancaInfo(); return; }
  e.preventDefault(); e.stopPropagation();
  var obert = b.getAttribute('aria-expanded') === 'true'; tancaInfo(); if (obert) return;
  var r = b.getBoundingClientRect(), d = document.createElement('div'); d.className = 'ipop'; d.setAttribute('role', 'tooltip'); d.innerHTML = INFOS[+b.dataset.info] || '';
  document.body.appendChild(d); var w = Math.min(320, window.innerWidth - 24); d.style.maxWidth = w + 'px';
  var x = Math.max(12, Math.min(r.left + r.width / 2 - d.offsetWidth / 2, window.innerWidth - d.offsetWidth - 12));
  d.style.left = (x + window.scrollX) + 'px'; d.style.top = (r.bottom + window.scrollY + 8) + 'px';
  d.style.setProperty('--fx', (r.left + r.width / 2 - x) + 'px');
  if (b.closest('.sheet')) d.style.zIndex = 70;
  b.setAttribute('aria-expanded', 'true'); IPOP = d; }, true);
document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && IPOP) tancaInfo(); });
window.addEventListener('scroll', function(){ if (IPOP) tancaInfo(); }, true);
['#main', '#modal'].forEach(function(sel){ var el = $(sel); if (!el) return;
  new MutationObserver(function(){ tancaInfo(); infoitza(el); ajudesTitols(el); datesBuides(el); }).observe(el, { childList: true }); });

/* el desplegable de «Personalitzat» del calendari es tanca en tocar fora */
document.addEventListener('click', function(e){
  if (typeof VOBERT === 'undefined' || !VOBERT || e.target.closest('.vdrop,[data-cmode]')) return;
  VOBERT = false; var v = $('.vdrop'); if (v) v.remove(); var pb = $('[data-cmode="pers"]'); if (pb) pb.setAttribute('aria-expanded', 'false'); });

/* =================== DESCARREGAR EN EXCEL =================== */
/* un llibre només per mirar: valors (cap fórmula), fulls protegits, colors, filtres i capçaleres fixes */
function carregarExcelJS(){ if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  return new Promise(function(ok, ko){ var sc = document.createElement('script'); sc.src = 'js/vendor/exceljs.min.js'; sc.onload = function(){ ok(window.ExcelJS); }; sc.onerror = function(){ ko(new Error('No s’ha pogut preparar l’Excel.')); }; document.head.appendChild(sc); }); }
function textPla(html){ var t = document.createElement('div'); t.innerHTML = html || ''; $$('.ti', t).forEach(function(x){ x.remove(); }); return t.textContent.replace(/\s+/g, ' ').trim(); }
function dataXL(n){ return n == null ? null : dd(n); }
function textReserva(o){ var R = (o.reserves || []).filter(function(r){ return r.pagador && num(r.preu) > 0; }), P = resPendent(o);
  return !R.length ? '' : !P ? (R.every(function(r){ return r.pagada; }) ? 'Pagada' : '') : P.d == null ? 'Per pagar' : (P.tard ? 'Per pagar · el termini era el ' : 'Per pagar · fins al ') + fdM(P.d); }
function argb(hex){ return 'FF' + String(hex || '#000000').replace('#', '').toUpperCase(); }
function descarregarExcel(boto){
  var txt = boto ? boto.innerHTML : ''; if (boto) { boto.disabled = true; var lt = boto.querySelector('.lt'); if (lt) lt.textContent = 'Preparant '; }
  carregarExcelJS().then(function(XL){ return ferExcel(XL); }).then(function(r){
    var url = URL.createObjectURL(new Blob([r.buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    var a = document.createElement('a'); a.href = url; a.download = r.nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
    toast('Excel descarregat'); })
    .catch(function(e){ toast('No s’ha pogut fer l’Excel: ' + e.message); })
    .then(function(){ if (boto) { boto.disabled = false; boto.innerHTML = txt; } });
}
function ferExcel(XL){
  var c = D.config || {}, M = membres(), nM = M.length || 1, X = deutes(), CP = comptesPersona(X), T = trams(), total = totalViatge(), sym = opc('moneda') || '€';
  var FMT = '#,##0.00 "' + sym + '";-#,##0.00 "' + sym + '";"—"', FMTD = 'dd/mm/yyyy', INK = 'FF1B2640', LINE = 'FFDCE3DF', ZEBRA = 'FFF6F8F7';
  var wb = new XL.Workbook(); wb.creator = 'Organitzador de viatges'; wb.created = new Date(); wb.title = c.nom || 'Viatge';
  var fulls = [];
  var full = function(nom, color){ var ws = wb.addWorksheet(nom, { properties: { tabColor: { argb: argb(color) } }, views: [{ showGridLines: false }] }); fulls.push(ws); return ws; };
  var titol = function(ws, t, sub){ ws.getCell('A1').value = t; ws.getCell('A1').font = { bold: true, size: 16, color: { argb: INK } };
    if (sub) { ws.getCell('A2').value = sub; ws.getCell('A2').font = { size: 10, color: { argb: 'FF6B7684' } }; } };
  // taula amb capçalera, files ratllades, format de cada columna i filtre
  var taula = function(ws, fila, cols, files, opt){ opt = opt || {};
    var hr = ws.getRow(fila); cols.forEach(function(col, i){ var ce = hr.getCell(i + 1); ce.value = col.t;
      ce.font = { bold: true, color: { argb: 'FFFFFFFF' } }; ce.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(opt.color || '#1B2640') } };
      ce.alignment = { vertical: 'middle', horizontal: col.n ? 'right' : 'left', wrapText: true }; });
    hr.height = 22;
    files.forEach(function(f, ri){ var row = ws.getRow(fila + 1 + ri);
      cols.forEach(function(col, i){ var ce = row.getCell(i + 1), v = f[i];
        if (v && typeof v === 'object' && !(v instanceof Date)) { ce.value = v.v === undefined ? null : v.v; if (v.fill) ce.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(v.fill) } }; if (v.color) ce.font = { color: { argb: argb(v.color) }, bold: !!v.bold }; else if (v.bold) ce.font = { bold: true }; }
        else ce.value = v === undefined || v === '' ? null : v;
        if (col.f) ce.numFmt = col.f;
        ce.alignment = { vertical: 'top', horizontal: col.n ? 'right' : (col.c ? 'center' : 'left'), wrapText: !!col.w };
        if (!ce.fill && ri % 2 === 1 && !f.tot) ce.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
        ce.border = { bottom: { style: 'thin', color: { argb: LINE } } };
        if (f.tot) { ce.font = Object.assign({}, ce.font || {}, { bold: true }); ce.border = { top: { style: 'medium', color: { argb: INK } } }; } }); });
    if (opt.filtre !== false && files.length) ws.autoFilter = { from: { row: fila, column: 1 }, to: { row: fila + files.length - (files.some(function(f){ return f.tot; }) ? 1 : 0), column: cols.length } };
    cols.forEach(function(col, i){ var cl = ws.getColumn(i + 1); cl.width = Math.max(cl.width || 0, col.a || 14); });
    return fila + files.length + 1; };
  var tot = function(arr){ arr.tot = true; return arr; };
  var periode = rang(), dates = periode ? fdL(periode[0]) + ' – ' + fdL(periode[1]) + ' ' + dd(periode[1]).getUTCFullYear() + ' · ' + (periode[1] - periode[0] + 1) + ' dies' : '';

  // ---------- 1. Resum
  var ws = full('Resum', '#1B2640'), suma = function(L, f){ return L.reduce(function(a, x){ return a + f(x); }, 0); };
  titol(ws, c.nom || 'Viatge', [dates, nM + ' persones: ' + M.join(', '), 'Fet el ' + fdL(dn(SV.avui())) + ' · només per consultar'].filter(Boolean).join('   ·   '));
  var cats = CATS_RES.concat(subsG()).map(function(x){ return { c: x, v: catVal(x) }; }).filter(function(x){ return x.v > 0; }).sort(function(a, b){ return b.v - a.v; });
  var r = taula(ws, 4, [{ t: 'En què se’n van els diners', a: 30 }, { t: 'Import', n: 1, f: FMT, a: 18 }, { t: 'Per persona', n: 1, f: FMT, a: 18 }, { t: '% del total', n: 1, f: '0.0%', a: 22 }],
    cats.map(function(x){ return [{ v: x.c.p || x.c.n, fill: x.c.c, color: '#FFFFFF', bold: true }, x.v, x.v / nM, total ? x.v / total : 0]; }).concat([tot(['TOTAL', total, total / nM, total ? 1 : 0])]), { filtre: false });
  var verd = function(v){ return Math.abs(v) < .005 ? { v: 0 } : { v: v, color: v > 0 ? '#1F7A4A' : '#B23246', bold: true }; };
  taula(ws, r + 1, [{ t: 'Persona', a: 30 }, { t: 'Li costa el viatge', n: 1, f: FMT }, { t: 'Ha pagat fins ara', n: 1, f: FMT }, { t: 'Pendent ara (+ li han de pagar, − ha de pagar)', n: 1, f: FMT }, { t: 'Al final (+ li tornaran, − ha de tornar)', n: 1, f: FMT, a: 22 }, { t: 'Saldo total', n: 1, f: FMT, a: 16 }],
    M.map(function(m){ var p = CP[m]; return [{ v: m, bold: true }, p.cost, p.pagat, verd(p.rep - p.paga), verd(p.fi), verd(p.saldo)]; })
      .concat([tot(['TOTAL', suma(M, function(m){ return CP[m].cost; }), suma(M, function(m){ return CP[m].pagat; }), null, null, null])]), { filtre: false });
  ws.getRow(r + 1).height = 46;

  // ---------- 2. Qui deu a qui
  ws = full('Qui deu a qui', '#E58E1A'); titol(ws, 'Qui deu a qui', 'Tot el que falta per pagar.');
  // en el mateix ordre que a la web: els comptes del final i, després, el que s'ha de pagar ara
  r = taula(ws, 4, [{ t: 'Al final del viatge: qui', a: 24 }, { t: 'A qui', a: 18 }, { t: 'Import', n: 1, f: FMT, a: 14 }, { t: '', a: 60 }], X.fi.length ? X.fi.map(function(t){ return [t.de, t.a, t.q, '']; }) : [['Tothom en paus', '', null, '']], { color: '#4A5A78', filtre: false });
  taula(ws, r + 1, [{ t: 'Per pagar ara: qui' }, { t: 'A qui' }, { t: 'Import', n: 1, f: FMT }, { t: 'De què', w: 1 }],
    X.ara.length ? X.ara.map(function(d){ return [d.de, d.a, { v: d.q, color: '#B86E00', bold: true }, textPla(perQue(d.L))]; }) : [['No hi ha res pendent', '', null, '']], { color: '#C9780F', filtre: false });

  // ---------- 3. Totes les despeses (reserves i dia a dia, una fila cadascuna)
  var TOTS = []; KS_RES.concat(['despeses']).forEach(function(k){ (k === 'despeses' ? despesesDia() : reals(k)).forEach(function(o){ TOTS.push({ k: k, o: o, n: dataDe(k, o) }); }); });
  TOTS.sort(function(a, b){ return (a.n == null ? 9e9 : a.n) - (b.n == null ? 9e9 : b.n) || (a.o.creat || '').localeCompare(b.o.creat || ''); });
  var base = monedaBase();
  ws = full('Despeses', '#0E8C7A'); titol(ws, 'Totes les despeses', 'Ara: cadascú paga la seva part a qui ho ha avançat. Al final: queda apuntat i es passa comptes al final del viatge.');
  taula(ws, 4, [{ t: 'Data', f: FMTD, a: 12 }, { t: 'Tipus', a: 22 }, { t: 'Què', a: 34, w: 1 }, { t: 'Qui ho paga', a: 18 }, { t: 'Entre', a: 28, w: 1 }, { t: 'Persones', n: 1, a: 10 }, { t: 'Import original', n: 1, f: '#,##0.00', a: 14 }, { t: 'Moneda', a: 9 },
    { t: 'Import', n: 1, f: FMT, a: 14 }, { t: 'Per persona', n: 1, f: FMT, a: 14 }, { t: 'Quan paga la resta', a: 14 }, { t: 'Parts pagades', a: 14 }, { t: 'Falta per pagar', n: 1, f: FMT, a: 14 }, { t: 'La reserva', a: 30 }],
    (TOTS.length ? TOTS.map(function(x){ var o = x.o, k = x.k, t = tipusInfo(k, o), P = partsDe(k, o), F = P.filter(function(p){ return !p.fet; }), gent = gentDe(k, o), cad = cadascu(k, o), fi = alFinal(k, o), fora = k === 'despeses' && o.moneda !== base, nF = {}; F.forEach(function(p){ nF[p.de] = 1; });
      return [dataXL(x.n), { v: t.n, color: t.c, bold: true }, titolDe(k, o), pagadorsDe(k, o).join(' i '), gent.length === M.length ? 'Tothom' : gent.join(', '), gent.length || null, fora ? o.quant : null, fora ? o.moneda : '', importDe(k, o) || null, cad != null ? cad : gent.length ? 'diferent' : null,
        P.length ? (fi ? 'Al final' : 'Ara') : '', P.length && !fi ? (gent.length - Object.keys(nF).length) + ' de ' + gent.length : '', F.length && !fi ? { v: suma(F, function(p){ return p.q; }), color: '#B86E00', bold: true } : null, k === 'despeses' ? '' : { v: textReserva(o), color: resPendent(o) ? '#8A5300' : '#1F7A4A' }]; })
      : [[null, '', 'Encara no n’hi ha cap']]).concat([tot(['TOTAL', '', '', '', '', null, null, '', total, total / nM, '', '', suma(X.ara, function(d){ return d.q; }) || null, ''])]), { color: '#0E8C7A' });

  // ---------- 4. Per persona: què li toca a cadascú de cada despesa i si ja ho ha pagat
  ws = full('Per persona', '#2E8B57'); titol(ws, 'La part de cadascú', 'Verd: ja ho ha pagat · Taronja: ho ha de pagar ara · Blau: ho ha avançat per a tothom · Gris: es descompta al final · Buit: no hi participa.');
  taula(ws, 4, [{ t: 'Data', f: FMTD, a: 12 }, { t: 'Què', a: 34, w: 1 }, { t: 'Import', n: 1, f: FMT, a: 14 }].concat(M.map(function(m){ return { t: m, n: 1, f: FMT, a: Math.max(13, m.length + 4) }; })),
    TOTS.map(function(x){ var o = x.o, k = x.k, P = partsDe(k, o).filter(function(p){ return !p.dif; }), pg = pagadorsDe(k, o), gent = gentDe(k, o);
      var seva = function(m){ if (k === 'despeses') return partEur(o, m); var rr = (o.reserves || []).filter(function(z){ return partics(z).indexOf(m) >= 0; })[0]; return rr ? quota(o, rr) : 0; };
      return [dataXL(x.n), titolDe(k, o), importDe(k, o) || null].concat(M.map(function(m){ if (gent.indexOf(m) < 0) return null; var p = P.filter(function(z){ return z.de === m; })[0], v = seva(m);
        return pg.indexOf(m) >= 0 ? { v: v, fill: '#DCEBFA', color: '#1D4F8A', bold: true } : !p ? { v: v } : p.fet ? { v: v, fill: '#DDF1E5', color: '#1F7A4A', bold: true } : alFinal(k, o) ? { v: v, fill: '#EEF1F6', color: '#3B4A63' } : { v: v, fill: '#FFF0D9', color: '#8A5300', bold: true }; })); })
      .concat([tot(['', 'Li costa', total].concat(M.map(function(m){ return CP[m].cost; }))), tot(['', 'Ha pagat fins ara', null].concat(M.map(function(m){ return CP[m].pagat; }))), tot(['', 'Saldo (+ li deuen, − deu)', null].concat(M.map(function(m){ return verd(CP[m].saldo); })))]), { color: '#2E8B57', filtre: false });
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 4, showGridLines: false }];

  // ---------- 5. Detalls de les reserves
  var RES = TOTS.filter(function(x){ return x.k !== 'despeses'; });
  if (RES.length) { ws = full('Reserves', '#E58E1A'); titol(ws, 'Detalls de les reserves', 'Una fila per reserva (si la van fer dues persones, surt una fila per a cadascuna).');
    var filesR = []; RES.forEach(function(x){ var o = x.o, k = x.k, fi = k === 'transports' ? dn(o.dataArribada) : k === 'allotjaments' ? dn(o.sortida) : null;
      (o.reserves && o.reserves.length ? o.reserves : [{}]).forEach(function(rr){
        filesR.push([{ v: k === 'transports' ? o.tipus || 'Transport' : k === 'allotjaments' ? o.tipus || 'Allotjament' : 'Activitat', bold: true }, titolDe(k, o) + (k === 'allotjaments' && o.ciutat ? ', ' + o.ciutat : ''), k === 'transports' ? [o.companyia, o.num].filter(Boolean).join(' · ') : habit(o), dataXL(x.n), dataXL(fi),
          k === 'allotjaments' && x.n != null && fi != null ? fi - x.n : null, o.tornada && o.tornada.activa ? 'Sí' : '', rr.pagador || '', num(rr.preu) || null, dataXL(dn(rr.dataPagament)), rr.pagada ? { v: 'Sí', color: '#1F7A4A', bold: true } : 'No', o.plataforma || '', rr.localitzador || '', rr.pin || '', o.adreca || '', o.telefon || '', o.notes || '']); }); });
    taula(ws, 4, [{ t: 'Tipus', a: 14 }, { t: 'Què', a: 32 }, { t: 'Detall', a: 24, w: 1 }, { t: 'Inici', f: FMTD, a: 12 }, { t: 'Fi / arribada', f: FMTD, a: 13 }, { t: 'Nits', n: 1, a: 7 }, { t: 'Anada i tornada', c: 1, a: 10, w: 1 }, { t: 'Qui la paga', a: 14 }, { t: 'Import', n: 1, f: FMT }, { t: 'Es pot pagar fins', f: FMTD, a: 13 }, { t: 'Pagada', c: 1, a: 9 },
      { t: 'Plataforma', a: 16 }, { t: 'Localitzador', a: 16 }, { t: 'PIN', a: 10 }, { t: 'Adreça', a: 34, w: 1 }, { t: 'Telèfon', a: 16 }, { t: 'Notes', a: 40, w: 1 }], filesR, { color: '#C9780F' });
    ws.getRow(4).height = 30; }

  // ---------- 6. Diners que ja s'han pagat entre vosaltres
  if (X.fets.length) { ws = full('Ja pagat', '#2E8B57'); titol(ws, 'Diners que ja s’han pagat entre vosaltres', 'De qui a qui i de què.');
    taula(ws, 4, [{ t: 'Data', f: FMTD, a: 12 }, { t: 'Qui', a: 18 }, { t: 'A qui', a: 18 }, { t: 'Import', n: 1, f: FMT, a: 14 }, { t: 'De què', a: 44, w: 1 }, { t: 'Comprovant', c: 1, a: 12 }],
      X.fets.slice().sort(function(a, b){ return (a.n || 0) - (b.n || 0); }).map(function(d){ return [dataXL(d.n), d.de, d.a, d.q, d.liq ? 'Comptes del final' : titolDe(d.k, d.o) + (d.p.dif ? ' (diferència entre reserves)' : ''), (d.liq ? (d.liq.arxius || []).length : d.p.comp) ? 'Sí' : '']; }), { color: '#2E8B57' }); }

  // ---------- 7. Despesa per dia
  ws = full('Per dia', '#E58E1A'); titol(ws, 'Despesa per dia i persona', 'L’allotjament es reparteix entre les nits; els transports compten el dia que surten.');
  var DD = despesaDies(''), TD = tipusDies(DD), kT = function(x){ return x.k || x.sub; };
  taula(ws, 4, [{ t: 'Dia', f: 'ddd dd/mm/yyyy', a: 16 }, { t: 'On sou', a: 30 }].concat(TD.map(function(x){ return { t: x.n, n: 1, f: FMT, a: 15 }; }), [{ t: 'Total per persona', n: 1, f: FMT, a: 16 }]),
    DD.map(function(d){ return [d.lab ? d.lab + ' del viatge' : dataXL(d.n), d.lab ? '' : infoDia(d.n, T).titol || ''].concat(TD.map(function(x){ return d.v[kT(x)] || null; }), [{ v: d.tot || null, bold: true }]); })
      .concat([tot(['TOTAL', ''].concat(TD.map(function(x){ return suma(DD, function(d){ return d.v[kT(x)] || 0; }); }), [suma(DD, function(d){ return d.tot; })]))]), { color: '#E58E1A' });
  ws.getRow(4).height = 32;

  // ---------- 8. Itinerari
  ws = full('Itinerari', '#2F7FD1'); titol(ws, 'Itinerari', dates);
  var ev = [];
  T.forEach(function(l){ ev.push([l.d0, hm(l.h0), l.h0 || '', l.t.tipus || 'Transport', l.o + ' → ' + l.de, [l.t.pla ? 'per reservar' : '', l.t.companyia, l.num, l.h1 ? 'arriba ' + (l.d1 > l.d0 ? fdC(l.d1) + ' ' : '') + l.h1 : '', locs(l.t) ? 'loc. ' + locs(l.t) : ''].filter(Boolean).join(' · ')]); });
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), x = dn(a.sortida); if (e != null) ev.push([e, 1200, '', 'Allotjament', (a.nom || (a.pla ? 'Per reservar' : 'Allotjament')) + (a.ciutat ? ', ' + a.ciutat : ''), [x != null ? (x - e) + ' nits, fins ' + fdC(x) : '', a.adreca, locs(a) ? 'reserva ' + locs(a) : ''].filter(Boolean).join(' · ')]); });
  llista('activitats').concat(plansDesp()).forEach(function(x){ if (dn(x.data) != null) ev.push([dn(x.data), hm(x.hora), x.hora || '', 'Activitat', x.nom || 'Activitat', [x.tipus, x.ciutat, x.puntTrobada].filter(Boolean).join(' · ')]); });
  ev.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; });
  taula(ws, 3, [{ t: 'Dia', f: 'ddd dd/mm/yyyy', a: 16 }, { t: 'Hora', a: 8 }, { t: 'Tipus', a: 14 }, { t: 'Què', a: 36, w: 1 }, { t: 'Detalls', a: 60, w: 1 }],
    ev.length ? ev.map(function(e){ return [dataXL(e[0]), e[2], { v: e[3], bold: true }, e[4], e[5]]; }) : [[null, '', '', 'Encara no hi ha res', '']], { color: '#2F7FD1' });

  // ---------- 9. Notes
  var N = llista('notes');
  if (N.length) { ws = full('Notes', '#7D8896'); titol(ws, 'Notes i documents');
    taula(ws, 3, [{ t: 'Títol', a: 28, w: 1 }, { t: 'Text', a: 80, w: 1 }, { t: 'Arxius adjunts', a: 30, w: 1 }],
      N.map(function(n){ return [{ v: n.titol, bold: true }, n.text || '', (n.arxius || []).map(function(a){ return a.nom; }).join(', ')]; }), { color: '#7D8896' }); }

  // capçaleres fixes on no n'hi ha i tots els fulls protegits (només per mirar)
  return Promise.all(fulls.map(function(w){ if (!w.views || !w.views.length || !w.views[0].state) w.views = [{ state: 'frozen', ySplit: w.name === 'Itinerari' || w.name === 'Notes' ? 3 : 4, showGridLines: false }];
    return w.protect('', { selectLockedCells: true, selectUnlockedCells: true, formatColumns: true, formatRows: true, autoFilter: true, sort: true }); }))
    .then(function(){ return wb.xlsx.writeBuffer(); })
    .then(function(buf){ return { buf: buf, nom: String(c.nom || 'Viatge').replace(/[\\/:*?"<>|]+/g, '') + ' - comptes.xlsx' }; });
}
document.addEventListener('click', function(e){ var b = e.target.closest('[data-xlsx]'); if (b && D) descarregarExcel(b); });

/* =================== DESAR MÉS DE PRESSA =================== */
/* el canvi es mostra (i el formulari es tanca) tan bon punt s'ha comprovat, mentre el servidor el desa; si fallés, es torna enrere i s'avisa */
var SENSE_PREVIS = 0, guardantPle = guardant, PREVIS = [], SALTA_TANCAR = false, tancarPle = tancar;   // PREVIS: desaments mostrats abans que contesti el servidor
/* si el formulari ja s'ha tancat en mostrar el canvi, el «tancar» del final no ha de tancar un altre formulari que s'hagi obert mentrestant */
tancar = function(){ if (SALTA_TANCAR) { SALTA_TANCAR = false; return; } tancarPle.apply(this, arguments); };
function pastillaDesant(on){ var e = $('#desant');
  if (on && !e) { e = document.createElement('div'); e.id = 'desant'; e.setAttribute('role', 'status'); e.innerHTML = '<i></i>Desant…'; document.body.appendChild(e); }
  if (!on && e) e.remove(); }
/* la pantalla de «Desant…» es queda fins que el servidor contesta i acaba amb un ✓ i el missatge. Si triga gaire, o si la toques, se'n va i el desament continua en segon pla.
   A sota, el canvi ja hi és */
var PANT = null;   // { e: la pantalla, t0: quan ha sortit, vist: ja hi ha el canvi a sota, fet: ja és al servidor, msg }
function treuPantalla(lent){ var p = PANT; if (!p) { guardantPle(false); return; } PANT = null; clearTimeout(p.t); if (!lent) { p.e.remove(); return; } p.e.classList.add('fora'); setTimeout(function(){ p.e.remove(); }, 230); }
function acabaPantalla(){ var p = PANT; if (!p || p.fet) return; p.fet = true; clearTimeout(p.t);
  p.t = setTimeout(function(){ if (PANT !== p) return; p.e.classList.add('fet'); p.e.querySelector('b').textContent = p.msg || 'Desat'; p.t = setTimeout(function(){ if (PANT === p) treuPantalla(true); }, 850); }, Math.max(0, 650 - (Date.now() - p.t0))); }
guardant = function(on){
  if (on) { if (PANT) treuPantalla(false); guardantPle(true); var p = PANT = { e: $('#saving'), t0: Date.now() };
    p.e.onclick = function(){ if (PANT !== p || !p.vist) return; if (!p.fet) pastillaDesant(true); treuPantalla(true); }; return; }
  pastillaDesant(false); if (PANT) acabaPantalla(); else treuPantalla(false);
  var q = PREVIS.filter(function(x){ return !x.fet; })[0]; if (q) { q.fet = true; SALTA_TANCAR = true; setTimeout(function(){ SALTA_TANCAR = false; }, 0); } };
/* amb la pantalla posada, el missatge surt a sota del ✓ i no en un avís a part */
var toastPle = toast; toast = function(t){ if (PANT && PANT.fet && !PANT.e.classList.contains('fora')) { PANT.msg = t; if (PANT.e.classList.contains('fet')) PANT.e.querySelector('b').textContent = t; } else toastPle(t); };
VW.previsualitza = function(nou){ if (SENSE_PREVIS) return; PREVIS.push({ fet: false }); var p = PANT;
  if (p) { p.vist = true; p.t = setTimeout(function(){ if (PANT === p && !p.fet) { treuPantalla(true); pastillaDesant(true); } }, 6000); } else pastillaDesant(true);
  D = SV.copia(nou); VER = JSON.stringify(D); var y = window.scrollY; if (OBERT) tancarPle(); pintar(); window.scrollTo(0, y); };
VW.errorDesant = function(e){ pastillaDesant(false); treuPantalla(false); setTimeout(function(){ PREVIS.shift(); }, 30); toast('No s’ha pogut desar: ' + e.message);
  if (VIATGE && VIATGE.estat) { D = SV.copia(VIATGE.estat); VER = JSON.stringify(D); if (!OBERT) pintar(); } };
VW.desat = function(){ setTimeout(function(){ pastillaDesant(false); PREVIS.shift(); }, 30); };

/* =================== TIPUS DE DESPESA, DE TRANSPORT I D'ALLOTJAMENT (els tria el propietari) =================== */
/* tipus de transport i d'allotjament del viatge (el propietari en pot afegir; per defecte, els de sempre) */
function tipusT(S){ var L = (((S || D || {}).config || {}).tipusT); return Array.isArray(L) && L.length ? L : VW.TIPUS_T_DEF; }
function tipusA(S){ var L = (((S || D || {}).config || {}).tipusA); return Array.isArray(L) && L.length ? L : VW.TIPUS_A_DEF; }
function tipusDe(L, t){ t = String(t || '').trim().toLowerCase(); return L.filter(function(x){ return x.n.toLowerCase() === t; })[0] || null; }
var tIconAnt = tIcon; tIcon = function(t){ var x = D && tipusDe(tipusT(), t); return x ? x.ic : tIconAnt(t); };
var modeDeAnt = modeDe; modeDe = function(t){ var x = D && tipusDe(tipusT(), t); return x && MODES[x.m] ? x.m : modeDeAnt(t); };
function aIcon(t){ var x = D && tipusDe(tipusA(), t); return x ? x.ic : '🏨'; }
/* les opcions del desplegable «Tipus» (si una reserva vella en té un que ja no hi és, també hi surt) */
function nomsTipus(k, actual){ var L = (k === 'A' ? tipusA() : tipusT()).map(function(x){ return x.n; });
  if (actual && !L.some(function(n){ return n.toLowerCase() === String(actual).toLowerCase(); })) L.push(actual); return L; }
var CLAUS_T = {
  subtipus: { t: 'Tipus de despesa', d: 'Són els que es poden triar en apuntar un menjar, un taxi, una excursió…', ph: 'P. ex. Bugaderia',
    llista: function(){ return subsG().map(function(c){ return { k: c.sub, n: c.n, ic: c.ic }; }); },
    usos: function(S){ var u = {}; (S.despeses || []).forEach(function(g){ if (g.tipus !== 'liquidacio') { var k = SUB_VELL[g.categoria] || g.categoria; u[k] = (u[k] || 0) + 1; } }); return u; } },
  tipusT: { t: 'Tipus de transport', d: 'Surten al desplegable «Tipus» dels transports. Cada un es dibuixa al mapa segons com es mou.', ph: 'P. ex. Llanxa',
    llista: function(){ return tipusT().map(function(x){ return { k: x.n.toLowerCase(), n: x.n, ic: x.ic, m: x.m }; }); },
    usos: function(S){ var u = {}; (S.transports || []).forEach(function(o){ var k = String(o.tipus || '').trim().toLowerCase(); if (k) u[k] = (u[k] || 0) + 1; }); return u; } },
  tipusA: { t: 'Tipus d’allotjament', d: 'Surten al desplegable «Tipus» dels allotjaments, i cada un amb la seva icona al calendari, l’itinerari i el mapa.', ph: 'P. ex. Ryokan',
    llista: function(){ return tipusA().map(function(x){ return { k: x.n.toLowerCase(), n: x.n, ic: x.ic }; }); },
    usos: function(S){ var u = {}; (S.allotjaments || []).forEach(function(o){ var k = String(o.tipus || '').trim().toLowerCase(); if (k) u[k] = (u[k] || 0) + 1; }); return u; } } };
var MODES_SEL = [['carretera', '🚌 Per carretera'], ['avio', '✈️ En avió'], ['tren', '🚆 En tren'], ['vaixell', '⛴️ En vaixell']];
SERV.webTipusLlista = function(clau, L){
  var C = CLAUS_T[clau]; if (!C) throw new Error('Tipus incorrecte.');
  return VIATGE.canviar(function(S){
    if (!CREADOR) throw new Error('Només el propietari del viatge pot canviar els tipus.');
    var vist = {}, nou = (L || []).slice(0, 30).map(function(x){ var o = { n: String(x.n || '').trim().slice(0, 40), ic: String(x.ic || '').trim().slice(0, 8) || '🏷️' };
        if (clau === 'subtipus') o.sub = String(x.k || x.sub || '').replace(/[^\w-]/g, '').slice(0, 24);
        if (clau === 'tipusT') o.m = MODES[x.m] && x.m !== 'cap' ? x.m : 'carretera'; return o; })
      .filter(function(x){ var k = clau === 'subtipus' ? x.sub : x.n.toLowerCase(); if (!k || !x.n || vist[k]) return false; vist[k] = 1; return true; });
    if (!nou.length) throw new Error('Hi ha d’haver almenys un tipus.');
    var u = C.usos(S); Object.keys(u).forEach(function(k){ if (!vist[k] && (clau === 'subtipus' || C.llista().some(function(x){ return x.k === k; }))) throw new Error('No es pot treure un tipus que ja es fa servir.'); });
    S.config[clau] = nou;
  }).then(function(){ return SV.copia(VIATGE.estat); });
};
SERV.webSubtipus = function(L){ return SERV.webTipusLlista('subtipus', L.map(function(x){ return { k: x.sub, n: x.n, ic: x.ic }; })); };
function seccioTipus(sheet, clau, despres){
  var id = 'sec_' + clau; if (!CREADOR || sheet.querySelector('#' + id)) return; var C = CLAUS_T[clau];
  despres.insertAdjacentHTML('afterend', '<section id="' + id + '" class="sec-tipus"><h3>' + C.t + '</h3><p class="hint">' + C.d + ' Pots afegir-ne de nous. Els que ja es fan servir no es poden treure.</p>' +
    '<div class="pchips" data-l></div><div class="sub-nou"><button type="button" class="embtn" data-em aria-label="Triar la icona" title="Triar la icona"></button><input data-nom maxlength="40" placeholder="' + C.ph + '" aria-label="Nom del tipus nou">' +
    (clau === 'tipusT' ? '<select class="camp" data-mode aria-label="Com es mou">' + MODES_SEL.map(function(m){ return '<option value="' + m[0] + '">' + m[1] + '</option>'; }).join('') + '</select>' : '') +
    '<button type="button" class="btn sec" data-add>Afegir</button></div><div class="err" data-err></div></section>');
  var sec = sheet.querySelector('#' + id), $s = function(q){ return sec.querySelector(q); };
  VW.botoEmoji($s('[data-em]'), clau === 'tipusA' ? '🏠' : clau === 'tipusT' ? '🧭' : '🏷️');
  var pinta = function(){ var u = C.usos(D);
    $s('[data-l]').innerHTML = C.llista().map(function(c){
      return '<span class="pchip">' + c.ic + ' ' + esc(c.n) + (u[c.k] ? ' <small class="hint" title="Es fa servir">(' + u[c.k] + ')</small>' : ' <button type="button" class="xs" data-treu="' + esc(c.k) + '" aria-label="Treure ' + esc(c.n) + '">✕</button>') + '</span>'; }).join(''); };
  var desa = function(L){ $s('[data-err]').textContent = ''; SENSE_PREVIS++;
    return call('webTipusLlista', clau, L).then(function(d){ D = d; VER = JSON.stringify(d); pinta(); pintar(); toast('Tipus desats'); return true; })
      .catch(function(e){ $s('[data-err]').textContent = e.message; return false; }).then(function(r){ SENSE_PREVIS--; return r; }); };
  pinta();
  $s('[data-l]').onclick = function(e){ var b = e.target.closest('[data-treu]'); if (!b) return; desa(C.llista().filter(function(c){ return c.k !== b.dataset.treu; })); };
  $s('[data-add]').onclick = function(){ var inp = $s('[data-nom]'), n = inp.value.trim(); if (!n) { inp.focus(); return; }
    if (C.llista().some(function(c){ return c.n.toLowerCase() === n.toLowerCase(); })) { $s('[data-err]').textContent = 'Ja hi ha un tipus amb aquest nom.'; return; }
    var em = $s('[data-em]'), nou = { k: 'x' + Date.now().toString(36), n: n, ic: em.dataset.v }; if (clau === 'tipusT') nou.m = $s('[data-mode]').value;
    desa(C.llista().concat([nou])).then(function(ok){ if (ok) { inp.value = ''; } }); };
  $s('[data-nom]').addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); $s('[data-add]').click(); } });
}
function seccionsTipus(sheet){
  if (!CREADOR || sheet.querySelector('#sec_subtipus')) return;
  var secs = $$('section', sheet), ref = secs.filter(function(x){ var h = x.querySelector('h3'); return h && /^Plataformes/.test(h.textContent); })[0] || secs[secs.length - 1]; if (!ref) return;
  seccioTipus(sheet, 'subtipus', ref); seccioTipus(sheet, 'tipusT', sheet.querySelector('#sec_subtipus')); seccioTipus(sheet, 'tipusA', sheet.querySelector('#sec_tipusT'));
  /* la pestanya en obrir el viatge no és una opció de pagaments: va amb el calendari */
  var pest = $('#c_pest'), w = pest && pest.closest('label, .f');
  if (w) { var s2 = document.createElement('section'); s2.innerHTML = '<h3>Pestanya en obrir el viatge</h3><div class="fg"></div>'; s2.querySelector('.fg').appendChild(w); w.classList.add('full'); var sp = w.querySelector(':scope > span'); if (sp) sp.hidden = true; ref.parentNode.insertBefore(s2, ref); }
}
/* la configuració, ordenada en grups desplegables (es recorda quins tens oberts) */
var CFG_GRUPS = [
  { k: 'gen', ic: '🧳', t: 'El viatge', d: 'Nom, dates i foto de portada', s: ['Viatge', 'Foto de portada'] },
  { k: 'grup', ic: '👥', t: 'Persones del grup', d: 'Canviar noms, afegir o treure gent', s: ['Persones del grup'] },
  { k: 'pag', ic: '💶', t: 'Pagaments', d: 'Moneda, comprovants, dates i qui pot editar', s: ['Opcions del viatge'] },
  { k: 'desp', ic: '🍜', t: 'Tipus de despesa', d: 'Menjar, taxis, entrades, compres…', s: ['Tipus de despesa'] },
  { k: 'tt', ic: '✈️', t: 'Tipus de transport', d: 'Vol, bus, tren, vaixell…', s: ['Tipus de transport'] },
  { k: 'ta', ic: '🏨', t: 'Tipus d’allotjament', d: 'Hotel, hostal, apartament…', s: ['Tipus d’allotjament'] },
  { k: 'plat', ic: '🔖', t: 'Plataformes de reserva', d: 'Booking, Airbnb, 12Go… (suggeriments en apuntar reserves)', s: ['Plataformes'] },
  { k: 'cal', ic: '🎨', t: 'Calendari i pantalla', d: 'Colors de les ciutats i pestanya en obrir el viatge', s: ['Pestanya en obrir', 'Colors'] },
  { k: 'acces', ic: '🔒', t: 'Accés i seguretat', d: 'Contrasenya, mode propietari i aquest dispositiu', s: ['Contrasenya', 'Propietari', 'Aquest dispositiu'] },
  { k: 'perill', ic: '⚠️', t: 'Eliminar el viatge', d: 'Esborrar-lo per a tothom', s: ['Eliminar'], perill: 1 }];
var CFG_OBERTS = {};
function ordenarConfig(sh){
  if (sh.querySelector('.cfgg')) return;
  /* l'enllaç per compartir ja és al botó de dalt del viatge: aquí no cal */
  $$(':scope > section', sh).forEach(function(x){ var h = x.querySelector('h3'); if (h && /^Compartir/.test(h.textContent.trim())) x.remove(); });
  var secs = $$(':scope > section', sh); if (!secs.length) return;
  var cap = sh.querySelector(':scope > header'), ref = secs[0], usats = [];
  CFG_GRUPS.forEach(function(g){
    var meus = secs.filter(function(x){ var h = x.querySelector('h3'), t = h ? h.textContent.trim() : ''; return usats.indexOf(x) < 0 && g.s.some(function(p){ return t.indexOf(p) === 0; }); });
    meus.sort(function(a, b){ var ia = function(x){ var t = x.querySelector('h3').textContent.trim(); for (var i = 0; i < g.s.length; i++) if (t.indexOf(g.s[i]) === 0) return i; return 99; }; return ia(a) - ia(b); });
    if (!meus.length) return; usats = usats.concat(meus);
    var d = document.createElement('details'); d.className = 'cfgg' + (g.perill ? ' perill' : ''); d.dataset.k = g.k; if (CFG_OBERTS[g.k]) d.open = true;
    d.innerHTML = '<summary><span class="cg-ic" aria-hidden="true">' + g.ic + '</span><span class="cg-t"><b>' + esc(g.t) + '</b><small>' + esc(g.d) + '</small></span>' + CHEV + '</summary><div class="cg-cos"></div>';
    var cos = d.querySelector('.cg-cos');
    meus.forEach(function(x, i){ if (!i && (meus.length === 1 || g.k === 'gen')) { var h = x.querySelector('h3'); if (h) h.classList.add('cg-amaga'); } cos.appendChild(x); });   // el títol que ja diu el grup no es repeteix
    d.addEventListener('toggle', function(){ if (d.open) CFG_OBERTS[g.k] = 1; else delete CFG_OBERTS[g.k]; });
    sh.insertBefore(d, ref.parentNode === sh ? ref : sh.querySelector(':scope > .err'));
  });
  /* el que no encaixi en cap grup, al final de tot sense desplegable */
  secs.filter(function(x){ return usats.indexOf(x) < 0; }).forEach(function(x){ sh.insertBefore(x, sh.querySelector(':scope > .err')); });
  /* si hi ha un error en desar, s'obre el grup on és el camp */
  sh.addEventListener('invalid', function(e){ var d = e.target.closest('details.cfgg'); if (d) d.open = true; }, true);
}
new MutationObserver(function(){ var sh = document.querySelector('#modal .sheet[aria-label="Configuració"]'); if (sh) { seccionsTipus(sh); ordenarConfig(sh); } else CFG_OBERTS = {}; /* en tornar a entrar, tot tancat */ }).observe($('#modal'), { childList: true, subtree: true });

/* =================== ZOOM AMB DOS DITS =================== */
/* la pàgina sencera no fa zoom (si no, també s'amplien les barres de dalt i de baix);
   al calendari, pessigar amb dos dits l'amplia o el redueix com els botons − i + */
(function(){
  // Safari de l'iPhone no fa cas de «user-scalable=no»: s'atura el gest de pessigar a mà (menys al mapa, que té el seu zoom).
  // Si la pàgina ja estava ampliada, sí que es deixa pessigar, perquè es pugui tornar a la mida normal.
  var lliure = function(e){ var vv = window.visualViewport; return (vv && vv.scale > 1.01) || (e.target && e.target.closest && e.target.closest('.maplibregl-map')); };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function(t){ document.addEventListener(t, function(e){ if (!lliure(e)) e.preventDefault(); }, { passive: false }); });
  document.addEventListener('touchmove', function(e){ if (e.touches.length > 1 && !lliure(e)) e.preventDefault(); }, { passive: false });
  var P = null, raf = 0;
  var dist = function(t){ return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); };
  document.addEventListener('touchstart', function(e){
    if (e.touches.length !== 2 || TAB !== 'cal' || !petita()) return;
    var g = e.target.closest && e.target.closest('.calgrid'); if (!g) return;
    var w = g.parentNode, r = w.getBoundingClientRect(), gr = g.getBoundingClientRect(), cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    P = { g: g, w: w, d0: dist(e.touches), z0: ZOOM || 1, px: cx - r.left + w.scrollLeft, vx: cx - r.left, py: cy - gr.top, y0: window.scrollY };
  }, { passive: true });
  document.addEventListener('touchmove', function(e){
    if (!P || e.touches.length !== 2) return; e.preventDefault();
    var z = Math.max(1, Math.min(3, P.z0 * dist(e.touches) / P.d0));
    cancelAnimationFrame(raf); raf = requestAnimationFrame(function(){ if (!P) return; ZOOM = Math.round(z * 100) / 100; var k = ZOOM / P.z0;
      P.g.style.setProperty('--esc', ZOOM); P.g.classList.toggle('ico-off', ZOOM < 2);
      P.w.scrollLeft = P.px * k - P.vx; window.scrollTo(0, P.y0 + P.py * (k - 1)); });
  }, { passive: false });
  var fi = function(e){ if (!P || (e.touches && e.touches.length >= 2)) return; P = null; cancelAnimationFrame(raf); try { empaquetar(); } catch (x) { } };
  document.addEventListener('touchend', fi, { passive: true }); document.addEventListener('touchcancel', fi, { passive: true });
})();

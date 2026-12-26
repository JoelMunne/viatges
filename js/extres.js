/* Mapa, Notes, ajudes, Excel, tipus que tria el propietari i configuració. Els diners (Despeses i Resum) són a diners.js.
   Les dades van, com tota la resta, xifrades dins de l'estat del viatge. */

/* si el navegador tenia guardada la pàgina d'abans i aquests scripts ja són els nous, es torna a demanar (un sol cop per versió) */
var VW_VERSIO = '1798328062';   // la posa build.py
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
      var trets = [], arx = ((v && v.arxius) || []).filter(function(a){ if (treure.indexOf(a.id) >= 0) { trets.push(a); return false; } return true; }).concat(pujats);
      var nou = { id: v ? v.id : nouIdG(S, 'notes', 'N'), titol: titol, text: text, arxius: arx, creat: v ? v.creat : new Date().toISOString(), actualitzat: new Date().toISOString() };
      if (v) L[L.indexOf(v)] = nou; else L.push(nou);
      trets.forEach(function(a){ fora = fora.concat(SV.guarda(S, 'fitxer', a, { k: 'notes', id: nou.id, nom: titol })); });
    }).then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); })
      .catch(function(e){ VIATGE.esborrar(pujats.map(function(p){ return p.id; })); throw e; });
  });
};
SERV.webEliminarNota = function(id){ var fora = [];
  return VIATGE.canviar(function(S){ var o = elementG(S, 'notes', id); fora = SV.guarda(S, 'notes', o); S.notes.splice(S.notes.indexOf(o), 1); })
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
  $('#scrim').addEventListener('click', function(e){ if (e.target.id === 'scrim') demanaTancar(); });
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
  document.body.classList.toggle('t-mapa', TAB === 'mapa'); if (TAB !== 'mapa') { document.body.classList.remove('mg-ob'); MAPA_ENTRA = true; }
  if (!NOUS_TABS[TAB]) { pintarAnt.apply(this, arguments); fab.classList.remove('hide'); return; }
  pintarCap(); if (!CFG) posaFoto(); fab.classList.remove('hide'); tancarFab();
  if (TAB === 'mapa' && mapaIgual()) return;   // si no ha canviat res de la ruta, el mapa es queda com està
  $('#main').innerHTML = NOUS_TABS[TAB]();
  if (TAB === 'mapa') dibuixarMapa();
};
/* el menú «Afegir», en dos grups perquè es vegi la diferència: les reserves i les activitats surten al calendari i a l'itinerari (les reserves només les afegeix qui pot editar);
   les despeses del dia a dia (un taxi, un sopar…) només compten als comptes. «Tornar diners a algú» només surt a la pestanya Despeses */
function menuAfegir(){ var m = $('#fabmenu'); if (!m || !D) return; var res = potEditar();
  var b = function(k, ic, n, c, sol){ return '<button data-new="' + esc(k) + '"' + (sol ? ' class="sol"' : '') + '><i style="--c:' + c + '" aria-hidden="true">' + icE(ic) + '</i><span>' + esc(n) + '</span></button>'; }, g = function(t, s){ return '<p class="fm-g"><b>' + t + '</b>' + s + '</p>'; };
  var plans = subsG().filter(function(c){ return c.sub === 'entrades'; }), dia = subsG().filter(function(c){ return c.sub !== 'entrades'; }), bs = function(L){ return L.map(function(c, i){ return b('dia:' + c.sub, c.ic, c.n, c.c, i === L.length - 1 && L.length % 2); }).join(''); };   // si l'últim queda sol a la fila, l'omple
  var h = '<b class="fm-t">Què vols afegir?</b><label class="fm-esc"><i aria-hidden="true">' + ICO_LLEGIR + '</i><span><b>Escanejar</b><small>Un tiquet o una reserva, i s’omple sol</small></span><input type="file" id="escan_f" accept="' + OM_AC + '" aria-label="Escanejar un tiquet o una reserva"></label>' + (res ? g(plans.length ? 'Reserves i plans' : 'Reserves', 'surten al calendari i a l’itinerari') + '<div class="fm-r">' + b('allotjaments', '🏨', 'Allotjament', '#0E8C7A') + b('transports', '✈️', 'Vol, tren, bus…', '#E58E1A') + plans.map(function(c){ return b('dia:' + c.sub, c.ic, c.n, c.c); }).join('') + '</div>' + g('Despeses del dia a dia', 'només als comptes') + bs(dia) : bs(dia.concat(plans))) +
    (TAB === 'desp' && hiHaDespeses() ? '<button class="fm-torna" data-new="dia:tornar"><i style="--c:#1B2640" aria-hidden="true">' + icE('🤝') + '</i><span>Tornar diners a algú</span></button>' : '');
  if (m._h !== h) { m._h = h; m.innerHTML = h; } }
/* a l'iPhone una data o una hora sense omplir surt en blanc: s'apunta aquí i l'estil hi posa un text */
function datesBuides(a){ $$('input[type=date],input[type=time]', a).forEach(function(i){ i.dataset.buit = i.value ? '' : i.type === 'date' ? 'Tria el dia' : 'Hora'; }); }
['input', 'change'].forEach(function(t){ document.addEventListener(t, function(e){ if (e.target && /^(date|time)$/.test(e.target.type)) datesBuides(document); }); });
$('#fab').onclick = function(){
  if (this.dataset.nou === 'notes') return formNota(null);
  obrirFab($('#fabmenu').classList.contains('hide')); };

/* =================== NOTES I DOCUMENTS =================== */
var ICO_LLAPIS = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.5.5a2.100 2.100 0 0 1 0 3L8.500 19 4 20zM14.500 6l3.500 3.500"/></svg>';
function pintarNotes(){
  var N = llista('notes').slice().sort(function(a, b){ return (b.actualitzat || '').localeCompare(a.actualitzat || ''); });
  var h = '<div class="bar"><h2>Notes i documents</h2></div>';
  if (!N.length) return h + '<div class="empty">Guarda aquí la informació útil del viatge: l’assegurança, telèfons d’emergència, adreces, enllaços, PDF o fotos. Toca el botó verd per crear la primera nota.</div>';
  return h + '<div class="notes">' + N.map(function(n){ var F = n.arxius || [];
    return '<article class="nota"><header>' + icNota(n) + '<span><h3>' + esc(n.titol || 'Nota') + '</h3><small>' + esc(fdC(dn((n.actualitzat || '').slice(0, 10)))) + '</small></span><button class="no-ed" data-nedit="' + esc(n.id) + '" title="Editar la nota" aria-label="Editar «' + esc(n.titol || 'Nota') + '»">' + ICO_LLAPIS + '</button></header>' +
      (n.text ? '<div class="n-text">' + ambTelefons(enllacos(n.text)) + '</div>' : '') +
      (F.length ? '<div class="files">' + F.map(function(a){ return '<button class="no-ar" data-fitxer="' + esc(a.id) + '"><i aria-hidden="true">' + ico(/\.(jpe?g|png|gif|webp|heic)$/i.test(a.nom) ? 'image' : 'description') + '</i><span>' + esc(a.nom) + '</span></button>'; }).join('') + '</div>' : '') + '</article>'; }).join('') + '</div>';
}
function formNota(n){
  var treure = [], nous = [];
  obrirFull(n ? 'Nota' : 'Nova nota', '<section><div class="fg">' + F('n_tit', 'Títol', { v: n ? n.titol : '', ph: 'Assegurança de viatge', full: 1 }) +
    '<label class="f full"><span>Text</span><textarea id="n_text" rows="7" placeholder="Número de pòlissa, telèfon d’assistència 24 h, enllaços…">' + esc(n ? n.text : '') + '</textarea></label></div>' +
    '<h3>Arxius <small class="opc">opcional</small></h3><div class="files" id="n_arx"></div><label class="drop mini" style="margin-top:8px"><span class="gran">' + CLIP + '</span><span>Afegir un PDF o una foto</span><input type="file" id="n_file" multiple></label></section>',
    (n ? '<button class="btn del" id="n_del">' + ICO_PAPERERA + 'Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var arx = function(){ var vells = ((n && n.arxius) || []).filter(function(a){ return treure.indexOf(a.id) < 0; });
    $('#n_arx').innerHTML = vells.map(function(a){ return '<span class="chipbtn">' + ico('description') + '<span>' + esc(a.nom) + '</span>' + ' <button class="xs" data-ntreu="' + esc(a.id) + '" aria-label="Treure ' + esc(a.nom) + '">✕</button></span>'; }).join('') +
      nous.map(function(f, i){ return '<span class="chipbtn nou">' + ico('description') + '<span>' + esc(f.name) + '</span>' + ' <button class="xs" data-nnou="' + i + '" aria-label="Treure ' + esc(f.name) + '">✕</button></span>'; }).join(''); };
  arx();
  $('#n_file').onchange = function(){ Array.prototype.forEach.call(this.files || [], function(f){ if (f.size > 15 * 1024 * 1024) { $('#err').textContent = f.name + ' és massa gran (màxim 15 MB).'; return; } nous.push(f); }); this.value = ''; arx(); };
  $('#n_arx').onclick = function(e){ var t = e.target.closest('[data-ntreu]'); if (t) { treure.push(t.dataset.ntreu); arx(); return; } var u = e.target.closest('[data-nnou]'); if (u) { nous.splice(+u.dataset.nnou, 1); arx(); } };
  if (!n && !petita()) setTimeout(function(){ var c = $('#n_tit'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this; b.disabled = true; b.textContent = nous.length ? 'Pujant arxius…' : 'Desant…';
    Promise.all(nous.map(function(f){ return reduirImatge(f); })).then(function(fx){
      return desarAmb(call('webNota', { id: n ? n.id : '', titol: val('n_tit'), text: $('#n_text').value, fitxersNous: fx, treure: treure }), 'Nota desada'); })
      .catch(function(){ b.disabled = false; b.textContent = 'Desar'; }); };
  if (n) $('#n_del').onclick = function(){ confirmar('Eliminar aquesta nota' + ((n.arxius || []).length ? ' i els seus arxius' : '') + '? ' + papAvis(true), 'Eliminar', function(){ desarAmb(call('webEliminarNota', n.id), papFet('Nota eliminada')).catch(function(){}); }); };
}

document.addEventListener('click', function(ev){ var t = ev.target.closest('[data-nedit]'); if (!t || !D) return;
  var n = llista('notes').filter(function(x){ return x.id === t.dataset.nedit; })[0]; if (n) formNota(n); });

/* =================== ON ÉS CADA LLOC I QUINES PARADES HI HA (el mapa es dibuixa a mapa.js) =================== */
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
  // la ciutat d'on se surt i on s'acaba tornant no són parades. Ara bé, si abans del primer trajecte ja hi teniu nits reservades, no és casa: és la primera parada (una de sola, si després s'hi torna, pot ser la d'abans del vol)
  var casa = T.length ? neta(T[0].o).toLowerCase() : '', es = function(p){ return !!p && p.c.toLowerCase() === casa; }, p0 = P[0];
  var dorm = !es(p0) ? 0 : ev.reduce(function(s, e){ return s + (e.a && e.p === p0 ? Math.max(0, dn(e.a.sortida) - dn(e.a.entrada)) || 0 : 0); }, 0), noCasa = dorm >= (P.length > 1 && es(P[P.length - 1]) ? 2 : 1);
  if (!noCasa) { if (es(p0)) ini = P.shift(); if (es(P[P.length - 1])) fi = P.pop(); }
  // a quina parada correspon cada sortida, arribada i entrada a l'allotjament (−1 = abans de la primera, P.length = la tornada a casa)
  ev.forEach(function(e){ e.i = !e.p ? null : e.p === ini ? -1 : e.p === fi ? P.length : P.indexOf(e.p); });
  var R = P.map(function(p, i){
    var fi = P[i + 1] ? P[i + 1].n1 : Infinity;
    var H = llista('allotjaments').filter(function(a){ var e = dn(a.entrada); return String(a.ciutat || '').trim().toLowerCase() === p.c.toLowerCase() && e != null && dn(a.sortida) != null && e >= p.n1 && e < fi; });
    var e = H.length ? Math.min.apply(null, H.map(function(a){ return dn(a.entrada); })) : p.n1, s = H.length ? Math.max.apply(null, H.map(function(a){ return dn(a.sortida); })) : p.n2;
    var nits = H.reduce(function(a, h){ return a + Math.max(0, dn(h.sortida) - dn(h.entrada)); }, 0);
    var dies = rangCurt(e, s);
    return { c: p.c, i: i, e: e, s: s, nits: nits, dies: dies, estada: nits ? nits + (nits === 1 ? ' nit' : ' nits') : 'En trànsit', H: H, n1: p.n1, n2: p.n2, h1: p.h1 }; });
  R.T = T; R.ev = ev; R.ini = ini; R.fi = fi; R.noCasa = noCasa; return R;
}
function curtDia(n){ var d = dd(n); return d.getUTCDate() + ' ' + MO[d.getUTCMonth()]; }
function rangCurt(a, b){ if (a == null) return ''; if (b == null || a === b) return curtDia(a); return dd(a).getUTCMonth() === dd(b).getUTCMonth() ? dd(a).getUTCDate() + ' – ' + curtDia(b) : curtDia(a) + ' – ' + curtDia(b); }
/* un full de calendari petit, amb el mes i el dia */
function full(n){ return '<span class="dx-dt" aria-hidden="true"><i>' + MO[dd(n).getUTCMonth()] + '</i><b>' + dd(n).getUTCDate() + '</b></span>'; }

/* amb què es va d'una parada a la següent */
var MODES = { avio: { n: 'Avió', ic: '✈️' }, tren: { n: 'Tren', ic: '🚆' }, carretera: { n: 'Carretera', ic: '🚌' }, vaixell: { n: 'Vaixell', ic: '⛴️' }, cap: { n: 'Sense transport apuntat', ic: '' } };
function modeDe(tipus){ var t = String(tipus || '').toLowerCase(); return /vol|avi/.test(t) ? 'avio' : /tren/.test(t) ? 'tren' : /vaixell|ferri|ferry|barca|llanxa/.test(t) ? 'vaixell' : 'carretera'; }

/* =================== UBICACIONS: cercador de llocs =================== */
/* quan s'escriu una ciutat, un poble o una adreça es proposen llocs reals (com el cercador d'un mapa).
   La ubicació triada es desa al viatge (llocs: nom → coordenades) i el mapa la fa servir tal qual. */
function llocDe(nom){ var L = (D && D.llocs) || {}; return L[String(nom || '').trim().toLowerCase()] || null; }
SERV.webLlocs = function(llista2){
  return VIATGE.canviar(function(S){ potEditarS(S); var L = S.llocs = S.llocs || {};
    (llista2 || []).slice(0, 20).forEach(function(x){ var k = String(x.clau || '').trim().toLowerCase().slice(0, 200), la = +x.lat, lo = +x.lon;
      if (!k || !(la >= -90 && la <= 90) || !(lo >= -180 && lo <= 180)) return;
      L[k] = { lat: Math.round(la * 1e5) / 1e5, lon: Math.round(lo * 1e5) / 1e5, nom: String(x.nom || '').slice(0, 160) }; if (x.en && pla(x.en) !== pla(k)) L[k].en = String(x.en).slice(0, 80); });   // en: com se'n diu en anglès, per buscar-hi busos i trens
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
/* Photon (OpenStreetMap) és gratuït i sense garanties: si en 5 segons no contesta, durant un minut no se li torna a preguntar i tot segueix sense ell */
var CERCA_CACHE = {}, PHO_KO = 0;
function cercaPhoton(q, prop){ q = String(q || '').trim(); if (q.length < 2) return Promise.resolve([]);
  var c = prop || centreViatge(), url = 'https://photon.komoot.io/api/?limit=8&lang=en&q=' + encodeURIComponent(q) + (c ? '&lat=' + c.lat.toFixed(3) + '&lon=' + c.lon.toFixed(3) + '&zoom=5&location_bias_scale=0.3' : '');
  if (CERCA_CACHE[url]) return Promise.resolve(CERCA_CACHE[url]);
  if (Date.now() < PHO_KO) return Promise.reject(new Error('Photon no contesta'));
  var ct = window.AbortController ? new AbortController() : null, tm = null;
  return Promise.race([fetch(url, ct ? { signal: ct.signal } : {}).then(function(r){ if (!r.ok) throw new Error('Photon ' + r.status); return r.json(); }), new Promise(function(ok, no){ tm = setTimeout(function(){ no(new Error('Photon no contesta')); if (ct) ct.abort(); }, 5000); })]).then(function(j){ clearTimeout(tm); return j; }, function(e){ clearTimeout(tm); if (navigator.onLine !== false) PHO_KO = Date.now() + 6e4; throw e; }).then(function(j){
    var vist = {}, out = (j.features || []).filter(function(f){ var p = f.properties || {}; return p.osm_key !== 'highway' || p.type === 'house'; }).map(function(f){ var p = f.properties || {}, t = TIPUS_LLOC[p.osm_value] || '';
      var adr = [p.street ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '', p.city && p.city !== p.name ? p.city : '', p.state && p.state !== p.name && p.state !== p.city ? p.state : '', p.country && p.country !== p.name ? p.country : ''].filter(Boolean);
      return { nom: p.name || adr[0] || q, sub: [t].concat(adr).filter(Boolean).join(', '), adreca: [p.name].concat(adr).filter(Boolean).join(', '), ciutat: p.city || p.county || '', tip: t, cc: String(p.countrycode || '').toUpperCase(), pais: p.country || '', reg: p.state || '',
        etiqueta: [p.name].concat(adr.slice(-2)).filter(Boolean).join(', '), pob: /^(place|boundary)$/.test(p.osm_key), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }; })
      .filter(function(x){ var k = x.adreca + '|' + Math.round(x.lat * 100) + Math.round(x.lon * 100); if (vist[k]) return false; vist[k] = 1; return true; });
    CERCA_CACHE[url] = out; return out; }); }
/* una adreça quan Photon no contesta: una sola pregunta a Nominatim, i només quan la persona ho demana (mentre s'escriu no ho permeten) */
function cercaNomina(q){ var p = GEOQ.then(function(){ return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=ca&q=' + encodeURIComponent(q)).then(function(r){ if (!r.ok) throw new Error('Nominatim ' + r.status); return r.json(); }); }).then(function(j){
    return (j || []).map(function(x){ var a = x.address || {}, ciu = a.city || a.town || a.village || a.municipality || a.county || '', car = a.road ? a.road + (a.house_number ? ' ' + a.house_number : '') : '', nom = x.name || car || String(x.display_name || q).split(',')[0], L = [car, ciu, a.state, a.country].filter(function(y, i, A){ return y && y !== nom && A.indexOf(y) === i; }), t = TIPUS_LLOC[x.type] || '';
      return { nom: nom, sub: [t].concat(L).filter(Boolean).join(', '), adreca: [nom].concat(L).join(', '), ciutat: ciu, tip: t, cc: String(a.country_code || '').toUpperCase(), pais: a.country || '', reg: a.state || '', etiqueta: [nom].concat(L.slice(-2)).join(', '), pob: /^(place|boundary)$/.test(x.category), lat: +x.lat, lon: +x.lon }; }); });
  GEOQ = p.catch(function(){}).then(function(){ return new Promise(function(ok){ setTimeout(ok, 1100); }); }); return p; }
/* llista de propostes sota un camp. mode 'ciutat' (el camp queda amb el nom) o 'adreca' (queda l'adreça sencera) */
function cercadorLloc(inp, mode, onTria){
  if (!inp || inp.dataset.cerca) return; inp.dataset.cerca = 1; inp.removeAttribute('list'); inp.setAttribute('autocomplete', 'off');
  var caixa = document.createElement('div'); caixa.className = 'sug'; caixa.hidden = true; caixa.setAttribute('role', 'listbox');
  var marca = document.createElement('small'); marca.className = 'loc-ok'; marca.hidden = true;
  inp.insertAdjacentElement('afterend', caixa); caixa.insertAdjacentElement('afterend', marca);
  var t = null, sel = -1, items = [], ultim = '';
  var posaMarca = function(){ var ll = inp._ll; marca.hidden = !ll || (mode === 'ciutat' && pla(ll.nom || '') === pla(inp.value)); if (ll) marca.innerHTML = ico('location_on') + '<span>' + esc(ll.nom || 'Ubicació triada') + '</span>'; };   // si diu el mateix que ja hi ha escrit, no cal
  if (mode === 'ciutat' && inp.value && llocDe(inp.value)) { inp._ll = llocDe(inp.value); posaMarca(); }
  var pinta = function(){
    caixa.hidden = !items.length;
    caixa.innerHTML = items.map(function(x, i){ return '<button type="button" role="option" class="sug-i' + (i === sel ? ' act' : '') + (x.busca ? ' sug-b' : '') + '" data-i="' + i + '"' + (x.res ? ' disabled' : '') + '><b>' + (x.busca ? ICO_LUPA : '') + esc(x.nom) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join(''); };
  var tria = function(x){ if (x.res) return;
    if (x.busca) { var q = inp.value.trim(); items = [{ res: 1, nom: 'Buscant…' }]; pinta(); cercaNomina(q).then(function(R){ if (inp.value.trim() !== q) return; items = R.length ? R : [{ res: 1, nom: 'No s’ha trobat', sub: 'Prova amb el carrer i la ciutat' }]; pinta(); }, function(){ if (inp.value.trim() === q) { items = [{ res: 1, nom: 'Ara no es pot buscar', sub: 'Pots deixar l’adreça escrita igualment' }]; pinta(); } }); return; }
    inp.value = mode === 'adreca' ? x.adreca : x.nom; inp._ll = x.lat != null ? { lat: x.lat, lon: x.lon, nom: x.etiqueta || x.sub, en: x.en } : llocDe(x.nom);
    items = []; pinta(); posaMarca(); ultim = inp.value; if (onTria) onTria(x); };
  inp.addEventListener('input', function(){
    if (inp.value === ultim) return; ultim = inp.value; inp._ll = null; posaMarca(); clearTimeout(t); sel = -1;
    var q = inp.value.trim(); if (q.length < 2) { items = []; pinta(); return; }
    var ja = mode === 'ciutat' ? ciutatsUsades().filter(function(c){ return c.toLowerCase().indexOf(q.toLowerCase()) === 0 && c.toLowerCase() !== q.toLowerCase(); }).slice(0, 3)
      .map(function(c){ var l = llocDe(c); return { nom: c, sub: 'Ja és al viatge' + (l && l.nom ? ' · ' + l.nom : ''), lat: l ? l.lat : null, lon: l ? l.lon : null, etiqueta: l && l.nom }; }) : [];
    items = ja; pinta();
    var posa = function(R){ if (inp.value.trim() !== q) return; inp._res = R; var J = ja.map(function(x){ return pla(x.nom); }), a = sel >= 0 && items[sel]; items = ja.concat(R.filter(function(x){ return J.indexOf(pla(x.nom)) < 0; })).slice(0, 8); sel = a ? items.map(function(x){ return pla(x.nom) + x.lat; }).indexOf(pla(a.nom) + a.lat) : -1; pinta(); };
    t = setTimeout(function(){ (mode === 'ciutat' ? cercaLloc(q, null, posa) : cercaPhoton(q)).then(posa).catch(function(){ if (mode !== 'ciutat' && inp.value.trim() === q && document.activeElement === inp) { sel = -1; items = [{ busca: 1, nom: 'Buscar «' + q + '»' }]; pinta(); } }); }, 240); });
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
      ['f_origen', 'f_desti', 't_origen', 't_desti', 'f_ciutat', 'f_adreca'].concat($$('.esc:not([hidden]) .esc-c input').map(function(x){ return x.id; })).forEach(function(id){ var e = $('#' + id); if (!e || !e.value.trim()) return;
        // escrit sense tocar cap proposta: si n'hi ha una que es diu igual, és aquella (així el mapa no l'ha de buscar cada cop)
        if (!e._ll && id !== 'f_adreca' && !llocDe(e.value)) { var x = (e._res || []).filter(function(r){ return (r.noms || [r.nom]).some(function(n){ return pla(n) === pla(e.value); }); })[0]; if (x) e._ll = { lat: x.lat, lon: x.lon, nom: x.etiqueta || x.sub, en: x.en }; }
        if (!e._ll) return;
        var cl = (id === 'f_adreca' ? '@' : '') + e.value.trim().toLowerCase(), v = llocDe(cl);
        if (!v || v.lat !== e._ll.lat || v.lon !== e._ll.lon) L.push({ clau: cl, lat: e._ll.lat, lon: e._ll.lon, nom: e._ll.nom, en: e._ll.en }); });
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
  var mostra = function(q){ return function(x){ if (!$('#l_q') || $('#l_q').value.trim() !== q) return; R = x;
      $('#l_res').innerHTML = R.length ? R.map(function(x, i){ return '<button type="button" class="sug-i" data-li="' + i + '"><b>' + esc(x.nom) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join('') : '<p class="hint" data-noinfo="1">No s’ha trobat res. Prova amb un altre nom o afegeix-hi el país.</p>'; }; },
    noVa = function(){ if ($('#l_res')) $('#l_res').innerHTML = '<p class="hint" data-noinfo="1">No s’ha pogut buscar. Comprova la connexió.</p>'; };
  /* «ara»: ho ha demanat la persona (en obrir-ho, amb Intro o amb el botó), i si Photon no va es pot preguntar a Nominatim */
  var busca = function(ara){ clearTimeout(t); var q = $('#l_q').value.trim(), posa = mostra(q); if (q.length < 2) { $('#l_res').innerHTML = ''; return; }
    if (!hotel) { cercaLloc(q, prop, posa).then(posa, noVa); return; }
    cercaPhoton(q, prop).then(function(x){ if (x.length || ara !== true) return posa(x); return cercaNomina(q).then(posa); }).catch(function(){ if (ara === true) return cercaNomina(q).then(posa).catch(noVa); if ($('#l_q') && $('#l_q').value.trim() === q) $('#l_res').innerHTML = '<button type="button" class="sug-i sug-b" data-lb="1"><b>' + ICO_LUPA + 'Buscar «' + esc(q) + '»</b></button>'; }); };
  $('#l_q').oninput = function(){ clearTimeout(t); t = setTimeout(busca, 280); }; $('#l_q').onkeydown = function(e){ if (e.key === 'Enter') { e.preventDefault(); busca(true); } };
  $('#l_res').onclick = function(e){ if (e.target.closest('[data-lb]')) { $('#l_res').innerHTML = '<p class="hint" data-noinfo="1">Buscant…</p>'; busca(true); return; } var b = e.target.closest('[data-li]'); if (!b) return; var x = R[+b.dataset.li];
    desarAmb(call('webLlocs', [{ clau: clau, lat: x.lat, lon: x.lon, nom: x.etiqueta || x.sub, en: x.en }]), nom + ': ubicació desada').catch(function(){}); };
  busca(true); setTimeout(function(){ var q = $('#l_q'); if (q) { q.focus(); q.select(); } }, 30);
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
  'Calendari': 'Cada fila és una setmana i cada foto, un lloc on dormiu. Els trajectes són els bitllets petits del dia que surten, amb les inicials d’on sortiu i d’on arribeu i l’hora. Si hi passeu la nit, ocupen el lloc d’aquella nit, de color de nit.<br><br><b>Toca un dia</b> per veure’n el pla i afegir-hi coses. Si toques <b>un bitllet, un allotjament o una activitat</b>, s’obre només aquella reserva. Els graus i les gotes són el que hi sol fer aquells mateixos dies (mitjana de 5 anys): 7/10 vol dir que hi plou 7 de cada 10 dies. Quan faltin menys de 15 dies, la previsió. Ho dona <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.<br><br>Amb <b>Què fer</b>, una IA us proposa coses per veure en aquell lloc.',
  'Itinerari': 'La ruta sencera, parada per parada i amb els mateixos números que el mapa: on dormiu, què hi feu i com aneu d’un lloc a l’altre.<br><br>A dalt teniu tot el viatge d’una ullada: el cercle verd vol dir que ja hi teniu on dormir i, a ratlles, el que encara falta. Toca una parada per anar-hi.<br><br><b>Toca qualsevol fila</b> per veure’n el localitzador, els bitllets i les notes, o per editar-la. Les caixes a ratlles són el que encara falta: tocant-les busqueu idees o preus.<br><br><b>Toca la foto d’un lloc</b> per buscar què fer-hi o veure’l al mapa.<br><br>Els diners són a «Despeses»: si en una reserva hi ha gent que encara ha de pagar, surt en taronja i t’hi porta.<br><br>A la foto de cada lloc hi ha els graus de dia i, amb la gota, quants dies de cada 10 hi sol ploure en aquelles dates (mitjana de 5 anys; quan faltin menys de 15 dies, la previsió).<br><br>Les fotos són de Wikimedia Commons i el temps, d’<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.',
  'Despeses': 'Tot el que costa el viatge. Toca una despesa per veure qui ha pagat, marcar un pagament o editar-la.<br><br>Sempre hi ha algú que avança els diners. La resta li torna la seva part de dues maneres:<br><b>Ara</b>: cadascú li paga i ho marca (i, si vol, hi penja el comprovant). És el normal en hotels i vols.<br><b>Al final del viatge</b>: queda apuntat i es passen comptes al final. És el normal en menjars, taxis i compres.<br><br>Cada cercle és una persona: <b>taronja</b> si ha de pagar ara, <b>blau</b> si ho farà al final i <b>verd</b> si ja ha pagat o és qui ha avançat els diners.<br><br>A <b>Qui deu a qui</b> hi ha tot el que falta per pagar.<br><br>Una reserva que es cancel·la queda a baix de tot, a <b>Cancel·lades</b>, amb el que s’ha de tornar. Es pot recuperar.<br><br>Quan algú ja ha pagat, només el <b>propietari</b> pot desfer el pagament, cancel·lar la reserva o eliminar-la.<br><br>Un vol, un tren o un bus entre ciutats s’afegeix com a reserva, i així surt al calendari i al mapa. Un taxi o un tuk-tuk per la ciutat, com a «Taxis i desplaçaments».',
  'Per pagar ara': 'Les parts que cadascú encara ha de tornar a qui va avançar els diners. Toca la persona quan hagi fet el bizum o la transferència. Si voleu, hi podeu penjar el comprovant. Si una persona en deu més d’una a la mateixa, es paguen totes juntes.',
  'Al final del viatge': 'Les despeses apuntades per passar comptes al final (menjars, taxis, compres…). En lloc de tornar-les una per una, la web calcula els mínims pagaments perquè tothom quedi en paus. Canvia sol cada cop que s’apunta una despesa. Toca la persona quan ho hagi pagat.',
  'Resum': '<b>El viatge</b>: els països, el que encara falta, què heu de fer abans de marxar i quan, i el que cal saber de cada lloc.<br><br><b>Els diners</b>: quant costa a cadascú i en què se’n va.<br><br>A dalt hi ha el més important; toca una fila per veure’n el detall. Surt sol del que hi ha apuntat al viatge i, amb <b>Excel</b>, us ho baixeu tot.',
  'Què falta': 'El que encara no està reservat, el que se solapa i el que queda per pagar. Toca una fila per arreglar-ho.<br><br>Els anells diuen quina part de les nits i dels trajectes ja està reservada, i quina part dels diners ja us heu passat.',
  'Abans de marxar': 'Què ha de fer cadascú i quan, segons els països on aneu, i les dates de les vostres reserves.<br><br>Toca el cercle quan ho hagis fet. Les marques es guarden només en aquest dispositiu: cadascú té les seves.',
  'Durant el viatge': 'El que encara us queda per fer. Toca el cercle quan ho hagis fet: la marca es guarda només en aquest dispositiu.',
  'Cada país': 'Toca una casella per veure’n el detall.<br><br>Els visats surten de Passport Index; la salut, del CDC i del Ministeri d’Exteriors; els endolls i les emergències, de la Viquipèdia. Revisat el desembre del 2026.<br><br><b>Les normes canvien</b>: abans de marxar, mireu sempre la web oficial.',
  'El temps que hi farà': 'La temperatura de nit i de dia, i quants dies de cada 10 hi plou, en aquelles mateixes dates (mitjana dels últims 5 anys). Ho dona <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.',
  'La maleta': 'El que us farà falta segons el temps que hi farà, els endolls i els països on aneu. Marca el que ja hi tens: es guarda només en aquest dispositiu.',
  'En què se’n va': 'El que costa el viatge a cada persona, de mitjana, i en què se’n va. Toca una cara per veure el cost real d’aquella persona, i un tipus de despesa per veure’l al cercle.',
  'Despesa per dia i persona': 'El que costa cada dia, de mitjana, a cada persona. L’allotjament es reparteix entre les nits i els transports compten el dia que surten (amb «Sense transports» els amagues, perquè els vols fan pujar molt la barra). Toca un dia per veure’n el detall.',
  'Comptes de cada persona': '<b>Li costa</b>: la seva part de totes les despeses. <b>Ha pagat</b>: els diners que ha posat (també les reserves que paga ell), descomptant els que ja li han tornat. <b>Saldo</b>: el que encara ha de pagar o el que li han de tornar. Toca una persona per veure a qui.',
  'Cost per nit i persona a cada lloc': 'El preu de l’allotjament dividit entre les nits i les persones que hi dormen. Va bé per veure quins llocs han sortit més cars.',
  'Import de les activitats': 'El preu per persona de cada activitat reservada.',
  'Idees': 'Una IA gratuïta proposa rutes per omplir el que encara falta, i la web en busca els preus de debò per a les vostres dates i per a tots: vols a Kiwi.com, busos, trens i ferris a 12Go, i on dormir a trivago (que compara Booking, Trip.com, Agoda, Airbnb…).<br><br>Toca un pas per veure totes les opcions i triar-ne una altra. El que porta ≈ és aproximat.<br><br>Si en poses una a l’itinerari queda com a «per reservar», amb l’enllaç, i no compta als diners fins que hi apunteu la reserva.<br><br>Només s’hi envia la ruta (llocs i dates) i quants sou: cap nom, cap reserva i cap adreça.',
  'On dormir': 'Preus reals d’ara mateix, per a les vostres dates i per a tots. Els busca trivago, que compara Booking, Trip.com, Agoda, Airbnb i més.<br><br>El preu gran és per persona i nit. «Qualitat-preu» té en compte el preu, la nota i si queda lluny del centre.<br><br>Toca’n un per obrir la web on s’ha trobat. En tornar, pots apuntar que ja està reservat o desar-lo a l’itinerari com a «per reservar».',
  'Com anar-hi': 'Preus reals d’ara mateix: els vols, de Kiwi.com, i els busos, trens i ferris, de 12Go. Els vols es miren com a molt per a 9 persones, que és el màxim que deixen.<br><br>«Recomanats» té en compte el preu, les hores, les escales i no haver de matinar gaire. Toca’n un per obrir la web on es compra. En tornar, pots apuntar que ja el teniu o desar-lo a l’itinerari com a «per reservar».',
  'Notes i documents': 'Informació útil per a tothom: l’assegurança, telèfons, adreces, enllaços… Hi pots adjuntar PDF o fotos. Tot es desa xifrat amb la contrasenya del viatge.',
  'Quan paga la resta': '<b>Ara</b>: cadascú torna la seva part a qui ho ha pagat i ho marca. Si vol, hi pot penjar el comprovant. Va bé per a hotels i vols.<br><b>Al final del viatge</b>: ningú paga res encara; es descompta quan passeu comptes. Va bé per a menjars, taxis i compres.<br><br>Ho pots canviar sempre que vulguis: els pagaments ja fets no es perden.',
  'Arxius': 'Bitllets, confirmacions, factures… en PDF o foto. Es desen xifrats i tothom del viatge els pot obrir.<br><br>D’un bitllet, si a internet no hi és, també se n’aprofita el logo de la companyia. Es retalla aquí, al teu dispositiu.',
  'Tornada': 'Si el bitllet inclou la tornada, posa-la aquí i sortirà també al calendari, a l’itinerari i al mapa.',
  'Entre qui es reparteix': 'Toca els noms per treure o posar gent. Amb «A parts iguals» l’import es divideix igual entre els marcats; amb «Imports concrets» poses quant li toca a cadascú (per exemple, si cadascú ha menjat una cosa diferent).',
  'A qui': 'Apunta els diners que una persona torna a una altra. Els comptes es tornen a calcular sols.'
};
function ajudesTitols(arrel){
  $$('h2, h3', arrel).forEach(function(h){ if (h.querySelector('.ibtn') || h.closest('#informe,.tj')) return;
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
  var cats = catsTot().map(function(x){ return { c: x, v: catVal(x) }; }).filter(function(x){ return x.v > 0; }).sort(function(a, b){ return b.v - a.v; });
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
  var base = monedaBase(), CN = cancellades().map(function(x){ return { k: x.k, v: x.o, o: SV.ambCost(x.o), n: dataDe(x.k, x.o) }; });   // les cancel·lades, amb el que ha costat cancel·lar-les
  ws = full('Despeses', '#0E8C7A'); titol(ws, 'Totes les despeses', 'Ara: cadascú paga la seva part a qui ho ha avançat. Al final: queda apuntat i es passa comptes al final del viatge.');
  taula(ws, 4, [{ t: 'Data', f: FMTD, a: 12 }, { t: 'Tipus', a: 22 }, { t: 'Què', a: 34, w: 1 }, { t: 'Qui ho paga', a: 18 }, { t: 'Entre', a: 28, w: 1 }, { t: 'Persones', n: 1, a: 10 }, { t: 'Import original', n: 1, f: '#,##0.00', a: 14 }, { t: 'Moneda', a: 9 },
    { t: 'Import', n: 1, f: FMT, a: 14 }, { t: 'Per persona', n: 1, f: FMT, a: 14 }, { t: 'Quan paga la resta', a: 14 }, { t: 'Parts pagades', a: 14 }, { t: 'Falta per pagar', n: 1, f: FMT, a: 14 }, { t: 'La reserva', a: 30 }],
    (TOTS.length || CN.length ? TOTS.map(function(x){ var o = x.o, k = x.k, t = tipusInfo(k, o), P = partsDe(k, o), F = P.filter(function(p){ return !p.fet; }), gent = gentDe(k, o), cad = cadascu(k, o), fi = alFinal(k, o), fora = k === 'despeses' && o.moneda !== base, nF = {}; F.forEach(function(p){ nF[p.de] = 1; });
      return [dataXL(x.n), { v: t.n, color: t.c, bold: true }, titolDe(k, o), pagadorsDe(k, o).join(' i '), gent.length === M.length ? 'Tothom' : gent.join(', '), gent.length || null, fora ? o.quant : null, fora ? o.moneda : '', importDe(k, o) || null, cad != null ? cad : gent.length ? 'diferent' : null,
        P.length ? (fi ? 'Al final' : 'Ara') : '', P.length && !fi ? (gent.length - Object.keys(nF).length) + ' de ' + gent.length : '', F.length && !fi ? { v: suma(F, function(p){ return p.q; }), color: '#B86E00', bold: true } : null, k === 'despeses' ? '' : { v: textReserva(o), color: resPendent(o) ? '#8A5300' : '#1F7A4A' }]; })
        .concat(CN.map(function(x){ var gent = gentDe(x.k, x.v), t = tipusInfo(x.k, x.v), v = totalItem(x.o), fi = alFinal(x.k, x.v), P = partsCanc(x.k, x.v), cad = v ? cadascu(x.k, x.o) : null;
          return [dataXL(x.n), { v: t.n, color: t.c, bold: true }, titolDe(x.k, x.v) + ' (cancel·lada)', pagadorsDe(x.k, x.v).join(' i '), gent.length === M.length ? 'Tothom' : gent.join(', '), gent.length || null, null, '', v || null, v ? cad != null ? cad : 'diferent' : null, P.length ? fi ? 'Al final' : 'Ara' : '', '', P.length && !fi ? { v: suma(P, function(p){ return p.q; }), color: '#B86E00', bold: true } : null, { v: 'Cancel·lada el ' + fdC(dn(x.v.cancellada.data)), color: '#5E6B7E' }]; }))
      : [[null, '', 'Encara no n’hi ha cap']]).concat([tot(['TOTAL', '', '', '', '', null, null, '', total, total / nM, '', '', suma(X.ara, function(d){ return d.q; }) || null, ''])]), { color: '#0E8C7A' });

  // ---------- 4. Per persona: què li toca a cadascú de cada despesa i si ja ho ha pagat
  ws = full('Per persona', '#2E8B57'); titol(ws, 'La part de cadascú', 'Verd: ja ho ha pagat · Taronja: ho ha de pagar ara · Blau: ho ha avançat per a tothom · Gris: es descompta al final · Buit: no hi participa.');
  taula(ws, 4, [{ t: 'Data', f: FMTD, a: 12 }, { t: 'Què', a: 34, w: 1 }, { t: 'Import', n: 1, f: FMT, a: 14 }].concat(M.map(function(m){ return { t: m, n: 1, f: FMT, a: Math.max(13, m.length + 4) }; })),
    TOTS.map(function(x){ var o = x.o, k = x.k, P = partsDe(k, o).filter(function(p){ return !p.dif; }), pg = pagadorsDe(k, o), gent = gentDe(k, o);
      var seva = function(m){ if (k === 'despeses') return partEur(o, m); var rr = (o.reserves || []).filter(function(z){ return partics(z).indexOf(m) >= 0; })[0]; return rr ? quota(o, rr) : 0; };
      return [dataXL(x.n), titolDe(k, o), importDe(k, o) || null].concat(M.map(function(m){ if (gent.indexOf(m) < 0) return null; var p = P.filter(function(z){ return z.de === m; })[0], v = seva(m);
        return pg.indexOf(m) >= 0 ? { v: v, fill: '#DCEBFA', color: '#1D4F8A', bold: true } : !p ? { v: v } : p.fet ? { v: v, fill: '#DDF1E5', color: '#1F7A4A', bold: true } : alFinal(k, o) ? { v: v, fill: '#EEF1F6', color: '#3B4A63' } : { v: v, fill: '#FFF0D9', color: '#8A5300', bold: true }; })); })
      .concat(CN.filter(function(x){ return totalItem(x.o) > .004; }).map(function(x){ return [dataXL(x.n), titolDe(x.k, x.v) + ' (cancel·lada)', totalItem(x.o)].concat(M.map(function(m){ var rr = x.o.reserves.filter(function(z){ return partics(z).indexOf(m) >= 0; })[0]; return rr ? { v: quota(x.o, rr) } : null; })); }))
      .concat([tot(['', 'Li costa', total].concat(M.map(function(m){ return CP[m].cost; }))), tot(['', 'Ha pagat fins ara', null].concat(M.map(function(m){ return CP[m].pagat; }))), tot(['', 'Saldo (+ li deuen, − deu)', null].concat(M.map(function(m){ return verd(CP[m].saldo); })))]), { color: '#2E8B57', filtre: false });
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 4, showGridLines: false }];

  // ---------- 5. Detalls de les reserves
  var RES = TOTS.filter(function(x){ return x.k !== 'despeses'; });
  if (RES.length) { ws = full('Reserves', '#E58E1A'); titol(ws, 'Detalls de les reserves', 'Una fila per reserva (si la van fer dues persones, surt una fila per a cadascuna).');
    var filesR = []; RES.forEach(function(x){ var o = x.o, k = x.k, fi = k === 'transports' ? dn(o.dataArribada) : k === 'allotjaments' ? dn(o.sortida) : null;
      (o.reserves && o.reserves.length ? o.reserves : [{}]).forEach(function(rr){
        filesR.push([{ v: k === 'transports' ? o.tipus || 'Transport' : k === 'allotjaments' ? o.tipus || 'Allotjament' : 'Activitat', bold: true }, titolDe(k, o) + (k === 'allotjaments' && o.ciutat ? ', ' + o.ciutat : ''), k === 'transports' ? [o.companyia, o.num, textEscales({ t: o })].filter(Boolean).join(' · ') : [habit(o), inclou(o)].filter(Boolean).join(' · '), dataXL(x.n), dataXL(fi),
          k === 'allotjaments' && x.n != null && fi != null ? fi - x.n : null, o.tornada && o.tornada.activa ? 'Sí' : '', rr.pagador || '', num(rr.preu) || null, dataXL(dn(rr.dataPagament)), rr.pagada ? { v: 'Sí', color: '#1F7A4A', bold: true } : 'No', o.plataforma || '', rr.localitzador || '', rr.pin || '', o.adreca || '', o.telefon || '', o.notes || '']); }); });
    taula(ws, 4, [{ t: 'Tipus', a: 14 }, { t: 'Què', a: 32 }, { t: 'Detall', a: 24, w: 1 }, { t: 'Inici', f: FMTD, a: 12 }, { t: 'Fi / arribada', f: FMTD, a: 13 }, { t: 'Nits', n: 1, a: 7 }, { t: 'Anada i tornada', c: 1, a: 10, w: 1 }, { t: 'Qui la paga', a: 14 }, { t: 'Import', n: 1, f: FMT }, { t: 'Es pot pagar fins', f: FMTD, a: 13 }, { t: 'Pagada', c: 1, a: 9 },
      { t: 'Plataforma', a: 16 }, { t: 'Localitzador', a: 16 }, { t: 'PIN', a: 10 }, { t: 'Adreça', a: 34, w: 1 }, { t: 'Telèfon', a: 16 }, { t: 'Notes', a: 40, w: 1 }], filesR, { color: '#C9780F' });
    ws.getRow(4).height = 30; }

  // les cancel·lades, amb el que valien i el que falta per tornar
  if (CN.length) { ws = full('Cancel·lades', '#7D8896'); titol(ws, 'Reserves cancel·lades', 'El que valien, el que ha costat cancel·lar-les i el que encara s’ha de tornar entre vosaltres.');
    taula(ws, 4, [{ t: 'Què', a: 34, w: 1 }, { t: 'Era el', f: FMTD, a: 12 }, { t: 'Cancel·lada el', f: FMTD, a: 14 }, { t: 'Qui la pagava', a: 18 }, { t: 'Valia', n: 1, f: FMT, a: 14 }, { t: 'Ha costat cancel·lar-la', n: 1, f: FMT, a: 16 }, { t: 'Plataforma', a: 16 }, { t: 'Localitzador', a: 18 }, { t: 'Falta per tornar o pagar', a: 60, w: 1 }],
      CN.map(function(x){ return [{ v: titolDe(x.k, x.v) + (x.k === 'allotjaments' && x.v.ciutat ? ', ' + x.v.ciutat : ''), bold: true }, dataXL(x.n), dataXL(dn(x.v.cancellada.data)), pagadorsDe(x.k, x.v).join(' i '), totalItem(x.v) || null, totalItem(x.o) || null, x.v.plataforma || '', locs(x.v) || '', partsCanc(x.k, x.v).map(function(p){ return p.de + (p.torna ? ' torna ' : ' paga ') + eur(p.q) + ' a ' + p.a; }).join('; ')]; }), { color: '#5E6B7E' }); ws.getRow(4).height = 30; }

  // ---------- 6. Diners que ja s'han pagat entre vosaltres
  if (X.fets.length) { ws = full('Ja pagat', '#2E8B57'); titol(ws, 'Diners que ja s’han pagat entre vosaltres', 'De qui a qui i de què.');
    taula(ws, 4, [{ t: 'Data', f: FMTD, a: 12 }, { t: 'Qui', a: 18 }, { t: 'A qui', a: 18 }, { t: 'Import', n: 1, f: FMT, a: 14 }, { t: 'De què', a: 44, w: 1 }, { t: 'Comprovant', c: 1, a: 12 }],
      X.fets.slice().sort(function(a, b){ return (a.n || 0) - (b.n || 0); }).map(function(d){ return [dataXL(d.n), d.de, d.a, d.q, d.liq ? 'Comptes del final' : titolDe(d.k, d.o) + (d.p.dif ? ' (diferència entre reserves)' : '') + (d.o.cancellada ? d.p.torna ? ' (cancel·lada, diners tornats)' : ' (cancel·lada)' : ''), (d.liq ? (d.liq.arxius || []).length : d.p.comp) ? 'Sí' : '']; }), { color: '#2E8B57' }); }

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
  T.forEach(function(l){ ev.push([l.d0, hm(l.h0), l.h0 || '', l.t.tipus || 'Transport', l.o + ' → ' + l.de, [l.t.pla ? 'per reservar' : '', l.t.companyia, l.num, textEscales(l), l.h1 ? 'arriba ' + (l.d1 > l.d0 ? fdC(l.d1) + ' ' : '') + l.h1 : '', duraT(l) ? 'dura ' + duraT(l) : '', locs(l.t) ? 'loc. ' + locs(l.t) : '', l.torn ? '' : textMes(l.t)].filter(Boolean).join(' · ')]); });
  lloguers().forEach(function(t){ diesLloguer(t).forEach(function(n, i){ aLloguer(n).forEach(function(x){ if (x.t === t && !!x.fi === !!i) ev.push([n, x.h, x.hora, nomTipus(t.tipus), x.tit, x.s.concat(i ? [] : [textMes(t), locs(t) ? 'loc. ' + locs(t) : '']).filter(Boolean).join(' · ')]); }); }); });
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
  p.t = setTimeout(function(){ if (PANT !== p) return; p.e.classList.add('fet'); p.e.querySelector('b').textContent = p.msg || 'Desat'; p.t = setTimeout(function(){ if (PANT === p) treuPantalla(true); }, Math.max(850, 42 * (p.msg || '').length)); }, Math.max(0, 650 - (Date.now() - p.t0))); }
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
/* els viatges d'abans tenien «Taxi / Grab» (ara va a les despeses, a «Taxis i desplaçaments») i «Moto»: es posen al dia en llegir-los */
function nomT(t){ return /^moto$/i.test(String(t || '').trim()) ? 'Moto de lloguer' : t; }
function tipusT(S){ var L = (((S || D || {}).config || {}).tipusT); if (!Array.isArray(L) || !L.length) return VW.TIPUS_T_DEF;
  return L.filter(function(x, i){ return x.n !== 'Taxi / Grab' && !(x.n === 'Moto' && L.some(function(y){ return y.n === 'Moto de lloguer'; })); }).map(function(x){ return x.n === 'Moto' ? Object.assign({}, x, { n: 'Moto de lloguer' }) : x; }); }
function tipusA(S){ var L = (((S || D || {}).config || {}).tipusA); return Array.isArray(L) && L.length ? L : VW.TIPUS_A_DEF; }
function tipusDe(L, t){ t = String(t || '').trim().toLowerCase(); return L.filter(function(x){ return x.n.toLowerCase() === t; })[0] || null; }
var tIconAnt = tIcon; tIcon = function(t){ var x = D && tipusDe(tipusT(), nomT(t)); return x ? x.ic : tIconAnt(t); };
var modeDeAnt = modeDe; modeDe = function(t){ var x = D && tipusDe(tipusT(), nomT(t)); return x && MODES[x.m] ? x.m : modeDeAnt(t); };
function aIcon(t){ var x = D && tipusDe(tipusA(), t); return x ? x.ic : '🏨'; }
/* les opcions del desplegable «Tipus» (si una reserva vella en té un que ja no hi és, també hi surt) */
function nomsTipus(k, actual){ if (k === 'T') actual = nomT(actual); var L = (k === 'A' ? tipusA() : tipusT()).map(function(x){ return x.n; });
  if (actual && !L.some(function(n){ return n.toLowerCase() === String(actual).toLowerCase(); })) L.push(actual); return L; }
var CLAUS_T = {
  subtipus: { t: 'Tipus de despesa', d: 'Són els que es poden triar en apuntar un menjar, un taxi, una excursió…', ph: 'P. ex. Bugaderia',
    llista: function(){ return subsG().map(function(c){ return { k: c.sub, n: c.n, ic: c.ic }; }); },
    usos: function(S){ var u = {}; (S.despeses || []).forEach(function(g){ if (g.tipus !== 'liquidacio') { var k = SUB_VELL[g.categoria] || g.categoria; u[k] = (u[k] || 0) + 1; } }); return u; } },
  tipusT: { t: 'Tipus de transport', d: 'Surten al desplegable «Tipus» dels transports. Cada un es dibuixa al mapa segons com es mou.', ph: 'P. ex. Llanxa',
    llista: function(){ return tipusT().map(function(x){ return { k: x.n.toLowerCase(), n: x.n, ic: x.ic, m: x.m }; }); },
    usos: function(S){ var u = {}; (S.transports || []).forEach(function(o){ var k = String(nomT(o.tipus) || '').trim().toLowerCase(); if (k) u[k] = (u[k] || 0) + 1; }); return u; } },
  tipusA: { t: 'Tipus d’allotjament', d: 'Surten al desplegable «Tipus» dels allotjaments, i cada un amb la seva icona al calendari, l’itinerari i el mapa.', ph: 'P. ex. Ryokan',
    llista: function(){ return tipusA().map(function(x){ return { k: x.n.toLowerCase(), n: x.n, ic: x.ic }; }); },
    usos: function(S){ var u = {}; (S.allotjaments || []).forEach(function(o){ var k = String(o.tipus || '').trim().toLowerCase(); if (k) u[k] = (u[k] || 0) + 1; }); return u; } } };
var MODES_SEL = [['carretera', 'Per carretera'], ['avio', 'En avió'], ['tren', 'En tren'], ['vaixell', 'En vaixell']];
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
      return '<span class="pchip' + (clau === 'tipusT' ? ' m-' + modeDe(c.n) : '') + '"' + (clau === 'subtipus' ? ' style="--mc:' + ((subsG().filter(function(x){ return x.sub === c.k; })[0] || {}).c || '#5E6B7E') + '"' : '') + '>' + icE(c.ic) + '<span>' + esc(c.n) + '</span>' + (u[c.k] ? ' <small class="hint" title="Es fa servir">(' + u[c.k] + ')</small>' : ' <button type="button" class="xs" data-treu="' + esc(c.k) + '" aria-label="Treure ' + esc(c.n) + '">✕</button>') + '</span>'; }).join(''); };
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
}
/* la configuració, ordenada en grups desplegables (es recorda quins tens oberts) */
var CFG_GRUPS = [
  { k: 'gen', c: '#E58E1A', ic: '🧳', t: 'El viatge', d: 'Nom, dates i foto de portada', s: ['Viatge', 'Foto de portada'] },
  { k: 'grup', c: '#0E8C7A', ic: '👥', t: 'Persones del grup', d: 'Canviar noms, afegir o treure gent', s: ['Persones del grup'] },
  { k: 'pag', c: '#2E8B57', ic: '💶', t: 'Pagaments', d: 'Moneda, comprovants i qui edita', s: ['Opcions del viatge'] },
  { k: 'pap', c: '#5E6B7E', ic: '🗑️', t: 'Paperera', d: function(){ return papDesc(); }, s: ['Paperera'] },
  { k: 'desp', c: '#C8364F', ic: '🍜', t: 'Tipus de despesa', d: 'Menjar, taxis, entrades, compres…', s: ['Tipus de despesa'] },
  { k: 'tt', c: '#3B6FD1', ic: '✈️', t: 'Tipus de transport', d: 'Vol, bus, tren, vaixell…', s: ['Tipus de transport'] },
  { k: 'ta', c: '#0E8C7A', ic: '🏨', t: 'Tipus d’allotjament', d: 'Hotel, hostal, apartament…', s: ['Tipus d’allotjament'] },
  { k: 'plat', c: '#C8364F', ic: '🔖', t: 'Plataformes de reserva', d: 'Booking, Airbnb, 12Go…', s: ['Plataformes'] },
  { k: 'cal', c: '#8A4FD6', ic: '🎨', t: 'Colors dels llocs', d: 'Els del calendari, el mapa i els gràfics', s: ['Colors'] },
  { k: 'acces', c: '#C9A227', ic: '🔒', t: 'Accés i seguretat', d: 'Contrasenya, mode propietari i aquest dispositiu', s: ['Contrasenya', 'Propietari', 'Aquest dispositiu'] },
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
    d.innerHTML = '<summary><span class="cg-ic" style="--c:' + (g.c || '#0E8C7A') + '" aria-hidden="true">' + icE(g.ic) + '</span><span class="cg-t"><b>' + esc(g.t) + '</b><small>' + esc(typeof g.d === 'function' ? g.d() : g.d) + '</small></span>' + CHEV + '</summary><div class="cg-cos"></div>';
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
new MutationObserver(function(){ var sh = document.querySelector('#modal .sheet[aria-label="Configuració"]'); if (sh) { seccionsTipus(sh); seccioPaperera(sh); ordenarConfig(sh); } else CFG_OBERTS = {}; /* en tornar a entrar, tot tancat */ }).observe($('#modal'), { childList: true, subtree: true });

/* =================== ZOOM AMB DOS DITS =================== */
/* la pàgina sencera no fa zoom (si no, també s'amplien les barres de dalt i de baix) */
(function(){
  // Safari de l'iPhone no fa cas de «user-scalable=no»: s'atura el gest de pessigar a mà (menys al mapa, que té el seu zoom).
  // Si la pàgina ja estava ampliada, sí que es deixa pessigar, perquè es pugui tornar a la mida normal.
  var lliure = function(e){ var vv = window.visualViewport; return (vv && vv.scale > 1.01) || (e.target && e.target.closest && e.target.closest('.maplibregl-map')); };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function(t){ document.addEventListener(t, function(e){ if (!lliure(e)) e.preventDefault(); }, { passive: false }); });
  document.addEventListener('touchmove', function(e){ if (e.touches.length > 1 && !lliure(e)) e.preventDefault(); }, { passive: false });
})();

/* amb un enllaç preparat, tornar a posar una reserva que s'ha esborrat */
if (/[?&]recupera=[\w,-]+/.test(location.search)) (function(){ var s = document.createElement('script'); s.src = 'js/recuperar.js?v=' + VW_VERSIO; document.head.appendChild(s); })();

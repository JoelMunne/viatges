/* Seccions noves del viatge: Avui, Despeses en destí, Tasques, Notes, el mapa de la ruta (a l'Itinerari)
   i el resum en PDF. Les dades van, com tota la resta, xifrades dins de l'estat del viatge. */

/* =================== «servidor»: desar despeses, tasques i notes =================== */
var PREF2 = { despeses: 'G', tasques: 'K', notes: 'N' };
function nouId2(S, k){ var p = PREF2[k]; S.seq = S.seq || {};
  var mx = Math.max.apply(null, [S.seq[p] || 0].concat((S[k] || []).map(function(x){ return parseInt(String(x.id).slice(1), 10) || 0; })));
  S.seq[p] = mx + 1; return p + (mx + 1); }
function element2(S, k, id){ var o = (S[k] || []).filter(function(x){ return x.id === id; })[0]; if (!o) throw new Error('Ja no existeix. Torna a carregar la pàgina.'); return o; }
var CODI_BASE = { '€': 'EUR', '$': 'USD', '£': 'GBP', 'CHF': 'CHF' };
function monedaBase(S){ var o = ((S || D || {}).config || {}).opcions || {}; return CODI_BASE[o.moneda || '€'] || 'EUR'; }
var CATS_G = [['menjar', '🍜', 'Menjar i beure'], ['transport', '🛺', 'Transport'], ['entrades', '🎟️', 'Entrades i activitats'], ['allotjament', '🏨', 'Allotjament'], ['compres', '🛍️', 'Compres'], ['altres', '💸', 'Altres']];

SERV.webDespesa = function(o){
  return VIATGE.canviar(function(S){
    var M = S.config.membres || [], L = S.despeses = S.despeses || [], base = monedaBase(S);
    var q = Math.round((parseFloat(o.quant) || 0) * 100) / 100; if (!(q > 0)) throw new Error('Posa l’import.');
    var mon = String(o.moneda || base).toUpperCase(); if (!/^[A-Z]{3}$/.test(mon)) throw new Error('Moneda incorrecta.');
    var canvi = mon === base ? 1 : parseFloat(o.canvi); if (!(canvi > 0)) throw new Error('Posa el canvi: quants ' + mon + ' fan 1 ' + base + '.');
    if (M.indexOf(o.pagador) < 0) throw new Error(o.tipus === 'liquidacio' ? 'Tria qui torna els diners.' : 'Tria qui ha pagat.');
    var entre = (o.entre || []).filter(function(m, i, a){ return M.indexOf(m) >= 0 && a.indexOf(m) === i; });
    var tipus = o.tipus === 'liquidacio' ? 'liquidacio' : 'despesa';
    if (tipus === 'liquidacio') { if (entre.length !== 1 || entre[0] === o.pagador) throw new Error('Tria a qui es tornen els diners.'); }
    else { if (!String(o.concepte || '').trim()) throw new Error('Posa què és (sopar, taxi, entrades…).'); if (!entre.length) throw new Error('Tria entre qui es reparteix.'); }
    var nou = { tipus: tipus, data: /^\d{4}-\d{2}-\d{2}$/.test(o.data || '') ? o.data : SV.avui(), concepte: String(o.concepte || '').trim().slice(0, 120),
      categoria: CATS_G.some(function(c){ return c[0] === o.categoria; }) ? o.categoria : 'altres',
      quant: q, moneda: mon, canvi: canvi, eur: Math.round(q / canvi * 100) / 100, pagador: o.pagador, entre: entre };
    if (o.id) { var v = element2(S, 'despeses', o.id); nou.id = v.id; nou.creat = v.creat; L[L.indexOf(v)] = nou; }
    else { nou.id = nouId2(S, 'despeses'); nou.creat = new Date().toISOString(); L.push(nou); }
    if (mon !== base) { S.config.canvis = S.config.canvis || {}; S.config.canvis[mon] = canvi; }
  }).then(function(){ return SV.copia(VIATGE.estat); });
};
SERV.webEliminarDespesa = function(id){ return VIATGE.canviar(function(S){ var o = element2(S, 'despeses', id); S.despeses.splice(S.despeses.indexOf(o), 1); }).then(function(){ return SV.copia(VIATGE.estat); }); };

SERV.webTasca = function(o){
  return VIATGE.canviar(function(S){
    var M = S.config.membres || [], L = S.tasques = S.tasques || [], text = String(o.text || '').trim().slice(0, 200);
    if (!text) throw new Error('Escriu què cal fer.');
    var tipus = o.tipus === 'cadascu' ? 'cadascu' : 'un', qui = tipus === 'un' && M.indexOf(o.qui) >= 0 ? o.qui : '';
    var nou = { text: text, data: /^\d{4}-\d{2}-\d{2}$/.test(o.data || '') ? o.data : '', tipus: tipus, qui: qui };
    if (o.id) { var v = element2(S, 'tasques', o.id); nou.id = v.id; nou.creat = v.creat; nou.fet = tipus === 'un' && !!v.fet; nou.fets = tipus === 'cadascu' ? (v.fets || {}) : {}; L[L.indexOf(v)] = nou; }
    else { nou.id = nouId2(S, 'tasques'); nou.creat = new Date().toISOString(); nou.fet = false; nou.fets = {}; L.push(nou); }
  }).then(function(){ return SV.copia(VIATGE.estat); });
};
SERV.webTascaFet = function(id, qui, fet){
  return VIATGE.canviar(function(S){ var t = element2(S, 'tasques', id);
    if (t.tipus === 'cadascu') { if ((S.config.membres || []).indexOf(qui) < 0) throw new Error('Persona incorrecta.'); t.fets = t.fets || {}; if (fet) t.fets[qui] = SV.avui(); else delete t.fets[qui]; }
    else t.fet = !!fet; }).then(function(){ return SV.copia(VIATGE.estat); }); };
SERV.webEliminarTasca = function(id){ return VIATGE.canviar(function(S){ var o = element2(S, 'tasques', id); S.tasques.splice(S.tasques.indexOf(o), 1); }).then(function(){ return SV.copia(VIATGE.estat); }); };

SERV.webNota = function(o){
  var nous = o.fitxersNous || [], treure = o.treure || [];
  return Promise.all(nous.map(function(f){ return VIATGE.pujar(f).then(function(fid){ return { id: fid, nom: f.nom, mime: f.mime }; }); })).then(function(pujats){
    var fora = [];
    return VIATGE.canviar(function(S){
      var L = S.notes = S.notes || [], titol = String(o.titol || '').trim().slice(0, 120), text = String(o.text || '').slice(0, 20000);
      if (!titol) throw new Error('Posa-li un títol.');
      var v = o.id ? element2(S, 'notes', o.id) : null;
      var arx = ((v && v.arxius) || []).filter(function(a){ if (treure.indexOf(a.id) >= 0) { fora.push(a.id); return false; } return true; }).concat(pujats);
      var nou = { id: v ? v.id : nouId2(S, 'notes'), titol: titol, text: text, arxius: arx, creat: v ? v.creat : new Date().toISOString(), actualitzat: new Date().toISOString() };
      if (v) L[L.indexOf(v)] = nou; else L.push(nou);
    }).then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); })
      .catch(function(e){ VIATGE.esborrar(pujats.map(function(p){ return p.id; })); throw e; });
  });
};
SERV.webEliminarNota = function(id){ var fora = [];
  return VIATGE.canviar(function(S){ var o = element2(S, 'notes', id); fora = (o.arxius || []).map(function(a){ return a.id; }); S.notes.splice(S.notes.indexOf(o), 1); })
    .then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); }); };

/* =================== utilitats de la pàgina =================== */
var NOUS_TABS = { avui: function(){ return pintarAvui(); }, desp: function(){ return pintarDesp(); }, tasq: function(){ return pintarTasq(); }, notes: function(){ return pintarNotes(); } };
function avuiN(){ return dn(SV.avui()); }
function dataLlarga(n){ return fdL(n).replace(/^./, function(c){ return c.toUpperCase(); }); }
function desarAmb(prom, missatge){ var y = window.scrollY; guardant(true);
  return prom.then(function(d){ D = d; VER = JSON.stringify(d); guardant(false); tancar(); pintar(); window.scrollTo(0, y); if (missatge) toast(missatge); return d; })
    .catch(function(e){ guardant(false); var er = $('#err'); if (er) er.textContent = e.message; else toast('No s’ha pogut desar: ' + e.message); throw e; }); }
function enllacos(t){ return esc(t).replace(/(https?:\/\/[^\s<]+)/g, function(u){ return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'; }).replace(/\n/g, '<br>'); }
function obrirFull(titol, cos, peu){
  OBERT = true;
  $('#modal').innerHTML = '<div class="scrim" id="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(titol) + '"><header><h2>' + esc(titol) + '</h2><button class="x" id="xf" aria-label="Tancar">✕</button></header>' +
    cos + '<div class="err" id="err" role="alert"></div><div class="foot">' + peu + '</div></div></div>';
  $('#xf').onclick = tancar; if ($('#cancel')) $('#cancel').onclick = tancar;
  $('#scrim').addEventListener('click', function(e){ if (e.target.id === 'scrim') tancar(); });
}
function eur2(v){ v = Math.round((+v || 0) * 100) / 100; return v.toLocaleString('ca-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }

/* pestanyes noves i botó «Afegir» de cada pestanya */
var pintarAnt = pintar;
pintar = function(){
  if (!D) return;
  var fab = $('#fab'), nou = { desp: 'Despesa', tasq: 'Tasca', notes: 'Nota' }[TAB];
  fab.innerHTML = '<span style="font-size:20px;line-height:1">＋</span> ' + (nou || 'Afegir'); fab.dataset.nou = nou ? TAB : '';
  if (!NOUS_TABS[TAB]) { pintarAnt.apply(this, arguments); if (TAB === 'iti') posarMapa(); return; }
  pintarCap(); fab.classList.remove('hide'); tancarFab();
  $('#main').innerHTML = NOUS_TABS[TAB]();
  if (typeof posaFoto === 'function' && !(CFG && CFG.foto)) posaFoto();
};
$('#fab').onclick = function(){
  var t = this.dataset.nou;
  if (t === 'desp') return formDespesa(null); if (t === 'tasq') return formTasca(null); if (t === 'notes') return formNota(null);
  if (!potEditar()) return; var m = $('#fabmenu'); m.classList.toggle('hide'); $('#fab').setAttribute('aria-expanded', !m.classList.contains('hide')); };
/* la pestanya triada es veu sencera a la barra (al mòbil es pot lliscar) */
$$('.tabs button').forEach(function(b){ b.addEventListener('click', function(){ try { b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) { } }); });

/* =================== AVUI =================== */
function agendaDia(n){
  var T = trams(), ev = [];
  T.forEach(function(l){
    if (l.d0 === n) ev.push({ h: hm(l.h0), hora: l.h0 || '', ic: tIcon(l.t.tipus), k: 'T', o: l.t, torn: l.torn,
      tit: l.o + ' → ' + l.de, sub: [l.t.tipus, l.t.companyia, l.num].filter(Boolean).join(' · ') + (l.d1 > l.d0 ? ' · arriba ' + fdC(l.d1) + (l.h1 ? ' a les ' + l.h1 : '') : (l.h1 ? ' · arriba a les ' + l.h1 : '')),
      extra: [locs(l.t) ? 'Localitzador ' + locs(l.t) : '', l.t.equipatge ? 'Equipatge: ' + l.t.equipatge : ''].filter(Boolean) });
    else if (l.d0 < n && l.d1 === n) ev.push({ h: hm(l.h1), hora: l.h1 || '', ic: '🛬', k: 'T', o: l.t, torn: l.torn, tit: 'Arribada a ' + l.de, sub: [l.t.companyia, l.num].filter(Boolean).join(' · ') + ' · va sortir ' + fdC(l.d0), extra: [] });
  });
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), s = dn(a.sortida); if (e == null) return;
    var pin = (a.reserves || []).map(function(r){ return r.pin; }).filter(Boolean).join(' · ');
    var dades = [a.adreca ? a.adreca : '', a.telefon ? 'Tel. ' + a.telefon : '', pin ? 'Codi ' + pin : '', locs(a) ? 'Localitzador ' + locs(a) : ''].filter(Boolean);
    if (e === n) ev.push({ h: 1200, hora: 'Entrada', ic: '🏨', k: 'A', o: a, tit: a.nom || 'Allotjament', sub: (a.ciutat || '') + (s != null ? ' · ' + (s - e) + (s - e === 1 ? ' nit' : ' nits') + ', fins ' + fdC(s) : ''), extra: dades, mapa: a.adreca || (a.nom ? a.nom + ' ' + (a.ciutat || '') : '') });
    else if (s === n) ev.push({ h: 600, hora: 'Sortida', ic: '🧳', k: 'A', o: a, tit: 'Deixar ' + (a.nom || 'l’allotjament'), sub: a.ciutat || '', extra: [] });
  });
  llista('activitats').forEach(function(x){ if (dn(x.data) !== n) return;
    ev.push({ h: hm(x.hora), hora: x.hora || '', ic: '🎟️', k: 'X', o: x, tit: x.nom || 'Activitat', sub: [x.tipus, x.ciutat].filter(Boolean).join(' · '),
      extra: [x.puntTrobada ? 'Punt de trobada: ' + x.puntTrobada : '', x.telefon ? 'Tel. ' + x.telefon : '', locs(x) ? 'Localitzador ' + locs(x) : ''].filter(Boolean), mapa: x.puntTrobada || '' }); });
  ev.sort(function(a, b){ return a.h - b.h; });
  var nit = hotelNit(n), dorm = nit && dn(nit.entrada) !== n ? nit : null;
  return { ev: ev, dorm: dorm, titol: infoDia(n, T).titol };
}
function blocDia(n, etiqueta, boto){
  var A = agendaDia(n), h = '<section class="avui-dia"><h3>' + esc(etiqueta) + '<span>' + esc(dataLlarga(n)) + (A.titol ? ' · ' + esc(A.titol) : '') + '</span>' + (boto ? '<em class="sp"></em>' + boto : '') + '</h3>';
  if (!A.ev.length && !A.dorm) return h + '<p class="hint">Res apuntat per a aquest dia.</p></section>';
  h += '<ol class="agenda">' + A.ev.map(function(e){
    return '<li class="ag k-' + e.k + '"><span class="ag-h">' + esc(e.hora) + '</span><span class="ag-i" aria-hidden="true">' + e.ic + '</span><div class="ag-c"><b>' + esc(e.tit) + '</b>' +
      (e.sub ? '<small>' + esc(e.sub) + '</small>' : '') + (e.extra.length ? '<small class="ag-x">' + e.extra.map(esc).join('<br>') + '</small>' : '') +
      '<div class="ag-b">' + (e.mapa ? '<a class="chipbtn" target="_blank" rel="noopener" href="' + mapaUrl(e.mapa) + '">📍 Mapa</a>' : '') +
      '<button class="chipbtn" data-anar="' + cardId(e.k, e.o.id, e.torn) + '">Veure la reserva</button></div></div></li>'; }).join('') + '</ol>';
  if (A.dorm) h += '<p class="ag-nit">🌙 Aquesta nit dormiu a <b>' + esc(A.dorm.nom || 'l’allotjament') + '</b>' + (A.dorm.ciutat ? ', ' + esc(A.dorm.ciutat) : '') +
    (A.dorm.adreca ? ' · <a target="_blank" rel="noopener" href="' + mapaUrl(A.dorm.adreca) + '">com arribar-hi</a>' : '') + '</p>';
  return h + '</section>';
}
function pintarAvui(){
  var r = rang(), a = avuiN(), h = '';
  if (!r) return '<div class="bar"><h2>Avui</h2></div><div class="empty">Quan el viatge tingui dates, aquí veuràs què toca cada dia.</div>';
  if (a < r[0]) {
    var falten = r[0] - a;
    h += '<div class="avui-cap"><div class="big">' + (falten === 1 ? 'Demà marxeu!' : 'Falten ' + falten + ' dies') + '</div><div class="hint">Durant el viatge, aquí sortirà el que toca cada dia: transports, on dormiu i activitats.</div></div>';
    h += pendentsAvui();
    h += blocDia(r[0], 'El primer dia');
  } else if (a <= r[1]) {
    h += blocDia(a, 'Avui', '<button class="chipbtn" data-nova-desp="1">＋ Apuntar una despesa</button>') + (a < r[1] ? blocDia(a + 1, 'Demà') : '');
  } else {
    h += '<div class="avui-cap"><div class="big">El viatge ha acabat</div><div class="hint">A «Despeses» teniu qui ha de tornar diners a qui, i al «Resum econòmic» els comptes de les reserves.</div></div>';
    h += resumSaldos(true);
  }
  return h;
}
function pendentsAvui(){
  var T = llista('tasques').filter(function(t){ return !tascaFeta(t); }).sort(ordreTasques).slice(0, 4);
  if (!T.length) return '';
  return '<section class="avui-dia"><h3>Tasques pendents<span><button class="linkbtn" data-tab-anar="tasq">Veure-les totes</button></span></h3><ul class="mini-t">' +
    T.map(function(t){ return '<li>' + esc(t.text) + (t.data ? ' <span class="' + (dn(t.data) < avuiN() ? 'neg' : 'hint') + '">· fins ' + esc(fdC(dn(t.data))) + '</span>' : '') + '</li>'; }).join('') + '</ul></section>';
}

/* =================== DESPESES EN DESTÍ =================== */
function saldosDesp(){ var M = membres(), b = {}; M.forEach(function(m){ b[m] = 0; });
  llista('despeses').forEach(function(g){ var v = +g.eur || 0, n = (g.entre || []).length; if (!n) return;
    if (g.pagador in b) b[g.pagador] += v; g.entre.forEach(function(m){ if (m in b) b[m] -= v / n; }); });
  return b; }
function transferencies(b){
  var cr = [], de = []; Object.keys(b).forEach(function(m){ var v = Math.round(b[m] * 100) / 100; if (v > .009) cr.push({ m: m, v: v }); else if (v < -.009) de.push({ m: m, v: -v }); });
  cr.sort(function(x, y){ return y.v - x.v; }); de.sort(function(x, y){ return y.v - x.v; });
  var out = [], i = 0, j = 0;
  while (i < de.length && j < cr.length) { var q = Math.min(de[i].v, cr[j].v); if (q > .009) out.push({ de: de[i].m, a: cr[j].m, q: Math.round(q * 100) / 100 });
    de[i].v -= q; cr[j].v -= q; if (de[i].v < .01) i++; if (cr[j].v < .01) j++; }
  return out; }
function resumSaldos(curt){
  var b = saldosDesp(), tr = transferencies(b), M = membres();
  if (!llista('despeses').length) return curt ? '' : '';
  var h = '<div class="panel"><h3>Qui ha de tornar diners a qui</h3>';
  if (!tr.length) h += '<p class="hint">Tothom està al dia amb les despeses del viatge.</p>';
  else { h += '<ul class="deutes">' + tr.map(function(t, i){ return '<li><span><b>' + esc(t.de) + '</b> ha de tornar <b>' + eur(t.q) + '</b> a <b>' + esc(t.a) + '</b></span><button class="chipbtn" data-liquidar="' + i + '">Fet</button></li>'; }).join('') + '</ul>';
    h += '<p class="hint">Quan algú torni els diners, toca «Fet» i quedarà apuntat.</p>'; window.__TR = tr; }
  if (!curt) h += '<h3 style="margin-top:14px">Saldo de cadascú</h3><ul class="saldos">' + M.map(function(m){ var v = Math.round(b[m] * 100) / 100;
    return '<li><span>' + esc(m) + '</span><b class="' + (v > .009 ? 'pos' : v < -.009 ? 'neg' : '') + '">' + (v > .009 ? 'Li han de tornar ' + eur(v) : v < -.009 ? 'Ha de tornar ' + eur(-v) : 'Al dia') + '</b></li>'; }).join('') + '</ul>';
  return h + '</div>';
}
function pintarDesp(){
  var G = llista('despeses').slice(), base = monedaBase(), M = membres();
  var h = '<div class="bar"><h2>Despeses</h2><button class="chipbtn" data-nova-desp="1">＋ Apuntar una despesa</button></div>';
  if (!G.length) return h + '<div class="empty">Apunta aquí el que pagueu durant el viatge (sopars, taxis, entrades…), en la moneda del país. Es reparteix entre qui tu triïs i sempre sabreu qui ha de tornar diners a qui.</div>';
  var desp = G.filter(function(g){ return g.tipus !== 'liquidacio'; }), total = desp.reduce(function(a, g){ return a + (+g.eur || 0); }, 0);
  var perCat = CATS_G.map(function(c){ return { c: c, v: desp.filter(function(g){ return (g.categoria || 'altres') === c[0]; }).reduce(function(a, g){ return a + (+g.eur || 0); }, 0) }; }).filter(function(x){ return x.v > 0; });
  h += '<div class="money-top"><div class="mt-main"><div class="big">' + eur(total / (M.length || 1)) + '</div><div class="lbl">per persona, de mitjana</div><div class="tot">Total gastat: ' + eur(total) + '</div></div>' +
    '<div class="cats-g">' + perCat.map(function(x){ return '<span class="cg"><i aria-hidden="true">' + x.c[1] + '</i>' + esc(x.c[2]) + '<b>' + eur(x.v) + '</b></span>'; }).join('') + '</div></div>';
  h += '<div class="grid2 mb"><div>' + resumSaldos(false) + '</div><div class="panel"><h3>Totes les despeses</h3>';
  G.sort(function(a, b){ return (b.data || '').localeCompare(a.data || '') || (b.creat || '').localeCompare(a.creat || ''); });
  var cur = null;
  G.forEach(function(g){
    if (g.data !== cur) { cur = g.data; h += '<div class="g-dia">' + esc(dataLlarga(dn(g.data))) + '</div>'; }
    var cat = CATS_G.filter(function(c){ return c[0] === (g.categoria || 'altres'); })[0] || CATS_G[5], liq = g.tipus === 'liquidacio';
    var loc = g.moneda !== base ? eur2(g.quant) + ' ' + g.moneda : '';
    h += '<button class="g-row" data-desp="' + esc(g.id) + '"><i aria-hidden="true">' + (liq ? '🤝' : cat[1]) + '</i><span class="g-t"><b>' + esc(liq ? g.pagador + ' ha tornat diners a ' + g.entre[0] : g.concepte) + '</b>' +
      '<small>' + esc(liq ? 'Diners tornats' : 'Ha pagat ' + g.pagador + ' · ' + (g.entre.length === M.length ? 'entre tothom' : 'entre ' + g.entre.join(', '))) + '</small></span>' +
      '<span class="g-q"><b>' + eur(g.eur) + '</b>' + (loc ? '<small>' + esc(loc) + '</small>' : '') + '</span></button>';
  });
  return h + '</div></div>';
}
var MONEDES_G = ['EUR', 'USD', 'GBP', 'CHF', 'THB', 'VND', 'IDR', 'MYR', 'SGD', 'KHR', 'LAK', 'PHP', 'JPY', 'CNY', 'KRW', 'INR', 'LKR', 'NPR', 'AUD', 'NZD', 'CAD', 'MXN', 'BRL', 'ARS', 'MAD', 'TRY', 'EGP', 'AED', 'CZK', 'HUF', 'PLN', 'NOK', 'SEK', 'DKK', 'ISK'];
var CANVIS_WEB = null;
function canvisWeb(){ if (CANVIS_WEB) return CANVIS_WEB;
  CANVIS_WEB = fetch('https://open.er-api.com/v6/latest/' + monedaBase()).then(function(r){ return r.json(); }).then(function(j){ if (j.result !== 'success') throw new Error('sense canvis'); return j.rates; })
    .catch(function(e){ CANVIS_WEB = null; throw e; }); return CANVIS_WEB; }
function memo(k, v){ try { if (v === undefined) return localStorage.getItem('vw-' + k + '-' + ID); localStorage.setItem('vw-' + k + '-' + ID, v); } catch (e) { return null; } }
function formDespesa(g, liq){
  var M = membres(), base = monedaBase(), C = (D.config && D.config.canvis) || {};
  var tipus = g ? g.tipus : (liq ? 'liquidacio' : 'despesa');
  var st = { tipus: tipus, cat: g ? g.categoria || 'altres' : 'menjar', entre: g ? g.entre.slice() : M.slice() };
  var mon = g ? g.moneda : (memo('moneda') || base), pag = g ? g.pagador : (liq ? liq.de : (memo('jo') || M[0] || ''));
  if (liq) st.entre = [liq.a];
  var cos = '<section><div class="seg" role="group" aria-label="Tipus"><button type="button" data-gt="despesa" aria-pressed="' + (tipus === 'despesa') + '">Despesa</button><button type="button" data-gt="liquidacio" aria-pressed="' + (tipus === 'liquidacio') + '">Tornar diners</button></div></section>' +
    '<section id="g_desp"><div class="fg">' + F('g_conc', 'Què és', { v: g ? g.concepte : '', ph: 'Sopar, taxi, entrades…', full: 1 }) + '</div>' +
    '<div class="mchips" role="group" aria-label="Categoria">' + CATS_G.map(function(c){ return '<button type="button" class="mchip' + (st.cat === c[0] ? ' in' : '') + '" data-gcat="' + c[0] + '">' + c[1] + ' ' + esc(c[2]) + '</button>'; }).join('') + '</div></section>' +
    '<section><div class="fg">' + F('g_q', 'Import', { t: 'number', v: g ? g.quant : (liq ? Math.round(liq.q * 100) / 100 : '') }) +
    '<label class="f"><span>Moneda</span><select id="g_mon">' + MONEDES_G.concat(MONEDES_G.indexOf(mon) < 0 ? [mon] : []).map(function(m){ return '<option' + (m === mon ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label>' +
    '<label class="f" id="g_cv"><span id="g_cvl"></span><input id="g_canvi" type="number" step="any" min="0" inputmode="decimal"></label>' +
    F('g_data', 'Data', { t: 'date', v: g ? g.data : SV.avui() }) + '</div><p class="hint" id="g_eq"></p></section>' +
    '<section><div class="fg">' + '<label class="f"><span id="g_pl">' + (tipus === 'liquidacio' ? 'Qui torna els diners' : 'Qui ha pagat') + '</span><select id="g_pag">' + M.map(function(m){ return '<option' + (m === pag ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></label></div>' +
    '<h3 id="g_el">' + (tipus === 'liquidacio' ? 'A qui' : 'Entre qui es reparteix') + '</h3><div class="mchips" id="g_entre"></div><p class="hint" id="g_pp"></p></section>';
  obrirFull(g ? (g.tipus === 'liquidacio' ? 'Diners tornats' : 'Despesa') : (liq ? 'Tornar diners' : 'Nova despesa'), cos,
    (g ? '<button class="linkbtn danger" id="g_del">Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var chips = function(){
    var liqM = st.tipus === 'liquidacio', p = $('#g_pag').value;
    if (liqM) { st.entre = st.entre.filter(function(m){ return m !== p; }).slice(0, 1); if (!st.entre.length) st.entre = M.filter(function(m){ return m !== p; }).slice(0, 1); }
    $('#g_entre').innerHTML = (liqM ? '' : '<button type="button" class="mchip tot" data-gtot="1">' + (st.entre.length === M.length ? 'Ningú' : 'Tothom') + '</button>') +
      M.map(function(m){ var dis = liqM && m === p; return '<button type="button" class="mchip' + (st.entre.indexOf(m) >= 0 ? ' in' : '') + '" data-gent="' + esc(m) + '"' + (dis ? ' disabled' : '') + '>' + esc(m) + '</button>'; }).join('');
    $('#g_desp').hidden = liqM; $('#g_pl').textContent = liqM ? 'Qui torna els diners' : 'Qui ha pagat'; $('#g_el').textContent = liqM ? 'A qui' : 'Entre qui es reparteix';
    eq(); };
  var eq = function(){
    var mon2 = $('#g_mon').value, q = parseFloat($('#g_q').value) || 0, cv = mon2 === base ? 1 : parseFloat($('#g_canvi').value) || 0;
    $('#g_cv').hidden = mon2 === base; $('#g_cvl').textContent = 'Canvi: quants ' + mon2 + ' fan 1 ' + base;
    var e = cv ? q / cv : 0;
    $('#g_eq').textContent = mon2 !== base && q && cv ? '≈ ' + eur(e) : '';
    $('#g_pp').textContent = st.tipus === 'despesa' && q && cv && st.entre.length ? eur(e / st.entre.length) + ' per persona' + (st.entre.length === M.length ? ' (tothom)' : ' (' + st.entre.length + ' persones)') : ''; };
  var posaCanvi = function(){ var mon2 = $('#g_mon').value; if (mon2 === base) { eq(); return; }
    var guard = g && g.moneda === mon2 ? g.canvi : C[mon2];
    if (guard) { $('#g_canvi').value = guard; eq(); return; }
    $('#g_canvi').value = ''; $('#g_cvl').textContent = 'Canvi: buscant el d’avui…';
    canvisWeb().then(function(R){ if ($('#g_mon') && $('#g_mon').value === mon2 && !$('#g_canvi').value && R[mon2]) { $('#g_canvi').value = Math.round(R[mon2] * 10000) / 10000; } eq(); })
      .catch(function(){ eq(); if ($('#g_cvl')) $('#g_cvl').textContent = 'Canvi: quants ' + mon2 + ' fan 1 ' + base + ' (escriu-lo tu)'; }); };
  $$('[data-gt]').forEach(function(b){ b.onclick = function(){ st.tipus = b.dataset.gt; $$('[data-gt]').forEach(function(x){ x.setAttribute('aria-pressed', x === b); });
    if (st.tipus === 'despesa' && st.entre.length < 2) st.entre = M.slice(); chips(); }; });
  $('#scrim').addEventListener('click', function(e){
    var c = e.target.closest('[data-gcat]'); if (c) { st.cat = c.dataset.gcat; $$('[data-gcat]').forEach(function(x){ x.classList.toggle('in', x === c); }); return; }
    var p = e.target.closest('[data-gent]'); if (p) { var m = p.dataset.gent;
      if (st.tipus === 'liquidacio') st.entre = [m]; else if (st.entre.indexOf(m) >= 0) st.entre = st.entre.filter(function(x){ return x !== m; }); else st.entre.push(m); chips(); return; }
    if (e.target.closest('[data-gtot]')) { st.entre = st.entre.length === M.length ? [] : M.slice(); chips(); } });
  $('#g_mon').onchange = posaCanvi; $('#g_q').oninput = eq; $('#g_canvi').oninput = eq; $('#g_pag').onchange = chips;
  if (g && g.moneda !== base) { $('#g_canvi').value = g.canvi; }
  chips(); posaCanvi();
  if (!g && !liq) setTimeout(function(){ var c = $('#g_conc'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this, mon2 = $('#g_mon').value; b.disabled = true;
    var o = { id: g ? g.id : '', tipus: st.tipus, concepte: val('g_conc'), categoria: st.cat, quant: $('#g_q').value, moneda: mon2, canvi: mon2 === base ? 1 : $('#g_canvi').value, data: val('g_data'), pagador: $('#g_pag').value, entre: st.entre };
    memo('moneda', mon2); if (st.tipus === 'despesa') memo('jo', o.pagador);
    desarAmb(call('webDespesa', o), st.tipus === 'liquidacio' ? 'Apuntat: diners tornats' : 'Despesa desada').catch(function(){ b.disabled = false; }); };
  if (g) $('#g_del').onclick = function(){ confirmar('Eliminar aquesta despesa? Els saldos es tornaran a calcular.', 'Eliminar', function(){ desarAmb(call('webEliminarDespesa', g.id), 'Despesa eliminada').catch(function(){}); }); };
}

/* =================== TASQUES =================== */
function tascaFeta(t){ if (t.tipus === 'cadascu') { var M = membres(); return M.length > 0 && M.every(function(m){ return (t.fets || {})[m]; }); } return !!t.fet; }
function ordreTasques(a, b){ var da = a.data || '9999', db = b.data || '9999'; return da.localeCompare(db) || (a.creat || '').localeCompare(b.creat || ''); }
function filaTasca(t){
  var M = membres(), fet = tascaFeta(t), a = avuiN(), d = dn(t.data), tard = !fet && d != null && d < a;
  var meta = [t.tipus === 'cadascu' ? 'Cadascú' : (t.qui || 'Qualsevol'), d != null ? 'fins ' + fdC(d) : ''].filter(Boolean).join(' · ');
  var h = '<li class="tasca' + (fet ? ' fet' : '') + '">';
  if (t.tipus === 'cadascu') {
    var n = M.filter(function(m){ return (t.fets || {})[m]; }).length;
    h += '<span class="tk-n' + (fet ? ' ok' : '') + '">' + n + '/' + M.length + '</span>';
  } else h += '<button class="tk-box" data-tfet="' + esc(t.id) + '" aria-pressed="' + fet + '" aria-label="' + (fet ? 'Marcar com a pendent' : 'Marcar com a feta') + '">' + (fet ? '✓' : '') + '</button>';
  h += '<div class="tk-c"><button class="tk-t" data-tedit="' + esc(t.id) + '">' + esc(t.text) + '</button><small class="' + (tard ? 'neg' : '') + '">' + esc(meta) + (tard ? ' · fora de termini' : '') + '</small>';
  if (t.tipus === 'cadascu') h += '<div class="mchips">' + M.map(function(m){ var f = (t.fets || {})[m]; return '<button class="mchip' + (f ? ' in' : '') + '" data-tper="' + esc(t.id) + '|' + esc(m) + '" aria-pressed="' + !!f + '">' + esc(m) + (f ? ' ✓' : '') + '</button>'; }).join('') + '</div>';
  return h + '</div></li>';
}
function pintarTasq(){
  var T = llista('tasques').slice().sort(ordreTasques), pend = T.filter(function(t){ return !tascaFeta(t); }), fetes = T.filter(tascaFeta);
  var h = '<div class="bar"><h2>Tasques</h2><button class="chipbtn" data-nova-tasca="1">＋ Nova tasca</button></div>';
  if (!T.length) return h + '<div class="empty">Apunta el que cal fer abans de marxar: visats, assegurança, eSIM, vacunes, canviar diners… Pot ser feina d’una persona o de cadascú (i cadascú marca quan l’ha fet).</div>';
  h += '<div class="panel"><h3>Pendents <span class="hint">(' + pend.length + ')</span></h3>' + (pend.length ? '<ul class="tasques">' + pend.map(filaTasca).join('') + '</ul>' : '<p class="hint">No queda res per fer. 🎉</p>') + '</div>';
  if (fetes.length) h += '<details class="panel fetes"><summary><h3>Fetes <span class="hint">(' + fetes.length + ')</span></h3></summary><ul class="tasques">' + fetes.map(filaTasca).join('') + '</ul></details>';
  return h;
}
function formTasca(t){
  var M = membres(), sel = t ? (t.tipus === 'cadascu' ? 'Cadascú (tothom ho ha de fer)' : (t.qui || 'Qualsevol')) : 'Qualsevol';
  obrirFull(t ? 'Tasca' : 'Nova tasca', '<section><div class="fg">' + F('k_text', 'Què cal fer', { v: t ? t.text : '', ph: 'Treure el visat del Vietnam', full: 1 }) +
    F('k_qui', 'Qui ho ha de fer', { sel: ['Qualsevol', 'Cadascú (tothom ho ha de fer)'].concat(M), v: sel }) + F('k_data', 'Fins quan (opcional)', { t: 'date', v: t ? t.data : '' }) + '</div>' +
    '<p class="hint">Amb «Cadascú», cada persona marca quan l’ha fet i es veu qui falta.</p></section>',
    (t ? '<button class="linkbtn danger" id="k_del">Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  setTimeout(function(){ var c = $('#k_text'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this, q = val('k_qui'); b.disabled = true;
    desarAmb(call('webTasca', { id: t ? t.id : '', text: val('k_text'), data: val('k_data'), tipus: /^Cadascú/.test(q) ? 'cadascu' : 'un', qui: q === 'Qualsevol' || /^Cadascú/.test(q) ? '' : q }), 'Tasca desada').catch(function(){ b.disabled = false; }); };
  if (t) $('#k_del').onclick = function(){ confirmar('Eliminar aquesta tasca?', 'Eliminar', function(){ desarAmb(call('webEliminarTasca', t.id), 'Tasca eliminada').catch(function(){}); }); };
}

/* =================== NOTES I DOCUMENTS =================== */
function pintarNotes(){
  var N = llista('notes').slice().sort(function(a, b){ return (b.actualitzat || '').localeCompare(a.actualitzat || ''); });
  var h = '<div class="bar"><h2>Notes i documents</h2><button class="chipbtn" data-nova-nota="1">＋ Nova nota</button></div>';
  if (!N.length) return h + '<div class="empty">Guarda aquí la informació útil del viatge: la pòlissa de l’assegurança, telèfons d’emergència, l’adreça de l’ambaixada, enllaços… També hi pots adjuntar arxius (PDF, fotos). Tot es desa xifrat.</div>';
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
    '<h3>Arxius</h3><div class="files" id="n_arx"></div><label class="drop" style="margin-top:8px"><span class="gran">' + CLIP + '</span><span>Afegir arxius (PDF, fotos…)</span><input type="file" id="n_file" multiple></label></section>',
    (n ? '<button class="linkbtn danger" id="n_del">Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var arx = function(){ var vells = ((n && n.arxius) || []).filter(function(a){ return treure.indexOf(a.id) < 0; });
    $('#n_arx').innerHTML = vells.map(function(a){ return '<span class="chipbtn">📄 ' + esc(a.nom) + ' <button class="xs" data-ntreu="' + esc(a.id) + '" aria-label="Treure ' + esc(a.nom) + '">✕</button></span>'; }).join('') +
      nous.map(function(f, i){ return '<span class="chipbtn nou">📄 ' + esc(f.name) + ' <button class="xs" data-nnou="' + i + '" aria-label="Treure ' + esc(f.name) + '">✕</button></span>'; }).join('') || '<span class="hint">Cap arxiu.</span>'; };
  arx();
  $('#n_file').onchange = function(){ Array.prototype.forEach.call(this.files || [], function(f){ if (f.size > 15 * 1024 * 1024) { $('#err').textContent = f.name + ' és massa gran (màxim 15 MB).'; return; } nous.push(f); }); this.value = ''; arx(); };
  $('#n_arx').onclick = function(e){ var t = e.target.closest('[data-ntreu]'); if (t) { treure.push(t.dataset.ntreu); arx(); return; } var u = e.target.closest('[data-nnou]'); if (u) { nous.splice(+u.dataset.nnou, 1); arx(); } };
  if (!n) setTimeout(function(){ var c = $('#n_tit'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this; b.disabled = true; b.textContent = nous.length ? 'Pujant arxius…' : 'Desant…';
    Promise.all(nous.map(function(f){ return reduirImatge(f); })).then(function(fx){
      return desarAmb(call('webNota', { id: n ? n.id : '', titol: val('n_tit'), text: $('#n_text').value, fitxersNous: fx, treure: treure }), 'Nota desada'); })
      .catch(function(){ b.disabled = false; b.textContent = 'Desar'; }); };
  if (n) $('#n_del').onclick = function(){ confirmar('Eliminar aquesta nota' + ((n.arxius || []).length ? ' i els seus arxius' : '') + '?', 'Eliminar', function(){ desarAmb(call('webEliminarNota', n.id), 'Nota eliminada').catch(function(){}); }); };
}

/* =================== clics de les seccions noves =================== */
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-nova-desp],[data-desp],[data-liquidar],[data-nova-tasca],[data-tedit],[data-tfet],[data-tper],[data-nova-nota],[data-nedit],[data-tab-anar],[data-pdf]');
  if (!t || !D) return;
  if (t.dataset.novaDesp) formDespesa(null);
  else if (t.dataset.desp) { var g = llista('despeses').filter(function(x){ return x.id === t.dataset.desp; })[0]; if (g) formDespesa(g); }
  else if (t.dataset.liquidar != null) { var tr = (window.__TR || [])[+t.dataset.liquidar]; if (tr) formDespesa(null, tr); }
  else if (t.dataset.novaTasca) formTasca(null);
  else if (t.dataset.tedit) { var k = llista('tasques').filter(function(x){ return x.id === t.dataset.tedit; })[0]; if (k) formTasca(k); }
  else if (t.dataset.tfet) { var k2 = llista('tasques').filter(function(x){ return x.id === t.dataset.tfet; })[0]; if (k2) desarAmb(call('webTascaFet', k2.id, '', !k2.fet)).catch(function(){}); }
  else if (t.dataset.tper) { var p = t.dataset.tper.split('|'), k3 = llista('tasques').filter(function(x){ return x.id === p[0]; })[0]; if (k3) desarAmb(call('webTascaFet', k3.id, p[1], !(k3.fets || {})[p[1]])).catch(function(){}); }
  else if (t.dataset.novaNota) formNota(null);
  else if (t.dataset.nedit) { var n = llista('notes').filter(function(x){ return x.id === t.dataset.nedit; })[0]; if (n) formNota(n); }
  else if (t.dataset.tabAnar) { var bt = $('.tabs button[data-tab="' + t.dataset.tabAnar + '"]'); bt && bt.click(); }
  else if (t.dataset.pdf) resumPdf();
});

/* =================== MAPA DE LA RUTA (a l'Itinerari) =================== */
var LEAF = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
function carregarLeaflet(){ if (window.L && window.L.map) return Promise.resolve(window.L);
  if (!document.querySelector('link[data-leaf]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LEAF + 'leaflet.min.css'; l.dataset.leaf = 1; document.head.appendChild(l); }
  return new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = LEAF + 'leaflet.min.js'; s.onload = function(){ ok(window.L); }; s.onerror = function(){ ko(new Error('No s’ha pogut carregar el mapa.')); }; document.head.appendChild(s); }); }
var GEO = (function(){ try { return JSON.parse(localStorage.getItem('vw-geo') || '{}'); } catch (e) { return {}; } })(), GEOQ = Promise.resolve();
function geocodifica(q){ q = String(q || '').trim(); if (!q) return Promise.resolve(null); var k = q.toLowerCase();
  if (k in GEO) return Promise.resolve(GEO[k]);
  // OpenStreetMap (Nominatim) demana com a màxim una consulta per segon: van en fila
  var p = GEOQ.then(function(){ return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=ca&q=' + encodeURIComponent(q)).then(function(r){ return r.json(); }); })
    .then(function(j){ var v = j && j[0] ? [+j[0].lat, +j[0].lon] : null; GEO[k] = v; try { localStorage.setItem('vw-geo', JSON.stringify(GEO)); } catch (e) { } return v; })
    .catch(function(){ return null; });
  GEOQ = p.then(function(){ return new Promise(function(ok){ setTimeout(ok, 1100); }); }); return p; }
var MAPA = null, MAPA_OBERT = (function(){ try { return localStorage.getItem('vw-mapa') !== '0'; } catch (e) { return true; } })();
function posarMapa(){
  var R = ruta(); if (!R.length) return; var bar = $('#main .bar'); if (!bar) return;
  if (!bar.querySelector('[data-pdf]')) bar.insertAdjacentHTML('beforeend', '<button class="chipbtn" data-pdf="1">⬇ Resum en PDF</button>');
  var d = document.createElement('details'); d.className = 'panel mapa'; d.open = MAPA_OBERT;
  d.innerHTML = '<summary><h3>Mapa de la ruta</h3><span class="hint">' + esc(R.join(' → ')) + '</span></summary><div class="mapa-c" id="mapa"><p class="hint">Carregant el mapa…</p></div>';
  bar.insertAdjacentElement('afterend', d);
  d.addEventListener('toggle', function(){ MAPA_OBERT = d.open; try { localStorage.setItem('vw-mapa', d.open ? '1' : '0'); } catch (e) { } if (d.open) dibuixarMapa(); });
  if (d.open) dibuixarMapa();
}
function dibuixarMapa(){
  var el = $('#mapa'); if (!el) return;
  var R = ruta(), H = llista('allotjaments').filter(function(a){ return a.ciutat || a.adreca; });
  carregarLeaflet().then(function(L){
    if (!$('#mapa') || $('#mapa') !== el) return; el.innerHTML = '';
    if (MAPA) { try { MAPA.remove(); } catch (e) { } }
    var m = MAPA = L.map(el, { scrollWheelZoom: false, attributionControl: true });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { maxZoom: 18, subdomains: 'abcd',
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>' }).addTo(m);
    m.setView([20, 100], 3);
    var punts = [], cap = L.featureGroup().addTo(m), linia = null;
    var refer = function(){ var ok = punts.filter(Boolean); if (linia) linia.remove();
      if (ok.length > 1) linia = L.polyline(ok.map(function(p){ return p.ll; }), { color: '#0E8C7A', weight: 3, opacity: .8, dashArray: '6 7' }).addTo(m);
      var b = cap.getBounds(); if (b.isValid()) m.fitBounds(b.pad(.2), { maxZoom: 9 }); };
    R.forEach(function(c, i){ geocodifica(c).then(function(ll){ if (!ll || !$('#mapa')) return;
      var nits = llista('allotjaments').filter(function(a){ return String(a.ciutat || '').toLowerCase() === c.toLowerCase(); }).reduce(function(s, a){ return s + Math.max(0, (dn(a.sortida) || 0) - (dn(a.entrada) || 0)); }, 0);
      punts[i] = { ll: ll };
      L.marker(ll, { icon: L.divIcon({ className: 'mk-c', html: '<span>' + (i + 1) + '</span>', iconSize: [28, 28], iconAnchor: [14, 14] }) })
        .bindPopup('<b>' + (i + 1) + '. ' + esc(c) + '</b>' + (nits ? '<br>' + nits + (nits === 1 ? ' nit' : ' nits') : '')).addTo(cap);
      refer(); }); });
    H.forEach(function(a){ geocodifica(a.adreca || (a.nom + ', ' + a.ciutat)).then(function(ll){ return ll || geocodifica(a.ciutat); }).then(function(ll){ if (!ll || !$('#mapa')) return;
      L.marker([ll[0] + .0004, ll[1] + .0004], { icon: L.divIcon({ className: 'mk-h', html: '🏨', iconSize: [24, 24], iconAnchor: [12, 12] }) })
        .bindPopup('<b>' + esc(a.nom || 'Allotjament') + '</b><br>' + esc([a.ciutat, a.entrada && a.sortida ? fdC(dn(a.entrada)) + ' – ' + fdC(dn(a.sortida)) : ''].filter(Boolean).join(' · ')) +
          (a.adreca ? '<br><a target="_blank" rel="noopener" href="' + mapaUrl(a.adreca) + '">Obrir a Google Maps</a>' : '')).addTo(m); }); });
  }).catch(function(e){ el.innerHTML = '<p class="hint">' + esc(e.message) + '</p>'; });
}

/* =================== RESUM EN PDF =================== */
function resumPdf(){
  var c = D.config || {}, r = rang(), T = trams(), M = membres(), C = comptes();
  var dies = {}; var afegeix = function(n, h, t){ if (n == null) return; (dies[n] = dies[n] || []).push({ h: h, t: t }); };
  T.forEach(function(l){ afegeix(l.d0, hm(l.h0), '<b>' + esc((l.h0 ? l.h0 + ' ' : '') + tIcon(l.t.tipus) + ' ' + l.o + ' → ' + l.de) + '</b> ' + esc([l.t.companyia, l.num, l.h1 ? 'arriba ' + (l.d1 > l.d0 ? fdC(l.d1) + ' ' : '') + l.h1 : '', locs(l.t) ? 'loc. ' + locs(l.t) : ''].filter(Boolean).join(' · '))); });
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), s = dn(a.sortida);
    afegeix(e, 1200, '<b>🏨 ' + esc(a.nom || 'Allotjament') + '</b> ' + esc([a.ciutat, s != null && e != null ? (s - e) + ' nits, fins ' + fdC(s) : '', a.adreca, locs(a) ? 'loc. ' + locs(a) : ''].filter(Boolean).join(' · '))); });
  llista('activitats').forEach(function(x){ afegeix(dn(x.data), hm(x.hora), '<b>' + esc((x.hora ? x.hora + ' ' : '') + '🎟️ ' + (x.nom || 'Activitat')) + '</b> ' + esc([x.tipus, x.ciutat, x.puntTrobada].filter(Boolean).join(' · '))); });
  var h = '<h1>' + esc(c.nom || 'Viatge') + '</h1><p class="sub">' + (r ? esc(fdL(r[0]) + ' – ' + fdL(r[1]) + ' ' + dd(r[1]).getUTCFullYear() + ' · ' + (r[1] - r[0] + 1) + ' dies') + ' · ' : '') + esc(M.length + ' persones: ' + M.join(', ')) + '</p>';
  var R = ruta(); if (R.length) h += '<p><b>Ruta:</b> ' + esc(R.join(' → ')) + '</p>';
  h += '<h2>Itinerari</h2>';
  Object.keys(dies).map(Number).sort(function(a, b){ return a - b; }).forEach(function(n){ var d = infoDia(n, T);
    h += '<div class="inf-dia"><h3>' + esc(dataLlarga(n)) + (d.titol ? ' · ' + esc(d.titol) : '') + '</h3><ul>' + dies[n].sort(function(a, b){ return a.h - b.h; }).map(function(x){ return '<li>' + x.t + '</li>'; }).join('') + '</ul></div>'; });
  h += '<h2>Resum econòmic</h2><p>Total de les reserves: <b>' + eur(C.total) + '</b> · per persona: <b>' + eur(C.total / (M.length || 1)) + '</b></p>';
  h += '<table><thead><tr><th>Reserva</th><th>Data</th><th>Ha pagat</th><th class="n">Import</th></tr></thead><tbody>' + C.llistat.map(function(x){
    return '<tr><td>' + esc(nomItem(x.k, x.o)) + '</td><td>' + esc(dataItem(x.k, x.o) ? fdC(dataItem(x.k, x.o)) : '') + '</td><td>' + esc(x.r.pagador || '') + '</td><td class="n">' + eur(num(x.r.preu)) + '</td></tr>'; }).join('') + '</tbody></table>';
  if (C.deutes.length) h += '<h3>Pendent de tornar (reserves)</h3><ul>' + C.deutes.map(function(d){ return '<li>' + esc(d.de) + ' → ' + esc(d.a) + ': <b>' + eur(d.q) + '</b></li>'; }).join('') + '</ul>';
  if (llista('despeses').length) { var tr = transferencies(saldosDesp()), tot = llista('despeses').filter(function(g){ return g.tipus !== 'liquidacio'; }).reduce(function(a, g){ return a + (+g.eur || 0); }, 0);
    h += '<h2>Despeses en destí</h2><p>Total gastat: <b>' + eur(tot) + '</b> · per persona: <b>' + eur(tot / (M.length || 1)) + '</b></p>' +
      (tr.length ? '<ul>' + tr.map(function(t){ return '<li>' + esc(t.de) + ' ha de tornar <b>' + eur(t.q) + '</b> a ' + esc(t.a) + '</li>'; }).join('') + '</ul>' : '<p>Tothom està al dia.</p>'); }
  var P = llista('tasques').filter(function(t){ return !tascaFeta(t); });
  if (P.length) h += '<h2>Tasques pendents</h2><ul>' + P.sort(ordreTasques).map(function(t){ return '<li>' + esc(t.text) + (t.data ? ' (fins ' + esc(fdC(dn(t.data))) + ')' : '') + '</li>'; }).join('') + '</ul>';
  h += '<p class="peu">Generat el ' + esc(fdL(avuiN())) + ' des de l’organitzador de viatges.</p>';
  var inf = $('#informe'); if (!inf) { inf = document.createElement('div'); inf.id = 'informe'; document.body.appendChild(inf); }
  inf.innerHTML = h; document.body.classList.add('imprimint');
  var titol = document.title; document.title = (c.nom || 'Viatge') + ' - resum';
  var fi = function(){ document.body.classList.remove('imprimint'); document.title = titol; window.removeEventListener('afterprint', fi); };
  window.addEventListener('afterprint', fi);
  setTimeout(function(){ window.print(); setTimeout(fi, 1500); }, 60);
}
/* el botó del PDF també al Resum econòmic */
var pintarDinAnt = pintarDin;
pintarDin = function(){ return pintarDinAnt().replace('<div class="bar"><h2>Resum econòmic</h2></div>', '<div class="bar"><h2>Resum econòmic</h2><button class="chipbtn" data-pdf="1">⬇ Resum en PDF</button></div>'); };

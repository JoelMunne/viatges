/* =================== SOLAPAMENTS ===================
   Dos trajectes alhora, o dos allotjaments la mateixa nit, es marquen perquè es puguin canviar. Es compara l'hora de debò (la universal), i no la que diuen els rellotges de cada lloc:
   un tren que surt a les 15:00 i arriba a les 14:30 d'un altre país no se solapa amb un bus de les 14:45. Si el grup s'ha repartit (cada reserva porta gent diferent), tampoc.
   I si està bé així, es diu un sol cop i ja no torna a sortir (D.config.solapOk) */
var SOL = { k: null, L: [] };
/* de quan a quan va un trajecte, en minuts de l'hora universal (null si no se sap). per: el fus que es fa servir quan no se sap el del lloc */
function quanVa(l, per){ if (l.d0 == null) return null; var a = l.h0 ? hm(l.h0) : null, b = l.h1 ? hm(l.h1) : null, d1 = l.d1 == null ? l.d0 : l.d1, z0 = fusDe(l.o, l.ll0), z1 = fusDe(l.de, l.ll1), s = null, e = null;
  if (modeDe(l.t.tipus) !== 'avio') { z0 = z0 || z1; z1 = z1 || z0; } z0 = z0 || per || ''; z1 = z1 || per || '';   // per terra o per mar, si només se'n sap un, és el mateix
  try { if (a != null && z0) s = l.d0 * 1440 + a - desfas(z0, l.d0, a); if (b != null && z1) e = d1 * 1440 + b - desfas(z1, d1, b); } catch (x) { return null; }
  if (s != null && e != null && e <= s && d1 === l.d0 && !dn((l.torn ? l.t.tornada || {} : l.t).dataArribada)) e += 1440;   // no s'ha dit quin dia arriba: és l'endemà
  if (s == null && e == null) return null; if (s == null) s = e - 1; if (e == null) e = s + 1; return e > s ? [s, e] : null; }
/* quants minuts coincideixen dos trajectes (0 = no se solapen; acabar just quan comença l'altre no compta) */
function coincideixen(a, b){ var A = quanVa(a), B = quanVa(b), av = modeDe(a.t.tipus) === 'avio' || modeDe(b.t.tipus) === 'avio'; if ((!A || !B) && !av) { A = A || quanVa(a, 'UTC'); B = B || quanVa(b, 'UTC'); if (quanVa(a) || quanVa(b)) return 0; }
  if (A && B) return Math.max(0, Math.min(A[1], B[1]) - Math.max(A[0], B[0]));
  /* sense hores, només és segur si l'un comença i acaba amb l'altre a mitges, uns quants dies */
  var din = function(x, y){ return x.d0 > y.d0 && (x.d1 == null ? x.d0 : x.d1) < y.d1; }; return din(a, b) || din(b, a) ? 1440 : 0; }
function gentRes(o){ var s = {}; (o.reserves || []).forEach(function(r){ partics(r).forEach(function(m){ s[m] = 1; }); }); var L = Object.keys(s); return L.length ? L : membres(); }
function junts(a, b){ if (a === b) return true; var B = gentRes(b); return !membres().length || gentRes(a).some(function(m){ return B.indexOf(m) >= 0; }); }
function idSol(k, o, torn){ return k + ':' + o.id + (torn ? ':t' : ''); }
function solapaments(){ var k = VER ? VER + '|' + Object.keys(FUS_XY).length : null; if (k && SOL.k === k) return SOL.L; var L = [], T = trams().filter(function(l){ return !l.llog; }), ok = (D.config || {}).solapOk || [];
  T.forEach(function(a, i){ T.slice(i + 1).forEach(function(b){ if (Math.abs(a.d0 - b.d0) > 40) return; var m = coincideixen(a, b); if (m > 0 && junts(a.t, b.t)) L.push({ k: 'T', a: a, b: b, A: idSol('T', a.t, a.torn), B: idSol('T', b.t, b.torn), m: m, n: Math.max(a.d0, b.d0), clau: [[a, b].map(function(l){ return idSol('T', l.t, l.torn) + '@' + [l.d0, l.h0, l.d1, l.h1].join(','); }).sort().join('|')][0] }); }); });
  var H = llista('allotjaments').filter(function(o){ return dn(o.entrada) != null && dn(o.sortida) != null; });
  H.forEach(function(a, i){ H.slice(i + 1).forEach(function(b){ var de = Math.max(dn(a.entrada), dn(b.entrada)), fi = Math.min(dn(a.sortida), dn(b.sortida)); if (fi > de && junts(a, b)) L.push({ k: 'A', a: a, b: b, A: idSol('A', a), B: idSol('A', b), n: de, fi: fi, nits: fi - de, clau: [a, b].map(function(o){ return idSol('A', o) + '@' + o.entrada + ',' + o.sortida; }).sort().join('|') }); }); });
  L = L.filter(function(x){ return ok.indexOf(x.clau) < 0; }); L.sort(function(x, y){ return x.n - y.n; }); SOL = { k: k, L: L }; return L; }
/* els dies que tenen algun solapament: { dia: 1 } */
function diesSol(){ var X = {}; solapaments().forEach(function(s){ for (var n = s.n; n < (s.fi || s.n + 1); n++) X[n] = 1; }); return X; }

/* ---------- com es diu ---------- */
function elNom(t){ t = nomTipus(t); t = t.charAt(0).toLowerCase() + t.slice(1); return (/^(moto|barca|llanxa|furgo|bici)/.test(t) ? 'la ' : /^[aeiouhàèéíòóú]/.test(t) ? 'l’' : 'el ') + t; }
function ambQue(s, id){ var o = s.A === id ? s.b : s.a; return s.k === 'A' ? o.nom || 'l’altre allotjament' : elNom(o.t.tipus) + (o.h0 ? ' de les ' + o.h0 : ' a ' + nomCurt(o.de || '?')); }
function nitsSol(s){ return s.nits === 1 ? 'la nit del ' + curtDia(s.n) : s.nits + ' nits'; }
/* l'avís que surt a la targeta d'un trajecte o d'un allotjament */
function avisSol(k, o, torn){ var id = idSol(k, o, torn), L = solapaments().filter(function(s){ return s.A === id || s.B === id; }); if (!L.length) return '';
  return '<button type="button" class="pin anar sol" data-sol="' + esc(L[0].clau) + '">' + ico('warning') + '<span>' + (L.length > 1 ? 'Se solapa amb ' + L.length + (k === 'A' ? ' allotjaments' : ' trajectes') : 'Se solapa amb ' + esc(ambQue(L[0], id))) + '</span></button>'; }

/* ---------- la finestra: quant coincideixen i quin dels dos es canvia ---------- */
function obreSol(clau){ var s = solapaments().filter(function(x){ return x.clau === clau; })[0]; if (!s) return; var T = s.k === 'T', h = '', fil, edita = potEditar();
  var tros = function(x, y){ return 'left:' + (x * 100).toFixed(2) + '%;width:' + (y * 100).toFixed(2) + '%'; };
  if (T) { var A = quanVa(s.a) || quanVa(s.a, 'UTC'), B = quanVa(s.b) || quanVa(s.b, 'UTC'); if (A && B) { var i = Math.min(A[0], B[0]), f = Math.max(A[1], B[1]), am = Math.max(30, f - i), p = function(m){ return (m - i) / am; };
      h = '<div class="so-l" aria-hidden="true"><span class="so-x" style="' + tros(p(Math.max(A[0], B[0])), (Math.min(A[1], B[1]) - Math.max(A[0], B[0])) / am) + '"></span>' + [[A, s.a], [B, s.b]].map(function(x){ return '<i style="' + tros(p(x[0][0]), Math.max(.02, (x[0][1] - x[0][0]) / am)) + '" class="m-' + modeDe(x[1].t.tipus) + '"></i>'; }).join('') + '</div>'; } }
  else { var e0 = Math.min(dn(s.a.entrada), dn(s.b.entrada)), s1 = Math.max(dn(s.a.sortida), dn(s.b.sortida)), n = s1 - e0, dies = ''; if (n <= 14) for (var d = e0; d < s1; d++) dies += '<b' + (d >= s.n && d < s.fi ? ' class="xc"' : '') + '>' + dd(d).getUTCDate() + '</b>';
    h = (dies ? '<div class="so-d" aria-hidden="true">' + dies + '</div>' : '') + '<div class="so-l" aria-hidden="true"><span class="so-x" style="' + tros((s.n - e0) / n, s.nits / n) + '"></span>' + [s.a, s.b].map(function(o){ return '<i style="' + tros((dn(o.entrada) - e0) / n, (dn(o.sortida) - dn(o.entrada)) / n) + '" class="c-A"></i>'; }).join('') + '</div>'; }
  var quant = T ? s.m >= 1440 && !(quanVa(s.a) && quanVa(s.b)) ? 'Els dies no quadren' : s.m < 2 ? 'L’un surt abans que l’altre hagi arribat' : 'Coincideixen ' + estonaT(Math.round(s.m)) : 'Coincideixen ' + (s.nits === 1 ? nitsSol(s) : nitsSol(s) + ', del ' + curtDia(s.n) + ' al ' + curtDia(s.fi));
  fil = [s.a, s.b].map(function(x){ var o = T ? x.t : x, tit = T ? nomCurt(x.o || '?') + ' → ' + nomCurt(x.de || '?') : o.nom || 'Allotjament', sub = T ? [fdC(x.d0), horesSol(x), duraT(x)] : [o.ciutat, rangCurt(dn(o.entrada), dn(o.sortida)), nitsT(dn(o.sortida) - dn(o.entrada))];
    return '<li><i class="rv-ic ' + (T ? 'm-' + modeDe(o.tipus) : 'c-A') + '" aria-hidden="true">' + (T ? icTram(x) : miniRes('A', o, icE(aIcon(o.tipus)))) + '</i><span><b>' + esc(tit) + '</b><small>' + punts(sub) + '</small></span>' + (edita ? '<button type="button" class="btn sec" data-solc="' + s.k + ':' + esc(o.id) + '">Canviar</button>' : '') + '</li>'; }).join('');
  obrirFull(T ? 'Dos trajectes alhora' : s.nits === 1 ? 'Dos llocs per dormir la mateixa nit' : 'Dos llocs per dormir alhora', '<section class="so"><p class="so-q">' + ico('warning') + '<b>' + esc(quant) + '</b></p>' + h + '<ul>' + fil + '</ul><p class="so-n">' + (T ? 'Ja compta el canvi d’hora. ' : '') + 'Si aneu repartits, marca a cada reserva qui hi va i l’avís se’n va sol.</p></section>', '<span class="sp"></span>' + (edita ? '<button type="button" class="btn sec" data-solok="' + esc(clau) + '">Està bé així</button>' : '<button class="btn sec" id="cancel">Tancar</button>')); }
function horesSol(l){ return l.h0 && l.h1 ? l.h0 + ' – ' + l.h1 + (l.d1 > l.d0 ? ' (+' + (l.d1 - l.d0) + ')' : '') : l.h0 ? 'surt ' + l.h0 : l.h1 ? 'arriba ' + l.h1 : ''; }
SERV.webSolapOk = function(clau){ return VIATGE.canviar(function(S){ potEditarS(S); var c = S.config, L = (c.solapOk || []).filter(function(x){ return x !== clau; }); L.push(String(clau).slice(0, 300)); c.solapOk = L.slice(-60); }).then(function(){ return SV.copia(VIATGE.estat); }); };
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-sol],[data-solc],[data-solok]'); if (!b || !D) return; var d = b.dataset; e.preventDefault(); e.stopPropagation();
  if (d.sol) obreSol(d.sol); else if (d.solok) desarAmb(call('webSolapOk', d.solok), 'Fet: ja no es marcarà').catch(function(){}); else { var p = d.solc.split(':'), k = KIND_INV[p[0]], o = llista(k).filter(function(x){ return String(x.id) === p.slice(1).join(':'); })[0]; if (o) { tancar(); formulari(k, o); } } }, true);

/* ---------- al formulari: abans de desar-ho ja es diu amb què se solaparia ---------- */
function solForma(){ if (!FRM || FRM.k === 'activitats' || !D) return; var T = FRM.k === 'transports', id = FRM.o.id, qui = { reserves: FRM.o.reserves }, H = [];
  var posa = function(w, on, t){ var p = $('#sol_' + w); if (!p) { if (!t || !on) return; on.insertAdjacentHTML('afterend', '<p class="fdur mal fsol" id="sol_' + w + '" role="status"></p>'); p = $('#sol_' + w); } p.hidden = !t; if (t) { var x = ico('warning') + '<span>' + t + '</span>'; if (p.innerHTML !== x) p.innerHTML = x; } };
  if (T) { ['f', 't'].forEach(function(w){ var g = $('#' + w + '_horaArribada'); g = g && g.closest('.fg'); if (!g) return; if (w === 't' && !val('f_torn')) { posa(w, g, ''); return; }
      var a = $('#f_origen'), b = $('#f_desti'), x; if (w === 't') { x = a; a = val('t_origen') ? $('#t_origen') : b; b = val('t_desti') ? $('#t_desti') : x; }
      var l = { o: a.value.trim(), de: b.value.trim(), ll0: a._ll, ll1: b._ll, d0: dn(val(w + '_dataSortida')), h0: val(w + '_horaSortida'), d1: dn(val(w + '_dataArribada')), h1: val(w + '_horaArribada'), torn: w === 't', t: { tipus: val('f_tipus'), dataArribada: val(w + '_dataArribada'), tornada: { dataArribada: val('t_dataArribada') } } }; if (l.d1 == null) l.d1 = l.d0;
      var X = l.d0 == null || w === 'f' && esLloguer({ tipus: val('f_tipus'), origen: l.o, desti: l.de, dataSortida: val('f_dataSortida'), dataArribada: val('f_dataArribada') }) ? [] : trams().filter(function(y){ return !y.llog && String(y.t.id) !== String(id || '') && Math.abs(y.d0 - l.d0) < 40 && coincideixen(l, y) > 0 && junts(qui, y.t); });
      posa(w, $('#dur_' + w) || g, X.length ? 'Se solapa amb ' + esc(elNom(X[0].t.tipus) + (X[0].h0 ? ' de les ' + X[0].h0 : '')) + ' (' + esc(nomCurt(X[0].o || '?') + ' → ' + nomCurt(X[0].de || '?')) + ')' + (X.length > 1 ? ' i ' + (X.length - 1) + ' més' : '') + '.' : ''); }); return; }
  var g2 = $('#f_sortida'), e = dn(val('f_entrada')), s = dn(val('f_sortida')); g2 = g2 && g2.closest('.fg'); if (!g2) return;
  if (e != null && s != null && s > e) H = llista('allotjaments').filter(function(o){ return String(o.id) !== String(id || '') && dn(o.entrada) != null && dn(o.sortida) != null && Math.min(s, dn(o.sortida)) > Math.max(e, dn(o.entrada)) && junts(qui, o); });
  posa('a', g2, H.length ? 'Alguna d’aquestes nits ja teniu ' + H.slice(0, 2).map(function(o){ return '<b>' + esc(o.nom || 'un altre allotjament') + '</b>'; }).join(' i ') + '.' : ''); }
['input', 'change', 'click'].forEach(function(t){ $('#modal').addEventListener(t, function(e){ if (FRM && (t !== 'click' || e.target.closest('[data-mch],[data-mtot],.sug-i'))) setTimeout(solForma, 30); }); });
var formulariSol = formulari; formulari = function(k, o){ var r = formulariSol(k, o); if (FRM && k !== 'activitats' && FRM.o && FRM.o.id) solForma(); return r; };

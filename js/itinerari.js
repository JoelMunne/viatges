/* =================== ITINERARI: la ruta, parada per parada ===================
   Cada parada porta el mateix número que al mapa: on dormiu i què hi feu. Entre parada i parada, com s'hi va.
   El que encara falta per reservar (nits sense allotjament, trajectes sense transport) surt al lloc on toca.
   A l'esquerra hi ha els dies, de dalt a baix: cada cosa és al costat del seu. Els trajectes són bitllets (a quina hora i d'on se surt, a quina hora i on s'arriba) i les parades, fitxes amb foto.
   De cada cosa només se'n veu l'essencial: tocant-la s'obre a part, en una finestra, amb els detalls, els arxius i els botons (fitxa.js). Tocant la foto surt el que es pot fer amb aquell lloc. */
var ICO_FER = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.300"/><path d="M15.800 8.200l-2.100 5.500-5.500 2.100 2.100-5.500z"/></svg>';   // una brúixola
var ICO_PUNTS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5.500" cy="12" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="18.500" cy="12" r="1.900"/></svg>';
var ICO_LUPA = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/></svg>';

/* les despeses «Activitats i entrades» també són plans: surten al calendari i a l'itinerari el dia que toquen */
function plansDesp(){ return despesesDia().filter(function(g){ return subDe(g).sub === 'entrades' && dn(g.data) != null; }).map(function(g){ return { id: g.id, nom: g.concepte || 'Activitat', data: g.data, hora: g.hora || '', horaFi: g.horaFi || '', desp: g }; }); }
/* «10:00», o «10:00 – 13:30» si se sap quan s'acaba */
function horesAct(o){ return o.hora ? o.hora + (o.horaFi ? ' – ' + o.horaFi : '') : ''; }

/* nits de [a, b) que no tenen allotjament ni es passen viatjant, juntes per trams */
function nitsBuides(a, b, T){ var out = [];
  for (var k = a; k < b; k++) { if (hotelNit(k) || T.some(function(l){ return l.d0 <= k && k < l.d1; })) continue; var u = out[out.length - 1]; if (u && u.a === k) u.a = k + 1; else out.push({ de: k, a: k + 1 }); }
  return out; }
/* tenir-hi el vol d'arribada i el de tornada no vol dir dormir-hi: una parada surt amb foto (al calendari, a l'itinerari i al mapa) quan ja hi ha alguna nit amb allotjament. «llit»: quantes en té */
function nitsLlit(de, a){ var n = 0; for (var k = de; k < a; k++) if (hotelNit(k)) n++; return n; }
/* aquell dia se sap del cert que s'hi és: s'hi arriba, se'n surt, s'hi dorm o hi ha un pla */
/* les primeres nits que encara no tenen on dormir: [entrada, sortida]. Si no se sap on sereu, només la primera */
function primerForat(){ var r = null; try { rutaIti().some(function(x){ if (x.t === 'parada' && x.B && x.B.length) r = [x.B[0].de, x.B[0].a]; else if (x.t === 'falta' && x.nits) r = [x.B[0].de, x.B[0].de + 1]; return !!r; }); } catch (e) {} return r; }
function hiEs(x, n){ return x.de <= n && n <= x.a && (n === x.de || n === x.a || !!hotelNit(n) || !!hotelNit(n - 1) || x.X.some(function(o){ return dn(o.data) === n; })); }
function quantesNits(B){ return B.reduce(function(s, x){ return s + x.a - x.de; }, 0); }
/* dos llocs a menys de 60 km (de l'aeroport al poble, per exemple): no cal avisar que falta el transport */
function llocsJunts(a, b){ var A = llocDe(a), B = llocDe(b); return !!(A && B && km([A.lat, A.lon], [B.lat, B.lon]) < 60); }

/* la llista de tot el que es pinta, en ordre: casa · tram · parada · falta… */
function rutaIti(){
  var P = paradesRuta(), T = P.T, n = P.length, r = rang(), N = [], surt = {}, arriba = {}, H = {}, X = {};
  var posa = function(M, i, x){ (M[i] = M[i] || []).push(x); }, maxDe = function(L, c){ return Math.max.apply(null, L.map(function(l){ return l[c]; })); };
  var ara = function(d, h){ var i = P.ini || !n ? -1 : 0; P.forEach(function(p, j){ if (p.n1 < d || (p.n1 === d && p.h1 <= h)) i = j; }); return P.fi && (P.fi.n1 < d || (P.fi.n1 === d && P.fi.h1 <= h)) ? n : i; };   // a quina parada s'és en aquell moment
  /* cada trajecte va darrere de la parada d'on surt. Un aeroport o una estació no són parades: si se surt d'un, el trajecte va just abans d'on arriba */
  T.forEach(function(l){ var a = l.eo.i, b = l.ed.i; if (a == null) a = b != null ? Math.max(-1, b - 1) : ara(l.d0, l.eo.h);
    if (b == null && a + 1 < n && P[a + 1].n1 - l.d1 <= 1) b = a + 1;
    posa(surt, a, l); if (b != null) { arriba[b] = 1; l.fins = b; } });
  P.ev.forEach(function(e){ if (e.a) posa(H, e.i != null ? e.i : ara(e.n, e.h), e.a); });
  var fiDe = function(i){   // l'últim dia que s'és a la parada: quan se'n surt o, si no hi ha transport, quan s'acaba l'allotjament
    if (surt[i]) return maxDe(surt[i], 'd0');
    var p = i < 0 ? P.ini : i >= n ? P.fi : P[i], s = (H[i] || []).map(function(a){ return dn(a.sortida); }).filter(function(x){ return x != null; });
    // arribar a un lloc no vol dir quedar-s'hi: sense allotjament (o un pla un altre dia allà mateix), les nits de després queden per decidir
    if (i >= 0 && i < n) (X[i] || []).forEach(function(x){ if (String(x.ciutat || '').trim().toLowerCase() === p.c.toLowerCase()) s.push(dn(x.data)); });
    return Math.max.apply(null, s.concat(p ? [p.n2] : [])); };
  llista('activitats').filter(function(x){ return dn(x.data) != null; }).concat(plansDesp(), plansLloguer()).sort(function(a, b){ return dn(a.data) - dn(b.data) || hm(a.hora) - hm(b.hora); }).forEach(function(x){
    var d = dn(x.data), i = ara(d, x.hora ? hm(x.hora) : 1200), c = String(x.ciutat || '').trim().toLowerCase();
    if (c) P.forEach(function(p, j){ if (p.c.toLowerCase() === c && p.n1 <= d && d <= fiDe(j)) i = j; });   // un dia de viatge, a la ciutat que diu l'activitat
    posa(X, i, x); });
  var casa = function(i, c, dia, fi){ N.push({ t: 'casa', c: c, n: dia, fi: fi, H: H[i] || [], X: X[i] || [], i: i }); }, tramsDe = function(i){ (surt[i] || []).forEach(function(l){ N.push({ t: 'tram', l: l }); }); };
  var falta = function(B, sense, a, b, n0, n1, torna){ if (B.length || sense) N.push({ t: 'falta', B: B, nits: quantesNits(B), sense: sense, c0: a, c1: b, n0: n0, n1: n1, torna: torna }); };

  // d'on se surt, i des de quin dia compten les nits
  var d0 = r ? r[0] : 0, d1 = r ? r[1] : 0, ultims = n || surt[-1] ? surt[n - 1] : null;
  if (P.ini || surt[-1]) { d0 = fiDe(-1); casa(-1, P.ini ? P.ini.c : surt[-1][0].o, d0, false); }
  else if (n && r) falta(nitsBuides(r[0], P[0].n1, T), false, '', P[0].c, r[0], P[0].n1);
  tramsDe(-1);
  if (n && (P.ini || surt[-1])) falta(nitsBuides(d0, P[0].n1, T), !arriba[0] && !llocsJunts(P.ini ? P.ini.c : '', P[0].c), P.ini ? P.ini.c : '', P[0].c, d0, P[0].n1, false);
  for (var i = 0; i < n; i++) {
    var de = P[i].n1, a = Math.max(de, fiDe(i)), seg = i + 1 < n ? P[i + 1] : P.fi;
    N.push({ t: 'parada', i: i, c: P[i].c, de: de, a: a, nits: a - de, llit: nitsLlit(de, a), H: H[i] || [], X: X[i] || [], B: nitsBuides(de, i + 1 < n && seg.n1 > de ? Math.min(a, seg.n1) : a, T) });
    tramsDe(i);
    if (!seg) continue;
    var sense = T.length > 0 && !arriba[i + 1] && seg.n1 >= a, B = nitsBuides(a, seg.n1, T), prop = sense && llocsJunts(P[i].c, seg.c);
    falta(B, sense && !prop, P[i].c, seg.c, a, seg.n1, false); if (!B.length && prop) N.push({ t: 'prop' }); }
  // el final: s'ha tornat a casa, o encara falta la tornada
  if (P.fi) { d1 = P.fi.n1; casa(n, P.fi.c, d1, true); tramsDe(n); }
  else if (ultims) { var u = ultims[ultims.length - 1], c = P.ini ? P.ini.c.toLowerCase() : ''; if (c && String(u.de || '').toLowerCase().indexOf(c) >= 0) { d1 = u.d1; casa(n, u.de, d1, true); } else falta(nitsBuides(maxDe(ultims, 'd1'), d1, T), false, '', '', 0, 0, false); }
  else if (n) falta(nitsBuides(Math.max(P[n - 1].n1, fiDe(n - 1)), d1, T), !!P.ini, P[n - 1].c, P.ini ? P.ini.c : '', Math.max(P[n - 1].n1, fiDe(n - 1)), d1, true);
  else if (H[-1] || X[-1]) { N.push({ t: 'solt', H: H[-1] || [], X: X[-1] || [] }); falta(nitsBuides(d0, d1, T), false, '', '', 0, 0, false); }
  // les nits del viatge: quantes en tenen i quantes no
  var fetes = 0, plans = 0; for (var k = d0; k < d1; k++) { var hn = hotelNit(k); if (hn) { if (hn.pla) plans++; else fetes++; } }
  N.nits = fetes; N.plans = plans; N.buides = quantesNits(nitsBuides(d0, d1, T)); N.senses = N.filter(function(x){ return x.sense; }).length; N.tplans = T.filter(function(l){ return l.t.pla; }).length; N.d0 = d0; N.d1 = d1; N.T = T;
  return N; }

/* ---------- com es pinta ---------- */
function pintarIti(){
  var h = '<div class="col"><div class="bar"><h2>Itinerari</h2></div>', N = rutaIti();   // la mateixa columna al mòbil i a l'ordinador
  if (!N.length) return h + '<div class="empty">L’itinerari és buit. Toca el botó verd per posar-hi el primer vol o allotjament.</div>' + peuCanc() + '</div>';
  DIA_ITI = MES_ITI = null; var avui = dn(SV.avui()), tot = N.nits + N.buides + N.plans, falten = N.senses + N.tplans, forats = foratsIdees(N), cos = N.map(function(x, j){ return NODE[x.t](x, N, j, avui); }).join(''), ple = !N.buides && !N.plans && !falten;
  var res = tot ? '<div class="it-res"><div class="rl-cap"><span>' + (ple ? '✓ <b>Tot reservat</b>' : '<b>' + N.nits + ' de ' + tot + '</b> ' + (tot === 1 ? 'nit reservada' : 'nits reservades')) + '</span>' +
    (falten ? '<span>' + (falten === 1 ? 'Falta <b>1</b> trajecte' : 'Falten <b>' + falten + '</b> trajectes') + '</span>' : ple ? '<span>' + nitsT(tot) + '</span>' : '') + '</div>' + liniaRuta(N, avui) + accionsIti(N, forats) + '</div>' : '';
  return h + res + '<div class="rv">' + cos + '</div>' + peuCanc() + '</div>'; }

/* el que val per a tot el viatge, un sol cop i a dalt: omplir el que falta i buscar què fer. De cada lloc en concret, tocant la seva foto */
function accionsIti(N, forats){ var on = N.some(function(x){ return x.t === 'parada' && x.nits; });
  return forats.length || on ? '<div class="it-ac">' + (forats.length ? '<button data-idees="' + forats[0].id + '">' + ICO_IA + '<span>Omplir ' + (forats.length === 1 ? 'el forat' : 'els ' + forats.length + ' forats') + '</span></button>' : '') + (on ? '<button data-fer="">' + (forats.length ? ICO_FER : ICO_IA) + '<span>Què fer' + (forats.length ? '' : ' als llocs on aneu') + '</span></button>' : '') + '</div>' : ''; }
function nitsT(n){ return n + (n === 1 ? ' nit' : ' nits'); }
/* la columna dels dies: cada dia surt un sol cop, al costat de la primera cosa que s'hi fa */
var DIA_ITI = null, MES_ITI = null;   // l'últim dia i l'últim mes que s'han escrit
function diaIti(n){ if (n == null || n === DIA_ITI) return ''; DIA_ITI = n; var d = dd(n), a = dn(SV.avui());
  return '<time class="rd' + (n === a ? ' avui' : n < a ? ' passat' : '') + '" datetime="' + ds(n) + '"><small>' + (n === a ? 'avui' : WD[d.getUTCDay()]) + '</small><b>' + d.getUTCDate() + '</b>' + (MES_ITI === d.getUTCMonth() ? '' : '<small>' + MO[MES_ITI = d.getUTCMonth()] + '</small>') + '</time>'; }
/* el viatge d'una ullada: cada parada amb la seva foto i, entremig, com s'hi va. El cercle verd ja té on dormir; a ratlles, el que falta (sense foto, si no hi ha cap nit reservada). Tocant-ho es va a aquella part */
function liniaRuta(N, avui){
  var h = '', con = null, abans = '';
  var node = function(cl, on, cercle, nom, sub, t){ var d = cercle + '<b>' + nom + '</b><small>' + sub + '</small>', petit = /^(casa|pas)\b/.test(cl);
    if (abans) h += '<li class="rl-t' + (con && con.f ? ' falta' : '') + (abans === 'p' ? ' ps' : '') + (petit ? ' ns' : '') + '" aria-hidden="true">' + (con && con.ic ? '<i>' + con.ic + '</i>' : '') + '</li>'; abans = petit ? 'p' : 'g'; con = null;
    h += '<li class="rl-n ' + cl + '">' + (on ? '<button data-nit="' + on + '" title="' + esc(t) + '" aria-label="' + esc(t) + '">' + d + '</button>' : '<span>' + d + '</span>') + '</li>'; };
  N.forEach(function(x, j){
    if (x.t === 'casa') node('casa', '', '<i class="rl-f"></i>', esc(x.c), curtDia(x.n), '');
    else if (x.t === 'tram') con = { ic: icTram(x.l), f: x.l.t.pla };
    else if (x.t === 'prop') con = {};
    else if (x.t === 'falta') { if (!x.nits) { con = { f: 1, ic: '?' }; return; } con = { f: 1 };
      node('falta', 'f-' + j, '<i class="rl-f">' + x.nits + '</i>', x.nits === 1 ? 'nit' : 'nits', 'per decidir', nitsT(x.nits) + ' per decidir, ' + rangCurt(x.B[0].de, x.B[x.B.length - 1].a)); con = { f: 1 }; }
    else if (x.t === 'parada') { var pl = 0; for (var k = x.de; k < x.a; k++) { var hn = hotelNit(k); if (hn && hn.pla) pl++; } var fa = quantesNits(x.B) + pl, hi = avui < Math.max(x.a, x.de + 1) && hiEs(x, avui), pas = pasT(N, j) || 'de pas', t = x.c + ', ' + rangCurt(x.de, x.a) + ', ' + (x.nits ? nitsT(x.nits) + (fa ? ' (' + (fa === x.nits ? 'per reservar' : fa + ' per reservar') + ')' : '') : pas);
      if (!x.nits) node('pas', 'p-' + x.i, '<i class="rl-f">' + (x.i + 1) + '</i>', esc(x.c), pas, t);
      else if (!x.llit) node('pas fa' + (hi ? ' hi' : ''), 'p-' + x.i, '<i class="rl-f">' + (x.i + 1) + '</i>', esc(x.c), hi ? 'Hi sou avui' : (fa === 1 ? 'falta ' : 'falten ') + nitsT(fa), t);
      else node((fa ? 'mig' : 'ple') + (hi ? ' hi' : ''), 'p-' + x.i, '<i class="rl-f" data-fotoc="' + esc(x.c) + '" style="--c:' + fosc(color(x.c)) + '"><em>' + (x.i + 1) + '</em></i>', esc(x.c), hi ? 'Hi sou avui' : nitsT(x.nits), t); } });
  return '<div class="rl-w"><ol class="rl">' + h + '</ol></div>'; }
var NODE = {
  /* la ciutat d'on se surt i on es torna. En sortir ja ho diu el primer bitllet; en tornar, s'acaba el viatge */
  casa: function(x, N, j, avui){ var hi = x.H.length || x.X.length; if (!x.fi && !hi && N[j + 1] && N[j + 1].t === 'tram') return '';
    return '<div class="rv-casa">' + diaIti(x.n) + '<i aria-hidden="true">' + ICO_CASA + '</i><b>' + esc(x.c) + '</b><span>' + (x.fi ? 'Fi del viatge' : 'Sortida') + '</span></div>' + (hi ? '<section class="rv-p" style="--c:' + color(x.c) + '">' + filesDia(x, null, avui) + '</section>' : ''); },
  solt: function(x, N, j, avui){ return '<section class="rv-p">' + filesDia(x, null, avui) + '</section>'; },
  parada: function(x, N, j, avui){
    var num = '<span class="rv-num' + (x.H.length ? '' : ' buit') + '">' + (x.i + 1) + '</span>', mes = '<button class="rv-lloc" data-lloc="' + x.i + '" aria-label="' + esc(x.c) + ': què fer-hi, veure-ho al mapa…"><i>' + ICO_PUNTS + '</i></button>';
    var hi = hiEs(x, avui) && (avui < x.a || (avui === x.a && !N.slice(j + 1).some(function(y){ return y.t === 'parada' && y.de <= avui; })));
    var cap = '<h3>' + esc(x.c) + (hi ? ' <em>Hi sou avui</em>' : '') + '</h3>';
    // de pas: només se'n surt o s'hi fa escala, sense dormir-hi
    if (!x.nits && !x.H.length && !x.X.length) return '<div class="rv-pas' + (hi ? ' ara' : '') + '" id="p-' + x.i + '" data-p="' + x.i + '">' + diaIti(x.de) + num + cap + '<span>' + esc(escala(x, N, j)) + '</span>' + mes + '</div>';
    // s'hi arriba i se'n surt, però encara no hi ha cap nit reservada: el lloc en una línia i, a sota i a ratlles, les nits que falten
    if (x.nits && !x.llit && !x.H.length && !x.X.length) return '<div class="rv-pas' + (hi ? ' ara' : '') + '" id="p-' + x.i + '" data-p="' + x.i + '">' + diaIti(x.de) + num + cap + '<span>' + rangCurt(x.de, x.a) + '</span>' + mes + '</div>' +
      x.B.map(function(b){ return '<div class="rv-falta' + (b.de <= avui && avui < b.a ? ' ara' : '') + '">' + diaIti(b.de) + nitsSenseLlit(x, b, 'rv-fb') + '</div>'; }).join('');
    var dorm = x.llit || x.H.length || !x.nits, foto = dorm ? fotoDe(x.c) : null, dia = diaIti(x.de);
    return '<section class="rv-p' + (hi ? ' ara' : '') + (foto ? ' amb-foto' : '') + '" id="p-' + x.i + '" data-p="' + x.i + '"' + (dorm ? ' data-foto="' + esc(x.c) + '"' : '') + ' style="--c:' + color(x.c) + '">' + dia + '<header>' + (foto ? fotoHtml(foto, true) : '') + (x.nits && dorm ? '<em class="rv-tm" tabindex="0" role="button" data-cw="' + x.i + '" hidden></em>' : '') + num + cap + '<span class="rv-d"><b>' + rangCurt(x.de, x.a) + '</b>' + (x.nits ? '<small>' + nitsT(x.nits) + '</small>' : '') + '</span>' + mes + '</header>' +
      filesDia(x, x, avui) + '</section>'; },
  tram: function(x, N, j, avui){ return filaTram(x.l, avui); },
  prop: function(){ return '<div class="rv-prop" aria-hidden="true"></div>'; },
  /* encara no hi ha res reservat: nits sense lloc on dormir i/o sense saber com s'hi va */
  falta: function(x, N, j, avui){ var ara = x.B.some(function(b){ return b.de <= avui && avui < b.a; });
    var tit = x.nits ? nitsT(x.nits) + ' per decidir' : x.torna ? 'Falta la tornada a ' + esc(x.c1) : esc(deN(x.c0)).replace(/^d/, 'D') + ' a ' + esc(x.c1);
    var sub = x.nits ? punts([rangCurt(x.B[0].de, x.B[x.B.length - 1].a), x.torna && x.c1 ? 'i falta la tornada a ' + x.c1 : x.c0 && x.c1 ? 'entre ' + x.c0 + ' i ' + x.c1 : '']) : 'Sense transport apuntat';
    var fa = x.nits ? 'data-idees="f-' + j + '"' : x.c0 && x.c1 ? cercaCami(x.c0, x.c1, x.n1) : '', cos = '<span class="rv-ic" aria-hidden="true">' + ico(x.nits ? 'bedtime' : 'commute') + '</span><span class="rv-t"><b>' + tit + '</b><small>' + sub + '</small></span>';
    return '<div class="rv-falta' + (ara ? ' ara' : '') + '" id="f-' + j + '">' + diaIti(x.nits ? x.B[0].de : x.n1) + (fa ? '<button class="rv-fb" ' + fa + '>' + cos + (x.nits ? vaCap('Idees', 'ia') : vaCap('Buscar')) + '</button>' : '<div class="rv-fb">' + cos + '</div>') + '</div>'; }
};
/* tot el que hi ha en una parada, per ordre: on es dorm, les nits que falten i el que s'hi fa */
function filesDia(x, p, avui){ var L = x.H.map(function(a){ return [dn(a.entrada), 0, function(){ return filaHotel(a, p, avui); }]; }).concat((x.B || []).map(function(b){ return [b.de, 1, function(){ return nitsSenseLlit(x, b, 'rv-buit', diaIti(b.de)); }]; }),
    x.X.map(function(o){ return [dn(o.data), 2 + (o.hora ? hm(o.hora) : 720), function(){ return filaPla(o, x.c || '', avui); }]; }));
  return L.sort(function(a, b){ return (a[0] || 0) - (b[0] || 0) || a[1] - b[1]; }).map(function(y){ return y[2](); }).join(''); }
/* unes nits que encara no tenen allotjament: tocant-ho es busca on dormir */
function nitsSenseLlit(x, b, cl, dia){ return '<button class="' + cl + '" ' + cercaLlit(x.c, b.de, b.a) + '>' + (dia || '') + '<span class="rv-ic" aria-hidden="true">' + ico('bedtime') + '</span><span class="rv-t"><b>' + nitsT(b.a - b.de) + ' sense allotjament</b>' + (x.B.length > 1 || x.H.length ? '<small>' + rangCurt(b.de, b.a) + '</small>' : '') + '</span>' + vaCap('Buscar') + '</button>'; }
/* un lloc sense cap nit apuntada. Si al costat hi ha nits per decidir no es pot dir que hi esteu «de pas»: només se sap que hi arribeu o que en sortiu */
function pasT(N, j){ var x = N[j]; if (!x || x.t !== 'parada' || x.nits) return ''; var nits = function(y){ return !!(y && y.t === 'falta' && y.nits); }, a = nits(N[j - 1]), b = nits(N[j + 1]); return a === b ? '' : a ? 'en sortiu' : 'hi arribeu'; }
/* acabeu d'arribar a un lloc i encara no sabeu on dormireu: es pot buscar allà mateix. Quantes nits, es tria a la finestra */
function cercaForat(N, j){ var x = N[j], a = N[j - 1], b = x.B[0]; return b && pasT(N, j - 1) === 'hi arribeu' ? botoCerca(cercaLlit(a.c, b.de, Math.min(b.de + 3, b.a), '', '', b.a)) : ''; }
/* quanta estona s'està en un lloc de pas, si se saben les hores */
function escala(x, N, j){ var a = N[j - 1], b = N[j + 1], p = pasT(N, j); if (p) return p; if (!a || !b || a.t !== 'tram' || b.t !== 'tram' || !a.l.h1 || !b.l.h0) return 'de pas';
  var m = (b.l.d0 - a.l.d1) * 1440 + hm(b.l.h0) - hm(a.l.h1); return m > 0 && m <= 1440 ? 'escala de ' + (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min') : 'de pas'; }
/* on porta una fila que falta per decidir: és text, no un botó a part, perquè es toca tota la fila */
function vaCap(t, cl){ return '<span class="rv-va' + (cl ? ' ' + cl : '') + '">' + t + CHEV + '</span>'; }
function botoIdees(id){ return '<button class="chipbtn ia" data-idees="' + id + '">' + ICO_IA + 'Idees</button>'; }

/* una fila: què és, quan i, si en falta, el pagament. Tocant-la s'obre la reserva, sola, amb tota la resta (fitxa.js), com al calendari */
function filaIti(f){ var cap = f.cap || '<span class="rv-ic" aria-hidden="true">' + f.ic + '</span><span class="rv-t"><b>' + esc(f.tit) + '</b>' + (f.sub ? '<small>' + f.sub + '</small>' : '') + '</span>';
  return '<article class="rv-f ' + f.cl + (f.peu ? ' amb-peu' : '') + '" id="' + f.id + '">' + diaIti(f.n) + '<div class="rv-top"><button type="button" class="rv-cap" data-cres="' + f.id.replace(/-f$/, '') + '" aria-haspopup="dialog">' + cap + (f.arx ? '<span class="rv-clip" title="Té arxius">' + CLIP + '</span>' : '') + CHEV + '</button>' + (f.enll || '') + (f.peu ? '<div class="rv-peu">' + f.peu + '</div>' : '') + '</div></article>'; }
function arxIti(o){ return (o.arxius || []).map(function(f){ return f.id ? '<button class="chipbtn" data-fitxer="' + esc(f.id) + '">' + ico('description') + '<span>' + esc(f.nom) + '</span></button>' : '<a class="chipbtn" target="_blank" rel="noopener" href="' + esc(f.url) + '">' + ico('description') + '<span>' + esc(f.nom) + '</span></a>'; }).join(''); }
function editaIti(k, o, nom){ return potEditar() ? '<button class="chipbtn" data-obre="' + k + ':' + esc(o.id) + '" aria-label="Editar ' + esc(nom) + '">Editar</button>' : ''; }
function cancelIti(o){ return fet('Cancel·lació', o.cancelFins && !(FILA_NUA && potCancelar(o)) ? 'gratis fins ' + fdC(dn(o.cancelFins)) : '') + fet('Notes', notesDe(o)); }

/* el que encara s'ha de reservar: els preus d'avui, apuntar la reserva quan estigui feta i treure-ho */
function peuPla(k, o, cerca){ var u = /^https:\/\//.test(o.url || '') ? o.url : '';
  return (u ? '<a class="pin falta anar" target="_blank" rel="noopener" href="' + esc(u) + '" title="Obrir ' + esc(o.plataforma || 'la web') + '">' + (k === 'A' ? 'Reservar' : 'Comprar') + ' →</a>' : '<button class="pin falta anar" ' + cerca + '>' + (k === 'A' ? 'Buscar on dormir' : 'Buscar com anar-hi') + ' →</button>'); }
function jaReservat(k, o){ return potEditar() ? '<button class="chipbtn" data-obre="' + k + ':' + esc(o.id) + '">Ja està reservat</button>' : ''; }
/* obren el cercador de preus reals (preus.js), amb el lloc i els dies posats */
function cercaLlit(lloc, de, a, id, pais, fins){ return 'data-prllits="' + esc([lloc, de, a, id || '', pais || '', fins || ''].join('|')) + '"'; }   // fins: si es poden triar les nits, fins a quin dia
function cercaCami(c0, c1, dia, id){ return 'data-prcamins="' + esc([c0, c1, dia, id || ''].join('|')) + '"'; }
function botoCerca(at){ return '<button class="chipbtn cer" ' + at + '>' + ICO_LUPA + 'Buscar</button>'; }
function treuPla(o){ return potEditar() ? '<button class="chipbtn" data-treupla="' + esc(o.id) + '">Treure</button>' : ''; }
function filaHotel(o, p, avui){
  var e = dn(o.entrada), s = dn(o.sortida), sencer = p && e === p.de && s === p.a, nom = o.nom || 'Allotjament', sol = avisSol('A', o);
  if (o.pla) return filaIti({ id: cardId('A', o.id), cl: 'k-A c-A pla', n: e, ic: ico('bedtime'), tit: o.nom || 'Allotjament per reservar', avui: false, sub: punts([sencer || e == null ? '' : rangCurt(e, s) + ' · ' + nitsT(s - e), o.nota ? estrella(o.nota) : '', o.est ? (o.url ? diners(o.est) : aprox(o.est)) + ' per persona i nit' : '', o.preu ? diners(o.preu) + ' en total' + (o.plataforma ? ' a ' + esc(o.plataforma) : '') : ''], true),
    peu: sol + peuPla('A', o, cercaLlit(o.ciutat, e, s, o.id, o.pais)), fets: fet('Habitacions', o.hab) + ((o.fer || []).length ? fet('Què s’hi pot fer', o.fer.join(', ')) : ''), arx: '',
    acc: jaReservat('A', o) + (o.nom ? '<a class="chipbtn" target="_blank" rel="noopener" href="' + mapaUrl(o.adreca || o.nom) + '">' + icoGM() + 'Google Maps</a>' : '') + (o.url ? '<button class="chipbtn" ' + cercaLlit(o.ciutat, e, s, o.id, o.pais) + '>Buscar-ne un altre</button>' : '') + treuPla(o) });
  return filaIti({ id: cardId('A', o.id), cl: 'k-A c-A hot' + (sol ? ' sola' : ''), n: e, tit: nom, avui: avui === e,
    cap: capHotel(o, nom, punts([sencer || e == null || s == null ? '' : nitsT(s - e) + ', fins al ' + curtDia(s), !p ? o.ciutat : ''])),
    peu: sol + avisPagament('allotjaments', o), enll: FILA_NUA ? '' : hwHtml(o),
    fets: fet('Reservat a', o.plataforma) + fet('Inclou', inclou(o)) + fet('Núm. reserva', locs(o)) + fet('PIN', (o.reserves || []).map(function(r){ return r.pin; }).filter(Boolean).join(' · ')) + telefon(o.telefon) + fet('Habitacions', habit(o)) + cancelIti(o), arx: arxIti(o), acc: editaIti('A', o, nom) }); }
/* l'hotel d'una ullada: la seva foto (la busca cobertes.js), com es diu, on és, el que inclou i quants fitxers té. Qui falta per pagar va a sota, i tota la resta en obrir-lo */
function capHotel(o, nom, sub){ var f = fotoHotel(o), mm = f ? '' : mapetDe(o), n = (o.arxius || []).length, on = carrer(o), t = nomTipusA(o.tipus), I = inclou(o);
  return '<span class="ho-f' + (f ? ' ve' : mm ? ' ve mm' : '') + '" data-ho="' + esc(o.id) + '" aria-hidden="true">' + (f ? imgHotel(f) : mm ? imgMapet(mm) : '') + '<i>' + icE(aIcon(o.tipus)) + '</i>' + (n ? '<em title="' + plural(n, 'fitxer', 'fitxers') + '">' + CLIP + n + '</em>' : '') + '</span><span class="rv-t"><b>' + esc(nom) + '<span class="ho-w"> </span><span class="ho-s"' + estrelles(f) + '</span></b>' + (sub ? '<small class="ho-d">' + sub + '</small>' : '') +
    (t && !NOM_ALLO.test(pla(nom)) ? '<small>' + esc(t) + '</small>' : '') + (on ? '<small class="ho-on">' + ico('location_on') + '<span>' + esc(on) + '</span></small>' : '') + (I ? '<small class="ho-i">' + ico(o.esmorzar ? 'local_cafe' : 'local_laundry_service') + '<span>' + esc(I) + '</span></small>' : '') + '</span>'; }
/* el nom ja diu què és («Villa Ubud Sari», «Hanoi Hostel»): no cal repetir-ho */
var NOM_ALLO = /\b(hotel|hostel|hostal|alberg|albergue|motel|resort|villas?|homestay|apart\w*|flat|studio|bungalows?|guest ?house|house|casa|lodge|inn|suites?|b&b|bnb|creuer|crucero|cruise|sails?|camping|cabanyes|cabin|riad|ryokan|pensio|pension|parador|palace|retreat|glamping|residences?)\b/;
function estrelles(f){ var n = Math.min(5, Math.round(f && f.st || 0)); return n ? ' role="img" aria-label="' + plural(n, 'estrella', 'estrelles') + '">' + '★★★★★'.slice(0, n) : ' hidden>'; }
function nomTipusA(t){ var x = tipusDe(tipusA(), t); return x && !/^altres?$/i.test(x.n) ? x.n : ''; }
/* el carrer (i, si hi cap, el barri): l'adreça sense el nom de l'hotel, la ciutat, el país ni el codi postal */
function carrer(o){ var fora = [o.nom, o.ciutat, nomCurt(o.ciutat || ''), o.pais, window.paisDe && o.ciutat ? nomPais(paisDe(o.ciutat)) : ''].filter(Boolean).map(pla), L = String(o.adreca || '').split(/\s*[,\n]\s*/).filter(function(x){ var k = pla(x).replace(/\b\d{4,6}\b/g, '').trim(); return k.length > 1 && fora.indexOf(k) < 0; });
  return L.length > 1 && /^\d+\w?$/.test(L[1]) ? L[0] + ', ' + L[1] : L.length > 1 && (/^\d+\w?$/.test(L[0]) || (L[0] + L[1]).length < 25) ? L[0] + ', ' + L[1] : L[0] || ''; }
function inclou(o){ var L = [o.esmorzar ? 'esmorzar' : '', teRentadora(o) ? 'rentadora' : o.rentadora === 'A prop' ? 'rentadora a prop' : ''].filter(Boolean).join(' i '); return L && L[0].toUpperCase() + L.slice(1); }
/* una activitat reservada, o una despesa d'«Activitats i entrades» */
function filaPla(o, c, avui){
  if (o.llog) return filaLloguer(o.llog, o.fi, avui);
  if (o.pla) return filaFer(o, c);
  var d = dn(o.data), g = o.desp, nom = o.nom || 'Activitat';
  return filaIti({ id: cardId(g ? 'G' : 'X', o.id), cl: 'k-X c-X', n: d, ic: icE(icActiv(nom)), tit: nom, avui: false,
    sub: punts([horesAct(o), o.ciutat && o.ciutat.trim().toLowerCase() !== String(c || '').toLowerCase() ? o.ciutat : '']),
    peu: g ? avisDespesa(g) : avisPagament('activitats', o),
    fets: g ? '' : fet('Núm. reserva', locs(o)) + fet('Reservat a', o.plataforma) + telefon(o.telefon) + cancelIti(o), arx: arxIti(g || o),
    acc: g ? '<button class="chipbtn" data-desp="' + esc(g.id) + '" aria-label="Editar ' + esc(nom) + '">Editar</button>' : editaIti('X', o, nom) }); }
function avisDespesa(g){ if (alFinal('despeses', g)) return ''; var f = partsDe('despeses', g).filter(function(p){ return !p.fet && p.q > .004; }).length;
  return f ? botoAnell('data-andesp="' + esc(g.id) + '"', f, gentDe('despeses', g).length) : ''; }
/* un trajecte entre dues parades: un bitllet. A l'esquerra, quan i d'on se surt; a la dreta, quan i on s'arriba. Si no se'n saben les hores, els llocs */
/* d'on a on, a quina hora i quant dura; a sota, el text que es passi (surt a l'itinerari i a la fitxa del mapa). Les hores són les de cada lloc: el que dura ja compta el canvi d'hora.
   A la fitxa del mapa (sense text a sota), el logo de la companyia ja és a dalt: al mig hi va l'avió, del color de la línia */
function bitlletTram(l, sota){ var mes = l.d1 - l.d0, entre = duraT(l) || l.t.dur || '', lloc = function(h, c, m){ return '<span class="bv-l"><b>' + (h ? esc(h) + (m > 0 ? '<sup title="Arriba ' + esc(fdC(l.d1)) + '">+' + m + '</sup>' : '') : esc(nomCurt(c || '?'))) + '</b>' + (h ? '<small>' + esc(nomCurt(c || '?')) + '</small>' : '') + '</span>'; };
  return '<span class="bv"><span class="bv-r">' + lloc(l.h0, l.o) + '<span class="bv-m"><i aria-hidden="true">' + (sota ? icTram(l) : icTrans(l.t.tipus)) + '</i>' + (entre ? '<small>' + esc(entre) + '</small>' : '') + '</span>' + lloc(l.h1, l.de, mes) + '</span>' + (sota ? '<span class="bv-s">' + sota + '</span>' : '') + '</span>'; }
function filaTram(l, avui){
  var o = l.t, mes = l.d1 - l.d0, md = modeDe(o.tipus);
  var cap = bitlletTram(l, punts([esc(nomTram(l)).replace(/^Vol( amb)? /, '<span class="bv-t">$&</span>'), o.companyia && l.num ? '<span class="bv-cia">' + esc(o.companyia) + ' </span>' + esc(l.num) : esc(o.companyia || l.num || ''), mes > 0 ? '<span class="bv-nb">nit a bord</span>' : ''].concat((o.pla ? [o.est ? (o.url ? diners(o.est) : aprox(o.est)) + ' per persona' + (o.url && o.plataforma ? ' a ' + o.plataforma : '') : ''] : []).map(function(x){ return x ? esc(x) : ''; })), true));
  if (l.llog) return filaIti({ id: idTram(l), cl: 'k-T m-' + md, n: l.d0, cap: cap, avui: false });   // amb el cotxe de lloguer: les dades són allà on es recull
  if (o.pla) return filaIti({ id: cardId('T', o.id), cl: 'k-T pla m-' + md, n: l.d0, cap: cap, avui: false,
    peu: avisSol('T', l.t, l.torn) + peuPla('T', l.t, cercaCami(l.o, l.de, l.d0, l.t.id)), fets: l.t.preu ? fet('Entre tots', diners(l.t.preu)) : '', arx: '', acc: jaReservat('T', l.t) + (l.t.url ? '<button class="chipbtn" ' + cercaCami(l.o, l.de, l.d0, l.t.id) + '>Buscar-ne un altre</button>' : '') + treuPla(l.t) });
  // en obrir-lo, només el que no surt ja al bitllet (la companyia, el número i les hores hi són)
  return filaIti({ id: cardId('T', o.id, l.torn), cl: 'k-T m-' + md, n: l.d0, cap: cap, avui: avui === l.d0,
    peu: avisSol('T', o, l.torn) + (l.torn ? '' : avisPagament('transports', o)),
    fets: (mes > 0 && !l.h1 ? fet('Arriba', fdC(l.d1)) : '') + fetsEscales(l) + fetsMes(o) + fet('Localitzador', locs(o)) + (FILA_NUA ? ckHtml(l, 'fet') : '') + fet('Reservat a', o.plataforma) + fet('Equipatge', o.equipatge) + cancelIti(o), arx: arxIti(o), acc: parella({ k: 'T', o: o, l: l }) + editaIti('T', o, (l.o || '') + ' → ' + (l.de || '')) }); }

/* ---------- un lloc: el que s'hi pot fer, tot junt ----------
   Surt tocant la foto (o el nom) d'una parada. Així a la llista no cal repetir els mateixos botons a cada lloc */
function obreLloc(i){ var x = rutaIti().filter(function(y){ return y.t === 'parada' && y.i === i; })[0]; if (!x) return; var ft = fotoDe(x.c), w = x.nits && tempsDe(x), b = x.B[0];
  var f = function(at, ic, t, s, cl){ return '<button ' + at + '><i class="' + (cl || '') + '" aria-hidden="true">' + ic + '</i><span><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span>' + CHEV + '</button>'; };
  obrirFull(x.c, '<section class="ll-m"><p class="ll-s">' + punts([rangCurt(x.de, x.a), x.nits ? nitsT(x.nits) : 'de pas']) + (w ? '<em class="rv-tm" tabindex="0" role="button" data-cw="' + x.i + '">' + xipTemps(w) + '</em>' : '') + '</p><div class="mn">' +
    f('data-fer="' + esc(x.c) + '"', ICO_IA, 'Què fer a ' + esc(nomCurt(x.c)), 'Plans proposats per una IA', 'ia') + (b ? f(cercaLlit(x.c, b.de, b.a), ICO_LUPA, 'Buscar allotjament', nitsT(quantesNits(x.B)) + ' sense on dormir') : '') +
    f('data-paramapa="' + x.i + '"', ICO_ONES, 'Veure-ho al mapa', '', 'im') + '</div>' + (ft ? '<p class="ll-c">' + credFoto(ft) + '</p>' : '') + '</section>', ''); $('.sheet').classList.add('menu'); capFoto(x.c, $('.ll-s')); }
/* la foto del lloc, de capçalera de la finestra, amb les dates i el temps a sota del nom */
function capFoto(c, sota){ var ft = fotoDe(c), sh = $('.sheet'), h = sh && sh.querySelector('header'); if (!ft || !h) return; sh.classList.add('foto'); h.insertAdjacentHTML('afterbegin', fotoHtml(ft, true).replace(' loading="lazy"', '')); if (sota) h.appendChild(sota); }

/* ---------- obrir, anar-hi i lligar-ho amb el mapa ---------- */
function ressalta(el, dalt){ if (!el) return; el.scrollIntoView({ block: dalt && el.offsetHeight > window.innerHeight * .6 ? 'start' : 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
anarA = function(id){ if (TAB !== 'iti' || !document.getElementById(id)) anarPestanya('iti'); ressalta(document.getElementById(id)); };
NOUS_TABS.iti = function(){ return pintarIti(); };
var pintarAbansIti = pintar;
pintar = function(){ pintarAbansIti.apply(this, arguments); if (TAB === 'iti' && D) { posaFotos(); posaTemps(); rodaRuta(); } else if (RODA) { RODA.fi(); RODA = null; } };

/* ---------- la tira de la ruta roda sola ----------
   Si no hi cap sencera, passa a poc a poc i sense parar, com una cinta. Amb el dit o el ratolí a sobre es para i es pot moure a mà; quan es deixa, torna a rodar des d'on és.
   A qui té demanat al dispositiu que les coses no es moguin, no li roda. */
var RODA = null, RODA_X = 0;
function rodaRuta(){
  if (RODA) { RODA.fi(); RODA = null; } var w = $('.it-res .rl-w'), l = w && w.querySelector('.rl'); if (!l || !l.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) || w.scrollWidth <= w.clientWidth + 6) return;
  // la mateixa tira dues vegades seguides: en acabar la primera, la segona ja és al seu lloc
  w.classList.add('roda'); var n = l.children.length; l.insertAdjacentHTML('beforeend', '<li class="rl-g" aria-hidden="true"></li>'); Array.prototype.slice.call(l.children, 0, n).forEach(function(x){ var c = x.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('button', c).forEach(function(b){ b.tabIndex = -1; }); l.appendChild(c); });
  var W = l.children[n + 1].offsetLeft - l.children[0].offsetLeft, dur = W / 30 * 1000, a = null, t = 0, viu = true, arr = null, mou = false;   // 30 píxels per segon
  var on = function(){ return a ? (a.currentTime % dur) / dur * W : w.scrollLeft % W; };
  var para = function(){ clearTimeout(t); if (!a) return; var x = on(); a.cancel(); a = null; mou = true; w.scrollLeft = x + W <= w.scrollWidth - w.clientWidth ? x + W : x; };
  var roda = function(){ clearTimeout(t); if (!viu || a || !w.isConnected) return; var x = on(); mou = true; w.scrollLeft = 0; a = l.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + -W + 'px)' }], { duration: dur, iterations: Infinity }); a.currentTime = x / W * dur; };
  var torna = function(ms){ clearTimeout(t); t = setTimeout(roda, ms); };
  w.scrollLeft = RODA_X < W ? RODA_X : 0; torna(RODA_X ? 300 : 1400);
  w.addEventListener('touchstart', para, { passive: true }); ['touchend', 'touchcancel'].forEach(function(e){ w.addEventListener(e, function(){ torna(2200); }, { passive: true }); });
  w.addEventListener('scroll', function(){ if (mou) { mou = false; return; } if (!a && !arr && !w.matches(':hover')) torna(1800); }, { passive: true });   // mentre encara llisca de l'embranzida, no
  w.addEventListener('pointerenter', function(e){ if (e.pointerType === 'mouse') para(); }); w.addEventListener('pointerleave', function(e){ if (e.pointerType === 'mouse' && !arr) torna(500); });
  w.addEventListener('focusin', function(e){ if (e.target.matches(':focus-visible')) para(); }); w.addEventListener('focusout', function(){ torna(1500); });
  // amb el ratolí també es pot agafar i arrossegar
  var mouM = function(e){ var d = e.clientX - arr.x; if (Math.abs(d) > 4) { arr.m = true; w.classList.add('arr'); } if (arr.m) w.scrollLeft = arr.s - d; }, fiM = function(){ window.removeEventListener('mousemove', mouM); window.removeEventListener('mouseup', fiM); var m = arr && arr.m; arr = null; if (m) setTimeout(function(){ w.classList.remove('arr'); }, 0); if (!w.matches(':hover')) torna(500); };
  w.addEventListener('mousedown', function(e){ if (e.button) return; para(); arr = { x: e.clientX, s: w.scrollLeft }; window.addEventListener('mousemove', mouM); window.addEventListener('mouseup', fiM); });
  w.addEventListener('dragstart', function(e){ e.preventDefault(); });
  RODA = { fi: function(){ viu = false; clearTimeout(t); RODA_X = on() || 0; if (a) a.cancel(); a = null; }, W: W, on: on, para: para, roda: roda, get va(){ return !!a; } }; }
/* si canvia l'amplada (o arriben les lletres de debò), es torna a mirar si hi cap */
var tRoda = 0; function refesRoda(){ clearTimeout(tRoda); tRoda = setTimeout(function(){ if (TAB === 'iti' && D && !OBERT) { var w = $('.it-res .rl-w'); if (!w) return; if (RODA) { RODA.fi(); RODA = null; } var N = rutaIti(); w.outerHTML = liniaRuta(N, dn(SV.avui())); posaFotos(); rodaRuta(); } }, 250); }
var RODA_A = window.innerWidth; window.addEventListener('resize', function(){ if (window.innerWidth !== RODA_A) { RODA_A = window.innerWidth; refesRoda(); } }); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refesRoda);
var MAPA_OBRE = null;   // la parada que s'ha d'obrir quan es dibuixi el mapa
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-paramapa],[data-andesp],[data-nit],[data-lloc]'); if (!t || !D) return; var d = t.dataset, p;
  if (d.nit) { if (TAB === 'iti') ressalta(document.getElementById(d.nit), true); else anarA(d.nit); }
  else if (d.lloc) obreLloc(+d.lloc);
  else if (d.paramapa) { if (OBERT) tancar(); MAPA_OBRE = +d.paramapa; anarPestanya('mapa'); window.scrollTo(0, 0); }
  else if (d.andesp) { p = trobaD('despeses', d.andesp); if (p) anarDespesa('despeses', p); } });
/* el formulari de reserva, amb el que ja se sap posat */
function omple(p){ var v = function(id, x){ var e = $('#' + id); if (e && x) e.value = x; };
  if (p[0] === 'A') { v('f_ciutat', p[1]); v('f_entrada', p[3]); v('f_sortida', p[4]); } else { v('f_origen', p[1]); v('f_desti', p[2]); v('f_dataSortida', p[3]); v('f_dataArribada', p[3]); }
  datesBuides(document); }
/* durant el viatge, la pestanya s'obre pel dia d'avui */
document.addEventListener('click', function(e){ if (!e.target.closest('.tabs [data-tab="iti"]')) return; setTimeout(function(){ var a = $('.rv .ara'); if (a) a.scrollIntoView({ block: a.classList.contains('rv-p') ? 'start' : 'center' }); }, 30); });

/* =================== LA LÍNIA DELS DIES, PER PAÏSOS ===================
   Si es passa per més d'un país, la línia de l'esquerra és del color de cadascun i, on s'hi entra, hi ha la bandera. L'anada i la tornada a casa queden grises.
   Es posa dins de cada fila (i no a partir de les mides): així no es mou quan arriben les fotos */
var COL_PAIS = ['#D9465F', '#D98A12', '#0C8271', '#3A6BD6', '#8A4FD6', '#C2557F', '#5E8C31'];
function liniaPaisos(){ var rv = $('.rv'); if (!rv || !window.paisDe || rv.querySelector('.rv-ln')) return; var F = paisosFora(paisosViatge()).map(function(p){ return p.cc; }).filter(function(c, i, A){ return A.indexOf(c) === i; }); if (F.length < 2) return;
  var N = {}, ara = ''; rutaIti().forEach(function(x){ if (x.t === 'parada') N[x.i] = x.c; }); var tros = function(e, cl, cc){ e.insertAdjacentHTML('afterbegin', '<i class="rv-ln' + cl + '" style="--pl:' + COL_PAIS[F.indexOf(cc) % COL_PAIS.length] + '" aria-hidden="true"></i>'); };
  Array.prototype.slice.call(rv.children).forEach(function(e){ if (e.classList.contains('rv-prop')) return; if (e.classList.contains('rv-casa')) { ara = ''; return; } var c = e.dataset.p != null ? paisDe(N[e.dataset.p]) : '', nou = c && c !== ara && F.indexOf(c) >= 0, rd;
    if (!nou) { if (ara) tros(e, '', ara); return; }
    rd = e.querySelector(':scope > .rd'); var b = '<span class="rv-fl" style="--pl:' + COL_PAIS[F.indexOf(c) % COL_PAIS.length] + '" title="' + esc(nomPais(c)) + '">' + bandera(c) + '</span>';
    if (rd) rd.insertAdjacentHTML('beforeend', b); else e.insertAdjacentHTML('afterbegin', b); e.classList.add(rd ? 'pl-d' : 'pl-n'); tros(e, ' cap', c); if (ara) tros(e, ' cua', ara); ara = c; }); }
var pintarAbansPl = pintar; pintar = function(){ var r = pintarAbansPl.apply(this, arguments); if (TAB === 'iti' && D) liniaPaisos(); return r; };

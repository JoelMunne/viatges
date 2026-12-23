/* =================== CALENDARI ===================
   El viatge com una tira de fotos que passa per les setmanes: cada parada ocupa les seves nits (de mig dia a mig dia) i, entre parada i parada, amb què s'hi va.
   A ratlles, el que encara falta. Tocant un dia s'obre, just a sota de la seva setmana, tot el que hi ha aquell dia. */
var CAL_DIA = null, CAL_VIST = false, DIA_NOU = null;   // el dia obert · si ja s'ha obert sol el d'avui · el dia on s'afegeix una cosa nova

/* què passa pels dies: F = franges, comptades en nits · P = les icones de cada dia · A = els plans de cada dia */
function dadesCal(){ var N = rutaIti(), T = N.T || trams(), F = [], P = {}, A = {}, posa = function(M, n, x){ (M[n] = M[n] || []).push(x); };
  T.forEach(function(l){ posa(P, l.d0, { t: 't', l: l }); if (l.d1 > l.d0) F.push({ t: 'v', a: l.d0, b: l.d1, l: l }); });
  N.forEach(function(x, j){
    if (x.t === 'parada' && x.nits) { var pl = 0; for (var k = x.de; k < x.a; k++) { var h = hotelNit(k); if (h && h.pla) pl++; } F.push({ t: 'p', a: x.de, b: x.a, n: x.nits, c: x.c, i: x.i, fa: quantesNits(x.B), pl: pl }); }
    else if (x.t === 'falta') { x.B.forEach(function(b){ F.push({ t: 'f', a: b.de, b: b.a, n: b.a - b.de, j: j }); }); if (x.sense && !x.nits && x.n1 != null) posa(P, x.n1, { t: '?', j: j, x: x }); }
    else if (x.t === 'casa' && x.fi && x.n != null) posa(P, x.n, { t: 'casa' }); });
  llista('activitats').forEach(function(x){ if (dn(x.data) != null) posa(A, dn(x.data), { id: cardId('X', x.id), nom: x.nom || 'Activitat', hora: x.hora || '', ic: x.pla ? (FER_T[x.tip] || FER_T.altres)[0] : '', s: x.pla ? [x.dur, x.est === 0 ? 'gratis' : x.est ? aprox(Math.max(1, x.est)) : ''] : [x.tipus, x.puntTrobada] }); });
  plansDesp().forEach(function(x){ posa(A, dn(x.data), { id: cardId('G', x.id), nom: x.nom, hora: x.hora, s: [] }); });
  Object.keys(A).forEach(function(n){ A[n].sort(function(a, b){ return hm(a.hora) - hm(b.hora); }); });
  return { N: N, T: T, F: F, P: P, A: A }; }

var ICO_VOLA = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path transform="rotate(90 12 12)" fill="currentColor" d="M12 1.6c-1 0-1.7 1.2-1.7 2.8v5.1L2 14.600v2.200l8.300-2.600v5.100l-2.400 1.800v1.700l4.100-1.200 4.100 1.200v-1.700l-2.400-1.800v-5.100l8.300 2.600v-2.200l-8.300-5.100V4.400c0-1.600-.7-2.800-1.700-2.800z"/></svg>';
var DW = [['dl', 'Dilluns'], ['dt', 'Dimarts'], ['dc', 'Dimecres'], ['dj', 'Dijous'], ['dv', 'Divendres'], ['ds', 'Dissabte'], ['dg', 'Diumenge']];
function pintarCalendari(){
  var r = rang(), h = '<div class="col col-cal"><div class="bar"><h2>Calendari</h2></div>'; if (!r) return h + '<div class="empty">Encara no hi ha res al viatge. Toca el botó verd per posar-hi el primer trajecte o allotjament.</div></div>';
  var Q = dadesCal(), avui = dn(SV.avui()), ini = r[0] - (wd(r[0]) + 6) % 7, fi = r[1] + (6 - (wd(r[1]) + 6) % 7);
  if (!CAL_VIST) { CAL_VIST = true; if (avui >= r[0] && avui <= r[1]) CAL_DIA = avui; } if (CAL_DIA != null && (CAL_DIA < r[0] || CAL_DIA > r[1])) CAL_DIA = null;
  if (!Q.F.length && !Object.keys(Q.P).length && !Object.keys(Q.A).length) h += '<p class="ca-buit">Encara no hi ha res. Toca un dia per començar-lo a omplir.</p>';
  h += '<div class="ca"><div class="ca-dw" aria-hidden="true">' + DW.map(function(x){ return '<span><i>' + x[0] + '</i><b>' + x[1] + '</b></span>'; }).join('') + '</div>';
  for (var w = ini; w <= fi; w += 7) h += setmanaCal(w, r, Q, avui) + (CAL_DIA != null && CAL_DIA >= w && CAL_DIA < w + 7 ? calaix(CAL_DIA, Q) : '');
  return h + '</div><p class="ca-cr" hidden><span>Els graus són la mitjana d’aquests mateixos dies els últims 5 anys</span>, segons <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></p></div>'; }

function setmanaCal(w, r, Q, avui){ var cel = '', tira = '', lleu = true, penja = false, pos = function(L, R){ return 'left:' + ((L - w) / 7 * 100).toFixed(3) + '%;width:' + ((R - L) / 7 * 100).toFixed(3) + '%'; };
  Q.F.forEach(function(f){ var L = Math.max(w, f.a + .5), R = Math.min(w + 7, f.b + .5), am = R - L; if (am < .02) return; var tE = L > f.a + .5, tD = R < f.b + .5, tall = (tE ? ' te' : '') + (tD ? ' td' : '');
    var seu = w === onNom(f);
    // un trajecte que passa la nit: un tros de cel, de quan se surt a quan s'arriba
    if (f.t === 'v') { tira += '<span class="ca-vol' + (f.l.t.pla ? ' pla' : '') + tall + '" style="' + pos(L, R) + '">' + (seu && am > .6 ? '<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M' + (tE ? 0 : 9) + ' 31Q50 3 ' + (tD ? 100 : 91) + ' 31"/></svg><i' + (modeDe(f.l.t.tipus) === 'avio' ? ' class="av">' + ICO_VOLA : '>' + tIcon(f.l.t.tipus)) + '</i>' : '') + '</span>'; return; }
    // el nom surt al tros més ample; si la parada passa a una altra setmana i hi cap, allà també (sense les nits)
    var nom = seu || f.t === 'p' && am >= 1.4, curt = am < 1.7 ? ' curt' : '';
    if (f.t === 'f') { tira += '<span class="ca-b falta' + tall + curt + '" style="' + pos(L, R) + '">' + (nom ? '<b>' + (am < 1.7 ? f.n + '?' : nitsT(f.n)) + '</b>' + (am < 1.7 ? '' : '<small>per decidir</small>') : '') + '</span>'; return; }
    var est = f.fa ? ' fa' : f.pl ? ' pla' : '';
    tira += '<span class="ca-b' + est + tall + curt + '" style="' + pos(L, R) + ';--c:' + fosc(color(f.c)) + '"><i data-fotoc="' + esc(f.c) + '"></i>' + (nom ? '<b>' + esc(nomCurt(f.c)) + '</b>' + (am < 1.7 || !seu ? '' : '<small>' + (f.fa ? am > 2.6 ? nitsT(f.n) + ', falta on dormir' : 'falta on dormir' : f.pl ? am > 2.6 ? nitsT(f.n) + ', per reservar' : 'per reservar' : nitsT(f.n)) + '</small>') : '') + (seu && am >= 1.9 ? '<em class="ca-w' + (am < 2.6 ? ' mig' : '') + '" data-cw="' + f.i + '"></em>' : '') + '</span>'; });
  for (var k = 0; k < 7; k++) { var n = w + k, q = dd(n), dins = n >= r[0] && n <= r[1], ic = Q.P[n] || [], ac = Q.A[n] || [], t0 = ic.filter(function(x){ return x.t === 't'; })[0], ob = n === CAL_DIA, mes = q.getUTCDate() === 1 || n === r[0],
      tocat = Q.F.some(function(f){ return f.a <= n && n <= f.b; }),   // si hi ha una franja, la icona en penja; si no, va al mig
      hora = t0 && t0.l.h0 || (Q.T.filter(function(l){ return l.d1 === n && l.d1 > l.d0; })[0] || {}).h1 || '';   // quan se surt o, d'un trajecte que ha passat la nit, quan s'arriba
    ic = ic.filter(function(x){ return !(x.t === 't' && x.l.d1 > x.l.d0); });   // el que passa la nit ja té la seva franja
    if (ic.length && tocat || ac.length || hora) lleu = false; if (ic.length && tocat || ac.length) penja = true;
    cel += '<' + (dins ? 'button type="button" data-cdia="' + n + '" aria-expanded="' + ob + '" aria-label="' + esc(titolDia(n, Q)) + '"' : 'div aria-hidden="true"') + ' class="ca-d' + (dins ? '' : ' fora') + (n === avui ? ' avui' : '') + (ob ? ' ob' : '') + (ic.length && !tocat ? ' so' : '') + (!ic.length ? ' pr' : '') + '"><b class="ca-n"><span>' + q.getUTCDate() + '</span>' + (mes ? '<small>' + MO[q.getUTCMonth()] + '</small>' : '') + '</b>' +
      '<span class="ca-x">' + (hora ? '<em>' + esc(hora) + '</em>' : '') + (ac.length ? '<span class="ca-am">' + (ac.filter(function(a){ return !a.ic; }).length ? '🎟️' : ac[0].ic) + (ac.length > 1 ? '<b>' + ac.length + '</b>' : '') + '</span>' : '') + ac.slice(0, ac.length > 3 ? 2 : 3).map(function(a){ return '<span class="ca-a' + (a.ic ? ' fer' : '') + '"><i>' + (a.ic || '🎟️') + '</i><u>' + esc((a.hora ? a.hora + ' ' : '') + a.nom) + '</u></span>'; }).join('') + (ac.length > 3 ? '<small>i ' + (ac.length - 2) + ' més</small>' : '') + '</span></' + (dins ? 'button' : 'div') + '>';
    ic.forEach(function(x, i){ tira += '<i class="ca-i' + (tocat ? '' : ' sol') + (ic.length > 1 ? ' dos' : '') + (x.t === '?' ? ' fa' : x.t === 'casa' ? ' ca-h' : x.l.t.pla ? ' pla' : '') + '" style="left:calc(' + ((k + .5) / 7 * 100).toFixed(3) + '% + var(--ig)*' + (i - (ic.length - 1) / 2) + ')">' + (x.t === '?' ? '?' : x.t === 'casa' ? ICO_CASA : tIcon(x.l.t.tipus)) + '</i>'; }); }
  return '<div class="ca-s' + (lleu ? ' lleu' : penja ? '' : ' hores') + '" data-cs="' + w + '">' + cel + '<div class="ca-t" aria-hidden="true">' + tira + '</div></div>'; }
/* la setmana on la franja és més ampla: allà s'hi escriu el nom */
function onNom(f){ if (f.on == null) { var L = f.a + .5, R = f.b + .5, m = 0; for (var s = f.a - (wd(f.a) + 6) % 7; s < R; s += 7) { var am = Math.min(R, s + 7) - Math.max(L, s); if (am > m + .01) { m = am; f.on = s; } } } return f.on; }
/* els noms que no hi caben es fan una mica més petits i, si encara no, en dues línies */
function ajustaCal(){ $$('.ca-b b').forEach(function(b){ var f = b.parentNode, curt = f.classList.contains('curt'); b.style.fontSize = ''; f.classList.remove('dues');
  var g = parseFloat(getComputedStyle(b).fontSize), m = g, diverses = /\s/.test(b.textContent), no = function(){ return b.scrollWidth > b.clientWidth || (curt || f.classList.contains('dues')) && b.scrollHeight > b.clientHeight + 1; };
  while (m > g * (diverses && !curt ? .8 : .68) && no()) { m -= .5; b.style.fontSize = m + 'px'; }
  if (!curt && diverses && no()) { f.classList.add('dues'); m = g * .9; b.style.fontSize = m + 'px'; while (m > g * .68 && no()) { m -= .5; b.style.fontSize = m + 'px'; } } }); }

/* ---------- quin temps hi fa ----------
   Open-Meteo: gratuït i sense registre; només se li envien les coordenades del lloc i les dates.
   Si falten menys de 15 dies, la previsió; si no, el que hi sol fer aquells dies (mitjana dels últims 5 anys). */
var TEMPS = (function(){ try { return JSON.parse(localStorage.getItem('vw-temps2') || '{}') || {}; } catch (e) { return {}; } })(), TEMPS_ARA = {}, PREV = {};
try { localStorage.removeItem('vw-temps'); } catch (e) {}
var ICO_TEMPS = function(k){ return k <= 1 ? '☀️' : k === 2 ? '⛅' : k === 3 ? '☁️' : k <= 48 ? '🌫️' : k >= 95 ? '⛈️' : k >= 71 && k <= 77 || k >= 85 && k <= 86 ? '🌨️' : k >= 80 ? '🌦️' : '🌧️'; };
/* on es mira: a l'hotel, si se'n sap la ubicació. El punt del mig d'una illa o d'una província pot ser dalt d'una muntanya: es demana el temps de la part baixa, que és on s'acostuma a dormir */
var REGIO = /(^|\s)(islands?|isle|illa|illes|islas?|province|província|provincia|region|regió|región|state|estat|estado|prefecture|prefectura|governorate|regency|county|comarca)(?=\s|,|$)|^(bali|lombok|java|sumatra|sulawesi|flores|borneo|phuket|phu quoc|langkawi|palawan|cebu|luzon|taiwan|sri lanka|okinawa|hawaii|maui|oahu|jamaica|cuba|puerto rico|mallorca|menorca|eivissa|ibiza|tenerife|gran canaria|la palma|la gomera|madeira|azores|açores|sicilia|sicília|sardegna|sardenya|cerdeña|corsica|còrsega|córcega|creta|crete|rodes|rhodes)$/i;
function onTemps(p){ var h = llista('allotjaments').filter(function(a){ return a.adreca && dn(a.entrada) < p.a && dn(a.sortida) > p.de && clauFoto(a.ciutat) === clauFoto(p.c); }).map(function(a){ return llocDe('@' + a.adreca); }).filter(Boolean)[0], P = h ? [h.lat, h.lon] : puntDe(p.c);
  return P ? { u: 'latitude=' + (+P[0]).toFixed(2) + '&longitude=' + (+P[1]).toFixed(2) + (!h && REGIO.test(String(p.c).trim()) ? '&elevation=50' : '') } : null; }
function meteo(on, P, q){ return fetch('https://' + on + '.open-meteo.com/v1/' + (on === 'api' ? 'forecast' : 'archive') + '?' + P.u + '&timezone=auto&daily=temperature_2m_max,temperature_2m_min,' + q).then(function(r){ return r.ok ? r.json() : null; }).then(function(x){ return x && x.daily || null; }); }
function clauTemps(p){ var P = onTemps(p); return P && p.de != null ? P.u.replace(/[a-z]+=/g, '').replace(/&/g, ',') + '|' + ds(p.de).slice(5) + '|' + (p.a - p.de) : ''; }
/* el que hi sol fer: { x: de dia, i: de nit, p: quina part dels dies hi plou de debò (3 mm o més) } */
function solFer(p){ var k = clauTemps(p), P = onTemps(p), avui = dn(SV.avui()), m = Math.max(0, Math.ceil((6 - (p.a - p.de)) / 2)), Y = [];
  if (!k) return Promise.resolve(null); if (TEMPS[k]) return Promise.resolve(TEMPS[k]); if (TEMPS_ARA[k]) return TEMPS_ARA[k];
  for (var j = 1; j < 9 && Y.length < 5; j++) { var d = Math.round(365.2425 * j); if (p.a + m - d < avui - 7) Y.push(d); }
  return TEMPS_ARA[k] = Promise.all(Y.map(function(d){ return meteo('archive-api', P, 'precipitation_sum&start_date=' + ds(p.de - m - d) + '&end_date=' + ds(p.a + m - d)).catch(function(){ return null; }); })).then(function(L){ var n = 0, x = 0, i = 0, pl = 0;
    L.forEach(function(D){ if (D) D.temperature_2m_max.forEach(function(v, j){ if (v == null || D.temperature_2m_min[j] == null) return; n++; x += v; i += D.temperature_2m_min[j]; if (D.precipitation_sum[j] >= 3) pl++; }); });
    delete TEMPS_ARA[k]; if (!n) return null; TEMPS[k] = { x: Math.round(x / n), i: Math.round(i / n), p: Math.round(pl / n * 100) / 100 }; try { localStorage.setItem('vw-temps2', JSON.stringify(TEMPS)); } catch (e) {} return TEMPS[k]; }); }
/* la previsió, si algun dels dies és d'aquí a 15 dies o menys */
function previsio(p){ var P = onTemps(p), avui = dn(SV.avui()), k = P && P.u; if (!P || p.a < avui || p.de > avui + 14) return Promise.resolve(null);
  if (PREV[k] && Date.now() - PREV[k].t < 36e5) return PREV[k].q;
  PREV[k] = { t: Date.now(), M: {} }; PREV[k].q = meteo('api', P, 'weather_code,precipitation_probability_max&forecast_days=16').then(function(D){ if (!D) return null; D.time.forEach(function(d, j){ if (D.temperature_2m_max[j] != null) PREV[k].M[dn(d)] = { x: Math.round(D.temperature_2m_max[j]), i: Math.round(D.temperature_2m_min[j]), k: D.weather_code[j], q: D.precipitation_probability_max[j] }; }); return PREV[k].M; }, function(){ delete PREV[k]; return null; }); return PREV[k].q; }
/* el que ja se sap d'un lloc i un dia (sense dia: per a la franja) */
function tempsDe(p, n){ var P = onTemps(p), k = P && P.u, M = k && PREV[k] && PREV[k].M, d = M && M[n == null ? Math.max(p.de, dn(SV.avui())) : n], s = TEMPS[clauTemps(p)];
  if (d) return { ic: ICO_TEMPS(d.k), x: d.x, i: d.i, pr: 1, t: 'Previsió per a aquest dia' + (d.q == null ? '' : d.q < 15 ? ', sense pluja' : ', ' + d.q + ' % de pluja') }; if (!s) return null;
  return { ic: s.p < .2 ? '☀️' : s.p < .42 ? '⛅' : s.p < .62 ? '🌦️' : '🌧️', x: s.x, i: s.i, t: 'De mitjana aquests mateixos dies, els últims 5 anys. ' + (s.p < .08 ? 'Gairebé no hi plou' : s.p < .2 ? 'Hi plou poc' : s.p < .42 ? 'Hi plou un dia de cada tres' : s.p < .62 ? 'Hi plou un dia de cada dos' : s.p < .82 ? 'Hi plou dos de cada tres dies' : 'Hi plou gairebé cada dia') }; }
function filaTemps(x){ return '<div class="cdr-r"><i class="rv-ic" aria-hidden="true">' + x.ic + '</i><span class="cdr-x"><b>' + x.x + '° de dia, ' + x.i + '° de nit</b><small>' + esc(x.t) + '</small></span></div>'; }
function posaTemps(){ var L = rutaIti().filter(function(x){ return x.t === 'parada' && x.nits; }), pinta = function(p){ var x = tempsDe(p); if (!x || TAB !== 'cal') return; $$('[data-cw="' + p.i + '"]').forEach(function(e){ e.innerHTML = '<i>' + x.ic + '</i>' + x.x + '°'; });
    $$('[data-cwd="' + p.i + '"]').forEach(function(e){ var y = tempsDe(p, +e.dataset.dia); if (y && !e.firstChild) { e.innerHTML = filaTemps(y); e.hidden = false; } }); var c = $('.ca-cr'); if (c) { c.hidden = false; if (x.pr) c.firstChild.textContent = 'Els graus són la previsió i, dels dies que encara queden lluny, la mitjana dels últims 5 anys'; } ajustaCal(); };
  L.forEach(function(p){ if (tempsDe(p)) pinta(p); solFer(p).then(function(){ pinta(p); }); previsio(p).then(function(M){ if (M) { $$('[data-cwd="' + p.i + '"]').forEach(function(e){ e.innerHTML = ''; }); pinta(p); } }); }); }

/* ---------- un dia ---------- */
function llocDia(n, Q){ var P = Q.N.filter(function(x){ return x.t === 'parada' && x.de <= n && n <= x.a; }), dorm = P.filter(function(x){ return x.nits && n < x.a; })[0], surt = Q.T.filter(function(l){ return l.d0 === n; }), C = [];
  surt.forEach(function(l){ [l.o, l.de].forEach(function(c){ if (c && !NO_CIUTAT.test(c) && pla(C[C.length - 1]) !== pla(c)) C.push(c); }); });
  var u = dorm || P[P.length - 1], ult = surt[surt.length - 1]; return { p: u, dorm: dorm, C: C, nom: C.length > 1 ? C.map(nomCurt).join(' → ') : u ? u.c : '', foto: dorm ? dorm.c : ult ? ult.d1 === n ? ult.de : ult.o : u ? u.c : '' }; }
function titolDia(n, Q){ var L = llocDia(n, Q), d = dd(n); return DW[(wd(n) + 6) % 7][1] + ' ' + llarga(n).replace(/ de \d{4}$/, '') + (L.nom ? ': ' + L.nom : '') + ((Q.A[n] || []).length ? ', ' + plural(Q.A[n].length, 'pla', 'plans') : ''); }
function calaix(n, Q){ Q = Q || dadesCal(); var r = rang(), L = llocDia(n, Q), E = [], nit = function(b){ return b.de <= n && n < b.a; };
  Q.T.forEach(function(l){ var t = String(l.t.tipus || 'Trajecte').split('/')[0].trim(); if (/^altres?$/i.test(t)) t = 'Trajecte';
    if (l.d0 === n) E.push({ h: l.hs || 1, ic: tIcon(l.t.tipus), t: t + ' a ' + (l.de || '?'), hora: l.h0 ? esc(l.h0) + (l.h1 ? ' – ' + esc(l.h1) + (l.d1 > n ? '<sup>+' + (l.d1 - n) + '</sup>' : '') : '') : '', s: [[l.t.companyia, l.num].filter(Boolean).join(' '), l.t.pla ? 'per reservar' : ''], id: cardId('T', l.t.id, l.torn) });
    else if (l.d1 === n && l.d0 < n) E.push({ h: l.h1 ? hm(l.h1) : 600, ic: tIcon(l.t.tipus), t: 'Arribada a ' + l.de, hora: esc(l.h1 || ''), s: [t + ' ' + deN(l.o)], id: cardId('T', l.t.id, l.torn) }); });
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), s = dn(a.sortida); if (e == null || s == null || n < e || n > s) return; var fi = n === s; E.push({ h: fi ? 0 : 1400, ic: a.pla ? '🌙' : aIcon(a.tipus), t: a.nom || 'Allotjament', s: [fi ? 'Sortida' : n === e ? 'Entrada, ' + nitsT(s - e) : 'Hi dormiu', a.pla ? 'per reservar' : ''], id: cardId('A', a.id) }); });
  (Q.A[n] || []).forEach(function(a){ E.push({ h: a.hora ? hm(a.hora) : 720, ic: a.ic || '🎟️', t: a.nom, hora: esc(a.hora), s: a.s, id: a.id }); });
  Q.N.forEach(function(x, j){ if (x.t === 'falta' && x.B.some(nit)) E.push({ h: 1410, ic: '🌙', fa: 1, t: 'Encara no sabeu on dormiu', s: [], b: (n === x.B[0].de ? cercaForat(Q.N, j) : '') + botoIdees('f-' + j) });
    else if (x.t === 'parada' && x.B.some(nit)) { var b = x.B.filter(nit)[0]; E.push({ h: 1410, ic: '🌙', fa: 1, t: 'Falta on dormir', s: b.a - b.de > 1 ? [nitsT(b.a - b.de) + ', del ' + rangCurt(b.de, b.a)] : [], b: botoCerca(cercaLlit(x.c, b.de, b.a)) + botoIdees('p-' + x.i) }); } });
  (Q.P[n] || []).filter(function(x){ return x.t === '?'; }).forEach(function(x){ var y = x.x; E.push({ h: 600, ic: '?', fa: 1, t: y.torna ? 'Falta la tornada' : 'Falta com anar a ' + y.c1, s: [], b: (y.c0 && y.c1 ? botoCerca(cercaCami(y.c0, y.c1, y.n1)) : '') + botoIdees('f-' + x.j) }); });
  var G = despesesDia().filter(function(g){ return dn(g.data) === n && subDe(g).sub !== 'entrades'; }), sg = G.reduce(function(a, g){ return a + (g.eur || 0); }, 0); if (G.length) E.push({ h: 1500, ic: '💶', t: plural(G.length, 'despesa', 'despeses'), hora: eur(sg), s: ['entre tots'], tab: 'desp' });
  E.sort(function(a, b){ return a.h - b.h; });
  var on = L.p ? 'p-' + L.p.i : Q.N.map(function(x, j){ return x.t === 'falta' && x.B.some(nit) ? 'f-' + j : ''; }).filter(Boolean)[0];   // on és aquest dia a l'itinerari
  var fila = function(x){ var S = x.s.filter(Boolean), d = '<i class="rv-ic' + (x.fa ? ' fa' : '') + '" aria-hidden="true">' + x.ic + '</i><span class="cdr-x"><b>' + esc(x.t) + '</b>' + (S.length ? '<small>' + punts(S) + '</small>' : '') + '</span>' + (x.hora ? '<em>' + x.hora + '</em>' : '');
    return '<li>' + (x.b ? '<div class="cdr-r">' + d + '<span class="rv-bts">' + x.b + '</span></div>' : '<button type="button" class="cdr-r" ' + (x.tab ? 'data-anartab="' + x.tab + '"' : 'data-anar="' + x.id + '"') + '>' + d + '</button>') + '</li>'; };
  var ft = L.foto && fotoDe(L.foto), tm = L.p && L.p.nits && tempsDe(L.p, n), bt = function(a, t, i, no){ return '<button type="button" data-cmou="' + a + '" aria-label="' + t + '"' + (no ? ' disabled' : '') + '>' + i + '</button>'; };
  return '<section class="cdr' + (ft ? ' amb-foto' : '') + '" data-foto="' + esc(L.foto) + '" style="--c:' + (L.foto ? color(L.foto) : 'var(--ink)') + ';--px:' + (((wd(n) + 6) % 7 + .5) / 7 * 100).toFixed(2) + '%" aria-label="' + esc(titolDia(n, Q)) + '"><header>' + (ft ? fotoHtml(ft) : '') + '<span class="cdr-d"><small>' + DW[(wd(n) + 6) % 7][1] + '</small><b>' + curtDia(n) + '</b></span><span class="cdr-n"><b>' + esc(L.nom || 'Per decidir') + '</b><small>Dia ' + (n - r[0] + 1) + ' de ' + (r[1] - r[0] + 1) + '</small></span>' +
    '<span class="cdr-b">' + bt(-1, 'El dia abans', '‹', n <= r[0]) + bt(1, 'L’endemà', '›', n >= r[1]) + bt('x', 'Tancar', '✕') + '</span></header>' +
    (E.length ? '' : '<p class="cdr-z">Encara no hi ha res aquest dia.</p>') + '<ul>' + E.map(fila).join('') + (L.p && L.p.nits ? '<li class="cdr-w" data-cwd="' + L.p.i + '" data-dia="' + n + '"' + (tm ? '>' + filaTemps(tm) : ' hidden>') + '</li>' : '') + '</ul><div class="cdr-p"><button type="button" class="chipbtn" data-cnou="' + n + '">＋ Afegir aquest dia</button>' + (L.nom && (L.p || L.C.length) ? botoFer(L.p ? L.p.c : L.C[L.C.length - 1], n) : '') + (on ? '<button type="button" class="chipbtn" data-nit="' + on + '">Itinerari →</button>' : '') + '</div></section>'; }
/* obre un dia sota la seva setmana (o el tanca, si ja ho era) sense tornar a pintar el calendari */
function obreDia(n, cap){ var b = n != null && $('[data-cdia="' + n + '"]'), y = b && b.getBoundingClientRect().top, era = $('.cdr'); if (era) era.remove(); $$('.ca-d.ob').forEach(function(b){ b.classList.remove('ob'); b.setAttribute('aria-expanded', 'false'); }); CAL_DIA = n; if (n == null) return;
  if (!b) return; var y1 = b.getBoundingClientRect().top; if (Math.abs(y1 - y) > 1) window.scrollBy(0, y1 - y); b.classList.add('ob'); b.setAttribute('aria-expanded', 'true'); b.closest('.ca-s').insertAdjacentHTML('afterend', calaix(n)); posaFotos(); posaTemps();
  var c = $('.cdr'); if (cap) c.style.setProperty('--ve', cap * 18 + 'px,0'); var R = c.getBoundingClientRect(), baix = window.innerHeight - (petita() ? $('.tabs').offsetHeight + 10 : 16), dalt = b.closest('.ca-s').getBoundingClientRect().top; if (R.bottom > baix) window.scrollBy({ top: Math.min(R.bottom - baix, dalt - (petita() ? 70 : 12)), behavior: 'smooth' }); }
NOUS_TABS.cal = function(){ return pintarCalendari(); };
var pintarAbansCal = pintar; pintar = function(){ pintarAbansCal.apply(this, arguments); if (TAB === 'cal' && D) { posaFotos(); ajustaCal(); posaTemps(); } };
window.addEventListener('resize', function(){ if (TAB === 'cal' && D) ajustaCal(); });
/* quan arriben les lletres de debò canvien les amplades: els noms es tornen a encaixar */
if (document.fonts) { document.fonts.ready.then(function(){ if (TAB === 'cal' && D) ajustaCal(); }); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function(){ if (TAB === 'cal' && D) ajustaCal(); }); }
document.addEventListener('click', function(e){ var t = e.target.closest('[data-cdia],[data-cmou],[data-cnou]'), d; if (!t || !D) { if (e.target.closest('#fabbg')) DIA_NOU = null; return; } d = t.dataset;
  if (d.cdia) obreDia(CAL_DIA === +d.cdia ? null : +d.cdia); else if (d.cmou) obreDia(d.cmou === 'x' ? null : CAL_DIA + +d.cmou, d.cmou === 'x' ? 0 : +d.cmou);
  else if (d.cnou) { DIA_NOU = +d.cnou; e.stopPropagation(); menuAfegir(); var m = $('#fabmenu'), tt = m.querySelector('.fm-t'); if (tt) tt.textContent = 'Què vols afegir el ' + curtDia(DIA_NOU) + '?'; m._h = ''; obrirFab(true); } });
/* passar de dia amb el dit, o amb les fletxes del teclat */
var CAL_X = null;
document.addEventListener('touchstart', function(e){ CAL_X = e.touches.length === 1 && e.target.closest('.cdr') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
document.addEventListener('touchend', function(e){ if (!CAL_X || CAL_DIA == null) return; var t = e.changedTouches[0], x = t.clientX - CAL_X[0], y = t.clientY - CAL_X[1], r = rang(), n = CAL_DIA + (x < 0 ? 1 : -1); CAL_X = null; if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.6 && n >= r[0] && n <= r[1]) obreDia(n, x < 0 ? 1 : -1); }, { passive: true });
document.addEventListener('keydown', function(e){ var b = e.target.closest && e.target.closest('[data-cdia]'), k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!b || !k) return; var c = $('[data-cdia="' + (+b.dataset.cdia + k) + '"]'); if (c) { e.preventDefault(); c.focus(); } });
/* el que s'afegeix des d'un dia ja porta la data i el lloc posats (i un allotjament, fins al dia que torneu a tenir on dormir) */
document.addEventListener('click', function(e){ var b = e.target.closest('[data-new]'); if (!b || DIA_NOU == null) return; var n = DIA_NOU, Q = dadesCal(), L = llocDia(n, Q), c = L.p ? L.p.c : '', fi = n + 1; DIA_NOU = null;
  Q.N.forEach(function(x){ (x.B || []).forEach(function(k){ if (k.de <= n && n < k.a) fi = k.a; }); });
  setTimeout(function(){ omple(b.dataset.new === 'transports' ? ['T', c, '', ds(n)] : ['A', c, '', ds(n), ds(fi)]); ['f_data', 'g_data'].forEach(function(id){ var i = $('#' + id); if (i) i.value = ds(n); }); datesBuides(document); }, 0); });
$('#fab').addEventListener('click', function(){ if (DIA_NOU != null || !$('#fabmenu')._h) { DIA_NOU = null; menuAfegir(); } }, true);

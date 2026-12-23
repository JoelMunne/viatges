/* =================== ITINERARI: la ruta, parada per parada ===================
   Cada parada porta el mateix número que al mapa: on dormiu i què hi feu. Entre parada i parada, com s'hi va.
   El que encara falta per reservar (nits sense allotjament, trajectes sense transport) surt al lloc on toca, amb el botó per afegir-ho.
   Els detalls (localitzador, bitllets, notes…) s'obren en tocar cada cosa. Els diners són a Despeses. */
var ITD_OB = {};   // què hi ha desplegat

/* les despeses «Activitats i entrades» també són plans: surten al calendari i a l'itinerari el dia que toquen */
function plansDesp(){ return despesesDia().filter(function(g){ return subDe(g).sub === 'entrades' && dn(g.data) != null; }).map(function(g){ return { id: g.id, nom: g.concepte || 'Activitat', data: g.data, hora: g.hora || '', desp: g }; }); }

/* nits de [a, b) que no tenen allotjament ni es passen viatjant, juntes per trams */
function nitsBuides(a, b, T){ var out = [];
  for (var k = a; k < b; k++) { if (hotelNit(k) || T.some(function(l){ return l.d0 <= k && k < l.d1; })) continue; var u = out[out.length - 1]; if (u && u.a === k) u.a = k + 1; else out.push({ de: k, a: k + 1 }); }
  return out; }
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
    if (!s.length && arriba[i] && i >= 0 && i < n) s.push(i + 1 < n ? P[i + 1].n1 : P.fi ? P.fi.n1 : r[1]);   // hi heu arribat i encara no hi teniu on dormir: hi sou fins a la parada següent
    return Math.max.apply(null, s.concat(p ? [p.n2] : [])); };
  llista('activitats').filter(function(x){ return dn(x.data) != null; }).concat(plansDesp()).sort(function(a, b){ return dn(a.data) - dn(b.data) || hm(a.hora) - hm(b.hora); }).forEach(function(x){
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
    N.push({ t: 'parada', i: i, c: P[i].c, de: de, a: a, nits: a - de, H: H[i] || [], X: X[i] || [], B: nitsBuides(de, i + 1 < n && seg.n1 > de ? Math.min(a, seg.n1) : a, T) });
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
  var fetes = 0; for (var k = d0; k < d1; k++) if (hotelNit(k)) fetes++;
  N.nits = fetes; N.buides = quantesNits(nitsBuides(d0, d1, T)); N.senses = N.filter(function(x){ return x.sense; }).length; N.d0 = d0; N.d1 = d1; N.T = T;
  return N; }

/* ---------- com es pinta ---------- */
function pintarIti(){
  var h = '<div class="bar"><h2>Itinerari</h2></div>', N = rutaIti();
  if (!N.length) return h + '<div class="empty">L’itinerari és buit. Toca el botó verd per posar-hi el primer vol o allotjament.</div>';
  var avui = dn(SV.avui()), tot = N.nits + N.buides, cos = N.map(function(x, j){ return NODE[x.t](x, N, j, avui); }).join(''), ple = !N.buides && !N.senses;
  var res = tot ? '<div class="it-res"><div><span>' + (ple ? '✓ <b>Tot reservat</b>' : '<b>' + N.nits + ' de ' + tot + '</b> ' + (tot === 1 ? 'nit reservada' : 'nits reservades')) + '</span>' + (N.senses ? '<span>' + (N.senses === 1 ? 'Falta <b>1</b> trajecte' : 'Falten <b>' + N.senses + '</b> trajectes') + '</span>' : ple ? '<span>' + nitsT(tot) + '</span>' : '') + '</div>' + tiraNits(N, avui) + '</div>' : '';
  return h + '<div class="it-cols"><div>' + res + '<div class="rv">' + cos + '</div></div>' + (paradesRuta().length ? '<aside class="it-mapa"><div class="mapa-gran" id="mapa" data-mini="1"></div></aside>' : '') + '</div>'; }

function nitsT(n){ return n + (n === 1 ? ' nit' : ' nits'); }
/* la tira del viatge: una casella per nit, juntes per parada i del seu color. Plena = hi teniu on dormir · buida = encara no · ratlla = es passa viatjant. Tocant-la es va a aquella part */
function tiraNits(N, avui){
  var G = [], P = N.filter(function(x){ return x.t === 'parada' && x.nits; });
  for (var k = N.d0; k < N.d1; k++) {
    var p = P.filter(function(x){ return x.de <= k && k < x.a; })[0], h = hotelNit(k), v = N.T.some(function(l){ return l.d0 <= k && k < l.d1; }), id = p ? 'p-' + p.i : h ? 'h' : v ? 'v' : 'x', g = G[G.length - 1];
    if (!g || g.id !== id) G.push(g = { id: id, p: p, c: p ? p.c : h ? h.ciutat : '', de: k, n: 0, S: '' });
    g.n++; g.S += '<i class="' + (h ? 'fet' : v ? 'via' : 'buit') + (k === avui ? ' avui' : '') + '"></i>'; }
  return '<div class="nits">' + G.map(function(g){
    var on = g.p ? g.id : '', f = -1; if (g.id === 'x') { N.forEach(function(x, j){ if (x.t === 'falta' && x.B.some(function(b){ return b.de <= g.de && g.de < b.a; })) f = j; }); if (f >= 0) on = 'f-' + f; }
    var t = (g.id === 'v' ? 'De viatge' : g.id === 'x' ? 'Per decidir' : g.c) + ', ' + rangCurt(g.de, g.de + g.n) + ', ' + nitsT(g.n), cos = '<span class="nits-c">' + g.S + '</span><span class="nits-t">' + (g.p ? '<b>' + (g.p.i + 1) + '</b><em>' + esc(g.c) + '</em>' : g.id === 'x' ? '<em>per decidir</em>' : '') + '</span>';
    return on ? '<button class="nits-g" style="flex-grow:' + g.n + ';--c:' + (color(g.c) || '#A9B4BF') + '" data-nit="' + on + '"' + (g.p ? ' data-p="' + g.p.i + '"' : '') + ' title="' + esc(t) + '" aria-label="' + esc(t) + '">' + cos + '</button>'
      : '<span class="nits-g" style="flex-grow:' + g.n + ';--c:' + (color(g.c) || '#A9B4BF') + '" title="' + esc(t) + '">' + cos + '</span>'; }).join('') + '</div>'; }
var NODE = {
  /* la ciutat d'on se surt i on es torna */
  casa: function(x, N, j, avui){ return '<div class="rv-casa"><i aria-hidden="true"></i><b>' + esc(x.c) + '</b>' + (x.n != null ? '<span>' + fdC(x.n) + '</span>' : '') + '</div>' +
    (x.H.length || x.X.length ? '<section class="rv-p" style="--c:' + color(x.c) + '">' + x.H.map(function(a){ return filaHotel(a, null, avui); }).join('') + x.X.map(function(o){ return filaPla(o, x.c, avui); }).join('') + '</section>' : ''); },
  solt: function(x, N, j, avui){ return '<section class="rv-p">' + x.H.map(function(a){ return filaHotel(a, null, avui); }).join('') + x.X.map(function(o){ return filaPla(o, '', avui); }).join('') + '</section>'; },
  parada: function(x, N, j, avui){
    var num = '<button class="rv-num' + (x.H.length ? '' : ' buit') + '" data-paramapa="' + x.i + '" title="Veure-ho al mapa" aria-label="Parada ' + (x.i + 1) + ': veure-la al mapa">' + (x.i + 1) + '</button>';
    var hi = avui >= x.de && (avui < x.a || (avui === x.a && !N.slice(j + 1).some(function(y){ return y.t === 'parada' && y.de <= avui; })));
    var cap = '<h3>' + esc(x.c) + (hi ? ' <em>Hi sou avui</em>' : '') + '</h3>';
    // de pas: només se'n surt o s'hi fa escala, sense dormir-hi
    if (!x.nits && !x.H.length && !x.X.length) return '<div class="rv-pas" id="p-' + x.i + '" data-p="' + x.i + '">' + num + cap + '<span>' + punts([fdC(x.de), escala(x, N, j)]) + '</span></div>';
    var foto = fotoDe(x.c);
    return '<section class="rv-p' + (hi ? ' ara' : '') + (foto ? ' amb-foto' : '') + '" id="p-' + x.i + '" data-p="' + x.i + '" data-foto="' + esc(x.c) + '" style="--c:' + color(x.c) + '"><header>' + (foto ? fotoHtml(foto) : '') + num + cap + '<span class="rv-d"><b>' + rangCurt(x.de, x.a) + '</b>' + (x.nits ? '<small>' + nitsT(x.nits) + '</small>' : '') + '</span></header>' +
      x.H.slice().sort(function(a, b){ return dn(a.entrada) - dn(b.entrada); }).map(function(a){ return filaHotel(a, x, avui); }).join('') +
      x.B.map(function(b){ return '<div class="rv-buit"><span class="rv-ic" aria-hidden="true">🌙</span><span><b>' + nitsT(b.a - b.de) + ' sense allotjament</b>' + (x.B.length > 1 || x.H.length ? '<small>' + rangCurt(b.de, b.a) + '</small>' : '') + '</span>' + botoFalta('A', x.c, '', b.de, b.a, 'Afegir') + '</div>'; }).join('') +
      x.X.map(function(o){ return filaPla(o, x.c, avui); }).join('') + '</section>'; },
  tram: function(x, N, j, avui){ return filaTram(x.l, avui); },
  prop: function(){ return '<div class="rv-prop" aria-hidden="true"></div>'; },
  /* encara no hi ha res reservat: nits sense lloc on dormir i/o sense saber com s'hi va */
  falta: function(x, N, j){
    var tit = x.nits ? nitsT(x.nits) + ' per decidir' : x.torna ? 'Falta la tornada a ' + esc(x.c1) : esc(deN(x.c0)).replace(/^d/, 'D') + ' a ' + esc(x.c1);
    var sub = x.nits ? punts([rangCurt(x.B[0].de, x.B[x.B.length - 1].a), x.c0 && x.c1 ? 'entre ' + x.c0 + ' i ' + x.c1 : '']) : 'Sense transport apuntat';
    return '<div class="rv-falta" id="f-' + j + '"><div>' + (x.nits ? '<span class="rv-ic" aria-hidden="true">🌙</span>' : '') + '<span><b>' + tit + '</b><small>' + sub + '</small></span><span class="rv-bts">' + (x.nits ? botoFalta('A', '', '', x.B[0].de, x.B[x.B.length - 1].a, 'Allotjament') : '') + (x.sense ? botoFalta('T', x.c0, x.c1, x.nits ? x.n0 : x.n1, null, 'Transport') : '') + '</span></div></div>'; }
};
/* ---------- una foto de cada lloc ----------
   De Wikivoyage (Wikimedia Commons, de llicència lliure). Només s'hi envia el nom del lloc; es busca un cop i queda desada en aquest dispositiu.
   Si no n'hi ha cap o no hi ha internet, la targeta queda com sempre, amb el color del lloc */
var WV = 'https://en.wikivoyage.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&', FOTOS = (function(){ try { return JSON.parse(localStorage.getItem('vw-fotos') || '{}') || {}; } catch (e) { return {}; } })(), FOTOS_ARA = {};
function clauFoto(c){ return String(c || '').trim().toLowerCase(); }
function fotoDe(c){ var f = FOTOS[clauFoto(c)]; return f && f.u ? f : null; }
function desaFoto(c, f){ f.t = Date.now(); FOTOS[clauFoto(c)] = f; try { localStorage.setItem('vw-fotos', JSON.stringify(FOTOS)); } catch (e) {} return f; }
function fotoHtml(f){ return '<img class="rv-foto' + (f.b ? '' : ' alta') + '" src="' + esc(f.u) + '" alt="" loading="lazy" decoding="async"><a class="rv-cred" href="' + esc(f.p) + '" target="_blank" rel="noopener noreferrer" title="' + esc('Foto: ' + [f.a, f.l, 'Wikimedia Commons'].filter(Boolean).join(' · ')) + '" aria-label="Autor i llicència de la foto">©</a>'; }
/* «Bali Island», «Illa de Bali» o «Ubud, Bali» també es busquen com a «Bali» i «Ubud» */
function nomsFoto(c){ var b = String(c).split(/[,(\/]/)[0].trim(), n = b.replace(/(^|\s)(islands?|illa|illes|islas?|ciutat|ciudad|city|town)(?=\s|$)/gi, ' ').replace(/^\s*(de la |de |del |d['’])/i, '').replace(/\s+/g, ' ').trim();
  return [String(c).trim(), b, n].filter(function(x, i, L){ return x && L.indexOf(x) === i; }); }
function buscaFoto(c){
  var demana = function(q){ return fetch(WV + q).then(function(r){ if (!r.ok) throw r.status; return r.json(); }).then(function(j){ return j.query || {}; }); }, QUE = 'prop=pageimages%7Cimages%7Ccoordinates&piprop=thumbnail%7Cname&pithumbsize=640&imlimit=500&colimit=50&', ll = llocDe(c), noms = nomsFoto(c);
  // d'una pàgina, la panoràmica de la capçalera; si no en té, la foto principal, si és apaïsada
  var tria = function(p){ if (!p || p.missing) return ''; var b = (p.images || []).map(function(x){ return x.title; }).filter(function(t){ return /banner/i.test(t) && !/default|generic|disambig/i.test(t) && /\.(jpe?g|png|webp)$/i.test(t); })[0], th = p.thumbnail || {};
    return b ? { t: b, b: 1 } : p.pageimage && th.width > th.height * 1.2 ? { t: 'File:' + p.pageimage } : ''; };
  var aprop = function(p){ var x = (p.coordinates || [])[0]; return !ll || !x || km([ll.lat, ll.lon], [x.lat, x.lon]) < 150; };   // un lloc amb el mateix nom a l'altra punta del món no val
  return demana(QUE + 'titles=' + encodeURIComponent(noms.join('|'))).then(function(q){
    var nou = {}; (q.normalized || []).concat(q.redirects || []).forEach(function(x){ nou[x.from] = x.to; });
    var final = function(n){ for (var i = 0; i < 4 && nou[n]; i++) n = nou[n]; return n; };
    return noms.reduce(function(a, n){ return a || (q.pages || []).filter(function(p){ return p.title === final(n) && aprop(p); }).map(tria)[0] || ''; }, '');
  }).then(function(f){ if (f || !ll) return f;
    return demana(QUE + 'generator=geosearch&ggsradius=10000&ggslimit=10&ggscoord=' + ll.lat + '%7C' + ll.lon).then(function(q){
      return (q.pages || []).sort(function(a, b){ return (a.title.indexOf('/') >= 0) - (b.title.indexOf('/') >= 0) || a.index - b.index; }).reduce(function(a, p){ return a || tria(p); }, ''); });
  }).then(function(f){ if (!f) return desaFoto(c, { u: '' });
    return demana('prop=imageinfo&iiprop=url%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&iiurlwidth=1280&titles=' + encodeURIComponent(f.t)).then(function(q){
      var i = (((q.pages || [])[0] || {}).imageinfo || [])[0], m = i && i.extmetadata || {}, net = function(x){ return String(x && x.value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 70); };
      return desaFoto(c, i && /^https:\/\/[\w.-]+\.wikimedia\.org\//.test(i.thumburl || '') ? { u: i.thumburl, p: /^https:\/\/commons\.wikimedia\.org\//.test(i.descriptionurl || '') ? i.descriptionurl : 'https://commons.wikimedia.org/', a: net(m.Artist), l: net(m.LicenseShortName), b: f.b || 0 } : { u: '' }); }); }); }
/* demana les que falten i les posa quan arriben, sense tornar a pintar res més */
function posaFotos(){
  $$('.rv-p[data-foto]').forEach(function(el){ var c = el.dataset.foto, k = clauFoto(c), f = FOTOS[k]; if (!k || el.classList.contains('amb-foto') || FOTOS_ARA[k] || (f && (f.u || Date.now() - f.t < 2592e6))) return;   // si no se'n va trobar cap, s'hi torna al cap d'un mes
    FOTOS_ARA[k] = 1; buscaFoto(c).then(function(f){ if (!f.u) return; $$('.rv-p[data-foto]').forEach(function(x){ if (clauFoto(x.dataset.foto) !== k || x.classList.contains('amb-foto')) return; x.classList.add('amb-foto'); x.querySelector('header').insertAdjacentHTML('afterbegin', fotoHtml(f)); }); }, function(){ delete FOTOS_ARA[k]; }); }); }
document.addEventListener('load', function(e){ if (e.target.classList && e.target.classList.contains('rv-foto')) e.target.classList.add('hi'); }, true);
document.addEventListener('error', function(e){ var x = e.target; if (!x.classList || !x.classList.contains('rv-foto')) return; var p = x.closest('.rv-p'); if (p) { p.classList.remove('amb-foto'); var a = p.querySelector('.rv-cred'); if (a) a.remove(); } x.remove(); }, true);

/* quanta estona s'està en un lloc de pas, si se saben les hores */
function escala(x, N, j){ var a = N[j - 1], b = N[j + 1]; if (!a || !b || a.t !== 'tram' || b.t !== 'tram' || !a.l.h1 || !b.l.h0) return 'de pas';
  var m = (b.l.d0 - a.l.d1) * 1440 + hm(b.l.h0) - hm(a.l.h1); return m > 0 && m <= 1440 ? 'escala de ' + (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min') : 'de pas'; }
function botoFalta(k, c0, c1, de, a, t){ return potEditar() ? '<button class="chipbtn mes" data-falta="' + esc([k, c0, c1, de == null ? '' : ds(de), a == null ? '' : ds(a)].join('|')) + '"><i aria-hidden="true">＋</i>' + t + '</button>' : ''; }

/* una fila que s'obre en tocar-la: a la vista, el que cal; a dins, la resta */
function filaIti(f){
  var ob = ITD_OB[f.id] != null ? ITD_OB[f.id] : !!f.avui, det = (f.fets ? '<div class="facts">' + f.fets + '</div>' : '') + (f.arx || f.acc ? '<div class="peu-p">' + (f.arx || '') + (f.acc || '') + '</div>' : ''), cap = '<span class="rv-ic" aria-hidden="true">' + f.ic + '</span><span class="rv-t"><b>' + esc(f.tit) + '</b>' + (f.sub ? '<small>' + f.sub + '</small>' : '') + '</span>';
  return '<article class="rv-f ' + f.cl + (f.peu ? ' amb-peu' : '') + (ob && det ? ' obert' : '') + '" id="' + f.id + '">' + (det ? '<button class="rv-cap" data-rv="' + f.id + '" aria-expanded="' + ob + '">' + cap + (f.arx ? '<span class="rv-clip" title="Té arxius">' + CLIP + '</span>' : '') + CHEV + '</button>' : '<div class="rv-cap">' + cap + '</div>') +
    (f.peu ? '<div class="rv-peu">' + f.peu + '</div>' : '') + (det ? '<div class="rv-det">' + det + '</div>' : '') + '</article>'; }
function arxIti(o){ return (o.arxius || []).map(function(f){ return f.id ? '<button class="chipbtn" data-fitxer="' + esc(f.id) + '">📄 ' + esc(f.nom) + '</button>' : '<a class="chipbtn" target="_blank" rel="noopener" href="' + esc(f.url) + '">📄 ' + esc(f.nom) + '</a>'; }).join(''); }
function llocIti(q){ return q ? '<a class="rv-ll" target="_blank" rel="noopener" title="Obrir-ho a Google Maps" href="' + mapaUrl(q) + '">📍 <span>' + esc(q) + '</span></a>' : ''; }
function editaIti(k, o, nom){ return potEditar() ? '<button class="chipbtn" data-obre="' + k + ':' + esc(o.id) + '" aria-label="Editar ' + esc(nom) + '">Editar</button>' : ''; }
function cancelIti(o){ return fet('Cancel·lació gratis fins', o.cancelFins ? fdC(dn(o.cancelFins)) : '') + fet('Notes', o.notes); }

function filaHotel(o, p, avui){
  var e = dn(o.entrada), s = dn(o.sortida), sencer = p && e === p.de && s === p.a, nom = o.nom || 'Allotjament';
  return filaIti({ id: cardId('A', o.id), cl: 'k-A', ic: aIcon(o.tipus), tit: nom, avui: avui === e,
    sub: punts([sencer || e == null ? '' : rangCurt(e, s) + (s != null ? ' · ' + nitsT(s - e) : ''), o.plataforma, o.esmorzar ? 'esmorzar inclòs' : '', !p ? o.ciutat : '']),
    peu: llocIti(o.adreca) + avisPagament('allotjaments', o),
    fets: fet('Núm. reserva', locs(o)) + fet('PIN', (o.reserves || []).map(function(r){ return r.pin; }).filter(Boolean).join(' · ')) + telefon(o.telefon) + fet('Habitacions', habit(o)) + cancelIti(o), arx: arxIti(o), acc: editaIti('A', o, nom) }); }
/* una activitat reservada, o una despesa d'«Activitats i entrades» */
function filaPla(o, c, avui){
  var d = dn(o.data), g = o.desp, nom = o.nom || 'Activitat';
  return filaIti({ id: cardId(g ? 'G' : 'X', o.id), cl: 'k-X', ic: '🎟️', tit: nom, avui: false,
    sub: punts([fdC(d), o.hora, g ? '' : o.tipus, o.ciutat && o.ciutat.trim().toLowerCase() !== String(c || '').toLowerCase() ? o.ciutat : '']),
    peu: g ? avisDespesa(g) : llocIti(o.puntTrobada) + avisPagament('activitats', o),
    fets: g ? '' : fet('Núm. reserva', locs(o)) + fet('Reservat a', o.plataforma) + telefon(o.telefon) + cancelIti(o), arx: arxIti(g || o),
    acc: g ? '<button class="chipbtn" data-desp="' + esc(g.id) + '" aria-label="Editar ' + esc(nom) + '">Editar</button>' : editaIti('X', o, nom) }); }
function avisDespesa(g){ if (alFinal('despeses', g)) return ''; var f = partsDe('despeses', g).filter(function(p){ return !p.fet && p.q > .004; }).length;
  return f ? '<button class="pin falta anar" data-andesp="' + esc(g.id) + '">' + (f === 1 ? 'Falta 1' : 'Falten ' + f) + ' per pagar →</button>' : ''; }
/* un trajecte entre dues parades */
function filaTram(l, avui){
  var o = l.t, mes = l.d1 - l.d0, md = modeDe(o.tipus), tipus = String(o.tipus || 'Transport').split('/')[0].trim(), alt = /^altres?$/i.test(tipus);
  var h = l.h0 || l.h1 ? '<b class="rv-h">' + esc(l.h0 || '?') + (l.h1 ? ' – ' + esc(l.h1) + (mes > 0 ? '<sup title="Arriba ' + esc(fdC(l.d1)) + '">+' + mes + '</sup>' : '') : '') + '</b>' : '';
  return filaIti({ id: cardId('T', o.id, l.torn), cl: 'k-T m-' + md, ic: tIcon(o.tipus), tit: (alt ? 'Trajecte' : tipus) + ' a ' + (l.de || '?'), avui: avui === l.d0,
    sub: punts([esc(fdC(l.d0)), h, esc([o.companyia, l.num].filter(Boolean).join(' '))], true),
    peu: l.torn ? '' : avisPagament('transports', o),
    fets: (mes > 0 ? fet('Arriba', fdC(l.d1) + (l.h1 ? ', ' + l.h1 : '')) : '') + fet('Localitzador', locs(o)) + fet('Reservat a', o.plataforma) + fet('Equipatge', o.equipatge) + cancelIti(o), arx: arxIti(o), acc: parella({ k: 'T', o: o, l: l }) + editaIti('T', o, (l.o || '') + ' → ' + (l.de || '')) }); }

/* ---------- obrir, anar-hi i lligar-ho amb el mapa ---------- */
function obreIti(id, si){ var el = document.getElementById(id), b = el && el.querySelector('.rv-cap[data-rv]'); if (!b) return el; ITD_OB[id] = si; el.classList.toggle('obert', si); b.setAttribute('aria-expanded', si); return el; }
function ressalta(el, dalt){ if (!el) return; el.scrollIntoView({ block: dalt && el.offsetHeight > window.innerHeight * .6 ? 'start' : 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
anarA = function(id){ if (TAB !== 'iti' || !document.getElementById(id)) anarPestanya('iti'); obreIti(id, true); ressalta(document.getElementById(id)); };
function mapaCostat(){ var a = $('.it-mapa'); return TAB === 'iti' && a && a.offsetWidth > 0; }
function dibuixarCostat(){ var el = $('#mapa'); if (mapaCostat() && el && !el.dataset.fet) { el.dataset.fet = '1'; dibuixarMapa(); } }
NOUS_TABS.iti = function(){ return pintarIti(); };
var pintarAbansIti = pintar;
pintar = function(){ pintarAbansIti.apply(this, arguments); if (TAB === 'iti' && D) { dibuixarCostat(); posaFotos(); } };
window.addEventListener('resize', function(){ if (TAB === 'iti' && D) dibuixarCostat(); });
var MAPA_OBRE = null, MAPA_TRIA = null, MAPA_MARCA = null;   // els posa el mapa quan es dibuixa
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-rv],[data-paramapa],[data-falta],[data-andesp],[data-nit]'); if (!t || !D) return; var d = t.dataset, p;
  if (d.nit) ressalta(document.getElementById(d.nit), true);
  else if (d.rv) obreIti(d.rv, t.getAttribute('aria-expanded') !== 'true');
  else if (d.paramapa) { if (mapaCostat()) { if (MAPA_TRIA) MAPA_TRIA(+d.paramapa); } else { MAPA_OBRE = +d.paramapa; anarPestanya('mapa'); window.scrollTo(0, 0); } }
  else if (d.andesp) { var g = trobaD('despeses', d.andesp); if (!g) return; posaVista('llista'); delete TG_TANC[subDe(g).sub]; TG_TOT[subDe(g).sub] = 1; DX_OB['despeses:' + g.id] = 1; anarPestanya('desp'); p = document.getElementById(idD('despeses', g)); if (p) { p.scrollIntoView({ block: 'center', behavior: 'smooth' }); p.classList.add('flash'); } }
  else if (d.falta) { p = d.falta.split('|'); formulari(p[0] === 'A' ? 'allotjaments' : 'transports'); omple(p); } });
/* el formulari de reserva, amb el que ja se sap posat */
function omple(p){ var v = function(id, x){ var e = $('#' + id); if (e && x) e.value = x; };
  if (p[0] === 'A') { v('f_ciutat', p[1]); v('f_entrada', p[3]); v('f_sortida', p[4]); } else { v('f_origen', p[1]); v('f_desti', p[2]); v('f_dataSortida', p[3]); v('f_dataArribada', p[3]); }
  datesBuides(document); }
/* en passar per una parada, es marca al mapa del costat */
document.addEventListener('mouseover', function(e){ if (!MAPA_MARCA || TAB !== 'iti') return; var p = e.target.closest && e.target.closest('[data-p]'); MAPA_MARCA(p ? +p.dataset.p : null); });
/* durant el viatge, la pestanya s'obre pel dia d'avui */
document.addEventListener('click', function(e){ if (!e.target.closest('.tabs [data-tab="iti"]')) return; setTimeout(function(){ var a = $('.rv-p.ara'); if (a) a.scrollIntoView({ block: 'start' }); }, 30); });

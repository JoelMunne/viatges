/* Per on passa cada trajecte que no és en avió.
   - El vaixell va per l'aigua (mar, rius i llacs). Es calcula aquí mateix, amb el mapa de costes de «geo/».
   - El bus, el cotxe, el taxi i la moto van per la carretera (OSRM, amb dades d'OpenStreetMap). Si pel mig hi ha un ferri, aquell tros es dibuixa com un vaixell.
   - El tren va per la via (BRouter, també amb OpenStreetMap). Mentre no respon, o si no respon, surt amb les vies de «geo/».
   El que ja s'ha trobat es guarda en aquest dispositiu: el proper cop surt de seguida. */
var CAMINS = (function(){ try { return JSON.parse(localStorage.getItem('vw-camins') || '{}'); } catch (e) { return {}; } })(), CAMINS_FETS = {}, CAMINS_EN = {}, CAMI_DIA = Math.floor(Date.now() / 864e5);
/* quines peces hi ha (24 per fila, 12 files): m = una imatge, t = tot terra, a = res. A «m», blanc és terra; a «v», blanc és via */
var CAMI_PECES = { m: 'aaammmmmmmmmmmmmmmmmammammmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmammmmmmmmmmmmmaaammmmmmmmmmmmmmmmmmmaammaammmmaammmtmmmmmmmmmmmmaammmmmammmmmmmmmmmmmmmmmaammmmmammmmmmammmmmmmmmmmmmmmmmmmmmmmmmmmmmmmaaaaammmaamammaamammmmmaaaaaammmmmamammmaaaaammaammmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm',
  v: 'aaaaaaaaaaaaaaaaaaaaaaaaammmmaaaaaaammmmmmaaammmaammmmmmmaammmmmmmmmmmaaaaammmmmaaammmmmmmmmmmaaaaaammmmaammammmmmmmmaaaaaaaammmmammmmmammmmmaaaaaaaaammmmaammmaaammmaaaaaaaaaammmaammmmaaammmmaaaaaaaammaaaammaaaammmmmaaaaaaamaaaaaaaaaaaaaaamaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' };

/* ---- la geometria ---- */
function camiKm(L){ var s = 0; for (var i = 1; i < L.length; i++) s += km([L[i - 1][1], L[i - 1][0]], [L[i][1], L[i][0]]); return s; }
/* línia ↔ text curt (el format de Google, amb 4 decimals: uns 10 metres) */
function camiText(L){ var s = '', ax = 0, ay = 0, n = function(v){ v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { s += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } s += String.fromCharCode(v + 63); };
  L.forEach(function(p){ var x = Math.round(p[0] * 1e4), y = Math.round(p[1] * 1e4); n(y - ay); n(x - ax); ax = x; ay = y; }); return s; }
function camiLlegeix(s, f){ var L = [], x = 0, y = 0, i = 0, n = function(){ var b, r = 0, d = 0; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << d; d += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; f = f || 1e4;
  while (i < s.length) { y += n(); x += n(); L.push([x / f, y / f]); } return L; }
/* treu els punts que no s'arribarien a veure: els que s'aparten menys de t quilòmetres de la línia */
function camiPrim(L, t){ if (L.length < 3) return L; var k = Math.cos(L[0][1] * Math.PI / 180) * 111.2, Q = L.map(function(p){ return [p[0] * k, p[1] * 111.2]; }), viu = new Uint8Array(L.length), P = [[0, L.length - 1]]; viu[0] = viu[L.length - 1] = 1; t *= t;
  while (P.length) { var s = P.pop(), a = Q[s[0]], b = Q[s[1]], dx = b[0] - a[0], dy = b[1] - a[1], d2 = dx * dx + dy * dy, mil = 0, m = 0;
    for (var i = s[0] + 1; i < s[1]; i++) { var u = d2 ? Math.max(0, Math.min(1, ((Q[i][0] - a[0]) * dx + (Q[i][1] - a[1]) * dy) / d2)) : 0, ex = Q[i][0] - a[0] - u * dx, ey = Q[i][1] - a[1] - u * dy, e = ex * ex + ey * ey; if (e > mil) { mil = e; m = i; } }
    if (mil > t) { viu[m] = 1; P.push([s[0], m], [m, s[1]]); } }
  return L.filter(function(p, i){ return viu[i]; }); }
/* quan no hi ha manera de saber per on passa: una corba suau, que no sembli una carretera */
function camiCorba(A, B){ var k = Math.cos((A[1] + B[1]) / 2 * Math.PI / 180) || 1, dx = (B[0] - A[0]) * k, dy = B[1] - A[1], c = [(A[0] + B[0]) / 2 + dy * .16 / k, (A[1] + B[1]) / 2 - dx * .16], L = []; for (var i = 0; i <= 24; i++) { var t = i / 24, u = 1 - t; L.push([u * u * A[0] + 2 * u * t * c[0] + t * t * B[0], u * u * A[1] + 2 * u * t * c[1] + t * t * B[1]]); } return L; }

/* ---- el que ja se sap ---- */
function clauCami(md, A, B){ return md.charAt(0) + [A[0], A[1], B[0], B[1]].map(function(x){ return x.toFixed(4); }).join(','); }
/* P: els trossos, cadascun amb el seu mitjà (carretera, tren, vaixell, o «peu» si és per terra fins al port) · PL i lin: el mateix amb menys punts (a trossos i tot seguit), per calcular-hi coses · prov: encara se'n busca un de millor */
function camiSabut(md, A, B){ var k = clauCami(md, A, B), c = CAMINS_FETS[k]; if (c) return c; var x = CAMINS[k]; if (!x || !x.s) return null;
  try { return obreCami(k, x.s.map(function(s){ return { m: s[0], lin: camiLlegeix(s[1]) }; }), x.p); } catch (e) { delete CAMINS[k]; return null; } }
function obreCami(k, P, prov){ var d = P.reduce(function(a, p){ return a + camiKm(p.lin); }, 0), Q = P.map(function(p){ return { m: p.m, lin: camiPrim(p.lin, d / 1300) }; }); return CAMINS_FETS[k] = { P: P, PL: Q, lin: Q.reduce(function(a, p){ return a.concat(a.length ? p.lin.slice(1) : p.lin); }, []), km: d, prov: prov }; }
/* els trossos fins a la fracció x del camí (per anar-lo dibuixant mentre es veu la ruta) */
function camiFins(P, x){ var D = P.map(function(p){ return p.km || (p.km = camiKm(p.lin)); }), q = x * D.reduce(function(a, d){ return a + d; }, 0), R = []; P.some(function(p, i){ if (q >= D[i]) { R.push(p); q -= D[i]; return false; } if (q > 0) R.push({ m: p.m, lin: lloFins(p.lin, q / D[i]) }); return true; }); return R; }
function lloFins(L, x){ var S = llargs(L), i = 1; while (i < L.length && S[i] < x) i++; return L.slice(0, i).concat([enCami(L, x)]); }
function guardaCami(k, P, prov){ var tot = P.reduce(function(a, p){ return a + camiKm(p.lin); }, 0), t = Math.max(.02, Math.min(.35, tot / 7000)); P = P.filter(function(p){ return p.lin.length > 1; }).map(function(p){ return { m: p.m, lin: camiPrim(p.lin, t) }; });
  CAMINS[k] = { s: P.map(function(p){ return [p.m, camiText(p.lin)]; }), d: CAMI_DIA }; if (prov) CAMINS[k].p = 1;
  var K = Object.keys(CAMINS); if (K.length > 80) K.sort(function(a, b){ return (CAMINS[a].d || 0) - (CAMINS[b].d || 0); }).slice(0, K.length - 80).forEach(function(x){ if (x !== k) delete CAMINS[x]; });
  try { localStorage.setItem('vw-camins', JSON.stringify(CAMINS)); } catch (e) { } return obreCami(k, P, prov); }
/* busca per on passa i avisa cada cop que en sap alguna cosa més (primer un camí aproximat, potser, i després el bo) */
function buscaCami(md, A, B, avisa){ var k = clauCami(md, A, B), c = camiSabut(md, A, B); if (c && !c.prov) return; if (CAMINS_EN[k]) { CAMINS_EN[k].push(avisa); return; } CAMINS_EN[k] = [avisa];
  var diu = function(c){ if (c) CAMINS_EN[k].forEach(function(f){ try { f(c); } catch (e) { if (window.console) console.error(e); } }); }, fi = function(){ delete CAMINS_EN[k]; }, corba = function(){ if (!CAMINS_FETS[k]) diu(obreCami(k, [{ m: md, lin: camiCorba(A, B) }], 1)); };
  (md === 'vaixell' ? camiAigua(A, B).then(function(P){ if (P) diu(guardaCami(k, P)); }) :
    md === 'tren' ? Promise.all([c ? null : camiVia(A, B).then(function(P){ if (P && !(CAMINS_FETS[k] && !CAMINS_FETS[k].prov)) diu(guardaCami(k, P, 1)); }).catch(function(){}), camiTren(A, B).then(function(P){ if (P) diu(guardaCami(k, P)); }).catch(function(){})]) :
    camiCarretera(A, B).then(function(P){ if (P) diu(guardaCami(k, P)); })).catch(function(){}).then(function(){ corba(); fi(); }, fi); }

/* ---- per la carretera i per la via: serveis gratuïts i sense registre, d'un en un i sense presses ---- */
var CAMI_CUA = {};
function camiDemana(host, url, ms, text){ var q = CAMI_CUA[host] = (CAMI_CUA[host] || Promise.resolve()).then(function(){ var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function(){ c.abort(); }, ms), net = function(){ clearTimeout(t); };
    return fetch(url, c ? { signal: c.signal } : {}).then(function(r){ if (!r.ok) throw new Error(r.status); return text ? r.text() : r.json(); }).then(function(x){ net(); return x; }, function(e){ net(); throw e; }); });
  CAMI_CUA[host] = q.catch(function(){}).then(function(){ return new Promise(function(f){ setTimeout(f, 1050); }); }); return q; }   // com a molt, una petició per segon
var CAMI_OSRM = ['https://routing.openstreetmap.de/routed-car/route/v1/driving/', 'https://router.project-osrm.org/route/v1/driving/'], camiTorn = 0;
function camiCarretera(A, B){ var q = [A, B].map(function(p){ return p[0].toFixed(5) + ',' + p[1].toFixed(5); }).join(';'), n = camiTorn++, demana = function(i, mes){ return camiDemana(CAMI_OSRM[i % 2], CAMI_OSRM[i % 2] + q + '?geometries=polyline&overview=' + mes, 9000); }, va = function(mes){ return demana(n, mes).catch(function(){ return demana(n + 1, mes); }); };
  return va('full').then(function(j){ var r = j.code === 'Ok' && j.routes && j.routes[0]; if (!r) return null; var L = camiLlegeix(r.geometry, 1e5), d = kmP(A, B); if (r.distance / 1000 > 60 + 6 * d) return null;   // una volta que no té sentit: no hi ha carretera que hi vagi
    var ext = function(L){ var a = L[0], z = L[L.length - 1]; if (kmP(A, a) > .05) L.unshift(A); if (kmP(z, B) > .05) L.push(B); return L; };
    return camiMulla(L).catch(function(){ return false; }).then(function(mar){ if (!mar) return [{ m: 'carretera', lin: ext(L) }];
      // un tros llarg per damunt de l'aigua: és un pont o un ferri? El servei ho diu, pas a pas
      return va('false&steps=true').then(function(j){ var P = [], u = null; j.routes[0].legs.forEach(function(l){ l.steps.forEach(function(s){ var m = s.mode === 'ferry' ? 'vaixell' : 'carretera', g = camiLlegeix(s.geometry, 1e5); if (g.length < 2) return; if (u && u.m === m) u.lin = u.lin.concat(g.slice(1)); else { u = { m: m, lin: g }; P.push(u); } }); });
        if (!P.length) return [{ m: 'carretera', lin: ext(L) }]; if (kmP(A, P[0].lin[0]) > .05) P[0].lin.unshift(A); u = P[P.length - 1]; if (kmP(u.lin[u.lin.length - 1], B) > .05) u.lin.push(B); return P; }, function(){ return [{ m: 'carretera', lin: ext(L) }]; }); }); }); }
function kmP(a, b){ return km([a[1], a[0]], [b[1], b[0]]); }
function camiTren(A, B){ var u = 'https://brouter.de/brouter?lonlats=' + [A, B].map(function(p){ return p[0].toFixed(5) + ',' + p[1].toFixed(5); }).join('%7C') + '&profile=rail&alternativeidx=0&format=kml', cop = 0;
  var va = function(){ return camiDemana('brouter', u, 20000, true).then(function(t){ var x = /<LineString>[\s\S]*?<coordinates>([\s\S]*?)<\/coordinates>/.exec(t); if (!x) throw new Error('res'); return x[1].trim().split(/\s+/).map(function(p){ p = p.split(','); return [+p[0], +p[1]]; }); }).catch(function(e){ if (++cop > 2) throw e; return new Promise(function(f){ setTimeout(f, 1500 * cop); }).then(va); }); };   // quan va carregat, diu que no: es torna a provar
  return va().then(function(L){ if (L.length < 2 || kmP(A, L[0]) > 40 || kmP(B, L[L.length - 1]) > 40 || camiKm(L) > 60 + 5 * kmP(A, B)) return null;
    var P = [{ m: 'tren', lin: L }], z = L[L.length - 1], d0 = kmP(A, L[0]), d1 = kmP(z, B); if (d0 > 4) P.unshift({ m: 'peu', lin: [A, L[0]] }); else if (d0 > .05) L.unshift(A); if (d1 > 4) P.push({ m: 'peu', lin: [z, B] }); else if (d1 > .05) L.push(B); return P; }); }   // si l'estació queda lluny, fins allà a punts

/* ---- per l'aigua (i, si no hi ha res millor, per les vies de «geo/») ---- */
var CAMI_IMG = {};
function camiPeca(capa, x, y){ var q = CAMI_PECES[capa].charAt(y * 24 + x), n = capa + x + '_' + y; if (q !== 'm') return Promise.resolve(q === 't' ? 't' : null);
  return CAMI_IMG[n] = CAMI_IMG[n] || new Promise(function(ok, ko){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = function(){ delete CAMI_IMG[n]; ko(new Error('Falta ' + n)); }; i.src = 'geo/' + n + '.webp'; }); }
/* el tros de món que cal, en una graella de W per H. bo[i] = 1 on es pot anar (aigua, o via). q: quants píxels de la peça hi ha a cada casella (els rius i les vies, que són d'un píxel, no es perden mai) */
function camiGraella(capa, x0, y0, x1, y1, max){ var W0 = (x1 - x0) * 120, H0 = (y1 - y0) * 120, q = Math.max(1, Math.sqrt(W0 * H0 / max)), W = Math.max(2, Math.round(W0 / q)), H = Math.max(2, Math.round(H0 / q)), e = 120 / q, F = [];
  for (var ty = Math.max(0, Math.floor((90 - y1) / 15)); ty <= Math.min(11, Math.floor((90 - y0) / 15)); ty++) for (var tx = Math.floor((x0 + 180) / 15); tx <= Math.floor((x1 + 180) / 15); tx++) F.push([tx, ty]);
  return Promise.all(F.map(function(f){ return camiPeca(capa, (f[0] % 24 + 24) % 24, f[1]); })).then(function(I){ var c = document.createElement('canvas'), n = Math.ceil(q - .01), bo = new Uint8Array(W * H); c.width = W; c.height = H; var g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false;
    g.fillStyle = capa === 'v' ? '#000' : '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = capa === 'v' ? 'lighten' : 'darken';
    for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) F.forEach(function(f, i){ var X = (f[0] * 15 - 180 - x0) * e - a / q, Y = (y1 - 90 + f[1] * 15) * e - b / q; if (I[i] === 't') return; if (I[i]) g.drawImage(I[i], X, Y, 15 * e, 15 * e); else if (capa === 'm') { g.fillStyle = '#000'; g.fillRect(X, Y, 15 * e, 15 * e); } });
    var D = g.getImageData(0, 0, W, H).data; for (var i = 0; i < bo.length; i++) bo[i] = capa === 'v' ? D[i * 4] > 127 ? 1 : 0 : D[i * 4] < 128 ? 1 : 0; c.width = c.height = 1;
    return { bo: bo, W: W, H: H, e: e, x0: x0, y1: y1 }; }); }
/* passa per l'aigua més de quatre quilòmetres seguits? */
function camiMulla(L){ var x0 = 999, x1 = -999, y0 = 99, y1 = -99; L.forEach(function(p){ x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
  return camiGraella('m', x0 - .1, y0 - .1, x1 + .1, y1 + .1, 6e5).then(function(G){ var s = 0, mil = 0, sec = 0; for (var i = 1; i < L.length; i++) { var d = kmP(L[i - 1], L[i]), n = Math.max(1, Math.ceil(d)); for (var j = 1; j <= n; j++) { var x = L[i - 1][0] + (L[i][0] - L[i - 1][0]) * j / n, y = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * j / n, o = G.bo[Math.floor((G.y1 - y) * G.e) * G.W + Math.floor((x - G.x0) * G.e)]; if (o) { s += d / n; mil = Math.max(mil, s); } else s = 0; } } return mil > 4; }); }
function camiAigua(A, B){ return camiCerca('m', A, B, .42).then(function(r){ return r.terra > 60 && r.terra > .3 * r.km ? camiCerca('m', A, B, 1.5).then(function(s){ return s.terra < r.terra * .6 ? s : r; }) : r; }).then(function(r){ return r.P; }); }   // si queda molt de camí per terra, potser és que cal fer una volta més gran
function camiVia(A, B){ return camiCerca('v', A, B, .4).then(function(r){ return r.terra > .3 * r.km ? null : r.P; }); }
/* el camí més curt per on es pot anar. Per fora també es pot, però surt molt car: només quan no hi ha més remei (fins al port). El vaixell, a més, s'aparta una mica de la costa.
   Es fa a estones curtes, perquè el mapa no s'encalli mentrestant */
function camiCerca(capa, A, B, mg){ B = [B[0] - 360 * Math.round((B[0] - A[0]) / 360), B[1]]; var mar = capa === 'm', cs = Math.max(.15, Math.cos((A[1] + B[1]) / 2 * Math.PI / 180)), ll = Math.max(.02, Math.hypot((B[0] - A[0]) * cs, B[1] - A[1])), m = Math.max(.6, Math.min(24, ll * mg));
  return camiGraella(capa, Math.min(A[0], B[0]) - m / cs, Math.max(-84, Math.min(A[1], B[1]) - m), Math.max(A[0], B[0]) + m / cs, Math.min(84, Math.max(A[1], B[1]) + m), 9e5).then(function(G){ var W = G.W, H = G.H, N = W * H, e = G.e, i, x, y, cel = function(p){ return Math.max(0, Math.min(H - 1, Math.floor((G.y1 - p[1]) * e))) * W + Math.max(0, Math.min(W - 1, Math.floor((p[0] - G.x0) * e))); };
    var K = mar ? Math.max(2, Math.min(26, ll * e * .022)) : 0, fora = mar ? 14 : 9, cost = new Float32Array(N), D = null, R2 = Math.SQRT2;
    if (mar) { D = new Float32Array(N); for (i = 0; i < N; i++) D[i] = G.bo[i] ? 99 : 0;   // a quina distància és la costa
      for (y = 1; y < H; y++) for (x = 1; x < W - 1; x++) { i = y * W + x; if (D[i]) D[i] = Math.min(D[i], D[i - 1] + 1, D[i - W] + 1, D[i - W - 1] + R2, D[i - W + 1] + R2); }
      for (y = H - 2; y >= 0; y--) for (x = W - 2; x > 0; x--) { i = y * W + x; if (D[i]) D[i] = Math.min(D[i], D[i + 1] + 1, D[i + W] + 1, D[i + W + 1] + R2, D[i + W - 1] + R2); } }
    for (i = 0; i < N; i++) cost[i] = !G.bo[i] ? fora : mar && D[i] < K ? 1 + 1.5 * Math.pow(1 - D[i] / K, 2) : 1;
    var a = cel(A), b = cel(B), bx = b % W, by = (b - bx) / W, g = new Float32Array(N).fill(1e9), de = new Int8Array(N).fill(-1), fet = new Uint8Array(N), VX = [1, -1, 0, 0, 1, 1, -1, -1], VY = [0, 0, 1, -1, 1, -1, 1, -1], LG = VX.map(function(v, j){ return Math.hypot(v * cs, VY[j]); }), Q = [], p = 0, q = 3,
      h = function(x, y){ return Math.hypot((x - bx) * cs, y - by) * 1.04; }, posa = function(i, f){ var k = Math.max(p, f * q | 0); (Q[k] || (Q[k] = [])).push(i); };
    g[a] = 0; posa(a, h(a % W, (a / W) | 0));
    return new Promise(function(ok, ko){ var volta = function(){ var t = performance.now(); try { for (;;) { for (var n = 0; n < 1500; n++) { while (p < Q.length && !(Q[p] && Q[p].length)) { Q[p] = null; p++; } if (p >= Q.length) { ko(new Error('Sense camí')); return; }
            var c = Q[p].pop(); if (fet[c]) continue; fet[c] = 1; if (c === b) { ok(); return; } var cx = c % W, cy = (c - cx) / W;
            for (var j = 0; j < 8; j++) { var nx = cx + VX[j], ny = cy + VY[j]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; var o = ny * W + nx; if (fet[o]) continue; var ng = g[c] + LG[j] * (cost[c] + cost[o]) / 2; if (ng < g[o]) { g[o] = ng; de[o] = j; posa(o, ng + h(nx, ny)); } } }
          if (performance.now() - t > 9) { setTimeout(volta, 0); return; } } } catch (e) { ko(e); } }; volta(); })
    .then(function(){ var C = [], c = b; while (c !== a) { C.push(c); c -= VY[de[c]] * W + VX[de[c]]; } C.push(a); C.reverse(); return camiPolit(C, G, cost, cs, K, A, B, mar); }); }); }
/* de la cadena de caselles a una línia neta: recta on es pot (mar obert), arrodonida als girs, i cada tros amb el seu mitjà */
function camiPolit(C, G, cost, cs, K, A, B, mar){ var W = G.W, n = C.length, X = C.map(function(c){ return c % W; }), Y = C.map(function(c, i){ return (c - X[i]) / W; }), S = [0], i; for (i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot((X[i] - X[i - 1]) * cs, Y[i] - Y[i - 1]) * (cost[C[i]] + cost[C[i - 1]]) / 2);
  var viu = new Uint8Array(n), P = [[0, n - 1]], recte = function(a, b){ var dx = X[b] - X[a], dy = Y[b] - Y[a], u = Math.max(Math.abs(dx), Math.abs(dy)), s = 0, l = Math.hypot(dx * cs, dy), max = (S[b] - S[a]) * 1.012 + .4; for (var t = 1; t <= u; t++) { s += cost[Math.round(Y[a] + dy * t / u) * W + Math.round(X[a] + dx * t / u)]; if (s * l / u > max) return false; } return true; };
  // els canvis de terra a aigua es respecten sempre
  var terra = C.map(function(c){ return G.bo[c] ? 0 : 1; }), talls = [0]; for (i = 1; i < n; i++) if (terra[i] !== terra[i - 1]) talls.push(i); talls.push(n - 1); P = []; for (i = 1; i < talls.length; i++) if (talls[i] > talls[i - 1]) P.push([talls[i - 1], talls[i]]); viu[0] = viu[n - 1] = 1; talls.forEach(function(t){ viu[t] = 1; });
  while (P.length) { var s = P.pop(), a = s[0], b = s[1]; if (b - a < 2 || recte(a, b)) continue; var dx = (X[b] - X[a]) * cs, dy = Y[b] - Y[a], mil = -1, m = (a + b) >> 1; for (i = a + 1; i < b; i++) { var d = Math.abs((X[i] - X[a]) * cs * dy - (Y[i] - Y[a]) * dx); if (d > mil) { mil = d; m = i; } } viu[m] = 1; P.push([a, m], [m, b]); }
  var V = []; for (i = 0; i < n; i++) if (viu[i]) V.push([G.x0 + (X[i] + .5) / G.e, G.y1 - (Y[i] + .5) / G.e, terra[i]]);
  // els extrems són els llocs de debò, no el centre de la casella
  V[0] = [A[0], A[1], V[0][2]]; if (V.length > 1) V[V.length - 1] = [B[0], B[1], V[V.length - 1][2]]; else V.push([B[0], B[1], V[0][2]]);
  var rm = Math.max(2.5, K * 1.6) / G.e, L = [V[0]]; for (i = 1; i < V.length - 1; i++) { var q = V[i], u = V[i - 1], v = V[i + 1], l1 = Math.hypot((q[0] - u[0]) * cs, q[1] - u[1]), l2 = Math.hypot((v[0] - q[0]) * cs, v[1] - q[1]), r = Math.min(l1 / 2, l2 / 2, rm), f1 = l1 ? r / l1 : 0, f2 = l2 ? r / l2 : 0, a1 = [q[0] + (u[0] - q[0]) * f1, q[1] + (u[1] - q[1]) * f1], a2 = [q[0] + (v[0] - q[0]) * f2, q[1] + (v[1] - q[1]) * f2];
    for (var k = 0; k <= 6; k++) { var t = k / 6, w = 1 - t; L.push([w * w * a1[0] + 2 * w * t * q[0] + t * t * a2[0], w * w * a1[1] + 2 * w * t * q[1] + t * t * a2[1], q[2]]); } }
  L.push(V[V.length - 1]);
  // trossos: per l'aigua, i per terra només si n'hi ha prou perquè es vegi
  var T = [], tot = 0, sec = 0; L.forEach(function(p, i){ var x = T[T.length - 1], q = [p[0], p[1]]; if (i) { var d = kmP(L[i - 1], p); tot += d; if (p[2] && L[i - 1][2]) sec += d; } if (!x || x.t !== p[2]) { if (x) x.lin.push(q); T.push({ t: p[2], lin: [q] }); } else x.lin.push(q); });
  if (!mar) return { P: [{ m: 'tren', lin: L.map(function(p){ return [p[0], p[1]]; }) }], km: tot, terra: sec };
  var min = Math.max(3, tot * .012), Z = []; T.forEach(function(x){ var u = Z[Z.length - 1], m = x.t && camiKm(x.lin) > min ? 'peu' : 'vaixell'; if (x.lin.length < 2 && u) return; if (u && u.m === m) u.lin = u.lin.concat(x.lin.slice(1)); else Z.push({ m: m, lin: x.lin }); });
  Z = Z.filter(function(x){ return x.lin.length > 1; }); if (!Z.some(function(x){ return x.m === 'vaixell'; })) Z.forEach(function(x){ x.m = 'vaixell'; }); return { P: Z, km: tot, terra: sec }; }

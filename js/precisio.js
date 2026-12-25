/* =================== PER ON PASSA, AMB PRECISIÓ ===================
   El primer camí d'un vaixell (i el d'un tren, si el servei de les vies no respon) surt de «geo/»: un mapa del món sencer que s'equivoca fins a un quilòmetre o dos.
   Aquí s'afina amb les peces del mapa que es veu a la pantalla (OpenFreeMap, amb dades d'OpenStreetMap): l'aigua, la línia de cada riu, les rutes de ferri i les vies de debò.
   Es fa en un fil a part (Worker), perquè el mapa no s'encalli mentrestant. Rep on se surt, on s'arriba i el camí aproximat, i torna el bo. */
'use strict';
var RAD = Math.PI / 180, PEN = null, GUARDADES = {};
/* de més fi a més gruixut: el zoom de les peces, quantes caselles d'ample té cadascuna i quantes peces es poden baixar */
var NIVELLS = [[11, 512, 8], [10, 512, 9], [10, 256, 24], [9, 256, 30], [8, 256, 34]];

if (typeof self !== 'undefined' && self.addEventListener) self.addEventListener('message', function(e){ var d = e.data;
  camiFi(d.mena, d.A, d.B, d.L, d.mg).then(function(r){ self.postMessage({ id: d.id, r: r }); }, function(x){ self.postMessage({ id: d.id, error: String(x && x.message || x), xarxa: !!(x && x.xarxa) }); }); });

/* ---- les peces del mapa ---- */
function baixa(u, ms){ var c = typeof AbortController !== 'undefined' ? new AbortController() : null, t = c && setTimeout(function(){ c.abort(); }, ms), net = function(){ clearTimeout(t); };
  return fetch(u, c ? { signal: c.signal } : {}).then(function(r){ if (r.status === 204 || r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(function(b){ net(); return b; }, function(e){ net(); e.xarxa = 1; throw e; }); }
function urlPeces(){ if (!PEN) { PEN = baixa('https://tiles.openfreemap.org/planet', 9000).then(function(b){ return JSON.parse(new TextDecoder().decode(b)).tiles[0]; }); PEN.catch(function(){ PEN = null; }); } return PEN; }
function peca(z, x, y, vol){ var M = Math.pow(2, z), k = z + '/' + ((x % M) + M) % M + '/' + y; if (!GUARDADES[k]) { GUARDADES[k] = urlPeces().then(function(u){ var p = k.split('/'); return baixa(u.replace('{z}', p[0]).replace('{x}', p[1]).replace('{y}', p[2]), 15000); }); GUARDADES[k].catch(function(){ delete GUARDADES[k]; }); }
  return GUARDADES[k].then(function(b){ return b && b.byteLength ? llegeix(b, vol) : {}; }); }
/* una peça és un arxiu MVT: capes amb elements, i cada element amb les seves dades i les seves línies. vol: de cada capa, quins elements interessen */
function llegeix(buf, vol){ var d = new DataView(buf), u = new Uint8Array(buf), R = {}, td = new TextDecoder();
  var n = function(p){ var r = 0, m = 1, b; do { b = u[p.i++]; r += (b & 127) * m; m *= 128; } while (b & 128); return r; };
  var camps = function(a, b, f){ var p = { i: a }; while (p.i < b) { var t = n(p), k = Math.floor(t / 8), w = t & 7, v; if (w === 2) { v = n(p); f(k, p.i, p.i + v); p.i += v; } else if (w === 0) f(k, n(p)); else if (w === 5) { f(k, d.getFloat32(p.i, true)); p.i += 4; } else if (w === 1) { f(k, d.getFloat64(p.i, true)); p.i += 8; } else throw new Error('peça'); } };
  camps(0, u.length, function(k, a, b){ if (k !== 3) return; var nom = '', F = [], K = [], V = [], ext = 4096;
    camps(a, b, function(k, a, b){ if (k === 1) nom = td.decode(u.subarray(a, b)); else if (k === 2) F.push([a, b]); else if (k === 3) K.push(td.decode(u.subarray(a, b))); else if (k === 4) { var v = null; camps(a, b, function(k, a, b){ v = k === 1 ? td.decode(u.subarray(a, b)) : a; }); V.push(v); } else if (k === 5) ext = a; });
    var si = vol[nom]; if (!si) return; R[nom] = [];
    F.forEach(function(r){ var t = 0, P = {}, ga = 0, gb = 0; camps(r[0], r[1], function(k, a, b){ if (k === 2) { var q = { i: a }; while (q.i < b) { var x = n(q), y = n(q); P[K[x]] = V[y]; } } else if (k === 3) t = a; else if (k === 4) { ga = a; gb = b; } });
      if (!gb || !si(P)) return; var G = [], c = null, x = 0, y = 0, q = { i: ga };
      while (q.i < gb) { var h = n(q), op = h & 7, m = h >> 3; if (op === 7) { if (c) c.push(c[0]); continue; } while (m--) { var dx = n(q), dy = n(q); x += (dx >> 1) ^ -(dx & 1); y += (dy >> 1) ^ -(dy & 1); if (op === 1) { c = [[x, y]]; G.push(c); } else c.push([x, y]); } }
      R[nom].push({ p: P, t: t, g: G, e: ext }); }); });
  return R; }
var VOL = { vaixell: { water: function(p){ return p['class'] !== 'swimming_pool' && p['class'] !== 'pond' && p.intermittent !== 1 && p.brunnel !== 'tunnel'; }, waterway: function(p){ return (p['class'] === 'river' || p['class'] === 'canal') && p.intermittent !== 1 && p.brunnel !== 'tunnel'; }, transportation: function(p){ return p['class'] === 'ferry'; } },
  tren: { transportation: function(p){ return p['class'] === 'rail'; } } };

/* ---- la geometria. Tot es fa amb coordenades de casella: el món sencer fa N caselles d'ample ---- */
function aXY(p, N){ var s = Math.sin(p[1] * RAD); return [(p[0] + 180) / 360 * N, (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N]; }
function aLL(x, y, N){ return [x / N * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / N))) / RAD]; }
function kmLL(a, b){ var s = Math.sin((b[1] - a[1]) * RAD / 2), t = Math.sin((b[0] - a[0]) * RAD / 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(s * s + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * t * t))); }
/* les peces de zoom z per on passa el camí, amb un marge de mg quilòmetres a banda i banda */
function pecesDe(L, z, mg){ var M = Math.pow(2, z), T = {}, R = [], posa = function(p){ var q = aXY(p, M), w = 40075 * Math.cos(p[1] * RAD) / M, d = mg / w; for (var x = Math.floor(q[0] - d); x <= Math.floor(q[0] + d); x++) for (var y = Math.max(0, Math.floor(q[1] - d)); y <= Math.min(M - 1, Math.floor(q[1] + d)); y++) if (!T[x + '_' + y]) { T[x + '_' + y] = 1; R.push([x, y]); } };
  L.forEach(function(b, i){ if (!i) { posa(b); return; } var a = L[i - 1], k = Math.max(1, Math.ceil(kmLL(a, b) / Math.min(10, 40075 / M * .25))); for (var j = 1; j <= k; j++) posa([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); });
  return R; }
/* a les distàncies curtes es mira tota la zona: el camí aproximat pot ser que ni tan sols hagi trobat el riu bo */
function pecesZona(A, B, z, ample){ var M = Math.pow(2, z), a = aXY(A, M), b = aXY(B, M), m = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) * ample + .05, R = []; for (var x = Math.floor(Math.min(a[0], b[0]) - m); x <= Math.floor(Math.max(a[0], b[0]) + m); x++) for (var y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - m)); y <= Math.min(M - 1, Math.floor(Math.max(a[1], b[1]) + m)); y++) R.push([x, y]); return R; }

/* ---- el terreny: què hi ha a cada casella ---- */
var AIGUA = 1, RIU = 2, FERRI = 4, VIA = 8, VIA2 = 16, PONT = 32;
function Terreny(z, n, T){ var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i; T.forEach(function(t){ x0 = Math.min(x0, t[0]); x1 = Math.max(x1, t[0]); y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1]); });
  this.z = z; this.n = n; this.T = T; this.N = Math.pow(2, z) * n; this.x0 = x0; this.y0 = y0; this.w = x1 - x0 + 1; this.h = y1 - y0 + 1; this.J = new Int16Array(this.w * this.h).fill(-1); for (i = 0; i < T.length; i++) this.J[(T[i][1] - y0) * this.w + T[i][0] - x0] = i;
  var q = this.q = T.length * n * n; this.V = new Uint8Array(q); this.ox = new Uint8Array(q); this.oy = new Uint8Array(q); }
Terreny.prototype = {
  /* de coordenades (del món) a casella, i al revés. -1: aquella peça no hi és */
  cel: function(X, Y){ var n = this.n, tx = Math.floor(X / n) - this.x0, ty = Math.floor(Y / n) - this.y0; if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return -1; var s = this.J[ty * this.w + tx]; return s < 0 ? -1 : s * n * n + (Math.floor(Y) - (ty + this.y0) * n) * n + Math.floor(X) - (tx + this.x0) * n; },
  X: function(c){ var n = this.n; return this.T[Math.floor(c / (n * n))][0] * n + c % n; }, Y: function(c){ var n = this.n; return this.T[Math.floor(c / (n * n))][1] * n + Math.floor(c % (n * n) / n); },
  /* on passa exactament la línia dins de la casella (o el mig, si no n'hi ha cap) */
  punt: function(c){ return this.V[c] & 30 ? [this.X(c) + this.ox[c] / 255, this.Y(c) + this.oy[c] / 255] : [this.X(c) + .5, this.Y(c) + .5]; },
  /* les vuit caselles del costat */
  veines: function(c, R){ var n = this.n, nn = n * n, r = c % nn, x = r % n, y = (r - x) / n, k = 0, i, j; if (x > 0 && y > 0 && x < n - 1 && y < n - 1) { R[0] = c + 1; R[1] = c - 1; R[2] = c + n; R[3] = c - n; R[4] = c + n + 1; R[5] = c - n + 1; R[6] = c + n - 1; R[7] = c - n - 1; return; }
    var X = this.X(c), Y = this.Y(c); for (k = 0; k < 8; k++) R[k] = this.cel(X + DX[k] + .5, Y + DY[k] + .5); },
  linies: function(s, g, e, v){ var n = this.n, k = n / e, b0 = s * n * n, V = this.V, ox = this.ox, oy = this.oy; g.forEach(function(L){ for (var i = 1; i < L.length; i++) { var ax = L[i - 1][0] * k, ay = L[i - 1][1] * k, dx = L[i][0] * k - ax, dy = L[i][1] * k - ay, m = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 3)); if ((ax < 0 && ax + dx < 0) || (ay < 0 && ay + dy < 0) || (ax > n && ax + dx > n) || (ay > n && ay + dy > n)) continue;
      for (var j = 0; j <= m; j++) { var x = ax + dx * j / m, y = ay + dy * j / m, cx = Math.floor(x), cy = Math.floor(y); if (cx < 0 || cy < 0 || cx >= n || cy >= n) continue; var c = b0 + cy * n + cx, fx = x - cx, fy = y - cy, a = V[c] & ~AIGUA;
          // si ja hi passava una altra línia, mana la de més valor; de la mateixa, el punt més proper al mig
          if (a > v) { V[c] |= v; continue; } if (a & v && (V[c] & ~AIGUA) < v * 2) { var ux = ox[c] / 255 - .5, uy = oy[c] / 255 - .5; if (ux * ux + uy * uy <= (fx - .5) * (fx - .5) + (fy - .5) * (fy - .5)) continue; } V[c] |= v; ox[c] = Math.round(fx * 255); oy[c] = Math.round(fy * 255); } } }); },
  /* omple un polígon (amb els seus forats), fila per fila. També hi compten les caselles que només toca de costat: un riu estret no es pot perdre */
  poligon: function(s, g, e){ var n = this.n, k = n / e, b0 = s * n * n, V = this.V, F = [], y; g.forEach(function(L){ for (var i = 1; i < L.length; i++) { var ax = L[i - 1][0] * k, ay = L[i - 1][1] * k, bx = L[i][0] * k, by = L[i][1] * k, t; if (ay === by) continue; if (ay > by) { t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; } for (var y = Math.max(0, Math.ceil(ay - .5)); y < n && y + .5 < by; y++) (F[y] = F[y] || []).push(ax + (bx - ax) * (y + .5 - ay) / (by - ay)); } });
    for (y = 0; y < n; y++) { var f = F[y]; if (!f) continue; f.sort(function(a, b){ return a - b; }); for (var i = 0; i + 1 < f.length; i += 2) { var x0 = Math.max(0, Math.floor(f[i] + .25)), x1 = Math.min(n - 1, Math.ceil(f[i + 1] - .25) - 1); if (f[i + 1] < 0 || f[i] > n) continue; if (x1 < x0) x1 = x0; for (var x = x0; x <= x1 && x < n; x++) V[b0 + y * n + x] |= AIGUA; } } }
};
/* al mapa, de vegades, una via o un riu queden tallats un trosset (una agulla, una resclosa). S'hi posa un pont de dues caselles, molt car: només s'hi passa si no hi ha res més */
Terreny.prototype.ponts = function(){ var V = this.V, F = [], R = [], i, j, k; for (i = 0; i < this.q; i++) if (V[i]) F.push(i); for (k = 0; k < 2; k++) { var G = []; for (i = 0; i < F.length; i++) { this.veines(F[i], R); for (j = 0; j < 8; j++) if (R[j] >= 0 && !V[R[j]]) { V[R[j]] = PONT; G.push(R[j]); } } F = G; } };
var DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], LG = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];

/* el preu de passar per cada casella (×40; 0 = no s'hi pot passar): pel mig del riu i per les rutes de ferri, barat; arran de costa, car.
   Un riu tan estret que al mapa només és una línia surt més car que anar-hi per terra: per allà no hi passa cap ferri */
function preus(t, mena, kmc){ var V = t.V, q = t.q, C = new Uint8Array(q), R = [], i, j, K = Math.max(5, Math.min(26, Math.round(.65 / kmc)));
  if (mena === 'tren') { for (i = 0; i < q; i++) if (V[i]) C[i] = V[i] & VIA ? 40 : V[i] & VIA2 ? 90 : 250; return { C: C, min: 1 }; }
  // la distància a la costa, fins a K caselles
  var D = new Uint8Array(q), F = [], G = [], k; for (i = 0; i < q; i++) if (V[i] & AIGUA) { t.veines(i, R); for (j = 0; j < 8; j++) if (R[j] >= 0 && !(V[R[j]] & AIGUA)) { D[i] = 1; F.push(i); break; } }
  for (k = 2; k <= K; k++) { G = []; for (i = 0; i < F.length; i++) { t.veines(F[i], R); for (j = 0; j < 8; j++) { var o = R[j]; if (o >= 0 && V[o] & AIGUA && !D[o]) { D[o] = k; G.push(o); } } } F = G; }
  for (i = 0; i < q; i++) { if (!V[i]) continue; if (V[i] & RIU && V[i] & AIGUA && !D[i]) V[i] &= ~RIU;   // enmig d'un llac o del mar, la línia que hi passa no vol dir res
    if (V[i] === PONT) C[i] = 250; else if (V[i] & FERRI) C[i] = 33; else if (V[i] & RIU) C[i] = V[i] & AIGUA ? 31 : 132; else { var u = D[i] ? 1 - (D[i] - 1) / K : 0; C[i] = Math.round(40 * (1 + 1.7 * u * u)); } }
  return { C: C, D: D, min: .77 }; }

/* ---- trobar-hi el camí ---- */
/* quina xarxa d'aigua (o de vies) és la bona: la que passa a prop dels dos extrems. Un estany al costat de l'hotel no ho és.
   I un vaixell no surt d'una riera: un riu que al mapa només és una ratlla compta com si fos «estret» caselles més lluny, i així es va a buscar el mar, un llac o un riu ample. Només si no n'hi ha cap a prop s'hi surt */
function xarxa(t, C, a, b, estret){ var q = t.q, V = t.V, X = new Int32Array(q), Q = new Int32Array(q), R = [], mil = null, id = 0, i, j, pa = 1e18, pb = 1e18; for (i = 0; i < q; i++) { if (!C[i] || X[i]) continue; id++; var p = 0, z = 0, da = 1e18, db = 1e18, ra = 1e18, rb = 1e18; Q[z++] = i; X[i] = id;
    while (p < z) { var c = Q[p++], x = t.X(c) + .5, y = t.Y(c) + .5, bo = V[c] & (AIGUA | FERRI), d = (x - a[0]) * (x - a[0]) + (y - a[1]) * (y - a[1]); if (d < ra) ra = d; if (bo && d < da) da = d; d = (x - b[0]) * (x - b[0]) + (y - b[1]) * (y - b[1]); if (d < rb) rb = d; if (bo && d < db) db = d; t.veines(c, R); for (j = 0; j < 8; j++) { var o = R[j]; if (o >= 0 && C[o] && !X[o]) { X[o] = id; Q[z++] = o; } } }
    if (z < 10) continue; da = Math.sqrt(da); db = Math.sqrt(db); ra = Math.sqrt(ra); rb = Math.sqrt(rb); var na = ra + estret[0] < da || !estret[0], nb = rb + estret[1] < db || !estret[1], ea = na ? ra + estret[0] : da, eb = nb ? rb + estret[1] : db;
    if (z > 60) { pa = Math.min(pa, ea); pb = Math.min(pb, eb); } if (!mil || ea + eb < mil.ea + mil.eb - .001 * Math.min(1, z / 1e4)) mil = { id: id, da: na ? ra : da, db: nb ? rb : db, ea: ea, eb: eb, na: na, nb: nb, n: z }; }
  return mil && { X: X, id: mil.id, da: mil.da, db: mil.db, na: mil.na, nb: mil.nb, ea: mil.ea, eb: mil.eb, sobra: mil.ea + mil.eb - pa - pb }; }   // sobra: quant més lluny queda que el tros d'aigua (o de via) més proper a cada extrem
/* camí mínim (A*) des de qualsevol punt d'embarcament raonable fins a qualsevol port raonable. Fins a l'aigua s'hi va per terra: compta, però no es dibuixa igual */
function busca(t, P, x, a, b, kmc, mena, lliure){ var C = P.C, q = t.q, W = mena === 'tren' ? 5 : 3, min = P.min, g = new Float32Array(q).fill(1e9), de = new Int8Array(q).fill(-1), fet = new Uint8Array(q), Q = [], p = 0, R = [], i, j, u = .5 / kmc;
  var dist = function(c, o){ return Math.hypot(t.X(c) + .5 - o[0], t.Y(c) + .5 - o[1]); }, h = function(c){ return dist(c, b) * min; }, posa = function(c, f){ var k = Math.max(p, Math.floor(f * 3)); (Q[k] || (Q[k] = [])).push(c); };
  // fins on es pot anar a buscar el port: una mica més lluny que l'aigua més propera, i bastant més si és d'on surt un ferri
  var r = function(d0, si){ return si ? [Math.max(d0 * 1.4, d0 + 1.2 / kmc), d0 * 2.2 + 5 / kmc] : [d0 + .8, 0]; }, ra = r(x.da, lliure[0]), rb = r(x.db, lliure[1]);
  var bo = function(c){ return t.V[c] & (AIGUA | FERRI); }; for (i = 0; i < q; i++) { if (x.X[i] !== x.id || !(x.na || bo(i))) continue; var d = dist(i, a); if (d <= ra[0] || (t.V[i] & FERRI && d <= ra[1])) { g[i] = d * W; posa(i, g[i] + h(i)); } }
  var mil = 1e18, fi = -1;
  for (;;) { while (p < Q.length && !(Q[p] && Q[p].length)) { Q[p] = null; p++; } if (p >= Q.length || p / 3 > mil) break; var c = Q[p].pop(); if (fet[c]) continue; fet[c] = 1;
    var db = dist(c, b); if ((x.nb || bo(c)) && (db <= rb[0] || (t.V[c] & FERRI && db <= rb[1]))) { var tot = g[c] + db * W; if (tot < mil) { mil = tot; fi = c; } }
    t.veines(c, R); for (j = 0; j < 8; j++) { var o = R[j]; if (o < 0 || !C[o] || fet[o]) continue; var ng = g[c] + LG[j] * (C[c] + C[o]) / 80; if (ng < g[o]) { g[o] = ng; de[o] = j; posa(o, ng + h(o)); } } }
  if (fi < 0) return null; var L = [], c2 = fi; while (de[c2] >= 0) { L.push(c2); c2 = t.cel(t.X(c2) - DX[de[c2]] + .5, t.Y(c2) - DY[de[c2]] + .5); } L.push(c2); L.reverse(); return L; }

/* ---- de la cadena de caselles a una línia neta ----
   Per una línia de debò (el mig d'un riu, una ruta de ferri, una via) se segueix exactament. Per l'aigua oberta, recte fins on es pot i arrodonint els girs */
function polit(t, P, L, mena, kmc){ var C = P.C, R = [], i = 0, n = L.length; if (mena === 'tren') return allisa(L.map(function(c){ return t.punt(c); }), 6);
  var recte = function(a, b, max){ var dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), s = 0; for (var k = 0; k <= u; k++) { var c = t.cel(a[0] + dx * k / u, a[1] + dy * k / u); if (c < 0 || !C[c]) return false; s += C[c]; } return s / (u + 1) / 40 * Math.hypot(dx, dy) <= max; };
  var ex = function(c){ return (t.V[c] & 30) > 0; }; while (i < n) { var lin = ex(L[i]), j = i; while (j + 1 < n && ex(L[j + 1]) === lin) j++;
    if (lin) { R = R.concat(allisa(L.slice(i, j + 1).map(function(c){ return t.punt(c); }), 3)); i = j + 1; continue; }
    // un tros d'aigua oberta (amb el punt d'abans i el de després, si n'hi ha, perquè hi enllaci)
    var a0 = i ? i - 1 : i, b0 = j + 1 < n ? j + 1 : j, S = [0], Q = []; for (var k = a0; k <= b0; k++) { Q.push(t.punt(L[k])); if (k > a0) S.push(S[k - a0 - 1] + Math.hypot(Q[k - a0][0] - Q[k - a0 - 1][0], Q[k - a0][1] - Q[k - a0 - 1][1]) * (C[L[k]] + C[L[k - 1]]) / 80); }
    var m = Q.length, viu = new Uint8Array(m), pila = [[0, m - 1]]; viu[0] = viu[m - 1] = 1;
    while (pila.length) { var s = pila.pop(), a = s[0], b = s[1]; if (b - a < 2 || recte(Q[a], Q[b], (S[b] - S[a]) * 1.015 + .5)) continue; var dx = Q[b][0] - Q[a][0], dy = Q[b][1] - Q[a][1], mil = -1, mg = (a + b) >> 1; for (k = a + 1; k < b; k++) { var d = Math.abs((Q[k][0] - Q[a][0]) * dy - (Q[k][1] - Q[a][1]) * dx); if (d > mil) { mil = d; mg = k; } } viu[mg] = 1; pila.push([a, mg], [mg, b]); }
    var O = Q.filter(function(x, i){ return viu[i]; }); if (i) O.shift(); if (j + 1 < n) O.pop(); R = R.concat(O); i = j + 1; }
  return arrodoneix(t, C, aprima(sensDents(t, R, 3 / kmc), .3)); }
/* una dent: girar cap a un costat i tornar-ne quan es podia seguir recte per l'aigua (passa en canviar d'una línia de ferri a una altra). mx: fins a quina llargada es mira, en caselles */
function sensDents(t, L, mx){ L = L.slice(); var aigua = function(a, b){ var dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))); for (var k = 0; k <= u; k++) { var c = t.cel(a[0] + dx * k / u, a[1] + dy * k / u); if (c < 0 || !(t.V[c] & AIGUA)) return false; } return true; };
  for (var i = 0; i < L.length - 2; i++) { var s = 0, mil = 0; for (var j = i + 1; j < L.length; j++) { s += Math.hypot(L[j][0] - L[j - 1][0], L[j][1] - L[j - 1][1]); if (s > mx) break; if (j > i + 1 && s > Math.hypot(L[j][0] - L[i][0], L[j][1] - L[i][1]) * 1.07 + .6 && aigua(L[i], L[j])) mil = j; } if (mil) L.splice(i + 1, mil - i - 1); }
  return L; }
/* treu els punts que s'aparten menys de tol caselles de la línia */
function aprima(L, tol){ var viu = new Uint8Array(L.length), P = [[0, L.length - 1]]; viu[0] = viu[L.length - 1] = 1; while (P.length) { var s = P.pop(), a = L[s[0]], b = L[s[1]], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, mil = 0, m = 0; for (var i = s[0] + 1; i < s[1]; i++) { var u = q ? Math.max(0, Math.min(1, ((L[i][0] - a[0]) * dx + (L[i][1] - a[1]) * dy) / q)) : 0, d = Math.hypot(L[i][0] - a[0] - u * dx, L[i][1] - a[1] - u * dy); if (d > mil) { mil = d; m = i; } } if (mil > tol) { viu[m] = 1; P.push([s[0], m], [m, s[1]]); } } return L.filter(function(p, i){ return viu[i]; }); }
/* treu el tremolor de canviar de via (o de casella) sense moure la línia de lloc: uns quants metres com a molt */
function allisa(Q, cops){ while (cops--) { var a = Q[0]; Q = Q.map(function(p, i){ if (!i || i === Q.length - 1) return p; var r = [(a[0] + 2 * p[0] + Q[i + 1][0]) / 4, (a[1] + 2 * p[1] + Q[i + 1][1]) / 4]; a = p; return r; }); } return Q; }
/* cada gir, una corba tan ampla com hi càpiga sense tocar terra */
function arrodoneix(t, C, V){ var L = [V[0]], bo = function(p){ var c = t.cel(p[0], p[1]); return c >= 0 && C[c] > 0; };
  for (var i = 1; i < V.length - 1; i++) { var u = V[i - 1], q = V[i], v = V[i + 1], l1 = Math.hypot(q[0] - u[0], q[1] - u[1]), l2 = Math.hypot(v[0] - q[0], v[1] - q[1]), r = Math.min(l1 / 2, l2 / 2, 40), K = null;
    for (var cop = 0; cop < 5 && r > .7; cop++, r /= 2) { var a = [q[0] + (u[0] - q[0]) * r / l1, q[1] + (u[1] - q[1]) * r / l1], b = [q[0] + (v[0] - q[0]) * r / l2, q[1] + (v[1] - q[1]) * r / l2], m = Math.max(4, Math.min(12, Math.round(r / 1.5))); K = []; for (var k = 0; k <= m; k++) { var s = k / m, w = 1 - s; K.push([w * w * a[0] + 2 * w * s * q[0] + s * s * b[0], w * w * a[1] + 2 * w * s * q[1] + s * s * b[1]]); } if (K.every(bo)) break; K = null; }
    if (K) L = L.concat(K); else L.push(q); }
  if (V.length > 1) L.push(V[V.length - 1]); return L; }

/* ---- tot junt ----
   mena: 'vaixell' o 'tren' · A i B: els extrems · L: el camí aproximat · mg: [es pot buscar port al principi, i al final]
   Torna { lin, a, b }: el camí i a quina distància (en km) queda de cada extrem. null si no n'hi ha cap */
function camiFi(mena, A, B, L, mg){ var curt = kmLL(A, B) < 110; return intent(mena, A, B, L, mg, curt ? .16 : 0).then(function(r){
    // si la via bona fa una volta més gran que la zona que s'ha mirat, es torna a provar amb una de més ampla
    if (!curt || (r && r.sobra < 1.2)) return r; return intent(mena, A, B, L, mg, .8).then(function(s){ return s && (!r || s.a + s.b < r.a + r.b - 1) ? s : r; }, function(e){ if (r) return r; throw e; }); }); }
function intent(mena, A, B, L, mg, ample){ var niv = null, T = null, i, lliure = mg || [1, 1];
  for (i = 0; i < NIVELLS.length && !niv; i++) { var N = NIVELLS[i], Q = pecesDe(L, N[0], N[0] > 9 ? 3 : 6), S = {}; if (Q.length > N[2]) continue; if (ample) { Q.forEach(function(t){ S[t.join('_')] = 1; }); Q = Q.concat(pecesZona(A, B, N[0], ample).filter(function(t){ return !S[t.join('_')]; })); if (Q.length > N[2] * 1.35) continue; } niv = N; T = Q; }
  if (!niv) return Promise.resolve(null);
  var falla = 0; return Promise.all(T.map(function(p){ return peca(niv[0], p[0], p[1], VOL[mena]).catch(function(e){ falla++; return {}; }); })).then(function(D){ if (falla > T.length * .2) { var er = new Error('Falten peces'); er.xarxa = 1; throw er; }
    var t = new Terreny(niv[0], niv[1], T), kmc = 40075 * Math.cos((A[1] + B[1]) / 2 * RAD) / t.N;
    D.forEach(function(d, s){ (d.water || []).forEach(function(f){ if (f.t === 3) t.poligon(s, f.g, f.e); }); (d.waterway || []).forEach(function(f){ if (f.t === 2) t.linies(s, f.g, f.e, RIU); }); (d.transportation || []).forEach(function(f){ if (f.t === 2) t.linies(s, f.g, f.e, mena === 'tren' ? (f.p.service ? VIA2 : VIA) : FERRI); }); });
    GUARDADES = {}; var a = aXY(A, t.N), b = aXY(B, t.N), P = preus(t, mena, kmc), E = [0, 1].map(function(k){ return mena === 'tren' || !lliure[k] ? 0 : 25 / kmc; }), x = xarxa(t, P.C, a, b, E); if (!x || x.sobra * kmc > 1.2) { t.ponts(); var P2 = preus(t, mena, kmc), x2 = xarxa(t, P2.C, a, b, E); if (x2 && (!x || x2.ea + x2.eb < x.ea + x.eb - 1 / kmc)) { P = P2; x = x2; } } if (!x || (x.da + x.db) * kmc > Math.max(6, .7 * kmLL(A, B))) return null;
    var c = busca(t, P, x, a, b, kmc, mena, lliure); if (!c || c.length < 3) return null;
    var lin = polit(t, P, c, mena, kmc).map(function(p){ return aLL(p[0], p[1], t.N); }); return { lin: lin, sobra: x.sobra * kmc, a: kmLL(A, lin[0]), b: kmLL(lin[lin.length - 1], B), z: niv[0], n: niv[1], peces: T.length, kmc: kmc }; }); }
if (typeof module !== 'undefined') module.exports = { camiFi: camiFi, llegeix: llegeix, NIVELLS: NIVELLS };

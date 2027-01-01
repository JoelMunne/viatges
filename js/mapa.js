/* =================== MAPA DE LA RUTA (pestanya pròpia) ===================
   Un globus (MapLibre + OpenFreeMap: gratuït, sense clau ni compte) amb la foto i el número de cada parada, i les línies dels trajectes que ja hi ha apuntats.
   De primeres només es veuen els punts; la informació surt en una fitxa en tocar-los.
   «Veure la ruta» fa el viatge sencer: l'avió (o el tren, el bus, el vaixell…) va d'una parada a l'altra i a cada lloc surt la seva foto amb els dies que hi sou. */
var ML_CDN = ['https://unpkg.com/maplibre-gl@5.24.2/dist/', 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/'];   // si el primer no respon, el segon. Si l'arxiu no és exactament aquest, el navegador no el fa servir (integrity)
var ML_SRI = { js: 'sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF', css: 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK' };
var ML_P = null;
function carregarMapLibre(){ if (window.maplibregl) return Promise.resolve(window.maplibregl); if (!ML_P) { ML_P = baixaMapLibre(0); ML_P.catch(function(){ ML_P = null; }); } return ML_P; }
function baixaMapLibre(i){ return new Promise(function(ok, ko){ var l = document.createElement('link'), s = document.createElement('script'), b = ML_CDN[i];
    l.rel = 'stylesheet'; l.crossOrigin = s.crossOrigin = 'anonymous'; l.integrity = ML_SRI.css; s.integrity = ML_SRI.js; l.href = b + 'maplibre-gl.css'; s.src = b + 'maplibre-gl.js';
    s.onload = function(){ ok(window.maplibregl); }; s.onerror = function(){ l.remove(); s.remove(); if (ML_CDN[i + 1]) baixaMapLibre(i + 1).then(ok, ko); else ko(new Error('No s’ha pogut carregar el mapa.')); };
    document.head.appendChild(l); document.head.appendChild(s); }); }

/* els colors del mapa de fons: mar i terra suaus, perquè destaquin les fotos i la ruta */
var MAPA_TONS = { background: { 'background-color': '#F8F5EC' }, natural_earth: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 0, .6, 6, .14], 'raster-saturation': -.2 }, water: { 'fill-color': '#B5D8E4' }, waterway_river: { 'line-color': '#B5D8E4' }, waterway_other: { 'line-color': '#B5D8E4' }, waterway_tunnel: { 'line-color': '#B5D8E4' },
  park: { 'fill-color': '#CFE4C4', 'fill-opacity': .5 }, park_outline: { 'line-opacity': 0 }, landcover_wood: { 'fill-color': '#B9D5A9', 'fill-opacity': .38 }, landcover_grass: { 'fill-color': '#CFE1BE', 'fill-opacity': .38 }, landcover_sand: { 'fill-color': '#F4EBCB' }, boundary_2: { 'line-color': '#98A3A9', 'line-opacity': .75 }, boundary_3: { 'line-color': '#C3CACB' }, boundary_disputed: { 'line-color': '#98A3A9' } };
var MAPA_ESTIL = null;
function estilMapa(){
  if (!MAPA_ESTIL) MAPA_ESTIL = fetch('https://tiles.openfreemap.org/styles/liberty').then(function(r){ if (!r.ok) throw new Error(); return r.json(); }).then(function(e){
    (e.layers || []).forEach(function(l){ l.paint = Object.assign({}, l.paint, MAPA_TONS[l.id]); if (l.type !== 'symbol') return;
      // noms en català o en anglès (no en l'alfabet de cada país). De lluny, només països i capitals; ciutats, regions i mars, quan t'hi acostes
      if (l.layout && /name/.test(JSON.stringify(l.layout['text-field'] || ''))) l.layout['text-field'] = ['coalesce', ['get', 'name:ca'], ['get', 'name_en'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
      if (/^(label_city|label_state|water_name_(point|line)_label)$/.test(l.id)) l.minzoom = 6;
      if (/^(label_|water_name)/.test(l.id)) l.paint['text-opacity'] = ['interpolate', ['linear'], ['zoom'], 1.7, 0, 2.7, .62, 5, .62, 9, .9]; });
    e.projection = { type: 'globe' }; return e; }).catch(function(){ MAPA_ESTIL = null; throw new Error('No s’ha pogut carregar el mapa. Comprova la connexió.'); });
  return MAPA_ESTIL.then(function(e){ return JSON.parse(JSON.stringify(e)); }); }

/* el relleu: les muntanyes, els volcans i el fons del mar, amb ombres. Surt quan el mapa ja s'ha dibuixat, perquè no el faci esperar, i de prop, als carrers, desapareix. Amb l'estalvi de dades, no es baixa */
function posaRelleu(m){ if (m !== MAPA || navigator.connection && navigator.connection.saveData) return; try { if (m.getSource('relleu') || !m.getLayer('water')) return; var L = m.getStyle().layers, i = L.map(function(l){ return l.id; }).indexOf('water');
    m.addSource('relleu', { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 10 });
    m.addLayer({ id: 'relleu', type: 'hillshade', source: 'relleu', maxzoom: 13, paint: { 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 1, .3, 3, .6, 8, .5, 13, 0], 'hillshade-shadow-color': '#3E5C5A', 'hillshade-highlight-color': '#FFFFFF', 'hillshade-accent-color': '#7A9A8C' } }, (L[i + 1] || {}).id); } catch (e) { } }

var MAPA = null, TINTA = '#1B2640', TERRA = '#3A4866', MAR = '#17679C', COL_MODE = { carretera: TERRA, tren: TERRA, vaixell: MAR };
/* el transport d'un trajecte per terra o per mar: una rodona blanca damunt de la línia, amb el dibuix i la vora del mateix color */
function vehMapa(tipus){ return '<span class="vh">' + icTrans(tipus) + '</span>'; }
/* Els vols, tots del mateix blau marí, i el de tornada, verd: així no es confon amb el d'anada, que passa pels mateixos llocs. El que els distingeix és l'avió, pintat amb els colors de la seva companyia, i el dia que porta al costat */
var VOL = '#27457F', VOL_TORNADA = '#0E8C7A';
function aclarit(c, t){ return '#' + [1, 3, 5].map(function(i){ var x = parseInt(c.substr(i, 2), 16); return ('0' + Math.round(x + (255 - x) * t).toString(16)).slice(-2); }).join(''); }
var ICO_PLAY = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M8 5.300v13.400c0 .9 1 1.400 1.700.9l9.800-6.700a1.100 1.100 0 0 0 0-1.800L9.700 4.400C9 3.900 8 4.400 8 5.300z"/></svg>', ICO_PAUSA = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.200" height="14" rx="1.300"/><rect x="13.800" y="5" width="4.200" height="14" rx="1.300"/></svg>';
var ICO_TOT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15"/></svg>';
var ICO_CASA = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M11 3.400a1.600 1.600 0 0 1 2 0l7.400 6.100c.6.500.3 1.500-.5 1.500H18.500v7.500a1.500 1.500 0 0 1-1.500 1.500h-3v-5.500h-4V20H7a1.500 1.500 0 0 1-1.500-1.500V11H4.100c-.8 0-1.100-1-.5-1.500z"/></svg>';
/* L'avió del mapa: un de línia, vist de dalt, amb les proporcions d'un de debò. Blanc, i amb la cua, les puntes de les ales i la deriva dels colors de la companyia (llibrea, d'aerolinies.js); si no se sap quina és, del color de la línia */
var AVIO = { cos: 'M50 2C46.900 2 45.300 6.600 45.100 13L45 71C45.100 79 46.900 88 48.700 95.500 49.100 97.500 50.900 97.500 51.300 95.500 53.100 88 54.900 79 55 71L54.900 13C54.700 6.600 53.100 2 50 2z', ala: 'M46 32.500C43.800 37 40 41 35.800 43.900L11 61C7.200 63.700 4.400 66.300 3 69.400 2.600 70.400 3.300 70.900 4.200 70.400 6.500 69 9 67.900 11.600 66.900L31.500 59.300C36 57.700 41 57.200 46 57.400z',
  punta: 'M11 61C7.200 63.700 4.400 66.300 3 69.400 2.600 70.400 3.300 70.900 4.200 70.400 6.500 69 9 67.900 11.600 66.900L16.600 65 18.800 55.650z', cua: 'M47.300 81C45.500 83.800 42.600 86 39.700 87.900L36.200 90.300C35 91.200 34.300 92.300 34.100 93.600 34 94.400 34.500 94.700 35.300 94.500L48.600 91z', motor: 'M32.100 40.500C32.100 38 33 36.700 34.800 36.700S37.500 38 37.500 40.500V48H32.100z' }, avioN = 0;
function icoAvio(col, mida, c){ var L = llibrea(c, function(){ $$('[data-avio="' + c + '"]').forEach(function(x){ var s = x.querySelector('svg'), t = s && s.style.transform, n = document.createElement('span'); if (!s) return; n.innerHTML = icoAvio(col, +s.getAttribute('width'), c); n = n.firstChild; n.style.transform = t; s.replaceWith(n); }); }) || { cua: col, punta: col, cos: '#ffffff' };
  var id = 'av' + (++avioN), u = 'url(#' + id, w = function(d, x){ return '<path d="' + d + '"' + (x || '') + '/>'; }, p = function(f, d, x){ return '<path fill="' + f + '" d="' + d + '"' + (x || '') + '/>'; }, M = ' transform="matrix(-1 0 0 1 100 0)"', dos = function(f, d){ return p(f, d) + p(f, d, M); }, blanc = clarT(L.cos) > .8;
  return '<svg viewBox="0 0 100 100" width="' + mida + '" height="' + mida + '" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="45" x2="55" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#0B1838" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity=".55"/><stop offset=".56" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0B1838" stop-opacity=".34"/></linearGradient>' +
    '<linearGradient id="' + id + 'a" x1="46" x2="5" y1="44" y2="67" gradientUnits="userSpaceOnUse"><stop stop-color="#0B1838" stop-opacity=".2"/><stop offset=".3" stop-color="#0B1838" stop-opacity=".02"/><stop offset="1" stop-color="#0B1838" stop-opacity=".1"/></linearGradient><clipPath id="' + id + 'c">' + w(AVIO.cos) + '</clipPath></defs>' +
    '<g fill="none" stroke="#1C2845" stroke-opacity=".84" stroke-width="4.400" stroke-linejoin="round">' + ['ala', 'cua', 'motor'].map(function(k){ return w(AVIO[k]) + w(AVIO[k], M); }).join('') + w(AVIO.cos) + '</g>' +
    dos('#D7DDE6', AVIO.motor) + dos('#33405C', 'M32.700 39.200C33 37.600 33.700 36.700 34.800 36.700S36.600 37.600 36.900 39.200z') + dos(L.ala || (blanc ? '#EEF1F6' : L.cos), AVIO.ala) + dos(u + 'a)', AVIO.ala) + dos(L.punta, AVIO.punta) + dos(L.cua, AVIO.cua) + p('#0B1838', AVIO.ala, ' opacity=".1"' + M) + p('#0B1838', AVIO.cua, ' opacity=".16"' + M) +
    p(L.cos, AVIO.cos) + '<g clip-path="' + u + 'c)">' + (L.morro ? '<rect x="40" width="20" height="15" fill="' + L.morro + '"/>' : '') + p(L.cua, 'M44 79C46 74 48 70.500 50 68.500 52 70.500 54 74 56 79V99H44z') + '</g>' + p(u + ')', AVIO.cos) + p('#1C2946', 'M46.900 9.600C48.700 8.100 51.300 8.100 53.100 9.600L53.300 11.900C51.300 10.600 48.700 10.600 46.700 11.900z') +
    p(L.punta === L.cua ? '#fff' : L.punta, 'M50 74.500C50.900 74.500 51.200 76 51.200 78V91.500C51.200 93 50.700 94 50 94S48.800 93 48.800 91.500V78C48.800 76 49.100 74.500 50 74.500z') + '</svg>'; }
/* com n'és de clar un color, de 0 a 1 */
function clarT(c){ return (parseInt(c.substr(1, 2), 16) * .299 + parseInt(c.substr(3, 2), 16) * .587 + parseInt(c.substr(5, 2), 16) * .114) / 255; }
/* el mateix avió, d'un sol color, per a les fitxes */
var ICO_VOL = '<svg viewBox="0 0 100 100" width="1.2em" height="1.2em" fill="currentColor" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round" style="transform:rotate(45deg)" aria-hidden="true">' + ['ala', 'cua', 'motor'].map(function(k){ return '<path d="' + AVIO[k] + '"/><path d="' + AVIO[k] + '" transform="matrix(-1 0 0 1 100 0)"/>'; }).join('') + '<path d="' + AVIO.cos + '"/></svg>';
function pintarMapa(){
  var P = paradesRuta();
  if (!P.length) return '<h2 class="sr">Mapa de la ruta</h2><div class="mapa-gran viatjant" id="mapa" data-buit="1"><div class="mg-m"></div><div class="mfit viu mg-b"><b>Aquí hi veureu la ruta</b><p>' + (potEditar() ? 'Afegiu-hi el primer vol o on dormireu, i el viatge es començarà a dibuixar.' : 'Quan hi hagi el primer vol o allotjament, el viatge es començarà a dibuixar.') + '</p>' + (potEditar() ? '<div class="mf-peu"><button class="btn pri" data-new="transports">Un vol o trajecte</button><button class="btn sec" data-new="allotjaments">On dormir</button></div>' : '') + '</div></div>';
  return '<h2 class="sr">Mapa de la ruta</h2><div class="mapa-gran" id="mapa"><div class="mg-m" role="region" aria-label="Mapa de la ruta"><p class="hint">Carregant el mapa…</p></div>' +
    '<div class="mg-cap"><span id="mg_st">' + plural(P.length, 'parada', 'parades') + '</span>' + infoBtn('Els números diuen l’ordre: cada parada té el seu. A cada trajecte hi surt el dia que es fa. Les parades surten amb foto quan ja hi ha alguna nit reservada; si només hi passeu, el número és a l’aeroport, l’estació o el port.<br><br><b>Toca una parada</b> per veure’n les fotos i l’itinerari: com hi arribeu, on dormiu, què hi feu i com en sortiu. <b>Toca un avió, un tren, un bus o un vaixell</b> per veure’n les hores i el que teniu on us porta. Amb les fletxes es passa al d’abans o al següent. Amb <b>Veure la ruta</b> es fa el viatge sencer.<br><br>Els vols són blaus, i el de tornada, verd. L’avió porta els colors de la companyia. Els punts petits són escales. Més fluix, el que encara és per reservar.<br><br>Cada trajecte surt de l’aeroport, l’estació o el port exactes, si se saben pel número de vol, pel bitllet o pel que hi heu posat. <b>Acosteu-vos-hi</b> per veure’ls. Si no se sap, surt de l’allotjament o de la ciutat.<br><br><small>Mapa: <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · © <a href="https://openmaptiles.org" target="_blank" rel="noopener">OpenMapTiles</a> · dades d’<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a><br>Relleu: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>, de Mapzen<br>Fotos: <a href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a>, cadascuna amb el seu autor (©)<br>Camins: <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">OSRM</a>, <a href="https://brouter.de" target="_blank" rel="noopener">BRouter</a> i Natural Earth<br>Aeroports: <a href="https://ourairports.com" target="_blank" rel="noopener">OurAirports</a> i, pel número de vol, <a href="https://www.adsbdb.com" target="_blank" rel="noopener">adsbdb</a></small>') + '</div>' +
    '<button type="button" class="mg-tot" hidden title="Veure tota la ruta" aria-label="Veure tota la ruta">' + ICO_TOT + '</button><button type="button" class="mg-play" hidden>' + ICO_PLAY + 'Veure la ruta</button></div>'; }
/* el mapa omple el que queda de pantalla: fins a la barra de baix al mòbil, i amb un marge a l'ordinador */
function midaMapa(){ var e = $('#mapa'); if (!e) return; e.style.setProperty('--mt', Math.round(e.getBoundingClientRect().top + window.scrollY) + 'px'); e.style.setProperty('--mb', (petita() ? 0 : 24) + 'px'); e.style.setProperty('--peu', peuBarra() + 'px'); }   // la barra del mòbil flota a sobre: el mapa hi passa per sota (peuBarra, a pell.js)
window.addEventListener('resize', midaMapa);

/* el trajecte que porta de cada parada a la següent. Primer, el que va d'un lloc a l'altre aquells dies; si no, qualsevol que hi vagi i, si no, el que arriba allà mentre s'hi és (surt d'un aeroport amb un altre nom).
   Un mateix transport només fa un trajecte: si entre dues parades no n'hi ha cap d'apuntat, no s'hi posa el d'un altre tros */
function tramsEntre(Q){ var T = trams(), net = function(s){ return String(s || '').trim().toLowerCase(); }, R = Q.slice(1).map(function(){ return null; }), ja = [];
  [function(x, a, b){ return net(x.o) === net(a.c) && net(x.de) === net(b.c) && (b.e == null || x.d1 <= b.e) && (a.e == null || x.d0 >= a.e); },
   function(x, a, b){ return net(x.o) === net(a.c) && net(x.de) === net(b.c); },
   function(x, a, b){ return net(x.de) === net(b.c) && x.d1 >= (a.e == null ? -1e9 : a.e) && x.d1 <= (b.s == null ? 1e9 : b.s); }].forEach(function(f){ R.forEach(function(l, i){ if (l) return; var x = T.filter(function(x){ return ja.indexOf(x) < 0 && f(x, Q[i], Q[i + 1]); })[0]; if (x) { R[i] = x; ja.push(x); } }); });
  return R; }
function idParada(p){ return 'p-' + p.i; }   // la mateixa parada, a l'itinerari
/* els números d'un punt: «3», «1 · 10» o, si van seguits, «2 – 5» */
function numsParada(S){ var N = S.map(function(p){ return p.i + 1; }), n = N.length;
  return n > 2 && N[n - 1] - N[0] === n - 1 ? N[0] + '–' + N[n - 1] : n > 3 ? N.slice(0, 2).join(' · ') + ' +' + (n - 2) : N.join(' · '); }
/* el camí d'un vol damunt del globus: el més curt, una mica corbat perquè l'anada i la tornada no se solapin.
   evita: les altres parades del viatge. Si passés per sobre d'una (i semblaria que hi acaba), entra o surt una mica més de costat, el mínim que cal */
function arcVol(a, b, np, evita){ np = np || 64; var r = Math.PI / 180, v = function(p){ var y = p[1] * r, x = p[0] * r; return [Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)]; }, A = v(a), B = v(b), ang = function(p, q){ return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))); };
  var w = ang(A, B), n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], q = Math.hypot(n[0], n[1], n[2]); if (w < 1e-4 || q < 1e-9) return [a, b];
  var d = w * 6371, h0 = w * (.17 - .1 * Math.max(0, Math.min(1, (d - 2500) / 6500))), M = d > 2500 ? 4 : 3, sw = Math.sin(w), t2 = function(i, m){ return (1 - Math.cos(Math.PI * i / m)) / 2; };   // més punts a prop dels extrems, que és on gira
  var a3 = function(t, oa, ob){ var o = h0 * Math.sin(Math.PI * t) + ob * Math.sin(Math.PI * Math.pow(t, M)) + oa * Math.sin(Math.PI * Math.pow(1 - t, M)), s0 = Math.sin((1 - t) * w) / sw, s1 = Math.sin(t * w) / sw, k = Math.tan(o) / q, P = [s0 * A[0] + s1 * B[0] + k * n[0], s0 * A[1] + s1 * B[1] + k * n[1], s0 * A[2] + s1 * B[2] + k * n[2]], l = Math.hypot(P[0], P[1], P[2]); return [P[0] / l, P[1] / l, P[2] / l]; };
  var E = (evita || []).map(function(p){ var x = v(p), m = Math.min(ang(x, A), ang(x, B)); return { x: x, m: m, c: Math.min(.55 * m, .07 * w, .1) }; }).filter(function(e){ return e.m * 6371 > 60; }), fa = 0, fb = 0;   // c: a quina distància ha de quedar, com a poc
  if (E.length) { var G = [0, 12, -12, 20, -20, 28, -28, 36, -36, 44, -44], mil = Infinity, cost = function(oa, ob){ var D = E.map(function(){ return 9; }), i, x; for (i = 1; i < 48; i++) { x = a3(t2(i, 48), oa, ob); E.forEach(function(e, j){ D[j] = Math.min(D[j], ang(x, e.x)); }); } return E.reduce(function(s, e, j){ var y = Math.max(0, 1 - D[j] / e.c); return s + y * y; }, 0); };
    if (cost(0, 0) > .02) G.forEach(function(ga){ G.forEach(function(gb){ var oa = w * Math.tan(ga * r) / (Math.PI * M), ob = w * Math.tan(gb * r) / (Math.PI * M), c = cost(oa, ob) + (Math.abs(ga) + Math.abs(gb)) * .003 + (ga < 0 ? .03 : 0) + (gb < 0 ? .03 : 0); if (c < mil - 1e-9) { mil = c; fa = oa; fb = ob; } }); }); }
  var out = [], ant = a[0]; for (var i = 0; i <= np; i++) { var P = a3(t2(i, np), fa, fb), lo = Math.atan2(P[1], P[0]) / r, la = Math.asin(Math.max(-1, Math.min(1, P[2]))) / r; while (lo - ant > 180) lo -= 360; while (ant - lo > 180) lo += 360; ant = lo; out.push([lo, la]); }
  return out; }
function llargs(L){ if (L.S) return L.S; var S = [0], i; for (i = 1; i < L.length; i++) S.push(S[i - 1] + km([L[i - 1][1], L[i - 1][0]], [L[i][1], L[i][0]])); var t = S[S.length - 1] || 1; return L.S = S.map(function(x){ return x / t; }); }   // quin tros del camí s'ha fet a cada punt
function enCami(L, s){ var S = llargs(L), a = 0, b = L.length - 1; s = Math.max(0, Math.min(1, s)); while (b - a > 1) { var c = (a + b) >> 1; if (S[c] <= s) a = c; else b = c; } var f = S[b] > S[a] ? (s - S[a]) / (S[b] - S[a]) : 0; return [L[a][0] + (L[b][0] - L[a][0]) * f, L[a][1] + (L[b][1] - L[a][1]) * f]; }

/* el que fa canviar el mapa: els trajectes, els allotjaments, on és cada lloc, els colors i les dates. Els pagaments, els documents i les notes, no */
var MAPA_CLAU = '', NO_MAPA = { reserves: 1, arxius: 1, mes: 1, logo: 1, portada: 1, notes: 1, nota: 1, pagament: 1, telefon: 1, equipatge: 1, preu: 1, url: 1, est: 1, hab: 1, habitacions: 1 };
function clauMapa(){ var c = D.config || {}; return JSON.stringify([D.transports || [], D.allotjaments || [], D.llocs, c.colors, c.inici, c.final, c.nom, (llista('activitats')).map(function(x){ return [x.ciutat, x.data, x.nom, x.lat]; }), llista('transports').map(function(o){ var M = o.mes || {}; return [M.sortida, M.arribada, M.recull]; }), potEditar()], function(k, v){ return NO_MAPA[k] ? undefined : v; }); }
/* El mapa es fa un sol cop i es guarda (MON): si canvia alguna cosa només s'hi tornen a posar els punts.
   Cada cop que s'hi entra (en obrir la web o des d'una altra pestanya) es torna a fer l'entrada: del món a la ruta (MAPA_ENTRA) */
var MON = null, MAPA_ENTRA = true;
function mapaIgual(){ if (MON && MON.m && mapaPerdut(MON.m)) oblidaMapa();
  if (!MON || !MON.llest || MAPA_CLAU !== clauMapa()) return false;
  var i = MAPA_OBRE; MAPA_OBRE = null;
  if ($('#mapa') !== MON.el) { var q = $('#main'); q.innerHTML = '<h2 class="sr">Mapa de la ruta</h2>'; q.appendChild(MON.el); MAPA_ENTRA = false; MON.torna(i); }
  else if (i != null) MON.obre(i);
  return true; }
/* si es torna a la web després d'una estona (al mòbil no es torna a carregar), també */
(function(){ var fora = 0; document.addEventListener('visibilitychange', function(){ if (document.hidden) { fora = Date.now(); return; }
  if (fora && Date.now() - fora > 12e4 && MON && MON.llest && TAB === 'mapa' && !OBERT && $('#mapa') === MON.el && !MON.el.classList.contains('amb-fitxa')) MON.torna(null); }); })();
function mapaPerdut(m){ try { return m.painter.context.gl.isContextLost(); } catch (e) { return false; } }   // un mòbil amb poca memòria pot buidar el dibuix quan no es veu
function oblidaMapa(){ if (MON && MON.neteja) MON.neteja(); MON = null; if (MAPA) { try { MAPA.remove(); } catch (e) { } } MAPA = null; }
/* un viatge que encara no té res: el món, donant voltes a poc a poc */
function globusBuit(el, quiet){ document.body.classList.add('mg-ob'); Promise.all([carregarMapLibre(), estilMapa()]).then(function(R){ if ($('#mapa') !== el) return; oblidaMapa();
    var m = MAPA = new R[0].Map({ container: el.querySelector('.mg-m'), style: R[1], center: [20, 22], zoom: petita() ? 1.1 : 1.8, interactive: false, attributionControl: false }), t0 = 0, volta = null;
    m.setPadding({ top: 0, left: 0, right: 0, bottom: petita() ? 190 + peuBarra() : 130 });
    var gira = function(ts){ if ($('#mapa') !== el || quiet) { volta = null; return; } volta = requestAnimationFrame(gira); if (document.hidden) { t0 = 0; return; } if (t0) { var c = m.getCenter(); m.jumpTo({ center: [((c.lng + (ts - t0) * .006 + 540) % 360) - 180, 22] }); } t0 = ts; };
    volta = requestAnimationFrame(gira);
    MON = { el: el, llest: true, obre: function(){}, torna: function(){ midaMapa(); document.body.classList.add('mg-ob'); m.resize(); m.redraw(); t0 = 0; if (!volta) volta = requestAnimationFrame(gira); } }; }).catch(function(){}); }
function dibuixarMapa(){
  var el = $('#mapa'); if (!el) return; midaMapa(); MAPA_CLAU = clauMapa(); if (el.dataset.buit) { globusBuit(el, !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches)); return; }
  var P = paradesRuta(), N = rutaIti(), ara = { el: el }, viu = function(){ return MON === ara; }, visible = function(){ return $('#mapa') === el; }, clau = function(p){ return p.c.toLowerCase(); }, quiet = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches), forat = {}, ultim = -1;
  // els dies i les nits de cada parada, com a l'itinerari (també les nits que encara no tenen allotjament), i què falta entre parada i parada
  N.forEach(function(x, j){ if (x.t === 'parada' && P[x.i]) { var p = P[x.i]; p.dies = rangCurt(x.de, x.a); p.pas = pasT(N, j) || 'de pas'; p.de = x.de; p.nt = x.nits; p.llit = x.llit; p.buides = quantesNits(x.B); if (x.B.length) { p.b0 = x.B[0].de; p.b1 = x.B[x.B.length - 1].a; } p.pla = x.H.length > 0 && x.H.every(function(h){ return h.pla; }); ultim = x.i; } else if (x.t === 'falta') { x.j = j; forat[ultim] = x; if (P[ultim] && x.nits) P[ultim].desp = x; } });
  var avui = dn(SV.avui()); P.forEach(function(p, i){ if (p.nt == null) { p.nt = p.llit = p.nits; p.de = p.e; p.buides = 0; } p.avui = p.de != null && avui >= p.de && avui < p.de + Math.max(1, p.nt); });
  var casa = P.ini || P.fi ? { c: (P.ini || P.fi).c, ll: null } : null;
  /* on és cada parada, si ja se sap (sense haver de buscar res): l'adreça de l'hotel, on l'ha posat algú o el que ja s'havia trobat amb aquest nom.
     «cal» = encara s'ha de buscar l'adreça exacta de l'hotel; mentrestant surt a la ciutat */
  var LL = window.__MAPA_PUNTS = [], trobat = {}, geo = function(q){ return GEO[String(q || '').trim().toLowerCase()]; };
  var refDe = function(i){ for (var j = i - 1; j >= 0; j--) if (LL[j]) return [LL[j][1], LL[j][0]]; for (j = i + 1; j < P.length; j++) { var l = llocDe(P[j].c); if (l) return [l.lat, l.lon]; } return null; };
  P.forEach(function(p, i){ var k = clau(p); if (trobat[k]) { LL[i] = trobat[k].p; return; }
    var man = llocDe(p.c), H = p.H.filter(function(h){ return h.adreca; }), ref = man ? [man.lat, man.lon] : refDe(i), r = null;
    H.forEach(function(h){ var l = !r && llocDe('@' + h.adreca); if (l) r = { ll: [l.lat, l.lon], h: h, fix: true }; });
    if (!r && H.length && geo(H[0].adreca)) { var x = triaLloc(geo(H[0].adreca), ref, man ? 80 : 5000); if (x) r = { ll: x, h: H[0] }; }
    if (!r) { var C = !man && geo(p.c), y = man ? ref : C ? triaLloc(C, ref) : null; if (y) r = { ll: y, fix: !!man, cal: H.length && !geo(H[0].adreca) }; }
    if (r) { r.p = [r.ll[1], r.ll[0]]; trobat[k] = r; LL[i] = r.p; } });
  if (casa) { var lc0 = llocDe(casa.c), gc = geo(casa.c); if (lc0) casa.ll = [lc0.lon, lc0.lat]; else if (gc && gc.length) casa.ll = [gc[0][1], gc[0][0]]; }
  var vell = MON, aMig = !!vell && vell.volant; if (vell && vell.neteja) { vell.neteja(); vell.neteja = null; }
  ara.on = JSON.stringify(LL); if (vell) { ara.m = vell.m; ara.cos = vell.cos; ara.fons = vell.fons; ara.mogut = vell.on === ara.on && vell.mogut; ara.volant = aMig; } MON = ara;
  /* de quin aeroport, estació o port surt cada trajecte: el que ja se sap surt de seguida; el que s'ha de buscar, si triga, s'hi posa quan arriba (de lluny no es nota) */
  var tPt = null, puntsNous = function(){ clearTimeout(tPt); if (!viu()) return; tPt = setTimeout(function(){ if (!viu() || !ara.llest) return; if (ara.volant || ara.enRuta && ara.enRuta()) { puntsNous(); return; } ara.refes(); }, ara.volant ? 700 : 60); };
  Promise.all([carregarMapLibre(), ara.m ? null : estilMapa(), Promise.race([cercaPunts(trams(), puntsNous), new Promise(function(ok){ setTimeout(ok, 350); })])]).then(function(R){ var ml = R[0];
    if (!viu() || !visible()) return;   // s'ha canviat de pestanya abans que s'acabés de carregar
    var llocs = {}, grups = {}, hotels = [], camins = [], vols = [], triat = null, sel = null, tFit = null, tEnd = null, tZum = null, V = null, sents = [];
    var llocsRuta = function(){ var L = P.map(function(p, i){ return LL[i] ? { c: p.c, ll: LL[i], p: p, r: p } : null; }).filter(Boolean);   // tots els llocs, en ordre, amb la ciutat d'on se surt i on es torna
      if (casa && casa.ll) { if (P.ini) L.unshift({ c: casa.c, ll: casa.ll, casa: 1, n: P.ini.n2, r: { c: casa.c, e: P.ini.n1, s: P.ini.n2 } }); if (P.fi) L.push({ c: casa.c, ll: casa.ll, casa: 2, n: P.fi.n1, r: { c: casa.c, e: P.fi.n1, s: P.fi.n1 } }); }
      return L; };
    var kms = function(a, b){ return km([a[1], a[0]], [b[1], b[0]]); };
    /* tota la ruta a la vista. La ciutat d'on se surt només si no queda molt més lluny que la resta */
    var vista = function(tot){ var Q = LL.filter(Boolean), D = 150; if (!Q.length) return null; Q.forEach(function(a){ Q.forEach(function(b){ D = Math.max(D, km([a[1], a[0]], [b[1], b[0]])); }); });
      if (casa && casa.ll && (tot || Math.min.apply(null, Q.map(function(a){ return km([a[1], a[0]], [casa.ll[1], casa.ll[0]]); })) < (Q.length < 2 || D < 1000 ? 3000 : D * 1.5))) Q.push(casa.ll);
      var R = llocsRuta(), E = tramsEntre(R.map(function(x){ return x.r; })); R.slice(1).forEach(function(B, n){ var A = R[n], l = A.casa || B.casa ? null : E[n], md = l && modeDe(l.t.tipus), c = l && md !== 'avio' && cami(l, A.ll, B.ll); if (c && c.P) Q = Q.concat(c.lin); });   // i per on passa cada trajecte: un vaixell pot fer molta volta
      return Q.reduce(function(b, ll){ return b.extend(ll); }, new ml.LngLatBounds()); };
    var vores = function(){ var x = petita() ? 48 : 78; return { top: x + (petita() ? 38 : 26), bottom: x + (petita() ? 84 + peuBarra() : 46), left: x, right: x }; };
    /* el mapa de fons també porta noms de ciutats: el de les nostres parades no s'hi repeteix (sortia mig tapat darrere el punt) */
    var FONS = { label_city: 12e3, label_city_capital: 25e3, label_town: 3e3, label_country_1: 4e4, label_country_2: 4e4, label_country_3: 4e4 };
    var senseRepetir = function(f0, id, Q){ var l = ['>', ['distance', { type: 'MultiPoint', coordinates: Q }], FONS[id]]; return f0 ? ['all', f0, l] : l; };
    var punts0 = function(){ var Q = LL.filter(Boolean); if (Q.length && casa && casa.ll) Q = Q.concat([casa.ll]); return Q.concat(Object.keys(escM).map(function(k){ return escM[k].ll; })); };
    /* les escales d'un vol: per on passa la línia, quants quilòmetres fa i on en va la icona (al mig del tros més llarg) */
    var escM = {}, llEscala = function(n, A, B){ var l = llocDe(n), g = geo(n), x = l ? [l.lat, l.lon] : g && g.length ? triaLloc(g, [(A[1] + B[1]) / 2, (A[0] + B[0]) / 2], 14000) : null; return x ? [x[1], x[0]] : null; };
    /* comença i acaba a l'aeroport, a l'estació o al port, si se sap quin és (X). Per terra i per mar, de l'allotjament fins allà s'hi va a punts */
    var gir = function(p){ return p ? [p.ll[1], p.ll[0]] : null; }, aPeu = function(A, B, C){ var d = kms(A, B), c; if (d < .12 || d > 150) return null; c = camiSabut('peu', A, B); if (!c) C.push(['peu', A, B, clauCami('peu', A, B)]); return { m: 'peu', lin: c ? c.PL[0].lin : [A, B], N: c && c.P[0].N }; };
    var cami = function(l, A, B){ var md = l ? modeDe(l.t.tipus) : 'avio', X = l ? puntsDe(l) : { E: [] }, A2 = gir(X.o) || A, B2 = gir(X.d) || B;
      /* dos transports i se sap on es canvia: cada tros pel seu camí */
      var K = md !== 'avio' && cbTrossos(l, A2, B2); if (K) { var CK = [], kb0 = X.o && aPeu(A, A2, CK), kb1 = X.d && aPeu(B2, B, CK), J = K.L.map(function(t){ var c = camiSabut(t.m, t.A, t.B), L; if (!c || c.prov) CK.push([t.m, t.A, t.B, clauCami(t.m, t.A, t.B)]); if (c) return c; L = camiCorba(t.A, t.B); return { P: [{ m: t.m, lin: L }], PL: [{ m: t.m, lin: L }], lin: L, cos: L, km: kms(t.A, t.B), prov: 1, sense: 1 }; }), junta = function(k){ return (kb0 ? [kb0] : []).concat(J[0][k], J[1][k], kb1 ? [kb1] : []); }, PL = junta('PL'), LK = camiJunt(PL);
        X.c = K.x; return { lin: LK, cos: camiJunt([{ lin: J[0].cos }, { lin: J[1].cos }]), T: [LK], P: junta('P'), PL: PL, km: J[0].km + J[1].km, E: [], C: CK, prov: !!(J[0].prov || J[1].prov), sense: !!(J[0].sense || J[1].sense), X: X, tr: J.map(function(c, i){ return { lin: c.cos, km: c.km, t: K.L[i].t, m: K.L[i].m }; }) }; }
      if (md !== 'avio') { var c = camiSabut(md, A2, B2), C = []; if (!c || c.prov) C.push([md, A2, B2, clauCami(md, A2, B2)]); if (!c) return { lin: camiCorba(A2, B2), T: [], km: kms(A2, B2), E: [], C: C, X: X };
        var p0 = X.o && aPeu(A, A2, C), p1 = X.d && aPeu(B2, B, C), amb = function(P){ return (p0 ? [p0] : []).concat(P, p1 ? [p1] : []); }, L0 = p0 || p1 ? camiJunt(amb(c.PL)) : c.lin; return { lin: L0, cos: c.cos, T: [L0], P: amb(c.P), PL: amb(c.PL), km: c.km, E: [], C: C, prov: !!c.prov, sense: c.sense, X: X }; }
      var E = l ? escalesDe(l).map(function(e, i){ return { e: e, l: l, ll: gir(X.E[i]) || llEscala(e.c, A, B) }; }).filter(function(x){ return x.ll; }) : [], P2 = [A2].concat(E.map(function(x){ return x.ll; }), [B2]), D2 = P2.slice(1).map(function(p, i){ return kms(P2[i], p); }), tot = D2.reduce(function(a, x){ return a + x; }, 0), lin = [], T = [], evita = punts0().filter(function(p){ return kms(p, A) > 1 && kms(p, B) > 1; });
      D2.forEach(function(d, i){ var s = arcVol(P2[i], P2[i + 1], E.length ? Math.max(14, Math.round(120 * d / Math.max(1, tot))) : 64, evita), u = lin[lin.length - 1], g = u ? Math.round((u[0] - s[0][0]) / 360) * 360 : 0; s = s.map(function(p){ return [p[0] + g, p[1]]; }); T.push(s); lin = lin.concat(u ? s.slice(1) : s);
        if (E[i]) { E[i].punt = lin.length - 1; E[i].cia = aerTram(l, escalesDe(l).indexOf(E[i].e) + 1); } });
      return { lin: lin, T: T, km: tot, E: E, C: [], X: X }; };
    var m, cos, fons, nouMapa = !ara.m, intro = MAPA_ENTRA && !quiet; MAPA_ENTRA = false;
    var deLluny = function(b){ var c = b.getCenter(); return { center: [c.lng - 28, c.lat * .7 + 8], zoom: 1.2 }; };   // el món, amb la ruta que s'hi acosta per la dreta
    if (!nouMapa) { m = MAPA = ara.m; cos = ara.cos; fons = ara.fons; el.replaceChild(cos, el.querySelector('.mg-m')); m.resize(); m.redraw(); }
    else { if (MAPA) { try { MAPA.remove(); } catch (e) { } }
      cos = el.querySelector('.mg-m'); cos.innerHTML = ''; fons = { f: {}, k: '' }; var Q0 = punts0();
      R[1].layers.forEach(function(l){ if (!(l.id in FONS)) return; fons.f[l.id] = l.filter || null; if (Q0.length) l.filter = senseRepetir(l.filter, l.id, Q0); }); fons.k = JSON.stringify(Q0);
      var op = { container: cos, style: R[1], center: [60, 25], zoom: 1.2, attributionControl: false, fadeDuration: quiet ? 0 : 200 }, b0 = vista();
      if (intro && b0) Object.assign(op, deLluny(b0)); else if (b0) { op.bounds = b0; op.fitBoundsOptions = { padding: vores(), maxZoom: 9 }; }
      m = MAPA = new ml.Map(op); m.on('style.load', function(){ fons.llest = true; }); m.once('load', function(){ posaRelleu(m); }); setTimeout(function(){ posaRelleu(m); }, 5000); }
    ara.m = m; ara.cos = cos; ara.fons = fons;
    var escolta = function(t, f){ m.on(t, f); sents.push([t, f]); };
    if (nouMapa && window.matchMedia && matchMedia('(hover:hover)').matches) m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
    m.touchZoomRotate.disableRotation(); m.dragRotate.disable(); if (m.touchPitch) m.touchPitch.disable();
    var caixa = document.createElement('div'); caixa.className = 'mfit'; caixa.hidden = true; caixa.setAttribute('aria-live', 'polite'); el.appendChild(caixa);
    var bTot = el.querySelector('.mg-tot'), bPlay = el.querySelector('.mg-play');
    var haMogut = function(){ ara.mogut = true; bTot.hidden = !!V; }; bTot.hidden = !ara.mogut;
    // si algú ja està mirant el mapa, no se li mou sol
    ['dragstart', 'zoomstart'].forEach(function(t){ escolta(t, function(e){ if (!e.originalEvent) return; if (V) pausa(true); else haMogut(); }); });
    var tapat = function(ll){ try { return m.transform.isLocationOccluded(ml.LngLat.convert(ll)); } catch (e) { return false; } };   // a l'altra banda del globus
    /* dur = 0: es posa al seu lloc sense moure's a la vista */
    var enquadra = function(dur){ clearTimeout(tFit); if (ara.mogut || V) return; var fes = function(){ if (!viu() || !visible() || ara.mogut || V) return; var b = vista(); if (b) m.fitBounds(b, { padding: vores(), maxZoom: 9, duration: quiet || !dur ? 0 : dur === 1 ? 1900 : dur }); };
      if (dur) tFit = setTimeout(fes, 60); else fes(); };
    bTot.onclick = function(){ tanca(); ara.mogut = false; bTot.hidden = true; enquadra(600); };

    /* ---- la fitxa ---- */
    var obre = function(cl, h, c, F0){ var ja = !caixa.hidden; termVist = null; if (!/^tram/.test(cl)) tramVist = null; caixa.className = 'mfit ' + cl; caixa.style.setProperty('--c', c && color(c) || TINTA); caixa.innerHTML = h; caixa.scrollTop = 0; caixa.hidden = false; el.classList.add('amb-fitxa'); document.body.classList.add('mg-ob'); if (caixa.querySelector('.mi')) { var sc = document.createElement('div'); sc.className = 'mf-sc'; while (caixa.children[1]) sc.appendChild(caixa.children[1]); caixa.appendChild(sc); fotosHotels(); if (ja && window.MV) MV.canvi(sc); }
      var gl = caixa.querySelector('.gf'), L = c && llocs[c.toLowerCase()]; if (gl) galEngega(gl, c, { P: L && [L.ll[1], L.ll[0]], ms: V ? F0 && F0.length ? MS_HOTEL : 1450 : 4200, F0: F0, toca: function(n){ if (V) pausa(true); var h = F0 && F0[n]; if (h) obreReserva([cardId('A', h.h)]); else visor(c, n - (F0 ? F0.length : 0)); } }); };
    /* fent la ruta, en arribar a un lloc es veu primer on dormiu: la foto de cada allotjament, amb el nom. Les que encara no se saben es busquen en començar */
    var MS_HOTEL = 1900, fotosLlit = function(p){ return p.H.map(function(h){ var f = fotoHotel(h); return f ? { u: f.u, p: f.p || '', n: h.nom || 'Allotjament', h: h.id, aut: f.w === 'oficial' || f.w === 'fitxa' ? 'Foto: ' + f.a : f.w === 'trivago' ? 'Foto: trivago' : f.p ? autorFoto(f) : '' } : null; }).filter(Boolean).slice(0, 2); };
    var cercaLlits = function(){ return [].concat.apply([], P.map(function(p){ return p.H; })).filter(function(h, i, A){ return A.indexOf(h) === i && !fotoHotel(h); }).map(function(h){ var pr = h.portada && h.portada.id; return (pr ? cobPropia(pr) : cobFotos(cobDe({ o: h, k: 'A' }))).catch(function(){}); }); };
    /* la capçalera d'una parada: les seves fotos, que van passant, i a sota el número (amb les fletxes per anar a la d'abans i a la següent) i el nom */
    var capParada = function(c, num, nav, x){ return '<header class="mf-gf">' + galHtml(c) + '<div class="mf-ti">' + (nav ? '<span class="mf-pas"><button data-mf="-1" aria-label="Parada anterior">‹</button><i>' + num + '</i><button data-mf="1" aria-label="Parada següent">›</button></span>' : '<span class="mf-pas"><i>' + num + '</i></span>') + '<b>' + esc(c) + '</b></div>' + (x ? '<button class="mf-x" data-mf="x" aria-label="Tancar">✕</button>' : '') + '</header>'; };
    var tramVist = null;   // el trajecte que es mira a la fitxa
    var tanca = function(){ caixa.hidden = true; sel = tramVist = termVist = null; destaca(null); el.classList.remove('amb-fitxa'); document.body.classList.remove('mg-ob'); endreca(); };
    var linia = function(b, s, id, act, n){ return '<div class="mf-f' + (act ? ' act' : '') + '">' + (n == null ? '' : full(n)) + '<span><b>' + b + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span>' + (id ? '<button class="chipbtn" data-anar="' + id + '">Itinerari →</button>' : '') + '</div>'; };
    var fitxa = function(num, tit, files, peu, nav, c){ obre('', (c ? capParada(c, num, nav, true) : '<header class="mf-cap"><b>' + esc(tit) + '</b><button data-mf="x" aria-label="Tancar">✕</button></header>') + files + (peu ? '<div class="mf-peu">' + peu + '</div>' : ''), c); };
    var maps = function(adr){ return '<a class="chipbtn" target="_blank" rel="noopener" href="' + mapaUrl(adr) + '">' + icoGM() + 'Google Maps</a>'; };
    var mapaTerme = function(x){ return mapaUrl(x.k ? x.n.replace(/^Aeroport (?:de |d’)?/, '') + ' airport ' + x.k : x.ll.join(',')); };
    var estada = function(p){ var L = llocs[clau(p)], on = L && L.term ? ', ' + esc(L.term.n) : ''; var fa = p.buides ? '<em class="mf-fa">' + nitsT(p.buides) + ' sense allotjament</em>' : ''; return (p.nt ? !p.llit && fa ? '' : punts([nitsT(p.nt)].concat(p.H.map(function(h){ return h.nom; }))) : (/^hi/.test(p.pas) ? 'Hi arribeu' : /^en/.test(p.pas) ? 'En sortiu' : 'De pas') + on) + fa + (p.desp ? '<em class="mf-fa">Després, ' + nitsT(p.desp.nits) + ' per decidir</em>' : ''); };
    /* la mateixa parada, com surt a l'itinerari (amb el que s'hi fa), i els trajectes que hi arriben i els que en surten */
    var paradaIti = function(i){ return N.filter(function(x){ return x.t === 'parada' && x.i === i; })[0] || null; }, perDia = function(L){ return L.slice().sort(function(a, b){ return a.d0 - b.d0 || a.hs - b.hs; }); };
    var capA = function(i){ return perDia(camins.filter(function(c){ return c.B.p && c.B.p.i === i; }).map(function(c){ return c.l; })); }, surtDe = function(i){ return perDia(camins.filter(function(c){ return c.A.p && c.A.p.i === i; }).map(function(c){ return c.l; })); };
    var alCostat = function(){ return !petita() && cos.clientWidth > 860; };
    /* k = lloc · i = parada (en un lloc on es passa dues vegades, la que s'està mirant) · va = el mapa s'hi mou */
    var tria = function(k, i, va, dur){ var L = llocs[k]; if (!L) return; destaca(delLloc(i));
      sel = { k: k, i: i }; var fa = L.G.filter(function(p){ return p.buides; })[0], ds = !fa && L.G.filter(function(p){ return p.desp; })[0];
      fitxa(numsParada(L.G), L.c, L.G.map(function(p){ return estadaMf(paradaIti(p.i), capA(p.i), surtDe(p.i), L.G.length > 1 && p.i === i) || linia(esc(p.dies || 'Sense data'), estada(p), idParada(p), L.G.length > 1 && p.i === i, p.de); }).join(''),
        (fa ? botoCerca(cercaLlit(fa.c, fa.b0, fa.b1)) + botoIdees('p-' + fa.i) : ds ? cercaForat(N, ds.desp.j) + botoIdees('f-' + ds.desp.j) : '') + botoFer(L.c) + (L.hotel ? maps(L.hotel.adreca) : L.term ? '<a class="chipbtn" target="_blank" rel="noopener" href="' + mapaTerme(L.term) + '">' + icoGM() + 'Google Maps</a>' : '') + (CREADOR ? '<button class="chipbtn" data-mf="lloc">' + (L.fix ? 'Canviar on surt' : 'No és aquí?') + '</button>' : '') + '<button class="chipbtn" data-anar="' + idParada(L.G.filter(function(p){ return p.i === i; })[0] || L.G[0]) + '">Veure a l’itinerari</button>', P.length > 1, L.c);
      // al mòbil la fitxa va a sota; a l'ordinador, a l'esquerra: el punt ha de quedar a la part lliure
      var q = m.project(L.ll), cst = alCostat(), alt = caixa.offsetHeight + 24, am = caixa.offsetWidth + 24, sota = cst ? q.x < am + 30 && q.y > cos.clientHeight - alt - 26 : q.y > cos.clientHeight - peuBarra() - alt - 26, amagat = L.el.style.visibility === 'hidden';
      if (va || sota || amagat) { haMogut(); m.easeTo({ center: L.ll, zoom: dur ? zoomLloc(L) : va || amagat ? zoomSol(L) : m.getZoom(), offset: cst ? [am / 2, 0] : [0, -alt / 2], duration: quiet ? 0 : dur || 650 }); }
      endreca(); };
    /* el zoom que cal perquè un punt no quedi enganxat amb un altre */
    var zoomSol = function(L){ var q = m.project(L.ll), d = Infinity; Object.keys(llocs).forEach(function(k){ if (k === L.k) return; var o = m.project(llocs[k].ll); d = Math.min(d, Math.hypot(o.x - q.x, o.y - q.y)); });
      return d < 66 ? Math.min(14, m.getZoom() + Math.log(66 / Math.max(d, .2)) / Math.LN2) : m.getZoom(); };
    /* el mateix, però venint de lluny (allà tots els punts es toquen): com a mínim, el zoom amb què es veu tota la ruta */
    var zoomLloc = function(L){ var b = vista(), c = b && m.cameraForBounds(b, { padding: vores(), maxZoom: 9 }), w = function(p){ var s = Math.sin(p[1] * Math.PI / 180); return [p[0] / 360, Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; }, a = w(L.ll), d = Infinity;
      Object.keys(llocs).forEach(function(k){ if (k === L.k) return; var o = w(llocs[k].ll); d = Math.min(d, Math.hypot(o[0] - a[0], o[1] - a[1])); });
      return Math.min(14, Math.max(c ? c.zoom : 5, d < 1 && d > 0 ? Math.log(66 / 512 / d) / Math.LN2 : 0)); };
    var mou = function(a){ if (tramVist) { var T = camins.slice().sort(function(x, y){ return x.n - y.n; }), q = T.map(function(x){ return x.n; }).indexOf(tramVist.n); fitxaTram(T[(q + a + T.length) % T.length], true); return; } for (var j = 1; j <= P.length; j++) { var i = (sel.i + a * j + P.length * j) % P.length; if (llocs[clau(P[i])]) { tria(clau(P[i]), i, true); return; } } };
    /* baixant per la fitxa, la foto es fa petita (el nom i la creu s'hi queden) i, al mòbil, la fitxa creix */
    caixa.addEventListener('scroll', function(e){ var sc = e.target; if (!sc.classList || !sc.classList.contains('mf-sc')) return; if (sc.scrollTop > 12) caixa.classList.add('mes', 'baix'); else if (sc.scrollTop <= 0) caixa.classList.remove('baix'); }, true);
    caixa.onclick = function(e){ var b = e.target.closest('[data-mf]'); if (!b) return; e.stopPropagation(); var a = b.dataset.mf;
      if (V) { if (a === 'x') acaba(); else if (a === 'torna') comenca(); else salta(+a); return; }
      if (a === 'x') tanca(); else if (a === 'punt') { var y = termVist; if (y) formLloc(y.x.n, null, { claus: y.L.map(function(q){ return clauPunt(q.c.l, q.j); }), ref: y.x.ll }); } else if (a === 'lloc') { var L = llocs[sel.k]; formLloc(L.c, L.hotel); } else mou(+a); };
    // al mòbil, passant el dit per la fitxa es va a la parada següent o a l'anterior (i passant-lo per la foto, a la foto següent)
    var dit = null; caixa.addEventListener('touchstart', function(e){ dit = e.touches.length === 1 && !e.target.closest('.gf') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    caixa.addEventListener('touchend', function(e){ if (!dit || !caixa.querySelector('[data-mf="1"]')) return; var t = e.changedTouches[0], x = t.clientX - dit[0], y = t.clientY - dit[1]; dit = null; if (Math.abs(x) > 46 && Math.abs(x) > 1.8 * Math.abs(y)) { if (V) salta(x < 0 ? 1 : -1); else if (sel || tramVist) mou(x < 0 ? 1 : -1); } }, { passive: true });
    escolta('click', function(e){ if (V) { pausa(); return; } var c = e.point && camiProp(e.point, petita() ? 15 : 9); if (c) fitxaTram(c); else if (!caixa.hidden) tanca(); });
    if (window.matchMedia && matchMedia('(hover:hover)').matches) { var tCur = 0; escolta('mousemove', function(e){ if (tCur) return; tCur = requestAnimationFrame(function(){ tCur = 0; if (!viu() || !visible()) return; var c = !V && camiProp(e.point, 7); m.getCanvas().style.cursor = c ? 'pointer' : ''; passa(c ? c.n : null); }); }); }
    el.addEventListener('keydown', function(e){ var f = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (f && caixa.contains(e.target) && !e.target.closest('.gf') && caixa.querySelector('[data-mf="1"]')) { e.preventDefault(); if (V) salta(f); else if (sel || tramVist) mou(f); return; }
      if (e.key !== 'Escape' || OBERT) return; if (V) acaba(); else if (!caixa.hidden) tanca(); });

    /* ---- els punts ---- */
    var punt = function(cl, n, nom, titol, fer, F){ var b = document.createElement('button'); b.type = 'button'; b.className = 'mp ' + cl; b.title = titol; b.setAttribute('aria-label', titol);
      b.innerHTML = (F || []).map(function(c){ return '<i class="mp-f" data-fotoc="' + esc(c) + '" style="--c:' + fosc(color(c)) + '">' + esc(c.charAt(0).toUpperCase()) + '</i>'; }).join('') + '<span class="mp-n">' + n + '</span>' + (nom ? '<span class="mp-t">' + esc(nom) + '</span>' : ''); b.onclick = function(e){ e.stopPropagation(); if (V) pausa(); else fer(); }; return b; };
    var marca = function(e, ll){ return new ml.Marker({ element: e, opacityWhenCovered: '0' }).setLngLat(ll).addTo(m); };
    // un sol punt per lloc: si s'hi passa dues vegades, porta els dos números
    var posa = function(c, ll, fix, hotel){ var k = c.toLowerCase(), G = P.filter(function(p){ return clau(p) === k; }), pas = G.every(function(p){ return !p.llit; }); if (llocs[k]) llocs[k].mk.remove();
      var e = punt((pas ? 'tr' : G.every(function(p){ return p.pla; }) ? 'pla' : '') + (G.some(function(p){ return p.avui; }) ? ' avui' : ''), numsParada(G), G[0].c, G[0].c + ': ' + G.map(function(p){ return [p.dies, p.nt ? nitsT(p.nt) + (p.llit ? '' : ' sense allotjament') : p.pas || 'de pas'].filter(Boolean).join(', '); }).join(' i '), function(){ tria(k, G[0].i); }, pas ? [] : [G[0].c]);
      sobre(e, function(){ var T = []; G.forEach(function(p){ T = T.concat(delLloc(p.i) || []); }); return T.length ? T : null; });
      e.style.setProperty('--i', G[0].i); llocs[k] = { k: k, c: G[0].c, G: G, ll: ll, fix: fix, hotel: hotel, el: e, nits: G.reduce(function(a, p){ return a + p.llit; }, 0), mk: marca(e, ll) }; };
    var toca = function(a, b){ return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; }, caixaDe = function(x, y, w, h){ return { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 }; };
    /* endreça el que es veu: els punts que es toquen van junts en un de sol, i cada nom es posa on no tapa res (si no hi cap, no surt).
       Es fa també mentre es fa zoom, perquè els grups s'obrin i es tanquin al moment i no tots de cop en acabar */
    var ensenya = function(e, si){ var ja = e.style.visibility !== 'hidden'; if (si === ja) return; e.style.visibility = si ? '' : 'hidden'; e.classList.toggle('surt', si); };
    /* de tot un tros de vol, la part que es veu: quants píxels fa i on hi pot anar l'avió, del mig cap enfora (si on ja era encara va bé, s'hi queda) */
    var trosVist = function(t, W, H){ var N = t.N, Q = [], ara = null, mil = null; for (var i = 0; i <= N; i++) { var ll = enCami(t.lin, i / N), q = tapat(ll) ? null : m.project(ll); if (q && (q.x < 20 || q.x > W - 20 || q.y < 20 || q.y > H - 20)) q = null; Q.push(q);
        if (!q) { ara = null; continue; } if (!ara) ara = { a: i, b: i, d: 0 }; else { ara.d += Math.hypot(q.x - Q[i - 1].x, q.y - Q[i - 1].y); ara.b = i; } if (!mil || ara.d > mil.d) mil = { a: ara.a, b: ara.b, d: ara.d }; }
      if (!mil) return { t: t, d: 0, C: [] }; var mig = (mil.a + mil.b) / 2, ample = (mil.b - mil.a) / 2, C = [];
      for (i = mil.a; i <= mil.b; i++) if (Math.abs(i - mig) <= ample * .8) C.push({ f: i / N, x: Q[i].x, y: Q[i].y, p: Math.abs(i - mig) - (Math.abs(i / N - t.f) < .001 && t.el.style.visibility !== 'hidden' && Math.abs(i - mig) < ample * .45 ? 99 : 0) });
      C.sort(function(a, b){ return a.p - b.p; }); return { t: t, d: mil.d, C: C, a: Q[mil.a], b: Q[mil.b], pla: Math.abs(Q[mil.b].x - Q[mil.a].x) > Math.abs(Q[mil.b].y - Q[mil.a].y) }; };
    /* per quin costat va el nom d'un vol: primer, pel de fora de la corba. Així el de l'anada i el de la tornada no queden mai entre les dues línies */
    var costats = function(x, r){ var a = r.a, b = r.b, u = b.x - a.x, v = b.y - a.y, t = ((x.x - a.x) * u + (x.y - a.y) * v) / (u * u + v * v || 1), dx = x.x - a.x - u * t, dy = x.y - a.y - v * t, D = { a: -dy, b: dy, d: dx, e: -dx }; if (Math.hypot(dx, dy) < 5) return r.pla ? 'baed' : 'deba';
      return 'abde'.split('').sort(function(p, q){ return D[q] - D[p]; }).join(''); };
    /* en arribar-hi, els avions s'enlairen per ordre: cadascun fa l'últim tros del seu vol fins on li toca, i llavors en surt l'etiqueta */
    var enlairats = null, aterra = function(){ if (!enlairats) return; cancelAnimationFrame(enlairats.raf); enlairats.L.forEach(function(x){ x.t.f = x.b; x.t.el.classList.remove('puja', 'espera'); }); enlairats = null; };
    var enlaira = function(){ var L = []; vols.slice().sort(function(a, b){ return a.n - b.n; }).forEach(function(c){ c.T.forEach(function(t){ if (t.el.style.visibility !== 'hidden' && t.f != null) L.push({ t: t, a: t.v ? t.f : Math.max(.02, t.f - .3), b: t.f }); }); }); if (!L.length) return; var jo = enlairats = { L: L }, t0 = 0, cada = Math.min(130, 1100 / L.length); L.forEach(function(x, i){ x.d = i * cada; x.t.el.classList.add('espera'); });
      var pas = function(ts){ if (enlairats !== jo) return; if (!viu() || !visible() || V) { aterra(); return; } t0 = t0 || ts; var queden = false; L.forEach(function(x){ var k = Math.min(1, (ts - t0 - x.d) / 850), q = 1 - Math.pow(1 - k, 3); if (k < 1) queden = true; if (k <= 0 || x.fi) return; if (!x.va) { x.va = 1; x.t.el.classList.remove('espera'); x.t.el.classList.add('puja'); } if (k >= 1) { x.fi = 1; x.t.el.classList.remove('puja'); } if (x.a === x.b) return; x.t.f = x.a + (x.b - x.a) * q; x.t.mk.setLngLat(enCami(x.t.lin, x.t.f)); gira(x.t); }); if (queden) jo.raf = requestAnimationFrame(pas); else aterra(); };
      pas(performance.now()); };
    var ordena = function(){ clearTimeout(tEnd); aterra(); if (!viu() || !visible() || (V && !V.fi)) return;
      var B = []; Object.keys(llocs).forEach(function(k){ var L = llocs[k], q = m.project(L.ll), t = tapat(L.ll); L.el.classList.toggle('sel', !!sel && sel.k === k); if (t) ensenya(L.el, false); else B.push({ L: L, el: L.el, x: q.x, y: q.y, w: L.el.offsetWidth, h: L.el.offsetHeight, pr: L.nits }); });
      var par = B.map(function(x, i){ return i; }), arrel = function(i){ return par[i] === i ? i : (par[i] = arrel(par[i])); };
      for (var i = 0; i < B.length; i++) for (var j = i + 1; j < B.length; j++) if (Math.abs(B[i].x - B[j].x) < (B[i].w + B[j].w) / 2 + 2 && Math.abs(B[i].y - B[j].y) < (B[i].h + B[j].h) / 2 + 2) par[arrel(i)] = arrel(j);
      var comp = {}, vis = [], G1 = {}, nouG = false; B.forEach(function(x, i){ (comp[arrel(i)] = comp[arrel(i)] || []).push(x); });
      Object.keys(comp).forEach(function(c){ var C = comp[c]; C.forEach(function(x){ ensenya(x.el, C.length < 2); }); if (C.length < 2) { vis.push(C[0]); return; }
        var id = C.map(function(x){ return x.L.k; }).sort().join('|'), g = grups[id];   // si ja hi era, no es toca: només els que canvien
        if (!g) { var S = [].concat.apply([], C.map(function(x){ return x.L.G; })).sort(function(a, b){ return a.i - b.i; }), noms = []; S.forEach(function(p){ if (noms.indexOf(p.c) < 0) noms.push(p.c); });
          var b = new ml.LngLatBounds(); C.forEach(function(x){ b.extend(x.L.ll); });
          var dorm = noms.filter(function(n){ return llocs[n.toLowerCase()].nits; });
          var e = punt('grup surt' + (S.some(function(p){ return p.avui; }) ? ' avui' : ''), numsParada(S), noms.length > 2 ? noms[0] + ' i ' + (noms.length - 1) + ' més' : noms.join(' i '), noms.join(', ') + ': toca per separar-los', function(){ haMogut(); m.fitBounds(b, { padding: petita() ? 70 : 130, maxZoom: 14, duration: quiet ? 0 : 800 }); }, (dorm.length ? dorm : noms).slice(0, 3));
          e.style.setProperty('--i', S[0].i); g = { el: e, c: b.getCenter(), mk: marca(e, b.getCenter()) }; nouG = true; }
        G1[id] = g; g.el.classList.toggle('vist', !!V); var q = m.project(g.c); vis.push({ el: g.el, x: q.x, y: q.y, w: g.el.offsetWidth, h: g.el.offsetHeight, pr: 1e3 }); });
      Object.keys(grups).forEach(function(id){ if (!G1[id]) grups[id].mk.remove(); }); grups = G1; if (nouG) posaCercles();
      if (nau && !tapat(casa.ll)) { var qn = m.project(casa.ll); vis.push({ el: nau, x: qn.x, y: qn.y, w: nau.offsetWidth, h: nau.offsetHeight, pr: 0 }); }
      // les escales, si no toquen cap parada
      Object.keys(escM).forEach(function(k){ var x = escM[k], q = m.project(x.ll), r = caixaDe(q.x, q.y, 15, 15), be = !tapat(x.ll) && !vis.some(function(v){ return toca(r, caixaDe(v.x, v.y, v.w, v.h)); }); ensenya(x.el, be); if (be) vis.push({ el: x.el, x: q.x, y: q.y, w: 14, h: 14, pr: -1 }); });
      Object.keys(termM).forEach(function(k){ var x = termM[k], q = m.project(x.ll), r = caixaDe(q.x, q.y, 27, 27), be = !tapat(x.ll) && !vis.some(function(v){ return toca(r, caixaDe(v.x, v.y, v.w, v.h)); }); ensenya(x.el, be); if (be) vis.push({ el: x.el, x: q.x, y: q.y, w: 25, h: 25, pr: -.5 }); });
      var W = cos.clientWidth, H = cos.clientHeight - peuBarra() - (caixa.hidden ? 0 : caixa.offsetHeight + 12), ocup = vis.map(function(v){ return caixaDe(v.x + 2, v.y + 1, v.w + 6, v.h + 4); });
      var R0 = cos.getBoundingClientRect(); [el.querySelector('.mg-cap'), bPlay, bTot, $('#fab'), cos.querySelector('.maplibregl-ctrl-top-right .maplibregl-ctrl')].forEach(function(e){ var r = e && !e.hidden && e.getBoundingClientRect(); if (r && r.width) ocup.push({ x0: r.left - R0.left - 5, x1: r.right - R0.left + 5, y0: r.top - R0.top - 5, y1: r.bottom - R0.top + 5 }); });   // els botons i el títol, allà on siguin
      // per on passen les línies, punt a punt: els noms miren de no tapar-les
      var PL = []; camins.forEach(function(x){ var a = null; x.lin.forEach(function(p){ var q = tapat(p) ? null : m.project(p); if (q && (q.x < -80 || q.x > W + 80 || q.y < -80 || q.y > H + 80)) q = null; if (q && a) for (var u = Math.ceil(Math.hypot(q.x - a.x, q.y - a.y) / 9), i = 1; i <= u; i++) PL.push([a.x + (q.x - a.x) * i / u, a.y + (q.y - a.y) * i / u, x.n]); a = q; }); });
      /* el nom d'un punt, al costat on menys destorba (preferint on ja era). «ord»: per quin costat es comença; «n»: el vol de qui és */
      var posaNom = function(v, ord, n){ var t = v.el.querySelector('.mp-t'); if (!t || !t.textContent) return false; ord = ord || 'bdea';
        var w = t.offsetWidth, h = t.offsetHeight, g = v.el.classList.contains('sel') ? 9 : 5, ab = t.dataset.p, C = { b: [v.x, v.y + v.h / 2 + g + h / 2], d: [v.x + v.w / 2 + g + w / 2, v.y], e: [v.x - v.w / 2 - g - w / 2, v.y], a: [v.x, v.y - v.h / 2 - g - h / 2] }, mil = '', mc = 1e9, mq = null;
        ord.split('').forEach(function(o, i){ var q = caixaDe(C[o][0], C[o][1], w, h); if (!(q.x0 > 3 && q.x1 < W - 3 && q.y0 > 3 && q.y1 < H - 3) || ocup.some(function(x){ return toca(q, x) && !(o === 'd' && x.x1 <= v.x + v.w / 2 + 6 && x.x0 >= v.x - v.w); })) return;
          var k = i - (o === ab ? 1.6 : 0); PL.forEach(function(p){ if (p[0] > q.x0 - 3 && p[0] < q.x1 + 3 && p[1] > q.y0 - 3 && p[1] < q.y1 + 3) k += p[2] === n || n == null ? .9 : 2; }); if (k < mc) { mc = k; mil = o; mq = q; } });
        t.dataset.p = mil || 'x'; if (mil) ocup.push(mq); return mil ? mc < 9 ? 2 : 1 : 0; };
      vis.sort(function(a, b){ return b.el.classList.contains('sel') - a.el.classList.contains('sel') || b.pr - a.pr; }).forEach(function(v){ posaNom(v); });
      // els avions i els altres vehicles: al mig del tros de camí que es veu, si no hi tapen res. Després, quan ja hi són tots, el dia de cada trajecte, un sol cop, al tros més llarg on hi càpiga (si un vol amb escales passa de dia, cada tros porta el seu)
      var perDir = []; vols.forEach(function(c){ var av = c.md === 'avio'; c.T.map(function(t){ return trosVist(t, W, H); }).sort(function(a, b){ return b.d - a.d; }).forEach(function(r){ var t = r.t, n = t.el.querySelector('.mp-t'), x = null, w = av ? 34 : t.el.offsetWidth + 4, h = av ? 34 : t.el.offsetHeight + 4;
          if (r.d > (av ? 58 : w + 26)) for (var i = 0; i < r.C.length && !x; i++) if (!ocup.some(function(o){ return toca(caixaDe(r.C[i].x, r.C[i].y, w, h), o); })) x = r.C[i];
          ensenya(t.el, !!x); if (!x) { if (n) n.dataset.p = 'x'; return; }
          t.f = x.f; t.mk.setLngLat(enCami(t.lin, t.f)); gira(t); ocup.push(caixaDe(x.x, x.y, w, h)); if (n) perDir.push({ c: c, t: t, x: x, r: r, n: n, m: av ? 36 : w }); }); });
      var dits = {}; perDir.forEach(function(y){ var k = y.c.n + '|' + y.n.textContent; if (dits[k] || !esTriat(y.c.n)) { y.n.dataset.p = 'x'; return; }
        dits[k] = posaNom({ el: y.t.el, x: y.x.x, y: y.x.y, w: y.m, h: y.m }, costats(y.x, y.r), y.c.n); });
      // els altres hotels de la ciutat, només on hi caben
      var z = m.getZoom(); hotels.forEach(function(h){ var q = m.project(h.getLngLat()), w = h.pla ? 30 : 16, r = caixaDe(q.x, q.y, w, w), be = z >= (h.pla ? 9.5 : 8.5) && !ocup.some(function(o){ return toca(r, o); }); ensenya(h.getElement(), be); if (be && h.pla) ocup.push(r); });
      if (triat) apaga();
      if (ara.enlaira) { ara.enlaira = false; enlaira(); } };
    /* oblida on era cada nom i cada avió: es tornen a posar al millor lloc (mentre el mapa s'acosta es queden on poden) */
    var denou = function(){ if (viu()) $$('.mp-t', el).forEach(function(t){ if (t.dataset.p !== 'x') t.dataset.p = 'b'; }); vols.forEach(function(c){ c.T.forEach(function(t){ t.f = null; }); }); };
    var endreca = function(){ clearTimeout(tEnd); if (V && !V.fi) return; tEnd = setTimeout(ordena, 30); };
    escolta('moveend', ordena); escolta('zoom', function(){ if (V || tZum) return; tZum = setTimeout(function(){ tZum = null; ordena(); }, 80); }); escolta('resize', function(){ if (!visible()) return; if (ara.volant) { ara.mida = 1; return; } enquadra(); endreca(); });
    var noRepetir = function(){ var Q = punts0(), k = JSON.stringify(Q); if (!viu() || k === fons.k) return; fons.k = k;
      Object.keys(fons.f).forEach(function(id){ if (!m.getLayer(id)) return; try { m.setFilter(id, Q.length ? senseRepetir(fons.f[id], id, Q) : fons.f[id]); } catch (e) { } }); };

    /* ---- les línies entre parades, segons el transport ---- */
    /* De cada trajecte, la línia sencera (dels que van per terra o per mar, un dibuix per a cada distància: z); i dels vols, a més, uns quants trossos: surt una mica més clar i de seguida (als 1.200 km, o a mig camí) ja és del seu color.
       ton: null, tots igual · [n…], només destaquen aquells */
    var linies = function(F, trossos, ton){ var R = [], f = function(x, s, k, L, fl, md, z){ R.push({ type: 'Feature', properties: { m: md || x.md, n: x.n == null ? -1 : x.n, z: z == null ? -1 : z, s: s, k: k, p: x.l && x.l.t.pla ? 1 : 0, f: fl ? 1 : 0 }, geometry: { type: 'LineString', coordinates: L } }); };
      F.forEach(function(x){ var k = x.col || TINTA, fl = trossos && ton && ton.indexOf(x.n) < 0; if (x.md !== 'avio') { (x.P || []).forEach(function(p){ if (p.lin.length < 2) return; if (trossos) camiDibuixos(p).forEach(function(L, n){ f(x, 0, k, L, fl, p.m, n); }); else f(x, 0, k, p.lin, fl, p.m); }); return; } f(x, 0, k, x.lin, fl); if (!trossos || fl || x.md !== 'avio' || x.l.t.pla) return;
        for (var u = x.lin.length - 1, clar = Math.min(.5, 1200 / Math.max(1, x.km || 0)), i = 0; i < u; i += 2) { var t = Math.min(1, (i + 1) / u / clar); f(x, 1, aclarit(k, .32 * (1 - t * t * (3 - 2 * t))), x.lin.slice(i, i + 3)); } });
      return { type: 'FeatureCollection', features: R }; };
    var dibuixa = function(){ var s = m.getSource('ruta'), av = function(x){ return x.md === 'avio'; }; if (!s) return; if (V && !V.fi) { s.setData(linies([])); m.getSource('terra').setData(linies([])); return; }   // mentre es fa la ruta només es veu el que ja s'ha fet (la capa «fet»)
      var F = !traca ? camins : traca.L.map(function(x){ return x.v >= 1 ? x.c : x.v > .01 && av(x.c) ? Object.assign({}, x.c, { lin: lloFins(x.c.lin, x.v) }) : null; }).filter(Boolean);
      s.setData(linies(F.filter(av), true, triat)); if (traca && traca.terra === F.length) return; if (traca) traca.terra = F.length; m.getSource('terra').setData(linies(F.filter(function(x){ return !av(x); }), true, triat)); };
    /* En obrir el mapa, la ruta es dibuixa sola: un trajecte darrere l'altre, per ordre, mentre la càmera s'hi acosta. Així es veu què va després de què, i en un parell de segons ja hi és tota */
    var traca = null, plega = function(){ if (!traca) return; cancelAnimationFrame(traca.raf); traca = null; dibuixa(); };
    var desplega = function(espera, ms){ plega(); if (camins.length < 2) return; var L = camins.slice().sort(function(a, b){ return a.n - b.n; }), W = L.map(function(c){ return c.md === 'avio' ? .5 + Math.min(1, Math.sqrt(c.km / 9000)) : .35; }), tot = W.reduce(function(a, x){ return a + x; }, 0), a = 0, t0 = 0, ant = 0;
      var jo = traca = { terra: -1, L: L.map(function(c, i){ var x = { c: c, a: a / tot, b: Math.min(1, (a + W[i] * 1.2) / tot), v: 0 }; a += W[i]; return x; }) }; dibuixa();
      var pas = function(ts){ if (traca !== jo) return; if (!viu() || !visible() || V) { plega(); return; } jo.raf = requestAnimationFrame(pas); t0 = t0 || ts; if (ts - t0 < espera || ts - ant < 30) return; ant = ts; var k = (ts - t0 - espera) / ms; if (k >= 1) { plega(); return; }
        jo.L.forEach(function(x){ var u = Math.max(0, Math.min(1, (k - x.a) / (x.b - x.a))); x.v = 1 - Math.pow(1 - u, 1.7); }); dibuixa(); };
      jo.raf = requestAnimationFrame(pas); };
    /* uns trajectes ben vius, amb les parades que uneixen, i la resta més fluixa (null = tot igual) */
    var esTriat = function(n){ return !triat || triat.indexOf(n) >= 0; };
    var destaca = function(n){ var T = n == null ? null : [].concat(n); if (String(T) === String(triat)) return; triat = T; dibuixa(); apaga(); };
    var apaga = function(){ var S = {}, k; if (triat) camins.forEach(function(c){ if (esTriat(c.n)) { S[c.A.casa ? '' : clau(c.A.p)] = 1; S[c.B.casa ? '' : clau(c.B.p)] = 1; } }); var fl = function(e, si){ e.classList.toggle('fluix', !!triat && !si); };
      vols.forEach(function(c){ c.T.forEach(function(t){ fl(t.el, esTriat(c.n)); }); }); for (k in llocs) fl(llocs[k].el, S[k]); for (k in grups) fl(grups[k].el, k.split('|').some(function(x){ return S[x]; })); for (k in escM) fl(escM[k].el, escM[k].L.some(function(x){ return esTriat(x.n); })); for (k in termM) fl(termM[k].el, termM[k].L.some(function(x){ return esTriat(x.c.n); })); if (nau) fl(nau, S['']); $$('.mp-e .mp-t i', el).forEach(function(x){ x.hidden = !esTriat(+x.dataset.n); }); };
    /* els que arriben a la parada i els que en surten */
    var delLloc = function(i){ var L = camins.filter(function(c){ return c.A.p && c.A.p.i === i || c.B.p && c.B.p.i === i; }).map(function(c){ return c.n; }); return L.length ? L : null; };
    /* passant-hi el ratolí ja destaca, sense haver de tocar res */
    var AMB_RATOLI = !!(window.matchMedia && matchMedia('(hover:hover)').matches), passa = function(T){ if (!V && caixa.hidden && !ara.volant) destaca(T); }, sobre = function(e, T){ if (!AMB_RATOLI) return; e.addEventListener('mouseenter', function(){ passa(T()); }); e.addEventListener('mouseleave', function(){ passa(null); }); };
    /* el trajecte que passa més a prop d'un punt de la pantalla */
    var camiProp = function(q, r){ var mil = null; camins.forEach(function(c){ var a = null; c.lin.forEach(function(p){ var b = tapat(p) ? null : m.project(p); if (a && b) { var x = b.x - a.x, y = b.y - a.y, t = Math.max(0, Math.min(1, ((q.x - a.x) * x + (q.y - a.y) * y) / (x * x + y * y || 1))), d = Math.hypot(a.x + x * t - q.x, a.y + y * t - q.y); if (d < r) { r = d; mil = c; } } a = b; }); }); return mil; };
    /* la fitxa d'un trajecte. Si no es veu sencer, el mapa s'allunya fins que hi cap. Passant d'un a l'altre amb les fletxes, s'hi acosta sempre (va) */
    var fitxaTram = function(c, va){ var l = c.l, av = c.md === 'avio', E = textEscales(l), nom = c.rol || (l.torn ? 'Tornada' : nomTipusO(l.t)), foc = caixa.contains(document.activeElement) && document.activeElement.dataset.mf; sel = null; tramVist = c;
      var pd = c.B.p, xd = pd && paradaIti(pd.i), dest = pd && llocs[clau(pd)] && galDe(pd.c).length ? pd.c : '', te = xd && (xd.H.length || xd.X.length || (xd.B || []).length);
      var quin = nom + (l.d0 != null ? ', ' + fdC(l.d0) : ''), passa2 = '<span class="mf-pas">' + (camins.length > 1 ? '<button data-mf="-1" aria-label="Trajecte anterior">‹</button>' : '') + '<i aria-label="' + esc('De ' + c.A.c + ' a ' + c.B.c) + '">' + ordreT(c) + '</i>' + (camins.length > 1 ? '<button data-mf="1" aria-label="Trajecte següent">›</button>' : '') + '</span>';
      obre('tram' + (dest ? ' amb-dest' : ''), (dest ? '<header class="mf-gf">' + galHtml(dest) + '<div class="mf-ti">' + passa2 + '<b>' + esc(nom === 'Tornada' ? 'Tornada a ' + nomCurt(c.B.c) : nom + ' a ' + nomCurt(c.B.c)) + '<small>' + (l.d0 != null ? esc(fdC(l.d0)) : '') + '</small></b></div><button class="mf-x" data-mf="x" aria-label="Tancar">✕</button></header>' : '<header class="mf-cap">' + passa2 + '<b>' + esc(quin) + '</b><button data-mf="x" aria-label="Tancar">✕</button></header>') +
        '<div class="mf-bv' + (av ? '' : ' m-' + c.md) + '" style="' + (av ? '--mc:' + c.col : '') + '">' + bitlletTram(l) + '</div><div class="mf-tf">' + (logoTram(l) ? '<i class="mf-tr" aria-hidden="true">' + icTram(l) + '</i>' : '') + '<small>' + punts([E ? E.charAt(0).toUpperCase() + E.slice(1) : av && directe(l) ? 'Vol directe' : '', [l.t.companyia, l.num].filter(Boolean).join(' '), (av || c.P && !c.prov && !c.sense) && c.km >= 1 ? kmC(c.km) : '', l.t.pla ? 'per reservar' : '']) + (c.sense ? '<em class="mf-fa">Aquí no hi ha via de tren. Pot ser un bus?</em>' : '') + '</small><button class="chipbtn" data-mi="' + esc(idTram(l)) + '">Obrir</button></div>' + (te ? estadaMf(xd, [], [], false, 'Un cop a ' + nomCurt(pd.c)) : ''), dest);
      caixa.style.setProperty('--c', c.col || COL_MODE[c.md] || TINTA); destaca(c.n); if (foc && caixa.querySelector('[data-mf="' + foc + '"]')) caixa.querySelector('[data-mf="' + foc + '"]').focus({ preventScroll: true });
      // si no es veu sencer (o es veu massa petit), el mapa s'hi posa
      var alt = caixa.offsetHeight + 24 + peuBarra(), W = cos.clientWidth, H = cos.clientHeight, x = petita() ? c.km > 4000 ? 66 : 56 : 84, dalt = petita() ? 94 : 56, Q = c.lin.map(function(p){ return tapat(p) ? null : m.project(p); }), be = Q.every(function(q){ return q && q.x > 26 && q.x < W - 26 && q.y > dalt - 14 && q.y < H - (petita() || q.x < 420 ? alt : 14); });
      if (be) { var X = Q.map(function(q){ return q.x; }), Y = Q.map(function(q){ return q.y; }); be = !va && Math.max(Math.max.apply(null, X) - Math.min.apply(null, X), Math.max.apply(null, Y) - Math.min.apply(null, Y)) > 70; }
      if (!be) { haMogut(); m.fitBounds(c.lin.reduce(function(b, p){ return b.extend(p); }, new ml.LngLatBounds()), { padding: alCostat() ? { top: dalt + 12, left: caixa.offsetWidth + 70, right: x, bottom: x } : { top: dalt + 12, left: x, right: x, bottom: Math.max(x, Math.min(alt + 14, H - dalt - 150)) }, maxZoom: 11, duration: quiet ? 0 : 900 }); }
      endreca(); };
    /* de quina parada a quina, amb els números del mapa: a la fitxa del trajecte. A l'etiqueta del mapa, només el dia */
    var ordreT = function(c){ var x = function(B){ return B.casa ? ICO_CASA : B.p.i + 1; }; return x(c.A) + '<i>→</i>' + x(c.B); };
    var etiqueta = function(c, nom){ return '<span class="mp-t" data-p="x">' + esc(nom) + '</span>'; };
    /* un avió a cada tros del vol, del color del vol, i el dia que surt aquell tros (amb una escala, el segon pot ser l'endemà). On va cadascun ho decideix ordena() */
    var treuVols = function(){ vols.forEach(function(c){ c.T.forEach(function(t){ t.mk.remove(); }); }); vols = []; };
    var posaAvions = function(c, T, E){ var dies = diesTrossos(c.l), totes = escalesDe(c.l); c.T = T.map(function(lin, i){ var e = document.createElement('button'), j = i ? totes.indexOf(E[i - 1].e) + 1 : 0, cia = aerTram(c.l, j), dia = dies[j], nom = dia != null ? curtDia(dia) : i ? '' : c.nom, tit = 'Vol' + (c.rol ? (c.rol === 'Anada' ? ' d’anada' : ' de tornada') : '') + ': ' + (i ? E[i - 1].e.c : c.l.o) + ' → ' + (E[i] ? E[i].e.c : c.l.de) + (dia != null ? ', ' + curtDia(dia) : ''); e.type = 'button'; e.className = 'mp mk-a' + (esTriat(c.n) ? '' : ' fluix'); e.title = tit; e.setAttribute('aria-label', tit);
        e.style.setProperty('--t', fosc(c.col)); e.innerHTML = '<span class="sil" data-avio="' + esc(cia) + '">' + icoAvio(c.col, 40, cia) + '</span>' + etiqueta(c, nom); e.style.visibility = 'hidden'; sobre(e, function(){ return c.n; });
        e.onclick = function(ev){ ev.stopPropagation(); if (V && !V.fi) pausa(); else if (!V) fitxaTram(c); };
        return { el: e, lin: lin, f: .5, N: Math.max(48, Math.min(160, Math.round(kms(lin[0], lin[lin.length - 1]) / 50))), mk: marca(e, enCami(lin, .5)) }; }); vols.push(c); };
    /* els altres mitjans, damunt de la seva línia */
    var posaVehicle = function(c){ c.T = (c.tr || [{ lin: c.cos, km: c.km, t: c.l.t.tipus, m: c.md }]).map(function(q){ var e = document.createElement('button'), tit = String(q.t || MODES[q.m].n).split('/')[0].trim() + ': ' + c.l.o + ' → ' + c.l.de + (c.l.d0 != null ? ', ' + curtDia(c.l.d0) : ''); e.type = 'button'; e.className = 'mp mk-v m-' + q.m + (esTriat(c.n) ? '' : ' fluix') + (c.l.t.pla ? ' pla' : ''); e.title = tit; e.setAttribute('aria-label', tit); e.innerHTML = vehMapa(q.t) + etiqueta(c, c.nom); e.style.visibility = 'hidden'; sobre(e, function(){ return c.n; });
      e.onclick = function(ev){ ev.stopPropagation(); if (V && !V.fi) pausa(); else if (!V) fitxaTram(c); };
      return { el: e, lin: q.lin, f: .5, v: 1, N: Math.max(48, Math.min(160, Math.round(q.km / 12))), mk: marca(e, enCami(q.lin, .5)) }; }); vols.push(c); };
    var mira = function(e, lin, f){ var a = m.project(enCami(lin, f - .07)), b = m.project(enCami(lin, f + .07)); if (Math.abs(b.x - a.x) > 3) e.classList.toggle('esq', b.x < a.x); };
    var gira = function(t){ if (t.v) { mira(t.el, t.lin, t.f); return; } var a = m.project(enCami(t.lin, t.f - .015)), b = m.project(enCami(t.lin, t.f + .015)); t.el.firstChild.firstChild.style.transform = 'rotate(' + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90).toFixed(1) + 'deg)'; };
    escolta('move', function(){ vols.forEach(function(c){ c.T.forEach(function(t){ if (t.el.style.visibility !== 'hidden') gira(t); }); }); });
    /* on només s'hi passa (cap nit, cap allotjament i res per fer-hi), el punt va a l'aeroport, l'estació o el port per on es passa, i no al mig de la ciutat */
    var alPas = function(){ var R = llocsRuta(), E = tramsEntre(R.map(function(x){ return x.r; })), fan = {}; llista('activitats').concat(plansDesp().map(function(x){ return x.desp || x; })).forEach(function(a){ if (a && a.ciutat) fan[clauFoto(a.ciutat)] = 1; });
      Object.keys(llocs).forEach(function(k){ var L = llocs[k], t = null, q = trobat[k] && trobat[k].p, ll; if (!q) return;
        if (!fan[clauFoto(L.c)] && L.G.every(function(p){ return !p.nt && !p.H.length; })) R.some(function(x, i){ if (!x.p || clau(x.p) !== k) return false; var a = i && E[i - 1], b = E[i], y = a && puntsDe(a).d || b && String(b.o || '').trim().toLowerCase() === k && puntsDe(b).o || null; if (y && kms(gir(y), q) < 120) t = y; return !!t; });
        L.term = t; ll = t ? gir(t) : q; if (kms(ll, L.ll) < .02) return; L.ll = ll; L.mk.setLngLat(ll); P.forEach(function(p, i){ if (clau(p) === k) LL[i] = ll; }); }); };
    var refer = function(){ alPas();
      var Q = llocsRuta(); if (traca) { cancelAnimationFrame(traca.raf); traca = null; } camins = []; treuVols();
      var E1 = {}, cerc = [], E0 = tramsEntre(Q.map(function(x){ return x.r; }));
      Q.slice(1).forEach(function(B, n){ var A = Q[n], l = E0[n], d = kms(A.ll, B.ll), cm = cami(l, A.ll, B.ll); if (!l) return;   // sense transport apuntat: no es dibuixa cap línia
        var md = modeDe(l.t.tipus), c = { n: n, A: A, B: B, l: l, md: md, lin: cm.lin, cos: cm.cos, km: cm.km, P: cm.P, prov: cm.prov, sense: cm.sense, X: cm.X, tr: cm.tr }; camins.push(c); c.nom = l.d0 != null ? curtDia(l.d0) : ''; if (md === 'avio') { c.col = B.casa === 2 && A.casa !== 1 ? VOL_TORNADA : VOL; c.rol = A.casa === 1 ? 'Anada' : B.casa === 2 ? 'Tornada' : ''; c.nom = c.nom || c.rol; }
        cm.E.forEach(function(x){ x.col = c.col; x.n = n; var k = pla(x.e.c); if (llocs[x.e.c.toLowerCase()]) return; (E1[k] = E1[k] || { c: x.e.c, ll: x.ll, L: [] }).L.push(x); });
        if (md === 'avio') { if (d >= 10) posaAvions(c, cm.T, cm.E); return; }
        if (c.P && !c.sense) recordaKm(l, c.km); if (c.P && d >= 3) posaVehicle(c); c.K = cm.C.map(function(q){ cerc.push(q); return q[3]; }); });
      posaEscales(E1); posaTermes();
      dibuixa(); compta();
      bPlay.hidden = Q.length < 2 || !!V; el.classList.toggle('amb-ruta', Q.length > 1);
      // el que encara no se sap per on passa: es busca, i surt tan bon punt se sap
      cerc.forEach(function(x){ buscaCami(x[0], x[1], x[2], function(){ if (viu()) camins.forEach(function(c){ if (c.K && c.K.indexOf(x[3]) >= 0) arriba(c); }); }); });
      };
    /* els quilòmetres són els mateixos que al Resum: kmViatge(). S'ha de cridar encara que falti algun lloc: és qui el busca, i en trobar-lo es torna a comptar */
    var compta = ara.compta = function(){ var st = $('#mg_st'), T = N.T || [], k = kmRod(kmViatge(T)); ara.km = kmPendent(T) ? 0 : k; if (st) st.innerHTML = '<b>' + plural(P.length, 'parada', 'parades') + '</b>' + (ara.km ? '<span>≈ ' + kmText(ara.km) + ' km</span>' : ''); };
    var arriba = function(c){ var r = cami(c.l, c.A.ll, c.B.ll); if (!r.P) return; c.P = r.P; c.lin = r.lin; c.cos = r.cos; c.km = r.km; c.prov = !!r.prov; c.sense = r.sense; if (!r.sense) recordaKm(c.l, r.km); c.tr = r.tr; c.X = r.X; if (c.T && c.T.length) c.T.forEach(function(t, i){ t.lin = r.tr && r.tr[i] ? r.tr[i].lin : r.cos; t.f = null; }); else if (r.km >= 3) posaVehicle(c);
      dibuixa(); compta(); if (V) return; if (!ara.mogut && !ara.volant && visible() && r.lin.some(function(p){ var q = m.project(p); return q.x < 4 || q.y < 4 || q.x > cos.clientWidth - 4 || q.y > cos.clientHeight - 4; })) enquadra(700); endreca(); };
    /* l'aeroport, l'estació o el port d'on se surt o on s'arriba, quan no és al costat de la parada: un punt petit amb el codi o el nom, que es veu en acostar-s'hi */
    var termM = {}, termVist = null, posaTermes = function(){ Object.keys(termM).forEach(function(k){ termM[k].mk.remove(); }); termM = {};
      camins.forEach(function(c){ ['o', 'd', 'c'].forEach(function(j){ var x = c.X && c.X[j], S = j === 'o' ? c.A : c.B, ll = gir(x); if (!x || kms(ll, S.ll) < .5) return; var k = x.k || ll[0].toFixed(3) + ',' + ll[1].toFixed(3); (termM[k] = termM[k] || { x: x, ll: ll, L: [] }).L.push({ c: c, j: j }); }); });
      Object.keys(termM).forEach(function(k){ var y = termM[k], b = document.createElement('button'), md = y.x.md; b.type = 'button'; b.className = 'mp mp-x m-' + md; b.title = y.x.n; b.setAttribute('aria-label', y.x.n); b.innerHTML = '<span>' + ico({ avio: 'flight', tren: 'train', vaixell: 'directions_boat' }[md] || 'directions_bus') + '</span><span class="mp-t" data-p="x">' + esc(y.x.k || y.x.n) + '</span>'; b.style.visibility = 'hidden'; sobre(b, function(){ return y.L.map(function(q){ return q.c.n; }); });
        b.onclick = function(e){ e.stopPropagation(); if (V) { pausa(); return; } fitxaTerme(y); }; y.el = b; y.mk = marca(b, y.ll); }); };
    var fitxaTerme = function(y){ var x = y.x; sel = null; destaca(y.L.map(function(q){ return q.c.n; }));
      fitxa('', x.n + (x.k ? ' (' + x.k + ')' : ''), y.L.map(function(q){ var l = q.c.l, o = q.j === 'o'; if (q.j === 'c') return linia(esc('Canvieu ' + deN(nomTipus(cbTipus(l, 'o')).toLowerCase()) + ' a ' + nomTipus(cbTipus(l, 'd')).toLowerCase()), punts([nomCurt(l.o) + ' → ' + nomCurt(l.de)]), idTram(l), false, l.d0); return linia(esc(o ? 'Sortiu cap a ' + nomCurt(l.de) : 'Arribeu ' + deN(nomCurt(l.o))), punts([o ? l.h0 : l.h1, [l.t.companyia, l.num].filter(Boolean).join(' ')]), idTram(l), false, o ? l.d0 : l.d1); }).join(''),
        '<a class="chipbtn" target="_blank" rel="noopener" href="' + mapaTerme(x) + '">' + icoGM() + 'Google Maps</a>' + (CREADOR ? '<button class="chipbtn" data-mf="punt">' + (x.fix ? 'Canviar on surt' : 'No és aquí?') + '</button>' : ''), false); termVist = y; endreca(); };
    /* un punt petit a cada escala. Tocant-lo surt de quin vol és i quanta estona hi sou */
    var posaEscales = function(E1){ Object.keys(escM).forEach(function(k){ escM[k].mk.remove(); }); escM = {};
      Object.keys(E1).forEach(function(k){ var x = E1[k], b = document.createElement('button'); b.type = 'button'; b.className = 'mp mp-e'; b.title = 'Escala a ' + x.c; b.setAttribute('aria-label', b.title); b.innerHTML = '<span></span><span class="mp-t" data-p="x">' + esc(x.c) + x.L.map(function(y){ var d = estonaEscala(y.e); return d ? '<i data-n="' + y.n + '" style="--t:' + (y.col || VOL) + '">' + d + '</i>' : ''; }).filter(function(h, i, A){ return A.indexOf(h) === i; }).join('') + '</span>'; b.style.visibility = 'hidden';
        b.onclick = function(e){ e.stopPropagation(); if (V) { pausa(); return; } sel = null; destaca(null); fitxa('', 'Escala a ' + x.c, x.L.map(function(y){ return linia((y.col ? '<i class="mf-pt" style="--t:' + y.col + '"></i>' : '') + esc(String(y.l.t.tipus || 'Vol').split('/')[0].trim() + ' a ' + (y.l.de || '?')), punts([[y.e.h0, y.e.h1].filter(Boolean).join(' – '), durEscala(y.e)]), idTram(y.l), false, y.l.d0); }).join(''), '', false); endreca(); };
        escM[k] = { el: b, ll: x.ll, L: x.L, mk: marca(b, x.ll) }; }); };
    var kmC = function(x){ return (x < 10 ? Math.round(x) : x < 100 ? Math.round(x / 5) * 5 : Math.round(x / 10) * 10).toLocaleString('ca-ES', { useGrouping: 'always' }) + ' km'; };
    var horaTram = function(l){ var h = [l.h0, l.h1].filter(Boolean).join(' – '); return h + (h && l.h1 && l.d1 > l.d0 ? ' (+' + (l.d1 - l.d0) + ')' : ''); };

    /* ---- veure la ruta: el viatge sencer, parada per parada ---- */
    var vehicle = null, nau = null, fets = [];
    var lc = function(la){ return Math.log(Math.cos(la * Math.PI / 180)) / Math.LN2; };   // al globus, amb el mateix zoom tot es veu més gran com més lluny de l'equador: es compensa
    var zoomDe = function(d){ var w = cos.clientWidth - 90, h = cos.clientHeight - (petita() ? 330 + peuBarra() : 230); return Math.log(Math.max(150, Math.min(w, h)) / Math.max(d, 1) * 40075 / 512) / Math.LN2; };   // el zoom perquè hi càpiguen d quilòmetres
    var suau = function(t){ return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, puja = function(a, b, t){ var x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
    var passos = function(){ var Q = llocsRuta(), S = [], E0 = tramsEntre(Q.map(function(x){ return x.r; }));
      Q.forEach(function(B){ var prop = Q.filter(function(x){ return x.ll !== B.ll && !x.casa; }).map(function(x){ return kms(x.ll, B.ll); }).sort(function(a, b){ return a - b; })[0] || 400; B.z = Math.max(B.casa ? 4.6 : 5.4, Math.min(8, zoomDe(prop * 2.4))); });
      Q.forEach(function(B, n){ var A = Q[n - 1];
        if (A) { var l = E0[n - 1], cm = cami(l, A.ll, B.ll), d = Math.max(kms(A.ll, B.ll), cm.E.length ? cm.km * .72 : 0), md = l ? modeDe(l.t.tipus) : ''; S.push({ t: 'va', n: n - 1, A: A, B: B, l: l, md: md, col: (camins.filter(function(c){ return c.n === n - 1; })[0] || {}).col, E: cm.E, f: forat[A.casa ? -1 : A.p.i], tr: cm.tr, lin: cm.lin, PL: cm.PL || (md && md !== 'avio' ? [{ m: md, lin: cm.lin }] : null), zm: Math.max(.9, Math.min(A.z, B.z, zoomDe(d * 1.25))), dur: Math.min(5200, 1500 + 700 * Math.log(1 + d / 300) / Math.LN2) }); }
        S.push({ t: 'hi', B: B, dur: B.casa ? 1700 : !quiet && galDe(B.c).length > 2 ? 4350 : 3000 }); });   // si hi ha foto de l'allotjament, el temps el posa entra()
      var g = 0; S.forEach(function(s){ s.g = g; if (s.t === 'hi' && s.B.casa !== 1) g++; }); return S; };
    var camera = function(ll, z){ m.jumpTo({ center: ll, zoom: z + lc(ll[1]), padding: { top: 40, bottom: petita() ? 230 + peuBarra() : Math.min(260, Math.round(cos.clientHeight * .52)), left: 0, right: 0 } }); };   // el lloc on s'és, per damunt de la fitxa
    var boto = function(a, t, ic){ return '<button type="button" data-mg="' + a + '" aria-label="' + t + '" title="' + t + '">' + ic + '</button>'; };
    var comenca = function(){ var S = passos(); if (S.length < 3) return; if (V) atura();
      if (!caixa.hidden) { caixa.hidden = true; sel = null; } Object.keys(grups).forEach(function(k){ grups[k].mk.remove(); }); grups = {}; fets = [];
      cercaLlits(); plega(); V = { S: S, i: 0, t: 0, p: false, u: 0 }; triat = null; dibuixa(); apaga(); el.classList.add('viatjant', 'amb-fitxa'); document.body.classList.add('mg-ob'); bPlay.hidden = bTot.hidden = true;
      Object.keys(llocs).forEach(function(k){ var L = llocs[k]; L.el.style.visibility = ''; L.el.classList.remove('vist', 'sel'); var t = L.el.querySelector('.mp-t'); if (t) t.dataset.p = 'b'; }); if (nau) nau.classList.remove('vist');
      var n = S[S.length - 1].g + (S[S.length - 1].B.casa === 1 ? 0 : 1), x = el.querySelector('.mg-viu') || document.createElement('div'); x.className = 'mg-viu'; x.innerHTML = '<div class="mg-seg" aria-hidden="true">' + S.filter(function(s){ return s.t === 'hi' && s.B.casa !== 1; }).map(function(){ return '<i><b></b></i>'; }).join('') + '</div><div>' + boto('pausa', 'Pausa', ICO_PAUSA) + boto('x', 'Sortir', '✕') + '</div>'; el.appendChild(x);
      x.onclick = function(e){ var b = e.target.closest('[data-mg]'); if (!b) return; if (b.dataset.mg === 'x') acaba(); else pausa(); };
      V.segs = Array.prototype.slice.call(x.querySelectorAll('.mg-seg b')); entra(); V.raf = requestAnimationFrame(tic); var pb = x.querySelector('[data-mg=pausa]'); if (pb) pb.focus({ preventScroll: true }); };
    bPlay.onclick = comenca;
    var pausa = function(si){ if (!V || V.fi) return; V.p = si === true ? true : !V.p; var b = el.querySelector('[data-mg=pausa]'); if (b) { b.innerHTML = V.p ? ICO_PLAY : ICO_PAUSA; b.setAttribute('aria-label', V.p ? 'Continuar' : 'Pausa'); b.title = V.p ? 'Continuar' : 'Pausa'; } el.classList.toggle('parat', V.p); };
    var atura = function(){ if (!V) return; cancelAnimationFrame(V.raf); V = null; if (vehicle) { vehicle.remove(); vehicle = null; } var s = m.getSource('fet'); if (s) s.setData(linies([])); fets = []; var x = el.querySelector('.mg-viu'); if (x) x.remove(); el.classList.remove('viatjant', 'parat'); estones(null); Object.keys(llocs).forEach(function(k){ llocs[k].el.classList.remove('vist', 'sel'); numera(llocs[k]); }); Object.keys(escM).forEach(function(k){ escM[k].el.classList.remove('vist'); }); if (nau) nau.classList.remove('vist'); vols.forEach(function(c){ c.T.forEach(function(t){ t.el.classList.remove('vist'); }); }); triat = null; dibuixa(); apaga(); };
    var acaba = function(){ atura(); m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); bPlay.hidden = false; ara.mogut = false; tanca(); enquadra(500); if (visible()) bPlay.focus({ preventScroll: true }); };
    var numera = function(L, i){ var e = L.el.querySelector('.mp-n'), t = numsParada(i == null ? L.G : L.G.filter(function(p){ return p.i <= i; })); if (e && e.textContent !== t) e.textContent = t; };   // un lloc on es passa dues vegades: fins que no s'hi torna, només el primer número
    var estones = function(n){ $$('.mp-e .mp-t i', el).forEach(function(x){ x.hidden = n != null && x.dataset.n !== String(n); }); };   // i de cada escala, només l'estona del vol que s'està fent
    var veu = function(B){ if (B.casa) { if (nau) nau.classList.add('vist'); return; } var L = llocs[clau(B.p)]; if (L) { L.el.classList.add('vist'); numera(L, B.p.i); } };
    /* què surt a la fitxa a cada pas */
    var entra = function(){ var s = V.S[V.i], B = s.B; Object.keys(llocs).forEach(function(k){ llocs[k].el.classList.toggle('sel', s.t === 'hi' && !B.casa && clau(B.p) === k); });
      if (s.t === 'hi') { veu(B); if (vehicle) { vehicle.remove(); vehicle = null; }
        if (B.casa) obre('viu', '<div class="mf-va"><i class="c">' + ICO_CASA + '</i><span><b>' + esc(B.c) + '</b><small>' + (B.casa === 1 ? 'Sortida' : 'Tornada a casa') + (B.n != null ? ', ' + fdC(B.n) : '') + '</small></span></div>', '');
        else { var F0 = fotosLlit(B.p); if (F0.length && !quiet) s.dur = MS_HOTEL * Math.max(2, Math.min(3, F0.length + galDe(B.c).length)); obre('viu', capParada(B.c, B.p.i + 1, true) + linia(esc(B.p.dies || ''), estada(B.p), '', false, B.p.de), B.c, F0); }
        return; }
      veu(s.A); estones(s.n); if (!B.casa) { galPrepara(B.c); fotosLlit(B.p).forEach(function(f){ var x = new Image(); x.referrerPolicy = 'no-referrer'; x.src = f.u; }); } (s.E || []).forEach(function(x){ var y = escM[pla(x.e.c)]; if (y) { y.el.style.visibility = ''; y.el.classList.add('vist'); y.el.querySelector('.mp-t').dataset.p = 'b'; } }); var l = s.l, f = s.f;
      if (l) { vehicle = marca(document.createElement('div'), s.A.ll); var e = vehicle.getElement(); e.classList.add('mg-v'); if (s.md === 'avio') e.innerHTML = '<span data-avio="' + esc(aerTram(l, 0)) + '">' + icoAvio(s.col || TINTA, 58, aerTram(l, 0)) + '</span>'; else { e.classList.add('mk-v', 'm-' + s.md); e.innerHTML = vehMapa(s.tr ? s.tr[0].t : l.t.tipus); mira(e, s.lin, .08); } }
      obre('viu', '<div class="mf-va">' + (l ? (s.md === 'avio' ? '<i class="mf-tr vol" style="--t:' + (s.col || TINTA) + '">' + icTram(l, ICO_VOL) + '</i>' : '<i class="mf-tr veh m-' + s.md + '">' + icTram(l) + '</i>') + '<span><b>' + esc(s.A.c) + ' → ' + esc(B.c) + '</b><small>' + punts([fdC(l.d0), horaTram(l), duraT(l), textEscales(l)]) + '</small></span>' : '<i class="fa">' + (f && f.nits ? f.nits : '?') + '</i><span><b>' + esc(s.A.c) + ' → ' + esc(B.c) + '</b><small>' + (f && f.nits ? punts([nitsT(f.nits) + ' per decidir', rangCurt(f.B[0].de, f.B[f.B.length - 1].a)]) : 'Falta el transport') + '</small></span>') + '</div>', ''); };
    var pinta = function(){ var s = V.S[V.i], t = Math.min(1, V.t / s.dur), ini = V.S.filter(function(x){ return x.g === s.g; }), tot = ini.reduce(function(a, x){ return a + x.dur; }, 0), fet = ini.reduce(function(a, x){ return a + (V.S.indexOf(x) < V.i ? x.dur : 0); }, 0) + V.t;
      V.segs.forEach(function(b, i){ b.style.transform = 'scaleX(' + (i < s.g ? 1 : i > s.g ? 0 : Math.min(1, fet / tot)) + ')'; });
      if (s.t === 'hi') { camera(s.B.ll, s.B.z + (quiet ? 0 : .22 * t)); return; }
      var x = quiet ? (t < .5 ? 0 : 1) : suau(t), p = enCami(s.lin, x), z0 = s.A.z + (quiet ? 0 : .22), z1 = s.B.z, alt = puja(0, .38, t) * (1 - puja(.62, 1, t));
      var c0 = s.lin[0], c1 = s.lin[s.lin.length - 1], u0 = 1 - puja(0, .25, x), u1 = puja(.75, 1, x), volta = function(q, r){ return q[0] + Math.round((r[0] - q[0]) / 360) * 360 - r[0]; };
      camera([p[0] + volta(s.A.ll, c0) * u0 + volta(s.B.ll, c1) * u1, p[1] + (s.A.ll[1] - c0[1]) * u0 + (s.B.ll[1] - c1[1]) * u1], (z0 + (z1 - z0) * x) * (1 - alt) + s.zm * alt); if (!s.l) return;
      if (vehicle) { if (s.tr) { var k2 = x < camiKm(s.tr[0].lin) / Math.max(.01, camiKm(s.tr[0].lin) + camiKm(s.tr[1].lin)) ? 0 : 1, ev = vehicle.getElement(); if ((ev._k || 0) !== k2) { ev._k = k2; ev.classList.remove('m-' + s.tr[1 - k2].m); ev.classList.add('m-' + s.tr[k2].m); ev.innerHTML = vehMapa(s.tr[k2].t); } } vehicle.setLngLat(p); if (s.md === 'avio') { var avio = vehicle.getElement().firstChild;
          if (s.E && s.E.length) {
            var cia = aerTram(s.l, 0), dist = llargs(s.lin);
            s.E.forEach(function(e){ if (x >= dist[e.punt]) cia = e.cia; });
            if (avio.dataset.avio !== cia) { avio.dataset.avio = cia; avio.innerHTML = icoAvio(s.col || TINTA, 58, cia); }
          }
          var a = m.project(enCami(s.lin, x - .01)), b = m.project(enCami(s.lin, x + .01)); avio.firstChild.style.transform = 'rotate(' + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90) + 'deg)'; } else mira(vehicle.getElement(), s.lin, x); }
      var src = m.getSource('fet'); if (src) src.setData(linies(fets.concat([fetFins(s, x)]))); };
    var fetFins = function(s, x){ return s.md === 'avio' ? { md: s.md, col: s.col, lin: x >= 1 ? s.lin : lloFins(s.lin, x) } : { md: s.md, P: x >= 1 ? s.PL : camiFins(s.PL, x) }; };
    var tic = function(ts){ if (!V || !viu()) return; var d = V.u ? Math.min(60, ts - V.u) : 16; V.u = ts; V.raf = requestAnimationFrame(tic); if (V.p || V.fi || document.hidden || !visible()) return;
      V.t += d; pinta(); if (V.t < V.S[V.i].dur) return; var s = V.S[V.i]; if (s.t === 'va' && s.l) fets.push(fetFins(s, 1)); V.t = 0; if (++V.i < V.S.length) entra(); else final(); };
    var salta = function(a){ if (!V || V.fi) return; var g = V.S[V.i].g, L = V.S.map(function(s, i){ return s.t === 'hi' && s.B.casa !== 1 ? i : -1; }).filter(function(i){ return i >= 0; }), j = Math.max(0, g + a); if (j >= L.length) { V.i = V.S.length; final(); return; }
      V.i = L[j]; V.t = 0; fets = V.S.slice(0, V.i).filter(function(s){ return s.t === 'va' && s.l; }).map(function(s){ return fetFins(s, 1); }); var src = m.getSource('fet'); if (src) src.setData(linies(fets)); Object.keys(llocs).forEach(function(k){ llocs[k].el.classList.remove('vist'); }); Object.keys(escM).forEach(function(k){ escM[k].el.classList.remove('vist'); }); V.S.slice(0, V.i).forEach(function(s){ veu(s.B); }); if (vehicle) { vehicle.remove(); vehicle = null; } entra(); pinta(); };
    /* i al final, tota la ruta */
    var final = function(){ V.fi = true; if (vehicle) { vehicle.remove(); vehicle = null; } V.segs.forEach(function(b){ b.style.transform = 'none'; }); var pb = el.querySelector('[data-mg=pausa]'); if (pb) pb.hidden = true; var r = rang(), xf = function(n, t){ return '<span><b>' + n + '</b><small>' + t + '</small></span>'; };
      estones(null); Object.keys(llocs).forEach(function(k){ llocs[k].el.classList.add('vist'); llocs[k].el.classList.remove('sel'); numera(llocs[k]); }); if (nau) nau.classList.add('vist'); triat = null; dibuixa(); apaga(); vols.forEach(function(c){ c.T.forEach(function(t){ t.el.classList.add('vist'); }); }); var sf = m.getSource('fet'); if (sf) sf.setData(linies([]));
      obre('viu', '<div class="mf-fi"><b>' + esc((D.config && D.config.nom) || 'El viatge') + '</b><div>' + (r ? xf(r[1] - r[0] + 1, 'dies') : '') + xf(P.length, P.length === 1 ? 'parada' : 'parades') + (ara.km ? xf('≈ ' + kmText(ara.km), 'km') : '') + '</div></div><div class="mf-peu"><button class="btn sec" data-mf="torna">Tornar-la a veure</button><button class="btn pri" data-mf="x">Fet</button></div>', '');
      var b = vista(true); if (b) { m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); m.fitBounds(b, { padding: petita() ? { top: 70, bottom: 230 + peuBarra(), left: 34, right: 34 } : { top: 90, bottom: 130, left: 90, right: 90 }, maxZoom: 8, duration: quiet ? 0 : 1800 }); } };

    /* Com es dibuixa cada mitjà, amb els signes dels mapes de sempre: la carretera, una línia; el tren, la via blanca i fosca; el vaixell, una ratlla blava discontínua damunt d'un riu clar (així també es veu que va per l'aigua de lluny, quan el mapa encara no dibuixa el riu); d'allà a l'allotjament, a punts. L'avió, en arc i del color del vol, amb una mica d'ombra a sota.
       El que encara és per reservar, més fluix, i els vols, ratllats */
    var capes = function(){ if (m.getSource('ruta')) return; var aigua = m.getLayer('water') && m.getPaintProperty('water', 'fill-color') || '#B5D8E4';
      var cap = { 'line-cap': 'round', 'line-join': 'round' }, junta = { 'line-join': 'round' }, detall = ['step', ['zoom'], 0, 5, 1, 7, 2, 9, 3, 11, 4, 13, 5], f = function(md){ return ['all', ['==', ['get', 's'], 0], ['==', ['get', 'm'], md]]; }, op = function(x){ return ['case', ['==', ['get', 'f'], 1], .2 * x, ['==', ['get', 'p'], 1], .5 * x, x]; }, alt = function(x){ return ['interpolate', ['linear'], ['zoom'], 9, x, 12, ['*', .35, x]]; }, fil = function(a, b){ return ['interpolate', ['linear'], ['zoom'], 1, a, 5, b]; }, gruix = function(a, b, c){ return ['interpolate', ['linear'], ['zoom'], 4, a, 9, b, 14, c]; };
      ['terra', 'ruta', 'fet'].forEach(function(src){ m.addSource(src, { type: 'geojson', data: linies([]), tolerance: src === 'fet' ? .3 : .12 }); });
      ['terra', 'ruta', 'fet'].forEach(function(src){ var g = src === 'fet' ? 1.15 : 1, capa = function(id, filtre, lay, paint){ m.addLayer({ id: src + '-' + id, type: 'line', source: src, filter: src === 'terra' ? ['all', ['==', ['get', 'z'], detall], filtre] : filtre, layout: lay, paint: paint }); };   // a cada zoom, el seu dibuix
        if (src !== 'ruta') {
          capa('riu', f('vaixell'), cap, { 'line-color': aigua, 'line-width': gruix(8 * g, 9 * g, 6), 'line-opacity': op(1) });
          capa('peu', f('peu'), cap, { 'line-color': '#66738A', 'line-width': gruix(2.2 * g, 2.6 * g, 3.4), 'line-dasharray': [.01, 1.9], 'line-opacity': op(1) });
          capa('vora', ['in', ['get', 'm'], ['literal', ['carretera', 'tren']]], cap, { 'line-color': '#fff', 'line-width': gruix(5.6 * g, 6.6 * g, 8.6), 'line-opacity': op(.95) });
          capa('carretera', f('carretera'), cap, { 'line-color': TERRA, 'line-width': gruix(2.7 * g, 3.5 * g, 5.2), 'line-opacity': op(1) });
          capa('tren', f('tren'), junta, { 'line-color': TERRA, 'line-width': gruix(3.4 * g, 4.2 * g, 5.4), 'line-opacity': op(1) });
          capa('tren-v', f('tren'), junta, { 'line-color': '#fff', 'line-width': gruix(1.5 * g, 1.9 * g, 2.6), 'line-dasharray': [2.7, 2.7], 'line-opacity': op(1) });
          capa('vaixell', f('vaixell'), junta, { 'line-color': MAR, 'line-width': gruix(2.3 * g, 2.7 * g, 3.4), 'line-dasharray': [2.6, 1.5], 'line-opacity': op(1) }); if (src === 'terra') return; }
        // els vols: una línia fina amb la vora blanca i, a sota, l'ombra que fa a terra. Quan ja s'és a peu de carrer, més fluixos: allà el que compta són els camins
        if (src === 'ruta') capa('ombra', ['all', f('avio'), ['==', ['get', 'f'], 0]], cap, { 'line-color': TINTA, 'line-width': 6, 'line-blur': 6, 'line-opacity': alt(.2), 'line-translate': [0, 9] });
        capa(src === 'fet' ? 'vora-a' : 'vora', f('avio'), cap, { 'line-color': '#fff', 'line-width': src === 'fet' ? 7 : fil(4.6, 5.8), 'line-opacity': alt(op(.92)) });
        if (src === 'fet') { capa('avio', f('avio'), cap, { 'line-color': ['get', 'k'], 'line-width': 3.8 }); return; }
        capa('avio-f', ['all', f('avio'), ['==', ['get', 'f'], 1]], cap, { 'line-color': ['get', 'k'], 'line-width': fil(2.2, 2.6), 'line-opacity': .24 });
        capa('avio-p', ['all', f('avio'), ['==', ['get', 'f'], 0], ['==', ['get', 'p'], 1]], junta, { 'line-color': ['get', 'k'], 'line-width': fil(2.2, 2.6), 'line-dasharray': [2.4, 1.7], 'line-opacity': alt(1) });
        capa('avio', ['==', ['get', 's'], 1], cap, { 'line-color': ['get', 'k'], 'line-width': fil(2.4, 3.1), 'line-opacity': alt(1) }); }); };
    var posaCasa = function(){ nau = document.createElement('div'); nau.className = 'mp casa'; nau.title = casa.c; nau.innerHTML = '<span class="mp-n">' + ICO_CASA + '</span><span class="mp-t" data-p="b">' + esc(casa.c) + '</span>'; marca(nau, casa.ll); };
    /* els altres hotels, al seu lloc exacte (si l'adreça es troba prop de la ciutat) */
    var posaHotels = function(){ P.forEach(function(p, i){ if (!LL[i]) return; p.H.forEach(function(a){ if (a.pla) return;
      var fx = a.adreca && llocDe('@' + a.adreca), aqui = [LL[i][1], LL[i][0]];
      (fx ? Promise.resolve([[fx.lat, fx.lon]]) : a.adreca ? geocodificaAdreca(a.adreca, aqui) : geocodifica(a.nom + ', ' + a.ciutat)).then(function(C){ var ll = triaLloc(C, aqui, fx ? 400 : 80); if (!ll || !viu() || km(ll, aqui) < .3) return;
        var d = punt('mp-h', '', '', (a.nom || 'Allotjament') + ', ' + a.ciutat, function(){ sel = null; fitxa('', a.nom || 'Allotjament', linia(rangCurt(dn(a.entrada), dn(a.sortida)) || 'Sense data', punts([nitsT(Math.max(0, dn(a.sortida) - dn(a.entrada))), a.ciutat]), cardId('A', a.id)), a.adreca ? maps(a.adreca) : '', false); endreca(); });
        d.style.visibility = 'hidden'; hotels.push(marca(d, [ll[1], ll[0]])); endreca(); }); }); }); };
    /* els plans apuntats (un temple, una platja…): surten quan ja s'és a prop */
    var posaPlans = function(){ llista('activitats').forEach(function(o){ if (!o.pla || o.lat == null) return; var T = FER_T[o.tip] || FER_T.altres, b = document.createElement('button'); b.type = 'button'; b.className = 'mp mp-p'; b.title = o.nom; b.setAttribute('aria-label', o.nom); b.innerHTML = '<span style="color:' + T[3] + '">' + icE(T[0]) + '</span>'; b.style.visibility = 'hidden';
      b.onclick = function(e){ e.stopPropagation(); if (V) { pausa(); return; } sel = null; fitxa('', o.nom, linia(esc(fdC(dn(o.data))), punts([horesAct(o), o.dur, o.est === 0 ? 'gratis' : o.est ? aprox(Math.max(1, o.est)) : '']), cardId('X', o.id), false, dn(o.data)), '<a class="chipbtn" target="_blank" rel="noopener" href="' + esc(ferMaps(o.nom, o.ciutat || '')) + '">Google Maps</a>', false); endreca(); };
      var k = marca(b, [o.lon, o.lat]); k.pla = 1; hotels.push(k); }); };
    /* el que encara no se sap on és: es busca d'un en un (el servei només en deixa fer una per segon), sense moure el mapa fins que ja hi són tots */
    var cerca = function(){ var fora = false, vist = {}, L = P.filter(function(p){ var k = clau(p), t = trobat[k]; if (vist[k] || (t && !t.cal)) return false; vist[k] = 1; return true; });
      return L.reduce(function(cad, p){ return cad.then(function(){ if (!viu()) return; var k = clau(p), man = llocDe(p.c), H = p.H.filter(function(h){ return h.adreca; })[0], ref = man ? [man.lat, man.lon] : refDe(p.i);
          return (H ? geocodificaAdreca(H.adreca, ref) : Promise.resolve([])).then(function(C1){ var ll = triaLloc(C1, ref, man ? 80 : 5000); if (ll) return { ll: ll, h: H }; if (trobat[k]) return null;
            return geocodifica(p.c).then(function(C){ var x = triaLloc(C, ref); return x && { ll: x }; }); })
          .then(function(r){ if (!r || !viu()) return; var q = [r.ll[1], r.ll[0]], nou = !trobat[k]; r.p = q; trobat[k] = r; P.forEach(function(o, i){ if (clau(o) === k) LL[i] = q; });
            if (nou) posa(p.c, q, false, r.h); else { llocs[k].ll = q; llocs[k].fix = false; llocs[k].hotel = r.h; llocs[k].mk.setLngLat(q); }
            if (nou) fora = true; refer(); posaFotos(); ordena(); }); }); }, Promise.resolve())
      .then(function(){ if (!viu() || !casa || casa.ll) return; return geocodifica(casa.c).then(function(C){ if (!C.length || !viu()) return; casa.ll = [C[0][1], C[0][0]]; posaCasa(); refer(); fora = true; }); })
      .then(function(){ if (!viu()) return; var F = []; trams().forEach(function(l){ escalesDe(l).forEach(function(e){ if (!llocDe(e.c) && !geo(e.c) && F.indexOf(e.c) < 0) F.push(e.c); }); });
        return F.reduce(function(c, n){ return c.then(function(){ return viu() ? geocodifica(n) : null; }); }, Promise.resolve()).then(function(){ if (F.length && viu()) { refer(); ordena(); } }); })
      .then(function(){ if (!viu()) return; if (fora) cercaPunts(trams(), puntsNous); noRepetir(); if (fora) { enquadra(cegues ? 1 : 700); ordena(); } posaHotels(); setTimeout(cercaFotos, 2500); }); };
    /* les fotos de cada parada, d'una en una i sense pressa: així ja hi són quan es toca */
    var cercaFotos = function(){ galCerca(Object.keys(llocs).map(function(k){ return llocs[k]; }).sort(function(a, b){ return a.G[0].i - b.G[0].i; }).map(function(L){ return { c: L.c, P: trobat[L.k] ? [trobat[L.k].p[1], trobat[L.k].p[0]] : [L.ll[1], L.ll[0]] }; }), viu); if (!(navigator.connection && navigator.connection.saveData)) setTimeout(function(){ if (viu() && visible()) cercaLlits(); }, 6000); };
    ara.neteja = function(){ atura(); clearTimeout(tFit); clearTimeout(tEnd); clearTimeout(tZum); sents.forEach(function(x){ m.off(x[0], x[1]); }); Object.keys(llocs).forEach(function(k){ llocs[k].mk.remove(); }); Object.keys(grups).forEach(function(k){ grups[k].mk.remove(); });
      treuVols(); m.getCanvas().style.cursor = ''; Object.keys(escM).forEach(function(k){ escM[k].mk.remove(); }); Object.keys(termM).forEach(function(k){ termM[k].mk.remove(); }); hotels.forEach(function(h){ h.remove(); }); if (nau) nau.remove(); m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); };
    ara.refes = function(){ refer(); if (triat) { destaca(null); if (termVist || tramVist) tanca(); } ordena(); }; ara.enRuta = function(){ return !!V; };
    ara.obre = function(i){ if (P[i]) tria(clau(P[i]), i, true); };
    ara.torna = function(i){ midaMapa(); if (V) acaba(); clearTimeout(tFit); m.stop(); tanca(); m.resize(); ara.mogut = false; bTot.hidden = true; var b = vista();
      if (quiet || !b) { enquadra(); if (i != null) ara.obre(i); } else { m.jumpTo(deLluny(b)); surten(); acosta(i, true); } m.redraw(); ordena(); };
    /* l'entrada: del món a la ruta (o a la parada «i», si se n'ha demanat una). Comença quan ja es veu el mapa (o al cap d'un segon, si la connexió és lenta). Els noms surten en arribar-hi */
    var nEntrada = 0, tEnt = null, cegues = false, surten = function(){ clearTimeout(tEnt); el.classList.remove('entra'); void el.offsetWidth; el.classList.add('entra'); tEnt = setTimeout(function(){ el.classList.remove('entra'); }, 1400); };
    var acosta = function(i, ja){ var jo = ++nEntrada, fet = false, fi = function(){ if (jo !== nEntrada || !ara.volant) return; ara.volant = false; el.classList.remove('vola'); if (ara.mida) { ara.mida = 0; if (viu() && visible()) enquadra(); } denou(); ara.enlaira = !quiet; endreca(); };
      ara.volant = true;
      var va = function(){ if (fet || jo !== nEntrada) return; fet = true; if (!viu() || !visible() || ara.mogut || V) { fi(); return; }
          if (i != null && P[i] && llocs[clau(P[i])]) tria(clau(P[i]), i, true, 1900); else { enquadra(1); desplega(450, 1500); } setTimeout(function(){ if (jo === nEntrada) m.once('moveend', fi); }, 90); };
      if (i == null && camins.length > 1) { traca = { L: [], terra: -1 }; dibuixa(); setTimeout(function(){ if (traca && !traca.raf) plega(); }, 3000); }   // fins que no comença, no es veu cap línia
      el.classList.add('vola'); if (ja) setTimeout(va, 160); else { m.once('load', va); setTimeout(va, 1100); } setTimeout(fi, 4500); };
    /* tot el que ja se sap surt de cop i al seu lloc; només el primer cop hi entren d'un en un */
    var comenca0 = function(){ if (!viu()) return; capes(); ara.llest = true; var b1 = vista(), i = MAPA_OBRE; MAPA_OBRE = null; if (!b1) { intro = false; cegues = true; } if (intro) { surten(); if (!nouMapa) { ara.mogut = false; bTot.hidden = true; m.jumpTo(deLluny(b1)); } }
      P.forEach(function(p){ var k = clau(p), t = trobat[k]; if (t && !llocs[k]) posa(p.c, t.p, !!t.fix, t.h); }); if (casa && casa.ll) posaCasa(); posaPlans();
      refer(); if (intro) acosta(i, !nouMapa); else if (ara.volant) acosta(i, true);   // ha arribat alguna cosa nova del servidor a mig camí: continua des d'on era
      else if (i == null) enquadra(nouMapa || !vell || vell.on === ara.on ? 0 : 600); ordena(); noRepetir(); posaFotos(); if (!intro && i != null) ara.obre(i);
      cerca(); };
    if (fons.llest) comenca0(); else escolta('style.load', comenca0);
  }).catch(function(e){ if (!viu()) return; MON = null; if (window.console) console.error(e); var c = el.querySelector('.mg-m'); if (c) c.innerHTML = '<p class="hint">' + esc(/^No s’ha/.test(e.message) ? e.message : 'No s’ha pogut obrir el mapa en aquest dispositiu.') + '</p>'; });
}
/* tocar «Mapa» quan ja s'hi és torna a ensenyar tota la ruta */
document.addEventListener('click', function(e){ if (TAB !== 'mapa' || !e.target.closest || !e.target.closest('.tabs [data-tab="mapa"]')) return; var t = $('.mg-tot'); if (t && !t.hidden) t.click(); }, true);

/* si la web s'obre pel mapa, la llibreria i l'estil es comencen a baixar de seguida, mentre s'obre el viatge; si no, al cap d'una estona, perquè en anar-hi ja hi sigui */
if (!(navigator.connection && navigator.connection.saveData)) setTimeout(function(){ carregarMapLibre().catch(function(){}); estilMapa().catch(function(){}); }, pestInicial() === 'mapa' && !/[?&]deutes\b/.test(location.search) ? 0 : 5000);

/* =================== D'ON SURT EXACTAMENT CADA TRAJECTE ===================
   Un vol surt de l'aeroport i no del mig de la ciutat; un tren, de l'estació; un vaixell, del port. Al mapa, cada trajecte comença i acaba allà.
   Per saber on és, per ordre:
     · on ha dit el propietari, des del mapa («No és aquí?»)
     · el bitllet que s'ha llegit (el codi de l'aeroport) o el que s'ha posat a «D'on surt» i «On arriba»
     · dels vols, el número: adsbdb.com, que és obert i sense registre, diu de quin aeroport surt i a quin arriba. Només se li diu el número («SV228»)
     · l'aeroport de la ciutat. Si en té més d'un, el que fa servir aquella companyia o, si no se sap, el principal (js/aeroports.js)
     · dels trens i els vaixells, l'estació o el port que es diu com el lloc (OpenStreetMap)
   Si no hi ha manera de saber-ho (sobretot amb els busos), res: el trajecte surt de l'allotjament o de la ciutat.
   El que es troba es recorda en aquest dispositiu */
var PUNTS = (function(){ try { return JSON.parse(localStorage.getItem('vw-punts') || '{}') || {}; } catch (e) { return {}; } })(), PUNTS_VA = {}, PUNTS_KO = {}, AEROP = null, AEROP_Q = null, PT_DIA = Math.floor(Date.now() / 864e5);
function desaPunts(){ var K = Object.keys(PUNTS); if (K.length > 400) K.slice(0, K.length - 400).forEach(function(k){ delete PUNTS[k]; }); try { localStorage.setItem('vw-punts', JSON.stringify(PUNTS)); } catch (e) { } }

/* ---------- els aeroports ---------- */
function llegeixAerop(){ if (AEROP || !window.AEROP_T) return AEROP; AEROP = {}; AEROP_T.split('|').forEach(function(x){ var m = /^(...)(-?\d+),(-?\d+)([*,])(.*)$/.exec(x); if (m) AEROP[m[1]] = [m[2] / 1000, m[3] / 1000, m[4] === '*', m[5]]; }); return AEROP; }
function baixaAerop(){ if (llegeixAerop()) return Promise.resolve(); if (!AEROP_Q) AEROP_Q = posaScript('js/aeroports.js').then(llegeixAerop, function(e){ AEROP_Q = null; throw e; }); return AEROP_Q; }
/* [latitud, longitud, nom] d'un aeroport pel codi; null si encara no se sap */
function aerop(k){ var x = AEROP && AEROP[k]; if (x) return [x[0], x[1], x[3]]; return PUNTS['a|' + k] || null; }
/* de les ciutats amb uns quants aeroports, el principal i els que fan servir algunes companyies */
var AER_CIU = { LON: 'LHR FR=STN U2=LGW W6=LTN BY=LGW LS=STN VY=LGW B0=LGW', PAR: 'CDG FR=BVA W6=BVA VY=ORY TO=ORY HV=ORY UX=ORY TP=ORY V7=ORY SS=ORY BF=ORY TX=ORY', ROM: 'FCO FR=CIA', MIL: 'MXP FR=BGY AZ=LIN VY=LIN W6=MXP', STO: 'ARN', TCI: 'TFS NT=TFN IB=TFN I2=TFN VY=TFN UX=TFN', REK: 'KEF', JKT: 'CGK', TYO: 'NRT NH=HND JL=HND BA=HND AF=HND LH=HND IB=NRT', OSA: 'KIX', SPK: 'CTS', SEL: 'ICN', BJS: 'PEK CZ=PKX MU=PKX', SHA: 'PVG', NYC: 'JFK UA=EWR', WAS: 'IAD', ORL: 'MCO', CHI: 'ORD WN=MDW', YTO: 'YYZ PD=YTZ', YMQ: 'YUL', BUE: 'EZE', RIO: 'GIG', SAO: 'GRU', BKK: 'BKK FD=DMK XJ=DMK DD=DMK SL=DMK', KUL: 'KUL FY=SZB', IST: 'IST PC=SAW VF=SAW', HOU: 'IAH WN=HOU', DFW: 'DFW WN=DAL', CTU: 'CTU', BRU: 'BRU FR=CRL', DXB: 'DXB' };
function aerCompanyia(cv, cia){ var x = AER_CIU[cv]; if (!x) return cv; var m = cia && new RegExp(' ' + cia + '=(...)').exec(x); return m ? m[1] : x.slice(0, 3); }
/* l'aeroport d'una ciutat: el seu o, si no en té cap de conegut, el que hi ha més a prop (val més un de gros una mica lluny que un camp d'aviació) */
function aerCiutat(c, cia){ var ll = puntRuta(c), s = String(c || ''), m = /\(([A-Z]{3})\)/.exec(s) || /^([A-Z]{3})$/.exec(s.trim()), p; if (m && (p = aerop(m[1])) && (!ll || km(ll, p) < 300)) return m[1];
  var cv = aerCompanyia(codiVol(c), cia); if (cv && (p = aerop(cv)) && (!ll || km(ll, p) < 200)) return cv; if (!ll) return ''; var q = 'c|' + ll[0].toFixed(1) + ',' + ll[1].toFixed(1); if (PUNTS[q] || !AEROP) return PUNTS[q] || '';
  var b = '', d0 = 1e9; Object.keys(AEROP).forEach(function(k){ var x = AEROP[k]; if (Math.abs(x[0] - ll[0]) > 1.4) return; var d = km(ll, x); if (d > 130) return; d *= x[2] ? .55 : 1; if (d < d0) { d0 = d; b = k; } }); if (b) PUNTS[q] = b; return b; }
/* els números d'un vol, un per tros: «SV228 + SV856» */
function numsVol(l){ var t = String(l.num || '').toUpperCase(), R = [], m, r = /(?:^|[^A-Z0-9])([A-Z]{2}|[A-Z]\d|\d[A-Z]|[A-Z]{3})[ -]?0{0,2}(\d{1,4})(?![A-Z0-9])/g; while ((m = r.exec(t))) { R.push(m[1] + m[2]); r.lastIndex = m.index + m[0].length; }
  if (!R.length && /\d/.test(t)) { var c = aerTram(l); if (c) R = (t.match(/\b\d{1,4}\b/g) || []).map(function(n){ return c + +n; }); } return R.slice(0, 7); }
function llocsVol(l){ return [l.o].concat(escalesDe(l).map(function(e){ return e.c; }), [l.de]); }
/* dels números, quin aeroport és cada lloc. Només val si és a prop d'on diu el viatge: un número pot haver canviat de ruta */
function aerDelNum(l){ var S = llocsVol(l), N = numsVol(l), out = [], prop = function(k, i){ var p = k && aerop(k), ll = puntRuta(S[i]); return !!(p && ll && km(p, ll) < 140); }, posa = function(i, k){ if (!out[i]) out[i] = k; };
  N.forEach(function(n, x){ var r = PUNTS['n|' + n], i, j; if (!r || !r[0]) return; if (N.length === S.length - 1) { if (prop(r[0], x)) posa(x, r[0]); if (prop(r[1], x + 1)) posa(x + 1, r[1]); return; }
    for (i = 0; i < S.length - 1; i++) for (j = S.length - 1; j > i; j--) if (prop(r[0], i) && prop(r[1], j)) { posa(i, r[0]); posa(j, r[1]); return; }
    if (prop(r[0], 0)) posa(0, r[0]); if (prop(r[1], S.length - 1)) posa(S.length - 1, r[1]); }); return out; }
function nomAerop(k, c){ var p = aerop(k); return p && p[2] ? 'Aeroport ' + p[2] : 'Aeroport ' + deN(nomCurt(c)); }

/* ---------- les estacions i els ports ---------- */
/* ciutats on els trens de llarg recorregut surten d'una estació que no es diu com la ciutat */
var EST_FIX = { 'ho chi minh': [10.7823, 106.677, 'Saigon'], saigon: [10.7823, 106.677, 'Saigon'], 'kuala lumpur': [3.1343, 101.6865, 'KL Sentral'], bangkok: [13.8037, 100.5405, 'Krung Thep Aphiwat'], barcelona: [41.3791, 2.1401, 'Barcelona-Sants'], sevilla: [37.3919, -5.9755, 'Sevilla-Santa Justa'], zaragoza: [41.6587, -.9113, 'Zaragoza-Delicias'], roma: [41.901, 12.5018, 'Roma Termini'], rome: [41.901, 12.5018, 'Roma Termini'], milano: [45.4862, 9.2044, 'Milano Centrale'], milan: [45.4862, 9.2044, 'Milano Centrale'], mila: [45.4862, 9.2044, 'Milano Centrale'], venezia: [45.4411, 12.321, 'Venezia Santa Lucia'], venice: [45.4411, 12.321, 'Venezia Santa Lucia'], venecia: [45.4411, 12.321, 'Venezia Santa Lucia'], firenze: [43.7765, 11.248, 'Firenze Santa Maria Novella'], florence: [43.7765, 11.248, 'Firenze Santa Maria Novella'], florencia: [43.7765, 11.248, 'Firenze Santa Maria Novella'], napoli: [40.853, 14.2723, 'Napoli Centrale'], naples: [40.853, 14.2723, 'Napoli Centrale'], napols: [40.853, 14.2723, 'Napoli Centrale'], napoles: [40.853, 14.2723, 'Napoli Centrale'] };
var PT_TAG = { tren: 'railway:station', bus: 'amenity:bus_station', transfer: 'amenity:bus_station', vaixell: 'amenity:ferry_terminal' }, PT_NOM = { tren: 'Estació', bus: 'Estació de bus', transfer: 'Punt de recollida', vaixell: 'Port' };
var PT_BUIDES = /\b(railway|train|rail|bus|coach|main|central|centraal|centrale|hauptbahnhof|hbf|bahnhof|station|stn|estacio|estacion|stazione|gare|routiere|ga|ben|xe|cang|stasiun|terminal|terminus|ferry|ferri|pier|port|porto|puerto|pelabuhan|harbou?r|jetty|dock|moll|muelle|marina|office|oficina|city|ciutat|ciudad|sta|de|del|dels|di|the|of|to|at|la|el|a|fast|boats?|speedboat|international|internacional)\b/g;
function nucliPt(t){ return pla(t).replace(/[^a-z0-9]+/g, ' ').replace(PT_BUIDES, ' ').replace(/ +/g, ''); }
function parPt(t){ return pla(t).replace(/[^a-z0-9]+/g, ' ').replace(PT_BUIDES, ' ').split(' ').filter(function(w){ return w.length > 2; }); }
function nomsLloc(c){ var L = llocDe(c) || {}; return [nomCurt(c), String(c || '').split(/[,(\/]/)[0], L.en, String(L.nom || '').split(',')[0]].filter(Boolean).map(nucliPt).filter(function(x, i, A){ return x.length > 2 && A.indexOf(x) === i; }); }
/* Photon, només estacions, ports… (tag), i a prop d'on toca */
function cercaTag(q, ll, tag){ return cercaPhoton(q, { lat: ll[0], lon: ll[1] }, tag).then(function(R){ return R.map(function(x){ return { ll: [x.lat, x.lon], n: x.nom, d: km(ll, [x.lat, x.lon]) }; }); }); }
/* l'estació o el port que es diu com el lloc. Si n'hi ha uns quants que no són al mateix lloc, no se sap quin és */
function cercaPropia(c, ll, g){ var N = nomsLloc(c); return cercaTag(nomCurt(c), ll, PT_TAG[g]).then(function(R){ R = R.filter(function(x){ return x.d < 30 && N.indexOf(nucliPt(x.n)) >= 0; }); if (!R.length) return null;
    R.sort(function(a, b){ return /central|hbf|hauptbahnhof|centraal/i.test(b.n) - /central|hbf|hauptbahnhof|centraal/i.test(a.n) || a.d - b.d; }); return R.every(function(x){ return km(x.ll, R[0].ll) < 2; }) || g === 'tren' ? R[0] : null; }); }
/* el que hi ha escrit a «D'on surt»: primer entre les estacions i els ports, després on sigui i, si no, com una adreça. Ha de ser a prop i dir-se semblant */
function cercaEscrit(t, c, ll, g){ var W = parPt(t).concat([nucliPt(t)]), mx = g === 'vaixell' ? 90 : 60, tria = function(R){ return R.filter(function(x){ return x.d < mx && W.some(function(w){ return w && pla(x.n).replace(/[^a-z0-9]/g, '').indexOf(w) >= 0; }); })[0] || null; }, cu = nomCurt(c), net = String(t).split(/[,;(\n]/)[0].trim(), amb = pla(t).indexOf(pla(cu)) >= 0 ? net : net + ' ' + cu;
  return (PT_TAG[g] ? cercaTag(net, ll, PT_TAG[g]).then(tria) : Promise.resolve(null)).then(function(r){ return r || cercaTag(amb, ll).then(tria); }).then(function(r){ return r || geocodifica(String(t).slice(0, 120) + (pla(t).indexOf(pla(cu)) >= 0 ? '' : ', ' + cu)).then(function(C){ var x = triaLloc(C, ll, mx); return x ? { ll: x, n: net } : null; }); }); }
var PT_HOTEL = /\b(hotels?|hostels?|hostals?|allotjaments?|alojamientos?|homestay|guest ?house|apartament|apartamento|villa|airbnb)\b/i, PT_AER = /aeroport|airport|aeropuerto|san bay|bandara/i;

/* els codis dels aeroports que diu el bitllet: [d'on surt, on arriba]. Es guarden amb el vol mentre no es canviï la ciutat a mà */
function aerForm(w){ if (modeDe(val('f_tipus')) !== 'avio') return undefined; var o = $('#' + w + '_origen'), d = $('#' + w + '_desti'), A = [o && o._aer || '', d && d._aer || '']; return A[0] || A[1] ? A : undefined; }
function posaAer(f, t){ [['f', f], ['t', t]].forEach(function(p){ ['origen', 'desti'].forEach(function(n, i){ var e = $('#' + p[0] + '_' + n); if (e) e._aer = (p[1] || [])[i] || ''; }); }); }
var formulariAer = formulari;
formulari = function(k, o){ var r = formulariAer(k, o); if (k === 'transports' && FRM) posaAer(FRM.o.aer, (FRM.o.tornada || {}).aer); return r; };
$('#modal').addEventListener('input', function(e){ if (e.isTrusted && /^[ft]_(origen|desti)$/.test(e.target.id || '')) e.target._aer = ''; });
/* al formulari, mentre s'escriu d'on surt o on arriba: primer les estacions o els ports d'aquell lloc; després, la resta de llocs que hi ha a prop */
function clauParada(t, c){ return '@' + String(t).trim().toLowerCase() + '|' + nomCurt(c).toLowerCase(); }
function cercaParada(q, inp){ var e = $('#' + inp._de), L = e && (e._ll || llocDe(e.value)), ll = L && L.lat != null ? { lat: +L.lat, lon: +L.lon } : null, canvi = inp.id === 'm_canvi', tag = PT_TAG[canvi ? cbG({ tipus: val('f_tipus'), tipus2: cbVal() }) : inp.id === 'm_arribada' && cbVal() ? grupT(cbVal()) : grupT(val('f_tipus'))], V = {};
  return Promise.all([tag ? cercaPhoton(q, ll, tag) : [], cercaPhoton(q, ll)]).then(function(R){ return R[0].concat(R[1]).filter(function(x){ var k = pla(x.nom) + '|' + x.lat.toFixed(2) + x.lon.toFixed(2); if (V[k] || ll && km([ll.lat, ll.lon], [x.lat, x.lon]) > (canvi ? 500 : 120)) return false; V[k] = 1; return true; }).slice(0, 7); }); }

/* ---------- on comença i on acaba un trajecte ---------- */
function clauPunt(l, j){ return '~' + l.t.id + (l.torn ? 'r' : '') + '|' + j; }   // j: «o», «d» o «e0», «e1»… (les escales)
function escritPunt(l, j){ var M = l.t.mes || {}, inv = l.torn; return String((j === 'o') !== !!inv ? M.sortida || '' : M.arribada || '').trim(); }   // a la tornada, al revés
/* { ll: [lat, lon], k: codi, n: com se'n diu, md } o null si no se sap (o si surt de l'allotjament) */
function puntTram(l, j){ var i = j === 'o' ? 0 : j === 'd' ? escalesDe(l).length + 1 : +j.slice(1) + 1, av = modeDe(l.t.tipus) === 'avio', c = av ? llocsVol(l)[i] : j === 'o' ? l.o : l.de, x = llocDe(clauPunt(l, j)), k, p, ll, e, g;
  if (l.llog || esLloguer(l.t)) return null;   // un cotxe o una moto: es recull i es torna on sigui
  if (av) { var A = (l.torn ? (l.t.tornada || {}).aer : l.t.aer) || [], doc = j === 'o' ? A[0] : j === 'd' ? A[1] : (escalesDe(l)[i - 1] || {}).k; e = llocDe(c);
    ll = puntRuta(c); p = doc && aerop(doc); k = p && (!ll || km(ll, p) < 300) ? doc : aerDelNum(l)[i] || ''; if (!k && e && NO_CIUTAT.test(c + ' ' + (e.nom || '').split(',')[0])) return { ll: [e.lat, e.lon], k: '', n: c, md: 'avio' }; k = k || aerCiutat(c, aerTram(l)); p = k && aerop(k);
    if (x) return { ll: [x.lat, x.lon], k: k && p && km([x.lat, x.lon], p) < 8 ? k : '', n: x.nom || (k ? nomAerop(k, c) : 'Aeroport ' + deN(nomCurt(c))), md: 'avio', fix: 1 }; return p ? { ll: [p[0], p[1]], k: k, n: nomAerop(k, c), md: 'avio' } : null; }
  g = grupT(cbTipus(l, j)); if (x) return { ll: [x.lat, x.lon], k: '', n: x.nom || c, md: modeDe(cbTipus(l, j)), g: g, fix: 1 };
  if (j === 'o' && !l.torn && (l.t.mes || {}).recull) return null; e = escritPunt(l, j); ll = puntRuta(c);
  if (e) { if (PT_AER.test(e)) { k = aerCiutat(c, ''); p = k && aerop(k); return p ? { ll: [p[0], p[1]], k: k, n: nomAerop(k, c), md: 'avio' } : null; } if ((x = llocDe(clauParada(e, c)))) return { ll: [x.lat, x.lon], k: '', n: e, md: modeDe(cbTipus(l, j)), g: g }; if (PT_HOTEL.test(e)) return null; }
  if (!e && NO_CIUTAT.test(c) && (x = llocDe(c))) return { ll: [x.lat, x.lon], k: '', n: c, md: modeDe(cbTipus(l, j)), g: g };
  p = PUNTS[clauEscrit(e, c, g)]; if (!p && !e && g === 'tren') { k = nomsFix(c); if (k) p = EST_FIX[k]; }
  return p && p[0] && (!ll || km(ll, p) < 120) ? { ll: [p[0], p[1]], k: '', n: nomParada(p[2], g, e), md: modeDe(cbTipus(l, j)), g: g } : null; }
function nomsFix(c){ return [pla(nomCurt(c)), pla(String(c || '').split(',')[0])].filter(function(n){ return EST_FIX[n]; })[0] || ''; }
function clauEscrit(e, c, g){ return e ? 't|' + g + '|' + pla(e).slice(0, 90) + '|' + pla(nomCurt(c)) : 'e|' + g + '|' + pla(nomCurt(c)); }
/* «Ninh Binh» és «Estació Ninh Binh»; «My Dinh Bus Station» ja ho diu */
function nomParada(n, g, e){ n = String(n || e || ''); return /station|estaci|gare\b|bahnhof|stazione|stasiun|\bga\b|b[eế]n (?:xe|t[aà]u)|c[aả]ng\b|pier|port\b|harbour|jetty|terminal|moll|muelle|pelabuhan|ferry|office|oficina|termini|centrale|sentral|sants/i.test(n) ? n : g === 'transfer' || !PT_NOM[g] ? n : PT_NOM[g] + ' ' + deN(n); }
/* tots els d'un trajecte: { o, d, E: [les escales] } */
function puntsDe(l){ return { o: puntTram(l, 'o'), d: puntTram(l, 'd'), E: modeDe(l.t.tipus) === 'avio' ? escalesDe(l).map(function(e, i){ return puntTram(l, 'e' + i); }) : [] }; }
/* les inicials d'on se surt o on s'arriba, als bitllets: si se sap l'aeroport exacte, el seu codi */
function siglaTram(l, j){ var av = modeDe(l.t.tipus) === 'avio', p = av && puntTram(l, j); return p && p.k || sigla(j === 'o' ? l.o : l.de, av); }

/* Busca el que encara no se sap d'aquests trajectes i avisa cada cop que en troba alguna cosa. Torna quan ja s'ha provat tot */
function cercaPunts(T, avisa){ var F = [], nou = function(){ desaPunts(); if (avisa) avisa(); }, vols = T.filter(function(l){ return modeDe(l.t.tipus) === 'avio'; });
  if (vols.length) { var K = {}, ciu = [];
    vols.forEach(function(l){ var S = llocsVol(l), R = l.torn ? l.t.tornada || {} : l.t; (R.aer || []).concat(escalesDe(l).map(function(e){ return e.k; })).forEach(function(k){ if (k) K[k] = 1; }); S.forEach(function(c){ ciu.push([c, aerTram(l)]); }); });
    var fet = function(){ vols.forEach(function(l){ var p = puntsDe(l); [p.o, p.d].concat(p.E).forEach(function(x){ if (x && x.k && AEROP && AEROP[x.k] && !PUNTS['a|' + x.k]) PUNTS['a|' + x.k] = aerop(x.k); }); }); };
    var falta = function(){ return Object.keys(K).some(function(k){ return !aerop(k); }) || vols.some(function(l){ var p = puntsDe(l); return !p.o || !p.d || p.E.some(function(x){ return !x; }); }); };
    vols.forEach(function(l){ numsVol(l).forEach(function(n){ var r = PUNTS['n|' + n]; if (PUNTS_VA['n|' + n] || Date.now() - (PUNTS_KO['n|' + n] || 0) < 3e5 || r && PT_DIA - r[2] < (r[0] ? 45 : 7)) return; PUNTS_VA['n|' + n] = 1;
      F.push(rutaVol(n).then(function(r){ PUNTS['n|' + n] = r ? [r.a[0], r.b[0], PT_DIA] : ['', '', PT_DIA]; if (r) [r.a, r.b].forEach(function(x){ if (!(AEROP && AEROP[x[0]])) PUNTS['a|' + x[0]] = PUNTS['a|' + x[0]] || [x[1], x[2], x[3]]; }); nou(); }, function(){ PUNTS_KO['n|' + n] = Date.now(); }).then(function(){ delete PUNTS_VA['n|' + n]; })); }); });
    if (!AEROP && falta()) F.push(baixaAerop().then(function(){ fet(); nou(); }, function(){ })); else fet(); }
  T.forEach(function(l){ var g = grupT(l.t.tipus); if (g === 'avio' || l.llog || esLloguer(l.t)) return; ['o', 'd'].forEach(function(j){ var g = grupT(cbTipus(l, j)), c = j === 'o' ? l.o : l.de, e = escritPunt(l, j), k = clauEscrit(e, c, g), ll = puntRuta(c), r = PUNTS[k]; if (!c || !ll || puntTram(l, j) || PUNTS_VA[k] || Date.now() - (PUNTS_KO[k] || 0) < 3e5 || r && PT_DIA - r[3] < 14 || !PT_TAG[g] && !e) return;
      if (e ? PT_HOTEL.test(e) || j === 'o' && !l.torn && (l.t.mes || {}).recull : g !== 'tren' && g !== 'vaixell') return; if (e && PT_AER.test(e)) { F.push(baixaAerop().then(nou, function(){ })); return; } PUNTS_VA[k] = 1;
      F.push((e ? cercaEscrit(e, c, ll, g) : cercaPropia(c, ll, g)).then(function(x){ PUNTS[k] = x ? [Math.round(x.ll[0] * 1e5) / 1e5, Math.round(x.ll[1] * 1e5) / 1e5, x.n, PT_DIA] : [0, 0, '', PT_DIA]; if (x) nou(); else desaPunts(); }, function(){ PUNTS_KO[k] = Date.now(); }).then(function(){ delete PUNTS_VA[k]; })); }); });
  return Promise.all(F); }
/* de quin aeroport a quin va un número de vol */
function rutaVol(n){ var ct = window.AbortController ? new AbortController() : null, tm = setTimeout(function(){ if (ct) ct.abort(); }, 6000);
  return fetch('https://api.adsbdb.com/v0/callsign/' + encodeURIComponent(n), ct ? { signal: ct.signal } : {}).then(function(r){ if (r.status === 404 || r.status === 400) return null; if (!r.ok) throw new Error('adsbdb ' + r.status); return r.json(); }).then(function(j){ clearTimeout(tm); var f = j && j.response && j.response.flightroute, un = function(x){ return x && /^[A-Z]{3}$/.test(x.iata_code || '') && isFinite(x.latitude) && isFinite(x.longitude) ? [x.iata_code, +x.latitude, +x.longitude, String(x.name || '').replace(/\b(International|Intl\.?|Airport|Regional)\b/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)] : null; }, a = f && un(f.origin), b = f && un(f.destination); return a && b ? { a: a, b: b } : null; }, function(e){ clearTimeout(tm); throw e; }); }

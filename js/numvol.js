/* =================== DEL NÚMERO DE VOL, TOTA LA RESTA ===================
   Al formulari d'un vol, amb el número i el dia ja se sap d'on surt, on arriba i a quina hora. Val per a l'anada, la tornada i cada vol d'un trajecte amb escales.
     · La ruta: adsbdb.com i les dades obertes de Virtual Radar Server (adsb.lol), que també saben si fa una escala tècnica: el QF1 va de Sydney a Londres i para a Singapur sense canviar de número
     · Les hores d'aquell dia: Kiwi.com, el mateix servei obert dels preus (js/preus.js). Si la ruta no surt enlloc, es prova des d'on sou aquell dia i, si no, al cercador web
   Tot és gratuït, sense compte ni clau. Només s'hi envien el número, els aeroports, la companyia i el dia.
   Mai no es trepitja el que ha escrit la persona: s'omplen els camps buits i, si alguna cosa no quadra, es diu i es pot canviar amb un toc */
var NW = null, NW_RUT = {}, NW_VOL = {}, NW_NET = 7000;   // NW: el formulari obert { frm, posat: el que hem omplert nosaltres, inici: el que ja hi havia, tocat: el que ha escrit la persona, w: { f, t } }

/* ---------- la ruta d'un número ---------- */
function nwDemana(u){ var ct = window.AbortController ? new AbortController() : null, tm = setTimeout(function(){ if (ct) ct.abort(); }, NW_NET), fi = function(){ clearTimeout(tm); };
  return fetch(u, ct ? { signal: ct.signal } : {}).then(function(r){ if (r.status === 404 || r.status === 400) return null; if (!r.ok) throw new Error('nv ' + r.status); return r.json(); }).then(function(j){ fi(); return j; }, function(e){ fi(); throw e; }); }
function nwCiutat(t){ return iaText(t, 60).split(/\s*[,(\/]/)[0].trim(); }   // «Hanoi (Soc Son)», «Palma, Majorca»
function nwAer(k, la, lo, c){ k = String(k || ''); if (!/^[A-Z]{3}$/.test(k)) return null; var p = aerop(k), ll = p ? [p[0], p[1]] : isFinite(la) && isFinite(lo) && la !== null ? [+la, +lo] : null; return { k: k, ll: ll, c: nwCiutat(c) }; }
/* les inicials de tres lletres d'una companyia: les vol qui guarda les rutes */
function nwOaci(c){ if (!AER_N) preparaAer(); var L = Object.keys(AER_IC).filter(function(k){ return AER_IC[k] === c; }); if (L.length) return Promise.resolve(L);
  return nwDemana('https://api.adsbdb.com/v0/airline/' + c).then(function(j){ return [].concat(j && j.response || []).map(function(x){ return x && x.icao; }).filter(function(k){ return /^[A-Z]{3}$/.test(k || ''); }).slice(0, 3); }); }
/* totes les rutes que se'n saben, cadascuna amb els aeroports per ordre: [[SYD, SIN, LHR]] */
function nwRutes(C){ var q = C[1], n = q.slice(C[0].length); if (NW_RUT[q]) return NW_RUT[q]; var L = [], be = 0;
  var posa = function(A){ A = A.filter(Boolean); if (A.length < 2) return; var t = A.map(function(x){ return x.k; }).join('-'); if (L.some(function(x){ return x.t.indexOf(t) >= 0; })) return; L = L.filter(function(x){ return t.indexOf(x.t) < 0; }); L.push({ t: t, A: A }); };
  var net = function(p){ return p.then(function(j){ be++; return j; }, function(){ return null; }); };
  var adsb = function(num){ return net(nwDemana('https://api.adsbdb.com/v0/callsign/' + encodeURIComponent(num))).then(function(j){ var f = j && j.response && j.response.flightroute, un = function(x){ return x ? nwAer(x.iata_code, x.latitude, x.longitude, x.municipality) : null; }; if (!f) return ''; posa([un(f.origin), un(f.midpoint), un(f.destination)]); return String(f.callsign_icao || '') || num; }); };
  var vrs = function(num){ return net(nwDemana('https://vrs-standing-data.adsb.lol/routes/' + num.slice(0, 2) + '/' + num + '.json')).then(function(j){ posa([].concat(j && j._airports || []).slice(0, 5).map(function(x){ return x ? nwAer(x.iata, x.lat, x.lon, x.location) : null; })); }); };
  var p = (q.length > 3 ? adsb(q) : Promise.resolve('')).then(function(o){ if (/^[A-Z]{3}\d/.test(o)) return [o]; return nwOaci(C[0]).catch(function(){ return []; }).then(function(O){ O = O.map(function(x){ return x + n; }); return o || !O.length ? O : adsb(O[0]).then(function(){ return O; }); }); })
    .then(function(O){ return Promise.all(O.slice(0, 2).map(vrs)); }).then(function(){ if (!be) throw new Error('sense connexió'); return L.map(function(x){ return x.A; }); });
  NW_RUT[q] = p; p.catch(function(){ delete NW_RUT[q]; }); return p; }

/* ---------- les hores d'un dia ---------- */
/* els vols que ven Kiwi.com: una llista de trajectes i, de cadascun, els trossos { n, s: { d, h }, a: { d, h }, de, fins } */
function nwKiwi(C, de, a, dia, parades, mes){ var q = [C[0], de, a, dia, parades, JSON.stringify(mes || 0)].join('|'), x = NW_VOL[q]; if (x && Date.now() - x.t < 6e5) return x.p;
  var p = truca(PR_VOLS, 'search-flight', Object.assign({ flyFrom: de, flyTo: a, departureDate: ds(dia).split('-').reverse().join('/'), select_airlines: C[0], max_sector_stopovers: parades, sort: 'date', adults: 1, currency: 'EUR', locale: 'en' }, mes || {})).then(function(s){ if (!Array.isArray(s.itineraries)) throw new Error('kiwi');
    var f = function(t){ var m = /^(\d{4}-\d\d-\d\d)T(\d\d:\d\d)/.exec(t || ''); return m && { d: m[1], h: m[2] }; };
    return s.itineraries.map(function(i){ return ((i.outbound || {}).segments || []).map(function(y){ var c = hrCodi(y.flightNumber), r = { n: c ? c[1] : '', s: f(y.departureTime), a: f(y.arrivalTime), de: nwAer(y.from, null, null, y.fromCity), fins: nwAer(y.to, null, null, y.toCity) }; if (r.de) r.de.w = 1; if (r.fins) r.fins.w = 1; return r.s && r.a && r.de && r.fins ? r : null; }); }).filter(function(S){ return S.length && S.every(Boolean); }); });
  NW_VOL[q] = { t: Date.now(), p: p }; p.catch(function(){ delete NW_VOL[q]; }); return p; }
/* els trossos seguits d'aquest número, des de «de» i fins a «a» (si se sap). Com més detall, millor: el mateix vol pot sortir sencer o partit per l'escala tècnica */
function nwTros(I, C, de, a, dia, desde){ var m = null; I.forEach(function(S){ S.forEach(function(x, i){ if (x.n !== C[1] || (de ? x.de.k !== de : i && S[i - 1].n === C[1]) || dia != null && x.s.d !== ds(dia) || desde && x.s.d + x.s.h < desde.d + desde.h) return; var j = i; while (S[j + 1] && S[j + 1].n === C[1]) j++; var T = S.slice(i, j + 1);
      if (a) { var z = T.map(function(y){ return y.fins.k; }).indexOf(a); if (z < 0) return; T = T.slice(0, z + 1); } if (!m || T.length > m.length) m = T; }); }); return m; }
/* quin dia es mira: si encara no es ven, o si ja ha passat, el mateix dia de la setmana d'un dia que sí */
function nwMou(dia){ var q = dia - dn(SV.avui()); if (q > 345) return q - 364 > 1 ? -364 : -7 * Math.ceil((q - 345) / 7); if (q < 1) return q + 364 <= 345 ? 364 : 7 * Math.ceil((2 - q) / 7); return 0; }
function nwDies(T, n){ var f = function(x){ return x && { d: ds(dn(x.d) + n), h: x.h }; }; return T.map(function(y){ return Object.assign({}, y, { s: f(y.s), a: f(y.a) }); }); }
/* les hores d'uns aeroports seguits: { L: un tros per aeroport, aprox: són d'un altre dia }, o null */
function nwHores(C, A, dia, desde){ var n = A.length - 1, de = A[0].k, a = A[n].k, mou = nwMou(dia), d0 = dia + mou; if (mou) desde = null;
  var un = function(d, des){ return nwKiwi(C, de, a, d, n - 1).then(function(I){ var T = nwTros(I, C, de, a, d, des); return T || I.length < 15 ? T : nwKiwi(C, de, a, d, n - 1, { dtime_from: +I[I.length - 1][0].s.h.slice(0, 2) }).then(function(J){ return nwTros(J, C, de, a, d, des); }); }).then(function(T){ if (T && T.length >= n || n < 2) return T;
      /* amb una escala tècnica i no en surt el detall: cada tros per separat */
      var L = [], d1 = d, pr = des, pas = function(i){ if (i === n) return Promise.resolve(L); var q = function(x){ return nwKiwi(C, A[i].k, A[i + 1].k, x, 0).then(function(I){ return nwTros(I, C, A[i].k, A[i + 1].k, x, pr); }); }; return q(d1).then(function(t){ return t || !i ? t : q(d1 + 1); }).then(function(t){ if (!t) return null; L.push(t[0]); pr = t[0].a; d1 = dn(t[0].a.d); return pas(i + 1); }); };
      return pas(0).catch(function(){ return null; }).then(function(x){ return x || T && A.slice(1).map(function(z, i){ return { n: C[1], de: A[i], fins: z, s: i ? null : T[0].s, a: i === n - 1 ? T[T.length - 1].a : null }; }); }); }); };
  /* si s'hi arriba al vespre, l'enllaç pot ser ja l'endemà: es miren els dos dies alhora */
  var dema = desde && desde.h >= '17' ? un(d0 + 1, desde).catch(function(){ return null; }) : null;
  return un(d0, desde).then(function(T){ return T || !desde ? T : dema || un(d0 + 1, desde); }).then(function(T){ if (T) return { L: mou ? nwDies(T, -mou) : T, aprox: !!mou };
    /* aquell dia no hi surt: els tres d'abans i els tres de després */
    return nwKiwi(C, de, a, d0, n - 1, { departureDateFlexDays: 3 }).then(function(I){ var B = [1, -1, 2, -2, 3, -3].map(function(x){ var t = nwTros(I, C, de, a, d0 + x); return t && t.length >= n ? nwDies(t, -x - mou) : null; }).filter(Boolean)[0]; return B ? { L: B, aprox: true } : null; }); }); }
/* el mateix número, continua més enllà? Torna el tros que en surt, o null */
function nwSegueix(C, k, dia, des){ var q = function(d, m){ return nwKiwi(C, k, 'anywhere', d, 0, m).then(function(I){ return nwTros(I, C, k, null, d, des); }); };
  return q(dia, des ? { dtime_from: +des.h.slice(0, 2) } : null).then(function(T){ return T || !des || des.h < '20' ? T : q(dia + 1, { dtime_to: 8 }); }).then(function(T){ return T && T[0]; }); }

/* ---------- quin és, d'on i cap a on ---------- */
/* un aeroport serveix aquest lloc? true, false o null (no se sap). p: { n: el nom, ll: on és } */
function nwProp(x, p, cia){ if (!p || !p.n) return null; var cv = codiVol(p.n), q = cv && aerCompanyia(cv, cia); if (cv && (cv === x.k || q === x.k)) return true; var ll = p.ll || (q && aerop(q)) || puntRuta(p.n); return ll && x.ll ? km(x.ll, ll) < 140 : pla(nomCurt(p.n)) === pla(x.c) ? true : null; }
/* on sou aquell dia, segons el viatge: F, d'on es podria sortir; T, on es podria anar */
function nwContext(dia){ var F = [], T = []; if (dia == null) return { F: F, T: T }; var id = String(FRM && FRM.o.id || ''), V = trams().filter(function(l){ return String(l.t.id) !== id && l.d0 != null; }).sort(function(a, b){ return a.d0 - b.d0; }), p = function(c){ return { n: c, ll: puntRuta(c) }; };
  llista('allotjaments').forEach(function(x){ var e = dn(x.entrada), s = dn(x.sortida); if (e == null || s == null || !x.ciutat) return; if (e < dia && dia <= s) F.push(x.ciutat); if (e === dia || e === dia + 1) T.push(x.ciutat); });
  var ve = V.filter(function(l){ return l.d1 <= dia; }).pop(), va = V.filter(function(l){ return l.d0 >= dia; })[0]; if (ve) F.push(ve.de); if (va) T.push(va.o); if (V[0]) { if (dia <= V[0].d0) F.unshift(V[0].o); T.push(V[0].o); } return { F: unics(F).map(p), T: unics(T).map(p) }; }
/* de totes les rutes, quin tros és: el que quadra amb el que hi ha escrit i, si no hi ha res, amb el viatge. Si tot val, sencera */
function nwTria(K, R, C){ var m = null, prop = function(x, L){ return L.some(function(p){ return nwProp(x, p, C[0]); }); };
  K.forEach(function(A, c){ for (var i = 0; i < A.length - 1; i++) for (var j = i + 1; j < A.length; j++) { var o = R.o ? nwProp(A[i], R.o, C[0]) : null, d = R.d ? nwProp(A[j], R.d, C[0]) : null, v = (o ? 8 : o === false ? -8 : 0) + (d ? 8 : d === false ? -6 : 0) + (!R.o && i && prop(A[i], R.F) ? 3 : 0) + (!R.d && j < A.length - 1 && prop(A[j], R.T) ? 1.5 : 0) + (j - i) * .5 - i * .2 - c * .1; if (!m || v > m.v) m = { A: A, i: i, j: j, v: v, o: o, d: d }; } }); return m; }
function nwOn(p){ return p.ll ? p.ll[0].toFixed(2) + '-' + p.ll[1].toFixed(2) + '-100km' : codiVol(p.n) || nomCurt(p.n); }
function nwDeTros(T){ return [T[0].de].concat(T.map(function(x){ return x.fins; })); }
/* el que en diuen les webs: «Barcelona (BCN) – London (LHR)», «BCN-LHR». Ha de sortir a dues, o al títol d'una */
function nwWeb(R, C){ var V = {}, num = new RegExp('(^|[^A-Z0-9])' + C[0] + '[ -]?0*' + C[1].slice(C[0].length) + '(?![0-9])', 'i');
  R.slice(0, 10).forEach(function(r){ var tit = iaText(r && r.title, 200), t = tit + ' | ' + iaText([].concat(r && r.excerpts || []).join(' '), 6000), ja = {}; if (!num.test(t)) return;
    [/\(([A-Z]{3})\)[^()|]{0,70}?\(([A-Z]{3})\)/g, /(?:^|[^A-Z])([A-Z]{3}) ?(?:-|–|→|to|>) ?([A-Z]{3})(?![A-Z])/g].forEach(function(re){ var m; while ((m = re.exec(t))) { var k = m[1] + m[2]; if (m[1] === m[2] || ja[k] || !aerop(m[1]) || !aerop(m[2])) continue; ja[k] = 1; V[k] = (V[k] || 0) + (m.index < tit.length ? 2 : Object.keys(ja).length > 1 ? .5 : 1); } }); });
  var K = Object.keys(V).sort(function(a, b){ return V[b] - V[a]; }); return K.length && V[K[0]] >= 2 && (K.length < 2 || V[K[0]] > V[K[1]]) ? [K[0].slice(0, 3), K[0].slice(3)].map(function(k){ return nwAer(k, null, null, ''); }) : null; }
/* la ruta no surt enlloc: es prova des d'on sou fins on aneu, des d'on sou a tot arreu i, al final, al cercador web */
function nwSenseRuta(C, R){ var d = R.dia + nwMou(R.dia), O = R.o ? [R.o] : R.F.slice(0, 2), D1 = R.d ? [R.d] : R.T.slice(0, 2), P = [], ko = 0, pr = 0;
  O.forEach(function(o){ D1.forEach(function(x){ if (pla(o.n) !== pla(x.n)) P.push([nwOn(o), nwOn(x), 1]); }); }); P = P.slice(0, 3); if (O[0]) P.push([nwOn(O[0]), 'anywhere', 0]);
  return P.reduce(function(z, x){ return z.then(function(T){ if (T) return T; pr++; return nwKiwi(C, x[0], x[1], d, x[2]).then(function(I){ return nwTros(I, C, null, null, d); }, function(){ ko++; return null; }); }); }, Promise.resolve(null)).then(function(T){ if (T) return nwDeTros(T);
    return truca(PR_CERCA, 'web_search', { objective: 'Departure and arrival airports of flight ' + C[1] + ' (' + nomAer(C[0]) + ')', search_queries: [C[1] + ' flight route', nomAer(C[0]) + ' ' + C[1] + ' flight status'] }).then(function(s){ return nwWeb(Array.isArray(s.results) ? s.results : [], C); }, function(e){ if (ko === pr) throw e; return null; }); }); }
/* tot junt. R: { o, d: el que hi ha escrit; F, T: el context; dia; desde: no abans d'aquesta hora }. Torna { A: els aeroports, i, j: d'on a on, L: les hores, aprox } o null. «avisa» rep la ruta abans de saber-ne les hores */
function nwBusca(C, R, avisa){ return nwRutes(C).then(function(K){ var x = nwTria(K, R, C), res = function(h){ if (h) h.L.forEach(function(t, n){ [[n, t.de], [n + 1, t.fins]].forEach(function(p){ var y = x.A[x.i + p[0]]; if (y && p[1] && p[1].k === y.k && p[1].c && p[1].w) { y.c = p[1].c; y.w = 1; } }); }); return { C: C, A: x.A, i: x.i, j: x.j, L: h ? h.L : null, aprox: !!(h && h.aprox) }; }, allarga = function(t){ x = nwTria([x.A.slice(0, -1).concat([t.de.ll ? t.de : x.A[x.A.length - 1], t.fins])], R, C); }, ult = function(){ return x.A[x.A.length - 1]; };
    if (R.dia == null) return x ? res() : null;
    var p = Promise.resolve();
    if (x && R.o && R.d && x.v < 8) p = nwKiwi(C, nwOn(R.o), nwOn(R.d), R.dia + nwMou(R.dia), 1).then(function(I){ var T = nwTros(I, C, null, null, R.dia + nwMou(R.dia)); if (T) x = nwTria([nwDeTros(T)], R, C); }, function(){});   // la ruta que se'n sabia és antiga
    else if (!x) p = nwSenseRuta(C, R).then(function(A){ if (A) x = nwTria([A], R, C); });
    return p.then(function(){ if (!x) return null;
      /* hi pugeu on la ruta que se'n sap ja s'acaba: el número deu continuar */
      var z = ult(), surt = function(){ return R.o ? x.o !== true && nwProp(z, R.o, C[0]) : R.F.slice(0, 1).some(function(p){ return nwProp(z, p, C[0]); }); };
      return !surt() || nwMou(R.dia) ? null : nwSegueix(C, z.k, R.dia, R.desde).then(function(t){ if (t) allarga(t); }, function(){}); }).then(function(){ if (!x) return null; if (avisa) avisa(res());
      return nwHores(C, x.A.slice(x.i, x.j + 1), R.dia, R.desde).catch(function(e){ if (window.console) console.info('hores:', e && e.message); return null; }).then(function(h){ if (h || R.o && R.d || x.j - x.i < 2) return h; var y = x; x = { A: y.A, i: y.i, j: y.i + 1, d: y.d }; return nwHores(C, x.A.slice(x.i, x.j + 1), R.dia, R.desde).catch(function(){ return null; }).then(function(g){ if (!g) x = y; return g; }); }).then(function(h){
        /* on voleu anar és més enllà, amb el mateix número */
        if (!h || h.aprox || !R.d || x.d !== false || x.j !== x.A.length - 1) return res(h); var u = h.L[h.L.length - 1].a; return u ? nwSegueix(C, ult().k, dn(u.d), u).then(function(t){ if (!t || !nwProp(t.fins, R.d, C[0])) return res(h); var i = x.i; x = { A: x.A.concat([t.fins]), i: i, j: x.A.length, d: true }; return res({ L: h.L.concat([t]) }); }, function(){ return res(h); }) : res(h); }); }); }); }

/* ---------- el formulari ---------- */
/* com en diu el viatge d'aquest aeroport: «Bali» si els altres vols ja hi van amb aquest nom. Si no hi surt, el nom de la ciutat: «Singapur» és Singapore, però Canggu, que és al costat de l'aeroport, no és Denpasar */
function nwNom(x, cia){ var T = {}, L = [], igual = function(c){ var k = pla(c).slice(0, 2); return [x.c, nwCiu(x.k)].some(function(n){ return n && pla(n).slice(0, 2) === k; }); };
  llista('transports').forEach(function(t){ if (modeDe(t.tipus) === 'avio') [t.origen, t.desti].forEach(function(c){ if (c) T[c] = 1; }); });
  ciutatsUsades().forEach(function(c){ var cv = codiVol(c), ll = puntRuta(c), d = ll && x.ll ? km(ll, x.ll) : null; if (cv ? (cv === x.k || aerCompanyia(cv, cia) === x.k) && (T[c] || igual(c)) : d != null && (T[c] ? d < 60 : d < 30 && igual(c))) L.push([T[c] ? 0 : 1, d == null ? 99 : d, c]); });
  L.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }); return L.length ? L[0][2] : x.w && x.c || nwCiu(x.k) || x.c || (aerop(x.k) || [])[2] || x.k; }
/* la ciutat d'un aeroport, si és de les que ens sabem: LHR → London */
function nwCiu(k){ var c = Object.keys(AER_CIU).filter(function(x){ return new RegExp('(^| |=)' + k + '( |$)').test(AER_CIU[x]); })[0] || k, m = new RegExp('(?:^|\\|)' + c + ' ([^,|]+)').exec(CODIS_T); return m ? m[1].replace(/(^|[ -])(?!(?:de|del|la|da) )[a-zà-ÿ]/g, function(y){ return y.toUpperCase(); }) : ''; }
/* on és: la ciutat que es diu així i que és a la vora de l'aeroport */
function nwLloc(e, x, nom){ e._aer = x.k; e._ll = llocDe(nom); e._res = null; if (e._ll || !x.ll) return; var v = e.value, prop = { lat: x.ll[0], lon: x.ll[1] }; cercaLloc(nom, prop).then(function(R){ if (e.value !== v || e._ll) return; var c = R.filter(function(r){ return r.pob && km([r.lat, r.lon], x.ll) < 90; })[0]; e._ll = c ? { lat: c.lat, lon: c.lon, nom: c.etiqueta || c.sub, en: c.en } : { lat: prop.lat, lon: prop.lon, nom: nom, en: x.c || nom }; }, function(){ if (e.value === v && !e._ll) e._ll = { lat: prop.lat, lon: prop.lon, nom: nom, en: x.c || nom }; }); }
function nwViu(frm){ return !!(NW && window.FRM && NW.frm === FRM && (!frm || frm === FRM) && $('#f_num') && modeDe(val('f_tipus')) === 'avio'); }
/* es pot omplir? Sí si és buit, si ho havíem posat nosaltres o si ningú no ho ha escrit */
function nwLliure(id){ var v = val(id); if (!v || v === NW.posat[id]) return true; if (NW.tocat[id] || window.OM && OM.camps && OM.camps[id]) return false; return NW.nou || v !== NW.inici[id]; }
function nwPosa(id, v, vol){ var e = $('#' + id), ple = e && NW.posat[id] != null && e.value === NW.posat[id]; if (!e) return 0;
  if (!v) { if (ple) { e.value = NW.inici[id] || ''; delete NW.posat[id]; e.classList.remove('om-ple'); e.dispatchEvent(new Event('change', { bubbles: true })); } return 0; }
  if (e.value === v) return 0; if (!vol && !nwLliure(id)) return -1; e.value = v; NW.posat[id] = v; delete NW.tocat[id]; e.classList.add('om-ple'); e.dispatchEvent(new Event('change', { bubbles: true })); return 1; }
function nwEscrit(id){ var e = $('#' + id), v = val(id); return v && v !== NW.posat[id] ? { n: v, ll: e._ll ? [e._ll.lat, e._ll.lon] : null } : null; }
/* els vols que ha dit la persona. Els trossos que hi hem afegit nosaltres (les escales tècniques) no compten */
function nwNums(w){ var E = ESC_F[w] = llegeixEscales(w); return [{ n: val(w + '_num'), k: -1 }].concat(E.map(function(e, i){ return { n: e.num || '', k: i, e: e }; }).filter(function(x){ return !x.e.auto; })).map(function(x){ x.C = hrCodi(x.n); return x; }); }
/* «SV228 + SV856» tot en un camp: cadascun al seu lloc */
function nwParteix(w){ var e = $('#' + w + '_num'), L = (e.value.toUpperCase().match(/(?:^|[^A-Z0-9])(?:[A-Z][A-Z0-9]|\d[A-Z])[ -]?\d{1,4}(?![A-Z0-9])/g) || []).map(function(x){ return x.replace(/[^A-Z0-9]/g, ''); }); if (L.length < 2 || L.length > ESC_MAX) return; var E = ESC_F[w] = llegeixEscales(w); if (E.some(function(x){ return x.num; })) return;
  e.value = L[0]; L.slice(1).forEach(function(n, i){ if (E[i]) E[i].num = n; else E.push({ c: '', h0: '', h1: '', num: n }); }); pintaEscales(w); logoCamp(); }

function nwMira(w, callat){ if (!nwViu() || w === 't' && !val('f_torn')) return; nwParteix(w); var W = NW.w[w], N = nwNums(w), dia = dn(val(w + '_dataSortida')), frm = FRM, t = ++W.t, viu = function(){ return nwViu(frm) && W.t === t; }; W.N = N; W.callat = callat;
  if (!N.some(function(x){ return x.C; })) { W.R = []; W.ja = {}; nwAplica(w); nwDiu(w); return; }
  var X = nwContext(dia), ja = W.ja || {}, R = N.map(function(x){ return x.C && ja[x.C[1]] || null; }), ko = 0, torna = w === 't' && !val('t_origen') ? nwEscrit('f_desti') || val('f_desti') && { n: val('f_desti'), ll: null } : null, casa = w === 't' && !val('t_desti') ? val('f_origen') && { n: val('f_origen'), ll: null } : null; if (torna) X.F.unshift(torna); if (casa) X.T.unshift(casa);
  W.R = R; W.busca = true; W.ko = 0; if (Object.keys(ja).some(function(c){ return !N.some(function(x){ return x.C && x.C[1] === c; }); })) { W.ja = {}; nwAplica(w); }   // un altre número: el que hi havíem posat ja no val
  nwDiu(w);
  return baixaAerop().catch(function(){}).then(function(){ return N.reduce(function(z, x, i){ return z.then(function(pr){ if (!viu() || !x.C) return null; var fi = i === N.length - 1, e = N[i + 1] && N[i + 1].e, S = x.e, tria = W.tria[x.C[1]], ct = function(s, id){ return s && s.c && s.c !== (s._nv || {}).c ? { n: s.c, ll: s._ll ? [s._ll.lat, s._ll.lon] : null } : null; };
      var q = { o: tria ? tria[0] : pr ? { n: pr.de.k, ll: pr.de.ll } : i ? ct(S) : nwEscrit(w + '_origen'), d: tria ? tria[1] : fi ? nwEscrit(w + '_desti') : ct(e), F: i ? [] : X.F, T: fi ? X.T : [], dia: pr && pr.s ? dn(pr.s.d) : dia, desde: pr && pr.s || null };
      return nwBusca(x.C, q, function(r){ if (!viu()) return; if (!R[i] || !R[i].L || R[i].i !== r.i || R[i].j !== r.j) { R[i] = r; nwAplica(w, true); } }).then(function(r){ R[i] = r; if (!r) return null; var u = r.L && r.L[r.L.length - 1]; return { de: r.A[r.j], s: u && u.a }; }, function(er){ ko++; if (window.console) console.info('número de vol:', er && er.message); return null; }); }); }, Promise.resolve(null)); }).then(function(){ if (!viu()) return; W.busca = false; W.ko = ko; W.ja = {}; R.forEach(function(r){ if (r) W.ja[r.C[1]] = r; }); nwAplica(w); nwDiu(w);
      /* i potser el mateix número encara va més enllà: es mira després, sense fer esperar */
      var i = N.length - 1, r = R[i], u = r && r.L && !r.aprox && r.j === r.A.length - 1 && r.L[r.L.length - 1].a; if (!u || W.tria[r.C[1]] || callat) return; return nwSegueix(r.C, r.A[r.j].k, dn(u.d), u).then(function(t){ if (!viu() || !t || R[i] !== r) return; r.A = r.A.concat([t.fins]); nwDiu(w); }, function(){}); }); }

/* posa als camps el que s'ha trobat. mig = encara falten les hores */
function nwAplica(w, mig){ var W = NW.w[w], V = [], E = ESC_F[w] = llegeixEscales(w), U = E.filter(function(e){ return !e.auto; }), A0 = E.filter(function(e){ return e.auto; }), q0 = 0; E.forEach(function(e){ if (!e.auto) q0++; e.u = q0; }); W.xoc = null;   // u: de quin dels vols és cada escala
  W.N.forEach(function(x, i){ var r = W.R[i], T = r ? r.A.slice(r.i, r.j + 1) : null; if (!T) { V.push({ num: x.n, u: i }); if (x.n) A0.forEach(function(a){ if (a.u === i && (a.auto === 2 || a.num === x.C[1])) V.push({ num: a.num, u: i, tec: 1, e: a }); }); return; } if (T.length > 2 && W.sense[r.C[1]]) { V.push({ num: x.n, u: i, de: T[0], a: T[T.length - 1], s: r.L && r.L[0].s, ar: r.L && r.L[r.L.length - 1].a }); return; }
    T.slice(1).forEach(function(z, j){ var h = r.L && r.L[j]; V.push({ num: j ? r.C[1] : x.n, u: i, tec: j, de: T[j], a: z, s: h && h.s, ar: h && h.a }); }); });
  var n = V.length, cia = (W.N[0].C || [''])[0], nom = function(x){ return x ? nwNom(x, cia) : ''; }, P = V.map(function(v, i){ return v.de || i && V[i - 1].a || null; }).concat([V[n - 1].a || null]), mal = [];
  /* les escales: les seves, amb el que hi faltava, i les tècniques */
  var abans = nwEsc(E), u = 0; E = V.slice(1).map(function(v, i){ var pr = V[i], e = v.tec ? v.e || A0.filter(function(a){ return a.u === v.u && (a.auto === 2 || a.num === v.num); })[v.tec - 1] || { c: '', h0: '', h1: '', num: v.num, auto: 1 } : U[u++] || { c: '', h0: '', h1: '', num: v.num }, nv = e._nv || {}, N2 = {};
    [['c', nom(P[i + 1])], ['h0', pr.ar ? pr.ar.h : ''], ['h1', v.s ? v.s.h : '']].forEach(function(p){ var k = p[0], meu = !e[k] || e[k] === nv[k]; if (!meu) return; if (!p[1] && (mig || v.e)) { if (nv[k]) N2[k] = nv[k]; return; } var nou = e[k] !== p[1]; e[k] = p[1]; if (p[1]) N2[k] = p[1]; if (k === 'c' && nou) { e.k = p[1] ? P[i + 1].k : ''; e._ll = p[1] ? llocDe(p[1]) : null; e._res = null; } }); e._nv = N2; return e; });
  if (nwEsc(E) !== abans || E.length !== ESC_F[w].length) { var ac = document.activeElement, id = ac && ac.closest && ac.closest('#esc_' + w + ',#trj_' + w) ? ac.id : ''; ESC_F[w] = E; pintaEscales(w); if (id && $('#' + id)) $('#' + id).focus({ preventScroll: true }); }
  E = ESC_F[w]; E.forEach(function(e, i){ ['c', 'h0', 'h1'].forEach(function(k){ var c = $('#e_' + w + i + '_' + k); if (c && e._nv && e._nv[k] && c.value === e._nv[k]) c.classList.add('om-ple'); }); var c = $('#e_' + w + i + '_c'); if (c && P[i + 1] && e._nv && e._nv.c && !c._ll) nwLloc(c, P[i + 1], e.c); });
  /* d'on surt i on arriba. A la tornada, només si no és el mateix camí al revés */
  var lloc = function(id, x, fix){ var q, e = $('#' + id), v = val(id), def = w === 't' ? val(id === 't_origen' ? 'f_desti' : 'f_origen') : ''; if (!x) { if (!mig) nwPosa(id, ''); return; } if (v && v !== NW.posat[id] && (q = nwProp(x, { n: v, ll: e._ll && [e._ll.lat, e._ll.lon] }, cia)) !== false) { if (q) e._aer = x.k; return; }
    if (def && nwProp(x, { n: def }, cia)) { nwPosa(id, ''); if (!val(id)) e._aer = x.k; return; } if (fix && v && v !== NW.posat[id] && !W.vol) { mal.push(id); return; } var t = nom(x), r = nwPosa(id, t, fix ? W.vol : W.vol === 1); if (r < 0) mal.push(id); else if (r || e._aer !== x.k) nwLloc(e, x, t); };
  lloc(w + '_origen', P[0]); lloc(w + '_desti', P[n], true); var lluny = mal.indexOf(w + '_desti') >= 0, z = V[n - 1].ar, s = V[0].s;
  if (!mig) { var H = [[w + '_horaSortida', s ? s.h : '']].concat(lluny ? [] : [[w + '_dataArribada', z ? z.d : ''], [w + '_horaArribada', z ? z.h : '']]); H.forEach(function(x){ if (nwPosa(x[0], x[1], W.vol === 1) < 0 && !(W.R[x[0].indexOf('Sortida') > 0 ? 0 : W.N.length - 1] || {}).aprox) mal.push(x[0]); }); }
  if (mal.length && !mig && !W.callat) W.xoc = { mal: mal, lluny: lluny ? P[n] : null, o: P[0], d: P[n], s: s, ar: z, num: V[n - 1].num || V[0].num }; W.vol = false; if (window.datesBuides) datesBuides($('.sheet')); if (window.duraForm) duraForm(w); miraPas(); }
function nwEsc(E){ return JSON.stringify(E.map(function(e){ return [e.c, e.h0, e.h1, e.num || '', e.auto || 0]; })); }

/* ---------- el que es diu sota el número ---------- */
function nwDiu(w){ var l = $('#' + w + '_num'), c = $('#nw_' + w), W = NW && NW.w[w]; l = l && l.closest('label'); if (!l || !W) return; if (!c) { l.insertAdjacentHTML('afterend', '<div class="nw" id="nw_' + w + '" aria-live="polite"></div>'); c = $('#nw_' + w); } else if (c.previousElementSibling !== l && !c.closest('.trj-nw')) l.after(c);
  var av = modeDe(val('f_tipus')) === 'avio', R = W.R || [], N = (W.N || []).filter(function(x){ return x.C; }), h = '', un = N.length === 1; c.hidden = !av; if (!av) return;
  var falta = (W.N || []).filter(function(x, i){ return x.C && !R[i]; }), T = R.filter(Boolean), xip = function(a, t, on){ return '<button type="button" class="chipbtn" ' + a + (on == null ? '' : ' aria-pressed="' + on + '"') + '>' + t + '</button>'; }, nom = function(x){ return esc(nomCurt(nwNom(x, (N[0].C || [''])[0]))); };
  if (W.callat && (W.busca || falta.length || T.some(function(r){ return !r.L; }))) h = ''; else if (!N.length) h = NW.nou && w === 'f' && !val('f_num') ? '<p class="nw-h">Amb el número i el dia, s’omple la resta.</p>' : '';
  else if (W.busca) h = '<p class="nw-b"><i aria-hidden="true"></i>Buscant ' + (un ? 'el vol' : 'els vols') + '…</p>';
  else if (falta.length) h = '<p>' + (W.ko ? 'Ara no es pot buscar. ' : 'No s’ha trobat ' + (un ? 'aquest vol. ' : 'el ' + esc(falta[0].C[1]) + '. ')) + 'Posa’n les dades a mà.</p>';
  else if (T.some(function(r){ return !r.L; })) h = '<p>' + (val(w + '_dataSortida') ? 'No se’n saben les hores: posa-les a mà.' : 'Posa-hi el dia i en sortiran les hores.') + '</p>';
  else if (T.some(function(r){ return r.aprox; })) h = '<p>Les hores són d’un altre dia. Repassa-les amb el bitllet.</p>';
  else if (T.length && !W.xoc) h = '<p class="nw-ok">' + ico('check') + 'Segons Kiwi.com. Repassa-ho amb el bitllet.</p>';
  if (!W.busca) { T.forEach(function(r){ if (r.A.length < 3 || W.sense[r.C[1]]) return; var X = []; for (var n = r.A.length - 1; n > 0; n--) for (var i = 0; i + n < r.A.length; i++) X.push([i, i + n]); h += '<div class="nw-x"><small>El ' + esc(r.C[1]) + ' fa més d’un tros. Quin feu?</small><div>' + X.slice(0, 6).map(function(p){ return xip('data-nwt="' + w + '|' + r.C[1] + '|' + r.A[p[0]].k + '|' + r.A[p[1]].k + '"', nom(r.A[p[0]]) + ' → ' + nom(r.A[p[1]]), p[0] === r.i && p[1] === r.j); }).join('') + '</div></div>'; });
    var x = W.xoc; if (x && x.lluny) h += '<div class="nw-x"><small>El ' + esc((hrCodi(x.num) || [0, x.num])[1]) + ' arriba a ' + nom(x.lluny) + '.</small><div>' + xip('data-nwe="' + w + '"', 'Hi fem escala') + xip('data-nwd="' + w + '"', 'És on anem') + '</div></div>';
    else if (x) h += '<div class="nw-x"><small>Segons Kiwi.com, ' + (x.mal.indexOf(w + '_origen') >= 0 ? 'va de ' + nom(x.o) + ' a ' + nom(x.d) : 'és') + (x.s && x.ar ? (x.mal.indexOf(w + '_origen') >= 0 ? ', ' : ' ') + 'de ' + x.s.h + ' a ' + x.ar.h + (x.ar.d !== x.s.d ? ' (' + curtDia(dn(x.ar.d)) + ')' : '') : '') + '.</small><div>' + xip('data-nwp="' + w + '"', 'Posar-ho així') + '</div></div>'; }
  if (c._h !== h) { c._h = h; c.innerHTML = h; } }

/* ---------- quan es mira ---------- */
var NW_ID = /^(?:[ft]_num|e_[ft]\d+_num|[ft]_dataSortida)$/, NW_T = {};
['input', 'change'].forEach(function(t){ $('#modal').addEventListener(t, function(e){ if (!NW || !e.isTrusted || !nwViu()) return; var id = e.target.id || '', w = id.charAt(0) === 'e' ? id.charAt(2) : id.charAt(0); if (!/^[ft]$/.test(w)) return;
  if (/^[ft]_/.test(id) && e.target.value !== NW.posat[id]) { NW.tocat[id] = !!e.target.value; } if (e.target.value !== NW.posat[id]) e.target.classList.remove('om-ple');
  if (!NW_ID.test(id)) return; var W = NW.w[w]; W.t++; W.busca = false; if (/_num$/.test(id)) { W.tria = {}; W.sense = {}; } clearTimeout(NW_T[w]); if (/_num$/.test(id) && !hrCodi(e.target.value) && !/\d.*[A-Z].*\d/i.test(e.target.value) && e.target.value) { nwNet(w); return; } NW_T[w] = setTimeout(function(){ if (nwViu()) nwMira(w); }, t === 'input' ? 850 : 60); }); });
/* mentre s'escriu el número, no es diu res del que hi havia */
function nwNet(w){ var c = $('#nw_' + w); if (c && c._h) { c._h = ''; c.innerHTML = ''; } }
document.addEventListener('click', function(ev){ var t = ev.target.closest && ev.target.closest('[data-nwt],[data-nwe],[data-nwp],[data-nwd],[data-escmes],[data-escno],#f_torn'); if (!t || !nwViu()) return; var q = t.dataset, w, W;
  if (q.nwt) { var p = q.nwt.split('|'); w = p[0]; W = NW.w[w]; W.tria[p[1]] = [p[2], p[3]].map(function(k){ var x = null; W.R.forEach(function(r){ if (r && r.C[1] === p[1]) r.A.forEach(function(y){ if (y.k === k) x = y; }); }); return { n: k, ll: x && x.ll }; }); nwNumsDe(w, p[1]); nwMira(w); return; }
  if (q.nwp || q.nwd) { w = q.nwp || q.nwd; W = NW.w[w]; W.vol = q.nwp ? 1 : 2; nwAplica(w); nwDiu(w); return; }
  if (q.nwe) { w = q.nwe; ESC_F[w] = llegeixEscales(w); ESC_F[w].push({ c: '', h0: '', h1: '' }); pintaEscales(w); nwMira(w); setTimeout(function(){ var c = $('#e_' + w + (ESC_F[w].length - 1) + '_num'); if (c) c.focus(); }, 60); return; }
  if (t.id === 'f_torn') { if (t.checked && val('t_num')) setTimeout(function(){ nwMira('t'); }, 60); return; }
  w = q.escmes || q.escno.charAt(0); W = NW.w[w]; if (!W.N || !hrCodi(val(w + '_num'))) return;
  /* si es treu l'escala tècnica, el vol queda d'una tirada */
  if (q.escno && W.auto && W.auto[+q.escno.slice(1)]) W.sense[W.auto[+q.escno.slice(1)]] = 1; nwMira(w); if (q.escmes) { setTimeout(function(){ var k = ESC_F && ESC_F[w].length - 1, a = $('#e_' + w + k + '_c'), b = $('#e_' + w + k + '_num'); if (a && b && a.value && document.activeElement === a) b.focus(); }, 400); } });
/* en triar un altre tros, les escales tècniques que hi havíem posat es tornen a fer */
function nwNumsDe(w, num){ ESC_F[w] = llegeixEscales(w).filter(function(e){ return !(e.auto && e.num === num); }); pintaEscales(w); }
/* quines escales són nostres, abans que se'n tregui cap */
document.addEventListener('click', function(ev){ if (!NW || !ESC_F || !ev.target.closest || !ev.target.closest('[data-escno]')) return; ['f', 't'].forEach(function(w){ NW.w[w].auto = ESC_F[w].map(function(e){ return e.auto ? e.num : ''; }); }); }, true);

var formulariNw = formulari;
formulari = function(k, o){ NW = null; var r = formulariNw(k, o); if (k !== 'transports' || !window.FRM || !ESC_F || !$('#f_num')) return r; var v = {}, W = function(){ return { t: 0, R: [], tria: {}, sense: {} }; };
  ['f', 't'].forEach(function(w){ ['origen', 'desti', 'dataSortida', 'horaSortida', 'dataArribada', 'horaArribada'].forEach(function(c){ v[w + '_' + c] = val(w + '_' + c); }); var n = (hrCodi(val(w + '_num')) || [])[1]; ESC_F[w].forEach(function(e){ var c = (hrCodi(e.num) || [])[1]; if (c && c === n) e.auto = 2; n = c; }); var x = $('#' + w + '_num'); x.setAttribute('autocapitalize', 'characters'); x.setAttribute('autocorrect', 'off'); x.spellcheck = false; });
  NW = { frm: FRM, nou: !(o && o.id), posat: {}, inici: v, tocat: {}, w: { f: W(), t: W() } }; nwDiu('f'); $('#f_tipus').addEventListener('change', function(){ if (NW) ['f', 't'].forEach(nwDiu); }); return r; };
/* d'un bitllet llegit en pot faltar alguna cosa: si hi ha el número i el dia, es completa */
var ompleReservaNw = ompleReserva;
ompleReserva = function(){ var r = ompleReservaNw.apply(this, arguments); setTimeout(function(){ if (!nwViu()) return; ['f', 't'].forEach(function(w){ if (w === 't' && !val('f_torn') || !hrCodi(val(w + '_num')) || !val(w + '_dataSortida')) return; if (w === 'f' && (!val('f_origen') || !val('f_desti')) || !val(w + '_horaSortida') || !val(w + '_horaArribada')) nwMira(w, true); else nwDiu(w); }); }, 300); return r; };

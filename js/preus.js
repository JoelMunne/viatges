/* =================== PREUS REALS ===================
   Vols: Kiwi.com · busos, trens i ferris: 12Go · on dormir: trivago (compara Booking, Trip.com, Agoda, Airbnb…).
   Tots tres tenen un servei públic i gratuït que es pot consultar des d'una web, sense clau ni registre. Només s'hi envia d'on a on, els dies i quants sou.
   El que es tria queda a l'itinerari com a «per reservar», amb l'enllaç per comprar-ho. No compta als diners fins que s'hi apunta la reserva. */
var PR_VOLS = 'https://mcp.kiwi.com', PR_TERRA = 'https://mcp.12go.asia/mcp', PR_LLITS = 'https://mcp.trivago.com/mcp';
var ICO_FORA = '<svg class="ico-fora" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5h11v11M19 5 6 18"/></svg>';
var PR = null, PR_MEM = {}, PR_CUA = [], PR_ACT = 0;   // la cerca oberta · respostes de fa poc · peticions en fila

/* ---------- parlar amb cada servei (com a molt quatre preguntes alhora) ---------- */
function pregunta(url, eina, args){ return new Promise(function(ok, ko){ PR_CUA.push(function(){ return truca(url, eina, args).then(ok, ko); }); buidaCua(); }); }
function buidaCua(){ while (PR_ACT < 4 && PR_CUA.length) { PR_ACT++; PR_CUA.shift()().then(function(){ PR_ACT--; buidaCua(); }); } }
function truca(url, eina, args){ var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function(){ if (ctl) ctl.abort(); }, 40000);
  return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: eina, arguments: args } }), signal: ctl ? ctl.signal : undefined })
    .then(function(r){ if (!r.ok) throw new Error('preus ' + r.status); return r.text(); }).then(function(x){ clearTimeout(t); var j = null;
      (x.charAt(0) === '{' ? [x] : x.split(/\r?\n/).filter(function(l){ return /^data:/.test(l); }).map(function(l){ return l.slice(5); })).forEach(function(l){ try { var o = JSON.parse(l); if (o && (o.result || o.error)) j = o; } catch (e) {} });
      if (!j || !j.result) throw new Error('preus: resposta estranya'); var s = j.result.structuredContent; if (!s) try { s = JSON.parse(j.result.content[0].text); } catch (e) { s = {}; } return s || {}; }, function(e){ clearTimeout(t); throw e; }); }
/* la mateixa pregunta no es torna a fer fins al cap de mitja hora */
function recorda(k, f){ var x = PR_MEM[k]; if (x && Date.now() - x.t < 18e5) return x.p; var p = f(); PR_MEM[k] = { t: Date.now(), p: p }; p.catch(function(){ delete PR_MEM[k]; }); return p; }
function urlBona(u, re){ try { var x = new URL(u); return x.protocol === 'https:' && re.test(x.hostname) ? x.href : ''; } catch (e) { return ''; } }
function persones(){ return membres().length || 1; }
/* «Bali Island» i «Ninh Binh province» són «Bali» i «Ninh Binh». Però «Cape Town», «Long Island» o «Ciudad Real» es diuen així, sencers */
var NOM_SENCER = /^((cape|george|road|bridge|spanish|simon'?s) town|(kansas|salt lake|oklahoma|atlantic|jersey|iowa|carson|dodge|mexico|panama|kuwait|guatemala|belize|vatican|quezon|québec|quebec) city|(long|easter|rhode|coney|christmas|norfolk|staten|canary|cook|faroe|cayman|falkland|marshall|solomon|virgin|whitsunday|magnetic|fraser|kangaroo|phillip|south|north) islands?|(ciudad|ciutat) (?!de )\S.*|(isla|isle|illa) (mujeres|fuerte|canela|de pascua|de pasqua|de la juventud|of \w+))$/i;
function nomCurt(c){ var b = String(c || '').split(/[,(\/]/)[0].trim(); if (NOM_SENCER.test(b)) return b; var L = nomsFoto(c); return L[L.length - 1] || String(c || ''); }
function puntDe(c){ var l = onEs(c); return l ? [l.lat, l.lon] : null; }
function preuDe(x){ return parseFloat(String(x == null ? '' : x).replace(/[^\d.,]/g, '').replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.')) || 0; }
function dur(m){ m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); }
function diners(v){ return (v < 10 && Math.abs(v - Math.round(v)) > .05 ? v.toLocaleString('ca-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(v).toLocaleString('ca-ES', { useGrouping: 'always' })) + ' ' + opc('moneda'); }

/* ---------- vols. q = { de, a, dia, llde, lla } ---------- */
function buscaVols(q){ var n = Math.min(9, persones()), on = function(c, ll, r){ return ll ? ll[0].toFixed(2) + '-' + ll[1].toFixed(2) + '-' + r + 'km' : nomCurt(c); };   // tots els aeroports que hi ha a prop
  var prova = function(r){ return pregunta(PR_VOLS, 'search-flight', { flyFrom: on(q.de, q.llde, r), flyTo: on(q.a, q.lla, r), departureDate: ds(q.dia).split('-').reverse().join('/'), adults: n, currency: monedaBase(), locale: 'es' }).then(function(s){
    return (s.itineraries || []).map(function(i){ var o = i.outbound || {}, S = o.segments || [], u = urlBona(i.bookingUrl, /(^|\.)kiwi\.com$/); if (!(i.price > 0) || !o.departureTime || !S.length || !u) return null;
      return { k: 'vol', tipus: 'Vol', ic: '✈️', pp: i.price / n, h0: o.departureTime.slice(11, 16), h1: o.arrivalTime.slice(11, 16), d1: dn(o.arrivalTime.slice(0, 10)), d0: dn(o.departureTime.slice(0, 10)), min: o.durationSeconds / 60, esc: S.length - 1, comp: unics(S.map(function(x){ return iaText(x.carrierName, 40); })), num: S.map(function(x){ return iaText(x.flightNumber, 10); }).join(' + '),
        ruta: [S[0].from, S[S.length - 1].to].map(function(x){ return iaText(x, 4); }), via: S.slice(0, -1).map(function(x){ return iaText(x.toCity, 30); }), escales: S.slice(0, -1).map(function(x, j){ var h = function(t){ return /T\d\d:\d\d/.test(t || '') ? t.slice(11, 16) : ''; }; return { c: iaText(x.toCity, 40), h0: h(x.arrivalTime), h1: h(S[j + 1].departureTime) }; }), bossa: (i.baggage || {}).checkedBag >= n ? 'maleta facturada inclosa' : (i.baggage || {}).cabinBag >= n ? 'amb maleta de mà' : 'només bossa petita', url: u, web: 'Kiwi.com' }; }).filter(Boolean); }); };
  return recorda('V' + JSON.stringify([q.de, q.a, q.dia, q.llde, q.lla, n]), function(){ return prova(100).then(function(L){ return L.length || !(q.llde || q.lla) ? L : prova(220); }); }); }
function unics(L){ return L.filter(function(x, i){ return x && L.indexOf(x) === i; }); }

/* ---------- busos, trens i ferris ---------- */
var PR_MITJA = { ferry: ['Vaixell / ferri', '⛴️', 'Vaixell'], train: ['Tren', '🚆', 'Tren'], bus: ['Bus', '🚌', 'Bus'], van: ['Minibus / transfer', '🚐', 'Minibus'] };
function buscaTerra(q){ var n = Math.min(20, persones());
  var prova = function(de, a){ return pregunta(PR_TERRA, 'search_trips', { from: de, to: a, date: ds(q.dia), seats: n, currency: monedaBase(), lang: 'es', limit: 60 }).then(function(s){
    if (s.reason_code === 'ambiguous_location' && (s.candidates || []).length && !prova.fet) { prova.fet = true; var id = String(s.candidates[0].id || ''); return /to|dest/i.test(s.ambiguous_role || '') ? prova(de, id) : prova(id, a); }
    var u = urlBona((s.link || {}).url, /(^|\.)12go\.(asia|com|co)$/), prop = function(p, ll){ return !ll || !p || p.lat == null || km([+p.lat, +p.lng], ll) < 90; };
    return (s.departures || []).map(function(d){ var M = d.modes || [], m = ['ferry', 'train', 'bus', 'van'].filter(function(x){ return M.indexOf(x) >= 0; })[0], p = (d.price_per_adult || {}).amount;
      if (!m || !(p > 0) || !u || d.is_bookable === false || M.indexOf('avia') >= 0 || M.indexOf('charter') >= 0 || !prop(d.from, q.llde) || !prop(d.to, q.lla)) return null;
      return { k: 'terra', tipus: PR_MITJA[m][0], mitja: PR_MITJA[m][2], ic: PR_MITJA[m][1], pp: +p, h0: String(d.departure).slice(11, 16), h1: String(d.arrival).slice(11, 16), d0: dn(String(d.departure).slice(0, 10)), d1: dn(String(d.arrival).slice(0, 10)), min: +d.duration_minutes || 0, esc: +d.transfers || 0, comp: [iaText(d.operator, 40)], num: '', classe: iaText(d.class, 40),
        ruta: [iaText((d.from || {}).name, 50), iaText((d.to || {}).name, 50)], via: [], nota: +d.rating || 0, gratis: (d.features || {}).cancellation === 'free_cancellation', poc: d.enough_seats === false, url: u, web: '12Go' }; }).filter(Boolean); }); };
  return recorda('T' + JSON.stringify([q.de, q.a, q.dia, n]), function(){ var an = function(c){ return (llocDe(c) || {}).en || nomCurt(c); }; return prova(an(q.de), an(q.a)); }); }
/* el que surt més a compte: el preu, però també les hores, les escales i no haver de matinar gaire */
function notaCami(x){ return x.pp + x.min / 60 * 5 + x.esc * 12 + (x.h0 < '05:45' ? 9 : 0) + (x.poc ? 40 : 0) + (x.k === 'terra' && x.nota && x.nota < 3.8 ? 6 : 0); }
function buscaCamins(q, avis){ var d = q.llde && q.lla ? km(q.llde, q.lla) : null, L = [], ko = 0, P = [];
  if (d == null || d > 100) P.push(buscaVols(q)); if (d == null || d < 1600) P.push(buscaTerra(q));
  return Promise.all(P.map(function(p){ return p.then(function(x){ L = L.concat(x); if (avis && L.length) avis(L); }, function(){ ko++; }); })).then(function(){ if (ko === P.length) throw new Error('sense resposta'); return L; }); }

/* ---------- on dormir. q = { lloc, pais, ll, de, a, hab } ---------- */
function llegeixLlits(s, q){ var L = s.accommodations || s.output || [], n = persones(), nits = Math.max(1, q.a - q.de), T = /(^|\.)trivago\.[a-z.]{2,6}$/; if (typeof L === 'string') try { L = JSON.parse(L); } catch (e) { L = []; }
  return (Array.isArray(L) ? L : []).map(function(h){ var webs = {}, of = (h.deals || []).map(function(d){ var A = (d.price_attributes || []).map(function(x){ return x.id; }).join(' '), tot = preuDe(d.price_per_stay) || preuDe(d.price_per_night) * nits;
      return { web: iaText(d.advertiser, 30).replace('trivago Book & Go', 'trivago'), tot: tot, pp: tot / nits / n, url: urlBona(d.deal_url, T), gratis: /freeCancellation/.test(A), esm: /breakfast|Board|allInclusive/.test(A), alla: /payAtProperty/.test(A) }; }).filter(function(d){ return d.tot > 0 && d.url; }).sort(function(a, b){ return a.tot - b.tot; }).filter(function(d){ return webs[d.web] ? false : (webs[d.web] = 1); });
    if (!of.length || !h.accommodation_name) return null; var la = +h.latitude, lo = +h.longitude, ciutat = iaText(String(h.country_city || '').split(',')[0], 40);
    return { id: String(h.accommodation_id || h.accommodation_name), nom: iaText(h.accommodation_name, 90), est: Math.min(5, +h.hotel_rating || 0), nota: parseFloat(String(h.review_rating || '').replace(',', '.')) || 0, op: parseInt(String(h.review_count || '').replace(/\D/g, ''), 10) || 0, foto: urlBona(h.main_image, T), lat: la, lon: lo, lluny: q.ll && la ? km([la, lo], q.ll) : null, zona: pla(ciutat) !== pla(nomCurt(q.lloc)) ? ciutat : '', of: of, pp: of[0].pp, tot: of[0].tot, casa: of.some(function(d){ return /airbnb|vrbo/i.test(d.web); }) || !+h.hotel_rating }; }).filter(Boolean); }
/* bo i a bon preu: pesa el preu, corregit per la nota, les opinions i si queda lluny */
function notaLlit(h){ return h.pp * (1 + Math.max(0, 8.8 - (h.nota || 7.2)) * .35) * (h.op < 25 ? 1.12 : 1) * (1 + Math.min(8, h.lluny || 0) * .03); }
/* «Bali» i prou pot ser més d'un lloc: s'hi afegeix el país, si se sap */
function onEsAixo(q){ var l = llocDe(q.lloc), e = l && /,/.test(l.nom || '') ? l.nom : ''; return q.pais ? nomCurt(q.lloc) + ', ' + q.pais : e || nomCurt(q.lloc); }
function clauLlits(q){ return 'L' + JSON.stringify([q.lloc, q.ll, q.de, q.a, q.hab, persones()]); }
function preguntaLlits(q, nom, x){ var base = { arrival: ds(q.de), departure: ds(q.a), adults: Math.min(persones(), q.hab * 8), rooms: q.hab, country: 'ES', currency: monedaBase(), language: 'ES_ES' };   // country és d'on som, no on anem
  if (!nom && !q.ll) return Promise.resolve([]);
  return pregunta(PR_LLITS, nom ? 'trivago-accommodation-search' : 'trivago-accommodation-radius-search', Object.assign(nom ? { query: onEsAixo(q) } : { latitude: q.ll[0], longitude: q.ll[1] }, base, x)).then(function(s){ return llegeixLlits(s, q); }); }
/* els 25 que recomana. Una illa o una regió sencera no té res just al mig: es busca pel nom */
function primersLlits(q){ return recorda(clauLlits(q), function(){ return preguntaLlits(q, false).then(function(L){ if (L.length >= 3) return L; return preguntaLlits(q, true).then(function(M){ if (M.length > L.length) { M.perNom = true; return M; } return L; }); }); }); }
/* i, a més, els més barats amb bona nota (també cases i pisos sencers per a grups) */
function buscaLlits(q, avis){ return primersLlits(q).then(function(L){ if (avis && L.length) avis(L); if (L.length < 5) return L; var nits = Math.max(1, q.a - q.de), ja = {}; L.forEach(function(h){ ja[h.id] = 1; });
  var sostre = Math.round(L.map(function(h){ return h.tot / nits; }).sort(function(a, b){ return a - b; })[2]);
  return recorda(clauLlits(q) + 'b', function(){ return preguntaLlits(q, L.perNom, { price_range: { budgetType: 'PRICE_PER_NIGHT', maxPrice: sostre }, review_rating: { rating80: true } }); }).then(function(M){ return L.concat(M.filter(function(h){ return !ja[h.id]; })); }, function(){ return L; }); }); }
function habitacions(){ var n = persones(), h = +memo('hab') || Math.ceil(n / 3); return Math.max(Math.ceil(n / 8), Math.min(6, n, h)); }

/* ---------- la finestra per triar ---------- */
function obreLlits(q){ q.hab = q.hab || habitacions(); q.ll = q.ll || puntDe(q.lloc); PR = { k: 'llits', q: q, ord: 'be', fil: '', max: 8, L: null }; pintaFinestra(); cercaPreus(); }
function obreCamins(q){ q.llde = q.llde || puntDe(q.de); q.lla = q.lla || puntDe(q.a); PR = { k: 'camins', q: q, ord: 'be', fil: '', max: 8, L: null }; pintaFinestra(); cercaPreus(); }
function pintaFinestra(){ var q = PR.q, llit = PR.k === 'llits', n = persones(), rodo = function(c){ return '<i class="rl-f" data-fotoc="' + esc(c) + '" style="--c:' + fosc(color(c)) + '"></i>'; };
  obrirFull(llit ? 'On dormir' : 'Com anar-hi', '<section class="id-cap"><div class="id-t">' + rodo(llit ? q.lloc : q.a) + '<span><b>' + (llit ? esc(q.lloc) : esc(q.de) + ' → ' + esc(q.a)) + '</b><small>' + punts([llit ? rangCurt(q.de, q.a) : fdC(q.dia), llit ? nitsT(q.a - q.de) : '', plural(n, 'persona', 'persones')]) + '</small></span></div>' +
    (llit && q.fins > q.de + 1 ? '<div class="pr-pas"><span>Nits</span><button type="button" data-prnits="-1" aria-label="Una nit menys"' + (q.a <= q.de + 1 ? ' disabled' : '') + '>−</button><b>' + (q.a - q.de) + '</b><button type="button" data-prnits="1" aria-label="Una nit més"' + (q.a >= q.fins ? ' disabled' : '') + '>+</button></div>' : '') +
    (llit ? n > 1 ? '<div class="pr-pas"><span>Habitacions</span><button type="button" data-prhab="-1" aria-label="Una habitació menys"' + (q.hab <= Math.ceil(n / 8) ? ' disabled' : '') + '>−</button><b>' + q.hab + '</b><button type="button" data-prhab="1" aria-label="Una habitació més"' + (q.hab >= Math.min(6, n) ? ' disabled' : '') + '>+</button></div>' : '' :
      q.on ? '' : '<div class="pr-pas"><span>Dia</span><button type="button" data-prdia="-1" aria-label="El dia abans">‹</button><b>' + fdC(q.dia) + '</b><button type="button" data-prdia="1" aria-label="L’endemà">›</button></div>') +
    '<div class="pr-fs" id="pr_fs"></div>' + (!q.on && !q.treu && potEditar() ? '<button type="button" class="pr-ja" data-prjatinc="1">Ja ' + (llit ? 'teniu on dormir' : 'teniu com anar-hi') + '? <b>Apunteu-ho</b></button>' : '') + '</section><section id="pr_cos" aria-live="polite"></section>', '<p class="id-avis">' + (llit ? 'Preus d’ara a trivago, que compara Booking, Trip.com, Agoda, Airbnb i més.' : 'Preus d’ara: vols de Kiwi.com, i busos, trens i ferris de 12Go.') + ' Poden canviar fins que es reserva.</p><div class="pr-cmp" id="pr_cmp"></div>');
  $('.sheet').classList.add('idees', 'preus'); if (q.on) $('.sheet>header').insertAdjacentHTML('afterbegin', '<button type="button" class="pr-torna" data-prtorna="1" aria-label="Tornar a les idees">‹</button>'); posaFotos(); compara(); }
function cercaPreus(){ var P = PR, q = P.q, llit = P.k === 'llits', viu = function(){ return PR === P && $('#pr_cos'); }; P.L = null; P.fi = false; P.ko = false;
  $('#pr_cos').innerHTML = '<div class="id-w pr-w">' + AVIO_VOLTA + '<b>' + (llit ? 'Buscant on dormir a ' + esc(q.lloc) + '…' : 'Buscant com anar-hi…') + '</b></div>'; $('#pr_fs').innerHTML = '';
  var posa = function(L){ P.L = L; if (viu()) pintaPreus(); };
  (llit ? buscaLlits(q, posa) : buscaCamins(q, posa)).then(function(L){ P.fi = true; posa(L); compara(); }, function(){ P.fi = P.ko = true; P.L = P.L || []; if (viu()) pintaPreus(); }); }
/* el mateix, als altres cercadors que no deixen consultar els preus des de fora: s'hi va amb les dates posades */
function compara(){ var e = $('#pr_cmp'); if (!e || !PR) return; var q = PR.q, n = persones(), d = ds(q.dia || q.de), v = (PR.L || []).filter(function(x){ return x.k === 'vol'; })[0], L = [];
  if (PR.k === 'llits') L.push(['Booking.com', preusNits({ lloc: nomCurt(q.lloc), pais: q.pais, de: q.de, a: q.a, hab: q.hab })]);
  else { var lluny = !q.llde || !q.lla || km(q.llde, q.lla) > 100; if (lluny) { L.push(['Google Flights', preusTram({ mode: 'Vol', de: nomCurt(q.de), a: nomCurt(q.a), dia: q.dia })]);
      if (v && /^[A-Z]{3}$/.test(v.ruta[0]) && /^[A-Z]{3}$/.test(v.ruta[1])) L.push(['Kayak', 'https://www.kayak.es/flights/' + v.ruta.join('-') + '/' + d + '/' + Math.min(9, n) + 'adults'], ['Trip.com', 'https://es.trip.com/flights/showfarefirst?dcity=' + v.ruta[0].toLowerCase() + '&acity=' + v.ruta[1].toLowerCase() + '&ddate=' + d + '&triptype=ow&class=y&quantity=' + Math.min(9, n)]); }
    L.push(['Rome2Rio', preusTram({ mode: '', de: nomCurt(q.de), a: nomCurt(q.a), dia: q.dia })]); }
  e.innerHTML = '<span>Compara-ho a</span>' + L.map(function(x){ return '<a target="_blank" rel="noopener" href="' + esc(x[1]) + '">' + x[0] + '</a>'; }).join(''); }
/* què es veu de la llista: l'ordre i els filtres */
function triats(){ var o = PR.ord, L = (PR.L || []).map(function(x, i){ return { x: x, i: i }; }), f = PR.fil, llit = PR.k === 'llits';
  if (f) L = L.filter(function(y){ return f === 'gratis' ? llit ? y.x.of.some(function(d){ return d.gratis; }) : y.x.gratis : f === 'casa' ? y.x.casa : (y.x.mitja || 'Vol') === f; });
  var v = function(x){ return llit ? o === 'preu' ? x.pp : o === 'nota' ? -(x.nota - (x.op < 40 ? 1 : 0)) * 100 + x.pp / 50 : notaLlit(x) : o === 'preu' ? x.pp : o === 'temps' ? x.min : notaCami(x); };
  return L.sort(function(a, b){ return v(a.x) - v(b.x); }); }
function estrella(n){ return '<span class="pr-n">★ ' + n.toLocaleString('ca-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '</span>'; }
function pintaPreus(){ var llit = PR.k === 'llits', q = PR.q, L = triats(), n = persones(), tots = PR.L || [], cos = $('#pr_cos'), T = triats.length, h = '';
  var xip = function(a, k, t, on){ return '<button type="button" data-' + a + '="' + k + '" aria-pressed="' + on + '">' + t + '</button>'; };
  var tipus = llit ? [] : unics(tots.map(function(x){ return x.mitja || 'Vol'; })), extra = llit ? (tots.some(function(x){ return x.of.some(function(d){ return d.gratis; }); }) ? xip('prfil', 'gratis', 'Cancel·lació gratis', PR.fil === 'gratis') : '') + (tots.some(function(x){ return x.casa; }) ? xip('prfil', 'casa', 'Cases i pisos', PR.fil === 'casa') : '') :
    tipus.length > 1 ? tipus.map(function(t){ return xip('prfil', t, icMode(t) + ' ' + (t === 'Vol' ? 'Avió' : t), PR.fil === t); }).join('') : '';
  $('#pr_fs').innerHTML = tots.length > 2 ? '<div role="group" aria-label="Ordre">' + (llit ? [['be', 'Qualitat-preu'], ['preu', 'Més barats'], ['nota', 'Més ben valorats']] : [['be', 'Recomanats'], ['preu', 'Més barats'], ['temps', 'Més ràpids']]).map(function(x){ return xip('prord', x[0], x[1], PR.ord === x[0]); }).join('') + '</div>' + (extra ? '<div role="group" aria-label="Filtres">' + extra + '</div>' : '') : '';
  if (!L.length) { cos.innerHTML = PR.fi ? '<div class="id-ko"><b>' + (PR.ko ? 'Ara mateix no hi ha resposta' : 'No s’ha trobat res per a aquests dies') + '</b><p>' + (PR.ko ? 'Comprova la connexió i torna-ho a provar.' : llit ? 'Prova amb més o menys habitacions, o mira-ho a Booking.com.' : 'Potser encara no hi ha els horaris d’aquest dia. Mira-ho als altres cercadors, aquí baix.') + '</p>' + (PR.ko ? '<button class="btn pri" type="button" data-prre="1">Tornar-ho a provar</button>' : '') + '</div>' : cos.innerHTML; return; }
  var tria = potEditar() || q.on, posat = q.on ? 'Triar-lo' : q.treu ? 'Canviar-lo per aquest' : 'A l’itinerari';
  /* tocar una opció obre la web on s'ha trobat. En tornar, es pot apuntar que ja està reservada */
  var peu = function(i, altres){ var vist = PR.vist === i && !q.on && potEditar(); return tria || altres ? '<div class="pr-b' + (vist ? ' vist' : '') + '">' + (vist ? '<p><b>Ja ho heu reservat?</b></p><button class="btn pri" type="button" data-prja="' + i + '">Sí, apuntar-ho</button><button class="btn sec" type="button" data-prtria="' + i + '">Encara no, desar-ho</button>' :
    (tria ? '<button class="pr-tr" type="button" data-prtria="' + i + '"><i aria-hidden="true">' + (q.on ? '✓' : '＋') + '</i>' + posat + '</button>' : '') + altres) + '</div>' : ''; };
  h = L.slice(0, PR.max).map(function(y){ var x = y.x;
    if (llit) { var d = x.of[0]; return '<article class="pr-h"><a class="pr-go" target="_blank" rel="noopener" data-prgo="' + y.i + '" href="' + esc(d.url) + '" title="Obrir ' + esc(x.nom) + ' a ' + esc(d.web) + '">' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '<i class="pr-sf" aria-hidden="true">' + icE('🏨') + '</i>') +
      '<span class="pr-x"><b class="pr-t">' + esc(x.nom) + '</b><small>' + punts([x.nota ? estrella(x.nota) + (x.op ? ' (' + x.op.toLocaleString('ca-ES') + ')' : '') : '', esc(x.zona), x.lluny != null && !x.zona ? 'a ' + (x.lluny < .95 ? Math.round(x.lluny * 10) * 100 + ' m' : x.lluny.toLocaleString('ca-ES', { maximumFractionDigits: 1 }) + ' km') + ' del centre' : '', x.casa ? 'casa o pis' : ''], true) + '</small>' +
      (d.gratis || d.esm ? '<small class="pr-be">' + punts([d.gratis ? 'Cancel·lació gratis' : '', d.esm ? 'Esmorzar inclòs' : '']) + '</small>' : '') + '</span>' +
      '<span class="pr-p"><b>' + diners(x.pp) + '</b><small>per persona i nit</small><small>' + diners(x.tot) + ' a ' + esc(d.web) + ' ' + ICO_FORA + '</small></span></a>' +
      peu(y.i, x.of.slice(1, 4).map(function(o){ return '<a class="pr-of" target="_blank" rel="noopener" data-prgo="' + y.i + '" href="' + esc(o.url) + '">' + esc(o.web) + ' <b>' + diners(o.tot) + '</b></a>'; }).join('')) + '</article>'; }
    var mes = x.d1 > x.d0 ? '<sup>+' + (x.d1 - x.d0) + '</sup>' : '', det = [x.k === 'vol' ? x.ruta.join(' → ') : x.classe, x.via.length ? 'per ' + x.via.join(' i ') : '', x.bossa, x.gratis ? 'cancel·lació gratis' : '', x.nota ? '★ ' + x.nota.toLocaleString('ca-ES', { maximumFractionDigits: 1 }) : '', x.poc ? 'queden pocs llocs' : ''];
    return '<article class="pr-v"><a class="pr-go pr-l" target="_blank" rel="noopener" data-prgo="' + y.i + '" href="' + esc(x.url) + '" title="Obrir-ho a ' + x.web + '"><i class="rv-ic m-' + modeDe(x.tipus) + '" aria-hidden="true">' + (x.k === 'vol' ? volAmbLogo(codiAer(x.comp[0], x.num)) : ambLogo(icE(x.ic), logoCia({ companyia: x.comp[0], tipus: x.tipus }, 'curt'))) + '</i><span class="pr-x"><b>' + x.h0 + ' – ' + x.h1 + mes + '</b><small>' + punts([x.comp.join(' + '), x.esc ? plural(x.esc, 'escala', 'escales') : x.k === 'vol' ? 'directe' : '', x.min ? dur(x.min) : '']) + '</small><small class="pr-de">' + punts(det) + '</small></span><span class="pr-p"><b>' + diners(x.pp) + '</b><small>per persona</small><small>a ' + x.web + ' ' + ICO_FORA + '</small></span></a>' + peu(y.i, '') + '</article>'; }).join('');
  cos.innerHTML = h + (L.length > PR.max ? '<button class="linkbtn tg-mes" type="button" data-prmes="1">Veure’n més (' + (L.length - PR.max) + ')</button>' : '') + (PR.fi ? '' : '<p class="pr-fi">Buscant-ne més…</p>'); }

/* ---------- el que es tria ---------- */
function planLlit(h, q){ var adr = h.nom + ', ' + (h.zona || nomCurt(q.lloc)), d = h.of[0]; return { k: 'allotjaments', o: { nom: h.nom, tipus: h.casa ? 'Casa / Airbnb' : '', ciutat: q.lloc, pais: q.pais || '', adreca: adr, entrada: ds(q.de), sortida: ds(q.a), plataforma: d.web, est: Math.round(h.pp * 100) / 100, preu: Math.round(h.tot * 100) / 100, hab: q.hab, nota: h.nota, url: d.url, fer: q.fer || [] }, ll: h.lat ? { clau: '@' + adr, lat: h.lat, lon: h.lon, nom: h.nom } : null }; }
function planCami(x, q){ return { k: 'transports', o: { tipus: x.tipus, origen: q.de, desti: q.a, companyia: x.comp.join(' + '), num: x.num, dataSortida: ds(x.d0), horaSortida: x.h0, dataArribada: ds(x.d1), horaArribada: x.h1, escales: x.escales || [], dur: dur(x.min), plataforma: x.web, est: Math.round(x.pp * 100) / 100, preu: Math.round(x.pp * persones() * 100) / 100, url: x.url } }; }
function triaPreu(i){ var x = PR.L[i], q = PR.q, llit = PR.k === 'llits', p; if (!x) return;
  if (q.on) { p = q.on.p; posaReal(p, x); suma(q.on.o); tornaIdees(); return; }
  p = llit ? planLlit(x, q) : planCami(x, q); PR = null;
  desarAmb(call('webPlans', [p], q.treu ? [q.treu] : null, p.ll ? [p.ll] : []), 'Posat a l’itinerari').then(function(){ setTimeout(function(){ var L = llista(p.k).filter(function(o){ return o.pla && o.url === p.o.url; })[0]; if (L) anarA(cardId(llit ? 'A' : 'T', L.id)); }, 1300); }).catch(function(){}); }
/* ja està reservat: el formulari de sempre, ple amb el que ja se sap */
function apuntaPreu(i){ var x = PR.L[i], q = PR.q, llit = PR.k === 'llits', p = llit ? planLlit(x, q) : planCami(x, q), vell = q.treu && llista(p.k).filter(function(o){ return o.id === q.treu; })[0]; PR = null;
  formulari(p.k, Object.assign({}, vell || {}, p.o, { pla: 1, id: vell ? vell.id : '' })); var a = $('#f_adreca'); if (a && p.ll) a._ll = { lat: p.ll.lat, lon: p.ll.lon, nom: p.ll.nom }; }
function jaTinc(){ var q = PR.q, llit = PR.k === 'llits'; PR = null; formulari(llit ? 'allotjaments' : 'transports'); omple(llit ? ['A', q.lloc, '', ds(q.de), ds(q.a)] : ['T', q.de, q.a, ds(q.dia)]); }
function tornaIdees(){ var on = PR && PR.q.on; PR = null; if (!on) { tancar(); return; } obreIdees(on.f.id); var x = IDEES[on.f.clau], a = x && $('[data-ido="' + x.R.indexOf(on.o) + '"]'); if (a) { var s = $('.sheet'), y = a.getBoundingClientRect().top - s.getBoundingClientRect().top; s.scrollTop += y - $('.sheet>header').offsetHeight - 10; } }   // on s'era

/* ---------- a les idees: cada pas, amb el preu de debò ---------- */
function posaReal(p, x){ if (p.t === 't') { p.r = x; p.preu = x.pp; p.hores = x.min / 60; p.mode = x.mitja || 'Vol'; } else { p.r = x; p.preu = x.pp; } p.est = 0; }
function suma(o){ o.tr = o.ni = 0; o.S.forEach(function(p){ if (p.t === 't') o.tr += p.preu; else o.ni += p.preu * p.nits; }); o.tot = o.tr + o.ni; }
/* en una idea que ja es veu, es busquen els preus que falten. Els desplaçaments curts dins d'un mateix lloc es queden amb l'aproximat */
function preusIdea(f, o, pinta){ if (o.mirat) return; o.mirat = true; o.falten = 0;
  o.S.forEach(function(p){ if (p.r) return; var F = null;
    if (p.t === 'n') { var q = { lloc: p.lloc, pais: p.pais, ll: p.ll, de: p.de, a: p.a, hab: habitacions() }; F = function(){ return primersLlits(q).then(function(L){ return L.slice().sort(function(a, b){ return notaLlit(a) - notaLlit(b); })[0]; }); }; }
    else if (p.A && p.B && km(p.A, p.B) > 25) F = function(){ return buscaCamins({ de: p.de, a: p.a, dia: p.dia, llde: p.A, lla: p.B }).then(function(L){ var M = L.filter(function(x){ return (x.mitja || 'Vol') === p.mode; }); return (M.length ? M : L).slice().sort(function(a, b){ return notaCami(a) - notaCami(b); })[0]; }); };
    if (!F) return; p.mirant = true; o.falten++; F().then(function(x){ if (x) posaReal(p, x); }, function(){}).then(function(){ p.mirant = false; o.falten--; suma(o); pinta(o); }); });
  pinta(o); }

document.addEventListener('click', function(e){ var t = e.target.closest('[data-prllits],[data-prcamins],[data-pri],[data-prord],[data-prfil],[data-prtria],[data-prmes],[data-prhab],[data-prnits],[data-prdia],[data-prtorna],[data-prgo],[data-prja],[data-prjatinc],[data-prre]'); if (!t || !D) return; var d = t.dataset, x, p, s = function(){ $('.sheet').scrollTop = 0; };
  if (d.prllits) { x = d.prllits.split('|'); obreLlits({ lloc: x[0], de: +x[1], a: +x[2], treu: x[3] || '', pais: x[4] || '', fins: +x[5] || 0 }); return; }
  if (d.prcamins) { x = d.prcamins.split('|'); obreCamins({ de: x[0], a: x[1], dia: +x[2], treu: x[3] || '' }); return; }
  if (d.pri) { x = d.pri.split(':'); var o = IDEES[IDEA_F.clau].R[+x[0]], on = { f: IDEA_F, o: o, p: p = o.S[+x[1]] }; o.ob = true; if (p.t === 'n') obreLlits({ lloc: p.lloc, pais: p.pais, ll: p.ll, de: p.de, a: p.a, fer: p.fer, on: on }); else obreCamins({ de: p.de, a: p.a, dia: p.dia, llde: p.A, lla: p.B, on: on }); return; }
  if (!PR) return;
  if (d.prord) { PR.ord = d.prord; PR.max = 8; pintaPreus(); } else if (d.prfil) { PR.fil = PR.fil === d.prfil ? '' : d.prfil; PR.max = 8; pintaPreus(); }
  else if (d.prtria) triaPreu(+d.prtria); else if (d.prmes) { PR.max += 12; pintaPreus(); }
  else if (d.prgo) { x = PR; setTimeout(function(){ if (PR === x) { PR.vist = +d.prgo; pintaPreus(); } }, 400); }   // l'enllaç s'obre sol, en una pestanya nova
  else if (d.prja) apuntaPreu(+d.prja); else if (d.prjatinc) jaTinc();
  else if (d.prnits) { PR.q.a += +d.prnits; pintaFinestra(); cercaPreus(); }
  else if (d.prhab) { PR.q.hab += +d.prhab; memo('hab', PR.q.hab); pintaFinestra(); cercaPreus(); } else if (d.prdia) { PR.q.dia += +d.prdia; pintaFinestra(); cercaPreus(); }
  else if (d.prtorna) tornaIdees(); else if (d.prre) cercaPreus(); });
document.addEventListener('error', function(e){ var x = e.target; if (x.tagName === 'IMG' && x.parentNode && x.parentNode.classList && x.parentNode.classList.contains('pr-h')) x.outerHTML = '<i class="pr-sf" aria-hidden="true">' + icE('🏨') + '</i>'; }, true);

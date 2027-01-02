/* =================== IDEES AMB IA ===================
   Als forats de l'itinerari (nits per decidir, llocs sense allotjament, trajectes que falten) es poden demanar idees a una IA gratuïta i sense registre.
   Només s'hi envia la ruta (llocs i dates), quants sou i el preu mitjà de les nits: cap nom, cap reserva ni cap adreça.
   La web no se'n refia a cegues: comprova que les nits quadrin, busca cada lloc al mapa i corregeix els trajectes i preus que no poden ser.
   Una idea es pot posar a l'itinerari com a «per reservar» (no compta als diners) o desar com a nota perquè la vegi el grup. */
var IDEES = {}, IDEA_F = null;   // les respostes de cada forat, per no tornar-les a demanar · el forat que s'està mirant

/* ---------- la IA: serveis gratuïts que contesten sense clau. Si un no contesta, es prova el següent ---------- */
var IA_KILO = 'https://api.kilo.ai/api/gateway', IA_LLISTA = null;
var IA_PREF = ['reflection/beam-contributor', 'particle-ai/particle-1:free', 'nvidia/nemotron-3.5-super-vl:free', 'prime-intellect/intellect-4:free', 'kilo-auto/free'];
function iaCua(){
  if (!IA_LLISTA) IA_LLISTA = fetch(IA_KILO + '/models').then(function(r){ return r.json(); }).then(function(j){ return (j.data || []).map(function(m){ return m; }); }).catch(function(){ IA_LLISTA = null; return []; });
  return IA_LLISTA.then(function(L){ var ids = L.map(function(m){ return m.id; });
    // els de sempre que encara hi siguin i, per si la llista canvia, qualsevol altre de gratuït que serveixi per escriure
    var P = IA_PREF.filter(function(x){ return !ids.length || ids.indexOf(x) >= 0; }), alt = L.filter(function(m){ return /:free$/.test(m.id) && P.indexOf(m.id) < 0 && +m.context_length >= 1e5 && !/tool|cod(e|er)\b|lyria|embed|guard|rerank|image|audio|omni|1\.7b/i.test(m.id); }).map(function(m){ return m.id; });
    return P.slice(0, 3).concat(['pollinations'], P.slice(3), alt).slice(0, 8); }); }
function iaUna(model, msgs, ms){
  var poll = model === 'pollinations', ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function(){ if (ctl) ctl.abort(); }, ms);
  var cos = { model: poll ? 'openai-fast' : model, messages: msgs, max_tokens: 6000, temperature: .6 }; if (!poll) cos.reasoning = /intellect/.test(model) ? { effort: 'low' } : { enabled: false };
  return fetch(poll ? 'https://text.pollinations.ai/openai' : IA_KILO + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cos), signal: ctl ? ctl.signal : undefined })
    .then(function(r){ if (!r.ok) throw new Error('IA ' + r.status); return r.json(); }).then(function(j){ clearTimeout(t); var m = ((j.choices || [])[0] || {}).message || {}; if (!m.content) throw new Error('IA buida'); return String(m.content); }, function(e){ clearTimeout(t); throw e; }); }
/* es pregunta al primer; si triga o contesta malament, també al següent, i val la primera resposta bona */
function iaPregunta(msgs, val){
  return iaCua().then(function(cua){ return new Promise(function(ok, ko){ var fet = false, actius = 0, T = [];
    var acaba = function(){ fet = true; T.forEach(clearTimeout); }, seguent = function(){ if (fet) return; var m = cua.shift(); if (!m) { if (!actius) { acaba(); ko(new Error('La IA gratuïta no contesta.')); } return; } actius++;
      iaUna(m, msgs, 75000).then(function(t){ var v = val(t); if (!v) throw new Error('resposta que no serveix'); if (!fet) { acaba(); ok(v); } }).catch(function(e){ if (window.console) console.info('idees:', m, e && e.message); }).then(function(){ actius--; if (!fet) seguent(); }); };
    seguent(); [16000, 34000].forEach(function(x){ T.push(setTimeout(seguent, x)); }); }); }); }

/* ---------- què falta al viatge ---------- */
function foratsIdees(N){ var L = [];
  N.forEach(function(x, j){
    if (x.t === 'falta' && (x.nits || (x.c0 && x.c1))) L.push(x.nits ? { id: 'f-' + j, k: 'ruta', de: x.B[0].de, a: x.B[x.B.length - 1].a, nits: x.nits, c0: x.c0 || (N[j - 1] || {}).c || '', c1: x.c1 || (N[j + 1] || {}).c || '', sense: x.sense,
      nou: pasT(N, j - 1) === 'hi arribeu', fi: pasT(N, j + 1) === 'en sortiu' } : { id: 'f-' + j, k: 'com', de: x.n0, a: x.n1, nits: 0, c0: x.c0, c1: x.c1, sense: true });
    else if (x.t === 'parada' && x.B.length) L.push({ id: 'p-' + x.i, k: 'zona', lloc: x.c, de: x.B[0].de, a: x.B[x.B.length - 1].a, nits: quantesNits(x.B), c0: x.c, c1: x.c }); });
  L.forEach(function(f){ f.clau = [f.k, f.c0, f.c1, f.de, f.a, f.nits].join('|'); }); return L; }
function titolForat(f){ return f.k === 'com' ? esc(deN(f.c0)).replace(/^d/, 'D') + ' a ' + esc(f.c1) : nitsT(f.nits) + (f.k === 'zona' ? ' a ' + esc(f.lloc) : ' per decidir'); }
function subForat(f){ return [f.k === 'com' ? (f.de === f.a ? fdC(f.de) : rangCurt(f.de, f.a)) : rangCurt(f.de, f.a), f.k === 'ruta' && f.c0 && f.c1 ? 'de ' + f.c0 + ' a ' + f.c1 : '', plural(membres().length || 1, 'persona', 'persones')]; }

/* ---------- la pregunta ---------- */
function llarga(n){ var d = dd(n), M = ['de gener', 'de febrer', 'de març', 'd’abril', 'de maig', 'de juny', 'de juliol', 'd’agost', 'de setembre', 'd’octubre', 'de novembre', 'de desembre']; return d.getUTCDate() + ' ' + M[d.getUTCMonth()] + ' de ' + d.getUTCFullYear(); }
function contextViatge(N, f){ var r = rang(), n = membres().length || 1, q = [], L = ['Viatge en grup de ' + n + (n === 1 ? ' persona' : ' persones') + ', del ' + llarga(r[0]) + ' al ' + llarga(r[1]) + '. La ruta que ja tenen, en ordre:'];
  N.forEach(function(x, j){ var aqui = f.id === (x.t === 'falta' ? 'f-' + j : 'p-' + x.i) ? '  <-- AIXÒ ÉS EL QUE HAS DE RESOLDRE' : '';
    if (x.t === 'casa') L.push('- ' + (x.fi ? 'Tornada a ' : 'Surten de ') + x.c + (x.n != null ? ' el ' + curtDia(x.n) : ''));
    else if (x.t === 'tram') L.push('- ' + curtDia(x.l.d0) + ': ' + (x.l.t.tipus || 'transport') + ' de ' + x.l.o + ' a ' + x.l.de + (x.l.h0 ? ', surt a les ' + x.l.h0 : '') + (x.l.h1 ? ', arriba ' + (x.l.d1 > x.l.d0 ? 'el ' + curtDia(x.l.d1) + ' ' : '') + 'a les ' + x.l.h1 : ''));
    else if (x.t === 'parada') { x.H.forEach(function(h){ var p = perPers(h), k = dn(h.sortida) - dn(h.entrada); if (p > 0 && k > 0) q.push(p / k); }); L.push('- ' + rangCurt(x.de, x.a) + ': ' + x.c + (x.nits ? ', ' + nitsT(x.nits) + (x.B.length ? (quantesNits(x.B) === x.nits ? ', sense allotjament' : ', una part sense allotjament') : '') : ', ' + ({ 'hi arribeu': 'hi arriben', 'en sortiu': 'en surten' }[pasT(N, j)] || 'de pas')) + aqui); }
    else if (x.t === 'falta') L.push('- ' + (x.nits ? rangCurt(x.B[0].de, x.B[x.B.length - 1].a) + ': ' + nitsT(x.nits) + ' SENSE DECIDIR' : 'Sense transport de ' + x.c0 + ' a ' + x.c1) + aqui); });
  if (q.length) L.push('Fins ara paguen uns ' + Math.round(q.reduce(function(a, b){ return a + b; }, 0) / q.length) + ' ' + opc('moneda') + ' per persona i nit.');
  return L.join('\n'); }
var IA_SIS = 'Ets un expert en rutes de viatge per a grups d’amics amb pressupost ajustat. Coneixes bé la geografia i saps quins vols, trens, busos i ferris existeixen de debò i quant costen. Respons NOMÉS amb un objecte JSON vàlid, sense cap text abans ni després. Tots els textos, en català correcte i natural.';
function preguntaIdees(N, f, gust, abans){
  // si el dia que s'acaba el forat se surt d'hora d'aquell lloc, l'última nit s'ha de dormir allà
  var aviat = f.k === 'ruta' && f.c1 && N.T.filter(function(l){ return l.d0 === f.a && l.h0 && hm(l.h0) < 840 && pla(l.o) === pla(f.c1); })[0];
  var mon = opc('moneda'), mes = MO_LL[dd(f.de).getUTCMonth()], t = contextViatge(N, f) + '\n\n';
  if (f.k === 'com') t += 'Digues 2 o 3 maneres reals d’anar ' + deN(f.c0) + ' a ' + f.c1 + (f.de === f.a ? ' el ' + llarga(f.de) : ' entre el ' + llarga(f.de) + ' i el ' + llarga(f.a)) + ', de la més recomanable a la menys. "etapes" ha de ser una llista buida i tot el trajecte va a "final".\n';
  else if (f.k === 'zona') t += 'Són a ' + f.lloc + ' del ' + llarga(f.de) + ' al ' + llarga(f.a) + ' i no saben on dormir. Proposa 3 maneres diferents de repartir exactament ' + nitsT(f.nits) + ' entre pobles o zones de ' + f.lloc + ' i illes o llocs molt propers. Cada etapa és un poble o zona on dormir.\n';
  else t += 'Falta decidir del ' + llarga(f.de) + ' al ' + llarga(f.a) + ': exactament ' + nitsT(f.nits) + '.' + (f.nou ? ' Acaben d’arribar a ' + f.c0 + ' i encara no hi tenen cap nit: la primera etapa ha de ser allà o a prop (si és una illa o una regió, digues quin poble o zona).' : f.c0 ? ' Se surt de ' + f.c0 + '.' : '') + (f.c1 ? ' S’ha d’acabar arribant a ' + f.c1 + ' el ' + curtDia(f.a) + '.' : '') + (aviat ? ' Com que el ' + curtDia(f.a) + ' hi agafen un ' + String(aviat.t.tipus || 'transport').toLowerCase() + ' a les ' + aviat.h0 + (hm(aviat.h0) < 300 ? ' de la matinada, el vespre abans ja han de ser a ' + f.c1 + ': posa-la com a última etapa, un sol cop, amb almenys 1 nit.' : ', l’última nit l’han de dormir a ' + f.c1 + ' (posa-la com a última etapa) o a menys d’una hora.') : '') + '\nProposa 3 rutes diferents de debò (per exemple, una de clàssica, una de més barata i una de més aventurera).' + (function(){ var L = [f.nou ? '' : f.c0, aviat || f.fi ? '' : f.c1].filter(Boolean); return L.length ? ' No hi posis ' + L.join(' ni ') + ' com a etapa.' : ''; })() + '\n';
  t += 'Condicions:\n' + (f.nits ? '- La suma de "nits" de cada opció ha de ser exactament ' + f.nits + '. Com a màxim ' + (f.nits <= 3 ? 2 : f.nits <= 6 ? 3 : 4) + ' etapes: que no es passin el viatge fent maletes.\n' : '') +
    '- Entre dos llocs, només un transport que existeixi de debò i sigui raonable: a partir d’uns 600 km, en avió. Tingues en compte per on queda cada lloc i no facis voltes.\n- Pensa en el temps que hi sol fer al ' + mes + ' i, si importa, digues-ho al resum.\n- Preus realistes per persona, en ' + (mon === '€' ? 'euros' : mon) + ', per al ' + mes + ': bitllets només d’anada amb equipatge de mà; allotjament senzill compartit per a un grup. "preu_nit" és el que costa una nit a cada persona en aquell lloc: no hi posis el mateix a tot arreu.\n- El nom de cada lloc, tal com surt als mapes. Cap paraula en anglès als textos.\n';
  if (gust) t += '- El grup demana: ' + gust + '\n';
  if (abans && abans.length) t += '- Ja els has proposat això, busca coses diferents: ' + abans.join('; ') + '\n';
  return t + 'Format:\n{"opcions":[{"titol":"màxim 5 paraules","resum":"una frase de màxim 22 paraules que digui per què val la pena","etapes":[{"mode":"Vol","hores":NÚMERO,"preu":NÚMERO,"lloc":"nom del lloc","pais":"país","nits":NÚMERO,"preu_nit":NÚMERO,"fer":["pla concret i curt","pla concret i curt","pla concret i curt"]}],"final":{"mode":"Bus","hores":NÚMERO,"preu":NÚMERO}}]}\n' +
    'A cada etapa, "mode", "hores" i "preu" són com s’hi arriba des del lloc d’abans' + (f.k === 'zona' ? ' (la primera, des d’on arriben)' : '') + '. "final" és com es va de l’última etapa ' + (f.k === 'zona' ? 'fins on han d’agafar el transport següent' : f.c1 ? 'fins a ' + f.c1 : 'al lloc següent') + '. "mode" és un de: Vol, Bus, Tren, Vaixell, Minibus' + ((membres().length || 1) > 4 ? '' : ', Taxi') + '.'; }
var MO_LL = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];

/* ---------- la resposta: es llegeix, es comprova i s'hi posen les dates ---------- */
var IA_MODES = { vol: 'Vol', avio: 'Vol', bus: 'Bus', autobus: 'Bus', tren: 'Tren', vaixell: 'Vaixell', ferri: 'Vaixell', ferry: 'Vaixell', barca: 'Vaixell', minibus: 'Minibus', furgoneta: 'Minibus', taxi: 'Taxi', cotxe: 'Taxi' };
function iaMode(m){ var t = IA_MODES[pla(m).split(/[^a-z]/)[0]] || ''; return t === 'Taxi' && (membres().length || 1) > 4 ? 'Minibus' : t; }   // un grup gran no hi cap, en un taxi
function iaNum(x){ var v = typeof x === 'number' ? x : parseFloat(String(x == null ? '' : x).replace(',', '.').replace(/[^\d.]/g, '')); return v >= 0 && isFinite(v) ? v : 0; }
function iaText(x, n){ return String(x == null ? '' : x).replace(/\s+/g, ' ').replace(/[<>]/g, '').trim().slice(0, n); }
function llegeixIdees(t, f){
  var i = t.indexOf('{'), j = t.lastIndexOf('}'), o; if (i < 0 || j < i) return null; t = t.slice(i, j + 1);
  try { o = JSON.parse(t); } catch (e) { try { o = JSON.parse(t.replace(/,\s*([}\]])/g, '$1')); } catch (e2) { return null; } }
  var R = (Array.isArray(o.opcions) ? o.opcions : []).slice(0, 4).map(function(x){
    var E = (Array.isArray(x.etapes) ? x.etapes : []).map(function(e){ return { mode: iaMode(e.mode), hores: iaNum(e.hores), preu: iaNum(e.preu), lloc: iaText(e.lloc, 40), pais: iaText(e.pais, 30), nits: Math.round(iaNum(e.nits)), preu_nit: iaNum(e.preu_nit), fer: (Array.isArray(e.fer) ? e.fer : []).slice(0, 4).map(function(y){ return iaText(y, 70); }).filter(Boolean) }; }).filter(function(e){ return e.lloc && e.nits > 0; }).reduce(function(L, e){ var u = L[L.length - 1]; if (u && pla(u.lloc) === pla(e.lloc)) { u.nits += e.nits; u.fer = u.fer.concat(e.fer).slice(0, 4); } else L.push(e); return L; }, []);   // dues etapes seguides al mateix lloc són una de sola
    var s = E.reduce(function(a, e){ return a + e.nits; }, 0), d = f.nits - s;
    if (f.nits) { if (!E.length || Math.abs(d) > 2) return null; if (d) { var g = E.slice().sort(function(a, b){ return b.nits - a.nits; })[0]; if (g.nits + d < 1) return null; g.nits += d; } } else E = [];   // si s'ha descomptat d'una nit, es quadra a l'etapa més llarga
    var fi = x.final && iaMode(x.final.mode) ? { mode: iaMode(x.final.mode), hores: iaNum(x.final.hores), preu: iaNum(x.final.preu) } : null; if (!f.nits && !fi) return null;
    return { titol: iaText(x.titol, 60) || E.map(function(e){ return e.lloc; }).join(' i '), resum: iaText(x.resum, 220), E: E, fi: fi }; }).filter(Boolean);
  return R.length ? R : null; }
/* on és un lloc: el que ja sap el viatge o el cercador de llocs (en tres llengües). Un poblet que no surt enlloc, a OpenStreetMap */
function onIdea(nom, pais, ref){ var l = llocDe(nom); if (l) return Promise.resolve([l.lat, l.lon]); if (!nom) return Promise.resolve(null);
  var prop = ref ? { lat: ref[0], lon: ref[1] } : null, n = pla(nom), pp = pla(pais || ''), lluny = function(x){ return ref ? km([x.lat, x.lon], ref) : 0; }, ll = function(x){ return x ? [x.lat, x.lon] : null; };
  return primerLloc(nom, prop).then(function(R){
    // el mateix nom i, si se sap, el mateix país; si n'hi ha dos d'igual de coneguts, el que queda més a prop de la ruta (de Kuta n'hi ha una a Bali i una a Lombok)
    var M = R.filter(function(x){ return (x.noms || [x.nom]).some(function(y){ return pla(y) === n; }); }), P = pp ? M.filter(function(x){ return pla(x.pais || '') === pp; }) : []; if (P.length) M = P;
    M = M.filter(function(x){ return x.pt > M[0].pt - 15; }).sort(function(a, b){ return lluny(a) - lluny(b); }); if (M[0] && lluny(M[0]) < 4000) return ll(M[0]);
    return cercaPhoton(nom + (pais ? ', ' + pais : ''), prop).then(function(O){ var Z = O.filter(function(x){ return x.pob && pla(x.nom) === n; }).sort(function(a, b){ return lluny(a) - lluny(b); }); return ll(Z[0] || M[0] || O[0] || R[0]); }, function(){ return ll(M[0] || R[0]); }); }).catch(function(){ return null; }); }
/* un trajecte que no pot ser (un bus de 1.500 km, un vol de mitja hora a 5 €…) es corregeix segons la distància */
function posaTram(p, A, B){ if (!A || !B) return p; p.A = A; p.B = B; var d = km(A, B) * 1.25, recta = km(A, B);
  if (p.mode !== 'Vol' && recta > 750) { p.mode = 'Vol'; p.hores = 0; p.preu = 0; } else if (p.mode === 'Vol' && recta < 110) { p.mode = 'Bus'; p.hores = 0; p.preu = 0; }
  var v = { Vol: 760, Bus: 52, Minibus: 55, Taxi: 58, Tren: 65, Vaixell: 32 }[p.mode] || 50, h0 = p.mode === 'Vol' ? .7 + recta / v : d / v + .2; if (!(p.hores >= h0 * .5 && p.hores <= h0 * 3)) p.hores = h0;
  var q = p.mode === 'Vol' ? [22 + recta * .012, 110 + recta * .13] : [1, 12 + d * (p.mode === 'Taxi' ? .9 : .28)], mig = p.mode === 'Vol' ? 42 + recta * .034 : 2 + d * .055; if (!(p.preu >= q[0] && p.preu <= q[1])) p.preu = Math.round(mig);
  p.km = Math.round(recta); return p; }
function comprovaIdees(R, f){
  var ini = f.k === 'zona' ? Promise.resolve(null) : onIdea(f.c0), fi = f.k === 'zona' ? Promise.resolve(null) : onIdea(f.c1);
  return Promise.all([ini, fi, f.k === 'zona' ? onIdea(f.lloc) : null]).then(function(I){ var ref = I[2] || I[0] || I[1], ja = {}; return Promise.all([I[0], I[1]].concat(R.map(function(x){ return Promise.all(x.E.map(function(e){ var k = pla(e.lloc + '|' + e.pais); return ja[k] = ja[k] || onIdea(e.lloc, e.pais, ref); })); }))); }).then(function(P){
    return R.map(function(x, n){ var Q = P[n + 2], abans = P[0], dia = f.de, de = f.c0, S = [], ref = P[0] || P[1] || (llocDe(f.lloc) ? [llocDe(f.lloc).lat, llocDe(f.lloc).lon] : null);
      if (Q.some(function(q){ return q && ref && km(q, ref) > 9000; })) return null;   // un lloc amb el mateix nom a l'altra punta del món
      x.E.forEach(function(e, i){
        if (e.mode && !(f.k === 'zona' && !i && pla(e.lloc) === pla(f.lloc))) S.push(posaTram({ t: 't', mode: e.mode, hores: e.hores, preu: e.preu, de: de, a: e.lloc, dia: dia }, abans, Q[i]));
        S.push({ t: 'n', lloc: e.lloc, pais: e.pais, de: dia, a: dia + e.nits, nits: e.nits, preu: e.preu_nit, fer: e.fer, ll: Q[i] }); dia += e.nits; de = e.lloc; abans = Q[i] || null; });
      if (x.fi && f.c1 && !(x.E.length && pla(x.E[x.E.length - 1].lloc) === pla(f.c1) && f.k !== 'zona')) S.push(posaTram({ t: 't', mode: x.fi.mode, hores: x.fi.hores, preu: x.fi.preu, de: de, a: f.c1, dia: dia, fi: 1 }, abans, P[1]));
      var tr = S.reduce(function(a, p){ return a + (p.t === 't' ? p.preu : 0); }, 0), ni = S.reduce(function(a, p){ return a + (p.t === 'n' ? p.preu * p.nits : 0); }, 0);
      return { titol: x.titol, resum: x.resum, S: S, tr: tr, ni: ni, tot: tr + ni }; }).filter(Boolean); }); }

/* ---------- els preus d'avui: el cercador de cada cosa, amb les dates i les persones ja posades ---------- */
function preusTram(p){ var u = function(x){ return encodeURIComponent(String(x).split(/[,(]/)[0].trim().replace(/\s+/g, '-')); };
  return p.mode === 'Vol' ? 'https://www.google.com/travel/flights?hl=ca&curr=' + monedaBase() + '&q=' + encodeURIComponent('Flights from ' + p.de + ' to ' + p.a + ' on ' + ds(p.dia) + ' one way') : 'https://www.rome2rio.com/map/' + u(p.de) + '/' + u(p.a); }
function preusNits(p){ var n = membres().length || 1; return 'https://www.booking.com/searchresults.html?ss=' + encodeURIComponent([p.lloc, p.pais].filter(Boolean).join(', ')) + '&checkin=' + ds(p.de) + '&checkout=' + ds(p.a) + '&group_adults=' + n + '&no_rooms=' + (p.hab || Math.max(1, Math.ceil(n / 4))) + '&group_children=0'; }
function preguntaGoogle(f, gust){ var n = membres().length || 1, q = 'Som ' + n + ' amics. ' + (f.k === 'com' ? 'Com podem anar ' + deN(f.c0) + ' a ' + f.c1 + ' el ' + llarga(f.de) + '?' : f.k === 'zona' ? 'Serem a ' + f.lloc + ' del ' + llarga(f.de) + ' al ' + llarga(f.a) + ' (' + nitsT(f.nits) + '). Com repartim les nits i on dormim?' :
  'Del ' + llarga(f.de) + ' al ' + llarga(f.a) + ' (' + nitsT(f.nits) + ') hem d’anar ' + deN(f.c0) + ' a ' + f.c1 + '. Quines rutes ens proposes, amb parades entremig?') + (gust ? ' Volem: ' + gust + '.' : '') + ' Digues els preus actuals dels vols i de l’allotjament, per persona i per a tots ' + n + '.';
  return 'https://www.google.com/search?udm=50&hl=ca&q=' + encodeURIComponent(q); }

/* ---------- la finestra ---------- */
function horesT(h){ var m = Math.round(h * 60 / 5) * 5; return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); }
function aprox(v){ return '≈ ' + (v >= 20 ? Math.round(v / 5) * 5 : Math.round(v)).toLocaleString('ca-ES') + ' ' + opc('moneda'); }
/* la marca de tot el que porta a la IA. Es veu abans de tocar-ho, i és sempre la mateixa: els botons, les finestres i les files. El que no en fa servir, no la porta */
var IA_M = '<span class="ia-m" title="Amb l’ajuda d’una IA"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3.2c.5 4.6 2.2 6.3 6.8 6.8-4.6.5-6.3 2.2-6.8 6.8-.5-4.6-2.2-6.3-6.8-6.8C7.800 9.500 9.500 7.800 10 3.200zM18.300 13.600c.3 2.600 1.200 3.500 3.800 3.800-2.600.3-3.500 1.200-3.800 3.800-.3-2.600-1.200-3.500-3.800-3.800 2.600-.3 3.500-1.200 3.800-3.800z"/></svg>IA</span>';
var ICO_IA = '<svg class="ico-ia" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M10 3.2c.5 4.6 2.2 6.3 6.8 6.8-4.6.5-6.3 2.2-6.8 6.8-.5-4.6-2.2-6.3-6.8-6.8C7.800 9.500 9.500 7.800 10 3.200zM18.300 13.600c.3 2.600 1.200 3.500 3.800 3.800-2.600.3-3.500 1.200-3.800 3.800-.3-2.600-1.200-3.500-3.800-3.800 2.600-.3 3.500-1.200 3.800-3.800z"/></svg>';
/* si ja se sap on o cap a on, també es pot buscar directament, sense la IA */
function cercaIdea(f){ var at = f.k === 'zona' ? cercaLlit(f.lloc, f.de, f.a) : f.k === 'com' ? cercaCami(f.c0, f.c1, f.a) : f.nou && f.c0 ? cercaLlit(f.c0, f.de, Math.min(f.de + 3, f.a), '', '', f.a) : '';
  return at ? '<button type="button" class="id-bu" ' + at + '>' + ICO_LUPA + '<span>' + (f.k === 'com' ? 'Buscar com anar-hi' : 'Buscar allotjament a ' + esc(nomCurt(f.k === 'zona' ? f.lloc : f.c0))) + '</span>' + CHEV + '</button>' : ''; }
function obreIdees(id){
  var N = rutaIti(), F = foratsIdees(N), f = F.filter(function(x){ return x.id === id; })[0] || F[0]; if (!f) { toast('Ja no falta res per decidir.'); return; } IDEA_F = f;
  obrirFull('Idees', '<section class="id-cap">' + (F.length > 1 ? '<div class="id-fs" role="group" aria-label="Què vols decidir">' + F.map(function(x){ return '<button type="button" data-idf="' + x.id + '" aria-pressed="' + (x === f) + '"><b>' + titolForat(x) + '</b><small>' + rangCurt(x.de, x.a) + '</small></button>'; }).join('') + '</div>' : '') +
    '<div class="id-t"><i>' + ICO_IA + '</i><span><b>' + titolForat(f) + '</b><small>' + punts(subForat(f)) + '</small></span></div>' + cercaIdea(f) +
    '<form class="id-g" id="id_g"><input id="id_gust" maxlength="160" autocomplete="off" enterkeyhint="send" placeholder="Què us ve de gust? Platja, barat, poc bus…" aria-label="Què us ve de gust" value="' + esc((IDEES[f.clau] || {}).gust || '') + '"><button class="btn pri" type="submit">Demanar</button></form></section><section id="id_cos" aria-live="polite"></section>',
    '<p class="id-avis">La ruta la pensa una IA; els preus són els d’ara a Kiwi.com, 12Go i trivago. Els que porten ≈ són aproximats.</p><div class="pr-cmp"><a id="id_goo" target="_blank" rel="noopener">Preguntar-ho també a Google</a></div>');
  $('.sheet').classList.add('idees');
  $('.sheet>header h2').insertAdjacentHTML('beforeend', IA_M); $('#id_g').onsubmit = function(e){ e.preventDefault(); $('#id_gust').blur(); demanaIdees(f, $('#id_gust').value.trim(), true); }; $('#id_gust').oninput = function(){ $('#id_goo').href = preguntaGoogle(f, this.value.trim()); }; $('#id_gust').oninput();
  if (IDEES[f.clau] && IDEES[f.clau].R) pintaIdees(f); else demanaIdees(f, '', false); }
function demanaIdees(f, gust, mes){
  var N = rutaIti(), vell = IDEES[f.clau], cos = $('#id_cos'), abans = mes && vell && vell.R && (vell.gust || '') === gust ? vell.R.map(function(x){ return x.titol; }) : []; if (!cos) return;
  var M = f.k === 'com' ? ['Mirant com s’hi va…', 'Comparant temps i preus…'] : ['Pensant rutes…', 'Mirant com s’hi va…', 'Calculant quant costaria a cadascú…', 'Buscant què s’hi pot fer…'], i = 0;
  cos.innerHTML = '<div class="id-w">' + AVIO_VOLTA + '<b>' + M[0] + '</b></div>';
  var t = setInterval(function(){ var b = $('.id-w b'); if (!b) { clearInterval(t); return; } i = Math.min(i + 1, M.length - 1); b.textContent = M[i]; }, 3500), tanda = demanaIdees.n = (demanaIdees.n || 0) + 1;
  iaPregunta([{ role: 'system', content: IA_SIS }, { role: 'user', content: preguntaIdees(N, f, gust, abans) }], function(txt){ return llegeixIdees(txt, f); }).then(function(R){ return comprovaIdees(R, f); }).then(function(R){
    if (!R.length) throw new Error('No ha sortit cap idea que serveixi.'); var x = IDEES[f.clau] = { gust: gust, R: R, mes: R.length < 2 && f.k !== 'com' }; if (demanaIdees.n === tanda && IDEA_F === f) pintaIdees(f);
    if (x.mes) iaPregunta([{ role: 'system', content: IA_SIS }, { role: 'user', content: preguntaIdees(N, f, gust, abans.concat(R.map(function(o){ return o.titol; }))) }], function(txt){ return llegeixIdees(txt, f); }).then(function(M){ return comprovaIdees(M, f); }).then(function(M){ x.R = x.R.concat(M).slice(0, 3); }, function(){}).then(function(){ x.mes = false; if (IDEES[f.clau] === x && IDEA_F === f && $('#id_cos')) pintaIdees(f); }); })
    .catch(function(e){ if (demanaIdees.n !== tanda || IDEA_F !== f || !$('#id_cos')) return; $('#id_cos').innerHTML = '<div class="id-ko"><b>Ara mateix no hi ha resposta</b><p>La IA és gratuïta i de vegades va plena. Torna-ho a provar d’aquí un moment o pregunta-ho a Google, que també és gratis.</p><button class="btn pri" type="button" id="id_re">Tornar-ho a provar</button></div>'; $('#id_re').onclick = function(){ demanaIdees(f, gust, mes); }; })
    .then(function(){ clearInterval(t); }); }
function liniaIdea(f, x){ var h = '', con = null, hi = f.k !== 'zona';
  var node = function(cl, cercle, nom, sub){ if (h) h += '<li class="rl-t' + (cl === 'pas' ? ' ns' : '') + (con && con.ps ? ' ps' : '') + '" aria-hidden="true">' + (con && con.ic ? '<i>' + icE(con.ic) + '</i>' : '') + '</li>'; h += '<li class="rl-n ' + cl + '"><span>' + cercle + '<b>' + esc(nom) + '</b><small>' + sub + '</small></span></li>'; con = { ps: cl === 'pas' }; };
  if (hi && f.c0) node('pas', '<i class="rl-f"></i>', f.c0, curtDia(f.de));
  x.S.forEach(function(p){ if (p.t === 't') { con = con || {}; con.ic = icMode(p.mode); if (p.fi && hi) node('pas', '<i class="rl-f"></i>', p.a, curtDia(p.dia)); } else node('ple', '<i class="rl-f" data-fotoc="' + esc(p.lloc) + '" style="--c:#5E6B7E"></i>', p.lloc, nitsT(p.nits)); });
  return '<div class="rl-w"><ol class="rl">' + h + '</ol></div>'; }
function icMode(m){ return { Vol: '✈️', Bus: '🚌', Tren: '🚆', Vaixell: '⛴️', Minibus: '🚐', Taxi: '🚕' }[m] || '🚌'; }
/* cada pas porta el preu real quan es troba (preus.js). Tocant-lo es veuen totes les opcions i se'n pot triar una altra */
function pasIdea(p, i, j){ var nit = p.t === 'n', r = p.r, obre = nit || (p.A && p.B && km(p.A, p.B) > 25), tag = obre ? 'button' : 'div';
  return '<li><' + tag + (obre ? ' type="button" data-pri="' + i + ':' + j + '"' : '') + ' class="id-pas"><i class="rv-ic ' + (nit ? 'c-A' : 'm-' + modeDe(p.mode)) + '">' + icE(nit ? '🌙' : icMode(p.mode)) + '</i><span class="id-x"><b>' + esc(nit ? p.lloc + ', ' + nitsT(p.nits) : p.mode + ' a ' + p.a) + '</b><small>' +
    (nit ? punts([rangCurt(p.de, p.a), r ? esc(r.nom) : '', r && r.nota ? estrella(r.nota) : ''], true) : punts([fdC(p.dia), r ? r.h0 + ' – ' + r.h1 : horesT(p.hores), r ? r.comp.join(' + ') : ''])) + '</small>' + (nit && p.fer.length ? '<em>' + p.fer.map(esc).join(' · ') + '</em>' : '') + '</span>' +
    '<span class="pr-p' + (p.mirant ? ' mira' : '') + '"><b>' + (r ? diners(p.preu) : aprox(p.preu)) + '</b><small>' + (nit ? 'per nit' : 'per persona') + '</small></span>' + (obre ? '<i class="id-fl" aria-hidden="true">›</i>' : '') + '</' + tag + '></li>'; }
function targetaIdea(f, o, i){ var n = membres().length || 1, reals = o.S.filter(function(p){ return p.r; }).length, tot = !o.falten && !o.S.some(function(p){ return !p.r && (p.t === 'n' || (p.A && p.B && km(p.A, p.B) > 25)); }), v = tot && reals ? diners : aprox;
  return '<article class="id-o" data-ido="' + i + '"><header><h3>' + esc(o.titol) + (o.barata ? ' <em class="id-ba">La més barata</em>' : '') + '</h3>' + (o.resum ? '<p>' + esc(o.resum) + '</p>' : '') + '</header>' + (f.nits ? liniaIdea(f, o) : '') +
    '<div class="id-q"><span><b>' + v(o.tot) + '</b> per persona</span>' + (o.falten ? '<em class="pr-es mira">Buscant preus reals…</em>' : tot && reals ? '<em class="pr-es ok">✓ Preus reals d’ara</em>' : reals ? '<em class="pr-es">Alguns, aproximats (≈)</em>' : '<em class="pr-es">Preus aproximats</em>') +
    '<small>' + punts([n > 1 ? v(o.tot * n) + ' entre tots' : '', f.nits ? 'transports ' + v(o.tr) : '', f.nits ? 'nits ' + v(o.ni) : '']) + '</small></div>' +
    '<details' + (f.nits && !o.ob ? '' : ' open') + '><summary>Pas a pas, amb preus' + CHEV + '</summary><ul>' + o.S.map(function(p, j){ return pasIdea(p, i, j); }).join('') + '</ul></details>' +
    '<div class="id-b">' + (potEditar() ? '<button class="btn pri" type="button" data-idposa="' + i + '">Posar-la a l’itinerari</button><button class="btn sec" type="button" data-idnota="' + i + '">Desar com a nota</button>' : '') + '</div></article>'; }
function pintaIdees(f){
  var x = IDEES[f.clau], cos = $('#id_cos'); if (!cos) return; var viu = function(){ return IDEA_F === f && IDEES[f.clau] === x && $('#id_cos') === cos; };
  cos.innerHTML = x.R.map(function(o, i){ return targetaIdea(f, o, i); }).join('') + (x.mes ? '<p class="pr-fi mira">Pensant-ne alguna més…</p>' : '<button class="linkbtn tg-mes" type="button" id="id_mes">Demanar-ne unes altres</button>');
  if ($('#id_mes')) $('#id_mes').onclick = function(){ demanaIdees(f, $('#id_gust').value.trim(), true); $('.sheet').scrollTop = 0; };
  var una = function(o){ if (!viu()) return; var i = x.R.indexOf(o), a = cos.querySelector('[data-ido="' + i + '"]'); if (!a) return; var ob = a.querySelector('details').open, w = a.querySelector('.rl-w'), l = w && w.scrollLeft; a.outerHTML = targetaIdea(f, o, i); a = cos.querySelector('[data-ido="' + i + '"]'); if (ob) a.querySelector('details').open = true; if (l) a.querySelector('.rl-w').scrollLeft = l; posaFotos(); };
  var pinta = function(o){ suma(o); una(o); if (x.R.length < 2 || x.R.some(function(y){ return !y.mirat || y.falten; })) return;   // quan ja se saben totes, es diu quina surt més barata
    var m = x.R.slice().sort(function(a, b){ return a.tot - b.tot; }); if (m[1].tot - m[0].tot > 3) x.R.forEach(function(y){ var b = y === m[0]; if (!!y.barata !== b) { y.barata = b; una(y); } }); };
  // els preus reals es busquen de seguida; amb poca cobertura o estalvi de dades, només els de la idea que es veu
  var con = navigator.connection || {}; if (window.IntersectionObserver && (con.saveData || /2g|3g/.test(con.effectiveType || ''))) { var io = new IntersectionObserver(function(E){ E.forEach(function(e){ if (!e.isIntersecting) return; io.unobserve(e.target); var o = x.R[+e.target.dataset.ido]; if (o && viu()) preusIdea(f, o, pinta); }); }, { rootMargin: '0px 0px 80px' }); $$('[data-ido]', cos).forEach(function(a){ io.observe(a); }); }
  else x.R.forEach(function(o){ preusIdea(f, o, pinta); });
  posaFotos(); }
/* la mateixa idea, en text, per a la nota */
function textIdea(f, o){ var n = membres().length || 1, v = function(p){ return p.r ? diners(p.preu) : aprox(p.preu); }, reals = o.S.some(function(p){ return p.r; });
  return (o.resum ? o.resum + '\n\n' : '') + o.S.map(function(p){ return p.t === 't' ? '· ' + curtDia(p.dia) + ': ' + p.mode.toLowerCase() + ' ' + deN(p.de) + ' a ' + p.a + ' (' + (p.r ? p.r.h0 + ' – ' + p.r.h1 + ', ' + p.r.comp.join(' + ') : horesT(p.hores)) + ', ' + v(p) + ')' : '· ' + rangCurt(p.de, p.a) + ': ' + p.lloc + ', ' + nitsT(p.nits) + ' (' + (p.r ? p.r.nom + ', ' : '') + v(p) + ' per nit)' + (p.fer.length ? '\n   ' + p.fer.join(', ') : ''); }).join('\n') +
  '\n\n' + aprox(o.tot) + ' per persona' + (n > 1 ? ', ' + aprox(o.tot * n) + ' entre tots' : '') + '. ' + (reals ? 'Preus del ' + curtDia(dn(SV.avui())) + '.' : 'Preus orientatius d’una IA.'); }

/* ---------- posar-la a l'itinerari: queda com a «per reservar» i no compta als diners fins que es reserva de debò ---------- */
SERV.webPlans = function(L, treu, llocs){ return VIATGE.canviar(function(S){ potEditarS(S);
    (llocs || []).forEach(function(x){ S.llocs = S.llocs || {}; var k = String(x.clau).trim().toLowerCase().slice(0, 200); if (k && !S.llocs[k]) S.llocs[k] = { lat: Math.round(x.lat * 1e5) / 1e5, lon: Math.round(x.lon * 1e5) / 1e5, nom: String(x.nom || '').slice(0, 160) }; });
    if (treu) ['transports', 'allotjaments', 'activitats'].forEach(function(k){ S[k] = (S[k] || []).filter(function(o){ var fora = o.pla && treu.indexOf(o.id) >= 0; if (fora && !(L || []).length) SV.guarda(S, k, o); return !fora; }); });
    (L || []).forEach(function(x){ var k = x.k; if (!SV.pref[k]) return; S[k] = S[k] || []; var o = SV.copia(x.o); o.id = SV.nouId(S, k); o.pla = 1; o.reserves = []; o.arxius = []; S[k].push(o); }); SV.colorsNous(S); })
  .then(function(){ return SV.copia(VIATGE.estat); }); };
function posaIdea(f, o){ var tip = function(m){ return { Vaixell: 'Vaixell / ferri', Minibus: 'Minibus / transfer', Taxi: 'Minibus / transfer' }[m] || m; }, L = [], ll = [];
  o.S.forEach(function(p){ if (p.t === 't') { if (f.k !== 'com' && !f.sense && p.fi) return; if (f.k === 'zona' && (p.fi || p.de === f.lloc)) return;   // dins d'un mateix lloc, el primer i l'últim trajecte són des de l'aeroport
      if (p.r) { L.push(planCami(p.r, p)); return; }
      L.push({ k: 'transports', o: { tipus: tip(p.mode), origen: p.de, desti: p.a, dataSortida: ds(p.dia), dataArribada: ds(p.dia), est: Math.round(p.preu), dur: horesT(p.hores) } }); }
    else { if (p.r) { var h = planLlit(p.r, { lloc: p.lloc, pais: p.pais, de: p.de, a: p.a, hab: habitacions(), fer: p.fer }); L.push(h); if (h.ll) ll.push(h.ll); } else L.push({ k: 'allotjaments', o: { nom: '', tipus: '', ciutat: p.lloc, pais: p.pais, entrada: ds(p.de), sortida: ds(p.a), est: Math.round(p.preu), fer: p.fer } }); if (p.ll && !llocDe(p.lloc)) ll.push({ clau: p.lloc, lat: p.ll[0], lon: p.ll[1], nom: [p.lloc, p.pais].filter(Boolean).join(', ') }); } });
  var id = f.id; desarAmb(call('webPlans', L, null, ll), 'Posat a l’itinerari').then(function(){ var N = rutaIti(), p = N.filter(function(x){ return x.t === 'parada' && x.a > f.de; })[0]; if (p) setTimeout(function(){ ressalta(document.getElementById('p-' + p.i), true); }, 1300); }).catch(function(){}); }

document.addEventListener('click', function(e){ var t = e.target.closest('[data-idees],[data-idf],[data-idposa],[data-idnota],[data-treupla]'); if (!t || !D) return; var d = t.dataset, f = IDEA_F, o;
  if (d.idees != null) { e.preventDefault(); obreIdees(d.idees); }
  else if (d.idf) obreIdees(d.idf);
  else if (d.idposa && f) posaIdea(f, IDEES[f.clau].R[+d.idposa]);
  else if (d.idnota && f) { o = IDEES[f.clau].R[+d.idnota]; desarAmb(call('webNota', { icona: 'lightbulb', titol: 'Idea: ' + o.titol + ' (' + rangCurt(f.de, f.a) + ')', text: textIdea(f, o), url: '', fitxersNous: [], treure: [] }), 'Desat a Notes').catch(function(){}); }
  else if (d.treupla) confirmar('Treure-ho de l’itinerari? Encara no està reservat.', 'Treure', function(){ desarAmb(call('webPlans', [], [d.treupla]), 'Tret de l’itinerari').catch(function(){}); }); });

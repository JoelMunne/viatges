/* Els diners del viatge: pestanyes Despeses i Resum, formulari de despesa i pagaments.

   Totes les despeses funcionen igual, siguin un hotel, un vol, un sopar o un taxi: algú ho avança i la resta li torna la seva part.
   Només canvia QUAN ho torna:
     · «ara»       cadascú paga la seva part a qui ho ha avançat i hi penja el comprovant
                   (reserves: per defecte · despeses del dia a dia: pagament === 'comprovant')
     · «al final»  queda apuntat i es passen comptes al final del viatge, amb els mínims pagaments
                   (despeses del dia a dia: per defecte · reserves: pagament === 'comptat') */

/* =================== TIPUS DE DESPESA =================== */
var CATS_RES = [
  { k: 'allotjaments', n: 'Allotjament', p: 'Allotjaments', c: '#0E8C7A', ic: '🏨' },
  { k: 'transports', n: 'Transport', p: 'Transports', c: '#E58E1A', ic: '✈️' },
  { k: 'activitats', n: 'Activitats i entrades', p: 'Activitats i entrades', c: '#8A4FD6', ic: '🎟️' }];
var SUBS_G = [
  { sub: 'menjar', n: 'Menjar i beure', c: '#D9485F', ic: '🍜', ph: 'Sopar al mercat, esmorzar, cerveses…' },
  { sub: 'despl', n: 'Taxis i desplaçaments', c: '#3F8FD2', ic: '🛺', ph: 'Grab a l’hotel, tuk-tuk, bus local…' },
  { sub: 'entrades', n: 'Activitats i entrades', c: '#8A4FD6', ic: '🎟️', ph: 'Entrada al temple, excursió en barca…' },
  { sub: 'compres', n: 'Compres', c: '#C2A30C', ic: '🛍️', ph: 'Mercat nocturn, roba, records, targeta SIM…' },
  { sub: 'altres', n: 'Altres', c: '#7D8896', ic: '💸', ph: 'Bugaderia, propines, farmàcia…' }];
var SUB_VELL = { transport: 'despl', allotjament: 'altres' };   // categories de la primera versió
var PAL_SUB = ['#E07A5F', '#3D9970', '#B5838D', '#6D597A', '#2A9D8F', '#E9A23B', '#5E81AC', '#C44569', '#8D6E63', '#00838F'];
/* els tipus del viatge: els que va triar el propietari (amb els colors i els exemples dels de sempre) */
function subsG(S){ var L = (((S || D || {}).config || {}).subtipus);
  if (!Array.isArray(L) || !L.length) return SUBS_G;
  return L.map(function(x, i){ var d = SUBS_G.filter(function(c){ return c.sub === x.sub; })[0];
    return d ? Object.assign({}, d, { n: x.n || d.n, ic: x.ic || d.ic }) : { sub: x.sub, n: x.n, ic: x.ic || '🏷️', c: PAL_SUB[i % PAL_SUB.length], ph: 'Descriu la despesa…' }; }); }
function subDe(g){ var s = SUB_VELL[g.categoria] || g.categoria, L = subsG(); return L.filter(function(c){ return c.sub === s; })[0] || SUBS_G.filter(function(c){ return c.sub === s; })[0] || SUBS_G[SUBS_G.length - 1]; }
/* els tipus que es veuen als comptes. Una activitat reservada i una entrada que es paga allà mateix són el mateix tipus: van juntes a «Activitats i entrades» */
function catsTot(){ var L = subsG(); if (!L.some(function(c){ return c.sub === 'entrades'; }) && llista('activitats').length) L = L.concat([SUBS_G[2]]); return CATS_RES.slice(0, 2).concat(L); }
/* la icona d'una despesa, segons el que s'ha escrit: un cafè, una pizza, un tuk-tuk, la bugaderia… (si no diu res de concret, la del seu tipus) */
var CONC_IC = { menjar: [[/esmorz|desayun|breakfast|\bcaf[eè]|coffee|\bte\b/, '☕'], [/croissant|pasti[sc]|pasteler|bakery|\bforn\b|panader/, '🥐'], [/cerve|birra|beer|\bpub\b/, '🍺'], [/copes|c[oò]ctel|cocktail|mojito|discoteca|\bbar\b/, '🍹'], [/\bvi\b|vins|\bvino|wine/, '🍷'], [/gelat|helado|ice ?cream/, '🍦'], [/pizz/, '🍕'], [/hambur|burger|mcdonald|\bkfc\b|entrep|bocad|sandvitx|banh mi/, '🍔'], [/sushi|marisc|\bpeix|pescad|seafood/, '🍣'], [/fruita|\bsuc\b|zumo|smoothie|coco/, '🥥'], [/super\b|supermerc|7.?eleven|aigua|snack/, '🛍️']],
  despl: [[/tuk|becak|rickshaw|cyclo/, 'tuk'], [/\bbus|autob|minibus|shuttle/, '🚌'], [/metro|\bmrt\b|\blrt\b|\btren|\bbts\b/, '🚇'], [/moto|scooter|gojek/, '🛵'], [/bici|\bbike/, '🚲'], [/ferr[iy]|barca|vaixell|\bbarco|lancha|speedboat/, '⛴️'], [/tel[eè]f|cable ?car|funicul/, '🚠'], [/gasolin|benzin|p[aà]rquing|parking|peatge|lloguer|cotxe/, '🚗']],
  entrades: [[/museu|museo|museum|galeri/, '🏛️'], [/temple|pagod|\bwat\b|mesquita|santuari/, '🛕'], [/esn[oò]rq|snork|busse|diving|\bmanta/, '🤿'], [/surf/, '🏄'], [/kayak|caiac/, '🛶'], [/barca|creuer|boat|vaixell|\btour en/, '⛴️'], [/trek|excursi|senderi|hiking|volc[aà]/, '🥾'], [/massatge|masaje|\bspa\b|termes/, '💆'], [/teatre|espectacle|\bshow\b|concert|cinema/, '🎭'], [/parc d.atrac|disney|universal|aqu[aà]tic/, '🎢'], [/zoo|elefant|animal|micos/, '🐘'], [/jardi|garden|cascad|waterfall|bosc|jungla|arross|\bparc\b|parque/, '🌿'], [/cuina|cooking|tast/, '🍜'], [/platja|beach/, '🏖️'], [/mirador|posta|sunset|vistes/, '🌇']],
  compres: [[/\bsim\b|esim|dades/, '📱'], [/roba|samarret|vestit|sabat|xancl|banyador|pantal/, '👕'], [/farm[aà]c|medic|past[ií]ll|ibuprof/, '💊'], [/protector|crema|xamp|sab[oó]|\bgel\b|repel/, '🧴'], [/regal|souvenir|record|postal/, '🎁'], [/ulleres/, '🕶️'], [/adaptador|carregador|endoll|bateria/, '🔌'], [/aigua|snack|super\b|supermerc|7.?eleven|menjar/, '🛍️']],
  altres: [[/bugader|rentad|laundry|lavander|bugada/, '🧺'], [/farm[aà]c|medic|past[ií]ll/, '💊'], [/metge|hospital|cl[ií]nic|dentist|vacun/, '🩺'], [/asseguran|seguro/, '🛡️'], [/visat|visado|\bvisa\b|passaport|e-?visa|taxa/, '🛂'], [/consigna|equipatge|maleta/, '🧳'], [/massatge|masaje|\bspa\b/, '💆'], [/perruq|barber/, '✂️'], [/\bsim\b|esim/, '📱'], [/wifi|internet/, '📶'], [/regal|record/, '🎁']] };
/* i la d'una activitat, pel nom: un temple, una barca, esnòrquel, un museu… */
function icActiv(nom){ var t = pla(nom || ''), x = CONC_IC.entrades.filter(function(y){ return y[0].test(t); })[0]; return x ? x[1] : '🎟️'; }
function icDespesa(g){ var c = subDe(g), t = pla(g.concepte || ''), x = (CONC_IC[c.sub] || []).filter(function(y){ return y[0].test(t); })[0]; return x ? x[1] : c.ic; }
/* la part (en la moneda del viatge) que li toca a cada persona d'una despesa: a parts iguals o amb imports concrets */
function partEur(g, m){ var v = +g.eur || 0;
  if (g.parts && typeof g.parts === 'object') { var q = +g.quant || 0; return q ? v * (+g.parts[m] || 0) / q : 0; }
  var n = (g.entre || []).length; return n && g.entre.indexOf(m) >= 0 ? v / n : 0; }
function monedaBase(S){ var o = ((S || D || {}).config || {}).opcions || {}; return MDA.codi(o.moneda); }
function eur2(v){ v = Math.round((+v || 0) * 100) / 100; return v.toLocaleString('ca-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }

/* =================== «servidor»: despeses del dia a dia =================== */
SERV.webDespesa = function(o){
  var nousF = o.fitxersNous || [], treureF = o.treure || [];
  return Promise.all(nousF.map(function(f){ return VIATGE.pujar(f).then(function(fid){ return { id: fid, nom: f.nom, mime: f.mime }; }); })).then(function(pujats){
    var fora = [];
    return VIATGE.canviar(function(S){
      var M = S.config.membres || [], L = S.despeses = S.despeses || [], base = monedaBase(S);
      var q = Math.round((parseFloat(o.quant) || 0) * 100) / 100; if (!(q > 0)) throw new Error('Posa l’import.');
      var mon = String(o.moneda || base).toUpperCase(); if (!/^[A-Z]{3}$/.test(mon)) throw new Error('Moneda incorrecta.');
      var canvi = mon === base ? 1 : parseFloat(o.canvi); if (!(canvi > 0)) throw new Error('Posa el canvi: quants ' + mon + ' fan 1 ' + base + '.');
      if (M.indexOf(o.pagador) < 0) throw new Error(o.tipus === 'liquidacio' ? 'Tria qui torna els diners.' : 'Tria qui ha pagat.');
      var entre = (o.entre || []).filter(function(m, i, a){ return M.indexOf(m) >= 0 && a.indexOf(m) === i; });
      var tipus = o.tipus === 'liquidacio' ? 'liquidacio' : 'despesa';
      if (tipus === 'liquidacio') { if (entre.length !== 1 || entre[0] === o.pagador) throw new Error('Tria a qui es tornen els diners.'); }
      else { if (!String(o.concepte || '').trim()) throw new Error('Posa què és (sopar, taxi, mercat…).'); if (!entre.length) throw new Error('Tria entre qui es reparteix.'); }
      var parts = null;
      if (tipus !== 'liquidacio' && o.parts && typeof o.parts === 'object') { parts = {}; var suma = 0;
        entre.forEach(function(m){ var x = Math.round((parseFloat(o.parts[m]) || 0) * 100) / 100; if (x < 0) throw new Error('Els imports no poden ser negatius.'); if (x > 0) { parts[m] = x; suma += x; } });
        entre = entre.filter(function(m){ return parts[m] > 0; });
        if (!entre.length) throw new Error('Posa l’import de cada persona.');
        if (Math.abs(suma - q) > .011) throw new Error('Els imports de cada persona sumen ' + (Math.round(suma * 100) / 100) + ' i la despesa és de ' + q + '. Han de sumar el mateix.'); }
      var v = o.id ? elementG(S, 'despeses', o.id) : null;
      /* qui ja ha tornat la seva part a qui ho va pagar: no es perd en editar la despesa ni en canviar quan es paga */
      var jaPagat = v && v.estats ? Object.keys(v.estats).filter(function(m){ return v.estats[m] === 'pagat'; }) : [];
      if (jaPagat.length) { var ha = jaPagat.length === 1 ? ' ja ha pagat la seva part a ' : ' ja han pagat la seva part a ';
        if (o.pagador !== v.pagador) throw new Error(jaPagat.join(', ') + ha + v.pagador + '. Per canviar qui ho ha pagat, el propietari del viatge ha de desfer abans aquests pagaments.');
        var treu = jaPagat.filter(function(m){ return entre.indexOf(m) < 0; });
        if (treu.length) throw new Error('No es pot treure ' + treu.join(', ') + ': ja ha pagat la seva part. El propietari del viatge ha de desfer abans el pagament.'); }
      var arxius = ((v && v.arxius) || []).filter(function(a){ if (treureF.indexOf(a.id) >= 0) { fora.push(a.id); return false; } return true; }).concat(pujats);
      var nou = { tipus: tipus, data: /^\d{4}-\d{2}-\d{2}$/.test(o.data || '') ? o.data : SV.avui(), concepte: String(o.concepte || '').trim().slice(0, 120),
        categoria: subsG(S).some(function(c){ return c.sub === o.categoria; }) ? o.categoria : (subsG(S)[0] || {}).sub || 'altres', ciutat: String(o.ciutat || '').trim().slice(0, 80),
        quant: q, moneda: mon, canvi: canvi, eur: Math.round(q / canvi * 100) / 100, pagador: o.pagador, entre: entre, arxius: arxius };
      if (o.treuPla) S.activitats = (S.activitats || []).filter(function(x){ return !(x.pla && x.id === o.treuPla); });
      if (/^\d{2}:\d{2}$/.test(o.hora || '') && nou.categoria === 'entrades' && tipus !== 'liquidacio') nou.hora = o.hora;   // les activitats surten al calendari i a l'itinerari
      if (parts) nou.parts = parts;
      if (tipus !== 'liquidacio') {
        if (o.pagament === 'comprovant') { nou.pagament = 'comprovant'; nou.estats = {};
          entre.forEach(function(m){ if (m !== o.pagador) nou.estats[m] = jaPagat.indexOf(m) >= 0 ? 'pagat' : 'pendent'; }); }
        else if (jaPagat.length) { nou.estats = {}; jaPagat.forEach(function(m){ nou.estats[m] = 'pagat'; }); }
        if (jaPagat.length && v.comprovants) nou.comprovants = v.comprovants; }
      if (v) { nou.id = v.id; nou.creat = v.creat; L[L.indexOf(v)] = nou; }
      else { nou.id = nouIdG(S, 'despeses', 'G'); nou.creat = new Date().toISOString(); L.push(nou); }
      if (mon !== base) { S.config.canvis = S.config.canvis || {}; S.config.canvis[mon] = canvi; }
    }).then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); })
      .catch(function(e){ VIATGE.esborrar(pujats.map(function(p){ return p.id; })); throw e; });
  });
};
SERV.webEliminarDespesa = function(id){ var fora = [];
  return VIATGE.canviar(function(S){ var o = elementG(S, 'despeses', id); fora = (o.arxius || []).map(function(a){ return a.id; });
    Object.keys(o.comprovants || {}).forEach(function(m){ (o.comprovants[m] || []).forEach(function(c){ if (c.id) fora.push(c.id); }); }); S.despeses.splice(S.despeses.indexOf(o), 1); })
    .then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); }); };

/* =================== COMPTES =================== */
var KS_RES = ['allotjaments', 'transports', 'activitats'];
function alFinal(k, o){ return k === 'despeses' ? o.pagament !== 'comprovant' : o.pagament === 'comptat'; }
function despesesDia(){ return llista('despeses').filter(function(g){ return g.tipus !== 'liquidacio'; }); }
function dataDe(k, o){ return dn(k === 'despeses' ? o.data : k === 'transports' ? o.dataSortida : k === 'allotjaments' ? o.entrada : o.data); }
function importDe(k, o){ return k === 'despeses' ? +o.eur || 0 : totalItem(o); }
function titolDe(k, o){ return k === 'despeses' ? o.concepte || 'Despesa' : titolItem(k, o); }
function tipusInfo(k, o){ if (k === 'despeses') return subDe(o);
  var c = CATS_RES.filter(function(x){ return x.k === k; })[0]; return { ic: k === 'transports' ? tIcon(o.tipus) : k === 'allotjaments' ? aIcon(o.tipus) : icActiv(o.nom), c: c.c, n: c.n }; }
/* qui hi participa i qui ho ha avançat */
function gentDe(k, o){ var s = {}; if (k === 'despeses') (o.entre || []).forEach(function(m){ s[m] = 1; }); else (o.reserves || []).forEach(function(r){ partics(r).forEach(function(m){ s[m] = 1; }); });
  return membres().filter(function(m){ return s[m]; }); }
function pagadorsDe(k, o){ var L = k === 'despeses' ? [o.pagador] : (o.reserves || []).map(function(r){ return r.pagador; });
  return L.filter(function(m, i){ return m && L.indexOf(m) === i; }); }
/* l'import de cada persona, si a tothom li toca el mateix (si no, null) */
function cadascu(k, o){
  if (k === 'despeses') return o.parts || !(o.entre || []).length ? null : (+o.eur || 0) / o.entre.length;
  var q = (o.reserves || []).filter(function(r){ return partics(r).length; }).map(function(r){ return quota(o, r); });
  return q.length && q.every(function(x){ return Math.abs(x - q[0]) < .005; }) ? q[0] : null; }
/* les parts que la resta ha de tornar a qui ho ha avançat: { de, a, q, fet, comp, ref } · ref = «llista|id|reserva|persona» («~» = diferència entre dues reserves) */
function partsDe(k, o){
  var L = [], ult = function(x){ x = x || []; return x[x.length - 1] || {}; }, part = function(p, c){ p.comp = c.id || ''; p.n = dn(c.data); L.push(p); };
  if (k === 'despeses') { if (o.tipus === 'liquidacio' || !o.pagador) return L;
    (o.entre || []).forEach(function(m){ if (m !== o.pagador) part({ de: m, a: o.pagador, q: partEur(o, m), fet: (o.estats || {})[m] === 'pagat', ref: 'despeses|' + o.id + '|0|' + m }, ult((o.comprovants || {})[m])); });
    return L; }
  (o.reserves || []).forEach(function(r, ri){ if (!r.pagador) return; var q = quota(o, r);
    partics(r).forEach(function(m){ if (m !== r.pagador) part({ de: m, a: r.pagador, q: q, fet: r.estats[m] === 'pagat', ref: k + '|' + o.id + '|' + ri + '|' + m }, ult((r.comprovants || {})[m])); }); });
  var d = diferencia(o); if (d) part({ de: d.de, a: d.a, q: d.q, fet: d.fet, dif: true, ref: k + '|' + o.id + '|0|~' }, d.comp || {});
  return L; }
/* tot el que falta per pagar, de reserves i despeses juntes:
   ara = parts pendents agrupades per parella · fi = mínims pagaments dels comptes del final · saldo = saldo de cadascú als comptes del final · fets = el que ja s'ha pagat */
function deutes(){
  var b = {}, P = {}, fets = []; membres().forEach(function(m){ b[m] = 0; });
  var suma = function(de, a, q){ if (de in b) b[de] += q; if (a in b) b[a] -= q; };   // «de» dona diners a «a»
  KS_RES.concat(['despeses']).forEach(function(k){ llista(k).forEach(function(o){
    if (k === 'despeses' && o.tipus === 'liquidacio') { var v = +o.eur || 0, a = (o.entre || [])[0]; suma(o.pagador, a, v); fets.push({ de: o.pagador, a: a, q: v, liq: o, n: dn(o.data) }); return; }
    var fi = alFinal(k, o);
    partsDe(k, o).forEach(function(p){ if (!(p.q > .004)) return;
      if (p.fet) { fets.push({ de: p.de, a: p.a, q: p.q, k: k, o: o, p: p, n: p.n }); return; }
      if (fi) { suma(p.a, p.de, p.q); return; }
      var c = p.de + '→' + p.a, x = P[c] = P[c] || { de: p.de, a: p.a, q: 0, L: [] }; x.q += p.q; x.L.push({ k: k, o: o, p: p }); }); }); });
  return { ara: Object.keys(P).map(function(c){ return P[c]; }).sort(function(x, y){ return y.q - x.q > .004 ? 1 : x.q - y.q > .004 ? -1 : 0; }), fi: transferencies(b), saldo: b, fets: fets }; }
var RES_ES = .06;   // un saldo de menys de 6 cèntims és només l'arrodoniment dels pagaments
/* els mínims pagaments perquè tothom quedi en paus */
function transferencies(b){
  var cr = [], de = [], M = Object.keys(b); if (M.every(function(m){ return Math.abs(b[m]) < RES_ES; })) return [];
  M.forEach(function(m){ var v = Math.round(b[m] * 100) / 100; if (v > .009) cr.push({ m: m, v: v }); else if (v < -.019) de.push({ m: m, v: -v }); });
  cr.sort(function(x, y){ return y.v - x.v; }); de.sort(function(x, y){ return y.v - x.v; });
  var out = [], i = 0, j = 0;
  while (i < de.length && j < cr.length) { var q = Math.min(de[i].v, cr[j].v); if (q > .009) out.push({ de: de[i].m, a: cr[j].m, q: Math.round(q * 100) / 100 });
    de[i].v -= q; cr[j].v -= q; if (de[i].v < .01) i++; if (cr[j].v < .01) j++; }
  return out; }
/* el que costa el viatge a cada persona, per tipus: la seva part de les reserves on va i de les despeses on entra */
function costPersones(){ var R = {};
  membres().forEach(function(m){ R[m] = { cats: {}, total: 0 }; });
  var suma = function(m, k, v){ if (!R[m] || !v) return; R[m].cats[k] = (R[m].cats[k] || 0) + v; R[m].total += v; };
  KS_RES.forEach(function(k){ llista(k).forEach(function(o){ (o.reserves || []).forEach(function(r){ var q = quota(o, r); partics(r).forEach(function(m){ suma(m, k === 'activitats' ? 'entrades' : k, q); }); }); }); });
  despesesDia().forEach(function(g){ var c = subDe(g); (g.entre || []).forEach(function(m){ suma(m, c.sub, partEur(g, m)); }); });
  return R; }
/* el compte de cada persona: el que li costa, el que ha posat fins ara i el saldo (+ li han de tornar · − ha de pagar) */
function comptesPersona(X){ X = X || deutes(); var C = costPersones(), R = {};
  membres().forEach(function(m){ R[m] = { cost: C[m].total, cats: C[m].cats, paga: 0, rep: 0, fi: X.saldo[m] || 0 }; });
  X.ara.forEach(function(d){ if (R[d.de]) R[d.de].paga += d.q; if (R[d.a]) R[d.a].rep += d.q; });
  Object.keys(R).forEach(function(m){ var r = R[m]; r.saldo = r.rep - r.paga + r.fi; r.pagat = r.cost + r.saldo; });
  return R; }
function catVal(c){ return c.sub ? despesesDia().filter(function(g){ return subDe(g).sub === c.sub; }).reduce(function(a, g){ return a + (+g.eur || 0); }, 0) + (c.sub === 'entrades' ? llista('activitats').reduce(function(a, o){ return a + totalItem(o); }, 0) : 0)
  : llista(c.k).reduce(function(a, o){ return a + totalItem(o); }, 0); }
function totalViatge(){ return KS_RES.concat(['despeses']).reduce(function(a, k){ return a + (k === 'despeses' ? despesesDia() : llista(k)).reduce(function(b, o){ return b + importDe(k, o); }, 0); }, 0); }
/* el pagament d'una reserva es pot deixar per més endavant: què hi falta (o res) */
function faltaPag(k, o){ if (k === 'despeses' || !o || o.pla) return ''; var R = o.reserves || [], preu = !R.length || R.some(function(r){ return r.sense; }), qui = !R.length || R.some(function(r){ return !r.pagador && (r.sense || num(r.preu) > 0); });
  return preu && qui ? 'Falta posar el pagament' : qui ? 'Falta dir qui ho paga' : preu ? 'Falta posar el preu' : ''; }
function sensePag(){ var L = []; KS_RES.forEach(function(k){ reals(k).forEach(function(o){ if (faltaPag(k, o)) L.push({ k: k, o: o }); }); }); return L; }
/* només el que és del pagament, del mateix formulari de la reserva */
function posarPagament(k, id){ var o = trobaD(k, id); if (!o) return; formulari(k, o); FRM.pag = true; FRM.quant(); var sh = $('.sheet'), n = dataDe(k, o); sh.classList.add('nomes-pag'); pasDe($('#res_tk')); sh.setAttribute('aria-label', 'Posar el pagament');
  sh.querySelector('h2').innerHTML = 'Pagament<small>' + esc(titolDe(k, o)) + (n != null ? ', ' + curtDia(n) : '') + '</small>'; if ($('#del')) $('#del').remove(); obligatoris(sh); var e = $('#r0_' + (num(o.reserves[0] && o.reserves[0].preu) > 0 ? 'pagador' : 'preu')); if (e && !petita()) e.focus(); }
/* les reserves de debò (els «per reservar» que surten de les idees encara no costen res) */
function reals(k){ return llista(k).filter(function(o){ return !o.pla; }); }
function hiHaDespeses(){ return KS_RES.some(function(k){ return reals(k).length; }) || llista('despeses').length > 0; }
function trobaD(k, id){ return llista(k).filter(function(x){ return x.id === id; })[0] || null; }

/* =================== PESTANYA «DESPESES» =================== */
/* dues vistes: totes les despeses (una sola llista, tot funciona igual) i qui deu a qui (tot el que falta per pagar, en un sol lloc) */
var VISTA_M = memo('vistaM') === 'deutes' ? 'deutes' : 'llista', ORDRE_M = memo('ordreM') === 'dia' ? 'dia' : 'tipus', SOC = '';   // qui ets: només mentre la pàgina és oberta (en recarregar es torna a triar)
try { ['soc', 'soc-jo', 'quiR'].forEach(function(k){ localStorage.removeItem('vw-' + k + '-' + ID); }); } catch (e) { }
var DX_OB = {}, TG_TOT = {}, QD_FETS = false, CP_OB = {}, TG_TANC = (function(){ try { return JSON.parse(memo('tgT') || '{}') || {}; } catch (e) { return {}; } })();
var CHEV = '<svg class="chv" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
function plural(n, un, mes){ return n + ' ' + (n === 1 ? un : mes); }
function iY(L){ return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' i ' + L[L.length - 1]; }

/* buscar i filtrar per persona: només mentre la pàgina és oberta */
var FIL = { q: '', p: '' }, CERCA_OB = false;
function filtrat(){ return !!(FIL.q.trim() || FIL.p); }
function textCerca(k, o){ var n = dataDe(k, o), P = k === 'despeses' ? [subDe(o).n, o.ciutat, o.moneda] : k === 'transports' ? [o.tipus, 'transport', o.companyia, o.num, o.plataforma, o.notes, (o.tornada || {}).num] : [o.tipus, k === 'allotjaments' ? 'allotjament' : 'activitat', o.ciutat, o.adreca, o.plataforma, o.notes];
  return pla([titolDe(k, o)].concat(P, pagadorsDe(k, o), (o.reserves || []).map(function(r){ return r.localitzador; }), n == null ? [] : [curtDia(n), llarga(n)]).filter(Boolean).join(' ').replace(/[’'·]/g, ' ')); }
function passaFil(k, o){ if (FIL.p && gentDe(k, o).indexOf(FIL.p) < 0 && pagadorsDe(k, o).indexOf(FIL.p) < 0) return false; var W = pla(FIL.q).replace(/[’'·]/g, ' ').split(/\s+/).filter(Boolean); if (!W.length) return true; var t = ' ' + textCerca(k, o); return W.every(function(w){ return t.indexOf(w) >= 0; }); }
/* la part d'una persona en una despesa o una reserva · el que n'ha avançat */
function partDe(k, o, m){ return k === 'despeses' ? partEur(o, m) : (o.reserves || []).reduce(function(a, r){ return a + (partics(r).indexOf(m) >= 0 ? quota(o, r) : 0); }, 0); }
function avancat(k, o, m){ return k === 'despeses' ? o.pagador === m ? +o.eur || 0 : 0 : (o.reserves || []).reduce(function(a, r){ return a + (r.pagador === m ? num(r.preu) : 0); }, 0); }

function pintarDespeses(){
  var h = '<div class="bar bar-d"><h2>Despeses</h2>';
  if (!hiHaDespeses()) return h + '</div><div class="empty">Encara no hi ha cap despesa. Toca el botó verd per apuntar un allotjament, un vol, un sopar, un taxi… i la web et dirà qui deu a qui.</div>';
  if (FIL.p && membres().indexOf(FIL.p) < 0) FIL.p = '';
  var X = deutes(), n = X.ara.length, b = function(v, t){ return '<button data-vm="' + v + '" aria-pressed="' + (VISTA_M === v) + '">' + t + '</button>'; };
  h = '<div class="bar bar-d v-' + VISTA_M + '"><h2>Despeses</h2><div class="seg segv" role="group" aria-label="Què vols veure">' + b('llista', 'Totes') + b('deutes', 'Qui deu a qui' + (n ? '<i class="nb" title="' + plural(n, 'pagament pendent', 'pagaments pendents') + '">' + n + '</i>' : '')) + '</div>' + einesD() + '</div>';
  // al mòbil es veu una cosa o l'altra; a l'ordinador hi caben totes dues, de costat
  return h + '<div class="dm v-' + VISTA_M + '"><div class="dm-l" id="dm_l">' + cosLlista(X) + '</div><aside class="dm-q" aria-label="Qui deu a qui"><div class="dm-cap"><h3 class="dm-t">Qui deu a qui</h3>' + (potEditar() ? '<button type="button" class="dm-af" aria-haspopup="dialog"><span aria-hidden="true">＋</span>Afegir</button>' : '') + '</div>' + vistaDeutes(X) + '</aside></div>'; }
/* buscar, de qui i com s'ordenen: tot en una línia. Al mòbil, la lupa s'eixampla quan es toca */
function einesD(){ var dia = perDia(), M = membres(), q = FIL.q.trim(), ob = CERCA_OB || q;
  return '<div class="df' + (ob ? ' ob' : '') + '"><label class="df-q">' + ICO_LUPA + '<input type="search" id="df_q" value="' + esc(FIL.q) + '" placeholder="Buscar" aria-label="Buscar una despesa" autocomplete="off" enterkeyhint="search"></label><button type="button" class="df-x" data-dfx="q" aria-label="Deixar de buscar">✕</button>' +
    (M.length > 1 ? '<label class="df-p' + (FIL.p ? ' si' : '') + '">' + (FIL.p ? cara(FIL.p) : '<i class="cara" aria-hidden="true">' + CARA + '</i>') + '<span>' + esc(FIL.p || 'Tothom') + '</span>' + CHEV + '<select id="df_p" aria-label="De qui vols veure les despeses"><option value="">Tothom</option>' + M.map(function(m){ return '<option' + (m === FIL.p ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></label>' : '') +
    (despesesDia().length ? '<div class="seg segp" role="group" aria-label="Com s’ordenen"><button data-ordre="tipus" aria-pressed="' + !dia + '">Per tipus</button><button data-ordre="dia" aria-pressed="' + dia + '">Per dia</button></div>' : '') + '</div>'; }
function cosLlista(X){ var cos = perDia() ? llistaPerDia() : llistaPerTipus(); return tiquet(X) + (cos || '<div class="empty df-res">No hi ha cap despesa' + (FIL.p ? ' ' + esc(deN(FIL.p)) : '') + (FIL.q.trim() ? ' amb «' + esc(FIL.q.trim()) + '»' : '') + '.<button type="button" class="chipbtn" data-dfx="tot">Veure-les totes</button></div>'); }
/* mentre s'escriu només es torna a pintar la llista: així el cursor no es mou del lloc */
function refaLlista(){ var e = $('#dm_l'); if (e) e.innerHTML = cosLlista(deutes()); }
/* «Qui ets?»: una targeta amb les inicials de qui mira la web i el que li toca. És la mateixa a la llista (on porta al detall) i a «Qui deu a qui» (on filtra) */
var CARA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.3" r="3.8"/><path d="M4.7 19.8c.8-3.7 3.7-5.6 7.3-5.6s6.5 1.9 7.3 5.6"/></svg>';
/* cada persona és un cercle amb les inicials; el color diu com està: per pagar ara, pagat, al final… */
function cara(n, cl){ return '<i class="cara' + (cl ? ' ' + cl : '') + '" aria-hidden="true">' + esc(inicials(n)) + '</i>'; }
function inicials(n){ return String(n).trim().split(/\s+/).slice(0, 2).map(function(x){ return x.charAt(0).toUpperCase(); }).join(''); }
function quiEts(X, enLlista){
  var M = membres(), jo = M.indexOf(SOC) >= 0 ? SOC : ''; if (M.length < 2) return '';
  var sel = '<select id="' + (enLlista ? 'jo_qui' : 'qd_qui') + '" aria-label="Qui ets?"><option value="">' + (jo ? 'Tothom' : 'Qui ets?') + '</option>' + M.map(function(m){ return '<option' + (m === jo ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select>';
  if (!jo) return '<div class="jo"><div class="jo-n">' + sel + '<i class="jo-c">' + CARA + '</i><span class="jo-t"><b>Qui ets?</b><small>Tria el teu nom i veuràs què deus</small></span><i class="jo-v">' + CHEV + '</i></div></div>';
  var r = comptesPersona(X)[jo], A = X.ara.filter(function(d){ return d.de === jo; }), c = [];
  if (r.paga > .004) c.push(['neg', 'Has de pagar' + (A.length === 1 ? ' a ' + esc(A[0].a) : ''), r.paga]);
  if (r.rep > .004) c.push(['pos', 'T’han de pagar', r.rep]);
  if (!enLlista || !c.length) { if (r.fi >= RES_ES) c.push(['pos', 'Al final et tornaran', r.fi]); if (r.fi <= -RES_ES) c.push(['neg', 'Al final hauràs de tornar', -r.fi]); }
  var q = c.map(function(x){ return '<span class="' + x[0] + '"><small>' + x[1] + '</small><b>' + eur(x[2]) + '</b></span>'; }).join('') || '<span class="pos"><b class="jo-ok">✓ Estàs al dia</b></span>', cl = 'jo-q' + (c.some(function(x){ return x[0] === 'neg'; }) ? '' : ' ok');
  return '<div class="jo te"><div class="jo-n">' + sel + '<i class="jo-c">' + esc(inicials(jo)) + '</i><b>' + esc(jo) + '</b>' + CHEV + '</div>' + (enLlista ? '<button class="' + cl + '" data-vm="deutes">' + q + CHEV + '</button>' : '<div class="' + cl + '">' + q + '</div>') + '</div>'; }

/* ---------- totes les despeses ---------- */
function perDia(){ return ORDRE_M === 'dia' && despesesDia().length > 0; }
/* el resum, com un bitllet: el que costa el viatge i, a la matriu, el que surt per persona. La barra diu quant queda per pagar entre vosaltres */
function tiquet(X){ if (filtrat()) return tiquetFil();
  var tot = totalViatge(), nM = membres().length || 1, q = function(L){ return L.reduce(function(a, d){ return a + d.q; }, 0); }, ara = q(X.ara), fi = q(X.fi), falten = ara + fi;
  if (!(tot > 0)) return avisSense();
  var barra = X.ara.length || X.fi.length || X.fets.length ? '<i class="tk-p" aria-hidden="true">' + [['fet', Math.max(0, tot - falten)], ['ara', ara], ['fi', fi]].map(function(x){ return x[1] > .004 ? '<u class="' + x[0] + '" style="flex-grow:' + (x[1] / tot * 100).toFixed(2) + '"></u>' : ''; }).join('') + '</i>' : '';
  return '<div class="tk"><div class="tk-a"><small>Cost del viatge</small><b>' + eurG(tot) + '</b>' + barra + (barra ? '<span>' + (falten > RES_ES ? 'Falten <b>' + eur(falten) + '</b> per pagar entre vosaltres' : '✓ Ningú deu res') + '</span>' : '') + '</div>' +
    '<div class="tk-b"><small>Per persona</small><b>' + eurG(tot / nM) + '</b><span>de mitjana</span></div></div>' + avisSense(); }
/* les reserves que encara no tenen el pagament posat (i que, per tant, no compten al total) */
function avisSense(){ var L = sensePag(), n = L.length; if (!n) return ''; var t = n === 1 ? titolDe(L[0].k, L[0].o) : n + ' reserves';
  return '<button type="button" class="av-sp" data-sensepag="1">' + ICO_TARG + '<span>' + (n === 1 ? faltaPag(L[0].k, L[0].o) + ' ' + (/qui ho paga$/.test(faltaPag(L[0].k, L[0].o)) ? 'de' : 'a') + ' <b>' + esc(t) + '</b>' : 'Falta posar el pagament de <b>' + t + '</b>') + '</span>' + CHEV + '</button>'; }
/* amb la llista filtrada, el que suma el que s'hi veu */
function tiquetFil(){ var L = []; KS_RES.forEach(function(k){ reals(k).forEach(function(o){ if (passaFil(k, o)) L.push([k, o]); }); }); despesesDia().forEach(function(g){ if (passaFil('despeses', g)) L.push(['despeses', g]); }); if (!L.length) return '';
  var p = FIL.p, su = function(f){ return L.reduce(function(a, x){ return a + f(x[0], x[1], p); }, 0); }, tot = su(p ? partDe : importDe), nM = membres().length || 1, n = plural(L.length, 'despesa', 'despeses') + (FIL.q.trim() ? ' amb «' + esc(FIL.q.trim()) + '»' : '');
  return '<div class="tk tk-f"><div class="tk-a"><small>' + (p ? 'Li costa a ' + esc(p) : n) + '</small><b>' + eurG(tot) + '</b></div><div class="tk-b"><small>' + (p ? 'Ha avançat' : 'Per persona') + '</small><b>' + eurG(p ? su(avancat) : tot / nM) + '</b></div><button type="button" class="df-tr" data-dfx="tot">✕ Treure el filtre</button></div>' + (p && FIL.q.trim() ? '<p class="df-n">' + n + '</p>' : ''); }
function grupsTipus(){
  var T = [], vist = {}, G = despesesDia(), nou = function(a, b){ return (b.o.data || '').localeCompare(a.o.data || '') || (b.o.creat || '').localeCompare(a.o.creat || ''); };
  var res = function(k){ return reals(k).filter(function(o){ return passaFil(k, o); }).map(function(o){ return { k: k, o: o }; }); }, quan = function(x){ var n = dataDe(x.k, x.o); return n == null ? 9e9 : n; };
  catsTot().slice(2).concat(G.map(subDe)).forEach(function(c){ if (vist[c.sub]) return; vist[c.sub] = 1;
    var L = G.filter(function(g){ return subDe(g).sub === c.sub && passaFil('despeses', g); }).map(function(g){ return { k: 'despeses', o: g }; }).sort(nou), R = c.sub === 'entrades' ? res('activitats') : [];
    if (R.length) L = L.concat(R).sort(function(a, b){ return quan(b) - quan(a); });   // el que s'ha reservat i el que es paga allà, junt i el més nou a dalt
    if (L.length) T.push({ id: c.sub, n: c.n, ic: c.ic, c: c.c, L: L, u: R.length === L.length ? ['reserva', 'reserves'] : ['despesa', 'despeses'] }); });
  CATS_RES.slice(0, 2).forEach(function(c){ var L = res(c.k).sort(function(a, b){ return quan(a) - quan(b); });
    if (L.length) T.push({ id: c.k, n: c.p, ic: c.ic, c: c.c, L: L, u: ['reserva', 'reserves'] }); });
  return T; }
function llistaPerTipus(){
  var nM = membres().length || 1, MAX = 8;
  return grupsTipus().map(function(g){
    var fil = filtrat(), p = FIL.p, ob = fil || !TG_TANC[g.id], n = g.L.length, tots = fil || TG_TOT[g.id] || n <= MAX + 2, tot = g.L.reduce(function(a, x){ return a + importDe(x.k, x.o); }, 0);
    var falten = g.L.reduce(function(a, x){ return a + (alFinal(x.k, x.o) ? 0 : partsDe(x.k, x.o).filter(function(p){ return !p.fet && p.q > .004; }).length); }, 0);
    return '<section class="tg' + (ob ? ' obert' : '') + '" style="--c:' + g.c + '"><button class="tg-cap" data-tg="' + esc(g.id) + '" aria-expanded="' + ob + '"><span class="tg-ic" aria-hidden="true">' + icE(g.ic) + '</span>' +
      '<span class="tg-t"><b>' + esc(g.n) + '</b>' + (n === 1 && ob ? '</span>' : '<small>' + punts([plural(n, g.u[0], g.u[1]), falten ? '<em>' + (falten === 1 ? 'falta 1 pagament' : 'falten ' + falten + ' pagaments') + '</em>' : ''], true) + '</small></span>' +
      '<span class="tg-q"><b>' + eur(tot) + '</b><small>' + (p ? 'li toquen ' + eur(g.L.reduce(function(a, x){ return a + partDe(x.k, x.o, p); }, 0)) : eur(tot / nM) + ' per persona') + '</small></span>') + CHEV + '</button>' +
      (ob ? '<div class="tg-cos">' + (tots ? g.L : g.L.slice(0, MAX)).map(function(x){ return filaD(x.k, x.o, false); }).join('') +
        (tots ? '' : '<button class="linkbtn tg-mes" data-tgmes="' + esc(g.id) + '">Veure’n ' + (n - MAX) + ' més</button>') + '</div>' : '') + '</section>'; }).join(''); }
/* per dies: abans del viatge, en ordre; un cop ha començat, el més nou a dalt */
function llistaPerDia(){
  var r = rang(), avui = dn(SV.avui()), s = r && avui < r[0] ? 1 : -1, cur, h = '';
  var L = []; KS_RES.forEach(function(k){ reals(k).forEach(function(o){ if (passaFil(k, o)) L.push({ k: k, o: o, n: dataDe(k, o) }); }); }); despesesDia().forEach(function(g){ if (passaFil('despeses', g)) L.push({ k: 'despeses', o: g, n: dn(g.data) }); });
  L.sort(function(a, b){ return (a.n == null) - (b.n == null) || s * (a.n - b.n) || s * (a.o.creat || '').localeCompare(b.o.creat || ''); });
  L.forEach(function(x, i){ if (i && x.n === cur) return; cur = x.n; var del = L.filter(function(y){ return y.n === cur; });
    h += '<section class="tg obert"><div class="tg-cap fix"><span class="tg-t"><b>' + (cur == null ? 'Sense data' : esc(dataLlarga(cur))) + '</b></span>' + (del.length > 1 ? '<span class="tg-q"><b>' + eur(del.reduce(function(a, y){ return a + importDe(y.k, y.o); }, 0)) + '</b></span>' : '') + '</div>' +
      '<div class="tg-cos">' + del.map(function(y){ return filaD(y.k, y.o, true); }).join('') + '</div></section>'; });
  return h; }

/* una despesa, del tipus que sigui: es toca per obrir-la i veure qui ha pagat, marcar pagaments o editar-la */
function idNet(id){ return String(id).replace(/[^\w-]/g, ''); }
function idD(k, o){ return k === 'despeses' ? 'g-' + idNet(o.id) : 'r-' + KIND[k] + '-' + idNet(o.id); }
function resPendent(o){ var P = (o.reserves || []).filter(function(r){ return r.pagador && num(r.preu) > 0 && !r.pagada; });   // la reserva encara no s'ha pagat a l'hotel o a la companyia
  if (!P.length) return null; var d = P.map(function(r){ return dn(r.dataPagament); }).filter(function(n){ return n != null; }).sort(function(a, b){ return a - b; })[0];
  return { d: d == null ? null : d, tard: d != null && dn(SV.avui()) > d }; }
function filaD(k, o, dia){
  var c = k + ':' + o.id, ob = !!DX_OB[c], t = tipusInfo(k, o), n = dataDe(k, o), tot = importDe(k, o), cad = cadascu(k, o), gent = gentDe(k, o), pg = pagadorsDe(k, o), base = monedaBase();
  var parcial = gent.length && gent.length < membres().length, pend = k !== 'despeses' && resPendent(o), nits = k === 'allotjaments' ? dn(o.sortida) - dn(o.entrada) : 0;
  var fp = faltaPag(k, o), qui = pg.length ? (pend ? 'ho paga ' : 'ha pagat ') + iY(pg) : fp || importDe(k, o) ? '' : 'gratis';
  var sub = k === 'despeses' ? [qui, parcial ? 'entre ' + gent.length : '', o.moneda !== base ? eur2(o.quant) + ' ' + o.moneda : '']
    : k === 'allotjaments' ? [o.ciutat, nits > 0 ? plural(nits, 'nit', 'nits') : '', qui, parcial ? 'hi van ' + gent.length : '']
    : k === 'transports' ? [nomTipus(o.tipus), o.tornada && o.tornada.activa ? 'anada i tornada' : '', qui, parcial ? 'hi van ' + gent.length : '']
    : [o.tipus, o.ciutat, qui, parcial ? 'hi van ' + gent.length : ''];
  sub = sub.filter(Boolean); sub[0] = String(sub[0]).replace(/^./, function(x){ return x.toUpperCase(); });
  var E = estatD(k, o, pend), fet = E.ok ? ' ok" title="Tothom ha pagat' : '';
  return '<div class="dx' + (ob ? ' obert' : '') + '" id="' + idD(k, o) + '" style="--c:' + t.c + '"><button class="dx-cap" data-dx="' + esc(c) + '" aria-expanded="' + ob + '">' +
    (dia || n == null ? '<span class="dx-ic' + fet + '"><span aria-hidden="true">' + (k === 'transports' ? icTram({ t: o }) : icE(k === 'despeses' ? icDespesa(o) : t.ic)) + '</span></span>' : '<span class="dx-dt' + fet + '"><i>' + MO[dd(n).getUTCMonth()] + '</i><b>' + dd(n).getUTCDate() + '</b></span>') +
    '<span class="dx-t"><b>' + esc(titolDe(k, o)) + '</b><small>' + punts(sub) + '</small>' + (E.ok ? '<span class="sr">Tothom ha pagat</span>' : '') + '</span>' +
    '<span class="dx-q"><b' + (tot ? '>' + eur(tot) : fp ? ' class="sp">Sense preu' : '>Gratis') + '</b>' + (tot && FIL.p ? '<small>' + (gent.indexOf(FIL.p) >= 0 ? 'li toquen ' + eur(partDe(k, o, FIL.p)) : 'ho ha avançat') + '</small>' : tot && gent.length > 1 ? '<small>' + (cad != null ? eur(cad) + ' cadascú' : 'imports diferents') + '</small>' : '') + '</span>' + CHEV + (E.h ? '<span class="dx-e">' + E.h + '</span>' : '') + '</button>' +
    (ob ? '<div class="dx-cos">' + detallD(k, o) + '</div>' : '') + '</div>'; }
/* l'estat en un cop d'ull: si tothom ha pagat, un ✓ a la data; si no, les cares de qui falta. El que és «al final» en una despesa del dia a dia és el normal i no es diu */
var RELL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
var ICO_TARG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.500"/><path d="M3 10h18"/></svg>';
function estatD(k, o, pend){
  var P = partsDe(k, o).filter(function(p){ return p.q > .004; }), F = P.filter(function(p){ return !p.fet; }), h = '';
  var qui = F.map(function(p){ return p.de; }).filter(function(m, i, L){ return L.indexOf(m) === i; }), MAX = 7, mes = qui.length > MAX ? qui.length - MAX + 1 : 0;
  if (F.length && !alFinal(k, o)) h = '<span class="dx-f"><span class="cars" aria-hidden="true">' + qui.slice(0, mes ? MAX - 1 : MAX).map(function(m){ return cara(m, 'ara'); }).join('') + (mes ? '<i class="cara ara">+' + mes + '</i>' : '') + '</span><span>' + (F.length === 1 ? 'Falta ' : 'Falten ') + F.length + ' · <b>' + eur(F.reduce(function(a, p){ return a + p.q; }, 0)) + '</b></span></span>';
  else if (F.length && k !== 'despeses') h = '<span class="dx-n">Es paga al final del viatge</span>';
  if (faltaPag(k, o)) h += '<span class="dx-l fp">' + ICO_TARG + faltaPag(k, o) + '</span>';
  if (pend) h += '<span class="dx-l' + (pend.tard ? ' ko' : '') + '">' + RELL + 'Reserva per pagar' + (pend.d == null ? '' : pend.tard ? ' · era fins al ' + curtDia(pend.d) : ' · fins al ' + curtDia(pend.d)) + '</span>';
  return { ok: P.length > 0 && !F.length, h: h }; }
/* una persona: la cara, el nom i, si cal, el seu import. Es toca per marcar que ha pagat (o per veure'n el comprovant) */
function xip(p, mostraQ, fi){
  var cos = function(cl){ return cara(p.de, cl) + '<span>' + esc(p.de) + (p.fet && p.comp ? '<span class="clip">' + CLIP + '</span>' : '') + '</span>' + (mostraQ ? '<small>' + eur(p.q) + '</small>' : ''); };
  if (p.fet) return '<button class="pers pagat' + (p.comp || CREADOR ? '' : ' sense') + '" data-desfer="' + esc(p.ref) + '"' + (p.comp ? ' data-comp="' + esc(p.comp) + '" data-nom="' + esc('Comprovant ' + deN(p.de)) + '" title="Veure el comprovant"' : ' title="Ja ha pagat"') + '>' + cos('fet') + '</button>';
  return fi ? '<span class="pers comptat">' + cos('fi') + '</span>' : '<button class="pers pendent" data-marcar="' + esc(p.ref) + '" title="Marcar que ha pagat">' + cos('ara') + '</button>'; }
function detallD(k, o){
  var h = '', TP = partsDe(k, o).filter(function(p){ return p.q > .004; }), P = TP.filter(function(p){ return !p.dif; }), dif = TP.filter(function(p){ return p.dif; })[0], fi = alFinal(k, o), cad = cadascu(k, o), gent = gentDe(k, o), pg = pagadorsDe(k, o), falten = {}, esG = k === 'despeses';
  TP.forEach(function(p){ if (!p.fet) falten[p.de] = 1; }); var nF = Object.keys(falten).length;
  if (!esG) h += (faltaPag(k, o) ? '<div class="dx-r rsv"><span>' + faltaPag(k, o) + '.</span>' + (potEditar() ? '<button class="chipbtn marcar" data-posapag="' + k + '|' + esc(o.id) + '">Posar-lo ara</button>' : '') + '</div>' : '') + liniesReserva(k, o);
  if (!TP.length) h += pg.length && gent.length && importDe(k, o) ? '<p class="dx-p">Només hi participa ' + esc(iY(gent)) + ': no hi ha res a repartir.</p>' : '';
  else if (fi) h += '<p class="dx-p">' + (cad != null ? 'A cadascú li toquen <b>' + eur(cad) + '</b>.' : 'Cadascú té el seu import.') + ' ' + (nF ? 'Es descompta quan passeu comptes, al final del viatge.' : 'Ja està tot pagat.') + '</p><div class="cares">' +
      P.filter(function(p){ return !p.fet; }).map(function(p){ return xip(p, cad == null, true); }).join('') + pg.filter(function(m){ return gent.indexOf(m) >= 0; }).map(xipPagador).join('') + P.filter(function(p){ return p.fet; }).map(function(p){ return xip(p, cad == null, true); }).join('') + '</div>';
  else { var primer = true;
    pg.forEach(function(a){ var L = P.filter(function(p){ return p.a === a; }); if (!L.length) return;
      h += '<div class="dx-h"><span>' + (cad != null ? 'Cadascú paga <b>' + eur(cad) + '</b>' : 'Cadascú paga la seva part') + ' a <b>' + esc(a) + '</b></span>' + (primer ? '<small>' + (nF ? (gent.length - nF) + ' de ' + gent.length + ' han pagat' : 'tothom ha pagat') + '</small>' : '') + '</div>'; primer = false;
      h += '<div class="cares">' + L.filter(function(p){ return !p.fet; }).map(function(p){ return xip(p, cad == null); }).join('') + (gent.indexOf(a) >= 0 ? xipPagador(a) : '') + L.filter(function(p){ return p.fet; }).map(function(p){ return xip(p, cad == null); }).join('') + '</div>'; });
    if (P.some(function(p){ return !p.fet; })) h += '<p class="dx-nota">Toca qui ja hagi pagat.</p>'; }
  // dues reserves a preus diferents: qui la va treure més barata compensa l'altre
  if (dif) h += '<div class="dx-h"><span>La reserva ' + esc(deN(dif.de)) + ' va sortir més barata: ' + (fi && !dif.fet ? 'al final compensa' : 'paga') + ' <b>' + eur(dif.q) + '</b> a <b>' + esc(dif.a) + '</b> i així a tothom li costa igual</span></div>' + (fi && !dif.fet ? '' : '<div class="cares">' + xip(dif, true) + '</div>');
  var arx = esG ? (o.arxius || []).map(function(a){ return '<button class="chipbtn" data-fitxer="' + esc(a.id) + '">' + ico('description') + esc(a.nom) + '</button>'; }).join('') : '';
  if (esG && o.moneda !== monedaBase()) h += '<p class="dx-nota">' + esc(eur2(o.quant) + ' ' + o.moneda + ' (1 ' + monedaBase() + ' = ' + String(o.canvi).replace('.', ',') + ' ' + o.moneda + ')') + '</p>';
  return h + '<div class="dx-peu">' + (esG ? '<button class="chipbtn" data-desp="' + esc(o.id) + '">Editar</button>' : potEditar() ? '<button class="chipbtn" data-obre="' + KIND[k] + ':' + esc(o.id) + '">Editar</button>' : '') +
    (esG ? '' : '<button class="chipbtn" data-anar="' + cardId(KIND[k], o.id) + '">Veure a l’itinerari</button>') + (fi && nF ? '<button class="chipbtn" data-vm="deutes">Qui deu a qui</button>' : '') + arx + '</div>'; }
function xipPagador(m){ return '<span class="pers payer" title="Ho ha avançat">' + cara(m, 'paga') + '<span>' + esc(m) + '</span></span>'; }
/* la reserva en si: si qui la va fer ja l'ha pagada (a l'hotel, a la companyia…) i, si no, fins quan es pot pagar */
function liniesReserva(k, o){
  var R = o.reserves || [], seva = R.length > 1 ? 'la seva reserva' : 'la reserva';
  return R.map(function(r, ri){ if (!r.pagador || !num(r.preu)) return ''; var ref = k + '|' + o.id + '|' + ri, d = dn(r.dataPagament), qui = '<b>' + esc(r.pagador) + '</b>';
    if (r.pagada) return '<div class="dx-r ok"><span>✓ ' + qui + ' ja ha pagat ' + seva + '</span>' + (r.pagada.id || CREADOR ? '<button class="chipbtn" data-desfer="' + esc(ref) + '|*"' + (r.pagada.id ? ' data-comp="' + esc(r.pagada.id) + '" data-nom="Factura de la reserva" title="Veure la factura"' : '') + '>' + (r.pagada.id ? 'Factura' : 'Desfer-ho') + '</button>' : '') + '</div>';
    var tard = d != null && dn(SV.avui()) > d;
    return '<div class="dx-r ' + (tard ? 'ko' : 'rsv') + '"><span>' + qui + ' encara no ha pagat ' + seva + '.' + (d == null ? '' : (tard ? ' El termini era el <b>' : ' Termini: <b>') + fdM(d).replace(/ /g, '\u00a0') + '</b>') + '</span><button class="chipbtn marcar" data-pagres="' + esc(ref) + '">Marcar pagada</button></div>'; }).join(''); }

/* ---------- qui deu a qui: tot el que falta per pagar, en un sol lloc ---------- */
var QD = { a: [], f: [] };
function vistaDeutes(X){
  var M = membres(), soc = M.indexOf(SOC) >= 0 ? SOC : '', meu = function(d){ return !soc || d.de === soc || d.a === soc; }, primer = function(a, b){ return soc ? (b.de === soc) - (a.de === soc) : 0; };
  var A = QD.a = X.ara.filter(meu).sort(primer), F = QD.f = X.fi.filter(meu).sort(primer), P = X.fets.filter(meu).sort(function(a, b){ return (b.n || 0) - (a.n || 0); });
  var tot = function(L){ return L.reduce(function(a, d){ return a + d.q; }, 0); };
  var h = quiEts(X, false);
  // d'una persona: primer el que ha de pagar ella, i després, agrupats, els que li han de pagar
  var nd = function(L){ return L.filter(function(d){ return d.de === soc; }).length; }, files = function(L, q){ var n = soc ? nd(L) : 0; return (n ? '<ul>' + L.slice(0, n).map(function(x, i){ return filaDeute(x, q + i); }).join('') + '</ul>' : '') + (n < L.length ? grupsDeute(L.slice(n), q, n) : ''); };
  var bloc = function(cl, t, L, q, buit){ return '<section class="qd-p ' + cl + '"><header><div><h3>' + t + '</h3></div>' + (L.length && !soc ? '<b>' + eur(tot(L)) + '</b>' : '') + '</header>' + (!L.length ? '<p class="qd-ok">✓ ' + buit + '</p>' : files(L, q) + (!soc || nd(L) < L.length ? '<p class="qd-h">Toca qui ja hagi pagat</p>' : '')) + '</section>'; };
  // l'ordre: els comptes del final, el que s'ha de pagar ara i, plegat, el que ja està pagat
  if (F.length || (!soc && teFinals())) h += bloc('fi', 'Al final del viatge', F, 'f', 'Tothom està en paus.');
  if (A.length || !soc) h += bloc('ara', 'Per pagar ara', A, 'a', 'No hi ha cap pagament pendent.');
  if (P.length) h += '<section class="qd-p fets"><button class="qd-cap" data-qdfets="1" aria-expanded="' + QD_FETS + '"><h3>Ja pagat</h3><small>' + plural(P.length, 'pagament', 'pagaments') + '</small>' + CHEV + '</button>' + (QD_FETS ? '<ul>' + P.map(filaFet).join('') + '</ul>' : '') + '</section>';
  return h; }
function teFinals(){ return llista('despeses').some(function(g){ return alFinal('despeses', g); }) || KS_RES.some(function(k){ return reals(k).some(function(o){ return alFinal(k, o); }); }); }
function perQue(L){ return punts(L.map(function(x){ return titolDe(x.k, x.o) + (x.p.dif ? ' (diferència)' : '') + (L.length > 1 ? ' ' + junt(eur(x.p.q)) : ''); })); }
function filaDeute(d, i){ return '<li class="qd">' + cara(d.a, 'paga') + '<span class="qd-t"><span><b>' + esc(d.de) + '</b> paga a <b>' + esc(d.a) + '</b></span>' + (d.L ? '<small>' + perQue(d.L) + '</small>' : '') + '</span><b class="qd-q">' + eur(d.q) + '</b><button class="chipbtn marcar" data-qd="' + i + '">Marcar pagat</button></li>'; }
/* de tothom: per qui cobra. A dalt, a qui es paga, per què i quant; a sota, les cares de qui encara no ho ha fet */
function grupsDeute(L, q, n0){
  var G = [], de = {}; L.forEach(function(d, i){ if (!de['$' + d.a]) G.push(de['$' + d.a] = { a: d.a, F: [], t: 0 }); de['$' + d.a].F.push({ d: d, i: q + (i + (n0 || 0)) }); de['$' + d.a].t += d.q; });
  return G.map(function(g){
    var n = g.F.length, igual = g.F.every(function(x){ return Math.abs(x.d.q - g.F[0].d.q) < .011; }), per = [];
    g.F.forEach(function(x){ (x.d.L || []).forEach(function(y){ var t = titolDe(y.k, y.o); if (per.indexOf(t) < 0) per.push(t); }); });
    if (n === 1) { var x = g.F[0], d = x.d; return '<div class="qd-1"><button class="qd-s pendent" data-qd="' + x.i + '" title="Marcar pagat" aria-label="Marcar pagat: ' + esc(d.de) + ' paga ' + esc(eur(d.q)) + ' a ' + esc(d.a) + '">' + cara(d.de, q === 'f' ? 'fi' : 'ara') + '<span class="qd-gt"><span><b>' + esc(d.de) + '</b> paga a <b>' + esc(d.a) + '</b></span>' + (d.L ? '<small>' + perQue(d.L) + '</small>' : '') + '</span><b class="qd-q">' + eur(d.q) + '</b></button>' + botoRecorda(q, [x.i]) + '</div>'; }
    return '<div class="qd-g">' + cara(g.a, 'paga') + '<span class="qd-gt"><span>Paguen a <b>' + esc(g.a) + '</b></span>' + (per.length ? '<small>' + punts(per.slice(0, 3).concat(per.length > 3 ? [(per.length - 3) + ' més'] : [])) + '</small>' : '') + '</span>' +
      (G.length > 1 || igual ? '<span class="qd-gq">' + (G.length > 1 ? '<b>' + eur(g.t) + '</b>' : '') + (igual ? '<small><b>' + eur(g.F[0].d.q) + '</b> cadascú</small>' : '') + '</span>' : '') + botoRecorda(q, g.F.map(function(x){ return x.i; })) + '</div><div class="cares">' +
      g.F.map(function(x){ var d = x.d; return '<button class="pers pendent" data-qd="' + x.i + '" title="Marcar pagat" aria-label="Marcar pagat: ' + esc(d.de) + ' paga ' + esc(eur(d.q)) + ' a ' + esc(d.a) + '">' + cara(d.de, q === 'f' ? 'fi' : 'ara') + '<span>' + esc(d.de) + '</span>' + (igual ? '' : '<small>' + eur(d.q) + '</small>') + '</button>'; }).join('') + '</div>'; }).join(''); }
/* ---------- recordar-ho per WhatsApp ----------
   Obre WhatsApp amb el missatge escrit (qui, quant, de què i l'enllaç per marcar-ho); qui l'envia tria a quin xat i el pot canviar. La web no envia res */
var ICO_XAT = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.500 11.700a8.200 8.200 0 0 1-12 7.200L3.500 20.500l1.600-4.800a8.200 8.200 0 1 1 15.400-4z"/><path d="M8.500 10.300h7M8.500 13.500h4.500"/></svg>';
function botoRecorda(q, I){ return '<button type="button" class="qd-rec" data-rec="' + q + ':' + I.map(function(i){ return String(i).replace(/\D/g, ''); }).join(',') + '" title="Recordar-ho per WhatsApp" aria-label="Recordar-ho per WhatsApp">' + ICO_XAT + '</button>'; }
function textRecorda(L, fi){ var a = L[0].a, meu = SOC === a, un = L.length === 1, x = L[0], T = [], per = [], lim = null;
  L.forEach(function(d){ (d.L || []).forEach(function(y){ var t = titolDe(y.k, y.o), r = y.k !== 'despeses' && resPendent(y.o); if (per.indexOf(t) < 0) per.push(t); if (r && r.d != null && !r.tard && (lim == null || r.d < lim)) lim = r.d; }); });
  var tit = per.map(function(t){ return '«' + t + '»'; }), fins = lim != null ? ' abans del ' + llarga(lim).replace(/ de \d{4}$/, '') : '';
  T.push('Hola' + (un ? ' ' + x.de : '') + '! 👋');
  if (un) T.push(fi ? 'Per passar comptes del viatge, et falten ' + eur(x.q) + '.' : x.L.length === 1 ? 'Et falten ' + eur(x.q) + ' de ' + tit[0] + '.' : 'Et falten ' + eur(x.q) + ':\n' + x.L.map(function(y){ return '• ' + titolDe(y.k, y.o) + ': ' + eur(y.p.q); }).join('\n'));
  else T.push((fi ? 'Per passar comptes del viatge, falten:' : 'Falten aquests pagaments' + (per.length && per.length < 4 ? ' de ' + iY(tit) : '') + ':') + '\n' + L.slice().sort(function(p, q){ return q.q - p.q; }).map(function(d){ return '• ' + d.de + ': ' + eur(d.q); }).join('\n'));
  T.push((meu ? un ? 'Me’ls pots passar' : 'Me’ls podeu passar' : (un ? 'Els pots passar a ' : 'Els podeu passar a ') + a) + fins + '?');
  T.push((un ? 'Quan ho facis, marca-ho aquí:' : 'Quan ho feu, marqueu-ho aquí:') + '\n' + location.origin + location.pathname + '?deutes#' + ID); return T.join('\n').replace(/\u00a0/g, ' '); }
function enviaRecord(L, fi){ if (L.length) window.open('https://wa.me/?text=' + encodeURIComponent(textRecorda(L, fi)), '_blank', 'noopener'); }
function filaFet(d){ return '<li class="qd">' + cara(d.de, 'fet') + '<span class="qd-t"><span><b>' + esc(d.de) + '</b> va pagar a <b>' + esc(d.a) + '</b></span><small>' + (d.liq ? 'Comptes del final' : esc(titolDe(d.k, d.o)) + (d.p.dif ? ' (diferència)' : '')) + (d.n != null ? ' · ' + curtDia(d.n) : '') + '</small></span><b class="qd-q">' + eur(d.q) + '</b>' +
  (d.liq ? '<button class="chipbtn" data-desp="' + esc(d.liq.id) + '">Editar</button>' : d.p.comp || CREADOR ? '<button class="chipbtn" data-desfer="' + esc(d.p.ref) + '"' + (d.p.comp ? ' data-comp="' + esc(d.p.comp) + '" data-nom="' + esc('Comprovant ' + deN(d.de)) + '"' : '') + '>' + (d.p.comp ? 'Comprovant' : 'Desfer-ho') + '</button>' : '<span></span>') + '</li>'; }

/* ---------- a l'itinerari només surt un avís si falta gent per pagar, i porta a aquella despesa ---------- */
function avisPagament(k, o){ var fp = faltaPag(k, o); if (fp) return potEditar() ? '<button class="pin falta anar" data-posapag="' + k + '|' + esc(o.id) + '">' + (fp === 'Falta dir qui ho paga' ? 'Dir qui ho paga' : fp === 'Falta posar el preu' ? 'Posar el preu' : 'Posar el pagament') + ' →</button>' : ''; if (alFinal(k, o)) return ''; var nom = {}; partsDe(k, o).forEach(function(p){ if (!p.fet && p.q > .004) nom[p.de] = 1; }); var f = Object.keys(nom).length;
  return f ? '<button class="pin falta anar" data-anarres="' + KIND[k] + '|' + esc(idNet(o.id)) + '">' + (f === 1 ? 'Falta 1' : 'Falten ' + f) + ' per pagar →</button>' : ''; }

/* =================== PESTANYA «RESUM»: ELS DINERS =================== (l'altra vista, «El viatge», és a js/resum.js) */
var QUI_R = '';
var ICO_XLS = '<span class="xls-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 12.5h7M8.5 15.5h7M12 12.5v6"/></svg><svg class="xls-fl" viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5v6M3.5 6.2 6 8.7l2.5-2.5"/></svg></span>';
/* un apartat: el títol fora i el contingut a la caixa blanca */
function apartat(t, cos, dreta, cl){ return '<section class="tg obert ap' + (cl ? ' ' + cl : '') + '"><div class="ap-cap"><h3>' + t + '</h3>' + (dreta || '') + '</div><div class="tg-cos">' + cos + '</div></section>'; }
/* sense cap reserva ni cap despesa, l'Excel sortiria buit */
function hiHaExcel(){ return !!despesesDia().length || KS_RES.some(function(k){ return llista(k).some(function(o){ return !o.pla; }); }); }
function pintarDin(){
  var M = membres(), nM = M.length || 1, total = totalViatge(), h = '';
  if (!hiHaDespeses()) return '<div class="empty">Encara no hi ha cap despesa. Quan afegiu allotjaments, transports, menjars, taxis… aquí veureu en què se’n van els diners.</div>';
  // el cost real de cada persona (cadascú pot anar a reserves diferents i compartir despeses diferents) o la mitjana del grup
  var CP = costPersones(), qui = QUI_R && M.indexOf(QUI_R) >= 0 ? QUI_R : '';
  var ara = catsTot().map(function(c){ return { c: c, v: qui ? CP[qui].cats[c.k || c.sub] || 0 : catVal(c) / nM }; }).filter(function(x){ return x.v > 0.004; }).sort(function(a, b){ return b.v - a.v; });
  var meu = qui ? CP[qui].total : total / nM, dif = meu - total / nM;
  var pcM = function(v){ var pc = meu ? v / meu * 100 : 0; return pc > 0 && pc < 1 ? '<1%' : Math.round(pc) + '%'; };
  h += '<div class="tk tk-rs"><div class="tk-a"><label class="rh-qui"><span>' + (qui ? 'Cost real de' : 'Cost per persona') + '</span><select id="rh_qui" aria-label="De qui vols veure el cost">' +
    '<option value="">Mitjana del grup</option>' + M.map(function(m){ return '<option' + (m === qui ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></label><b class="rh-big">' + eurG(meu) + '</b></div>' +
    '<div class="tk-b">' + (qui ? '<small>Mitjana del grup</small><b>' + eurG(total / nM) + '</b><small>' + (dif > .5 ? eur(dif) + ' més' : dif < -.5 ? eur(-dif) + ' menys' : 'el mateix') + '</small>'
      : '<small>Total del viatge</small><b>' + eurG(total) + '</b><small>' + plural(nM, 'persona', 'persones') + '</small>') + '</div></div>';
  if (ara.length) h += apartat('En què se’n va', '<div class="rs-d">' + donut(ara.map(function(x){ return { k: x.c.k || x.c.sub, n: x.c.n, c: x.c.c, v: x.v }; }), meu, qui ? 'en total' : 'per persona') + '</div><ul class="rs-l">' + ara.map(function(x){
    return '<li data-tp="' + esc(x.c.k || x.c.sub) + '" style="--c:' + x.c.c + '"><span class="tg-ic" aria-hidden="true">' + icE(x.c.ic) + '</span><span class="rs-n"><b>' + esc(x.c.n) + '</b><small>' + pcM(x.v) + '</small></span><span class="rs-q"><b>' + eur(x.v) + '</b>' + (qui ? '' : '<small>' + eur(x.v * nM) + ' en total</small>') + '</span></li>'; }).join('') + '</ul>', '', 'rs-tp');
  return h + plecs([plecDies(qui), plecNits(), plecActivitats(), plecPersones()]); }
/* el que hi ha plegat: què costa cada dia, cada nit i cada activitat, i els comptes de cadascú */
function preuP(v){ return '<span class="pl-q"><b>' + eur(v) + '</b><small>per persona</small></span>'; }
function plecDies(qui){ var L = despesaDies(qui); if (!L.length) return ''; var tot = function(d){ return d.tot - (DTRANS ? 0 : d.v.transports || 0); }, m = L.reduce(function(a, d){ return tot(d) > tot(a) ? d : a; }), mx = tot(m) || 1;
  return plec('di', { c: '#2B62B5', ic: 'calendar_month', t: 'Despesa per dia' + (qui ? ' ' + esc(deN(qui)) : ''), a: 'Despesa per dia i persona', s: tot(m) > .5 ? 'El més car, ' + (m.lab ? m.lab === 'Abans' ? 'abans de marxar' : 'en tornar' : curtDia(m.n)) + ': ' + eur(Math.round(tot(m))).replace(/,00(?=\D|$)/, '') : '', d: L.length > 2 ? '<span class="pl-g">' + L.map(function(d){ return '<i style="height:' + Math.max(8, Math.sqrt(tot(d) / mx) * 100).toFixed(0) + '%"></i>'; }).join('') + '</span>' : '', cos: function(){ return grafDies(); } }); }
function plecNits(){ var L = costPerLloc(), n = L.reduce(function(a, x){ return a + x.nits; }, 0), m; if (!n) return ''; m = L.reduce(function(a, x){ return x.a > a.a ? x : a; });
  return plec('ni', { c: '#0E8C7A', ic: 'bedtime', t: 'Cost per nit', a: 'Cost per nit i persona a cada lloc', s: L.length > 1 ? 'El lloc més car, ' + esc(nomCurt(m.c)) : 'A ' + esc(nomCurt(m.c)), d: preuP(L.reduce(function(a, x){ return a + x.a * x.nits; }, 0) / n), cos: function(){ return barres(L.map(function(x){ return { n: x.c, s: plural(x.nits, 'nit', 'nits'), v: x.a, c: color(x.c) }; })); } }); }
function plecActivitats(){ var L = llistaActivitats(); if (!L.length) return ''; return plec('ac', { c: '#8A4FD6', ic: 'confirmation_number', t: 'Activitats', a: 'Import de les activitats', s: L.length === 1 ? esc(L[0].n) : L.length + ' en total', d: preuP(L.reduce(function(a, x){ return a + x.v; }, 0)), cos: function(){ return barres(L); } }); }
function plecPersones(){ var M = membres(), R = comptesPersona(), deu = M.filter(function(m){ return R[m].saldo <= -RES_ES; }).length, cobra = M.filter(function(m){ return R[m].saldo >= RES_ES; }).length; if (M.length < 2) return '';
  return plec('cp', { c: '#D07A10', ic: 'groups', t: 'Comptes de cada persona', s: deu ? deu + (deu === 1 ? ' ha' : ' han') + ' de pagar i ' + cobra + (cobra === 1 ? ' ha' : ' han') + ' de cobrar' : 'Tothom està al dia', d: '<span class="cares-m">' + M.slice(0, 4).map(function(m){ return cara(m); }).join('') + (M.length > 4 ? '<i class="cara mes">+' + (M.length - 4) + '</i>' : '') + '</span>', cos: function(){ return comptesHtml(); } }); }
/* una fila per cosa: què és, la barra i l'import */
function barres(L, max){ var mx = L.reduce(function(a, x){ return Math.max(a, x.v); }, 0) || 1;
  return '<ul class="br">' + (max ? L.slice(0, max) : L).map(function(x){ return '<li><i class="br-c" style="background:' + (x.c || '#A9B4BF') + '"></i><span class="br-n"><b>' + esc(x.n) + '</b><small>' + esc(x.s) + '</small></span><span class="br-t" aria-hidden="true"><i style="width:' + Math.max(1.5, x.v / mx * 100).toFixed(1) + '%"></i></span><b class="br-q">' + eur(x.v) + '</b></li>'; }).join('') + '</ul>'; }
/* preu per persona de cada activitat (reservada o pagada allà mateix), de la més cara a la més barata */
function llistaActivitats(){ var fila = function(nom, s, n, v){ return { n: nom || 'Activitat', s: [s, n != null ? fdC(n) : ''].filter(Boolean).join(', '), v: v, c: '#8A4FD6' }; };
  return llista('activitats').map(function(o){ return fila(o.nom, o.ciutat, dn(o.data), perPers(o)); }).concat(despesesDia().filter(function(g){ return subDe(g).sub === 'entrades'; }).map(function(g){ return fila(g.concepte, '', dn(g.data), (+g.eur || 0) / ((g.entre || []).length || 1)); })).filter(function(x){ return x.v > 0; }).sort(function(a, b){ return b.v - a.v; }); }
/* un sol compte per persona, amb tot: el que li costa, el que ha pagat i el que falta. Tocant-lo es veu a qui ha de pagar */
function comptesHtml(){
  var X = deutes(), R = comptesPersona(X), M = membres(), mx = M.reduce(function(a, m){ return Math.max(a, Math.abs(R[m].saldo)); }, 0) || 1;
  return '<div class="cps"><div class="cps-h" aria-hidden="true"><span></span><span>Persona</span><span>Li costa</span><span>Ha pagat</span><span></span><span>Saldo</span></div><ul>' + M.map(function(m){
    var r = R[m], v = Math.round(r.saldo * 100) / 100, pos = v >= RES_ES, neg = v <= -RES_ES, ob = !!CP_OB[m];
    var seus = function(L, t){ return L.filter(function(d){ return d.de === m || d.a === m; }).sort(function(a, b){ return (b.de === m) - (a.de === m); }).map(function(d){
      return '<li>' + cara(d.de === m ? d.a : d.de, d.de === m ? 'paga' : 'fi') + '<span>' + (d.de === m ? 'Paga a <b>' + esc(d.a) + '</b>' : '<b>' + esc(d.de) + '</b> li paga') + '<small>' + (d.L ? perQue(d.L) : t) + '</small></span><b>' + eur(d.q) + '</b></li>'; }).join(''); };
    var det = ob ? seus(X.fi, 'al final del viatge') + seus(X.ara, 'ara') : '';
    return '<li class="cp' + (ob ? ' obert' : '') + '"><button class="cp-cap" data-cpm="' + esc(m) + '" aria-expanded="' + ob + '">' + cara(m, pos ? 'paga' : neg ? 'ara' : 'fet') + '<b class="cp-n">' + esc(m) + '</b><span class="cp-v"><small>Li costa </small>' + eur(r.cost) + '</span><span class="cp-v"><small>Ha pagat </small>' + eur(r.pagat) + '</span>' +
      '<span class="cp-b" aria-hidden="true"><i class="' + (pos ? 'p' : 'n') + '" style="width:' + Math.min(50, Math.abs(v) / mx * 50) + '%"></i></span>' +
      '<span class="cp-s ' + (pos ? 'pos' : neg ? 'neg' : 'zero') + '">' + (pos ? '<small>Li han de tornar</small><b>' + eur(v) + '</b>' : neg ? '<small>Ha de pagar</small><b>' + eur(-v) + '</b>' : '<b>Al dia</b>') + '</span>' + CHEV + '</button>' +
      (ob ? det ? '<ul class="cp-d">' + det + '</ul>' : '<p class="qd-ok">✓ Ni deu res ni li deuen res.</p>' : '') + '</li>'; }).join('') + '</ul>' +
    (X.ara.length + X.fi.length ? '<button class="linkbtn tg-mes" data-anartab="desp" data-vmset="deutes">Marcar pagaments a Despeses</button>' : '') + '</div>'; }
/* el que costa cada dia, per tipus · qui = una persona: la seva part; sense: la mitjana per persona. El que es paga abans o després del viatge té la seva columna,
   i així la suma de totes és el cost per persona de dalt */
function despesaDies(qui){
  var r = rang(), nM = membres().length || 1; if (!r) return [];
  var D2 = {}, abans = { n: null, lab: 'Abans', v: {}, tot: 0 }, despres = { n: null, lab: 'Després', v: {}, tot: 0 }; for (var n = r[0]; n <= r[1]; n++) D2[n] = { n: n, v: {}, tot: 0 };
  var suma = function(n, t, q){ if (!(q > 0)) return; var d = D2[n] || (n != null && n > r[1] ? despres : abans); d.v[t] = (d.v[t] || 0) + q; d.tot += q; };
  var part = function(o){ return qui ? (o.reserves || []).reduce(function(a, x){ return a + (partics(x).indexOf(qui) >= 0 ? quota(o, x) : 0); }, 0) : totalItem(o) / nM; };
  llista('allotjaments').forEach(function(o){ var e = dn(o.entrada), x = dn(o.sortida); if (e == null || x == null || x <= e) return; var q = part(o) / (x - e); for (var n = e; n < x; n++) suma(n, 'allotjaments', q); });
  llista('transports').forEach(function(o){ suma(dn(o.dataSortida), 'transports', part(o)); });
  llista('activitats').forEach(function(o){ suma(dn(o.data), 'entrades', part(o)); });
  despesesDia().forEach(function(g){ suma(dn(g.data), subDe(g).sub, qui ? partEur(g, qui) : (+g.eur || 0) / nM); });
  return (abans.tot > .004 ? [abans] : []).concat(Object.keys(D2).map(function(k){ return D2[k]; }).sort(function(a, b){ return a.n - b.n; }), despres.tot > .004 ? [despres] : []); }
/* els tipus que surten en aquests dies, amb el seu nom i color */
function tipusDies(L){ var vist = {};
  return catsTot().concat(despesesDia().map(subDe)).filter(function(c){ var k = c.k || c.sub; if (vist[k]) return false; vist[k] = 1; return L.some(function(d){ return d.v[k] > .004; }); }); }
var DIES_G = [];
function grafDies(){
  var qui = QUI_R && membres().indexOf(QUI_R) >= 0 ? QUI_R : '', L = despesaDies(qui); if (!L.length) return ''; var r0 = rang()[0];
  var T = tipusDies(L).filter(function(c){ return DTRANS || c.k !== 'transports'; }), tot = function(d){ return d.tot - (DTRANS ? 0 : d.v.transports || 0); }, mx = L.reduce(function(m, d){ return Math.max(m, tot(d)); }, 0) || 1; DIES_G = [];
  var cims = []; L.map(function(d, i){ return i; }).sort(function(a, b){ return tot(L[b]) - tot(L[a]); }).forEach(function(i){ if (cims.length < 5 && tot(L[i]) > .004 && !cims.some(function(j){ return Math.abs(i - j) < 2; })) cims.push(i); });
  var h = '<div class="dies-wrap"><div class="dies">';
  L.forEach(function(d, i){ var t = tot(d), dt = d.lab ? null : dd(d.n), hi = T.filter(function(c){ return d.v[c.k || c.sub] > .004; });
    DIES_G.push({ n: d.lab ? d.lab + ' del viatge' : fdC(d.n), t: t, L: hi.map(function(c){ return { n: c.n, c: c.c, v: d.v[c.k || c.sub] }; }).sort(function(a, b){ return b.v - a.v; }) });
    h += '<button type="button" class="dia' + (cims.indexOf(i) >= 0 ? ' cim' : '') + '" data-di="' + i + '" aria-label="' + esc(DIES_G[i].n + ': ' + eur(t) + (hi.length ? ' (' + DIES_G[i].L.map(function(c){ return c.n.toLowerCase() + ' ' + eur(c.v); }).join(', ') + ')' : '')) + '">' +
      '<span class="cw"><span class="cl" style="height:' + (t / mx * 100).toFixed(2) + '%">' + hi.slice().reverse().map(function(c){ return '<i style="flex-grow:' + d.v[c.k || c.sub].toFixed(3) + ';background:' + c.c + '"></i>'; }).join('') + '</span>' +
      (t >= .005 ? '<span class="pic" style="bottom:calc(' + (t / mx * 100).toFixed(2) + '% + 4px)">' + (t >= 10 ? Math.round(t).toLocaleString('ca-ES') : eur(t).replace(/\s?\S+$/, '')) + '</span>' : '') + '</span>' +
      '<span class="dl">' + (d.lab ? '<small class="fv">' + d.lab + '</small>' : '<b>' + dt.getUTCDate() + '</b><small>' + (dt.getUTCDate() === 1 || d.n === r0 ? MO[dt.getUTCMonth()] : WD[dt.getUTCDay()]) + '</small>') + '</span></button>'; });
  return '<div class="rs-di"><div class="tg-cos">' + (reals('transports').length ? '<div class="seg segp" role="group" aria-label="Transports al gràfic"><button data-dtrans="1" aria-pressed="' + DTRANS + '">Amb transports</button><button data-dtrans="0" aria-pressed="' + !DTRANS + '">Sense</button></div>' : '') + h + '</div></div><div class="chart-legend">' + T.map(function(c){ return '<span><i style="background:' + c.c + '"></i>' + esc(c.n) + '</span>'; }).join('') + '</div></div></div>'; }
/* en passar per un dia (o tocar-lo), el detall al costat de la columna */
function fitxaDia(el){ var w = $('.rs-di .tg-cos'), t = w && w.querySelector('.di-f'), x = el && DIES_G[+el.dataset.di]; $$('.dia.sel').forEach(function(d){ d.classList.remove('sel'); });
  if (!w || !x || !(x.t > .004)) { if (t) t.remove(); return; }
  if (!t) { t = document.createElement('div'); t.className = 'di-f'; w.appendChild(t); }
  el.classList.add('sel'); t.innerHTML = '<b>' + esc(x.n) + '<em>' + eur(x.t) + '</em></b>' + x.L.map(function(c){ return '<span><i style="background:' + c.c + '"></i>' + esc(c.n) + '<em>' + eur(c.v) + '</em></span>'; }).join('');
  var a = el.getBoundingClientRect(), b = w.getBoundingClientRect(), q = t.offsetWidth, dr = a.right - b.left + 6; t.style.left = Math.max(8, dr + q <= b.width - 8 ? dr : a.left - b.left - q - 6) + 'px'; }
document.addEventListener('mouseover', function(e){ if (TAB !== 'din' || !e.target.closest) return; var d = e.target.closest('.dia'); if (d) fitxaDia(d); else if (!e.target.closest('.di-f')) fitxaDia(null);
  var r = e.target.closest('[data-tp]'); triaTipus(r ? r.dataset.tp : ''); });
document.addEventListener('click', function(e){ if (TAB !== 'din') return; var d = e.target.closest('.dia'), r = e.target.closest('[data-tp]'); fitxaDia(d); triaTipus(r ? r.dataset.tp : ''); });
/* un tipus: es marca al formatge i a la llista, i al mig surt quina part és */
function triaTipus(k){ var w = $('.rs-tp .tg-cos'); if (!w || (w.dataset.k || '') === (k || '')) return; w.dataset.k = k || ''; w.classList.toggle('tria', !!k);
  $$('[data-tp]', w).forEach(function(x){ x.classList.toggle('on', x.dataset.tp === k); });
  var li = k && w.querySelector('li[data-tp="' + k + '"]'), a = w.querySelector('.dn-1'), b = w.querySelector('.dn-2'); if (!a) return;
  a.textContent = li ? li.querySelector('.rs-n small').textContent : a.dataset.t; b.textContent = li ? li.querySelector('.rs-n b').textContent.split(' ').slice(0, 2).join(' ').replace(/ i$/, '') : b.dataset.t; }

/* =================== MARCAR UN PAGAMENT =================== */
/* sempre el mateix diàleg, sigui una part d'un hotel, uns comptes del final o la reserva en si.
   x = { titol, desc, items: [{ t, q, ref }], factura, obl, fer: function(fitxer, refs), altre: { t, fer } } */
function dialegPagat(x){
  var it = x.items || [], obl = !!x.obl, fx = null, txt = x.factura ? 'Adjunta la factura o el comprovant' : 'Adjunta la captura del bizum o de la transferència'; txt = obl ? '<b class="oblig">' + txt + '</b>' : txt + ' <small>opcional</small>';
  var marcats = function(){ return it.filter(function(y, i){ var c = $('[data-pgi="' + i + '"]'); return !c || c.checked; }); }; x.altres = (x.altre ? [x.altre] : []).concat(x.rec ? [{ t: ICO_XAT + 'Recordar-ho per WhatsApp', cl: 'pg-rec', fer: x.rec, obert: 1 }] : []);
  obrirFull(x.titol || 'Marcar com a pagat', '<section>' + (x.cap || '') + (x.desc ? '<p class="pdesc">' + x.desc + '</p>' : '') +
    (it.length > 1 ? '<div class="pg-its">' + it.map(function(y, i){ return '<label><input type="checkbox" checked data-pgi="' + i + '"><span>' + esc(y.t) + '</span><b>' + eur(y.q) + '</b></label>'; }).join('') + '</div>' : '') +
    '<label class="drop' + (obl ? '' : ' mini') + '" id="drop"><span class="gran">' + CLIP + '</span><span id="cnom">' + txt + '</span>' +
    '<input type="file" id="cfile" accept="image/*,application/pdf,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label>' +
    x.altres.map(function(y, i){ return '<button class="linkbtn' + (y.cl ? ' ' + y.cl : '') + '"' + (y === x.altre ? ' id="pg_altre"' : '') + ' type="button" data-pga="' + i + '">' + y.t + '</button>'; }).join('') + (x.nota ? '<p class="pg-nota">' + x.nota + '</p>' : '') + '</section>',
    '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save"' + (obl ? ' disabled' : '') + '>' + (x.boto || 'Marcar com a pagat') + '</button>');
  var estat = function(){ $('#save').disabled = (obl && !fx) || (it.length > 0 && !marcats().length); if ($('#pg_q')) $('#pg_q').textContent = eur(marcats().reduce(function(a, y){ return a + y.q; }, 0)); };
  $$('[data-pgi]').forEach(function(c){ c.onchange = estat; });
  $('#cfile').onchange = function(){ fx = this.files && this.files[0] || null; var gran = fx && fx.size > 15 * 1024 * 1024; if (gran) fx = null; $('#err').textContent = gran ? 'L’arxiu és massa gran (màxim 15 MB).' : '';
    $('#cnom').innerHTML = fx ? esc(fx.name) : txt; $('#drop').classList.toggle('ple', !!fx); estat(); };
  $$('[data-pga]').forEach(function(b){ b.onclick = function(){ var y = x.altres[+b.dataset.pga]; tancar(); y.fer(); }; });
  $('#save').onclick = function(){ var b = this, refs = marcats().map(function(y){ return y.ref; }); if (b.disabled) return; b.disabled = true; b.textContent = 'Desant…';
    desarAmb((fx ? reduirImatge(fx) : Promise.resolve(null)).then(function(f){ return x.fer(f, refs); }), 'Pagament apuntat').catch(function(){ b.disabled = false; b.textContent = x.boto || 'Marcar com a pagat'; }); }; }
var NOTA_PAG = 'Un cop marcat, només el propietari del viatge ho pot desfer.';
/* una o més parts que una persona paga a una altra (amb un sol comprovant) */
function pagarParts(de, a, L){
  var q = L.reduce(function(s, x){ return s + x.p.q; }, 0);
  dialegPagat({ cap: capPagat(de, a, q), desc: L.length === 1 ? 'Per «' + esc(titolDe(L[0].k, L[0].o)) + '»' + (L[0].p.dif ? ', la diferència entre les dues reserves' : '') + '.' : '',
    items: L.map(function(x){ return { t: titolDe(x.k, x.o) + (x.p.dif ? ' (diferència)' : ''), q: x.p.q, ref: x.p.ref }; }), obl: opc('calComprovant'), nota: NOTA_PAG, rec: SOC === de ? null : function(){ enviaRecord([{ de: de, a: a, q: q, L: L }], alFinal(L[0].k, L[0].o)); },
    fer: function(f, refs){ return call('webPagar', { refs: refs, fitxer: f }); } }); }
/* un dels pagaments dels comptes del final */
function pagarFinal(d){
  dialegPagat({ cap: capPagat(d.de, d.a, d.q), desc: 'Per passar comptes.', altre: { t: 'Ha pagat un altre import', fer: function(){ formDespesa(null, d); } }, rec: SOC === d.de ? null : function(){ enviaRecord([d], true); },
    fer: function(f){ return call('webDespesa', { tipus: 'liquidacio', quant: Math.round(d.q * 100) / 100, moneda: monedaBase(), canvi: 1, data: SV.avui(), pagador: d.de, entre: [d.a], fitxersNous: f ? [f] : [] }); } }); }
/* la reserva en si, pagada a l'hotel o a la companyia */
function pagarReserva(ref){ var p = ref.split('|'), o = trobaD(p[0], p[1]), r = o && o.reserves[+p[2]]; if (!r) return;
  dialegPagat({ titol: 'Marcar com a pagada', boto: 'Marcar com a pagada', desc: '<b>' + esc(r.pagador) + '</b> ja ha pagat la reserva «' + esc(titolItem(p[0], o)) + '»' + (num(r.preu) ? ' (' + eur(num(r.preu)) + ')' : '') + '.', factura: true, obl: opc('calComprovant'), nota: NOTA_PAG,
    fer: function(f){ return call('webPagar', { reserva: true, k: p[0], id: p[1], ri: +p[2], fitxer: f }); } }); }

/* =================== QUAN PAGA LA RESTA =================== */
/* la mateixa pregunta a totes les despeses, amb el que passarà en cada cas */
function quanHtml(fi, ctx){
  return '<div class="quan" role="radiogroup" aria-label="Quan paga la resta" data-pctx="' + ctx + '">' + [['comprovant', 'Ara'], ['comptat', 'Al final del viatge']].map(function(x){
    return '<button type="button" role="radio" data-pmode="' + x[0] + '" aria-checked="' + (fi === (x[0] === 'comptat')) + '"><i aria-hidden="true"></i><span><b>' + x[1] + '</b><small data-qt="' + x[0] + '"></small></span></button>'; }).join('') + '</div>'; }
function textosQuan(pagador, cad){
  var a = $('#modal [data-qt="comprovant"]'), b = $('#modal [data-qt="comptat"]'); if (!a || !b) return;
  a.innerHTML = 'Cadascú paga ' + (cad > .004 ? '<b>' + eur(cad) + '</b>' : 'la seva part') + ' a ' + (pagador ? '<b>' + esc(pagador) + '</b>' : 'qui ho ha pagat') + (opc('calComprovant') ? ' i hi penja el comprovant.' : '.');
  b.textContent = 'Ningú paga res encara. Queda apuntat i ho descompteu quan passeu comptes.'; }
document.addEventListener('click', function(e){ var b = e.target.closest('[data-pmode]'); if (!b) return; var g = b.closest('.quan');
  $$('[data-pmode]', g).forEach(function(x){ x.setAttribute('aria-checked', x === b); });
  if (g.dataset.pctx === 'res' && FRM) { llegirReserves(); if (b.dataset.pmode === 'comptat') FRM.o.pagament = 'comptat'; else delete FRM.o.pagament; pintarReserves(); } });
function quanTriat(){ var b = $('#modal [data-pmode][aria-checked="true"]'); return b ? b.dataset.pmode : ''; }

/* =================== FORMULARI D'UNA DESPESA =================== */
/* el desplegable de monedes: tancat, el codi; obert, el nom sencer, i primer les del viatge */
function selMoneda(id, mon){ return '<span class="mon-s"><b>' + esc(mon) + '</b><select id="' + id + '" aria-label="Moneda">' + MDA.opcions(mon, monedesViatge(), 'Del viatge') + '</select></span>'; }
/* un import d'exemple en la moneda d'on es va */
function phLocal(){ var m = monedesViatge()[1] || 'USD', n = { VND: '2.450.000', IDR: '1.500.000', LAK: '950.000', KHR: '250.000', KRW: '120.000', JPY: '14.000' }[m]; return (n || (MDA.sencera(m) ? '12.000' : '120')) + ' ' + m; }
/* els canvis d'avui respecte a la moneda del viatge (open.er-api.com, gratuït) */
var CANVIS_WEB = null, CANVIS_DE = '';
function canvisWeb(){ if (CANVIS_WEB && CANVIS_DE === monedaBase()) return CANVIS_WEB; CANVIS_DE = monedaBase();
  CANVIS_WEB = fetch('https://open.er-api.com/v6/latest/' + monedaBase()).then(function(r){ return r.json(); }).then(function(j){ if (j.result !== 'success') throw new Error('sense canvis'); return j.rates; })
    .catch(function(e){ CANVIS_WEB = null; throw e; }); return CANVIS_WEB; }
/* g = despesa que s'edita · liq = { de, a, q } per apuntar diners tornats · sub0 = tipus triat al menú («tornar» = diners tornats) */
/* pla = un pla de l'itinerari que ja s'ha pagat: en desar la despesa, el pla es treu */
/* quin dia es proposa en apuntar una despesa: durant el viatge, avui; abans, el primer dia del viatge, i després, l'últim. Una compra o una assegurança sí que es paguen abans: avui */
function diaDefecte(cat){ var r = rang(), n = dn(SV.avui()); return !r || n >= r[0] && n <= r[1] || /^(compres|altres)$/.test(cat) ? SV.avui() : ds(n < r[0] ? r[0] : r[1]); }
function formDespesa(g, liq, sub0, pla0){
  var M = membres(), base = monedaBase(), C = (D.config && D.config.canvis) || {};
  var tipus = g ? g.tipus : (liq || sub0 === 'tornar' ? 'liquidacio' : 'despesa'), liqM = tipus === 'liquidacio';
  var st = { tipus: tipus, entre: g ? g.entre.slice() : M.slice(), mode: g && g.parts ? 'imports' : 'iguals', parts: Object.assign({}, g && g.parts) };
  var cat0 = g ? subDe(g).sub : (subsG().some(function(c){ return c.sub === sub0; }) ? sub0 : subsG()[0].sub), jo = SOC || memo('jo'), tipusL = subsG();
  if (!liqM && g && !tipusL.some(function(c){ return c.sub === cat0; })) tipusL = tipusL.concat([subDe(g)]);   // un tipus que ja no és a la llista del viatge
  var mon = g ? g.moneda : base, pag = g ? g.pagador : liq ? liq.de : M.indexOf(jo) >= 0 ? jo : M[0] || '';
  if (liq) st.entre = [liq.a];
  var jaP = !liqM && g && g.estats ? g.entre.filter(function(m){ return m !== g.pagador && g.estats[m] === 'pagat'; }) : [];   // ja han pagat la seva part: no es poden treure, ni es pot canviar a qui han pagat
  var treure = [], nous = [], ph = function(){ return (subsG().filter(function(c){ return c.sub === (liqM ? '' : $('#g_cat') ? $('#g_cat').value : cat0); })[0] || {}).ph || 'Descriu la despesa…'; };
  var quiSel = '<label class="f"><span>' + (liqM ? 'Qui torna els diners' : 'Qui ho ha pagat') + '</span><select id="g_pag"' + (jaP.length ? ' disabled title="Ja hi ha gent que li ha pagat la seva part"' : '') + '>' + M.map(function(m){ return '<option' + (m === pag ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></label>';
  var repart = (liqM ? '' : '<div class="gmode" role="group" aria-label="Com es reparteix"><button type="button" data-gmode="iguals">A parts iguals</button><button type="button" data-gmode="imports">Imports concrets</button></div>') + '<div class="mchips" id="g_entre"></div><div class="gparts" id="g_parts" hidden></div><p class="hint" id="g_pp"></p><p class="hint" id="g_sug"></p>';
  var tiquet = '<section class="fo-tk"><div>' + F('g_q', 'Import', { t: 'number', v: g ? ambCentims(g.quant) : (liq ? Math.round(liq.q * 100) / 100 : ''), ph: '0,00' }) +
    '<label class="f"><span>Moneda</span>' + selMoneda('g_mon', mon) + '</label></div>' +
    '<label class="f" id="g_cv"><b id="g_eq"></b><span class="cv-in">1 ' + base + ' =<input id="g_canvi" type="number" step="any" min="0" inputmode="decimal"><i id="g_cvm"></i></span></label></section>';
  /* el canvi: quants dongs fan 1 euro (surt sol, i es pot corregir) */
  var cvt = function(m, ph2){ var i = $('#g_canvi'); if (!i) return; $('#g_cvm').textContent = m; i.placeholder = ph2 || ''; i.setAttribute('aria-label', 'Canvi: quants ' + m + ' fan 1 ' + base); };
  var dia0 = liqM ? SV.avui() : diaDefecte(cat0), data = F('g_data', 'Data', { t: 'date', v: g ? g.data : dia0 }), arxSec = function(t, txt){ return '<section class="s-arx"><h3>' + t + ' <small class="opc">opcional</small></h3><div class="files" id="g_arx"></div>' +
    '<label class="drop mini"><span class="gran">' + CLIP + '</span><span>' + txt + '</span><input type="file" id="g_file" accept="image/*,application/pdf,.pdf" multiple></label></section>'; };
  /* per passos: què s'ha pagat i quant · qui ho ha pagat i entre qui es reparteix · quin dia i quan paga la resta */
  var cos = liqM ? tiquet + '<section><div class="fg">' + quiSel + '</div><h3>A qui</h3>' + repart + '</section><section><div class="fg">' + data + '</div></section>' + arxSec('Comprovant', 'Afegir una captura del bizum o de la transferència') :
    pas('Despesa', 'Què heu pagat?', tiquet + '<section><div class="fg fg-que"><label class="f"><span>Tipus</span><select id="g_cat">' + tipusL.map(function(c){ return '<option value="' + esc(c.sub) + '"' + (c.sub === cat0 ? ' selected' : '') + '>' + c.ic + ' ' + esc(c.n) + '</option>'; }).join('') + '</select></label>' +
      F('g_conc', 'Què és', { v: g ? g.concepte : '', ph: ph() }) + '</div></section>') +
    pas('Qui', 'Qui ho ha pagat i entre qui?', '<section><div class="fg">' + quiSel + '</div></section><section><h3>Entre qui es reparteix</h3>' + repart + '</section>') +
    pas('Quan', 'Quin dia ha estat?', '<section><div class="fg fg-imp">' + data + F('g_hora', 'Hora', { t: 'time', v: g ? g.hora : '' }) + '</div><p class="hint" id="g_plan">També sortirà al calendari i a l’itinerari.</p></section><section><h3>Quan paga la resta?</h3>' + quanHtml(!(g && g.pagament === 'comprovant'), 'dia') + '</section>' + arxSec('Tiquet', 'Afegir una foto del tiquet o un PDF'));
  obrirFull(g ? (liqM ? 'Diners tornats' : 'Editar la despesa') : (liqM ? 'Tornar diners' : 'Nova despesa'), cos,
    (g ? '<button class="btn del" id="g_del">' + ICO_PAPERERA + 'Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var arx = function(){ if (!$('#g_arx')) return; var vells = ((g && g.arxius) || []).filter(function(a){ return treure.indexOf(a.id) < 0; });
    $('#g_arx').innerHTML = vells.map(function(a){ return '<span class="chipbtn">' + ico('description') + '<span>' + esc(a.nom) + '</span>' + ' <button type="button" class="xs" data-gtreu="' + esc(a.id) + '" aria-label="Treure ' + esc(a.nom) + '">✕</button></span>'; }).join('') +
      nous.map(function(f, i){ return '<span class="chipbtn nou">' + ico('description') + '<span>' + esc(f.name) + '</span>' + ' <button type="button" class="xs" data-gnou="' + i + '" aria-label="Treure ' + esc(f.name) + '">✕</button></span>'; }).join(''); };
  var chips = function(){
    var p = $('#g_pag').value;
    if (liqM) { if (!g && !liq && !st.triat) { var d1 = deutes().fi.filter(function(t){ return t.de === p; })[0]; if (d1) st.entre = [d1.a]; }   // la persona a qui deu diners segons els comptes
      st.entre = st.entre.filter(function(m){ return m !== p; }).slice(0, 1); if (!st.entre.length) st.entre = M.filter(function(m){ return m !== p; }).slice(0, 1); }
    $('#g_entre').innerHTML = (liqM ? '' : '<button type="button" class="mchip tot" data-gtot="1">' + (st.entre.length === M.length ? 'Ningú' : 'Tothom') + '</button>') +
      M.map(function(m){ var dis = liqM && m === p; return '<button type="button" class="mchip' + (st.entre.indexOf(m) >= 0 ? ' in' : '') + (jaP.indexOf(m) >= 0 ? ' pg fix' : '') + '" data-gent="' + esc(m) + '"' + (dis ? ' disabled' : '') + '>' + cara(m) + '<span>' + esc(m) + '</span></button>'; }).join('');
    if (liqM && !g) { var tr = deutes().fi.filter(function(t){ return t.de === p && t.a === st.entre[0]; })[0];
      if (st.autoQ !== false) { $('#g_q').value = tr ? Math.round(tr.q * 100) / 100 : ''; if (tr) { $('#g_mon').value = base; posaCanvi(); } }
      $('#g_sug').textContent = tr ? 'Segons els comptes, ' + p + ' ha de tornar ' + eur(tr.q) + ' a ' + st.entre[0] + '.' : p + ' no li deu res a ' + (st.entre[0] || 'ningú') + ' segons els comptes (pots apuntar-ho igualment).'; }
    parts(); eq(); };
  /* imports concrets: una casella per a cada persona marcada */
  var parts = function(){ var bx = $('#g_parts'); if (!bx) return;
    $$('[data-gmode]').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.gmode === st.mode); });
    bx.hidden = st.mode !== 'imports'; if (bx.hidden) return;
    var mon2 = $('#g_mon').value, ord = M.filter(function(m){ return st.entre.indexOf(m) >= 0; });
    // si ja hi havia un total escrit i encara no hi ha cap import, es parteix a parts iguals com a punt de partida
    var q0 = parseFloat($('#g_q').value) || 0;
    if (q0 > 0 && ord.length && !ord.some(function(m){ return parseFloat(st.parts[m]) > 0; })) { var c0 = Math.floor(q0 / ord.length * 100) / 100, sob = Math.round((q0 - c0 * ord.length) * 100);
      ord.forEach(function(m, i){ st.parts[m] = Math.round((c0 + (i < sob ? .01 : 0)) * 100) / 100; }); }
    bx.innerHTML = ord.length ? ord.map(function(m){ var v = st.parts[m] != null && st.parts[m] !== '' ? st.parts[m] : '';
      return '<label class="gp"><span class="gp-av" aria-hidden="true">' + esc(m.charAt(0).toUpperCase()) + '</span><span class="gp-n">' + esc(m) + '</span><span class="gp-in"><input type="number" step="any" min="0" inputmode="decimal" data-gpart="' + esc(m) + '" value="' + v + '" placeholder="0,00" aria-label="Import ' + esc(deN(m)) + '"><small>' + esc(mon2) + '</small></span></label>'; }).join('')
      : '<p class="hint" style="margin:0">Marca a dalt qui hi participa.</p>'; };
  var sumaParts = function(){ return st.entre.reduce(function(a, m){ return a + (parseFloat(st.parts[m]) || 0); }, 0); };
  var eq = function(){
    var mon2 = $('#g_mon').value, q = parseFloat($('#g_q').value) || 0, cv = mon2 === base ? 1 : parseFloat($('#g_canvi').value) || 0;
    $('#g_cv').hidden = mon2 === base; $('.mon-s b').textContent = mon2;
    var e = cv ? q / cv : 0;
    $('#g_eq').textContent = mon2 !== base && q && cv ? '≈ ' + eur(e) : '';
    // amb imports concrets, el total és la suma del que li toca a cadascú (no cal escriure'l)
    var qi = $('#g_q'), ql = qi.closest('label') && qi.closest('label').querySelector('span');
    if (!liqM && st.mode === 'imports') { var sm = Math.round(sumaParts() * 100) / 100, np = st.entre.filter(function(m){ return parseFloat(st.parts[m]) > 0; }).length;
      qi.readOnly = true; qi.classList.add('gq-auto'); qi.value = sm > 0 ? sm : ''; if (ql) ql.textContent = 'Total (se suma sol)';
      $('#g_eq').textContent = mon2 !== base && sm > 0 && cv ? '≈ ' + eur(sm / cv) : '';
      if (sm > 0 && /repartir|sumen|import/i.test($('#err').textContent)) $('#err').textContent = '';
      $('#g_pp').className = 'gp-tot' + (sm > 0 ? '' : ' buit');
      $('#g_pp').innerHTML = sm > 0 ? '<span>Total</span><b>' + esc(String(sm).replace('.', ',')) + ' ' + esc(mon2) + '</b><small>' + (mon2 !== base && cv ? '≈ ' + esc(eur(sm / cv)) + ' · ' : '') + plural(np, 'persona', 'persones') + '</small>' : 'Escriu quant li toca a cadascú i el total se suma sol.';
      textosQuan($('#g_pag').value, 0); return; }
    qi.readOnly = false; qi.classList.remove('gq-auto'); if (ql) ql.textContent = 'Import';
    var pi = $('#g_ppi'), ne = st.entre.length;   // a parts iguals: el que toca a cadascú també es pot escriure, i el total surt sol
    if (!liqM && !pi) { $('#g_pp').className = 'g-pp'; $('#g_pp').innerHTML = '<label><span class="pp-in"><input id="g_ppi" type="number" step="any" min="0" inputmode="decimal" placeholder="0" aria-label="Import per persona"><i></i></span><b>per persona</b></label><small></small>'; pi = $('#g_ppi');
      pi.oninput = function(){ var v = parseFloat(pi.value); st.perCap = v > 0 ? v : null; $('#g_q').value = v > 0 && st.entre.length ? Math.round(v * st.entre.length * 100) / 100 : ''; eq(); }; }
    if (pi) { if (st.perCap != null && document.activeElement !== qi) { q = ne ? Math.round(st.perCap * ne * 100) / 100 : 0; qi.value = q ? ambCentims(q) : ''; e = cv ? q / cv : 0; $('#g_eq').textContent = mon2 !== base && q && cv ? '≈ ' + eur(e) : ''; }
      pi.disabled = !ne; pi.nextSibling.textContent = mon2 === base ? opc('moneda') : mon2; posaPP(pi, st.perCap != null ? st.perCap : ne ? q / ne : 0); $('#g_pp small').textContent = (mon2 !== base && q && cv && ne ? '≈ ' + eur(e / ne) + ' · ' : '') + (ne ? ne === M.length ? 'tothom' : plural(ne, 'persona', 'persones') : 'Marca qui hi participa'); }
    else $('#g_pp').textContent = '';
    textosQuan($('#g_pag').value, st.entre.length ? e / st.entre.length : 0); };
  var posaCanvi = function(){ var mon2 = $('#g_mon').value; cvt(mon2); if (mon2 === base) { eq(); return; }
    var guard = g && g.moneda === mon2 ? g.canvi : C[mon2];
    if (guard) { $('#g_canvi').value = guard; eq(); return; }
    $('#g_canvi').value = ''; cvt(mon2, 'buscant…'); eq();
    canvisWeb().then(function(R){ if (!$('#g_mon') || $('#g_mon').value !== mon2) return; cvt(mon2, R[mon2] ? '' : 'escriu-lo');
      if (!$('#g_canvi').value && R[mon2]) $('#g_canvi').value = Math.round(R[mon2] * 10000) / 10000; eq(); })
      .catch(function(){ cvt(mon2, 'escriu-lo'); if ($('#g_mon')) eq(); }); };
  $('#scrim').addEventListener('click', function(e){
    var p = e.target.closest('[data-gent]'); if (p) { var m = p.dataset.gent;
      if (jaP.indexOf(m) >= 0) { toast(m + ' ja ha pagat la seva part: per treure’l, el propietari ha de desfer abans el pagament.'); return; }
      if (liqM) { st.entre = [m]; st.triat = true; } else if (st.entre.indexOf(m) >= 0) st.entre = st.entre.filter(function(x){ return x !== m; }); else st.entre.push(m); chips(); return; }
    if (e.target.closest('[data-gtot]')) { st.entre = st.entre.length === M.length ? jaP.slice() : M.slice(); chips(); return; }
    var md = e.target.closest('[data-gmode]'); if (md) { st.mode = md.dataset.gmode; st.perCap = null; chips(); var pi = $('[data-gpart]'); if (st.mode === 'imports' && pi && !pi.value) pi.focus(); return; }
    var t = e.target.closest('[data-gtreu]'); if (t) { treure.push(t.dataset.gtreu); arx(); return; }
    var u = e.target.closest('[data-gnou]'); if (u) { nous.splice(+u.dataset.gnou, 1); arx(); } });
  var esPla = function(){ var h = $('#g_hora'); if (!h) return; var si = $('#g_cat').value === 'entrades'; h.closest('label').hidden = $('#g_plan').hidden = !si; h.closest('.fg').classList.toggle('amb-hora', si); };   // una activitat té hora i surt a l'itinerari
  if ($('#g_cat')) $('#g_cat').onchange = function(){ $('#g_conc').placeholder = ph(); esPla(); if (!g && val('g_data') === dia0) $('#g_data').value = dia0 = diaDefecte(this.value); };   // si el dia encara és el que s'ha proposat, segueix el tipus
  esPla();
  $('#g_file').onchange = function(){ Array.prototype.forEach.call(this.files || [], function(f){ if (f.size > 15 * 1024 * 1024) { $('#err').textContent = f.name + ' és massa gran (màxim 15 MB).'; return; } nous.push(f); }); this.value = ''; arx(); };
  $('#g_mon').onchange = function(){ posaCanvi(); parts(); }; $('#g_q').oninput = function(){ st.autoQ = false; st.perCap = null; eq(); }; $('#g_canvi').oninput = eq; $('#g_pag').onchange = chips;
  $('#g_parts').addEventListener('input', function(e){ var x = e.target.closest('[data-gpart]'); if (x) { st.parts[x.dataset.gpart] = x.value; eq(); } });
  if (g && g.moneda !== base) $('#g_canvi').value = g.canvi;
  if (pla0 && !g) { $('#g_conc').value = pla0.nom || ''; if (pla0.data) $('#g_data').value = pla0.data; if ($('#g_hora')) $('#g_hora').value = pla0.hora || ''; if (pla0.est > 0) { $('#g_mon').value = base; $('#g_q').value = ambCentims(Math.round(pla0.est * st.entre.length * 100) / 100); } }
  arx(); chips(); if (!(g && g.moneda !== base)) posaCanvi(); else { cvt(g.moneda); eq(); }
  if (!liqM) { if (!g) { FDG = { posa: function(f){ if (nous.indexOf(f) < 0) { nous.push(f); arx(); } }, treu: function(f){ nous = nous.filter(function(x){ return x !== f; }); arx(); } }; OM = null; capsaOmplir(); } passos(!g); }
  $('#save').onclick = function(){ var b = this, mon2 = $('#g_mon').value; b.disabled = true; if (nous.length) b.textContent = 'Pujant…';
    var o = { id: g ? g.id : '', tipus: st.tipus, concepte: liqM ? '' : val('g_conc'), categoria: liqM ? (g || {}).categoria : $('#g_cat').value, quant: $('#g_q').value, moneda: mon2, canvi: mon2 === base ? 1 : $('#g_canvi').value, data: val('g_data'), hora: liqM ? '' : val('g_hora'), pagador: $('#g_pag').value, entre: st.entre, treure: treure, pagament: liqM ? '' : quanTriat(), treuPla: pla0 && !g ? pla0.id : '' };
    if (!liqM && st.mode === 'imports') { o.parts = {}; st.entre.forEach(function(m){ o.parts[m] = st.parts[m]; });
      var sm2 = Math.round(sumaParts() * 100) / 100; o.quant = sm2;
      if (!(sm2 > 0)) { $('#err').textContent = 'Posa l’import de cada persona.'; pasDe($('#g_parts')); b.disabled = false; b.textContent = 'Desar'; return; } }
    if (!liqM) memo('jo', o.pagador);
    if (TAB === 'desp') { posaVista(liqM ? 'deutes' : 'llista'); if (!liqM && TG_TANC[o.categoria]) { delete TG_TANC[o.categoria]; memo('tgT', JSON.stringify(TG_TANC)); } }   // en desar es veu on ha quedat
    Promise.all(nous.map(function(f){ return reduirImatge(f); })).then(function(fx){ o.fitxersNous = fx;
      return desarAmb(call('webDespesa', o), liqM ? 'Apuntat: diners tornats' : 'Despesa desada'); }).catch(function(){ b.disabled = false; b.textContent = 'Desar'; }); };
  if (g) $('#g_del').onclick = function(){ confirmar('Eliminar aquesta despesa' + ((g.arxius || []).length ? ' i el seu tiquet' : '') + '? Els comptes es tornaran a calcular.', 'Eliminar', function(){ desarAmb(call('webEliminarDespesa', g.id), 'Despesa eliminada').catch(function(){}); }); };
}

/* =================== CLICS =================== */
function posaVista(v){ VISTA_M = v; memo('vistaM', v); }
function anarPestanya(t){ TAB = t; $$('.tabs button').forEach(function(x){ x.setAttribute('aria-selected', x.dataset.tab === t); }); pintar(); }
function repinta(){ var y = window.scrollY; pintar(); window.scrollTo(0, y); }
/* a l'ordinador, «Qui deu a qui» acompanya la llista en baixar. Si és més alt que la finestra, primer baixa amb la pàgina i s'enganxa quan ja se n'ha vist el final: així no cal una segona barra de desplaçament */
function enganxa(){ var q = $('.dm-q'); if (q) q.style.top = Math.min($('#tabs').offsetHeight + 18, window.innerHeight - q.offsetHeight - 92) + 'px'; }   // per sota de la barra de pestanyes
var pintarAbansDesp = pintar;
pintar = function(){ pintarAbansDesp.apply(this, arguments); if (TAB === 'desp' && D) enganxa(); if (TAB !== FAB_TAB) { FAB_TAB = TAB; document.body.classList.remove('fab-fora'); } document.body.classList.toggle('fab-mig', TAB === 'desp'); miraFab(); };
window.addEventListener('resize', enganxa);
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-vm],[data-ordre],[data-tg],[data-tgmes],[data-dx],[data-marcar],[data-qd],[data-qdfets],[data-cpm],[data-pagres],[data-posapag],[data-sensepag],[data-rec],[data-dfx],[data-desp],[data-anartab],[data-anarres]');
  if (!t || !D) return; var d = t.dataset, p, o, x;
  if (d.vm) { posaVista(d.vm); if (TAB !== 'desp') anarPestanya('desp'); else pintar(); aDalt(); }
  else if (d.ordre) { ORDRE_M = d.ordre; memo('ordreM', ORDRE_M); repinta(); }
  else if (d.tg) { if (TG_TANC[d.tg]) delete TG_TANC[d.tg]; else TG_TANC[d.tg] = 1; memo('tgT', JSON.stringify(TG_TANC)); repinta(); }
  else if (d.tgmes) { TG_TOT[d.tgmes] = 1; repinta(); }
  else if (d.dx) { p = d.dx.split(':'); o = trobaD(p[0], p.slice(1).join(':')); if (!o) return; if (DX_OB[d.dx]) delete DX_OB[d.dx]; else DX_OB[d.dx] = 1;
    x = t.closest('.dx'); var id = x.id; x.outerHTML = filaD(p[0], o, perDia()); x = document.getElementById(id); x = x && x.querySelector('.dx-cap'); x && x.focus({ preventScroll: true }); }
  else if (d.marcar) { p = d.marcar.split('|'); o = trobaD(p[0], p[1]); x = o && partsDe(p[0], o).filter(function(y){ return y.ref === d.marcar; })[0]; if (x) pagarParts(x.de, x.a, [{ k: p[0], o: o, p: x }]); }
  else if (d.qd) { x = QD[d.qd[0]][+d.qd.slice(1)]; if (!x) return; if (x.L) pagarParts(x.de, x.a, x.L); else pagarFinal(x); }
  else if (d.qdfets) { QD_FETS = !QD_FETS; repinta(); }
  else if (d.cpm) { if (CP_OB[d.cpm]) delete CP_OB[d.cpm]; else CP_OB[d.cpm] = 1; repinta(); }
  else if (d.pagres) pagarReserva(d.pagres);
  else if (d.dfx) { CERCA_OB = false; FIL.q = ''; if (d.dfx === 'tot') FIL.p = ''; repinta(); }
  else if (d.rec) { p = d.rec.split(':'); enviaRecord(p[1].split(',').map(function(i){ return QD[p[0]][+i]; }).filter(Boolean), p[0] === 'f'); }
  else if (d.posapag) { p = d.posapag.split('|'); posarPagament(p[0], p.slice(1).join('|')); }
  else if (d.sensepag) { x = sensePag(); if (x.length === 1 && potEditar()) posarPagament(x[0].k, x[0].o.id); else if (x.length) anarDespesa(x[0].k, x[0].o); }
  else if (d.desp) { o = trobaD('despeses', d.desp); if (o) formDespesa(o); }
  else if (d.anartab) { if (d.vmset) posaVista(d.vmset); anarPestanya(d.anartab); aDalt(); }
  else if (d.anarres) { p = d.anarres.split('|'); var k = KIND_INV[p[0]]; o = llista(k).filter(function(y){ return idNet(y.id) === p[1]; })[0]; if (o) anarDespesa(k, o); } });
/* porta a una despesa de la llista i l'obre */
function anarDespesa(k, o){ FIL.q = FIL.p = ''; CERCA_OB = false; posaVista('llista'); delete TG_TANC[k === 'despeses' ? subDe(o).sub : k]; TG_TOT[k === 'despeses' ? subDe(o).sub : k] = 1; DX_OB[k + ':' + o.id] = 1; anarPestanya('desp');
  var x = document.getElementById(idD(k, o)); if (!x) { aDalt(); return; } x.scrollIntoView({ block: 'center', behavior: 'smooth' }); x.classList.add('flash'); }
document.addEventListener('change', function(e){
  if (e.target.id === 'rh_qui') { QUI_R = e.target.value; repinta(); }
  else if (e.target.id === 'df_p') { FIL.p = e.target.value; repinta(); }
  else if (e.target.id === 'qd_qui' || e.target.id === 'jo_qui') { SOC = e.target.value; repinta(); } });
/* buscar */
var CERCA_T = null;
document.addEventListener('input', function(e){ if (e.target.id !== 'df_q') return; FIL.q = e.target.value; clearTimeout(CERCA_T); CERCA_T = setTimeout(refaLlista, 90); });
document.addEventListener('focusin', function(e){ if (e.target.id === 'df_q' && !CERCA_OB) { CERCA_OB = true; e.target.closest('.df').classList.add('ob'); } });
document.addEventListener('focusout', function(e){ if (e.target.id !== 'df_q' || FIL.q.trim()) return; CERCA_OB = false; setTimeout(function(){ var d = $('.df'); if (d && !CERCA_OB && !FIL.q.trim()) d.classList.remove('ob'); }, 120); });
document.addEventListener('keydown', function(e){ if (e.target.id !== 'df_q') return; if (e.key === 'Enter') e.target.blur(); else if (e.key === 'Escape') { e.stopPropagation(); FIL.q = e.target.value = ''; refaLlista(); e.target.blur(); } });

/* =================== EL BOTÓ VERD S'APARTA ===================
   En baixar per una llista s'amaga, perquè no tapi res, i torna a sortir en pujar o en arribar al final.
   A les despeses, al mòbil es posa al mig, perquè els imports són a la dreta. A l'ordinador n'hi ha un a dalt, al costat de «Qui deu a qui»: mentre es vegi, el de sota no cal */
var FAB_Y = 0, FAB_TAB = '', FAB_MOU = 0;
['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach(function(t){ document.addEventListener(t, function(e){ if (t !== 'pointerdown' || e.target === document.documentElement) FAB_MOU = Date.now(); }, { passive: true, capture: true }); });   // només s'amaga si és la persona qui baixa, no si la pàgina es mou sola després de desar
function fabDalt(){ var b = TAB === 'desp' && $('.dm-af'), r = b && b.getClientRects()[0]; return !!r && r.bottom > 10 && r.top < window.innerHeight; }
function miraFab(){ if (fabDalt()) document.body.classList.add('fab-fora'); }
window.addEventListener('scroll', function(){ var y = window.scrollY, m = document.documentElement.scrollHeight - window.innerHeight, c = document.body.classList; if (fabDalt()) { c.add('fab-fora'); FAB_Y = y; return; } if (y < 40 || y > m - 24) { c.remove('fab-fora'); FAB_Y = y; return; } if (Math.abs(y - FAB_Y) < 10) return; c.toggle('fab-fora', y > FAB_Y && (c.contains('fab-fora') || Date.now() - FAB_MOU < 3000) && $('#fabmenu').classList.contains('hide')); FAB_Y = y; }, { passive: true });
window.addEventListener('resize', function(){ if (!D) return; if (fabDalt()) miraFab(); else if (window.scrollY < 40) document.body.classList.remove('fab-fora'); });
/* el menú, enganxat al botó que l'ha obert */
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('.dm-af'); if (!b) return; e.stopPropagation(); var m = $('#fabmenu'), r = b.getBoundingClientRect(); $('#fab').click(); if (m.classList.contains('hide')) return; m.classList.add('dalt'); m.style.top = Math.round(r.bottom + 8) + 'px'; m.style.right = Math.round(document.documentElement.clientWidth - r.right) + 'px'; m.style.maxHeight = Math.round(window.innerHeight - r.bottom - 24) + 'px'; }, true);
var obrirFabAnt = obrirFab; obrirFab = function(ob){ var m = $('#fabmenu'); m.classList.remove('dalt'); m.style.top = m.style.right = m.style.maxHeight = ''; obrirFabAnt(ob); };

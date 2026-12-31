/* El «servidor» del viatge: fa al navegador el que abans feia l'Excel (desar, pagar, eliminar…)
   sobre les dades desxifrades, i les torna a desar xifrades. */
var VIATGE = null;   // VW.Viatge obert
var CREADOR = false; // mode creador desbloquejat amb el codi

function call(fn){ var a = Array.prototype.slice.call(arguments, 1);
  if (!VIATGE) return Promise.reject(new Error('El viatge no està obert.'));
  var f = SERV[fn]; if (!f) return Promise.reject(new Error('Funció desconeguda: ' + fn));
  try { return Promise.resolve(f.apply(null, a)); } catch (e) { return Promise.reject(e); } }

function opcS(S, k){ var o = (S.config && S.config.opcions) || {}, d = { calComprovant: false, dataPag: true, mitjana: true, nomesCreador: false }; return k in o ? o[k] : d[k]; }   // el comprovant és opcional si el propietari no diu el contrari
function potEditarS(S){ if (opcS(S, 'nomesCreador') && !CREADOR) throw new Error('Només el propietari del viatge pot afegir, editar o eliminar reserves.'); }

var SV = {
  copia: function(x){ return JSON.parse(JSON.stringify(x)); },
  avui: function(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
  pref: { transports: 'T', allotjaments: 'A', activitats: 'X' },
  item: function(S, k, id){ if (!SV.pref[k]) throw new Error('Tipus incorrecte.'); var o = (S[k] || []).filter(function(x){ return x.id === id; })[0]; if (!o) throw new Error('Aquesta reserva ja no existeix. Torna a carregar la pàgina.'); return o; },
  partics: function(S, r){ var e = r.estats || {}; return (S.config.membres || []).filter(function(m){ return e[m] && e[m] !== 'no'; }); },
  total: function(o){ return (o.reserves || []).reduce(function(a, r){ return a + (parseFloat(r.preu) || 0); }, 0); },
  /* com es reparteix una reserva. Si el preu no es divideix exacte, el cèntim va a favor de qui la va pagar: els altres paguen cap amunt (de 100 € entre tres, 33,34) i a ell li queda la resta (33,32).
       q: el que paga cadascú dels altres, a cada reserva · cost(i, m): el que li costa a «m» la reserva «i» · resta: { nom: els cèntims que li sobren a qui la va pagar però no hi va } · dif: { de, a, q }, el que un pagador ha de tornar a l'altre
     Amb dues reserves a preus diferents i «costa igual a tothom», tots paguen el mateix i els pagadors es reparteixen el que queda. Mentre no se sap qui ho ha pagat, no s'arrodoneix res */
  amunt: function(S, q){ var u = MDA.sencera(monedaBase(S)) ? 1 : 100; return Math.ceil(q * u - 1e-4) / u; },
  repart: function(S, o, num){ num = num || function(v){ return parseFloat(v) || 0; }; var L = o.reserves || [], P = L.map(function(r){ return SV.partics(S, r); }), pr = L.map(function(r){ return num(r.preu); }), X = { q: [], resta: {}, dif: null }, hi = function(i, m){ return P[i].indexOf(m) >= 0; };
    if (!(L.length > 1 && (typeof o.igual === 'boolean' ? o.igual : opcS(S, 'mitjana')))) { var seva = []; X.cost = function(i, m){ return !hi(i, m) ? 0 : L[i].pagador === m ? seva[i] : X.q[i]; };
      L.forEach(function(r, i){ var n = P[i].length, q = n ? pr[i] / n : 0, g = r.pagador; if (g && n) q = SV.amunt(S, q); X.q.push(q); seva.push(pr[i] - q * (n - 1)); if (g && n && !hi(i, g)) X.resta[g] = (X.resta[g] || 0) + pr[i] - q * n; }); return X; }
    var u = {}, T = pr.reduce(function(a, x){ return a + x; }, 0), G = [], coix = false; P.forEach(function(A){ A.forEach(function(m){ u[m] = 1; }); }); L.forEach(function(r, i){ if (r.pagador) { if (G.indexOf(r.pagador) < 0) G.push(r.pagador); } else if (pr[i] > 0) coix = true; });
    var N = Object.keys(u).length, q = N ? T / N : 0, H = G.filter(function(g){ return u[g]; }), propi = {}, c = MDA.sencera(monedaBase(S)) ? 1 : 100;
    var entre = function(A, v, on){ var b = Math.floor(v / A.length * c + 1e-4) / c, r = v - b * A.length; A.forEach(function(g){ var x = Math.min(r, 1 / c); if (x < 1e-6) x = 0; on[g] = b + x; r -= x; }); };   // el que queda, en cèntims sencers
    if (N && !coix && G.length) { q = SV.amunt(S, q); if (H.length) entre(H, T - q * (N - H.length), propi); else entre(G, T - q * N, X.resta); }
    L.forEach(function(){ X.q.push(q); }); X.cost = function(i, m){ return !hi(i, m) ? 0 : m in propi ? propi[m] : q; }; if (!N) return X;
    var mes = null, menys = null; G.forEach(function(g){ var x = (u[g] ? g in propi ? propi[g] : q : 0) + (X.resta[g] || 0); L.forEach(function(r, i){ if (r.pagador === g) x += q * (P[i].length - (hi(i, g) ? 1 : 0)) - pr[i]; else if (hi(i, g) && r.pagador) x -= q; }); if (x > .005 && (!mes || x > mes.x)) mes = { g: g, x: x }; if (x < -.005 && (!menys || x < menys.x)) menys = { g: g, x: x }; });
    if (mes && menys) X.dif = { de: mes.g, a: menys.g, q: Math.min(mes.x, -menys.x) }; return X; },
  diferencia: function(S, o){ return SV.repart(S, o).dif; },
  /* es canvia la moneda del viatge: tot el que hi ha apuntat es passa a la nova. f = quants de la nova fan 1 de la vella. Una despesa conserva l'import i la moneda en què es va pagar */
  canviaMoneda: function(S, vella, nova, f){ var z = MDA.sencera(nova), r = function(v){ v = parseFloat(v); return isNaN(v) ? v : z ? Math.round(v * f) : Math.round(v * f * 100) / 100; };
    ['transports', 'allotjaments', 'activitats'].forEach(function(k){ (S[k] || []).forEach(function(o){ (o.reserves || []).forEach(function(x){ if (x.preu) x.preu = r(x.preu); }); ['est', 'preu'].forEach(function(c){ if (typeof o[c] === 'number' && o[c]) o[c] = r(o[c]); });
      if (o.cancellada) { o.cancellada.cost = (o.cancellada.cost || []).map(r); (o.cancellada.movs || []).forEach(function(x){ x.q *= f; }); } }); });
    (S.despeses || []).forEach(function(g){ g.canvi = g.moneda === nova ? 1 : (+g.canvi || 1) / f; g.eur = Math.round((+g.quant || 0) / g.canvi * 100) / 100; });
    var C = S.config.canvis || {}, N = {}; Object.keys(C).forEach(function(m){ if (m !== nova && C[m] > 0) N[m] = C[m] / f; }); N[vella] = 1 / f; S.config.canvis = N; },
  /* ja hi ha algun pagament marcat? Llavors només la pot treure (o cancel·lar) el propietari del viatge. Torna qui ha pagat, o null */
  pagats: function(k, o){ var P = [], posa = function(m){ if (m && P.indexOf(m) < 0) P.push(m); };
    if (k === 'despeses') { if (o.tipus === 'liquidacio') posa(o.pagador); else Object.keys(o.estats || {}).forEach(function(m){ if (m !== o.pagador && o.estats[m] === 'pagat') posa(m); }); }
    else { (o.reserves || []).forEach(function(r){ if (r.pagada) posa(r.pagador); Object.keys(r.estats || {}).forEach(function(m){ if (m !== r.pagador && r.estats[m] === 'pagat') posa(m); }); }); ((o.cancellada || {}).movs || []).forEach(function(x){ posa(x.m); }); }
    return P.length ? P : null; },
  nomesProp: function(k, o, que){ var P = !CREADOR && SV.pagats(k, o); if (P) throw new Error((P.length === 1 ? P[0] + ' ja ha' : 'Ja hi ha ' + P.length + ' persones que han') + ' pagat: només el propietari del viatge pot ' + que + '.'); },
  /* treu algú del viatge: només si no ha pagat res ni és qui paga cap reserva (si no, l'error diu per què). fora = els comprovants que ja no calen */
  treuPersona: function(S, m, fora){ var tit = function(o){ return '«' + (o.nom || (o.origen + ' → ' + o.desti)) + '»'; }, no = function(t){ throw new Error('No es pot treure ' + m + ': ' + t); }, R = [];
    ['transports', 'allotjaments', 'activitats'].forEach(function(k){ R = R.concat(S[k] || []); });
    R.forEach(function(o){ (o.reserves || []).forEach(function(r){ if (r.pagador === m) no('ha pagat ' + tit(o) + '. Canvia abans el pagador d’aquesta reserva.'); if ((r.estats || {})[m] === 'pagat') no('ja ha pagat la seva part de ' + tit(o) + '. Desfés abans aquest pagament.'); });
      if (((o.cancellada || {}).movs || []).some(function(x){ return x.m === m; })) no('surt als comptes de ' + tit(o) + ', que es va cancel·lar.'); });
    (S.despeses || []).forEach(function(g){ if (g.pagador === m || (g.entre || []).indexOf(m) >= 0) no('surt a les despeses del viatge («' + (g.concepte || 'diners tornats') + '»). Canvia-les o esborra-les abans.'); });
    R.forEach(function(o){ (o.reserves || []).forEach(function(r){ if (r.estats) delete r.estats[m]; if (r.comprovants && r.comprovants[m]) { r.comprovants[m].forEach(function(x){ fora.push(x.id); }); delete r.comprovants[m]; } }); });
    (S.tasques || []).forEach(function(t){ if (t.qui === m) t.qui = ''; if (t.fets) delete t.fets[m]; }); },
  /* tots els arxius xifrats que penjen d'una reserva */
  arxiusItem: function(o){ var f = (o.arxius || []).map(function(a){ return a.id; });
    (o.reserves || []).forEach(function(r){ if (r.pagada) f.push(r.pagada.id); Object.keys(r.comprovants || {}).forEach(function(m){ (r.comprovants[m] || []).forEach(function(c){ f.push(c.id); }); }); });
    if (o.difComp) f.push(o.difComp.id); if (o.portada) f.push(o.portada.id); ((o.cancellada || {}).movs || []).forEach(function(x){ f.push(x.id); }); return f.filter(Boolean); },
  nouId: function(S, k){ var p = SV.pref[k]; S.seq = S.seq || {}; var mx = Math.max.apply(null, [S.seq[p] || 0].concat((S[k] || []).map(function(x){ return parseInt(String(x.id).slice(1), 10) || 0; })));
    S.seq[p] = mx + 1; return p + (mx + 1); },
  /* ---- colors: cada ciutat nova rep el color més diferent de tots els que s'han fet servir mai ---- */
  lab: function(hex){ var h = String(hex).replace('#', ''), c = [0, 2, 4].map(function(i){ var v = parseInt(h.substr(i, 2), 16) / 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; });
    var x = (c[0] * .4124 + c[1] * .3576 + c[2] * .1805) / .95047, y = c[0] * .2126 + c[1] * .7152 + c[2] * .0722, z = (c[0] * .0193 + c[1] * .1192 + c[2] * .9505) / 1.08883;
    var f = function(t){ return t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; },
  hsl: function(h, s, l){ var a = s * Math.min(l, 1 - l), f = function(n){ var k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return '#' + [f(0), f(8), f(4)].map(function(v){ return ('0' + v.toString(16)).slice(-2); }).join(''); },
  colorLliure: function(usats){ var L = usats.filter(function(c){ return /^#[0-9a-f]{6}$/i.test(c); }).map(SV.lab), millor = null, dm = -1;
    for (var h = 0; h < 360; h += 6) [[.62, .5], [.7, .42], [.55, .58]].forEach(function(sl){ var c = SV.hsl(h, sl[0], sl[1]), p = SV.lab(c);
      var d = L.length ? Math.min.apply(null, L.map(function(q){ return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); })) : 100; if (d > dm) { dm = d; millor = c; } });
    return millor; },
  ciutats: function(S){ var s = {}; (S.transports || []).forEach(function(t){ [t.origen, t.desti, t.tornada && t.tornada.origen, t.tornada && t.tornada.desti].forEach(function(c){ if (c) s[c] = 1; }); });
    (S.allotjaments || []).concat(S.activitats || []).forEach(function(x){ if (x.ciutat) s[x.ciutat] = 1; }); return Object.keys(s); },
  colorsNous: function(S){ var cs = S.config.colors = S.config.colors || {}, us = S.config.colorsUsats = S.config.colorsUsats || [];
    Object.keys(cs).forEach(function(k){ if (us.indexOf(cs[k]) < 0) us.push(cs[k]); });
    SV.ciutats(S).forEach(function(c){ if (/aeroport|airport|aeropuerto|estació|estacion|station/i.test(c)) return;
      if (Object.keys(cs).some(function(k){ return k.toLowerCase() === c.toLowerCase(); })) return;
      var col = SV.colorLliure(us); cs[c] = col; us.push(col); }); }
};

var SERV = {
  webDades: function(){ return VIATGE.carregar().then(function(){ return SV.copia(VIATGE.estat); }); },

  webDesar: function(k, o){
    if (!SV.pref[k]) throw new Error('Tipus incorrecte.');
    var nous = o.fitxersNous || [], fact = o.factures || [], treure = o.treure || [], admin = !!o.admin && CREADOR, puja = function(f){ return f ? VIATGE.pujar(f).then(function(fid){ return { fid: fid, nom: f.nom, mime: f.mime }; }) : null; };
    return Promise.all([Promise.all(nous.map(puja)), Promise.all(fact.map(puja))]).then(function(x){
      var pujats = x[0], factures = x[1], fora = [], idFinal;
      return VIATGE.canviar(function(S){
        potEditarS(S);
        var L = S[k] = S[k] || [], vell = o.id ? L.filter(function(x){ return x.id === o.id; })[0] : null;
        if (o.id && !vell) throw new Error('Aquesta reserva ja no existeix. Torna a carregar la pàgina.');
        if (vell && vell.cancellada) throw new Error('Aquesta reserva s’ha cancel·lat. Per editar-la, primer s’ha de recuperar.');
        var id = vell ? vell.id : SV.nouId(S, k), M = S.config.membres || [], RV = (vell && vell.reserves) || [], usats = {};
        var nou = SV.copia(o); ['fitxersNous', 'factures', 'treure', 'admin', 'l', 'estatPagament'].forEach(function(x){ delete nou[x]; }); nou.id = id;
        var trets = [], arx = ((vell && vell.arxius) || []).filter(function(f){ if (treure.indexOf(f.url) >= 0) { trets.push(f); return false; } return true; });
        pujats.forEach(function(p){ arx.push({ id: p.fid, nom: id + ' - ' + p.nom, url: 'f:' + p.fid, ri: 0, mime: p.mime }); });
        nou.arxius = arx;
        var hanPagat = function(rv){ return M.filter(function(m){ return m !== rv.pagador && (rv.estats || {})[m] === 'pagat'; }); }, diu = function(L2){ return L2.join(', ') + (L2.length === 1 ? ' ja ha' : ' ja han') + ' pagat la seva part a '; };
        nou.reserves = (o.reserves || []).map(function(r, i){
          var vi = typeof r.oi === 'number' ? r.oi : i, rv = RV[vi], est = {}, form = r.estats || {}, jaP = rv ? hanPagat(rv) : []; if (rv) usats[vi] = 1;   // «oi» = quina era abans d'editar
          if (jaP.length && r.pagador !== rv.pagador) throw new Error(diu(jaP) + rv.pagador + '. Per canviar qui paga la reserva, el propietari del viatge ha de desfer abans aquests pagaments.');
          M.forEach(function(m){ var f = form[m] || 'no', partPagada = jaP.indexOf(m) >= 0;
            if (m === r.pagador) est[m] = 'pagat';
            else if (partPagada && (!admin || f !== 'no')) est[m] = 'pagat';   // una part pagada no es perd en editar (només el propietari pot treure la persona)
            else est[m] = f === 'no' ? 'no' : 'pendent'; });                   // i ningú passa a pagat només per editar la reserva
          var cmp = {}; Object.keys((rv && rv.comprovants) || {}).forEach(function(m){ if (est[m] === 'pagat') cmp[m] = rv.comprovants[m]; else fora = fora.concat(rv.comprovants[m].map(function(c){ return c.id; })); });
          var out = { preu: parseFloat(r.preu) || 0, pagador: r.pagador || '', dataPagament: r.dataPagament || '', localitzador: r.localitzador || '', estats: est, comprovants: cmp };
          if (r.sense && !out.preu) out.sense = true;   // encara no se'n sap el preu (que no vol dir que sigui gratis)
          if (k === 'allotjaments') out.pin = r.pin || '';
          if (rv && rv.pagada) { if (rv.pagador === out.pagador) out.pagada = rv.pagada; else fora.push(rv.pagada.id); }
          if (!out.pagada && r.jaPagada) {   // s'ha marcat al formulari que qui fa la reserva ja l'ha pagada
            if (!factures[i] && opcS(S, 'calComprovant')) throw new Error('Adjunta la factura per marcar la reserva com a pagada.');
            out.pagada = factures[i] ? { id: factures[i].fid, data: SV.avui() } : { data: SV.avui() }; }
          return out; });
        RV.forEach(function(rv, vi){ if (usats[vi]) return; var jaP = hanPagat(rv);
          if (jaP.length && !admin) throw new Error(diu(jaP) + rv.pagador + '. Només el propietari del viatge pot treure aquesta reserva.');
          fora = fora.concat(SV.arxiusItem({ reserves: [rv] })); });
        SV.tancat(S, k, vell, o);   // amb un pagament confirmat, el preu, les nits i qui hi va (js/cadenat.js)
        if (vell) { nou.saldada = vell.saldada; nou.difComp = vell.difComp; }
        if (nou.reserves.length < 2) { if (nou.difComp) fora.push(nou.difComp.id); delete nou.difComp; delete nou.saldada; delete nou.igual; }
        if (vell) L[L.indexOf(vell)] = nou; else L.push(nou);
        trets.forEach(function(f){ fora = fora.concat(SV.guarda(S, 'fitxer', f, { k: k, id: id, nom: titolDe(k, nou) })); });
        SV.colorsNous(S); idFinal = id;
      }).then(function(){ VIATGE.esborrar(fora); return { id: idFinal, dades: SV.copia(VIATGE.estat) }; })
        .catch(function(e){ VIATGE.esborrar(pujats.concat(factures.filter(Boolean)).map(function(p){ return p.fid; })); throw e; });
    });
  },

  webEliminar: function(k, id){ var fora = [];
    return VIATGE.canviar(function(S){ potEditarS(S); var o = SV.item(S, k, id); SV.nomesProp(k, o, 'eliminar aquesta reserva'); fora = SV.guarda(S, k, o); S[k].splice(S[k].indexOf(o), 1); })
      .then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); }); },

  webEstats: function(){ throw new Error('Ja no es fa servir.'); },

  /* marca pagaments amb un sol comprovant.
     p = { refs: ['llista|id|reserva|persona', …] } per a les parts que cadascú torna («~» = la diferència entre dues reserves)
     p = { reserva: true, k, id, ri } quan la reserva ja està pagada a l'hotel o a la companyia */
  webPagar: function(p){
    var f = (p && p.fitxer) || {}, amb = typeof f.b64 === 'string' && !!f.b64, mime = String(f.mime || '');
    if (!amb && opcS(VIATGE.estat, 'calComprovant')) throw new Error('Cal adjuntar un comprovant.');
    if (amb && !/^application\/pdf$|^image\/[\w.+-]+$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(mime)) throw new Error('El comprovant ha de ser una imatge, un PDF o un document de Word.');
    if (amb && f.b64.length > 21 * 1024 * 1024) throw new Error('El comprovant és massa gran (màxim 15 MB).');
    return (amb ? VIATGE.pujar({ nom: 'Comprovant - ' + (f.nom || 'pagament'), mime: mime, b64: f.b64 }) : Promise.resolve(null)).then(function(fid){
      var c = fid ? { id: fid, data: SV.avui() } : { data: SV.avui() };
      return VIATGE.canviar(function(S){
        if (p.reserva) { var o = SV.item(S, p.k, p.id), r = (o.reserves || [])[+p.ri || 0]; if (!r) throw new Error('Reserva incorrecta.');
          if (r.pagada) throw new Error('Aquesta reserva ja consta com a pagada.'); r.pagada = c; return; }
        var n = 0, apunta = function(x, m){ x.estats[m] = 'pagat'; if (fid) { x.comprovants = x.comprovants || {}; (x.comprovants[m] = x.comprovants[m] || []).push(c); } n++; };
        (p.refs || []).forEach(function(ref){ var t = String(ref).split('|'), k = t[0], m = t.slice(3).join('|');
          if (k === 'despeses') { var g = elementG(S, 'despeses', t[1]); if (m === g.pagador) return; if ((g.entre || []).indexOf(m) < 0) throw new Error(m + ' no participa en aquesta despesa.');
            g.estats = g.estats || {}; if (g.estats[m] !== 'pagat') apunta(g, m); return; }
          var o2 = SV.item(S, k, t[1]); if (t[2][0] === 'c') { if (SV.apuntaCanc(S, o2, t[2].slice(1), m, c)) n++; return; }
          if (m === '~') { if (o2.saldada) return; if (!SV.diferencia(S, o2)) throw new Error('No hi ha cap diferència a tornar.'); o2.saldada = true; o2.difComp = c; n++; return; }
          var r2 = (o2.reserves || [])[+t[2] || 0]; if (!r2) throw new Error('Reserva incorrecta.');
          if (m === r2.pagador) return; var st = (r2.estats || {})[m]; if (!st || st === 'no') throw new Error(m + ' no participa en aquesta reserva.');
          if (st !== 'pagat') apunta(r2, m); });
        if (!n) throw new Error('Ja consta tot com a pagat.');
      }).then(function(){ return SV.copia(VIATGE.estat); }).catch(function(e){ if (fid) VIATGE.esborrar([fid]); throw e; });
    });
  },

  /* només el creador: torna a deixar pendent una part (d'una reserva o d'una despesa), la reserva o la diferència */
  webDesfer: function(p){
    if (!CREADOR) throw new Error('Només el propietari del viatge ho pot desfer.');
    var fora = [];
    return VIATGE.canviar(function(S){ fora = SV.pagamentDesfet(S, p) || [];
      if (p.k === 'despeses') { var g = elementG(S, 'despeses', p.id); if (!g.estats || g.estats[p.qui] !== 'pagat') throw new Error('Aquest pagament ja no consta.');
        if (g.pagament === 'comprovant') g.estats[p.qui] = 'pendent'; else delete g.estats[p.qui];
        ((g.comprovants || {})[p.qui] || []).forEach(function(c){ fora.push(c.id); }); if (g.comprovants) delete g.comprovants[p.qui]; return; }
      var o = SV.item(S, p.k, p.id);
      if (p.mov) { var C = o.cancellada, mv = C && (C.movs || []).filter(function(x){ return x.i === p.mov; })[0]; if (!mv) throw new Error('Aquest pagament ja no consta.'); if (mv.id) fora.push(mv.id); C.movs.splice(C.movs.indexOf(mv), 1); return; }
      if (p.qui === '~') { if (o.difComp && o.difComp.id) fora.push(o.difComp.id); delete o.difComp; o.saldada = false; return; }
      var r = o.reserves[+p.ri || 0]; if (!r) throw new Error('Reserva incorrecta.');
      if (p.qui === '*') { if (r.pagada && r.pagada.id) fora.push(r.pagada.id); delete r.pagada; return; }
      if (r.pagador === p.qui) throw new Error('És qui ha pagat la reserva: canvia el pagador editant-la.');
      if (r.estats[p.qui] === 'pagat') r.estats[p.qui] = 'pendent';
      ((r.comprovants || {})[p.qui] || []).forEach(function(c){ fora.push(c.id); }); if (r.comprovants) delete r.comprovants[p.qui];
    }).then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); }); },

  webObrirFitxer: function(id){ return VIATGE.baixar(id); },

  /* configuració: nom, dates, plataformes, colors i (mode creador) persones i codis */
  webConfig: function(nc){
    if (!CREADOR) throw new Error('Només el propietari del viatge pot canviar la configuració.');
    var esborrar = [];
    return VIATGE.canviar(function(S){
      var c = S.config;
      if (nc.nom != null) { if (!String(nc.nom).trim()) throw new Error('Posa un nom al viatge.'); c.nom = String(nc.nom).trim(); }
      if (nc.inici != null || nc.final != null) { var i = nc.inici || '', f = nc.final || '';
        if (i && f && f < i) throw new Error('La data final no pot ser abans de la d’inici.'); c.inici = i; c.final = f; }
      if (nc.portada != null) { if (/^q\d{1,20}$/.test(nc.portada) || VW.FOTOS.some(function(f){ return f.id === nc.portada; })) c.portada = nc.portada; else delete c.portada; delete c.foto; }   // sense triar-ne cap, la foto surt sola
      if (nc.opcions) { var op = {}; ['calComprovant', 'dataPag', 'mitjana', 'nomesCreador'].forEach(function(k){ if (k in nc.opcions) op[k] = !!nc.opcions[k]; });
        if (nc.opcions.moneda && MDA.codi(nc.opcions.moneda) !== monedaBase(S)) { if (nc.canvi > 0) SV.canviaMoneda(S, monedaBase(S), MDA.codi(nc.opcions.moneda), nc.canvi); op.moneda = MDA.codi(nc.opcions.moneda); }
        c.opcions = Object.assign(c.opcions || {}, op); }
      if (nc.clauVols != null) { var kv = String(nc.clauVols).trim(); if (kv && !/^[\w-]{20,120}$/.test(kv)) throw new Error('Aquesta clau no és correcta.'); if (kv) c.clauVols = kv; else delete c.clauVols; }   // per saber com van els vols (js/estatvol.js)
      if (nc.plataformes) c.plataformes = nc.plataformes.map(function(x){ return String(x).trim(); }).filter(Boolean);
      if (nc.colors) { c.colors = Object.assign(c.colors || {}, nc.colors); c.colorsUsats = c.colorsUsats || [];
        Object.keys(nc.colors).forEach(function(k){ if (c.colorsUsats.indexOf(nc.colors[k]) < 0) c.colorsUsats.push(nc.colors[k]); }); }
      if (nc.persones) {
        if (!CREADOR) throw new Error('Només el propietari del viatge pot canviar les persones.');
        var P = nc.persones, M = c.membres.slice(), totes = [];
        ['transports', 'allotjaments', 'activitats'].forEach(function(k){ (S[k] || []).forEach(function(o){ totes.push(o); }); });
        (P.treure || []).forEach(function(m){ SV.treuPersona(S, m, esborrar); M = M.filter(function(x){ return x !== m; }); });
        // canviar el nom: a la llista, a qui va a cada reserva, als pagadors i als comprovants
        Object.keys(P.noms || {}).forEach(function(vell){ var nou = String(P.noms[vell] || '').trim(); if (!nou || nou === vell || M.indexOf(vell) < 0) return;
          if (M.indexOf(nou) >= 0) throw new Error('Ja hi ha algú que es diu ' + nou + '.');
          M[M.indexOf(vell)] = nou; SV.renomPap(S, vell, nou);
          totes.concat(SV.dePap(S, 'reserves')).forEach(function(o){ (o.reserves || []).forEach(function(r){
            if (r.pagador === vell) r.pagador = nou;
            if (r.estats && vell in r.estats) { r.estats[nou] = r.estats[vell]; delete r.estats[vell]; }
            if (r.comprovants && r.comprovants[vell]) { r.comprovants[nou] = r.comprovants[vell]; delete r.comprovants[vell]; } });
            ((o.cancellada || {}).movs || []).forEach(function(x){ if (x.m === vell) x.m = nou; }); });
          (S.despeses || []).concat(SV.dePap(S, 'despeses')).forEach(function(g){ if (g.pagador === vell) g.pagador = nou; g.entre = (g.entre || []).map(function(x){ return x === vell ? nou : x; });
            ['parts', 'estats', 'comprovants'].forEach(function(k){ if (g[k] && vell in g[k]) { g[k][nou] = g[k][vell]; delete g[k][vell]; } }); });
          (S.tasques || []).forEach(function(t){ if (t.qui === vell) t.qui = nou; if (t.fets && vell in t.fets) { t.fets[nou] = t.fets[vell]; delete t.fets[vell]; } }); });
        // afegir: entra a totes les reserves (a la primera de cada una) o a cap
        (P.afegir || []).forEach(function(a){ var nom = String(a.nom || '').trim(); if (!nom) return; if (M.indexOf(nom) >= 0) throw new Error('Ja hi ha algú que es diu ' + nom + '.');
          M.push(nom); totes.forEach(function(o){ (o.reserves || []).forEach(function(r, ri){ r.estats = r.estats || {}; r.estats[nom] = a.atot && ri === 0 && !o.cancellada ? 'pendent' : 'no'; }); }); });
        if (!M.length) throw new Error('El viatge ha de tenir almenys una persona.');
        c.membres = M;
      }
    }).then(function(){ VIATGE.esborrar(esborrar); VIATGE.publicar(); return SV.copia(VIATGE.estat); });
  }
};

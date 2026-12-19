/* Seccions noves del viatge: Mapa, Despeses (reserves + despeses del dia a dia, com Tricount) i Notes,
   i el resum en PDF. Les dades van, com tota la resta, xifrades dins de l'estat del viatge. */

/* =================== tipus de despesa =================== */
/* les reserves (transport, allotjament, activitats) es paguen per parts amb comprovant;
   les petites despeses del dia a dia van a «despeses»: es reparteixen com a Tricount, sense comprovants */
var CATS_RES = [
  { k: 'allotjaments', n: 'Allotjament', c: '#0E8C7A', ic: '🏨' },
  { k: 'transports', n: 'Transport', c: '#E58E1A', ic: '✈️' },
  { k: 'activitats', n: 'Activitats', c: '#8A4FD6', ic: '🎟️' }];
var SUBS_G = [
  { sub: 'menjar', n: 'Menjar i beure', c: '#D9485F', ic: '🍜', ph: 'Sopar al mercat, esmorzar, cerveses…' },
  { sub: 'despl', n: 'Taxis i desplaçaments', c: '#3F8FD2', ic: '🛺', ph: 'Grab a l’hotel, tuk-tuk, bus local…' },
  { sub: 'entrades', n: 'Activitats i entrades', c: '#8A4FD6', ic: '🎟️', ph: 'Excursió en barca, entrada al temple, classe de cuina…' },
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
/* la part (en euros) que li toca a cada persona d'una despesa: a parts iguals o amb imports concrets */
function partEur(g, m){ var v = +g.eur || 0;
  if (g.parts && typeof g.parts === 'object') { var q = +g.quant || 0; return q ? v * (+g.parts[m] || 0) / q : 0; }
  var n = (g.entre || []).length; return n && g.entre.indexOf(m) >= 0 ? v / n : 0; }
var CODI_BASE = { '€': 'EUR', '$': 'USD', '£': 'GBP', 'CHF': 'CHF' };
function monedaBase(S){ var o = ((S || D || {}).config || {}).opcions || {}; return CODI_BASE[o.moneda || '€'] || 'EUR'; }
function eur2(v){ v = Math.round((+v || 0) * 100) / 100; return v.toLocaleString('ca-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }

/* =================== «servidor»: despeses del dia a dia i notes =================== */
function nouIdG(S, k, p){ S.seq = S.seq || {};
  var mx = Math.max.apply(null, [S.seq[p] || 0].concat((S[k] || []).map(function(x){ return parseInt(String(x.id).slice(1), 10) || 0; })));
  S.seq[p] = mx + 1; return p + (mx + 1); }
function elementG(S, k, id){ var o = (S[k] || []).filter(function(x){ return x.id === id; })[0]; if (!o) throw new Error('Ja no existeix. Torna a carregar la pàgina.'); return o; }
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
      var arxius = ((v && v.arxius) || []).filter(function(a){ if (treureF.indexOf(a.id) >= 0) { fora.push(a.id); return false; } return true; }).concat(pujats);
      var nou = { tipus: tipus, data: /^\d{4}-\d{2}-\d{2}$/.test(o.data || '') ? o.data : SV.avui(), concepte: String(o.concepte || '').trim().slice(0, 120),
        categoria: subsG(S).some(function(c){ return c.sub === o.categoria; }) ? o.categoria : (subsG(S)[0] || {}).sub || 'altres', ciutat: String(o.ciutat || '').trim().slice(0, 80),
        quant: q, moneda: mon, canvi: canvi, eur: Math.round(q / canvi * 100) / 100, pagador: o.pagador, entre: entre, arxius: arxius };
      if (parts) nou.parts = parts;
      if (tipus !== 'liquidacio' && o.pagament === 'comprovant') {   // cadascú paga la seva part a qui ha pagat, amb comprovant
        nou.pagament = 'comprovant'; nou.estats = {}; nou.comprovants = {};
        entre.forEach(function(m){ if (m === o.pagador) return; var ant = v && v.estats && v.estats[m];
          nou.estats[m] = ant === 'pagat' && v.pagador === o.pagador ? 'pagat' : 'pendent';
          if (nou.estats[m] === 'pagat' && v.comprovants && v.comprovants[m]) nou.comprovants[m] = v.comprovants[m]; }); }
      if (v && v.comprovants) Object.keys(v.comprovants).forEach(function(m){ if (!nou.comprovants || nou.comprovants[m] !== v.comprovants[m]) (v.comprovants[m] || []).forEach(function(c){ if (c.id) fora.push(c.id); }); });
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
SERV.webNota = function(o){
  var nous = o.fitxersNous || [], treure = o.treure || [];
  return Promise.all(nous.map(function(f){ return VIATGE.pujar(f).then(function(fid){ return { id: fid, nom: f.nom, mime: f.mime }; }); })).then(function(pujats){
    var fora = [];
    return VIATGE.canviar(function(S){
      var L = S.notes = S.notes || [], titol = String(o.titol || '').trim().slice(0, 120), text = String(o.text || '').slice(0, 20000);
      if (!titol) throw new Error('Posa-li un títol.');
      var v = o.id ? elementG(S, 'notes', o.id) : null;
      var arx = ((v && v.arxius) || []).filter(function(a){ if (treure.indexOf(a.id) >= 0) { fora.push(a.id); return false; } return true; }).concat(pujats);
      var nou = { id: v ? v.id : nouIdG(S, 'notes', 'N'), titol: titol, text: text, arxius: arx, creat: v ? v.creat : new Date().toISOString(), actualitzat: new Date().toISOString() };
      if (v) L[L.indexOf(v)] = nou; else L.push(nou);
    }).then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); })
      .catch(function(e){ VIATGE.esborrar(pujats.map(function(p){ return p.id; })); throw e; });
  });
};
SERV.webEliminarNota = function(id){ var fora = [];
  return VIATGE.canviar(function(S){ var o = elementG(S, 'notes', id); fora = (o.arxius || []).map(function(a){ return a.id; }); S.notes.splice(S.notes.indexOf(o), 1); })
    .then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); }); };

/* =================== utilitats de la pàgina =================== */
function dataLlarga(n){ return fdL(n).replace(/^./, function(c){ return c.toUpperCase(); }); }
function desarAmb(prom, missatge){ var y = window.scrollY; guardant(true);
  return prom.then(function(d){ D = d; VER = JSON.stringify(d); guardant(false); tancar(); pintar(); window.scrollTo(0, y); if (missatge) toast(missatge); return d; })
    .catch(function(e){ guardant(false); var er = $('#err'); if (er) er.textContent = e.message; throw e; }); }
function enllacos(t){ return esc(t).replace(/(https?:\/\/[^\s<]+)/g, function(u){ return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'; }).replace(/\n/g, '<br>'); }
function obrirFull(titol, cos, peu){
  OBERT = true;
  $('#modal').innerHTML = '<div class="scrim" id="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(titol) + '"><header><h2>' + esc(titol) + '</h2><button class="x" id="xf" aria-label="Tancar">✕</button></header>' +
    cos + '<div class="err" id="err" role="alert"></div><div class="foot">' + peu + '</div></div></div>';
  $('#xf').onclick = tancar; if ($('#cancel')) $('#cancel').onclick = tancar;
  $('#scrim').addEventListener('click', function(e){ if (e.target.id === 'scrim') tancar(); });
}
function memo(k, v){ try { if (v === undefined) return localStorage.getItem('vw-' + k + '-' + ID); localStorage.setItem('vw-' + k + '-' + ID, v); } catch (e) { return null; } }

/* el botó «Afegir» també obre les despeses del dia a dia (data-new="dia:menjar"…) */
var formulariAnt = formulari;
formulari = function(k, o){ if (String(k).indexOf('dia:') === 0) return formDespesa(null, null, String(k).slice(4)); return formulariAnt(k, o); };

/* =================== pestanyes =================== */
var NOUS_TABS = { mapa: function(){ return pintarMapa(); }, desp: function(){ return pintarRegistre(); }, notes: function(){ return pintarNotes(); } };
var pintarAnt = pintar;
pintar = function(){
  if (!D) return;
  var fab = $('#fab'), nota = TAB === 'notes';
  fab.innerHTML = '<span style="font-size:20px;line-height:1">＋</span> ' + (nota ? 'Nota' : 'Afegir'); fab.dataset.nou = nota ? 'notes' : '';
  menuSubtipus();
  var Ss = TAB === 'desp' ? seccionsDesp() : [], SA = TAB === 'desp' ? seccioActual(Ss) : null;
  var dues = Ss.some(function(x){ return x.t !== 'res'; }) && Ss.some(function(x){ return x.t === 'res'; });
  var nomesDia = dues && SA && SA.t !== 'res', nomesRes = dues && SA && SA.t === 'res';
  $$('#fabmenu .fm-res').forEach(function(b){ b.hidden = !potEditar() || nomesDia; });
  $$('#fabmenu .fm-dia').forEach(function(b){ b.hidden = nomesRes && potEditar(); });
  $$('#fabmenu .fm-sep').forEach(function(b){ b.hidden = b.hidden || nomesDia || (nomesRes && potEditar()); });
  // «Tornar diners a algú» només a la pestanya Despeses (i no a l'apartat de reserves)
  var torna = TAB === 'desp' && !!SA && SA.t !== 'res';
  $$('#fabmenu .fm-torna, #fabmenu .fm-tsep').forEach(function(b){ b.hidden = !torna; });
  if (!NOUS_TABS[TAB]) { pintarAnt.apply(this, arguments); fab.classList.remove('hide'); if (TAB === 'iti') pagamentsIti(); return; }
  pintarCap(); fab.classList.remove('hide'); tancarFab();
  $('#main').innerHTML = NOUS_TABS[TAB]();
  if (TAB === 'mapa') dibuixarMapa();
  if (typeof posaFoto === 'function' && !(CFG && CFG.foto)) posaFoto();
};
$('#fab').onclick = function(){
  if (this.dataset.nou === 'notes') return formNota(null);
  var m = $('#fabmenu'); m.classList.toggle('hide'); $('#fab').setAttribute('aria-expanded', !m.classList.contains('hide')); };

/* =================== DESPESES =================== */
/* dia a dia: el saldo de cadascú i el mínim de pagaments per quedar en paus (com Tricount) */
function ambComprovant(g){ return !!g && g.tipus !== 'liquidacio' && g.pagament === 'comprovant'; }
/* els comptes del final: les despeses i reserves «al comptat» i els diners tornats (les que es paguen amb comprovant van a part) */
function saldosDesp(){ var M = membres(), b = {}; M.forEach(function(m){ b[m] = 0; });
  ['transports', 'allotjaments', 'activitats'].forEach(function(k){ llista(k).forEach(function(o){ if (!alComptat(o)) return;
    (o.reserves || []).forEach(function(r){ var preu = num(r.preu); if (!preu || !r.pagador) return; if (r.pagador in b) b[r.pagador] += preu;
      partics(r).forEach(function(m){ if (m in b) b[m] -= quota(o, r); }); }); }); });
  llista('despeses').forEach(function(g){ var v = +g.eur || 0, n = (g.entre || []).length; if (!n || ambComprovant(g)) return;
    if (g.pagador in b) b[g.pagador] += v; g.entre.forEach(function(m){ if (m in b) b[m] -= partEur(g, m); }); });
  return b; }
function transferencies(b){
  var cr = [], de = []; Object.keys(b).forEach(function(m){ var v = Math.round(b[m] * 100) / 100; if (v > .009) cr.push({ m: m, v: v }); else if (v < -.009) de.push({ m: m, v: -v }); });
  cr.sort(function(x, y){ return y.v - x.v; }); de.sort(function(x, y){ return y.v - x.v; });
  var out = [], i = 0, j = 0;
  while (i < de.length && j < cr.length) { var q = Math.min(de[i].v, cr[j].v); if (q > .009) out.push({ de: de[i].m, a: cr[j].m, q: Math.round(q * 100) / 100 });
    de[i].v -= q; cr[j].v -= q; if (de[i].v < .01) i++; if (cr[j].v < .01) j++; }
  return out; }
function despesesDia(){ return llista('despeses').filter(function(g){ return g.tipus !== 'liquidacio'; }); }
function catVal(c){ return c.sub ? despesesDia().filter(function(g){ return subDe(g).sub === c.sub; }).reduce(function(a, g){ return a + (+g.eur || 0); }, 0)
  : llista(c.k).reduce(function(a, o){ return a + totalItem(o); }, 0); }
pintarDin = function(){
  var C = comptes(), M = membres(), nM = M.length || 1, G = despesesDia(), totDia = G.reduce(function(a, g){ return a + (+g.eur || 0); }, 0), total = C.total + totDia;
  var h = '<div class="bar bar-xl"><h2>Resum econòmic</h2><button class="chipbtn xlsbtn" data-xlsx="1" title="Descarregar el resum en un Excel"><span class="xls-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 12.5h7M8.5 15.5h7M12 12.5v6"/></svg><svg class="xls-fl" viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5v6M3.5 6.2 6 8.7l2.5-2.5"/></svg></span><span><span class="lt">Descarregar </span>Excel</span></button></div>';
  if (!(llista('transports').length + llista('allotjaments').length + llista('activitats').length + llista('despeses').length))
    return h + '<div class="empty">Encara no hi ha cap despesa. Quan afegiu allotjaments, transports, menjars, taxis… aquí veureu el resum.</div>';
  // capçalera: el cost real de cada persona (cadascú pot anar a reserves diferents i compartir despeses diferents) o la mitjana del grup
  var CP = costPersones(), qui = QUI_R && M.indexOf(QUI_R) >= 0 ? QUI_R : '';
  var catsAll = CATS_RES.concat(subsG()), ara = catsAll.map(function(c){ return { c: c, v: qui ? CP[qui].cats[c.k || c.sub] || 0 : catVal(c) / nM }; }).filter(function(x){ return x.v > 0.004; }).sort(function(a, b){ return b.v - a.v; });
  var meu = qui ? CP[qui].total : total / nM;
  var pcM = function(v){ var pc = meu ? v / meu * 100 : 0; return pc > 0 && pc < 1 ? '<1%' : Math.round(pc) + '%'; };
  h += '<div class="rhero"><div class="rh-top"><div class="rh-xifres"><label class="rh-qui"><span>' + (qui ? 'Cost real de' : 'Mitjana per persona') + '</span><select id="rh_qui" aria-label="De qui vols veure el cost">' +
    '<option value="">Tot el grup (mitjana)</option>' + M.map(function(m){ return '<option' + (m === qui ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></label>' +
    '<div class="rh-big">' + eur(meu) + '</div>' +
    '<div class="rh-tot">' + (qui ? '<small>Mitjana del grup</small><b>' + eur(total / nM) + '</b><span> · ' + (meu > total / nM + .5 ? eur(meu - total / nM) + ' més que la mitjana' : meu < total / nM - .5 ? eur(total / nM - meu) + ' menys que la mitjana' : 'igual que la mitjana') + '</span>'
      : '<small>Total del viatge</small><b>' + eur(total) + '</b><span> · ' + nM + (nM === 1 ? ' persona' : ' persones') + '</span>') + '</div></div>' +
    '<div class="rh-donut">' + donut(ara.map(function(x){ return { n: x.c.n, c: x.c.c, v: x.v }; }), meu) + '</div></div>';
  h += '<div class="rh-tiles rh-totes">' + (ara.length ? ara.map(function(x){ return '<div class="rh-tile" style="--c:' + x.c.c + '"><span class="rt-n">' + x.c.ic + ' ' + esc(x.c.n) + '</span><b>' + eur(x.v) + '</b><small>' +
      (qui ? pcM(x.v) + ' del que li costa' : eur(x.v * nM) + ' en total · ' + pcM(x.v)) + '</small></div>'; }).join('')
    : '<p class="hint" style="margin:4px 0">Encara no hi ha cap despesa.</p>') + '</div></div>';
  h += grafDies();
  // ---- activitats i altres despeses
  if (llista('despeses').length) h += '<section class="bloc bloc-dia"><header class="bloc-h"><span class="bloc-ic" aria-hidden="true">🍜</span><span class="bloc-t"><b>Activitats i altres despeses</b><small>Menjar, taxis, entrades, compres… sense comprovant</small></span>' +
    '<span class="bloc-q"><b>' + eur(totDia) + '</b><small>' + eur(totDia / nM) + ' per persona</small></span></header>' + seccioDia() + '</section>';
  // ---- allotjaments i transports
  var teRes = llista('transports').length + llista('allotjaments').length + llista('activitats').length > 0;

  if (teRes) {
  h += '<section class="bloc bloc-res"><header class="bloc-h"><span class="bloc-ic" aria-hidden="true">🏨</span><span class="bloc-t"><b>Allotjaments i transports</b><small>Reserves: cadascú torna la seva part a qui ha pagat, amb comprovant</small></span>' +
    '<span class="bloc-q"><b>' + eur(C.total) + '</b><small>' + eur(C.total / nM) + ' per persona</small></span></header>';
  {
    h += '<div class="grid2 mb">' + grafBalanc(C, M) + '<div class="panel"><h3>Per persona</h3><div class="tscroll"><table><thead><tr><th>Persona</th><th class="num">La seva part</th><th class="num">Total pagat</th><th class="num">Pendent ara</th></tr></thead><tbody>';
    M.forEach(function(m){ var p = C.per[m], bal = p.li_deuen - p.deu;
      h += '<tr><td>' + esc(m) + '</td><td class="num">' + eur(p.part) + '</td><td class="num">' + eur(p.avancat) + '</td><td class="num ' + (bal > .004 ? 'pos' : bal < -.004 ? 'neg' : '') + '">' + (bal > .004 ? '+' : '') + eur(bal) + '</td></tr>'; });
    h += '</tbody></table></div><p class="hint expl"><b>La seva part</b>: el que li toca pagar de totes les reserves. <b>Total pagat</b>: tot el que ha pagat a les agències o hotels, encara que ja li hagin tornat. <b>Pendent ara</b>: el que encara li han de tornar (+) o el que encara ha de tornar (−).</p></div></div>';
    var LL = costPerLloc(), mx = LL.reduce(function(a, L){ return Math.max(a, L.a); }, 0);
    if (LL.length || llista('activitats').length) {
      h += '<div class="' + (llista('activitats').length && LL.length ? 'grid2 ' : '') + 'mb">';
      if (LL.length) h += '<div class="panel"><h3>Cost per nit i persona a cada lloc</h3><div class="bars nit fit">' + LL.map(function(L){
        var pc = mx ? L.a / mx * 100 : 0, t = eur(L.a) + ' <small>/ nit p.p.</small>';
        return '<div class="bar-row" title="' + esc(L.c) + ': ' + eur(L.a) + ' per nit i persona"><div class="lab">' + esc(L.c) + '<small>' + L.nits + (L.nits === 1 ? ' nit' : ' nits') + '</small></div>' +
          '<div class="trk trk2"><span class="seg-b" style="width:' + pc + '%;background:#0E8C7A"><em>' + t + '</em></span><span class="fora" hidden><b style="color:#0E8C7A">' + t + '</b></span></div></div>'; }).join('') + '</div></div>';
      h += (llista('activitats').length ? grafActivitats() : '') + '</div>'; }
  }
  h += '</section>';
  }
  window.__C = C;
  return h;
};
/* el que costa el viatge a cada persona, per tipus: la seva part de les reserves on va i la seva part de les despeses on entra */
var QUI_R = memo('quiR') || '';
function costPersones(){ var M = membres(), R = {};
  M.forEach(function(m){ R[m] = { cats: {}, total: 0 }; });
  var suma = function(m, k, v){ if (!R[m] || !v) return; R[m].cats[k] = (R[m].cats[k] || 0) + v; R[m].total += v; };
  ['allotjaments', 'transports', 'activitats'].forEach(function(k){ llista(k).forEach(function(o){ (o.reserves || []).forEach(function(r){ var q = quota(o, r); partics(r).forEach(function(m){ suma(m, k, q); }); }); }); });
  despesesDia().forEach(function(g){ var n = (g.entre || []).length, c = subDe(g); if (n) g.entre.forEach(function(m){ suma(m, c.sub, partEur(g, m)); }); });
  return R; }
document.addEventListener('change', function(e){ if (e.target.id !== 'rh_qui') return; QUI_R = e.target.value; memo('quiR', QUI_R); var y = window.scrollY; pintar(); window.scrollTo(0, y); });
document.addEventListener('click', function(e){ var b = e.target.closest('[data-quir]'); if (!b) return; QUI_R = QUI_R === b.dataset.quir ? '' : b.dataset.quir; memo('quiR', QUI_R); pintar(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
/* secció «Altres despeses»: menjar, taxis, activitats, compres… repartits com a Tricount */
function quiDeuHtml(ambFet){
  var tr = transferencies(saldosDesp()); window.__TR = tr;
  if (!tr.length) return '<p class="hint">Tothom està en paus amb aquestes despeses.</p>';
  return '<ul class="deutes">' + tr.map(function(t, i){ return '<li><span><b>' + esc(t.de) + '</b> ha de tornar <b>' + eur(t.q) + '</b> a <b>' + esc(t.a) + '</b></span>' +
    (ambFet ? '<button class="chipbtn marcar" data-liquidar="' + i + '">Marcar com a tornat</button>' : '') + '</li>'; }).join('') + '</ul>';
}
function saldosHtml(){ var b = saldosDesp(), M = membres(), mx = M.reduce(function(a, m){ return Math.max(a, Math.abs(b[m])); }, 0) || 1;
  return '<ul class="saldos sb">' + M.map(function(m){ var v = Math.round(b[m] * 100) / 100, w = Math.abs(v) / mx * 50;
    return '<li><span class="sb-n">' + esc(m) + '</span><span class="sb-t"><i class="' + (v > 0 ? 'p' : 'n') + '" style="width:' + w + '%"></i></span>' +
      '<b class="' + (v > .009 ? 'pos' : v < -.009 ? 'neg' : '') + '">' + (v > .009 ? '+' + eur(v) : v < -.009 ? '−' + eur(-v) : 'En paus') + '</b></li>'; }).join('') + '</ul>' +
    '<p class="sb-ll"><span class="pos">+ li han de tornar</span><span class="neg">− ha de tornar</span></p>'; }
function seccioDia(){
  var G = despesesDia(), nM = membres().length || 1;
  if (!llista('despeses').length) return '<div class="empty">Encara no hi ha cap despesa d’aquest tipus. Les pots apuntar amb el botó verd «Afegir».</div>';
  var h = '<div class="grid2 mb"><div class="panel"><h3>Qui ha de tornar diners a qui</h3>' + quiDeuHtml(false) +
    '<button class="chipbtn anar" data-anartab="desp" data-vdset="dia">Marcar els pagaments a Despeses →</button></div>' +
    '<div class="panel"><h3>Saldo de cadascú</h3>' + saldosHtml() + '</div></div>';
  return h;
}
/* =================== PESTANYA «DESPESES» =================== */
/* dos apartats ben separats: les reserves grans (allotjaments i transports, amb parts i comprovants)
   i les activitats i altres despeses del dia a dia (com Tricount). Tocar una despesa l'obre per editar-la o eliminar-la */
var VISTA_D = memo('vistaD') === 'dia' ? 'dia' : 'res', FILTRE_R = 'tot', DUES_D = true;
function isoDe(n){ return dd(n).toISOString().slice(0, 10); }
/* apartats de la pestanya Despeses: un per cada tipus (menjar, taxis…, allotjaments, transports) que tingui alguna cosa, i «Comptes» */
var SECC_D = memo('seccD') || '';
var RES_SECC = [{ k: 'allotjaments', n: 'Allotjaments', ic: '🏨', c: '#0E8C7A' }, { k: 'transports', n: 'Transports', ic: '✈️', c: '#E58E1A' }, { k: 'activitats', n: 'Activitats reservades', ic: '🎟️', c: '#8A4FD6' }];
function seccionsDesp(){
  var S = [], G = despesesDia(), vist = {};
  subsG().concat(G.map(subDe)).forEach(function(c){ if (vist[c.sub]) return; vist[c.sub] = 1;
    var L = G.filter(function(g){ return subDe(g).sub === c.sub; }); if (!L.length) return;
    S.push({ v: 'g:' + c.sub, t: 'dia', ic: c.ic, n: c.n, c: c.c, L: L, tot: L.reduce(function(a, g){ return a + (+g.eur || 0); }, 0) }); });
  RES_SECC.forEach(function(x){ var L = llista(x.k); if (!L.length) return;
    S.push({ v: x.k, t: 'res', ic: x.ic, n: x.n, c: x.c, k: x.k, tot: L.reduce(function(a, o){ return a + totalItem(o); }, 0) }); });
  var comptes = llista('despeses').some(function(g){ return !ambComprovant(g); }) || RES_SECC.some(function(x){ return llista(x.k).some(alComptat); });
  if (comptes) { var tr = transferencies(saldosDesp()); S.push({ v: 'comptes', t: 'comptes', ic: '⚖️', n: 'Comptes', c: '#1B2640', tot: tr.reduce(function(a, t){ return a + t.q; }, 0), tr: tr }); }
  return S; }
function seccioActual(S){ S = S || seccionsDesp(); return S.filter(function(x){ return x.v === SECC_D; })[0] || S[0] || null; }
function pintarRegistre(){
  var S = seccionsDesp(), nM = membres().length || 1, h = '<div class="bar"><h2>Despeses</h2></div>';
  if (!S.length) return h + '<div class="empty">Encara no hi ha cap despesa. Amb el botó verd «Afegir» pots afegir un allotjament, un transport, un sopar, un taxi… Al final, la web et dirà qui ha de tornar diners a qui.</div>';
  var A = seccioActual(S);
  var resum = function(x){ return x.t === 'comptes' ? (x.tot > .009 ? eur(x.tot) + ' per tornar' : 'Tothom en paus') : eur(x.tot); };
  if (S.length > 1) h += '<div class="dsec" role="tablist" aria-label="Apartats de despeses">' + S.map(function(x){
    return '<button role="tab" class="dsec-b' + (x.t === 'comptes' ? ' cpt' : '') + '" data-dsec="' + esc(x.v) + '" aria-selected="' + (x === A) + '" style="--c:' + x.c + '"><span class="dsec-ic" aria-hidden="true">' + x.ic + '</span>' +
      '<span class="dsec-t"><b>' + esc(x.n) + '</b><small>' + resum(x) + '</small></span></button>'; }).join('') + '</div>';
  h += '<div class="dsec-cap" style="--c:' + A.c + '"><span class="dsel-ic" aria-hidden="true">' + A.ic + '</span><span class="dsel-t"><b>' + esc(A.t === 'comptes' ? 'Qui ha de tornar diners a qui' : A.n) + '</b>' +
    '<small>' + (A.t === 'dia' ? A.L.length + (A.L.length === 1 ? ' despesa' : ' despeses') : A.t === 'res' ? llista(A.k).length + (llista(A.k).length === 1 ? ' reserva' : ' reserves') : 'Les despeses al comptat i els diners que ja s’han tornat') + '</small></span>' +
    (A.t === 'comptes' ? '<span class="dsel-q"><b>' + resum(A) + '</b></span>' : '<span class="dsel-q"><b>' + eur(A.tot) + '</b><small>' + eur(A.tot / nM) + ' per persona</small></span>') + '</div>';
  if (A.t === 'res') return h + vistaReserves(comptes(), A.k);
  if (A.t === 'comptes') return h + vistaComptes();
  var teComptes = S.some(function(x){ return x.t === 'comptes'; }) && A.L.some(function(g){ return !ambComprovant(g); });
  return h + llistaDespeses(A.L) + (teComptes ? '<button class="chipbtn anar" data-dsec="comptes">⚖️ Veure qui ha de tornar diners a qui →</button>' : '');
}
function vistaReserves(C, nomes){
  var grups = [{ k: 'allotjaments', n: 'Allotjaments', ic: '🏨' }, { k: 'transports', n: 'Transports', ic: '✈️' }, { k: 'activitats', n: 'Activitats reservades', ic: '🎟️' }]
    .filter(function(g){ return llista(g.k).length && (!nomes || g.k === nomes); });
  if (!grups.length) return '<div class="empty">Encara no hi ha cap allotjament ni transport. Afegeix-ne amb el botó verd «Afegir».</div>';
  var obertes = 0, perTornar = 0, h = '', senseCpt = 0;
  grups.forEach(function(gr){
    var L = llista(gr.k).slice().sort(function(a, b){ return (dataItem(gr.k, a) || 9e9) - (dataItem(gr.k, b) || 9e9); });
    var sub = L.reduce(function(a, o){ return a + totalItem(o); }, 0);
    h += '<div class="panel resgrup">' + (nomes ? '' : '<h3><span>' + gr.ic + ' ' + gr.n + '</span><small>' + L.length + (L.length === 1 ? ' reserva' : ' reserves') + ' · ' + eur(sub) + '</small></h3>');
    L.forEach(function(o){
      var R = o.reserves || [], tot = totalItem(o), P = {}, fets = 0, parts = 0, falta = 0;
      var cpt = alComptat(o); if (!cpt) senseCpt++;
      R.forEach(function(r){ var Pr = partics(r), q = quota(o, r); Pr.forEach(function(m){ P[m] = 1; if (cpt) return; parts++; if (m === r.pagador || r.estats[m] === 'pagat') fets++; else falta += q; }); if (!cpt && !r.pagada && (Pr.length || num(r.preu))) obertes++; });
      perTornar += falta;
      var n = Object.keys(P).length, pc = parts ? Math.round(fets / parts * 100) : 0, pag = R.map(function(r){ return r.pagador; }).filter(Boolean);
      var tit = gr.k === 'transports' ? (o.origen || '') + ' → ' + (o.desti || '') : (o.nom || 'Allotjament') + (o.ciutat ? ' · ' + o.ciutat : '');
      var quan = gr.k === 'allotjaments' ? (dn(o.entrada) != null ? curtDia(dn(o.entrada)) + (dn(o.sortida) != null ? ' – ' + curtDia(dn(o.sortida)) + ' · ' + (dn(o.sortida) - dn(o.entrada)) + ' nits' : '') : 'Sense dates')
        : gr.k === 'transports' ? [o.tipus, dn(o.dataSortida) != null ? curtDia(dn(o.dataSortida)) + (o.horaSortida ? ' ' + o.horaSortida : '') : '', o.tornada && o.tornada.activa ? 'anada i tornada' : ''].filter(Boolean).join(' · ')
        : [o.tipus, dn(o.data) != null ? curtDia(dn(o.data)) : ''].filter(Boolean).join(' · ');
      var obre = potEditar() ? 'data-obre="' + KIND[gr.k] + ':' + esc(o.id) + '" title="Editar o eliminar"' : 'data-anar="' + cardId(KIND[gr.k], o.id) + '" title="Veure-la a l’itinerari"';
      h += '<div class="resitem" id="r-' + KIND[gr.k] + '-' + idNet(o.id) + '"><button class="resrow" ' + obre + '><span class="rr-ic" aria-hidden="true">' + (gr.k === 'transports' ? tIcon(o.tipus) : gr.k === 'allotjaments' ? aIcon(o.tipus) : gr.ic) + '</span>' +
        '<span class="rr-t"><b>' + esc(tit) + '</b><small>' + esc(quan) + '</small></span>' +
        '<span class="rr-p">' + (cpt ? '<small class="rr-cpt">🧮 Al comptat · es salda als comptes del final</small>' : parts ? '<span class="pbar"><i style="width:' + pc + '%"></i></span><small>' + (fets === parts ? 'Tothom ha pagat la seva part' : fets + ' de ' + parts + ' han pagat · falten ' + eur(falta)) + '</small>' : '<small>Sense gent assignada</small>') + '</span>' +
        '<span class="rr-q"><b>' + (tot ? eur(tot) : 'Sense preu') + '</b>' + (tot && n ? '<small>' + eur(tot / n) + ' per persona</small>' : '') + '</span>' +
        (potEditar() ? '<span class="rr-ed" aria-hidden="true">Editar</span>' : '') + '</button>' + pagsDe(gr.k, o) + '</div>'; });
    h += '</div>'; });
  var cap = '<p class="hint res-cap">' + (!senseCpt ? '' : obertes ? '<b>' + obertes + '</b> ' + (obertes === 1 ? 'reserva per pagar' : 'reserves per pagar') + '. ' : 'Totes les reserves estan pagades. ') +
    (perTornar > .004 ? 'Encara queden <b>' + eur(perTornar) + '</b> de parts per tornar als pagadors. ' : '') + (potEditar() ? 'Toca una reserva per editar-la o eliminar-la.' : 'Toca una reserva per veure-la a l’itinerari.') + '</p>';
  return cap + h;
}
/* a l'itinerari, en lloc de la llista de pagaments, només quanta gent falta per pagar i un botó cap a aquella reserva a Despeses */
function idNet(id){ return String(id).replace(/[^\w-]/g, ''); }
function pagamentsIti(){
  $$('#main .card[id^="c-"]').forEach(function(card){
    var m = /^c-([TAX])-(.+?)(-t)?$/.exec(card.id); if (!m) return;
    var k = { T: 'transports', A: 'allotjaments', X: 'activitats' }[m[1]], o = llista(k).filter(function(x){ return idNet(x.id) === m[2]; })[0];
    $$('.state.falta', card).forEach(function(x){ x.remove(); });   // els avisos de pagament ja són a Despeses
    var pg = card.querySelector('.pags'); if (!o || !pg) return;
    var E = estatRes(o);
    if (E.comptat) { var pg2 = (o.reserves || []).map(function(r){ return r.pagador; }).filter(Boolean);
      pg.outerHTML = '<div class="pags-res ok cpt"><span class="pr-t">🧮 <b>Al comptat</b>' + (pg2.length ? ' · ha pagat ' + esc(pg2.join(' + ')) : '') + ' · es salda als comptes del final</span>' +
        '<button class="chipbtn" data-anarres="' + m[1] + '|' + esc(m[2]) + '">Veure a Despeses →</button></div>'; return; }
    if (!E.parts) { pg.remove(); return; }
    var falten = E.parts - E.fets;
    pg.outerHTML = '<div class="pags-res' + (falten ? '' : ' ok') + '"><span class="pr-bar"><i style="width:' + Math.round(E.fets / E.parts * 100) + '%"></i></span>' +
      '<span class="pr-t">' + (falten ? 'Falten <b>' + falten + ' de ' + E.parts + '</b> per pagar la seva part · ' + eur(E.falta) : '✓ Tothom ha pagat la seva part') + '</span>' +
      '<button class="chipbtn' + (falten ? ' pr-go' : '') + '" data-anarres="' + m[1] + '|' + esc(m[2]) + '">' + (falten ? 'Pagar a Despeses →' : 'Veure a Despeses →') + '</button></div>'; });
}
document.addEventListener('click', function(e){ var b = e.target.closest('[data-anarres]'); if (!b || !D) return;
  SECC_D = { T: 'transports', A: 'allotjaments', X: 'activitats' }[b.dataset.anarres.split('|')[0]] || SECC_D; memo('seccD', SECC_D); TAB = 'desp'; $$('.tabs button').forEach(function(x){ x.setAttribute('aria-selected', x.dataset.tab === 'desp'); }); pintar();
  var p = b.dataset.anarres.split('|'), el = document.getElementById('r-' + p[0] + '-' + p[1]); if (!el) { window.scrollTo(0, 0); return; }
  el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); });
/* les parts de cada persona i els comprovants, exactament com a la targeta de l'itinerari */
var TMP_CARD = document.createElement('div');
function pagsDe(k, o){ var e = { k: KIND[k], o: o };
  if (k === 'transports') { e.l = trams().filter(function(l){ return l.t.id === o.id && !l.torn; })[0]; if (!e.l) return ''; }
  try { TMP_CARD.innerHTML = targeta(e); } catch (er) { return ''; }
  var p = TMP_CARD.querySelector('.pags'); TMP_CARD.innerHTML = '';
  return p ? p.outerHTML : ''; }   // només els pagaments: els documents de la reserva són a l'itinerari
/* la llista de despeses d'un apartat (per dies, la més nova a dalt) */
function filaDespesa(g){
  var M = membres(), base = monedaBase(), c = subDe(g), liq = g.tipus === 'liquidacio', loc = g.moneda !== base ? eur2(g.quant) + ' ' + g.moneda : '';
  var qui = g.entre.length === M.length ? 'tothom' : g.entre.join(', ');
  return '<div class="g-item"><button class="g-row" data-desp="' + esc(g.id) + '"><i aria-hidden="true" style="background:' + (liq ? '#E3F3EA' : c.c + '1F') + '">' + (liq ? '🤝' : c.ic) + '</i><span class="g-t"><b>' + esc(liq ? g.pagador + ' ha tornat diners a ' + g.entre[0] : g.concepte) + '</b>' +
    '<small>' + esc(liq ? 'Diners tornats' : 'Ha pagat ' + g.pagador + ' · ' + (g.parts ? 'imports diferents entre ' + qui : 'entre ' + qui)) + (liq ? '' : ambComprovant(g) ? ' · <span class="g-mode">💳 amb comprovant</span>' : ' · <span class="g-mode">🧮 al comptat</span>') + '</small></span>' +
    '<span class="g-q"><b>' + ((g.arxius || []).length ? '<span class="clip" title="Té tiquet">📎</span> ' : '') + eur(g.eur) + '</b>' + (loc ? '<small>' + esc(loc) + '</small>' : '') + '</span></button>' + pagsDespesa(g) + '</div>'; }
function llistaDespeses(L, titol){
  var V = L.slice().sort(function(a, b){ return (b.data || '').localeCompare(a.data || '') || (b.creat || '').localeCompare(a.creat || ''); }), cur = null;
  var h = '<div class="panel registre">' + (titol ? '<h3>' + titol + '</h3>' : '');
  V.forEach(function(g){ if (g.data !== cur) { cur = g.data; h += '<div class="g-dia">' + esc(dataLlarga(dn(g.data))) + '</div>'; } h += filaDespesa(g); });
  return h + '</div>'; }
/* despeses amb comprovant: cadascú paga la seva part a qui ha pagat, com a les reserves */
function pagsDespesa(g){ if (!ambComprovant(g)) return '';
  var est = g.estats || {}, cmp = g.comprovants || {}, fets = g.entre.filter(function(m){ return m === g.pagador || est[m] === 'pagat'; }).length;
  return '<div class="pags gpags"><div class="ph"><span>' + (fets === g.entre.length ? '✓ Tothom ha pagat la seva part' : fets + ' de ' + g.entre.length + ' han pagat la seva part') + '</span></div><div class="parts">' +
    g.entre.map(function(m){ var cl = cmp[m] || [], c = cl[cl.length - 1];
      if (m === g.pagador) return '<button class="part pagat payer" disabled title="Ha pagat la despesa">' + esc(m) + ' ✓</button>';
      if (est[m] === 'pagat') return c && c.id ? '<button class="part pagat" data-comp="' + esc(c.id) + '" data-nom="' + esc('Comprovant de ' + m) + '" title="Veure el comprovant">' + esc(m) + ' ✓<span class="clip">' + CLIP + '</span></button>'
        : '<button class="part pagat sense" title="Pagat">' + esc(m) + ' ✓</button>';
      return '<button class="part pendent" data-gpagar="' + esc(g.id) + '|' + esc(m) + '" title="Marcar que ha pagat la seva part">' + esc(m) + ' · ' + eur(partEur(g, m)) + '</button>'; }).join('') + '</div></div>'; }
document.addEventListener('click', function(e){ var b = e.target.closest('[data-gpagar]'); if (!b || !D) return; e.stopPropagation();
  var p = b.dataset.gpagar.split('|'), g = llista('despeses').filter(function(x){ return x.id === p[0]; })[0]; if (!g) return;
  dialegComprovant({ despesa: true, id: g.id, m: p[1] }, '<b>' + esc(p[1]) + '</b> paga <b>' + eur(partEur(g, p[1])) + '</b> a <b>' + esc(g.pagador) + '</b> per «' + esc(g.concepte) + '».'); }, true);
var webPagarAnt = SERV.webPagar;
SERV.webPagar = function(p){
  if (!p || !p.despesa) return webPagarAnt(p);
  var senseArxiu = !p.fitxer || typeof p.fitxer.b64 !== 'string' || !p.fitxer.b64;
  if (senseArxiu && opcS(VIATGE.estat, 'comprovant')) throw new Error('Cal adjuntar un comprovant.');
  var f = p.fitxer || {}, mime = String(f.mime || '');
  if (!senseArxiu && !/^application\/pdf$|^image\/[\w.+-]+$|^application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/.test(mime)) throw new Error('El comprovant ha de ser una imatge, un PDF o un document de Word.');
  if (!senseArxiu && f.b64.length > 21 * 1024 * 1024) throw new Error('El comprovant és massa gran (màxim 15 MB).');
  return (senseArxiu ? Promise.resolve(null) : VIATGE.pujar({ nom: 'Comprovant - ' + (f.nom || 'pagament'), mime: mime, b64: f.b64 })).then(function(fid){
    var c = fid ? { id: fid, data: SV.avui() } : { data: SV.avui() };
    return VIATGE.canviar(function(S){ var g = elementG(S, 'despeses', p.id), m = String(p.m || '');
      if (g.pagament !== 'comprovant') throw new Error('Aquesta despesa es paga al comptat.');
      if (m === g.pagador) return; if (!g.estats || !(m in g.estats)) throw new Error(m + ' no participa en aquesta despesa.');
      if (g.estats[m] === 'pagat') throw new Error('Ja consta com a pagat.');
      g.estats[m] = 'pagat'; if (fid) { g.comprovants = g.comprovants || {}; (g.comprovants[m] = g.comprovants[m] || []).push(c); }
    }).then(function(){ return SV.copia(VIATGE.estat); }).catch(function(e){ if (fid) VIATGE.esborrar([fid]); throw e; });
  }); };
/* l'apartat «Comptes»: qui ha de tornar diners a qui i els diners que ja s'han tornat */
function vistaComptes(){
  var liq = llista('despeses').filter(function(g){ return g.tipus === 'liquidacio'; });
  var resA = RES_SECC.reduce(function(a, x){ return a.concat(llista(x.k).filter(alComptat)); }, []);
  return '<div class="panel quideu mb2">' + quiDeuHtml(true) +
    '<p class="hint expl">Són els mínims pagaments perquè tothom quedi en paus, comptant les despeses i reserves <b>al comptat</b>' + (resA.length ? ' (també ' + resA.length + (resA.length === 1 ? ' reserva' : ' reserves') + ')' : '') + '. Quan algú torni els diners, toca «Marcar com a tornat» i quedarà apuntat. Les despeses <b>amb comprovant</b> no hi entren: cadascú les paga directament.</p></div>' +
    (liq.length ? llistaDespeses(liq, 'Diners ja tornats') : ''); }
/* despesa de cada dia per persona: ara també les del dia a dia */
/* qui = una persona: el que li toca a ella cada dia; sense: el que toca a qui hi va */
despesaDies = function(qui){
  var r = rang(); if (!r) return [];
  var part = function(o){ if (!qui) return perPers(o); return (o.reserves || []).reduce(function(a, rr){ return a + (partics(rr).indexOf(qui) >= 0 ? quota(o, rr) : 0); }, 0); };
  var D2 = {}; for (var n = r[0]; n <= r[1]; n++) D2[n] = { n: n, a: 0, t: 0, x: 0, g: 0 };
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), x = dn(a.sortida); if (e == null || x == null || x <= e) return;
    var q = part(a) / (x - e); for (var n = e; n < x; n++) if (D2[n]) D2[n].a += q; });
  llista('transports').forEach(function(t){ var n = dn(t.dataSortida); if (n != null && D2[n]) D2[n].t += part(t); });
  llista('activitats').forEach(function(x){ var n = dn(x.data); if (n != null && D2[n]) D2[n].x += part(x); });
  despesesDia().forEach(function(g){ var n = dn(g.data); if (n == null || !D2[n] || !(g.entre || []).length || (qui && g.entre.indexOf(qui) < 0)) return; D2[n].g += qui ? partEur(g, qui) : (+g.eur || 0) / g.entre.length; });
  return Object.keys(D2).map(function(k){ return D2[k]; }).sort(function(a, b){ return a.n - b.n; });
};
grafDies = function(){
  var qui = TAB === 'din' && QUI_R && membres().indexOf(QUI_R) >= 0 ? QUI_R : '';
  var L = despesaDies(qui); if (!L.length) return '';
  if (!DTRANS) L = L.map(function(d){ return { n: d.n, a: d.a, t: 0, x: d.x, g: d.g, tr: d.t }; });
  var tot = function(d){ return d.a + d.t + d.x + d.g; }, mx = L.reduce(function(m, d){ return Math.max(m, tot(d)); }, 0) || 1;
  var h = '<div class="panel mb2"><div class="bar" style="margin:0 0 4px"><h3 style="margin:0;margin-right:auto">' + (qui ? 'Despesa per dia de ' + esc(qui) : 'Despesa per dia i persona') + '</h3><div class="seg" role="group" aria-label="Transports al gràfic">' +
    '<button data-dtrans="0" aria-pressed="' + !DTRANS + '">Sense transports</button><button data-dtrans="1" aria-pressed="' + DTRANS + '">Amb transports</button></div></div>' +
    '<div class="dies-wrap"><div class="dies">';
  L.forEach(function(d){ var t = tot(d), dt = dd(d.n);
    h += '<div class="dia" title="' + esc(fdC(d.n)) + ': ' + eur(t) + ' (allotjament ' + eur(d.a) + ', transport ' + eur(d.t) + ', activitats ' + eur(d.x) + ', altres ' + eur(d.g) + ')">' +
      '<div class="cw"><div class="col"><span style="height:' + (d.g / mx * 100) + '%;background:#D9485F"></span><span style="height:' + (d.x / mx * 100) + '%;background:#8A4FD6"></span><span style="height:' + (d.t / mx * 100) + '%;background:#E58E1A"></span><span style="height:' + (d.a / mx * 100) + '%;background:#0E8C7A"></span></div>' +
      (t >= .005 ? '<div class="pic" style="bottom:calc(' + (t / mx * 100) + '% + 3px)">' + (t >= 10 ? Math.round(t).toLocaleString('ca-ES') : eur(t).replace(/\s?\S+$/, '')) + '<i> ' + opc('moneda') + '</i></div>' : '') + '</div>' +
      '<div class="dl">' + dt.getUTCDate() + '<small>' + (dt.getUTCDate() === 1 || d === L[0] ? MO[dt.getUTCMonth()] : WD[dt.getUTCDay()]) + '</small></div></div>'; });
  return h + '</div></div><div class="chart-legend">' + (llista('allotjaments').length ? '<span><i style="background:#0E8C7A"></i>Allotjament</span>' : '') + (DTRANS && llista('transports').length ? '<span><i style="background:#E58E1A"></i>Transport</span>' : '') +
    (llista('activitats').length ? '<span><i style="background:#8A4FD6"></i>Activitats</span>' : '') + (despesesDia().length ? '<span><i style="background:#D9485F"></i>Altres despeses</span>' : '') + '</div></div>';
};

/* formulari d'una despesa del dia a dia (o d'uns diners tornats) */
var MONEDES_G = ['EUR', 'USD', 'GBP', 'CHF', 'THB', 'VND', 'IDR', 'MYR', 'SGD', 'KHR', 'LAK', 'PHP', 'JPY', 'CNY', 'KRW', 'INR', 'LKR', 'NPR', 'AUD', 'NZD', 'CAD', 'MXN', 'BRL', 'ARS', 'MAD', 'TRY', 'EGP', 'AED', 'CZK', 'HUF', 'PLN', 'NOK', 'SEK', 'DKK', 'ISK'];
var CANVIS_WEB = null;
function canvisWeb(){ if (CANVIS_WEB) return CANVIS_WEB;
  CANVIS_WEB = fetch('https://open.er-api.com/v6/latest/' + monedaBase()).then(function(r){ return r.json(); }).then(function(j){ if (j.result !== 'success') throw new Error('sense canvis'); return j.rates; })
    .catch(function(e){ CANVIS_WEB = null; throw e; }); return CANVIS_WEB; }
function formDespesa(g, liq, sub0){
  var M = membres(), base = monedaBase(), C = (D.config && D.config.canvis) || {};
  var tipus = g ? g.tipus : (liq || sub0 === 'tornar' ? 'liquidacio' : 'despesa'), liqM = tipus === 'liquidacio';
  var st = { tipus: tipus, cat: g ? subDe(g).sub : (subsG().some(function(c){ return c.sub === sub0; }) ? sub0 : subsG()[0].sub), entre: g ? g.entre.slice() : M.slice(), mode: g && g.parts ? 'imports' : 'iguals', parts: Object.assign({}, g && g.parts) };
  var mon = g ? g.moneda : (memo('moneda') || base), pag = g ? g.pagador : (liq ? liq.de : (memo('jo') || M[0] || ''));
  if (liq) st.entre = [liq.a];
  var treure = [], nous = [];
  var quiSec = '<section><div class="fg"><label class="f"><span>' + (liqM ? 'Qui torna els diners' : 'Qui ha pagat') + '</span><select id="g_pag">' + M.map(function(m){ return '<option' + (m === pag ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></label></div>' +
    '<h3>' + (liqM ? 'A qui' : 'Entre qui es reparteix') + '</h3>' + (liqM ? '' : '<div class="gmode" role="group" aria-label="Com es reparteix"><button type="button" data-gmode="iguals">A parts iguals</button><button type="button" data-gmode="imports">Imports concrets</button></div>') +
    '<div class="mchips" id="g_entre"></div><div class="gparts" id="g_parts" hidden></div><p class="hint" id="g_pp"></p><p class="hint" id="g_sug"></p></section>';
  var impSec = '<section><div class="fg">' + F('g_q', 'Import', { t: 'number', v: g ? g.quant : (liq ? Math.round(liq.q * 100) / 100 : '') }) +
    '<label class="f"><span>Moneda</span><select id="g_mon">' + MONEDES_G.concat(MONEDES_G.indexOf(mon) < 0 ? [mon] : []).map(function(m){ return '<option' + (m === mon ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label>' +
    '<label class="f" id="g_cv"><span id="g_cvl"></span><input id="g_canvi" type="number" step="any" min="0" inputmode="decimal"></label>' +
    F('g_data', 'Data', { t: 'date', v: g ? g.data : SV.avui() }) + '</div><p class="hint" id="g_eq"></p></section>';
  var arxSec = function(t, txt){ return '<section><h3>' + t + ' <small class="opc">opcional</small></h3><div class="files" id="g_arx"></div>' +
    '<label class="drop mini" style="margin-top:8px"><span class="gran">' + CLIP + '</span><span>' + txt + '</span><input type="file" id="g_file" accept="image/*,application/pdf,.pdf" multiple></label></section>'; };
  var cos = liqM ? quiSec + impSec + arxSec('Comprovant', 'Afegir una captura del bizum o de la transferència') :
    '<section><div class="mchips" role="group" aria-label="Tipus de despesa" style="margin-top:0">' + subsG().map(function(c){ return '<button type="button" class="mchip' + (st.cat === c.sub ? ' in' : '') + '" data-gcat="' + c.sub + '">' + c.ic + ' ' + esc(c.n) + '</button>'; }).join('') + '</div>' +
    '<div class="fg" style="margin-top:12px">' + F('g_conc', 'Què és', { v: g ? g.concepte : '', ph: (subsG().filter(function(c){ return c.sub === st.cat; })[0] || {}).ph || 'Descriu la despesa…', full: 1 }) + '</div></section>' +
    impSec + quiSec + '<section><h3>Com es paga</h3>' + modePagHtml(ambComprovant(g) ? 'comprovant' : 'comptat', 'dia') + '</section>' + arxSec('Tiquet o factura', 'Afegir una foto del tiquet o un PDF');
  obrirFull(g ? (liqM ? 'Diners tornats' : 'Despesa') : (liqM ? 'Tornar diners' : 'Nova despesa'), cos,
    (g ? '<button class="btn del" id="g_del">' + ICO_PAPERERA + 'Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var arx = function(){ if (!$('#g_arx')) return; var vells = ((g && g.arxius) || []).filter(function(a){ return treure.indexOf(a.id) < 0; });
    $('#g_arx').innerHTML = vells.map(function(a){ return '<span class="chipbtn">📄 ' + esc(a.nom) + ' <button type="button" class="xs" data-gtreu="' + esc(a.id) + '" aria-label="Treure ' + esc(a.nom) + '">✕</button></span>'; }).join('') +
      nous.map(function(f, i){ return '<span class="chipbtn nou">📄 ' + esc(f.name) + ' <button type="button" class="xs" data-gnou="' + i + '" aria-label="Treure ' + esc(f.name) + '">✕</button></span>'; }).join(''); };
  var chips = function(){
    var p = $('#g_pag').value;
    if (liqM) { st.entre = st.entre.filter(function(m){ return m !== p; }).slice(0, 1); if (!st.entre.length) st.entre = M.filter(function(m){ return m !== p; }).slice(0, 1); }
    $('#g_entre').innerHTML = (liqM ? '' : '<button type="button" class="mchip tot" data-gtot="1">' + (st.entre.length === M.length ? 'Ningú' : 'Tothom') + '</button>') +
      M.map(function(m){ var dis = liqM && m === p; return '<button type="button" class="mchip' + (st.entre.indexOf(m) >= 0 ? ' in' : '') + '" data-gent="' + esc(m) + '"' + (dis ? ' disabled' : '') + '>' + esc(m) + '</button>'; }).join('');
    if (liqM && !g) { var tr = transferencies(saldosDesp()).filter(function(t){ return t.de === p && t.a === st.entre[0]; })[0];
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
      return '<label class="gp"><span class="gp-av" aria-hidden="true">' + esc(m.charAt(0).toUpperCase()) + '</span><span class="gp-n">' + esc(m) + '</span><span class="gp-in"><input type="number" step="any" min="0" inputmode="decimal" data-gpart="' + esc(m) + '" value="' + v + '" placeholder="0,00" aria-label="Import de ' + esc(m) + '"><small>' + esc(mon2) + '</small></span></label>'; }).join('')
      : '<p class="hint" style="margin:0">Marca a dalt qui hi participa.</p>'; };
  var sumaParts = function(){ return st.entre.reduce(function(a, m){ return a + (parseFloat(st.parts[m]) || 0); }, 0); };
  var eq = function(){
    var mon2 = $('#g_mon').value, q = parseFloat($('#g_q').value) || 0, cv = mon2 === base ? 1 : parseFloat($('#g_canvi').value) || 0;
    $('#g_cv').hidden = mon2 === base;
    var e = cv ? q / cv : 0;
    $('#g_eq').textContent = mon2 !== base && q && cv ? '≈ ' + eur(e) : '';
    // amb imports concrets, el total és la suma del que li toca a cadascú (no cal escriure'l)
    var qi = $('#g_q'), ql = qi.closest('label') && qi.closest('label').querySelector('span');
    if (!liqM && st.mode === 'imports') { var sm = Math.round(sumaParts() * 100) / 100, mon3 = $('#g_mon').value, np = st.entre.filter(function(m){ return parseFloat(st.parts[m]) > 0; }).length;
      qi.readOnly = true; qi.classList.add('gq-auto'); qi.value = sm > 0 ? sm : ''; if (ql) ql.textContent = 'Import total (suma automàtica)';
      if (sm > 0 && /repartir|sumen|import/i.test($('#err').textContent)) $('#err').textContent = '';
      $('#g_pp').className = 'gp-tot' + (sm > 0 ? '' : ' buit');
      $('#g_pp').innerHTML = sm > 0 ? '<span>Total</span><b>' + esc(String(sm).replace('.', ',')) + ' ' + esc(mon3) + '</b><small>' + (mon3 !== base && cv ? '≈ ' + esc(eur(sm / cv)) + ' · ' : '') + np + (np === 1 ? ' persona' : ' persones') + '</small>' : 'Escriu quant li toca a cadascú i el total se suma sol.'; return; }
    qi.readOnly = false; qi.classList.remove('gq-auto'); if (ql) ql.textContent = 'Import';
    if ($('#g_pp')) $('#g_pp').className = 'hint';
    $('#g_pp').textContent = !liqM && q && cv && st.entre.length ? eur(e / st.entre.length) + ' per persona' + (st.entre.length === M.length ? ' (tothom)' : ' (' + st.entre.length + (st.entre.length === 1 ? ' persona' : ' persones') + ')') : ''; };
  var posaCanvi = function(){ var mon2 = $('#g_mon').value; $('#g_cvl').textContent = 'Canvi: quants ' + mon2 + ' fan 1 ' + base; if (mon2 === base) { eq(); return; }
    var guard = g && g.moneda === mon2 ? g.canvi : C[mon2];
    if (guard) { $('#g_canvi').value = guard; eq(); return; }
    $('#g_canvi').value = ''; $('#g_cvl').textContent = 'Canvi: buscant el d’avui…';
    canvisWeb().then(function(R){ if (!$('#g_mon') || $('#g_mon').value !== mon2) return; $('#g_cvl').textContent = 'Canvi: quants ' + mon2 + ' fan 1 ' + base;
      if (!$('#g_canvi').value && R[mon2]) $('#g_canvi').value = Math.round(R[mon2] * 10000) / 10000; eq(); })
      .catch(function(){ if ($('#g_cvl')) $('#g_cvl').textContent = 'Canvi: quants ' + mon2 + ' fan 1 ' + base + ' (escriu-lo tu)'; eq(); }); };
  $('#scrim').addEventListener('click', function(e){
    var c = e.target.closest('[data-gcat]'); if (c) { st.cat = c.dataset.gcat; $$('[data-gcat]').forEach(function(x){ x.classList.toggle('in', x === c); });
      $('#g_conc').placeholder = (subsG().filter(function(x){ return x.sub === st.cat; })[0] || {}).ph || 'Descriu la despesa…'; if (!$('#g_conc').value) $('#g_conc').focus(); return; }
    var p = e.target.closest('[data-gent]'); if (p) { var m = p.dataset.gent;
      if (liqM) st.entre = [m]; else if (st.entre.indexOf(m) >= 0) st.entre = st.entre.filter(function(x){ return x !== m; }); else st.entre.push(m); chips(); return; }
    if (e.target.closest('[data-gtot]')) { st.entre = st.entre.length === M.length ? [] : M.slice(); chips(); return; }
    var md = e.target.closest('[data-gmode]'); if (md) { st.mode = md.dataset.gmode; chips(); var pi = $('[data-gpart]'); if (st.mode === 'imports' && pi && !pi.value) pi.focus(); return; }
    if (e.target.closest('[data-gresta]')) { var qt = parseFloat($('#g_q').value) || 0, buits = st.entre.filter(function(m){ return !(parseFloat(st.parts[m]) > 0); });
      var resta = qt - sumaParts(); if (!buits.length || resta <= 0) { eq(); return; }
      var c2 = Math.floor(resta / buits.length * 100) / 100, sobra = Math.round((resta - c2 * buits.length) * 100);
      buits.forEach(function(m, i){ st.parts[m] = Math.round((c2 + (i < sobra ? .01 : 0)) * 100) / 100; }); parts(); eq(); return; }
    var t = e.target.closest('[data-gtreu]'); if (t) { treure.push(t.dataset.gtreu); arx(); return; }
    var u = e.target.closest('[data-gnou]'); if (u) { nous.splice(+u.dataset.gnou, 1); arx(); } });
  if ($('#g_file')) $('#g_file').onchange = function(){ Array.prototype.forEach.call(this.files || [], function(f){ if (f.size > 15 * 1024 * 1024) { $('#err').textContent = f.name + ' és massa gran (màxim 15 MB).'; return; } nous.push(f); }); this.value = ''; arx(); };
  $('#g_mon').onchange = posaCanvi; $('#g_q').oninput = function(){ st.autoQ = false; eq(); }; $('#g_canvi').oninput = eq; $('#g_pag').onchange = chips;
  if ($('#g_parts')) $('#g_parts').addEventListener('input', function(e){ var x = e.target.closest('[data-gpart]'); if (x) { st.parts[x.dataset.gpart] = x.value; eq(); } });
  $('#g_mon').addEventListener('change', parts);
  if (g && g.moneda !== base) $('#g_canvi').value = g.canvi;
  arx(); chips(); if (!(g && g.moneda !== base)) posaCanvi(); else { $('#g_cvl').textContent = 'Canvi: quants ' + g.moneda + ' fan 1 ' + base; eq(); }
  if (!g && !liqM) setTimeout(function(){ var c = $('#g_conc'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this, mon2 = $('#g_mon').value; b.disabled = true; if (nous.length) b.textContent = 'Pujant…';
    var o = { id: g ? g.id : '', tipus: st.tipus, concepte: liqM ? '' : val('g_conc'), categoria: st.cat, quant: $('#g_q').value, moneda: mon2, canvi: mon2 === base ? 1 : $('#g_canvi').value, data: val('g_data'), pagador: $('#g_pag').value, entre: st.entre, treure: treure, pagament: liqM ? '' : modePagTriat() };
    if (TAB === 'desp') { SECC_D = liqM ? 'comptes' : 'g:' + st.cat; memo('seccD', SECC_D); }
    if (!liqM && st.mode === 'imports') { o.parts = {}; st.entre.forEach(function(m){ o.parts[m] = st.parts[m]; });
      var sm2 = Math.round(sumaParts() * 100) / 100; o.quant = sm2;
      if (!(sm2 > 0)) { $('#err').textContent = 'Posa l’import de cada persona.'; b.disabled = false; b.textContent = 'Desar'; return; } }
    memo('moneda', mon2); if (!liqM) memo('jo', o.pagador);
    Promise.all(nous.map(function(f){ return reduirImatge(f); })).then(function(fx){ o.fitxersNous = fx;
      return desarAmb(call('webDespesa', o), liqM ? 'Apuntat: diners tornats' : 'Despesa desada'); }).catch(function(){ b.disabled = false; b.textContent = 'Desar'; }); };
  if (g) $('#g_del').onclick = function(){ confirmar('Eliminar aquesta despesa' + ((g.arxius || []).length ? ' i el seu tiquet' : '') + '? Els saldos es tornaran a calcular.', 'Eliminar', function(){ desarAmb(call('webEliminarDespesa', g.id), 'Despesa eliminada').catch(function(){}); }); };
}

/* =================== NOTES I DOCUMENTS =================== */
function pintarNotes(){
  var N = llista('notes').slice().sort(function(a, b){ return (b.actualitzat || '').localeCompare(a.actualitzat || ''); });
  var h = '<div class="bar"><h2>Notes i documents</h2></div>';
  if (!N.length) return h + '<div class="empty">Guarda aquí la informació útil del viatge: la pòlissa de l’assegurança, telèfons d’emergència, l’adreça de l’ambaixada, enllaços… També hi pots adjuntar arxius (PDF, fotos). Tot es desa xifrat. Prem el botó verd «Nota» per crear-ne una.</div>';
  return h + '<div class="notes">' + N.map(function(n){
    return '<article class="nota"><header><h3>' + esc(n.titol) + '</h3><button class="chipbtn" data-nedit="' + esc(n.id) + '">Editar</button></header>' +
      (n.text ? '<div class="n-text">' + enllacos(n.text) + '</div>' : '') +
      ((n.arxius || []).length ? '<div class="files">' + n.arxius.map(function(a){ return '<button class="chipbtn" data-fitxer="' + esc(a.id) + '">📄 ' + esc(a.nom) + '</button>'; }).join('') + '</div>' : '') +
      '<small class="hint">Actualitzada ' + esc(fdC(dn((n.actualitzat || '').slice(0, 10)))) + '</small></article>'; }).join('') + '</div>';
}
function formNota(n){
  var treure = [], nous = [];
  obrirFull(n ? 'Nota' : 'Nova nota', '<section><div class="fg">' + F('n_tit', 'Títol', { v: n ? n.titol : '', ph: 'Assegurança de viatge', full: 1 }) +
    '<label class="f full"><span>Text</span><textarea id="n_text" rows="7" placeholder="Número de pòlissa, telèfon d’assistència 24 h, enllaços…">' + esc(n ? n.text : '') + '</textarea></label></div>' +
    '<h3>Arxius</h3><div class="files" id="n_arx"></div><label class="drop" style="margin-top:8px"><span class="gran">' + CLIP + '</span><span>Afegir arxius (PDF, fotos…)</span><input type="file" id="n_file" multiple></label></section>',
    (n ? '<button class="btn del" id="n_del">' + ICO_PAPERERA + 'Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var arx = function(){ var vells = ((n && n.arxius) || []).filter(function(a){ return treure.indexOf(a.id) < 0; });
    $('#n_arx').innerHTML = vells.map(function(a){ return '<span class="chipbtn">📄 ' + esc(a.nom) + ' <button class="xs" data-ntreu="' + esc(a.id) + '" aria-label="Treure ' + esc(a.nom) + '">✕</button></span>'; }).join('') +
      nous.map(function(f, i){ return '<span class="chipbtn nou">📄 ' + esc(f.name) + ' <button class="xs" data-nnou="' + i + '" aria-label="Treure ' + esc(f.name) + '">✕</button></span>'; }).join('') || '<span class="hint">Cap arxiu.</span>'; };
  arx();
  $('#n_file').onchange = function(){ Array.prototype.forEach.call(this.files || [], function(f){ if (f.size > 15 * 1024 * 1024) { $('#err').textContent = f.name + ' és massa gran (màxim 15 MB).'; return; } nous.push(f); }); this.value = ''; arx(); };
  $('#n_arx').onclick = function(e){ var t = e.target.closest('[data-ntreu]'); if (t) { treure.push(t.dataset.ntreu); arx(); return; } var u = e.target.closest('[data-nnou]'); if (u) { nous.splice(+u.dataset.nnou, 1); arx(); } };
  if (!n) setTimeout(function(){ var c = $('#n_tit'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this; b.disabled = true; b.textContent = nous.length ? 'Pujant arxius…' : 'Desant…';
    Promise.all(nous.map(function(f){ return reduirImatge(f); })).then(function(fx){
      return desarAmb(call('webNota', { id: n ? n.id : '', titol: val('n_tit'), text: $('#n_text').value, fitxersNous: fx, treure: treure }), 'Nota desada'); })
      .catch(function(){ b.disabled = false; b.textContent = 'Desar'; }); };
  if (n) $('#n_del').onclick = function(){ confirmar('Eliminar aquesta nota' + ((n.arxius || []).length ? ' i els seus arxius' : '') + '?', 'Eliminar', function(){ desarAmb(call('webEliminarNota', n.id), 'Nota eliminada').catch(function(){}); }); };
}

/* =================== clics de les seccions noves =================== */
document.addEventListener('click', function(ev){
  var t = ev.target.closest('[data-desp],[data-liquidar],[data-rfil],[data-vd],[data-anartab],[data-nedit],[data-pdf]');
  if (!t || !D) return;
  if (t.dataset.desp) { var g = llista('despeses').filter(function(x){ return x.id === t.dataset.desp; })[0]; if (g) formDespesa(g); }
  else if (t.dataset.liquidar != null) { var tr = (window.__TR || [])[+t.dataset.liquidar]; if (tr) formDespesa(null, tr); }
  else if (t.dataset.rfil) { FILTRE_R = t.dataset.rfil; var y = window.scrollY; pintar(); window.scrollTo(0, y); }
  else if (t.dataset.vd) { VISTA_D = t.dataset.vd; memo('vistaD', VISTA_D); var y2 = window.scrollY; pintar(); window.scrollTo(0, y2); }
  else if (t.dataset.anartab) { if (t.dataset.vdset) { SECC_D = t.dataset.vdset === 'dia' ? 'comptes' : SECC_D; memo('seccD', SECC_D); } TAB = t.dataset.anartab; $$('.tabs button').forEach(function(x){ x.setAttribute('aria-selected', x.dataset.tab === TAB); }); pintar(); window.scrollTo(0, 0); }
  else if (t.dataset.nedit) { var n = llista('notes').filter(function(x){ return x.id === t.dataset.nedit; })[0]; if (n) formNota(n); }
  else if (t.dataset.pdf) resumPdf();
});

/* =================== MAPA DE LA RUTA (pestanya pròpia) =================== */
/* MapLibre + OpenFreeMap: mapa vectorial gratuït, sense clau ni compte */
var MLV = 'https://unpkg.com/maplibre-gl@4.7.1/dist/';
function carregarMapLibre(){ if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (!document.querySelector('link[data-ml]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = MLV + 'maplibre-gl.css'; l.dataset.ml = 1; document.head.appendChild(l); }
  return new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = MLV + 'maplibre-gl.js'; s.onload = function(){ ok(window.maplibregl); }; s.onerror = function(){ ko(new Error('No s’ha pogut carregar el mapa.')); }; document.head.appendChild(s); }); }
var GEO = (function(){ try { return JSON.parse(localStorage.getItem('vw-geo2') || '{}'); } catch (e) { return {}; } })(), GEOQ = Promise.resolve();
/* tots els llocs possibles amb aquest nom (n'hi pot haver més d'un: «Ha Long» també és un poble de Sud-àfrica) */
function geocodifica(q){ q = String(q || '').trim(); if (!q) return Promise.resolve([]); var k = q.toLowerCase();
  if (k in GEO) return Promise.resolve(GEO[k]);
  // OpenStreetMap (Nominatim) demana com a màxim una consulta per segon: van en fila
  var p = GEOQ.then(function(){ return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=ca&q=' + encodeURIComponent(q)).then(function(r){ return r.json(); }); })
    .then(function(j){ var v = (j || []).map(function(x){ return [+x.lat, +x.lon]; }); GEO[k] = v; try { localStorage.setItem('vw-geo2', JSON.stringify(GEO)); } catch (e) { } return v; })
    .catch(function(){ return []; });
  GEOQ = p.then(function(){ return new Promise(function(ok){ setTimeout(ok, 1100); }); }); return p; }
function geocodificaAdreca(adr, ref){ return geocodifica(adr).then(function(C){ if (C.length) return C;
  return cercaPhoton(adr, ref ? { lat: ref[0], lon: ref[1] } : null).then(function(R){ return R.slice(0, 3).map(function(x){ return [x.lat, x.lon]; }); }).catch(function(){ return []; }); }); }
function km(a, b){ var R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn2 = (b[1] - a[1]) * r;
  var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn2 / 2) * Math.sin(dn2 / 2); return 2 * R * Math.asin(Math.sqrt(h)); }
/* de tots els candidats, el més proper a la parada anterior (si n'hi ha un de raonablement a prop) */
function triaLloc(C, ref, max){ if (!C.length) return null; if (!ref) return C[0];
  // el més conegut (Nominatim els dona per ordre d'importància) que quedi a una distància raonable
  var m = C.filter(function(x){ return km(x, ref) <= (max || 5000); })[0];
  return m || (max ? null : C[0]); }
var PALETA = ['#0E8C7A', '#E58E1A', '#8A4FD6', '#D9485F', '#2F7FD1', '#C98A0B', '#1B998B', '#B05CC8'];
/* cada parada de la ruta amb el seu color del calendari, els dies que s'hi està i les nits que s'hi dorm */
function paradesRuta(){
  var T = trams(), cols = (D.config && D.config.colors) || {}, ev = [];
  T.forEach(function(l){ ev.push({ n: l.d0, h: hm(l.h0), c: l.o }); ev.push({ n: l.d1, h: hm(l.h1) + .5, c: l.de }); });
  llista('allotjaments').forEach(function(a){ if (dn(a.entrada) != null) ev.push({ n: dn(a.entrada), h: 2000, c: a.ciutat }); });
  ev.sort(function(a, b){ return a.n - b.n || a.h - b.h; });
  var P = [];
  ev.forEach(function(e){ var c = String(e.c || '').trim(); if (!c || /aeroport|airport|aeropuerto|estació|estacion|station/i.test(c)) return;
    var u = P[P.length - 1]; if (u && u.c.toLowerCase() === c.toLowerCase()) { if (e.n != null) u.n2 = e.n; } else P.push({ c: c, n1: e.n, n2: e.n }); });
  var casa = T.length ? String(T[0].o || '').toLowerCase() : '';
  while (P.length && P[0].c.toLowerCase() === casa) P.shift();
  while (P.length && P[P.length - 1].c.toLowerCase() === casa) P.pop();
  var colDe = function(c, i){ var k = Object.keys(cols).filter(function(x){ return x.toLowerCase() === c.toLowerCase(); })[0]; return (k && cols[k]) || PALETA[i % PALETA.length]; };
  return P.map(function(p, i){
    var fi = P[i + 1] ? P[i + 1].n1 : Infinity;
    var H = llista('allotjaments').filter(function(a){ var e = dn(a.entrada); return String(a.ciutat || '').trim().toLowerCase() === p.c.toLowerCase() && e != null && dn(a.sortida) != null && e >= p.n1 && e < fi; });
    var e = H.length ? Math.min.apply(null, H.map(function(a){ return dn(a.entrada); })) : p.n1, s = H.length ? Math.max.apply(null, H.map(function(a){ return dn(a.sortida); })) : p.n2;
    var nits = H.reduce(function(a, h){ return a + Math.max(0, dn(h.sortida) - dn(h.entrada)); }, 0);
    var dies = e == null ? '' : (s == null || e === s) ? curtDia(e) : curtDia(e) + ' – ' + curtDia(s);
    return { c: p.c, i: i, col: colDe(p.c, i), e: e, s: s, nits: nits, dies: dies, estada: nits ? nits + (nits === 1 ? ' nit' : ' nits') : 'En trànsit', H: H }; });
}
function curtDia(n){ var d = dd(n); return d.getUTCDate() + ' ' + MO[d.getUTCMonth()]; }
var MAPA = null, MAPA_COL = '#1B2640';   // un sol color a tot el mapa: més net
function pintarMapa(){
  var P = paradesRuta(), h = '<div class="bar"><h2>Mapa de la ruta' + (P.length ? infoBtn('Toca un lloc per veure’l a l’itinerari' + (CREADOR ? '. Amb 📍 pots canviar on surt, si no és al lloc correcte' : '') + '. Si n’hi ha diversos molt junts, es veuen en un sol grup: toca’l per apropar-t’hi.') : '') + '</h2></div>';
  if (!P.length) return h + '<div class="empty">Quan hi hagi transports o allotjaments, aquí veuràs la ruta del viatge en un mapa.</div>';
  return h + '<div class="mapa-gran" id="mapa"><p class="hint" style="padding:16px">Carregant el mapa…</p></div>';
}
/* amb què es va d'una parada a la següent */
var MODES = { avio: { n: 'Avió', ic: '✈️' }, tren: { n: 'Tren', ic: '🚆' }, carretera: { n: 'Carretera', ic: '🚌' }, vaixell: { n: 'Vaixell', ic: '⛴️' }, cap: { n: 'Sense transport apuntat', ic: '' } };
function modeDe(tipus){ var t = String(tipus || '').toLowerCase(); return /vol|avi/.test(t) ? 'avio' : /tren/.test(t) ? 'tren' : /vaixell|ferri|ferry|barca|llanxa/.test(t) ? 'vaixell' : 'carretera'; }
function modeTram(a, b){ var A = a.c.toLowerCase(), B = b.c.toLowerCase(), T = trams();
  var l = T.filter(function(x){ return String(x.o || '').trim().toLowerCase() === A && String(x.de || '').trim().toLowerCase() === B; })[0]
    || T.filter(function(x){ return String(x.de || '').trim().toLowerCase() === B && x.d1 >= (a.e == null ? -1e9 : a.e) && x.d1 <= (b.s == null ? 1e9 : b.s); })[0];
  return l ? modeDe(l.t.tipus) : 'cap'; }
/* d'una parada del mapa a l'itinerari: a l'allotjament d'aquell lloc o, si no n'hi ha, al transport que hi arriba */
function anarParada(p){ var T = trams(), c = p.c.toLowerCase(), id = null, ig = function(x){ return String(x || '').trim().toLowerCase(); };
  if (p.H && p.H.length) id = cardId('A', p.H[0].id);
  var l = !id && (T.filter(function(x){ return ig(x.de) === c && (p.e == null || x.d1 === p.e); })[0] || T.filter(function(x){ return ig(x.o) === c && (p.s == null || x.d0 === p.s); })[0] || T.filter(function(x){ return ig(x.de) === c; })[0]);
  if (l) id = cardId('T', l.t.id, l.torn);
  if (id) anarA(id); else { TAB = 'iti'; $$('.tabs button').forEach(function(x){ x.setAttribute('aria-selected', x.dataset.tab === 'iti'); }); pintar(); } }
/* corba suau entre dues parades (com les rutes dels vols) */
function corba(a, b){ var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], k = .18;
  var cx = mx - dy * k, cy = my + dx * k, out = []; for (var t = 0; t <= 1.0001; t += .05) { var u = 1 - t; out.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]); } return out; }
function dibuixarMapa(){
  var el = $('#mapa'); if (!el) return;
  var P = paradesRuta(), viu = function(){ return $('#mapa') === el; };
  carregarMapLibre().then(function(ml){
    if (!viu()) return; el.innerHTML = '';
    if (MAPA) { try { MAPA.remove(); } catch (e) { } }
    var m = MAPA = new ml.Map({ container: el, style: 'https://tiles.openfreemap.org/styles/liberty', center: [105, 14], zoom: 3.2, attributionControl: { compact: true } });
    m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
    var plega = function(){ var at = el.querySelector('.maplibregl-ctrl-attrib'); if (at) { at.classList.remove('maplibregl-compact-show'); at.removeAttribute('open'); } };
    m.once('load', plega); m.once('idle', plega);
    var punts = window.__MAPA_PUNTS = [], grups = {};
    var icones = [];
    var refer = function(){
      var ok = P.map(function(p, i){ return punts[i] ? { p: p, ll: punts[i] } : null; }).filter(Boolean);
      var feats = [], modes = {}; icones.forEach(function(x){ x.mk.remove(); }); icones = [];
      for (var i = 1; i < ok.length; i++) { var md = modeTram(ok[i - 1].p, ok[i].p), lin = md === 'avio' ? corba(ok[i - 1].ll, ok[i].ll) : [ok[i - 1].ll, ok[i].ll];
        if (md === 'cap') continue;   // sense transport apuntat: no es dibuixa cap línia
        modes[md] = 1; feats.push({ type: 'Feature', properties: { c: MAPA_COL, m: md }, geometry: { type: 'LineString', coordinates: lin } });
        if (md !== 'cap' && km([ok[i - 1].ll[1], ok[i - 1].ll[0]], [ok[i].ll[1], ok[i].ll[0]]) > 25) {
          var mig = md === 'avio' ? lin[10] : [(lin[0][0] + lin[1][0]) / 2, (lin[0][1] + lin[1][1]) / 2], e = document.createElement('div');
          e.className = 'mk-m'; e.style.setProperty('--c', MAPA_COL); e.textContent = MODES[md].ic; e.title = MODES[md].n + ': ' + ok[i - 1].p.c + ' → ' + ok[i].p.c;
          icones.push({ mk: new ml.Marker({ element: e }).setLngLat(mig).addTo(m), a: ok[i - 1].ll, b: ok[i].ll }); } }
      endreca();
      var src = m.getSource('ruta'); if (src) src.setData({ type: 'FeatureCollection', features: feats });
      if (ok.length) { var b = new ml.LngLatBounds(); ok.forEach(function(x){ b.extend(x.ll); }); m.fitBounds(b, { padding: { top: 80, bottom: 40, left: 90, right: 90 }, maxZoom: 9, duration: 500 }); } };
    // un sol banner per ciutat: si s'hi passa dues vegades, hi surten els dos números
    var banner = function(c, ll, fix, hotel){ var k = c.toLowerCase(), G = P.filter(function(p){ return p.c.toLowerCase() === k; });
      if (grups[k]) grups[k].remove();
      // tocar la caixa porta a l'itinerari (al lloc i dia); el propietari també hi té 📍 per canviar on surt
      var d = document.createElement('div'); d.className = 'mk-ban edit' + (G.every(function(p){ return !p.nits; }) ? ' tr' : ''); d.style.setProperty('--c', MAPA_COL);
      d.title = 'Veure ' + G[0].c + ' a l’itinerari'; d.setAttribute('role', 'button'); d.tabIndex = 0;
      d.onclick = function(e){ if (e.target.closest('.mk-fix')) { e.stopPropagation(); formLloc(G[0].c, hotel); return; }
        var b = e.target.closest('[data-pi]'); anarParada(b ? P[+b.dataset.pi] : G[0]); };
      d.onkeydown = function(e){ if (e.key === 'Enter') anarParada(G[0]); };
      if (hotel) d.title = (hotel.nom || 'Allotjament') + ' · veure ' + G[0].c + ' a l’itinerari';
      d.innerHTML = '<span class="nums">' + G.map(function(p){ return '<b data-pi="' + p.i + '">' + (p.i + 1) + '</b>'; }).join('') + '</span><span>' + esc(G[0].c) +
        G.map(function(p){ return '<small data-pi="' + p.i + '">' + esc([p.dies, p.estada].filter(Boolean).join(' · ')) + '</small>'; }).join('') + '</span>' +
        (CREADOR ? '<button class="mk-fix" title="' + (fix ? '' : 'Ubicació trobada automàticament. ') + 'Canviar on surt ' + esc(hotel ? hotel.nom || 'l’allotjament' : G[0].c) + '" aria-label="Canviar on surt ' + esc(hotel ? hotel.nom || 'l’allotjament' : G[0].c) + '">📍</button>' : '');
      grups[k] = new ml.Marker({ element: d, anchor: 'bottom' }).setLngLat(ll).addTo(m); grups[k].G = G; grups[k].w = d.offsetWidth || 150; endreca(); };
    // llocs molt junts: a distància es veuen com un sol grup (amb tots els números); en apropar-s'hi se separen
    var tEnd = null, hotels = [], grupsVis = [];
    var endreca = function(){ clearTimeout(tEnd); tEnd = setTimeout(function(){
      grupsVis.forEach(function(x){ x.remove(); }); grupsVis = [];
      var B = Object.keys(grups).map(function(k){ var g = grups[k], q = m.project(g.getLngLat()); return { g: g, x: q.x, y: q.y, w: g.w || 150 }; });
      var par = B.map(function(x, i){ return i; }), arrel = function(i){ return par[i] === i ? i : (par[i] = arrel(par[i])); };
      for (var i = 0; i < B.length; i++) for (var j = i + 1; j < B.length; j++)
        if (Math.abs(B[i].x - B[j].x) < (B[i].w + B[j].w) / 2 + 6 && Math.abs(B[i].y - B[j].y) < 50) par[arrel(i)] = arrel(j);
      var comp = {}; B.forEach(function(x, i){ (comp[arrel(i)] = comp[arrel(i)] || []).push(x); });
      Object.keys(comp).forEach(function(c){ var C = comp[c];
        C.forEach(function(x){ x.g.getElement().style.visibility = C.length > 1 ? 'hidden' : ''; });
        if (C.length < 2) return;
        var S = [].concat.apply([], C.map(function(x){ return x.g.G; })).sort(function(a, b){ return a.i - b.i; });
        var noms = C.map(function(x){ return x.g.G[0].c; }).sort(function(a, b){ return a === S[0].c ? -1 : b === S[0].c ? 1 : 0; });
        var nits = S.reduce(function(a, p){ return a + p.nits; }, 0);
        var lng = C.reduce(function(a, x){ return a + x.g.getLngLat().lng; }, 0) / C.length, lat = C.reduce(function(a, x){ return a + x.g.getLngLat().lat; }, 0) / C.length;
        var d = document.createElement('div'); d.className = 'mk-ban grup'; d.setAttribute('role', 'button'); d.tabIndex = 0; d.title = 'Toca per veure’ls separats';
        d.innerHTML = '<span class="nums">' + S.map(function(p){ return '<b>' + (p.i + 1) + '</b>'; }).join('') + '</span><span>' +
          esc(noms.length > 3 ? noms.slice(0, 2).join(' · ') + ' i ' + (noms.length - 2) + ' més' : noms.join(' · ')) + '<small>' + (nits ? nits + (nits === 1 ? ' nit' : ' nits') + ' · ' : '') + 'toca per separar-los</small></span>';
        var obre = function(){ var b = new ml.LngLatBounds(); C.forEach(function(x){ b.extend(x.g.getLngLat()); });
          m.fitBounds(b, { padding: { top: 140, bottom: 70, left: 150, right: 150 }, maxZoom: 14, duration: 700 }); };
        d.onclick = obre; d.onkeydown = function(e){ if (e.key === 'Enter') obre(); };
        grupsVis.push(new ml.Marker({ element: d, anchor: 'bottom' }).setLngLat([lng, lat]).addTo(m)); });
      // icones de transport només on el tram es veu prou llarg; hotels només de prop
      icones.forEach(function(x){ var a = m.project(x.a), b = m.project(x.b); x.mk.getElement().style.display = Math.hypot(a.x - b.x, a.y - b.y) > 110 ? '' : 'none'; });
      var z = m.getZoom(); hotels.forEach(function(h){ h.getElement().style.display = z >= 8.5 ? '' : 'none'; });
    }, 40); };
    m.on('moveend', endreca);
    m.on('load', function(){
      // noms en català o en anglès (no en l'alfabet de cada país)
      (m.getStyle().layers || []).forEach(function(ly){ if (ly.type === 'symbol' && ly.layout && ly.layout['text-field']) {
        try { m.setLayoutProperty(ly.id, 'text-field', ['coalesce', ['get', 'name:ca'], ['get', 'name_en'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]); } catch (e) { } } });
      m.addSource('ruta', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      // cada mitjà de transport es dibuixa diferent: avió en arc i ratllat, tren com una via, carretera continu, vaixell a punts
      var cap = { 'line-cap': 'round', 'line-join': 'round' }, f = function(md){ return ['==', ['get', 'm'], md]; };
      m.addLayer({ id: 'ruta-vora', type: 'line', source: 'ruta', filter: ['!=', ['get', 'm'], 'cap'], layout: cap, paint: { 'line-color': '#fff', 'line-width': 8, 'line-opacity': .85 } });
      m.addLayer({ id: 'ruta-cap', type: 'line', source: 'ruta', filter: f('cap'), layout: cap, paint: { 'line-color': '#8D99A6', 'line-width': 2.5, 'line-dasharray': [1, 2.2] } });
      m.addLayer({ id: 'ruta-avio', type: 'line', source: 'ruta', filter: f('avio'), layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 3, 'line-dasharray': [3, 2] } });
      m.addLayer({ id: 'ruta-carretera', type: 'line', source: 'ruta', filter: f('carretera'), layout: cap, paint: { 'line-color': ['get', 'c'], 'line-width': 4.5 } });
      m.addLayer({ id: 'ruta-tren', type: 'line', source: 'ruta', filter: f('tren'), layout: cap, paint: { 'line-color': ['get', 'c'], 'line-width': 6 } });
      m.addLayer({ id: 'ruta-tren-t', type: 'line', source: 'ruta', filter: f('tren'), layout: { 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 2.4, 'line-dasharray': [1.2, 1.4] } });
      m.addLayer({ id: 'ruta-vaixell', type: 'line', source: 'ruta', filter: f('vaixell'), layout: cap, paint: { 'line-color': ['get', 'c'], 'line-width': 5, 'line-dasharray': [0, 1.8] } });
      // les parades, en ordre: cada nom es busca a prop de l'anterior
      var vist = {};
      P.reduce(function(cad, p, i){ return cad.then(function(){
        if (!viu()) return; var k = p.c.toLowerCase();
        if (vist[k]) { punts[i] = vist[k]; refer(); return; }
        // si l'allotjament d'aquella parada té una ubicació concreta, el banner va directament a l'hotel.
        // Ordre: 1) l'adreça de l'hotel triada al cercador  2) l'adreça de l'hotel trobada (a prop d'on toca)  3) on l'ha posat algú a mà  4) el nom del lloc
        var manual = llocDe(p.c), H = p.H.filter(function(h){ return h.adreca; });
        var desada = H.map(function(h){ var l = llocDe('@' + h.adreca); return l && { l: l, h: h }; }).filter(Boolean)[0];
        if (desada) { punts[i] = vist[k] = [desada.l.lon, desada.l.lat]; banner(p.c, punts[i], true, desada.h); refer(); return; }
        var ref = null; for (var j = i - 1; j >= 0 && !ref; j--) ref = punts[j]; ref = ref ? [ref[1], ref[0]] : null;
        var aprop = manual ? [manual.lat, manual.lon] : ref;
        return (H.length ? geocodificaAdreca(H[0].adreca, aprop) : Promise.resolve([])).then(function(C1){
          var ll = triaLloc(C1, aprop, manual ? 80 : 5000); if (ll) return { ll: ll, h: H[0] };
          if (manual) return { ll: [manual.lat, manual.lon], fix: true };
          return geocodifica(p.c).then(function(C){ var x = triaLloc(C, ref); return x && { ll: x }; }); })
          .then(function(r){ if (!r || !viu()) return; var ll = r.ll;
            punts[i] = vist[k] = [ll[1], ll[0]]; banner(p.c, punts[i], !!r.fix, r.h); refer(); }); }); }, Promise.resolve())
      .then(function(){ // els hotels, al seu lloc exacte (si l'adreça es troba prop de la ciutat)
        P.forEach(function(p, i){ if (!punts[i]) return; p.H.forEach(function(a){
          var fx = a.adreca && llocDe('@' + a.adreca);
          (fx ? Promise.resolve([[fx.lat, fx.lon]]) : a.adreca ? geocodificaAdreca(a.adreca, [punts[i][1], punts[i][0]]) : geocodifica(a.nom + ', ' + a.ciutat)).then(function(C){ var ll = triaLloc(C, [punts[i][1], punts[i][0]], fx ? 400 : 80); if (!ll || !viu() || km(ll, [punts[i][1], punts[i][0]]) < .3) return;
            var d = document.createElement('div'); d.className = 'mk-h'; d.textContent = aIcon(a.tipus); d.title = a.nom || 'Allotjament';
            var hm2 = new ml.Marker({ element: d }).setLngLat([ll[1], ll[0]]).setPopup(new ml.Popup({ offset: 14 }).setHTML('<b>' + esc(a.nom || 'Allotjament') + '</b><br>' +
              esc([a.ciutat, a.entrada && a.sortida ? curtDia(dn(a.entrada)) + ' – ' + curtDia(dn(a.sortida)) : ''].filter(Boolean).join(' · ')) +
              (a.adreca ? '<br><a target="_blank" rel="noopener" href="' + mapaUrl(a.adreca) + '">Obrir a Google Maps</a>' : ''))).addTo(m); hotels.push(hm2); endreca(); }); }); }); });
    });
  }).catch(function(e){ el.innerHTML = '<p class="hint" style="padding:16px">' + esc(e.message) + '</p>'; });
}

/* =================== UBICACIONS: cercador de llocs =================== */
/* quan s'escriu una ciutat, un poble o una adreça es proposen llocs reals (com el cercador d'un mapa).
   La ubicació triada es desa al viatge (llocs: nom → coordenades) i el mapa la fa servir tal qual. */
function llocDe(nom){ var L = (D && D.llocs) || {}; return L[String(nom || '').trim().toLowerCase()] || null; }
SERV.webLlocs = function(llista2){
  return VIATGE.canviar(function(S){ potEditarS(S); var L = S.llocs = S.llocs || {};
    (llista2 || []).slice(0, 20).forEach(function(x){ var k = String(x.clau || '').trim().toLowerCase().slice(0, 200), la = +x.lat, lo = +x.lon;
      if (!k || !(la >= -90 && la <= 90) || !(lo >= -180 && lo <= 180)) return;
      L[k] = { lat: Math.round(la * 1e5) / 1e5, lon: Math.round(lo * 1e5) / 1e5, nom: String(x.nom || '').slice(0, 160) }; });
    if (Object.keys(L).length > 600) throw new Error('Massa ubicacions desades.');
  }).then(function(){ return SV.copia(VIATGE.estat); });
};
var TIPUS_LLOC = { city: 'ciutat', town: 'poble', village: 'poble', hamlet: 'poble', island: 'illa', islet: 'illa', state: 'regió', province: 'província', region: 'regió', county: 'comarca',
  suburb: 'barri', neighbourhood: 'barri', quarter: 'barri', hotel: 'hotel', hostel: 'alberg', guest_house: 'pensió', motel: 'motel', apartment: 'apartament', resort: 'resort',
  aerodrome: 'aeroport', airport: 'aeroport', station: 'estació', bus_station: 'estació de bus', ferry_terminal: 'port', bay: 'badia', beach: 'platja', peak: 'muntanya', volcano: 'volcà',
  national_park: 'parc nacional', country: 'país', attraction: 'lloc d’interès', museum: 'museu', house: 'adreça', residential: 'carrer', primary: 'carrer', secondary: 'carrer', tertiary: 'carrer' };
function centreViatge(){ var L = (D && D.llocs) || {}, pts = Object.keys(L).filter(function(k){ return k[0] !== '@'; }).map(function(k){ return L[k]; });
  if (!pts.length && window.__MAPA_PUNTS) pts = window.__MAPA_PUNTS.filter(Boolean).map(function(p){ return { lat: p[1], lon: p[0] }; });
  if (!pts.length) return null;
  return { lat: pts.reduce(function(a, p){ return a + p.lat; }, 0) / pts.length, lon: pts.reduce(function(a, p){ return a + p.lon; }, 0) / pts.length }; }
var CERCA_CACHE = {};
function cercaPhoton(q, prop){ q = String(q || '').trim(); if (q.length < 2) return Promise.resolve([]);
  var c = prop || centreViatge(), url = 'https://photon.komoot.io/api/?limit=8&lang=en&q=' + encodeURIComponent(q) + (c ? '&lat=' + c.lat.toFixed(3) + '&lon=' + c.lon.toFixed(3) + '&zoom=5&location_bias_scale=0.3' : '');
  if (CERCA_CACHE[url]) return Promise.resolve(CERCA_CACHE[url]);
  return fetch(url).then(function(r){ return r.json(); }).then(function(j){
    var vist = {}, out = (j.features || []).filter(function(f){ var p = f.properties || {}; return p.osm_key !== 'highway' || p.type === 'house'; }).map(function(f){ var p = f.properties || {}, t = TIPUS_LLOC[p.osm_value] || '';
      var adr = [p.street ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '', p.city && p.city !== p.name ? p.city : '', p.state && p.state !== p.name && p.state !== p.city ? p.state : '', p.country && p.country !== p.name ? p.country : ''].filter(Boolean);
      return { nom: p.name || adr[0] || q, sub: [t].concat(adr).filter(Boolean).join(', '), adreca: [p.name].concat(adr).filter(Boolean).join(', '), ciutat: p.city || p.county || '',
        etiqueta: [p.name].concat(adr.slice(-2)).filter(Boolean).join(', '), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] }; })
      .filter(function(x){ var k = x.adreca + '|' + Math.round(x.lat * 100) + Math.round(x.lon * 100); if (vist[k]) return false; vist[k] = 1; return true; });
    CERCA_CACHE[url] = out; return out; }); }
/* llista de propostes sota un camp. mode 'ciutat' (el camp queda amb el nom) o 'adreca' (queda l'adreça sencera) */
function cercadorLloc(inp, mode, onTria){
  if (!inp || inp.dataset.cerca) return; inp.dataset.cerca = 1; inp.removeAttribute('list'); inp.setAttribute('autocomplete', 'off');
  var caixa = document.createElement('div'); caixa.className = 'sug'; caixa.hidden = true; caixa.setAttribute('role', 'listbox');
  var marca = document.createElement('small'); marca.className = 'loc-ok'; marca.hidden = true;
  inp.insertAdjacentElement('afterend', caixa); caixa.insertAdjacentElement('afterend', marca);
  var t = null, sel = -1, items = [], ultim = '';
  var posaMarca = function(){ var ll = inp._ll; marca.hidden = !ll; if (ll) marca.textContent = '📍 ' + (ll.nom || 'Ubicació triada'); };
  if (mode === 'ciutat' && inp.value && llocDe(inp.value)) { inp._ll = llocDe(inp.value); posaMarca(); }
  var pinta = function(){
    caixa.hidden = !items.length;
    caixa.innerHTML = items.map(function(x, i){ return '<button type="button" role="option" class="sug-i' + (i === sel ? ' act' : '') + '" data-i="' + i + '"><b>' + esc(x.nom) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join(''); };
  var tria = function(x){
    inp.value = mode === 'adreca' ? x.adreca : x.nom; inp._ll = x.lat != null ? { lat: x.lat, lon: x.lon, nom: x.etiqueta || x.sub } : llocDe(x.nom);
    items = []; pinta(); posaMarca(); ultim = inp.value; if (onTria) onTria(x); };
  inp.addEventListener('input', function(){
    if (inp.value === ultim) return; ultim = inp.value; inp._ll = null; posaMarca(); clearTimeout(t); sel = -1;
    var q = inp.value.trim(); if (q.length < 2) { items = []; pinta(); return; }
    var ja = mode === 'ciutat' ? ciutatsUsades().filter(function(c){ return c.toLowerCase().indexOf(q.toLowerCase()) === 0 && c.toLowerCase() !== q.toLowerCase(); }).slice(0, 3)
      .map(function(c){ var l = llocDe(c); return { nom: c, sub: 'Ja és al viatge' + (l && l.nom ? ' · ' + l.nom : ''), lat: l ? l.lat : null, lon: l ? l.lon : null, etiqueta: l && l.nom }; }) : [];
    items = ja; pinta();
    t = setTimeout(function(){ cercaPhoton(q).then(function(R){ if (inp.value.trim() !== q) return; items = ja.concat(R).slice(0, 8); pinta(); }).catch(function(){}); }, 280); });
  inp.addEventListener('keydown', function(e){ if (caixa.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; pinta(); }
    else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); tria(items[sel]); } else if (e.key === 'Escape') { e.stopPropagation(); items = []; pinta(); } });
  caixa.addEventListener('mousedown', function(e){ e.preventDefault(); });
  caixa.addEventListener('click', function(e){ var b = e.target.closest('[data-i]'); if (b) tria(items[+b.dataset.i]); });
  inp.addEventListener('blur', function(){ setTimeout(function(){ items = []; pinta(); }, 150); });
}
/* al formulari de transports i allotjaments: ciutats i adreça amb cercador; en desar, també es desen les ubicacions */
var formulariAnt2 = formulari;
formulari = function(k, o){
  var r = formulariAnt2(k, o); if (String(k).indexOf('dia:') === 0) return r;
  ['f_origen', 'f_desti', 't_origen', 't_desti', 'f_ciutat'].forEach(function(id){ cercadorLloc($('#' + id), 'ciutat'); });
  cercadorLloc($('#f_adreca'), 'adreca', function(x){ var c = $('#f_ciutat'); if (c && !c.value.trim() && x.ciutat) { c.value = x.ciutat; c.dispatchEvent(new Event('input')); } });
  var sv = $('#save'); if (sv) { var desarOrig = sv.onclick;
    sv.onclick = function(){ var b = this, L = [];
      ['f_origen', 'f_desti', 't_origen', 't_desti', 'f_ciutat', 'f_adreca'].forEach(function(id){ var e = $('#' + id); if (!e || !e._ll || !e.value.trim()) return;
        var cl = (id === 'f_adreca' ? '@' : '') + e.value.trim().toLowerCase(), v = llocDe(cl);
        if (!v || v.lat !== e._ll.lat || v.lon !== e._ll.lon) L.push({ clau: cl, lat: e._ll.lat, lon: e._ll.lon, nom: e._ll.nom }); });
      if (!L.length || !potEditar()) return desarOrig.call(b);
      b.disabled = true; SENSE_PREVIS++; call('webLlocs', L).then(function(d){ D = d; VER = JSON.stringify(d); }).catch(function(){}).then(function(){ SENSE_PREVIS--; b.disabled = false; desarOrig.call(b); }); }; }
  return r;
};
/* al mapa: tocar un lloc per dir on és de veritat */
function formLloc(nom, hotel){
  var clau = hotel ? '@' + hotel.adreca : nom, ara = llocDe(clau), P = paradesRuta(), i = P.map(function(p){ return p.c.toLowerCase(); }).indexOf(nom.toLowerCase()), pts = window.__MAPA_PUNTS || [];
  var veí = null; for (var j = i - 1; j >= 0 && !veí; j--) veí = pts[j]; for (j = i + 1; j < pts.length && !veí; j++) veí = pts[j];
  obrirFull('On és ' + (hotel ? hotel.nom || 'l’allotjament' : nom) + '?', '<section><p class="hint" style="margin-top:0">' + (hotel ? 'A ' + esc(nom) + ' el mapa marca directament l’allotjament. ' : '') + (ara ? 'Ara surt a <b>' + esc(ara.nom || nom) + '</b>.' : 'Ara el mapa l’ha col·locat automàticament.') + ' Busca el lloc correcte i toca’l.</p>' +
    '<label class="f full"><span>' + (hotel ? 'Adreça o nom de l’allotjament' : 'Ciutat, poble, illa o adreça') + '</span><input id="l_q" value="' + esc(hotel ? hotel.adreca : nom) + '" autocomplete="off"></label><div class="sug sug-fix" id="l_res"><p class="hint">Buscant…</p></div></section>',
    '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button>');
  var t = null, R = [], prop = veí ? { lat: veí[1], lon: veí[0] } : null;
  var busca = function(){ var q = $('#l_q').value.trim(); if (q.length < 2) { $('#l_res').innerHTML = ''; return; }
    cercaPhoton(q, prop).then(function(x){ if (!$('#l_q') || $('#l_q').value.trim() !== q) return; R = x;
      $('#l_res').innerHTML = R.length ? R.map(function(x, i){ return '<button type="button" class="sug-i" data-li="' + i + '"><b>' + esc(x.nom) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join('') : '<p class="hint">No s’ha trobat res. Prova amb un altre nom o afegeix-hi el país.</p>'; })
      .catch(function(){ if ($('#l_res')) $('#l_res').innerHTML = '<p class="hint">No s’ha pogut buscar. Comprova la connexió.</p>'; }); };
  $('#l_q').oninput = function(){ clearTimeout(t); t = setTimeout(busca, 280); };
  $('#l_res').onclick = function(e){ var b = e.target.closest('[data-li]'); if (!b) return; var x = R[+b.dataset.li];
    desarAmb(call('webLlocs', [{ clau: clau, lat: x.lat, lon: x.lon, nom: x.etiqueta || x.sub }]), nom + ': ubicació desada').catch(function(){}); };
  busca(); setTimeout(function(){ var q = $('#l_q'); if (q) { q.focus(); q.select(); } }, 30);
}

/* =================== RESUM EN PDF =================== */
function estatRes(o){ var R = o.reserves || [], fets = 0, parts = 0, falta = 0; if (alComptat(o)) return { fets: 0, parts: 0, falta: 0, comptat: true };
  R.forEach(function(r){ var q = quota(o, r); partics(r).forEach(function(m){ parts++; if (m === r.pagador || r.estats[m] === 'pagat') fets++; else falta += q; }); });
  return { fets: fets, parts: parts, falta: falta, pagada: R.length && R.every(function(r){ return r.pagada; }) }; }
function resumPdf(){
  var c = D.config || {}, r = rang(), T = trams(), M = membres(), nM = M.length || 1, C = comptes(), G = despesesDia();
  var totDia = G.reduce(function(a, g){ return a + (+g.eur || 0); }, 0), total = C.total + totDia;
  var consum = {}, sal = saldosDesp(); M.forEach(function(m){ consum[m] = 0; });
  G.forEach(function(g){ var n = (g.entre || []).length; if (n) g.entre.forEach(function(m){ if (m in consum) consum[m] += partEur(g, m); }); });
  var h = '<div class="inf-cap"><div><h1>' + esc(c.nom || 'Viatge') + '</h1><p class="sub">' + (r ? esc(fdL(r[0]) + ' – ' + fdL(r[1]) + ' ' + dd(r[1]).getUTCFullYear() + ' · ' + (r[1] - r[0] + 1) + ' dies') + '<br>' : '') +
    esc(M.length + ' persones: ' + M.join(', ')) + '</p></div><p class="inf-data">Resum del ' + esc(fdL(dn(SV.avui()))) + '</p></div>';
  var R0 = ruta(); if (R0.length) h += '<p class="inf-ruta"><b>Ruta:</b> ' + esc(R0.join(' → ')) + '</p>';
  h += '<div class="inf-caixes"><div><small>Total del viatge</small><b>' + eur(total) + '</b><span>' + eur(total / nM) + ' per persona</span></div>' +
    '<div class="c-res"><small>Allotjaments i transports</small><b>' + eur(C.total) + '</b><span>' + eur(C.total / nM) + ' per persona</span></div>' +
    '<div class="c-dia"><small>Activitats i altres despeses</small><b>' + eur(totDia) + '</b><span>' + eur(totDia / nM) + ' per persona</span></div></div>';
  // per persona
  h += '<h2>Per persona</h2><table><thead><tr><th>Persona</th><th class="n">Allotjaments i transports</th><th class="n">Altres despeses</th><th class="n">Total</th><th class="n">Reserves: pendent</th><th class="n">Altres: saldo</th></tr></thead><tbody>' +
    M.map(function(m){ var p = C.per[m], bal = p.li_deuen - p.deu, sd = Math.round((sal[m] || 0) * 100) / 100;
      var sg = function(v){ return Math.abs(v) < .01 ? '<span class="z">en paus</span>' : (v > 0 ? '+' : '−') + eur(Math.abs(v)); };
      return '<tr><td><b>' + esc(m) + '</b></td><td class="n">' + eur(p.part) + '</td><td class="n">' + eur(consum[m]) + '</td><td class="n"><b>' + eur(p.part + consum[m]) + '</b></td><td class="n">' + sg(bal) + '</td><td class="n">' + sg(sd) + '</td></tr>'; }).join('') +
    '</tbody></table><p class="inf-nota">+ vol dir que li han de tornar diners; − que n’ha de tornar.</p>';
  // qui ha de tornar a qui
  var tr = transferencies(sal);
  if (C.deutes.length || tr.length) {
    h += '<h2>Qui ha de tornar diners a qui</h2><div class="inf-2">';
    h += '<div><h3>Parts de les reserves</h3>' + (C.deutes.length ? '<ul>' + C.deutes.map(function(d){ return '<li>' + esc(d.de) + ' → ' + esc(d.a) + ': <b>' + eur(d.q) + '</b></li>'; }).join('') + '</ul>' : '<p>Tot pagat.</p>') + '</div>';
    h += '<div><h3>Activitats i altres despeses</h3>' + (tr.length ? '<ul>' + tr.map(function(t){ return '<li>' + esc(t.de) + ' → ' + esc(t.a) + ': <b>' + eur(t.q) + '</b></li>'; }).join('') + '</ul>' : '<p>Tothom en paus.</p>') + '</div></div>'; }
  // itinerari
  var dies = {}; var afegeix = function(n, hh, t){ if (n == null) return; (dies[n] = dies[n] || []).push({ h: hh, t: t }); };
  T.forEach(function(l){ afegeix(l.d0, hm(l.h0), '<b>' + esc((l.h0 ? l.h0 + ' ' : '') + tIcon(l.t.tipus) + ' ' + l.o + ' → ' + l.de) + '</b> ' + esc([l.t.companyia, l.num, l.h1 ? 'arriba ' + (l.d1 > l.d0 ? fdC(l.d1) + ' ' : '') + l.h1 : '', locs(l.t) ? 'loc. ' + locs(l.t) : ''].filter(Boolean).join(' · '))); });
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), x = dn(a.sortida);
    afegeix(e, 1200, '<b>' + aIcon(a.tipus) + ' ' + esc(a.nom || 'Allotjament') + '</b> ' + esc([a.ciutat, x != null && e != null ? (x - e) + ' nits, fins ' + fdC(x) : '', a.adreca, locs(a) ? 'loc. ' + locs(a) : ''].filter(Boolean).join(' · '))); });
  llista('activitats').forEach(function(x){ afegeix(dn(x.data), hm(x.hora), '<b>' + esc((x.hora ? x.hora + ' ' : '') + '🎟️ ' + (x.nom || 'Activitat')) + '</b> ' + esc([x.tipus, x.ciutat, x.puntTrobada].filter(Boolean).join(' · '))); });
  var nd = Object.keys(dies);
  if (nd.length) { h += '<h2>Itinerari</h2>';
    nd.map(Number).sort(function(a, b){ return a - b; }).forEach(function(n){ var d = infoDia(n, T);
      h += '<div class="inf-dia"><h3>' + esc(dataLlarga(n)) + (d.titol ? ' <span>· ' + esc(d.titol) + '</span>' : '') + '</h3><ul>' + dies[n].sort(function(a, b){ return a.h - b.h; }).map(function(x){ return '<li>' + x.t + '</li>'; }).join('') + '</ul></div>'; }); }
  // reserves
  var RES = ['allotjaments', 'transports', 'activitats'].reduce(function(a, k){ return a.concat(llista(k).map(function(o){ return { k: k, o: o }; })); }, [])
    .sort(function(a, b){ return (dataItem(a.k, a.o) || 9e9) - (dataItem(b.k, b.o) || 9e9); });
  if (RES.length) {
    h += '<h2 class="h-res">Allotjaments i transports</h2><table><thead><tr><th>Reserva</th><th>Data</th><th>Ha pagat</th><th class="n">Import</th><th class="n">Per persona</th><th>Estat</th></tr></thead><tbody>' +
      RES.map(function(x){ var o = x.o, tot = totalItem(o), E = estatRes(o), P = {}; (o.reserves || []).forEach(function(rr){ partics(rr).forEach(function(m){ P[m] = 1; }); }); var n = Object.keys(P).length;
        var pag = (o.reserves || []).map(function(rr){ return rr.pagador; }).filter(Boolean).filter(function(v, i, a){ return a.indexOf(v) === i; });
        var nom = x.k === 'transports' ? tIcon(o.tipus) + ' ' + (o.origen || '') + ' → ' + (o.desti || '') : x.k === 'allotjaments' ? aIcon(o.tipus) + ' ' + (o.nom || 'Allotjament') + (o.ciutat ? ', ' + o.ciutat : '') : '🎟️ ' + (o.nom || 'Activitat');
        var dt = dataItem(x.k, o);
        return '<tr><td>' + esc(nom) + '</td><td>' + esc(dt ? fdC(dt) : '') + '</td><td>' + esc(pag.join(', ')) + '</td><td class="n">' + (tot ? eur(tot) : '—') + '</td><td class="n">' + (tot && n ? eur(tot / n) : '—') + '</td><td>' +
          (!E.parts ? '—' : E.fets === E.parts ? '<span class="ok">Tothom ha pagat</span>' : E.fets + ' de ' + E.parts + ' han pagat') + '</td></tr>'; }).join('') +
      '<tr class="tot"><td colspan="3">Total</td><td class="n">' + eur(C.total) + '</td><td class="n">' + eur(C.total / nM) + '</td><td></td></tr></tbody></table>'; }
  // altres despeses
  if (G.length) {
    var mon = monedaBase();
    h += '<h2 class="h-dia">Activitats i altres despeses</h2><table><thead><tr><th>Data</th><th>Despesa</th><th>Ha pagat</th><th>Entre</th><th class="n">Import</th></tr></thead><tbody>' +
      G.slice().sort(function(a, b){ return (a.data || '').localeCompare(b.data || ''); }).map(function(g){
        return '<tr><td>' + esc(fdC(dn(g.data))) + '</td><td>' + esc(subDe(g).ic + ' ' + g.concepte) + '</td><td>' + esc(g.pagador) + '</td><td>' + esc(g.entre.length === M.length ? 'tothom' : g.entre.join(', ')) + '</td><td class="n">' + eur(g.eur) +
          (g.moneda !== mon ? '<br><small>' + esc(eur2(g.quant) + ' ' + g.moneda) + '</small>' : '') + '</td></tr>'; }).join('') +
      '<tr class="tot"><td colspan="4">Total</td><td class="n">' + eur(totDia) + '</td></tr></tbody></table>'; }
  h += '<p class="peu">Generat des de l’organitzador de viatges · ' + esc(location.href.split('#')[0].replace(/\?.*$/, '')) + '</p>';
  var inf = $('#informe'); if (!inf) { inf = document.createElement('div'); inf.id = 'informe'; document.body.appendChild(inf); }
  inf.innerHTML = h; document.body.classList.add('imprimint');
  var titol = document.title; document.title = (c.nom || 'Viatge') + ' - resum';
  var fi = function(){ document.body.classList.remove('imprimint'); document.title = titol; window.removeEventListener('afterprint', fi); };
  window.addEventListener('afterprint', fi);
  setTimeout(function(){ window.print(); setTimeout(fi, 1500); }, 80);
}

/* =================== BOTONS D'INFORMACIÓ =================== */
/* els textos explicatius no ocupen espai: queden dins d'un botó «i» petit al costat del títol, i només es veuen si es toca */
var INFOS = [];
function infoBtn(html){ INFOS.push(html); return '<button type="button" class="ibtn" data-info="' + (INFOS.length - 1) + '" aria-label="Més informació" aria-expanded="false">i</button>'; }
function infoitza(arrel){
  if (!arrel) return;
  $$('p.hint', arrel).forEach(function(p){
    if (p.id || p.dataset.noinfo || p.closest('#informe') || p.textContent.trim().length < 40) return;
    var prev = p.previousElementSibling, h = null;
    if (prev && /^H[23]$/.test(prev.tagName)) h = prev;
    else if (prev && prev.classList.contains('bar')) h = prev.querySelector('h2');
    else if (p.classList.contains('expl')) { var box = p.closest('.panel, section, .sheet'); h = box && box.querySelector('h2, h3'); }
    else if (p.closest('.sheet section')) h = p.closest('section').querySelector('h3');
    if (!h) return;
    var ja = h.querySelector('.ibtn');
    if (ja) INFOS[+ja.dataset.info] += '<br><br>' + p.innerHTML; else h.insertAdjacentHTML('beforeend', ' ' + infoBtn(p.innerHTML));
    p.remove(); });
}
/* ajudes per als títols de tota la web (s'afegeixen soles al costat de cada títol) */
var AJUDES = {
  'Calendari': 'Cada setmana és una fila. Les barres són els allotjaments i els transports, i el color de cada dia és la ciutat on sou. Toca qualsevol cosa per anar-la a veure a l’itinerari. Amb − i + canvies la mida; a «Personalitzat» tries què es veu.',
  'Despeses': 'Totes les despeses del viatge, separades per apartats: menjar, taxis, entrades, compres…, allotjaments i transports. Només surten els apartats que tenen alguna cosa.<br><br>Cada despesa es paga d’una de dues maneres:<br><b>💳 Amb comprovant</b>: cadascú paga la seva part a qui ho ha pagat i adjunta el comprovant (per defecte, als allotjaments i transports).<br><b>🧮 Al comptat</b>: ho paga un i es fan comptes al final del viatge (per defecte, a la resta). A <b>⚖️ Comptes</b> hi ha qui ha de tornar diners a qui.',
  'Resum econòmic': 'Quant costa el viatge per persona i en què se’n van els diners. «p.p.» vol dir per persona. Amb «Descarregar en Excel» tens un full de càlcul amb tot el detall (resum, reserves, pagaments de cadascú, altres despeses, despesa per dia, itinerari i notes) per mirar-lo o enviar-lo.',
  'Cost real de cada persona': 'No tothom paga el mateix: cadascú paga la seva part de les reserves on va i de les despeses on entra. Aquí veus el que li costa el viatge a cada persona, de més a menys, amb els colors de cada tipus de despesa. Toca una persona per veure-ho en detall a dalt.',
  'Despesa per dia i persona': 'Quant gasta cada persona cada dia. L’allotjament es reparteix entre les nits i els transports compten el dia que surten (amb «Sense transports» els amagues, perquè els vols fan pujar molt la barra). Toca un dia per veure’n el detall.',
  'Balanç de cada persona': 'Només les reserves (allotjaments i transports). En verd, qui ha avançat diners i encara n’ha de cobrar; en vermell, qui encara ha de pagar la seva part.',
  'Cost per nit i persona a cada lloc': 'El preu de l’allotjament dividit entre les nits i les persones que hi dormen. Va bé per veure quins llocs han sortit més cars.',
  'Import de les activitats': 'El preu per persona de cada activitat reservada.',
  'Qui ha de tornar diners a qui': 'Els mínims pagaments perquè tothom quedi en paus amb les activitats i altres despeses. Es marquen com a fets a la pestanya Despeses, amb «Marcar com a tornat».',
  'Saldo de cadascú': 'Comptant les activitats i altres despeses: <b>+</b> vol dir que aquesta persona ha pagat més del que li tocava (li han de tornar diners) i <b>−</b> que n’ha pagat menys (n’ha de tornar).',
  'Notes i documents': 'Informació útil per a tothom: l’assegurança, telèfons, adreces, enllaços… Hi pots adjuntar PDF o fotos. Tot es desa xifrat amb la contrasenya del viatge.',
  'Pagament': 'Qui ha pagat la reserva i quant ha costat. <b>Amb comprovant</b>: després, cadascú li torna la seva part i adjunta el comprovant. <b>Al comptat</b>: no cal tornar-li ara; entra als comptes del final (⚖️ Comptes, a Despeses). Si l’han pagat persones diferents, pots afegir-hi més d’una reserva.',
  'Com es paga': '<b>Al comptat</b>: ho paga un i es fan comptes al final del viatge (⚖️ Comptes, a Despeses). <b>Amb comprovant</b>: cadascú paga la seva part a qui ho ha pagat i ho marca adjuntant el comprovant.',
  'Arxius': 'Bitllets, confirmacions, factures… en PDF o foto. Es desen xifrats i tothom del viatge els pot obrir.',
  'Tornada': 'Si el bitllet inclou la tornada, posa-la aquí i sortirà també al calendari, a l’itinerari i al mapa.',
  'Habitacions i llits': 'Opcional: quantes habitacions hi ha i de quin tipus, per saber com us repartiu.',
  'Entre qui es reparteix': 'Toca els noms per treure o posar gent. Amb «A parts iguals» l’import es divideix igual entre els marcats; amb «Imports concrets» poses quant li toca a cadascú (per exemple, si cadascú ha menjat una cosa diferent).',
  'A qui': 'Apunta els diners que una persona torna a una altra. Els saldos es tornen a calcular sols.',
  'Comprovant': 'Opcional. Una captura del bizum o de la transferència, per tenir-ho apuntat. Es desa xifrada.',
  'Tiquet o factura': 'Opcional. Una foto del tiquet o un PDF, per si algú ho vol comprovar. Es desa xifrat.',
  'Allotjaments': 'Sota cada reserva hi ha qui hi va. En taronja, qui encara ha de pagar la seva part: toca el nom per pujar el comprovant. En verd amb ✓, qui ja l’ha pagat: amb el clip veus el comprovant.',
  'Transports': 'Sota cada reserva hi ha qui hi va. En taronja, qui encara ha de pagar la seva part: toca el nom per pujar el comprovant. En verd amb ✓, qui ja l’ha pagat: amb el clip veus el comprovant.',
  'Despeses apuntades': 'De la més nova a la més antiga. Toca’n una per editar-la, eliminar-la o veure’n el tiquet (📎).',
  'Comprovant del pagament': 'Una captura del bizum o de la transferència. Es desa xifrada i només la veu la gent del viatge.'
};
function ajudesTitols(arrel){
  $$('h2, h3', arrel).forEach(function(h){ if (h.querySelector('.ibtn') || h.closest('#informe')) return;
    var n = Array.prototype.filter.call(h.childNodes, function(x){ return x.textContent.trim(); })[0]; if (!n) return;
    var t = n.textContent.replace(/[^\wÀ-ÿ’' ·-]/g, '').replace(/\s+/g, ' ').trim();
    var k = AJUDES[t] ? t : null; if (!k) return;
    if (k) h.insertAdjacentHTML('beforeend', ' ' + infoBtn(AJUDES[k])); });
}
var IPOP = null;
function tancaInfo(){ if (IPOP) { IPOP.remove(); IPOP = null; } $$('.ibtn[aria-expanded="true"]').forEach(function(b){ b.setAttribute('aria-expanded', 'false'); }); }
document.addEventListener('click', function(e){
  var b = e.target.closest('.ibtn');
  if (!b) { if (IPOP && !e.target.closest('.ipop')) tancaInfo(); return; }
  e.preventDefault(); e.stopPropagation();
  var obert = b.getAttribute('aria-expanded') === 'true'; tancaInfo(); if (obert) return;
  var r = b.getBoundingClientRect(), d = document.createElement('div'); d.className = 'ipop'; d.setAttribute('role', 'tooltip'); d.innerHTML = INFOS[+b.dataset.info] || '';
  document.body.appendChild(d); var w = Math.min(320, window.innerWidth - 24); d.style.maxWidth = w + 'px';
  var x = Math.max(12, Math.min(r.left + r.width / 2 - d.offsetWidth / 2, window.innerWidth - d.offsetWidth - 12));
  d.style.left = (x + window.scrollX) + 'px'; d.style.top = (r.bottom + window.scrollY + 8) + 'px';
  d.style.setProperty('--fx', (r.left + r.width / 2 - x) + 'px');
  if (b.closest('.sheet')) d.style.zIndex = 70;
  b.setAttribute('aria-expanded', 'true'); IPOP = d; }, true);
document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && IPOP) tancaInfo(); });
window.addEventListener('scroll', function(){ if (IPOP) tancaInfo(); }, true);
['#main', '#modal'].forEach(function(sel){ var el = $(sel); if (!el) return;
  new MutationObserver(function(){ tancaInfo(); infoitza(el); ajudesTitols(el); }).observe(el, { childList: true }); });

/* el desplegable de «Personalitzat» del calendari es tanca en tocar fora */
document.addEventListener('click', function(e){
  if (typeof VOBERT === 'undefined' || !VOBERT || e.target.closest('.vdrop,[data-cmode]')) return;
  VOBERT = false; var v = $('.vdrop'); if (v) v.remove(); var pb = $('[data-cmode="pers"]'); if (pb) pb.setAttribute('aria-expanded', 'false'); });

/* =================== DESCARREGAR EN EXCEL =================== */
/* un llibre només per mirar: valors (cap fórmula), fulls protegits, colors, filtres i capçaleres fixes */
function carregarExcelJS(){ if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  return new Promise(function(ok, ko){ var sc = document.createElement('script'); sc.src = 'js/vendor/exceljs.min.js'; sc.onload = function(){ ok(window.ExcelJS); }; sc.onerror = function(){ ko(new Error('No s’ha pogut preparar l’Excel.')); }; document.head.appendChild(sc); }); }
function textPla(html){ var t = document.createElement('div'); t.innerHTML = html || ''; $$('.ti', t).forEach(function(x){ x.remove(); }); return t.textContent.replace(/\s+/g, ' ').trim(); }
function dataXL(n){ return n == null ? null : dd(n); }
function argb(hex){ return 'FF' + String(hex || '#000000').replace('#', '').toUpperCase(); }
function descarregarExcel(boto){
  var txt = boto ? boto.innerHTML : ''; if (boto) { boto.disabled = true; var lt = boto.querySelector('.lt'); if (lt) lt.textContent = 'Preparant '; }
  carregarExcelJS().then(function(XL){ return ferExcel(XL); }).then(function(r){
    var url = URL.createObjectURL(new Blob([r.buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    var a = document.createElement('a'); a.href = url; a.download = r.nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
    toast('Excel descarregat'); })
    .catch(function(e){ toast('No s’ha pogut fer l’Excel: ' + e.message); })
    .then(function(){ if (boto) { boto.disabled = false; boto.innerHTML = txt; } });
}
function ferExcel(XL){
  var c = D.config || {}, M = membres(), nM = M.length || 1, C = comptes(), T = trams(), G = despesesDia(), L = llista('despeses');
  var totDia = G.reduce(function(a, g){ return a + (+g.eur || 0); }, 0), total = C.total + totDia, sym = opc('moneda') || '€';
  var FMT = '#,##0.00 "' + sym + '";-#,##0.00 "' + sym + '";"—"', FMTD = 'dd/mm/yyyy', INK = 'FF1B2640', LINE = 'FFDCE3DF', ZEBRA = 'FFF6F8F7';
  var wb = new XL.Workbook(); wb.creator = 'Organitzador de viatges'; wb.created = new Date(); wb.title = c.nom || 'Viatge';
  var fulls = [];
  var full = function(nom, color){ var ws = wb.addWorksheet(nom, { properties: { tabColor: { argb: argb(color) } }, views: [{ showGridLines: false }] }); fulls.push(ws); return ws; };
  var titol = function(ws, t, sub){ ws.getCell('A1').value = t; ws.getCell('A1').font = { bold: true, size: 16, color: { argb: INK } };
    if (sub) { ws.getCell('A2').value = sub; ws.getCell('A2').font = { size: 10, color: { argb: 'FF6B7684' } }; } };
  // taula amb capçalera, files ratllades, format de cada columna i filtre
  var taula = function(ws, fila, cols, files, opt){ opt = opt || {};
    var hr = ws.getRow(fila); cols.forEach(function(col, i){ var ce = hr.getCell(i + 1); ce.value = col.t;
      ce.font = { bold: true, color: { argb: 'FFFFFFFF' } }; ce.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(opt.color || '#1B2640') } };
      ce.alignment = { vertical: 'middle', horizontal: col.n ? 'right' : 'left', wrapText: true }; });
    hr.height = 22;
    files.forEach(function(f, ri){ var row = ws.getRow(fila + 1 + ri);
      cols.forEach(function(col, i){ var ce = row.getCell(i + 1), v = f[i];
        if (v && typeof v === 'object' && !(v instanceof Date)) { ce.value = v.v === undefined ? null : v.v; if (v.fill) ce.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(v.fill) } }; if (v.color) ce.font = { color: { argb: argb(v.color) }, bold: !!v.bold }; else if (v.bold) ce.font = { bold: true }; }
        else ce.value = v === undefined || v === '' ? null : v;
        if (col.f) ce.numFmt = col.f;
        ce.alignment = { vertical: 'top', horizontal: col.n ? 'right' : (col.c ? 'center' : 'left'), wrapText: !!col.w };
        if (!ce.fill && ri % 2 === 1 && !f.tot) ce.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
        ce.border = { bottom: { style: 'thin', color: { argb: LINE } } };
        if (f.tot) { ce.font = Object.assign({}, ce.font || {}, { bold: true }); ce.border = { top: { style: 'medium', color: { argb: INK } } }; } }); });
    if (opt.filtre !== false && files.length) ws.autoFilter = { from: { row: fila, column: 1 }, to: { row: fila + files.length - (files.some(function(f){ return f.tot; }) ? 1 : 0), column: cols.length } };
    cols.forEach(function(col, i){ var cl = ws.getColumn(i + 1); cl.width = Math.max(cl.width || 0, col.a || 14); });
    return fila + files.length + 1; };
  var tot = function(arr){ arr.tot = true; return arr; };
  var periode = rang(), dates = periode ? fdL(periode[0]) + ' – ' + fdL(periode[1]) + ' ' + dd(periode[1]).getUTCFullYear() + ' · ' + (periode[1] - periode[0] + 1) + ' dies' : '';

  // ---------- 1. Resum
  var ws = full('Resum', '#1B2640');
  titol(ws, c.nom || 'Viatge', [dates, nM + ' persones: ' + M.join(', '), 'Fet el ' + fdL(dn(SV.avui())) + ' · només per consultar'].filter(Boolean).join('   ·   '));
  var r = 4;
  r = taula(ws, r, [{ t: 'Total del viatge', a: 30 }, { t: 'Import', n: 1, f: FMT, a: 16 }, { t: 'Per persona', n: 1, f: FMT, a: 16 }, { t: '% del total', n: 1, f: '0.0%', a: 12 }], [
    ['Allotjaments i transports', C.total, C.total / nM, total ? C.total / total : 0],
    ['Activitats i altres despeses', totDia, totDia / nM, total ? totDia / total : 0],
    tot(['TOTAL', total, total / nM, total ? 1 : 0])], { filtre: false });
  r += 1;
  var cats = CATS_RES.map(function(x){ return { c: x, g: 'Allotjaments i transports' }; }).concat(subsG().map(function(x){ return { c: x, g: 'Activitats i altres despeses' }; }))
    .map(function(x){ x.v = catVal(x.c); return x; }).filter(function(x){ return x.v > 0; }).sort(function(a, b){ return b.v - a.v; });
  r = taula(ws, r, [{ t: 'Categoria', a: 30 }, { t: 'Grup', a: 28 }, { t: 'Import', n: 1, f: FMT }, { t: 'Per persona', n: 1, f: FMT }, { t: '% del total', n: 1, f: '0.0%' }],
    cats.map(function(x){ return [{ v: x.c.n, fill: x.c.c, color: '#FFFFFF', bold: true }, x.g, x.v, x.v / nM, total ? x.v / total : 0]; }), { filtre: false });
  r += 1;
  var consum = {}, pagatDia = {}, sal = saldosDesp(); M.forEach(function(m){ consum[m] = 0; pagatDia[m] = 0; });
  G.forEach(function(g){ var n = (g.entre || []).length; if (n) g.entre.forEach(function(m){ if (m in consum) consum[m] += partEur(g, m); }); if (g.pagador in pagatDia) pagatDia[g.pagador] += +g.eur || 0; });
  var verd = function(v){ return Math.abs(v) < .005 ? { v: 0 } : { v: v, color: v > 0 ? '#1F7A4A' : '#B23246', bold: true }; };
  r = taula(ws, r, [{ t: 'Persona', a: 30 }, { t: 'Allotjaments i transports (la seva part)', n: 1, f: FMT, a: 22, w: 1 }, { t: 'Activitats i altres (el que li toca)', n: 1, f: FMT, a: 22, w: 1 }, { t: 'Cost total', n: 1, f: FMT, a: 16 },
    { t: 'Reserves: pendent ara (+ li deuen / − deu)', n: 1, f: FMT, a: 24, w: 1 }, { t: 'Altres: saldo (+ li deuen / − deu)', n: 1, f: FMT, a: 24, w: 1 }],
    M.map(function(m){ var p = C.per[m]; return [m, p.part, consum[m], p.part + consum[m], verd(p.li_deuen - p.deu), verd(sal[m] || 0)]; })
      .concat([tot(['TOTAL', C.total, totDia, total, null, null])]), { filtre: false });
  ws.getRow(r - 1 - M.length - 1).height = 34;

  // ---------- 2. Qui deu a qui
  ws = full('Qui deu a qui', '#2E8B57'); titol(ws, 'Qui ha de tornar diners a qui', 'Reserves: parts que encara s’han de pagar a qui va avançar la reserva. Altres despeses: mínims pagaments per quedar en paus.');
  r = taula(ws, 4, [{ t: 'Reserves: qui', a: 22 }, { t: 'A qui', a: 22 }, { t: 'Import', n: 1, f: FMT }], C.deutes.length ? C.deutes.map(function(d){ return [d.de, d.a, d.q]; }) : [['Tot pagat', '', null]], { color: '#0E8C7A', filtre: false });
  var tr = transferencies(sal);
  taula(ws, r + 1, [{ t: 'Altres despeses: qui', a: 22 }, { t: 'A qui', a: 22 }, { t: 'Import', n: 1, f: FMT }], tr.length ? tr.map(function(t){ return [t.de, t.a, t.q]; }) : [['Tothom en paus', '', null]], { color: '#D9485F', filtre: false });

  // ---------- 3. Reserves
  ws = full('Reserves', '#0E8C7A'); titol(ws, 'Allotjaments i transports', 'Una fila per reserva (si una reserva té diversos pagadors, surt una fila per a cadascun).');
  var RES = ['allotjaments', 'transports', 'activitats'].reduce(function(a, k){ return a.concat(llista(k).map(function(o){ return { k: k, o: o }; })); }, [])
    .sort(function(a, b){ return (dataItem(a.k, a.o) || 9e9) - (dataItem(b.k, b.o) || 9e9); });
  var filesR = [], totR = 0;
  RES.forEach(function(x){ var o = x.o, k = x.k;
    (o.reserves && o.reserves.length ? o.reserves : [null]).forEach(function(rr, ri){
      var P = rr ? partics(rr) : [], q = rr ? quota(o, rr) : 0, fets = 0, falta = 0;
      var cpt = alComptat(o); if (!cpt) P.forEach(function(m){ if (m === rr.pagador || rr.estats[m] === 'pagat') fets++; else falta += q; });
      var imp = rr ? num(rr.preu) : 0; totR += imp || 0;
      var tipus = k === 'transports' ? (o.tipus || 'Transport') : k === 'allotjaments' ? 'Allotjament' : 'Activitat';
      var desc = k === 'transports' ? (o.origen || '') + ' → ' + (o.desti || '') : (o.nom || '') + (o.ciutat ? ', ' + o.ciutat : '');
      var ini = k === 'transports' ? dn(o.dataSortida) : k === 'allotjaments' ? dn(o.entrada) : dn(o.data), fi = k === 'transports' ? dn(o.dataArribada) : k === 'allotjaments' ? dn(o.sortida) : null;
      var est = rr ? (cpt ? 'Al comptat: es salda als comptes del final' : textPla(etiquetaPag(rr))) : '';
      filesR.push([{ v: tipus, bold: true }, desc, k === 'transports' ? [o.companyia, o.num].filter(Boolean).join(' · ') : (o.tipus || ''), dataXL(ini), dataXL(fi),
        k === 'allotjaments' && ini != null && fi != null ? fi - ini : null, (o.tornada && o.tornada.activa) ? 'Sí' : '', o.reserves && o.reserves.length > 1 ? ri + 1 : null,
        rr ? rr.pagador || '' : '', imp || null, P.length || null, q || null, cpt ? 'Al comptat' : P.length ? fets + ' de ' + P.length : '', falta ? { v: falta, color: '#B86E00', bold: true } : null,
        { v: est, color: rr && rr.pagada ? '#1F7A4A' : '#8A5300' }, o.plataforma || '', locs(o) || '']); }); });
  taula(ws, 4, [{ t: 'Tipus', a: 14 }, { t: 'Què', a: 32 }, { t: 'Detall', a: 20 }, { t: 'Inici', f: FMTD, a: 12 }, { t: 'Fi / arribada', f: FMTD, a: 13 }, { t: 'Nits', n: 1, a: 7 }, { t: 'Anada i tornada', c: 1, a: 10, w: 1 },
    { t: 'Reserva', n: 1, a: 9 }, { t: 'Ha pagat', a: 14 }, { t: 'Import', n: 1, f: FMT }, { t: 'Persones', n: 1, a: 10 }, { t: 'Per persona', n: 1, f: FMT }, { t: 'Parts pagades', a: 13 },
    { t: 'Falta per tornar', n: 1, f: FMT, a: 15 }, { t: 'Estat de la reserva', a: 30 }, { t: 'Plataforma', a: 16 }, { t: 'Localitzador', a: 18 }],
    filesR.concat([tot(['TOTAL', '', '', null, null, null, '', null, '', totR, null, null, '', null, '', '', ''])]));
  ws.getRow(4).height = 30;

  // ---------- 4. Pagaments (qui ha pagat la seva part de cada reserva)
  ws = full('Pagaments', '#2E8B57'); titol(ws, 'Pagaments de cada reserva', 'Verd: ja ha pagat la seva part · Taronja: encara ha de pagar · Blau: va pagar la reserva · —: no hi va.');
  var filesP = [];
  RES.forEach(function(x){ var o = x.o; if (alComptat(o)) return; (o.reserves || []).forEach(function(rr, ri){ var P = partics(rr); if (!P.length) return; var q = quota(o, rr), cmp = rr.comprovants || {};
    var desc = (x.k === 'transports' ? (o.origen || '') + ' → ' + (o.desti || '') : o.nom || '') + (o.reserves.length > 1 ? ' (reserva ' + (ri + 1) + ')' : '');
    filesP.push([desc, rr.pagador || '', q || null].concat(M.map(function(m){
      if (P.indexOf(m) < 0) return { v: '—', color: '#9AA5B1' };
      if (m === rr.pagador) return { v: 'Ha pagat la reserva', fill: '#DCEBFA', color: '#1D4F8A' };
      if (rr.estats[m] === 'pagat') return { v: '✓ Pagat' + ((cmp[m] || []).length ? ' (amb comprovant)' : ''), fill: '#DDF1E5', color: '#1F7A4A', bold: true };
      return { v: 'Pendent', fill: '#FFF0D9', color: '#8A5300', bold: true }; }))); }); });
  taula(ws, 4, [{ t: 'Reserva', a: 32 }, { t: 'Ha pagat', a: 14 }, { t: 'Part de cadascú', n: 1, f: FMT, a: 14 }].concat(M.map(function(m){ return { t: m, c: 1, a: Math.max(14, m.length + 4) }; })),
    filesP.length ? filesP : [['Encara no hi ha reserves amb gent assignada', '', null]], { color: '#2E8B57' });
  ws.views = [{ state: 'frozen', xSplit: 1, ySplit: 4, showGridLines: false }];

  // ---------- 5. Altres despeses
  ws = full('Altres despeses', '#D9485F'); titol(ws, 'Activitats i altres despeses', 'Menjar, taxis, entrades, compres… i els diners que s’han tornat entre vosaltres.');
  var base = monedaBase(), filesA = L.slice().sort(function(a, b){ return (a.data || '').localeCompare(b.data || '') || (a.creat || '').localeCompare(b.creat || ''); }).map(function(g){
    var liq = g.tipus === 'liquidacio', cc = subDe(g);
    return [dataXL(dn(g.data)), liq ? { v: 'Diners tornats', color: '#1F7A4A', bold: true } : { v: cc.n, color: cc.c, bold: true }, liq ? g.pagador + ' → ' + g.entre[0] : g.concepte, g.pagador,
      liq ? g.entre[0] : (g.entre.length === M.length ? 'Tothom' : g.entre.join(', ')), liq ? null : g.entre.length, g.moneda !== base ? g.quant : null, g.moneda !== base ? g.moneda : '', g.moneda !== base ? g.canvi : null,
      +g.eur || 0, liq ? null : g.parts ? 'diferent' : (+g.eur || 0) / (g.entre.length || 1), (g.arxius || []).length ? 'Sí' : '']; });
  taula(ws, 4, [{ t: 'Data', f: FMTD, a: 12 }, { t: 'Tipus', a: 22 }, { t: 'Concepte', a: 30, w: 1 }, { t: 'Ha pagat', a: 14 }, { t: 'Entre', a: 28, w: 1 }, { t: 'Persones', n: 1, a: 10 },
    { t: 'Import original', n: 1, f: '#,##0.00', a: 14 }, { t: 'Moneda', a: 9 }, { t: 'Canvi', n: 1, f: '0.0000', a: 10 }, { t: 'Import', n: 1, f: FMT }, { t: 'Per persona', n: 1, f: FMT }, { t: 'Tiquet', c: 1, a: 8 }],
    (filesA.length ? filesA : [[null, 'Encara no n’hi ha', '', '', '', null, null, '', null, null, null, '']]).concat([tot(['TOTAL', '', '', '', '', null, null, '', null, totDia, totDia / nM, ''])]), { color: '#D9485F' });

  // ---------- 6. Altres despeses per persona
  ws = full('Altres per persona', '#D9485F'); titol(ws, 'Què li toca a cadascú de les altres despeses', 'Cada fila és una despesa i cada columna una persona. A baix: el que li toca, el que ha pagat i el saldo.');
  var filesX = G.slice().sort(function(a, b){ return (a.data || '').localeCompare(b.data || ''); }).map(function(g){ var n = g.entre.length || 1;
    return [dataXL(dn(g.data)), g.concepte, g.pagador, +g.eur || 0].concat(M.map(function(m){ return g.entre.indexOf(m) >= 0 ? partEur(g, m) : null; })); });
  var env = {}, reb = {}; M.forEach(function(m){ env[m] = 0; reb[m] = 0; });
  L.filter(function(g){ return g.tipus === 'liquidacio'; }).forEach(function(g){ if (g.pagador in env) env[g.pagador] += +g.eur || 0; if (g.entre[0] in reb) reb[g.entre[0]] += +g.eur || 0; });
  var peus = [tot(['', 'Li toca', '', totDia].concat(M.map(function(m){ return consum[m]; }))), tot(['', 'Ha pagat', '', totDia].concat(M.map(function(m){ return pagatDia[m]; }))),
    tot(['', 'Diners tornats (donats − rebuts)', '', null].concat(M.map(function(m){ return env[m] - reb[m] || null; }))), tot(['', 'Saldo (+ li deuen / − deu)', '', null].concat(M.map(function(m){ return verd(sal[m] || 0); })))];
  taula(ws, 4, [{ t: 'Data', f: FMTD, a: 12 }, { t: 'Concepte', a: 30 }, { t: 'Ha pagat', a: 14 }, { t: 'Import', n: 1, f: FMT }].concat(M.map(function(m){ return { t: m, n: 1, f: FMT, a: Math.max(12, m.length + 4) }; })),
    filesX.concat(peus), { color: '#D9485F', filtre: false });
  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 4, showGridLines: false }];

  // ---------- 7. Despesa per dia
  ws = full('Per dia', '#E58E1A'); titol(ws, 'Despesa per dia i persona', 'L’allotjament es reparteix entre les nits; els transports compten el dia que surten.');
  var DD = despesaDies('');
  taula(ws, 4, [{ t: 'Dia', f: 'ddd dd/mm/yyyy', a: 16 }, { t: 'On sou', a: 30 }, { t: 'Allotjament', n: 1, f: FMT }, { t: 'Transport', n: 1, f: FMT }, { t: 'Activitats reservades', n: 1, f: FMT, a: 16 },
    { t: 'Altres despeses', n: 1, f: FMT }, { t: 'Total per persona', n: 1, f: FMT, a: 16 }],
    DD.map(function(d){ return [dataXL(d.n), infoDia(d.n, T).titol || '', d.a || null, d.t || null, d.x || null, d.g || null, { v: d.a + d.t + d.x + d.g, bold: true }]; })
      .concat([tot(['TOTAL', '', DD.reduce(function(a, d){ return a + d.a; }, 0), DD.reduce(function(a, d){ return a + d.t; }, 0), DD.reduce(function(a, d){ return a + d.x; }, 0), DD.reduce(function(a, d){ return a + d.g; }, 0), DD.reduce(function(a, d){ return a + d.a + d.t + d.x + d.g; }, 0)])]), { color: '#E58E1A' });

  // ---------- 8. Itinerari
  ws = full('Itinerari', '#2F7FD1'); titol(ws, 'Itinerari', dates);
  var ev = [];
  T.forEach(function(l){ ev.push([l.d0, hm(l.h0), l.h0 || '', l.t.tipus || 'Transport', l.o + ' → ' + l.de, [l.t.companyia, l.num, l.h1 ? 'arriba ' + (l.d1 > l.d0 ? fdC(l.d1) + ' ' : '') + l.h1 : '', locs(l.t) ? 'loc. ' + locs(l.t) : ''].filter(Boolean).join(' · ')]); });
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), x = dn(a.sortida); if (e != null) ev.push([e, 1200, '', 'Allotjament', (a.nom || 'Allotjament') + (a.ciutat ? ', ' + a.ciutat : ''), [x != null ? (x - e) + ' nits, fins ' + fdC(x) : '', a.adreca, locs(a) ? 'reserva ' + locs(a) : ''].filter(Boolean).join(' · ')]); });
  llista('activitats').forEach(function(x){ if (dn(x.data) != null) ev.push([dn(x.data), hm(x.hora), x.hora || '', 'Activitat', x.nom || 'Activitat', [x.tipus, x.ciutat, x.puntTrobada].filter(Boolean).join(' · ')]); });
  ev.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; });
  taula(ws, 3, [{ t: 'Dia', f: 'ddd dd/mm/yyyy', a: 16 }, { t: 'Hora', a: 8 }, { t: 'Tipus', a: 14 }, { t: 'Què', a: 36, w: 1 }, { t: 'Detalls', a: 60, w: 1 }],
    ev.length ? ev.map(function(e){ return [dataXL(e[0]), e[2], { v: e[3], bold: true }, e[4], e[5]]; }) : [[null, '', '', 'Encara no hi ha res', '']], { color: '#2F7FD1' });

  // ---------- 9. Notes
  var N = llista('notes');
  if (N.length) { ws = full('Notes', '#7D8896'); titol(ws, 'Notes i documents');
    taula(ws, 3, [{ t: 'Títol', a: 28, w: 1 }, { t: 'Text', a: 80, w: 1 }, { t: 'Arxius adjunts', a: 30, w: 1 }],
      N.map(function(n){ return [{ v: n.titol, bold: true }, n.text || '', (n.arxius || []).map(function(a){ return a.nom; }).join(', ')]; }), { color: '#7D8896' }); }

  // capçaleres fixes on no n'hi ha i tots els fulls protegits (només per mirar)
  return Promise.all(fulls.map(function(w){ if (!w.views || !w.views.length || !w.views[0].state) w.views = [{ state: 'frozen', ySplit: w.name === 'Itinerari' || w.name === 'Notes' ? 3 : 4, showGridLines: false }];
    return w.protect('', { selectLockedCells: true, selectUnlockedCells: true, formatColumns: true, formatRows: true, autoFilter: true, sort: true }); }))
    .then(function(){ return wb.xlsx.writeBuffer(); })
    .then(function(buf){ return { buf: buf, nom: String(c.nom || 'Viatge').replace(/[\\/:*?"<>|]+/g, '') + ' - comptes.xlsx' }; });
}
document.addEventListener('click', function(e){ var b = e.target.closest('[data-xlsx]'); if (b && D) descarregarExcel(b); });

/* =================== DESAR MÉS DE PRESSA =================== */
/* el canvi es mostra (i el formulari es tanca) tan bon punt s'ha comprovat, mentre el servidor el desa; si fallés, es torna enrere i s'avisa */
var SENSE_PREVIS = 0, guardantPle = guardant, PREVIS = [], SALTA_TANCAR = false, tancarPle = tancar;   // PREVIS: desaments mostrats abans que contesti el servidor
/* si el formulari ja s'ha tancat en mostrar el canvi, el «tancar» del final no ha de tancar un altre formulari que s'hagi obert mentrestant */
tancar = function(){ if (SALTA_TANCAR) { SALTA_TANCAR = false; return; } tancarPle.apply(this, arguments); };
function pastillaDesant(on){ var e = $('#desant');
  if (on && !e) { e = document.createElement('div'); e.id = 'desant'; e.setAttribute('role', 'status'); e.innerHTML = '<i></i>Desant…'; document.body.appendChild(e); }
  if (!on && e) e.remove(); }
guardant = function(on){ if (on) guardantPle(true); else { guardantPle(false); pastillaDesant(false);
  var p = PREVIS.filter(function(x){ return !x.fet; })[0]; if (p) { p.fet = true; SALTA_TANCAR = true; setTimeout(function(){ SALTA_TANCAR = false; }, 0); } } };
VW.previsualitza = function(nou){ if (SENSE_PREVIS) return;
  guardantPle(false); pastillaDesant(true); PREVIS.push({ fet: false });
  D = SV.copia(nou); VER = JSON.stringify(D); var y = window.scrollY; if (OBERT) tancarPle(); pintar(); window.scrollTo(0, y); };
VW.errorDesant = function(e){ pastillaDesant(false); guardantPle(false); setTimeout(function(){ PREVIS.shift(); }, 30); toast('No s’ha pogut desar: ' + e.message);
  if (VIATGE && VIATGE.estat) { D = SV.copia(VIATGE.estat); VER = JSON.stringify(D); if (!OBERT) pintar(); } };
VW.desat = function(){ setTimeout(function(){ pastillaDesant(false); PREVIS.shift(); }, 30); };

/* =================== TIPUS D'ACTIVITATS I ALTRES DESPESES (els tria el propietari) =================== */
function menuSubtipus(){ var m = $('#fabmenu'); if (!m || !D) return; var sep = m.querySelector('.fm-sep.fm-dia:not(.fm-tsep)'); if (!sep) return;
  var L = subsG(), clau = L.map(function(c){ return c.sub + c.n + c.ic; }).join('|'); if (m.dataset.subs === clau) return; m.dataset.subs = clau;
  $$('#fabmenu button.fm-dia:not(.fm-torna)').forEach(function(b){ b.remove(); });
  sep.insertAdjacentHTML('afterend', L.map(function(c){ return '<button class="fm-dia" data-new="dia:' + esc(c.sub) + '">' + c.ic + ' ' + esc(c.n) + '</button>'; }).join('')); }
/* tipus de transport i d'allotjament del viatge (el propietari en pot afegir; per defecte, els de sempre) */
function tipusT(S){ var L = (((S || D || {}).config || {}).tipusT); return Array.isArray(L) && L.length ? L : VW.TIPUS_T_DEF; }
function tipusA(S){ var L = (((S || D || {}).config || {}).tipusA); return Array.isArray(L) && L.length ? L : VW.TIPUS_A_DEF; }
function tipusDe(L, t){ t = String(t || '').trim().toLowerCase(); return L.filter(function(x){ return x.n.toLowerCase() === t; })[0] || null; }
var tIconAnt = tIcon; tIcon = function(t){ var x = D && tipusDe(tipusT(), t); return x ? x.ic : tIconAnt(t); };
var modeDeAnt = modeDe; modeDe = function(t){ var x = D && tipusDe(tipusT(), t); return x && MODES[x.m] ? x.m : modeDeAnt(t); };
function aIcon(t){ var x = D && tipusDe(tipusA(), t); return x ? x.ic : '🏨'; }
/* les opcions del desplegable «Tipus» (si una reserva vella en té un que ja no hi és, també hi surt) */
function nomsTipus(k, actual){ var L = (k === 'A' ? tipusA() : tipusT()).map(function(x){ return x.n; });
  if (actual && !L.some(function(n){ return n.toLowerCase() === String(actual).toLowerCase(); })) L.push(actual); return L; }
var CLAUS_T = {
  subtipus: { t: 'Tipus d’activitats i altres despeses', d: 'Són els que es poden triar en apuntar un menjar, un taxi, una excursió…', ph: 'Tipus nou (p. ex. Bugaderia)',
    llista: function(){ return subsG().map(function(c){ return { k: c.sub, n: c.n, ic: c.ic }; }); },
    usos: function(S){ var u = {}; (S.despeses || []).forEach(function(g){ if (g.tipus !== 'liquidacio') { var k = SUB_VELL[g.categoria] || g.categoria; u[k] = (u[k] || 0) + 1; } }); return u; } },
  tipusT: { t: 'Tipus de transport', d: 'Surten al desplegable «Tipus» dels transports. Cada un es dibuixa al mapa segons com es mou.', ph: 'Tipus nou (p. ex. Llanxa ràpida)',
    llista: function(){ return tipusT().map(function(x){ return { k: x.n.toLowerCase(), n: x.n, ic: x.ic, m: x.m }; }); },
    usos: function(S){ var u = {}; (S.transports || []).forEach(function(o){ var k = String(o.tipus || '').trim().toLowerCase(); if (k) u[k] = (u[k] || 0) + 1; }); return u; } },
  tipusA: { t: 'Tipus d’allotjament', d: 'Surten al desplegable «Tipus» dels allotjaments, i cada un amb la seva icona al calendari, l’itinerari i el mapa.', ph: 'Tipus nou (p. ex. Ryokan)',
    llista: function(){ return tipusA().map(function(x){ return { k: x.n.toLowerCase(), n: x.n, ic: x.ic }; }); },
    usos: function(S){ var u = {}; (S.allotjaments || []).forEach(function(o){ var k = String(o.tipus || '').trim().toLowerCase(); if (k) u[k] = (u[k] || 0) + 1; }); return u; } } };
var MODES_SEL = [['carretera', '🚌 Per carretera'], ['avio', '✈️ En avió'], ['tren', '🚆 En tren'], ['vaixell', '⛴️ En vaixell']];
SERV.webTipusLlista = function(clau, L){
  var C = CLAUS_T[clau]; if (!C) throw new Error('Tipus incorrecte.');
  return VIATGE.canviar(function(S){
    if (!CREADOR) throw new Error('Només el propietari del viatge pot canviar els tipus.');
    var vist = {}, nou = (L || []).slice(0, 30).map(function(x){ var o = { n: String(x.n || '').trim().slice(0, 40), ic: String(x.ic || '').trim().slice(0, 8) || '🏷️' };
        if (clau === 'subtipus') o.sub = String(x.k || x.sub || '').replace(/[^\w-]/g, '').slice(0, 24);
        if (clau === 'tipusT') o.m = MODES[x.m] && x.m !== 'cap' ? x.m : 'carretera'; return o; })
      .filter(function(x){ var k = clau === 'subtipus' ? x.sub : x.n.toLowerCase(); if (!k || !x.n || vist[k]) return false; vist[k] = 1; return true; });
    if (!nou.length) throw new Error('Hi ha d’haver almenys un tipus.');
    var u = C.usos(S); Object.keys(u).forEach(function(k){ if (!vist[k] && (clau === 'subtipus' || C.llista().some(function(x){ return x.k === k; }))) throw new Error('No es pot treure un tipus que ja es fa servir.'); });
    S.config[clau] = nou;
  }).then(function(){ return SV.copia(VIATGE.estat); });
};
SERV.webSubtipus = function(L){ return SERV.webTipusLlista('subtipus', L.map(function(x){ return { k: x.sub, n: x.n, ic: x.ic }; })); };
function seccioTipus(sheet, clau, despres){
  var id = 'sec_' + clau; if (!CREADOR || sheet.querySelector('#' + id)) return; var C = CLAUS_T[clau];
  despres.insertAdjacentHTML('afterend', '<section id="' + id + '" class="sec-tipus"><h3>' + C.t + '</h3><p class="hint">' + C.d + ' Pots afegir-ne de nous. Els que ja es fan servir no es poden treure.</p>' +
    '<div class="pchips" data-l></div><div class="sub-nou"><button type="button" class="embtn" data-em aria-label="Triar la icona" title="Triar la icona"></button><input data-nom maxlength="40" placeholder="' + C.ph + '" aria-label="Nom del tipus nou">' +
    (clau === 'tipusT' ? '<select data-mode aria-label="Com es mou">' + MODES_SEL.map(function(m){ return '<option value="' + m[0] + '">' + m[1] + '</option>'; }).join('') + '</select>' : '') +
    '<button type="button" class="btn sec" data-add>Afegir</button></div><div class="err" data-err></div></section>');
  var sec = sheet.querySelector('#' + id), $s = function(q){ return sec.querySelector(q); };
  VW.botoEmoji($s('[data-em]'), clau === 'tipusA' ? '🏠' : clau === 'tipusT' ? '🧭' : '🏷️');
  var pinta = function(){ var u = C.usos(D);
    $s('[data-l]').innerHTML = C.llista().map(function(c){ var m = clau === 'tipusT' && c.m && c.m !== 'carretera' ? ' <small class="hint">' + MODES[c.m].n.toLowerCase() + '</small>' : '';
      return '<span class="pchip">' + c.ic + ' ' + esc(c.n) + m + (u[c.k] ? ' <small class="hint" title="Es fa servir">(' + u[c.k] + ')</small>' : ' <button type="button" class="xs" data-treu="' + esc(c.k) + '" aria-label="Treure ' + esc(c.n) + '">✕</button>') + '</span>'; }).join(''); };
  var desa = function(L){ $s('[data-err]').textContent = ''; SENSE_PREVIS++;
    return call('webTipusLlista', clau, L).then(function(d){ D = d; VER = JSON.stringify(d); pinta(); pintar(); toast('Tipus desats'); return true; })
      .catch(function(e){ $s('[data-err]').textContent = e.message; return false; }).then(function(r){ SENSE_PREVIS--; return r; }); };
  pinta();
  $s('[data-l]').onclick = function(e){ var b = e.target.closest('[data-treu]'); if (!b) return; desa(C.llista().filter(function(c){ return c.k !== b.dataset.treu; })); };
  $s('[data-add]').onclick = function(){ var inp = $s('[data-nom]'), n = inp.value.trim(); if (!n) { inp.focus(); return; }
    if (C.llista().some(function(c){ return c.n.toLowerCase() === n.toLowerCase(); })) { $s('[data-err]').textContent = 'Ja hi ha un tipus amb aquest nom.'; return; }
    var em = $s('[data-em]'), nou = { k: 'x' + Date.now().toString(36), n: n, ic: em.dataset.v }; if (clau === 'tipusT') nou.m = $s('[data-mode]').value;
    desa(C.llista().concat([nou])).then(function(ok){ if (ok) { inp.value = ''; } }); };
  $s('[data-nom]').addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); $s('[data-add]').click(); } });
}
function seccionsTipus(sheet){
  if (!CREADOR || sheet.querySelector('#sec_subtipus')) return;
  var secs = $$('section', sheet), ref = secs.filter(function(x){ var h = x.querySelector('h3'); return h && /^Plataformes/.test(h.textContent); })[0] || secs[secs.length - 1]; if (!ref) return;
  seccioTipus(sheet, 'subtipus', ref); seccioTipus(sheet, 'tipusT', sheet.querySelector('#sec_subtipus')); seccioTipus(sheet, 'tipusA', sheet.querySelector('#sec_tipusT'));
  /* la pestanya en obrir el viatge no és una opció de pagaments: va amb el calendari */
  var pest = $('#c_pest'), w = pest && pest.closest('label, .f');
  if (w) { var s2 = document.createElement('section'); s2.innerHTML = '<h3>Pestanya en obrir el viatge</h3><div class="fg"></div>'; s2.querySelector('.fg').appendChild(w); w.classList.add('full'); var sp = w.querySelector(':scope > span'); if (sp) sp.hidden = true; ref.parentNode.insertBefore(s2, ref); }
}
/* la configuració, ordenada en grups desplegables (es recorda quins tens oberts) */
var CFG_GRUPS = [
  { k: 'gen', ic: '🧳', t: 'El viatge', d: 'Nom, dates i foto de portada', s: ['Viatge', 'Foto de portada'] },
  { k: 'grup', ic: '👥', t: 'Persones del grup', d: 'Canviar noms, afegir o treure gent', s: ['Persones del grup'] },
  { k: 'pag', ic: '💶', t: 'Pagaments', d: 'Moneda, comprovants, dates de pagament i qui pot editar', s: ['Opcions del viatge'] },
  { k: 'desp', ic: '🍜', t: 'Tipus d’activitats i altres despeses', d: 'Menjar, taxis, entrades, compres…', s: ['Tipus d’activitats'] },
  { k: 'tt', ic: '✈️', t: 'Tipus de transport', d: 'Vol, bus, tren, vaixell…', s: ['Tipus de transport'] },
  { k: 'ta', ic: '🏨', t: 'Tipus d’allotjament', d: 'Hotel, hostal, apartament…', s: ['Tipus d’allotjament'] },
  { k: 'plat', ic: '🔖', t: 'Plataformes de reserva', d: 'Booking, Airbnb, 12Go… (suggeriments en apuntar reserves)', s: ['Plataformes'] },
  { k: 'cal', ic: '🎨', t: 'Calendari i pantalla', d: 'Colors de les ciutats i pestanya en obrir el viatge', s: ['Pestanya en obrir', 'Colors'] },
  { k: 'acces', ic: '🔒', t: 'Accés i seguretat', d: 'Contrasenya, mode propietari i aquest dispositiu', s: ['Contrasenya', 'Propietari', 'Aquest dispositiu'] },
  { k: 'perill', ic: '⚠️', t: 'Eliminar el viatge', d: 'Esborrar-lo per a tothom', s: ['Eliminar'], perill: 1 }];
var CFG_OBERTS = {};
function ordenarConfig(sh){
  if (sh.querySelector('.cfgg')) return;
  /* l'enllaç per compartir ja és al botó de dalt del viatge: aquí no cal */
  $$(':scope > section', sh).forEach(function(x){ var h = x.querySelector('h3'); if (h && /^Compartir/.test(h.textContent.trim())) x.remove(); });
  var secs = $$(':scope > section', sh); if (!secs.length) return;
  var cap = sh.querySelector(':scope > header'), ref = secs[0], usats = [];
  CFG_GRUPS.forEach(function(g){
    var meus = secs.filter(function(x){ var h = x.querySelector('h3'), t = h ? h.textContent.trim() : ''; return usats.indexOf(x) < 0 && g.s.some(function(p){ return t.indexOf(p) === 0; }); });
    meus.sort(function(a, b){ var ia = function(x){ var t = x.querySelector('h3').textContent.trim(); for (var i = 0; i < g.s.length; i++) if (t.indexOf(g.s[i]) === 0) return i; return 99; }; return ia(a) - ia(b); });
    if (!meus.length) return; usats = usats.concat(meus);
    var d = document.createElement('details'); d.className = 'cfgg' + (g.perill ? ' perill' : ''); d.dataset.k = g.k; if (CFG_OBERTS[g.k]) d.open = true;
    d.innerHTML = '<summary><span class="cg-ic" aria-hidden="true">' + g.ic + '</span><span class="cg-t"><b>' + esc(g.t) + '</b><small>' + esc(g.d) + '</small></span><span class="chev" aria-hidden="true">▾</span></summary><div class="cg-cos"></div>';
    var cos = d.querySelector('.cg-cos');
    meus.forEach(function(x){ if (meus.length === 1) { var h = x.querySelector('h3'); if (h) h.classList.add('cg-amaga'); } cos.appendChild(x); });
    d.addEventListener('toggle', function(){ if (d.open) CFG_OBERTS[g.k] = 1; else delete CFG_OBERTS[g.k]; });
    sh.insertBefore(d, ref.parentNode === sh ? ref : sh.querySelector(':scope > .err'));
  });
  /* el que no encaixi en cap grup, al final de tot sense desplegable */
  secs.filter(function(x){ return usats.indexOf(x) < 0; }).forEach(function(x){ sh.insertBefore(x, sh.querySelector(':scope > .err')); });
  /* si hi ha un error en desar, s'obre el grup on és el camp */
  sh.addEventListener('invalid', function(e){ var d = e.target.closest('details.cfgg'); if (d) d.open = true; }, true);
}
new MutationObserver(function(){ var sh = document.querySelector('#modal .sheet[aria-label="Configuració"]'); if (sh) { seccionsTipus(sh); ordenarConfig(sh); } else CFG_OBERTS = {}; /* en tornar a entrar, tot tancat */ }).observe($('#modal'), { childList: true, subtree: true });

/* =================== ZOOM AMB DOS DITS =================== */
/* la pàgina sencera no fa zoom (si no, també s'amplien les barres de dalt i de baix);
   al calendari, pessigar amb dos dits l'amplia o el redueix com els botons − i + */
(function(){
  // Safari de l'iPhone no fa cas de «user-scalable=no»: s'atura el gest de pessigar a mà (menys al mapa, que té el seu zoom).
  // Si la pàgina ja estava ampliada, sí que es deixa pessigar, perquè es pugui tornar a la mida normal.
  var lliure = function(e){ var vv = window.visualViewport; return (vv && vv.scale > 1.01) || (e.target && e.target.closest && e.target.closest('.maplibregl-map')); };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function(t){ document.addEventListener(t, function(e){ if (!lliure(e)) e.preventDefault(); }, { passive: false }); });
  document.addEventListener('touchmove', function(e){ if (e.touches.length > 1 && !lliure(e)) e.preventDefault(); }, { passive: false });
  var P = null, raf = 0;
  var dist = function(t){ return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); };
  document.addEventListener('touchstart', function(e){
    if (e.touches.length !== 2 || TAB !== 'cal' || !petita()) return;
    var g = e.target.closest && e.target.closest('.calgrid'); if (!g) return;
    var w = g.parentNode, r = w.getBoundingClientRect(), gr = g.getBoundingClientRect(), cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    P = { g: g, w: w, d0: dist(e.touches), z0: ZOOM || 1, px: cx - r.left + w.scrollLeft, vx: cx - r.left, py: cy - gr.top, y0: window.scrollY };
  }, { passive: true });
  document.addEventListener('touchmove', function(e){
    if (!P || e.touches.length !== 2) return; e.preventDefault();
    var z = Math.max(1, Math.min(3, P.z0 * dist(e.touches) / P.d0));
    cancelAnimationFrame(raf); raf = requestAnimationFrame(function(){ if (!P) return; ZOOM = Math.round(z * 100) / 100; var k = ZOOM / P.z0;
      P.g.style.setProperty('--esc', ZOOM); P.g.classList.toggle('ico-off', ZOOM < 2);
      P.w.scrollLeft = P.px * k - P.vx; window.scrollTo(0, P.y0 + P.py * (k - 1)); });
  }, { passive: false });
  var fi = function(e){ if (!P || (e.touches && e.touches.length >= 2)) return; P = null; cancelAnimationFrame(raf); try { empaquetar(); } catch (x) { } };
  document.addEventListener('touchend', fi, { passive: true }); document.addEventListener('touchcancel', fi, { passive: true });
})();

/* triar apartat a Despeses */
document.addEventListener('click', function(e){ var b = e.target.closest('[data-dsec]'); if (!b || !D) return;
  SECC_D = b.dataset.dsec; memo('seccD', SECC_D); var y = window.scrollY; pintar(); window.scrollTo(0, Math.min(y, (($('.dsec') || {}).offsetTop || 0)));
  var sel = $('.dsec-b[aria-selected="true"]'); if (sel && sel.scrollIntoView) sel.scrollIntoView({ inline: 'nearest', block: 'nearest' }); });
/* com es paga: amb comprovant o al comptat (a les despeses del dia a dia i a les reserves) */
function modePagHtml(v, ctx){
  var O = [['comprovant', '💳', 'Amb comprovant', 'Cadascú paga la seva part a qui ho ha pagat i adjunta el comprovant'],
           ['comptat', '🧮', 'Al comptat', 'Ho paga un i es fan comptes al final del viatge, sense comprovants']];
  return '<div class="pmode" role="radiogroup" aria-label="Com es paga" data-pctx="' + ctx + '">' + O.map(function(x){
    return '<button type="button" role="radio" data-pmode="' + x[0] + '" aria-checked="' + (v === x[0]) + '"><span class="pm-ic" aria-hidden="true">' + x[1] + '</span><span class="pm-t"><b>' + x[2] + '</b><small>' + x[3] + '</small></span></button>'; }).join('') + '</div>'; }
document.addEventListener('click', function(e){ var b = e.target.closest('[data-pmode]'); if (!b) return; var g = b.closest('.pmode');
  $$('[data-pmode]', g).forEach(function(x){ x.setAttribute('aria-checked', x === b); });
  if (g.dataset.pctx === 'res' && typeof FRM !== 'undefined' && FRM) { llegirReserves(); if (b.dataset.pmode === 'comptat') FRM.o.pagament = 'comptat'; else delete FRM.o.pagament; pintarReserves(); } });
function modePagTriat(){ var b = $('#modal [data-pmode][aria-checked="true"]'); return b ? b.dataset.pmode : ''; }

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
  { sub: 'despl', n: 'Taxis i desplaçaments', c: '#C98A0B', ic: '🛺', ph: 'Grab a l’hotel, tuk-tuk, bus local…' },
  { sub: 'entrades', n: 'Activitats i entrades', c: '#8A4FD6', ic: '🎟️', ph: 'Excursió en barca, entrada al temple, classe de cuina…' },
  { sub: 'compres', n: 'Compres', c: '#2F7FD1', ic: '🛍️', ph: 'Mercat nocturn, roba, records, targeta SIM…' },
  { sub: 'altres', n: 'Altres', c: '#7D8896', ic: '💸', ph: 'Bugaderia, propines, farmàcia…' }];
var SUB_VELL = { transport: 'despl', allotjament: 'altres' };   // categories de la primera versió
function subDe(g){ var s = SUB_VELL[g.categoria] || g.categoria; return SUBS_G.filter(function(c){ return c.sub === s; })[0] || SUBS_G[SUBS_G.length - 1]; }
var CODI_BASE = { '€': 'EUR', '$': 'USD', '£': 'GBP', 'CHF': 'CHF' };
function monedaBase(S){ var o = ((S || D || {}).config || {}).opcions || {}; return CODI_BASE[o.moneda || '€'] || 'EUR'; }
function eur2(v){ v = Math.round((+v || 0) * 100) / 100; return v.toLocaleString('ca-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }

/* =================== «servidor»: despeses del dia a dia i notes =================== */
function nouIdG(S, k, p){ S.seq = S.seq || {};
  var mx = Math.max.apply(null, [S.seq[p] || 0].concat((S[k] || []).map(function(x){ return parseInt(String(x.id).slice(1), 10) || 0; })));
  S.seq[p] = mx + 1; return p + (mx + 1); }
function elementG(S, k, id){ var o = (S[k] || []).filter(function(x){ return x.id === id; })[0]; if (!o) throw new Error('Ja no existeix. Torna a carregar la pàgina.'); return o; }
SERV.webDespesa = function(o){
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
    var nou = { tipus: tipus, data: /^\d{4}-\d{2}-\d{2}$/.test(o.data || '') ? o.data : SV.avui(), concepte: String(o.concepte || '').trim().slice(0, 120),
      categoria: SUBS_G.some(function(c){ return c.sub === o.categoria; }) ? o.categoria : 'altres', ciutat: String(o.ciutat || '').trim().slice(0, 80),
      quant: q, moneda: mon, canvi: canvi, eur: Math.round(q / canvi * 100) / 100, pagador: o.pagador, entre: entre };
    if (o.id) { var v = elementG(S, 'despeses', o.id); nou.id = v.id; nou.creat = v.creat; L[L.indexOf(v)] = nou; }
    else { nou.id = nouIdG(S, 'despeses', 'G'); nou.creat = new Date().toISOString(); L.push(nou); }
    if (mon !== base) { S.config.canvis = S.config.canvis || {}; S.config.canvis[mon] = canvi; }
  }).then(function(){ return SV.copia(VIATGE.estat); });
};
SERV.webEliminarDespesa = function(id){ return VIATGE.canviar(function(S){ var o = elementG(S, 'despeses', id); S.despeses.splice(S.despeses.indexOf(o), 1); }).then(function(){ return SV.copia(VIATGE.estat); }); };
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
    .catch(function(e){ guardant(false); var er = $('#err'); if (er) er.textContent = e.message; else toast('No s’ha pogut desar: ' + e.message); throw e; }); }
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
  var nomesDia = TAB === 'desp' && VISTA_D === 'dia', nomesRes = TAB === 'desp' && VISTA_D === 'res';
  $$('#fabmenu .fm-res').forEach(function(b){ b.hidden = !potEditar() || nomesDia; });
  $$('#fabmenu .fm-dia').forEach(function(b){ b.hidden = nomesRes && potEditar(); });
  $$('#fabmenu .fm-sep').forEach(function(b){ b.hidden = b.hidden || nomesDia || (nomesRes && potEditar()); });
  if (!NOUS_TABS[TAB]) { pintarAnt.apply(this, arguments); fab.classList.remove('hide'); if (TAB === 'iti') botoPdf(); return; }
  pintarCap(); fab.classList.remove('hide'); tancarFab();
  $('#main').innerHTML = NOUS_TABS[TAB]();
  if (TAB === 'mapa') dibuixarMapa();
  if (typeof posaFoto === 'function' && !(CFG && CFG.foto)) posaFoto();
};
$('#fab').onclick = function(){
  if (this.dataset.nou === 'notes') return formNota(null);
  var m = $('#fabmenu'); m.classList.toggle('hide'); $('#fab').setAttribute('aria-expanded', !m.classList.contains('hide')); };
function botoPdf(){ var bar = $('#main .bar'); if (bar && !bar.querySelector('[data-pdf]')) bar.insertAdjacentHTML('beforeend', '<button class="chipbtn" data-pdf="1">⬇ Resum en PDF</button>'); }

/* =================== DESPESES =================== */
/* dia a dia: el saldo de cadascú i el mínim de pagaments per quedar en paus (com Tricount) */
function saldosDesp(){ var M = membres(), b = {}; M.forEach(function(m){ b[m] = 0; });
  llista('despeses').forEach(function(g){ var v = +g.eur || 0, n = (g.entre || []).length; if (!n) return;
    if (g.pagador in b) b[g.pagador] += v; g.entre.forEach(function(m){ if (m in b) b[m] -= v / n; }); });
  return b; }
function transferencies(b){
  var cr = [], de = []; Object.keys(b).forEach(function(m){ var v = Math.round(b[m] * 100) / 100; if (v > .009) cr.push({ m: m, v: v }); else if (v < -.009) de.push({ m: m, v: -v }); });
  cr.sort(function(x, y){ return y.v - x.v; }); de.sort(function(x, y){ return y.v - x.v; });
  var out = [], i = 0, j = 0;
  while (i < de.length && j < cr.length) { var q = Math.min(de[i].v, cr[j].v); if (q > .009) out.push({ de: de[i].m, a: cr[j].m, q: Math.round(q * 100) / 100 });
    de[i].v -= q; cr[j].v -= q; if (de[i].v < .01) i++; if (cr[j].v < .01) j++; }
  return out; }
function despesesDia(){ return llista('despeses').filter(function(g){ return g.tipus !== 'liquidacio'; }); }
function catVal(c){ return c.sub ? despesesDia().filter(function(g){ return subDe(g) === c; }).reduce(function(a, g){ return a + (+g.eur || 0); }, 0)
  : llista(c.k).reduce(function(a, o){ return a + totalItem(o); }, 0); }
pintarDin = function(){
  var C = comptes(), M = membres(), nM = M.length || 1, totDia = despesesDia().reduce(function(a, g){ return a + (+g.eur || 0); }, 0), total = C.total + totDia;
  var h = '<div class="bar"><h2>Resum econòmic</h2><button class="chipbtn" data-pdf="1">⬇ Resum en PDF</button></div>';
  var parts = CATS_RES.concat(SUBS_G).map(function(c){ return { n: c.n, c: c.c, ic: c.ic, v: catVal(c) }; }), vis = parts.filter(function(p){ return p.v > 0; });
  if (!vis.length) vis = parts.slice(0, 2);
  h += '<div class="money-top"><div class="mt-main"><div class="big">' + eur(total / nM) + '</div><div class="lbl">per persona tot el viatge</div><div class="tot">Total: ' + eur(total) + '</div></div>' +
    '<div class="mt-cats">' + vis.map(function(p){ var pc = total ? Math.round(p.v / total * 100) : 0;
      return '<div class="mt-cat"><div class="big">' + eur(p.v / nM) + '</div><div class="lbl"><i style="background:' + p.c + '"></i>' + esc(p.n) + ' per persona</div><div class="tot">Total: ' + eur(p.v) + ' (' + pc + '%)</div></div>'; }).join('') + '</div>' +
    '<div class="mt-donut">' + donut(parts, total) + '</div></div>';
  h += seccioDia();
  h += '<h2 class="sec-t"><span>Allotjaments i transports</span><small>Reserves pagades per una persona: cadascú li torna la seva part, amb el comprovant.</small></h2>';
  h += '<div class="grid2 mb">' + grafBalanc(C, M) + '<div class="panel"><h3>Per persona</h3><div class="tscroll"><table><thead><tr><th>Persona</th><th class="num">La seva part</th><th class="num">Total pagat</th><th class="num">Pendent ara</th></tr></thead><tbody>';
  M.forEach(function(m){ var p = C.per[m], bal = p.li_deuen - p.deu;
    h += '<tr><td>' + esc(m) + '</td><td class="num">' + eur(p.part) + '</td><td class="num">' + eur(p.avancat) + '</td><td class="num ' + (bal > .004 ? 'pos' : bal < -.004 ? 'neg' : '') + '">' + (bal > .004 ? '+' : '') + eur(bal) + '</td></tr>'; });
  h += '</tbody></table></div><p class="hint"><b>Total pagat</b>: tot el que ha pagat a les agències o hotels, encara que ja li hagin tornat. <b>Pendent ara</b>: el que encara li han de tornar (+) o el que encara ha de tornar (−).</p></div></div>';
  var LL = costPerLloc(), mx = LL.reduce(function(a, L){ return Math.max(a, L.a); }, 0);
  h += '<div class="' + (llista('activitats').length ? 'grid2 mb' : 'mb2') + '"><div class="panel"><h3>Cost per nit i persona a cada lloc</h3>';
  if (!LL.length) h += '<p class="hint">Quan hi hagi allotjaments, aquí veuràs quant costa cada nit per persona a cada lloc.</p>';
  else h += '<div class="bars nit fit">' + LL.map(function(L){
      var pc = mx ? L.a / mx * 100 : 0, t = eur(L.a) + ' <small>/ nit p.p.</small>';
      return '<div class="bar-row" title="' + esc(L.c) + ': ' + eur(L.a) + ' per nit i persona"><div class="lab">' + esc(L.c) + '<small>' + L.nits + (L.nits === 1 ? ' nit' : ' nits') + '</small></div>' +
        '<div class="trk trk2"><span class="seg-b" style="width:' + pc + '%;background:#0E8C7A"><em>' + t + '</em></span><span class="fora" hidden><b style="color:#0E8C7A">' + t + '</b></span></div></div>'; }).join('') + '</div>';
  h += '</div>' + (llista('activitats').length ? grafActivitats() : '') + '</div>';
  h += grafDies();
  h += '<div class="mb2">' + pagamentsReserves() + '</div>';
  window.__C = C;
  return h;
};
/* secció «Altres despeses»: menjar, taxis, activitats, compres… repartits com a Tricount */
function seccioDia(){
  var G = llista('despeses'), M = membres();
  var h = '<h2 class="sec-t"><span>Altres despeses</span><small>Menjar, taxis, activitats, compres… Cadascú apunta el que paga i al final es fan els mínims pagaments per quedar en paus. No cal comprovant.</small></h2>';
  if (!G.length) return h + '<div class="empty mb">Encara no hi ha cap despesa. Amb el botó verd «Afegir» pots apuntar un sopar, un taxi, una excursió…</div>';
  var b = saldosDesp(), tr = transferencies(b); window.__TR = tr;
  h += '<div class="grid2 mb"><div class="panel"><h3>Qui ha de tornar diners a qui</h3>';
  if (!tr.length) h += '<p class="hint">Tothom està en paus amb aquestes despeses.</p>';
  else h += '<ul class="deutes">' + tr.map(function(t, i){ return '<li><span><b>' + esc(t.de) + '</b> ha de tornar <b>' + eur(t.q) + '</b> a <b>' + esc(t.a) + '</b></span><button class="chipbtn" data-liquidar="' + i + '">Fet</button></li>'; }).join('') + '</ul>' +
    '<p class="hint">Un sol pagament ho salda tot. Quan algú torni els diners, toca «Fet» i quedarà apuntat.</p>';
  h += '</div><div class="panel"><h3>Saldo de cadascú</h3><ul class="saldos">' + M.map(function(m){ var v = Math.round(b[m] * 100) / 100;
    return '<li><span>' + esc(m) + '</span><b class="' + (v > .009 ? 'pos' : v < -.009 ? 'neg' : '') + '">' + (v > .009 ? 'Li han de tornar ' + eur(v) : v < -.009 ? 'Ha de tornar ' + eur(-v) : 'En paus') + '</b></li>'; }).join('') + '</ul></div></div>';
  return h;
}
/* =================== PESTANYA «DESPESES» =================== */
/* dos apartats ben separats: les reserves grans (allotjaments i transports, amb parts i comprovants)
   i les activitats i altres despeses del dia a dia (com Tricount). Tocar una despesa l'obre per editar-la o eliminar-la */
var VISTA_D = memo('vistaD') === 'dia' ? 'dia' : 'res', FILTRE_R = 'tot';
function isoDe(n){ return dd(n).toISOString().slice(0, 10); }
function pintarRegistre(){
  var C = comptes(), nM = membres().length || 1, G = despesesDia(), totDia = G.reduce(function(a, g){ return a + (+g.eur || 0); }, 0);
  var opc2 = function(v, ic, t, sub, tot){ return '<button role="tab" class="dsel-b" data-vd="' + v + '" aria-selected="' + (VISTA_D === v) + '"><span class="dsel-ic" aria-hidden="true">' + ic + '</span>' +
    '<span class="dsel-t"><b>' + t + '</b><small>' + sub + '</small></span><span class="dsel-q"><b>' + eur(tot) + '</b><small>' + eur(tot / nM) + ' per persona</small></span></button>'; };
  var h = '<div class="bar"><h2>Despeses</h2></div><div class="dsel" role="tablist" aria-label="Quines despeses">' +
    opc2('res', '🏨', 'Allotjaments i transports', 'Reserves: cadascú paga la seva part amb comprovant', C.total) +
    opc2('dia', '🍜', 'Activitats i altres despeses', 'Menjar, taxis, entrades, compres… com Tricount', totDia) + '</div>';
  return h + (VISTA_D === 'res' ? vistaReserves(C) : vistaDia(G));
}
function vistaReserves(C){
  var grups = [{ k: 'allotjaments', n: 'Allotjaments', ic: '🏨' }, { k: 'transports', n: 'Transports', ic: '✈️' }, { k: 'activitats', n: 'Activitats reservades', ic: '🎟️' }]
    .filter(function(g){ return llista(g.k).length; });
  if (!grups.length) return '<div class="empty">Encara no hi ha cap allotjament ni transport. Afegeix-ne amb el botó verd «Afegir».</div>';
  var obertes = 0, perTornar = 0, h = '';
  grups.forEach(function(gr){
    var L = llista(gr.k).slice().sort(function(a, b){ return (dataItem(gr.k, a) || 9e9) - (dataItem(gr.k, b) || 9e9); });
    var sub = L.reduce(function(a, o){ return a + totalItem(o); }, 0);
    h += '<div class="panel resgrup"><h3><span>' + gr.ic + ' ' + gr.n + '</span><small>' + L.length + (L.length === 1 ? ' reserva' : ' reserves') + ' · ' + eur(sub) + '</small></h3>';
    L.forEach(function(o){
      var R = o.reserves || [], tot = totalItem(o), P = {}, fets = 0, parts = 0, falta = 0;
      R.forEach(function(r){ var Pr = partics(r), q = quota(o, r); Pr.forEach(function(m){ P[m] = 1; parts++; if (m === r.pagador || r.estats[m] === 'pagat') fets++; else falta += q; }); if (!r.pagada && (Pr.length || num(r.preu))) obertes++; });
      perTornar += falta;
      var n = Object.keys(P).length, pc = parts ? Math.round(fets / parts * 100) : 0, pag = R.map(function(r){ return r.pagador; }).filter(Boolean);
      var tit = gr.k === 'transports' ? (o.origen || '') + ' → ' + (o.desti || '') : (o.nom || 'Allotjament') + (o.ciutat ? ' · ' + o.ciutat : '');
      var quan = gr.k === 'allotjaments' ? (dn(o.entrada) != null ? curtDia(dn(o.entrada)) + (dn(o.sortida) != null ? ' – ' + curtDia(dn(o.sortida)) + ' · ' + (dn(o.sortida) - dn(o.entrada)) + ' nits' : '') : 'Sense dates')
        : gr.k === 'transports' ? [o.tipus, dn(o.dataSortida) != null ? curtDia(dn(o.dataSortida)) + (o.horaSortida ? ' ' + o.horaSortida : '') : '', o.tornada && o.tornada.activa ? 'anada i tornada' : ''].filter(Boolean).join(' · ')
        : [o.tipus, dn(o.data) != null ? curtDia(dn(o.data)) : ''].filter(Boolean).join(' · ');
      var r0 = R.filter(function(r){ return !r.pagada && (partics(r).length || num(r.preu)); })[0] || R[0];
      var obre = potEditar() ? 'data-obre="' + KIND[gr.k] + ':' + esc(o.id) + '"' : 'data-anar="' + cardId(KIND[gr.k], o.id) + '"';
      h += '<button class="resrow" ' + obre + '><span class="rr-ic" aria-hidden="true">' + (gr.k === 'transports' ? tIcon(o.tipus) : gr.ic) + '</span>' +
        '<span class="rr-t"><b>' + esc(tit) + '</b><small>' + esc(quan) + '</small><small>' + esc(pag.length ? 'Ha pagat ' + pag.join(' i ') : 'Encara no hi ha qui la paga') + '</small></span>' +
        '<span class="rr-p">' + (parts ? '<span class="pbar"><i style="width:' + pc + '%"></i></span><small>' + (fets === parts ? 'Tothom ha pagat la seva part' : fets + ' de ' + parts + ' han pagat · falten ' + eur(falta)) + '</small>' : '<small>Sense gent assignada</small>') + '</span>' +
        '<span class="rr-q"><b>' + (tot ? eur(tot) : 'Sense preu') + '</b>' + (tot && n ? '<small>' + eur(tot / n) + ' per persona</small>' : '') + '</span>' +
        '<span class="rr-e">' + (r0 && (tot || parts) ? etiquetaPag(r0) : '') + '</span></button>'; });
    h += '</div>'; });
  var cap = '<p class="hint res-cap">' + (obertes ? '<b>' + obertes + '</b> ' + (obertes === 1 ? 'reserva per pagar' : 'reserves per pagar') + '. ' : 'Totes les reserves estan pagades. ') +
    (perTornar > .004 ? 'Encara queden <b>' + eur(perTornar) + '</b> de parts per tornar als pagadors. ' : '') + (potEditar() ? 'Toca una reserva per editar-la o eliminar-la.' : 'Toca una reserva per veure-la a l’itinerari.') + '</p>';
  return cap + h;
}
function vistaDia(G){
  var M = membres(), base = monedaBase(), L = llista('despeses');
  if (!L.length) return '<div class="empty">Encara no hi ha cap despesa. Amb el botó verd «Afegir» pots apuntar un sopar, un taxi, una excursió… Al final, la web et dirà qui ha de tornar diners a qui.</div>';
  var tr = transferencies(saldosDesp());
  var h = '<div class="dia-cap"><span>' + (tr.length ? 'Per quedar en paus calen <b>' + tr.length + (tr.length === 1 ? ' pagament' : ' pagaments') + '</b>.' : 'Tothom està en paus.') + '</span>' +
    '<button class="chipbtn" data-anartab="din">Qui ha de tornar diners a qui →</button></div>';
  var tipus = SUBS_G.map(function(c){ return { f: c.sub, n: c.n, ic: c.ic }; }).concat([{ f: 'liq', n: 'Diners tornats', ic: '🤝' }])
    .filter(function(t){ return L.some(function(g){ return (g.tipus === 'liquidacio' ? 'liq' : subDe(g).sub) === t.f; }); });
  if (FILTRE_R !== 'tot' && !tipus.some(function(t){ return t.f === FILTRE_R; })) FILTRE_R = 'tot';
  if (tipus.length > 1) h += '<div class="mchips g-filtre" role="group" aria-label="Quines despeses es veuen"><button class="mchip' + (FILTRE_R === 'tot' ? ' in' : '') + '" data-rfil="tot">Totes</button>' +
    tipus.map(function(t){ return '<button class="mchip' + (FILTRE_R === t.f ? ' in' : '') + '" data-rfil="' + t.f + '">' + t.ic + ' ' + esc(t.n) + '</button>'; }).join('') + '</div>';
  var V = L.filter(function(g){ return FILTRE_R === 'tot' || (g.tipus === 'liquidacio' ? 'liq' : subDe(g).sub) === FILTRE_R; })
    .sort(function(a, b){ return (b.data || '').localeCompare(a.data || '') || (b.creat || '').localeCompare(a.creat || ''); });
  h += '<div class="panel registre">';
  var cur = null;
  V.forEach(function(g){
    if (g.data !== cur) { cur = g.data; h += '<div class="g-dia">' + esc(dataLlarga(dn(g.data))) + '</div>'; }
    var c = subDe(g), liq = g.tipus === 'liquidacio', loc = g.moneda !== base ? eur2(g.quant) + ' ' + g.moneda : '';
    h += '<button class="g-row" data-desp="' + esc(g.id) + '"><i aria-hidden="true" style="background:' + (liq ? '#E3F3EA' : c.c + '1F') + '">' + (liq ? '🤝' : c.ic) + '</i><span class="g-t"><b>' + esc(liq ? g.pagador + ' ha tornat diners a ' + g.entre[0] : g.concepte) + '</b>' +
      '<small>' + esc(liq ? 'Diners tornats' : 'Ha pagat ' + g.pagador + ' · ' + (g.entre.length === M.length ? 'entre tothom' : 'entre ' + g.entre.join(', '))) + '</small></span>' +
      '<span class="g-q"><b>' + eur(g.eur) + '</b>' + (loc ? '<small>' + esc(loc) + '</small>' : '') + '</span></button>'; });
  return h + '</div>';
}
/* despesa de cada dia per persona: ara també les del dia a dia */
despesaDies = function(){
  var r = rang(); if (!r) return [];
  var D2 = {}; for (var n = r[0]; n <= r[1]; n++) D2[n] = { n: n, a: 0, t: 0, x: 0, g: 0 };
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), x = dn(a.sortida); if (e == null || x == null || x <= e) return;
    var q = perPers(a) / (x - e); for (var n = e; n < x; n++) if (D2[n]) D2[n].a += q; });
  llista('transports').forEach(function(t){ var n = dn(t.dataSortida); if (n != null && D2[n]) D2[n].t += perPers(t); });
  llista('activitats').forEach(function(x){ var n = dn(x.data); if (n != null && D2[n]) D2[n].x += perPers(x); });
  despesesDia().forEach(function(g){ var n = dn(g.data); if (n != null && D2[n] && (g.entre || []).length) D2[n].g += (+g.eur || 0) / g.entre.length; });
  return Object.keys(D2).map(function(k){ return D2[k]; }).sort(function(a, b){ return a.n - b.n; });
};
grafDies = function(){
  var L = despesaDies(); if (!L.length) return '';
  if (!DTRANS) L = L.map(function(d){ return { n: d.n, a: d.a, t: 0, x: d.x, g: d.g, tr: d.t }; });
  var tot = function(d){ return d.a + d.t + d.x + d.g; }, mx = L.reduce(function(m, d){ return Math.max(m, tot(d)); }, 0) || 1;
  var h = '<div class="panel mb2"><div class="bar" style="margin:0 0 4px"><h3 style="margin:0;margin-right:auto">Despesa per dia i persona</h3><div class="seg" role="group" aria-label="Transports al gràfic">' +
    '<button data-dtrans="0" aria-pressed="' + !DTRANS + '">Sense transports</button><button data-dtrans="1" aria-pressed="' + DTRANS + '">Amb transports</button></div></div>' +
    '<div class="dies-wrap"><div class="dies">';
  L.forEach(function(d){ var t = tot(d), dt = dd(d.n);
    h += '<div class="dia" title="' + esc(fdC(d.n)) + ': ' + eur(t) + ' (allotjament ' + eur(d.a) + ', transport ' + eur(d.t) + ', activitats ' + eur(d.x) + ', altres ' + eur(d.g) + ')">' +
      '<div class="cw"><div class="col"><span style="height:' + (d.g / mx * 100) + '%;background:#D9485F"></span><span style="height:' + (d.x / mx * 100) + '%;background:#8A4FD6"></span><span style="height:' + (d.t / mx * 100) + '%;background:#E58E1A"></span><span style="height:' + (d.a / mx * 100) + '%;background:#0E8C7A"></span></div>' +
      (t >= .005 ? '<div class="pic" style="bottom:calc(' + (t / mx * 100) + '% + 3px)">' + (t >= 10 ? Math.round(t).toLocaleString('ca-ES') : eur(t).replace(/\s?\S+$/, '')) + '<i> ' + opc('moneda') + '</i></div>' : '') + '</div>' +
      '<div class="dl">' + dt.getUTCDate() + '<small>' + (dt.getUTCDate() === 1 || d === L[0] ? MO[dt.getUTCMonth()] : WD[dt.getUTCDay()]) + '</small></div></div>'; });
  return h + '</div></div><div class="chart-legend"><span><i style="background:#0E8C7A"></i>Allotjament</span>' + (DTRANS ? '<span><i style="background:#E58E1A"></i>Transport</span>' : '') +
    (llista('activitats').length ? '<span><i style="background:#8A4FD6"></i>Activitats</span>' : '') + '<span><i style="background:#D9485F"></i>Altres despeses</span><span style="color:var(--muted)">Toca un dia o passa-hi per sobre per veure’n el detall.</span></div></div>';
};

/* formulari d'una despesa del dia a dia (o d'uns diners tornats) */
var MONEDES_G = ['EUR', 'USD', 'GBP', 'CHF', 'THB', 'VND', 'IDR', 'MYR', 'SGD', 'KHR', 'LAK', 'PHP', 'JPY', 'CNY', 'KRW', 'INR', 'LKR', 'NPR', 'AUD', 'NZD', 'CAD', 'MXN', 'BRL', 'ARS', 'MAD', 'TRY', 'EGP', 'AED', 'CZK', 'HUF', 'PLN', 'NOK', 'SEK', 'DKK', 'ISK'];
var CANVIS_WEB = null;
function canvisWeb(){ if (CANVIS_WEB) return CANVIS_WEB;
  CANVIS_WEB = fetch('https://open.er-api.com/v6/latest/' + monedaBase()).then(function(r){ return r.json(); }).then(function(j){ if (j.result !== 'success') throw new Error('sense canvis'); return j.rates; })
    .catch(function(e){ CANVIS_WEB = null; throw e; }); return CANVIS_WEB; }
function formDespesa(g, liq, sub0){
  var M = membres(), base = monedaBase(), C = (D.config && D.config.canvis) || {};
  var tipus = g ? g.tipus : (liq || sub0 === 'tornar' ? 'liquidacio' : 'despesa');
  var st = { tipus: tipus, cat: g ? subDe(g).sub : (SUBS_G.some(function(c){ return c.sub === sub0; }) ? sub0 : 'menjar'), entre: g ? g.entre.slice() : M.slice() };
  var mon = g ? g.moneda : (memo('moneda') || base), pag = g ? g.pagador : (liq ? liq.de : (memo('jo') || M[0] || ''));
  if (liq) st.entre = [liq.a];
  var cos = '<section><div class="seg" role="group" aria-label="Tipus"><button type="button" data-gt="despesa" aria-pressed="' + (tipus === 'despesa') + '">Despesa</button><button type="button" data-gt="liquidacio" aria-pressed="' + (tipus === 'liquidacio') + '">Tornar diners</button></div></section>' +
    '<section id="g_desp"><div class="mchips" role="group" aria-label="Tipus de despesa" style="margin-top:0">' + SUBS_G.map(function(c){ return '<button type="button" class="mchip' + (st.cat === c.sub ? ' in' : '') + '" data-gcat="' + c.sub + '">' + c.ic + ' ' + esc(c.n) + '</button>'; }).join('') + '</div>' +
    '<div class="fg" style="margin-top:12px">' + F('g_conc', 'Què és', { v: g ? g.concepte : '', ph: SUBS_G.filter(function(c){ return c.sub === st.cat; })[0].ph, full: 1 }) + '</div></section>' +
    '<section><div class="fg">' + F('g_q', 'Import', { t: 'number', v: g ? g.quant : (liq ? Math.round(liq.q * 100) / 100 : '') }) +
    '<label class="f"><span>Moneda</span><select id="g_mon">' + MONEDES_G.concat(MONEDES_G.indexOf(mon) < 0 ? [mon] : []).map(function(m){ return '<option' + (m === mon ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label>' +
    '<label class="f" id="g_cv"><span id="g_cvl"></span><input id="g_canvi" type="number" step="any" min="0" inputmode="decimal"></label>' +
    F('g_data', 'Data', { t: 'date', v: g ? g.data : SV.avui() }) + '</div><p class="hint" id="g_eq"></p></section>' +
    '<section><div class="fg"><label class="f"><span id="g_pl">' + (tipus === 'liquidacio' ? 'Qui torna els diners' : 'Qui ha pagat') + '</span><select id="g_pag">' + M.map(function(m){ return '<option' + (m === pag ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></label></div>' +
    '<h3 id="g_el">' + (tipus === 'liquidacio' ? 'A qui' : 'Entre qui es reparteix') + '</h3><div class="mchips" id="g_entre"></div><p class="hint" id="g_pp"></p><p class="hint" id="g_sug"></p></section>';
  obrirFull(g ? (g.tipus === 'liquidacio' ? 'Diners tornats' : 'Despesa') : (tipus === 'liquidacio' ? 'Tornar diners' : 'Nova despesa'), cos,
    (g ? '<button class="btn del" id="g_del">' + ICO_PAPERERA + 'Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var chips = function(){
    var liqM = st.tipus === 'liquidacio', p = $('#g_pag').value;
    if (liqM) { st.entre = st.entre.filter(function(m){ return m !== p; }).slice(0, 1); if (!st.entre.length) st.entre = M.filter(function(m){ return m !== p; }).slice(0, 1); }
    $('#g_entre').innerHTML = (liqM ? '' : '<button type="button" class="mchip tot" data-gtot="1">' + (st.entre.length === M.length ? 'Ningú' : 'Tothom') + '</button>') +
      M.map(function(m){ var dis = liqM && m === p; return '<button type="button" class="mchip' + (st.entre.indexOf(m) >= 0 ? ' in' : '') + '" data-gent="' + esc(m) + '"' + (dis ? ' disabled' : '') + '>' + esc(m) + '</button>'; }).join('');
    $('#g_desp').hidden = liqM; $('#g_pl').textContent = liqM ? 'Qui torna els diners' : 'Qui ha pagat'; $('#g_el').textContent = liqM ? 'A qui' : 'Entre qui es reparteix';
    if (liqM && !g) { var tr = transferencies(saldosDesp()).filter(function(t){ return t.de === p && t.a === st.entre[0]; })[0];
      if (st.autoQ !== false) { $('#g_q').value = tr ? Math.round(tr.q * 100) / 100 : ''; if (tr) { $('#g_mon').value = base; posaCanvi(); } }
      $('#g_sug').textContent = tr ? 'Segons els comptes, ' + p + ' ha de tornar ' + eur(tr.q) + ' a ' + st.entre[0] + '.' : p + ' no li deu res a ' + (st.entre[0] || 'ningú') + ' segons els comptes (pots apuntar-ho igualment).'; }
    else $('#g_sug').textContent = '';
    eq(); };
  var eq = function(){
    var mon2 = $('#g_mon').value, q = parseFloat($('#g_q').value) || 0, cv = mon2 === base ? 1 : parseFloat($('#g_canvi').value) || 0;
    $('#g_cv').hidden = mon2 === base;
    var e = cv ? q / cv : 0;
    $('#g_eq').textContent = mon2 !== base && q && cv ? '≈ ' + eur(e) : '';
    $('#g_pp').textContent = st.tipus === 'despesa' && q && cv && st.entre.length ? eur(e / st.entre.length) + ' per persona' + (st.entre.length === M.length ? ' (tothom)' : ' (' + st.entre.length + (st.entre.length === 1 ? ' persona' : ' persones') + ')') : ''; };
  var posaCanvi = function(){ var mon2 = $('#g_mon').value; $('#g_cvl').textContent = 'Canvi: quants ' + mon2 + ' fan 1 ' + base; if (mon2 === base) { eq(); return; }
    var guard = g && g.moneda === mon2 ? g.canvi : C[mon2];
    if (guard) { $('#g_canvi').value = guard; eq(); return; }
    $('#g_canvi').value = ''; $('#g_cvl').textContent = 'Canvi: buscant el d’avui…';
    canvisWeb().then(function(R){ if (!$('#g_mon') || $('#g_mon').value !== mon2) return; $('#g_cvl').textContent = 'Canvi: quants ' + mon2 + ' fan 1 ' + base;
      if (!$('#g_canvi').value && R[mon2]) $('#g_canvi').value = Math.round(R[mon2] * 10000) / 10000; eq(); })
      .catch(function(){ if ($('#g_cvl')) $('#g_cvl').textContent = 'Canvi: quants ' + mon2 + ' fan 1 ' + base + ' (escriu-lo tu)'; eq(); }); };
  $$('[data-gt]').forEach(function(b){ b.onclick = function(){ st.tipus = b.dataset.gt; $$('[data-gt]').forEach(function(x){ x.setAttribute('aria-pressed', x === b); });
    if (st.tipus === 'despesa' && st.entre.length < 2) st.entre = M.slice(); chips(); }; });
  $('#scrim').addEventListener('click', function(e){
    var c = e.target.closest('[data-gcat]'); if (c) { st.cat = c.dataset.gcat; $$('[data-gcat]').forEach(function(x){ x.classList.toggle('in', x === c); });
      $('#g_conc').placeholder = SUBS_G.filter(function(x){ return x.sub === st.cat; })[0].ph; if (!$('#g_conc').value) $('#g_conc').focus(); return; }
    var p = e.target.closest('[data-gent]'); if (p) { var m = p.dataset.gent;
      if (st.tipus === 'liquidacio') st.entre = [m]; else if (st.entre.indexOf(m) >= 0) st.entre = st.entre.filter(function(x){ return x !== m; }); else st.entre.push(m); chips(); return; }
    if (e.target.closest('[data-gtot]')) { st.entre = st.entre.length === M.length ? [] : M.slice(); chips(); } });
  $('#g_mon').onchange = posaCanvi; $('#g_q').oninput = function(){ st.autoQ = false; eq(); }; $('#g_canvi').oninput = eq; $('#g_pag').onchange = chips;
  if (g && g.moneda !== base) $('#g_canvi').value = g.canvi;
  chips(); if (!(g && g.moneda !== base)) posaCanvi(); else { $('#g_cvl').textContent = 'Canvi: quants ' + g.moneda + ' fan 1 ' + base; eq(); }
  if (!g && !liq) setTimeout(function(){ var c = $('#g_conc'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this, mon2 = $('#g_mon').value; b.disabled = true;
    var o = { id: g ? g.id : '', tipus: st.tipus, concepte: val('g_conc'), categoria: st.cat, quant: $('#g_q').value, moneda: mon2, canvi: mon2 === base ? 1 : $('#g_canvi').value, data: val('g_data'), pagador: $('#g_pag').value, entre: st.entre };
    memo('moneda', mon2); if (st.tipus === 'despesa') memo('jo', o.pagador);
    desarAmb(call('webDespesa', o), st.tipus === 'liquidacio' ? 'Apuntat: diners tornats' : 'Despesa desada').catch(function(){ b.disabled = false; }); };
  if (g) $('#g_del').onclick = function(){ confirmar('Eliminar aquesta despesa? Els saldos es tornaran a calcular.', 'Eliminar', function(){ desarAmb(call('webEliminarDespesa', g.id), 'Despesa eliminada').catch(function(){}); }); };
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
  else if (t.dataset.anartab) { TAB = t.dataset.anartab; $$('.tabs button').forEach(function(x){ x.setAttribute('aria-selected', x.dataset.tab === TAB); }); pintar(); window.scrollTo(0, 0); }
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
var MAPA = null;
function pintarMapa(){
  var P = paradesRuta(), h = '<div class="bar"><h2>Mapa de la ruta</h2>' + (P.length ? '<span class="hint mapa-ajuda">Toca un lloc per veure’l a l’itinerari' + (CREADOR ? '; amb 📍 pots canviar on surt' : '') + '.</span>' : '') + '</div>';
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
    var punts = window.__MAPA_PUNTS = [], grups = {};
    var icones = [];
    var refer = function(){
      var ok = P.map(function(p, i){ return punts[i] ? { p: p, ll: punts[i] } : null; }).filter(Boolean);
      var feats = [], modes = {}; icones.forEach(function(x){ x.mk.remove(); }); icones = [];
      for (var i = 1; i < ok.length; i++) { var md = modeTram(ok[i - 1].p, ok[i].p), lin = md === 'avio' ? corba(ok[i - 1].ll, ok[i].ll) : [ok[i - 1].ll, ok[i].ll];
        if (md === 'cap') continue;   // sense transport apuntat: no es dibuixa cap línia
        modes[md] = 1; feats.push({ type: 'Feature', properties: { c: md === 'cap' ? '#9AA5B1' : ok[i - 1].p.col, m: md }, geometry: { type: 'LineString', coordinates: lin } });
        if (md !== 'cap' && km([ok[i - 1].ll[1], ok[i - 1].ll[0]], [ok[i].ll[1], ok[i].ll[0]]) > 25) {
          var mig = md === 'avio' ? lin[10] : [(lin[0][0] + lin[1][0]) / 2, (lin[0][1] + lin[1][1]) / 2], e = document.createElement('div');
          e.className = 'mk-m'; e.style.setProperty('--c', ok[i - 1].p.col); e.textContent = MODES[md].ic; e.title = MODES[md].n + ': ' + ok[i - 1].p.c + ' → ' + ok[i].p.c;
          icones.push({ mk: new ml.Marker({ element: e }).setLngLat(mig).addTo(m), a: ok[i - 1].ll, b: ok[i].ll }); } }
      endreca();
      var src = m.getSource('ruta'); if (src) src.setData({ type: 'FeatureCollection', features: feats });
      if (ok.length) { var b = new ml.LngLatBounds(); ok.forEach(function(x){ b.extend(x.ll); }); m.fitBounds(b, { padding: { top: 80, bottom: 40, left: 90, right: 90 }, maxZoom: 9, duration: 500 }); } };
    // un sol banner per ciutat: si s'hi passa dues vegades, hi surten els dos números
    var banner = function(c, ll, fix){ var k = c.toLowerCase(), G = P.filter(function(p){ return p.c.toLowerCase() === k; });
      if (grups[k]) grups[k].remove();
      // tocar la caixa porta a l'itinerari (al lloc i dia); el propietari també hi té 📍 per canviar on surt
      var d = document.createElement('div'); d.className = 'mk-ban edit' + (G.every(function(p){ return !p.nits; }) ? ' tr' : ''); d.style.setProperty('--c', G[0].col);
      d.title = 'Veure ' + G[0].c + ' a l’itinerari'; d.setAttribute('role', 'button'); d.tabIndex = 0;
      d.onclick = function(e){ if (e.target.closest('.mk-fix')) { e.stopPropagation(); formLloc(G[0].c); return; }
        var b = e.target.closest('[data-pi]'); anarParada(b ? P[+b.dataset.pi] : G[0]); };
      d.onkeydown = function(e){ if (e.key === 'Enter') anarParada(G[0]); };
      d.innerHTML = '<span class="nums">' + G.map(function(p){ return '<b data-pi="' + p.i + '">' + (p.i + 1) + '</b>'; }).join('') + '</span><span>' + esc(G[0].c) +
        G.map(function(p){ return '<small data-pi="' + p.i + '">' + esc([p.dies, p.estada].filter(Boolean).join(' · ')) + '</small>'; }).join('') + '</span>' +
        (CREADOR ? '<button class="mk-fix" title="' + (fix ? '' : 'Ubicació trobada automàticament. ') + 'Canviar on surt ' + esc(G[0].c) + '" aria-label="Canviar on surt ' + esc(G[0].c) + '">📍</button>' : '');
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
        d.innerHTML = '<span class="nums">' + S.map(function(p){ return '<b style="background:' + p.col + '">' + (p.i + 1) + '</b>'; }).join('') + '</span><span>' +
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
        // 1) on l'ha posat algú a mà  2) on és l'hotel d'aquella parada (una adreça és molt més fàcil de trobar que un nom)  3) el nom del lloc
        var fix = llocDe(p.c) || p.H.map(function(h){ return h.adreca && llocDe('@' + h.adreca); }).filter(Boolean)[0];
        if (fix) { punts[i] = vist[k] = [fix.lon, fix.lat]; banner(p.c, punts[i], true); refer(); return; }
        var ref = null; for (var j = i - 1; j >= 0 && !ref; j--) ref = punts[j]; ref = ref ? [ref[1], ref[0]] : null;
        var adr = p.H.filter(function(h){ return h.adreca; })[0];
        return (adr ? geocodificaAdreca(adr.adreca, ref) : Promise.resolve([])).then(function(C1){
          var ll = triaLloc(C1, ref, 5000); if (ll) return ll;
          return geocodifica(p.c).then(function(C){ return triaLloc(C, ref); }); })
          .then(function(ll){ if (!ll || !viu()) return;
            punts[i] = vist[k] = [ll[1], ll[0]]; banner(p.c, punts[i], false); refer(); }); }); }, Promise.resolve())
      .then(function(){ // els hotels, al seu lloc exacte (si l'adreça es troba prop de la ciutat)
        P.forEach(function(p, i){ if (!punts[i]) return; p.H.forEach(function(a){
          var fx = a.adreca && llocDe('@' + a.adreca);
          (fx ? Promise.resolve([[fx.lat, fx.lon]]) : a.adreca ? geocodificaAdreca(a.adreca, [punts[i][1], punts[i][0]]) : geocodifica(a.nom + ', ' + a.ciutat)).then(function(C){ var ll = triaLloc(C, [punts[i][1], punts[i][0]], fx ? 400 : 80); if (!ll || !viu() || km(ll, [punts[i][1], punts[i][0]]) < .3) return;
            var d = document.createElement('div'); d.className = 'mk-h'; d.textContent = '🏨'; d.title = a.nom || 'Allotjament';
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
      b.disabled = true; call('webLlocs', L).then(function(d){ D = d; VER = JSON.stringify(d); }).catch(function(){}).then(function(){ b.disabled = false; desarOrig.call(b); }); }; }
  return r;
};
/* al mapa: tocar un lloc per dir on és de veritat */
function formLloc(nom){
  var ara = llocDe(nom), P = paradesRuta(), i = P.map(function(p){ return p.c.toLowerCase(); }).indexOf(nom.toLowerCase()), pts = window.__MAPA_PUNTS || [];
  var veí = null; for (var j = i - 1; j >= 0 && !veí; j--) veí = pts[j]; for (j = i + 1; j < pts.length && !veí; j++) veí = pts[j];
  obrirFull('On és ' + nom + '?', '<section><p class="hint" style="margin-top:0">' + (ara ? 'Ara surt a <b>' + esc(ara.nom || nom) + '</b>.' : 'Ara el mapa l’ha col·locat automàticament.') + ' Busca el lloc correcte i toca’l.</p>' +
    '<label class="f full"><span>Ciutat, poble, illa o adreça</span><input id="l_q" value="' + esc(nom) + '" autocomplete="off"></label><div class="sug sug-fix" id="l_res"><p class="hint">Buscant…</p></div></section>',
    '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button>');
  var t = null, R = [], prop = veí ? { lat: veí[1], lon: veí[0] } : null;
  var busca = function(){ var q = $('#l_q').value.trim(); if (q.length < 2) { $('#l_res').innerHTML = ''; return; }
    cercaPhoton(q, prop).then(function(x){ if (!$('#l_q') || $('#l_q').value.trim() !== q) return; R = x;
      $('#l_res').innerHTML = R.length ? R.map(function(x, i){ return '<button type="button" class="sug-i" data-li="' + i + '"><b>' + esc(x.nom) + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join('') : '<p class="hint">No s’ha trobat res. Prova amb un altre nom o afegeix-hi el país.</p>'; })
      .catch(function(){ if ($('#l_res')) $('#l_res').innerHTML = '<p class="hint">No s’ha pogut buscar. Comprova la connexió.</p>'; }); };
  $('#l_q').oninput = function(){ clearTimeout(t); t = setTimeout(busca, 280); };
  $('#l_res').onclick = function(e){ var b = e.target.closest('[data-li]'); if (!b) return; var x = R[+b.dataset.li];
    desarAmb(call('webLlocs', [{ clau: nom, lat: x.lat, lon: x.lon, nom: x.etiqueta || x.sub }]), nom + ': ubicació desada').catch(function(){}); };
  busca(); setTimeout(function(){ var q = $('#l_q'); if (q) { q.focus(); q.select(); } }, 30);
}

/* =================== RESUM EN PDF =================== */
function resumPdf(){
  var c = D.config || {}, r = rang(), T = trams(), M = membres(), C = comptes();
  var dies = {}; var afegeix = function(n, h, t){ if (n == null) return; (dies[n] = dies[n] || []).push({ h: h, t: t }); };
  T.forEach(function(l){ afegeix(l.d0, hm(l.h0), '<b>' + esc((l.h0 ? l.h0 + ' ' : '') + tIcon(l.t.tipus) + ' ' + l.o + ' → ' + l.de) + '</b> ' + esc([l.t.companyia, l.num, l.h1 ? 'arriba ' + (l.d1 > l.d0 ? fdC(l.d1) + ' ' : '') + l.h1 : '', locs(l.t) ? 'loc. ' + locs(l.t) : ''].filter(Boolean).join(' · '))); });
  llista('allotjaments').forEach(function(a){ var e = dn(a.entrada), s = dn(a.sortida);
    afegeix(e, 1200, '<b>🏨 ' + esc(a.nom || 'Allotjament') + '</b> ' + esc([a.ciutat, s != null && e != null ? (s - e) + ' nits, fins ' + fdC(s) : '', a.adreca, locs(a) ? 'loc. ' + locs(a) : ''].filter(Boolean).join(' · '))); });
  llista('activitats').forEach(function(x){ afegeix(dn(x.data), hm(x.hora), '<b>' + esc((x.hora ? x.hora + ' ' : '') + '🎟️ ' + (x.nom || 'Activitat')) + '</b> ' + esc([x.tipus, x.ciutat, x.puntTrobada].filter(Boolean).join(' · '))); });
  var h = '<h1>' + esc(c.nom || 'Viatge') + '</h1><p class="sub">' + (r ? esc(fdL(r[0]) + ' – ' + fdL(r[1]) + ' ' + dd(r[1]).getUTCFullYear() + ' · ' + (r[1] - r[0] + 1) + ' dies') + ' · ' : '') + esc(M.length + ' persones: ' + M.join(', ')) + '</p>';
  var R = ruta(); if (R.length) h += '<p><b>Ruta:</b> ' + esc(R.join(' → ')) + '</p>';
  h += '<h2>Itinerari</h2>';
  Object.keys(dies).map(Number).sort(function(a, b){ return a - b; }).forEach(function(n){ var d = infoDia(n, T);
    h += '<div class="inf-dia"><h3>' + esc(dataLlarga(n)) + (d.titol ? ' · ' + esc(d.titol) : '') + '</h3><ul>' + dies[n].sort(function(a, b){ return a.h - b.h; }).map(function(x){ return '<li>' + x.t + '</li>'; }).join('') + '</ul></div>'; });
  var totDia = despesesDia().reduce(function(a, g){ return a + (+g.eur || 0); }, 0);
  h += '<h2>Despeses</h2><p>Total: <b>' + eur(C.total + totDia) + '</b> · per persona: <b>' + eur((C.total + totDia) / (M.length || 1)) + '</b></p>';
  h += '<h3>Allotjaments i transports</h3><table><thead><tr><th>Reserva</th><th>Data</th><th>Ha pagat</th><th class="n">Import</th></tr></thead><tbody>' + C.llistat.map(function(x){
    return '<tr><td>' + esc(nomItem(x.k, x.o)) + '</td><td>' + esc(dataItem(x.k, x.o) ? fdC(dataItem(x.k, x.o)) : '') + '</td><td>' + esc(x.r.pagador || '') + '</td><td class="n">' + eur(num(x.r.preu)) + '</td></tr>'; }).join('') + '</tbody></table>';
  if (C.deutes.length) h += '<p><b>Parts pendents de tornar:</b></p><ul>' + C.deutes.map(function(d){ return '<li>' + esc(d.de) + ' → ' + esc(d.a) + ': <b>' + eur(d.q) + '</b></li>'; }).join('') + '</ul>';
  var G = despesesDia();
  if (G.length) { var tr = transferencies(saldosDesp());
    h += '<h3>Altres despeses</h3><table><thead><tr><th>Despesa</th><th>Data</th><th>Ha pagat</th><th class="n">Import</th></tr></thead><tbody>' + G.slice().sort(function(a, b){ return (a.data || '').localeCompare(b.data || ''); }).map(function(g){
      return '<tr><td>' + esc(subDe(g).ic + ' ' + g.concepte) + '</td><td>' + esc(fdC(dn(g.data))) + '</td><td>' + esc(g.pagador) + '</td><td class="n">' + eur(g.eur) + '</td></tr>'; }).join('') + '</tbody></table>' +
      (tr.length ? '<p><b>Per quedar en paus:</b></p><ul>' + tr.map(function(t){ return '<li>' + esc(t.de) + ' ha de tornar <b>' + eur(t.q) + '</b> a ' + esc(t.a) + '</li>'; }).join('') + '</ul>' : '<p>Tothom està en paus amb aquestes despeses.</p>'); }
  h += '<p class="peu">Generat el ' + esc(fdL(dn(SV.avui()))) + ' des de l’organitzador de viatges.</p>';
  var inf = $('#informe'); if (!inf) { inf = document.createElement('div'); inf.id = 'informe'; document.body.appendChild(inf); }
  inf.innerHTML = h; document.body.classList.add('imprimint');
  var titol = document.title; document.title = (c.nom || 'Viatge') + ' - resum';
  var fi = function(){ document.body.classList.remove('imprimint'); document.title = titol; window.removeEventListener('afterprint', fi); };
  window.addEventListener('afterprint', fi);
  setTimeout(function(){ window.print(); setTimeout(fi, 1500); }, 60);
}

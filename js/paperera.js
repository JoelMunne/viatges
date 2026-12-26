/* =================== PAPERERA ===================
   El que s'esborra no se'n va de seguida: es queda 30 dies a l'estat del viatge (xifrat, com tota la resta) i el propietari ho pot recuperar des dels ajustos.
     S.paperera = [{ i, k, o, d, qui, de }] · d = quan, qui = qui ho va esborrar (si se sap)
       · k = transports, allotjaments, activitats, despeses o notes: «o» és la cosa sencera, tal com era
       · k = fitxer: «o» és el fitxer i «de» = { k, id, nom }, d'on penjava
       · k = pagament: «o» és un pagament que s'ha desfet: { m: qui, ri: quina reserva, c: [comprovants], q, a: a qui, pagada, dif, mov }
   VIATGE.esborrar no toca cap arxiu que encara surti a l'estat: per això els d'aquí es conserven fins que la cosa caduca o es buida la paperera */
var PAP_DIES = 30;
SV.arxiusPap = function(x){ var o = x.o || {}, f = [], c = function(L){ (L || []).forEach(function(y){ if (y && y.id) f.push(y.id); }); };
  if (SV.pref[x.k]) return SV.arxiusItem(o); if (x.k === 'fitxer') return o.id ? [o.id] : [];
  if (x.k === 'pagament') { c(o.c); c([o.pagada, o.dif, o.mov]); return f; }
  c(o.arxius); Object.keys(o.comprovants || {}).forEach(function(m){ c(o.comprovants[m]); }); return f; };
SV.caducat = function(x){ return !(Date.now() - Date.parse(x.d) < PAP_DIES * 864e5); };
/* guarda una cosa que s'esborra. Torna els arxius del que ja ha caducat, que és el que s'ha d'esborrar de debò */
SV.guarda = function(S, k, o, de){ var L = S.paperera || [], fora = []; L.filter(SV.caducat).forEach(function(x){ fora = fora.concat(SV.arxiusPap(x)); });
  var x = { i: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), k: k, o: SV.copia(o), d: new Date().toISOString() }; if (window.SOC) x.qui = SOC; if (de) x.de = de;
  S.paperera = [x].concat(L.filter(function(y){ return !SV.caducat(y); })); return fora; };
/* les reserves o les despeses que hi ha a la paperera: han de seguir els canvis de nom i de moneda com la resta */
SV.dePap = function(S, tipus){ return (S.paperera || []).filter(function(x){ return tipus === 'reserves' ? !!SV.pref[x.k] : x.k === tipus; }).map(function(x){ return x.o; }); };
SV.canviaMoneda = (function(ple){ return function(S, vella, nova, f){ ple(S, vella, nova, f); var L = S.paperera || []; if (!L.length) return; var T = { config: SV.copia(S.config) }; ['transports', 'allotjaments', 'activitats', 'despeses'].forEach(function(k){ T[k] = SV.dePap(S, k); }); ple(T, vella, nova, f);
  SV.dePap(S, 'pagament').forEach(function(o){ o.q = (+o.q || 0) * f; if (o.mov) o.mov.q *= f; }); }; })(SV.canviaMoneda);
SV.renomPap = function(S, vell, nou){ (S.paperera || []).forEach(function(x){ if (x.qui === vell) x.qui = nou; if (x.k !== 'pagament') return; ['m', 'a'].forEach(function(c){ if (x.o[c] === vell) x.o[c] = nou; }); if (x.o.mov && x.o.mov.m === vell) x.o.mov.m = nou; }); };

/* la torna a posar on era, amb els seus pagaments i fitxers */
SV.restaura = function(S, x){ var M = S.config.membres || [], o = SV.copia(x.o), k = x.k, falten = [], hi = function(m){ if (m && M.indexOf(m) < 0 && falten.indexOf(m) < 0) falten.push(m); }, L, P, nom = x.de ? '«' + x.de.nom + '»' : '';
  /* algú que hi té diners ja no és al viatge: sense ell, els comptes no quadrarien */
  var gent = function(){ if (falten.length) throw new Error(iY(falten) + (falten.length > 1 ? ' ja no són al viatge i hi surten' : ' ja no és al viatge i hi surt') + ' als comptes. Per recuperar-ho, abans torna a afegir ' + iY(falten) + ' a «Persones del grup».'); };
  if (SV.pref[k]) { (o.reserves || []).forEach(function(r){ var e = r.estats = r.estats || {}; hi(r.pagador); Object.keys(e).forEach(function(m){ if (e[m] === 'pagat') hi(m); else if (M.indexOf(m) < 0) delete e[m]; }); M.forEach(function(m){ if (!e[m]) e[m] = 'no'; }); });
    ((o.cancellada || {}).movs || []).forEach(function(y){ hi(y.m); }); gent(); L = S[k] = S[k] || []; if (L.some(function(y){ return y.id === o.id; })) o.id = SV.nouId(S, k); L.push(o); SV.colorsNous(S); return; }
  if (k === 'despeses') { hi(o.pagador); (o.entre || []).forEach(hi); gent(); }
  if (k === 'despeses' || k === 'notes') { L = S[k] = S[k] || []; if (L.some(function(y){ return y.id === o.id; })) o.id = nouIdG(S, k, k === 'notes' ? 'N' : 'G'); L.push(o); return; }
  /* un fitxer o un pagament: ha de tornar a allà on era */
  P = (S[x.de.k] || []).filter(function(y){ return y.id === x.de.id; })[0];
  if (!P) throw new Error((S.paperera || []).some(function(y){ return y.k === x.de.k && y.o.id === x.de.id; }) ? 'Era de ' + nom + ', que també s’ha esborrat. Recupera-ho abans.' : 'Era de ' + nom + ', que ja no hi és.');
  if (k === 'fitxer') { P.arxius = P.arxius || []; if (!P.arxius.some(function(a){ return a.id === o.id; })) P.arxius.push(o); return; }
  var ja = function(c){ if (c) throw new Error('Aquest pagament ja hi torna a ser.'); }, canviada = function(c){ if (c) throw new Error('Des de llavors, ' + nom + ' ha canviat, i aquest pagament ja no hi encaixa.'); };
  if (x.de.k === 'despeses') { canviada(P.pagador === o.m || (P.entre || []).indexOf(o.m) < 0); P.estats = P.estats || {}; ja(P.estats[o.m] === 'pagat'); P.estats[o.m] = 'pagat'; if (o.c && o.c.length) { P.comprovants = P.comprovants || {}; P.comprovants[o.m] = o.c; } return; }
  if (o.mov) { canviada(!P.cancellada); var f = SV.partsCanc(S, P).filter(function(y){ return y.ri === String(o.mov.ri) && y.m === o.mov.m && y.q * o.mov.q > 0; })[0]; ja((P.cancellada.movs || []).some(function(y){ return y.i === o.mov.i; }) || !f); (P.cancellada.movs = P.cancellada.movs || []).push(o.mov); return; }
  if (o.m === '~') { ja(P.saldada); canviada(!SV.diferencia(S, P)); P.saldada = true; if (o.dif) P.difComp = o.dif; return; }
  var r = (P.reserves || [])[+o.ri || 0]; canviada(!r || o.a && r.pagador !== o.a);
  if (o.m === '*') { ja(r.pagada); r.pagada = o.pagada || { data: SV.avui() }; return; }
  var e = (r.estats || {})[o.m]; canviada(!e || e === 'no' || r.pagador === o.m); ja(e === 'pagat'); r.estats[o.m] = 'pagat'; if (o.c && o.c.length) { r.comprovants = r.comprovants || {}; r.comprovants[o.m] = o.c; } };
/* un pagament que es desfà, abans de treure'l: p = el que rep webDesfer */
SV.pagamentDesfet = function(S, p){ var o, x = { m: p.qui, ri: +p.ri || 0 }, r;
  if (p.k === 'despeses') { o = elementG(S, 'despeses', p.id); x.a = o.pagador; x.q = partEur(o, p.qui); x.c = (o.comprovants || {})[p.qui]; }
  else { o = SV.item(S, p.k, p.id); r = (o.reserves || [])[x.ri];
    if (p.mov) { x.mov = ((o.cancellada || {}).movs || []).filter(function(y){ return y.i === p.mov; })[0]; if (!x.mov) return null; x.m = x.mov.m; x.q = Math.abs(x.mov.q); }
    else if (p.qui === '~') { var d = SV.diferencia(S, o); if (!o.saldada || !d) return null; x.q = d.q; x.a = d.a; x.dif = o.difComp; }
    else if (!r) return null; else if (p.qui === '*') { if (!r.pagada) return null; x.q = parseFloat(r.preu) || 0; x.a = r.pagador; x.pagada = r.pagada; }
    else { if ((r.estats || {})[p.qui] !== 'pagat') return null; x.q = SV.quota(S, o, r); x.a = r.pagador; x.c = (r.comprovants || {})[p.qui]; } }
  return SV.guarda(S, 'pagament', x, { k: p.k, id: p.id, nom: titolDe(p.k, o) }); };

function nomesPropPap(){ if (!CREADOR) throw new Error('Només el propietari del viatge pot recuperar el que s’ha esborrat.'); }
SERV.webRestaura = function(i){ nomesPropPap(); return VIATGE.canviar(function(S){ var L = S.paperera || [], x = L.filter(function(y){ return y.i === i; })[0]; if (!x) throw new Error('Això ja no és a la paperera.'); SV.restaura(S, x); S.paperera = L.filter(function(y){ return y !== x; }); })
  .then(function(){ return SV.copia(VIATGE.estat); }); };
/* buida-la tota, o només el que ha caducat */
SERV.webBuidaPaperera = function(caducat){ nomesPropPap(); var fora = []; return VIATGE.canviar(function(S){ fora = []; S.paperera = (S.paperera || []).filter(function(x){ if (caducat && !SV.caducat(x)) return true; fora = fora.concat(SV.arxiusPap(x)); return false; }); })
  .then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); }); };

/* =================== ALS AJUSTOS =================== */
function enPaperera(){ return ((D && D.paperera) || []).filter(function(x){ return !SV.caducat(x); }); }
function papDesc(){ var n = enPaperera().length; return n ? plural(n, 'cosa esborrada', 'coses esborrades') + ' que ' + (n === 1 ? 'es pot' : 'es poden') + ' recuperar' : 'Recuperar el que s’ha esborrat'; }
/* el que es diu abans i després d'esborrar */
function papAvis(f){ return CREADOR ? (f ? 'La' : 'Ho') + ' podràs recuperar durant ' + PAP_DIES + ' dies, des dels ajustos.' : 'El propietari ' + (f ? 'la' : 'ho') + ' podrà recuperar durant ' + PAP_DIES + ' dies.'; }
function papFet(t){ return t + (CREADOR ? '. Es pot recuperar als ajustos' : ''); }
function quanT(iso){ var t = new Date(iso), a = new Date(), z = function(d){ return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }, n = z(a) - z(t), h = t.getHours() + ':' + ('0' + t.getMinutes()).slice(-2); return n <= 0 ? 'avui a les ' + h : n === 1 ? 'ahir a les ' + h : 'fa ' + n + ' dies'; }
function filaPap(x){ var k = x.k, o = x.o, ic, c, t, s = [], nf = SV.arxiusPap(x).length, fx = nf ? plural(nf, 'fitxer', 'fitxers') : '', n;
  if (SV.pref[k] || k === 'despeses') { var ti = tipusInfo(k, o); n = dataDe(k, o); t = titolDe(k, o); c = k === 'despeses' && o.tipus === 'liquidacio' ? '#1B2640' : ti.c; ic = k === 'transports' ? icTram({ t: o }) : icE(k === 'despeses' ? icDespesa(o) : ti.ic);
    if (k === 'despeses' && o.tipus === 'liquidacio') t = o.pagador + ' a ' + (o.entre || [])[0];
    s = [n == null ? '' : k === 'allotjaments' ? rangCurt(n, dn(o.sortida)) : curtDia(n), k === 'despeses' ? o.tipus === 'liquidacio' ? 'Diners tornats' : '' : o.pla ? 'Pla' : o.cancellada ? 'Cancel·lada' : '', importDe(k, o) ? eur(importDe(k, o)) : '', fx]; }
  else if (k === 'notes') { t = o.titol || 'Nota'; s = ['Nota', fx]; }
  else if (k === 'fitxer') { t = nomArxiu(o); c = '#5E6B7E'; ic = ico(arxImatge(o) ? 'image' : 'description'); s = ['Fitxer de ' + x.de.nom]; }
  else { t = 'Pagament ' + deN(o.m === '*' || o.m === '~' ? o.a || '' : o.m); if (o.m === '*') t = 'Reserva pagada'; else if (o.m === '~') t = 'Diferència pagada'; c = '#2E8B57'; ic = ico('payments'); s = [x.de.nom, eur(o.q), nf ? 'amb comprovant' : '']; }
  var veu = k === 'fitxer' ? o.id : k === 'pagament' && nf ? SV.arxiusPap(x)[0] : '';
  return '<li class="pp" data-pp="' + esc(x.i) + '">' + (k === 'notes' ? icNota(o) : k === 'transports' ? '<i class="rv-ic m-' + modeDe(o.tipus) + '" aria-hidden="true">' + ic + '</i>' : '<i class="no-ic" style="--c:' + (c || '#0E8C7A') + '" aria-hidden="true">' + ic + '</i>') + '<span class="pp-t">' + (veu ? '<button type="button" class="pp-v" data-fitxer="' + esc(veu) + '" title="' + esc(k === 'fitxer' ? t : 'Comprovant') + '">' + esc(t) + '</button>' : '<b>' + esc(t) + '</b>') + '<small>' + punts(s) + '</small><small>Esborrat ' + quanT(x.d) + (x.qui ? ' per ' + esc(x.qui) : '') + '</small><em class="pp-e" role="alert"></em></span><button type="button" class="chipbtn pp-r" data-ppr="' + esc(x.i) + '">Recuperar</button></li>'; }
function cosPaperera(){ var L = enPaperera(); return L.length ? '<ul class="pps">' + L.map(filaPap).join('') + '</ul><p class="pp-peu"><span>Es guarda ' + PAP_DIES + ' dies.</span><button type="button" class="linkbtn" data-ppb="1">Buidar la paperera</button></p>' : '<p class="hint">El que s’esborri es guardarà aquí ' + PAP_DIES + ' dies, per si cal recuperar-ho.</p>'; }
function pintaPaperera(){ var s = $('#sec_pap'); if (!s) return; s.querySelector('[data-l]').innerHTML = cosPaperera(); var d = s.closest('details'), e = d && d.querySelector('summary small'); if (e) e.textContent = papDesc(); }
function seccioPaperera(sheet){ if (!CREADOR || sheet.querySelector('#sec_pap')) return; var ref = sheet.querySelector(':scope > .err'); if (!ref) return;
  ref.insertAdjacentHTML('beforebegin', '<section id="sec_pap"><h3>Paperera</h3><div data-l></div></section>'); pintaPaperera();
  if (((D && D.paperera) || []).some(SV.caducat)) callaPap(call('webBuidaPaperera', true)).catch(function(){}); }
/* es desa sense tancar els ajustos (potser hi ha canvis a mitges) */
function callaPap(p){ SENSE_PREVIS++; var fi = function(){ SENSE_PREVIS--; }; return p.then(function(d){ fi(); D = d; VER = JSON.stringify(d); pintar(); return d; }, function(e){ fi(); throw e; }); }
document.addEventListener('click', function(e){ var t = e.target.closest && e.target.closest('[data-ppr],[data-ppb]'); if (!t || !D) return;
  if (t.dataset.ppb) { var n = enPaperera().length; confirmar('Buidar la paperera? ' + (n === 1 ? 'El que hi ha s’esborrarà del tot i ja no es podrà recuperar.' : 'Les ' + n + ' coses que hi ha s’esborraran del tot i ja no es podran recuperar.'), 'Esborrar-ho tot', function(){ t.disabled = true; t.textContent = 'Buidant…'; callaPap(call('webBuidaPaperera')).then(function(){ pintaPaperera(); toast('Paperera buida'); }, function(er){ pintaPaperera(); toast(er.message); }); }); return; }
  var f = t.closest('.pp'), nom = f.querySelector('b,.pp-v').textContent, er = f.querySelector('.pp-e'); er.textContent = ''; t.disabled = true; t.textContent = 'Recuperant…';
  callaPap(call('webRestaura', t.dataset.ppr)).then(function(){ toast('Recuperat: ' + nom); f.classList.add('fora'); setTimeout(pintaPaperera, 260); }, function(x){ t.disabled = false; t.textContent = 'Recuperar'; er.textContent = x.message; }); });

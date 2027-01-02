/* =================== PESTANYA «DESPESES» ===================
   A dalt, el bitllet: el que costa el viatge i el que falta per passar-vos. A sota, en què se'n va: tocant un tipus, la llista només ensenya aquell.
   La llista té dues parts, sense haver de triar cap ordre: les reserves (amb la foto de l'hotel o el logo de la companyia) i el dia a dia, dia per dia. Abans de marxar van primer les reserves; durant el viatge, el dia a dia.
   Tocant una despesa s'obre a part, com a la resta de la web: quant toca a cadascú, qui ha pagat i qui falta.
   L'altra vista, «Qui deu a qui», i tots els comptes són a diners.js */

/* buscar i filtrar per tipus: només mentre la pàgina és oberta.
   t = 'allotjaments', 'transports', un dels tipus de despesa o 'sense' (les reserves que encara no tenen el pagament posat)
   A part, si algú ha dit qui és (SOC), només surt el que va amb aquella persona, i els imports són la seva part */
var FIL = { q: '', t: '' };
function filtrat(){ return !!(FIL.q.trim() || FIL.t); }
/* per ensenyar-ne unes de concretes: si no van amb qui s'ha triat, es torna a tothom */
function calVeure(L){ FIL.q = FIL.t = ''; if (SOC && L.some(function(x){ return !passaFil(x.k, x.o); })) SOC = ''; }
function tipusId(k, o){ return k === 'despeses' ? subDe(o).sub : k === 'activitats' ? 'entrades' : k; }
function textCerca(k, o){ var n = dataDe(k, o), P = k === 'despeses' ? [subDe(o).n, o.ciutat, o.moneda] : k === 'transports' ? [o.tipus, 'transport', o.companyia, textNumsVol(o), o.plataforma, o.notes, o.tornada && o.tornada.activa && textNumsVol(o.tornada)] : [o.tipus, k === 'allotjaments' ? 'allotjament' : 'activitat', o.ciutat, o.adreca, o.plataforma, o.notes];
  return pla([titolDe(k, o)].concat(P, pagadorsDe(k, o), (o.reserves || []).map(function(r){ return r.localitzador; }), n == null ? [] : [curtDia(n), llarga(n)]).filter(Boolean).join(' ').replace(/[’'·]/g, ' ')); }
/* tots = sense mirar quin tipus hi ha triat */
function passaFil(k, o, tots){ if (!tots && FIL.t && (FIL.t === 'sense' ? !faltaPag(k, o) : tipusId(k, o) !== FIL.t)) return false;
  if (SOC && gentDe(k, o).indexOf(SOC) < 0 && pagadorsDe(k, o).indexOf(SOC) < 0) return false;
  var W = pla(FIL.q).replace(/[’'·]/g, ' ').split(/\s+/).filter(Boolean); if (!W.length) return true; var t = ' ' + textCerca(k, o); return W.every(function(w){ return t.indexOf(w) >= 0; }); }
function llistaFil(tots){ var L = []; KS_RES.forEach(function(k){ reals(k).forEach(function(o){ if (passaFil(k, o, tots)) L.push({ k: k, o: o, n: dataDe(k, o) }); }); }); despesesDia().forEach(function(g){ if (passaFil('despeses', g, tots)) L.push({ k: 'despeses', o: g, n: dn(g.data) }); }); return L; }
/* el que val per a la llista: tot l'import o, si es mira una persona, la seva part */
function valD(x){ return SOC ? partDe(x.k, x.o, SOC) : importDe(x.k, x.o); }
function sumaD(L){ return L.reduce(function(a, x){ return a + valD(x); }, 0); }
function quantsFalten(L){ return L.reduce(function(a, x){ return a + (alFinal(x.k, x.o) ? 0 : partsDe(x.k, x.o).filter(function(p){ return !p.fet && p.q > .004; }).length); }, 0); }

function pintarDespeses(){
  if (!hiHaDespeses()) return '<div class="bar bar-d"><h2>Despeses</h2></div><div class="empty">Encara no hi ha cap despesa. Toca el botó verd per apuntar un allotjament, un vol, un sopar, un taxi… i la web et dirà qui deu a qui.</div>';
  if (SOC && membres().indexOf(SOC) < 0) SOC = '';
  if (FIL.t && !llistaFil().length && !FIL.q.trim()) FIL.t = '';   // ja no en queda cap d'aquell tipus
  var X = deutes(), n = X.ara.filter(function(d){ return !SOC || d.de === SOC || d.a === SOC; }).length, b = function(v, t){ return '<button data-vm="' + v + '" aria-pressed="' + (VISTA_M === v) + '">' + segIc(v === 'llista' ? 'totes' : v) + t + '</button>'; };
  // al mòbil es veu una cosa o l'altra; a l'ordinador hi caben totes dues, de costat
  return '<div class="bar bar-d bar-v v-' + VISTA_M + '"><h2 class="nom-pc">Despeses</h2>' + quiEts() + '<div class="seg segv" role="group" aria-label="Què vols veure">' + b('llista', 'Totes') + b('deutes', 'Qui deu a qui' + (n ? '<i class="nb" title="' + plural(n, 'pagament pendent', 'pagaments pendents') + '">' + n + '</i>' : '')) + '</div></div>' +
    '<div class="dm v-' + VISTA_M + '"><div class="dm-l"><div id="dm_c">' + capLlista(X) + '</div>' + einesD() + '<div id="dm_l">' + cosLlista() + '</div></div>' +
    '<aside class="dm-q" aria-label="Qui deu a qui"><div class="dm-cap"><h3 class="dm-t">Qui deu a qui</h3>' + (potEditar() ? '<button type="button" class="dm-af" aria-haspopup="dialog"><span aria-hidden="true">＋</span>Afegir</button>' : '') + '</div>' + vistaDeutes(X) + '</aside></div>'; }
/* buscar */
function einesD(){
  return '<div class="df"><label class="df-q">' + ICO_LUPA + '<input type="search" id="df_q" value="' + esc(FIL.q) + '" placeholder="Buscar" aria-label="Buscar una despesa" autocomplete="off" enterkeyhint="search"></label><button type="button" class="df-x" data-dfx="q" aria-label="Deixar de buscar">✕</button></div>'; }
function capLlista(X){ return tiquet(X) + avisSense() + tiraTipus(); }
/* mentre s'escriu només es torna a pintar la llista (i el que suma): així el cursor no es mou del lloc */
function refaLlista(){ var c = $('#dm_c'), l = $('#dm_l'), t = $('.tt'), x = t && t.scrollLeft; if (!c || !l) return; c.innerHTML = capLlista(deutes()); l.innerHTML = cosLlista(); if (x && (t = $('.tt'))) t.scrollLeft = x; fotosHotels(); }

/* ---------- el bitllet ---------- */
/* el que costa el viatge i, a la matriu, el que surt per persona. A sota, quant queda per passar-vos: tocant-ho, qui deu a qui */
function tiquet(X){ if (filtrat()) return tiquetFil(); if (SOC) return tiquetMeu(X);
  var tot = totalViatge(), nM = membres().length || 1, q = function(L){ return L.reduce(function(a, d){ return a + d.q; }, 0); }, ara = q(X.ara), fi = q(X.fi), falten = ara + fi; if (!(tot > 0)) return '';
  var tornen = X.ara.reduce(function(a, d){ return a + d.L.reduce(function(b, y){ return b + (y.p.torna ? y.p.q : 0); }, 0); }, 0);   // el que es torna d'una reserva cancel·lada no és part del que costa el viatge
  var hi = X.ara.length || X.fi.length || X.fets.length, barra = hi ? '<i class="tk-p" aria-hidden="true">' + [['fet', Math.max(0, tot - falten + tornen)], ['ara', Math.max(0, ara - tornen)], ['fi', fi]].map(function(x){ return x[1] > .004 ? '<u class="' + x[0] + '" style="flex-grow:' + (x[1] / tot * 100).toFixed(2) + '"></u>' : ''; }).join('') + '</i>' : '';
  return '<div class="tk' + (hi ? ' amb-c' : '') + '"><div class="tk-a"><small>Cost del viatge</small><b>' + eurG(tot) + '</b></div><div class="tk-b"><small>Per persona</small><b>' + eurG(tot / nM) + '</b></div>' +
    (hi ? '<button type="button" class="tk-c" data-vm="deutes">' + barra + '<span>' + (falten > RES_ES ? 'Falten <b>' + eur(falten) + '</b> per passar-vos' : '✓ Ningú deu res') + '</span>' + CHEV + '</button>' : '') + '</div>'; }
/* els diners d'una persona, cada cosa a part: el que li costa el viatge; el que ha sortit del seu compte (que pot ser molt més, si ha avançat per als altres); el que ha de pagar ara, el que li han de tornar i el que es passarà al final */
function tiquetMeu(X){ var r = comptesPersona(X)[SOC], S = saldoDe(X, SOC, r), ara = Math.min(r.cost, r.paga), fi = Math.min(r.cost - ara, Math.max(0, -r.fi)), pg = Math.abs(r.pagat) < .005 ? 0 : r.pagat, altres = Math.max(0, r.saldo);
  var barra = r.cost > .004 ? '<i class="tk-p" aria-hidden="true">' + [['fet', r.cost - ara - fi], ['ara', ara], ['fi', fi]].map(function(x){ return x[1] > .004 ? '<u class="' + x[0] + '" style="flex-grow:' + (x[1] / r.cost * 100).toFixed(2) + '"></u>' : ''; }).join('') + '</i>' : '';
  return '<div class="tk amb-c tk-jo"><div class="tk-a"><small>Et costa el viatge</small><b>' + eurG(r.cost) + '</b></div><div class="tk-b"><small>Ha sortit del teu compte ' + infoBtn('El que has pagat fins ara, comptant el que has avançat per als altres i restant el que ja t’han tornat.<br><br>No és el que et costa: pots haver avançat 800 € i que la teva part sigui de 80 €.') + '</small><b>' + eurG(pg) + '</b>' + (altres > RES_ES ? '<em>' + eur(altres) + ' són dels altres</em>' : '') + '</div>' +
    '<button type="button" class="tk-c" data-vm="deutes">' + barra + (S.length ? '<span class="tk-l">' + S.map(function(x){ return '<span class="' + x[4] + '"><i aria-hidden="true">' + (x[4] === 'fi' ? ico('schedule') : '') + '</i><span>' + x[1] + (x[3] ? '<small>' + x[3].replace(/^ a /, 'a ') + '</small>' : '') + '</span><b>' + eur(x[2]) + '</b></span>'; }).join('') + '</span><span class="tk-v">Veure pagaments' + CHEV + '</span>' : '<span class="tk-s"><span>✓ Estàs al dia</span></span>' + CHEV) + '</button></div>'; }
/* amb la llista filtrada, el que suma el que s'hi veu */
function tiquetFil(){ var L = llistaFil(), tr = '<button type="button" class="df-tr" data-dfx="tot">Treure el filtre<i aria-hidden="true">✕</i></button></div></div>'; if (!L.length) return '';
  if (FIL.t === 'sense') return '<div class="tk tk-f"><div class="tk-a"><small>Falta posar el pagament</small><b>' + plural(L.length, 'reserva', 'reserves') + '</b></div><div class="tk-c"><span>' + (L.length > 1 ? 'Toca’n una per posar-lo' : 'Toca-la per posar-lo') + '</span>' + tr;
  var p = SOC, t = FIL.t ? nomTipusD(FIL.t).n : '', nM = membres().length || 1, q = FIL.q.trim(), tot = sumaD(L), f = quantsFalten(L);
  var tit = p ? (t ? t + ', la teva part' : 'La teva part') : t || plural(L.length, 'despesa', 'despeses');
  return '<div class="tk tk-f"><div class="tk-a"><small>' + esc(tit) + (q ? ' amb «' + esc(q) + '»' : '') + '</small><b>' + eurG(tot) + '</b></div><div class="tk-b"><small>' + (p ? 'De tots' : 'Per persona') + '</small><b>' + eurG(p ? L.reduce(function(a, x){ return a + importDe(x.k, x.o); }, 0) : tot / nM) + '</b></div>' +
    '<div class="tk-c"><span>' + punts([t || p ? plural(L.length, 'despesa', 'despeses') : '', f && !p ? (t || p ? 'fal' : 'Fal') + (f === 1 ? 'ta 1 pagament' : 'ten ' + f + ' pagaments') : '']) + '</span>' + tr; }
/* les reserves que encara no tenen el pagament posat (i que, per tant, no compten al total) */
function avisSense(){ if (FIL.t || SOC || FIL.q.trim()) return ''; var L = sensePag(), n = L.length; if (!n) return ''; var t = n === 1 ? titolDe(L[0].k, L[0].o) : n + ' reserves';
  return '<button type="button" class="av-sp" data-sensepag="1">' + ICO_TARG + '<span>' + (n === 1 ? faltaPag(L[0].k, L[0].o) + ' ' + (/qui ho paga$/.test(faltaPag(L[0].k, L[0].o)) ? 'de' : 'a') + ' <b>' + esc(t) + '</b>' : 'Falta posar el pagament de <b>' + t + '</b>') + '</span>' + CHEV + '</button>'; }

/* ---------- en què se'n va: un quadre per a cada tipus, del més gran al més petit ---------- */
function nomTipusD(id){ var c = CATS_RES.filter(function(x){ return x.k === id; })[0]; if (c && id !== 'activitats') return { n: c.p, ic: c.ic, c: c.c };
  return catsTot().slice(2).concat(despesesDia().map(subDe)).filter(function(x){ return x.sub === id; })[0] || SUBS_G[SUBS_G.length - 1]; }
function tiraTipus(){ var V = {}, R = []; llistaFil(true).forEach(function(x){ var t = tipusId(x.k, x.o); if (!V[t]) R.push(V[t] = { id: t, v: 0 }); V[t].v += valD(x); });
  if (R.length < 2 && !FIL.t || FIL.t === 'sense') return ''; R.sort(function(a, b){ return b.v - a.v; }); var mx = R[0].v || 1;
  return '<div class="tt' + (FIL.t ? ' tria' : '') + '" style="--n:' + (R.length < 9 ? R.length : Math.ceil(R.length / 2)) + ';--m:' + (R.length < 6 ? R.length : Math.ceil(R.length / 2)) + '" role="group" aria-label="Per tipus">' + R.map(function(x){ var c = nomTipusD(x.id), si = FIL.t === x.id;
    return '<button type="button" data-dft="' + esc(x.id) + '" aria-pressed="' + si + '" title="' + esc(c.n) + '" style="--c:' + c.c + ';--w:' + Math.max(4, x.v / mx * 100).toFixed(1) + '%"><i aria-hidden="true">' + icE(c.ic) + '</i><span>' + esc(curtCat(c.n)) + '</span><b>' + eur(x.v >= 100 ? Math.round(x.v) : x.v) + '</b></button>'; }).join('') + '</div>'; }

/* ---------- la llista ---------- */
function cosLlista(){ var L = llistaFil(), r = rang(), ini = !!r && dn(SV.avui()) >= r[0], R = L.filter(function(x){ return x.k !== 'despeses'; }), G = L.filter(function(x){ return x.k === 'despeses'; }), ca = FIL.t ? '' : seccioCanc();
  var a = seccioRes(R, !G.length), b = seccioDia(G, ini, !R.length), h = ini ? b + a : a + b;
  return h || ca ? h + ca : '<div class="empty df-res">' + (SOC ? 'No tens cap despesa' : 'No hi ha cap despesa') + (FIL.q.trim() ? ' amb «' + esc(FIL.q.trim()) + '»' : '') + '.<button type="button" class="chipbtn" ' + (filtrat() ? 'data-dfx="tot">Veure-les totes' : 'data-tothom="1">Veure les de tothom') + '</button></div>'; }
function capSec(t, v){ return '<div class="ds-cap"><h3>' + esc(t) + '</h3>' + (v == null ? '' : '<b>' + eur(v) + '</b>') + '</div>'; }
var DS_MAX = 10, DS_DIES = 5;
/* les reserves, per data: el que es paga abans de marxar */
function seccioRes(R, sola){ if (!R.length) return ''; if (!FIL.q.trim() && hiHaPaisos()) return seccioPaisos(R, sola); R.sort(function(a, b){ return (a.n == null) - (b.n == null) || a.n - b.n; });
  var tots = filtrat() || TG_TOT.res || R.length <= DS_MAX + 2;
  return '<section class="ds">' + (FIL.t && sola ? '' : capSec('Reserves', filtrat() && sola ? null : sumaD(R))) + '<div class="ds-cos">' + (tots ? R : R.slice(0, DS_MAX)).map(function(x){ return filaD(x.k, x.o, false); }).join('') + (tots ? '' : '<button type="button" class="linkbtn ds-mes" data-tgmes="res">Veure’n ' + (R.length - DS_MAX) + ' més</button>') + '</div></section>'; }
/* el dia a dia. Abans del viatge, en ordre; un cop ha començat, el més nou a dalt */
function seccioDia(G, ini, sola){ if (!G.length) return ''; var s = ini ? -1 : 1, avui = dn(SV.avui()), D1 = [];
  G.sort(function(a, b){ return (a.n == null) - (b.n == null) || s * (a.n - b.n) || s * (a.o.creat || '').localeCompare(b.o.creat || ''); }).forEach(function(x){ var u = D1[D1.length - 1]; if (u && u.n === x.n) u.L.push(x); else D1.push({ n: x.n, L: [x] }); });
  var tots = filtrat() || TG_TOT.dia || D1.length <= DS_DIES + 1, nom = function(n){ return n == null ? 'Sense data' : n === avui ? 'Avui' : n === avui - 1 ? 'Ahir' : dataLlarga(n); };
  return '<section class="ds">' + (FIL.t && sola ? '' : capSec('Dia a dia', filtrat() && sola ? null : sumaD(G))) + '<div class="ds-cos">' + (tots ? D1 : D1.slice(0, DS_DIES)).map(function(d){ return '<div class="ds-dia" id="dd-' + d.n + '"><span>' + esc(nom(d.n)) + '</span>' + (d.L.length > 1 ? '<b>' + eur(sumaD(d.L)) + '</b>' : '') + '</div>' + d.L.map(function(x){ return filaD(x.k, x.o, true); }).join(''); }).join('') +
    (tots ? '' : '<button type="button" class="linkbtn ds-mes" data-tgmes="dia">Veure els altres ' + (D1.length - DS_DIES) + ' dies</button>') + '</div></section>'; }

/* el dibuix d'una despesa: la foto de l'hotel, el logo de la companyia o la icona del que és. Si tothom ha pagat, un ✓ */
function mitjaD(k, o, ok){ var cl = ok ? ' ok" title="' + txOk() : '', f = k === 'allotjaments' && fotoHotel(o);
  if (k === 'allotjaments') return '<span class="dx-ic dx-fo' + cl + '" aria-hidden="true"><span class="ho-f' + (f ? ' ve' : '') + '" data-ho="' + esc(o.id) + '">' + (f ? imgHotel(f) : '') + '<i>' + icE(aIcon(o.tipus)) + '</i></span></span>';
  if (k === 'activitats' || k === 'despeses' && subDe(o).sub === 'entrades') return '<span class="dx-ic dx-fo' + cl + '" aria-hidden="true">' + miniRes(k === 'despeses' ? 'G' : 'X', o, icE(k === 'despeses' ? icDespesa(o) : icActiv(o.nom))).replace(' ho-p', '') + '</span>';
  return '<span class="dx-ic' + cl + '" aria-hidden="true"><span>' + (k === 'transports' ? icTram({ t: o }) : icE(k === 'despeses' ? icDespesa(o) : icActiv(o.nom))) + '</span></span>'; }
function txOk(){ return SOC ? 'Ja està pagat' : 'Tothom ha pagat'; }
/* Al mòbil, una línia per sentit. Cada nom es pot escurçar sense perdre la fletxa ni l'altre lloc. */
function titolFilaD(k, o){
  var nom = esc(titolDe(k, o));
  if (k !== 'transports' || modeDe(o.tipus) !== 'avio') return '<b>' + nom + '</b>';
  var r = o.tornada, linia = function(a, b){
    return '<span class="dx-sentit"><span>' + esc(a) + '</span> →\u00a0<span>' + esc(b) + '</span></span>';
  };
  return '<b class="dx-vol"><span class="dx-noms">' + nom + '</span><span class="dx-rutes" aria-hidden="true">' +
    linia(o.origen, o.desti) + (r && r.activa ? linia(r.origen || o.desti, r.desti || o.origen) : '') + '</span></b>';
}
/* una despesa, del tipus que sigui. dia = ja surt a sota del seu dia */
function filaD(k, o, dia){
  var t = tipusInfo(k, o), n = dataDe(k, o), tot = importDe(k, o), meu = SOC ? partDe(k, o, SOC) : 0, cad = cadascu(k, o), gent = gentDe(k, o), pg = pagadorsDe(k, o), parcial = gent.length && gent.length < membres().length, pend = k !== 'despeses' && resPendent(o), nits = k === 'allotjaments' ? dn(o.sortida) - dn(o.entrada) : 0;
  var fp = faltaPag(k, o), qui = pg.length ? (pend ? 'ho paga ' : 'ha pagat ') + iY(pg) : fp || tot ? '' : 'gratis', quants = parcial ? (k === 'despeses' ? 'entre ' : 'hi van ') + gent.length : '';
  var sub = [dia || n == null ? '' : curtDia(n), k === 'allotjaments' && nits > 0 ? plural(nits, 'nit', 'nits') : k === 'transports' && o.tornada && o.tornada.activa ? 'anada i tornada' : '', qui, quants, k === 'despeses' && o.moneda !== monedaBase() ? eur2(o.quant) + ' ' + o.moneda : ''].filter(Boolean);
  if (sub.length) sub[0] = String(sub[0]).replace(/^./, function(x){ return x.toUpperCase(); });
  var E = estatD(k, o, pend);
  return '<div class="dx" id="' + idD(k, o) + '" style="--c:' + t.c + '"><button type="button" class="dx-cap" data-dx="' + esc(k + ':' + o.id) + '" aria-haspopup="dialog">' + mitjaD(k, o, E.ok) +
    '<span class="dx-t">' + titolFilaD(k, o) + '<small>' + punts(sub) + '</small>' + (E.ok ? '<span class="sr">' + txOk() + '</span>' : '') + '</span>' +
    '<span class="dx-q">' + (tot || !fp ? '<b>' + (tot ? eur(SOC ? meu : tot) : 'Gratis') + '</b>' : '') + (tot && SOC ? Math.abs(tot - meu) > .004 ? '<small>de ' + eur(tot) + '</small>' : '' : tot && gent.length > 1 ? '<small>' + (cad != null ? eur(cad) + ' cadascú' : 'imports diferents') + '</small>' : '') + '</span>' + CHEV + (E.h ? '<span class="dx-e">' + E.h + '</span>' : '') + '</button></div>'; }
/* l'estat en un cop d'ull: si tothom ha pagat, un ✓ al dibuix; si no, les cares de qui falta. El que és «al final» en una despesa del dia a dia és el normal i no es diu.
   Si s'ha dit qui ets, només compta el teu: el que has de pagar i el que et deuen */
function estatD(k, o, pend){
  var P = partsDe(k, o).filter(function(p){ return p.q > .004; }), F = P.filter(function(p){ return !p.fet && (!SOC || p.a === SOC); }), J = SOC ? P.filter(function(p){ return !p.fet && p.de === SOC; }) : [], h = '';
  var qui = F.map(function(p){ return p.de; }).filter(function(m, i, L){ return L.indexOf(m) === i; }), MAX = 7, mes = qui.length > MAX ? qui.length - MAX + 1 : 0;
  /* quants han pagat: comptant-hi qui ho ha avançat, com a l'itinerari. Si s'ha dit qui ets i ho heu avançat més d'un, només els que et paguen a tu */
  var pg = pagadorsDe(k, o), gent = gentDe(k, o), tots = SOC && pg.length > 1 ? unics(P.filter(function(p){ return p.a === SOC; }).map(function(p){ return p.de; })).length + (gent.indexOf(SOC) >= 0 ? 1 : 0) : gent.length, ok = Math.max(0, tots - qui.length);
  if (F.length && !alFinal(k, o)) h = '<span class="dx-f"><span class="cars" aria-hidden="true">' + qui.slice(0, mes ? MAX - 1 : MAX).map(function(m){ return cara(m, 'ara'); }).join('') + (mes ? '<i class="cara ara">+' + mes + '</i>' : '') + '</span><span class="an-b dx-an">' + anellPagat(ok, tots) + '<span>' + txPagat(ok, tots) + ' <em>(falten <b>' + eur(F.reduce(function(a, p){ return a + p.q; }, 0)) + '</b>)</em></span></span></span>';
  else if (F.length + J.length && alFinal(k, o) && k !== 'despeses') h = '<span class="dx-n">Es paga al final del viatge</span>';
  if (J.length && !alFinal(k, o)) h = '<span class="dx-f">Has de pagar-ho a ' + esc(iY(J.map(function(p){ return p.a; }).filter(function(m, i, L){ return L.indexOf(m) === i; }))) + '</span>' + h;
  if (faltaPag(k, o)) h += '<span class="dx-l fp">' + ICO_TARG + faltaPag(k, o) + '</span>';
  if (pend) h += '<span class="dx-l' + (pend.tard ? ' ko' : '') + '">' + RELL + (pend.d == null ? 'Reserva per pagar' : pend.tard ? 'S’havia de pagar el ' + curtDia(pend.d) : 'Per pagar fins al ' + curtDia(pend.d)) + '</span>';
  return { ok: P.length > 0 && !F.length && !J.length, h: h }; }

/* ---------- una despesa, sola ----------
   Tot el que és dels diners: quant costa, qui ho ha avançat i qui li ha tornat la seva part. Els bitllets, l'adreça i la resta són a la reserva (fitxa.js) */
function obreDespesa(k, o){ var esG = k === 'despeses', ref = k + '|' + esc(o.id), n = dataDe(k, o), r = esG ? null : reservaDe(cardId(KIND[k], o.id)), pot = esG || potEditar();
  obrirFull(titolDe(k, o), '<section class="dp">' + cosDespesa(k, o) + '</section>', (esG ? '<button type="button" class="btn sec" data-repdesp="' + esc(o.id) + '">Repetir</button>' : '<button type="button" class="btn sec" data-resdesp="' + ref + '">Veure la reserva</button>') + '<span class="sp"></span>' + (pot ? '<button type="button" class="btn pri" ' + (esG ? 'data-desp="' + esc(o.id) + '"' : 'data-obre="' + KIND[k] + ':' + esc(o.id) + '"') + '>Editar</button>' : ''));
  var sh = $('.sheet'), s = document.createElement('p'), h = sh.querySelector('header'); sh.classList.add('dp-f'); sh.dataset.dp = k + ':' + o.id; s.className = 'll-s';
  s.innerHTML = '<span>' + punts([n == null ? '' : esc(fdM(n)), esG ? esc(subDe(o).n) : k === 'allotjaments' && dn(o.sortida) > n ? nitsT(dn(o.sortida) - n) : k === 'transports' && o.tornada && o.tornada.activa ? 'anada i tornada' : ''], true) + '</span>';
  if (r) { posaCoberta(sh, r, s); var e = sh.querySelector('.cob-e'); if (e) e.remove(); }   // la foto es canvia a la reserva, no aquí
  else { h.classList.add('dp-h0'); h.style.setProperty('--c', subDe(o).c); h.insertAdjacentHTML('afterbegin', '<span class="dx-ic" aria-hidden="true"><span>' + icE(icDespesa(o)) + '</span></span>'); h.querySelector('h2').appendChild(s); }
  $$('.fr-ax', sh).forEach(ajustaArxius); if (esG && (o.arxius || []).length) setTimeout(function(){ if (sh.isConnected) preparaFitxers(o.arxius); }, 350); }
function cosDespesa(k, o){
  var TP = partsDe(k, o).filter(function(p){ return p.q > .004; }), P = TP.filter(function(p){ return !p.dif; }), dif = TP.filter(function(p){ return p.dif; })[0], fi = alFinal(k, o), cad = cadascu(k, o), gent = gentDe(k, o), pg = pagadorsDe(k, o), falten = {}, esG = k === 'despeses', tot = importDe(k, o), base = monedaBase(), fp = faltaPag(k, o), h;
  TP.forEach(function(p){ if (!p.fet) falten[p.de] = 1; }); var nF = Object.keys(falten).length, fets = gent.length - nF;
  h = fp && !tot ? '' : '<div class="dp-q"><b>' + (tot ? eurG(tot) : 'Gratis') + '</b>' + (tot && gent.length > 1 ? '<span>' + (cad != null ? '<b>' + eur(cad) + '</b> cadascú' : 'Cadascú té el seu import') + (gent.length < membres().length ? '<small>entre ' + gent.length + '</small>' : '') + '</span>' : '') +
    (esG && o.moneda !== base ? '<small>' + esc(eur2(o.quant) + ' ' + o.moneda + ', a ' + (+o.canvi || 0).toLocaleString('ca-ES', { maximumFractionDigits: 4, useGrouping: 'always' }) + ' ' + o.moneda + ' per ' + base) + '</small>' : '') + '</div>';
  // qui ho ha avançat i, si és una reserva, si ja l'ha pagada a l'hotel o a la companyia
  h += fp ? '<div class="dx-r rsv"><span>' + fp + '</span>' + (potEditar() ? '<button class="chipbtn marcar" data-posapag="' + k + '|' + esc(o.id) + '">Posar-lo ara</button>' : '') + '</div>' : '';
  h += esG ? pg.length ? '<div class="dp-a">' + cara(pg[0], 'paga') + '<span><b>' + esc(pg[0]) + '</b> ho ha avançat</span></div>' : '' : liniesReserva(k, o);
  if (!TP.length) h += pg.length && gent.length && tot ? '<p class="dx-p">Només hi participa ' + esc(iY(gent)) + ': no hi ha res a repartir.</p>' : '';
  else if (fi) h += '<div class="dp-e"><b>' + (nF ? 'Es descompta al final del viatge' : 'Ja està tot pagat') + '</b></div><div class="cares">' + P.filter(function(p){ return !p.fet; }).map(function(p){ return xip(p, cad == null, true); }).join('') + pg.filter(function(m){ return gent.indexOf(m) >= 0; }).map(xipPagador).join('') + P.filter(function(p){ return p.fet; }).map(function(p){ return xip(p, cad == null, true); }).join('') + '</div>' +
      (nF ? '<p class="dx-nota">Ningú ha de pagar res encara. <button type="button" class="linkbtn" data-vm="deutes">Qui deu a qui</button></p>' : '');
  else { h += nF ? '<div class="dp-e"><b>' + fets + ' de ' + gent.length + ' han pagat</b><i aria-hidden="true"><u style="width:' + (fets / gent.length * 100).toFixed(1) + '%"></u></i></div>' : '<div class="dp-e ok"><b>✓ Tothom ha pagat</b></div>';
    pg.forEach(function(a){ var L = P.filter(function(p){ return p.a === a; }); if (!L.length) return;
      if (pg.length > 1) h += '<p class="dx-p">Paguen a <b>' + esc(a) + '</b></p>';
      h += '<div class="cares">' + L.filter(function(p){ return !p.fet; }).map(function(p){ return xip(p, cad == null); }).join('') + (gent.indexOf(a) >= 0 ? xipPagador(a) : '') + L.filter(function(p){ return p.fet; }).map(function(p){ return xip(p, cad == null); }).join('') + '</div>'; });
    if (P.some(function(p){ return !p.fet; })) h += '<p class="dx-nota">Toca qui ja hagi pagat.</p>'; }
  // dues reserves a preus diferents: qui la va treure més barata compensa l'altre
  if (dif) h += '<p class="dx-p">La reserva ' + esc(deN(dif.de)) + ' va sortir més barata: ' + (fi && !dif.fet ? 'al final compensa' : 'paga') + ' <b>' + eur(dif.q) + '</b> a <b>' + esc(dif.a) + '</b> i així a tothom li costa igual.</p>' + (fi && !dif.fet ? '' : '<div class="cares">' + xip(dif, true) + '</div>');
  return h + (esG ? fitxersRes({ o: o, k: 'G' }) : ''); }

/* des de la finestra d'una despesa es marca un pagament (o es desfà, o es posa el que falta) en una altra finestra: en acabar, o si es deixa córrer, es torna on s'era */
var DP_TORNA = null, tancarAbansDp = tancar, previsAbansDp = VW.previsualitza, errorAbansDp = VW.errorDesant;
function tornaDp(){ var t = DP_TORNA, o; DP_TORNA = null; if (!t || TAB !== 'desp') return; o = t.canc ? trobaCanc(t.k, t.id) : trobaD(t.k, t.id); if (o) (t.canc ? obreCancellada : obreDespesa)(t.k, o); }
tancar = function(){ if (SALTA_TANCAR) { tancarAbansDp.apply(this, arguments); return; } if ($('.sheet.dp-f')) DP_TORNA = null; tancarAbansDp.apply(this, arguments); tornaDp(); };   // si el que es tanca és la mateixa despesa, no es torna a obrir
VW.previsualitza = function(){ previsAbansDp.apply(this, arguments); if (!SENSE_PREVIS) tornaDp(); };   // el canvi ja es veu mentre es desa
VW.errorDesant = function(){ errorAbansDp.apply(this, arguments); var sh = $('.sheet.dp-f'), p = sh && sh.dataset.dp.split(':'); if (!p) return; DP_TORNA = { k: p[0], id: p.slice(1).join(':'), canc: sh.classList.contains('canc') }; tancarPle(); pintar(); tornaDp(); };
document.addEventListener('click', function(e){ var sh = e.target.closest && e.target.closest('.sheet.dp-f'); if (!sh) return; var b = e.target.closest('[data-marcar],[data-marcac],[data-pagres],[data-desfer],[data-posapag],[data-cancela]'), p = sh.dataset.dp.split(':');
  if (b) DP_TORNA = { k: p[0], id: p.slice(1).join(':'), canc: sh.classList.contains('canc') };
  else if (e.target.closest('[data-vm]')) tancar(); }, true);

/* una reserva cancel·lada: el que ha costat i el que s'ha de tornar (el que hi diu surt de cancellar.js) */
function obreCancellada(k, o){ var c = costCanc(o), t = totalItem(o), n = dn(o.cancellada.data);
  var ref = k + '|' + esc(o.id), R = potEditar() && (o.reserves || []).some(function(r){ return num(r.preu) > 0; });
  obrirFull(titolDe(k, o), '<section class="dp"><div class="dp-q"><b>' + eurG(c) + '</b>' + '<span>' + (t > .004 ? 'dels ' + eur(t) + ' que costava' : '') + (R ? '<button type="button" class="linkbtn" data-cancela="' + ref + '">Corregir-ho</button>' : '') + '</span></div>' + detallCanc(k, o, partsCanc(k, o), movsCanc(k, o)) + '</section>',
    potEditar() ? '<button type="button" class="btn del" data-elimcanc="' + ref + '">' + ICO_PAPERERA + 'Eliminar-la</button><span class="sp"></span><button type="button" class="btn sec" data-recupera="' + ref + '">Recuperar-la</button>' : '');
  var sh = $('.sheet'), h = sh.querySelector('header'), s = document.createElement('p'); sh.classList.add('dp-f', 'canc'); sh.dataset.dp = k + ':' + o.id; s.className = 'll-s'; s.textContent = 'Cancel·lada el ' + curtDia(n); h.classList.add('dp-h0'); h.style.setProperty('--c', '#7D8896'); h.insertAdjacentHTML('afterbegin', '<span class="dx-ic" aria-hidden="true"><span>' + icE(tipusInfo(k, o).ic) + '</span></span>'); h.querySelector('h2').appendChild(s); }

/* porta a una despesa de la llista i l'obre */
function anarDespesa(k, o){ calVeure([{ k: k, o: o }]); TG_TOT[k === 'despeses' ? 'dia' : 'res'] = 1; posaVista('llista'); anarPestanya('desp');
  var x = document.getElementById(idD(k, o)); if (!x) { aDalt(); return; } x.scrollIntoView({ block: 'center' }); x.classList.add('flash'); obreDespesa(k, o); }

/* les despeses d'un dia (des del calendari) */
function anarDiaDesp(n){ calVeure(despesesDia().filter(function(g){ return dn(g.data) === n; }).map(function(g){ return { k: 'despeses', o: g }; })); TG_TOT.dia = 1; posaVista('llista'); anarPestanya('desp'); var x = document.getElementById('dd-' + n); if (!x) return; x.scrollIntoView({ block: 'center' }); x.classList.add('flash'); while ((x = x.nextElementSibling) && x.classList.contains('dx')) x.classList.add('flash'); }

document.addEventListener('click', function(e){
  var t = e.target.closest && e.target.closest('[data-dx],[data-dft],[data-dfx],[data-sensepag],[data-repdesp],[data-resdesp],[data-diadesp]'); if (!t || !D) return; var d = t.dataset, p, o, x;
  if (d.diadesp) anarDiaDesp(+d.diadesp);
  else if (d.dx) { p = d.dx.split(':'); o = trobaD(p[0], p.slice(1).join(':')); if (o) obreDespesa(p[0], o); }
  else if (d.dft) { x = $('.tt').scrollLeft; FIL.t = FIL.t === d.dft ? '' : d.dft; repinta(); if ($('.tt')) $('.tt').scrollLeft = x; }
  else if (d.dfx) { FIL.q = ''; if (d.dfx === 'tot') FIL.t = ''; repinta(); }
  else if (d.sensepag) { x = sensePag(); if (x.length === 1 && potEditar()) posarPagament(x[0].k, x[0].o.id); else if (x.length) { FIL.t = 'sense'; repinta(); } }
  else if (d.repdesp) { o = trobaD('despeses', d.repdesp); if (o) formDespesa(null, null, subDe(o).sub, null, o); }
  else if (d.resdesp) { p = d.resdesp.split('|'); obreReserva([cardId(KIND[p[0]], p.slice(1).join('|'))]); } });
/* buscar */
var CERCA_T = null;
document.addEventListener('input', function(e){ if (e.target.id !== 'df_q') return; FIL.q = e.target.value; clearTimeout(CERCA_T); CERCA_T = setTimeout(refaLlista, 90); });
document.addEventListener('keydown', function(e){ if (e.target.id !== 'df_q') return; if (e.key === 'Enter') e.target.blur(); else if (e.key === 'Escape') { e.stopPropagation(); FIL.q = e.target.value = ''; refaLlista(); e.target.blur(); } });

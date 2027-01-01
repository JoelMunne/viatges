/* =================== AVUI ===================
   Només els dies del viatge, a dalt de l'itinerari: el que toca avui i en quin ordre. El que ve ara porta el compte enrere, el codi i el bitllet; l'allotjament, com arribar-hi i l'adreça en gran per ensenyar-la al taxista.
   Les hores es comparen amb les del telèfon, que en viatjar es posa sol a l'hora d'allà on és. */
SV.ara = function(){ var d = new Date(); return d.getHours() * 60 + d.getMinutes(); };   // minuts des de mitjanit
function enViatge(){ var r = D && rang(), n = dn(SV.avui()); return r && n >= r[0] && n <= r[1] ? n : null; }
var ICO_COPIA = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.500" y="8.500" width="12" height="12" rx="2.500"/><path d="M15.500 5.500V5A1.500 1.500 0 0 0 14 3.500H5A1.500 1.500 0 0 0 3.500 5v9A1.500 1.500 0 0 0 5 15.500h.500"/></svg>';
var ICO_ANAR = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M20.700 3.300a1 1 0 0 0-1.080-.22l-16 6.500a1 1 0 0 0 .1 1.890l6.200 1.840 1.840 6.200a1 1 0 0 0 1.890.1l6.500-16a1 1 0 0 0-.45-1.310z" transform="translate(-.6 .8)"/></svg>';
var ICO_TAXI = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11.500 6.700 7A2 2 0 0 1 8.600 5.700h6.800A2 2 0 0 1 17.300 7l1.700 4.500M10.300 5.500v-2h3.400v2M4.500 11.500h15a1.500 1.500 0 0 1 1.500 1.500v4.500H3V13a1.500 1.500 0 0 1 1.500-1.500zM5.500 17.500V20M18.500 17.500V20M7 14.500h.01M17 14.500h.01"/></svg>';
function estonaT(m){ return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + ('0' + m % 60).slice(-2) : ''); }   // «17 h 05», «5 h»
function nomTipus(t){ t = String(t || 'Trajecte').split('/')[0].trim(); return /^altres?$/i.test(t) ? 'Trajecte' : t; }

/* Seguiment només el dia de sortida local de cada tram. */
function trososVol(l){
  if(!l||l.t.pla||l.t.cancellada||modeDe(l.t.tipus)!=='avio'||l.d0==null)return null;
  var avui=dn(SV.avui());
  if(avui<l.d0||avui>l.d1)return null;
  var tramsDia=avTrams(l).filter(function(x){return x.dia===avui;});
  if(!tramsDia.length)return null;
  return tramsDia.filter(function(x){return x.num;}).map(function(x){
    return {n:x.num,t:x.ruta,surt:x.surt,u:'https://www.flightradar24.com/data/flights/'+encodeURIComponent(x.num.toLowerCase())};
  });
}
function seguirVol(l, gran){ var T = trososVol(l); if (!T || !T.length && !potEditar()) return ''; var ic = ico('flight');
  if (!T.length) return gran ? '<button type="button" class="fr-on fr-sg" data-obre="T:' + esc(l.t.id) + '"><i aria-hidden="true">' + ic + '</i><span>Afegir el número de vol<small>Per saber si va en hora</small></span>' + CHEV + '</button>' : '<button type="button" class="chipbtn" data-obre="T:' + esc(l.t.id) + '">' + ic + ' Posar-hi el número per seguir-lo</button>';
  /* abans de sortir, el que es vol saber és si va en hora i quina porta té; després, on és l'avió */
  var web = function(x){ return 'https://www.google.com/search?q=' + encodeURIComponent(x.n + ' flight status'); }, lli = function(u, i, t, s){ return '<a class="fr-on" target="_blank" rel="noopener" href="' + u + '"><i aria-hidden="true">' + ico(i) + '</i><span>' + t + '<small>' + esc(s) + '</small></span>' + ICO_FORA + '</a>'; }, ara = SV.ara();
  return T.map(function(x){ if (gran) return '<div class="fr-2">' + lli(web(x), 'schedule', 'Hora i porta', x.n) + lli(x.u, 'flight', 'On és l’avió', x.n) + '</div>'; var va = x.surt && ara > hm(x.surt) + 30; return '<a class="chipbtn" target="_blank" rel="noopener" href="' + (va ? x.u : web(x)) + '">' + ic + ' ' + esc(x.n) + (va ? ': on és' : ': hora i porta') + '</a>'; }).join(''); }

/* què hi ha avui: { h: a quina hora, fet, que: [text gran, text petit] a la dreta, … } */
function filesAvui(n, Q){ var ara = SV.ara(), L = [], ult = null, copia = function(o, t){ return (o.reserves || []).map(function(r){ return r.localitzador; }).filter(function(c, i, A){ return c && A.indexOf(c) === i; }).slice(0, 2).map(function(c){ return '<button type="button" class="chipbtn" data-copia="' + esc(c) + '" title="Copiar">' + t + ' <b>' + esc(c) + '</b> ' + ICO_COPIA + '</button>'; }).join(''); };
  var arx = function(o){ var A = (o.arxius || []).filter(function(a){ return a.id; }); return A.slice(0, 3).map(function(a){ return '<button type="button" class="chipbtn" data-fitxer="' + esc(a.id) + '" title="' + esc(a.nom) + '">' + CLIP + ' ' + (A.length === 1 ? 'Bitllet' : esc(String(a.nom).replace(/^[A-Z]\d+ - /, '').replace(/\.\w+$/, '').slice(0, 22))) + '</button>'; }).join(''); };
  Q.T.forEach(function(l){ var surt = l.d0 === n, arriba = l.d1 === n; if (!surt && !(arriba && l.d0 < n) && !(l.d0 < n && n < l.d1)) return; var m0 = l.h0 ? hm(l.h0) : null, m1 = l.h1 ? hm(l.h1) + (l.d1 - n) * 1440 : null, x = { id: idTram(l), h: surt ? m0 != null ? m0 : l.hs || 1 : m1 != null ? m1 : 600, veh: l.t.tipus, tr: l, t: nomTipus(l.t.tipus) + ' a ' + nomCurt(l.de || '?') };
    var hores = [l.h0, l.h1].filter(Boolean).map(esc).join(' – ') + (l.d1 > l.d0 && l.h1 ? '<sup>+' + (l.d1 - l.d0) + '</sup>' : ''); x.s = [hores, esc(duraT(l)), escalesDe(l).length && / \+ /.test(l.num || '') ? '' : esc([l.t.companyia, l.num].filter(Boolean).join(' ')), esc(textEscales(l)), l.t.pla ? 'per reservar' : ''].concat(surt && l.t.mes && !l.torn ? [l.t.mes.checkin ? '<b>cal ser-hi a les ' + esc(l.t.mes.checkin) + '</b>' : '', l.t.mes.recull ? 'us recullen a l’hotel' : '', l.t.mes.seients ? 'seients ' + esc(l.t.mes.seients) : ''] : []);
    if (surt && m0 != null && ara < m0) x.que = [estonaT(m0 - ara), 'per sortir']; else if (m1 != null ? ara < m1 : surt && m0 != null && ara < m0 + 90) x.que = ['De camí', l.h1 ? 'arriba ' + (l.d1 > n ? l.d1 === n + 1 ? 'demà, ' : curtDia(l.d1) + ', ' : 'a les ') + l.h1 : '']; else if (m0 != null || m1 != null) x.fet = 1;
    if (surt && m0 == null) delete x.que; x.b = seguirVol(l) + (surt ? ckHtml(l, 'avui') : '') + copia(l.t, 'Codi') + arx(l.t) + (surt && !l.torn && l.t.mes && l.t.mes.sortida ? botoAnar(l.t.mes.sortida + ', ' + (l.o || '')) : ''); if (l.d0 < n && !arriba) x.fet = 0; L.push(x); ult = l; });
  aLloguer(n).forEach(function(x){ var m = x.hora ? hm(x.hora) : null, on = x.fi ? x.t.desti || x.t.origen : (x.t.mes || {}).sortida || x.t.origen; L.push({ id: x.id, h: x.h, veh: x.t.tipus, tr: { t: x.t }, t: x.tit, s: [esc(x.hora)].concat(x.s.map(function(y){ return esc(y || ''); })), que: m != null && ara < m ? [estonaT(m - ara), x.fi ? 'per tornar-' + (/^les/.test(elVehicle(x.t)) ? 'les' : /^la/.test(elVehicle(x.t)) ? 'la' : 'lo') : 'per recollir-' + (/^les/.test(elVehicle(x.t)) ? 'les' : /^la/.test(elVehicle(x.t)) ? 'la' : 'lo')] : null, fet: m != null && ara > m + 60 ? 1 : 0, b: copia(x.t, 'Codi') + (x.fi ? '' : arx(x.t)) + ((x.t.mes || {}).tel ? '<a class="chipbtn" href="tel:' + esc(String(x.t.mes.tel).replace(/[^\d+]/g, '')) + '">Trucar-hi</a>' : '') + (on ? botoAnar([x.t.companyia, on].filter(Boolean).join(', ')) : '') }); });
  (Q.A[n] || []).forEach(function(a){ var o = llista('activitats').filter(function(y){ return cardId('X', y.id) === a.id; })[0] || llista('despeses').filter(function(y){ return cardId('G', y.id) === a.id; })[0] || {}, m = a.hora ? hm(a.hora) : null, m1 = m != null && a.fi ? hm(a.fi) + (a.fi <= a.hora ? 1440 : 0) : null, ja = m1 != null && ara >= m && ara < m1; L.push({ id: a.id, h: m != null ? m : 720, ic: a.ic || a.i, act: a, cl: 'pla', t: a.nom, s: [esc((a.hora || '') + (a.fi ? ' – ' + a.fi : ''))].concat((a.s || []).map(esc)), ja: ja, que: m != null && ara < m ? [estonaT(m - ara), 'per començar'] : ja ? [estonaT(m1 - ara), 'per acabar'] : null, fet: m != null && (m1 != null ? ara >= m1 : ara > m + 180), b: (o.pla ? '' : copia(o, 'Codi') + arx(o)) + (o.puntTrobada ? botoAnar(o.puntTrobada + (o.ciutat ? ', ' + o.ciutat : '')) : '') }); });
  /* el dia que es deixa un allotjament, fins a quina hora s'hi pot estar */
  llista('allotjaments').forEach(function(a){ if (a.pla || !a.horaSortida || dn(a.sortida) !== n) return; var m = hm(a.horaSortida), v = Q.T.filter(function(l){ return l.d0 === n && l.h0; }).map(function(l){ return hm(l.h0); }); L.push({ id: cardId('A', a.id), h: Math.min.apply(null, [m].concat(v)) - 1, ic: aIcon(a.tipus), fo: ['A', a], cl: 'surt', t: 'Deixar ' + (a.nom || 'l’allotjament'), s: ['fins a les ' + esc(a.horaSortida)], que: ara < m ? [estonaT(m - ara), 'per sortir'] : null, fet: ara >= m, b: '' }); });
  /* on es dorm aquesta nit (si es passa viatjant, ja ho diu el trajecte) */
  var nit = Q.T.some(function(l){ return l.d0 <= n && n < l.d1; }), a = hotelNit(n), P = Q.N.filter(function(x){ return x.t === 'parada' && x.de <= n && n < x.a; })[0], ul = rang()[1];
  if (a && !a.pla) { var e = dn(a.entrada), s = dn(a.sortida), k = s - e, pend = e === n && resPendent(a), fp = faltaPag('allotjaments', a); L.push({ id: cardId('A', a.id), h: 1400, ic: aIcon(a.tipus), fo: ['A', a], cl: 'llit', t: a.nom || 'Allotjament', s: [e === n ? a.horaEntrada ? 'Hi entreu des de les ' + esc(a.horaEntrada) : 'Hi entreu avui' : 'Hi dormiu', k > 1 ? e === n ? nitsT(k) : s === n + 1 ? 'última nit' : 'nit ' + (n - e + 1) + ' de ' + k : '', pend && !fp ? 'per pagar: ' + esc(eur(totalItem(a))) : ''], b: botoAnar([a.nom, a.adreca || a.ciutat].filter(Boolean).join(', ')) + '<button type="button" class="chipbtn" data-taxi="' + esc(a.id) + '">' + ICO_TAXI + ' Per al taxista</button>' + (e === n ? copia(a, 'Reserva') : '') }); }
  else if (!nit && n < ul) { var b = P && P.B.filter(function(y){ return y.de <= n && n < y.a; })[0], j = Q.N.map(function(x, i){ return x.t === 'falta' && x.B.some(function(y){ return y.de <= n && n < y.a; }) ? i : -1; }).filter(function(i){ return i >= 0; })[0];
    L.push({ h: 1400, ic: '🌙', cl: 'sense', t: 'Encara no sabeu on dormiu', s: [], b: b ? '<button type="button" class="chipbtn cer" ' + cercaLlit(P.c, n, b.a) + '>' + ICO_LUPA + 'Buscar</button>' : j != null ? botoIdees('f-' + j) : '' }); }
  L.sort(function(x, y){ return x.h - y.h; }); return L; }
function botoAnar(q){ return '<a class="chipbtn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(q) + '">' + icoGM('anar') + ' Com arribar-hi</a>'; }
/* demà, en una línia: el primer que toca (sortir, arribar d'un trajecte de nit o fer un pla) */
function demaT(n, Q){ if (n > rang()[1]) return null; var E = [], L = llocDia(n, Q), min = function(s){ return s.charAt(0).toLowerCase() + s.slice(1); };
  Q.T.forEach(function(l){ var a = nomCurt(l.de || '?'); if (l.d0 === n) E.push([l.h0 ? hm(l.h0) : 1, l.h0, min(nomTipus(l.t.tipus)) + ' a ' + a, 'més']); else if (l.d1 === n && l.d0 < n) E.push([l.h1 ? hm(l.h1) : 0, l.h1, 'arribeu a ' + a, 'cosa més']); });
  aLloguer(n).forEach(function(x){ E.push([x.h, x.hora, min(x.tit), 'més']); });
  (Q.A[n] || []).forEach(function(a){ E.push([a.hora ? hm(a.hora) : 720, a.hora, a.nom, 'més']); }); E.sort(function(a, b){ return a[0] - b[0]; });
  var x = E[0], m = E.length - 1; if (!x) return L.nom ? 'Dia lliure a ' + nomCurt(L.nom) : ''; return (x[1] ? x[1] + ', ' : '') + x[2] + (m ? ' i ' + m + ' ' + (x[3] === 'més' ? 'més' : m > 1 ? 'coses més' : 'cosa més') : ''); }
function llistaAvui(n, Q){ var L = filesAvui(n, Q), prim = L.filter(function(x){ return !x.fet && x.cl !== 'llit'; })[0], dm = demaT(n + 1, Q);
  return L.map(function(x){ var S = x.s.filter(Boolean), cos = (x === prim && x.que ? '<span class="av-prop">' + (x.ja||x.que[0]==='De camí'?'Ara':'A continuació') + '</span>' : '') + '<b>' + esc(x.t) + '</b>' + (S.length ? '<small>' + punts(S, true) + '</small>' : '');
    return '<li class="av-f av-' + (x.cl || 'via') + (x.fet ? ' fet' : '') + (x === prim ? ' ara' : '') + '">' + '<i class="av-ic ' + (x.veh ? 'm-' + modeDe(x.veh) : x.cl === 'pla' ? 'c-X' : 'c-A') + '" aria-hidden="true">' + (x.tr ? icTram(x.tr) : x.act ? miniAct(x.act) : x.fo ? miniRes(x.fo[0], x.fo[1], icE(x.ic)) : icE(x.ic)) + '</i>' +
      (x.id ? '<button type="button" class="av-x" data-cres="' + x.id + '">' + cos + '</button>' : '<span class="av-x">' + cos + '</span>') + (x.fet ? '<em class="av-ok" title="Fet">✓</em>' : x.que ? '<em class="av-q"><b>' + esc(x.que[0]) + '</b>' + (x.que[1] ? '<small>' + esc(x.que[1]) + '</small>' : '') + '</em>' : '') + (x.b && (!x.fet || x.tr) ? '<span class="av-b">' + x.b + '</span>' : '') + '</li>'; }).join('') +
    (dm ? '<li class="av-f dema"><i class="av-ic" aria-hidden="true">' + ico('event') + '</i><button type="button" class="av-x" data-avdia="' + (n + 1) + '"><b>Demà</b><small>' + esc(dm) + '</small></button>' + CHEV + '</li>' : ''); }
function targetaAvui(){ var n = enViatge(); if (n == null) return ''; var Q = dadesCal(), L = llocDia(n, Q), S = Q.T.filter(function(l){ return l.d0 === n; }), u = S[S.length - 1], arr = Q.T.filter(function(l){ return l.d1 === n; }).pop(), c = u ? u.de : L.foto || (L.p && L.p.c) || (arr ? arr.de : ''), p = Q.N.filter(function(x){ return x.t === 'parada' && x.nits && clauFoto(x.c) === clauFoto(c); })[0] || (L.p && L.p.nits ? L.p : null);
  return '<section class="av" id="avui" data-dia="' + n + '" data-foto="' + esc(c) + '" style="--c:' + fosc(color(c)) + '" aria-label="Avui"><header>' + (fotoDe(c) ? fotoHtml(fotoDe(c)) : '') + '<span class="av-dalt"><em class="av-hui">Avui, dia ' + (n-rang()[0]+1) + ' de ' + (rang()[1]-rang()[0]+1) + '</em>' + (p ? '<em class="rv-tm" tabindex="0" role="button" data-cw="' + p.i + '" hidden></em>' : '') + '</span><span class="av-n"><small>' + DW[(wd(n) + 6) % 7][1].toLowerCase() + ' ' + llarga(n).replace(/ de \d{4}$/, '') + '</small><h2>' + esc(u ? 'Cap a ' + nomCurt(c) : c ? nomCurt(c) : 'Per decidir') + '</h2></span></header><ul>' + llistaAvui(n, Q) + '</ul></section>'; }
/* el compte enrere corre mentre la pàgina és oberta */
setInterval(function(){ var s = $('#avui'); if (!s || !D || document.hidden || TAB !== 'iti') return; var n = enViatge(); if (n !== +s.dataset.dia) { if (!OBERT) pintar(); return; } var u = s.querySelector('ul'), h = llistaAvui(n, dadesCal()), d = document.createElement('ul'); d.innerHTML = h; if (d.innerHTML !== u.innerHTML && !u.contains(document.activeElement)) u.innerHTML = h; }, 20000);

var pintarItiAvui = pintarIti; pintarIti = function(){ var h = pintarItiAvui(), a = targetaAvui(); return a ? h.replace('<div class="col">', '<div class="col">' + a) : h; };
/* el «Dia 7 de 22» de la capçalera també hi porta */
var pintarCapAvui = pintarCap; pintarCap = function(){ pintarCapAvui.apply(this, arguments); var si = enViatge() != null; ['#count', '#count2'].forEach(function(q){ var e = $(q); if (!e) return; e.classList.toggle('va', si); if (si) { e.setAttribute('role', 'button'); e.tabIndex = 0; e.title = 'Què hi ha avui'; } else { e.removeAttribute('role'); e.removeAttribute('tabindex'); e.removeAttribute('title'); } }); };
function anarAvui(){ if (enViatge() == null) return; anarPestanya('iti'); aDalt(); }
document.addEventListener('click', function(e){ var t = e.target.closest && e.target.closest('[data-copia],[data-taxi],[data-avdia],.va'); if (!t || !D) return; var d = t.dataset;
  if (d.copia) { var ok = function(){ toast('Copiat: ' + d.copia); }; try { navigator.clipboard.writeText(d.copia).then(ok, function(){ toast(d.copia); }); } catch (x) { toast(d.copia); } }
  else if (d.taxi) perAlTaxista(d.taxi); else if (d.avdia) { CAL_DIA = +d.avdia; anarPestanya('cal'); aDalt(); var b = $('.cdr'); if (b) b.scrollIntoView({ block: 'center' }); } else anarAvui(); });
document.addEventListener('keydown', function(e){ if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('va')) { e.preventDefault(); anarAvui(); } });

/* ---------- per ensenyar al taxista ----------
   El nom i l'adreça ben grans, amb la frase en l'idioma d'allà. La pantalla es queda encesa mentre és oberta */
var FRASE_TAXI = [[/viet/, 'Vui lòng cho tôi đến địa chỉ này'], [/indon/, 'Tolong antar saya ke alamat ini'], [/malays|malais|malasia/, 'Tolong hantar saya ke alamat ini'], [/thail|tail/, 'ช่วยไปส่งที่ที่อยู่นี้ด้วย ขอบคุณ'], [/cambo/, 'សូមជូនខ្ញុំទៅអាសយដ្ឋាននេះ'], [/\blaos?\b/, 'ກະລຸນາພາຂ້ອຍໄປທີ່ຢູ່ນີ້'], [/phili|filip/, 'Pakihatid po ako sa address na ito'], [/japan|japo/, 'この住所までお願いします'], [/taiwan|hong kong|macau|macao/, '請載我到這個地址'], [/china|xina/, '请送我到这个地址'], [/korea|corea/, '이 주소로 가 주세요'], [/india\b/, 'कृपया मुझे इस पते पर ले चलिए'],
  [/turk|turq/, 'Beni bu adrese götürür müsünüz, lütfen?'], [/morocc|marroc|marruec|egypt|egipt|arabia|arab|jordan|tunis|oman|qatar|kuwait|bahrain|emirat/, 'من فضلك، خذني إلى هذا العنوان'], [/greece|grecia/, 'Σε αυτή τη διεύθυνση, παρακαλώ'], [/ital/, 'Mi porti a questo indirizzo, per favore'], [/franc/, 'À cette adresse, s’il vous plaît'], [/portugal/, 'Leve-me a esta morada, por favor'], [/bra[sz]il/, 'Leve-me a este endereço, por favor'], [/german|aleman|alemany|austria/, 'Bitte bringen Sie mich zu dieser Adresse'], [/spain|espan|espanya|mexic|argentin|chile|xile|peru|colombia|ecuador|bolivia|uruguay|paraguay|costa rica|panama|cuba|guatemala|nicaragua|honduras|salvador|dominican/, 'Lléveme a esta dirección, por favor']];
function diuLloc(t, c){ return pla(t).replace(/[^a-z0-9]/g, '').indexOf(pla(nomCurt(c)).replace(/[^a-z0-9]/g, '')) >= 0; }
function fraseTaxi(t){ t = pla(t); var f = FRASE_TAXI.filter(function(x){ return x[0].test(t); })[0]; return f ? f[1] : ''; }
var DESPERTA = null;
function perAlTaxista(id){ var a = trobaD('allotjaments', id); if (!a) return; var ll = llocDe(a.ciutat), f = fraseTaxi([a.adreca, ll && ll.nom, a.ciutat].filter(Boolean).join(' ')), en = 'Please take me to this address', frase = function(f){ return esc(f || en) + (f && f !== en ? '<small>' + en + '</small>' : ''); }, ad = a.adreca ? a.adreca + (!a.ciutat || diuLloc(a.adreca, a.ciutat) ? '' : ', ' + nomCurt(a.ciutat)) : a.ciutat || '';
  obrirFull('Per al taxista', '<section class="tx"><p class="tx-f">' + frase(f) + '</p><b class="tx-n">' + esc(a.nom || '') + '</b><p class="tx-a">' + esc(ad) + '</p>' + (a.adreca ? '' : '<p class="hint" id="tx_h">No hi ha l’adreça apuntada. La pots posar editant l’allotjament.</p>') + '</section>',
    (a.telefon ? '<a class="btn sec" href="tel:' + esc(String(a.telefon).replace(/[^\d+]/g, '')) + '">Trucar-hi</a>' : '') + '<span class="sp"></span><a class="btn pri" target="_blank" rel="noopener" href="' + mapaUrl([a.nom, a.adreca || a.ciutat].filter(Boolean).join(', ')) + '">Obrir el mapa</a>'); $('.sheet').classList.add('taxi');
  if (!f && a.ciutat) primerLloc(a.ciutat, ll).then(function(R){ var x = R && R[0], y = x && fraseTaxi(x.pais + ' ' + x.sub), e = $('.tx-f'); if (y && e) e.innerHTML = frase(y); }, function(){});   // no se sap de quin país és: es mira
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function(w){ if (!OBERT) { w.release(); return; } DESPERTA = w; }, function(){}); } catch (e) {} }
var tancarTaxi = tancar; tancar = function(){ if (DESPERTA && !SALTA_TANCAR) { try { DESPERTA.release(); } catch (e) {} DESPERTA = null; } return tancarTaxi.apply(this, arguments); };
/* Revisió de l'itinerari. Les excepcions locals caduquen si canvien les dades. */
function avTrams(l){
  var e=escalesDe(l), llocs=llocsVol(l), dies=diesTrossos(l), nums=numerosTrams(l.torn?l.t.tornada:l.t), tots=numsVol(l);
  return llocs.slice(1).map(function(dest,i){
    var n=numsVol({t:l.t,num:nums[i]||''});
    return {num:tots.length===llocs.length-1?tots[i]:n.length===1?n[0]:'',ruta:[llocs[i],dest].map(function(c){return nomCurt(c||'?');}).join(' → '), dia:dies[i], surt:i?e[i-1].h1:l.h0, arriba:e[i]?e[i].h0:l.h1, escala:e[i]};
  });
}
function avMarge(e){return e && e.h0 && e.h1 && hm(e.h0)<1440 && hm(e.h1)<1440 ? (hm(e.h1)-hm(e.h0)+1440)%1440 : null;}
function avRevisa(){
  var L=[], T=trams().filter(function(l){return !l.llog&&!l.t.pla;}), H=llista('allotjaments').filter(function(a){return !a.pla;}), R=rang();
  function posa(d,t,s,id,greu,sol){
    var key=JSON.stringify([d,t,s,id,sol]).split('').reduce(function(k,c){return Math.imul(k^c.charCodeAt(0),16777619)>>>0;},2166136261);
    L.push({d:d,t:t,s:s,id:id,greu:greu,sol:sol,key:key});
  }
  solapaments().forEach(function(x){posa(x.n,x.k==='T'?'Trajectes simultanis':'Allotjaments simultanis',x.k==='T'?estonaT(x.m)+' de coincidència':nitsT(x.nits),'',true,x.clau);});
  H.forEach(function(a){var i=dn(a.entrada),f=dn(a.sortida);
    if(i==null||f==null||f<=i) posa(i,'Revisa les dates de l’allotjament',a.nom||a.ciutat||'Allotjament',cardId('A',a.id),true);
  });
  var nits=[], parcials=[];
  function agrupa(A,d,s){
    var u=A[A.length-1];if(u&&u.fi===d&&u.s===s)u.fi++;else A.push({d:d,fi:d+1,s:s});
  }
  if(R) for(var d=R[0];d<R[1] && d<R[0]+3660;d++){
    var nit=H.filter(function(a){return dn(a.entrada)!=null&&dn(a.entrada)<=d&&dn(a.sortida)>d;});
    var viatjant=T.filter(function(l){return l.d0<=d&&d<l.d1;});
    if(!nit.length&&!viatjant.length){agrupa(nits,d,'');continue;}
    var coberts=new Set();
    nit.concat(viatjant.map(function(l){return l.t;})).forEach(function(a){gentRes(a).forEach(function(p){coberts.add(p);});});
    if(nit.length&&coberts.size<membres().length)agrupa(parcials,d,coberts.size+' de '+membres().length+' persones amb nit o trajecte assignat');
  }
  parcials.forEach(function(x){posa(x.d,'Revisa els participants',x.s+' · '+nitsT(x.fi-x.d));});
  nits.forEach(function(x){posa(x.d,'Sense allotjament confirmat',nitsT(x.fi-x.d)+' · fins al '+curtDia(x.fi));});
  T.forEach(function(l){
    var id=idTram(l), route=[l.o,l.de].join(' → ');
    if(l.d1<l.d0)posa(l.d0,'Arribada anterior a la sortida',route,id,true);
    if(l.torn&&dn(l.t.dataSortida)>l.d0)posa(l.d0,'La tornada és abans de l’anada',route,id,true);
    if(!l.h0)posa(l.d0,'Falta l’hora de sortida',route,id);
    if(modeDe(l.t.tipus)!=='avio')return;
    avTrams(l).forEach(function(x){
      var e=x.escala,m=avMarge(e);
      if(!x.num)posa(x.dia||l.d0,'Falta el número de vol',x.ruta,id);
      if(e&&m==null)posa(x.dia||l.d0,'Horari d’escala incomplet',e.c+' · '+x.ruta,id);
      else if(e&&m<90)posa(x.dia||l.d0,'Escala de menys de 90 min',e.c+' · '+estonaT(m)+' entre vols. Confirma la connexió.',id);
    });
  });
  var vols=T.filter(function(l){return modeDe(l.t.tipus)==='avio'&&l.h0&&l.h1&&quanVa(l);}).sort(function(a,b){return quanVa(a)[0]-quanVa(b)[0];});
  vols.forEach(function(l,i){
    var seg=vols.slice(i+1).find(function(b){return junts(l.t,b.t);});if(!seg)return;
    var temps=quanVa(seg)[0]-quanVa(l)[1];if(temps<0||temps>360)return;
    var a=codiVol(l.de),b=codiVol(seg.o);
    if(a&&b&&a!==b)posa(seg.d0,'Canvi d’aeroport',a+' → '+b+' · '+estonaT(temps)+' entre vols',idTram(seg));
    else if(temps<90)posa(seg.d0,'Connexió de menys de 90 min',l.de+' · '+estonaT(temps)+' entre vols',idTram(seg));
  });
  llista('activitats').forEach(function(a){
    var d=dn(a.data);if(a.pla||!a.hora||d==null)return;
    T.forEach(function(l){
      if(!l.h0||!l.h1||d<l.d0||d>l.d1||!junts(a,l.t))return;
      var z=fusDe(a.ciutat||''),q=quanVa(l);if(!z||!q)return;
      var m=hm(a.hora),t=d*1440+m-desfas(z,d,m),t1=t+(a.horaFi?(hm(a.horaFi)-m+1440)%1440||1:1);
      if(t<q[1]&&t1>q[0])posa(d,'Activitat durant un trajecte',(a.nom||'Activitat')+' · '+a.hora+' · '+l.o+' → '+l.de,cardId('X',a.id),true);
    });
  });
  return L.sort(function(a,b){return Number(!!b.greu)-Number(!!a.greu)||a.d-b.d;});
}
function avIgnorats(){try{var a=JSON.parse(memo('avisosDia')||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}}
/* com es veu cada avís: { la icona i el seu color, el títol i el que l'explica }. El text d'avRevisa no es toca: és el que recorda quins s'han descartat */
var AV_DIB = [[/^Poc temps en arribar/, 'flight_land', 'g', 'Poc temps en arribar'], [/^Enllaç molt just/, 'timer', 'g', 'Enllaç molt just'], [/^Poc temps abans/, 'flight_takeoff', 'g', 'Poc temps abans de marxar'], [/^Poc temps entre/, 'timer', 'g', 'Poc temps entre dues activitats'], [/^Dues activitats/, 'event_busy', 'v', 'Dues activitats alhora'], [/^Activitat lluny/, 'location_on', 'v', 'Activitat lluny d’on sou'], [/^Arribeu abans/, 'bed', 'g', 'Arribeu abans de l’entrada'], [/^Arribeu de nit/, 'bedtime', 'g', 'Arribeu de nit'], [/^Sortida abans/, 'bedtime', 'g', 'Marxeu abans que obri la recepció'], [/^Pot ser que/, 'lock', 'g', 'Pot ser que sigui tancat'],
  [/^Allotjaments simultanis/, 'bed', 'v', 'Dos allotjaments alhora'], [/^Trajectes simultanis/, 'commute', 'v', 'Dos trajectes alhora'], [/dates de l’allotjament/, 'event', 'v', 'Dates de l’allotjament'], [/^Arribada anterior/, 'schedule', 'v', 'Arriba abans de sortir'], [/^La tornada és abans/, 'schedule', 'v', 'Torna abans d’anar-hi'], [/^Activitat durant/, 'event_busy', 'v', 'Activitat en ple trajecte'],
  [/^Revisa els participants/, 'groups', 'p', 'Gent sense lloc assignat'], [/^Sense allotjament/, 'bedtime', 'n', 'Sense allotjament'], [/^Falta l’hora/, 'schedule', 't', 'Falta l’hora de sortida'], [/^Falta el número/, 'confirmation_number', 't', 'Falta el número de vol'], [/^Horari d’escala/, 'schedule', 't', 'Escala sense hores'], [/^Escala de menys/, 'timer', 't', 'Escala molt justa'], [/^Canvi d’aeroport/, 'connecting_airports', 't', 'Canvi d’aeroport'], [/^Connexió de menys/, 'timer', 't', 'Connexió molt justa']];
function avDibuix(x){ var d = AV_DIB.filter(function(y){ return y[0].test(x.t); })[0] || [0, 'warning', x.greu ? 'v' : 't', x.t], s = String(x.s || '').replace(/^(\d+) de (\d+) persones amb nit o trajecte assignat/, function(t, a, b){ return (b - a) + ' de ' + b; }).replace(/ entre vols.*$/, '');
  return { ic: ICO_D[d[1]] ? d[1] : 'schedule', c: d[2], t: d[3], s: punts([x.d == null ? 'Sense data' : curtDia(x.d)].concat(s.split(' · ')).map(esc), true) }; }
function avOnVa(x){ return x.sol ? 'data-sol="' + esc(x.sol) + '"' : x.id ? 'data-avres="' + esc(x.id) + '"' : 'data-avcal="' + x.d + '"'; }
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-avres],[data-avcal]');if(!b||!D)return;
  var d=b.dataset;
  if(d.avres){tancar();obreReserva([d.avres]);}
  else if(d.avcal){tancar();CAL_DIA=+d.avcal;anarPestanya('cal');aDalt();var c=$('.cdr');if(c)c.scrollIntoView({block:'center'});}
});

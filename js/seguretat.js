/* =================== COM N'ÉS DE SEGUR CADA PAÍS ===================
   Són dues coses diferents, i es miren per separat:
     · Seguretat per viatjar: si s'hi pot anar. Els avisos oficials, els conflictes, les zones que s'han d'evitar i de quan són. El nivell, de «Molt segur» a «Molt perillós», ve de js/dades-paisos.js (PI_SEG): el que recomana el Ministeri d'Exteriors, contrastat amb els avisos del Canadà. És el que surt a la targeta
     · Seguretat ciutadana: què us hi pot passar pel carrer. El lloc que té entre 163 països (i quin índex ho mesura), els robatoris, els homicidis, els morts a la carretera i les estafes
   Com que pot canviar d'un dia per l'altre, un cop al dia es mira si el Govern britànic ha demanat de no anar-hi: és el que ho publica de manera que es pot llegir des d'aquí. Només se li demana la fitxa del país. */
var SEG_T = ['Molt perillós', 'Perillós', 'Molta precaució', 'Amb precaució', 'Segur', 'Molt segur'], SEG_IC = ['gpp_bad', 'gpp_bad', 'gpp_maybe', 'gpp_maybe', 'verified_user', 'verified_user'], SEG_C = [2, 2, 1, 1, 0, 0];
var SEG_M = { 0: 'no hi posa cap restricció', 1: 'recomana <span class="nb">anar-hi</span> <b>amb precaució</b>', 2: 'recomana <b>extremar la precaució</b>', 3: 'aconsella <b>ajornar el viatge</b> si no és necessari', 4: 'recomana <b class="nb">no viatjar-hi</b>' };
var SEG_ARA = (function(){ try { return JSON.parse(localStorage.getItem('vw-segur') || '{}') || {}; } catch (e) { return {}; } })(), SEG_VA = {};
/* n: de 0 a 5 · m: què en diu el Ministeri · z: hi ha zones que s'han d'evitar · r: el lloc que té en seguretat ciutadana · q: per què (PI_RAO) · nou: l'avís britànic d'ara és pitjor que el que ja se sabia */
function seguretatDe(cc){ var x = window.PI_SEG && PI_SEG.match(new RegExp('(?:^| )' + cc + ':(\\d)([\\d-])(z?)(\\d*)([a-z]*)')); if (!x) return null; var a = SEG_ARA[cc] || {}, viu = a.a === 'T' ? 0 : a.a === 'E' ? 1 : 9, n = +x[1]; return { n: Math.min(n, viu), m: x[2], z: !!x[3], r: +x[4] || 0, q: x[5], nou: viu < n, a: a.a || '', t: a.t || 0 }; }
/* la xifra que surt a tot arreu: el lloc que té a la llista. Només és una paraula si el país no hi és o si els governs demanen de no anar-hi */
function segXifra(s){ return s.r && s.n > 1 ? [ordinal(s.r), 'de ' + PI_GPI] : null; }
function segDit(s){ var x = segXifra(s); return x ? x.join(' ') : SEG_T[s.n]; }
/* homicidis i morts a la carretera per 100.000 habitants: [xifra, any] */
function xifraDe(t, cc){ var x = t.match(new RegExp('(?:^| )' + cc + "([\\d.]+)'(\\d+)")); return x ? [+x[1], 2000 + +x[2]] : null; }
function segLloc(r){ return ((r - 1) / (PI_GPI - 1) * 100).toFixed(1) + '%'; }
function segRegla(s, cc){ var es = seguretatDe('ES'), pc = segLloc, q = s.r / PI_GPI;
  return '<div class="sgr sgx s' + (q < .4 ? 5 : q < .7 ? 3 : 1) + '"><b>' + ordinal(s.r) + ' <small>de ' + PI_GPI + ' països</small>' + (cc === 'ES' ? '' : '<em>Espanya, ' + ordinal(es.r) + '</em>') + '</b><div class="sg-l" aria-hidden="true">' + (cc === 'ES' ? '' : '<u style="left:' + pc(es.r) + '"></u>') + '<i style="left:' + pc(s.r) + '"></i></div><p><span>Més segur</span>' + '<span>Menys segur</span></p><p class="sgx-q">Global Peace Index 2026, apartat de seguretat ciutadana</p></div>'; }
/* el que diu la targeta: una valoració pràctica, en poques paraules */
function segPractic(s, cc){ return s.nou || s.n < 2 ? s.n < 1 ? 'Viatge desaconsellat' : 'Només si és imprescindible' : s.z || PI_ZON[cc] ? 'Eviteu algunes zones' : { 1: 'Amb precaució', 2: 'Amb molta precaució' }[s.m] || (s.n > 3 ? 'Sense avisos importants' : 'Amb precaució'); }
function segNivell(n){ return '<div class="sgr s' + n + '" role="img" aria-label="' + SEG_T[n] + ', ' + n + ' de 5"><b>' + SEG_T[n] + '</b><span aria-hidden="true">' + [1, 2, 3, 4, 5].map(function(i){ return '<i' + (i <= n ? ' class="si"' : '') + '></i>'; }).join('') + '</span></div>'; }
/* Els robatoris, d'un cop d'ull: una agulla (pocs, alguns, molts) i dues coses a vigilar. La xifra és la de l'enquesta (Gallup): a quantes famílies els han robat res en un any.
   On no n'hi ha i els avisos britànics parlen d'estrebades o de carteristes, l'agulla es queda al mig. El que diuen aquests avisos, sencer, surt a la «i».
   Cada país: [les dues coses, amb la seva icona; el consell sencer] */
var SEG_FUR = {
  SA: [[['wallet', 'Petits furts'], ['shopping_bag', 'Bossa al davant']], 'Tot i que hi ha poca delinqüència, es produeixen petits furts. En llocs concorreguts, porteu la bossa tancada i al davant.'],
  SG: [[['luggage', 'No deixeu bosses soles'], ['passport', 'Passaport ben guardat']], 'Els furts són poc freqüents. No deixeu les bosses sense vigilància i guardeu el passaport en un lloc segur.'],
  MY: [[['two_wheeler', 'Estrebades des de moto'], ['shopping_bag', 'Bossa lluny del carrer']], 'A les grans ciutats, vigileu les estrebades des de motos. Porteu la bossa al costat oposat a la calçada.'],
  VN: [[['wallet', 'Carteristes'], ['directions_bus', 'Compte als busos de nit']], 'Vigileu els carteristes a les zones turístiques. Als busos i trens nocturns, guardeu els objectes de valor a prop del cos.'],
  ID: [[['shopping_bag', 'Estrebades, sobretot a Bali'], ['wallet', 'Porteu només el que calgui']], 'A les zones turístiques, sobretot a Bali, vigileu les estrebades. Porteu la bossa poc visible i només el que necessiteu.'],
  TH: [[['two_wheeler', 'Estrebades des de moto'], ['wallet', 'Diners i mòbil ben guardats']], 'Guardeu bé els diners i el mòbil. Al carrer, vigileu les estrebades des de motos.'],
  KH: [[['electric_rickshaw', 'Estrebades al tuc-tuc'], ['shopping_bag', 'Mòbil lluny del carrer']], 'Quan aneu a peu o en tuc-tuc, allunyeu el mòbil i la bossa de la calçada per evitar estrebades des de motos.']
};
var FUR_T = ['Pocs', 'Alguns', 'Molts'], FUR_GEN = [[['shopping_bag', 'Bossa tancada i al davant'], ['wallet', 'Cartera a la butxaca de dins']], 'Al transport públic i en llocs concorreguts, porteu la bossa tancada i al davant. Guardeu el mòbil i la cartera en una butxaca interior.'];
function furNivell(x){ return x <= 7 ? 0 : x < 15 ? 1 : 2; }
/* mig rellotge de tres trossos: només és viu el que toca. g = on assenyala l'agulla, de 0 a 180 */
function furRellotge(n, g){ var p = function(a, r){ a = a * Math.PI / 180; return (60 - r * Math.cos(a)).toFixed(2) + ' ' + (59 - r * Math.sin(a)).toFixed(2); };
  return '<svg class="fur-r" viewBox="0 0 120 70" aria-hidden="true">' + [[4, 55], [65, 115], [125, 176]].map(function(t, i){ return '<path class="z' + i + (i === n ? ' si' : '') + '" d="M' + p(t[0], 49) + 'A49 49 0 0 1 ' + p(t[1], 49) + '"/>'; }).join('') + (n == null ? '' : '<path class="ag" d="M56.500 59L60 22L63.500 59Z" transform="rotate(' + (g - 90).toFixed(1) + ' 60 59)"/><circle class="ce" cx="60" cy="59" r="6.500"/>') + '</svg>'; }
function segFurts(cc){
  var x = xifraDe(PI_FUR, cc), e = xifraDe(PI_FUR, 'ES'), F = SEG_FUR[cc], G = F || FUR_GEN, v = x && x[0], n = x ? furNivell(v) : F ? 1 : null, g = !x ? 90 : n === 0 ? 8 + v / 7 * 44 : n === 1 ? 68 + (v - 8) / 6 * 44 : 128 + Math.min(v - 15, 20) / 20 * 44;
  return '<div class="fur' + (n == null ? '' : ' f' + n) + '">' + furRellotge(n, g) + '<div class="fur-t"><small>Robatoris ' + infoBtn(esc(G[1]) + '<br><br>' + (x ? 'La xifra és d’una enquesta: a quantes famílies els han robat res en un any (Gallup, ' + x[1] + '). No és el risc que teniu vosaltres com a turistes.' : 'D’aquest país no hi ha cap enquesta publicada.' + (F ? ' El nivell surt dels avisos del Govern britànic.' : ''))) + '</small><b>' + (x ? FUR_T[n] : F ? 'Vigileu' : 'Sense dades') + '</b>' +
    (x ? '<span><b>' + v + '</b> de cada 100 famílies en un any</span>' + (cc !== 'ES' && e && e[1] === x[1] ? '<em>Espanya, ' + e[0] + '</em>' : '') : F ? '<span>Segons els avisos oficials</span>' : '') + '</div><ul>' + G[0].map(function(y){ return '<li><i aria-hidden="true">' + ico(ICO_D[y[0]] ? y[0] : 'shopping_bag') + '</i>' + esc(y[1]) + '</li>'; }).join('') + '</ul></div>';
}
function segNums(cc){
  var n = function(v){ return v.toLocaleString('ca-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
  var N = [[PI_HOM, 'Homicidis'], [PI_CAR, 'Morts a la carretera']].map(function(q){
    var x = xifraDe(q[0], cc), e = xifraDe(q[0], 'ES');
    return x ? '<div><small>' + q[1] + '</small><b>' + n(x[0]) + '</b><span>' + (cc === 'ES' || !e ? '' : 'Espanya, ' + n(e[0]) + '<br>') + 'Any ' + x[1] + '</span></div>' : '';
  }).join('');
  return N ? '<div class="sg-n">' + N + '</div><p class="rp-n sg-p">Per cada 100.000 habitants i any.</p>' : '';
}
function ordinal(n){ return n + ({ 1: 'r', 2: 'n', 3: 'r', 4: 't' }[n] || 'è'); }
FITXA.seguretat = function(P){ var cc = P.cc, s = seguretatDe(cc), z = PI_ZON[cc], t = PI_SEGT[cc], uk = piText(PI_UK, cc), raons = function(re){ return s.q.split('').filter(function(k){ return re.test(k) && PI_RAO[k]; }).map(function(k){ return PI_RAO[k]; }); }, V = raons(/[^crvb]/), C = raons(/[crvb]/), M = SEG_M[s.m], europa = s.n > 3 && s.q === 't', avui = Date.now() - s.t < 1296e5;
  return '<section class="sgs"><h5>' + ico('travel_explore') + 'Per viatjar-hi</h5>' + segNivell(s.n) +
    (s.nou ? rpFila('warning', '<b>Avís nou</b>: el Govern britànic demana ' + (s.a === 'T' ? '<b class="nb">no anar-hi</b>' : '<span class="nb">anar-hi</span> <b>només si és imprescindible</b>') + '.') : '') +
    (M ? rpFila('account_balance', 'El Ministeri d’Exteriors ' + (s.m === '0' && s.z ? 'recomana evitar-ne algunes zones' : M + (s.z && !z ? ' i evitar algunes zones' : '')) + '.') : '') +
    (europa ? rpFila('check_circle', 'Com a casa: l’únic avís és pel risc de terrorisme.') : V.length ? rpFila(s.n > 3 ? 'info' : 'warning', 'Compte amb ' + iY(V) + '.') : '') + (z ? rpFila('location_off', 'Eviteu <b>' + esc(z) + '</b>.') : '') +
    '<div class="rp-p">' + rpWeb(trcDe(cc), 'Ministeri d’Exteriors') + (uk ? rpWeb('https://www.gov.uk/foreign-travel-advice/' + uk + '/safety-and-security', 'Consells (en anglès)') : '') + '</div><p class="rp-n">' + (avui ? 'Avisos del Govern britànic mirats avui. Els altres, del ' : 'Avisos oficials del ') + PI_DATA + '.</p></section>' +
    '<section class="sgs"><h5>' + ico('location_city') + 'Seguretat ciutadana</h5>' + (s.r ? segRegla(s, cc) : '') + segFurts(cc) + segNums(cc) + (t ? rpFila('info', esc(t)) : '') + (C.length && !(t && s.n > 3) ? rpFila('warning', 'Compte amb ' + iY(C) + '.') : '') +
    (notesFora().indexOf('estafes') < 0 ? '<div class="rp-p"><button type="button" class="chipbtn rp-w" data-guiava="' + cc + '|estafes">Estafes habituals' + CHEV + '</button></div>' : '') +
    '<p class="rp-n">Homicidis i trànsit: ONU i OMS, a través del Banc Mundial' + (xifraDe(PI_FUR, cc) ? cc === 'US' ? '. Furts: enquesta de Gallup als Estats Units' : '. Furts: enquesta de Gallup, a través del <a href="https://index.prosperity.com" target="_blank" rel="noopener">Legatum Prosperity Index 2023</a>' : '') + '.</p></section>'; };
/* què diu avui el Govern britànic dels països del viatge: T, no anar-hi; E, només si és imprescindible. Un cop al dia i d'un en un */
function segAra(){ if (!window.PI_UK || navigator.onLine === false || !D) return; paisosFora(paisosViatge()).map(function(p){ return p.cc; }).filter(function(cc){ var a = SEG_ARA[cc]; return piText(PI_UK, cc) && !(SEG_VA[cc] && Date.now() - SEG_VA[cc] < 9e5) && !(a && Date.now() - a.t < 72e6); }).reduce(function(cad, cc){ SEG_VA[cc] = Date.now();
    return cad.then(function(){ return fetch('https://www.gov.uk/api/content/foreign-travel-advice/' + piText(PI_UK, cc), { referrerPolicy: 'no-referrer', credentials: 'omit' }); }).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(o){ var A = (o.details || {}).alert_status || [], era = (seguretatDe(cc) || {}).n;
      SEG_ARA[cc] = { a: A.indexOf('avoid_all_travel_to_whole_country') >= 0 ? 'T' : A.indexOf('avoid_all_but_essential_travel_to_whole_country') >= 0 ? 'E' : '', t: Date.now() }; try { localStorage.setItem('vw-segur', JSON.stringify(SEG_ARA)); } catch (e) { }
      if ((seguretatDe(cc) || {}).n === era) return; var p = paisVist(), g = $('.tj-pa .g-d'); if (g && p && p.cc === cc) g.innerHTML = gGrans(p); if (TJ_OB === 'pa' && RP_CC === cc) refaFitxaTj(); }).catch(function(){ }); }, Promise.resolve()); }   // si falla, no hi torna fins al cap d'un quart d'hora

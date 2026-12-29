/* =================== COM N'ÉS DE SEGUR CADA PAÍS ===================
   El que es veu són xifres: el lloc que té entre 163 països en seguretat ciutadana, els homicidis i els morts a la carretera, al costat dels d'Espanya. El color ve del nivell.
   El nivell, de «Molt segur» a «Molt perillós», ve de js/dades-paisos.js (PI_SEG): el que recomana el Ministeri d'Exteriors, contrastat amb els avisos oficials del Canadà i amb la seguretat ciutadana del Global Peace Index.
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
function segRegla(s, cc){ var es = seguretatDe('ES'), pc = segLloc;
  return '<div class="sgr sgx s' + s.n + '"><b>' + ordinal(s.r) + ' <small>de ' + PI_GPI + ' països</small>' + (cc === 'ES' ? '' : '<em>Espanya, ' + ordinal(es.r) + '</em>') + '</b><div class="sg-l" aria-hidden="true"><u' + (cc === 'ES' ? '' : ' style="left:' + pc(es.r) + '"') + '></u><i style="left:' + pc(s.r) + '"></i></div><p><span>Més segur</span>' + '<span>Menys segur</span></p></div>'; }
/* Consells locals de les fitxes de viatge del FCDO. L'enquesta mesura experiències de les llars, no el risc d'un viatger. */
var SEG_FUR = {
  SA: 'Tot i que hi ha poca delinqüència, es produeixen petits furts. En llocs concorreguts, porteu la bossa tancada i al davant.',
  SG: 'Els furts són poc freqüents. No deixeu les bosses sense vigilància i guardeu el passaport en un lloc segur.',
  MY: 'A les grans ciutats, vigileu les estrebades des de motos. Porteu la bossa al costat oposat a la calçada.',
  VN: 'Vigileu els carteristes a les zones turístiques. Als busos i trens nocturns, guardeu els objectes de valor a prop del cos.',
  ID: 'A les zones turístiques, sobretot a Bali, vigileu les estrebades. Porteu la bossa poc visible i només el que necessiteu.',
  TH: 'Guardeu bé els diners i el mòbil. Al carrer, vigileu les estrebades des de motos.',
  KH: 'Quan aneu a peu o en tuc-tuc, allunyeu el mòbil i la bossa de la calçada per evitar estrebades des de motos.'
};
function segFurts(cc){
  var x = xifraDe(PI_FUR, cc), e = xifraDe(PI_FUR, 'ES'), slug = piText(PI_UK, cc);
  var consell = SEG_FUR[cc] || 'Al transport públic i en llocs concorreguts, porteu la bossa tancada i al davant. Guardeu el mòbil i la cartera en una butxaca interior.';
  return '<section class="sg-f"><b>Furts i robatoris</b><p>' + consell + '</p>' +
    (x ? '<p class="rp-n">Un <strong>' + x[0] + ' %</strong> dels enquestats afirma que li han robat alguna cosa, a ell o a algú de casa durant l’últim any (Gallup, dades fins al ' + x[1] + ').' + (cc !== 'ES' && e && e[1] === x[1] ? ' A Espanya, un ' + e[0] + ' %.' : '') + '</p>' : '') +
    (slug ? '<a href="https://www.gov.uk/foreign-travel-advice/' + esc(slug) + '/safety-and-security" target="_blank" rel="noopener">Consells de seguretat del país (en anglès)</a>' : '') + '</section>';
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
FITXA.seguretat = function(P){ var cc = P.cc, s = seguretatDe(cc), z = PI_ZON[cc], t = PI_SEGT[cc], R = s.q.split('').map(function(k){ return PI_RAO[k]; }).filter(Boolean), M = SEG_M[s.m], europa = s.n > 3 && s.q === 't';
  return (segXifra(s) ? segRegla(s, cc) : '<div class="sgr s' + s.n + '" role="img" aria-label="' + SEG_T[s.n] + ', ' + s.n + ' de 5"><b>' + SEG_T[s.n] + '</b><span>' + [1, 2, 3, 4, 5].map(function(i){ return '<i' + (i <= s.n ? ' class="si"' : '') + '></i>'; }).join('') + '</span></div>') + segNums(cc) +
    (s.nou ? rpFila('warning', '<b>Avís nou</b>: el Govern britànic demana ' + (s.a === 'T' ? '<b class="nb">no anar-hi</b>' : '<span class="nb">anar-hi</span> <b>només si és imprescindible</b>') + '.') : '') + (t ? rpFila(s.n > 3 ? 'check_circle' : 'info', esc(t)) : '') +
    (europa ? rpFila('check_circle', 'Com a casa: l’únic avís és pel risc de terrorisme.') : R.length && !(t && s.n > 3) ? rpFila(s.n > 3 ? 'info' : 'warning', 'Compte amb ' + iY(R) + '.') : '') + (z ? rpFila('location_off', 'Eviteu <b>' + esc(z) + '</b>.') : '') +
    (M ? rpFila('account_balance', 'El Ministeri d’Exteriors ' + (s.m === '0' && s.z ? 'recomana evitar-ne algunes zones' : M + (s.z && !z ? ' i evitar algunes zones' : '')) + '.') : '') + (s.r && !segXifra(s) ? rpFila('leaderboard', 'En seguretat ciutadana és el <b>' + ordinal(s.r) + '</b> de ' + PI_GPI + ' països.') : '') +
    segFurts(cc) + '<div class="rp-p">' + rpWeb(trcDe(cc), 'Ministeri d’Exteriors') + (notesFora().indexOf('estafes') < 0 ? '<button type="button" class="chipbtn rp-w" data-guiava="' + cc + '|estafes">Estafes habituals' + CHEV + '</button>' : '') + '</div><p class="rp-n">' + (Date.now() - s.t < 1296e5 ? 'Avisos del Govern britànic comprovats avui.' : 'Avisos del ' + PI_DATA + '.') + (s.r ? ' Posició: seguretat ciutadana, Global Peace Index 2026.' : '') + ' Xifres: ONU i OMS, a través del Banc Mundial' + (xifraDe(PI_FUR, cc) ? '; furts, enquesta de Gallup, a través del <a href="https://index.prosperity.com" target="_blank" rel="noopener">Legatum Prosperity Index 2023</a>' : '') + '.</p>'; };
/* què diu avui el Govern britànic dels països del viatge: T, no anar-hi; E, només si és imprescindible. Un cop al dia i d'un en un */
function segAra(){ if (!window.PI_UK || navigator.onLine === false || !D) return; paisosFora(paisosViatge()).map(function(p){ return p.cc; }).filter(function(cc){ var a = SEG_ARA[cc]; return piText(PI_UK, cc) && !(SEG_VA[cc] && Date.now() - SEG_VA[cc] < 9e5) && !(a && Date.now() - a.t < 72e6); }).reduce(function(cad, cc){ SEG_VA[cc] = Date.now();
    return cad.then(function(){ return fetch('https://www.gov.uk/api/content/foreign-travel-advice/' + piText(PI_UK, cc), { referrerPolicy: 'no-referrer', credentials: 'omit' }); }).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(o){ var A = (o.details || {}).alert_status || [], era = (seguretatDe(cc) || {}).n;
      SEG_ARA[cc] = { a: A.indexOf('avoid_all_travel_to_whole_country') >= 0 ? 'T' : A.indexOf('avoid_all_but_essential_travel_to_whole_country') >= 0 ? 'E' : '', t: Date.now() }; try { localStorage.setItem('vw-segur', JSON.stringify(SEG_ARA)); } catch (e) { }
      if ((seguretatDe(cc) || {}).n === era) return; var p = paisVist(), g = $('.tj-pa .g-d'); if (g && p && p.cc === cc) g.innerHTML = gGrans(p); if (TJ_OB === 'pa' && RP_CC === cc) refaFitxaTj(); }).catch(function(){ }); }, Promise.resolve()); }   // si falla, no hi torna fins al cap d'un quart d'hora

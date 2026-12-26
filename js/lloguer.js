/* =================== COTXES I MOTOS DE LLOGUER ===================
   Un lloguer no és un trajecte: es recull un dia, es torna un altre i, mentrestant, serveix per anar d'un lloc a l'altre. Per això no passa cap nit «a bord» ni se solapa amb els allotjaments.
   A l'itinerari surt allà on es recull i allà on es torna; al calendari, una barra del primer dia a l'últim. Si mentre el teniu dormiu en llocs diferents, els trajectes de l'un a l'altre surten sols (al mapa, per la carretera).
   Si es recull en un lloc i es torna en un altre el mateix dia, sí que és un trajecte com els altres */
function mateixLloc(a, b){ var x = pla(nomCurt(String(a || ''))), y = pla(nomCurt(String(b || ''))); if (x === y || !x || !y) return x === y; var A = llocDe(a), B = llocDe(b); return !!(A && B && km([A.lat, A.lon], [B.lat, B.lon]) < 4); }
function esLloguer(t){ if (!t || t.pla || !TR_GRUP[grupT(t.tipus)].ll || t.tornada && t.tornada.activa) return false; var a = dn(t.dataSortida), b = dn(t.dataArribada); return a != null && (b != null && b > a || !t.desti || mateixLloc(t.origen, t.desti)); }
function lloguers(){ return llista('transports').filter(esLloguer).sort(function(a, b){ return dn(a.dataSortida) - dn(b.dataSortida) || hm(a.horaSortida) - hm(b.horaSortida); }); }
function diesLloguer(t){ var a = dn(t.dataSortida); return [a, Math.max(a, dn(t.dataArribada) || a)]; }
/* els trajectes que es fan amb el cotxe o la moto: cada cop que es canvia de lloc per dormir (si no s'hi va amb un altre transport) i, al final, fins on es torna */
function tramsLloguer(t){ var D0 = diesLloguer(t), L = [], c = t.origen, altre = function(de, n){ return llista('transports').some(function(x){ if (x === t || esLloguer(x)) return false; var r = x.tornada, un = function(d, a, s){ return mateixLloc(d, de) && (dn(a) != null ? dn(a) : dn(s)) === n; }; return un(x.desti, x.dataArribada, x.dataSortida) || !!(r && r.activa) && un(r.desti || x.origen, r.dataArribada, r.dataSortida); }); },
    posa = function(de, n){ if (!de || !c || mateixLloc(c, de)) return; if (!altre(de, n)) L.push({ t: t, o: c, de: de, d0: n, h0: '', d1: n, h1: '', num: '', torn: false, llog: L.length + 1, hl: n === D0[0] && t.horaSortida ? Math.min(1430, hm(t.horaSortida) + 5) : n === D0[1] && t.horaArribada ? Math.max(5, hm(t.horaArribada) - 5) : null }); c = de; };
  for (var n = D0[0]; n < D0[1]; n++) { var h = hotelNit(n); if (h) posa(h.ciutat, n); } posa(t.desti || t.origen, D0[1]); return L; }
/* «el cotxe», «la moto», «les motos» */
function elVehicle(t){ var M = t.mes || {}, n = pla(t.tipus); return grupT(t.tipus) === 'moto' ? /bici|bike/.test(n) && !/moto/.test(n) ? M.unitats > 1 ? 'les bicis' : 'la bici' : M.unitats > 1 ? 'les motos' : 'la moto' : /furgo|camper|caravan/.test(n) ? 'la furgoneta' : 'el cotxe'; }
/* què cal fer un dia: recollir-lo o tornar-lo */
function aLloguer(n){ var E = []; lloguers().forEach(function(t){ var R = diesLloguer(t), q = elVehicle(t), id = cardId('T', t.id), on = function(c){ return c ? nomCurt(c) : ''; };
    if (R[0] === n) E.push({ t: t, id: id, h: t.horaSortida ? hm(t.horaSortida) : 540, hora: t.horaSortida || '', tit: 'Recollir ' + q, s: [on(t.origen), t.companyia] });
    if (R[1] === n) E.push({ t: t, id: id, fi: 1, h: t.horaArribada ? hm(t.horaArribada) : 1140, hora: t.horaArribada || '', tit: 'Tornar ' + q, s: [on(t.desti || t.origen), t.companyia] }); }); return E; }

/* ---------- a l'itinerari ---------- */
function filaLloguer(t, fi, avui){ var R = diesLloguer(t), un = R[0] === R[1], ic = icTram({ t: t }), q = elVehicle(t), hores = [t.horaSortida, t.horaArribada].filter(Boolean).join(' – '), altre = t.desti && !mateixLloc(t.origen, t.desti);
  if (fi) return filaIti({ id: cardId('T', t.id) + '-f', cl: 'k-T m-carretera llog fi', n: R[1], ic: ic, tit: 'Tornar ' + q, sub: punts([t.horaArribada ? 'a les ' + t.horaArribada : '', altre ? nomCurt(t.desti) : t.companyia]), avui: false });
  var quan = function(n, h, c){ return [fdC(n) + (h ? ', ' + h : ''), c].filter(Boolean).join(', '); };
  return filaIti({ id: cardId('T', t.id), cl: 'k-T m-carretera llog', n: R[0], ic: ic, tit: nomTipus(t.tipus), sub: punts([un ? hores : 'fins al ' + curtDia(R[1]), t.companyia]), avui: avui === R[0], peu: avisPagament('transports', t),
    fets: (FILA_NUA ? '' : fet('Recollida', quan(R[0], t.horaSortida, t.origen)) + fet('Devolució', un && !altre ? t.horaArribada : quan(R[1], t.horaArribada, altre ? t.desti : ''))) + fetsMes(t) + fet('Localitzador', locs(t)) + fet('Reservat a', t.plataforma) + cancelIti(t), arx: arxIti(t), acc: editaIti('T', t, nomTipus(t.tipus)) }); }
/* com a plans del dia que toquen, perquè cada un vagi a la seva parada */
function plansLloguer(){ var L = []; lloguers().forEach(function(t){ var R = diesLloguer(t); L.push({ id: t.id, llog: t, data: t.dataSortida, hora: t.horaSortida || '09:00', ciutat: NO_CIUTAT.test(t.origen || '') ? '' : t.origen }); if (R[1] > R[0]) L.push({ id: t.id, llog: t, fi: 1, data: t.dataArribada, hora: t.horaArribada || '19:00', ciutat: NO_CIUTAT.test(t.desti || t.origen || '') ? '' : t.desti || t.origen }); }); return L; }

/* ---------- al calendari: una barra del dia que es recull al dia que es torna ---------- */
function barraLloguer(t, w){ var R = diesLloguer(t), a = Math.max(0, R[0] - w), b = Math.min(6, R[1] - w), te = R[0] < w, td = R[1] > w + 6, n = b - a + 1; return b < 0 || a > 6 ? null : { a: a, b: b, h: '<span class="ca-ll' + (te ? ' te' : '') + (td ? ' td' : '') + (n < 2 ? ' un' : n < 3 ? ' dos' : '') + '" data-cres="' + esc(cardId('T', t.id)) + '"><i>' + icTram({ t: t }) + '</i><b>' + esc(nomTipus(t.tipus)).replace(/ de lloguer$/, '<s> de lloguer</s>') + '</b>' + (te || !t.horaSortida ? '' : '<u>' + esc(t.horaSortida) + '</u>') + (td || !t.horaArribada ? '' : '<u class="f">' + esc(t.horaArribada) + '</u>') + '</span>' }; }

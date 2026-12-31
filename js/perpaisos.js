/* =================== EL VIATGE, PER PAÏSOS ===================
   Si es passa per més d'un país: a l'itinerari cadascun comença amb la seva portada (la foto, la bandera, quan hi sou i què costa) i, a Despeses, les reserves van agrupades per país.
   Les dues coses surten del mateix compte, i per això sempre diuen el mateix import */

/* de quin país és una reserva: on és o, si és un trajecte, on s'arriba. El que surt de casa o hi torna va a part ('casa'), perquè és de tot el viatge i no d'un país */
function paisRes(k, o){ if (k !== 'transports') return paisDe(o.ciutat || llocDelDia(dataDe(k, o))) || ''; var casa = paisCasa(), a = paisDe(o.origen), b = paisDe(o.desti); return a === casa || b === casa ? 'casa' : b || a || ''; }
/* els països de fora on es fa alguna nit. Amb un de sol no cal separar res */
function hiHaPaisos(){ var V = {}; paisosFora(paisosViatge()).forEach(function(p){ if (p.a > p.de) V[p.cc] = 1; }); return Object.keys(V).length > 1; }
/* el que costen les reserves de cada país: { VN: 2800 } */
function costPaisos(){ var C = {}; KS_RES.forEach(function(k){ reals(k).forEach(function(o){ var c = paisRes(k, o); C[c] = (C[c] || 0) + importDe(k, o); }); }); return C; }

/* ---------- a l'itinerari: la portada ---------- */
/* a quina parada s'entra a cada país: { 2: { cc, de, a, llocs, torna } }. torna: ja hi havíeu estat abans */
function entradesPais(N){ if (!hiHaPaisos()) return {}; var casa = paisCasa(), E = {}, u = null, ja = {}; N.forEach(function(x){ if (x.t !== 'parada') return; var cc = paisDe(x.c); if (!cc) return; if (cc === casa) { u = null; return; }
    if (!u || u.cc !== cc) { u = E[x.i] = { cc: cc, de: x.de, a: x.a, llocs: [] }; } u.a = Math.max(u.a, x.a); u.llocs.push(x); });
  Object.keys(E).forEach(function(i){ var p = E[i]; if (p.a <= p.de) { delete E[i]; return; } p.torna = !!ja[p.cc]; ja[p.cc] = 1; }); return E; }
function portadaPais(p, C){ var nM = membres().length || 1, q = p.torna ? 0 : (C[p.cc] || 0) / nM, f = fotoPort(p);
  return '<div class="rv-pa" data-pa="' + clauPort(p) + '">' + (f ? imgPort(f) : '') + '<span class="rv-pa-b">' + bandera(p.cc) + '</span><span class="rv-pa-n"><h3>' + esc(nomPais(p.cc)) + '</h3><small>' + rangCurt(p.de, p.a) + ', ' + nitsT(p.a - p.de) + '</small></span>' + (q > .004 ? '<span class="rv-pa-q"><b>' + eur(q >= 100 ? Math.round(q) : q) + '</b><small>per persona</small></span>' : '') + '</div>'; }

/* la foto: una de les que té el país a les seves galeries, que no sigui la mateixa que ja surt a cap parada. Un cop triada, sempre és aquella */
var PORT = (function(){ try { return JSON.parse(localStorage.getItem('vw-portades') || '{}') || {}; } catch (e) { return {}; } })(), PORT_L = {}, PORT_FET = {}, PORT_T = 0;
function clauPort(p){ var k = p.cc + '|' + p.llocs.map(function(x){ return clauFoto(x.c); }).join('|'); k = p.cc + sumaT(k); PORT_L[k] = p; return k; }
/* primer, els llocs que no són el de just a sota; d'aquests, on es fan més nits */
function llocsPort(p){ var L = p.llocs.filter(function(x){ return x.nits; }), un = L[0]; return L.slice().sort(function(a, b){ return (a === un) - (b === un) || b.nits - a.nits; }).map(function(x){ return x.c; }).filter(function(c, i, A){ return A.indexOf(c) === i; }); }
function fotoPort(p){ var k = clauPort(p); if (PORT[k]) return PORT[k]; var us = {}, L = llocsPort(p), f = null; llista('allotjaments').forEach(function(a){ var x = a.ciutat && fotoDe(a.ciutat); if (x) us[x.p] = 1; });
  L.some(function(c){ var F = ((GALS[clauFoto(c)] || {}).F || []).filter(function(x){ return !x.b && !us[x.p]; }); f = F.filter(function(x){ return x.w >= 1400; })[0] || F[0]; return !!f; });
  if (!f && L.length && PORT_FET[k]) f = L.slice().reverse().map(fotoDe).filter(function(x){ return x && !x.g; })[0]; else if (f) { PORT[k] = { u: f.u, p: f.p, a: f.a, l: f.l, w: f.w }; var K = Object.keys(PORT); while (K.length > 40) delete PORT[K.shift()]; try { localStorage.setItem('vw-portades', JSON.stringify(PORT)); } catch (e) { } }
  return f || null; }
function imgPort(f){ var u = f.w >= 1280 && window.innerWidth * (window.devicePixelRatio || 1) > 1000 ? f.u.replace('/960px-', '/1280px-') : f.u; return '<img src="' + esc(u) + '" data-g="' + esc(f.u) + '" alt="" decoding="async"><a class="rv-cred" href="' + esc(f.p) + '" target="_blank" rel="noopener noreferrer" title="' + esc(autorFoto(f)) + '" aria-label="Autor i llicència de la foto">©</a>'; }
/* les que encara no en tenen: es busca la galeria d'un sol lloc de cada país, d'una en una i un sol cop */
function posaPortades(){ var falten = []; $$('.rv-pa').forEach(function(e){ var i = e.querySelector('img'), p = PORT_L[e.dataset.pa], f; if (i) { if (i.complete && i.naturalWidth) i.classList.add('hi'); return; } f = p && fotoPort(p); if (f) e.insertAdjacentHTML('afterbegin', imgPort(f)); else if (p && !PORT_FET[e.dataset.pa]) falten.push(e.dataset.pa); });
  clearTimeout(PORT_T); if (falten.length && navigator.onLine !== false) PORT_T = setTimeout(function(){ var va = function(){ return TAB === 'iti' && !document.hidden; }; falten.reduce(function(z, k){ return z.then(function(){ if (!va() || PORT_FET[k]) return; var c = llocsPort(PORT_L[k])[0], l = c && onEs(c);
      return Promise.resolve(l && galCerca([{ c: c, P: [l.lat, l.lon] }], va)).then(function(){ if (!va()) return; PORT_FET[k] = 1; posaPortades(); }); }); }, Promise.resolve()); }, 1200); }
document.addEventListener('load', function(e){ var i = e.target; if (i.matches && i.matches('.rv-pa>img')) i.classList.add('hi'); }, true);
document.addEventListener('error', function(e){ var i = e.target; if (!i.matches || !i.matches('.rv-pa>img')) return; if (i.getAttribute('src') !== i.dataset.g) { i.src = i.dataset.g; return; } var c = i.parentNode.querySelector('.rv-cred'); if (c) c.remove(); i.remove(); }, true);
var pintarAbansPa = pintar; pintar = function(){ var r = pintarAbansPa.apply(this, arguments); if (TAB === 'iti' && D) posaPortades(); return r; };

/* ---------- a Despeses: les reserves de cada país ---------- */
function seccioPaisos(R, sola){ var G = [], V = {}, n = 0, L = [], nM = membres().length || 1, tots = filtrat() || TG_TOT.res || R.length <= DS_MAX + 2, ord = function(x){ return x.k === 'transports' ? 0 : x.k === 'allotjaments' ? 1 : 2; };
  R.sort(function(a, b){ return (a.n == null) - (b.n == null) || a.n - b.n || ord(a) - ord(b); }).forEach(function(x){ var c = paisRes(x.k, x.o); if (!V[c]) G.push(V[c] = { c: c, L: [] }); V[c].L.push(x); });
  G.sort(function(a, b){ return !a.c - !b.c; });   // el que no se sap d'on és, al final
  G.some(function(g){ if (!tots && n >= DS_MAX && R.length - n > 3) return true; L.push(g); n += g.L.length; return false; }); var fora = G.slice(L.length), q = fora.reduce(function(a, g){ return a + g.L.length; }, 0);
  return '<section class="ds ds-p">' + (FIL.t && sola ? '' : capSec('Reserves', filtrat() && sola ? null : sumaD(R))) + L.map(function(g){ var t = sumaD(g.L); return '<div class="ds-pc">' + (g.c && g.c !== 'casa' ? bandera(g.c) : '<i class="ds-pi" aria-hidden="true">' + (g.c ? icE('✈️') : ico('location_on')) + '</i>') + '<span><h4>' + esc(nomGrup(g)) + '</h4><small>' + plural(g.L.length, 'reserva', 'reserves') + '</small></span>' + (t > .004 ? '<span class="ds-pq"><b>' + eur(t) + '</b>' + (SOC || nM < 2 ? '' : '<small>' + eur(t / nM) + ' per persona</small>') + '</span>' : '') + '</div><div class="ds-cos">' + g.L.map(function(x){ return filaD(x.k, x.o, false); }).join('') + '</div>'; }).join('') +
    (q ? '<button type="button" class="ds-pm" data-tgmes="res"><span>' + fora.map(function(g){ return g.c && g.c !== 'casa' ? bandera(g.c) : ''; }).join('') + '</span>Veure’n ' + q + ' més' + CHEV + '</button>' : '') + '</section>'; }
function nomGrup(g){ if (!g.c) return 'Altres'; if (g.c !== 'casa') return nomPais(g.c); var casa = paisCasa(), va = 0, ve = 0; g.L.forEach(function(x){ var o = x.o, r = o.tornada && o.tornada.activa; if (r || paisDe(o.desti) !== casa) va = 1; if (r || paisDe(o.desti) === casa) ve = 1; }); return va && ve ? 'Anada i tornada' : ve ? 'Tornada' : 'Anada'; }

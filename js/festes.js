/* =================== QUÈ PASSA AQUELL DIA ===================
   Els esdeveniments que hi ha allà on sou justament quan hi sou: festes, concerts, esport, mercats i espectacles. Surten només dins de cada dia del calendari: tres com a molt i, si n'hi ha més, un «＋».
   Res de normes, alertes ni llocs tancats: només coses que passen.
   No s'omple a mà. Els festius i les festes grans se saben des d'ara (js/dades-festes.js) i la resta es va buscant a internet a mesura que s'acosta el viatge (js/novetats.js).
   Cada cosa té un pes (p): com més en té, més amunt va */
var FE_Q = null, FE_M = { k: '', L: [] }, FE_PES = { festa: 62, mercat: 58, nit: 52 }, FE_OB = null;
function festesCarrega(){ if (window.FE_X) return Promise.resolve(); if (!FE_Q) FE_Q = posaScript('js/dades-festes.js').catch(function(e){ FE_Q = null; throw e; }); return FE_Q; }
/* els festius d'un país en un any: { '0718': { t, v } }. Els que només es traslladen de dia no hi surten */
function festiusDe(cc, any){ var k = cc + any, F = festiusDe.m = festiusDe.m || {}, A = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'; if (F[k]) return F[k]; var R = F[k] = {}, m = FE_D.match(new RegExp('(?:^|\\|)' + cc + ':([^|]*)')), y = m && m[1].split(';').filter(function(x){ return x.slice(0, 2) === String(any % 100); })[0];
  if (y) y.slice(2).split(',').forEach(function(x){ if (x.slice(-1) !== '~') R[x.slice(0, 4)] = { t: FE_N[A.indexOf(x[4]) * 62 + A.indexOf(x[5])], v: x[6] === '*' }; }); return R; }
var FE_EMO = [[/bud|Khmer|Laos|Songkran/i, '🪷'], [/lunar|tibetà/i, '🧧'], [/Nadal|Sant Esteve/, '🎄'], [/Cap d’Any/, '🎆'], [/xai|ramadà|Mahoma|musulmà|Aixura|Destí/, '🕌'], [/Diwali/, '🪔'], [/Holi/, '🎨'], [/Pasqua|Sant|Assumpció|Tots|Difunts|Agost|Puríssima|Pentecosta|Corpus/i, '⛪'], [/Independència|nacional|República|Unitat|Alliberament|Malàisia|Bandera/, '🎇'], [/reial/, '👑'], [/Treball/, '🛠️'], [/Lluna/, '🥮']];
function emoFesta(t){ var e = FE_EMO.filter(function(x){ return x[0].test(t); })[0]; return e ? e[1] : '🎉'; }
/* les parades fora de casa, amb el país i el punt al mapa */
function paradesFe(){ var casa = paisCasa(); return rutaIti().filter(function(x){ return x.t === 'parada' && x.nits; }).map(function(x){ var cc = paisDe(x.c); return { c: x.c, i: x.i, de: x.de, a: x.a, cc: cc, p: puntDe(x.c), n: nomPais(cc) }; }).filter(function(y){ return y.cc && y.cc !== casa; }); }
/* tot el que passa durant el viatge, per dies: { id, k, e, t, s, on, c (el lloc), u (d'on surt), f (la foto), D (els dies), p (el pes) } */
function festesViatge(){ var P = paradesFe(), K = VER + P.map(function(y){ return y.cc + y.n + y.p; }).join() + (window.NV_V || 0); if (FE_M.k === K) return FE_M.L;
  var V = {}, R = [];
  var posa = function(id, n, x){ var e = V[id]; if (!e) { e = V[id] = x; e.id = id; e.D = []; if (e.p == null) e.p = FE_PES[e.k] || 50; R.push(e); } if (e.D.indexOf(n) < 0) e.D.push(n); return e; };
  /* el que és en un punt concret (un espectacle) només es diu des de la parada que hi queda més a prop */
  var prop = function(e, y){ var d = y.p ? km(y.p, e.on) : 1e9; return d <= e.on[2] && (!e.w && e.k !== 'nit' || !P.some(function(z){ return z.p && z.cc === y.cc && km(z.p, e.on) < d - 1; })); };
  P.forEach(function(y){ var cc = y.cc; for (var n = y.de; n <= y.a; n++) { var d = dd(n), f = festiusDe(cc, d.getUTCFullYear())[ds(n).slice(5).replace('-', '')], fet = false;
      FE_X.forEach(function(e, i){ if (e.cc !== cc || e.on && !prop(e, y)) return; if (!(e.d ? e.d.indexOf(ds(n)) >= 0 : n < y.a && (!e.w || e.w.indexOf(d.getUTCDay()) >= 0))) return; var nom = e.on ? nomCurt(y.c) : nomPais(cc);
        var q = posa('e' + i, n, { k: e.k, e: e.e, f: e.f, t: e.t, s: e.s, on: nom, c: y.c, u: e.u, p: e.p, N: [] }); if (e.d) { fet = true; if (f && q.N.indexOf(f.t) < 0) q.N.push(f.t); } });
      if (f && !fet) posa('f' + cc + n, n, { k: 'festa', e: emoFesta(f.t), t: f.t, s: 'Festiu. Els bancs i moltes oficines tanquen' + (f.v ? '. Depèn de la lluna: pot canviar un dia' : ''), on: nomPais(cc), c: y.c, N: [] }); } });
  /* amb una festa de debò, el nom del festiu va a dins del text */
  R.forEach(function(e){ var N = (e.N || []).map(function(t){ return t.replace(/, .*$/, ''); }).filter(function(t){ return e.t.indexOf(t) < 0; }); if (N.length) e.s = N.map(function(t, i){ return i ? t.charAt(0).toLowerCase() + t.slice(1) : t; }).join(' i ') + '. ' + e.s; });
  if (window.nvCoses) nvCoses(P, R).forEach(function(e){ R.push(e); });
  R.forEach(function(e){ e.D.sort(function(a, b){ return a - b; }); }); R.sort(function(a, b){ return a.D[0] - b.D[0] || b.p - a.p; }); FE_M = { k: K, L: R }; return R; }
/* el d'un dia, el més important primer. Si es passa per dos països i fan la mateixa festa, un sol cop */
function festesDia(n){ return festesViatge().filter(function(e){ return e.D.indexOf(n) >= 0; }).sort(function(a, b){ return b.p - a.p; }).filter(function(e, i, L){ return !L.slice(0, i).some(function(x){ return x.t === e.t; }); }); }

/* ---------- com es veu ---------- */
/* «18 jul», «18–19 jul», «19 i 23 jul», «30 jul – 1 ag» */
function diesFe(e){ var D = e.D, a = D[0], z = D[D.length - 1], g = function(n){ return dd(n).getUTCDate(); }, m = MO[dd(z).getUTCMonth()], meu = MO[dd(a).getUTCMonth()] === m; return a === z ? curtDia(a) : z - a === D.length - 1 ? meu ? g(a) + '–' + g(z) + ' ' + m : curtDia(a) + ' – ' + curtDia(z) : D.length === 2 && meu ? g(a) + ' i ' + g(z) + ' ' + m : curtDia(a) + ' i ' + (D.length - 1) + ' més'; }
/* la foto: la de la cosa o, si no en té, una del lloc (cada cosa, una de diferent) */
function fotoFe(e, i){ if (e.f) { var n = e.f.split('/').pop(); return { u: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/' + e.f.split('/').map(encodeURIComponent).join('/') + '/500px-' + encodeURIComponent(n), p: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(n) }; }
  var G = galDe(e.c).filter(function(f){ return !f.b; }), f = G[i % (G.length || 1)]; return f ? { u: f.u.replace(/\/960px-/, '/500px-'), p: f.p } : null; }
function imatgeFe(e, i){ var f = fotoFe(e, i); return '<span class="qp-im">' + (f ? '<img src="' + esc(f.u) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<i aria-hidden="true">' + esc(e.e) + '</i></span>'; }
/* dins d'un dia: tres coses com a molt, en una etiqueta petita */
function etiquetesFe(n){ var L = festesDia(n), T = L.filter(function(e){ return e.p >= 50; }).slice(0, 3), r = L.length - T.length; return !T.length ? '' : '<li class="qp-d">' + T.map(function(e){ return '<button type="button" class="qp-x ' + e.k + '" data-qp="' + esc(e.id) + '"><i aria-hidden="true">' + esc(e.e) + '</i><span>' + esc(e.t) + '</span></button>'; }).join('') + (r > 0 ? '<button type="button" class="qp-x mes" data-qptot="' + n + '" aria-label="Veure més">＋' + r + '</button>' : '') + '</li>'; }
function posaFestes(){ if (TAB !== 'cal' || !D || !$('.ca')) return; festesCarrega().then(function(){ if (TAB !== 'cal') return; festesCalaix(); if (window.nvAvanca) nvAvanca(); }, function(){}); }
function festesCalaix(){ var c = $('.cdr'), u = c && c.querySelector('ul'); if (!u || !window.FE_X || CAL_DIA == null) return; $$('.qp-d', c).forEach(function(x){ x.remove(); }); u.insertAdjacentHTML('afterbegin', etiquetesFe(CAL_DIA)); }
/* la finestra, amb tot el d'aquell dia. id: la que s'ha tocat */
function filaFe(e, i, id){ var f = fotoFe(e, i), h = e.u ? e.u.replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0] : ''; return '<li class="' + e.k + (e.id === id ? ' ara' : '') + '">' + imatgeFe(e, i) + '<div><b>' + esc(e.t) + '</b><p>' + esc(e.s) + '</p><small>' + '<time>' + diesFe(e) + '</time>' + (h ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(e.u) + '">' + esc(h) + ICO_FORA + '</a>' : '') + (f && f.p ? '<a class="qp-cr" target="_blank" rel="noopener noreferrer" href="' + esc(f.p) + '" title="De qui és la foto" aria-label="De qui és la foto">©</a>' : '') + '</small></div></li>'; }
function cosFe(n, id){ var L = festesDia(n), G = []; L.forEach(function(e, i){ var k = nomCurt(e.c), g = G.filter(function(x){ return x.k === k; })[0]; if (!g) G.push(g = { k: k, L: [] }); g.L.push(filaFe(e, i, id)); });
  return G.map(function(g){ return (G.length > 1 ? '<h3>' + esc(g.k) + '</h3>' : '') + '<ul>' + g.L.join('') + '</ul>'; }).join('') + (window.nvPeu ? nvPeu() : ''); }
function obreFestes(n, id){ FE_OB = { n: n, id: id }; var d = fdL(n); obrirFull(d.charAt(0).toUpperCase() + d.slice(1), '<section class="qp-w">' + cosFe(n, id) + '</section>', '<span class="sp"></span><button type="button" class="btn pri" id="cancel">Fet</button>'); $('.sheet').classList.add('festes'); var a = $('.qp-w .ara'); if (a && a.offsetTop > 260) a.scrollIntoView({ block: 'center' }); }
function repintaFestes(){ posaFestes(); var w = $('.qp-w'); if (w && FE_OB) { var s = w.closest('.sheet'), y = s.scrollTop; w.innerHTML = cosFe(FE_OB.n, FE_OB.id); s.scrollTop = y; } }
document.addEventListener('click', function(e){ var t = e.target.closest && e.target.closest('[data-qp],[data-qptot]'); if (!t || !D || CAL_DIA == null) return; obreFestes(CAL_DIA, t.dataset.qp); });
var pintarAbansFe = pintar; pintar = function(){ var r = pintarAbansFe.apply(this, arguments); posaFestes(); return r; };
var obreDiaAbansFe = obreDia; obreDia = function(){ var r = obreDiaAbansFe.apply(this, arguments); festesCalaix(); return r; };

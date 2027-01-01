/* =================== EL QUE ES MOU ===================
   La pastilla que va d'una pestanya a l'altra, l'entrada de cada pestanya i les fotos de la capçalera, que van passant pels llocs del viatge */
var QUIET = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
/* els cèntims, més petits: l'ull va a la xifra que importa */
function eurG(v){ var t = eur(v); return t.replace(/(,\d\d)(\s?\S+)?$/, function(m, d, s){ return '<i class="dec">' + d + (s || '') + '</i>'; }); }

/* ---------- la pastilla ---------- */
function pastilla(sec){ var L = $('.tabs-l'), b = L && L.querySelector('[aria-selected="true"]'); if (!b || !b.offsetWidth) return; if (sec || !L.classList.contains('lli')) L.classList.add('sec'); L.style.setProperty('--px', b.offsetLeft + 'px'); L.style.setProperty('--pw', b.offsetWidth + 'px'); L.classList.add('lli'); void L.offsetWidth; L.classList.remove('sec'); }
window.addEventListener('resize', function(){ pastilla(true); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ pastilla(true); });
/* el tros de pantalla que tapa la barra de baix (0 a l'ordinador, que la té a dalt) */
function peuBarra(){ if (!petita()) return 0; var r = $('.tabs').getBoundingClientRect(); return r.height ? Math.max(0, Math.round(window.innerHeight - r.top)) : 0; }

/* ---------- entrar en una pestanya ---------- */
var PELL_TAB = '', PELL_T = 0, PELL_B = '';
var pintarAbansPell = pintar; pintar = function(){ pintarAbansPell.apply(this, arguments); if (!D) return; if (TAB !== PELL_TAB) { var d = PELL_TAB && capTab(TAB) - capTab(PELL_TAB); PELL_TAB = TAB; memo('tab', TAB); entraPell(d); } else pastilla(); fonsViu(); if (window.logosDeDocs) logosDeDocs(); cobAvanca(); if (TAB === 'iti' || TAB === 'desp') fotosHotels(); if (TAB === 'iti') { clearTimeout(HW_T); HW_T = setTimeout(function(){ if (TAB === 'iti' && D) hwOmple($('#main')); }, 900); } };
/* la pestanya nova ve del costat on és el seu botó, i la icona fa un petit bot */
function capTab(t){ return ['iti', 'cal', 'mapa', 'desp', 'din', 'notes'].indexOf(t); }
function entraPell(d){ pastilla(); var m = $('#main'), b0 = PELL_B; PELL_B = pestDe(TAB); var ic = d && b0 !== PELL_B && $('.tabs [aria-selected="true"] .tic'); m.style.setProperty('--ex', d ? (d > 0 ? 16 : -16) + 'px' : '0px'); m.style.setProperty('--ey', d ? '0px' : '9px'); if (ic && ic.animate && !QUIET) ic.animate([{ transform: 'none' }, { transform: 'scale(.8)', offset: .25 }, { transform: 'scale(1.12)', offset: .62 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); clearTimeout(PELL_T); m.classList.remove('entra'); if (QUIET || TAB === 'mapa') return; void m.offsetWidth; m.classList.add('entra'); PELL_T = setTimeout(function(){ m.classList.remove('entra'); }, 1500); }

/* ---------- la capçalera ----------
   Si el propietari no n'ha triat cap, la foto va passant pels llocs del viatge, en ordre, amb una fosa lenta. Es para si no es veu, si hi ha res obert o si s'ha demanat estalviar dades o moviment */
var FV = { k: '', L: [], i: 0, t: 0 };
function fonsViu(){ var c = (D || {}).config || {}; if (QUIET || c.portada || (navigator.connection || {}).saveData) { clearTimeout(FV.t); FV.k = ''; return; }
  var L = [], V = {}; rutaIti().forEach(function(x){ var k = x.t === 'parada' && pla(x.c); if (!k || V[k] || !x.nits && !x.H.length) return; V[k] = 1; var o = onEs(x.c), l = { c: x.c }; if (o) l.ll = [o.lat, o.lon]; L.push(l); });
  var k = L.map(function(l){ return l.c; }).join('|'); if (k === FV.k) return; FV.k = k; FV.L = []; clearTimeout(FV.t); if (L.length < 2) return;
  VW.portada.deLlocs(L.slice(0, 14)).then(function(R){ if (FV.k !== k) return; FV.L = R.filter(function(x){ return x && x.b; }); FV.i = 0; if (FV.L.length > 1) FV.t = setTimeout(passaFons, 9000); }, function(){ FV.k = ''; }); }
function passaFons(){ clearTimeout(FV.t); var n = FV.L.length, el = $('#topf'), r = el && el.getBoundingClientRect(); if (n < 2) return; FV.t = setTimeout(passaFons, 9500); if (document.hidden || OBERT || !r || r.bottom < 20) return;
  for (var j = 0; j < n; j++) { var c = FV.L[FV.i++ % n]; if ((c.id || c.q || (c.b || {}).u) !== el.dataset.port) { VW.portada.posa(el, c, $('#topc'), true); return; } } }

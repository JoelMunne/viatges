/* =================== QUATRE PESTANYES ===================
   Viatge, Despeses, Resum i Carpeta (notes i documents), i el «+» al mig. A Viatge hi ha l'itinerari, el calendari i el mapa: es passa de l'un a l'altre amb el selector de dalt, i s'hi entra sempre per l'itinerari.
   Per dins, TAB continua dient què es veu ('iti', 'cal', 'mapa', 'desp', 'din' o 'notes'): només canvia quin botó de la barra hi correspon.
   · baixant per la pàgina, al mòbil, la barra s'encongeix i el selector s'aparta; en pujar una mica, tots dos tornen
   · de l'itinerari al calendari (i al revés) es continua pels mateixos dies */
var VISTES = { iti: 'Itinerari', cal: 'Calendari', mapa: 'Mapa' }, VISTA_IC = {
  /* dos tons: el que va amb class="du" és el farcit suau, que només es veu al botó marcat */
  iti: '<circle class="du" cx="5.200" cy="6.200" r="2.700"/><circle class="du" cx="5.200" cy="17.800" r="2.700"/><circle cx="5.200" cy="6.200" r="2.200"/><circle cx="5.200" cy="17.800" r="2.200"/><path d="M5.200 11v2.200M11.800 6.200h8.700M11.800 12h5.400M11.800 17.800h8.700"/>',
  cal: '<path class="du" d="M3.500 10h17V7.500A2.500 2.500 0 0 0 18 5H6a2.500 2.500 0 0 0-2.500 2.500z"/><rect x="3.500" y="5" width="17" height="15.500" rx="3.200"/><path d="M3.500 10.200h17M8 3v3.600M16 3v3.600"/><path d="M8 14.700h.01M12 14.700h.01M16 14.700h.01" stroke-width="2.600"/>',
  mapa: '<path class="du" d="M9 4.500v13l6 2v-13z"/><path d="M9 4.500 4.300 6.200a1.200 1.200 0 0 0-.8 1.130V18.300a.8.800 0 0 0 1.070.75L9 17.500l6 2 4.700-1.700a1.200 1.200 0 0 0 .8-1.130V5.700a.8.800 0 0 0-1.070-.75L15 6.500z"/><path d="M9 4.500v13M15 6.500v13"/>' };
/* els selectors del Resum i de Despeses, amb el mateix dibuix */
Object.assign(VISTA_IC, {
  viatge: '<circle class="du" cx="6" cy="18.500" r="2.700"/><circle class="du" cx="18" cy="5.500" r="2.700"/><circle cx="6" cy="18.500" r="2.500"/><circle cx="18" cy="5.500" r="2.500"/><path d="M8.500 18.500H15a3.250 3.250 0 0 0 0-6.500H9a3.250 3.250 0 0 1 0-6.500h6.500"/>',
  diners: '<circle class="du" cx="12" cy="12" r="8.700"/><circle cx="12" cy="12" r="8.700"/><path d="M15 9a4.200 4.200 0 1 0 0 6M7.700 11.100h4.800M7.700 13.300h3.900"/>',
  totes: '<path class="du" d="M6 3.500h12v17l-2.400-1.600-1.800 1.600-1.800-1.600-1.800 1.600-1.800-1.600L6 20.500z"/><path d="M6 3.500h12v17l-2.400-1.600-1.800 1.600-1.800-1.600-1.800 1.600-1.800-1.600L6 20.500z"/><path d="M9.300 8.300h5.400M9.300 12.300h5.400"/>',
  notes: '<path class="du" d="M6.500 4h11A2.500 2.500 0 0 1 20 6.500V14l-6 6H6.500A2.500 2.500 0 0 1 4 17.500v-11A2.500 2.500 0 0 1 6.500 4z"/><path d="M6.500 4h11A2.500 2.500 0 0 1 20 6.500V14l-6 6H6.500A2.500 2.500 0 0 1 4 17.500v-11A2.500 2.500 0 0 1 6.500 4z"/><path d="M14 19.600V16a2 2 0 0 1 2-2h3.600M8 8.700h8M8 12.300h4.500"/>',
  docs: '<path class="du" d="M8 3h6.300L18.500 7.200V18.500A2.500 2.500 0 0 1 16 21H8a2.500 2.500 0 0 1-2.500-2.500v-13A2.500 2.500 0 0 1 8 3z"/><path d="M8 3h6.300L18.500 7.200V18.500A2.500 2.500 0 0 1 16 21H8a2.500 2.500 0 0 1-2.500-2.500v-13A2.500 2.500 0 0 1 8 3z"/><path d="M14 3.300v2.900a1.300 1.300 0 0 0 1.300 1.300h2.900M9 12.300h6M9 16.300h4"/>',
  carpeta: '<path class="du" d="M3.500 9.500h17v7.700a2.500 2.500 0 0 1-2.500 2.500H6a2.500 2.500 0 0 1-2.500-2.500z"/><path d="M3.500 7.400A2.400 2.400 0 0 1 5.900 5h3.200a2 2 0 0 1 1.520.7l1.080 1.260a1.400 1.400 0 0 0 1.060.49h5.340a2.400 2.400 0 0 1 2.400 2.400v7.450a2.400 2.400 0 0 1-2.400 2.400H5.900a2.400 2.400 0 0 1-2.400-2.400z"/>',
  deutes: '<path d="M4.500 8.300h14M15 4.800l3.700 3.500L15 11.800M19.500 15.700h-14M9 12.200l-3.700 3.500L9 19.200"/>' });
function segIc(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + VISTA_IC[k] + '</svg>'; }
function selVista(t){ return '<div class="seg vs" role="group" aria-label="Com vols veure el viatge">' + Object.keys(VISTES).map(function(k){ return '<button type="button" data-vista="' + k + '" aria-pressed="' + (k === t) + '">' + segIc(k) + VISTES[k] + '</button>'; }).join('') + '</div>'; }
/* quin botó de la barra toca i quin queda marcat */
function pestDe(t){ return VISTES[t] ? 'iti' : t; }
function marcaPest(){ var k = pestDe(TAB); $$('.tabs [data-tab]').forEach(function(x){ x.setAttribute('aria-selected', x.dataset.tab === k); }); }

/* ---------- de l'una a l'altra, pels mateixos dies ---------- */
function diaVist(){ var y = window.innerHeight * .42, n = null; if (window.scrollY < 260) return null;
  if (TAB === 'iti') $$('.rv-p[data-p]').forEach(function(e){ if (e.getBoundingClientRect().top < y) { var x = rutaIti().filter(function(z){ return String(z.i) === e.dataset.p && z.t === 'parada'; })[0]; if (x && x.de != null) n = x.de; } });
  else if (TAB === 'cal') $$('.ca-s[data-cs]').some(function(e){ if (e.getBoundingClientRect().bottom < y) return false; n = +e.dataset.cs + 3; return true; });
  return n; }
function vesDia(n){ var e; if (n == null) return false;
  if (TAB === 'cal') e = $$('.ca-s[data-cs]').filter(function(x){ return n >= +x.dataset.cs && n < +x.dataset.cs + 7; })[0];
  else if (TAB === 'iti') { var P = rutaIti().filter(function(x){ return x.t === 'parada' && x.nits && x.de != null; }), p = P.filter(function(x){ return n >= x.de && n < x.a; })[0] || P.filter(function(x){ return x.de >= n; })[0]; e = p && document.getElementById('p-' + p.i); }
  if (!e || !e.offsetParent || TAB === 'cal' && e === $('.ca-s')) return false; window.scrollTo(0, Math.max(0, window.scrollY + e.getBoundingClientRect().top - (petita() ? 74 : 158))); return true; }
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-vista]'), v, n; if (!b || !D) return; e.stopPropagation(); v = b.dataset.vista;
  if (v === TAB) { var t = v === 'mapa' && $('.mg-tot'); if (t && !t.hidden) t.click(); else aDalt(); return; }   // ja s'hi és: torna al principi (al mapa, tota la ruta)
  n = diaVist(); anarPestanya(v); if (!vesDia(n)) aDalt(); navMida(false); navFix(); });

/* ---------- la barra, petita mentre es baixa (només al mòbil i a la tauleta) ---------- */
var NAV_Y = 0, NAV_T = 0;
function navMida(p){ var c = document.body.classList; if (c.contains('nav-p') === p) return; c.add('nav-va'); c.toggle('nav-p', p); clearTimeout(NAV_T); NAV_T = setTimeout(function(){ c.remove('nav-va'); pastilla(true); }, 320); }
/* el selector, quan ja no és al seu lloc sinó a sobre del que es llegeix */
function navFix(){ var b = $('.bar-v'); if (!b) return; var s = getComputedStyle(b), fix = s.position === 'sticky' && window.scrollY > 4 && b.getBoundingClientRect().top <= parseFloat(s.top) + 1; b.classList.toggle('fix', fix); }
window.addEventListener('scroll', function(){ var m = document.documentElement.scrollHeight - window.innerHeight, y = Math.max(0, Math.min(m, window.scrollY)), d = y - NAV_Y; navFix(); if (!petita() || y < 50 || y > m - 8) { NAV_Y = y; navMida(false); return; } if (Math.abs(d) < 9) return; NAV_Y = y; if (!OBERT && $('#fabmenu').classList.contains('hide')) navMida(d > 0 && Date.now() - FAB_MOU < 3000); }, { passive: true });
window.addEventListener('resize', function(){ if (!petita()) navMida(false); navFix(); });

/* ---------- el menú del «+» ----------
   Al mòbil puja de baix; a l'ordinador surt just a sota del botó, que és a la barra */
var obrirFabNav = obrirFab; obrirFab = function(ob){ obrirFabNav(ob); var m = $('#fabmenu'), r; if (!ob || petita()) return; r = $('#fab').getBoundingClientRect(); if (!r.width) return; m.classList.add('dalt'); var y = Math.max(r.bottom, $('#tabs').getBoundingClientRect().bottom) + 8; m.style.top = Math.round(y) + 'px'; m.style.right = Math.round(Math.max(14, document.documentElement.clientWidth - r.left - r.width / 2 - m.offsetWidth / 2)) + 'px'; m.style.maxHeight = Math.round(window.innerHeight - y - 16) + 'px'; };

var NAV_TAB = '', pintarNav = pintar; pintar = function(){ pintarNav.apply(this, arguments); if (!D) return; if (TAB !== NAV_TAB) { NAV_TAB = TAB; NAV_Y = window.scrollY; navMida(false); } navFix(); };

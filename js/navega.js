/* =================== QUATRE PESTANYES ===================
   Viatge, Despeses, Resum i Notes, i el «+» al mig. A Viatge hi ha l'itinerari, el calendari i el mapa: es passa de l'un a l'altre amb el selector de dalt, i s'hi entra sempre per l'itinerari.
   Per dins, TAB continua dient què es veu ('iti', 'cal', 'mapa', 'desp', 'din' o 'notes'): només canvia quin botó de la barra hi correspon.
   · baixant per la pàgina, al mòbil, la barra s'encongeix i el selector s'aparta; en pujar una mica, tots dos tornen
   · de l'itinerari al calendari (i al revés) es continua pels mateixos dies */
var VISTES = { iti: 'Itinerari', cal: 'Calendari', mapa: 'Mapa' }, VISTA_IC = {
  /* dos tons: el que va amb class="du" és el farcit suau, que només es veu al botó marcat */
  iti: '<circle class="du" cx="5.200" cy="6.200" r="2.700"/><circle class="du" cx="5.200" cy="17.800" r="2.700"/><circle cx="5.200" cy="6.200" r="2.200"/><circle cx="5.200" cy="17.800" r="2.200"/><path d="M5.200 11v2.200M11.800 6.200h8.700M11.800 12h5.400M11.800 17.800h8.700"/>',
  cal: '<path class="du" d="M3.500 10h17V7.500A2.500 2.500 0 0 0 18 5H6a2.500 2.500 0 0 0-2.500 2.500z"/><rect x="3.500" y="5" width="17" height="15.500" rx="3.200"/><path d="M3.500 10.200h17M8 3v3.600M16 3v3.600"/><path d="M8 14.700h.01M12 14.700h.01M16 14.700h.01" stroke-width="2.600"/>',
  mapa: '<path class="du" d="M9 4.500v13l6 2v-13z"/><path d="M9 4.500 4.300 6.200a1.200 1.200 0 0 0-.8 1.130V18.300a.8.800 0 0 0 1.070.75L9 17.500l6 2 4.700-1.700a1.200 1.200 0 0 0 .8-1.130V5.700a.8.800 0 0 0-1.070-.75L15 6.500z"/><path d="M9 4.500v13M15 6.500v13"/>' };
function selVista(t){ return '<div class="seg vs" role="group" aria-label="Com vols veure el viatge">' + Object.keys(VISTES).map(function(k){ return '<button type="button" data-vista="' + k + '" aria-pressed="' + (k === t) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + VISTA_IC[k] + '</svg>' + VISTES[k] + '</button>'; }).join('') + '</div>' + (t === 'mapa' ? '' : infoBtn(AJUDES[VISTES[t]])); }   // el mapa ja té la seva «i»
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
  if (!e || !e.offsetParent || TAB === 'cal' && e === $('.ca-s')) return false; window.scrollTo(0, Math.max(0, window.scrollY + e.getBoundingClientRect().top - (petita() ? 74 : 140))); return true; }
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
var obrirFabNav = obrirFab; obrirFab = function(ob){ obrirFabNav(ob); var m = $('#fabmenu'), r; if (!ob || petita()) return; r = $('#fab').getBoundingClientRect(); if (!r.width) return; m.classList.add('dalt'); m.style.top = Math.round(r.bottom + 12) + 'px'; m.style.right = Math.round(document.documentElement.clientWidth - r.right) + 'px'; m.style.maxHeight = Math.round(window.innerHeight - r.bottom - 28) + 'px'; };

var NAV_TAB = '', pintarNav = pintar; pintar = function(){ pintarNav.apply(this, arguments); if (!D) return; if (TAB !== NAV_TAB) { NAV_TAB = TAB; NAV_Y = window.scrollY; navMida(false); } navFix(); };

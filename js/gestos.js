/* =================== AMB ELS DITS ===================
   Al mòbil i a la tauleta, el que s'obre des de baix es tanca lliscant-ho cap avall, i el dit ho porta: les finestres, el menú del «+», la fitxa del mapa, els fitxers i les fotos. Si no s'ha baixat prou, torna al seu lloc.
   · es pot agafar per la capçalera sempre, i per qualsevol altre lloc quan ja s'és a dalt de tot (si no, el que es vol és llegir)
   · amb canvis sense desar, pregunta abans, com la creu
   I passant el dit de costat per la pàgina es va a l'apartat següent: Itinerari, Calendari i Mapa; Totes i Qui deu a qui; El viatge i Els diners; Notes i Documents.
   (El dia del calendari, el mapa i la targeta dels països ja tenen el seu gest de costat: allà no es toca.)
   Prop de la vora no es toca res: és el gest d'anar enrere del telèfon */
(function(){ var G = null, VORA = 26, MO = document.getElementById('modal'), $ = function(s, r){ return (r || document).querySelector(s); }, $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); }, dades = function(){ return !MO || !!D; }, mob = function(){ return window.innerWidth < 1025; };
  function desplaca(e, eix){ var c = getComputedStyle(e); return eix === 'y' ? /auto|scroll/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 1 : /auto|scroll/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 4; }
  /* si entre el que es toca i la finestra n'hi ha cap que ja s'ha baixat, el dit és per llegir */
  function aDaltDeTot(t, e){ for (var x = t; x && x !== e.parentElement; x = x.parentElement) if (x.scrollTop > 0 && desplaca(x, 'y')) return false; return true; }
  function deCostat(t, e){ for (var x = t; x && x !== e; x = x.parentElement) if (desplaca(x, 'x')) return true; return false; }

  /* què es pot baixar des d'on s'ha tocat: { e: el que es mou, fons: el que té a darrere, tanca } */
  function agafa(t){ var v = t.closest('.vf,.vis'), s, n, m, f; if (t.closest('input[type=range],select,.mg-m')) return null;
    if (v) return v.matches('.vf') && (v.classList.contains('gran') || !aDaltDeTot(t, v)) ? null : { e: v, ple: 1, tanca: function(){ v.querySelector('#xv,.vis-x').click(); } };
    s = t.closest('.sheet,.wiz'); n = s && s.closest('.scrim'); if (n && !n.inert && !n.classList.contains('lat')) { if (!t.closest('.sheet>header,.wiz>header') && !aDaltDeTot(t, s)) return null; return { e: s, fons: n, tanca: function(){ tancaF(n, s); } }; }
    m = t.closest('#fabmenu'); if (m && aDaltDeTot(t, m)) return { e: m, fons: $('#fabbg'), menu: 1, tanca: tancarFab };
    f = t.closest('.mfit'); if (f && !f.closest('.viatjant') && f.querySelector('[data-mf=x]') && aDaltDeTot(t, f)) return { e: f, mapa: 1, tanca: function(){ f.querySelector('[data-mf=x]').click(); } }; return null; }
  function tancaF(n, s){ var x = s.querySelector(':scope>header .x'), c = s.matches('.conf') && s.querySelector('.btn.sec'); if (MO && n.parentNode === MO) return demanaTancar(); if (x) return x.click(); if (c) return c.click(); ['mousedown', 'click'].forEach(function(k){ n.dispatchEvent(new MouseEvent(k, { bubbles: true, cancelable: true })); }); }

  document.addEventListener('touchstart', function(e){ var t = e.target, q = e.touches[0]; if (G && G.va) { torna(); } G = null; if (e.touches.length !== 1 || !t.closest || !mob() || !dades()) return; G = { x: q.clientX, y: q.clientY, t: Date.now(), on: t, P: [] }; G.a = agafa(t);
    if (!G.a) { var m = MO && $('#main'), g = m && (m.contains(t) || t === document.body || t === document.documentElement) && !OBERT && $('.bar .seg', m); if (!g || !g.offsetWidth || G.x < VORA || G.x > window.innerWidth - VORA || t.closest('#mapa,.cdr,.tj-pa,input,select,textarea') || deCostat(t, m)) { G = null; return; } G.seg = g; } }, { passive: true });
  document.addEventListener('touchmove', function(e){ if (!G) return; if (e.touches.length !== 1) { if (G.va) torna(); G = null; return; } var q = e.touches[0], x = q.clientX - G.x, y = q.clientY - G.y; G.P.push([y, Date.now()]); if (G.P.length > 6) G.P.shift(); G.dx = x; G.dy = y;
    if (!G.a) return; if (!G.va) { if (Math.abs(x) + Math.abs(y) < 6) return; if (y <= 0 || y < 1.25 * Math.abs(x) || !e.cancelable) { G = null; return; } comenca(y); }
    if (e.cancelable) e.preventDefault(); mou(Math.max(0, y - G.y0)); }, { passive: false });
  document.addEventListener('touchend', function(e){ var g = G, a; if (!g) return; if (g.va) { var p = g.P[0], u = g.P[g.P.length - 1], v = p && u[1] > p[1] && Date.now() - u[1] < 90 ? (u[0] - p[0]) / (u[1] - p[1]) : 0; if (g.d > Math.min(150, g.h * .3) || v > .5 && g.d > 24) acaba(); else torna(); G = null; return; }
    G = null; if (g.seg && g.dx != null && Date.now() - g.t < 650 && Math.abs(g.dx) > 62 && Math.abs(g.dx) > 2.1 * Math.abs(g.dy)) passa(g.seg, g.dx < 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('touchcancel', function(){ if (G && G.va) torna(); G = null; }, { passive: true });

  function comenca(y){ var e = G.a.e, a = document.activeElement, f = G.a.fons; G.va = true; G.y0 = y; G.h = e.offsetHeight; if (a && e.contains(a) && a.matches('input,textarea')) a.blur(); e.getAnimations && e.getAnimations().forEach(function(x){ try { x.finish(); } catch (z) { } }); e.style.transition = 'none'; e.style.willChange = 'transform'; if (f) { G.c = getComputedStyle(f).backgroundColor.match(/[\d.]+/g); f.style.transition = 'none'; f.classList.add('arros'); } }
  function mou(d){ var g = G, e = g.a.e, k = Math.min(1, d / g.h), f = g.a.fons; g.d = d; e.style.transform = 'translate3d(0,' + d + 'px,0)'; if (g.a.ple) { e.style.opacity = String(1 - .55 * k); e.style.borderRadius = Math.min(30, d / 4) + 'px'; } if (f && g.c) f.style.backgroundColor = 'rgba(' + g.c.slice(0, 3).join(',') + ',' + ((g.c[3] == null ? 1 : +g.c[3]) * (1 - .85 * k)).toFixed(3) + ')'; }
  function net(a){ ['transform', 'transition', 'willChange', 'opacity', 'borderRadius'].forEach(function(p){ a.e.style[p] = ''; }); if (a.fons) { a.fons.style.transition = a.fons.style.backgroundColor = ''; a.fons.classList.remove('arros'); } }
  /* torna al seu lloc, amb una mica de molla */
  function torna(){ var a = G.a, d = G.d || 0, e = a.e; net(a); if (d > 1 && window.MV) MV.va(e, [{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], 300, 'cubic-bezier(.25,1.2,.4,1)'); }
  /* se'n va des d'on és. El tancament de sempre (moviment.js) sap per on va: _dy */
  function acaba(){ var a = G.a, d = G.d, e = a.e, h = G.h; if (a.mapa || !MO) { if (!window.MV || MV.prou) { net(a); a.tanca(); return; } var w = MV.va(e, [{ transform: 'translateY(' + d + 'px)' }, { transform: 'translateY(' + (h + 120) + 'px)' }], 170, 'ease-in', { fill: 'forwards' }); w.onfinish = function(){ a.tanca(); w.cancel(); net(a); }; return; }
    if (a.menu) { net(a); e.style.transform = 'translateY(' + d + 'px)'; e.style.transition = 'none'; void e.offsetWidth; a.tanca(); e.style.transition = ''; e.style.transform = ''; return; }
    e._dy = d; a.tanca(); if (e.isConnected && !e.closest('[inert]')) { e._dy = 0; G = { a: a, d: d }; torna(); } }   // ha preguntat (hi ha canvis sense desar): es queda

  /* a l'apartat del costat */
  function passa(g, s){ var B = [].filter.call(g.children, function(b){ return b.matches('button'); }), i = B.map(function(b){ return b.getAttribute('aria-pressed'); }).indexOf('true'), b = B[i + s], t = TAB, m, p; if (i < 0) return; if (!b) { MV.va(g, [{ transform: 'none' }, { transform: 'translateX(' + -7 * s + 'px)', offset: .35 }, { transform: 'none' }], 260, 'ease-out'); return; } b.click(); if (TAB !== t) return;
    m = $('#main'); p = $('.bar', m); p = p && p.parentNode; if (p) [].forEach.call(p.children, function(e){ if (!e.classList.contains('bar')) MV.va(e, [{ transform: 'translateX(' + 34 * s + 'px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 280); }); }

  /* l'agafador: la ratlleta que diu que es pot lliscar */
  function posaAg(){ if (!mob()) return; $$('.scrim:not(.lat) .sheet>header,.scrim>.wiz>header').forEach(function(h){ if (!h.querySelector(':scope>.ag-f')) { var i = document.createElement('span'); i.className = 'ag-f'; i.setAttribute('aria-hidden', 'true'); h.appendChild(i); } }); }
  posaAg(); new MutationObserver(posaAg).observe(document.body, { childList: true, subtree: true }); })();

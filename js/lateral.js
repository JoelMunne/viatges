/* =================== A L'ORDINADOR, LES FITXES AL COSTAT ===================
   La fitxa d'una reserva o d'una despesa s'obre a la dreta, sense tapar la llista: se'n pot tocar una altra sense haver de tancar la que hi ha.
   Al calendari i a Despeses surt on hi ha la columna de la dreta (el dia, «Qui deu a qui»), que torna en tancar-la; a l'itinerari, la llista s'estreny.
   Amb la finestra estreta (o al mapa i al Resum), tot és com sempre: una finestra al mig */
var LAT = null, LAT_FET = 0;   // LAT: { ref: què hi ha obert, obre: per tornar-ho a obrir, ver: amb quines dades }
function latOn(){ return calLat() && /^(iti|cal|desp)$/.test(TAB); }
function jaLat(id){ return !!(LAT && LAT.ref === id && $('.scrim.lat')); }
/* la primera cosa que es veu de la llista (o la que s'ha tocat): quan canvia l'amplada, no s'ha de moure del seu lloc */
function latFita(sel){ var alt = window.innerHeight, dins = function(e){ var r = e && e.getBoundingClientRect(); return r && r.bottom > 90 && r.top < alt - 40; }, e = sel && $(sel); if (!dins(e)) e = $$('.rv>*,.rv-p>.rv-f').filter(dins)[0]; return e ? { e: e, y: e.getBoundingClientRect().top } : null; }
function latTorna(f){ if (!f || !f.e.isConnected) return; var d = f.e.getBoundingClientRect().top - f.y; if (Math.abs(d) > 1) window.scrollBy(0, d); }
/* on va: a sobre de la columna de la dreta, si n'hi ha; si no, la llista li fa lloc */
function latMides(){ var b = document.body.style, m = $('#main'), c = $('.col', m), a = TAB === 'cal' ? $('.ca-l') : TAB === 'desp' ? $('.dm-q') : null, fi = $('#top').getBoundingClientRect().right, r, x, w;
  if (a) { r = a.getBoundingClientRect(); x = r.left; w = Math.min(Math.max(r.width, 400), fi - x); } else { w = Math.min(420, Math.max(380, window.innerWidth * .28)); x = fi - w; if (c) { b.setProperty('--lat-m', '0px'); b.setProperty('--lat-m', Math.max(0, Math.round(c.getBoundingClientRect().right - x + 22)) + 'px'); } }
  var B = document.body.getBoundingClientRect(); b.setProperty('--lat-x', Math.round(x - B.left) + 'px'); b.setProperty('--lat-w', Math.round(w) + 'px'); b.setProperty('--lat-y', Math.round(m.getBoundingClientRect().top - B.top + 24) + 'px'); b.setProperty('--lat-t', $('#tabs').offsetHeight + 16 + 'px'); latAlt(); }
function latAlt(){ if (!LAT) return; var t = $('#tabs').offsetHeight + 16, y = $('#main').getBoundingClientRect().top + 24; document.body.style.setProperty('--lat-h', Math.max(260, window.innerHeight - Math.max(t, y) - 18) + 'px'); }
function acobla(ref, obre, sel){ var s = $('#scrim'), sh = s && s.querySelector('.sheet'); if (!sh || !latOn()) return; var f = TAB === 'iti' && latFita(sel), quiet = Date.now() - LAT_FET < 60 || !!LAT; LAT = { ref: ref, obre: obre, sel: sel, ver: VER }; var m0 = TAB === 'iti' && latMarge();
  s.classList.add('lat'); if (quiet) s.classList.add('quiet'); sh.setAttribute('aria-modal', 'false'); document.body.classList.add('lat'); latMides(); if (!quiet && TAB === 'iti') latEstira(m0, f); else if (f) latTorna(f); latMarca(sel); $$('.fr-ax', sh).forEach(ajustaArxius); if (quiet && TAB === 'iti') refesRoda(); }
/* la llista s'estreny i s'eixampla a poc a poc, mentre la fitxa entra o se'n va: si ho fes de cop, la fitxa que marxa quedaria un moment a sobre del text. a: quin marge tenia. Al final, el que es mirava torna a ser on era */
var LAT_AN = null;
function latMarge(){ var c = $('#main .col'); return c ? parseFloat(getComputedStyle(c).marginRight) || 0 : 0; }
function latEstira(a, f, espera){ var c = $('#main .col'), b; if (LAT_AN) { LAT_AN.onfinish = LAT_AN.oncancel = null; LAT_AN.cancel(); LAT_AN = null; } var fi = function(){ LAT_AN = null; if (f) latTorna(f); if (TAB === 'iti') refesRoda(); }; b = latMarge(); if (!c || !c.animate || !window.MV || MV.prou || Math.abs(a - b) < 4) { fi(); return; }
  LAT_AN = c.animate([{ marginRight: a + 'px' }, { marginRight: b + 'px' }], { duration: 250, delay: espera || 0, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'backwards' }); LAT_AN.onfinish = LAT_AN.oncancel = fi; }
/* la fila que hi ha oberta, marcada. És una regla d'estil: així s'hi queda encara que la llista es torni a pintar */
function latMarca(sel){ var e = document.getElementById('lat_css'); if (!e) { e = document.createElement('style'); e.id = 'lat_css'; document.head.appendChild(e); } e.textContent = sel ? '@media (min-width:1200px){' + sel + '{box-shadow:inset 0 0 0 2.5px #2A9C87!important;border-radius:20px!important}}' : ''; }
function desacobla(){ if (!LAT) return; var f = TAB === 'iti' && latFita(LAT.sel), m0 = TAB === 'iti' && latMarge(); LAT = null; LAT_FET = Date.now(); document.body.classList.remove('lat'); document.body.style.removeProperty('--lat-m'); latMarca(''); if (TAB === 'iti') latEstira(m0, f, 110); else if (TAB === 'desp') enganxa(); }
function tancaLat(){ tancarPle(); desacobla(); }
/* es tanca com qualsevol altra finestra (o la substitueix una altra): llavors tot torna a l'amplada de sempre */
new MutationObserver(function(){ if (LAT && !$('.scrim.lat')) desacobla(); }).observe($('#modal'), { childList: true });

var obreReservaLat = obreReserva, obreDespesaLat = obreDespesa, obreCancLat = obreCancellada;
obreReserva = function(I){ var r = obreReservaLat.apply(this, arguments); if (r) { var q = I.map(function(i){ return TAB === 'iti' ? '.rv-f:has(>.rv-top>[data-cres="' + CSS.escape(i) + '"])>.rv-top' : TAB === 'cal' ? '.ca-s [data-cres="' + CSS.escape(i) + '"]' : ''; }).filter(Boolean).join(); acobla(I.join('|'), function(){ return obreReserva(I); }, q); } return r; };
var latDesp = function(fn){ return function(k, o){ var id = o.id; fn.apply(this, arguments); acobla('d:' + k + ':' + id, function(){ var x = fn === obreCancLat ? trobaCanc(k, id) : trobaD(k, id); return x && (fn === obreCancLat ? obreCancellada : obreDespesa)(k, x); }, TAB === 'desp' ? '#' + CSS.escape(idD(k, o)) + '>.dx-cap' : ''); return true; }; };
obreDespesa = latDesp(obreDespesaLat); obreCancellada = latDesp(obreCancLat);

/* amb la fitxa oberta, la resta de la pàgina continua viva */
var anarPestanyaLat = anarPestanya; anarPestanya = function(){ if (LAT) tancaLat(); return anarPestanyaLat.apply(this, arguments); };
var pintarAbansLat = pintar; pintar = function(){ var r = pintarAbansLat.apply(this, arguments); if (LAT && $('.scrim.lat')) { if (!latOn()) { tancaLat(); return r; } if (LAT.ver !== VER) { var y = ($('.scrim.lat .sheet') || {}).scrollTop, o = LAT.obre; if (!o()) tancaLat(); else $('.scrim.lat .sheet').scrollTop = y; } else latMides(); } return r; };
document.addEventListener('click', function(e){ if (LAT && e.target.closest && e.target.closest('#main [data-cdia],#main [data-vm],.scrim.lat [data-vm]')) tancaLat(); }, true);
window.addEventListener('scroll', latAlt, { passive: true });
window.addEventListener('resize', function(){ if (!LAT) return; if (!calLat()) { var s = $('.scrim.lat'); desacobla(); if (s) s.classList.remove('lat', 'quiet'); } else latMides(); });

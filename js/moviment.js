/* =================== EL MOVIMENT ===================
   Tot el que s'obre, es tanca o es toca es mou de la mateixa manera: curt (entre una i tres dècimes), sense fer esperar i només si explica què ha passat.
   · el que es toca s'enfonsa una mica i torna
   · les finestres pugen de baix (al mòbil) o apareixen al mig (a l'ordinador), i en tancar-les se'n van per on han vingut
   · el que es desplega empeny el que té a sota, en lloc de fer-lo saltar
   · el que s'acaba d'afegir es veu entrar
   Si el dispositiu demana menys moviment, no es mou res. Va l'últim de tots: aquí no hi ha cap dada, només com es veu */
var MV = (function(){
  var PROU = !Element.prototype.animate || !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
  var ENTRA = 'cubic-bezier(.22,.9,.28,1)', SURT = 'cubic-bezier(.4,0,.8,.6)', MOLLA = 'cubic-bezier(.3,1.5,.5,1)';
  function va(e, K, ms, corba, mes){ if (PROU || !e) return null; return e.animate(K, Object.assign({ duration: ms, easing: corba || ENTRA }, mes || {})); }
  function y(n, o){ var k = { transform: n ? 'translateY(' + n + (typeof n === 'number' ? 'px' : '') + ')' : 'none' }; if (o != null) k.opacity = o; return k; }

  /* ---------- el que es toca ----------
     Una targeta gran i un botó petit s'enfonsen igual (uns tres píxels per banda), així sembla el mateix material. Amb el dit s'espera un instant, per si el que es vol és lliscar */
  var P = null;
  /* si el que té a dins (o el seu ::after) es col·loca respecte de la targeta i no d'ell, s'ha d'enfonsar la targeta sencera: un element que s'escala passa a ser la referència dels de dins, i la foto de l'hotel s'aixafava */
  function referent(b){ if (getComputedStyle(b).position !== 'static') return b; var p = b.offsetParent, abs = function(e, ps){ var c = getComputedStyle(e, ps); return c.position === 'absolute' && (!ps || c.content !== 'none'); };
    return p && p !== document.body && (abs(b, '::after') || abs(b, '::before') || [].some.call(b.querySelectorAll('*'), function(e){ return !(e instanceof SVGElement) && e.offsetParent === p && abs(e); })) ? p : b; }
  function toca(e){ var b = e.target.closest && e.target.closest('button,a[href],[role="button"],summary,label.drop'), r, t, m; if (b && b.dataset.mv === 'pare') b = b.parentElement; if (!b || b.disabled || b.closest('.tabs,[inert]') || b.matches('.gf-r,.ibtn')) return null;
    b = referent(b);
    r = b.getBoundingClientRect(); if (!r.width || r.height > 300) return null; t = getComputedStyle(b); if (t.display === 'inline') return null; if (t.transform !== 'none') { m = new DOMMatrixReadOnly(t.transform); if (Math.abs(m.e) > 60 || Math.abs(m.f) > 60) return null; }
    return { e: b, k: 1 - Math.min(.06, 6 / Math.max(r.width, r.height)) }; }
  function baixa(p){ p.a = va(p.e, [{ scale: '1' }, { scale: String(p.k) }], 110, 'ease-out', { fill: 'forwards' }); }
  function deixa(ok){ var p = P; P = null; if (!p) return; clearTimeout(p.t); if (!p.e.isConnected) return;
    if (p.a) { va(p.e, [{ scale: String(p.k) }, { scale: '1' }], 260, MOLLA); p.a.cancel(); } else if (ok) va(p.e, [{ scale: '1' }, { scale: String(p.k), offset: .35 }, { scale: '1' }], 260, 'ease-out'); }
  if (!PROU) { document.addEventListener('pointerdown', function(e){ deixa(); if (e.button) return; var p = toca(e); if (!p) return; P = p; if (e.pointerType === 'mouse') baixa(p); else p.t = setTimeout(function(){ if (P === p) baixa(p); }, 70); }, { capture: true, passive: true });
    document.addEventListener('pointerup', function(){ deixa(true); }, { capture: true, passive: true }); document.addEventListener('pointercancel', function(){ deixa(); }, { capture: true, passive: true }); document.addEventListener('dragstart', function(){ deixa(); }, true); }

  /* ---------- un tros de pàgina que s'obre o es tanca: fa lloc a poc a poc ---------- */
  function obre(e){ var h = e && e.offsetHeight; if (PROU || !h) return; var s = e.style, o = s.overflow; s.overflow = 'clip'; var a = va(e, [{ height: 0, opacity: 0 }, { height: h + 'px', opacity: 1 }], 320); a.onfinish = a.oncancel = function(){ s.overflow = o; }; }
  function tanca(e){ if (!e) return; var h = e.offsetHeight; if (PROU || !h) { e.remove(); return; } e.id = ''; e.inert = true; e.style.overflow = 'clip'; var a = va(e, [{ height: h + 'px', opacity: 1 }, { height: 0, opacity: 0 }], 220, 'ease', { fill: 'forwards' }); a.onfinish = a.oncancel = function(){ e.remove(); }; }
  /* el mateix lloc, amb una altra cosa a dins */
  function canvi(e){ va(e, [y(8, 0), y(0, 1)], 220); }
  /* R: on era cada cosa, [[element, dalt, esquerra]]. Hi va des d'allà */
  function on(L){ return PROU ? [] : L.map(function(e){ var r = e.getBoundingClientRect(); return [e, r.top, r.left]; }); }
  function llisca(R, fons){ R.forEach(function(x){ if (!x[0] || !x[0].isConnected) return; var r = x[0].getBoundingClientRect(), d = x[1] - r.top, l = x[2] - r.left, H = window.innerHeight; if (Math.abs(d) + Math.abs(l) < 3 || Math.abs(d) > 1.5 * H || Math.min(r.top, x[1]) > H || Math.max(r.bottom, x[1] + r.height) < 0) return; var K = [{ transform: 'translate(' + l + 'px,' + d + 'px)' }, y(0)]; if (fons && x[0].matches('.ca-s')) K.forEach(function(k){ k.backgroundColor = fons; }); va(x[0], K, 300); }); }

  return { prou: PROU, va: va, y: y, obre: obre, tanca: tanca, canvi: canvi, on: on, llisca: llisca, ENTRA: ENTRA, SURT: SURT, MOLLA: MOLLA };
})();

/* ---------- les finestres ----------
   S'obren i es tanquen des de molts llocs, posant o traient el que hi ha a #modal (o al final de la pàgina): es mira des d'aquí, abans que es dibuixi, i ningú més se n'ha de preocupar.
   En tancar-ne una, ja no hi és: el que es veu marxar n'és el rastre, que no es pot tocar i que $ i $$ no troben */
(function(){ var M = document.getElementById('modal'); if (!M || MV.prou) return;
  var va = MV.va, y = MV.y, RASTRE = [], DES = new Map(), quan = 0, q1 = $, q2 = $$;
  function rastre(e){ return RASTRE.some(function(g){ return g.contains(e); }); }
  $ = function(s, r){ var e = q1(s, r); return e && RASTRE.length && !(r && r !== document && rastre(r)) && rastre(e) ? $$(s, r)[0] || null : e; };
  $$ = function(s, r){ var L = q2(s, r); return RASTRE.length && !(r && r !== document && rastre(r)) ? L.filter(function(e){ return !rastre(e); }) : L; };
  function neteja(){ RASTRE.slice().forEach(function(g){ g.remove(); }); RASTRE = []; }
  /* fins on s'havia baixat: en tornar-la a posar, el navegador ho oblida */
  document.addEventListener('scroll', function(e){ var t = e.target; if (t.nodeType === 1 && t.closest('.sheet,.vis,.vf')) DES.set(t, [t.scrollTop, t.scrollLeft]); }, { capture: true, passive: true });
  function posaRastre(n){ n.inert = true; n._mv = 1; n.style.pointerEvents = 'none'; n.setAttribute('aria-hidden', 'true'); RASTRE.push(n); document.body.appendChild(n); DES.forEach(function(v, k){ if (n.contains(k)) { k.scrollTop = v[0]; k.scrollLeft = v[1]; } if (!k.isConnected || n.contains(k)) DES.delete(k); }); }
  function marxa(n, a){ var fi = function(){ n.remove(); RASTRE = RASTRE.filter(function(g){ return g !== n; }); }; if (!a) return fi(); a.onfinish = a.oncancel = fi; setTimeout(fi, 500); }
  function aBaix(s){ var r = s.getBoundingClientRect(); return r.bottom > window.innerHeight - 24 && r.width > window.innerWidth - 40 ? Math.ceil(r.height) : 0; }

  function entraF(s, com){ var sh = s.querySelector('.sheet'), h; if (!sh || s.classList.contains('lat') || com === 'igual') return; if (!com && !s.classList.contains('creix')) va(s, [{ backgroundColor: 'rgba(17,25,45,0)' }, { backgroundColor: getComputedStyle(s).backgroundColor }], 260, 'ease-out');
    if (sh.classList.contains('creix')) return; h = aBaix(sh); if (com) va(sh, [y(22, .6), y(0, 1)], 240); else if (h) va(sh, [y(h), y(0)], 360); else if (sh.classList.contains('conf')) va(sh, [{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220, 'cubic-bezier(.3,1.3,.5,1)'); else va(sh, [y(18, 0), y(0, 1)], 260); }
  function surtF(n){ if (window.PANT) return; var s0 = q1('.sheet', n), dy = (s0 || n)._dy || n._dy || 0; if (dy) [s0, n].forEach(function(z){ if (z) { z.style.transform = z.style.opacity = ''; } }); posaRastre(n); quan = Date.now();   // amb la pantalla de «Desant…» a sobre no es veuria
    if (n.matches('.vis,.vf')) return marxa(n, va(n, dy ? [y(dy, .8), y(window.innerHeight, .3)] : [y(0, 1), y(18, 0)], 180, MV.SURT, { fill: 'forwards' }));
    var sh = q1('.sheet', n), lat = n.classList.contains('lat'), h = sh && !lat && aBaix(sh); if (!sh) return marxa(n);
    if (!lat) va(n, [{}, { backgroundColor: 'rgba(17,25,45,0)' }], h ? 220 : 160, 'ease-in', { fill: 'forwards' });
    marxa(n, lat ? va(sh, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(18px)', opacity: 0 }], 150, MV.SURT, { fill: 'forwards' }) : h ? va(sh, [y(dy), y(h)], Math.max(110, Math.round(230 * (1 - dy / h * .6))), MV.SURT, { fill: 'forwards' }) : va(sh, [y(dy, 1), y(dy + (dy ? 120 : 12), 0)], 160, MV.SURT, { fill: 'forwards' })); }
  function nom(s){ var x = s && q1('.sheet', s); return x ? x.getAttribute('aria-label') || '' : ''; }
  function parell(R, sel){ var x = { nou: null, vell: null }; R.forEach(function(r){ [].forEach.call(r.removedNodes, function(n){ if (n.nodeType === 1 && !n._mv && !n.isConnected && n.matches(sel)) x.vell = n; }); [].forEach.call(r.addedNodes, function(n){ if (n.nodeType === 1 && !n._mv && n.isConnected && n.matches(sel)) x.nou = n; }); }); return x; }

  new MutationObserver(function(R){ var x = parell(R, '.scrim,.vis'), ara; if (x.nou) { ara = RASTRE.filter(function(g){ return !g.matches('.conf,.ipop'); })[0]; if (!x.vell && ara && Date.now() - quan < 90) x.vell = ara; neteja(); if (x.nou.matches('.scrim')) entraF(x.nou, !x.vell || !x.vell.matches('.scrim') ? '' : nom(x.vell) && nom(x.vell) === nom(x.nou) ? 'igual' : 'canvi'); } else if (x.vell) surtF(x.vell); }).observe(M, { childList: true });
  /* les que van al final de la pàgina: les preguntes, el visor de fitxers i les bafarades */
  new MutationObserver(function(R){ var x = parell(R, '.scrim,.vf'), z = parell(R, '.ipop,.mcomp,#desant'); if (x.nou && x.nou.matches('.scrim')) entraF(x.nou, ''); else if (!x.nou && x.vell) surtF(x.vell);
    if (z.vell && !z.nou) { posaRastre(z.vell); marxa(z.vell, va(z.vell, [{ opacity: 1 }, { opacity: 0 }], 130, 'ease-in', { fill: 'forwards' })); } }).observe(document.body, { childList: true });
})();

/* ---------- el que es desplega ----------
   En tocar-ho, es mira quant ha crescut (o s'ha encongit) el seu requadre: el de dins baixa una mica i el que té a sota s'hi aparta */
(function(){ if (MV.prou || !document.getElementById('modal')) return; var va = MV.va, y = MV.y;
  function empeny(p, d){ var lim = p.closest('#main,.sheet'), n = p, i = 0, s, r, H = window.innerHeight, b = p.getBoundingClientRect().bottom; for (; n && n !== lim && i < 6; n = n.parentElement, i++) for (s = n.nextElementSibling; s; s = s.nextElementSibling) { r = s.getBoundingClientRect(); if (!r.height || r.top < b - 2 || Math.min(r.top, r.top + d) > H) continue; if (/fixed|sticky|absolute/.test(getComputedStyle(s).position)) continue; va(s, [y(d), y(0)], 280); } }
  document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('summary,[aria-expanded][data-qdfets],[aria-expanded][data-cancob]'), a, sel, h; if (!b || !b.closest('#main,.sheet')) return; a = [].filter.call(b.attributes, function(x){ return /^data-/.test(x.name); })[0]; sel = a && '[' + a.name + '="' + a.value + '"]'; h = b.parentElement.getBoundingClientRect().height;
    requestAnimationFrame(function(){ var n = b.isConnected ? b : sel && $(sel), p = n && n.parentElement, d, s; if (!p) return; d = Math.round(p.getBoundingClientRect().height - h); if (Math.abs(d) < 4) return; if (d > 0) for (s = n.nextElementSibling; s; s = s.nextElementSibling) va(s, [y(-10, 0), y(0, 1)], 280); empeny(p, -d); }); }, true);

  /* on és una cosa dins d'una altra, mirant-ho a la pantalla (offsetLeft compta des de qui sigui que estigui «posicionat», que pot ser la pàgina sencera) */
  function dinsDe(e, g){ var a = e.getBoundingClientRect(), b = g.getBoundingClientRect(), k = b.width / (g.offsetWidth || 1) || 1; return { x: (a.left - b.left) / k - g.clientLeft, y: (a.top - b.top) / k - g.clientTop }; }
  /* dues o tres opcions de costat: la pastilla blanca hi va lliscant, encara que la pàgina es torni a pintar */
  document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('.seg button,.gmode button'), g = b && b.parentElement, T = '[aria-pressed="true"]', v = g && g.querySelector(':scope>' + T), x0, w0, l = g && g.getAttribute('aria-label'); if (!v || v === b) return; var k0 = [].indexOf.call(g.children, v); x0 = dinsDe(v, g).x; w0 = v.offsetWidth;
    requestAnimationFrame(function(){ if (!g.isConnected) g = $$('.seg,.gmode').filter(function(z){ return z.getAttribute('aria-label') === l; })[0]; var n = g && g.querySelector(':scope>' + T), c, i, a, p, al; if (!n || !n.offsetWidth) return; p = dinsDe(n, g); if (Math.abs(p.x - x0) < 1) return; c = getComputedStyle(n); al = g.children[k0];
      /* la lletra s'aclareix mentre hi arriba el fons, i la que es deixa es torna a enfosquir */
      if (al && al !== n) [[n, al], [n.querySelector('svg'), al.querySelector('svg')]].forEach(function(z){ if (!z[0] || !z[1]) return; var q = getComputedStyle(z[0]).color, o = getComputedStyle(z[1]).color; va(z[0], [{ color: o }, { color: q }], 150, 'linear'); va(z[1], [{ color: q }, { color: o }], 150, 'linear'); });
       i = document.createElement('i'); i.className = 'mv-pa'; i.setAttribute('aria-hidden', 'true');
      i.style.cssText = 'left:' + p.x + 'px;top:' + p.y + 'px;width:' + n.offsetWidth + 'px;height:' + n.offsetHeight + 'px;background:' + c.backgroundColor + ' ' + c.backgroundImage + ';border-radius:' + c.borderRadius + ';box-shadow:' + c.boxShadow; g.classList.add('mv-va'); g.appendChild(i);
      a = va(i, [{ transform: 'translateX(' + (x0 - p.x) + 'px)', width: w0 + 'px' }, { transform: 'none', width: n.offsetWidth + 'px' }], 300, 'cubic-bezier(.3,1.15,.4,1)'); a.onfinish = a.oncancel = function(){ i.remove(); g.classList.remove('mv-va'); }; }); }, true);

  /* al mòbil, el dia s'obre entre dues setmanes: les de sota li fan lloc */
  if (window.obreDia) { var dia = obreDia; obreDia = function(){ var R = $('.ca-l') ? [] : MV.on($$('.ca-s')), z = dia.apply(this, arguments); MV.llisca(R, '#fff'); return z; }; }   // (amb fons: passen per sobre del dia que s'obre)
  /* una nota que es fixa puja fins a dalt (i al revés) */
  if (window.fixaNota) { var fixa = fixaNota; fixaNota = function(){ var R = {}, K = function(f){ $$('.nota').forEach(function(n){ var b = n.querySelector('[data-nfixa]'); if (b) f(n, b.dataset.nfixa); }); }; K(function(n, k){ R[k] = MV.on([n])[0]; }); var z = fixa.apply(this, arguments), L = []; K(function(n, k){ if (R[k]) L.push([n, R[k][1], R[k][2]]); }); MV.llisca(L); return z; }; }

  /* ---------- el que s'acaba d'afegir ----------
     Es comparen les files d'ara amb les que hi havia a la mateixa pestanya. Si se n'han afegit una o dues, es veuen entrar (quan la pantalla de «Desat» ja no hi és) */
  var HI = { tab: '', id: '', K: null }, pintarAbansMv = pintar;
  function files(){ var K = {}; if (/^(iti|desp|notes)$/.test(TAB)) $$('#main [data-cres],#main [data-dx],#main [data-nfixa]').forEach(function(e){ var d = e.dataset, k = d.cres || d.dx || d.nfixa; if (!K[k]) K[k] = e.closest('.dx,.nota,.rv-f,.av-x') || e; }); return K; }
  function nova(e, n){ if (!e.isConnected || n > 60) return; if (window.PANT && !PANT.e.classList.contains('fora')) { setTimeout(function(){ nova(e, n + 1); }, 90); return; } if (e.classList.contains('flash')) return; va(e, [y(16, 0), y(0, 1)], 380); va(e, [{ boxShadow: '0 0 0 3px rgba(12,130,113,.55)' }, { boxShadow: '0 0 0 3px rgba(12,130,113,.55)', offset: .45 }, { boxShadow: '0 0 0 3px rgba(12,130,113,0)' }], 1500, 'ease-out', { delay: 200 }); }
  pintar = function(){ pintarAbansMv.apply(this, arguments); if (!D) return; var K = files(), N; if (HI.K && HI.tab === TAB && HI.id === ID && Object.keys(HI.K).length) { N = Object.keys(K).filter(function(k){ return !HI.K[k]; }); if (N.length && N.length < 3) N.forEach(function(k){ nova(K[k], 0); }); } HI = { tab: TAB, id: ID, K: K }; };
})();

/* =================== N'HI HA MÉS A SOTA ===================
   Quan el que es mira no hi cap sencer, una fletxa ho diu i hi porta.
   · a les finestres, el menú del «+», la fitxa del mapa, els fitxers i qualsevol llista que es desplaci a dins: el final s'esvaeix i a les pàgines surt damunt de la barra
   · hi és sempre que quedi res per veure, també mentre es baixa o després de tocar-la, i se'n va quan s'arriba a baix de tot
   Es mira sol, ningú no se n'ha de preocupar: també a la pàgina d'inici. El senyal no va a dins del que es desplaça, sinó al damunt, i no atura el dit: només la fletxa es pot tocar */
(function(){ var V = [], fr = 0, T = 0, VIST = [], RO = window.ResizeObserver ? new ResizeObserver(function(){ mira(); }) : null, DINS = '.cos,.mf-sc,.nt-tria>div,.vf-c,.cf-c', arrel = document.scrollingElement || document.documentElement;
  function es(s, r){ return [].filter.call((r || document).querySelectorAll(s), function(e){ return e.getClientRects().length && !e.closest('[inert]'); }); }
  function roda(e){ return /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2; }
  /* dins d'una finestra: ella mateixa i les llistes que es desplacen pel seu compte, si es veuen senceres */
  function deFinestra(f, h){ var L = roda(f) ? [[f, h]] : [], r = f.getBoundingClientRect(); es(DINS, f).forEach(function(e){ if (!roda(e) || e.clientHeight < 120) return; var q = e.getBoundingClientRect(); if (q.top >= r.top - 2 && q.bottom <= r.bottom + 2) L.push([e, h]); }); return L.length ? L : [[f, h]]; }
  /* què es desplaça ara mateix: [l'element, la capa on va el senyal] */
  function quins(){ var v = es('.vf,.vis').pop(), S = es('.scrim .sheet,.scrim .wiz'), m = document.getElementById('fabmenu'), L = [], f, c; if (v) return deFinestra(v, v);
    if (S.length) { f = S[S.length - 1]; L = deFinestra(f, f.closest('.scrim')); if (!document.body.classList.contains('lat')) return L; }
    if (m && !m.classList.contains('hide')) return [[m, document.body]];
    f = es('#mapa .mfit')[0]; if (f && !f.closest('.viatjant')) return deFinestra(f, f.closest('#mapa')); c = es('.ca-l')[0]; if (c && roda(c)) L.push([c, c.parentNode]);
    if (!S.length && !document.body.classList.contains('obrint') && !document.getElementById('saving')) L.push([arrel, document.body, 1]); return L; }
  function crea(e, h, pag){ var m = document.createElement('div'); m.className = 'mes-a' + (h === document.body ? ' fixa' : '') + (pag ? ' pag' : ''); m.innerHTML = '<button type="button" tabindex="-1" aria-hidden="true" data-mesa="1"><svg class="mes-r" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21.500"/><circle class="p" cx="24" cy="24" r="21.500" pathLength="1"/></svg><span class="mes-f"><i></i><i></i></span></button>'; $f(m);
    if (h !== document.body && getComputedStyle(h).position === 'static') h.style.position = 'relative'; h.appendChild(m); m.firstChild.onclick = function(ev){ ev.stopPropagation(); toc(m); suauFins(e, { top: e.scrollTop + (pag ? window.innerHeight : e.clientHeight) * .7 }); }; return { e: e, h: h, m: m, pag: pag, y: e.scrollTop, t: 0 }; }
  function $f(m){ [].forEach.call(m.querySelectorAll('.mes-f i'), function(i){ i.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v13.500M6 12.800l6 6 6-6"/></svg>'; }); }
  /* en tocar-la s'enfonsa, la fletxa cau i una ona surt del botó */
  function toc(m){ m.classList.remove('toc'); void m.offsetWidth; m.classList.add('toc'); clearTimeout(m._t); m._t = setTimeout(function(){ m.classList.remove('toc'); }, 720); }
  /* mentre es baixa, la fletxa va caient i l'aro s'omple fins on s'ha arribat */
  function corre(v, e, tot){ var y = e.scrollTop, avall = y > v.y + .5; v.m.style.setProperty('--p', tot > 0 ? Math.max(0, Math.min(1, y / tot)).toFixed(3) : 0); if (Math.abs(y - v.y) > .5) { v.y = y; v.m.classList.toggle('puja', !avall); v.m.classList.add('va'); clearTimeout(v.t); v.t = setTimeout(function(){ v.m.classList.remove('va', 'puja'); }, 190); } }
  function fons(e){ for (var x = e, c; x; x = x.parentElement) { c = getComputedStyle(x).backgroundColor; if (!/rgba\(.*, 0\)|transparent/.test(c)) return c; } return '#fff'; }
  function posa(){ fr = 0; var L = quins(), mes = 0; V = V.filter(function(v){ var be = v.m.isConnected && v.e.isConnected && L.some(function(l){ return l[0] === v.e && l[1] === v.h; }); if (!be) v.m.remove(); return be; });
    L.forEach(function(l){ var v = V.filter(function(x){ return x.e === l[0]; })[0], e = l[0], resta = l[2] ? e.scrollHeight - e.scrollTop - window.innerHeight : e.scrollHeight - e.scrollTop - e.clientHeight, min = l[2] ? 60 : 30, a = document.activeElement, p, r, b, q, c; if (!v) { if (resta < min) return; V.push(v = crea(e, l[1], l[2])); }
      corre(v, e, e.scrollHeight - (l[2] ? window.innerHeight : e.clientHeight));
      if (l[2]) { p = typeof peuBarra === 'function' ? peuBarra() : 0; v.m.style.bottom = (p ? p - 2 : 6) + 'px'; v.m.classList.toggle('hi', resta >= min); v.m.classList.toggle('fl', resta >= min); return; }
      if (e.getAnimations && e.getAnimations().some(function(x){ return x.playState === 'running'; })) { v.m.classList.remove('hi'); mes = 70; return; }   // encara entra (o se'n va): el senyal surt quan ja és al seu lloc
      p = e.querySelector(':scope>.foot'); p = p && p.offsetParent ? p.offsetHeight : 0; r = e.getBoundingClientRect(); b = v.h === document.body ? { left: 0, top: 0 } : v.h.getBoundingClientRect(); c = getComputedStyle(e); q = v.m.style; var alt = Math.min(76, r.height * .4);
      q.height = alt + 'px'; q.left = r.left - b.left - (v.h === document.body ? 0 : v.h.clientLeft) + 'px'; q.width = r.width + 'px'; q.top = r.bottom - b.top - p - alt - parseFloat(c.borderBottomWidth || 0) + 'px'; q.borderRadius = p ? '0' : '0 0 ' + c.borderBottomRightRadius + ' ' + c.borderBottomLeftRadius; q.setProperty('--mf', fons(e));
      v.m.classList.toggle('hi', resta >= min && !(a && window.innerWidth < 1025 && e.contains(a) && a.matches('input:not([type=checkbox]):not([type=radio]),textarea'))); v.m.classList.add('fl'); });
    if (mes) { clearTimeout(T); T = setTimeout(mira, mes); }
    if (RO) { var N = []; L.forEach(function(l){ var k = l[2] ? [document.body, document.getElementById('main')] : [l[0]].concat([].slice.call(l[0].children)); k.forEach(function(x){ if (x && N.indexOf(x) < 0) N.push(x); }); }); if (N.length !== VIST.length || N.some(function(x, i){ return x !== VIST[i]; })) { RO.disconnect(); VIST = N; N.forEach(function(x){ RO.observe(x); }); } } }
  function mira(){ if (!fr) fr = requestAnimationFrame(posa); }
  function meu(n){ return n.classList && n.classList.contains('mes-a'); }
  new MutationObserver(function(R){ if (R.every(function(r){ return r.target.closest && r.target.closest('.mes-a') || r.type === 'childList' && [].every.call(r.addedNodes, meu) && [].every.call(r.removedNodes, meu); })) return; mira(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'inert'] });
  document.addEventListener('scroll', mira, { capture: true, passive: true }); ['resize', 'orientationchange', 'load'].forEach(function(t){ window.addEventListener(t, mira); }); ['focusin', 'focusout', 'toggle', 'animationend', 'transitionend'].forEach(function(t){ document.addEventListener(t, function(e){ if (!(e.target.closest && e.target.closest('.mes-a'))) mira(); }, true); }); mira(); })();

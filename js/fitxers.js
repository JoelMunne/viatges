/* =================== ELS FITXERS ===================
   El bitllet, la reserva, l'entrada o el comprovant, a tota la pantalla. S'obre al damunt del que hi hagi (la reserva, el pla del dia, Despeses) i en tancar-lo s'hi torna.
   S'amplia amb dos dits, amb dos tocs seguits o, amb ratolí, amb Ctrl i la rodeta: un codi QR i una lletra petita s'han de poder llegir.
   Els d'una reserva es van baixant així que se n'obre la finestra, perquè en tocar-los surtin de seguida */
var FITX = {}, FITX_OB = null;
var ICO_BAIXA = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.500 10.800 12 15.300l4.500-4.500M5 19.500h14"/></svg>';
var ICO_ENVIA = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14.500V3.500M8.300 7 12 3.300 15.700 7M8 10.500H6.500a1.800 1.800 0 0 0-1.800 1.800v6.400a1.800 1.800 0 0 0 1.800 1.800h11a1.800 1.800 0 0 0 1.800-1.800v-6.400a1.800 1.800 0 0 0-1.800-1.800H16"/></svg>';
/* el fitxer, desxifrat. Els últims que s'han vist es guarden a la memòria mentre la web és oberta */
function dadesFitxer(id){ if (!FITX[id]) { var K = Object.keys(FITX); if (K.length > 9) delete FITX[K[0]];
    FITX[id] = call('webObrirFitxer', id).then(function(f){ var b = atob(f.b64), n = b.length, u = new Uint8Array(n), nom = f.nom || 'Arxiu', x = ((nom.match(/\.(\w{2,5})$/) || [])[1] || '').toLowerCase(); while (n--) u[n] = b.charCodeAt(n);
      return { nom: nom, u: u, mime: f.mime && f.mime !== 'application/octet-stream' ? f.mime : { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic' }[x] || 'application/octet-stream' }; });
    FITX[id].catch(function(){ delete FITX[id]; }); }
  return FITX[id]; }
function preparaFitxers(L){ if ((navigator.connection || {}).saveData) return; L.filter(function(f){ return f.id; }).slice(0, 3).reduce(function(z, f){ return z.then(function(){ return dadesFitxer(f.id).then(function(x){ if (/pdf/.test(x.mime)) carregarPdfJs().catch(function(){}); }).catch(function(){}); }); }, Promise.resolve()); }

/* mes: { tit: el títol, llista: [{ id, nom }] } si n'hi ha més d'un, per passar de l'un a l'altre */
function veureFitxer(id, nom, mes){ mes = mes || {}; if (FITX_OB) FITX_OB.tanca();
  var L = mes.llista && mes.llista.length ? mes.llista : [{ id: id, nom: nom }], i = Math.max(0, L.map(function(x){ return x.id; }).indexOf(id)), abans = document.activeElement, obert = OBERT, tacte = matchMedia('(pointer:coarse)').matches;
  var v = document.createElement('div'); v.className = 'vf'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
  v.innerHTML = '<header><span><b></b><small></small></span><a class="vf-b" id="dl" hidden></a><button type="button" class="vf-b" id="xv" aria-label="Tancar">✕</button></header><div class="vf-c" id="vb" tabindex="0"><div class="vf-z"></div></div>' +
    (L.length > 1 ? '<nav aria-label="Els fitxers"><button type="button" data-vf="-1" aria-label="L’anterior">‹</button><i aria-live="polite"></i><button type="button" data-vf="1" aria-label="El següent">›</button></nav>' : '');
  document.body.appendChild(v); OBERT = true;
  var c = v.querySelector('.vf-c'), z = v.querySelector('.vf-z'), dl = v.querySelector('#dl'), k = 1, base = 0, P = [], torn = 0, url = '', ull = null, tA, tR, va = Promise.resolve();

  /* ----- la mida: tot l'ample; una imatge, sencera si no queda massa petita ----- */
  function mida(){ var w = c.clientWidth - 24, h = c.clientHeight - 28, r = P[0] && P[0].r || .707, a = Math.min(w, !P[0] || P[0].pdf ? 900 : Math.max(420, Math.min(1100, P[0].w))); if (P[0] && !P[0].pdf && h * r >= w * .55) a = Math.min(a, h * r); base = Math.max(120, Math.floor(a)); z.style.setProperty('--a', (base * k).toFixed(1) + 'px'); }
  function punt(x, y){ var m = null, d = 1e9; P.forEach(function(p){ var R = p.el.getBoundingClientRect(), e = y < R.top ? R.top - y : y > R.bottom ? y - R.bottom : 0; if (e < d) { d = e; m = { p: p, x: (x - R.left) / R.width, y: (y - R.top) / R.height }; } }); return m; }
  /* s'amplia al voltant del punt que hi ha sota els dits */
  function amplia(nk, x, y, m){ if (!P.length) return; m = m || punt(x, y); k = Math.max(1, Math.min(7, nk)); z.style.setProperty('--a', (base * k).toFixed(1) + 'px'); v.classList.toggle('gran', k > 1.02);
    var R = m.p.el.getBoundingClientRect(); c.scrollTo(c.scrollLeft + R.left + R.width * m.x - x, c.scrollTop + R.top + R.height * m.y - y); clearTimeout(tA); tA = setTimeout(afina, 180); }
  function suau(nk, x, y){ var m = punt(x, y), k0 = k, t0 = 0; if (!m) return; if (GAL_QUIET) return amplia(nk, x, y, m); requestAnimationFrame(function f(t){ if (!v.isConnected) return; t0 = t0 || t; var q = Math.min(1, (t - t0) / 220), e = 1 - Math.pow(1 - q, 3); amplia(k0 * Math.pow(nk / k0, e), x, y, m); if (q < 1) requestAnimationFrame(f); }); }

  /* ----- les pàgines d'un PDF es dibuixen quan s'hi arriba, i més fines si s'amplien ----- */
  function afina(){ P.forEach(function(p){ if (!p.pdf || !p.veu) return; var w = base * k * Math.min(3, window.devicePixelRatio || 1), s = Math.min(w / p.w, Math.sqrt(9e6 / (p.w * p.w / p.r))); if (p.s && s < p.s * 1.2 || p.vol >= s * .99) return; p.vol = s; va = va.then(function(){ return p.fer && v.isConnected && p.vol === s ? p.fer(s) : 0; }).catch(function(){}); }); }
  function pagina(r, w, pdf){ var e = document.createElement('div'), p = { el: e, r: r, w: w, pdf: pdf, veu: !ull, s: 0 }; e.className = 'vf-p'; e.style.aspectRatio = r; z.appendChild(e); P.push(p); if (pdf && ull) { e.vfp = p; ull.observe(e); } return p; }
  function pdf(d, meu){ return carregarPdfJs().then(function(lib){ return lib.getDocument({ data: d.u.slice() }).promise; }).then(function(doc){ if (meu !== torn) return;
      ull = window.IntersectionObserver ? new IntersectionObserver(function(E){ E.forEach(function(e){ var p = e.target.vfp; p.veu = e.isIntersecting; if (!p.veu && P.length > 8 && p.s) { p.el.replaceChildren(); p.s = p.vol = 0; } }); afina(); }, { root: c, rootMargin: '70% 0px' }) : null;
      return doc.getPage(1).then(function(a){ if (meu !== torn) return; var v1 = a.getViewport({ scale: 1 }); net(); for (var n = 1; n <= doc.numPages; n++) (function(n){ var p = pagina(v1.width / v1.height, v1.width, true), pg = null;
          p.fer = function(s){ return (pg ? Promise.resolve(pg) : doc.getPage(n)).then(function(q){ if (meu !== torn) return; pg = q; var u = q.getViewport({ scale: 1 }); if (Math.abs(u.width / u.height - p.r) > .004) { p.r = u.width / u.height; p.el.style.aspectRatio = p.r; } p.w = u.width; var vp = q.getViewport({ scale: s }), cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
              return q.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function(){ if (meu !== torn) return; p.el.replaceChildren(cv); p.s = s; }); }); }; })(n);
        mida(); afina(); }); }); }
  function imatge(d, meu){ return new Promise(function(fet, ko){ var im = new Image(); im.alt = d.nom; im.onload = function(){ if (meu !== torn) return fet(); net(); pagina(im.naturalWidth / im.naturalHeight || 1, im.naturalWidth, false).el.appendChild(im); mida(); fet(); }; im.onerror = function(){ ko(new Error('format')); }; im.src = url; }); }
  function net(){ if (ull) P.forEach(function(p){ ull.unobserve(p.el); }); z.innerHTML = ''; P = []; k = 1; v.classList.remove('gran'); c.scrollTo(0, 0); }
  function diu(t, b){ net(); z.innerHTML = '<div class="vf-m"><p>' + esc(t) + '</p>' + (b ? '<button type="button" class="btn">' + b + '</button>' : '') + '</div>'; return z.querySelector('.btn'); }

  function mostra(n){ var f = L[i = n], meu = ++torn; v.setAttribute('aria-label', f.nom || 'Fitxer'); v.querySelector('b').textContent = mes.tit || f.nom || 'Fitxer'; v.querySelector('small').textContent = mes.tit ? f.nom || '' : ''; dl.hidden = true;
    if (L.length > 1) { v.querySelector('nav i').textContent = (i + 1) + ' de ' + L.length; v.querySelector('[data-vf="-1"]').disabled = !i; v.querySelector('[data-vf="1"]').disabled = i === L.length - 1; }
    net(); z.innerHTML = '<div class="vf-m espera" role="status"><i aria-hidden="true"></i><p>Obrint…</p></div>'; if (url) { URL.revokeObjectURL(url); url = ''; }
    dadesFitxer(f.id).then(function(d){ if (meu !== torn) return; url = URL.createObjectURL(new Blob([d.u], { type: d.mime })); boto(d);
      return (/pdf/.test(d.mime) ? pdf(d, meu) : /^image\//.test(d.mime) ? imatge(d, meu) : Promise.reject(new Error('format'))).catch(function(e){ if (meu !== torn) return; var b = diu(e.message === 'format' ? 'Aquest tipus de fitxer no es pot veure aquí.' : 'No s’ha pogut mostrar.', dl.title); if (b) b.onclick = function(){ dl.click(); }; });
    }, function(e){ if (meu !== torn) return; diu(navigator.onLine === false ? 'Sense connexió. El fitxer es veurà quan n’hi torni a haver.' : 'No s’ha pogut obrir: ' + e.message, 'Torna-ho a provar').onclick = function(){ mostra(i); }; });
    if (L[n + 1]) setTimeout(function(){ if (meu === torn && FITX_OB) preparaFitxers([L[n + 1]]); }, 700); }
  /* al mòbil es comparteix (o es desa a Fitxers) amb el menú del telèfon; a l'ordinador es descarrega */
  function boto(d){ var fx = null; try { fx = tacte && navigator.canShare ? new File([d.u], d.nom, { type: d.mime }) : null; if (fx && !navigator.canShare({ files: [fx] })) fx = null; } catch (e) { fx = null; }
    dl.hidden = false; dl.href = url; dl.download = d.nom; dl.title = fx ? 'Compartir o desar' : 'Descarregar'; dl.setAttribute('aria-label', dl.title); dl.innerHTML = fx ? ICO_ENVIA : ICO_BAIXA;
    dl.onclick = fx ? function(e){ e.preventDefault(); navigator.share({ files: [fx] }).catch(function(){}); } : null; }

  function tanca(){ torn++; FITX_OB = null; OBERT = obert; if (ull) ull.disconnect(); document.removeEventListener('keydown', tecla, true); window.removeEventListener('resize', gira); v.remove(); if (url) setTimeout(function(){ URL.revokeObjectURL(url); }, 4e3); if (abans && abans.isConnected) abans.focus({ preventScroll: true }); }
  function passa(d){ if (L[i + d]) mostra(i + d); }
  function tecla(e){ var d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); tanca(); } else if (d && L.length > 1 && k < 1.02) { e.preventDefault(); passa(d); } }
  function gira(){ clearTimeout(tR); tR = setTimeout(function(){ if (P.length) { mida(); afina(); } }, 120); }
  document.addEventListener('keydown', tecla, true); window.addEventListener('resize', gira);
  v.addEventListener('click', function(e){ var b = e.target.closest('[data-vf]'); e.stopPropagation(); if (b) passa(+b.dataset.vf); });
  v.querySelector('#xv').onclick = tanca;

  /* ----- els dits ----- */
  var pes = null, toc = null, dit = null, fr = 0, dits = function(e){ var a = e.touches[0], b = e.touches[1]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
  c.addEventListener('touchstart', function(e){ if (e.touches.length === 2) { if (e.cancelable) e.preventDefault(); var q = dits(e); pes = P.length ? { d: q.d, k: k, m: punt(q.x, q.y) } : null; dit = null; } else if (e.touches.length === 1) dit = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), k: k }; }, { passive: false });
  /* de costat, sense ampliar, es passa al fitxer del costat: que el navegador no ho prengui per «enrere» */
  c.addEventListener('touchmove', function(e){ if (dit && dit.k < 1.02 && e.touches.length === 1) { var x = Math.abs(e.touches[0].clientX - dit.x), y = Math.abs(e.touches[0].clientY - dit.y); if (dit.h == null && x + y > 7) dit.h = x > y; if (dit.h && e.cancelable) e.preventDefault(); return; }
    if (!pes || e.touches.length < 2) return; if (e.cancelable) e.preventDefault(); var q = dits(e); cancelAnimationFrame(fr); fr = requestAnimationFrame(function(){ if (pes) amplia(pes.k * q.d / pes.d, q.x, q.y, pes.m); }); }, { passive: false });
  c.addEventListener('touchend', function(e){ if (pes && e.touches.length < 2) { pes = null; return; } if (!dit || e.touches.length) return; var q = e.changedTouches[0], x = q.clientX - dit.x, y = q.clientY - dit.y, lent = Date.now() - dit.t > 600, d = dit; dit = null;
    if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y) && d.k < 1.02 && !lent) { passa(x < 0 ? 1 : -1); return; }
    if (Math.abs(x) + Math.abs(y) > 14 || lent) { toc = null; return; } var ara = Date.now(); if (toc && ara - toc.t < 330 && Math.hypot(q.clientX - toc.x, q.clientY - toc.y) < 34) { e.preventDefault(); toc = null; suau(k > 1.02 ? 1 : 2.6, q.clientX, q.clientY); } else toc = { t: ara, x: q.clientX, y: q.clientY }; }, { passive: false });
  c.addEventListener('dblclick', function(e){ if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents || tacte) return; suau(k > 1.02 ? 1 : 2.2, e.clientX, e.clientY); });
  c.addEventListener('wheel', function(e){ if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); amplia(k * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .011), e.clientX, e.clientY); }, { passive: false });
  FITX_OB = { tanca: tanca }; mostra(i); c.focus({ preventScroll: true }); }
/* des d'un botó: els fitxers que té al costat són els de la mateixa reserva o la mateixa llista */
function obreFitxer(b){ var F = [].slice.call(b.parentNode.querySelectorAll(':scope > [data-fitxer]')).map(function(x){ return { id: x.dataset.fitxer, nom: x.title || x.textContent.trim() }; }), t = b.closest('.sheet.resv') && $('.sheet.resv h2'); veureFitxer(b.dataset.fitxer, b.title || b.textContent.trim(), { tit: t ? t.textContent : '', llista: F }); }

/* ---------- a la finestra d'una reserva ----------
   A dalt de tot, just a sota del bitllet, perquè es vegin sense baixar; i en petit, que n'hi pot haver un per persona */
var NOM_GRIS = /^(image|img|imatge|imagen|foto|photo|pic|picture|document|documento|doc|file|arxiu|archivo|scan|escaneig|escaneo|adjunt|adjunto|descarga|descarrega|download|untitled|captura( de pantalla)?|screen ?shot|whatsapp image|whatsapp document)?[\s\-.()\d]*(at [\d. ]+|a les [\d. ]+)?$|^[0-9a-f-]{20,}$/i;
function arxImatge(f){ return /^image\//.test(f.mime || '') || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.nom || ''); }
function nomArxiu(f){ return String(f.nom || 'Arxiu').replace(/^[A-Z]\d+ - /, ''); }
/* com es diu cadascun, sense el que no diu res (l'extensió, el codi de la reserva, el dia i l'hora que es va desar): N. I, si comparteixen paraules, només el que els distingeix: C, i les paraules que comparteixen: com */
function nomsArxius(L, id){ var B = L.map(function(f){ return nomArxiu(f).replace(/\.\w{2,5}$/, '').replace(/_+/g, ' ').trim(); }), gris = function(x, i){ return !x || NOM_GRIS.test(x) ? (arxImatge(L[i]) ? 'Imatge ' : 'Document ') + (i + 1) : x; };
  var uns = function(N){ var v = {}; return N.every(function(x){ var k = pla(x); return k && !v[k] && (v[k] = 1); }); }, net = function(x){ x = x.replace(/\b20\d\d-\d\d-\d\d(?:[ T]+\d{1,2}[.:h]\d\d(?:[.:]\d\d)?)?\b/g, ' '); if (/^comprovant/i.test(x)) x = x.replace(/\(reserva\)/gi, ' '); return x.split(/\s*[·|]\s*|\s+/).filter(function(w, i, W){ return w && w !== id && !(/^\(\d+\)$/.test(w) && W[i - 1] === id); }).join(' ').replace(/^[\s,;–—-]+|[\s,;–—-]+$/g, ''); };
  var N = B.map(net).map(gris); if (!uns(N)) N = B.map(gris); if (!uns(N)) N = N.map(function(x, i){ return N.indexOf(x) < i ? x + ' (' + (i + 1) + ')' : x; });
  var P = N.map(function(x){ return x.split(/\s+/); }), hi = function(Q, w){ return Q.some(function(z){ return pla(z) === pla(w); }); }, com = N.length > 1 ? P[0].filter(function(w){ return pla(w) && P.every(function(Q){ return hi(Q, w); }); }) : [], C = com.length ? P.map(function(Q){ return Q.filter(function(w){ return !hi(com, w); }).join(' ').replace(/^[\s,;–—-]+|[\s,;–—-]+$/g, ''); }) : null;
  return { N: N, C: C && uns(C) ? C : null, com: com.join(' ') }; }
function fitxersRes(r){ var L = r.o.arxius || [], n = L.length, X = n && nomsArxius(L, r.o.id), que = r.k === 'T' ? 'El bitllet' : r.k === 'A' ? 'La reserva' : r.k === 'G' ? 'El tiquet' : 'L’entrada'; if (!n) return '';
  return '<div class="fr-axw"><div class="fr-ax">' + L.map(function(f, i){ var im = arxImatge(f), tip = im ? 'Imatge' : ((nomArxiu(f).match(/\.(\w{2,4})$/) || [])[1] || 'Document').toUpperCase(), cos = miniFx(f, im) + '<span><b>' + esc(n > 1 ? X.C ? X.C[i] : X.N[i] : que) + '</b><small>' + esc(X.C ? X.com : tip === 'DOCUMENT' ? 'Document' : tip) + '</small></span>', nom = esc(nomArxiu(f));
    return f.id ? '<button type="button" data-fitxer="' + esc(f.id) + '" title="' + nom + '">' + cos + '</button>' : '<a target="_blank" rel="noopener" href="' + esc(f.url) + '" title="' + nom + '">' + cos + '</a>'; }).join('') + '</div>' + (n > 1 ? ['e', 'd'].map(function(c){ return '<button type="button" class="ax-f ax-' + c + '" data-axf="' + (c === 'e' ? -1 : 1) + '" tabindex="-1" aria-hidden="true">' + CHEV + '</button>'; }).join('') : '') + '</div>'; }
/* el document en petit: la primera pàgina o la foto. Es dibuixa aquí, al dispositiu, i només es guarda mentre la web és oberta. Mentrestant (o si no es pot), un full amb el dibuix */
var FX_MINI = {};
function miniFx(f, im){ var u = f.id && FX_MINI[f.id]; return '<i class="fx-m' + (u ? ' ok' : '') + '"' + (f.id ? ' data-fxm="' + esc(f.id) + '"' : '') + ' aria-hidden="true">' + ico(im ? 'image' : 'description') + (u ? '<img src="' + u + '" alt="">' : '') + '</i>'; }
function fxDibuixa(id){ if (FX_MINI[id]) return Promise.resolve(FX_MINI[id]); return dadesFitxer(id).then(function(d){ var tela = function(w, h){ var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }, W = 150, desa = function(c){ return FX_MINI[id] = c.toDataURL('image/jpeg', .8); };
    if (/pdf/.test(d.mime)) return carregarPdfJs().then(function(lib){ return lib.getDocument({ data: d.u.slice() }).promise; }).then(function(doc){ return doc.getPage(1).then(function(p){ var v = p.getViewport({ scale: 1 }), q = p.getViewport({ scale: W / v.width }), c = tela(q.width, q.height), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return p.render({ canvasContext: g, viewport: q }).promise.then(function(){ doc.destroy(); return desa(c); }); }); });
    if (!/^image\//.test(d.mime)) return ''; return new Promise(function(ok, ko){ var u = URL.createObjectURL(new Blob([d.u], { type: d.mime })), x = new Image(); x.onload = function(){ var k = Math.max(W / x.naturalWidth, 1e-3), c = tela(W, Math.min(x.naturalHeight * k, 400)), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(x, 0, 0, W, x.naturalHeight * k); URL.revokeObjectURL(u); ok(desa(c)); }; x.onerror = function(){ URL.revokeObjectURL(u); ko(new Error('format')); }; x.src = u; }); }); }
function fxMinis(e){ if ((navigator.connection || {}).saveData) return; $$('.fx-m[data-fxm]:not(.ok)', e).slice(0, 8).reduce(function(z, m){ return z.then(function(){ if (!m.isConnected || m.classList.contains('ok')) return; return fxDibuixa(m.dataset.fxm).then(function(u){ if (!u || !m.isConnected || m.classList.contains('ok')) return; m.insertAdjacentHTML('beforeend', '<img src="' + u + '" alt="">'); m.classList.add('ok', 'nova'); }).catch(function(){}); }); }, Promise.resolve()); }
/* sempre en una sola fila, n'hi hagi dos o deu. Si no hi caben, es passen amb el dit, amb una fletxa a cada costat on en quedin més (a l'ordinador, en columnes iguals) */
function ajustaArxius(e){ var n = $$('[data-fitxer],a', e).length, am = n > 2 ? 152 : 128, cols = Math.max(1, Math.floor((e.clientWidth + 8) / (am + 8))); fxMinis(e); e._w = e.clientWidth; e.classList.remove('una', 'mes', 'fi', 'mig'); e.scrollLeft = 0; if (n <= cols) { e.classList.add('una'); return; } e.style.setProperty('--n', Math.max(2, Math.min(4, cols)));
  e.classList.add('mes'); (e.onscroll = function(){ e.classList.toggle('fi', e.scrollLeft + e.clientWidth > e.scrollWidth - 10); e.classList.toggle('mig', e.scrollLeft > 10); })(); }
window.addEventListener('resize', function(){ $$('.sheet .fr-ax').forEach(function(e){ if (e.clientWidth !== e._w) ajustaArxius(e); }); });   // si només canvia l'alçada (la barra del navegador), la fila es queda on era
/* la fletxa porta al primer que no es veu sencer d'aquell costat */
document.addEventListener('click', function(v){ var b = v.target.closest && v.target.closest('[data-axf]'); if (!b) return; var e = b.parentNode.querySelector('.fr-ax'), R = e.getBoundingClientRect(), z = 46, d = +b.dataset.axf, F = $$('[data-fitxer],a', e).map(function(x){ return x.getBoundingClientRect(); }), x = d > 0 ? F.filter(function(r){ return r.right > R.right - z + 1; })[0] : F.filter(function(r){ return r.left < R.left + z - 1; }).pop(); if (!x) return;
  e.scrollTo({ left: e.scrollLeft + (d > 0 ? x.left - R.left - z : x.right - R.right + z), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });

/* ---------- obrir-los sense entrar a la reserva ----------
   A l'itinerari, cada fila que té fitxers porta un botó petit. Si n'hi ha més d'un, es passen de l'un a l'altre al visor */
function botoFitxers(id, n){ return n ? '<button type="button" class="rv-b fx-b" data-fxres="' + esc(id.replace(/-f$/, '')) + '" title="' + plural(n, 'fitxer', 'fitxers') + '" aria-label="Obrir ' + (n === 1 ? 'el fitxer' : 'els ' + n + ' fitxers') + '">' + CLIP + '<span>' + (n === 1 ? 'Fitxer' : 'Fitxers') + '</span>' + (n > 1 ? '<b>' + n + '</b>' : '') + '</button>' : ''; }
function obreFitxersDe(id){ var r = reservaDe(id), L = r ? r.o.arxius || [] : [], F = L.filter(function(f){ return f.id; }).map(function(f){ return { id: f.id, nom: nomArxiu(f) }; }); if (F.length) veureFitxer(F[0].id, F[0].nom, { tit: r.tit, llista: F }); else if (L[0] && /^https?:/.test(L[0].url || '')) window.open(L[0].url, '_blank', 'noopener'); }
/* un allotjament: la seva fitxa a la plataforma, on és i els fitxers, en tres botons petits que es toquen des de la llista */
function botonsHotel(o){ var q = o.adreca || o.nom ? [o.nom, o.adreca || nomCurt(o.ciutat || '')].filter(Boolean).join(', ') : '';
  return '<div class="rv-bt">' + hwHtml(o) + (q ? '<a class="rv-b ub" target="_blank" rel="noopener" title="Obrir-ho a Google Maps" aria-label="' + esc(o.nom || 'Allotjament') + ': on és" href="' + mapaUrl(q) + '">' + icoGM('ones') + '<span>Ubicació</span></a>' : '') + botoFitxers(cardId('A', o.id), (o.arxius || []).length) + '</div>'; }
/* els mateixos a la finestra: on és i la plataforma, meitat i meitat (els fitxers ja hi són, a sobre, amb miniatura) */
function botonsFitxa(r){ var h = filaOnEs(r) + (r.k === 'A' ? hwHtml(r.o, true) : ''); return h ? '<div class="fr-2">' + h + '</div>' : ''; }
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-fxres]'); if (!b || !D) return; e.preventDefault(); e.stopPropagation(); obreFitxersDe(b.dataset.fxres); }, true);

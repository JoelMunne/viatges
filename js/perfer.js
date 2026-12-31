/* =================== PER FER ===================
   Una sola llista, al Resum, amb el que falta de les reserves: el que és urgent o no quadra, el que s'ha de reservar i de pagar, i el que convé repassar.
   Surt d'on ja se sap: queFalta (resum.js) i avRevisa (avui.js); aquí s'ajunta, sense repetir res, i es dibuixa. A la targeta hi ha els primers; en obrir-la, tots.
   Els preparatius (passaport, visats, vacunes…) i les dates límit van a part, a «Abans de marxar» (tjTasques, a targetes.js).
   Tocant una fila es va on s'arregla. Un avís que és intencionat es descarta amb el ✓, només en aquest dispositiu */
var PF_GR = [['u', 'Urgent'], ['r', 'Per reservar'], ['p', 'Per pagar'], ['m', 'Per repassar']];

/* { g: a quin apartat va, ic, c: el color de la icona, t, s, at: on porta, k: com es descarta, fet } */
function perFer(N){ var av = dn(SV.avui()), I = avIgnorats(), L = [];
  queFalta(N).forEach(function(x){ var c = FAL_C[x.ic] || 't'; L.push({ g: x.g === 2 ? 'u' : c === 'p' ? 'p' : 'r', ic: x.ic, c: c, t: x.t, s: esc(x.s || ''), at: x.at }); });
  /* de la revisió: les coincidències i les nits per decidir ja hi són, i el que ja ha passat no cal. Si d'un vol falten unes quantes dades, van juntes */
  var V = {}; avRevisa().forEach(function(x){ if (x.sol || /^Sense allotjament/.test(x.t) || x.d != null && x.d < av) return; var d = avDibuix(x), fet = I.indexOf(x.key) >= 0, m = /^Falta l’hora/.test(x.t) ? 'hora' : /^Falta el número/.test(x.t) ? 'número' : /^Horari d’escala/.test(x.t) ? 'hores de l’escala' : '', j = m && V[x.id + fet];
    if (j) { j.k += ',' + x.key; if (j.que.indexOf(m) < 0) j.que.push(m); j.t = j.que.length > 1 ? 'Falten dades del trajecte' : { 'hora': j.t, 'número': 'Falten els números de vol', 'hores de l’escala': 'Falten hores de les escales' }[m]; j.s = punts([esc(curtDia(x.d)), esc(j.que.length > 1 ? iY(j.que) : j.ruta), j.que.length > 1 ? esc(j.ruta) : ''], true); return; }
    j = { g: x.greu ? 'u' : 'm', ic: d.ic, c: d.c, t: d.t, s: d.s, at: avOnVa(x), k: String(x.key), fet: fet, que: [m], ruta: x.s }; if (m) V[x.id + fet] = j; L.push(j); });
  var o = PF_GR.map(function(x){ return x[0]; }); L.forEach(function(x, i){ x.i = i; }); return L.sort(function(a, b){ return o.indexOf(a.g) - o.indexOf(b.g) || a.i - b.i; }); }
function filaPf(x){ var cos = '<i class="' + x.c + '" aria-hidden="true">' + ico(ICO_D[x.ic] ? x.ic : 'schedule') + '</i><span><b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + x.s + '</small>' : '') + '</span>', t = x.fet ? 'Tornar-ho a avisar' : 'És intencionat';
  return '<li' + (x.fet ? ' class="fet"' : '') + '><button type="button" class="pf" ' + x.at + '>' + cos + (x.k ? '' : CHEV) + '</button>' + (x.k ? '<button type="button" class="ar-ok" data-pfok="' + esc(x.k) + '" title="' + t + '" aria-label="' + t + ': ' + esc(x.t) + '">' + ico(x.fet ? 'restore_from_trash' : 'check') + '</button>' : '') + '</li>'; }

/* la targeta: els anells (les nits, els trajectes i els pagaments que ja estan) i les primeres coses per fer */
function targetaPerFer(N){ if (!N.length) return ''; var T = perFer(N), L = T.filter(function(x){ return !x.fet; }), R = anellsDe(N), n = L.length, m = n > 6 ? 5 : n; if (!R.length && !n) return '';
  var an = R.length ? '<div class="fa-a"><svg class="anl" viewBox="0 0 120 120" aria-hidden="true">' + R.map(function(x, i){ var c = ' cx="60" cy="60" r="' + (52 - i * 14) + '"'; return '<g class="' + x.k + '"><circle' + c + '/>' + (x.f > 0 ? '<circle class="q"' + c + ' pathLength="100" stroke-dasharray="' + (x.f >= 1 ? 100 : Math.max(2, Math.min(97, x.f * 100))).toFixed(1) + ' 100" style="--i:' + i + '"/>' : '') + '</g>'; }).join('') + '</svg><ul>' + R.map(function(x){ return '<li><button type="button" class="' + x.k + '" ' + x.at + '><i aria-hidden="true">' + ico(x.ic) + '</i><b>' + x.b + '</b><small>' + x.t + '</small></button></li>'; }).join('') + '</ul></div>' : '';
  return targeta('fa', { t: n ? 'Per fer' : 'Tot a punt', ob: T.length ? 1 : 0, cl: 'sola', d: n ? '<span class="ar-n' + (L[0].g === 'u' ? ' greu' : '') + '" title="' + plural(n, 'cosa per fer', 'coses per fer') + '">' + n + '</span>' : '', cos: '<div class="fa-c">' + an + (n ? '<ul class="fa-l">' + L.slice(0, m).map(filaPf).join('') + (n > m ? '<li><button type="button" class="pf mes" data-tjob="fa"><i aria-hidden="true">+' + (n - m) + '</i><span><b>Veure-ho tot</b></span>' + CHEV + '</button></li>' : '') + '</ul>' : '<p class="fa-ok">' + ico('check_circle') + '<span>Teniu les reserves a punt</span></p>') + '</div>' }); }
/* sencera, per apartats */
function cosPerFer(N){ var T = perFer(N), L = T.filter(function(x){ return !x.fet; }), F = T.filter(function(x){ return x.fet; }), ob = !!$('.ar-des[open]');
  return '<div class="ar-ll tj-fa">' + (L.length ? PF_GR.map(function(g){ var G = L.filter(function(x){ return x.g === g[0]; }); return G.length ? '<h4>' + g[1] + '<small>' + G.length + '</small></h4><ul class="fa-l">' + G.map(filaPf).join('') + '</ul>' : ''; }).join('') : '<p class="fa-ok">' + ico('check_circle') + '<span>Teniu les reserves a punt</span></p>') +
    (F.length ? '<details class="ar-des"' + (ob ? ' open' : '') + '><summary>Descartats<small>' + F.length + '</small>' + CHEV + '</summary><ul class="fa-l">' + F.map(filaPf).join('') + '</ul></details>' : '') + '</div>'; }

/* el ✓: un avís que és intencionat. I al revés, des de «Descartats» */
function marcaPf(b){ var li = b.closest('li'), dins = !!b.closest('#tj_f'), torna = li.classList.contains('fet'), K = b.dataset.pfok.split(',').map(Number), I = avIgnorats().filter(function(x){ return K.indexOf(x) < 0; }); memo('avisosDia', JSON.stringify(torna ? I : I.concat(K)));
  var fi = function(){ if (dins) refaFitxaTj(); else refaTj('fa', true); }; b.disabled = true; if (!torna) b.classList.add('fet'); if (QUIET || !li.animate) { fi(); return; }
  li.style.overflow = 'hidden'; li.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(26px)' }], { duration: 220, delay: torna ? 0 : 160, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' }).finished.then(function(){ return li.animate([{ height: li.offsetHeight + 'px' }, { height: 0 }], { duration: 150, easing: 'ease', fill: 'forwards' }).finished; }).then(fi, fi); }
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-pfok]'); if (b && D) { e.stopPropagation(); marcaPf(b); } });
/* des de la llista oberta, primer es tanca i després es va on toca (dos allotjaments alhora ja s'obren al mateix lloc) */
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('.sheet.tjf-fa button.pf:not([data-sol])'); if (b) tancar(); }, true);

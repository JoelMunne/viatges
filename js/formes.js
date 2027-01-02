/* =================== L'ASPECTE DELS FORMULARIS ===================
   Els camps són els de sempre; aquí s'hi posa la mateixa imatge que a la resta de la web:
   una icona rodona a la capçalera, els tipus com a icones per tocar (en lloc d'una llista desplegable) i la cara de cada persona. */
/* la icona i el color de cada finestra, segons el títol */
var FORMA_IC = [[/^Ajustos/, '⚙️', '#5E6B7E'], [/nota$/i, '📝', '#C9A227'], [/^(Tornar diners|Diners tornats)/, '🤝', '#0E8C7A'], [/^Marcar com a pagad?/, '✓', '#2E8B57'], [/^On és /, '📍', '#C8364F'], [/activitat$/, '🎟️', '#8A4FD6'], [/^(Compartir|Enllaç)/i, '🔗', '#0E8C7A']];
/* el color de cada tipus: el mateix a la rajola, a la fila d'icones i a la capçalera */
var TIPUS_G = { avio: '#3A62C4', bus: '#D98A14', tren: '#8A4FD0', vaixell: '#1E86B8', transfer: '#C9574A', cotxe: '#0E8C7A', moto: '#C2447E', altres: '#5E6B7E' }, TIPUS_A = [[/hotel/, '#0E8C7A'], [/hostal|hostel|alberg/, '#3A62C4'], [/apart|pis/, '#8A4FD0'], [/casa|villa/, '#D98A14'], [/resort/, '#1E86B8'], [/home ?stay|guest/, '#C9574A'], [/camping|glamping|tenda/, '#4B8F3A']];
function colTipus(k, v){ if (k === 'transports') return TIPUS_G[grupT(v)] || TIPUS_G.altres; var t = pla(v || ''), x = TIPUS_A.filter(function(y){ return y[0].test(t); })[0]; return x ? x[1] : '#5E6B7E'; }
/* al formulari d'un transport, el logo de la companyia surt a la capçalera i al costat del nom tan bon punt se sap quina és. sol = només si ja se sap: mentre s'escriu no es busca a fora */
function campsVol(){ return $$('#f_num,#esc_f .esc-num input,#t_num,#esc_t .esc-num input').filter(function(e){ return val('f_torn') || !e.closest('#sec_torn'); }); }
function logosFormaVol(){
  var N = campsVol().map(function(e){ return e.value; });
  return logosVol(codisVol(N, val('f_companyia')));
}
function marcaVols(av){
  $$('.vol-num input,.esc-num input,#f_num,#t_num').forEach(function(e){
    var w = e.closest('label'), i = w.querySelector('.aer-c'), c = av && codiAer('', e.value);
    if (w._vol === c) return;
    w._vol = c;
    if (i) i.remove();
    var h = c && logoAer(c);
    if (h) w.insertAdjacentHTML('beforeend', '<i class="aer-c" aria-hidden="true">' + h + '</i>');
  });
}
function logoForma(tipus, sol){ if (!$('#f_companyia')) return ''; var o = window.FRM && FRM.o || {}, t = { tipus: tipus, companyia: val('f_companyia'), plataforma: val('f_plataforma'), origen: val('f_origen'), desti: val('f_desti'), web: o.web, logo: o.logo, arxius: window.FRM && FRM.senseLogo ? [] : o.arxius }; return (modeDe(tipus) === 'avio' ? logosFormaVol() : logoCia(t, sol)) || logoDocu(t); }
function icForma(tipus){ return ambLogo(icTrans(tipus), logoForma(tipus, true)); }
function logoCamp(sol){ var e = $('#f_companyia'), w = e && e.closest('label'), i = w && w.querySelector('.aer-c'); if (!w || !$('#f_tipus')) return; var av = modeDe(val('f_tipus')) === 'avio';
  marcaVols(av);
  if (av) { if (i) i.remove(); w._logo = ''; capForma($('#modal .sheet')); return; }
  suggereixCies(); var h = logoForma($('#f_tipus').value, sol === true); if (!e.value.trim() && modeDe($('#f_tipus').value) !== 'avio' && !/ doc[ "]/.test(h)) h = '';   // sense nom, el camp es queda buit (el logo només surt a dalt)
  if ((w._logo || '') === h) return; w._logo = h; if (i) i.remove(); if (h) { var doc = / doc[ "]/.test(h); i = document.createElement('i'); i.className = 'aer-c' + (/ ample"/.test(h) ? ' ample' : '') + (doc ? ' doc' : ''); if (!doc) i.setAttribute('aria-hidden', 'true');
    i.innerHTML = h + (doc ? '<button type="button" data-treulogo="1" title="Treure aquest logo" aria-label="Treure el logo retallat del bitllet">✕</button>' : ''); w.appendChild(i); } capForma($('#modal .sheet')); }
var LOGO_T = 0;   // mentre s'escriu no es busca a cada lletra: s'espera que s'hagi acabat
['input', 'change'].forEach(function(t){ $('#modal').addEventListener(t, function(e){ if (!/^(?:f_(companyia|num|tipus|plataforma|torn)|t_num|e_[ft]\d+_num)$/.test(e.target.id || '')) return; clearTimeout(LOGO_T); setTimeout(function(){ logoCamp(t === 'input'); }, 0); if (t === 'input') LOGO_T = setTimeout(logoCamp, 900); }); });
$('#modal').addEventListener('click', function(e){ if (!e.target.closest('[data-treulogo]') || !window.FRM) return; e.preventDefault(); delete FRM.o.logo; FRM.senseLogo = true; logoCamp(); });
function capForma(sh){ var h = sh.querySelector(':scope > header'), t = h && h.querySelector('h2'); if (!t || sh.matches('.idees,.cfg,.gu-f') || sh.querySelector('.nt-cap')) return; var tx = t.textContent.replace(/i$/, '').trim(), ic = '', c = '', s;
  if ((s = sh.querySelector('#g_cat'))) { var g = subsG().concat([{ sub: '', ic: '💸', c: '#5E6B7E' }]).filter(function(x){ return x.sub === s.value; })[0]; if (g) { ic = g.ic; c = g.c; } }
  else if ((s = sh.querySelector('#f_tipus')) && window.FRM && FRM.k !== 'activitats') { ic = FRM.k === 'transports' ? tIcon(s.value) : aIcon(s.value); c = colTipus(FRM.k, s.value); }
  else FORMA_IC.some(function(x){ if (!x[0].test(tx)) return false; ic = x[1]; c = x[2]; return true; });
  var i = h.querySelector('.fo-ic'); if (!ic) { if (i) i.remove(); return; } if (!i) { i = document.createElement('i'); i.className = 'fo-ic'; i.setAttribute('aria-hidden', 'true'); h.insertBefore(i, h.firstChild); }
  var ck = ic + (s && s.id === 'f_tipus' ? s.value + (FRM.k === 'transports' ? logoForma(s.value, true) : '') : ''); if (i._e !== ck) { i._e = ck; i.className = 'fo-ic' + (s && s.id === 'f_tipus' && FRM.k !== 'activitats' ? FRM.k === 'transports' ? ' m-' + modeDe(s.value) : ' c-A' : ''); i.innerHTML = ic === '✓' ? '✓' : s && s.id === 'f_tipus' && FRM.k === 'transports' ? icForma(s.value) : icE(ic); } i.style.setProperty('--c', c); }
/* un desplegable de tipus, com a fila d'icones. El desplegable hi continua sent (amagat): la resta del codi el llegeix igual */
function filaTipus(s, ic){ var w = s.closest('label'); if (!w || s.dataset.fila || s.options.length < 2) return; s.dataset.fila = 1; w.classList.add('ft-sel'); if (w.parentNode.classList.contains('fg')) w.parentNode.classList.add('amb-ft');
  var d = document.createElement('div'); d.className = 'ft'; d.setAttribute('role', 'radiogroup'); d.setAttribute('aria-label', w.querySelector('span').textContent.replace('*', '').trim());
  d.innerHTML = Array.prototype.map.call(s.options, function(o, i){ var x = ic(o); return '<button type="button" role="radio" data-ft="' + i + '" aria-checked="false" class="' + (x[3] || '') + '"><i style="--c:' + x[1] + '" aria-hidden="true">' + (/^</.test(x[0]) ? x[0] : icE(x[0])) + '</i><span>' + esc(x[2]) + '</span></button>'; }).join('');
  w.insertAdjacentElement('afterend', d);
  var posa = function(mou){ $$('[data-ft]', d).forEach(function(b, i){ var si = i === s.selectedIndex; b.setAttribute('aria-checked', si); if (si && mou !== false) d.scrollLeft = Math.max(0, b.offsetLeft - d.offsetLeft - (d.clientWidth - b.offsetWidth) / 2); }); capForma(s.closest('.sheet')); };
  d.addEventListener('click', function(e){ var b = e.target.closest('[data-ft]'); if (!b || s.selectedIndex === +b.dataset.ft) return; s.selectedIndex = +b.dataset.ft; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); });
  s.addEventListener('change', function(){ posa(false); }); posa(); }
/* un desplegable de persones, amb la cara de qui hi ha triat */
function caraSelect(s){ var w = s.closest('label'); if (!w || s.dataset.cara) return; s.dataset.cara = 1; w.classList.add('amb-cara'); var i = document.createElement('i'); i.setAttribute('aria-hidden', 'true'); s.insertAdjacentElement('beforebegin', i);
  var posa = function(){ i.className = 'cara' + (s.value ? '' : ' buida'); i.textContent = s.value ? inicials(s.value) : '?'; }; s.addEventListener('change', posa); posa(); }
/* un import llarg es fa una mica més petit, perquè es vegi sencer */
function midaImport(i){ if (!i) return; i.style.fontSize = ''; var m = parseFloat(getComputedStyle(i).fontSize) || 38; while (m > 20 && i.scrollWidth > i.clientWidth) { m -= 1.5; i.style.setProperty('font-size', m + 'px', 'important'); } }
$('#modal').addEventListener('input', function(){ setTimeout(function(){ $$('.fo-tk .tk-q,.fo-tk #g_q').forEach(midaImport); }, 0); });
/* els camps obligatoris porten una estrelleta (la posa l'estil). Si una opció fa que un camp deixi de ser-ho, o que ho sigui, també canvia */
var OBLIGA = { f_origen: 1, f_desti: 1, f_dataSortida: 1, f_nom: 1, f_ciutat: 1, f_entrada: 1, f_sortida: 1, f_data: 1, g_q: 1, g_canvi: 1, g_conc: 1, g_data: 1, g_pag: 1, n_tit: 1, l_q: 1, pl_nom: 1, pl_data: 1, c_nom: 1 };
function obligatoris(sh){ if (!sh || !D) return; var o = window.FRM && FRM.o, torn = sh.querySelector('#f_torn'), R = Object.assign({}, OBLIGA, { t_dataSortida: torn && torn.checked });
  if (o && !sh.classList.contains('sense-pag')) o.reserves.forEach(function(r, i){ R['r' + i + '_pagador'] = R['r' + i + '_preu'] = 1; });
  $$('label.f', sh).forEach(function(l){ var i = l.querySelector('input,select,textarea'), si = !!(i && (R[i.id] || l.classList.contains('esc-c')) && !i.disabled); if (l.classList.contains('oblig') !== si) l.classList.toggle('oblig', si); if (i && si !== (i.getAttribute('aria-required') === 'true')) { if (si) i.setAttribute('aria-required', 'true'); else i.removeAttribute('aria-required'); } });
  var h = sh.querySelector('#g_entre'); h = h && h.parentNode.querySelector('h3'); if (h && !h.querySelector('.ob-h')) { var e = document.createElement('i'); e.className = 'ob-h'; e.setAttribute('aria-hidden', 'true'); h.insertBefore(e, h.firstChild.nextSibling); } }
['change', 'click'].forEach(function(t){ $('#modal').addEventListener(t, function(){ setTimeout(function(){ var sh = $('#modal .sheet'); obligatoris(sh); if (sh) quadra(sh); }, 0); }); });
/* si en una targeta de dues columnes l'última casella queda sola a la fila, l'ocupa sencera */
function quadra(sh){ $$('.fg:not(.amb-ft):not(.fg-hores):not(.fg-nits)', sh).forEach(function(g){ $$('label.f.sol', g).forEach(function(l){ l.classList.remove('sol'); }); var L = $$('label.f', g).filter(function(l){ return l.getClientRects().length; }), u = L[L.length - 1], r, G; if (!u) return; r = u.getBoundingClientRect(); G = g.getBoundingClientRect(); if (r.width < G.width - 8 && r.left < G.left + 8) u.classList.add('sol'); }); }
function guarneix(){ var sh = $('#modal .sheet'); if (!sh || !D) return; logoCamp(document.activeElement === $('#f_companyia')); if (!sh.matches('.fp,.idees,.escan,.mini,.conf')) sh.classList.add('fx');   // les finestres sense passos, amb els mateixos camps i botons
  obligatoris(sh); var curt = function(t){ return String(t).split(' / ')[0].trim(); }, s;
  if ((s = sh.querySelector('#g_cat'))) filaTipus(s, function(o){ var g = subsG().filter(function(c){ return c.sub === o.value; })[0]; return g ? [g.ic, g.c, g.n] : [o.textContent.trim().split(' ')[0], '#5E6B7E', o.textContent.trim().split(' ').slice(1).join(' ')]; });
  if ((s = sh.querySelector('#f_tipus')) && window.FRM && FRM.k !== 'activitats') { var T = FRM.k === 'transports'; filaTipus(s, function(o){ return T ? [icTrans(o.value), colTipus('transports', o.value), curt(o.value), 'm-' + modeDe(o.value)] : [aIcon(o.value), colTipus('allotjaments', o.value), curt(o.value), 'c-A']; }); }
  $$('#g_pag,[id$="_pagador"]', sh).forEach(caraSelect); $$('.fo-tk .tk-q,.fo-tk #g_q', sh).forEach(midaImport); capForma(sh); if (window.FP) miraPas(); quadra(sh); if (window.tktMira) tktMira(); }   // ara que se sap què és obligatori, si ja es pot desar
(function(){ var el = $('#modal'), t = null; if (!el) return; new MutationObserver(function(){ if (t) return; t = Promise.resolve().then(function(){ t = null; guarneix(); }); }).observe(el, { childList: true, subtree: true }); })();

/* qui paga a qui, a dalt de «Marcar com a pagat» */
function capPagat(de, a, q, sota){ return '<div class="pg-cap"><span>' + cara(de) + '<b>' + esc(de) + '</b></span><span class="pg-q"><b id="pg_q">' + eur(q) + '</b><i aria-hidden="true"></i></span>' + (a ? '<span>' + cara(a) + '<b>' + esc(a) + '</b></span>' : '<span><i class="cara" aria-hidden="true">' + icE('🏨') + '</i><b>' + esc(sota || '') + '</b></span>') + '</div>'; }

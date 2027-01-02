/* =================== ELS FORMULARIS, PAS A PAS ===================
   En lloc de tot el formulari de cop, una pregunta a cada pantalla. Els camps són sempre a la pàgina (els passos que no toquen, amagats): desar, llegir una reserva o marcar un error funcionen igual.
   Nou: «Següent» fins al final. Si ja hi ha prou dades, a mig camí també es pot desar. En editar, els passos són pestanyes: s'hi va directament i es desa quan es vol. */
var FP = null;   // { sh, P: els passos, i: on som, nou, max: fins on s'ha arribat }
var ICO_GIRA = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 20V5M4 8.500 8 4.500l4 4M16 4v15M12 15.500l4 4 4-4"/></svg>';
var ICO_ENRERE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5.500M11.500 5.500 5 12l6.500 6.500"/></svg>', ICO_SEG = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13.500M12.500 5.500 19 12l-6.500 6.500"/></svg>';

function passos(nou){ var sh = $('#modal .sheet'), P = sh ? $$('.pas:not(.fora)', sh) : []; FP = null; if (P.length < 2) return;
  if (window.SENSE_PASSOS) { sh.classList.add('fp-tot'); return; }   // tot en una pàgina (només per a les proves)
  sh.classList.add('fp', nou ? 'fp-nou' : 'fp-ed'); FP = { sh: sh, P: P, i: -1, nou: !!nou, max: 0 };
  var n = document.createElement('nav'); n.className = 'fp-n'; n.setAttribute('aria-label', 'Passos del formulari');
  n.innerHTML = navPas(P); sh.querySelector(':scope > header').appendChild(n);
  sh.querySelector(':scope > header').insertAdjacentHTML('afterend', '<button type="button" class="fp-r" id="fp_r" data-fpv="' + (nou && P[0].dataset.n === 'Tipus' ? 1 : 0) + '" hidden></button>');
  var f = sh.querySelector(':scope > .foot'); if (nou) { f.insertAdjacentHTML('afterbegin', '<button type="button" class="fp-b" id="fp_b" aria-label="Enrere" title="Enrere">' + ICO_ENRERE + '</button>'); f.insertAdjacentHTML('beforeend', '<button type="button" class="btn pri" id="fp_s">Següent' + ICO_SEG + '</button>'); }
  vaPas(0, 0); }
function navPas(P){ return P.map(function(p, i){ return '<button type="button" data-fpv="' + i + '"><i aria-hidden="true"></i><span>' + esc(p.dataset.t || p.dataset.n) + '</span></button>'; }).join(''); }
/* hi ha un pas de més o de menys (la tornada): es queda on s'era */
function refesPassos(){ if (!FP) return; var ara = FP.P[FP.i], lluny = FP.P[FP.max], P = $$('.pas:not(.fora)', FP.sh), n = FP.sh.querySelector('.fp-n'), h; h = navPas(P); if (P.length === FP.P.length && n.innerHTML.replace(/ (class|aria-[a-z]+|disabled)="[^"]*"/g, '') === h.replace(/ (class|aria-[a-z]+|disabled)="[^"]*"/g, '')) return; $$('.pas.fora', FP.sh).forEach(function(p){ p.hidden = true; }); FP.P = P; FP.i = Math.max(0, P.indexOf(ara)); FP.max = Math.max(FP.i, P.indexOf(lluny)); n.innerHTML = h; var y = FP.sh.scrollTop, e = $('#err') ? $('#err').textContent : ''; vaPas(FP.i, 0); FP.sh.scrollTop = y; if (e) $('#err').textContent = e; }
/* va a un pas. dir: cap on llisca (1 endavant, -1 enrere, 0 no llisca) */
function vaPas(i, dir){ if (!FP) return; i = Math.max(0, Math.min(FP.P.length - 1, i)); var sh = FP.sh, abans = FP.i, fi = i === FP.P.length - 1; if (dir == null) dir = i > abans ? 1 : i < abans ? -1 : 0; FP.i = i; FP.max = Math.max(FP.max, i);
  FP.P.forEach(function(p, j){ p.hidden = j !== i; p.classList.remove('ve', 'torna'); }); var p = FP.P[i]; if (dir && i !== abans) { void p.offsetWidth; p.classList.add(dir > 0 ? 've' : 'torna'); }
  sh.classList.toggle('fp-0', i === 0); sh.classList.toggle('fp-fi', fi); sh.dataset.pas = p.dataset.n;
  $$('.fp-n button', sh).forEach(function(b, j){ b.classList.toggle('fet', j < i); b.setAttribute('aria-current', j === i ? 'step' : 'false'); b.disabled = FP.nou && j > FP.max; b.setAttribute('aria-label', FP.nou ? 'Pas ' + (j + 1) + ' de ' + FP.P.length + ': ' + FP.P[j].dataset.n : FP.P[j].dataset.n); });
  if ($('#fp_b')) $('#fp_b').hidden = i === 0; if ($('#fp_s')) $('#fp_s').hidden = fi; if ($('#err')) $('#err').textContent = '';
  resumPas(); miraPas(); quadra(sh); if (abans >= 0) sh.scrollTop = 0; var o = FP.P[0].querySelector('.om'), q = $('#om'); if (q && !o) { }
  if (abans < 0 && petita()) return;   // al mòbil, en obrir-lo no surt el teclat
  var c = petita() ? null : $$('input:not([type=checkbox]):not([type=file]):not([readonly]),select,textarea', p).filter(function(e){ return e.offsetParent && !e.closest('.ft-sel') && !e.closest('.om') && !e.value; })[0]; if (c && !/^(date|time)$/.test(c.type)) c.focus({ preventScroll: true }); else if (abans >= 0) { var t = p.querySelector('.pas-t'); if (t) t.focus({ preventScroll: true }); } }
/* el pas on hi ha aquest camp, a la vista */
function pasDe(e){ if (!FP || !e) return; var p = e.closest('.pas'), i = FP.P.indexOf(p); if (i >= 0 && i !== FP.i) { var t = $('#err') ? $('#err').textContent : ''; vaPas(i); if (t) $('#err').textContent = t; } }

/* ---------- què falta ---------- */
var FP_DIU = { f_origen: 'd’on sortiu', f_desti: 'on aneu', f_dataSortida: 'el dia que sortiu', t_dataSortida: 'el dia de la tornada', f_nom: 'el nom', f_ciutat: 'la ciutat', f_entrada: 'el dia d’entrada', f_sortida: 'el dia de sortida', f_data: 'el dia', g_q: 'l’import', g_canvi: 'el canvi', g_conc: 'què és', g_data: 'el dia', g_pag: 'qui ho ha pagat' };
/* els camps obligatoris que encara són buits (d'un pas, o de tots) */
function buitsPas(on){ return $$('label.f.oblig', on).map(function(l){ return l.querySelector('input,select,textarea'); }).filter(function(e){ return e && !e.disabled && !e.closest('.hide,[hidden]:not(.pas)') && !String(e.value).trim(); }); }
function dubtesPas(p){ var v = function(id){ var e = $('#' + id, p); return e ? e.value : ''; };   // dates que no poden ser
  if (v('f_dataArribada') && v('f_dataArribada') < v('f_dataSortida')) return [TR_GRUP[grupT(v('f_tipus') || val('f_tipus'))].ll ? 'La devolució no pot ser abans de la recollida.' : 'L’arribada no pot ser abans de la sortida.', ['f_dataArribada']];
  if (v('f_entrada') && v('f_sortida') && v('f_sortida') <= v('f_entrada')) return ['La sortida ha de ser després de l’entrada.', ['f_sortida']];
  if ($('#g_entre', p) && !$('#g_entre .mchip.in')) return ['Tria entre qui es reparteix.', []];
  return null; }
function seguentPas(){ if (!FP) return; var p = FP.P[FP.i], B = buitsPas(p), d = !B.length && dubtesPas(p);
  if (B.length || d) { var LL = $('#f_tipus') && FRM && FRM.k === 'transports' && TR_GRUP[grupT(val('f_tipus'))].ll, N = B.map(function(e){ return LL && { f_origen: 'on es recull', f_desti: 'on es torna', f_dataSortida: 'el dia de la recollida' }[e.id] || FP_DIU[e.id] || e.closest('label').querySelector('span').textContent.toLowerCase(); }).filter(function(x, i, A){ return A.indexOf(x) === i; }); marcaMal(d ? d[1] : B.map(function(e){ return e.id; })); $('#err').textContent = d ? d[0] : (N.length > 1 ? 'Falten ' : 'Falta ') + iY(N) + '.'; return; }
  vaPas(FP.i + 1); }
/* si ja hi ha tot el que cal, es pot desar sense passar per la resta. Al primer pas no, si només és triar el tipus */
function miraPas(){ if (!FP) return; var sh = FP.sh, tot = !buitsPas(sh).length && !dubtesPas(sh); sh.classList.toggle('fp-prou', tot && FP.nou && FP.P[FP.i].dataset.n !== 'Tipus'); }

/* ---------- el que ja s'ha posat, en una línia ---------- */
function resumPas(){ var r = $('#fp_r'); if (!r) return; var v = function(id){ return val(id); }, dia = function(x){ return x && dn(x) != null ? fdC(dn(x)) : ''; }, ic = '', t = '', s = [], cl = '', st = '', des = +r.dataset.fpv;
  if ($('#g_conc')) { var g = subsG().filter(function(c){ return c.sub === v('g_cat'); })[0]; ic = icE(g ? g.ic : '💸'); t = v('g_conc'); var q = num(v('g_q')); s = [q > 0 ? q.toLocaleString('ca-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + ($('#g_mon').value === 'EUR' ? '€' : $('#g_mon').value) : '']; if (g && g.c) st = '--mc:' + fosc(g.c) + ';--mt:' + suauC(g.c); else cl = 'c-X'; }
  else if (FRM && FRM.k === 'transports') { ic = icForma(v('f_tipus')); t = [v('f_origen'), v('f_desti')].filter(Boolean).map(nomCurt).join(' → '); s = [dia(v('f_dataSortida')), v('f_horaSortida')]; if (esLloguer({ tipus: v('f_tipus'), origen: v('f_origen'), desti: v('f_desti'), dataSortida: v('f_dataSortida'), dataArribada: v('f_dataArribada') })) { t = mateixLloc(v('f_origen'), v('f_desti')) ? nomTipus(v('f_tipus')) + ', ' + nomCurt(v('f_origen')) : t; s = [rangCurt(dn(v('f_dataSortida')), dn(v('f_dataArribada')))]; } cl = 'm-' + modeDe(v('f_tipus')); }
  else if (FRM && FRM.k === 'allotjaments') { var a = dn(v('f_entrada')), b = dn(v('f_sortida')); ic = icE(aIcon(v('f_tipus'))); t = v('f_nom') || v('f_ciutat'); s = [a != null && b != null ? rangCurt(a, b) : '', b > a ? nitsT(b - a) : '']; cl = 'c-A'; }
  else if (FRM) { ic = icE('🎟️'); t = v('f_nom'); s = [dia(v('f_data')), v('f_hora')]; cl = 'c-X'; }
  r.hidden = !FP || !FP.nou || FP.i <= des || !t; if (r.hidden) return; r.className = 'fp-r ' + cl; r.style.cssText = st; r.innerHTML = '<i class="rv-ic" aria-hidden="true">' + ic + '</i><span><b>' + esc(t) + '</b>' + (s.filter(Boolean).length ? '<small>' + punts(s) + '</small>' : '') + '</span><em>Canviar</em>'; }

/* un color, molt clar (per al fons) */
function suauC(h){ var n = parseInt(String(h).slice(1), 16); return isNaN(n) ? '#F1F5F3' : 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function(v){ return Math.round(255 - (255 - v) * .14); }).join(',') + ')'; }

/* ---------- clics i tecles ---------- */
document.addEventListener('click', function(e){ var t = e.target.closest && e.target.closest('#fp_s,#fp_b,[data-fpv],.pas .ft [data-ft],[data-st]'); if (!t) return;
  if (t.dataset.st) { var x = t.parentNode.querySelector('input'), n = Math.max(0, (parseInt(x.value, 10) || 0) + +t.dataset.st); x.value = n || ''; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); return; }
  if (!FP) return;
  if (t.id === 'fp_s') seguentPas(); else if (t.id === 'fp_b') vaPas(FP.i - 1); else if (t.dataset.fpv) vaPas(+t.dataset.fpv);
  else if (FP.nou && FP.P[FP.i].dataset.n === 'Tipus') { var f = FP; setTimeout(function(){ if (FP === f && FP.i === 0) vaPas(1); }, 190); } });
/* Retorn: endavant (a l'últim pas, desa) */
document.addEventListener('keydown', function(e){ if (e.key !== 'Enter' || e.defaultPrevented || !FP || !FP.nou || !e.target.closest('.pas') || !e.target.matches('input:not([type=checkbox]):not([type=file])')) return; if (document.querySelector('.sug:not([hidden])')) return; e.preventDefault(); if ($('#fp_s') && !$('#fp_s').hidden) seguentPas(); });
['input', 'change', 'click'].forEach(function(t){ $('#modal').addEventListener(t, function(){ if (FP) setTimeout(function(){ if (!FP) return; miraPas(); }, 10); }); });
var tancarPas = tancar; tancar = function(){ if (!SALTA_TANCAR) FP = null; tancarPas.apply(this, arguments); };   // (SALTA_TANCAR: acaba de contestar el servidor, i el formulari que hi ha obert ja és un altre)

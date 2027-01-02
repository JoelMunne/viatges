/* =================== AMB UN PAGAMENT CONFIRMAT ===================
   Quan algú ja ha pagat, el que mou els diners de tots queda tancat: el preu, les nits, qui hi va i si la resta paga ara o al final només ho pot canviar el propietari del viatge.
   La resta (hores, adreça, codis, notes, arxius…) la pot seguir editant tothom. Qui té el pagament confirmat ho diu SV.pagats, a servidor.js */

/* =================== «servidor» =================== */
SV.cadenat = function(k, vell){ return !CREADOR && vell && !vell.pla ? SV.pagats(k, vell) : null; };
SV.tancat = function(S, k, vell, o){ if (!SV.cadenat(k, vell)) return; var no = function(que){ throw new Error('Ja hi ha un pagament confirmat: només el propietari del viatge pot canviar ' + que + '.'); }, M = S.config.membres || [], n = function(v){ return parseFloat(v) || 0; }, mateix = function(A, B){ return M.every(function(m){ return (A.indexOf(m) >= 0) === (B.indexOf(m) >= 0); }); };
  if (!(k === 'despeses' && vell.tipus === 'liquidacio') && alFinal(k, vell) !== alFinal(k, o)) no('quan paga la resta');
  if (k === 'despeses') { if (vell.tipus === 'liquidacio') return; if (Math.abs(n(vell.quant) - n(o.quant)) > .006 || vell.moneda !== String(o.moneda || monedaBase(S)).toUpperCase() || vell.moneda !== monedaBase(S) && Math.abs(n(vell.canvi) - n(o.canvi)) > 1e-6) no('l’import'); if (vell.pagador !== o.pagador) no('qui ho ha pagat');
    if (!mateix(vell.entre || [], o.entre || []) || !!vell.parts !== !!o.parts || vell.parts && M.some(function(m){ return Math.abs(n(vell.parts[m]) - n(o.parts[m])) > .006; })) no('com es reparteix'); return; }
  if (k === 'allotjaments' && (vell.entrada !== o.entrada || vell.sortida !== o.sortida)) no('els dies');
  var A = vell.reserves || [], B = o.reserves || []; if (A.length !== B.length || A.length > 1 && SV.igual(S, vell) !== SV.igual(S, o)) no('com es reparteix');
  /* el que encara no s'havia dit (un preu o un pagador en blanc) sí que es pot posar */
  B.forEach(function(r, i){ var v = A[typeof r.oi === 'number' ? r.oi : i]; if (!v) no('com es reparteix'); if (n(v.preu) && Math.abs(n(v.preu) - n(r.preu)) > .006) no('el preu'); if (v.pagador && v.pagador !== r.pagador) no('qui ho paga');
    if (!mateix(SV.partics(S, v), M.filter(function(m){ return m === r.pagador || (r.estats || {})[m] && r.estats[m] !== 'no'; }))) no('qui hi va'); }); };

/* =================== als formularis =================== */
/* el que està tancat es veu, però no es pot tocar; al costat, qui ho pot canviar. En tocar-ho, si és el propietari, hi entra i continua on era */
function cadenats(){ var sh = $('.sheet'), k, v; if (!sh) return; if ($('#g_q')) { k = 'despeses'; v = CAD_G; } else if (FRM && FRM.o && FRM.o.id) { k = FRM.k; v = trobaD(k, FRM.o.id); } if (!v || !SV.cadenat(k, v) || k !== 'despeses' && faltaPag(k, v)) return;
  sh.classList.add('cad'); var tanca = function(q){ $$(q, sh).forEach(function(e){ e.inert = true; }); }, nota = function(on, t){ var e = $(on, sh); if (!e || sh.querySelector('[data-cadenat="' + on + '"]')) return; e.insertAdjacentHTML('beforebegin', '<button type="button" class="cd-n" data-cadenat="' + on + '">' + ICO_CADENAT + '<span><b>Ja hi ha un pagament</b><small>' + t + '</small></span><em>Entrar</em></button>'); };
  if (k === 'despeses') { if (v.tipus === 'liquidacio') return; tanca('.fo-tk'); tanca('label.f:has(#g_pag)'); tanca('.gmode'); tanca('#g_entre'); tanca('#g_parts'); tanca('#g_pp'); nota('#tkt_D', 'L’import només el canvia el propietari'); nota('.pas[data-n=Qui]>section', 'El repartiment només el canvia el propietari'); tanca('.quan'); nota('.quan', 'Si es paga ara o al final, només ho canvia el propietari'); return; }
  if (k === 'allotjaments') { tanca('.fg-nits'); nota('.fg-nits', 'Les nits només les canvia el propietari'); }
  tanca('#res_tk'); tanca('.fg-pag label.f:has(select)'); tanca('.res .rh .linkbtn'); tanca('.fg-pag label.f:has([id$=_preu])'); tanca('.mchips'); tanca('.qh'); tanca('.r-ig'); tanca('.quan'); if ($('#addres')) $('#addres').hidden = true; nota('#res_tk', 'El preu, qui hi va i quan paga la resta només ho canvia el propietari'); }
var CAD_G = null, pintarReservesCad = pintarReserves; pintarReserves = function(){ pintarReservesCad.apply(this, arguments); cadenats(); };
var formDespesaCad = formDespesa; formDespesa = function(g){ CAD_G = g && g.id ? trobaD('despeses', g.id) : null; var r = formDespesaCad.apply(this, arguments); if (CAD_G) cadenats(); return r; };
/* entra com a propietari i torna al mateix formulari, amb el que s'hi hagués escrit */
function obreCadenat(){ var g = $('#g_q') ? CAD_G : null, k = g ? 'despeses' : FRM.k, id = g ? g.id : FRM.o.id, E = [], pas = FP ? FP.i : 0;
  $$('.sheet :is(input,select,textarea)[id]').forEach(function(e){ if (e.type === 'file' || e.closest('[inert]')) return; var ara = e.type === 'checkbox' ? e.checked : e.value, era = e.type === 'checkbox' ? e.defaultChecked : e.tagName === 'SELECT' ? (Array.prototype.filter.call(e.options, function(o){ return o.defaultSelected; })[0] || e.options[0] || {}).value : e.defaultValue; if (ara !== era) E.push([e.id, ara]); });
  demanarCreador(function(){ var v = trobaD(k, id); if (!v) { tancar(); return; } if (g) formDespesa(v); else formulari(k, v); E.forEach(function(x){ var e = $('#' + x[0]); if (!e) return; if (e.type === 'checkbox') e.checked = x[1]; else e.value = x[1]; ['input', 'change'].forEach(function(t){ e.dispatchEvent(new Event(t, { bubbles: true })); }); });
    if (FP) vaPas(pas, 0); }, { tit: 'Canviar-ho', txt: 'Ja hi ha un pagament confirmat, i això mou els comptes de tots.' }); }
document.addEventListener('click', function(e){ if (!e.target.closest || !D || CREADOR) return; if (e.target.closest('[data-cadenat]')) { obreCadenat(); return; }
  var sh = e.target.closest('.sheet.cad'); if (!sh || e.target.closest('button,a,input,select,textarea,label')) return;
  if ($$('[inert]', sh).some(function(x){ var r = x.getBoundingClientRect(); return r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; })) { var n = $$('.cd-n', sh).filter(function(x){ return x.offsetWidth; })[0]; if (n) { n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); n.classList.remove('mira'); void n.offsetWidth; n.classList.add('mira'); } } });

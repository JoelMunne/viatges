/* =================== EL TRAJECTE, AL FORMULARI ===================
   Abans eren una vintena de camps iguals, un sota de l'altre. Ara:
   · Dalt de tot es tria «Només anada» o «Anada i tornada». La tornada té la seva pantalla (passos.js), igual que la de l'anada.
   · D'un vol només es demana el número i el dia. El que se'n troba surt com un bitllet; els camps hi són a sota, plegats, i s'obren si es toca, si no se sap el número o si el vol no es troba. Si és amb escala, els números van junts.
   · Quan s'ha d'escriure, és una línia: d'on se surt, les escales (o on es canvia de transport) i on s'arriba, cada lloc amb el seu dia, la seva hora i la seva terminal o estació.
   Els camps són els mateixos de sempre i es diuen igual: aquí només es posen a lloc. Desar, llegir un document o omplir-ho amb el número del vol no canvien */
var TJ = null;   // { frm, nou, f: { ob, ple }, t: { ob, ple } } · ob: obert o plegat perquè ho ha dit la persona · ple: ja hi era tot quan s'ha obert, o ho ha omplert un document
function tjViu(){ return !!(TJ && window.FRM && TJ.frm === FRM && $('#trj_f')); }
function tjAvio(){ return modeDe(val('f_tipus')) === 'avio'; }
function tjEt(id){ var e = $('#' + id); return e && e.closest('.f,label'); }

/* ---------- el lloc de cada camp ---------- */
function tjMunta(w, on){ var h = '<div class="trj" id="trj_' + w + '"><div class="fg fg-hores trj-n"></div><div class="trj-nm"></div><div class="trj-nw"></div><button type="button" class="trj-b" data-tjob="' + w + '" hidden></button><button type="button" class="trj-ma" data-tjob="' + w + '" hidden>No en sé el número' + CHEV + '</button>' +
    '<div class="trj-l"><div class="trj-p" data-p="o"><div class="fg fg-hores trj-r"></div></div><div class="trj-e"></div><div class="trj-p" data-p="d"><div class="fg fg-hores trj-r"></div></div></div></div>'; on.insertAdjacentHTML('afterbegin', h); tjPosa(w); }
function tjPosa(w){ var T = $('#trj_' + w); if (!T) return; var av = tjAvio(), q = function(s){ return T.querySelector(s); }, n = q('.trj-n'), O = q('[data-p=o]'), D = q('[data-p=d]'), ro = O.querySelector('.trj-r'), rd = D.querySelector('.trj-r'), m = q('.trj-e'), G = TR_GRUP[grupT(val('f_tipus'))],
    /* els camps, en aquest ordre. Només es mou el que no és a lloc, que moure un camp on s'escriu en treu el cursor */
    posa = function(on, L){ L.map(function(x){ var l = tjEt(x[0]), s; if (!l) return null; if (/^m_/.test(x[0])) l.classList.add('trj-mv'); s = x[1] && l.querySelector('span'); if (s && s.textContent !== x[1]) s.textContent = x[1]; return l; }).filter(Boolean).forEach(function(l, i){ if (on.children[i] !== l) on.insertBefore(l, on.children[i] || null); }); }, fix = function(id, on){ var e = $('#' + id); if (e && e.parentNode !== on) on.appendChild(e); }, te = w === 't' ? ['m_terminalT', 'm_terminalTA'] : ['m_terminal', 'm_terminalA'];
  if (O.firstElementChild !== tjEt(w + '_origen')) O.prepend(tjEt(w + '_origen')); if (D.firstElementChild !== tjEt(w + '_desti')) D.prepend(tjEt(w + '_desti'));
  posa(n, av ? [[w + '_num'], [w + '_dataSortida', 'Dia']] : w === 't' && (G.num || val('t_num')) ? [['t_num']] : []);
  posa(ro, (av ? [] : [[w + '_dataSortida', G.ll ? 'Recollida' : 'Dia']]).concat([[w + '_horaSortida', 'Hora'], [te[0], 'Terminal']], w === 'f' ? [['m_sortida']] : [])); posa(rd, [[w + '_dataArribada', G.ll ? 'Devolució' : 'Dia'], [w + '_horaArribada', 'Hora'], [te[1], 'Terminal']].concat(w === 'f' ? [['m_arribada']] : []));
  $$('.fg-tm', T).concat($$('#tm_' + w)).forEach(function(e){ if (!e.children.length) e.remove(); });
  fix('esc_' + w, m); if (w === 'f') { fix('cb_t', m); var g = $('#f_gira'); if (g && g.parentNode !== O) O.appendChild(g); }
  fix('nw_' + w, q('.trj-nw')); ['dur_', 'sol_'].forEach(function(x){ var e = $('#' + x + w); if (!e) { T.insertAdjacentHTML('beforeend', '<p class="fdur' + (x === 'sol_' ? ' mal fsol' : '') + '" id="' + x + w + '" ' + (x === 'sol_' ? 'role="status"' : 'aria-live="polite"') + ' hidden></p>'); } else if (e.parentNode !== T) T.appendChild(e); });
  T.classList.toggle('av', av); T.classList.toggle('llog', !!G.ll); n.hidden = ![].some.call(n.children, function(l){ return !l.classList.contains('hide'); }); tjNums(w); }
/* els números dels altres vols, sota del primer, i el botó d'afegir-ne un */
function tjNums(w){ var T = $('#trj_' + w), n = T && T.querySelector('.trj-n'), nm = T && T.querySelector('.trj-nm'), b = T && T.querySelector('.trj-e [data-escmes]'); if (!T || !ESC_F || !tjAvio()) return;
  ESC_F[w].forEach(function(e, i){ var l = T.querySelector('.trj-e #e_' + w + i + '_num'); l = l && l.closest('label'); if (!l) return; var d = document.createElement('div'); d.className = 'trj-nx'; d.appendChild(l); d.insertAdjacentHTML('beforeend', '<button type="button" class="fo-tr" data-escno="' + w + i + '" title="Treure’l" aria-label="Treure aquest vol">' + ICO_PAPERERA + '</button>'); n.appendChild(d); });
  if (b) { b.textContent = ESC_F[w].length ? '＋ Un altre vol' : '＋ Un altre vol, si feu escala'; nm.textContent = ''; nm.appendChild(b); } }

/* ---------- plegat o obert ---------- */
/* el trajecte que hi ha escrit ara mateix, com els de l'itinerari */
function tjTram(w){ var a = $('#f_origen'), b = $('#f_desti'), x, E, t; if (w === 't') { x = a; a = val('t_origen') ? $('#t_origen') : b; b = val('t_desti') ? $('#t_desti') : x; } E = tjAvio() ? llegeixEscales(w).filter(function(e){ return e.c; }) : [];
  t = { tipus: val('f_tipus'), tipus2: cbVal(), canvi: cbCanvi(), companyia: val('f_companyia'), num: val('f_num'), mes: llegeixMes(), dataArribada: val(w + '_dataArribada'), escales: E, tornada: { escales: E, dataArribada: val(w + '_dataArribada'), num: val('t_num') } };
  return { o: a.value.trim(), de: b.value.trim(), ll0: a._ll, ll1: b._ll, d0: dn(val(w + '_dataSortida')), h0: val(w + '_horaSortida'), d1: dn(val(w + '_dataArribada')), h1: val(w + '_horaArribada'), num: val(w + '_num'), torn: w === 't', t: t }; }
function tjPle(l){ return !!(l.o && l.de && l.d0 != null && l.d1 != null && l.h0 && l.h1); }
function tjObert(w, l){ var s = TJ[w], av = tjAvio(), W = NW && NW.w[w]; if (window.TJ_TOT) return true; if (s.ob != null) return s.ob; if (tjPle(l)) return !(av || s.ple); if (!av) return true; if (W && W.busca || !val(w + '_dataSortida')) return false;
  if (hrCodi(val(w + '_num')) && ESC_F[w].some(function(e, i){ var c = $('#e_' + w + i + '_num'); return c && !c.value.trim(); })) return false;   // s'acaba d'afegir un altre vol: falta el seu número
  if (hrCodi(val(w + '_num'))) return !!(W && W.N && W.N.some(function(x){ return x.C; })); return !!(val(w + '_origen') || val(w + '_desti') || l.h0 || l.h1); }   // s'ha mirat i hi falta alguna cosa, o ja hi ha coses escrites
function tjPinta(w){ if (!tjViu()) return; var T = $('#trj_' + w), l = tjTram(w), W = NW && NW.w[w], av = tjAvio(), ob = tjObert(w, l), ple = tjPle(l), va = av && W && W.busca, b = T.querySelector('.trj-b'), h = ''; T.classList.toggle('tanc', !ob); T.querySelector('.trj-ma').hidden = ob || ple || va || !av; b.hidden = ob || !ple && !va; T.classList.toggle('ple', !ob && ple);
  T.querySelector('.trj-nm').hidden = !ob && !val(w + '_num') && !ESC_F[w].length;
  if (b.hidden) { b._h = ''; return; }
  if (!ple) h = '<span class="trj-sk" aria-hidden="true"><i></i><i></i><i></i></span>'; else h = '<span class="trj-bc"><b>' + esc(rzMaj(fdC(l.d0))) + '</b><em>Canviar</em></span>' + bitlletTram(l, '') + (escalesDe(l).length ? '<span class="trj-be">' + escalesDe(l).map(function(e){ var q = estonaEscala(e); return '<span>' + ico('schedule') + '<span>Escala a <b>' + esc(nomCurt(e.c)) + '</b>' + (q ? ', ' + q : '') + '</span></span>'; }).join('') + '</span>' : '');
  if (b._h !== h) { var nou = b._h !== h && /trj-sk/.test(b._h || ''); b._h = h; b.innerHTML = h; b.classList.toggle('nou', nou); } }
function tjTot(){ if (!tjViu()) return; ['f', 't'].forEach(function(w){ tjPosa(w); tjPinta(w); }); tjTitols(); }

/* ---------- només anada, o anada i tornada ---------- */
function tjTitols(){ var on = $('#f_torn').checked, av = tjAvio(), LL = TR_GRUP[grupT(val('f_tipus'))].ll, P = function(n){ return $('.pas[data-n="' + n + '"]'); }, a = P('Trajecte'), b = P('Tornada'), v = $('.trj-vt'), t = function(p, x){ var e = p.querySelector('.pas-t'); if (e.textContent !== x) e.textContent = x; };
  if (!LL) t(a, on ? av ? 'El vol d’anada' : 'L’anada' : av ? 'Quin vol és?' : 'Quin trajecte feu?'); t(b, av ? 'I el de tornada?' : 'I la tornada?'); a.dataset.t = on ? 'Anada' : ''; b.classList.toggle('fora', !on); v.hidden = !!LL && !on; $$('[data-tjv]', v).forEach(function(x){ x.setAttribute('aria-pressed', (x.dataset.tjv === '1') === on); }); refesPassos(); }
/* els trajectes que falten a l'itinerari: amb un toc, ja hi ha d'on, on i el dia */
function tjFalten(){ var c = $('#trj_fa'), L; if (!c) return; var buit = !val('f_origen') && !val('f_desti') && !val('f_num'); if (!buit) { c.hidden = true; return; } if (c._L) { c.hidden = !c._L.length; return; }
  try { L = rutaIti().filter(function(x){ return x.t === 'falta' && x.sense && x.c0 && x.c1; }).slice(0, 3); } catch (e) { L = []; } c._L = L; c.hidden = !L.length; c.innerHTML = L.length ? '<small>' + (L.length === 1 ? 'Us falta aquest' : 'Us falten aquests') + '</small>' + L.map(function(x, i){ return '<button type="button" data-tjf="' + i + '"><b>' + esc(nomCurt(x.c0)) + ' → ' + esc(nomCurt(x.c1)) + '</b><span>' + curtDia(x.n0) + '</span></button>'; }).join('') : ''; }

/* ---------- es munta, i es refà quan alguna cosa canvia ---------- */
var pintaMesTj = pintaMes; pintaMes = function(){ var w = $('#mes_f'), v = tjViu(); if (v) { llegeixMes(); if (w) w._t = null; $$('.trj-mv').forEach(function(e){ e.remove(); }); } var r = pintaMesTj.apply(this, arguments); if (v) tjTot(); return r; };
var pintaEscalesTj = pintaEscales; pintaEscales = function(w){ var v = tjViu() && $('#trj_' + w); if (v) $$('.trj-nx,.trj-nm>*', v).forEach(function(e){ e.remove(); }); var r = pintaEscalesTj.apply(this, arguments); if (v) { tjNums(w); obligatoris($('#modal .sheet')); tjPinta(w); } return r; };
var nwDiuTj = nwDiu; nwDiu = function(w){ var r = nwDiuTj.apply(this, arguments); if (tjViu()) { var c = $('#nw_' + w), on = $('#trj_' + w + ' .trj-nw'); if (c && on && c.parentNode !== on) on.appendChild(c); tjPinta(w); } return r; };
var marcaMalTj = marcaMal; marcaMal = function(L){ if (tjViu()) (L || []).forEach(function(id){ var e = $('#' + id), T = e && e.closest('.trj.tanc'), w = T && T.id.slice(4); if (w && !e.closest('.trj-n')) { TJ[w].ob = true; tjPinta(w); } }); return marcaMalTj.apply(this, arguments); };
/* mentre es busca el vol, «Següent» espera que arribi */
var seguentPasTj = seguentPas; seguentPas = function(){ var p = FP && FP.P[FP.i], w = tjViu() && p && { Trajecte: 'f', Tornada: 't' }[p.dataset.n], W = w && NW && NW.w[w], f = FRM; if (W && W.busca && !$('#trj_' + w).classList.contains('esp') && buitsPas(p).length) { var T = $('#trj_' + w), n = 0; T.classList.add('esp'); (function mira(){ if (FRM !== f || !tjViu()) return; if (W.busca && n++ < 40) { setTimeout(mira, 200); return; } T.classList.remove('esp'); seguentPasTj(); })(); return; } return seguentPasTj.apply(this, arguments); };
var formulariTj = formulari; formulari = function(k, o){ TJ = null; var r = formulariTj(k, o); if (k !== 'transports' || !window.FRM || !$('#f_torn') || !$('#sec_torn')) return r; var a = $('.pas[data-n="Trajecte"]'), rc = $('.rc', a), s1 = rc.closest('section'), s2 = $('#f_torn').closest('section'), nou = !(o && o.id), i = a.querySelector('.s-tip') || a.querySelector('.pas-t');
  i.insertAdjacentHTML('afterend', '<section class="trj-cap"><div class="trj-vt" role="group" aria-label="Anada i tornada"><button type="button" data-tjv="0">Només anada</button><button type="button" data-tjv="1">Anada i tornada</button></div>' + (nou && !(o && (o.origen || o.desti)) ? '<div class="trj-fa" id="trj_fa" hidden></div>' : '') + '</section>');
  s1.classList.add('trj-s'); $('#sec_torn').classList.add('trj-s'); tjMunta('f', s1); tjMunta('t', $('#sec_torn')); rc.remove(); $('#f_torn').closest('label').classList.add('trj-am'); $$('.fg', s2).concat($$('.fg', $('#sec_torn'))).forEach(function(g){ if (!g.closest('.trj') && !g.children.length) g.remove(); });
  TJ = { frm: FRM, nou: nou, f: { ob: null, ple: tjPle(tjTram('f')) }, t: { ob: null, ple: tjPle(tjTram('t')) } };
  $('#f_torn').addEventListener('change', function(){ if (this.checked && TJ.nou) { var z = rang(), e = $('#t_dataSortida'); if (z && e.value === (val('f_dataArribada') || val('f_dataSortida')) && dn(val('f_dataSortida')) === z[0] && z[1] > z[0]) { e.value = ds(z[1]); if (!val('t_dataArribada')) $('#t_dataArribada').value = e.value; } } setTimeout(tjTot, 0); });
  $('#t_dataSortida').addEventListener('change', function(){ var d = $('#t_dataArribada'); if (!d.value || d.value < this.value) d.value = this.value; });
  tjTot(); tjFalten(); return r; };
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-tjob],[data-tjv],[data-tjf]'); if (!b || !tjViu()) return; var q = b.dataset, w, x;
  if (q.tjob) { w = q.tjob; TJ[w].ob = true; tjPinta(w); x = $('#trj_' + w + ' .trj-l'); if (b.classList.contains('trj-ma') && !petita()) $('#' + w + '_origen').focus({ preventScroll: true }); if (x) x.classList.add('entra-l'); return; }
  if (q.tjv) { if ((q.tjv === '1') !== $('#f_torn').checked) $('#f_torn').click(); return; }
  x = $('#trj_fa')._L[+q.tjf]; [['f_origen', x.c0], ['f_desti', x.c1], ['f_dataSortida', ds(x.n0)], ['f_dataArribada', ds(x.n0)]].forEach(function(y){ var c = $('#' + y[0]); c.value = y[1]; if (/origen|desti/.test(y[0])) { c._ll = llocDe(y[1]); c._res = null; } c.dispatchEvent(new Event('change', { bubbles: true })); }); tjFalten(); });
['input', 'change'].forEach(function(t){ $('#modal').addEventListener(t, function(e){ if (!tjViu()) return; var m = /^(?:([ft])_num|e_([ft])\d+_num)$/.exec(e.target.id || ''); if (m && e.isTrusted && t === 'input') TJ[m[1] || m[2]].ob = null; setTimeout(function(){ if (!tjViu()) return; ['f', 't'].forEach(tjPinta); tjFalten(); }, 0); }); });
/* un vol més: si els camps són plegats, el cursor va al seu número */
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-escmes]'); if (!b || !tjViu() || !ESC_F) return; var w = b.dataset.escmes; if (!$('#trj_' + w + '.tanc')) return; var c = $('#e_' + w + (ESC_F[w].length - 1) + '_num'); if (c) c.focus(); });
/* el que ha omplert un document es veu com un bitllet, si hi és tot */
var ompleReservaTj = ompleReserva; ompleReserva = function(){ var r = ompleReservaTj.apply(this, arguments); if (tjViu()) ['f', 't'].forEach(function(w){ TJ[w].ob = null; TJ[w].ple = tjPle(tjTram(w)); tjPinta(w); }); return r; };

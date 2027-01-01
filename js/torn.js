/* =================== A QUI LI TOCA PAGAR ===================
   En apuntar una despesa puntual (un sopar, un taxi, el súper…), una línia discreta diu qui l'hauria de pagar: qui n'ha avançat menys fins ara. Si n'hi ha uns quants d'empatats, surt a l'atzar entre ells.
   Només compta el que es passa al final del viatge. Un hotel o un vol que els altres ja tornen ara no compta: qui l'ha pagat té les mateixes possibilitats de sortir que la resta.
   No surt als vols, als hotels ni a les activitats, ni quan s'edita una despesa o es tornen diners */
var TORN = { k: '', m: '' };
/* el que ha avançat cadascú i que es passarà al final */
function tornAvancat(){ var R = {}; membres().forEach(function(m){ R[m] = 0; }); despesesDia().forEach(function(g){ if (alFinal('despeses', g) && g.pagador in R) R[g.pagador] += +g.eur || 0; });
  KS_RES.forEach(function(k){ reals(k).forEach(function(o){ if (alFinal(k, o)) (o.reserves || []).forEach(function(r){ if (r.pagador in R) R[r.pagador] += num(r.preu); }); }); }); return R; }
/* mentre no s'apunti res de nou, surt sempre la mateixa persona */
function tornDe(hi){ var R = tornAvancat(), L = membres().filter(function(m){ return !hi || hi.indexOf(m) >= 0; }); if (L.length < 2) return null; var mn = Math.min.apply(null, L.map(function(m){ return R[m]; })), E = L.filter(function(m){ return R[m] < mn + .5; }), k = JSON.stringify(R);
  if (TORN.k !== k || E.indexOf(TORN.m) < 0) TORN = { k: k, m: E[Math.floor(Math.random() * E.length)] }; return { m: TORN.m, q: R[TORN.m], empat: E.length > 1 }; }
function pintaTorn(){ var s = $('#g_pag'), l = s && s.closest('label'), c = $('#g_torn'); if (!l) return; var cat = $('#g_cat') && $('#g_cat').value, x = cat && cat !== 'entrades' ? tornDe() : null, h = '';
  if (x) { var ja = s.value === x.m; h = '<button type="button" class="torn" id="g_torn"' + (ja ? ' disabled' : ' data-torn="' + esc(x.m) + '"') + '>' + cara(x.m) + '<span>' + (ja ? 'És qui menys ha avançat fins ara' : 'Li tocaria a <b>' + esc(x.m) + '</b>: ' + (x.q > .004 ? 'és qui menys ha avançat' : 'encara no ha avançat res')) + '</span>' + (ja ? '' : '<em>Posar-l’hi</em>') + '</button>'; }
  if (c) c.remove(); if (h) l.closest('.fg').insertAdjacentHTML('afterend', h); }
var formDespesaTorn = formDespesa; formDespesa = function(g, liq, sub0){ var r = formDespesaTorn.apply(this, arguments); if (!g && !liq && sub0 !== 'tornar' && $('#g_cat')) { pintaTorn(); ['#g_pag', '#g_cat'].forEach(function(q){ $(q).addEventListener('change', pintaTorn); }); } return r; };
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-torn]'); if (!b) return; var s = $('#g_pag'); s.value = b.dataset.torn; s.dispatchEvent(new Event('change', { bubbles: true })); });

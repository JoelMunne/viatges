/* =================== CADA PAÍS, VIU ===================
   La targeta més gran del Resum: la foto de cada lloc on s'anirà i, al damunt, el que cal saber del país, cada cosa amb el seu dibuix:
   l'hora que hi és ara, el temps que hi farà, el canvi, com n'és de segur, el visat i el formulari d'entrada, les vacunes, els endolls, l'aigua, per on es condueix, el telèfon d'emergències, una paraula en l'idioma d'allà i un consell.
   Els llocs, els països, la frase i el consell van canviant sols, i s'aturen si s'hi posa el dit (o el cursor). En tocar una cosa se n'obre el detall */
var TP = { n: {}, va: {}, para: false, obs: null, d: null, sw: 0, k: 0, q: 0, N: null };   // n: quin lloc toca de cada país · va: les seves fotos ja s'han demanat · para: algú n'ha triat un, i ja no es mouen sols · k: quina frase i quin consell toquen · q: quants llocs s'han vist des que ha sortit el país

/* ---------- els llocs i les fotos ---------- */
/* les fotos d'un país: la de cada lloc i les de les seves galeries. Les de la guia (b) són una tira molt ampla i, tan grans, es veurien borroses: només si no n'hi ha cap més */
function fotosPais(p){ var A = [], B = [], Z = [], ja = {}; p.llocs.forEach(function(c){ var f = fotoDe(c); if (f && !f.g) (f.b ? Z : A).push(Object.assign({ c: c }, f)); (((window.GALS || {})[clauFoto(c)] || {}).F || []).slice(0, 5).forEach(function(g){ (g.b ? Z : B).push(Object.assign({ c: c }, g)); }); });
  A = A.concat(B).filter(function(f){ if (ja[f.u]) return false; ja[f.u] = 1; return true; }); if (!A.length) A = Z.slice(0, 1); if (!A.length) { var g = fotoDe(p.llocs[0] || nomPais(p.cc)); if (g) A = [g]; } return A; }
/* el que va passant: un lloc darrere l'altre o, si al país només se'n veu un, les seves fotos. { c: el lloc, nits, x: la parada de l'itinerari, f: la foto, si ja és triada } */
function vistes(p){ var N = TP.N || (TP.N = rutaIti()), L = p.llocs.map(function(c){ var k = clauFoto(c), X = N.filter(function(x){ return x.t === 'parada' && x.nits && clauFoto(x.c) === k; }); return { c: c, nits: X.reduce(function(a, x){ return a + x.nits; }, 0), x: X[0] || null }; }), D = L.filter(function(v){ return v.nits; }); if (D.length) L = D;
  if (L.length > 1) return L; var u = L[0] || { c: nomPais(p.cc), nits: 0, x: null }, F = fotosPais(p).slice(0, 6); return F.length ? F.map(function(f){ return Object.assign({}, u, { f: f }); }) : [u]; }
function vistaDe(p, V){ return V[(TP.n[p.cc] || 0) % V.length]; }
function fotoVista(p, v){ if (v.f) return v.f; var k = clauFoto(v.c), F = fotosPais(p), L = F.filter(function(f){ return clauFoto(f.c) === k; }); return L[0] || (fotoDe(v.c) && !fotoDe(v.c).g ? fotoDe(v.c) : null) || F[0]; }
function credPais(f){ return f ? '<span class="tj-cr">' + (f.n || f.c ? '<b>' + esc(f.n || nomCurt(f.c)) + '</b>' : '') + '<a class="rv-cred" href="' + esc(f.p) + '" target="_blank" rel="noopener noreferrer" title="' + esc(autorFoto(f)) + '" aria-label="Autor i llicència de la foto">©</a></span>' : ''; }

/* ---------- la targeta ---------- */
function tjPaisos(P){ var F = paisosFora(P), a = paisAra(F), p = F.filter(function(x){ return x.cc === RP_CC; })[0] || a || F[0]; if (!p) return ''; RP_CC = p.cc; TP.N = null; var V = vistes(p), v = vistaDe(p, V), f = fotoVista(p, v), viu = !QUIET && !TP.para;
  return '<section class="tj sola tj-pa' + (viu && V.length + F.length > 2 ? ' gira' : '') + (viu && !a && F.length > 1 ? ' passa' : '') + '" data-tj="pa" style="--nv:' + quantesVistes(V) + '" aria-label="' + (F.length > 1 ? 'Cada país' : esc(nomPais(p.cc))) + '"><div class="tj-fo">' + (f ? '<img class="hi" src="' + esc(f.u) + '" alt="" decoding="async">' : '') + '</div><i class="hp-tic" aria-hidden="true"></i><div class="hp"><div class="hp-a"><div class="tj-dalt">' +
    (F.length > 1 ? '<div class="tj-fl" role="tablist" aria-label="Països">' + F.map(function(x){ var si = x === p; return '<button type="button" role="tab" aria-selected="' + si + '"' + (si ? '' : ' tabindex="-1"') + ' aria-label="' + esc(nomPais(x.cc)) + '" data-tjcc="' + x.cc + '">' + bandera(x.cc) + '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><circle class="q" cx="20" cy="20" r="18" pathLength="100"/></svg></button>'; }).join('') + '</div>' : '<div class="tj-fl un">' + bandera(p.cc) + '</div>') + credPais(f) + '</div><div class="hp-n">' + nomHp(p, V, v) + '</div></div><div class="hp-w">' + ginys(p, v) + '</div></div></section>'; }
function quantesVistes(V){ return Math.max(2, Math.min(3, V.length)); }
function nomHp(p, V, v){ var q = p.de == null ? '' : (p.dies.length === 2 ? p.dies : [[p.de, p.a]]).map(function(d){ return rangCurt(d[0], d[1]); }).join(' i ');
  return '<h3><button type="button" class="tj-n" data-rpgo="' + p.cc + '|">' + esc(nomPais(p.cc)) + '</button></h3>' + (q ? '<p>' + esc(q) + (p.nits && p.dies.length < 2 ? ', ' + nitsT(p.nits) : '') + '</p>' : '') +
    (V.length > 1 && !V[0].f ? '<div class="hp-ll" role="group" aria-label="Llocs ' + esc(dePais(p.cc)) + '">' + V.map(function(x, i){ return '<button type="button" data-tjv="' + i + '" aria-pressed="' + (x === v) + '"><b>' + esc(nomCurt(x.c)) + '</b>' + (x.nits ? '<small>' + nitsT(x.nits) + '</small>' : '') + '</button>'; }).join('') + '</div>' : ''); }

/* ---------- els ginys: cadascun diu una cosa, i amb un dibuix ---------- */
function giny(p, k, cl, cos, t){ return '<button type="button" class="g ' + cl + '" data-rpgo="' + p.cc + '|' + k + '" aria-label="' + esc(t) + '">' + cos + '</button>'; }
function ginys(p, v){ return '<div class="g-d">' + gGrans(p) + '</div><div class="g-b">' + gPetits(p) + gFrase(p) + '</div><div class="g-a">' + gMoneda(p) + gHora(p) + gTemps(v) + '</div><div class="g-c">' + gConsell(p) + '</div>'; }
/* l'hora: un rellotge que va a l'hora d'allà, clar de dia i fosc de nit */
function posAgulles(t){ var q = String(t).split(':'), H = +q[0] + q[1] / 60; return '--h:' + (H % 12 * 30).toFixed(1) + 'deg;--m:' + (+q[1] * 6) + 'deg'; }
function esNit(t){ var H = +String(t).split(':')[0]; return H < 6 || H > 18; }
/* el cel d'allà, ara: el sol (o la lluna) fa el seu camí d'una banda a l'altra, i el color és el de l'hora que hi és */
function celDe(t){ var q = String(t).split(':'), H = +q[0] + q[1] / 60, dia = H >= 6 && H < 18, k = dia ? (H - 6) / 12 : ((H + 6) % 24) / 12; return { cl: H >= 5.5 && H < 8 ? 'alba' : H >= 8 && H < 17 ? 'dia' : H >= 17 && H < 20 ? 'vespre' : 'nit', dia: dia, k: k, x: 50 - 41 * Math.cos(Math.PI * k), y: 45 - 33 * Math.sin(Math.PI * k) }; }
function dibCel(t){ var c = celDe(t), a = 'd="M9 45A41 33 0 0 1 91 45" pathLength="100"'; return '<path class="r" ' + a + '/><path class="f" ' + a + ' stroke-dasharray="' + (c.k * 100).toFixed(1) + ' 200"/><path class="h" d="M2 45h96"/><g transform="translate(' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ')">' + (c.dia ? '<circle class="b" r="13"/><circle class="s" r="7.500"/>' : '<circle class="b" r="12"/><path class="l" d="M2.200-7.300A7.600 7.600 0 1 0 7.500 2.600 6.100 6.100 0 0 1 2.200-7.300z"/>') + '</g>'; }
function gHora(p){ var h = difHora(p); if (!h) return ''; var t = horaA(h.z), m = difAra(h); return giny(p, 'hora', 'gh ' + celDe(t).cl, '<em>' + (m ? difT(m) : 'com aquí') + '</em><svg class="cel" viewBox="0 0 100 48" data-cel="' + h.z + '" aria-hidden="true">' + dibCel(t) + '</svg><b data-hz="' + h.z + '">' + t + '</b>', 'Ara hi són les ' + t + ', ' + (m ? difT(m) + ' respecte d’on ets' : 'la mateixa hora que on ets')); }
/* cada minut */
function mouCel(){ $$('[data-cel]').forEach(function(e){ var t = horaA(e.dataset.cel); if (e._t === t) return; e._t = t; e.innerHTML = dibCel(t); var g = e.closest('.gh'); if (g) g.className = g.className.replace(/\b(alba|dia|vespre|nit)\b/, celDe(t).cl); }); }
/* el temps que hi sol fer aquells dies: el color és el de la calor que hi fa */
function dibuixTemps(p){ var sol = '<g class="so"><circle cx="24" cy="24" r="9.500"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function(i){ return '<path d="M24 6.500v4.500" transform="rotate(' + i * 45 + ' 24 24)"/>'; }).join('') + '</g>', nuvol = function(x, y, k){ return '<path class="nu" transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M11.500 26A7.500 7.500 0 0 1 11 11 11 11 0 0 1 32 9.500 8.300 8.300 0 0 1 33 26z"/>'; };
  return '<svg class="di" viewBox="0 0 48 48" aria-hidden="true">' + (p < .2 ? sol : p < .45 ? '<g transform="translate(-5 -5)">' + sol + '</g>' + nuvol(9, 17, .92) : (p < .7 ? '<g transform="translate(-6 -7) scale(.96)">' + sol + '</g>' : '') + nuvol(5, 7, 1) + '<g class="pl"><path d="M17 37l-2 5"/><path d="M26 37l-2 5"/><path d="M35 37l-2 5"/></g>') + '</svg>'; }
function gTemps(v){ if (!v.x) return ''; var s = TEMPS[clauTemps(v.x)], f = s && fraccio(s.p); if (!s) return TW_FET ? '' : '<span class="g gt es" aria-hidden="true"></span>';
  return '<button type="button" class="g gt" data-cw="' + v.x.i + '" style="--a:' + colorT(s.x + 2) + ';--b:' + colorT(s.i - 2) + '" aria-label="' + esc(nomCurt(v.c)) + ': ' + s.x + '° de dia, ' + s.i + '° de nit, ' + (f[0] ? f[1] + ' hi plou' : 'gairebé mai hi plou') + '"><em>' + gota(f[0] > 0) + f[0] + '/10</em>' + dibuixTemps(s.p) + '<span><b>' + s.x + '°</b><small>' + s.i + '°</small></span></button>'; }
/* el canvi: quant val un euro i, a l'inrevés, quant és un bitllet dels d'allà */
function gMoneda(p){ var m = MDA.pais(p.cc)[0], b = monedaBase(); if (!m) return ''; var o = MDA.L[m] || {}, sm = MDA.simbol(m), nom = o.n ? o.n.charAt(0).toUpperCase() + o.n.slice(1) : m; if (m === b) return giny(p, 'diners', 'gm', '<i aria-hidden="true">' + esc(sm) + '</i><span><small>' + esc(nom) + '</small><b>Com a casa</b></span>', 'La mateixa moneda que a casa');
  var r = CANVIS_R && CANVIS_R.b === b && CANVIS_R.R[m];
  if (!(r > 0) || !isFinite(r)) return giny(p, 'diners', 'gm', '<span><small>' + esc(nom) + '</small><b>' + esc(m) + '</b></span>', 'Moneda: ' + nom);
  /* una fila per a cada moneda: la bandera, l'import (s'hi pot escriure) i el codi */
  function camp(codi, valor, local, ban){
    return '<label>' + ban + '<input type="text" inputmode="decimal" autocomplete="off" maxlength="24" aria-label="Import en ' + esc(codi) + '" data-local="' + local + '" value="' + valor + '" placeholder="0"><strong>' + esc(codi) + '</strong></label>';
  }
  return '<div class="g gm gm-cv" role="group" aria-label="Convertidor de moneda" data-taxa="' + r + '" data-parella="' + b + '-' + m + '">' +
    camp(b, '1', 0, bandera(b === 'EUR' ? 'EU' : paisCasa() || 'EU')) + '<button type="button" class="gm-n" data-rpgo="' + p.cc + '|diners" aria-label="' + esc(nom) + ': veure la taula de canvi" title="' + esc(nom) + ': veure la taula de canvi">' + ico('currency_exchange') + '</button>' + camp(m, formatCanvi(r), 1, bandera(p.cc)) + '</div>';
}
/* a partir de 10.000 els cèntims no diuen res */
function formatCanvi(n){
  return n.toLocaleString('ca-ES', { maximumFractionDigits: n > 0 && n < 1 ? Math.min(12, 2 - Math.floor(Math.log10(n))) : n < 1e4 ? 2 : 0 });
}
function calculaCanvi(camp){
  var box = camp.closest('.gm-cv'), altre = box.querySelector('input[data-local="' + (1 - camp.dataset.local) + '"]');
  var t = camp.value.replace(/\s/g, '');
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d*)?$/.test(t)) t = t.replace(/\./g, '');
  var n = /^(?:\d+[.,]?\d*|[.,]\d+)$/.test(t) ? Number(t.replace(',', '.')) : NaN;
  var r = +box.dataset.taxa;
  altre.value = isFinite(n) ? formatCanvi(camp.dataset.local === '1' ? n / r : n * r) : '';
  camp.setAttribute('aria-invalid', t && !isFinite(n) ? 'true' : 'false');
  box.dataset.origen = camp.dataset.local;
  cabCanvi(box);
}
/* els imports sempre es veuen sencers: es mesura el que ocupen i, si no hi caben, la lletra es fa més petita just el que cal */
var CAB_RO = window.ResizeObserver ? new ResizeObserver(function(L){ L.forEach(function(x){ cabCanvi(x.target); }); }) : null;
function cabCanvi(box){
  if (!box || !box.isConnected || !box.classList.contains('gm-cv')) return;
  if (CAB_RO && !box._cab) { box._cab = 1; CAB_RO.observe(box); }
  var r = document.createElement('span'); r.setAttribute('aria-hidden', 'true'); r.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;white-space:pre;pointer-events:none'; document.body.appendChild(r);
  box.querySelectorAll('input').forEach(function(x){
    x.style.fontSize = ''; var lloc = x.clientWidth - 2; if (lloc < 10) return;
    var s = getComputedStyle(x), base = parseFloat(s.fontSize); ['fontFamily', 'fontWeight', 'fontSize', 'fontStretch', 'fontVariantNumeric', 'letterSpacing'].forEach(function(k){ r.style[k] = s[k]; });
    r.textContent = x.value || x.placeholder; var w = r.getBoundingClientRect().width; if (w > lloc) x.style.fontSize = Math.max(7, Math.floor(base * lloc / w * 10) / 10) + 'px';
  });
  r.remove();
}
document.addEventListener('input', function(e){ if (e.target.matches('.gm-cv input')) calculaCanvi(e.target); });
document.addEventListener('focusin', function(e){ if (e.target.matches('.gm-cv input')) e.target.select(); });
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function(){ document.querySelectorAll('.gm-cv').forEach(cabCanvi); });
/* les coses que es miren d'un cop d'ull. El color de la icona diu si s'ha de fer res: verd, no; groc, compte; vermell, imprescindible */
var CARRER = function(esq){ return '<svg class="crr" viewBox="0 0 28 28" aria-hidden="true"><path class="l" d="M4.500 3v22M23.500 3v22"/><path class="d" d="M14 3v4.500M14 11.750v4.500M14 20.500V25"/><rect x="' + (esq ? 6.200 : 15.800) + '" y="8.500" width="6" height="11" rx="2.200"/></svg>'; };
function gPetits(p){ var cc = p.cc, I = PI_M[cc] || {}, s = salutDe(cc), e = endollDe(cc), em = String(PI_EMC[cc] || I.em || '').split('/').filter(Boolean)[0], ai = piHi(PI_AIG, cc), es = piHi(PI_ESQ, cc);
  return [['salut', ico('vaccines'), s.v.length ? plural(s.v.length, 'vacuna', 'vacunes') : 'Cap vacuna', s.v.length ? 1 : 0], !e ? ['endolls', ico('power'), 'Sense dades', 3] : ['endolls', endoll(e.t.slice(-1)), e.ok === 2 ? 'No cal adaptador' : e.ok ? 'Endoll prim' : 'Cal adaptador', e.ok === 2 ? 0 : e.ok ? 3 : 1],
    ['aigua', ico(ai ? 'water_drop' : 'water_bottle'), ai ? 'Aigua de l’aixeta' : 'Aigua d’ampolla', ai ? 0 : 1], ['conduir', CARRER(es), es ? 'Per l’esquerra' : 'Per la dreta', es ? 1 : 3], em && ['emerg', ico('sos'), em, 2]].filter(Boolean).map(function(x){ return giny(p, x[0], 'gp r' + x[3] + (x[0] === 'emerg' ? ' num' : ''), '<i aria-hidden="true">' + x[1] + '</i><b>' + esc(x[2]) + '</b>', (x[0] === 'emerg' ? 'Emergències: ' : x[0] === 'conduir' ? 'Es condueix ' : '') + x[2]); }).join(''); }
/* les dues més grans: la seguretat, amb el lloc que té a la llista, i què cal per entrar-hi (el visat i el formulari, junts) */
function gGrans(p){ var cc = p.cc, v = visatDe(cc), f = PI_FORM[cc], sg = seguretatDe(cc), x = sg && sg.r ? ordinal(sg.r) + ' de ' + PI_GPI : '', no = v.k === 'no' && v.d && mesLlarga(p) > v.d, fila = function(k, ic, r, t, m){ return '<button type="button" class="gv r' + r + '" data-rpgo="' + cc + '|' + k + '"><i aria-hidden="true">' + ico(ic) + '</i><span><b>' + t + '</b>' + (m ? '<small>' + esc(m) + '</small>' : '') + '</span></button>'; };
  /* Si hi ha un avís greu malgrat estar a la meitat més segura, expliquem el motiu. */
  var motiu = '';
  if (x && sg.n < 2 && sg.r <= PI_GPI / 2) {
    var causa = PI_RAO[sg.q.charAt(0)];
    motiu = sg.nou || !causa ? (sg.n === 0 ? 'Viatge desaconsellat' : 'Només viatges imprescindibles') :
      sg.q[0] === 'z' ? 'Tensió regional' : 'Per ' + causa;
  }
  return (sg ? giny(p, 'seguretat', 'gs r' + SEG_C[sg.n], '<span class="gs-t"><i aria-hidden="true">' + ico(SEG_IC[sg.n]) + '</i><span><small>Seguretat</small><b>' + SEG_T[sg.n] + '</b>' + (x ? '<em>' + esc(motiu || x) + '</em>' : '') + '</span></span>' + (x && !motiu ? '<span class="sg-l" aria-hidden="true"><i style="left:' + segLloc(sg.r) + '"></i></span>' : ''), 'Seguretat: ' + SEG_T[sg.n] + (motiu ? ', ' + esc(motiu) : x ? ', seguretat ciutadana: ' + x + ' països' : '')) : '') +
    '<div class="g ge">' + fila('visat', 'passport', no || /^(visat|tancat)$/.test(v.k) ? 2 : /^(web|permis|arribar|\?)$/.test(v.k) ? 1 : 0, no ? 'Cal visat' : { casa: 'A casa', dni: 'Amb el DNI', no: 'Sense visat', arribar: 'Visat en arribar', web: 'Visat per internet', permis: 'Permís per internet', visat: 'Cal visat', tancat: 'No s’hi entra', '?': 'Mireu el visat' }[v.k] || 'Visat', v.k === 'no' && v.d ? (no ? 'Més de ' : 'Fins a ') + v.d + ' dies' : '') +
    (f ? fila('formulari', 'checklist', f.o ? 1 : 3, 'Formulari ' + (f.o ? 'obligatori' : 'voluntari'), f.n.replace(/^Cambodia | Information$/, '')) : '') + '</div>'; }
/* «hola» i «gràcies» en l'idioma d'allà; si s'escriu amb un altre alfabet, com es diu. En tocar-la surten totes les frases, i es poden escoltar */
function gFrase(p){ var l = (PI_LL.match(new RegExp('(?:^| )' + p.cc + ':([a-z]+)')) || [])[1], F = PI_FR[l]; if (!l) return ''; if (!F) return giny(p, 'llengua', 'gp r3', '<i aria-hidden="true">' + ico('translate') + '</i><b>' + (l === 'es' || l === 'ca' ? 'S’hi parla ' : '') + esc(l === 'es' || l === 'ca' ? nomLlengua(l).toLowerCase() : nomLlengua(l)) + '</b>', nomLlengua(l));
  var i = TP.k % 2, y = F[i + 1].split('|'), q = ['Hola', 'Gràcies'][i], t = y[0].split(' / ')[0], nat = /^[\u0000-\u024f\u1e00-\u1eff\u2000-\u206f]+$/.test(t) || !y[1]; if (!nat) t = y[1].split(' / ')[0];
  return giny(p, 'llengua', 'g-fr', '<small>' + q + '</small><b' + (nat ? ' lang="' + F[0] + '"' : '') + ' style="--l:' + t.length + '">' + esc(t) + '</b>', '«' + q + '» en ' + nomLlengua(l).toLowerCase() + ': ' + t); }
function gConsell(p){ var L = PI_SAB[p.cc], x = L ? L[TP.k % L.length] : ['lightbulb', 'Bo de saber', 'Propines, taxis, costums, estafes…']; return giny(p, 'consells', 'g-co', '<i aria-hidden="true">' + ico(ICO_D[x[0]] ? x[0] : 'lightbulb') + '</i><span><b>' + esc(x[1]) + '</b><small>' + esc(x[2]).replace(/(\d) (?=[^\w\s(,.;:]|Rp|RM|S\$|kr|zł|Kč)/g, '$1\u00a0') + '</small></span>', x[1] + '. ' + x[2]); }
/* «1 € = 1,51 S$» només es pot partir darrere de l'igual */
function junt(t){ return / = /.test(t) ? t.replace(/ /g, '\u00a0').replace('=\u00a0', '= ') : t.replace(/ (\S{1,2})$/, '\u00a0$1'); }

/* ---------- com va canviant ---------- */
/* es veu un altre país. ma = l'ha triat algú: ja no es mouen sols */
function passaPais(cc, ma){ var s = $('.tj-pa'), F = paisosFora(paisosViatge()), p = F.filter(function(x){ return x.cc === cc; })[0]; if (!s || !p) return; if (ma) { TP.para = true; s.classList.remove('gira', 'passa'); } if (RP_CC === cc) return;
  RP_CC = cc; TP.n[cc] = TP.n[cc] == null ? 0 : TP.n[cc] + 1; TP.k++; TP.q = 0; var V = vistes(p), v = vistaDe(p, V); s.style.setProperty('--nv', quantesVistes(V)); if (!fotoVista(p, v)) $$('.tj-fo img', s).forEach(function(i){ i.classList.remove('hi'); }); canviaFotoPais(s, p, v); $$('.tj-fl button', s).forEach(function(b){ var si = b.dataset.tjcc === cc; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; if (si) aLaVista(b); });
  [['.hp-n', nomHp(p, V, v)], ['.hp-w', ginys(p, v)]].forEach(function(x){ var e = s.querySelector(x[0]); e.innerHTML = x[1]; if (!QUIET) { e.classList.remove('nou'); void e.offsetWidth; e.classList.add('nou'); } }); reiniciaVolta(s); vidaFitxa(); vidaPais(); }
/* un altre lloc del mateix país: la foto, el temps que hi fa, una altra frase i un altre consell */
function passaVista(i){ var s = $('.tj-pa'), p = paisVist(); if (!s || !p) return; var V = vistes(p); TP.n[p.cc] = i == null ? (TP.n[p.cc] || 0) + 1 : i; TP.k++; var v = vistaDe(p, V), refa = function(q, h){ var e = s.querySelector(q); if (!e || !h || e.outerHTML === h) return; e.outerHTML = h; e = s.querySelector(q); if (e && !QUIET) e.classList.add('canvi'); };
  canviaFotoPais(s, p, v); actualitzaTempsPais(v); $$('.hp-ll button', s).forEach(function(b, j){ var si = V[j] === v; b.setAttribute('aria-pressed', si); if (si) aLaVista(b); }); if (i == null) { refa('.g-fr', gFrase(p)); refa('.g-co', gConsell(p)); } }
function actualitzaTempsPais(v){
  var fila = $('.tj-pa .g-a'); if (!fila) return;
  if (!v) { var p = paisVist(); if (!p) return; v = vistaDe(p, vistes(p)); }
  var anterior = fila.querySelector('.gt'), html = gTemps(v);
  if (anterior) anterior.outerHTML = html;
  else if (html) fila.insertAdjacentHTML('beforeend', html);
}
function paisVist(){ return paisosFora(paisosViatge()).filter(function(x){ return x.cc === RP_CC; })[0]; }
function aLaVista(b){ var w = b.parentNode; if (w.scrollWidth > w.clientWidth + 2) w.scrollTo({ left: b.offsetLeft - w.offsetLeft - (w.clientWidth - b.offsetWidth) / 2, behavior: QUIET ? 'auto' : 'smooth' }); }
function canviaFotoPais(s, p, v){ var w = s.querySelector('.tj-fo'), f = fotoVista(p, v || vistaDe(p, vistes(p))), era = w.lastElementChild, cr = s.querySelector('.tj-cr'), i; if (!f || era && era.getAttribute('src') === f.u) return; i = new Image(); i.alt = ''; i.decoding = 'async'; i.onerror = function(){ i.remove(); };
  i.onload = function(){ if (!w.isConnected) return; void i.offsetWidth; i.classList.add('hi'); if (cr && cr.isConnected) cr.outerHTML = credPais(f); else if (!s.querySelector('.tj-cr')) s.querySelector('.tj-dalt').insertAdjacentHTML('beforeend', credPais(f)); setTimeout(function(){ while (w.firstElementChild && w.firstElementChild !== i && i.isConnected) w.firstElementChild.remove(); }, 1100); }; w.appendChild(i); i.src = f.u; }
function reiniciaVolta(s){ TP.q = 0; $$('.tj-fl [aria-selected="true"] .q,.hp-tic', s).forEach(function(q){ q.style.animation = 'none'; void q.getBoundingClientRect(); q.style.animation = ''; }); }
function paisDelCostat(d){ var F = paisosFora(paisosViatge()), i = F.map(function(x){ return x.cc; }).indexOf(RP_CC); return F.length ? F[(i + d + F.length) % F.length].cc : ''; }
/* quan ja és a la pàgina: demana les fotos que falten, començant pel país que es veu, i només compta el temps mentre es veu */
function vidaPais(){ var s = $('.tj-pa'); if (!s) return; var F = paisosFora(paisosViatge()), bona = function(c){ var f = fotoDe(c); return f && !f.g && !f.b || (((window.GALS || {})[clauFoto(c)] || {}).F || []).some(function(g){ return !g.b; }); }, posa = function(p){ var t = $('.tj-pa'); if (t && TAB === 'din' && RP_CC === p.cc) canviaFotoPais(t, p); };
  F.slice().sort(function(a, b){ return (b.cc === RP_CC) - (a.cc === RP_CC); }).filter(function(p){ return !TP.va[p.cc]; }).reduce(function(cad, p){ var V = vistes(p), L = (V[0].f ? [V[0].c] : V.map(function(v){ return v.c; })).slice(0, 8); TP.va[p.cc] = 1; if (L.every(bona)) return cad;
    return cad.then(function(){ return Promise.all(L.map(function(c){ return bona(c) ? 0 : buscaFoto(c); })); }).then(function(){ posa(p); var M = L.filter(function(c){ return !bona(c); }); if (M.length) return galCerca(M.map(function(c){ return { c: c, P: puntDe(c) }; }), function(){ return TAB === 'din' && M.some(function(c){ return !bona(c); }); }).then(function(){ posa(p); }); }).catch(function(){ delete TP.va[p.cc]; }); }, Promise.resolve());
  setTimeout(segAra, 2500); mostraVeus(s); if (window.IntersectionObserver && (!TP.obs || TP.obs.s !== s)) { if (TP.obs) TP.obs.disconnect(); TP.obs = new IntersectionObserver(function(E){ s.classList.toggle('fora', !E[E.length - 1].isIntersecting); }, { threshold: .25 }); TP.obs.s = s; s.classList.add('fora'); TP.obs.observe(s); } }
/* la foto que ve, baixada abans que toqui */
function preparaVista(){ var p = paisVist(); if (!p) return; var V = vistes(p), i = (TP.n[p.cc] || 0) + 1, f = fotoVista(p, V[i % V.length]); if (f) new Image().src = f.u; }
document.addEventListener('animationiteration', function(e){ if (e.animationName !== 'hp-tic' || TAB !== 'din') return; var s = e.target.closest('.tj-pa'), n = +(s && s.style.getPropertyValue('--nv')) || 2; if (!s || OBERT || TPOP || document.hidden) return; TP.q++; if (s.classList.contains('passa') && TP.q >= n) return; passaVista(); setTimeout(preparaVista, 900); });
document.addEventListener('animationend', function(e){ if (e.animationName !== 'tj-volta' || TAB !== 'din') return; var s = e.target.closest('.tj-pa'); if (!s) return; if (OBERT || TPOP || document.hidden) reiniciaVolta(s); else passaPais(paisDelCostat(1)); });
/* amb el dit: mentre s'hi toca no es mou, i es pot passar de costat */
document.addEventListener('pointerdown', function(e){ var s = e.target.closest && e.target.closest('.tj-pa'); if (!s) return; s.classList.add('toca'); clearTimeout(TP.t); TP.d = e.target.closest('.hp-ll,.tj-fl') ? null : [e.clientX, e.clientY]; });
['pointerup', 'pointercancel'].forEach(function(t){ document.addEventListener(t, function(e){ var d = TP.d, s = $('.tj-pa.toca'); TP.d = null; if (!s) return; TP.t = setTimeout(function(){ s.classList.remove('toca'); }, e.pointerType === 'mouse' ? 0 : 5000); if (!d) return; var x = e.clientX - d[0], y = e.clientY - d[1]; if (t === 'pointerup' && e.pointerType !== 'mouse' && Math.abs(x) > 42 && Math.abs(x) > Math.abs(y) * 1.5 && paisosFora(paisosViatge()).length > 1) { TP.sw = Date.now(); passaPais(paisDelCostat(x < 0 ? 1 : -1), true); } }); });

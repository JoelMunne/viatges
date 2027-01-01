/* =================== ESCALES D'UN VOL ===================
   Opcionals i tantes com calgui: on es fa i, si se sap, a quina hora s'hi arriba i a quina se'n surt.
   Es desen al trajecte (escales) i, si inclou la tornada, també allà (tornada.escales): [{ c: 'Doha', h0: '23:10', h1: '02:20', num: 'QR830' }].
   Surten al mapa (el vol hi passa), a l'itinerari, al calendari i a l'Excel. No són parades: no hi dormiu */
var ESC_MAX = 6;
function escalesDe(l){ var L = l && l.t && (l.torn ? (l.t.tornada || {}).escales : l.t.escales); return Array.isArray(L) ? L.filter(function(e){ return e && String(e.c || '').trim(); }).slice(0, ESC_MAX) : []; }
/* El primer número és del trajecte. Cada escala porta el del vol que en surt.
   Els bitllets antics i les ofertes poden portar-los junts a num. No desplacem els buits. */
function numerosTrams(o){
  var n = String(o.num || '').trim(), E = o.escales || [], N = E.map(function(e){ return e && e.num || ''; });
  if (E.length && !N.some(Boolean)) {
    var L = n.split(/\s*(?:\+|,|\/|;)\s*|\s+(?=(?:[A-Z]{2,3}|\d[A-Z]|[A-Z]\d)[ -]?\d)/i);
    if (L.length > 1 && L.length <= E.length + 1 && L.every(function(v){ return !v || /^(?:[A-Z]{2,3}|\d[A-Z]|[A-Z]\d)?[ -]?\d{1,4}[A-Z]?$/i.test(v); })) {
      L.forEach(function(v, i){ if (i) N[i - 1] = v; else n = v; });
    }
  }
  return [n].concat(N);
}
/* una escala tècnica no canvia de número: «QF1», i no «QF1 + QF1» */
function textNumsVol(o){ return numerosTrams(o).filter(Boolean).filter(function(n, i, A){ return !i || n !== A[i - 1]; }).join(' + '); }
/* quant dura: de quan s'arriba a quan se surt (si passa de mitjanit, l'endemà) */
function durEscala(e){ var a = hm(e.h0), b = hm(e.h1); if (a > 1440 || b > 1440) return ''; var m = (b - a + 1440) % 1440; return m ? dur(m) : ''; }
function estonaEscala(e){ var a = hm(e.h0), b = hm(e.h1), m = (b - a + 1440) % 1440; return a < 1441 && b < 1441 && m ? estonaT(m) : ''; }   // «2 h 15», per als llocs petits
function textEscala(e){ var d = durEscala(e); return e.c + (d ? ' (' + d + ')' : ''); }
/* «escala a Doha (3 h 10 min)» · «2 escales: Doha i Kuala Lumpur» */
function textEscales(l){ var L = escalesDe(l), n = L.length; if (!n) return ''; if (n === 1) return 'escala a ' + textEscala(L[0]); var N = L.map(function(e){ return e.c; }), u = N.pop(); return n + ' escales: ' + N.join(', ') + ' i ' + u; }
/* quin dia surt cada tros del vol (el primer i el de després de cada escala), a l'hora d'allà: una escala de les 22:45 a la 01:00 fa que el segon tros ja sigui l'endemà. null = no se sap */
function diesTrossos(l){ var E = escalesDe(l), R = [l.d0], d = l.d0, h = hm(l.h0), z = fusDe(l.o, l.ll0), ut = function(d, m, z){ return d * 1440 + m - desfas(z, d, m); }, pas = function(a, ze){ var k; if (z && ze && z !== ze) { try { for (k = -1; k < 3 && ut(d + k, a, ze) <= ut(d, h, z); k++); return k; } catch (e) { } } return a > h ? 0 : 1; };
  E.forEach(function(e){ var a = hm(e.h0), b = hm(e.h1), ze = fusDe(e.c); if (d != null && h < 1441 && a < 1441) { d += pas(a, ze); h = a; z = ze || z; } else if (a < 1441 || l.d1 !== l.d0) { if (l.d1 !== l.d0) d = null; h = a; z = ze || z; }
    if (d != null && b < 1441 && h < 1441) { d += pas(b, ze); h = b; z = ze || z; } else { h = b; if (l.d1 !== l.d0) d = null; } if (d != null && l.d1 != null && d > l.d1 + 1) d = null; R.push(d == null && l.d1 === l.d0 ? l.d0 : d); if (d == null && l.d1 === l.d0) d = l.d0; }); return R; }
/* el detall, a la reserva oberta de l'itinerari */
function fetsEscales(l){ var N = numerosTrams(l.torn ? l.t.tornada : l.t); return escalesDe(l).map(function(e, i, A){ var q = estonaEscala(e), h = e.h0 && e.h1 ? e.h0 + ' – ' + e.h1 : [e.h0 ? 'arriba ' + e.h0 : '', e.h1 ? 'surt ' + e.h1 : ''].filter(Boolean).join(', '), v = N[i + 1] ? N[i + 1] === N[i] ? 'segueix el mateix vol' : 'després ' + N[i + 1] : '';
  return '<span><b>' + (A.length > 1 ? 'Escala ' + (i + 1) : 'Escala') + '</b><span class="fet-es">' + esc(e.c) + (q ? ' <em>' + q + '</em>' : '') + (h || v ? '<small>' + esc([h, v].filter(Boolean).join(', ')) + '</small>' : '') + '</span></span>'; }).join(''); }

/* ---------- al formulari: només als vols, i sense cap fins que se n'afegeix una ---------- */
var ESC_F = null;   // { f: escales de l'anada, t: de la tornada } mentre el formulari és obert
function pintaEscales(w){ var x = $('#esc_' + w); if (!x) return; var L = ESC_F[w], n = 1, seves = L.filter(function(e){ return !e.auto; }).length;   // auto: una escala tècnica, amb el mateix número (js/numvol.js)
  x.innerHTML = L.map(function(e, i){ var id = 'e_' + w + i + '_'; return '<div class="esc-i"><i aria-hidden="true"></i>' + F(id + 'c', L.length > 1 ? 'Escala ' + (i + 1) : 'Escala a', { v: e.c, ph: 'Ciutat o aeroport', cl: 'esc-c' }) + F(id + 'h0', 'Hi arriba', { t: 'time', v: e.h0 }) + F(id + 'h1', 'En surt', { t: 'time', v: e.h1 }) +
      (e.auto ? '<p class="esc-num esc-t">Escala tècnica: seguiu amb el ' + esc(e.num) + '</p>' : F(id + 'num', 'Número del vol ' + (++n), { v: e.num, ph: 'QR830', cl: 'esc-num' })) +
      '<button type="button" class="fo-tr" data-escno="' + w + i + '" title="Treure l’escala" aria-label="Treure l’escala' + (e.c ? ' a ' + esc(e.c) : '') + '">' + ICO_PAPERERA + '</button><small class="esc-d" id="' + id + 'd">' + esc(durEscala(e)) + '</small></div>'; }).join('') +
    (L.length < ESC_MAX ? '<button type="button" class="chipbtn nou" data-escmes="' + w + '">＋ ' + (L.length ? 'Una altra escala' : 'Afegir una escala') + '</button>' : '');
  var primer = $('#' + w + '_num');
  if (primer && modeDe(val('f_tipus')) === 'avio') primer.closest('label').querySelector('span').textContent = seves ? 'Número del vol 1' : 'Núm. de vol';
  L.forEach(function(e, i){ var c = $('#e_' + w + i + '_c'); if (e._ll) c._ll = e._ll; if (e._res) c._res = e._res; cercadorLloc(c, 'ciutat'); }); if (window.datesBuides) datesBuides(x); }
/* el que hi ha escrit ara mateix, sense perdre on és cada lloc si ja s'ha triat */
function llegeixEscales(w){ return ESC_F[w].map(function(e, i){ var id = 'e_' + w + i + '_', c = $('#' + id + 'c'); return c ? Object.assign({}, e, { c: val(id + 'c'), k: val(id + 'c') === e.c ? e.k : '', h0: val(id + 'h0'), h1: val(id + 'h1'), num: $('#' + id + 'num') ? val(id + 'num') : e.num, _ll: c._ll, _res: c._res }) : e; }); }   // k: el codi de l'aeroport, si el diu el bitllet
/* per desar: les que no diuen res es descarten; si hi ha hores però no el lloc, es demana */
function escalesForm(w){ if (!ESC_F || modeDe(val('f_tipus')) !== 'avio' || (w === 't' && !val('f_torn'))) return []; var out = [];
  llegeixEscales(w).forEach(function(e, i){ if (!e.c && !e.h0 && !e.h1 && !e.num) return; if (!e.c) throw malament('Falta on feu l’escala.', ['e_' + w + i + '_c']); var x = { c: e.c.slice(0, 80), h0: e.h0, h1: e.h1 }; if (e.num) x.num = e.num; if (e.k) x.k = e.k; out.push(x); }); return out; }
function muntaEscales(o){ ESC_F = { f: (o.escales || []).map(function(e){ return Object.assign({}, e); }), t: ((o.tornada || {}).escales || []).map(function(e){ return Object.assign({}, e); }) };
  [['f', '#f_horaArribada'], ['t', '#t_horaArribada']].forEach(function(p){ var w = p[0], e = $('#' + w + '_num'), N = numerosTrams(w === 'f' ? o : o.tornada || {});
    if (modeDe(o.tipus) === 'avio') { e.value = N[0]; ESC_F[w].forEach(function(x, i){ x.num = N[i + 1]; }); }
    var g = $(p[1]); g = g && g.closest('.fg'); if (g) g.insertAdjacentHTML('afterend', '<div class="esc" id="esc_' + p[0] + '"></div>'); pintaEscales(p[0]); });
  var tip = $('#f_tipus'), mira = function(){ var av = modeDe(tip.value) === 'avio'; $$('.esc').forEach(function(x){ x.hidden = !av; }); }; tip.addEventListener('change', mira); mira(); }
var formulariEsc = formulari;
formulari = function(k, o){ var r = formulariEsc(k, o); ESC_F = null; if (k === 'transports' && FRM) muntaEscales(FRM.o); return r; };
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-escmes],[data-escno]'); if (!b || !ESC_F) return; var w = b.dataset.escmes || b.dataset.escno.charAt(0); ESC_F[w] = llegeixEscales(w);
  if (b.dataset.escmes) { ESC_F[w].push({ c: '', h0: '', h1: '' }); pintaEscales(w); var c = $('#e_' + w + (ESC_F[w].length - 1) + '_c'); if (c) c.focus(); } else { ESC_F[w].splice(+b.dataset.escno.slice(1), 1); pintaEscales(w); var m = $('[data-escmes="' + w + '"]'); if (m) m.focus(); } });
/* quant dura, mentre s'escriuen les hores */
document.addEventListener('input', function(e){ var m = /^e_([ft])(\d)_h[01]$/.exec(e.target.id || ''); if (!m || !ESC_F) return; var id = 'e_' + m[1] + m[2] + '_', d = $('#' + id + 'd'); if (d) d.textContent = durEscala({ h0: val(id + 'h0'), h1: val(id + 'h1') }); });

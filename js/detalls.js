/* =================== CADA TRANSPORT, LES SEVES DADES ===================
   No es demana el mateix d'un vol que d'un vaixell o d'un cotxe de lloguer. Segons el tipus canvien els noms dels camps (número de vol o de tren, aerolínia o empresa de lloguer),
   surten els que li són propis (el moll i a quina hora cal ser-hi, el cotxe i els seients, els conductors, la fiança…) i s'amaguen els que no hi pinten res.
   Els «vell» ja no es demanen (els seients, el cotxe o la classe són al bitllet): només surten si la reserva ja en portava o si els diu el document que es llegeix.
   Es desen amb la reserva a «mes»: { seients: '12A', conductors: ['Joel'], … }, només els que diuen alguna cosa i són del seu tipus. Tots són opcionals.
   Surten a l'itinerari, a la fitxa de la reserva, a «Avui» i a l'Excel */
var TR_DEF = {   // el camp, què hi posa i com es diu després, a la reserva
  seients: ['Seients', '12A, 12B…', { vell: 1 }], terminal: ['Terminal de sortida', 'T1', { tram: 'f' }], terminalA: ['Terminal d’arribada', 'T1', { tram: 'f' }], terminalT: ['Terminal de sortida', 'T1', { tram: 't', f: 'Tornada, terminal de sortida' }], terminalTA: ['Terminal d’arribada', 'T1', { tram: 't', f: 'Tornada, terminal d’arribada' }], vago: ['Cotxe', '4', { vell: 1 }], classe: ['Classe', 'Llitera, 1a, turista…', { vell: 1 }],
  sortida: ['D’on surt', 'Estació, parada o oficina', { full: 1, lloc: 1, f: 'Surt de' }], arribada: ['On arriba', 'Estació, parada o port', { full: 1, lloc: 1, f: 'Arriba a' }], checkin: ['Cal ser-hi a les', '', { t: 'time', f: 'Cal ser-hi' }], recull: ['Us recullen a l’hotel', '', { si: 'Us recullen a l’hotel', f: 'Recollida' }], tel: ['Telèfon o WhatsApp', '+84…', { f: 'Telèfon' }],
  model: ['Model', 'Toyota Yaris'], unitats: ['Quantes', '', { n: 1 }], conductors: ['Qui condueix', '', { gent: 1, f: 'Qui condueix' }], fianca: ['Fiança', '200 €'], cascos: ['Cascos inclosos', '', { si: 'Inclosos', f: 'Cascos', vell: 1 }] };
/* cada tipus: cia = com se'n diu de qui el porta, num = el número (null: no en té), eq = si es parla d'equipatge, L = els seus camps ([clau, un altre nom, un altre exemple] si cal) */
var TR_GRUP = {
  avio: { cia: ['Aerolínia', 'Amb qui voleu'], num: ['Núm. de vol', 'VJ916'], eq: 1, L: ['seients', 'terminal', 'terminalA', 'terminalT', 'terminalTA'] },
  tren: { cia: ['Companyia', 'Amb qui aneu'], num: ['Núm. de tren', 'SE3'], L: ['vago', 'seients', 'classe', ['sortida', 0, 'L’estació d’on surt'], ['arribada', 0, 'L’estació on arriba']] },
  bus: { cia: ['Companyia', 'Amb qui aneu'], num: null, L: [['sortida', 0, 'Estació, parada o oficina'], ['arribada', 0, 'Estació o parada'], 'checkin', 'seients', 'recull', 'tel'] },
  transfer: { cia: ['Empresa o conductor', 'Qui us porta'], num: null, L: [['sortida', 'On us recullen', 'Hotel, aeroport, sortida 4…'], ['arribada', 'On us deixen', 'Hotel, aeroport…'], 'tel'] },
  vaixell: { cia: ['Companyia', 'Amb qui aneu'], num: null, L: [['sortida', 'D’on surt', 'Port, moll o oficina'], ['arribada', 0, 'Port o moll'], 'checkin', ['seients', 'Classe o seients', 'Turista, coberta…'], 'recull', 'tel'] },
  cotxe: { cia: ['Empresa de lloguer', 'Hertz, Avis…'], num: null, ll: 'el cotxe', L: ['model', 'conductors', 'fianca', 'tel'] },
  moto: { cia: ['Botiga o empresa', 'On les llogueu'], num: null, ll: 'la moto', L: [['model', 0, 'Honda Vision 110'], ['unitats', 'Quantes motos'], 'conductors', 'cascos', 'fianca', 'tel'] },
  altres: { cia: ['Companyia', 'Amb qui aneu'], num: ['Núm. o referència', ''], L: ['sortida', 'arribada', 'tel'] } };
function grupT(tipus){ var t = pla(tipus), m = modeDe(tipus); return m !== 'carretera' ? m : /transfer|taxi|shuttle|xofer|chofer|driver|privat|grab|tuk/.test(t) ? 'transfer' : /moto|scooter|quad|bici|bike/.test(t) ? 'moto' : /cotxe|coche|\bcar\b|furgo|camper|caravan|lloguer|alquiler|rent/.test(t) ? 'cotxe' : /minibus|\bvan\b/.test(t) ? 'transfer' : /bus|autocar/.test(t) ? 'bus' : 'altres'; }
function campsT(tipus){ return TR_GRUP[grupT(tipus)].L.map(function(x){ var a = Array.isArray(x) ? x : [x], d = TR_DEF[a[0]], o = d[2] || {}; return { k: a[0], n: a[1] || d[0], ph: a[2] || d[1], t: o.t, full: o.full, si: o.si, gent: o.gent, num: o.n, lloc: o.lloc, tram: o.tram, vell: o.vell, f: o.f || a[1] || d[0] }; }); }

/* ---------- al formulari ---------- */
function pintaMes(){ var w = $('#mes_f'); if (!w || !FRM) return; llegeixMes(); var tip = val('f_tipus'), G = TR_GRUP[grupT(tip)], V = FRM.mes, nom = function(id, t, ph){ var e = $('#' + id), l = e && e.closest('label'), s = l && l.querySelector('span'); if (!s) return; if (s.textContent !== t) s.textContent = t; if (ph != null) e.placeholder = ph; }, veu = function(id, si){ var e = $('#' + id), l = e && e.closest('label'); if (l) l.classList.toggle('hide', !si && !e.value.trim()); };
  var av = G === TR_GRUP.avio;
  $('#f_companyia').closest('label').classList.toggle('hide', av);
  nom('f_companyia', G.cia[0], G.cia[1]);
  ['f', 't'].forEach(function(k){
    var id = k + '_num', camp = $('#' + id).closest('label'), desti = av ? k === 'f' ? $('#f_origen').closest('.rc') : $('#t_dataSortida').closest('.fg') : k === 'f' ? w : null, nw = $('#nw_' + k);   // el d'un vol, a dalt: amb el número i el dia ja se sap la resta (js/numvol.js)
    if (desti) desti.before(camp);
    else if ($('#t_desti').closest('.fg')) $('#t_desti').closest('.fg').appendChild(camp);
    if (nw) camp.after(nw); camp.classList.toggle('vol-num', av);
    if (G.num) nom(id, av && ESC_F[k].some(function(e){ return !e.auto; }) ? 'Número del vol 1' : G.num[0], av || k === 'f' ? G.num[1] : '');
  });
  veu('f_num', !!G.num); veu('t_num', !!G.num); veu('f_equipatge', !!G.eq);
  /* d'un lloguer no se'n surt ni s'hi arriba: es recull i es torna */
  var L = G.ll; nom('f_origen', L ? 'On es recull' : 'Origen', L ? 'Ciutat o oficina' : 'D’on sortiu'); nom('f_desti', L ? 'On es torna' : 'Destinació', L ? 'Al mateix lloc o en un altre' : 'On aneu'); nom('f_dataSortida', L ? 'Recollida' : 'Surt'); nom('f_dataArribada', L ? 'Devolució' : 'Arriba');
  var pt = w.closest('.sheet').querySelector('.pas[data-n="Trajecte"] .pas-t'); if (pt) pt.textContent = L ? 'On i quan llogueu ' + L + '?' : av ? 'Quin vol és?' : 'Quin trajecte feu?'; var to = $('#f_torn'), lo = to && to.closest('label'); if (lo) lo.classList.toggle('hide', !!L && !to.checked);
  /* les terminals van amb les hores de cada trajecte */
  ['f', 't'].forEach(function(k){ var h = $('#' + k + '_horaArribada'), g = h && h.closest('.fg'), b = $('#tm_' + k), C = campsT(tip).filter(function(c){ return c.tram === k; }); if (b) b.remove(); if (g && C.length) g.insertAdjacentHTML('afterend', '<div class="fg fg-tm" id="tm_' + k + '">' + C.map(function(c){ return F('m_' + c.k, c.n, { v: V[c.k], ph: c.ph }); }).join('') + '</div>'); });
  w.innerHTML = campsT(tip).filter(function(c){ return !c.tram && (!c.vell || V[c.k]); }).map(function(c){ var id = 'm_' + c.k, v = V[c.k];
    if (c.gent) return '<div class="f full mes-g" id="' + id + '" role="group" aria-label="' + esc(c.n) + '"><span>' + esc(c.n) + '</span><div class="mchips">' + membres().map(function(m){ var si = (v || []).indexOf(m) >= 0; return '<button type="button" class="mchip' + (si ? ' in' : '') + '" data-cond="' + esc(m) + '" aria-pressed="' + si + '">' + cara(m) + '<span>' + esc(m) + '</span></button>'; }).join('') + '</div></div>';
    if (c.si) return '<label class="opc mes-si"><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + '><span><b>' + esc(c.n) + '</b></span></label>';
    return F(id, c.n, { v: v, ph: c.ph, t: c.t, full: c.full, pas: c.num ? 1 : 0 }); }).join(''); w._t = tip; [['m_sortida', 'f_origen'], ['m_arribada', 'f_desti']].forEach(function(x){ var e = $('#' + x[0]); if (!e) return; e._de = x[1]; cercadorLloc(e, 'parada'); }); if (window.datesBuides) datesBuides(w); }
/* el que hi ha escrit ara. Si es canvia de tipus i es torna enrere, no es perd */
function llegeixMes(){ var w = $('#mes_f'); if (!w || !FRM.mes || w._t == null) return FRM && FRM.mes || {}; campsT(w._t).forEach(function(c){ var e = $('#m_' + c.k); if (!e) return; FRM.mes[c.k] = c.gent ? $$('[aria-pressed=true]', e).map(function(b){ return b.dataset.cond; }) : c.si ? e.checked : e.value.trim().slice(0, 160); }); return FRM.mes; }
/* per desar: només els del tipus que és, i els que diuen alguna cosa */
function mesForm(){ var V = llegeixMes(), O = {}, n = 0; campsT(val('f_tipus')).forEach(function(c){ var v = V[c.k]; if (c.tram === 't' && !val('f_torn')) return; if (c.num) v = +v > 0 ? +v : ''; if (Array.isArray(v) ? v.length : v) { O[c.k] = v; n++; } }); return n ? O : undefined; }
function posaMes(M){ if (!FRM || !FRM.mes || !M) return []; llegeixMes(); var P = []; campsT(val('f_tipus')).forEach(function(c){ if (M[c.k] && !c.gent && !FRM.mes[c.k]) { FRM.mes[c.k] = M[c.k]; P.push('m_' + c.k); } }); if (P.length) { var w = $('#mes_f'); w._t = null; pintaMes(); } return P; }   // el que s'ha llegit d'un document
var formulariMes = formulari;
formulari = function(k, o){ var r = formulariMes(k, o); if (k !== 'transports' || !FRM) return r; FRM.mes = JSON.parse(JSON.stringify(FRM.o.mes || {})); var a = $('#f_num'), l = a && a.closest('label'); if (!l) return r; l.insertAdjacentHTML('afterend', '<div class="fg-res" id="mes_f"></div>'); $('#f_tipus').addEventListener('change', pintaMes);
  /* un cotxe o una moto se solen tornar on s'han recollit */
  $('#f_origen').addEventListener('change', function(){ var d = $('#f_desti'); if (TR_GRUP[grupT(val('f_tipus'))].ll && this.value.trim() && !d.value.trim()) { d.value = this.value; d._ll = this._ll; d._res = this._res; d.dispatchEvent(new Event('change', { bubbles: true })); } });
  pintaMes(); return r; };
$('#modal').addEventListener('click', function(e){ var b = e.target.closest('[data-cond]'); if (!b) return; var si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', si); b.classList.toggle('in', si); });

/* ---------- a la reserva ---------- */
function valMes(c, v, o){ return c.gent ? (v || []).filter(function(m){ return membres().indexOf(m) >= 0; }) : c.si ? (v ? c.si : '') : v; }
function fetsMes(o){ var M = o.mes; if (!M) return ''; var vg = M.vago && 'cotxe ' + M.vago; return campsT(o.tipus).map(function(c){ var v = valMes(c, M[c.k]); if (c.tram || !v || Array.isArray(v) && !v.length || c.k === 'vago' && M.seients || c.k === 'unitats' && M.model) return '';
    if (c.gent) return '<span class="fet-g"><b>' + esc(v.length === 1 ? 'Condueix' : 'Conductors') + '</b><span>' + v.map(function(m){ return '<em>' + cara(m) + esc(m) + '</em>'; }).join('') + '</span></span>';
    if (c.k === 'tel') return telefon(v); if (c.k === 'seients' && vg) v = vg + ', ' + v; if (c.k === 'model' && M.unitats > 1) v = M.unitats + ' × ' + v; if (c.k === 'recull') return fet(c.f, 'a l’hotel');
    if (c.lloc) return '<span><b>' + esc(c.f) + '</b>' + (/\d{3}|carrer|calle|street|jalan|jl\.?\s|port|moll|pier|station|estaci|terminal|office|oficina/i.test(v) ? '<a class="fet-ll" target="_blank" rel="noopener" title="Obrir-ho a Google Maps" href="' + mapaUrl(v + ', ' + ((c.k === 'arribada' ? o.desti : o.origen) || '')) + '">' + icoGM() + esc(v) + '</a>' : esc(v)) + '</span>';
    return fet(c.f, v); }).join(''); }
/* l'assegurança i la benzina d'un cotxe de lloguer ja no tenen camp: a les reserves que els portaven, van amb les notes */
function notesDe(o){ var M = o.mes || {}; return [M.asseg && 'Assegurança: ' + M.asseg, M.benzina && 'Benzina: ' + M.benzina, o.notes].filter(Boolean).join('\n'); }
/* la terminal d'un trajecte: j = 'o', d'on surt, o 'd', on arriba. Surt al bitllet, al costat de la ciutat */
function terminalDe(l, j){ var M = l.t && l.t.mes, v = M && modeDe(l.t.tipus) === 'avio' ? M[l.torn ? j === 'o' ? 'terminalT' : 'terminalTA' : j === 'o' ? 'terminal' : 'terminalA'] : ''; v = String(v || '').trim(); return !v ? '' : /^\d[A-Z]?$/i.test(v) ? 'T' + v.toUpperCase() : v.length < 5 ? v.toUpperCase() : v; }
/* en una línia, per a l'Excel */
function textMes(o){ var M = o.mes; if (!M) return ''; return campsT(o.tipus).map(function(c){ var v = valMes(c, M[c.k]); return !v || Array.isArray(v) && !v.length ? '' : c.si ? c.n : c.f + ': ' + (Array.isArray(v) ? v.join(', ') : v); }).filter(Boolean).join(' · '); }

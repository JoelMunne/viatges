/* =================== DOS TRANSPORTS EN UNA MATEIXA RESERVA ===================
   Un vaixell i després un minibus, un tren i un bus… Es paga un sol cop i és un sol trajecte: d'on surt el primer a on arriba el segon.
   Es desa al trajecte: tipus (el primer), tipus2 (el segon) i, si s'ha dit, canvi (on es passa de l'un a l'altre: «Bangsal»). Als vols i als lloguers, no */
function cbPot(t){ var g = TR_GRUP[grupT(t)] || {}; return modeDe(t) !== 'avio' && !g.ll; }
function cbDe(o){ return o && o.tipus2 && cbPot(o.tipus) ? o.tipus2 : ''; }
/* «Vaixell i minibus» */
function nomTipusO(o){ var a = nomTipus(o && o.tipus), b = cbDe(o); if (!b) return a; b = /^altres?$/i.test(b.split('/')[0].trim()) ? 'un altre transport' : nomTipus(b); return a + ' i ' + b.charAt(0).toLowerCase() + b.slice(1); }
/* la icona: a les targetes, l'un al costat de l'altre; als quadradets, el primer gran i el segon a la cantonada. Si hi ha logo, el logo i el primer */
var icTramCb = icTram; icTram = function(l, ic){ var b = l && l.t && cbDe(l.t); if (!b) return icTramCb(l, ic); var i1 = ic || icTrans(cbTipus(l, 'o')), i2 = icTrans(cbTipus(l, 'd')), lg = logoTram(l); return lg ? '<span class="vl">' + i1 + lg + '<span class="cb-2">' + i2 + '</span></span>' : '<span class="vl cb">' + i2 + '<span class="cb-1">' + i1 + '</span></span>'; };
var nomTramCb = nomTram; nomTram = function(l){ return cbDe(l.t) ? nomTipusO(l.t) + (l.t.canvi ? ', canvi a ' + nomCurt(l.t.canvi) : '') : nomTramCb(l); };

/* ---------- on es canvia, per dibuixar cada tros pel seu camí ----------
   El que s'ha escrit al formulari. Si no s'ha dit i és una illa on sempre s'hi va pel mateix port (les Gili, per Bangsal o Padang Bai), aquell. Si no se sap, tot el trajecte va com el primer transport */
var CB_PORTS = { Bangsal: [-8.3936, 116.1004], 'Padang Bai': [-8.5339, 115.5089] };
/* amb què se surt i amb què s'arriba (a la tornada, al revés) */
function cbTipus(l, j){ var b = cbDe(l.t); return b && (j === 'd') !== !!l.torn ? b : l.t.tipus; }
function cbMar(t){ return modeDe(t) === 'vaixell'; }
function cbG(o){ var b = cbDe(o); return cbMar(o.tipus) || cbMar(b) ? 'vaixell' : modeDe(o.tipus) === 'tren' || modeDe(b) === 'tren' ? 'tren' : 'bus'; }
function cbAuto(l){ if (cbMar(l.t.tipus) === cbMar(cbDe(l.t))) return ''; var a = tsPunt(l.o), b = tsPunt(l.de), R = []; if (!a || !b) return ''; [[a, b], [b, a]].forEach(function(x){ var I = tsIlla(x[0]), r = I && km(x[1], [I[1], I[2]]) > I[3] && I[5].filter(function(y){ return km(x[1], [y[0], y[1]]) <= y[2]; })[0]; if (r) R.push(r[3]); }); return R[0] || ''; }
function cbClau(l, t){ return 't|canvi|' + pla(t).slice(0, 90) + '|' + pla(nomCurt(l.t.origen || '')); }
function cbPunt(l){ if (!cbDe(l.t)) return null; var t = String(l.t.canvi || '').trim(), fix = llocDe(clauPunt(l, 'c')) || llocDe(clauPunt(Object.assign({}, l, { torn: !l.torn }), 'c')), x = t && llocDe(clauParada(t, l.t.origen)), g = cbG(l.t), fer = function(ll, n, f){ return { ll: ll, k: '', n: n, md: g === 'bus' ? 'carretera' : g, g: g, fix: f }; }, p, a;
  if (fix) return fer([+fix.lat, +fix.lon], t || fix.nom || 'Canvi de transport', 1); if (x) return fer([+x.lat, +x.lon], t); a = t || cbAuto(l); if (!a) return null; if (!t && CB_PORTS[a]) return fer(CB_PORTS[a], a); p = PUNTS[cbClau(l, a)]; return p && p[0] ? fer([p[0], p[1]], t || nomParada(p[2], g, a)) : t && CB_PORTS[t] ? fer(CB_PORTS[t], t) : null; }
/* si s'ha escrit sense triar cap proposta, es busca: primer els ports i les estacions que se'n diuen, a prop d'on se surt o d'on s'arriba */
var cercaPuntsCb = cercaPunts; cercaPunts = function(T, avisa){ var F = [cercaPuntsCb(T, avisa)]; T.forEach(function(l){ if (!cbDe(l.t) || cbPunt(l)) return; var t = String(l.t.canvi || '').trim() || cbAuto(l), k = t && cbClau(l, t), r = PUNTS[k], a = puntRuta(l.o), b = puntRuta(l.de), g = cbG(l.t); if (!t || !a && !b || PUNTS_VA[k] || Date.now() - (PUNTS_KO[k] || 0) < 3e5 || r && PT_DIA - r[3] < 14) return; PUNTS_VA[k] = 1;
    F.push((a ? cercaEscrit(t, l.o, a, g) : Promise.resolve(null)).then(function(x){ return x || (b ? cercaEscrit(t, l.de, b, g) : null); }).then(function(x){ PUNTS[k] = x ? [Math.round(x.ll[0] * 1e5) / 1e5, Math.round(x.ll[1] * 1e5) / 1e5, x.n, PT_DIA] : [0, 0, '', PT_DIA]; desaPunts(); if (x && avisa) avisa(); }, function(){ PUNTS_KO[k] = Date.now(); }).then(function(){ delete PUNTS_VA[k]; })); }); return Promise.all(F); };
/* el camí de cada tros: [{ m, A, B, tipus }] o null si no se sap on es canvia */
function cbTrossos(l, A, B){ var x = l && cbPunt(l); if (!x) return null; var M = [x.ll[1], x.ll[0]], t0 = cbTipus(l, 'o'), t1 = cbTipus(l, 'd'); return { x: x, L: [{ m: modeDe(t0), t: t0, A: A, B: M }, { m: modeDe(t1), t: t1, A: M, B: B }] }; }

/* ---------- al formulari: al pas del trajecte, sota de «Inclou la tornada» ---------- */
function cbVal(){ var e = $('#f_tipus2'); return e && cbPot(val('f_tipus')) ? e.value : ''; }
function cbPinta(){ var w = $('#cb_t'), t = val('f_tipus'), v, L; if (!w) return; w.hidden = !cbPot(t); if (w.hidden) return; v = $('#f_tipus2').value; if ($('#cb_si').checked !== (!!v || w.dataset.ob === '1')) $('#cb_si').checked = !!v || w.dataset.ob === '1';
  L = nomsTipus('T').filter(cbPot); if (v && L.indexOf(v) < 0) L.push(v); var d = w.querySelector('.cb-o'); d.hidden = !$('#cb_si').checked; w.querySelector('.cb-c').hidden = !v;
  d.innerHTML = '<p>' + esc(nomTipus(t)) + ' i després…</p>' + L.filter(function(n){ return n !== t; }).map(function(n){ return '<button type="button" class="kw-x" data-cb="' + esc(n) + '" aria-pressed="' + (n === v) + '">' + icTrans(n) + esc(n.split(' / ')[0]) + '</button>'; }).join(''); }
function cbCanvi(){ var e = $('#m_canvi'); return cbVal() && e ? e.value.trim().slice(0, 120) : ''; }
function cbPosa(v){ var e = $('#f_tipus2'); if (!e) return; e.value = v || ''; cbPinta(); }
var formulariCb = formulari; formulari = function(k, o){ var r = formulariCb(k, o), s = k === 'transports' && $('#f_tipus'), w = s && $('#f_torn') && $('#f_torn').closest('section'); if (!w) return r;
  w.insertAdjacentHTML('beforeend', '<div class="cb-t" id="cb_t"><label class="opc"><input type="checkbox" id="cb_si"><span><b>Canvieu de transport pel camí</b></span></label><div class="cb-o" role="group" aria-label="Segon transport" hidden></div><div class="cb-c" hidden>' + F('m_canvi', 'On canvieu de transport (opcional)', { v: o && o.canvi || '', ph: 'Port, estació o parada' }) + '</div><input type="hidden" id="f_tipus2" value="' + esc(o && o.tipus2 || '') + '"></div>');
  $('#m_canvi')._de = 'f_origen'; cercadorLloc($('#m_canvi'), 'parada');
  $('#cb_si').onchange = function(){ $('#cb_t').dataset.ob = this.checked ? '1' : ''; if (!this.checked) $('#f_tipus2').value = ''; cbPinta(); };
  s.addEventListener('change', function(){ if ($('#f_tipus2').value === s.value) $('#f_tipus2').value = ''; cbPinta(); }); cbPinta(); return r; };
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-cb]'); if (!b) return; var sh = b.closest('.sheet'); cbPosa(b.dataset.cb); if (sh) sh.dataset.escrit = '1'; setTimeout(function(){ var c = $('.cb-c'); if (c && !c.hidden) c.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 60); });

/* ---------- en importar una reserva: «Ferry+Van», «Train + Bus», «Bus and ferry» ---------- */
var CB_MOT = [['vaixell', 'ferry|ferri|speed ?boat|fast ?boat|boat|barco|vaixell|lancha|llanxa|catamaran'], ['bus', 'bus|autobus|autobús|coach|autocar'], ['van', 'mini ?van|mini ?bus|van|shuttle|furgoneta'], ['tren', 'train|tren']];
function cbTroba(t){ var q = CB_MOT.map(function(x){ return x[1]; }).join('|'), m = new RegExp('(?:^|[^\\p{L}])(' + q + ')\\s*(?:\\+|&|/|\\band\\b|\\bi\\b|\\by\\b)\\s*(' + q + ')(?![\\p{L}])', 'iu').exec(String(t || '')), de = function(x){ var k = CB_MOT.filter(function(y){ return new RegExp('^(?:' + y[1] + ')$', 'i').test(x); }).pop(), g = k && k[0]; return g && nomsTipus('T').filter(function(n){ return g === 'vaixell' ? modeDe(n) === 'vaixell' : g === 'tren' ? modeDe(n) === 'tren' : g === 'van' ? /minibus|\bvan\b/i.test(n) : /bus/i.test(n) && !/mini/i.test(n); })[0]; };
  if (!m) return null; var a = de(m[1]), b = de(m[2]); return a && b && a !== b ? [a, b] : null; }
var ompleReservaCb = ompleReserva; ompleReserva = function(){ var r = ompleReservaCb.apply(this, arguments), x = $('#f_tipus2') && window.OM && OM.R && OM.R.k === 'transports' && cbTroba(OM.text); if (x) { posaCamp('f_tipus', x[0], ['input', 'change']); cbPosa(x[1]); } return r; };

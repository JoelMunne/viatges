/* =================== DOS TRANSPORTS EN UNA MATEIXA RESERVA ===================
   Un vaixell i després un minibus, un tren i un bus… Es paga un sol cop i és un sol trajecte: d'on surt el primer a on arriba el segon.
   Es desa al trajecte: tipus (el primer) i tipus2 (el segon). Als vols i als lloguers, no */
function cbPot(t){ var g = TR_GRUP[grupT(t)] || {}; return modeDe(t) !== 'avio' && !g.ll; }
function cbDe(o){ return o && o.tipus2 && cbPot(o.tipus) ? o.tipus2 : ''; }
/* «Vaixell i minibus» */
function nomTipusO(o){ var a = nomTipus(o && o.tipus), b = cbDe(o); if (!b) return a; b = /^altres?$/i.test(b.split('/')[0].trim()) ? 'un altre transport' : nomTipus(b); return a + ' i ' + b.charAt(0).toLowerCase() + b.slice(1); }
/* la icona: a les targetes, l'un al costat de l'altre; als quadradets, el primer gran i el segon a la cantonada. Si hi ha logo, el logo i el primer */
var icTramCb = icTram; icTram = function(l, ic){ var b = l && l.t && cbDe(l.t); if (!b) return icTramCb(l, ic); var i1 = ic || icTrans(l.t.tipus), i2 = icTrans(b), lg = logoTram(l); return lg ? '<span class="vl">' + i1 + lg + '<span class="cb-2">' + i2 + '</span></span>' : '<span class="vl cb">' + i2 + '<span class="cb-1">' + i1 + '</span></span>'; };
var nomTramCb = nomTram; nomTram = function(l){ return cbDe(l.t) ? nomTipusO(l.t) : nomTramCb(l); };

/* ---------- al formulari: al pas del trajecte, sota de «Inclou la tornada» ---------- */
function cbVal(){ var e = $('#f_tipus2'); return e && cbPot(val('f_tipus')) ? e.value : ''; }
function cbPinta(){ var w = $('#cb_t'), t = val('f_tipus'), v, L; if (!w) return; w.hidden = !cbPot(t); if (w.hidden) return; v = $('#f_tipus2').value; if ($('#cb_si').checked !== (!!v || w.dataset.ob === '1')) $('#cb_si').checked = !!v || w.dataset.ob === '1';
  L = nomsTipus('T').filter(cbPot); if (v && L.indexOf(v) < 0) L.push(v); var d = w.querySelector('.cb-o'); d.hidden = !$('#cb_si').checked;
  d.innerHTML = '<p>' + esc(nomTipus(t)) + ' i després…</p>' + L.filter(function(n){ return n !== t; }).map(function(n){ return '<button type="button" class="kw-x" data-cb="' + esc(n) + '" aria-pressed="' + (n === v) + '">' + icTrans(n) + esc(n.split(' / ')[0]) + '</button>'; }).join(''); }
function cbPosa(v){ var e = $('#f_tipus2'); if (!e) return; e.value = v || ''; cbPinta(); }
var formulariCb = formulari; formulari = function(k, o){ var r = formulariCb(k, o), s = k === 'transports' && $('#f_tipus'), w = s && $('#f_torn') && $('#f_torn').closest('section'); if (!w) return r;
  w.insertAdjacentHTML('beforeend', '<div class="cb-t" id="cb_t"><label class="opc"><input type="checkbox" id="cb_si"><span><b>Dos transports</b><small>Un vaixell i després un minibus</small></span></label><div class="cb-o" role="group" aria-label="Segon transport" hidden></div><input type="hidden" id="f_tipus2" value="' + esc(o && o.tipus2 || '') + '"></div>');
  $('#cb_si').onchange = function(){ $('#cb_t').dataset.ob = this.checked ? '1' : ''; if (!this.checked) $('#f_tipus2').value = ''; cbPinta(); };
  s.addEventListener('change', function(){ if ($('#f_tipus2').value === s.value) $('#f_tipus2').value = ''; cbPinta(); }); cbPinta(); return r; };
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-cb]'); if (!b) return; cbPosa(b.dataset.cb); var sh = b.closest('.sheet'); if (sh) sh.dataset.escrit = '1'; });

/* ---------- en importar una reserva: «Ferry+Van», «Train + Bus», «Bus and ferry» ---------- */
var CB_MOT = [['vaixell', 'ferry|ferri|speed ?boat|fast ?boat|boat|barco|vaixell|lancha|llanxa|catamaran'], ['bus', 'bus|autobus|autobús|coach|autocar'], ['van', 'mini ?van|mini ?bus|van|shuttle|furgoneta'], ['tren', 'train|tren']];
function cbTroba(t){ var q = CB_MOT.map(function(x){ return x[1]; }).join('|'), m = new RegExp('(?:^|[^\\p{L}])(' + q + ')\\s*(?:\\+|&|/|\\band\\b|\\bi\\b|\\by\\b)\\s*(' + q + ')(?![\\p{L}])', 'iu').exec(String(t || '')), de = function(x){ var k = CB_MOT.filter(function(y){ return new RegExp('^(?:' + y[1] + ')$', 'i').test(x); }).pop(), g = k && k[0]; return g && nomsTipus('T').filter(function(n){ return g === 'vaixell' ? modeDe(n) === 'vaixell' : g === 'tren' ? modeDe(n) === 'tren' : g === 'van' ? /minibus|\bvan\b/i.test(n) : /bus/i.test(n) && !/mini/i.test(n); })[0]; };
  if (!m) return null; var a = de(m[1]), b = de(m[2]); return a && b && a !== b ? [a, b] : null; }
var ompleReservaCb = ompleReserva; ompleReserva = function(){ var r = ompleReservaCb.apply(this, arguments), x = $('#f_tipus2') && window.OM && OM.R && OM.R.k === 'transports' && cbTroba(OM.text); if (x) { posaCamp('f_tipus', x[0], ['input', 'change']); cbPosa(x[1]); } return r; };

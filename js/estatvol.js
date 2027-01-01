/* =================== COM VA EL VOL ===================
   El dia de cada vol, si el propietari hi ha posat la clau d'AeroDataBox (Ajustos › Estat dels vols): si va en hora, la terminal, la porta, els taulells i la cinta de les maletes.
   Surt a la fitxa del vol i, més curt, a la targeta «Avui». Sense clau, o si no hi ha dades, hi queda l'enllaç de sempre a Flightradar24.
   El pla gratuït dona 400 unitats al mes i cada consulta en gasta 2: el que se sap d'un vol es guarda a l'aparell, no es torna a demanar fins al cap d'una estona i, quan ja ha arribat, no es demana més */
var EV_URL = 'https://aerodatabox.p.rapidapi.com/flights/number/', EV_WEB = 'https://rapidapi.com/aedbx-aedbx/api/aerodatabox/pricing', EV_MIN = 60000, EV_CUA = Promise.resolve(), EV_FENT = {}, EV_ERR = '', EV_FINS = 0;   // EV_FINS: fins quan no es torna a preguntar (clau dolenta o consultes acabades)
function clauVols(){ return String(((D && D.config) || {}).clauVols || ''); }

/* ---------- què en diu AeroDataBox ---------- */
/* una punta del vol: p, l'hora prevista; r, la que es preveu ara (o la de debò) */
function evPunta(m){ m = m || {}; var h = function(x){ var y = /(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)/.exec((x && x.local) || ''); return y ? { d: y[1], h: y[2], u: Date.parse(String(x.utc || '').replace(' ', 'T')) || 0 } : null; }, p = h(m.scheduledTime), r = h(m.runwayTime) || h(m.revisedTime) || h(m.predictedTime);
  return { p: p, r: r, dif: p && r && p.u && r.u ? Math.round((r.u - p.u) / 60000) : 0, term: m.terminal || '', porta: m.gate || '', taula: m.checkInDesk || '', cinta: m.baggageBelt || '' }; }
/* si amb el mateix número hi ha més d'un vol aquell dia, el que surt més a prop de l'hora que hi teniu posada */
function evTria(L, hora){ L = (Array.isArray(L) ? L : L && L.flights || []).filter(Boolean); if (hora && L.length > 1) { var k = function(v){ var p = evPunta(v.departure).p; return p ? Math.abs(hm(p.h) - hm(hora)) : 9999; }; L = L.slice().sort(function(a, b){ return k(a) - k(b); }); } var v = L[0]; return v ? { est: v.status || '', s: evPunta(v.departure), a: evPunta(v.arrival) } : null; }
/* [el que es diu, com es pinta] */
function evDiu(d){ var e = d.est, s = d.s.dif, a = d.a.dif, tard = function(m){ return '+' + estonaT(m); };
  if (/^Cancel/.test(e)) return [e === 'Canceled' ? 'Cancel·lat' : 'Potser cancel·lat', 'ko']; if (e === 'Diverted') return ['Desviat', 'ko'];
  if (e === 'Arrived') return ['Ha arribat', 'ok']; if (e === 'Approaching') return ['A punt d’aterrar', 'ok'];
  if (e === 'Departed' || e === 'EnRoute') return a >= 15 ? ['Volant, ' + tard(a), 'tard'] : ['Volant', 'ok'];
  if (e === 'Boarding') return ['Embarcant', 'ja']; if (e === 'GateClosed') return ['Porta tancada', 'ko'];
  if (s >= 5) return [tard(s), 'tard']; if (e === 'Delayed') return ['Amb retard', 'tard']; if (e === 'CheckIn') return ['Facturant', 'ok'];
  return d.s.r ? ['A l’hora', 'ok'] : ['Sense novetats', '']; }
function evFet(d){ return !!d && /^(Arrived|Canceled|Diverted)$/.test(d.est); }

/* ---------- demanar-ho, sense malgastar consultes ---------- */
function evClau(x){ return 'vw-vol-' + x.n + '-' + x.d; }
function evSap(x){ try { return JSON.parse(localStorage.getItem(evClau(x))) || null; } catch (e) { return null; } }
function evDesa(x, d){ try { var ara = Date.now(); Object.keys(localStorage).forEach(function(k){ if (/^vw-vol-/.test(k) && ara - ((JSON.parse(localStorage.getItem(k)) || {}).t || 0) > 5 * 864e5) localStorage.removeItem(k); }); localStorage.setItem(evClau(x), JSON.stringify(d)); } catch (e) { } }
function evPregunta(clau, n, dia){ return fetch(EV_URL + encodeURIComponent(n) + '/' + dia + '?dateLocalRole=Departure', { headers: { 'X-RapidAPI-Key': clau, 'X-RapidAPI-Host': 'aerodatabox.p.rapidapi.com' }, credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function(r){ return (r.status === 204 ? Promise.resolve('') : r.text()).then(function(t){ var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { } return { st: r.status, j: j, t: t }; }); }); }
/* d'un en un i amb més d'un segon entremig: el pla gratuït no en deixa fer més */
function evDemana(x){ var k = evClau(x); if (EV_FENT[k]) return EV_FENT[k]; if (Date.now() < EV_FINS) return Promise.resolve(evSap(x));
  var fes = function(cop){ return evPregunta(clauVols(), x.n, x.d).then(function(r){
      if (r.st === 200 || r.st === 204 || r.st === 404) { EV_ERR = ''; var d = { t: Date.now(), v: r.st === 200 ? evTria(r.j, x.h) : null }; evDesa(x, d); return d; }
      if (r.st === 429 && !/quota/i.test(r.t) && !cop) return new Promise(function(f){ setTimeout(f, 1600); }).then(function(){ return fes(1); });
      EV_ERR = r.st === 429 ? 'S’han acabat les consultes d’aquest mes.' : r.st === 401 || r.st === 403 ? 'La clau dels vols ha deixat d’anar bé.' : 'Ara no es pot saber com va.'; if (r.st === 429 || r.st === 401 || r.st === 403) EV_FINS = Date.now() + 30 * EV_MIN; return evSap(x); }); };
  var p = EV_CUA.then(function(){ return fes(0); }).catch(function(){ EV_ERR = navigator.onLine === false ? 'Sense connexió.' : 'Ara no es pot saber com va.'; return evSap(x); });
  EV_CUA = p.then(function(){ return new Promise(function(f){ setTimeout(f, 1200); }); }); EV_FENT[k] = p; p.then(function(){ delete EV_FENT[k]; }); return p; }

/* ---------- quins vols es miren: els d'avui i el d'ahir que encara no ha arribat o acaba d'arribar ---------- */
function tramsAra(l){ if (!l || l.t.pla || l.t.cancellada || modeDe(l.t.tipus) !== 'avio' || l.d0 == null) return []; var n = dn(SV.avui()), ara = SV.ara();
  return avTrams(l).filter(function(x){ return x.num && x.dia != null && (x.dia === n || x.dia === n - 1 && x.surt && x.arriba && hm(x.arriba) < hm(x.surt) && ara < hm(x.arriba) + 240); }).map(function(x){ return { n: x.num, d: ds(x.dia), h: x.surt || '', a: x.arriba || '', r: x.ruta, avui: x.dia === n }; }); }
/* a la targeta «Avui» només es pregunta sol des de quatre hores abans de sortir fins una hora després d'arribar */
function evToca(x, d){ if (d && d.v && evFet(d.v)) return false; var ara = SV.ara(); if (x.avui && x.h && ara < hm(x.h) - 240) return false; if (x.a && (!x.avui || !x.h || hm(x.a) > hm(x.h)) && ara > hm(x.a) + 60 + Math.max(0, (d && d.v && d.v.a.dif) || 0)) return false; return true; }

/* ---------- com es veu ---------- */
function evDades(x){ return ' data-ev="' + esc([x.n, x.d, x.h, x.a, x.avui ? 1 : 0, x.r].join('|')) + '"'; }
function evLlegeix(e){ var p = e.dataset.ev.split('|'); return { n: p[0], d: p[1], h: p[2], a: p[3], avui: p[4] === '1', r: p.slice(5).join('|') }; }
function evRadar(n){ return 'https://www.flightradar24.com/data/flights/' + encodeURIComponent(n.toLowerCase()); }
function evHora(m){ var o = m.p || m.r; if (!o) return ''; var c = m.p && m.r && Math.abs(m.dif) >= 3 && m.r.h !== m.p.h; return '<b>' + esc(c ? m.r.h : o.h) + '</b>' + (c ? '<s>' + esc(m.p.h) + '</s>' : ''); }
function evCos(x, d, fent){ var v = d && d.v, diu = v && evDiu(v), R = x.r.split(' → '), costat = function(t, m, C){ C = C.filter(function(c){ return c[1]; }); return '<div class="ev-c"><small>' + t + '</small><span class="ev-h' + (m.dif >= 15 ? ' tard' : '') + '">' + (evHora(m) || '–') + '</span>' + (C.length ? '<span class="ev-d">' + C.map(function(c){ return '<span>' + c[0] + ' <b>' + esc(c[1]) + '</b></span>'; }).join('') + '</span>' : '') + '</div>'; };
  var fa = d ? Math.floor((Date.now() - d.t) / EV_MIN) : 0, peu = EV_ERR && !fent ? EV_ERR : fent ? 'Mirant com va…' : d ? (v ? '' : 'Encara no hi ha dades d’aquest vol. ') + (fa < 1 ? 'Mirat ara mateix' : 'Mirat fa ' + estonaT(fa)) : '';
  return '<div class="ev-t"><i aria-hidden="true">' + ico('flight') + '</i><span><b>' + esc(x.n) + '</b><small>' + esc(x.r) + '</small></span>' + (diu ? '<em class="ev-e ' + diu[1] + '">' + diu[0] + '</em>' : '') + '</div>' +
    (v ? '<div class="ev-g">' + costat('Surt', v.s, [['Terminal', v.s.term], ['Porta', v.s.porta], ['Taulells', /^(Arrived|EnRoute|Departed|Approaching)$/.test(v.est) ? '' : v.s.taula]]) + costat('Arriba', v.a, [['Terminal', v.a.term], ['Porta', v.a.porta], ['Cinta', v.a.cinta]]) + '</div>' : fent && !d ? '<div class="ev-g es" aria-hidden="true"><span></span><span></span></div>' : '') +
    '<div class="ev-p"><span>' + peu + (v && !EV_ERR && !fent ? ', <a href="https://aerodatabox.com" target="_blank" rel="noopener noreferrer">AeroDataBox</a>' : '') + '</span><a class="ev-b" target="_blank" rel="noopener" href="' + evRadar(x.n) + '">On és' + ICO_FORA + '</a>' + (v && evFet(v) ? '' : '<button type="button" class="ev-r' + (fent ? ' va' : '') + '" data-evmira aria-label="Tornar-ho a mirar" title="Tornar-ho a mirar"' + (fent ? ' disabled' : '') + '>' + ICO_REFRESC + '</button>') + '</div>'; }
var ICO_REFRESC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.500A8 8 0 1 0 18 17.300"/><path d="M20.500 5.500v6h-6"/></svg>';
/* a la targeta «Avui»: una pastilla amb el que es vol saber en aquell moment */
function evCurt(x, d){ var v = d && d.v, diu = v && evDiu(v), q = !v ? '' : /^(EnRoute|Departed|Approaching|Arrived)$/.test(v.est) ? v.a.cinta ? 'cinta ' + v.a.cinta : '' : v.s.porta ? 'porta ' + v.s.porta : v.s.term ? 'terminal ' + v.s.term : '';
  return ico('flight') + ' ' + esc(x.n) + (diu ? ' <b class="ev-e ' + diu[1] + '">' + diu[0] + '</b>' : '') + (q ? '<span>' + esc(q) + '</span>' : ''); }
var seguirVolAbans = seguirVol;
seguirVol = function(l, gran){ var T = clauVols() ? tramsAra(l) : []; if (!T.length) return seguirVolAbans(l, gran); clearTimeout(seguirVol._t); seguirVol._t = setTimeout(evOmple, 0);
  return T.map(function(x){ var d = evSap(x); return gran ? '<div class="ev" aria-live="polite"' + evDades(x) + '>' + evCos(x, d, false) + '</div>' : '<button type="button" class="chipbtn ev-x" data-evobre="' + esc(idTram(l)) + '"' + evDades(x) + '>' + evCurt(x, d) + '</button>'; }).join(''); };
function evPinta(e, x, d, fent){ var h = e.classList.contains('ev') ? evCos(x, d, fent) : evCurt(x, d); if (e.innerHTML !== h) e.innerHTML = h; }
function evMira(x){ var tots = function(d, fent){ $$('[data-ev]').forEach(function(e){ var y = evLlegeix(e); if (y.n === x.n && y.d === x.d) evPinta(e, y, d, fent); }); }; tots(evSap(x), true); evDemana(x).then(function(d){ tots(d, false); }); }
/* posa al dia tot el que hi ha a la vista. A la fitxa del vol, si fa més d'un quart que no es mira; a «Avui», més de mitja hora */
function evOmple(){ if (!D || !clauVols() || document.hidden) return; var ja = {}; $$('[data-ev]').forEach(function(e){ var x = evLlegeix(e), d = evSap(x), g = e.classList.contains('ev'), k = evClau(x), vell = !d || Date.now() - d.t > (g ? 15 : 30) * EV_MIN;
    if (!ja[k] && !EV_FENT[k] && vell && Date.now() >= EV_FINS && !(d && d.v && evFet(d.v)) && (g || evToca(x, d))) { ja[k] = 1; evMira(x); } else if (!EV_FENT[k] && !ja[k]) evPinta(e, x, d, false); }); }
setInterval(evOmple, EV_MIN);
document.addEventListener('click', function(ev){ var t = ev.target.closest && ev.target.closest('[data-evmira],[data-evobre]'); if (!t || !D) return;
  if ('evobre' in t.dataset) { obreReserva([t.dataset.evobre]); return; }
  var e = t.closest('[data-ev]'), x = evLlegeix(e), d = evSap(x); if (d && Date.now() - d.t < 2 * EV_MIN) { toast('S’acaba de mirar ara mateix'); return; } if (Date.now() < EV_FINS) { toast(EV_ERR); return; } evMira(x); });

/* ---------- la clau, als ajustos ---------- */
CFG_PG.vols = { t: 'Estat dels vols', i: 'El dia de cada vol, a la seva fitxa hi sortirà si va en hora, la terminal, la porta i la cinta de les maletes.<br><br>I els mesos d’abans, si la companyia canvia l’hora d’un vol, t’ho diu i et pregunta si el vols actualitzar.<br><br>El pla gratuït dona unes 200 consultes al mes. Si s’acaben no es cobra res: fins al mes següent hi torna a sortir l’enllaç a Flightradar24.<br><br>La clau es desa xifrada amb el viatge i serveix per a tot el grup.',
  h: function(){ var c = clauVols(); return c ? '<div class="cf-g"><div class="cf-f">' + cfgIc('flight_takeoff', '#0E8C7A') + '<span class="cf-t">Activat<small>Clau acabada en ' + esc(c.slice(-4)) + '</small></span></div></div><button type="button" class="btn sec cf-ok" id="c_evno">Desactivar-ho</button>' :
      '<div class="cf-g cf-pad ev-a"><ol><li><span>Crea un compte a RapidAPI i, a AeroDataBox, tria el pla <b>Basic</b> (0 $). Pot ser que et demani una targeta.</span><a class="chipbtn" target="_blank" rel="noopener noreferrer" href="' + EV_WEB + '">Obrir AeroDataBox' + ICO_FORA + '</a></li><li><span>Copia-hi la clau, que surt com a <b class="nw">X-RapidAPI-Key</b>, i posa-la aquí sota.</span></li></ol></div><div class="cf-g cf-pad"><div class="fg">' + F('c_clauv', 'Clau', { ph: 'Enganxa-la aquí', full: 1 }) + '</div></div><button type="button" class="btn pri cf-ok" id="c_evsi" disabled>Activar-ho</button>'; },
  fes: function(s){ var c = $('#c_clauv'), si = $('#c_evsi'), no = $('#c_evno'); if (no) no.onclick = function(){ no.disabled = true; cfgDesa({ clauVols: '' }, 'Desactivat').then(function(){ cfgPinta(); }, function(e){ no.disabled = false; cfgErr(e.message, no); }); };
    if (!c) return; c.autocomplete = 'off'; c.spellcheck = false; c.setAttribute('autocapitalize', 'off'); var net = function(){ return c.value.replace(/\s/g, ''); }; c.oninput = function(){ cfgErr(); si.disabled = net().length < 20; }; c.onkeydown = function(e){ if (e.key === 'Enter' && !si.disabled) { e.preventDefault(); si.click(); } };
    si.onclick = function(){ var k = net(); si.disabled = true; si.textContent = 'Comprovant…'; cfgErr(); var torna = function(m){ if (!si.isConnected) return; si.disabled = false; si.textContent = 'Activar-ho'; cfgErr(m, c.closest('.cf-g')); };
      evProva(k).then(function(m){ if (m) { torna(m); return; } return cfgDesa({ clauVols: k }, 'Activat').then(function(){ EV_ERR = ''; EV_FINS = 0; cfgPinta(); }, function(e){ torna(e.message); }); }); }; } };
/* una consulta de prova: diu què hi falla, o res si va bé */
function evProva(k){ if (!/^[\w-]{20,120}$/.test(k)) return Promise.resolve('Això no sembla una clau: són unes 50 lletres i números seguits.'); return evPregunta(k, 'VY1000', SV.avui()).then(function(r){ return r.st === 401 || r.st === 403 && !/subscri/i.test(r.t) ? 'La clau no és correcta. Torna-la a copiar sencera.' : r.st === 403 ? 'La clau és bona, però encara no has triat el pla Basic d’AeroDataBox.' : r.st === 429 && /quota/i.test(r.t) ? 'La clau és bona, però ja no li queden consultes aquest mes.' : r.st >= 500 ? 'AeroDataBox no respon. Torna-ho a provar d’aquí a una estona.' : ''; }, function(){ return 'No s’ha pogut comprovar. Mira que tinguis connexió i torna-ho a provar.'; }); }

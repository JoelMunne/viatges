/* =================== EL CANVI D'HORA ===================
   Les hores d'un trajecte són les de cada lloc: un vol que surt de Hanoi a les 10:25 i arriba a Bali a les 16:25 no dura 6 hores, en dura 5.
   Dels aeroports, la taula diu a quin fus són (els que van sempre a la mateixa hora comparteixen nom). De la resta de llocs, se sap per les coordenades (js/vendor/fusos.js, que només es baixa si cal). El canvi d'estiu i d'hivern ja el sap el navegador */
var FUS_T = 'Europe/Madrid AMSBEGBERMUCFRAHAMCGNDUSBRUBUDCPHLJUBCNGROREUMADVLCALCAGPSVQGRXBIOSCQPMIIBZMAHMLAOSLBGOPARNCEMRSLYSTLSBODPRGROMMILVCEFLRPSABLQTRNNAPBRIPMOCTACAGSTOTIAVIEWAWKRKZAGSPUDBVZRHGVA|Asia/Bangkok BKKCNXCEIHKTKBVUSMHANHPHVIIVDOVDHHDYURTUTPSGNDADHUICXRDLIVCAUIHBMVVCSYIAJKTSUBPQCSAIKTIKOSLPQVTEPKZTHD|Asia/Singapore HKGKULPENLGKJHBBKIKCHMFMDPSLOPLBJMNLCEBMPHPPSENITAGIAOUSUDVOSHABJSXIYCTUSINTPEPER|Europe/Athens LCAATHSKGJTRJMKHERRHOCFUOTPHELRIXSOFTLLVNO|Europe/London LPAACEFUESPCFNCDUBLISOPOFAOLONEDIMANTCI|Europe/Istanbul ZNZJRONBOAMMRUHJEDISTAYTASRTNRDOH|America/Bogota BOGMDECTGCUNUIOGYELIMCUZPTY|America/New_York NYCBOSWASPHLMIAORLATLYTOYMQ|Asia/Kolkata CMBDELBOMGOIBLRMAACCUCOKJAI|Asia/Tokyo SELPUSCJUTYOOSASPKFUKOKAHIJ|America/Sao_Paulo BUEIGRBRCSSAMVDUSHRIOSAO|Asia/Dubai DXBAUHMCTTBSEVNSEZMRU|America/Los_Angeles LASLAXSANSFOSEA|Africa/Casablanca RAKCMNFEZTNGAGA|America/Chicago CHIMSYDFWHOU|America/Puerto_Rico LPBPUJSJUSDQ|Africa/Cairo CAILXRHRG|America/Mexico_City SJOGUAMEX|Asia/Tashkent SKDTASMLE|Asia/Yangon RGNMDLNYU|Pacific/Auckland AKLCHCZQN|Atlantic/Reykjavik DSSREK|Africa/Johannesburg CPTJNB|Australia/Brisbane BNECNS|Australia/Sydney MELSYD|Pacific/Honolulu HNLPPT|Africa/Tunis TUN|America/Denver DEN|America/Havana HAV|America/Phoenix PHX|America/Santiago SCL|Asia/Beirut BEY|Asia/Dhaka DAC|Asia/Jerusalem TLV|Asia/Kathmandu KTM|Atlantic/Azores PDL|Atlantic/Cape_Verde RAI|Australia/Adelaide ADL|Pacific/Fiji NAN|America/Vancouver YVR';
var FUS_A = null, FUS_RELL = {}, FUS_XY = (function(){ try { return JSON.parse(localStorage.getItem('vw-fus') || '{}'); } catch (e) { return {}; } })(), FUS_CAL = {}, FUS_VE = null;

/* a quin fus és un lloc ('' si encara no se sap). ll: on és, si no és cap dels llocs del viatge (al formulari, el que s'acaba de triar) */
function fusDe(c, ll){ if (!c) return ''; if (!FUS_A) { FUS_A = {}; FUS_T.split('|').forEach(function(l){ var p = l.split(' '); for (var i = 0; i < p[1].length; i += 3) FUS_A[p[1].substr(i, 3)] = p[0]; }); }
  var k = codiVol(c); if (k && FUS_A[k]) return FUS_A[k];
  var L = ll || llocDe(c), G = !L && GEO[String(c).trim().toLowerCase()], x = L && L.lat != null ? [L.lat, L.lon] : G && G[0] || null; if (!x) return '';
  var q = x[0].toFixed(1) + ',' + x[1].toFixed(1); if (FUS_XY[q]) return FUS_XY[q]; if (!(q in FUS_CAL)) { FUS_CAL[q] = x; baixaFusos(); } return ''; }
/* els que falten: es baixa la taula de coordenades i, quan hi és, es torna a pintar */
function baixaFusos(){ if (FUS_VE) return; FUS_VE = new Promise(function(ok, ko){ if (window.tzlookup) { ok(); return; } var s = document.createElement('script'); s.src = 'js/vendor/fusos.js?v=' + VW_VERSIO; s.onload = ok; s.onerror = function(){ s.remove(); ko(); }; document.head.appendChild(s); })
    .then(function(){ var n = 0; Object.keys(FUS_CAL).forEach(function(q){ if (FUS_XY[q]) return; try { FUS_XY[q] = tzlookup(FUS_CAL[q][0], FUS_CAL[q][1]); n++; } catch (e) { } }); FUS_VE = null; if (!n) return; try { localStorage.setItem('vw-fus', JSON.stringify(FUS_XY)); } catch (e) { }
      if (FRM && $('#dur_f')) ['f', 't'].forEach(duraForm); else if (D && (TAB === 'cal' || TAB === 'iti') && !OBERT) pintar(); }, function(){ setTimeout(function(){ FUS_VE = null; }, 30000); }); }

/* minuts que aquell fus va avançat respecte a l'hora universal, el dia n (com dn) i a l'hora local m (en minuts) */
function desfas(z, n, m){ var f = FUS_RELL[z] || (FUS_RELL[z] = new Intl.DateTimeFormat('en-GB', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })), u = n * 864e5 + m * 6e4;
  var de = function(t){ var p = {}; f.formatToParts(new Date(t)).forEach(function(x){ p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - t; }; return de(u - de(u)) / 6e4; }
/* els minuts que van de quan se surt a quan s'arriba (null si no se sap; menys de zero, si alguna hora no quadra). D'un vol només se sap si se saben els dos fusos; per terra o per mar, si no se saben es dona per fet que és el mateix */
function minutsTram(l){ if (!l.h0 || !l.h1 || l.d0 == null) return null; var av = modeDe(l.t.tipus) === 'avio', a = hm(l.h0), b = hm(l.h1), d1 = l.d1 == null ? l.d0 : l.d1, z0 = fusDe(l.o, l.ll0), z1 = fusDe(l.de, l.ll1), dif = 0;
  if (z0 && z1 && z0 !== z1) { try { dif = desfas(z1, d1, b) - desfas(z0, l.d0, a); } catch (e) { if (av) return null; } } else if (av && !(z0 && z1)) return null;
  var m = (d1 - l.d0) * 1440 + b - a - dif; if (m <= 0 && d1 === l.d0 && !dn((l.torn ? l.t.tornada : l.t).dataArribada)) m += 1440;   // no s'ha dit quin dia arriba: és l'endemà
  l.canvi = dif; return m; }
/* quant dura un trajecte, en minuts (null si no se sap o no té sentit) */
function dura(l){ var m = minutsTram(l); return m != null && m >= 5 && m < (modeDe(l.t.tipus) === 'avio' ? 3300 : 20160) ? m : null; }
/* «17 h 05», «2 dies 4 h» */
function duraT(l){ var m = dura(l); return m == null ? '' : m < 2880 ? estonaT(m) : Math.floor(m / 1440) + ' dies' + (Math.round(m % 1440 / 60) ? ' ' + Math.round(m % 1440 / 60) + ' h' : ''); }
/* un vol sense cap escala apuntada: només es diu que és directe si el que dura quadra amb la distància (si no, és que no s'ha apuntat l'escala) */
function directe(l){ var m = dura(l), A = puntDe(l.o), B = puntDe(l.de); return !!(m && A && B && !escalesDe(l).length && m <= km(A, B) / 13 + 75); }
/* «Vol directe», «Vol amb 1 escala», «Tren» */
function nomTram(l){ var n = escalesDe(l).length, t = nomTipus(l.t.tipus); return modeDe(l.t.tipus) !== 'avio' ? t : n ? t + ' amb ' + (n === 1 ? '1 escala' : n + ' escales') : directe(l) ? t + ' directe' : t; }

/* ---------- al formulari, mentre s'escriuen les hores: quant dura (o l'avís, si arribaria abans de sortir) ---------- */
function duraForm(w){ var g = $('#' + w + '_horaArribada'), x; g = g && g.closest('.fg'); if (!g) return; var p = $('#dur_' + w); if (!p) { g.insertAdjacentHTML('afterend', '<p class="fdur" id="dur_' + w + '" aria-live="polite" hidden></p>'); p = $('#dur_' + w); }
  var a = $('#f_origen'), b = $('#f_desti'); if (w === 't') { x = a; a = val('t_origen') ? $('#t_origen') : b; b = val('t_desti') ? $('#t_desti') : x; }
  var LL = w === 'f' && TR_GRUP[grupT(val('f_tipus'))].ll, q0 = dn(val('f_dataSortida')), q1 = dn(val('f_dataArribada'));   // un lloguer: quants dies es té
  if (LL && (q1 > q0 || mateixLloc(a.value, b.value))) { p.classList.toggle('mal', q1 != null && q1 < q0); p.hidden = q0 == null || q1 == null || q1 === q0; if (!p.hidden) p.innerHTML = ico(q1 > q0 ? 'schedule' : 'warning') + '<span>' + (q1 > q0 ? (LL === 'la moto' ? 'La' : 'El') + ' tindreu <b>' + (q1 - q0 + 1) + ' dies</b>' : 'La devolució no pot ser abans de la recollida.') + '</span>'; return; }
  var l = { o: a.value.trim(), de: b.value.trim(), ll0: a._ll, ll1: b._ll, d0: dn(val(w + '_dataSortida')), h0: val(w + '_horaSortida'), d1: dn(val(w + '_dataArribada')), h1: val(w + '_horaArribada'), t: { tipus: val('f_tipus'), dataArribada: val(w + '_dataArribada') } }, m = minutsTram(l), t = m > 0 ? duraT(l) : '';
  p.classList.toggle('mal', m != null && m <= 0); p.hidden = m == null || m > 0 && !t; if (p.hidden) return;
  p.innerHTML = ico(m > 0 ? 'schedule' : 'warning') + '<span>' + (m > 0 ? 'Dura <b>' + esc(t) + '</b>' + (l.canvi ? ', comptant el canvi d’hora' : '') : 'Arribaria abans de sortir: repassa el dia i l’hora.') + '</span>'; }
document.addEventListener('input', function(e){ if (FRM && FRM.k === 'transports' && /^[ft]_(data|hora)(Sortida|Arribada)$|^[ft]_(origen|desti)$/.test(e.target.id || '')) ['f', 't'].forEach(duraForm); });
document.addEventListener('change', function(e){ if (FRM && FRM.k === 'transports' && /^[ft]_(data|hora)(Sortida|Arribada)$|^[ft]_(origen|desti)$|^f_(tipus|torn)$/.test(e.target.id || '')) setTimeout(function(){ if (FRM) ['f', 't'].forEach(duraForm); }, 0); });
var formulariDur = formulari;
formulari = function(k, o){ var r = formulariDur(k, o); if (k === 'transports' && FRM) ['f', 't'].forEach(duraForm); return r; };

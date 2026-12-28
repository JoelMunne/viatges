/* =================== OMPLIR EL FORMULARI AMB EL DOCUMENT ===================
   Es fa una foto (o es tria una captura o un PDF, o s'enganxa el text del correu) i els camps surten plens, per repassar-los. Val per a les reserves i per als tiquets.
   El document es llegeix aquí, al dispositiu: no s'envia enlloc. Del text en treu les dades llegir.js; el text d'una foto el llegeix ocr.js. Tots dos només es carreguen quan cal */
var OM = null;   // { nom, R: el que s'ha llegit, i: quin viatge, abans: { id: valor }, camps: els que s'han omplert, plens: els que encara no s'han tocat, fitxer, text, tiquet: és una despesa }
var FDG = null;   // la despesa que s'està escrivint: { posa(arxiu), treu(arxiu), lliure: encara no s'ha dit de quin tipus és }
var ICO_LLEGIR = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.500 8V6a2.500 2.500 0 0 1 2.500-2.500h2M16 3.500h2A2.500 2.500 0 0 1 20.500 6v2M20.500 16v2a2.500 2.500 0 0 1-2.500 2.500h-2M8 20.500H6A2.500 2.500 0 0 1 3.500 18v-2"/><path d="M8 9h8M8 12h8M8 15h4.500"/></svg>';
var ICO_CAM = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.500 7.500h3l1.600-2.400a1 1 0 0 1 .8-.4h4.200a1 1 0 0 1 .8.400l1.600 2.400h3A1.500 1.500 0 0 1 21 9v9a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18V9a1.500 1.500 0 0 1 1.500-1.500z"/><circle cx="12" cy="13" r="3.400"/></svg>';
function carregarLector(){ return window.LLEGIR ? Promise.resolve(LLEGIR) : new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = 'js/llegir.js?v=' + VW_VERSIO; s.onload = function(){ ok(window.LLEGIR); }; s.onerror = function(){ s.remove(); ko(errOmplir('Ara no es pot llegir. Mira que tinguis connexió i torna-ho a provar.')); }; document.head.appendChild(s); }); }

function carregarOcr(){ return window.OCR ? Promise.resolve(OCR) : new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = 'js/ocr.js?v=' + VW_VERSIO; s.onload = function(){ ok(window.OCR); }; s.onerror = function(){ s.remove(); ko(new Error('xarxa')); }; document.head.appendChild(s); }); }
/* el text d'un arxiu, sigui el que sigui: { T: el text llegit de diverses maneres, foto, titol, mes(): si és una foto, encara d'una altra } */
function textArxiu(f, avisa){ var foto = function(r){ var prim = r.prim || r; if (r.lletres < 12) throw errOmplir('No s’hi llegeix res. Prova-ho amb una foto més clara, de prop i amb prou llum.'); return { T: [r.files, r.seguit], foto: true, titol: r.titol, ocr: prim, mes: function(){ var t = $('#om_fs'); if (t) t.textContent = 'Un moment, ho repasso…'; return r.mes().then(function(y){ return [y.files, y.seguit]; }); } }; };
  if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(f.name)) return carregarOcr().then(function(o){ return o.llegeix(f, avisa); }).then(foto, function(e){ throw e && e.meu ? e : errOmplir(e && e.message === 'format' ? 'Aquest navegador no sap obrir aquesta foto. Fes-ne una captura de pantalla i prova-ho amb la captura.' : 'Ara no es pot llegir la foto. Mira que tinguis connexió i torna-ho a provar.'); });
  return textPdf(f).then(function(T){ if (T.join('').replace(/\s/g, '').length >= 25) return { T: T, titol: '' }; return carregarOcr().then(function(o){ return o.pdf(T.doc, avisa); }).then(foto); }); }   // un PDF escanejat: només hi ha la imatge

/* ---------- el text d'un PDF ----------
   De dues maneres: per files, tal com es veu a la pàgina, i en l'ordre que l'ha escrit qui ha fet el PDF. Segons la companyia, se n'entén millor l'una o l'altra */
function textPdf(f){ return Promise.all([carregarPdfJs(), f.arrayBuffer()]).then(function(x){ return x[0].getDocument({ data: new Uint8Array(x[1]) }).promise; }).then(function(doc){ var P = []; for (var i = 1; i <= Math.min(doc.numPages, 12); i++) P.push(doc.getPage(i).then(function(p){ return p.getTextContent(); }));
    return Promise.all(P).then(function(L){ var T = [L.map(filesPdf).join('\n\n'), L.map(seguitPdf).join('\n\n')]; T.doc = doc; return T; }); }); }
function filesPdf(c){ var F = [];
  c.items.filter(function(i){ return i.str.trim() && Math.abs(i.transform[1]) <= Math.abs(i.transform[0]); }).map(function(i){ return { s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.hypot(i.transform[2], i.transform[3]) || i.height || 10 }; }).sort(function(a, b){ return b.y - a.y || a.x - b.x; })
    .forEach(function(i){ var f = F.filter(function(q){ return Math.abs(q.y - i.y) < Math.min(q.h, i.h) * .45; }).pop(); if (f) f.L.push(i); else F.push({ y: i.y, h: i.h, L: [i] }); });
  return F.map(function(f){ var t = '', fi = null; f.L.sort(function(a, b){ return a.x - b.x; }).forEach(function(i){ var g = fi == null ? 0 : i.x - fi; t += (fi == null ? '' : g > i.h * 1.1 ? '   ' : g > i.h * .12 ? ' ' : '') + i.s; fi = i.x + i.w; }); return t; }).join('\n'); }
function seguitPdf(c){ var t = '', u = null; c.items.forEach(function(i){ var y = i.transform[5], h = Math.hypot(i.transform[2], i.transform[3]) || 10; if (u && i.str.trim()) { if (Math.abs(y - u.y) > h * .6) { if (!/\n$/.test(t)) t += '\n'; } else if (!/\s$/.test(t) && i.transform[4] - u.x > h * .12) t += i.transform[4] - u.x > h * 1.1 ? '   ' : ' '; } t += i.str; if (i.hasEOL) t += '\n'; if (i.str.trim()) u = { y: y, x: i.transform[4] + i.width }; }); return t; }
/* el text d'un correu copiat amb format: cada bloc i cada fila d'una taula, en una línia */
function textHtml(h){ var d = new DOMParser().parseFromString(h, 'text/html'); $$('style,script,head', d).forEach(function(x){ x.remove(); }); $$('br', d).forEach(function(x){ x.replaceWith('\n'); });
  $$('td,th', d).forEach(function(x){ x.append('   '); }); $$('p,div,tr,li,h1,h2,h3,h4,h5,h6,table', d).forEach(function(x){ x.append('\n'); x.prepend('\n'); }); return (d.body ? d.body.textContent : '').replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n'); }

/* ---------- la targeta del primer pas ---------- */
function capsaOmplir(){ var p = $('#modal .pas'); if (!p || (!FRM && !FDG)) return; if (FP && !FP.sh.isConnected) FP = null; p.insertAdjacentHTML('afterbegin', '<section class="om" id="om"></section>'); pintaOmplir(); }
var OM_AC = 'application/pdf,.pdf,image/*';
function pintaOmplir(x){ var c = $('#om'), g = !FRM; if (!c) return; x = x || {}; var P = FP && FP.P, on = P && (x.fet && !g && P[0].dataset.n === 'Tipus' ? P[1] : P[0]); if (on && c.parentNode !== on) on.insertBefore(c, on.firstChild);   // un cop omplert, l'avís va amb els camps
  if (x.llegint) { c.innerHTML = '<div class="om-l" role="status"><span class="om-v">' + (x.mini ? '<img src="' + esc(x.mini) + '" alt="">' : '<i aria-hidden="true">' + ico('description') + '</i>') + '<u></u></span><span class="om-tx"><b id="om_fase">Llegint' + (x.nom && !x.mini ? ' ' + esc(x.nom) : ' la foto') + '…</b><small id="om_fs">Es llegeix aquí, al teu dispositiu</small><span class="om-ba"><i id="om_ba"></i></span></span></div>'; return; }
  if (x.fet) { c.innerHTML = '<div class="om-r fet"><i class="om-ic" aria-hidden="true">' + ico(OM.fitxer ? 'check' : 'mail') + '</i><span><b>' + esc(OM.nom) + '</b><small>' + x.fet + '</small></span><button type="button" class="linkbtn" data-om="desfes">Desfer</button></div>' + (x.mes || ''); return; }
  c.innerHTML = '<div class="om-g' + (g ? ' om-1' : '') + '"><i class="om-ic" aria-hidden="true">' + ICO_LLEGIR + '</i><div class="om-tx"><b>' + (g ? 'Tens el tiquet?' : 'Tens la reserva?') + ' ' + infoBtn((g ? 'Fes una foto del tiquet (o tria una captura o el PDF) i surten posats l’import, la moneda, el dia i el lloc.' : 'Fes una foto de la reserva, tria una captura o el PDF, o enganxa el correu de confirmació, i els camps s’omplen sols.') + ' Després ho repasses i ho deses.<br><br>Es llegeix aquí, al teu dispositiu: no s’envia a ningú. El document queda adjunt, xifrat com la resta d’arxius.') + '</b><small>' + (g ? 'Fes-li una foto i s’omple sol' : 'Una foto, una captura, el PDF o el correu, i s’omple sola') + '</small></div>' +
    '<span class="om-bs"><label class="om-p">' + ICO_CAM + '<span>' + (g ? 'Foto' : 'Foto o arxiu') + '</span><input type="file" id="om_f" accept="' + OM_AC + '" aria-label="Triar la foto o l’arxiu"></label>' + (g ? '' : '<button type="button" class="om-q" data-om="correu" aria-expanded="' + !!x.correu + '">Enganxar el correu</button>') + '</span></div>' +
    (x.err ? '<p class="om-e" role="alert">' + esc(x.err) + '</p>' : '') + (x.correu ? '<div class="om-c"><textarea id="om_t" placeholder="Enganxa aquí el text del correu de la reserva" aria-label="Text del correu"></textarea><button type="button" class="btn pri" data-om="llegeix">Omplir</button></div>' : '') + (g ? '' : '<p class="om-o"><span>o a mà</span></p>'); }
/* com va: el primer cop s'ha de baixar el lector */
function fasesOmplir(f, x){ var t = $('#om_fase'), b = $('#om_ba'); if (!b) return; b.style.width = Math.round((f === 'baixa' ? .35 * x : .35 + .65 * x) * 100) + '%'; $('#om_fs').textContent = f === 'baixa' && x < .9 ? 'Preparant el lector (només el primer cop)' : 'Es llegeix aquí, al teu dispositiu'; }

/* ---------- llegir ---------- */
function errOmplir(t){ var e = new Error(t); e.meu = 1; return e; }
function contextOmplir(x){ var r = rang(); return { inici: r ? ds(r[0]) : '', final: r ? ds(r[1]) : '', llocs: ciutatsUsades(), avui: SV.avui(), foto: x && x.foto, titol: x && x.titol }; }
function anotaCamps(){ $$('.sheet input[id],.sheet select[id],.sheet textarea[id]').forEach(function(e){ if (e.type !== 'file') OM.abans[e.id] = e.type === 'checkbox' ? e.checked : e.value; }); }
/* què hi diu: una reserva (r), un tiquet (t) o el que sigui (es miren tots dos). Si és una foto i en surt poca cosa, es torna a llegir de l'altra manera i es posa tot junt */
var OM_RES = /booking|agoda|airbnb|hostelworld|expedia|trip\.com|reserva|reservation|confirmaci|check.?in|hu[eé]sped|\bguests?\b|boarding|\bflights?\b|\bvuelos?\b|itinerar|passenger|pasajer|passatger|e-?ticket/i;
function entenArxiu(L, d, que){ var C = contextOmplir(d), mira = function(){ return { d: d, r: que === 'tiquet' || !potEditar() ? { k: '' } : L.text(d.T, C), t: que === 'reserva' ? null : L.rebut(d.T, C) }; }, x = mira(); if (!d.mes) return Promise.resolve(x);
  var fluixa = !x.r.k || x.r.pt < (x.r.k === 'allotjaments' ? 36 : 28), cal = que === 'reserva' ? fluixa : que === 'tiquet' ? !x.t.preu || x.t.pt < 18 : fluixa && (!!x.r.k || x.t.pt < 20 || OM_RES.test(d.T[0])); if (!cal) return Promise.resolve(x);
  return d.mes().then(function(T){ d.T = d.T.concat(T); return mira(); }, function(){ return x; }); }
function llegeixReserva(font, nom, fitxer, ja){ if (!FRM) return; var frm = FRM, mini = fitxer && /^image\//.test(fitxer.type) ? URL.createObjectURL(fitxer) : ''; pintaOmplir({ llegint: 1, nom: fitxer ? nom : '', mini: mini });
  return Promise.all([carregarLector(), font(), CIES.carrega().catch(function(){})]).then(function(x){ if (x[1].T.join('').replace(/\s/g, '').length < 25) throw errOmplir('Falta el text de la reserva.'); return ja ? { r: ja, d: x[1] } : entenArxiu(x[0], x[1], 'reserva'); }).then(function(x){ if (FRM !== frm) return;
    var R = x.r, tot = x.d.T.join(''); if (!R.k) throw errOmplir('No hi he trobat cap reserva. ' + (fitxer ? 'Prova-ho enganxant el correu.' : 'Prova-ho amb una captura o el PDF, o copia el correu sencer.'));
    /* és un allotjament i s'havia obert un transport (o al revés): s'obre el formulari que toca */
    var canvi = R.k !== FRM.k; if (canvi) { if (FRM.o.pla || FRM.o.id) throw errOmplir(R.k === 'allotjaments' ? 'Això és la reserva d’un allotjament.' : 'Això és un bitllet de transport.'); formulari(R.k, null); }
    OM = { nom: fitxer ? nom : 'Llegit del correu', R: R, i: 0, abans: {}, camps: {}, plens: {}, fitxer: fitxer || null, canvi: canvi, text: tot, ocr: x.d.ocr }; anotaCamps(); ompleReserva();
    if (FP && FP.i === 0) vaPas(1);
  }).catch(function(e){ if (FRM && $('#om')) pintaOmplir({ err: e && e.meu ? e.message : fitxer ? 'No s’ha pogut obrir aquest arxiu. Prova-ho enganxant el correu.' : 'No s’ha pogut llegir. Torna-ho a provar.', correu: !fitxer || !e || !e.meu || /enganxant/.test(e.message) }); }).then(function(){ if (mini) URL.revokeObjectURL(mini); }); }
/* un tiquet: l'import, la moneda, el dia, el lloc i, si no s'havia dit, de quin tipus és */
function llegeixTiquet(font, nom, fitxer, ja){ if (!FDG) return; var fd = FDG, mini = /^image\//.test(fitxer.type) ? URL.createObjectURL(fitxer) : ''; pintaOmplir({ llegint: 1, nom: nom, mini: mini });
  return Promise.all([carregarLector(), font()]).then(function(x){ return ja ? { t: ja } : entenArxiu(x[0], x[1], 'tiquet'); }).then(function(x){ if (FDG !== fd) return; var R = x.t; fd.posa(fitxer);   // encara que no se n'entengui res, el tiquet queda adjunt
      if (!R.preu && !R.data && !R.nom) throw errOmplir('No n’he pogut treure res, però el tiquet queda adjunt. Prova-ho amb una foto més clara.');
      OM = { nom: nom, R: R, i: 0, abans: {}, camps: {}, plens: {}, fitxer: fitxer, tiquet: 1 }; anotaCamps(); ompleTiquet(); })
    .catch(function(e){ if (FDG === fd && $('#om')) pintaOmplir({ err: e && e.meu ? e.message : 'No s’ha pogut obrir aquest arxiu.' }); }).then(function(){ if (mini) URL.revokeObjectURL(mini); }); }
function ompleTiquet(){ var R = OM.R, D1 = []; OM.plens = {}; if (R.sub && FDG.lliure && R.sub !== val('g_cat')) posaCamp('g_cat', '=' + R.sub, ['input', 'change']);
  if (R.moneda && R.moneda !== val('g_mon')) posaCamp('g_mon', R.moneda, ['change']); if (posaCamp('g_q', R.preu ? ambCentims(R.preu) : '', ['input'])) D1.push('l’import'); if (posaCamp('g_data', R.data)) D1.push('el dia'); if (!$('#g_hora') || $('#g_hora').closest('label').hidden) { } else posaCamp('g_hora', R.hora);
  if (posaCamp('g_conc', R.nom)) D1.push('el lloc'); marcaPlens(); pintaOmplir({ fet: D1.length ? 'He omplert ' + iY(D1) + '. Repassa-ho i segueix.' + (R.preu ? '' : ' L’import no s’hi llegeix bé: posa’l tu.') : 'No s’hi llegeix bé: omple-ho tu. El tiquet queda adjunt.' }); if (window.datesBuides) datesBuides($('.sheet')); guarneix(); }

/* els viatges d'un bitllet: si n'hi ha un que és la tornada d'un altre, van junts */
function trajectesLlegits(R){ var V = R.V || [], out = [], usats = {}, ini = function(v){ return v.L[0]; }, fi = function(v){ return v.L[v.L.length - 1]; }, eq = function(a, b){ return !!a && LLEGIR.clau(a) === LLEGIR.clau(b); };
  V.forEach(function(v, i){ if (usats[i]) return; var j = -1; V.some(function(w, k){ if (k <= i || usats[k] || !eq(ini(w).de, fi(v).a) || !eq(fi(w).a, ini(v).de)) return false; j = k; return true; });
    if (j < 0 && V.length === 2 && i === 0 && eq(fi(V[1]).a, ini(v).de)) j = 1;   // s'hi entra per un lloc i se'n torna des d'un altre
    if (j >= 0) usats[j] = 1; out.push({ a: v, t: j >= 0 ? V[j] : null }); }); return out; }
/* el nom que ja fa servir el viatge per a aquest lloc («Bali Island» per a DPS), o el que s'ha llegit */
function nomLlegit(nom, codi){ if (!nom) return ''; var U = ciutatsUsades(), k = LLEGIR.clau(nom), x = U.filter(function(c){ return LLEGIR.clau(c) === k; })[0]; if (x) return x;
  var T = {}; llista('transports').forEach(function(t){ [t.origen, t.desti].forEach(function(c){ if (c) T[c] = 1; }); }); var cv = codiVol(nom); x = cv && Object.keys(T).filter(function(c){ return codiVol(c) === cv; })[0]; if (x) return x;
  x = U.filter(function(c){ return LLEGIR.clau(nomCurt(c)) === k; })[0]; return x || nom; }

/* ---------- posar-ho als camps ---------- */
function posaCamp(id, v, ev){ var e = $('#' + id); if (!e || v == null || v === '' || v === false) return false; OM.camps[id] = 1;
  if (e.type === 'checkbox') e.checked = !!v; else if (e.tagName === 'SELECT') { var o = Array.prototype.filter.call(e.options, function(x){ return v.charAt(0) === '=' ? x.value === v.slice(1) : LLEGIR.clau(x.textContent).indexOf(LLEGIR.clau(v)) === 0; })[0]; if (!o) return false; if (e.value === o.value) return false; e.value = o.value; } else e.value = v;
  (ev || ['change']).forEach(function(t){ e.dispatchEvent(new Event(t, { bubbles: true })); }); if (e.tagName !== 'SELECT') OM.plens[id] = 1; return true; }
/* on és: si el viatge ja ho sap, allò; si no, es deixa buscat perquè en desar quedi al mapa */
function posaLloc(id, nom, codi){ var n = nomLlegit(nom, codi); if (!posaCamp(id, n)) return; var e = $('#' + id); e._aer = codi || ''; e._ll = llocDe(n); e._res = null; if (!e._ll) cercaLloc(n, null, function(R){ e._res = R; }).then(function(R){ if (LLEGIR.clau(e.value) === LLEGIR.clau(n)) e._res = R; }, function(){}); }
var OM_TIPUS = [[/hostel|hostal|backpack|capsule|alberg|albergue/i, 'Hostal'], [/homestay/i, 'Homestay'], [/resort|bungalow/i, 'Resort'], [/villa|casa|house|cottage|chalet/i, 'Casa'], [/apart|loft|studio|estudi|condo|suites? residence/i, 'Apartament'], [/camping|glamping|c[aà]mping/i, 'Càmping'], [/./, 'Hotel']];
function ompleReserva(){ var R = OM.R, k = R.k, mes = ''; OM.plens = {};
  /* qui hi va: només si al document hi surten els noms de part del grup */
  var hi = passatgers(OM.text); if (hi.length > 1 && hi.length < membres().length && !OM.hi) { llegirReserves(); OM.gent = JSON.parse(JSON.stringify(FRM.o.reserves[0].estats)); membres().forEach(function(m){ FRM.o.reserves[0].estats[m] = hi.indexOf(m) >= 0 ? 'pendent' : 'no'; }); OM.hi = hi; pintarReserves(); }
  if (k === 'transports') { var J = trajectesLlegits(R), j = J[OM.i], a = j && j.a.L, t = j && j.t && j.t.L, un = function(L, c){ var s = []; L.forEach(function(x){ if (x[c] && s.indexOf(x[c]) < 0) s.push(x[c]); }); return s.join(' + '); };
    posaCamp('f_tipus', R.tipus || 'Vol', ['input', 'change']);
    if (a) { var z = a[a.length - 1], x0 = a[0]; posaLloc('f_origen', x0.de, x0.c0); posaLloc('f_desti', z.a, z.c1); posaCamp('f_companyia', un(a.concat(t || []), 'cia')); posaCamp('f_num', modeDe(val('f_tipus')) === 'avio' ? x0.num : un(a, 'num'));
      posaCamp('f_dataSortida', x0.d0); posaCamp('f_horaSortida', x0.h0); posaCamp('f_dataArribada', z.d1); posaCamp('f_horaArribada', z.h1); posaEscales('f', a);
      if (t) { var y = t[t.length - 1], y0 = t[0]; posaCamp('f_torn', true); posaCamp('t_dataSortida', y0.d0); posaCamp('t_horaSortida', y0.h0); posaCamp('t_dataArribada', y.d1); posaCamp('t_horaArribada', y.h1); posaCamp('t_num', modeDe(val('f_tipus')) === 'avio' ? y0.num : un(t, 'num')); posaEscales('t', t); if ($('#t_origen')) { $('#t_origen')._aer = y0.c0 || ''; $('#t_desti')._aer = y.c1 || ''; }
        if (LLEGIR.clau(y0.de) !== LLEGIR.clau(z.a)) posaLloc('t_origen', y0.de, y0.c0); if (LLEGIR.clau(y.a) !== LLEGIR.clau(x0.de)) posaLloc('t_desti', y.a, y.c1); } }
    if (J.length > 1) mes = '<div class="om-v"><small>Hi ha ' + J.length + ' trajectes. Quin vols afegir?</small><div>' + J.map(function(v, i){ var L = v.a.L; return '<button type="button" class="chipbtn" data-omv="' + i + '" aria-pressed="' + (i === OM.i) + '">' + esc(nomCurt(nomLlegit(L[0].de, L[0].c0)) + ' → ' + nomCurt(nomLlegit(L[L.length - 1].a, L[L.length - 1].c1))) + (L[0].d0 ? ' <small>' + curtDia(dn(L[0].d0)) + '</small>' : '') + '</button>'; }).join('') + '</div></div>';
    if (modeDe(val('f_tipus')) !== 'avio') { var q = CIES.delText(OM.text); if (q.nom && !val('f_companyia')) posaCamp('f_companyia', q.nom); if (q.ag && !R.plataforma) posaCamp('f_plataforma', q.ag.n); }   // trens, busos i vaixells: la companyia i on s'ha comprat
    posaCamp('f_equipatge', R.equipatge);
    if (!OM.mesA) OM.mesA = JSON.parse(JSON.stringify(llegeixMes())); posaMes(R.mes).forEach(function(id){ OM.camps[id] = OM.plens[id] = 1; });   // els seients, el moll, a quina hora cal ser-hi…
  } else { var h = R.nom || ''; posaCamp('f_tipus', OM_TIPUS.filter(function(x){ return x[0].test(h) || x[1] === 'Casa' && R.plataforma === 'Airbnb'; })[0][1], ['input', 'change']); posaCamp('f_nom', h); posaLloc('f_ciutat', R.ciutat);
    if (posaCamp('f_adreca', R.adreca, [])) { var ad = $('#f_adreca'); ad._ll = R.gps ? { lat: R.gps.lat, lon: R.gps.lon, nom: h || R.ciutat } : null; }
    posaCamp('f_entrada', R.entrada); posaCamp('f_sortida', R.sortida); posaCamp('f_telefon', R.telefon); posaCamp('f_habitacions', R.habitacions); posaCamp('f_esmorzar', R.esmorzar); posaCamp('r0_pin', R.pin); }
  posaCamp('r0_localitzador', R.localitzador); posaCamp('f_plataforma', R.plataforma); posaCamp('f_cancelFins', R.cancelFins);
  /* el preu: si és en una altra moneda, es passa a la del viatge al canvi d'avui (i es diu, perquè el banc en pot cobrar una mica més) */
  if (R.preu && !(OM.i > 0)) { var base = monedaBase(), or = eur2(R.preu) + ' ' + R.moneda;
    if (R.moneda === base) posaCamp('r0_preu', ambCentims(R.preu), ['input']);
    else { if (k === 'allotjaments') posaCamp('f_monedaLocal', or); var om = OM; OM.canviant = true; canvisWeb().then(function(M){ if (OM !== om || !$('#om')) return; var v = M[R.moneda] ? Math.round(R.preu / M[R.moneda] * 100) / 100 : 0; if (!v) throw 0; posaCamp('r0_preu', ambCentims(v), ['input']); marcaPlens(); OM.canviat = or; diuOmplir(mes); }).catch(function(){ if (OM !== om || !$('#om')) return; OM.sensecanvi = or; diuOmplir(mes); }); } }
  if (OM.fitxer && FRM.nous.indexOf(OM.fitxer) < 0) { FRM.nous.push(OM.fitxer); pintarFitxers(); } if (OM.fitxer) miraBitllet(OM.fitxer, OM.ocr);
  OM.repe = jaHiEs(R, k); marcaPlens(); diuOmplir(mes); FRM.quant(); if (window.datesBuides) datesBuides($('.sheet')); guarneix(); }
function posaEscales(w, L){ if (!ESC_F) return; if (!OM.esc) OM.esc = {}; if (!(w in OM.esc)) OM.esc[w] = ESC_F[w]; ESC_F[w] = L.slice(1).map(function(x, i){ return { c: nomLlegit(x.de, x.c0), k: x.c0 || '', h0: L[i].h1, h1: x.h0, num: x.num || '', _ll: llocDe(nomLlegit(x.de, x.c0)) }; }); pintaEscales(w); $$('#esc_' + w + ' input').forEach(function(e){ OM.plens[e.id] = 1; }); }
function marcaPlens(){ $$('.sheet .om-ple').forEach(function(e){ e.classList.remove('om-ple'); }); Object.keys(OM ? OM.plens : {}).forEach(function(id){ var e = $('#' + id); if (e) e.classList.add('om-ple'); }); var d = $('.fdet'), n = d ? $$('input,select,textarea', d).filter(function(e){ return e.type === 'checkbox' ? e.checked : e.value.trim(); }).length : 0; if (!d) return;
  var em = d.querySelector('summary em'); if (!em && n) { em = document.createElement('em'); d.querySelector('summary').insertBefore(em, d.querySelector('summary .chv')); } if (em) { if (n) em.textContent = n + (n === 1 ? ' omplert' : ' omplerts'); else em.remove(); } }
function diuOmplir(mes){ var n = Object.keys(OM.camps).length + $$('.esc:not([hidden]) .om-ple').length, t = 'He omplert ' + (n === 1 ? '1 camp' : n + ' camps') + '. Repassa’ls i desa.';
  if (OM.canvi) t = (OM.R.k === 'allotjaments' ? 'És un allotjament. ' : 'És un transport. ') + t;
  if (OM.canviat) t += ' El preu són ' + esc(OM.canviat) + ' al canvi d’avui.'; if (OM.sensecanvi) t += ' El preu són ' + esc(OM.sensecanvi) + ': posa’l en ' + esc(opc('moneda')) + '.';
  if (OM.hi) t += ' Hi surten ' + esc(iY(OM.hi)) + '.'; if (OM.repe) t += ' <b class="om-re">Compte: ' + esc(OM.repe) + ' ja hi és.</b>'; pintaOmplir({ fet: t, mes: mes }); }
/* els noms del grup que surten al document (cal que hi parli de passatgers o d'hostes) */
function passatgers(t){ if (!/passenger|pasajer|passatger|travell?er|viajer|viatger|guest|hu[eé]sped|hoste/i.test(t)) return []; var q = ' ' + LLEGIR.clau(t).replace(/[^a-z0-9]+/g, ' ') + ' '; return membres().filter(function(m){ return q.indexOf(' ' + LLEGIR.clau(m).replace(/[^a-z0-9]+/g, ' ') + ' ') >= 0; }); }
/* la mateixa reserva ja apuntada: mateix localitzador, o el mateix trajecte el mateix dia, o el mateix lloc els mateixos dies */
function jaHiEs(R, k){ var x = llista(k).filter(function(o){ if (o.pla || o.id === FRM.o.id) return false; if (R.localitzador && (o.reserves || []).some(function(r){ return r.localitzador && LLEGIR.clau(r.localitzador) === LLEGIR.clau(R.localitzador); })) return true;
    if (k === 'allotjaments') return R.entrada === o.entrada && LLEGIR.clau(R.nom) === LLEGIR.clau(o.nom); var L = ((trajectesLlegits(R)[OM.i] || {}).a || {}).L; return !!L && L[0].d0 === o.dataSortida && L[0].h0 && L[0].h0 === o.horaSortida; })[0]; return x ? titolItem(k, x) : ''; }
function desfesOmplir(){ if (!OM) return; if (OM.tiquet) { desfesTiquet(); return; } if (FRM && FRM.k === 'transports') posaAer(FRM.o.aer, (FRM.o.tornada || {}).aer); var A = OM.abans, C = Object.keys(OM.camps); [['f_dataSortida', 'f_dataArribada'], ['f_entrada', 'f_sortida'], ['f_torn', 't_dataSortida']].forEach(function(p){ if (OM.camps[p[0]] && !OM.camps[p[1]]) C.push(p[1]); });
  if (OM.gent) { llegirReserves(); FRM.o.reserves[0].estats = OM.gent; pintarReserves(); }
  C.forEach(function(id){ var e = $('#' + id); if (!e || !(id in A)) return; if (e.type === 'checkbox') e.checked = A[id]; else e.value = A[id]; if ('_ll' in e) { e._ll = null; e._res = null; } (e.type === 'date' ? [] : ['input', 'change']).forEach(function(t){ e.dispatchEvent(new Event(t, { bubbles: true })); }); });
  C.forEach(function(id){ var e = $('#' + id); if (e && id in A && e.type !== 'checkbox') e.value = A[id]; });   // un camp en pot haver tocat un altre
  if (OM.esc && ESC_F) Object.keys(OM.esc).forEach(function(w){ ESC_F[w] = OM.esc[w]; pintaEscales(w); });
  if (OM.mesA) { FRM.mes = OM.mesA; $('#mes_f')._t = null; pintaMes(); }
  if (OM.fitxer) { FRM.nous = FRM.nous.filter(function(f){ return f !== OM.fitxer; }); treuBitllet(OM.fitxer); if (FRM.mirats) FRM.mirats = []; pintarFitxers(); } OM = null; marcaPlens(); pintaOmplir(); FRM.quant(); if (window.datesBuides) datesBuides($('.sheet')); if (FP && FP.nou) vaPas(0); }
function desfesTiquet(){ var A = OM.abans, C = Object.keys(OM.camps); ['g_cat', 'g_mon'].concat(C).forEach(function(id){ var e = $('#' + id); if (!e || !(id in A) || e.value === A[id]) return; e.value = A[id]; (e.type === 'date' ? [] : ['input', 'change']).forEach(function(t){ e.dispatchEvent(new Event(t, { bubbles: true })); }); }); if ($('#g_q')) { $('#g_q').value = A.g_q; $('#g_q').dispatchEvent(new Event('input', { bubbles: true })); } if (FDG) FDG.treu(OM.fitxer); OM = null; marcaPlens(); pintaOmplir(); if (window.datesBuides) datesBuides($('.sheet')); guarneix(); }

/* ---------- clics, enganxar i arrossegar ---------- */
function triaPdf(f){ if (!f) return; if (f.size > 15 * 1024 * 1024) { pintaOmplir({ err: 'L’arxiu és massa gran (màxim 15 MB).' }); return; } if (!llegible(f)) { pintaOmplir({ err: 'Ha de ser una foto, una captura o un PDF.' }); return; } var font = function(){ return textArxiu(f, fasesOmplir); }; if (FRM) llegeixReserva(font, f.name, f); else llegeixTiquet(font, f.name, f); }
function llegible(f){ return /pdf$/i.test(f.type || f.name) || /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name); }
document.addEventListener('change', function(e){ if (e.target.id === 'om_f') triaPdf(e.target.files && e.target.files[0]); else if (e.target.id === 'escan_f') { var f = e.target.files && e.target.files[0]; if (f) escaneja(f); e.target.value = ''; } });

/* ---------- «Escanejar», al menú d'afegir ----------
   Sense dir abans què és: es llegeix i s'obre el formulari que toca (una reserva o una despesa), ja omplert */
function escaneja(f){ tancarFab(); obrirFull('Escanejar', '<section class="esc-s"><div id="om" class="om"></div></section>', ''); var sh = $('#modal .sheet'); sh.classList.add('escan'); OM = null; var mini = /^image\//.test(f.type) ? URL.createObjectURL(f) : '', viu = function(){ return $('#modal .sheet') === sh; };
  var malament = function(t){ if (!viu()) return; $('#om').innerHTML = '<p class="om-e" role="alert">' + esc(t) + '</p><div class="om-bs"><label class="om-p">' + ICO_CAM + '<span>Provar-ne una altra</span><input type="file" id="escan_f" accept="' + OM_AC + '"></label><button type="button" class="om-q" data-new="dia:' + esc(subsG()[0].sub) + '">Apuntar-ho a mà</button></div>'; };
  if (f.size > 15 * 1024 * 1024 || !llegible(f)) { malament(llegible(f) ? 'L’arxiu és massa gran (màxim 15 MB).' : 'Ha de ser una foto, una captura o un PDF.'); return; } pintaOmplir({ llegint: 1, nom: f.name, mini: mini });
  Promise.all([carregarLector(), textArxiu(f, fasesOmplir)]).then(function(x){ return entenArxiu(x[0], x[1], ''); }).then(function(x){ if (!viu()) return; var r = x.r, t = x.t, font = function(){ return Promise.resolve(x.d); };
      if (r.k && (r.pt >= 24 || !t.preu)) { formulari(r.k, null); return llegeixReserva(font, f.name, f, r); }
      if (!t.preu && !t.nom) { malament('No hi he trobat ni cap reserva ni cap import. Prova-ho amb una foto més clara, de prop i amb prou llum.'); return; }
      formDespesa(null, null, t.sub); FDG.lliure = true; return llegeixTiquet(font, f.name, f, t); })
    .catch(function(e){ malament(e && e.meu ? e.message : 'No s’ha pogut obrir aquest arxiu.'); }).then(function(){ if (mini) URL.revokeObjectURL(mini); }); }
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-om],[data-omv]'); if (!b || (!FRM && !FDG)) return; var d = b.dataset;
  if (d.omv) { OM.i = +d.omv; OM.repe = ''; ompleReserva(); }
  else if (d.om === 'correu') { var ob = !$('#om_t'); pintaOmplir({ correu: ob }); if (ob) $('#om_t').focus(); }
  else if (d.om === 'llegeix') { var t = $('#om_t').value; if (t.trim()) llegeixReserva(function(){ return Promise.resolve({ T: [t] }); }); else $('#om_t').focus(); }
  else if (d.om === 'desfes') desfesOmplir(); });
document.addEventListener('paste', function(e){ var b = e.clipboardData; if (!b || !$('#om') || (!FRM && !FDG)) return; var f = b.files && b.files[0], tx = (b.getData('text/plain') || '').trim(); if (f && !tx && llegible(f) && !(OM && OM.fitxer)) { e.preventDefault(); triaPdf(f); return; }   // una captura copiada, en qualsevol lloc del formulari. Si també porta text (l'Excel i el Word hi posen totes dues coses), s'enganxa el text
  if (e.target.id !== 'om_t') return; var h = b.getData('text/html'), t = b.getData('text/plain'); if ((t || '').trim().length > 60) { e.preventDefault(); llegeixReserva(function(){ return Promise.resolve({ T: [t].concat(h ? [textHtml(h)] : []) }); }); } });
/* en escriure en un camp omplert sol, deixa d'estar marcat */
document.addEventListener('input', function(e){ if (e.isTrusted && OM && OM.plens[e.target.id]) { delete OM.plens[e.target.id]; e.target.classList.remove('om-ple'); } });
var pintarReservesOmp = pintarReserves; pintarReserves = function(){ pintarReservesOmp.apply(this, arguments); if (OM) marcaPlens(); };
/* a l'ordinador, el PDF també es pot deixar anar a sobre del formulari (abans, el navegador se n'anava de la pàgina per obrir-lo) */
['dragover', 'drop'].forEach(function(t){ document.addEventListener(t, function(e){ var sh = e.target.closest && e.target.closest('.sheet'), F = e.dataTransfer; if (!sh || !F || Array.prototype.indexOf.call(F.types || [], 'Files') < 0) return; e.preventDefault(); if (t === 'dragover') { F.dropEffect = 'copy'; sh.classList.add('sobre'); return; }
    sh.classList.remove('sobre'); var f = F.files[0], arx = e.target.closest('.drop'); if (!f) return; if ($('#om') && !(OM && OM.fitxer) && llegible(f) && !arx) { triaPdf(f); return; } var inp = (arx && arx.querySelector('input[type=file]')) || $('#f_files') || $('#g_file') || sh.querySelector('.drop input[type=file]'); if (inp) { inp.files = F.files; inp.dispatchEvent(new Event('change', { bubbles: true })); } }); });
document.addEventListener('dragleave', function(e){ if (!e.relatedTarget || !(e.relatedTarget.closest && e.relatedTarget.closest('.sheet'))) $$('.sheet.sobre').forEach(function(x){ x.classList.remove('sobre'); }); });

/* només en una reserva nova (o en un «per reservar» que ja s'ha reservat): en una que ja hi és, no s'hi ha de canviar res sense voler */
var formulariOmp = formulari;
formulari = function(k, o){ FDG = null; var r = formulariOmp(k, o); OM = null; if (FRM && (k === 'transports' || k === 'allotjaments') && (!FRM.o.id || FRM.o.pla)) capsaOmplir(); return r; };
var tancarOmp = tancar; tancar = function(){ if (!SALTA_TANCAR) { FDG = null; OM = null; } tancarOmp.apply(this, arguments); };

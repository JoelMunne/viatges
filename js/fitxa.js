/* =================== UNA RESERVA, SOLA ===================
   Al calendari i a l'itinerari, en tocar un bitllet, un allotjament o una activitat s'obre només aquella reserva, amb tot el que se'n sap (al calendari, en tocar el dia, el pla del dia).
   Què s'hi ha de posar ho diuen les files de l'itinerari (filaTram, filaHotel, filaPla…); aquí es munta en una finestra */
var FILA_NUA = false, filaItiAbans = filaIti;
filaIti = function(f){ return FILA_NUA ? f : filaItiAbans(f); };
function filaNua(fn){ FILA_NUA = true; try { return fn(); } finally { FILA_NUA = false; } }

/* de quina reserva és una fitxa de l'itinerari («c-T-abc», «c-A-x»…): { o: la reserva, f: el que hi va, tit, sota, foto: el lloc, tira }. La foto de dalt es busca a cobertes.js */
function reservaDe(id){ var ll = function(k){ return function(o){ return cardId(k, o.id) === id; }; }, dia = function(n){ return n == null ? '' : fdM(n); }, x;
  /* un cotxe o una moto de lloguer (també si s'ha tocat un dels trajectes que s'hi fan) */
  if ((x = lloguers().filter(function(t){ return id === cardId('T', t.id) || id.indexOf(cardId('T', t.id) + '-l') === 0; })[0])) { var R = diesLloguer(x), pun = function(n, h, c, t){ return '<span class="bv-l"><b>' + fdC(n) + '</b><small>' + punts([h || t, c ? nomCurt(c) : '']) + '</small></span>'; };
    return { o: x, k: 'T', f: filaNua(function(){ return filaLloguer(x, false, -1); }), tit: nomTipus(x.tipus), sota: x.companyia || x.origen || '', foto: x.origen, tira: '<span class="bv"><span class="bv-r">' + pun(R[0], x.horaSortida, x.origen, 'Recollida') + '<span class="bv-m"><i aria-hidden="true">' + icTram({ t: x }) + '</i><small>' + plural(R[1] - R[0] + 1, 'dia', 'dies') + '</small></span>' + pun(R[1], x.horaArribada, x.desti || x.origen, 'Devolució') + '</span></span>' }; }
  if ((x = trams().filter(function(l){ return idTram(l) === id; })[0])) { var tp = nomTipus(x.t.tipus); if (/^altres?$/i.test(tp)) tp = 'Trajecte';
    return { o: x.t, k: 'T', l: x, num: x.num, torn: x.torn, f: filaNua(function(){ return filaTram(x, -1); }), tit: tp + ' a ' + nomCurt(x.de || '?'), sota: dia(x.d0), foto: x.de, tira: bitlletTram(x, punts([x.t.companyia, x.num, x.d1 > x.d0 ? 'nit a bord' : ''].map(function(y){ return y ? esc(y) : ''; }), true) || ' ') }; }
  if ((x = llista('allotjaments').filter(ll('A'))[0])) { var e = dn(x.entrada), s = dn(x.sortida), costat = function(n, t, h){ return '<span class="bv-l"><b>' + (n == null ? '?' : fdC(n)) + '</b><small>' + t + '</small>' + (h ? '<small class="bv-h">' + h + '</small>' : '') + '</span>'; };
    return { o: x, k: 'A', f: filaNua(function(){ return filaHotel(x, null, -1); }), tit: x.nom || 'Allotjament', sota: x.ciutat || '', foto: x.ciutat, tira: '<span class="bv"><span class="bv-r">' + costat(e, 'Entrada', x.horaEntrada && 'des de les ' + esc(x.horaEntrada)) + '<span class="bv-m"><i aria-hidden="true">' + icE(x.pla ? '🌙' : aIcon(x.tipus)) + '</i>' + (e != null && s > e ? '<small>' + nitsT(s - e) + '</small>' : '') + '</span>' + costat(s, 'Sortida', x.horaSortida && 'fins a les ' + esc(x.horaSortida)) + '</span></span>' }; }
  x = llista('activitats').filter(ll('X'))[0] || plansDesp().filter(ll('G'))[0]; if (!x) return null; var d = dn(x.data);
  return { o: x.desp || x, k: x.desp ? 'G' : 'X', f: filaNua(function(){ return filaPla(x, x.ciutat || '', -1); }), tit: x.nom || 'Activitat', sota: [dia(d), x.hora && !x.pla ? x.horaFi ? 'de ' + x.hora + ' a ' + x.horaFi : 'a les ' + x.hora : ''].filter(Boolean).join(', '), foto: x.ciutat || llocDelDia(d), tira: '' }; }
/* el temps que hi farà mentre s'hi dorm: en tocar-lo, tota la informació */
function xipParada(a){ var n = dn(a.entrada), p = n == null ? null : rutaIti().filter(function(x){ return x.t === 'parada' && x.nits && n >= x.de && n < x.a; })[0], w = p && tempsDe(p); return p ? '<em class="rv-tm" tabindex="0" role="button" data-cw="' + p.i + '"' + (w ? '>' + xipTemps(w) : ' hidden>') + '</em>' : ''; }
function llocDelDia(n){ var h = n == null ? null : hotelNit(n); return h ? h.ciutat : ''; }
/* el que costa, si ja se sap */
function preuReserva(r){ if (r.f && r.o.pla) return ''; var g = r.k === 'G', t = g ? +r.o.eur || 0 : totalItem(r.o), p = g ? (r.o.entre || []).length > 1 ? t / r.o.entre.length : 0 : perPers(r.o); return t > .004 ? fet('Preu', eur(t) + (p > .004 && t - p > .01 ? ', ' + eur(p) + ' per persona' : '')) : ''; }
/* el logo de Google Maps surt allà on, en tocar-ho, s'obre Google Maps. El serveix Google mateix; si no es pot baixar, hi torna el dibuix de sempre */
var GM_NO = false;
function icoGM(no){ return GM_NO ? gmDibuix(no) : '<img class="lgm" src="https://www.gstatic.com/images/branding/productlogos/maps_2025/v1/web-64dp/logo_maps_2025_color_2x_web_64dp.png" alt="" width="18" height="18" decoding="async" referrerpolicy="no-referrer"' + (no ? ' data-no="' + no + '"' : '') + '>'; }
function gmDibuix(no){ return no === 'ones' ? ICO_ONES : no === 'anar' ? ICO_ANAR : no ? ico(no) : ''; }
document.addEventListener('error', function(e){ var i = e.target; if (!i || !i.classList || !i.classList.contains('lgm')) return; if (navigator.onLine !== false) GM_NO = true; i.outerHTML = gmDibuix(i.dataset.no); }, true);
/* on és. Per obrir el nostre mapa, la icona és un tros de mapa amb el punt */
var ICO_ONES = '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#DDEBDD" d="M0 0h40v40H0z"/><path fill="#B4DAF0" d="M0 29.500c6.500-3.600 12.500-1 18.500 2.600S32 36.600 40 32v8H0z"/><path fill="none" stroke="#fff" stroke-width="3.400" d="M-2 13.500 42 4.500M10 -2l7 44M42 20 14 24"/><ellipse cx="20" cy="32.300" rx="5" ry="1.600" fill="#1B2640" opacity=".24"/><path fill="#DB3A45" stroke="#fff" stroke-width="1.700" stroke-linejoin="round" d="M20 32.200s-9-7.800-9-14.600a9 9 0 0 1 18 0c0 6.800-9 14.600-9 14.600z"/><circle cx="20" cy="17.400" r="3.400" fill="#fff"/></svg>';
function filaOnEs(r){ var o = r.o, c = nomCurt(o.ciutat || ''), q = '', t = ''; if (o.pla) return '';
  if (r.k === 'A' && (o.adreca || o.nom)) { q = [o.nom, o.adreca || c].filter(Boolean).join(', '); t = o.adreca || 'Com arribar-hi'; }
  else if (r.k === 'X' && o.puntTrobada) { t = o.puntTrobada; q = t + (c && pla(t).indexOf(pla(c)) < 0 ? ', ' + c : ''); }
  return q ? '<a class="fr-on" target="_blank" rel="noopener" title="Obrir-ho a Google Maps" href="' + mapaUrl(q) + '"><i aria-hidden="true">' + icoGM('ones') + '</i><span>' + esc(t) + '</span>' + ICO_FORA + '</a>' : ''; }
/* I = els identificadors. Gairebé sempre n'és un; si un bitllet del calendari ajunta el bus i el vaixell, o hi ha dos allotjaments la mateixa nit, hi surten tots dos */
function obreReserva(I){ var R = I.map(reservaDe).filter(Boolean); if (!R.length) return false; var sol = R.length === 1, a = R[0], z = R[R.length - 1], ed = function(r){ return !potEditar() && r.k !== 'G' ? '' : r.o.pla ? '' : (r.k === 'G' ? 'data-desp="' + esc(r.o.id) + '"' : 'data-obre="' + r.k + ':' + esc(r.o.id) + '"'); };
  var tit = sol ? a.tit : a.k === 'T' ? nomCurt((trams().filter(function(l){ return idTram(l) === I[0]; })[0] || {}).o || '') + ' → ' + nomCurt(z.foto || '') : a.k === 'A' ? 'Dos allotjaments' : a.tit;
  var cos = R.map(function(r){ var f = r.f, arx = (r.o.pla || r.k === 'T' ? String(f.acc || '').replace(/<button class="chipbtn" data-obre="[^>]*aria-label="Editar[^<]*<\/button>/, '') : ''), fets = (f.fets || '') + preuReserva(r);
    return '<div class="fr-1">' + (sol ? '' : '<h3>' + esc(r.tit) + '</h3>') + (r.k === 'X' && r.o.pla && f.sub ? '<p class="fr-n">' + f.sub + '</p>' : '') + (r.tira ? '<div class="fr-t m-' + (r.k === 'T' ? modeDe(r.o.tipus) : 'x') + '">' + r.tira + '</div>' : '') + fitxersRes(r) + (r.k === 'T' ? seguirVol(r.l, true) : '') + filaOnEs(r) + (r.k === 'A' ? hwHtml(r.o, true) : '') + (f.peu ? '<div class="fr-p">' + f.peu + '</div>' : '') + (fets ? '<div class="facts">' + fets + '</div>' : '') + filaCancelar(r) + (arx || !sol && ed(r) ? '<div class="peu-p">' + arx + (sol || !ed(r) ? '' : '<button type="button" class="chipbtn" ' + ed(r) + '>Editar</button>') + '</div>' : '') + '</div>'; }).join('');
  obrirFull(tit, '<section class="fr">' + cos + '</section>', (TAB === 'iti' ? '' : '<button type="button" class="btn sec" data-anar="' + esc(I[0]) + '">Veure a l’itinerari</button>') + (sol && ed(a) ? '<button type="button" class="btn pri" ' + ed(a) + '>Editar</button>' : ''));
  var sh = $('.sheet'), s = document.createElement('p'); sh.classList.add('resv'); s.className = 'll-s'; s.innerHTML = '<span>' + esc(sol ? a.sota : a.k === 'A' ? a.foto || '' : a.sota) + '</span>' + (a.k === 'A' ? xipParada(a.o) : ''); posaCoberta(sh, a, s);
  if (a.k === 'A') hwOmple(sh); $$('.fr-ax', sh).forEach(ajustaArxius); var F = [].concat.apply([], R.map(function(r){ return r.o.arxius || []; })); if (F.length) setTimeout(function(){ if (sh.isConnected) preparaFitxers(F); }, 350); return true; }
/* del vol d'anada al de tornada, sense sortir-ne. I de la fitxa a una altra pestanya: primer es tanca */
document.addEventListener('click', function(e){ var v = e.target.closest && e.target.closest('.sheet.resv .vlink[data-anar]'); if (v) { e.stopPropagation(); obreReserva([v.dataset.anar]); return; }
  if (e.target.closest && e.target.closest('.sheet.resv [data-anar],.sheet.resv [data-anarres],.sheet.resv [data-andesp],.sheet.resv [data-anartab],.sheet.resv [data-sol]')) tancar(); }, true);

/* ---------- què s'ha tocat, al calendari o a l'itinerari ---------- */
/* a la franja d'un lloc hi pot haver més d'un allotjament: la nit que hi ha sota el dit diu quin és */
function nitTocada(b, x){ var s = b.closest('.ca-s'), R = s.getBoundingClientRect(), w = +s.dataset.cs; return Math.floor((x - R.left) / R.width * 7 + w - .5); }
document.addEventListener('click', function(e){ if (TAB === 'iti' && D && e.target.closest) { var fl = e.target.closest('.rv-cap[data-cres],.av-x[data-cres]'); if (fl) { obreReserva([fl.dataset.cres]); return; } } if (TAB !== 'cal' || !D || !e.target.closest) return; var t = e.target.closest('[data-cres],[data-cp]'), I = [], n; if (!t || !t.closest('.ca-s,.cdr')) return;
  if (t.dataset.cres) I = t.dataset.cres.split('|');
  else { var p = rutaIti().filter(function(x){ return x.t === 'parada' && String(x.i) === t.dataset.cp; })[0]; if (!p) return; n = Math.max(p.de, Math.min(p.a - 1, nitTocada(t, e.clientX))); I = llista('allotjaments').filter(function(a){ return dn(a.entrada) <= n && n < dn(a.sortida); }).map(function(a){ return cardId('A', a.id); }); }
  if (I.length && obreReserva(I)) { e.stopPropagation(); return; } if (n != null) obreDia(n); });

/* =================== EL MAPA, AMB L'ITINERARI DE CADA LLOC ===================
   Tocant una parada, a sota de les fotos hi surt tot el que hi ha en aquell lloc, per ordre: com s'hi arriba, on es dorm, què s'hi fa i com se'n surt.
   Tocant un trajecte, les fotos són d'on es va i, a sota del bitllet, el que hi ha un cop allà. Cada fila obre la seva reserva, sense deixar el mapa */
function filaMf(o){ return '<button type="button" class="mi-f ' + o.cl + '" ' + (o.at || 'data-mi="' + esc(o.id) + '"') + '>' + o.img + '<span class="mi-t"><b>' + esc(o.t) + '</b>' + (o.s ? '<small>' + o.s + '</small>' : '') + '</span>' + CHEV + '</button>'; }
function diaMf(n, h){ return n == null ? '' : DW[(wd(n) + 6) % 7][0] + ' ' + curtDia(n) + (h ? ', ' + h : ''); }
/* la foto de la reserva; mentre no se sap, el seu dibuix (la busca cobertes.js) */
function fotoMf(ref, f, ic){ return '<span class="mi-i"><span class="ho-f' + (f ? ' ve' : '') + '" data-ho="' + esc(ref) + '" aria-hidden="true">' + (f ? imgHotel(f) : '') + '<i>' + ic + '</i></span></span>'; }
function dibuixMf(h, cl){ return '<span class="mi-i ' + (cl || '') + '" aria-hidden="true"><i class="rv-ic">' + h + '</i></span>'; }
/* x: la parada, com surt a l'itinerari · A i S: els trajectes que hi arriben i els que en surten · rang: només el que toca (per al trajecte que hi porta) */
function filesMf(x, A, S){ var L = [], posa = function(n, m, h){ L.push([n == null ? 1e9 : n, m, h]); }, per = function(o){ return o.pla ? '<em class="mf-fa">Per reservar</em>' : ''; };
  var tram = function(l, arriba){ var n = arriba ? l.d1 : l.d0, h = arriba ? l.h1 : l.h0; posa(n, h ? hm(h) : arriba ? 0 : 1439, filaMf({ id: idTram(l), cl: 'tr', img: dibuixMf(icTram(l)), t: arriba ? 'Arribeu ' + deN(nomCurt(l.o)) : 'Marxeu cap a ' + nomCurt(l.de), s: punts([diaMf(n, h), [nomTipus(l.t.tipus), l.num].filter(Boolean).join(' ')]) + per(l.t) })); };
  A.forEach(function(l){ tram(l, true); }); S.forEach(function(l){ tram(l, false); });
  (x ? x.H : []).forEach(function(o){ var e = dn(o.entrada), s = dn(o.sortida), ar = A.filter(function(l){ return l.d1 === e && l.h1; })[0]; posa(e, ar ? hm(ar.h1) + .5 : 1, filaMf({ id: cardId('A', o.id), cl: 'ho', img: fotoMf(o.id, o.pla ? null : fotoHotel(o), icE(aIcon(o.tipus))), t: o.nom || 'Allotjament', s: punts([rangCurt(e, s), e != null && s != null ? nitsT(s - e) : '']) + per(o) })); });
  (x && x.B || []).forEach(function(b){ posa(b.de, 2, filaMf({ cl: 'fa', at: cercaLlit(x.c, b.de, b.a), img: dibuixMf(ico('bedtime')), t: nitsT(b.a - b.de) + ' sense allotjament', s: rangCurt(b.de, b.a) })); });
  (x ? x.X : []).forEach(function(o){ var n = dn(o.data), g = o.desp, nom = o.nom || 'Activitat', f;
    if (o.llog) { posa(n, hm(o.hora), filaMf({ id: cardId('T', o.id), cl: 'tr', img: dibuixMf(icTram({ t: o.llog })), t: o.fi ? 'Tornar ' + elVehicle(o.llog) : nomTipus(o.llog.tipus), s: diaMf(n, o.fi ? o.llog.horaArribada : o.llog.horaSortida) })); return; }
    f = o.pla ? o.foto && /^https:\/\/[\w.-]+\.wikimedia\.org\//.test(o.foto.u || '') ? { u: fotoPetita(o.foto) } : null : fotoReserva(resPetita(g ? 'G' : 'X', o.id));
    posa(n, o.hora ? hm(o.hora) : 720, filaMf({ id: cardId(g ? 'G' : 'X', o.id), cl: 'ac', img: fotoMf((g ? 'G:' : 'X:') + o.id, f, icE(icActiv(nom))), t: nom, s: diaMf(n, horesAct(o)) + (o.pla ? '<em class="mf-fa">Per reservar</em>' : '') })); });
  return L.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; }).map(function(y){ return y[2]; }).join(''); }
/* quan hi sou i, si se sap, quin temps hi sol fer */
function quanMf(x, nits, nom){ var w = x && x.nits && tempsDe(x), q = esc(rangCurt(x.de, x.a)); return '<p class="mi-q"><b>' + (nom ? esc(nom) : q) + '</b>' + (nits || nom ? '<span>' + [nom ? q : '', nits ? nitsT(nits) : ''].filter(Boolean).join(', ') + '</span>' : '') + (w ? '<em class="rv-tm">' + xipTemps(w) + '</em>' : '') + '</p>'; }
/* una estada sencera: la capçalera amb els dies i les files. Si s'hi passa dues vegades, n'hi ha dues */
function estadaMf(x, A, S, ara, nom){ var F = filesMf(x, A, S); return !F && !x ? '' : '<section class="mi' + (ara ? ' ara' : '') + '">' + (x ? quanMf(x, x.nits, nom) : '') + F + '</section>'; }
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('.mfit [data-mi]'); if (b && D) { e.stopPropagation(); obreReserva([b.dataset.mi]); } });

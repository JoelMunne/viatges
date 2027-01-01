/* =================== DIES POC REALISTES ===================
   Mira si el que hi ha reservat es pot fer de debò: una activitat massa a prop d'un vol que arriba, un ferri que no s'agafa a temps, dues coses lluny l'una de l'altra, arribar a l'hotel de matinada, marxar abans que obri la recepció, o anar a un lloc que a aquella hora és tancat.
   Hi ha dues menes d'avís, i es veuen a part (js/perfer.js):
     · greu: no quadra segur, perquè surt de les hores i els llocs entrats (dues activitats alhora, una activitat lluny d'on sou)
     · est: una recomanació. Surt d'un càlcul aproximat (distàncies, el que s'acostuma a trigar a un aeroport) o d'un horari d'OpenStreetMap, i pot ser que no es compleixi
   S'afegeix a la revisió de sempre (avRevisa, a avui.js) */
function rzU(c, d, m, per){ var z = fusDe(c || '') || per || ''; if (!z) return null; try { return d * 1440 + m - desfas(z, d, m); } catch (e) { return null; } }
function rzPunt(o){ return o && o.lat != null && isFinite(o.lat) && isFinite(o.lon) ? [+o.lat, +o.lon] : tsPunt(o && o.ciutat || ''); }
/* quants minuts cal per anar d'un lloc a un altre. Dins la mateixa ciutat, si no se sap on són, no se'n diu res (0) */
function rzMou(a, b, cc){ if (!a || !b) return 0; var d = km(a, b) * 1.3; return d < 1.5 ? 0 : 15 + d / (TS_LENT.test(cc || '') ? 25 : d < 20 ? 27 : 60) * 60; }
function rzHora(m){ m = ((Math.round(m / 15) * 15) % 1440 + 1440) % 1440; return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); }
/* el que es triga a sortir d'un aeroport i amb quina antelació cal ser-hi */
function rzSurt(l){ return modeDe(l.t.tipus) !== 'avio' ? 15 : paisDe(l.o) && paisDe(l.o) === paisDe(l.de) ? 45 : 75; }
function rzAbans(l){ var m = modeDe(l.t.tipus); return m === 'avio' ? paisDe(l.o) && paisDe(l.o) === paisDe(l.de) ? 75 : 120 : m === 'vaixell' ? 40 : 20; }
function rzNom(l){ return elNom(l.t.tipus) + ' de les ' + l.h0; }
function rzMira(){ var L = [], T = trams().filter(function(l){ return !l.llog && !l.t.pla && l.d0 != null; }), H = llista('allotjaments').filter(function(a){ return !a.pla && dn(a.entrada) != null && dn(a.sortida) > dn(a.entrada); });
  var posa = function(d, t, s, id, greu){ L.push({ d: d, t: t, s: s, id: id, greu: !!greu, est: !greu }); }, on = function(c){ return tsPunt(c || ''); };
  /* les activitats amb hora, amb el temps universal de quan comencen i s'acaben (aprox: no se sap quan s'acaba) */
  var A = llista('activitats').filter(function(x){ return x.hora && dn(x.data) != null; }).map(function(x){ var d = dn(x.data), m = hm(x.hora), u = rzU(x.ciutat, d, m); if (u == null) return null; var f = x.horaFi ? (hm(x.horaFi) - m + 1440) % 1440 : 0; return { o: x, d: d, u: u, f: u + (f || 90), fix: !!f, p: rzPunt(x), id: cardId('X', x.id), nom: x.nom || 'Activitat', cc: paisDe(x.ciutat || '') }; }).filter(Boolean).sort(function(a, b){ return a.u - b.u; });
  var V = T.map(function(l){ var q = quanVa(l); return q ? { l: l, u0: l.h0 ? q[0] : null, u1: l.h1 ? q[1] : null, id: idTram(l) } : null; }).filter(Boolean);

  V.forEach(function(v){ var l = v.l, cc = paisDe(l.de || '') || '';
    if (v.u1 != null) {
      /* en arribar: una activitat massa a prop */
      var a = A.filter(function(x){ return x.u >= v.u1 && x.u - v.u1 < 420 && junts(x.o, l.t); })[0]; if (a && (!a.p || !on(l.de) || km(a.p, on(l.de)) < 150)) { var g = a.u - v.u1, cal = rzSurt(l) + Math.max(20, rzMou(on(l.de), a.p, cc)); if (g < cal) posa(a.d, 'Poc temps en arribar', a.nom + ' · ' + (g < 1 ? 'just quan arribeu' : estonaT(Math.round(g)) + ' després d’arribar') + ' · en calen unes ' + rzQuant(cal), a.id); }
      /* en arribar: el transport següent. Entre dos vols ja es mira a part */
      var s = V.filter(function(x){ return x !== v && x.u0 != null && x.u0 >= v.u1 && x.u0 - v.u1 < 420 && junts(x.l.t, l.t); }).sort(function(x, y){ return x.u0 - y.u0; })[0];
      if (s && !(modeDe(l.t.tipus) === 'avio' && modeDe(s.l.t.tipus) === 'avio') && (!on(l.de) || !on(s.l.o) || km(on(l.de), on(s.l.o)) < 150)) { var g2 = s.u0 - v.u1, cal2 = rzSurt(l) + rzMou(on(l.de), on(s.l.o), cc) + rzAbans(s.l); if (g2 < cal2) posa(s.l.d0, 'Enllaç molt just', rzMaj(rzNom(s.l)) + ' · ' + estonaT(Math.round(g2)) + ' després d’arribar a ' + nomCurt(l.de) + ' · en calen unes ' + rzQuant(cal2), s.id); } }
    /* abans de marxar: una activitat que s'acaba massa tard */
    if (v.u0 != null) { var b = A.filter(function(x){ return x.u < v.u0 && v.u0 - x.u < 600 && junts(x.o, l.t); }).pop(); if (b && (!b.p || !on(l.o) || km(b.p, on(l.o)) < 150)) { var g3 = v.u0 - b.f, cal3 = rzAbans(l) + rzMou(b.p, on(l.o), paisDe(l.o || '') || ''); if (!(b.fix && g3 < 0) && g3 < cal3) posa(b.d, 'Poc temps abans de marxar', b.nom + ' · ' + rzNom(l) + ' · caldria acabar cap a les ' + rzHora(hm(l.h0) - cal3), b.id); } } });

  /* dues activitats seguides */
  A.forEach(function(a, i){ var b = A.slice(i + 1).filter(function(x){ return junts(x.o, a.o); })[0]; if (!b || b.u - a.u > 720) return; if (a.fix && b.u < a.f - 5) { posa(b.d, 'Dues activitats alhora', a.nom + ' · ' + b.nom, b.id, true); return; }
    if (V.some(function(v){ return v.u0 != null && v.u0 > a.u && v.u0 < b.u && junts(v.l.t, b.o); })) return; var cal = rzMou(a.p, b.p, b.cc), g = b.u - a.f; if (cal && g < cal) posa(b.d, 'Poc temps entre dues activitats', a.nom + ' → ' + b.nom + ' · ' + (g < 1 ? 'sense marge' : estonaT(Math.round(g))) + ' · en calen unes ' + rzQuant(cal), b.id); });

  /* una activitat lluny d'on sou aquell dia */
  A.forEach(function(a){ if (!a.p) return; var P = H.filter(function(h){ return dn(h.entrada) <= a.d && a.d <= dn(h.sortida) && junts(h, a.o); }).map(function(h){ return h.ciutat; }), hi = P.length; T.forEach(function(l){ if (l.d0 - 1 <= a.d && a.d <= l.d1 + 1 && junts(l.t, a.o)) P.push(l.o, l.de); }); if (!hi || P.some(function(c){ return !on(c); })) return; if (Math.min.apply(null, P.map(function(c){ return km(on(c), a.p); })) > 150) posa(a.d, 'Activitat lluny d’on sou', a.nom + ' · ' + nomCurt(a.o.ciutat || '') + ' · aquell dia sou a ' + nomCurt(P[0]), a.id, true); });

  /* a l'hotel: arribar-hi de nit o de matinada, i marxar-ne abans que hi hagi ningú */
  H.forEach(function(h){ var e = dn(h.entrada), s = dn(h.sortida), id = cardId('A', h.id), p = on(h.ciutat), nom = h.nom || 'Allotjament', cc = paisDe(h.ciutat || '') || '', nit = /24 ?h|24 hores|24-hour|recepci[oó]n? 24|late check|entrada tard|de nit confirmad|autocheck|self.?check/i.test([h.notes, h.horaEntrada].join(' ')); if (!p) return;
    var ar = V.filter(function(v){ return v.u1 != null && (v.l.d1 === e || v.l.d1 === e + 1 && hm(v.l.h1) < 720) && junts(v.l.t, h) && on(v.l.de) && km(on(v.l.de), p) < 90; }).sort(function(a, b){ return a.u1 - b.u1; }).pop();
    if (ar && !nit) { var l = ar.l, m = hm(l.h1) + rzSurt(l) + Math.max(15, rzMou(on(l.de), p, cc)); if (l.d1 === e && hm(l.h1) < 480) posa(e, 'Arribeu abans de l’entrada', nom + ' · hi sereu cap a les ' + rzHora(m) + ' · ' + (h.horaEntrada ? 's’hi entra a les ' + h.horaEntrada : 'pregunteu si hi podeu entrar'), id); else if (l.d1 === e + 1 || m >= 1380) posa(e, 'Arribeu de nit', nom + ' · hi sereu cap a les ' + rzHora(m) + ' · confirmeu que us obriran', id); }
    var su = V.filter(function(v){ return v.u0 != null && v.l.d0 === s && junts(v.l.t, h) && on(v.l.o) && km(on(v.l.o), p) < 90; }).sort(function(a, b){ return a.u0 - b.u0; })[0];
    if (su) { var m2 = hm(su.l.h0) - rzAbans(su.l) - Math.max(15, rzMou(p, on(su.l.o), cc)); if (m2 < 390) posa(s, 'Sortida abans de la recepció', nom + ' · marxareu ' + (m2 < 0 ? 'la nit abans, ' : '') + 'cap a les ' + rzHora(m2) + (m2 < 0 ? ' · aviseu l’hotel' : ' · aviseu el dia abans'), id); } });

  /* a aquella hora és tancat, segons OpenStreetMap */
  A.forEach(function(a){ var q = HO[rzClau(a.o)]; if (!q || !q.h) return; var x = rzObert(q.h, (a.d + 4) % 7, hm(a.o.hora)); if (x && !x.ob) posa(a.d, 'Pot ser que sigui tancat', a.nom + ' · ' + a.o.hora + ' · ' + (x.t ? 'obre de ' + x.t : 'aquell dia no obre'), a.id); });
  return L; }
function rzMaj(t){ return t.charAt(0).toUpperCase() + t.slice(1); }
function rzQuant(m){ m = Math.ceil(m / 15) * 15; return m < 120 ? Math.round(m) + ' min' : (Math.round(m / 30) / 2).toLocaleString('ca-ES') + ' h'; }
var avRevisaRz = avRevisa; avRevisa = function(){ var L = avRevisaRz(), M; try { M = rzMira(); } catch (e) { M = []; if (window.console) console.info('dies realistes:', e && e.message); }
  M.forEach(function(x){ if (L.some(function(y){ return y.id === x.id && y.d === x.d && y.greu; })) return; x.key = JSON.stringify([x.d, x.t, x.s, x.id]).split('').reduce(function(k, c){ return Math.imul(k ^ c.charCodeAt(0), 16777619) >>> 0; }, 2166136261); L.push(x); });
  return L.sort(function(a, b){ return Number(!!b.greu) - Number(!!a.greu) || a.d - b.d; }); };

/* ---------- els horaris dels llocs (OpenStreetMap) ---------- */
/* d'un horari com «Mo-Fr 09:00-17:00; Sa 10:00-14:00; Su off»: a aquella hora és obert? { ob, t: les hores d'aquell dia } o null si no s'entén. dia: 0 = diumenge */
function rzObert(h, dia, m){ h = String(h || '').trim(); if (/^24\/7$/.test(h)) return { ob: true, t: '' }; if (!h || /sun(rise|set)|dawn|dusk|week|easter|"|\|\||\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\[/i.test(h)) return null;
  var D = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], R = null, mal = false; h.replace(/(\d\d:\d\d\+?|off|closed)\s*,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\b)/g, '$1; ').split(';').forEach(function(r){ r = r.trim(); if (!r) return; var x = /^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)(?:\s?-\s?(?:Mo|Tu|We|Th|Fr|Sa|Su))?[\s,]*)*):?\s*(.*)$/.exec(r), q = x[1].trim(), t = x[2].trim(), hi = !q;
    q.split(',').forEach(function(y){ var z = /^\s*(..)(?:\s?-\s?(..))?\s*$/.exec(y); if (!z) return; var a = D.indexOf(z[1]), b = z[2] ? D.indexOf(z[2]) : a; if (a < 0) return; if (a <= b ? a <= dia && dia <= b : dia >= a || dia <= b) hi = true; }); if (!hi) return;
    if (/^(off|closed)$/i.test(t)) { R = []; return; } var T = t.split(',').map(function(y){ var z = /^\s*(\d?\d):(\d\d)(?:\s?[-–]\s?(\d?\d):(\d\d))?(\+)?\s*$/.exec(y); return z ? [+z[1] * 60 + +z[2], z[3] ? +z[3] * 60 + +z[4] : 1440, !!z[5]] : null; }); if (!T.length || T.some(function(y){ return !y; })) { mal = true; return; } R = T; });
  if (mal || !R) return mal ? null : { ob: false, t: '' }; var F = function(x){ x = x % 1440; return Math.floor(x / 60) + ':' + ('0' + x % 60).slice(-2); };
  return { ob: R.some(function(x){ var f = x[1] <= x[0] ? x[1] + 1440 : x[1]; return x[2] && m >= x[0] || m >= x[0] - 15 && m < f - 10; }), t: R.map(function(x){ return F(x[0]) + ' a ' + F(x[1]); }).join(' i de ') }; }
var HO = (function(){ try { return JSON.parse(localStorage.getItem('vw-ho') || '{}') || {}; } catch (e) { return {}; } })(), HO_VA = false;
function rzClau(o){ return pla(o.nom) + '|' + pla(nomCurt(o.ciutat || '')); }
/* es busca un cop cada dos mesos, d'un en un, i només si el lloc que surt es diu igual i és a la mateixa ciutat */
function rzHoraris(){ if (HO_VA || navigator.onLine === false || (navigator.connection || {}).saveData) return; var av = dn(SV.avui()), F = llista('activitats').filter(function(o){ var x = HO[rzClau(o)]; return o.hora && o.nom && o.ciutat && dn(o.data) >= av && tsPunt(o.ciutat) && !(x && Date.now() - x.t < 60 * 864e5); }).slice(0, 12); if (!F.length) return; HO_VA = true; var nou = false;
  F.reduce(function(z, o){ return z.then(function(){ return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&extratags=1&limit=4&q=' + encodeURIComponent(o.nom + ', ' + nomCurt(o.ciutat))).then(function(r){ if (!r.ok) throw new Error('osm ' + r.status); return r.json(); }).then(function(J){ var W = function(t){ return pla(t).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function(w){ return w.length > 2; }); }, a = W(o.nom), x = [].concat(J || []).filter(function(y){ if (!y || !(y.extratags || {}).opening_hours || km([+y.lat, +y.lon], tsPunt(o.ciutat)) > 60) return false; var b = W(y.name || String(y.display_name || '').split(',')[0]), c = b.filter(function(w){ return a.indexOf(w) >= 0; }).length; return b.length && c >= Math.ceil(Math.min(a.length, b.length) * .7) && c; })[0];
      HO[rzClau(o)] = { t: Date.now(), h: x ? String(x.extratags.opening_hours).slice(0, 200) : '' }; if (x) nou = true; return new Promise(function(ok){ setTimeout(ok, 1300); }); }); }); }, Promise.resolve()).catch(function(){ }).then(function(){ HO_VA = false; try { localStorage.setItem('vw-ho', JSON.stringify(HO)); } catch (e) { } if (nou && TAB === 'din' && D && !OBERT) refaTj('fa', true); }); }
var pintarRz = pintar; pintar = function(){ pintarRz.apply(this, arguments); if (TAB === 'din' && D) setTimeout(function(){ if (TAB === 'din' && D) rzHoraris(); }, 3500); };

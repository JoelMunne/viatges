/* =================== QUÈ FER ===================
   Coses per veure i per fer a cada lloc del viatge, o a qualsevol altre.
   Els llocs, on són i què val entrar-hi surten de la guia Wikivoyage i de la Viquipèdia: gratuïtes, sense registre i fetes per viatgers.
   Una IA gratuïta en tria les millors per al grup i les explica. Tria de la llista que se li dona; si la guia en porta poques en pot proposar d'altres, però només surten si es troben de debò a la Viquipèdia o al mapa.
   Els preus són els que diu la guia, passats a la moneda del viatge: la IA no se'ls pot inventar.
   S'hi envia el lloc, les dates, quants sou i el que us ve de gust: cap nom ni cap reserva. El que es tria queda a l'itinerari com un pla, sense cap import. */
var FER = {}, FER_S = [], FERQ = null, GUIA_C = {};   // les respostes de cada lloc i gust · les triades per afegir · el que s'està mirant · el que diu la guia de cada lloc

/* icona, nom i color de cada mena de cosa */
var FER_T = { natura: ['🌿', 'Natura', '#DFF1E4', '#2C7A4B'], platja: ['🏖️', 'Platja', '#DDF1F5', '#0F7C8D'], temple: ['🛕', 'Temple', '#FBE7D3', '#A65A12'], museu: ['🏛️', 'Museu', '#E6EAF3', '#3F5684'], monument: ['📸', 'Monument', '#F3E9DA', '#84601E'], barri: ['🏘️', 'Passejada', '#F7E6E0', '#A3472C'], mirador: ['🌇', 'Mirador', '#FCE9D2', '#B0600C'], mercat: ['🛍️', 'Mercat', '#FDE6EE', '#B83263'],
  menjar: ['🍜', 'Menjar', '#FDEBD0', '#A5600A'], nit: ['🍹', 'De nit', '#EAE3F8', '#6A45B8'], esport: ['🏄', 'Aventura', '#DAEEF3', '#14708A'], espectacle: ['🎭', 'Espectacle', '#F1E1F4', '#86379A'], parc: ['🎡', 'Parc', '#E4F0DA', '#4F7A26'], altres: ['📍', 'Visita', '#E9EEF1', '#4B5E70'] };
var FER_G = [['', '✨', 'De tot'], ['natura', '🌿', 'Natura'], ['cultura', '🛕', 'Cultura'], ['menjar', '🍜', 'Menjar'], ['nit', '🍹', 'De nit'], ['aventura', '🏄', 'Aventura'], ['gratis', '🙌', 'Gratis']];

/* ---------- la guia: què hi ha a cada lloc ---------- */
var WV = 'en.wikivoyage.org', WV_Q = 'prop=revisions%7Ccoordinates&rvprop=content&rvslots=main&colimit=50';
function wikiQ(web, q){ return fetch('https://' + web + '/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&' + q).then(function(r){ if (!r.ok) throw new Error('guia ' + r.status); return r.json(); }).then(function(j){ return j.query || {}; }); }
function wikiText(p){ try { return p.revisions[0].slots.main.content || ''; } catch (e) { return ''; } }
/* un text de la guia, sense marques */
function wikiNet(t){ return String(t || '').replace(/<ref[\s\S]*?(<\/ref>|\/>)/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\{\{\s*([A-Z]{3})\s*\|\s*([^|{}]+)[^{}]*\}\}/g, '$2 $1')
  .replace(/\{\{\s*(convert|km|mi|m)\s*\|\s*([^|{}]+)(\|\s*([a-z]+))?[^{}]*\}\}/gi, function(z, a, n, b, u){ return n + ' ' + (u || (a.toLowerCase() === 'convert' ? '' : a)); }).replace(/\{\{[^{}]*\}\}/g, '').replace(/\{\{[^{}]*\}\}/g, '')
  .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+\s+([^\]]*)\]/g, '$1').replace(/\[https?:\S+\]/g, '').replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
function wikiSeccions(w){ var S = {}, re = /^==\s*([^=].*?)\s*==\s*$/gm, m, ab = null, i0 = 0; while ((m = re.exec(w))) { if (ab) S[ab] = (S[ab] || '') + w.slice(i0, m.index); ab = m[1].toLowerCase(); i0 = re.lastIndex; } if (ab) S[ab] = (S[ab] || '') + w.slice(i0); return S; }
/* les fitxes d'un apartat: {{see|name=…|lat=…|price=…|content=…}} */
function wikiFitxes(w, k0, on){ var L = [], re = /\{\{\s*(see|do|eat|drink|listing|marker)\s*[|\n]/gi, m;
  while ((m = re.exec(w))) { var i = m.index, d = 0, j = i; for (; j < w.length; j++) { var s = w.substr(j, 2); if (s === '{{') { d++; j++; } else if (s === '}}') { d--; j++; if (!d) break; } }
    var t = w.slice(i + 2, j - 1), o = {}, prof = 0, cur = '', P = []; for (var q = 0; q < t.length; q++) { var a = t.substr(q, 2); if (a === '{{' || a === '[[') { prof++; cur += a; q++; } else if (a === '}}' || a === ']]') { prof--; cur += a; q++; } else if (t[q] === '|' && !prof) { P.push(cur); cur = ''; } else cur += t[q]; } P.push(cur);
    P.slice(1).forEach(function(x){ var y = x.indexOf('='); if (y > 0) o[x.slice(0, y).trim().toLowerCase()] = x.slice(y + 1).trim(); }); re.lastIndex = j;
    var n = wikiNet(o.name); if (!n || n.length > 90 || /city|town|village|vicinity|go|sleep|buy/.test(String(o.type || '').toLowerCase())) continue; var la = parseFloat(o.lat), lo = parseFloat(o.long || o.lon);
    if (/^(the )?(beach(es)?|temples?|pagodas?|caves?|museums?|markets?|islands?|churches|national park|night market|old town|waterfalls?|viewpoints?|lighthouse|town hall|harbou?r|snorkell?ing|diving|kayaking|hiking|trekking|surfing|cycling|boat trips?)$/i.test(n)) n += ', ' + String(on).split('/').pop();
    L.push({ n: n, k: /marker|listing/i.test(m[1]) ? k0 : m[1].toLowerCase(), ll: isFinite(la) && isFinite(lo) ? [la, lo] : null, preu: wikiNet(o.price).slice(0, 160), txt: wikiNet(o.content || o.description).slice(0, 420), url: /^https?:\/\/[^\s"<>]+$/.test(o.url || '') ? o.url : '',
      img: String(o.image || '').replace(/^(File|Image):/i, '').trim(), wd: /^Q\d+$/.test(o.wikidata || '') ? o.wikidata : '', wp: /^[a-z-]{2,}:/.test(o.wikipedia || '') ? '' : String(o.wikipedia || '').trim(), on: on }); }
  return L; }
var WV_NO = /^(get |by |sleep|buy|connect|cope|stay |learn|work|understand|talk|respect|go next|region|cit(y|ies)|town|village|other dest|destination|district|itiner|orient|budget|mid|splurge)/;
function wikiCoses(p){ var S = wikiSeccions(wikiText(p)), L = []; Object.keys(S).forEach(function(k){ if (!WV_NO.test(k)) L = L.concat(wikiFitxes(S[k], /^see/.test(k) ? 'see' : /^eat/.test(k) ? 'eat' : /^drink/.test(k) ? 'drink' : 'do', p.title)); }); return L; }
/* els llocs que surten a la pàgina d'una regió o d'una ciutat gran: els barris («Singapore/Orchard») i els pobles */
function wikiFills(p){ var w = wikiText(p), B = {}, V = {}, S = wikiSeccions(w), re = /\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/g, m; while ((m = re.exec(w))) if (m[1].indexOf(p.title + '/') === 0) B[m[1].replace(/_/g, ' ').trim()] = 1;
  Object.keys(S).forEach(function(k){ if (!/^(cities|towns|villages|islands|other destinations|destinations)/.test(k)) return; var r2 = /\{\{\s*marker\s*\|[^{}]*?name\s*=\s*\[\[([^\]|#]+)|^\s*\*\s*'*\[\[([^\]|#]+)/gm, y; while ((y = r2.exec(S[k]))) V[(y[1] || y[2]).replace(/_/g, ' ').trim()] = 1; });
  return { barris: Object.keys(B), pobles: Object.keys(V) }; }
function wikiDist(x, ref){ var c = (x.coordinates || [])[0]; return ref && c ? km(ref, [c.lat, c.lon]) : null; }
/* tot el que la guia sap d'un lloc. ref = on dormiu (o el centre) · prop = ref és l'allotjament */
function guiaDe(c, ref, prop){
  var k = clauFoto(c) + '|' + (ref ? ref.map(function(x){ return x.toFixed(2); }).join() : '') + (prop ? '|h' : ''); if (GUIA_C[k]) return GUIA_C[k];
  var noms = nomsFoto(c), G = { t: '', L: [], txt: '', pag: [] };
  var afegeix = function(P){ P.forEach(function(p){ if (p.missing || G.pag.indexOf(p.title) >= 0) return; G.pag.push(p.title); G.L = G.L.concat(wikiCoses(p)); }); };
  var bones = function(){ return G.L.filter(function(x){ return x.k === 'see' || x.k === 'do'; }).length; };
  var troba = function(N){ return wikiQ(WV, WV_Q + '&titles=' + encodeURIComponent(N.join('|'))).then(function(q){ var nou = {}; (q.normalized || []).concat(q.redirects || []).forEach(function(x){ nou[x.from] = x.to; });
    var fi = function(n){ for (var i = 0; i < 4 && nou[n]; i++) n = nou[n]; return n; }; return N.reduce(function(a, n){ return a || (q.pages || []).filter(function(p){ return !p.missing && p.title === fi(n) && !(wikiDist(p, ref) > 200) && !/\{\{\s*disamb/i.test(wikiText(p)); })[0] || null; }, null); }); };
  var angles = function(l){ return wikiQ(l + '.wikipedia.org', 'prop=langlinks%7Ccoordinates&lllang=en&lllimit=20&titles=' + encodeURIComponent(noms.join('|'))).then(function(q){ var p = (q.pages || []).filter(function(p){ return !p.missing && !(wikiDist(p, ref) > 200); })[0]; return p ? ((p.langlinks || [])[0] || {}).title || '' : ''; }).catch(function(){ return ''; }); };
  return GUIA_C[k] = troba(noms).then(function(p){ return p || angles('ca').then(function(t){ return t || angles('es'); }).then(function(t){ return t ? troba([t]) : null; }); }).then(function(p){
    if (!p) return; G.t = p.title; afegeix([p]); var S = wikiSeccions(wikiText(p)); G.txt = (wikiNet(S.see).slice(0, 2600) + '\n' + wikiNet(S['do']).slice(0, 1800)).trim();
    var F = wikiFills(p), barris = F.barris.length > 1, T = barris ? F.barris : bones() < 10 ? F.pobles : []; if (!T.length) return;
    // dels barris o dels pobles, els que queden més a prop d'on dormiu; d'una regió sense allotjament, els que la guia posa primer
    return wikiQ(WV, 'prop=coordinates&colimit=50&titles=' + encodeURIComponent(T.slice(0, 50).join('|'))).then(function(q){ var nou = {}; (q.redirects || []).forEach(function(x){ nou[x.from] = x.to; });
      var P = T.map(function(t){ return (q.pages || []).filter(function(x){ return x.title === (nou[t] || t) && !x.missing; })[0]; }).filter(Boolean), d = function(x){ var y = wikiDist(x, ref); return y == null ? 1e4 : y; };
      if (ref && (prop || barris)) { P.sort(function(a, b){ return d(a) - d(b); }); if (!barris) P = P.filter(function(x){ return d(x) < 45; }); }
      P = P.slice(0, barris ? 12 : 20).map(function(x){ return x.title; }); return P.length ? wikiQ(WV, WV_Q + '&titles=' + encodeURIComponent(P.join('|'))) : null; }).then(function(q){ if (q) afegeix(q.pages || []); }); })
  .then(function(){ if (bones() >= 10 || !ref) return; return wikiQ(WV, WV_Q + '&generator=geosearch&ggsradius=10000&ggslimit=8&ggscoord=' + ref[0] + '%7C' + ref[1]).then(function(q){ var P = q.pages || []; if (!G.t && P.length) G.t = P[0].title; afegeix(P); if (G.txt.length < 400) P.forEach(function(p){ var S = wikiSeccions(wikiText(p)); G.txt = (G.txt + '\n' + wikiNet(S.see).slice(0, 900) + '\n' + wikiNet(S['do']).slice(0, 600)).trim().slice(0, 4400); }); }); })
  .then(function(){ var ja = {}; G.L = G.L.filter(function(x){ var y = pla(x.n).replace(/[^a-z0-9]/g, ''); if (ja[y]) return false; ja[y] = 1; x.d = ref && x.ll ? km(ref, x.ll) : null; return !(x.d > 150); });
    // com de conegut i de ben explicat és
    G.L.forEach(function(x){ x.v = (x.wp ? 2 : 0) + (x.wd ? 2 : 0) + (x.img ? 1.5 : 0) + Math.min(2, x.txt.length / 160) + (x.preu ? .5 : 0) + (x.k === 'see' ? .6 : 0) - (x.d == null ? .5 : Math.min(3, x.d / 25)); }); G.L.sort(function(a, b){ return b.v - a.v; }); return G; })
  .catch(function(e){ delete GUIA_C[k]; throw e; }); }

/* ---------- de la guia, les que poden anar bé amb el que es demana ---------- */
var FER_RE = { natura: /beach|park|garden|waterfall|mountain|hik|nature|natural|\blake|cave|island|rice|forest|jungle|wildlife|monkey|volcano|river|snorkel|\bbay\b|viewpoint|valley/i, cultura: /temple|museum|pagoda|palace|mosque|church|cathedral|histor|\bart\b|gallery|ancient|monument|heritage|theat|dance|puppet|shrine|citadel|fort|village|architect/i,
  menjar: /market|food|hawker|cook|street food|coffee|tast/i, nit: /night|\bbar\b|club|rooftop|cocktail|beer|live music|show|light|sunset/i, aventura: /hik|trek|climb|surf|div(e|ing)|snorkel|kayak|raft|zip|bike|cycl|motorb|cave|volcano|boat|paraglid|swim|canyon/i, gratis: /free|donation/i };
function ferTria(G, gt, gust, fora){ var re = FER_RE[gt], val = function(x){ var t = x.n + ' ' + x.txt, v = x.v;
    if (gt === 'menjar') return x.k === 'eat' ? v + 6 : re.test(t) ? v + 4 : x.k === 'drink' ? v + 1 : -9; if (gt === 'nit') return x.k === 'drink' ? v + 6 : re.test(t) ? v + 3 : -9;
    if (gt === 'gratis') return re.test(x.preu) ? v + 6 : !x.preu && /beach|park|street|market|\blake|bridge|square|temple|quarter|waterfront|garden/i.test(t) && x.k === 'see' ? v + 2 : -9; if (gt === 'aventura') return re.test(t) ? v + 4 + (x.k === 'do' ? 2 : 0) : x.k === 'do' ? v + 1 : -9;
    if (gt) return re.test(t) && (x.k === 'see' || x.k === 'do') ? v + 4 : -9; return x.k === 'see' || x.k === 'do' ? v + 3 : gust ? v + 1.5 : v - 1; };
  return G.L.filter(function(x){ return fora.indexOf(pla(x.n)) < 0; }).map(function(x){ return [x, val(x)]; }).filter(function(x){ return x[1] > -8; }).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 55).map(function(x){ return x[0]; }); }

/* ---------- la pregunta ---------- */
var FER_SIS = 'Ets una guia local que coneix de debò cada lloc i sap què val la pena per a un grup d’amics amb pressupost ajustat. Respons NOMÉS amb un objecte JSON vàlid, sense cap text abans ni després. Tots els textos, en català correcte i natural, sense cap paraula en anglès (tret dels noms propis).';
var FER_DEM = { natura: 'natura i paisatge', cultura: 'cultura i història: temples, museus, barris antics', menjar: 'menjar bé i barat: mercats, parades i restaurants', nit: 'sortir de nit: bars, terrasses, espectacles', aventura: 'activitats i aventura: caminades, mar, bici, rutes', gratis: 'coses que siguin gratis o gairebé' };
function ferPregunta(q, C, lliure, fora){
  var n = membres().length || 1, E = q.x.E, N = rutaIti(), t = 'Són un grup de ' + n + (n === 1 ? ' persona' : ' amics') + '. ';
  if (E.length) t += E.map(function(e){ return (e.pas ? 'Passaran per ' + q.x.c + ' entre el ' + llarga(e.de) + ' i el ' + llarga(e.a) + ' (encara no han decidit quantes nits s’hi queden).' : 'Seran a ' + q.x.c + ' del ' + llarga(e.de) + ' al ' + llarga(e.a) + (e.nits ? ' (' + nitsT(e.nits) + ')' : '') + '.') +
      N.T.filter(function(l){ return l.d1 === e.de && l.h1 && pla(l.de) === pla(q.x.c); }).slice(0, 1).map(function(l){ return ' Hi arriben a les ' + l.h1 + '.'; }).join('') + N.T.filter(function(l){ return l.d0 === e.a && l.h0 && pla(l.o) === pla(q.x.c); }).slice(0, 1).map(function(l){ return ' En surten a les ' + l.h0 + '.'; }).join(''); }).join(' ') + '\n';
  else t += 'Volen saber què fer a ' + q.x.c + '.\n';
  t += 'Tria les ' + FER_N + ' coses que més valen la pena per a ells, de la més imprescindible a la menys.' + (q.gt ? ' Volen ' + FER_DEM[q.gt] + '.' : ' Primer, el més famós i espectacular, el que tothom hi va a veure (encara que costi diners, si s’ho val); després, alguna cosa menys coneguda. Barreja tipus diferents.') + (q.gust ? ' El grup demana: ' + q.gust + '.' : '') + '\n\n';
  t += 'LLISTA (surt d’una guia de viatges):\n' + C.map(function(x, i){ return (i + 1) + '. ' + x.n + (x.on && pla(x.on) !== pla(q.x.c) ? ' [' + x.on.split('/').pop() + ']' : '') + (x.d != null ? ' (' + ferKm(x.d) + ')' : '') + (x.preu ? ' | entrada: ' + x.preu.slice(0, 90) : '') + (x.txt ? ' | ' + x.txt.slice(0, 150) : ''); }).join('\n') + '\n';
  if (lliure && q.G.txt) t += '\nI això diu la guia:\n' + q.G.txt.slice(0, 3600) + '\n';
  t += '\nCondicions:\n' + '- Tria-les de la LLISTA. ' + (lliure ? 'Si no n’hi ha prou de bones, afegeix-hi' : 'Si hi falta alguna cosa molt famosa, en pots afegir com a molt 2:') + ' llocs que existeixin de debò a ' + q.x.c + ' o a prop, amb "i": 0 i el nom exacte amb què surten a la Viquipèdia o a Google Maps. No t’inventis res.\n' +
    '- "i" és el número de la LLISTA i "nom", el nom tal com hi surt.\n- "per": una frase d’entre 8 i 18 paraules, amb el verb en infinitiu (Pujar, Veure, Tastar, Passejar…), que digui què s’hi veu o què s’hi fa. Concreta, sense repetir el nom ni dir «imprescindible» o «ideal».\n- "tipus": un de ' + Object.keys(FER_T).filter(function(k){ return k !== 'altres'; }).join(', ') + '.\n- "temps": hores que s’hi està, com a número (0.5, 1, 2, 4, 8).\n- "quan": matí, tarda, vespre, nit o tot el dia; si tant és, deixa-ho buit.\n' +
    '- "preu": el que diu "entrada" per a un adult estranger, només el número i sense separadors de milers (150k és 150000). 0 si és gratis i null si no ho diu. "moneda": el codi de tres lletres (IDR, VND, SGD…).\n' + (fora.length ? '- Ja els has dit això, no ho repeteixis: ' + fora.slice(0, 30).join('; ') + '\n' : '');
  return t + 'Format:\n{"coses":[{"i":3,"nom":"…","per":"…","tipus":"temple","temps":2,"quan":"matí","preu":50000,"moneda":"IDR"}]}'; }
var FER_N = 8;

/* ---------- la resposta ---------- */
function iaJson(t){ var i = t.indexOf('{'), j = t.lastIndexOf('}'); if (i < 0 || j < i) return null; t = t.slice(i, j + 1); try { return JSON.parse(t); } catch (e) { try { return JSON.parse(t.replace(/,\s*([}\]])/g, '$1')); } catch (e2) { return null; } } }
function sembla(a, b){ var f = function(x){ return pla(x).replace(/[^a-z0-9]+/g, ' ').trim(); }, x = f(a), y = f(b); if (!x || !y) return false; if (x === y || x.indexOf(y) >= 0 || y.indexOf(x) >= 0) return true;
  var A = x.split(' ').filter(function(w){ return w.length > 3; }), B = y.split(' '), n = A.filter(function(w){ return B.indexOf(w) >= 0; }).length; return A.length > 0 && n / A.length >= .6; }
var FER_Q = { mati: 'al matí', tarda: 'a la tarda', vespre: 'al vespre', nit: 'de nit', 'tot el dia': 'tot el dia', capvespre: 'al capvespre' };
/* quina mena de cosa és, pel que en diu la guia (quan la IA no ho diu) */
function ferTipus(x){ var t = x ? x.n + ' ' + x.txt.slice(0, 160) : ''; return x && x.k === 'eat' ? 'menjar' : x && x.k === 'drink' ? 'nit' : /temple|pagoda|mosque|church|cathedral|shrine|\bpura\b/i.test(t) ? 'temple' : /museum|gallery/i.test(t) ? 'museu' : /beach/i.test(t) ? 'platja' : /market/i.test(t) ? 'mercat' : /garden|\bpark\b/i.test(t) ? 'parc' : /waterfall|cave|\blake|mountain|forest|island|rice|volcano/i.test(t) ? 'natura' : x && x.k === 'do' ? 'esport' : x ? 'monument' : 'altres'; }
function ferLlegeix(t, C, lliure, max){ var o = iaJson(t), ja = {}; if (!o) return null;
  var R = (Array.isArray(o.coses) ? o.coses : []).map(function(y){ if (!y) return null; var x = C[Math.round(iaNum(y.i)) - 1], nom = iaText(y.nom, 80), h = iaNum(y.temps);
    if (nom && !(x && sembla(nom, x.n))) { var z = C.filter(function(c){ return sembla(nom, c.n); })[0]; x = z || (lliure ? null : x); }   // si el número i el nom no quadren, mana el nom
    if (!x && (!lliure || nom.length < 3 || max-- <= 0)) return null; var k = pla(x ? x.n : nom); if (ja[k]) return null; ja[k] = 1; var tip = pla(y.tipus);
    return { x: x || null, n: x ? x.n : nom, per: iaText(y.per, 170), tip: FER_T[tip] ? tip : ferTipus(x), h: h ? Math.max(.25, Math.min(12, h)) : 0, quan: FER_Q[pla(y.quan)] || '', preu: y.preu == null || y.preu === '' ? null : iaNum(y.preu), mon: String(y.moneda || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) }; }).filter(function(y){ return y && y.per; });
  return R.length >= 3 ? R.slice(0, FER_N + 2) : null; }
/* el preu: ha de sortir al text de la guia. Es passa a la moneda del viatge amb el canvi d'avui */
function ferPreu(y, R){ var t = y.x && y.x.preu || ''; if (!t) return null; if (/^\W*(free|gratis|no (entrance|entry|admission)? ?(fee|charge))/i.test(t) || (y.preu === 0 && /free|donation/i.test(t))) return { e: 0, t: t };
  if (!(y.preu > 0) || !R || !(R[y.mon] > 0)) return null; var net = function(s){ return s.replace(/[ ']/g, '').replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'); };
  if (!(t.match(/\d[\d.,']*/g) || []).some(function(s){ var v = parseFloat(net(s.replace(/[.,]$/, ''))); return Math.abs(v - y.preu) < .01 || Math.abs(v * 1000 - y.preu) < .01; })) return null;
  var e = y.preu / R[y.mon]; return e < 400 ? { e: Math.round(e * 100) / 100, t: t } : null; }
/* una cosa que no és a la llista de la guia només val si es troba a la Viquipèdia o al mapa, i a prop */
function ferBusca(y, c, ref, max){ var bo = function(ll){ return !ref || !ll || km(ref, ll) <= max; };
  return wikiQ('en.wikipedia.org', 'generator=search&gsrlimit=5&prop=coordinates%7Cpageimages&piprop=name&colimit=5&gsrsearch=' + encodeURIComponent(y.n + ' ' + nomsFoto(c).pop())).then(function(q){
    var p = (q.pages || []).sort(function(a, b){ return a.index - b.index; }).filter(function(p){ var z = (p.coordinates || [])[0]; return z && sembla(y.n, p.title) && bo([z.lat, z.lon]); })[0]; return p ? { n: y.n, k: 'see', ll: [p.coordinates[0].lat, p.coordinates[0].lon], preu: '', txt: '', url: '', img: p.pageimage && !FOTO_NO.test(p.pageimage) ? p.pageimage : '', wd: '', wp: p.title, on: '' } : null; }, function(){ return null; })
  .then(function(x){ return x || cercaPhoton(y.n + ', ' + nomsFoto(c).pop(), ref ? { lat: ref[0], lon: ref[1] } : null).then(function(R){ var z = R.filter(function(r){ return sembla(y.n, r.nom) && bo([r.lat, r.lon]); })[0]; return z ? { n: y.n, k: 'see', ll: [z.lat, z.lon], preu: '', txt: '', url: '', img: '', wd: '', wp: '', on: '' } : null; }, function(){ return null; }); })
  .then(function(x){ if (!x) return null; x.d = ref ? km(ref, x.ll) : null; y.x = x; return y; }); }

/* ---------- les fotos: de Wikimedia Commons, amb el seu autor ---------- */
function ferFotos(L, c){ var nom = nomsFoto(c).pop(), posa = function(web, B, clau){ return B.length ? wikiQ(web, 'prop=pageimages&piprop=name&pilimit=50&titles=' + encodeURIComponent(B.map(function(y){ return y.x[clau]; }).join('|'))).then(function(q){ var nou = {}; (q.normalized || []).concat(q.redirects || []).forEach(function(x){ nou[x.from] = x.to; });
      B.forEach(function(y){ var t = y.x[clau]; for (var i = 0; i < 4 && nou[t]; i++) t = nou[t]; var p = (q.pages || []).filter(function(p){ return p.title === t; })[0]; if (p && p.pageimage && !FOTO_NO.test(p.pageimage)) y.x.img = p.pageimage; }); }).catch(function(){}) : null; };
  var sense = function(k){ return L.filter(function(y){ return y.x && !y.x.img && (!k || y.x[k]); }); };
  return Promise.all([posa('en.wikipedia.org', sense('wp'), 'wp')]).then(function(){ return posa('www.wikidata.org', sense('wd'), 'wd'); }).then(function(){
    return Promise.all(sense().slice(0, 9).map(function(y){ return wikiQ('commons.wikimedia.org', 'generator=search&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=size%7Cmime&gsrsearch=' + encodeURIComponent(y.n.split(/[(,]/)[0] + ' ' + nom + ' filetype:bitmap')).then(function(q){
      var k = pla(y.n).split(/[^a-z0-9]+/).filter(function(w){ return w.length > 3; }), m = (q.pages || []).map(function(p){ var i = (p.imageinfo || [])[0], t = pla(p.title); return { t: p.title, v: i && i.width >= 700 && i.width / i.height > .75 && /jpe?g|png|webp/.test(i.mime || '') && !FOTO_NO.test(p.title) && k.length && k.filter(function(w){ return t.indexOf(w) >= 0; }).length / k.length >= .5 ? 20 - (p.index || 0) + (i.width > i.height ? 3 : 0) - (FOTO_MENYS.test(p.title) && y.tip !== 'menjar' ? 6 : 0) : -1 }; }).filter(function(x){ return x.v > 0; }).sort(function(a, b){ return b.v - a.v; })[0]; if (m) y.x.img = m.t.replace(/^File:/, ''); }).catch(function(){}); })); }).then(function(){
    var A = L.filter(function(y){ return y.x && y.x.img; }), net = function(x){ return String(x && x.value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 70); }; if (!A.length) return L;
    return wikiQ('commons.wikimedia.org', 'prop=imageinfo&iiprop=url%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&iiurlwidth=500&titles=' + encodeURIComponent(A.map(function(y){ return 'File:' + y.x.img; }).join('|'))).then(function(q){ var nou = {}; (q.normalized || []).concat(q.redirects || []).forEach(function(x){ nou[x.from] = x.to; });
      A.forEach(function(y){ var t = 'File:' + y.x.img; for (var i = 0; i < 4 && nou[t]; i++) t = nou[t]; var p = (q.pages || []).filter(function(p){ return p.title === t; })[0], z = p && (p.imageinfo || [])[0], m = z && z.extmetadata || {}; if (z && /^https:\/\/[\w.-]+\.wikimedia\.org\//.test(z.thumburl || '')) y.f = { u: z.thumburl, p: /^https:\/\/commons\.wikimedia\.org\//.test(z.descriptionurl || '') ? z.descriptionurl : 'https://commons.wikimedia.org/', a: net(m.Artist), l: net(m.LicenseShortName) }; }); return L; }); }).catch(function(){ return L; }); }

/* ---------- els llocs del viatge i els dies que s'hi pot anar ---------- */
function ferLlocs(){ var N = rutaIti(), L = [];
  N.forEach(function(x, j){ if (x.t !== 'parada') return; var p = pasT(N, j), a = N[j - 1], b = N[j + 1], de = p === 'en sortiu' ? a.B[0].de : x.de, fi = p === 'hi arribeu' ? b.B[b.B.length - 1].a : x.a, u = L.filter(function(y){ return pla(y.c) === pla(x.c); })[0];
    if (!u) L.push(u = { c: x.c, E: [], H: [] }); u.E.push({ de: de, a: fi, nits: x.nits, pas: p }); u.H = u.H.concat(x.H.filter(function(h){ return h.adreca && !h.pla && llocDe('@' + h.adreca); })); });
  return L; }
function ferDies(x){ var D0 = {}, r = rang(); x.E.forEach(function(e){ for (var n = e.de; n <= e.a; n++) if (!r || (n >= r[0] && n <= r[1])) D0[n] = 1; }); return Object.keys(D0).map(Number).sort(function(a, b){ return a - b; }); }
/* els plans d'un dia: els apuntats i els que s'estan triant ara */
function plansDia(n){ return llista('activitats').filter(function(o){ return dn(o.data) === n; }).length + plansDesp().filter(function(o){ return dn(o.data) === n; }).length + FER_S.filter(function(s){ return s.dia === n; }).length; }
/* si no es diu cap dia: el que té menys coses, i millor un de sencer que el d'arribar o marxar */
function diaMillor(x){ var L = ferDies(x), v = function(n){ return plansDia(n) + (x.E.some(function(e){ return !e.pas && (n === e.de || n === e.a); }) ? .6 : 0); }; return L.slice().sort(function(a, b){ return v(a) - v(b) || a - b; })[0]; }
function ferKm(d){ return d < 1 ? Math.max(50, Math.round(d * 20) * 50) + ' m' : (d < 10 ? (Math.round(d * 10) / 10).toLocaleString('ca-ES') : Math.round(d)) + ' km'; }
function ferClau(q){ return pla(q.x.c) + '|' + q.gt + '|' + pla(q.gust); }
function ferJa(n, c){ return llista('activitats').filter(function(o){ return o.pla && pla(o.nom) === pla(n) && pla(o.ciutat) === pla(c); })[0]; }
function ferMaps(n, c){ return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(n + ', ' + nomsFoto(c).pop()); }
/* les entrades i les visites guiades, amb els preus d'avui */
function ferEntrades(n, c){ return 'https://www.klook.com/es/search/result/?query=' + encodeURIComponent(n.split(/[(,]/)[0].trim() + ' ' + nomsFoto(c).pop()); }

/* ---------- la finestra ---------- */
function obreFer(c, dia){ var L = ferLlocs(), x = L.filter(function(y){ return pla(y.c) === pla(c); })[0] || (c ? { c: c, E: [], H: [] } : dia != null && L.filter(function(y){ return ferDies(y).indexOf(+dia) >= 0; })[0] || L.filter(function(y){ return y.E.some(function(e){ return e.nits; }); })[0] || L[0] || null);
  FERQ = { L: L, x: x, gt: '', gust: '', dia: dia == null ? null : +dia, alt: !x }; FER_S = [];
  obrirFull('Què fer', '<section class="id-cap fe-cap"><div class="fe-ll" role="group" aria-label="On"></div><div class="fe-alt" hidden><label class="f"><input id="fe_lloc" maxlength="80" autocomplete="off" placeholder="Ciutat, poble o illa" aria-label="Un altre lloc"></label></div>' +
    '<form class="id-g" id="fe_g"><input id="fe_gust" maxlength="160" autocomplete="off" enterkeyhint="search" placeholder="Què us ve de gust?" aria-label="Què us ve de gust"><button class="btn pri" type="submit">Buscar</button></form>' +
    '<div class="fe-gs" role="group" aria-label="Quina mena de coses">' + FER_G.map(function(g){ return '<button type="button" data-feg="' + g[0] + '" aria-pressed="' + (g[0] === '') + '">' + icE(g[1]) + g[2] + '</button>'; }).join('') + '</div></section><section id="fe_cos" aria-live="polite"></section>',
    '<p class="id-avis">Els llocs i els preus d’entrada surten de Wikivoyage i la Viquipèdia. Una IA els tria i els explica.</p><button class="btn pri" type="button" id="fe_ok" hidden></button>');
  $('.sheet').classList.add('idees', 'fer'); $('#fe_g').onsubmit = function(e){ e.preventDefault(); $('#fe_gust').blur(); var v = $('#fe_gust').value.trim(), al = FERQ.alt && $('#fe_lloc').value.trim(); if (al && !(FERQ.x && pla(FERQ.x.c) === pla(al))) ferLlocNou(al, $('#fe_lloc')._ll); FERQ.gust = v; ferDemana(); };
  $('#fe_ok').onclick = ferDesa; cercadorLloc($('#fe_lloc'), 'ciutat', function(z){ ferLlocNou(z.nom, z.lat != null ? { lat: z.lat, lon: z.lon } : null); ferDemana(); }); ferCap(); ferPeu(); if (FERQ.x) ferDemana(); else $('#fe_cos').innerHTML = ''; }
function ferLlocNou(c, ll){ var x = FERQ.L.filter(function(y){ return pla(y.c) === pla(c); })[0]; FERQ.x = x || { c: c, E: [], H: [], ll: ll ? [ll.lat, ll.lon] : null }; FERQ.dia = null; ferCap(); }
function ferCap(){ var q = FERQ; $('.fe-ll').innerHTML = q.L.map(function(x, i){ return '<button type="button" data-fel="' + i + '" aria-pressed="' + (!q.alt && x === q.x) + '"><i class="rl-f" data-fotoc="' + esc(x.c) + '" style="--c:' + fosc(color(x.c)) + '">' + esc(x.c.charAt(0)) + '</i><b>' + esc(nomCurt(x.c)) + '</b></button>'; }).join('') + '<button type="button" data-fel="alt" aria-pressed="' + !!q.alt + '"><i class="rl-f mes">＋</i><b>Un altre</b></button>';
  $('.fe-alt').hidden = !q.alt; posaFotos(); var b = $('.fe-ll [aria-pressed=true]'), w = $('.fe-ll'); if (b && w.scrollWidth > w.clientWidth) w.scrollLeft = b.offsetLeft - w.clientWidth / 2 + b.offsetWidth / 2; }
function ferPeu(){ var n = FER_S.length, b = $('#fe_ok'); if (!b) return; b.hidden = !n; b.textContent = n === 1 ? 'Afegir-lo a l’itinerari' : 'Afegir ' + n + ' plans a l’itinerari'; $('.sheet').classList.toggle('amb-tria', !!n); }
function ferOn(x){ var h = x.H[0] && llocDe('@' + x.H[0].adreca); return h ? Promise.resolve({ ll: [h.lat, h.lon], h: true }) : Promise.resolve(x.ll || puntDe(x.c) || onIdea(x.c)).then(function(ll){ return { ll: ll, h: false }; }); }
function ferDemana(mes){
  var q = FERQ, k = ferClau(q), ant = FER[k], cos = $('#fe_cos'), tanda = ferDemana.n = (ferDemana.n || 0) + 1, viu = function(){ return FERQ === q && ferDemana.n === tanda && $('#fe_cos') === cos; }; if (!cos || !q.x) return;
  if (ant && !mes) { ferPinta(ant); return; }
  var fora = mes && ant ? ant.R.map(function(y){ return y.n; }) : [], M = ['Llegint la guia ' + deN(nomCurt(q.x.c)) + '…', 'Triant el que més val la pena…', 'Mirant què costa i què queda a prop…', 'Buscant-ne fotos…'], i = 0, t = 0;
  if (mes) { var bm = $('#fe_mes'); if (bm) { bm.outerHTML = '<p class="pr-fi mira" id="fe_mes">Buscant-ne més…</p>'; } } else { cos.innerHTML = '<div class="id-w">' + AVIO_VOLTA + '<b>' + esc(M[0]) + '</b></div>'; t = setInterval(function(){ var b = $('.id-w b'); if (!b) { clearInterval(t); return; } i = Math.min(i + 1, M.length - 1); b.textContent = M[i]; }, 2600); }
  var on, C, lliure, cv = canvisWeb().then(function(R){ return R; }, function(){ return null; });
  return ferOn(q.x).then(function(o){ on = o; return guiaDe(q.x.c, o.ll, o.h).catch(function(){ return { t: '', L: [], txt: '', pag: [] }; }); }).then(function(G){ q.G = G; C = ferTria(G, q.gt, q.gust, fora.map(pla)); lliure = C.length < 16;
    return iaPregunta([{ role: 'system', content: FER_SIS }, { role: 'user', content: ferPregunta(q, C, lliure, fora) }], function(txt){ return ferLlegeix(txt, C, true, lliure ? 99 : 3); }).catch(function(e){ if (C.length < 3) throw e; return C.slice(0, FER_N).map(function(x){ return { x: x, n: x.n, per: '', tip: ferTipus(x), h: 0, quan: '', preu: /^\W*free/i.test(x.preu) ? 0 : null, mon: '', sol: 1 }; }); }); })   // sense IA, el més conegut de la guia
  .then(function(R){ var max = REGIO.test(String(q.x.c).trim()) ? 130 : 70; return Promise.all(R.map(function(y){ return y.x ? y : ferBusca(y, q.x.c, on.ll, max); })); }).then(function(R){ var ja = {}; fora.forEach(function(n){ ja[pla(n)] = 1; }); R = R.filter(function(y){ if (!y || ja[pla(y.n)]) return false; ja[pla(y.n)] = 1; return true; }); if (!R.length) throw new Error('No ha sortit res.');
    return cv.then(function(cn){ R.forEach(function(y){ y.p = ferPreu(y, cn); }); if (q.gt === 'gratis') R = R.filter(function(y){ return !y.p || y.p.e < 4; });
      var z = FER[k] = { R: (mes && ant ? ant.R : []).concat(R), h: on.h, ia: !R[0].sol, c: q.x.c }; if (viu()) ferPinta(z); return ferFotos(R, q.x.c).then(function(){ if (viu()) ferImatges(z); }); }); })
  .catch(function(){ if (!viu()) return; if (mes) { var b = $('#fe_mes'); if (b) b.outerHTML = '<p class="pr-fi" id="fe_mes">No n’hi ha més.</p>'; return; }
    cos.innerHTML = '<div class="id-ko"><b>Ara mateix no surt res</b><p>La guia o la IA no contesten, o d’aquest lloc no en saben prou. Torna-ho a provar o mira-ho a Google.</p><button class="btn pri" type="button" id="fe_re">Tornar-ho a provar</button><p><a target="_blank" rel="noopener" href="https://www.google.com/search?hl=ca&q=' + encodeURIComponent('Què fer a ' + q.x.c) + '">Buscar-ho a Google</a></p></div>'; $('#fe_re').onclick = function(){ ferDemana(); }; })
  .then(function(){ clearInterval(t); }); }
function ferFoto(y){ return y.f ? '<img src="' + esc(y.f.u) + '" alt="" loading="lazy" decoding="async"><a class="rv-cred" href="' + esc(y.f.p) + '" target="_blank" rel="noopener noreferrer" title="' + esc('Foto: ' + [y.f.a, y.f.l, 'Wikimedia Commons'].filter(Boolean).join(' · ')) + '" aria-label="Autor i llicència de la foto">©</a>' : ''; }
function ferImatges(z){ z.R.forEach(function(y, i){ var e = $('[data-fei="' + i + '"] .fe-f'); if (e && y.f && !e.querySelector('img')) e.insertAdjacentHTML('afterbegin', ferFoto(y)); }); }
/* una cosa: foto, què és, quant de temps, què val, a quina distància i els botons */
function ferFila(z, y, i){ var q = FERQ, T = FER_T[y.tip] || FER_T.altres, s = FER_S.filter(function(s){ return s.y === y; })[0], ja = !s && ferJa(y.n, z.c), zona = y.x.on && pla(y.x.on.split('/').pop()) !== pla(z.c) && pla(y.x.on) !== pla(q.G && q.G.t || '') ? y.x.on.split('/').pop() : '', lluny = y.x.d != null && (z.h || (!REGIO.test(String(z.c).trim()) && y.x.d >= 3));
  return '<article class="fe-i' + (s ? ' tria' : '') + '" data-fei="' + i + '"><div class="fe-f" style="background:' + T[2] + '">' + ferFoto(y) + '<i style="color:' + T[3] + '" aria-hidden="true">' + icE(T[0]) + '</i></div><div class="fe-x"><h3>' + esc(y.n) + '</h3>' + (y.per ? '<p>' + esc(y.per) + '</p>' : '') +
    '<small>' + punts([y.p ? y.p.e ? '<b title="' + esc(y.p.t) + '">' + aprox(Math.max(1, y.p.e)) + '</b>' : '<b class="gr">Gratis</b>' : '', y.h ? horesT(y.h) : '', y.quan, zona ? esc(zona) : '', lluny ? 'a ' + ferKm(y.x.d) + (z.h ? ' de l’hotel' : ' del centre') : ''], true) + '</small></div>' +
    '<div class="fe-b">' + (!potEditar() ? '' : ja ? '<span class="fe-ja">✓ ' + esc(fdC(dn(ja.data))) + '</span>' : '<button type="button" class="chipbtn fe-mes" data-fea="' + i + '" aria-pressed="' + !!s + '">' + (s ? '✓ Triat' : '＋ Afegir') + '</button>') +
      '<a class="chipbtn" target="_blank" rel="noopener" href="' + esc(ferMaps(y.n, z.c)) + '">Mapa</a>' + (y.p && !y.p.e ? '' : '<a class="chipbtn" target="_blank" rel="noopener" href="' + esc(ferEntrades(y.n, z.c)) + '">Entrades</a>') + '</div>' + (s ? ferQuin(i, s) : '') + '</article>'; }
/* quin dia hi aneu */
function ferQuin(i, s){ var L = ferDies(FERQ.x), r = rang(); return '<div class="fe-d">' + (L.length ? L.map(function(n){ return '<button type="button" data-fed="' + i + ':' + n + '" aria-pressed="' + (s.dia === n) + '"><small>' + DIA_CURT[wd(n)] + '</small><b>' + dd(n).getUTCDate() + '</b></button>'; }).join('') : '<label class="f"><span>Quin dia hi aneu?</span><input type="date" data-fedt="' + i + '" value="' + (s.dia ? ds(s.dia) : '') + '"' + (r ? ' min="' + ds(r[0]) + '" max="' + ds(r[1]) + '"' : '') + '></label>') + '</div>'; }
var DIA_CURT = ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds'];
function ferPinta(z){ var cos = $('#fe_cos'); if (!cos) return; cos.innerHTML = (z.ia ? '' : '<p class="fe-si">La IA ara no contesta: això és el més conegut segons la guia.</p>') + '<div class="fe-l">' + z.R.map(function(y, i){ return ferFila(z, y, i); }).join('') + '</div>' +
    '<button class="linkbtn tg-mes" type="button" id="fe_mes">Buscar-ne més</button><p class="fe-fi">' + (potEditar() ? '<button type="button" class="linkbtn" data-planou="1">Afegir-ne un a mà</button>' : '') + '<button type="button" class="linkbtn" id="fe_nota">Desar la llista a Notes</button></p>';
  $('#fe_mes').onclick = function(){ ferDemana(true); }; $('#fe_nota').onclick = function(){ ferNota(z); }; }
function ferRefresca(i){ var z = FER[ferClau(FERQ)], e = z && $('[data-fei="' + i + '"]'); if (!e) return; var w = e.querySelector('.fe-d'), l = w && w.scrollLeft; e.outerHTML = ferFila(z, z.R[i], i); w = $('[data-fei="' + i + '"] .fe-d'); if (w) { if (l != null) w.scrollLeft = l; else { var b = w.querySelector('[aria-pressed=true]'); if (b) w.scrollLeft = b.offsetLeft - w.clientWidth / 2 + b.offsetWidth / 2; } } ferPeu(); }
function ferDesa(){ var sense = FER_S.filter(function(s){ return !s.dia; }); if (sense.length) { $('#err').textContent = 'Digues quin dia hi aneu: ' + sense[0].y.n + '.'; return; }
  var ll = {}, L = FER_S.map(function(s){ var y = s.y, x = y.x; return { k: 'activitats', o: { nom: y.n, tipus: (FER_T[y.tip] || FER_T.altres)[1], tip: y.tip, ciutat: s.c, data: ds(s.dia), hora: '', lat: x.ll ? Math.round(x.ll[0] * 1e5) / 1e5 : null, lon: x.ll ? Math.round(x.ll[1] * 1e5) / 1e5 : null, dur: y.h ? horesT(y.h) : '', est: y.p ? y.p.e : null, preuT: y.p ? y.p.t : '', nota: y.per, url: x.url || '', foto: y.f ? { u: y.f.u, p: y.f.p } : null } }; }), n = L.length, dia = FER_S[0].dia;
  desarAmb(call('webPlans', L, null, []), n === 1 ? 'Afegit a l’itinerari' : n + ' plans afegits').then(function(){ FER_S = []; if (TAB === 'iti') setTimeout(function(){ var o = llista('activitats').filter(function(o){ return o.pla && o.nom === L[0].o.nom && dn(o.data) === dia; })[0]; if (o) ressalta(document.getElementById(cardId('X', o.id))); }, 1300); }).catch(function(){}); }
function ferNota(z){ var t = z.R.map(function(y){ return '· ' + y.n + (y.p ? ' (' + (y.p.e ? aprox(Math.max(1, y.p.e)) : 'gratis') + ')' : '') + (y.per ? ': ' + y.per : '') + '\n  ' + ferMaps(y.n, z.c); }).join('\n\n'); desarAmb(call('webNota', { titol: 'Què fer a ' + nomCurt(z.c), text: t, url: '', fitxersNous: [], treure: [] }), 'Desat a Notes').catch(function(){}); }
function botoFer(c, dia, txt){ return '<button class="chipbtn ia" data-fer="' + esc(c || '') + '"' + (dia == null ? '' : ' data-ferdia="' + dia + '"') + '>' + ICO_IA + (txt || 'Què fer') + '</button>'; }

/* ---------- els plans apuntats: canviar-los, treure'ls o, quan ja s'han pagat, passar-los a despesa ---------- */
SERV.webPla = function(o){ return VIATGE.canviar(function(S){ potEditarS(S); var L = S.activitats = S.activitats || [], v = o.id ? L.filter(function(x){ return x.id === o.id && x.pla; })[0] : null; if (o.id && !v) throw new Error('Aquest pla ja no hi és.');
    var nom = String(o.nom || '').trim().slice(0, 120); if (!nom) throw new Error('Posa què és.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(o.data || '')) throw new Error('Tria el dia.');
    var x = v || { id: SV.nouId(S, 'activitats'), pla: 1, tip: 'altres', tipus: 'Pla', ciutat: String(o.ciutat || '').trim().slice(0, 80), reserves: [], arxius: [] }; if (v && v.nom !== nom) { delete x.lat; delete x.lon; delete x.foto; } x.nom = nom; x.data = o.data; x.hora = /^\d{2}:\d{2}$/.test(o.hora || '') ? o.hora : ''; x.nota = String(o.nota || '').trim().slice(0, 500); if (!v) L.push(x); })
  .then(function(){ return SV.copia(VIATGE.estat); }); };
function formPla(o, dia, c){ var r = rang(), lim = r ? { min: ds(r[0]), max: ds(r[1]) } : {}; FERQ = null; FER_S = [];
  obrirFull(o ? 'Canviar el pla' : 'Nou pla', '<section><div class="fg">' + F('pl_nom', 'Què és', { v: o ? o.nom : '', ph: 'Mercat nocturn, posta de sol…', full: 1 }) + '</div><div class="fg fg-imp">' + F('pl_data', 'Dia', { t: 'date', v: o ? o.data : dia ? ds(dia) : '' }) + F('pl_hora', 'Hora', { t: 'time', v: o ? o.hora : '' }) + '</div>' +
    '<div class="fg"><label class="f full"><span>Notes</span><textarea id="pl_nota" rows="3" placeholder="Opcional">' + esc(o ? o.nota || '' : '') + '</textarea></label></div><p class="hint">Un pla surt al calendari i a l’itinerari, però no compta als diners.</p></section>',
    (o ? '<button class="btn del" id="pl_del">' + ICO_PAPERERA + 'Treure</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  var i = $('#pl_data'); if (i && lim.min) { i.min = lim.min; i.max = lim.max; } if (!o && !petita()) setTimeout(function(){ var e = $('#pl_nom'); if (e) e.focus(); }, 30);
  $('#save').onclick = function(){ var b = this; b.disabled = true; var n = dn(val('pl_data')), L = ferLlocs().filter(function(x){ return ferDies(x).indexOf(n) >= 0; })[0];
    desarAmb(call('webPla', { id: o ? o.id : '', nom: val('pl_nom'), data: val('pl_data'), hora: val('pl_hora'), nota: $('#pl_nota').value, ciutat: o ? o.ciutat : c || (L ? L.c : '') }), o ? 'Pla canviat' : 'Afegit a l’itinerari').catch(function(){ b.disabled = false; }); };
  if (o) $('#pl_del').onclick = function(){ desarAmb(call('webPlans', [], [o.id]), 'Tret de l’itinerari').catch(function(){}); }; }
function plaDe(id){ return llista('activitats').filter(function(o){ return o.pla && o.id === id; })[0]; }
/* un pla a l'itinerari */
function filaFer(o, c){ var T = FER_T[o.tip] || FER_T.altres, f = o.foto && /^https:\/\/[\w.-]+\.wikimedia\.org\//.test(o.foto.u || '') ? fotoPetita(o.foto) : '';
  return filaIti({ id: cardId('X', o.id), cl: 'k-X c-X fer', n: dn(o.data), ic: f ? '<img src="' + esc(f) + '" alt="" loading="lazy" decoding="async">' : icE(T[0]), tit: o.nom || 'Pla', avui: false,
    sub: punts([o.hora, o.dur, o.est === 0 ? 'gratis' : o.est ? aprox(Math.max(1, o.est)) : '', o.ciutat && pla(o.ciutat) !== pla(c) ? o.ciutat : '']), peu: '', fets: o.nota ? '<span>' + ambTelefons(enllacos(o.nota)) + '</span>' : '', arx: '',
    acc: '<a class="chipbtn" target="_blank" rel="noopener" href="' + esc(ferMaps(o.nom, o.ciutat || c || '')) + '">' + icoGM() + 'Google Maps</a>' + (o.est === 0 || o.tip === 'altres' ? '' : '<a class="chipbtn" target="_blank" rel="noopener" href="' + esc(ferEntrades(o.nom, o.ciutat || c || '')) + '">Entrades</a>') + (potEditar() ? '<button class="chipbtn" data-plaed="' + esc(o.id) + '">Canviar</button>' : '') + '<button class="chipbtn" data-plapag="' + esc(o.id) + '">Ja l’hem pagat</button>' }); }

document.addEventListener('click', function(e){ var t = e.target.closest('[data-fer],[data-fel],[data-feg],[data-fea],[data-fed],[data-plaed],[data-plapag],[data-planou]'); if (!t || !D) return; var d = t.dataset, q = FERQ, z, i, s;
  if (d.fer != null) { e.preventDefault(); if (typeof tancarFab === 'function') tancarFab(); obreFer(d.fer, d.ferdia); }
  else if (d.fel != null && q) { if (d.fel === 'alt') { q.alt = true; ferCap(); $('#fe_lloc').value = ''; $('#fe_lloc').focus(); return; } q.alt = false; q.x = q.L[+d.fel]; q.dia = null; ferCap(); ferDemana(); }
  else if (d.feg != null && q) { q.gt = d.feg; $$('[data-feg]').forEach(function(b){ b.setAttribute('aria-pressed', b === t); }); q.gust = $('#fe_gust').value.trim(); ferDemana(); }
  else if (d.fea != null && q) { z = FER[ferClau(q)]; i = +d.fea; s = FER_S.filter(function(s){ return s.y === z.R[i]; })[0]; if (s) FER_S.splice(FER_S.indexOf(s), 1); else { var L = ferDies(q.x); FER_S.push({ y: z.R[i], c: z.c, dia: q.dia != null && (!L.length || L.indexOf(q.dia) >= 0) ? q.dia : L.length ? diaMillor(q.x) : null }); } $('#err').textContent = ''; ferRefresca(i); }
  else if (d.fed && q) { i = +d.fed.split(':')[0]; z = FER[ferClau(q)]; s = FER_S.filter(function(s){ return s.y === z.R[i]; })[0]; if (s) { s.dia = +d.fed.split(':')[1]; ferRefresca(i); } }
  else if (d.planou) formPla(null, q && q.dia, q && q.x ? q.x.c : '');
  else if (d.plaed) { s = plaDe(d.plaed); if (s) formPla(s); }
  else if (d.plapag) { s = plaDe(d.plapag); if (s) formDespesa(null, null, 'entrades', s); } });
document.addEventListener('change', function(e){ var t = e.target; if (!t.dataset || t.dataset.fedt == null || !FERQ) return; var z = FER[ferClau(FERQ)], s = FER_S.filter(function(s){ return s.y === z.R[+t.dataset.fedt]; })[0]; if (s) { s.dia = dn(t.value) || null; $('#err').textContent = ''; } });

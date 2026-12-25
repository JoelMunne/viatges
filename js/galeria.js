/* =================== LES FOTOS DE CADA DESTINACIÓ ===================
   Al mapa, cada parada té una tria de fotos que van passant soles: a la fitxa (també es poden passar amb el dit) i, de mica en mica, als punts rodons.
   D'on surten, sempre de llicència lliure i amb el seu autor:
     1. el que més es visita per allà: els articles de la Viquipèdia que són a prop, del més llegit al menys, amb el nom del que s'hi veu
     2. les fotos de Wikimedia Commons fetes allà mateix i reconegudes com a bones
     3. les de la guia de viatges Wikivoyage
     4. si encara en falten, les altres que s'han fet a prop
   Només s'hi envia el nom del lloc i les coordenades. Es busquen un sol cop i queden desades en aquest dispositiu. */
var GALS = (function(){ try { return JSON.parse(localStorage.getItem('vw-gal1') || '{}') || {}; } catch (e) { return {}; } })(), GALS_ARA = {}, GAL_N = 7;
var GAL_SI = /park|garden|temple|pagoda|shrine|beach|palace|mosque|bridge|tower|skyscraper|island|\blakes?\b|\bbay\b|\bcove|waterfall|market|square|plaza|fort\b|fortress|citadel|cathedral|church|basilica|abbey|monastery|volcano|mountain|\bhills?\b|\bpeak|cave|cliff|canyon|gorge|glacier|fjord|geyser|desert|dune|historic|landmark|resort|monument|museum|gallery|opera|theat|street|avenue|neighbou?rhood|quarter|old town|heritage|scenic|landscape|river|forest|jungle|reserve|castle|mausoleum|mascot|village|canal|\bzoo\b|aquarium|rice|terrace|viewpoint|observation|\bpier\b|harbou?r|lagoon|reef|ruins|archaeolog|complex|statue|fountain|amusement|lighthouse|windmill|vineyard/i;
var GAL_NI = /airport|universit|school|college|hospital|station|stadium|company|\bbank\b|agency|district|province|regency|planning area|\bwards?\b|commune|municipal|battle|\bwar\b|dynasty|election|summit|parliament|ministry|court|railway|metro|\bline\b|embassy|prison|race track|circuit|exchange|academy|institute|murder|attack|disaster|office|countr|\bcity\b|\btown\b|capital|newspaper|airline|police|festival|people|language|footbal|\bteam\b|organi[sz]ation|headquarters|cemetery|protected area of|^place in/i;
/* animals i plantes de prop, vehicles, menjar, interiors, gent… */
var GAL_FORA = /\([A-Z][a-z]+ [a-z]{3,}( [a-z]{3,})?\)|butterfl|dragonfl|damselfl|grasshopper|spider|beetle|\bbirds?\b|\bcrow\b|corvus|passer |heron|\bcats?\b|\bdogs?\b|tiger|meerkat|macaque|monkey|goats?\b|\bfish\b|insect|caterpillar|flower|fruit|orchid|mushroom|\bbus(es)?\b|taxi|\bcars?\b|truck|train|locomotive|\bmrt\b|\blrt\b|metro|subway|aircraft|airplane|boeing|airbus|airport|terminal|station|\bga\b|bahnhof|\bgare\b|estaci[oó]|embassy|ambasada|hospital|hotel room|lounge|corridor|toilet|bathroom|kitchen|food|dish|meal|menu|noodle|\brice dish|soup|coffee|\btea\b|dessert|cuisine|restaurant|portrait|concert|singer|president|minister|meeting|conference|soldier|police|protest|construction|abandoned|traffic|\bsign(s|age|board)?\b|plaque|poster|\bstamp|\bcoin|painting|drawing|engraving|sketch|postcard|old photo|\b1[89]\d\d\b|\b18th|\b19th|black.and.white|\bbw\b|nasa|aerial view of the airport|street seller|vendor|worker|children|\bboys?\b|\bgirls?\b|\bwom[ae]n\b|\bm[ae]n\b|tomb|grave|interior/i;

function galDe(c){ var g = GALS[clauFoto(c)], f = fotoDe(c); return g && g.F && g.F.length ? g.F : f ? [f] : []; }
function desaGal(c, F){ GALS[clauFoto(c)] = { t: Date.now(), F: F }; var K = Object.keys(GALS); if (K.length > 90) K.sort(function(a, b){ return GALS[a].t - GALS[b].t; }).slice(0, 25).forEach(function(k){ delete GALS[k]; });
  try { localStorage.setItem('vw-gal1', JSON.stringify(GALS)); } catch (e) { } return F; }
/* cal buscar-les? Si l'altra vegada en van sortir poques, es torna a provar al cap d'una setmana */
function calGal(c){ var g = GALS[clauFoto(c)]; return !g || (g.F.length < 4 && Date.now() - g.t > 6048e5) || Date.now() - g.t > 15552e6; }

/* P = [lat, lon], on és el lloc (si se sap) */
function buscaGal(c, P){
  var k = clauFoto(c); if (GALS_ARA[k]) return GALS_ARA[k];
  var noms = nomsFoto(c), nom = noms[noms.length - 1], clau = pla(nom), x0 = P ? null : onEs(c), gran = REGIO.test(String(c).trim()), r = gran ? 45 : 18, fallen = 0; if (x0) P = [x0.lat, x0.lon];
  var on = P ? P[0].toFixed(3) + ',' + P[1].toFixed(3) : '', prop = function(km){ return 'nearcoord:' + km + 'km,' + on; }, buit = function(){ fallen++; return []; }, ordre = function(q){ return (q.pages || []).sort(function(a, b){ return a.index - b.index; }); };
  /* 1. el que hi ha per veure, del més conegut al menys */
  var veure = on ? wikiQ('en.wikipedia.org', 'generator=search&gsrlimit=50&prop=pageimages%7Cdescription%7Clanglinks&lllang=ca&lllimit=50&piprop=name&pilimit=50&gsrsearch=' + encodeURIComponent(prop(r))).then(function(q){
    return ordre(q).filter(function(p){ var d = p.description || ''; return p.pageimage && GAL_SI.test(d) && !GAL_NI.test(d) && !FOTO_NO.test(p.pageimage); }).slice(0, 18).map(function(p, i){ var ca = ((p.langlinks || [])[0] || {}).title;
      return { t: 'File:' + p.pageimage.replace(/_/g, ' '), n: galNom(ca || p.title, c), e: p.title, v: 10 - i * .3 - (/museum|gallery|theat|opera/i.test(p.description) ? 1.6 : 0) + (/beach|island|\bbay\b|lake|waterfall|mountain|volcano|garden|temple|pagoda|landmark|landscape|scenic|heritage/i.test(p.description) ? .8 : 0) }; }); }).catch(buit) : Promise.resolve([]);
  /* 2. les reconegudes com a bones, fetes allà */
  var bones = on ? wikiQ('commons.wikimedia.org', 'generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch=' + encodeURIComponent(prop(gran ? 30 : 12) + ' haswbstatement:P6731=Q63348069|P6731=Q63348049|P6731=Q63348040')).then(function(q){ return ordre(q).map(function(p, i){ return { t: p.title, v: 4 - i * .04 }; }); }).catch(buit) : Promise.resolve([]);
  /* 3. les de la guia */
  var guia = wikiQ(WV, 'prop=images%7Ccoordinates&imlimit=500&titles=' + encodeURIComponent(noms.join('|'))).then(function(q){ return [].concat.apply([], (q.pages || []).filter(function(p){ return !p.missing && !(wikiDist(p, P) > 150); }).map(function(p){ return (p.images || []).map(function(m){ return { t: m.title, v: 3 }; }); })); }).catch(buit);
  return GALS_ARA[k] = Promise.all([veure, bones, guia]).then(function(R){
    var S = R[0], net = function(L, n){ return L.filter(function(x){ return !FOTO_NO.test(x.t) && !/banner/i.test(x.t) && !GAL_FORA.test(x.t); }).slice(0, n); };
    // el títol d'una foto diu què s'hi veu? Si hi surt un dels llocs de la llista, en porta el nom
    var diu = function(x){ var t = pla(x.t); var y = S.filter(function(s){ var e = pla(s.e).replace(/\s*[,(].*$/, ''); return e.length > 5 && t.indexOf(e) >= 0; })[0]; if (y) { x.n = y.n; x.v += 1.5; } if (FOTO_MES.test(x.t)) x.v += 2; if (clau && t.indexOf(clau) >= 0) x.v += 1; if (FOTO_MENYS.test(x.t)) x.v -= 4; return x; };
    var L = S.concat(net(R[1], 22).map(diu)); L = L.concat(net(R[2], 50 - L.length).map(diu)); return galInfo(L, 1000); }).then(function(L){
    if (L.length >= 7 || !on) return L;
    return wikiQ('commons.wikimedia.org', 'generator=geosearch&ggsnamespace=6&ggslimit=50&ggsradius=10000&ggscoord=' + P[0] + '%7C' + P[1]).then(function(q){ return galInfo((q.pages || []).filter(function(p){ return !FOTO_NO.test(p.title) && !GAL_FORA.test(p.title); }).map(function(p){ return { t: p.title, v: (FOTO_MES.test(p.title) ? 2 : 0) + (pla(p.title).indexOf(clau) >= 0 ? 1 : 0) - (FOTO_MENYS.test(p.title) ? 4 : 0) }; }), 1200); }, buit).then(function(M){ return L.concat(M.filter(function(x){ return !L.some(function(y){ return y.t === x.t; }); })); }); })
  .then(function(L){ L = L.sort(function(a, b){ return b.v - a.v; }).slice(0, 26); return Promise.all(L.map(function(x){ return galViva(x.f).then(function(z){ x.z = z; }); })).then(function(){ return L; }); })
  .then(function(L){ delete GALS_ARA[k]; if (!L.length && fallen > 1) throw new Error('sense connexió');
    // les més vives, primer. Fora els dibuixos, els mapes i els rètols (gairebé tot d'un sol color) i, si en queden prou, les grises i les molt fosques
    L = L.filter(function(x){ return !x.z || x.z[2] < .42; }); var B = L.filter(function(x){ return !x.z || (x.z[0] >= 15 && x.z[1] >= 36); }); if (B.length >= 4) L = B; L.forEach(function(x){ if (x.z) x.v += Math.max(-2.2, Math.min(2.4, (x.z[0] - 34) / 12)); });
    var F = galTria(L, clau, GAL_N).map(function(x){ if (x.n) x.f.n = x.n; return x.f; }), f = fotoDe(c);
    if (f && !f.g && F.length < 4 && !F.some(function(x){ return x.p === f.p; })) F.unshift(f); if (F.length && (!f || f.g)) desaFoto(c, Object.assign({}, F[0]));   // si no en tenia cap de seva, ja la té
    return desaGal(c, F); }, function(e){ delete GALS_ARA[k]; throw e; }); }
/* «Temple of Literature, Hanoi» → «Temple of Literature». Si es diu igual que el lloc, res: ja ho posa al costat */
function galNom(t, c){ var n = String(t).replace(/\s*\([^)]*\)\s*$/, '').split(/,\s/)[0].trim(), a = pla(n), b = nomsFoto(c).map(pla); return b.indexOf(a) >= 0 ? '' : n.slice(0, 60); }
/* mida, autor i llicència de cadascuna. Només les prou grans i apaïsades */
function galInfo(L, min){ var T = []; L.forEach(function(x){ if (T.indexOf(x.t) < 0) T.push(x.t); }); T = T.slice(0, 50); if (!T.length) return Promise.resolve([]);
  return wikiQ('commons.wikimedia.org', 'prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName%7CAssessments%7CDateTimeOriginal&iiurlwidth=960&titles=' + encodeURIComponent(T.join('|'))).then(function(q){ var nou = {}, I = {}, ja = {}, net = function(x){ return String(x && x.value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70); };
    (q.normalized || []).concat(q.redirects || []).forEach(function(x){ nou[x.from] = x.to; }); (q.pages || []).forEach(function(p){ I[p.title] = (p.imageinfo || [])[0]; });
    return L.map(function(x){ var t = x.t; for (var i = 0; i < 4 && nou[t]; i++) t = nou[t]; var z = I[t], m = z && z.extmetadata || {}, r = z ? z.width / z.height : 0, s = net(m.Assessments), any = (net(m.DateTimeOriginal).match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1];
      if (!z || ja[t] || !/jpe?g|webp/.test(z.mime || '') || z.width < min || r < 1.12 || r > 3.3 || (any && any < 1996) || !/^https:\/\/[\w.-]+\.wikimedia\.org\//.test(z.thumburl || '')) return null; ja[t] = 1;
      x.v += (/featured|poty|potd/.test(s) ? 3 : /quality/.test(s) ? 2 : /valued/.test(s) ? 1 : 0) + (r > 1.3 && r < 2.3 ? .4 : 0);
      x.f = { u: z.thumburl.split('?')[0], p: /^https:\/\/commons\.wikimedia\.org\//.test(z.descriptionurl || '') ? z.descriptionurl : 'https://commons.wikimedia.org/', a: net(m.Artist), l: net(m.LicenseShortName) }; return x; }).filter(Boolean); }); }
/* les millors, sense que se n'assemblin gaire dues: les que diuen el mateix al nom baixen */
function galTria(L, clau, n){ var mots = function(x){ return pla((x.n || '') + ' ' + (x.e || '') + ' ' + x.t.replace(/^File:|\.\w+$/g, '')).split(/[^a-z0-9]+/).filter(function(w){ return w.length > 3 && !/^\d+$/.test(w) && clau.indexOf(w) < 0 && !GAL_COMU.test(w); }); }, T = []; L.forEach(function(x){ x.m = mots(x); });
  while (T.length < n && L.length) { L.sort(function(a, b){ return b.v - a.v; }); var x = L.shift(); if (x.v < (T.length < 4 ? -2 : 1)) break; T.push(x); L.forEach(function(y){ y.v -= 2.6 * Math.min(2, y.m.filter(function(w){ return x.m.indexOf(w) >= 0; }).length); }); } return T; }
var GAL_COMU = /^(view|from|with|over|night|sunset|sunrise|panorama|indonesia|vietnam|thailand|malaysia|province|island|temple|city|town|park|beach|south|north|east|west|central|national|great|near|during|skyline|aerial)$/;
/* com n'és de viva: [colors, llum, quina part és tota del mateix color]. Es mira en molt petit (uns 5 kB cadascuna) */
function galViva(f){ return new Promise(function(ok){ var x = new Image(), t = setTimeout(function(){ ok(null); }, 6000), fi = function(v){ clearTimeout(t); ok(v); }; x.crossOrigin = 'anonymous'; x.onerror = function(){ fi([0, 0, 1]); };
    x.onload = function(){ try { var w = 60, h = 40, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = w; cv.height = h; g.drawImage(x, 0, 0, w, h); var d = g.getImageData(0, 0, w, h).data, n = w * h, a = 0, b = 0, a2 = 0, b2 = 0, l = 0, C = {}, mx = 0;
      for (var i = 0; i < d.length; i += 4) { var rg = d[i] - d[i + 1], yb = (d[i] + d[i + 1]) / 2 - d[i + 2], k = (d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4); a += rg; b += yb; a2 += rg * rg; b2 += yb * yb; l += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; C[k] = (C[k] || 0) + 1; if (C[k] > mx) mx = C[k]; } a /= n; b /= n;
      fi([Math.round(Math.sqrt(Math.max(0, a2 / n - a * a) + Math.max(0, b2 / n - b * b)) + .3 * Math.sqrt(a * a + b * b)), Math.round(l / n), Math.round(mx / n * 100) / 100]); } catch (e) { fi(null); } }; x.src = f.u.replace(/\/\d+px-/, '/120px-'); }); }

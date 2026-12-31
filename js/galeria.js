/* =================== LES FOTOS DE CADA DESTINACIÓ ===================
   Al mapa, cada parada té una tria de fotos que van passant soles: a la fitxa (també es poden passar amb el dit) i, de mica en mica, als punts rodons.
   D'on surten, sempre de llicència lliure i amb el seu autor:
     1. el que més es visita per allà: els articles de la Viquipèdia que són a prop, del més llegit al menys, amb el nom del que s'hi veu
     2. les fotos de Wikimedia Commons fetes allà mateix i reconegudes com a bones
     3. les de la guia de viatges Wikivoyage
     4. si encara en falten, les altres que s'han fet a prop
   Només s'hi envia el nom del lloc i les coordenades. Es busquen un sol cop i queden desades en aquest dispositiu. */
try { localStorage.removeItem('vw-gal1'); } catch (e) { }
var GALS = (function(){ try { return JSON.parse(localStorage.getItem('vw-gal2') || '{}') || {}; } catch (e) { return {}; } })(), GALS_ARA = {}, GAL_N = 7;
var GAL_SI = /park|garden|temple|pagoda|shrine|beach|palace|mosque|bridge|tower|skyscraper|island|\blakes?\b|\bbay\b|\bcove|waterfall|market|square|plaza|fort\b|fortress|citadel|cathedral|church|basilica|abbey|monastery|volcano|mountain|\bhills?\b|\bpeak|cave|cliff|canyon|gorge|glacier|fjord|geyser|desert|dune|historic|landmark|resort|monument|museum|gallery|opera|theat|street|avenue|neighbou?rhood|quarter|old town|heritage|scenic|landscape|river|forest|jungle|reserve|castle|mausoleum|mascot|village|canal|\bzoo\b|aquarium|rice|terrace|viewpoint|observation|\bpier\b|harbou?r|lagoon|reef|ruins|archaeolog|complex|statue|fountain|amusement|lighthouse|windmill|vineyard|arts cent|cultural cent|observatory|promenade|waterfront|cable car|national park/i;
var GAL_NI = /airport|universit|school|college|hospital|station|stadium|company|\bbank\b|agency|district|province|regency|planning area|\bwards?\b|commune|municipal|battle|\bwar\b|dynasty|election|summit|parliament|ministry|court|railway|metro|\bline\b|embassy|prison|race track|circuit|exchange|academy|institute|murder|attack|disaster|office|countr|\bcity\b|\btown\b|capital|newspaper|airline|police|festival|people|language|footbal|\bteam\b|organi[sz]ation|headquarters|cemetery|protected area of|^place in/i;
/* animals i plantes de prop (també amb el nom en llatí: «Ixora coccinea 01.jpg»), vehicles, menjar, interiors, gent… */
var GAL_BITXO = /^File:[A-Z][a-z]{3,}[ _](?!della|sulla|dalla|nella|santa|nueva|antigu?a|vella|nova\b|panoram|area\b|plaza|pla[çcz]a|costa|villa)[a-z]{3,}(us|a|um|is|ii|ae|ens|ans)([ _][a-z]{4,}(us|a|um|is|ii|ae|ens))?([ _]*[@(\-–.,\d]|[ _](in|at|from|male|female|flower|leaf|Bali|[A-Z]))/, GAL_CAT = /\b(aves|birds?|insects?|butterfl\w+|moths?|spiders?|reptiles?|lizards?|snakes?|amphibians?|mammals?|animals?|fauna|fish(es)?|flowers?|inflorescences?|flora|plantae|orchids?|fungi|mushrooms?|molluscs?|gastropods?|shells|fruits?|cars|buses|trucks|locomotives|tugboats|imo \d+|ships by|people|portraits?|men|women|children|food|dishes|cuisine|drinks|interiors?)\b/i;
var GAL_FORA = /\([A-Z][a-z]+ [a-z]{3,}( [a-z]{3,})?\)|butterfl|dragonfl|damselfl|grasshopper|spider|beetle|\bbirds?\b|\bcrow\b|corvus|passer |heron|\bcats?\b|\bdogs?\b|tiger|meerkat|macaque|monkey|goats?\b|\bfish\b|insect|caterpillar|flower|fruit|orchid|mushroom|\bbus(es)?\b|taxi|\bcars?\b|truck|train|locomotive|\bimo[ _]?\d|\bmrt\b|\blrt\b|metro|subway|aircraft|airplane|boeing|airbus|airport|terminal|station|\bga\b|bahnhof|\bgare\b|estaci[oó]|embassy|ambasada|hospital|hotel room|lounge|corridor|toilet|bathroom|kitchen|food|dish|meal|menu|noodle|\brice dish|soup|coffee|\btea\b|dessert|cuisine|restaurant|\bb[uú]n[ _]|\bph[oở]\b|b[aá]nh m|\bnasi\b|portrait|concert|singer|president|minister|meeting|conference|soldier|police|protest|construction|abandoned|traffic|\bsign(s|age|board)?\b|plaque|poster|\bstamp|\bcoin|painting|drawing|engraving|sketch|postcard|old photo|\b1[89]\d\d\b|\b18th|\b19th|black.and.white|\bbw\b|nasa|aerial view of the airport|street seller|vendor|worker|children|\bboys?\b|\bgirls?\b|\bwom[ae]n\b|\bm[ae]n\b|tomb|grave|interior/i;

function galDe(c){ var g = GALS[clauFoto(c)], f = fotoDe(c); return g && g.F && g.F.length ? g.F : f ? [f] : []; }
function desaGal(c, F, P){ GALS[clauFoto(c)] = { t: Date.now(), F: F, on: P ? [+P[0].toFixed(2), +P[1].toFixed(2)] : null }; var K = Object.keys(GALS); if (K.length > 90) K.sort(function(a, b){ return GALS[a].t - GALS[b].t; }).slice(0, 25).forEach(function(k){ delete GALS[k]; });
  try { localStorage.setItem('vw-gal2', JSON.stringify(GALS)); } catch (e) { } return F; }
/* cal buscar-les? Si l'altra vegada en van sortir poques, es torna a provar al cap d'una setmana; i si s'ha corregit on és el lloc, també */
function calGal(c, P){ var g = GALS[clauFoto(c)]; return !g || (P && g.on && km(P, g.on) > 40) || (g.F.length < 4 && Date.now() - g.t > 6048e5) || Date.now() - g.t > 15552e6; }

/* P = [lat, lon], on és el lloc (si se sap) */
function buscaGal(c, P){
  var k = clauFoto(c); if (GALS_ARA[k]) return GALS_ARA[k];
  var noms = nomsFoto(c), nom = noms[noms.length - 1], clau = pla(nom), x0 = P ? null : onEs(c), gran = REGIO.test(String(c).trim()), r = gran ? 45 : 18, fallen = 0, noms1 = []; if (x0) P = [x0.lat, x0.lon];
  var on = P ? P[0].toFixed(3) + ',' + P[1].toFixed(3) : '', prop = function(km){ return 'nearcoord:' + km + 'km,' + on; }, buit = function(){ fallen++; return []; }, ordre = function(q){ return (q.pages || []).sort(function(a, b){ return a.index - b.index; }); };
  /* 1. el que hi ha per veure, del més conegut al menys */
  var veure = on ? wikiQ('en.wikipedia.org', 'generator=search&gsrlimit=50&prop=pageimages%7Cdescription%7Clanglinks&lllang=ca&lllimit=50&piprop=name&pilimit=50&gsrsearch=' + encodeURIComponent(prop(r))).then(function(q){
    var B = ordre(q).filter(function(p){ var d = galQue(p); return GAL_SI.test(d) && !GAL_NI.test(d); }), nom = function(p){ return galNom(((p.langlinks || [])[0] || {}).title || p.title, c); };
    noms1 = B.map(function(p){ return { n: nom(p), k: galNucli(p.title, clau), m: galMena(p.title) }; }).filter(function(x){ return x.n; }).sort(function(a, b){ return b.k.length - a.k.length; });
    return B.filter(function(p){ return p.pageimage && !FOTO_NO.test(p.pageimage); }).slice(0, 18).map(function(p, i){ var d = galQue(p);
      return { t: 'File:' + p.pageimage.replace(/_/g, ' '), n: nom(p), e: p.title, v: 10 - i * .3 - (/museum|gallery|theat|opera/i.test(d) ? 1.6 : 0) + (/beach|island|\bbay\b|lake|waterfall|mountain|volcano|garden|temple|pagoda|landmark|landscape|scenic|heritage/i.test(d) ? .8 : 0) }; }); }).catch(buit) : Promise.resolve([]);
  /* 2. les reconegudes com a bones, fetes allà */
  var bones = on ? wikiQ('commons.wikimedia.org', 'generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch=' + encodeURIComponent(prop(gran ? 30 : 12) + ' haswbstatement:P6731=Q63348069|P6731=Q63348049|P6731=Q63348040')).then(function(q){ return ordre(q).map(function(p, i){ return { t: p.title, v: 4 - i * .04 }; }); }).catch(buit) : Promise.resolve([]);
  /* 3. les de la guia */
  var guia = wikiQ(WV, 'prop=images%7Ccoordinates&imlimit=500&titles=' + encodeURIComponent(noms.join('|'))).then(function(q){ return [].concat.apply([], (q.pages || []).filter(function(p){ return !p.missing && !(wikiDist(p, P) > 150); }).map(function(p){ return (p.images || []).map(function(m){ return { t: m.title, v: 3 }; }); })); }).catch(buit);
  return GALS_ARA[k] = Promise.all([veure, bones, guia]).then(function(R){
    var S = R[0], net = function(L, n){ return L.filter(function(x){ return !FOTO_NO.test(x.t) && !/banner/i.test(x.t) && !GAL_FORA.test(x.t) && !GAL_BITXO.test(x.t); }).slice(0, n); };
    // el títol d'una foto diu què s'hi veu? Si hi surt un dels llocs que hi ha a prop, en porta el nom
    var diu = function(x){ var t = pla(x.t), z = ' ' + t.replace(/^file:/, '').replace(/[^a-z0-9]+/g, ' ') + ' ', M = galMena(x.t), y = noms1.filter(function(s){ return z.indexOf(' ' + s.k + ' ') >= 0 && (!s.m.length || !M.length || s.m.some(function(w){ return M.indexOf(w) >= 0; })); })[0]; if (y) { x.n = y.n; x.v += 1.5; } if (FOTO_MES.test(x.t)) x.v += 2; if (clau && t.indexOf(clau) >= 0) x.v += 1; if (FOTO_MENYS.test(x.t)) x.v -= 4; return x; };
    var L = S.concat(net(R[1], 22).map(diu)); L = L.concat(net(R[2], 50 - L.length).map(diu)); return galInfo(L, 1000); }).then(function(L){
    if (L.length >= 7 || !on) return L;
    return wikiQ('commons.wikimedia.org', 'generator=geosearch&ggsnamespace=6&ggslimit=50&ggsradius=10000&ggscoord=' + P[0] + '%7C' + P[1]).then(function(q){ return galInfo((q.pages || []).filter(function(p){ return !FOTO_NO.test(p.title) && !GAL_FORA.test(p.title) && !GAL_BITXO.test(p.title); }).map(function(p){ return { t: p.title, v: (FOTO_MES.test(p.title) ? 2 : 0) + (pla(p.title).indexOf(clau) >= 0 ? 1 : 0) - (FOTO_MENYS.test(p.title) ? 4 : 0) }; }), 1200); }, buit).then(function(M){ return L.concat(M.filter(function(x){ return !L.some(function(y){ return y.t === x.t; }); })); }); })
  .then(function(L){ L = L.sort(function(a, b){ return b.v - a.v; }).slice(0, 22); return Promise.all(L.map(function(x){ return galViva(x.f).then(function(z){ x.z = z; }); })).then(function(){ return L; }); })
  .then(function(L){ delete GALS_ARA[k]; if (!L.length && fallen > 1) throw new Error('sense connexió');
    // les més vives, primer. Fora els dibuixos, els mapes i els rètols (gairebé tot d'un sol color) i, si en queden prou, les grises i les molt fosques
    L = L.filter(function(x){ return !x.z || x.z[2] < .42; }); var B = L.filter(function(x){ return !x.z || (x.z[0] >= 15 && x.z[1] >= 36); }); if (B.length >= 4) L = B; L.forEach(function(x){ if (x.z) x.v += Math.max(-2.2, Math.min(2.4, (x.z[0] - 34) / 12)); });
    var F = galTria(L, clau, GAL_N).map(function(x){ if (x.n) x.f.n = x.n; return x.f; }), f = fotoDe(c);
    if (f && !f.g && F.length < 4 && !F.some(function(x){ return x.p === f.p; })) F.unshift(f); if (F.length && (!f || f.g)) desaFoto(c, Object.assign({}, F[0]));   // si no en tenia cap de seva, ja la té
    return desaGal(c, F, P); }, function(e){ delete GALS_ARA[k]; throw e; }); }
/* què és, segons la Viquipèdia, sense dir on: «Landmark in Ho Chi Minh City, Vietnam» → «Landmark» */
function galQue(p){ return String(p.description || '').split(/ (?:in|near|at) (?=[A-Z]|the |central |northern |southern |eastern |western )/)[0]; }
/* el que distingeix un nom: «The Fullerton Hotel Singapore» → «fullerton», «Tràng An Scenic Landscape Complex» → «trang an». Es treuen les paraules corrents (i el nom del lloc) del davant i del darrere */
var GAL_GEN = /^(the|of|and|at|in|national|museum|temple|pagoda|church|cathedral|basilica|bridge|tower|parks?|gardens?|palace|market|lake|river|beach|islands?|street|road|square|house|building|hotel|resort|complex|scenic|landscape|mosque|fort|fortress|city|province|ancient|historic|old|new|great|royal|imperial|grand|central|north|south|east|west|area|site|centre|center|nature|reserve|mount|bay|capital|town)$/;
function galNucli(t, clau){ var L = clau.split(/[^a-z0-9]+/), M = pla(t).replace(/\([^)]*\)|,.*$/g, ' ').split(/[^a-z0-9]+/).filter(Boolean), N = M.slice(), gen = function(w){ return GAL_GEN.test(w) || L.indexOf(w) >= 0; }; while (N.length && gen(N[0])) N.shift(); while (N.length && gen(N[N.length - 1])) N.pop(); N = N.join(' '); return N.length > 4 ? N : M.join(' '); }
/* quina mena de lloc diu un nom: la platja de Bãi Cháy no és el pont de Bãi Cháy */
function galMena(t){ return pla(t).match(/bridge|beach|tower|park|garden|museum|temple|pagoda|church|cathedral|basilica|hotel|resort|market|lake|palace|mosque|street|river|waterfall|cave|island|bay\b|hill|mountain|volcano|square/g) || []; }
/* «Temple of Literature, Hanoi» → «Temple of Literature». Si es diu igual que el lloc, res: ja ho posa al costat */
function galNom(t, c){ var n = String(t).replace(/\s*\([^)]*\)\s*$/, '').split(/,\s/)[0].trim(), a = pla(n), b = nomsFoto(c).map(pla); return b.indexOf(a) >= 0 ? '' : n.slice(0, 60); }
/* mida, autor i llicència de cadascuna. Només les prou grans i apaïsades */
function galInfo(L, min){ var T = []; L.forEach(function(x){ if (T.indexOf(x.t) < 0) T.push(x.t); }); T = T.slice(0, 50); if (!T.length) return Promise.resolve([]);
  return wikiQ('commons.wikimedia.org', 'prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName%7CAssessments%7CDateTimeOriginal%7CCategories&iiurlwidth=960&titles=' + encodeURIComponent(T.join('|'))).then(function(q){ var nou = {}, I = {}, ja = {}, net = function(x){ return String(x && x.value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70); };
    (q.normalized || []).concat(q.redirects || []).forEach(function(x){ nou[x.from] = x.to; }); (q.pages || []).forEach(function(p){ I[p.title] = (p.imageinfo || [])[0]; });
    return L.map(function(x){ var t = x.t; for (var i = 0; i < 4 && nou[t]; i++) t = nou[t]; var z = I[t], m = z && z.extmetadata || {}, r = z ? z.width / z.height : 0, s = net(m.Assessments), any = (net(m.DateTimeOriginal).match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1];
      if (!z || ja[t] || !/jpe?g|webp/.test(z.mime || '') || z.width < min || r < 1.12 || r > 3.3 || (any && any < 1996) || (!x.e && GAL_CAT.test(String(m.Categories && m.Categories.value || ''))) || !/^https:\/\/[\w.-]+\.wikimedia\.org\//.test(z.thumburl || '')) return null; ja[t] = 1;
      x.v += (/featured|poty|potd/.test(s) ? 3 : /quality/.test(s) ? 2 : /valued/.test(s) ? 1 : 0) + (r > 1.3 && r < 2.3 ? .4 : 0);
      x.f = { u: z.thumburl.split('?')[0], p: /^https:\/\/commons\.wikimedia\.org\//.test(z.descriptionurl || '') ? z.descriptionurl : 'https://commons.wikimedia.org/', a: net(m.Artist), l: net(m.LicenseShortName), w: z.width }; return x; }).filter(Boolean); }); }
/* les millors, sense que se n'assemblin gaire dues: les que diuen el mateix al nom baixen */
function galTria(L, clau, n){ var mots = function(x){ return pla((x.n || '') + ' ' + (x.e || '') + ' ' + x.t.replace(/^File:|\.\w+$/g, '')).split(/[^a-z0-9]+/).filter(function(w){ return w.length > 3 && !/^\d+$/.test(w) && clau.indexOf(w) < 0 && !GAL_COMU.test(w); }); }, T = []; L.forEach(function(x){ x.m = mots(x); });
  while (T.length < n && L.length) { L.sort(function(a, b){ return b.v - a.v; }); var x = L.shift(); if (x.v < (T.length < 4 ? -2 : 1)) break; T.push(x); L.forEach(function(y){ y.v -= 2.6 * Math.min(2, y.m.filter(function(w){ return x.m.indexOf(w) >= 0; }).length) + (x.n && x.n === y.n ? 2 : 0); }); } return T; }
var GAL_COMU = /^(view|from|with|over|night|sunset|sunrise|panorama|indonesia|vietnam|thailand|malaysia|province|island|temple|city|town|park|beach|south|north|east|west|central|national|great|near|during|skyline|aerial)$/;
/* com n'és de viva: [colors, llum, quina part és tota del mateix color]. Es mira en molt petit (uns 5 kB cadascuna) */
function galViva(f){ return new Promise(function(ok){ var x = new Image(), t = setTimeout(function(){ ok(null); }, 6000), fi = function(v){ clearTimeout(t); ok(v); }; x.crossOrigin = 'anonymous'; x.onerror = function(){ fi([0, 0, 1]); };
    x.onload = function(){ try { var w = 60, h = 40, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = w; cv.height = h; g.drawImage(x, 0, 0, w, h); var d = g.getImageData(0, 0, w, h).data, n = w * h, a = 0, b = 0, a2 = 0, b2 = 0, l = 0, C = {}, mx = 0;
      for (var i = 0; i < d.length; i += 4) { var rg = d[i] - d[i + 1], yb = (d[i] + d[i + 1]) / 2 - d[i + 2], k = (d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4); a += rg; b += yb; a2 += rg * rg; b2 += yb * yb; l += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; C[k] = (C[k] || 0) + 1; if (C[k] > mx) mx = C[k]; } a /= n; b /= n;
      fi([Math.round(Math.sqrt(Math.max(0, a2 / n - a * a) + Math.max(0, b2 / n - b * b)) + .3 * Math.sqrt(a * a + b * b)), Math.round(l / n), Math.round(mx / n * 100) / 100]); } catch (e) { fi(null); } }; x.src = f.u.replace(/\/\d+px-/, '/120px-'); }); }

/* ---------- la galeria ----------
   Passa sola, amb una fosa, i també amb el dit (o amb les fletxes, a l'ordinador): llavors s'espera una estona. Tocant una foto s'obre sencera. */
var GAL_QUIET = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
function galMida(f, w){ var u = String(f.u || ''); return f.w && w > 960 && f.w > w ? u.replace(/\/\d+px-/, '/' + w + 'px-') : u; }
function galHtml(c, gran){ var b = function(a, t, i){ return '<button type="button" class="gf-a" data-ga="' + a + '" aria-label="' + t + '">' + i + '</button>'; };
  return '<div class="gf una' + (gran ? ' gran' : '') + '" role="group" aria-label="Fotos ' + esc(deN(c)) + '"><div class="gf-r" tabindex="0"></div><span class="gf-p" aria-hidden="true"></span><span class="gf-t"><a class="rv-cred" target="_blank" rel="noopener noreferrer" aria-label="Autor i llicència de la foto" hidden>©</a><b></b></span>' + b(-1, 'Foto anterior', '‹') + b(1, 'Foto següent', '›') + '</div>'; }
/* gl = l'element de galHtml · c = el lloc · op: P (on és), ms (cada quant passa; 0 = no passa sola), i (per quina es comença), gran (sencera), en (quan en surt una), toca (quan se'n toca una), F0 (les que van davant: les de l'allotjament) */
function galEngega(gl, c, op){
  var r = gl.querySelector('.gf-r'), pp = gl.querySelector('.gf-p'), cr = gl.querySelector('.rv-cred'), tt = gl.querySelector('.gf-t b'), F = [], i = -1, t = null, espera = 0, ms = GAL_QUIET ? 0 : op.ms || 0, fills = function(e, f){ Array.prototype.forEach.call(e.children, f); };
  var w = op.gran ? (window.innerWidth * (window.devicePixelRatio || 1) > 1400 ? 1920 : 1280) : 960; if (ms) gl.style.setProperty('--ms', ms + 'ms');
  var carrega = function(n){ var s = r.children[n], im = s && s.firstChild; if (im && F[n].h) im.referrerPolicy = 'no-referrer'; if (im && !im.getAttribute('src')) im.src = galMida(F[n], w); return im; }, feta = function(im){ return im && im.complete && im.naturalWidth > 0; };
  var alLloc = function(){ r.scrollLeft = i * r.clientWidth; };
  var posa = function(n){ i = n; var f = F[n]; fills(r, function(s, j){ s.classList.toggle('ara', j === n); }); fills(pp, function(s, j){ s.className = j < n ? 'fet' : j === n ? 'ara' : ''; });
    if (f.p) cr.href = f.p; cr.title = f.h ? f.aut : autorFoto(f); cr.hidden = !f.p; tt.innerHTML = (f.h ? ico('bed') : '') + esc(f.n || ''); carrega(n); if (F.length > 1) { carrega((n + 1) % F.length); if (!ms) carrega((n - 1 + F.length) % F.length); } compta(ms); if (op.en) op.en(f, n, F); };
  // la que hi havia es queda a sobre i es va fent transparent
  var fosa = function(im){ if (!feta(im) || GAL_QUIET) return; var g = im.cloneNode(); g.className = 'gf-fos'; g.style.transform = getComputedStyle(im).transform; gl.insertBefore(g, r.nextSibling); void g.offsetWidth; g.classList.add('fora'); setTimeout(function(){ g.remove(); }, 900); };
  var va = function(n){ n = (n + F.length) % F.length; if (n === i || !F[n]) return; var s = r.children[i]; if (s) fosa(s.firstChild); posa(n); alLloc(); };
  var compta = function(d){ clearTimeout(t); if (!ms || F.length < 2) return; t = setTimeout(function(){ if (!gl.isConnected) return; if (document.hidden || Date.now() < espera || !feta(carrega((i + 1) % F.length))) { compta(400); return; } gl.classList.remove('ma'); va(i + 1); }, d); };
  var ma = function(x){ espera = Date.now() + x; gl.classList.add('ma'); compta(ms); };   // algú l'està mirant: que no se li mogui
  var treu = function(im){ var n = Array.prototype.indexOf.call(r.children, im.parentNode); if (n < 0) return; F.splice(n, 1); im.parentNode.remove(); if (pp.lastChild) pp.lastChild.remove(); if (!F.length) { cr.hidden = true; tt.textContent = ''; i = -1; return; } gl.classList.toggle('una', F.length < 2); if (n < i) i--; posa(Math.min(i, F.length - 1)); alLloc(); };
  var omple = function(N, n){ if (op.F0) N = op.F0.concat(N); if (!N.length || !gl.isConnected) return; var ara = F[i], im0 = ara && r.children[i].firstChild, k = ara ? N.map(function(f){ return f.u; }).indexOf(ara.u) : n || 0; if (ara && k < 0) fosa(im0); F = N.slice();
    r.innerHTML = F.map(function(f){ return '<span class="gf-s"><img alt="' + esc(f.n || c) + '" decoding="async" draggable="false"></span>'; }).join(''); pp.innerHTML = F.length > 1 ? F.map(function(){ return '<i></i>'; }).join('') : ''; gl.classList.toggle('una', F.length < 2);
    fills(r, function(s){ var im = s.firstChild; im.onload = function(){ im.classList.add('hi'); }; im.onerror = function(){ treu(im); }; }); posa(Math.max(0, Math.min(k, F.length - 1))); if (feta(r.children[i].firstChild)) r.children[i].firstChild.classList.add('hi'); alLloc(); };
  r.addEventListener('scroll', function(){ if (!r.clientWidth || !F.length) return; var n = Math.max(0, Math.min(F.length - 1, Math.round(r.scrollLeft / r.clientWidth))); if (n !== i) posa(n); }, { passive: true });
  r.addEventListener('touchstart', function(){ ma(1e9); }, { passive: true }); ['touchend', 'touchcancel'].forEach(function(x){ r.addEventListener(x, function(){ ma(4500); }, { passive: true }); }); r.addEventListener('wheel', function(e){ if (Math.abs(e.deltaX) > 4) ma(4500); }, { passive: true });
  gl.addEventListener('click', function(e){ var a = e.target.closest('[data-ga]'); if (a) { e.stopPropagation(); ma(4500); va(i + +a.dataset.ga); } else if (e.target.closest('.gf-r') && op.toca && F.length) { e.stopPropagation(); ma(1500); op.toca(i); } });
  gl.addEventListener('keydown', function(e){ var d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && F.length > 1) { e.preventDefault(); ma(4500); va(i + d); } else if (e.key === 'Enter' && e.target === r && op.toca && F.length) { e.preventDefault(); op.toca(i); } });
  var gira = function(){ if (!gl.isConnected) { window.removeEventListener('resize', gira); return; } if (i >= 0) alLloc(); }; window.addEventListener('resize', gira);
  omple(galDe(c), op.i || 0); if (!op.gran && calGal(c, op.P)) { gl.classList.add('cerca'); buscaGal(c, op.P).then(function(N){ omple(N); }, function(){}).then(function(){ gl.classList.remove('cerca'); }); }
  return { va: va }; }
/* les fotos senceres, a tota la pantalla */
function visor(c, n){ var m = $('#modal'), abans = document.activeElement; if (!galDe(c).length) return; OBERT = true;
  m.innerHTML = '<div class="vis" role="dialog" aria-modal="true" aria-label="Fotos ' + esc(deN(c)) + '">' + galHtml(c, true) + '<header><span><b>' + esc(nomCurt(c)) + '</b><small></small></span><button type="button" class="vis-x" aria-label="Tancar">✕</button></header><footer><a target="_blank" rel="noopener noreferrer"></a></footer></div>';
  var v = m.firstChild, s = v.querySelector('small'), a = v.querySelector('footer a'), y0 = null, tanca = function(){ tancar(); if (abans && abans.isConnected) abans.focus({ preventScroll: true }); };
  galEngega(v.querySelector('.gf'), c, { gran: 1, i: n, en: function(f, k, F){ s.textContent = f.n || ''; a.href = f.p; a.textContent = autorFoto(f); } });
  v.querySelector('.vis-x').onclick = tanca; v.querySelector('.gf-r').focus({ preventScroll: true });
  // cap avall amb el dit, es tanca
  v.addEventListener('touchstart', function(e){ y0 = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  v.addEventListener('touchend', function(e){ if (!y0) return; var q = e.changedTouches[0], x = q.clientX - y0[0], y = q.clientY - y0[1]; y0 = null; if (y > 90 && y > 1.7 * Math.abs(x)) tanca(); }, { passive: true }); }
/* baixa les primeres d'un lloc abans d'arribar-hi */
function galPrepara(c){ galDe(c).slice(0, 2).forEach(function(f){ var x = new Image(); x.src = f.u; }); }

/* ---------- fotos que van canviant ----------
   Als punts del mapa i a les franges del calendari: de tant en tant, un dels llocs que es veuen passa a una altra de les seves fotos, amb una fosa (cada lloc, més o menys cada deu segons).
   No si hi ha res obert, si es fa la ruta ni si s'ha demanat estalviar dades o menys animacions */
var GAL_VA = {}, GAL_GIR = 0, GAL_POQUES = GAL_QUIET || !!(navigator.connection && navigator.connection.saveData);
/* la foto que li toca ara a un lloc: la mateixa al mapa i al calendari */
function fotoAra(c){ var n = GAL_VA[clauFoto(c)], F = n == null ? null : galDe(c); return F && F[n] || fotoDe(c); }
function galLlocs(){ var el = $('#mapa'); if (document.hidden || OBERT || (TAB === 'mapa' ? !el || /viatjant|vola|amb-fitxa/.test(el.className) : TAB !== 'cal')) return {};
  var M = {}, alt = window.innerHeight - (petita() ? peuBarra() : 0); $$(TAB === 'mapa' ? '#mapa .mp-f[data-fotoc]' : '.ca-b i[data-fotoc]').forEach(function(x){ var k = clauFoto(x.dataset.fotoc), r; if (galDe(k).length < 2 || !x.querySelector('img.hi')) return;
    if (TAB === 'mapa') { if (x.closest('.mp').style.visibility === 'hidden') return; } else { r = x.getBoundingClientRect(); if (r.bottom < 0 || r.top > alt) return; } (M[k] = M[k] || []).push(x); }); return M; }
function galGira(){ var M = galLlocs(), K = Object.keys(M), n = K.length; setTimeout(galGira, n ? Math.max(1500, 10000 / n) : 2500); if (!n) return;
  var k = K[GAL_GIR++ % n], F = galDe(k), v = GAL_VA[k], j = v == null ? F[0].p === (fotoDe(k) || {}).p ? 1 : 0 : (v + 1) % F.length, u = TAB === 'mapa' ? fotoPetita(F[j]) : F[j].u, pre = new Image();
  pre.onload = function(){ GAL_VA[k] = j; M[k].forEach(function(x){ if (!x.isConnected) return; var im = document.createElement('img'); im.alt = ''; im.className = 'gir'; im.src = u; x.appendChild(im); void im.offsetWidth; im.classList.add('hi');
    setTimeout(function(){ $$('img', x).forEach(function(y){ if (y !== im) y.remove(); }); }, 1300); }); }; pre.src = u; }
if (!GAL_POQUES) setTimeout(galGira, 2500);
/* les que falten, d'una en una i sense pressa. L = [{ c: lloc, P: on és }] */
function galCerca(L, segueix){ if (navigator.connection && navigator.connection.saveData) return Promise.resolve(); return L.filter(function(x){ return x.P && calGal(x.c, x.P); }).reduce(function(cad, x){ return cad.then(function(){ return new Promise(function(ok){ setTimeout(ok, 350); }); }).then(function(){ return segueix() && calGal(x.c, x.P) && buscaGal(x.c, x.P); }).then(posaCercles, function(){}); }, Promise.resolve()); }

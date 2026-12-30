/* =================== LA FOTO DE LA CAPÇALERA ===================
   Surt sola. Mentre el viatge no té res posat, del nom («Estiu a Itàlia 2027» → Itàlia); quan ja hi ha llocs, del que hi pesa més.
   Cada destinació té a la guia de viatges Wikivoyage una panoràmica molt ampla, triada per fer de capçalera (a Wikidata, la propietat P948):
   en una franja llarga i baixa queden molt millor que una foto normal retallada. Per als requadres més alts es guarda també la foto principal del lloc.
   Si el nom no diu cap lloc i encara no n'hi ha cap, una de les de portada segons el tema o l'època de l'any.
   El propietari en pot triar una altra als ajustos. Són de llicència lliure, i només s'hi envien noms de llocs. */
(function(){
  var MEM = (function(){ try { return JSON.parse(localStorage.getItem('vw-portades') || '{}') || {}; } catch (e) { return {}; } })(), ARA = {};
  var NO = /flag|bandera|\bmaps?\b|\bmapa\b|locat|locali[tz]|relief|coat.of|satellit|landsat|\biss\d|escut|escudo|logo|\bseal\b|emblem|diagram|orthographic|collage|montage|\.(svg|gif|png|tiff?|pdf|webm|ogv|djvu)$/i;
  var GEN = /(^|\s)(islands?|isle|illa|illes|islas?|ciutat|ciudad|city|town|village|poble|pueblo|province|província|provincia|region|regió|región|state|estat|estado|area|àrea)(?=\s|$)/gi;
  function net(t){ return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim(); }
  function unic(L){ return L.filter(function(x, i){ return x && L.indexOf(x) === i; }); }
  function desa(k, x){ x.t = Date.now(); MEM[k] = x; var K = Object.keys(MEM); if (K.length > 140) K.sort(function(a, b){ return MEM[a].t - MEM[b].t; }).slice(0, 40).forEach(function(z){ delete MEM[z]; });
    try { localStorage.setItem('vw-portades', JSON.stringify(MEM)); } catch (e) { } return x; }
  function api(web, q){ return fetch('https://' + web + '/w/api.php?format=json&formatversion=2&origin=*&' + q).then(function(r){ if (!r.ok) throw r.status; return r.json(); }); }
  function lluny(a, b){ var r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2), y = Math.sin((b[1] - a[1]) * r / 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a[0] * r) * Math.cos(b[0] * r) * y * y))); }

  /* ---------- quins llocs diu el nom d'un viatge ---------- */
  var BUITS = {}; ('viatge viatges viatgem viatjar viaje viajes trip trips travel tour ruta rutes rutas route roadtrip road escapada escapadeta escapades sortida aventura expedicio vacances vacaciones holiday holidays vacation estada estancia creuer crucero cruise cap setmana setmanes semana semanas week weekend finde pont puente santa nadal navidad christmas any anys ano anos year nou fin ' +
    'estiu estiuet verano summer hivern invierno winter primavera spring tardor otono autumn lluna mel luna miel honeymoon comiat despedida solter soltera solters aniversari cumple cumpleanos birthday fi curs curso colla amics amigues amigos amigas friends familia familiar family pares padres parella pareja grup grupo tots todos junts juntos ' +
    'el la els les los las lo un una uns unes de del dels d l al als a en per por pel pels to in the of i y e and amb con with que ens nos ' +
    'gener febrer marc abril maig juny juliol agost setembre octubre novembre desembre enero febrero marzo mayo junio julio agosto septiembre noviembre diciembre january february march april may june july august september october november december ' +
    'gran grans super nostre nostra nostres nuestro nuestra our my meu meva mi mis i ii iii iv dia dies dias days nits noches').split(' ').forEach(function(x){ BUITS[x] = 1; });
  function frases(nom){
    var t = String(nom || '').replace(/[’‘`´]/g, "'").replace(/[^\p{L}\p{M}\d\s'\-,;:·|\/+&().–—]/gu, ' ').replace(/\s+/g, ' ').trim(), T = [], F = [];
    // sencer (per «Trinitat i Tobago») i a trossos («Japó i Corea», «Lisboa + Porto»)
    [t].concat(t.split(/\s*[,;:·|\/+&()–—]\s*|\s+-\s+|\.\s+/), t.split(/\s*[,;:·|\/+&()–—]\s*|\s+-\s+|\.\s+|\s+(?:i|y|e|and|amb|con|with)\s+/i)).forEach(function(x){ if (x && T.indexOf(x) < 0) T.push(x); });
    T.forEach(function(x){ var P = x.split(' ').map(function(p){ var d = /^d'/i.test(p), w = p.replace(/^(?:[dl]')(?=.)/i, '').replace(/^[^\p{L}\d]+|[^\p{L}\d.]+$/gu, ''); return { w: w, k: net(w), d: d }; }).filter(function(p){ return /\p{L}/u.test(p.w) && !/^\d+(r|n|t|e|a|h|st|nd|rd|th|d)$/i.test(p.w); });
      // el que va darrere d'«a», «al», «per la»… és on es va: «Aniversari de l'Anna a Londres» (però no «amb en Pau» ni «d'en Pau»)
      var on = function(i){ if (P[i].d) return false; for (var j = i - 1; j >= 0; j--) { var k = P[j].k; if (P[j].d || /^(amb|con|with|de|del|dels|of)$/.test(k)) return false; if (/^(a|al|als|en|per|pel|pels|to|in|por)$/.test(k) && !(k === 'en' && j && /^(amb|i|y|con|per|a)$/.test(P[j - 1].k))) return true; } return false; };
      for (var n = Math.min(5, P.length); n > 0; n--) for (var i = 0; i + n <= P.length; i++) { if (BUITS[P[i].k] || BUITS[P[i + n - 1].k]) continue; var f = P.slice(i, i + n).map(function(p){ return p.w; }).join(' '); if (f.length > 1) F.push({ f: f, n: n, on: on(i), i: i }); } });
    var vist = {}; F.forEach(function(x){ var k = net(x.f); if (!vist[k]) vist[k] = x; });
    return Object.keys(vist).map(function(k){ return vist[k]; }).sort(function(a, b){ return b.on - a.on || b.n - a.n; }).slice(0, 14); }
  function variants(t){ t = String(t || '').replace(/[#<>\[\]|{}_]/g, ' ').replace(/\s+/g, ' ').trim(); if (!t) return [];
    var b = t.split(/[,(\/]/)[0].trim() || t, cap = function(s){ return s.charAt(0).toUpperCase() + s.slice(1); }, tit = b.toLowerCase().replace(/(^|[\s\-'])([^\s\-'])/g, function(z, a, c){ return a + c.toUpperCase(); });
    return unic([cap(t), cap(b), cap(b.toLowerCase()), tit, cap(b.replace(GEN, ' ').replace(/^\s*(de la |de les |dels? |de l'|de |d'|of )/i, '').replace(/\s+/g, ' ').trim())]); }

  /* ---------- trobar-ne les fotos ---------- */
  /* L = [{ k: clau, c: nom, ll: [lat, lon] si se sap }] → les que s'han trobat, amb la panoràmica (b), la foto principal (g) i on és */
  function cerca(L){
    var T = [], webs = ['ca.wikipedia.org', 'es.wikipedia.org', 'en.wikivoyage.org', 'en.wikipedia.org'], fallen = 0;
    L.forEach(function(x){ x.N = variants(x.c); x.N.forEach(function(n){ if (T.indexOf(n) < 0) T.push(n); }); });
    var trossos = []; for (var i = 0; i < T.length; i += 50) trossos.push(T.slice(i, i + 50));
    return Promise.all(webs.map(function(w){ return Promise.all(trossos.map(function(t){
      return api(w, 'action=query&redirects=1&prop=pageprops%7Ccoordinates%7Cpageimages&ppprop=wikibase_item%7Cdisambiguation&piprop=name%7Coriginal&pilimit=50&colimit=50&titles=' + encodeURIComponent(t.join('|'))).then(function(j){ var q = j.query || {}, nou = {}, P = {};
        (q.normalized || []).concat(q.redirects || []).forEach(function(x){ nou[x.from] = x.to; }); (q.pages || []).forEach(function(p){ P[p.title] = p; });
        return function(n){ for (var i = 0; i < 4 && nou[n]; i++) n = nou[n]; var p = P[n], pp = p && p.pageprops || {}; return p && !p.missing && pp.wikibase_item && !('disambiguation' in pp) ? p : null; }; }, function(){ fallen++; return function(){ return null; }; }); })).then(function(M){
          return function(n){ return M.reduce(function(a, f){ return a || f(n); }, null); }; }); })).then(function(W){
      if (fallen >= webs.length * trossos.length) throw new Error('sense connexió');
      return Promise.all(L.map(function(x){ var Q = [], dub = [], g = null, on = null;
        W.forEach(function(pag, iw){ x.N.forEach(function(n){ var p = pag(n); if (!p) return; var co = (p.coordinates || [])[0], ll = co && [co.lat, co.lon];
          if (x.ll && ll && lluny(x.ll, ll) > 400) return; if (!ll && iw !== 2) { dub.push(p.pageprops.wikibase_item); return; }   // un lloc té coordenades o és a la guia de viatges; si no, només val si té panoràmica
          if (Q.indexOf(p.pageprops.wikibase_item) < 0) Q.push(p.pageprops.wikibase_item); on = on || ll;
          var o = p.original || {}; if (p.pageimage && !NO.test(p.pageimage) && o.width >= 1200 && o.width > o.height * 1.25 && o.width < o.height * 3.4 && (!g || iw === 2)) g = p.pageimage; }); });
        Q = unic(Q.concat(x.ll ? [] : dub)).slice(0, 4); if (!Q.length) return null; return banner(Q).then(function(b){ return b || g ? { k: x.k, c: x.c, q: b ? b.q : '', on: on, bf: b ? b.f : '', gf: g } : null; }); })); }).then(fitxes); }
  /* la panoràmica d'un lloc: es miren els seus elements de Wikidata fins que un en té */
  function banner(Q){ return Q.reduce(function(P, q){ return P.then(function(x){ return x || propietat(q, 'P948').then(function(f){ return f && !/disambig|default/i.test(f) ? { q: q.toLowerCase(), f: f } : null; }, function(){ return null; }); }); }, Promise.resolve(null)); }
  function propietat(q, p){ return api('www.wikidata.org', 'action=wbgetclaims&property=' + p + '&entity=' + q.toUpperCase()).then(function(j){ var C = (j.claims && j.claims[p] || []).filter(function(c){ return c.rank !== 'deprecated' && c.mainsnak && c.mainsnak.datavalue; });
    var c = C.filter(function(x){ return x.rank === 'preferred'; })[0] || C[0]; return c ? c.mainsnak.datavalue.value : ''; }); }
  /* l'adreça, la mida, l'autor i la llicència de cada foto */
  function fitxes(L){ L = L.filter(Boolean); var F = unic([].concat.apply([], L.map(function(x){ return [x.bf, x.gf]; }))).map(function(f){ return f.replace(/_/g, ' '); }); if (!F.length) return [];
    return api('commons.wikimedia.org', 'action=query&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&iiurlwidth=960&titles=' + encodeURIComponent(F.slice(0, 50).map(function(f){ return 'File:' + f; }).join('|'))).then(function(j){ var I = {};
      (j.query && j.query.pages || []).forEach(function(p){ var i = (p.imageinfo || [])[0], m = i && i.extmetadata || {}, net1 = function(x){ return String(x && x.value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 70); };
        if (!i || !/^https:\/\/[\w.-]+\.wikimedia\.org\//.test(i.url || '')) return; var t = String(i.thumburl || '').split('?')[0], W = '/960px-';
        I[p.title.slice(5)] = { u: i.url.split('?')[0], t: t.indexOf(W) > 0 ? t.replace(W, '/%Wpx-') : '', w: i.width, h: i.height, p: i.descriptionurl || 'https://commons.wikimedia.org/', a: net1(m.Artist), l: net1(m.LicenseShortName) }; });
      return L.map(function(x){ var b = I[String(x.bf || '').replace(/_/g, ' ')], g = I[String(x.gf || '').replace(/_/g, ' ')]; if (!b && !g) return null; var o = { k: x.k, c: x.c, q: x.q }; if (x.on) o.on = x.on; if (b) o.b = b; if (g) o.g = g; return o; }).filter(Boolean); }); }

  /* les de cada lloc, de la memòria o buscades (juntes, en una sola tanda) */
  function deLlocs(L){ var ara = Date.now(), falten = L.filter(function(x){ x.k = 'l:' + net(x.c); var m = MEM[x.k]; return !m || (m.no && ara - m.t > 6048e5); });
    var tria = function(){ return L.map(function(x){ var m = MEM[x.k]; return m && !m.no ? m : null; }).filter(Boolean); }; if (!falten.length) return Promise.resolve(tria());
    var clau = falten.map(function(x){ return x.k; }).join('|'); ARA[clau] = ARA[clau] || cerca(falten).then(function(R){ falten.forEach(function(x){ desa(x.k, R.filter(function(r){ return r.k === x.k; })[0] || { no: 1 }); }); delete ARA[clau]; }, function(e){ delete ARA[clau]; throw e; });
    return ARA[clau].then(tria); }
  /* la del lloc que diu el nom: abans on es va que qualsevol altra paraula que també sigui un lloc i, si en diu més d'un («Maldives i Sri Lanka»), la més bonica */
  function deNom(nom){ var F = frases(nom), k = 'n:' + F.map(function(x){ return net(x.f); }).join('|'), m = MEM[k]; if (!F.length) return Promise.resolve(null); if (m && (!m.no || Date.now() - m.t < 6048e5)) return Promise.resolve(m.no ? null : m);
    ARA[k] = ARA[k] || cerca(F.map(function(x){ return { k: x.f, c: x.f }; })).then(function(R){
      var T = F.map(function(x){ var r = R.filter(function(y){ return y.k === x.f; })[0]; return r && { r: r, p: (x.on ? 45 : 0) + (r.b ? 40 : 0) - Math.min(9, x.i), f: ' ' + net(x.f) + ' ' }; }).filter(Boolean); T = T.filter(function(x){ return !T.some(function(y){ return y !== x && y.f.indexOf(x.f) >= 0; }); });
      return (T.length > 1 ? Promise.all(T.map(function(x){ return vida(x.r).then(function(v){ x.p += v; }); })) : Promise.resolve()).then(function(){ delete ARA[k]; var x = T.sort(function(a, b){ return b.p - a.p; })[0]; desa(k, x ? Object.assign({}, x.r, { k: k }) : { no: 1 }); return x ? MEM[k] : null; }); }).catch(function(e){ delete ARA[k]; throw e; });
    return ARA[k]; }
  /* una de triada pel propietari: «platja» (de les de portada) o «q334» (un lloc) */
  function deId(id){ id = String(id || ''); if (!/^q\d+$/.test(id)) return Promise.resolve({ id: VW.foto(id).id });
    var ja = Object.keys(MEM).map(function(k){ return MEM[k]; }).filter(function(m){ return m.q === id && m.b; })[0]; if (ja) return Promise.resolve(ja);
    return Promise.all([propietat(id, 'P948'), propietat(id, 'P18').catch(function(){ return ''; })]).then(function(R){ return fitxes([{ k: 'q:' + id, c: '', q: id, bf: R[0], gf: NO.test(R[1]) ? '' : R[1] }]); }).then(function(R){ return R[0] ? desa('q:' + id, R[0]) : { id: 'cala' }; }); }

  /* ---------- quina ---------- */
  /* com n'és de viva, una foto (els colors, i que no sigui gaire fosca): entre dos llocs semblants surt la més bonica */
  function vida(c){ if (c.v != null) return Promise.resolve(c.v); var im = c.b || c.g; return new Promise(function(ok){ var x = new Image(), t = setTimeout(function(){ ok(30); }, 5000); x.crossOrigin = 'anonymous';
      x.onerror = function(){ clearTimeout(t); ok(30); }; x.onload = function(){ clearTimeout(t); try { var w = 120, h = Math.max(16, Math.round(120 * x.height / x.width)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d'); g.drawImage(x, 0, 0, w, h);
        var d = g.getImageData(0, 0, w, h).data, n = d.length / 4, a = 0, b = 0, a2 = 0, b2 = 0, l = 0; for (var i = 0; i < d.length; i += 4) { var rg = d[i] - d[i + 1], yb = (d[i] + d[i + 1]) / 2 - d[i + 2]; a += rg; b += yb; a2 += rg * rg; b2 += yb * yb; l += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; } a /= n; b /= n; l /= n;
        ok(Math.round(Math.min(65, Math.sqrt(Math.max(0, a2 / n - a * a) + Math.max(0, b2 / n - b * b)) + .3 * Math.sqrt(a * a + b * b)) * Math.max(.6, Math.min(1, l / 90)))); } catch (e) { ok(30); } }; x.src = url(im, 330); }).then(function(v){ c.v = v; if (MEM[c.k]) desa(c.k, MEM[c.k]); return v; }); }
  /* L = [{ c: lloc, n: nits, ll }] · el lloc on s'hi està més dies té avantatge; el que diu el nom també, si és per allà (el «Sud-est asiàtic» és massa gran per dir on aneu) */
  function auto(nom, L, ini){ L = (L || []).slice(0, 14); var mx = Math.max.apply(null, L.map(function(x){ return x.n || 0; }).concat([1])), sol = function(){ return deNom(nom).then(function(x){ return x || { id: tema(nom, ini) }; }); };
    if (!L.length) return sol();
    return Promise.all([deLlocs(L), deNom(nom).catch(function(){ return null; })]).then(function(R){ var C = R[0].map(function(x){ var l = L.filter(function(y){ return y.k === x.k; })[0]; return { x: x, p: 40 * (l.n || 0) / mx }; }), n = R[1];
      if (n && C.some(function(y){ var l = L.filter(function(z){ return z.k === y.x.k; })[0].ll || y.x.on; return l && n.on && lluny(l, n.on) < 450; })) C.push({ x: n, p: 25 });
      if (!C.length) return n || sol();
      return Promise.all(C.map(function(y){ return vida(y.x).then(function(v){ y.p += v; }); })).then(function(){ return C.sort(function(a, b){ return b.p - a.p; })[0].x; }); }); }
  /* totes les que es poden triar: les dels llocs del viatge i la del nom */
  function totes(nom, L){ return Promise.all([deLlocs((L || []).slice(0, 14)).catch(function(){ return []; }), deNom(nom).catch(function(){ return null; })]).then(function(R){ var Q = {}; return R[0].concat(R[1] ? [R[1]] : []).filter(function(x){ if (!x.q || !x.b || Q[x.q]) return false; Q[x.q] = 1; return true; }); }); }
  /* sense cap lloc: pel tema del nom o per l'època de l'any */
  function tema(nom, ini){ var t = net(nom), T = [[/platja|playa|beach|\bcosta\b|surf|creuer|crucero|cruise|\bmar\b/, 'cala'], [/\billa|\bisla|island/, 'illes'], [/\bneu\b|nieve|snow|esqui|\bski/, 'neu'], [/aurora|laponia|polar/, 'aurora'], [/fiord/, 'fiord'], [/muntany|montan|mountain|pirineu|pirineo|\balps|trek|senderis|excursio|refugi/, 'llac'], [/safari|africa/, 'safari'], [/desert|desierto|sahara/, 'desert'], [/campin|acampad|furgo|camper|road|moto\b|motos|cotxe|coche/, 'carretera'], [/vinya|vino\b|\bvi\b|rural/, 'turons'], [/ciutat|ciudad|city|\bnit\b|noche|festa|fiesta/, 'nit'], [/temple|budis/, 'temples']];
    for (var i = 0; i < T.length; i++) if (T[i][0].test(t)) return T[i][1];
    var m = +String(ini || '').slice(5, 7); return m === 12 || (m && m < 4) ? 'neu' : m && m !== 5 && (m < 6 || m > 9) ? 'carretera' : 'cala'; }

  /* ---------- posar-la ---------- */
  /* Wikimedia només fa miniatures d'unes amplades fixes */
  function url(im, w){ var m = [330, 500, 960, 1280, 1920, 3840].filter(function(x){ return x >= w; })[0] || 3840; return im.t && m < im.w ? im.t.replace('%W', m) : im.u; }
  /* la que va millor en un requadre de w × h: la panoràmica si és allargat, la normal si és més alt */
  function pera(c, w, h){ c = c || { id: 'cala' }; var d = Math.min(2, window.devicePixelRatio || 1);
    if (c.id) { var f = VW.foto(c.id); return { u: VW.fotoUrl(f.id, Math.min(2400, Math.ceil(Math.max(w, h * 1.5) * d / 200) * 200)), pos: f.pos || 'center', t: 'Foto: ' + f.nom + ' · Pexels', p: 'https://www.pexels.com' }; }
    // La panoràmica automàtica de Gili Trawangan només mostra siluetes al capvespre.
    if (/^gili trawangan$/.test(net((c.c || '').split(/[,(\/]/)[0]))) {
      var nom = 'Gili_Trawangan_aerial_2026_04.jpg';
      return { u: w * d <= 1280 ? 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/' + nom + '/1280px-' + nom : 'https://upload.wikimedia.org/wikipedia/commons/b/b3/' + nom,
        pos: '50% ' + (w / h > 4 ? '74%' : '82%'), t: 'Foto: FBilula · CC BY 4.0 · Wikimedia Commons (retallada)', p: 'https://commons.wikimedia.org/wiki/File:' + nom };
    }
    var im = c.b && (w / Math.max(1, h) > 3.2 || !c.g) ? c.b : c.g || c.b;
    return { u: url(im, Math.min(1920, Math.max(w, h * im.w / im.h) * d)), pos: 'center', t: 'Foto: ' + [im.a, im.l, 'Wikimedia Commons'].filter(Boolean).join(' · '), p: /^https:\/\/commons\.wikimedia\.org\//.test(im.p) ? im.p : 'https://commons.wikimedia.org/' }; }
  /* com a fons d'un requadre, amb un degradat al damunt perquè el text es llegeixi; la canvia quan ja s'ha baixat */
  function fons(el, c, grad){ if (!el || !c) return; var k = c.id || c.q || (c.b || c.g || {}).u, x = pera(c, el.offsetWidth || 600, el.offsetHeight || 200); if (el.dataset.port === k) return; el.dataset.port = k;
    var im = new Image(); im.onload = im.onerror = function(){ if (el.dataset.port !== k) return; el.style.backgroundImage = (grad ? grad + ',' : '') + 'url("' + x.u + '")'; el.style.backgroundPosition = x.pos; el.style.backgroundSize = 'cover'; }; im.src = x.u; }
  /* com a imatge que apareix a poc a poc (la capçalera del viatge). «cred» és on va el © · lent: passa sola d'un lloc a l'altre (pell.js), i llavors es diu quin és */
  var KB = 0;
  function posa(el, c, cred, lent){ if (!el || !c) return; var k = c.id || c.q || (c.b || c.g || {}).u, r = el.getBoundingClientRect(), x = pera(c, r.width || window.innerWidth, r.height || 120); if (el.dataset.port === k) return; el.dataset.port = k;
    var im = document.createElement('img'); im.alt = ''; im.decoding = 'async'; im.style.objectPosition = x.pos; im.setAttribute('fetchpriority', 'high');
    if (lent) im.className = 'lent'; var o = [[70, 30], [30, 60], [60, 70], [35, 30]][KB++ % 4]; im.style.setProperty('--kx', o[0] + '%'); im.style.setProperty('--ky', o[1] + '%');
    var t0 = Date.now(); im.onload = function(){ if (el.dataset.port !== k) { im.remove(); return; } if (!lent && Date.now() - t0 < 90) im.style.transition = 'none'; void im.offsetWidth; im.classList.add('hi'); setTimeout(function(){ while (im.previousSibling) im.previousSibling.remove(); }, lent ? 1700 : 700); if (cred) { cred.href = x.p; cred.title = x.t; cred.hidden = false; var n = cred.querySelector('span'); if (n) n.textContent = lent && c.c ? c.c.split(/[,(\/]/)[0].trim() : ''; } };
    im.onerror = function(){ im.remove(); if (el.dataset.port === k) { delete el.dataset.port; if (!c.id) posa(el, { id: 'cala' }, cred); } };
    im.src = x.u; el.appendChild(im); }

  VW.portada = { frases: frases, auto: auto, deId: deId, deNom: deNom, deLlocs: deLlocs, totes: totes, tema: tema, pera: pera, fons: fons, posa: posa };
})();

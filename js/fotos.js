/* =================== UNA FOTO DE CADA LLOC ===================
   Es busca, en aquest ordre, fins que se'n troba una:
     1. la guia de viatges Wikivoyage (la Viquipèdia diu com se'n diu en anglès: «Florència» és «Florence»)
     2. la Viquipèdia (catalana, castellana i anglesa)
     3. fotos fetes en aquell mateix punt del món (Wikimedia Commons)
     4. el país
     5. una foto genèrica de les de portada
   Així, de qualsevol lloc del món en surt alguna. Són de llicència lliure i només s'hi envia el nom del lloc (o les coordenades).
   Es busca un sol cop: queda desada en aquest dispositiu. */
var FOTOS = (function(){ try { return JSON.parse(localStorage.getItem('vw-fotos2') || '{}') || {}; } catch (e) { return {}; } })(), FOTOS_ARA = {};
try { localStorage.removeItem('vw-fotos'); } catch (e) {}

function pla(t){ return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim(); }   // sense accents, per comparar noms
function clauFoto(c){ return String(c || '').trim().toLowerCase(); }
function fotoDe(c){ var f = FOTOS[clauFoto(c)]; return f && f.u ? f : null; }
function desaFoto(c, f){ f.t = Date.now(); FOTOS[clauFoto(c)] = f; try { localStorage.setItem('vw-fotos2', JSON.stringify(FOTOS)); } catch (e) {} return f; }
function autorFoto(f){ return f.g ? 'Foto genèrica · Pexels' : 'Foto: ' + [f.a, f.l, 'Wikimedia Commons'].filter(Boolean).join(' · '); }
function credFoto(f){ return '<a href="' + esc(f.p) + '" target="_blank" rel="noopener noreferrer">' + esc(autorFoto(f)) + '</a>'; }
/* sense = sense el «©» a sobre (a l'itinerari, l'autor surt tocant la foto) */
function fotoHtml(f, sense){
  return '<img class="rv-foto' + (f.b ? '' : ' alta') + '" src="' + esc(f.u) + '" alt="" loading="lazy" decoding="async">' + (sense ? '' : '<a class="rv-cred" href="' + esc(f.p) + '" target="_blank" rel="noopener noreferrer" title="' + esc(autorFoto(f)) + '" aria-label="Autor i llicència de la foto">©</a>'); }

/* «Ninh Binh province», «Illa de Bali» o «Ubud, Bali» també es busquen com a «Ninh Binh», «Bali» i «Ubud» */
var GENERICS = 'islands?|isle|illa|illes|islas?|ciutat|ciudad|city|town|village|poble|pueblo|province|província|provincia|region|regió|región|district|districte|distrito|county|comarca|state|estat|estado|prefecture|prefectura|department|departament|departamento|municipality|municipi|municipio|governorate|regency|zona|area|àrea';
function nomsFoto(c){ var b = String(c).split(/[,(\/]/)[0].trim(), n = b.replace(new RegExp('(^|\\s)(' + GENERICS + ')(?=\\s|$)', 'gi'), ' ').replace(/^\s*(de la |de les |dels? |de l['’]|de |d['’]|of )/i, '').replace(/\s+/g, ' ').trim();
  return [String(c).trim(), b, n].filter(function(x, i, L){ return x && L.indexOf(x) === i; }); }
/* on és: la ubicació del lloc o, si no se sap, la d'un allotjament que hi tingueu */
function onEs(c){ var l = llocDe(c); if (l) return l;
  return llista('allotjaments').filter(function(a){ return a.adreca && clauFoto(a.ciutat) === clauFoto(c); }).map(function(a){ return llocDe('@' + a.adreca); }).filter(Boolean)[0] || null; }

/* no són fotos del lloc: mapes, banderes, escuts, rètols, menjar, animals… */
var FOTO_NO = /flag|bandera|\bmaps?\b|\bmapa\b|locator|location|relief|coat.of|view.of.earth|planet.labs|\biss\d|satellit|landsat|sentinel|escut|escudo|wappen|blason|logo|\bseal\b|emblem|blank|diagram|floor.?plan|\.(svg|gif|tiff?|pdf|webm|ogv|djvu)$/i;
var FOTO_MES = /view|panoram|landscape|skyline|beach|temple|pagoda|\blake\b|river|\bbay\b|aerial|drone|sunset|sunrise|mountain|old.?town|waterfall|island|castle|vista|paisat|platja|playa|castell|castillo|muntany|cascada|ciutat|coast|harbou?r/i;
var FOTO_MENYS = /\bsigns?\b|menu|food|dish|interior|\broom\b|bathroom|hospital|portrait|people|police|\bcar\b|\bbus\b|train|locomotive|aircraft|boeing|airbus|specimen|insect|\bbird\b|toilet|tomb|grave|meeting|conference|^File:[A-Z][a-z]+ [a-z]+ \d{6,}/i;
function puntuaFoto(t, i, clau){ var r = i.width / i.height; if (!/jpe?g|png|webp/.test(i.mime || '') || FOTO_NO.test(t) || i.width < 900 || r < 1.2 || r > 5) return -9;
  return (clau && pla(t).indexOf(clau) >= 0 ? 3 : 0) + (FOTO_MES.test(t) ? 2 : 0) - (FOTO_MENYS.test(t) ? 4 : 0) + (i.width >= 1800 ? 1 : 0); }

function buscaFoto(c){
  var noms = nomsFoto(c), nom = noms[noms.length - 1], clau = pla(nom), ll = onEs(c), fallen = 0, sabut = !!ll;
  var demana = function(web, q){ return fetch('https://' + web + '/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&' + q).then(function(r){ if (!r.ok) throw r.status; return r.json(); }).then(function(j){ return j.query || {}; }); };
  var lluny = function(p){ var x = (p.coordinates || [])[0]; return ll && x ? km([ll.lat, ll.lon], [x.lat, x.lon]) : null; };
  var GUIA = 'en.wikivoyage.org', COMMONS = 'commons.wikimedia.org', QUE = 'prop=pageimages%7Cimages%7Ccoordinates&piprop=thumbnail%7Cname&pithumbsize=640&pilimit=50&imlimit=500&colimit=50';
  // d'una pàgina de la guia, la panoràmica de la capçalera; si no en té, la foto principal, si és apaïsada
  var principal = function(p){ var th = p.thumbnail || {}; return p.pageimage && !FOTO_NO.test(p.pageimage) && !/\.png$/i.test(p.pageimage) && th.width > th.height * 1.2 ? { t: 'File:' + p.pageimage } : ''; };
  var tria = function(p){ if (!p || p.missing) return ''; var b = (p.images || []).map(function(x){ return x.title; }).filter(function(t){ return /banner/i.test(t) && !/default|generic|disambig/i.test(t) && /\.(jpe?g|png|webp)$/i.test(t); })[0]; return b ? { t: b, b: 1 } : principal(p); };
  // la pàgina que es diu exactament així (o que hi redirigeix: «Kioto» és «Kyoto»). Un lloc amb el mateix nom a l'altra punta del món no val
  var perNom = function(web, que, N, fer){ return demana(web, que + '&titles=' + encodeURIComponent(N.join('|'))).then(function(q){
    var nou = {}; (q.normalized || []).concat(q.redirects || []).forEach(function(x){ nou[x.from] = x.to; });
    var final = function(n){ for (var i = 0; i < 4 && nou[n]; i++) n = nou[n]; return n; };
    return N.reduce(function(a, n){ return a || (q.pages || []).filter(function(p){ return p.title === final(n) && !(lluny(p) > 150); }).map(fer)[0] || ''; }, ''); }); };
  var guia = function(N){ return perNom(GUIA, QUE, N, tria); };
  var V = 'prop=pageimages%7Ccoordinates%7Clanglinks&lllang=en&lllimit=20&piprop=thumbnail%7Cname&pithumbsize=640&pilimit=20&colimit=20';
  /* la pàgina del lloc a la Viquipèdia: amb el nom en anglès es torna a mirar a la guia i, si no hi és, val la seva foto */
  var viqui = function(l){ return function(){ return perNom(l + '.wikipedia.org', V, noms, function(p){ return p.coordinates ? { p: p, en: ((p.langlinks || [])[0] || {}).title || p.title } : ''; }).then(function(x){
    if (!x) return ''; return guia([x.en].concat(noms.filter(function(n){ return n !== x.en; }))).then(function(f){ return f || principal(x.p); }); }); }; };
  var cerca = function(l){ return function(){ return demana(l + '.wikipedia.org', V + '&generator=search&gsrlimit=8&gsrsearch=' + encodeURIComponent(nom)).then(function(q){
    return (q.pages || []).sort(function(a, b){ return a.index - b.index; }).filter(function(p){ var d = lluny(p), mateix = pla(p.title).indexOf(clau) >= 0; return p.coordinates && !/airport|station|stadium|university|hospital|school|duchy|siege|battle/i.test(p.title) && (mateix ? !(d > 150) : d != null && d < 40); })
      .reduce(function(a, p){ return a || principal(p); }, ''); }); }; };
  var millor = function(q, cal){ return (q.pages || []).map(function(p){ var i = (p.imageinfo || [])[0]; return { t: p.title, v: i ? puntuaFoto(p.title, i, clau) : -9 }; }).filter(function(x){ return x.v >= (cal || 0); }).sort(function(a, b){ return b.v - a.v; })[0] || ''; };
  var INFO = '&prop=imageinfo&iiprop=size%7Cmime';
  var passos = [
    // sense saber on és, primer es mira quin lloc és en català o en castellà («Praga» és Prague, no el barri de Varsòvia)
    function(){ return ll ? guia(noms) : ''; }, function(){ return ll ? '' : viqui('ca')(); }, function(){ return ll ? '' : viqui('es')(); }, function(){ return ll ? '' : guia(noms); },
    viqui('en'), function(){ return ll ? viqui('ca')() : ''; }, function(){ return ll ? viqui('es')() : ''; }, cerca('en'), cerca('ca'), cerca('es'),
    // si no se sap on és, es busca al mapa (el més proper a la resta del viatge)
    function(){ if (ll) return ''; return geocodifica(noms[0]).then(function(C){ return C.length ? C : geocodifica(nom); }).then(function(C){ var z = centreViatge(), x = triaLloc(C, z && [z.lat, z.lon]); if (x) ll = { lat: x[0], lon: x[1] }; return ''; }); },
    function(){ return ll && demana(GUIA, QUE + '&generator=geosearch&ggsradius=10000&ggslimit=10&ggscoord=' + ll.lat + '%7C' + ll.lon).then(function(q){
      return (q.pages || []).sort(function(a, b){ return (a.title.indexOf('/') >= 0) - (b.title.indexOf('/') >= 0) || a.index - b.index; }).reduce(function(a, p){ return a || tria(p); }, ''); }); },
    function(){ return ll && demana(COMMONS, 'generator=geosearch&ggsnamespace=6&ggslimit=50&ggsradius=10000&ggscoord=' + ll.lat + '%7C' + ll.lon + INFO).then(function(q){ return millor(q); }); },
    function(){ return demana(COMMONS, 'generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=' + encodeURIComponent(nom + ' filetype:bitmap') + INFO).then(function(q){ return millor(q, 3); }); },
    function(){ return ll && fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=3&accept-language=en&lat=' + ll.lat + '&lon=' + ll.lon).then(function(r){ return r.json(); }).then(function(j){ var pais = (j.address || {}).country; ll = null; return pais ? guia([pais]) : ''; }); }
  ];
  return passos.reduce(function(P, f){ return P.then(function(x){ if (x) return x; return Promise.resolve().then(f).then(function(y){ return y || ''; }, function(){ fallen++; return ''; }); }); }, Promise.resolve('')).then(function(f){
    if (!f) { if (fallen > 3) throw new Error('sense connexió'); return desaFoto(c, Object.assign(generica(c), { sl: !sabut })); }
    return demana(f.b ? GUIA : COMMONS, 'prop=imageinfo&iiprop=url%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&iiurlwidth=1280&titles=' + encodeURIComponent(f.t)).then(function(q){
      var i = (((q.pages || [])[0] || {}).imageinfo || [])[0], m = i && i.extmetadata || {}, net = function(x){ return String(x && x.value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 70); };
      return desaFoto(c, i && /^https:\/\/[\w.-]+\.wikimedia\.org\//.test(i.thumburl || '') ? { u: i.thumburl, p: /^https:\/\/commons\.wikimedia\.org\//.test(i.descriptionurl || '') ? i.descriptionurl : 'https://commons.wikimedia.org/', a: net(m.Artist), l: net(m.LicenseShortName), b: f.b || 0 } : generica(c)); }); }); }

/* una de les fotos de portada, sempre la mateixa per al mateix lloc */
function generica(c){ var t = pla(c), L = /platja|playa|beach|\bbay\b|badia|bahia/.test(t) ? ['platja', 'cala'] : /illa|isla|island|gili|nusa|\bko(h)?\b/.test(t) ? ['illes', 'cala', 'platja'] : /mont|mount|pic\b|pico|peak|serra|sierra|\bval(l|le|ley)\b|volc/.test(t) ? ['llac', 'turons'] : ['poble', 'teulades', 'llac', 'turons', 'illes'];
  for (var h = 0, i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return { u: VW.fotoUrl(L[h % L.length], 1200), p: 'https://www.pexels.com', a: '', l: '', b: 0, g: 1 }; }

/* demana les que falten i les posa quan arriben, sense tornar a pintar res més (posaFoto, d'app-viatge.js, és la foto de portada del viatge) */
function posaFotoLloc(x, f){ if (!f || x.classList.contains('amb-foto')) return; x.classList.add('amb-foto'); x.querySelector('header').insertAdjacentHTML('afterbegin', fotoHtml(f, !!x.querySelector('.rv-lloc'))); }
/* la mateixa foto en petit: als punts rodons no cal baixar la gran (pesa vint vegades menys i surt de seguida) */
function fotoPetita(f){ var w = f.b ? 960 : 330, u = String(f.u || ''), m = u.match(/^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/[\w-]+)\/(thumb\/)?(\w\/\w\w)\/([^\/?]+)/);
  return f.g ? u.replace(/([?&]w=)\d+/, function(z, a){ return a + '300'; }) : m && /\.(jpe?g|png|webp)$/i.test(m[4]) ? m[1] + '/thumb/' + m[3] + '/' + m[4] + '/' + (m[2] ? w : Math.max(w, 500)) + 'px-' + m[4] : u; }
function posaCercles(){ $$('[data-fotoc]').forEach(function(x){ var f = (/\brl-f\b/.test(x.className) ? fotoDe : fotoAra)(x.dataset.fotoc); if (!f || x.querySelector('img')) return; x.insertAdjacentHTML('afterbegin', '<img src="' + esc(/\b(mp|rl)-f\b/.test(x.className) ? fotoPetita(f) : f.u) + '" alt="" decoding="async">'); var i = x.firstChild; if (i.complete && i.naturalWidth) i.classList.add('hi'); }); }
function posaFotos(){ posaCercles();
  $$('[data-foto],[data-fotoc]').forEach(function(el){ var c = el.dataset.foto || el.dataset.fotoc, k = clauFoto(c), f = FOTOS[k]; if (!k || (el.dataset.foto && !el.querySelector('header'))) return;
    if (el.dataset.foto) posaFotoLloc(el, fotoDe(c));
    if (FOTOS_ARA[k] || (f && f.u && (!f.g || (Date.now() - f.t < 6048e5 && !(f.sl && onEs(c)))))) return;   // la genèrica es torna a mirar al cap d'una setmana, o quan ja se sap on és el lloc
    FOTOS_ARA[k] = 1; buscaFoto(c).then(function(f){ $$('[data-foto]').forEach(function(x){ if (clauFoto(x.dataset.foto) === k) posaFotoLloc(x, f); }); posaCercles(); }, function(){ delete FOTOS_ARA[k]; }); }); }
function treuFoto(p){ p.classList.remove('amb-foto'); $$('.rv-foto,.rv-cred', p).forEach(function(x){ x.remove(); }); }
document.addEventListener('load', function(e){ var x = e.target; if (x.classList && (x.classList.contains('rv-foto') || (x.tagName === 'IMG' && x.parentNode && x.parentNode.dataset && x.parentNode.dataset.fotoc))) x.classList.add('hi'); }, true);
/* si la foto no es pot obrir, la genèrica; i si tampoc, la targeta queda amb el color del lloc */
document.addEventListener('error', function(e){ var x = e.target; if (x.tagName === 'IMG' && x.parentNode && x.parentNode.dataset && x.parentNode.dataset.fotoc) { var gr = fotoDe(x.parentNode.dataset.fotoc); if (gr && x.getAttribute('src') !== gr.u) x.src = gr.u; else x.remove(); return; } if (!x.classList || !x.classList.contains('rv-foto')) return; var p = x.closest('[data-foto]'); if (!p) { x.remove(); return; }
  var g = generica(p.dataset.foto), era = x.getAttribute('src') === g.u; treuFoto(p); if (!era) posaFotoLloc(p, g); }, true);

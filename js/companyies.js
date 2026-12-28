/* =================== LES COMPANYIES DE TERRA I MAR ===================
   Al costat del tren, el bus, el vaixell o el cotxe també hi surt el logo de la companyia, com als vols, sigui del país que sigui. Es busca, per aquest ordre:
     1. a la llista de companyies del món (companyies-dades.js i, si no hi és, companyies-mon.js): la icona de la seva web o, si no en té cap de bona, la que hi ha apuntada
     2. a l'App Store: la icona de la seva app, si és de viatges i el nom o la web hi coincideixen
     3. a Wikidata, Wikimedia Commons i la Viquipèdia
     4. a la web que es diu com la companyia («Wijaya Buyuk» → wijayabuyuk.com), si existeix i té icona
     5. preguntant a la IA gratuïta quina web té
     6. al bitllet que té adjuntat la reserva, retallat (ho fa logodoc.js, aquí al dispositiu; es desa xifrat amb la reserva)
   Si no n'hi ha cap, es queda la icona del transport. A fora només hi va el nom o la web de la companyia, i el que es troba es recorda en aquest dispositiu */
var CIA = (function(){ try { localStorage.removeItem('vw-cia'); return JSON.parse(localStorage.getItem('vw-cia2') || '{}') || {}; } catch (e) { return {}; } })();   // { nom: { u: adreça del logo ('' = no en té), a: 1 si és ample, t: quan, v: amb quina versió de la web } }
var CIA_VA = {}, CIA_REP = 0;   // els que s'estan buscant · repintar quan arribin

var CIES = (function(){
  'use strict';
  /* paraules que no diuen quina companyia és */
  var GEN = /^(bus|buses|autobus|autobuses|autobusos|autocar|autocars|autocares|coach|coaches|line|lines|linea|lineas|linia|linies|linee|company|co|corp|ltd|jsc|pt|inc|sa|sl|spa|tour|tours|travel|viajes|transport|transports|transporte|transportes|transportation|ferry|ferries|ferri|ferris|fast|boat|boats|fastboat|speedboat|speed|cruise|cruises|vaixell|vaixells|barco|barcos|train|trains|tren|trens|trenes|treno|railway|railways|rail|railroad|the|de|del|la|el|els|les|los|las|i|y|e|and|amb|con|per|by|service|services|servei|ticket|bitllet|billete)$/;
  /* i les que, soles, podrien ser de moltes */
  var COMU = /^(green|golden|blue|star|city|royal|national|global|metro|southern|northern|eastern|western|southeastern|central|inter|euro|trans|irish|island|islands|international|public|airport|direct|peru|kenya|vietnam|greek|israel|uzbekistan|georgian|egyptian|alaska|sicily|croatia|rapid|premier|japan|korea|china|taiwan|thailand|belgian|dutch|czech|condor|dollar|budget|enterprise|explore|stray|skip|apollo|maxim|lime|linea|penha|util|planalto|movida|unidas|landline|hullo|raja|lasta|futura|senda|rapido|boreal|budo|tap|trac|oryx|kontur|sunflower|dan|expeditions|cot|turo|maui|link|smart|speed|grand|sun|sea|sky|fly|one|first|best|top|vip|luxury|limousine|tourist|union|liberty|pacific|atlantic|orient|oriental|continental|imperial|discovery|adventure|paradise)$/;
  /* noms que en un bitllet poden voler dir una altra cosa: només compten si també hi surt la web */
  var DUBTE = /^(arriva|comes|plana|global|northern|southern|budget|dollar|enterprise|national|damas|avanza|opal|bolt|lumo|italo|armas|majestic|centauro|perama|moby|civa|express|flix|trainlink|sealink|intercity|interbus|citylink|crosscountry|alamo|avis|booking|horizon|firefly|premier|avanti|ave|ice|ter|mob|sar|ado|etn|ets|erl|nca|tra|cfr|kai|enr|bts|mtr|sfm|eav|rhb|bls|cff|ffs|cfl|fgc|cgn|ido|frs|nlg|ctm|efe|hhr|trc|tfw|tfl|gwr|swr|yht|brt|jett|pno|c2c|emr|luas|arst|odeg|brb|bvg|hvv|sob|mgb|ratp|hsl|bkk|rzd|cfm|ady|ktz|raja|pnr|dmrc|krl|bem|lcr|seibu|keio|toei|sntf|edr|nrc|nrz|mta|lirr|bart|metra|septa|mbta|exo|efe|cptm|lasta|samar|pesa|dan|skip|stray|lime|maxim|apollo|explore|rapido|landline|hullo|trex|stcp|atac|actv|atvo|ast|atm|sais autolinee|simet|gobus|ulusoy|kontur|egged|vrl travels|brtc|bookme|swvl|senda|futura|chihuahuenses|linea|ittsa|cot|ega|nsa|util|penha|planalto|gontijo|movida|unidas|turo|trac|yango|pathao|boreal|ruter|teso|waterbus|aml|ctn|budo|gestas|fastcat|sunflower|betico|sturla|99|first bus|citybus|interrent|autonom|oryx|carris|direxis|vaporetto|coho|stq|smart|maui|raaberbahn|prasa|metrorail|bpce|setc|interbus|commuterline|tazara|incofer|chevallier|reunidas paulista)$/;
  var T = null, U = {}, N = {}, K = {}, P = [], M = null, MN = {}, CARREGA = null, CARREGA_M = null;
  function net(t){ return pla(String(t || '')).replace(/[đð]/g, 'd').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  /* «Vietnam Railway» i «Vietnam Railways» són el mateix */
  function sing(n){ return n.replace(/\b(railway|line|boat|train|tren|treno|cruise|coach|bus|ferr|speedboat)(s|es|ies|y|i)\b/g, '$1'); }
  function nucli(n){ return n.split(' ').filter(function(w){ return !GEN.test(w); }).join(''); }
  /* una entrada: «web~ES=Nom,àlies=logo». «@ES» = el nom només val en aquell país; «~ES» = és on opera, i amb «*», l'única de trens que hi ha */
  function llegeix(l, m){ var q = l.split('='), d = q[0], r = /([@~])([A-Z]{2})(\*?)$/.exec(d), L = q[1].split(','); return { d: r ? d.slice(0, r.index) : d, n: L[0], L: L, m: m, ag: m === 'a', cc: r && r[1] === '@' ? r[2] : '', pais: r ? r[2] : '', un: !!(r && r[3]), l: q[2] || '' }; }
  function prepara(){ if (T) return; T = []; var m = ''; window.CIA_T.split('|').forEach(function(l){ if (l[0] === '#') { m = l[1]; return; } var e = llegeix(l, m); T.push(e); if (e.un) U[e.pais] = e;
      e.L.forEach(function(x){ var n = net(x) || x, j = n.replace(/ /g, ''), k = nucli(n); [n, j, sing(n)].filter(function(y, q, A){ return A.indexOf(y) === q; }).forEach(function(y){ (N[y] = N[y] || []).push(e); }); P.push({ n: n, j: j, e: e, t: x }); if (k.length > 4 && !COMU.test(k)) K[k] = K[k] && K[k][0] !== e ? K[k].concat([e]) : [e]; }); }); }
  function preparaM(){ if (M) return; M = []; window.CIA_M.split('|').forEach(function(l){ var e = llegeix(l, 'm'); M.push(e); e.L.forEach(function(x){ var n = net(x) || x; (MN[n] = MN[n] || []).push(e); }); }); }
  function baixa(f){ return new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = 'js/' + f + '.js?v=' + VW_VERSIO; s.onload = ok; s.onerror = function(){ s.remove(); ko(new Error('xarxa')); }; document.head.appendChild(s); }); }
  /* la taula només es baixa el primer cop que cal */
  function carrega(){ if (window.CIA_T) { prepara(); return Promise.resolve(); } if (!CARREGA) CARREGA = baixa('companyies-dades').then(prepara, function(e){ CARREGA = null; throw e; }); return CARREGA; }
  /* la resta de xarxes del món: un altre fitxer, que només es baixa si la primera llista no coneix el nom */
  function carregaMon(){ if (window.CIA_M) { preparaM(); return Promise.resolve(); } if (!CARREGA_M) CARREGA_M = baixa('companyies-mon').then(preparaM, function(e){ CARREGA_M = null; throw e; }); return CARREGA_M; }
  /* les webs que podria tenir una companyia que es digui així, de la més probable a la menys. Un nom curt o que podria ser de moltes no val: sortiria el logo d'una altra */
  var TLDP = { GB: 'uk', US: 'us' }, OFICI = { vaixell: ['fastboat', 'ferry', 'fastcruise', 'fastferry', 'cruise', 'express'], tren: ['rail', 'train', 'trains'], carretera: ['bus', 'travel', 'transport', 'express', 'tours'] };
  function websNom(nom, cc, md){ var n = net(nom), W = n.split(' ').filter(function(w){ return w && !GEN.test(w); }), P = W.filter(function(w){ return !COMU.test(w) && w.length > 2; }), j = n.replace(/ /g, ''), k = W.join(''), A = [], B = [], cu = cc ? TLDP[cc] || cc.toLowerCase() : ''; if (!P.length || /\d{3}/.test(n)) return [[], []];
    var mes = function(L, x, tot){ if (x.length < 6 || x.length > 40) return; L.push(x + '.com'); if (cu && tot) L.push(x + '.' + cu, x + '.co.' + cu, x + '.com.' + cu); }, bo = W.length > 1 && P.join('').length > 5 || k.length > 8;
    if (j !== k && j.length > 8) mes(A, j, true); if (bo) { mes(A, k, true); if (W.length > 1) mes(A, W.join('-')); if (cu) A.push(k + '.net'); }
    if (k.length > 3) (OFICI[md] || OFICI.carretera).forEach(function(o){ if (j.indexOf(o) < 0) B.push(k + o + '.com'); }); var un = function(L){ return L.filter(function(x, i){ return L.indexOf(x) === i; }); }; return [un(A), un(B)]; }
  /* quina companyia és. cc = el país d'on se surt, per als noms que en són dos («SRT» a Tailàndia i a Corea) */
  function troba(nom, cc){ if (!T) return null; var n = net(nom) || String(nom || '').trim(), j = n.replace(/ /g, ''), r, mil = null, bo = function(L){ if (!L) return null; var B = L.filter(function(e){ return !e.cc || e.cc === cc; }); return cc && B.filter(function(e){ return e.pais === cc; })[0] || B[0] || (cc ? null : L[0]); }; if (!n) return null;
    if ((r = bo(N[n]) || bo(N[j]) || bo(N[sing(n)]) || bo(K[nucli(n)]))) return r;
    /* dins d'una frase: «KTM ETS 9322», «Bus de FlixBus». Les sigles curtes, només en majúscules */
    P.forEach(function(p){ if (mil && p.n.length <= mil.n.length || !(' ' + n + ' ').includes(' ' + p.n + ' ')) return; if (p.n.length < 4 && (n.split(' ').length > 4 || !new RegExp('(^|[^A-Za-zÀ-ÿ])' + p.n.toUpperCase() + '(?![A-Za-zÀ-ÿ])').test(nom))) return; if (COMU.test(p.n) || !bo([p.e])) return; mil = p; }); if (mil) return mil.e;
    /* amb alguna lletra canviada */
    if (j.length > 5 && !COMU.test(nucli(n))) { var mx = j.length > 9 ? 2 : 1, d = mx + 1, dos = false; P.forEach(function(p){ if (p.j.length < 6 || p.j[0] !== j[0] || !bo([p.e])) return; var q = lletres(j, p.j, mx); if (q < d) { d = q; mil = p; dos = false; } else if (q === d && mil && mil.e !== p.e) dos = true; }); if (mil && d <= mx && !dos) return mil.e; }
    return null; }
  /* a la llista llarga, només si es diu exactament així i és del mateix país (o no n'hi ha cap més que s'hi digui) */
  function trobaMon(nom, cc){ if (!M) return null; var n = net(nom) || String(nom || '').trim(), L = MN[n] || [], S = L.filter(function(e){ return e.pais && e.pais === cc; }); if (S.length) return S[0]; if (cc) L = L.filter(function(){ return n.length > 7; }); return L.length === 1 || L.length && !cc ? L[0] : null; }
  /* les d'un país, per proposar-les: les de trens (t), busos (b), vaixells (v) o cotxes (c) · l'única companyia de trens d'un país, si només n'hi ha una */
  function delPais(cc, m){ return (T || []).filter(function(e){ return e.m === m && e.pais === cc; }).sort(function(a, b){ return b.un - a.un; }); }
  function unica(cc){ return U[cc] || null; }
  /* el nom d'una web sense el que no és nom: «www.futabus.com.vn» → «futabus» */
  function arrel(d){ var p = String(d).toLowerCase().replace(/^www\d?\./, '').split('.'); if (p.length > 2 && /^(com|co|net|org|or|go|gov|gob|gouv|ne|ac|in|web|edu)$/.test(p[p.length - 2])) p.pop(); p.pop(); return (p[p.length - 1] || '').replace(/[^a-z0-9]/g, ''); }
  /* si una web pot ser d'aquesta companyia */
  function sembla(d, nom){ var a = arrel(d), n = net(nom), j = n.replace(/ /g, ''), k = nucli(n) || j, W = n.split(' ').filter(function(w){ return !GEN.test(w); }), sig = n.split(' ').map(function(w){ return w[0]; }).join(''); if (a.length < 3) return a === j;
    return k.length > 3 && a.indexOf(k) >= 0 || a.length > 3 && j.indexOf(a) >= 0 || W.length > 1 && W.every(function(w){ return a.indexOf(w) >= 0; }) || sig.length > 2 && a === sig; }
  var TLD = 'com|net|org|info|biz|co|asia|travel|app|io|eu|es|cat|gal|eus|fr|it|de|at|ch|nl|be|lu|pt|uk|ie|se|no|dk|fi|ee|lv|lt|pl|cz|sk|hu|ro|bg|hr|si|rs|me|al|gr|cy|mt|tr|ge|ua|vn|id|my|sg|th|kh|la|mm|ph|jp|kr|cn|hk|mo|tw|in|lk|np|bd|il|jo|sa|ae|om|ma|tn|eg|za|ke|tz|na|us|ca|mx|pe|cl|ar|br|bo|ec|cr|pa|gt|do|au|nz|fj|is|scot|wales|bus|taxi|tours|online|site';
  var ALIENA = /(^|\.)(gmail|hotmail|outlook|yahoo|icloud|live|google|goo|gle|facebook|fb|instagram|whatsapp|wa|apple|youtube|twitter|x|tiktok|linkedin|tripadvisor|bit|zalo|line|telegram|paypal|visa|mastercard|stripe|adobe|microsoft|w3|schema)\.[a-z.]+$/i;
  /* les webs (i els correus) que surten en un text, sense repetir */
  function webs(t){ var L = [], m, R = new RegExp('(?:^|[^a-z0-9.-])((?:[a-z0-9][a-z0-9-]*\\.)+(?:' + TLD + '))(?![a-z0-9-]|\\.[a-z0-9])', 'gi'); t = String(t || ''); while ((m = R.exec(t))) { var d = m[1].toLowerCase().replace(/^www\d?\./, ''); R.lastIndex = m.index + m[0].length - 1; if (d.length > 4 && /[a-z]/.test(arrel(d)) && !ALIENA.test(d) && L.indexOf(d) < 0) L.push(d); } return L; }
  /* «Operated by Onada Fast Boat», «Operador: …»: el nom de la companyia, encara que no sigui a la taula */
  function operador(t){ var R = /(?:operated by|operat per|operado por|operad[oa]r[a]?|operator|carrier|transporter|bus company|ferry company|boat company|compan[yi]ia|compa[nñ][ií]a|nh[aà] xe|h[aã]ng xe)[ \t]*[:\-–|]?[ \t]*\n?[ \t]*([A-ZÀ-Ỹ][^\n,;:|()]{2,40})/gi, m; while ((m = R.exec(String(t || '')))) { var n = m[1].split(/\s{3,}|\. |\s[-–]\s/)[0].replace(/[.\s]+$/, ''), w = n.split(/\s+/); if (n.length > 2 && w.length < 7 && /[a-zà-ỹ]{2}/i.test(n) && !/^(the|your|name|number|phone|contact|code|details?|information|and|or|de|del|la|el)\b/i.test(n) && !/\d{3}|@|www\./.test(n)) return n; } return ''; }
  /* de quina companyia és un bitllet, del text que hi surt: { e: la companyia, nom: com se'n diu, ag: l'agència que l'ha venut, W: les webs que hi surten } */
  function delText(t){ if (!T) return {}; t = String(t || ''); var W = webs(t), e = null, ag = null, pes = 0, S = [];
    W.forEach(function(w){ var x = T.filter(function(y){ return w === y.d || w.slice(-y.d.length - 1) === '.' + y.d; })[0]; if (x && x.ag) ag = ag || x; else if (x) S.push([x, 9]); });
    P.forEach(function(p){ if (p.n.replace(/ /g, '').length < 5 && !/^[A-ZÀ-Ý0-9]{3,}$/.test(p.t) || COMU.test(p.n)) return; var q = p.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), R = new RegExp('(^|[^A-Za-zÀ-ỹ0-9])(' + q + '|' + q.toUpperCase() + ')(?![A-Za-zÀ-ỹ0-9])', 'g'), n = 0, m, prim = -1; while ((m = R.exec(t)) && n < 5) { if (prim < 0) prim = m.index; n++; } if (!n) return;
      if (p.e.ag) { if (!DUBTE.test(p.n)) ag = ag || p.e; return; } var amb = S.some(function(s){ return s[0] === p.e; }); if (DUBTE.test(p.n) && !amb || p.t.length < 4 && !amb && n < 2) return; S.push([p.e, 2 + Math.min(3, n) * .8 + Math.min(12, p.n.length) / 6 + (prim < t.length * .2 ? 1.5 : 0)]); });
    var M = []; S.forEach(function(s){ var x = M.filter(function(y){ return y[0] === s[0]; })[0]; if (x) x[1] = Math.max(x[1], s[1]) + 1; else M.push(s); }); M.forEach(function(s){ if (s[1] > pes) { pes = s[1]; e = s[0]; } }); return { e: e, nom: e ? e.n : operador(t), ag: ag, W: W }; }
  return { carrega: carrega, carregaMon: carregaMon, troba: troba, trobaMon: trobaMon, delPais: delPais, unica: unica, delText: delText, webs: webs, sembla: sembla, websNom: websNom, arrel: arrel, net: net, nucli: nucli, get T(){ return T; } };
})();

/* ---------- buscar el logo ---------- */
/* una imatge de fora: les mides, o null si no carrega */
function provaImg(u){ return new Promise(function(ok){ var i = new Image(), fi = function(x){ clearTimeout(t); i.onload = i.onerror = null; ok(x); }, t = setTimeout(function(){ fi(null); }, 12000); i.referrerPolicy = 'no-referrer'; i.onload = function(){ fi({ u: u, w: i.naturalWidth, h: i.naturalHeight }); }; i.onerror = function(){ fi(null); }; i.src = u; }); }
/* la icona d'una web, tan gran com sigui. Si la web no en té, Google hi torna un globus de 16 píxels: no val */
function iconaWeb(d){ var u = function(x){ return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(x) + '&sz=128'; }, val = function(x){ return x && x.w >= 32 ? x : null; };
  return provaImg(u(d)).then(function(a){ return a && a.w >= 64 ? a : provaImg(u('www.' + d)).then(function(b){ a = val(a); b = val(b); return b && (!a || b.w > a.w) ? b : a; }); }); }
var CIA_RE = /rail|train|\bbus|coach|ferr(y|ies)|shipping|boat|\bship|transport|transit|cruise|car (rental|hire)|taxi|\bride|tram|metro|bahn|travel agency/i;
function jsonDe(u){ return fetch(u).then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
function dominiDe(u){ return ((String(u || '').match(/^https?:\/\/(?:www\d?\.)?([^\/:?#]+)/i) || [])[1] || '').toLowerCase(); }
/* una imatge que serveix de logo: ni massa petita ni una tira */
function logoBo(x){ return x && x.w >= 48 && x.w / x.h < 7 && x.h / x.w < 2.5 ? x : null; }
function fitxerWiki(w, f){ return provaImg('https://' + w + '.org/wiki/Special:FilePath/' + encodeURIComponent(String(f).replace(/ /g, '_')) + '?width=250').then(logoBo); }
function logoCommons(f){ return f ? fitxerWiki('commons.wikimedia', f) : Promise.resolve(null); }
/* el logo que hi ha apuntat a la llista: «211/uuid/fitxer» (App Store), «c:Fitxer.svg» (Commons) o «en:Fitxer.svg» (la Viquipèdia d'aquella llengua) */
function logoTaula(x){ if (!x) return Promise.resolve(null); var p = x.split('/'), u = p[1] || '', i = x.indexOf(':'); if (u.length !== 36) return fitxerWiki(x.slice(0, i) === 'c' ? 'commons.wikimedia' : x.slice(0, i) + '.wikipedia', x.slice(i + 1).replace(/%27/g, "'"));
  return provaImg('https://is1-ssl.mzstatic.com/image/thumb/Purple' + p[0] + '/v4/' + u.slice(0, 2) + '/' + u.slice(2, 4) + '/' + u.slice(4, 6) + '/' + u + '/' + p.slice(2).join('/').replace(/~(\d)/g, function(z, n){ return window.CIA_CUES[n] || z; }) + '/128x128bb.jpg').then(logoBo); }
/* la icona de la seva app a l'App Store. d = la seva web, si se sap: llavors ha de ser d'ells segur; si no, s'hi ha d'assemblar molt el nom (i ser una app de viatges o de transports) */
function ciaBotiga(nom, cc, d){ var n = CIES.net(nom), k = CIES.nucli(n), q = function(pais){ return jsonDe('https://itunes.apple.com/search?entity=software&limit=12&country=' + pais + '&term=' + encodeURIComponent(nom)).then(function(j){ return j.results || []; }); }; if (!n || !k && !d) return Promise.resolve(null);
  return q((cc || 'ES').toLowerCase()).catch(function(){ return []; }).then(function(L){ return L.length || !cc || cc === 'US' ? L : q('us'); }).then(function(L){ var M = null;
    L.forEach(function(r, i){ var t = CIES.net(r.trackName), at = CIES.nucli(t), as = CIES.nucli(CIES.net(r.sellerName)), w = dominiDe(r.sellerUrl), g = (r.genres || []).join(' '), p = -i * .7;
      if (d && w && (w === d || w.slice(-d.length - 1) === '.' + d || d.slice(-w.length - 1) === '.' + w)) p += 100; if (k && (t === n || at === k)) p += 45; else if ((' ' + t + ' ').indexOf(' ' + n + ' ') >= 0) p += 34; else if (k.length > 4 && at.indexOf(k) >= 0) p += 24;
      if (k && as === k) p += 30; else if (k.length > 4 && as.indexOf(k) >= 0) p += 20; if (w && CIES.sembla(w, nom)) p += 25; if (/Travel|Navigation/.test(g)) p += 14; else if (/Games|Music|Food|Entertainment|Sports|Medical|Photo|Book/.test(g)) p -= 40; if (/driver|conductor|chofer|partner|staff|employee|agent|crew|captain/.test(t)) p -= 14;
      if (d && w && p < 100) return;   // la web és una altra: es diuen semblant, i prou
      if (!M || p > M.p) M = { p: p, u: r.artworkUrl512 || r.artworkUrl100 }; });
    return M && M.u && M.p >= (d ? 65 : 60) ? provaImg(M.u.replace(/\/\d+x\d+bb\.\w+$/, '/128x128bb.jpg')).then(logoBo) : null; }); }
/* Wikidata: la web, el logo i les pàgines de la Viquipèdia d'una companyia que es digui així i sigui de transports */
function ciaWiki(nom){ var api = 'https://www.wikidata.org/w/api.php?format=json&origin=*&action=', n = CIES.net(nom), k = CIES.nucli(n);
  var mira = function(I){ if (!I.length) return null; return jsonDe(api + 'wbgetentities&props=claims%7Csitelinks%7Cdescriptions&languages=en&ids=' + I.join('%7C')).then(function(g){ var r = null; I.some(function(id){ var x = (g.entities || {})[id] || {}, c = x.claims || {}, v = function(p){ var q = (c[p] || []).filter(function(y){ return y.rank !== 'deprecated'; }); q = q.filter(function(y){ return y.rank === 'preferred'; })[0] || q[q.length - 1]; return q && q.mainsnak && q.mainsnak.datavalue ? q.mainsnak.datavalue.value : ''; };
        if (!CIA_RE.test(((x.descriptions || {}).en || {}).value || '')) return false; var w = dominiDe(v('P856')), f = v('P8972') || v('P154'), V = Object.keys(x.sitelinks || {}).filter(function(s){ return /^[a-z]{2,3}wiki$/.test(s); }).sort(function(a, b){ return (b === 'enwiki') - (a === 'enwiki'); }).slice(0, 3).map(function(s){ return [s.slice(0, -4), x.sitelinks[s].title]; }); if (!w && !f && !V.length) return false; r = { d: w, f: f, V: V }; return true; }); return r; }); };
  return jsonDe(api + 'wbsearchentities&type=item&limit=8&language=en&uselang=en&search=' + encodeURIComponent(nom)).then(function(j){
    return mira((j.search || []).filter(function(x){ var l = CIES.net((x.match || {}).text || x.label), q = CIES.nucli(l); return CIA_RE.test(x.description || '') && (l === n || q && q === k || l.indexOf(n + ' ') === 0); }).slice(0, 4).map(function(x){ return x.id; })); })
    /* amb el nom en una altra llengua: que la frase hi surti tal qual */
    .then(function(r){ return r || String(nom).trim().length < 6 ? r : jsonDe(api + 'query&list=search&srlimit=5&srprop=&srsearch=' + encodeURIComponent('"' + String(nom).replace(/"/g, '') + '" haswbstatement:P31')).then(function(j){ return mira((((j.query || {}).search) || []).map(function(x){ return x.title; }).filter(function(x){ return /^Q\d+$/.test(x); })); }); }); }
/* els logos que surten a la seva pàgina de la Viquipèdia (molts no són a Commons) */
function ciaViqui(V, nom){ var k = CIES.nucli(CIES.net(nom)); return (V || []).reduce(function(P, x){ return P.then(function(i){ return i || jsonDe('https://' + x[0] + '.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=images&imlimit=200&titles=' + encodeURIComponent(x[1])).then(function(j){
    var t = CIES.nucli(CIES.net(x[1])), L = (((((j.query || {}).pages) || [])[0] || {}).images || []).map(function(y){ var f = y.title.replace(/^[^:]+:/, ''), m = CIES.net(f.replace(/\.\w+$/, '')), q = m.replace(/ /g, ''), p = (k.length > 2 && q.indexOf(k) >= 0 || t.length > 2 && q.indexOf(t) >= 0 ? 30 : 0) + (/logo|isotip/.test(m) ? 12 : 0) + (/svg$/i.test(f) ? 3 : 0) - (/\b(old|former|histori\w*|map|station|route|line|icon|flag)\b/.test(m) ? 25 : 0) - (/\.(svg|png|jpe?g|webp|gif)$/i.test(f) ? 0 : 99); return [p, f]; }).sort(function(a, b){ return b[0] - a[0]; });
    return L.length && L[0][0] >= 40 ? fitxerWiki(x[0] + '.wikipedia', L[0][1]) : null; }).catch(function(){ return null; }); }); }, Promise.resolve(null)); }
/* i si tampoc hi és, la IA: només se li diu el nom, quin transport és i el país */
function ciaIA(nom, md, cc){ if (!window.iaPregunta) return Promise.resolve(null); var on = ''; try { on = cc ? new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) : ''; } catch (e) { }
  return iaPregunta([{ role: 'system', content: 'You identify transport companies. Reply only with JSON.' }, { role: 'user', content: 'What is the official website domain of the ' + ({ tren: 'train', vaixell: 'ferry or fast boat' }[md] || 'bus or road transport') + ' company "' + String(nom).slice(0, 60).replace(/["\n]/g, ' ') + '"' + (on ? ' (' + on + ')' : '') + '? The name may be misspelled, incomplete or in another language. Reply {"domain":"example.com"} or {"domain":""} if you are not sure.' }],
    function(t){ var j = iaJson(t); return j && 'domain' in j ? { d: String(j.domain || '').toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\d?\./, '').split(/[\/?#:]/)[0] } : null; })
    .then(function(r){ return r && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(r.d) && CIES.sembla(r.d, nom) ? r : null; }); }
/* la icona de la web que es diu com la companyia, si n'hi ha cap. Es proven totes alhora i es queda la primera de la llista que en tingui una de bona */
function iconaNom(nom, md, cc){ var L = CIES.websNom(nom, cc, md), va = function(D){ return Promise.all(D.map(function(d){ return iconaWeb(d).then(logoBo).catch(function(){ return null; }); })).then(function(R){ return R.filter(Boolean)[0] || null; }); }; return (L[0].length ? va(L[0]) : Promise.resolve(null)).then(function(x){ return x || (L[1].length ? va(L[1]) : null); }); }
/* q = { nom, md, cc, web: la que surt al bitllet, curt: només si és a la llista, taula: i, a més, no és una agència, unica: el país on només hi ha una companyia de trens } → la imatge, o null si no en té */
function buscaCia(q){ var petita = null, dif = function(p){ return p.catch(function(){ return null; }); }, icona = function(d){ return d ? iconaWeb(d).then(function(i){ if (i && (!petita || i.w > petita.w)) petita = i; return logoBo(i); }) : Promise.resolve(null); }, pas = function(P, f){ return P.then(function(x){ return x || dif(Promise.resolve().then(f)); }); };
  return CIES.carrega().then(function(){ var e = q.unica ? CIES.unica(q.unica) : CIES.troba(q.nom, q.cc); return e || q.curt || q.unica || q.taula ? e : CIES.carregaMon().then(function(){ return CIES.trobaMon(q.nom, q.cc); }, function(){ return null; }); })
    .then(function(e){ if (!e && (q.unica || q.curt || q.taula) || q.taula && e.ag) return null; var nom = e ? e.n : q.nom, cc = q.cc || e && e.pais || '', W = null, P = Promise.resolve(null);
      if (e) { P = pas(P, function(){ return logoTaula(e.l); }); P = pas(P, function(){ return icona(e.d); }); if (q.curt) return P.then(function(x){ return x || petita; }); }
      else if (q.web && CIES.sembla(q.web, q.nom)) P = pas(P, function(){ return icona(q.web); });
      P = pas(P, function(){ return ciaBotiga(nom, cc, e && e.d); });
      P = pas(P, function(){ return ciaWiki(nom).then(function(w){ W = w || {}; return e ? null : icona(W.d); }); });
      if (!e) P = pas(P, function(){ return petita ? null : iconaNom(nom, q.md, cc); });
      P = pas(P, function(){ return logoCommons(W && W.f); }); P = pas(P, function(){ return ciaViqui(W && W.V, nom); });
      if (!e) P = pas(P, function(){ return petita ? null : ciaIA(nom, q.md, cc).then(function(r){ return r && icona(r.d).then(function(i){ return i || ciaBotiga(nom, cc, r.d); }); }); });
      return P.then(function(x){ return x || petita; }); }); }
function desaCies(){ try { localStorage.setItem('vw-cia2', JSON.stringify(CIA)); } catch (e) { } }
/* un nom que encara no s'ha buscat (o que fa dies que no es va trobar) */
function demanaCia(k, q){ if (CIA_VA[k]) return; CIA_VA[k] = 1; buscaCia(q).then(function(x){ if (!x && navigator.onLine === false) { CIA_VA[k] = 0; return; } CIA[k] = x ? { u: x.u, a: x.w / x.h > 1.45 ? 1 : 0, t: Date.now() } : { u: '', t: Date.now(), v: VW_VERSIO, c: q.curt ? 1 : 0 }; desaCies(); if (x) repintaCies(); }, function(){ CIA_VA[k] = 0; }); }
function repintaCies(){ clearTimeout(CIA_REP); CIA_REP = setTimeout(function(){ if (!D) return; if (OBERT) { if ($('#f_companyia')) logoCamp(true); else if (window.PR && $('#pr_cos')) pintaPreus(); return; } if (TAB !== 'mapa') { var y = window.scrollY; pintar(); window.scrollTo(0, y); } }, 160); }

/* ---------- posar-lo ---------- */
var CIA_AMB = /^(.{1,4}|citylink|intercity|interbus|go ?bus|fast ferries|postbus|transport co|airport (limousine|express|bus)|metro ?(bus|express|rail)?|city ?bus|sky ?bus|red ?bus|(blue|green|red|gold|golden|yellow) (line|bus|star)|express|transit|national express|central|northern|southern|green ?line)$/;   // noms que són companyies diferents segons el país
function imgCia(k, x, nom){ return '<img class="aer cia' + (x.a ? ' ample' : '') + '" data-cia="' + esc(k) + '" src="' + esc(x.u) + '" alt="' + esc(nom) + '" referrerpolicy="no-referrer" decoding="async">'; }
/* t = { companyia, plataforma, tipus, origen, desti, web }. com: true = només si ja se sap · 'curt' = es busca només si és a la llista
   Un tren que va per dins d'un país on tots són de la mateixa companyia en porta el logo, encara que no hi hagi res apuntat (o que no se sàpiga de qui és el que hi ha escrit) */
function logoCia(t, com){ var nom = String(t.companyia || '').split(/\s+\+\s+|\s*\/\s*/)[0].trim(), md = modeDe(t.tipus), taula = nom.length < 2, cc = '', n, k, x, r = '', pais = function(c){ return window.paisDe && c ? paisDe(c) : ''; };
  var va = function(k, x, q){ if (x && x.u) return imgCia(k, x, q.unica ? 'Tren' : q.nom); if (com !== true && !(x && x.v === VW_VERSIO && Date.now() - x.t < 12096e5 && (!x.c || com === 'curt'))) demanaCia(k, Object.assign({ curt: com === 'curt', md: md, web: t.web }, q)); return ''; };
  if (taula) nom = String(t.plataforma || '').trim();
  if (nom.length > 1) { n = CIES.net(nom) || nom.toLowerCase(); if (CIA_AMB.test(n)) cc = pais(t.origen); k = (taula ? 'w:' : '') + n + (cc ? '|' + cc : ''); x = CIA[k]; r = va(k, x, { nom: nom, cc: cc || pais(t.origen), taula: taula }); if (r || !(x && !x.u)) return r; }
  if (md !== 'tren' || !(cc = pais(t.origen))) return ''; x = t.desti && pais(t.desti); if (x && x !== cc) return ''; k = 't:' + cc; return va(k, CIA[k], { unica: cc, cc: cc }); }
/* el que s'ha retallat del bitllet: desat amb la reserva o, si es va adjuntar abans, trobat per aquest dispositiu (LDOC: { arxiu: { u, a } }). { no: 1 } = algú l'ha tret */
var LDOC = (function(){ try { return JSON.parse(localStorage.getItem('vw-ldoc') || '{}') || {}; } catch (e) { return {}; } })();
function deLdoc(t){ var r = null; (t && t.arxius || []).some(function(f){ var x = LDOC[f.id]; if (x && x.u) r = x; return !!r; }); return r; }
function logoDocu(t){ var g = t && (t.logo || deLdoc(t)); return g && !g.no && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(g.u || '') ? '<img class="aer cia doc' + (g.a ? ' ample' : '') + '" src="' + g.u + '" alt="' + esc(t.companyia || '') + '" decoding="async">' : ''; }
/* el logo d'un trajecte: el de l'aerolínia, el de la companyia o el del bitllet ('' si no se sap) */
function logoTram(l){ var t = l && l.t; if (!t) return ''; if (modeDe(t.tipus) === 'avio') return logosVol(codisVol(numsReserva(t, l.torn), t.companyia)) || logoDocu(t); return logoCia(t) || logoDocu(t); }
function ambLogo(ic, logo){ return logo ? '<span class="vl">' + ic + logo + '</span>' : ic; }
/* la icona d'un trajecte: la del transport i, al costat, el logo de la companyia */
function icTram(l, ic){ return l && l.t ? ambLogo(ic || icTrans(l.t.tipus), logoTram(l)) : ''; }
/* si un logo de fora ja no carrega, es treu i es torna a buscar un altre dia */
document.addEventListener('error', function(e){ var i = e.target; if (!i || !i.dataset || !i.dataset.cia) return; var k = i.dataset.cia; if (navigator.onLine !== false && CIA[k]) { CIA[k] = { u: '', t: Date.now(), v: VW_VERSIO }; desaCies(); } if (i.isConnected) i.remove(); }, true);

/* de les de cotxe i moto: quines són aplicacions o trasllats, quines lloguen motos i quines lloguen cotxes gairebé a tot arreu */
var CIA_APP = /^(grab|gojek|uber|bolt|cabify|freenow|lyft|begroup|xanh sm|bluebird|didi|careem|ola|indrive|maxim|yandex go|yango|go taxi|kakao t|pathao|pickme|rapido|heetch|passapp|angkas|joyride|safeboda|99|waymo|mozio|suntransfers|holidaytaxis|blacklane|kiwitaxi|daytrip)$/i, CIA_MOTO = /^(tigit|rentabike|cooltra|lime)/i, CIA_MON = ['Avis', 'Hertz', 'Europcar', 'Sixt'];
/* al formulari, mentre no hi ha cap companyia posada, les que fan aquests trajectes en aquell país: amb un toc queda escrita, i en surt el logo */
function suggereixCies(){ var e = $('#f_companyia'), w = e && e.closest('label'), tp = w && $('#f_tipus') ? val('f_tipus') : '', md = tp && modeDe(tp), cc = md && md !== 'avio' && !e.value.trim() && window.paisDe ? paisDe(val('f_origen')) || paisDe(val('f_desti')) : '', treu = function(){ var s = $('#cia_s'); if (s) s.remove(); }; if (!cc) { treu(); return; }
  var m = { tren: 't', vaixell: 'v' }[md] || (/cotxe|moto|taxi|transfer|furgo/i.test(tp) ? 'c' : 'b');
  CIES.carrega().then(function(){ if (!e.isConnected || e.value.trim() || val('f_tipus') !== tp) return; var g = grupT(tp), L = CIES.delPais(cc, m).filter(function(x){ return m !== 'c' || (CIA_APP.test(x.n) ? 'transfer' : CIA_MOTO.test(x.n) ? 'moto' : 'cotxe') === g; }), s; if (g === 'cotxe') CIA_MON.forEach(function(n){ if (L.length < 4) L.push({ n: n }); }); L = L.slice(0, 4); s = $('#cia_s'); if (!L.length) { treu(); return; }
    var h = L.map(function(x){ return '<button type="button" data-ciasug="' + esc(x.n) + '">' + (logoCia({ companyia: x.n, tipus: tp, origen: val('f_origen') }) || icTrans(tp)) + '<span>' + esc(x.n) + '</span></button>'; }).join('');
    if (!s) { s = document.createElement('div'); s.id = 'cia_s'; s.className = 'cia-s'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Companyies ' + deN(nomPais(cc))); w.insertAdjacentElement('afterend', s); } if (s._h !== h) { s._h = h; s.innerHTML = h; } }, function(){ }); }
$('#modal').addEventListener('click', function(e){ var b = e.target.closest('[data-ciasug]'), i = $('#f_companyia'); if (!b || !i) return; e.preventDefault(); i.value = b.dataset.ciasug; ['input', 'change'].forEach(function(t){ i.dispatchEvent(new Event(t, { bubbles: true })); }); });

/* ---------- el bitllet que s'adjunta ----------
   Si hi surt la companyia, la seva web o el seu logo, s'aprofita. Tot es mira aquí, al dispositiu. foto = el que n'ha llegit ocr.js, si és una imatge */
var LOGODOC_C = null;
function carregaLogodoc(){ if (!LOGODOC_C) LOGODOC_C = window.LOGODOC ? Promise.resolve() : new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = 'js/logodoc.js?v=' + VW_VERSIO; s.onload = ok; s.onerror = function(){ s.remove(); LOGODOC_C = null; ko(new Error('xarxa')); }; document.head.appendChild(s); }); return LOGODOC_C; }
function esImatge(f){ return /^image\//.test(f.type || f.mime || '') || /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(f.name || f.nom || ''); }
/* el logo d'un document. D'una imatge, abans, se n'ha de llegir el text: així se sap què són lletres i què és un dibuix */
function treuLogo(f, x){ return CIES.carrega().then(carregaLogodoc).then(function(){ return x.foto || !esImatge(f) ? x.foto : carregarOcr().then(function(O){ return O.llegeix(f); }).then(function(r){ x.text = x.text || r.files; return r; }); }).then(function(foto){ return LOGODOC.treu(f, { nom: x.nom, foto: foto, text: x.text }); }); }
/* espera que s'acabi de buscar a internet (com a molt, uns segons) i diu si ja té logo */
function esperaCia(t, n){ return new Promise(function(ok){ var va = function(i){ if (logoCia(t)) return ok(true); var k = clauCia(t); if (!k || !CIA_VA[k] || CIA[k] && !CIA[k].u && CIA[k].v === VW_VERSIO || i > (n || 24)) return ok(false); setTimeout(function(){ va(i + 1); }, 500); }; va(0); }); }
function clauCia(t){ var nom = String(t.companyia || '').split(/\s+\+\s+|\s*\/\s*/)[0].trim(); if (nom.length < 2) return ''; var n = CIES.net(nom) || nom.toLowerCase(), cc = CIA_AMB.test(n) && window.paisDe && t.origen ? paisDe(t.origen) : ''; return n + (cc ? '|' + cc : ''); }
function miraBitllet(f, foto){ var frm = window.FRM; if (!frm || frm.k !== 'transports' || !f) return; frm.mirats = frm.mirats || []; if (frm.mirats.indexOf(f) >= 0) return; frm.mirats.push(f);
  var vol = modeDe(val('f_tipus')) === 'avio'; if (vol && codiAer(val('f_companyia'), val('f_num'))) return;
  var t = { tipus: val('f_tipus'), companyia: val('f_companyia'), plataforma: val('f_plataforma'), origen: val('f_origen'), desti: val('f_desti') }; logoBusca(1);
  frm.logoVa = (vol || foto || !esImatge(f) ? Promise.resolve(false) : esperaCia(t)).then(function(ja){ return ja || window.FRM !== frm ? null : treuLogo(f, { nom: val('f_companyia'), foto: foto }); }).then(function(r){ if (window.FRM !== frm || !r) return; var e = $('#f_companyia'); if (r.web) frm.o.web = r.web;
      if (e && !e.value.trim() && r.nom && modeDe(val('f_tipus')) !== 'avio') { e.value = r.nom; e.classList.add('om-ple'); }
      if (r.logo && !frm.senseLogo && !(frm.o.logo && frm.logoDe !== f)) { frm.o.logo = r.logo; frm.logoDe = f; } logoCamp(); }).catch(function(e){ if (window.console) console.info('logo:', e && e.message); }).then(function(){ if (window.FRM === frm) logoBusca(-1); }); }
/* mentre es busca, el camp de la companyia ho diu amb una rodeta */
function logoBusca(d){ var e = $('#f_companyia'), w = e && e.closest('label'); if (!w) return; w._va = Math.max(0, (w._va || 0) + d); w.classList.toggle('cia-va', w._va > 0); }
/* s'ha tret l'arxiu d'on havia sortit el logo */
function treuBitllet(f){ var frm = window.FRM; if (frm && frm.logoDe && frm.logoDe === f) { delete frm.o.logo; frm.logoDe = null; logoCamp(); } }
/* abans de desar: si la companyia ja té logo a internet, el retallat no cal */
function logoFinal(o){ var frm = window.FRM || {}; if (frm.senseLogo) o.logo = { no: 1 }; else if (!o.logo) { var g = deLdoc(o); if (g) o.logo = { u: g.u, a: g.a }; } if (o.logo && !o.logo.no && modeDe(o.tipus) !== 'avio' && logoCia(o, true)) delete o.logo; ['logo', 'web'].forEach(function(k){ if (!o[k]) delete o[k]; }); return o; }

/* ---------- els bitllets que ja hi eren ----------
   Una reserva amb un document i sense logo (perquè es va adjuntar abans, o des d'«Arxius»): quan la web està tranquil·la, aquest dispositiu el mira i en guarda el retall. Cada document només es mira un cop */
var LD_VA = false, LD_N = 0, LD_T = 0;
function desaLdoc(){ var K = Object.keys(LDOC); if (K.length > 60) K.sort(function(a, b){ return LDOC[a].t - LDOC[b].t; }).slice(0, K.length - 60).forEach(function(k){ delete LDOC[k]; }); try { localStorage.setItem('vw-ldoc', JSON.stringify(LDOC)); } catch (e) { } }
function logosDeDocs(){ clearTimeout(LD_T); LD_T = setTimeout(function(){ if (LD_VA || !D || !VIATGE || !VIATGE.baixar || OBERT || LD_N > 5 || document.hidden || navigator.onLine === false || (navigator.connection || {}).saveData) return;
    var mirat = function(f){ var x = LDOC[f.id]; return x && (x.u || x.v === LD_V); }, L = (D.transports || []).filter(function(t){ if (t.logo || !(t.arxius || []).length || deLdoc(t)) return false; if (modeDe(t.tipus) === 'avio') return !codiAer(t.companyia, t.num); return !logoCia(t, true); }).map(function(t){ return { t: t, f: t.arxius.filter(function(f){ return f.id && !mirat(f) && (/pdf/i.test(f.mime || f.nom || '') || esImatge(f)); })[0] }; }).filter(function(x){ return x.f; }); if (!L.length) return;
    var x = L[0], fi = function(r, prou){ LD_VA = false; if (prou !== false) { LDOC[x.f.id] = r && r.logo ? { u: r.logo.u, a: r.logo.a, t: Date.now() } : { u: '', t: Date.now(), v: LD_V }; desaLdoc(); LD_N++; if (r && r.logo) repintaCies(); logosDeDocs(); } }; LD_VA = true;
    CIES.carrega().then(function(){ return modeDe(x.t.tipus) === 'avio' ? false : esperaCia(x.t, 40); }).then(function(ja){ if (ja) { LD_VA = false; logosDeDocs(); return; }
      return VIATGE.baixar(x.f.id).then(function(d){ var b = atob(d.b64), n = b.length, u = new Uint8Array(n); while (n--) u[n] = b.charCodeAt(n); return treuLogo(new File([u], d.nom || x.f.nom || 'arxiu', { type: d.mime || x.f.mime || '' }), { nom: x.t.companyia || '' }); }).then(function(r){ fi(r); }); })
      .catch(function(e){ if (window.console) console.info('logo:', e && e.message); fi(null, !/xarxa|fetch|network|connexi/i.test(String(e && e.message))); }); }, 4500); }
var LD_V = 1;   // si l'extracció millora, puja: els documents on no s'havia trobat res es tornen a mirar

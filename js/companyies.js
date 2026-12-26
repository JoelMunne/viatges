/* =================== LES COMPANYIES DE TERRA I MAR ===================
   Al costat del tren, el bus, el vaixell o el cotxe també hi surt el logo de la companyia, com als vols. S'agafa, per aquest ordre:
     1. de la seva web: la icona amb què surt al navegador. Quina web és ho diuen la taula «companyies-dades.js», el bitllet que s'ha pujat, Wikidata o la IA gratuïta
     2. de Wikimedia Commons, si la icona de la web és massa petita
     3. del bitllet que s'ha pujat, retallat (ho fa logodoc.js, aquí al dispositiu; es desa xifrat amb la reserva)
   Si no n'hi ha cap, es queda la icona del transport. A fora només hi va el nom o la web de la companyia, i el que es troba es recorda en aquest dispositiu */
var CIA = (function(){ try { return JSON.parse(localStorage.getItem('vw-cia') || '{}') || {}; } catch (e) { return {}; } })();   // { nom: { u: adreça del logo ('' = no en té), a: 1 si és ample, t: quan, v: amb quina versió de la web } }
var CIA_VA = {}, CIA_REP = 0;   // els que s'estan buscant · repintar quan arribin

var CIES = (function(){
  'use strict';
  /* paraules que no diuen quina companyia és */
  var GEN = /^(bus|buses|autobus|autobuses|autobusos|autocar|autocars|autocares|coach|coaches|line|lines|linea|lineas|linia|linies|linee|company|co|corp|ltd|jsc|pt|inc|sa|sl|spa|tour|tours|travel|viajes|transport|transports|transporte|transportes|transportation|ferry|ferries|ferri|ferris|fast|boat|boats|fastboat|speedboat|speed|cruise|cruises|vaixell|vaixells|barco|barcos|train|trains|tren|trens|trenes|treno|railway|railways|rail|railroad|the|de|del|la|el|els|les|los|las|i|y|e|and|amb|con|per|by|service|services|servei|ticket|bitllet|billete)$/;
  /* i les que, soles, podrien ser de moltes */
  var COMU = /^(green|golden|blue|star|city|royal|national|global|metro|southern|northern|eastern|western|southeastern|central|inter|euro|trans|irish|island|islands|international|public|airport|direct|peru|kenya|vietnam|greek|israel|uzbekistan|georgian|egyptian|alaska|sicily|croatia|rapid|premier|japan|korea|china|taiwan|thailand|belgian|dutch|czech|condor|dollar|budget|enterprise)$/;
  /* noms que en un bitllet poden voler dir una altra cosa: només compten si també hi surt la web */
  var DUBTE = /^(arriva|comes|plana|global|northern|southern|budget|dollar|enterprise|national|damas|avanza|opal|bolt|lumo|italo|armas|majestic|centauro|perama|moby|civa|express|flix|trainlink|sealink|intercity|interbus|citylink|crosscountry|alamo|avis|booking|horizon|firefly|premier|avanti|ave|ice|ter|mob|sar|ado|etn|ets|erl|nca|tra|cfr|kai|enr|bts|mtr|sfm|eav|rhb|bls|cff|ffs|cfl|fgc|cgn|ido|frs|nlg|ctm|efe|hhr|trc|tfw|tfl|gwr|swr|yht|brt|jett|pno)$/;
  var T = null, N = {}, K = {}, P = [], CARREGA = null;
  function net(t){ return pla(String(t || '')).replace(/[đð]/g, 'd').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function nucli(n){ return n.split(' ').filter(function(w){ return !GEN.test(w); }).join(''); }
  function prepara(){ if (T) return; T = []; window.CIA_T.split('|').forEach(function(l){ var i = l.indexOf('='), d = l.slice(0, i), ag = d[0] === '!', cc = (d.match(/@(..)$/) || [])[1] || ''; d = d.replace(/^!|@..$/g, ''); var L = l.slice(i + 1).split(','), e = { d: d, n: L[0], ag: ag, cc: cc }; T.push(e);
      L.forEach(function(x){ var n = net(x), j = n.replace(/ /g, ''), k = nucli(n); if (!n) { n = x; } [n, j].forEach(function(y, q){ if (q && y === n) return; (N[y] = N[y] || []).push(e); }); P.push({ n: n, j: j, e: e, t: x }); if (k.length > 4 && !COMU.test(k)) K[k] = K[k] && K[k][0] !== e ? K[k].concat([e]) : [e]; }); }); }
  /* la taula només es baixa el primer cop que cal */
  function carrega(){ if (window.CIA_T) { prepara(); return Promise.resolve(); } if (!CARREGA) CARREGA = new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = 'js/companyies-dades.js?v=' + VW_VERSIO; s.onload = function(){ prepara(); ok(); }; s.onerror = function(){ s.remove(); CARREGA = null; ko(new Error('xarxa')); }; document.head.appendChild(s); }); return CARREGA; }
  /* quina companyia és. cc = el país d'on se surt, per als noms que en són dos («SRT» a Tailàndia i a Corea) */
  function troba(nom, cc){ if (!T) return null; var n = net(nom), j = n.replace(/ /g, ''), r, mil = null, bo = function(L){ return L ? L.filter(function(e){ return !e.cc || e.cc === cc; })[0] || (cc ? null : L[0]) : null; }; if (!n) return null;
    if ((r = bo(N[n]) || bo(N[j]) || bo(K[nucli(n)]))) return r;
    /* dins d'una frase: «KTM ETS 9322», «Bus de FlixBus». Les sigles curtes, només en majúscules */
    P.forEach(function(p){ if (mil && p.n.length <= mil.n.length || !(' ' + n + ' ').includes(' ' + p.n + ' ')) return; if (p.n.length < 4 && (n.split(' ').length > 4 || !new RegExp('(^|[^A-Za-zÀ-ÿ])' + p.n.toUpperCase() + '(?![A-Za-zÀ-ÿ])').test(nom))) return; if (COMU.test(p.n) || !bo([p.e])) return; mil = p; }); if (mil) return mil.e;
    /* amb alguna lletra canviada */
    if (j.length > 5 && !COMU.test(nucli(n))) { var mx = j.length > 9 ? 2 : 1, d = mx + 1, dos = false; P.forEach(function(p){ if (p.j.length < 6 || p.j[0] !== j[0] || !bo([p.e])) return; var q = lletres(j, p.j, mx); if (q < d) { d = q; mil = p; dos = false; } else if (q === d && mil && mil.e !== p.e) dos = true; }); if (mil && d <= mx && !dos) return mil.e; }
    return null; }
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
  return { carrega: carrega, troba: troba, delText: delText, webs: webs, sembla: sembla, arrel: arrel, net: net, nucli: nucli, get T(){ return T; } };
})();

/* ---------- buscar el logo ---------- */
/* una imatge de fora: les mides, o null si no carrega */
function provaImg(u){ return new Promise(function(ok){ var i = new Image(), fi = function(x){ clearTimeout(t); i.onload = i.onerror = null; ok(x); }, t = setTimeout(function(){ fi(null); }, 12000); i.referrerPolicy = 'no-referrer'; i.onload = function(){ fi({ u: u, w: i.naturalWidth, h: i.naturalHeight }); }; i.onerror = function(){ fi(null); }; i.src = u; }); }
/* la icona d'una web, tan gran com sigui. Si la web no en té, Google hi torna un globus de 16 píxels: no val */
function iconaWeb(d){ var u = function(x){ return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(x) + '&sz=128'; }, val = function(x){ return x && x.w >= 32 ? x : null; };
  return provaImg(u(d)).then(function(a){ return a && a.w >= 64 ? a : provaImg(u('www.' + d)).then(function(b){ a = val(a); b = val(b); return b && (!a || b.w > a.w) ? b : a; }); }); }
var CIA_RE = /rail|train|\bbus|coach|ferr(y|ies)|shipping|boat|\bship|transport|transit|cruise|car (rental|hire)|taxi|\bride|tram|metro|bahn|travel agency/i;
function jsonDe(u){ return fetch(u).then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
/* Wikidata: la web i el logo d'una companyia que es digui així i sigui de transports */
function ciaWiki(nom){ var api = 'https://www.wikidata.org/w/api.php?format=json&origin=*&action=', n = CIES.net(nom), k = CIES.nucli(n);
  return jsonDe(api + 'wbsearchentities&type=item&limit=8&language=en&uselang=en&search=' + encodeURIComponent(nom)).then(function(j){
    var S = (j.search || []).filter(function(x){ var l = CIES.net((x.match || {}).text || x.label), q = CIES.nucli(l); return CIA_RE.test(x.description || '') && (l === n || q && q === k || l.indexOf(n + ' ') === 0); }).slice(0, 4); if (!S.length) return null;
    return jsonDe(api + 'wbgetentities&props=claims&ids=' + S.map(function(x){ return x.id; }).join('%7C')).then(function(g){ var r = null; S.some(function(x){ var c = ((g.entities || {})[x.id] || {}).claims || {}, v = function(p){ var q = (c[p] || []).filter(function(y){ return y.rank !== 'deprecated'; }); q = q.filter(function(y){ return y.rank === 'preferred'; })[0] || q[q.length - 1]; return q && q.mainsnak && q.mainsnak.datavalue ? q.mainsnak.datavalue.value : ''; };
        var w = String(v('P856') || '').match(/^https?:\/\/(?:www\d?\.)?([^\/:?#]+)/i), f = v('P8972') || v('P154'); if (!w && !f) return false; r = { d: w ? w[1].toLowerCase() : '', f: f }; return true; }); return r; }); }); }
/* i si tampoc hi és, la IA: només se li diu el nom, quin transport és i el país */
function ciaIA(nom, md, cc){ if (!window.iaPregunta) return Promise.resolve(null); var on = ''; try { on = cc ? new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) : ''; } catch (e) { }
  return iaPregunta([{ role: 'system', content: 'You identify transport companies. Reply only with JSON.' }, { role: 'user', content: 'What is the official website domain of the ' + ({ tren: 'train', vaixell: 'ferry or fast boat' }[md] || 'bus or road transport') + ' company "' + String(nom).slice(0, 60).replace(/["\n]/g, ' ') + '"' + (on ? ' (' + on + ')' : '') + '? The name may be misspelled, incomplete or in another language. Reply {"domain":"example.com"} or {"domain":""} if you are not sure.' }],
    function(t){ var j = iaJson(t); return j && 'domain' in j ? { d: String(j.domain || '').toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\d?\./, '').split(/[\/?#:]/)[0] } : null; })
    .then(function(r){ return r && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(r.d) && CIES.sembla(r.d, nom) ? r : null; }); }
function logoCommons(f){ return f ? provaImg('https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(String(f).replace(/ /g, '_')) + '?width=250').then(function(x){ return x && x.w >= 60 && x.w / x.h < 7 && x.h / x.w < 2.5 ? x : null; }) : Promise.resolve(null); }
/* q = { nom, md, cc, web: la que surt al bitllet, curt: només si és a la taula, taula: i, a més, no és una agència } → la imatge, o null si no en té */
function buscaCia(q){ return CIES.carrega().then(function(){ var e = CIES.troba(q.nom, q.cc), dif = function(p){ return p.catch(function(){ return null; }); }; if (q.taula && (!e || e.ag) || q.curt && !e) return null;
    var amb = function(r, nom){ if (!r) return null; return (r.d ? iconaWeb(r.d) : Promise.resolve(null)).then(function(i){ if (i && i.w >= 48) return i; return ('f' in r ? Promise.resolve(r) : dif(ciaWiki(nom))).then(function(w){ return logoCommons(w && w.f); }).then(function(c){ return c || i; }); }); };
    if (e) return amb({ d: e.d }, e.n);
    return (q.web && CIES.sembla(q.web, q.nom) ? iconaWeb(q.web) : Promise.resolve(null)).then(function(i){ return i || dif(ciaWiki(q.nom)).then(function(r){ return amb(r, q.nom); }).then(function(x){ return x || dif(ciaIA(q.nom, q.md, q.cc)).then(function(r){ return r && iconaWeb(r.d); }); }); }); }); }
function desaCies(){ try { localStorage.setItem('vw-cia', JSON.stringify(CIA)); } catch (e) { } }
/* un nom que encara no s'ha buscat (o que fa dies que no es va trobar) */
function demanaCia(k, q){ if (CIA_VA[k]) return; CIA_VA[k] = 1; buscaCia(q).then(function(x){ if (!x && navigator.onLine === false) { CIA_VA[k] = 0; return; } CIA[k] = x ? { u: x.u, a: x.w / x.h > 1.45 ? 1 : 0, t: Date.now() } : { u: '', t: Date.now(), v: VW_VERSIO, c: q.curt ? 1 : 0 }; desaCies(); if (x) repintaCies(); }, function(){ CIA_VA[k] = 0; }); }
function repintaCies(){ clearTimeout(CIA_REP); CIA_REP = setTimeout(function(){ if (!D) return; if (OBERT) { if ($('#f_companyia')) logoCamp(true); else if (window.PR && $('#pr_cos')) pintaPreus(); return; } if (TAB !== 'mapa') { var y = window.scrollY; pintar(); window.scrollTo(0, y); } }, 160); }

/* ---------- posar-lo ---------- */
var CIA_AMB = /^(srt|sr|bts|citylink|intercity|interbus|go ?bus|fast ferries|postbus|transport co|airport limousine)$/;   // noms que són companyies diferents segons el país
function imgCia(k, x, nom){ return '<img class="aer cia' + (x.a ? ' ample' : '') + '" data-cia="' + esc(k) + '" src="' + esc(x.u) + '" alt="' + esc(nom) + '" referrerpolicy="no-referrer" decoding="async">'; }
/* t = { companyia, plataforma, tipus, origen, web }. com: true = només si ja se sap · 'curt' = es busca només si és a la taula */
function logoCia(t, com){ var nom = String(t.companyia || '').split(/\s+\+\s+|\s*\/\s*/)[0].trim(), taula = false; if (nom.length < 2) { nom = String(t.plataforma || '').trim(); taula = true; if (nom.length < 2) return ''; }
  var n = CIES.net(nom), cc = '', k; if (!n) return ''; if (CIA_AMB.test(n) && window.paisDe) cc = paisDe(t.origen); k = (taula ? 'w:' : '') + n + (cc ? '|' + cc : ''); var x = CIA[k];
  if (x && x.u) return imgCia(k, x, nom); if (x && x.v === VW_VERSIO && Date.now() - x.t < 12096e5 && (!x.c || com === 'curt')) return ''; if (com !== true) demanaCia(k, { curt: com === 'curt', nom: nom, md: modeDe(t.tipus), cc: cc || (window.paisDe && t.origen ? paisDe(t.origen) : ''), web: t.web, taula: taula }); return ''; }
/* el que s'ha retallat del bitllet */
function logoDocu(t){ var g = t && t.logo; return g && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(g.u || '') ? '<img class="aer cia doc' + (g.a ? ' ample' : '') + '" src="' + g.u + '" alt="' + esc(t.companyia || '') + '" decoding="async">' : ''; }
/* el logo d'un trajecte: el de l'aerolínia, el de la companyia o el del bitllet ('' si no se sap) */
function logoTram(l){ var t = l && l.t; if (!t) return ''; if (modeDe(t.tipus) === 'avio') return logoAer(aerTram(l)) || logoDocu(t); return logoCia(t) || logoDocu(t); }
function ambLogo(ic, logo){ return logo ? '<span class="vl">' + ic + logo + '</span>' : ic; }
/* la icona d'un trajecte: la del transport i, al costat, el logo de la companyia */
function icTram(l, ic){ return l && l.t ? ambLogo(ic || icTrans(l.t.tipus), logoTram(l)) : ''; }
/* si un logo de fora ja no carrega, es treu i es torna a buscar un altre dia */
document.addEventListener('error', function(e){ var i = e.target; if (!i || !i.dataset || !i.dataset.cia) return; var k = i.dataset.cia; if (navigator.onLine !== false && CIA[k]) { CIA[k] = { u: '', t: Date.now(), v: VW_VERSIO }; desaCies(); } if (i.isConnected) i.remove(); }, true);

/* ---------- el bitllet que s'adjunta ----------
   Si hi surt la companyia, la seva web o el seu logo, s'aprofita. Tot es mira aquí, al dispositiu. foto = el que n'ha llegit ocr.js, si és una imatge */
var LOGODOC_C = null;
function carregaLogodoc(){ if (!LOGODOC_C) LOGODOC_C = window.LOGODOC ? Promise.resolve() : new Promise(function(ok, ko){ var s = document.createElement('script'); s.src = 'js/logodoc.js?v=' + VW_VERSIO; s.onload = ok; s.onerror = function(){ s.remove(); LOGODOC_C = null; ko(new Error('xarxa')); }; document.head.appendChild(s); }); return LOGODOC_C; }
function miraBitllet(f, foto){ var frm = window.FRM; if (!frm || frm.k !== 'transports' || !f) return; frm.mirats = frm.mirats || []; if (frm.mirats.indexOf(f) >= 0) return; frm.mirats.push(f);
  var vol = modeDe(val('f_tipus')) === 'avio'; if (vol && codiAer(val('f_companyia'), val('f_num'))) return;
  frm.logoVa = CIES.carrega().then(carregaLogodoc).then(function(){ return LOGODOC.treu(f, { nom: val('f_companyia'), foto: foto }); }).then(function(r){ if (window.FRM !== frm || !r) return; var e = $('#f_companyia'); if (r.web) frm.o.web = r.web;
      if (e && !e.value.trim() && r.nom && modeDe(val('f_tipus')) !== 'avio') { e.value = r.nom; e.classList.add('om-ple'); }
      if (r.logo && !frm.senseLogo && !(frm.o.logo && frm.logoDe !== f)) { frm.o.logo = r.logo; frm.logoDe = f; } logoCamp(); }).catch(function(e){ if (window.console) console.info('logo:', e && e.message); }); }
/* s'ha tret l'arxiu d'on havia sortit el logo */
function treuBitllet(f){ var frm = window.FRM; if (frm && frm.logoDe && frm.logoDe === f) { delete frm.o.logo; frm.logoDe = null; logoCamp(); } }
/* abans de desar: si la companyia ja té logo a internet, el retallat no cal */
function logoFinal(o){ if (o.logo && modeDe(o.tipus) !== 'avio' && logoCia(o, true)) delete o.logo; ['logo', 'web'].forEach(function(k){ if (!o[k]) delete o[k]; }); return o; }

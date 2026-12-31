/* =================== LES AEROLÍNIES ===================
   (els trens, busos, vaixells i cotxes, a companyies.js)
   Al costat de l'avió de cada vol hi surt el logo de la companyia, si se sap quina és. Es treu del nom (encara que no sigui exacte) o del número de vol («VJ997» és VietJet).
   Si no és a la taula ni s'hi assembla, es pregunta a la IA gratuïta: només se li diu el nom de la companyia. Els logos els serveixen webs públiques de vols; si no carreguen, es queda l'avió tot sol */
var AER_T = 'VY vueling|IB iberia|I2 iberia express|UX air europa|V7 volotea|YW air nostrum,iberia regional|NT binter,binter canarias|FR ryanair,rayanair|U2 easyjet,easy jet|W6 wizz air,wizz|W4 wizz air malta|LH lufthansa|EW eurowings|DE condor|X3 tuifly,tui fly|4Y discover airlines,eurowings discover|AF air france|TO transavia france|HV transavia|KL klm,royal dutch|SN brussels airlines|BA british airways|LS jet2,jet 2|BY tui airways,tui|EI aer lingus|VS virgin atlantic|LX swiss,swiss international|WK edelweiss|OS austrian airlines|AZ ita airways,ita,alitalia|NO neos|TP tap,tap air portugal,tap portugal|S4 azores airlines,sata|SK sas,scandinavian airlines|DY norwegian,norwegian air shuttle|N0 norse atlantic,norse|AY finnair|FI icelandair|BT airbaltic,air baltic|LO lot,lot polish airlines|OK czech airlines|QS smartwings|RO tarom|FB bulgaria air|JU air serbia|OU croatia airlines|A3 aegean airlines|OA olympic air|GQ sky express|CY cyprus airways|KM km malta airlines,air malta|TK turkish airlines,thy|PC pegasus airlines|VF ajet,anadolujet|XQ sunexpress,sun express|LG luxair|WF wideroe|PS ukraine international|J2 azerbaijan airlines,azal|HY uzbekistan airways|KC air astana|A9 georgian airways|2W world2fly|E9 iberojet|PU plus ultra|PM canaryfly|LL level|' +
  'SV saudia,saudi arabian airlines,saudi airlines|XY flynas|F3 flyadeal|QR qatar airways|EK emirates|FZ flydubai|EY etihad airways|G9 air arabia|3O air arabia maroc|WY oman air|OV salamair|GF gulf air|KU kuwait airways|J9 jazeera airways|RJ royal jordanian|ME middle east airlines,mea|LY el al|IR iran air|IA iraqi airways|' +
  'AT royal air maroc,ram|TU tunisair|MS egyptair,egypt air|SM air cairo|ET ethiopian airlines|KQ kenya airways|WB rwandair|SA south african airways|MK air mauritius|MD madagascar airlines,air madagascar|HC air senegal|VR cabo verde airlines,tacv|TC air tanzania|PW precision air|HM air seychelles|AH air algerie|4Z airlink|FA flysafair,safair|UU air austral|' +
  'VJ vietjet air,vietjet,viet jet|VZ thai vietjet,thai vietjet air|VN vietnam airlines|QH bamboo airways|VU vietravel airlines|BL pacific airlines,jetstar pacific|SQ singapore airlines|TR scoot|3K jetstar asia|JQ jetstar|GK jetstar japan|MH malaysia airlines|FY firefly|AK airasia,air asia|D7 airasia x,air asia x|FD thai airasia,thai air asia|QZ indonesia airasia,indonesia air asia|Z2 philippines airasia|OD batik air malaysia,malindo air|ID batik air|JT lion air|IW wings air|IU super air jet|GA garuda indonesia,garuda|QG citilink|SJ sriwijaya air|IP pelita air|8B transnusa|TG thai airways|SL thai lion air|DD nok air|PG bangkok airways|K6 cambodia angkor air,air cambodia|KR cambodia airways|QV lao airlines|8M myanmar airways international,mai|PR philippine airlines|5J cebu pacific|T6 airswift|BI royal brunei airlines|CX cathay pacific|UO hk express,hong kong express|HX hong kong airlines|NX air macau|CI china airlines|BR eva air|JX starlux|IT tigerair taiwan,tigerair|CA air china|MU china eastern|CZ china southern|HU hainan airlines|3U sichuan airlines|ZH shenzhen airlines|MF xiamen airlines|9C spring airlines|HO juneyao airlines|JL japan airlines,jal|NH ana,all nippon airways|MM peach|BC skymark|ZG zipair|KE korean air|OZ asiana airlines|7C jeju air|LJ jin air|TW tway air,t way|BX air busan|RS air seoul|ZE eastar jet|YP air premia|OM miat,miat mongolian|AI air india|IX air india express|6E indigo|SG spicejet|QP akasa air|UL srilankan airlines,sri lankan|BG biman bangladesh,biman|BS us bangla|PK pakistan international,pia|RA nepal airlines|KB druk air|B3 bhutan airlines|Q2 maldivian|' +
  'QF qantas|VA virgin australia|NZ air new zealand|FJ fiji airways|TN air tahiti nui|VT air tahiti|SB aircalin|PX air niugini|' +
  'AA american airlines|UA united airlines,united|DL delta air lines,delta|WN southwest airlines|B6 jetblue|AS alaska airlines|NK spirit airlines|F9 frontier airlines|HA hawaiian airlines|G4 allegiant|SY sun country|AC air canada|WS westjet|TS air transat|PD porter airlines|F8 flair|AM aeromexico|Y4 volaris|VB viva aerobus,viva|AV avianca|LA latam,lan,tam|CM copa airlines,copa|JA jetsmart|H2 sky airline|AR aerolineas argentinas|FO flybondi|G3 gol|AD azul|OB boliviana de aviacion,boa|P5 wingo|UP bahamasair|BW caribbean airlines|CU cubana de aviacion,cubana|DM arajet|BF french bee|SS corsair|TX air caraibes';
var AER_OACI = 'VLGVY RYRFR EZYU2 EJUU2 VJCVJ HVNVN SVASV SIASQ TGWTR AXMAK QTRQR UAEEK ETDEY THYTK PGTPC IBEIB IBSI2 AEAUX WZZW6 BAWBA AFRAF DLHLH KLMKL SWRLX TAPTP THATG BKPPG GIAGA LNIJT BTKID CTVQG AWQQZ AIQFD CPACX EVABR CALCI JALJL ANANH KALKE AAROZ AICAI IGO6E QFAQF JSTJQ MASMH CEB5J PALPR NAXDY FINAY SASSK VOEV7 EWGEW AALAA UALUA DALDL ETHET MSRMS RAMAT';
var AER_N = null, AER_C = {}, AER_CURT = {}, AER_IC = {}, AER_VIST = {}, AER_KO = {}, AER_IA = (function(){ try { return JSON.parse(localStorage.getItem('vw-aer') || '{}'); } catch (e) { return {}; } })(), AER_PREG = null;
var AER_BUIDES = /^(air|airlines?|airways?|lines?|lineas?|linies|aereas|aeries|aerolineas?|aerolinies|international|internacional|group|company|co|ltd|sa|aviation|the|de|la|vol|vuelo|flight|low|cost)$/;
var AER_LOGO = [function(c){ return 'https://pics.avs.io/al_square/128/128/' + c + '.png'; }, function(c){ return 'https://www.gstatic.com/flights/airline_logos/70px/' + c + '.png'; }];

function netAer(t){ return pla(t).replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function nucliAer(t){ return netAer(t).split(' ').filter(function(w){ return w && !AER_BUIDES.test(w); }).join(''); }
/* quantes lletres s'han de canviar per passar d'una paraula a l'altra (com a molt m) */
function lletres(a, b, m){ if (Math.abs(a.length - b.length) > m) return m + 1; var P = [], i, j; for (j = 0; j <= b.length; j++) P[j] = j; for (i = 1; i <= a.length; i++) { var d = P[0], mn = P[0] = i; for (j = 1; j <= b.length; j++) { var t = P[j]; P[j] = Math.min(P[j] + 1, P[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; if (P[j] < mn) mn = P[j]; } if (mn > m) return m + 1; } return P[b.length]; }
function preparaAer(){ AER_N = {}; AER_T.split('|').forEach(function(l){ var c = l.slice(0, 2); l.slice(3).split(',').forEach(function(n, i){ if (!i) AER_C[c] = n; AER_N[n] = c; AER_N[n.replace(/ /g, '')] = c; var k = nucliAer(n); if (k.length > 2 && !AER_CURT[k]) AER_CURT[k] = c; }); }); AER_OACI.split(' ').forEach(function(x){ AER_IC[x.slice(0, 3)] = x.slice(3); }); }
/* el codi de la companyia (dues lletres), del nom o del número de vol. '' si no se sap */
function codiAer(nom, num){ nom = String(nom || '').trim(); num = String(num || '').trim(); var q = nom + '|' + num; if (q === '|') return ''; if (AER_VIST[q]) return AER_VIST[q]; if (!AER_N) preparaAer();
  var c = '', L = nom.split(/\s*(?:\+|\/|,|&|\bi\b|\by\b|\band\b)\s*/i).filter(Boolean); if (L.length > 1) L.unshift(nom);
  L.some(function(t){ var n = netAer(t).replace(/ ?\b[a-z0-9]{2} ?\d{1,4}$/, ''); c = AER_N[n] || AER_N[n.replace(/ /g, '')] || AER_CURT[nucliAer(n)] || (/^[A-Z0-9]{2}$/.test(t) && AER_C[t] ? t : ''); return c; });
  if (!c) [num, nom].some(function(t){ var m = t.toUpperCase().match(/(?:^|[^A-Z0-9])([A-Z]{2}|[A-Z]\d|\d[A-Z])[\s-]?\d{1,4}(?![A-Z0-9])/), o = !m && t.toUpperCase().match(/(?:^|[^A-Z])([A-Z]{3})[\s-]?\d{1,4}\b/); c = m ? AER_C[m[1]] || /^[A-Z]{2}$/.test(m[1]) ? m[1] : '' : o ? AER_IC[o[1]] || '' : ''; return c; });
  if (!c) L.some(function(t){ var k = nucliAer(t), mx = k.length > 6 ? 2 : k.length > 3 ? 1 : 0, mi = mx + 1; if (!mx) return false; Object.keys(AER_CURT).forEach(function(x){ if (x.length < 4) return; var d = k.length > 4 && x.length > 4 && (x.indexOf(k) === 0 || k.indexOf(x) === 0) ? .5 : lletres(k, x, mx); if (d < mi) { mi = d; c = AER_CURT[x]; } }); return c; });
  if (!c && nom.length > 2) { var g = AER_IA[netAer(nom)]; if (g) c = g === '-' ? '' : g; else demanaAer(nom); }
  if (c) AER_VIST[q] = c; return c; }
/* Els números manen sobre la companyia comuna de les reserves antigues.
   Sense sentit concret (Despeses) es combinen l'anada i la tornada activa. */
function codisVol(N, antiga){
  var C = [];
  N.forEach(function(n){ var c = codiAer('', n); if (c && C.indexOf(c) < 0) C.push(c); });
  if (!C.length && antiga) { var c = codiAer(antiga, ''); if (c) C.push(c); }
  return C;
}
function numsReserva(t, torn){
  var N = torn ? [] : numerosTrams(t);
  return torn !== false && t.tornada && t.tornada.activa ? N.concat(numerosTrams(t.tornada)) : N;
}
function aerTram(l, i){
  if (!l || !l.t || modeDe(l.t.tipus) !== 'avio') return '';
  var N = numsReserva(l.t, !!l.torn);
  return codisVol(i == null ? N : [N[i]], l.t.companyia)[0] || '';
}
function nomAer(c){ if (!AER_N) preparaAer(); return (AER_C[c] || c).replace(/(^| )[a-z]/g, function(x){ return x.toUpperCase(); }); }
function logosVol(C){
  var L = C.map(logoAer).filter(Boolean);
  if (L.length < 2) return L[0] || '';
  /* fins a quatre companyies, un mosaic; si en són dues o tres, l'avió hi omple el que queda */
  var mes = L.length > 4 ? '<small>+' + (L.length - 3) + '</small>' : L.length < 4 ? '<span class="aer-av" aria-hidden="true">' + ICO_VOLA + '</span>' : '';
  return '<span class="aer-grup" title="' + esc(C.map(nomAer).join(', ')) + '">' + L.slice(0, L.length > 4 ? 3 : 4).join('') + mes + '</span>';
}
function logoAer(c){ if (!c || AER_KO[c]) return ''; return '<img class="aer" data-aer="' + c + '" src="' + AER_LOGO[0](c) + '" alt="' + esc(nomAer(c)) + '" referrerpolicy="no-referrer" decoding="async">'; }
/* l'avió i, al costat, el logo de la companyia (si se sap quina és) */
function volAmbLogo(c, avio){ var x = logoAer(c); avio = avio || ICO_VOLA; return x ? '<span class="vl">' + avio + x + '</span>' : avio; }
/* si un logo no carrega, es prova l'altra web i, si tampoc, hi torna l'avió */
document.addEventListener('error', function(e){ var i = e.target; if (!i || !i.dataset || !i.dataset.aer) return; var n = +(i.dataset.n || 0) + 1, c = i.dataset.aer; if (n < AER_LOGO.length) { i.dataset.n = n; i.src = AER_LOGO[n](c); return; } if (navigator.onLine !== false) AER_KO[c] = 1; if (i.isConnected) {
    var g = i.closest('.aer-grup'), v = i.closest('.vl'), camp = i.closest('.aer-c');
    i.remove();
    if (g && !g.querySelector('img')) g.remove();
    if (camp && !camp.querySelector('img')) camp.remove();
    if (v && !v.querySelector('img')) v.replaceWith(v.firstElementChild);
  } }, true);
/* un nom que no és a la taula: es pregunta un sol cop i es recorda en aquest dispositiu */
function demanaAer(nom){ var k = netAer(nom); if (!k || AER_IA[k] || AER_PREG || !window.iaPregunta) return; AER_PREG = k;
  iaPregunta([{ role: 'system', content: 'You identify airlines. Reply only with JSON.' }, { role: 'user', content: 'Which airline is meant by "' + String(nom).slice(0, 60).replace(/["\n]/g, ' ') + '"? It may be misspelled, incomplete or in another language. Reply {"iata":"two-character IATA code"} or {"iata":""} if it is not an airline or you are not sure.' }],
    function(t){ var j = iaJson(t), c = j && String(j.iata || '').toUpperCase().trim(); return j && 'iata' in j ? (/^([A-Z]{2}|[A-Z]\d|\d[A-Z])$/.test(c) ? c : '-') : null; })
    .then(function(c){ AER_IA[k] = c; try { localStorage.setItem('vw-aer', JSON.stringify(AER_IA)); } catch (e) { } if (c !== '-' && D && !OBERT && TAB !== 'mapa') { var y = window.scrollY; pintar(); window.scrollTo(0, y); } }, function(){ }).then(function(){ AER_PREG = null; }); }

/* ---------- els colors de cada aerolínia ----------
   Al mapa, l'avió de cada vol va pintat com els de la seva companyia: la cua, les puntes de les ales i el fuselatge. Els de les més conegudes són en aquesta taula (codi, cua, puntes, fuselatge si no és blanc, ales i morro).
   Els de la resta surten del seu logo: es mira, aquí al dispositiu, quins colors hi manen, i es recorden */
var AER_LL = 'VY ffcc00,4b4f54|IB d7192d,ffb81c|I2 d7192d,ffb81c|YW d7192d,ffb81c|UX 0b5cab,35b6e6|V7 d2123c,8f1b3f|NT 0a8a3a,ffd200|FR 0b2e83,f1c933|U2 ff6600|W6 c6007e,32127a|W4 c6007e,32127a|LH 05164d|EW 8f174f,00a8d6|DE ffb000,,,fff,ffb000|' +
  'X3 70cbf4,e2001a,70cbf4|BY 70cbf4,e2001a,70cbf4|4Y 0a2f6b,f5a300|AF 0b2265,e1000f|TO 00c263|HV 00c263|KL fff,00315c,00a1de,eef3f7|SN 0c1d4f,e1141c|BA 0b2e83,e1251b|LS e2001a,,f1f3f6|EI 007b7f,00a19a|VS e10a17,5b1060|LX e2001a|' +
  'WK e2001a|OS d81e05|AZ 1558b0,d5a94b,1558b0,eef3f7|NO 1d3e8a,e2001a|TP da291c,00a551|S4 0072ce,7cc3ee|SK 0a0f8f|DY 0d2a5c,d81939,,eef3f7,d81939|N0 1d3a4f,f0b58a|AY 0b1560|FI 001b71,ffc20e|BT b9cf00|LO 11397e|OK d7141a,11457e|' +
  'QS f26522,0054a6|RO 0b3c8c|FB 00966e,d62612|JU c6363c,1f2f55|OU e30613,0a4a9c|A3 0a3f7d,2f7fc4|OA 00358e,ffd400|GQ 0a3c7d,00aeef|CY 1c2d5a,f9a01b|KM d0103a|TK c70a0c|PC ffc20e,ee3124|VF 0046ad,e30a17|XQ fdb813,00539f|LG 00a1de|' +
  'WF 007a53,78be20|PS 004b93,ffd500|J2 0090c9|HY 0099d8,1eb53a|KC b9975b,00778b|A9 c8102e|2W 00305e,f7a600|PU d0103a|LL 00a6d6,c4d600|SV 00693c,b99a5b|XY 00a59b,6a2c91|F3 5f259f,c4d600|QR 5c0632,,e9e9ea|EK d71921,00732f|' +
  'FZ 005eb8,f58220|EY bd8b13,8c7a52,f3efe6|G9 e3000f|WY 0093a7,b9975b|GF 9c7c38,,f7f3e6|KU 0078c1|J9 0096d6|RJ 3d3d42,c5a15a,3d3d42,e9ecef|ME 00843d,e4002b|LY 0038b8,7fb2e5|AT c1272d,006233|TU e70013|MS 00205b,c69214|' +
  'SM 1c4e9d,f8b200|ET 00793a,ffd100,f4f4f2|KQ c8102e,006b3f|WB 00a1de,fad201|SA 007749,ffb81c|MK d50032|VJ e21b23,ffd200|VZ e21b23,ffd200|VN 0a6a85,deb406,0a6a85,eef3f7|QH 00833e,0072bc|VU 00529b,fdb913|' +
  'BL 0072bc,deb406|SQ 00266b,f99f1c|TR ffe500,1a1a1a|3K ff5115,,e3e6ea|JQ ff5115,,e3e6ea|GK ff5115,,e3e6ea|MH 0a3da5,da291c|FY f58220|AK e4002b|D7 e4002b|FD e4002b|QZ e4002b|' +
  'Z2 e4002b|OD 8c2633,c8a45c|ID 8c2633,c8a45c|JT e31e24|SL e31e24|IW e31e24|GA 008996,004b87|QG 00933c,7ac143|SJ 0054a6,ed1c24|TG 4b1c6b,e0a526|DD ffd300,f58220,ffd300|PG 00529b,f9b000|K6 1b3e93,c8a04a|QV 1f3a93,ffd200|' +
  '8M f5a800,003da5|PR 0033a0,e4002b|5J ffd100,0072bc|BI f2cd00,222222|CX 005d63|UO 6d2c91,e5007e|HX d71920|NX 00539f,ed1c24|CI d9447c,3a3f95|BR 00643c,f58220|JX b08d70,4a4a4a,f1ebe3|IT f36f21,1a1a1a|CA c8102e,1d3f94|MU d7000f,004098|' +
  'CZ 0081cc,e60012|HU e60012,f9b000|3U e60012|ZH c8102e,d9a441|MF 0067b1|9C 1a9b49|HO a50034,c69c4b|JL cc0000,1a1a1a|NH 13448f,00a3e0|MM e2007f,f7b6d6,e2007f,fdeaf4|BC 003a8c,ffe100|ZG 6f7a80,00b388|KE 8ccbe8,0a3d91,8ccbe8|' +
  'OZ d2232a,f9b000,f0efea|7C ff5000|LJ 97bf0d,5c2d91|TW d7282f|BX 0072bc,8dc63f|RS 00b2a9|ZE e4002b|YP 1b2a49,7d8ca3|OM 0b2c6f,c69214|AI da0e29,f3b229|IX ff5a00,00a3ad|6E 001b94|SG e31e24,ffc72c|QP ff6600,5f259f|UL 14488c,d9272e|' +
  'BG 006a4e,d4002a|BS 0a3b86,e31e24|PK 00693e|RA dc143c,003893|KB ffc400,ff6a13|QF e0001b|VA e1163c,5c0f8b|NZ 111111|FJ 5c4033,a67c52|TN 009ca6,ce0e2d|AA b61f23,0d73a5,dfe3e8|UA 005daa|DL c8102e,003268|WN 304cb2,ffbf27,304cb2|' +
  'B6 003876,5bc2e7|AS 01426a,6cc04a|NK ffec00,1a1a1a,ffec00|F9 006643|HA 413691,ce0c88|G4 01579b,f58220|SY f47b20,003b70|AC 1a1a1a,d22630|WS 00a0af,003a63|TS 0061a1,2ab7e6|PD 002855|F8 1a1a1a,b5e000|AM 0b2343|Y4 8d2d8b,a6ce39|' +
  'VB 00a551|AV e1251b|LA 1b0088,e8114b|CM 005cb9,bfa15f|AR 0073cf,003b70|FO ffc800,1a1a1a|G3 ff7020|AD 002f6c,6cc24a|OB 003da5,ffc72c|BF 0057a8|SS 002d62,00a4b4|TX 00a3ad,f5a800', AER_LL_M = null, AER_LL_ARA = {};
function llibrea(c, fet){ if (!c) return null; if (!AER_LL_M) { AER_LL_M = {}; try { AER_LL_M = JSON.parse(localStorage.getItem('vw-aerc') || '{}') || {}; } catch (e) { } AER_LL.split('|').forEach(function(l){ AER_LL_M[l.slice(0, 2)] = l.slice(3); }); }
  var l = AER_LL_M[c]; if (l == null) { if (!AER_LL_ARA[c]) { AER_LL_ARA[c] = 1; colorsLogo(AER_LOGO[0](c)).then(function(x){ if (!x) return; AER_LL_M[c] = x; try { var M = JSON.parse(localStorage.getItem('vw-aerc') || '{}') || {}; M[c] = x; localStorage.setItem('vw-aerc', JSON.stringify(M)); } catch (e) { } if (fet) fet(); }); } return null; }
  var p = l.split(','), h = function(x){ return x ? '#' + (x.length === 3 ? x.replace(/./g, '$&$&') : x) : ''; }; return { cua: h(p[0]), punta: h(p[1] || p[0]), cos: h(p[2]) || '#ffffff', ala: h(p[3]), morro: h(p[4]) }; }
/* els dos colors que manen en un logo, sense comptar-hi el blanc: «cua,puntes» */
function colorsLogo(u){ return new Promise(function(ok){ var i = new Image(); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; i.onerror = function(){ ok(null); };
    i.onload = function(){ try { var n = 48, cv = document.createElement('canvas'), g = cv.getContext('2d'), B = {}; cv.width = cv.height = n; g.drawImage(i, 0, 0, n, n); var d = g.getImageData(0, 0, n, n).data;
        for (var p = 0; p < d.length; p += 4) { if (d[p + 3] < 200) continue; var r = d[p], v = d[p + 1], b = d[p + 2], mx = Math.max(r, v, b), s = mx - Math.min(r, v, b), k = 'n'; if (s < 38) { if (mx > 150) continue; } else k = Math.round((((mx === r ? (v - b) / s : mx === v ? 2 + (b - r) / s : 4 + (r - v) / s) * 60 + 360) % 360) / 20) % 18;
          var x = B[k] = B[k] || { k: k, n: 0, c: [0, 0, 0] }, w = k === 'n' ? .55 : .5 + s / 255; x.n += w; x.c[0] += r * w; x.c[1] += v * w; x.c[2] += b * w; }
        var L = Object.keys(B).map(function(k){ return B[k]; }).sort(function(a, b){ return b.n - a.n; }), hex = function(x){ return x.c.map(function(q){ return ('0' + Math.round(q / x.n).toString(16)).slice(-2); }).join(''); }; if (!L.length) { ok(null); return; }
        var a = L[0], z = L.slice(1).filter(function(x){ var q = Math.abs(a.k - x.k); return x.n > a.n * .1 && (a.k === 'n' || x.k === 'n' ? a.k !== x.k : Math.min(q, 18 - q) > 1); })[0]; ok(hex(a) + (z ? ',' + hex(z) : '')); } catch (e) { ok(null); } }; i.src = u; }); }

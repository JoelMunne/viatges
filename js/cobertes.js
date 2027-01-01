/* =================== LA FOTO DE CADA RESERVA ===================
   A dalt de la finestra d'una reserva hi surt el que és, i no una foto qualsevol del lloc:
     - un vol: un avió de la seva aerolínia · un tren, un bus o un vaixell: un de la seva companyia (Wikimedia Commons)
     - una activitat: allò que es va a veure (Viquipèdia i Commons)
     - un allotjament: la foto que en té trivago, que és la de Booking, Trip.com, Agoda…; si no hi és, el mapa del punt exacte
     - si no se'n troba cap, una de triada a mà per a cada cosa (un tren, una llanxa, esnòrquel, un temple…); són de Pexels, d'ús lliure
   I amb la càmera se n'hi pot posar una de pròpia, que veu tot el grup i es desa xifrada com la resta d'arxius.
   A fora només s'hi envia el nom de la companyia, de l'activitat o de l'allotjament (i la ciutat o el punt on és). Es busca un sol cop: queda desat en aquest dispositiu. */
var COB = (function(){ try { ['vw-cob', 'vw-cob2'].forEach(function(k){ localStorage.removeItem(k); }); var C = JSON.parse(localStorage.getItem('vw-cob3') || '{}') || {}; Object.keys(C).forEach(function(k){ var f = /^a\|/.test(k) && C[k].F[0]; if (f && f.w === 'trivago' && f.st == null) delete C[k]; }); return C; } catch (e) { return {}; } })(), COB_ARA = {}, COB_PROPIA = {};
function desaCob(k, F){ COB[k] = { t: Date.now(), F: F }; var K = Object.keys(COB); if (K.length > 140) K.sort(function(a, b){ return COB[a].t - COB[b].t; }).slice(0, 30).forEach(function(x){ delete COB[x]; }); try { localStorage.setItem('vw-cob3', JSON.stringify(COB)); } catch (e) { } return F; }
/* les que es van trobar valen mig any; si no se'n va trobar cap, es torna a mirar al cap de dues setmanes */
function sabuda(k){ var c = COB[k]; return c && Date.now() - c.t < (c.F.length ? 15552e6 : k.startsWith('a3|') ? 3600000 : 12096e5) ? c.F : null; }

/* ---------- les triades a mà ---------- */
var COB_PX = { avio: '33110743 36863382 14482714', tren: '18463818 37622229 543223', 'tren:VN': '28448335', 'tren:CH': '2031758', 'tren:CN': '40180390', bus: '41679367 39612394 31988790', transfer: '28897042 17702304', vaixell: '41675927 15047915 38602955 32408246', cotxe: '31881091 4577585 2036544', moto: '31582427 36528026', altres: '17702304',
  '🏛️': '31267774 3037096', '🛕': '8821868 29606775', '🤿': '9202651 17941856', '🏄': '23948466 37606687', '🛶': '36911651 10964091', '⛴️': '6876807', '🥾': '7565966 3098647', '💆': '9146381 6629530', '🎭': '713149', '🎢': '10981054 17665574', '🐘': '17103710 11870159', '🌿': '14055690 12360414', '🍜': '36874496 8629103 11905679', '🏖️': '3319712 188014', '🌇': '19949374 5717810' };
function sumaT(t){ for (var h = 7, i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
/* sempre la mateixa per a la mateixa reserva */
function cobTriada(k, clau, cc){ var L = COB_PX[k + ':' + cc] || COB_PX[k]; if (!L) return null; L = L.split(' '); var i = L[sumaT(clau) % L.length]; return { u: 'https://images.pexels.com/photos/' + i + '/pexels-photo-' + i + '.jpeg?auto=compress&cs=tinysrgb&w=1000', p: 'https://www.pexels.com/photo/' + i + '/', g: 1 }; }

/* ---------- buscar-ne ---------- */
/* les fotos de Commons que surten amb aquestes paraules: mida, any, autor i si és de les reconegudes com a bones */
function cobCerca(q, n){ return wikiQ('commons.wikimedia.org', 'generator=search&gsrnamespace=6&gsrlimit=' + (n || 40) + '&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap') + '&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName%7CAssessments%7CDateTimeOriginal&iiurlwidth=960').then(function(r){
  var net = function(x){ return String(x && x.value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70); };
  return (r.pages || []).sort(function(a, b){ return a.index - b.index; }).map(function(p, i){ var z = (p.imageinfo || [])[0], m = z && z.extmetadata || {}; if (!z || !/jpe?g|webp|png/.test(z.mime || '') || !/^https:\/\/[\w.-]+\.wikimedia\.org\//.test(z.thumburl || '')) return null;
    return { t: String(p.title).replace(/^File:|\.\w+$/g, ''), i: i, w: z.width, r: z.width / z.height, bona: /quality|featured|valued/.test(net(m.Assessments)), any: +(net(m.DateTimeOriginal).match(/\b(19\d\d|20\d\d)\b/) || [])[1] || 0,
      f: { u: z.thumburl.split('?')[0], p: /^https:\/\/commons\.wikimedia\.org\//.test(z.descriptionurl || '') ? z.descriptionurl : 'https://commons.wikimedia.org/', a: net(m.Artist), l: net(m.LicenseShortName), w: z.width } }; }).filter(Boolean); }); }
function cobMoltes(Q){ var ko = 0; return Promise.all(Q.map(function(q){ return cobCerca(q).catch(function(){ ko++; return []; }); })).then(function(R){ if (ko === Q.length) throw new Error('sense connexió'); var ja = {}, L = []; R.forEach(function(X){ X.forEach(function(x){ if (!ja[x.t]) { ja[x.t] = 1; L.push(x); } }); }); return L; }); }
/* si el nom hi surt sencer (no com a tros d'una altra paraula) */
function diuNom(t, nom){ return new RegExp('(^|[^a-z0-9])' + pla(nom).replace(/[^a-z0-9]+/g, '[^a-z0-9]{0,3}') + '([^a-z0-9]|$)').test(pla(t)); }
/* els punts que valen per a totes: que sigui apaïsada, gran, recent i de les bones */
function cobPunts(x){ return (x.r >= 1.3 && x.r <= 2.4 ? 1 : x.r < 1.18 || x.r > 3 ? -6 : 0) + (x.w >= 3000 ? .8 : x.w < 1100 ? -3 : 0) + (x.bona ? 2.6 : 0) + (x.any >= 2012 ? .8 : x.any && x.any < 2006 ? -2 : 0) - x.i * .04; }
/* de les que tenen més punts, es treuen les fosques i les grises (es miren en molt petit, uns 5 kB cadascuna). cel: són avions, i lluen més volant que no pas aparcats (gairebé tot és cel) */
function cobMillors(L, min, n, cel){ var ja = {}; L = L.filter(function(x){ return x.v >= min && !ja[x.t] && (ja[x.t] = 1); }).sort(function(a, b){ return b.v - a.v; }).slice(0, cel ? 14 : 8);
  return Promise.all(L.map(function(x){ return galViva(x.f).then(function(z){ if (z) x.v += (z[1] < 62 ? -3 : z[1] < 85 ? -.8 : 0) + (z[0] < 10 ? -2 : Math.min(1, (z[0] - 26) / 24)); if (z && z[2] === 1) x.v = -99; if (z && cel && z[2] > .24 && z[1] > 85) x.v += 1.8; }); })).then(function(){ L.sort(function(a, b){ return b.v - a.v; }); return L.filter(function(x){ return x.v >= min - .8 && x.v > L[0].v - 1.8; }).slice(0, n || 3).map(function(x){ return x.f; }); }); }

var COB_NOAV = /cabin|seat|meal|lounge|interior|cockpit|\bmodels?\b|engine|\btail\b|winglet|logo|check.?in|\bcrew|\bgate\b|boarding|window|\bmaps?\b|route|counter|ticket|poster|advert|\bbus|crash|accident|wreck|sticker|\bwing\b|economy|business class|amenity|\bnose\b|museum|cargo|stairs|\bcars?\b|menu|magazine|uniform|scrap|storage|retro/i;
/* un avió d'aquesta aerolínia. c = el seu codi */
function buscaAvio(c){ if (!AER_N) preparaAer(); var nom = AER_C[c]; if (!nom) return Promise.resolve([]);
  var altres = Object.keys(AER_N).filter(function(n){ return n.length > 4 && AER_N[n] !== c && nom.indexOf(n) < 0 && !/^(discover|smile|condor|swiss|united|delta)$/.test(n); }), punts = function(x){ var t = pla(x.t), v = cobPunts(x) + (diuNom(x.t, nom) ? 2.5 : -1); if (COB_NOAV.test(t)) v -= 6; if (altres.some(function(n){ return diuNom(t, n); })) v -= 4; if (/ and | & | y | und /.test(t)) v -= 3;
    if (/landing|take.?off|approach|departing|in flight|final|airborne|climb/.test(t)) v += 1.4; if (/\ba ?3\d\d|\bb?7[3-8]7|\batr|\be ?1[79]\d|neo\b|\bmax\b/.test(t)) v += 1.3; if (/737.[2-5]\d\d|737.3|7[025]7|747|\bmd.?\d\d|\bdc.?\d|fokker|\b19\d\d\b|\b200\d\b/.test(t)) v -= 1.8; if (/aircraft at|planes|apron|terminal|people|passengers|parked|hangar/.test(t)) v -= 1.6; x.v = v; return x; };
  return cobMoltes(['intitle:"' + nom + '" airbus', 'intitle:"' + nom + '" boeing', '"' + nom + '" (airbus OR boeing) haswbstatement:P6731=Q63348069']).then(function(L){ return L.length > 3 ? L : cobCerca('intitle:"' + nom + '" aircraft').then(function(M){ return L.concat(M); }, function(){ return L; }); }).then(function(L){ return cobMillors(L.map(punts), 3.4, 4, true); }); }
var COB_NOVE = /interior|\bseats?\b|cabin|ticket|timetable|\bmaps?\b|logo|station building|menu|toilet|\bmodels?\b|museum|\bsigns?\b|poster|diagram|stamp|accident|crossing sign|\bbeds?\b|berth|food|\bstaff|uniform|workshop|abandon|\bstops?\b|driver|dashboard|engineer|platform|passengers|people|escalator|entrance|office|counter|mercanc|freight|cargo|graffiti|wreck|steam|heritage/i;
/* un tren, un bus o un vaixell d'aquesta companyia. Amb sigles curtes no se'n pot estar segur: no es busca */
function buscaVehicle(md, nom){ var que = { tren: 'train', vaixell: '(ferry OR boat OR ship)' }[md] || 'bus'; if (pla(nom).replace(/[^a-z0-9]/g, '').length < 4) return Promise.resolve([]);
  return cobMoltes(['intitle:"' + nom + '" ' + que]).then(function(L){ return cobMillors(L.map(function(x){ var t = pla(x.t); x.v = cobPunts(x) + (diuNom(x.t, nom) ? 2.4 : -3) + (COB_NOVE.test(t) ? -4 : 0) + (/coast|\bsea\b|bridge|mountain|landscape|viaduct|curve|viaducto|pont\b/.test(t) ? 1 : 0) + (/city bus|\bcity\b|urban|metro\b|tram/.test(t) && md === 'carretera' ? -1 : 0); return x; }), md === 'tren' ? 4 : 3.2, 3); }); }

/* ---------- les activitats ---------- */
var COB_BUIDA = /^(entrad[ae]s?|entrades|entrance|admission|tickets?|tiquets?|bitllets?|reserva|visit[ae]?s?|visitar|veure|anar|excursi[oó]n?s?|tours?|ruta|passeig|paseo|passejada|barca|barques|barco|boat|creuer|crucero|cruise|classes?|clases?|taller|curs|sopar|dinar|esmorzar|cena|comida|dies?|day|trip|mig|mitja|jornada|nit|night|tarda|mat[ií]|guiad[ae]?|guiat|guided|priva[td][ae]?|free|full|half|amb|con|with|per|por|para|a|al|als|la|el|els|les|las|los|l|d|de|del|dels|des|en|i|y|and|the|to|of|in|at|on|pass|show|espectacle|espectaculo)$/;
function cobMots(t){ return pla(t).replace(/['’]/g, ' ').split(/[^a-z0-9]+/).filter(Boolean); }
/* el que distingeix una activitat: «Barca per Tam Coc» → «Tam Coc»; «Classe de cuina» → res (no és cap lloc concret) */
function cobNucli(nom){ var W = String(nom || '').replace(/\([^)]*\)/g, ' ').replace(/(^|\s)[ld]['’]/gi, ' ').split(/[\s,;:]+/).filter(Boolean), gen = function(w){ return COB_BUIDA.test(pla(w).replace(/[^a-z0-9]/g, '')); }; while (W.length && gen(W[0])) W.shift(); while (W.length && gen(W[W.length - 1])) W.pop();
  var t = W.join(' '), R = W.filter(function(w){ var p = pla(w); return p.replace(/[^a-z0-9]/g, '').length > 2 && !gen(w) && !CONC_IC.entrades.some(function(x){ return x[0].test(p); }) && !/^(tast|menjar|local|tradicional|carrer|street|food|mercat|market|parc|park|platja|beach|temple|museu|museum|illa|island|bici|bike|quad|zipline|tirolina|rafting|parapent)$/.test(p); }); return R.length ? t : ''; }
/* un títol diu el mateix que un nom si hi surten totes les paraules que compten (o, si no cal que hi siguin totes, si les d'un són dins de l'altre) */
function cobSembla(a, b, tot){ var A = cobMots(a).filter(function(w){ return w.length > 3; }), B = cobMots(b).filter(function(w){ return w.length > 3; }), dins = function(X, Y){ return X.length > 0 && X.every(function(w){ return Y.some(function(z){ return z.slice(0, 5) === w.slice(0, 5); }); }); }; return dins(B, A) || !tot && A.length > 1 && dins(A, B); }
function buscaCosa(nom, ciutat, sols){ var nu = cobNucli(nom), N = [String(nom || '').trim(), nu].filter(function(x, i, L){ return x && L.indexOf(x) === i; }), on = ciutat && puntDe(ciutat), ko = 0, c = nomCurt(ciutat || ''); if (!nu) return Promise.resolve([]);
  var P = 'prop=pageimages%7Ccoordinates%7Cinfo&piprop=name&pilimit=20&colimit=20', prop = function(p){ var x = (p.coordinates || [])[0]; return !on ? 0 : x ? km(on, [x.lat, x.lon]) : null; }, foto = function(p){ return p && !p.missing && p.pageimage && !FOTO_NO.test(p.pageimage) ? 'File:' + p.pageimage.replace(/_/g, ' ') : ''; };
  var exacte = function(l){ return function(){ return wikiQ(l + '.wikipedia.org', P + '&titles=' + encodeURIComponent(N.join('|'))).then(function(q){ return (q.pages || []).filter(function(p){ var d = prop(p); return foto(p) && d !== null && d < 130; }).map(foto)[0] || ''; }); }; };
  var cerca = function(l){ return function(){ return wikiQ(l + '.wikipedia.org', P + '&generator=search&gsrlimit=6&gsrsearch=' + encodeURIComponent(nu + (pla(nu).indexOf(pla(c)) < 0 ? ' ' + c : ''))).then(function(q){ return (q.pages || []).sort(function(a, b){ return a.index - b.index; }).filter(function(p){ var d = prop(p); return foto(p) && cobSembla(p.title.replace(/\([^)]*\)/g, ''), sols ? nom : nu, sols) && (d === null ? diuNom(p.title, nu) && diuNom(p.title, c) : d < 130); }).map(foto)[0] || ''; }); }; };
  var lliure = function(){ return cobMoltes(['intitle:"' + nu + '"' + (c && pla(nu).indexOf(pla(c)) < 0 ? ' ' + c : '')]).then(function(L){ return cobMillors(L.map(function(x){ x.v = cobPunts(x) + (diuNom(x.t, nu) ? 2 : -4) + (FOTO_MES.test(x.t) || /terrace|panor|arrossar/i.test(x.t) ? 1.4 : 0) - (FOTO_MENYS.test(x.t) || GAL_FORA.test(x.t) && !GAL_FORA.test(nu) || FOTO_NO.test(x.t + '.jpg') ? 5 : 0); return x; }), 2.6, 1); }); };
  return ['ca', 'es', 'en'].map(exacte).concat(['ca', 'es', 'en'].map(cerca)).reduce(function(z, f){ return z.then(function(x){ return x || f().catch(function(){ ko++; return ''; }); }); }, Promise.resolve('')).then(function(t){
    return t ? galInfo([{ t: t, e: nu, v: 0 }], 600).then(function(L){ return L.length ? [L[0].f] : sols ? [] : lliure(); }) : sols ? [] : lliure(); }, null).catch(function(e){ if (ko > 3) throw e; return []; }); }
/* ---------- els allotjaments ----------
   Primer les fonts oficials verificades, després trivago i Commons. */
var COB_HOTEL = /^(hotels?|hostels?|hostal|hostels|resorts?|villas?|the|and|&|spa|residences?|residence|residencia|apartaments?|apartments?|apartamentos?|aparthotel|guest|guesthouse|house|homestay|suites?|inn|casa|boutique|rooms?|by|del?|els?|les|los|las|la|le|di|da|i|y|en|al|a|bed|breakfast|bnb|b|lodge|pension|pensio)$/;
function motsHotel(nom, ciutat){ var c = cobMots(ciutat || ''), W = cobMots(nom), D = W.filter(function(w){ return !COB_HOTEL.test(w) && c.indexOf(w) < 0; }); return D.length ? D : W.filter(function(w){ return !/^(the|and|by|del?|la|el)$/.test(w); }); }
/* Per acceptar una foto han de coincidir nom i ubicació. La proximitat sola no identifica un hotel. */
function nomHotelNet(nom, ciutat){
  var mots=function(t){return pla(t).match(/[\p{L}\p{N}]+/gu)||[];}, c=mots(ciutat);
  return mots(nom).filter(function(w){return !/^(the|and)$/.test(w) && !c.includes(w);})
    .map(function(w){return w.replace(/^(hotel|villa|suite|apartment|resort|bungalow)s$/, '$1');}).join(' ');
}
function mateixHotel(a,b,ciutat,prop){
  var A=nomHotelNet(a,ciutat), B=nomHotelNet(b,ciutat);
  if (!A || !B || !A.split(' ').some(function(w){return !COB_HOTEL.test(w);})) return false;
  if (A===B) return true;
  if (!prop) return false;
  var curt=function(t){return t.split(' ').filter(function(w){return !/^(hotel|suite|spa|boutique)$/.test(w);}).join(' ');};
  return curt(A)===curt(B) && curt(A).length>=5;
}
/* L'adreça es compara al dispositiu. No s'envia al cercador. */
function carrerHotel(t){
  return pla(t).replace(/\b(jl|jln|jalan|street|st|road|rd|carrer|calle|rue|via|avenue|ave|no|num)\b/g,' ')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function adrecaHotel(h,adreca,ciutat){
  var a=h.address || h.accommodation_address || h.street;
  if(!adreca || !a || typeof a!=='string' || !ciutat)return false;
  var c=pla(ciutat), lloc=pla([h.city_name,h.city,h.accommodation_name,a].filter(Boolean).join(' '));
  if(!diuNom(lloc,c))return false;
  var carrer=function(t){return carrerHotel(t.split(',')[0]).split(' ').filter(function(w){return !cobMots(c).includes(w);}).join(' ');};
  var x=carrer(adreca),y=carrer(a);
  return x===y && x.length>=5 && /\d/.test(x) && /\p{L}/u.test(x);
}
function hotelVerificat(nom,ciutat,adreca){
  var n=nomHotelNet(nom,''), c=pla(ciutat), a=carrerHotel(adreca||'');
  var gili=/\bgili (trawangan|t)\b/;
  if(/^inti bungalows?( gili trawangan)?$/.test(n) && !/\bgili (meno|air)\b/.test(c+' '+a) &&
    (gili.test(c+' '+a) && (!a || /\bikan hiu\b/.test(a) || a.startsWith('gili trawangan')) ||
      /\bikan hiu\b/.test(a) && /\b(83352|lombok|gili)\b/.test(c+' '+a)))
    return {u:'https://q-xx.bstatic.com/xdata/images/hotel/max1280/848665966.jpg?k=002e91c164406c145d4ef3aed3036ca65025b6afeabb1245ec7ba0878209515f&o=&a=328129',p:'https://www.laterooms.com/en-us/hotel/gili-trawangan/inti-bungalows/',w:'fitxa',a:'Inti Bungalows · LateRooms',b:'https://www.booking.com/hotel/id/inti-bungalows.html'};
  return hotelOficial(nom,ciutat);
}
function hotelOficial(nom,ciutat){
  var c=pla(ciutat).replace(/[^\p{L}\p{N}]+/gu,' ').trim(), n=nomHotelNet(nom,'');
  if (/^ubud( bali)?( indonesia)?$/.test(c) && /^kakul villa suite( ubud)?$/.test(n))
    return {u:'https://kakulvillasandsuites.com/wp-content/uploads/2026/06/1-kakul-rasa-11062026-1536x1152.webp',p:'https://kakulvillasandsuites.com/',w:'oficial',a:'Kakul Villas & Suites',b:'https://www.booking.com/hotel/id/kakul-villa-ubud.html',g:'ChIJcx3AW5g90i0RXAPEvVj6TpI'};
}
function provaHotel(f){
  return new Promise(function(ok){
    var i=new Image(), fi=function(bo){clearTimeout(t);i.onload=i.onerror=null;ok(bo?[f]:[]);},t=setTimeout(function(){fi(false);},8000);
    i.referrerPolicy='no-referrer';
    i.onload=function(){fi(i.naturalWidth>=280 && i.naturalHeight>=150);};
    i.onerror=function(){fi(false);};i.src=f.u;
  });
}
function fotoTrivago(h){ var u = urlBona(h.main_image, /(^|\.)trivago\.[a-z.]{2,6}$/); return u ? { u: u.replace(/\/h_\d+,/, '/h_640,').replace(/([/,])h_\d+/, '$1h_640').replace(/([/,])w_\d+/, '$1w_1000').replace(/([/,])q_\d+/, '$1q_60'), p: 'https://www.trivago.es/', w: 'trivago' } : null; }
function buscaHotel(nom, ciutat, ll, adreca){ var avui = dn(SV.avui()), cc = window.paisDe ? paisDe(ciutat) : '', pa = cc ? nomPais(cc) : '', on = ll || (ciutat && puntDe(ciutat)), ko = 0;
  var llista2 = function(eina, x, d){ return pregunta(PR_LLITS, eina, Object.assign(x, { arrival: ds(avui + d), departure: ds(avui + d + 2), adults: 2, rooms: 1, country: 'ES', currency: 'EUR', language: 'ES_ES' })).then(function(s){ var L = s.accommodations || s.output || []; if (typeof L === 'string') try { L = JSON.parse(L); } catch (e) { L = []; } return Array.isArray(L) ? L : []; }).catch(function(){ ko++; return []; }); };
  var ciutatN=nomCurt(ciutat || ''), curt=motsHotel(nom,ciutatN).join(' '), oficial=hotelVerificat(nom,ciutat,adreca), ambigu=false;
  var tria=function(L){
    var R=[];
    L.forEach(function(h){
      if(!h || !h.accommodation_name)return;
      var carrer=adrecaHotel(h,adreca,ciutatN);
      var ubicat=on && Number.isFinite(parseFloat(h.latitude)) && Number.isFinite(parseFloat(h.longitude));
      var d=ubicat ? km(on,[+h.latitude,+h.longitude]) : null;
      if(ubicat ? !(d <= (ll ? (carrer ? 1 : 0.45) : 15)) : !carrer)return;
      if(!mateixHotel(nom,h.accommodation_name,ciutatN,!!ll && ubicat && d<0.15))return;
      if(!ll && (!ciutatN || !curt))return;
      if(!ll && !carrer && curt.split(' ').length===1 && !diuNom(h.accommodation_name,ciutatN) && d>2)return;
      R.push(h);
    });
    if(R.length>1)ambigu=true;
    if(ambigu || R.length!==1 || !R[0].main_image) return [];
    var f=fotoTrivago(R[0]); if(!f)return [];
    f.st=Math.max(0,Math.min(5,+R[0].hotel_rating||0));return provaHotel(f);
  };
  var q=[nom,diuNom(nom,ciutatN)?'':ciutatN].filter(Boolean).join(', '), P=[];
  if(oficial)P.push(function(){return provaHotel(oficial);});
  if(on || (ciutatN && adreca)){
    P.push(function(){return llista2('trivago-accommodation-search',{query:q},45).then(tria);});
    if(ll)P.push(function(){return llista2('trivago-accommodation-radius-search',{latitude:ll[0],longitude:ll[1],radius:500},45).then(tria);});
    if(curt.length>=4 && ciutatN)P.push(function(){return llista2('trivago-accommodation-search',{query:curt+', '+ciutatN},90).then(tria);});
    P.push(function(){return llista2('trivago-accommodation-search',{query:q+(pa?', '+pa:'')},120).then(tria);});
  }
  P.push(function(){return ambigu ? [] : hotelLliure(nom,ciutatN);});
  return P.reduce(function(z, f){ return z.then(function(F){ return F.length ? F : Promise.resolve(f()).catch(function(){ ko++; return []; }); }); }, Promise.resolve([])).then(function(F){ if (!F.length && ko > 1) throw new Error('sense connexió'); return F; }); }
/* Cerca sense dates. Cal que el títol identifiqui el nom complet i la localitat. */
function hotelLliure(nom,ciutat){
  var W=motsHotel(nom,ciutat), net=nomHotelNet(nom,ciutat);
  if(!ciutat || !net || !W.some(function(w){return w.length>=4 && !COB_HOTEL.test(w);})) return Promise.resolve([]);
  var q=[nom,ciutat].map(function(v){return 'intitle:"'+String(v).replace(/["()]/g,' ').trim()+'"';}).join(' ');
  return cobCerca(q,12).then(function(L){
    var bons=L.filter(function(x){
      if(!diuNom(x.t,nom)||!diuNom(x.t,ciutat))return false;
      var t=nomHotelNet(x.t,ciutat).replace(/ (?:exterior|facade|pool|view|night|entrance|panorama|20\d\d|0\d)\b/g,'');
      return t===net;
    });
    bons.forEach(function(x){x.v=cobPunts(x)+2;});
    return cobMillors(bons,2.4,1);
  }).then(function(F){return F.length?provaHotel(F[0]):[];});
}

/* de quina reserva és i com se'n busca la foto: { k: la clau, fer: la cerca, tria: la de reserva, n: quina de les trobades } */
function cobDe(r){ var o = r.o, id = r.k + ':' + o.id + (r.torn ? ':t' : '');
  if (r.k === 'T') { var md = modeDe(o.tipus), g = grupT(o.tipus), c, e, nom; if (md === 'avio') { c = aerTram(r.l || { t: o, torn: r.torn }); return { k: c ? 'v|' + c : '', fer: function(){ return buscaAvio(c); }, tria: cobTriada('avio', id), n: sumaT(id) }; }
    var cc = window.paisDe ? paisDe(o.origen) || paisDe(o.desti) : ''; if (/^(cotxe|moto|transfer|altres)$/.test(g) || !o.companyia) return { tria: cobTriada(g, id, cc) }; e = CIES.troba(o.companyia, cc); nom = e && !e.ag ? e.n : String(o.companyia).split(/\s*[+\/]\s*/)[0].trim();
    return { k: 't|' + md + '|' + pla(nom), fer: function(){ return buscaVehicle(md, nom); }, tria: cobTriada(g, id, cc), n: sumaT(id) }; }
  if (r.k === 'A') { var l = o.adreca && llocDe('@' + o.adreca); var ll = l ? [l.lat, l.lon] : null; return { k: o.nom ? 'a3|' + pla(o.nom) + '|' + pla(o.ciutat || '') + '|' + sumaT(pla(o.adreca || '')) + (ll ? '|' + ll.join(',') : '') : '', fer: function(){ return buscaHotel(o.nom, o.ciutat, ll, o.adreca); }, mapa: ll, lloc: o.ciutat }; }
  var ic = icActiv(o.nom || o.concepte || ''), f = o.foto && /^https:\/\/[\w.-]+\.wikimedia\.org\//.test(o.foto.u || '') ? o.foto : null, nm = o.nom || o.concepte || '', ciu = o.ciutat || r.foto || ''; if (f) return { foto: { u: String(f.u).replace(/\/\d{2,3}px-/, '/960px-'), p: f.p, a: f.a, l: f.l } };
  return { k: 'x|' + pla(nm) + '|' + pla(nomCurt(ciu)), fer: function(){ return buscaCosa(nm, ciu); }, tria: cobTriada(ic, id), lloc: ciu }; }
/* les fotos trobades (o que es troben ara) d'una reserva */
function cobFotos(c){ if (!c.k) return Promise.resolve([]); var F = sabuda(c.k); if (F) return Promise.resolve(F); if (COB_ARA[c.k]) return COB_ARA[c.k]; if (navigator.onLine === false) return Promise.resolve([]);
  return COB_ARA[c.k] = Promise.resolve().then(c.fer).then(function(F){ delete COB_ARA[c.k]; return desaCob(c.k, F); }, function(){ delete COB_ARA[c.k]; return []; }); }

/* ---------- a la finestra ---------- */
/* n'hi posa una i, quan ja s'ha carregat, treu la que hi havia. Si no es pot obrir, crida ko */
function cobPosa(w, f, ko){ if (!w.isConnected || !f) return; var i = document.createElement('img'), cr = w.parentNode.querySelector('.cob-cr'); i.className = 'cob-i'; i.alt = ''; i.decoding = 'async'; i.referrerPolicy = 'no-referrer';
  i.onload = function(){ if (!w.isConnected || w.dataset.v > (f.v || 1)) return; w.dataset.v = f.v || 1; w.appendChild(i); var ds = w.parentNode.querySelector('.cob-d'); if (ds) ds.remove(); if (f.d) w.insertAdjacentHTML('afterend', '<span class="cob-d">Foto ' + esc(deN(f.d)) + '</span>'); void i.offsetWidth; i.classList.add('hi'); setTimeout(function(){ Array.prototype.slice.call(w.children).forEach(function(x){ if (x !== i && x.compareDocumentPosition(i) & 4) x.remove(); }); }, 500); w.classList.remove('mapa'); w.parentNode.classList.remove('cob-m');
    if (cr) { cr.hidden = !f.p; if (f.p) { cr.href = f.p; cr.title = (f.w === 'oficial' || f.w === 'fitxa') ? 'Foto: ' + f.a : f.w === 'trivago' ? 'Foto: trivago' : f.g ? 'Foto: Pexels' : 'Foto: ' + [f.a, f.l, 'Wikimedia Commons'].filter(Boolean).join(' · '); } } };
  i.onerror = function(){ if (ko) ko(); }; i.src = f.u; }
/* el mapa del punt on és un allotjament. Només n'hi ha un, i passa d'una finestra a l'altra */
var COB_MAPA = null;
function cobMapa(w, ll, q){ return Promise.all([carregarMapLibre(), estilMapa()]).then(function(R){ if (!w.isConnected || +w.dataset.v > 1) return; if (COB_MAPA && mapaPerdut(COB_MAPA.m)) { try { COB_MAPA.m.remove(); } catch (e) { } COB_MAPA = null; }
    var op = { center: [ll[1], ll[0]], zoom: 15.2, padding: { top: 0, left: 0, right: 0, bottom: Math.round(w.offsetHeight * .3) } }; w.innerHTML = '';
    if (!COB_MAPA) { var e = document.createElement('div'); e.className = 'cob-mm'; w.appendChild(e); var st = R[1]; st.projection = { type: 'mercator' }; COB_MAPA = { el: e, m: new R[0].Map({ container: e, style: st, center: op.center, zoom: op.zoom, interactive: false, attributionControl: false, fadeDuration: 0 }) }; COB_MAPA.m.jumpTo(op); } else { w.appendChild(COB_MAPA.el); COB_MAPA.m.resize(); COB_MAPA.m.jumpTo(op); }
    w.dataset.v = 1; w.classList.add('mapa'); w.parentNode.classList.add('cob-m'); w.insertAdjacentHTML('beforeend', '<i class="cob-pin">' + ico('bed') + '</i>'); var cr = w.parentNode.querySelector('.cob-cr'); if (cr) { cr.hidden = false; cr.href = 'https://www.openstreetmap.org/copyright'; cr.title = 'Mapa: OpenStreetMap i OpenFreeMap'; }
    if (q) w.insertAdjacentHTML('beforeend', '<a class="cob-ll" target="_blank" rel="noopener" href="' + mapaUrl(q) + '" aria-label="Obrir-ho a Google Maps" title="Obrir-ho a Google Maps"></a>'); }); }
/* una foto que ha posat algú del grup: es baixa i es desxifra (un sol cop) */
var COB_PU = {};   // les que ja s'han desxifrat
function cobPropia(id){ if (!COB_PROPIA[id]) COB_PROPIA[id] = VIATGE.baixar(id).then(function(d){ var b = atob(d.b64), n = b.length, u = new Uint8Array(n); while (n--) u[n] = b.charCodeAt(n); return URL.createObjectURL(new Blob([u], { type: /^image\//.test(d.mime || '') ? d.mime : 'image/jpeg' })); }).then(function(u){ return COB_PU[id] = u; }).catch(function(e){ delete COB_PROPIA[id]; throw e; }); return COB_PROPIA[id]; }
var ICO_FOTO = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.200h3.200l1.600-2.400h6.400l1.600 2.400H20a1.500 1.500 0 0 1 1.500 1.500v8.300a1.500 1.500 0 0 1-1.500 1.500H4a1.500 1.500 0 0 1-1.500-1.500V9.700A1.500 1.500 0 0 1 4 8.200z"/><circle cx="12" cy="13.500" r="3.600"/></svg>';
/* la capçalera de la finestra. sota = la línia que va sota el títol */
function posaCoberta(sh, r, sota){ var h = sh && sh.querySelector('header'); if (!h) return; var o = r.o, pr = r.k !== 'G' && o.portada && o.portada.id, pot = r.k !== 'G' && !o.pla && potEditar(), c = cobDe(r); sh.classList.add('foto', 'cob');
  h.insertAdjacentHTML('afterbegin', '<div class="cob-f"></div>'); if (sota) h.appendChild(sota); h.insertAdjacentHTML('beforeend', '<a class="rv-cred cob-cr" target="_blank" rel="noopener noreferrer" aria-label="Autor i llicència de la foto" hidden>©</a>' + (pot ? '<span class="cob-e"><label title="' + (pr ? 'Canviar la foto' : 'Posar-hi una altra foto') + '">' + ICO_FOTO + '<input type="file" accept="image/*" data-cobf="' + r.k + ':' + esc(o.id) + '" aria-label="' + (pr ? 'Canviar la foto' : 'Posar-hi una altra foto') + '"></label>' + (pr ? '<button type="button" data-cobx="' + r.k + ':' + esc(o.id) + '" title="Treure-la" aria-label="Treure la foto">' + ICO_PAPERERA + '</button>' : '') + '</span>' : ''));
  var w = h.querySelector('.cob-f'), gen = function(){ if (!w.isConnected || +w.dataset.v) return; if (c.mapa) { cobMapa(w, c.mapa, o.adreca).catch(function(){ c.mapa = null; gen(); }); return; } var l = c.lloc && fotoDe(c.lloc), des = l && { v: 1, d: nomCurt(c.lloc) }, f = c.tria || l; if (f) cobPosa(w, Object.assign({}, f, c.tria ? { v: 1 } : des), function(){ if (c.tria && l) cobPosa(w, Object.assign({}, l, des)); }); };
  var normal = function(){ if (c.foto) { cobPosa(w, Object.assign({}, c.foto, { v: 2 }), gen); return; } var F = c.k && sabuda(c.k), t; if (F && !F.length || !c.k) { gen(); return; } t = setTimeout(gen, F ? 2500 : 1100); cobFotos(c).then(function(F){ var i = F.length ? (c.n || 0) % F.length : 0; if (!F.length) { clearTimeout(t); gen(); return; } cobPosa(w, Object.assign({}, F[i], { v: 2 }), function(){ if (F.length > 1) cobPosa(w, Object.assign({}, F[(i + 1) % F.length], { v: 2 }), gen); else gen(); }); }); };
  if (pr) cobPropia(pr).then(function(u){ cobPosa(w, { u: u, v: 3 }, normal); }, normal); else normal(); }

/* posar-ne una de pròpia, o treure-la */
SERV.webPortada = function(k, id, fitxer){ if (fitxer && !/^image\//.test(fitxer.mime || '')) throw new Error('Ha de ser una foto.'); var vella = '';
  return (fitxer ? VIATGE.pujar({ nom: 'Foto - ' + (fitxer.nom || 'portada'), mime: fitxer.mime, b64: fitxer.b64 }) : Promise.resolve('')).then(function(fid){ return VIATGE.canviar(function(S){ potEditarS(S); var o = SV.item(S, k, id); vella = o.portada && o.portada.id || ''; if (fid) o.portada = { id: fid }; else delete o.portada; })
    .then(function(){ if (vella) VIATGE.esborrar([vella]); return SV.copia(VIATGE.estat); }, function(e){ if (fid) VIATGE.esborrar([fid]); throw e; }); }); };
function cobDesa(ref, fitxer){ var p = ref.split(':'), k = KIND_INV[p[0]], id = p.slice(1).join(':'); return desarAmb((fitxer ? reduirImatge(fitxer) : Promise.resolve(null)).then(function(f){ return call('webPortada', k, id, f); }), fitxer ? 'Foto posada' : 'Foto treta').then(function(){ obreReserva([cardId(p[0], id)]); }, function(){}); }
document.addEventListener('change', function(e){ var t = e.target, f; if (!t.dataset || !t.dataset.cobf) return; f = t.files && t.files[0]; if (!f) return; if (!/^image\//.test(f.type) && !/\.(heic|heif)$/i.test(f.name)) { $('#err') && ($('#err').textContent = 'Ha de ser una foto.'); return; } cobDesa(t.dataset.cobf, f); });
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-cobx]'); if (b) { e.preventDefault(); cobDesa(b.dataset.cobx, null); } });

/* ---------- a l'itinerari: la foto de cada allotjament, en petit, sense haver-lo d'obrir ---------- */
/* la que ja se sap (la que hi ha posat algú del grup o la de l'hotel), o null */
function fotoHotel(o){ return fotoReserva({ o: o, k: 'A' }); }
function fotoReserva(r){ if (!r) return null; var p = r.k !== 'G' && r.o.portada && r.o.portada.id, c, F; if (p) return COB_PU[p] ? { u: COB_PU[p] } : null; c = cobDe(r); if (c.foto) return c.foto; F = c.k && sabuda(c.k); return F && F.length ? F[0] : null; }
/* de quina reserva és una foto petita: un allotjament («a12»), una activitat («X:x3») o una despesa d'«Activitats i entrades» («G:g7») */
function resPetita(k, id){ var o; if (k === 'A') { o = llista('allotjaments').filter(function(x){ return x.id === id; })[0]; return o ? { o: o, k: 'A' } : null; }
  o = llista(k === 'G' ? 'despeses' : 'activitats').filter(function(x){ return x.id === id; })[0]; return o ? { o: o, k: k, foto: o.ciutat || llocDelDia(dn(o.data)) } : null; }
/* si no en té, un tros de mapa amb el punt exacte (si se'n sap l'adreça). Els dibuixa tots un sol mapa que no es veu, d'un en un, i es guarden a l'aparell */
var MM_K = 'vw-mapets', MM = (function(){ try { return JSON.parse(localStorage.getItem(MM_K) || '{}') || {}; } catch (e) { return {}; } })(), MM_M = null, MM_FI = 0, MM_CUA = Promise.resolve();
function clauMapet(ll){ return (+ll[0]).toFixed(4) + ',' + (+ll[1]).toFixed(4); }
function mapetDe(o){ var c = cobDe({ o: o, k: 'A' }), F = c.k && sabuda(c.k); return c.mapa && !(o.portada && o.portada.id) && F && !F.length ? MM[clauMapet(c.mapa)] || '' : ''; }
function imgMapet(u){ return '<img class="mm" src="' + u + '" alt="" decoding="async">'; }
function desaMapet(k, u){ MM[k] = u; var K = Object.keys(MM); while (K.length > 12) delete MM[K.shift()]; try { localStorage.setItem(MM_K, JSON.stringify(MM)); } catch (e) { } return u; }
function dibuixaMapet(ll){ var k = clauMapet(ll); if (MM[k]) return Promise.resolve(MM[k]); return MM_CUA = MM_CUA.catch(function(){}).then(function(){ if (MM[k]) return MM[k]; return Promise.all([carregarMapLibre(), estilMapa()]).then(function(R){ return new Promise(function(ok, ko){ clearTimeout(MM_FI); var t = setTimeout(function(){ ko(new Error('mapa')); }, 15000), op = { center: [ll[1], ll[0]], zoom: 14.6 };
    if (!MM_M || mapaPerdut(MM_M)) { var e = document.createElement('div'), st = R[1]; e.className = 'mm-dib'; document.body.appendChild(e); st.projection = { type: 'mercator' }; MM_M = new R[0].Map({ container: e, style: st, center: op.center, zoom: op.zoom, interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: 2, canvasContextAttributes: { preserveDrawingBuffer: true } }); } else MM_M.jumpTo(op);
    MM_M.once('idle', function(){ clearTimeout(t); try { ok(desaMapet(k, MM_M.getCanvas().toDataURL('image/jpeg', .7))); } catch (x) { ko(x); } }); }); }).then(function(u){ oblidaMapet(9000); return u; }, function(x){ oblidaMapet(0); throw x; }); }); }
function oblidaMapet(ms){ clearTimeout(MM_FI); MM_FI = setTimeout(function(){ if (!MM_M) return; var e = MM_M.getContainer(); try { MM_M.remove(); } catch (x) { } e.remove(); MM_M = null; }, ms); }
/* d'un allotjament que no se sap del cert quin és, ni a quin punt: una foto d'on és, i dient-ho */
function posaDesti(e, o){ var f = o.ciutat && fotoDe(o.ciutat); if (!f || f.g || !e.isConnected || e.classList.contains('ve') || !e.closest('.rv')) return; e.insertAdjacentHTML('afterbegin', imgHotel(f) + '<em class="ho-d">Foto ' + esc(deN(nomCurt(o.ciutat))) + '</em>'); e.classList.add('ve'); }
function posaMapet(e, o){ var c = cobDe({ o: o, k: 'A' }), F = c.k && sabuda(c.k); if (!c.mapa && F && !F.length && !(o.portada && o.portada.id)) { posaDesti(e, o); return; } if (!c.mapa || !F || F.length || o.portada && o.portada.id || !e.closest('.rv') || navigator.onLine === false) return; dibuixaMapet(c.mapa).then(function(u){ if (e.isConnected && !e.classList.contains('ve')) { e.insertAdjacentHTML('afterbegin', imgMapet(u)); e.classList.add('ve', 'mm'); } }, function(){}); }
function cobPetita(u){ return u.replace(/([/,])h_640\b/, '$1h_400').replace(/([/,])w_1000\b/, '$1w_560').replace(/\/960px-/, '/500px-'); }
function imgHotel(f){ return '<img src="' + esc(cobPetita(f.u)) + '" data-g="' + esc(f.u) + '" alt="" decoding="async" referrerpolicy="no-referrer">'; }
/* si en petit no es pot obrir, es prova la gran; si tampoc, hi queda la icona */
document.addEventListener('error', function(e){ var i = e.target, w = i && i.matches && i.matches('.ho-f img') && i.parentNode; if (!w) return; if (i.dataset.g && i.dataset.g !== i.getAttribute('src')) { i.src = i.dataset.g; return; } i.remove(); w.classList.remove('ve', 'ok', 'nova', 'mm'); }, true);
/* mentre es baixa hi ha la icona; quan ja es pot veure, la foto apareix i la icona es fa petita */
document.addEventListener('load', function(e){ var i = e.target, w = i && i.matches && i.matches('.ho-f img') && i.parentNode; if (w && !w.classList.contains('ok')) w.classList.add('ok', 'nova'); }, true);
/* la foto d'una reserva dins d'un quadradet: al calendari, al cercador, a «Avui»… Mentre no se sap (o si no n'hi ha), la icona. k: A, X o G */
function miniRes(k, o, ic){ if (!o || o.pla || !o.id) return ic; var r = resPetita(k, o.id), f = r && fotoReserva(r); return r ? '<span class="ho-f ho-p' + (f ? ' ve' : '') + '" data-ho="' + (k === 'A' ? '' : k + ':') + esc(o.id) + '">' + (f ? imgHotel(f) : '') + '<i>' + ic + '</i></span>' : ic; }
var posaFotosHo = posaFotos; posaFotos = function(){ posaFotosHo.apply(this, arguments); if ($('.ho-p:not(.ok)')) fotosHotels(); };
var COB_OBS = null, COB_CUA = [], COB_VAN = 0;
/* les que falten es busquen quan la fila és a prop de la pantalla, de tres en tres com a molt */
function fotosHotels(){ $$('.ho-f.ve:not(.ok) img').forEach(function(i){ if (i.complete && i.naturalWidth) i.parentNode.classList.add('ok'); });
  if (COB_OBS) COB_OBS.disconnect(); COB_CUA = []; var L = $$('.ho-f[data-ho]:not(.ve)'); if (!L.length || !window.IntersectionObserver) return;
  COB_OBS = new IntersectionObserver(function(E){ E.forEach(function(x){ if (x.isIntersecting) { COB_OBS.unobserve(x.target); COB_CUA.push(x.target); } }); cobCua(); }, { rootMargin: '500px 0px' }); L.forEach(function(e){ COB_OBS.observe(e); }); }
function cobCua(){ while (COB_VAN < 3 && COB_CUA.length) cobUna(COB_CUA.shift()); }
function cobUna(e){ var h = e.dataset.ho, m = /^[XG]:/.test(h), r = e.isConnected && (m ? resPetita(h[0], h.slice(2)) : resPetita('A', h)), o = r && r.o, p = o && r.k !== 'G' && o.portada && o.portada.id; if (!o || o.pla) return; COB_VAN++;
  (p ? cobPropia(p) : cobFotos(cobDe(r))).catch(function(){}).then(function(){ var f = fotoReserva(r), s; if (f && e.isConnected && !e.classList.contains('ve')) { e.insertAdjacentHTML('afterbegin', imgHotel(f)); e.classList.add('ve'); s = e.parentNode.querySelector('.ho-s'); if (s && f.st) s.outerHTML = '<span class="ho-s"' + estrelles(f) + '</span>'; } else if (!f && !m && e.isConnected) posaMapet(e, o); COB_VAN--; cobCua(); }); }

/* es van buscant de mica en mica, quan no es fa res més: així en obrir una reserva la foto ja se sap */
var COB_FIL = 0;
function cobAvanca(){ clearTimeout(COB_FIL); COB_FIL = setTimeout(function(){ if (!D || OBERT || document.hidden || navigator.onLine === false || TAB !== 'cal' && TAB !== 'iti') return; var L = [], ja = {};
    CIES.carrega().catch(function(){}).then(function(){ trams().forEach(function(l){ if (!l.llog) L.push({ o: l.t, k: 'T', num: l.num, torn: l.torn }); }); llista('allotjaments').forEach(function(o){ L.push({ o: o, k: 'A' }); }); llista('activitats').forEach(function(o){ L.push({ o: o, k: 'X' }); }); plansDesp().forEach(function(x){ L.push({ o: x.desp, k: 'G', foto: llocDelDia(dn(x.data)) }); });
      L = L.map(cobDe).filter(function(c){ if (!c.k || ja[c.k] || sabuda(c.k)) return false; ja[c.k] = 1; return true; }).slice(0, 14);
      return L.reduce(function(p, c){ return p.then(function(){ if (document.hidden) return; return cobFotos(c).then(function(){ return new Promise(function(ok){ setTimeout(ok, 350); }); }); }); }, Promise.resolve()); }); }, 3500); }

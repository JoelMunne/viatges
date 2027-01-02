/* =================== PESTANYA «NOTES» ===================
   A dalt, «Per al vostre viatge»: fitxes que es fan soles amb els llocs on s'anirà i que canvien si canvia la ruta. Emergències i ambaixades, què fer si passa alguna cosa, estafes habituals, què tastar i els codis de les reserves.
     No es desa res: el que hi surt ve de js/guia.js (que només es baixa quan cal) i de les reserves. Dels països que no hi són, les estafes i els plats els busca la IA gratuïta de les idees, que només rep el nom del país i dels llocs.
   A sota, les notes del grup. Cadascuna porta la icona que li escau pel títol (es tria aquí mateix, sense enviar-lo enlloc) i es pot canviar.
   Tothom en pot afegir i editar. Eliminar una nota o treure una fitxa només ho pot fer el propietari: el botó hi és per a tothom i, a qui no ho és, li demana que hi entri. */

/* =================== «servidor» =================== */
/* fixada: es queda a dalt de tot, encara que després se'n canviïn d'altres */
SERV.webFixaNota = function(id, on){ return VIATGE.canviar(function(S){ var n = elementG(S, 'notes', id); if (on) n.fixada = 1; else delete n.fixada; }).then(function(){ return SV.copia(VIATGE.estat); }); };
SERV.webNota = function(o){
  var nous = o.fitxersNous || [], treure = o.treure || [];
  return Promise.all(nous.map(function(f){ return VIATGE.pujar(f).then(function(fid){ return { id: fid, nom: f.nom, mime: f.mime }; }); })).then(function(pujats){
    var fora = [];
    return VIATGE.canviar(function(S){
      var L = S.notes = S.notes || [], titol = String(o.titol || '').trim().slice(0, 120), text = String(o.text || '').slice(0, 20000);
      if (!titol) throw new Error('Posa-li un títol.');
      var v = o.id ? elementG(S, 'notes', o.id) : null, ic = o.icona === undefined ? (v || {}).icona : o.icona;
      var trets = [], arx = ((v && v.arxius) || []).filter(function(a){ if (treure.indexOf(a.id) >= 0) { trets.push(a); return false; } return true; }).concat(pujats);
      var nou = { id: v ? v.id : nouIdG(S, 'notes', 'N'), titol: titol, text: text, arxius: arx, creat: v ? v.creat : new Date().toISOString(), actualitzat: new Date().toISOString() };
      if (v && v.fixada) nou.fixada = 1;
      if (ic && NI_M[ic]) nou.icona = ic;   // només si algú n'ha triat una: si no, surt sola
      if (v) L[L.indexOf(v)] = nou; else L.push(nou);
      trets.forEach(function(a){ fora = fora.concat(SV.guarda(S, 'fitxer', a, { k: 'notes', id: nou.id, nom: titol })); });
    }).then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); })
      .catch(function(e){ VIATGE.esborrar(pujats.map(function(p){ return p.id; })); throw e; });
  });
};
SERV.webEliminarNota = function(id){ var fora = []; if (!CREADOR) throw new Error('Només el propietari del viatge pot eliminar notes.');
  return VIATGE.canviar(function(S){ var o = elementG(S, 'notes', id); fora = SV.guarda(S, 'notes', o); S.notes.splice(S.notes.indexOf(o), 1); })
    .then(function(){ VIATGE.esborrar(fora); return SV.copia(VIATGE.estat); }); };
/* una fitxa (o una idea per a la primera nota) que no interessa: fora, per a tot el grup. Sense dir quina, es tornen a posar totes */
SERV.webTreuFitxa = function(i){ if (!CREADOR) throw new Error('Només el propietari del viatge ho pot fer.');
  return VIATGE.canviar(function(S){ var c = S.config, L = c.notesFora = c.notesFora || []; if (!i) delete c.notesFora; else if (L.indexOf(i) < 0) L.push(i); }).then(function(){ return SV.copia(VIATGE.estat); }); };

/* =================== la icona de cada nota =================== */
/* icona, color, pes (1 = paraules que diuen poc: només si no n'hi ha cap de més clara) i com comencen les paraules que la fan sortir: «=» vol dir la paraula sencera i «~», que en aquell grup aquesta diu poc. En català, castellà i anglès, sense accents */
var NOTA_ICONES = [
  'shield #2E8B57 2 asseguranc,asegur,seguro,polissa,poliza,insur,cobertura',
  'passport #3B6FD1 2 passaport,pasaport,passport,visat,visad,visa=,visas=,evisa,e visa,dni=,nie=,duana,aduana,immigraci',
  'badge #3B6FD1 2 permis,permiso,licencia,llicencia,carnet,acreditaci,registre de viatgers',
  'sos #C8364F 2 emergenc,sos=,urgenc,ajuda=,ayuda=,help=',
  'account_balance #3A6BD6 2 ambaix,embajad,embass,consolat,consulad,consulat',
  'medical_services #C8364F 2 metge,medic,doctor,hospital,clinic,salut=,salud=,health,farmaciol,botiqui,primers auxilis,primeros auxilios,dentist',
  'medication #C8364F 2 medicam,medicin,medicac,pastill,farmac,ibuprof,paracetam,antibiot,biodramin',
  'vaccines #C8364F 2 vacun,vaccin',
  'call #0E8C7A 1 telefon,contact,trucar,llamar,phone,numeros=',
  'chat #2E8B57 2 whatsapp,telegram,xat=,chat=,missatge,mensaj',
  'groups #8A4FD6 1 grup=,grupo=,persones,personas,companys,amics,amigos,qui ve=,quien viene,gent=,equip=',
  'flight #E58E1A 2 vol=,vols=,vuelo,flight,avio=,avion,aeroport,aeropuert,airport,check in,checkin,embarcament,embarque,boarding,terminal,escala',
  'train #8A4FD6 2 tren=,trens=,trenes=,train,ferrocarril,metro=,subway,mrt=,estacio',
  'directions_bus #C46F10 2 bus=,busos=,buses=,autobus,autocar,minibus,shuttle',
  'directions_boat #1B86B8 2 vaixell,ferri=,ferris=,ferry,ferries,barco,barca,boat,creuer,crucero,llanxa',
  'local_taxi #D99A00 2 taxi,grab=,uber=,gojek,bolt=,cabify,transfer,tuk',
  'moped #C46F10 2 moto=,motos=,moped,scooter,motorbik,ciclomotor',
  'directions_car #5E6B7E 2 cotxe,coche,car=,conduir,conducir,aparca,parking,gasolin,benzin,peatge,peaje',
  'directions_bike #2E8B57 2 bici,bike,ciclis',
  'hotel #0E8C7A 2 hotel,hostal,hostel,allotjam,alojam,airbnb,booking=,habitaci,apartament,dormir,resort,homestay,check out',
  'key #0E8C7A 2 clau=,claus=,llave,key=,keys=,codi de la porta,caixeti',
  'luggage #E58E1A 2 ~portar=,~llevar=,packing,maleta,maletes,equipatg,equipaj,luggage,baggage,facturar,quilos,kilos',
  'backpack #E58E1A 2 motxill,mochil,que ens hem d emportar,imprescindib,material',
  'checkroom #B23A8E 2 roba=,ropa=,vestit,vestir,clothes,dress,sabat,zapat,calcat,banyador,banador',
  'power #5E6B7E 2 endoll,enchuf,adaptad,carregad,cargador,bateri,powerbank,plug=',
  'sim_card #3B6FD1 2 targeta sim,tarjeta sim,sim=,sims=,esim,e sim,dades mobil,datos movil,roaming,itineranc',
  'wifi #3B6FD1 2 wifi,wi fi,internet',
  'credit_card #5E6B7E 2 targeta,targetes,tarjeta,banc=,bancs=,banco=,revolut,n26,caixer,cajero,atm=,comissio,comision',
  'payments #2E8B57 2 diners,dinero,efectiu,efectivo,pressupost,presupuest,budget,money,~preu=,~preus=,~precio,~cost=,~costos=,pot comu,bote=,fons comu,propin',
  'currency_exchange #2E8B57 2 canviar diner,cambiar diner,canviar euro,cambiar euro,canvi=,canvis=,cambio,divis,moneda,monedes,exchange,dongs,rupies,rupias',
  'receipt_long #5E6B7E 2 factur,rebut,recib,receipt,comptes=,cuentas=,despes,gastos',
  'restaurant #C8364F 2 menjar,menjars,restaurant,sopar,dinar,esmorz,cena=,cenas=,comida,comer,desayun,food,plat=,plats=,plato,cuina,cocina,gastronom,tapes=,tapas=,tastar,probar,recepte,receta',
  'nutrition #2E8B57 2 alergi,allergi,allergy,intoleranc,vegetari,vega=,vegan,celiac,gluten,dieta,fruita,fruta',
  'local_cafe #8B5E3C 2 cafe=,cafes=,cafeter,coffee,te=,bubble',
  'local_bar #B23A8E 2 bar=,bars=,bares=,copes=,copas=,coctel,cocktail,cervesa,cervez,beer,rooftop',
  'nightlife #8A4FD6 2 discotec,festa=,festes=,fiesta,party,club=,clubs=,sortir de nit,salir de noche',
  'beach_access #1B86B8 2 platja,platges,playa,beach,illa=,illes=,isla=,islas=,island',
  'scuba_diving #1B86B8 2 busseig,bussejar,buceo,bucear,snorkel,esnorquel,diving,padi=,mantes=',
  'surfing #1B86B8 2 surf',
  'hiking #2E8B57 2 excursi,trek,caminad,caminata,hiking,senderis,muntany,montan,volca,volcan,cim=,cims=',
  'park #2E8B57 2 parc=,parcs=,parque,natur,jardi,bosc,selva,jungla,cascad,arross',
  'temple_buddhist #B8860B 2 temple,templo,pagod,monesti,monasteri,santuari,angkor,mesquit,mezquit,esglesi,iglesia',
  'museum #5E6B7E 2 museu,museo,museum,monument,galeri,exposici,historia',
  'confirmation_number #8A4FD6 2 entrada,entrades,entradas,ticket,tiquet,espectac,concert',
  'photo_camera #3A6BD6 2 foto,photo,camera=,camara,album,dron=,gopro,video,instagram',
  'music_note #B23A8E 2 music,canco,cancion,playlist,spotify,karaoke',
  'movie #5E6B7E 2 pellicul,pelicul,pel licul,serie=,series=,film,cine=,netflix',
  'menu_book #8B5E3C 2 llibre,libro,lectur,llegir,leer=,book=,books=,guia=,guies=,guias=',
  'sports_esports #8A4FD6 2 joc=,jocs=,jugar,juego,game,cartes=,cartas=,parxis',
  'casino #C46F10 2 sorteig,sorteo,aposta,apuesta,porra=,casino',
  'sports_soccer #2E8B57 2 futbol,esport,deport,partit,partido,gimnas,gym=,padel,basquet,balonc,tennis',
  'spa #0E8C7A 2 massatg,masaj,massage,spa=,relax,onsen,termes=,termas=,ioga,yoga',
  'attractions #C8364F 2 parc d atracc,parque de atracc,disney,universal,aquatic',
  'pets #8B5E3C 2 animal,gos=,gat=,mico=,micos=,mono=,monos=,elefant,zoo=,mascot',
  'sunny #E5A900 2 temps=,clima=,weather,sol=,crema solar,calor=,protector',
  'umbrella #3B6FD1 2 pluja,plou,lluvi,llueve,rain,monso,paraigu,paragu',
  'water_drop #1B86B8 2 aigua,agua=,water=',
  'pest_control #2E8B57 2 mosquit,insect,repell,repel,dengue,malaria',
  'shopping_bag #B23A8E 2 compra,compres=,shopping,botiga,botigues,tienda,mercat,mercad,outlet,market',
  'redeem #C8364F 2 regal,gift,souvenir,records=,recuerdos',
  'local_laundry_service #3B6FD1 2 bugader,lavander,laundry,rentador,rentar',
  'map #2E8B57 2 mapa,mapes,map=,maps=,itinerari,itinerario,recorregut,recorrido,ruta=,rutes=,rutas=',
  'location_on #C8364F 2 ~adreca,~adreces,~direccio=,~direccion=,~address,ubicaci,punt de trobada,punto de encuentro,quedem,quedamos',
  'calendar_month #3A6BD6 2 ~data=,~dates=,~fecha,calendari,calendario,~horari,~horario,agenda,planning,planificaci,reunio,reunion,quedada,dilluns,dimarts,dimecres,dijous,divendres,dissabte,diumenge',
  'translate #8A4FD6 2 idioma,llengua,lengua=,frase,paraul,palabra,traduc,vocabul,diccionari,parlar,hablar',
  'gavel #8B5E3C 2 norma,normes,normas,llei=,lleis=,ley=,leyes=,prohibi,multa,costum,rule,etiqueta',
  'warning #D97706 2 compte amb,cuidado,atenci,estafa,timo=,timos=,perill,peligro,avis=,avisos=,aviso=,scam,robatori,robo=,robos=,ull amb',
  'lock #5E6B7E 2 ~contrasen,~password,pin=,pins=,clau d acces,claus d acces',
  'qr_code_2 #1B2640 2 qr=,~codi,~codigo,localitzad,localizad,reserva,reserves,reservas,confirmaci',
  'download #3A6BD6 2 app=,apps=,aplicaci,descarreg,descarg,baixar=,offline',
  'checklist #0E8C7A 1 llista,lista,tasca,tasques,tarea,pendent,pendient,todo=,to do,per fer,checklist,abans de marxar,antes de salir,recordar,no oblid,no olvid,falta',
  'lightbulb #C9A227 1 idea,idees,consell,consej,recoman,truc=,trucs=,truco,tip=,tips=,sugger,suger,curiosit',
  'explore #0E8C7A 1 que veure,que ver=,que fer=,que hacer,coses a fer,coses per fer,cosas que hacer,visitar,visites,visitas,things to do,what to see,llocs=,lugares,places,barri,barrio,tour=,tours=,activitat,actividad',
  'mobile #5E6B7E 2 mobil=,movil=,mobils=,moviles=,iphone,android',
  'star #C9A227 1 favorit,top=,millor,mejor,must=,imperdib',
  'how_to_vote #3A6BD6 2 vota,enquest,encuest,decidir,decisio',
  'cake #B23A8E 3 aniversari,cumplean,birthday,pastis',
  'favorite #C8364F 2 amor=,lluna de mel,luna de miel,parella,pareja',
  'work #5E6B7E 2 feina,trabajo,work=,oficina,universitat,universidad,examen,estudi',
  'child_care #E58E1A 2 nens=,nen=,nadó,nado=,criatur,ninos,nino=,bebe,canalla',
  'link #3A6BD6 1 enllac,enlace,link,web=,webs=,url=,drive=,compartit,compartid',
  'description #5E6B7E 1 document,pdf=,paper,arxiu,archivo,contracte,contrato,formulari',
  'edit_note #C9A227 1 nota=,notes=,notas=,apunt'];
var NI = NOTA_ICONES.map(function(l){ var p = l.split(' '); return { n: p[0], c: p[1], w: +p[2], k: p.slice(3).join(' ').split(',') }; }), NI_M = {}; NI.forEach(function(x){ NI_M[x.n] = x; });
var NI_K = []; NI.forEach(function(x){ x.k = x.k.map(function(k){ var fl = k.charAt(0) === '~', t = fl ? k.slice(1) : k, ex = t.slice(-1) === '='; if (ex) t = t.slice(0, -1); NI_K.push({ x: x, t: ' ' + t + (ex ? ' ' : ''), w: fl ? 1 : x.w }); return t; }); });
/* la que més escau a un text: mana la paraula més clara i, entre dues d'igual de clares, la que surt abans */
function iconaPer(t){ var b = null, s0 = -1; t = ' ' + pla(String(t || '').slice(0, 400)).replace(/l[·.]l/g, 'll').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  NI_K.forEach(function(k){ var i = t.indexOf(k.t); if (i < 0) return; var s = k.w * 1000 - i + k.t.length / 100; if (s > s0) { s0 = s; b = k.x; } });
  return b; }
function iconaNota(n){ return NI_M[n.icona] || iconaPer(n.titol) || iconaPer(String(n.text || '').split('\n')[0]) || ((n.arxius || []).length ? NI_M.description : NI_M.edit_note); }
function dibNota(x){ return ico(ICO_D[x.n] ? x.n : 'edit_note'); }
function icNota(n){ var x = iconaNota(n), hi = ICO_D[x.n]; if (!hi) carregaIcNotes(); return '<i class="no-ic" style="--c:' + x.c + '" aria-hidden="true"' + (hi ? '>' + ico(x.n) : ' data-nin="' + x.n + '">') + '</i>'; }
/* els dibuixos que només fan servir les notes es baixen a part, un sol cop. Els que ja eren a la pantalla s'omplen quan arriben */
var IC_NOTES = null;
function carregaIcNotes(){ var posa = function(){ $$('[data-nin]').forEach(function(e){ e.innerHTML = dibNota({ n: e.dataset.nin }); e.removeAttribute('data-nin'); }); }; if (!IC_NOTES) IC_NOTES = posaScript('js/icones-notes.js').then(posa, function(){ IC_NOTES = null; setTimeout(posa, 0); }); return IC_NOTES; }
function ambTelefons(h){ return h.replace(/(^|[\s>:(])(\+\d[\d\s.\-]{7,17}\d)(?=$|[\s<.,;)])/g, function(t, a, n){ return a + '<a href="tel:' + n.replace(/[^\d+]/g, '') + '">' + n + '</a>'; }); }

/* =================== la pestanya =================== */
var ICO_LLAPIS = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.5.5a2.100 2.100 0 0 1 0 3L8.500 19 4 20zM14.500 6l3.500 3.500"/></svg>';
/* per començar: el que sol fer falta tenir a mà. La que no interessa es treu amb la ✕ (config.notesFora) */
var NOTES_IDEES = [['Assegurança de viatge', 'shield', '#2E8B57', 'Número i telèfon 24 h', 'Número de pòlissa, telèfon d’assistència 24 h…', 'asseg'], ['Enllaços del grup', 'link', '#3A6BD6', 'WhatsApp, fotos…', 'Grup de WhatsApp, àlbum de fotos, carpeta compartida…', 'enll'], ['Coses per no oblidar', 'lightbulb', '#C9A227', 'Consells i recomanacions', 'On menjar, què no perdre’s, trucs que us han explicat…', 'cons']];
function notesFora(){ return (D.config || {}).notesFora || []; }
function ideesNotes(){ var fora = notesFora(); return potEditar() ? NOTES_IDEES.filter(function(x){ return fora.indexOf(x[5]) < 0; }) : []; }
function ideaNota(i){ return NOTES_IDEES.filter(function(x){ return x[5] === i; })[0]; }
/* la pestanya «Carpeta»: les notes (i el que cal saber) o tots els documents del viatge, que són a cartera.js */
var CARP = 'notes';
function capCarpeta(){ var b = function(v, t){ return '<button type="button" data-carp="' + v + '" aria-pressed="' + (CARP === v) + '">' + segIc(v) + t + '</button>'; }; return '<div class="bar bar-v"><h2 class="sr">Carpeta del viatge</h2><div class="seg segv" role="group" aria-label="Què vols veure">' + b('notes', 'Notes') + b('docs', 'Documents') + '</div></div>'; }
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-carp]'); if (!b || !D || CARP === b.dataset.carp) return; CARP = b.dataset.carp; if (CARP === 'docs') kwNet(); pintar(); aDalt(); });
function pintarNotes(){ return '<div class="ct">' + (CARP === 'docs' ? capCarpeta() + vistaDocs() : vistaNotes()) + '</div>'; }
function vistaNotes(){
  var N = llista('notes').slice().sort(function(a, b){ return (b.fixada || 0) - (a.fixada || 0) || (b.actualitzat || '').localeCompare(a.actualitzat || ''); }), G = fitxesGuia(), I = N.length ? [] : ideesNotes(), h = capCarpeta(); if (G.length) guiaCarrega().catch(function(){ }); else carregaIcNotes();
  if (G.length) setTimeout(omplePorta, 0);   // es va baixant mentre es mira la pestanya: així, en tocar una fitxa, ja hi és
  var guia = G.length ? '<section class="gu"><h3 class="no-h">Per al vostre viatge<span class="gu-b" aria-hidden="true">' + paisosGuia().slice(0, 7).map(function(p){ return bandera(p.cc); }).join('') + '</span></h3><div class="gu-t" style="--n:' + G.length + '">' + G.map(function(g){ return '<button type="button" class="gu-' + g.id + '" data-guia="' + g.id + '" style="--c:' + g.c + '" aria-haspopup="dialog"><span class="gv-n"><i aria-hidden="true">' + ico(g.ic) + '</i><b>' + g.t + '</b></span><span class="gu-v" data-guv="' + g.id + '">' + portaGuia(g.id) + '</span></button>'; }).join('') + '</div></section>' : '', nostres = '';
  if (N.length) nostres = (G.length ? '<h3 class="no-h">Les vostres notes</h3>' : '') + '<div class="notes">' + N.map(targetaNota).join('') + '</div>';
  else if (I.length) nostres = '<div class="no-b"><h3 class="no-h">' + (G.length ? 'Les vostres notes' : 'Què us aniria bé tenir a mà?') + '</h3><div class="no-g">' + I.map(function(x){ return '<div class="no-i"><button type="button" class="no-id" data-notai="' + x[5] + '"><i class="no-ic" style="--c:' + x[2] + '" aria-hidden="true">' + ico(x[1]) + '</i><b>' + x[0] + '</b><small>' + x[3] + '</small></button><button type="button" class="no-tr" data-notra="' + x[5] + '" title="Treure-la' + (CREADOR ? '' : ' (només el propietari)') + '" aria-label="Treure «' + x[0] + '»">✕</button></div>'; }).join('') + '</div></div>';
  else nostres = (G.length ? '<h3 class="no-h">Les vostres notes</h3>' : '') + '<div class="no-bu">' + DIB_NOTES + '<div><b>Encara no hi ha cap nota</b><p>Enllaços, llistes, idees… el que vulgueu tenir tots a mà.</p>' + (potEditar() ? '<button type="button" class="btn pri" data-new="notes">Afegir una nota</button>' : '') + '</div></div>';
  h += N.length ? nostres + guia : guia + nostres;   // si ja n'hi ha cap de vostra, va a dalt de tot
  return h + (CREADOR && notesFora().length ? '<p class="no-re"><button type="button" class="chipbtn" data-notra="">' + ico('restore_from_trash') + 'Tornar a posar el que has tret</button></p>' : ''); }
/* tres papers, un damunt de l'altre */
var DIB_NOTES = '<svg class="no-dib" viewBox="0 0 190 150" aria-hidden="true"><g transform="rotate(-11 60 90)"><rect x="22" y="36" width="78" height="92" rx="13" fill="#F6C56B"/><path d="M36 60h50M36 76h50M36 92h32" stroke="#B87408" stroke-width="5" stroke-linecap="round" opacity=".55"/></g><g transform="rotate(10 128 90)"><rect x="90" y="34" width="78" height="92" rx="13" fill="#8FB1F0"/><path d="M104 58h50M104 74h50M104 90h30" stroke="#2F57AE" stroke-width="5" stroke-linecap="round" opacity=".55"/></g><rect class="pa" x="53" y="20" width="84" height="102" rx="14" fill="#fff"/><path d="M69 72h52M69 88h52M69 104h33" stroke="#C9D4CE" stroke-width="5.500" stroke-linecap="round"/><circle cx="78" cy="46" r="11" fill="#0E8C7A"/><path d="M73 46.300l3.700 3.700 6.600-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M96 46h26" stroke="#1B2640" stroke-width="6" stroke-linecap="round"/></svg>';
/* el que cada fitxa ja ensenya sense obrir-la, en quatre files: els telèfons de cada país, què pot passar, les estafes, els codis. Els plats, amb foto */
function portaGuia(id){ var P = paisosGuia(), fila = function(ic, t, d){ return '<span class="gv-r"><i>' + ic + '</i><b>' + t + '</b>' + (d || '') + '</span>'; }, mes = function(n){ return n > 0 ? '<span class="gv-r gv-m"><i></i><b>+' + n + '</b></span>' : ''; }, n;
  if (id === 'codis') { var L = reservesCodis(), av = dn(SV.avui()), ja = {}, C = L.filter(function(x){ return x.n == null || x.n >= av; }).concat(L).map(function(x){ var c = ((x.o.reserves || []).filter(function(r){ return r.localitzador; })[0] || {}).localitzador; return c && !ja[c] ? (ja[c] = 1, { c: c, x: x }) : 0; }).filter(Boolean); n = C.length > 4 ? 3 : 4;
    return C.slice(0, n).map(function(y){ var o = y.x.o, k = y.x.k; return fila(k === 'transports' ? (modeDe(o.tipus) === 'avio' ? logosVol(codisVol(numsReserva(o), o.companyia)) : logoCia(o, true)) || icTrans(o.tipus) : k === 'allotjaments' ? ico('bed') : ico('confirmation_number'), '<span class="co">' + esc(String(y.c).slice(0, 12)) + '</span>'); }).join('') + mes(C.length - n); }
  if (!window.PI_M && id === 'emerg' || !window.GU_EST && id !== 'emerg') return '';
  if (id === 'emerg') return P.slice(0, P.length > 6 ? 5 : 6).map(function(p){ return fila(bandera(p.cc), esc(nomPais(p.cc)), '<em>' + esc(String(PI_EMC[p.cc] || (PI_M[p.cc] || {}).em || '112').split('/')[0]) + '</em>'); }).join('') + (P.length > 6 ? mes(P.length - 5) : '');
  if (id === 'passa') return GU_PAS.slice(0, 4).map(function(x){ return fila(ico(ICO_D[x[0]] ? x[0] : 'info'), esc(x[2])); }).join('');
  if (id === 'estafes') { var E = [], jo = {}, curt = function(x){ return x[1].length <= 15 ? 0 : 1; }; P.forEach(function(p, a){ (GU_EST[p.cc] || []).forEach(function(x, b){ if (!jo[x[1]] && ICO_D[x[0]]) { jo[x[1]] = 1; E.push({ x: x, o: curt(x) * 1000 + b * 10 + a }); } }); }); E.sort(function(a, b){ return a.o - b.o; }); n = E.filter(function(y){ return y.o < 1000; }).length; return E.slice(0, n > 2 ? Math.min(n, 4) : 4).map(function(y){ return fila(ico(y.x[0]), esc(y.x[1])); }).join(''); }
  if (id === 'tastar') { var T = P.map(function(p){ return (GU_TAS[p.cc] || []).filter(function(x){ return x[2]; }); }), D1 = [], i = 0; while (D1.length < 4 && i < 6) { T.forEach(function(x){ if (x[i] && D1.length < 4) D1.push(x[i]); }); i++; } return D1.map(function(x){ return '<span class="gu-fo" data-plat="' + esc(x[2]) + '" title="' + esc(x[0]) + '">' + ico('restaurant') + '</span>'; }).join(''); }
  return ''; }
function omplePorta(){ if (TAB !== 'notes') return; var posa = function(){ $$('[data-guv]').forEach(function(e){ var h = portaGuia(e.dataset.guv); if (h && e.innerHTML !== h && !e.querySelector('img')) { e.innerHTML = h; e.classList.add('nou'); } }); fotosPlats($('.gu-t'), true); }; guiaCarrega().then(posa, function(){}); }
/* es veu a l'instant i es desa darrere; si no s'ha pogut desar, torna on era */
function fixaNota(id){ var n = llista('notes').filter(function(x){ return x.id === id; })[0], on = n && !n.fixada, posa = function(v){ var x = llista('notes').filter(function(y){ return y.id === id; })[0]; if (!x) return; if (v) x.fixada = 1; else delete x.fixada; if (TAB === 'notes' && !OBERT) { repinta(); var b = $('[data-nfixa="' + id + '"]'); if (b) b.focus({ preventScroll: true }); } }; if (!n) return;
  posa(on); toast(on ? 'Fixada a dalt' : 'Ja no està fixada'); call('webFixaNota', id, on).then(function(d){ D = d; VER = JSON.stringify(d); }, function(e){ posa(!on); toast(e.message); }); }
function targetaNota(n){ var F = n.arxius || [];
  return '<article class="nota' + (n.fixada ? ' fix' : '') + '"><header>' + icNota(n) + '<span><h3>' + esc(n.titol || 'Nota') + '</h3><small>' + esc(fdC(dn((n.actualitzat || '').slice(0, 10)))) + '</small></span><button type="button" class="no-ed no-fx" data-nfixa="' + esc(n.id) + '" aria-pressed="' + !!n.fixada + '" title="' + (n.fixada ? 'Treure-la de dalt' : 'Fixar-la a dalt') + '" aria-label="Fixar a dalt «' + esc(n.titol || 'Nota') + '»">' + ico(n.fixada ? 'keep' : 'keep_line') + '</button><button class="no-ed" data-nedit="' + esc(n.id) + '" title="Editar la nota" aria-label="Editar «' + esc(n.titol || 'Nota') + '»">' + ICO_LLAPIS + '</button></header>' +
    (n.text ? '<div class="n-text">' + ambTelefons(enllacos(n.text)) + '</div>' : '') +
    (F.length ? '<div class="no-fs">' + F.map(function(a){ return '<button class="no-ar" data-fitxer="' + esc(a.id) + '" title="' + esc(a.nom) + '"><i aria-hidden="true">' + ico(/\.(jpe?g|png|gif|webp|heic)$/i.test(a.nom) ? 'image' : 'description') + '</i><span>' + esc(String(a.nom).replace(/\.\w{2,4}$/, '')) + '</span>' + CHEV + '</button>'; }).join('') + '</div>' : '') + '</article>'; }

/* =================== el formulari =================== */
/* al costat del títol, la icona: va canviant mentre s'escriu i, tocant-la, se'n pot triar una altra (o tornar a deixar que surti sola) */
function formNota(n, idea){
  var treure = [], nous = [], ic = (n && n.icona) || '';
  obrirFull(n ? 'Nota' : 'Nova nota', '<section><div class="nt-cap"><button type="button" class="nt-ic" id="n_ic" aria-expanded="false" aria-controls="n_tria" title="Canviar la icona" aria-label="Canviar la icona"><i class="no-ic" aria-hidden="true"></i><span aria-hidden="true">' + ICO_LLAPIS + '</span></button>' + F('n_tit', 'Títol', { v: n ? n.titol : idea ? idea[0] : '', ph: 'Assegurança de viatge', full: 1 }) + '</div><div class="nt-tria" id="n_tria" role="radiogroup" aria-label="Icona" hidden></div>' +
    '<div class="fg"><label class="f full"><span>Text</span><textarea id="n_text" rows="7" placeholder="' + (idea ? idea[4] : 'Número de pòlissa, telèfon d’assistència 24 h, enllaços…') + '">' + esc(n ? n.text : '') + '</textarea></label></div>' +
    '<h3>Arxius <small class="opc">opcional</small></h3><div class="files" id="n_arx"></div><label class="drop mini" style="margin-top:8px"><span class="gran">' + CLIP + '</span><span>Afegir un PDF o una foto</span><input type="file" id="n_file" multiple></label></section>',
    (n ? '<button class="btn del' + (CREADOR ? '' : ' amb-clau" title="Només el propietari') + '" id="n_del">' + (CREADOR ? ICO_PAPERERA : ICO_CADENAT) + 'Eliminar</button>' : '') + '<span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button>');
  // la icona
  var b = $('#n_ic'), T = $('#n_tria'), ara = '', actual = function(){ return iconaNota({ icona: ic, titol: val('n_tit'), text: $('#n_text').value, arxius: nous.concat((n && n.arxius) || []) }); };
  var pintaIc = function(){ var x = actual(), k = x.n + (ICO_D[x.n] ? '' : '?'), i = b.querySelector('.no-ic'); if (k !== ara) { i.style.setProperty('--c', x.c); i.innerHTML = dibNota(x); if (ara) { i.classList.remove('pop'); void i.offsetWidth; i.classList.add('pop'); } ara = k; } $$('[data-nic]', T).forEach(function(y){ y.setAttribute('aria-checked', y.dataset.nic === ic); }); };
  var graella = function(){ T.innerHTML = '<button type="button" role="radio" class="au" data-nic="">' + ICO_IA + 'Automàtica</button><div>' + NI.map(function(x){ return ICO_D[x.n] ? '<button type="button" role="radio" data-nic="' + x.n + '" style="--c:' + x.c + '" aria-label="' + x.k[0] + '">' + ico(x.n) + '</button>' : ''; }).join('') + '</div>'; };
  var obre = function(si){ T.hidden = !si; b.setAttribute('aria-expanded', si); if (si) { graella(); pintaIc(); var m = T.querySelector('[data-nic="' + ic + '"]'); if (ic && m) T.lastChild.scrollTop = m.offsetTop - 60; } };
  b.onclick = function(){ obre(T.hidden); };
  T.onclick = function(e){ var x = e.target.closest('[data-nic]'); if (!x) return; ic = x.dataset.nic; pintaIc(); obre(false); };
  $('#n_tit').addEventListener('input', pintaIc); $('#n_text').addEventListener('input', pintaIc); pintaIc(); carregaIcNotes().then(function(){ if (!b.isConnected) return; pintaIc(); if (!T.hidden) { graella(); pintaIc(); } });
  // els arxius
  var arx = function(){ var vells = ((n && n.arxius) || []).filter(function(a){ return treure.indexOf(a.id) < 0; });
    $('#n_arx').innerHTML = vells.map(function(a){ return '<span class="chipbtn">' + ico('description') + '<span>' + esc(a.nom) + '</span>' + ' <button class="xs" data-ntreu="' + esc(a.id) + '" aria-label="Treure ' + esc(a.nom) + '">✕</button></span>'; }).join('') +
      nous.map(function(f, i){ return '<span class="chipbtn nou">' + ico('description') + '<span>' + esc(f.name) + '</span>' + ' <button class="xs" data-nnou="' + i + '" aria-label="Treure ' + esc(f.name) + '">✕</button></span>'; }).join(''); };
  arx();
  $('#n_file').onchange = function(){ Array.prototype.forEach.call(this.files || [], function(f){ if (f.size > 15 * 1024 * 1024) { $('#err').textContent = f.name + ' és massa gran (màxim 15 MB).'; return; } nous.push(f); }); this.value = ''; arx(); pintaIc(); };
  $('#n_arx').onclick = function(e){ var t = e.target.closest('[data-ntreu]'); if (t) { treure.push(t.dataset.ntreu); arx(); return; } var u = e.target.closest('[data-nnou]'); if (u) { nous.splice(+u.dataset.nnou, 1); arx(); } };
  if (!n && !petita()) setTimeout(function(){ var c = $(idea ? '#n_text' : '#n_tit'); c && c.focus(); }, 30);
  $('#save').onclick = function(){ var b = this; b.disabled = true; b.textContent = nous.length ? 'Pujant arxius…' : 'Desant…';
    Promise.all(nous.map(function(f){ return reduirImatge(f); })).then(function(fx){
      return desarAmb(call('webNota', { id: n ? n.id : '', titol: val('n_tit'), text: $('#n_text').value, icona: ic, fitxersNous: fx, treure: treure }), 'Nota desada'); })
      .catch(function(){ b.disabled = false; b.textContent = 'Desar'; }); };
  if (n) $('#n_del').onclick = function(){ if (nomesPropietari('Eliminar la nota', function(){ var x = llista('notes').filter(function(y){ return y.id === n.id; })[0]; if (!x) { tancar(); return; } formNota(x); $('#n_del').click(); })) return;
    confirmar('Eliminar aquesta nota' + ((n.arxius || []).length ? ' i els seus arxius' : '') + '? ' + papAvis(true), 'Eliminar', function(){ desarAmb(call('webEliminarNota', n.id), papFet('Nota eliminada')).catch(function(){}); }); };
}

/* =================== «PER AL VOSTRE VIATGE» =================== */
var GU_ID = '', GU_CC = '', GU_P = '', GU_D = null;   // la fitxa oberta, el país que s'hi mira i què ha passat
var GUIA = [
  { id: 'emerg', t: 'Emergències i ambaixades', ic: 'call', c: '#C8364F', pais: 1 },
  { id: 'passa', t: 'Si passa alguna cosa', ic: 'shield', c: '#2E8B57' },
  { id: 'estafes', t: 'Estafes habituals', ic: 'warning', c: '#D97706', pais: 1 },
  { id: 'tastar', t: 'Què heu de tastar', ic: 'restaurant', c: '#B23A8E', pais: 1 },
  { id: 'codis', t: 'Codis i adreces', ic: 'bookmark', c: '#3A6BD6' }];
function paisosGuia(){ return paisosFora(paisosViatge()); }
function fitxesGuia(){ var fora = notesFora(), P = paisosGuia().length; return GUIA.filter(function(g){ return fora.indexOf(g.id) < 0 && (g.id === 'codis' ? reservesCodis().length : P); }); }
function guiaDades(){ if (!GU_D) GU_D = posaScript('js/guia.js').catch(function(e){ GU_D = null; throw e; }); return GU_D; }
function guiaCarrega(){ return Promise.all([piCarrega(), guiaDades(), carregaIcNotes()]); }
function obreGuia(id, cc){ var g = GUIA.filter(function(x){ return x.id === id; })[0], P = paisosGuia(), a = paisAra(P) || P[0]; if (!g) return; GU_ID = id; GU_CC = cc || (a && a.cc) || '';
  obrirFull(g.t, '<section class="gu-s"><div id="gu_s"><div class="gu-es" aria-hidden="true"><i></i><i></i><i></i></div></div><p class="gu-tr"><button type="button" class="linkbtn" data-guiatr="' + id + '"' + (CREADOR ? '' : ' title="Només el propietari"') + '>' + (CREADOR ? ICO_PAPERERA : ICO_CADENAT) + 'Eliminar aquesta fitxa</button></p></section>', '');
  var sh = $('.sheet'), h = sh.querySelector('header'), i = document.createElement('i'); sh.classList.add('gu-f'); i.className = 'fo-ic'; i.style.setProperty('--c', g.c); i.setAttribute('aria-hidden', 'true'); i.innerHTML = ico(g.ic); h.insertBefore(i, h.firstChild);
  if (id === 'codis') { pintaGuia(); return; }
  guiaCarrega().then(pintaGuia, function(){ var e = $('#gu_s'); if (e) e.innerHTML = '<div class="empty">No s’ha pogut baixar la informació. Comprova la connexió.</div>'; }); }
function pintaGuia(){ var e = $('#gu_s'), g = GUIA.filter(function(x){ return x.id === GU_ID; })[0], P = paisosGuia(), p = P.filter(function(x){ return x.cc === GU_CC; })[0] || P[0]; if (!e || !g) return;
  e.innerHTML = (g.pais && P.length > 1 ? '<div class="rp-fl" role="tablist" aria-label="Països">' + P.map(function(x){ return '<button type="button" role="tab" aria-selected="' + (x === p) + '" data-guiacc="' + x.cc + '">' + bandera(x.cc) + '<span>' + esc(nomPais(x.cc)) + '</span></button>'; }).join('') + '</div>' : '') + '<div class="gu-c">' + GU_COS[GU_ID](p, P) + '</div>';
  var i = e.querySelector('[data-guiaia]'); if (i) guiaIA(i, GU_ID, p); fotosPlats(e); }

var GU_COS = {
  /* els telèfons d'allà i l'oficina d'Espanya que hi toca: la de més a prop d'on s'anirà */
  emerg: function(p){ var cc = p.cc, O = oficines(cc, p.llocs), H = honoraris(cc, p.llocs), Q = p.llocs.filter(function(c){ return puntDe(c); });
    return telsEmerg(cc) + O.map(fitxaOficina).join('') + H.map(function(h){ return fitxaOficina({ hon: 1, c: h.c, d: h }); }).join('') +
      (Q.length ? '<h4 class="gu-h">Hospitals a prop</h4><div class="gu-x">' + Q.map(function(c){ var l = puntDe(c); return '<a class="chipbtn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/hospital/@' + l[0].toFixed(4) + ',' + l[1].toFixed(4) + ',14z">' + icoGM('local_hospital') + esc(nomCurt(c)) + '</a>'; }).join('') + '</div>' : '') +
      '<h4 class="gu-h">Si no us contesten</h4><a class="gu-tel" href="tel:' + GU_MAD.replace(/ /g, '') + '">' + ico('call') + '<span><b>' + GU_MAD + '</b><small>El de Madrid, a qualsevol hora</small></span></a>' +
      '<p class="gu-n">' + (passaport() === 'ES' ? '' : 'Són les oficines d’Espanya. Amb un altre passaport, busqueu les del vostre país. ') + 'Telèfons del <a href="' + GU_FONT + '" target="_blank" rel="noopener">Ministeri d’Exteriors</a>, ' + GU_DATA + '.</p>'; },
  /* què ha passat i què s'ha de fer, pas a pas. Només el que pot passar als països on s'anirà */
  passa: function(p, P){ var CC = P.map(function(x){ return x.cc; }), val = function(q){ return !q || (q === 'R' ? CC.some(function(c){ return /r/i.test((PI_M[c] || {}).c || ''); }) : CC.some(function(c){ return piHi(q, c); })); }, dib = function(x){ return ico(ICO_D[x[0]] ? x[0] : 'info'); };
    var L = GU_PAS.filter(function(x){ return val(x[5]); }), a = L.filter(function(x){ return x[0] === GU_P; })[0] || L[0], S = []; a[4].forEach(function(t){ if (typeof t === 'string') S.push(t); else CC.forEach(function(c){ if (t[c]) S.push(t[c]); }); });
    return '<div class="gu-g" role="tablist" aria-label="Què ha passat">' + L.map(function(x){ return '<button type="button" role="tab" aria-selected="' + (x === a) + '" data-guiap="' + x[0] + '" style="--c:' + x[1] + '"><i aria-hidden="true">' + dib(x) + '</i><b>' + x[2] + '</b></button>'; }).join('') + '</div>' +
      '<div class="gu-d" style="--c:' + a[1] + '" role="tabpanel"><h4>' + a[3] + '</h4><ol>' + S.map(function(t){ return '<li><span>' + esc(t) + '</span></li>'; }).join('') + '</ol>' + (notesFora().indexOf('emerg') < 0 ? '<button type="button" class="chipbtn" data-guia="emerg">' + ico('call') + 'Telèfons d’emergència</button>' : '') + '</div>'; },
  estafes: function(p){ var L = GU_EST[p.cc]; return L ? llistaEstafes(L) : '<div data-guiaia="' + p.cc + '"></div>'; },
  tastar: function(p){ var L = GU_TAS[p.cc]; return L ? llistaPlats(L, p) : '<div data-guiaia="' + p.cc + '"></div>'; },
  /* el que demanen al taulell i al taxi: de cada reserva, el codi i, si s'hi dorm, l'adreça */
  codis: function(){ var av = dn(SV.avui()), L = reservesCodis(), fet = function(x){ return x.n != null && (x.k === 'allotjaments' ? dn(x.o.sortida) : dn(x.o.dataArribada) || x.n) < av; }; L = L.filter(function(x){ return !fet(x); }).concat(L.filter(fet)); return L.length ? '<ul class="gu-k">' + L.map(function(x){ var o = x.o, t = tipusInfo(x.k, o), R = (o.reserves || []).filter(function(r){ return r.localitzador; }), nits = x.k === 'allotjaments' ? dn(o.sortida) - dn(o.entrada) : 0;
      var cod = function(c, s){ return '<button type="button" class="gu-co" data-copia="' + esc(c) + '" title="Copiar"><span>' + (s ? '<small>' + esc(s) + '</small>' : '') + '<b>' + esc(c) + '</b></span>' + ico('content_copy') + '</button>'; };
      return '<li' + (fet(x) ? ' class="pas"' : '') + ' style="--c:' + t.c + '">' + mitjaD(x.k, o, false) + '<div><b>' + esc(titolDe(x.k, o)) + '</b><small>' + punts([x.n == null ? '' : curtDia(x.n), nits > 0 ? plural(nits, 'nit', 'nits') : o.companyia ? [o.companyia, o.num].filter(Boolean).join(' ') : '']) + '</small>' +
        (R.length ? '<div class="gu-x">' + R.map(function(r){ return cod(r.localitzador, R.length > 1 && r.pagador ? 'Reserva ' + deN(r.pagador) : '') + (r.pin ? cod(r.pin, 'PIN') : ''); }).join('') + '</div>' : '') +
        (x.k === 'allotjaments' && o.adreca ? '<div class="gu-ad"><button type="button" data-copia="' + esc(o.adreca) + '" title="Copiar l’adreça">' + esc(o.adreca) + ico('content_copy') + '</button><a class="chipbtn" target="_blank" rel="noopener" href="' + esc(mapaHotel(o)) + '">' + icoGM('map') + 'Mapa</a>' + (o.telefon ? '<a class="chipbtn" href="tel:' + esc(o.telefon.replace(/[^\d+]/g, '')) + '">' + ico('call') + 'Trucar</a>' : '') + '</div>' : '') + '</div></li>'; }).join('') + '</ul>' : '<div class="empty">Quan poseu el codi d’una reserva o l’adreça d’un allotjament, sortirà aquí.</div>'; }
};

/* ---------- emergències, ambaixades i consolats ---------- */
function telsEmerg(cc){ var e = String(PI_EMC[cc] || (PI_M[cc] || {}).em || '112').split('/'), L = e.length === 1 ? [['sos', 'Tot', e[0]]] : [['local_police', 'Policia', e[0]], ['ambulance', 'Ambulància', e[1]], ['local_fire_department', 'Bombers', e[2]]].filter(function(x){ return x[2]; });
  return '<div class="rp-t">' + L.map(function(x){ return '<a href="tel:' + x[2] + '">' + ico(x[0]) + '<b>' + x[2] + '</b><small>' + x[1] + '</small></a>'; }).join('') + '</div>'; }
/* les oficines que porten un país, de més a prop a més lluny dels llocs on s'anirà (com a molt dues) */
function oficines(cc, llocs){ var m = new RegExp('(?:^| )' + cc + ':([0-9,]*)').exec(GU_CO), T = GU_OF.split('|'), Q = (llocs || []).map(function(c){ return puntDe(c); }).filter(Boolean); if (!m || !m[1]) return [];
  return m[1].split(',').map(function(i){ var x = T[+i].split(';'), ll = [+x[3], +x[4]]; return { c: x[0], amb: x[1] === 'E', cc: x[2], t: '+' + x[5], d: GU_DET[x[0]] || {}, km: Q.length ? Math.min.apply(null, Q.map(function(q){ return km(q, ll); })) : 0, de: cc }; }).sort(function(a, b){ return a.km - b.km; }).slice(0, 2); }
function honoraris(cc, llocs){ var Q = (llocs || []).map(function(c){ return puntDe(c); }).filter(Boolean); return (GU_HON[cc] || []).filter(function(h){ return Q.some(function(q){ return km(q, h.ll) < 160; }); }); }
function nomOficina(x){ return (x.hon ? 'Consolat honorari' : x.amb ? 'Ambaixada d’Espanya' : 'Consolat d’Espanya') + (/^el /.test(x.c) ? ' al ' + x.c.slice(3) : ' a ' + x.c); }
function fitxaOficina(x){ var d = x.d || {}, tel = function(t, s, cl){ return t ? '<a class="gu-tel' + (cl || '') + '" href="tel:' + t.replace(/ /g, '') + '">' + ico('call') + '<span><b>' + t + '</b><small>' + s + '</small></span></a>' : ''; };
  return '<section class="gu-of"><h4>' + esc(nomOficina(x)) + (x.de && x.cc !== x.de ? '<small>S’encarrega també ' + esc(dePais(x.de)) + '</small>' : '') + '</h4>' +
    (x.hon ? tel(d.t, d.h || 'En horari d’oficina', ' of') : tel(x.t, 'Només emergències, a qualsevol hora') + tel(d.t2, 'Un altre telèfon d’emergències') + tel(d.t, d.h || 'Tràmits, en horari d’oficina', ' of')) +
    (d.a || d.m || d.u || x.hon && !d.t ? '<ul>' + (x.hon && !d.t && d.h ? '<li>' + ico('schedule') + '<span>' + esc(d.h) + '</span></li>' : '') + (d.a ? '<li>' + icoGM('location_on') + '<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((x.hon ? '' : 'Embassy of Spain, ') + d.a) + '">' + esc(d.a) + '</a></li>' : '') + (d.m ? '<li>' + ico('mail') + '<a href="mailto:' + d.m + '">' + d.m + '</a></li>' : '') + (d.u ? '<li>' + ico('public') + '<a target="_blank" rel="noopener" href="https://www.exteriores.gob.es/Embajadas/' + d.u + '/es/Paginas/index.aspx">Web de l’ambaixada</a></li>' : '') + '</ul>' : '') + '</section>'; }

/* ---------- estafes i plats ---------- */
function llistaEstafes(L, ia){ return '<ul class="rp-cs gu-e">' + L.map(function(x){ return '<li>' + ico(ICO_D[x[0]] ? x[0] : 'warning') + '<span><b>' + esc(x[1]) + '</b> ' + esc(x[2]) + '</span></li>'; }).join('') + '</ul>' + (ia ? GU_IA : ''); }
/* primer els d'on s'anirà, amb el nom del lloc; després, els de tot el país */
function llistaPlats(L, p, ia){ var on = function(x){ return !x[3] ? '' : p.llocs.filter(function(c){ return new RegExp(x[3]).test(pla(c)); })[0] || null; }, A = L.map(function(x){ return { x: x, l: on(x) }; }).filter(function(y){ return y.l !== null; }); A = A.filter(function(y){ return y.l; }).concat(A.filter(function(y){ return !y.l; }));
  return '<ul class="gu-pl">' + A.map(function(y){ return '<li><span class="gu-fo" data-plat="' + esc(y.x[2] || '') + '">' + ico('restaurant') + '</span><b>' + esc(y.x[0]) + '</b><small>' + esc(y.x[1]) + '</small>' + (y.l ? '<em>' + ico('location_on') + esc(nomCurt(y.l)) + '</em>' : '') + '</li>'; }).join('') + '</ul>' + (ia ? GU_IA : ''); }
var GU_IA = '<p class="gu-n">Ho ha escrit una IA: pot equivocar-se.</p>';
/* la foto de cada plat: la de l'article de la Viquipèdia, amb l'enllaç a l'autor i la llicència. Es recorda en aquest dispositiu */
var PLATS = (function(){ try { return JSON.parse(localStorage.getItem('vw-plats') || '{}') || {}; } catch (e) { return {}; } })();
function fotosPlats(e, sense){ if (!e) return; var S = $$('[data-plat]', e).filter(function(s){ return s.dataset.plat; }), falten = [], posa = function(){ S.forEach(function(s){ var f = PLATS[s.dataset.plat]; if (!f || !s.isConnected || s.querySelector('img')) return; var i = new Image(); i.alt = ''; i.decoding = 'async'; i.onload = function(){ s.classList.add('ok'); }; i.onerror = function(){ i.remove(); }; i.src = f[0]; s.appendChild(i); if (!sense) s.insertAdjacentHTML('beforeend', '<a class="rv-cred" target="_blank" rel="noopener noreferrer" href="https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f[1]) + '" title="Autor i llicència de la foto" aria-label="Autor i llicència de la foto">©</a>'); }); };
  if (!S.length) return; posa(); S.forEach(function(s){ var t = s.dataset.plat; if (!(t in PLATS) && falten.indexOf(t) < 0) falten.push(t); }); if (!falten.length) return;
  fetch('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail%7Cname&pithumbsize=480&pilimit=50&titles=' + encodeURIComponent(falten.slice(0, 50).join('|'))).then(function(r){ return r.json(); }).then(function(j){ var q = j.query || {}, cap = {}, G = {}; (q.normalized || []).concat(q.redirects || []).forEach(function(x){ cap[x.from] = x.to; }); Object.keys(q.pages || {}).forEach(function(k){ G[q.pages[k].title] = q.pages[k]; });
      falten.forEach(function(t){ var n = t, i = 0, g; while (cap[n] && i++ < 4) n = cap[n]; g = G[n]; PLATS[t] = g && g.thumbnail ? [g.thumbnail.source, g.pageimage] : 0; }); try { localStorage.setItem('vw-plats', JSON.stringify(PLATS)); } catch (x) { } posa(); }).catch(function(){}); }
/* d'un país que no té les seves fitxes escrites: les fa la mateixa IA gratuïta de les idees. Es guarden al dispositiu */
function guiaIA(e, id, p){ var cc = p.cc, k = 'vw-guia-' + id + '-' + cc, posa = function(L){ if (e.isConnected) { e.innerHTML = id === 'tastar' ? llistaPlats(L, p, true) : llistaEstafes(L, true); fotosPlats(e); } }, v; try { v = JSON.parse(localStorage.getItem(k) || 'null'); } catch (x) { } if (v) { posa(v); return; }
  e.innerHTML = '<p class="rp-f ia">' + ICO_IA + '<span>La IA ho està buscant…</span></p>'; var LL = p.llocs.slice(0, 5).join(', ');
  var q = id === 'tastar' ? 'Sis plats o begudes típics que ha de tastar un grup d’amics que viatja ' + aPais(cc) + (LL ? ' (' + LL + ')' : '') + '. Només plats que existeixin de debò. "que" diu què és, en una frase de màxim 12 paraules. "wiki" és el títol exacte del seu article a la Viquipèdia en anglès.\nFormat: {"plats":[{"nom":"nom local","que":"què és","wiki":"English Wikipedia title"}]}'
    : 'Les cinc estafes a turistes més habituals ' + aPais(cc) + (LL ? ' (' + LL + ')' : '') + ' i com s’eviten. Només les que coneguis de debò. "titol", màxim 4 paraules. "text", una o dues frases curtes (màxim 24 paraules en total), tractant de vosaltres.\nFormat: {"estafes":[{"tema":"taxi|diners|compres|robatori|bar|moto|entrades|altres","titol":"","text":""}]}';
  var ICN = { taxi: 'local_taxi', diners: 'currency_exchange', compres: 'shopping_bag', bar: 'local_bar', moto: 'moped', entrades: 'confirmation_number' };
  iaPregunta([{ role: 'system', content: 'Coneixes molt bé cada país. Respons NOMÉS amb un objecte JSON vàlid. Tots els textos, en català correcte i natural.' }, { role: 'user', content: q }],
    function(t){ var i = t.indexOf('{'), j = t.lastIndexOf('}'), o; if (i < 0) return null; try { o = JSON.parse(t.slice(i, j + 1)); } catch (x) { return null; }
      var L = id === 'tastar' ? (o.plats || []).slice(0, 8).map(function(c){ return [iaText(c.nom, 40), iaText(c.que, 110), iaText(c.wiki, 60)]; }).filter(function(c){ return c[0] && c[1]; }) : (o.estafes || []).slice(0, 6).map(function(c){ return [ICN[pla(c.tema || '')] || 'warning', iaText(c.titol, 44), iaText(c.text, 210)]; }).filter(function(c){ return c[1] && c[2]; }); return L.length >= 3 ? L : null; })
    .then(function(L){ try { localStorage.setItem(k, JSON.stringify(L)); } catch (x) { } posa(L); }, function(){ if (e.isConnected) e.innerHTML = rpFila('info', 'Ara la IA no contesta. Torna-ho a provar d’aquí a una estona.'); }); }

/* ---------- codis i adreces ---------- */
function reservesCodis(){ var L = []; ['transports', 'allotjaments', 'activitats'].forEach(function(k){ reals(k).forEach(function(o){ if ((o.reserves || []).some(function(r){ return r.localitzador; }) || k === 'allotjaments' && o.adreca) L.push({ k: k, o: o, n: dataDe(k, o) }); }); });
  return L.sort(function(a, b){ return (a.n == null) - (b.n == null) || a.n - b.n; }); }

/* =================== els clics =================== */
function treuFitxa(i, nom){ if (nomesPropietari(nom || 'Treure la fitxa', function(){ tancar(); treuFitxa(i, nom); })) return;
  var fes = function(){ if (OBERT) tancar(); call('webTreuFitxa', i).then(function(d){ D = d; VER = JSON.stringify(d); if (TAB === 'notes' && !OBERT) repinta(); }, function(){}); }, g = GUIA.filter(function(x){ return x.id === i; })[0];
  if (g) confirmar('Eliminar «' + g.t + '» per a tot el grup? La podràs tornar a posar des d’aquí mateix.', 'Eliminar', fes); else fes(); }
document.addEventListener('click', function(ev){ var t = ev.target.closest && ev.target.closest('[data-nedit],[data-nfixa],[data-notai],[data-notra],[data-guia],[data-guiacc],[data-guiatr],[data-guiava],[data-guiap]'); if (!t || !D) return; var d = t.dataset, n, s;
  if (d.guia) obreGuia(d.guia);
  else if (d.nfixa) fixaNota(d.nfixa);
  else if (d.guiava) { n = d.guiava.split('|'); tancar(); CARP = 'notes'; anarPestanya('notes'); obreGuia(n[1] || 'emerg', n[0]); }
  else if (d.guiacc) { GU_CC = d.guiacc; pintaGuia(); s = $('.sheet.gu-f'); if (s) (s.querySelector(':scope > section') || s).scrollTop = 0; if ((n = $('[data-guiacc="' + GU_CC + '"]'))) n.focus({ preventScroll: true }); }
  else if (d.guiap) { GU_P = d.guiap; pintaGuia(); if ((n = $('[data-guiap="' + GU_P + '"]'))) n.focus({ preventScroll: true }); }
  else if (d.guiatr) treuFitxa(d.guiatr);
  else if (d.notai) formNota(null, ideaNota(d.notai));
  else if ('notra' in d) treuFitxa(d.notra);
  else { n = llista('notes').filter(function(x){ return x.id === d.nedit; })[0]; if (n) formNota(n); } });
document.addEventListener('keydown', function(e){ var b = e.target.closest && e.target.closest('[data-guiacc],[data-guiap]'), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!b || !d) return; e.preventDefault(); var L = $$('button', b.parentNode), x = L[(L.indexOf(b) + d + L.length) % L.length]; if (x) x.click(); });

/* =================== CADA PAÍS: EL QUE CAL SABER ABANS D'ANAR-HI ===================
   Aquest fitxer el fa eines/fes_paisos.py i només es baixa en obrir «Resum».
   PI_T: país · endolls · volts · emergències (policia/ambulància/bombers) · salut segons el CDC (una lletra per recomanació) · com se'n diu a la web del CDC · prefix de telèfon.
   Salut: A/a hepatitis A (recomanada / a valorar) · T/t febre tifoide · J encefalitis japonesa · M/m malària (a tot arreu / en algunes zones) · R/r ràbia (sovint / de vegades) · Y/y febre groga recomanada (tot / part)
          Q/q febre groga obligatòria (a tothom / si es ve d'un país amb risc) · P dosi de record de la pòlio · C còlera · N meningitis · E encefalitis per paparres · D dengue · Z Zika · K chikungunya · S esquistosomosi
   PI_ES: què demana cada país a un passaport espanyol (F sense visat · a–p sense visat, tants dies · E visat electrònic · A visat en arribar · T permís electrònic · R visat · N no hi deixen entrar) */
var PI_T = 'AD CF 230 110/116/118 D andorra 376|AE G 230 999/998/997 ATrq united-arab-emirates 971|AF CF 220 119/112/119 ATmRPCD afghanistan 93|AG AB 230 911 AtqDZ antigua-and-barbuda 1268|AI AB 120 911 AtDZ anguilla 1264|AL CF 230 129/127/128 Aq albania 355|AM CF 230 112 AR armenia 374|AO CF 220 113/112/115 ATMRYQPCDZS angola 244|AR CI 220 911 AtryDZK argentina 54|AS AB 120 911 ATDZ american-samoa 1684|AT CF 230 112/144/122 E austria 43|AU I 230 000 JqPD australia 61|AW ABF 127 911 AqDZ aruba 297|AX - - 112 - - 358|AZ CF 220 112 AR azerbaijan 994|BA CF 230 122/124/123 AE bosnia-and-herzegovina 387|BB AB 115 211/511/311 AtqDZK barbados 1246|BD ACDG 220 999 ATJmRqCDZK bangladesh 880|BE CE 230 101/112/112 a belgium 32|BF CE 220 17/112/18 ATMRYQNDZKS burkina-faso 226|BG CF 230 112 AE bulgaria 359|BH G 230 999 ATq bahrain 973|BI CE 220 117/112/118 ATMRYQCZS burundi 257|BJ CE 220 117/112/118 ATMRYQPNDS benin 229|BL CE 230 17/17/18 AtqDZ saint-barthelemy 590|BM AB 120 911 At bermuda 1441|BN G 240 993/991/995 atJqD brunei 673|BO ABC 230 911 AtmRyQDZK bolivia 591|BQ ABCF 127 911 AtqDZ bonaire 5997|BR CN 127 190/192/193 AtmryDZKS brazil 55|BS AB 120 911 AtqDZ the-bahamas 1242|BT CDFGM 230 113/112/110 ATJrD bhutan 975|BW DGM 230 999/997/998 AtmRqS botswana 267|BY CF 230 102/103/101 ArE belarus 375|BZ ABG 110 911 AtrDZK belize 501|CA A 120 911 a canada 1|CC - - 000 Atq cocos-islands 61|CD CE 220 112//118 ATMRYQPCNDKS democratic-republic-of-congo 243|CF CE 220 117/1220/118 ATMRYQPCNDZS central-african-republic 236|CG CE 230 117//118 ATMRYQCKS congo 242|CH CJ 230 117/144/118 aE switzerland 41|CI CE 230 110/185/180 ATMRYQCNDZKS ivory-coast 225|CK I 240 999 ATDZ cook-islands 682|CL CFL 220 133/131/132 At chile 56|CM CE 220 112 ATMRYQCNDZKS cameroon 237|CN AI 220 110/120/119 AtJRqEDKS china 86|CO AB 120 112/125/119 AtmryQDZK colombia 57|CR AB 120 911 AtmDZK costa-rica 506|CU ABCL 110 106/104/105 AtrqDZK cuba 53|CV CF 220 132/130/131 ATqDZS cape-verde 238|CW ABF 127 911/910/911 AqDZ curacao 5999|CX - - 000 Atq christmas-island 61|CY G 230 112 A cyprus 357|CZ CE 230 112 AE czechia 420|DE CF 230 110/112/112 aPE germany 49|DJ CE 220 17/19/18 ATMRqDKS djibouti 253|DK CEFK 230 112 aE denmark 45|DM DG 230 999 AtqDZ dominica 1767|DO ABC 120 911 AtmrDZ dominican-republic 1809|DZ CF 230 1548/14/14 ATRqPS algeria 213|EC AB 120 911 AtmryDZK ecuador 593|EE CF 230 112 AE estonia 372|EG CF 220 112/123/180 ATRqDS egypt 20|EH - - 150 - - 212|ER CL 230 113/114/116 ATmRqNDKS eritrea 291|ES CF 230 112 aD spain 34|ET CEFL 220 911 ATmRyqPCNDZKS ethiopia 251|FI CF 230 112 aE finland 358|FJ I 240 911 ATqDZ fiji 679|FK G 240 112 At falkland-islands 500|FM AB 120 911 ATDZ micronesia 691|FO CEFK 230 112 a faroe-island 298|FR CE 230 17/112/112 aD france 33|GA CE 220 1730/1300/18 ATMRYQDZKS gabon 241|GB DGM 230 999 aP united-kingdom 44|GD G 230 911 AtrqDZ grenada 1473|GE CF 220 112 AR georgia 995|GF CE 230 112 AtmYQDZK french-guiana 594|GG G 230 112 - - 44|GH DG 230 112 ATMRYQNDKS ghana 233|GI CG 240 199/190/190 a gibraltar 350|GL CEFK 230 112 a greenland 299|GM G 230 117/116/118 ATMRYqNKS the-gambia 220|GN CFK 220 117/020/18 ATMRYqNDZS guinea 224|GP CE 230 112 AqDZ guadeloupe 590|GQ CE 220 114/112/115 ATMRYqDS equatorial-guinea 240|GR CF 230 100/166/199 a greece 30|GS - - 999 - - 500|GT AB 120 110/122/122 ATmrqDZK guatemala 502|GU AB 120 911 ATD guam 1671|GW CEF 220 112 ATMRYQNZS guinea-bissau 245|GY ABDG 120 911/913/912 ATmYqDZ guyana 592|HK DGM 220 999 AtD hong-kong-sar 852|HN AB 120 911/195/198 AtmrqDZ honduras 504|HR CF 230 112 AE croatia 385|HT AB 110 114/116/115 ATMRqCDZ haiti 509|HU CF 230 112 AE hungary 36|ID CF 230 112 ATJmRqDZKS indonesia 62|IE G 230 112 a ireland 353|IL CH 230 100/101/102 AR israel 972|IM G 230 112 - - 44|IN CDM 230 112 ATJmRqCDZK india 91|IO - - 112 AtD british-indian-ocean-territory 246|IQ CDG 230 112 ATRqCS iraq 964|IR CF 220 110/115/125 ATmRqDS iran 98|IS CF 230 112 a iceland 354|IT CFL 230 112 aED italy 39|JE G 230 112 - - 44|JM AB 110 119/110/110 AtqDZ jamaica 1876|JO BCDFGJ 230 911 ATRq jordan 962|JP AB 100 110/119/119 aJD japan 81|KE G 240 112 ATmRyqPCNDZKS kenya 254|KG CF 220 112 AtRE kyrgyzstan 996|KH ACG 230 117/119/118 ATJmRqDZKS cambodia 855|KI I 240 100 ATDZ kiribati 686|KM CE 220 17/73/18 ATMRD comoros 269|KN ABDG 230 911 AtqDZ st-kitts-and-nevis 1869|KP CF 220 //110 AtJmRq north-korea 850|KR CF 220 112/119/119 AtJm south-korea 82|KW CG 240 112 ATr kuwait 965|KY AB 120 911 AtDZ cayman-islands 1345|KZ CF 230 112 AtRqE kazakhstan 7|LA ABCEF 230 191/195/190 ATJmRPDZKS laos 856|LB ABCDG 220 999/140/175 ATR lebanon 961|LC ABG 240 911 AtqDZK saint-lucia 1758|LI CJ 230 117/144/118 aE liechtenstein 423|LK DGM 230 119/110/110 ATJRqDZK sri-lanka 94|LR AB 230 911 ATMRYqDS liberia 231|LS M 220 123/121/122 AtRS lesotho 266|LT CF 230 112 AE lithuania 370|LU CF 230 112 a luxembourg 352|LV CF 230 112 AE latvia 371|LY CFL 230 1515 ATRP libya 218|MA CE 220 19/15/15 ATRS morocco 212|MC CE 230 17/112/112 a monaco 377|MD CF 230 112 ArE moldova 373|ME CF 230 122/124/123 A montenegro 382|MF CE 230 17/15/18 AtqDZ saint-martin 590|MG CE 220 117/124/118 ATmRqPDZK madagascar 261|MH AB 120 911 ATDZ marshall-islands 692|MK CF 230 192/194/193 A north-macedonia 389|ML CE 230 17/15/18 ATMRyQPNDZKS mali 223|MM ACDFGI 230 999 ATJmRqCDZKS burma 95|MN CEF 220 105 AtRE mongolia 976|MO DGM 230 999 AtD macau-sar 853|MP - - 911 AT northern-mariana-islands 1670|MQ CE 230 112 AtqDZ martinique 596|MR CEF 220 117/101/118 ATmRyqNDS mauritania 222|MS AB 230 911 AqDZ montserrat 1664|MT G 230 112 aq malta 356|MU CEG 230 112/114/115 ATDK mauritius 230|MV DGJKL 230 911 ATqDZK maldives 960|MW G 230 997/998/999 ATMRqPCKS malawi 265|MX AB 120 911 ATmrDZK mexico 52|MY CGM 230 999 ATJmrqDZK malaysia 60|MZ CFM 220 119/117/198 ATMRqCDS mozambique 258|NA DM 220 10111// ATmRqPCS namibia 264|NC CF 220 112 AqDZ new-caledonia 687|NE ABCDEF 220 17/15/18 ATMRyQPNS niger 227|NF - - - Atq norfolk-island 672|NG DG 230 112 ATMRYqPCNDZKS nigeria 234|NI AB 120 118/128/115 AtmrqDZK nicaragua 505|NL CF 230 112 a netherlands 31|NO CF 230 112/113/110 aE norway 47|NP CDM 230 100/102/101 ATJmRqCDK nepal 977|NR I 240 110/111/112 ATD nauru 674|NU I 230 683 ATqD niue 683|NZ I 230 111 a new-zealand 64|OM G 240 9999 ATrqDS oman 968|PA AB 120 911 ATmyqDZK panama 507|PE ABC 220 911 AtmryDZK peru 51|PF ABCEF 110 112 AtqDZ french-polynesia 689|PG I 240 112/111/110 ATJmqPDZ papua-new-guinea 675|PH ABC 230 911 ATJmRqCDZKS philippines 63|PK CDGM 230 15/115/16 ATJmRqPCDZK pakistan 92|PL CE 230 997/999/998 AE poland 48|PM CEF 230 112 at saint-pierre-and-miquelon 508|PN I 230 - Aq pitcairn-islands 64|PR AB 120 911 AtDZ puerto-rico 1787|PS CH 230 100/101/102 - - 970|PT CEF 230 112 a portugal 351|PW AB 120 911 ATDZ palau 680|PY ABCN 220 911 AtRyDZK paraguay 595|QA DFGL 240 999 ATrq qatar 974|RE CE 230 112 AtDK reunion 262|RO CF 230 112 AE romania 40|RS CF 230 192/194/193 AE serbia 381|RU CF 220 102/103/101 AJrE russia 7|RW CEG 230 112/912/112 ATMRqCDS rwanda 250|SA G 220 911 ATmrqnDS saudi-arabia 966|SB I 230 911 ATMqDZ solomon-islands 677|SC G 240 112 ATqDZK seychelles 248|SD CDFG 230 999 ATMRyPCNDKS sudan 249|SE CF 230 112 aE sweden 46|SG CGM 230 999/995/995 AtqDZ singapore 65|SH G 230 999 Aq saint-helena 290|SI CF 230 113/112/112 AE slovenia 386|SK CEF 230 112 AE slovakia 421|SL DG 230 019/999/999 ATMRYQDS sierra-leone 232|SM CFL 230 112/118/115 a san-marino 378|SN CDEK 230 17/1515/18 ATMRYqNDZKS senegal 221|SO CG 220 888/999/555 ATMRPCDKS somalia 252|SR CF 127 115 AtmYqDZKS suriname 597|SS CDG 230 999 ATMRYQPCNS south-sudan 211|ST CF 220 112 ATMRqDS sao-tome-and-principe 239|SV AB 115 911/132/913 ATrqDZ el-salvador 503|SX AB 127 911/912/919 AqDZ sint-maarten 1721|SY CEL 220 112/110/113 ATRCS syria 963|SZ M 230 999/977/933 AtmRqS eswatini 268|TC AB 120 911 AtDZ turks-and-caicos 1649|TD CDEF 220 17/4242/18 ATMRyqPCNDKS chad 235|TG CE 220 117/8200/118 ATMRYQPNDS togo 228|TH ABCO 230 191/1669/199 ATJmrqDZK thailand 66|TJ CFI 220 112 AtR tajikistan 992|TK - - 690/690/ ATD tokelau 690|TL CEFI 220 112 ATJRDK east-timor 670|TM BCF 220 02/03/01 AtR turkmenistan 993|TN CE 230 197/190/198 ATRS tunisia 216|TO I 240 911 ATDZ tonga 676|TR CF 230 112 ATR turkey 90|TT AB 115 999/811/990 AtyDZ trinidad-and-tobago 1868|TV I 230 911 ATD tuvalu 688|TW AB 110 110/119/119 AJD taiwan 886|TZ DG 230 112/115/114 ATmRqPCDS tanzania 255|UA CF 230 102/103/101 ARE ukraine 380|UG G 240 112/911/112 ATMRYQNDZS uganda 256|US AB 120 911 - united-states 1|UY CFIL 230 911 AtK uruguay 598|UZ CEF 220 102/103/101 AtR uzbekistan 998|VA CFL 230 112 a italy 379|VC ABG 230 999 AtqDZ saint-vincent-and-the-grenadines 1784|VE AB 120 911 AtmryDZKS venezuela 58|VG AB 120 911 AtDZ british-virgin-islands 1284|VI AB 120 911 AtDZ usvirgin-islands 1340|VN ABCF 220 113/115/114 ATJmrDZKS vietnam 84|VU I 230 111/112/113 ATMDZ vanuatu 678|WF - - 15 - - 681|WS I 230 999 ATqDZ samoa 685|XK CF 230 192/194/193 A kosovo 377|YE ADG 230 194/191/191 ATmRPCDZ yemen 967|YT - - 112 AtMqDK mayotte 262|ZA CMN 230 10111/10177/10177 AtmRqS south-africa 27|ZM CDG 230 999 ATMRqPCS zambia 260|ZW DG 220 999 AtMRqCS zimbabwe 263';
var PI_DST = 'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW', PI_ES = 'FlEnlnglFTEllAFEFAAEllllElgFTERRFTlEglnEgFFFAFngRlFAR-AFmlFETlpElEEFlAlllFlFAFTEEEFFlAlTgAlATRlATEAlFTEcFFFElFllAllREglEFlAAnlTARElFFARTAllTgEFFFllAFlEAAlTRFlFFAFlElEdnAgEEgglRllllllAlETlgFlljmllRllA', PI_DIES = [7,10,14,15,21,28,30,31,42,45,60,90,120,180,240,360];
/* on n'hi ha prou amb el DNI */
var PI_DNI = 'AD AL AT BA BE BG CH CY CZ DE DK EE FI FR GE GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM TR VA';
/* ---------- escrit a mà i contrastat (25 de desembre de 2026) ---------- */
var PI_DATA = 'desembre del 2026';
/* s'hi condueix per l'esquerra */
var PI_ESQ = 'AG AI AU BB BD BM BN BS BT BW CK CY DM FJ FK GB GD GG GY HK ID IE IM IN JE JM JP KE KI KN KY LC LK LS MO MS MT MU MV MW MY MZ NA NF NP NR NU NZ PG PK SB SC SG SH SR SZ TC TH TL TO TT TV TZ UG VC VG VI WS ZA ZM ZW';
/* de l'aixeta se'n pot beure a tot arreu */
var PI_AIG = 'AD AT AU BE CA CH CZ DE DK EE ES FI FO FR GB GI GL GR HK HR HU IE IL IM IS IT JP KR LI LT LU LV MC MT NL NO NZ PL PR PT SE SG SI SK SM US VA';
/* amb la tarifa de casa (itinerància europea) */
var PI_ROA = 'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IS IT LI LT LU LV MD MT NL NO PL PT RO SE SI SK UA GF GP MQ RE YT MF';
/* la targeta sanitària europea hi val */
var PI_TSE = 'AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK';
/* el passaport ha de valdre sis mesos més des que s'hi entra */
var PI_SIS = 'AF BT BW BN KH KM CI EC EG SV FJ GY ID IR KE LA MG MY MH MM NA NI NG OM PW PG RW LC WS SA SG SB LK SR TW TZ TH TL TO TV UG VU VE VN';
/* les fonts no es posen d'acord: es diu que ho comprovin */
var PI_DUB = 'DJ KZ LR NR OM SY';
/* el que canvia respecte a la taula de visats (passaport espanyol) */
var PI_VCOR = { CI: 'E', PG: 'E', QA: 'k' };

/* visats i permisos: web oficial, preu [quantitat, moneda], quant dura i què cal saber-ne */
var PI_VIS = {
  VN: { u: 'https://evisa.gov.vn', t: 'Aquesta exempció val fins al 14 de març del 2028.' },
  ID: { u: 'https://evisa.imigrasi.go.id', p: [500000, 'IDR'], d: 30, t: 'Per fer menys cua, compreu-lo abans per internet (e-VOA). Es pot allargar 30 dies més. Compte amb les webs que imiten l’oficial.' },
  MY: { t: 'Mireu al segell quants dies us donen: ho decideixen a la frontera.' },
  TH: { d: 30, t: 'Abans eren 60 dies: va canviar el setembre del 2026.' },
  KH: { u: 'https://www.evisa.gov.kh', d: 30, t: 'Es pot demanar per internet o en arribar.' },
  LA: { u: 'https://laoevisa.gov.la', d: 30, t: 'Es pot demanar per internet o en arribar.' },
  IN: { u: 'https://indianvisaonline.gov.in/evisa/tvoa.html', t: 'Es demana per internet abans de sortir.' },
  LK: { u: 'https://eta.gov.lk', d: 30, t: 'És un permís electrònic (ETA): es demana per internet abans de sortir.' },
  US: { u: 'https://esta.cbp.dhs.gov', d: 90, t: 'Cal l’ESTA. Demaneu-lo almenys 72 hores abans.' },
  GB: { u: 'https://www.gov.uk/eta', d: 180, t: 'Cal l’ETA i entrar-hi amb passaport: el DNI ja no hi serveix.' },
  CA: { u: 'https://www.canada.ca/eta', d: 180, t: 'Cal l’eTA per entrar-hi en avió.' },
  AU: { u: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/evisitor-651', d: 90, t: 'Cal l’eVisitor, que és gratuït.' },
  NZ: { u: 'https://nzeta.immigration.govt.nz', d: 90, t: 'Cal la NZeTA.' },
  KE: { u: 'https://www.etakenya.go.ke', d: 90, t: 'Cal l’eTA abans de sortir.' },
  EG: { u: 'https://visa2egypt.gov.eg', d: 30, t: 'Es compra en arribar o abans per internet.' }
};
/* el formulari d'entrada: nom, web oficial, quants dies abans s'obre, si és obligatori i què cal saber-ne. Tots són gratuïts */
var PI_FORM = {
  SG: { n: 'SG Arrival Card', u: 'https://www.ica.gov.sg/enter-transit-depart/entering-singapore/sg-arrival-card', d: 3, o: 1 },
  MY: { n: 'MDAC', u: 'https://imigresen-online.imi.gov.my/mdac/main', d: 3, o: 1 },
  ID: { n: 'All Indonesia', u: 'https://allindonesia.imigrasi.go.id', d: 3, o: 1, t: 'Ajunta la targeta d’entrada, la duana i la declaració de salut.' },
  VN: { n: 'Pre-Arrival Information', u: 'https://prearrival.immigration.gov.vn', d: 3, o: 0, t: 'De moment és voluntari, però fa passar més de pressa el control. Als aeroports de Hanoi, Ho Chi Minh, Da Nang, Cam Ranh i Phu Quoc.' },
  TH: { n: 'TDAC', u: 'https://tdac.immigration.go.th', d: 3, o: 1 },
  KH: { n: 'Cambodia e-Arrival', u: 'https://arrival.gov.kh', d: 7, o: 1 },
  PH: { n: 'eTravel', u: 'https://etravel.gov.ph', d: 3, o: 1 },
  CN: { n: 'Targeta d’entrada', u: 'https://s.nia.gov.cn/ArrivalCardFillingPC/', d: 3, o: 0, t: 'També es pot omplir en arribar.' },
  JP: { n: 'Visit Japan Web', u: 'https://www.vjw.digital.go.jp', d: 14, o: 0, t: 'No és obligatori, però estalvia cua a immigració i a la duana.' },
  TW: { n: 'TWAC', u: 'https://twac.immigration.gov.tw', d: 3, o: 1 },
  KR: { n: 'e-Arrival Card', u: 'https://www.e-arrivalcard.go.kr', d: 3, o: 0, t: 'També es pot omplir en arribar.' },
  MV: { n: 'IMUGA', u: 'https://imuga.immigration.gov.mv', d: 4, o: 1 },
  DO: { n: 'E-Ticket', u: 'https://eticket.migracion.gob.do', d: 3, o: 1 }
};
/* recomanacions del Ministeri d'Exteriors: com es diu cada país a la seva web */
var PI_TRC = { VN: 'Vietnam', ID: 'Indonesia', SG: 'Singapur', MY: 'Malasia', AF: 'Afganist%c3%a1n', AL: 'Albania', DE: 'Alemania', AD: 'Andorra', AO: 'Angola', SA: 'Arabia+Saud%c3%ad', DZ: 'Argelia', AR: 'Argentina', AM: 'Armenia', AU: 'Australia', AT: 'Austria', AZ: 'Azerbaiy%c3%a1n', BH: 'Bahr%c3%a9in', BD: 'Bangladesh', BB: 'Barbados', BE: 'B%c3%a9lgica', BZ: 'Belice', BJ: 'Ben%c3%adn', BY: 'Bielorrusia', BO: 'Bolivia', BA: 'Bosnia+y+Herzegovina', BW: 'Botsuana', BR: 'Brasil', BN: 'Brun%c3%a9i', BG: 'Bulgaria' };
/* telèfon d'emergència consular (Ministeri d'Exteriors) */
var PI_CON = { SG: '+65 9787 0732', VN: '+84 936 333 130', ID: '+62 813 8001 3988', MY: '+60 12 389 3744' };
/* emergències, quan la web oficial en diu una altra cosa que la taula */
var PI_EMC = { ID: '110/118/113', SG: '999/995/995', VN: '113/115/114', MY: '999', VA: '112' };
/* salut: el que no es dedueix de la taula */
var PI_SAL = {
  VN: { m: 'Només en zones rurals. A Hanoi, Ho Chi Minh, Da Nang i Nha Trang no n’hi ha.' },
  ID: { m: 'No n’hi ha a Jakarta, Ubud, les zones turístiques de Bali ni les illes Gili. Sí a les zones rurals de Lombok i a l’est (Flores, Komodo, Papua).', x: 'Ni gossos ni micos: hi ha ràbia, també a Bali. Si us mosseguen o esgarrapen, renteu-ho i aneu al metge el mateix dia.' },
  MY: { m: 'Només a l’interior de la península, a Sabah i a Sarawak.' },
  KH: { m: 'Només en zones rurals i de bosc. A Phnom Penh, Siem Reap i Angkor no n’hi ha.' }
};
/* conduir-hi, quan no n'hi ha prou amb el permís internacional */
var PI_CON2 = { VN: 'El permís espanyol no hi val, ni l’internacional: no hi podeu portar moto legalment i, si hi ha un accident, l’assegurança us ho pot rebutjar.', ID: 'Cal el permís internacional. Per a una moto, ha de dir que en pots portar. Casc sempre i zero alcohol.', MY: 'Cal el permís internacional, amb l’espanyol.', SG: 'Cal el permís internacional, amb l’espanyol.', CN: 'La Xina no accepta el permís internacional.' };
/* bo de saber */
var PI_SAB = {
  SG: [['vape_free', 'Ni xiclets ni vapejadors', 'No es poden entrar al país.'], ['gavel', 'Multes de debò', 'Per menjar o beure al metro, llençar papers o fumar on no toca.'], ['medication', 'Medicines', 'A la capsa original i amb la recepta.'], ['subway', 'Metro i bus', 'Es paguen passant la targeta del banc.'], ['receipt_long', 'Propina', 'No cal: molts restaurants ja sumen un 10 % de servei.']],
  VN: [['local_atm', 'Compte amb els blaus', 'Els bitllets de 20.000 i de 500.000 ₫ s’assemblen molt.'], ['local_taxi', 'Grab', 'L’app de taxis i motos: el preu es veu abans de pujar.'], ['directions_walk', 'Creuar el carrer', 'A poc a poc i sense parar: les motos us esquiven.'], ['handshake', 'Regatejar', 'És normal als mercats i a les botigues sense preus.'], ['temple_buddhist', 'Temples', 'Espatlles i genolls tapats.']],
  ID: [['local_bar', 'Alcohol', 'Res d’arak casolà ni copes massa barates: hi ha hagut intoxicacions per metanol.'], ['currency_exchange', 'Canviar diners', 'A cases autoritzades, comptant els bitllets abans de marxar. Els vostres, nous i sense doblegar.'], ['temple_buddhist', 'Temples', 'Sarong i espatlles tapades. Sovint el deixen a l’entrada.'], ['front_hand', 'La mà dreta', 'Per donar i rebre coses.'], ['local_taxi', 'Grab i Gojek', 'Les apps de taxis i motos.']],
  MY: [['passport', 'Demaneu el segell', 'Si entreu pels lectors automàtics, assegureu-vos que us segellen el passaport.'], ['mosque', 'Mesquites', 'Roba que tapi espatlles i cames, i descalços.'], ['local_taxi', 'Grab', 'L’app de taxis: el preu es veu abans de pujar.'], ['sports_bar', 'Alcohol', 'Beure al carrer està mal vist.'], ['gavel', 'Lleis dures', 'Amb les drogues, i també amb les relacions entre persones del mateix sexe, que hi són delicte.']],
  TH: [['crown', 'La família reial', 'Insultar-la és delicte.'], ['vape_free', 'Vapejadors', 'Hi són prohibits.'], ['temple_buddhist', 'Temples', 'Espatlles i genolls tapats, i descalços.'], ['footprint', 'Cap i peus', 'No toqueu el cap de ningú ni assenyaleu amb els peus.'], ['local_taxi', 'Grab i Bolt', 'Les apps de taxis: el preu es veu abans de pujar.']],
  JP: [['receipt_long', 'Propina', 'No se’n deixa mai.'], ['subway', 'Suica i Pasmo', 'Una targeta al mòbil per al metro, els busos i moltes botigues.'], ['volume_off', 'Al tren', 'En silenci i sense trucades.'], ['footprint', 'Sabates', 'Fora en entrar a les cases i a molts allotjaments.'], ['local_atm', 'Efectiu', 'Porteu-ne: als llocs petits encara cal.']],
  KH: [['local_atm', 'Dòlars', 'S’hi paga gairebé tot. Han de ser nous: si estan estripats no els volen.'], ['temple_buddhist', 'Angkor', 'Espatlles i genolls tapats, o no us hi deixaran entrar.'], ['warning', 'Fora dels camins', 'A les zones rurals encara hi queden mines.'], ['local_taxi', 'Grab i PassApp', 'Per demanar un tuk-tuk a preu tancat.']],
  LA: [['local_bar', 'Alcohol', 'Res de copes gratis ni licors casolans: hi ha hagut morts per metanol.'], ['local_atm', 'Efectiu', 'Fora de les ciutats hi ha pocs caixers.'], ['temple_buddhist', 'Temples', 'Espatlles i genolls tapats.'], ['warning', 'Fora dels camins', 'A les zones rurals encara hi queden bombes sense explotar.']],
  MA: [['handshake', 'Regatejar', 'És part del tracte: comenceu per la meitat.'], ['local_taxi', 'Taxis', 'Demaneu que posin el taxímetre.'], ['explore', 'A les medines', 'Compte amb els guies espontanis: després demanen diners.'], ['photo_camera', 'Fotos', 'Demaneu permís abans de retratar algú.'], ['front_hand', 'La mà dreta', 'Per menjar i per donar coses.']],
  US: [['receipt_long', 'Propina', 'Als restaurants, entre el 18 i el 20 %.'], ['sell', 'Preus', 'Els de les botigues són sense impostos.'], ['sports_bar', 'Alcohol', 'A partir dels 21 anys i amb document.'], ['local_hospital', 'Metge', 'És caríssim: no hi aneu sense assegurança.']]
};
/* la llengua de cada país (la que més es parla al carrer) */
var PI_LL = 'AD:ca AE:ar AF:fa AG:en AI:en AL:sq AM:hy AO:pt AR:es AS:en AT:de AU:en AW:nl AZ:az BA:bs BB:en BD:bn BE:nl,fr BF:fr BG:bg BH:ar BI:fr BJ:fr BM:en BN:ms BO:es BQ:nl BR:pt BS:en BW:en BY:ru BZ:en CA:en,fr CD:fr CF:fr CG:fr CH:de,fr CI:fr CK:en CL:es CM:fr CN:zh CO:es CR:es CU:es CV:pt CW:nl CY:el CZ:cs DE:de DJ:fr DK:da DM:en DO:es DZ:ar,fr EC:es EE:et EG:ar ES:es ET:am FI:fi FJ:en FK:en FM:en FO:da FR:fr GA:fr GB:en GD:en GE:ka GF:fr GH:en GI:en GL:da GM:en GN:fr GP:fr GQ:es GR:el GT:es GU:en GW:pt GY:en HK:yue HN:es HR:hr HT:fr HU:hu ID:id IE:en IL:he IN:hi IQ:ar IR:fa IS:is IT:it JM:en JO:ar JP:ja KE:sw KG:ru KH:km KI:en KM:fr KN:en KR:ko KW:ar KY:en KZ:ru LA:lo LB:ar LC:en LI:de LK:si LR:en LS:en LT:lt LU:fr LV:lv LY:ar MA:ary MC:fr MD:ro ME:sr MF:fr MG:mg MH:en MK:mk ML:fr MM:my MN:mn MO:yue MP:en MQ:fr MR:ar MS:en MT:mt MU:fr MV:en MW:en MX:es MY:ms MZ:pt NA:en NC:fr NE:fr NG:en NI:es NL:nl NO:no NP:ne NR:en NZ:en OM:ar PA:es PE:es PF:fr PG:en PH:tl PK:ur PL:pl PR:es PS:ar PT:pt PW:en PY:es QA:ar RE:fr RO:ro RS:sr RU:ru RW:fr SA:ar SB:en SC:fr SD:ar SE:sv SG:en SI:sl SK:sk SL:en SM:it SN:fr SO:ar SR:nl SS:en ST:pt SV:es SX:en SY:ar SZ:en TC:en TD:fr TG:fr TH:th TL:pt TN:ar TO:en TR:tr TT:en TV:en TW:zh TZ:sw UA:uk UG:en US:en UY:es UZ:uz VA:it VC:en VE:es VG:en VI:en VN:vi VU:en WS:en XK:sq YE:ar YT:fr ZA:en ZM:en ZW:en';
/* hola · gràcies · quant val? · el compte, si us plau — cada una amb com es llegeix, si no és amb les nostres lletres. Davant, la veu del dispositiu que ho sap dir */
var PI_FR = {
  en: ['en-GB', 'Hello', 'Thank you', 'How much is it?', 'The bill, please'],
  fr: ['fr-FR', 'Bonjour', 'Merci', 'C’est combien ?', 'L’addition, s’il vous plaît'],
  it: ['it-IT', 'Ciao', 'Grazie', 'Quanto costa?', 'Il conto, per favore'],
  pt: ['pt-PT', 'Olá', 'Obrigado / Obrigada', 'Quanto custa?', 'A conta, por favor'],
  de: ['de-DE', 'Hallo', 'Danke', 'Was kostet das?', 'Die Rechnung, bitte'],
  nl: ['nl-NL', 'Hallo', 'Dank je wel', 'Hoeveel kost het?', 'De rekening, alstublieft'],
  da: ['da-DK', 'Hej', 'Tak', 'Hvad koster det?', 'Regningen, tak'],
  sv: ['sv-SE', 'Hej', 'Tack', 'Vad kostar det?', 'Notan, tack'],
  no: ['nb-NO', 'Hei', 'Takk', 'Hva koster det?', 'Regningen, takk'],
  fi: ['fi-FI', 'Hei', 'Kiitos', 'Paljonko tämä maksaa?', 'Lasku, kiitos'],
  is: ['is-IS', 'Halló', 'Takk', 'Hvað kostar þetta?', 'Reikninginn, takk'],
  pl: ['pl-PL', 'Dzień dobry', 'Dziękuję', 'Ile to kosztuje?', 'Poproszę rachunek'],
  cs: ['cs-CZ', 'Dobrý den', 'Děkuji', 'Kolik to stojí?', 'Účet, prosím'],
  sk: ['sk-SK', 'Dobrý deň', 'Ďakujem', 'Koľko to stojí?', 'Účet, prosím'],
  hu: ['hu-HU', 'Jó napot', 'Köszönöm', 'Mennyibe kerül?', 'A számlát, kérem'],
  ro: ['ro-RO', 'Bună ziua', 'Mulțumesc', 'Cât costă?', 'Nota, vă rog'],
  bg: ['bg-BG', 'Здравейте|zdravéite', 'Благодаря|blagodarià', 'Колко струва?|kolko struva', 'Сметката, моля|smétkata, mólia'],
  el: ['el-GR', 'Γεια σας|ia sas', 'Ευχαριστώ|efkharistó', 'Πόσο κάνει;|poso kani', 'Τον λογαριασμό, παρακαλώ|ton logariasmó, parakaló'],
  hr: ['hr-HR', 'Dobar dan', 'Hvala', 'Koliko košta?', 'Račun, molim'],
  bs: ['hr-HR', 'Dobar dan', 'Hvala', 'Koliko košta?', 'Račun, molim'],
  sr: ['sr-RS', 'Dobar dan', 'Hvala', 'Koliko košta?', 'Račun, molim'],
  sl: ['sl-SI', 'Dober dan', 'Hvala', 'Koliko stane?', 'Račun, prosim'],
  sq: ['sq-AL', 'Përshëndetje', 'Faleminderit', 'Sa kushton?', 'Llogarinë, ju lutem'],
  mk: ['mk-MK', 'Здраво|zdravo', 'Благодарам|blagódaram', 'Колку чини?|kolku txini', 'Сметката, ве молам|smétkata, ve molam'],
  et: ['et-EE', 'Tere', 'Aitäh', 'Kui palju see maksab?', 'Arve, palun'],
  lv: ['lv-LV', 'Sveiki', 'Paldies', 'Cik tas maksā?', 'Rēķinu, lūdzu'],
  lt: ['lt-LT', 'Laba diena', 'Ačiū', 'Kiek tai kainuoja?', 'Sąskaitą, prašau'],
  tr: ['tr-TR', 'Merhaba', 'Teşekkürler', 'Ne kadar?', 'Hesap, lütfen'],
  az: ['az-AZ', 'Salam', 'Təşəkkür edirəm', 'Neçəyədir?', 'Hesab, zəhmət olmasa'],
  ru: ['ru-RU', 'Здравствуйте|zdràstvuitie', 'Спасибо|spassiba', 'Сколько стоит?|skolko stòit', 'Счёт, пожалуйста|sxot, pajàlsta'],
  uk: ['uk-UA', 'Добрий день|dobri den', 'Дякую|diàkuiu', 'Скільки коштує?|skilki kòixtuie', 'Рахунок, будь ласка|rakhúnok, bud laska'],
  ka: ['ka-GE', 'გამარჯობა|gamàrjoba', 'მადლობა|màdloba', 'რა ღირს?|ra girs', 'ანგარიში, გთხოვთ|angàrixi, gtkhovt'],
  hy: ['hy-AM', 'Բարև|barev', 'Շնորհակալություն|xnorhakalutiún', 'Ի՞նչ արժե|intx arjé', 'Հաշիվը, խնդրում եմ|haixivə, khndrum em'],
  ar: ['ar-SA', 'مرحبا|màrhaba', 'شكرا|xúkran', 'بكم هذا؟|bikam hadha', 'الحساب من فضلك|al-hissab, min fàdlak'],
  ary: ['ar-MA', 'السلام عليكم|salam alàikum', 'شكرا|xúkran', 'بشحال؟|bixhal', 'الحساب عافاك|l-hsab, àfak'],
  he: ['he-IL', 'שלום|xalom', 'תודה|todà', 'כמה זה עולה?|kama ze olé', 'חשבון, בבקשה|heixbon, bevakaixà'],
  fa: ['fa-IR', 'سلام|salam', 'ممنون|mamnun', 'چنده؟|txandé', 'صورتحساب لطفا|surat-hessab, lotfan'],
  hi: ['hi-IN', 'नमस्ते|namasté', 'धन्यवाद|dhaniavad', 'कितने का है?|kitné ka hai', 'बिल दीजिए|bil dijié'],
  ne: ['ne-NP', 'नमस्ते|namasté', 'धन्यवाद|dhaniabad', 'कति हो?|kati ho', 'बिल दिनुस्|bil dinus'],
  bn: ['bn-BD', 'হ্যালো|hialo', 'ধন্যবাদ|dhonnobad', 'দাম কত?|dam kotó', 'বিলটা দিন|bilta din'],
  ur: ['ur-PK', 'السلام علیکم|assalam alàikum', 'شکریہ|xukrià', 'کتنے کا ہے؟|kitné ka hai', 'بل دے دیں|bil de den'],
  si: ['si-LK', 'ආයුබෝවන්|aiubówan', 'ස්තුතියි|stuti-i', 'කීයද?|ki-iada', 'බිල දෙන්න|bila denna'],
  th: ['th-TH', 'สวัสดี|sauat-dí', 'ขอบคุณ|khop khun', 'เท่าไหร่|thau rai', 'เช็คบิล|txek bin'],
  vi: ['vi-VN', 'Xin chào|sin txao', 'Cảm ơn|cam en', 'Bao nhiêu tiền?|bao niu tien', 'Tính tiền|tin tien'],
  id: ['id-ID', 'Halo', 'Terima kasih|terima cassi', 'Berapa harganya?|berapa harga-nia', 'Minta bon'],
  ms: ['ms-MY', 'Helo', 'Terima kasih|terima cassi', 'Berapa harganya?|berapa harga-nia', 'Minta bil'],
  tl: ['fil-PH', 'Kumusta', 'Salamat', 'Magkano ito?', 'Pa-bill po'],
  km: ['km-KH', 'សួស្តី|suos-dei', 'អរគុណ|or-kun', 'ថ្លៃប៉ុន្មាន?|tlai ponman', 'គិតលុយ|kit lui'],
  lo: ['lo-LA', 'ສະບາຍດີ|sabai-dí', 'ຂອບໃຈ|khop txai', 'ເທົ່າໃດ?|thau dai', 'ເຊັກບິນ|txek bin'],
  my: ['my-MM', 'မင်္ဂလာပါ|mingalaba', 'ကျေးဇူးတင်ပါတယ်|txezu tin ba de', 'ဘယ်လောက်လဲ|belau le'],
  zh: ['zh-CN', '你好|ni hao', '谢谢|xie xie', '多少钱？|duo xao txien', '买单|mai dan'],
  yue: ['zh-HK', '你好|nei hou', '唔該|m-goi', '幾多錢？|gei do txin', '埋單|mai dan'],
  ja: ['ja-JP', 'こんにちは|konnitxi wa', 'ありがとう|arigató', 'いくらですか？|ikura desu ka', 'お会計お願いします|o-kaikei onegai ximasu'],
  ko: ['ko-KR', '안녕하세요|annion haseio', '감사합니다|kamsa hamnida', '얼마예요?|olmà-eio', '계산해 주세요|kiesan he juseio'],
  mn: ['mn-MN', 'Сайн байна уу|sain baina uu', 'Баярлалаа|baiarla-la', 'Ямар үнэтэй вэ?|iàmar únetei ve'],
  uz: ['uz-UZ', 'Salom', 'Rahmat', 'Qancha turadi?'],
  sw: ['sw-KE', 'Jambo', 'Asante', 'Bei gani?', 'Bili, tafadhali'],
  am: ['am-ET', 'ሰላም|selam', 'አመሰግናለሁ|amesseguinàlehu', 'ስንት ነው?|sint no'],
  mg: ['mg-MG', 'Salama', 'Misaotra', 'Ohatrinona?'],
  mt: ['mt-MT', 'Bonġu', 'Grazzi', 'Kemm jiswa?', 'Il-kont, jekk jogħġbok']
};

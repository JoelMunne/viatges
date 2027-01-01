/* =================== CADA PAÍS, DES DE L'ITINERARI ===================
   La portada d'un país s'obre: la foto de la portada creix fins a ser la de dalt de la finestra i, a sota, en blanc, el que cal saber només d'aquell país (els mateixos ginys que al Resum, js/pais.js).
   Es pot tocar qualsevol cosa per veure'n el detall; en tancar el detall, es torna a la finestra */
var PA_F = null, PA_TORNA = null;   // PA_F: la finestra hi és · PA_TORNA: fins on s'havia baixat, mentre se'n mira un detall

/* la targeta del país, es miri des d'on es miri (la fan servir els clics de js/resum.js i js/targetes.js) */
function paisViu(){ return TAB === 'din' || !!PA_F || TJ_OB === 'pa'; }

var portadaPaisNua = portadaPais;
portadaPais = function(p, C){ return portadaPaisNua(p, C).replace(/<\/div>$/, '<button type="button" class="rv-pa-o" data-paisiti="' + p.cc + '" data-mv="pare" aria-haspopup="dialog" aria-label="Informació ' + esc(dePais(p.cc)) + ': visat, diners, seguretat, hora…"></button><span class="rv-pa-i" aria-hidden="true">' + ico('travel_explore') + 'Info del país' + CHEV + '</span></div>'); };

function cosPaisIti(){ if (!PI_M) return '<div class="pa-es" role="status"><i aria-hidden="true"></i><p>Obrint…</p></div>'; PA_QC = true; try { return cosPaisNet(); } finally { PA_QC = false; } }
function cosPaisNet(){ return PI_M ? tjPaisos(paisosViatge().filter(function(p){ return p.cc === RP_CC; })) : ''; }
function obrePaisIti(cc, y){ if (!paisosFora(paisosViatge()).some(function(p){ return p.cc === cc; })) return false; RP_CC = cc; TP.para = true; PA_TORNA = null; tancaInfo();
  obrirFull('Cada país', '<section id="pa_f">' + cosPaisIti() + '</section>', ''); PA_F = {}; $('.sheet').classList.add('pa-f'); vidaPaisIti(); if (y) $('.sheet').scrollTop = y;
  if (!PI_M) piCarrega().then(refaPaisIti, function(){ var e = $('#pa_f p'); if (e) e.textContent = 'No s’ha pogut baixar la informació dels països. Comprova la connexió.'; });
  if (passaport() !== 'ES' && !window.VISATS) posaScript('js/visats.js').then(refaPaisIti, function(){ }); return true; }
function refaPaisIti(){ var e = PA_F && $('#pa_f'); if (!e) return; e.innerHTML = cosPaisIti(); vidaPaisIti(); }
function vidaPaisIti(){ if (!PI_M) return; HM.k = ''; vidaFitxa(); vidaPais(); var t = $('.pa-f .tj-fl [aria-selected="true"]'); if (t) aLaVista(t);
  var P = llocsTemps(rutaIti()).filter(function(p){ return clauTemps(p) && !TEMPS[clauTemps(p)]; }), fi = function(){ TW_FET = true; if (PA_F) actualitzaTempsPais(); }; if (!P.length) { fi(); return; } TW_FET = false; Promise.all(P.map(function(p){ return solFer(p).catch(function(){ }); })).then(fi, fi); }

/* la foto de la portada creix fins a dalt de la finestra i, a sota, ja hi ha la targeta */
function creixPortada(b, obre){ var i = b.querySelector('img.hi'), r0 = i && i.getBoundingClientRect(); if (!i || !i.naturalWidth || QUIET || !i.animate || r0.bottom < 50 || r0.top > window.innerHeight - 30) return obre(); var src = i.currentSrc || i.src; if (!obre()) return false;
  var sh = $('.sheet.pa-f'), w = sh && sh.querySelector('.tj-fo'); if (!w) return true; sh.classList.add('creix'); $('#scrim').classList.add('creix'); var r1 = w.getBoundingClientRect(), v = document.createElement('img'); v.className = 'fo-vol pa-vol'; v.alt = ''; v.referrerPolicy = 'no-referrer'; v.src = src; document.body.appendChild(v);
  var q = function(r, o, c){ return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: c, opacity: o }; }, fi = function(){ v.remove(); if (sh.isConnected) sh.classList.remove('creix'); }, c1 = getComputedStyle(sh).borderRadius, A = v.animate([q(r0, 1, getComputedStyle(b).borderRadius), Object.assign(q(r1, 1, c1), { offset: .62 }), q(r1, 0, c1)], { duration: 560, easing: 'cubic-bezier(.3,.7,.25,1)', fill: 'both' });
  A.onfinish = A.oncancel = fi; setTimeout(fi, 900); return true; }

/* si les dades encara no hi són, s'esperen un moment: així s'obre ja plena. Si triguen, s'obre igualment i diu que s'estan carregant */
var PA_ESP = 0;
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-paisiti]'); if (!b || !D || PA_ESP) return; var obre = function(){ PA_ESP = 0; if (OBERT && !LAT || TAB !== 'iti' || !b.isConnected) return; creixPortada(b.parentNode, function(){ return obrePaisIti(b.dataset.paisiti); }); };
  if (PI_M) { obre(); return; } PA_ESP = 1; var fet = false, un = function(){ if (!fet) { fet = true; obre(); } }; piCarrega().then(un, un); setTimeout(un, 800); });
var posaPortadesPa = posaPortades; posaPortades = function(){ posaPortadesPa.apply(this, arguments); if (!PI_M && $('.rv-pa') && !(navigator.connection || {}).saveData) setTimeout(function(){ if (!PI_M) piCarrega().catch(function(){ }); }, 1500); };

/* un detall, i tornar-ne */
var obreTjPa = obreTj; obreTj = function(k){ var de = k === 'pa' && PA_F && $('.sheet.pa-f'), y = de && de.scrollTop; PA_F = null; var z = obreTjPa.apply(this, arguments); if (de) { PA_TORNA = { y: y }; $('.sheet').classList.add('pa-un'); var h = $('.sheet header h2'); if (h && h.firstChild) h.firstChild.textContent = nomPais(RP_CC) + ' '; var x = $('#xf'); if (x) { x.classList.add('pa-x'); x.innerHTML = ICO_ENRERE; x.setAttribute('aria-label', 'Tornar al país'); } } return z; };
var tancarPa = tancar; tancar = function(){ if (SALTA_TANCAR) return tancarPa.apply(this, arguments); var t = TJ_OB === 'pa' && PA_TORNA, v = window.event && window.event.target, va = v && v.closest && v.closest('[data-anarres],[data-anartab],[data-anar],[data-guiava]'); PA_F = PA_TORNA = null; tancarPa.apply(this, arguments); if (t && !va && !OBERT && TAB === 'iti') obrePaisIti(RP_CC, t.y); };
/* si arriba una dada nova mentre s'hi és (un altre passaport, un avís…) */
var refaResumPa = refaResum; refaResum = function(){ if (TAB === 'din') return refaResumPa.apply(this, arguments); if (PA_F) refaPaisIti(); else if (TJ_OB === 'pa') refaFitxaTj(); };

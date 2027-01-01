/* Pàgina d'un viatge: obrir-lo amb la contrasenya, compartir i mode creador. Els ajustos són a ajustos.js */
var ID = decodeURIComponent((location.hash || '').replace(/^#/, '')).toLowerCase();
window.addEventListener('hashchange', function(){ location.reload(); });
function plataformes(){ return (D && D.config && D.config.plataformes) || VW.PLATAFORMES; }
function enllac(){ return location.origin + location.pathname + '#' + ID; }
/* la foto de la capçalera: la que ha triat el propietari o, si no n'ha triat cap, la que surt sola del nom i dels llocs (portada.js).
   Aquest dispositiu recorda l'última, i així en tornar a obrir el viatge surt de seguida */
var PORT_K = '';
function llocsPortada(){ var V = {}, L = []; rutaIti().forEach(function(x){ if (x.t !== 'parada') return; var k = pla(x.c), l = V[k]; if (!l) { l = V[k] = { c: x.c, n: 0 }; var o = onEs(x.c); if (o) l.ll = [o.lat, o.lon]; L.push(l); } l.n += x.nits || 0; });
  return L.some(function(l){ return l.n; }) ? L.filter(function(l){ return l.n; }).sort(function(a, b){ return b.n - a.n; }) : L; }   // un lloc de pas només compta si no n'hi ha cap on us quedeu
function posaPortada(c){ VW.portada.posa($('#topf'), c, $('#topc')); }
function posaFoto(){
  var s = VW.sessio(ID) || {}; if (!D) { if (s.port) posaPortada(s.port); return; }
  var c = D.config || {}, L = c.portada ? null : llocsPortada(), k = JSON.stringify([c.portada || '', c.nom, c.inici, L]); if (k === PORT_K) return; PORT_K = k;
  if (s.port && !$('#topf').firstChild) posaPortada(s.port);
  (c.portada ? VW.portada.deId(c.portada) : VW.portada.auto(c.nom, L, c.inici)).then(function(x){ if (PORT_K !== k) return; posaPortada(x); if (VW.sessio(ID)) VW.retocar(ID, { port: x }); })
    .catch(function(){ if (PORT_K !== k) return; PORT_K = ''; if (!$('#topf').firstChild) posaPortada({ id: VW.portada.tema(c.nom, c.inici) }); }); }
/* abans d'entrar només se'n sap el nom: la foto surt del nom, si no és que el propietari n'ha triat una */
function posaFotoPub(pub){ if ((VW.sessio(ID) || {}).port || D) return; var va = function(c){ if (!D) posaPortada(c); }; (pub && pub.foto && pub.foto !== 'platja' ? VW.portada.deId(pub.foto) : VW.portada.auto(pub && pub.nom || '', [], pub && pub.inici)).then(va, function(){ va({ id: 'cala' }); }); }
var pintar0 = pintar; pintar = function(){ document.body.classList.remove('obrint'); pintar0.apply(this, arguments); posaFoto(); };
function extraSessio(c){ return { inici: c.inici || '', final: c.final || '' }; }

function iniciar(){
  /* si aquest dispositiu ja recorda el viatge, la capçalera surt de seguida al seu lloc, amb el nom i la foto; si no, la pantalla d'entrada */
  var ses = VW.sessio(ID), dins = VW.ID.test(ID) && (ses || VW.sessioTmp(ID)); document.body.classList.toggle('obrint', !!dins); document.body.classList.toggle('tancat', !dins);
  if (!VW.ID.test(ID)) { posaPortada({ id: 'cala' }); $('#main').innerHTML = entrada('noexist', 'Aquest enllaç no és correcte', '', '<p>Demana a qui ha creat el viatge que te’l torni a passar.</p><a class="btn pri" href="./">Anar a l’inici</a>'); return; }
  $('#nom').textContent = (ses || {}).nom || 'Viatge';
  if (ses) { posaFoto(); capRecordat(ses); }
  var perdut = false; try { perdut = sessionStorage.getItem('vw-recuperar') === ID; sessionStorage.removeItem('vw-recuperar'); } catch (e) { }
  VW.obrirSessio(ID).then(function(v){ if (v) entrar(v); else { pantallaClau(); if (perdut) recuperarAcces(); } })
    .catch(function(e){ $('#main').innerHTML = '<div class="empty"><span>' + esc(e.message) + '</span><button class="btn pri" type="button" id="torna">Tornar-ho a provar</button></div>'; $('#torna').onclick = function(){ location.reload(); }; });
}
/* mentre s'obre, les dates i el que falta ja surten a la capçalera (les recorda aquest dispositiu): així no fa cap salt quan arriben les dades */
function capRecordat(ses){ if (D || !ses.inici || !ses.final) return; D = { config: { nom: ses.nom, inici: ses.inici, final: ses.final, membres: [], opcions: {} }, transports: [], allotjaments: [], activitats: [], despeses: [], notes: [], llocs: {} };
  try { pintarCap(); $('#meta').lastElementChild.remove(); } catch (e) { } D = null; }
/* la pantalla d'entrada: la foto a tota la pantalla; a sobre, el nom, les dates i el que falta, i a baix el requadre on s'escriu */
function entrada(id, nom, dat, cos){ var f = id === 'fclau' || id === 'fnova' ? 'form' : 'div'; return '<' + f + ' class="clau" id="' + id + '"><div class="ctit" id="ctit"><h2>' + VW.titol(nom) + '</h2><div class="cdat" id="cdat">' + dat + '</div></div><div class="clau-c">' + cos + '</div></' + f + '>'; }
function datesPub(p){ var i = dn(p && p.inici), f = dn(p && p.final); if (i == null || f == null) return ''; var a = dn(SV.avui()), n = i - a, cu = function(x){ var d = dd(x); return d.getUTCDate() + '\u00a0' + MO[d.getUTCMonth()]; };
  return '<span>' + cu(i) + (f > i ? ' – ' + cu(f) : '') + ' ' + dd(f).getUTCFullYear() + '</span>' + (a > f ? '' : '<span>' + (n > 0 ? '<b>' + n + '</b> ' + (n === 1 ? 'dia' : 'dies') + ' per marxar' : 'Dia <b>' + (1 - n) + '</b> de ' + (f - i + 1)) + '</span>'); }
/* el nom surt quan se sap (mentrestant, res: el de l'enllaç no fa bonic); si no es pot saber, el de l'enllaç */
function ensenyaNom(){ var t = $('#ctit'); if (!t) return; var h = t.querySelector('h2'); if (!h.textContent) h.innerHTML = VW.titol(ID); t.classList.remove('espera'); }
function posaPub(pub){ posaFotoPub(pub); if (!pub || !pub.nom) { ensenyaNom(); return; } $('#nom').textContent = pub.nom; document.title = pub.nom; if ($('#ctit')) { $('#ctit h2').innerHTML = VW.titol(pub.nom); $('#cdat').innerHTML = datesPub(pub); ensenyaNom(); } }
function campClau(id, nom, auto, extra){ return '<label class="f"><span>' + nom + '</span><span class="pw"><input id="' + id + '" type="password" autocomplete="' + auto + '" ' + (extra || '') + ' required><button type="button" data-ull="' + id + '">Mostrar</button></span></label>'; }
function recordaClau(id){ return '<label class="opc"><input type="checkbox" id="' + id + '" checked><span><b>Recorda-la en aquest dispositiu</b></span></label>'; }
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-ull]'); if (!b) return; var i = document.getElementById(b.dataset.ull), v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Amagar' : 'Mostrar'; i.focus(); });
/* de la pantalla d'entrada al viatge: la foto es fa petita fins a quedar com a capçalera */
function ambEfecte(fn){ if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) { fn(); return; } return document.startViewTransition(fn).updateCallbackDone; }
function entrar(v){
  VIATGE = v; document.body.classList.remove('tancat', 'obrint');
  try { CREADOR = sessionStorage.getItem('vw-creador-' + ID) === '1' && !!VW.tokenGoogle(); } catch (e) { }
  var c = (v.estat.config || {});
  /* des del missatge que recorda un pagament s'obre directament «Qui deu a qui» (només aquest cop: en recarregar, torna a obrir-se com sempre) */
  var deu = !D && /[?&]deutes\b/.test(location.search); if (deu) { VISTA_M = 'deutes'; try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { } }
  var primerAcces = !D; D = SV.copia(v.estat);
  if (primerAcces) { TAB = deu ? 'desp' : enViatge() != null ? 'iti' : pestInicial(); marcaPest(); }
  if (VW.sessio(ID)) VW.recordar(ID, v.auth, v.dekB64, c.nom, extraSessio(c));
  VER = JSON.stringify(D); pintar(); v.publicar(); assegurarCustodia();
  // obert amb la còpia local: es mira de seguida si hi ha res de nou al servidor
  if (v.deCache) { v.deCache = false; v.carregar().then(function(canvi){ if (!canvi || VIATGE !== v) return; D = SV.copia(v.estat); VER = JSON.stringify(D); if (!OBERT) { var y = window.scrollY; pintar(); window.scrollTo(0, y); } })
    .catch(function(e){ if (/incorrecta|No existeix/.test(e.message)) { VW.oblidar(ID); location.reload(); } }); }
  $('#sync') && ($('#sync').textContent = (window.innerWidth < 1025 ? '↻ ' : 'Al dia ') + new Date().toLocaleTimeString('ca', { hour: '2-digit', minute: '2-digit' }));
}
function pantallaClau(){
  document.body.classList.remove('obrint'); document.body.classList.add('tancat');
  var nom = (VW.sessio(ID) || {}).nom || ''; $('#main').innerHTML = entrada('fclau', nom, '', '<input type="text" name="username" value="' + esc(ID) + '" autocomplete="username" hidden>' + campClau('k_pass', 'Contrasenya', 'current-password', 'placeholder="La que t’han passat"') + recordaClau('k_rec') +
    '<div class="err" id="kerr" role="alert"></div><button class="btn pri" id="k_ok" type="submit">Obrir el viatge</button><button class="linkbtn perdut" type="button" id="k_perdut">He perdut la contrasenya</button>');
  if (!nom) $('#ctit').classList.add('espera'); $('#k_perdut').onclick = recuperarAcces;
  if (!matchMedia('(pointer:coarse)').matches) $('#k_pass').focus();   // al mòbil, el teclat no ha de tapar la foto fins que es toqui el camp
  VW.infoPublica(ID).then(posaPub)
    .catch(function(e){ posaFotoPub(null); ensenyaNom(); if (/No existeix/.test(e.message) && $('#fclau')) $('#main').innerHTML = entrada('noexist', 'No trobem aquest viatge', '', '<p>Potser l’han eliminat o l’enllaç està mal copiat. Demana’l un altre cop a qui te l’ha passat.</p><a class="btn pri" href="./">Anar a l’inici</a>'); });
  $('#fclau').onsubmit = function(ev){ ev.preventDefault(); var b = $('#k_ok'), p = $('#k_pass').value; if (!p) return;
    b.disabled = true; b.textContent = 'Obrint…'; $('#kerr').textContent = '';
    VW.obrir(ID, p).then(function(v){ if ($('#k_rec').checked) VW.recordar(ID, v.auth, v.dekB64, (v.estat.config || {}).nom, extraSessio(v.estat.config || {})); else VW.temporal(ID, v.auth, v.dekB64); $('#k_pass').blur(); return ambEfecte(function(){ entrar(v); }); })
      .catch(function(e){ if (!$('#kerr')) return; $('#kerr').textContent = e.message; b.disabled = false; b.textContent = 'Obrir el viatge'; var c = $('#fclau .clau-c'); c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); $('#k_pass').select(); }); };
}

/* ---------- contrasenya perduda: el propietari en posa una de nova amb Google ---------- */
function recuperarAcces(){
  var nom = ($('#ctit h2') && $('#ctit h2').textContent) || ID, dat = ($('#cdat') && $('#cdat').innerHTML) || '';
  document.body.classList.remove('obrint'); document.body.classList.add('tancat');
  $('#main').innerHTML = entrada('frec', nom, dat, '<div class="dev"><span class="dev-i">' + ICO_PROP + '</span><div class="dev-t"><b>Només el propietari pot posar-ne una de nova</b><small>Si el vas crear tu, entra amb el teu compte de Google. Si no, demana la contrasenya a qui el va crear.</small></div></div>' +
    '<div class="gbtn" id="r_g"><span class="hint">Carregant Google…</span></div>' +
    '<div class="err" id="r_err" role="alert"></div><button class="linkbtn perdut" type="button" id="r_tornar">Tornar a escriure la contrasenya</button>');
  $('#r_tornar').onclick = pantallaClau;
  VW.infoPublica(ID).then(function(pub){ if (!pub || !pub.nom || !$('#frec')) return; nom = pub.nom; dat = datesPub(pub); posaPub(pub); }).catch(function(){});
  var boto = function(){ VW.botoGoogle($('#r_g'), function(token, correu){
      $('#r_err').textContent = ''; $('#r_g').innerHTML = '<span class="hint">Comprovant ' + esc(correu) + '…</span>';
      VW.post('recuperar', { id: ID, google: token }).then(function(){ novaContrasenya(nom, dat, correu); })
        .catch(function(e){ VW.sortirGoogle(); $('#r_err').textContent = /no té activada/.test(e.message) && !/encara no té/.test(e.message) ?
          'Aquest viatge encara no té guardada la clau per recuperar-lo (es guarda sola el primer cop que el propietari entra als ajustos amb Google). Sense la contrasenya no es pot obrir.' : e.message;
          $('#r_g').innerHTML = ''; boto(); }); })
    .catch(function(e){ $('#r_g').innerHTML = ''; $('#r_err').textContent = e.message; }); };
  boto();
}
function novaContrasenya(nom, dat, correu){
  $('#main').innerHTML = entrada('fnova', nom, dat, '<p>Has entrat com a <b>' + esc(correu) + '</b>. L’antiga deixarà de funcionar: passa la nova al grup.</p>' +
    '<input type="text" name="username" value="' + esc(ID) + '" autocomplete="username" hidden>' + campClau('r_p1', 'Contrasenya nova', 'new-password', 'minlength="4"') +
    '<label class="f"><span>Repeteix-la</span><input id="r_p2" type="password" autocomplete="new-password" required></label>' + recordaClau('r_rec') +
    '<div class="err" id="r_err" role="alert"></div><button class="btn pri" id="r_ok" type="submit">Desar i entrar</button>');
  $('#r_p1').focus();
  $('#fnova').onsubmit = function(ev){ ev.preventDefault(); var a = $('#r_p1').value, b = $('#r_ok');
    if (a.length < 4) { $('#r_err').textContent = 'La contrasenya ha de tenir almenys 4 caràcters.'; return; }
    if (a !== $('#r_p2').value) { $('#r_err').textContent = 'Les dues contrasenyes no coincideixen.'; return; }
    b.disabled = true; b.textContent = 'Desant…'; $('#r_err').textContent = '';
    VW.restablir(ID, a, VW.tokenGoogle()).then(function(v){ var c = v.estat.config || {};
      if ($('#r_rec').checked) VW.recordar(ID, v.auth, v.dekB64, c.nom, extraSessio(c)); else VW.temporal(ID, v.auth, v.dekB64);
      try { sessionStorage.setItem('vw-creador-' + ID, '1'); } catch (e) { }
      return Promise.resolve(ambEfecte(function(){ entrar(v); })).then(function(){ toast('Contrasenya nova desada. Passa-la al grup.'); }); })
      .catch(function(e){ b.disabled = false; b.textContent = 'Desar i entrar'; $('#r_err').textContent = e.message;
        if (/sessió de Google/.test(e.message)) { VW.sortirGoogle(); recuperarAcces(); } }); };
}
/* el propietari, mentre és dins, deixa la clau guardada perquè la recuperació sempre funcioni */
var custodiaFeta = false;
function assegurarCustodia(){ if (!CREADOR || !VIATGE || custodiaFeta || !VW.tokenGoogle()) return;
  custodiaFeta = true; VIATGE.custodia(true).catch(function(){ custodiaFeta = false; }); }

/* ---------- opcions del viatge ---------- */
var OPC_DEF = { calComprovant: false, mitjana: true, nomesCreador: false, moneda: '€', pestanya: 'mapa' };
/* per quina pestanya s'obre: la que hagi triat el propietari o, si no, el mapa. («pestanya: cal» es posava sol en crear el viatge: no vol dir que ningú l'hagi triat) */
/* s'obre per l'última pestanya que es va fer servir en aquest aparell. A Viatge s'hi entra sempre per l'itinerari (i el primer cop, també) */
function pestInicial(){ var t = memo('tab'); return ['desp', 'din', 'notes'].indexOf(t) >= 0 ? t : 'iti'; }
function opc(k){ var o = (D && D.config && D.config.opcions) || {}; return k === 'moneda' ? MDA.simbol(o.moneda) : k in o ? o[k] : OPC_DEF[k]; }   // de la moneda, el símbol (el codi és monedaBase)
function potEditar(){ return CREADOR || !opc('nomesCreador'); }

/* ---------- compartir ----------
   Al mòbil i a la tauleta s'obre el menú de compartir del mateix aparell (WhatsApp, Instagram, AirDrop, copiar…). A l'ordinador, un de propi */
function compNatiu(){ return !!navigator.share && (window.innerWidth < 1025 || matchMedia('(pointer:coarse)').matches); }
/* on es pot enviar: [classe, icona, nom, adreça] */
function compOn(u, nom){ var t = encodeURIComponent(nom + ' ' + u); return [['w', 'chat', 'WhatsApp', (window.innerWidth < 1025 ? 'https://wa.me/?text=' : 'https://web.whatsapp.com/send?text=') + t], ['t', 'send', 'Telegram', 'https://t.me/share/url?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(nom)],
  ['c', 'mail', 'Correu', 'mailto:?subject=' + encodeURIComponent(nom) + '&body=' + encodeURIComponent('Aquí hi ha tot el viatge: ' + u + '\n\nLa contrasenya te la passo a part.')]]; }
/* als ajustos (els del propietari i els de tothom). Amb el menú de l'aparell, una sola fila que l'obre; si no, l'enllaç per copiar i on es pot enviar, sense cap menú pel mig */
function blocCompartir(){ var u = enllac(), cap = '<i class="cmp-i" aria-hidden="true">' + ico('link') + '</i><span class="cmp-t"><b>Compartir el viatge</b><small>Per obrir-lo cal la contrasenya</small></span>';
  if (compNatiu()) return '<button type="button" class="cmp cmp-1" data-cf="comp">' + cap + '<span class="cmp-e">' + ICO_ENVIA + '</span></button>';
  return '<div class="cmp" role="group" aria-label="Compartir el viatge"><div class="cmp-1">' + cap + '</div><div class="mc-u"><span>' + esc(u.replace(/^https?:\/\//, '')) + '</span><button type="button" class="btn pri mc-k" data-cmpk>' + ico('content_copy') + '<span>Copiar</span></button></div><div class="cmp-l">' +
    compOn(u, (D.config || {}).nom || 'Viatge').map(function(x){ return '<a class="mc-' + x[0] + '" href="' + esc(x[3]) + '"' + (x[0] === 'c' ? '' : ' target="_blank" rel="noopener noreferrer"') + '><i aria-hidden="true">' + ico(x[1]) + '</i>' + x[2] + '</a>'; }).join('') + '</div></div>'; }
/* tot el viatge en un Excel (abans, al Resum) */
function blocExcel(){ return hiHaExcel() ? '<button type="button" class="cmp cmp-1 cmp-x" data-xlsx="1"><i class="cmp-i" aria-hidden="true">' + ICO_TAULA + '</i><span class="cmp-t"><b>Descarregar en Excel</b><small>Itinerari, despeses i comptes</small></span><span class="cmp-e">' + ICO_XLS + '</span></button>' : ''; }
var ICO_TAULA = '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.500" y="4.500" width="17" height="15" rx="3"/><path d="M3.500 9.700h17M3.500 14.600h17M9.500 9.700v9.800"/></svg>';
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-cmpk]'); if (!b) return; var u = enllac(), s = b.querySelector('span'), no = function(){ mostrarEnllac(u); }; if (!navigator.clipboard) { no(); return; }
  navigator.clipboard.writeText(u).then(function(){ b.classList.add('fet'); s.textContent = 'Copiat'; setTimeout(function(){ b.classList.remove('fet'); s.textContent = 'Copiar'; }, 1800); }, no); });
function compartir(){
  var u = enllac(), nom = (D.config || {}).nom || 'Viatge', propi = function(){ menuCompartir(u, nom); };
  if (compNatiu()) { navigator.share({ title: nom, text: nom, url: u }).catch(function(e){ if (e && e.name !== 'AbortError') propi(); }); return; }
  propi(); }
function menuCompartir(u, nom){ var ja = $('#mcomp'); if (ja) { ja._tanca(); return; } var bt = $('#share').offsetParent ? $('#share') : $('#gear'), L = compOn(u, nom);
  var m = document.createElement('div'); m.id = 'mcomp'; m.className = 'mcomp'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Compartir el viatge');
  m.innerHTML = '<b class="mc-t">Compartir el viatge</b><div class="mc-l">' + L.map(function(x){ return '<a class="mc-' + x[0] + '" href="' + esc(x[3]) + '"' + (x[0] === 'c' ? '' : ' target="_blank" rel="noopener noreferrer"') + '><i>' + ico(x[1]) + '</i>' + x[2] + '</a>'; }).join('') +
    (navigator.share ? '<button type="button" class="mc-m"><i>' + ico('more_horiz') + '</i>Més</button>' : '') + '</div><div class="mc-u"><span>' + esc(u.replace(/^https?:\/\//, '')) + '</span><button type="button" class="btn pri mc-k">' + ico('content_copy') + '<span>Copiar</span></button></div><small>Per obrir-lo cal la contrasenya del viatge.</small>';
  document.body.appendChild(m); var r = bt.getBoundingClientRect(); m.style.top = Math.round(r.bottom + 10) + 'px'; m.style.right = Math.max(12, Math.min(Math.round(innerWidth - r.right), innerWidth - m.offsetWidth - 12)) + 'px'; bt.setAttribute('aria-expanded', 'true');
  var fora = function(e){ if (!m.contains(e.target) && !bt.contains(e.target)) tanca(); }, tecla = function(e){ if (e.key === 'Escape') { e.stopPropagation(); tanca(); bt.focus(); } };
  var tanca = m._tanca = function(){ m.remove(); bt.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', fora, true); document.removeEventListener('keydown', tecla, true); window.removeEventListener('resize', tanca); };
  document.addEventListener('pointerdown', fora, true); document.addEventListener('keydown', tecla, true); window.addEventListener('resize', tanca);
  m.querySelector('.mc-l').addEventListener('click', function(e){ if (e.target.closest('a')) setTimeout(tanca, 60); });
  if (m.querySelector('.mc-m')) m.querySelector('.mc-m').onclick = function(){ tanca(); navigator.share({ title: nom, text: nom, url: u }).catch(function(){}); };
  m.querySelector('.mc-k').onclick = function(){ var b = this, fet = function(){ b.classList.add('fet'); b.querySelector('span').textContent = 'Copiat'; setTimeout(function(){ if (m.isConnected) tanca(); }, 1100); }, no = function(){ tanca(); mostrarEnllac(u); }; if (navigator.clipboard) navigator.clipboard.writeText(u).then(fet, no); else no(); };
  m.querySelector('a').focus({ preventScroll: true }); }
function mostrarEnllac(u){ confirmar('Enllaç del viatge: ' + u, 'D’acord', function(){}); var b = $$('.sheet.conf .btn.sec').pop(); if (b) b.remove(); }   // només es mostra: no hi ha res a cancel·lar

/* ---------- mode creador: desfer pagaments ---------- */
function menuDesfer(t){
  var p = t.dataset.desfer.split('|'), comp = t.dataset.comp, nom = t.dataset.nom || 'Comprovant';
  var qui = p[2] && p[2][0] === 'c' ? 'aquest moviment de diners' : p[3] === '*' ? 'el pagament de la reserva' : p[3] === '~' ? 'la diferència entre reserves' : 'el pagament ' + deN(p[3]);
  var d = document.createElement('div'); d.className = 'scrim'; d.style.zIndex = 70;
  d.innerHTML = '<div class="sheet conf" role="dialog" aria-modal="true"><p>' + esc(qui.charAt(0).toUpperCase() + qui.slice(1)) + '</p><p class="hint" style="margin:8px 22px 0">Com a propietari del viatge, el pots desfer: tornarà a quedar pendent.</p>' +
    '<div class="foot"><span class="sp"></span>' + (comp ? '<button class="btn sec" data-a="v">Comprovant</button>' : '') + '<button class="btn del" data-a="d">Desfer-lo</button></div></div>';
  document.body.appendChild(d);
  d.addEventListener('click', function(e){ if (e.target === d) d.remove(); var a = e.target.closest('[data-a]'); if (!a) return; d.remove();
    if (a.dataset.a === 'v') veureFitxer(comp, nom);
    else confirmar('Segur que vols desfer ' + qui + '? Tornarà a quedar pendent.', 'Desfer', function(){
      var y = window.scrollY; guardant(true);
      call('webDesfer', { k: p[0], id: p[1], ri: +p[2], qui: p[3], mov: p[2][0] === 'c' ? p[2].split('~').pop() : '' }).then(function(dd){ D = dd; VER = JSON.stringify(dd); guardant(false); pintar(); window.scrollTo(0, y); toast('Pagament desfet'); })
        .catch(function(e){ treuPantalla(false); pastillaDesant(false); toast(e.message); }); }); });
}

/* ---------- aquest dispositiu ---------- */
var ICO_CLAU = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="10.5" width="18" height="11" rx="2.5"/><path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5"/><circle cx="12" cy="16" r="1.4" fill="currentColor"/></svg>';
var ICO_PAPERERA = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.5A2 2 0 0 0 9 21.4h6a2 2 0 0 0 2-1.9L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/></svg>';
var ICO_PROP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/></svg>';
function blocDispositiu(){ var rec = !!VW.sessio(ID);
  return '<div class="dev"><span class="dev-i">' + ICO_CLAU + '</span><div class="dev-t"><b>' + (rec ? 'Aquest dispositiu recorda la contrasenya' : 'Aquest dispositiu no ha guardat la contrasenya') + '</b>' +
    '<small>' + (rec ? 'Per això el viatge s’obre directament. Si tanques la sessió, la propera vegada et demanarà la contrasenya.' : 'Si surts del viatge, per tornar-hi hauràs d’escriure la contrasenya.') + '</small></div>' +
    '<button class="btn sec" type="button" id="c_oblida">' + (rec ? 'Tancar la sessió' : 'Sortir del viatge') + '</button></div>'; }
function tancarSessio(){ var rec = !!VW.sessio(ID);
  confirmar(rec ? 'Tancar la sessió en aquest dispositiu? Per tornar a obrir el viatge caldrà escriure la contrasenya.' : 'Sortir del viatge? Per tornar-hi caldrà escriure la contrasenya.', rec ? 'Tancar la sessió' : 'Sortir',
    function(){ VW.oblidar(ID); try { sessionStorage.removeItem('vw-creador-' + ID); } catch (e) { } location.reload(); }); }

/* ---------- configuració ---------- */
/* amb algun pagament ja marcat, només el propietari pot eliminar (o cancel·lar) una reserva o una despesa. Si qui ho toca no ho és, se li demana que hi entri; després, continua on era */
function demanaProp(k, o, que, seguent){ var P = !CREADOR && SV.pagats(k, o); if (!P) return false;
  demanarCreador(seguent, { tit: que, txt: (P.length === 1 ? esc(P[0]) + ' ja ha pagat' : 'Ja han pagat ' + P.length + ' persones') + (que === 'Eliminar' ? ', i si s’elimina es perden els pagaments.' : ', i cancel·lar-la canvia el que deu cadascú.') }); return true; }
/* el que només fa el propietari encara que no hi hagi cap pagament (treure notes): el botó surt a tothom i, a qui no ho és, li demana que hi entri. Després, continua */
function nomesPropietari(que, seguent){ if (CREADOR) return false; demanarCreador(seguent, { tit: que, txt: 'Així ningú n’esborra cap per error.' }); return true; }
function botoElimina(id, k, o){ var P = !CREADOR && SV.pagats(k, o); return '<button class="btn del' + (P ? ' amb-clau" title="Només el propietari: ja hi ha pagaments fets' : '') + '" id="' + id + '">' + (P ? ICO_CADENAT : ICO_PAPERERA) + 'Eliminar</button>'; }
var ICO_CADENAT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/></svg>';
/* la configuració només s'obre amb el compte de Google del propietari del viatge */
function demanarCreador(seguent, motiu){
  OBERT = true;
  $('#modal').innerHTML = '<div class="scrim" id="scrim"><div class="sheet mini" role="dialog" aria-modal="true" aria-label="' + (motiu ? esc(motiu.tit) : 'Ajustos del viatge') + '"><header><h2>' + (motiu ? esc(motiu.tit) : 'Ajustos') + '</h2><button class="x" id="xf" aria-label="Tancar">✕</button></header>' +
    (motiu ? '' : '<section class="cmp-s">' + blocCompartir() + blocExcel() + '</section>') +
    '<section><div class="dev"><span class="dev-i">' + ICO_PROP + '</span><div class="dev-t"><b>' + (motiu ? 'Només ho pot fer el propietari' : 'Ets el propietari del viatge?') + '</b><small>' + (motiu ? motiu.txt + ' Si ets tu, entra amb el compte de Google amb què es va crear el viatge.' : 'Per canviar el nom, les dates, la gent, la foto o les opcions, entra amb el compte de Google amb què es va crear.') + '</small>' +
    '<div class="gbtn" id="gbtn"><span class="hint">Carregant Google…</span></div><div class="err" id="err" role="alert"></div></div></div></section>' +
    (motiu ? '' : '<section>' + blocDispositiu() + '</section>') + '</div></div>';
  $('#xf').onclick = tancar;
  $('#scrim').addEventListener('click', function(e){ if (e.target.id === 'scrim') demanaTancar(); });
  if ($('#c_oblida')) $('#c_oblida').onclick = tancarSessio;
  var boto = function(){ VW.botoGoogle($('#gbtn'), function(token, correu){
      $('#err').textContent = ''; $('#gbtn').innerHTML = '<span class="hint">Comprovant ' + esc(correu) + '…</span>';
      VW.post('creador', { id: ID, auth: VIATGE.auth, google: token }).then(function(){
        CREADOR = true; try { sessionStorage.setItem('vw-creador-' + ID, '1'); } catch (e) { } pintar(); assegurarCustodia(); seguent(); })
        .catch(function(e){ VW.sortirGoogle(); $('#err').textContent = e.message; boto(); }); })
    .catch(function(e){ $('#gbtn').innerHTML = ''; $('#err').textContent = e.message; }); };
  boto();
}
/* la tria de la foto: l'automàtica, les dels llocs del viatge i les de sempre */
function fotosPortada(){ var g = $('#fd_fotos'), L = llocsPortada(), nom = (D.config || {}).nom, port = (D.config || {}).portada || '', A = null, T = [], troba = function(){ return port ? T.filter(function(x){ return x.q === port; })[0] || (/^q/.test(port) ? null : { id: port }) : A; };
  var mini = function(x){ return VW.portada.pera(x, 330, 88).u; }, nomDe = function(id){ if (!id) return 'Automàtica'; var t = T.filter(function(x){ return x.q === id; })[0]; return t ? t.c : /^q/.test(id) ? 'Un lloc' : VW.foto(id).nom; };
  var tile = function(id, u, t, auto){ return '<button type="button" class="fth' + (auto ? ' au' : '') + '" role="radio" aria-checked="' + (id === port) + '" data-port="' + esc(id) + '"' + (u ? ' style="background-image:url(&quot;' + esc(u) + '&quot;)"' : '') + '><span>' + (auto ? ICO_IA : '') + esc(t) + '</span></button>'; };
  var pinta = function(){ if (!g.isConnected) return; g.innerHTML = tile('', A && mini(A), 'Automàtica', 1) + T.map(function(x){ return tile(x.q, mini(x), x.c); }).join('') + VW.FOTOS.map(function(f){ return tile(f.id, VW.fotoUrl(f.id, 400), f.nom); }).join(''); resum(); };
  var resum = function(){ if (!$('#fd_nom')) return; $('#fd_nom').textContent = nomDe(port); var c = troba(); if (c) $('#fd_mini').style.backgroundImage = 'url("' + mini(c) + '")'; };
  var posa = function(id){ port = id; $$('[data-port]', g).forEach(function(x){ x.setAttribute('aria-checked', x.dataset.port === id); }); resum(); var c = troba(); if (c) posaPortada(c); };
  g.onclick = function(e){ var b = e.target.closest('[data-port]'), vell = port; if (!b || b.dataset.port === port) return; posa(b.dataset.port); cfgDesa({ portada: port }, 'Foto canviada').catch(function(x){ posa(vell); cfgErr(x.message, g.closest('.cf-g')); }); };
  pinta(); VW.portada.auto(nom, L, (D.config || {}).inici).then(function(x){ A = x; pinta(); }, function(){});
  VW.portada.totes(nom, L).then(function(x){ T = x; pinta(); }, function(){}); }
/* eliminar tot el viatge: cal escriure el seu nom per confirmar-ho */
function eliminarViatge(){
  var d = document.createElement('div'); d.className = 'scrim'; d.style.zIndex = 70;
  d.innerHTML = '<form class="sheet conf" role="alertdialog" aria-modal="true"><p>Eliminar el viatge</p><p class="hint" style="margin:8px 22px 0">S’esborrarà per a tothom amb totes les reserves, arxius i comprovants. Per confirmar-ho, escriu <b>' + esc(ID) + '</b>.</p>' +
    '<div style="padding:12px 22px 0"><input class="cin" id="el_id" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Nom del viatge"></div><div class="err" id="el_err" role="alert"></div>' +
    '<div class="foot"><span class="sp"></span><button class="btn sec" type="button" data-x>Cancel·lar</button><button class="btn del" type="submit" id="el_ok" disabled>Eliminar-lo per sempre</button></div></form>';
  document.body.appendChild(d); var f = d.querySelector('form'), inp = d.querySelector('#el_id'), ok = d.querySelector('#el_ok'); inp.focus({ preventScroll: true });
  inp.oninput = function(){ ok.disabled = inp.value.trim().toLowerCase() !== ID; };
  d.querySelector('[data-x]').onclick = function(){ d.remove(); };
  d.addEventListener('click', function(e){ if (e.target === d) d.remove(); });
  f.onsubmit = function(ev){ ev.preventDefault(); if (ok.disabled) return; ok.disabled = true; ok.textContent = 'Eliminant…';
    VIATGE.eliminar().then(function(){ d.remove(); tancar(); VIATGE = null; D = null; document.body.classList.add('tancat');
        $('#nom').textContent = 'Viatge eliminat'; $('#meta') && ($('#meta').textContent = '');
        $('#main').innerHTML = entrada('noexist', 'Viatge eliminat', '', '<p>S’ha eliminat per a tothom.</p><a class="btn pri" href="./">Anar a l’inici</a>'); })
      .catch(function(e){ d.querySelector('#el_err').textContent = e.message; ok.disabled = false; ok.textContent = 'Eliminar-lo per sempre'; }); };
}


$('#share').onclick = compartir;
/* s'obre quan ja s'han carregat tots els scripts (extres.js inclòs): si no, el viatge desat al dispositiu es pintava abans d'hora */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
/* des dels ajustos (al mòbil, la capçalera porta la lupa i els documents) */
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-cf="comp"]'); if (!b) return; e.stopPropagation(); e.preventDefault(); tancar(); compartir(); }, true);

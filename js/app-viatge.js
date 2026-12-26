/* Pàgina d'un viatge: obrir-lo amb la contrasenya, configuració, compartir i mode creador. */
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
var pintar0 = pintar; pintar = function(){ document.body.classList.remove('obrint'); pintar0.apply(this, arguments); if (!CFG) posaFoto(); };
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
  if (!D) { TAB = deu ? 'desp' : pestInicial(); $$('.tabs button').forEach(function(x){ x.setAttribute('aria-selected', x.dataset.tab === TAB); }); }
  if (VW.sessio(ID)) VW.recordar(ID, v.auth, v.dekB64, c.nom, extraSessio(c));
  D = SV.copia(v.estat); VER = JSON.stringify(D); pintar(); v.publicar(); assegurarCustodia();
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
          'Aquest viatge encara no té guardada la clau per recuperar-lo (es guarda sola el primer cop que el propietari entra a Configuració amb Google). Sense la contrasenya no es pot obrir.' : e.message;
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
/* s'obre per l'última pestanya que es va fer servir en aquest aparell; el primer cop, pel mapa */
function pestInicial(){ var t = memo('tab'); return ['cal', 'mapa', 'iti', 'desp', 'din', 'notes'].indexOf(t) >= 0 ? t : 'mapa'; }
function opc(k){ var o = (D && D.config && D.config.opcions) || {}; return k === 'moneda' ? MDA.simbol(o.moneda) : k in o ? o[k] : OPC_DEF[k]; }   // de la moneda, el símbol (el codi és monedaBase)
function potEditar(){ return CREADOR || !opc('nomesCreador'); }

/* ---------- compartir ----------
   Al mòbil i a la tauleta s'obre el menú de compartir del mateix aparell (WhatsApp, Instagram, AirDrop, copiar…). A l'ordinador, un de propi */
function compartir(){
  var u = enllac(), nom = (D.config || {}).nom || 'Viatge', propi = function(){ menuCompartir(u, nom); };
  if (navigator.share && (window.innerWidth < 1025 || matchMedia('(pointer:coarse)').matches)) { navigator.share({ title: nom, text: nom, url: u }).catch(function(e){ if (e && e.name !== 'AbortError') propi(); }); return; }
  propi(); }
function menuCompartir(u, nom){ var ja = $('#mcomp'); if (ja) { ja._tanca(); return; } var bt = $('#share'), t = encodeURIComponent(nom + ' ' + u), mob = window.innerWidth < 1025;
  var L = [['w', 'chat', 'WhatsApp', (mob ? 'https://wa.me/?text=' : 'https://web.whatsapp.com/send?text=') + t], ['t', 'send', 'Telegram', 'https://t.me/share/url?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(nom)],
    ['c', 'mail', 'Correu', 'mailto:?subject=' + encodeURIComponent(nom) + '&body=' + encodeURIComponent('Aquí hi ha tot el viatge: ' + u + '\n\nLa contrasenya te la passo a part.')]];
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
    else confirmar('Segur que vols desfer ' + qui + '? El comprovant s’esborrarà i tornarà a quedar pendent.', 'Desfer', function(){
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
var CFG = null;   // canvis de persones mentre la finestra és oberta
/* amb algun pagament ja marcat, només el propietari pot eliminar (o cancel·lar) una reserva o una despesa. Si qui ho toca no ho és, se li demana que hi entri; després, continua on era */
function demanaProp(k, o, que, seguent){ var P = !CREADOR && SV.pagats(k, o); if (!P) return false;
  demanarCreador(seguent, { tit: que, txt: (P.length === 1 ? esc(P[0]) + ' ja ha pagat' : 'Ja han pagat ' + P.length + ' persones') + (que === 'Eliminar' ? ', i si s’elimina es perden els pagaments.' : ', i cancel·lar-la canvia el que deu cadascú.') }); return true; }
function botoElimina(id, k, o){ var P = !CREADOR && SV.pagats(k, o); return '<button class="btn del' + (P ? ' amb-clau" title="Només el propietari: ja hi ha pagaments fets' : '') + '" id="' + id + '">' + (P ? ICO_CADENAT : ICO_PAPERERA) + 'Eliminar</button>'; }
var ICO_CADENAT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/></svg>';
/* la configuració només s'obre amb el compte de Google del propietari del viatge */
function demanarCreador(seguent, motiu){
  OBERT = true;
  $('#modal').innerHTML = '<div class="scrim" id="scrim"><div class="sheet mini" role="dialog" aria-modal="true" aria-label="' + (motiu ? esc(motiu.tit) : 'Configuració del viatge') + '"><header><h2>' + (motiu ? esc(motiu.tit) : 'Configuració') + '</h2><button class="x" id="xf" aria-label="Tancar">✕</button></header>' +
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
function fotosPortada(){ var g = $('#fd_fotos'), L = llocsPortada(), nom = (D.config || {}).nom, A = null, T = [];
  var mini = function(x){ return VW.portada.pera(x, 330, 88).u; }, nomDe = function(id){ if (!id) return 'Automàtica'; var t = T.filter(function(x){ return x.q === id; })[0]; return t ? t.c : /^q/.test(id) ? 'Un lloc' : VW.foto(id).nom; };
  var tile = function(id, u, t, auto){ return '<button type="button" class="fth' + (auto ? ' au' : '') + '" role="radio" aria-checked="' + (id === CFG.port) + '" data-port="' + esc(id) + '"' + (u ? ' style="background-image:url(&quot;' + esc(u) + '&quot;)"' : '') + '><span>' + (auto ? ICO_IA : '') + esc(t) + '</span></button>'; };
  var pinta = function(){ if (!g.isConnected) return; g.innerHTML = tile('', A && mini(A), 'Automàtica', 1) + T.map(function(x){ return tile(x.q, mini(x), x.c); }).join('') + VW.FOTOS.map(function(f){ return tile(f.id, VW.fotoUrl(f.id, 400), f.nom); }).join(''); resum(); };
  var resum = function(){ $('#fd_nom').textContent = nomDe(CFG.port); var c = CFG.port ? T.filter(function(x){ return x.q === CFG.port; })[0] || (/^q/.test(CFG.port) ? null : { id: CFG.port }) : A; if (c) $('#fd_mini').style.backgroundImage = 'url("' + mini(c) + '")'; };
  g.onclick = function(e){ var b = e.target.closest('[data-port]'); if (!b) return; CFG.port = b.dataset.port; $$('[data-port]', g).forEach(function(x){ x.setAttribute('aria-checked', x === b); }); resum(); var c = CFG.port ? T.filter(function(x){ return x.q === CFG.port; })[0] || { id: CFG.port } : A; if (c) posaPortada(c); };
  pinta(); VW.portada.auto(nom, L, (D.config || {}).inici).then(function(x){ A = x; pinta(); }, function(){});
  VW.portada.totes(nom, L).then(function(x){ T = x; pinta(); }, function(){}); }
function configuracio(){
  if (!CREADOR) { demanarCreador(configuracio); return; }
  OBERT = true; var c = D.config || {};
  if (!CFG) CFG = { noms: {}, treure: [], afegir: [], plat: plataformes().slice(), opc: Object.assign({}, OPC_DEF, c.opcions || {}), port: c.portada || '' };
  var ciutats = ciutatsUsades(), M = membres();
  var h = '<div class="scrim" id="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="Configuració"><header><h2>Configuració</h2><button class="x" id="xf" aria-label="Tancar">✕</button></header>';
  h += '<section><h3>Viatge</h3><div class="fg">' + F('c_nom', 'Nom del viatge', { v: c.nom, full: 1, req: 1 }) + F('c_inici', 'Primer dia', { t: 'date', v: c.inici }) + F('c_final', 'Últim dia', { t: 'date', v: c.final }) + '</div></section>';
  h += '<section><h3>Foto de portada</h3><p class="hint">Surt sola, segons el nom del viatge i els llocs on aneu, i canvia si canvieu la ruta. Si en tries una, es queda aquella per a tothom.</p>' +
    '<details class="fotodet"><summary><span class="fd-mini" id="fd_mini"></span><span class="fd-t"><b id="fd_nom">Automàtica</b><small>Toca per canviar-la</small></span>' + CHEV + '</summary>' +
    '<div class="fotos" id="fd_fotos" role="radiogroup" aria-label="Foto de portada"></div></details></section>';
  h += '<section><h3>Compartir</h3><div class="share"><code id="c_link">' + esc(enllac()) + '</code><button class="btn sec" id="c_copia" type="button">Copiar</button></div>' +
    '<p class="hint">Qui tingui l’enllaç haurà d’escriure la contrasenya del viatge. Només veurà aquest viatge.</p></section>';
  h += '<section><h3>Persones del grup</h3>';
  {
    h += M.map(function(m, i){ var fora = CFG.treure.indexOf(m) >= 0;
      return '<div class="prow' + (fora ? ' fora' : '') + '">' + cara(m) + '<input id="pn' + i + '" data-orig="' + esc(m) + '" value="' + esc(CFG.noms[m] != null ? CFG.noms[m] : m) + '"' + (fora ? ' disabled' : '') + ' aria-label="Nom ' + esc(deN(m)) + '">' +
        (fora ? '<button class="linkbtn" type="button" data-ptr="' + esc(m) + '">Desfer</button>' : '<button class="fo-tr" type="button" data-ptr="' + esc(m) + '" title="Treure ' + esc(m) + '" aria-label="Treure ' + esc(m) + '">' + ICO_PAPERERA + '</button>') + '</div>'; }).join('');
    h += CFG.afegir.map(function(a, i){ return '<div class="prow nova">' + cara(a.nom) + '<span>' + esc(a.nom) + ' <small>(nova' + (a.atot ? ', a totes les reserves' : '') + ')</small></span><button class="fo-tr" type="button" data-pna="' + i + '" title="Treure ' + esc(a.nom) + '" aria-label="Treure ' + esc(a.nom) + '">' + ICO_PAPERERA + '</button></div>'; }).join('');
    h += '<div class="padd"><input id="p_nou" placeholder="Nom de la persona nova" aria-label="Nom de la persona nova"><button class="btn sec" type="button" id="p_add">Afegir</button></div>' +
      '<label class="chk"><input type="checkbox" id="p_atot"> Afegir-la a totes les reserves que ja hi ha</label>' +
      '<p class="hint">Si no, entra com a «No hi va» i després la marques a les reserves on sí que va. Els imports per persona es tornen a calcular sols. Només es pot treure algú que no hagi pagat res.</p>';
  }
  h += '</section>';
  h += '<section><h3>Plataformes</h3><p class="hint">Surten com a suggeriments al camp «On s’ha reservat».</p><div class="pchips">' + CFG.plat.map(function(x, i){ return '<span class="pchip">' + esc(x) + '<button type="button" data-plt="' + i + '" aria-label="Treure ' + esc(x) + '">✕</button></span>'; }).join('') + '</div>' +
    '<div class="padd"><input id="pl_nou" placeholder="Afegir una plataforma" aria-label="Plataforma nova"><button class="btn sec" type="button" id="pl_add">Afegir</button></div></section>';
  h += '<section><h3>Colors de les ciutats al calendari</h3><p class="hint">Cada ciutat nova rep un color automàticament, el més diferent possible dels altres. Si no t’agrada, toca’l per canviar-lo.</p>' + ciutats.map(function(x, i){ return '<div class="colorrow"><input type="color" id="cc' + i + '" data-c="' + esc(x) + '" value="' + (/^#[0-9a-f]{6}$/i.test(color(x)) ? color(x) : '#a9b4bf') + '"><span>' + esc(x) + '</span></div>'; }).join('') + '</section>';
  var O = CFG.opc, chk = function(k, t, d){ return '<label class="opc"><input type="checkbox" data-opc="' + k + '"' + (O[k] ? ' checked' : '') + '><span><b>' + t + '</b><small>' + d + '</small></span></label>'; };
  h += '<section><h3>Opcions del viatge</h3>' +
    chk('calComprovant', 'Cal el comprovant per marcar un pagament', 'La captura del bizum, de la transferència o la factura. Si no ho actives, adjuntar-lo és opcional.') +
    chk('nomesCreador', 'Només el propietari afegeix, edita i elimina reserves', 'La resta del grup només pot mirar i marcar els seus pagaments.') +
    '<div class="fg" style="margin-top:8px">' + '<label class="f full"><span>Moneda del viatge</span><select id="c_moneda">' + MDA.opcions(MDA.codi(O.moneda), [MDA.codi(O.moneda)].concat(monedesViatge(), MDA.HAB)) + '</select></label></div></section>';
  h += '<section><h3>Contrasenya del viatge</h3><div class="fg">' +
      F('c_pass', 'Contrasenya nova', { t: 'password', ph: 'Sense canvis' }) + F('c_pass2', 'Repeteix-la', { t: 'password' }) + '</div>' +
      '<p class="hint">Si es perd, el propietari en pot posar una de nova des de «He perdut la contrasenya», entrant amb el seu compte de Google.</p></section>';
  h += '<section><h3>Propietari</h3><div class="dev"><span class="dev-i">' + ICO_PROP + '</span><div class="dev-t"><b>Has entrat com a ' + esc(VW.correuToken(VW.tokenGoogle()) || '—') + '</b>' +
      '<small>Mentre tinguis aquesta pestanya oberta pots canviar la configuració, desfer pagaments tocant un ✓ verd i eliminar reserves on ja ha pagat algú. Si en surts, el viatge continua obert però com a membre del grup.</small></div>' +
      '<button class="btn sec" type="button" id="c_sortir">Sortir del mode propietari</button></div>';
  h += '</section><section><h3>Aquest dispositiu</h3>' + blocDispositiu() + '</section>';
  h += '<section><h3>Eliminar el viatge</h3><div class="dev"><span class="dev-i del">' + ICO_PAPERERA + '</span><div class="dev-t"><b>Esborrar-lo per a tothom</b>' +
      '<small>S’eliminen totes les reserves, arxius i comprovants, i l’enllaç deixa de funcionar. No es pot desfer.</small></div>' +
      '<button class="btn del" type="button" id="c_elim">Eliminar el viatge</button></div></section>';
  h += '<div class="err" id="err"></div><div class="foot"><span class="sp"></span><button class="btn sec" id="cancel">Cancel·lar</button><button class="btn pri" id="save">Desar</button></div></div></div>';
  var y0 = $('#modal .sheet') ? $('#modal .sheet').scrollTop : 0;
  $('#modal').innerHTML = h; $('#modal .sheet').scrollTop = y0;
  var guardarNoms = function(){ $$('[data-orig]').forEach(function(e){ if (!e.disabled) CFG.noms[e.dataset.orig] = e.value; }); };
  $$('[data-opc]').forEach(function(e){ e.onchange = function(){ CFG.opc[e.dataset.opc] = e.checked; }; });
  if ($('#c_moneda')) $('#c_moneda').onchange = function(){ CFG.opc.moneda = this.value; };
  var refer = function(){ guardarNoms(); var v = { nom: val('c_nom'), inici: val('c_inici'), final: val('c_final') }; configuracio(); $('#c_nom').value = v.nom; $('#c_inici').value = v.inici; $('#c_final').value = v.final; };
  $('#xf').onclick = $('#cancel').onclick = function(){ CFG = null; tancar(); PORT_K = ''; posaFoto(); };
  $('#scrim').addEventListener('click', function(e){ if (e.target.id === 'scrim') demanaTancar(); });
  fotosPortada();
  $('#c_copia').onclick = compartir;
  $$('[data-ptr]').forEach(function(b){ b.onclick = function(){ var m = b.dataset.ptr, i = CFG.treure.indexOf(m); if (i >= 0) CFG.treure.splice(i, 1); else CFG.treure.push(m); refer(); }; });
  $$('[data-pna]').forEach(function(b){ b.onclick = function(){ CFG.afegir.splice(+b.dataset.pna, 1); refer(); }; });
  if ($('#p_add')) $('#p_add').onclick = function(){ var n = $('#p_nou').value.trim(); if (!n) return; CFG.afegir.push({ nom: n, atot: $('#p_atot').checked }); refer(); };
  $$('[data-plt]').forEach(function(b){ b.onclick = function(){ CFG.plat.splice(+b.dataset.plt, 1); refer(); }; });
  $('#pl_add').onclick = function(){ var n = $('#pl_nou').value.trim(); if (n && CFG.plat.indexOf(n) < 0) CFG.plat.push(n); refer(); };
  if ($('#c_sortir')) $('#c_sortir').onclick = function(){ CREADOR = false; VW.sortirGoogle(); try { sessionStorage.removeItem('vw-creador-' + ID); } catch (e) { } CFG = null; tancar(); pintar(); toast('Has sortit del mode propietari'); };
  $('#c_oblida').onclick = tancarSessio;
  $('#c_elim').onclick = eliminarViatge;
  $('#save').onclick = function(){
    guardarNoms(); $('#err').textContent = '';
    var nc = { nom: val('c_nom'), inici: val('c_inici'), final: val('c_final'), plataformes: CFG.plat, colors: {}, opcions: CFG.opc, portada: CFG.port }, pass = '';
    $$('[data-c]').forEach(function(e){ nc.colors[e.dataset.c] = e.value; });
    {
      var noms = {}; Object.keys(CFG.noms).forEach(function(m){ var n = String(CFG.noms[m]).trim(); if (n && n !== m) noms[m] = n; });
      if (Object.keys(noms).length || CFG.treure.length || CFG.afegir.length) nc.persones = { noms: noms, treure: CFG.treure.slice(), afegir: CFG.afegir.slice() };
      pass = val('c_pass');
      if (pass && pass !== val('c_pass2')) { $('#err').textContent = 'Les dues contrasenyes noves no coincideixen.'; return; }
      if (pass && pass.length < 4) { $('#err').textContent = 'La contrasenya ha de tenir almenys 4 caràcters.'; return; }
    }
    if (!nc.nom) { $('#err').textContent = 'Posa un nom al viatge.'; return; }
    var b = this, vella = monedaBase(), nova = MDA.codi(CFG.opc.moneda);
    /* una altra moneda, i ja hi ha imports apuntats: es passen al canvi d'avui (i abans es pregunta) */
    if (nova !== vella && !nc.canvi && hiHaDespeses()) { b.disabled = true; b.textContent = 'Buscant el canvi…'; var torna = function(){ if (!b.isConnected) return; b.disabled = false; b.textContent = 'Desar'; };
      canvisWeb().then(function(R){ torna(); if (!b.isConnected) return; var f = R[nova]; if (!(f > 0)) throw 0; var x = f >= 1 ? '1 ' + vella + ' = ' + (+f.toPrecision(5)).toLocaleString('ca-ES') + ' ' + nova : '1 ' + nova + ' = ' + (+(1 / f).toPrecision(5)).toLocaleString('ca-ES') + ' ' + vella;
          confirmar('Tot el que ja hi ha apuntat es passarà ' + (/^[AEIOU]/.test(vella) ? 'd’' : 'de ') + vella + ' a ' + nova + ', al canvi d’avui (' + x + ').', 'Canviar la moneda', function(){ nc.canvi = f; desaConfig(nc, pass, b); }); })
        .catch(function(){ torna(); $('#err').textContent = 'Ara no es pot saber a quant va el canvi. Torna-ho a provar d’aquí a una estona.'; }); return; }
    desaConfig(nc, pass, b); };
}
function desaConfig(nc, pass, b){
    b.disabled = true; b.textContent = 'Desant…'; guardant(true);
    call('webConfig', nc)
      .then(function(d){ D = d; VER = JSON.stringify(d); if (VW.sessio(ID)) VW.recordar(ID, VIATGE.auth, VIATGE.dekB64, d.config.nom, extraSessio(d.config)); return pass ? VIATGE.canviarContrasenya(pass) : null; })
      .then(function(){ guardant(false); CFG = null; tancar(); pintar(); toast(pass ? 'Desat. Contrasenya canviada: passa-la al grup.' : 'Desat'); })
      .catch(function(e){ treuPantalla(false); pastillaDesant(false); $('#err').textContent = e.message; b.disabled = false; b.textContent = 'Desar';
        if (/sessió de Google/.test(e.message)) { CREADOR = false; VW.sortirGoogle(); } });
}

/* eliminar tot el viatge: cal escriure el seu nom per confirmar-ho */
function eliminarViatge(){
  var d = document.createElement('div'); d.className = 'scrim'; d.style.zIndex = 70;
  d.innerHTML = '<form class="sheet conf" role="alertdialog" aria-modal="true"><p>Eliminar el viatge</p><p class="hint" style="margin:8px 22px 0">S’esborrarà per a tothom amb totes les reserves, arxius i comprovants. Per confirmar-ho, escriu <b>' + esc(ID) + '</b>.</p>' +
    '<div style="padding:12px 22px 0"><input class="cin" id="el_id" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Nom del viatge"></div><div class="err" id="el_err" role="alert"></div>' +
    '<div class="foot"><span class="sp"></span><button class="btn sec" type="button" data-x>Cancel·lar</button><button class="btn del" type="submit" id="el_ok" disabled>Eliminar-lo per sempre</button></div></form>';
  document.body.appendChild(d); var f = d.querySelector('form'), inp = d.querySelector('#el_id'), ok = d.querySelector('#el_ok'); inp.focus();
  inp.oninput = function(){ ok.disabled = inp.value.trim().toLowerCase() !== ID; };
  d.querySelector('[data-x]').onclick = function(){ d.remove(); };
  d.addEventListener('click', function(e){ if (e.target === d) d.remove(); });
  f.onsubmit = function(ev){ ev.preventDefault(); if (ok.disabled) return; ok.disabled = true; ok.textContent = 'Eliminant…';
    VIATGE.eliminar().then(function(){ d.remove(); CFG = null; tancar(); VIATGE = null; D = null; document.body.classList.add('tancat');
        $('#nom').textContent = 'Viatge eliminat'; $('#meta') && ($('#meta').textContent = '');
        $('#main').innerHTML = entrada('noexist', 'Viatge eliminat', '', '<p>S’ha eliminat per a tothom.</p><a class="btn pri" href="./">Anar a l’inici</a>'); })
      .catch(function(e){ d.querySelector('#el_err').textContent = e.message; ok.disabled = false; ok.textContent = 'Eliminar-lo per sempre'; }); };
}


$('#share').onclick = compartir;
/* s'obre quan ja s'han carregat tots els scripts (extres.js inclòs): si no, el viatge desat al dispositiu es pintava abans d'hora */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

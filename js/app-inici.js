/* Pàgina d'inici: els viatges d'aquest dispositiu, obrir-ne un i crear-ne un de nou (en passos). */
(function(){
  var $ = function(s){ return document.querySelector(s); }, $$ = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = VW.esc, base = location.href.replace(/[#?].*$/, '').replace(/index\.html$/, '');
  var anar = function(id){ location.href = base + 'viatge.html#' + id; };

  /* ---------- dates ---------- */
  var MESOS = ['gen', 'febr', 'març', 'abr', 'maig', 'juny', 'jul', 'ag', 'set', 'oct', 'nov', 'des'];
  function dn(t){ var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null; }
  function dd(n){ return new Date(n * 864e5); }
  function curt(n){ var d = dd(n); return d.getUTCDate() + ' ' + MESOS[d.getUTCMonth()]; }
  function avui(){ var d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  /* «13 – 22 jul» o «13 jul – 3 ag» */
  function dates(i, f){ return i === f ? curt(i) : (dd(i).getUTCMonth() === dd(f).getUTCMonth() && dd(i).getUTCFullYear() === dd(f).getUTCFullYear() ? dd(i).getUTCDate() : curt(i)) + ' – ' + curt(f); }
  function periode(ini, fi){ var i = dn(ini), f = dn(fi); if (i == null || f == null) return '';
    return dates(i, f) + ' ' + dd(f).getUTCFullYear() + ' · ' + (f - i + 1) + (f === i ? ' dia' : ' dies'); }
  /* quant falta, quin dia és o quant fa: { c: estat, n: el número gros, t: què vol dir } */
  function compte(ini, fi){ var i = dn(ini), f = dn(fi), a = avui(); if (i == null) return null;
    if (a < i) { var n = i - a; return { c: '', n: n === 1 ? 'Demà' : n, t: n === 1 ? 'marxeu!' : 'dies per marxar' }; }
    if (f != null && a <= f) return { c: 'ara', n: 'Dia ' + (a - i + 1), t: 'de ' + (f - i + 1) };
    var m = Math.round((a - (f != null ? f : i)) / 30.4); return { c: 'fet', n: m < 1 ? 'Fa poc' : m === 1 ? 'Fa 1 mes' : m < 12 ? 'Fa ' + m + ' mesos' : 'Fa més d’un any', t: '' }; }
  /* el taló del bitllet: les dates i el que falta */
  function talo(ini, fi, nom){ var i = dn(ini), f = dn(fi), c = compte(ini, fi), n = i != null && f != null ? f - i + 1 : 0;
    return '<i></i><i></i>' + (nom ? '<b class="tv-n">' + esc(nom) + '</b>' : '') + '<span class="tv-d">' + (n > 0 ? '<b>' + dates(i, f) + '</b><small>' + dd(f).getUTCFullYear() + ', ' + n + (n === 1 ? ' dia' : ' dies') + '</small>' : '<b>Sense dates</b>') + '</span>' +
      (c ? '<span class="tv-c"><b>' + c.n + '</b>' + (c.t ? '<small>' + c.t + '</small>' : '') + '</span>' : ''); }

  var GRAD_HERO = 'linear-gradient(180deg,rgba(13,20,38,.34) 0%,rgba(13,20,38,.08) 34%,rgba(13,20,38,.6) 66%,rgba(13,20,38,.9) 100%)';
  var GRAD_PC = 'linear-gradient(0deg,rgba(13,20,38,.78) 0%,rgba(13,20,38,.2) 60%,rgba(13,20,38,.04) 85%)';

  /* ---------- capçalera: una foto diferent cada vegada ---------- */
  function fotoHero(){ if ($('#credit').innerHTML) return; var fh = VW.fotoAtzar();
    VW.fons($('#bg'), fh, GRAD_HERO, window.innerWidth > 1400 ? 2400 : window.innerWidth > 900 ? 1920 : 1200);
    $('#credit').innerHTML = 'Foto: ' + esc(VW.foto(fh).nom) + ' · <a href="https://www.pexels.com" target="_blank" rel="noopener">Pexels</a>'; }

  /* ---------- els teus viatges ---------- */
  /* el segell d'un viatge que ja s'ha fet: «FET», amb el mes i l'any */
  function segellFet(f){ var n = dn(f), d = n == null ? null : dd(n); return '<svg class="sgi" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/><circle class="p" cx="50" cy="50" r="41"/><text x="50" y="' + (d ? 53 : 59) + '">FET</text>' + (d ? '<text class="d" x="50" y="70">' + ['GEN', 'FEBR', 'MARÇ', 'ABR', 'MAIG', 'JUNY', 'JUL', 'AG', 'SET', 'OCT', 'NOV', 'DES'][d.getUTCMonth()] + ' ' + d.getUTCFullYear() + '</text>' : '') + '</svg>'; }
  function targeta(r, gran){ var c = compte(r.inici, r.final), nom = r.nom || r.id;
    return '<a class="tv ' + (c ? c.c : '') + (gran ? ' gran' : '') + '" href="viatge.html#' + esc(r.id) + '" data-id="' + esc(r.id) + '"><span class="tv-f"><h3>' + VW.titol(nom) + '</h3>' + (c && c.c === 'fet' ? segellFet(r.final || r.inici) : '') + '</span><span class="tv-b">' + talo(r.inici, r.final, nom) + '</span></a>'; }
  /* primer el que esteu fent, després els que vénen (el més proper davant), i al final els que ja s'han fet */
  function endreca(L){ var a = avui(), v = function(r){ var i = dn(r.inici), f = dn(r.final); return i == null ? [1, 0] : (f == null ? i : f) < a ? [2, -i] : [0, i]; };
    return L.slice().sort(function(x, y){ var p = v(x), q = v(y); return p[0] - q[0] || p[1] - q[1]; }); }
  function pintarViatges(){ var recs = endreca(VW.viatgesRecordats()), resta = recs.slice(1);
    $('#trips').innerHTML = recs.length ? targeta(recs[0], true) : ''; $('#s_trips').hidden = !recs.length; $('#main').classList.toggle('sense', !recs.length); $('#hero').classList.toggle('buida', !recs.length); $('#lema').hidden = !!recs.length; document.documentElement.classList.toggle('amb', !!recs.length); $('#h1').textContent = recs.length > 1 ? 'Els teus viatges' : recs.length ? 'El teu viatge' : 'Organitzador de viatges'; if (!recs.length) fotoHero();
    var m = $('#mes'); if (m) m.remove(); if (resta.length) $('.accs').insertAdjacentHTML('beforebegin', '<section id="mes"><h2 class="mes-h">Més viatges</h2><div class="trips">' + resta.map(function(r){ return targeta(r); }).join('') + '</div></section>');
    recs.forEach(function(r){ var el = $('.tv[data-id="' + r.id + '"] .tv-f'); if (r.port) VW.portada.fons(el, r.port, GRAD_PC); else VW.portada.auto(r.nom, [], r.inici).then(function(c){ VW.portada.fons(el, c, GRAD_PC); }, function(){ VW.portada.fons(el, { id: 'cala' }, GRAD_PC); }); });
    return recs;
  }
  /* el nom, les dates i la foto poden haver canviat des de l'últim cop: es miren sense obrir el viatge */
  pintarViatges().forEach(function(r){
    VW.infoPublica(r.id).then(function(pub){ if (!pub) return; var x = {};
      if (pub.nom && pub.nom !== r.nom) x.nom = pub.nom;
      if (pub.foto && pub.foto !== 'platja' && r.port && pub.foto !== (r.port.id || r.port.q)) VW.portada.deId(pub.foto).then(function(c){ VW.retocar(r.id, { port: c }); VW.portada.fons($('.tv[data-id="' + r.id + '"] .tv-f'), c, GRAD_PC); }, function(){});
      if ((pub.inici || '') !== (r.inici || '') && pub.inici) x.inici = pub.inici; if ((pub.final || '') !== (r.final || '') && pub.final) x.final = pub.final;
      if (Object.keys(x).length) { VW.retocar(r.id, x); pintarViatges(); } })
      .catch(function(e){ if (/No existeix/.test(e.message)) { var a = $('.tv[data-id="' + r.id + '"]'); if (a) { a.classList.add('mort'); a.querySelector('.tv-d').innerHTML = '<b>Ja no existeix</b>'; } } });
  });

  /* en obrir un viatge, la foto de la targeta es converteix en la capçalera; en tornar, al revés */
  function idUrl(u){ var m = /viatge\.html[^#]*#(.+)$/.exec(u || ''); try { return m && decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return null; } }
  function pesa(id){ $$('.tv-f').forEach(function(x){ x.style.viewTransitionName = ''; }); var e = id && VW.ID.test(id) && $('.tv[data-id="' + id + '"] .tv-f'); if (e) e.style.viewTransitionName = 'foto'; }
  window.addEventListener('pageswap', function(e){ if (e.viewTransition) pesa(idUrl(e.activation && e.activation.entry && e.activation.entry.url)); });
  window.addEventListener('pagereveal', function(e){ if (!e.viewTransition) { pesa(null); return; } var a = window.navigation && window.navigation.activation; pesa(idUrl(a && a.from && a.from.url)); var fi = function(){ pesa(null); }; e.viewTransition.finished.then(fi, fi); });

  /* ---------- mostrar / amagar contrasenya ---------- */
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-ull]'); if (!b) return; var i = document.getElementById(b.dataset.ull), v = i.type === 'password';
    i.type = v ? 'text' : 'password'; b.textContent = v ? 'Amagar' : 'Mostrar'; i.focus(); });

  /* ---------- afegir (obrir) un viatge que t'han passat ---------- */
  function obrirO(){ $('#obr').hidden = false; document.body.style.overflow = 'hidden'; $('#o_err').textContent = ''; setTimeout(function(){ $('#o_id').focus(); }, 30); }
  function tancarO(){ $('#obr').hidden = true; document.body.style.overflow = ''; }
  document.addEventListener('click', function(e){ if (e.target.closest('[data-afegir]')) obrirO(); });
  $('#o_x').onclick = tancarO;
  $('#obr').addEventListener('click', function(e){ if (e.target.id === 'obr') tancarO(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !$('#obr').hidden) tancarO(); });
  /* contrasenya perduda: es fa a la pàgina del viatge, amb el compte de Google del propietari */
  $('#o_perdut').onclick = function(){ var id = idDe($('#o_id').value);
    if (!VW.ID.test(id)) { $('#o_err').textContent = 'Escriu primer l’enllaç o el nom del viatge.'; $('#o_id').focus(); return; }
    try { sessionStorage.setItem('vw-recuperar', id); } catch (e) { } anar(id); };
  /* accepta l'enllaç sencer, «viatge.html#nom» o només el nom */
  function idDe(t){ t = String(t || '').trim(); var h = t.indexOf('#'); if (h >= 0) t = t.slice(h + 1); try { t = decodeURIComponent(t); } catch (e) { } return VW.slug(t); }
  var tPrev = null, ultim = '';
  $('#o_id').addEventListener('input', function(){ clearTimeout(tPrev); var id = idDe(this.value), pv = $('#o_prev');
    if (!VW.ID.test(id)) { pv.hidden = true; ultim = ''; return; }
    tPrev = setTimeout(function(){ if (id === ultim) return; ultim = id;
      VW.infoPublica(id).then(function(pub){ if (idDe($('#o_id').value) !== id) return; pv.className = 'prev'; pv.hidden = false;
        pv.innerHTML = '<i></i><span><b>' + esc((pub && pub.nom) || id) + '</b><small>' + esc((pub && periode(pub.inici, pub.final)) || 'Viatge trobat') + '</small></span>';
        var mini = pv.querySelector('i'), pf = pub && pub.foto; (pf && pf !== 'platja' ? VW.portada.deId(pf) : VW.portada.auto(pub && pub.nom || '', [], pub && pub.inici)).then(function(c){ VW.portada.fons(mini, c); }, function(){ VW.portada.fons(mini, { id: 'cala' }); }); })
        .catch(function(e){ if (idDe($('#o_id').value) !== id) return; pv.className = 'prev no'; pv.hidden = false;
          pv.textContent = /No existeix/.test(e.message) ? 'No hi ha cap viatge amb aquest nom. Revisa l’enllaç.' : e.message; }); }, 450); });
  $('#fob').addEventListener('submit', function(ev){ ev.preventDefault();
    var id = idDe($('#o_id').value), b = $('#o_ok'); $('#o_err').textContent = '';
    if (!VW.ID.test(id)) { $('#o_err').textContent = 'Aquest enllaç o nom de viatge no és correcte.'; return; }
    b.disabled = true; b.textContent = 'Obrint…';
    VW.obrir(id, $('#o_pass').value).then(function(v){ var c = v.estat.config || {};
      if ($('#o_rec').checked) VW.recordar(id, v.auth, v.dekB64, c.nom, { inici: c.inici || '', final: c.final || '' });
      else VW.temporal(id, v.auth, v.dekB64);
      anar(id); })
      .catch(function(e){ $('#o_err').textContent = e.message; b.disabled = false; b.textContent = 'Obrir el viatge'; }); });

  /* ---------- crear un viatge, en cinc passos ---------- */
  var W = { pas: 1, port: { id: 'cala' }, pers: [], tocat: false }, NP = 6;
  var BASE_TXT = base.replace(/^https?:\/\//, '') + 'viatge.html#';
  function url(){ $('#c_url').innerHTML = esc(BASE_TXT) + '<b>' + esc($('#c_id').value || '…') + '</b>'; }
  url();

  function obrirW(){ tancarO(); $('#wiz').hidden = false; document.body.style.overflow = 'hidden'; mostrar(W.pas); }
  function tancarW(){ $('#wiz').hidden = true; document.body.style.overflow = ''; }
  $('#nou').onclick = obrirW;
  $$('[data-ic]').forEach(function(e){ e.innerHTML = ico(e.dataset.ic); });
  $('#w_x').onclick = tancarW;
  $('#wiz').addEventListener('click', function(e){ if (e.target.id === 'wiz') tancarW(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !$('#wiz').hidden) tancarW(); });

  var DESPRES = { 2: 'La foto surt sola, segons el nom i els llocs on aneu. Després ho podràs canviar tot menys l’enllaç.', 3: 'Després podràs afegir, canviar o treure persones.', 4: 'Ho podràs canviar després als ajustos.', 5: 'Ho podràs canviar després als ajustos.' };
  var ICONES = ['travel_explore', 'calendar_month', 'groups', 'payments', 'sell', 'key'], COLORS = ['#E58E1A', '#0E8C7A', '#0B5E73', '#2E8B57', '#8A4FD6', '#E58E1A'];
  function mostrar(n){ W.pas = n; $('#w_err').textContent = ''; $('#w_ic').innerHTML = ico(ICONES[n - 1]); $('#w_ic').style.setProperty('--c', COLORS[n - 1]); $('#w_pas').textContent = 'Pas ' + n + ' de ' + NP; $('#w_desp').textContent = DESPRES[n] || ''; $('#w_desp').hidden = !DESPRES[n];
    $$('.step').forEach(function(s){ s.hidden = +s.dataset.step !== n; });
    $$('#pasos li').forEach(function(li, i){ li.classList.toggle('fet', i + 1 < n); if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    $('#w_ant').hidden = n === 1; $('#w_seg').textContent = n === NP ? 'Crear el viatge' : 'Continuar'; $('#w_cos').scrollTop = 0;
    if (n === 1) google();
    if (n === 2) { portada(); if (!$('#c_nom').value) $('#c_nom').focus(); }
    if (n === 3) { pintarPers(); $('#p_in').focus(); }
    if (n === 6) { resum(); $('#c_pass').focus(); }
  }

  /* pas 1: propietari amb Google */
  function google(){ var c = VW.correuToken(VW.tokenGoogle());
    $('#gpas').hidden = !!c; $('#gok').hidden = !c; $('#g_correu').textContent = c; $('#g_av').textContent = (c || '?').charAt(0).toUpperCase();
    $('#w_seg').disabled = W.pas === 1 && !c;
    if (!c) VW.botoGoogle($('#gbtn'), function(){ google(); }).catch(function(e){ $('#gbtn').textContent = e.message; }); }
  $('#g_sortir').onclick = function(){ VW.sortirGoogle(); google(); };

  /* pas 2: el viatge. La foto surt sola del nom, mentre s'escriu */
  var tFoto = null, kFoto = null;
  function portada(){ VW.portada.fons($('#port'), W.port, GRAD_PC);
    $('#port_nom').textContent = $('#c_nom').value.trim() || 'El teu viatge';
    $('#port_b').innerHTML = talo($('#c_ini').value, $('#c_fi').value);
    var nom = $('#c_nom').value.trim(), ini = $('#c_ini').value, k = nom + '|' + ini; if (k === kFoto) return; kFoto = k; clearTimeout(tFoto);
    tFoto = setTimeout(function(){ VW.portada.auto(nom, [], ini).then(function(c){ if (kFoto !== k) return; W.port = c; VW.portada.fons($('#port'), c, GRAD_PC); }, function(){ if (kFoto === k) kFoto = null; }); }, nom ? 500 : 0); }
  function dies(){ var i = dn($('#c_ini').value), f = dn($('#c_fi').value);
    $('#c_dies').textContent = i != null && f != null && f < i ? 'L’últim dia no pot ser abans del primer.' : ''; }
  $('#c_nom').addEventListener('input', function(){ if (!W.tocat) $('#c_id').value = VW.slug(this.value); portada(); url(); });
  $('#c_id').addEventListener('input', function(){ W.tocat = true; var v = this.value, n = v.toLowerCase().replace(/[^a-z0-9-]/g, '-'); if (n !== v) this.value = n; url(); });
  /* l'avís d'error marxa quan es torna a escriure */
  $('#wiz').addEventListener('input', function(){ $('#w_err').textContent = ''; });
  $('#wiz').addEventListener('change', function(){ $('#w_err').textContent = ''; });
  ['#c_ini', '#c_fi'].forEach(function(s){ $(s).addEventListener('change', function(){ if (s === '#c_ini' && $('#c_ini').value && !$('#c_fi').value) $('#c_fi').min = $('#c_ini').value; dies(); portada(); }); });

  /* pas 3: qui hi va */
  var COL_PERS = ['#2F6FDE', '#CF3F59', '#0C8271', '#9A6412', '#7B4FD0', '#B84A74', '#4B7F2C', '#BA5318', '#1F7C93', '#5B6478', '#8A5A44', '#3F4FB5', '#A33FA8', '#2F7D5B'];   // els mateixos que dins del viatge (js/diners.js)
  function cara(n){ return '<i class="cara" style="background:' + COL_PERS[Math.max(0, W.pers.indexOf(n)) % COL_PERS.length] + ';color:#fff" aria-hidden="true">' + esc(String(n).trim().split(/\s+/).slice(0, 2).map(function(x){ return x.charAt(0).toUpperCase(); }).join('')) + '</i>'; }
  function pintarPers(){
    $$('#tags .tag').forEach(function(t){ t.remove(); });
    var inp = $('#p_in');
    W.pers.forEach(function(p, i){ var t = document.createElement('span'); t.className = 'tag'; t.innerHTML = cara(p) + esc(p) + '<button type="button" aria-label="Treure ' + esc(p) + '" data-tr="' + i + '">✕</button>'; $('#tags').insertBefore(t, inp); });
    $('#p_cnt').textContent = W.pers.length ? W.pers.length + (W.pers.length === 1 ? ' persona' : ' persones') : '';
    inp.placeholder = W.pers.length ? 'Una altra persona' : 'Nom d’una persona';
  }
  function afegir(t){ var nous = String(t || '').split(/[\n,;]+/).map(function(x){ return x.trim(); }).filter(Boolean), ja = W.pers.map(function(x){ return x.toLowerCase(); });
    nous.forEach(function(n){ if (ja.indexOf(n.toLowerCase()) < 0) { W.pers.push(n); ja.push(n.toLowerCase()); } }); pintarPers(); }
  $('#p_in').addEventListener('keydown', function(e){
    if (e.key === 'Enter' || e.key === ',' || e.key === ';') { e.preventDefault(); afegir(this.value); this.value = ''; }
    else if (e.key === 'Backspace' && !this.value && W.pers.length) { W.pers.pop(); pintarPers(); } });
  $('#p_in').addEventListener('paste', function(e){ var t = (e.clipboardData || window.clipboardData).getData('text'); if (/[\n,;]/.test(t)) { e.preventDefault(); afegir(t); } });
  $('#p_in').addEventListener('blur', function(){ if (this.value.trim()) { afegir(this.value); this.value = ''; } });
  $('#p_add').onclick = function(){ afegir($('#p_in').value); $('#p_in').value = ''; $('#p_in').focus(); };
  $('#tags').addEventListener('click', function(e){ var b = e.target.closest('[data-tr]'); if (b) { W.pers.splice(+b.dataset.tr, 1); pintarPers(); $('#p_in').focus(); return; } if (e.target.id === 'tags') $('#p_in').focus(); });

  /* pas 5: els tipus de despeses, transports i allotjaments (es poden treure, tornar a posar o afegir-ne) */
  var TL = {
    subs: VW.SUBS_DEF.map(function(x){ return { sub: x.sub, n: x.n, ic: x.ic, on: true }; }),
    tt: VW.TIPUS_T_DEF.map(function(x){ return { n: x.n, ic: x.ic, m: x.m, on: true }; }),
    ta: VW.TIPUS_A_DEF.map(function(x){ return { n: x.n, ic: x.ic, on: true }; }) };
  W.subs = TL.subs;
  $$('[data-tl]').forEach(function(bl){ var k = bl.dataset.tl, L = TL[k], cx = bl.querySelector('.subs'), em = bl.querySelector('.embtn'), inp = bl.querySelector('input'), sel = bl.querySelector('select'), add = bl.querySelector('.btn');
    var pinta = function(){ cx.innerHTML = L.map(function(x, i){ return '<button type="button" data-si="' + i + '" aria-pressed="' + x.on + '">' + icE(x.ic) + esc(x.n) + '</button>'; }).join(''); };
    VW.botoEmoji(em, k === 'ta' ? '🏠' : k === 'tt' ? '🧭' : '🏷️'); pinta();
    cx.addEventListener('click', function(e){ var b = e.target.closest('[data-si]'); if (!b) return; var x = L[+b.dataset.si]; x.on = !x.on; pinta(); });
    add.onclick = function(){ var n = inp.value.trim(); if (!n) { inp.focus(); return; }
      if (!L.some(function(x){ return x.n.toLowerCase() === n.toLowerCase(); })) { var x = { n: n, ic: em.dataset.v, on: true }; if (k === 'subs') x.sub = 'x' + Date.now().toString(36); if (sel) x.m = sel.value; L.push(x); }
      inp.value = ''; pinta(); inp.focus(); };
    inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add.click(); } }); });
  function triats(k){ return TL[k].filter(function(x){ return x.on; }).map(function(x){ var o = Object.assign({}, x); delete o.on; return o; }); }

  /* pas 5: resum */
  $('#c_mon').innerHTML = MDA.opcions('EUR', MDA.HAB);
  function opcions(){ var o = {}; $$('[data-opc]').forEach(function(i){ o[i.dataset.opc] = i.checked; }); o.moneda = $('#c_mon').value; o.pestanya = 'mapa'; return o; }
  function resum(){ var x = $('#resum'); x.innerHTML = '<div class="tv prova"><span class="tv-f"><b>' + esc($('#c_nom').value.trim()) + '</b></span><span class="tv-b">' + talo($('#c_ini').value, $('#c_fi').value) + '</span></div>' +
      '<div class="cares" role="img" aria-label="' + esc(W.pers.join(', ')) + '">' + W.pers.map(function(p){ return cara(p); }).join('') + '</div><p class="enl"><span aria-hidden="true">' + ico('link') + '</span><span>' + esc(BASE_TXT) + '<b>' + esc($('#c_id').value) + '</b></span></p>';
    VW.portada.fons(x.querySelector('.tv-f'), W.port, GRAD_PC); }

  /* validació de cada pas abans de continuar */
  function comprova(n){
    if (n === 1 && !VW.correuToken(VW.tokenGoogle())) return 'Primer inicia la sessió amb Google.';
    if (n === 2) { if (!$('#c_nom').value.trim()) { $('#c_nom').focus(); return 'Posa un nom al viatge.'; }
      if (!VW.ID.test($('#c_id').value)) { $('#c_id').focus(); return 'L’enllaç ha de tenir de 3 a 40 lletres minúscules, números o guions, i començar per una lletra o un número.'; }
      var i = $('#c_ini').value, f = $('#c_fi').value; if (i && f && f < i) return 'L’últim dia no pot ser abans del primer.'; }
    if (n === 3) { if ($('#p_in').value.trim()) { afegir($('#p_in').value); $('#p_in').value = ''; } if (!W.pers.length) { $('#p_in').focus(); return 'Afegeix almenys una persona.'; } }
    if (n === 5) { if (!TL.subs.some(function(x){ return x.on; })) return 'Deixa almenys un tipus de despesa.';
      if (!TL.tt.some(function(x){ return x.on; })) return 'Deixa almenys un tipus de transport.'; if (!TL.ta.some(function(x){ return x.on; })) return 'Deixa almenys un tipus d’allotjament.'; }
    if (n === 6) { var a = $('#c_pass').value; if (a.length < 4) { $('#c_pass').focus(); return 'La contrasenya ha de tenir almenys 4 caràcters.'; }
      if (a !== $('#c_pass2').value) { $('#c_pass2').focus(); return 'Les dues contrasenyes no coincideixen.'; } }
    return '';
  }
  $('#w_ant').onclick = function(){ if (W.pas > 1) mostrar(W.pas - 1); };
  $('#w_seg').onclick = function(){ var e = comprova(W.pas); if (e) { $('#w_err').textContent = e; return; }
    if (W.pas < NP) { mostrar(W.pas + 1); return; }
    crear(); };
  $('#wiz').addEventListener('keydown', function(e){ if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.id !== 'p_in' && e.target.type !== 'checkbox') { e.preventDefault(); $('#w_seg').click(); } });

  function crear(){
    var b = $('#w_seg'), tok = VW.tokenGoogle(), correu = VW.correuToken(tok);
    if (!correu) { mostrar(1); $('#w_err').textContent = 'La sessió de Google ha caducat. Torna a iniciar-la.'; return; }
    var id = $('#c_id').value, nom = $('#c_nom').value.trim(), ini = $('#c_ini').value, fi = $('#c_fi').value;
    b.disabled = true; $('#w_ant').disabled = true; b.textContent = 'Creant el viatge…';
    VW.crear(id, $('#c_pass').value, {
      config: { nom: nom, membres: W.pers.slice(), inici: ini, final: fi, colors: {}, colorsUsats: [], plataformes: VW.PLATAFORMES.slice(), propietari: correu, opcions: opcions(),
        subtipus: triats('subs'), tipusT: triats('tt'), tipusA: triats('ta') },
      transports: [], allotjaments: [], activitats: [], seq: {} }, tok, true)
      .then(function(v){ VW.recordar(id, v.auth, v.dekB64, nom, { port: W.port, inici: ini, final: fi });
        try { sessionStorage.setItem('vw-creador-' + id, '1'); } catch (e) { } v.publicar(); anar(id); })
      .catch(function(e){ b.disabled = false; $('#w_ant').disabled = false; b.textContent = 'Crear el viatge';
        if (/sessió de Google/.test(e.message)) { VW.sortirGoogle(); mostrar(1); }
        else if (/ja existeix|Ja hi ha/i.test(e.message)) { mostrar(2); $('#c_id').focus(); }
        $('#w_err').textContent = e.message; }); }
})();

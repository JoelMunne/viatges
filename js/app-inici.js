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
  function periode(ini, fi){ var i = dn(ini), f = dn(fi); if (i == null || f == null) return '';
    return curt(i) + (i === f ? '' : ' – ' + curt(f)) + ' ' + dd(f).getUTCFullYear() + ' · ' + (f - i + 1) + (f === i ? ' dia' : ' dies'); }
  function compte(ini, fi){ var i = dn(ini), f = dn(fi), a = avui(); if (i == null) return null;
    if (a < i) { var n = i - a; return { c: '', t: n === 1 ? 'Demà!' : 'D’aquí a ' + n + ' dies' }; }
    if (f != null && a <= f) return { c: 'ara', t: 'De viatge · dia ' + (a - i + 1) + ' de ' + (f - i + 1) };
    var m = Math.round((a - (f != null ? f : i)) / 30.4); return { c: 'fet', t: m < 1 ? 'Acabat fa poc' : m === 1 ? 'Fa 1 mes' : m < 12 ? 'Fa ' + m + ' mesos' : 'Fa més d’un any' }; }

  var GRAD_HERO = 'linear-gradient(180deg,rgba(9,32,56,.30) 0%,rgba(9,32,56,.42) 40%,rgba(9,32,56,.72) 100%),linear-gradient(100deg,rgba(9,32,56,.55) 0%,rgba(9,32,56,.12) 75%)';
  var GRAD_PC = 'linear-gradient(0deg,rgba(9,32,56,.72) 0%,rgba(9,32,56,.15) 55%,rgba(9,32,56,0) 75%)';

  /* ---------- capçalera: una foto diferent cada vegada ---------- */
  var fh = VW.fotoAtzar();
  VW.fons($('#bg'), fh, GRAD_HERO, window.innerWidth > 1400 ? 2400 : window.innerWidth > 900 ? 1920 : 1200);
  $('#credit').innerHTML = 'Foto: ' + esc(VW.foto(fh).nom) + ' · <a href="https://www.pexels.com" target="_blank" rel="noopener">Pexels</a>';

  /* ---------- els teus viatges ---------- */
  function targeta(r){
    var c = compte(r.inici, r.final), p = periode(r.inici, r.final);
    return '<a class="pc" href="viatge.html#' + esc(r.id) + '" data-id="' + esc(r.id) + '"><div class="pc-foto">' + (c ? '<span class="pill ' + c.c + '">' + esc(c.t) + '</span>' : '') +
      '<h3>' + esc(r.nom || r.id) + '</h3></div><div class="pc-peu"><span>' + esc(p || 'Sense dates') + '</span><i aria-hidden="true">Obrir</i></div></a>';
  }
  var NOU = '<button class="pc nou" type="button" data-afegir><span class="mes"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><b>Afegir un viatge</b><small>Amb l’enllaç i la contrasenya que t’han passat</small></button>';
  function pintarViatges(){
    var recs = VW.viatgesRecordats();
    $('#trips').innerHTML = recs.map(targeta).join('') + NOU;
    $('#trips').hidden = !recs.length; $('#trips_p').hidden = !recs.length; $('#buit').hidden = !!recs.length;
    recs.forEach(function(r){ VW.fons($('.pc[data-id="' + r.id + '"] .pc-foto'), r.foto || 'platja', GRAD_PC, 800); });
    return recs;
  }
  /* el nom, les dates i la foto poden haver canviat des de l'últim cop: es miren sense obrir el viatge */
  pintarViatges().forEach(function(r){
    VW.infoPublica(r.id).then(function(pub){ if (!pub) return; var x = {};
      if (pub.nom && pub.nom !== r.nom) x.nom = pub.nom; if (pub.foto && pub.foto !== r.foto) x.foto = pub.foto;
      if ((pub.inici || '') !== (r.inici || '') && pub.inici) x.inici = pub.inici; if ((pub.final || '') !== (r.final || '') && pub.final) x.final = pub.final;
      if (Object.keys(x).length) { VW.retocar(r.id, x); pintarViatges(); } })
      .catch(function(e){ if (/No existeix/.test(e.message)) { var a = $('.pc[data-id="' + r.id + '"]'); if (a) { a.classList.add('mort'); a.querySelector('.pc-peu span').textContent = 'Ja no existeix'; } } });
  });

  /* ---------- mostrar / amagar contrasenya ---------- */
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-ull]'); if (!b) return; var i = document.getElementById(b.dataset.ull), v = i.type === 'password';
    i.type = v ? 'text' : 'password'; b.textContent = v ? 'Amagar' : 'Mostrar'; i.focus(); });

  /* ---------- afegir (obrir) un viatge que t'han passat ---------- */
  function obrirO(){ $('#obr').hidden = false; document.body.style.overflow = 'hidden'; $('#o_err').textContent = ''; setTimeout(function(){ $('#o_id').focus(); }, 30); }
  function tancarO(){ $('#obr').hidden = true; document.body.style.overflow = ''; }
  document.addEventListener('click', function(e){ if (e.target.closest('[data-afegir]')) obrirO(); });
  $('#afegir2').onclick = obrirO; $('#o_x').onclick = tancarO;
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
        pv.innerHTML = '<i style="background-image:url(&quot;' + VW.fotoUrl((pub && pub.foto) || 'platja', 200) + '&quot;)"></i><span><b>' + esc((pub && pub.nom) || id) + '</b><small>' + esc((pub && periode(pub.inici, pub.final)) || 'Viatge trobat') + '</small></span>'; })
        .catch(function(e){ if (idDe($('#o_id').value) !== id) return; pv.className = 'prev no'; pv.hidden = false;
          pv.textContent = /No existeix/.test(e.message) ? 'No hi ha cap viatge amb aquest nom. Revisa l’enllaç.' : e.message; }); }, 450); });
  $('#fob').addEventListener('submit', function(ev){ ev.preventDefault();
    var id = idDe($('#o_id').value), b = $('#o_ok'); $('#o_err').textContent = '';
    if (!VW.ID.test(id)) { $('#o_err').textContent = 'Aquest enllaç o nom de viatge no és correcte.'; return; }
    b.disabled = true; b.textContent = 'Obrint…';
    VW.obrir(id, $('#o_pass').value).then(function(v){ var c = v.estat.config || {};
      if ($('#o_rec').checked) VW.recordar(id, v.auth, v.dekB64, c.nom, { foto: c.foto || 'platja', inici: c.inici || '', final: c.final || '' });
      else VW.temporal(id, v.auth, v.dekB64);
      anar(id); })
      .catch(function(e){ $('#o_err').textContent = e.message; b.disabled = false; b.textContent = 'Obrir el viatge'; }); });

  /* ---------- crear un viatge, en cinc passos ---------- */
  var W = { pas: 1, foto: VW.fotoAtzar(), pers: [], tocat: false }, NP = 6;
  var fotosFetes = false;
  var BASE_TXT = base.replace(/^https?:\/\//, '') + 'viatge.html#';
  function url(){ $('#c_url').innerHTML = esc(BASE_TXT) + '<b>' + esc($('#c_id').value || '…') + '</b>'; }
  url();

  function obrirW(){ tancarO(); $('#wiz').hidden = false; document.body.style.overflow = 'hidden'; mostrar(W.pas); }
  function tancarW(){ $('#wiz').hidden = true; document.body.style.overflow = ''; }
  $('#nou').onclick = $('#nou2').onclick = obrirW;
  $('#w_x').onclick = tancarW;
  $('#wiz').addEventListener('click', function(e){ if (e.target.id === 'wiz') tancarW(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !$('#wiz').hidden) tancarW(); });

  function mostrar(n){ W.pas = n; $('#w_err').textContent = '';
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

  /* pas 2: el viatge i la foto */
  function portada(){ VW.fons($('#port'), W.foto, GRAD_PC, 1200);
    $('#port_nom').textContent = $('#c_nom').value.trim() || 'El teu viatge';
    var p = periode($('#c_ini').value, $('#c_fi').value); $('#port_dat').textContent = p || 'Tria les dates';
    $$('#fotos [data-foto]').forEach(function(b){ b.setAttribute('aria-checked', b.dataset.foto === W.foto); }); }
  function dies(){ var i = dn($('#c_ini').value), f = dn($('#c_fi').value);
    $('#c_dies').textContent = i != null && f != null ? (f < i ? 'L’últim dia no pot ser abans del primer.' : (f - i + 1) + (f === i ? ' dia' : ' dies') + ' de viatge') : ''; }
  $('#c_nom').addEventListener('input', function(){ if (!W.tocat) $('#c_id').value = VW.slug(this.value); portada(); url(); });
  $('#c_id').addEventListener('input', function(){ W.tocat = true; var v = this.value, n = v.toLowerCase().replace(/[^a-z0-9-]/g, '-'); if (n !== v) this.value = n; url(); });
  /* l'avís d'error marxa quan es torna a escriure */
  $('#wiz').addEventListener('input', function(){ $('#w_err').textContent = ''; });
  $('#wiz').addEventListener('change', function(){ $('#w_err').textContent = ''; });
  ['#c_ini', '#c_fi'].forEach(function(s){ $(s).addEventListener('change', function(){ if (s === '#c_ini' && $('#c_ini').value && !$('#c_fi').value) $('#c_fi').min = $('#c_ini').value; dies(); portada(); }); });
  $('#f_atzar').onclick = function(){ W.foto = VW.fotoAtzar(W.foto); portada(); };
  $('#f_totes').onclick = function(){ var g = $('#fotos'), obre = g.hidden;
    if (!fotosFetes) { g.innerHTML = VW.FOTOS.map(function(f){ return '<button type="button" class="fth" role="radio" data-foto="' + f.id + '" aria-checked="false" style="background-image:url(&quot;' + VW.fotoUrl(f.id, 300) + '&quot;)"><span>' + esc(f.nom) + '</span></button>'; }).join(''); fotosFetes = true; }
    g.hidden = !obre; this.setAttribute('aria-expanded', obre); this.textContent = obre ? 'Amagar les fotos' : 'Triar-la jo'; portada(); };
  $('#fotos').addEventListener('click', function(e){ var b = e.target.closest('[data-foto]'); if (!b) return; W.foto = b.dataset.foto; portada(); });

  /* pas 3: qui hi va */
  function pintarPers(){
    $$('#tags .tag').forEach(function(t){ t.remove(); });
    var inp = $('#p_in');
    W.pers.forEach(function(p, i){ var t = document.createElement('span'); t.className = 'tag'; t.innerHTML = esc(p) + '<button type="button" aria-label="Treure ' + esc(p) + '" data-tr="' + i + '">✕</button>'; $('#tags').insertBefore(t, inp); });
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
    var pinta = function(){ cx.innerHTML = L.map(function(x, i){ return '<button type="button" data-si="' + i + '" aria-pressed="' + x.on + '">' + esc(x.ic) + ' ' + esc(x.n) + '</button>'; }).join(''); };
    VW.botoEmoji(em, k === 'ta' ? '🏠' : k === 'tt' ? '🧭' : '🏷️'); pinta();
    cx.addEventListener('click', function(e){ var b = e.target.closest('[data-si]'); if (!b) return; var x = L[+b.dataset.si]; x.on = !x.on; pinta(); });
    add.onclick = function(){ var n = inp.value.trim(); if (!n) { inp.focus(); return; }
      if (!L.some(function(x){ return x.n.toLowerCase() === n.toLowerCase(); })) { var x = { n: n, ic: em.dataset.v, on: true }; if (k === 'subs') x.sub = 'x' + Date.now().toString(36); if (sel) x.m = sel.value; L.push(x); }
      inp.value = ''; pinta(); inp.focus(); };
    inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add.click(); } }); });
  function triats(k){ return TL[k].filter(function(x){ return x.on; }).map(function(x){ var o = Object.assign({}, x); delete o.on; return o; }); }

  /* pas 5: resum */
  function opcions(){ var o = {}; $$('[data-opc]').forEach(function(i){ o[i.dataset.opc] = i.checked; }); o.moneda = $('#c_mon').value; o.pestanya = 'cal'; return o; }
  function resum(){ var p = periode($('#c_ini').value, $('#c_fi').value);
    $('#resum').innerHTML = '<dt>Viatge</dt><dd>' + esc($('#c_nom').value.trim()) + '</dd>' + (p ? '<dt>Dates</dt><dd>' + esc(p) + '</dd>' : '') +
      '<dt>Enllaç</dt><dd>' + esc(BASE_TXT + $('#c_id').value) + '</dd>' +
      '<dt>Grup</dt><dd>' + esc(W.pers.join(', ')) + '</dd><dt>Propietari</dt><dd>' + esc(VW.correuToken(VW.tokenGoogle())) + '</dd>'; }

  /* validació de cada pas abans de continuar */
  function comprova(n){
    if (n === 1 && !VW.correuToken(VW.tokenGoogle())) return 'Primer inicia la sessió amb Google.';
    if (n === 2) { if (!$('#c_nom').value.trim()) { $('#c_nom').focus(); return 'Posa un nom al viatge.'; }
      if (!VW.ID.test($('#c_id').value)) { $('#c_id').focus(); return 'L’enllaç ha de tenir de 3 a 40 lletres minúscules, números o guions, i començar per una lletra o un número.'; }
      var i = $('#c_ini').value, f = $('#c_fi').value; if (i && f && f < i) return 'L’últim dia no pot ser abans del primer.'; }
    if (n === 3) { if ($('#p_in').value.trim()) { afegir($('#p_in').value); $('#p_in').value = ''; } if (!W.pers.length) { $('#p_in').focus(); return 'Afegeix almenys una persona.'; } }
    if (n === 5) { if (!TL.subs.some(function(x){ return x.on; })) return 'Deixa almenys un tipus d’activitats i altres despeses.';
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
      config: { nom: nom, membres: W.pers.slice(), inici: ini, final: fi, colors: {}, colorsUsats: [], plataformes: VW.PLATAFORMES.slice(), propietari: correu, foto: W.foto, opcions: opcions(),
        subtipus: triats('subs'), tipusT: triats('tt'), tipusA: triats('ta') },
      transports: [], allotjaments: [], activitats: [], seq: {} }, tok, true)
      .then(function(v){ VW.recordar(id, v.auth, v.dekB64, nom, { foto: W.foto, inici: ini, final: fi });
        try { sessionStorage.setItem('vw-creador-' + id, '1'); } catch (e) { } v.publicar(); anar(id); })
      .catch(function(e){ b.disabled = false; $('#w_ant').disabled = false; b.textContent = 'Crear el viatge';
        if (/sessió de Google/.test(e.message)) { VW.sortirGoogle(); mostrar(1); }
        else if (/ja existeix|Ja hi ha/i.test(e.message)) { mostrar(2); $('#c_id').focus(); }
        $('#w_err').textContent = e.message; }); }
})();

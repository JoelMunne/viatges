/* =================== LES TARGETES DEL RESUM ===================
   Cada cosa té la seva targeta i ja ensenya el que importa, sense haver d'obrir res:
     «El viatge»: cada país (js/pais.js), el que queda per fer (js/perfer.js), els preparatius d'abans de marxar i el temps que hi farà
     «Els diners»: el que es gasta cada dia, el que costa dormir, les activitats i els comptes de cadascú
   Les que tenen més coses de les que hi caben s'obren a sobre, senceres, tocant-ne el títol */

/* o = { t: el títol, a: quina ajuda hi va, ob: si s'obre sencera, d: el que surt a la dreta del títol, cos, cl, at } */
function targeta(k, o){ var aj = !o.ob && AJUDES[o.a || o.t];
  return '<section class="tj tj-' + k + (o.cl ? ' ' + o.cl : '') + '" data-tj="' + k + '"' + (o.at || '') + '>' + (!o.t ? '' : '<header><h3>' + (o.ob ? '<button type="button" class="tj-ob" data-tjob="' + k + '" aria-haspopup="dialog"><span>' + o.t + '</span>' + CHEV + '</button>' : o.t + (aj ? ' ' + infoBtn(aj) : '')) + '</h3>' + (o.d || '') + '</header>') + o.cos + '</section>'; }
/* F = les files: les targetes que van de costat. Si una es queda sense parella, ocupa tota l'amplada */
function taulell(F){ var h = F.map(function(L){ L = L.filter(Boolean); return L.length === 1 ? L[0].replace('class="tj ', 'class="tj sola ') : L.join(''); }).join(''); return h ? '<div class="tjs">' + h + '</div>' : ''; }
/* el que queda per fer, dins d'un cercle que es va omplint */
function aro(f, n){ return n ? '<span class="tj-a" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.500"/><circle class="q" cx="18" cy="18" r="15.500" pathLength="100" stroke-dasharray="' + Math.round(f / n * 100) + ' 100"' + (f ? '' : ' style="opacity:0"') + '/></svg>' + (f === n ? ico('check') : '<b>' + (n - f) + '</b>') + '</span>' : ''; }
function fetes(L){ return L.filter(function(x){ return FETS[x]; }).length; }

/* ---------- abans de marxar: el que toca ara. En marcar-ho, se'n va i entra el següent ---------- */
var TJ_VIST = {};   // el que ja sortia a cada targeta: el que és nou, entra
function tjTasques(P, N){ var L = tasques(P, N), av = dn(SV.avui()); if (!L.length) return ''; var M = L.filter(function(x){ return x.id; }).map(function(x){ return x.id; }), f = fetes(M), Q = L.filter(function(x){ return !(x.id && FETS[x.id]); }).slice(0, 4);
  return targeta('ag', { t: av > (rang() || [0])[0] ? 'Durant el viatge' : 'Abans de marxar', ob: 1, d: aro(f, M.length), cos: (M.length && f === M.length ? '<p class="tj-fet">' + ico('check_circle') + 'Ho teniu tot fet</p>' : '') + llistaTasques(Q, av) }); }

/* ---------- el temps: cada lloc, de la nit al dia, i quant hi plou. En tocar-ne un (o passar-hi el cursor), tota la informació ---------- */
var TW_FET = false;   // ja s'ha demanat tot: el que no hagi arribat, no hi és
function tjTemps(N){ var W = llocsTemps(N).map(function(p){ return { c: p.c, i: p.i, s: TEMPS[clauTemps(p)] }; }).filter(function(x){ return x.s || !TW_FET; }), D = W.filter(function(x){ return x.s; }), n = W.length; if (!n) return '';
  var v = function(f){ return D.map(function(x){ return x.s[f]; }); }, a = D.length ? Math.min.apply(null, v('i')) - 1 : 0, b = D.length ? Math.max.apply(null, v('x')) + 1 : 30, am = b - a; if (am < 10) { a -= (10 - am) / 2; am = 10; }
  /* amb pocs llocs, una columna cadascun; amb més, una fila, que hi caben els noms sencers */
  return targeta('tw', { t: 'El temps', a: 'El temps que hi farà', cl: D.length && v('p').reduce(function(q, x){ return q + x; }, 0) / D.length > .5 ? 'mull' : '', cos: '<ul class="tj-w ' + (n < 5 ? 'cols' : n < 10 ? 'files ampla' : 'files') + '" style="--n:' + n + '">' + W.map(function(w){ var s = w.s, f = s && fraccio(s.p); if (!s) return '<li class="es"><b>' + esc(nomCurt(w.c)) + '</b><span class="tj-pl"></span><em></em><span class="tj-gr" style="--e:30%;--q:40%"><i></i></span><em></em></li>';
    return '<li tabindex="0" role="button" data-cw="' + w.i + '"><b>' + esc(nomCurt(w.c)) + '</b><span class="tj-pl" aria-hidden="true">' + gota(f[0] > 0) + f[0] + '/10</span><em class="tj-i" aria-hidden="true">' + s.i + '°</em><span class="tj-gr" style="--e:' + ((s.i - a) / am * 100).toFixed(1) + '%;--q:' + Math.max(9, (s.x - s.i) / am * 100).toFixed(1) + '%;--a:' + colorT(s.i) + ';--b:' + colorT(s.x) + '" aria-hidden="true"><i></i></span><em class="tj-x" aria-hidden="true">' + s.x + '°</em><span class="sr">' + s.x + '° de dia, ' + s.i + '° de nit, ' + (f[0] ? f[1] + ' hi plou' : 'gairebé mai hi plou') + '</span></li>'; }).join('') + '</ul>' }); }

/* ---------- la maleta: es va omplint amb el que s'hi posa, i porta enganxades les banderes d'on aneu ---------- */
var ADH = [[20, 48, -11], [60, 38, 9], [42, 68, 6], [66, 64, -8], [16, 71, 10], [39, 36, -5]];
function dibuixMaleta(p, P){ return '<span class="mla' + (p >= 1 ? ' plena' : '') + '" style="--p:' + p.toFixed(3) + '" aria-hidden="true"><svg viewBox="0 0 108 120"><defs><clipPath id="mla_c"><rect x="9" y="29" width="90" height="80" rx="16"/></clipPath></defs><path class="n" d="M37 30V13.500A5.500 5.500 0 0 1 42.500 8h23a5.500 5.500 0 0 1 5.500 5.500V30"/><rect class="r" x="23" y="105" width="14" height="11" rx="5"/><rect class="r" x="71" y="105" width="14" height="11" rx="5"/><rect class="b" x="9" y="29" width="90" height="80" rx="16"/><g clip-path="url(#mla_c)"><path class="ple" d="M9 29q11.250-4.500 22.500 0t22.500 0 22.500 0 22.500 0V120H9z"/></g><path class="s" d="M31.500 37v64M54 37v64M76.500 37v64"/><rect class="t" x="43" y="24.500" width="22" height="9" rx="4.500"/></svg>' +
    P.slice(0, ADH.length).map(function(x, i){ var a = ADH[i]; return '<i class="flag" style="left:' + a[0] + '%;top:' + a[1] + '%;transform:rotate(' + a[2] + 'deg);background-image:url(https://unpkg.com/flag-icons@7.2.3/flags/1x1/' + x.cc.toLowerCase() + '.svg)"></i>'; }).join('') + '</span>'; }
function tjMaleta(P, W){ if (!P.length || dn(SV.avui()) > (rang() || [0, 1e9])[1]) return ''; var M = maleta(P, W), f = fetes(M.map(function(x){ return 'm-' + x[0]; })), Q = M.filter(function(x){ return !FETS['m-' + x[0]]; }).slice(0, 4);
  return targeta('ml', { t: 'La maleta', ob: 1, d: aro(f, M.length), cos: '<div class="tj-ma">' + dibuixMaleta(f / M.length, paisosFora(P)) + (Q.length ? '<ul class="mlq">' + Q.map(function(x){ return '<li data-id="m-' + x[0] + '"><button type="button" role="checkbox" aria-checked="false" data-fetx="m-' + x[0] + '"><i aria-hidden="true">' + ico(x[1]) + '</i><span><b>' + esc(x[2]) + '</b><small>' + esc(x[3]) + '</small></span></button></li>'; }).join('') + '</ul>' : '<p class="tj-fet">' + ico('check_circle') + 'La teniu feta</p>') + '</div>' }); }

/* ---------- marcar des de la targeta: es veu fet un moment, se'n va i entra el que ve després ---------- */
var TJ_ESP = {};
function marcaTj(b){ var id = b.dataset.fetx, s = b.closest('.tj'), k = s.dataset.tj, li = b.closest('li'), ok = !FETS[id]; if (ok) FETS[id] = 1; else delete FETS[id]; memo('fets', JSON.stringify(FETS)); li.classList.toggle('fet', ok); b.setAttribute('aria-checked', ok); if (ok) b.classList.add('pop'); else b.classList.remove('pop');
  var g = k === 'ag' ? b : b.querySelector('i'); if (!g._ic) g._ic = g.innerHTML; g.innerHTML = ok ? ico('check') : g._ic; var a = s.querySelector('.tj-a'), P = paisosViatge(), M = k === 'ag' ? tasques(P, rutaIti()).filter(function(x){ return x.id; }).map(function(x){ return x.id; }) : maleta(P, dadesTemps(rutaIti())).map(function(x){ return 'm-' + x[0]; }), f = fetes(M); if (a) a.outerHTML = aro(f, M.length);
  var m = s.querySelector('.mla'); if (m) { m.style.setProperty('--p', (f / M.length).toFixed(3)); m.classList.toggle('plena', f === M.length); if (ok && !QUIET) { m.classList.remove('bot'); void m.offsetWidth; m.classList.add('bot'); } }
  clearTimeout(TJ_ESP[k]); TJ_ESP[k] = setTimeout(function(){ var L = $$('li.fet', s), fi = function(){ refaTj(k, true); }; if (!s.isConnected) return; if (!L.length || QUIET || !L[0].animate) { fi(); return; } s.style.minHeight = s.offsetHeight + 'px';   // mentre s'encongeix, la pàgina no es mou
    var c = m && m.getBoundingClientRect(); Promise.all(L.map(function(x){ var r = x.getBoundingClientRect(), y = k === 'ml' ? [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (c.left + c.width / 2 - r.left - r.width / 2) + 'px,' + (c.top + c.height * .6 - r.top - r.height / 2) + 'px) scale(.12)', opacity: 0 }] : [{ opacity: 1 }, { opacity: 0, transform: 'translateX(26px)' }]; x.style.overflow = 'hidden';
      return x.animate(y, { duration: k === 'ml' ? 420 : 240, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' }).finished.then(function(){ return x.animate([{ height: r.height + 'px', minHeight: 0, paddingTop: getComputedStyle(x).paddingTop, paddingBottom: getComputedStyle(x).paddingBottom }, { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0 }], { duration: 200, easing: 'ease', fill: 'forwards' }).finished; }); })).then(fi, fi); }, 620); }
/* torna a pintar una targeta. nou = el que abans no hi era, entra per sota */
function refaTj(k, nou){ var s = $('.tj-' + k); if (!s || TAB !== 'din' || RSV !== 'viatge' || !PI_M) return; var era = $$('[data-fetx],[data-pfok]', s).map(function(b){ return b.dataset.fetx || b.dataset.pfok; }), foc = s.contains(document.activeElement), P = paisosViatge(), N = rutaIti(), h = k === 'fa' ? targetaPerFer(N) : k === 'ag' ? tjTasques(P, N) : k === 'tw' ? tjTemps(N) : k === 'ml' ? tjMaleta(P, dadesTemps(N)) : tjPaisos(P); if (!h) { refaResum(); return; }
  if (s.classList.contains('sola')) h = h.replace('class="tj ', 'class="tj sola '); s.outerHTML = h; s = $('.tj-' + k); s.classList.add('re'); if (nou && !QUIET) $$('[data-fetx],[data-pfok]', s).forEach(function(b){ if (era.indexOf(b.dataset.fetx || b.dataset.pfok) < 0) b.closest('li').classList.add('entra-tj'); }); if (foc) { var b = s.querySelector('[data-fetx],.tj-ob'); if (b) b.focus({ preventScroll: true }); } }

/* ---------- la targeta, oberta i sencera ---------- */
var TJ_OB = '';
function cosTj(k){ var P = paisosViatge(), N = rutaIti(); return k === 'fa' ? cosPerFer(N) : k === 'ag' ? llistaTasques(tasques(P, N), dn(SV.avui())) : k === 'pa' ? cosPaisos(P) : llistaMaleta(maleta(P, dadesTemps(N))); }
function obreTj(k){ var F = paisosFora(paisosViatge()), t = k === 'fa' ? 'Per fer' : k === 'ag' ? (dn(SV.avui()) > (rang() || [0])[0] ? 'Durant el viatge' : 'Abans de marxar') : k === 'ml' ? 'La maleta' : F.length > 1 ? 'Cada país' : nomPais(F[0].cc); tancaInfo();
  obrirFull(t, '<section id="tj_f">' + cosTj(k) + '</section>', ''); TJ_OB = k; var sh = $('.sheet'); sh.classList.add('tjf', 'tjf-' + k); sh.querySelector('header h2').insertAdjacentHTML('beforeend', ' ' + infoBtn(AJUDES[k === 'pa' ? 'Cada país' : t])); if (k === 'pa') vidaFitxa(); }
function refaFitxaTj(){ var e = $('#tj_f'); if (!e || !TJ_OB) return; e.innerHTML = cosTj(TJ_OB); if (TJ_OB === 'pa') { vidaFitxa(); var t = $('#rp .rp-fl [aria-selected="true"]'), w = t && t.parentNode; if (w && w.scrollWidth > w.clientWidth) w.scrollLeft = t.offsetLeft - (w.clientWidth - t.offsetWidth) / 2; } }
var tancarAbansTj = tancar; tancar = function(){ var k = TJ_OB; TJ_OB = ''; tancarAbansTj.apply(this, arguments); if (k) refaResum(); };
/* del que s'hi toca a una altra pestanya: primer es tanca */
document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('.sheet.tjf [data-anarres],.sheet.tjf [data-anartab],.sheet.tjf [data-anar]')) tancar(); }, true);

/* ---------- «Els diners» ---------- */
function preuP(v){ return '<span class="tj-q"><b>' + eur(v) + '</b><small>per persona</small></span>'; }
function tjDies(qui){ var g = despesaDies(qui).length && grafDies(); return g ? targeta('di', { t: 'Despesa per dia' + (qui ? ' ' + esc(deN(qui)) : ''), a: 'Despesa per dia i persona', cos: g }) : ''; }
/* el que costa dormir a cada lloc. Si n'hi ha pocs, cadascun amb la seva foto gran */
function tjNits(){ var L = costPerLloc(), n = L.reduce(function(a, x){ return a + x.nits; }, 0); if (!n) return '';
  return targeta('ni', { t: 'Cost per nit', a: 'Cost per nit i persona a cada lloc', d: L.length > 1 ? preuP(L.reduce(function(a, x){ return a + x.a * x.nits; }, 0) / n) : '', cos: L.length > 4 ? barres(L.map(function(x){ return { n: nomCurt(x.c), s: plural(x.nits, 'nit', 'nits'), v: x.a, c: color(x.c), f: x.c }; })) : '<ul class="nf">' + L.map(function(x){ return '<li style="--c:' + fosc(color(x.c)) + '"><i data-fotoc="' + esc(x.c) + '" aria-hidden="true"></i><span><b>' + esc(nomCurt(x.c)) + '</b><small>' + plural(x.nits, 'nit', 'nits') + '</small></span><em><b>' + eur(x.a) + '</b><small>per nit</small></em></li>'; }).join('') + '</ul>' }); }
function tjActivitats(){ var L = llistaActivitats(), tots = TG_TOT.acR || L.length < 8; if (!L.length) return ''; return targeta('ac', { t: 'Activitats', a: 'Import de les activitats', d: preuP(L.reduce(function(a, x){ return a + x.v; }, 0)), cos: barres(L, tots ? 0 : 6) + (tots ? '' : '<button type="button" class="linkbtn tg-mes" data-tgmes="acR">Veure’n ' + (L.length - 6) + ' més</button>') }); }
/* cada persona, una cara amb el que li han de tornar o el que ha de pagar. En tocar-la, d'on surt */
var CP_SEL = '';
function tjPersones(){ var M = membres(); if (M.length < 2) return ''; var X = deutes(), R = comptesPersona(X); if (M.indexOf(CP_SEL) < 0) CP_SEL = '';
  var L = M.map(function(m, i){ var v = Math.round(R[m].saldo * 100) / 100; return { m: m, i: i, v: Math.abs(v) < RES_ES ? 0 : v }; }).sort(function(a, b){ return b.v - a.v || a.i - b.i; }), curt = function(v){ return eur(Math.abs(v) >= 100 ? Math.round(v) : v).replace(/,00(?=\D|$)/, ''); };
  return targeta('cp', { t: 'Comptes de cada persona', cos: '<div class="cpr" style="--n:' + L.length + ';--m:' + (L.length < 6 ? L.length : L.length < 11 ? Math.ceil(L.length / 2) : 5) + '">' + L.map(function(x){ var c = x.v > 0 ? 'pos' : x.v < 0 ? 'neg' : 'zero'; return '<button type="button" class="cpc ' + c + '" data-cpm="' + esc(x.m) + '" aria-pressed="' + (x.m === CP_SEL) + '">' + cara(x.m, x.v > 0 ? 'paga' : x.v < 0 ? 'ara' : 'fet') + '<b>' + esc(x.m) + '</b><span>' + (x.v ? (x.v > 0 ? '+' : '−') + curt(Math.abs(x.v)) : 'Al dia') + '</span></button>'; }).join('') + '</div>' + (CP_SEL ? comptesDe(CP_SEL, X, R[CP_SEL]) : '') +
    (X.ara.length + X.fi.length ? '<button type="button" class="linkbtn tg-mes" data-anartab="desp" data-vmset="deutes">Marcar pagaments a Despeses</button>' : '') }); }
function comptesDe(m, X, r){ var v = Math.round(r.saldo * 100) / 100, c = v >= RES_ES ? 'pos' : v <= -RES_ES ? 'neg' : 'zero', q = function(t, x, cl){ return '<span' + (cl ? ' class="' + cl + '"' : '') + '><small>' + t + '</small><b>' + x + '</b></span>'; };
  var seus = function(L, t){ return L.filter(function(d){ return d.de === m || d.a === m; }).sort(function(a, b){ return (b.de === m) - (a.de === m); }).map(function(d){ return '<li>' + cara(d.de === m ? d.a : d.de, d.de === m ? 'paga' : 'fi') + '<span>' + (d.de === m ? 'Paga a <b>' + esc(d.a) + '</b>' : '<b>' + esc(d.de) + '</b> li paga') + '<small>' + (d.L ? perQue(d.L) : t) + '</small></span><b>' + eur(d.q) + '</b></li>'; }).join(''); }, det = seus(X.fi, 'al final del viatge') + seus(X.ara, 'ara');
  return '<div class="cpd" role="region" aria-live="polite" aria-label="Comptes ' + esc(deN(m)) + '"><h4>' + esc(m) + '</h4><p>' + q('Li costa', eur(r.cost)) + q('Ha pagat', eur(r.pagat)) + (c === 'zero' ? q('Saldo', 'Al dia', c) : q(c === 'pos' ? 'Li han de tornar' : 'Ha de pagar', eur(Math.abs(v)), c)) + '</p>' + (det ? '<ul class="cp-d">' + det + '</ul>' : '') + '</div>'; }

/* de qui es veu el cost: la fila de cares es queda on era */
function triaQui(m){ var w = $('.mo-p'), x = w ? w.scrollLeft : 0; if (m === QUI_R) m = ''; QUI_R = m; repinta(); if ((w = $('.mo-p'))) { w.scrollLeft = x; var b = w.querySelector('[aria-pressed=true]'); if (b) { aLaVista(b); b.focus({ preventScroll: true }); } } }
/* quan ja es veu: les fotos dels llocs i, al gràfic, fora els noms que no hi caben sencers */
/* Cost per nit agrupa per ciutat. Prioritzem la portada pròpia i després l'estada més llarga. */
function fotosCostNit(){
  var dies = function(o){ return dn(o.sortida) - dn(o.entrada); };
  var propia = function(o){ return o.portada && o.portada.id; };
  var hotels = llista('allotjaments').filter(function(o){ return !o.pla && dies(o)>0; })
    .sort(function(a,b){ return Number(!!propia(b))-Number(!!propia(a)) || dies(b)-dies(a); });
  $$('.tj-ni [data-fotoc]').forEach(function(el){
    var ciutat = el.dataset.fotoc.toLowerCase();
    var L = hotels.filter(function(o){return String(o.ciutat||'').trim().toLowerCase()===ciutat;});
    function prova(i){
      if(!el.isConnected || i>=L.length)return;
      var o=L[i], id=propia(o), f=fotoHotel(o);
      function seguent(){prova(i+1);}
      function mostra(foto){
        if(!el.isConnected)return;
        if(!foto)return seguent();
        var img=new Image();
        img.alt='';img.referrerPolicy='no-referrer';img.decoding='async';
        img.onload=function(){if(el.isConnected){el.removeAttribute('data-fotoc');el.replaceChildren(img);el.title=o.nom||'';}};
        img.onerror=seguent;img.src=foto.u;
      }
      if(f)return mostra(f);
      (id ? cobPropia(id).then(function(u){return {u:u};}) : cobFotos(cobDe({o:o,k:'A'})).then(function(F){return F[0];})).then(mostra,seguent);
    }
    prova(0);
  });
}
function vidaDiners(){ fotosCostNit(); posaFotos(); $$('.dies-ll span').forEach(function(s){ var b = s.firstChild, n = s.title, W = n.split(/\s+/); if (!b) return;
    /* el nom sencer; si no hi cap, una mica més petit; si tampoc, «Gili T.»; i si no, «SIN». Si ni això, res: el color ja ho diu. Sempre en una línia */
    [[n, ''], [n, '11.5px'], W.length > 1 ? [W[0] + ' ' + W.slice(1).map(function(w){ return w.charAt(0) + '.'; }).join(' '), '12px'] : null, [sigla(n), '11.5px'], ['', '']].filter(Boolean).some(function(x){ b.textContent = x[0]; b.style.fontSize = x[1]; return b.scrollWidth <= s.clientWidth - 4; }); }); }

/* ---------- els clics ---------- */
document.addEventListener('click', function(e){ if (!paisViu() || !D || !e.target.closest) return; var q = e.target.closest('[data-rhq]'), b = e.target.closest('[data-tjob],[data-tjcc],[data-tjv]'); if (q) { triaQui(q.dataset.rhq); return; } if (!b) return; if (Date.now() - TP.sw < 400) return; if (b.dataset.tjob) obreTj(b.dataset.tjob); else if (b.dataset.tjcc) passaPais(b.dataset.tjcc, true); else { passaPais(RP_CC, true); passaVista(+b.dataset.tjv); } });
document.addEventListener('keydown', function(e){ var b = e.target.closest && e.target.closest('[data-tjcc]'), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!b || !d) return; e.preventDefault(); passaPais(paisDelCostat(d), true); var x = $('.tj-fl [aria-selected="true"]'); if (x) x.focus(); });

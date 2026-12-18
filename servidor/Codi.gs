/* ═════════════════════ Organitzador de viatges · servidor (Apps Script independent) ═════════════════════
   La web és a GitHub Pages (joelmunne.github.io/viatges). Aquest script no depèn de cap Excel:
   cada viatge es xifra al navegador amb la seva contrasenya i aquí només es guarden dades xifrades
   a Drive, a la carpeta «Viatges web (dades xifrades)» (una subcarpeta per viatge), i es comprova
   una clau derivada de la contrasenya.
   Si les propietats de l'script es perden (per exemple, en fer un script nou), les carpetes es tornen
   a trobar soles pel nom: «viatge » + els 12 primers caràcters del SHA-256 del nom del viatge.
   Sense la contrasenya no es pot llegir el contingut. L'única excepció és la recuperació (sempre activa):
   la clau del viatge es guarda a les propietats privades d'aquest script i només es torna al propietari,
   quan entra amb el seu compte de Google, perquè hi posi una contrasenya nova. */
const VW_CARPETA_ = 'Viatges web (dades xifrades)';
const VW_ID_ = /^[a-z0-9][a-z0-9-]{2,39}$/;
const VW_CLIENT_ = '942061935064-1vmhu6mhd3o0erqlulgoo8iomfgeliqm.apps.googleusercontent.com';   // inici de sessió amb Google de la web

/** Per comprovar que el servidor és en marxa: obre l'URL /exec al navegador. */
function doGet() { return ContentService.createTextOutput('Organitzador de viatges: el servidor funciona.'); }

function doPost(e) {
  let out;
  try { out = vwRuta_(JSON.parse((e && e.postData && e.postData.contents) || '{}')); }
  catch (err) { out = { error: String((err && err.message) || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function vwRuta_(p) {
  switch (p.a) {
    case 'sal': return vwSal_(p);
    case 'crear': return vwCrear_(p);
    case 'llegir': return vwLlegir_(p);
    case 'desar': return vwDesar_(p);
    case 'clau': return vwClau_(p);
    case 'pujar': return vwPujar_(p);
    case 'baixar': return vwBaixar_(p);
    case 'esborrar': return vwEsborrar_(p);
    case 'eliminar': return vwEliminar_(p);
    case 'creador': return vwCreador_(p);
    case 'custodia': return vwCustodia_(p);
    case 'recuperar': return vwRecuperar_(p);
    case 'restablir': return vwRestablir_(p);
    case 'pub': return vwPub_(p);
  }
  throw new Error('Petició desconeguda.');
}

function vwHex_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
/** Carpeta arrel de les dades. Si no se sap, es busca pel nom; només es crea quan cal (crear un viatge). */
function vwArrel_(crear) {
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('VW_ARREL');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { } }
  const it = DriveApp.getFoldersByName(VW_CARPETA_);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) { pr.setProperty('VW_ARREL', f.getId()); return f; } }
  if (crear === false) return null;
  const f = DriveApp.createFolder(VW_CARPETA_); pr.setProperty('VW_ARREL', f.getId()); return f;
}
function vwId_(id) { id = String(id || ''); if (!VW_ID_.test(id)) throw new Error('Nom de viatge incorrecte.'); return id; }
function vwCarpeta_(id) {
  const pr = PropertiesService.getScriptProperties(), h = vwHex_(vwId_(id)), fid = pr.getProperty('VW_' + h);
  if (fid) { try { const f = DriveApp.getFolderById(fid); if (!f.isTrashed()) return f; } catch (e) { } }
  // sense la propietat (script nou): es busca la carpeta del viatge pel nom dins l'arrel
  const arrel = vwArrel_(false); if (!arrel) return null;
  const it = arrel.getFoldersByName('viatge ' + h.slice(0, 12));
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed() && f.getFilesByName('viatge.json').hasNext()) { pr.setProperty('VW_' + h, f.getId()); return f; } }
  return null;
}
/** El fitxer viatge.json de la carpeta (l'identificador es recorda per no haver-lo de buscar cada cop). */
function vwFitxer_(carpeta, h) {
  const pr = PropertiesService.getScriptProperties(), k = 'VWJ_' + h, id = pr.getProperty(k);
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (e) { } }
  const it = carpeta.getFilesByName('viatge.json'); if (!it.hasNext()) throw new Error('El viatge està malmès.');
  const f = it.next(); pr.setProperty(k, f.getId()); return f;
}
function vwRegistre_(carpeta, id) {
  const f = vwFitxer_(carpeta, vwHex_(vwId_(id)));
  return { f, r: JSON.parse(f.getBlob().getDataAsString()) };
}
/* Còpia del registre a la memòria cau de l'script, per llegir de pressa. Només s'hi escriu amb el bloqueig agafat
   (en desar, o en llegir si el bloqueig està lliure), així mai hi pot quedar una versió més vella que la de Drive. */
function vwMemo_(h, r) { const c = CacheService.getScriptCache();
  try { const t = JSON.stringify(r); if (t.length < 95000) c.put('VWR_' + h, t, 21600); else c.remove('VWR_' + h); } catch (e) { c.remove('VWR_' + h); } }
function vwGuarda_(o) { o.f.setContent(JSON.stringify(o.r)); vwMemo_(o.h, o.r); }
/** Comprova la clau (amb límit d'intents fallits) i torna el registre (i, quan cal, la carpeta i el fitxer).
    fresc = llegir-lo de Drive (sempre que es vol escriure, amb el bloqueig agafat). */
function vwObrir_(p, fresc) {
  const h = vwHex_(vwId_(p.id)), cache = CacheService.getScriptCache(), k = 'VWF_' + h, n = Number(cache.get(k)) || 0;
  if (n >= 20) throw new Error('Massa intents fallits. Torna-ho a provar d’aquí a 15 minuts.');
  let carpeta = null, f = null, r = null;
  const o = { h,
    get carpeta() { if (!carpeta) { carpeta = vwCarpeta_(p.id); if (!carpeta) throw new Error('No existeix cap viatge amb aquest nom.'); } return carpeta; },
    get f() { if (!f) f = vwFitxer_(this.carpeta, h); return f; } };
  if (!fresc) { const c = cache.get('VWR_' + h); if (c) { try { r = JSON.parse(c); } catch (e) { r = null; } } }
  if (!r && !fresc) { const l = LockService.getScriptLock(); if (l.tryLock(0)) { try { r = JSON.parse(o.f.getBlob().getDataAsString()); vwMemo_(h, r); } finally { l.releaseLock(); } } }
  if (!r) r = JSON.parse(o.f.getBlob().getDataAsString());
  o.r = r;
  if (!p.auth || vwHex_(p.auth) !== r.ver) { cache.put(k, String(n + 1), 900); throw new Error('Contrasenya incorrecta.'); }
  return o;
}
/** Comprova un inici de sessió de Google de la web i en torna el correu. */
function vwGoogle_(tok) {
  if (!tok || typeof tok !== 'string' || tok.length > 4096) throw new Error('Cal iniciar la sessió amb Google.');
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(tok), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('La sessió de Google ha caducat. Torna a iniciar-la.');
  const j = JSON.parse(r.getContentText());
  if (j.aud !== VW_CLIENT_ || !/^(https:\/\/)?accounts\.google\.com$/.test(j.iss) || String(j.email_verified) !== 'true' || !j.email) throw new Error('La sessió de Google no és vàlida.');
  return String(j.email).toLowerCase();
}
/** El propietari d'un viatge és el compte de Google que el va crear (els antics, el propietari d'aquest script). */
function vwEsPropietari_(o, tok) {
  const prop = o.r.prop || vwHex_(String(Session.getEffectiveUser().getEmail()).toLowerCase());
  if (vwHex_(vwGoogle_(tok)) !== prop) throw new Error('Només el propietari del viatge hi pot entrar. Inicia la sessió amb el seu compte de Google.');
}
/** Nom i dates del viatge que es veuen abans d'escriure la contrasenya (els tria la web en desar la configuració). */
function vwPub_(p) {
  const x = p.pub || {}, txt = v => String(v || '').slice(0, 120), data = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
  return vwBloqueig_(() => { const o = vwObrir_(p, true); o.r.pub = { nom: txt(x.nom), inici: data(x.inici), final: data(x.final), foto: String(x.foto || '').replace(/[^a-z0-9-]/g, '').slice(0, 24) }; vwGuarda_(o); return { ok: true }; });
}
function vwCreador_(p) { const o = vwObrir_(p); vwEsPropietari_(o, p.google); return { ok: true }; }
function vwBloqueig_(fn) { const l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { l.releaseLock(); } }
function vwXifrat_(x) { if (!x || typeof x.iv !== 'string' || typeof x.ct !== 'string') throw new Error('Dades incorrectes.'); if (x.ct.length > 8 * 1024 * 1024) throw new Error('El viatge és massa gran.'); return { iv: x.iv, ct: x.ct }; }

function vwSal_(p) {
  const h = vwHex_(vwId_(p.id)), c = CacheService.getScriptCache().get('VWR_' + h);
  let r = null; if (c) { try { r = JSON.parse(c); } catch (e) { } }
  if (!r) { const carpeta = vwCarpeta_(p.id); if (!carpeta) throw new Error('No existeix cap viatge amb aquest nom.'); r = JSON.parse(vwFitxer_(carpeta, h).getBlob().getDataAsString()); }
  return { sal: r.sal, iter: r.iter, pub: r.pub || null, rec: !!vwClauGuardada_(p.id) };
}

function vwCrear_(p) {
  const id = vwId_(p.id), correu = vwGoogle_(p.google);
  if (!/^[0-9a-f]{64}$/.test(String(p.ver || '')) || typeof p.sal !== 'string' || !(p.iter >= 100000)) throw new Error('Dades incorrectes.');
  const cache = CacheService.getScriptCache(), n = Number(cache.get('VW_NOUS')) || 0;
  if (n >= 30) throw new Error('S’han creat massa viatges seguits. Torna-ho a provar d’aquí a una hora.');
  return vwBloqueig_(() => {
    if (vwCarpeta_(id)) throw new Error('Ja existeix un viatge amb aquest nom. Tria’n un altre.');
    const carpeta = vwArrel_().createFolder('viatge ' + vwHex_(id).slice(0, 12));
    const ara = new Date().toISOString();
    const fj = carpeta.createFile('viatge.json', JSON.stringify({ sal: p.sal, iter: p.iter, ver: p.ver, emb: vwXifrat_(p.emb), dades: vwXifrat_(p.dades), v: 1, prop: vwHex_(correu), creat: ara, canviat: ara }), 'application/json');
    PropertiesService.getScriptProperties().setProperty('VW_' + vwHex_(id), carpeta.getId());
    PropertiesService.getScriptProperties().setProperty('VWJ_' + vwHex_(id), fj.getId());
    if (VW_DEK_.test(String(p.custodia || ''))) PropertiesService.getScriptProperties().setProperty('VWC_' + vwHex_(id), p.custodia);
    cache.put('VW_NOUS', String(n + 1), 3600);
    return { v: 1 };
  });
}

function vwLlegir_(p) {
  const o = vwObrir_(p);
  if (p.si && Number(p.si) === o.r.v) return { v: o.r.v, igual: true };
  return { v: o.r.v, emb: o.r.emb, dades: o.r.dades };
}

function vwDesar_(p) {
  const dades = vwXifrat_(p.dades);
  return vwBloqueig_(() => {
    const o = vwObrir_(p, true);
    if (Number(p.v) !== o.r.v) return { conflicte: true, v: o.r.v };
    o.r.dades = dades; o.r.v += 1; o.r.canviat = new Date().toISOString();
    vwGuarda_(o);
    return { v: o.r.v };
  });
}

/** Canvi de contrasenya: les dades no canvien, només la clau que les obre. */
function vwClau_(p) {
  if (!/^[0-9a-f]{64}$/.test(String(p.nouVer || '')) || typeof p.sal !== 'string' || !(p.iter >= 100000)) throw new Error('Dades incorrectes.');
  const emb = vwXifrat_(p.emb);
  return vwBloqueig_(() => {
    const o = vwObrir_(p, true);
    vwEsPropietari_(o, p.google);
    o.r.sal = p.sal; o.r.iter = p.iter; o.r.ver = p.nouVer; o.r.emb = emb; o.r.canviat = new Date().toISOString();
    vwGuarda_(o);
    return { ok: true };
  });
}

/* ---------- recuperar la contrasenya amb el compte de Google del propietari ---------- */
const VW_DEK_ = /^[A-Za-z0-9+/]{43}=$/;   // clau de 32 bytes en base64
function vwClauGuardada_(id) { return PropertiesService.getScriptProperties().getProperty('VWC_' + vwHex_(vwId_(id))); }
/** El propietari, amb el viatge obert, guarda la clau del viatge perquè sempre es pugui recuperar. */
function vwCustodia_(p) {
  const o = vwObrir_(p); vwEsPropietari_(o, p.google);
  const pr = PropertiesService.getScriptProperties(), k = 'VWC_' + vwHex_(p.id);
  if (!VW_DEK_.test(String(p.dek || ''))) throw new Error('Dades incorrectes.');
  pr.setProperty(k, p.dek); return { ok: true, rec: true };
}
/** Sense contrasenya: només el propietari, amb Google, rep la clau per posar-n'hi una de nova. */
function vwRecuperar_(p) {
  const carpeta = vwCarpeta_(p.id); if (!carpeta) throw new Error('No existeix cap viatge amb aquest nom.');
  vwEsPropietari_({ r: vwRegistre_(carpeta, p.id).r }, p.google);
  const dek = vwClauGuardada_(p.id);
  if (!dek) throw new Error('Aquest viatge encara no té guardada la clau per recuperar-lo (es guarda sola el primer cop que el propietari entra a Configuració amb Google). Sense la contrasenya no es pot obrir.');
  return { dek: dek };
}
/** Contrasenya nova posada pel propietari (amb Google) sense saber l'antiga. */
function vwRestablir_(p) {
  if (!/^[0-9a-f]{64}$/.test(String(p.nouVer || '')) || typeof p.sal !== 'string' || !(p.iter >= 100000)) throw new Error('Dades incorrectes.');
  const emb = vwXifrat_(p.emb);
  return vwBloqueig_(() => {
    const carpeta = vwCarpeta_(p.id); if (!carpeta) throw new Error('No existeix cap viatge amb aquest nom.');
    const reg = vwRegistre_(carpeta, p.id); vwEsPropietari_({ r: reg.r }, p.google);
    if (!vwClauGuardada_(p.id)) throw new Error('Aquest viatge encara no té guardada la clau per recuperar-lo.');
    reg.r.sal = p.sal; reg.r.iter = p.iter; reg.r.ver = p.nouVer; reg.r.emb = emb; reg.r.canviat = new Date().toISOString();
    reg.f.setContent(JSON.stringify(reg.r)); vwMemo_(vwHex_(vwId_(p.id)), reg.r);
    CacheService.getScriptCache().remove('VWF_' + vwHex_(p.id));
    return { ok: true };
  });
}

function vwPujar_(p) {
  if (typeof p.dades !== 'string' || !p.dades) throw new Error('Falta l’arxiu.');
  if (p.dades.length > 22 * 1024 * 1024) throw new Error('L’arxiu és massa gran (màxim 15 MB).');
  const o = vwObrir_(p);
  const f = o.carpeta.createFile('arxiu-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8), p.dades, 'text/plain');
  return { fid: f.getId() };
}
function vwArxiu_(o, fid) {
  const f = DriveApp.getFileById(String(fid || ''));
  const pares = f.getParents(); if (!pares.hasNext() || pares.next().getId() !== o.carpeta.getId() || f.getName() === 'viatge.json') throw new Error('Arxiu incorrecte.');
  return f;
}
function vwBaixar_(p) { const o = vwObrir_(p); return { dades: vwArxiu_(o, p.fid).getBlob().getDataAsString() }; }
function vwEsborrar_(p) {
  const o = vwObrir_(p);
  (Array.isArray(p.fids) ? p.fids : []).slice(0, 200).forEach(fid => { try { vwArxiu_(o, fid).setTrashed(true); } catch (e) { } });
  return { ok: true };
}

/** Elimina tot el viatge (va a la paperera de Drive del propietari, d'on es pot recuperar 30 dies). */
function vwEliminar_(p) {
  if (p.confirma !== p.id) throw new Error('Cal confirmar el nom del viatge.');
  return vwBloqueig_(() => {
    const o = vwObrir_(p, true);
    vwEsPropietari_(o, p.google);
    o.carpeta.setTrashed(true); CacheService.getScriptCache().remove('VWR_' + o.h); PropertiesService.getScriptProperties().deleteProperty('VWJ_' + o.h);
    PropertiesService.getScriptProperties().deleteProperty('VW_' + vwHex_(p.id));
    PropertiesService.getScriptProperties().deleteProperty('VWC_' + vwHex_(p.id));
    return { ok: true };
  });
}

/** Per fer-lo servir des de l'editor: diu quants viatges troba a Drive. */
function comprovar() {
  const arrel = vwArrel_(false);
  if (!arrel) { Logger.log('No hi ha cap carpeta «' + VW_CARPETA_ + '» a Drive.'); return; }
  const it = arrel.getFolders(); let n = 0;
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed() && f.getFilesByName('viatge.json').hasNext()) n++; }
  Logger.log('Carpeta: ' + arrel.getUrl() + ' · viatges: ' + n);
}

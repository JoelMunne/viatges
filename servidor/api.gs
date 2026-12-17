/* ═════════════════════ API de la web de viatges (GitHub Pages) ═════════════════════
   Cada viatge es xifra al navegador amb la seva contrasenya: aquí només es guarden dades
   xifrades a Drive (una carpeta per viatge) i es comprova una clau derivada de la contrasenya.
   Ningú (tampoc aquest servidor) pot llegir el contingut sense la contrasenya. */
const VW_CARPETA_ = 'Viatges web (dades xifrades)';
const VW_EXPORT_ = '__EXPORT_TOKEN__';   // temporal: només per copiar el viatge de l'Excel a la web nova
const VW_ID_ = /^[a-z0-9][a-z0-9-]{2,39}$/;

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
    case 'exportar': return vwExportar_(p);
  }
  throw new Error('Petició desconeguda.');
}

function vwHex_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
function vwArrel_() {
  const pr = PropertiesService.getScriptProperties(), id = pr.getProperty('VW_ARREL');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { } }
  const f = DriveApp.createFolder(VW_CARPETA_); pr.setProperty('VW_ARREL', f.getId()); return f;
}
function vwId_(id) { id = String(id || ''); if (!VW_ID_.test(id)) throw new Error('Nom de viatge incorrecte.'); return id; }
function vwCarpeta_(id) {
  const fid = PropertiesService.getScriptProperties().getProperty('VW_' + vwHex_(vwId_(id)));
  if (!fid) return null;
  try { return DriveApp.getFolderById(fid); } catch (e) { return null; }
}
function vwRegistre_(carpeta) {
  const it = carpeta.getFilesByName('viatge.json'); if (!it.hasNext()) throw new Error('El viatge està malmès.');
  const f = it.next(); return { f, r: JSON.parse(f.getBlob().getDataAsString()) };
}
/** Comprova la clau (amb límit d'intents fallits) i torna la carpeta i el registre. */
function vwObrir_(p) {
  const carpeta = vwCarpeta_(p.id); if (!carpeta) throw new Error('No existeix cap viatge amb aquest nom.');
  const cache = CacheService.getScriptCache(), k = 'VWF_' + vwHex_(p.id), n = Number(cache.get(k)) || 0;
  if (n >= 20) throw new Error('Massa intents fallits. Torna-ho a provar d’aquí a 15 minuts.');
  const reg = vwRegistre_(carpeta);
  if (!p.auth || vwHex_(p.auth) !== reg.r.ver) { cache.put(k, String(n + 1), 900); throw new Error('Contrasenya incorrecta.'); }
  return { carpeta, f: reg.f, r: reg.r };
}
function vwBloqueig_(fn) { const l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { l.releaseLock(); } }
function vwXifrat_(x) { if (!x || typeof x.iv !== 'string' || typeof x.ct !== 'string') throw new Error('Dades incorrectes.'); if (x.ct.length > 8 * 1024 * 1024) throw new Error('El viatge és massa gran.'); return { iv: x.iv, ct: x.ct }; }

function vwSal_(p) {
  const carpeta = vwCarpeta_(p.id); if (!carpeta) throw new Error('No existeix cap viatge amb aquest nom.');
  const r = vwRegistre_(carpeta).r; return { sal: r.sal, iter: r.iter };
}

function vwCrear_(p) {
  const id = vwId_(p.id);
  if (!/^[0-9a-f]{64}$/.test(String(p.ver || '')) || typeof p.sal !== 'string' || !(p.iter >= 100000)) throw new Error('Dades incorrectes.');
  const cache = CacheService.getScriptCache(), n = Number(cache.get('VW_NOUS')) || 0;
  if (n >= 30) throw new Error('S’han creat massa viatges seguits. Torna-ho a provar d’aquí a una hora.');
  return vwBloqueig_(() => {
    if (vwCarpeta_(id)) throw new Error('Ja existeix un viatge amb aquest nom. Tria’n un altre.');
    const carpeta = vwArrel_().createFolder('viatge ' + vwHex_(id).slice(0, 12));
    const ara = new Date().toISOString();
    carpeta.createFile('viatge.json', JSON.stringify({ sal: p.sal, iter: p.iter, ver: p.ver, emb: vwXifrat_(p.emb), dades: vwXifrat_(p.dades), v: 1, creat: ara, canviat: ara }), 'application/json');
    PropertiesService.getScriptProperties().setProperty('VW_' + vwHex_(id), carpeta.getId());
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
    const o = vwObrir_(p);
    if (Number(p.v) !== o.r.v) return { conflicte: true, v: o.r.v };
    o.r.dades = dades; o.r.v += 1; o.r.canviat = new Date().toISOString();
    o.f.setContent(JSON.stringify(o.r));
    return { v: o.r.v };
  });
}

/** Canvi de contrasenya: les dades no canvien, només la clau que les obre. */
function vwClau_(p) {
  if (!/^[0-9a-f]{64}$/.test(String(p.nouVer || '')) || typeof p.sal !== 'string' || !(p.iter >= 100000)) throw new Error('Dades incorrectes.');
  const emb = vwXifrat_(p.emb);
  return vwBloqueig_(() => {
    const o = vwObrir_(p);
    o.r.sal = p.sal; o.r.iter = p.iter; o.r.ver = p.nouVer; o.r.emb = emb; o.r.canviat = new Date().toISOString();
    o.f.setContent(JSON.stringify(o.r));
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
    const o = vwObrir_(p);
    o.carpeta.setTrashed(true);
    PropertiesService.getScriptProperties().deleteProperty('VW_' + vwHex_(p.id));
    return { ok: true };
  });
}

/** Temporal: dona les dades i els arxius de l'Excel per copiar-les (xifrades) a la web nova. */
function vwExportar_(p) {
  if (!VW_EXPORT_ || VW_EXPORT_.indexOf('__') === 0 || p.token !== VW_EXPORT_) throw new Error('No autoritzat.');
  if (p.fid) return webObrirFitxer(p.fid);
  CacheService.getScriptCache().remove('WEB_DADES');
  return webDades();
}

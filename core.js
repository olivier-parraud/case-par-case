/* SuGoy — liseuse de BD et mangas case par case.
   core.js : réglages, stockage sur l'appareil, connexion Google, Google Drive, bibliothèque, synchronisation,
   couvertures, ouverture des tomes et détection des cases. */
'use strict';
/* ---------- Réglages ---------- */
const CLIENT_ID = '550871687539-1a6117ng62v9gtvmvhaoguktpbps1aqi.apps.googleusercontent.com';
const DEFAULT_ROOT = { id: '1IGeMbOajUZ-9hbGRyJ4NeV23KKcBQINM', name: 'Mangas : Comics' };
const SCOPES = 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.appdata';
const PROD = 'https://olivier-parraud.github.io/case-par-case/';
const REDIRECT = location.href.startsWith(PROD) ? PROD : location.origin + location.pathname;
const DRIVE = 'https://www.googleapis.com/drive/v3/';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/';
const FOLDER = 'application/vnd.google-apps.folder';
const SHORTCUT = 'application/vnd.google-apps.shortcut';
const ALL = 'supportsAllDrives=true&includeItemsFromAllDrives=true';
const VERSION = '5.6.2';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// LSV compte les changements enregistrés qui peuvent changer une page (pas les jetons, les files d'attente, l'heure de la dernière synchro…)
let LSV = 0;
const LS_QUIET = /^cpc:(tok|dirty|syncId|lastSync|state|return|silentFail|prepq|prepRelog|pending|hintSeen2|hintDone|email|tint|trOn|asrlive|lfStyle|lfSize|smode|lastRtl|part|lpart|chfil|cat:.*)$/;
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) {
    try {
      const j = JSON.stringify(v);
      if (!LS_QUIET.test(k)) { if (localStorage.getItem(k) === j) return; LSV++; } // la même valeur : rien ne change
      localStorage.setItem(k, j);
    } catch (e) {}
  },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} if (!LS_QUIET.test(k)) LSV++; }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const natural = (a, b) => a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtSize = (b) => b >= 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' Go' : Math.max(1, Math.round(b / 1e6)) + ' Mo';
const plural = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
const STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MOBILE = matchMedia('(pointer: coarse)').matches;
const TOME_RE = /\.(pdf|cbz|zip|cbr|rar|cb7|7z|mp4|m4a|m4b|mp3|aac|ogg|oga|opus|wav|flac)$/i;
const AUD_RE = /\.(mp4|m4a|m4b|mp3|aac|ogg|oga|opus|wav|flac)$/i;
const EPUB_RE = /\.epub$/i; // le texte d'un livre audio : un .epub posé dans son dossier
const SUB_RE = /\.(srt|vtt|lrc)$/i;
const IMG_RE = /\.(jpe?g|png|webp|gif|avif|bmp)$/i;
const ICON = {
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 7v9M8 12.5l4 4 4-4"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>',
  ring: (p) => '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="3"/><circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + (94.2 * p).toFixed(1) + ' 94.2" transform="rotate(-90 18 18)"/></svg>'
};

let toastT = 0;
function toast(msg, ms = 2800) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}

/* Réglages de l'appli, gardés sur l'appareil */
const SET_DEFAULT = { sync: true, mode: 'panel', dirManga: 'rtl', dirComics: 'ltr', anim: true, autoFs: false, hint: true, quality: 'std', cut: 'normal', closeup: true, keep: 2, wifi: false, theme: 'dark', paper: 'black',
  textSize: 20, textFont: 'serif', textJustify: false, speed: 1, transcribe: true, wordSync: true, asrModel: 'auto', skipBack: 15, skipFwd: 30 };
const SET = { ...SET_DEFAULT, ...ls.get('cpc:set', {}) };
function setSet(k, v) { SET[k] = v; ls.set('cpc:set', SET); }
let ROOT = ls.get('cpc:root', null) || DEFAULT_ROOT;
let AROOT = ls.get('cpc:aroot', null); // dossier des livres audio (facultatif)
let BROOT = ls.get('cpc:broot', null); // dossier des livres à lire, PDF (facultatif)
const ROOT_ID = DEFAULT_ROOT.id;

if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js?v=15';

/* ---------- Stockage sur l'appareil (IndexedDB) ---------- */
let dbP = null;
function idb() {
  if (!dbP) dbP = new Promise((res, rej) => {
    try {
      const r = indexedDB.open('casparcase', 2);
      r.onupgradeneeded = () => { const d = r.result; for (const n of ['files', 'meta', 'covers', 'books', 'trans']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  return dbP;
}
async function tx(name, mode, fn) {
  const d = await idb();
  return new Promise((res, rej) => {
    const t = d.transaction(name, mode), r = fn(t.objectStore(name));
    t.oncomplete = () => res(r ? r.result : undefined);
    t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
const idbGet = (n, k) => tx(n, 'readonly', (s) => s.get(k));
const idbPut = (n, k, v) => tx(n, 'readwrite', (s) => s.put(v, k));
const idbDel = (n, k) => tx(n, 'readwrite', (s) => s.delete(k));
const idbAll = (n) => tx(n, 'readonly', (s) => s.getAll());

const LOCAL = new Map(); // id -> { id, pinned, at, bytes, kind }
async function loadLocal() { try { for (const m of await idbAll('meta')) if (m && m.id) LOCAL.set(m.id, m); } catch (e) {} }
async function putLocal(id, data, pinned) {
  const bytes = data.blobs.reduce((s, b) => s + b.size, 0);
  await idbPut('files', id, { kind: data.kind, blobs: data.blobs });
  const m = { id, pinned, at: Date.now(), bytes, kind: data.kind };
  await idbPut('meta', id, m); LOCAL.set(id, m);
}
async function getLocal(id) {
  if (!LOCAL.has(id)) return null;
  try {
    const r = await idbGet('files', id);
    if (r) { const m = LOCAL.get(id); m.at = Date.now(); idbPut('meta', id, m).catch(() => {}); }
    return r || null;
  } catch (e) { return null; }
}
async function dropLocal(id) { try { await idbDel('files', id); await idbDel('meta', id); } catch (e) {} LOCAL.delete(id); }
// Les tomes ouverts sans être téléchargés restent en cache, mais seulement les deux derniers.
async function evict(keepId) {
  const tmp = [...LOCAL.values()].filter((m) => !m.pinned && m.id !== keepId).sort((a, b) => b.at - a.at);
  for (const m of tmp.slice(Math.max(0, +SET.keep || 0))) await dropLocal(m.id);
}
let persistAsked = false;
function persist() { if (persistAsked) return; persistAsked = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {} }

/* ---------- Connexion Google (redirection, compatible avec l'écran d'accueil d'iOS) ---------- */
const AUTH = { tok: ls.get('cpc:tok', null), email: ls.get('cpc:email', '') };
const tokenOk = () => !!(AUTH.tok && AUTH.tok.exp > Date.now() + 60000);
class NeedAuth extends Error {}
function login(silent, ret, extra) {
  const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
  ls.set('cpc:state', state); ls.set('cpc:return', ret || route());
  const p = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: REDIRECT, response_type: 'token', scope: SCOPES + (extra ? ' ' + extra : ''), include_granted_scopes: 'true', state });
  if (AUTH.email) p.set('login_hint', AUTH.email);
  if (silent) p.set('prompt', 'none');
  location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + p;
}
function handleRedirect() {
  const h = location.hash;
  if (!/access_token=|error=/.test(h)) return null;
  const q = new URLSearchParams(h.slice(1));
  history.replaceState(null, '', location.pathname + location.search);
  const st = ls.get('cpc:state', null); ls.del('cpc:state');
  if (!st || q.get('state') !== st) return 'state';
  if (q.get('error')) { ls.set('cpc:silentFail', Date.now()); return q.get('error'); }
  AUTH.tok = { v: q.get('access_token'), exp: Date.now() + (+q.get('expires_in') || 3600) * 1000, sc: q.get('scope') || '' };
  ls.set('cpc:tok', AUTH.tok); ls.set('cpc:everIn', true); ls.del('cpc:silentFail');
  if (window.shareToken) setTimeout(shareToken, 0);
  return 'ok';
}
async function logout() {
  const t = AUTH.tok && AUTH.tok.v;
  AUTH.tok = null; AUTH.email = '';
  if (window.shareToken) shareToken();
  ls.del('cpc:tok'); ls.del('cpc:email'); ls.set('cpc:everIn', false); ls.del('cpc:syncId');
  if (t) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST' }).catch(() => {});
  if (window.onAuthChange) onAuthChange();
}

/* ---------- Google Drive ---------- */
async function api(path, opts = {}, base = DRIVE) {
  if (!tokenOk()) throw new NeedAuth();
  const r = await fetch(base + path, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + AUTH.tok.v } });
  if (r.status === 401) { AUTH.tok = null; ls.del('cpc:tok'); throw new NeedAuth(); }
  if (!r.ok) { const e = new Error('Drive ' + r.status); e.status = r.status; throw e; }
  return r;
}
async function listChildren(id) {
  const out = []; let pt = '';
  do {
    const q = encodeURIComponent(`'${id}' in parents and trashed=false`);
    const j = await (await api(`files?q=${q}&fields=nextPageToken,files(id,name,mimeType,size,thumbnailLink,shortcutDetails(targetId,targetMimeType))&pageSize=1000&${ALL}${pt ? '&pageToken=' + pt : ''}`)).json();
    out.push(...(j.files || [])); pt = j.nextPageToken || '';
  } while (pt);
  // Un raccourci (par exemple vers un dossier partagé depuis un autre compte) est suivi jusqu'à sa cible
  return out.map((f) => f.mimeType === SHORTCUT && f.shortcutDetails
    ? { id: f.shortcutDetails.targetId, name: f.name, mimeType: f.shortcutDetails.targetMimeType, size: 0, thumbnailLink: '' } : f);
}
async function fetchMe() {
  try {
    const j = await (await api('about?fields=user(emailAddress)')).json();
    AUTH.email = (j.user && j.user.emailAddress) || ''; ls.set('cpc:email', AUTH.email);
  } catch (e) {}
}
async function fetchBlob(id, size, onp, signal) {
  const r = await api(`files/${id}?alt=media&supportsAllDrives=true`, { signal });
  const total = +size || +r.headers.get('content-length') || 0;
  if (!r.body || !total) { const b = await r.blob(); onp(1); return b; }
  const rd = r.body.getReader(), parts = []; let got = 0, chunks = [], held = 0; // regroupés au fur et à mesure : 300 Mo ne restent pas en mémoire vive
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    chunks.push(value); got += value.length; held += value.length; onp(Math.min(1, got / total));
    if (held > 8e6) { parts.push(new Blob(chunks)); chunks = []; held = 0; }
  }
  return new Blob(parts.concat(chunks));
}
async function fetchTome(t, onp, signal) {
  if (t.kind === 'dir') {
    const kids = (await listChildren(t.id)).filter((k) => IMG_RE.test(k.name)).sort((a, b) => natural(a.name, b.name));
    if (!kids.length) throw new Error('Aucune image dans « ' + t.title + ' ».');
    const blobs = [];
    for (let i = 0; i < kids.length; i++) { blobs.push(await fetchBlob(kids[i].id, kids[i].size, () => {}, signal)); onp((i + 1) / kids.length); }
    return { kind: 'imgs', blobs };
  }
  return { kind: t.kind, blobs: [await fetchBlob(t.id, t.size, onp, signal)] };
}

// PDF lu directement dans le Drive, morceau par morceau (requêtes Range) : pas besoin de télécharger 200 Mo
async function rangePdf(t) {
  if (!window.pdfjsLib) throw new Error("Le lecteur PDF n'a pas pu se charger.");
  let size = +t.size || 0;
  if (!size) size = +((await (await api(`files/${t.id}?fields=size&supportsAllDrives=true`)).json()).size) || 0;
  if (!size) throw new Error('taille');
  const get = async (b, e, k = 0) => {
    try {
      const r = await api(`files/${t.id}?alt=media&supportsAllDrives=true`, { headers: { Range: `bytes=${b}-${e - 1}` } });
      const buf = new Uint8Array(await r.arrayBuffer());
      return r.status === 200 && buf.length === size ? buf.subarray(b, e) : buf;
    } catch (err) {
      if (err instanceof NeedAuth || k >= 2) throw err;
      await sleep(800 * (k + 1)); return get(b, e, k + 1);
    }
  };
  const tr = new pdfjsLib.PDFDataRangeTransport(size, await get(0, Math.min(size, 262144)));
  tr.requestDataRange = (b, e) => { get(b, e).then((d) => tr.onDataRange(b, d)).catch((err) => { tr.failed = err; if (tr.onFail) tr.onFail(err); }); };
  const pdf = await pdfjsLib.getDocument({ range: tr, disableAutoFetch: true, disableStream: true, rangeChunkSize: 262144, isEvalSupported: false }).promise;
  pdf._tr = tr;
  return pdf;
}

/* ---------- Bibliothèque ---------- */
const kindOf = (n, mt) => (/\.pdf$/i.test(n) || mt === 'application/pdf') ? 'pdf' : /\.(cbz|zip)$/i.test(n) ? 'zip' : /\.(cbr|rar|cb7|7z)$/i.test(n) ? 'rar'
  : (AUD_RE.test(n) || /^audio\//.test(mt || '')) ? 'audio' : null;
// les étiquettes entre crochets des fichiers téléchargés (« [Comics Fr] », « [Digital-1920] ») ne font pas partie du titre
const cleanTitle = (n) => { const c = n.replace(TOME_RE, '').replace(/_+/g, ' '), t = c.replace(/\[[^\]]*\]/g, ' '); return (t.trim() ? t : c).replace(/\s+/g, ' ').replace(/^\s*[-–]\s*|\s*[-–]\s*$/g, '').trim(); };
const seriesName = (n) => cleanTitle(n).replace(/\s*[\[(]?\b(pdf|cbz|cbr|fr|vf)\b[\])]?\s*$/i, '').trim() || cleanTitle(n);
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// « Invincible - Tome 01 - Affaires de famille » dans la série Invincible -> { title: « Tome 1 », sub: « Affaires de famille » }
function tomeLabel(name, series) {
  let n = cleanTitle(name);
  if (series) n = n.replace(new RegExp('^' + reEsc(series) + '\\s*[-–:]?\\s*', 'i'), '');
  const m = n.match(/^(?:tome|t\.?|vol(?:ume)?\.?|n°|#)\s*0*(\d+)\s*(?:[-–:.]\s*(.*))?$/i);
  if (m) return { title: 'Tome ' + m[1], sub: (m[2] || '').trim() };
  const c = n.match(/^(?:chapitre|chap\.?|ch\.?|partie|part|piste|track|cd|disque|disc)\s*0*(\d+)\s*(?:[-–:.]\s*(.*))?$/i) || n.match(/^0*(\d{1,3})\s*[-–._]\s*(.+)$/);
  if (c) return { title: 'Chapitre ' + c[1], sub: (c[2] || '').trim() };
  return { title: n || cleanTitle(name), sub: '' };
}
const fullTitle = (t) => t.title + (t.sub ? ' · ' + t.sub : '');
let LIB = ls.get('cpc:lib', null); // { series: [{ id, title, tomes: [{ id, title, kind, size, thumb, s }] }], at }
const TOMES = new Map();
const SIDX = new Map();
let LIBSIG = '';
function indexLib() {
  TOMES.clear(); SIDX.clear(); let h = 0;
  const mix = (x) => { x = String(x); for (let i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) | 0; };
  for (const s of (LIB && LIB.series) || []) {
    SIDX.set(s.id, s); mix(s.id); mix(s.title); mix(s.path || ''); if (s.epub) mix(s.epub);
    for (const t of s.tomes) { TOMES.set(t.id, t); mix(t.id); mix(t.title); mix(t.sub || ''); }
  }
  LIBSIG = (LIB ? LIB.series.length : 0) + ':' + h;
}
const seriesOf = (id) => SIDX.get(id) || null;
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); })); }

let refreshing = false, statusMsg = '';
async function scanRoot(rootId, rootName, audioRoot, bookRoot) {
  const root = await listChildren(rootId);
  const series = [], loose = [];
  const mk = (f, k, sname) => ({ id: f.id, ...tomeLabel(f.name, sname), kind: k, size: +f.size || 0, thumb: k === 'audio' ? '' : f.thumbnailLink || '', ...(k === 'audio' ? { name: f.name, mime: f.mimeType } : {}) });
  const subsOf = (files) => { const m = new Map(); for (const f of files) if (SUB_RE.test(f.name)) m.set(f.name.replace(/\.[^.]+$/, '').toLowerCase(), f.id); return m; };
  const rootSubs = subsOf(root);
  for (const f of root) {
    const k = kindOf(f.name, f.mimeType); if (!k) continue;
    if (k === 'audio') { // un fichier audio seul = un livre audio
      const title = seriesName(f.name), t = { ...mk(f, k, ''), title: 'Livre complet', sub: '', subId: rootSubs.get(f.name.replace(/\.[^.]+$/, '').toLowerCase()) || null };
      const ep = root.find((x) => EPUB_RE.test(x.name) && x.name.replace(/\.[^.]+$/, '').toLowerCase() === f.name.replace(/\.[^.]+$/, '').toLowerCase());
      series.push({ id: f.id + ':b', title, tomes: [t], audio: true, ...(ep ? { epub: ep.id } : {}) });
    } else if (bookRoot) { // dossier des livres : un PDF seul = un livre
      series.push({ id: f.id + ':b', title: seriesName(f.name), tomes: [{ ...mk(f, k, ''), title: 'Livre complet', sub: '' }], book: true });
    } else loose.push(mk(f, k, ''));
  }
  // Nom d'un livre rangé dans un sous-dossier : « Harry Potter › T1 - L'Ecole des Sorciers » → « Harry Potter 1 – L'Ecole des Sorciers »
  const nested = (prefix, name) => {
    const n = seriesName(name); if (!prefix || n.toLowerCase().startsWith(prefix.toLowerCase())) return { title: n, q: n };
    const m = n.match(/^(?:t|tome|vol(?:ume)?\.?|livre|book|n°|#)?\s*0*(\d+)\s*(?:[-–:.]\s*(.*))?$/i);
    if (m) return { title: prefix + ' ' + m[1] + (m[2] ? ' – ' + m[2].trim() : ''), q: prefix + ' ' + (m[2] || m[1]).trim() };
    return { title: prefix + ' – ' + n, q: prefix + ' ' + n };
  };
  const scanFolder = async (f, prefix, depth) => {
    const kids = await listChildren(f.id), tomes = [], nm = nested(prefix, f.name), sname = nm.title, subs = subsOf(kids);
    for (const k of kids) {
      const kd = kindOf(k.name, k.mimeType);
      if (kd) tomes.push({ ...mk(k, kd, seriesName(f.name)), key: k.name, subId: kd === 'audio' ? subs.get(k.name.replace(/\.[^.]+$/, '').toLowerCase()) || null : undefined });
      else if (k.mimeType === FOLDER) tomes.push({ id: k.id, ...tomeLabel(k.name, sname), kind: 'dir', size: 0, thumb: '', key: k.name, raw: k });
    }
    // Dossier des livres audio : un dossier sans fichier audio qui contient des sous-dossiers = une collection (un livre par sous-dossier)
    if (audioRoot && depth < 3 && !tomes.some((t) => t.kind === 'audio')) {
      const dirs = tomes.filter((t) => t.kind === 'dir').map((t) => t.raw);
      if (dirs.length) { const before = series.length; await pool(dirs, 4, (d) => scanFolder(d, sname, depth + 1)); if (series.length > before) return; }
    }
    if (!tomes.length && kids.some((k) => IMG_RE.test(k.name))) tomes.push({ id: f.id, title: sname, sub: '', kind: 'dir', size: 0, thumb: '', key: f.name });
    if (tomes.length) {
      tomes.sort((a, b) => natural(a.key, b.key)); for (const t of tomes) { delete t.key; delete t.raw; if (t.subId === undefined) delete t.subId; }
      const audio = tomes.filter((t) => t.kind === 'audio').length > tomes.length / 2;
      if (audio && tomes.length === 1) { tomes[0].title = 'Livre complet'; tomes[0].sub = ''; }
      const ep = audio && kids.find((k) => EPUB_RE.test(k.name));
      series.push({ id: f.id, title: sname, tomes, audio, ...(ep ? { epub: ep.id } : {}), ...(bookRoot ? { book: true } : {}), ...(prefix ? { q: nm.q, group: prefix } : {}) });
    }
  };
  await pool(root.filter((f) => f.mimeType === FOLDER), 4, (f) => scanFolder(f, '', 0));
  if (loose.length) { loose.sort((a, b) => natural(a.title, b.title)); series.push({ id: rootId, title: 'Divers', tomes: loose }); }
  return series;
}
/* ---------- Bibliothèque rangée en dossiers (éditeur › personnage › série, événements…) ----------
   Tout l'arbre est lu d'un coup (requêtes groupées par niveau), puis chaque dossier est reconnu :
   - un dossier qui contient des BD (cbz, cbr, pdf…) est une série ;
   - un dossier qui ne contient que des images est un tome (ou un one-shot) ;
   - un dossier qui ne contient que des dossiers est un rayon (Marvel, Personnages, Spider-Man…) : on y descend ;
   - un événement (dossiers « Prérequis », « Prélude », « Main Event »…) devient une seule série, dans l'ordre de lecture ;
   - les petits fichiers .txt (« 4.Howard the Duck #4.txt ») marquent un numéro absent du Drive, à sa place dans l'ordre. */
/* ---------- Kiosque : magazines rangés « Strange (#335) », « Hulk S3 (#22+3 HS) », « Avengers HS », « Civil War_Extra »… ---------- */
const KIOSK_RE = /kiosque|\bmagazines?\b|\bpresse\b|\brevues\b|p[ée]riodiques/i;
const nrmKey = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
const MONTH_RE = /\b(janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)\s+((?:19|20)\d{2})\b/i;
const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
// « Juillet 2013 » -> mois compté depuis l'an 0 (pour trier) ; une année seule compte pour janvier
function magDate(s) {
  const m = String(s || '').match(MONTH_RE);
  if (m) return +m[2] * 12 + MONTHS.indexOf(nrmKey(m[1]));
  const y = String(s || '').match(/\b((?:19|20)\d{2})\b/);
  return y ? +y[1] * 12 : null;
}
// Nom d'un magazine sans ses mentions de rangement : « Marvel Universe HS S2 » -> { base: « Marvel Universe », vol: 2, hs: true }
function magName(raw) {
  let s = String(raw).replace(/_+/g, ' ').replace(/\((?:[^)]*#[^)]*|\s*manque[^)]*)\)/gi, ' ').replace(/\s+/g, ' ').trim();
  const o = { vol: null, hs: false, sp: false, extra: false };
  const mid = s.match(/^(.+?)\s+S(\d{1,2})\s+-\s+(.+)$/); // « Fresh Start S2 - Avengers »
  if (mid) { o.vol = +mid[2]; s = mid[1] + ' - ' + mid[3]; }
  for (let k = 0; k < 5; k++) {
    let m;
    if ((m = s.match(/^(.+?)\s+(?:H\.?\s?S\.?|Hors[\s-]*S[ée]ries?)$/i))) { o.hs = true; s = m[1]; continue; }
    if ((m = s.match(/^(.+?)\s+SP\.?$/))) { o.sp = true; s = m[1]; continue; }
    if ((m = s.match(/^(.+?)\s+S(\d{1,2})$/))) { o.vol = o.vol || +m[2]; s = m[1]; continue; }
    if ((m = s.match(/^(.+?)\s+Extra$/i))) { o.extra = true; s = m[1]; continue; }
    break;
  }
  o.base = s.trim();
  return o;
}
// Un numéro : « Avengers S4 H.S. 03 - Mars 2014.cbz » -> { base: « Avengers », vol: 4, hs: true, num: 3, sub: « Mars 2014 » }
function magIssue(file) {
  const stem = file.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  // le numéro peut porter « Bis », une décimale ou une seconde numérotation : « Strange 336 (01) (Extra 03) - Mai 2010 »
  let m = stem.match(/^(.*?)\s+0*(\d{1,4}(?:[.,]\d+)?(?:\s*(?:bis|ter)\b)?)((?:\s*\([^)]*\))*)\s+-\s+(.+)$/i);
  if (m && m[1]) return { ...magName(m[1]), num: parseFloat(m[2].replace(',', '.')), numLabel: (m[2].replace(/\s+/g, ' ').toLowerCase() + (m[3] ? ' ' + m[3].trim().replace(/\s+/g, ' ') : '')).trim(), name: '', sub: m[4].trim(), date: magDate(m[4]) };
  m = stem.match(/^(.*?)\s+-\s+(.+)$/); // « Wolverine Spécial - Avril 2009 » : un numéro unique
  if (m && magDate(m[2]) != null) return { ...magName(m[1]), num: null, name: m[1].trim(), sub: m[2].trim(), date: magDate(m[2]) };
  return { ...magName(stem), num: null, name: stem, sub: '', date: null };
}
// Les grands événements Marvel / DC, avec leur année de parution US (pour les lire dans l'ordre)
const EVENTS = [
  [/house of m\b/i, 'House of M', 2005], [/civil war (ii|2)\b/i, 'Civil War II', 2016], [/civil war/i, 'Civil War', 2006],
  [/world war hulk/i, 'World War Hulk', 2007], [/secret invasion/i, 'Secret Invasion', 2008], [/dark reign/i, 'Dark Reign', 2009],
  [/^siege\b|\bsiege$/i, 'Siege', 2010], [/fear itself/i, 'Fear Itself', 2011], [/avengers\s*(vs\.?|versus|contre)\s*x-?men|x-sanction|\bavx\b/i, 'Avengers vs X-Men', 2012],
  [/age of ultron/i, 'Age of Ultron', 2013], [/infinity wars/i, 'Infinity Wars', 2018], [/^infinity\b(?! gauntlet| crusade| war)/i, 'Infinity', 2013],
  [/original sin/i, 'Original Sin', 2014], [/spider-?verse/i, 'Spider-Verse', 2014], [/secret wars?\b/i, 'Secret Wars', 2015],
  [/clone conspiracy|conspiration des clones/i, 'The Clone Conspiracy', 2016], [/inhumans?\s*(vs\.?|versus|contre)\s*x-?men/i, 'Inhumans vs X-Men', 2016],
  [/monsters unleashed|monstres attaquent/i, 'Monsters Unleashed', 2017], [/secret empire/i, 'Secret Empire', 2017], [/\bgenerations\b/i, 'Generations', 2017],
  [/spider-?geddon/i, 'Spider-Geddon', 2018], [/war of the realms|guerre des royaumes/i, 'War of the Realms', 2019],
  [/absolute carnage/i, 'Absolute Carnage', 2019], [/house of x|powers of x/i, 'House of X', 2019], [/king in black/i, 'King in Black', 2020],
  [/croisade cosmique|infinity crusade/i, 'Croisade cosmique', 1993], [/guerre du pouvoir|infinity war\b/i, 'Infinity War', 1992],
  [/dc\s*vs\.?\s*marvel|marvel\s*vs\.?\s*dc/i, 'DC vs Marvel', 1996], [/jla[\s/-]*avengers/i, 'JLA / Avengers', 2003], [/venom[\s,]*inc\b/i, 'Venom Inc.', 2017]
];
// L'événement dont parle un titre ; s'il y en a plusieurs (« Secret Wars - Civil War »), celui qui vient en premier dans le titre
function eventOf(name) {
  let best = null, at = 1e9;
  const n = String(name || '').replace(/_+/g, ' ');
  for (const [re, ev, year] of EVENTS) { const m = n.match(re); if (m && m.index < at) { at = m.index; best = { name: ev, year, re, end: m.index + m[0].length }; } }
  return best;
}
const SECTION_RE = /^(main[\s-]*event|[ée]v[ée]nement(\s+principal)?|pr[ée]lude|prologue|pr[ée]-?requis.*|prerequisites?|lecture(s)?\s+conseill[ée]e?s?|[àa]\s+lire\s+avant|tie-?ins?|crossover|[ée]pilogue|aftermath|cons[ée]quences?|arc\s*\d+|partie\s*\d+|part\s*\d+|vol(ume)?\.?\s*\d+|tome\s*\d+|saison\s*\d+|season\s*\d+|cycle\s*\d+|book\s*\d+|act[e]?\s*\d+|phase\s*\d+)$/i;
const SECTION_RANK = (n) => /pr[ée]-?requis|prerequisite|conseill|lire\s+avant/i.test(n) ? 0 : /pr[ée]lude|prologue/i.test(n) ? 1 : /main|principal|^[ée]v[ée]nement$/i.test(n) ? 2 : /tie-?in|crossover/i.test(n) ? 3 : /[ée]pilogue|aftermath|cons[ée]quence/i.test(n) ? 4 : 2.5;
const SHELF_RE = /^(comics?|bd|mangas?|marvel|dc|dc comics|image|dark horse|personnages?|[ée]v[ée]nements?|events?|s[ée]ries|h[ée]ros|heroes|characters?|divers|autres?)$/i;
// « 19..Venom v4#16 » → { title: « Venom v4 #16 » } ; « Atlantis Attacks #1 » dans la série Atlantis Attacks → « N° 1 »
function comicLabel(name, sname, manga) {
  let n = cleanTitle(name).replace(/\.(txt|nfo)$/i, '').replace(/^\s*\d{1,4}\s*\.+\s*/, '').replace(/\s*#\s*/g, ' #').replace(/\s+/g, ' ').trim();
  if (sname) {
    // préfixe d'équipe de scan collé au titre : « zZzMonster - … » dans la série Monster
    const at = n.toLowerCase().indexOf(sname.toLowerCase());
    if (at > 0 && at <= 6 && /^[a-z0-9]{1,6}[\s._-]*$/i.test(n.slice(0, at))) n = n.slice(at);
    const r = n.replace(new RegExp('^' + reEsc(sname) + '\\s*[-–:]?\\s*', 'i'), ''); if (r && r !== n) n = r;
  }
  const m = n.match(/^(?:v\d+\s*)?(?:#|n°|no\.?|tome|t\.?|vol(?:ume)?\.?)\s*0*(\d+)\s*(?:[-–:.]\s*(.*))?$/i);
  if (m) return { title: (/tome|t\.?|vol/i.test(n) ? 'Tome ' : 'N° ') + m[1], sub: (m[2] || '').trim() };
  const a = n.match(/^0*(\d{1,3})\s+[-–]\s+(.+)$/); // « 01 - Affaires de famille » : un album numéroté
  if (a) return { title: 'Tome ' + a[1], sub: a[2].trim() };
  if (!manga) return { title: n.replace(/^#/, 'N° ') || cleanTitle(name), sub: '' };
  // mangas : le numéro de tome se cache parfois en fin de nom
  const edi = (x) => x.replace(/\s*[-–_]\s*\d{1,3}$/, '').replace(/^[\s\-–:._]+|[\s\-–:._]+$/g, '').trim();
  // « Intégrale Deluxe - 04T-01 », « Perfect Edition T.03 » : le tome est le numéro après le T
  const tt = n.match(/^(.*?)(?:^|[\s\-–_.]|\d)T(?:ome)?[\s._-]*0*(\d{1,3})$/i);
  if (tt) return { title: 'Tome ' + tt[2], sub: edi(tt[1]) };
  // « Intégrale Deluxe - 04 » : le numéro final, après un tiret
  const tr = n.match(/^(.*?)\s*[-–_]\s*0*(\d{1,3})$/);
  if (tr && tr[1]) return { title: 'Tome ' + tr[2], sub: edi(tr[1]) };
  return { title: n.replace(/^#/, 'N° ') || cleanTitle(name), sub: '' };
}
async function scanTree(rootId) {
  const N = new Map(); N.set(rootId, { id: rootId, name: '', parent: null, dirs: [], files: [], imgs: 0, notes: [], subs: [] });
  let level = [rootId];
  while (level.length) {
    const next = [];
    for (let i = 0; i < level.length; i += 30) {
      const ids = level.slice(i, i + 30); let pt = '';
      do {
        const q = encodeURIComponent('(' + ids.map((x) => `'${x}' in parents`).join(' or ') + ') and trashed=false');
        const j = await (await api(`files?q=${q}&fields=nextPageToken,files(id,name,mimeType,size,thumbnailLink,parents,shortcutDetails(targetId,targetMimeType))&pageSize=1000&${ALL}${pt ? '&pageToken=' + pt : ''}`)).json();
        for (let f of j.files || []) {
          const par = N.get((f.parents || [])[0]); if (!par) continue;
          if (f.shortcutDetails) f = { ...f, id: f.shortcutDetails.targetId, mimeType: f.shortcutDetails.targetMimeType };
          if (f.mimeType === FOLDER) { if (N.has(f.id)) continue; N.set(f.id, { id: f.id, name: f.name, parent: par, dirs: [], files: [], imgs: 0, notes: [], subs: [] }); par.dirs.push(f.id); next.push(f.id); }
          else if (/^image\//.test(f.mimeType) || IMG_RE.test(f.name)) par.imgs++;
          else if (/\.txt$/i.test(f.name)) par.notes.push(f);
          else if (SUB_RE.test(f.name)) par.subs.push(f);
          else if (EPUB_RE.test(f.name)) par.epub = f.id;
          else if (kindOf(f.name, f.mimeType)) par.files.push(f);
        }
        pt = j.nextPageToken || '';
      } while (pt);
    }
    level = next;
  }
  const kids = (n) => n.dirs.map((id) => N.get(id)).sort((a, b) => natural(a.name, b.name));
  const isImgTome = (n) => n.imgs >= 3 && !n.files.length && !n.dirs.length;
  const base = (x) => x.replace(/\.[^.]+$/, '').toLowerCase();
  const mkT = (f, sname, extra, n) => {
    const k = kindOf(f.name, f.mimeType);
    if (k === 'audio') { const sub = n && n.subs.find((x) => base(x.name) === base(f.name)); return { id: f.id, ...tomeLabel(f.name, sname), kind: k, size: +f.size || 0, thumb: '', key: f.name, name: f.name, mime: f.mimeType, subId: sub ? sub.id : null, ...(extra || {}) }; }
    return { id: f.id, ...comicLabel(f.name, sname, !!n && hintOf(n) === 'manga'), kind: k, size: +f.size || 0, thumb: f.thumbnailLink || '', key: f.name, ...(extra || {}) };
  };
  const mkDir = (n, sname, extra) => ({ id: n.id, ...comicLabel(n.name, sname, hintOf(n) === 'manga'), kind: 'dir', size: 0, thumb: '', key: n.name, ...(extra || {}) });
  const mkNote = (f, sname, extra) => ({ id: 'note:' + f.id, ...comicLabel(f.name, sname), kind: 'note', size: 0, thumb: '', key: f.name, ...(extra || {}) });
  const pathOf = (n) => { const out = []; for (let p = n.parent; p && p.parent; p = p.parent) out.unshift(p.name); return out; };
  const hintOf = (n) => { const p = pathOf(n).join(' / '); return /mangas?\b/i.test(p) ? 'manga' : /comics?\b|marvel|\bdc\b|image comics|dark horse/i.test(p) ? 'comics' : ''; };
  const series = [];
  const push = (n, title, tomes, extra) => {
    if (!tomes.some((t) => t.kind !== 'note')) return;
    // dans une même partie, les tomes numérotés suivent leur numéro, même quand le nom de fichier commence autrement
    const tn = (t) => { const m = /^Tome (\d+)$/.exec(t.title); return m ? +m[1] : null; };
    tomes.sort((a, b) => (a.rank ?? 2.5) - (b.rank ?? 2.5) || natural(a.sec || '', b.sec || '') || (tn(a) != null && tn(b) != null ? tn(a) - tn(b) : 0) || natural(a.key, b.key));
    // les numéros absents (.txt) restent à leur place dans l'ordre de lecture, mais hors de la liste des tomes
    const real = [], notes = []; let prev = null;
    for (const t of tomes) {
      if (t.sec) { t.part = t.sec; if (t.sub === t.sec) t.sub = ''; }
      delete t.key; delete t.rank; delete t.sec;
      if (t.kind === 'note') notes.push({ title: t.title, part: t.part || '', after: prev }); else { real.push(t); prev = t.id; }
    }
    // la même mention sur tous les tomes (« Intégrale Deluxe ») : c'est l'édition de la série, pas un sous-titre
    const subs = new Set(real.map((t) => t.sub || '')), ed = real.length > 1 && subs.size === 1 && !real.some((t) => t.part) ? [...subs][0] : '';
    if (ed && /^(int[ée]grale|deluxe|perfect|ultimate|kanzenban|[ée]dition|collector|full color|couleur|double|master|big)/i.test(ed)) for (const t of real) t.sub = '';
    const path = pathOf(n).filter((x) => x);
    series.push({ id: n.id, title, tomes: real, ...(notes.length ? { notes } : {}), group: path.slice(-1)[0] || '', path: path.join(' › '), hint: hintOf(n), ...(ed && !real[0].sub ? { ed } : {}), ...(extra || {}) });
  };
  // Événement : tout ce qu'il y a dessous, section par section, dans l'ordre de lecture
  const collect = (n, sec, rank, out) => {
    for (const f of n.files) out.push(mkT(f, '', { sub: sec, rank, sec }));
    for (const f of n.notes) out.push(mkNote(f, '', { sub: sec, rank, sec }));
    if (isImgTome(n)) out.push(mkDir(n, '', { sub: sec, rank, sec }));
    for (const c of kids(n)) collect(c, sec ? (isImgTome(c) ? sec : sec + ' · ' + c.name) : c.name, rank, out);
  };
  // Kiosque : chaque magazine réunit ses séries (S1, S2…), hors-séries et « Extra » dans l'ordre de parution ;
  // un événement (Secret Wars, Civil War…) réunit son magazine principal, ses préludes et ses tie-ins
  const visitKiosk = (k) => {
    const leaves = [];
    const walk = (n, top) => {
      if (n === k && n.files.length) { // numéros posés en vrac : un magazine par nom
        const by = new Map();
        for (const f of n.files) { const b = nrmKey(magIssue(f.name).base); if (!by.has(b)) by.set(b, []); by.get(b).push(f); }
        for (const [b, fs] of by) leaves.push({ n: { id: k.id + ':' + b, name: magIssue(fs[0].name).base, files: fs, notes: [] }, top: null });
      } else if (n.files.length || n.notes.length) leaves.push({ n, top });
      for (const c of kids(n)) { if (isImgTome(c)) { push(c, seriesName(c.name), [mkDir(c, '', { title: 'One-shot' })], { hint: 'comics' }); continue; } walk(c, n === k ? c : top); }
    };
    walk(k, null);
    const fams = new Map();
    for (const L of leaves) {
      const fm = magName(L.n.name), ev = eventOf(L.n.name) || (L.top && L.top !== L.n ? eventOf(L.top.name) : null);
      const key = ev ? 'ev:' + nrmKey(ev.name) : 'mag:' + nrmKey(fm.base);
      if (!fams.has(key)) fams.set(key, { key, ev, leaves: [] });
      fams.get(key).leaves.push({ ...L, fm });
    }
    const kpath = [...pathOf(k), k.name].filter(Boolean);
    for (const F of fams.values()) pushMag(F, kpath, k);
  };
  const KORD = { '': 0, extra: 1, hs: 2, sp: 3 };
  const pushMag = (F, kpath, k) => {
    const ev = F.ev, items = [];
    // rôle de chaque dossier dans un événement : prélude, événement principal ou tie-in
    if (ev) {
      for (const L of F.leaves) L.role = /x-sanction|pr[ée]lude|prologue/i.test(L.n.name) ? 'pre' : !L.fm.extra && nrmKey(L.fm.base) === nrmKey(ev.name) ? 'main' : 'tie';
      if (!F.leaves.some((L) => L.role === 'main')) { const m = F.leaves.filter((L) => !L.fm.extra && L.role !== 'pre').sort((a, b) => b.n.files.length - a.n.files.length)[0]; if (m) m.role = 'main'; }
    }
    const tieName = (L) => { const b = L.fm.base.replace(/_+/g, ' '), e = eventOf(b); const r = (e && e.name === ev.name ? b.slice(e.end) : b).replace(/^[\s\-–:,.]+/, '').trim(); return r || (L.fm.extra ? 'Extra' : b); };
    for (const L of F.leaves) {
      const hasMain = L.n.files.some((f) => { const i = magIssue(f.name); return !i.hs && !i.sp; }) && !L.fm.hs && !L.fm.sp;
      for (const f of [...L.n.files, ...L.n.notes]) {
        const it = magIssue(f.name), note = /\.txt$/i.test(f.name);
        const hs = it.hs || L.fm.hs, sp = it.sp || L.fm.sp, extra = it.extra || L.fm.extra;
        const kind = sp ? 'sp' : hs ? 'hs' : '';
        let vol = it.vol || L.fm.vol || null;
        if (!ev && !extra && (!kind || hasMain)) vol = vol || 1; // les hors-séries rangés avec une série vont avec elle
        const pk = ev ? L.role + '|' + (L.role === 'main' ? '' : L.n.id) + '|' + kind : vol + '|' + (extra ? 'x' : '') + '|' + kind;
        items.push({ f, L, it, note, kind, vol, extra, pk });
      }
    }
    if (!items.some((x) => !x.note)) return;
    const parts = new Map();
    for (const x of items) { if (!parts.has(x.pk)) parts.set(x.pk, { pk: x.pk, L: x.L, kind: x.kind, vol: x.vol, extra: x.extra, items: [], d0: Infinity }); const p = parts.get(x.pk); p.items.push(x); if (x.it.date != null && x.it.date < p.d0) p.d0 = x.it.date; }
    const P = [...parts.values()], multiVol = !ev && P.some((p) => p.vol >= 2);
    const span = (xs) => { const ds = xs.map((x) => x.it.date).filter((d) => d != null); if (!ds.length) return ''; const a = Math.floor(Math.min(...ds) / 12), b = Math.floor(Math.max(...ds) / 12); return a === b ? '' + a : a + '–' + b; };
    const volYears = {}; if (multiVol) for (const v of new Set(P.map((p) => p.vol).filter(Boolean))) { const mn = items.filter((x) => x.vol === v && !x.kind && !x.extra); volYears[v] = span(mn.length ? mn : items.filter((x) => x.vol === v)); }
    const mainD0 = {}; for (const p of P) if (!ev && !p.kind && !p.extra && p.vol) mainD0[p.vol] = p.d0;
    const KL = { hs: 'Hors-séries', sp: 'Spéciaux' };
    for (const p of P) {
      if (ev) {
        p.rank = p.L.role === 'pre' ? 1 : p.L.role === 'main' ? 2 : 3;
        p.short = p.L.role === 'main' ? '' : tieName(p.L);
        p.label = p.L.role === 'pre' ? 'Prélude · ' + p.short : p.L.role === 'main' ? 'Événement' + (p.kind ? ' · ' + KL[p.kind] : '') : 'Tie-ins · ' + p.short + (p.kind ? ' ' + KL[p.kind].toLowerCase() : '');
        p.era = p.d0;
      } else {
        const vl = multiVol && p.vol ? 'Série ' + p.vol + (volYears[p.vol] ? ' (' + volYears[p.vol] + ')' : '') : '';
        p.rank = 2; p.short = p.extra ? 'Extra' : '';
        p.label = p.extra ? ['Extra', vl, p.kind ? KL[p.kind] : ''].filter(Boolean).join(' · ') : p.kind ? (vl ? vl + ' · ' : '') + KL[p.kind] : vl || 'Série régulière';
        // plusieurs séries : dans l'ordre de parution ; une seule : la série, puis ses Extra, hors-séries et spéciaux
        p.era = !multiVol ? 0 : p.vol && mainD0[p.vol] != null ? mainD0[p.vol] : p.d0;
      }
    }
    P.sort((a, b) => a.rank - b.rank || a.era - b.era || (multiVol ? (a.vol || 0) - (b.vol || 0) : 0) || KORD[a.extra ? 'extra' : a.kind] - KORD[b.extra ? 'extra' : b.kind] || a.d0 - b.d0 || natural(a.label, b.label));
    const one = P.length === 1;
    const tomes = [], notes = []; let prev = null;
    for (const p of P) {
      p.items.sort((a, b) => KORD[a.kind] - KORD[b.kind] || (a.it.num ?? 1e9) - (b.it.num ?? 1e9) || (a.it.date ?? 1e9) - (b.it.date ?? 1e9) || natural(a.f.name, b.f.name));
      for (const x of p.items) {
        const title = x.it.num != null ? (x.kind === 'hs' ? 'Hors-série ' : x.kind === 'sp' ? 'Spécial ' : 'N° ') + (x.it.numLabel || x.it.num) : x.it.name || cleanTitle(x.f.name);
        const sub = [one ? '' : p.short, x.it.sub].filter(Boolean).join(' · '), part = one ? '' : p.label;
        if (x.note) { notes.push({ title, part, after: prev }); continue; }
        tomes.push({ id: x.f.id, title, sub, kind: kindOf(x.f.name, x.f.mimeType), size: +x.f.size || 0, thumb: x.f.thumbnailLink || '', ...(part ? { part } : {}) });
        prev = x.f.id;
      }
    }
    if (!tomes.length) return;
    // le titre : celui des fichiers quand il est plus précis que le dossier (« 2099 » -> « Spider-Man 2099 »), le nom de l'événement s'il réunit plusieurs magazines
    const prim = (ev && F.leaves.length > 1) ? null : (F.leaves.find((L) => !L.fm.extra && !L.fm.hs && !L.fm.sp && (L.fm.vol || 1) === 1) || F.leaves[0]);
    let title = ev && !prim ? ev.name : prim.fm.base;
    if (prim) {
      const cnt = new Map(); for (const f of prim.n.files) { const b = magIssue(f.name).base; cnt.set(b, (cnt.get(b) || 0) + 1); }
      const fb = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0];
      if (fb && fb[0] && nrmKey(fb[0]).includes(nrmKey(title)) && nrmKey(title)) title = fb[0];
    }
    const ds = items.map((x) => x.it.date).filter((d) => d != null);
    const id = k.id + '~' + F.key;
    series.push({ id, title, tomes, ...(notes.length ? { notes } : {}), group: 'Magazines', path: kpath.join(' › '), hint: 'comics', mag: true,
      ...(ev ? { event: true, ev: ev.name } : {}), ...(!one ? { parts: true } : {}),
      ...(ds.length ? { y0: Math.floor(Math.min(...ds) / 12), y1: Math.floor(Math.max(...ds) / 12) } : {}) });
  };
  const visit = (n) => {
    if (n.parent && KIOSK_RE.test(n.name)) { visitKiosk(n); return; }
    const ks = kids(n), secs = ks.filter((c) => SECTION_RE.test(c.name.trim()));
    if (n.parent && secs.length && secs.length >= ks.length / 2) { // un événement
      const out = [];
      for (const f of n.files) out.push(mkT(f, '', { rank: 2.5 }));
      for (const c of ks) { const r = SECTION_RE.test(c.name.trim()) ? SECTION_RANK(c.name) : 2.5; const before = out.length; collect(c, c.name, r, out); for (let i = before; i < out.length; i++) out[i].rank = r; }
      push(n, n.name, out, { event: true });
      return;
    }
    const sname = seriesName(n.name), imgKids = ks.filter(isImgTome), other = ks.filter((c) => !isImgTome(c));
    // des dossiers d'images à côté d'autres séries : chacun est un one-shot ; sinon ce sont les tomes de cette série
    const oneShots = other.length ? imgKids : [];
    const tomes = [...n.files.map((f) => mkT(f, sname, null, n)), ...n.notes.map((f) => mkNote(f, sname)), ...(oneShots.length ? [] : imgKids.map((c) => mkDir(c, sname)))];
    if (n.parent && isImgTome(n)) tomes.push(mkDir(n, '', { title: 'One-shot' }));
    const audio = tomes.filter((t) => t.kind === 'audio').length > tomes.filter((t) => t.kind !== 'note').length / 2;
    if (!n.parent) { // fichiers posés à la racine : un fichier audio seul est un livre audio, le reste va dans « Divers »
      const loose = [];
      for (const t of tomes) {
        if (t.kind === 'note') continue;
        if (t.kind === 'audio') { const k = t.key; delete t.key; series.push({ id: t.id + ':b', title: seriesName(k), tomes: [{ ...t, title: 'Livre complet', sub: '' }], audio: true }); }
        else { Object.assign(t, tomeLabel(t.key)); loose.push(t); }
      }
      if (loose.length) { loose.sort((a, b) => natural(a.key, b.key)); series.push({ id: rootId, title: 'Divers', tomes: loose.map((t) => { delete t.key; return t; }) }); }
    } else if (tomes.some((t) => t.kind !== 'note')) {
      if (audio && tomes.filter((t) => t.kind !== 'note').length === 1) { const t = tomes.find((x) => x.kind !== 'note'); t.title = 'Livre complet'; t.sub = ''; }
      push(n, sname, tomes, audio ? { audio: true, ...(n.epub ? { epub: n.epub } : {}) } : null);
    }
    for (const c of oneShots) push(c, seriesName(c.name), [mkDir(c, '', { title: 'One-shot' })]);
    for (const c of other) visit(c);
  };
  visit(N.get(rootId));
  // Une même série rangée à deux endroits (copie) n'apparaît qu'une fois ; deux séries différentes au même nom sont précisées
  const nrmK = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  const read = (x) => x.tomes.filter((t) => POS[t.id]).length;
  // même titre, mêmes numéros, et la plupart des sous-titres identiques : c'est une copie de la même série
  const same = (x, y) => x.title.toLowerCase() === y.title.toLowerCase() && x.tomes.length === y.tomes.length &&
    x.tomes.every((t, i) => nrmK(t.title) === nrmK(y.tomes[i].title)) &&
    x.tomes.filter((t, i) => nrmK(t.sub) === nrmK(y.tomes[i].sub)).length >= 0.6 * x.tomes.length;
  const uniq = [];
  for (const x of series) {
    const j = uniq.findIndex((y) => same(x, y));
    if (j < 0) { uniq.push(x); continue; }
    const y = uniq[j]; // on garde celle où tu as déjà lu, sinon la moins enfouie
    if (read(x) > read(y) || (read(x) === read(y) && (x.path || '').split('›').length < (y.path || '').split('›').length)) uniq[j] = x;
  }
  const byTitle = new Map(); for (const x of uniq) byTitle.set(x.title.toLowerCase(), (byTitle.get(x.title.toLowerCase()) || 0) + 1);
  for (const x of uniq) if (byTitle.get(x.title.toLowerCase()) > 1) {
    if (x.mag) x.title += ' (magazine)';
    else if (x.group && !SHELF_RE.test(x.group) && !x.title.toLowerCase().includes(x.group.toLowerCase())) x.title += ' (' + x.group + ')';
  }
  return uniq;
}
// Retrouve tout seul le dossier « Livre(s) audio » du Drive, et à côté de lui le dossier des livres à lire (« Livre », « Livres », « Romans »…)
async function findBookRoots() {
  const get = async (q, f) => (await (await api('files?q=' + encodeURIComponent(q) + '&fields=files(' + f + ')&pageSize=50&' + ALL)).json()).files || [];
  if (!AROOT && !ls.get('cpc:aroot-off', false)) {
    const fs = await get("mimeType='" + FOLDER + "' and trashed=false and (name contains 'livre audio' or name contains 'livres audio' or name contains 'audiobook' or name contains 'audio books')", 'id,name');
    const f = fs.find((x) => /^\s*(livres?\s*audio|audio\s*-?\s*books?)\s*$/i.test(x.name)) || fs[0];
    if (f && f.id !== ROOT.id) { AROOT = { id: f.id, name: f.name }; ls.set('cpc:aroot', AROOT); }
  }
  if (!BROOT && AROOT && !ls.get('cpc:broot-off', false)) {
    const me = await (await api('files/' + AROOT.id + '?fields=parents&' + ALL)).json();
    const par = (me.parents || [])[0]; if (!par) return;
    const sib = (await get("'" + par + "' in parents and mimeType='" + FOLDER + "' and trashed=false", 'id,name'))
      .find((x) => x.id !== AROOT.id && x.id !== ROOT.id && /^\s*(livres?|romans?|e-?books?|lectures?|à lire)\s*$/i.test(x.name));
    if (sib) { BROOT = { id: sib.id, name: sib.name }; ls.set('cpc:broot', BROOT); }
  }
}
async function refreshLibrary(manual) {
  if (refreshing) return;
  if (!tokenOk()) { if (manual) login(false); return; }
  const hadLib = !!LIB, sig0 = LIBSIG, msg0 = statusMsg;
  refreshing = true; statusMsg = ''; if (!hadLib || VIEW === 'settings') render(); else renderSide();
  try {
    const series = await scanTree(ROOT.id);
    if ((!AROOT && !ls.get('cpc:aroot-off', false)) || (!BROOT && !ls.get('cpc:broot-off', false))) await findBookRoots().catch(() => {});
    for (const [R, au, bk] of [[AROOT, true, false], [BROOT, false, true]]) {
      if (!R || !R.id || R.id === ROOT.id) continue;
      try { for (const s of await scanRoot(R.id, R.name, au, bk)) if (!series.some((x) => x.id === s.id)) { s.aroot = true; series.push(s); } }
      catch (e) { if (e instanceof NeedAuth) throw e; }
    }
    series.sort((a, b) => natural(a.title, b.title));
    for (const s of series) for (const t of s.tomes) { t.s = s.id; if (!t.thumb) delete t.thumb; }
    LIB = { series, at: Date.now(), root: ROOT.id }; ls.set('cpc:lib', LIB); indexLib();
    if (window.onLibrary) onLibrary();
    if (typeof TR !== 'undefined' && TR.t && TR.ver < 5 && epubOf(TR.t)) TR.book(TR.t); // le livre vient d'arriver dans le dossier
    statusMsg = '';
    if (manual) toast('Bibliothèque à jour.');
  } catch (e) {
    statusMsg = e instanceof NeedAuth ? '' : e.status === 404
      ? 'Le dossier « ' + ROOT.name + ' » est introuvable dans ton Google Drive.'
      : 'Google Drive ne répond pas. La bibliothèque affichée peut ne pas être à jour.';
  } finally {
    refreshing = false;
    // rien n'a changé dans le Drive : on ne refait pas la page (pas de clignotement, la position reste)
    if (!hadLib || LIBSIG !== sig0 || statusMsg !== msg0 || VIEW === 'settings') render(); else { renderSide(); renderTabs(); }
  }
}

/* ---------- Progression (synchronisée dans l'espace privé de l'appli sur le Drive) ---------- */
let POS = ls.get('cpc:pos', {});     // tomeId -> { p, n, t }
let PREFS = ls.get('cpc:prefs', {}); // seriesId -> { rtl, t }
let TYPES = ls.get('cpc:types', {}); // seriesId -> { type: 'manga' | 'comics', t } (choix fait à la main)
let WISH = ls.get('cpc:wish', {});   // clé catalogue -> { key, title, type, who, year, cover, c1, c2, t, del }
let UNREAD = ls.get('cpc:unread', {}); // tomeId -> { t, n } (« lu » retiré à la main)
let syncT = 0, syncing = false, lastSync = ls.get('cpc:lastSync', 0);
function dirty() { ls.set('cpc:dirty', true); clearTimeout(syncT); syncT = setTimeout(syncProgress, 4000); }
function setPos(id, p, n) {
  // rouvrir un tome déjà lu pour y jeter un œil ne le remet pas « en cours » : il faut le relire pour de bon
  const o = POS[id], t = TOMES.get(id); if (o && t && !isAudio(t) && n > 8 && p < 3 && isDone(t, o)) return;
  POS[id] = { p, n, t: Date.now() }; ls.set('cpc:pos', POS); dirty();
}
/* Marquer un tome comme lu, ou revenir en arrière. L'heure avance d'un cran seulement : la synchro voit le changement,
   mais « Tu en es là » reste sur ta vraie dernière lecture. m garde la page où tu en étais. */
function markRead(id, on) {
  const o = POS[id], u = UNREAD[id], t = Math.max(o ? o.t : 0, u ? u.t : 0) + 1;
  if (on) { const n = (o && o.n) || (u && u.n) || 1; POS[id] = { p: n - 1, n, t, ...(o ? { m: [o.p, o.n] } : {}) }; delete UNREAD[id]; }
  else if (o && o.m) POS[id] = { p: o.m[0], n: o.m[1], t };
  else if (o) { delete POS[id]; UNREAD[id] = { t, n: o.n }; }
  ls.set('cpc:pos', POS); ls.set('cpc:unread', UNREAD); dirty();
}
function setType(sid, type) { if (!sid) return; TYPES[sid] = { type, t: Date.now() }; ls.set('cpc:types', TYPES); dirty(); }
function setWish(item, on) {
  const k = item.key; WISH[k] = on ? { ...item, t: Date.now(), del: false } : { key: k, t: Date.now(), del: true };
  ls.set('cpc:wish', WISH); dirty();
}
const wishOn = (k) => !!(WISH[k] && !WISH[k].del);
function setRtlPref(sid, v) { if (!sid) return; PREFS[sid] = { rtl: v, t: Date.now() }; ls.set('cpc:prefs', PREFS); ls.set('cpc:lastRtl', v); dirty(); }
function merge(a, b) {
  const out = { ...a }; let inA = false, inB = false;
  for (const k in b) if (!out[k] || (b[k].t || 0) > (out[k].t || 0)) { out[k] = b[k]; inA = true; }
  for (const k in a) if (!b[k] || (a[k].t || 0) > (b[k].t || 0)) inB = true;
  return [out, inA, inB];
}
async function syncProgress() {
  if (syncing || !SET.sync || !tokenOk() || !navigator.onLine) return;
  syncing = true;
  try {
    let id = ls.get('cpc:syncId', null);
    if (!id) {
      const j = await (await api('files?spaces=appDataFolder&fields=files(id)&q=' + encodeURIComponent("name='progress.json'"))).json();
      id = j.files && j.files[0] ? j.files[0].id : null;
    }
    let remote = { pos: {}, prefs: {}, types: {}, wish: {}, unread: {} };
    if (id) {
      try { remote = await (await api(`files/${id}?alt=media`)).json(); }
      catch (e) { if (e.status === 404) id = null; else throw e; }
    }
    let [pos, a1, b1] = merge(POS, (remote && remote.pos) || {});
    const [prefs, a2, b2] = merge(PREFS, (remote && remote.prefs) || {});
    const [types, a3, b3] = merge(TYPES, (remote && remote.types) || {});
    const [wish, a4, b4] = merge(WISH, (remote && remote.wish) || {});
    // un « lu » retiré sur un appareil l'est partout, sauf si le tome a été relu depuis
    const [unread, a5, b5] = merge(UNREAD, (remote && remote.unread) || {});
    for (const k in unread) if (pos[k]) { if (pos[k].t > unread[k].t) delete unread[k]; else { if (remote.pos && remote.pos[k]) b1 = true; delete pos[k]; } }
    a1 = Object.keys({ ...pos, ...POS }).some((k) => pos[k] !== POS[k]);
    if (a1 || a2 || a3 || a4 || a5) {
      POS = pos; PREFS = prefs; TYPES = types; WISH = wish; UNREAD = unread; ls.set('cpc:unread', UNREAD);
      ls.set('cpc:pos', POS); ls.set('cpc:prefs', PREFS); ls.set('cpc:types', TYPES); ls.set('cpc:wish', WISH);
      if (VIEW !== 'read') render();
    }
    if (b1 || b2 || b3 || b4 || b5 || !id) {
      const body = JSON.stringify({ pos, prefs, types, wish, unread });
      if (id) await api(`files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }, UPLOAD);
      else {
        const mp = '--cpcb\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name: 'progress.json', parents: ['appDataFolder'] }) +
          '\r\n--cpcb\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--cpcb--';
        id = (await (await api('files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=cpcb' }, body: mp }, UPLOAD)).json()).id;
      }
    }
    ls.set('cpc:syncId', id); ls.set('cpc:dirty', false); lastSync = Date.now(); ls.set('cpc:lastSync', lastSync);
  } catch (e) {} finally { syncing = false; }
}

/* ---------- Couvertures ---------- */
const COVURL = new Map();
// Range une couverture et l'affiche partout où ce tome apparaît
async function storeCover(t, b) {
  await idbPut('covers', t.id, b);
  const old = COVURL.get(t.id); if (old) URL.revokeObjectURL(old);
  COVURL.set(t.id, URL.createObjectURL(b));
  if (!(window.ACOV_ && ACOV_()[t.s])) for (const el of $$('.cov[data-c="' + t.id + '"]')) setCovImg($('img', el), COVURL.get(t.id));
  if (window.onCover) onCover(t.id);
}
/* Couvertures partagées entre tes appareils : une couverture calculée sur le Mac est rangée (petite image) dans
   l'espace privé de l'appli sur le Drive ; le téléphone la récupère au lieu de relire l'archive. */
const COVIX = { map: null, at: 0, p: null };
async function covIndex() {
  if (COVIX.map && Date.now() - COVIX.at < 10 * 60e3) return COVIX.map;
  if (COVIX.p) return COVIX.p;
  COVIX.p = (async () => {
    const m = new Map(); let pt = '';
    do {
      const j = await (await api('files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name)&q=' + encodeURIComponent("name contains 'cov'") + (pt ? '&pageToken=' + pt : ''))).json();
      for (const f of j.files || []) if (f.name.startsWith('cov-')) m.set(f.name, f.id);
      pt = j.nextPageToken || '';
    } while (pt);
    COVIX.map = m; COVIX.at = Date.now(); return m;
  })().finally(() => { COVIX.p = null; });
  return COVIX.p;
}
async function fetchSharedCover(t) {
  try {
    const id = (await covIndex()).get('cov-' + t.id + '.jpg'); if (!id) return false;
    const b = await (await api('files/' + id + '?alt=media')).blob(); if (!b || b.size < 500) return false;
    await storeCover(t, new Blob([b], { type: 'image/jpeg' })); return true;
  } catch (e) { return false; }
}
// Partage d'un coup toutes les couvertures déjà calculées sur cet appareil (BD et comics, pas les PDF)
async function shareAllCovers() {
  let n = 0;
  for (const s of (LIB && LIB.series) || []) for (const t of s.tomes) {
    if (t.kind === 'pdf' || t.kind === 'audio') continue;
    const b = await idbGet('covers', t.id).catch(() => null); if (!b) continue;
    const before = (await covIndex()).has('cov-' + t.id + '.jpg'); if (before) continue;
    await shareCover(t, b); n++;
  }
  return n;
}
async function shareCover(t, b) {
  try {
    const ix = await covIndex(), name = 'cov-' + t.id + '.jpg'; if (ix.has(name)) return;
    const B = 'cpccov' + Date.now().toString(36);
    const body = new Blob(['--' + B + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name, parents: ['appDataFolder'], mimeType: 'image/jpeg' }) + '\r\n--' + B + '\r\nContent-Type: image/jpeg\r\n\r\n', b, '\r\n--' + B + '--']);
    const j = await (await api('files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + B }, body }, UPLOAD)).json();
    if (j.id) ix.set(name, j.id);
  } catch (e) {}
}
async function coverURL(id) {
  if (COVURL.has(id)) return COVURL.get(id);
  let u = null;
  try { const b = await idbGet('covers', id); if (b) u = URL.createObjectURL(b); } catch (e) {}
  COVURL.set(id, u);
  return u;
}
// Couleurs de repli (tant que la vraie couverture n'est pas là), stables pour un même titre
const PALETTE = [['#ffb23e', '#c2361b'], ['#ffd84a', '#2457c5'], ['#6ec6ff', '#2b4fd8'], ['#2fbfa7', '#1c3a4a'], ['#ff4d6d', '#1d3557'], ['#b5e48c', '#1e6091'],
  ['#f9c74f', '#2d6a4f'], ['#ff9f1c', '#3d348b'], ['#caf0f8', '#4f6d7a'], ['#e63946', '#1d1d2b'], ['#90e0ef', '#023047'], ['#ffafcc', '#7b2cbf']];
function hue(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PALETTE[h % PALETTE.length]; }
// La couverture qu'on a déjà (dans l'appareil, ou une image déjà affichée) : posée dans la page même, sans attente ni fondu
const SEENSRC = new Set();
function quickCov(t) {
  if (!t) return '';
  const lv = t.kind === 'audio' || (window.seriesType && seriesType(t.s) === 'livre'), on = lv && window.ACOV_ && ACOV_()[t.s];
  if (on) return SEENSRC.has(on) ? on : '';
  const u = COVURL.get(t.id); if (u) return u;
  return t.thumb && SEENSRC.has(t.thumb) ? t.thumb : '';
}
function covHTML(t, label, badge, extra) {
  const [c1, c2] = hue(label), q = quickCov(t);
  return '<div class="cov' + (extra && extra.cls ? ' ' + extra.cls : '') + '" style="--c1:' + c1 + ';--c2:' + c2 + '" data-c="' + (t ? t.id : '') + '"><span class="lab">' + esc(label) + '</span>' +
    (q ? '<img alt="" draggable="false" referrerpolicy="no-referrer" decoding="sync" class="in now" src="' + esc(q) + '">' : '<img alt="" draggable="false">') +
    (badge ? '<b class="badge">' + esc(badge) + '</b>' : '') + (extra && extra.prog != null ? '<span class="prog"><i style="width:' + extra.prog + '%"></i></span>' : '') + '</div>';
}
// Pose une image de couverture ; une pochette carrée (livre audio) est centrée sur un fond fait de ses propres couleurs.
// Le fond est une toile de 12×18 points étirée (aucun filtre flou : sur iPhone, les flous en série font planter Safari).
function setCovImg(img, src) {
  if (!img || !src) return;
  const el = img.parentElement;
  if (img.getAttribute('src') === src && img.classList.contains('in')) return; // déjà là
  // une image est déjà affichée : la nouvelle se prépare à côté et prend sa place une fois prête, sans clignoter
  img.want = src;
  if (img.classList.contains('in') && img.getAttribute('src') && !SEENSRC.has(src)) {
    const n = new Image(); n.referrerPolicy = 'no-referrer'; n.src = src;
    n.decode().then(() => { SEENSRC.add(src); if (img.want === src && img.isConnected) { img.decoding = 'sync'; setCovImg(img, src); } }).catch(() => {});
    return;
  }
  img.referrerPolicy = 'no-referrer';
  if (SEENSRC.has(src)) img.classList.add('in', 'now'); // déjà vue : pas de fondu
  img.onload = () => {
    const sq = img.naturalWidth / Math.max(1, img.naturalHeight) > 0.85;
    if (el) {
      el.classList.toggle('sq', sq);
      if (sq) {
        let c = el.querySelector('canvas.bgc');
        if (!c) { c = document.createElement('canvas'); c.className = 'bgc'; c.width = 12; c.height = 18; el.insertBefore(c, img); }
        try { const x = c.getContext('2d'); x.drawImage(img, -3, 0, 18, 18); x.fillStyle = 'rgba(0,0,0,.32)'; x.fillRect(0, 0, 12, 18); } catch (e) {}
      }
    }
    img.classList.add('in'); SEENSRC.add(src);
  };
  img.onerror = () => { img.classList.remove('in'); };
  img.src = src;
}
// Les couvertures se chargent quand elles arrivent à l'écran : une bibliothèque de centaines de séries reste fluide
let covIO = null;
function hydrateCovers(root) {
  const els = $$('.cov[data-c]', root).filter((el) => { const i = el.querySelector('img'); return !(i && i.getAttribute('src') && i.classList.contains('in')); });
  // les couvertures posées d'avance mais hors de l'écran se décodent à côté, sans bloquer le défilement
  requestAnimationFrame(() => requestAnimationFrame(() => { const far = $$('img.now', root).filter((i) => { const r = i.getBoundingClientRect(); return r.top > innerHeight + 200 || r.bottom < -200 || r.left > innerWidth + 200; }); for (const i of far) i.decoding = 'async'; }));
  if (els.length < 30 || !('IntersectionObserver' in window)) { for (const el of els) hydrateCover(el); return; }
  if (!covIO) covIO = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { covIO.unobserve(e.target); hydrateCover(e.target); } }, { rootMargin: '500px 300px' });
  else covIO.disconnect(); // une seule grande page à l'écran à la fois : les anciennes cases sont parties avec elle
  for (const el of els) covIO.observe(el);
}
function hydrateCover(el) {
  const id = el.dataset.c; if (!id) return;
  const img = $('img', el), t = TOMES.get(id);
  coverURL(id).then((u) => {
    // Livres et livres audio : la vraie couverture trouvée en ligne passe avant la première page du PDF
    const lv = t && (t.kind === 'audio' || (window.seriesType && seriesType(t.s) === 'livre')), on = t && window.ACOV_ && ACOV_()[t.s];
    if (!u) wantCover(t);
    if (lv && !on && window.wantBookCover) wantBookCover(t);
    const src = (lv && on) || u || (t && t.thumb && navigator.onLine ? t.thumb : '');
    if (src) setCovImg(img, src);
  });
}
const coverQ = [], coverTried = new Set(); let coverBusy = 0;
function wantCover(t) {
  if (!t || coverTried.has(t.id) || !tokenOk() || !navigator.onLine) return;
  if (!(t.kind === 'pdf' || t.kind === 'dir' || t.kind === 'zip' || t.kind === 'rar')) { if (t.kind === 'audio' && window.wantAudioCover) wantAudioCover(t); return; }
  coverTried.add(t.id); coverQ.unshift(t); pumpCovers(); // la dernière demandée (celle qui vient d'apparaître) passe d'abord
}
function pumpCovers() {
  while (coverBusy < 3 && coverQ.length && VIEW !== 'read') {
    const t = coverQ.shift(); coverBusy++;
    (async () => {
      try {
        if (await idbGet('covers', t.id) && (t.kind !== 'pdf' || t.s in TEXTISH)) return;
        if (t.kind !== 'pdf' && await fetchSharedCover(t)) return; // déjà calculée sur un autre appareil
        if (t.kind === 'pdf') {
          const pdf = await rangePdf(t);
          try { await ensureCover(t, pdfSource(pdf)); } finally { try { pdf.destroy(); } catch (e) {} }
        } else if (t.kind === 'zip' || t.kind === 'rar') {
          const b = await (t.kind === 'zip' ? zipFirstImage(t) : rarFirstImage(t)); if (b) await ensureCover(t, imageSource(1, () => Promise.resolve(b)));
        } else {
          const kids = (await listChildren(t.id)).filter((k) => IMG_RE.test(k.name)).sort((a, b) => natural(a.name, b.name));
          if (kids[0]) { const b = await fetchBlob(kids[0].id, kids[0].size, () => {}); await ensureCover(t, imageSource(1, () => Promise.resolve(b))); }
        }
      } catch (e) { coverTried.delete(t.id); }
      finally { coverBusy--; pumpCovers(); }
    })();
  }
}
// La page de couverture d'une archive : celle qui s'appelle « cover / couverture » s'il y en a une,
// sinon la première dans l'ordre, en sautant les pages de crédits des équipes de scan
const COVER_RE = /(^|[\/\s_.-])(cover|couv(erture)?|front)([\s_.-]|\d|$)/i, CREDIT_RE = /cr[ée]dits?|recrut|publicit|\bteam\b|\bpromo\b|\bads?\b/i;
// Les 8 premières pages d'une archive déjà dans l'ordre des noms : la couverture est forcément parmi elles
const inOrder = (fs) => fs.length >= 8 && fs.slice(0, 8).every((x, i, a) => !i || natural(a[i - 1].name, x.name) <= 0);
function coverPick(list, nameOf) {
  const base = (x) => nameOf(x).split('/').pop();
  return list.find((x) => COVER_RE.test(base(x))) || list.find((x) => !CREDIT_RE.test(base(x))) || list[0];
}
// Couverture d'un CBZ sans le télécharger : on lit la table des matières du zip (à la fin du fichier),
// puis seulement la première image (quelques centaines de Ko sur des dizaines de Mo).
// Le sommaire d'un CBZ, lu à la fin du fichier sans le télécharger : ses pages, dans l'ordre du lecteur
async function zipIndex(t) {
  const size = await fileSize(t); if (!size) return null;
  const tailLen = Math.min(size, 66000), tail = await readRange(t, size - tailLen, size);
  const dv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  let e = -1; for (let i = tail.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) return null;
  let cdSize = dv.getUint32(e + 12, true), cdOff = dv.getUint32(e + 16, true);
  const u64 = (v, o) => v.getUint32(o, true) + v.getUint32(o + 4, true) * 4294967296;
  if (cdOff === 0xffffffff || cdSize === 0xffffffff) { // zip64 : le vrai sommaire est décrit juste avant
    if (e < 20 || dv.getUint32(e - 20, true) !== 0x07064b50) return null;
    const z = u64(dv, e - 12), zr = z >= size - tailLen ? tail.subarray(z - (size - tailLen), z - (size - tailLen) + 56) : await readRange(t, z, z + 56);
    const zv = new DataView(zr.buffer, zr.byteOffset, zr.byteLength); if (zv.getUint32(0, true) !== 0x06064b50) return null;
    cdSize = u64(zv, 40); cdOff = u64(zv, 48);
  }
  // le sommaire de l'archive est presque toujours dans la fin déjà lue : une requête de moins
  const tailAt = size - tailLen;
  const cd = cdOff >= tailAt && cdOff + cdSize <= size ? tail.subarray(cdOff - tailAt, cdOff - tailAt + cdSize) : await readRange(t, cdOff, cdOff + cdSize);
  const cv = new DataView(cd.buffer, cd.byteOffset, cd.byteLength), dec = new TextDecoder();
  const ents = [];
  for (let o = 0; o + 46 <= cd.length && cv.getUint32(o, true) === 0x02014b50;) {
    const flags = cv.getUint16(o + 8, true), method = cv.getUint16(o + 10, true), nlen = cv.getUint16(o + 28, true), xlen = cv.getUint16(o + 30, true), clen = cv.getUint16(o + 32, true);
    let csize = cv.getUint32(o + 20, true), usize = cv.getUint32(o + 24, true), lho = cv.getUint32(o + 42, true);
    const name = dec.decode(cd.subarray(o + 46, o + 46 + nlen));
    if (csize === 0xffffffff || usize === 0xffffffff || lho === 0xffffffff) { // tailles et position en 64 bits, dans le champ « extra »
      for (let x = o + 46 + nlen, xe = x + xlen; x + 4 <= xe;) {
        const id = cv.getUint16(x, true), sz = cv.getUint16(x + 2, true);
        if (id === 1) { let q = x + 4; if (usize === 0xffffffff) { usize = u64(cv, q); q += 8; } if (csize === 0xffffffff) { csize = u64(cv, q); q += 8; } if (lho === 0xffffffff) lho = u64(cv, q); break; }
        x += 4 + sz;
      }
    }
    // même tri et même filtre que l'ouverture complète (JSZip), pour que les numéros de page restent les mêmes
    if (!name.endsWith('/') && IMG_RE.test(name) && !/(^|\/)(__MACOSX\/|\.)/.test(name)) ents.push({ name, method, csize, lho, crypt: !!(flags & 1) });
    o += 46 + nlen + xlen + clen;
  }
  ents.sort((a, b) => natural(a.name, b.name));
  return { size, ents };
}
// Une page du CBZ : en-tête local et image d'un seul coup (nom et « extra » tiennent presque toujours dans 1 Ko)
async function zipEntry(t, size, f) {
  let blk = await readRange(t, f.lho, Math.min(size, f.lho + 30 + 1024 + f.csize));
  const lv = new DataView(blk.buffer, blk.byteOffset, blk.byteLength), skip = 30 + lv.getUint16(26, true) + lv.getUint16(28, true);
  if (skip + f.csize > blk.length) blk = await readRange(t, f.lho, f.lho + skip + f.csize);
  const data = blk.subarray(skip, skip + f.csize);
  const type = /\.png$/i.test(f.name) ? 'image/png' : /\.webp$/i.test(f.name) ? 'image/webp' : /\.gif$/i.test(f.name) ? 'image/gif' : /\.avif$/i.test(f.name) ? 'image/avif' : 'image/jpeg';
  if (f.method === 0) return new Blob([data], { type });
  if (f.method === 8 && typeof DecompressionStream !== 'undefined') return new Blob([await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()], { type });
  throw new Error('compression');
}
async function zipFirstImage(t) {
  const idx = await zipIndex(t); if (!idx || !idx.ents.length) return null;
  const f = coverPick(idx.ents, (e) => e.name); if (!f || f.csize > 30e6 || f.crypt) return null;
  return zipEntry(t, idx.size, f).catch(() => null);
}
// Lire un gros CBZ sans l'attendre en entier : chaque page est demandée à Google Drive quand elle sert,
// les suivantes partent en avance. Le tome n'est pas gardé sur l'appareil (le bouton Télécharger le fait).
async function rangeZipSource(t, onFail) {
  const idx = await zipIndex(t);
  if (!idx || !idx.ents.length || idx.ents.some((f) => f.crypt || (f.method !== 0 && f.method !== 8)) || (idx.ents.some((f) => f.method === 8) && typeof DecompressionStream === 'undefined')) throw new Error('zip');
  return pageAhead(idx.ents.length, (i) => zipEntry(t, idx.size, idx.ents[i]), onFail);
}
// Chaque page est demandée quand elle sert, les deux suivantes partent en avance
function pageAhead(n, load, onFail) {
  const cache = new Map(), order = [];
  const get = (i) => {
    if (i < 0 || i >= n) return null;
    if (!cache.has(i)) {
      const p = load(i); cache.set(i, p); order.push(i);
      p.catch((e) => { cache.delete(i); if (onFail) onFail(e); });
      while (order.length > 14) cache.delete(order.shift());
    }
    return cache.get(i);
  };
  const src = imageSource(n, (i) => { const p = get(i); get(i + 1); get(i + 2); return p; });
  src.remote = true; src.forget = () => { cache.clear(); order.length = 0; };
  return src;
}
/* Lire un gros CBR sans l'attendre en entier. Un RAR n'a pas de sommaire, et Google Drive répond lentement aux petites demandes (une demi-seconde
   chacune) mais envoie vite les gros morceaux : le fichier arrive donc d'un trait, et chaque page se lit dès qu'elle est là. Le sommaire trouvé
   en chemin est gardé : la fois suivante, chaque page est demandée directement. rd(a, b) lit des octets, reçus ou déjà sur l'appareil. */
const RAR4SIG = [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00];
function rarVint(b, p) { let v = 0, m = 1; for (let i = p; i < b.length && i < p + 10; i++) { v += (b[i] & 0x7f) * m; m *= 128; if (!(b[i] & 0x80)) return [v, i + 1]; } return [-1, b.length + 1]; }
// Un en-tête à la position p : { type, len, data, … }, ou null s'il n'est pas valide
function rarHead(b, p, v5) {
  const h = b.subarray(p, p + 2048), dv = new DataView(h.buffer, h.byteOffset, h.byteLength);
  if (!v5) {
    if (h.length < 7) return null; const type = h[2], flags = dv.getUint16(3, true), len = dv.getUint16(5, true);
    if (type < 0x72 || type > 0x7b || len < 7 || len > h.length || (crc32(h.subarray(2, len)) & 0xffff) !== dv.getUint16(0, true)) return null;
    let data = (flags & 0x8000 || type === 0x74) && len >= 11 ? dv.getUint32(7, true) : 0;
    if (type === 0x73) return { type: 'main', len, data: 0, solid: !!(flags & 8), multi: !!(flags & 1), crypt: !!(flags & 0x80) };
    if (type === 0x7b) return { type: 'end', len, data: 0 };
    if (type !== 0x74) return { type: 'other', len, data };
    const big = !!(flags & 0x100), at = big ? 40 : 32; if (big) data += dv.getUint32(32, true) * 4294967296;
    const name = new TextDecoder().decode(h.subarray(at, at + dv.getUint16(26, true))).replace(/\0[\s\S]*$/, '').replace(/\\/g, '/');
    return { type: 'file', len, data, name, dir: (flags & 0xe0) === 0xe0, crypt: !!(flags & 4), cut: !!(flags & 3), solid: !!(flags & 0x10), store: h[25] === 0x30 };
  }
  let [hs, q] = rarVint(h, 4); if (hs < 2 || q + hs > h.length || crc32(h.subarray(4, q + hs)) !== dv.getUint32(0, true)) return null;
  const len = q + hs; let type, flags, data = 0; [type, q] = rarVint(h, q); [flags, q] = rarVint(h, q);
  if (flags & 1) q = rarVint(h, q)[1]; if (flags & 2) [data, q] = rarVint(h, q);
  if (type === 1) { const af = rarVint(h, q)[0]; return { type: 'main', len, data, solid: !!(af & 4), multi: !!(af & 1) }; }
  if (type === 4) return { type: 'main', len, data, crypt: true };
  if (type === 5) return { type: 'end', len, data };
  if (type !== 2) return { type: 'other', len, data };
  let ff, ci, nl; [ff, q] = rarVint(h, q); q = rarVint(h, q)[1]; q = rarVint(h, q)[1]; if (ff & 2) q += 4; if (ff & 4) q += 4;
  [ci, q] = rarVint(h, q); q = rarVint(h, q)[1]; [nl, q] = rarVint(h, q);
  return { type: 'file', len, data, name: new TextDecoder().decode(h.subarray(q, q + nl)), dir: !!(ff & 1), cut: !!(flags & 0x18), solid: !!(ci & 64), store: ((ci >> 7) & 7) === 0 };
}
const rarBad = (h) => !h || h.solid || h.multi || h.crypt || h.cut; // page par page impossible (archive solide, chiffrée, en plusieurs volumes)
const rarImg = (h) => h.type === 'file' && !h.dir && IMG_RE.test(h.name) && !/(^|\/)(__MACOSX|\.)/.test(h.name);
const rarV5 = (sig) => (RAR4SIG.every((x, i) => sig[i] === x || (i === 6 && sig[i] === 1)) ? sig[6] === 1 : null);
const rarSort = (ents) => ents.sort((a, b) => natural(a.name, b.name));
async function rarIndex(rd, size) {
  const v5 = rarV5(await rd(0, 8)); if (v5 === null) return null;
  const ents = []; let head = null;
  for (let o = v5 ? 8 : 7; o < size;) {
    const h = rarHead(await rd(o, Math.min(size, o + 2048)), 0, v5); if (rarBad(h)) return null;
    if (h.type === 'end') break; if (h.type === 'main') head = [0, o + h.len];
    if (rarImg(h) && o + h.len + h.data <= size) ents.push({ name: h.name, o, len: h.len, data: h.data, store: h.store });
    o += h.len + h.data;
  }
  return head && ents.length ? { size, v5, head, ents: rarSort(ents) } : null;
}
// Une page : telle quelle si elle est rangée sans compression, sinon seule dans une petite archive que l'UnRAR officiel ouvre
async function rarPage(rd, idx, i) {
  const f = idx.ents[i], type = /\.png$/i.test(f.name) ? 'image/png' : /\.webp$/i.test(f.name) ? 'image/webp' : /\.gif$/i.test(f.name) ? 'image/gif' : 'image/jpeg';
  if (f.store) return new Blob([await rd(f.o + f.len, f.o + f.len + f.data)], { type });
  const hdr = (bytes) => { const b = new Uint8Array(bytes), c = crc32(b); return new Uint8Array([c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24, ...b]); };
  if (!idx.top) idx.top = idx.v5 ? new Blob([await rd(0, 8), hdr([3, 1, 0, 0])]) : new Blob([await rd(idx.head[0], idx.head[1])]);
  const body = await rd(f.o, f.o + f.len + f.data), end = idx.v5 ? hdr([3, 5, 0, 0]) : new Uint8Array([0xc4, 0x3d, 0x7b, 0x00, 0x40, 0x07, 0x00]);
  const u = await unrarOpen(await new Blob([idx.top, body, end]).arrayBuffer()); return new Blob([await u.get(u.names[0])], { type });
}
async function rangeRarSource(t, onFail, onp) {
  const size = await fileSize(t), key = 'rar:' + t.id, idx = await idbGet('trans', key).catch(() => null);
  if (!idx || idx.size !== size) return streamRarSource(t, size, key, onFail, onp);
  const rd = async (a, b, k = 0) => { try { return await readRange(t, a, b); } catch (e) { if (e instanceof NeedAuth || k >= 2) throw e; await sleep(600 * (k + 1)); return rd(a, b, k + 1); } };
  const p0 = rarPage(rd, idx, 0); await p0; // une première page qui ne s'ouvre pas : on passe au téléchargement complet
  return pageAhead(idx.ents.length, (i) => (i ? rarPage(rd, idx, i) : p0), onFail);
}
// Le fichier arrive d'un trait ; les pages sont rendues au fur et à mesure. Complet, il reste sur l'appareil comme les autres tomes ouverts.
async function streamRarSource(t, size, key, onFail, onp) {
  const parts = [], ents = [], wait = []; let got = 0, tail = [], held = 0, next = 0, v5 = null, head = null, done = false, err = null, stopped = false; const ctl = new AbortController();
  const fold = () => { if (held) { parts.push({ o: got - held, n: held, b: new Blob(tail) }); tail = []; held = 0; } };
  const rd = async (a, b) => { if (b > got - held) fold(); const l = []; for (const p of parts) { const x = Math.max(a, p.o), y = Math.min(b, p.o + p.n); if (x < y) l.push(p.b.slice(x - p.o, y - p.o)); } return new Uint8Array(await new Blob(l).arrayBuffer()); };
  const idx = { size, get v5() { return v5; }, get head() { return head; }, ents };
  const wake = () => { for (let i = wait.length - 1; i >= 0; i--) { const w = wait[i], e = ents[w.i]; if (err) { wait.splice(i, 1); w.no(err); } else if (e && got >= e.o + e.len + e.data) { wait.splice(i, 1); w.ok(); } else if (done) { wait.splice(i, 1); w.no(new Error('page')); } } };
  const ready = (i) => new Promise((ok, no) => { wait.push({ i, ok, no }); wake(); });
  const scan = async () => {
    if (v5 === null && got >= 8) { v5 = rarV5(await rd(0, 8)); if (v5 === null) throw new Error('rar'); next = v5 ? 8 : 7; }
    while (v5 !== null && next < size && got >= Math.min(size, next + 2048)) {
      const h = rarHead(await rd(next, Math.min(size, next + 2048)), 0, v5); if (rarBad(h)) throw new Error('rar');
      if (h.type === 'end') { next = size; break; } if (h.type === 'main') head = [0, next + h.len];
      if (rarImg(h)) { if (ents.length && natural(ents[ents.length - 1].name, h.name) > 0) src.mixed = true; ents.push({ name: h.name, o: next, len: h.len, data: h.data, store: h.store }); }
      next += h.len + h.data;
    }
  };
  const src = pageAhead(1e9, (i) => ready(i).then(() => rarPage(rd, idx, i)), onFail), hint = (POS[t.id] || {}).n || 0;
  Object.defineProperty(src, 'numPages', { get: () => (done ? ents.length : Math.max(ents.length + 3, hint > 1 ? hint : Math.round(size / (ents.length > 4 ? next / ents.length : 1.3e6)))) });
  src.growing = true; src.destroy = () => { if (!done && got < size / 2) { stopped = true; ctl.abort(); } }; // plus de la moitié est là : le reste arrive et le tome est gardé
  const run = async () => {
    for (let k = 0; got < size;) {
      try {
        const r = await api('files/' + t.id + '?alt=media&supportsAllDrives=true', { signal: ctl.signal, ...(got ? { headers: { Range: 'bytes=' + got + '-' } } : {}) }), q = r.body.getReader();
        if (got && r.status === 200) { let skip = got; while (skip > 0) { const { done: e, value } = await q.read(); if (e) throw new Error('coupé'); if (value.length > skip) { tail.push(value.subarray(skip)); held += value.length - skip; got += value.length - skip; } skip -= value.length; } }
        for (;;) { const { done: e, value } = await q.read(); if (e) break; tail.push(value); held += value.length; got += value.length; k = 0; if (held > 4e6) fold(); await scan(); wake(); if (onp) onp(got / size, src); }
        if (got < size) throw new Error('coupé');
      } catch (e) { if (stopped || e instanceof NeedAuth || e.message === 'rar' || k >= 4) throw e; await sleep(700 * ++k); }
    }
    fold(); await scan(); if (!head || !ents.length) throw new Error('rar');
    done = true; src.growing = false;
    if (src.mixed) { const was = ents.map((e) => e.name); rarSort(ents); src.order = (i) => ents.findIndex((e) => e.name === was[i]); src.forget(); } // pages rangées dans le désordre : on remet tout en place à la fin
    wake(); if (onp) onp(1, src);
    idbPut('trans', key, { size, v5, head, ents: ents.slice() }).catch(() => {});
    try { await putLocal(t.id, { kind: 'rar', blobs: [new Blob(parts.map((p) => p.b))] }, false); persist(); await evict(t.id); const l = await getLocal(t.id); if (l && l.blobs[0].size === size) parts.splice(0, parts.length, { o: 0, n: size, b: l.blobs[0] }); } catch (e) {} // lu depuis l'appareil, plus rien en mémoire
  };
  run().catch((e) => { if (stopped) return; err = e; wake(); if (src.up && onFail) onFail(e); });
  await ready(0).then(() => rarPage(rd, idx, 0)); src.up = true; // rien de lisible : l'appli passe au téléchargement complet
  return src;
}
// Couverture d'un CBR (RAR 4) sans le télécharger : on saute d'en-tête en en-tête pour lister les pages,
// on ne télécharge que la première, et on la décompresse en la plaçant seule dans une petite archive.
// UnRAR officiel (WebAssembly) : sait lire les RAR que libarchive refuse (« filtres » RAR 3, RAR 5)
let UNRAR = null;
async function loadUnrar() {
  if (!UNRAR) UNRAR = (async () => {
    const mod = await import('./vendor/unrar/unrar.bundle.js');
    const wasmBinary = await (await fetch(new URL('vendor/unrar/unrar.wasm', location.href).href)).arrayBuffer();
    return { mod, wasmBinary };
  })().catch((e) => { UNRAR = null; throw e; });
  return UNRAR;
}
// UnRAR ne sait tenir qu'une archive à la fois : ouvrir une couverture pendant une lecture rendait les pages suivantes illisibles.
// Chacun passe donc à son tour, et une archive délogée par une autre est rouverte avant de servir.
let UNRARQ = Promise.resolve(), UNRARCUR = null;
const unrarTurn = (fn) => { const p = UNRARQ.then(fn); UNRARQ = p.catch(() => {}); return p; };
async function unrarOpen(buf) {
  const { mod, wasmBinary } = await loadUnrar(); let ex = null;
  const open = async () => { ex = await mod.createExtractorFromData({ wasmBinary: wasmBinary.slice(0), data: buf }); UNRARCUR = ex; return [...ex.getFileList().fileHeaders]; };
  const names = (await unrarTurn(open)).filter((h) => !h.flags.directory).map((h) => h.name);
  const get = (name) => unrarTurn(async () => { if (UNRARCUR !== ex) await open(); const f = [...ex.extract({ files: [name] }).files][0]; if (!f || !f.extraction) throw new Error('page illisible'); return f.extraction; });
  return { names, get };
}
async function loadArchiveLib() {
  const { Archive } = await import('./vendor/libarchive/src/libarchive.js');
  if (!loadArchiveLib.ok) { Archive.init({ workerUrl: new URL('vendor/libarchive/dist/worker-bundle.js', location.href).href }); loadArchiveLib.ok = true; }
  return Archive;
}
async function rarFirstImage(t) {
  const size = await fileSize(t); if (!size) return null;
  const sig = await readRange(t, 0, 7);
  if (sig[0] === 0x50 && sig[1] === 0x4b) return zipFirstImage(t); // un « .cbr » qui est en fait un zip
  if (String.fromCharCode(...sig.subarray(0, 4)) !== 'Rar!') return null;
  if (sig[6] === 1) return rar5FirstImage(t, size); // RAR 5 (les archives récentes)
  if (sig[6] !== 0) return null;
  let o = 7, main = null; const files = [];
  for (let k = 0; k < 400 && o + 7 < size; k++) {
    const h = await readRange(t, o, Math.min(size, o + 512)), dv = new DataView(h.buffer, h.byteOffset, h.byteLength);
    const type = h[2], flags = dv.getUint16(3, true), hsize = dv.getUint16(5, true);
    if (hsize < 7) break;
    if (type === 0x73) { if (flags & 0x0008) return null; main = { o, hsize }; o += hsize; continue; } // archive « solide » : impossible page par page
    if (type === 0x7b) break;
    let add = flags & 0x8000 || type === 0x74 ? dv.getUint32(7, true) : 0;
    if (type === 0x74) {
      if (flags & 0x0100) add += dv.getUint32(32, true) * 4294967296;
      const nlen = dv.getUint16(26, true), name = new TextDecoder().decode(h.subarray(flags & 0x0100 ? 40 : 32, (flags & 0x0100 ? 40 : 32) + nlen)).replace(/\0.*$/, '');
      if (!(flags & 0x0004) && !(flags & 0x0010) && IMG_RE.test(name) && !/__MACOSX/.test(name)) files.push({ o, hsize, pack: add, name });
    }
    o += hsize + add;
    if (inOrder(files)) break; // l'archive est rangée dans l'ordre des pages : inutile de lire toutes les en-têtes
  }
  if (!main || !files.length) return null;
  files.sort((a, b) => natural(a.name, b.name));
  const f = coverPick(files, (x) => x.name); if (f.pack > 30e6) return null;
  const [head, body] = await Promise.all([readRange(t, 0, main.o + main.hsize), readRange(t, f.o, f.o + f.hsize + f.pack)]);
  const end = new Uint8Array([0xc4, 0x3d, 0x7b, 0x00, 0x40, 0x07, 0x00]);
  const type = /\.png$/i.test(f.name) ? 'image/png' : 'image/jpeg';
  try {
    const mini = await new Blob([head, body, end]).arrayBuffer(), u = await unrarOpen(mini);
    if (u.names.length) return new Blob([await u.get(u.names[0])], { type });
  } catch (e) {}
  const Archive = await loadArchiveLib();
  const arc = await Archive.open(new File([head, body, end], 'couverture.cbr'));
  try {
    const list = await arc.getFilesArray(); if (!list.length) return null;
    const file = await list[0].file.extract();
    return new Blob([file], { type: /\.png$/i.test(f.name) ? 'image/png' : 'image/jpeg' });
  } finally { try { arc._worker.terminate(); } catch (e) {} }
}
// Couverture d'un RAR 5 sans le télécharger : en-têtes à longueur variable, lus un par un ;
// une page « stockée » (sans compression, le cas de la plupart des scans) se lit telle quelle,
// une page compressée est placée seule dans une petite archive que l'UnRAR officiel ouvre.
const crc32 = (b) => { let c = -1; for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return (c ^ -1) >>> 0; };
async function rar5FirstImage(t, size) {
  const vint = (b, p) => { let v = 0, m = 1; for (let i = p; i < b.length && i < p + 10; i++) { v += (b[i] & 0x7f) * m; m *= 128; if (!(b[i] & 0x80)) return [v, i + 1]; } return [-1, b.length]; };
  let o = 8, main = null, solid = false, n = 0; const files = [];
  for (let k = 0; k < 800 && o + 7 < size; k++) {
    let h = await readRange(t, o, Math.min(size, o + 1024));
    let [hs, p] = vint(h, 4); if (hs < 2) break;
    const len = p + hs; // CRC + taille + en-tête
    if (len > h.length && o + len <= size) h = await readRange(t, o, o + len);
    let type, flags, extra = 0, data = 0;
    [type, p] = vint(h, p); [flags, p] = vint(h, p);
    if (flags & 1) [extra, p] = vint(h, p);
    if (flags & 2) [data, p] = vint(h, p);
    if (type === 1) { let af; [af, p] = vint(h, p); solid = !!(af & 4); main = true; }
    else if (type === 4) return null; // en-têtes chiffrés
    else if (type === 5) break;
    else if (type === 2) {
      let ff, ci, nl; [ff, p] = vint(h, p); p = vint(h, p)[1]; p = vint(h, p)[1]; // drapeaux, taille, attributs
      if (ff & 2) p += 4; if (ff & 4) p += 4;
      [ci, p] = vint(h, p); p = vint(h, p)[1]; [nl, p] = vint(h, p);
      const name = new TextDecoder().decode(h.subarray(p, p + nl));
      if (!(ff & 1)) files.push({ o, len, pack: data, name, i: n++, store: ((ci >> 7) & 7) === 0 });
    }
    o += len + data;
    if (inOrder(files.filter((x) => IMG_RE.test(x.name)))) break;
  }
  const imgs = files.filter((x) => IMG_RE.test(x.name) && !/__MACOSX/.test(x.name)).sort((a, b) => natural(a.name, b.name));
  if (!main || !imgs.length) return null;
  // archive « solide » : seule la toute première page de l'archive se lit sans tout le reste
  const f = solid ? (files[0] && imgs.includes(files[0]) ? files[0] : null) : coverPick(imgs, (x) => x.name);
  if (!f || f.pack > 30e6) return null;
  const type = /\.png$/i.test(f.name) ? 'image/png' : /\.webp$/i.test(f.name) ? 'image/webp' : 'image/jpeg';
  if (f.store) return new Blob([await readRange(t, f.o + f.len, f.o + f.len + f.pack)], { type });
  // en-tête principal refait à neuf (sans « quick open » ni volumes), puis la page, puis la fin d'archive
  const hdr = (bytes) => { const b = new Uint8Array(bytes), c = crc32(b); return new Uint8Array([c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24, ...b]); };
  const [sig, body] = await Promise.all([readRange(t, 0, 8), readRange(t, f.o, f.o + f.len + f.pack)]);
  const u = await unrarOpen(await new Blob([sig, hdr([3, 1, 0, 0]), body, hdr([3, 5, 0, 0])]).arrayBuffer());
  return u.names.length ? new Blob([await u.get(u.names[0])], { type }) : null;
}
const covering = new Set();
let TEXTISH = ls.get('cpc:textish', {}); // seriesId -> true si c'est un livre de texte
async function ensureCover(t, src) {
  if (!t || covering.has(t.id)) return;
  let has = false;
  try { has = !!(await idbGet('covers', t.id)); } catch (e) { return; }
  if (has && (!src.textChars || t.s in TEXTISH)) return;
  covering.add(t.id);
  try {
    if (src.textChars && !(t.s in TEXTISH)) {
      // Un PDF surtout fait de texte (roman, recueil) va dans « Livres »
      let chars = 0; const n = Math.min(src.numPages, 4);
      for (let i = Math.min(1, src.numPages - 1); i < n; i++) chars += await src.textChars(i).catch(() => 0);
      TEXTISH[t.s] = chars / Math.max(1, n - Math.min(1, src.numPages - 1)) > 700; ls.set('cpc:textish', TEXTISH);
      if (TEXTISH[t.s] && window.onLibrary) render();
    }
    if (has) return;
    let cv = await src.render(0, 360);
    if (cv.width > 360) {
      const c2 = document.createElement('canvas'); c2.width = 360; c2.height = Math.round(cv.height * 360 / cv.width);
      const g = c2.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, c2.width, c2.height); cv = c2;
    }
    const b = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.78));
    if (b) { await storeCover(t, b); if (t.kind !== 'pdf') shareCover(t, b); }
  } catch (e) {} finally { covering.delete(t.id); }
}

/* ---------- Sources de pages ---------- */
const QK = () => ({ eco: 0.6, std: 1, max: 1.6 }[SET.quality] || 1);
let MAXPX = (MOBILE ? 6e6 : 12e6) * QK();
function applyQuality() { MAXPX = (MOBILE ? 6e6 : 12e6) * QK(); }
async function renderPdfPage(page, tw) {
  const v1 = page.getViewport({ scale: 1 });
  let sc = tw / v1.width;
  if (v1.width * v1.height * sc * sc > MAXPX) sc = Math.sqrt(MAXPX / (v1.width * v1.height));
  const vp = page.getViewport({ scale: sc });
  const cv = document.createElement('canvas');
  cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  cv._sc = sc;
  return cv;
}
function pdfSource(pdf) {
  let task = null;
  return {
    numPages: pdf.numPages,
    async render(i, tw) { return renderPdfPage(await pdf.getPage(i + 1), tw); },
    async textChars(i) { const tc = await (await pdf.getPage(i + 1)).getTextContent(); return tc.items.reduce((n, it) => n + (it.str ? it.str.length : 0), 0); },
    pdf,
    cancelRegion() { if (task) { try { task.cancel(); } catch (e) {} task = null; } },
    async renderRegion(i, r, sc0, k) {
      const pg = await pdf.getPage(i + 1);
      const maxPx = (MOBILE ? 8e6 : 16e6) * QK();
      if (r.w * r.h * k * k > maxPx) k = Math.sqrt(maxPx / (r.w * r.h));
      const vp = pg.getViewport({ scale: sc0 * k });
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(r.w * k); cv.height = Math.ceil(r.h * k);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      const t = pg.render({ canvasContext: ctx, viewport: vp, transform: [1, 0, 0, 1, -r.x * k, -r.y * k] });
      this.cancelRegion(); task = t;
      await t.promise;
      if (task === t) task = null;
      return cv;
    },
    destroy() { try { pdf.destroy(); } catch (e) {} }
  };
}
async function decode(blob) {
  try { return await createImageBitmap(blob); } catch (e) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { URL.revokeObjectURL(u); res(im); };
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('image')); };
      im.src = u;
    });
  }
}
function imageSource(n, getBlob) {
  return {
    numPages: n,
    async render(i, tw) {
      const img = await decode(await getBlob(i));
      const w = img.width, h = img.height;
      let sc = Math.min(1, Math.max(tw, 300) * 1.5 / w);
      if (w * h * sc * sc > MAXPX) sc = Math.sqrt(MAXPX / (w * h));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc));
      const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, cv.width, cv.height);
      if (img.close) img.close();
      cv._sc = sc;
      return cv;
    },
    destroy() {}
  };
}
async function sniff(blob) {
  try {
    const b = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
    if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'pdf';
    if (b[0] === 0x50 && b[1] === 0x4b) return 'zip';
    if (b[0] === 0x52 && b[1] === 0x61 && b[2] === 0x72 && b[3] === 0x21) return 'rar';
    if (b[0] === 0x37 && b[1] === 0x7a) return 'rar';
  } catch (e) {}
  return null;
}
const badFile = (title) => new Error('« ' + title + " » n'a pas pu être ouvert.");
async function openSource(title, data) {
  if (data.kind === 'imgs') return imageSource(data.blobs.length, (i) => Promise.resolve(data.blobs[i]));
  const blob = data.blobs[0];
  const kind = (await sniff(blob)) || data.kind;
  if (kind === 'pdf') {
    if (!window.pdfjsLib) throw new Error("Le lecteur PDF n'a pas pu se charger.");
    try { return pdfSource(await pdfjsLib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise); }
    catch (e) { throw e && e.name === 'PasswordException' ? new Error('« ' + title + ' » est protégé par un mot de passe.') : badFile(title); }
  }
  if (kind === 'zip') {
    if (!window.JSZip) throw new Error("Le lecteur d'archives n'a pas pu se charger.");
    let zip; try { zip = await JSZip.loadAsync(blob); } catch (e) { throw badFile(title); }
    const ents = Object.values(zip.files).filter((f) => !f.dir && IMG_RE.test(f.name) && !/(^|\/)(__MACOSX\/|\.)/.test(f.name)).sort((a, b) => natural(a.name, b.name));
    if (!ents.length) throw new Error('Aucune image dans « ' + title + ' ».');
    return imageSource(ents.length, (i) => ents[i].async('blob'));
  }
  // CBR / RAR / 7z : libarchive (WebAssembly), chargé seulement quand il sert
  let Archive;
  try { ({ Archive } = await import('./vendor/libarchive/src/libarchive.js')); }
  catch (e) { throw new Error("Le lecteur d'archives RAR n'a pas pu se charger."); }
  Archive.init({ workerUrl: new URL('vendor/libarchive/dist/worker-bundle.js', location.href).href });
  let arc, list;
  // RAR : UnRAR officiel d'abord (il lit tout), libarchive pour le reste (7z…)
  if (kind === 'rar') {
    try { // page par page aussi : un CBR de 300 Mo n'est jamais chargé en entier en mémoire
      const rd = async (a, b) => new Uint8Array(await blob.slice(a, b).arrayBuffer()), idx = await rarIndex(rd, blob.size);
      if (idx) { await rarPage(rd, idx, 0); return imageSource(idx.ents.length, (i) => rarPage(rd, idx, i)); }
    } catch (e) {}
    try {
      const u = await unrarOpen(await blob.arrayBuffer());
      const names = u.names.filter((n) => IMG_RE.test(n) && !/(^|\/)(__MACOSX|\.)/.test(n)).sort(natural);
      if (names.length) return imageSource(names.length, async (i) => new Blob([await u.get(names[i])], { type: /\.png$/i.test(names[i]) ? 'image/png' : 'image/jpeg' }));
    } catch (e) {}
  }
  try {
    arc = await Archive.open(blob instanceof File ? blob : new File([blob], 'tome.cbr'));
    list = (await arc.getFilesArray()).filter((x) => IMG_RE.test(x.file.name) && !/(^|\/)(__MACOSX|\.)/.test((x.path || '') + x.file.name))
      .sort((a, b) => natural((a.path || '') + a.file.name, (b.path || '') + b.file.name));
  } catch (e) { throw badFile(title); }
  if (!list.length) throw new Error('Aucune image dans « ' + title + ' ».');
  let chain = Promise.resolve();
  const src = imageSource(list.length, (i) => { const p = chain.then(() => list[i].file.extract()); chain = p.catch(() => {}); return p; });
  src.destroy = () => { try { arc._worker.terminate(); } catch (e) {} };
  return src;
}

/* Petit curseur glissant des contrôles segmentés */
function paintSeg(seg) {
  if (!seg) return;
  const th = $('.thumb', seg), on = $$('button', seg).find((b) => b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true');
  if (!th) return;
  if (!on) { th.style.opacity = '0'; return; }
  if (!on.offsetWidth) return;
  const first = !th.dataset.p;
  if (first) th.style.transition = 'none';
  th.style.opacity = '1';
  th.style.width = on.offsetWidth + 'px';
  th.style.transform = 'translateX(' + (on.offsetLeft - 2) + 'px)';
  if (first) { th.dataset.p = '1'; void th.offsetWidth; th.style.transition = ''; }
}
function paintSegs(root) { for (const s of $$('.seg', root)) paintSeg(s); }

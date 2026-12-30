/* SuGoy — audio.js : livres audio.
   Lecture (dans le Drive ou téléchargé), chapitres, vitesse, minuterie, reprise synchronisée,
   et retranscription phrase par phrase : sous-titres fournis (.srt, .vtt, .lrc) ou reconnaissance vocale
   Whisper qui tourne sur l'appareil (rien n'est envoyé ailleurs). */
'use strict';

const AU = $('#au');
const A = { tome: null, series: null, url: null, rate: SET.speed || 1, sleepEnd: 0, sleepChapter: false, sleepT: 0, saveT: 0, chapters: [], loading: false, err: '' };

/* ---------- Jeton pour le service worker (lecture en continu depuis le Drive) ---------- */
function shareToken() {
  if (!('caches' in window)) return;
  caches.open('cpc-auth').then((c) => (tokenOk() ? c.put('tok', new Response(AUTH.tok.v)) : c.delete('tok'))).catch(() => {});
}
function streamURL(t) {
  if (navigator.serviceWorker && navigator.serviceWorker.controller) return new URL('__drive/' + t.id, location.href).href;
  return DRIVE + 'files/' + t.id + '?alt=media&supportsAllDrives=true&access_token=' + encodeURIComponent(AUTH.tok.v);
}

/* ---------- Lecture ---------- */
// iPhone : le lecteur audio doit être « débloqué » par un toucher avant de pouvoir jouer après un chargement
let blessed = false;
function bless() {
  if (blessed || (AU.src && !AU.paused)) return;
  try {
    const n = 2205, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    if (!AU.src) { AU.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })); const p = AU.play(); if (p && p.catch) p.catch(() => {}); }
    blessed = true;
  } catch (e) {}
}
const fmtTime = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
async function loadChapter(t, at, autoplay) {
  if (!t) return;
  const sameFile = A.tome && A.tome.id === t.id && AU.src;
  A.tome = t; A.series = seriesOf(t.s); A.err = '';
  if (!sameFile) {
    if (A.url && A.url.startsWith('blob:')) URL.revokeObjectURL(A.url);
    A.url = null; A.loading = true; paintPlayer();
    let data = null; try { data = await getLocal(t.id); } catch (e) {}
    // Plusieurs façons de lire, essayées dans l'ordre : fichier téléchargé, service worker, lien direct du Drive
    const urls = [];
    if (data && data.blobs && data.blobs[0]) urls.push(URL.createObjectURL(data.blobs[0]));
    else if (navigator.onLine && tokenOk()) {
      await new Promise((r) => { shareToken(); setTimeout(r, 60); });
      if (navigator.serviceWorker && navigator.serviceWorker.controller) urls.push(new URL('__drive/' + t.id, location.href).href);
      urls.push(DRIVE + 'files/' + t.id + '?alt=media&supportsAllDrives=true&access_token=' + encodeURIComponent(AUTH.tok.v));
    } else { A.loading = false; A.err = !navigator.onLine ? 'Hors ligne : télécharge ce livre pour l’écouter sans réseau.' : 'Connecte-toi à Google Drive pour écouter.'; paintPlayer(); if (!tokenOk() && navigator.onLine) login(false, route()); return; }
    const start = at != null ? at : (POS[t.id] && POS[t.id].p < POS[t.id].n - 20 ? Math.max(0, POS[t.id].p - 3) : 0);
    // Dernier recours (navigateur sans service worker) : le chapitre entier est chargé puis lu
    if (!urls[0] || !urls[0].startsWith('blob:')) urls.push(async () => URL.createObjectURL(await (await api('files/' + t.id + '?alt=media&supportsAllDrives=true')).blob()));
    for (let u of urls) {
      if (typeof u === 'function') { try { u = await u(); } catch (e) { continue; } if (A.tome !== t) { URL.revokeObjectURL(u); return; } }
      A.url = u; AU.src = u; AU.playbackRate = A.rate; AU.preservesPitch = true;
      await new Promise((res) => {
        const done = () => { AU.removeEventListener('loadedmetadata', done); AU.removeEventListener('error', done); clearTimeout(to); res(); };
        const to = setTimeout(done, 20000);
        AU.addEventListener('loadedmetadata', done); AU.addEventListener('error', done); AU.load();
      });
      if (A.tome !== t) return;
      if (!AU.error && AU.duration) break;
    }
    A.loading = false;
    if (AU.error || !AU.duration) { A.err = 'Ce fichier ne se lit pas en continu ici. Télécharge-le (flèche à côté du chapitre) pour l’écouter.'; paintPlayer(); return; }
    if (start) AU.currentTime = Math.min(start, (AU.duration || start + 1) - 1);
    mediaSession();
    TR.open(t);
    loadChapters(t);
  } else if (at != null) AU.currentTime = at;
  AU.playbackRate = A.rate;
  if (autoplay) play();
  paintPlayer(); paintMini();
}
function play() { const p = AU.play(); if (p && p.catch) p.catch(() => { paintPlayer(); }); }
function pause() { AU.pause(); }
function toggle() { if (!A.tome) return; AU.paused ? play() : pause(); }
function seekBy(d) { if (!A.tome) return; AU.currentTime = Math.max(0, Math.min((AU.duration || 0) - 0.5, AU.currentTime + d)); savePos(); paintPlayer(); }
function seekTo(s) { if (!A.tome) return; AU.currentTime = Math.max(0, s); savePos(); paintPlayer(); }
function chapterSibling(dir) {
  const s = A.series; if (!s) return null;
  const i = s.tomes.findIndex((x) => x.id === A.tome.id); return i < 0 ? null : s.tomes[i + dir] || null;
}
function nextChapter() {
  // Chapitres internes (fichier .m4b) d'abord, puis fichier suivant
  const c = A.chapters.find((x) => x.s > AU.currentTime + 1); if (c) { seekTo(c.s); return; }
  const n = chapterSibling(1); if (n) loadChapter(n, 0, true);
}
function prevChapter() {
  const cs = A.chapters.filter((x) => x.s < AU.currentTime - 3);
  if (cs.length) { seekTo(cs[cs.length - 1].s); return; }
  if (AU.currentTime > 5) { seekTo(0); return; }
  const p = chapterSibling(-1); if (p) loadChapter(p, 0, true);
}
const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
function cycleSpeed() { const i = SPEEDS.indexOf(A.rate); A.rate = SPEEDS[(i + 1) % SPEEDS.length]; AU.playbackRate = A.rate; setSet('speed', A.rate); paintPlayer(); toast('Vitesse ' + speedLabel()); }
const speedLabel = () => String(A.rate).replace('.', ',') + '×';
function setSleep(min) {
  clearInterval(A.sleepT); A.sleepEnd = 0; A.sleepChapter = false; AU.volume = 1;
  if (min === 'chapter') A.sleepChapter = true;
  else if (min) { A.sleepEnd = Date.now() + min * 60000; A.sleepT = setInterval(sleepTick, 1000); }
  paintPlayer();
}
function sleepTick() {
  if (!A.sleepEnd) return;
  const left = A.sleepEnd - Date.now();
  if (left <= 0) { pause(); setSleep(0); AU.volume = 1; toast('Minuterie : lecture arrêtée.'); return; }
  if (left < 10000) AU.volume = Math.max(0.05, left / 10000); // fondu les 10 dernières secondes
  if (VIEW === 'listen') paintSleep();
}
function savePos() { if (A.tome && AU.duration) setPos(A.tome.id, Math.floor(AU.currentTime), Math.floor(AU.duration)); }
AU.addEventListener('seeked', () => { if (VIEW === 'listen' && window.LST) { LST.scrolledAt = 0; highlightLine(AU.currentTime || 0, true); } TR.kick(); });
AU.addEventListener('timeupdate', () => { if (VIEW === 'listen') paintProgress(); paintMiniProgress(); TR.tick(AU.currentTime); });
AU.addEventListener('play', () => { paintPlayer(); paintMini(); if (window.wordTick) wordTick(); clearInterval(A.saveT); A.saveT = setInterval(savePos, 5000); TR.kick(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'; });
AU.addEventListener('pause', () => { savePos(); clearInterval(A.saveT); paintPlayer(); paintMini(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'; });
AU.addEventListener('ratechange', () => { if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && AU.duration) try { navigator.mediaSession.setPositionState({ duration: AU.duration, playbackRate: AU.playbackRate, position: AU.currentTime }); } catch (e) {} });
AU.addEventListener('ended', () => {
  savePos();
  if (A.sleepChapter) { setSleep(0); toast('Minuterie : fin du chapitre.'); return; }
  const n = chapterSibling(1); if (n) loadChapter(n, 0, true); else { toast('Fin du livre.'); paintPlayer(); }
});
AU.addEventListener('error', () => {
  if (!A.tome) return;
  // Jeton expiré pendant l'écoute : on se reconnecte et on reprend au même endroit
  if (!tokenOk() && A.url && !A.url.startsWith('blob:')) { savePos(); A.err = 'Session Google expirée.'; paintPlayer(); }
});
function mediaSession() {
  if (!('mediaSession' in navigator) || !A.tome) return;
  const art = coverFor(A.tome);
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: A.series ? A.series.title : A.tome.title, artist: fullTitle(A.tome), album: 'SuGoy', artwork: art ? [{ src: art, sizes: '512x512' }] : [] });
  } catch (e) {}
  const h = { play, pause, seekbackward: () => seekBy(-SET.skipBack), seekforward: () => seekBy(SET.skipFwd), previoustrack: prevChapter, nexttrack: nextChapter, seekto: (d) => seekTo(d.seekTime) };
  for (const [k, f] of Object.entries(h)) try { navigator.mediaSession.setActionHandler(k, f); } catch (e) {}
}
const ACOV = ls.get('cpc:acov2', {}); // seriesId -> image de couverture trouvée en ligne (livres audio et livres)
window.ACOV_ = () => ACOV;
function coverFor(t) { const u = ACOV[t.s] || COVURL.get(t.id) || ''; return u && u.startsWith('blob:') ? '' : u; }
const acovTried = new Set();
const nrm = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const STOPW = new Set(['le', 'la', 'les', 'l', 'de', 'des', 'du', 'd', 'et', 'a', 'au', 'aux', 'un', 'une', 'en', 'the', 'of', 'and']);
const JUNK_BOOK = /analyse|fiche de lecture|resume|guide de lecture|quiz|coffret|integrale|summary|study/;
// Apple Books : couvertures d'éditeur en grand (livres audio : la pochette de l'édition audio française)
async function itunesCover(q, media) {
  const r = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(q) + '&country=fr&media=' + media + '&limit=20');
  if (!r.ok) return '';
  const words = nrm(q).split(' ').filter((k) => k && !STOPW.has(k)); if (!words.length) return '';
  const x = ((await r.json()).results || []).find((it) => { const tt = nrm(it.trackName || it.collectionName); return words.every((k) => tt.split(' ').includes(k)) && !JUNK_BOOK.test(tt); });
  return x && x.artworkUrl100 ? x.artworkUrl100.replace(/\/\d+x\d+bb\./, media === 'audiobook' ? '/600x600bb.' : '/600x900bb.') : '';
}
// Wikipédia : l'image de la page dont le titre correspond (jeu, film, roman…)
async function wikiCover(q) {
  const k = nrm(q); if (!k) return '';
  for (const lang of ['en', 'fr']) {
    const d = await wiki(lang, { generator: 'search', gsrsearch: q, gsrlimit: '6', gsrnamespace: '0', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '600', pilicense: 'any' }).catch(() => null);
    const pg = ((d && d.query && d.query.pages) || []).sort((x, y) => (x.index || 0) - (y.index || 0)).find((p) => p.thumbnail && nrm(p.title.replace(/\s*\([^)]*\)\s*$/, '')) === k);
    if (pg) return pg.thumbnail.source;
  }
  return '';
}
async function wantBookCover(t) {
  if (!t || ACOV[t.s] || acovTried.has(t.s) || !navigator.onLine) return;
  acovTried.add(t.s);
  const s = seriesOf(t.s); if (!s) return;
  const full = s.q || s.title, short = full.split(/\s+[—–-]\s+|\s*\(/)[0].trim();
  const tries = s.audio
    ? [() => itunesCover(full, 'audiobook'), () => itunesCover(full, 'ebook'), () => gbFind(full).then((f) => (f && f.cover) || ''), () => wikiCover(short)]
    : [() => itunesCover(full, 'ebook'), () => wikiCover(short), () => gbFind(full).then((f) => (f && f.cover) || '')];
  let u = '';
  for (const f of tries) { try { u = await f(); } catch (e) { u = ''; } if (u) break; }
  if (!u) return;
  ACOV[t.s] = u; ls.set('cpc:acov2', ACOV);
  for (const el of $$('.cov[data-c]')) { const tt = TOMES.get(el.dataset.c); if (tt && tt.s === t.s) setCovImg($('img', el), u); }
}
const wantAudioCover = wantBookCover;

/* ---------- Chapitres internes et lecture des octets (MP4/M4B, MP3) ---------- */
async function readRange(t, a, b) {
  const local = await getLocal(t.id).catch(() => null);
  if (local && local.blobs && local.blobs[0]) return new Uint8Array(await local.blobs[0].slice(a, b).arrayBuffer());
  const r = await api('files/' + t.id + '?alt=media&supportsAllDrives=true', { headers: { Range: 'bytes=' + a + '-' + (b - 1) } });
  const buf = new Uint8Array(await r.arrayBuffer());
  return r.status === 200 && buf.length > b - a ? buf.subarray(a, b) : buf;
}
async function fileSize(t) {
  if (t.size) return t.size;
  const local = await getLocal(t.id).catch(() => null);
  if (local && local.blobs && local.blobs[0]) return local.blobs[0].size;
  return +((await (await api('files/' + t.id + '?fields=size&supportsAllDrives=true')).json()).size) || 0;
}
const MP4 = new Map(); // id -> tables de l'échantillonnage audio
const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const typ = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
async function mp4Index(t) {
  if (MP4.has(t.id)) return MP4.get(t.id);
  const size = await fileSize(t);
  // Repère la boîte « moov » (au début ou à la fin du fichier)
  let off = 0, moov = null;
  for (let guard = 0; off < size && guard < 50; guard++) {
    const h = await readRange(t, off, Math.min(size, off + 16));
    let len = u32(h, 0); const ty = typ(h, 4);
    if (len === 1) len = u32(h, 8) * 4294967296 + u32(h, 12); else if (len === 0) len = size - off;
    if (len < 8) break;
    if (ty === 'moov') { moov = await readRange(t, off, off + len); break; }
    off += len;
  }
  if (!moov) throw new Error('moov');
  const kids = (b, s, e) => { const out = []; let o = s; while (o + 8 <= e) { let l = u32(b, o); const ty = typ(b, o + 4); let h = 8; if (l === 1) { l = u32(b, o + 12); h = 16; } if (l < 8) break; out.push({ ty, s: o + h, e: o + l }); o += l; } return out; };
  const find = (b, s, e, path) => { let cur = { s, e }; for (const p of path) { const k = kids(b, cur.s, cur.e).find((x) => x.ty === p); if (!k) return null; cur = k; } return cur; };
  const b = moov, traks = kids(b, 8, b.length).filter((x) => x.ty === 'trak');
  const parseTrak = (tk) => {
    const hd = find(b, tk.s, tk.e, ['mdia', 'hdlr']); const handler = hd ? typ(b, hd.s + 8) : '';
    const md = find(b, tk.s, tk.e, ['mdia', 'mdhd']); const v1 = b[md.s] === 1;
    const ts = u32(b, md.s + (v1 ? 20 : 12)), dur = v1 ? u32(b, md.s + 24) * 4294967296 + u32(b, md.s + 28) : u32(b, md.s + 16);
    const st = find(b, tk.s, tk.e, ['mdia', 'minf', 'stbl']);
    const box = (n) => kids(b, st.s, st.e).find((x) => x.ty === n);
    const stts = box('stts'), stsc = box('stsc'), stsz = box('stsz'), stco = box('stco') || box('co64'), stsd = box('stsd');
    // Tailles
    const fixed = u32(b, stsz.s + 4), n = u32(b, stsz.s + 8), sizes = new Uint32Array(n);
    for (let i = 0; i < n; i++) sizes[i] = fixed || u32(b, stsz.s + 12 + i * 4);
    // Instants
    const times = new Float64Array(n + 1); let si = 0, tt = 0;
    for (let e = 0, ne = u32(b, stts.s + 4); e < ne; e++) { const cnt = u32(b, stts.s + 8 + e * 8), d = u32(b, stts.s + 12 + e * 8); for (let k = 0; k < cnt && si < n; k++) { times[si++] = tt / ts; tt += d; } }
    times[n] = tt / ts;
    // Positions dans le fichier
    const co64 = stco.ty === 'co64', nc = u32(b, stco.s + 4), chunks = new Float64Array(nc);
    for (let i = 0; i < nc; i++) chunks[i] = co64 ? u32(b, stco.s + 8 + i * 8) * 4294967296 + u32(b, stco.s + 12 + i * 8) : u32(b, stco.s + 8 + i * 4);
    const offs = new Float64Array(n), ns = u32(b, stsc.s + 4); let s2 = 0;
    for (let e = 0; e < ns; e++) {
      const first = u32(b, stsc.s + 8 + e * 12) - 1, per = u32(b, stsc.s + 12 + e * 12), last = e + 1 < ns ? u32(b, stsc.s + 8 + (e + 1) * 12) - 1 : nc;
      for (let c = first; c < last && s2 < n; c++) { let o = chunks[c]; for (let k = 0; k < per && s2 < n; k++) { offs[s2] = o; o += sizes[s2]; s2++; } }
    }
    // Configuration AAC (esds)
    let asc = null;
    if (handler === 'soun') {
      const ent = kids(b, stsd.s + 8, stsd.e)[0];
      if (ent && (ent.ty === 'mp4a')) {
        const ver = (b[ent.s + 8] << 8) | b[ent.s + 9]; // description son QuickTime v0, v1 ou v2
        const es = kids(b, ent.s + 28 + (ver === 1 ? 16 : ver === 2 ? 36 : 0), ent.e).find((x) => x.ty === 'esds');
        if (es) {
          let p = es.s + 4;
          const desc = () => { const tag = b[p++]; let l = 0; for (let k = 0; k < 4; k++) { const v = b[p++]; l = (l << 7) | (v & 0x7f); if (!(v & 0x80)) break; } return { tag, l }; };
          let d = desc();
          if (d.tag === 3) { p += 2; const f = b[p++]; if (f & 0x80) p += 2; if (f & 0x40) p += b[p] + 1; if (f & 0x20) p += 2; d = desc(); }
          if (d.tag === 4) { p += 13; d = desc(); }
          if (d.tag === 5) asc = b.slice(p, p + d.l);
        }
      }
    }
    return { handler, ts, dur: dur / ts, n, sizes, times, offs, asc };
  };
  const tracks = traks.map(parseTrak);
  const audio = tracks.find((x) => x.handler === 'soun');
  if (!audio || !audio.asc) throw new Error('aac');
  // Chapitres : boîte Nero « chpl », sinon piste de texte QuickTime
  const chapters = [];
  const chpl = find(b, 8, b.length, ['udta', 'chpl']);
  if (chpl) {
    const v = b[chpl.s], cnt = b[chpl.s + (v ? 8 : 4)]; let o = chpl.s + (v ? 9 : 5);
    for (let k = 0; k < cnt && o < chpl.e; k++) {
      const st = (u32(b, o) * 4294967296 + u32(b, o + 4)) / 1e7; const l = b[o + 8];
      chapters.push({ s: st, title: new TextDecoder().decode(b.subarray(o + 9, o + 9 + l)) }); o += 9 + l;
    }
  }
  const text = tracks.find((x) => x.handler === 'text' || x.handler === 'sbtl');
  if (!chapters.length && text && text.n && text.n < 2000) {
    try {
      const a0 = Math.min(...text.offs), a1 = Math.max(...Array.from(text.offs, (o, i) => o + text.sizes[i]));
      if (a1 - a0 < 2e6) {
        const raw = await readRange(t, a0, a1);
        for (let i = 0; i < text.n; i++) { const o = text.offs[i] - a0, l = (raw[o] << 8) | raw[o + 1]; chapters.push({ s: text.times[i], title: new TextDecoder().decode(raw.subarray(o + 2, o + 2 + l)) }); }
      }
    } catch (e) {}
  }
  const idx = { kind: 'mp4', size, audio, chapters: chapters.filter((c) => c.title.trim()) };
  MP4.set(t.id, idx);
  return idx;
}
async function loadChapters(t) {
  A.chapters = [];
  if (!/\.(mp4|m4a|m4b)$/i.test(t.name || '') && t.kind !== 'audio') return;
  try { const ix = await mp4Index(t); if (A.tome === t) { A.chapters = ix.chapters; if (VIEW === 'listen') paintChapters(); } } catch (e) {}
}
// Morceau d'audio [t0, t1] en échantillons 16 kHz mono (pour la reconnaissance vocale)
let actx = null;
function ctx() { if (!actx) { const C = window.AudioContext || window.webkitAudioContext; actx = new C(); } return actx; }
async function decodeTo16k(bytes, mime) {
  const buf = await new Promise((res, rej) => { const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength); const p = ctx().decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
  const n = Math.ceil(buf.duration * 16000);
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const off = new O(1, Math.max(1, n), 16000), src = off.createBufferSource();
  src.buffer = buf; src.connect(off.destination); src.start();
  const out = await off.startRendering();
  return new Float32Array(out.getChannelData(0));
}
const SR_IDX = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
async function pcmWindow(t, t0, t1, knownDur) {
  const isMp3 = /\.mp3$/i.test(t.name || '') || /mpeg/.test(t.mime || '');
  if (!isMp3) {
    let ix = null; try { ix = await mp4Index(t); } catch (e) {}
    if (ix) {
      const a = ix.audio, lo = Math.max(0, bsearch(a.times, t0)), hi = Math.min(a.n, bsearch(a.times, t1) + 1);
      if (hi <= lo) return null;
      let b0 = Infinity, b1 = 0; for (let i = lo; i < hi; i++) { b0 = Math.min(b0, a.offs[i]); b1 = Math.max(b1, a.offs[i] + a.sizes[i]); }
      const raw = await readRange(t, b0, b1);
      // En-têtes ADTS pour que le navigateur sache décoder chaque trame AAC
      const asc = a.asc; let ot = asc[0] >> 3, sfi = ((asc[0] & 7) << 1) | (asc[1] >> 7); const ch = (asc[1] >> 3) & 15 || 2;
      if (ot === 5 || ot === 29) { ot = 2; if (asc.length >= 3) sfi = ((asc[1] & 7) << 1) | (asc[2] >> 7); }
      if (sfi > 12) sfi = 4;
      const prof = Math.max(0, Math.min(3, ot - 1));
      let tot = 0; for (let i = lo; i < hi; i++) tot += a.sizes[i] + 7;
      const out = new Uint8Array(tot); let p = 0;
      for (let i = lo; i < hi; i++) {
        const sz = a.sizes[i], fl = sz + 7, o = a.offs[i] - b0;
        out[p] = 0xff; out[p + 1] = 0xf1; out[p + 2] = (prof << 6) | (sfi << 2) | ((ch >> 2) & 1); out[p + 3] = ((ch & 3) << 6) | (fl >> 11);
        out[p + 4] = (fl >> 3) & 0xff; out[p + 5] = ((fl & 7) << 5) | 0x1f; out[p + 6] = 0xfc;
        out.set(raw.subarray(o, o + sz), p + 7); p += fl;
      }
      return { pcm: await decodeTo16k(out, 'audio/aac'), start: a.times[lo] };
    }
  }
  // MP3 : position estimée dans le fichier d'après la durée, en sautant l'étiquette ID3 du début (pochette, titres…)
  const size = await fileSize(t), dur = knownDur || AU.duration || (POS[t.id] && POS[t.id].n) || 0;
  if (!dur) return null;
  const mi = await mp3Info(t, size), span = mi.end - mi.start;
  const b0 = Math.max(mi.start, Math.floor(mi.start + span * t0 / dur) - 2048), b1 = Math.min(mi.end, Math.ceil(mi.start + span * t1 / dur) + 4096);
  let raw = await readRange(t, b0, b1);
  // Safari refuse de décoder un morceau qui ne commence pas pile sur une trame MP3 : on se cale sur la première trame valide
  const f0 = mp3Sync(raw); if (f0 < 0) throw new Error('mp3');
  raw = raw.subarray(f0);
  const startAt = Math.max(0, ((b0 + f0 - mi.start) / span) * dur);
  return { pcm: await decodeTo16k(raw, 'audio/mpeg'), start: startAt };
}
const MP3I = new Map();
async function mp3Info(t, size) {
  if (MP3I.has(t.id)) return MP3I.get(t.id);
  let start = 0, end = size;
  try {
    const h = await readRange(t, 0, 10);
    if (h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) start = 10 + ((h[6] & 127) << 21 | (h[7] & 127) << 14 | (h[8] & 127) << 7 | (h[9] & 127)) + (h[5] & 16 ? 10 : 0);
    const tl = await readRange(t, size - 128, size);
    if (tl[0] === 0x54 && tl[1] === 0x41 && tl[2] === 0x47) end = size - 128;
  } catch (e) {}
  const r = { start: Math.min(start, size - 1), end }; MP3I.set(t.id, r); return r;
}
// Longueur d'une trame MP3 d'après son en-tête (0 si l'en-tête n'est pas valide)
const MP3_BR = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const MP3_SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
function mp3Frame(b, i) {
  if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return 0;
  const ver = (b[i + 1] >> 3) & 3, layer = (b[i + 1] >> 1) & 3, bri = b[i + 2] >> 4, sri = (b[i + 2] >> 2) & 3, pad = (b[i + 2] >> 1) & 1;
  if (ver === 1 || layer !== 1 || bri === 0 || bri === 15 || sri === 3) return 0; // couche III seulement
  const br = MP3_BR[ver === 3 ? 1 : 2][bri] * 1000, sr = MP3_SR[ver][sri];
  return Math.floor((ver === 3 ? 144 : 72) * br / sr) + pad;
}
function mp3Sync(b) {
  for (let i = 0; i + 4 < b.length; i++) {
    const l = mp3Frame(b, i); if (!l) continue;
    // trois trames de suite au bon endroit : ce n'est pas un faux départ
    const l2 = mp3Frame(b, i + l); if (!l2) continue;
    if (i + l + l2 + 4 >= b.length || mp3Frame(b, i + l + l2)) return i;
  }
  return -1;
}
function bsearch(arr, v) { let lo = 0, hi = arr.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (arr[m] <= v) lo = m; else hi = m - 1; } return lo; }

/* ---------- Retranscription ---------- */
const JUNK_RE = /amara\.org|sous-titr|merci d.avoir regard|abonnez-vous|^\W*$|^(musique|\[musique\]|\(musique\))$/i;
function parseSubs(txt) {
  const segs = [], tm = (s) => { const p = s.replace(',', '.').split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };
  if (/^\s*\[\d+:\d+/m.test(txt)) { // LRC
    for (const l of txt.split(/\r?\n/)) { const m = l.match(/^\s*\[(\d+:\d+(?:[.:]\d+)?)\](.*)$/); if (m && m[2].trim()) segs.push({ s: tm(m[1].replace(/:(\d+)$/, '.$1')), text: m[2].trim() }); }
    segs.forEach((g, i) => { g.e = segs[i + 1] ? segs[i + 1].s : g.s + 5; });
    return segs;
  }
  for (const blk of txt.replace(/\r/g, '').split(/\n\n+/)) { // SRT, VTT
    const m = blk.match(/(\d*:?\d+:\d+[.,]\d+)\s*-->\s*(\d*:?\d+:\d+[.,]\d+)[^\n]*\n([\s\S]+)/);
    if (m) segs.push({ s: tm(m[1]), e: tm(m[2]), text: m[3].replace(/<[^>]+>/g, '').replace(/\n/g, ' ').trim() });
  }
  return segs;
}
// Morceau retranscrit → phrases datées. La dernière phrase coupée en bout de morceau sera reprise au morceau suivant.
// Whisper « boucle » parfois sur un bout de phrase (« Il l'utilisait. » ×30) : on ne garde que la première fois
const nrmTx = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
function unloop(chunks) {
  const out = [], seen = new Map();
  for (const c of chunks) {
    c.text = c.text.replace(/(^|\s)(\S.{2,80}?[.!?,;…]?)(?:\s+\2){2,}(?=\s|$)/g, '$1$2'); // répétition dans un même morceau
    const k = nrmTx(c.text); if (!k) continue;
    const prev = out[out.length - 1];
    if (prev && nrmTx(prev.text) === k) { prev.e = c.e; continue; } // doublon juste à la suite
    const n = (seen.get(k) || 0) + 1; seen.set(k, n);
    if (n > 1 && k.length < 60) continue; // même petite phrase revenue dans le même morceau
    out.push(c);
  }
  return out;
}
function unloopLines(lines) { const out = []; for (const l of lines) { const p = out[out.length - 1]; if (p && nrmTx(p.text) === nrmTx(l.text)) { p.e = l.e; continue; } out.push(l); } return out; }
function loopy(chunks) { const m = new Map(); let rep = 0; for (const c of chunks) { const k = nrmTx(c.text); if (!k) continue; const n = (m.get(k) || 0) + 1; m.set(k, n); if (n > 1) rep++; } return rep >= 2; }
function winSegs(m, win, len, dur) {
  const chunks = unloop(m.chunks.filter((c) => c.text && !JUNK_RE.test(c.text)));
  let end = win.start + len;
  if (chunks.length >= 2 && chunks[chunks.length - 1].e >= len - 1.5 && win.start + len < dur - 1) { const last = chunks.pop(); end = win.start + Math.max(last.s, 5); }
  return { news: chunks.flatMap((c) => splitSentences(c, win.start)), end };
}
// Mots datés → groupes de souffle : on coupe là où le narrateur marque une pause (et à chaque fin de phrase),
// pas seulement aux points du livre. Les « M. » et autres abréviations ne coupent pas.
const ABBR2 = /(?:^|\s)(?:M|MM|Mme|Mmes|Mlle|Mlles|Dr|Pr|Me|Mgr|St|Ste|cf|n°)\.$/i;
function groupWords(ws, base) {
  ws = ws.map((w) => ({ s: w.s, e: w.e, t: String(w.text || '').trim() })).filter((w) => w.t);
  const glue = (a, b) => (/^['’\-]/.test(b) || /^[,.;:!?…)»]+$/.test(b) || (/[«(]$/.test(a)) ? a + b : a + ' ' + b);
  const endP = (i) => /[.!?…]["»]?$/.test(ws[i].t) && !(i > 0 && ABBR2.test(ws[i - 1].t + ' ' + ws[i].t)) && !ABBR2.test(ws[i].t);
  const gapAt = (i) => (ws[i + 1] ? ws[i + 1].s - ws[i].e : 9);
  // 1) coupe aux fins de phrase et aux vraies pauses
  const groups = []; let st = 0;
  for (let i = 0; i < ws.length; i++) {
    const n = i - st + 1, gap = gapAt(i), soft = /[,;:—–]$/.test(ws[i].t);
    if (endP(i) || gap >= 0.42 || (gap >= 0.22 && n >= 3) || (soft && gap >= 0.1 && n >= 3)) { groups.push([st, i]); st = i + 1; }
  }
  if (st < ws.length) groups.push([st, ws.length - 1]);
  // 2) un groupe trop long (le narrateur enchaîne) est recoupé à sa plus longue respiration, de préférence après une virgule
  // Une syllabe qui traîne (« fierté… ») est aussi une respiration : la reconnaissance la compte dans la durée du mot
  const drag = (i) => Math.max(0, (ws[i].e - ws[i].s) - (0.05 + 0.065 * ws[i].t.replace(/[^\p{L}\p{N}]/gu, '').length));
  const LINK = /^(qui|que|qu['’].*|dont|où|et|mais|ou|car|donc|dans|avec|pour|sans|sur|sous|quand|lorsque|lorsqu['’].*|comme|parce|puis|tandis|pendant|avant|après|si|s['’]il.*)$/i;
  const split = (g) => {
    const [a, b] = g, n = b - a + 1, d = ws[b].e - ws[a].s;
    if (n <= 9 && d <= 4.2) return [g];
    let best = -1, bv = 0;
    for (let i = a + 2; i <= b - 3; i++) {
      const pos = Math.abs((i - a + 1) / n - 0.5);
      const v = gapAt(i) + drag(i) * 0.8 + (/[,;:—–]$/.test(ws[i].t) ? 0.2 : 0) + (n > 12 || d > 5 ? (LINK.test(ws[i + 1].t) ? 0.07 : 0) : 0) - pos * 0.1;
      if (v > bv) { bv = v; best = i; }
    }
    return best < 0 || bv < 0.05 ? [g] : [...split([a, best]), ...split([best + 1, b])];
  };
  let out = groups.flatMap(split);
  // 3) un mot isolé rejoint le groupe suivant (sauf s'il termine une phrase)
  for (let i = out.length - 2; i >= 0; i--) if (out[i][0] === out[i][1] && !endP(out[i][1]) && ws[out[i + 1][0]].s - ws[out[i][1]].e < 0.6) { out[i + 1][0] = out[i][0]; out.splice(i, 1); }
  return out.map(([a, b]) => { let tx = ws[a].t; for (let i = a + 1; i <= b; i++) tx = glue(tx, ws[i].t); return { s: base + ws[a].s, e: base + ws[b].e, text: tx }; });
}
function splitSentences(c, base) {
  const parts = c.text.split(/(?<=[.!?…»])\s+(?=[A-ZÀ-Ý«"—–-])/).map((x) => x.trim()).filter(Boolean);
  if (parts.length < 2) return [{ s: base + c.s, e: base + c.e, text: c.text }];
  const tot = parts.reduce((n, p) => n + p.length, 0), span = c.e - c.s; let at = c.s;
  return parts.map((p) => { const d = span * p.length / tot, g = { s: base + at, e: base + at + d, text: p }; at += d; return g; });
}
const TR = {
  t: null, segs: [], cov: [], busy: false, worker: null, ready: false, status: '', src: 'asr', seq: 0, saveT: 0, fail: 0, waiting: new Map(), model: '',
  // Téléphone et tablette : petit modèle (la mémoire de Safari sur iPhone est comptée)
  modelName() { return SET.asrModel !== 'auto' ? SET.asrModel : (navigator.gpu ? 'base' : 'tiny'); },
  async open(t) {
    this.t = t; this.segs = []; this.cov = []; this.src = 'asr'; this.ver = 0; this.status = ''; this.fail = 0;
    if (!t.subId) { const c = await bookCached(t); if (this.t !== t) return; if (c) { this.useBook(c); return; } } // vrai texte du livre, déjà calé sur la voix
    if (t.subId) {
      try { this.segs = parseSubs(await (await api('files/' + t.subId + '?alt=media&supportsAllDrives=true')).text()); this.src = 'subs'; this.cov = [[0, 1e9]]; } catch (e) {}
    }
    if (this.src !== 'subs') { try { const c = await idbGet('trans', t.id); if (c && this.t === t) { this.segs = c.words && window.linesFromPrep ? linesFromPrep(c.words, c.sils || []) : c.segs || []; this.cov = c.cov || []; if (c.done) { this.src = 'prep'; this.ver = c.ver || 1; } } } catch (e) {} }
    if ((this.src === 'asr' || (this.src === 'prep' && this.ver < 4)) && this.t === t) { // texte préparé à l'avance sur le Mac (ou une version plus précise) ?
      try { const p = await prepGet(t); if (p && p.segs && this.t === t && (this.src === 'asr' || p.ver > this.ver)) { this.segs = p.words && window.linesFromPrep ? linesFromPrep(p.words, p.sils || []) : p.segs; this.cov = [[0, 1e9]]; this.src = 'prep'; this.ver = p.ver; idbPut('trans', t.id, { segs: p.segs, words: p.words, sils: p.sils, cov: this.cov, done: true, ver: p.ver }).catch(() => {}); paintTranscript(true); } } catch (e) {}
    }
    if (this.t === t) { paintTranscript(true); this.kick(); this.book(t); }
  },
  useBook(c) { this.segs = c.other ? linesFromPrep(c.words, c.sils) : linesFromBook(c.words, c.sils); this.cov = [[0, 1e9]]; this.src = 'prep'; this.ver = c.other ? 4 : 5; this.status = ''; paintTranscript(true); },
  // Le livre (.epub) est à côté des fichiers audio : son texte remplace la retranscription, mot à mot
  async book(t) {
    if (this.src !== 'prep' || !t || this.t !== t) return;
    try { const c = await bookSync(t); if (c && this.t === t && this.src === 'prep') this.useBook(c); } catch (e) { if (!(e instanceof NeedAuth)) console.warn('texte du livre', e); }
  },
  save() { clearTimeout(this.saveT); const t = this.t; if (!t || this.src !== 'asr') return; this.saveT = setTimeout(() => idbPut('trans', t.id, { segs: this.segs, cov: this.cov }).catch(() => {}), 1500); },
  covEnd(x) { // première seconde non retranscrite à partir de x
    let moved = true; while (moved) { moved = false; for (const [a, b] of this.cov) if (x >= a - 0.5 && x < b) { x = b; moved = true; } }
    return x;
  },
  addCov(a, b) {
    this.cov.push([a, b]); this.cov.sort((p, q) => p[0] - q[0]);
    const out = []; for (const c of this.cov) { const l = out[out.length - 1]; if (l && c[0] <= l[1] + 0.5) l[1] = Math.max(l[1], c[1]); else out.push([c[0], c[1]]); }
    this.cov = out;
  },
  tick(time) { if (VIEW === 'listen') highlightLine(time); if (!this.busy && time > this.covEnd(time) - 45) this.kick(); },
  worker_() {
    if (this.worker) return this.worker;
    try { this.worker = new Worker('asr-worker.js?v=30', { type: 'module' }); } catch (e) { this.status = 'Ton navigateur ne peut pas lancer la reconnaissance vocale.'; return null; }
    this.worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') { this.status = 'Préparation de la reconnaissance vocale (une seule fois, ' + m.mb + ' Mo) : ' + m.pct + ' %'; paintTrStatus(); }
      else if (m.type === 'ready') { this.ready = true; this.status = ''; paintTrStatus(); }
      else { const w = this.waiting.get(m.id); if (w) { this.waiting.delete(m.id); m.type === 'error' ? w.rej(new Error(m.msg)) : w.res(m); } }
    };
    this.worker.onerror = () => { this.status = 'La reconnaissance vocale n’a pas pu démarrer (connexion ?).'; paintTrStatus(); for (const w of this.waiting.values()) w.rej(new Error('worker')); this.waiting.clear(); this.worker = null; };
    return this.worker;
  },
  run(pcm, model, words, extra) {
    const w = this.worker_(); if (!w) return Promise.reject(new Error('worker'));
    const id = ++this.seq;
    if (!extra) ls.set('cpc:asrlive', Date.now()); // effacé à la réponse : s'il reste au démarrage suivant, l'appli a planté pendant la retranscription
    const done = () => { if (!extra) ls.del('cpc:asrlive'); };
    // Garde-fou : un calcul qui ne répond plus (carte graphique bloquée…) relance le moteur au lieu de tout figer
    const limit = this.ready ? 90000 : 900000;
    return new Promise((res, rej) => {
      const timer = setTimeout(() => {
        if (!this.waiting.has(id)) return;
        this.waiting.delete(id); done(); rej(new Error('délai dépassé'));
        try { w.terminate(); } catch (e) {} if (this.worker === w) { this.worker = null; this.ready = false; }
        for (const x of this.waiting.values()) x.rej(new Error('relance')); this.waiting.clear();
      }, limit);
      this.waiting.set(id, { res: (m) => { clearTimeout(timer); done(); res(m); }, rej: (e) => { clearTimeout(timer); done(); rej(e); } });
      w.postMessage({ type: 'run', ...(extra || {}), id, pcm, model: model || this.modelName(), words: !!words }, [pcm.buffer]);
    });
  },
  // Préparation : texte + heure de chaque mot, guidé par une invite (noms propres du livre, phrases précédentes)
  gen(pcm, model, prompt, temperature) { return this.run(pcm, model, false, { type: 'gen', prompt: prompt || '', temperature: temperature || 0 }); },
  async kick() {
    if (this.busy || !SET.transcribe || !this.t || this.src !== 'asr' || !A.tome || A.tome !== this.t || this.fail > 3) return;
    if (!(VIEW === 'listen' || !AU.paused)) return;
    const now = AU.currentTime || 0, a = this.covEnd(Math.max(0, now - 1)), dur = AU.duration || Infinity;
    if (a >= dur - 0.5 || a > now + 90) return;
    this.busy = true; const t = this.t;
    try {
      if (!this.ready && !this.status) { this.status = 'Préparation de la reconnaissance vocale…'; paintTrStatus(); }
      const win = await pcmWindow(t, a, Math.min(dur, a + 30));
      if (!win || this.t !== t) return;
      const len = win.pcm.length / 16000;
      const m = await this.run(win.pcm);
      if (this.t !== t) return;
      const { news, end } = winSegs(m, win, len, dur);
      this.segs = this.segs.filter((g) => g.s < a - 0.2 || g.s >= end).concat(news).sort((p, q) => p.s - q.s);
      this.addCov(Math.min(a, win.start), end);
      this.fail = 0; this.status = ''; this.save(); paintTranscript(false);
    } catch (e) {
      this.fail++;
      if (e && e.message === 'moov') this.status = 'Format audio non pris en charge pour la retranscription.';
      else if (this.fail > 3) this.status = 'La retranscription s’est arrêtée (' + (e && e.message ? String(e.message).slice(0, 60) : 'erreur') + '). Touche « Réessayer ».';
      paintTrStatus();
    } finally { this.busy = false; if (this.t === t && this.fail <= 3) setTimeout(() => this.kick(), this.fail ? 1500 * this.fail : 50); }
  }
};

/* ---------- Le vrai texte du livre ----------
   Un fichier .epub posé dans le dossier du livre audio : booktext.js y retrouve le chapitre et donne à chaque mot l'heure où il est dit.
   Tout se fait sur l'appareil ; le résultat est gardé pour les fois suivantes (et hors ligne). */
const BOOK_VER = 1;
const BOOKW = { w: null, seq: 0, wait: new Map() };
const epubOf = (t) => { const s = t && seriesOf(t.s); return (s && s.epub) || ''; };
async function bookCached(t) {
  const ep = epubOf(t);
  try { const c = await idbGet('trans', 'bk:' + t.id); return c && c.v === BOOK_VER && (c.epub === ep || (BOOKERR.has(ep) && !c.epub)) ? c : null; } catch (e) { return null; }
}
function bookAsk(msg, move) {
  if (!BOOKW.w) {
    BOOKW.w = new Worker('booktext.js?v=' + VERSION);
    BOOKW.w.onmessage = (e) => { const m = e.data, q = BOOKW.wait.get(m.id); if (!q) return; if (m.paras) { q.paras(m.paras); return; } BOOKW.wait.delete(m.id); m.err ? q.rej(new Error(m.err)) : q.res(m); };
    BOOKW.w.onerror = () => { for (const q of BOOKW.wait.values()) q.rej(new Error('worker')); BOOKW.wait.clear(); BOOKW.w = null; };
  }
  const id = ++BOOKW.seq;
  return new Promise((res, rej) => { BOOKW.wait.set(id, { res, rej, paras: (p) => idbPut('trans', 'epub:' + msg.book, { v: BOOK_VER, p }).catch(() => {}) }); BOOKW.w.postMessage({ ...msg, id }, move || []); });
}
const BOOKERR = new Map(); // epub -> message (fichier protégé, illisible)
async function bookSync(t) {
  let ep = epubOf(t); if (BOOKERR.has(ep)) ep = ''; // sans livre : les mots entendus, recalés sur les pauses
  const done = await bookCached(t); if (done) return done;
  let c = await idbGet('trans', t.id).catch(() => null);
  if (!c || !c.words || !c.words.length) { const p = await prepGet(t); if (!p || !p.words) return null; c = p; }
  const job = { book: ep, words: c.words, sils: c.sils || [] };
  try {
    let r = await bookAsk(job);
    if (r.need) {
      const k = await idbGet('trans', 'epub:' + ep).catch(() => null);
      if (k && k.v === BOOK_VER) r = await bookAsk({ ...job, paras: k.p });
      else { const buf = await (await api('files/' + ep + '?alt=media&supportsAllDrives=true')).arrayBuffer(); r = await bookAsk({ ...job, buf }, [buf]); }
    }
    const out = { v: BOOK_VER, epub: ep, words: r.res.words, sils: r.res.sils, other: !!r.res.other, match: +(r.res.match || 0).toFixed(3) };
    await idbPut('trans', 'bk:' + t.id, out).catch(() => {});
    return out;
  } catch (e) { if (ep && e && (e.message === 'drm' || /epub/.test(e.message))) BOOKERR.set(ep, e.message === 'drm' ? 'Ce livre numérique est protégé : son texte ne peut pas être lu.' : 'Ce fichier .epub ne se lit pas.'); throw e; }
}
// Pour l'écoute sans réseau : le texte est mis de côté en même temps que le son
async function keepText(t) {
  if (!t || t.kind !== 'audio') return;
  const c = await idbGet('trans', t.id).catch(() => null);
  if (!c || !c.words) { const p = await prepGet(t); if (!p || !p.segs) return; await idbPut('trans', t.id, { segs: p.segs, words: p.words, sils: p.sils, cov: [[0, 1e9]], done: true, ver: p.ver }); }
  await bookSync(t);
}

/* ---------- Texte préparé à l'avance ----------
   Sur le Mac (plus puissant), on retranscrit d'avance tout un livre avec le modèle précis ; le texte est rangé dans
   l'espace privé de l'appli sur le Drive (appDataFolder), et le téléphone n'a plus qu'à le lire : pas de calcul, pas de décalage. */
let PREPIX = null; // nom de fichier -> id dans l'espace de l'appli
async function prepIndex(force) {
  if (PREPIX && !force) return PREPIX;
  const ix = new Map(); let tok = '';
  do {
    const j = await (await api('files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name)&q=' + encodeURIComponent("name contains 'tr'") + (tok ? '&pageToken=' + tok : ''))).json();
    for (const f of j.files || []) ix.set(f.name, f.id); tok = j.nextPageToken || '';
  } while (tok);
  PREPIX = ix; return ix;
}
async function prepGet(t) {
  if (!navigator.onLine || !tokenOk()) return null;
  const ix = await prepIndex(); let ver = 0, id = '';
  for (const [v, pre] of [[4, 'tr4-'], [3, 'tr3-'], [2, 'tr2-'], [1, 'tr-']]) { id = ix.get(pre + t.id + '.json'); if (id) { ver = v; break; } }
  if (!id) return null;
  const j = await (await api('files/' + id + '?alt=media')).json(); j.ver = ver; return j;
}
async function prepPut(t, obj) {
  const ix = await prepIndex(), name = 'tr4-' + t.id + '.json', body = JSON.stringify(obj), id = ix.get(name);
  if (id) { await api('files/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }, UPLOAD); return; }
  const mp = '--cpcb\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name, parents: ['appDataFolder'] }) + '\r\n--cpcb\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--cpcb--';
  const j = await (await api('files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=cpcb' }, body: mp }, UPLOAD)).json();
  ix.set(name, j.id);
}
// Durée d'un chapitre sans le lire : MP3 à débit constant d'après l'en-tête, M4A/M4B d'après l'index
async function durOf(t) {
  const isMp3 = /\.mp3$/i.test(t.name || '') || /mpeg/.test(t.mime || '');
  if (!isMp3) { const ix = await mp4Index(t); const a = ix.audio; return a.times[a.n - 1] + (a.times[1] - a.times[0] || 0.02); }
  const size = await fileSize(t), mi = await mp3Info(t, size), h = await readRange(t, mi.start, mi.start + 4096), f = mp3Sync(h);
  if (f < 0) throw new Error('mp3');
  const ver = (h[f + 1] >> 3) & 3, br = MP3_BR[ver === 3 ? 1 : 2][h[f + 2] >> 4] * 1000;
  // En-tête Xing/Info (MP3 à débit variable) : nombre exact de trames
  const xi = (() => { for (let i = f + 4; i < Math.min(h.length - 12, f + 60); i++) if ((h[i] === 0x58 && h[i + 1] === 0x69 && h[i + 2] === 0x6e && h[i + 3] === 0x67) || (h[i] === 0x49 && h[i + 1] === 0x6e && h[i + 2] === 0x66 && h[i + 3] === 0x6f)) return i; return -1; })();
  if (xi > 0 && (h[xi + 7] & 1)) { const frames = (h[xi + 8] << 24 | h[xi + 9] << 16 | h[xi + 10] << 8 | h[xi + 11]) >>> 0, sr = MP3_SR[ver][(h[f + 2] >> 2) & 3]; return frames * (ver === 3 ? 1152 : 576) / sr; }
  return (mi.end - mi.start) * 8 / br;
}
const PREP = { run: false, stop: false, sid: '', title: '', i: 0, n: 0, pct: 0, msg: '' };
async function prepStatus(s) {
  const ix = await prepIndex().catch(() => new Map()); let done = 0;
  for (const t of s.tomes) if (t.kind === 'audio' && ix.has('tr4-' + t.id + '.json')) done++;
  return { done, n: s.tomes.filter((t) => t.kind === 'audio').length };
}
function chapterLabelOf(t) { return t.title + (t.sub ? ' · ' + t.sub : ''); }
function prepPaint() { const el = document.getElementById('prepbox'); if (el && window.renderPrepBox) el.innerHTML = renderPrepBox(); }

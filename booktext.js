/* SuGoy — booktext.js : le vrai texte du livre (.epub), calé sur la voix du narrateur.
   1) lit l'epub (zip + pages XHTML) et en sort les paragraphes ;
   2) retrouve dans le livre le passage lu dans un chapitre audio (suites de mots rares communes) ;
   3) aligne mot à mot le texte du livre et la retranscription datée : chaque mot du livre reçoit l'heure où il est dit ;
   4) recale les débuts de phrase sur les silences mesurés dans le son.
   Tourne dans un worker : l'écran reste fluide. Le texte ne quitte jamais l'appareil et le Drive de l'utilisateur. */
'use strict';

/* ---------- Epub → paragraphes ---------- */
const bt16 = (b, i) => b[i] | b[i + 1] << 8, bt32 = (b, i) => (b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24) >>> 0;
async function btUnzip(buf) {
  const b = new Uint8Array(buf); let e = b.length - 22;
  while (e >= 0 && bt32(b, e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('epub illisible');
  const n = bt16(b, e + 10), files = new Map(), dec = new TextDecoder(); let p = bt32(b, e + 16);
  for (let i = 0; i < n && bt32(b, p) === 0x02014b50; i++) {
    const nl = bt16(b, p + 28);
    files.set(dec.decode(b.subarray(p + 46, p + 46 + nl)), { m: bt16(b, p + 10), c: bt32(b, p + 20), o: bt32(b, p + 42), crypt: !!(bt16(b, p + 8) & 1) });
    p += 46 + nl + bt16(b, p + 30) + bt16(b, p + 32);
  }
  const text = async (name) => {
    const f = files.get(name); if (!f) return null;
    if (f.crypt) throw new Error('drm');
    const s = f.o + 30 + bt16(b, f.o + 26) + bt16(b, f.o + 28), d = b.subarray(s, s + f.c);
    const raw = f.m === 0 ? d : new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return dec.decode(raw);
  };
  return { files, text };
}
const BT_ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", laquo: '«', raquo: '»', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', agrave: 'à', acirc: 'â', ccedil: 'ç', icirc: 'î', iuml: 'ï', ocirc: 'ô', ugrave: 'ù', ucirc: 'û', uuml: 'ü', oelig: 'œ', OElig: 'Œ', aelig: 'æ', Eacute: 'É', Egrave: 'È', Ecirc: 'Ê', Agrave: 'À', Acirc: 'Â', Ccedil: 'Ç', Ocirc: 'Ô', deg: '°', shy: '', ensp: ' ', emsp: ' ', thinsp: ' ' };
const btEnt = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : BT_ENT[e] != null ? BT_ENT[e] : m));
const btPath = (dir, href) => { const out = dir ? dir.split('/') : []; for (const x of decodeURIComponent(href.split('#')[0]).split('/')) { if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); } return out.join('/'); };
const btAttr = (tag, a) => { const m = new RegExp('\\b' + a + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i').exec(tag); return m ? btEnt(m[2] != null ? m[2] : m[3]) : ''; };
async function epubParas(buf) {
  const z = await btUnzip(buf);
  const enc = await z.text('META-INF/encryption.xml');
  if (enc && /adobe|marlin|fairplay|lcp|sinf/i.test(enc) || z.files.has('META-INF/rights.xml') || z.files.has('META-INF/license.lcpl')) throw new Error('drm');
  const cont = await z.text('META-INF/container.xml');
  let opf = cont ? btAttr((/<rootfile\b[^>]*>/i.exec(cont) || [''])[0], 'full-path') : '';
  if (!opf || !z.files.has(opf)) opf = [...z.files.keys()].find((x) => /\.opf$/i.test(x));
  const o = await z.text(opf), dir = opf.split('/').slice(0, -1).join('/'), man = new Map();
  for (const m of o.match(/<(?:\w+:)?item\b[^>]*>/gi) || []) man.set(btAttr(m, 'id'), btAttr(m, 'href'));
  const out = [];
  for (const m of o.match(/<(?:\w+:)?itemref\b[^>]*>/gi) || []) {
    const href = man.get(btAttr(m, 'idref')); if (!href) continue;
    const x = await z.text(btPath(dir, href)); if (x) out.push(...pageParas(x));
  }
  return out;
}
// Une page → ses paragraphes : [texte, 1 si c'est un titre]
function pageParas(x) {
  const out = [], bi = x.search(/<body\b/i); if (bi >= 0) x = x.slice(bi);
  x = x.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  let cur = '', head = 0;
  const flush = () => { const t = btEnt(cur).replace(/\u00ad/g, '').replace(/[\s\u00a0\u2000-\u200b\u202f\u2060\ufeff]+/g, ' ').trim(); if (t) out.push([t, head]); cur = ''; };
  for (const p of x.split(/(<[^>]+>)/)) {
    if (p[0] !== '<') { cur += p; continue; }
    const m = /^<(\/?)(\w+)/.exec(p); if (!m) continue;
    const tag = m[2].toLowerCase();
    if (/^(p|div|h[1-6]|li|blockquote|section|td|tr|hr|body)$/.test(tag)) { flush(); head = !m[1] && /^h[1-6]$/.test(tag) ? 1 : 0; }
    else if (tag === 'br') cur += ' ';
  }
  flush();
  return out;
}

/* ---------- Mots ---------- */
const btNrm = (x) => x.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const BT_SAME = { m: 'mr', monsieur: 'mr', mister: 'mr', mme: 'mrs', madame: 'mrs', misses: 'mrs', mlle: 'miss', mademoiselle: 'miss', '1er': 'premier', st: 'saint', ste: 'sainte', un: '1', une: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', six: '6', sept: '7', huit: '8', neuf: '9', dix: '10', onze: '11', douze: '12' };
// Un mot affiché → ses morceaux comparables (« l'École » → l, ecole)
const btAtoms = (w) => (btNrm(w).match(/[a-z0-9]+/g) || []).map((a) => BT_SAME[a] || a);
// Titres en capitales → casse normale, d'après la façon dont le livre écrit ces mots (« LE SAULE COGNEUR » → « Le Saule cogneur »)
function titleCase(t, voc) {
  if (t !== t.toUpperCase() && !/^[A-ZÀ-Ý]l/.test(t)) return t;
  let first = true;
  return t.replace(/\p{L}+/gu, (w) => {
    let k = w.toLowerCase(), v = voc.get(k);
    if (!v && k.length > 6) { let bd = 3; for (const [x, y] of voc) if (Math.abs(x.length - k.length) <= 1 && y[2] > 1 && x[0] === k[0]) { const d = btLev(k, x, 2); if (d < bd) { bd = d; v = y; k = x; } } }
    let r = v && v[0] > v[1] ? k[0].toUpperCase() + k.slice(1) : k;
    if (first) r = r[0].toUpperCase() + r.slice(1); first = false; return r;
  });
}
const BT_ROM = { i: 1, v: 5, x: 10, l: 50 };
const btRoman = (x) => (/^[ivxl]+$/.test(x) ? [...x].reduce((n, c, i, r) => n + (BT_ROM[r[i + 1]] > BT_ROM[c] ? -BT_ROM[c] : BT_ROM[c]), 0) : 0);
// Le texte du livre → mots prêts à afficher (ponctuation et tirets collés au bon mot)
function bookWords(paras) {
  const W = [], P = [], A = [], O = [], H = []; // mots, début de paragraphe, morceaux, morceau → mot, titre ?
  const voc = new Map(); // mot en minuscules → [fois avec majuscule, fois sans, total], hors débuts de phrase
  for (const [t, head] of paras) if (!head) { let mid = false; for (const x of t.match(/\p{L}+|[^\p{L}\s]+/gu) || []) {
    if (!/\p{L}/u.test(x)) { if (/[.!?…:«»"—–]/.test(x)) mid = false; continue; }
    const k = x.toLowerCase(), v = voc.get(k) || [0, 0, 0]; if (x.length === 1 || x !== x.toUpperCase()) { v[2]++; if (mid) v[x[0] === k[0] ? 1 : 0]++; voc.set(k, v); } mid = true;
  } }
  const add = (x, head) => {
    x = x.replace(/(\p{L})-\s+(?=\p{L})/gu, '$1-').replace(/([!?;:»])(?=[\p{L}«])/gu, '$1 ').replace(/\s+([!?;:»…]+)/g, '\u00a0$1').replace(/([«])\s*/g, '$1\u00a0').replace(/^[-–—−]\s*(?=\S)/, '—\u00a0').replace(/(^|\s)([–—−])\s+/g, '$1$2\u00a0')
      .replace(/'/g, '’').replace(/\.\.\.+/g, '…');
    let first = 1;
    for (const w of x.split(/ +/)) {
      if (!w) continue;
      const at = btAtoms(w);
      if (!at.length) { if (W.length && !first) W[W.length - 1] += '\u00a0' + w; continue; }
      P.push(first); H.push(head); first = 0; for (const a of at) { A.push(a); O.push(W.length); } W.push(w);
    }
  };
  let pre = true;
  for (const [t, head] of paras) {
    const m = head ? /^(?:chapitre\s*)?(\d+)\s*[-–—:.]?\s+(.*\p{L}.*)$/iu.exec(t) : /^chapitre\s*(\d+)\s*[-–—:.]?\s*(\p{L}.*)$/iu.exec(t);
    if (m && m[2].length < 90) { add('Chapitre ' + m[1], 1); add(titleCase(m[2].trim(), voc), 1); pre = false; } else if (head && pre) continue; else add(t, 0);
  }
  return { W, P, A, O, H };
}

/* ---------- Où se trouve ce chapitre dans le livre ? ---------- */
const BT_N = 4;
function bookIndex(B) { // suite de 4 mots → sa position (-1 si elle revient plusieurs fois)
  const ix = new Map(), A = B.A;
  for (let j = 0; j + BT_N <= A.length; j++) { const k = A[j] + ' ' + A[j + 1] + ' ' + A[j + 2] + ' ' + A[j + 3]; ix.set(k, ix.has(k) ? -1 : j); }
  return ix;
}
function anchors(a, ix, len) {
  const pts = [];
  for (let i = 0; i + BT_N <= a.length; i++) { const j = ix.get(a[i] + ' ' + a[i + 1] + ' ' + a[i + 2] + ' ' + a[i + 3]); if (j >= 0) pts.push([i, j]); }
  if (!pts.length) return [];
  // La bonne région : là où tombent le plus de points sur la même diagonale (à 1500 mots près)
  const D = 1500, bins = new Map();
  for (const [i, j] of pts) { const k = Math.floor((j - i + len) / D); bins.set(k, (bins.get(k) || 0) + 1); }
  let bk = 0, bv = -1; for (const [k] of bins) { const v = (bins.get(k - 1) || 0) + bins.get(k) + (bins.get(k + 1) || 0); if (v > bv) { bv = v; bk = k; } }
  const c = pts.filter(([i, j]) => Math.abs(Math.floor((j - i + len) / D) - bk) <= 1);
  // Plus longue suite croissante : on ne garde que les points dans l'ordre du livre
  const tail = [], prev = new Int32Array(c.length).fill(-1);
  for (let q = 0; q < c.length; q++) {
    let lo = 0, hi = tail.length; while (lo < hi) { const m = (lo + hi) >> 1; if (c[tail[m]][1] < c[q][1]) lo = m + 1; else hi = m; }
    if (lo) prev[q] = tail[lo - 1]; tail[lo] = q;
  }
  const lis = []; for (let q = tail.length ? tail[tail.length - 1] : -1; q >= 0; q = prev[q]) lis.push(c[q]);
  lis.reverse();
  // Groupes d'ancres sur la même diagonale : un petit groupe loin de ses deux voisins est une coïncidence
  const gs = []; for (const p of lis) { const g = gs[gs.length - 1]; if (g && Math.abs((p[1] - p[0]) - (g.l[1] - g.l[0])) <= 14) { g.p.push(p); g.l = p; } else gs.push({ p: [p], f: p, l: p }); }
  const dg = (p) => p[1] - p[0];
  for (let again = true; again;) {
    again = false;
    for (let q = 0; q < gs.length; q++) {
      const g = gs[q], u = gs[q - 1], v = gs[q + 1]; if (g.p.length >= 25) continue;
      const du = u ? Math.abs(dg(g.f) - dg(u.l)) : 1e9, dv = v ? Math.abs(dg(v.f) - dg(g.l)) : 1e9;
      if (Math.min(du, dv) > 25 + g.p.length * 6 && gs.length > 1) { gs.splice(q, 1); again = true; break; }
    }
  }
  return gs.flatMap((g) => g.p);
}

/* ---------- Ressemblance de deux mots, et alignement ---------- */
function btLev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (q[j] < best) best = q[j]; }
    if (best > max) return max + 1; p = q;
  }
  return p[b.length];
}
const BT_SIM = new Map();
function sim(a, b) { // 1 : même mot ; > 0 : entendu de travers ; < 0 : autre mot
  if (a === b) return 1;
  const k = a + '|' + b, c = BT_SIM.get(k); if (c !== undefined) return c;
  const n = Math.max(a.length, b.length); let v = -0.6;
  if (n >= 3) { const r = 1 - btLev(a, b, Math.ceil(n / 2)) / n; if (r >= 0.5) v = r - 0.15; }
  if (BT_SIM.size > 200000) BT_SIM.clear();
  BT_SIM.set(k, v); return v;
}
// Alignement global de a[i0,i1[ et b[j0,j1[ ; freeStart / freeEnd : on peut laisser du livre de côté au début / à la fin
function nw(a, i0, i1, b, j0, j1, freeStart, freeEnd, put) {
  const n = i1 - i0, m = j1 - j0; if (!n || !m) return true;
  if (n * m > 9e6) return false;
  const GA = -0.45, GB = -0.45, w = m + 1, dir = new Uint8Array((n + 1) * w);
  let prev = new Float32Array(w), cur = new Float32Array(w);
  for (let j = 1; j <= m; j++) { prev[j] = freeStart ? 0 : j * GB; dir[j] = 2; }
  let endJ = m, endV = -1e9;
  for (let i = 1; i <= n; i++) {
    cur[0] = i * GA; dir[i * w] = 1; const ai = a[i0 + i - 1];
    for (let j = 1; j <= m; j++) {
      const d = prev[j - 1] + sim(ai, b[j0 + j - 1]), u = prev[j] + GA, l = cur[j - 1] + (freeEnd && i === n ? 0 : GB);
      if (d >= u && d >= l) { cur[j] = d; dir[i * w + j] = 0; } else if (u >= l) { cur[j] = u; dir[i * w + j] = 1; } else { cur[j] = l; dir[i * w + j] = 2; }
    }
    const t = prev; prev = cur; cur = t;
  }
  for (let i = n, j = m; i > 0 || j > 0;) {
    const d = i === 0 ? 2 : j === 0 ? 1 : dir[i * w + j];
    if (d === 0) { i--; j--; put(i0 + i, j0 + j, sim(a[i0 + i], b[j0 + j])); } else if (d === 1) i--; else j--;
  }
  return true;
}

// Une pause coupée en deux à la jonction de deux morceaux d'analyse n'en fait qu'une
function joinSils(S) { const out = []; for (const [a, b] of S) { const l = out[out.length - 1]; if (l && a - l[1] < 0.07) l[1] = Math.max(l[1], b); else out.push([a, b]); } return out; }

/* ---------- Un chapitre ---------- */
// asr : [[mot, seconde]…], sils : [[début, fin]…] → { words: [[mot, seconde, début de paragraphe ?]…], match }
function alignChapter(asr, sils, B, ix) {
  sils = joinSils(sils);
  const a = [], at = [], own = []; // morceaux entendus, leur heure, leur mot
  for (let k = 0; k < asr.length; k++) {
    const p = btAtoms(asr[k][0]); if (!p.length) continue;
    const s = asr[k][1], nx = k + 1 < asr.length ? asr[k + 1][1] : s + 0.6, tot = p.reduce((n, x) => n + x.length, 0), d = Math.min(nx - s, 0.09 * tot + 0.1); let c = 0;
    if (a[a.length - 1] === 'chapitre' && btRoman(p[0])) p[0] = String(btRoman(p[0]));
    for (const x of p) { a.push(x); at.push(s + d * c / tot); own.push(k); c += x.length; }
  }
  const an = anchors(a, ix, B.A.length);
  if (an.length < 8) return { words: null, match: 0 };
  const m2b = new Int32Array(a.length).fill(-1), ms = new Float32Array(a.length); // morceau entendu → morceau du livre
  const put = (i, j, v) => { m2b[i] = j; ms[i] = v; };
  for (const [i, j] of an) for (let q = 0; q < BT_N; q++) if (m2b[i + q] < 0) put(i + q, j + q, 1);
  // entre les ancres : alignement fin
  const fixed = []; for (let i = 0; i < a.length; i++) if (m2b[i] >= 0 && (!fixed.length || m2b[i] > fixed[fixed.length - 1][1])) fixed.push([i, m2b[i]]); else m2b[i] = -1;
  const [fi, fj] = fixed[0], [li, lj] = fixed[fixed.length - 1];
  nw(a, 0, fi, B.A, Math.max(0, fj - fi - 60), fj, true, false, put);
  for (let q = 1; q < fixed.length; q++) { const [i0, j0] = fixed[q - 1], [i1, j1] = fixed[q]; if (i1 - i0 > 1 && j1 - j0 > 1) nw(a, i0 + 1, i1, B.A, j0 + 1, j1, false, false, put); }
  nw(a, li + 1, a.length, B.A, lj + 1, Math.min(B.A.length, lj + 1 + (a.length - li - 1) + 60), false, true, put);
  // Le chapitre commence et finit sur un passage sûr (3 mots exacts de suite), étendu au paragraphe : rien du chapitre voisin ne dépasse
  const sure = (i) => m2b[i] >= 0 && ms[i] === 1, tri = (i, d) => sure(i) && sure(i + d) && sure(i + 2 * d) && m2b[i + d] === m2b[i] + d && m2b[i + 2 * d] === m2b[i] + 2 * d;
  let s0 = 0; while (s0 < a.length - 3 && !tri(s0, 1)) s0++;
  let s1 = a.length - 1; while (s1 > 3 && !tri(s1, -1)) s1--;
  if (s1 <= s0) return { words: null, match: 0 };
  const edge = (i, d) => { // recule (ou avance) jusqu'au bord du paragraphe s'il est tout près
    for (let n = 0, j = m2b[i]; n < 12; n++) {
      if (d < 0 ? (j === 0 || (B.P[B.O[j]] && B.O[j - 1] !== B.O[j])) : (j >= B.A.length - 1 || (B.O[j + 1] !== B.O[j] && B.P[B.O[j + 1]]))) return j;
      j += d;
    }
    return m2b[i];
  };
  let b0 = edge(s0, -1); const b1 = edge(s1, 1);
  // « Chapitre 3 / Les lettres de nulle part » : le titre qui précède est affiché si le narrateur parle avant le premier paragraphe
  if (s0 > 0 || B.H[B.O[b0]]) for (let j = b0; j > 0 && B.H[B.O[j - 1]] && b0 - j < 25; j--) if (j === 1 || !B.H[B.O[j - 2]] || (B.P[B.O[j - 1]] && B.O[j - 2] !== B.O[j - 1])) { b0 = j - 1; if (B.A[b0] === 'chapitre') break; }
  for (let i = 0; i < a.length; i++) if (m2b[i] >= 0 && (m2b[i] < b0 || m2b[i] > b1)) m2b[i] = -1;
  let good = 0; for (let i = 0; i < a.length; i++) if (ms[i] > 0 && m2b[i] >= 0) good++;
  // heure des morceaux du livre
  const T = new Map(); for (let i = 0; i < a.length; i++) if (m2b[i] >= 0) T.set(m2b[i], [at[i], ms[i], i]);
  // les mots du livre lus dans ce chapitre
  const w0 = B.O[b0], w1 = B.O[b1];
  let j = b0; while (j > 0 && B.O[j - 1] === w0) j--;
  const list = [];
  for (let w = w0; w <= w1; w++) {
    let t = null, sc = -1, ai = -1, first = true, seen = 0, from = j;
    for (; j < B.A.length && B.O[j] === w; j++) { const x = T.get(j); if (x) { if (t === null) { t = first ? x[0] : Math.max(0, x[0] - 0.06 * seen); ai = x[2]; } sc = Math.max(sc, x[1]); } first = false; seen += B.A[j].length; }
    list.push({ w, t, sc, ai, n: Math.max(2, B.W[w].length), at0: from });
  }
  // Mots du livre jamais entendus : gardés s'il y a le temps de les dire, sinon le narrateur les a sautés
  const keep = []; let skipped = 0;
  for (let q = 0; q < list.length;) {
    if (list[q].t !== null) { keep.push(list[q++]); continue; }
    let e = q; while (e < list.length && list[e].t === null) e++;
    const run = list.slice(q, e), pv = keep[keep.length - 1], nx = list[e];
    const t0 = pv ? pv.t + Math.min(0.5, 0.055 * pv.n + 0.05) : (nx ? nx.t : 0) - 0.3 * run.length, t1 = nx ? nx.t : t0 + 0.3 * run.length;
    const ch = run.reduce((s, x) => s + x.n + 1, 0), room = t1 - t0;
    if (run.length >= 4 && room < ch * (run.length >= 8 ? 0.042 : 0.03)) skipped += run.length;
    else { let c = 0; const d = Math.max(0, Math.min(room, ch * 0.075)); for (const x of run) { x.t = t0 + (room > 0 ? d * c / ch : 0); c += x.n + 1; keep.push(x); } }
    q = e;
  }
  // Paroles du narrateur absentes du livre (« Chapitre un », génériques) : on garde ce qui a été entendu
  const extra = [];
  for (let i = 0; i < a.length;) {
    if (m2b[i] >= 0 && ms[i] > 0) { i++; continue; }
    let e = i, un = 0; while (e < a.length && !(m2b[e] >= 0 && ms[e] > 0)) { if (m2b[e] < 0) un++; e++; }
    // si le livre a, au même endroit, à peu près autant de mots, c'est lui qui a raison
    let pj = b0 - 1, nj = b1 + 1; for (let q = i - 1; q >= 0; q--) if (m2b[q] >= 0 && ms[q] > 0) { pj = m2b[q]; break; } for (let q = e; q < a.length; q++) if (m2b[q] >= 0 && ms[q] > 0) { nj = m2b[q]; break; }
    const inBook = nj - pj - 1 >= (e - i) * 0.6;
    const kinds = new Set(a.slice(i, e)).size, edgeRun = i === 0 || e === a.length; // « Ha ! Ha ! Ha ! » répété 60 fois : une boucle de la reconnaissance, pas du texte
    if (!inBook && un && !/societe radio|radio canada|amara org|merci d avoir regarde/.test(a.slice(i, e).join(' ')) && kinds >= (e - i) * 0.55 && (edgeRun || (un >= 5 && un >= (e - i) * 0.6 && kinds >= 5))) for (let k = own[i]; k <= own[e - 1]; k++) if (!(i && own[i - 1] === k) && !(e < a.length && own[e] === k)) extra.push(k);
    i = e;
  }
  const xs = new Set(extra), out = [];
  for (const x of keep) if (!(x.sc <= 0 && x.ai >= 0 && xs.has(own[x.ai]))) out.push([B.W[x.w], x.t, B.P[x.w]]);
  for (let k = 1; k < out.length; k++) if (out[k][1] < out[k - 1][1]) out[k][1] = out[k - 1][1]; // l'ordre du livre prime
  let pk = -9, at1 = 0;
  for (const k of extra) {
    while (at1 < out.length && out[at1][1] < asr[k][1]) at1++;
    out.splice(at1, 0, [asr[k][0], asr[k][1], pk !== k - 1 ? 1 : 0, 1]); pk = k; at1++;
  }
  for (let k = 1; k < out.length; k++) if (out[k - 1][3] && !out[k][3]) out[k][2] = 1;
  snap(out, sils);
  return { sils, words: out.map((w) => (w[2] ? [w[0], +w[1].toFixed(2), 1] : [w[0], +w[1].toFixed(2)])), match: good / a.length, skipped, extra: extra.length, xk: extra, from: w0, to: w1 };
}
// Les pauses sont mesurées dans le son (exactes), l'heure des mots est approchée à 0,2 ou 0,3 s près. On rattache donc chaque pause
// à la coupure la plus vraisemblable, en pesant ensemble : l'heure entendue, la ponctuation, et le temps qu'il faut pour dire
// les mots placés entre deux pauses. Le mot qui suit une pause part pile quand la voix reprend.
const SN = { cap: 3, dv: 0.35, off: 0.5, early: 2.5, seg: 0.15, drop: 1 };
function snap(W, sils) {
  const n = W.length, S = sils.filter((x) => x[1] - x[0] >= 0.18); if (n < 3 || !S.length) return;
  const cum = new Float64Array(n + 1); for (let k = 0; k < n; k++) cum[k + 1] = cum[k] + W[k][0].replace(/[^\p{L}\p{N}]/gu, '').length + 1.2;
  const pv = new Float32Array(n); // force de la ponctuation avant chaque mot
  for (let k = 1; k < n; k++) { const p = W[k - 1][0]; pv[k] = (W[k][2] ? 0.35 : 0) + (/[.!?…][\s\u00a0]*["»”]?$/.test(p) && !/^(?:M|Mr|Mrs|Dr)\.?$/.test(p) ? 0.55 : /[,;:—–»)][\s\u00a0]*$/.test(p) || /^[—–«(]/.test(W[k][0]) ? 0.38 : 0); }
  // vitesse du narrateur : secondes par lettre, silences retirés
  let sil = 0; for (const [a, b] of sils) if (b > W[0][1] && a < W[n - 1][1]) sil += b - a;
  const rate = Math.min(0.09, Math.max(0.035, (W[n - 1][1] - W[0][1] - sil) / cum[n - 1]));
  // candidats de chaque pause
  const C = []; let lo = 1;
  for (const [a, b] of S) {
    while (lo < n && W[lo][1] < a - 1.1) lo++;
    const c = []; let after = false; // les mots entendus autour de la pause, et toujours le premier entendu après elle
    for (let k = lo; k < n && (W[k][1] < b + 1.1 || !after); k++) {
      const t = W[k][1], off = t < a ? SN.early * Math.max(0, a - t - 0.1) : t > b ? SN.off * Math.min(0.7, Math.max(0, t - b - 0.06)) : 0; if (t > b - 0.05) after = true;
      c.push({ k, v: pv[k] * Math.min(SN.cap, (b - a) / SN.dv) - off, best: -1e9, from: null, i: C.length });
    }
    C.push(after ? c : []); // rien n'est dit après : pause de fin de chapitre
  }
  const drop = (i) => -SN.drop * Math.min(1, Math.max(0, S[i][1] - S[i][0] - 0.16) / 0.35); // pause laissée de côté
  const seg = (p, i, k) => { // vraisemblance des mots dits entre la pause p.i et la pause i
    let D = S[i][0] - S[p.i][1]; for (let q = p.i + 1; q < i; q++) D -= S[q][1] - S[q][0];
    const E = (cum[k] - cum[p.k]) * rate, z = (D - E) / (0.1 + 0.2 * E); return -SN.seg * Math.min(6, z * z);
  };
  let end = null;
  for (let i = 0; i < S.length; i++) {
    for (const c of C[i]) {
      c.best = c.v + (i ? -0.4 : 0); // point de départ possible partout
      let d = 0;
      for (let q = i - 1; q >= Math.max(0, i - 4); q--) {
        for (const p of C[q]) if (p.k < c.k && p.best > -1e8) { const v = p.best + d + c.v + seg(p, i, c.k); if (v > c.best) { c.best = v; c.from = p; } }
        d += drop(q);
      }
    }
    // une pause sans candidat valable ne coupe pas la chaîne : elle est simplement sautée
  }
  for (let i = S.length - 1, d = 0, bv = -1e9; i >= Math.max(0, S.length - 6); i--) { for (const c of C[i]) if (c.best + d > bv) { bv = c.best + d; end = c; } d += drop(i); }
  const at = []; for (let c = end; c; c = c.from) at.push([c.k, c.i]); at.reverse();
  // heures définitives : exactes aux pauses, réparties entre deux pauses en suivant ce qui a été entendu
  const put = (k0, t0, k1, t1) => { // mots k0..k1-1 dits entre t0 et t1
    const h0 = W[k0][1], tot = cum[k1] - cum[k0]; let prev = t0;
    for (let k = k0; k < k1; k++) {
      const e = t0 + (t1 - t0) * (cum[k] - cum[k0]) / tot; let t = k === k0 ? t0 : W[k][1];
      if (Math.abs(t - e) > 0.45 + 0.12 * (t1 - t0)) t = e; // heure entendue peu plausible
      t = Math.max(prev + (k === k0 ? 0 : 0.05), Math.min(t, t1 - Math.min(0.09, (t1 - t0) / (k1 - k0 + 1)) * (k1 - k)));
      W[k][1] = t = Math.max(t, prev); prev = t;
    }
  };
  for (let q = 0; q < at.length; q++) {
    const [k, i] = at[q], nx = at[q + 1]; const t0 = S[i][1], t1 = nx ? S[nx[1]][0] : null;
    if (q === 0) for (let z = k - 1; z >= 0 && W[z][1] > S[i][0] - 0.05; z--) W[z][1] = Math.max(z ? W[z - 1][1] : 0, S[i][0] - 0.05 - 0.1 * (k - 1 - z));
    if (nx) put(k, t0, nx[0], Math.max(t1, t0 + 0.05)); else { W[k][1] = t0; }
  }
  for (let k = 1; k < n; k++) if (W[k][1] < W[k - 1][1]) W[k][1] = W[k - 1][1];
}

// Livre d'une autre traduction (ou pas de livre) : on garde les mots entendus, seulement recalés sur les pauses
function resync(asr, sils) { const W = asr.map((x) => [x[0], x[1], 0]); sils = joinSils(sils); snap(W, sils); return { words: W.map((x) => [x[0], +x[1].toFixed(2)]), sils }; }
const BT_MIN = 0.7; // part des mots entendus retrouvés dans le livre : en dessous, ce n'est pas le même texte
function syncChapter(asr, sils, B, ix) {
  const r = alignChapter(asr, sils, B, ix);
  return r.words && r.match >= BT_MIN ? { words: r.words, sils: r.sils, match: r.match } : { ...resync(asr, sils), match: r.match, other: true };
}

/* ---------- Côté worker ---------- */
if (typeof window === 'undefined' && typeof self !== 'undefined' && typeof importScripts === 'function') {
  let K = null; // un seul livre gardé en mémoire
  self.onmessage = async (e) => {
    const m = e.data;
    try {
      if (!m.book) { self.postMessage({ id: m.id, res: { ...resync(m.words, m.sils || []), other: true, match: 0 } }); return; }
      if (!K || K.id !== m.book) {
        const paras = m.paras || (m.buf ? await epubParas(m.buf) : null);
        if (!paras) { self.postMessage({ id: m.id, need: true }); return; }
        const B = bookWords(paras); K = { id: m.book, B, ix: bookIndex(B) };
        if (m.buf) self.postMessage({ id: m.id, paras });
      }
      self.postMessage({ id: m.id, res: syncChapter(m.words, m.sils || [], K.B, K.ix) });
    } catch (err) { self.postMessage({ id: m.id, err: String((err && err.message) || err) }); }
  };
}
if (typeof module !== 'undefined') module.exports = { epubParas, bookWords, bookIndex, alignChapter, syncChapter, resync, btAtoms, SN };

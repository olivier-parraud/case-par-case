/* SuGoy — panels.js : détection des cases d'une planche.
   1. On repère le papier (couleur des bords) et l'encre, en effaçant le grain des scans.
   2. Le fond est « inondé » depuis les bords : ce qu'il n'atteint pas, ce sont les cases.
   3. Chaque bloc est redécoupé le long des gouttières (cases collées, bulles qui débordent).
   4. Si ça ne donne rien, on découpe directement sur l'encre, ligne à ligne.
   Les cases sont ensuite remises dans l'ordre de lecture (BD de gauche à droite, manga de droite à gauche). */
'use strict';

const CUT_LEVELS = {
  large: { gap: 0.010, tol: 0.03, minA: 0.025, cover: 0.40 },
  normal: { gap: 0.005, tol: 0.07, minA: 0.010, cover: 0.28 },
  fine: { gap: 0.003, tol: 0.12, minA: 0.005, cover: 0.20 }
};
/* ---------- Bulles et cartouches ----------
   On cherche les textes : des îlots sombres de la taille d'une lettre, alignés en lignes, posés sur un même aplat clair.
   L'aplat clair autour (la bulle, le cartouche) donne le cadre à ne jamais couper. */
function findBubbles(d, W, H) {
  const N = W * H, L = new Uint8Array(N), light = new Uint8Array(N);
  for (let i = 0, j = 0; i < N; i++, j += 4) {
    const r = d[j], g = d[j + 1], b = d[j + 2], l = (r * 77 + g * 150 + b * 29) >> 8;
    L[i] = l; light[i] = l >= 158 && Math.max(r, g, b) - Math.min(r, g, b) <= 96 ? 1 : 0;
  }
  // Étiquetage en deux passes (clair : 4 voisins, sombre : 8 voisins)
  const lab = new Int32Array(N), par = [0];
  const root = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  const join = (a, b) => { a = root(a); b = root(b); if (a !== b) { if (a < b) par[b] = a; else par[a] = b; } };
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const v = light[i]; let l = 0;
    if (x && light[i - 1] === v) l = lab[i - 1];
    if (y) {
      if (light[i - W] === v) { const u = lab[i - W]; if (!l) l = u; else if (u !== l) join(u, l); }
      if (!v) {
        if (x && !light[i - W - 1]) { const u = lab[i - W - 1]; if (!l) l = u; else if (u !== l) join(u, l); }
        if (x < W - 1 && !light[i - W + 1]) { const u = lab[i - W + 1]; if (!l) l = u; else if (u !== l) join(u, l); }
      }
    }
    if (!l) { l = par.length; par.push(l); }
    lab[i] = l;
  }
  const id = new Int32Array(par.length); let n = 0;
  for (let l = 1; l < par.length; l++) { const r = root(l); if (r === l) id[l] = ++n; }
  for (let l = 1; l < par.length; l++) id[l] = id[root(l)];
  const X0 = new Int32Array(n + 1).fill(1e9), Y0 = new Int32Array(n + 1).fill(1e9), X1 = new Int32Array(n + 1), Y1 = new Int32Array(n + 1), A = new Int32Array(n + 1), K = new Uint8Array(n + 1), on = new Int32Array(n + 1), mn = new Uint8Array(n + 1).fill(255);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const l = lab[i] = id[lab[i]]; A[l]++; K[l] = light[i];
    if (x < X0[l]) X0[l] = x; if (x >= X1[l]) X1[l] = x + 1; if (y < Y0[l]) Y0[l] = y; if (y >= Y1[l]) Y1[l] = y + 1;
    if (!light[i] && L[i] < mn[l]) mn[l] = L[i];
  }
  // Un îlot sombre entièrement entouré du même clair : on[l] = l'étiquette de ce clair, -1 s'il en touche plusieurs
  const see = (a, b) => { if (light[a] === light[b]) return; const k = light[a] ? lab[b] : lab[a], c = light[a] ? lab[a] : lab[b]; if (!on[k]) on[k] = c; else if (on[k] !== c && A[c] > 24) on[k] = on[k] > 0 && A[on[k]] <= 24 ? c : -1; };
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { if (x < W - 1) see(i, i + 1); if (y < H - 1) see(i, i + W); }
  const PH = Math.max(H, W * 0.75); // hauteur d'une page (une double page est aussi haute qu'une simple)
  const hMin = Math.max(4, PH * 0.0042), hMax = PH * 0.03, by = new Map();
  for (let l = 1; l <= n; l++) {
    if (K[l] || on[l] <= 0) continue;
    const w = X1[l] - X0[l], h = Y1[l] - Y0[l];
    if (h < hMin * 0.5 || h > hMax || w > h * 9 || w > W * 0.12 || A[l] < 5 || mn[l] > 128 || !X0[l] || !Y0[l] || X1[l] === W || Y1[l] === H) continue;
    if (!by.has(on[l])) by.set(on[l], []); by.get(on[l]).push(l);
  }
  const med = (a) => { const s = a.slice().sort((p, q) => p - q); return s[s.length >> 1]; };
  const out = [];
  for (const [c, isl] of by) {
    const G = isl.filter((l) => Y1[l] - Y0[l] >= hMin); if (!G.length) continue;
    // Îlots voisins → blocs de texte
    G.sort((a, b) => Y0[a] - Y0[b]); const p2 = G.map((_, i) => i), rt = (x) => { while (p2[x] !== x) x = p2[x] = p2[p2[x]]; return x; };
    for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) {
      const a = G[i], b = G[j], ha = Y1[a] - Y0[a], hb = Y1[b] - Y0[b], h = Math.max(ha, hb); if (Y0[b] - Y1[a] > h * 1.3) { if (Y0[b] - Y0[a] > hMax * 2.4) break; continue; }
      if (Math.min(ha, hb) < h * 0.45) continue;
      const gx = Math.max(X0[a], X0[b]) - Math.min(X1[a], X1[b]), gy = Math.max(Y0[a], Y0[b]) - Math.min(Y1[a], Y1[b]);
      if ((gy < 0 && gx < h * 1.5) || (gx < h * 0.6 && gy < h * 1.1)) p2[rt(i)] = rt(j);
    }
    const cl = new Map(); G.forEach((l, i) => { const r = rt(i); if (!cl.has(r)) cl.set(r, []); cl.get(r).push(l); });
    const cw = X1[c] - X0[c], ch = Y1[c] - Y0[c];
    for (const g of cl.values()) {
      const hs = g.map((l) => Y1[l] - Y0[l]), mh = med(hs), ok = g.filter((l, i) => hs[i] > mh * 0.6 && hs[i] < mh * 1.7);
      if (ok.length < g.length * 0.6) continue;
      let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, wsum = 0; for (const l of g) { x0 = Math.min(x0, X0[l]); y0 = Math.min(y0, Y0[l]); x1 = Math.max(x1, X1[l]); y1 = Math.max(y1, Y1[l]); wsum += X1[l] - X0[l]; }
      const small = cw * ch < (x1 - x0 + mh * 3) * (y1 - y0 + mh * 3) * 5 && A[c] > cw * ch * 0.35 && cw * ch < N * 0.16; // l'aplat clair n'est pas beaucoup plus grand que son texte : une bulle
      // Lignes : les lettres d'une même ligne posent sur la même base
      const ls = ok.slice().sort((a, b) => Y0[a] + Y1[a] - Y0[b] - Y1[b]), lines = []; let cur = null;
      for (const l of ls) { const m = (Y0[l] + Y1[l]) / 2; if (!cur || m - cur.m > mh * 0.55) lines.push(cur = { m, g: [l] }); else { cur.g.push(l); cur.m += (m - cur.m) / cur.g.length; } }
      let al = 0; for (const q of lines) { const b = med(q.g.map((l) => Y1[l])); for (const l of q.g) if (Math.abs(Y1[l] - b) <= Math.max(1, mh * 0.22)) al++; }
      if (al < ok.length * 0.68) continue;
      if (small ? ok.length < 2 && wsum < mh * 1.6 : !((ok.length >= 5 && ok.length >= lines.length * 2.2) || (ok.length >= 2 && wsum > mh * 3.2 && lines.length <= 2 && A[c] > N * 0.02))) continue;
      const cov = wsum / (lines.length * (x1 - x0)); if (cov < (small ? 0.16 : ok.length < 5 ? 0.6 : 0.3)) continue;
      const pw = Math.max(mh * 2.4, (x1 - x0) * 0.3), phh = Math.max(mh * 2.2, (y1 - y0) * 0.35);
      const box = small ? [Math.max(X0[c], x0 - pw), Math.max(Y0[c], y0 - phh), Math.min(X1[c], x1 + pw), Math.min(Y1[c], y1 + phh)] : [x0 - mh * 0.9, y0 - mh * 0.9, x1 + mh * 0.9, y1 + mh * 0.9];
      out.push({ b: [Math.max(0, box[0]), Math.max(0, box[1]), Math.min(W, box[2]), Math.min(H, box[3])], t: [x0, y0, x1, y1], h: mh, n: ok.length, small });
    }
  }
  // Hauteur de lettre de la page : ce qui s'en éloigne trop n'est pas du texte
  const hv = out.flatMap((o) => Array(Math.min(12, o.n)).fill(o.h)), gh = hv.length ? med(hv) : 0;
  const keep = out.filter((o) => o.h > gh * 0.55 && o.h < gh * 2.6);
  // Deux blocs du même texte (bulle coupée par un trait) : réunis s'ils se chevauchent
  for (let again = true; again;) { again = false; for (let i = 0; i < keep.length && !again; i++) for (let j = i + 1; j < keep.length; j++) { const p = keep[i].t, q = keep[j].t; if (Math.min(p[2], q[2]) > Math.max(p[0], q[0]) && Math.min(p[3], q[3]) > Math.max(p[1], q[1])) { const f = (k, r) => [Math.min(k[0], r[0]), Math.min(k[1], r[1]), Math.max(k[2], r[2]), Math.max(k[3], r[3])]; keep[i] = { b: f(keep[i].b, keep[j].b), t: f(p, q), h: Math.max(keep[i].h, keep[j].h), n: keep[i].n + keep[j].n, small: keep[i].small || keep[j].small }; keep.splice(j, 1); again = true; break; } } }
  return { list: keep, h: gh };
}

/* ---------- Cases ----------
   px : la page réduite à 760 points de large ; big : la même à 960 points, pour les bulles. Tout ressort en coordonnées de la page (échelle k). */
function detectPx(px, big, cutName, k) {
  const B = findBubbles(big.data, big.width, big.height), kb = k * px.width / big.width;
  const bub = B.list.map((o) => ({ b: o.b.map((v) => v * kb), t: o.t.map((v) => v * kb), h: o.h * kb }));
  // Page de texte (introduction, coulisses) : de longs paragraphes, pas de cases ; la page reste entière
  const pa = px.width * px.height * k * k, long = bub.filter((o) => (o.t[3] - o.t[1]) > o.h * 14 && rArea(o.t) > pa * 0.035);
  if (long.reduce((s, o) => s + rArea(o.t), 0) > pa * 0.13) return { boxes: [], slanted: false, bub, gh: B.h * kb };
  const P = CUT_LEVELS[cutName] || CUT_LEVELS.normal, sb = bub.map((o) => ({ b: o.b.map((v) => v / k), t: o.t.map((v) => v / k), h: o.h / k }));
  // Page posée sur un fond d'une autre couleur (contour noir, gouttières blanches) : le fond est mis de côté avant de chercher les cases
  const c = innerPage(px.data, px.width, px.height); let r;
  if (c) {
    const [x0, y0, x1, y1] = c, w = x1 - x0, h = y1 - y0, d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) d.set(px.data.subarray(((y + y0) * px.width + x0) * 4, ((y + y0) * px.width + x1) * 4), y * w * 4);
    const mv = (q) => [q[0] - x0, q[1] - y0, q[2] - x0, q[3] - y0];
    r = findCells(d, w, h, P, sb.map((o) => ({ b: mv(o.b), t: mv(o.t), h: o.h })), true); const sl = r.slanted, hd = r.hold;
    r = r.map((q) => [q[0] + x0, q[1] + y0, q[2] + x0, q[3] + y0]); r.slanted = sl; r.hold = hd;
  }
  if (!r || r.length < 2) r = findCells(px.data, px.width, px.height, P, sb);
  return { boxes: r.map((b) => b.map((v) => v * k)), slanted: !!r.slanted, bub, gh: B.h * kb, hold: r.hold };
}
// Le cadre intérieur d'une page entourée d'un aplat (noir, le plus souvent), si ce qui le borde est du papier d'une autre couleur
function innerPage(d, W, H) {
  const lum = (x, y) => { const j = (y * W + x) * 4; return (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; };
  const cs = [lum(2, 2), lum(W - 3, 2), lum(2, H - 3), lum(W - 3, H - 3)].sort((a, b) => a - b), bg = cs[1]; if (cs[2] - cs[1] > 20) return null;
  const same = (x, y) => Math.abs(lum(x, y) - bg) < 26;
  // rangée (ou colonne) du fond ; un filet gris égaré dans le noir est toléré, mais on s'arrête net au premier bord clair
  const line = (n, at) => { let a = 0, w = 0, m = 0; for (let t = 0; t < n; t += 2) { const v = at(t); m++; if (Math.abs(v - bg) < 26) a++; else if (v > 170) w++; } return a > m * 0.97 ? 1 : w > m * 0.25 ? -1 : 0; };
  const edge = (n, max, tol, at) => { let e = 0; for (let k = 0; k < max && k - e <= tol; k++) { const r = line(n, (t) => at(k, t)); if (r < 0) break; if (r) e = k + 1; } return e; };
  const tl = Math.max(3, Math.round(H * 0.008)), y0 = edge(W, H * 0.25, tl, (k, t) => lum(t, k)), y1 = H - edge(W, H * 0.25, tl, (k, t) => lum(t, H - 1 - k)), x0 = edge(H, W * 0.25, tl, (k, t) => lum(k, t)), x1 = W - edge(H, W * 0.25, tl, (k, t) => lum(W - 1 - k, t));
  if (y0 + H - y1 + x0 + W - x1 < 6 || bg > 60) return null;
  // Un liseré de papier clair, même fin ou un peu de travers, longe presque tout le pourtour
  const m = Math.max(4, Math.round(Math.min(W, H) * 0.018)), paper = (x, y) => { const j = (y * W + x) * 4; return lum(x, y) > 200 && Math.max(d[j], d[j + 1], d[j + 2]) - Math.min(d[j], d[j + 1], d[j + 2]) < 34; };
  const side = (a, b, at) => { let n = 0, k = 0; for (let t = a; t < b; t += 2) { n++; for (let u = 0; u < m; u++) if (at(t, u)) { k++; break; } } return k / n; };
  const sd = [side(x0, x1, (t, u) => paper(t, y0 + u)), side(x0, x1, (t, u) => paper(t, y1 - 1 - u)), side(y0, y1, (t, u) => paper(x0 + u, t)), side(y0, y1, (t, u) => paper(x1 - 1 - u, t))].sort((a, b) => a - b);
  return sd[1] > 0.8 && sd[0] > 0.45 ? [x0, y0, x1, y1] : null;
}
function shrink(cv, W) {
  W = Math.min(W, cv.width); const H = Math.max(8, Math.round(cv.height * W / cv.width)), a = document.createElement('canvas'); a.width = W; a.height = H;
  const c = a.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'medium'; c.drawImage(cv, 0, 0, W, H);
  const d = c.getImageData(0, 0, W, H); a.width = a.height = 1; return d;
}
const bigW = (cv) => (cv.width > cv.height * 1.15 ? 1500 : 960);
const pxW = (cv) => (cv.width > cv.height * 1.15 ? 1200 : 760);
function detect(cv) { const px = shrink(cv, pxW(cv)); return detectPx(px, shrink(cv, bigW(cv)), SET.cut, cv.width / px.width); }
// Le calcul se fait à part (worker) : la page qui glisse à l'écran n'est jamais ralentie
let detW = null, detN = 0; const detQ = new Map();
function detectAsync(cv) {
  if (detW === false || typeof Worker === 'undefined') return Promise.resolve(detect(cv));
  if (!detW) try {
    detW = new Worker((document.querySelector('script[src^="panels.js"]') || {}).src || 'panels.js');
    detW.onmessage = (e) => { const q = detQ.get(e.data.id); detQ.delete(e.data.id); if (q) e.data.r ? q.ok(e.data.r) : q.ok(detect(q.cv)); };
    detW.onerror = () => { detW = false; for (const q of detQ.values()) q.ok(detect(q.cv)); detQ.clear(); };
  } catch (e) { detW = false; return Promise.resolve(detect(cv)); }
  const px = shrink(cv, pxW(cv)), big = shrink(cv, bigW(cv)), id = ++detN;
  return new Promise((ok) => { detQ.set(id, { ok, cv }); detW.postMessage({ id, px, big, cut: SET.cut, k: cv.width / px.width }, [px.data.buffer, big.data.buffer]); });
}
if (typeof window === 'undefined' && typeof importScripts === 'function') self.onmessage = (e) => {
  const m = e.data; let r = null; try { r = detectPx(m.px, m.big, m.cut, m.k); } catch (err) {} self.postMessage({ id: m.id, r });
};

function findCells(d, W, H, P, bub, inner) { // inner : page détourée, dont le bord dessiné à la main cache un peu le papier
  const N = W * H, W1 = W + 1;
  const L = new Uint8ClampedArray(N), C = new Uint8ClampedArray(N);
  for (let i = 0, j = 0; i < N; i++, j += 4) {
    const r = d[j], g = d[j + 1], b = d[j + 2];
    L[i] = (r * 77 + g * 150 + b * 29) >> 8;
    C[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }
  // Papier : la couleur la plus fréquente sur le pourtour de la page
  const band = Math.max(2, Math.round(Math.min(W, H) * 0.02)), samp = [], csamp = [];
  const take = (x, y) => { const i = y * W + x; samp.push(L[i]); csamp.push(C[i]); };
  for (let y = 0; y < H; y += 2) for (let x = 0; x < band; x++) { take(x, y); take(W - 1 - x, y); }
  for (let x = 0; x < W; x += 2) for (let y = 0; y < band; y++) { take(x, y); take(x, H - 1 - y); }
  const hist = new Uint32Array(256); for (const v of samp) if (!inner || v > 200) hist[v]++;
  let bg = 0; for (let v = 1, best = 0; v < 256; v++) { const s = hist[v - 1] + hist[v] + (hist[v + 1] || 0); if (s > best) { best = s; bg = v; } }
  const near = samp.filter((v) => Math.abs(v - bg) <= 24);
  const dev = near.map((v) => Math.abs(v - bg)).sort((p, q) => p - q);
  const mad = dev.length ? dev[dev.length >> 1] : 4;
  const paperC = csamp.slice().sort((p, q) => p - q)[csamp.length >> 1];
  // Couverture ou illustration pleine page : presque pas de papier sur les bords
  // (ou un décor clair qui touche les bords) : on cherche seulement des cadres nets, sur papier blanc
  const noPaper = !inner && (near.length / samp.length < 0.22 || (bg > 50 && bg < 205));
  if (noPaper) bg = 252;
  const thr = noPaper ? 26 : Math.max(22, Math.min(60, 18 + mad * 3.5));
  const raw = new Uint8Array(N);
  for (let i = 0; i < N; i++) raw[i] = (Math.abs(L[i] - bg) > thr || ((noPaper || paperC < 30) && C[i] > 55)) ? 1 : 0;
  const integral = (val) => {
    const T = new Uint32Array(W1 * (H + 1));
    for (let y = 0; y < H; y++) { let rs = 0; const o = y * W, r0 = y * W1, r1 = (y + 1) * W1; for (let x = 0; x < W; x++) { rs += val[o + x]; T[r1 + x + 1] = T[r0 + x + 1] + rs; } }
    return (x0, y0, x1, y1) => T[y1 * W1 + x1] - T[y0 * W1 + x1] - T[y1 * W1 + x0] + T[y0 * W1 + x0];
  };
  // Grain du scan effacé : un point d'encre isolé ne compte pas
  const rawSum = integral(raw), ink = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (raw[i] && rawSum(Math.max(0, x - 1), Math.max(0, y - 1), Math.min(W, x + 2), Math.min(H, y + 2)) >= 3) ink[i] = 1;
  }
  const inkSum = integral(ink);
  // Traits de cadre : vraiment foncés
  const dark = new Uint8Array(N), dk = Math.max(70, thr * 1.6);
  for (let i = 0; i < N; i++) dark[i] = bg - L[i] > dk ? 1 : 0;
  const darkSum = integral(dark);
  // Inondation du fond depuis les bords (un pixel ne passe que s'il a du blanc autour de lui)
  const outer = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
  const open = (x, y) => inkSum(Math.max(0, x - 1), Math.max(0, y - 1), Math.min(W, x + 2), Math.min(H, y + 2)) === 0;
  const seed = (x, y) => { const i = y * W + x; if (!outer[i] && open(x, y)) { outer[i] = 1; q[qt++] = i; } };
  for (let x = 0; x < W; x++) { seed(x, 0); seed(x, H - 1); }
  for (let y = 0; y < H; y++) { seed(0, y); seed(W - 1, y); }
  if (inner) { const m = Math.round(Math.min(W, H) * 0.02); for (let k = 1; k < m; k++) { for (let x = 0; x < W; x++) { seed(x, k); seed(x, H - 1 - k); } for (let y = 0; y < H; y++) { seed(k, y); seed(W - 1 - k, y); } } }
  while (qh < qt) { const i = q[qh++], x = i % W, y = (i - x) / W; if (x > 0) seed(x - 1, y); if (x < W - 1) seed(x + 1, y); if (y > 0) seed(x, y - 1); if (y < H - 1) seed(x, y + 1); }
  // Gouttières très fines (deux ou trois points) : le fond continue le long des filets clairs, longs et droits, qui partent de lui
  {
    const lr = Math.round(Math.min(W, H) * (bg > 200 ? 0.055 : 0.1)), mt = Math.max(4, Math.round(H * 0.012)), hr = new Uint16Array(N), vr = new Uint16Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) { let e = x; while (e < W && !ink[y * W + e]) e++; for (let k = x; k < e; k++) hr[y * W + k] = e - x; x = e + 1; }
    for (let x = 0; x < W; x++) for (let y = 0; y < H;) { let e = y; while (e < H && !ink[e * W + x]) e++; for (let k = y; k < e; k++) vr[k * W + x] = e - y; y = e + 1; }
    const thin = (i) => !outer[i] && !ink[i] && ((hr[i] >= lr && vr[i] <= mt) || (vr[i] >= lr && hr[i] <= mt));
    // Un filet blanc droit et long entre deux traits noirs est une gouttière, même enfermée entre d'autres cases
    if (bg > 200) for (const vert of [true, false]) {
      const A1 = vert ? H : W, B1 = vert ? W : H, at = vert ? (a, c) => a * W + c : (a, c) => c * W + a, run = vert ? vr : hr, thk = vert ? hr : vr, need = H * 0.2;
      for (let c = 3; c < B1 - 3; c++) for (let a = 0; a < A1;) {
        const i = at(a, c), n = run[i]; if (!n) { a++; continue; }
        if (n >= need && !outer[i]) { let s0 = 0, s1 = 0; for (let k = a; k < a + n; k++) { const t = thk[at(k, c)]; if (t < 2 || t > mt) continue; let u = c, v = c; while (u > 0 && !ink[at(k, u)]) u--; while (v < B1 - 1 && !ink[at(k, v)]) v++; for (let z = u; z > Math.max(0, u - 4); z--) if (L[at(k, z)] < 80) { s0++; break; } for (let z = v; z < Math.min(B1, v + 4); z++) if (L[at(k, z)] < 80) { s1++; break; } }
          let df = 0, th = 0; for (let k = a; k < a + n; k++) { df += Math.abs(L[at(k, c)] - bg); if (Math.abs(thk[at(k, c)] - thk[at(a + (n >> 1), c)]) <= 1) th++; }
          if (s0 > n * 0.88 && s1 > n * 0.88 && df < n * 10 && th > n * 0.85) for (let k = a; k < a + n; k++) outer[at(k, c)] = 1; }
        a += n;
      }
    }
    qh = 0; qt = 0; for (let i = 0; i < N; i++) if (outer[i]) { const x = i % W; if ((x > 0 && !outer[i - 1]) || (x < W - 1 && !outer[i + 1]) || (i >= W && !outer[i - W]) || (i < N - W && !outer[i + W])) q[qt++] = i; }
    while (qh < qt) { const i = q[qh++], x = i % W, y = (i - x) / W; for (let v = Math.max(0, y - 2); v <= Math.min(H - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(W - 1, x + 2); u++) { const k = v * W + u; if (thin(k) && qt < N) { outer[k] = 1; q[qt++] = k; } } }
  }
  const mask = new Uint8Array(N);
  for (let i = 0; i < N; i++) mask[i] = outer[i] ? 0 : 1;
  const sum = integral(mask);

  // Traits de cadre et gouttières fines, même là où deux cases se touchent. frame.h : ce qui peut séparer deux cases l'une sous l'autre
  const blk = new Uint8Array(N), bl = Math.min(88, bg * 0.36); for (let i = 0; i < N; i++) blk[i] = L[i] < bl && C[i] < 60 ? 1 : 0;
  const frameMap = (h) => {
    const F = new Uint8Array(N), D = new Uint8Array(N), Z = new Uint8Array(N), G = new Uint8Array(N), maxT = Math.max(3, Math.round(H * 0.0095)), maxG = Math.round(H * 0.026), minL = Math.max(12, Math.round(Math.min(W, H) * 0.045));
    const A1 = h ? W : H, B1 = h ? H : W, at = h ? (a, b) => b * W + a : (a, b) => a * W + b;
    for (let b = 0; b < B1; b++) for (let a = 0, s = 0, g = 0; a <= A1; a++) { // longs traits noirs et droits
      if (a < A1 && blk[at(a, b)]) { g = 0; continue; }
      if (a < A1 && ++g < 2 && a > s) continue;
      const e = a - (g ? g - 1 : 0); if (e - s >= minL) for (let k = s; k < e; k++) D[at(k, b)] = 1; s = a + 1; g = 0;
    }
    for (let a = 0; a < A1; a++) {
      let last = -1e9; // fin du dernier trait
      for (let b = 0; b < B1;) {
        const i = at(a, b);
        if (outer[i]) { let e = b; while (e < B1 && outer[at(a, e)]) F[at(a, e++)] = 1; if (b && e < B1 && e - b <= maxG) for (let k = b; k < e; k++) G[at(a, k)] = 1; b = e; continue; }
        if (!D[i]) { b++; continue; }
        let e = b; while (e < B1 && blk[at(a, e)]) e++;
        if (e - b <= maxT) { for (let k = Math.max(0, b - 1); k < Math.min(B1, e + 1); k++) F[at(a, k)] = 1; for (let k = b; k < e; k++) Z[at(a, k)] = 1; }
        if (b - last <= maxG && b > last) { let light = 0; for (let k = last; k < b; k++) if (!ink[at(a, k)]) light++; if (light >= (b - last) * 0.6) for (let k = last; k < b; k++) F[at(a, k)] = 1; }
        last = e; b = Math.max(e, b + 1);
      }
    }
    return { F, Z, G, S: integral(F), O: integral(outer) };
  };
  // Les longs traits noirs de la planche, en morceaux droits : { p : position, a0-a1 : étendue }
  const lines = (h, gut) => {
    const Z = (h ? fmH : fmV)[gut ? 'G' : 'Z'], A1 = h ? W : H, B1 = h ? H : W, at = h ? (a, b) => b * W + a : (a, b) => a * W + b, minL = Math.max(14, Math.min(W, H) * 0.07), act = [], out = [];
    for (let b = 0; b < B1; b++) {
      for (let a = 0; a < A1;) {
        if (!Z[at(a, b)]) { a++; continue; }
        let e = a, g = 0, last = a; while (e < A1 && g < 3) { if (Z[at(e, b)]) { g = 0; last = e; } else g++; e++; }
        if (last - a >= minL) { const l = act.find((l) => b - l.b1 <= 2 && l.a0 < last + 6 && l.a1 > a - 6 && b - l.b0 < Math.max(4, B1 * 0.014)); if (l) { l.a0 = Math.min(l.a0, a); l.a1 = Math.max(l.a1, last + 1); l.b1 = b; } else act.push({ a0: a, a1: last + 1, b0: b, b1: b }); }
        a = last + 1;
      }
      for (let k = act.length - 1; k >= 0; k--) if (b - act[k].b1 > 2) out.push(...act.splice(k, 1));
    }
    out.push(...act); for (const l of out) l.p = (l.b0 + l.b1) / 2;
    return out;
  };
  let lnH = null, lnV = null, gtH = null, gtV = null;
  let fmH = null, fmV = null;
  const prepFrames = () => { fmH = frameMap(true); fmV = frameMap(false); lnH = lines(true); lnV = lines(false); gtH = lines(true, 1); gtV = lines(false, 1); };
  const white = (h, t, c0, c1) => { let n = 0; for (let k = c0; k < c1; k++) for (let z = -3; z < 4; z++) { const i = h ? (t + z) * W + k : k * W + t + z; if (i >= 0 && i < N && !ink[i]) { n++; break; } } return n > (c1 - c0) * 0.55; };
  // Le meilleur trait de séparation du bloc, s'il le traverse presque entièrement ; les bulles posées dessus ne comptent pas contre lui
  function splitFrame(b, S, hard) {
    if (!fmH) prepFrames();
    let best = null; const tj = Math.max(5, H * 0.012);
    const E = [true, false].map((h) => {
      const [x0, y0, x1, y1] = b, a0 = h ? y0 : x0, a1 = h ? y1 : x1, span = a1 - a0, len = h ? x1 - x0 : y1 - y0, lo = Math.max(4, Math.round(span * 0.08));
      // Une gouttière blanche part du bord du bloc et s'arrête net, sans suite au-delà : elle bute sur le bord d'une autre case
      const ends = [], pg = h ? gtV : gtH, pl = h ? lnV : lnH, c0 = h ? x0 : y0, c1 = h ? x1 : y1;
      for (const l of pg) {
        if (l.p < c0 + len * 0.06 || l.p > c1 - len * 0.06 || l.a1 - l.a0 < H * 0.09) continue;
        for (const [e, far, d] of [[l.a0, l.a1, -1], [l.a1, l.a0, 1]]) {
          if (Math.abs(far - (d < 0 ? a1 : a0)) > span * 0.05 + 4 || e < a0 + lo || e > a1 - lo) continue;
          const r0 = d < 0 ? a0 : e + 2, r1 = d < 0 ? e - 2 : a1; let more = 0; for (const q of pg) if (q !== l && Math.abs(q.p - l.p) < tj) more += Math.max(0, Math.min(q.a1, r1) - Math.max(q.a0, r0)); for (const q of pl) if (Math.abs(q.p - l.p) < tj) more += Math.max(0, Math.min(q.a1, r1) - Math.max(q.a0, r0));
          if (more < (r1 - r0) * 0.15) ends.push(e);
        }
      }
      return ends;
    });
    // Une gouttière blanche entre par les deux côtés du bloc à la même hauteur ; un personnage la cache au milieu : c'est une vraie séparation
    for (const h of [true, false]) {
      const [x0, y0, x1, y1] = b, a0 = h ? y0 : x0, a1 = h ? y1 : x1, c0 = h ? x0 : y0, c1 = h ? x1 : y1, len = c1 - c0, lo = Math.max(4, (a1 - a0) * 0.08), sg = (h ? gtH : gtV).filter((l) => l.p > a0 + lo && l.p < a1 - lo && l.a1 > c0 && l.a0 < c1);
      for (const l of sg) {
        if (l.a0 > c0 + len * 0.07 + 3) continue;
        const g = sg.filter((q) => Math.abs(q.p - l.p) < tj).sort((p, q) => p.a0 - q.a0); let e = c0, cov = 0; for (const q of g) { const s = Math.max(e, q.a0), t = Math.min(c1, q.a1); if (t > s) { cov += t - s; e = t; } }
        if (e < c1 - len * 0.07 - 3 || cov < len * (g[0].a0 < c0 + len * 0.04 + 3 && e > c1 - len * 0.04 - 3 ? 0.6 : 0.8)) continue;
        const p0 = Math.min(...g.map((q) => q.b0)), p1 = Math.max(...g.map((q) => q.b1)), sc = 1 + cov / len; if (!best || sc > best.sc) best = { h, c: Math.round((p0 + p1) / 2), sc, soft: false };
      }
    }
    // Un rectangle déjà net, où aucune gouttière n'entre : on ne le recoupe que sur un vrai trait, de bord à bord
    const ci = Math.round(H * 0.009), cb = [b[0] + ci, b[1] + ci, b[2] - ci, b[3] - ci]; // (le bord même du bloc peut garder un filet de gouttière, si la page est un peu de travers)
    const clean = !E[0].length && !E[1].length && (S(b[0], b[1], b[2], b[3]) > rArea(b) * 0.985 || (cb[2] > cb[0] && cb[3] > cb[1] && S(...cb) > rArea(cb) * 0.994));
    for (const h of [true, false]) {
      const f = h ? fmH : fmV, [x0, y0, x1, y1] = b, a0 = h ? y0 : x0, a1 = h ? y1 : x1, span = a1 - a0, len = h ? x1 - x0 : y1 - y0, lo = Math.max(4, Math.round(span * 0.08));
      const on = (t) => (h ? f.S(x0, t, x1, t + 1) : f.S(t, y0, t + 1, y1)), op = (t) => (h ? f.O(x0, t, x1, t + 1) : f.O(t, y0, t + 1, y1));
      const ends = E[h ? 0 : 1];
      let run = null;
      for (let t = a0 + lo; t <= a1 - lo; t++) {
        let hid = 0; for (const o of bub) { const q = o.b; if (h ? q[1] < t && q[3] > t && q[0] < x1 && q[2] > x0 : q[0] < t && q[2] > t && q[1] < y1 && q[3] > y0) hid += h ? Math.min(q[2], x1) - Math.max(q[0], x0) : Math.min(q[3], y1) - Math.max(q[1], y0); }
        hid = Math.min(hid, len * 0.5); const v = (on(t) + Math.min(hid, len - on(t)) * 0.9) / len;
        let need = clean ? 0.965 : op(t) > len * 0.12 ? 0.86 : 0.93;
        if (!clean && v < need && v > 0.5) { // des bords de cases viennent buter sur ce trait, du même côté : c'est bien une séparation, même en partie cachée
          const T = [[], []]; for (const l of h ? lnV : lnH) { if (l.p < (h ? x0 : y0) + 2 || l.p > (h ? x1 : y1) - 2) continue; const k = Math.abs(l.a0 - t) < tj ? 1 : Math.abs(l.a1 - t) < tj ? 0 : -1; if (k >= 0 && !T[k].some((q) => Math.abs(q - l.p) < Math.min(W, H) * 0.012)) T[k].push(l.p); }
          const n = Math.max(T[0].length, T[1].length); if (n >= 2) need = n >= 4 ? 0.55 : 0.66;
        }
        if (!clean && v < need && v > 0.72) { let lg = 0; for (const l of h ? lnH : lnV) if (Math.abs(l.p - t) <= 2.5) { const u = Math.min(l.a1, h ? x1 : y1) - Math.max(l.a0, h ? x0 : y0); if (u > len * 0.13) lg += u; } if (lg > len * 0.62) need = 0.72; } // deux ou trois longs traits bien alignés
        if (v < need && v > 0.1 && ends.some((e) => Math.abs(e - t) < tj)) need = 0.1;
        if (v >= need && bub.some((o) => { const q = o.b, e = h ? [q[1], q[3], q[0], q[2]] : [q[0], q[2], q[1], q[3]]; return Math.min(Math.abs(e[0] - t), Math.abs(e[1] - t)) < tj * 0.8 && Math.min(e[3], h ? x1 : y1) - Math.max(e[2], h ? x0 : y0) > len * 0.6; })) need = 2; // le bord d'un cartouche n'est pas un bord de case
        // sur papier blanc, un simple trait qui traverse un bloc net (porte, poteau) ne suffit pas : il faut du blanc le long du trait
        if (clean && v >= need && bg > 205 && !noPaper && !white(h, t, h ? x0 : y0, h ? x1 : y1)) need = 2;
        if (t < a1 - lo && v >= need) { if (!run) run = { a: t, v: 0, c: t, soft: true }; if (v >= (op(t) > len * 0.12 ? 0.86 : 0.93) || need <= 0.1) run.soft = false; if (v > run.v) { run.v = v; run.c = t; run.d = t; } else if (v === run.v) run.d = t; run.b = t; continue; }
        if (run) { const c = Math.round((run.c + run.d) / 2), sc = run.v + (h ? 0.05 : 0); if (run.b - run.a < Math.max(H, W) * 0.045 && (!best || sc > best.sc)) best = { h, c, sc, soft: run.soft || clean }; run = null; }
      }
    }
    if (!best || (hard && best.sc < 1.55)) return null; // morceau aux bords penchés : seules de vraies gouttières le recoupent
    const [x0, y0, x1, y1] = b, two = best.h ? [[x0, y0, x1, best.c + 1], [x0, best.c, x1, y1]] : [[x0, y0, best.c + 1, y1], [best.c, y0, x1, y1]];
    if (best.sc < 1.55 && two.some((s) => s[2] - s[0] < W * 0.085)) return null; // une bande aussi fine n'est une case que si une vraie gouttière la borde
    return two.every((s) => rArea(s) >= (best.soft ? N * (clean ? 0.045 : 0.035) : minA * 1.2) && s[2] - s[0] >= minW && s[3] - s[1] >= minH) ? two : null;
  }

  // Une case plus étroite posée entre deux plus larges, sur le blanc : la silhouette du bloc se resserre des deux côtés à la même hauteur
  function splitStep(b, h) {
    const [x0, y0, x1, y1] = b, a0 = h ? y0 : x0, a1 = h ? y1 : x1, c0 = h ? x0 : y0, c1 = h ? x1 : y1, len = c1 - c0, n = a1 - a0, lo = new Int32Array(n), hi = new Int32Array(n), at = h ? (a, c) => a * W + c : (a, c) => c * W + a;
    if (n < 40 || len < 40 || bg < 205 || noPaper) return null;
    for (let a = 0; a < n; a++) { let u = c0, v = c1 - 1; while (u < c1 && !mask[at(a0 + a, u)]) u++; while (v > c0 && !mask[at(a0 + a, v)]) v--; lo[a] = u; hi[a] = v; }
    const d = 4, jump = len * 0.05, win = Math.max(4, H * 0.016), cand = [];
    const ev = []; for (const [arr, sg] of [[lo, 1], [hi, -1]]) { let last = -99; for (let a = d; a < n - d; a++) { const j = (arr[a + d] - arr[a - d]) * sg; if (Math.abs(j) > jump && a - last > d * 3) { let k = a, bj = Math.abs(j); for (let q = a; q < Math.min(n - d, a + d * 2); q++) { const z = Math.abs(arr[q + 1] - arr[q]); if (z > jump * 0.6) { k = q + 1; break; } } ev.push({ a: k, s: Math.sign(j), l: sg > 0, j: bj }); last = a; } } }
    for (const p of ev) for (const q of ev) if (p.l && !q.l && p.s === q.s && Math.abs(p.a - q.a) <= win) {
      const t = p.s > 0 ? Math.max(p.a, q.a) : Math.min(p.a, q.a); if (t < n * 0.05 || t > n * 0.95) continue;
      cand.push({ t, s: p.s, sc: p.j + q.j });
    }
    for (const c of cand.sort((p, q) => q.sc - p.sc).slice(0, 4)) { const r = stepAt(b, h, c, lo, hi, at, d, jump); if (r) return r; }
    return null;
  }
  function stepAt(b, h, best, lo, hi, at, d, jump) {
    const [x0, y0, x1, y1] = b, a0 = h ? y0 : x0, a1 = h ? y1 : x1, c0 = h ? x0 : y0, c1 = h ? x1 : y1, len = c1 - c0, n = a1 - a0;
    // côté étroit : son étendue, et son propre bord, un peu à l'intérieur de la case large s'il est posé dessus
    const nar = best.s > 0 ? [best.t + d, Math.min(n, best.t + d + Math.round(H * 0.05))] : [Math.max(0, best.t - d - Math.round(H * 0.05)), best.t - d], mid = (arr) => Array.from(arr.subarray(nar[0], nar[1])).sort((p, q) => p - q)[(nar[1] - nar[0]) >> 1];
    if (nar[1] - nar[0] < 6) return null;
    const u = mid(lo), v = mid(hi) + 1; if (v - u < len * 0.2 || u - c0 < jump * 0.8 || c1 - v < jump * 0.8) return null;
    if (!fmH) prepFrames();
    const f = h ? fmH : fmV, m = (v - u) * 0.06, on = (t) => (h ? f.S(u + m | 0, t, v - m | 0, t + 1) : f.S(t, u + m | 0, t + 1, v - m | 0)) / ((v - m | 0) - (u + m | 0)); let e = a0 + best.t, bv = 0.45;
    for (let k = 1; k < H * 0.05; k++) { const t = a0 + best.t - best.s * k; if (t <= a0 || t >= a1) break; const w = on(t); if (w > bv) { bv = w; e = t; } }
    // la case large doit montrer son trait de bord, de part et d'autre de la case étroite
    const rim = (p, q) => { let mx = 0; for (let t = Math.max(a0, a0 + best.t - 7); t < Math.min(a1, a0 + best.t + 8); t++) { let c = 0; for (let k = p; k < q; k++) for (let z = -1; z < 2; z++) { const i = at(t + z, k); if (i >= 0 && i < N && L[i] < 90) { c++; break; } } if (c > mx) mx = c; } return mx / Math.max(1, q - p); };
    if (rim(c0 + 3, u - 3) < 0.7 || rim(v + 3, c1 - 3) < 0.7) return null;
    const cut1 = a0 + best.t, wide = best.s > 0 ? (h ? [x0, y0, x1, cut1] : [x0, y0, cut1, y1]) : (h ? [x0, cut1, x1, y1] : [cut1, y0, x1, y1]);
    const rest = best.s > 0 ? (h ? [x0, e, x1, y1] : [e, y0, x1, y1]) : (h ? [x0, y0, x1, e + 1] : [x0, y0, e + 1, y1]);
    // le morceau étroit est isolé jusqu'à la prochaine marche ; ce qui suit repart en découpe
    let k = best.t + best.s * d * 2; while (k > 0 && k < n && lo[k] > u - jump * 0.6 && hi[k] < v + jump * 0.6) k += best.s;
    { let ok = 0, m = 0; for (let z = best.t + best.s * d; z > 0 && z < n && (z - k) * best.s < 0; z += best.s) { m++; if (Math.abs(lo[z] - u) < W * 0.008 && Math.abs(hi[z] + 1 - v) < W * 0.008) ok++; } if (ok < m * 0.75) return null; } // ses côtés sont droits : une case, pas une silhouette
    const far = k <= 0 ? a0 : k >= n ? a1 : a0 + k, parts = [wide];
    if (k <= 0 || k >= n) parts.push(h ? [u, rest[1], v, rest[3]] : [rest[0], u, rest[2], v]);
    else { // la case étroite touche une autre case large : son bord de ce côté aussi
      let e2 = far + best.s * Math.abs(e - cut1), b2 = 0.45; for (let z = 1; z < H * 0.05; z++) { const t = far + best.s * z; if (t <= a0 || t >= a1) break; const w = on(t); if (w > b2) { b2 = w; e2 = t; } }
      const s0 = Math.min(e, e2), s1 = Math.max(e, e2) + 1; parts.push(h ? [u, s0, v, s1] : [s0, u, s1, v]); parts.push(best.s > 0 ? (h ? [x0, far, x1, y1] : [far, y0, x1, y1]) : (h ? [x0, y0, x1, far + 1] : [x0, y0, far + 1, y1]));
    }
    return parts.every((r) => rArea(r) >= minA * 1.2 && r[2] - r[0] >= minW && r[3] - r[1] >= minH) ? parts : null;
  }
  const minGap = Math.max(2, Math.round(Math.min(W, H) * P.gap));
  const minW = W * 0.06, minH = H * 0.04, minA = N * P.minA, bigA = N * 0.25;
  function trim(b, S) {
    let [x0, y0, x1, y1] = b;
    const nr = Math.max(1, (x1 - x0) * 0.01);
    while (y0 < y1 && S(x0, y0, x1, y0 + 1) <= nr) y0++;
    while (y1 > y0 && S(x0, y1 - 1, x1, y1) <= nr) y1--;
    const nc = Math.max(1, (y1 - y0) * 0.01);
    while (x0 < x1 && S(x0, y0, x0 + 1, y1) <= nc) x0++;
    while (x1 > x0 && S(x1 - 1, y0, x1, y1) <= nc) x1--;
    return (x1 - x0 < 4 || y1 - y0 < 4) ? null : [x0, y0, x1, y1];
  }
  function split(b, axis, tolFrac, S, gap) {
    const [x0, y0, x1, y1] = b, h = axis === 'h';
    const a0 = h ? y0 : x0, a1 = h ? y1 : x1, tol = Math.max(1, (h ? x1 - x0 : y1 - y0) * tolFrac);
    const segs = []; let start = a0, run = 0;
    for (let t = a0; t < a1; t++) {
      const v = h ? S(x0, t, x1, t + 1) : S(t, y0, t + 1, y1);
      if (v <= tol) { run++; continue; }
      if (run >= gap && t - run > start) { segs.push([start, t - run]); start = t; }
      run = 0;
    }
    segs.push([start, a1]);
    return segs.map(([s, e]) => h ? [x0, s, x1, e] : [s, y0, e, y1]);
  }
  // Une coupe passerait au milieu d'un texte ?
  const inText = (b, axis, t) => bub.some((o) => (axis === 'h' ? o.t[1] < t - o.h * 0.6 && o.t[3] > t + o.h * 0.6 && o.t[0] < b[2] && o.t[2] > b[0] : o.t[0] < t - o.h * 0.6 && o.t[2] > t + o.h * 0.6 && o.t[1] < b[3] && o.t[3] > b[1]));
  // Gouttière penchée : on cherche la pente (jusqu'à 11°) où une bande presque vide traverse tout le bloc ; en biseau, elle peut se fermer à un bout
  function splitSlant(b, axis, tolFrac, M, gap) {
    const [x0, y0, x1, y1] = b, h = axis === 'h', a0 = h ? y0 : x0, a1 = h ? y1 : x1, c0 = h ? x0 : y0, c1 = h ? x1 : y1, cc = (c0 + c1) / 2, span = a1 - a0, full = Math.ceil((c1 - c0) / 2);
    let best = null; const cnt = new Uint16Array(span), len = new Uint16Array(span), cA = new Uint16Array(span), cB = new Uint16Array(span), e0 = c0 + (c1 - c0) * 0.17, e1 = c1 - (c1 - c0) * 0.17;
    for (let sl = -0.195; sl <= 0.1951; sl += 0.015) {
      if (Math.abs(sl) < 0.01) continue; cnt.fill(0); len.fill(0); cA.fill(0); cB.fill(0);
      for (let c = c0; c < c1; c += 2) { const o = Math.round(sl * (c - cc)); for (let t = Math.max(0, -o), e = Math.min(span, span - o); t < e; t++) { const a = a0 + t + o; len[t]++; if (M[h ? a * W + c : c * W + a]) { cnt[t]++; if (c >= e0) cA[t]++; if (c < e1) cB[t]++; } } }
      let run = 0, wd = 0;
      for (let t = Math.round(span * 0.1); t < span * 0.9; t++) {
        if (len[t] >= full * 0.97 && (cnt[t] <= len[t] * tolFrac || Math.min(cA[t], cB[t]) <= 1)) { run++; if (cnt[t] > len[t] * tolFrac) wd++; continue; }
        if (run >= (wd ? 1 : gap) && (!best || run > best.run)) best = { run, sl, t: a0 + t - run / 2 - 0.5 };
        run = wd = 0;
      }
    }
    if (!best) return null;
    const parts = [0, 1].map((side) => {
      const M2 = new Uint8Array(N); let n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * W + x; if (!M[i]) continue; const lim = best.t + best.sl * ((h ? x : y) - cc), a = h ? y : x; if (side ? a > lim : a < lim) { M2[i] = 1; n++; } }
      return { M: M2, n };
    });
    const all = parts[0].n + parts[1].n; return parts.every((p) => p.n >= Math.max(minA * 1.5, all * 0.14)) ? parts : null;
  }
  // Cases collées l'une à l'autre : un trait de cadre droit, presque continu, qui traverse tout le bloc
  function splitLine(b, axis) {
    const [x0, y0, x1, y1] = b, h = axis === 'h', len = h ? x1 - x0 : y1 - y0, a0 = h ? y0 : x0, a1 = h ? y1 : x1, span = a1 - a0;
    const maxT = Math.max(2, Math.round((h ? H : W) * 0.012));
    const cov = (t) => (h ? darkSum(x0, t, x1, t + 1) : darkSum(t, y0, t + 1, y1)) / len;
    let run = 0;
    for (let t = a0 + Math.round(span * 0.12); t < a1 - Math.round(span * 0.12); t++) {
      if (cov(t) >= 0.93) { run++; continue; }
      if (run && run <= maxT) {
        // Un trait fin : de part et d'autre, ce n'est plus un aplat foncé
        const before = t - run - 3, after = t + 2;
        if (cov(before) < 0.5 && cov(after) < 0.5 && !inText(b, axis, t - run / 2)) { const m = t - Math.ceil(run / 2); return h ? [[x0, y0, x1, m], [x0, m + 1, x1, y1]] : [[x0, y0, m, y1], [m + 1, y0, x1, y1]]; }
      }
      run = 0;
    }
    return null;
  }
  // Découpe récursive le long des gouttières ; renvoie la liste des cases
  let slanted = false;
  function cut(b, depth, S, gap, out, M) {
    b = trim(b, S); if (!b) return;
    const area = (b[2] - b[0]) * (b[3] - b[1]), onMask = !!M; let framed = false;
    // Sur le masque, l'intérieur des cases est plein : on peut tolérer une bulle ou un cartouche qui chevauche la gouttière
    const tols = onMask ? (area > bigA ? [P.tol * 0.5, P.tol, P.tol * 2.5, 0.42] : [P.tol * 0.5, P.tol, 0.3]) : [P.tol * 0.5, P.tol];
    if (depth < 10) {
      for (const tf of tols) {
        if (noPaper && tf > P.tol * 0.6) break;
        if (onMask && tf > P.tol * 1.01 && !framed) { framed = true; const two = area > N * 0.12 && (splitStep(b, true) || splitStep(b, false)) || (area > minA * 3 && splitFrame(b, S, M !== mask)); if (two) { for (const s of two) cut(s, depth + 1, S, gap, out, M); return; } }
        for (const axis of ['h', 'v']) {
          const segs = split(b, axis, tf, S, gap).filter((s) => (s[2] - s[0]) * (s[3] - s[1]) >= minA * (tf > 0.25 ? 1.5 : 0.5));
          if (segs.length > 1) { for (const s of segs) cut(s, depth + 1, S, gap, out, M); return; }
          if (onMask && area > N * 0.12 && tf < P.tol * 1.01) {
            const two = splitSlant(b, axis, tf, M, gap);
            if (two) { slanted = true; for (const p of two) cut(b, depth + 1, integral(p.M), gap, out, p.M); return; }
          }
        }
      }
      if (onMask && !framed && area > minA * 3) { const two = splitFrame(b, S); if (two) { for (const s of two) cut(s, depth + 1, S, gap, out, M); return; } }
      if (onMask && M === mask && area > minA * 2.2) for (const axis of ['h', 'v']) {
        const two = splitLine(b, axis);
        if (two && two.every((s) => (s[2] - s[0]) * (s[3] - s[1]) >= minA)) { for (const s of two) cut(s, depth + 1, S, gap, out, M); return; }
      }
    }
    const w = b[2] - b[0], hh = b[3] - b[1];
    if (w < minW || hh < minH || w * hh < minA) return;
    out.push(b);
  }
  // Blocs séparés par le fond (fonctionne aussi quand les cases ne sont pas alignées en grille)
  const lab = new Int32Array(N); let nl = 0; const comps = [];
  for (let i = 0; i < N; i++) {
    if (!mask[i] || lab[i]) continue;
    nl++; let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0; qh = 0; qt = 0; q[qt++] = i; lab[i] = nl;
    while (qh < qt) {
      const k = q[qh++], x = k % W, y = (k - x) / W; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && mask[k - 1] && !lab[k - 1]) { lab[k - 1] = nl; q[qt++] = k - 1; }
      if (x < W - 1 && mask[k + 1] && !lab[k + 1]) { lab[k + 1] = nl; q[qt++] = k + 1; }
      if (y > 0 && mask[k - W] && !lab[k - W]) { lab[k - W] = nl; q[qt++] = k - W; }
      if (y < H - 1 && mask[k + W] && !lab[k + W]) { lab[k + W] = nl; q[qt++] = k + W; }
    }
    if (n >= minA * 0.6) comps.push([x0, y0, x1 + 1, y1 + 1]);
  }
  let boxes = [];
  for (const b of comps) { const out = []; cut(b, 0, sum, minGap, out, mask); if (out.length) boxes.push(...out); else if ((b[2] - b[0]) * (b[3] - b[1]) >= minA) boxes.push(b); }
  boxes = dedupe(boxes);
  const covered = (bs) => bs.reduce((s, b) => s + (b[2] - b[0]) * (b[3] - b[1]), 0) / N;
  // Repli : découpe directement sur l'encre, avec des gouttières un peu plus larges
  if (noPaper && boxes.length < 2) return [];
  if (boxes.length < 2 || covered(boxes) < P.cover) {
    const out = []; cut([0, 0, W, H], 0, inkSum, Math.max(3, Math.round(minGap * 1.6)), out);
    const alt = dedupe(out);
    if (alt.length >= 2 && covered(alt) >= P.cover) boxes = alt;
  }
  // Case « à fond perdu » (dessin jusqu'au bord de la page, sans cadre) : bande dessinée mais non couverte
  if (boxes.length) {
    const ys = []; for (const b of boxes) if ((b[2] - b[0]) * (b[3] - b[1]) >= N * 0.025) ys.push([b[1], b[3]]); ys.sort((p, q) => p[0] - q[0]);
    const bands = []; let cur = 0;
    for (const [t, bt] of ys) { if (t > cur) bands.push([cur, t]); cur = Math.max(cur, bt); }
    bands.push([cur, H]);
    for (const [t, bt] of bands) {
      if (bt - t < H * 0.1) continue;
      const dens = inkSum(0, t, W, bt) / (W * (bt - t));
      if (dens < 0.06) continue;
      const nb = trim([0, t, W, bt], inkSum);
      if (nb && (nb[2] - nb[0]) * (nb[3] - nb[1]) >= minA * 2) boxes.push(nb);
    }
    boxes = dedupe(boxes);
  }
  // Un tout petit morceau (fond blanc qui fuit, bout de décor) rejoint sa voisine, si elles forment ensemble un bloc net
  for (let again = boxes.length > 2; again;) {
    again = false;
    for (const b of boxes.slice().sort((p, q) => rArea(p) - rArea(q))) {
      if (rArea(b) > N * 0.022) break;
      let best = null; for (const o of boxes) { if (o === b) continue; const u = rUnion(o, b), ua = rArea(u), waste = 1 - (rArea(o) + rArea(b) - rInter(o, b)) / ua; if (waste > 0.42 || boxes.some((x) => x !== o && x !== b && rInter(x, u) > Math.min(rArea(x), ua) * 0.06)) continue; if (!best || waste < best.waste) best = { o, u, waste }; }
      if (best) { boxes = boxes.filter((x) => x !== b && x !== best.o); boxes.push(best.u); again = true; break; }
    }
  }
  if (boxes.length < 2 || boxes.length > 40 || covered(boxes) < P.cover) return [];
  // Tenue du découpage : part du contour des cases posée sur du papier ou sur un trait de cadre (les bords de la page ne comptent pas)
  { let ok = 0, all = 0; const near = (h, t, c) => { for (let z = -4; z < 5; z++) { const i = h ? (t + z) * W + c : c * W + t + z; if (i >= 0 && i < N && (outer[i] || (fmH && (h ? fmH.Z : fmV.Z)[i]))) return 1; } return 0; };
    for (const b of boxes) for (const h of [true, false]) for (const t of h ? [b[1], b[3]] : [b[0], b[2]]) { if (t < 5 || t > (h ? H : W) - 6) continue; for (let c = h ? b[0] : b[1]; c < (h ? b[2] : b[3]); c += 3) { all++; ok += near(h, t, c); } }
    boxes.hold = all ? ok / all : 1; }
  // Couverture, illustration : pas de texte, des bords qui ne tiennent pas ou presque rien de couvert ; la page reste entière
  if (bub.length < 2 && (boxes.hold < 0.7 || covered(boxes) < 0.45)) return [];
  boxes.slanted = slanted; return boxes;
}
// Une case contenue dans une autre disparaît
function dedupe(bs) {
  const area = (b) => (b[2] - b[0]) * (b[3] - b[1]);
  const inter = (p, q) => Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
  const s = bs.slice().sort((p, q) => area(q) - area(p)), out = [];
  for (const b of s) if (!out.some((o) => inter(o, b) > area(b) * 0.7)) out.push(b);
  return out;
}
// Ordre de lecture : bandes horizontales de haut en bas, puis colonnes (de droite à gauche en manga)
function readingOrder(bs, rtl, H) {
  if (bs.length <= 1) return bs;
  const tolY = H * 0.02;
  const byY = bs.slice().sort((p, q) => p[1] - q[1]);
  const rows = []; let cur = [byY[0]], bottom = byY[0][3];
  for (const b of byY.slice(1)) {
    if (b[1] >= bottom - tolY) { rows.push(cur); cur = [b]; bottom = b[3]; } else { cur.push(b); bottom = Math.max(bottom, b[3]); }
  }
  rows.push(cur);
  if (rows.length > 1) return rows.flatMap((r) => readingOrder(r, rtl, H));
  const tolX = (Math.max(...bs.map((b) => b[2])) - Math.min(...bs.map((b) => b[0]))) * 0.02;
  const byX = bs.slice().sort((p, q) => p[0] - q[0]);
  const cols = []; let cc = [byX[0]], right = byX[0][2];
  for (const b of byX.slice(1)) {
    if (b[0] >= right - tolX) { cols.push(cc); cc = [b]; right = b[2]; } else { cc.push(b); right = Math.max(right, b[2]); }
  }
  cols.push(cc);
  if (cols.length > 1) { if (rtl) cols.reverse(); return cols.flatMap((c) => readingOrder(c, rtl, H)); }
  // Imbriqué : haut d'abord, puis le côté de lecture
  return bs.slice().sort((p, q) => (Math.abs(p[1] - q[1]) > tolY ? p[1] - q[1] : rtl ? q[0] - p[0] : p[0] - q[0]));
}
/* ---------- Les étapes de lecture ----------
   Une étape = ce que l'écran montre d'un coup. D'ordinaire une case entière ; quand une bulle est posée entre deux cases,
   les deux cases ensemble ; et si les lettres restent trop petites à l'écran, un gros plan sur les bulles juste après. */
const rArea = (b) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const rInter = (p, q) => Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
const rUnion = (p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])];
const rGap = (p, q) => Math.hypot(Math.max(0, q[0] - p[2], p[0] - q[2]), Math.max(0, q[1] - p[3], p[1] - q[3]));
// Une double page faite de deux pages distinctes se lit une page après l'autre
function orderCells(bs, rtl, cw, ch) {
  if (cw > ch * 1.15 && bs.length > 1) {
    const mid = cw / 2, cross = bs.some((b) => b[0] < mid - cw * 0.02 && b[2] > mid + cw * 0.02);
    if (!cross) {
      const l = bs.filter((b) => (b[0] + b[2]) / 2 < mid), r = bs.filter((b) => (b[0] + b[2]) / 2 >= mid);
      const gap = Math.min(...r.map((b) => b[0])) - Math.max(...l.map((b) => b[2]));
      const inner = (g) => { let m = Infinity; for (const p of g) for (const q of g) if (p !== q && q[0] >= p[2] - 2 && Math.min(p[3], q[3]) > Math.max(p[1], q[1])) m = Math.min(m, q[0] - p[2]); return m; };
      if (l.length && r.length && gap > Math.max(cw * 0.012, 1.6 * Math.min(inner(l), inner(r), cw))) return (rtl ? [r, l] : [l, r]).flatMap((g) => readingOrder(g, rtl, ch));
    }
  }
  return readingOrder(bs, rtl, ch);
}
function flatten(det, rtl, cw, ch, view) {
  const bub = det.bub || [], page = [0, 0, cw, ch], PA = cw > ch * 1.15 ? cw * ch / 2 : cw * ch;
  let cells = (det.boxes || []).slice();
  if (cells.length > 1) cells = cells.concat(lostCells(cells, bub, cw, ch));
  if (cells.length < 2) return closeUps([{ b: page, i: 0, j: 0 }], bub, det, rtl, cw, ch, view, 1);
  if (det.slanted) { // gouttières penchées : les cadres se chevauchent un peu, on range d'après le cœur de chaque case
    const core = new Map(cells.map((b) => { const w = (b[2] - b[0]) * 0.13, h = (b[3] - b[1]) * 0.13; return [[b[0] + w, b[1] + h, b[2] - w, b[3] - h], b]; }));
    cells = orderCells([...core.keys()], rtl, cw, ch).map((c) => core.get(c));
  } else cells = orderCells(cells, rtl, cw, ch);
  const n = cells.length, frame = cells.map((b) => b.slice()), link = new Map(); // link : "i,j" -> les bulles à cheval sur i et j
  for (const o of bub) {
    const A = rArea(o.b), T = Math.max(1, rArea(o.t));
    const sh = cells.map((c, i) => ({ i, v: Math.max(rInter(c, o.b) / A, rInter(c, o.t) / T), t: rInter(c, o.t) / T, a: rInter(c, o.b) / A })).filter((x) => x.v > 0).sort((p, q) => q.v - p.v);
    if (!sh.length) { // bulle posée hors des cases : avec la plus proche
      let best = -1, bd = Infinity; cells.forEach((c, i) => { const g = rGap(c, o.b); if (g < bd) { bd = g; best = i; } });
      if (bd < ch * 0.06) frame[best] = rUnion(frame[best], o.b); continue;
    }
    const s2 = sh[1];
    if (s2 && (s2.a >= 0.17 || s2.t >= 0.1) && rInter(cells[sh[0].i], cells[s2.i]) < Math.min(rArea(cells[sh[0].i]), rArea(cells[s2.i])) * 0.5) {
      const i = Math.min(sh[0].i, s2.i), j = Math.max(sh[0].i, s2.i), k = i + ',' + j; link.set(k, link.has(k) ? rUnion(link.get(k), o.b) : o.b.slice());
    } else frame[sh[0].i] = rUnion(frame[sh[0].i], o.b); // elle dépasse un peu : le cadre s'ouvre pour la montrer en entier
  }
  const steps = [], fits = (b, c) => rArea(b) <= PA * 0.64 && c <= 4;
  // Bulle entre deux cases qui ne se suivent pas dans la lecture : la première est montrée avec sa voisine
  const far = new Map(); for (const [k, b] of link) { const [i, j] = k.split(',').map(Number); if (j > i + 1) { const u = rUnion(rUnion(frame[i], frame[j]), b); if (!far.has(i)) far.set(i, fits(u, 2) ? u : rUnion(frame[i], b)); } }
  for (let i = 0; i < n;) {
    let j = i, b = far.get(i) || frame[i];
    while (j + 1 < n && link.has(j + ',' + (j + 1))) { const u = rUnion(rUnion(b, far.get(j + 1) || frame[j + 1]), link.get(j + ',' + (j + 1))); if (!fits(u, j + 2 - i)) break; b = u; j++; }
    steps.push({ b, i, j });
    // la case suivante tient encore à celle-ci par une bulle, mais tout ne tiendrait pas à l'écran : on repart de la dernière case
    if (j + 1 < n && link.has(j + ',' + (j + 1))) {
      const u = rUnion(rUnion(frame[j], frame[j + 1]), link.get(j + ',' + (j + 1)));
      if (j > i && fits(u, 2)) { i = j; continue; }
      const lb = link.get(j + ',' + (j + 1)); steps[steps.length - 1].b = rUnion(b, lb); frame[j + 1] = rUnion(frame[j + 1], lb);
    }
    i = j + 1;
  }
  // Une étape déjà entièrement visible dans la précédente (ou la suivante) ne se répète pas
  for (let k = steps.length - 1; k >= 0; k--) { const s = steps[k]; if ([steps[k - 1], steps[k + 1]].some((o) => o && rInter(o.b, s.b) > rArea(s.b) * 0.93)) { const o = [steps[k - 1], steps[k + 1]].find((x) => x && rInter(x.b, s.b) > rArea(s.b) * 0.93); o.b = rUnion(o.b, s.b); o.i = Math.min(o.i, s.i); o.j = Math.max(o.j, s.j); steps.splice(k, 1); } }
  return closeUps(steps, bub, det, rtl, cw, ch, view, n);
}
// Du texte loin de toute case trouvée (dessin sans cadre) : la place libre autour devient une case
function lostCells(cells, bub, cw, ch) {
  const lost = bub.filter((o) => !cells.some((c) => rInter(c, o.b) > rArea(o.b) * 0.25) && Math.min(...cells.map((c) => rGap(c, o.b))) > 0 && o.t[2] - o.t[0] > o.h * 3), out = [];
  for (const o of lost) {
    if (out.some((c) => rInter(c, o.b) > rArea(o.b) * 0.6)) continue;
    const b = o.b.slice(), all = cells.concat(out);
    for (const [k, lim, d] of [[0, 0, -1], [2, cw, 1], [1, 0, -1], [3, ch, 1]]) { // on pousse chaque bord jusqu'à la première case
      let v = lim; for (const c of all) { const t = b.slice(); t[k] = lim; if (rInter(c, t) > 0) v = d < 0 ? Math.max(v, c[k + 2]) : Math.min(v, c[k - 2]); } b[k] = d < 0 ? Math.min(b[k], v) : Math.max(b[k], v);
    }
    if (rArea(b) > cw * ch * 0.02 && b[3] - b[1] > ch * 0.05) out.push(b);
  }
  return out;
}
// Lettres trop petites à l'écran : après la case entière, un ou plusieurs gros plans qui couvrent toutes ses bulles
/* Grossissement maximum : 4 fois la page entière, le double pour une double page. */
function maxScale(cw, ch, w, h) { return Math.min(w / cw, h / ch) * (cw > ch * 1.1 ? 8 : 4); }
function closeUps(steps, bub, det, rtl, cw, ch, view, n) {
  const pad = cw * 0.008, out = [];
  const rect = (b, o) => { const x = Math.max(0, b[0] - pad), y = Math.max(0, b[1] - pad); return { x, y, w: Math.min(cw, b[2] + pad) - x, h: Math.min(ch, b[3] + pad) - y, ...o }; };
  for (const s of steps) {
    const r = rect(s.b, { c: s.i + 1, c2: s.j + 1, n }); out.push(r);
    if (!view || !det.gh || !view.min) continue;
    const m = view.m || 0, top = maxScale(cw, ch, view.w - 2 * m, view.h - 2 * m), sc = Math.min((view.w - 2 * m) / r.w, (view.h - 2 * m) / r.h, top), mine = bub.filter((o) => rInter(s.b, o.b) > rArea(o.b) * 0.6);
    if (!mine.length || det.gh * sc >= view.min) continue;
    const tiny = det.gh * sc < 4.5, sc2 = Math.min(view.good / det.gh, sc * (tiny ? 4 : 3), top); if (sc2 < sc * 1.3) continue;
    const ww = Math.min(r.w, (view.w - 2 * m) / sc2), wh = Math.min(r.h, (view.h - 2 * m) / sc2);
    let cur = null; const wins = [];
    for (const b of readingOrder(mine.map((o) => o.b), rtl, ch)) { const u = cur && rUnion(cur, b); if (u && u[2] - u[0] <= ww && u[3] - u[1] <= wh) wins[wins.length - 1] = cur = u; else wins.push(cur = b); }
    if (wins.length > (tiny ? 12 : 5)) continue;
    const from = out.length;
    for (const b of wins) { // la fenêtre est remplie autour des bulles, sans sortir de la case
      if (out.slice(from).some((o) => b[0] >= o.x && b[1] >= o.y && b[2] <= o.x + o.w && b[3] <= o.y + o.h)) continue; // déjà lisible dans une vue précédente
      const w = Math.max(ww, b[2] - b[0]), h = Math.max(wh, b[3] - b[1]);
      const x = Math.min(Math.max(r.x, (b[0] + b[2]) / 2 - w / 2), Math.max(r.x, r.x + r.w - w)), y = Math.min(Math.max(r.y, (b[1] + b[3]) / 2 - h / 2), Math.max(r.y, r.y + r.h - h));
      out.push({ x, y, w: Math.min(w, r.w), h: Math.min(h, r.h), c: s.i + 1, c2: s.j + 1, n, zoom: true });
    }
  }
  return out;
}

/* Case par Case — book.js : mode Texte.
   Le texte d'un PDF est extrait (pdf.js), remis en paragraphes et en titres, puis affiché en grand,
   page d'écran par page d'écran (comme dans Apple Books). Les images du PDF sont glissées entre les paragraphes. */
'use strict';

const BOOK_V = 2; // version du format mis en cache
/* ---------- Extraction d'une page ---------- */
async function extractPage(pdf, i) {
  const page = await pdf.getPage(i + 1);
  const vp = page.getViewport({ scale: 1 });
  const W = vp.width, H = vp.height;
  const tc = await page.getTextContent();
  // Lignes : morceaux de texte à la même hauteur
  const lines = [];
  let cur = null;
  for (const it of tc.items) {
    if (!it.str && !it.hasEOL) continue;
    const tr = it.transform, fs = Math.hypot(tr[2], tr[3]) || it.height || 10;
    const x = tr[4], y = H - tr[5];
    if (!cur || Math.abs(y - cur.y) > fs * 0.55 || x < cur.x1 - fs * 6) {
      if (cur && cur.text.trim()) lines.push(cur);
      cur = { text: '', x0: x, x1: x, y, fs };
    }
    if (it.str) {
      const gap = x - cur.x1;
      if (cur.text && gap > fs * 0.18 && !/\s$/.test(cur.text) && !/^\s/.test(it.str)) cur.text += ' ';
      cur.text += it.str;
      cur.x1 = Math.max(cur.x1, x + (it.width || it.str.length * fs * 0.5));
      cur.fs = Math.max(cur.fs, fs);
    }
    if (it.hasEOL) { if (cur.text.trim()) lines.push(cur); cur = null; }
  }
  if (cur && cur.text.trim()) lines.push(cur);
  // Numéros de page et en-têtes courants en haut ou en bas de page
  const body = lines.filter((l) => !((l.y < H * 0.07 || l.y > H * 0.94) && (/^\s*(p\.|page)?\s*\d{1,4}(\s*\/\s*\d{1,4})?\s*$/i.test(l.text) || l.text.trim().length < 3)));
  const blocks = [];
  if (body.length) {
    const sizes = body.flatMap((l) => Array(Math.min(20, Math.ceil(l.text.length / 20))).fill(l.fs)).sort((a, b) => a - b);
    const bfs = sizes[sizes.length >> 1] || 10;
    const xs = body.map((l) => l.x0).sort((a, b) => a - b), xe = body.map((l) => l.x1).sort((a, b) => a - b);
    const left = xs[Math.floor(xs.length * 0.1)], right = xe[Math.floor(xe.length * 0.9)], colW = Math.max(50, right - left);
    const dys = []; for (let k = 1; k < body.length; k++) { const d = body[k].y - body[k - 1].y; if (d > 0 && d < bfs * 3) dys.push(d); }
    dys.sort((a, b) => a - b);
    const lh = dys[dys.length >> 1] || bfs * 1.3;
    let para = null, prev = null;
    const flush = () => { if (para && para.text.trim()) blocks.push(para); para = null; };
    for (const l of body) {
      const t = l.text.replace(/\s+/g, ' ').trim();
      const head = l.fs > bfs * 1.22 && t.length < 140;
      if (head) {
        if (para && para.t === 'h' && prev && Math.abs(prev.fs - l.fs) < 1 && l.y - prev.y < l.fs * 2) { para.text += ' ' + t; prev = l; continue; }
        flush(); para = { t: 'h', text: t, y: l.y, lv: l.fs > bfs * 1.6 ? 1 : 2 }; prev = l; continue;
      }
      let brk = !para || para.t === 'h';
      if (!brk && prev) {
        const gap = l.y - prev.y;
        const ended = /[.!?:…»"”)]$/.test(prev.text.trim());
        if (gap > lh * 1.55 || gap < -bfs) brk = true;                                     // blanc entre deux paragraphes (ou nouvelle colonne)
        else if (l.x0 > left + bfs * 1.1 && l.x0 < left + colW * 0.3 && ended) brk = true;  // retrait de première ligne
        else if (prev.x1 < right - colW * 0.2 && ended) brk = true;                         // ligne précédente courte
      }
      if (brk) { flush(); para = { t: 'p', text: t, y: l.y }; }
      else if (/[A-Za-zÀ-ÿ]-$/.test(para.text) && /^[a-zà-ÿ]/.test(t)) para.text = para.text.slice(0, -1) + t; // mot coupé en fin de ligne
      else para.text += ' ' + t;
      prev = l;
    }
    flush();
  }
  // Images : leur place sur la page, d'après les instructions de dessin du PDF
  const imgs = [];
  try {
    const ops = await page.getOperatorList(), O = pdfjsLib.OPS;
    let m = [1, 0, 0, 1, 0, 0]; const stack = [];
    const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
    for (let k = 0; k < ops.fnArray.length; k++) {
      const fn = ops.fnArray[k], args = ops.argsArray[k];
      if (fn === O.save) stack.push(m);
      else if (fn === O.restore) m = stack.pop() || [1, 0, 0, 1, 0, 0];
      else if (fn === O.transform) m = mul(m, args);
      else if (fn === O.paintFormXObjectBegin) { stack.push(m); if (args && args[0]) m = mul(m, args[0]); }
      else if (fn === O.paintFormXObjectEnd) m = stack.pop() || [1, 0, 0, 1, 0, 0];
      else if (fn === O.paintImageXObject || fn === O.paintInlineImageXObject || fn === O.paintImageXObjectRepeat) {
        const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]]);
        const x0 = Math.max(0, Math.min(...pts.map((p) => p[0]))), x1 = Math.min(W, Math.max(...pts.map((p) => p[0])));
        const y0 = Math.max(0, H - Math.max(...pts.map((p) => p[1]))), y1 = Math.min(H, H - Math.min(...pts.map((p) => p[1])));
        if (x1 - x0 > W * 0.12 && y1 - y0 > H * 0.06) imgs.push({ x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H });
      }
    }
  } catch (e) {}
  // Une image qui couvre toute la page derrière du texte, c'est un fond : on l'ignore
  const chars = blocks.reduce((n, b) => n + b.text.length, 0);
  let pics = imgs.filter((r) => !(r.w * r.h > 0.85 && chars > 200));
  pics = pics.filter((r, k) => !pics.some((o, j) => j !== k && o.w * o.h > r.w * r.h && r.x >= o.x - 0.01 && r.y >= o.y - 0.01 && r.x + r.w <= o.x + o.w + 0.01 && r.y + r.h <= o.y + o.h + 0.01));
  // Page sans texte du tout (scan, illustration pleine page) : toute la page en image
  if (!chars && !pics.length && (await page.getOperatorList().then((o) => o.fnArray.length > 4).catch(() => false))) pics = [{ x: 0, y: 0, w: 1, h: 1 }];
  for (const r of pics) {
    const at = blocks.findIndex((b) => b.y / H > r.y + r.h * 0.5);
    const fig = { t: 'img', r: [r.x, r.y, r.w, r.h], ar: (r.w * W) / (r.h * H) };
    if (at < 0) blocks.push(fig); else blocks.splice(at, 0, fig);
  }
  try { page.cleanup(); } catch (e) {}
  return { blocks: blocks.map((b) => (b.t === 'img' ? b : { t: b.t, text: b.text, lv: b.lv })), chars };
}

/* ---------- Le livre (toutes les pages), mis en cache sur l'appareil ---------- */
const BOOKS = new Map();
async function loadBook(t, pdf, onPage) {
  let bk = BOOKS.get(t.id);
  if (!bk) {
    bk = { v: BOOK_V, pages: [] }; BOOKS.set(t.id, bk);
    try { const c = await idbGet('books', t.id); if (c && c.v === BOOK_V && c.pages.length === pdf.numPages && !bk.pages.length) { bk.pages = c.pages; bk.saved = true; } } catch (e) {}
  }
  bk.stop = false;
  for (let i = bk.pages.length; i < pdf.numPages; i++) {
    if (bk.stop) return bk;
    bk.pages[i] = await extractPage(pdf, i);
    if (onPage) onPage(i);
  }
  if (!bk.saved) { bk.saved = true; idbPut('books', t.id, { v: BOOK_V, pages: bk.pages }).catch(() => {}); }
  return bk;
}
const hasText = (bk, upto) => bk.pages.slice(0, upto).reduce((n, p) => n + (p ? p.chars : 0), 0) > 120;

/* ---------- Vue en pages d'écran ---------- */
const TV = { el: null, cols: null, page: 0, count: 1, bk: null, tome: null, pdf: null, rendered: 0, figTok: 0 };
function textView() {
  if (!TV.el) {
    TV.el = document.createElement('div'); TV.el.id = 'textview';
    TV.el.innerHTML = '<div class="tv-frame"><div class="tv-cols" lang="fr"></div></div>';
    $('#stage').appendChild(TV.el);
    TV.cols = $('.tv-cols', TV.el);
  }
  return TV.el;
}
function blockHTML(b, p, k) {
  if (b.t === 'h') return '<h' + (b.lv === 1 ? 2 : 3) + '>' + esc(b.text) + '</h' + (b.lv === 1 ? 2 : 3) + '>';
  if (b.t === 'img') return '<figure data-p="' + p + '" data-k="' + k + '" style="aspect-ratio:' + b.ar.toFixed(3) + '"></figure>';
  return '<p>' + esc(b.text) + '</p>';
}
function appendPages(from, to) {
  let h = '';
  for (let i = from; i < to; i++) {
    const pg = TV.bk.pages[i]; if (!pg) break;
    h += '<span class="pgm" data-p="' + i + '"></span>' + pg.blocks.map((b, k) => blockHTML(b, i, k)).join('');
    TV.rendered = i + 1;
  }
  if (h) TV.cols.insertAdjacentHTML('beforeend', h);
}
function tvMetrics() {
  const fr = $('.tv-frame', TV.el);
  const w = fr.clientWidth, h = fr.clientHeight, gap = Math.round(Math.max(40, w * 0.08));
  return { w, h, gap, step: w + gap };
}
function tvLayout() {
  const root = document.documentElement.style;
  root.setProperty('--tv-size', SET.textSize + 'px');
  TV.el.classList.toggle('sans', SET.textFont === 'sans');
  TV.el.classList.toggle('justify', !!SET.textJustify);
  const { w, h, gap } = tvMetrics();
  Object.assign(TV.cols.style, { width: w + 'px', height: h + 'px', columnWidth: w + 'px', columnGap: gap + 'px' });
  TV.count = Math.max(1, Math.round((TV.cols.scrollWidth + gap) / (w + gap)));
}
function tvColumnOf(el) {
  const { step } = tvMetrics(), base = TV.cols.getBoundingClientRect().left;
  return Math.max(0, Math.floor((el.getBoundingClientRect().left - base + 2) / step));
}
function tvPdfPage() {
  let p = 0;
  for (const m of $$('.pgm', TV.cols)) { if (tvColumnOf(m) <= TV.page) p = +m.dataset.p; else break; }
  return p;
}
function tvShow(anim, dir) {
  const { step } = tvMetrics();
  TV.page = Math.max(0, Math.min(TV.count - 1, TV.page));
  TV.cols.style.transition = anim && SET.anim ? 'transform .42s cubic-bezier(.32,.72,0,1)' : 'none';
  TV.cols.style.transform = 'translateX(' + (-TV.page * step) + 'px)';
  fillFigures();
  const p = tvPdfPage();
  if (S.tome && S.src) setPos(S.tome.id, p, S.src.numPages);
  S.page = p;
  updateReaderUI();
  // Charge la suite du livre avant d'en arriver au bout
  if (TV.page > TV.count - 4 && TV.rendered < TV.bk.pages.length) { appendPages(TV.rendered, Math.min(TV.bk.pages.length, TV.rendered + 20)); tvLayout(); }
}
async function fillFigures() {
  const tok = ++TV.figTok, { step } = tvMetrics(), frame = TV.cols.parentNode.getBoundingClientRect().left;
  for (const f of $$('figure:not(.done)', TV.cols)) {
    // Seulement les images de l'écran affiché et de ses voisins
    const at = Math.floor((f.getBoundingClientRect().left - frame + 2) / step);
    if (at < -1 || at > 2) continue;
    f.classList.add('done');
    try {
      const p = +f.dataset.p, b = TV.bk.pages[p].blocks[+f.dataset.k];
      const page = await TV.pdf.getPage(p + 1);
      const want = Math.min(1600, (f.clientWidth || 360) * (window.devicePixelRatio || 1) / b.r[2]);
      const cv = await renderPdfPage(page, want);
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(cv.width * b.r[2])); out.height = Math.max(1, Math.round(cv.height * b.r[3]));
      out.getContext('2d').drawImage(cv, cv.width * b.r[0], cv.height * b.r[1], out.width, out.height, 0, 0, out.width, out.height);
      cv.width = cv.height = 1;
      if (!f.isConnected) return;
      f.appendChild(out);
    } catch (e) { f.classList.remove('done'); }
    if (tok !== TV.figTok) return;
  }
}
async function openText(t, src, page) {
  const pdf = src.pdf; if (!pdf) return false;
  textView(); TV.el.hidden = false; readerEl.classList.add('text-mode');
  TV.cols.innerHTML = ''; TV.rendered = 0; TV.page = 0; TV.tome = t; TV.pdf = pdf;
  const tok = S.token;
  setRLoad('Mise en page du texte');
  let shown = false;
  const target = Math.max(0, page || 0);
  const show = () => {
    if (shown || tok !== S.token) return;
    shown = true; setRLoad(null);
    appendPages(0, Math.min(TV.bk.pages.length, Math.max(target + 6, 12)));
    tvLayout();
    const m = $('.pgm[data-p="' + target + '"]', TV.cols);
    TV.page = m ? tvColumnOf(m) : 0;
    tvShow(false);
  };
  const p = loadBook(t, pdf, (i) => {
    if (tok !== S.token) { const b = BOOKS.get(t.id); if (b) b.stop = true; return; }
    if (!shown && i >= target + 5) show();
    else if (shown && (i + 1) % 10 === 0 && TV.rendered < i + 1 && TV.page > TV.count - 6) { appendPages(TV.rendered, i + 1); tvLayout(); updateReaderUI(); }
  });
  TV.bk = BOOKS.get(t.id);
  if (TV.bk.pages.length > target + 5) show();
  const bk = await p.catch(() => null);
  if (tok !== S.token) return true;
  if (bk) TV.bk = bk;
  if (!hasText(TV.bk, TV.bk.pages.length)) {
    setRLoad(null); closeText(); toast('Ce PDF n’a pas de texte à mettre en page (pages scannées) : lecture en mode page.'); return false;
  }
  if (!shown) show();
  else if (TV.rendered < TV.bk.pages.length && TV.page > TV.count - 8) { appendPages(TV.rendered, TV.bk.pages.length); tvLayout(); updateReaderUI(); }
  return true;
}
function closeText() {
  if (!TV.el) return;
  TV.el.hidden = true; readerEl.classList.remove('text-mode'); TV.cols.innerHTML = ''; TV.bk = null; TV.pdf = null;
}
function textNext() {
  if (TV.page < TV.count - 1) { TV.page++; tvShow(true, 1); return true; }
  if (TV.rendered < TV.bk.pages.length) { appendPages(TV.rendered, Math.min(TV.bk.pages.length, TV.rendered + 20)); tvLayout(); if (TV.page < TV.count - 1) { TV.page++; tvShow(true, 1); return true; } }
  return false;
}
function textPrev() { if (TV.page > 0) { TV.page--; tvShow(true, -1); return true; } return false; }
function textGoPdfPage(p) {
  if (p >= TV.rendered) { appendPages(TV.rendered, Math.min(TV.bk.pages.length, p + 6)); tvLayout(); }
  const m = $('.pgm[data-p="' + p + '"]', TV.cols); if (!m) return;
  TV.page = tvColumnOf(m); tvShow(false);
}
function textRelayout() {
  if (!TV.el || TV.el.hidden || !TV.bk) return;
  const p = tvPdfPage();
  $$('figure', TV.cols).forEach((f) => { f.classList.remove('done'); f.innerHTML = ''; });
  tvLayout();
  const m = $('.pgm[data-p="' + p + '"]', TV.cols); TV.page = m ? tvColumnOf(m) : 0; tvShow(false);
}
function setTextSize(px) { setSet('textSize', Math.max(14, Math.min(34, Math.round(px)))); textRelayout(); }

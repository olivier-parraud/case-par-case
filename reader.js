/* SuGoy — reader.js : le lecteur (case par case ou page entière), plein écran, gestes. */
'use strict';

const stage = $('#stage'), flip = $('#flip'), layer = $('#layer'), hole = $('#hole'), readerEl = $('#reader');
const S = { tome: null, series: null, src: null, page: 0, panel: 0, cur: null, mode: SET.mode === 'page' ? 'page' : 'panel',
  rtl: false, cache: new Map(), token: 0, cvEl: $('#blank'), immersive: false };
const CACHE_MAX = MOBILE ? 3 : 5;
function targetWidth() {
  const dpr = window.devicePixelRatio || 1, m = Math.max(innerWidth, innerHeight) * dpr;
  const w = MOBILE ? Math.min(1800, Math.max(1000, m)) : Math.min(2600, Math.max(1400, m * 1.2));
  return Math.round(w * Math.sqrt(QK()));
}
function freeCanvas(cv) { if (cv && cv !== S.cvEl) { cv.width = 1; cv.height = 1; } }
function getPage(i) {
  if (S.cache.has(i)) { const v = S.cache.get(i); S.cache.delete(i); S.cache.set(i, v); return v; }
  const src = S.src;
  const p = (async () => { const cv = await src.render(i, targetWidth()); const det = await detectAsync(cv); if (i === 0 && det.bub.length < 3) det.boxes = []; /* la couverture reste entière */ return { cv, det, list: null }; })();
  S.cache.set(i, p);
  p.catch(() => S.cache.delete(i));
  while (S.cache.size > CACHE_MAX) {
    const [k0, old] = S.cache.entries().next().value;
    S.cache.delete(k0); old.then((pg) => freeCanvas(pg.cv)).catch(() => {});
  }
  return p;
}
let loadTimer = 0;
function setRLoad(msg) {
  clearTimeout(loadTimer);
  const el = $('#rload');
  if (!msg) { el.hidden = true; return; }
  loadTimer = setTimeout(() => { $('span:last-child', el).textContent = msg; el.hidden = false; }, el.hidden ? 160 : 0);
}
// La place à l'écran, et la taille en dessous de laquelle des lettres ne se lisent plus (en points)
const stageM = (vw) => Math.min(14, vw * 0.025);
const readView = () => ({ w: stage.clientWidth, h: stage.clientHeight, m: stageM(stage.clientWidth), min: SET.closeup ? 7 : 0, good: 9.4 });
// Barres affichées : la case se cale entre elles, rien n'est caché dessous
function barInsets(vh) {
  if (S.mode !== 'panel' || S.immersive || readerEl.classList.contains('bare')) return { t: 0, b: 0 };
  const t = $('#rtop').offsetHeight, b = $('#rbot').offsetHeight; return { t: Math.min(t, vh * 0.16), b: Math.min(b, vh * 0.26) };
}
function relist(keep) { // même page, étapes refaites (écran tourné, sens changé) : on reste sur la même case
  const pg = S.cur; if (!pg) return; const c = keep && pg.list && pg.list[S.panel] ? pg.list[S.panel].c : 1;
  pg.list = flatten(pg.det, S.rtl, pg.cv.width, pg.cv.height, readView()); S.panel = Math.max(0, pg.list.findIndex((r) => r.c <= c && r.c2 >= c));
}
let vwas = '';
addEventListener('resize', () => { if (typeof VIEW === 'undefined' || VIEW !== 'read' || !S.cur || S.mode === 'text') return; const k = stage.clientWidth + 'x' + stage.clientHeight; if (k === vwas) return; vwas = k; relist(true); show(false); paintPageMini(false); });
// Un gros CBR arrive pendant qu'on lit : si on attend une page, on voit où il en est ; à la fin, le vrai nombre de pages s'affiche
function arriving(p, src) {
  if (S.src !== src) return;
  const el = $('#rload'); if (!el.hidden && p < 1) $('span:last-child', el).textContent = 'Le tome arrive, ' + Math.round(p * 100) + ' %';
  if (p < 1 || !S.cur) return;
  if (src.order) { const k = src.order(S.page); S.cache.clear(); if (k >= 0) S.page = k; }
  if (S.tome) setPos(S.tome.id, S.page, src.numPages); updateReaderUI();
}
async function goPage(i, at, dir) {
  if (!S.src) return;
  i = Math.max(0, Math.min(S.src.numPages - 1, i));
  const tok = ++S.token;
  setRLoad('Page ' + (i + 1));
  let pg;
  try { pg = await getPage(i); }
  catch (e) { if (tok === S.token) { setRLoad(null); toast("Impossible d'afficher la page " + (i + 1) + '.'); } return; }
  if (tok !== S.token) return;
  setRLoad(null);
  pg.list = flatten(pg.det, S.rtl, pg.cv.width, pg.cv.height, readView());
  S.page = i; S.cur = pg;
  S.panel = at === 'last' ? pg.list.length - 1 : 0;
  if (S.cvEl !== pg.cv) {
    pg.cv.style.width = pg.cv.width + 'px'; pg.cv.style.height = pg.cv.height + 'px';
    layer.replaceChild(pg.cv, S.cvEl); S.cvEl = pg.cv;
  }
  show(false);
  // Changement de page : la nouvelle glisse doucement depuis le côté où l'on va
  if (flip.animate && SET.anim) {
    const dx = dir ? (dir > 0 ? 1 : -1) * (S.rtl ? -1 : 1) * 36 : 0;
    flip.animate([{ opacity: 0, transform: 'translateX(' + dx + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  paintPageMini(true);
  if (S.tome) setPos(S.tome.id, i, S.src.numPages);
  setTimeout(() => { if (S.src && tok === S.token && i + 1 < S.src.numPages) getPage(i + 1).catch(() => {}); }, 80);
}
function show(anim) {
  const pg = S.cur; if (!pg) return;
  const full = { x: 0, y: 0, w: pg.cv.width, h: pg.cv.height };
  const r = S.mode === 'page' ? full : (pg.list[S.panel] || full);
  const vw = stage.clientWidth, m = stageM(vw), bar = barInsets(stage.clientHeight), vh = stage.clientHeight - bar.t - bar.b;
  const s = Math.min((vw - 2 * m) / r.w, (vh - 2 * m) / r.h, maxScale(full.w, full.h, vw - 2 * m, vh - 2 * m));
  const tx = vw / 2 - (r.x + r.w / 2) * s, ty = bar.t + vh / 2 - (r.y + r.h / 2) * s;
  hideSharp(); scheduleSharp(r, s, anim);
  const tr = anim ? '' : 'none';
  layer.style.transition = tr; hole.style.transition = tr;
  layer.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  S.view = { tx, ty, s };
  Object.assign(hole.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  if (!anim) { void layer.offsetWidth; layer.style.transition = ''; hole.style.transition = ''; }
  readerEl.classList.toggle('page-mode', S.mode === 'page' || pg.list.length < 2);
  updateReaderUI();
  paintPageMini(false);
  placeSides();
}
let sharpEl = $('#sharp'), sharpTimer = 0, sharpTok = 0;
function hideSharp() { clearTimeout(sharpTimer); sharpTok++; sharpEl.classList.remove('on'); if (S.src && S.src.cancelRegion) S.src.cancelRegion(); }
function scheduleSharp(r, s, anim) {
  if (!S.src || !S.src.renderRegion || !S.cur || SET.quality === 'eco') return;
  const tok = sharpTok, pg = S.cur, page = S.page, src = S.src;
  sharpTimer = setTimeout(async () => {
    const k = s * (window.devicePixelRatio || 1);
    if (k <= 1.1) return;
    let cv;
    try { cv = await src.renderRegion(page, r, pg.cv._sc, k); } catch (e) { return; }
    if (tok !== sharpTok || S.cur !== pg) { cv.width = cv.height = 1; return; }
    cv.id = 'sharp';
    Object.assign(cv.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    const old = sharpEl; layer.replaceChild(cv, sharpEl); sharpEl = cv; old.width = old.height = 1;
    requestAnimationFrame(() => { if (tok === sharpTok) cv.classList.add('on'); });
  }, anim ? 480 : 40);
}

/* Aperçu de la page (tablette) : où se trouve la case en cours */
const mini = $('#mini'), miniCv = $('canvas', mini), miniBox = $('i', mini);
function paintPageMini(redraw) {
  const pg = S.cur; if (!pg || innerWidth < 700) return;
  if (redraw) {
    const w = 184, h = Math.round(pg.cv.height * w / pg.cv.width);
    miniCv.width = w; miniCv.height = h;
    const g = miniCv.getContext('2d'); g.imageSmoothingQuality = 'medium'; g.drawImage(pg.cv, 0, 0, w, h);
  }
  const r = pg.list[S.panel] || { x: 0, y: 0, w: pg.cv.width, h: pg.cv.height };
  const k = 100 / pg.cv.width, kh = 100 / pg.cv.height;
  Object.assign(miniBox.style, { left: (r.x * k) + '%', top: (r.y * kh) + '%', width: (r.w * k) + '%', height: (r.h * kh) + '%' });
  // L'aperçu s'efface quand la case passe dessous : il ne doit jamais cacher un dessin ou une bulle
  const v = S.view; if (v) mini.classList.toggle('over', v.tx + (r.x + r.w) * v.s > mini.offsetLeft - 6 && v.ty + (r.y + r.h) * v.s > mini.offsetTop - 6 && v.ty + r.y * v.s < mini.offsetTop + mini.offsetHeight + 6);
}

function updateReaderUI() {
  const text = S.mode === 'text' && TV.bk;
  const n = text ? TV.count : S.src ? S.src.numPages : 1, k = S.cur ? S.cur.list.length : 1, st = S.cur && S.cur.list[S.panel], cur = text ? TV.page : S.page;
  $('#pos').textContent = 'Page ' + (cur + 1) + ' / ' + (!text && S.src && S.src.growing ? '…' : n);
  $('#count').textContent = text ? Math.round(100 * (cur + 1) / n) + ' %' : S.mode === 'page' || k < 2 || !st || !st.n ? plural(st && st.n || k, 'case') : (st.c2 > st.c ? 'Cases ' + st.c + (st.c2 > st.c + 1 ? ' à ' : ' et ') + st.c2 : 'Case ' + st.c) + ' / ' + st.n;
  const rtl = S.rtl && !text;
  const sl = $('#slider'); sl.max = n; sl.value = cur + 1; sl.dir = rtl ? 'rtl' : 'ltr';
  sl.style.setProperty('--p', (n > 1 ? (cur / (n - 1)) * 100 : 100) + '%');
  sl.style.transform = rtl ? 'scaleX(-1)' : '';
  readerEl.classList.toggle('can-text', !!(S.src && S.src.pdf));
  for (const seg of [$('#rMode'), $('#rModeTop')]) for (const b of $$('button', seg)) b.setAttribute('aria-pressed', b.dataset.mode === S.mode);
  for (const b of $$('#rDir button')) b.setAttribute('aria-pressed', (b.dataset.dir === 'rtl') === S.rtl);
  const one = S.series && S.series.tomes.length === 1 && S.tome && S.tome.title === 'Livre complet';
  $('#sKick').textContent = S.tome && !one ? fullTitle(S.tome) : '';
  $('#sTitle').textContent = S.series ? S.series.title : S.tome ? fullTitle(S.tome) : '';
  $('#sPage').textContent = 'Page ' + (cur + 1) + (!text && S.src && S.src.growing ? '' : ' sur ' + n);
  markStrip(true);
  paintSegs(readerEl);
}
function sibling(dir) {
  const s = S.series; if (!s || !S.tome) return null;
  const i = s.tomes.findIndex((x) => x.id === S.tome.id);
  return i < 0 ? null : s.tomes[i + dir] || null;
}
function next() {
  if (S.mode === 'text' && TV.bk) { if (textNext()) return; const nt = sibling(1); if (nt) { history.replaceState({ v: 'read', t: nt.id }, ''); openTome(nt.id, 'start'); toast(fullTitle(nt)); } else toast('Fin du livre.'); return; }
  if (!S.cur) return;
  resetZoom(true);
  if (S.mode === 'panel' && S.panel < S.cur.list.length - 1) { S.panel++; show(true); return; }
  if (S.page < S.src.numPages - 1) { goPage(S.page + 1, 'first', 1); return; }
  const nt = sibling(1);
  if (nt) { history.replaceState({ v: 'read', t: nt.id }, ''); openTome(nt.id, 'start'); toast(fullTitle(nt)); }
  else toast('C’était le dernier tome de la série.');
}
function prev() {
  if (S.mode === 'text' && TV.bk) { textPrev(); return; }
  if (!S.cur) return;
  resetZoom(true);
  if (S.mode === 'panel' && S.panel > 0) { S.panel--; show(true); return; }
  if (S.page > 0) { goPage(S.page - 1, S.mode === 'panel' ? 'last' : 'first', -1); return; }
  const pt = sibling(-1);
  if (pt) { history.replaceState({ v: 'read', t: pt.id }, ''); openTome(pt.id, 'end'); }
}
// Le mode choisi est retenu par série pour les livres, pour tout le reste sinon
const SMODE = ls.get('cpc:smode', {});
function defaultMode(t) {
  if (t && SMODE[t.s]) return SMODE[t.s];
  if (t && t.kind === 'pdf' && seriesType(t.s) === 'livre') return 'text';
  return SET.mode === 'page' ? 'page' : 'panel';
}
async function setMode(m) {
  if (S.mode === m || !S.src) return;
  const was = S.mode;
  if (S.tome && seriesType(S.tome.s) === 'livre') { SMODE[S.tome.s] = m; ls.set('cpc:smode', SMODE); } else if (m !== 'text') setSet('mode', m);
  S.mode = m;
  if (m === 'text') {
    if (!S.src.pdf) { S.mode = was; toast('Le mode Texte marche avec les PDF.'); return; }
    resetZoom(false);
    if (!(await openText(S.tome, S.src, S.page))) { S.mode = was === 'text' ? 'page' : was; if (!S.cur) goPage(S.page, 'first'); else show(false); }
    return;
  }
  if (was === 'text') { closeText(); await goPage(S.page, 'first'); return; }
  show(true);
}
function setRtl(v) {
  if (S.rtl === v) return;
  S.rtl = v; setRtlPref(S.tome && S.tome.s, v);
  if (S.cur) relist(false);
  show(true);
  toast(v ? 'Sens manga : de droite à gauche' : 'Sens BD : de gauche à droite');
}

/* Commandes escamotables */
let chromeT = 0;
function showChrome(on) {
  const was = readerEl.classList.contains('bare'); readerEl.classList.toggle('bare', !on); clearTimeout(chromeT);
  if (was === on && S.cur && S.cur.list && S.mode === 'panel' && !S.immersive && !zoomed()) show(true); // la case reprend toute la place, ou se cale entre les barres
  if (on) requestAnimationFrame(() => { paintSegs(readerEl); markStrip(false); }); }
function toggleChrome() { showChrome(readerEl.classList.contains('bare')); }
function hideChromeSoon(ms) { clearTimeout(chromeT); if (S.immersive || readerEl.classList.contains('strip-open')) return; chromeT = setTimeout(() => showChrome(false), ms || 2600); }

/* Plein écran : plus rien autour de la planche. Toucher la planche montre en bas la barre « pellicule »
   (titre, toutes les pages sur une ligne, bouton pour sortir du plein écran) et la croix en haut à droite. */
const canNativeFs = !!(document.documentElement.requestFullscreen) && !(IOS && innerWidth < 700);
function enterFs() {
  S.immersive = true; readerEl.classList.add('immersive'); showChrome(false); if (S.cur && S.mode === 'panel' && !zoomed()) show(true);
  if (canNativeFs && !document.fullscreenElement) { try { const p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  if (S.src && stripFor !== S.src) buildStrip();
  hint('Touche la planche pour voir les pages. Les bords noirs tournent les pages.', 2800);
  requestAnimationFrame(placeSides);
}
function exitFs() {
  S.immersive = false; readerEl.classList.remove('immersive');
  if (document.fullscreenElement) { try { document.exitFullscreen().catch(() => {}); } catch (e) {} }
  showChrome(true); hideChromeSoon(3200);
  requestAnimationFrame(placeSides);
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && S.immersive && VIEW === 'read') exitFs(); });
$('#fsExit').addEventListener('click', (e) => { e.stopPropagation(); exitFs(); });

let hintT = 0;
function hint(msg, ms) { const h = $('#rhint'); h.textContent = msg; h.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('on'), ms || 2800); }
function gestureHint() {
  if (!SET.hint || ls.get('cpc:hintSeen2', 0) >= 3 || S.mode === 'text') return;
  ls.set('cpc:hintSeen2', ls.get('cpc:hintSeen2', 0) + 1);
  const z = $('.tapzones');
  setTimeout(() => {
    const vw = stage.clientWidth, zz = sideZones(vw);
    Object.assign($('.tz-l', z).style, { width: zz.l + 'px' }); Object.assign($('.tz-r', z).style, { width: (vw - zz.r) + 'px' });
    Object.assign($('.tz-c', z).style, { left: zz.l + 'px', right: (vw - zz.r) + 'px' });
    $('.tz-l', z).classList.toggle('narrow', zz.l < 110); $('.tz-r', z).classList.toggle('narrow', vw - zz.r < 110);
    z.classList.add('on'); setTimeout(() => z.classList.remove('on'), 2600);
  }, 700);
}

function closeReader() {
  S.token++;
  closeText();
  thumbTok++; THUMBS.clear(); stripFor = null; sscroll.innerHTML = ''; readerEl.classList.remove('strip-open');
  Z.k = 1; Z.x = 0; Z.y = 0; applyZ(false);
  hideSharp(); setRLoad(null);
  if (S.src && S.src.destroy) S.src.destroy();
  for (const p of S.cache.values()) p.then((pg) => freeCanvas(pg.cv)).catch(() => {});
  S.cache.clear(); S.src = null; S.cur = null; S.tome = null; S.series = null;
  const blank = document.createElement('canvas'); blank.width = blank.height = 10;
  if (S.cvEl && S.cvEl.parentNode === layer) { const old = S.cvEl; layer.replaceChild(blank, old); if (old.id !== 'blank') { old.width = old.height = 1; } }
  S.cvEl = blank;
  if (S.immersive) { S.immersive = false; readerEl.classList.remove('immersive'); if (document.fullscreenElement) try { document.exitFullscreen().catch(() => {}); } catch (e) {} }
}
async function openTome(id, at) {
  const t = TOMES.get(id);
  if (!t) { toast('Ce tome n’est plus dans la bibliothèque.'); go({ v: 'home' }, true); return; }
  closeReader();
  showView('read');
  S.tome = t; S.series = seriesOf(t.s);
  const one = S.series && S.series.tomes.length === 1 && t.title === 'Livre complet';
  $('#rTitle').textContent = one ? S.series.title : fullTitle(t); $('#rSeries').textContent = one ? '' : S.series ? S.series.title : '';
  readerEl.classList.toggle('noanim', !SET.anim);
  showChrome(true);
  const tok = S.token;
  setRLoad('Ouverture');
  let data = await getLocal(id), src = null;
  if (tok !== S.token) return;
  if (!data && t.kind === 'pdf' && navigator.onLine && tokenOk()) {
    try {
      const pdf = await rangePdf(t);
      if (tok !== S.token) { pdf.destroy(); return; }
      pdf._tr.onFail = (err) => { if (err instanceof NeedAuth && S.tome === t) { toast('Session Google expirée, reconnexion…'); setTimeout(() => login(true, { v: 'read', t: id }), 800); } };
      src = pdfSource(pdf);
    } catch (e) {
      if (tok !== S.token) return;
      if (e instanceof NeedAuth) { login(false, { v: 'read', t: id }); return; }
      src = null; // repli : téléchargement complet ci-dessous
    }
  }
  // gros CBZ ou CBR (les intégrales font plusieurs centaines de Mo) : lecture page par page, sans attendre tout le fichier
  if (!data && !src && (t.kind === 'zip' || t.kind === 'rar') && (t.size || 0) > 60e6 && navigator.onLine && tokenOk()) {
    try {
      src = await (t.kind === 'rar' ? rangeRarSource : rangeZipSource)(t, (err) => { if (err instanceof NeedAuth && S.tome === t) { toast('Session Google expirée, reconnexion…'); setTimeout(() => login(true, { v: 'read', t: id }), 800); } }, (p, s) => arriving(p, s));
      if (tok !== S.token) return;
    } catch (e) {
      if (tok !== S.token) return;
      if (e instanceof NeedAuth) { login(false, { v: 'read', t: id }); return; }
      src = null; // repli : téléchargement complet ci-dessous
    }
  }
  if (!data && !src) {
    if (!navigator.onLine) { setRLoad(null); toast('Ce tome n’est pas sur cet appareil. Télécharge-le quand tu as du réseau.', 3600); leave(); return; }
    if (!tokenOk()) { login(false, { v: 'read', t: id }); return; }
    try {
      data = await fetchTome(t, (p) => { if (tok === S.token) setRLoad('Chargement ' + Math.round(p * 100) + ' %'); });
      if (tok !== S.token) return;
      try { await putLocal(id, data, false); persist(); await evict(id); } catch (e) {}
    } catch (e) {
      if (tok !== S.token) return;
      setRLoad(null);
      if (e instanceof NeedAuth) { login(false, { v: 'read', t: id }); return; }
      toast('Impossible de charger « ' + t.title + ' ».'); leave(); return;
    }
  }
  if (!src) {
    try { src = await openSource(fullTitle(t), data); }
    catch (e) { if (tok === S.token) { setRLoad(null); toast(e.message || 'Impossible d’ouvrir ce tome.'); leave(); } return; }
  }
  if (tok !== S.token) { src.destroy(); return; }
  S.src = src; S.cache.clear();
  S.rtl = seriesRtl(t.s);
  S.mode = defaultMode(t);
  const pos = POS[id]; let page = 0;
  if (at === 'end') page = src.numPages - 1;
  else if (at === 'resume' && pos && pos.p > 0 && pos.p < src.numPages - 1) page = pos.p;
  if (S.mode === 'text' && !src.pdf) S.mode = 'page';
  if (S.mode === 'text') { S.page = page; if (!(await openText(t, src, page))) { if (tok !== S.token) return; S.mode = 'page'; await goPage(page, 'first'); } }
  else await goPage(page, at === 'end' && S.mode === 'panel' ? 'last' : 'first');
  if (tok !== S.token) return;
  if (SET.autoFs) enterFs(); else hideChromeSoon();
  gestureHint();
  setTimeout(() => { if (S.src === src) ensureCover(t, src); }, 1200);
}

/* ---------- Gestes et clavier ---------- */
for (const seg of [$('#rMode'), $('#rModeTop')]) seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { setMode(b.dataset.mode); hideChromeSoon(3200); } });
$('#rDir').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { setRtl(b.dataset.dir === 'rtl'); hideChromeSoon(3200); } });
$('#slider').oninput = (e) => {
  const n = S.mode === 'text' && TV.bk ? TV.count : S.src ? S.src.numPages : 1;
  $('#pos').textContent = 'Page ' + e.target.value + ' / ' + n;
  e.target.style.setProperty('--p', (n > 1 ? ((e.target.value - 1) / (n - 1)) * 100 : 100) + '%');
  clearTimeout(chromeT);
};
$('#slider').onchange = (e) => {
  if (S.mode === 'text' && TV.bk) { TV.page = +e.target.value - 1; tvShow(false); } else goPage(+e.target.value - 1, 'first');
  hideChromeSoon(3200);
};
$('#fsBtn').onclick = () => { if (S.immersive) exitFs(); else enterFs(); };
$('#rbot').addEventListener('pointerdown', () => clearTimeout(chromeT));
$('#rtop').addEventListener('pointerdown', () => clearTimeout(chromeT));

/* ---------- Gestes : toucher à droite = suivant, à gauche = précédent, pincer pour zoomer ---------- */
const pz = $('#pz'), Z = { k: 1, x: 0, y: 0 };
const zoomed = () => Z.k > 1.02;
function applyZ(anim) {
  pz.style.transition = anim ? 'transform .38s cubic-bezier(.32,.72,0,1)' : 'none';
  pz.style.transform = 'translate(' + Z.x + 'px,' + Z.y + 'px) scale(' + Z.k + ')';
  readerEl.classList.toggle('zoomed', zoomed());
  placeSides();
}
function clampZ() {
  const vw = stage.clientWidth, vh = stage.clientHeight;
  Z.k = Math.min(6, Math.max(1, Z.k));
  Z.x = Math.min(0, Math.max(vw - vw * Z.k, Z.x)); Z.y = Math.min(0, Math.max(vh - vh * Z.k, Z.y));
}
function resetZoom(anim) { if (Z.k === 1 && !Z.x && !Z.y) return; Z.k = 1; Z.x = 0; Z.y = 0; applyZ(anim); }
function zoomAt(k, px, py, anim) {
  const cx = (px - Z.x) / Z.k, cy = (py - Z.y) / Z.k;
  Z.k = k; Z.x = px - cx * k; Z.y = py - cy * k; clampZ(); applyZ(anim);
}
readerEl.addEventListener('scroll', () => { if (readerEl.scrollTop || readerEl.scrollLeft) { readerEl.scrollTop = 0; readerEl.scrollLeft = 0; } });
// Le rectangle de la planche (ou de la case en cours) à l'écran, zoom compris
function contentRect() {
  const pg = S.cur, v = S.view; if (!pg || !v) return null;
  const full = { x: 0, y: 0, w: pg.cv.width, h: pg.cv.height };
  const r = S.mode === 'page' || pg.list.length < 2 ? full : (pg.list[S.panel] || full);
  return { x: Z.x + Z.k * (v.tx + r.x * v.s), y: Z.y + Z.k * (v.ty + r.y * v.s), w: r.w * v.s * Z.k, h: r.h * v.s * Z.k };
}
// Zones pour tourner les pages : les bords noirs à gauche et à droite de la planche.
// Quand la planche touche les bords (téléphone en portrait), une bande fine de chaque côté ; zoomé à la main, seulement le noir.
function sideZones(vw) {
  const c = contentRect(), strip = zoomed() ? 0 : Math.round(Math.min(72, Math.max(44, vw * 0.13)));
  let l = Math.max(strip, c ? c.x : 0), r = Math.min(vw - strip, c ? c.x + c.w : vw);
  l = Math.min(l, vw * 0.4); r = Math.max(r, vw * 0.6);
  return { l, r };
}
const sideL = $('.rside.l'), sideR = $('.rside.r');
function placeSides() {
  if (typeof VIEW === 'undefined') return; // la fenêtre change de taille avant la fin du chargement
  if (VIEW !== 'read' || !S.cur) return;
  const vw = stage.clientWidth, z = sideZones(vw);
  sideL.style.width = Math.max(0, z.l) + 'px'; sideR.style.left = z.r + 'px'; sideR.style.width = Math.max(0, vw - z.r) + 'px';
  sideL.classList.toggle('room', z.l >= 110); sideR.classList.toggle('room', vw - z.r >= 110);
}
addEventListener('resize', () => requestAnimationFrame(placeSides));
let sideT = 0;
function hitSide(side) {
  const el = side === 'r' ? sideR : sideL, other = side === 'r' ? sideL : sideR;
  other.classList.remove('hit'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  clearTimeout(sideT); sideT = setTimeout(() => el.classList.remove('hit'), 420);
}
function tapAt(cx, cy) {
  const rc = stage.getBoundingClientRect(), px = cx - rc.left, py = cy - rc.top;
  if (S.mode === 'text' && TV.bk) { // texte remis en page : moitiés de l'écran, bandes du haut et du bas pour les commandes
    const x = px / rc.width, y = py / rc.height;
    if (y < 0.14 || y > 0.86) { toggleChrome(); if (!readerEl.classList.contains('bare')) hideChromeSoon(4000); return; }
    x >= 0.5 ? next() : prev(); if (!S.immersive) showChrome(false); return;
  }
  const z = sideZones(rc.width);
  if (px < z.l || px > z.r) { // un bord noir : à droite la page suivante, à gauche la précédente
    const right = px > z.r;
    resetZoom(true); right ? next() : prev(); hitSide(right ? 'r' : 'l');
    if (!S.immersive && !readerEl.classList.contains('strip-open')) showChrome(false);
    return;
  }
  // sur la planche : jamais de page tournée, on montre ou cache les commandes (et la pellicule en plein écran)
  toggleChrome(); if (!readerEl.classList.contains('bare')) hideChromeSoon(4000);
}
const ptrs = new Map(); let gest = null;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
stage.addEventListener('pointerdown', (e) => {
  const rc = stage.getBoundingClientRect();
  ptrs.set(e.pointerId, { x: e.clientX - rc.left, y: e.clientY - rc.top });
  try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    gest = { type: 'pinch', d0: Math.max(10, dist(a, b)), m0: mid(a, b), k0: Z.k, x0: Z.x, y0: Z.y };
  } else if (ptrs.size === 1) gest = { type: 'tap', sx: e.clientX, sy: e.clientY, t: Date.now(), x0: Z.x, y0: Z.y };
  else gest = { type: 'done' };
});
stage.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId) || !gest) return;
  const rc = stage.getBoundingClientRect();
  ptrs.set(e.pointerId, { x: e.clientX - rc.left, y: e.clientY - rc.top });
  if (gest.type === 'pinch' && ptrs.size >= 2 && S.mode === 'text') {
    const [a, b] = [...ptrs.values()]; gest.scale = dist(a, b) / gest.d0;
    TV.el.style.transform = 'scale(' + Math.max(0.7, Math.min(1.6, gest.scale)) + ')';
  } else if (gest.type === 'pinch' && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()], m = mid(a, b);
    const k = Math.min(6, Math.max(0.85, gest.k0 * dist(a, b) / gest.d0));
    const cx = (gest.m0.x - gest.x0) / gest.k0, cy = (gest.m0.y - gest.y0) / gest.k0;
    Z.k = k; Z.x = m.x - cx * k; Z.y = m.y - cy * k;
    if (k >= 1) clampZ();
    applyZ(false); hideSharp();
  } else if ((gest.type === 'tap' || gest.type === 'pan') && zoomed()) {
    const dx = e.clientX - gest.sx, dy = e.clientY - gest.sy;
    if (gest.type === 'pan' || Math.hypot(dx, dy) > 8) { gest.type = 'pan'; Z.x = gest.x0 + dx; Z.y = gest.y0 + dy; clampZ(); applyZ(false); }
  }
});
function endPointer(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (!gest) return;
  if (gest.type === 'pinch' && S.mode === 'text') {
    if (ptrs.size === 0) { TV.el.style.transform = ''; if (gest.scale && Math.abs(gest.scale - 1) > 0.08) setTextSize(SET.textSize * Math.max(0.7, Math.min(1.6, gest.scale))); gest = null; }
    else gest = { type: 'done' };
    return;
  }
  if (gest.type === 'pinch') {
    if (ptrs.size === 0) { if (Z.k < 1.06) resetZoom(true); else { clampZ(); applyZ(true); } gest = null; }
    else gest = { type: 'done' };
    return;
  }
  if (gest.type === 'done') { if (!ptrs.size) gest = null; return; }
  const g = gest; gest = null;
  if (e.type === 'pointercancel' || g.type === 'pan') return;
  const dx = e.clientX - g.sx, dy = e.clientY - g.sy, fast = Date.now() - g.t < 320;
  if (!zoomed()) {
    // Glisser vers le haut : toutes les pages
    if (dy < -60 && Math.abs(dy) > Math.abs(dx) * 1.3) { if (S.immersive) { if (S.src && stripFor !== S.src) buildStrip(); showChrome(true); requestAnimationFrame(() => markStrip(false)); } else openThumbs(); return; }
    if ((Math.abs(dx) > 40 || (fast && Math.abs(dx) > 24)) && Math.abs(dx) > Math.abs(dy) * 1.2) { (S.rtl ? dx > 0 : dx < 0) ? next() : prev(); if (!S.immersive && !stripOpen()) showChrome(false); return; }
  }
  if (Math.abs(dx) < 14 && Math.abs(dy) < 14) tapAt(e.clientX, e.clientY);
}
stage.addEventListener('pointerup', endPointer);
stage.addEventListener('pointercancel', endPointer);
let wheelLock = 0;
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (e.ctrlKey) { // pincement du trackpad
    const rc = stage.getBoundingClientRect();
    const k = Math.min(6, Math.max(1, Z.k * Math.exp(-e.deltaY / 120)));
    if (k <= 1.02) resetZoom(false); else zoomAt(k, e.clientX - rc.left, e.clientY - rc.top, false);
    return;
  }
  if (zoomed()) { Z.x -= e.deltaX; Z.y -= e.deltaY; clampZ(); applyZ(false); return; }
  const now = Date.now(); if (now < wheelLock || Math.abs(e.deltaY) < 4) return;
  wheelLock = now + 280; e.deltaY > 0 ? next() : prev();
}, { passive: false });

/* ---------- La pellicule : toutes les pages sur une seule ligne (bouton, glisser vers le haut, ou barre du plein écran) ---------- */
const sscroll = $('#sscroll');
let thumbTok = 0, thumbQ = [], thumbBusy = false, thumbObs = null, stripFor = null;
const THUMBS = new Map();
function buildStrip() {
  if (!S.src) return;
  const n = S.src.numPages, tok = ++thumbTok;
  stripFor = S.src;
  sscroll.innerHTML = Array.from({ length: n }, (_, i) => '<button class="sth" data-pg="' + i + '" aria-label="Page ' + (i + 1) + '"><span class="im"></span><span class="nb">' + (i + 1) + '</span></button>').join('');
  if (thumbObs) thumbObs.disconnect();
  thumbQ = [];
  thumbObs = new IntersectionObserver((ents) => {
    for (const en of ents) if (en.isIntersecting) { const i = +en.target.dataset.pg; thumbObs.unobserve(en.target); if (!fillThumb(en.target, i)) { thumbQ.push([en.target, i]); pumpThumbs(tok); } }
  }, { root: sscroll, rootMargin: '0px 320px' });
  for (const el of sscroll.children) thumbObs.observe(el);
  markStrip(false);
}
// La page en cours : cerclée de violet, ramenée au milieu de la ligne
function markStrip(smooth) {
  if (!stripFor || stripFor !== S.src) return;
  const el = sscroll.children[S.page], old = sscroll.querySelector('.sth.cur');
  if (old && old !== el) { old.classList.remove('cur'); old.removeAttribute('aria-current'); }
  if (!el) return;
  el.classList.add('cur'); el.setAttribute('aria-current', 'page');
  if (!sscroll.clientWidth) return;
  const left = el.offsetLeft + el.offsetWidth / 2 - sscroll.clientWidth / 2;
  if (smooth && SET.anim) sscroll.scrollTo({ left, behavior: 'smooth' }); else sscroll.scrollLeft = left;
}
function fillThumb(el, i) {
  const c = THUMBS.get(i); if (!c) return false;
  const box = $('.im', el); if (!box.firstChild) box.appendChild(cloneCanvas(c));
  return true;
}
function cloneCanvas(c) { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; }
async function pumpThumbs(tok) {
  if (thumbBusy) return; thumbBusy = true;
  try {
    while (thumbQ.length && tok === thumbTok && S.src) {
      const [el, i] = thumbQ.shift();
      if (THUMBS.has(i)) { fillThumb(el, i); continue; }
      let big = null;
      if (S.cache.has(i)) { try { big = (await S.cache.get(i)).cv; } catch (e) {} }
      let c;
      try {
        const src = big || await S.src.render(i, 220);
        c = document.createElement('canvas'); c.width = 180; c.height = Math.round(src.height * 180 / src.width);
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'medium'; g.drawImage(src, 0, 0, c.width, c.height);
        if (!big) { src.width = src.height = 1; }
      } catch (e) { continue; }
      if (tok !== thumbTok) break;
      THUMBS.set(i, c); fillThumb(el, i);
    }
  } finally { thumbBusy = false; }
}
const stripOpen = () => readerEl.classList.contains('strip-open');
function openThumbs() {
  if (!S.src) return;
  if (stripFor !== S.src) buildStrip();
  readerEl.classList.add('strip-open'); $('#thumbBtn').setAttribute('aria-pressed', 'true');
  showChrome(true);
  requestAnimationFrame(() => { markStrip(false); placeSides(); });
}
function closeThumbs() {
  readerEl.classList.remove('strip-open'); $('#thumbBtn').setAttribute('aria-pressed', 'false');
  requestAnimationFrame(placeSides); hideChromeSoon(3200);
}
sscroll.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pg]'); if (!b) return; resetZoom(false);
  const i = +b.dataset.pg;
  if (S.mode === 'text' && TV.bk) textGoPdfPage(i); else goPage(i, 'first', i > S.page ? 1 : i < S.page ? -1 : 0);
});
// la molette verticale fait défiler la ligne de pages (souris sans défilement horizontal)
sscroll.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); sscroll.scrollLeft += e.deltaY; } }, { passive: false });
$('#thumbBtn').addEventListener('click', () => (stripOpen() ? closeThumbs() : openThumbs()));

/* ---------- Capture : on recadre avant d'enregistrer (la case, l'écran, la page entière, ou à la main) ---------- */
let CAP = null, capURL = null, capFile = null, capT = 0, capJob = 0;
function capture() {
  if (S.mode === 'text') { toast('En mode Texte, la capture n’est pas disponible.'); return; }
  const pg = S.cur; if (!pg || !S.src || !S.tome) return;
  const W = pg.cv.width, H = pg.cv.height, full = { x: 0, y: 0, w: W, h: H };
  const panel = S.mode === 'panel' && pg.list.length > 1 ? pg.list[S.panel] : null;
  // ce qui est visible à l'écran (zoom compris), ramené à la page
  let screen = null;
  if (S.view) {
    const vw = stage.clientWidth, vh = stage.clientHeight, V = S.view;
    const toC = (px, py) => [((px - Z.x) / Z.k - V.tx) / V.s, ((py - Z.y) / Z.k - V.ty) / V.s];
    const [ax, ay] = toC(0, 0), [bx, by] = toC(vw, vh);
    const x0 = Math.max(0, ax), y0 = Math.max(0, ay), x1 = Math.min(W, bx), y1 = Math.min(H, by);
    if (x1 - x0 > 20 && y1 - y0 > 20 && (x1 - x0 < W - 2 || y1 - y0 < H - 2)) screen = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  const presets = [];
  if (panel) presets.push(['case', 'Case', panel]);
  if (screen && (!panel || Math.abs(screen.w - panel.w) > 8 || Math.abs(screen.h - panel.h) > 8)) presets.push(['ecran', 'Écran', screen]);
  presets.push(['page', 'Page entière', full]);
  const start = zoomed() && screen ? 'ecran' : panel ? 'case' : 'page';
  CAP = { pg, page: S.page, tome: S.tome, src: S.src, W, H, presets, preset: start, panelNo: S.panel, r: { ...presets.find((x) => x[0] === start)[2] } };
  openCapEditor();
}
function openCapEditor() {
  openSheet('<div class="phead"><b>Capture</b><button data-act="closesheet">Annuler</button></div>' +
    '<div class="seg capseg" role="group" aria-label="Cadrage"><span class="thumb"></span>' + CAP.presets.map(([k, l]) => '<button data-cap="' + k + '" aria-pressed="' + (k === CAP.preset) + '">' + l + '</button>').join('') + '</div>' +
    '<div class="capbox" id="capbox"><canvas id="capcv"></canvas>' +
    '<div class="capcrop" id="capcrop"><span class="cg"></span>' + ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((h) => '<i class="ch ' + h + '" data-h="' + h + '"></i>').join('') + '</div></div>' +
    '<p class="small capdim" id="capdim">Fais glisser le cadre ou ses coins pour recadrer.</p>' +
    '<div class="btnrow capbtns"><button class="btn primary press" data-capdo="share" id="capShare">Enregistrer ou partager</button><button class="btn tint press" data-capdo="dl">Télécharger</button></div>');
  requestAnimationFrame(() => {
    const box = $('#capbox'), cv = $('#capcv'), panel = box.closest('.panel'); if (!box) return;
    // la page entière, à la taille de la feuille
    const maxW = box.clientWidth, maxH = Math.min(innerHeight * 0.58, 620), k = Math.min(maxW / CAP.W, maxH / CAP.H);
    const dw = Math.round(CAP.W * k), dh = Math.round(CAP.H * k), dpr = window.devicePixelRatio || 1;
    CAP.k = k; CAP.dw = dw; CAP.dh = dh;
    box.style.height = dh + 'px'; cv.style.width = dw + 'px'; cv.style.height = dh + 'px'; cv.style.left = ((maxW - dw) / 2) + 'px';
    CAP.ox = (maxW - dw) / 2;
    cv.width = Math.round(dw * dpr); cv.height = Math.round(dh * dpr);
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (CAP.pg.cv.width > 1) g.drawImage(CAP.pg.cv, 0, 0, cv.width, cv.height);
    capLayout(); capPrepare();
    if (!navigator.canShare || !navigator.canShare({ files: [new File([new Blob(['x'])], 'a.jpg', { type: 'image/jpeg' })] })) { const b = $('#capShare'); if (b) b.remove(); const d = $('[data-capdo="dl"]'); if (d) d.className = 'btn primary press'; }
    // le cadre se manipule au doigt : la feuille ne doit ni défiler ni se fermer
    for (const ev of ['touchstart', 'touchmove', 'touchend']) box.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    box.addEventListener('pointerdown', capDown);
    if (panel) panel.scrollTop = 0;
  });
}
function capLayout() {
  const el = $('#capcrop'); if (!el || !CAP) return;
  const r = CAP.r, k = CAP.k;
  Object.assign(el.style, { left: (CAP.ox + r.x * k) + 'px', top: (r.y * k) + 'px', width: (r.w * k) + 'px', height: (r.h * k) + 'px' });
}
function capDown(e) {
  if (!CAP || e.button > 0) return;
  e.preventDefault();
  const box = $('#capbox'), rc = box.getBoundingClientRect(), k = CAP.k;
  const px = (e.clientX - rc.left - CAP.ox) / k, py = (e.clientY - rc.top) / k;
  const h = e.target.closest('[data-h]'), r0 = { ...CAP.r };
  const inside = px >= r0.x && px <= r0.x + r0.w && py >= r0.y && py <= r0.y + r0.h;
  // un appui hors du cadre en trace un nouveau depuis ce point
  const mode = h ? h.dataset.h : inside ? 'move' : 'draw';
  const min = 28 / k, W = CAP.W, H = CAP.H;
  try { box.setPointerCapture(e.pointerId); } catch (err) {}
  const move = (ev) => {
    const qx = Math.max(0, Math.min(W, (ev.clientX - rc.left - CAP.ox) / k)), qy = Math.max(0, Math.min(H, (ev.clientY - rc.top) / k));
    let { x, y, w, h: hh } = r0;
    if (mode === 'move') { x = Math.max(0, Math.min(W - w, r0.x + qx - px)); y = Math.max(0, Math.min(H - hh, r0.y + qy - py)); }
    else if (mode === 'draw') { x = Math.min(px, qx); y = Math.min(py, qy); w = Math.max(min, Math.abs(qx - px)); hh = Math.max(min, Math.abs(qy - py)); x = Math.min(x, W - w); y = Math.min(y, H - hh); }
    else {
      let x0 = r0.x, y0 = r0.y, x1 = r0.x + r0.w, y1 = r0.y + r0.h;
      if (mode.includes('w')) x0 = Math.min(qx, x1 - min); if (mode.includes('e')) x1 = Math.max(qx, x0 + min);
      if (mode.includes('n')) y0 = Math.min(qy, y1 - min); if (mode.includes('s')) y1 = Math.max(qy, y0 + min);
      x = x0; y = y0; w = x1 - x0; hh = y1 - y0;
    }
    CAP.r = { x, y, w, h: hh }; capLayout();
  };
  const up = () => {
    box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up);
    $('#capcrop').classList.remove('drag');
    CAP.preset = null; for (const b of $$('[data-cap]')) b.setAttribute('aria-pressed', 'false'); paintSeg($('.capseg'));
    capPrepare();
  };
  $('#capcrop').classList.add('drag');
  box.addEventListener('pointermove', move); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
}
// L'image est préparée dès que le cadre bouge : le partage part tout de suite au toucher (Safari l'exige)
function capPrepare() {
  clearTimeout(capT); capFile = null;
  const job = ++capJob;
  const dim = $('#capdim');
  capT = setTimeout(async () => {
    if (!CAP) return;
    const r = { ...CAP.r }, pg = CAP.pg, kk = Math.min(3, 2400 / r.w);
    let out = null;
    if (CAP.src.renderRegion) { try { out = await CAP.src.renderRegion(CAP.page, r, pg.cv._sc, kk); } catch (e) { out = null; } }
    if (!out) {
      let cv = pg.cv;
      if (cv.width <= 1) { try { cv = await CAP.src.render(CAP.page, targetWidth()); } catch (e) { return; } }
      const s2 = Math.min(1, 2400 / r.w);
      out = document.createElement('canvas'); out.width = Math.max(1, Math.round(r.w * s2)); out.height = Math.max(1, Math.round(r.h * s2));
      out.getContext('2d').drawImage(cv, r.x, r.y, r.w, r.h, 0, 0, out.width, out.height);
      if (cv !== pg.cv) cv.width = cv.height = 1;
    }
    const w = out.width, h = out.height;
    const blob = await new Promise((res) => out.toBlob(res, 'image/jpeg', 0.92));
    out.width = out.height = 1;
    if (job !== capJob || !blob) return;
    const cas = CAP.preset === 'case' ? ' case ' + (CAP.panelNo + 1) : '';
    const name = (fullTitle(CAP.tome) + ' - p' + (CAP.page + 1) + cas).replace(/[\\/:*?"<>|]/g, '-') + '.jpg';
    if (capURL) URL.revokeObjectURL(capURL);
    capURL = URL.createObjectURL(blob); capFile = new File([blob], name, { type: 'image/jpeg' });
    if (dim) dim.textContent = w + ' × ' + h + ' pixels';
  }, 180);
}
async function capWait() { for (let i = 0; i < 60 && !capFile; i++) await new Promise((r) => setTimeout(r, 100)); return capFile; }
async function shareCapture() {
  const f = capFile || await capWait(); if (!f) { toast('Capture impossible.'); return; }
  try { await navigator.share({ files: [f], title: f.name }); closeSheet(); }
  catch (e) { if (e && e.name !== 'AbortError') toast('Partage impossible : utilise « Télécharger ».'); }
}
async function downloadCapture() {
  const f = capFile || await capWait(); if (!f) { toast('Capture impossible.'); return; }
  const a = document.createElement('a'); a.href = capURL; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
  toast('Capture téléchargée.');
}
document.addEventListener('click', (e) => {
  const p = e.target.closest('[data-cap]');
  if (p && CAP) {
    const pr = CAP.presets.find((x) => x[0] === p.dataset.cap); if (!pr) return;
    CAP.preset = pr[0]; CAP.r = { ...pr[2] };
    for (const b of $$('[data-cap]')) b.setAttribute('aria-pressed', b === p ? 'true' : 'false');
    paintSeg(p.closest('.seg')); capLayout(); capPrepare(); return;
  }
  const d = e.target.closest('[data-capdo]');
  if (d) d.dataset.capdo === 'share' ? shareCapture() : downloadCapture();
});
$('#capBtn').addEventListener('click', capture);
document.addEventListener('keydown', (e) => {
  if (VIEW !== 'read' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.sheet')) return;
  // Flèche droite et flèche bas : toujours la case suivante, dans l'ordre de lecture choisi (BD ou manga)
  const act = {
    ArrowRight: next, ArrowDown: next, ' ': next, PageDown: next, Enter: next,
    ArrowLeft: prev, ArrowUp: prev, PageUp: prev, Backspace: prev,
    Home: () => goPage(0, 'first', -1), End: () => S.src && goPage(S.src.numPages - 1, 'first', 1),
    p: () => setMode(S.mode === 'page' ? 'panel' : 'page'), m: () => setRtl(!S.rtl), f: () => (S.immersive ? exitFs() : enterFs()),
    c: capture, t: () => (S.immersive ? toggleChrome() : stripOpen() ? closeThumbs() : openThumbs()), '0': () => resetZoom(true),
    Escape: () => (zoomed() ? resetZoom(true) : S.immersive ? exitFs() : stripOpen() ? closeThumbs() : leave())
  }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (act) { e.preventDefault(); e.stopPropagation(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); act(); }
}, true);
// Un bouton ou le curseur des pages ne garde pas le clavier : les flèches tournent toujours les cases
readerEl.addEventListener('click', (e) => { const b = e.target.closest('button, input'); if (b) setTimeout(() => b.blur(), 0); });
$('#slider').addEventListener('change', (e) => e.target.blur());

/* ---------- Réglages du texte (Aa) ---------- */
function openTextSettings() {
  const seg = (k, opts) => '<div class="seg" role="radiogroup"><span class="thumb"></span>' + opts.map(([v, l]) => '<button role="radio" data-ts="' + k + '" data-v="' + v + '" aria-checked="' + (String(SET[k]) === String(v)) + '">' + l + '</button>').join('') + '</div>';
  openSheet('<div class="phead"><b>Texte</b><button data-act="closesheet">OK</button></div>' +
    '<div class="settings" style="display:flex;flex-direction:column;gap:18px">' +
    '<div class="tsize"><button data-ts="size" data-v="-2" aria-label="Plus petit">A</button><span class="pv" id="tsv">' + SET.textSize + ' pt</span><button class="big" data-ts="size" data-v="2" aria-label="Plus grand">A</button></div>' +
    '<div class="tpreview' + (SET.textFont === 'sans' ? ' sans' : '') + '" id="tprev">Les Nomaï ont laissé leurs mots gravés partout : il suffit de lire.</div>' +
    seg('textFont', [['serif', 'Livre'], ['sans', 'Moderne']]) + seg('textJustify', [['false', 'Aligné à gauche'], ['true', 'Justifié']]) +
    '<p class="small" style="margin:0 4px">Astuce : tu peux aussi pincer le texte pour changer sa taille.</p></div>');
}
$('#textBtn').addEventListener('click', openTextSettings);
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ts]'); if (!b) return;
  const k = b.dataset.ts, v = b.dataset.v;
  if (k === 'size') { setTextSize(SET.textSize + +v); $('#tsv').textContent = SET.textSize + ' pt'; return; }
  setSet(k, k === 'textJustify' ? v === 'true' : v);
  for (const x of $$('[data-ts="' + k + '"]')) x.setAttribute('aria-checked', x.dataset.v === String(SET[k]));
  paintSeg(b.closest('.seg'));
  const pv = $('#tprev'); if (pv) pv.classList.toggle('sans', SET.textFont === 'sans');
  textRelayout();
});

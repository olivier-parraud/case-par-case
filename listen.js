/* SuGoy — listen.js : l'écran d'écoute d'un livre audio, le mini-lecteur et la retranscription affichée. */
'use strict';

let LST = { scrolledAt: 0, curLine: -1 };
function renderListen(r) {
  const v = $('#v-listen'), t = TOMES.get(r.t);
  if (!t) { v.innerHTML = navbar({ back: 'Retour' }) + '<div class="page"><div class="empty center">Ce livre n’est plus dans ta bibliothèque.</div></div>'; return; }
  const s = seriesOf(t.s);
  const wantPlay = !!r.play;
  if (r.play) { const r2 = { ...r }; delete r2.play; history.replaceState(r2, ''); }
  if (!A.tome || A.tome.id !== t.id) loadChapter(t, r.at === 'start' ? 0 : null, wantPlay);
  else if (wantPlay && AU.paused) play();
  const trOn = wide() || ls.get('cpc:trOn', true);
  v.innerHTML = navbar({ back: s ? s.title : 'Retour', title: s ? s.title : t.title }) +
    '<div class="page listen' + (trOn ? ' tr-on' : '') + '" id="lpage">' +
      '<div class="lplayer">' +
        '<div class="lhead"><div class="lcover" id="lcov">' + covHTML(t, s ? s.title : t.title) + '</div>' +
          '<div class="lmeta"><span class="k">Livre audio</span><h1 id="ltitle">' + esc(s ? s.title : t.title) + '</h1><span class="lchap" id="lchap"></span></div></div>' +
        '<div class="lprog"><input type="range" id="lbar" min="0" max="1000" value="0" step="1" aria-label="Position dans le chapitre">' +
          '<div class="ltimes"><span id="lcur">0:00</span><span id="lleft">-0:00</span></div></div>' +
        '<div class="lctl">' +
          '<button class="lbtn press" data-au="prevch" aria-label="Chapitre précédent">' + I.prevch + '</button>' +
          '<button class="lbtn press" data-au="back" aria-label="Reculer de ' + SET.skipBack + ' secondes">' + I.back15 + '</button>' +
          '<button class="lplay press" data-au="toggle" id="lplay" aria-label="Lecture">' + I.play + '</button>' +
          '<button class="lbtn press" data-au="fwd" aria-label="Avancer de ' + SET.skipFwd + ' secondes">' + I.fwd30 + '</button>' +
          '<button class="lbtn press" data-au="nextch" aria-label="Chapitre suivant">' + I.nextch + '</button>' +
        '</div>' +
        '<div class="lsub">' +
          '<button class="lchip press" data-au="speed" id="lspeed" aria-label="Vitesse de lecture">' + speedLabel() + '</button>' +
          '<button class="lchip press" data-au="sleep" id="lsleep" aria-label="Minuterie">' + I.moon + '<span></span></button>' +
          '<button class="lchip press" data-au="chapters" aria-label="Chapitres">' + I.list + '</button>' +
          '<button class="lchip press phone-only" data-au="trtoggle" id="ltr" aria-label="Retranscription" aria-pressed="' + trOn + '">' + I.quote + '<span>Texte</span></button>' +
          '<button class="lchip press" data-au="full" aria-label="Lire le texte en plein écran">' + I.expand + '</button>' +
        '</div>' +
        '<div class="lerr" id="lerr" hidden></div>' +
      '</div>' +
      '<div class="ltrans" id="ltrans"><canvas class="lfbg" id="lfbg" width="6" height="9" aria-hidden="true"></canvas>' +
        '<div class="lfhead" id="lfhead"><div class="lfhc">' + covHTML(t, 'lfcov') + '</div><div class="lfht"><b>' + esc(s.title) + '</b><span id="lfhch"></span></div></div>' +
        '<div class="trstatus" id="trstatus"></div><div class="trlines" id="trlines"></div></div>' +
      // Plein écran de lecture : le texte en grand, les commandes par-dessus (elles se cachent pendant l'écoute)
      '<div class="lfbar" id="lfbar">' +
        '<div class="lft"><button class="lfx lfst press" data-au="lfstyle" aria-label="Changer de présentation"><span id="lfstn"></span></button><span class="lfch" id="lfch"></span><button class="lfx press" data-au="fullexit" aria-label="Quitter le plein écran">' + I.close + '</button></div>' +
        '<div class="lfb"><div class="lfprog"><i id="lfprog"></i></div><div class="lfctl">' +
          '<button class="lfa press" data-au="lfsmall" aria-label="Texte plus petit">A<small>−</small></button>' +
          '<button class="lbtn press" data-au="back" aria-label="Reculer">' + I.back15 + '</button>' +
          '<button class="lplay press" data-au="toggle" id="lfplay" aria-label="Lecture">' + I.play + '</button>' +
          '<button class="lbtn press" data-au="fwd" aria-label="Avancer">' + I.fwd30 + '</button>' +
          '<button class="lfa press big" data-au="lfbig" aria-label="Texte plus grand">A<small>+</small></button>' +
        '</div></div>' +
      '</div>' +
    '</div>';
  hydrateCovers(v); applyTint($('#lpage'), t.id);
  const bar = $('#lbar');
  bar.addEventListener('input', () => { LST.drag = true; const d = AU.duration || 0; $('#lcur').textContent = fmtTime(d * bar.value / 1000); $('#lleft').textContent = '-' + fmtTime(d - d * bar.value / 1000); bar.style.setProperty('--p', bar.value / 10 + '%'); });
  bar.addEventListener('change', () => { LST.drag = false; seekTo((AU.duration || 0) * bar.value / 1000); });
  const lines = $('#trlines');
  let scrubT = 0;
  lines.addEventListener('scroll', () => {
    if (LST.auto || LST.full) return;
    LST.scrolledAt = Date.now();
    // on relit à la main : plus de flou le temps de parcourir le texte
    const p = $('#lpage'); if (p) { p.classList.add('scrub'); clearTimeout(scrubT); scrubT = setTimeout(() => p.classList.remove('scrub'), 4000); }
  }, { passive: true });
  LST.curLine = -1;
  $('#lpage').style.setProperty('--lf', lfSize() + 'px');
  if (LST.full) { LST.full = false; enterFull(); }
  paintPlayer(); paintTranscript(true);
}
/* ---------- Plein écran de lecture ---------- */
const lfSize = () => ls.get('cpc:lfSize', wide() ? 40 : 30);
let wakeLock = null, lfHideT = 0;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && LST.full) keepAwake(true); });
function enterFull() {
  const p = $('#lpage'); if (!p || LST.full) return;
  LST.full = true; p.classList.add('full'); document.body.classList.add('lfull');
  if (!$('#lpage').classList.contains('tr-on')) { p.classList.add('tr-on'); }
  const de = document.documentElement, standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!standalone && de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  keepAwake(true); LST.scrolledAt = 0; LF.manual = 0; lfApplyStyle(); lfUi(true); paintProgress(); paintTranscript(true); lfStart(); TR.kick();
}
function exitFull(keepFs) {
  const p = $('#lpage'); LST.full = false; document.body.classList.remove('lfull'); clearTimeout(lfHideT);
  if (p) { p.classList.remove('full', 'ui'); p.classList.toggle('tr-on', wide() || ls.get('cpc:trOn', true)); }
  if (!keepFs && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  keepAwake(false); LST.scrolledAt = 0; const box = $('#trlines'); if (box) box.style.transform = '';
  if (p) paintTranscript(true);
}
// Commandes visibles un moment, puis cachées pendant l'écoute
function lfUi(show) {
  const p = $('#lpage'); if (!p || !LST.full) return;
  clearTimeout(lfHideT); p.classList.toggle('ui', show);
  if (show && !AU.paused) lfHideT = setTimeout(() => lfUi(false), 3500);
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && LST.full && !matchMedia('(display-mode: standalone)').matches) exitFull(true); });
document.addEventListener('keydown', (e) => {
  if (!LST.full || VIEW !== 'listen') return;
  if (e.key === 'Escape') { exitFull(); e.preventDefault(); }
  else if (e.key === ' ') { toggle(); lfUi(true); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { seekBy(-SET.skipBack); lfUi(true); }
  else if (e.key === 'ArrowRight') { seekBy(SET.skipFwd); lfUi(true); }
});
function paintPlayer() {
  if (VIEW === 'listen' && $('#lplay')) {
    const playing = !AU.paused && !AU.ended;
    $('#lplay').innerHTML = A.loading ? '<span class="spin" style="width:26px;height:26px;border-width:3px"></span>' : playing ? I.pause : I.play;
    $('#lplay').setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
    const fp = $('#lfplay'); if (fp) { fp.innerHTML = A.loading ? '<span class="spin" style="width:22px;height:22px;border-width:3px"></span>' : playing ? I.pause : I.play; fp.setAttribute('aria-label', playing ? 'Pause' : 'Lecture'); }
    if (LST.full) { if (!playing) lfUi(true); else if ($('#lpage').classList.contains('ui') && !lfHideT) lfUi(true); }
    $('#lspeed').textContent = speedLabel();
    $('#lchap').textContent = A.tome ? chapterLabel() : '';
    const e = $('#lerr'); e.hidden = !A.err; if (A.err) e.innerHTML = esc(A.err) + (!tokenOk() && navigator.onLine ? ' <button class="link" data-act="login" style="color:var(--link);font-weight:600">Se reconnecter</button>' : '');
    paintSleep(); paintProgress();
  }
  paintMini();
  if (VIEW === 'series' && A.tome) paintTome(A.tome.id);
}
function chapterLabel() {
  const t = A.tome, c = A.chapters.filter((x) => x.s <= AU.currentTime + 0.5).pop();
  const file = A.series && A.series.tomes.length > 1 ? fullTitle(t) : '';
  return [file, c ? c.title : ''].filter(Boolean).join(' · ') || 'Livre complet';
}
function paintProgress() {
  const bar = $('#lbar'); if (!bar || LST.drag) return;
  const d = AU.duration || 0, c = AU.currentTime || 0;
  bar.value = d ? Math.round(1000 * c / d) : 0; bar.style.setProperty('--p', (d ? 100 * c / d : 0) + '%');
  $('#lcur').textContent = fmtTime(c); $('#lleft').textContent = '-' + fmtTime((d - c) / (A.rate || 1));
  const ch = $('#lchap'); if (ch && A.chapters.length) { const l = chapterLabel(); if (ch.textContent !== l) ch.textContent = l; }
  const fp = $('#lfprog'); if (fp) fp.style.width = (d ? 100 * c / d : 0) + '%';
  const fc = $('#lfch'); if (fc && A.tome) { const l = (A.series ? A.series.title + ' · ' : '') + chapterLabel(); if (fc.textContent !== l) fc.textContent = l; }
  const fh = $('#lfhch'); if (fh && A.tome) { const l = chapterLabel(); if (fh.textContent !== l) fh.textContent = l; }
}
function paintSleep() {
  const b = $('#lsleep'); if (!b) return;
  const sp = $('span', b);
  if (A.sleepEnd) { const m = Math.ceil((A.sleepEnd - Date.now()) / 60000); sp.textContent = m + ' min'; b.classList.add('on'); }
  else if (A.sleepChapter) { sp.textContent = 'Fin du chap.'; b.classList.add('on'); }
  else { sp.textContent = ''; b.classList.remove('on'); }
}
function paintChapters() { if (VIEW === 'listen') paintProgress(); }

/* ---------- Retranscription affichée ---------- */
function paintTrStatus() {
  const el = $('#trstatus'); if (!el) return;
  let msg = TR.status;
  if (!msg && !SET.transcribe && TR.src === 'asr') msg = 'Retranscription désactivée. <button class="link" data-au="tron">L’activer</button>';
  else if (!msg && TR.src === 'subs') msg = 'Texte : sous-titres du fichier.';
  else if (!msg && TR.busy && !TR.segs.length) msg = 'Retranscription en cours…';
  else if (msg && TR.fail > 3) msg = esc(msg) + ' <button class="link" data-au="retry">Réessayer</button>';
  else if (msg) msg = esc(msg);
  el.innerHTML = msg || ''; el.hidden = !msg;
}
// Les morceaux de la reconnaissance coupent souvent une phrase en deux : on les recolle en vraies phrases
const ABBR = /(?:^|\s)(?:M|MM|Mme|Mmes|Mlle|Mlles|Dr|Pr|Me|Mgr|St|Ste|cf|n°|p|vol|chap)\.$/i;
let LINES_C = { src: null, n: -1, lines: [], starts: [] };
function trLines() {
  const segs = TR.segs;
  if (LINES_C.src === segs && LINES_C.n === segs.length) return LINES_C.lines;
  // Texte préparé récent : déjà découpé selon les pauses du narrateur. Sinon : on recolle seulement les bouts orphelins (« M. »)
  const grouped = TR.src === 'prep' && TR.ver >= 3;
  const out = []; let cur = null, prevK = '';
  for (const g of segs) {
    const tx = (g.text || '').trim(); if (!tx) continue;
    if (TR.ver >= 5) { out.push(g); continue; } // vrai texte du livre : affiché tel quel
    const k = nrmTx(tx); if (k === prevK) continue; prevK = k;
    // Jonction de deux morceaux de reconnaissance : le dernier mot d'une ligne est parfois redit au début de la suivante
    const last = cur || out[out.length - 1];
    if (last && grouped && !/[.,;:!?…»"]$/.test(last.text) && g.s - last.e < 0.5) {
      const lw = nrmTx(last.text).split(' ').pop(), m = tx.match(/^(\S+)\s+(.*)$/);
      if (m && lw && nrmTx(m[1]) === lw && m[2] && !cur) { out.push({ s: g.s, e: g.e, text: m[2] }); continue; }
    }
    if (!cur) cur = { s: g.s, e: g.e, text: tx, w: grouped && tx === g.text ? g.w : undefined };
    else { cur.text += ' ' + tx; cur.e = g.e; cur.w = undefined; }
    if (grouped || !(ABBR.test(cur.text) || cur.text.length < 14)) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  LINES_C = { src: segs, n: segs.length, lines: out, starts: out.map((l) => l.s) };
  return out;
}
function paintTranscript(full) {
  if (VIEW !== 'listen') return;
  const box = $('#trlines'); if (!box) return;
  paintTrStatus();
  const segs = TR.t && A.tome && TR.t.id === A.tome.id ? trLines() : [];
  if (!segs.length) {
    box.innerHTML = SET.transcribe || TR.src !== 'asr' ? '<p class="ln wait"><span class="skel" style="display:block;height:1.2em;width:70%;border-radius:8px"></span></p><p class="ln wait"><span class="skel" style="display:block;height:1.2em;width:52%;border-radius:8px"></span></p>' : '';
    LST.curLine = -1; return;
  }
  const end = TR.covEnd(AU.currentTime || 0), more = TR.src === 'asr' && SET.transcribe && end < (AU.duration || Infinity) - 1;
  box.innerHTML = segs.map((g, i) => '<p class="ln" data-i="' + i + '" data-s="' + g.s.toFixed(2) + '">' + esc(g.text) + '</p>').join('') +
    (more ? '<p class="ln wait"><span class="dots"><i></i><i></i><i></i></span></p>' : '');
  LST.curLine = -1; highlightLine(AU.currentTime || 0, true);
  if (LST.full) lfMeasure(full);
}
// Mot à mot : dans la ligne lue, chaque mot s'allume quand le narrateur le dit. Le prochain changement est programmé à l'heure exacte
// (sans attendre le signal du lecteur, qui n'arrive que quatre fois par seconde).
const WLEAD = 0.08;
function wordsOn(el, line) {
  if (!el || !line || !line.w || !SET.wordSync || el.dataset.w) return;
  el.dataset.w = '1'; el.innerHTML = line.w.map((x) => '<span class="w">' + esc(x[0]) + '</span>').join(' ');
}
function wordsOff(el, line) { if (el && el.dataset.w && line) { delete el.dataset.w; el.textContent = line.text; } }
function wordTick() {
  clearTimeout(LST.wt); if (VIEW !== 'listen') return;
  const segs = trLines(), i = LST.curLine, box = $('#trlines'); if (!box || !segs.length) return;
  const now = AU.currentTime || 0, l = segs[i], el = i >= 0 ? box.children[i] : null; let next = segs[i + 1] ? segs[i + 1].s - 0.15 : Infinity;
  if (el && el.dataset.w) {
    const ws = l.w, sp = el.children; let n = 0; while (n < ws.length && ws[n][1] <= now + WLEAD) n++;
    for (let k = 0; k < sp.length; k++) { const on = k < n; if (sp[k].classList.contains('on') !== on) sp[k].classList.toggle('on', on); }
    if (n < ws.length) next = Math.min(next, ws[n][1] - WLEAD);
  }
  if (!AU.paused && !AU.seeking && next < Infinity) LST.wt = setTimeout(() => { highlightLine(AU.currentTime || 0); wordTick(); }, Math.max(16, Math.min(1000, (next - now) * 1000 / (AU.playbackRate || 1) + 4)));
}
function highlightLine(time, jump) {
  const box = $('#trlines'); if (!box) return;
  const segs = trLines(); if (!segs.length) return;
  let i = bsearch(LINES_C.starts, time + 0.15);
  if (segs[i].s > time + 0.15) i = -1;
  if (i === LST.curLine && !jump) return;
  const els = box.children, old = LST.curLine;
  if (old >= 0 && els[old]) { els[old].classList.remove('cur'); if (old !== i) wordsOff(els[old], segs[old]); }
  // seules les lignes entre l'ancienne et la nouvelle position changent d'état
  if (jump || old < 0) { for (let k = 0; k < els.length; k++) els[k].classList.toggle('past', k < i); }
  else { const a = Math.min(old, i), b = Math.max(old, i); for (let k = Math.max(0, a); k <= b && k < els.length; k++) els[k].classList.toggle('past', k < i); }
  LST.curLine = i;
  const el = i >= 0 ? els[i] : null;
  if (el) { wordsOn(el, segs[i]); el.classList.add('cur'); }
  wordTick();
  // Flou progressif autour de la ligne lue (comme les paroles d'Apple Music) : seules les lignes proches changent
  const D = 5, lo = Math.max(0, Math.min(old < 0 || jump ? 0 : old, i) - D - 1), hi = Math.min(els.length - 1, Math.max(old < 0 || jump ? els.length - 1 : old, i) + D + 1);
  for (let k = lo; k <= hi; k++) { const d = i < 0 ? D : Math.min(D, Math.abs(k - i)); if (els[k].dataset.d !== String(d)) els[k].dataset.d = d; }
  if (LST.full) return; // en plein écran, c'est le moteur de défilement fluide qui s'en charge
  // Défilement automatique, sauf si on vient de faire défiler à la main
  if (el && Date.now() - LST.scrolledAt > 4000) {
    LST.auto = true;
    box.scrollTo({ top: Math.max(0, el.offsetTop - box.clientHeight * 0.32), behavior: jump || reduced ? 'auto' : 'smooth' });
    setTimeout(() => { LST.auto = false; }, 700);
  }
}

/* ---------- Plein écran : défilement fluide ----------
   Le texte glisse d'une seule pièce (transformation GPU, une image par écran), avec un ressort amorti :
   pas de saut, pas de recalcul de mise en page. On peut le faire défiler au doigt ; il revient tout seul ensuite. */
const LF = { y: 0, raf: 0, last: 0, pos: [], anchor: 0, manual: 0, drag: null, dragged: false, release: 0, snap: true, n: -1 };
const LF_STYLES = [['cover', 'Fond pochette'], ['plain', 'Fond uni']];
const lfStyle = () => { const v = ls.get('cpc:lfStyle', 'cover'); return LF_STYLES.some((x) => x[0] === v) ? v : 'cover'; };
function lfMeasure(snap) {
  const box = $('#trlines'), tr = $('#ltrans'); if (!box || !tr) return;
  LF.pos = Array.from(box.children, (el) => el.offsetTop + el.offsetHeight / 2);
  LF.n = box.children.length;
  LF.anchor = tr.clientHeight * (lfStyle() === 'top' ? 0.5 : 0.42) - box.offsetTop;
  if (snap) LF.snap = true;
}
function lfFrame(ts) {
  if (!LST.full) { LF.raf = 0; return; }
  LF.raf = requestAnimationFrame(lfFrame);
  const dt = Math.min(0.1, LF.last ? (ts - LF.last) / 1000 : 0.016); LF.last = ts;
  const box = $('#trlines'); if (!box) return;
  if (box.children.length !== LF.n) lfMeasure();
  if (!AU.paused) highlightLine(AU.currentTime || 0);
  const i = Math.max(0, LST.curLine);
  if (!LF.drag && LF.manual && performance.now() - LF.release > 3500) LF.manual *= Math.exp(-dt / 0.28);
  const sc = !!LF.drag || Math.abs(LF.manual) > 4, pg = $('#lpage'); if (pg && pg.classList.contains('scrub') !== sc) pg.classList.toggle('scrub', sc);
  if (Math.abs(LF.manual) < 0.5 && !LF.drag) LF.manual = 0;
  const target = (LF.pos[i] || 0) - LF.anchor + LF.manual;
  if (LF.snap || reduced) { LF.y = target; LF.snap = false; }
  else LF.y += (target - LF.y) * (1 - Math.exp(-dt / (LF.drag ? 0.02 : 0.16)));
  if (Math.abs(target - LF.y) < 0.15) LF.y = target;
  const v = 'translate3d(0,' + (-LF.y).toFixed(2) + 'px,0)';
  if (box.style.transform !== v) box.style.transform = v;
}
function lfStart() { lfMeasure(true); if (!LF.raf) { LF.last = 0; LF.raf = requestAnimationFrame(lfFrame); } }
// Pochette en fond : ses couleurs, très floues, qui bougent lentement (une toile minuscule étirée : presque aucun calcul)
function lfPaintBg() {
  const c = $('#lfbg'), t = A.tome; if (!c || !t) return;
  const url = coverFor(t); if (!url) return;
  const im = new Image(); im.referrerPolicy = 'no-referrer';
  im.onload = () => { try { const x = c.getContext('2d'); x.clearRect(0, 0, 6, 9); x.drawImage(im, -1.5, 0, 9, 9); x.fillStyle = 'rgba(0,0,0,.36)'; x.fillRect(0, 0, 6, 9); c.classList.add('in'); } catch (e) {} };
  im.src = url;
}
function lfApplyStyle() {
  const p = $('#lpage'); if (!p) return;
  const st = lfStyle(); p.dataset.lfs = st;
  const n = $('#lfstn'); if (n) n.textContent = (LF_STYLES.find((x) => x[0] === st) || [])[1] || '';
  if (st === 'cover') lfPaintBg();
  requestAnimationFrame(() => { lfMeasure(true); });
}
document.addEventListener('pointerdown', (e) => {
  if (!LST.full || !e.target.closest('#ltrans') || e.target.closest('.lft, .lfb')) return;
  LF.drag = { y0: e.clientY, m0: LF.manual, moved: false }; LF.dragged = false;
});
// Souris : elle disparaît quand elle ne bouge plus ; en bougeant, elle fait revenir les commandes
let lfMouseT = 0;
document.addEventListener('mousemove', () => {
  const p = $('#lpage'); if (!p || !LST.full) return;
  p.classList.remove('nocur'); clearTimeout(lfMouseT);
  if (!p.classList.contains('ui')) lfUi(true);
  lfMouseT = setTimeout(() => { if (LST.full && !document.querySelector('.lft:hover, .lfb:hover')) p.classList.add('nocur'); }, 2200);
});
document.addEventListener('pointermove', (e) => {
  if (!LF.drag) return;
  const dy = e.clientY - LF.drag.y0;
  if (!LF.drag.moved && Math.abs(dy) > 8) LF.drag.moved = true;
  if (LF.drag.moved) { LF.manual = LF.drag.m0 - dy; e.preventDefault(); $('#lpage').classList.add('scrub'); }
}, { passive: false });
const lfUp = () => { if (!LF.drag) return; LF.dragged = LF.drag.moved; LF.drag = null; LF.release = performance.now(); };
document.addEventListener('pointerup', lfUp); document.addEventListener('pointercancel', lfUp);
addEventListener('resize', () => { if (LST.full) lfMeasure(); });

/* ---------- Mini-lecteur ---------- */
function paintMini() {
  if (LST.full && VIEW !== 'listen') exitFull();
  const m = $('#miniplayer'); if (!m) return;
  const show = !!A.tome && VIEW !== 'listen' && VIEW !== 'read';
  m.classList.toggle('on', show); document.body.classList.toggle('has-mini', show);
  if (!show) return;
  const s = A.series, playing = !AU.paused && !AU.ended;
  const key = A.tome.id;
  if (m.dataset.t !== key) {
    m.dataset.t = key;
    $('.mcov', m).innerHTML = covHTML(A.tome, s ? s.title : A.tome.title, '', { cls: 'sm' }); hydrateCovers(m);
    $('.mt', m).textContent = s ? s.title : A.tome.title;
  }
  $('.ms', m).textContent = A.tome ? (s && s.tomes.length > 1 ? fullTitle(A.tome) : 'Livre audio') : '';
  $('[data-au="toggle"]', m).innerHTML = playing ? I.pause : I.play;
  $('[data-au="toggle"]', m).setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
  paintMiniProgress();
}
function paintMiniProgress() { const m = $('#miniplayer'); if (!m || !m.classList.contains('on')) return; const d = AU.duration || 0; $('.mbar i', m).style.width = (d ? 100 * AU.currentTime / d : 0) + '%'; }

/* ---------- Actions ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-au]');
  if (!b) { const mp = e.target.closest('#miniplayer'); if (mp && A.tome) go({ v: 'listen', t: A.tome.id }); return; }
  e.stopPropagation();
  switch (b.dataset.au) {
    case 'toggle': toggle(); if (LST.full) lfUi(true); break;
    case 'back': seekBy(-SET.skipBack); if (LST.full) lfUi(true); break;
    case 'fwd': seekBy(SET.skipFwd); if (LST.full) lfUi(true); break;
    case 'prevch': prevChapter(); break;
    case 'nextch': nextChapter(); break;
    case 'speed': cycleSpeed(); break;
    case 'trtoggle': { const on = !$('#lpage').classList.contains('tr-on'); $('#lpage').classList.toggle('tr-on', on); b.setAttribute('aria-pressed', on); ls.set('cpc:trOn', on); if (on) { LST.scrolledAt = 0; paintTranscript(true); TR.kick(); } break; }
    case 'full': enterFull(); break;
    case 'lfstyle': { const k = LF_STYLES.findIndex((x) => x[0] === lfStyle()); ls.set('cpc:lfStyle', LF_STYLES[(k + 1) % LF_STYLES.length][0]); lfApplyStyle(); lfUi(true); break; }
    case 'fullexit': exitFull(); break;
    case 'lfsmall': case 'lfbig': { const n = Math.max(18, Math.min(56, lfSize() + (b.dataset.au === 'lfbig' ? 3 : -3))); ls.set('cpc:lfSize', n); $('#lpage').style.setProperty('--lf', n + 'px'); LST.scrolledAt = 0; highlightLine(AU.currentTime || 0, true); requestAnimationFrame(lfMeasure); lfUi(true); break; }
    case 'tron': setSet('transcribe', true); paintTranscript(true); TR.kick(); break;
    case 'retry': TR.fail = 0; TR.status = ''; paintTrStatus(); TR.kick(); break;
    case 'sleep':
      openSheet('<div class="phead"><b>Minuterie</b><button data-act="closesheet">OK</button></div><div class="cell">' +
        [[0, 'Désactivée'], [5, '5 minutes'], [15, '15 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 heure'], ['chapter', 'À la fin du chapitre']]
          .map(([v, l]) => '<button class="it" data-sleep="' + v + '"><span class="lb"><span>' + l + '</span></span>' +
            ((v === 'chapter' && A.sleepChapter) || (v === 0 && !A.sleepEnd && !A.sleepChapter) ? I.check.replace('<svg', '<svg width="20" height="20" style="color:var(--link)"') : '') + '</button>').join('') + '</div>');
      break;
    case 'chapters': {
      const items = A.chapters.length
        ? A.chapters.map((c, i) => ({ lab: c.title, sub: fmtTime(c.s), act: 'data-seek="' + c.s + '"', cur: c.s <= AU.currentTime + 0.5 && !(A.chapters[i + 1] && A.chapters[i + 1].s <= AU.currentTime + 0.5) }))
        : (A.series ? A.series.tomes : []).map((t) => ({ lab: fullTitle(t), sub: POS[t.id] ? (isDone(t, POS[t.id]) ? 'Écouté' : 'Il reste ' + fmtTime(POS[t.id].n - POS[t.id].p)) : '', act: 'data-chfile="' + t.id + '"', cur: A.tome && t.id === A.tome.id }));
      openSheet('<div class="phead"><b>Chapitres</b><button data-act="closesheet">OK</button></div><div class="cell">' +
        (items.length ? items.map((x) => '<button class="it" ' + x.act + '><span class="lb"><span' + (x.cur ? ' style="color:var(--link);font-weight:600"' : '') + '>' + esc(x.lab) + '</span>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span></button>').join('')
          : '<div class="it"><span class="lb"><span>Pas de chapitres dans ce fichier.</span></span></div>') + '</div>');
      break;
    }
  }
}, true);
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sleep], [data-seek], [data-chfile], #trlines .ln[data-s]'); if (!b) return;
  if (b.dataset.sleep != null) { const v = b.dataset.sleep; setSleep(v === 'chapter' ? 'chapter' : +v); closeSheet(); if (+v || v === 'chapter') toast(v === 'chapter' ? 'Arrêt à la fin du chapitre' : 'Arrêt dans ' + v + ' min'); return; }
  if (b.dataset.seek != null) { seekTo(+b.dataset.seek); closeSheet(); if (AU.paused) play(); return; }
  if (b.dataset.chfile) { bless(); closeSheet(); const t = TOMES.get(b.dataset.chfile); if (t) loadChapter(t, null, true); return; }
  if (b.dataset.s != null) {
    if (LST.full) { if (LF.dragged) { LF.dragged = false; return; } lfUi(!$('#lpage').classList.contains('ui')); return; }
    LST.scrolledAt = 0; seekTo(+b.dataset.s); if (AU.paused) play();
  }
});
// Plein écran : un toucher n'importe où sur le texte montre ou cache les commandes
document.addEventListener('click', (e) => {
  if (!LST.full || e.target.closest('.lft, .lfb, #trlines .ln[data-s]')) return;
  if (LF.dragged) { LF.dragged = false; return; }
  if (e.target.closest('#ltrans')) lfUi(!$('#lpage').classList.contains('ui'));
});

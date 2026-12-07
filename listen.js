/* Case par Case — listen.js : l'écran d'écoute d'un livre audio, le mini-lecteur et la retranscription affichée. */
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
        '</div>' +
        '<div class="lerr" id="lerr" hidden></div>' +
      '</div>' +
      '<div class="ltrans" id="ltrans"><div class="trstatus" id="trstatus"></div><div class="trlines" id="trlines"></div></div>' +
    '</div>';
  hydrateCovers(v); applyTint($('#lpage'), t.id);
  const bar = $('#lbar');
  bar.addEventListener('input', () => { LST.drag = true; const d = AU.duration || 0; $('#lcur').textContent = fmtTime(d * bar.value / 1000); $('#lleft').textContent = '-' + fmtTime(d - d * bar.value / 1000); bar.style.setProperty('--p', bar.value / 10 + '%'); });
  bar.addEventListener('change', () => { LST.drag = false; seekTo((AU.duration || 0) * bar.value / 1000); });
  const lines = $('#trlines');
  lines.addEventListener('scroll', () => { if (!LST.auto) LST.scrolledAt = Date.now(); }, { passive: true });
  LST.curLine = -1;
  paintPlayer(); paintTranscript(true);
}
function paintPlayer() {
  if (VIEW === 'listen' && $('#lplay')) {
    const playing = !AU.paused && !AU.ended;
    $('#lplay').innerHTML = A.loading ? '<span class="spin" style="width:26px;height:26px;border-width:3px"></span>' : playing ? I.pause : I.play;
    $('#lplay').setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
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
let LINES_C = { src: null, n: -1, lines: [] };
function trLines() {
  const segs = TR.segs;
  if (LINES_C.src === segs && LINES_C.n === segs.length) return LINES_C.lines;
  const out = []; let cur = null;
  for (const g of segs) {
    const tx = (g.text || '').trim(); if (!tx) continue;
    if (!cur) cur = { s: g.s, e: g.e, text: tx };
    else { cur.text += ' ' + tx; cur.e = g.e; }
    const end = /[.!?…»"]$/.test(cur.text) && !ABBR.test(cur.text);
    if (end || cur.text.length > 320) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  LINES_C = { src: segs, n: segs.length, lines: out };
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
}
function highlightLine(time, jump) {
  const box = $('#trlines'); if (!box) return;
  const segs = trLines(); if (!segs.length) return;
  let i = bsearch(segs.map((g) => g.s), time + 0.15);
  if (segs[i].s > time + 0.15) i = -1;
  if (i === LST.curLine && !jump) return;
  const els = box.children;
  if (LST.curLine >= 0 && els[LST.curLine]) els[LST.curLine].classList.remove('cur');
  LST.curLine = i;
  for (let k = 0; k < els.length; k++) els[k].classList.toggle('past', k < i);
  const el = i >= 0 ? els[i] : null;
  if (el) el.classList.add('cur');
  // Défilement automatique, sauf si on vient de faire défiler à la main
  if (el && Date.now() - LST.scrolledAt > 4000) {
    LST.auto = true;
    box.scrollTo({ top: Math.max(0, el.offsetTop - box.clientHeight * 0.32), behavior: jump || reduced ? 'auto' : 'smooth' });
    setTimeout(() => { LST.auto = false; }, 700);
  }
}

/* ---------- Mini-lecteur ---------- */
function paintMini() {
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
    case 'toggle': toggle(); break;
    case 'back': seekBy(-SET.skipBack); break;
    case 'fwd': seekBy(SET.skipFwd); break;
    case 'prevch': prevChapter(); break;
    case 'nextch': nextChapter(); break;
    case 'speed': cycleSpeed(); break;
    case 'trtoggle': { const on = !$('#lpage').classList.contains('tr-on'); $('#lpage').classList.toggle('tr-on', on); b.setAttribute('aria-pressed', on); ls.set('cpc:trOn', on); if (on) { LST.scrolledAt = 0; paintTranscript(true); TR.kick(); } break; }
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
  if (b.dataset.s != null) { LST.scrolledAt = 0; seekTo(+b.dataset.s); if (AU.paused) play(); }
});

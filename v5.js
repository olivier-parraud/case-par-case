/* SuGoy 5 — v5.js : la nouvelle interface, posée par-dessus l'appli (rien n'est retiré du reste).
   1. l'Accueil : la case où tu t'es arrêté, puis une bande en biais par rayon ;
   2. les couvertures qui voyagent d'un écran à l'autre ;
   3. le plein écran des livres audio : pochette et commandes d'un côté, texte de l'autre. */
'use strict';

/* ---------- 1. La case où tu t'es arrêté ----------
   En quittant un tome, on garde l'image de la case (ou de la plus grande case de la page) : c'est elle qui ouvre l'Accueil. */
const UNE5 = { id: null, url: '' };
function une5Keep() {
  const pg = S.cur, t = S.tome; if (!pg || !pg.cv || !t || pg.cv.width < 40 || seriesType(t.s) === 'livre') return;
  const W = pg.cv.width, H = pg.cv.height, list = pg.list || [];
  let r = S.mode === 'panel' && list.length > 1 ? list[S.panel] : null;
  if (!r) for (const p of list) if (p.w * p.h < W * H * 0.8 && p.w * p.h > W * H * 0.06 && (!r || p.w * p.h > r.w * r.h)) r = p;
  if (!r) r = { x: 0, y: 0, w: W, h: Math.min(H, W * 1.1) };
  const w = Math.min(1100, Math.round(r.w)), h = Math.round(w * r.h / r.w); if (w < 80 || h < 60) return;
  try {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(pg.cv, r.x, r.y, r.w, r.h, 0, 0, w, h);
    UNE5.id = t.id; UNE5.url = c.toDataURL('image/jpeg', 0.84);
    c.toBlob((b) => { if (b) idbPut('covers', 'une5', { id: t.id, b }).catch(() => {}); c.width = c.height = 1; }, 'image/jpeg', 0.84);
  } catch (e) {}
}
const _closeReader5 = closeReader;
closeReader = function () { try { une5Keep(); } catch (e) {} _closeReader5(); };
idbGet('covers', 'une5').then((x) => { if (x && x.b && !UNE5.url) { UNE5.id = x.id; UNE5.url = URL.createObjectURL(x.b); une5Paint(); } }).catch(() => {});

function une5Paint() {
  const el = $('#v-home .u5art'); if (!el) return;
  const img = $('.u5case', el), on = UNE5.url && el.dataset.t === UNE5.id;
  el.classList.toggle('case', !!on);
  if (on && img.getAttribute('src') !== UNE5.url) { img.onload = () => img.classList.add('in'); img.src = UNE5.url; }
}

/* ---------- L'Accueil ---------- */
const V5BRAND = '<span class="v5brand"><svg viewBox="0 0 34 30" aria-hidden="true"><path d="M2 2h11l-4 26H2zM16 2h6l-4 26h-6zM25 2h7v26H21z" fill="currentColor"/></svg>SuGoy</span>';
const long5 = (n) => (n.length > 18 || /\S{13}/.test(n) ? ' lg' : '');
function une5HTML(lr) {
  const { t, p, s } = lr, part = seriesType(s.id), au = isAudio(t), ev = part === 'comics' && s.event ? eventOfSeries(s) : null;
  const name = ev ? ev.name : s.title, go5 = { 'Tome suivant': 'Lire la suite', 'Chapitre suivant': 'Écouter la suite', 'Reprendre l’écoute': 'Reprendre l’écoute' }[lr.label] || lr.label || 'Continuer';
  return '<section class="u5 amb-' + (AMB_OF[part] || 'b') + '"><button class="u5art" data-open="' + t.id + '" data-t="' + t.id + '" aria-label="' + esc(go5 + ' ' + name) + '">' +
      bgCover(t, name) + '<img class="u5case" alt="" draggable="false"></button>' +
    '<div class="u5tx"><h1 class="u5t' + long5(name) + '">' + esc(name) + '</h1>' +
      '<p>' + esc([t.title !== name ? t.title : '', progressInfo(t, p)].filter(Boolean).join(', ').replace(/, Page /, ', page ').replace(/, Il reste/, ', il reste')) + '</p>' +
      (p ? '<span class="u5bar"><i style="transform:scaleX(' + pct(p) / 100 + ')"></i></span>' : '') +
      '<div class="u5act"><button class="u5go press" data-open="' + t.id + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>' + esc(go5) + '</button>' +
      '<button class="u5lk press" ' + seriesHref(s) + '>' + (ev ? 'L’ordre de lecture' : au ? 'Le livre' : 'La série') + CHEV + '</button></div></div></section>';
}
function band5HTML(p) {
  const list = partSeries(p); if (!list.length) return '';
  const cards = [];
  for (const s of lastTouchedSeries(list)) {
    if (cards.length >= 12) break;
    const n = nextTome(s), started = lastTouched(s) > 0;
    if (started && !n.done && n.t) cards.push(tomeCard(n.t, s, n.t.title !== s.title ? n.t.title : progressInfo(n.t, n.p)));
    else cards.push(card(s, s.audio ? 'Livre audio' : plural(s.tomes.length, unitOf(s) || 'tome')));
  }
  return '<section class="b5 amb-' + AMB_OF[p] + '"><div class="stars"></div><div class="b5h"><h2>' + PART_NAME[p] + '</h2>' +
    '<button class="b5m press" data-tab="' + p + '" aria-label="Tout voir, ' + PART_NAME[p] + '">Tout voir' + CHEV + '</button></div><div class="ctrow">' + cards.join('') + '</div></section>';
}
const _renderAccueil5 = renderAccueil;
renderAccueil = function () {
  const v = $('#v-home');
  if (!LIB || !LIB.series || !LIB.series.length) { v.classList.remove('v5'); _renderAccueil5(); return; }
  v.classList.add('v5');
  const lr = lastReadAll(), note = installBanner() + statusBanner(), x = [...$$('.h5 .ctrow', v)].map((r) => r.scrollLeft), y = v.scrollTop;
  let h = '<div class="h5' + (lr ? '' : ' none') + '"><div class="h5top">' + V5BRAND + settingsBtn() + '</div>' + (lr ? une5HTML(lr) : '') +
    (note ? '<div class="h5note">' + note + '</div>' : '') + PARTS3.map(([p]) => band5HTML(p)).join('');
  const wl = wishList().filter((w) => !ownedSid(w)), nDl = allSeries().filter((s) => seriesStats(s).pinned).length;
  if (wl.length || nDl) h += '<section class="b5 last amb-n"><div class="b5h"><h2>' + (wl.length ? 'Ma liste' : 'Sur cet appareil') + '</h2>' + (wl.length ? '<button class="b5m press" data-tab="list">Tout voir' + CHEV + '</button>' : '') + '</div>' +
    (wl.length ? '<div class="ctrow">' + wl.slice(0, 12).map((w) => { keep(w); return '<button class="ctcard press" data-item="' + esc(w.key) + '">' + catCov(w) + '<span class="t">' + esc(w.title) + '</span><span class="s">' + esc(w.who || typeLabel(w.type)) + '</span></button>'; }).join('') + '</div>' : '') +
    (nDl ? '<button class="ctline press" data-go="lib" data-f="dl">' + IC.dl + '<span>Téléchargés sur cet appareil</span><b>' + nDl + '</b>' + CHEV + '</button>' : '') + '</section>';
  v.innerHTML = h + '</div>'; hydrateCovers(v); une5Paint();
  if (y) v.scrollTop = y;
  [...$$('.h5 .ctrow', v)].forEach((r, i) => { if (x[i]) r.scrollLeft = x[i]; });
};

/* ---------- 2. Les couvertures qui voyagent ----------
   La couverture touchée garde son identité d'un écran à l'autre : elle grandit jusqu'à sa place, puis y revient au retour.
   Tout passe par les transitions du navigateur ; un nouveau toucher termine aussitôt celle en cours. */
const FLY = { el: null, at: 0, stack: [] };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-open],[data-series],[data-event],[data-hero],#miniplayer'); if (!b) { FLY.el = null; return; }
  FLY.el = b.matches('.u5art') ? b : b.matches('.u5go') ? $('#v-home .u5art') : $('.cov', b) || $('.mcov', b); FLY.at = performance.now();
}, true);
const shown5 = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 20 && r.bottom > 40 && r.top < innerHeight - 30 && r.right > 8 && r.left < innerWidth - 8; };
const idOf5 = (el) => { const c = el && (el.matches('.cov,.u5art') ? el : $('.cov', el)); return c ? c.dataset.c || c.dataset.t || '' : ''; };
const same5 = (a, b) => { if (!a || !b) return false; if (a === b) return true; const x = TOMES.get(a), y = TOMES.get(b); return !!x && !!y && x.s === y.s; };
function find5(id, view) {
  if (view === 'read') return $('#reader');
  const root = $('#v-' + view); if (!root || !id) return null;
  if (view === 'listen') return $('#lcov');
  if (view === 'home') { const u = $('.u5art', root); if (u && u.dataset.t === id && shown5(u)) return u; }
  const l = $$('.cov[data-c]', root).filter((c) => same5(c.dataset.c, id) && shown5(c));
  return l.find((c) => c.dataset.c === id) || l[0] || null;
}
const _transition5 = transition;
transition = function (kind, fn) {
  const opening = kind === 'push' || kind === 'open', closing = kind === 'pop' || kind === 'close';
  if (reduced || !document.startViewTransition || document.hidden || (!opening && !closing)) { _transition5(kind, fn); return; }
  const from = VIEW; let src = null, id = '';
  if (opening) {
    src = performance.now() - FLY.at < 700 && shown5(FLY.el) ? FLY.el : null; id = idOf5(src);
    FLY.stack.push(id); if (FLY.stack.length > 40) FLY.stack.shift();
  } else {
    id = FLY.stack.pop() || ''; if (from === 'read' && S.tome) id = S.tome.id;
    src = id ? find5(id, from) : null; if (src && from !== 'read' && !shown5(src)) src = null;
  }
  FLY.el = null;
  if (!src || !id) { _transition5(kind, fn); return; }
  const root = document.documentElement, unname = () => { for (const el of $$('.fly5, .fly5r')) el.classList.remove('fly5', 'fly5r'); }, clear = () => { unname(); root.classList.remove('vt5', 'vt5r'); };
  const rd = kind === 'open' || from === 'read', nm = rd ? 'fly5r' : 'fly5'; // vers la lecture, la couverture devient la page elle-même
  clear(); if (src.id !== 'reader') src.classList.add(nm);
  _transition5(kind, () => {
    unname();
    fn();
    const to = find5(id, VIEW);
    if (to && (to.id === 'reader' || shown5(to))) { root.classList.add('vt5'); root.classList.toggle('vt5r', rd); if (to.id !== 'reader') to.classList.add(nm); }
  });
  clearTimeout(FLY.t); FLY.t = setTimeout(clear, 700);
};

/* ---------- 3. Livres audio en plein écran : pochette et texte ---------- */
LF_STYLES.unshift(['split', 'Pochette et texte']);
if (!ls.get('cpc:v5lf', 0)) { try { localStorage.setItem('cpc:v5lf', '1'); localStorage.setItem('cpc:lfStyle', '"split"'); } catch (e) {} }
const _renderListen5 = renderListen;
renderListen = function (r) {
  _renderListen5(r);
  const sub = $('#lpage .lsub'); if (sub && !$('.lf5s', sub)) sub.insertAdjacentHTML('beforeend', '<button class="lchip lf5s press" data-au="lfsmall" aria-label="Texte plus petit">A−</button><button class="lchip lf5s press" data-au="lfbig" aria-label="Texte plus grand">A+</button>');
};

// Sur l'Accueil, la barre du haut flotte au-dessus de l'image
const _showView5 = showView;
showView = function (v) { _showView5(v); document.body.classList.toggle('home5', v === 'home'); if (v === 'home') une5Paint(); };
if (VIEW === 'home') { document.body.classList.add('home5'); if (LIB) renderAccueil(); }

// Ouvrir et refermer très vite pouvait laisser la lecture affichée alors qu'on était revenu en arrière : on remet l'écran attendu
let settle5 = 0;
addEventListener('popstate', () => { clearTimeout(settle5); settle5 = setTimeout(() => { const r = history.state || { v: 'home' }; if (r.v && r.v !== VIEW && !document.hidden) apply(r); }, 450); });

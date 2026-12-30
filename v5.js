/* SuGoy 5 — v5.js : la nouvelle interface, posée par-dessus l'appli (rien n'est retiré du reste).
   1. l'Accueil : la case où tu t'es arrêté, puis une bande en biais par rayon ;
   2. les couvertures qui voyagent d'un écran à l'autre ;
   3. le plein écran des livres audio : pochette et commandes d'un côté, texte de l'autre ;
   4. les rayons : Manga, Comics (sept vues), Livres ;  5. les fiches, guides, événements et personnages. */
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


/* ---------- 4. Les rayons ---------- */
const ARW5 = '<svg class="ar5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const OK5 = '<span class="ok5" title="Lu">' + ICX.check + '</span>';
const hash5 = (t) => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const PAL5 = [['#8c1c1c', '#120d14'], ['#1f4fa8', '#0b1330'], ['#0f5d63', '#08252b'], ['#5a2ea6', '#150a2e'], ['#b5521c', '#1c1210'], ['#34406b', '#0d1226']];
const lum5 = (h) => { const n = parseInt(String(h).slice(1), 16); return (0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255)) / 255; };
// Les petits mots de l'ancienne interface : plus de points médians, de flèches ni de « Voir › » partout
function clean5(root) {
  const R = root || document;
  for (const el of $$('.snn', R)) el.textContent = String(+el.textContent || el.textContent);
  for (const el of $$('.evst .ck, .hxst .ck', R)) { const t = el.textContent; if (t) el.textContent = t[0].toLowerCase() + t.slice(1); }
  for (const el of $$('.hxb .bt', R)) el.textContent = el.textContent.replace(/^(\S+(?: la suite)?) · .+ · (.+)$/, '$1 $2');
  for (const el of $$('.ck, .voir, .ctlink, .czlk, .bt, .gcred, .ctout, .kick, .k, .pheadtx, .grow small, .s, .seg button, .lb small, .hd span, .meta, .who, .foot', root || document)) for (const n of el.childNodes) {
    if (n.nodeType !== 3) continue; const a = n.nodeValue; if (!/[·›→←↗]/.test(a)) continue;
    n.nodeValue = a.replace(/\s*·?\s*(Voir|Dans l’ordre)\s*›/g, '').replace(/\s*[›→↗]\s*$/g, '').replace(/^\s*←\s*/, '').replace(/\s*›\s*/g, ', ').replace(/\s+·\s+/g, el.matches('.bt') ? ' ' : ', ').replace(/^\s*,\s*/, n.previousSibling ? ', ' : '').replace(/^, Page /, ', page ').replace(/^, Encore /, ', encore ');
  }
}
const _hydrateCovers5 = hydrateCovers;
hydrateCovers = function (root) { clean5(root); _hydrateCovers5(root); };
const _bgCover5 = bgCover;
bgCover = function (t, label, cls) {
  if (/\btp\b/.test(cls || '')) return '<div class="f5c">' + covHTML(t, label || '') + '</div>'; // la couverture d'une fiche
  if (/\bbn\b/.test(cls || '')) return '';                                                     // plus d'image floue derrière les rayons
  if (/\btl\b/.test(cls || '')) return '<span class="pile5">' + covHTML(t, label || '') + '</span>';
  return _bgCover5(t, label, cls);
};
secHead = function (label, right, cls) { return '<div class="cth' + (cls ? ' ' + cls : '') + '"><h2>' + label + '</h2>' + (right || '') + '</div>'; };
phoneHead = function (title) { return '<div class="cthead"><span class="cthead-t">' + esc(title || '') + '</span>' + settingsBtn() + '</div>'; };

SUBS.comics = [['edit', 'Séries'], ['events', 'Événements'], ['perso', 'Personnages'], ['chrono', 'Chronologie'], ['runs', 'Runs'], ['kiosk', 'Magazines'], ['tout', 'Toutes']];
function subs5(p, cur) {
  return '<nav class="sub5" aria-label="' + PART_NAME[p] + '">' + SUBS[p].map(([k, l]) => '<button class="press" data-c5="' + k + '" data-p="' + p + '"' + (k === cur ? ' aria-current="page"' : '') + '>' + l + '</button>').join('') + '</nav>';
}
partHead = function (p, list, cur) {
  return '<div class="s5"><h1>' + PART_NAME[p] + '</h1>' + (p === 'comics' ? '' : '<p>' + plural(list.length, p === 'livre' ? 'livre' : 'série') + '</p>') + '</div>' + subs5(p, cur);
};
const comHead5 = (cur) => partHead('comics', partSeries('comics'), cur);
let fade5 = false;
const _kindFor5 = kindFor;
kindFor = function (a, b) { return fade5 ? 'fade' : _kindFor5(a, b); };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-c5]'); if (!b) return;
  const k = b.dataset.c5, p = b.dataset.p;
  if (b.hasAttribute('aria-current')) { const v = $('#v-' + VIEW); if (v) v.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
  if (p === 'manga' && k === 'dec') { DPART = 'manga'; go({ v: 'discover', from: 'Manga' }); return; }
  const x = b.parentNode.scrollLeft; LPART = p; PART = p;
  fade5 = true;
  try { go(p === 'comics' && k === 'chrono' ? { v: 'chrono' } : p === 'comics' && (k === 'perso' || k === 'kiosk') ? { v: 'persos', c: k } : { v: 'lib', p, sub: k }, true); } finally { fade5 = false; }
  setTimeout(() => sub5At(x), 0);
});
// l'onglet choisi reste sous les yeux
function sub5At(x) {
  const v = $('#v-' + VIEW), n = v && $('.sub5', v), c = n && $('[aria-current]', n); if (!c) return;
  if (x != null) n.scrollLeft = x;
  const to = c.offsetLeft - n.clientWidth / 2 + c.offsetWidth / 2;
  if (n.scrollWidth > n.clientWidth + 2) n.scrollTo({ left: to, behavior: x != null && !reduced ? 'smooth' : 'auto' });
}
const _showView5b = showView;
showView = function (v) { _showView5b(v); requestAnimationFrame(() => sub5At(null)); };

/* Comics › Séries : les guides d'abord, puis chaque éditeur avec ses dossiers, et les collections */
comicsEditBody = function (list) {
  const sub = (route() || {}).sub;
  if (sub === 'events') return events5();
  if (sub === 'runs') return runTiles(list) || '<div class="empty"><h2>Pas encore de run</h2><span>Quand une série de ton Drive suit un auteur (« Venom par Donny Cates »), elle apparaît ici.</span></div>';
  return '<section class="ctsec">' + secHead('Guides de lecture') + '<div class="coltiles row5">' + guideTiles() + '</div></section>' + comicsBody(list, true).join('') +
    '<section class="ctsec">' + secHead('Collections') + '<div class="coltiles">' + collTiles() + '</div></section>';
};

/* Comics › Événements : les incontournables en grand, puis tous les autres par décennie */
let EH5 = '';
const TOP5 = ['King in Black', 'Secret Wars', 'Civil War', 'House of M', 'Secret Invasion', 'Infinity', 'Avengers vs X-Men', 'Age of Apocalypse', 'Spider-Verse', 'Absolute Carnage', 'World War Hulk', 'Siege'];
// Les héros au centre des événements que tu n'as pas encore
const HEV5 = { 'Contest of Champions': ['Avengers', 'X-Men'], 'Infinity Gauntlet': ['Cosmique', 'Avengers'], 'Infinity War': ['Cosmique', 'Avengers'], 'Croisade cosmique': ['Cosmique', 'Avengers'], 'Avengers Disassembled': ['Avengers'],
  'House of M': ['X-Men', 'Avengers'], 'Civil War': ['Captain America', 'Iron Man', 'Spider-Man', 'Avengers'], 'World War Hulk': ['Hulk'], 'Secret Invasion': ['Avengers'], 'Siege': ['Avengers', 'Thor'], 'Fear Itself': ['Thor', 'Captain America', 'Avengers'], 'Avengers vs X-Men': ['Avengers', 'X-Men'],
  'Age of Ultron': ['Avengers'], 'Infinity': ['Avengers', 'Cosmique'], 'Original Sin': ['Avengers', 'Thor'], 'Secret Wars': ['Avengers', 'Fantastic Four'], 'Civil War II': ['Iron Man', 'Avengers'], 'The Clone Conspiracy': ['Spider-Man'], 'Inhumans vs X-Men': ['X-Men'], 'Secret Empire': ['Captain America', 'Avengers'],
  'Infinity Wars': ['Cosmique'], 'Spider-Geddon': ['Spider-Man'], 'War of the Realms': ['Thor', 'Avengers'], 'House of X': ['X-Men'], 'Absolute Carnage': ['Venom', 'Spider-Man'], 'King in Black': ['Venom', 'Spider-Man'] };
function heroesOf5(e) { const m = typeof EVM !== 'undefined' && EVM.find((x) => x.n === e.name); return new Set([...(e.ev ? e.ev.heroes : []), ...(m ? m.h : []), ...(HEV5[e.name] || [])]); }
function events5() {
  const cx = buildComics(), L = chronoFil('marvel').filter((e) => e.kind !== 'Magazine' && e.kind !== 'Série'), dc = cx.events.filter((e) => e.pub === 'DC').map((ev) => chronoEntry({ name: ev.name, year: ev.year, core: 0, by: '', ev }));
  const cnt = new Map(); for (const e of L) for (const h of heroesOf5(e)) cnt.set(h, (cnt.get(h) || 0) + 1);
  const hs = [...cnt].sort((a, b) => b[1] - a[1] || natural(a[0], b[0])).slice(0, 10).map((x) => x[0]); if (EH5 && !hs.includes(EH5)) EH5 = '';
  const ok = (e) => !EH5 || heroesOf5(e).has(EH5);
  const cell = (e) => { const [k, txt] = chState(e), alt = (EVENT_INFO[e.name] || {}).alt;
    return '<button class="e5 press ' + k + '" ' + e.go + '>' + chCov(e, k) + '<b>' + esc(e.name) + '</b><small>' + esc([e.year, k === 'nd' ? 'Non dispo' : k === 'lu' ? 'Lu' : k === 'part' ? 'En cours' : alt || ''].filter(Boolean).join(', ')) + '</small></button>'; };
  let h = '<div class="chips5" role="group" aria-label="Filtrer par héros">' + ['', ...hs].map((x) => '<button class="press" data-eh5="' + esc(x) + '" aria-pressed="' + (x === EH5) + '">' + esc(x || 'Tous') + '</button>').join('') + '</div>';
  if (!EH5) {
    const own = L.filter((e) => !e.absent), top = [...TOP5.map((n) => own.find((e) => e.name === n)).filter(Boolean), ...own.filter((e) => !TOP5.includes(e.name)).sort((a, b) => b.have - a.have)].slice(0, 9);
    if (top.length) h += '<section class="ctsec">' + secHead('Les incontournables') + '<div class="ev5row">' + top.map((e) => { const c = PAL5[hash5(e.name) % 6];
      return '<button class="ev5 press" ' + e.go + ' style="--a:' + c[0] + ';--b:' + c[1] + '"><span class="n">' + esc(e.name) + '</span><span class="y">' + e.year + '<br>' + plural(e.have, 'numéro') + '</span>' + covHTML(coverTome(chTarget(e)), '') + '</button>'; }).join('') + '</div></section>';
  }
  const sec = (t, l) => (l.length ? '<section class="ctsec">' + secHead(t) + '<div class="ctgrid">' + l.map(cell).join('') + '</div></section>' : '');
  for (const [t, a, b] of [['Années 60 et 70', 0, 1979], ['Années 80', 1980, 1989], ['Années 90', 1990, 1999], ['Années 2000', 2000, 2009], ['Années 2010', 2010, 2019], ['Années 2020', 2020, 2029]]) h += sec(t, L.filter((e) => e.year >= a && e.year <= b && ok(e)));
  if (!EH5) h += sec('DC', dc);
  if (!EH5 && partSeries('comics').some((x) => x.event)) h += '<div class="gfootrow"><button class="btn soft press" data-coll="Événements" data-pub="marvel" data-folder="Événements"><span class="bt">Ouvrir le dossier Événements</span></button></div>';
  setTimeout(() => { if (VIEW === 'lib') wantNdCovers($('#v-lib')); }, 0);
  return h;
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-eh5]'); if (!b) return; EH5 = b.dataset.eh5; const n = b.parentNode.scrollLeft; renderLib(route()); const c = $('#v-lib .chips5'); if (c) c.scrollLeft = n; });

/* Comics › Personnages : un bandeau en biais par héros, à ses couleurs */
pcardHTML = function (h) {
  const c = HERO_COLORS[h.name] || PAL5[hash5(h.name) % 6].concat('#07070a'), a = c[1], face = heroFace(h);
  return '<button class="hero5 press" data-hero="' + esc(h.name) + '" data-q="' + esc(ckey(h.name)) + '" style="--a:' + a + ';--b:' + c[2] + ';color:' + (lum5(a) > 0.5 ? '#0b0b0f' : '#fff') + '"><span class="n">' + esc(h.name) + '</span><span class="y">' + plural(h.items.length, 'série') + '</span>' + (face ? covHTML(face, '') : '') + '</button>';
};
const _renderPersos5 = renderPersos;
renderPersos = function (r) {
  const c = r.c || 'perso', v = $('#v-persos'), cx = buildComics();
  if (c === 'saga') { _renderPersos5(r); return; }
  let h = phoneHead('Comics') + '<div class="page ctpage">' + comHead5(c);
  const inK = new Set(cx.kiosk.flatMap((x) => x.items.map((y) => y.id))), shelves = [...cx.kiosk], more = partSeries('comics').filter((x) => x.mag && !inK.has(x.id));
  if (more.length) shelves.push({ k: 'Autour d’un héros', items: more });
  if (c === 'kiosk') {
    h += shelves.map((sh) => '<section class="ctsec">' + secHead(/^sans date$/i.test(sh.k) ? 'Les revues' : esc(sh.k)) + '<div class="kiosk5">' + sh.items.map((s) => {
      const n = nextTome(s), i = Math.max(0, s.tomes.indexOf(n.t)), st = seriesStats(s), l = s.tomes.slice(i, i + 5); while (l.length < 5 && s.tomes[l.length] && !l.includes(s.tomes[l.length])) l.push(s.tomes[l.length]);
      return '<button class="fan5 press" data-series="' + s.id + '"><span class="fc">' + l.map((t, j) => '<span style="--i:' + j + '">' + covHTML(t, t.title) + '</span>').reverse().join('') + '</span><b>' + esc(s.title) + '</b><small>' + (st.done ? st.done + ' lu' + (st.done > 1 ? 's' : '') + ' sur ' + st.n : plural(st.n, 'numéro')) + '</small></button>';
    }).join('') + '</div></section>').join('') || '<div class="empty"><h2>Pas de magazine</h2><span>Tes revues (Marvel Icons, Strange…) apparaîtront ici.</span></div>';
  } else {
    const hs = myHeroes(), dc = (x) => x.pub === 'DC', sec = (t, l) => (l.length ? '<section class="ctsec">' + secHead(t) + '<div class="heros5">' + l.map(pcardHTML).join('') + '</div></section>' : '');
    h += '<label class="find5">' + I.search + '<input type="search" id="pxq" placeholder="Chercher un personnage" aria-label="Chercher un personnage" autocomplete="off" spellcheck="false"></label>' +
      sec('Marvel', hs.filter((x) => /^Marvel/.test(x.pub))) + sec('DC', hs.filter(dc)) + sec('Indés', hs.filter((x) => !/^Marvel/.test(x.pub) && !dc(x))) + '<p class="none5" hidden>Aucun personnage à ce nom.</p>';
  }
  v.innerHTML = h + '</div>'; hydrateCovers(v);
  const q = $('#pxq', v);
  if (q) q.addEventListener('input', () => {
    const k = ckey(q.value); let n = 0;
    for (const s of $$('.ctsec', v)) { let m = 0; for (const el of $$('.hero5', s)) { el.hidden = !!k && !el.dataset.q.includes(k); if (!el.hidden) m++; } s.hidden = !m; n += m; }
    $('.none5', v).hidden = !!n;
  });
};

/* Comics › Chronologie : une ligne du temps, « Tu en es là » en évidence */
const _renderChrono5 = renderChrono;
renderChrono = function () {
  const v = $('#v-chrono');
  if (!LIB || !partSeries('comics').length) { _renderChrono5(); return; }
  const cx = buildComics(), hs = myHeroes(); if (CHFIL !== 'marvel' && !cx.heroes.some((x) => x.name === CHFIL)) CHFIL = 'marvel';
  const list = chronoFil(CHFIL), hero = CHFIL !== 'marvel' && cx.heroes.find((x) => x.name === CHFIL), pers = CH_PER[hero && /dc/i.test(hero.pub || '') ? 'dc' : 'marvel'];
  const owned = list.filter((e) => !e.absent), last = owned.slice().sort((a, b) => b.st.last - a.st.last)[0], cur = last && last.st.last ? last : owned.find((e) => e.st.state !== 'lu') || owned[0];
  let h = phoneHead('Chronologie') + '<div class="page ctpage">' + comHead5('chrono') + '<div class="chips5" role="group" aria-label="Le fil à suivre">' + [['marvel', 'Univers Marvel']].concat(hs.map((x) => [x.name, x.name])).map(([k, l]) => '<button class="press" data-fil5="' + esc(k) + '" aria-pressed="' + (k === CHFIL) + '">' + esc(l) + '</button>').join('') + '</div>';
  const row = (e, same) => {
    const here = cur && e.key === cur.key, [k, txt] = chState(e), alt = (EVENT_INFO[e.name] || {}).alt, tg = here ? chTarget(e) : null, n = tg ? nextTome(tg) : null, gm = here && CT_EVENT_GUIDE[e.name];
    return '<li class="' + k + (here ? ' now' : '') + (same ? ' same' : '') + '"><span class="yr">' + e.year + '</span><div class="bx"><button class="t5 press" ' + e.go + '>' + chCov(e, k) + '<span class="tl"><b>' + esc(e.name) + '</b>' + (alt ? '<i>' + esc(alt) + '</i>' : '') + '<small>' + esc(here ? (e.st.last ? 'Tu en es là' : 'Pour commencer') + ', ' + (e.st.done ? e.st.done + ' lu' + (e.st.done > 1 ? 's' : '') + ' sur ' + e.st.n : plural(e.have, 'numéro')) : txt.replace(/ · /g, ', ')) + '</small></span></button>' +
      (n ? '<span class="go5"><button class="u5go press" data-open="' + n.t.id + '"' + (n.done ? ' data-at="start"' : '') + '>' + PLAY5 + (n.p ? 'Continuer' : 'Commencer') + '</button>' + (gm ? '<button class="u5lk press" data-guide="' + esc(gm[0]) + '">Guide de lecture</button>' : '') + '</span>' : '') + '</div></li>';
  };
  for (const p of pers) { const l = list.filter((e) => e.year >= p[2] && e.year <= p[3]); if (l.length) h += '<section class="ctsec per5">' + secHead(esc(p[0])) + '<p>' + esc(p[1].replace(' – ', ' à ')) + '</p><ol>' + l.map((e, i) => row(e, i && l[i - 1].year === e.year)).join('') + '</ol></section>'; }
  v.innerHTML = h + '<a class="gcred" href="https://comics-tracker.net/" target="_blank" rel="noopener">Les périodes viennent de Comics Tracker</a></div>'; hydrateCovers(v); wantNdCovers(v);
};
const PLAY5 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
document.addEventListener('click', (e) => { const b = e.target.closest('[data-fil5]'); if (!b) return; CHFIL = b.dataset.fil5; ls.set('cpc:chfil', CHFIL); const x = b.parentNode.scrollLeft; renderChrono(); const c = $('#v-chrono .chips5'); if (c) c.scrollLeft = x; const v = $('#v-chrono'); v._key = viewKey(route()); });

/* ---------- 5. Fiches ---------- */
// L'ordre de lecture en serpent : de gauche à droite, puis de droite à gauche, avec des flèches
snakeRows = function (cells, per) {
  return '<div class="snake5" style="--per:' + per + '">' + cells.map((c, i) => {
    const r = Math.floor(i / per), k = i % per, back = r % 2, d = i === cells.length - 1 ? '' : k === per - 1 ? 'd' : back ? 'l' : 'r';
    return '<div class="sc5' + (d ? ' ' + d : '') + '" style="grid-area:' + (r + 1) + '/' + (back ? per - k : k + 1) + '">' + c + (d ? ARW5 : '') + '</div>';
  }).join('') + '</div>';
};
const _fillSnakes5 = fillSnakes;
fillSnakes = function (root) {
  if (root && root.id === 'tomeList' && root.closest('.sh')) root.closest('.page').append(root); // les tomes prennent toute la largeur, sous la fiche
  _fillSnakes5(root);
};
evHead = function (year, left, right) { return '<div class="f5h">' + left + right + '</div>'; };
const _renderSeries5 = renderSeries;
renderSeries = function (sid) {
  _renderSeries5(sid);
  const v = $('#v-series'), s = seriesOf(sid), r = v && $('.shr', v); if (!s || !r) return;
  const st = seriesStats(s), k = [...r.children].filter((x) => x.matches('.ck:not(.shlus):not(.shmove)')), l = $('.shlus', r), mv = $('.shmove', r);
  if (k[1]) k[1].remove();
  if (l) l.textContent = st.done ? st.done + ' lu' + (st.done > 1 ? 's' : '') + ' sur ' + plural(st.n, unitOf(s) || 'tome') : plural(st.n, unitOf(s) || 'tome');
  if (mv) mv.textContent = 'Ranger ailleurs';
};
// Passer par ces rayons depuis les anciens boutons mène aux nouvelles vues
document.addEventListener('click', (e) => { const b = e.target.closest('[data-evall]'); if (!b) return; e.stopImmediatePropagation(); go({ v: 'lib', p: 'comics', sub: 'events' }); }, true);

// Un guide dont tu n'as encore aucun album : une couverture dessinée plutôt qu'un trou
const _guideTiles5 = guideTiles;
let gt5 = { k: null, h: '' };
guideTiles = function () {
  const h = _guideTiles5(); if (gt5.k === h) return gt5.h;
  const d = document.createElement('template'); d.innerHTML = h;
  for (const b of d.content.querySelectorAll('.coltile')) if (!b.querySelector('.pile5')) b.insertAdjacentHTML('afterbegin', '<span class="pile5">' + covHTML(null, (b.querySelector('.ctn2 b') || b).textContent) + '</span>');
  gt5 = { k: h, h: d.innerHTML }; return gt5.h;
};
for (const b of $$('#rDir button')) b.textContent = b.dataset.dir === 'rtl' ? 'Manga' : 'BD';

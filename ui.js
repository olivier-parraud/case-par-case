/* SuGoy — ui.js : écrans (Bibliothèque, Série, Découvrir, Recherche, Fiche, Ma liste, Réglages),
   barre d'onglets, barre latérale, transitions, téléchargements et démarrage. */
'use strict';

const I = {
  head: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="7" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="7" rx="1.8"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/></svg>',
  back15: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 3.5V8h4.5"/><text x="12" y="15.6" text-anchor="middle" font-size="8.2" font-weight="700" fill="currentColor" stroke="none" font-family="-apple-system,system-ui,sans-serif">15</text></svg>',
  fwd30: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M21 3.5V8h-4.5"/><text x="12" y="15.6" text-anchor="middle" font-size="8.2" font-weight="700" fill="currentColor" stroke="none" font-family="-apple-system,system-ui,sans-serif">30</text></svg>',
  prevch: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2.4v14H6zM20 5.6v12.8a.8.8 0 0 1-1.2.7L9.6 12.7a.8.8 0 0 1 0-1.4l9.2-6.4a.8.8 0 0 1 1.2.7z"/></svg>',
  nextch: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.6 5H18v14h-2.4zM4 5.6v12.8a.8.8 0 0 0 1.2.7l9.2-6.4a.8.8 0 0 0 0-1.4L5.2 4.9A.8.8 0 0 0 4 5.6z"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  quote: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 11h16M4 16h10"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  lib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM16.5 4.5l3.6-.9 3.4 15.6-3.6.9z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M10 3.5l1.9 5.1 5.1 1.9-5.1 1.9L10 17.5l-1.9-5.1L3 10.5l5.1-1.9z"/><path d="M18 14.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/></svg>',
  mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.7 12.3a1 1 0 0 1-1.4 1.4L12 13.4l-2.3 2.3a1 1 0 0 1-1.4-1.4l2.3-2.3-2.3-2.3a1 1 0 0 1 1.4-1.4l2.3 2.3 2.3-2.3a1 1 0 0 1 1.4 1.4L13.4 12z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  side: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M9.5 4.5v15"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 7v9M8 12.5l4 4 4-4"/></svg>',
  downAll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>',
  ring: (p) => '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="3"/><circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + (94.2 * p).toFixed(1) + ' 94.2" transform="rotate(-90 18 18)"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/></svg>'
};

/* ---------- Petits outils ---------- */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => innerWidth >= 700;
let PART = ['manga', 'comics', 'livre'].includes(ls.get('cpc:part', 'manga')) ? ls.get('cpc:part', 'manga') : 'manga';
const PART_LABEL = { manga: 'Mangas', comics: 'Comics', livre: 'Livres' };
const PARTS = ['manga', 'comics', 'livre'];
const typeLabel = (t) => (t === 'manga' ? 'Manga' : t === 'livre' ? 'Livre' : 'Comics');
function seriesType(sid) {
  if (TYPES[sid]) return TYPES[sid].type;
  const s = seriesOf(sid);
  if (s && (s.audio || s.book)) return 'livre';
  if (s && s.hint) return s.hint; // rangée sous « Comics », « Marvel », « DC »… ou « Mangas »
  if (TEXTISH[sid]) return 'livre';
  if (MATCH[sid]) return MATCH[sid].type;
  if (PREFS[sid] && PREFS[sid].rtl) return 'manga';
  return 'comics';
}
function seriesRtl(sid) {
  if (PREFS[sid]) return !!PREFS[sid].rtl;
  return seriesType(sid) === 'manga' ? SET.dirManga === 'rtl' : SET.dirComics === 'rtl';
}
const allSeries = () => (LIB && LIB.series) || [];
const isAudio = (t) => !!(t && t.kind === 'audio');
const isDone = (t, p) => !!p && (isAudio(t) ? p.p >= p.n - 30 : p.p >= p.n - 1);
let partSeries = (p) => allSeries().filter((s) => seriesType(s.id) === p);
function ownedSid(item) {
  if (!item) return null;
  const ks = new Set([item.title, ...(item.alt || [])].map(norm));
  for (const s of allSeries()) {
    if (ks.has(norm(s.title))) return s.id;
    const m = MATCH[s.id]; if (m && item.alId && m.alId === item.alId) return s.id;
  }
  return null;
}
const ITEMS = new Map(); // clé catalogue -> fiche
const keep = (it) => { if (it && it.key) { const o = ITEMS.get(it.key); ITEMS.set(it.key, o ? { ...it, ...o, ...it, sum: it.sum || o.sum } : it); } return it; };
const wishList = () => Object.values(WISH).filter((w) => !w.del).sort((a, b) => b.t - a.t);

function seriesStats(s) {
  let done = 0, pinned = 0, started = 0;
  for (const t of s.tomes) { const p = POS[t.id]; if (p) { started++; if (isDone(t, p)) done++; } const m = LOCAL.get(t.id); if (m && m.pinned) pinned++; }
  return { done, pinned, started, n: s.tomes.length };
}
function nextTome(s) {
  // Le tome en cours, sinon le premier pas encore lu
  let last = null;
  for (const t of s.tomes) { const p = POS[t.id]; if (p && (!last || p.t > POS[last.id].t)) last = t; }
  if (last) {
    const p = POS[last.id];
    const au = isAudio(last);
    if (!isDone(last, p)) return { t: last, p, label: au ? 'Reprendre l’écoute' : 'Continuer' };
    // le suivant pas encore lu ; sinon un plus ancien resté de côté
    const i = s.tomes.indexOf(last), todo = (t) => !isDone(t, POS[t.id]), nt = s.tomes.slice(i + 1).find(todo);
    if (nt) return { t: nt, p: POS[nt.id] || null, label: au ? 'Chapitre suivant' : 'Tome suivant' };
    const old = au ? null : s.tomes.find(todo); if (old) return { t: old, p: POS[old.id] || null, label: POS[old.id] ? 'Continuer' : 'Commencer' };
    return { t: s.tomes[0], p: null, label: au ? 'Réécouter' : 'Relire', done: true };
  }
  return { t: s.tomes[0], p: null, label: isAudio(s.tomes[0]) ? 'Écouter' : 'Commencer' };
}
function lastRead(part) {
  let best = null;
  for (const id in POS) { const t = TOMES.get(id); if (t && seriesType(t.s) === part && (!best || POS[id].t > POS[best].t)) best = id; }
  if (!best) return null;
  const s = seriesOf(TOMES.get(best).s); if (!s) return null;
  const n = nextTome(s); if (n.done) return null;
  return { ...n, s, label: /suivant/.test(n.label) ? n.label : isAudio(n.t) ? 'Reprendre l’écoute' : 'Reprendre' };
}

/* Teinte d'une couverture, pour les halos colorés */
const TINT = ls.get('cpc:tint', {});
async function tintOf(id) {
  if (TINT[id]) return TINT[id];
  const u = await coverURL(id); if (!u) return null;
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 12, 12);
        const d = g.getImageData(0, 0, 12, 12).data; let r = 0, gg = 0, b = 0, w = 0;
        for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), sat = mx - mn + 8; r += d[i] * sat; gg += d[i + 1] * sat; b += d[i + 2] * sat; w += sat; }
        const col = 'rgba(' + Math.round(r / w) + ',' + Math.round(gg / w) + ',' + Math.round(b / w) + ',.55)';
        TINT[id] = col; ls.set('cpc:tint', TINT); res(col);
      } catch (e) { res(null); }
    };
    im.onerror = () => res(null); im.src = u;
  });
}
function applyTint(el, tomeId) { if (!el || !tomeId) return; tintOf(tomeId).then((c) => { if (c) el.style.setProperty('--g', c); }); }

/* Couverture d'une fiche de catalogue */
function catCov(it, cls, extra) {
  return '<div class="cov' + (cls ? ' ' + cls : '') + '" style="--c1:' + (it.c1 || '#34343a') + ';--c2:' + (it.c2 || '#1a1a1d') + '"><span class="lab">' + esc(it.title) + '</span>' +
    (it.cover ? '<img alt="" draggable="false" referrerpolicy="no-referrer" loading="lazy" src="' + esc(it.cover) + '" onload="this.classList.add(\'in\')" onerror="this.remove()">' : '') + (extra || '') + '</div>';
}
function wishBtn(it, style) {
  const sid = ownedSid(it);
  if (sid) return style === 'round' ? '<button class="addround on" data-series="' + sid + '" aria-label="Dans ta bibliothèque">' + I.check + '</button>'
    : '<button class="pill owned' + (style === 'big' ? ' big' : '') + '" data-series="' + sid + '">Dans ta bibliothèque</button>';
  const on = wishOn(it.key);
  const lab = on ? 'Retirer ' + it.title + ' de ma liste' : 'Ajouter ' + it.title + ' à ma liste';
  if (style === 'round') return '<button class="addround' + (on ? ' on' : '') + '" data-wish="' + esc(it.key) + '" aria-label="' + esc(lab) + '">' + (on ? I.check : I.plus) + '</button>';
  const txt = style === 'big' ? (on ? 'Dans ma liste' : 'Ajouter à ma liste') : (on ? 'Dans ma liste' : 'Ajouter');
  return '<button class="pill' + (style === 'soft' ? ' soft' : '') + (on ? ' on' : '') + '" data-wish="' + esc(it.key) + '" data-style="' + (style || '') + '" aria-label="' + esc(lab) + '">' +
    (on ? '<span class="ck">✓</span> ' : '+ ') + txt + '</button>';
}
function refreshWishButtons(key) {
  const it = ITEMS.get(key) || WISH[key]; if (!it) return;
  for (const b of $$('[data-wish="' + CSS.escape(key) + '"]')) {
    if (b.dataset.style === 'fiche') continue;
    const tmp = document.createElement('div');
    tmp.innerHTML = wishBtn(it, b.classList.contains('addround') ? 'round' : b.dataset.style || '');
    b.replaceWith(tmp.firstChild);
  }
  renderTabs(); renderSide();
}

/* ---------- Navigation et transitions ---------- */
let VIEW = 'home', depth = 0;
const route = () => history.state || { v: 'home' };
const LEVEL = { home: 0, lib: 0, chrono: 0, search: 0, discover: 1, list: 1, persos: 1, shelf: 1.5, hero: 1.6, event: 1.7, arc: 1.7, settings: 1, series: 2, fiche: 2, listen: 3, read: 4 };
const VIEWS = ['home', 'lib', 'persos', 'chrono', 'arc', 'shelf', 'hero', 'event', 'series', 'discover', 'search', 'fiche', 'list', 'settings', 'listen'];
function showView(v) {
  VIEW = v;
  for (const n of VIEWS) $('#v-' + n).hidden = n !== v;
  $('#reader').hidden = v !== 'read';
  document.body.classList.toggle('reading', v === 'read');
  renderTabs(); renderSide(); paintMini();
}
function transition(kind, fn) {
  if (reduced || !document.startViewTransition || !kind || document.hidden) { fn(); return; }
  const root = document.documentElement;
  root.classList.add('vt-' + kind);
  try {
    const vt = document.startViewTransition(() => { fn(); });
    vt.finished.finally(() => root.classList.remove('vt-' + kind));
  } catch (e) { root.classList.remove('vt-' + kind); fn(); }
}
function kindFor(from, to) {
  if (to === 'read') return 'open';
  if (from === 'read') return 'close';
  const a = LEVEL[from] || 0, b = LEVEL[to] || 0;
  if (b > a) return 'push';
  if (b < a) return 'pop';
  return from === to ? null : 'fade';
}
function go(r, replace) {
  const kind = kindFor(VIEW, r.v);
  if (replace) history.replaceState(r, ''); else { history.pushState(r, ''); depth++; }
  transition(kind, () => apply(r));
}
function apply(r) {
  if (r.v !== 'read' && VIEW === 'read') { closeReader(); setTimeout(pumpCovers, 500); }
  if (r.v === 'read') { openTome(r.t, r.at || 'resume'); return; }
  if (r.v === 'series') { showView('series'); renderSeries(r.s); }
  else if (r.v === 'lib') { showView('lib'); renderLib(r); }
  else if (r.v === 'persos') { showView('persos'); renderPersos(r); }
  else if (r.v === 'chrono') { showView('chrono'); renderChrono(); }
  else if (r.v === 'arc') { showView('arc'); renderAbsent(r); }
  else if (r.v === 'shelf') { showView('shelf'); renderShelf(r); }
  else if (r.v === 'hero') { showView('hero'); renderHeroView(r); }
  else if (r.v === 'event') { showView('event'); renderEventView(r); }
  else if (r.v === 'discover') { showView('discover'); renderDiscover(); }
  else if (r.v === 'search') { showView('search'); renderSearch(r); }
  else if (r.v === 'fiche') { showView('fiche'); renderFicheView(r.k); }
  else if (r.v === 'list') { showView('list'); renderList(); }
  else if (r.v === 'settings') { showView('settings'); renderSettings(); }
  else if (r.v === 'listen') { showView('listen'); renderListen(r); }
  else { showView('home'); renderHome(); }
  requestAnimationFrame(() => paintSegs(document));
}
addEventListener('popstate', (e) => {
  depth = Math.max(0, depth - 1);
  const r = e.state || { v: 'home' };
  if (!$('.sheet') && !$('.alert')) transition(kindFor(VIEW, r.v), () => apply(r));
  else { closeSheet(true); apply(r); }
});
function leave() {
  if (depth > 0) { history.back(); return; }
  const r = route();
  go(r.v === 'read' && S.tome ? { v: 'series', s: S.tome.s } : r.v === 'fiche' ? { v: 'discover' } : { v: 'home' }, true);
}
const VNAME = { home: 'Accueil', lib: 'Bibliothèque', chrono: 'Chronologie', search: 'Rechercher', discover: 'Découvrir', list: 'Ma liste', persos: 'Personnages', settings: 'Réglages', series: 'Retour', fiche: 'Retour', arc: 'Retour', hero: 'Retour', event: 'Retour', shelf: 'Retour' };
function tab(name) {
  closeSheet(true);
  const target = { home: { v: 'home' }, lib: { v: 'lib' }, chrono: { v: 'chrono' }, search: { v: 'search' }, discover: { v: 'discover' }, list: { v: 'list' }, settings: { v: 'settings' } }[name];
  if (!target) return;
  const cur = route(), ct = curTab();
  // toucher l'onglet où l'on est déjà : remonter en haut, ou revenir à sa racine
  if (ct === name || cur.v === target.v) {
    if (cur.v === target.v) { const v = $('#v-' + target.v); if (v) v.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
    if (depth > 0 && (LEVEL[cur.v] || 0) > (LEVEL[target.v] || 0)) { history.back(); return; }
  }
  if ((LEVEL[target.v] || 0) > (LEVEL[cur.v] || 0)) target.from = VNAME[cur.v] || 'Retour';
  go(target, depth === 0 && (LEVEL[cur.v] || 0) === 0 && (LEVEL[target.v] || 0) === 0);
}
function setPart(p) {
  PART = p; ls.set('cpc:part', p);
  LPART = p; ls.set('cpc:lpart', p);
  if (VIEW === 'lib') transition('fade', () => renderLib({ p })); else go({ v: 'lib', p });
  renderSide();
}

/* Grand titre qui se replie dans la barre en défilant */
for (const n of VIEWS) {
  const v = $('#v-' + n);
  v.addEventListener('scroll', () => { const on = v.scrollTop > 34; if (on !== v.classList.contains('scrolled')) v.classList.toggle('scrolled', on); }, { passive: true });
}
function navbar(opts) {
  const o = opts || {};
  return '<div class="navbar">' + (o.back ? '<button class="back press" data-act="back" aria-label="Retour : ' + esc(o.back) + '">' + I.back + '<span class="bl">' + esc(o.back) + '</span></button>' : '') +
    '<span class="ttl">' + esc(o.title || '') + '</span><span class="sp"></span>' + (o.right || '') + '</div>';
}

/* ---------- Barre d'onglets et barre latérale ---------- */
function curTab() {
  const v = VIEW === 'read' || VIEW === 'listen' ? (history.state && history.state.from) || 'lib' : VIEW;
  if (v === 'home') return 'home';
  if (v === 'chrono' || v === 'arc') return 'chrono';
  if (/^(search|discover|fiche)$/.test(v)) return 'search';
  if (v === 'settings') return 'settings';
  if (v === 'list') return 'list';
  return 'lib';
}
function renderTabs() {
  const t = curTab(), on = (k) => (t === k || (k === 'lib' && t === 'list') ? ' aria-current="page"' : '');
  const b = (k, label, icon) => '<button class="press" data-tab="' + k + '"' + on(k) + '>' + icon + '<span>' + label + '</span></button>';
  $('#tabs').innerHTML = '<div class="tpill">' + b('home', 'Accueil', IC.home) + b('lib', 'Bibliothèque', IC.books) + b('chrono', 'Chronologie', IC.chrono) + '</div>' +
    '<button class="tsearch press" data-tab="search" aria-label="Rechercher"' + on('search') + '>' + I.search + '</button>';
}
const rail = () => document.getElementById('app').classList.contains('railed');
// L'icône de SuGoy : trois cases en biais (la même que celle de l'écran d'accueil)
const LOGO = '<svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#2a2a30"/><stop offset="1" stop-color="#0e0e10"/></linearGradient></defs>' +
  '<rect width="100" height="100" rx="22.37" fill="url(#lg)"/><g stroke-width="3" stroke-linejoin="round"><polygon points="19,19 52,19 46,81 19,81" fill="#bf5af2" stroke="#bf5af2"/>' +
  '<polygon points="58,19 81,19 81,44 55,50" fill="#f4ede2" stroke="#f4ede2"/><polygon points="54,57 81,51 81,81 51,81" fill="#f4ede2" stroke="#f4ede2"/></g></svg>';
function renderSide() {
  const t = curTab(), r = route();
  const partOn = (k) => t === 'lib' && ((VIEW === 'lib' && !r.f && (r.p || LPART) === k) || (VIEW === 'series' && seriesType(r.s) === k));
  const ac = (on) => (on ? ' aria-current="page"' : '');
  const cnt = (p) => { const n = partSeries(p).length; return n ? String(n) : ''; };
  const n = wishList().length, cx = LIB && partSeries('comics').length ? buildComics() : null;
  const item = (attrs, icon, label, num, on) => '<button class="sitem press" ' + attrs + ac(on) + '>' + icon + '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + label + '</span>' + (num ? '<span class="n">' + num + '</span>' : '') + '</button>';
  $('#side').innerHTML =
    '<div class="sbox">' +
      '<div class="brand">' + LOGO + '<b>SuGoy</b>' +
        '<button class="collapse dim" data-act="rail" aria-label="Masquer la barre latérale">' + I.side + '</button></div>' +
      '<button class="searchbox" data-act="search">' + I.search + 'Rechercher</button>' +
      '<nav class="snav">' +
        item('data-tab="home"', IC.home, 'Accueil', '', t === 'home') +
        item('data-tab="chrono"', IC.chrono, 'Chronologie', '', t === 'chrono') +
        '<span class="hd">Bibliothèque</span>' +
        item('data-part="tout"', IC.books, 'Tout', LIB ? String(allSeries().length) : '', partOn('tout')) +
        item('data-part="manga"', IC.book, 'Mangas', cnt('manga'), partOn('manga')) +
        item('data-part="comics"', IC.book, 'Comics', cnt('comics'), partOn('comics')) +
        item('data-part="livre"', IC.book, 'Livres', cnt('livre'), partOn('livre')) +
        '<span class="hd">Collections</span>' +
        item('data-tab="list"', IC.mark, 'Ma liste', n || '', t === 'list') +
        item('data-go="lib" data-f="dl"', IC.dl, 'Téléchargés', '', VIEW === 'lib' && r.f === 'dl') +
        (cx ? item('data-persos="perso"', IC.person, 'Personnages', String(cx.heroes.length), VIEW === 'persos' && r.c === 'perso' || VIEW === 'hero') : '') +
        '<span class="hd">Découvrir</span>' +
        item('data-tab="discover"', IC.spark, 'Tendances', '', t === 'search' && VIEW === 'discover') +
      '</nav>' +
      '<div class="sfoot">' + item('data-tab="settings"', I.gear, 'Réglages', '', t === 'settings') +
        '<span class="who">' + esc(tokenOk() ? 'Google Drive · ' + (AUTH.email || 'connecté') : 'Non connecté à Google Drive') + '</span></div>' +
    '</div>' +
    '<div class="rail">' +
      '<button class="rbtn" data-act="rail" aria-label="Afficher la barre latérale">' + I.side + '</button>' +
      LOGO.replace('class="logo"', 'class="logo" style="margin:4px 0"') + '<span class="sep"></span>' +
      '<button class="rbtn" data-tab="home"' + ac(t === 'home') + ' aria-label="Accueil" title="Accueil">' + IC.home + '</button>' +
      '<button class="rbtn" data-tab="lib"' + ac(t === 'lib') + ' aria-label="Bibliothèque" title="Bibliothèque">' + IC.books + '</button>' +
      '<button class="rbtn" data-tab="chrono"' + ac(t === 'chrono') + ' aria-label="Chronologie" title="Chronologie">' + IC.chrono + '</button>' +
      '<button class="rbtn" data-act="search" aria-label="Rechercher" title="Rechercher">' + I.search + '</button>' +
      '<button class="rbtn" data-tab="list"' + ac(t === 'list') + ' aria-label="Ma liste" title="Ma liste">' + IC.mark + '</button>' +
      '<span class="spacer"></span>' +
      '<button class="rbtn" data-tab="settings"' + ac(t === 'settings') + ' aria-label="Réglages" title="Réglages">' + I.gear + '</button>' +
    '</div>';
}
// Redessine la vue comics ouverte sans perdre la position de lecture
function keepScroll(fn) { const v = $('#v-' + VIEW), y = v ? v.scrollTop : 0; fn(); if (v) v.scrollTop = y; }
function rerenderComics() { if (VIEW === 'event') renderEventView(route()); else if (VIEW === 'hero') renderHeroView(route()); else if (VIEW === 'home') renderHome(); }
function toggleRail() {
  const app = document.getElementById('app'), on = !app.classList.contains('railed');
  app.classList.toggle('railed', on); ls.set('cpc:rail', on);
  setTimeout(() => { paintSegs(document); if (VIEW === 'read') { if (S.mode === 'text') textRelayout(); else show(false); } }, 420);
}

/* ---------- Bibliothèque ---------- */
let refreshing2 = false;
function statusBanner() {
  if (statusMsg) return '<div class="banner rise">' + esc(statusMsg) + '</div>';
  if (!navigator.onLine) return '<div class="banner rise">Hors ligne : les tomes téléchargés restent lisibles.</div>';
  if (!tokenOk() && LIB) return '<div class="banner rise"><span>Connexion à Google Drive expirée.</span><button class="link" data-act="login">Se reconnecter</button></div>';
  return '';
}
function installBanner() {
  if (STANDALONE || !IOS || ls.get('cpc:hintDone', false)) return '';
  return '<div class="banner rise"><span>Pour l’installer : touche <b>Partager</b> puis <b>Sur l’écran d’accueil</b>.</span><button class="x" data-act="hintx" aria-label="Masquer">' + I.close.replace('stroke-width="2.2"', 'stroke-width="2.4" width="16" height="16"') + '</button></div>';
}
function welcomeHTML() {
  return '<div class="empty rise hello5">' +
    '<svg class="bars5" viewBox="0 0 34 20" aria-hidden="true"><path d="M4 0h7l-3 20H0zM15 0h7l-3 20h-8zM26 0h8v20H22z"/></svg>' +
    '<h2>Tes mangas et BD, une case à la fois</h2>' +
    '<span>SuGoy lit les tomes rangés dans ton Google Drive, dans le dossier <b>' + esc(ROOT.name) + '</b> : un sous-dossier par série.</span>' +
    '<span>Connecte-toi une fois sur cet appareil pour voir ta bibliothèque.</span>' +
    (navigator.onLine ? '<button class="btn primary press" data-act="login">Se connecter avec Google</button>' : '<span>Il faut du réseau pour la première connexion.</span>') + '</div>';
}
const unitOf = (s) => (s.audio ? (s.tomes.length === 1 ? null : 'chapitre') : seriesType(s.id) === 'livre' ? 'volume' : seriesType(s.id) === 'comics' && (s.event || !s.tomes.every((t) => /^Tome /.test(t.title))) ? 'numéro' : 'tome');
// Le rayon d'une série dans la bibliothèque : le personnage ou la collection qui la contient (« Spider-Man », « Venom »…)
const shelfOf = (s) => { if (s.event) return 'Événements'; const p = (s.path || '').split(' › ').filter(Boolean); return p.find((x) => !SHELF_RE.test(x.trim())) || p.reverse().find((x) => !/^(comics?|bd|mangas?)$/i.test(x.trim())) || ''; };
/* ---------- Comics rangés par personnage, événement, saga et kiosque ---------- */
// Le personnage d'un titre : celui qui apparaît en premier (« Avengers & X-Men » -> Avengers, « Thor Collection Flash » -> Thor)
const HEROES = [
  ['Spider-Man', /spider|spidey|araign[ée]e|miles morales|peter parker/i], ['Venom', /venom|carnage|symbiote/i], ['Deadpool', /deadpool/i],
  ['Wolverine', /wolverine|old man logan/i], ['X-Men', /x-?men|x-?force|facteur x|x-?factor|g[ée]n[ée]ration x|\bcable\b|magneto|dawn of x|house of x|excalibur|mutants/i],
  ['Hulk', /hulk/i], ['Thor', /\bthors?\b/i], ['Iron Man', /iron[\s-]?man/i], ['Captain America', /captain america|capitaine am[ée]rique/i],
  ['Avengers', /avengers|vengeurs?|ultimates|s\.?h\.?i\.?e\.?l\.?d|nick fury|ant-?man|miss marvel|ms\.? marvel|captain marvel|veuve noire|black widow|d[ée]fenseurs|defenders/i],
  ['Fantastic Four', /fantastic|fantastiques/i], ['Daredevil', /dare?devil/i], ['Doctor Strange', /docteur strange|doctor strange|dr\.? strange/i],
  ['Moon Knight', /moon knight/i], ['Ghost Rider', /ghost rider|motard fant[ôo]me|ghost racers/i],
  ['Cosmique', /gardiens de la galaxie|guardians of the galaxy|star-?lord|thanos|silver surfer|surfer d'argent|nova corps/i],
  ['Punisher', /punisher/i], ['Batman', /batman|dark knight|killing joke|\bjoker\b/i], ['The Flash', /\bflash\b/i], ['Superman', /superman/i], ['Invincible', /invincible/i],
  ['Autres héros', /ka-?zar|namor|sub-?mariner|power ?man|luke cage|iron fist|dracula|frankenstein|marvel boy|black panther|panth[èe]re noire|\bblade\b|elektra|inhumans?|inhumains/i]
];
function heroOf(name) {
  let best = null, at = 1e9;
  for (const [h, re] of HEROES) { const m = String(name || '').match(re); if (m && m.index < at) { at = m.index; best = h; } }
  return best;
}
// Les grandes périodes éditoriales : on les lit d'un bout à l'autre
const SAGAS = [
  ['Univers Ultimate', /\bultimates?\b/i, 'Le Marvel repensé à partir de zéro, de 2000 à 2015'],
  ['All-New, All-Different', /\ball-new\b/i, 'Le relaunch Marvel de 2015–2016'],
  ['Marvel Legacy', /marvel legacy|\(legacy\)/i, 'Le retour aux sources de 2017–2018'],
  ['Fresh Start', /fresh start/i, 'Le nouveau départ Marvel de 2018–2020'],
  ['Marvel Knights', /marvel knights/i, 'La ligne adulte de Marvel'],
  ['2099', /2099/, 'Le futur de Marvel']
];
// Années de début des séries connues (quand le dossier ne les donne pas)
const KNOWN_YEARS = [
  [/killing joke/i, 1988], [/dark knight returns|dk strikes/i, 1986], [/derni[èe]re chasse de kraven|kraven'?s last hunt/i, 1987], [/new 52/i, 2011],
  [/superior spider-man/i, 2013], [/peter parker.*spectacular/i, 2017], [/life story/i, 2019], [/immortal hulk/i, 2018], [/venom inc/i, 2017],
  [/space knight/i, 2015], [/\(cates\)/i, 2018], [/back in black/i, 2016], [/deadpool vs\.? thanos/i, 2015], [/spider-man.{0,3}deadpool/i, 2016],
  [/all-new,? all-different avengers/i, 2015], [/who am i/i, 2014], [/j\.\s*j\.\s*abrams/i, 2019], [/^ultimate spider-man \(miles/i, 2011],
  [/^ultimate spider-man$/i, 2000], [/^invincible$/i, 2003], [/^the flash$/i, 2016], [/spider-man 2099$/i, 2014], [/\(lemire\)/i, 2016], [/\(legacy\)/i, 2017]
];
function seriesYear(s) {
  if (s.y0) return s.y0;
  const m = s.title.match(/\((?:[^)]*?)((?:19|20)\d{2})\)/); if (m) return +m[1];
  const e = eventOf(s.title); if (e && e.year) return e.year;
  for (const [re, y] of KNOWN_YEARS) if (re.test(s.title)) return y;
  const mt = MATCH[s.id]; if (mt && mt.year && mt.type === 'comics') return mt.year;
  return null;
}
const yearsLabel = (s) => (s.y0 ? (s.y1 && s.y1 !== s.y0 ? s.y0 + '–' + s.y1 : '' + s.y0) : '' + (seriesYear(s) || ''));
const byYear = (a, b) => (seriesYear(a) || 9999) - (seriesYear(b) || 9999) || natural(a.title, b.title);
const CATS = [['perso', 'Personnages'], ['event', 'Événements'], ['saga', 'Sagas'], ['kiosk', 'Magazines']];
let CCAT = ({ saga: 'coll', kiosk: 'coll' })[ls.get('cpc:ccat', 'perso')] || ls.get('cpc:ccat', 'perso');
const decade = (y) => (y ? 'Années ' + Math.floor(y / 10) * 10 : 'Sans date');
function comicsIndex(series) {
  const perso = new Map(), events = new Map(), sagas = new Map(), kiosk = new Map(), EVY = new Map();
  const add = (m, k, s) => { if (!m.has(k)) m.set(k, []); m.get(k).push(s); };
  for (const s of series) {
    if (s.audio || s.book) continue;
    const ev = s.event ? (eventOf(s.ev || s.title) || { name: s.title }) : eventOf(s.title);
    // rayon du dossier (Personnages › Spider-Man) en priorité, sinon le personnage du titre
    const p = (s.path || '').split(' › ').filter(Boolean), dir = s.mag ? '' : p.find((x) => !SHELF_RE.test(x.trim()) && !KIOSK_RE.test(x)) || '';
    const hero = (dir && (heroOf(dir) || dir)) || heroOf(s.title);
    if (ev) { const y = ev.year || seriesYear(s); EVY.set(s.id, y); add(events, decade(y), s); }
    if (hero && !(ev && hero === 'Autres héros')) add(perso, hero, s);
    for (const [k, re] of SAGAS) if (re.test(s.title) || re.test(s.path || '')) { add(sagas, k, s); break; }
    if (!hero && !ev) add(s.mag ? kiosk : perso, s.mag ? decade(seriesYear(s)) : 'Autres séries', s);
  }
  const last = (k) => /^Autres|^Sans date/.test(k);
  const shelves = (m, order, cmp) => [...m.entries()].map(([k, items]) => ({ k, title: k, items: items.sort(cmp || byYear) }))
    .sort((a, b) => (last(a.k) - last(b.k)) || (order ? order(a.k) - order(b.k) : 0) || natural(a.k, b.k));
  const sagaIdx = (k) => SAGAS.findIndex((x) => x[0] === k);
  const cats = [
    { k: 'perso', label: 'Personnages', shelves: shelves(perso) },
    { k: 'event', label: 'Événements', shelves: shelves(events, null, (a, b) => (EVY.get(a.id) || 9999) - (EVY.get(b.id) || 9999) || natural(a.title, b.title)).map((x) => ({ ...x, yl: (s) => '' + (EVY.get(s.id) || '') })) },
    { k: 'saga', label: 'Sagas', shelves: shelves(sagas, sagaIdx).map((x) => ({ ...x, note: (SAGAS[sagaIdx(x.k)] || [])[2] || '' })) },
    { k: 'kiosk', label: 'Magazines', shelves: shelves(kiosk) }
  ].filter((c) => c.shelves.length);
  return { cats };
}
const useCats = (series) => PART === 'comics' && series.length > 12;
function seriesTile(s, yl) {
  const st = seriesStats(s), y = (yl && yl(s)) || yearsLabel(s);
  return '<button class="tile w110" data-series="' + s.id + '">' + covHTML(coverTome(s), s.title, st.pinned ? '⤓ ' + st.pinned : '', st.started ? { prog: Math.max(4, Math.round(100 * st.done / st.n)) } : null) +
    '<span class="t">' + esc(s.title) + '</span><span class="s">' + esc(y || plural(st.n, unitOf(s))) + '</span></button>';
}
function shelfRow(c, sh) {
  const n = sh.items.length;
  return '<section class="block rise shelf"><div class="sechead"><h2>' + esc(sh.title) + '<span class="cnt">' + n + '</span></h2>' +
    (n > 4 ? '<button class="link" data-shelf="' + esc(sh.k) + '" data-cat="' + c + '">Tout voir</button>' : '') + '</div>' +
    (sh.note ? '<span class="shnote">' + esc(sh.note) + '</span>' : '') +
    '<div class="row">' + sh.items.slice(0, 24).map((s) => seriesTile(s, sh.yl)).join('') + '</div></section>';
}
function renderShelf(r) {
  const v = $('#v-shelf'), cx = comicsIndex(partSeries('comics')), cat = cx.cats.find((c) => c.k === r.c), sh = cat && cat.shelves.find((x) => x.k === r.k);
  if (!sh) { go({ v: 'home' }, true); return; }
  const n = sh.items.reduce((a, s) => a + s.tomes.length, 0), ys = sh.items.map(seriesYear).filter(Boolean);
  const span = ys.length ? (Math.min(...ys) === Math.max(...ys) ? '' + ys[0] : Math.min(...ys) + '–' + Math.max(...sh.items.map((s) => s.y1 || seriesYear(s) || 0))) : '';
  v.innerHTML = navbar({ back: 'Bibliothèque', title: sh.title }) + '<div class="page">' +
    '<div style="display:flex;flex-direction:column;gap:6px"><span class="kick">' + esc(cat.label) + '</span><h1>' + esc(sh.title) + '</h1>' +
    '<span class="small" style="font-size:15px;color:var(--muted)">' + esc([plural(sh.items.length, 'série'), plural(n, 'numéro'), span].filter(Boolean).join(' · ')) + '</span>' +
    (sh.note ? '<span class="small" style="font-size:15px;color:var(--muted2)">' + esc(sh.note) + '</span>' : '') + '</div>' +
    '<div class="sechead"><h2>Dans l’ordre de parution</h2></div><div class="grid">' + sh.items.map(seriesCard).join('') + '</div></div>';
  hydrateCovers(v);
}
function seriesMeta(s, st) {
  if (s.audio) { const p = POS[s.tomes[0].id]; return 'Livre audio' + (s.tomes.length > 1 ? ' · ' + plural(s.tomes.length, 'chapitre') : p && p.n ? ' · ' + fmtTime(p.n) : ''); }
  const y = seriesType(s.id) === 'comics' ? yearsLabel(s) : '';
  return [y, s.event ? 'Événement' : '', plural(st.n, unitOf(s)), st.done ? st.done + ' lu' + (st.done > 1 ? 's' : '') : ''].filter(Boolean).join(' · ');
}
// Couverture d'une série : pour un événement, le premier numéro de l'événement lui-même (pas un prérequis)
const coverTome = (s) => (s.event && s.tomes.find((t) => /main|principal|^[ée]v[ée]nement/i.test(t.part || ''))) || s.tomes[0];
function seriesCard(s) {
  const st = seriesStats(s);
  const meta = seriesMeta(s, st);
  return '<button class="card" data-series="' + s.id + '">' + covHTML(coverTome(s), s.title, s.audio ? '🎧' : st.pinned ? '⤓ ' + st.pinned : '') +
    '<span class="t">' + esc(s.title) + '</span><span class="s">' + meta + '</span></button>';
}
function renderHome() { renderAccueil(); }
// Classe chaque série en Mangas ou Comics grâce aux catalogues (une seule fois par série)
let matchRun = false;
async function matchAll() {
  if (matchRun || !navigator.onLine) return;
  // PDF de texte (roman, recueil) : repérés dès qu'ils arrivent, pour aller dans « Livres »
  for (const s of allSeries()) { const t = s.tomes[0]; if (t && t.kind === 'pdf' && !(s.id in TEXTISH) && !TYPES[s.id]) { coverTried.delete(t.id); wantCover(t); } }
  const todo = allSeries().filter((s) => !s.audio && !s.book && !s.mag && (!MATCH[s.id] || MATCH[s.id].title !== s.title)); // les magazines du kiosque n'ont pas de fiche à chercher
  if (!todo.length) return;
  matchRun = true;
  let changed = false;
  try { for (const s of todo) { const before = seriesType(s.id); try { await matchSeries(s); } catch (e) {} if (seriesType(s.id) !== before) changed = true; } }
  finally { matchRun = false; }
  if (changed) { renderSide(); if (VIEW === 'home') transition('fade', renderHome); }
}

/* ---------- Page d'une série ---------- */
let FILTER = 'all';
function tomeRowHTML(t) {
  const p = POS[t.id], m = LOCAL.get(t.id), d = DL.get(t.id), au = isAudio(t);
  let info, pct = 0, done = false;
  if (p) { pct = Math.round(100 * (p.p + 1) / p.n); done = isDone(t, p); info = done ? (au ? 'Écouté' : 'Lu') : '<span class="now">' + (au ? 'Il reste ' + fmtTime(p.n - p.p) : 'Page ' + (p.p + 1) + ' sur ' + p.n) + '</span>'; }
  else info = au ? 'Pas écouté' : 'Pas commencé';
  if (A.tome && A.tome.id === t.id) info = '<span class="now">' + (AU.paused ? 'En pause' : 'En écoute') + '</span>' + (p ? ' · il reste ' + fmtTime(p.n - p.p) : '');
  if (t.size) info += ' · ' + fmtSize(t.size);
  if (m && m.pinned) info += ' · sur l’appareil';
  let btn;
  if (d) btn = '<button class="dl" data-cancel="' + t.id + '" aria-label="Annuler le téléchargement">' + I.ring(d.pct) + '<span class="pc">' + Math.round(d.pct * 100) + '</span></button>';
  else if (m && m.pinned) btn = armed === t.id
    ? '<button class="dl armed" data-unpin="' + t.id + '">Retirer ?</button>'
    : '<button class="dl ok" data-unpin="' + t.id + '" aria-label="Sur cet appareil. Toucher pour le retirer">' + I.ok + '</button>';
  else btn = '<button class="dl" data-dl="' + t.id + '" aria-label="Télécharger pour ' + (au ? 'écouter' : 'lire') + ' hors ligne">' + I.down + '</button>';
  return '<div class="tome' + (au ? ' audio' : '') + '" data-row="' + t.id + '"><button class="open" data-open="' + t.id + '">' + (au ? '<span class="chnum">' + I.head + '</span>' : covHTML(t, t.title, '', { cls: 'sm' })) +
    '<span class="tx"><span class="t">' + esc(t.title) + (t.sub ? ' <em>· ' + esc(t.sub) + '</em>' : '') + '</span><span class="s">' + info + '</span>' +
    (p ? '<span class="bar' + (done ? ' done' : '') + '"><i style="width:' + pct + '%"></i></span>' : '') + '</span></button>' + btn + '</div>';
}
function seriesActions(s) {
  const st = seriesStats(s), missing = st.n - st.pinned, n = nextTome(s), rtl = seriesRtl(s.id);
  let dlBtn;
  if (dlAll === s.id) {
    const ids = s.tomes.map((t) => t.id), got = ids.filter((id) => LOCAL.has(id) && LOCAL.get(id).pinned).length, cur = [...DL.values()][0];
    const p = (got + (cur ? cur.pct : 0)) / ids.length;
    dlBtn = '<button class="btn tint press" data-act="stopall"><span class="ring">' + I.ring(p) + '</span>Arrêter · ' + Math.round(p * 100) + ' %</button>';
  } else if (missing) dlBtn = '<button class="btn tint press" data-dlall="' + s.id + '" aria-label="Télécharger ' + (st.pinned ? 'le reste de la série' : 'toute la série') + '">' + IC.dl + '<span class="bt">Télécharger</span></button>';
  else dlBtn = '<button class="btn tint" style="color:var(--ok)">' + I.ok + '<span class="bt">Téléchargé</span></button>';
  let main;
  if (s.audio) {
    const sub2 = n.p && !n.done && s.tomes.length > 1 ? ' · ' + n.t.title.replace('Chapitre ', 'Ch. ') : '';
    main = '<button class="btn primary press" data-open="' + n.t.id + '"' + (n.done ? ' data-at="start"' : '') + '>' + I.head.replace('<svg', '<svg width="20" height="20"') + '<span class="bt">' + esc(n.label + sub2) + '</span></button>';
  } else {
    const sub = n.p && !n.done ? ' · ' + n.t.title.replace('Tome ', 'T') + ' p. ' + (n.p.p + 1) : n.label === 'Commencer' || n.label === 'Tome suivant' ? ' · ' + n.t.title : '';
    main = '<button class="btn primary press" data-open="' + n.t.id + '"' + (n.done ? ' data-at="start"' : '') + '>' + PLAY + '<span class="bt">' + esc(n.label + sub) + '</span></button>';
  }
  const second = s.audio || seriesType(s.id) === 'livre' ? '<button class="btn tint press" data-act="type">Ranger dans…</button>'
    : '<button class="btn tint press" data-act="dir" aria-label="Sens de lecture : ' + (rtl ? 'manga, de droite à gauche' : 'BD, de gauche à droite') + '">' + (rtl ? '← Sens manga' : 'Sens BD') + '</button>';
  return main + '<div class="btnrow">' + dlBtn + second + '</div>';
}
// Sur la page d'une série : son événement et son autre version, s'il y en a
function seriesLinks(s) {
  if (seriesType(s.id) !== 'comics' || partSeries('comics').length <= 12) return '';
  const cx = buildComics(), ev = eventOfSeries(s), alt = cx.alt.get(s.id), out = [];
  if (ev) out.push(growHTML({ lead: IC.chrono.replace('<svg', '<svg class="ic"'), title: 'Fiche de l’événement', sub: esc(ev.name + (ev.versions.length > 1 ? ' · ' + ev.versions.length + ' versions' : '')), attrs: 'data-event="' + ev.key + '"' }));
  if (alt) { const a = seriesOf(alt); if (a) out.push(growHTML({ lead: IC.saga.replace('<svg', '<svg class="ic"'), title: 'L’autre version', sub: esc(a.title), attrs: 'data-series="' + a.id + '"' })); }
  return out.length ? '<div class="glist" style="width:100%">' + out.join('') + '</div>' : '';
}
function renderSeries(sid) {
  const s = seriesOf(sid);
  if (!s) { go({ v: 'home' }, true); return; }
  const st = seriesStats(s), type = seriesType(sid), m = MATCH[sid];
  const kind = s.audio ? 'Livre audio' : s.event ? 'Événement' : s.mag ? 'Magazine' : m && m.kind && type === 'manga' ? m.kind : typeLabel(type);
  const by = [!s.mag && m && m.who, s.ed || '', type === 'comics' ? yearsLabel(s) : '', s.audio ? '' : plural(st.n, unitOf(s)), s.audio && s.epub ? 'Avec le texte du livre' : '', st.done ? st.done + ' lu' + (st.done > 1 ? 's' : '') : ''].filter(Boolean).join(' · ');
  const tomes = s.tomes.filter((t) => FILTER === 'all' || (FILTER === 'unread' ? !isDone(t, POS[t.id]) : LOCAL.has(t.id) && LOCAL.get(t.id).pinned));
  const v = $('#v-series');
  const head = '<div class="shero rise" id="shead"><div class="scov">' + covHTML(coverTome(s), s.title) + '</div>' +
    '<div class="stx"><span class="kick">' + esc(kind) + '</span><h1>' + esc(s.title) + '</h1>' + (by ? '<span class="by">' + esc(by) + '</span>' : '') +
    '<div class="acts" id="shActions">' + seriesActions(s) + '</div>' + seriesLinks(s) +
    (s.audio || type === 'livre' ? '' : '<button class="link small press" data-act="type" style="color:var(--link);font-size:15px;min-height:36px">Ranger dans… (' + PART_LABEL[type] + ')</button>') + '</div></div>';
  const seg = s.tomes.length < 2 ? '' : '<div class="seg ut" role="group" aria-label="Afficher"><span class="thumb"></span>' + [['all', 'Tous · ' + st.n], ['unread', s.audio ? 'À écouter' : 'À lire'], ['local', 'Téléchargés' + (st.pinned ? ' · ' + st.pinned : '')]]
    .map(([k, l]) => '<button data-filter="' + k + '" aria-pressed="' + (FILTER === k) + '">' + l + '</button>').join('') + '</div>';
  // Un groupe par partie (Prérequis, Prélude, L'événement…) ; numéros absents du Drive à leur place
  const groups = []; let cur = null;
  const open = (title, sub) => { cur = { title, sub, rows: '' }; groups.push(cur); };
  const add = (html) => { if (!cur) open('', ''); cur.rows += html; };
  const noteRow = (x) => '<div class="tome note"><span class="th none"></span><span class="tx"><span class="t">' + esc(x.title) + '</span><span class="s">Pas dans ton Drive</span></span></div>';
  if (FILTER !== 'all' || (!s.event && !s.parts && !s.notes)) tomes.forEach((t) => add(tomeRowHTML(t)));
  else {
    let part = null;
    const head2 = (p) => { if (!(s.event || s.parts) || p === part) return; part = p; const [mm, ...rest] = (p || '').split(' · '); open(mm || '', rest.join(' · ')); };
    const notesAfter = (id) => (s.notes || []).filter((x) => x.after === id).forEach((x) => add(noteRow(x)));
    const firstNotes = (s.notes || []).filter((x) => x.after === null);
    if (firstNotes.length) { head2(firstNotes[0].part); notesAfter(null); }
    for (const t of tomes) { head2(t.part || ''); add(tomeRowHTML(t)); notesAfter(t.id); }
  }
  const list = !tomes.length ? '<div class="empty center">' + (FILTER === 'local' ? 'Rien de téléchargé dans cette série.' : s.audio ? 'Tout est écouté. Bravo !' : 'Tu as tout lu. Bravo !') + '</div>'
    : groups.map((g) => '<section class="gsec">' + (g.title || g.sub ? '<h2 class="ghead">' + esc([g.title, g.sub].filter(Boolean).join(' · ')) + '</h2>' : '') + '<div class="glist tomes">' + g.rows + '</div></section>').join('');
  v.innerHTML = navbar({ back: route().from || 'Bibliothèque', title: s.title }) + '<div class="page"><div class="split2"><div class="stick">' + head + '</div><div id="tomeList" style="display:flex;flex-direction:column;gap:18px">' + seg + list + '</div></div></div>';
  hydrateCovers(v); paintSegs(v);
}
function paintTome(id) {
  if (VIEW !== 'series') return;
  const row = $('[data-row="' + id + '"]'), t = TOMES.get(id);
  if (!row || !t) return;
  const tmp = document.createElement('div'); tmp.innerHTML = tomeRowHTML(t);
  const nr = tmp.firstChild; row.replaceWith(nr); hydrateCovers(nr);
}
function paintSeriesHead() {
  if (VIEW !== 'series') return;
  const s = seriesOf(route().s), el = $('#shActions');
  if (s && el) el.innerHTML = seriesActions(s);
}

/* ---------- Téléchargements ---------- */
const DL = new Map(); // id -> { pct, ctrl }
let armed = null, armT = 0, dlAll = null, stopAll = false;
const cellular = () => { const c = navigator.connection; return !!(c && c.type === 'cellular'); };
async function download(id, quiet) {
  const t = TOMES.get(id); if (!t || DL.has(id)) return;
  if (LOCAL.has(id)) {
    const m = LOCAL.get(id);
    if (!m.pinned) { m.pinned = true; await idbPut('meta', id, m).catch(() => {}); }
    paintTome(id); paintSeriesHead(); return;
  }
  if (!navigator.onLine) { if (!quiet) toast('Pas de réseau pour télécharger.'); return; }
  if (SET.wifi && cellular()) { toast('Téléchargement en Wi-Fi seulement (voir Réglages).'); throw new Error('wifi'); }
  if (!tokenOk()) { login(false); return; }
  const ctrl = new AbortController();
  DL.set(id, { pct: 0, ctrl }); paintTome(id);
  try {
    const data = await fetchTome(t, (p) => { const d = DL.get(id); if (d) { d.pct = p; paintTomeSoon(id); } }, ctrl.signal);
    await putLocal(id, data, true); persist();
    if (t.kind === 'audio' && window.keepText) keepText(t).catch(() => {}); // le texte suit, pour l'écoute sans réseau
    const s = seriesOf(t.s);
    if (s && s.tomes[0].id === id) openSource(t.title, data).then((src) => ensureCover(t, src).finally(() => src.destroy())).catch(() => {});
  } catch (e) {
    if (e && e.name === 'QuotaExceededError') toast('Plus assez de place sur cet appareil.');
    else if (e instanceof NeedAuth) toast('Reconnecte-toi à Google pour télécharger.');
    else if (!(e && e.name === 'AbortError')) toast('Le téléchargement de « ' + fullTitle(t) + ' » a échoué.');
    throw e;
  } finally { DL.delete(id); paintTome(id); paintSeriesHead(); }
}
async function downloadSeries(sid) {
  const s = seriesOf(sid); if (!s || dlAll) return;
  if (!tokenOk()) { login(false); return; }
  dlAll = sid; stopAll = false; paintSeriesHead();
  try {
    for (const t of s.tomes) {
      if (stopAll) break;
      const m = LOCAL.get(t.id);
      if (m && m.pinned) continue;
      try { await download(t.id, true); } catch (e) { if (!(e && e.name === 'AbortError')) break; }
    }
  } finally { dlAll = null; paintSeriesHead(); if (!stopAll && VIEW === 'series') toast('Série téléchargée sur cet appareil.'); }
}
const paintSoon = new Map();
function paintTomeSoon(id) { if (paintSoon.has(id)) return; paintSoon.set(id, setTimeout(() => { paintSoon.delete(id); paintTome(id); if (dlAll) paintSeriesHead(); }, 250)); }

/* ---------- Découvrir ---------- */
let DPART = PART;
const DISC = { manga: {}, comics: {} };
function loadDiscover(p) {
  const d = DISC[p];
  if (d.loading || (d.at && Date.now() - d.at < 36e5 && !d.err)) return;
  d.loading = true; d.err = false;
  const owned = partSeries(p);
  const base = owned.slice().sort((a, b) => (lastTouched(b) - lastTouched(a)))[0] || null;
  const jobs = [];
  if (p === 'manga') {
    jobs.push(alTrending().then((x) => { d.top = x; }));
    if (base) jobs.push(matchSeries(base).then((m) => (m && m.alId ? alRecs(m.alId) : [])).then((x) => { d.recs = x; d.because = base.title; }).catch(() => {}));
  } else {
    jobs.push(comicsPicks().then((x) => { d.top = x; }));
    if (base) jobs.push(matchSeries(base).then((m) => (m && m.wiki && m.wiki.en ? wikiSimilar(m.wiki.en) : m && m.who ? gbByAuthor(m.who.split(',')[0].trim()) : []))
      .then((x) => { d.recs = x.filter((r) => norm(r.title) !== norm(base.title)); d.because = base.title; }).catch(() => {}));
  }
  Promise.all(jobs).then(() => { d.at = Date.now(); }, () => { d.err = true; })
    .finally(() => { d.loading = false; if (VIEW === 'discover' && DPART === p) renderDiscover(); });
}
function lastTouched(s) { let t = 0; for (const x of s.tomes) if (POS[x.id] && POS[x.id].t > t) t = POS[x.id].t; return t; }
function skelRow(n, w) { return '<div class="row">' + Array.from({ length: n }, () => '<div style="width:' + w + 'px;display:flex;flex-direction:column;gap:8px"><div class="skel" style="aspect-ratio:2/3"></div><div class="skel" style="height:12px;width:70%;border-radius:6px"></div></div>').join('') + '</div>'; }
function renderDiscover() {
  const v = $('#v-discover'), p = DPART, d = DISC[p];
  loadDiscover(p);
  const keepScroll = v.scrollTop;
  let h = navbar({ back: wide() ? '' : route().from || 'Retour', title: 'Découvrir' }) + '<div class="page">';
  h += '<h1>Découvrir</h1><button class="searchbox phone-only" data-act="search">' + I.search + 'Titre, auteur ou personnage</button>';
  h += '<div class="titlerow" style="margin-top:-6px"><span class="small wide-only" style="font-size:15px;color:var(--muted)">Ce qui se lit en ce moment, et des idées à partir de ta bibliothèque.</span>' +
    '<div class="seg" role="group" aria-label="Partie" style="width:' + (wide() ? '240px' : '100%') + '"><span class="thumb"></span>' +
    ['manga', 'comics'].map((x) => '<button data-dpart="' + x + '" aria-pressed="' + (p === x) + '">' + PART_LABEL[x] + '</button>').join('') + '</div></div>';
  if (!navigator.onLine && !d.top) h += '<div class="empty center">Il faut du réseau pour voir les tendances.</div>';
  else if (d.err && !d.top) h += '<div class="empty center">Le catalogue ne répond pas pour l’instant.<button class="btn sm press" data-act="retrydisc">Réessayer</button></div>';
  else if (!d.top) h += '<div class="skel" style="height:' + (wide() ? 232 : 250) + 'px;border-radius:24px"></div><section class="block"><div class="skel" style="height:22px;width:220px;border-radius:8px"></div>' + skelRow(6, wide() ? 150 : 128) + '</section>';
  else {
    const top = d.top.map(keep), spot = top[0], rise = d.shown ? '' : ' rise'; d.shown = true;
    const pitch = spot.pitch || (spot.sum ? spot.sum.split(/(?<=[.!?])\s/).slice(0, 2).join(' ') : '');
    h += '<div class="spot' + rise + '" style="--c1:' + spot.c1 + ';--c2:' + spot.c2 + (spot.color ? ';--g:' + spot.color + '66' : '') + '">' +
      (spot.banner || spot.cover ? '<span class="bg" style="background-image:url(\'' + esc(spot.banner || spot.cover) + '\')"></span>' : '') +
      '<button class="cover press" data-item="' + esc(spot.key) + '" aria-label="' + esc(spot.title) + '">' + catCov(spot) + '</button>' +
      '<div style="display:flex;flex-direction:column;min-width:0"><span class="k">' + (p === 'manga' ? 'N° 1 des tendances cette semaine' : 'À la une') + '</span><span class="t">' + esc(spot.title) + '</span>' +
      '<span class="s">' + esc([spot.who, spot.year].filter(Boolean).join(' · ')) + '</span>' + (pitch ? '<span class="p">' + esc(pitch) + '</span>' : '') +
      '<div class="acts" style="margin-top:16px">' + wishBtn(spot, 'big') + '<button class="ghost press" data-item="' + esc(spot.key) + '">Voir la fiche</button></div></div></div>';
    h += '<section class="block' + rise + '"><div class="sechead"><h2>' + (p === 'manga' ? 'Tendances de la semaine' : 'Sélection comics') + '</h2><span class="note">' + (p === 'manga' ? 'AniList' : 'Choix SuGoy') + '</span></div>';
    if (wide()) h += '<div class="ranks">' + top.slice(0, 8).map((it, i) => '<div class="ranked"><span class="n">' + (i + 1) + '</span><button class="press" data-item="' + esc(it.key) + '" aria-label="' + esc(it.title) + '">' + catCov(it, 'sm') + '</button>' +
      '<button class="tx" data-item="' + esc(it.key) + '"><span class="t">' + esc(it.title) + '</span><span class="s">' + esc([it.who, it.year].filter(Boolean).join(' · ')) + '</span></button>' + wishBtn(it, 'round') + '</div>').join('') + '</div>';
    else h += '<div class="row">' + top.slice(0, 10).map((it, i) => '<div class="tile"><button class="press" data-item="' + esc(it.key) + '" aria-label="' + esc(it.title) + '">' + catCov(it, '', '<span class="rank">' + (i + 1) + '</span>') + '</button>' +
      '<span class="t">' + esc(it.title) + '</span><span class="s">' + esc(it.who || it.kind) + '</span>' + wishBtn(it, 'soft') + '</div>').join('') + '</div>';
    h += '</section>';
    const recs = (d.recs || []).filter((r) => !ownedSid(r)).map(keep);
    if (recs.length) h += '<section class="block' + rise + '"><div style="display:flex;flex-direction:column;gap:2px"><h2>Parce que tu lis ' + esc(d.because) + '</h2><span class="small">' +
      (p === 'manga' ? 'Recommandé par les lecteurs qui l’ont aimé' : 'Des mêmes auteurs') + '</span></div><div class="row">' +
      recs.slice(0, 12).map((it) => '<div class="tile w110"><button class="press" data-item="' + esc(it.key) + '" aria-label="' + esc(it.title) + '">' + catCov(it) + '</button><span class="t">' + esc(it.title) + '</span>' + wishBtn(it, 'soft') + '</div>').join('') + '</div></section>';
    h += '<span class="small">Tendances mises à jour depuis les catalogues en ligne (AniList pour les mangas, Wikipédia et Google Books pour les comics). « Ajouter » met la série dans Ma liste, sans rien télécharger.</span>';
  }
  h += '</div>';
  v.innerHTML = h; paintSegs(v); v.scrollTop = keepScroll;
  const bg = $('.spot .bg', v); if (bg) { const im = new Image(); im.onload = () => bg.classList.add('in'); im.referrerPolicy = 'no-referrer'; im.src = bg.style.backgroundImage.slice(5, -2); }
}

/* ---------- Recherche ---------- */
const SR = { q: '', kind: 'all', res: null, loading: false, sel: null, tok: 0 };
let searchT = 0;
const IDEAS = ['One Piece', 'Akira', 'Saga', 'Watchmen', 'Frieren', 'Batman'];
function renderSearch(r) {
  const v = $('#v-search');
  if (!$('#q', v)) {
    v.innerHTML = navbar({ title: 'Rechercher' }) + '<div class="page">' +
      titlebar('Rechercher', settingsBtn()) + '<div class="searchrow"><label class="searchbox">' + I.search + '<span class="sr">Titre, auteur ou personnage</span>' +
      '<input id="q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Titre, auteur ou personnage">' +
      '<button class="clr" data-act="clearq" aria-label="Effacer" hidden>' + I.x + '</button></label>' +
      '<button class="cancel" data-act="cancelq" hidden>Annuler</button></div>' +
      '<div class="seg" id="kindSeg" role="group" aria-label="Type"><span class="thumb"></span>' + [['all', 'Tout'], ['manga', 'Mangas'], ['comics', 'Comics']]
        .map(([k, l]) => '<button data-kind="' + k + '" aria-pressed="' + (SR.kind === k) + '">' + l + '</button>').join('') + '</div>' +
      '<div class="split2" id="sres"></div></div>';
    const q = $('#q', v);
    q.addEventListener('focus', () => { $('[data-act="cancelq"]', v).hidden = false; });
    q.addEventListener('blur', () => { if (!q.value) $('[data-act="cancelq"]', v).hidden = true; });
    q.addEventListener('input', () => { SR.q = q.value; $('[data-act="clearq"]', v).hidden = !q.value; clearTimeout(searchT); searchT = setTimeout(runSearch, 380); });
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(searchT); runSearch(); q.blur(); } });
  }
  const q = $('#q', v);
  if (r && r.q != null && r.q !== SR.q) { SR.q = r.q; q.value = r.q; runSearch(); }
  q.value = SR.q; $('[data-act="clearq"]', v).hidden = !SR.q;
  paintSearch();
  if (!SR.q && !MOBILE) setTimeout(() => q.focus(), 300);
}
async function runSearch() {
  const q = SR.q.trim(), tok = ++SR.tok;
  if (!q) { SR.res = null; SR.loading = false; paintSearch(); return; }
  SR.loading = true; paintSearch();
  const jobs = [];
  if (SR.kind !== 'comics') jobs.push(alSearch(q).catch(() => []));
  else jobs.push(Promise.resolve([]));
  if (SR.kind !== 'manga') jobs.push(Promise.all([wikiSearch(q).catch(() => []), gbSearch(q).catch(() => [])]).then(([w, g]) => {
    // Wikipédia (toutes les séries, couvertures) puis les éditions françaises de Google Books qui manquent
    const out = [...w];
    for (const x of g) if (!out.some((o) => o.alt.some((a) => norm(a) === norm(x.title)))) out.push(x);
    return out;
  }));
  else jobs.push(Promise.resolve([]));
  const [a, b] = await Promise.all(jobs);
  if (tok !== SR.tok) return;
  // Ce que tu possèdes passe en premier
  const all = [...a.slice(0, 12), ...b.slice(0, 12)].map(keep);
  const qk = norm(q), score = (x) => (ownedSid(x) ? 0 : 2) + ((x.alt || [x.title]).some((t) => norm(t).includes(qk)) ? 0 : 1);
  all.sort((x, y) => score(x) - score(y));
  SR.res = all; SR.loading = false;
  if (wide() && all.length && (!SR.sel || !all.some((x) => x.key === SR.sel))) SR.sel = all[0].key;
  paintSearch();
}
function resultRow(it) {
  const sid = ownedSid(it), sel = wide() && SR.sel === it.key;
  return '<div class="item' + (sel ? ' sel' : '') + '"><button class="open" ' + (sid && !wide() ? 'data-series="' + sid + '"' : 'data-item="' + esc(it.key) + '"') + '>' + catCov(it) +
    '<span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="t">' + esc(it.title) + '</span><span class="s">' + esc([it.kind, it.who, it.year].filter(Boolean).join(' · ')) + '</span></span></button>' +
    (sid ? '<span class="tag ok">Dans ta bibliothèque</span>' : wishBtn(it)) + '</div>';
}
function paintSearch() {
  const box = $('#sres'); if (!box) return;
  for (const b of $$('#kindSeg button')) b.setAttribute('aria-pressed', b.dataset.kind === SR.kind);
  paintSeg($('#kindSeg'));
  let left = '';
  if (!SR.q.trim()) {
    const rec = ls.get('cpc:recent', []);
    const wl = wishList().length;
    left = gsec('Découvrir', growHTML({ lead: IC.spark.replace('<svg', '<svg class="ic"'), title: 'Tendances', sub: 'Ce qui se lit en ce moment', attrs: 'data-tab="discover"' }) +
      growHTML({ lead: IC.mark.replace('<svg', '<svg class="ic"'), title: 'Ma liste', value: wl ? String(wl) : '', attrs: 'data-tab="list"' })) +
      '<section class="gsec"><h2 class="ghead">' + (rec.length ? 'Recherches récentes' : 'Idées') + '</h2>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;padding:0 4px">' + (rec.length ? rec : IDEAS).map((x) => '<button class="chip press" data-idea="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div></section>';
  } else if (SR.loading && !SR.res) left = '<div class="list">' + Array.from({ length: 5 }, () => '<div class="item"><div style="display:grid;grid-template-columns:48px 1fr;gap:12px;align-items:center"><div class="skel" style="aspect-ratio:2/3;border-radius:6px"></div><div style="display:flex;flex-direction:column;gap:6px"><div class="skel" style="height:14px;width:60%;border-radius:6px"></div><div class="skel" style="height:11px;width:80%;border-radius:6px"></div></div></div></div>').join('') + '</div>';
  else if (!navigator.onLine) left = '<div class="empty center">Il faut du réseau pour chercher dans les catalogues.</div>';
  else if (SR.res && !SR.res.length) left = '<div class="empty center">Aucun résultat pour « ' + esc(SR.q.trim()) + ' ».</div>';
  else if (SR.res) left = '<div class="list rise">' + SR.res.map(resultRow).join('') + '</div><span class="small">Fiches et couvertures : AniList pour les mangas, Wikipédia et Google Books pour les comics. Une série ajoutée va dans « Ma liste » ; elle passe dans ta bibliothèque dès que ses tomes sont dans ton Drive.</span>';
  if (wide()) {
    const it = SR.sel && ITEMS.get(SR.sel);
    box.innerHTML = '<div class="stick" style="gap:12px">' + left + '</div><div id="sdetail">' + (it && SR.res ? ficheHTML(it) : (SR.q.trim() && innerWidth >= 1180 ? '<div class="empty center" style="padding-top:120px">Choisis un résultat : sa fiche s’affichera ici.</div>' : '')) + '</div>';
    if (it && SR.res) fillSummary(it, $('#sdetail'));
  } else box.innerHTML = '<div style="display:flex;flex-direction:column;gap:12px">' + left + '</div>';
  if (SR.res && SR.q.trim()) { const rec = ls.get('cpc:recent', []).filter((x) => norm(x) !== norm(SR.q.trim())); rec.unshift(SR.q.trim()); ls.set('cpc:recent', rec.slice(0, 6)); }
}

/* ---------- Fiche d'une série du catalogue ---------- */
function ficheHTML(it) {
  const sid = ownedSid(it), on = wishOn(it.key);
  const st = { RELEASING: 'En cours', FINISHED: 'Terminée', HIATUS: 'En pause', NOT_YET_RELEASED: 'À paraître', CANCELLED: 'Arrêtée' }[it.status] || '';
  const facts = [['Type', it.kind || typeLabel(it.type)], it.year ? ['Depuis', it.year] : null, it.volumes ? ['Tomes', it.volumes] : null, st ? ['Parution', st] : null,
    it.genres && it.genres.length ? ['Genres', it.genres.join(', ')] : null].filter(Boolean);
  return '<div class="fiche rise" style="' + (it.color ? '--g:' + it.color + '88' : '--g:' + (it.c1 || '#bf5af2') + '66') + '"><span class="glow"></span>' +
    '<div class="top">' + catCov(it) + '<div style="display:flex;flex-direction:column"><span class="k">' + esc(it.kind || typeLabel(it.type)) + '</span><h1>' + esc(it.title) + '</h1>' +
      '<span class="who">' + esc(it.who || '') + '</span>' + (it.year ? '<span class="meta">Depuis ' + it.year + '</span>' : '') + '</div></div>' +
    '<div class="acts">' + (sid ? '<button class="btn ok press" data-series="' + sid + '">Ouvrir dans ta bibliothèque</button>'
      : '<button class="btn ' + (on ? '' : 'primary') + ' press" data-wish="' + esc(it.key) + '" data-style="fiche">' + (on ? '✓ Dans ma liste' : '+ Ajouter à ma liste') + '</button>') +
      (navigator.share ? '<button class="round press" data-share="' + esc(it.key) + '" aria-label="Partager">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button>' : '') + '</div>' +
    '<div style="display:flex;flex-direction:column;gap:8px"><h2>Résumé</h2><p class="sum" id="fsum">' + (it.sum ? esc(it.sum.slice(0, 700)) + (it.sum.length > 700 ? '…' : '') : '<span class="skel" style="display:block;height:60px"></span>') + '</p></div>' +
    '<div class="facts">' + facts.map(([a, b]) => '<div><span>' + a + '</span><b>' + esc(b) + '</b></div>').join('') + '</div>' +
    (sid ? '' : '<div class="howto"><b>Pour la lire ici :</b> range ses tomes dans Google Drive, dossier ' + esc(ROOT.name) + ', puis ' + esc(it.title) + '. Elle passera alors de « Ma liste » à ta bibliothèque, avec ses couvertures.</div>') +
    '</div>';
}
function fillSummary(it, root) {
  frSummary(it).then((r) => {
    const el = $('#fsum', root); if (!el) return;
    const txt = r && r.sum ? r.sum : '';
    el.textContent = txt ? txt.slice(0, 900) + (txt.length > 900 ? '…' : '') : 'Pas de résumé disponible.';
    if (r && r.lang === 'en' && txt) { const n = document.createElement('span'); n.className = 'small'; n.style.display = 'block'; n.style.marginTop = '6px'; n.textContent = 'Résumé disponible seulement en anglais.'; el.after(n); }
  }).catch(() => { const el = $('#fsum', root); if (el && !el.textContent.trim()) el.textContent = 'Pas de résumé disponible.'; });
}
function openItem(key) {
  const it = ITEMS.get(key) || WISH[key]; if (!it) return;
  const sid = ownedSid(it);
  if (wide() && VIEW === 'search') { SR.sel = key; paintSearch(); return; }
  if (wide()) { openSheet('<div class="phead"><span></span><button data-act="closesheet">OK</button></div>' + ficheHTML(it)); fillSummary(it, $('.sheet .panel')); return; }
  if (sid && VIEW !== 'search') { go({ v: 'series', s: sid }); return; }
  go({ v: 'fiche', k: key });
}
function renderFicheView(key) {
  const v = $('#v-fiche'), it = ITEMS.get(key) || WISH[key];
  if (!it) { v.innerHTML = navbar({ back: 'Retour' }) + '<div class="page"><div class="empty center">Cette fiche n’est plus disponible.</div></div>'; return; }
  v.innerHTML = navbar({ back: 'Retour', title: it.title }) + '<div class="page">' + ficheHTML(it) + '</div>';
  fillSummary(it, v);
}

/* ---------- Ma liste ---------- */
let LKIND = 'all';
function renderList() {
  const v = $('#v-list');
  const items = wishList().filter((w) => !ownedSid(w) && (LKIND === 'all' || w.type === LKIND)).map(keep);
  let h = navbar({ back: wide() ? '' : route().from || 'Retour', title: 'Ma liste' }) + '<div class="page"><div class="titlerow"><div style="display:flex;flex-direction:column;gap:6px"><h1>Ma liste</h1>' +
    '<span class="small" style="font-size:15px;color:var(--muted)">Les séries que tu veux lire et qui ne sont pas encore dans ton Drive.</span></div>' +
    '<div class="seg wide-only" role="group" aria-label="Type" style="width:300px;flex:none"><span class="thumb"></span>' + [['all', 'Tout'], ['manga', 'Mangas'], ['comics', 'Comics']].map(([k, l]) => '<button data-lkind="' + k + '" aria-pressed="' + (LKIND === k) + '">' + l + '</button>').join('') + '</div></div>' +
    '<div class="seg phone-only" role="group" aria-label="Type"><span class="thumb"></span>' + [['all', 'Tout'], ['manga', 'Mangas'], ['comics', 'Comics']].map(([k, l]) => '<button data-lkind="' + k + '" aria-pressed="' + (LKIND === k) + '">' + l + '</button>').join('') + '</div>';
  if (!items.length) h += '<div class="empty center rise"><h2>Rien dans ta liste pour l’instant</h2><span style="max-width:420px">Touche « Ajouter » sur une série dans Découvrir ou dans la recherche pour la garder ici.</span><button class="btn primary sm press" data-tab="discover">Découvrir des séries</button></div>';
  else if (wide()) h += '<div class="grid rise">' + items.map((w) => '<div class="card" data-wrow="' + esc(w.key) + '"><button class="press" data-item="' + esc(w.key) + '" aria-label="' + esc(w.title) + '">' + catCov(w, '', '<b class="badge">' + esc(typeLabel(w.type)) + '</b>') + '</button>' +
    '<span class="t">' + esc(w.title) + '</span><span class="s">' + esc(w.who || '') + '</span><button class="link" data-unwish="' + esc(w.key) + '" style="align-self:flex-start;color:var(--link);font-size:14px;font-weight:600;min-height:36px">Retirer de ma liste</button></div>').join('') + '</div>';
  else h += '<div class="list rise">' + items.map((w) => '<div class="item" data-wrow="' + esc(w.key) + '"><button class="open" data-item="' + esc(w.key) + '">' + catCov(w) +
    '<span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="t">' + esc(w.title) + '</span><span class="s">' + esc([typeLabel(w.type), w.who].filter(Boolean).join(' · ')) + '</span></span></button>' +
    '<button class="round" data-unwish="' + esc(w.key) + '" aria-label="Retirer ' + esc(w.title) + ' de ma liste" style="background:transparent;color:var(--muted2)">' + I.close + '</button></div>').join('') + '</div>';
  h += '<span class="small">Une série quitte ta liste toute seule quand ses tomes arrivent dans Google Drive › ' + esc(ROOT.name) + '. Ta liste est la même sur tous tes appareils.</span></div>';
  v.innerHTML = h; paintSegs(v);
}
function unwish(key, row) {
  const w = WISH[key];
  const done = () => { setWish({ key }, false); renderTabs(); renderSide(); if (VIEW === 'list') renderList(); if (VIEW === 'home') renderHome(); };
  if (row && row.animate && !reduced) {
    const a = row.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-24px)' }], { duration: 220, easing: 'ease-in' });
    a.onfinish = done;
  } else done();
  if (w) toastUndo('« ' + w.title + ' » retiré de ta liste', () => { setWish(w, true); if (VIEW === 'list') renderList(); renderTabs(); renderSide(); });
}
let undoFn = null;
function toastUndo(msg, fn) {
  undoFn = fn; const t = $('#toast');
  t.innerHTML = esc(msg) + ' · <b style="color:var(--link)">Annuler</b>'; t.style.pointerEvents = 'auto'; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => { t.classList.remove('on'); t.style.pointerEvents = ''; undoFn = null; }, 4200);
}
$('#toast').addEventListener('click', () => { if (undoFn) { const f = undoFn; undoFn = null; f(); $('#toast').classList.remove('on'); $('#toast').style.pointerEvents = ''; } });

/* ---------- Réglages ---------- */
function sw(k, label, sub) {
  return '<div class="it"><span class="lb"><span>' + label + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
    '<button class="switch" role="switch" aria-checked="' + !!SET[k] + '" aria-label="' + esc(label) + '" data-sw="' + k + '"></button></div>';
}
function segRow(k, label, opts, sub) {
  return '<div class="it stack inline"><span class="lb"><span>' + label + '</span>' + (sub ? '<small id="sub-' + k + '">' + sub + '</small>' : '') + '</span><div class="seg sm' + (opts.length === 3 && opts[0][1].length < 3 ? ' narrow' : '') + '" role="radiogroup" aria-label="' + esc(label) + '"><span class="thumb"></span>' +
    opts.map(([v, l]) => '<button role="radio" data-set="' + k + '" data-val="' + v + '" aria-checked="' + (String(SET[k]) === String(v)) + '">' + l + '</button>').join('') + '</div></div>';
}
const CUT_TXT = { large: 'Seulement les cases bien séparées', normal: 'Recommandé', fine: 'Coupe au plus près, même les cases collées' };
const ASR_TXT = { auto: 'Choisie selon l’appareil', tiny: 'Modèle léger (40 Mo), le plus rapide', base: 'Bon équilibre (80 Mo)', small: 'Le plus juste, mais lourd (250 Mo) et plus lent' };
const QUAL_TXT = { eco: 'Pages plus légères, idéal en 4G', std: 'Net sur l’écran, recommandé', max: 'Au plus près du fichier d’origine, plus lourd' };
function renderSettings() {
  const v = $('#v-settings');
  const connected = tokenOk();
  const syncTxt = !SET.sync ? 'Désactivée sur cet appareil' : !connected ? 'En attente de connexion' : lastSync ? 'À jour · ' + ago(lastSync) : 'Pas encore synchronisée';
  const compte = '<div class="group"><h2>Compte</h2><div class="cell">' +
    (connected || AUTH.email ? '<div class="it"><span class="avatar">' + esc((AUTH.email || '?').slice(0, 2).toUpperCase()) + '</span><span class="lb"><span>' + esc(AUTH.email || 'Compte Google') + '</span><small>Google Drive</small></span>' +
      (connected ? '<span class="tag ok">Connecté</span>' : '<span class="tag warn">Session expirée</span>') + '</div>' : '') +
    (!connected ? '<button class="it act" data-act="login">Se connecter avec Google</button>' : '') +
    '<button class="it" data-act="folder"><span class="lb"><span>Dossier de la bibliothèque</span><small>' + esc(ROOT.name) + '</small></span><span class="v" style="color:var(--link)">Changer</span></button>' +
    sw('sync', 'Synchroniser la progression', syncTxt) +
    (connected ? '<button class="it act" data-act="refresh"><span class="lb"><span>Mettre à jour la bibliothèque</span><small>' + (LIB && LIB.at ? 'Dernière mise à jour ' + ago(LIB.at) : '') + '</small></span>' + (refreshing ? '<span class="spin"></span>' : '') + '</button>' : '') +
    (connected ? '<button class="it act red" data-act="logout">Se déconnecter</button>' : '') +
    '</div><span class="foot">La progression et Ma liste sont rangées dans un espace caché de ton Drive : tu reprends au même endroit sur l’iPhone, l’iPad et le Mac.</span></div>';
  const lecture = '<div class="group"><h2>Lecture</h2><div class="cell">' +
    segRow('mode', 'Mode par défaut', [['panel', 'Case par case'], ['page', 'Page entière']]) +
    segRow('dirManga', 'Sens des mangas', [['rtl', 'Manga'], ['ltr', 'BD']]) +
    segRow('dirComics', 'Sens des comics', [['rtl', 'Manga'], ['ltr', 'BD']]) +
    segRow('cut', 'Découpe des cases', [['large', 'Large'], ['normal', 'Normale'], ['fine', 'Fine']], CUT_TXT[SET.cut]) +
    sw('closeup', 'S’approcher des petites bulles', 'Quand le texte d’une case reste trop petit à l’écran, un gros plan suit la case entière') +
    sw('anim', 'Glisser d’une case à l’autre', 'Petite animation entre deux cases') + sw('autoFs', 'Ouvrir en plein écran') + sw('hint', 'Montrer l’aide des gestes') +
    '</div><span class="foot">Le sens se règle aussi série par série, avec le bouton « BD / Manga » sur la page de la série et dans le lecteur.</span></div>';
  const livres = '<div class="group"><h2>Livres</h2><div class="cell">' +
    '<button class="it" data-act="bfolder"><span class="lb"><span>Dossier des livres</span><small>' + esc(BROOT ? BROOT.name : 'Facultatif : romans et livres en PDF') + '</small></span><span class="v" style="color:var(--link)">' + (BROOT ? 'Changer' : 'Choisir') + '</span></button>' +
    '</div><span class="foot">Un PDF ou un dossier par livre. Les livres s’ouvrent en mode Texte, remis en page pour l’écran.</span></div>';
  const audio = '<div class="group"><h2>Livres audio</h2><div class="cell">' +
    '<button class="it" data-act="afolder"><span class="lb"><span>Dossier des livres audio</span><small>' + esc(AROOT ? AROOT.name : 'Facultatif : en plus de « ' + ROOT.name + ' »') + '</small></span><span class="v" style="color:var(--link)">' + (AROOT ? 'Changer' : 'Choisir') + '</span></button>' +
    sw('transcribe', 'Retranscription en direct', 'Le texte du livre défile phrase par phrase pendant l’écoute') +
    sw('wordSync', 'Mot à mot', 'Chaque mot s’allume quand le narrateur le dit') +
    segRow('asrModel', 'Reconnaissance', [['auto', 'Auto'], ['tiny', 'Rapide'], ['base', 'Équilibrée'], ['small', 'Précise']], ASR_TXT[SET.asrModel]) +
    '<div id="prepbox">' + renderPrepBox() + '</div>' +
    '<button class="it act" data-act="cleartr">Effacer les retranscriptions de cet appareil</button>' +
    '</div><span class="foot">La reconnaissance vocale tourne sur l’appareil : le son n’est envoyé nulle part. Le modèle est téléchargé une seule fois. Si un fichier .srt, .vtt ou .lrc porte le même nom que le livre audio, ses sous-titres sont utilisés à la place.</span></div>';
  const qual = '<div class="group"><h2>Qualité des pages</h2><div class="cell">' + segRow('quality', 'Affichage', [['eco', 'Économe'], ['std', 'Standard'], ['max', 'Maximale']], QUAL_TXT[SET.quality]) + '</div></div>';
  const hasConn = !!(navigator.connection && 'type' in navigator.connection);
  const stock = '<div class="group"><h2>Téléchargements et stockage</h2><div class="cell"><div class="usage" id="usage"><div class="hd"><span>Place utilisée sur cet appareil</span><b id="utot">…</b></div>' +
    '<div class="bars" id="ubars"></div><div class="leg" id="uleg"></div></div>' +
    segRow('keep', 'Tomes récents gardés', [['1', '1'], ['2', '2'], ['5', '5']], 'En plus des tomes téléchargés') +
    (hasConn ? sw('wifi', 'Télécharger en Wi-Fi seulement') : '') +
    '<button class="it act" data-act="clearcache">Vider le cache</button><button class="it act red" data-act="delall">Supprimer tous les téléchargements</button></div>' +
    '<span class="foot">Le cache garde les derniers tomes ouverts pour les rouvrir vite. Les tomes téléchargés se lisent sans réseau. Tes fichiers dans Google Drive ne sont jamais touchés.</span></div>';
  const look = '<div class="group"><h2>Apparence</h2><div class="cell">' +
    segRow('paper', 'Fond de lecture', [['black', 'Noir'], ['grey', 'Gris'], ['paper', 'Papier']]) + '</div></div>';
  const about = '<div class="group"><h2>À propos</h2><div class="cell"><div class="it"><span class="lb"><span>Version</span></span><span class="v">' + VERSION + '</span></div>' +
    '<div class="it"><span class="lb"><span>Catalogues</span></span><span class="v">AniList, Wikipédia, Google Books</span></div>' +
    '<button class="it act" data-act="news"><span class="lb"><span>Quoi de neuf</span></span>' + I.chev + '</button>' +
    '<a class="it act" href="https://drive.google.com/drive/folders/' + esc(ROOT.id) + '" target="_blank" rel="noopener"><span class="lb"><span>Ouvrir le dossier dans Google Drive</span></span>' + I.chev + '</a>' +
    (IOS && !STANDALONE ? '<div class="it"><span class="lb"><span>Installer l’appli</span><small>Partager › Sur l’écran d’accueil</small></span></div>' : '') + '</div></div>';
  v.innerHTML = navbar({ back: wide() ? '' : route().from || 'Retour', title: 'Réglages' }) + '<div class="page"><div style="display:flex;flex-direction:column;gap:6px"><h1>Réglages</h1>' +
    '<span class="small wide-only" style="font-size:15px;color:var(--muted)">Ton compte, ta façon de lire et la place prise sur cet appareil.</span></div>' +
    '<div class="settings"><div class="col">' + compte + stock + livres + audio + '</div><div class="col">' + lecture + qual + look + about + '</div></div></div>';
  if (!wide()) { const n = $('.navbar', v); if (n && !n.querySelector('.back')) n.insertAdjacentHTML('afterbegin', '<button class="back press" data-act="back">' + I.back + 'Bibliothèque</button>'); }
  paintSegs(v); paintUsage();
}
function ago(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'à l’instant'; if (s < 3600) return 'il y a ' + Math.round(s / 60) + ' min';
  if (s < 86400) return 'il y a ' + Math.round(s / 3600) + ' h';
  return 'le ' + new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}
async function paintUsage() {
  const pinned = [...LOCAL.values()].filter((m) => m.pinned), cache = [...LOCAL.values()].filter((m) => !m.pinned);
  const sum = (a) => a.reduce((s, m) => s + (m.bytes || 0), 0);
  let covers = 0; try { for (const b of await idbAll('covers')) covers += (b && b.size) || 0; } catch (e) {}
  const parts = [{ l: 'Tomes téléchargés' + (pinned.length ? ' · ' + plural(pinned.length, 'tome') : ''), b: sum(pinned), c: 'var(--accent)' },
    { l: 'Tomes récents (cache)' + (cache.length ? ' · ' + plural(cache.length, 'tome') : ''), b: sum(cache), c: '#4f8cff' },
    { l: 'Couvertures', b: covers, c: 'var(--muted2)' }];
  const tot = parts.reduce((s, p) => s + p.b, 0);
  let quota = 0; try { const e = await navigator.storage.estimate(); quota = e.quota || 0; } catch (e) {}
  const scale = Math.max(tot * 1.25, Math.min(quota || 0, 8e9), 1e9);
  if (!$('#utot')) return;
  $('#utot').textContent = tot ? fmtSize(tot) : '0 Mo';
  $('#ubars').innerHTML = parts.map((p) => '<i style="width:' + (p.b / scale * 100).toFixed(2) + '%;background:' + p.c + '"></i>').join('');
  $('#uleg').innerHTML = parts.map((p) => '<div><i style="background:' + p.c + '"></i><span>' + p.l + '</span><em>' + (p.b ? fmtSize(p.b) : '—') + '</em></div>').join('');
}
function applyTheme() {
  const t = 'dark'; // SuGoy est toujours en sombre
  const root = document.documentElement; root.dataset.theme = t; root.dataset.paper = SET.paper;
  const m = $('meta[name="theme-color"]'); if (m) m.content = '#000000';
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (SET.theme === 'auto') applyTheme(); });
const NEWS = [
  ['5.6.2', 'Les gros CBR (Infinity, Secret Wars, les Avengers de Hickman…) se lisent pendant qu’ils arrivent, sans attendre tout le fichier. Leurs pages ne se bloquent plus en cours de lecture. Et la page Infinity ouvre ton album au lieu du petit magazine n° 1.'],
  ['5.6.0', 'Une petite pastille sur chaque couverture : touche-la pour marquer un comics, un manga ou un livre comme lu, touche-la encore pour revenir en arrière (tu retrouves la page où tu en étais). Les compteurs, la suite à lire et tes autres appareils suivent.'],
  ['5.5.2', 'Case par case, refait : chaque case est montrée en entier, sans bulle coupée. Une bulle posée entre deux cases ? Les deux cases s’affichent ensemble. Les cases collées, les gouttières très fines ou penchées, les pages à contour noir, les cases posées par-dessus d’autres et les doubles pages sont bien mieux reconnues. La couverture reste entière, et le petit aperçu de page (en bas à droite, sur ordinateur et tablette) remarche. Quand les barres sont affichées, la case se cale entre elles. Et si le texte reste trop petit (sur téléphone surtout), un gros plan sur les bulles suit la case entière : ça se règle dans Réglages, Lecture.'],
  ['5.4.1', 'Livres range tes sagas à part : Harry Potter et The Witcher ont chacun leur bloc, avec leurs tomes dans l’ordre.'],
  ['5.4.0', 'Chaque univers s’ouvre sur « À la une » : ta lecture en cours, des idées prises dans ton Drive et tes guides avec leur avancement. « Séries » réunit toutes tes séries, avec tes collections en filtres.'],
  ['5.3.1', 'Marvel, DC et Star Wars ont leur logo : sur les cases, en titre de leur page et dans les petites icônes du haut.'],
  ['5.3.0', 'Comics s’ouvre sur le choix de l’univers : Marvel, DC, Star Wars ou Indépendants. Chacun a sa page et sa couleur, avec seulement ses comics. Les petites icônes en haut passent de l’un à l’autre.'],
  ['5.2.3', 'Les Must-Have sont de nouveau en vue : tes albums en haut de Comics, et un onglet Must-Have pour toute la collection.'],
  ['5.2.2', 'La croix du petit lecteur audio le ferme sans changer de page. Les couvertures ne clignotent plus en arrivant dans un rayon.'],
  ['5.2.1', 'Changer de rayon (Accueil, Manga, Comics, Livres) fait passer un volet en biais ; les autres onglets changent d’un coup, sans fondu. Sur la page d’un livre audio, un bouton coupe le texte et la retranscription ; il est aussi dans le lecteur (« Texte »).'],
  ['5.2.0', 'Les animations de la maquette sont là : la couverture s’ouvre comme un livre sur la planche et se referme quand tu quittes, elle vole du rayon à la fiche, et la case de l’Accueil se déplie. Sur téléphone, tire une fiche vers le bas pour la fermer. Une croix ferme le petit lecteur audio en gardant ta place. Les runs répartis sur plusieurs dossiers, comme Spider-Man par Dan Slott, sont reconnus. Les textes des boutons ne débordent plus.'],
  ['5.1.0', 'La nouvelle interface est partout : Manga, Comics, Livres, fiches, guides, recherche, réglages et lecture. Comics a sept onglets : Séries, Événements, Personnages, Chronologie, Runs, Magazines et Toutes. Les événements se filtrent par héros. L’ordre de lecture des comics suit des flèches, comme une planche.'],
  ['5.0.0', 'Nouvelle interface, première étape. L’Accueil s’ouvre sur la case où tu t’es arrêté, puis une bande en biais par rayon. La couverture que tu touches grandit jusqu’à la page, et revient à sa place quand tu fermes. Sur ordinateur et tablette, la barre du haut flotte en verre. Livres audio : le plein écran montre la pochette et les commandes à gauche, le texte à droite (le bouton « A− / A+ » règle sa taille).'],
  ['4.9.2', 'Livres audio : le vrai texte du livre s’affiche pendant l’écoute, calé mot à mot sur la voix du narrateur. Il suffit de poser le livre numérique (.epub) dans le dossier du livre audio, dans ton Drive. Dans la phrase lue, chaque mot s’allume quand il est dit (réglage « Mot à mot »). Fini les noms écorchés et les phrases répétées de la reconnaissance vocale. Le texte reste sur ton Drive et tes appareils, et il est gardé pour l’écoute sans réseau.'],
  ['4.8.0', 'Tous les événements de ton Drive sont dans la chronologie. Beaucoup étaient cachés dans tes magazines : Infinity Gauntlet dans les Récits complets, L’Ère d’Apocalypse, Onslaught, Le complexe du messie, La guerre des rois, Annihilation, Le retour du messie, Spider-Island, Maximum Carnage, Axis… Chacun a sa page, avec les bons numéros réunis dans l’ordre même s’ils viennent de revues différentes, son titre français, et « Histoire principale » / « Histoire complète » quand il a des récits liés. Un numéro qui manque garde sa place, en « Non dispo ». Et « Kiosque » s’appelle maintenant « Magazines ».'],
  ['4.7.1', '« Histoire principale » et « Histoire complète » sont de nouveau bien visibles sur les événements et les guides : deux grands boutons, avec le choix en cours allumé. Spider-Geddon, The Clone Conspiracy, Civil War II, War of the Realms et Dark Reign les ont aussi. Et il n’y a plus qu’un seul Secret Wars, celui de Hickman : ceux de 1984 et 1985 ne sont plus dans la chronologie, et tes épisodes à l’unité et tes magazines s’ouvrent en bas de son « Histoire complète ».'],
  ['4.7.0', 'Plus facile à utiliser : sur la page Comics, un sommaire apparaît en haut quand tu descends (Marvel, DC, Personnages, Guides…) et t’amène directement à la section. Sur les longues pages, un bouton ramène en haut. Les petits textes sont agrandis, les onglets et les petits liens sont plus faciles à toucher, et une rangée d’onglets qui dépasse se fond sur le côté. Le retour en arrière retombe où tu étais, même d’un personnage à l’autre. Tu peux toucher un autre bouton sans attendre la fin d’une transition, et la barre du haut ne saute plus. Au clavier : ⌘K (ou /) pour chercher, Échap pour revenir.'],
  ['4.6.0', 'La chronologie prend le style de Comics Tracker : un grand titre avec tes chiffres, le fil en onglets (Univers Marvel ou un de tes personnages), une grande carte « Tu en es à » avec Continuer et le guide de lecture, puis les événements rangés dans les périodes du site (Classics, Marvel Now, All-New All-Different, Fresh Start, Timeless) en frise de couvertures. Point plein : dans ton Drive ; à moitié : en cours ; vide : non dispo. Un événement absent a aussi sa nouvelle page, avec ses numéros en cases « Non dispo ». Et l’appli est plus fluide : une page déjà ouverte revient tout de suite quand rien n’a changé, les couvertures déjà vues s’affichent sans fondu, la page Comics se prépare en avance, les transitions sont plus courtes et plus rien ne clignote quand la bibliothèque se met à jour.'],
  ['4.5.1', 'Page Comics : DC Comics s’affiche comme Marvel, en dessous, puis les Indés, chacun en pleine largeur avec des tuiles de la même taille. Star Wars a maintenant sa propre section, à part de Marvel (ses dossiers vont dans Comics › Star Wars).'],
  ['4.5.0', 'Les personnages comme sur Comics Tracker, et seulement les tiens : sur la page Comics, des cartes en portrait (« Voir les 21 personnages »), puis une page « Tous les personnages » avec une recherche. La page d’un personnage montre maintenant toutes ses œuvres de Comics Tracker, époque par époque (Âge classique, Ère moderne, Période actuelle, Hors continuité), avec pour chacune ses numéros et si elle est dans ton Drive, en partie, ou « Non dispo ». Tout ce que tu as en plus (les magazines du kiosque…) est dans « Aussi dans ton Drive ». Must-Have : les albums que tu as sont en haut, les autres en bas, marqués « Non dispo ». Et partout : le bouton retour et les onglets soulignés du site.'],
  ['4.4.0', 'Nouvelle section « Collections » sur la page Comics, comme sur Comics Tracker, avec la collection Must-Have de Marvel : ses 109 albums en couvertures, une recherche « Rechercher un tome… », et un tri Tous / Dans ton Drive / À acheter. Touche un album pour voir son sommaire, son nombre de pages et si tu as déjà ces numéros ailleurs dans ton Drive. Quand tu en achètes un, range-le dans Comics › Marvel › Must-Have : sa couverture s’allume dans la collection.'],
  ['4.3.5', 'Le bouton d’un guide dit « Lire » tant que tu n’as pas ouvert l’album, et donne son vrai nom : « Top BD n°18 » plutôt que « N° 18 ».'],
  ['4.3.4', 'Nouveau guide de lecture : « Guide lecture Doom », repris de la page Avengers: Doomsday de Comics Tracker. Six étapes pour connaître Fatalis : Books of Doom, Triomphe et Tourment (Top BD n°18), les Fantastic Four puis les Avengers de Hickman jusqu’à Secret Wars, Infamous Iron Man et le Doctor Doom de Cantwell. Il est dans Comics › Guides de lecture, juste après la saga Secret Wars.'],
  ['4.3.3', 'Deux choix clairs sur les événements et les guides : « Histoire principale » et « Histoire complète », à la place des versions (« Hickman », « Épisodes »…). Pour Secret Wars, comme sur Comics Tracker : l’histoire principale, ce sont les 5 tomes du parcours Débutant (Avengers, New Avengers, Time Runs Out 1 et 2, Secret Wars) ; l’histoire complète, les 42 albums du guide. Tes différentes versions de l’event sont réunies : SuGoy prend dans chacune les fichiers dont il a besoin. Pour King in Black : l’histoire principale suit le guide de Comics Tracker, l’histoire complète range tous tes numéros.'],
  ['4.3.2', 'Les tuiles de la page Comics (collections, guides de lecture, tes runs) sont plus grandes : on voit mieux leur couverture, et leurs titres sont plus gros.'],
  ['4.3.1', 'Les événements qui suivent un guide de Comics Tracker ont maintenant le choix : « Comme Comics Tracker », exactement comme sur le site (un cadre par album), ou « Version complète », numéro par numéro. Pour King in Black, la version complète range les 68 numéros de ton dossier à leur place : Venom, Atlantis Attacks, puis chaque tie-in (The Union, Thunderbolts, Black Cat, S.W.O.R.D., Savage Avengers…) entre les numéros de la série principale, et Symbiote Spider-Man et Namor à part. Les numéros sont mieux reconnus : « King in Black - Spider-Man » n’est plus pris pour « Symbiote Spider-Man », « King in Black - Scream » n’est plus pris pour « Absolute Carnage: Scream », et « Venom v4 #16 » est bien « Venom #16 ».'],
  ['4.3', 'Toutes les pages reprennent la maquette. Comics : Marvel en pleine largeur, DC et Indés côte à côte, les personnages en ronds, la frise des grands événements Marvel, puis les guides et tes runs ; « + Collection » crée un dossier comme sur Comics Tracker. Manga : « À découvrir » avec « + Ma liste ». Livres : la grande carte « Reprendre l’écoute ». Une série montre sa grande couverture, son compteur et ses tomes en couvertures (cochés quand ils sont lus). Un événement a son titre à gauche, ses chiffres et ses boutons à droite, et son ordre de lecture dans un cadre. Chaque rayon a sa couleur de titres : jaune pour Manga, rouge pour Comics, turquoise pour Livres.'],
  ['4.2.5', 'L’accueil reprend la maquette : l’image de fond de la une et des bandes est la couverture en noir et blanc, cadrée de près comme une case et teintée aux couleurs du rayon, sur les trois quarts de droite. Sur ordinateur, la suite de ta lecture se range en bas à droite de la une, le bouton devient « Reprendre · le tome », et chaque bande met le nom du rayon dans une colonne à gauche. Les pages Manga et Livres retrouvent enfin leur ambiance complète (bleu nuit et boutons rouges pour Manga, indigo pour Livres) : le thème sombre de base l’écrasait.'],
  ['4.2.4', 'Les couvertures des albums « non dispo » passent par la propre clé Google Books de SuGoy : elles ne s’arrêtent plus quand le quota commun de Google est épuisé.'],
  ['4.2', 'Tous les guides de Comics Tracker (Batman, Daredevil, X-Force, Green Lantern, Ultimate Spider-Man, Marvel cosmique) et ses 166 runs. Une version qui suit un auteur montre son run : « Avengers par Hickman » sur l’onglet Hickman de Secret Wars, « Venom par Donny Cates » sur Venom (Cates). Les albums « non dispo » ont maintenant leur couverture, quand Google Books la connaît.'],
  ['4.1', 'Comics façon Comics Tracker : chaque événement suit le guide de lecture du site (House of M, Civil War, Secret Invasion, Siege, King in Black, la saga Secret Wars de Hickman…), tout en cadres avec des flèches en serpent. Les albums que tu n’as pas sont quand même là, en pointillés, marqués « Non dispo ». Les tomes d’une série de comics passent aussi en cadres, et la page Comics montre les guides de lecture.'],
  ['4.0', 'Nouveau look, inspiré de Comics Tracker. Chaque rayon a son ambiance : Manga en nuit étoilée (bleu nuit, boutons rouges), Comics en violet étoilé, Livres en nuit violette. Sur ordinateur, une barre en haut : Accueil, Manga, Comics, Livres ; sur téléphone, les mêmes onglets en bas. L’accueil montre ta dernière lecture à la une, avec sa couverture en fond, puis une bande par rayon. Comics : les collections rangées par éditeur comme sur Comics Tracker (Marvel Now, New 52, DC Rebirth…), et le bouton pour créer leurs dossiers dans ton Drive. Les événements montrent leur ordre de lecture en serpent, avec des flèches.'],
  ['3.4.1', 'Un événement peut avoir sa propre version rangée dans l’ordre de lecture d’un site (comme « Secret Wars (2015) - Avengers par Hickman ») : elle apparaît sous son nom sur la page de l’événement. Les longs titres de tomes passent sur deux lignes.'],
  ['3.4', 'Capture recadrable : le bouton appareil photo montre maintenant toute la page avec un cadre. Tire ses coins ou ses bords pour élargir ou resserrer, fais-le glisser pour le déplacer, ou choisis Case, Écran ou Page entière, puis enregistre ou télécharge.'],
  ['3.3', 'Nouveau plein écran : la planche seule. Touche-la pour faire monter la barre du bas, avec le titre, toutes les pages sur une seule ligne et le bouton pour sortir du plein écran. Les pages se tournent en touchant les bords noirs (à droite la suivante, à gauche la précédente), jamais la planche : tu peux zoomer sans tourner la page par erreur. Le bouton plein écran est maintenant en bas à droite, et le bouton des pages ouvre la même ligne de pages.'],
  ['3.2', 'Les gros CBZ (comme les intégrales de plusieurs centaines de Mo) s’ouvrent tout de suite : les pages arrivent une à une depuis Google Drive au lieu d’attendre le fichier entier. Le bouton Télécharger reste là pour les lire hors ligne.'],
  ['3.1', 'Les couvertures des archives RAR récentes (RAR 5) s’affichent sans télécharger le tome, et SuGoy saute les pages de crédits des équipes de scan. Les tomes nommés comme « Monster - Intégrale Deluxe - 04T-01 » deviennent « Tome 1 », rangés dans l’ordre, et l’édition s’affiche sur la fiche de la série.'],
  ['3.0', 'Nouveau look, plus simple : fond noir, violet, grands titres en Bebas Neue et barres en verre. Trois onglets (Accueil, Bibliothèque, Chronologie) et la recherche à côté. La Chronologie suit l’univers Marvel ou un héros depuis le début, avec ce que tu as, ce que tu as lu et ce qui manque à ton Drive. Pages des séries, des héros et des événements revues : ordre de lecture en listes, filtre « Manquants » et liens Avant / Ensuite.'],
  ['2.16', 'SuGoy passe au violet : boutons, liens, barres de progression et icône prennent le violet d’Apple, sur fond noir.'],
  ['2.15.3', 'Comics : la partie « Par personnage » montre chaque héros avec une image, prise sur une couverture de ton Drive (sa série de départ, sinon sa plus longue série).'],
  ['2.15', 'Case par Case s’appelle désormais SuGoy (« génial ! » en japonais). Tout le reste ne change pas : ta bibliothèque, tes lectures en cours et tes tomes téléchargés.'],
  ['2.14.3', 'Comics : Marvel et DC séparés. Les personnages sont rangés par éditeur (Marvel, DC Comics, autres éditeurs), chaque fiche indique sa maison, et les crossovers Marvel × DC sont signalés dans la chronologie. Les noms s’affichent en entier sous les couvertures, et les boutons sont moins serrés.'],
  ['2.14.2', 'Comics : les noms des événements s’affichent en entier dans la chronologie, le bouton « Commencer » ne déborde plus de la fiche, et les étiquettes des fichiers téléchargés (« [Comics Fr] », « [Digital-1920] ») disparaissent des titres.'],
  ['2.14', 'Nouveau rangement des comics, sur iPhone, iPad et ordinateur. Personnages : une tuile par héros, puis sa fiche avec « Par où commencer », ses séries décennie par décennie et ses événements. Événements : une frise de 1993 à 2020 ; chaque événement est une seule fiche qui réunit ses épisodes, ses albums et ses magazines du kiosque, avec son ordre de lecture en étapes, les numéros manquants à leur place, « Avant de lire » et « Ensuite » pour enchaîner les événements. Collections : les sagas et les revues du kiosque.'],
  ['2.13.1', 'Couvertures des CBZ trouvées deux à quatre fois plus vite (deux requêtes au lieu de quatre), trois à la fois, en commençant par celles à l’écran.'],
  ['2.13', 'Comics rangés pour les lire dans l’ordre : par Personnages (Spider-Man, X-Men, Avengers…), par Événements (Civil War, Secret Wars… de 2005 à aujourd’hui), par Sagas (Ultimate, All-New, Marvel Legacy, Fresh Start…) et au Kiosque (Strange, Nova, Titans… décennie par décennie). Chaque magazine du kiosque réunit ses séries (Série 1, Série 2…), ses hors-séries et ses « Extra » ; chaque événement, son prélude et ses tie-ins. « Tout voir » ouvre un rayon entier, du plus ancien au plus récent.'],
  ['2.12.6', 'Les CBR que l’ancien lecteur refusait (« filtres » RAR) s’ouvrent maintenant, grâce au décompresseur officiel UnRAR.'],
  ['2.12.5', 'Les couvertures calculées sur le Mac sont partagées avec ton téléphone et ta tablette : plus besoin d’attendre qu’ils relisent chaque BD.'],
  ['2.12', 'Bibliothèque rangée en dossiers reconnue : éditeur › personnage › série, événements (Prérequis, Prélude, Main Event) lus dans l’ordre comme une seule série, numéros absents du Drive affichés à leur place, doublons fusionnés. Les comics sont classés par rayon (Événements, Spider-Man, Venom…), et les couvertures des CBZ et CBR apparaissent sans les télécharger.'],
  ['2.11', 'Livres audio : les lignes avant et après celle lue deviennent floues, comme les paroles d’Apple Music (net dès que tu fais défiler). En plein écran sur ordinateur, la souris disparaît quand elle ne bouge pas. Préparation du texte : passages oubliés réécoutés et complétés, et reconnexion automatique à Google pour tourner toute la nuit.'],
  ['2.10', 'Préparation du texte des livres audio refaite pour la précision : passages coupés dans les silences, noms propres du livre fournis au modèle, chaque passage vérifié et refait s’il est incomplet, lignes changées seulement aux pauses marquées du narrateur. Elle reprend toute seule si l’onglet a été fermé.'],
  ['2.9.1', 'Plein écran : deux fonds au choix, « Fond pochette » ou « Fond uni » (bouton en haut à gauche).'],
  ['2.9', 'Plein écran des livres audio plus fluide : le texte glisse sans à-coups, et se fait défiler au doigt. Quatre présentations au choix (bouton en haut à gauche) : pochette en fond, texte seul, pochette en haut, page de livre.'],
  ['2.8.5', 'Texte des livres audio découpé selon les pauses du narrateur : la ligne en blanc suit sa voix, groupe de mots par groupe de mots. « Tous les livres audio » dans Préparer le texte.'],
  ['2.8.4', 'Texte des livres audio plus juste : préparation avec le grand modèle Whisper (large v3 turbo) sur le Mac, répétitions parasites supprimées, texte remis à jour quand tu avances ou recules. pour lire le texte en grand pendant l’écoute (bouton à côté de « Texte »). L’écran reste allumé, les commandes se cachent toutes seules.'],
  ['2.8.2', 'Le texte des livres audio s’affiche en phrases entières (plus de « M. » tout seul ni de phrase coupée en deux).'],
  ['2.8', 'Préparer le texte d’un livre audio (Réglages › Livres audio) : retranscription précise faite d’avance sur le Mac, texte prêt et bien calé sur le téléphone. Retranscription en direct mieux calée sur les MP3 et plus solide sur iPhone.'],
  ['2.7.4', 'Plus léger sur iPhone : couvertures sans effets de flou coûteux, petit modèle de retranscription sur téléphone, et garde-fou si la mémoire manque.'],
  ['2.7.3', 'Vraies couvertures pour les livres et les livres audio (pochettes de l’édition audio française quand elles existent).'],
  ['2.7.2', 'Les livres de ton Drive sont trouvés tout seuls : le dossier « Livre Audio » et, juste à côté, le dossier « Livre » des PDF (réglable dans Réglages › Livres) ; une collection rangée en sous-dossiers (Harry Potter › T1, T2…) donne un livre par tome.'],
  ['2.7', 'Nouvelle section Livres : les romans en PDF s’ouvrent en mode Texte, remis en page pour le téléphone (taille, police et justification dans Aa). Livres audio (mp4, m4a, m4b, mp3) avec chapitres, vitesse, minuterie et retranscription phrase par phrase en direct.'],
  ['2.6', 'Lecteur : toucher la moitié droite pour avancer et la moitié gauche pour reculer (cases et pages), pincer pour zoomer, glisser vers le haut pour voir toutes les pages, bouton capture.'],
  ['2.5', 'La croix pour quitter la lecture passe en haut à droite, un peu plus bas ; le plein écran passe à gauche.'],
  ['2.4', 'Une croix dans le lecteur, toujours visible, pour quitter la lecture.'],
  ['2.3', 'Clavier : flèche droite et flèche bas avancent toujours à la case suivante, dans le sens de lecture choisi (BD ou manga).'],
  ['2.2', 'Découpe des cases bien plus précise : scans avec du grain, papier jauni, cases qui ne sont pas en grille, bulles qui débordent, cases sans cadre. Nouveau réglage « Découpe des cases ».'],
  ['2.1', 'Les comics viennent aussi de Wikipédia : toutes les séries dans la recherche (Spider-Man, Batman…), couvertures de la sélection comics, résumés en français. Meilleur classement Mangas / Comics. Transition plus propre vers les Réglages.'],
  ['2.0', 'Nouvelle appli : Mangas et Comics séparés, Découvrir (tendances et suggestions), Ma liste synchronisée, recherche dans les catalogues, plein écran, réglages complets, thème clair, iPad avec barre latérale repliable.'],
  ['1.3', 'Mises à jour automatiques de l’appli.'],
  ['1.2', 'Couvertures de chaque tome, noms de tomes propres, lecture des gros PDF sans tout télécharger.'],
  ['1.1', 'Les raccourcis Google Drive (dossiers partagés depuis un autre compte) sont suivis.']
];
function openNews() {
  openSheet('<div class="phead"><b>Quoi de neuf</b><button data-act="closesheet">OK</button></div><div class="settings" style="display:flex;flex-direction:column;gap:12px">' +
    NEWS.map(([v, t]) => '<div class="cell"><div class="it" style="align-items:flex-start;flex-direction:column;gap:4px;padding:14px 16px"><b>Version ' + v + '</b><span style="color:var(--text2);font-size:15px;line-height:1.45">' + esc(t) + '</span></div></div>').join('') + '</div>');
}
async function openFolders(kind) {
  if (!tokenOk()) { login(false); return; }
  const au = kind === 'aroot' || kind === 'broot', R = kind === 'broot' ? BROOT : AROOT, curId = au ? (R && R.id) : ROOT.id, attr = au ? 'data-' + kind : 'data-root';
  openSheet('<div class="phead"><b>' + (kind === 'broot' ? 'Dossier des livres' : au ? 'Dossier des livres audio' : 'Dossier de la bibliothèque') + '</b><button data-act="closesheet">Annuler</button></div><div id="flist" class="cell"><div class="it"><span class="spin"></span><span class="lb"><span>Chargement de tes dossiers…</span></span></div></div>' +
    '<p class="small" style="margin:12px 4px 0">' + (kind === 'broot' ? 'Choisis le dossier où sont tes livres en PDF : un fichier ou un dossier par livre.' : au ? 'Choisis le dossier où sont tes livres audio : un fichier ou un dossier par livre.' : 'Choisis le dossier qui contient un sous-dossier par série.') + '</p>');
  try {
    const q = (s) => api('files?q=' + encodeURIComponent(s) + '&fields=files(id,name)&orderBy=name&pageSize=200&' + ALL).then((r) => r.json()).then((j) => j.files || []);
    const [mine, shared] = await Promise.all([q("'root' in parents and mimeType='" + FOLDER + "' and trashed=false"), q("sharedWithMe and mimeType='" + FOLDER + "' and trashed=false").catch(() => [])]);
    const row = (f, tag) => '<button class="it" ' + attr + '="' + esc(f.id) + '" data-name="' + esc(f.name) + '">' + I.folder.replace('<svg', '<svg width="22" height="22" style="color:var(--link)"') +
      '<span class="lb"><span>' + esc(f.name) + '</span>' + (tag ? '<small>' + tag + '</small>' : '') + '</span>' + (f.id === curId ? I.check.replace('<svg', '<svg width="20" height="20" style="color:var(--link)"') : '') + '</button>';
    // Un niveau plus bas aussi (ex. « Films : Séries : Spectacles : Livres › Livres audio »)
    let sub = [];
    if (au) {
      const down = (list) => Promise.all(list.slice(0, 12).map((f) => q("'" + f.id + "' in parents and mimeType='" + FOLDER + "' and trashed=false").then((k) => k.filter((x) => /livre|audio|book|roman/i.test(x.name)).map((x) => ({ ...x, name: f.name + ' › ' + x.name }))).catch(() => []))).then((a) => a.flat());
      try { const l1 = await down(mine), l2 = await down(l1); sub = [...l1, ...l2].sort((a, b) => natural(a.name, b.name)); } catch (e) {}
    }
    const el = $('#flist'); if (!el) return;
    el.innerHTML = (au && R ? '<button class="it act red" ' + attr + '="none">Ne plus utiliser ce dossier</button>' : '') +
      (sub.map((f) => row(f)).join('') + mine.map((f) => row(f)).join('') + shared.map((f) => row(f, 'Partagé avec toi')).join('') || '<div class="it">Aucun dossier trouvé.</div>');
  } catch (e) { const el = $('#flist'); if (el) el.innerHTML = '<div class="it">Impossible de lister tes dossiers pour l’instant.</div>'; }
}

/* ---------- Feuilles et confirmations ---------- */
function openSheet(html) {
  closeSheet(true);
  const s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = '<div class="scrim" data-act="closesheet"></div><div class="panel" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
  document.body.appendChild(s); hydrateCovers(s);
  requestAnimationFrame(() => requestAnimationFrame(() => { s.classList.add('open'); paintSegs(s); }));
  // Glisser vers le bas pour fermer (téléphone)
  const panel = $('.panel', s); let y0 = null, dy = 0;
  panel.addEventListener('touchstart', (e) => { if (panel.scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; panel.style.transition = 'none'; } }, { passive: true });
  panel.addEventListener('touchmove', (e) => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0 && !wide()) panel.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
  panel.addEventListener('touchend', () => { if (y0 == null) return; panel.style.transition = ''; panel.style.transform = ''; if (dy > 110 && !wide()) closeSheet(); y0 = null; });
  return s;
}
function closeSheet(now) {
  for (const s of $$('.sheet')) {
    if (now) { s.remove(); continue; }
    s.classList.remove('open'); setTimeout(() => s.remove(), 480);
  }
}
function confirmBox(title, text, okLabel) {
  return new Promise((res) => {
    const a = document.createElement('div'); a.className = 'alert';
    a.innerHTML = '<div class="scrim"></div><div class="box" role="alertdialog" aria-label="' + esc(title) + '"><div class="card1"><div class="msg"><b>' + esc(title) + '</b><span>' + esc(text) + '</span></div>' +
      '<button class="ok">' + esc(okLabel) + '</button></div><button class="no">Annuler</button></div>';
    document.body.appendChild(a);
    requestAnimationFrame(() => requestAnimationFrame(() => a.classList.add('open')));
    const done = (v) => { a.classList.remove('open'); setTimeout(() => a.remove(), 420); res(v); };
    $('.ok', a).onclick = () => done(true); $('.no', a).onclick = () => done(false); $('.scrim', a).onclick = () => done(false);
    setTimeout(() => $('.no', a).focus(), 50);
  });
}

/* ---------- Rendu général ---------- */
function render() {
  renderTabs(); renderSide();
  const r = route();
  if (VIEW === 'home') renderHome();
  else if (VIEW === 'lib') renderLib(r);
  else if (VIEW === 'chrono') renderChrono();
  else if (VIEW === 'persos') renderPersos(r);
  else if (VIEW === 'series') renderSeries(r.s);
  else if (VIEW === 'list') renderList();
  else if (VIEW === 'settings') renderSettings();
  else if (VIEW === 'discover') renderDiscover();
}
function onLibrary() {
  // Une série arrivée dans le Drive quitte Ma liste toute seule
  for (const w of wishList()) if (ownedSid(w)) setWish({ key: w.key }, false);
  matchAll();
}
function onAuthChange() { render(); }
function onCover() {}

/* ---------- Événements ---------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button, a, [data-act]'); if (!b) return;
  const d = b.dataset;
  if (d.tab) { tab(d.tab); return; }
  if (d.part) { closeSheet(true); if (d.part !== 'tout') { PART = d.part; ls.set('cpc:part', PART); } LPART = d.part; ls.set('cpc:lpart', LPART);
    if (VIEW === 'lib' && !route().f) { transition('fade', () => renderLib({ p: d.part })); history.replaceState({ v: 'lib', p: d.part }, ''); renderSide(); } else go({ v: 'lib', p: d.part }, depth === 0 && (LEVEL[VIEW] || 0) === 0);
    return;
  }
  if (d.lpart) { LPART = d.lpart; ls.set('cpc:lpart', LPART); if (d.lpart !== 'tout') { PART = d.lpart; ls.set('cpc:part', PART); }
    const v = $('#v-lib'), y = v.scrollTop; history.replaceState({ ...route(), p: d.lpart }, ''); renderLib({ ...route(), p: d.lpart }); v.scrollTop = Math.min(y, v.scrollHeight); renderSide(); return; }
  if (d.go === 'lib') { go({ v: 'lib', f: d.f || '', p: LPART }); return; }
  if (d.persos) { go({ v: 'persos', c: d.persos }); return; }
  if (d.absent) { go({ v: 'arc', n: d.absent }); return; }
  if (d.absentwish) {
    const m = MARVEL_EVENTS.find((x) => x[0] === d.absentwish); if (!m) return;
    const key = 'miss:' + nrmKey(m[0]), on = !wishOn(key);
    setWish({ key, title: m[0], type: 'comics', kind: 'Événement', who: m[3] || '', year: m[1], cover: '', c1: '', c2: '' }, on);
    b.className = 'btn ' + (on ? 'tint' : 'primary') + ' press'; b.textContent = on ? '✓ Dans Ma liste' : 'Ajouter à Ma liste';
    if (on) toast('Ajouté à ta liste'); renderSide(); return;
  }
  if (d.act === 'chfil') { openFilMenu(b); return; }
  if (d.act === 'chold') { CHOLD = true; renderChrono(); return; }
  if (d.dpart) { DPART = d.dpart; renderDiscover(); return; }
  if (d.lkind) { LKIND = d.lkind; renderList(); return; }
  if (d.kind) { SR.kind = d.kind; paintSearch(); runSearch(); return; }
  if (d.idea) { const q = $('#q'); q.value = SR.q = d.idea; $('[data-act="clearq"]').hidden = false; runSearch(); return; }
  if (d.filter) { FILTER = d.filter; renderSeries(route().s); return; }
  if (d.series) { closeSheet(); const r0 = route(); go({ v: 'series', s: d.series, ...(VIEW === 'shelf' ? { from: r0.k } : VIEW === 'hero' ? { from: r0.h } : VIEW === 'event' ? { from: (buildComics().evByKey.get(r0.e) || {}).name } : { from: VNAME[VIEW] }) }); return; }
  if (d.hero) { closeSheet(); const r0 = route(); if (VIEW === 'hero') { go({ v: 'hero', h: d.hero, from: r0.from }, true); return; } go({ v: 'hero', h: d.hero, ...(VIEW === 'event' ? { from: (buildComics().evByKey.get(r0.e) || {}).name } : { from: VNAME[VIEW] }) }); return; }
  if (d.event) { closeSheet(); const r0 = route(); go({ v: 'event', e: d.event, ...(VIEW === 'hero' ? { from: r0.h } : VIEW === 'event' ? { from: (buildComics().evByKey.get(r0.e) || {}).name } : { from: VNAME[VIEW] }) }); return; }
  if (d.evsel) {
    EVSEL = d.evsel; ls.set('cpc:evsel', EVSEL);
    const fl = ($('#v-home .frise') || {}).scrollLeft || 0;
    keepScroll(() => { renderHome(); const fr = $('#v-home .frise'); if (fr) fr.scrollLeft = fl; });
    return;
  }
  if (d.evver) { EVVER[d.ev] = d.evver; ls.set('cpc:evver', EVVER); keepScroll(rerenderComics); return; }
  if (d.phase) {
    // replier / déplier une partie de l'ordre de lecture (sur grand écran : afficher tous ses numéros)
    const k = d.ek, i = +d.phase, root = $('#v-' + VIEW);
    if (!EVOPEN[k]) EVOPEN[k] = new Set(wide() ? [] : $$('.phead[aria-expanded="true"]', root).filter((x) => x.dataset.ek === k).map((x) => +x.dataset.phase));
    if (b.classList.contains('gmore') || !EVOPEN[k].has(i)) EVOPEN[k].add(i); else EVOPEN[k].delete(i);
    keepScroll(rerenderComics); return;
  }
  if (d.evf) { EVF = d.evf; keepScroll(rerenderComics); return; }
  if (d.hfilter) { HFILTER = d.hfilter; keepScroll(rerenderComics); return; }
  if (d.shelf) { go({ v: 'shelf', c: d.cat, k: d.shelf }); return; }
  if (d.ccat) {
    CCAT = d.ccat; ls.set('cpc:ccat', CCAT); closeSheet(true);
    if (VIEW === 'home' && PART === 'comics') {
      // on reste à la hauteur des boutons de rangement, la liste change en dessous
      const v = $('#v-home'), y = v.scrollTop;
      transition('fade', () => {
        renderHome(); const c = $('.ctabs', v); if (!c) return;
        v.scrollTop = Math.min(y, c.getBoundingClientRect().top - v.getBoundingClientRect().top + v.scrollTop - 64);
      });
      renderSide(); return;
    }
    PART = 'comics'; ls.set('cpc:part', PART); go({ v: 'home' }, depth === 0 && (LEVEL[VIEW] || 0) === 0); return;
  }
  if (d.open) { const t = TOMES.get(d.open); if (isAudio(t)) { bless(); go({ v: 'listen', t: d.open, at: d.at || 'resume', play: 1 }); return; } go({ v: 'read', t: d.open, at: d.at || 'resume' }); return; }
  if (d.item) { openItem(d.item); return; }
  if (d.wish) {
    const it = ITEMS.get(d.wish) || WISH[d.wish]; if (!it) return;
    const on = !wishOn(it.key);
    setWish({ key: it.key, title: it.title, type: it.type, kind: it.kind, who: it.who, year: it.year, cover: it.cover, c1: it.c1, c2: it.c2, alId: it.alId || null, wiki: it.wiki || null, alt: (it.alt || []).slice(0, 4), sum: (it.sum || '').slice(0, 600), sumLang: it.sumLang }, on);
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (err) {}
    if (d.style === 'fiche') { b.className = 'btn ' + (on ? '' : 'primary') + ' press'; b.textContent = on ? '✓ Dans ma liste' : '+ Ajouter à ma liste'; }
    refreshWishButtons(it.key);
    if (on) toast('Ajouté à ta liste'); return;
  }
  if (d.unwish) { unwish(d.unwish, b.closest('[data-wrow]')); return; }
  if (d.share) { const it = ITEMS.get(d.share); if (it && navigator.share) navigator.share({ title: it.title, text: it.title + (it.who ? ' — ' + it.who : '') }).catch(() => {}); return; }
  if (d.dl) { download(d.dl).catch(() => {}); return; }
  if (d.cancel) { const x = DL.get(d.cancel); if (x) x.ctrl.abort(); return; }
  if (d.unpin) {
    clearTimeout(armT);
    if (armed !== d.unpin) { const prev = armed; armed = d.unpin; if (prev) paintTome(prev); paintTome(d.unpin); armT = setTimeout(() => { const a = armed; armed = null; if (a) paintTome(a); }, 3000); return; }
    armed = null; await dropLocal(d.unpin); paintTome(d.unpin); paintSeriesHead(); toast('Retiré de l’appareil (il reste dans ton Drive)'); return;
  }
  if (d.dlall) { downloadSeries(d.dlall); return; }
  if (d.sw) { setSet(d.sw, !SET[d.sw]); b.setAttribute('aria-checked', SET[d.sw]); if (d.sw === 'sync' && SET.sync) syncProgress(); if (d.sw === 'sync') setTimeout(renderSettings, 350); return; }
  if (d.set) {
    const val = d.set === 'keep' ? +d.val : d.val; setSet(d.set, val);
    for (const x of $$('[data-set="' + d.set + '"]')) x.setAttribute('aria-checked', x.dataset.val === String(val));
    paintSeg(b.closest('.seg'));
    if (d.set === 'theme' || d.set === 'paper') applyTheme();
    if (d.set === 'quality') { applyQuality(); const s = $('#sub-quality'); if (s) s.textContent = QUAL_TXT[val]; }
    if (d.set === 'keep') evict(null).then(paintUsage);
    if (d.set === 'mode') S.mode = val;
    if (d.set === 'cut') { const s = $('#sub-cut'); if (s) s.textContent = CUT_TXT[val]; }
    if (d.set === 'asrModel') { const s = $('#sub-asrModel'); if (s) s.textContent = ASR_TXT[val]; }
    return;
  }
  if (d.prepsid) {
    closeSheet();
    const q = d.prepsid === '__all' ? allSeries().filter((x) => x.audio).sort((a, b) => natural(a.title, b.title)) : [seriesOf(d.prepsid)].filter(Boolean);
    PREP.stop = false; prepareQueue(q.map((x) => x.id));
    return;
  }
  if (d.settype) { const sid = route().s, nt = d.settype; closeSheet(); setType(sid, nt); toast('Rangée dans les ' + PART_LABEL[nt]); PART = nt; ls.set('cpc:part', nt); renderSeries(sid); renderSide(); return; }
  if (d.broot) { BROOT = d.broot === 'none' ? null : { id: d.broot, name: d.name }; if (BROOT) { ls.set('cpc:broot', BROOT); ls.del('cpc:broot-off'); } else { ls.del('cpc:broot'); ls.set('cpc:broot-off', true); } closeSheet(); toast(BROOT ? 'Livres : « ' + d.name + ' »' : 'Dossier des livres retiré'); refreshLibrary(true); if (VIEW === 'settings') renderSettings(); return; }
  if (d.aroot) { AROOT = d.aroot === 'none' ? null : { id: d.aroot, name: d.name }; if (AROOT) { ls.set('cpc:aroot', AROOT); ls.del('cpc:aroot-off'); } else { ls.del('cpc:aroot'); ls.set('cpc:aroot-off', true); } closeSheet(); toast(AROOT ? 'Livres audio : « ' + d.name + ' »' : 'Dossier des livres audio retiré'); refreshLibrary(true); if (VIEW === 'settings') renderSettings(); return; }
  if (d.root) { ROOT = { id: d.root, name: d.name }; ls.set('cpc:root', ROOT); closeSheet(); LIB = null; ls.del('cpc:lib'); indexLib(); toast('Bibliothèque : « ' + d.name + ' »'); refreshLibrary(true); render(); return; }
  switch (d.act) {
    case 'login': closeSheet(true); login(false); break;
    case 'logout':
      if (await confirmBox('Te déconnecter de Google Drive ?', 'Les tomes téléchargés restent sur cet appareil. Ta progression est déjà enregistrée dans ton Drive.', 'Se déconnecter')) { await syncProgress(); logout(); toast('Déconnecté de Google'); }
      break;
    case 'back': leave(); break;
    case 'hintx': ls.set('cpc:hintDone', true); renderHome(); break;
    case 'rail': toggleRail(); break;
    case 'search': closeSheet(true); go({ v: 'search' }); break;
    case 'cancelq': { const q = $('#q'); q.value = SR.q = ''; $('[data-act="clearq"]').hidden = true; SR.res = null; b.hidden = true; q.blur(); paintSearch(); break; }
    case 'clearq': { const q = $('#q'); q.value = SR.q = ''; b.hidden = true; SR.res = null; paintSearch(); q.focus(); break; }
    case 'closesheet': closeSheet(); break;
    case 'refresh': if (!navigator.onLine) toast('Pas de réseau.'); else { await syncProgress(); refreshLibrary(true); } break;
    case 'retrydisc': DISC[DPART] = {}; renderDiscover(); break;
    case 'folder': openFolders(); break;
    case 'afolder': openFolders('aroot'); break;
    case 'bfolder': openFolders('broot'); break;
    case 'cleartr': { try { await tx('trans', 'readwrite', (st) => st.clear()); } catch (err) {} if (TR.t) { TR.segs = []; TR.cov = []; TR.src = 'asr'; } toast('Retranscriptions effacées'); break; }
    case 'prep': openPrepSheet(); break;
    case 'prepstop': prepStop(); break;
    case 'news': openNews(); break;
    case 'dir': { const sid = route().s; setRtlPref(sid, !seriesRtl(sid)); paintSeriesHead(); toast(seriesRtl(sid) ? 'Sens manga : de droite à gauche' : 'Sens BD : de gauche à droite'); break; }
    case 'type': {
      const sid = route().s, cur = seriesType(sid);
      openSheet('<div class="phead"><b>Ranger dans…</b><button data-act="closesheet">Annuler</button></div><div class="cell">' +
        PARTS.map((p) => '<button class="it" data-settype="' + p + '"><span class="lb"><span>' + PART_LABEL[p] + '</span><small>' + { manga: 'Lecture case par case, sens manga', comics: 'Lecture case par case, sens BD', livre: 'Texte remis en page, en grand' }[p] + '</small></span>' + (p === cur ? I.check.replace('<svg', '<svg width="20" height="20" style="color:var(--link)"') : '') + '</button>').join('') + '</div>');
      break;
    }
    case 'stopall': stopAll = true; for (const x of DL.values()) x.ctrl.abort(); break;
    case 'clearcache': { const c = [...LOCAL.values()].filter((m) => !m.pinned); for (const m of c) await dropLocal(m.id); toast(c.length ? 'Cache vidé' : 'Le cache est déjà vide'); paintUsage(); break; }
    case 'delall': {
      const p = [...LOCAL.values()].filter((m) => m.pinned);
      if (!p.length) { toast('Aucun tome téléchargé.'); break; }
      if (await confirmBox('Supprimer les ' + plural(p.length, 'tome') + ' téléchargés de cet appareil ?', 'Ils restent dans ton Google Drive et tu pourras les télécharger à nouveau.', 'Supprimer les téléchargements')) {
        for (const m of p) await dropLocal(m.id); toast('Téléchargements supprimés'); paintUsage();
      }
      break;
    }
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('.sheet')) { closeSheet(); e.stopPropagation(); } }, true);
let rz = 0, wasWide = wide();
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (VIEW === 'read') { if (S.mode === 'text') textRelayout(); else show(false); }
    paintSegs(document);
    if (wide() !== wasWide) { wasWide = wide(); render(); if (VIEW === 'search') paintSearch(); }
  }, 120);
});
addEventListener('online', () => { render(); if (tokenOk()) { refreshLibrary(); syncProgress(); } });
addEventListener('offline', render);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ls.get('cpc:dirty', false)) syncProgress(); } else if (tokenOk()) syncProgress(); });

/* ---------- Démarrage ---------- */
// Texte préparé à l'avance : rangée des Réglages
function renderPrepBox() {
  if (PREP.run) return '<div class="it prepit"><span class="lb"><span>Préparation du texte · ' + esc(PREP.title) + '</span><small>' + esc(PREP.msg) + ' — chapitre ' + PREP.i + '/' + PREP.n + ' · ' + Math.round(PREP.pct * 100) + ' %</small><span class="pbar"><i style="width:' + Math.round(((PREP.i - 1 + PREP.pct) / Math.max(1, PREP.n)) * 100) + '%"></i></span></span><button class="v" data-act="prepstop" style="color:var(--red,#ff453a)">Arrêter</button></div>';
  return '<button class="it" data-act="prep"><span class="lb"><span>Préparer le texte d’un livre</span><small>' + (PREP.msg && PREP.msg !== 'Préparation…' ? esc(PREP.msg) + ' · ' : '') + 'À faire sur le Mac : texte précis, prêt sur le téléphone</small></span><span class="v" style="color:var(--link)">Choisir</span></button>';
}
async function openPrepSheet() {
  const list = allSeries().filter((s) => s.audio);
  if (!list.length) { toast('Aucun livre audio dans la bibliothèque.'); return; }
  openSheet('<div class="phead"><b>Préparer le texte</b><button data-act="closesheet">Annuler</button></div><p class="pnote">Le livre entier est retranscrit avec la reconnaissance précise, puis rangé dans ton Drive. Sur le téléphone, le texte s’affiche alors tout de suite, bien calé sur la voix. Sur le Mac, le grand modèle de reconnaissance est téléchargé une fois (1,3 Go). Chaque passage est vérifié et refait s’il est incomplet : compte environ 10 minutes par heure d’écoute. Laisse cet onglet ouvert au premier plan ; s’il est fermé, la préparation reprend toute seule à la réouverture de l’appli.</p><div class="cell" id="preplist">' +
    (list.length > 1 ? '<button class="it" data-prepsid="__all"><span class="lb"><span style="font-weight:600">Tous les livres audio</span><small>L’un après l’autre</small></span></button>' : '') +
    list.map((s) => '<button class="it" data-prepsid="' + esc(s.id) + '"><span class="lb"><span>' + esc(s.title) + '</span><small data-pst="' + esc(s.id) + '">…</small></span></button>').join('') + '</div>');
  for (const s of list) prepStatus(s).then((r) => { const el = document.querySelector('[data-pst="' + CSS.escape(s.id) + '"]'); if (el) el.textContent = r.done >= r.n ? 'Texte prêt ✓' : r.done ? r.done + ' chapitres prêts sur ' + r.n : r.n + ' chapitres'; });
}
async function boot() {
  applyTheme();
  // Garde-fou : si l'appli a planté pendant une retranscription, on passe au plus petit modèle, puis on la coupe
  const asrCrash = ls.get('cpc:asrlive', 0);
  if (asrCrash) {
    ls.del('cpc:asrlive');
    if (SET.asrModel !== 'tiny') { setSet('asrModel', 'tiny'); setTimeout(() => toast('La retranscription demandait trop de mémoire : elle passe en mode Rapide.'), 1500); }
    else { setSet('transcribe', false); setTimeout(() => toast('La retranscription a été coupée : ce téléphone manque de mémoire pour elle.'), 1500); }
  }
  if (document.documentElement.classList.contains('rail-start')) document.getElementById('app').classList.add('railed');
  const res = handleRedirect();
  indexLib();
  await loadLocal();
  let ret = null;
  if (res) { ret = ls.get('cpc:return', null); ls.del('cpc:return'); }
  if (res && res !== 'ok' && res !== 'state' && res !== 'interaction_required' && res !== 'login_required' && res !== 'consent_required') toast('La connexion à Google n’a pas abouti.');
  const start = ret && ret.v ? ret : { v: 'home' };
  history.replaceState({ v: 'home' }, '');
  if (start.v !== 'home') {
    if (start.v === 'read') { const t = TOMES.get(start.t); if (t) { history.pushState({ v: 'series', s: t.s }, ''); depth++; } }
    history.pushState(start, ''); depth++;
  }
  apply(start);
  if (tokenOk()) { shareToken(); if (!AUTH.email) fetchMe().then(renderSide); refreshLibrary(); syncProgress(); }
  else if (!res && ls.get('cpc:everIn', false) && navigator.onLine && Date.now() - ls.get('cpc:silentFail', 0) > 30 * 60000 && start.v !== 'read') {
    // Session expirée : reconnexion silencieuse (aller-retour rapide chez Google, sans rien à toucher)
    login(true, start);
  }
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // Nouvelle version en ligne : l'appli se recharge d'elle-même (sauf en pleine lecture, elle attend la fin)
  let reloadPending = false;
  const reloadIfIdle = () => { if (VIEW === 'read' || (typeof PREP !== 'undefined' && PREP.run)) { reloadPending = true; return; } location.reload(); };
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) reloadIfIdle(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  addEventListener('popstate', () => { if (reloadPending && VIEW !== 'read') location.reload(); });
}
// boot() est lancé à la fin de ct.js, une fois les nouvelles vues en place

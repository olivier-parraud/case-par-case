/* SuGoy 4 — inspiré de Comics Tracker.
   ct.js : une ambiance par rayon (Manga : nuit étoilée, Comics : violet étoilé, Livres : nuit violette),
   la barre du haut (ordinateur) et la barre d'onglets (téléphone) Accueil · Manga · Comics · Livres,
   l'accueil « la une et trois bandes », les pages de chaque rayon, les collections rangées comme sur
   Comics Tracker (avec création des dossiers dans le Drive), l'ordre de lecture en serpent et les images de fond.
   Ce fichier passe après ui.js : il remplace quelques fonctions de l'interface puis lance l'appli. */
'use strict';

/* ---------- Rayons et ambiances ---------- */
const PARTS3 = [['manga', 'Manga'], ['comics', 'Comics'], ['livre', 'Livres']];
const AMB_OF = { manga: 'a', comics: 'b', livre: 'c' };
const AMB_BG = { a: '#111827', b: '#000000', c: '#0e0f1f', n: '#07070a' };
const PART_NAME = { manga: 'Manga', comics: 'Comics', livre: 'Livres' };
const ICX = {
  manga: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M15 3v18"/></svg>',
  comics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg>',
  livre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2.5h7.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'
};
const STAR = '<span class="star3" aria-hidden="true">*</span>';
const BRAND = '<span class="ctbrand">SuGoy' + STAR + '</span>';

// Le rayon de l'écran affiché : il décide de l'ambiance et de l'onglet allumé
curTab = function () {
  const r = route(), v = VIEW;
  if (v === 'home' || v === 'list') return 'home';
  if (v === 'settings') return 'settings';
  if (/^(search|discover|fiche)$/.test(v)) return 'search';
  if (v === 'listen') return 'livre';
  if (/^(persos|hero|event|chrono|arc|shelf|coll)$/.test(v)) return 'comics';
  if (v === 'series' || v === 'read') { const sid = v === 'read' ? (S.tome && S.tome.s) : r.s; return sid ? seriesType(sid) : 'home'; }
  if (v === 'lib') { const p = r.p || LPART; return !r.f && AMB_OF[p] ? p : 'home'; }
  return 'home';
};
function paintAmb() {
  const t = curTab(), a = AMB_OF[t] || 'n', root = document.documentElement;
  if (root.dataset.amb !== a) root.dataset.amb = a;
  const m = $('meta[name="theme-color"]'); if (m) m.content = VIEW === 'read' ? '#000000' : AMB_BG[a];
}

/* ---------- Onglets ---------- */
tab = function (name) {
  closeSheet(true);
  const T = { home: { v: 'home' }, manga: { v: 'lib', p: 'manga' }, comics: { v: 'lib', p: 'comics' }, livre: { v: 'lib', p: 'livre' }, lib: { v: 'lib', p: LPART },
    chrono: { v: 'chrono' }, search: { v: 'search' }, discover: { v: 'discover' }, list: { v: 'list' }, settings: { v: 'settings' } };
  const target = T[name]; if (!target) return;
  if (target.p) { LPART = target.p; ls.set('cpc:lpart', LPART); PART = target.p; ls.set('cpc:part', PART); }
  const cur = route(), ct = curTab();
  const same = cur.v === target.v && (cur.p || '') === (target.p || '') && !cur.f && !cur.sub;
  if (same) { const v = $('#v-' + target.v); if (v) v.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
  if (ct === name && depth > 0 && (LEVEL[cur.v] || 0) > (LEVEL[target.v] || 0)) { history.back(); return; }
  if ((LEVEL[target.v] || 0) > (LEVEL[cur.v] || 0)) target.from = VNAME[cur.v] || 'Retour';
  go(target, depth === 0 && (LEVEL[cur.v] || 0) === 0 && (LEVEL[target.v] || 0) === 0);
};
renderTabs = function () {
  paintAmb();
  const t = curTab(), on = (k) => (t === k ? ' aria-current="page"' : '');
  const b = (k, label) => '<button class="press" data-tab="' + k + '"' + on(k) + '>' + ICX[k] + '<span>' + label + '</span></button>';
  $('#tabs').innerHTML = '<div class="tpill">' + b('home', 'Accueil') + b('manga', 'Manga') + b('comics', 'Comics') + b('livre', 'Livres') + '</div>' +
    '<button class="tsearch press" data-tab="search" aria-label="Rechercher"' + on('search') + '>' + I.search + '</button>';
};
// Ordinateur et iPad : une barre en haut, comme sur Comics Tracker
renderSide = function () {
  const t = curTab(), ac = (k) => (t === k ? ' aria-current="page"' : '');
  const it = (k, label) => '<button class="ctn press" data-tab="' + k + '"' + ac(k) + '><span class="ci ci-' + k + '">' + ICX[k] + '</span>' + label + '</button>';
  const n = wishList().length;
  $('#side').innerHTML = '<div class="ctbar">' +
    '<button class="ctlogo press" data-tab="home" aria-label="Accueil">' + BRAND + '</button>' +
    '<nav class="ctnav" aria-label="Rayons">' + it('home', 'Accueil') + it('manga', 'Manga') + it('comics', 'Comics') + it('livre', 'Livres') + '</nav>' +
    '<span class="ctsp"></span>' +
    '<button class="ctsearch press" data-act="search">' + I.search + '<span>Rechercher</span></button>' +
    '<button class="ctico press" data-tab="list" aria-label="Ma liste" title="Ma liste"' + ac('list') + '>' + IC.mark + (n ? '<b>' + n + '</b>' : '') + '</button>' +
    '<button class="ctme press" data-tab="settings" title="Réglages"' + ac('settings') + '>' + ICX.user + '<span>' + esc(tokenOk() ? (AUTH.email || 'Connecté').split('@')[0] : 'Réglages') + '</span></button>' +
    '</div>';
};

/* ---------- Petits morceaux communs ---------- */
const pct = (p) => (p ? Math.max(3, Math.min(100, Math.round(100 * (p.p + 1) / p.n))) : 0);
const kick = (txt) => '<span class="ck">' + txt + '</span>';
function tagPart(p) { return '<span class="ctag amb-' + AMB_OF[p] + '"><i>*</i>' + PART_NAME[p] + '</span>'; }
function secHead(label, right, cls) {
  return '<div class="cth' + (cls ? ' ' + cls : '') + '"><h2><i>*</i>' + label + '</h2>' + (right || '') + '</div>';
}
// L'image de fond : une couverture, posée en grand et fondue dans le noir (sans flou : iPhone n'aime pas les flous en série)
function bgCover(t, label, cls) {
  if (!t) return '';
  return '<div class="ctbg ' + (cls || '') + '" aria-hidden="true">' + covHTML(t, label || '') + '</div>';
}
function seriesHref(s) {
  if (seriesType(s.id) === 'comics' && s.event) { const ev = eventOfSeries(s); if (ev) return 'data-event="' + esc(ev.key) + '"'; }
  return 'data-series="' + s.id + '"';
}
function card(s, sub, prog, t) {
  const tt = t || coverTome(s);
  return '<button class="ctcard press" ' + seriesHref(s) + '>' + covHTML(tt, s.title, '', prog != null ? { prog } : null) +
    '<span class="t">' + esc(s.title) + '</span><span class="s">' + esc(sub) + '</span></button>';
}
function tomeCard(t, s, sub) {
  const p = POS[t.id], pr = p && !isDone(t, p) ? pct(p) : null;
  return '<button class="ctcard press" data-open="' + t.id + '">' + covHTML(t, t.title, '', pr != null ? { prog: pr } : null) +
    '<span class="t">' + esc(s.title !== t.title ? s.title : t.title) + '</span><span class="s">' + esc(sub || t.title) + '</span></button>';
}
function lastTouchedSeries(list) {
  const lt = new Map(list.map((s) => [s.id, lastTouched(s)]));
  return list.slice().sort((a, b) => (lt.get(b.id) - lt.get(a.id)) || natural(a.title, b.title));
}
function progressInfo(t, p) {
  if (!p) return t.sub || '';
  return isAudio(t) ? 'Il reste ' + fmtTime(p.n - p.p) : 'Page ' + (p.p + 1) + ' sur ' + p.n;
}
function phoneHead(title) {
  return '<div class="cthead">' + (title ? '<span class="cthead-t">' + esc(title) + '</span>' : BRAND) + settingsBtn() + '</div>';
}

/* ---------- Accueil : la une, puis une bande par rayon ---------- */
renderAccueil = function () {
  const v = $('#v-home');
  let h = phoneHead() + '<div class="page ctpage cthome">' + installBanner() + statusBanner();
  if (!LIB && tokenOk()) h += '<div class="empty rise">' + (refreshing ? '<span style="display:flex;gap:10px;align-items:center"><span class="spin"></span>Chargement de ta bibliothèque…</span>' : 'Ta bibliothèque n’a pas pu être chargée. Vérifie ta connexion puis réessaie.<button class="btn sm press" data-act="refresh">Réessayer</button>') + '</div>';
  else if (!LIB) h += welcomeHTML();
  else {
    const lr = lastReadAll();
    if (lr) h += uneHTML(lr);
    for (const [p] of PARTS3) h += bandHTML(p, lr);
    const wl = wishList().filter((w) => !ownedSid(w));
    if (wl.length) h += '<section class="ctsec rise">' + secHead('Ma liste', '<button class="ctlink" data-tab="list">Tout voir ›</button>') + '<div class="ctrow">' +
      wl.slice(0, 12).map((w) => { keep(w); return '<button class="ctcard press" data-item="' + esc(w.key) + '">' + catCov(w) + '<span class="t">' + esc(w.title) + '</span><span class="s">' + esc(w.who || typeLabel(w.type)) + '</span></button>'; }).join('') + '</div></section>';
    const nDl = allSeries().filter((s) => seriesStats(s).pinned).length;
    if (nDl) h += '<button class="ctline press" data-go="lib" data-f="dl">' + IC.dl + '<span>Téléchargés sur cet appareil</span><b>' + nDl + '</b>' + CHEV + '</button>';
  }
  v.innerHTML = h + '</div>'; hydrateCovers(v);
};
function uneHTML(lr) {
  const { t, p, s } = lr, part = seriesType(s.id), a = AMB_OF[part] || 'b', st = seriesStats(s), au = isAudio(t);
  const i = s.tomes.indexOf(t), next = s.tomes.slice(i, i + 6);
  const ev = part === 'comics' && s.event ? eventOfSeries(s) : null;
  const name = ev ? ev.name : s.title;
  return '<section class="une amb-' + a + ' rise"><div class="stars"></div>' + bgCover(t, name) +
    '<span class="wm" aria-hidden="true">' + esc(name) + '</span>' +
    '<div class="unetx">' +
      '<span class="unek">' + tagPart(part) + kick('Ta dernière lecture' + (st.n > 1 ? ' · ' + st.done + ' sur ' + st.n + (au ? ' écoutés' : ' lus') : '')) + '</span>' +
      '<h2 class="unet">' + esc(name) + '</h2>' +
      kick(esc([t.title !== name ? t.title : '', progressInfo(t, p)].filter(Boolean).join(' · '))) +
      (p ? '<span class="ctbar2"><i style="width:' + pct(p) + '%"></i></span>' : '') +
      '<span class="uneact"><button class="btn primary press" data-open="' + t.id + '">' + PLAY + '<span class="bt">' + esc(lr.label || (au ? 'Reprendre l’écoute' : 'Reprendre')) + '</span></button>' +
      '<button class="ctlink big press" ' + seriesHref(s) + '>' + (ev ? 'L’ordre de lecture' : au ? 'Le livre' : 'La série') + ' <i>→</i></button></span>' +
    '</div>' +
    '<div class="unestrip">' + next.map((x) => '<button class="press" data-open="' + x.id + '" aria-label="' + esc(x.title) + '">' + covHTML(x, x.title) + '</button>').join('') + '</div>' +
  '</section>';
}
function bandHTML(p, lr) {
  const list = partSeries(p); if (!list.length) return '';
  const a = AMB_OF[p], sorted = lastTouchedSeries(list), cards = [];
  for (const s of sorted) {
    if (cards.length >= 10) break;
    const n = nextTome(s), started = lastTouched(s) > 0;
    if (started && !n.done && n.t) cards.push(tomeCard(n.t, s, n.t.title !== s.title ? n.t.title + (n.p ? ' · ' + pct(n.p) + ' %' : '') : progressInfo(n.t, n.p)));
    else cards.push(card(s, s.audio ? 'Livre audio' : plural(s.tomes.length, unitOf(s) || 'tome')));
  }
  const nT = list.reduce((x, s) => x + s.tomes.length, 0);
  const cover = sorted[0] ? coverTome(sorted[0]) : null;
  return '<section class="band amb-' + a + ' rise"><div class="stars"></div>' + bgCover(cover, sorted[0] && sorted[0].title, 'side') +
    '<div class="bandin"><div class="bandh"><h2><i>*</i>' + PART_NAME[p] + '</h2>' + kick(plural(list.length, p === 'livre' ? 'livre' : 'série') + ' · ' + plural(nT, p === 'livre' ? 'volume' : p === 'comics' ? 'numéro' : 'tome')) +
    '<span style="flex:1"></span><button class="ctlink press" data-tab="' + p + '">Ouvrir ' + PART_NAME[p] + ' ›</button></div>' +
    '<div class="ctrow">' + cards.join('') + '</div></div></section>';
}

/* ---------- Pages des rayons ---------- */
const _renderLib = renderLib;
renderLib = function (r) {
  const p = (r && r.p) || LPART;
  if (!(r && r.f) && AMB_OF[p]) { renderPart(p, r || {}); return; }
  _renderLib(r);
};
const SUBS = {
  manga: [['tout', 'Mes séries'], ['cours', 'En cours'], ['fini', 'Terminés'], ['dec', 'À découvrir']],
  comics: [['edit', 'Par éditeur'], ['perso', 'Personnages'], ['chrono', 'Chronologie'], ['kiosk', 'Kiosque'], ['tout', 'Toutes']],
  livre: [['tout', 'Tout'], ['audio', 'Livres audio'], ['romans', 'Romans']]
};
function subtabs(p, cur) {
  return '<div class="ctsub' + (SUBS[p].length > 4 ? ' many' : '') + '" role="tablist">' + SUBS[p].map(([k, l]) => {
    const attrs = p === 'comics' && k === 'perso' ? 'data-persos="perso"' : p === 'comics' && k === 'kiosk' ? 'data-persos="kiosk"' : p === 'comics' && k === 'chrono' ? 'data-tab="chrono"'
      : p === 'manga' && k === 'dec' ? 'data-ctdisc="manga"' : 'data-ctsub="' + k + '" data-p="' + p + '"';
    return '<button role="tab" class="press" ' + attrs + ' aria-selected="' + (k === cur) + '">' + l + '</button>';
  }).join('') + '</div>';
}
function partHead(p, list, cur, extra) {
  const nT = list.reduce((x, s) => x + s.tomes.length, 0), recent = lastTouchedSeries(list)[0];
  return '<div class="ctph">' + bgCover(recent ? coverTome(recent) : null, recent && recent.title, 'banner') +
    '<div class="pheadtx">' + kick('Ta bibliothèque · ' + plural(list.length, p === 'livre' ? 'livre' : 'série') + ' · ' + plural(nT, p === 'livre' ? 'volume' : p === 'comics' ? 'numéro' : 'tome')) +
    '<h1 class="pt"><i>*</i>' + PART_NAME[p] + '</h1>' + (extra || '') + '</div>' + subtabs(p, cur) + '</div>';
}
function renderPart(p, r) {
  const v = $('#v-lib'); LPART = p; PART = p; ls.set('cpc:lpart', p); ls.set('cpc:part', p);
  const list = partSeries(p), cur = r.sub || (p === 'comics' ? 'edit' : 'tout');
  let h = phoneHead(PART_NAME[p]) + '<div class="page ctpage">';
  if (!LIB) { h += tokenOk() ? '<div class="empty rise"><span style="display:flex;gap:10px;align-items:center"><span class="spin"></span>Chargement de ta bibliothèque…</span></div>' : welcomeHTML(); v.innerHTML = h + '</div>'; return; }
  h += partHead(p, list, cur);
  if (!list.length && !(p === 'comics' && cur === 'edit')) {
    h += '<div class="empty rise"><h2>Rien ici pour l’instant</h2><span>Range tes ' + (p === 'livre' ? 'livres' : p === 'manga' ? 'mangas' : 'comics') + ' dans Google Drive › <b>' + esc(ROOT.name) + '</b>, un dossier par série. Ils apparaîtront ici tout seuls.</span></div>';
  } else if (p === 'manga') h += mangaBody(list, cur);
  else if (p === 'comics') h += cur === 'tout' ? gridSec('Toutes les séries', list) : comicsBody(list);
  else h += livresBody(list, cur);
  const key = p + '/' + cur, same = v.dataset.ctk === key; v.dataset.ctk = key;
  v.innerHTML = h + '</div>'; if (!same) v.scrollTop = 0; hydrateCovers(v); matchAll();
}
function gridSec(title, list, note) {
  if (!list.length) return '';
  return '<section class="ctsec rise">' + secHead(title, '<span class="ck">' + esc(note || plural(list.length, 'série')) + '</span>') + '<div class="ctgrid">' +
    lastTouchedSeries(list).map((s) => { const st = seriesStats(s); return card(s, s.audio ? 'Livre audio' : plural(st.n, unitOf(s) || 'tome') + (st.done ? ' · ' + st.done + ' lu' + (st.done > 1 ? 's' : '') : ''), st.started && st.done < st.n ? Math.max(4, Math.round(100 * st.done / st.n)) : null); }).join('') + '</div></section>';
}
function bigCards(list) {
  const out = [];
  for (const s of lastTouchedSeries(list)) {
    if (!lastTouched(s)) continue;
    const n = nextTome(s); if (n.done) continue;
    out.push('<div class="bigc">' + '<button class="bigcov press" data-open="' + n.t.id + '">' + covHTML(n.t, n.t.title) + '</button>' +
      '<div class="bigtx">' + kick(esc(plural(s.tomes.length, unitOf(s) || 'tome'))) + '<button class="bigt press" ' + seriesHref(s) + '>' + esc(s.title) + '</button>' +
      kick('<b>' + esc(n.t.title !== s.title ? n.t.title : '') + '</b>' + (n.p ? ' · ' + esc(progressInfo(n.t, n.p)) : '')) + (n.p ? '<span class="ctbar2"><i style="width:' + pct(n.p) + '%"></i></span>' : '') +
      '<button class="btn primary sm press" data-open="' + n.t.id + '">' + PLAY + '<span class="bt">' + esc(n.label) + '</span></button></div></div>');
    if (out.length >= 4) break;
  }
  return out;
}
function mangaBody(list, cur) {
  const st = (s) => seriesStats(s);
  if (cur === 'cours') { const l = list.filter((s) => st(s).started && st(s).done < st(s).n); return l.length ? gridSec('En cours', l) : '<div class="empty rise">Aucun manga en cours. Ouvre un tome pour le retrouver ici.</div>'; }
  if (cur === 'fini') { const l = list.filter((s) => st(s).n && st(s).done >= st(s).n); return l.length ? gridSec('Terminés', l) : '<div class="empty rise">Aucune série terminée pour l’instant.</div>'; }
  const big = bigCards(list);
  return (big.length ? '<section class="ctsec rise">' + secHead('En cours', '<span class="ck">Reprends où tu t’es arrêté</span>') + '<div class="bigrow">' + big.join('') + '</div></section>' : '') +
    gridSec('Mes séries', list, 'Dans ton Drive · ' + plural(list.length, 'série'));
}
function livresBody(list, cur) {
  const audio = list.filter((s) => s.audio), romans = list.filter((s) => !s.audio);
  let h = '';
  if (cur === 'tout') { const big = bigCards(list); if (big.length) h += '<section class="ctsec rise">' + secHead('Reprendre', '') + '<div class="bigrow">' + big.join('') + '</div></section>'; }
  if (cur !== 'romans' && audio.length) h += gridSec('Livres audio', audio, plural(audio.length, 'livre audio').replace('audios', 'audio'));
  if (cur !== 'audio' && romans.length) h += gridSec('Romans', romans, plural(romans.length, 'livre'));
  return h || '<div class="empty rise">Rien dans cette partie pour l’instant.</div>';
}

/* ---------- Comics : collections rangées comme sur Comics Tracker ---------- */
const CTPUBS = [
  { k: 'marvel', name: 'Marvel', re: /^marvel\b/i, folder: 'Marvel', main: [['Marvel Classics', '', ['classics', 'classiques']], ['Revues Lug & Semic', '1969 – 1998', ['lug', 'semic']], ['Marvel Now', '2012 – 2015', ['now']],
    ['All-New, All-Different', '2015 – 2018', ['allnewalldifferent', 'anad']], ['Fresh Start', '2018 – 2021'], ['Timeless', '2022 – 2026']],
    hors: [['Ultimate Marvel', '2000 – 2015'], ['Star Wars (Marvel)', '2015 – 2026', ['starwars']], ['Ultimate Universe', '2024 – 2025']] },
  { k: 'dc', name: 'DC Comics', re: /^dc( comics)?$/i, folder: 'DC', main: [['DC Classics', '', ['classics', 'classiques']], ['New 52', '2011 – 2016', ['new52', 'renaissance']], ['DC Rebirth', '2016 – 2020', ['rebirth']],
    ['Infinite Frontier', '2021 – 2023'], ['Dawn of DC', '2023 – 2024'], ['DC All-In', '2024 – 2026', ['allin']]],
    hors: [['Vertigo', ''], ['Injustice', '2013 – 2021'], ['DC Absolute', '2024 – 2026', ['absolute']]] },
  { k: 'indes', name: 'Indés', re: /^ind[ée]s?$|^ind[ée]pendants?$/i, folder: 'Indés', main: [['Image Comics', '', ['image']], ['Dark Horse', ''], ['BOOM! Studios', '', ['boom']], ['IDW Publishing', '', ['idw']],
    ['Oni Press', ''], ['Titan Comics', '', ['titan']], ['Dynamite', ''], ['Valiant', ''], ['Autres éditeurs', '', ['autres']]], hors: [] }
];
const normC = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(dc|marvel)\s+/, '').replace(/[^a-z0-9]/g, '');
function colMatch(pub, name) {
  const n = normC(name);
  if (/^(events?|evenements?)$/.test(n)) return { name: 'Événements', yrs: '' };
  for (const [nm, yrs, al] of pub.main.concat(pub.hors)) if (normC(nm) === n || (al || []).includes(n)) return { name: nm, yrs };
  return null;
}
// Le chemin d'une série découpé : [éditeur, collection] d'après ses dossiers (« Comics › DC › New 52 › Batman »)
function pubPath(s) {
  const segs = String(s.path || '').split('›').map((x) => x.trim()).filter(Boolean);
  const i = segs.findIndex((x) => CTPUBS.some((p) => p.re.test(x)));
  if (i >= 0) { const pub = CTPUBS.find((p) => p.re.test(segs[i])); return { pub, col: segs[i + 1] || '' }; }
  // pas de dossier d'éditeur : on devine (Invincible → Indés › Image Comics)
  const g = pubOf(s), pub = g === 'DC' ? CTPUBS[1] : g === 'Marvel' || g === 'Marvel × DC' ? CTPUBS[0] : CTPUBS[2];
  return { pub, col: pub.k === 'indes' && /invincible|walking dead|saga\b|spawn/i.test(s.title) ? 'Image Comics' : '', guessed: true };
}
const MKD = ls.get('cpc:mkdirs', {}); // dossiers créés depuis l'appli : chemin → id
function comicsBody(list) {
  const by = new Map(CTPUBS.map((p) => [p.k, new Map()]));
  for (const s of list) {
    const { pub, col } = pubPath(s), key = col || '';
    const m = by.get(pub.k); if (!m.has(key)) m.set(key, []); m.get(key).push(s);
  }
  let h = '';
  for (const pub of CTPUBS) {
    const m = by.get(pub.k), own = [...m.entries()].filter(([k]) => k), loose = m.get('') || [];
    const madeHere = Object.keys(MKD).filter((p) => p.startsWith(pub.folder + ' › ') && p.split(' › ').length === 2).map((p) => p.split(' › ')[1]);
    const tiles = [];
    const known = new Set();
    for (const [k, items] of own.sort((a, b) => natural(a[0], b[0]))) {
      const cm = colMatch(pub, k); known.add(normC(cm ? cm.name : k));
      tiles.push(colTile(pub, cm ? cm.name : k, cm ? cm.yrs : '', items, k));
    }
    for (const k of madeHere) { const cm = colMatch(pub, k); const nk = normC(cm ? cm.name : k); if (!known.has(nk)) { known.add(nk); tiles.push(colTile(pub, cm ? cm.name : k, cm ? cm.yrs : '', [], k)); } }
    if (loose.length) tiles.push(colTile(pub, pub.k === 'indes' ? 'Autres éditeurs' : 'Hors collection', '', loose, '', true));
    const nS = own.reduce((x, [, l]) => x + l.length, 0) + loose.length;
    const todo = (arr) => arr.filter(([nm]) => !known.has(normC(nm))).map(([nm, yrs]) => '<button class="coladd press" data-mkcol="' + esc(nm) + '" data-pub="' + pub.k + '">' + ICX.plus + '<span><b>' + esc(nm) + '</b>' + (yrs ? '<small>' + esc(yrs) + '</small>' : '') + '</span></button>').join('');
    const todoMain = todo(pub.main), todoHors = todo(pub.hors);
    h += '<section class="ctsec rise pub-' + pub.k + '">' + secHead(pub.name, '<span class="ck">' + (nS ? plural(nS, 'série') : 'Rien pour l’instant') + '</span>', 'ctpubh') +
      (tiles.length ? '<div class="coltiles">' + tiles.join('') + '</div>' : '') +
      ((todoMain || todoHors) ? '<details class="coltodo"' + (tiles.length ? '' : ' open') + '><summary>' + ICX.folder + '<span>Créer un dossier de collection, comme sur Comics Tracker</span>' + CHEV + '</summary>' +
        '<div class="coladds">' + todoMain + '</div>' + (todoHors ? '<span class="ck colhors">Hors continuité</span><div class="coladds">' + todoHors + '</div>' : '') + '</details>' : '') +
      '</section>';
  }
  return h;
}
function colTile(pub, name, yrs, items, folder, loose) {
  const s0 = items[0], n = items.length;
  const meta = yrs || (n ? plural(n, 'série') : 'Vide');
  return '<button class="coltile press" data-coll="' + esc(name) + '" data-pub="' + pub.k + '" data-folder="' + esc(folder) + '"' + (loose ? ' data-loose="1"' : '') + '>' +
    (s0 ? bgCover(coverTome(s0), s0.title, 'tile') : '') +
    '<span class="ctn2"><b>' + esc(name) + '</b>' + (yrs || n ? '<span class="ctchip">' + esc(yrs ? yrs : plural(n, 'série')) + '</span>' : '') + '</span>' +
    '<span class="voir">' + (n ? (yrs ? plural(n, 'série') + ' · ' : '') + 'Voir ›' : 'Dossier vide · Ajouter ›') + '</span></button>';
}

/* Une collection : ses séries, et de quoi y ranger de nouveaux dossiers */
VIEWS.push('coll'); LEVEL.coll = 1.5; VNAME.coll = 'Retour';
Object.defineProperty(VNAME, 'lib', { get: () => PART_NAME[LPART] || 'Bibliothèque', configurable: true });
(function () { const v = $('#v-coll'); if (v) v.addEventListener('scroll', () => { const on = v.scrollTop > 34; if (on !== v.classList.contains('scrolled')) v.classList.toggle('scrolled', on); }, { passive: true }); })();
const _apply = apply;
apply = function (r) {
  if (r.v === 'coll') {
    if (VIEW === 'read') { closeReader(); }
    showView('coll'); renderColl(r); requestAnimationFrame(() => paintSegs(document)); return;
  }
  _apply(r);
};
function collSeries(r) {
  const pub = CTPUBS.find((p) => p.k === r.pub) || CTPUBS[0];
  return partSeries('comics').filter((s) => { const pp = pubPath(s); return pp.pub.k === pub.k && (r.loose ? !pp.col : normC(pp.col) === normC(r.folder || r.c) || (colMatch(pub, pp.col) || {}).name === r.c); });
}
function renderColl(r) {
  const v = $('#v-coll'), pub = CTPUBS.find((p) => p.k === r.pub) || CTPUBS[0];
  const list = collSeries(r), cm = colMatch(pub, r.c), yrs = cm ? cm.yrs : '';
  const s0 = lastTouchedSeries(list)[0];
  let h = navbar({ back: r.from || 'Comics', title: r.c }) + '<div class="page ctpage">' +
    '<div class="ctph">' + bgCover(s0 ? coverTome(s0) : null, s0 && s0.title, 'banner') +
    '<div class="pheadtx">' + kick(esc(pub.name + (yrs ? ' · ' + yrs : '') + (list.length ? ' · ' + plural(list.length, 'série') : ''))) + '<h1 class="pt"><i>*</i>' + esc(r.c) + '</h1></div></div>';
  if (!r.loose) h += '<div class="ctacts rise"><button class="btn primary sm press" data-mkser="1" data-pub="' + pub.k + '" data-coll="' + esc(r.c) + '" data-folder="' + esc(r.folder || r.c) + '">' + ICX.plus + '<span class="bt">Nouvelle série dans ce dossier</span></button>' +
    '<button class="btn sm soft press" data-opendrive="' + esc([pub.folder, r.folder || r.c].join(' › ')) + '" data-pub="' + pub.k + '">' + ICX.folder + '<span class="bt">Ouvrir dans Google Drive</span></button></div>';
  if (list.length) h += '<section class="ctsec rise">' + secHead('Les séries', '<span class="ck">Dans ton Drive</span>') + '<div class="ctgrid">' +
    lastTouchedSeries(list).map((s) => { const st = seriesStats(s); return card(s, plural(st.n, unitOf(s) || 'tome'), st.started && st.done < st.n ? Math.max(4, Math.round(100 * st.done / st.n)) : null); }).join('') + '</div></section>';
  else h += '<div class="empty rise"><h2>Dossier vide</h2><span>Crée un dossier par série avec le bouton ci-dessus, puis glisse tes fichiers dedans depuis Google Drive. Ils apparaîtront ici tout seuls.</span></div>';
  v.innerHTML = h + '</div>'; hydrateCovers(v);
}

/* ---------- Créer des dossiers dans le Drive ---------- */
const WRITE_SCOPE = 'https://www.googleapis.com/auth/drive';
const canWrite = () => tokenOk() && String(AUTH.tok.sc || '').split(' ').includes(WRITE_SCOPE);
async function askWrite(action) {
  if (canWrite()) return true;
  if (!navigator.onLine) { toast('Pas de réseau : la création attendra.'); return false; }
  const ok = await confirmBox('Autoriser SuGoy à ranger ton Drive', 'Pour créer des dossiers, Google va te demander une autorisation en plus : modifier les fichiers de ton Google Drive. SuGoy ne s’en sert que quand tu touches « Créer ».', 'Continuer');
  if (!ok) return false;
  ls.set('cpc:pending', action);
  login(false, route(), WRITE_SCOPE);
  return false;
}
const qStr = (x) => String(x).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
async function findFolder(parentId, test) {
  const q = encodeURIComponent(`'${parentId}' in parents and mimeType='${FOLDER}' and trashed=false`);
  const j = await (await api(`files?q=${q}&fields=files(id,name)&pageSize=1000&${ALL}`)).json();
  return (j.files || []).find((f) => (typeof test === 'string' ? normC(f.name) === normC(test) : test.test(f.name.trim()))) || null;
}
async function makeFolder(parentId, name) {
  const r = await api('files?fields=id,name&' + ALL.split('&')[0], { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: FOLDER, parents: [parentId] }) });
  return r.json();
}
async function ensureFolder(parentId, test, name) { return (await findFolder(parentId, test)) || makeFolder(parentId, name); }
// Crée (ou retrouve) « Comics › <éditeur> › <collection> [› <série>] » sous le dossier de la bibliothèque
async function mkComicsPath(pubK, col, ser) {
  const pub = CTPUBS.find((p) => p.k === pubK) || CTPUBS[0];
  const comics = await ensureFolder(ROOT.id, /^comics?$/i, 'Comics');
  const pf = await ensureFolder(comics.id, pub.re, pub.folder);
  let id = pf.id; const parts = [pub.folder];
  if (col) { const cf = await ensureFolder(id, col, col); id = cf.id; parts.push(cf.name); }
  if (ser) { const sf = await ensureFolder(id, ser, ser); id = sf.id; parts.push(sf.name); }
  MKD[parts.join(' › ')] = id; ls.set('cpc:mkdirs', MKD);
  return { id, path: parts.join(' › ') };
}
async function runMk(a) {
  try {
    toast('Création du dossier…');
    const res = await mkComicsPath(a.pub, a.col, a.ser);
    toast('Dossier prêt : Comics › ' + res.path);
    if (VIEW === 'lib') renderLib(route()); else if (VIEW === 'coll') renderColl(route());
    return res;
  } catch (e) {
    if (e instanceof NeedAuth) { toast('Reconnecte-toi à Google pour créer le dossier.'); return null; }
    if (e.status === 403) { AUTH.tok.sc = ''; ls.set('cpc:tok', AUTH.tok); toast('Google a refusé : il manque l’autorisation de modifier le Drive.'); return null; }
    toast('Le dossier n’a pas pu être créé.'); return null;
  }
}
async function doMk(a) { if (await askWrite(a)) return runMk(a); return null; }
function askName(title, label) {
  return new Promise((res) => {
    openSheet('<div class="panel ctask"><h2>' + esc(title) + '</h2><label class="ck" for="ctname">' + esc(label) + '</label>' +
      '<input id="ctname" class="ctinput" type="text" autocomplete="off" spellcheck="false" placeholder="ex. Batman">' +
      '<div class="btnrow"><button class="btn soft press" data-ctname="no">Annuler</button><button class="btn primary press" data-ctname="ok">Créer</button></div></div>');
    const inp = $('#ctname'); setTimeout(() => inp && inp.focus(), 250);
    const done = (v) => { document.removeEventListener('click', onc, true); closeSheet(); res(v); };
    const onc = (e) => { const b = e.target.closest('[data-ctname]'); if (b) { e.preventDefault(); e.stopPropagation(); done(b.dataset.ctname === 'ok' ? (inp.value || '').trim() : ''); } };
    document.addEventListener('click', onc, true);
    inp && inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(inp.value.trim()); });
  });
}
async function openDrive(path, pubK) {
  const id = MKD[path];
  if (id) { window.open('https://drive.google.com/drive/folders/' + id, '_blank', 'noopener'); return; }
  try {
    const pub = CTPUBS.find((p) => p.k === pubK) || CTPUBS[0], parts = path.split(' › ');
    const comics = await findFolder(ROOT.id, /^comics?$/i); let f = comics && await findFolder(comics.id, pub.re);
    if (f && parts[1]) f = await findFolder(f.id, parts[1]);
    window.open(f ? 'https://drive.google.com/drive/folders/' + f.id : 'https://drive.google.com/drive/folders/' + ROOT.id, '_blank', 'noopener');
  } catch (e) { window.open('https://drive.google.com/drive/folders/' + ROOT.id, '_blank', 'noopener'); }
}

/* ---------- Événements : l'ordre de lecture en serpent, comme sur Comics Tracker ---------- */
const _renderEventView = renderEventView;
renderEventView = function (r) {
  _renderEventView(r);
  const ev = buildComics().evByKey.get(r.e); if (!ev) return;
  const s = evVersion(ev); if (!s || s.tomes.length < 2) return;
  const v = $('#v-event'), page = $('.page', v); if (!page) return;
  v.classList.add('ctev');
  const cov = coverTome(s);
  if (!$('.ctbg.banner', v)) page.insertAdjacentHTML('afterbegin', bgCover(cov, ev.name, 'banner top'));
  const col = $('.scol', page) || page;
  const box = document.createElement('section'); box.className = 'ctsec snake rise';
  col.insertBefore(box, col.firstChild);
  const W = box.clientWidth || col.clientWidth || innerWidth, itemW = innerWidth >= 700 ? 118 : 92;
  const per = Math.max(3, Math.min(8, Math.floor((W + 30) / (itemW + 30))));
  box.innerHTML = secHead('Ordre de lecture', '<span class="ck">Suis les flèches</span>') + snakeHTML(s.tomes, per);
  // la liste détaillée (téléchargements, manquants) reste dessous, sous un autre nom
  for (const h2 of $$('h2.sect', page)) if (/ordre de lecture/i.test(h2.textContent)) h2.textContent = 'Tome par tome';
  const bt = $('[data-evf="tout"]', page); if (bt) bt.textContent = 'Tome par tome';
  hydrateCovers(box);
};
function snakeHTML(tomes, per) {
  const rows = []; for (let i = 0; i < tomes.length; i += per) rows.push(tomes.slice(i, i + per));
  let cur = -1; for (let i = 0; i < tomes.length; i++) { const p = POS[tomes[i].id]; if (p && !isDone(tomes[i], p)) { cur = i; break; } }
  if (cur < 0) cur = tomes.findIndex((t) => !(POS[t.id] && isDone(t, POS[t.id])));
  let h = '<div class="sn" style="--per:' + per + '">';
  rows.forEach((row, r) => {
    const rtl = r % 2 === 1;
    h += '<div class="snrow' + (rtl ? ' rtl' : '') + '">';
    row.forEach((t, j) => {
      const i = r * per + j, p = POS[t.id], done = p && isDone(t, p), on = i === cur;
      h += '<button class="snit press' + (done ? ' lu' : '') + (on ? ' on' : '') + '" data-open="' + t.id + '"><span class="snc"><b class="snn">' + (i + 1) + '</b>' + covHTML(t, t.title) +
        (done ? '<span class="snok">' + ICX.check + '</span>' : '') + '</span><span class="snt">' + esc(t.title) + '</span>' +
        (on && p ? '<span class="ck snp">Page ' + (p.p + 1) + ' / ' + p.n + '</span>' : done ? '<span class="ck snp">Lu</span>' : '') + '</button>';
      if (j < row.length - 1) h += '<span class="snar" aria-hidden="true">' + (rtl ? '«' : '»') + '</span>';
    });
    for (let k = row.length; k < per; k++) h += (k ? '<span class="snar ghost"></span>' : '') + '<span class="snit ghost"></span>';
    h += '</div>';
    if (r < rows.length - 1) h += '<div class="sndown' + (rtl ? ' l' : ' r') + '" aria-hidden="true">⌄<br>⌄</div>';
  });
  return h + '</div>';
}

/* ---------- Série : la couverture en fond ---------- */
const _renderSeries = renderSeries;
renderSeries = function (sid) {
  _renderSeries(sid);
  const s = seriesOf(sid), v = $('#v-series'); if (!s || !v) return;
  v.classList.add('ctser');
  const page = $('.page', v);
  if (page && !$('.ctbg.banner', page)) { page.insertAdjacentHTML('afterbegin', bgCover(coverTome(s), s.title, 'banner top')); hydrateCovers(page); }
};

/* ---------- Clics propres à ces vues ---------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-ctsub],[data-ctdisc],[data-coll],[data-mkcol],[data-mkser],[data-opendrive]'); if (!b) return;
  const d = b.dataset;
  if (d.ctsub) { go({ v: 'lib', p: d.p, sub: d.ctsub }, true); return; }
  if (d.ctdisc) { DPART = d.ctdisc; go({ v: 'discover', from: PART_NAME[d.ctdisc] || 'Retour' }); return; }
  if (d.mkser) {
    const name = await askName('Nouvelle série', 'Nom du dossier de la série, dans « ' + d.coll + ' »');
    if (name) { const res = await doMk({ pub: d.pub, col: d.folder || d.coll, ser: name }); if (res) openDrive(res.path, d.pub); }
    return;
  }
  if (d.mkcol) {
    const pub = CTPUBS.find((p) => p.k === d.pub) || CTPUBS[0];
    const ok = await confirmBox('Créer « ' + d.mkcol + ' » ?', 'SuGoy crée le dossier Comics › ' + pub.folder + ' › ' + d.mkcol + ' dans ton Google Drive. Tu y ranges ensuite un dossier par série.', 'Créer');
    if (ok) { const res = await doMk({ pub: d.pub, col: d.mkcol }); if (res) go({ v: 'coll', pub: d.pub, c: d.mkcol, folder: d.mkcol, from: 'Comics' }); }
    return;
  }
  if (d.opendrive) { openDrive(d.opendrive, d.pub); return; }
  if (d.coll) { go({ v: 'coll', pub: d.pub, c: d.coll, folder: d.folder || '', loose: d.loose ? 1 : 0, from: 'Comics' }); return; }
});

/* ---------- Démarrage ---------- */
document.getElementById('app').classList.remove('railed');
document.documentElement.classList.remove('rail-start');
const _boot = boot;
_boot().then(() => {
  paintAmb();
  // une création de dossier demandée avant de passer chez Google pour l'autorisation
  const a = ls.get('cpc:pending', null);
  if (a) { ls.del('cpc:pending'); if (canWrite()) setTimeout(() => runMk(a).then((res) => { if (res && a.ser) openDrive(res.path, a.pub); }), 600); else toast('L’autorisation n’a pas été donnée : rien n’a été créé.'); }
});

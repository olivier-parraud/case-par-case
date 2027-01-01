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
  if (/^(persos|hero|event|chrono|arc|shelf|coll|guide)$/.test(v)) return 'comics';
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
    '<button class="ctsearch press" data-act="search">' + I.search + '<span>Rechercher</span><kbd>' + (/Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K') + '</kbd></button>' +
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
// L'image de fond, comme sur la maquette : la couverture en noir et blanc, contrastée et cadrée de près comme une case,
// teintée aux couleurs du rayon puis fondue dans le noir. Les tuiles de collection gardent la couverture telle quelle.
function bgCover(t, label, cls) {
  if (!t) return '';
  if (/\btl\b/.test(cls || '')) return '<div class="ctbg ' + cls + '" aria-hidden="true">' + covHTML(t, label || '') + '</div>';
  return '<div class="ctbg art ' + (cls || '') + '" aria-hidden="true" data-art="' + t.id + '"><span class="ar"><img alt="" draggable="false"><i></i></span></div>';
}
/* La grande image : la page de couverture lue dans l'archive, en 1100 points de large (la petite couverture de 360 points
   serait floue en si grand). Rangée sur l'appareil ; en attendant, la petite couverture fait l'affaire. */
const ARTURL = new Map(), artTried = new Set(), artQ = []; let artBusy = false;
function setArt(el, u, big) {
  const img = $('img', el); if (!img || !u || (el.dataset.big && !big)) return;
  if (big) el.dataset.big = '1';
  img.referrerPolicy = 'no-referrer';
  img.onload = () => img.classList.add('in');
  if (img.getAttribute('src') !== u) img.src = u;
}
function hydrateArts(root) {
  for (const el of $$('.ctbg[data-art]', root)) {
    const t = TOMES.get(el.dataset.art); if (!t) continue;
    const big = ARTURL.get(t.id); if (big) { setArt(el, big, true); continue; }
    const lv = t.kind === 'audio' || seriesType(t.s) === 'livre', on = window.ACOV_ && ACOV_()[t.s];
    coverURL(t.id).then((u) => {
      const src = (lv && on) || u || (t.thumb && navigator.onLine ? t.thumb : '');
      if (src) setArt(el, src); else wantCover(t);
      if (lv && !on && window.wantBookCover) wantBookCover(t);
    });
    if (!lv) wantArt(t);
  }
}
function showArt(id, u) { ARTURL.set(id, u); for (const el of $$('.ctbg[data-art="' + id + '"]')) setArt(el, u, true); }
function wantArt(t) {
  if (!t || artTried.has(t.id) || !/^(zip|rar|dir|pdf)$/.test(t.kind)) return;
  artTried.add(t.id);
  idbGet('covers', 'art:' + t.id).then((b) => {
    if (b) return showArt(t.id, URL.createObjectURL(b));
    if (!tokenOk() || !navigator.onLine) { artTried.delete(t.id); return; }
    artQ.unshift(t); pumpArt();
  }).catch(() => artTried.delete(t.id));
}
async function pumpArt() {
  if (artBusy || !artQ.length) return;
  if (VIEW === 'read') { setTimeout(pumpArt, 4000); return; } // pas pendant la lecture : le lecteur a besoin du réseau
  artBusy = true; const t = artQ.shift();
  try {
    let cv = null;
    if (t.kind === 'pdf') {
      const pdf = await rangePdf(t);
      try { cv = await pdfSource(pdf).render(0, 1100); } finally { try { pdf.destroy(); } catch (e) {} }
    } else {
      let b = null;
      if (t.kind === 'zip') b = await zipFirstImage(t);
      else if (t.kind === 'rar') b = await rarFirstImage(t);
      else {
        const kids = (await listChildren(t.id)).filter((k) => IMG_RE.test(k.name)).sort((a, c) => natural(a.name, c.name));
        const k = kids.length ? coverPick(kids, (x) => x.name) : null; if (k) b = await fetchBlob(k.id, k.size, () => {});
      }
      if (b) cv = await imageSource(1, () => Promise.resolve(b)).render(0, 1100);
    }
    if (cv) {
      const W = 1100; let c2 = cv;
      if (cv.width > W) { c2 = document.createElement('canvas'); c2.width = W; c2.height = Math.round(cv.height * W / cv.width); const g = c2.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, c2.width, c2.height); }
      const b = await new Promise((r) => c2.toBlob(r, 'image/jpeg', 0.82));
      if (b) { await idbPut('covers', 'art:' + t.id, b); showArt(t.id, URL.createObjectURL(b)); }
    }
  } catch (e) { artTried.delete(t.id); }
  finally { artBusy = false; setTimeout(pumpArt, 150); }
}
const _hydrateCovers = hydrateCovers;
hydrateCovers = function (root) { _hydrateCovers(root); hydrateArts(root || document); };
const _onCover = onCover;
onCover = function (id) { _onCover(id); const u = COVURL.get(id); if (u) for (const el of $$('.ctbg[data-art="' + id + '"]')) setArt(el, u); };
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
  const lt = new Map(list.map((s) => { const t = lastTouched(s); return [s.id, t > 1e9 ? t : 0]; })); // un « lu » coché à la main n'est pas une lecture : la série garde sa place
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
const BOOKI = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/></svg>';
// « Reprendre · King in Black #1 », comme le bouton de la maquette
// « N° 18 » ou « Tome 3 » seuls ne disent rien hors de leur série : on y remet son nom (« Top BD n°18 »)
function tomeName(t) {
  const s = seriesOf(t.s), m = /^(?:n°|no\.?|tome|vol\.?|volume|#)?\s*(\d+)$/i.exec(String(t.title || '').trim());
  return m && s ? s.title + (/^\d/.test(t.title.trim()) || /^n/i.test(t.title.trim()) ? ' n°' + +m[1] : ' ' + t.title.trim()) : t.title;
}
function goLabel(lr, t, name) {
  const base = { 'Continuer': 'Reprendre', 'Reprendre l’écoute': 'Reprendre', 'Tome suivant': 'Lire la suite', 'Chapitre suivant': 'Écouter la suite' }[lr.label] || lr.label || 'Reprendre';
  return t.title && t.title !== name ? base + ' · ' + t.title : base;
}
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
      '<span class="uneact"><button class="ctgo press" data-open="' + t.id + '"><span class="gi">' + (au ? PLAY : BOOKI) + '</span><span class="bt">' + esc(goLabel(lr, t, name)) + '</span></button>' +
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
  return '<section class="band amb-' + a + ' rise"><div class="stars"></div>' + bgCover(cover, sorted[0] && sorted[0].title, 'sd') +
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
  comics: [['edit', 'Par éditeur'], ['perso', 'Personnages'], ['chrono', 'Chronologie'], ['kiosk', 'Magazines'], ['tout', 'Toutes']],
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
  return '<div class="ctph">' + bgCover(recent ? coverTome(recent) : null, recent && recent.title, 'bn') +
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
  else if (p === 'comics') h += cur === 'tout' ? gridSec('Toutes les séries', list) : comicsEditBody(list);
  else h += livresBody(list, cur);
  const key = p + '/' + cur, same = v.dataset.ctk === key; v.dataset.ctk = key;
  v.innerHTML = h + '</div>'; if (!same) v.scrollTop = 0; hydrateCovers(v); matchAll(); hxSpy(v);
  // la frise démarre juste avant le premier événement de ton Drive
  const cs = $('.chstrip', v), f = cs && $('.chi.on', cs); if (cs && f && !same) cs.scrollLeft = Math.max(0, f.offsetLeft - f.offsetWidth - 28);
}
/* La page Comics comme la maquette : Marvel en pleine largeur, les autres éditeurs côte à côte, les personnages en ronds,
   la frise des grands événements Marvel, puis les guides de lecture et les runs de Comics Tracker. */
function comicsEditBody(list) {
  const pubs = comicsBody(list, true);
  let h = pubs.join(''); // Marvel, puis DC, puis les indés, puis Star Wars : l'un sous l'autre, tous comme Marvel
  h += persoStrip() + chronoStrip();
  h += '<section class="ctsec rise">' + secHead('Collections', '<span class="ck">Comics Tracker</span>') + '<div class="coltiles colls">' + collTiles() + '</div></section>';
  h += '<section class="ctsec rise">' + secHead('Guides de lecture', '<span class="ck">Comics Tracker</span>') + '<div class="coltiles">' + guideTiles() + '</div></section>' + runTiles(list);
  return withJump(h);
}
// Le sommaire de la page : il apparaît en haut quand on descend, et mène d'un toucher à n'importe quelle section
function withJump(h) {
  const d = document.createElement('template'); d.innerHTML = h; const it = [];
  for (const s of d.content.querySelectorAll('.ctsec')) { const t = s.querySelector('.cth h2'); if (!t) continue; s.id = 'jp-' + it.length; it.push([s.id, t.textContent.replace(/^\*/, '').replace(/^Chronologie.*/, 'Chronologie').replace(/^Guides.*/, 'Guides').replace(/^Tes runs/, 'Runs').replace(/ Comics$/, '')]); }
  if (it.length < 3) return h;
  const nav = '<nav class="hxtabs jump" aria-label="Aller à" inert>' + it.map(([id, l], i) => '<button data-hxto="' + id + '"' + (i ? '' : ' aria-current="true"') + '>' + esc(l) + '</button>').join('') + '</nav>';
  return nav + d.innerHTML;
}
function persoStrip() {
  const hs = myHeroes(); if (!hs.length) return '';
  return '<section class="ctsec rise">' + secHead('Personnages', '<button class="ctlink lk press" data-persos="perso">Voir les ' + plural(hs.length, 'personnage') + '</button>') +
    '<div class="pstrip">' + hs.slice(0, 6).map(pcardHTML).join('') + '</div></section>';
}
function chronoStrip() {
  const ents = chronoFil('marvel').filter((e) => e.kind === 'Événement');
  if (!ents.length) return '';
  return '<section class="ctsec rise">' + secHead('Chronologie Marvel', '<button class="ctlink lk press" data-tab="chrono">Voir toute la chronologie</button>') +
    '<div class="chbox"><div class="chstrip">' + ents.map((e) => '<button class="chi press' + (e.absent ? '' : ' on') + '" ' + e.go + '><span class="y">' + e.year + '</span><span class="ln"><i></i></span>' +
      '<b>' + esc(e.name) + '</b><span class="ck">' + (e.absent ? 'Absent de ton Drive' : 'Dans ton Drive') + '</span></button>').join('') + '</div></div></section>';
}
const MKPICK = {};
function gridSec(title, list, note, cls) {
  if (!list.length) return '';
  return '<section class="ctsec rise">' + secHead(title, '<span class="ck">' + esc(note || plural(list.length, 'série')) + '</span>') + '<div class="ctgrid' + (cls ? ' ' + cls : '') + '">' +
    lastTouchedSeries(list).map((s) => { const st = seriesStats(s); return card(s, s.audio ? 'Livre audio' : plural(st.n, unitOf(s) || 'tome') + (st.done ? ' · ' + st.done + ' lu' + (st.done > 1 ? 's' : '') : ''), st.started && st.done < st.n ? Math.max(4, Math.round(100 * st.done / st.n)) : null); }).join('') + '</div></section>';
}
/* Livres : la grande carte « Reprendre l'écoute » de la maquette, pochette carrée à gauche */
function livreHero(list) {
  const s = lastTouchedSeries(list).find((x) => lastTouched(x)); if (!s) return '';
  const n = nextTome(s); if (n.done) return '';
  const au = !!s.audio, parts = s.title.split(/\s+[–—-]\s+/), title = parts[0], sub = parts.slice(1).join(' – ');
  const info = [n.t.title !== s.title ? n.t.title : '', n.p ? (au ? 'Encore ' + fmtTime(n.p.n - n.p.p) : 'Page ' + (n.p.p + 1) + ' sur ' + n.p.n) : ''].filter(Boolean).join(' · ');
  return '<div class="lhero rise"><button class="lhcov press' + (au ? ' sq' : '') + '" data-open="' + n.t.id + '">' + covHTML(coverTome(s), s.title) + (au ? '<span class="lhic">' + I.head + '</span>' : '') + '</button>' +
    '<div class="lhtx">' + kick(au ? 'Reprendre l’écoute · livre audio' : 'Reprendre la lecture · roman') + '<button class="lht press" ' + seriesHref(s) + '>' + esc(title) + '</button>' +
    (sub ? '<span class="lhs">' + esc(sub) + '</span>' : '') + (info ? kick(esc(info)) : '') + (n.p ? '<span class="ctbar2"><i style="width:' + pct(n.p) + '%"></i></span>' : '') +
    '<span class="ctacts"><button class="ctgo press" data-open="' + n.t.id + '"><span class="gi">' + (au ? PLAY : BOOKI) + '</span><span class="bt">' + (au ? 'Écouter' : 'Lire') + '</span></button>' +
    '<button class="ctout press" ' + seriesHref(s) + '>' + (au ? 'Les chapitres' : 'Le livre') + '</button></span></div></div>';
}
function bigCards(list) {
  const out = [];
  for (const s of lastTouchedSeries(list)) {
    if (!lastTouched(s)) continue;
    const n = nextTome(s); if (n.done) continue;
    out.push('<div class="bigc">' + '<button class="bigcov press" data-open="' + n.t.id + '">' + covHTML(n.t, n.t.title) + '</button>' +
      '<div class="bigtx">' + kick(esc([MATCH[s.id] && MATCH[s.id].who, plural(s.tomes.length, unitOf(s) || 'tome')].filter(Boolean).join(' · '))) + '<button class="bigt press" ' + seriesHref(s) + '>' + esc(s.title) + '</button>' +
      kick('<b>' + esc(n.t.title !== s.title ? n.t.title : '') + '</b>' + (n.p ? ' · ' + esc(progressInfo(n.t, n.p)) : '')) + (n.p ? '<span class="ctbar2"><i style="width:' + pct(n.p) + '%"></i></span>' : '') +
      '<button class="ctgo sm press" data-open="' + n.t.id + '"><span class="gi">' + (isAudio(n.t) ? PLAY : BOOKI) + '</span><span class="bt">' + esc(goLabel(n, n.t, s.title)) + '</span></button></div></div>');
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
    gridSec('Mes séries', list, 'Dans ton Drive · Manga') + discoverSec('manga');
}
/* « À découvrir », comme la maquette : les tendances qui ne sont pas dans ton Drive, avec « + Ma liste » (rien n'est téléchargé) */
let discWait = 0;
function discoverSec(p) {
  const d = DISC[p]; if (!d || !navigator.onLine) return '';
  loadDiscover(p);
  if (!d.top) { clearTimeout(discWait); discWait = setTimeout(function w() { if (d.loading) { discWait = setTimeout(w, 1200); return; } if (VIEW === 'lib' && LPART === p && d.top) renderLib(route()); }, 1200); return ''; }
  const items = d.top.filter((it) => !ownedSid(it)).slice(0, 6).map(keep);
  if (!items.length) return '';
  return '<section class="ctsec rise">' + secHead('À découvrir', '<span class="ck">Tendances · pas dans ton Drive</span>') + '<div class="ctgrid sugg">' +
    items.map((it) => '<div class="ctcard"><button class="press" data-item="' + esc(it.key) + '" aria-label="' + esc(it.title) + '">' + catCov(it) + '</button><span class="t">' + esc(it.title) + '</span><span class="s">' + esc(it.who || it.kind || '') + '</span>' + wishBtn(it, 'ml') + '</div>').join('') +
    '</div></section>';
}
const _wishBtn = wishBtn;
wishBtn = function (it, style) {
  if (style !== 'ml') return _wishBtn(it, style);
  return _wishBtn(it, 'soft').replace('class="pill soft', 'class="pill soft ml').replace('data-style="soft"', 'data-style="ml"').replace(/(\+ )?Ajouter<\/button>$/, '+ Ma liste</button>').replace(/Dans ma liste<\/button>$/, 'Ma liste</button>');
};
function livresBody(list, cur) {
  const audio = list.filter((s) => s.audio), romans = list.filter((s) => !s.audio);
  let h = '';
  if (cur === 'tout') h += livreHero(list);
  if (cur !== 'romans' && audio.length) h += gridSec('Livres audio', audio, audio.length + (audio.length > 1 ? ' livres audio' : ' livre audio'), 'sqg');
  if (cur !== 'audio' && romans.length) h += gridSec('Romans', romans, 'PDF · mode texte');
  return h || '<div class="empty rise">Rien dans cette partie pour l’instant.</div>';
}

/* ---------- Comics : collections rangées comme sur Comics Tracker ---------- */
const CTPUBS = [
  { k: 'marvel', name: 'Marvel', re: /^marvel\b/i, folder: 'Marvel', main: [['Marvel Classics', '', ['classics', 'classiques']], ['Revues Lug & Semic', '1969 – 1998', ['lug', 'semic']], ['Marvel Now', '2012 – 2015', ['now']],
    ['All-New, All-Different', '2015 – 2018', ['allnewalldifferent', 'anad']], ['Fresh Start', '2018 – 2021'], ['Timeless', '2022 – 2026']],
    hors: [['Ultimate Marvel', '2000 – 2015'], ['Ultimate Universe', '2024 – 2025']] },
  { k: 'dc', name: 'DC Comics', re: /^dc( comics)?$/i, folder: 'DC', main: [['DC Classics', '', ['classics', 'classiques']], ['New 52', '2011 – 2016', ['new52', 'renaissance']], ['DC Rebirth', '2016 – 2020', ['rebirth']],
    ['Infinite Frontier', '2021 – 2023'], ['Dawn of DC', '2023 – 2024'], ['DC All-In', '2024 – 2026', ['allin']]],
    hors: [['Vertigo', ''], ['Injustice', '2013 – 2021'], ['DC Absolute', '2024 – 2026', ['absolute']]] },
  { k: 'indes', name: 'Indés', re: /^ind[ée]s?$|^ind[ée]pendants?$/i, folder: 'Indés', main: [['Image Comics', '', ['image']], ['Dark Horse', ''], ['BOOM! Studios', '', ['boom']], ['IDW Publishing', '', ['idw']],
    ['Oni Press', ''], ['Titan Comics', '', ['titan']], ['Dynamite', ''], ['Valiant', ''], ['Autres éditeurs', '', ['autres']]], hors: [] },
  // Star Wars à part, plus rangé chez Marvel : Comics › Star Wars › …
  { k: 'starwars', name: 'Star Wars', re: /^star ?wars$/i, folder: 'Star Wars', main: [['Star Wars (Marvel)', '2015 – 2026', ['marvel', 'starwarsmarvel']],
    ['Star Wars Legends', '1977 – 2014', ['legends', 'legendes', 'darkhorse']], ['The High Republic', '2021 – 2024', ['highrepublic']]], hors: [] }
];
const normC = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(dc|marvel)\s+/, '').replace(/[^a-z0-9]/g, '');
function colMatch(pub, name) {
  const n = normC(name);
  if (/^(events?|evenements?)$/.test(n)) return { name: 'Événements', yrs: '' };
  if (KIOSK_RE.test(name)) return { name: 'Magazines', yrs: '' }; // « Marvel Kiosque par magazine » : le dossier garde son nom dans le Drive
  for (const [nm, yrs, al] of pub.main.concat(pub.hors)) if (normC(nm) === n || (al || []).includes(n)) return { name: nm, yrs };
  return null;
}
// Le chemin d'une série découpé : [éditeur, collection] d'après ses dossiers (« Comics › DC › New 52 › Batman »)
function pubPath(s) {
  const segs = String(s.path || '').split('›').map((x) => x.trim()).filter(Boolean);
  const i = segs.findIndex((x) => CTPUBS.some((p) => p.re.test(x)));
  if (i >= 0) {
    const pub = CTPUBS.find((p) => p.re.test(segs[i])), col = segs[i + 1] || '';
    if (pub.k === 'marvel' && /^star ?wars/i.test(col)) return { pub: CTPUBS[3], col }; // un ancien dossier Marvel › Star Wars (Marvel)
    return { pub, col };
  }
  // pas de dossier d'éditeur : on devine (Invincible → Indés › Image Comics)
  if (/\bstar ?wars\b/i.test(s.title)) return { pub: CTPUBS[3], col: '', guessed: true };
  const g = pubOf(s), pub = g === 'DC' ? CTPUBS[1] : g === 'Marvel' || g === 'Marvel × DC' ? CTPUBS[0] : CTPUBS[2];
  return { pub, col: pub.k === 'indes' && /invincible|walking dead|saga\b|spawn/i.test(s.title) ? 'Image Comics' : '', guessed: true };
}
const MKD = ls.get('cpc:mkdirs', {}); // dossiers créés depuis l'appli : chemin → id
function comicsBody(list, asList) {
  const by = new Map(CTPUBS.map((p) => [p.k, new Map()]));
  for (const s of list) {
    const { pub, col } = pubPath(s), key = col || '';
    if (inCollFolder(pub, col, s)) continue; // Must-Have… : rangé dans la section « Collections »
    const m = by.get(pub.k); if (!m.has(key)) m.set(key, []); m.get(key).push(s);
  }
  let h = ''; const secs = [];
  for (const pub of CTPUBS) {
    const m = by.get(pub.k), own = [...m.entries()].filter(([k]) => k), loose = m.get('') || [];
    const madeHere = Object.keys(MKD).filter((p) => p.startsWith(pub.folder + ' › ') && p.split(' › ').length === 2).map((p) => p.split(' › ')[1]).filter((k) => !inCollFolder(pub, k));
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
    MKPICK[pub.k] = (todoMain || todoHors) ? '<div class="coladds">' + todoMain + '</div>' + (todoHors ? '<span class="ck colhors">Hors continuité</span><div class="coladds">' + todoHors + '</div>' : '') : '';
    const add = MKPICK[pub.k] ? '<button class="ctadd press" data-mkpick="' + pub.k + '" aria-label="Créer un dossier de collection ' + esc(pub.name) + '">' + ICX.plus + '<span>Collection</span></button>' : '';
    if (!tiles.length && MKPICK[pub.k]) tiles.push('<button class="coltile empty press" data-mkpick="' + pub.k + '"><span class="ctn2"><b>Aucune collection</b></span><span class="voir">Créer un dossier, comme sur Comics Tracker ›</span></button>');
    const sec = '<section class="ctsec rise pub-' + pub.k + '">' + secHead(pub.name, '<span class="cthr"><span class="ck">' + (nS ? plural(nS, 'série') : 'Rien pour l’instant') + '</span>' + add + '</span>', 'ctpubh') +
      (tiles.length ? '<div class="coltiles">' + tiles.join('') + '</div>' : '') + '</section>';
    secs.push(sec); h += sec;
  }
  return asList ? secs : h;
}
function colTile(pub, name, yrs, items, folder, loose) {
  const s0 = items[0], n = items.length;
  const meta = yrs || (n ? plural(n, 'série') : 'Vide');
  // « Événements » de Marvel : pas seulement le dossier du Drive, mais tous les événements, magazines compris
  if (name === 'Événements' && pub.k === 'marvel' && n && typeof chronoFil === 'function') {
    const k = chronoFil('marvel').filter((e) => e.kind === 'Événement' && !e.absent).length;
    return '<button class="coltile press" data-evall="1">' + bgCover(coverTome(s0), s0.title, 'tl') + '<span class="ctn2"><b>' + esc(name) + '</b><span class="ctchip">' + plural(k, 'événement') + '</span></span><span class="voir">Dans l’ordre ›</span></button>';
  }
  return '<button class="coltile press" data-coll="' + esc(name) + '" data-pub="' + pub.k + '" data-folder="' + esc(folder) + '"' + (loose ? ' data-loose="1"' : '') + '>' +
    (s0 ? bgCover(coverTome(s0), s0.title, 'tl') : '') +
    '<span class="ctn2"><b>' + esc(name) + '</b>' + (yrs || n ? '<span class="ctchip">' + esc(yrs ? yrs : plural(n, 'série')) + '</span>' : '') + '</span>' +
    '<span class="voir">' + (n ? (yrs ? plural(n, 'série') + ' · ' : '') + 'Voir ›' : 'Dossier vide · Ajouter ›') + '</span></button>';
}

/* Une collection : ses séries, et de quoi y ranger de nouveaux dossiers */
VIEWS.push('coll'); LEVEL.coll = 1.5; VNAME.coll = 'Retour';
Object.defineProperty(VNAME, 'lib', { get: () => PART_NAME[LPART] || 'Bibliothèque', configurable: true });
(function () { const v = $('#v-coll'); if (v) v.addEventListener('scroll', () => { const on = v.scrollTop > 34; if (on !== v.classList.contains('scrolled')) v.classList.toggle('scrolled', on); }, { passive: true }); })();
const _apply = apply;
apply = function (r) {
  if (r.v === 'guide') { if (VIEW === 'read') closeReader(); showView('guide'); renderGuide(r); requestAnimationFrame(() => paintSegs(document)); return; }
  if (r.v === 'coll') {
    if (VIEW === 'read') { closeReader(); }
    showView('coll'); (r.mc ? renderMColl : renderColl)(r); requestAnimationFrame(() => paintSegs(document)); return;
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
    '<div class="ctph">' + bgCover(s0 ? coverTome(s0) : null, s0 && s0.title, 'bn') +
    '<div class="pheadtx">' + kick(esc(pub.name + (yrs ? ' · ' + yrs : '') + (list.length ? ' · ' + plural(list.length, 'série') : ''))) + '<h1 class="pt"><i>*</i>' + esc(r.c) + '</h1></div></div>';
  if (!r.loose) h += '<div class="ctacts rise"><button class="btn primary sm press" data-mkser="1" data-pub="' + pub.k + '" data-coll="' + esc(r.c) + '" data-folder="' + esc(r.folder || r.c) + '">' + ICX.plus + '<span class="bt">Nouvelle série dans ce dossier</span></button>' +
    '<button class="btn sm soft press" data-opendrive="' + esc([pub.folder, r.folder || r.c].join(' › ')) + '" data-pub="' + pub.k + '">' + ICX.folder + '<span class="bt">Ouvrir dans Google Drive</span></button></div>';
  if (list.length) h += '<section class="ctsec rise">' + secHead('Les séries', '<span class="ck">Dans ton Drive</span>') + '<div class="ctgrid">' +
    lastTouchedSeries(list).map((s) => { const st = seriesStats(s); return card(s, plural(st.n, unitOf(s) || 'tome'), st.started && st.done < st.n ? Math.max(4, Math.round(100 * st.done / st.n)) : null); }).join('') + '</div></section>';
  else h += '<div class="empty rise"><h2>Dossier vide</h2><span>Crée un dossier par série avec le bouton ci-dessus, puis glisse tes fichiers dedans depuis Google Drive. Ils apparaîtront ici tout seuls.</span></div>';
  v.innerHTML = h + '</div>'; hydrateCovers(v);
}

/* ---------- Collections de Comics Tracker (Must-Have…) : toute la collection en couvertures, comme sur le site,
   et ce qui est déjà rangé dans son dossier du Drive (« Comics › Marvel › Must-Have »), allumé ---------- */
const gbURL = (id) => id ? 'https://books.google.com/books/content?id=' + encodeURIComponent(id) + '&printsec=frontcover&img=1&zoom=1&fife=w400-h600&source=gbs_api' : '';
// « Best of Marvel (Must-Have) : Wolverine - Old Man Logan » et « Wolverine: Old Man Logan » donnent la même clé
const ckey = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(?\b(best of marvel|marvel)?\s*\(?must[\s_-]*have\)?\s*:?/g, ' ')
  .replace(/^\s*\d{1,3}\s*[-–.]\s+/, '').replace(/[^a-z0-9]/g, '');
const collMain = (t) => (t.includes(':') ? t.split(':').slice(1).join(':') : '');
// une série rangée dans le dossier d'une collection (un dossier par album), ou ce dossier lui-même rempli de fichiers
function inCollFolder(pub, col, s) {
  return typeof CT_COLLS !== 'undefined' && CT_COLLS.some((c) => c.pub === pub.k && (normC(col) === normC(c.folder) || (!!s && !col && normC(s.title) === normC(c.folder))));
}
function collSeriesOf(c) {
  return partSeries('comics').filter((s) => { const pp = pubPath(s); return pp.pub.k === c.pub && inCollFolder(pp.pub, pp.col, s); });
}
// album de la collection → fichier de ton Drive : par le titre, dans le dossier de la collection (ou un fichier nommé « Must-Have … » ailleurs)
const COWN = new Map();
function collOwned(c) {
  const at = LIBSIG, hit = COWN.get(c.k); if (hit && hit.at === at) return hit.m;
  const full = new Map(), mains = new Map();
  for (const it of c.items) { full.set(ckey(it[1]), it[0]); const m = ckey(collMain(it[1])); if (m) mains.set(m, mains.has(m) ? null : it[0]); }
  const m = new Map();
  const tryT = (t, s) => {
    for (const x of [t.title + ' ' + (t.sub || ''), t.title, s && s.title]) {
      const k = ckey(x); if (!k) continue; const sl = full.get(k) || mains.get(k);
      if (sl && !m.has(sl)) { m.set(sl, t); return; }
    }
  };
  for (const s of collSeriesOf(c)) for (const t of s.tomes) tryT(t, s.tomes.length === 1 && normC(s.title) !== normC(c.folder) ? s : null);
  for (const s of partSeries('comics')) for (const t of s.tomes) if (/must\W*have/i.test(t.title + ' ' + (t.sub || ''))) tryT(t, null);
  COWN.set(c.k, { at, m });
  return m;
}
const collFolder = (c) => ((CTPUBS.find((p) => p.k === c.pub) || CTPUBS[0]).folder + ' › ' + c.folder);
const collHasFolder = (c) => !!MKD[collFolder(c)] || collSeriesOf(c).length > 0;
function collTiles() {
  if (typeof CT_COLLS === 'undefined') return '';
  return CT_COLLS.map((c) => {
    const n = collOwned(c).size;
    return '<button class="coltile mht press" data-mcol="' + esc(c.k) + '"><span class="mhban" aria-hidden="true"><b>' + esc(c.name) + '</b></span>' +
      '<span class="ctn2"><b>' + esc(c.name) + '</b><span class="ctchip">' + c.items.length + ' albums</span></span>' +
      '<span class="voir">' + (n ? n + ' sur ' + c.items.length + ' dans ton Drive · ' : '') + 'Voir ›</span></button>';
  }).join('');
}
// ces numéros, déjà dans ton Drive dans une autre édition ? (le titre factice force la recherche numéro par numéro)
let EDYRS = null;
function collAlready(it) {
  if (!it[3]) return null;
  // d'abord une édition de ton Drive qui contient déjà tous ces numéros (son contenu vient des guides : « Secret Wars » = Secret Wars #0-9)
  // (et de la même époque : les New Avengers #1-6 de Bendis ne sont pas ceux de Hickman)
  const want = new Set(issuesOf(it[3]).map((x) => x[0] + '|' + x[1])), iy = yrRange(it[4]);
  if (!EDYRS) { EDYRS = new Map(); for (const g of CT_GUIDES) for (const sec of g[2]) for (const x of sec[3]) if (sec[1] && !EDYRS.has(nrmT(x[1]))) EDYRS.set(nrmT(x[1]), yrRange(sec[1])); }
  let best = null;
  if (want.size) for (const s of partSeries('comics')) for (const t of s.tomes) {
    const c = contentsOf(t.title); if (!c) continue;
    const ey = EDYRS.get(nrmT(t.title)); if (iy && ey && (iy[1] < ey[0] - 2 || iy[0] > ey[1] + 1)) continue;
    const has = new Set(issuesOf(c).map((x) => x[0] + '|' + x[1])); let n = 0; for (const k of want) if (has.has(k)) n++;
    if (n === want.size) return { t, st: 'have', list: null };
    if (n >= Math.max(2, want.size * .75) && (!best || n > best.n)) best = { t, st: 'most', n, of: want.size, list: null };
  }
  if (best) return best;
  const save = PREFER; PREFER = null;
  try { const m = matchItem(['', '#1-1', it[3]], it[4]); return m && m.st !== 'none' && m.t ? m : null; } catch (e) { return null; } finally { PREFER = save; SNK.length = 0; }
}
let MHF = 'all';
function renderMColl(r) {
  const v = $('#v-coll'), c = typeof CT_COLLS !== 'undefined' && CT_COLLS.find((x) => x.k === r.mc);
  if (!c) { go({ v: 'lib', p: 'comics' }, true); return; }
  const own = collOwned(c), pub = CTPUBS.find((p) => p.k === c.pub) || CTPUBS[0], n = c.items.length;
  const stats = '<div class="evst"><span><b>' + n + '</b>' + kick('albums') + '</span><span><b>' + own.size + '</b>' + kick('dans ton Drive') + '</span>' +
    '<span><b class="on">' + (n - own.size) + '</b>' + kick('non dispo') + '</span></div>';
  const acts = '<div class="ctacts">' + (collHasFolder(c)
    ? '<button class="btn sm soft press" data-opendrive="' + esc(collFolder(c)) + '" data-pub="' + c.pub + '">' + ICX.folder + '<span class="bt">Ouvrir le dossier ' + esc(c.name) + '</span></button>'
    : '<button class="btn sm soft press" data-mkmc="' + esc(c.k) + '">' + ICX.plus + '<span class="bt">Créer le dossier ' + esc(c.name) + '</span></button>') + '</div>';
  const cnt = { all: n, own: own.size, buy: n - own.size };
  const seg = '<div class="seg ut mhseg" role="group" aria-label="Afficher"><span class="thumb"></span>' +
    [['all', 'Tous'], ['own', 'Dans ton Drive'], ['buy', 'Non dispo']].map(([k, l]) => '<button data-mhf="' + k + '" aria-pressed="' + (MHF === k) + '">' + l + ' <small>' + cnt[k] + '</small></button>').join('') + '</div>';
  const tile = (it) => {
    const t = own.get(it[0]), p = t && POS[t.id], done = !!(t && p && isDone(t, p)), pr = t && p && !done ? pct(p) : null;
    return '<button class="mhit press' + (t ? ' own' : ' nd') + (done ? ' lu' : '') + '" data-mhi="' + esc(it[0]) + '" data-q="' + esc(ckey(it[1])) + '"' +
      (t ? ' data-open="' + t.id + '"' + (it[5] ? ' data-gbf="' + esc(gbURL(it[5])) + '"' : '') : it[5] ? ' data-gb="' + esc(gbURL(it[5])) + '"' : '') + '>' +
      (t ? covHTML(t, it[1], '', pr != null ? { prog: pr } : null) + '<i class="mhck" title="Dans ton Drive">' + ICX.check + '</i>' : covHTML(null, it[1]).slice(0, -6) + '<span class="ndr">Non dispo</span></div>') +
      '<span class="t">' + esc(it[1]) + '</span></button>';
  };
  // ceux que tu as d'abord, dans l'ordre de la collection ; les autres ensuite, marqués « Non dispo »
  const mine = c.items.filter((it) => own.has(it[0])), rest = c.items.filter((it) => !own.has(it[0]));
  const gh = (k, l, nb) => '<div class="mhgh ' + k + '"><span class="ck">' + l + '</span><i></i><span class="ck">' + nb + '</span></div>';
  const tiles = (mine.length ? gh('own', 'Dans ton Drive', mine.length) + mine.map(tile).join('') : '') + (rest.length ? gh('nd', 'Non dispo', rest.length) + rest.map(tile).join('') : '');
  v.innerHTML = navbar({ back: r.from || 'Comics', title: c.name }) + '<div class="page ctpage mhpage">' +
    evHead('', kick(esc(['Collection', pub.name, c.ed].filter(Boolean).join(' · '))) + '<h1 class="pt evt">' + esc(c.name) + '</h1>', stats + acts) +
    '<div class="mhban big rise" role="img" aria-label="' + esc(c.name) + '"><b>' + esc(c.name) + '</b></div><div class="mhsep"></div>' +
    '<div class="mhbar rise"><label class="mhsrch"><span class="sr">Rechercher un tome</span>' + I.search + '<input type="search" id="mhq" placeholder="Rechercher un tome…" autocomplete="off" spellcheck="false"></label>' + seg + '</div>' +
    '<p class="mhhint ck rise">' + (own.size ? 'Tes albums ' + esc(c.name) + ' sont allumés. ' : '') + 'Quand tu en achètes un, range-le dans Comics › ' + esc(collFolder(c)) + ' de ton Drive : il s’allume ici.</p>' +
    '<div class="mhgrid">' + tiles + '</div><p class="mhnone ck" hidden>Aucun tome ne correspond.</p>' +
    '<div class="gfootrow rise"><a class="gcred rise" href="https://comics-tracker.net/collection/' + esc(c.k) + '" target="_blank" rel="noopener">Collection : ' + esc(c.name) + ' · <b>Comics Tracker</b> ↗</a></div></div>';
  hydrateCovers(v); mhCovers(v); mhFilter(v);
  const q = $('#mhq', v); if (q) q.addEventListener('input', () => mhFilter(v));
}
function mhCovers(root) {
  for (const el of $$('[data-gb]', root)) { const img = $('.cov img', el); if (img && !img.src) { img.loading = 'lazy'; img.decoding = 'async'; setCovImg(img, el.dataset.gb); } }
  gbFallback(root);
}
// un album Must-Have tout juste rangé n'a pas encore sa couverture tirée du fichier : celle de Google Books en attendant
function gbFallback(root) {
  setTimeout(() => { for (const el of $$('[data-gbf]', root)) { const img = $('.cov img', el); if (img && !img.getAttribute('src')) { img.loading = 'lazy'; setCovImg(img, el.dataset.gbf); } } }, 400);
}
// la couverture Google Books d'un fichier de ton Drive, quand c'est un album d'une collection
function collGB(t) {
  if (!t || typeof CT_COLLS === 'undefined') return '';
  for (const c of CT_COLLS) for (const [slug, x] of collOwned(c)) if (x === t) { const it = c.items.find((i) => i[0] === slug); return it && it[5] ? gbURL(it[5]) : ''; }
  return '';
}
function mhFilter(v) {
  const q = ckey(($('#mhq', v) || {}).value || ''); let shown = 0;
  let head = null, inHead = 0;
  for (const el of $$('.mhit, .mhgh', v)) {
    if (el.classList.contains('mhgh')) { if (head) head.hidden = !inHead; head = el; inHead = 0; continue; }
    const ok = (!q || el.dataset.q.includes(q)) && (MHF === 'all' || (MHF === 'own') === el.classList.contains('own'));
    el.hidden = !ok; if (ok) { shown++; inHead++; }
  }
  if (head) head.hidden = !inHead;
  const none = $('.mhnone', v); if (none) none.hidden = !!shown;
}
function mhSheet(c, it) {
  const al = collAlready(it), parts = it[3] ? it[3].split(/,\s*(?=[^#\s])/) : [];
  const meta = [it[2] ? it[2] + ' pages' : '', it[4]].filter(Boolean).join(' · ');
  let alr = '';
  if (al) {
    const have = al.list ? al.list.filter((x) => !x.miss).length : 1, tot = al.list ? al.list.length : 1, s = seriesOf(al.t.s);
    alr = '<div class="mhalr"><span class="ck">' + (al.st === 'have' ? 'Ces numéros sont déjà dans ton Drive' : al.st === 'most' ? al.n + ' numéros sur ' + al.of + ' sont déjà dans ton Drive' : have + ' numéro' + (have > 1 ? 's' : '') + ' sur ' + tot + ' déjà dans ton Drive') + ', dans une autre édition</span>' +
      '<button class="ctgo sm press" data-open="' + al.t.id + '"><span class="gi">' + BOOKI + '</span><span class="bt">' + esc(tomeName(al.t) + (s && s.title !== al.t.title && !tomeName(al.t).startsWith(s.title) ? ' · ' + s.title : '')) + '</span></button></div>';
  }
  openSheet('<div class="panel mhsh"><div class="mhshh"><div class="mhshc">' + covHTML(null, it[1]) + '</div><div class="mhsht">' + kick(esc(c.name + ' · ' + c.ed)) + '<h2>' + esc(it[1]) + '</h2>' +
    (meta ? kick(esc(meta)) : '') + '<span class="mhbuy ck">Pas encore dans ton Drive</span></div></div>' +
    (parts.length ? '<h3 class="mhsub"><i>*</i>Sommaire</h3><ul class="mhsom">' + parts.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + alr +
    '<div class="mhrow"><a class="btn soft press" href="https://comics-tracker.net/comics/' + esc(it[0]) + '" target="_blank" rel="noopener">Voir sur Comics Tracker</a></div>' +
    '<span class="ck mhwhere">Une fois acheté, range-le dans Comics › ' + esc(collFolder(c)) + ' : il s’allumera dans la collection.</span></div>');
  const img = $('.mhsh .mhshc .cov img'); if (img && it[5]) setCovImg(img, gbURL(it[5]));
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-mcol],[data-mhf],[data-mhi],[data-mkmc],.mhsh [data-open]'); if (!b) return;
  const d = b.dataset;
  if (b.closest('.mhsh') && d.open) { closeSheet(true); return; } // le lecteur s'ouvre, la fiche se ferme
  if (d.mcol) { go({ v: 'coll', mc: d.mcol, from: 'Comics' }); return; }
  if (d.mhf) { MHF = d.mhf; const v = $('#v-coll'); for (const x of $$('[data-mhf]', v)) x.setAttribute('aria-pressed', String(x === b)); paintSegs(v); mhFilter(v); return; }
  if (d.mkmc) {
    const c = CT_COLLS.find((x) => x.k === d.mkmc); if (!c) return;
    const ok = await confirmBox('Créer « ' + c.name + ' » ?', 'SuGoy crée le dossier Comics › ' + collFolder(c) + ' dans ton Google Drive. Ranges-y tes albums ' + c.name + ' : chacun s’allume dans la collection.', 'Créer');
    if (ok) { const res = await doMk({ pub: c.pub, col: c.folder }); if (res && VIEW === 'coll' && route().mc) renderMColl(route()); }
    return;
  }
  if (d.mhi && !d.open) { const c = CT_COLLS.find((x) => x.k === route().mc), it = c && c.items.find((x) => x[0] === d.mhi); if (it) mhSheet(c, it); }
});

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
    if (VIEW === 'lib') renderLib(route()); else if (VIEW === 'coll') (route().mc ? renderMColl : renderColl)(route());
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

/* ---------- Guides de lecture façon Comics Tracker : tout en cadres, dans l'ordre, flèches en serpent ---------- */
const nrmT = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/\(\d{4}\)/g, ' ').replace(/[^a-z0-9#°.]+/g, ' ').replace(/\s+/g, ' ').trim();
const serClean = (x) => nrmT(x).replace(/\b(par|by)\b.*$/, '').replace(/[#°.]/g, ' ').replace(/\b(the|le|la|les)\b/g, ' ').replace(/\s+/g, ' ').trim();
// « Civil War Vol. 1 - Guerre civile » → { ser: 'civil war', kind: 'v', num: '1' } ; « King in Black #01 » → kind 'i'
function parseRef(txt) {
  const t = String(txt || '').replace(/\u2060/g, '');
  const m = t.match(/^(.*?)(?:\b(tome|vol\.?|volume|t)\s*\.?\s*|\b(n°|no\.?|n)\s*|(#)\s*)0*(\d+(?:\.\d+)?)(?![\d])/i);
  if (!m) { const e = t.match(/^(.*?\S)\s+0*(\d{1,3})(?:\s*v\d+)?$/); if (e && serClean(e[1])) return { ser: serClean(e[1]), kind: 'i', num: String(+e[2]) }; return { ser: serClean(t), kind: '', num: '' }; }
  return { ser: serClean(m[1]), kind: m[2] ? 'v' : m[3] ? 'n' : 'i', num: String(+m[5]) };
}
/* Un seul Secret Wars : celui de Hickman. Les autres dossiers du même event (épisodes à l'unité, magazines) ne s'affichent plus
   dans les listes ; leurs fichiers restent dans le Drive, servent aux guides, et s'ouvrent depuis « Histoire complète ». */
const EV_KEEP = [{ key: 'secretwars', re: /^secret wars\b/i, keep: /hickman/i, all: /^secret wars?(\s*\((2015|magazine)\))?(\s*[-–].*)?$/i }];
const _partAll = partSeries;
let EVK = { k: null };
function evKeep() {
  if (EVK.k === LIBSIG) return EVK;
  const hide = new Map(), go1 = new Map(), list = LIB ? _partAll('comics') : [];
  for (const e of EV_KEEP) {
    const vs = list.filter((s) => e.all.test(s.title.trim())), k = vs.find((s) => e.keep.test(s.title)); if (!k) continue;
    go1.set(k.id, e.key); for (const s of vs) if (s !== k) hide.set(s.id, e.key);
  }
  return (EVK = { k: LIBSIG, hide, go1 });
}
partSeries = function (p) { const l = _partAll(p); if (p !== 'comics' || !LIB) return l; const h = evKeep().hide; return h.size ? l.filter((s) => !h.has(s.id)) : l; };
const evOthers = (key) => (LIB ? _partAll('comics').filter((s) => evKeep().hide.get(s.id) === key) : []);
const _goKeep = go;
go = function (r, replace) { const k = r && r.v === 'series' && LIB && evKeep().go1.get(r.s); _goKeep(k ? { v: 'event', e: k, from: r.from || VNAME[VIEW] } : r, replace); };
let GIDX = null;
function guideIndex() {
  if (GIDX && GIDX.at === LIBSIG) return GIDX;
  const keys = new Map(), sers = new Map(), byNum = new Map(), solo = new Map();
  const add = (k, t) => { const a = keys.get(k); if (a) a.push(t); else keys.set(k, [t]); };
  for (const s of _partAll('comics')) {
    const ss = serClean(s.title.replace(/\(magazine\)/i, ''));
    if (ss) { const a = sers.get(ss); if (a) a.push(s); else sers.set(ss, [s]); }
    for (const t of s.tomes) {
      const generic = /^(n°|tome|#|hors|sp[ée]cial|annual|finale|one-?shot)/i.test(t.title);
      if (!s.mag && s.tomes.length > 1 && !generic) { const q = parseRef(t.title); if (!q.num && q.ser) { const a = solo.get(q.ser); if (a) a.push(t); else solo.set(q.ser, [t]); } } // un album sans numéro dans un dossier plus grand : « Infinity » dans la saga de Hickman
      const own = parseRef(t.title), full = generic ? parseRef(s.title.replace(/\(magazine\)/i, '') + ' ' + t.title) : own;
      for (const r of (generic ? [full] : [own])) {
        if (r.num && r.ser) {
          // « #01 » devient « N° 1 » à l'affichage : hors des magazines du kiosque, c'est bien le numéro américain
          const kind = r.kind === 'n' && !s.mag ? 'i' : r.kind;
          add(r.ser + '|' + r.kind + '|' + r.num, t); if (kind !== r.kind) add(r.ser + '|i|' + r.num, t);
          if (kind === 'i') { const k = 'i|' + r.num; if (!byNum.has(k)) byNum.set(k, []); byNum.get(k).push([r.ser, t]); }
        }
        else if (!r.num && r.ser && /\s-\s/.test(t.title)) { const k = 'i|1'; if (!byNum.has(k)) byNum.set(k, []); byNum.get(k).push([r.ser, t]); } // un one-shot : « King in Black - Marauders »
      }
    }
  }
  GIDX = { at: LIBSIG, keys, sers, byNum, solo };
  return GIDX;
}
// Les numéros d'un contenu : « Venom #13-15, Web of Venom: Funeral Pyre » → [['venom','13'],['venom','14'],…]
function issuesOf(c) {
  const out = []; let last = '', lastLab = '', pre = '';
  for (const part of String(c || '').split(',')) {
    const m = part.match(/^(.*?)#\s*(\d+(?:\.\d+)?)(?:\s*-\s*(\d+))?/);
    if (!m) { // un one-shot sans numéro : « Web of Venom: Ve'Nam, Carnage Born » → Web of Venom: Carnage Born #1
      const p = part.trim(); if (!p || /^(etc|…)/i.test(p)) continue;
      const lab = p.includes(':') ? p : pre ? pre + ': ' + p : p;
      if (p.includes(':')) pre = p.split(':')[0].trim();
      const ser = serClean(lab); if (ser) out.push([ser, '1', lab]);
      continue;
    }
    let ser = serClean(m[1]), lab = m[1].trim();
    if (/^(annual|special|finale|one shot)$/.test(ser) && last) { ser = last + ' ' + ser; lab = lastLab + ' ' + lab; } else if (ser) { last = ser; lastLab = lab; } else { ser = last; lab = lastLab; }
    const a = +m[2], z = m[3] ? +m[3] : a;
    for (let i = a; i <= Math.min(z, a + 30); i++) out.push([ser, String(i), lab + ' #' + i]);
  }
  return out;
}
// L'époque compte : « New Avengers Vol. 1 » (2005) n'est pas le « New Avengers Tome 1 » de Hickman (2013)
function yrRange(y) { const m = String(y || '').match(/(\d{4})(?:\D+(\d{4}))?/); return m ? [+m[1], +(m[2] || m[1])] : null; }
function sameEra(s, yr) { if (!yr || !s) return true; const y = seriesYear(s); return !y || (y >= yr[0] - 2 && y <= yr[1] + 2); }
// un numéro daté (« N° 15 · Mars 2013 ») se juge sur sa propre date, sinon sur celle de sa série
function tomeEra(t, yr) { if (!yr) return true; const m = String(t.sub || '').match(/\b(19|20)\d{2}\b/); if (m) { const y = +m[0]; return y >= yr[0] - 1 && y <= yr[1] + 2; } return sameEra(seriesOf(t.s), yr); }
const EXTRA_RE = /extra|hors[- ]s[ée]rie|sp[ée]cial|annual/i;
let PREFER = null; // les fichiers de l'événement affiché passent d'abord
function pickEra(arr, yr, ofT, title) {
  let ok = (arr || []).filter((x) => (ofT ? tomeEra(x, yr) : sameEra(x, yr)));
  if (ofT && PREFER) { const p = ok.filter((x) => PREFER.has(x.id)); if (p.length) ok = p; }
  if (ofT && !EXTRA_RE.test(title || '')) return ok.find((x) => !EXTRA_RE.test(x.sub || '')) || ok[0];
  return ok[0];
}
// Les noms d'events (« king in black », « absolute carnage »…) : un fichier « King in Black - Spider-Man #01 » est le « Spider-Man #1 » du guide
let EVN = null;
function evNames() {
  if (EVN && EVN.at === LIBSIG) return EVN.set;
  const set = new Set();
  const add = (x) => { const k = serClean(x); if (k && k.includes(' ')) set.add(k); };
  for (const k of Object.keys(CT_EVENT_GUIDE)) add(k);
  if (typeof MARVEL_EVENTS !== 'undefined') for (const m of MARVEL_EVENTS) add(m[0]);
  if (LIB) for (const e of buildComics().events) if (!e.virt) add(e.name);
  EVN = { at: LIBSIG, set: new Set([...set].sort((a, b) => b.length - a.length)) };
  return EVN.set;
}
const stripEvP = (x) => { for (const e of evNames()) if (x.startsWith(e + ' ')) return [e, x.slice(e.length + 1)]; return ['', x]; };
const stripEv = (x) => stripEvP(x)[1];
const sortW = (x) => x.split(' ').sort().join(' ');
function lev1(a, b) { // au plus une lettre de différence (« Hulking » pour « Hulkling »)
  if (a === b) return true; if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
const noVol = (x) => x.replace(/\b(v|vol)\s?\d+\b/g, ' ').replace(/\s+/g, ' ').trim(); // « Venom v4 » = « Venom »
function serClose(fs, ser) {
  if (fs === ser || sortW(fs) === sortW(ser)) return 2;
  if (noVol(fs) !== fs || noVol(ser) !== ser) return serClose(noVol(fs), noVol(ser));
  // « King in Black - Scream » n'est pas « Absolute Carnage: Scream » : deux préfixes d'event différents ne vont pas ensemble
  const [pa, a] = stripEvP(fs), [pb, b] = stripEvP(ser);
  if (pa && pb && pa !== pb) return 0;
  if (a === b) return 2;
  if (a.length >= 8 && b.length >= 8 && lev1(a, b)) return 1;
  return 0;
}
function matchItem(it, years) {
  const [tag, title, contents] = it, G = guideIndex(), r = parseRef(title), yr = yrRange(years);
  const range = /#\s*\d+\s*-\s*\d+/.test(title); // « Thunderbolts #1-3 » : plusieurs numéros, jamais une seule édition
  const issueLevel = (only) => {
    const iss = issuesOf(contents), list = []; let n = 0;
    for (const [ser, num, lab] of iss) {
      const exact = G.keys.get(ser + '|i|' + num) || [], pool = G.byNum.get('i|' + num) || [];
      // d'abord les mêmes séries écrites autrement (préfixe d'event, mots inversés, une lettre de travers),
      // puis seulement l'ancienne règle « finit par » — sans prendre le nom de l'event pour une de ses séries
      let near = pool.filter(([fs]) => serClose(fs, ser)).map((x) => x[1]);
      if (!near.length && !exact.length) near = pool.filter(([fs]) => fs !== ser && ((fs.endsWith(' ' + ser) && stripEv(fs) === ser) || (ser.endsWith(' ' + fs) && !evNames().has(fs) && stripEv(ser) === fs))).map((x) => x[1]);
      let cand = [...new Set(exact.concat(near))]; if (only) cand = cand.filter((x) => only.has(x.id));
      const t = pickEra(cand, yr, true); if (t) n++; list.push(t || { miss: lab });
    }
    if (!n) return null;
    const t = list.find((x) => !x.miss);
    return { t, st: n >= iss.length ? 'have' : 'part', list: n >= iss.length || iss.length <= 12 ? list : list.filter((x) => !x.miss) };
  };
  // 1. d'abord les fichiers de l'événement affiché : la même édition, puis les mêmes épisodes
  if (PREFER && !range) {
    for (const id of PREFER) { const t = TOMES.get(id); if (!t) continue; const q = parseRef(t.title); if (q.ser && q.ser === r.ser && q.num === r.num && (!r.num || q.kind === r.kind || (q.kind === 'v' && r.kind === 'v'))) return { t, st: 'have', list: [t] }; }
    const m = issueLevel(PREFER); if (m) return m;
  }
  if (range) return (PREFER && issueLevel(PREFER)) || issueLevel(null) || { st: 'none' };
  // 2. ailleurs dans ta bibliothèque : la même édition (de la même époque), la série entière, puis les épisodes
  if (r.num) {
    const t = pickEra(G.keys.get(r.ser + '|' + r.kind + '|' + r.num), yr, true, title);
    if (t) return { t, st: 'have', list: [t] };
  } else {
    const s = pickEra(G.sers.get(r.ser), yr) || (nrmT(title) === nrmT(tag) && pickEra(G.sers.get(serClean(tag)), yr));
    // tu as l'album lui-même : il passe avant les petits magazines du même nom, sauf si tu les as déjà commencés
    const al = s && s.mag && !s.tomes.some((t) => POS[t.id]) && pickEra(G.solo.get(r.ser), yr, true, title); if (al) return { t: al, st: 'have', list: [al] };
    if (s) return { s, t: nextTome(s).t, st: 'have', list: s.tomes.slice() };
  }
  return issueLevel(null) || { st: 'none' };
}
// Un cadre : la couverture (ou un cadre vide « non dispo »), le numéro, la série, le titre et le contenu
function frameCell(o) {
  const t = o.t, p = t && POS[t.id], done = p && isDone(t, p), on = !!o.on, nd = o.st === 'none';
  const attrs = nd ? 'data-ctnd="' + esc(o.title) + '"' : o.s && !t ? 'data-series="' + o.s.id + '"' : 'data-open="' + t.id + '"';
  return '<button class="snit press' + (done ? ' lu' : '') + (on ? ' on' : '') + (nd ? ' nd' : '') + (o.st === 'part' ? ' part' : '') + '" ' + attrs + (nd ? ' data-ndt="' + esc(o.ndq || o.title) + '"' : '') + '>' +
    '<span class="snc">' + (o.n ? '<b class="snn">' + String(o.n).padStart(2, '0') + '</b>' : '') + covHTML(nd ? null : t, o.title) +
    (done ? '<span class="snok">' + ICX.check + '</span>' : '') + (t && LOCAL.get(t.id) && LOCAL.get(t.id).pinned ? '<span class="sndl">' + IC.dl + '</span>' : '') + (nd ? '<span class="ndr">Non dispo</span>' : o.st === 'part' ? '<span class="ndr pt">En partie</span>' : '') + '</span>' +
    (o.tag ? '<span class="sntag">' + esc(o.tag) + '</span>' : '') + '<span class="snt">' + esc(o.title) + '</span>' +
    (o.sub ? '<span class="snsub">' + esc(o.sub) + '</span>' : '') +
    (on && p ? '<span class="ck snp">Page ' + (p.p + 1) + ' / ' + p.n + '</span>' : done ? '<span class="ck snp">Lu</span>' : '') + '</button>';
}
function snakeRows(cells, per) {
  const rows = []; for (let i = 0; i < cells.length; i += per) rows.push(cells.slice(i, i + per));
  let h = '<div class="sn" style="--per:' + per + '">';
  rows.forEach((row, r) => {
    const rtl = r % 2 === 1;
    h += '<div class="snrow' + (rtl ? ' rtl' : '') + '">';
    row.forEach((c, j) => { h += c; if (j < row.length - 1) h += '<span class="snar" aria-hidden="true">' + (rtl ? '«' : '»') + '</span>'; });
    for (let k = row.length; k < per; k++) h += (k ? '<span class="snar ghost"></span>' : '') + '<span class="snit ghost"></span>';
    h += '</div>';
    if (r < rows.length - 1) h += '<div class="sndown' + (rtl ? ' l' : ' r') + '" aria-hidden="true">⌄<br>⌄</div>';
  });
  return h + '</div>';
}
function snakeHTML(tomes, per) {
  let cur = tomes.findIndex((t) => POS[t.id] && !isDone(t, POS[t.id])); if (cur < 0) cur = tomes.findIndex((t) => !(POS[t.id] && isDone(t, POS[t.id])));
  return snakeRows(tomes.map((t, i) => frameCell({ t, n: i + 1, title: t.title, on: i === cur })), per);
}
// Les serpents sont dessinés une fois la largeur connue (le nombre de cadres par rangée en dépend)
const SNK = [];
function snakeSlot(cells) { SNK.push(cells); return '<div class="snk" data-snk="' + (SNK.length - 1) + '"></div>'; }
function fillSnakes(root) {
  const slots = $$('.snk[data-snk]', root); if (!slots.length) return;
  const W = slots[0].clientWidth || root.clientWidth || innerWidth, itemW = innerWidth >= 700 ? 132 : 96;
  const per = Math.max(3, Math.min(8, Math.floor((W + 30) / (itemW + 30))));
  for (const el of slots) { const cells = SNK[+el.dataset.snk]; if (cells) el.innerHTML = snakeRows(cells, per); }
  SNK.length = 0; hydrateCovers(root); wantNdCovers(root);
}
let snkW = innerWidth;
addEventListener('resize', () => { if (Math.abs(innerWidth - snkW) < 60) return; snkW = innerWidth; if (VIEW === 'event') renderEventView(route()); else if (VIEW === 'guide') renderGuide(route()); else if (VIEW === 'arc') renderAbsent(route()); });
// Les parties d'un guide, avec tes fichiers retrouvés, et ce qui reste de ton dossier
function guideSections(secs, own, opt) {
  PREFER = own && own.length ? new Set(own.map((t) => t.id)) : null;
  const compact = !!(opt && opt.compact);
  let h = '', n = 0, nd = 0; const used = new Set(), all = [];
  for (const [name, years, note, items] of secs) {
    const cells = [];
    for (const it of items) {
      const m = matchItem(it, years); n++;
      if (m.st === 'none' || !m.list) { nd++; const o = { st: 'none', n, tag: it[0], title: it[1], sub: it[2] }; all.push(o); cells.push(o); continue; }
      if (compact) { // un seul cadre : la couverture du premier numéro pas encore lu, « en partie » s'il en manque
        const files = m.list.filter((x) => !x.miss); files.forEach((x) => used.add(x.id));
        const rep = files.find((x) => !(POS[x.id] && isDone(x, POS[x.id]))) || files[0];
        const o = { t: rep, st: m.st === 'part' || files.length < m.list.length ? 'part' : 'have', n, tag: it[0], title: it[1], sub: it[2] };
        all.push(o); cells.push(o); continue;
      }
      m.list.forEach((x, j) => {
        const o = x.miss ? { st: 'none', n: j ? '' : n, tag: it[0], title: x.miss, sub: it[1], ndq: it[1] }
          : { t: x, st: 'have', n: j ? '' : n, tag: it[0], title: m.list.length > 1 ? x.title : it[1], sub: m.list.length > 1 ? it[1] : it[2] };
        if (!x.miss) used.add(x.id); all.push(o); cells.push(o);
      });
    }
    h += '<section class="ctsec gsect rise">' + secHead(esc(name), years ? '<span class="ck">' + esc(years) + '</span>' : '') + (note ? '<p class="gnote">' + esc(note) + '</p>' : '') + snakeSlot(cells) + '</section>';
  }
  const cur = all.find((o) => o.t && POS[o.t.id] && !isDone(o.t, POS[o.t.id])) || all.find((o) => o.t && !(POS[o.t.id] && isDone(o.t, POS[o.t.id])));
  if (cur) cur.on = true;
  for (const sec of SNK) for (let i = 0; i < sec.length; i++) if (typeof sec[i] === 'object') sec[i] = frameCell(sec[i]);
  PREFER = null;
  const rest = (own || []).filter((t) => !used.has(t.id));
  if (rest.length && !compact) h += '<section class="ctsec gsect rise">' + secHead('Aussi dans ton Drive', '<span class="ck">' + plural(rest.length, 'fichier') + ' hors du guide</span>') + snakeSlot(rest.map((t, i) => frameCell({ t, n: i + 1, title: t.title }))) + '</section>';
  return { h, n, nd, cur, rest: rest.length, nf: all.length, ndf: all.filter((o) => o.st === 'none').length, used, done: all.filter((o) => o.t && POS[o.t.id] && isDone(o.t, POS[o.t.id])).length };
}
/* Deux façons de lire un guide : exactement comme Comics Tracker (un cadre par album), ou la version complète,
   numéro par numéro, avec tous les tie-ins de l'event et les autres fichiers de ton dossier */
const GMODE = ls.get('cpc:gmode', {});
const gmodeOf = (slug) => (GMODE[slug] === 'full' ? 'full' : 'main');
function gmodeSeg(slug) {
  const m = gmodeOf(slug);
  // deux grands boutons, bien visibles : c'est le premier choix de la page
  const one = (k, l, d) => '<button class="hch press" data-gmode="' + k + '" data-g="' + esc(slug) + '" aria-pressed="' + (m === k) + '"><i></i><span><b>' + l + '</b><small>' + d + '</small></span></button>';
  return '<div class="hchoice rise" role="group" aria-label="Que veux-tu lire ?">' + one('main', 'Histoire principale', 'L’essentiel, dans l’ordre') + one('full', 'Histoire complète', 'Tout, avec les récits liés') + '</div>';
}
/* Les deux listes d'un guide, comme les boutons « Débutant » et « Complet » de Comics Tracker :
   - Histoire principale : le parcours Débutant du site (sinon le guide lui-même, ou la série de l'event seule) ;
   - Histoire complète : tout le guide, ou, quand SuGoy en a une, la version numéro par numéro avec tous les tie-ins. */
function guideModes(slug, names, evName) {
  const g = CT_GUIDES.find((x) => x[0] === slug); if (!g) return null;
  const pick = (secs) => (names ? secs.filter((x) => names.includes(x[0])) : secs);
  const guide = pick(g[2]), count = (secs) => secs.reduce((a, x) => a + x[3].length, 0);
  const deb = typeof CT_DEB !== 'undefined' && CT_DEB[slug] ? pick(CT_DEB[slug]) : [];
  const full = typeof CT_FULL !== 'undefined' && CT_FULL[slug] ? pick(CT_FULL[slug]) : [];
  if (full.length) return { main: guide, comp: full, expanded: true };
  let main = count(deb) ? deb : null;
  if (!main && evName) { // pas de parcours débutant pour cet event : sa série principale seule
    const k = serClean(evName), its = [];
    for (const x of guide) for (const it of x[3]) if (serClean(it[0]) === k || serClean(it[1]) === k) its.push([x, it]);
    if (its.length && its.length < count(guide)) main = [[its[0][0][0], its[0][0][1], '', its.map((y) => y[1])]];
  }
  return main ? { main, comp: guide, expanded: false } : { single: guide };
}
// Un event sans guide : sa série principale (« Spider-Geddon #0-5 », les magazines hors tie-ins) face à tout ton dossier
function ownSplit(ev) {
  const s = ev.versions.find((x) => !x.mag) || ev.versions[0], ps = phasesOf(s), all = ps.flatMap((p) => p.rows), k = serClean(ev.name);
  if (s.virt) { // un event réuni depuis tes magazines : l'histoire elle-même, face à tout (prélude, tie-ins, albums)
    const own = ps.filter((p) => p.title === PHASE_NAMES['événement']).flatMap((p) => p.rows);
    return own.length && own.length < all.length ? { s, keep: new Set(own.map((x) => (x.t ? x.t.id : x.note))), others: [] } : null;
  }
  const tie = new Set(ps.filter((p) => p.title === 'Tie-ins').flatMap((p) => p.rows.map((x) => (x.t ? x.t.id : x.note))));
  const main = all.filter((x) => (tie.size ? !tie.has(x.t ? x.t.id : x.note) : serClean(x.t ? x.t.title : x.note.title).startsWith(k))), others = ev.versions.filter((x) => x !== s);
  return main.length >= 2 && main.length < all.length + others.length ? { s, keep: new Set(main.map((x) => (x.t ? x.t.id : x.note))), others } : null;
}
// Tous les fichiers d'un event, ses différentes versions réunies (les éditions d'un run d'abord, puis les épisodes, puis les magazines)
function eventFiles(ev) {
  const vs = ev.versions.slice().sort((a, b) => (!!runFor(b) - !!runFor(a)) || (!!a.mag - !!b.mag)), seen = new Set(), out = [];
  for (const v of vs) for (const t of v.tomes) if (!seen.has(t.id)) { seen.add(t.id); out.push(t); }
  return out;
}
function guideCredit(slug, title) {
  return '<a class="gcred rise" href="' + esc((typeof CT_URL !== 'undefined' && CT_URL[slug]) || 'https://comics-tracker.net/guide/' + slug) + '" target="_blank" rel="noopener">Ordre de lecture : ' + esc(title) + ' · <b>Comics Tracker</b> ↗</a>';
}
const _renderEventView = renderEventView;
renderEventView = function (r) {
  const v = $('#v-event'), cx = buildComics(), ev = cx.evByKey.get(r.e);
  if (!ev) { go({ v: 'home' }, true); return; }
  const s = evVersion(ev), vi = ev.versions.indexOf(s), info = EVENT_INFO[ev.name] || {}, n = nextTome(s), st = seriesStats(s);
  const gm = CT_EVENT_GUIDE[ev.name], g = gm && CT_GUIDES.find((x) => x[0] === gm[0]);
  let gmo = g ? guideModes(g[0], gm[1], ev.name) : null;
  // un guide à une seule liste, mais un dossier déjà rangé avec ses tie-ins (Dark Reign en magazine) : c'est ton dossier qui fait foi
  const ownFirst = !!(gmo && gmo.single && phasesOf(s).some((p) => p.title === 'Tie-ins')), mine = !!s.virt, split = !g || ownFirst || mine ? ownSplit(ev) : null;
  if (split || mine) gmo = null; // tes magazines d'abord ; le guide reste à un toucher
  const gkey = split ? 'ev:' + ev.key : g ? g[0] : '';
  const two = !!split || !!(gmo && !gmo.single), mode = two ? gmodeOf(gkey) : 'main';
  const run = two || mine ? null : runFor(s), expanded = two && mode === 'full' && !!gmo && gmo.expanded;
  const secs = run ? runSecs(run) : g && !split && !mine ? (two ? (mode === 'full' ? gmo.comp : gmo.main) : gmo.single) : null;
  let body = '', nd = 0, total = s.tomes.length, have = s.tomes.length, gcur = null, lus = st.done;
  SNK.length = 0;
  if (run) {
    const res = guideSections(secs, s.tomes); body = res.h; nd = res.nd; total = res.n;
    body += '<div class="gfootrow rise">' + (g ? '<button class="ctlink press" data-guide="' + esc(g[0]) + '">Le guide de l’event · ' + esc(g[1]) + ' ›</button>' : '') + runCredit(run) + '</div>';
  } else if (secs) {
    const res = guideSections(secs, two ? eventFiles(ev) : s.tomes, { compact: !expanded }); body = res.h; gcur = res.cur; lus = res.done;
    if (expanded) { nd = res.ndf; total = res.nf; } else { nd = res.nd; total = res.n; }
    have = total - nd;
    body += '<div class="gfootrow rise">' + (two && mode === 'main' && gmo.expanded && res.rest ? '<button class="ctlink press" data-gmode="full" data-g="' + esc(g[0]) + '">' + res.rest + (res.rest > 1 ? ' autres numéros' : ' autre numéro') + ' de ton dossier · Histoire complète ›</button>' : '') +
      (gm[1] ? '<button class="ctlink press" data-guide="' + esc(g[0]) + '">Tout le guide · ' + esc(g[1]) + ' ›</button>' : '') + guideCredit(g[0], g[1]) + '</div>';
    const oth = mode === 'full' ? evOthers(ev.key).concat(ev.versions.filter((x) => x.mag && !x.tomes.some((t) => res.used.has(t.id)))) : [];
    if (oth.length) body += '<div class="gfootrow rise"><span class="ck">Aussi dans ton Drive</span>' + oth.map((x) => '<button class="ctlink press" data-series="' + x.id + '">' + (x.mag ? 'Les magazines' : 'Les épisodes à l’unité') + ' · ' + x.tomes.length + ' ›</button>').join('') + '</div>';
  } else {
    // pas de guide : les parties de ton dossier, avec les numéros manquants (notes .txt) en cadres « non dispo »
    let k = 0;
    let ps = phasesOf(split ? split.s : s); const merged = [];
    if (split && mode === 'main') ps = [{ title: 'Histoire principale', rows: ps.flatMap((p) => p.rows).filter((x) => split.keep.has(x.t ? x.t.id : x.note)) }];
    if (split && mode === 'full') ps = ps.concat(split.others.map((o) => ({ title: o.mag ? 'En magazine' : o.title, rows: phasesOf(o).flatMap((p) => p.rows) })));
    for (const p of ps) { const last = merged[merged.length - 1]; if (last && last.title === p.title) last.rows.push(...p.rows); else merged.push({ title: p.title, rows: p.rows.slice() }); }
    const cells0 = [];
    for (const p of merged) {
      const cells = p.rows.map((x) => { k++; if (x.note) { nd++; return { st: 'none', n: k, title: x.note.title, sub: x.sub || '' }; } return { t: x.t, st: 'have', n: k, title: x.t.title, sub: x.sub || '' }; });
      cells0.push(...cells);
      body += '<section class="ctsec gsect rise">' + secHead(esc(merged.length > 1 ? p.title : 'Ordre de lecture'), '<span class="ck">' + plural(cells.length, 'numéro') + '</span>') + snakeSlot(cells) + '</section>';
    }
    if ((split || mine) && g) body += '<div class="gfootrow rise"><button class="ctlink press" data-guide="' + esc(g[0]) + '">Le guide · ' + esc(g[1]) + ' ›</button></div>';
    total = k; if (split || mine) have = k - nd;
    const cur = cells0.find((o) => o.t && POS[o.t.id] && !isDone(o.t, POS[o.t.id])) || cells0.find((o) => o.t && !(POS[o.t.id] && isDone(o.t, POS[o.t.id])));
    if (cur) cur.on = true; if (split || mine) gcur = cur;
    for (const sec of SNK) for (let i = 0; i < sec.length; i++) if (typeof sec[i] === 'object') sec[i] = frameCell(sec[i]);
  }
  const links = eventLinks(ev);
  const linkCards = (arr, kind) => arr.map((x) => x.ev ? '<button class="ctcard press" data-event="' + esc(x.ev.key) + '">' + covHTML(coverTome(x.ev.versions[0]), x.ev.name) + '<span class="t">' + esc(x.ev.name) + '</span><span class="s">' + esc(kind + (x.ev.year ? ' · ' + x.ev.year : '')) + '</span></button>'
    : '<button class="ctcard press" data-series="' + x.s.id + '">' + covHTML(coverTome(x.s), x.s.title) + '<span class="t">' + esc(x.s.title) + '</span><span class="s">' + esc(kind) + '</span></button>').join('');
  if (links.before.length || links.after.length) body += '<section class="ctsec rise">' + secHead('Avant et après', '') + '<div class="ctrow">' + linkCards(links.before, 'À lire avant') + linkCards(links.after, 'Ensuite') + '</div></section>';
  if (ev.heroes.length) body += '<section class="ctsec rise">' + secHead('Les héros de l’événement', '') + '<div class="prow">' + ev.heroes.map((x) => { const hh = cx.heroes.find((y) => y.name === x); return '<button class="pitem press" data-hero="' + esc(x) + '">' + (hh ? avatarHTML(hh) : '<span class="av" style="background:' + heroGrad(x, 150) + '"></span>') + '<span>' + esc(x) + '</span></button>'; }).join('') + '</div></section>';
  const kickTxt = ['Événement', ev.pub !== 'Marvel' ? PUB_LABEL[ev.pub] || ev.pub : 'Marvel', ev.year].filter(Boolean).join(' · ');
  const seg = ev.versions.length > 1 && !two ? '<div class="seg ut evseg" role="group" aria-label="Version"><span class="thumb"></span>' + ev.versions.map((x, i) => '<button data-evver="' + x.id + '" data-ev="' + ev.key + '" aria-pressed="' + (i === vi) + '">' + esc(ev.labels[i].replace(' · ' + x.title, '').replace('Magazines Panini', 'Magazines')) + '</button>').join('') + '</div>' : '';
  const stats = '<div class="evst"><span><b>' + total + '</b>' + kick(run ? 'dans le run' : secs ? (expanded ? 'numéro' : 'album') + (total > 1 ? 's' : '') : total > 1 ? 'numéros' : 'numéro') + '</span><span><b>' + have + '</b>' + kick('dans ton Drive') + '</span>' +
    (nd ? '<span><b class="on">' + nd + '</b>' + kick('non dispo') + '</span>' : '<span><b>' + lus + '</b>' + kick(lus > 1 ? 'lus' : 'lu') + '</span>') + '</div>';
  // avec les deux choix, le bouton reprend là où tu en es dans la liste affichée
  const ct = (two || mine) && gcur && gcur.t, cs = mine ? s : ct ? seriesOf(ct.s) || s : s;
  const goTxt = ct ? (POS[ct.id] && !isDone(ct, POS[ct.id]) ? 'Reprendre · ' : Object.keys(POS).some((id) => eventFiles(ev).some((t) => t.id === id)) ? 'Lire la suite · ' : 'Commencer · ') + tomeName(ct) : goLabel(n, n.t, ev.name);
  const acts = '<div class="ctacts"><button class="ctgo press" data-open="' + (ct ? ct.id : n.t.id) + '"' + (!ct && n.done ? ' data-at="start"' : '') + '><span class="gi">' + BOOKI + '</span><span class="bt">' + esc(goTxt) + '</span></button>' +
    '<button class="ctsq press" data-dlall="' + cs.id + '" aria-label="Tout télécharger sur cet appareil" title="Tout télécharger">' + IC.dl + '</button></div>';
  const hero = evHead(ev.year, kick(esc(kickTxt + (run ? ' · Run : ' + run[1] : ''))) + '<h1 class="pt evt">' + esc(ev.name) + '</h1>' + (info.alt ? '<p class="evalt">' + esc(info.alt) + '</p>' : '') + (info.by ? kick('<b>' + esc(info.by) + '</b>') : ''), stats + acts) + seg + (two ? gmodeSeg(gkey) : '');
  v.className = v.className.replace(/\bctev\b/, '') + ' ctev';
  v.innerHTML = navbar({ back: r.from || 'Comics', title: ev.name }) + '<div class="page ctpage">' + bgCover(coverTome(s), ev.name, 'bn tp') + hero + body + '</div>';
  hydrateCovers(v); paintSegs(v); fillSnakes(v);
};

// L'en-tête de la maquette « Secret Wars » : à gauche l'étiquette, le titre et l'auteur ; à droite les chiffres et les boutons ; l'année en filigrane
function evHead(year, leftHTML, rightHTML) {
  return '<div class="evh2 rise">' + (year ? '<span class="evwm" aria-hidden="true">' + esc(String(year)) + '</span>' : '') + '<div class="evl">' + leftHTML + '</div><div class="evr">' + rightHTML + '</div></div>';
}

/* ---------- Runs de Comics Tracker : une série ou une version d'événement qui suit un auteur ---------- */
// « Secret Wars (2015) - Avengers par Hickman » → run « Avengers par Jonathan Hickman » ; « Venom (Cates) » → « Venom par Donny Cates »
const runParts = (title) => { const m = String(title).match(/^(.*?)\s+par\s+(.+)$/i); return m ? [serClean(m[1]), nrmT(m[2])] : [serClean(title), '']; };
const RUNFOR = new Map();
function runFor(s) {
  if (!s || typeof CT_RUNS === 'undefined') return null;
  const key = s.id + '|' + LIBSIG; if (RUNFOR.has(key)) return RUNFOR.get(key);
  let t = s.title.trim(), ser = '', au = '';
  const seg = t.split(/\s+-\s+/).reverse().find((x) => /\spar\s/i.test(x));
  if (seg) { [ser, au] = runParts(seg); }
  else { const m = t.match(/^(.*?)\s*\(([^)]*[a-z][^)]*)\)\s*$/i); if (m && !/\d{4}/.test(m[2]) && !/magazine/i.test(m[2])) { ser = serClean(m[1]); au = nrmT(m[2]); } else ser = serClean(t.replace(/\(.*?\)/g, '')); }
  let cands = CT_RUNS.filter((r) => runParts(r[1])[0] === ser);
  if (au) { const words = au.split(' ').filter((w) => w.length > 2); cands = cands.filter((r) => { const ra = runParts(r[1])[1]; return words.some((w) => ra.includes(w)); }); }
  let best = null;
  if (cands.length === 1 && au) best = cands[0];
  else if (cands.length) {
    // sans nom d'auteur : le run dont le plus d'éditions sont dans ce dossier, s'il n'y a pas d'égalité
    PREFER = new Set(s.tomes.map((x) => x.id));
    const sc = cands.map((r) => { let n = 0; for (const [, items] of r[3]) for (const it of items) { const m = matchItem(['', it, ''], ''); if (m.st !== 'none' && m.t && PREFER.has(m.t.id)) n++; } return [n, r]; }).sort((a, b) => b[0] - a[0]);
    PREFER = null;
    if (sc[0][0] >= Math.max(2, Math.ceil(s.tomes.length / 2)) && (!sc[1] || sc[1][0] < sc[0][0])) best = sc[0][1];
  }
  RUNFOR.set(key, best);
  return best;
}
// Les runs ne donnent que le titre des tomes : on reprend leur contenu (les numéros) dans les guides quand il y est
let CONTENTS = null;
function contentsOf(title) {
  if (!CONTENTS) { CONTENTS = new Map(); for (const g of CT_GUIDES) for (const sec of g[2]) for (const [, t, c] of sec[3]) { if (!c) continue; const k = nrmT(t), a = CONTENTS.get(k); if (!a || !a.includes(c)) CONTENTS.set(k, a ? a + ', ' + c : c); } }
  return CONTENTS.get(nrmT(title)) || '';
}
const runSecs = (run) => run[3].map(([name, items]) => [name || 'Ordre de lecture', '', '', items.map((it) => ['', it, contentsOf(it)])]);
function runCredit(run) {
  return '<a class="gcred rise" href="https://comics-tracker.net/run/' + esc(run[0]) + '" target="_blank" rel="noopener">Ordre de lecture : ' + esc(run[1]) + ' · <b>Comics Tracker</b> ↗</a>';
}

/* ---------- Les couvertures des albums « non dispo », trouvées dans Google Books ---------- */
const NDQ = []; let ndBusy = 0, ndIO = null, ndPause = 0;
// Google Books limite le nombre de questions par minute : une à la fois, espacées, et on patiente s'il dit « trop »
function ndCover(title) {
  return cached('ndc2:' + norm(title), 30 * 864e5, async () => {
    const want = volNum(title), base = baseTitle(title.replace(/\s*\(\d{4}\)\s*/, ' ')).replace(/[:–—]+\s*$/, '').trim();
    const score = (v) => { const full = v.title + (v.subtitle ? ' ' + v.subtitle : ''); const nb = norm(baseTitle(v.title)), wb = norm(base); if (!gbCover(v)) return -1; let sc = 0; if (nb === wb) sc += 3; else if (nb.includes(wb) || wb.includes(nb)) sc += 1.5; else return -1; const n = volNum(full); if (want < 999) { if (n === want) sc += 3; else if (n < 999) return -1; } return sc; };
    const vols = await gbFetch('intitle:"' + base + '"' + (want < 999 ? ' ' + want : ''), 20); // une erreur (429…) n'est pas gardée : on réessaiera
    const best = vols.map((v) => [score(v), v]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0])[0];
    return best ? gbCover(best[1]) : '';
  });
}
function pumpNd() {
  if (ndBusy || !NDQ.length) return;
  if (Date.now() < ndPause) { setTimeout(pumpNd, ndPause - Date.now() + 50); return; }
  const el = NDQ.shift(); if (!el.isConnected) { pumpNd(); return; }
  ndBusy = 1;
  ndCover(el.dataset.ndt).then((u) => { if (u) { const img = $('.cov img', el); if (img) { setCovImg(img, u); el.classList.add('hascov'); } } })
    .catch((e) => { if (/429|403/.test(String(e && e.message))) { ndPause = Date.now() + 90000; NDQ.unshift(el); } })
    .finally(() => { ndBusy = 0; setTimeout(pumpNd, 900); });
}
function wantNdCovers(root) {
  if (!navigator.onLine) return;
  const els = $$('[data-ndt]:not(.hascov)', root); if (!els.length) return;
  if (!ndIO) ndIO = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { ndIO.unobserve(e.target); NDQ.push(e.target); pumpNd(); } }, { rootMargin: '400px 200px' });
  for (const el of els) ndIO.observe(el);
}

/* Un événement absent de ton Drive, depuis la chronologie : son guide quand il existe, tout en cadres « non dispo » */
const _renderAbsent = renderAbsent;
renderAbsent = function (r) {
  const gm = CT_EVENT_GUIDE[r.n], g = gm && CT_GUIDES.find((x) => x[0] === gm[0]);
  if (!g) { _renderAbsent(r); return; }
  const v = $('#v-arc'), secs = g[2].filter((x) => !gm[1] || gm[1].includes(x[0]));
  SNK.length = 0;
  const res = guideSections(secs, []);
  const m = (typeof MARVEL_EVENTS !== 'undefined' && MARVEL_EVENTS.find((x) => x[0] === r.n)) || [r.n, ''];
  v.innerHTML = navbar({ back: 'Chronologie', title: r.n }) + '<div class="page ctpage">' + evHead(m[1], kick(esc(['Événement', m[1], m[3]].filter(Boolean).join(' · '))) + '<h1 class="pt evt">' + esc(r.n) + '</h1>',
    '<div class="evst"><span><b>' + res.n + '</b>' + kick('dans le guide') + '</span><span><b>' + (res.n - res.nd) + '</b>' + kick('dans ton Drive') + '</span><span><b class="on">' + res.nd + '</b>' + kick('non dispo') + '</span></div>') +
    res.h + '<div class="gfootrow rise">' + (gm[1] ? '<button class="ctlink press" data-guide="' + esc(g[0]) + '">Tout le guide · ' + esc(g[1]) + ' ›</button>' : '') + guideCredit(g[0], g[1]) + '</div></div>';
  hydrateCovers(v); fillSnakes(v);
};

/* Un guide entier (comme une page de Comics Tracker) */
VIEWS.push('guide'); LEVEL.guide = 1.6; VNAME.guide = 'Guide';
(function () { const v = $('#v-guide'); if (v) v.addEventListener('scroll', () => { const on = v.scrollTop > 34; if (on !== v.classList.contains('scrolled')) v.classList.toggle('scrolled', on); }, { passive: true }); })();
function renderGuide(r) {
  const v = $('#v-guide'), g = CT_GUIDES.find((x) => x[0] === r.g); if (!g) { go({ v: 'home' }, true); return; }
  SNK.length = 0;
  const gmo = guideModes(g[0]), two = !gmo.single, mode = two ? gmodeOf(g[0]) : 'main', expanded = two && mode === 'full' && gmo.expanded;
  const res = guideSections(two ? (mode === 'full' ? gmo.comp : gmo.main) : gmo.single, [], { compact: !expanded }), cur = res.cur && res.cur.t;
  const yrs = g[2].map((x) => x[1]).filter(Boolean), span = yrs.length ? yrs[0].split('–')[0] + '–' + (yrs[yrs.length - 1].split('–')[1] || yrs[yrs.length - 1]) : '';
  v.innerHTML = navbar({ back: r.from || 'Comics', title: g[1] }) + '<div class="page ctpage">' + (cur ? bgCover(cur, g[1], 'bn tp') : '') +
    evHead((span.match(/\d{4}/) || [''])[0], kick(esc(['Guide de lecture', span].filter(Boolean).join(' · '))) + '<h1 class="pt evt">' + esc(g[1]) + '</h1>',
      '<div class="evst"><span><b>' + (expanded ? res.nf : res.n) + '</b>' + kick(expanded ? 'numéros' : 'albums') + '</span><span><b>' + (expanded ? res.nf - res.ndf : res.n - res.nd) + '</b>' + kick('dans ton Drive') + '</span><span><b class="on">' + (expanded ? res.ndf : res.nd) + '</b>' + kick('non dispo') + '</span></div>' +
      (cur ? '<div class="ctacts"><button class="ctgo press" data-open="' + cur.id + '"><span class="gi">' + BOOKI + '</span><span class="bt">' + (POS[cur.id] ? 'Reprendre · ' : 'Lire · ') + esc(tomeName(cur)) + '</span></button></div>' : '')) + (two ? gmodeSeg(g[0]) : '') +
    res.h + '<div class="gfootrow rise">' + guideCredit(g[0], g[1]) + '</div></div>';
  hydrateCovers(v); fillSnakes(v); paintSegs(v);
}
function runTiles(list) {
  const seen = new Set(), tiles = [];
  for (const s of list) {
    const run = runFor(s); if (!run || seen.has(run[0])) continue; seen.add(run[0]);
    const n = run[3].reduce((a, x) => a + x[1].length, 0), ev = s.event ? eventOfSeries(s) : null;
    const attrs = ev ? 'data-event="' + esc(ev.key) + '" data-evpick="' + s.id + '"' : 'data-series="' + s.id + '"';
    tiles.push('<button class="coltile press" ' + attrs + '>' + bgCover(coverTome(s), s.title, 'tl') + '<span class="ctn2"><b>' + esc(run[1]) + '</b><span class="ctchip">' + n + ' tomes</span></span><span class="voir">' + plural(s.tomes.length, 'fichier') + ' dans ton Drive · Voir ›</span></button>');
  }
  return tiles.length ? '<section class="ctsec rise">' + secHead('Tes runs', '<span class="ck">Comics Tracker</span>') + '<div class="coltiles">' + tiles.join('') + '</div></section>' : '';
}
function guideTiles() {
  return CT_GUIDES.map(([slug, title, secs]) => {
    SNK.length = 0; let n = 0, have = 0, cov = null;
    for (const sec of secs) for (const it of sec[3]) { n++; const m = matchItem(it, sec[1]); if (m.st !== 'none') { have++; if (!cov && m.t) cov = m.t; } }
    const yrs = secs.map((x) => x[1]).filter(Boolean);
    return '<button class="coltile press" data-guide="' + esc(slug) + '">' + (cov ? bgCover(cov, title, 'tl') : '') +
      '<span class="ctn2"><b>' + esc(title) + '</b><span class="ctchip">' + esc(yrs.length ? yrs[0].split('–')[0] + ' – ' + (yrs[yrs.length - 1].split('–')[1] || yrs[yrs.length - 1]) : '') + '</span></span>' +
      '<span class="voir">' + have + ' sur ' + n + ' dans ton Drive · Voir ›</span></button>';
  }).join('');
}

/* ---------- Série, comme la maquette : grande couverture et compteur à gauche, titre et boutons à droite,
   puis les tomes en couvertures (manga, livres) ou en cadres dans l'ordre de lecture (comics) ---------- */
const _renderSeries = renderSeries;
renderSeries = function (sid) {
  const s = seriesOf(sid); if (!s) { go({ v: 'home' }, true); return; }
  const v = $('#v-series'); v.classList.add('ctser');
  if (s.audio) { // un livre audio garde sa liste de chapitres
    _renderSeries(sid);
    const page = $('.page', v); if (page && !$('.ctbg.bn', page)) { page.insertAdjacentHTML('afterbegin', bgCover(coverTome(s), s.title, 'bn tp')); hydrateCovers(page); }
    return;
  }
  const type = seriesType(sid), st = seriesStats(s), m = MATCH[sid], n = nextTome(s);
  const kind = s.event ? 'Événement' : s.mag ? 'Magazine' : m && m.kind && type === 'manga' ? m.kind : typeLabel(type);
  const k1 = [kind, !s.mag && m && m.who, type === 'comics' ? yearsLabel(s) : m && m.year ? String(m.year) : ''].filter(Boolean).join(' · ');
  const path = String(s.path || '').split('›').map((x) => x.trim()).filter(Boolean).join(' / ');
  const k2 = [plural(st.n, unitOf(s) || 'tome'), 'Dans ton Drive', path].filter(Boolean).join(' · ');
  const curTxt = n.done ? 'Tout est lu' : esc(n.t.title) + '<br>' + (n.p ? 'en cours' : 'à lire');
  const done = st.n ? Math.round(100 * st.done / st.n) : 0;
  const left = '<div class="shl"><button class="shcov press" data-open="' + n.t.id + '"' + (n.done ? ' data-at="start"' : '') + ' aria-label="' + esc(goLabel(n, n.t, s.title)) + '">' + covHTML(coverTome(s), s.title) + '</button>' +
    '<div class="shstat"><span class="shn"><b>' + st.done + '</b><span class="ck">/ ' + st.n + ' lu' + (st.done > 1 ? 's' : '') + '</span></span><span class="ck shc">' + curTxt + '</span></div></div>';
  const right = '<div class="shr">' + kick(esc(k1)) + '<h1 class="sht">' + esc(s.title) + '</h1>' + kick(esc(k2)) +
    '<span class="ck shlus">' + st.done + ' sur ' + st.n + ' lu' + (st.done > 1 ? 's' : '') + '</span><span class="ctbar2 shbar"><i style="width:' + Math.max(done ? 2 : 0, done) + '%"></i></span>' +
    '<div class="shacts" id="shActions">' + ctActions(s) + '</div>' + seriesLinks(s) +
    (type === 'livre' ? '' : '<button class="ck shmove press" data-act="type">Ranger dans… · ' + esc(PART_LABEL[type] || '') + '</button>') +
    '<div id="tomeList" class="shtomes"></div></div>';
  v.innerHTML = navbar({ back: route().from || 'Bibliothèque', title: s.title }) + '<div class="page ctpage">' + bgCover(coverTome(s), s.title, 'bn tp') + '<div class="sh rise">' + left + right + '</div></div>';
  const box = $('#tomeList', v);
  const run = type === 'comics' ? runFor(s) : null;
  if (run) {
    SNK.length = 0;
    const res = guideSections(runSecs(run), s.tomes);
    box.innerHTML = res.h + '<div class="gfootrow">' + runCredit(run) + '</div>'; box.classList.add('ctframes');
  } else if (type === 'comics' && s.tomes.length) {
    SNK.length = 0; let k = 0; const all = [];
    const ps = phasesOf(s), merged = [];
    for (const p of ps) { const last = merged[merged.length - 1]; if (last && last.title === p.title) last.rows.push(...p.rows); else merged.push({ title: p.title, rows: p.rows.slice() }); }
    let h = '';
    for (const p of merged) {
      const cells = p.rows.map((x) => { k++; const o = x.note ? { st: 'none', n: k, title: x.note.title, sub: x.sub || '' } : { t: x.t, st: 'have', n: k, title: x.t.title, sub: x.sub || '' }; all.push(o); return o; });
      h += '<section class="ctsec gsect">' + secHead(esc(merged.length > 1 ? p.title : 'Ordre de lecture'), '<span class="ck">' + (merged.length > 1 ? plural(cells.length, unitOf(s) || 'tome') : 'Suis les flèches') + '</span>') + snakeSlot(cells) + '</section>';
    }
    const cur = all.find((o) => o.t && POS[o.t.id] && !isDone(o.t, POS[o.t.id])) || all.find((o) => o.t && !(POS[o.t.id] && isDone(o.t, POS[o.t.id])));
    if (cur) cur.on = true;
    for (const sec of SNK) for (let i = 0; i < sec.length; i++) if (typeof sec[i] === 'object') sec[i] = frameCell(sec[i]);
    box.innerHTML = h; box.classList.add('ctframes');
  } else {
    box.innerHTML = '<section class="ctsec">' + secHead(type === 'livre' ? 'Le livre' : 'Les tomes', '<span class="ck">' + plural(st.n, unitOf(s) || 'tome') + ' · dans ton Drive</span>') +
      '<div class="tgrid">' + s.tomes.map(tcellHTML).join('') + '</div></section>';
  }
  hydrateCovers(v); fillSnakes(box);
};
// Les boutons de la maquette : « Reprendre · Tome 5 », télécharger la série (carré), le sens de lecture
function ctActions(s) {
  const st = seriesStats(s), missing = st.n - st.pinned, n = nextTome(s), rtl = seriesRtl(s.id), type = seriesType(s.id);
  const main = '<button class="ctgo press" data-open="' + n.t.id + '"' + (n.done ? ' data-at="start"' : '') + '><span class="gi">' + BOOKI + '</span><span class="bt">' + esc(goLabel(n, n.t, s.title)) + '</span></button>';
  let dl;
  if (dlAll === s.id) {
    const got = s.tomes.filter((t) => LOCAL.has(t.id) && LOCAL.get(t.id).pinned).length, c = [...DL.values()][0], p = (got + (c ? c.pct : 0)) / s.tomes.length;
    dl = '<button class="ctsq run press" data-act="stopall" aria-label="Arrêter le téléchargement · ' + Math.round(p * 100) + ' %" title="Arrêter · ' + Math.round(p * 100) + ' %">' + I.ring(p) + '</button>';
  } else if (missing) dl = '<button class="ctsq press" data-dlall="' + s.id + '" aria-label="Télécharger ' + (st.pinned ? 'le reste de la série' : 'toute la série') + '" title="Télécharger sur cet appareil">' + IC.dl + '</button>';
  else dl = '<button class="ctsq on" aria-label="Toute la série est sur cet appareil" title="Sur cet appareil">' + I.ok + '</button>';
  const dir = type === 'livre' ? '' : '<button class="ctout press" data-act="dir" aria-label="Sens de lecture : ' + (rtl ? 'manga, de droite à gauche' : 'BD, de gauche à droite') + '">' + (rtl ? '← Sens manga' : 'Sens BD') + '</button>';
  return main + dl + dir;
}
// Un tome : sa couverture, coché s'il est lu, cerclé s'il est en cours ; le petit bouton pour le garder sur l'appareil
function tcellHTML(t) {
  const p = POS[t.id], m = LOCAL.get(t.id), d = DL.get(t.id), done = !!(p && isDone(t, p)), on = !!(p && !done);
  const lab = done ? 'Lu' : on ? 'P. ' + (p.p + 1) + ' / ' + p.n : esc(t.title);
  let dl;
  if (d) dl = '<button class="tdl on" data-cancel="' + t.id + '" aria-label="Annuler le téléchargement">' + I.ring(d.pct) + '</button>';
  else if (m && m.pinned) dl = armed === t.id ? '<button class="tdl armed" data-unpin="' + t.id + '">Retirer ?</button>' : '<button class="tdl ok" data-unpin="' + t.id + '" aria-label="Sur cet appareil. Toucher pour le retirer">' + I.ok + '</button>';
  else dl = '<button class="tdl" data-dl="' + t.id + '" aria-label="Télécharger « ' + esc(t.title) + ' » sur cet appareil">' + I.down + '</button>';
  return '<div class="tcell' + (done ? ' lu' : '') + (on ? ' on' : '') + '" data-cell="' + t.id + '"><span class="tcw"><button class="tcov press" data-open="' + t.id + '" aria-label="' + esc(t.title) + '">' + covHTML(t, t.title) +
    (done ? '<span class="snok">' + ICX.check + '</span>' : '') + '</button>' + dl + '</span><span class="ck">' + lab + '</span></div>';
}
const _paintTome = paintTome;
paintTome = function (id) {
  if (VIEW !== 'series') return;
  const c = $('[data-cell="' + id + '"]'), t = TOMES.get(id);
  if (c && t) { const tmp = document.createElement('div'); tmp.innerHTML = tcellHTML(t); const nc = tmp.firstChild; c.replaceWith(nc); hydrateCovers(nc); return; }
  _paintTome(id);
};
const _paintSeriesHead = paintSeriesHead;
paintSeriesHead = function () {
  if (VIEW !== 'series') return;
  const s = seriesOf(route().s), el = $('#shActions');
  if (s && el && el.classList.contains('shacts')) { el.innerHTML = ctActions(s); return; }
  _paintSeriesHead();
};

/* ---------- Clics propres à ces vues ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-gmode]'); if (!b) return;
  GMODE[b.dataset.g] = b.dataset.gmode; ls.set('cpc:gmode', GMODE);
  const v = $('#v-' + VIEW), y = v ? v.scrollTop : 0;
  if (VIEW === 'event') renderEventView(route()); else if (VIEW === 'guide') renderGuide(route());
  if (v && !b.closest('.gfootrow')) v.scrollTop = y;
});
document.addEventListener('click', (e) => { const b = e.target.closest('[data-evpick]'); if (b) { const ev = buildComics().events.find((x) => x.versions.some((v) => v.id === b.dataset.evpick)); if (ev) { EVVER[ev.key] = b.dataset.evpick; ls.set('cpc:evver', EVVER); } } }, true);
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-ctsub],[data-ctdisc],[data-coll],[data-mkcol],[data-mkser],[data-opendrive],[data-guide],[data-ctnd],[data-mkpick]'); if (!b) return;
  const d = b.dataset;
  if (d.mkpick) {
    const pub = CTPUBS.find((x) => x.k === d.mkpick) || CTPUBS[0];
    openSheet('<div class="panel ctask"><h2>Nouvelle collection ' + esc(pub.name) + '</h2><span class="ck">Comme sur Comics Tracker : SuGoy crée le dossier Comics › ' + esc(pub.folder) + ' › … dans ton Google Drive.</span>' + (MKPICK[pub.k] || '') + '</div>');
    return;
  }
  if (d.ctsub) { go({ v: 'lib', p: d.p, sub: d.ctsub }, true); return; }
  if (d.guide) { go({ v: 'guide', g: d.guide, from: VIEW === 'event' ? 'Événement' : 'Comics' }); return; }
  if (d.ctnd) { toast('« ' + d.ctnd + ' » n’est pas dans ton Drive. Ajoute-le dans le dossier de l’événement : il prendra sa place ici.'); return; }
  if (d.ctdisc) { DPART = d.ctdisc; go({ v: 'discover', from: PART_NAME[d.ctdisc] || 'Retour' }); return; }
  if (d.mkser) {
    const name = await askName('Nouvelle série', 'Nom du dossier de la série, dans « ' + d.coll + ' »');
    if (name) { const res = await doMk({ pub: d.pub, col: d.folder || d.coll, ser: name }); if (res) openDrive(res.path, d.pub); }
    return;
  }
  if (d.mkcol) {
    closeSheet(true);
    const pub = CTPUBS.find((p) => p.k === d.pub) || CTPUBS[0];
    const ok = await confirmBox('Créer « ' + d.mkcol + ' » ?', 'SuGoy crée le dossier Comics › ' + pub.folder + ' › ' + d.mkcol + ' dans ton Google Drive. Tu y ranges ensuite un dossier par série.', 'Créer');
    if (ok) { const res = await doMk({ pub: d.pub, col: d.mkcol }); if (res) go({ v: 'coll', pub: d.pub, c: d.mkcol, folder: d.mkcol, from: 'Comics' }); }
    return;
  }
  if (d.opendrive) { openDrive(d.opendrive, d.pub); return; }
  if (d.coll) { go({ v: 'coll', pub: d.pub, c: d.coll, folder: d.folder || '', loose: d.loose ? 1 : 0, from: 'Comics' }); return; }
});

/* ---------- Les personnages, comme sur Comics Tracker : seulement ceux de ton Drive ---------- */
// « Autres héros » n'est pas un personnage : il reste dans la bibliothèque, pas dans la liste
const myHeroes = () => buildComics().heroes.filter((x) => !/^autres?\b/i.test(x.name)).sort((a, b) => b.items.length - a.items.length || natural(a.name, b.name));
// La carte d'un personnage : la couverture de sa série en portrait, le nom en grand dessous, une bordure fine
function pcardHTML(h) {
  const face = heroFace(h);
  return '<button class="pcard press" data-hero="' + esc(h.name) + '" data-q="' + esc(ckey(h.name)) + '">' +
    '<span class="pim" style="background:' + heroGrad(h.name, 150) + '">' + (face ? covHTML(face, '', '', { cls: 'pface' }) : '') + '</span>' +
    '<span class="pnm">' + esc(h.name) + '</span><span class="ck psub">' + plural(h.items.length, 'série') + '</span></button>';
}
const backName = (from, dflt) => (!from || (from === 'Bibliothèque' && PART === 'comics') ? dflt : from);

// « Tous les personnages » : un très grand titre, un trait, une recherche et les cartes
const _renderPersos = renderPersos;
renderPersos = function (r) {
  if ((r.c || 'perso') !== 'perso') { _renderPersos(r); return; }
  const v = $('#v-persos'), hs = myHeroes();
  v.innerHTML = navbar({ back: backName(r.from, 'Comics'), title: 'Personnages' }) + '<div class="page ctpage pxpage">' +
    '<header class="pxh rise"><h1 class="pt pxt">Tous les personnages</h1>' + kick('Les plus présents dans ton Drive d’abord · ' + plural(hs.length, 'personnage')) + '</header>' +
    '<label class="mhsrch pxsrch rise"><span class="sr">Rechercher un personnage</span>' + I.search + '<input type="search" id="pxq" placeholder="Rechercher un personnage…" autocomplete="off" spellcheck="false"></label>' +
    '<div class="pgrid">' + hs.map(pcardHTML).join('') + '</div><p class="mhnone ck" hidden>Aucun personnage ne correspond.</p></div>';
  hydrateCovers(v);
  const q = $('#pxq', v);
  if (q) q.addEventListener('input', () => {
    const k = ckey(q.value); let n = 0;
    for (const el of $$('.pcard', v)) { el.hidden = !!k && !el.dataset.q.includes(k); if (!el.hidden) n++; }
    $('.mhnone', v).hidden = !!n;
  });
};

/* Une œuvre de Comics Tracker face à ton Drive : le même titre (une série, un album Must-Have…), sinon les numéros qu'elle contient */
let HXI = null;
function heroIdx() {
  if (HXI && HXI.at === LIBSIG) return HXI;
  const ser = new Map(), tom = new Map();
  for (const s of partSeries('comics')) {
    const k = ckey(s.title.replace(/\(magazine\)/i, '')); if (k) { const a = ser.get(k); if (a) a.push(s); else ser.set(k, [s]); }
    for (const t of s.tomes) for (const x of [t.title, t.title + ' ' + (t.sub || '')]) { const kt = ckey(x); if (kt.length >= 8 && !tom.has(kt)) tom.set(kt, t); }
  }
  HXI = { at: LIBSIG, ser, tom, memo: new Map() };
  return HXI;
}
// « Amazing Spider-Man (2001) #30-58, #500-545|Sensational Spider-Man (2006) #41 » → ses séries, leurs années, et le sommaire sans les années
function ctParts(contents) {
  const ys = [], lines = String(contents || '').split('|').filter(Boolean);
  for (const p of lines) { const m = p.match(/\((\d{4})\)/); if (m) ys.push(+m[1]); }
  return { lines, ys, c: lines.map((p) => p.replace(/\s*\(\d{4}\)/, '')).join(', ') };
}
function hxMatch(title, contents, years, y) {
  const X = heroIdx(), memo = title + '|' + contents + '|' + years; if (X.memo.has(memo)) return X.memo.get(memo);
  const yr = yrRange(years), out = (m) => { X.memo.set(memo, m); return m; };
  // 1. le même titre : une série de ton Drive, sinon un album rangé ailleurs (Must-Have…)
  for (const kk of new Set([ckey(title), ckey(title.replace(/\s*\(\d{4}\)\s*$/, ''))])) {
    if (!kk) continue;
    // un titre long et précis suffit (l'édition française sort des années après) ; un titre court (« Venom ») doit être de la même époque
    const s = pickEra(X.ser.get(kk), kk.length >= 12 ? null : yr); if (s) return out({ s, t: coverTome(s), st: 'have', how: 'ser' });
    const t = X.tom.get(kk); if (t) return out({ t, s: seriesOf(t.s), st: 'have', how: 'tome' });
  }
  // 2. un run : ton dossier « Série (Auteur) » (« Moon Knight par Jeff Lemire » → « Moon Knight (Lemire) »),
  //    sinon le titre sans son auteur (« Ultimate Spider-Man par Bendis » → « Ultimate Spider-Man »), s'il est précis et de la même époque
  const base = title.replace(/\s+par\s+.+$/i, ''), kb = ckey(base), auth = hxAuthors(title);
  for (const a of auth) { const s = (X.ser.get(ckey(base + ' ' + a)) || []).find((x) => !x.mag); if (s) return out({ s, t: coverTome(s), st: 'have', how: 'ser' }); }
  if (base !== title && kb.length >= 12) { const s = pickEra((X.ser.get(kb) || []).filter((x) => !x.mag), y ? [y, y + 6] : null); if (s) return out({ s, t: coverTome(s), st: 'have', how: 'ser' }); }
  // 3. ses numéros, chacun dans l'édition de la bonne année ; sinon une de ses séries entière dans ton Drive
  return out((contents && hxIssues(contents, yr, auth)) || { st: 'none' });
}
// « par Al Ewing et Ram V » → ['Ewing', 'Ram V'] : le nom de famille, ou le nom entier s'il est trop court
const hxAuthors = (title) => { const m = String(title).match(/\s+par\s+(.+)$/i); return m ? m[1].split(/\s+et\s+|\s*[\/,&]\s*/).map((a) => { const w = a.trim().split(/\s+/), l = w[w.length - 1]; return l.length >= 3 ? l : a.trim(); }).filter(Boolean) : []; };
// l'écart entre un fichier et le volume cherché : l'année dans le nom du dossier, la date du numéro, sinon l'année de la série
function hxDist(t, vy, yr) {
  const s = seriesOf(t.s), m = s && s.title.match(/\((\d{4})\)/), ds = String(t.sub || '').match(/\b(19|20)\d{2}\b/);
  const y = m ? +m[1] : s ? seriesYear(s) : 0;
  if (vy) {
    if (m) { const d = Math.abs(y - vy); return d === 0 ? 0 : d === 1 ? 2 : 9; } // « Moon Knight (2014) » n'est pas le volume de 2016
    if (ds) { const d = +ds[0]; return d >= vy - 1 && d <= vy + 8 ? 0 : 9; }
    // un dossier d'event porte l'année de l'event : il peut venir après le début du volume, jamais avant
    if (!y) return 1; const d = y - vy; return d >= -1 && d <= 1 ? Math.abs(d) : d >= 2 && d <= 8 ? 2 : 9;
  }
  if (!yr) return 0;
  const z = !m && ds ? +ds[0] : y; return !z || (z >= yr[0] - 2 && z <= yr[1] + 2) ? 0 : 9;
}
function hxIssues(contents, yr, auth) {
  const G = guideIndex(), X = heroIdx(), got = new Map(), sers = new Map(); let tot = 0, fi = 0, lines = 0, covered = 0;
  for (const line of String(contents).split('|')) {
    const ym = line.match(/\((\d{4})\)/), vy = ym ? +ym[1] : 0, c = line.replace(/\s*\(\d{4}\)/, ''), iss = issuesOf(c); let hit = 0;
    if (!iss.length) continue; lines++;
    const evp = new Map(); // les fichiers rangés sous le nom d'un event (« King in Black - Symbiote Spider-Man #1 »)
    for (const [ser, num] of iss) {
      tot++;
      const exact = G.keys.get(ser + '|i|' + num) || [], pool = G.byNum.get('i|' + num) || [];
      let best = null, bd = 99;
      const near = pool.filter(([fs]) => fs !== ser && serClose(fs, ser));
      for (const t of new Set(exact.concat(near.filter(([fs]) => !stripEvP(fs)[0]).map((x) => x[1])))) { const d = hxDist(t, vy, yr); if (d < bd) { bd = d; best = t; } }
      if (best && bd <= 2) { got.set(best.id, best); hit++; fi++; continue; }
      for (const [fs, t] of near) if (stripEvP(fs)[0] && hxDist(t, vy, yr) <= 2) { const a = evp.get(fs) || []; if (!a.includes(t)) a.push(t); evp.set(fs, a); break; }
    }
    // un numéro d'event seul est un one-shot à part (« King in Black - Spider-Man #1 » n'est pas « Spider-Man #1 ») ; une mini-série entière, si
    for (const a of evp.values()) if (a.length >= 2) for (const t of a) { got.set(t.id, t); hit++; fi++; }
    // la série elle-même, rangée en albums dans ton Drive (hors magazines du kiosque)
    if (vy) {
      const name = c.replace(/\s*#.*$/, '').trim();
      for (const k of [...(auth || []).map((a) => ckey(name + ' ' + a)), ckey(name + ' ' + vy), ckey(name)]) {
        const byAuth = k !== ckey(name + ' ' + vy) && k !== ckey(name);
        const s = (X.ser.get(k) || []).find((x) => !x.mag && (byAuth || Math.abs((+(x.title.match(/\((\d{4})\)/) || [])[1] || seriesYear(x) || 0) - vy) <= 2));
        if (s) { if (![...got.values()].some((t) => t.s === s.id)) sers.set(s.id, s); hit = 1; break; }
      }
    }
    if (hit) covered++;
  }
  if (!got.size && !sers.size) return null;
  const all = covered === lines && (fi === tot || !got.size), first = got.values().next().value;
  const ss = [...sers.values()];
  return { t: first || coverTome(ss[0]), s: first ? seriesOf(first.s) : ss[0], st: all ? 'have' : 'part', how: first ? 'iss' : 'sers', n: got.size, names: ss.map((x) => x.title),
    sers: [...new Set([...got.values()].map((x) => x.s).concat(ss.map((x) => x.id)))] };
}
const hxYears = (y, ys) => { const a = [y, ...ys].filter(Boolean); return a.length ? Math.min(...a) + '–' + (Math.max(...a) + 4) : ''; };
function hxStatus(m) {
  if (m.st === 'none') return 'Non dispo';
  if (m.how === 'ser') return 'Dans ton Drive · ' + plural(m.s.tomes.length, unitOf(m.s) || 'tome');
  if (m.how === 'tome') return 'Dans ton Drive' + (m.s && /must[\s-]*have/i.test(m.s.title) ? ' · Must-Have' : '');
  const what = [m.n ? plural(m.n, 'numéro') : '', ...m.names.slice(0, 2)].filter(Boolean).join(' · ') + (m.names.length > 2 ? '…' : '');
  return (m.st === 'have' ? 'Dans ton Drive · ' : 'En partie · ') + what + (m.st === 'have' || m.names.length ? '' : ' dans ton Drive');
}
const hxAttrs = (m, title, c, y) => (m.st !== 'none' && /\spar\s/i.test(title) && typeof heroRuns5 === 'function' && heroRuns5().some((x) => x.title === title && x.folders.length > 1) ? 'data-run5="' + esc(title) + '"' : m.st === 'none' ? 'data-hxnd="' + esc(title) + '" data-hxc="' + esc(c || '') + '" data-hxy="' + esc(String(y || '')) + '"' + (ndQuery(title) ? ' data-ndt="' + esc(ndQuery(title)) + '"' : '')
  : m.how === 'ser' || m.how === 'sers' ? 'data-series="' + m.s.id + '"' : 'data-open="' + m.t.id + '"');
// le titre d'un run (« Spider-Man par Dan Slott ») n'est pas celui d'un album : pas de couverture à chercher pour lui
const ndQuery = (title) => (/\spar\s/i.test(title) || /\(\d{4}\)\s*$/.test(title) ? '' : title);
function hxRow(i, row, m) {
  const [y, title, contents] = row, P = ctParts(contents), k = m.st === 'none' ? 'nd' : m.st === 'have' ? 'have' : 'part';
  const show = P.lines.slice(0, P.lines.length > 4 ? 3 : 4), more = P.lines.length - show.length;
  const lines = show.map((x) => '<span>' + esc(x) + '</span>').join('') + (more ? '<span class="hxmore">+ ' + more + (more > 1 ? ' autres séries' : ' autre série') + '</span>' : '');
  const cov = k === 'nd' ? covHTML(null, title).slice(0, -6) + '<span class="ndr">Non dispo</span></div>' : covHTML(m.t, title);
  const gbf = k !== 'nd' && m.how === 'tome' ? collGB(m.t) : '';
  return '<button class="hxr ' + k + ' press" ' + hxAttrs(m, title, contents, y) + (gbf ? ' data-gbf="' + esc(gbf) + '"' : '') + '>' +
    '<span class="hxi">' + lines + '</span><span class="hxd"><i></i></span><span class="hxc">' + cov + '</span>' +
    '<span class="hxt"><span class="ck hxn">' + String(i).padStart(2, '0') + ' <b>' + (y || '') + '</b></span><span class="hxtt">' + esc(title) + '</span><span class="ck hxs">' + esc(hxStatus(m)) + '</span></span></button>';
}
function hxMini(title, m, sub, extra, c, y) {
  const k = m.st === 'none' ? 'nd' : m.st === 'have' ? 'have' : 'part';
  const cov = k === 'nd' ? covHTML(null, title).slice(0, -6) + '<span class="ndr">Non dispo</span></div>' : covHTML(m.t, title);
  const gbf = k !== 'nd' && m.how === 'tome' ? collGB(m.t) : '';
  return '<button class="hxm ' + k + ' press" ' + (extra || hxAttrs(m, title, c, y)) + (gbf ? ' data-gbf="' + esc(gbf) + '"' : '') + '>' + cov + '<span class="hxtt">' + esc(title) + '</span><span class="ck hxs">' + esc(sub || hxStatus(m)) + '</span></button>';
}
const hxSec = (id, name, n, yrs) => '<div class="hxe rise" id="' + id + '">' + (yrs ? '<span class="ck">' + esc(yrs.replace(/–/, ' – ').replace(/aujourd'hui/, 'aujourd’hui')) + '</span>' : '') + '<h2>' + esc(name) + '</h2><i></i><span class="ck">' + n + '</span></div>';
const SHORT_ERA = { 'Âge classique': 'Classique', 'Ère moderne': 'Moderne', 'Période actuelle': 'Actuelle', 'Hors continuité': 'Hors continuité', 'Aussi dans ton Drive': 'Ton Drive' };

renderHeroView = function (r) {
  const v = $('#v-hero'), cx = buildComics(), h = cx.heroes.find((x) => x.name === r.h);
  if (!h) { go({ v: 'home' }, true); return; }
  const ct = typeof CT_HEROES !== 'undefined' && CT_HEROES[h.name], used = new Set(), start = heroStart(h), face = heroFace(h);
  const mark = (m) => { if (m.sers) for (const id of m.sers) used.add(id); else if (m.s) used.add(m.s.id); };
  let tabs = [], body = '', owned = 0, i = 0;
  if (ct) {
    ct.e.forEach(([name, yrs, rows], ei) => {
      const id = 'hx-e' + ei;
      const html = rows.map((row) => { const P = ctParts(row[2]), m = hxMatch(row[1], row[2], hxYears(row[0], P.ys), row[0]); mark(m); if (m.st !== 'none') owned++; return hxRow(++i, row, m); }).join('');
      tabs.push([id, name, rows.length]); body += '<section class="hxsec">' + hxSec(id, name, rows.length, yrs) + '<div class="hxrows">' + html + '</div></section>';
    });
    if (ct.h.length) {
      const subs = new Map(); for (const [k, items] of ct.h) subs.set(k, (subs.get(k) || []).concat(items));
      const n = [...subs.values()].reduce((a, x) => a + x.length, 0);
      let html = '';
      for (const [k, items] of subs) {
        html += '<div class="hxsub"><span class="ck">' + esc(k) + ' <b>' + items.length + '</b></span><i></i></div><div class="hxgrid">' + items.map(([t, c, y]) => {
          const y0 = +(String(y).match(/\d{4}/) || [0])[0], ys = (String(y).match(/\d{4}/g) || []).map(Number);
          const m = hxMatch(t, c, ys.length ? Math.min(...ys) + '–' + (Math.max(...ys) + 4) : '', y0); mark(m); if (m.st !== 'none') owned++;
          return hxMini(t, m, '', '', c, y);
        }).join('') + '</div>';
      }
      tabs.push(['hx-h', 'Hors continuité', n]); body += '<section class="hxsec">' + hxSec('hx-h', 'Hors continuité', n) + html + '</section>';
    }
  }
  // ce que Comics Tracker ne range pas sous ce personnage : souvent les magazines du kiosque
  const rest = h.items.filter((s) => !used.has(s.id)).sort(byYear);
  if (rest.length) {
    const title = ct ? 'Aussi dans ton Drive' : 'Dans ton Drive';
    tabs.push(['hx-d', title, rest.length]);
    body += '<section class="hxsec">' + hxSec('hx-d', title, rest.length) + '<p class="ck hxnote">' + (ct ? 'Ce que Comics Tracker ne range pas sous ' + esc(h.name) + ', surtout les magazines français' : 'Comics Tracker n’a pas encore de page pour ' + esc(h.name) + ' : voici ses séries de ton Drive') + '</p>' +
      '<div class="hxgrid">' + rest.map((s) => hxMini(s.title, { st: 'have', s, t: coverTome(s) }, [yearsLabel(s), plural(s.tomes.length, unitOf(s) || 'tome')].filter(Boolean).join(' · '), 'data-series="' + s.id + '"')).join('') + '</div></section>';
  }
  const n = h.items.reduce((a, s) => a + s.tomes.length, 0), ys = h.items.map(seriesYear).filter(Boolean);
  const stats = ct ? [[ct.st[0], 'Œuvres'], [owned, 'Dans ton Drive', 1], [ct.st[1], 'Runs'], [ct.st[2], 'Depuis']]
    : [[h.items.length, 'Séries', 1], [n, 'Numéros'], ys.length ? [Math.min(...ys), 'Depuis'] : null].filter(Boolean);
  const head = '<div class="hxh rise"><div class="hxhl"><span class="ck hxk">Personnage · ' + esc(PUB_LABEL[h.pub] || h.pub) + '</span><h1 class="pt hxname">' + esc(h.name) + '</h1>' +
    '<div class="hxst">' + stats.map(([val, l, on]) => '<span' + (l === 'Runs' ? ' class="hxrun"' : '') + '><b' + (on ? ' class="on"' : '') + '>' + val + '</b>' + kick(l) + '</span>').join('') + '</div>' +
    '</div><div class="hxp" style="background:' + heroGrad(h.name, 150) + '">' + (face ? covHTML(face, '', '', { cls: 'pface' }) : '') + '</div>' +
    (start ? '<div class="ctacts hxb"><button class="ctgo press" data-open="' + start.t.id + '"><span class="gi">' + BOOKI + '</span><span class="bt">' + (start.k === 'Reprendre' ? 'Reprendre' : 'Commencer') + ' · ' + esc(start.note) + '</span></button></div>' : '') + '</div>';
  const tabsHTML = tabs.length > 1 ? '<nav class="hxtabs" aria-label="Époques">' + tabs.map(([id, l, c], k) => '<button data-hxto="' + id + '"' + (k ? '' : ' aria-current="true"') + '><span class="lf">' + esc(l) + '</span><span class="ls">' + esc(SHORT_ERA[l] || l) + '</span> <small>' + c + '</small></button>').join('') + '</nav>' : '';
  v.innerHTML = navbar({ back: backName(r.from, 'Comics'), title: h.name }) + '<div class="page ctpage hxpage">' + head + tabsHTML + body +
    (ct ? '<div class="gfootrow rise"><a class="gcred" href="https://comics-tracker.net/character/' + esc(ct.s) + '" target="_blank" rel="noopener">Les œuvres de ' + esc(h.name) + ' · <b>Comics Tracker</b> ↗</a></div>' : '') + '</div>';
  hydrateCovers(v); gbFallback(v); wantNdCovers(v); hxSpy(v);
};
// les onglets suivent la lecture : celui de l'époque affichée s'allume, et il reste visible dans la barre
function hxSpy(v) {
  if (v._hxs) { v.removeEventListener('scroll', v._hxs); v._hxs = null; }
  const nav = $('.hxtabs', v); if (!nav) return;
  const secs = $$('button', nav).map((b) => document.getElementById(b.dataset.hxto)).filter(Boolean); let raf = 0; if (!secs.length) return;
  const upd = () => {
    raf = 0; const lim = nav.getBoundingClientRect().bottom + 90; let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top <= lim) cur = s;
    if (v.scrollTop + v.clientHeight >= v.scrollHeight - 4) cur = secs[secs.length - 1]; // tout en bas : la dernière époque
    for (const b of $$('button', nav)) {
      const on = b.dataset.hxto === cur.id; if ((b.getAttribute('aria-current') === 'true') === on) continue;
      if (on) { b.setAttribute('aria-current', 'true'); const x = b.offsetLeft - 20; if (x < nav.scrollLeft || b.offsetLeft + b.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: Math.max(0, x), behavior: 'smooth' }); } else b.removeAttribute('aria-current');
    }
  };
  v._hxs = () => { if (!raf) raf = requestAnimationFrame(upd); };
  v.addEventListener('scroll', v._hxs, { passive: true });
}
// une œuvre absente de ton Drive : sa fiche, avec son sommaire et le lien vers Comics Tracker
function hxSheet(b) {
  const h = route().h, ct = CT_HEROES[h], P = ctParts(b.dataset.hxc || ''), title = b.dataset.hxnd;
  const sommaire = (b.dataset.hxc || '').includes('|') || P.lines.length < 1 ? P.lines : String(b.dataset.hxc).split(/,\s*(?=[^#\s])/).filter(Boolean);
  openSheet('<div class="panel mhsh"><div class="mhshh"><div class="mhshc">' + covHTML(null, title) + '</div><div class="mhsht">' + kick(esc(h + (b.dataset.hxy ? ' · ' + b.dataset.hxy : ''))) + '<h2>' + esc(title) + '</h2>' +
    '<span class="mhbuy ck">Pas encore dans ton Drive</span></div></div>' +
    (sommaire.length ? '<h3 class="mhsub"><i>*</i>Sommaire</h3><ul class="mhsom">' + sommaire.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    (ct ? '<div class="mhrow"><a class="btn soft press" href="https://comics-tracker.net/character/' + esc(ct.s) + '" target="_blank" rel="noopener">Voir sur Comics Tracker</a></div>' : '') +
    '<span class="ck mhwhere">Quand tu l’ajoutes à ton Drive, il s’allume ici.</span></div>');
  const src = $('.cov img', b), img = $('.mhsh .mhshc .cov img');
  if (img && src && src.src) setCovImg(img, src.src);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-hxto],[data-hxnd]'); if (!b) return;
  if (b.dataset.hxto) {
    const t = document.getElementById(b.dataset.hxto); if (!t) return;
    const v = t.closest('.view'), nav = $('.hxtabs', v), stick = nav ? parseFloat(getComputedStyle(nav).top) + nav.offsetHeight : 0;
    const top = t.getBoundingClientRect().top - v.getBoundingClientRect().top + v.scrollTop - stick - 14;
    v.scrollTo({ top: Math.max(0, top), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return;
  }
  hxSheet(b);
});

/* ---------- La chronologie, comme Comics Tracker (piste A) : les périodes du site, une frise en couvertures ---------- */
const CH_PER = {
  marvel: [['Classics', 'jusqu’en 2011', 0, 2011], ['Marvel Now', '2012 – 2015', 2012, 2015], ['All-New, All-Different', '2016 – 2017', 2016, 2017], ['Fresh Start', '2018 – 2021', 2018, 2021], ['Timeless', '2022 – 2026', 2022, 9999]],
  dc: [['DC Classics', 'jusqu’en 2010', 0, 2010], ['New 52', '2011 – 2015', 2011, 2015], ['DC Rebirth', '2016 – 2020', 2016, 2020], ['Infinite Frontier', '2021 – 2022', 2021, 2022], ['Dawn of DC', '2023', 2023, 2023], ['DC All-In', '2024 – 2026', 2024, 9999]]
};
const chPerOf = (pers, y) => pers.findIndex((p) => y >= p[2] && y <= p[3]);
function chState(e) {
  if (e.absent) return ['nd', 'Non dispo' + (e.core ? ' · ' + plural(e.core, 'numéro') : '')];
  if (e.st.state === 'lu') return ['lu', 'Lu · ' + plural(e.st.n, 'numéro')];
  if (e.st.state === 'cours') return ['part', 'En cours · ' + e.st.done + ' lu' + (e.st.done > 1 ? 's' : '') + ' sur ' + e.st.n + (e.miss ? ' · ' + e.miss + ' manquant' + (e.miss > 1 ? 's' : '') : '')];
  return ['have', 'Dans ton Drive · ' + plural(e.have, 'numéro') + (e.miss ? ' · ' + e.miss + ' manquant' + (e.miss > 1 ? 's' : '') : '')];
}
const chTarget = (e) => (e.ev ? evVersion(e.ev) : e.series || null);
function chCov(e, k) {
  const tgt = chTarget(e);
  if (k === 'nd') return '<span class="czcov" data-ndt="' + esc(e.name.replace(/\s*\(\d{4}\)$/, '')) + '">' + covHTML(null, e.name).slice(0, -6) + '<span class="ndr">Non dispo</span></div></span>';
  const p = tgt ? seriesStats(tgt) : null;
  return '<span class="czcov">' + covHTML(tgt ? coverTome(tgt) : null, e.name, '', k === 'part' && p && p.n ? { prog: Math.max(4, Math.round(100 * p.done / p.n)) } : null) +
    (k === 'lu' ? '<i class="mhck" title="Lu">' + ICX.check + '</i>' : '') + '</span>';
}
const _renderChronoOld = renderChrono;
renderChrono = function () {
  const v = $('#v-chrono');
  if (!LIB || !partSeries('comics').length) { _renderChronoOld(); return; }
  const cx = buildComics(), hs = myHeroes();
  if (CHFIL !== 'marvel' && !cx.heroes.some((x) => x.name === CHFIL)) CHFIL = 'marvel';
  const list = chronoFil(CHFIL), hero = CHFIL !== 'marvel' && cx.heroes.find((x) => x.name === CHFIL);
  const pers = CH_PER[hero && /dc/i.test(hero.pub || '') ? 'dc' : 'marvel'];
  // où tu en es : la dernière entrée lue, sinon la première de ton Drive pas encore lue
  const owned = list.filter((e) => !e.absent), last = owned.slice().sort((a, b) => b.st.last - a.st.last)[0];
  const cur = last && last.st.last ? last : owned.find((e) => e.st.state !== 'lu') || owned[0];
  const nIn = owned.length, nCours = owned.filter((e) => e.st.state === 'cours').length, ys = list.map((e) => e.year);
  const unit = CHFIL === 'marvel' ? 'Événements' : 'Titres';
  const stats = [[list.length, unit], [nIn, 'Dans ton Drive', 1], [nCours, 'En cours'], [list.length - nIn, 'Non dispo']];
  let h = navbar({ title: 'Chronologie', right: settingsBtn() }) + '<div class="page ctpage czpage">';
  h += '<div class="czh rise"><div class="czhl"><span class="ck hxk">' + esc(filLabel(CHFIL)) + (ys.length ? ' · ' + Math.min(...ys) + ' – ' + Math.max(...ys) : '') + '</span><h1 class="pt czt">Chronologie</h1></div>' +
    '<div class="hxst">' + stats.map(([val, l, on]) => '<span><b' + (on ? ' class="on"' : '') + '>' + val + '</b>' + kick(l) + '</span>').join('') + '</div></div>';
  // le fil : tout l'univers Marvel, ou un de tes personnages
  h += '<nav class="czfils" aria-label="Le fil">' + [['marvel', 'Univers Marvel', chronoFil('marvel').length]].concat(hs.map((x) => [x.name, x.name, x.items.length])).map(([k, l, n]) =>
    '<button data-chfil="' + esc(k) + '"' + (k === CHFIL ? ' aria-current="true"' : '') + '>' + esc(l) + ' <small>' + n + '</small></button>').join('') + '</nav>';
  // « Tu en es à » : la grande carte
  if (cur) {
    const tgt = chTarget(cur), n = tgt ? nextTome(tgt) : null, st = tgt ? seriesStats(tgt) : { n: 0, done: 0 }, pi = chPerOf(pers, cur.year), gm = CT_EVENT_GUIDE[cur.name];
    h += '<div class="czhere rise"><span class="czwm" aria-hidden="true">' + cur.year + '</span><button class="czhc press" ' + cur.go + '>' + covHTML(tgt ? coverTome(tgt) : null, cur.name) + '</button>' +
      '<div class="czht"><span class="ck hxk">' + esc([cur.st.last ? 'Tu en es à' : 'Pour commencer', cur.kind, pi >= 0 ? pers[pi][0] : '', cur.year].filter(Boolean).join(' · ')) + '</span>' +
      '<button class="czhn press" ' + cur.go + '>' + esc(cur.name) + '</button>' + (cur.by ? '<span class="czby">' + esc(cur.by) + '</span>' : '') +
      '<span class="czprog"><span class="ctbar2"><i style="width:' + (st.n ? Math.max(2, Math.round(100 * st.done / st.n)) : 0) + '%"></i></span><span class="ck">' + st.done + ' lu' + (st.done > 1 ? 's' : '') + ' sur ' + st.n +
      (cur.miss ? ' · <em>' + cur.miss + ' manquant' + (cur.miss > 1 ? 's' : '') + '</em>' : '') + '</span></span></div>' +
      '<span class="ctacts czact">' + (n && !n.done ? '<button class="ctgo press" data-open="' + n.t.id + '"><span class="gi">' + BOOKI + '</span><span class="bt">' + esc((n.p ? 'Continuer' : 'Commencer') + ' · ' + n.t.title) + '</span></button>' : '') +
      (gm ? '<button class="czlk press" data-guide="' + esc(gm[0]) + '">Guide de lecture ›</button>' : '') + '<button class="czlk mut press" ' + cur.go + '>Voir ' + (cur.ev ? 'l’événement' : 'la série') + ' ›</button></span></div>';
  }
  // les périodes en onglets, puis la frise de chacune
  const groups = pers.map(() => []); for (const e of list) { const i = chPerOf(pers, e.year); if (i >= 0) groups[i].push(e); }
  const curP = cur ? chPerOf(pers, cur.year) : -1;
  h += '<nav class="hxtabs cztabs" aria-label="Périodes">' + pers.map((p, i) => '<button data-hxto="cz-p' + i + '"' + (i ? '' : ' aria-current="true"') + (groups[i].length ? '' : ' class="off"') + '><span class="lf">' + esc(p[0]) + '</span><span class="ls">' + esc(p[0].replace(/^All-New, All-Different$/, 'All-New')) + '</span> <small>' + groups[i].length + '</small>' + (i === curP ? '<i class="czme" title="Ta période"></i>' : '') + '</button>').join('') + '</nav>';
  h += '<div class="czleg"><span><i class="czd have"></i>Dans ton Drive</span><span><i class="czd part"></i>En cours</span><span><i class="czd nd"></i>Non dispo</span><span class="mut">Lu : une coche sur la couverture</span></div>';
  pers.forEach((p, i) => {
    const es = groups[i];
    h += '<section class="hxsec czsec">' + hxSec('cz-p' + i, p[0], es.length, p[1]);
    if (!es.length) { h += '<div class="czempty"><span>Rien de ' + esc(p[0]) + ' dans ton Drive pour l’instant.</span></div></section>'; return; }
    let prev = 0;
    h += '<div class="czgrid">' + es.map((e) => {
      const [k, txt] = chState(e), here = cur && e.key === cur.key, same = e.year === prev; prev = e.year;
      return '<button class="czc ' + k + (here ? ' here' : '') + ' press" ' + e.go + '>' + (here ? '<span class="ck czme2">' + (cur.st.last ? 'Tu en es à' : 'Pour commencer') + '</span>' : '') +
        '<span class="czy' + (same ? ' same' : '') + '">' + e.year + '</span><span class="czl"><i class="czd ' + k + '"></i></span>' + chCov(e, k) +
        '<span class="czx"><span class="hxtt">' + esc(e.name) + '</span>' + ((EVENT_INFO[e.name] || {}).alt ? '<span class="czalt">' + esc(EVENT_INFO[e.name].alt) + '</span>' : '') + '<span class="ck hxs">' + esc(txt) + '</span></span></button>';
    }).join('') + '</div></section>';
  });
  const evDir = CHFIL === 'marvel' && partSeries('comics').map(pubPath).find((p) => p.pub.k === 'marvel' && (colMatch(p.pub, p.col) || {}).name === 'Événements');
  h += '<div class="gfootrow">' + (evDir ? '<button class="ctlink press" data-coll="Événements" data-pub="marvel" data-folder="' + esc(evDir.col) + '">Le dossier des événements dans ton Drive ›</button>' : '') + '<a class="gcred" href="https://comics-tracker.net/" target="_blank" rel="noopener">Les périodes : <b>Comics Tracker</b> ↗</a></div></div>';
  v.innerHTML = h; hydrateCovers(v); wantNdCovers(v); hxSpy(v);
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('.czfils [data-chfil]'); if (!b) return;
  CHFIL = b.dataset.chfil; ls.set('cpc:chfil', CHFIL); renderChrono(); $('#v-chrono').scrollTop = 0;
  const v = $('#v-chrono'); v._key = viewKey(route());
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-evall]')) return;
  CHFIL = 'marvel'; ls.set('cpc:chfil', CHFIL); go({ v: 'chrono' });
});

// « Ajouter à Ma liste » sur un événement absent : la page se refait dans son style une fois le choix enregistré
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-absentwish]') && VIEW === 'arc' && !CT_EVENT_GUIDE[route().n]) setTimeout(() => { renderAbsent(route()); $('#v-arc')._key = viewKey(route()); });
}, true);
/* Un événement absent de ton Drive, sans guide : le même style, ses numéros en cases « Non dispo » */
const _renderAbsentCT = renderAbsent;
renderAbsent = function (r) {
  const gm = CT_EVENT_GUIDE[r.n]; if (gm) { _renderAbsentCT(r); return; }
  const m = typeof MARVEL_EVENTS !== 'undefined' && MARVEL_EVENTS.find((x) => x[0] === r.n); if (!m) { _renderAbsentCT(r); return; }
  const [name, year, core, by] = m, key = 'miss:' + nrmKey(name), on = wishOn(key), base = name.replace(/\s*\(\d{4}\)$/, ''), v = $('#v-arc');
  const pi = chPerOf(CH_PER.marvel, year);
  SNK.length = 0;
  const res = core ? guideSections([['Série principale', String(year), '', Array.from({ length: core }, (_, i) => [base, base + ' #' + (i + 1), base + ' #' + (i + 1)])]], []) : { h: '', n: 0, nd: 0 };
  v.innerHTML = navbar({ back: 'Chronologie', title: name }) + '<div class="page ctpage">' + evHead(year, kick(esc(['Événement', pi >= 0 ? CH_PER.marvel[pi][0] : '', year].filter(Boolean).join(' · '))) + '<h1 class="pt evt">' + esc(name) + '</h1>' + (by ? '<span class="czby">' + esc(by) + '</span>' : ''),
    '<div class="evst"><span><b>' + (core || '—') + '</b>' + kick('numéros') + '</span><span><b>0</b>' + kick('dans ton Drive') + '</span><span><b class="on">' + (core || '—') + '</b>' + kick('non dispo') + '</span></div>' +
    '<div class="ctacts"><button class="ctgo press" data-absentwish="' + esc(name) + '"><span class="gi">' + (on ? ICX.check : ICX.plus) + '</span><span class="bt">' + (on ? 'Dans Ma liste' : 'Ajouter à Ma liste') + '</span></button>' +
    '<button class="czlk press" data-opendrive="Marvel › Event" data-pub="marvel">' + ICX.folder + ' Ouvrir le dossier Event</button></div>') +
    res.h + '<div class="czempty"><span>Range les fichiers dans ton Drive, dans <b>Comics › Marvel › Event › ' + esc(base) + '</b> : chaque numéro prend sa place ici et l’événement s’allume dans la chronologie.</span></div></div>';
  hydrateCovers(v); fillSnakes(v); wantNdCovers(v);
};

/* ---------- Fluidité ----------
   Une page déjà construite n'est pas refaite si rien n'a changé depuis (même page demandée, même bibliothèque,
   aucun changement enregistré) : le retour en arrière est immédiat, la position et les couvertures restent. */
const VKEEP = new Set(['home', 'lib', 'persos', 'chrono', 'arc', 'shelf', 'hero', 'event', 'series', 'coll', 'guide']);
const viewKey = (r) => JSON.stringify(r) + '|' + LIBSIG + '|' + LSV + '|' + (r.v === 'lib' || r.v === 'home' ? PART : '') + '|' + (r.v === 'chrono' ? CHFIL : '') + '|' + (wide() ? 1 : 0) + '|' + (tokenOk() ? 1 : 0) + '|' + (navigator.onLine ? 1 : 0);
const _applyKeep = apply;
// la position de chaque page visitée : au retour (d'un personnage à l'autre, d'une série à l'autre…) on retombe où on était
const POSM = new Map(); let fresh = false;
const _goPos = go;
go = function (r, replace) { fresh = true; _goPos(r, replace); };
apply = function (r) {
  const pop = !fresh; fresh = false;
  const v = VKEEP.has(r.v) && VIEW !== 'read' && $('#v-' + r.v);
  if (!v) { _applyKeep(r); return; }
  if (v._key && v._key === viewKey(r) && v.childElementCount) {
    showView(r.v); hydrateCovers(v); wantNdCovers(v);
    requestAnimationFrame(() => paintSegs(document)); return;
  }
  const rk = JSON.stringify(r), other = v._rk !== undefined && v._rk !== rk;
  if (other) { POSM.set(v._rk, v.scrollTop); if (POSM.size > 60) POSM.delete(POSM.keys().next().value); }
  _applyKeep(r); v._key = viewKey(r); v._rk = rk;
  if (other) v.scrollTop = pop ? POSM.get(rk) || 0 : 0; // une autre page dans la même vue (un autre personnage…) : en haut ; la même, mise à jour : on reste où on était
};
// les tuiles des guides demandent de chercher chaque numéro de chaque guide : faites une fois par état de la bibliothèque
let GTM = { k: '', h: '' };
const _guideTiles = guideTiles;
guideTiles = function () { if (GTM.k !== LIBSIG) GTM = { k: LIBSIG, h: _guideTiles() }; return GTM.h; };
// ce qui prend du temps est préparé quand l'appli ne fait rien, pour que la première ouverture de chaque page soit immédiate
function warmUp() {
  if (!LIB || !LIB.series || !LIB.series.length) return;
  const jobs = [() => buildComics(), () => guideIndex(), () => guideTiles(), () => chronoFil('marvel'), () => heroIdx(), () => { for (const c of CT_COLLS) collOwned(c); }];
  // les œuvres de chaque personnage face à ton Drive, une époque à la fois
  for (const h of myHeroes()) {
    const ct = typeof CT_HEROES !== 'undefined' && CT_HEROES[h.name]; if (!ct) continue;
    for (const [, , rows] of ct.e) jobs.push(() => { for (const row of rows) { const P = ctParts(row[2]); hxMatch(row[1], row[2], hxYears(row[0], P.ys), row[0]); } });
    jobs.push(() => { for (const [, items] of ct.h) for (const [t, c, y] of items) { const ys = (String(y).match(/\d{4}/g) || []).map(Number); hxMatch(t, c, ys.length ? Math.min(...ys) + '–' + (Math.max(...ys) + 4) : '', ys[0] || 0); } });
  }
  const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 120));
  const step = (d) => { while (jobs.length && d.timeRemaining() > 4) { try { jobs.shift()(); } catch (e) {} } if (jobs.length) idle(step); };
  idle(step);
}
let warmSig = '';
setInterval(() => { if (LIBSIG && LIBSIG !== warmSig && !document.hidden) { warmSig = LIBSIG; warmUp(); } }, 1500);

/* ---------- Ergonomie ---------- */
// Les barres : si seul l'onglet actif change, on déplace la sélection au lieu de tout refaire (la sélection glisse, rien ne saute)
function keepBar(sel, fn) {
  let last = null;
  return function () {
    const el = $(sel), had = last !== null && el.childElementCount, nodes = had ? [...el.childNodes] : null;
    fn(); const now = el.innerHTML, bare = now.replace(/ aria-current="page"/g, '');
    if (had && bare === last) {
      const on = $$('button', el).map((b) => b.hasAttribute('aria-current'));
      el.replaceChildren(...nodes);
      $$('button', el).forEach((b, i) => { if (b.hasAttribute('aria-current') !== on[i]) { if (on[i]) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } });
    }
    last = bare;
  };
}
renderSide = keepBar('#side', renderSide);
renderTabs = keepBar('#tabs', renderTabs);
// Un nouveau toucher pendant une transition : elle se termine tout de suite, on n'attend jamais l'animation
let VTR = null;
transition = function (kind, fn) {
  if (VTR) { try { VTR.skipTransition(); } catch (e) {} VTR = null; }
  if (reduced || !document.startViewTransition || !kind || document.hidden) { fn(); return; }
  const root = document.documentElement, cl = 'vt-' + kind;
  for (const c of [...root.classList]) if (/^vt-/.test(c)) root.classList.remove(c);
  root.classList.add(cl);
  try {
    const vt = VTR = document.startViewTransition(() => { fn(); });
    vt.ready.catch(() => {});
    vt.finished.catch(() => {}).finally(() => { if (VTR === vt || !VTR) { root.classList.remove(cl); VTR = null; } });
  } catch (e) { root.classList.remove(cl); fn(); }
};
// Retour en haut, sur les pages longues
const topBtn = document.createElement('button');
topBtn.id = 'totop'; topBtn.className = 'press'; topBtn.setAttribute('aria-label', 'Revenir en haut'); topBtn.title = 'Revenir en haut'; topBtn.tabIndex = -1;
topBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>';
document.body.appendChild(topBtn);
const curView = () => $('#v-' + VIEW);
function paintTop() {
  const v = curView(), on = !!v && VIEW !== 'listen' && v.scrollTop > v.clientHeight * 1.5;
  if (on !== topBtn.classList.contains('on')) { topBtn.classList.toggle('on', on); topBtn.tabIndex = on ? 0 : -1; }
  const j = v && $('.jump', v); if (j) { const d = v.scrollTop > 260; if (d !== j.classList.contains('on')) { j.classList.toggle('on', d); j.inert = !d; } }
}
topBtn.addEventListener('click', () => { const v = curView(); if (v) v.scrollTo({ top: 0, behavior: reduced || v.scrollTop > 6000 ? 'auto' : 'smooth' }); });
let topRaf = 0;
$('#main').addEventListener('scroll', () => { if (!topRaf) topRaf = requestAnimationFrame(() => { topRaf = 0; paintTop(); }); }, { passive: true, capture: true });
const _showViewErgo = showView;
showView = function (v) { _showViewErgo(v); requestAnimationFrame(() => { paintTop(); paintMore(); }); };
// Une rangée d'onglets qui dépasse : un fondu du côté où il en reste
function paintMore() {
  const v = curView(); if (!v) return;
  for (const el of $$('.hxtabs, .czfils, .ctsub, .seg.ut', v)) {
    const f = () => { el.classList.toggle('mr', el.scrollLeft + el.clientWidth < el.scrollWidth - 6); el.classList.toggle('ml', el.scrollLeft > 6); };
    if (!el._more) { el._more = 1; el.addEventListener('scroll', f, { passive: true }); }
    f();
  }
}
addEventListener('resize', () => setTimeout(paintMore, 250));
// Clavier : / ou ⌘K (Ctrl K) pour chercher, Échap pour revenir
document.addEventListener('keydown', (e) => {
  if (VIEW === 'read' || $('.sheet') || $('.alert') || $('.menu')) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') || (e.target && e.target.isContentEditable);
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
    e.preventDefault(); if (VIEW !== 'search') tab('search');
    setTimeout(() => { const q = $('#v-search input'); if (q) { q.focus(); q.select(); } }, 60);
  } else if (e.key === 'Escape' && !e.defaultPrevented) {
    if (typing) { e.target.blur(); return; }
    if (VIEW !== 'listen' && depth > 0 && (LEVEL[VIEW] || 0) > 0) leave();
  }
});

/* ---------- Démarrage ---------- */
document.getElementById('app').classList.remove('railed');
document.documentElement.classList.remove('rail-start');
const _boot = boot;
_boot().then(() => {
  paintAmb();
  setTimeout(() => document.documentElement.classList.add('booted'), 900); // les entrées douces : à l'ouverture seulement
  // une création de dossier demandée avant de passer chez Google pour l'autorisation
  const a = ls.get('cpc:pending', null);
  if (a) { ls.del('cpc:pending'); if (canWrite()) setTimeout(() => runMk(a).then((res) => { if (res && a.ser) openDrive(res.path, a.pub); }), 600); else toast('L’autorisation n’a pas été donnée : rien n’a été créé.'); }
});

/* SuGoy — views.js : l'Accueil, la Bibliothèque, les listes (personnages, sagas, kiosque) et la Chronologie.
   Style simple et lisible façon Apple : grands titres en Bebas Neue, listes groupées, une seule action principale par écran. */

const IC = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6"/></svg>',
  books: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3v16H5zM10.5 4h3v16h-3zM16 5.2l2.9-.8 3.1 15-2.9.8z"/></svg>',
  chrono: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7.5v9" opacity=".55"/><circle cx="6" cy="5" r="2.1" fill="currentColor" stroke="none"/><circle cx="6" cy="12" r="2.1" fill="currentColor" stroke="none"/><circle cx="6" cy="19" r="2.1" fill="currentColor" stroke="none"/><path d="M11 5h9M11 12h7M11 19h8"/></svg>',
  person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0"/></svg>',
  saga: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 5h6v14H4zM14 5h6v14h-6z"/></svg>',
  kiosk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h11l3 3v15H5zM9 9h6M9 13h6M9 17h4"/></svg>',
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  person2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
};
const CHEV = '<svg class="chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>';
const PLAY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>';

// Une ligne de liste groupée : icône ou vignette à gauche, titre et sous-titre, valeur et chevron à droite
function growHTML(o) {
  const attrs = o.attrs || '';
  const tag = o.tag || 'button';
  return '<' + tag + ' class="grow press' + (o.cls ? ' ' + o.cls : '') + '" ' + attrs + '>' + (o.lead || '') +
    '<span class="gl"><span class="gt"><b' + (o.strong ? ' class="strong"' : '') + '>' + o.title + '</b>' + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</span>' +
    (o.value != null && o.value !== '' ? '<span class="gv' + (o.valueOn ? ' on' : '') + '">' + o.value + '</span>' : '') + (o.chev === false ? '' : CHEV) + '</span></' + tag + '>';
}
const gsec = (head, rows, foot) => '<section class="gsec rise">' + (head ? '<h2 class="ghead">' + head + '</h2>' : '') + '<div class="glist">' + rows + '</div>' + (foot ? '<p class="gfoot">' + foot + '</p>' : '') + '</section>';
const ghead = (h) => h;
function citem(t, s, label, attrs, prog) {
  return '<button class="citem press" ' + attrs + '>' + covHTML(t, label, '', prog != null ? { prog } : null) + '<span class="t">' + esc(label) + '</span>' + (s ? '<span class="s">' + esc(s) + '</span>' : '') + '</button>';
}
function avatarHTML(h, size) {
  const face = heroFace(h);
  return '<span class="av" style="background:' + heroGrad(h.name, 150) + (size ? ';width:' + size + 'px;height:' + size + 'px' : '') + '">' + (face ? covHTML(face, '', '') : '') + '</span>';
}
function titlebar(title, right) {
  return '<div class="titlebar"><h1>' + esc(title) + '</h1>' + (right || '') + '</div>';
}
const settingsBtn = () => '<button class="gbtn press phone-only" data-tab="settings" aria-label="Réglages">' + IC.person2 + '</button>';

/* ---------- Toutes les parties ---------- */
const LPARTS = [['tout', 'Tout'], ['manga', 'Mangas'], ['comics', 'Comics'], ['livre', 'Livres']];
let LPART = ls.get('cpc:lpart', 'tout');
const libSeries = (p) => (p === 'tout' ? allSeries() : partSeries(p));
function lastReadAll() {
  let best = null;
  for (const id in POS) { const t = TOMES.get(id); if (t && (!best || POS[id].t > POS[best].t)) best = id; }
  if (!best) return null;
  const s = seriesOf(TOMES.get(best).s); if (!s) return null;
  const n = nextTome(s); if (n.done) return null;
  return { ...n, s };
}
// Les séries arrivées depuis la première visite : notées une fois, à la première fois qu'on les voit
const SEEN = ls.get('cpc:seen', {});
function recentSeries() {
  const all = allSeries(); if (!all.length) return [];
  const first = !Object.keys(SEEN).length; let ch = false;
  for (const s of all) if (!(s.id in SEEN)) { SEEN[s.id] = first ? 1 : Date.now(); ch = true; }
  if (ch) ls.set('cpc:seen', SEEN);
  return all.filter((s) => SEEN[s.id] > 1).sort((a, b) => SEEN[b.id] - SEEN[a.id]).slice(0, 14);
}

/* ---------- Accueil ---------- */
function renderAccueil() {
  const v = $('#v-home');
  let h = navbar({ title: 'Accueil', right: settingsBtn() }) + '<div class="page">' + titlebar('Accueil');
  h += installBanner() + statusBanner();
  if (!LIB && tokenOk()) h += '<div class="empty rise">' + (refreshing ? '<span style="display:flex;gap:10px;align-items:center"><span class="spin"></span>Chargement de ta bibliothèque…</span>' : 'Ta bibliothèque n’a pas pu être chargée. Vérifie ta connexion puis réessaie.<button class="btn sm press" data-act="refresh">Réessayer</button>') + '</div>';
  else if (!LIB) h += welcomeHTML();
  else {
    const lr = lastReadAll();
    if (lr) {
      const { t, p, s } = lr, pct = p ? Math.round(100 * (p.p + 1) / p.n) : 0, au = isAudio(t);
      const info = [s.title !== t.title ? s.title : '', p ? (au ? 'Il reste ' + fmtTime(p.n - p.p) : 'page ' + (p.p + 1) + ' sur ' + p.n) : t.sub].filter(Boolean).join(' · ');
      h += '<div class="resume rise"><button class="rcov press" data-open="' + t.id + '" aria-label="Ouvrir ' + esc(t.title) + '">' + covHTML(t, t.title) + '</button>' +
        '<div class="rtx"><span><span class="rk">' + (au ? 'Reprendre l’écoute' : 'Reprendre') + '</span><span class="rt">' + esc(t.title) + '</span><span class="rs">' + esc(info) + '</span></span>' +
        (p ? '<span class="rbar"><i style="width:' + pct + '%"></i></span>' : '') +
        '<button class="btn primary press" data-open="' + t.id + '">' + PLAY + '<span class="bt">' + (au ? 'Écouter' : 'Continuer') + '</span></button></div></div>';
    }
    // À suivre : ce qui vient après, série par série (la plus récemment lue d'abord)
    const nexts = [], lt = new Map(allSeries().map((s) => [s.id, lastTouched(s)]));
    for (const s of allSeries().filter((x) => lt.get(x.id)).sort((a, b) => lt.get(b.id) - lt.get(a.id))) {
      if (s.tomes.length < 2) continue;
      const n = nextTome(s); if (n.done) continue;
      const i = s.tomes.indexOf(n.t);
      for (const t of s.tomes.slice(i, i + 3)) if (!lr || t.id !== lr.t.id) nexts.push({ t, s });
    }
    if (nexts.length) h += '<section class="block rise"><div class="sechead"><h2>À suivre</h2></div><div class="crow">' +
      nexts.slice(0, 16).map(({ t, s }) => citem(t, s.title, t.title, 'data-open="' + t.id + '"', POS[t.id] && !isDone(t, POS[t.id]) ? Math.max(4, Math.round(100 * (POS[t.id].p + 1) / POS[t.id].n)) : null)).join('') + '</div></section>';
    const rec = recentSeries();
    if (rec.length) h += '<section class="block rise"><div class="sechead"><h2>Ajoutés récemment</h2></div><div class="crow">' +
      rec.map((s) => citem(coverTome(s), plural(s.tomes.length, unitOf(s) || 'tome'), s.title, 'data-series="' + s.id + '"')).join('') + '</div></section>';
    if (!lr && !nexts.length) {
      // première visite : quelques séries pour commencer
      const pick = allSeries().slice().sort((a, b) => b.tomes.length - a.tomes.length).slice(0, 12);
      if (pick.length) h += '<section class="block rise"><div class="sechead"><h2>Pour commencer</h2></div><div class="crow">' +
        pick.map((s) => citem(coverTome(s), plural(s.tomes.length, unitOf(s) || 'tome'), s.title, 'data-series="' + s.id + '"')).join('') + '</div></section>';
    }
    const wl = wishList().filter((w) => !ownedSid(w));
    if (wl.length) h += '<section class="block rise"><div class="sechead"><h2>Ma liste</h2><button class="link" data-tab="list">Tout voir</button></div><div class="crow">' +
      wl.slice(0, 12).map((w) => { keep(w); return '<button class="citem press" data-item="' + esc(w.key) + '">' + catCov(w) + '<span class="t">' + esc(w.title) + '</span><span class="s">' + esc(w.who || typeLabel(w.type)) + '</span></button>'; }).join('') + '</div></section>';
  }
  h += '</div>';
  v.innerHTML = h; hydrateCovers(v);
}

/* ---------- Bibliothèque ---------- */
function renderLib(r) {
  const v = $('#v-lib'), part = (r && r.p) || LPART, f = r && r.f;
  if (part !== LPART && !(r && r.f)) { LPART = part; ls.set('cpc:lpart', part); }
  let series = libSeries(part);
  const dl = f === 'dl';
  if (dl) series = series.filter((s) => seriesStats(s).pinned);
  const title = dl ? 'Téléchargés' : 'Bibliothèque';
  let h = navbar(dl ? { back: 'Bibliothèque', title } : { title, right: settingsBtn() }) + '<div class="page">' + titlebar(title);
  if (!dl) h += installBanner() + statusBanner();
  if (!LIB) { h += tokenOk() ? '<div class="empty rise"><span style="display:flex;gap:10px;align-items:center"><span class="spin"></span>Chargement de ta bibliothèque…</span></div>' : welcomeHTML(); v.innerHTML = h + '</div>'; return; }
  h += '<div class="seg rise" role="group" aria-label="Partie"><span class="thumb"></span>' + LPARTS.map(([k, l]) => '<button data-lpart="' + k + '" aria-pressed="' + (part === k) + '">' + l + '</button>').join('') + '</div>';
  if (!dl) {
    const comics = part === 'tout' || part === 'comics', cx = comics && partSeries('comics').length ? buildComics() : null;
    const nDl = libSeries(part).filter((s) => seriesStats(s).pinned).length, nWish = wishList().filter((w) => (part === 'tout' || w.type === part) && !ownedSid(w)).length;
    let rows = growHTML({ lead: IC.mark.replace('<svg', '<svg class="ic"'), title: 'Ma liste', value: nWish || '', attrs: 'data-tab="list"' }) +
      growHTML({ lead: IC.dl.replace('<svg', '<svg class="ic"'), title: 'Téléchargés', value: nDl || '', attrs: 'data-go="lib" data-f="dl"' });
    if (cx) {
      rows += growHTML({ lead: IC.chrono.replace('<svg', '<svg class="ic"'), title: 'Événements', value: cx.events.length, attrs: 'data-tab="chrono"' });
      if (cx.sagas.length) rows += growHTML({ lead: IC.saga.replace('<svg', '<svg class="ic"'), title: 'Sagas', value: cx.sagas.length, attrs: 'data-persos="saga"' });
      if (cx.kiosk.length) rows += growHTML({ lead: IC.kiosk.replace('<svg', '<svg class="ic"'), title: 'Kiosque', value: cx.kiosk.reduce((a, x) => a + x.items.length, 0), attrs: 'data-persos="kiosk"' });
    }
    h += gsec('Parcourir', rows);
    if (cx && cx.heroes.length) h += '<section class="block rise"><div class="sechead"><h2>Par personnage</h2><button class="link" data-persos="perso">Tout voir</button></div><div class="prow">' +
      cx.heroes.map((x) => '<button class="pitem press" data-hero="' + esc(x.name) + '">' + avatarHTML(x) + '<span>' + esc(x.name) + '</span></button>').join('') + '</div></section>';
  }
  if (!series.length) {
    h += '<div class="empty rise">' + (dl ? '<h2>Rien de téléchargé</h2><span>Les tomes téléchargés se lisent sans réseau. Télécharge-les depuis la page d’une série.</span>'
      : '<h2>Rien ici pour l’instant</h2><span>Range tes tomes dans Google Drive › <b>' + esc(ROOT.name) + '</b>, un dossier par série. Ils apparaîtront ici tout seuls.</span>') + '</div>';
  } else {
    const lt = new Map(series.map((s) => [s.id, lastTouched(s)]));
    const sorted = series.slice().sort((a, b) => (lt.get(b.id) - lt.get(a.id)) || natural(a.title, b.title));
    h += '<section class="block rise"><div class="sechead"><h2>Séries</h2><span class="note">' + plural(series.length, part === 'livre' ? 'livre' : 'série') + '</span></div><div class="sgrid">' +
      sorted.map((s) => { const st = seriesStats(s); return '<button class="card press" data-series="' + s.id + '">' + covHTML(coverTome(s), s.title, st.pinned ? '⤓ ' + st.pinned : '', st.started && st.done < st.n ? { prog: Math.max(4, Math.round(100 * st.done / st.n)) } : null) +
        '<span class="t">' + esc(s.title) + '</span><span class="s">' + esc(s.audio ? 'Livre audio' : plural(st.n, unitOf(s) || 'tome')) + '</span></button>'; }).join('') + '</div></section>';
  }
  h += '</div>';
  v.innerHTML = h; hydrateCovers(v); paintSegs(v);
  matchAll();
}

/* ---------- Listes : personnages, sagas, kiosque ---------- */
function renderPersos(r) {
  const v = $('#v-persos'), c = r.c || 'perso', cx = buildComics();
  const title = { perso: 'Personnages', saga: 'Sagas', kiosk: 'Kiosque' }[c];
  let h = navbar({ back: 'Bibliothèque', title }) + '<div class="page">' + titlebar(title);
  if (c === 'perso') {
    for (const p of PUBS) {
      const hs = cx.heroes.filter((x) => (x.pub === 'Marvel × DC' ? 'Marvel' : x.pub) === p); if (!hs.length) continue;
      h += gsec(esc(PUB_LABEL[p]), hs.map((x) => {
        let n = 0, done = 0; for (const s of x.items) { const st = seriesStats(s); n += st.n; done += st.done; }
        return growHTML({ lead: avatarHTML(x, 44), title: esc(x.name), sub: esc(plural(x.items.length, 'série') + ' · ' + plural(n, 'numéro') + (done ? ' · ' + done + ' lu' + (done > 1 ? 's' : '') : '')), attrs: 'data-hero="' + esc(x.name) + '"' });
      }).join(''));
    }
  } else {
    const shelves = c === 'saga' ? cx.sagas : cx.kiosk;
    h += gsec('', shelves.map((sh) => {
      const ys = sh.items.map(seriesYear).filter(Boolean), n = sh.items.reduce((a, s) => a + s.tomes.length, 0);
      const span = ys.length ? Math.min(...ys) + (Math.max(...ys) > Math.min(...ys) ? '–' + Math.max(...ys) : '') : '';
      return growHTML({ lead: '<span class="th">' + covHTML(coverTome(sh.items[0]), '', '') + '</span>', title: esc(sh.k), sub: esc([plural(sh.items.length, 'série'), plural(n, 'numéro'), span].filter(Boolean).join(' · ')), attrs: 'data-shelf="' + esc(sh.k) + '" data-cat="' + c + '"' });
    }).join(''));
  }
  v.innerHTML = h + '</div>'; hydrateCovers(v);
}

/* ---------- Chronologie ---------- */
// Les grands événements Marvel, dans l'ordre, avec le nombre de numéros de leur série principale.
// Ceux qui ne sont pas dans le Drive apparaissent quand même, pour savoir ce qui manque.
const MARVEL_EVENTS = [
  ['Contest of Champions', 1982, 3, 'Mark Gruenwald, Steven Grant, Bill Mantlo, John Romita Jr.'],
  ['Secret Wars (1984)', 1984, 12, 'Jim Shooter, Mike Zeck'],
  ['Secret Wars II', 1985, 9, 'Jim Shooter, Al Milgrom'],
  ['Infinity Gauntlet', 1991, 6, 'Jim Starlin, George Pérez, Ron Lim'],
  ['Infinity War', 1992, 6, 'Jim Starlin, Ron Lim'],
  ['Croisade cosmique', 1993, 6, 'Jim Starlin, Ron Lim'],
  ['DC vs Marvel', 1996, 4, 'Ron Marz, Peter David'],
  ['JLA / Avengers', 2003, 4, 'Kurt Busiek, George Pérez'],
  ['Avengers Disassembled', 2004, 4, 'Brian Michael Bendis, David Finch'],
  ['House of M', 2005, 8, 'Brian Michael Bendis, Olivier Coipel'],
  ['Civil War', 2006, 7, 'Mark Millar, Steve McNiven'],
  ['World War Hulk', 2007, 5, 'Greg Pak, John Romita Jr.'],
  ['Secret Invasion', 2008, 8, 'Brian Michael Bendis, Leinil Francis Yu'],
  ['Dark Reign', 2009, 0, ''],
  ['Siege', 2010, 4, 'Brian Michael Bendis, Olivier Coipel'],
  ['Fear Itself', 2011, 7, 'Matt Fraction, Stuart Immonen'],
  ['Avengers vs X-Men', 2012, 12, 'Bendis, Aaron, Brubaker, Fraction, Hickman'],
  ['Age of Ultron', 2013, 10, 'Brian Michael Bendis, Bryan Hitch'],
  ['Infinity', 2013, 6, 'Jonathan Hickman, Jim Cheung, Jerome Opeña'],
  ['Original Sin', 2014, 8, 'Jason Aaron, Mike Deodato'],
  ['Spider-Verse', 2014, 0, 'Dan Slott, Olivier Coipel'],
  ['Secret Wars', 2015, 9, 'Jonathan Hickman, Esad Ribić'],
  ['Civil War II', 2016, 9, 'Brian Michael Bendis, David Marquez'],
  ['The Clone Conspiracy', 2016, 5, 'Dan Slott, Jim Cheung'],
  ['Inhumans vs X-Men', 2016, 7, 'Charles Soule, Jeff Lemire, Leinil Francis Yu'],
  ['Monsters Unleashed', 2017, 5, 'Cullen Bunn, Steve McNiven'],
  ['Secret Empire', 2017, 11, 'Nick Spencer'],
  ['Infinity Wars', 2018, 6, 'Gerry Duggan, Mike Deodato Jr.'],
  ['Spider-Geddon', 2018, 6, 'Christos Gage, Jorge Molina'],
  ['War of the Realms', 2019, 6, 'Jason Aaron, Russell Dauterman'],
  ['Absolute Carnage', 2019, 5, 'Donny Cates, Ryan Stegman'],
  ['House of X', 2019, 12, 'Jonathan Hickman, Pepe Larraz, R. B. Silva'],
  ['King in Black', 2020, 5, 'Donny Cates, Ryan Stegman']
];
// Les numéros qui manquent dans une série : les absents notés dans l'ordre de lecture (.txt), puis les trous de numérotation
function missingOf(s) {
  const out = (s.notes || []).map((n) => ({ title: n.title, part: n.part || '' }));
  const groups = new Map();
  for (const t of s.tomes) {
    const m = String(t.title).match(/^(N°|Tome|Hors-série|Spécial|#)\s*(\d+)$/); if (!m) continue;
    const k = (t.part || '') + '|' + m[1];
    if (!groups.has(k)) groups.set(k, { part: t.part || '', pre: m[1], nums: new Set() });
    groups.get(k).nums.add(+m[2]);
  }
  for (const g of groups.values()) {
    const nums = [...g.nums], max = Math.max(...nums), min = Math.min(...nums);
    if (max - Math.min(min, 1) > 400) continue;
    for (let i = Math.min(min, 1); i <= max; i++) if (!g.nums.has(i) && !(i === 0)) out.push({ title: g.pre + (g.pre === '#' ? '' : ' ') + i, part: g.part, gap: true });
  }
  return out;
}
function entryState(list) {
  let n = 0, done = 0, started = 0, last = 0;
  for (const s of list) { const st = seriesStats(s); n += st.n; done += st.done; started += st.started; last = Math.max(last, lastTouched(s)); }
  return { n, done, last, state: n && done === n ? 'lu' : started ? 'cours' : '' };
}
// Un fil : « Univers Marvel » (tous les grands événements) ou un héros (ses séries et ses événements), dans l'ordre des années
function chronoFil(fil) {
  const cx = buildComics(), out = [];
  if (fil === 'marvel') {
    const seen = new Set();
    for (const [name, year, core, by] of MARVEL_EVENTS) {
      const ev = cx.evByKey.get(nrmKey(name)); seen.add(nrmKey(name));
      out.push(chronoEntry({ name, year, core, by, ev }));
    }
    for (const ev of cx.events) if (!seen.has(ev.key) && ev.pub !== 'DC') out.push(chronoEntry({ name: ev.name, year: ev.year, core: 0, by: (EVENT_INFO[ev.name] || {}).by || '', ev }));
  } else {
    const h = cx.heroes.find((x) => x.name === fil); if (!h) return chronoFil('marvel');
    const evs = cx.events.filter((e) => e.heroes.includes(h.name) || e.versions.some((s) => h.items.includes(s)));
    const inEv = new Set(evs.flatMap((e) => e.versions.map((s) => s.id)));
    for (const s of h.items) if (!inEv.has(s.id)) out.push(chronoEntry({ name: s.title, year: seriesYear(s), series: s }));
    for (const ev of evs) { const m = MARVEL_EVENTS.find((x) => nrmKey(x[0]) === ev.key); out.push(chronoEntry({ name: ev.name, year: ev.year, core: m ? m[2] : 0, by: (EVENT_INFO[ev.name] || {}).by || '', ev })); }
  }
  return out.filter((e) => e.year).sort((a, b) => a.year - b.year || (a.kind === 'Événement') - (b.kind === 'Événement') || natural(a.name, b.name));
}
function chronoEntry(o) {
  if (o.series) {
    const s = o.series, st = entryState([s]), miss = missingOf(s);
    return { key: 's:' + s.id, name: o.name, year: o.year, kind: s.mag ? 'Magazine' : 'Série', have: s.tomes.length, miss: miss.length, st, series: s, go: 'data-series="' + s.id + '"' };
  }
  if (o.ev) {
    const s = evVersion(o.ev), st = entryState(o.ev.versions), miss = missingOf(s);
    return { key: 'e:' + o.ev.key, name: o.name, year: o.year, kind: 'Événement', have: o.ev.n, miss: miss.length, st, ev: o.ev, core: o.core, by: o.by, go: 'data-event="' + o.ev.key + '"' };
  }
  return { key: 'm:' + nrmKey(o.name), name: o.name, year: o.year, kind: o.core ? 'Événement' : 'Période', have: 0, miss: o.core, absent: true, st: { n: 0, done: 0, last: 0, state: '' }, core: o.core, by: o.by, go: 'data-absent="' + esc(o.name) + '"' };
}
let CHFIL = ls.get('cpc:chfil', 'marvel'), CHOLD = false;
const filLabel = (f) => (f === 'marvel' ? 'Univers Marvel' : f);
function chronoRowHTML(e) {
  const sub = [e.kind, e.absent ? (e.core ? plural(e.core, 'numéro') : '') : plural(e.have, 'numéro') + ' dans ton Drive'].filter(Boolean).join(' · ');
  const extra = e.absent ? ' · <em>absent de ton Drive</em>' : e.miss ? ' · <em>' + e.miss + ' manquant' + (e.miss > 1 ? 's' : '') + '</em>' : '';
  return growHTML({ lead: '<span class="yr">' + e.year + '</span><span class="sdot ' + e.st.state + '"></span>', title: esc(e.name), strong: e.kind === 'Événement', sub: esc(sub) + extra, attrs: e.go + (e.absent ? '' : ''), cls: e.absent ? 'missing' : '' });
}
function renderChrono() {
  const v = $('#v-chrono');
  let h = navbar({ title: 'Chronologie', right: settingsBtn() }) + '<div class="page">';
  if (!LIB || !partSeries('comics').length) {
    v.innerHTML = h + titlebar('Chronologie') + '<div class="empty rise"><h2>Pas encore de comics</h2><span>La chronologie suit les grands événements et les séries de tes héros, à partir des comics de ton Drive.</span></div></div>'; return;
  }
  const cx = buildComics();
  if (CHFIL !== 'marvel' && !cx.heroes.some((x) => x.name === CHFIL)) CHFIL = 'marvel';
  const list = chronoFil(CHFIL);
  // où on en est : la dernière entrée lue, sinon la première du Drive
  const owned = list.filter((e) => !e.absent);
  const here = owned.slice().sort((a, b) => b.st.last - a.st.last)[0];
  const cur = here && here.st.last ? here : owned.find((e) => e.st.state !== 'lu') || owned[0];
  let tot = 0, done = 0, miss = 0;
  for (const e of list) { tot += e.absent ? e.core : e.st.n; done += e.st.done; miss += e.miss; }
  h += '<div style="display:flex;flex-direction:column;gap:12px">' + titlebar('Chronologie') +
    '<button class="fil press" data-act="chfil" aria-haspopup="menu">' + esc(filLabel(CHFIL)) + IC.down + '</button></div>';
  h += '<div class="chsplit"><div class="chside">';
  if (cur) {
    const tgt = cur.ev ? evVersion(cur.ev) : cur.series, n = tgt ? nextTome(tgt) : null;
    h += '<div class="here rise"><span style="display:flex;flex-direction:column;gap:4px"><span class="hk">' + (cur.st.last ? 'Tu en es à' : 'Pour commencer') + '</span><span class="ht">' + esc(cur.name) + '</span><span class="hs">' + esc(cur.kind + ' · ' + cur.year) + '</span></span>' +
      '<span style="display:flex;flex-direction:column;gap:6px"><span class="hb"><i style="width:' + (tot ? Math.max(1, Math.round(100 * done / tot)) : 0) + '%"></i></span>' +
      '<span class="hn">' + done + ' lu' + (done > 1 ? 's' : '') + ' sur ' + tot + (miss ? ' · <em>' + miss + ' manquant' + (miss > 1 ? 's' : '') + '</em>' : '') + '</span></span>' +
      (n ? '<button class="btn primary press" data-open="' + n.t.id + '">' + PLAY + '<span class="bt">' + esc(n.label + ' · ' + (cur.ev ? n.t.title : n.t.title)) + '</span></button>' : '') + '</div>';
  }
  h += '</div><div class="chlist">';
  // les périodes, par décennie ; celles d'avant la position actuelle restent repliées
  const dec = (y) => Math.floor(y / 10) * 10, curDec = cur ? dec(cur.year) : 0;
  const groups = new Map(); for (const e of list) { const d = dec(e.year); if (!groups.has(d)) groups.set(d, []); groups.get(d).push(e); }
  const older = [...groups.keys()].filter((d) => d < curDec - 0 && curDec);
  if (older.length && !CHOLD) {
    const n = older.reduce((a, d) => a + groups.get(d).length, 0);
    h += '<div class="glist rise">' + growHTML({ title: 'Avant ' + curDec, value: plural(n, CHFIL === 'marvel' ? 'événement' : 'titre'), attrs: 'data-act="chold"' }) + '</div>';
  }
  for (const [d, es] of groups) {
    if (!CHOLD && older.includes(d)) continue;
    h += gsec('Années ' + d, es.map(chronoRowHTML).join(''));
  }
  h += '</div></div></div>';
  v.innerHTML = h; hydrateCovers(v);
}
function openFilMenu(btn) {
  const cx = buildComics(), r = btn.getBoundingClientRect();
  const fils = ['marvel', ...cx.heroes.filter((x) => !x.other).slice(0, 12).map((x) => x.name)];
  const m = document.createElement('div'); m.className = 'menuscrim';
  m.innerHTML = '<div class="menu" role="menu" style="left:' + Math.max(16, Math.min(r.left, innerWidth - 276)) + 'px;top:' + Math.min(r.bottom + 8, innerHeight - 60) + 'px;max-height:' + Math.max(200, innerHeight - r.bottom - 40) + 'px;overflow-y:auto">' +
    fils.map((f) => '<button role="menuitemradio" aria-checked="' + (f === CHFIL) + '" data-chfil="' + esc(f) + '"><span class="ck">' + (f === CHFIL ? '✓' : '') + '</span>' + esc(filLabel(f)) + '</button>').join('') + '</div>';
  document.body.appendChild(m);
  m.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chfil]');
    if (b) { CHFIL = b.dataset.chfil; ls.set('cpc:chfil', CHFIL); CHOLD = false; renderChrono(); $('#v-chrono').scrollTop = 0; }
    m.remove();
  });
}

/* ---------- Un événement absent du Drive ---------- */
function renderAbsent(r) {
  const v = $('#v-arc'), m = MARVEL_EVENTS.find((x) => x[0] === r.n);
  if (!m) { go({ v: 'chrono' }, true); return; }
  const [name, year, core, by] = m, key = 'miss:' + nrmKey(name), on = wishOn(key);
  let h = navbar({ back: 'Chronologie', title: name }) + '<div class="page">' +
    '<div style="display:flex;flex-direction:column;gap:6px">' + titlebar(name) + '<span class="lede" style="margin-top:0">' + esc([core ? 'Événement' : 'Période', year, by].filter(Boolean).join(' · ')) + '</span></div>' +
    '<div class="stats3 rise"><div><b>' + (core || '—') + '</b><span>numéros</span></div><div><b>0</b><span>dans ton Drive</span></div><div><b class="on">' + (core || '—') + '</b><span>manquants</span></div></div>' +
    '<button class="btn ' + (on ? 'tint' : 'primary') + ' press" data-absentwish="' + esc(name) + '">' + (on ? '✓ Dans Ma liste' : 'Ajouter à Ma liste') + '</button>';
  if (core) h += gsec('Série principale', Array.from({ length: core }, (_, i) => growHTML({ lead: '<span class="num">' + (i + 1) + '</span><span class="th none"></span>', title: esc(name.replace(/\s*\(\d{4}\)$/, '') + ' #' + (i + 1)), sub: 'Pas dans ton Drive', chev: false, cls: 'missing', tag: 'div' })).join(''),
    'Ajoute les fichiers dans ton Drive, dans un dossier « ' + esc(name) + ' » : ils apparaîtront ici à leur place.');
  else h += '<p class="gfoot rise" style="margin:0">' + esc(name) + ' est une période plutôt qu’une série : elle regroupe des numéros de plusieurs séries.</p>';
  v.innerHTML = h + '</div>';
}

/* SuGoy — les comics par Personnage, par Événement et en Collections.
   Une fiche par héros, une fiche par événement qui réunit toutes ses versions (épisodes, albums, magazines du kiosque),
   et le fil des événements : ce qu'il faut lire avant, ce qui vient ensuite. */

const HERO_COLORS = {
  'Spider-Man': ['#e23a3a', '#a3162a', '#1f3fa8'], 'X-Men': ['#f7c948', '#d4892a', '#1d2b64'], 'Avengers': ['#4f86f0', '#2643a6', '#141a3d'],
  'Venom': ['#4a4a55', '#1c1c22', '#050507'], 'Deadpool': ['#e0303f', '#8f1222', '#2a0610'], 'Thor': ['#8fc2ff', '#3f66c9', '#1a2160'],
  'Moon Knight': ['#c9ccd6', '#6c7080', '#22242c'], 'Wolverine': ['#f2c230', '#c48a1c', '#233c8f'], 'Hulk': ['#6fcf4f', '#2f8a36', '#3a1f6b'],
  'Fantastic Four': ['#3b8cf0', '#1d4fa8', '#0d1f4a'], 'Cosmique': ['#9a6cff', '#4b2aa6', '#140c38'], 'Iron Man': ['#f2b33d', '#d0402f', '#5a1210'],
  'Captain America': ['#4f7fe0', '#b8283a', '#1a2350'], 'Daredevil': ['#d8333f', '#7a0f1c', '#1c0408'], 'Doctor Strange': ['#3fb0c9', '#6a2fa8', '#1a0d33'],
  'Ghost Rider': ['#ff8a2a', '#b8321a', '#1a0c08'], 'Punisher': ['#6b6b78', '#2a2a32', '#08080a'], 'Batman': ['#5b6070', '#22252e', '#08090c'],
  'The Flash': ['#f5c430', '#d42e2e', '#5c0d0d'], 'Superman': ['#3f7be0', '#c8262f', '#1b1f4d'], 'Invincible': ['#ffd84a', '#f0a830', '#2457c5'],
  'Prowler': ['#8a6ad6', '#3a2a7a', '#0d0a1f']
};
const heroGrad = (h, deg) => {
  const c = HERO_COLORS[h]; if (c) return 'linear-gradient(' + (deg || 155) + 'deg, ' + c[0] + ' 0%, ' + c[1] + ' 50%, ' + c[2] + ' 100%)';
  const [a, b] = hue(h); return 'linear-gradient(' + (deg || 155) + 'deg, ' + a + ', ' + b + ')';
};

// Auteurs (scénario, dessin) et liens entre événements
const EVENT_INFO = {
  'House of M': { by: 'Brian Michael Bendis, Olivier Coipel' },
  'Civil War': { by: 'Mark Millar, Steve McNiven' },
  'World War Hulk': { by: 'Greg Pak, John Romita Jr.' },
  'Secret Invasion': { by: 'Brian Michael Bendis, Leinil Francis Yu' },
  'Siege': { by: 'Brian Michael Bendis, Olivier Coipel' },
  'Fear Itself': { by: 'Matt Fraction, Stuart Immonen' },
  'Avengers vs X-Men': { by: 'Bendis, Aaron, Brubaker, Fraction, Hickman' },
  'Age of Ultron': { by: 'Brian Michael Bendis, Bryan Hitch' },
  'Infinity': { by: 'Jonathan Hickman, Jim Cheung, Jerome Opeña' },
  'Original Sin': { by: 'Jason Aaron, Mike Deodato' },
  'Spider-Verse': { by: 'Dan Slott, Olivier Coipel' },
  'Secret Wars': { by: 'Jonathan Hickman, Esad Ribić' },
  'Civil War II': { by: 'Brian Michael Bendis, David Marquez' },
  'The Clone Conspiracy': { by: 'Dan Slott, Jim Cheung' },
  'Inhumans vs X-Men': { by: 'Charles Soule, Jeff Lemire, Leinil Francis Yu' },
  'Monsters Unleashed': { by: 'Cullen Bunn, Steve McNiven' },
  'Secret Empire': { by: 'Nick Spencer' },
  'Spider-Geddon': { by: 'Christos Gage, Jorge Molina' },
  'Infinity Wars': { by: 'Gerry Duggan, Mike Deodato Jr.' },
  'War of the Realms': { by: 'Jason Aaron, Russell Dauterman' },
  'Absolute Carnage': { by: 'Donny Cates, Ryan Stegman', before: [/^Venom \(Cates\)$/] },
  'House of X': { by: 'Jonathan Hickman, Pepe Larraz' },
  'King in Black': { by: 'Donny Cates, Ryan Stegman', before: [/^Venom \(Cates\)$/] },
  'Croisade cosmique': { by: 'Jim Starlin, Ron Lim' },
  'DC vs Marvel': { by: 'Ron Marz, Peter David' },
  'JLA / Avengers': { by: 'Kurt Busiek, George Pérez' }
};
// Les fils de lecture : chaque événement mène au suivant de son fil
const EVENT_CHAINS = [
  ['House of M', 'Civil War', 'World War Hulk', 'Secret Invasion', 'Dark Reign', 'Siege', 'Fear Itself', 'Avengers vs X-Men', 'Age of Ultron', 'Infinity', 'Original Sin', 'Secret Wars', 'Civil War II', 'Secret Empire', 'Infinity Wars', 'War of the Realms'],
  ['Spider-Verse', 'The Clone Conspiracy', 'Spider-Geddon'],
  ['Absolute Carnage', 'King in Black'],
  ['Avengers vs X-Men', 'Inhumans vs X-Men', 'House of X']
];
// Deux versions d'une même histoire, réunies sur la fiche d'un héros
const ALIASES = [[/^Ultimate Spider-Man$/, /^Ultimate Spider-Man \(magazine\)$/], [/^Venom \(Cates\)$/, /^Fresh Start - Venom$/]];
const START = { 'Spider-Man': /^Ultimate Spider-Man$/, 'X-Men': /^Astonishing X-Men$/, 'Venom': /^Venom \(Cates\)$/, 'Avengers': /^All-New, All-Different Avengers$/, 'Deadpool': /^Deadpool \(2015\)$/ };

/* ---------- Éditeurs : Marvel, DC et les autres ---------- */
// L'éditeur vient du dossier du Drive (Comics › DC › Batman, Marvel › Kiosque…), sinon du héros ou du titre
const PUBS = ['Marvel', 'DC', 'Autres'], PUB_LABEL = { Marvel: 'Marvel', DC: 'DC Comics', Autres: 'Autres éditeurs', 'Marvel × DC': 'Marvel × DC' };
const DC_RE = /\b(batman|superman|wonder woman|justice league|jla|green lantern|aquaman|the flash|flash point|flashpoint|joker|harley quinn|teen titans|nightwing|catwoman|shazam|watchmen|sandman|swamp thing|suicide squad|green arrow|supergirl|robin|darkseid|killing joke|dark knight|new 52|rebirth)\b/i;
const CROSS_RE = /\b(dc\s*vs\.?\s*marvel|marvel\s*vs\.?\s*dc|jla\s*\/?\s*avengers|avengers\s*\/\s*jla|amalgam|marvel\s*\/\s*dc|dc\s*\/\s*marvel)\b/i;
// Image, Dark Horse, Dynamite… : ni Marvel ni DC
const OTHER_RE = /\b(invincible|spawn|hellboy|walking dead|savage dragon|witchblade|the boys|saga|kick-ass|sin city|usagi|tmnt|tortues ninja|chew|east of west|paper girls|black hammer|radiant black|monstress)\b/i;
const DC_HEROES = new Set(['Batman', 'Superman', 'The Flash', 'Wonder Woman', 'Justice League', 'Green Lantern', 'Aquaman']);
function pubOf(s) {
  if (CROSS_RE.test(s.title)) return 'Marvel × DC';
  const segs = String(s.path || '').split('›').map((x) => x.trim().toLowerCase());
  if (segs.some((x) => /^dc( comics)?$/.test(x))) return 'DC';
  if (segs.some((x) => /^marvel\b/.test(x))) return 'Marvel';
  if (DC_RE.test(s.title)) return 'DC';
  if (OTHER_RE.test(s.title)) return 'Autres';
  const h = heroOf(s.title); if (h && !/^Autres/.test(h)) return DC_HEROES.has(h) ? 'DC' : OTHER_RE.test(h) ? 'Autres' : 'Marvel';
  return 'Autres';
}
const mainPub = (list) => { const c = {}; for (const s of list) { const p = pubOf(s); c[p] = (c[p] || 0) + 1; } return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || 'Autres'; };
const pubCls = (p) => (p === 'DC' ? 'dc' : p === 'Marvel' ? 'mv' : p === 'Marvel × DC' ? 'x' : 'ot');
const pubHead = (p) => '<h2 class="pubh"><i class="pm p-' + pubCls(p) + '"></i>' + esc(PUB_LABEL[p] || p) + '</h2>';
const pubTag = (p) => '<span class="pub p-' + pubCls(p) + '">' + esc(PUB_LABEL[p] || p) + '</span>';

let CXC = null;
function buildComics() {
  const series = partSeries('comics');
  const key = (LIB && LIB.at) + ':' + series.length + ':' + Object.keys(MATCH).length;
  if (CXC && CXC.key === key) return CXC;
  const cx = comicsIndex(series), cat = (k) => (cx.cats.find((c) => c.k === k) || { shelves: [] }).shelves;
  // versions réunies : la seconde disparaît des listes, la première l'annonce
  const alt = new Map(), hidden = new Set();
  for (const [a, b] of ALIASES) {
    const sa = series.find((s) => a.test(s.title)), sb = series.find((s) => b.test(s.title));
    if (sa && sb) { alt.set(sa.id, sb.id); alt.set(sb.id, sa.id); hidden.add(sb.id); }
  }
  const heroes = [];
  for (const sh of cat('perso')) {
    const items = sh.items.filter((s) => !hidden.has(s.id)); if (!items.length) continue;
    if (!/^Autres/.test(sh.k)) { heroes.push({ name: sh.k, items, pub: mainPub(items) }); continue; }
    // « Autres héros » : un groupe par éditeur
    const by = new Map(); for (const x of items) { const p = pubOf(x) === 'DC' ? 'DC' : pubOf(x) === 'Autres' ? 'Autres' : 'Marvel'; if (!by.has(p)) by.set(p, []); by.get(p).push(x); }
    for (const [p, list] of by) heroes.push({ name: by.size > 1 && p !== 'Marvel' ? sh.k + ' (' + PUB_LABEL[p] + ')' : sh.k, items: list, pub: p, other: true });
  }
  heroes.sort((a, b) => (!!a.other - !!b.other) || b.items.length - a.items.length || natural(a.name, b.name));
  // événements : toutes les séries d'un même événement deviennent ses versions
  const evs = new Map();
  for (const s of series) {
    if (s.audio || s.book) continue;
    const e = s.event ? (eventOf(s.ev || s.title) || { name: s.title.replace(/\s*\((magazine|\d{4})\)\s*$/, '') }) : eventOf(s.title);
    if (!e) continue;
    const k = nrmKey(e.name);
    if (!evs.has(k)) evs.set(k, { key: k, name: e.name, year: e.year || null, versions: [] });
    evs.get(k).versions.push(s);
  }
  const events = [...evs.values()];
  for (const ev of events) {
    ev.year = ev.year || Math.min(...ev.versions.map((s) => seriesYear(s) || 9999));
    if (ev.year === 9999) ev.year = null;
    ev.versions.sort((a, b) => (!!a.mag - !!b.mag) || b.tomes.length - a.tomes.length);
    // une version nommée après l'événement (« Secret Wars (2015) - Avengers par Hickman ») porte ce nom-là
    const tail = (s) => { const m = s.title.match(/^.*?(?:\(\d{4}\))?\s+[-–:]\s+(.+)$/); return m && eventOf(s.title) && !eventOf(m[1]) ? m[1].trim() : ''; };
    const labs = ev.versions.map((s) => (s.mag ? 'Magazines Panini' : tail(s) || (!s.event && s.tomes.length && s.tomes.every((t) => t.kind === 'pdf') ? 'Albums' : 'Épisodes')));
    ev.labels = labs.map((l, i) => (labs.indexOf(l) !== labs.lastIndexOf(l) ? l + ' · ' + ev.versions[i].title : l));
    ev.n = ev.versions.reduce((a, s) => a + s.tomes.length, 0);
    ev.heroes = eventHeroes(ev);
    ev.pub = CROSS_RE.test(ev.name) || ev.versions.some((x) => pubOf(x) === 'Marvel × DC') ? 'Marvel × DC' : mainPub(ev.versions);
  }
  events.sort((a, b) => (a.year || 9999) - (b.year || 9999) || natural(a.name, b.name));
  CXC = { key, heroes, events, evByKey: new Map(events.map((e) => [e.key, e])), alt, hidden, sagas: cat('saga'), kiosk: cat('kiosk') };
  return CXC;
}
// Les héros d'un événement : ceux que nomment ses numéros, ses tie-ins et son titre
function eventHeroes(ev) {
  const cnt = new Map(), add = (x, w) => { const h = heroOf(x); if (h && !/^Autres/.test(h)) cnt.set(h, (cnt.get(h) || 0) + w); };
  add(ev.name, 5);
  for (const s of ev.versions) { for (const t of s.tomes) { add(t.title, 1); if (t.part) add(t.part.split(' · ').slice(1).join(' '), 1); add(t.sub || '', 1); } }
  return [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0]);
}
const eventOfSeries = (s) => { const cx = buildComics(); return cx.events.find((e) => e.versions.includes(s)) || null; };
function evStats(ev) {
  let n = 0, done = 0, started = 0, last = 0;
  for (const s of ev.versions) { const st = seriesStats(s); n += st.n; done += st.done; started += st.started; const lt = lastTouched(s); if (lt > last) last = lt; }
  const full = ev.versions.some((s) => { const st = seriesStats(s); return st.n && st.done === st.n; });
  return { n, done, started, last, full, state: full ? 'lu' : started ? 'cours' : '' };
}
function kindOfSeries(s) { return s.mag ? 'Magazine' : s.event || eventOf(s.title) ? 'Événement' : s.tomes.length && s.tomes.every((t) => t.kind === 'pdf') ? 'Albums' : 'Épisodes'; }
// garde « X-Men » ou « Spider-Man » sur une seule ligne quand le nom passe à la ligne
const keepWords = (x) => x.split(' ').map((w) => (/\S-\S/.test(w) ? '<span class="nw">' + esc(w) + '</span>' : esc(w))).join(' ');
const lowFirst = (x) => x.charAt(0).toLowerCase() + x.slice(1);
const KIND_CLS = { Magazine: 'k-mag', Événement: 'k-ev', Albums: 'k-alb', Épisodes: 'k-ep' };

/* ---------- Avant / Ensuite ---------- */
function eventLinks(ev) {
  const cx = buildComics(), info = EVENT_INFO[ev.name] || {}, before = [], after = [];
  const have = (name) => cx.evByKey.get(nrmKey(name));
  for (const b of info.before || []) {
    if (typeof b === 'string') { const e = have(b); if (e) before.push({ ev: e }); }
    else { const s = partSeries('comics').find((x) => b.test(x.title) && !ev.versions.includes(x)); if (s) before.push({ s }); }
  }
  for (const ch of EVENT_CHAINS) {
    const i = ch.indexOf(ev.name); if (i < 0) continue;
    for (let j = i - 1; j >= 0; j--) { const e = have(ch[j]); if (e) { if (!before.some((x) => x.ev === e)) before.push({ ev: e }); break; } }
    for (let j = i + 1; j < ch.length; j++) { const e = have(ch[j]); if (e) { if (!after.some((x) => x.ev === e)) after.push({ ev: e }); break; } }
  }
  if (!after.length) { const i = cx.events.indexOf(ev), nx = cx.events[i + 1]; if (nx) after.push({ ev: nx, loose: true }); }
  return { before: before.slice(0, 3), after: after.slice(0, 2) };
}
function linkCard(x, kind) {
  if (x.ev) {
    const st = evStats(x.ev), s = x.ev.versions[0];
    return '<button class="lnk press" data-event="' + x.ev.key + '">' + covHTML(coverTome(s), x.ev.name, '', { cls: 'sm' }) +
      '<span class="tx"><span class="k">' + kind + '</span><span class="t">' + esc(x.ev.name) + '</span><span class="s">' + esc([x.ev.year, st.full ? 'lu' : st.started ? 'en cours' : plural(x.ev.n, 'numéro')].filter(Boolean).join(' · ')) + '</span></span>' + I.chev + '</button>';
  }
  const st = seriesStats(x.s);
  return '<button class="lnk press" data-series="' + x.s.id + '">' + covHTML(coverTome(x.s), x.s.title, '', { cls: 'sm' }) +
    '<span class="tx"><span class="k">' + kind + '</span><span class="t">' + esc(x.s.title) + '</span><span class="s">' + esc([yearsLabel(x.s), st.done === st.n && st.n ? 'lu' : st.done + ' lu' + (st.done > 1 ? 's' : '') + ' sur ' + st.n].filter(Boolean).join(' · ')) + '</span></span>' + I.chev + '</button>';
}

/* ---------- Ordre de lecture d'une version ---------- */
const PHASE_NAMES = { 'main event': 'L’événement', 'événement': 'L’événement', 'evenement': 'L’événement', 'prélude': 'Prélude', 'prelude': 'Prélude', 'prérequis conseillé': 'Avant de lire', 'prerequis conseille': 'Avant de lire', 'tie-ins': 'Tie-ins', 'épilogue': 'Épilogue' };
function phasesOf(s) {
  const seq = [], byAfter = new Map(), headNotes = [];
  for (const n of s.notes || []) { if (n.after) { if (!byAfter.has(n.after)) byAfter.set(n.after, []); byAfter.get(n.after).push(n); } else headNotes.push(n); }
  for (const n of headNotes) seq.push({ note: n, part: n.part || '' });
  for (const t of s.tomes) { seq.push({ t, part: t.part || '' }); for (const n of byAfter.get(t.id) || []) seq.push({ note: n, part: n.part || t.part || '' }); }
  const phases = [], idx = new Map();
  for (const x of seq) {
    const [m, ...rest] = x.part.split(' · '), k = (m || '').trim().toLowerCase();
    const title = PHASE_NAMES[k] || m || 'L’événement';
    if (!idx.has(title)) { idx.set(title, phases.length); phases.push({ title, rows: [] }); }
    phases[idx.get(title)].rows.push({ ...x, sub: rest.join(' · ') });
  }
  // une très longue partie est découpée en tranches de 12 pour rester lisible
  const out = [];
  for (const p of phases) {
    if (p.rows.length <= 24) { out.push(p); continue; }
    for (let i = 0; i < p.rows.length; i += 12) out.push({ title: p.title, slice: (i + 1) + ' à ' + Math.min(p.rows.length, i + 12) + ' sur ' + p.rows.length, rows: p.rows.slice(i, i + 12) });
  }
  for (const p of out) {
    const ts = p.rows.filter((r) => r.t);
    p.n = p.rows.length; p.missing = p.rows.length - ts.length;
    p.done = ts.filter((r) => isDone(r.t, POS[r.t.id])).length;
    p.cur = ts.some((r) => POS[r.t.id] && !isDone(r.t, POS[r.t.id]));
  }
  return out;
}
const EVOPEN = {};
function phaseHTML(ev, s, p, i, wideMode) {
  const k = ev.key + ':' + s.id, open = wideMode || (EVOPEN[k] ? EVOPEN[k].has(i) : p.cur || (!p.done && i === firstOpen(ev, s)));
  const meta = [plural(p.n, 'numéro'), p.done ? p.done + ' lu' + (p.done > 1 ? 's' : '') : '', p.missing ? '<em>' + p.missing + ' manquant' + (p.missing > 1 ? 's' : '') + '</em>' : ''].filter(Boolean).join(' · ');
  let rows = '', sub = null;
  if (open) {
    const list = wideMode && !(EVOPEN[k] && EVOPEN[k].has(i)) ? p.rows.slice(0, 8) : p.rows;
    for (const r of list) {
      if (r.sub !== sub) { sub = r.sub; if (sub) rows += '<div class="gsub">' + esc(sub) + '</div>'; }
      rows += r.t ? tomeRowHTML(r.t) : missRow(r.note.title);
    }
    if (list.length < p.rows.length) rows += '<button class="gmore press" data-phase="' + i + '" data-ek="' + k + '">Voir les ' + p.rows.length + ' numéros</button>';
  }
  const head = '<button class="grow press phead' + (p.cur ? ' cur' : '') + '" data-phase="' + i + '" data-ek="' + k + '" aria-expanded="' + open + '"' + (wideMode ? ' disabled' : '') + '><span class="pnum">' + (i + 1) + '</span>' +
    '<span class="gl"><span class="gt"><b class="strong">' + esc(p.title + (p.slice ? ' · ' + p.slice : '')) + '</b><small>' + meta + '</small></span>' + (wideMode ? '' : CHEV) + '</span></button>';
  return '<section class="gsec"><div class="glist tomes phase' + (open ? ' open' : '') + '">' + head + rows + '</div></section>';
}
const missRow = (title) => '<div class="tome note"><span class="th none"></span><span class="tx"><span class="t">' + esc(title) + '</span><span class="s">Pas dans ton Drive</span></span></div>';
function firstOpen(ev, s) { const ps = phasesOf(s); const i = ps.findIndex((p) => p.cur); return i >= 0 ? i : Math.max(0, ps.findIndex((p) => p.done < p.n - p.missing)); }

/* ---------- Fiche d'un événement ---------- */
const EVVER = ls.get('cpc:evver', {});
function evVersion(ev) { const id = EVVER[ev.key]; return ev.versions.find((s) => s.id === id) || ev.versions.find((s) => seriesStats(s).started) || ev.versions[0]; }
let EVF = 'tout';
function eventDetailHTML(ev, mode) {
  const s = evVersion(ev), vi = ev.versions.indexOf(s), info = EVENT_INFO[ev.name] || {}, n = nextTome(s), wideMode = mode === 'wide';
  const st = seriesStats(s), miss = missingOf(s), have = s.tomes.length;
  const kick = ['Événement', ev.pub !== 'Marvel' ? PUB_LABEL[ev.pub] || ev.pub : '', ev.year].filter(Boolean).join(' · ');
  const stat = (b, l, on) => '<div><b' + (on ? ' class="on"' : '') + '>' + b + '</b><span>' + l + '</span></div>';
  let head = '<div class="shero rise"><div class="scov">' + covHTML(coverTome(s), ev.name) + '</div><div class="stx"><span class="kick">' + esc(kick) + '</span><h1>' + keepWords(ev.name) + '</h1>' +
    (info.by ? '<span class="by">' + esc(info.by) + '</span>' : '') +
    '<div class="stats3">' + stat(have + miss.length, 'numéros') + stat(have, 'dans ton Drive') + (miss.length ? stat(miss.length, 'manquant' + (miss.length > 1 ? 's' : ''), true) : stat(st.done, 'lu' + (st.done > 1 ? 's' : ''))) + '</div>' +
    '<div class="acts"><button class="btn primary press" data-open="' + n.t.id + '"' + (n.done ? ' data-at="start"' : '') + '>' + PLAY + '<span class="bt">' + esc(n.label + ' · ' + n.t.title) + '</span></button></div>';
  if (ev.versions.length > 1) {
    head += '<div class="seg ut evseg" role="group" aria-label="Version"><span class="thumb"></span>' + ev.versions.map((x, i) => '<button data-evver="' + x.id + '" data-ev="' + ev.key + '" aria-pressed="' + (i === vi) + '">' + esc(ev.labels[i].replace(' · ' + x.title, '').replace('Magazines Panini', 'Magazines')) + '</button>').join('') + '</div>' +
      (ev.labels[vi] !== ev.labels[vi].replace(' · ' + s.title, '') ? '<span class="by small">' + esc(ev.labels[vi]) + '</span>' : '');
  }
  head += '</div></div>';
  const f = miss.length ? EVF : 'tout';
  let body = miss.length ? '<div class="seg ut" role="group" aria-label="Afficher"><span class="thumb"></span><button data-evf="tout" aria-pressed="' + (f === 'tout') + '">Ordre de lecture</button><button data-evf="miss" aria-pressed="' + (f === 'miss') + '">Manquants · ' + miss.length + '</button></div>' : '<h2 class="sect">Ordre de lecture</h2>';
  if (f === 'miss') {
    const parts = new Map(); for (const m of miss) { const k2 = (m.part || '').split(' · ')[0] || 'L’événement'; const t = PHASE_NAMES[k2.trim().toLowerCase()] || k2; if (!parts.has(t)) parts.set(t, []); parts.get(t).push(m); }
    for (const [t, ms] of parts) body += '<section class="gsec"><h2 class="ghead">' + esc(t) + ' · ' + ms.length + '</h2><div class="glist tomes">' + ms.map((m) => missRow(m.title)).join('') + '</div></section>';
    body += '<p class="gfoot" style="margin:0">Ajoute ces numéros dans ton Drive, dans le dossier de l’événement : ils prendront leur place dans l’ordre de lecture.</p>';
  } else body += phasesOf(s).map((p, i) => phaseHTML(ev, s, p, i, wideMode)).join('');
  const links = eventLinks(ev);
  if (links.before.length) body += '<section class="gsec"><h2 class="ghead">Avant de lire</h2><div class="glist">' + links.before.map((x) => linkRow(x, x.ev ? 'Événement précédent' : 'À lire avant')).join('') + '</div></section>';
  if (links.after.length) body += '<section class="gsec"><h2 class="ghead">Ensuite</h2><div class="glist">' + links.after.map((x) => linkRow(x, x.loose ? 'Suivant dans le temps' : 'La suite')).join('') + '</div></section>';
  if (ev.heroes.length) {
    const cx = buildComics();
    body += '<section class="gsec"><h2 class="ghead">Les héros de l’événement</h2><div class="prow">' + ev.heroes.map((x) => { const h = cx.heroes.find((y) => y.name === x); return '<button class="pitem press" data-hero="' + esc(x) + '">' + (h ? avatarHTML(h) : '<span class="av" style="background:' + heroGrad(x, 150) + '"></span>') + '<span class="t">' + esc(x) + '</span></button>'; }).join('') + '</div></section>';
  }
  return '<div class="split2"><div class="stick">' + head + '</div><div class="scol">' + body + '</div></div>';
}
function linkRow(x, kind) {
  if (x.ev) {
    const st = evStats(x.ev), s = x.ev.versions[0];
    return growHTML({ lead: '<span class="th">' + covHTML(coverTome(s), x.ev.name, '') + '</span>', title: esc(x.ev.name), sub: esc([kind, x.ev.year, st.full ? 'lu' : st.started ? 'en cours' : plural(x.ev.n, 'numéro')].filter(Boolean).join(' · ')), attrs: 'data-event="' + x.ev.key + '"' });
  }
  const st = seriesStats(x.s);
  return growHTML({ lead: '<span class="th">' + covHTML(coverTome(x.s), x.s.title, '') + '</span>', title: esc(x.s.title), sub: esc([kind, yearsLabel(x.s), st.done === st.n && st.n ? 'lu' : plural(st.n, unitOf(x.s))].filter(Boolean).join(' · ')), attrs: 'data-series="' + x.s.id + '"' });
}
function renderEventView(r) {
  const v = $('#v-event'), ev = buildComics().evByKey.get(r.e);
  if (!ev) { go({ v: 'home' }, true); return; }
  v.innerHTML = navbar({ back: r.from || 'Bibliothèque', title: ev.name }) + '<div class="page">' + eventDetailHTML(ev, wide() ? 'wide' : '') + '</div>';
  hydrateCovers(v); paintSegs(v);
}
// Après l'affichage : la frise couvre toute sa largeur et montre l'événement choisi
function comicsAfter(root) {
  const fr = $('.frise', root); if (!fr) return;
  const rail = $('.frail', fr); if (rail) rail.style.setProperty('--rw', fr.scrollWidth + 'px');
  const sel = $('.fev.sel', fr); if (sel && !fr.dataset.done) { fr.scrollLeft = Math.max(0, sel.offsetLeft - fr.clientWidth / 2 + sel.offsetWidth / 2); }
}

/* ---------- Fiche d'un héros ---------- */
let HFILTER = 'tout';
function heroStart(h) {
  const items = h.items, lt = items.map((s) => [s, lastTouched(s)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  for (const [s] of lt) { const n = nextTome(s); if (!n.done) return { s, t: n.t, k: 'Reprendre', note: s.title + ' · ' + n.t.title }; }
  const re = START[h.name], pick = (re && items.find((s) => re.test(s.title))) || items.filter((s) => !s.mag).sort(byYear)[0] || items.slice().sort(byYear)[0];
  if (!pick) return null;
  // le premier numéro de la série régulière, pas un hors-série
  const t = pick.tomes.find((x) => !/hors[- ]?s[ée]rie|\bH\.?S\b|sp[ée]cial|extra/i.test(x.title + ' ' + (x.part || ''))) || pick.tomes[0];
  return { s: pick, t, k: 'Par où commencer', note: pick.title + ' · ' + t.title };
}
function heroDetailHTML(h) {
  const cx = buildComics(), items = h.items.slice().sort(byYear), n = items.reduce((a, s) => a + s.tomes.length, 0);
  const ys = items.map(seriesYear).filter(Boolean), span = ys.length ? Math.min(...ys) + (Math.max(...ys) > Math.min(...ys) ? ' à ' + Math.max(...ys) : '') : '';
  const start = heroStart(h);
  const head = '<div class="shero rise"><div class="scov circ">' + avatarHTML(h) + '</div><div class="stx"><span class="kick">Personnage · ' + esc(PUB_LABEL[h.pub] || h.pub) + '</span><h1>' + keepWords(h.name) + '</h1>' +
    '<span class="by">' + esc([plural(items.length, 'série'), plural(n, 'numéro'), span].filter(Boolean).join(' · ')) + '</span>' +
    (start ? '<div class="acts"><button class="btn primary press" data-open="' + start.t.id + '">' + PLAY + '<span class="bt">' + (start.k === 'Reprendre' ? 'Reprendre' : 'Commencer') + ' · ' + esc(start.note) + '</span></button>' +
      (start.k === 'Reprendre' ? '' : '<span class="by small">Par où commencer : ' + esc(start.s.title) + '</span>') + '</div>' : '') + '</div></div>';
  const grp = (s) => (s.mag ? 'magazines' : s.event || eventOf(s.title) ? 'evenements' : 'series');
  const counts = { series: 0, magazines: 0, evenements: 0 }; for (const s of items) counts[grp(s)]++;
  const tabs = [['tout', 'Tout'], ['series', 'Séries'], ['magazines', 'Magazines'], ['evenements', 'Événements']].filter(([k]) => k === 'tout' || counts[k]);
  if (!tabs.some((x) => x[0] === HFILTER)) HFILTER = 'tout';
  let body = tabs.length > 2 ? '<div class="seg" role="group" aria-label="Afficher"><span class="thumb"></span>' + tabs.map(([k, l]) => '<button data-hfilter="' + k + '" aria-pressed="' + (HFILTER === k) + '">' + l + '</button>').join('') + '</div>' : '';
  const shown = items.filter((s) => HFILTER === 'tout' || grp(s) === HFILTER), eras = new Map();
  for (const s of shown) { const k = decade(seriesYear(s)); if (!eras.has(k)) eras.set(k, []); eras.get(k).push(s); }
  for (const [k, ss] of eras) body += '<section class="gsec rise"><h2 class="ghead">' + esc(k) + '</h2><div class="glist">' + ss.map((s) => heroRow(s, cx)).join('') + '</div></section>';
  const evs = cx.events.filter((e) => e.heroes.includes(h.name) || e.versions.some((s) => h.items.includes(s)));
  if (evs.length && HFILTER !== 'evenements') body += '<section class="gsec"><h2 class="ghead">Ses événements</h2><div class="glist">' + evs.map((e) => linkRow({ ev: e }, '')).join('') + '</div></section>';
  return '<div class="split2"><div class="stick">' + head + '</div><div class="scol">' + body + '</div></div>';
}
function heroRow(s, cx) {
  const st = seriesStats(s), k = kindOfSeries(s), two = cx.alt.has(s.id), done = st.n && st.done === st.n;
  return growHTML({ lead: '<span class="th">' + covHTML(coverTome(s), s.title, '') + '</span>', title: esc(s.title), sub: esc([yearsLabel(s), plural(st.n, unitOf(s)), k, two ? '2 versions' : ''].filter(Boolean).join(' · ')),
    value: done ? '✓' : st.started ? st.done + ' / ' + st.n : '', valueOn: done || st.started, attrs: 'data-series="' + s.id + '"' });
}
function heroCard(s, cx) {
  const st = seriesStats(s), k = kindOfSeries(s), two = cx.alt.has(s.id);
  return '<button class="card press" data-series="' + s.id + '">' + covHTML(coverTome(s), s.title, '', st.started ? { prog: Math.max(4, Math.round(100 * st.done / st.n)) } : null) +
    '<span class="t">' + esc(s.title) + '</span><span class="s">' + esc([yearsLabel(s), plural(st.n, unitOf(s))].filter(Boolean).join(' · ')) + '</span>' +
    '<span class="tags"><span class="kind ' + KIND_CLS[k] + '">' + k + '</span>' + (two ? '<span class="two">2 versions</span>' : '') + '</span></button>';
}
// L'image d'un héros : une couverture de son Drive (sa série de départ, sinon sa plus longue série), cadrée sur le haut
const NOT_HS = (t) => !/hors[- ]?s[ée]rie|\bH\.?S\b|sp[ée]cial|extra/i.test(t.title + ' ' + (t.part || ''));
function heroFace(h) {
  const re = START[h.name], own = h.items.filter((s) => !s.mag);
  const s = (re && h.items.find((x) => re.test(x.title))) || own.slice().sort((a, b) => b.tomes.length - a.tomes.length)[0] || h.items[0];
  return s ? s.tomes.find(NOT_HS) || s.tomes[0] : null;
}
function heroTile(h, sel) {
  let n = 0, done = 0; for (const s of h.items) { const st = seriesStats(s); n += st.n; done += st.done; }
  const face = heroFace(h);
  return '<button class="htile press' + (sel ? ' sel' : '') + '" data-hero="' + esc(h.name) + '" style="background:' + heroGrad(h.name) + '">' + (face ? covHTML(face, '', '', { cls: 'hface' }) : '') +
    '<span class="c">' + plural(h.items.length, 'série') + '</span>' +
    '<span class="nm">' + esc(h.name) + '</span><span class="hb"><i style="width:' + (n ? Math.round(100 * done / n) : 0) + '%"></i></span></button>';
}
function renderHeroView(r) {
  const v = $('#v-hero'), cx = buildComics(), h = cx.heroes.find((x) => x.name === r.h);
  if (!h) { go({ v: 'home' }, true); return; }
  v.innerHTML = navbar({ back: r.from || 'Bibliothèque', title: h.name }) + '<div class="page">' + heroDetailHTML(h) + '</div>';
  hydrateCovers(v); paintSegs(v);
}

/* ---------- Accueil des comics ---------- */
const CTABS = [['perso', 'Personnages'], ['event', 'Événements'], ['coll', 'Collections']];
let EVSEL = ls.get('cpc:evsel', '');
function comicsHomeHTML() {
  const cx = buildComics(), tab = CTABS.some((x) => x[0] === CCAT) ? CCAT : 'perso';
  let h = '<div class="seg ctabs" role="group" aria-label="Ranger les comics par"><span class="thumb"></span>' + CTABS.map(([k, l]) => '<button data-ccat="' + k + '" aria-pressed="' + (k === tab) + '">' + l + '</button>').join('') + '</div>';
  if (tab === 'perso') {
    h += '<div class="sechead rise"><h2>Par personnage</h2><span class="note">' + plural(cx.heroes.length, 'personnage') + '</span></div>';
    for (const p of PUBS) {
      const hs = cx.heroes.filter((x) => (x.pub === 'Marvel × DC' ? 'Marvel' : x.pub) === p); if (!hs.length) continue;
      const n = hs.reduce((a, x) => a + x.items.length, 0);
      h += '<section class="block rise pubsec"><div class="sechead">' + pubHead(p) + '<span class="note">' + plural(hs.length, 'personnage') + ' · ' + plural(n, 'série') + '</span></div><div class="htiles">' + hs.map((x) => heroTile(x)).join('') + '</div></section>';
    }
  } else if (tab === 'event') {
    const evs = cx.events;
    if (wide()) {
      const cur = cx.evByKey.get(EVSEL) || evs.filter((e) => evStats(e).state === 'cours').sort((a, b) => evStats(b).last - evStats(a).last)[0] || evs[evs.length - 1];
      h += '<section class="block rise"><div class="sechead"><h2>Dans l’ordre</h2><span class="note">' + plural(evs.length, 'événement') + (evs.length ? ' · de ' + (evs[0].year || '') + ' à ' + (evs[evs.length - 1].year || '') : '') + '</span></div>' +
        '<div class="frise"><div class="frail"></div>' + evs.map((e, i) => {
          const st = evStats(e), showY = !i || evs[i - 1].year !== e.year;
          return '<button class="fev press' + (e === cur ? ' sel' : '') + '" data-evsel="' + e.key + '"><span class="y">' + (showY ? e.year || '' : '') + '</span><span class="dot ' + st.state + '"></span>' +
            covHTML(coverTome(e.versions[0]), e.name) + '<span class="t">' + keepWords(e.name) + '</span>' + (e.pub !== 'Marvel' ? pubTag(e.pub) : '') + '<span class="s ' + st.state + '">' + (st.state === 'lu' ? 'Lu' : st.state === 'cours' ? 'En cours' : plural(e.n, 'numéro')) + '</span></button>';
        }).join('') + '</div></section>';
      if (cur) h += '<section class="block rise" id="evDetail">' + eventDetailHTML(cur, 'wide') + '</section>';
    } else {
      h += '<section class="block rise"><div class="sechead"><h2>Dans l’ordre</h2><span class="note">' + plural(evs.length, 'événement') + '</span></div>' +
        '<p class="small cxnote">Un événement = une seule fiche, avec ses épisodes, ses albums et ses magazines du kiosque.</p><div class="tline">' +
        evs.map((e, i) => {
          const st = evStats(e), showY = !i || evs[i - 1].year !== e.year;
          return '<button class="tlrow press" data-event="' + e.key + '"><span class="y">' + (showY ? e.year || '' : '') + '</span><span class="dot ' + st.state + (showY ? '' : ' small') + '"></span>' +
            covHTML(coverTome(e.versions[0]), e.name, '', { cls: 'sm' }) + '<span class="tx"><span class="t">' + keepWords(e.name) + '</span>' + (e.pub !== 'Marvel' ? pubTag(e.pub) : '') + '<span class="s">' + esc(plural(e.n, 'numéro') + (e.versions.length > 1 ? ' · ' + e.versions.length + ' versions' : ' · ' + lowFirst(e.labels[0]))) + '</span></span>' +
            (st.state ? '<span class="st ' + st.state + '">' + (st.state === 'lu' ? 'Lu' : 'En cours') + '</span>' : '<span></span>') + '</button>';
        }).join('') + '</div></section>';
    }
  } else {
    h += '<section class="block rise"><div class="sechead"><h2>Sagas</h2>' + pubTag(mainPub(cx.sagas.flatMap((x) => x.items))) + '</div><p class="small cxnote">Les grandes périodes, d’un bout à l’autre · ' + plural(cx.sagas.length, 'saga') + '.</p><div class="sagas">' +
      cx.sagas.map((sh, i) => {
        const ys = sh.items.map(seriesYear).filter(Boolean);
        return '<button class="saga press" data-shelf="' + esc(sh.k) + '" data-cat="saga" style="background:' + heroGrad(sh.k, 150) + '"><span class="y">' + (ys.length ? Math.min(...ys) + (Math.max(...ys) > Math.min(...ys) ? '–' + Math.max(...ys) : '') : '') + '</span><span class="nm">' + esc(sh.k) + '</span><span class="c">' + plural(sh.items.length, 'série') + '</span></button>';
      }).join('') + '</div></section>';
    h += '<section class="block rise"><div class="sechead"><h2>Kiosque</h2>' + pubTag(mainPub(cx.kiosk.flatMap((x) => x.items))) + '</div><p class="small cxnote">Les revues qui mélangent plusieurs héros, décennie par décennie.</p><div class="kdec">' +
      cx.kiosk.map((sh) => '<button class="krow press" data-shelf="' + esc(sh.k) + '" data-cat="kiosk"><span class="stack">' + sh.items.slice(0, 3).map((s) => covHTML(coverTome(s), s.title, '', { cls: 'sm' })).join('') + '</span>' +
        '<span class="tx"><span class="t">' + esc(sh.k) + '</span><span class="s">' + esc(sh.items.slice(0, 5).map((s) => s.title).join(', ')) + '</span></span>' + I.chev + '</button>').join('') + '</div></section>';
  }
  return h;
}
// Sous la ligne « Comics » de la barre latérale
function sideCats() {
  const series = partSeries('comics'); if (series.length <= 12) return '';
  const cx = buildComics(), on = VIEW === 'home' && PART === 'comics', cur = CTABS.some((x) => x[0] === CCAT) ? CCAT : 'perso';
  const n = { perso: cx.heroes.length, event: cx.events.length, coll: cx.sagas.length + cx.kiosk.reduce((a, s) => a + s.items.length, 0) };
  return CTABS.map(([k, l]) => '<button class="sitem sub" data-ccat="' + k + '"' + (on && cur === k ? ' aria-current="page"' : '') + '>' + l + '<span class="n">' + n[k] + '</span></button>').join('');
}

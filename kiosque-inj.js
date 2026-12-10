{
/* ---------- Kiosque : magazines rangés « Strange (#335) », « Hulk S3 (#22+3 HS) », « Avengers HS », « Civil War_Extra »… ---------- */
const KIOSK_RE = /kiosque|\bmagazines?\b|\bpresse\b|\brevues\b|p[ée]riodiques/i;
const nrmKey = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
const MONTH_RE = /\b(janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)\s+((?:19|20)\d{2})\b/i;
const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
// « Juillet 2013 » -> mois compté depuis l'an 0 (pour trier) ; une année seule compte pour janvier
function magDate(s) {
  const m = String(s || '').match(MONTH_RE);
  if (m) return +m[2] * 12 + MONTHS.indexOf(nrmKey(m[1]));
  const y = String(s || '').match(/\b((?:19|20)\d{2})\b/);
  return y ? +y[1] * 12 : null;
}
// Nom d'un magazine sans ses mentions de rangement : « Marvel Universe HS S2 » -> { base: « Marvel Universe », vol: 2, hs: true }
function magName(raw) {
  let s = String(raw).replace(/_+/g, ' ').replace(/\((?:[^)]*#[^)]*|\s*manque[^)]*)\)/gi, ' ').replace(/\s+/g, ' ').trim();
  const o = { vol: null, hs: false, sp: false, extra: false };
  const mid = s.match(/^(.+?)\s+S(\d{1,2})\s+-\s+(.+)$/); // « Fresh Start S2 - Avengers »
  if (mid) { o.vol = +mid[2]; s = mid[1] + ' - ' + mid[3]; }
  for (let k = 0; k < 5; k++) {
    let m;
    if ((m = s.match(/^(.+?)\s+(?:H\.?\s?S\.?|Hors[\s-]*S[ée]ries?)$/i))) { o.hs = true; s = m[1]; continue; }
    if ((m = s.match(/^(.+?)\s+SP\.?$/))) { o.sp = true; s = m[1]; continue; }
    if ((m = s.match(/^(.+?)\s+S(\d{1,2})$/))) { o.vol = o.vol || +m[2]; s = m[1]; continue; }
    if ((m = s.match(/^(.+?)\s+Extra$/i))) { o.extra = true; s = m[1]; continue; }
    break;
  }
  o.base = s.trim();
  return o;
}
// Un numéro : « Avengers S4 H.S. 03 - Mars 2014.cbz » -> { base: « Avengers », vol: 4, hs: true, num: 3, sub: « Mars 2014 » }
function magIssue(file) {
  const stem = file.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  // le numéro peut porter « Bis », une décimale ou une seconde numérotation : « Strange 336 (01) (Extra 03) - Mai 2010 »
  let m = stem.match(/^(.*?)\s+0*(\d{1,4}(?:[.,]\d+)?(?:\s*(?:bis|ter)\b)?)((?:\s*\([^)]*\))*)\s+-\s+(.+)$/i);
  if (m && m[1]) return { ...magName(m[1]), num: parseFloat(m[2].replace(',', '.')), numLabel: (m[2].replace(/\s+/g, ' ').toLowerCase() + (m[3] ? ' ' + m[3].trim().replace(/\s+/g, ' ') : '')).trim(), name: '', sub: m[4].trim(), date: magDate(m[4]) };
  m = stem.match(/^(.*?)\s+-\s+(.+)$/); // « Wolverine Spécial - Avril 2009 » : un numéro unique
  if (m && magDate(m[2]) != null) return { ...magName(m[1]), num: null, name: m[1].trim(), sub: m[2].trim(), date: magDate(m[2]) };
  return { ...magName(stem), num: null, name: stem, sub: '', date: null };
}
// Les grands événements Marvel / DC, avec leur année de parution US (pour les lire dans l'ordre)
const EVENTS = [
  [/house of m\b/i, 'House of M', 2005], [/civil war (ii|2)\b/i, 'Civil War II', 2016], [/civil war/i, 'Civil War', 2006],
  [/world war hulk/i, 'World War Hulk', 2007], [/secret invasion/i, 'Secret Invasion', 2008], [/dark reign/i, 'Dark Reign', 2009],
  [/^siege\b|\bsiege$/i, 'Siege', 2010], [/fear itself/i, 'Fear Itself', 2011], [/avengers\s*(vs\.?|versus|contre)\s*x-?men|x-sanction|\bavx\b/i, 'Avengers vs X-Men', 2012],
  [/age of ultron/i, 'Age of Ultron', 2013], [/infinity wars/i, 'Infinity Wars', 2018], [/^infinity\b(?! gauntlet| crusade)/i, 'Infinity', 2013],
  [/original sin/i, 'Original Sin', 2014], [/spider-?verse/i, 'Spider-Verse', 2014], [/secret wars?\b/i, 'Secret Wars', 2015],
  [/clone conspiracy|conspiration des clones/i, 'The Clone Conspiracy', 2016], [/inhumans?\s*(vs\.?|versus|contre)\s*x-?men/i, 'Inhumans vs X-Men', 2016],
  [/monsters unleashed|monstres attaquent/i, 'Monsters Unleashed', 2017], [/secret empire/i, 'Secret Empire', 2017], [/\bgenerations\b/i, 'Generations', 2017],
  [/spider-?geddon/i, 'Spider-Geddon', 2018], [/war of the realms|guerre des royaumes/i, 'War of the Realms', 2019],
  [/absolute carnage/i, 'Absolute Carnage', 2019], [/house of x|powers of x/i, 'House of X', 2019], [/king in black/i, 'King in Black', 2020],
  [/croisade cosmique|infinity crusade/i, 'Croisade cosmique', 1993], [/guerre du pouvoir/i, 'La guerre du pouvoir', null],
  [/dc\s*vs\.?\s*marvel|marvel\s*vs\.?\s*dc/i, 'DC vs Marvel', 1996], [/jla[\s/-]*avengers/i, 'JLA / Avengers', 2003]
];
// L'événement dont parle un titre ; s'il y en a plusieurs (« Secret Wars - Civil War »), celui qui vient en premier dans le titre
function eventOf(name) {
  let best = null, at = 1e9;
  const n = String(name || '').replace(/_+/g, ' ');
  for (const [re, ev, year] of EVENTS) { const m = n.match(re); if (m && m.index < at) { at = m.index; best = { name: ev, year, re, end: m.index + m[0].length }; } }
  return best;
}
window.scanTree2 = async function scanTree2(rootId) {
  const N = new Map(); N.set(rootId, { id: rootId, name: '', parent: null, dirs: [], files: [], imgs: 0, notes: [], subs: [] });
  let level = [rootId];
  while (level.length) {
    const next = [];
    for (let i = 0; i < level.length; i += 30) {
      const ids = level.slice(i, i + 30); let pt = '';
      do {
        const q = encodeURIComponent('(' + ids.map((x) => `'${x}' in parents`).join(' or ') + ') and trashed=false');
        const j = await (await api(`files?q=${q}&fields=nextPageToken,files(id,name,mimeType,size,thumbnailLink,parents,shortcutDetails(targetId,targetMimeType))&pageSize=1000&${ALL}${pt ? '&pageToken=' + pt : ''}`)).json();
        for (let f of j.files || []) {
          const par = N.get((f.parents || [])[0]); if (!par) continue;
          if (f.shortcutDetails) f = { ...f, id: f.shortcutDetails.targetId, mimeType: f.shortcutDetails.targetMimeType };
          if (f.mimeType === FOLDER) { if (N.has(f.id)) continue; N.set(f.id, { id: f.id, name: f.name, parent: par, dirs: [], files: [], imgs: 0, notes: [], subs: [] }); par.dirs.push(f.id); next.push(f.id); }
          else if (/^image\//.test(f.mimeType) || IMG_RE.test(f.name)) par.imgs++;
          else if (/\.txt$/i.test(f.name)) par.notes.push(f);
          else if (SUB_RE.test(f.name)) par.subs.push(f);
          else if (kindOf(f.name, f.mimeType)) par.files.push(f);
        }
        pt = j.nextPageToken || '';
      } while (pt);
    }
    level = next;
  }
  const kids = (n) => n.dirs.map((id) => N.get(id)).sort((a, b) => natural(a.name, b.name));
  const isImgTome = (n) => n.imgs >= 3 && !n.files.length && !n.dirs.length;
  const base = (x) => x.replace(/\.[^.]+$/, '').toLowerCase();
  const mkT = (f, sname, extra, n) => {
    const k = kindOf(f.name, f.mimeType);
    if (k === 'audio') { const sub = n && n.subs.find((x) => base(x.name) === base(f.name)); return { id: f.id, ...tomeLabel(f.name, sname), kind: k, size: +f.size || 0, thumb: '', key: f.name, name: f.name, mime: f.mimeType, subId: sub ? sub.id : null, ...(extra || {}) }; }
    return { id: f.id, ...comicLabel(f.name, sname), kind: k, size: +f.size || 0, thumb: f.thumbnailLink || '', key: f.name, ...(extra || {}) };
  };
  const mkDir = (n, sname, extra) => ({ id: n.id, ...comicLabel(n.name, sname), kind: 'dir', size: 0, thumb: '', key: n.name, ...(extra || {}) });
  const mkNote = (f, sname, extra) => ({ id: 'note:' + f.id, ...comicLabel(f.name, sname), kind: 'note', size: 0, thumb: '', key: f.name, ...(extra || {}) });
  const pathOf = (n) => { const out = []; for (let p = n.parent; p && p.parent; p = p.parent) out.unshift(p.name); return out; };
  const hintOf = (n) => { const p = pathOf(n).join(' / '); return /mangas?\b/i.test(p) ? 'manga' : /comics?\b|marvel|\bdc\b|image comics|dark horse/i.test(p) ? 'comics' : ''; };
  const series = [];
  const push = (n, title, tomes, extra) => {
    if (!tomes.some((t) => t.kind !== 'note')) return;
    tomes.sort((a, b) => (a.rank ?? 2.5) - (b.rank ?? 2.5) || natural(a.sec || '', b.sec || '') || natural(a.key, b.key));
    // les numéros absents (.txt) restent à leur place dans l'ordre de lecture, mais hors de la liste des tomes
    const real = [], notes = []; let prev = null;
    for (const t of tomes) {
      if (t.sec) { t.part = t.sec; if (t.sub === t.sec) t.sub = ''; }
      delete t.key; delete t.rank; delete t.sec;
      if (t.kind === 'note') notes.push({ title: t.title, part: t.part || '', after: prev }); else { real.push(t); prev = t.id; }
    }
    const path = pathOf(n).filter((x) => x);
    series.push({ id: n.id, title, tomes: real, ...(notes.length ? { notes } : {}), group: path.slice(-1)[0] || '', path: path.join(' › '), hint: hintOf(n), ...(extra || {}) });
  };
  // Événement : tout ce qu'il y a dessous, section par section, dans l'ordre de lecture
  const collect = (n, sec, rank, out) => {
    for (const f of n.files) out.push(mkT(f, '', { sub: sec, rank, sec }));
    for (const f of n.notes) out.push(mkNote(f, '', { sub: sec, rank, sec }));
    if (isImgTome(n)) out.push(mkDir(n, '', { sub: sec, rank, sec }));
    for (const c of kids(n)) collect(c, sec ? (isImgTome(c) ? sec : sec + ' · ' + c.name) : c.name, rank, out);
  };
  // Kiosque : chaque magazine réunit ses séries (S1, S2…), hors-séries et « Extra » dans l'ordre de parution ;
  // un événement (Secret Wars, Civil War…) réunit son magazine principal, ses préludes et ses tie-ins
  const visitKiosk = (k) => {
    const leaves = [];
    const walk = (n, top) => {
      if (n === k && n.files.length) { // numéros posés en vrac : un magazine par nom
        const by = new Map();
        for (const f of n.files) { const b = nrmKey(magIssue(f.name).base); if (!by.has(b)) by.set(b, []); by.get(b).push(f); }
        for (const [b, fs] of by) leaves.push({ n: { id: k.id + ':' + b, name: magIssue(fs[0].name).base, files: fs, notes: [] }, top: null });
      } else if (n.files.length || n.notes.length) leaves.push({ n, top });
      for (const c of kids(n)) { if (isImgTome(c)) { push(c, seriesName(c.name), [mkDir(c, '', { title: 'One-shot' })], { hint: 'comics' }); continue; } walk(c, n === k ? c : top); }
    };
    walk(k, null);
    const fams = new Map();
    for (const L of leaves) {
      const fm = magName(L.n.name), ev = eventOf(L.n.name) || (L.top && L.top !== L.n ? eventOf(L.top.name) : null);
      const key = ev ? 'ev:' + nrmKey(ev.name) : 'mag:' + nrmKey(fm.base);
      if (!fams.has(key)) fams.set(key, { key, ev, leaves: [] });
      fams.get(key).leaves.push({ ...L, fm });
    }
    const kpath = [...pathOf(k), k.name].filter(Boolean);
    for (const F of fams.values()) pushMag(F, kpath, k);
  };
  const KORD = { '': 0, extra: 1, hs: 2, sp: 3 };
  const pushMag = (F, kpath, k) => {
    const ev = F.ev, items = [];
    // rôle de chaque dossier dans un événement : prélude, événement principal ou tie-in
    if (ev) {
      for (const L of F.leaves) L.role = /x-sanction|pr[ée]lude|prologue/i.test(L.n.name) ? 'pre' : !L.fm.extra && nrmKey(L.fm.base) === nrmKey(ev.name) ? 'main' : 'tie';
      if (!F.leaves.some((L) => L.role === 'main')) { const m = F.leaves.filter((L) => !L.fm.extra && L.role !== 'pre').sort((a, b) => b.n.files.length - a.n.files.length)[0]; if (m) m.role = 'main'; }
    }
    const tieName = (L) => { const b = L.fm.base.replace(/_+/g, ' '), e = eventOf(b); const r = (e && e.name === ev.name ? b.slice(e.end) : b).replace(/^[\s\-–:,.]+/, '').trim(); return r || (L.fm.extra ? 'Extra' : b); };
    for (const L of F.leaves) {
      const hasMain = L.n.files.some((f) => { const i = magIssue(f.name); return !i.hs && !i.sp; }) && !L.fm.hs && !L.fm.sp;
      for (const f of [...L.n.files, ...L.n.notes]) {
        const it = magIssue(f.name), note = /\.txt$/i.test(f.name);
        const hs = it.hs || L.fm.hs, sp = it.sp || L.fm.sp, extra = it.extra || L.fm.extra;
        const kind = sp ? 'sp' : hs ? 'hs' : '';
        let vol = it.vol || L.fm.vol || null;
        if (!ev && !extra && (!kind || hasMain)) vol = vol || 1; // les hors-séries rangés avec une série vont avec elle
        const pk = ev ? L.role + '|' + (L.role === 'main' ? '' : L.n.id) + '|' + kind : vol + '|' + (extra ? 'x' : '') + '|' + kind;
        items.push({ f, L, it, note, kind, vol, extra, pk });
      }
    }
    if (!items.some((x) => !x.note)) return;
    const parts = new Map();
    for (const x of items) { if (!parts.has(x.pk)) parts.set(x.pk, { pk: x.pk, L: x.L, kind: x.kind, vol: x.vol, extra: x.extra, items: [], d0: Infinity }); const p = parts.get(x.pk); p.items.push(x); if (x.it.date != null && x.it.date < p.d0) p.d0 = x.it.date; }
    const P = [...parts.values()], multiVol = !ev && P.some((p) => p.vol >= 2);
    const span = (xs) => { const ds = xs.map((x) => x.it.date).filter((d) => d != null); if (!ds.length) return ''; const a = Math.floor(Math.min(...ds) / 12), b = Math.floor(Math.max(...ds) / 12); return a === b ? '' + a : a + '–' + b; };
    const volYears = {}; if (multiVol) for (const v of new Set(P.map((p) => p.vol).filter(Boolean))) { const mn = items.filter((x) => x.vol === v && !x.kind && !x.extra); volYears[v] = span(mn.length ? mn : items.filter((x) => x.vol === v)); }
    const mainD0 = {}; for (const p of P) if (!ev && !p.kind && !p.extra && p.vol) mainD0[p.vol] = p.d0;
    const KL = { hs: 'Hors-séries', sp: 'Spéciaux' };
    for (const p of P) {
      if (ev) {
        p.rank = p.L.role === 'pre' ? 1 : p.L.role === 'main' ? 2 : 3;
        p.short = p.L.role === 'main' ? '' : tieName(p.L);
        p.label = p.L.role === 'pre' ? 'Prélude · ' + p.short : p.L.role === 'main' ? 'Événement' + (p.kind ? ' · ' + KL[p.kind] : '') : 'Tie-ins · ' + p.short + (p.kind ? ' ' + KL[p.kind].toLowerCase() : '');
        p.era = p.d0;
      } else {
        const vl = multiVol && p.vol ? 'Série ' + p.vol + (volYears[p.vol] ? ' (' + volYears[p.vol] + ')' : '') : '';
        p.rank = 2; p.short = p.extra ? 'Extra' : '';
        p.label = p.extra ? ['Extra', vl, p.kind ? KL[p.kind] : ''].filter(Boolean).join(' · ') : p.kind ? (vl ? vl + ' · ' : '') + KL[p.kind] : vl || 'Série régulière';
        // plusieurs séries : dans l'ordre de parution ; une seule : la série, puis ses Extra, hors-séries et spéciaux
        p.era = !multiVol ? 0 : p.vol && mainD0[p.vol] != null ? mainD0[p.vol] : p.d0;
      }
    }
    P.sort((a, b) => a.rank - b.rank || a.era - b.era || (multiVol ? (a.vol || 0) - (b.vol || 0) : 0) || KORD[a.extra ? 'extra' : a.kind] - KORD[b.extra ? 'extra' : b.kind] || a.d0 - b.d0 || natural(a.label, b.label));
    const one = P.length === 1;
    const tomes = [], notes = []; let prev = null;
    for (const p of P) {
      p.items.sort((a, b) => KORD[a.kind] - KORD[b.kind] || (a.it.num ?? 1e9) - (b.it.num ?? 1e9) || (a.it.date ?? 1e9) - (b.it.date ?? 1e9) || natural(a.f.name, b.f.name));
      for (const x of p.items) {
        const title = x.it.num != null ? (x.kind === 'hs' ? 'Hors-série ' : x.kind === 'sp' ? 'Spécial ' : 'N° ') + (x.it.numLabel || x.it.num) : x.it.name || cleanTitle(x.f.name);
        const sub = [one ? '' : p.short, x.it.sub].filter(Boolean).join(' · '), part = one ? '' : p.label;
        if (x.note) { notes.push({ title, part, after: prev }); continue; }
        tomes.push({ id: x.f.id, title, sub, kind: kindOf(x.f.name, x.f.mimeType), size: +x.f.size || 0, thumb: x.f.thumbnailLink || '', ...(part ? { part } : {}) });
        prev = x.f.id;
      }
    }
    if (!tomes.length) return;
    // le titre : celui des fichiers quand il est plus précis que le dossier (« 2099 » -> « Spider-Man 2099 »), le nom de l'événement s'il réunit plusieurs magazines
    const prim = (ev && F.leaves.length > 1) ? null : (F.leaves.find((L) => !L.fm.extra && !L.fm.hs && !L.fm.sp && (L.fm.vol || 1) === 1) || F.leaves[0]);
    let title = ev && !prim ? ev.name : prim.fm.base;
    if (prim) {
      const cnt = new Map(); for (const f of prim.n.files) { const b = magIssue(f.name).base; cnt.set(b, (cnt.get(b) || 0) + 1); }
      const fb = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0];
      if (fb && fb[0] && nrmKey(fb[0]).includes(nrmKey(title)) && nrmKey(title)) title = fb[0];
    }
    const ds = items.map((x) => x.it.date).filter((d) => d != null);
    const id = k.id + '~' + F.key;
    series.push({ id, title, tomes, ...(notes.length ? { notes } : {}), group: 'Kiosque', path: kpath.join(' › '), hint: 'comics', mag: true,
      ...(ev ? { event: true, ev: ev.name } : {}), ...(!one ? { parts: true } : {}),
      ...(ds.length ? { y0: Math.floor(Math.min(...ds) / 12), y1: Math.floor(Math.max(...ds) / 12) } : {}) });
  };
  const visit = (n) => {
    if (n.parent && KIOSK_RE.test(n.name)) { visitKiosk(n); return; }
    const ks = kids(n), secs = ks.filter((c) => SECTION_RE.test(c.name.trim()));
    if (n.parent && secs.length && secs.length >= ks.length / 2) { // un événement
      const out = [];
      for (const f of n.files) out.push(mkT(f, '', { rank: 2.5 }));
      for (const c of ks) { const r = SECTION_RE.test(c.name.trim()) ? SECTION_RANK(c.name) : 2.5; const before = out.length; collect(c, c.name, r, out); for (let i = before; i < out.length; i++) out[i].rank = r; }
      push(n, n.name, out, { event: true });
      return;
    }
    const sname = seriesName(n.name), imgKids = ks.filter(isImgTome), other = ks.filter((c) => !isImgTome(c));
    // des dossiers d'images à côté d'autres séries : chacun est un one-shot ; sinon ce sont les tomes de cette série
    const oneShots = other.length ? imgKids : [];
    const tomes = [...n.files.map((f) => mkT(f, sname, null, n)), ...n.notes.map((f) => mkNote(f, sname)), ...(oneShots.length ? [] : imgKids.map((c) => mkDir(c, sname)))];
    if (n.parent && isImgTome(n)) tomes.push(mkDir(n, '', { title: 'One-shot' }));
    const audio = tomes.filter((t) => t.kind === 'audio').length > tomes.filter((t) => t.kind !== 'note').length / 2;
    if (!n.parent) { // fichiers posés à la racine : un fichier audio seul est un livre audio, le reste va dans « Divers »
      const loose = [];
      for (const t of tomes) {
        if (t.kind === 'note') continue;
        if (t.kind === 'audio') { const k = t.key; delete t.key; series.push({ id: t.id + ':b', title: seriesName(k), tomes: [{ ...t, title: 'Livre complet', sub: '' }], audio: true }); }
        else { Object.assign(t, tomeLabel(t.key)); loose.push(t); }
      }
      if (loose.length) { loose.sort((a, b) => natural(a.key, b.key)); series.push({ id: rootId, title: 'Divers', tomes: loose.map((t) => { delete t.key; return t; }) }); }
    } else if (tomes.some((t) => t.kind !== 'note')) {
      if (audio && tomes.filter((t) => t.kind !== 'note').length === 1) { const t = tomes.find((x) => x.kind !== 'note'); t.title = 'Livre complet'; t.sub = ''; }
      push(n, sname, tomes, audio ? { audio: true } : null);
    }
    for (const c of oneShots) push(c, seriesName(c.name), [mkDir(c, '', { title: 'One-shot' })]);
    for (const c of other) visit(c);
  };
  visit(N.get(rootId));
  // Une même série rangée à deux endroits (copie) n'apparaît qu'une fois ; deux séries différentes au même nom sont précisées
  const nrmK = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  const read = (x) => x.tomes.filter((t) => POS[t.id]).length;
  // même titre, mêmes numéros, et la plupart des sous-titres identiques : c'est une copie de la même série
  const same = (x, y) => x.title.toLowerCase() === y.title.toLowerCase() && x.tomes.length === y.tomes.length &&
    x.tomes.every((t, i) => nrmK(t.title) === nrmK(y.tomes[i].title)) &&
    x.tomes.filter((t, i) => nrmK(t.sub) === nrmK(y.tomes[i].sub)).length >= 0.6 * x.tomes.length;
  const uniq = [];
  for (const x of series) {
    const j = uniq.findIndex((y) => same(x, y));
    if (j < 0) { uniq.push(x); continue; }
    const y = uniq[j]; // on garde celle où tu as déjà lu, sinon la moins enfouie
    if (read(x) > read(y) || (read(x) === read(y) && (x.path || '').split('›').length < (y.path || '').split('›').length)) uniq[j] = x;
  }
  const byTitle = new Map(); for (const x of uniq) byTitle.set(x.title.toLowerCase(), (byTitle.get(x.title.toLowerCase()) || 0) + 1);
  for (const x of uniq) if (byTitle.get(x.title.toLowerCase()) > 1) {
    if (x.mag) x.title += ' (magazine)';
    else if (x.group && !SHELF_RE.test(x.group) && !x.title.toLowerCase().includes(x.group.toLowerCase())) x.title += ' (' + x.group + ')';
  }
  return uniq;
}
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
  [/^ultimate spider-man$/i, 2000], [/^invincible$/i, 2003], [/^the flash$/i, 2016], [/spider-man 2099$/i, 2014]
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
const CATS = [['perso', 'Personnages'], ['event', 'Événements'], ['saga', 'Sagas'], ['kiosk', 'Kiosque']];
let CCAT = ls.get('cpc:ccat', 'perso');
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
    { k: 'kiosk', label: 'Kiosque', shelves: shelves(kiosk) }
  ].filter((c) => c.shelves.length);
  return { cats };
}
const useCats0 = (series) => series.length > 12;
const useCats = (series) => PART === 'comics' && useCats0(series);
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

window.comicsIndex2 = comicsIndex; window.seriesYear2 = seriesYear;
}
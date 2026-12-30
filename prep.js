/* SuGoy — prep.js : préparation soignée du texte des livres audio, sur le Mac.
   - morceaux de ~25 s coupés dans un silence (jamais au milieu d'un mot) ;
   - le modèle est guidé par une invite : les noms propres du livre + les phrases qui précèdent ;
   - chaque morceau est contrôlé (texte complet ? pas de boucle ?) et refait autrement s'il le faut ;
   - les lignes ne changent qu'aux pauses vraiment marquées du narrateur, mesurées dans le son ;
   - la préparation reprend toute seule où elle s'était arrêtée. */
'use strict';

/* ---------- Noms propres (traduction française de Jean-François Ménard) ---------- */
const HP_NAMES = {
  0: 'Harry Potter, Ron Weasley, Hermione Granger, Albus Dumbledore, Minerva McGonagall, Hagrid, Severus Rogue, Voldemort, Poudlard, Moldus, Gryffondor, Serpentard, Poufsouffle, Serdaigle, Quidditch, Drago Malefoy, Neville Londubat, Dursley, Privet Drive, Dudley, Pétunia, Vernon, Hedwige, Rusard, Miss Teigne, Peeves, Fred, George, Ginny, Percy, Mrs Weasley',
  1: 'Grunnings, Chemin de Traverse, Chaudron Baveur, Gringotts, Ollivander, Gripsec, Quirrell, Touffu, Norbert, Nicolas Flamel, Riséd, Nimbus 2000, Vif d\'or, Souafle, Cognards, Choixpeau, Olivier Dubois, Bibine, Pomfresh, Flitwick, Chourave, Firenze, Seamus Finnigan, Dean Thomas, Lee Jordan, Crabbe, Goyle, Bertie Crochue, Chocogrenouilles, Croûtard, Éteignoir, Vous-Savez-Qui',
  2: 'Dobby, Gilderoy Lockhart, Mimi Geignarde, Fumseck, Tom Jedusor, Lucius Malefoy, Aragog, Basilic, Terrier, Saule cogneur, Allée des Embrumes, Barjow et Beurk, Colin Crivey, Justin Finch-Fletchley, Ernie Macmillan, Pénélope Deauclaire, Nick Quasi-Sans-Tête, Polynectar, Sang-de-Bourbe, Fourchelang, Errol, Croûtard',
  3: 'Sirius Black, Remus Lupin, Peter Pettigrow, Croûtard, Pattenrond, Buck, Hippogriffe, Détraqueurs, Azkaban, Pré-au-Lard, Honeydukes, Trois Balais, Cabane hurlante, Carte du Maraudeur, Lunard, Queudver, Patmol, Cornedrue, Retourneur de Temps, Trelawney, Patronus, Éclair de Feu, Cornelius Fudge, tante Marge, Magicobus, Stan Rocade, Rosmerta, Cho Chang, Cedric Diggory, Olivier Dubois',
  4: 'Coupe de Feu, Croupton, Ludo Verpey, Maugrey, Fol Œil, Viktor Krum, Fleur Delacour, Beauxbâtons, Durmstrang, Karkaroff, Madame Maxime, Rita Skeeter, Winky, Charlie, Bill, Portoloin, Mangemorts, Marque des Ténèbres, Avada Kedavra, Endoloris, Impero, Tournoi des Trois Sorciers, Cedric Diggory, Queudver, Nagini, Little Hangleton, Coquecigrue, Gazette du sorcier, Bièraubeurre',
  5: 'Ordre du Phénix, Dolores Ombrage, Luna Lovegood, Nymphadora Tonks, Kingsley Shacklebolt, Kreattur, Bellatrix Lestrange, Square Grimmaurd, Sainte-Mangouste, Ministère de la Magie, Département des mystères, Brigade inquisitoriale, Armée de Dumbledore, Cho Chang, Graup, Firenze, Arabella Figg, Mondingus Fletcher, Le Chicaneur, Occlumancie, Sombrals, Magenmagot, Fudge, Sirius',
  6: 'Prince de Sang-Mêlé, Horace Slughorn, Horcruxes, Felix Felicis, Amortentia, Lavande Brown, Cormac McLaggen, Romilda Vane, Fenrir Greyback, Rufus Scrimgeour, Gaunt, Morfin, Merope, Hepzibah Smith, Kreattur, Inferi, Sectumsempra, Narcissa, Bellatrix, Impasse du Tisseur, Tom Jedusor',
  7: 'Reliques de la Mort, Grindelwald, Gregorovitch, Xenophilius Lovegood, Baguette de Sureau, Pierre de Résurrection, Godric\'s Hollow, Bathilda Tourdesac, Rita Skeeter, Elphias Doge, Kreattur, Gripsec, Chaumière aux Coquillages, Manoir Malefoy, Abelforth, Ariana, Rafleurs, Yaxley, Dolohov, Tête de Sanglier, Salle sur Demande, Nagini, Teddy, Lupin, Tonks',
};
function glossaryFor(s) {
  const m = /harry\s*potter\D*(\d)/i.exec(s.title || '');
  if (m) return HP_NAMES[0] + ', ' + (HP_NAMES[+m[1]] || '');
  return (s.title || '').replace(/\s*[–—-]\s*/g, ', ');
}
// Correction douce des noms : un mot à majuscule très proche d'un nom du livre (« Groennings » → « Grunnings »)
const levenshtein = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
function nameFixer(gloss) {
  const names = [...new Set(gloss.split(/[,]\s*|\s+/).map((x) => x.replace(/[^\p{L}'-]/gu, '')).filter((x) => x.length >= 5 && /^\p{Lu}/u.test(x)))];
  const N = names.map((x) => [x, nrmTx(x).replace(/ /g, '')]);
  return (word) => {
    const m = /^([«"(—–-]*)(\p{Lu}[\p{L}'-]{3,})([^\p{L}]*)$/u.exec(word); if (!m) return word;
    const k = nrmTx(m[2]).replace(/ /g, ''); if (k.length < 5) return word;
    let best = null, bd = 9;
    for (const [n, nk] of N) { if (nk === k) return word; if (nk[0] !== k[0]) continue; const d = levenshtein(k, nk); if (d < bd) { bd = d; best = n; } }
    return best && bd <= (k.length >= 8 ? 2 : 1) ? m[1] + best + m[3] : word;
  };
}

// Erreurs d'écoute connues (mots que le modèle entend de travers chez ce narrateur)
const TEXT_FIXES = [
  [/\b(?:Cat|Quatre|quatre),?\s+Privet Drive/g, '4, Privet Drive'],
  [/\b[Pp]ot(?:t)?[eèé]res?\b/g, 'Potter'],
  [/\bbonarien\b/g, 'bon à rien'],
  [/\b(?:[ée]t[ée]noirs?|[ée]teignoirs?)\b/gi, 'Éteignoir'],
  [/\bles ténoirs\b/g, 'l\'Éteignoir'],
  [/\bMoldue?s?\b/g, (m) => m[0].toUpperCase() + m.slice(1)],
];
const fixText = (x) => TEXT_FIXES.reduce((t, [re, to]) => t.replace(re, to), x);

/* ---------- Le son : niveau, silences, voix ---------- */
const FR_MS = 0.02, FR_N = 320; // trames de 20 ms à 16 kHz
function energy(pcm) {
  const n = Math.floor(pcm.length / FR_N), db = new Float32Array(n);
  for (let f = 0; f < n; f++) { let s = 0; for (let i = f * FR_N, e = i + FR_N; i < e; i++) s += pcm[i] * pcm[i]; db[f] = 10 * Math.log10(s / FR_N + 1e-12); }
  const sorted = Float32Array.from(db).sort(), q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] || -90;
  // seuil de silence : 21 dB sous la voix (une respiration entre deux phrases compte comme une pause)
  const noise = q(0.08), speech = q(0.9), thr = Math.max(noise + 9, speech - 21);
  return { db, thr };
}
// Silences (début, fin, en secondes depuis `off`), d'au moins 140 ms (plus court : une consonne, pas une pause)
function silences(en, off) {
  const out = []; let st = -1;
  for (let f = 0; f <= en.db.length; f++) {
    const sil = f < en.db.length && en.db[f] < en.thr;
    if (sil && st < 0) st = f;
    else if (!sil && st >= 0) { if (f - st >= 7) out.push([off + st * FR_MS, off + f * FR_MS]); st = -1; }
  }
  return out;
}
function voiced(en, from, to) { // secondes de voix, première et dernière trame de voix
  let v = 0, first = -1, last = -1;
  for (let f = Math.max(0, Math.floor(from / FR_MS)); f < Math.min(en.db.length, Math.ceil(to / FR_MS)); f++) if (en.db[f] >= en.thr) { v++; if (first < 0) first = f; last = f; }
  return { v: v * FR_MS, first: first * FR_MS, last: (last + 1) * FR_MS };
}
// Où couper le morceau : au milieu du plus long silence entre `lo` et `hi` (secondes relatives)
function bestCut(en, lo, hi) {
  let best = null;
  for (const [a, b] of silences(en, 0)) {
    if (b < lo || a > hi) continue;
    const s = Math.max(a, lo), e = Math.min(b, hi), d = e - s; if (d <= 0) continue;
    const score = d + 0.015 * s;
    if (!best || score > best.score) best = { score, at: (s + e) / 2 };
  }
  if (best) return best.at;
  let mf = Math.floor(hi / FR_MS) - 1, mv = Infinity; // pas de silence : la trame la plus calme
  for (let f = Math.floor((hi - 5) / FR_MS); f < Math.floor(hi / FR_MS) && f < en.db.length; f++) if (en.db[f] < mv) { mv = en.db[f]; mf = f; }
  return mf * FR_MS;
}

/* ---------- Un morceau : retranscrire, contrôler, recommencer autrement si besoin ---------- */
const LOOP_RE = /(\S.{3,80}?)(?:\s+\1){2,}/i;
function quality(words, en, len) {
  const vo = voiced(en, 0, len), n = words.length, txt = words.map((w) => w.w).join(' ').toLowerCase();
  let rep = 0; for (let i = 1; i < n; i++) if (nrmTx(words[i].w) && nrmTx(words[i].w) === nrmTx(words[i - 1].w)) rep++;
  const loop = LOOP_RE.test(txt) || rep >= 3;
  const rate = n / Math.max(0.5, vo.v);
  const headMiss = vo.v > 2 && n > 0 && words[0].s - vo.first > 1.8;
  const tailMiss = vo.v > 2 && n > 0 && vo.last - words[n - 1].s > 2.2;
  const empty = vo.v > 2 && n === 0;
  const thin = vo.v > 4 && rate < 1.5;
  const ok = !loop && !headMiss && !tailMiss && !empty && !thin;
  return { ok, score: n - (loop ? 1000 : 0) - (headMiss ? 25 : 0) - (tailMiss ? 25 : 0) - (empty ? 500 : 0), rate, loop, headMiss, tailMiss };
}
async function transcribeWin(pcm, off, ctx, depth) {
  const len = pcm.length / 16000, en = energy(pcm);
  const tries = [{ p: ctx.gloss + '. ' + ctx.prev }, { p: ctx.gloss + '.' }, { p: ctx.gloss + '.', t: 0.3 }, { p: '', t: 0.5 }];
  let best = null;
  for (const tr of tries) {
    if (PREP.stop) break;
    let r = null;
    for (let k = 0; k < 2 && !r; k++) { try { r = await TR.gen(pcm.slice(), ctx.model, tr.p, tr.t); } catch (e) { if (k === 1) throw e; } }
    const q = quality(r.words, en, len);
    if (!best || q.score > best.q.score) best = { words: r.words, q };
    if (q.ok) break;
  }
  // Toujours incomplet : on coupe en deux dans un silence et on reprend chaque moitié
  if (best && !best.q.ok && !depth && len > 10 && !PREP.stop) {
    const mid = bestCut(en, len * 0.35, len * 0.65), cut = Math.round(mid * 16000);
    const a = await transcribeWin(pcm.subarray(0, cut), 0, ctx, 1);
    const b = await transcribeWin(pcm.subarray(cut), mid, { ...ctx, prev: (ctx.prev + ' ' + a.map((w) => w.w).join(' ')).split(' ').slice(-45).join(' ') }, 1);
    const both = a.concat(b), q2 = quality(both, en, len);
    if (q2.score > best.q.score) best = { words: both, q: q2 };
  }
  let words = best ? best.words : [];
  if (!depth && !PREP.stop) words = await fillHoles(pcm, en, words, ctx);
  ctx.stats.wins++; if (best && !best.q.ok) ctx.stats.weak++;
  return words.map((w) => ({ w: w.w, s: off + w.s }));
}

// Phrase sautée : un passage où le narrateur parle (entre deux pauses) sans aucun mot écrit en face.
// On réécoute ce passage seul, avec ce qui précède comme contexte, et on insère les mots retrouvés.
async function fillHoles(pcm, en, words, ctx) {
  const len = pcm.length / 16000, sl = silences(en, 0).filter((x) => x[1] - x[0] >= 0.25);
  const bounds = [[0, 0], ...sl, [len, len]], holes = [];
  for (let i = 0; i + 1 < bounds.length; i++) {
    const a = bounds[i][1], b = bounds[i + 1][0]; if (b - a < 1.2) continue;
    const n = words.filter((w) => w.s >= a - 0.4 && w.s < b + 0.2).length;
    if (n / (b - a) < 0.6) holes.push([a, b]);
  }
  for (const [a, b] of holes.slice(0, 4)) {
    if (PREP.stop) break;
    const x0 = Math.max(0, a - 0.3), x1 = Math.min(len, b + 0.3);
    const before = words.filter((w) => w.s < a).slice(-40).map((w) => w.w).join(' ');
    let r = null; try { r = await TR.gen(pcm.slice(Math.round(x0 * 16000), Math.round(x1 * 16000)), ctx.model, ctx.gloss + '. ' + before, 0); } catch (e) { continue; }
    const got = (r.words || []).map((w) => ({ w: w.w, s: x0 + w.s })).filter((w) => w.s >= a - 0.25 && w.s < b + 0.25);
    if (!got.length) continue;
    const prev = words.filter((w) => w.s < a - 0.4).slice(-1)[0], next = words.filter((w) => w.s >= b + 0.2)[0];
    if (prev && nrmTx(got[0].w) === nrmTx(prev.w)) got.shift();
    if (got.length && next && nrmTx(got[got.length - 1].w) === nrmTx(next.w)) got.pop();
    words = words.filter((w) => !(w.s >= a - 0.4 && w.s < b + 0.2)).concat(got).sort((p, q) => p.s - q.s);
    ctx.stats.filled = (ctx.stats.filled || 0) + 1;
  }
  return words;
}

/* ---------- Les lignes : on ne change de ligne qu'aux pauses marquées ---------- */
// pause marquée : ≥ 0,45 s ; fin de phrase : ≥ 0,2 s ; une ligne déjà longue (16 mots) change à une vraie respiration (≥ 0,24 s)
const PAUSE_MARKED = 0.45, PAUSE_SENTENCE = 0.2, PAUSE_BREATH = 0.24;
function groupLines(words, sils, book) { // book : vrai texte du livre (débuts de paragraphe connus, aucune correction)
  const out = []; if (!words.length) return out;
  // Chaque silence mesuré dans le son est rattaché au mot qui reprend la parole après lui.
  // (l'heure des mots est approximative : le mot d'avant une pause « déborde » souvent dans le silence ;
  //  celle des silences est exacte)
  const PUNCT = /[.,;:!?…»"]$/, END = /[.!?…][\s\u00a0]*["»”]?$/;
  const pauseBefore = words.map((w, k) => ({ d: k ? 0 : 9, end: w.s }));
  let k = 0;
  for (const [a, b] of sils) {
    while (k < words.length && words[k].s < b - 0.3) k++;
    if (k >= words.length) break;
    let at = k;
    // le mot d'après a été daté trop tôt (dans le silence) : la coupe va après la ponctuation qui le précède
    if (at >= 2 && words[at - 1].s > a - 0.05 && PUNCT.test(words[at - 2].w) && !PUNCT.test(words[at - 1].w)) at--;
    if (at && b - a > pauseBefore[at].d && words[at].s < b + 1.2) pauseBefore[at] = { d: b - a, end: b };
  }
  let cur = null;
  const close = (k) => { if (cur) { cur.k1 = k - 1; cur.e = k < words.length ? Math.max(cur.s + 0.2, words[k].s - pauseBefore[k].d) : cur.e; out.push(cur); cur = null; } };
  for (let k = 0; k < words.length; k++) {
    const w = words[k], p = pauseBefore[k], prevW = k ? words[k - 1].w : '';
    const sentEnd = END.test(prevW) && !ABBR2.test(prevW) && !(book && /^M(?:r|rs|me|lle)?\.$/.test(prevW));
    const brk = !cur || (book && w.p) || p.d >= PAUSE_MARKED || (sentEnd && p.d >= PAUSE_SENTENCE) || (cur.n >= 16 && p.d >= PAUSE_BREATH) || (cur.n >= 28 && p.d >= 0.15) || cur.n >= 60;
    if (brk) { close(k); cur = { s: Math.abs(p.end - w.s) < 0.6 ? Math.min(w.s, p.end) : w.s, e: w.s + 1, text: w.w, n: 1, k0: k }; }
    else { cur.text += (/^[,.;:!?…)»]/.test(w.w) ? '' : ' ') + w.w; cur.n++; }
    cur.e = (words[k + 1] ? words[k + 1].s : w.s + 1.2);
  }
  close(words.length);
  // Un ou deux mots tout seuls au milieu d'une phrase (« Harry ‖ était décidé… ») : le narrateur marque un temps, mais la phrase reste d'un bloc
  if (book) for (let i = out.length - 2; i >= 0; i--) {
    const x = out[i], y = out[i + 1]; if (PUNCT.test(words[x.k1].w) || words[y.k0].p) continue;
    const nx = x.k1 - x.k0 + 1, ny = y.k1 - y.k0 + 1; if ((nx > 2 && ny > 2) || nx + ny > 26) continue;
    out.splice(i, 2, { ...x, k1: y.k1, e: y.e, n: nx + ny, text: x.text + ' ' + y.text });
  }
  // Une ligne vraiment longue (le narrateur enchaîne sans s'arrêter) est partagée à la virgule la plus proche du milieu
  const splitLong = (l) => {
    const n = l.k1 - l.k0 + 1; if (n <= 24) return [l];
    let best = -1, bd = 1e9;
    for (let i = l.k0 + 5; i < l.k1 - 4; i++) if (/[,;:]$/.test(words[i].w)) { const dd = Math.abs(i - l.k0 + 1 - n / 2); if (dd < bd) { bd = dd; best = i + 1; } }
    if (best < 0) return [l];
    const txt = (a, b) => words.slice(a, b + 1).map((w) => w.w).join(' ').replace(/ ([,.;:!?…)»])/g, '$1');
    return [...splitLong({ s: l.s, e: words[best].s, text: txt(l.k0, best - 1), k0: l.k0, k1: best - 1 }), ...splitLong({ s: words[best].s, e: l.e, text: txt(best, l.k1), k0: best, k1: l.k1 })];
  };
  const out2 = out.flatMap(splitLong);
  if (book) return out2.map(({ s, e, text, k0, k1 }) => ({ s: +s.toFixed(2), e: +e.toFixed(2), text, w: words.slice(k0, k1 + 1).map((x) => [x.w, x.s]) }));
  return out2.map(({ s, e, text, k0, k1 }) => {
    const raw = text.replace(/\s+/g, ' ').trim(), l = { s: +s.toFixed(2), e: +e.toFixed(2), text: fixText(raw) };
    if (l.text === raw) { const w = []; for (let k = k0; k <= k1; k++) { if (w.length && /^[,.;:!?…)»]/.test(words[k].w)) w[w.length - 1][0] += words[k].w; else w.push([words[k].w, words[k].s]); } if (w.map((x) => x[0]).join(' ') === raw) l.w = w; } // heure de chaque mot
    return l;
  });
}

// À l'affichage : les lignes sont recalculées depuis les mots et les silences gardés (réglages de coupe à jour)
function linesFromBook(words, sils) { return groupLines(words.map((x) => ({ w: x[0], s: x[1], p: x[2] })), sils, true); }
// Un silence coupé en deux à la jonction de deux morceaux n'en fait qu'un
const joinPauses = (S) => { const out = []; for (const [a, b] of S) { const l = out[out.length - 1]; if (l && a - l[1] < 0.07) l[1] = Math.max(l[1], b); else out.push([a, b]); } return out; };
function linesFromPrep(words, sils) { sils = joinPauses(sils); return unloopLines(groupLines(words.map((x) => ({ w: x[0], s: x[1] })), sils)); }

/* ---------- Un chapitre ---------- */
async function prepChapter(t, ctx) {
  const dur = await durOf(t), WIP = 'wip:' + t.id;
  let st = null; try { st = await idbGet('trans', WIP); } catch (e) {}
  if (!st || st.v !== 5) st = { v: 5, a: 0, words: [], sils: [] };
  ctx.prev = st.words.slice(-45).map((w) => w.w).join(' ');
  while (st.a < dur - 0.3 && !PREP.stop) {
    if (!tokenOk() || AUTH.tok.exp - Date.now() < 5 * 60e3) await prepRelogin();
    const a = st.a, end0 = Math.min(dur, a + 30);
    const win = await pcmWindow(t, a, end0, dur); if (!win) throw new Error('audio illisible');
    let pcm = win.pcm, off = win.start;
    if (a - off > 0.01) { pcm = pcm.subarray(Math.round((a - off) * 16000)); off = a; }
    const en = energy(pcm), len = pcm.length / 16000;
    const cutRel = end0 >= dur - 0.3 ? len : bestCut(en, Math.min(16, len - 4), Math.min(29.5, len - 0.3));
    const part = pcm.subarray(0, Math.round(cutRel * 16000));
    const words = await transcribeWin(part, off, ctx, 0);
    if (PREP.stop) break;
    const fix = ctx.fix;
    for (const w of words) w.w = fix(w.w);
    st.words.push(...words);
    st.sils.push(...silences(energy(part), off));
    st.a = off + cutRel;
    ctx.prev = st.words.slice(-45).map((w) => w.w).join(' ');
    PREP.pct = Math.min(1, st.a / dur); prepPaint();
    await idbPut('trans', WIP, st).catch(() => {});
  }
  if (PREP.stop) return null;
  const lines = unloopLines(groupLines(st.words, st.sils));
  const words = st.words.map((w) => [w.w, +w.s.toFixed(2)]), sils = st.sils.filter((x) => x[1] - x[0] >= 0.15).map((x) => [+x[0].toFixed(2), +x[1].toFixed(2)]);
  return { lines, dur, wip: WIP, words, sils };
}

// La connexion Google dure une heure : avant qu'elle expire, on se reconnecte en silence (aller-retour de page) ;
// la préparation, enregistrée passage par passage, reprend d'elle-même au retour.
async function prepRelogin() {
  const last = ls.get('cpc:silentFail', 0);
  if (last && Date.now() - last < 15 * 60e3) throw new NeedAuth();
  ls.set('cpc:prepRelog', Date.now());
  login(true, { v: 'settings' });
  await new Promise(() => {});
}

/* ---------- Un livre, puis la file d'attente (qui reprend toute seule) ---------- */
let prepLock = null;
async function prepAwake(on) {
  try { if (on && !prepLock && 'wakeLock' in navigator) prepLock = await navigator.wakeLock.request('screen'); else if (!on && prepLock) { await prepLock.release(); prepLock = null; } } catch (e) { prepLock = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && PREP.run) { prepLock = null; prepAwake(true); } });
function prepCanRun() { const mob = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)); return !!navigator.gpu && !mob; }
async function prepareBook(s) {
  if (PREP.run) return;
  if (!prepCanRun()) { toast('La préparation du texte se fait sur le Mac (ou un ordinateur avec carte graphique).'); return; }
  const gloss = glossaryFor(s);
  const ctx = { model: 'turbo', gloss, prev: '', fix: nameFixer(gloss), stats: { wins: 0, weak: 0 } };
  Object.assign(PREP, { run: true, stop: false, err: null, sid: s.id, title: s.title, i: 0, n: 0, pct: 0, msg: 'Préparation…' }); prepPaint(); prepAwake(true);
  try {
    await prepIndex(true);
    const todo = s.tomes.filter((t) => t.kind === 'audio' && !PREPIX.has('tr4-' + t.id + '.json'));
    PREP.n = todo.length;
    for (const t of todo) {
      if (PREP.stop) break;
      PREP.i++; PREP.pct = 0; PREP.msg = chapterLabelOf(t); prepPaint();
      const r = await prepChapter(t, ctx); if (!r) break;
      await idbPut('trans', t.id, { segs: r.lines, words: r.words, sils: r.sils, cov: [[0, 1e9]], done: true, ver: 4 }).catch(() => {});
      await prepPut(t, { v: 4, model: 'whisper-large-v3-turbo', dur: r.dur, segs: r.lines, words: r.words, sils: r.sils });
      try { await tx('trans', 'readwrite', (st) => st.delete(r.wip)); } catch (e) {}
      if (TR.t && TR.t.id === t.id) { TR.segs = r.lines; TR.cov = [[0, 1e9]]; TR.src = 'prep'; TR.ver = 4; paintTranscript(true); TR.book(t); }
    }
    PREP.msg = PREP.stop ? 'Arrêté' : 'Terminé'; if (!PREP.stop) toast('Texte prêt : « ' + s.title + ' »');
  } catch (e) { PREP.err = e; PREP.msg = 'Erreur : ' + (e instanceof NeedAuth ? 'connexion Google expirée' : e && e.message ? e.message : e); }
  finally { PREP.run = false; prepPaint(); if (!PREPQ_RUNNING) prepAwake(false); }
}
let PREPQ_RUNNING = false;
// File d'attente gardée dans le navigateur : si l'onglet est fermé ou rechargé, elle repart à la réouverture
async function prepareQueue(ids) {
  if (ids) ls.set('cpc:prepq', ids);
  if (PREPQ_RUNNING) return;
  // un seul onglet prépare à la fois (deux onglets ouverts sur le Mac ne font pas le travail en double)
  if (navigator.locks && navigator.locks.request) return navigator.locks.request('cpc-prep', { ifAvailable: true }, (lock) => (lock ? runPrepQueue() : ids && toast('La préparation tourne déjà dans un autre onglet.')));
  return runPrepQueue();
}
async function runPrepQueue() {
  if (PREPQ_RUNNING) return; PREPQ_RUNNING = true;
  try {
    let fails = 0;
    for (;;) {
      const q = ls.get('cpc:prepq', []); if (!q.length) break;
      const s = seriesOf(q[0]);
      if (!s) { ls.set('cpc:prepq', q.slice(1)); continue; }
      await prepareBook(s);
      if (PREP.stop) break;
      if (PREP.err instanceof NeedAuth) { try { await prepRelogin(); } catch (e) { toast('Reconnecte-toi à Google pour continuer la préparation du texte.'); break; } }
      if (/^Erreur/.test(PREP.msg)) { if (++fails > 3) break; await new Promise((r) => setTimeout(r, 20000 * fails)); continue; }
      fails = 0; ls.set('cpc:prepq', ls.get('cpc:prepq', []).filter((x) => x !== s.id));
    }
  } finally { PREPQ_RUNNING = false; prepAwake(false); prepPaint(); }
}
function prepStop() { PREP.stop = true; PREP.msg = 'Arrêt…'; ls.del('cpc:prepq'); prepPaint(); }
// Reprise automatique au démarrage de l'appli (sur le Mac), une fois la bibliothèque chargée
;(function prepResume() {
  let tries = 0;
  const tick = () => {
    if (!ls.get('cpc:prepq', []).length || !prepCanRun() || /noprep/.test(location.hash)) return;
    if (typeof LIB === 'undefined' || !LIB || !LIB.series || !LIB.series.length || !tokenOk()) { if (++tries < 60) setTimeout(tick, 3000); return; }
    toast('Je reprends la préparation du texte des livres audio.');
    prepareQueue();
  };
  setTimeout(tick, 5000);
})();

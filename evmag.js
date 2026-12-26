/* SuGoy — evmag.js : les événements qui n'ont pas de dossier à eux dans le Drive, mais que tes magazines français publient
   (« Le complexe du messie » dans X-Men n° 140 à 143 et Astonishing X-Men n° 41 à 43…), et ceux de tes albums Must-Have.
   Sommaires d'après comicsvf.com et bedetheque.com (et les couvertures quand le sommaire manque). Rien n'est déplacé dans le Drive : l'appli réunit les numéros sur une page. */

// Les revues citées plus bas → leur nom dans le Drive
const EVM_S = {
  xm: 'X-Men', ax: 'Astonishing X-Men', xu: 'X-Men Universe', mu: 'Marvel Universe', mi: 'Marvel Icons', mh: 'Marvel Heroes', me: 'Marvel Elite',
  mg: 'Marvel Mega', mt: 'Marvel Top', mm: 'Marvel Magazine', mc: 'Marvel Crossover', ms: 'Marvel Saga', st: 'Marvel Stars', mk: 'Marvel Knights',
  sm: 'Spider-Man', su: 'Spider-Man Universe', ss: 'Spider-Man Semic', wo: 'Wolverine', xf: 'X-Force', fx: 'Facteur X', ca: 'Cable', gx: 'Generation X',
  xs: 'X-Men Semic', xg: 'X-Men Saga', sps: 'Spécial Strange', str: 'Strange', so: 'Strange Origins', ti: 'Titans', no: 'Nova', sy: 'Spidey', tb: 'Top BD',
  rc: 'Récits complets', th: 'Thor Version Intégrale', thr: 'Thor Le retour des heros', dd: 'Daredevil', mn: 'Moon Knight Semic', gr: 'Ghost Rider Semic', ps: 'Punisher', ve: 'Venom',
  si: 'Silver Surfer', av: 'Avengers', axm: 'Avengers & X-Men', ua: 'Uncanny Avengers', au: 'Avengers Universe', aa: 'All-New Avengers', anx: 'All-New X-Men',
  im: 'Iron Man', hk: 'Hulk', dp: 'Deadpool', ul: 'Ultimates', uu: 'Ultimate Universe', us: 'Ultimate Saga', un: 'Ultimate Universe Now', usm: 'Ultimate Spider-Man',
  uxm: 'Ultimate X-Men', uff: 'Ultimate Fantastic Four', gg: 'Les Gardiens de la Galaxie', la: 'Marvel Legacy - Avengers', lx: 'Marvel Legacy - X-Men',
  ls: 'Marvel Legacy - Spider-Man', ff: 'Fantastic Four Renaissance Heros', fr: 'Fantastic Four Le retour des heros', x2: 'X-Men Aventures', exm: 'Les étranges X-Men',
  wv: 'Wolverines', dr: 'Dark Reign', fsx: 'Fresh Start - X-Men', bat: 'Batman The New 52', fl: 'The Flash', must: 'Must-Have'
};
const EVM = [];

const evmHors = (p) => /hors[- ]s[ée]rie/i.test(p), evmExtra = (p) => /^extra\b/i.test(p);
// « 1 » : la série 1 ; « 1h » : ses hors-séries ; « x » : Extra ; « h » : les hors-séries ; rien : la série régulière
function evmInPart(p, code) {
  p = p || '';
  if (code === 'x') return evmExtra(p) && !evmHors(p);
  if (code === 'h') return /^hors[- ]s[ée]ries?$/i.test(p);
  if (code === 'a') return true;
  const m = code.match(/^(\d)(h?)$/); if (m) return new RegExp('^S[ée]rie ' + m[1] + '\\b', 'i').test(p) && evmHors(p) === !!m[2];
  return !evmHors(p) && !evmExtra(p);
}
let EVMX = null; // titre de revue → sa série dans la bibliothèque
function evmSeries(k) {
  if (!EVMX || EVMX.at !== LIBSIG) {
    EVMX = { at: LIBSIG, m: new Map() };
    for (const s of (typeof _partAll === 'function' ? _partAll : partSeries)('comics')) { const t = s.title.replace(/\s*\(magazine\)$/i, ''); if (!EVMX.m.has(t) || s.mag) EVMX.m.set(t, s); }
  }
  return EVMX.m.get(EVM_S[k]) || null;
}
// « xm.1:140-143 » → les tomes, dans l'ordre ; un numéro absent du Drive garde sa place, en « Non dispo »
function evmPick(spec) {
  const out = [];
  for (const tok of String(spec || '').split(/\s+/).filter(Boolean)) {
    if (tok.startsWith('no!')) { out.push({ miss: tok.slice(3).replace(/_/g, ' ') }); continue; } // un numéro que tu n'as pas, dans une revue ou une série absente
    const m = tok.match(/^([a-z0-9]+)(?:\.(\w+))?:(.+)$/); if (!m) continue;
    const s = evmSeries(m[1]), code = m[2] || '', nm = EVM_S[m[1]];
    if (m[1] === 'must') { const t = s && s.tomes.find((x) => x.title === m[3].replace(/_/g, ' ')); if (t) out.push({ t, nm: t.title, alb: true }); continue; }
    if (!s) continue; // une revue que tu n'as pas du tout : on n'en parle pas
    const lab = (n) => (m[1] === 'bat' ? 'Batman ' + (code === 'a' ? 'Annual ' : '') + '#' + n : m[1] === 'fl' ? 'The Flash #' + n : nm + (code === 'x' ? ' Extra' : '') + (/h$/.test(code) ? ' hors-série ' : ' n°') + n);
    for (const r of m[3].split(',')) {
      const [a, z] = r.split('-').map(Number);
      for (let n = a; n <= (z || a); n++) {
        const seek = (c) => s.tomes.find((x) => {
          const q = String(x.title).match(/^(.*?)0*(\d+)(?:\s*\(.*\))?$/); if (!q || +q[2] !== n) return false;
          if (!s.mag) return /annual/i.test(q[1]) === (c === 'a') && !/backup/i.test(q[1]);
          return evmInPart(x.part, c);
        });
        // des hors-séries d'une seule série n'ont pas toujours son numéro dans leur partie
        const t = seek(code) || (/^\dh$/.test(code) ? seek('h') : null);
        out.push(t ? { t, nm: lab(n) } : { miss: lab(n) });
      }
    }
  }
  return out;
}
// Une « version » faite de numéros pris dans plusieurs revues. Les tomes gardent leur identité : la lecture en cours est la même partout.
function evmSerie(e) {
  const tomes = [], notes = [], seen = new Set(); let prev = '', have = 0;
  const put = (part, spec, main) => {
    for (const x of evmPick(spec)) {
      const p = x.alb ? 'En album' : part, id = x.t ? x.t.id : x.miss; if (seen.has(id)) continue; seen.add(id);
      if (x.t) { tomes.push({ ...x.t, title: x.nm, part: x.t.sub ? p + ' · ' + x.t.sub.replace(/^extra · /i, '') : p, vs: 1 }); prev = x.t.id; if (main) have++; }
      else notes.push({ title: x.miss, part: p, ...(prev ? { after: prev } : {}) });
    }
  };
  put('Prélude', e.pre); put('Événement', e.main, true); put('Tie-ins', e.tie);
  if (!have) return null; // aucun numéro de l'histoire elle-même : l'événement n'est pas dans le Drive
  return { id: 'evm~' + nrmKey(e.n), title: e.n, tomes, ...(notes.length ? { notes } : {}), hint: 'comics', path: 'Marvel', mag: true, event: true, ev: e.n, virt: true, y0: e.y, y1: e.y };
}
let EVMC = { at: '', list: [] };
const _buildComicsEv = buildComics;
buildComics = function () {
  const cx = _buildComicsEv();
  if (!LIB || !EVM.length) return cx;
  if (EVMC.at !== LIBSIG) EVMC = { at: LIBSIG, list: EVM.map((e) => [e, evmSerie(e)]).filter((x) => x[1]) };
  for (const [, s] of EVMC.list) if (!SIDX.has(s.id)) SIDX.set(s.id, s);
  if (cx.evm === EVMC) return cx;
  cx.evm = EVMC;
  for (const [e, s] of EVMC.list) {
    const key = nrmKey(e.n); if (cx.evByKey.has(key)) continue; // un dossier à son nom passe devant
    const hs = e.h || [];
    const ev = { key, name: e.n, year: e.y, versions: [s], labels: [s.tomes.every((t) => /^En album/.test(t.part)) ? 'Albums' : 'Dans tes magazines'], n: s.tomes.length, heroes: hs, pub: e.pub || 'Marvel', virt: true };
    cx.events.push(ev); cx.evByKey.set(key, ev);
  }
  cx.events.sort((a, b) => (a.year || 9999) - (b.year || 9999) || evOrd(a.name) - evOrd(b.name) || natural(a.name, b.name));
  return cx;
};
// L'ordre de parution à l'intérieur d'une même année
const EV_ORD = ['Inferno', 'Acts of Vengeance', 'Infinity Gauntlet', 'Infinity War', 'X-Cutioner’s Song', 'Maximum Carnage', 'Croisade cosmique', 'Fatal Attractions', 'Bloodties',
  'Starblast', 'Phalanx Covenant', 'Hands of the Mandarin', 'Legion Quest', 'Age of Apocalypse', 'Atlantis Rising', 'Planet of the Symbiotes', 'Maximum Clonage', 'DC vs Marvel', 'Onslaught', 'Heroes Reborn', 'Apocalypse: The Twelve', 'Maximum Security', 'House of M', 'Spider-Man: The Other',
  'Planet Hulk', 'Civil War', 'Annihilation', 'Ultimate Power', 'Annihilation: Conquest', 'World War Hulk', 'One More Day', 'Messiah Complex', 'Dark Reign', 'Ultimatum', 'War of Kings', 'Messiah War', 'Utopia', 'Necrosha',
  'Realm of Kings', 'Siege', 'Second Coming', 'World War Hulks', 'The Thanos Imperative', 'Curse of the Mutants', 'Shadowland', 'Chaos War', 'Age of X', 'Fear Itself', 'Schism', 'Spider-Island',
  'Avengers vs X-Men', 'Night of the Owls', 'Minimum Carnage', 'Age of Ultron', 'X-Termination', 'The Enemy Within', 'Infinity', 'Battle of the Atom', 'Cataclysm', 'The Trial of Jean Grey', 'Original Sin', 'Death of Wolverine', 'AXIS', 'Spider-Verse',
  'Black Vortex', 'Ultron Forever', 'Secret Wars', 'Avengers: Standoff', 'Apocalypse Wars', 'Civil War II', 'The Clone Conspiracy', 'Death of X', 'Inhumans vs X-Men', 'Monsters Unleashed', 'The Button', 'Secret Empire', 'Till Death Do Us…',
  'Weapons of Mutant Destruction', 'Generations', 'Venomverse', 'Venom Inc.', 'Avengers: No Surrender', 'Poison-X', 'Infinity Wars', 'Extermination', 'Spider-Geddon', 'War of the Realms', 'House of X', 'Absolute Carnage'];
const evOrd = (n) => { const i = EV_ORD.indexOf(n); return i < 0 ? 500 : i; };
function evmAdd(n, y, by, h, main, o) { const e = { n, y, by, h, main, ...(o || {}) }; EVM.push(e); EVENT_INFO[n] = { by, ...(e.alt ? { alt: e.alt } : {}) }; }

/* ---------- La liste : nom, année américaine, auteurs, personnages, numéros de l'histoire, puis prélude et récits liés ---------- */
// Les années 80
evmAdd('Contest of Champions', 1982, 'Mark Gruenwald, Steven Grant, Bill Mantlo, John Romita Jr.', ['Avengers'], 'rc:3', { alt: 'Le tournoi des champions' });
evmAdd('Mutant Massacre', 1986, 'Chris Claremont, Louise Simonson, John Romita Jr.', ['X-Men', 'Thor'], 'sps:56 sy:96 sps:57 sy:97 ti:112 th:1 sy:98 sps:58', { alt: 'Le massacre mutant' });
evmAdd('Fall of the Mutants', 1988, 'Chris Claremont, Louise Simonson, Marc Silvestri', ['X-Men', 'Daredevil'], 'sps:63-64 sy:110-113 ti:124-126', { alt: 'La chute des mutants', tie: 'rc:22 no:143' });
evmAdd('Inferno', 1989, 'Chris Claremont, Louise Simonson, Marc Silvestri', ['X-Men', 'Spider-Man', 'Avengers', 'Daredevil', 'Fantastic Four'], 'sps:68 fx:5-8', { tie: 'str:251-252 no:149-150 dd:6-7 ti:133-134 ss:4-5' });
evmAdd('Acts of Vengeance', 1989, 'John Byrne, Paul Ryan', ['Avengers', 'Spider-Man', 'X-Men', 'Wolverine', 'Daredevil', 'Moon Knight', 'Fantastic Four'], 'ti:142-146', { alt: 'Les actes de vengeance', tie: 'str:254-257 no:157-160 sps:72-74 wo.1:10 dd:12 mn:4-5 th:20 fx:14 xs:7-11' });
// Les années 90
evmAdd('X-Tinction Agenda', 1990, 'Chris Claremont, Louise Simonson, Jim Lee, Rob Liefeld', ['X-Men'], 'sps:78-80');
evmAdd('Infinity Gauntlet', 1991, 'Jim Starlin, George Pérez, Ron Lim', ['Cosmique', 'Avengers'], 'rc:33-35', { alt: 'Le défi de Thanos', pre: 'rc:31' });
evmAdd('X-Cutioner’s Song', 1992, 'Scott Lobdell, Peter David, Fabian Nicieza', ['X-Men'], 'xs:7 xf:9 sps:90 fx:27 xs:8 fx:28 xf:10', { alt: 'Le chant du bourreau' });
evmAdd('Maximum Carnage', 1993, 'David Michelinie, J.M. DeMatteis, Mark Bagley', ['Venom', 'Spider-Man'], 'ss:13-14');
evmAdd('Fatal Attractions', 1993, 'Scott Lobdell, Fabian Nicieza, Larry Hama', ['X-Men', 'Wolverine'], 'fx:32 xf:14 sps:95 xs:13 wo.1:32 ti:193', { alt: 'Attractions fatales' });
evmAdd('Bloodties', 1993, 'Bob Harras, Fabian Nicieza', ['Avengers', 'X-Men'], 'tb:37', { alt: 'Les liens du sang' });
evmAdd('Starblast', 1994, 'Mark Gruenwald, Herb Trimpe', ['Fantastic Four', 'Cosmique'], 'no:200-207');
evmAdd('Phalanx Covenant', 1994, 'Scott Lobdell, Fabian Nicieza, Larry Hama', ['X-Men', 'Wolverine'], 'sps:101 xs:18 sps:102 ca:9 ti:203 wo.1:38 ca:10', { alt: 'Le complot Phalanx' });
evmAdd('Hands of the Mandarin', 1994, 'Dan Abnett, Andy Lanning, Len Kaminski', ['Iron Man', 'Avengers'], 'ti:201-202 str:311 ti:203 str:312-313', { alt: 'Le Mandarin Empereur', pre: 'str:310' });
evmAdd('Legion Quest', 1995, 'Scott Lobdell, Fabian Nicieza, Mark Waid', ['X-Men'], 'sps:105 xs:20 sps:106', { alt: 'La quête de Légion', pre: 'fx:40', tie: 'ca:12' });
evmAdd('Age of Apocalypse', 1995, 'Scott Lobdell, Fabian Nicieza, Joe Madureira, Andy Kubert', ['X-Men', 'Wolverine'], 'xs:21 sps:109 ti:208 xf:24 wo.1:41 xs:22 fx:42 ca:13 sps:110 ti:209 sps:111 ti:210 xf:25 wo.1:42 xs:23 fx:43 ca:14 sps:112 ti:211 xs:24', { alt: 'L’Ère d’Apocalypse', pre: 'sps:107-108', tie: 'tb:42 xs.h:1 mm:28-29 xm.x:53-54' });
evmAdd('Atlantis Rising', 1995, 'Tom DeFalco, Paul Ryan', ['Fantastic Four'], 'no:222-225');
evmAdd('Planet of the Symbiotes', 1995, 'David Michelinie', ['Venom', 'Spider-Man'], 'mg:1', { alt: 'La planète des symbiotes' });
evmAdd('Maximum Clonage', 1995, 'Tom DeFalco, Todd Dezago, Tom Lyle', ['Spider-Man'], 'ss.h:3 str:322 ss.h:4', { alt: 'La saga du clone', pre: 'ss.h:2' });
evmAdd('Onslaught', 1996, 'Scott Lobdell, Mark Waid, Adam Kubert, Andy Kubert', ['X-Men', 'Avengers', 'Fantastic Four', 'Hulk', 'Spider-Man'], 'xm.x:4-6 mg.h:2 xm.1:13 xg:5 mg.h:3 xg:7', { tie: 'mg:4 ca:21 xf:32 mm:12 av.1:13 si:13 gx:1-2 wo.1:50 fx:51 sm.1:13 mm:14 xm.x:7-8 mh.2h:2' });
evmAdd('Heroes Reborn', 1996, 'Jim Lee, Rob Liefeld, Scott Lobdell, Whilce Portacio', ['Fantastic Four', 'Avengers', 'Iron Man'], 'ff:1-12 im.2:1-12 mc:12 mt.1:11', { alt: 'La renaissance des héros', tie: 'mt.1:20-21' });
evmAdd('Operation: Zero Tolerance', 1997, 'Scott Lobdell, Larry Hama, James Robinson', ['X-Men', 'Wolverine'], 'xm.1:24 wo.1:61 gx:7 xf:39 xm.x:12 mt.1:10 mg.h:5', { alt: 'Opération Tolérance Zéro', pre: 'xm.1:22' });
evmAdd('Magneto War', 1999, 'Alan Davis, Fabian Nicieza', ['X-Men'], 'xm.1:38-39');
// Les années 2000
evmAdd('Apocalypse: The Twelve', 2000, 'Alan Davis, Terry Kavanagh', ['X-Men', 'Wolverine'], 'xm.1:48 xu.1:15 wo.1:85-86 xu.1:16 xm.1:49', { alt: 'Apocalypse : Les Douze' });
evmAdd('Maximum Security', 2000, 'Kurt Busiek, Jerry Ordway', ['Avengers', 'Captain America', 'Thor', 'X-Men', 'Spider-Man', 'Iron Man'], 'mg.h:14', { tie: 'mh.1:12 me:12 xm.1:59 sm.2:23 mh.1h:9' });
evmAdd('Avengers Disassembled', 2004, 'Brian Michael Bendis, David Finch', ['Avengers', 'Captain America', 'Iron Man', 'Thor'], 'mi.1:1-5', { alt: 'Chaos', tie: 'mi.1h:1-2' });
evmAdd('Spider-Man: The Other', 2005, 'J. Michael Straczynski, Peter David, Reginald Hudlin', ['Spider-Man'], 'sm.2:79-82', { alt: 'L’Autre' });
evmAdd('Annihilation', 2006, 'Keith Giffen, Andrea Di Vito', ['Cosmique'], 'mu.1:1-4', { tie: 'mu.1:7 must:Annihilation' });
evmAdd('Planet Hulk', 2006, 'Greg Pak, Carlo Pagulayan', ['Hulk'], 'must:Planet_Hulk');
evmAdd('Ultimate Power', 2006, 'Brian Michael Bendis, J. Michael Straczynski, Greg Land', ['Avengers', 'Fantastic Four', 'X-Men', 'Spider-Man'], 'ul:30-36');
evmAdd('Annihilation: Conquest', 2007, 'Dan Abnett, Andy Lanning, Tom Raney', ['Cosmique'], 'mu.1:8-12', { alt: 'Annihilation : Conquête' });
evmAdd('One More Day', 2007, 'J. Michael Straczynski, Joe Quesada', ['Spider-Man'], 'sm.2:100-101', { alt: 'Un jour de plus' });
evmAdd('Messiah Complex', 2007, 'Mike Carey, Ed Brubaker, Craig Kyle, Chris Yost', ['X-Men'], 'xm.1:140 ax:41 xm.1:141 ax:42 xm.1:142 ax:43 xm.1:143', { alt: 'Le complexe du messie', pre: 'xm.1:135 xm.1:137-138 ax:38-39' });
evmAdd('War of Kings', 2009, 'Dan Abnett, Andy Lanning, Paul Pelletier', ['Cosmique', 'X-Men'], 'mu.1:18-24', { alt: 'La guerre des rois' });
evmAdd('Messiah War', 2009, 'Craig Kyle, Chris Yost, Duane Swierczynski, Ariel Olivetti', ['X-Men', 'Deadpool'], 'ax:59-62', { alt: 'La guerre du messie' });
evmAdd('Ultimatum', 2009, 'Jeph Loeb, David Finch', ['Avengers', 'X-Men', 'Spider-Man', 'Fantastic Four'], 'ul:41-43', { tie: 'ul.h:10' });
evmAdd('Utopia', 2009, 'Matt Fraction, Marc Silvestri', ['X-Men', 'Avengers'], 'xm.1:159 dr:8 xm.1:160 dr:9 xm.1:161');
evmAdd('Necrosha', 2009, 'Craig Kyle, Chris Yost, Clayton Crain', ['X-Men'], 'ax:67 xm.1:165 ax:68 xm.1:166 ax:69 xm.1:167');
evmAdd('Realm of Kings', 2010, 'Dan Abnett, Andy Lanning', ['Cosmique'], 'mu.1:25-28');
evmAdd('Second Coming', 2010, 'Craig Kyle, Chris Yost, Matt Fraction, Zeb Wells, Mike Carey', ['X-Men'], 'xm.2:1 xu.2:1 xm.2:2 xu.2:2 xm.2:3 xu.2:3 xm.2:4', { alt: 'Le retour du messie', pre: 'xm.2h:1' });
evmAdd('The Thanos Imperative', 2010, 'Dan Abnett, Andy Lanning, Miguel Sepulveda', ['Cosmique'], 'mu.2:1-2', { tie: 'mu.2:3-4' });
evmAdd('Curse of the Mutants', 2010, 'Victor Gischler, Paco Medina', ['X-Men'], 'xu.2:4-6 xm.x:85 xu.2:7', { alt: 'La malédiction des mutants' });
evmAdd('Shadowland', 2010, 'Andy Diggle, Billy Tan', ['Daredevil', 'Punisher', 'Moon Knight', 'Spider-Man'], 'mh.x:7', { tie: 'mu.1h:10' });
evmAdd('World War Hulks', 2010, 'Jeph Loeb, Greg Pak', ['Hulk', 'Avengers'], 'st:3 mh.3:3 st:4 mh.3:4 st:5 mh.3:5', { pre: 'mh.2:38', tie: 'mt.2:1-2' });
evmAdd('Chaos War', 2010, 'Greg Pak, Fred Van Lente, Khoi Pham', ['Avengers', 'Thor', 'Hulk'], 'mu.1:29-31');
evmAdd('Age of X', 2011, 'Mike Carey, Clay Mann, Steve Kurth', ['X-Men'], 'xm.x:88-89 xu.h:2', { alt: 'L’Ère X' });
evmAdd('Schism', 2011, 'Jason Aaron, Carlos Pacheco, Adam Kubert', ['X-Men', 'Wolverine'], 'xm.2:15 xm.x:90 xm.2:16', { alt: 'Schisme' });
evmAdd('Spider-Island', 2011, 'Dan Slott, Humberto Ramos', ['Spider-Man', 'Venom'], 'sm.3:1-2 su.1:3 sm.3:3');
// Marvel Now et après
evmAdd('Minimum Carnage', 2012, 'Cullen Bunn, Chris Yost', ['Venom', 'Spider-Man'], 'su.1:7');
evmAdd('X-Termination', 2013, 'David Lapham, Greg Pak, Marjorie Liu', ['X-Men'], 'xu.4:6-7');
evmAdd('The Enemy Within', 2013, 'Kelly Sue DeConnick, Scott Hepburn', ['Avengers'], 'au.1:7-9', { alt: 'L’ennemi intime' });
evmAdd('Battle of the Atom', 2013, 'Brian Michael Bendis, Jason Aaron, Brian Wood', ['X-Men'], 'xm.4:9-10', { alt: 'La bataille de l’atome' });
evmAdd('Cataclysm', 2013, 'Brian Michael Bendis, Mark Bagley', ['Avengers', 'Spider-Man', 'X-Men'], 'uu:14-15', { alt: 'Cataclysme', pre: 'us:4', tie: 'un:1' });
evmAdd('The Trial of Jean Grey', 2014, 'Brian Michael Bendis, Stuart Immonen, Sara Pichelli', ['X-Men', 'Cosmique'], 'xm.4:15 im.4:15 xm.4:16 im.4:16 xm.4:17 im.4:17', { alt: 'Le procès de Jean Grey' });
evmAdd('Death of Wolverine', 2014, 'Charles Soule, Steve McNiven', ['Wolverine', 'Deadpool'], 'wo.4:23-24', { alt: 'La mort de Wolverine', tie: 'dp.4:13 wv:1-4 wv.h:1-2 must:Wolverine_-_La_mort_de_Wolverine' });
evmAdd('AXIS', 2014, 'Rick Remender, Adam Kubert, Leinil Francis Yu, Jim Cheung', ['Avengers', 'X-Men', 'Spider-Man', 'Deadpool'], 'axm:1-4', { alt: 'Avengers & X-Men : Axis', pre: 'xu.4:23 au.1:23', tie: 'sm.2h:6 xm.4:25 xm.4h:1 dp.4:12 mu.3:12' });
evmAdd('Black Vortex', 2015, 'Sam Humphries, Brian Michael Bendis, Ed McGuinness', ['Cosmique', 'X-Men'], 'gg.1:9-10 xm.4:28-29 gg.1:11 xm.4:30 gg.1:12', { alt: 'Le Vortex noir' });
evmAdd('Ultron Forever', 2015, 'Al Ewing, Alan Davis', ['Avengers'], 'ms.h:6');
evmAdd('Avengers: Standoff', 2016, 'Nick Spencer, Mark Waid, Gerry Duggan', ['Avengers', 'Captain America'], 'aa:6-9', { alt: 'L’Affrontement' });
evmAdd('Apocalypse Wars', 2016, 'Jeff Lemire, Cullen Bunn, Dennis Hopeless', ['X-Men'], 'anx:5-7', { alt: 'Les Guerres d’Apocalypse' });
evmAdd('Death of X', 2016, 'Charles Soule, Jeff Lemire, Aaron Kuder', ['X-Men'], 'anx.h:3', { alt: 'Mort sous X' });
evmAdd('Till Death Do Us…', 2017, 'Gerry Duggan, Joshua Corin', ['Deadpool', 'Spider-Man'], 'dp.5:5-6', { alt: 'Jusqu’à ce que la mort…' });
evmAdd('Weapons of Mutant Destruction', 2017, 'Greg Pak, Greg Land', ['X-Men', 'Hulk', 'Wolverine'], 'xu.5:2-3', { alt: 'Armes de destruction mutante' });
evmAdd('Venomverse', 2017, 'Cullen Bunn, Iban Coello', ['Venom', 'Spider-Man'], 'ls.x:2', { pre: 'su.3:5', tie: 'ls.x:3' });
evmAdd('Avengers: No Surrender', 2018, 'Mark Waid, Al Ewing, Jim Zub, Pepe Larraz', ['Avengers'], 'la:3-7', { alt: 'Jusqu’à la mort' });
evmAdd('Poison-X', 2018, 'Cullen Bunn, Jorge Molina', ['X-Men', 'Venom'], 'lx:5');
evmAdd('Extermination', 2018, 'Ed Brisson, Pepe Larraz', ['X-Men'], 'fsx.1:8', { tie: 'must:X-Men_-_Extermination' });
// DC
evmAdd('Night of the Owls', 2012, 'Scott Snyder, Greg Capullo', ['Batman'], 'bat:8-9 bat.a:1', { alt: 'La Nuit des Hiboux', pub: 'DC' });
evmAdd('The Button', 2017, 'Tom King, Joshua Williamson, Jason Fabok, Howard Porter', ['Batman', 'The Flash'], 'no!Batman_#21 fl:21 no!Batman_#22 fl:22', { alt: 'Le Badge', pub: 'DC' });

// Les fils de lecture : ce qui se lit avant et après
EVENT_CHAINS.push(
  ['Infinity Gauntlet', 'Infinity War', 'Croisade cosmique', 'Annihilation', 'Annihilation: Conquest', 'War of Kings', 'Realm of Kings', 'The Thanos Imperative', 'Infinity', 'Black Vortex', 'Infinity Wars'],
  ['Mutant Massacre', 'Fall of the Mutants', 'Inferno', 'X-Tinction Agenda', 'X-Cutioner’s Song', 'Fatal Attractions', 'Phalanx Covenant', 'Legion Quest', 'Age of Apocalypse', 'Onslaught', 'Operation: Zero Tolerance', 'Magneto War', 'Apocalypse: The Twelve', 'House of M', 'Messiah Complex', 'Messiah War', 'Utopia', 'Necrosha', 'Second Coming', 'Curse of the Mutants', 'Age of X', 'Schism', 'Avengers vs X-Men', 'Battle of the Atom', 'The Trial of Jean Grey', 'AXIS'],
  ['Spider-Man: The Other', 'One More Day', 'Spider-Island', 'Spider-Verse'],
  ['Maximum Carnage', 'Planet of the Symbiotes', 'Minimum Carnage', 'Venomverse', 'Venom Inc.', 'Poison-X', 'Absolute Carnage'],
  ['Avengers Disassembled', 'House of M'], ['Planet Hulk', 'World War Hulk', 'World War Hulks'], ['Ultimate Power', 'Ultimatum', 'Cataclysm']
);
// Les événements qui ont leur dossier, sous leur titre français : le nom américain, et l'autre nom dessous
EVENT_INFO['Infinity War'] = { by: 'Jim Starlin, Ron Lim', alt: 'La guerre du pouvoir' };
EVENT_INFO['Croisade cosmique'] = { ...(EVENT_INFO['Croisade cosmique'] || {}), alt: 'Infinity Crusade' };
EVENT_INFO['Venom Inc.'] = { by: 'Dan Slott, Mike Costa, Ryan Stegman' };
EVENT_INFO['The Clone Conspiracy'] = { ...(EVENT_INFO['The Clone Conspiracy'] || {}), alt: 'La Conspiration des clones' };

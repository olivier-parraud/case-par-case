/* SuGoy 5 — v5.js : la nouvelle interface, posée par-dessus l'appli (rien n'est retiré du reste).
   1. l'Accueil : la case où tu t'es arrêté, puis une bande en biais par rayon ;
   2. les couvertures qui voyagent d'un écran à l'autre ;
   3. le plein écran des livres audio : pochette et commandes d'un côté, texte de l'autre ;
   4. les rayons : Manga, Comics (sept vues), Livres ;  5. les fiches, guides, événements et personnages. */
'use strict';

/* ---------- 1. La case où tu t'es arrêté ----------
   En quittant un tome, on garde l'image de la case (ou de la plus grande case de la page) : c'est elle qui ouvre l'Accueil. */
const UNE5 = { id: null, url: '' }, CASE5 = {}; // CASE5 : la même chose, une par univers de comics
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
    UNE5.id = t.id; UNE5.url = c.toDataURL('image/jpeg', 0.84); const sr = seriesOf(t.s), uk = sr && seriesType(sr.id) === 'comics' ? uniSer5(sr) : ''; if (uk) CASE5[uk] = { id: t.id, url: UNE5.url };
    c.toBlob((b) => { if (b) { idbPut('covers', 'une5', { id: t.id, b }).catch(() => {}); if (uk) idbPut('covers', 'une5-' + uk, { id: t.id, b }).catch(() => {}); } c.width = c.height = 1; }, 'image/jpeg', 0.84);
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

/* Ressorts, comme dans la maquette : ils partent de ce qu'on voit à l'écran et gardent leur vitesse, on peut donc les interrompre à tout moment */
const LIVE5 = new Set(); let raf5 = 0, last5 = 0;
const sp5 = (v, draw) => ({ v, to: v, vel: 0, k: 0, c: 0, draw });
const set5 = (s, v) => { s.v = s.to = v; s.vel = 0; LIVE5.delete(s); };
function run5(s, to, o) { o = o || {}; const r = o.r || .42, d = o.d || 1; s.to = to; if (o.v != null) s.vel = o.v; s.k = (2 * Math.PI / r) ** 2; s.c = 4 * Math.PI * d / r; s.done = o.done || null; LIVE5.add(s); if (!raf5) { last5 = performance.now(); raf5 = requestAnimationFrame(tick5); } }
function tick5(now) {
  let dt = Math.min(.034, Math.max(.001, (now - last5) / 1000)); last5 = now; const D = new Set(), F = [];
  for (const s of LIVE5) {
    for (let t = dt; t > 0; t -= .004) { const h = Math.min(t, .004); s.vel += (-s.k * (s.v - s.to) - s.c * s.vel) * h; s.v += s.vel * h; }
    const eps = Math.abs(s.to) > 5 || Math.abs(s.v) > 5 ? .05 : .0008;
    if (Math.abs(s.v - s.to) < eps && Math.abs(s.vel) < eps * 20) { s.v = s.to; s.vel = 0; LIVE5.delete(s); if (s.done) { F.push(s.done); s.done = null; } }
    D.add(s.draw);
  }
  D.forEach((f) => f()); F.forEach((f) => f()); raf5 = LIVE5.size ? requestAnimationFrame(tick5) : 0;
}
const lerp5 = (a, b, k) => a + (b - a) * k, clamp5 = (v, a, b) => Math.min(b, Math.max(a, v));
const rect5 = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
// L'image d'une couverture, recopiée pour voyager au-dessus des écrans
function face5(el) {
  const d = document.createElement('div'); d.className = 'fly55';
  if (el.matches('.u5art')) { const i = $('.u5case', el); if (el.classList.contains('case') && i) d.innerHTML = '<img alt="" src="' + i.src + '">'; else { const c = $('.ctbg', el) || $('.cov', el); if (c) { const q = c.cloneNode(true); q.style.visibility = 'visible'; d.append(q); } } }
  else { const c = el.matches('.cov') ? el : $('.cov', el); if (c) d.append(c.cloneNode(true)); }
  for (const x of $$('[style*="view-transition"]', d)) x.style.viewTransitionName = '';
  return d;
}
const HIDE5 = new Set(), hide5 = (el) => { if (el) { el.style.visibility = 'hidden'; HIDE5.add(el); } }, show5 = () => { for (const el of HIDE5) el.style.visibility = ''; HIDE5.clear(); };
let ANI5 = null; // l'ouverture ou la fermeture en cours
function stop5() { if (!ANI5) return; const a = ANI5; ANI5 = null; a.end(); }
/* Une fiche : la couverture quitte sa place et va se poser en grand, le texte monte derrière elle ; au retour, elle rentre dans le rayon */
function flyPage5(fn, src, id, back) {
  const from = src ? FLY.live || rect5(src) : null, f = src ? face5(src) : null, old = $('#v-' + VIEW), oldV = VIEW;
  fn();
  const nw = $('#v-' + VIEW); if (!nw || nw === old) return;
  const top = back ? old : nw, under = back ? nw : old, to = f && find5(id, VIEW);
  if (!to || !shown5(to)) return; // pas de couverture à faire voyager : la page change d'un coup
  old.hidden = false; const y0 = old.scrollTop; // l'écran quitté reste dessous (ou dessus) le temps du mouvement
  top.classList.add('top5'); under.classList.add('und5');
  const b = to && shown5(to) ? rect5(to) : null, p = sp5(0, draw);
  if (f && b) { f.style.cssText = 'left:' + b.x + 'px;top:' + b.y + 'px;width:' + b.w + 'px;height:' + b.h + 'px'; document.body.append(f); hide5(src); hide5(to); }
  const up = b || !back ? $$('.page > :not(.f5c):not(:has(.f5c)), .shtx, .stx, .evh2, .hxname, .hxst, .hxb, .ctacts', top).filter((e) => !(to && e.contains(to)) && !(src && e.contains(src))).slice(0, 14) : [];
  const roots = up.filter((e) => !up.some((x) => x !== e && x.contains(e)));
  function draw() {
    const k = clamp5(p.v, 0, 1), q = back ? 1 - k : k; // q : à quel point la fiche est là
    top.style.opacity = clamp5(q * 2, 0, 1);
    if (f && b) f.style.transform = 'translate(' + lerp5(from.x - b.x, 0, p.v) + 'px,' + lerp5(from.y - b.y, 0, p.v) + 'px) scale(' + lerp5(from.w / b.w, 1, p.v) + ',' + lerp5(from.h / b.h, 1, p.v) + ')';
    const o = clamp5((q - .3) / .7, 0, 1), t = q === 1 ? '' : 'translateY(' + (1 - q) * 28 + 'px)';
    for (const e of roots) { e.style.opacity = o === 1 ? '' : o; e.style.transform = t; }
  }
  const me = ANI5 = { f, end() { LIVE5.delete(p); if (f) f.remove(); show5(); for (const e of roots) { e.style.opacity = ''; e.style.transform = ''; } top.style.opacity = ''; top.classList.remove('top5'); under.classList.remove('und5'); if (VIEW !== oldV) old.hidden = true; } };
  draw(); run5(p, 1, { r: back ? .36 : .42, done() { if (ANI5 === me) stop5(); } });
}
/* La lecture : la couverture s'avance, puis s'ouvre comme un vrai livre sur la planche. Depuis l'Accueil, c'est la case qui se déplie jusqu'à son cadre. */
const READY5 = () => S.view && S.cur && S.cvEl && S.cvEl.width > 20 || VIEW === 'read' && S.mode === 'text' && window.TV && TV.bk;
function pageRect5(w, h) { const W = innerWidth, H = innerHeight, m = Math.min(14, W * .025), z = Math.min((W - 2 * m) / w, (H - 2 * m) / h); return { x: (W - w * z) / 2, y: (H - h * z) / 2, w: w * z, h: h * z }; }
function holeRect5() { const r = S.view && S.cur ? rect5($('#hole')) : null; return r && r.w > 20 ? r : null; }
const SHAPE5 = () => (innerWidth >= 700 ? [.22, 0, 1, 0, 1, 1, 0, 1] : (() => { const c = $('#v-home .u5art'), m = c && getComputedStyle(c).clipPath.match(/polygon\(([^)]+)\)/); const v = m ? m[1].split(',').flatMap((x) => x.trim().split(/\s+/).map((n) => parseFloat(n) / 100)) : []; return v.length === 8 && v.every((n) => n >= 0 && n <= 1) ? v : [0, 0, 1, 0, 1, 1, 0, .86]; })());
const poly5 = (a, b, k) => 'polygon(' + a.map((v, i) => lerp5(v, b[i], k) * 100 + '%').reduce((s, v, i) => s + (i % 2 ? ' ' : i ? ',' : '') + v, '') + ')', FULL5 = [0, 0, 1, 0, 1, 1, 0, 1];
function flyRead5(fn, src) {
  const from = rect5(src), une = src.matches('.u5art'), f = face5(src), img = $('img', f), old = $('#v-' + VIEW);
  fn(); if (VIEW !== 'read') return;
  const rd = $('#reader'), stg = $('#stage'); old.hidden = false; old.classList.add('und5');
  const nw = (img && img.naturalWidth) || from.w, nh = (img && img.naturalHeight) || from.h, b = pageRect5(nw, nh);
  // la planche derrière la couverture attend d'être prête ; en attendant, la couverture reste fermée, posée à sa place
  f.classList.add('rd5'); f.style.cssText = 'left:' + b.x + 'px;top:' + b.y + 'px;width:' + b.w + 'px;height:' + b.h + 'px'; rd.append(f); hide5(src); stg.style.opacity = 0;
  const p = sp5(0, draw), o = sp5(0, draw), S0 = SHAPE5(); let wait = 0, box = b, t0 = performance.now();
  function draw() {
    const k = clamp5(p.v, 0, 1); rd.style.background = 'rgba(0,0,0,' + clamp5(k * 1.6, 0, 1) + ')'; for (const c of ['#rtop', '#rbot', '#rclose']) $(c).style.opacity = clamp5((k - .5) * 2, 0, 1);
    // la case garde ses proportions : elle est recadrée au départ, entière à l'arrivée
    const s0 = Math.max(from.w / b.w, from.h / b.h), sc = lerp5(s0, 1, p.v), cx = lerp5(from.x + from.w / 2, b.x + b.w / 2, p.v), cy = lerp5(from.y + from.h / 2, b.y + b.h / 2, p.v);
    const q = clamp5(o.v, 0, 1);
    f.style.transform = 'translate(' + (cx - b.x - b.w / 2) + 'px,' + (cy - b.y - b.h / 2) + 'px) scale(' + sc + ')' + (!une && q ? ' perspective(' + b.w * 4 + 'px) rotateY(' + -q * 125 + 'deg)' : '');
    if (une) { // la découpe en biais de l'Accueil s'ouvre en rectangle
      const vw = from.w / (b.w * s0), vh = from.h / (b.h * s0), S1 = S0.map((v, i) => i % 2 ? .5 + (v - .5) * vh : .5 + (v - .5) * vw); f.style.clipPath = poly5(S1, FULL5, clamp5(p.v, 0, 1)); f.style.opacity = 1 - q;
    } else { f.style.transformOrigin = q ? '0 50%' : '50% 50%'; f.style.opacity = clamp5((1 - q) * 5, 0, 1); }
    stg.style.opacity = q > 0 ? 1 : 0;
  }
  const me = ANI5 = { end() { LIVE5.delete(p); LIVE5.delete(o); clearInterval(wait); f.remove(); show5(); stg.style.opacity = ''; rd.style.background = ''; for (const c of ['#rtop', '#rbot', '#rclose']) $(c).style.opacity = ''; old.classList.remove('und5'); if (VIEW !== old.id.slice(2)) old.hidden = true; } };
  draw(); run5(p, 1, { r: .5 });
  wait = setInterval(() => {
    if (ANI5 !== me) { clearInterval(wait); return; }
    if (VIEW !== 'read') { stop5(); return; }
    if (p.v < .82 || !(READY5() || performance.now() - t0 > 20000)) return;
    clearInterval(wait); run5(o, 1, { r: une ? .3 : .55, done() { if (ANI5 === me) stop5(); } });
  }, 40);
}
// Fermer : la planche rapetisse vers sa couverture, qui se referme dessus ; sur l'Accueil, la case reprend sa place en biais
function flyClose5(fn, id, v) {
  const cv = S.cvEl, text = S.mode === 'text'; let snap = null, from = holeRect5();
  if (!text && from && cv && cv.width > 20) try {
    const g = S.mode === 'panel' && S.cur.list && S.cur.list[S.panel] || { x: 0, y: 0, w: cv.width, h: cv.height }, w = Math.min(900, Math.round(g.w)); snap = document.createElement('canvas'); snap.width = w; snap.height = Math.round(w * g.h / g.w); snap.getContext('2d').drawImage(cv, g.x, g.y, g.w, g.h, 0, 0, snap.width, snap.height);
  } catch (e) { snap = null; }
  const pull = PULL5.y || 0; if (from && pull && !PULL5.on) from = { ...from };
  fn(); if (VIEW === 'read') return;
  if (VIEW === 'home') une5Paint();
  const to = snap ? find5(id, VIEW) : null; if (!to || !shown5(to)) { const m = $('#v-' + VIEW); if (m && m.animate) m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease' }); return; }
  const une = to.matches('.u5art'), b = rect5(to), f = document.createElement('div'); f.className = 'fly55 cl5'; f.append(snap);
  if (!une) { const ra = b.w / b.h, w = Math.max(from.w, from.h * ra), h = w / ra; snap.style.cssText = 'position:absolute;left:' + (w - from.w) / 2 + 'px;top:' + (h - from.h) / 2 + 'px;width:' + from.w + 'px;height:' + from.h + 'px'; from = { x: from.x + (from.w - w) / 2, y: from.y + (from.h - h) / 2, w, h }; }
  let lid = null; if (!une) { lid = face5(to); lid.className = 'lid5'; f.append(lid); }
  f.style.cssText = 'left:' + from.x + 'px;top:' + from.y + 'px;width:' + from.w + 'px;height:' + from.h + 'px'; const dim = document.createElement('div'); dim.className = 'dim5'; document.body.append(dim, f); hide5(to);
  const S0 = SHAPE5(), p = sp5(0, draw), s1 = Math.max(b.w / from.w, b.h / from.h), vw = b.w / (from.w * s1), vh = b.h / (from.h * s1), S1 = (une ? S0 : FULL5).map((x, i) => i % 2 ? .5 + (x - .5) * vh : .5 + (x - .5) * vw);
  function draw() {
    const k = p.v, c = clamp5(k, 0, 1); dim.style.opacity = 1 - clamp5(c * 1.4, 0, 1);
    f.style.transform = 'translate(' + lerp5(0, b.x + b.w / 2 - from.x - from.w / 2, k) + 'px,' + lerp5(0, b.y + b.h / 2 - from.y - from.h / 2, k) + 'px) scale(' + lerp5(1, s1, k) + ')';
    if (!lid) f.style.clipPath = poly5(FULL5, S1, c);
    if (lid) { const q = clamp5((c - .1) / .75, 0, 1); lid.style.transform = 'perspective(' + from.w * 4 + 'px) rotateY(' + -(1 - q) * 125 + 'deg)'; lid.style.opacity = clamp5(q * 5, 0, 1); }
  }
  const me = ANI5 = { end() { LIVE5.delete(p); f.remove(); dim.remove(); show5(); } };
  draw(); run5(p, 1, { r: .42, v: v || 0, done() { if (ANI5 === me) stop5(); } });
}
const PULL5 = { y: 0, on: false };
const TAB5 = ['home', 'manga', 'comics', 'livre']; let VOL5 = null;
const _tab5 = tab;
tab = function (n) { VOL5 = { from: curTab(), to: n }; try { _tab5(n); } finally { VOL5 = null; } };
document.body.insertAdjacentHTML('beforeend', '<i id="vl5" aria-hidden="true"></i>');
const _transition5 = transition;
transition = function (kind, fn) {
  const live = ANI5 && ANI5.f && ANI5.f.isConnected ? rect5(ANI5.f) : null; stop5(); FLY.live = live; // interrompue, la couverture repart d'où elle est
  const opening = kind === 'push' || kind === 'open', closing = kind === 'pop' || kind === 'close';
  const nx = route(); if (LAST5 && VIEW === LAST5.v && uniRoot5(LAST5) && uniRoot5(nx) && uniPick5(LAST5) !== uniPick5(nx) && LIB) { FLY.el = null; document.documentElement.classList.toggle('volg5', uniPick5(nx)); _transition5('volet', fn); return; }
  // Accueil, Manga, Comics, Livres : une ligne en biais traverse l'écran. Tout le reste change d'un coup.
  const w = VOL5 && TAB5.indexOf(VOL5.from), z = VOL5 && TAB5.indexOf(VOL5.to);
  if (VOL5 && w >= 0 && z >= 0 && w !== z && VIEW !== 'read') { document.documentElement.classList.toggle('volg5', z < w); _transition5('volet', fn); return; }
  if (reduced || document.hidden || (!opening && !closing)) { _transition5(null, fn); return; }
  const from = VIEW; let src = null, id = '';
  if (opening) {
    src = performance.now() - FLY.at < 700 && shown5(FLY.el) ? FLY.el : null; id = idOf5(src);
    FLY.stack.push(id); if (FLY.stack.length > 40) FLY.stack.shift();
  } else { id = FLY.stack.pop() || ''; if (from === 'read' && S.tome) id = S.tome.id; src = id && from !== 'read' ? find5(id, from) : null; if (src && !shown5(src)) src = null; }
  FLY.el = null;
  try {
    if (from === 'read') { flyClose5(fn, id); return; }
    if (kind === 'open') { if (src && id) flyRead5(fn, src); else { fn(); const r = $('#reader'); if (VIEW === 'read' && r.animate) r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease' }); } return; }
    if (src && id) flyPage5(fn, src, id, closing); else _transition5(null, fn);
  } catch (e) { stop5(); if (VIEW === from) fn(); console.warn(e); }
};
// La sélection de la barre glisse d'un onglet à l'autre
function pill5(sel, box) {
  const el = $(sel + ' ' + box); if (!el) return; let i = $('.ind5', el); if (!i) { i = document.createElement('i'); i.className = 'ind5'; el.prepend(i); }
  const c = $('[aria-current="page"]', el); if (!c || !c.offsetWidth) { i.style.opacity = 0; return; }
  const first = i.style.width === ''; if (first) i.style.transition = 'none'; i.style.opacity = 1; i.style.width = c.offsetWidth + 'px'; i.style.transform = 'translateX(' + c.offsetLeft + 'px)'; if (first) { void i.offsetWidth; i.style.transition = ''; }
}
const PILLX5 = {};
const pills5 = () => { for (const [a, b] of [['#tabs', '.tpill'], ['#side', '.ctnav']]) { const el = $(a + ' ' + b); if (!el) continue; const old = PILLX5[a]; if (!$('.ind5', el) && old) { const i = document.createElement('i'); i.className = 'ind5'; i.style.cssText = old; el.prepend(i); void i.offsetWidth; } pill5(a, b); const i = $('.ind5', el); if (i) PILLX5[a] = i.style.cssText; } };
{ const a = renderTabs, b = renderSide; const strip = (sel) => { const i = $(sel + ' .ind5'); if (i) i.remove(); }; renderTabs = function () { strip('#tabs'); a(); pills5(); }; renderSide = function () { strip('#side'); b(); pills5(); }; }
addEventListener('resize', () => { for (const i of $$('.ind5')) i.style.transition = 'none'; pills5(); requestAnimationFrame(() => { for (const i of $$('.ind5')) i.style.transition = ''; }); });
requestAnimationFrame(pills5); if (document.fonts && document.fonts.ready) document.fonts.ready.then(pills5);

/* Tirer une fiche vers le bas pour la fermer : elle suit le doigt, puis repart avec son élan */
{
  let g = null; const PV = ['series', 'event', 'guide', 'hero', 'coll', 'arc', 'fiche', 'shelf'];
  const main = $('#main'), hist = [], vel = () => { const a = hist[0], b = hist[hist.length - 1]; return a && b && b[1] > a[1] && performance.now() - b[1] < 80 ? (b[0] - a[0]) / (b[1] - a[1]) * 1000 : 0; };
  main.addEventListener('touchstart', (e) => { g = null; if (e.touches.length !== 1 || (route() || {}).tab || !PV.includes(VIEW) || $('.sheet')) return; const v = $('#v-' + VIEW); if (v.scrollTop > 0) return; g = { v, x: e.touches[0].clientX, y: e.touches[0].clientY, on: false }; hist.length = 0; }, { passive: true });
  main.addEventListener('touchmove', (e) => {
    if (!g) return; const x = e.touches[0].clientX, y = e.touches[0].clientY, dx = x - g.x, dy = y - g.y;
    if (!g.on) { if (dy > 9 && dy > Math.abs(dx) * 1.2 && g.v.scrollTop <= 0) { g.on = true; g.y = y; g.v.classList.add('pull5'); } else if (Math.abs(dx) > 9 || dy < -7) { g = null; return; } else return; }
    if (e.cancelable) e.preventDefault(); hist.push([y, performance.now()]); while (hist.length > 2 && performance.now() - hist[0][1] > 90) hist.shift();
    g.d = Math.max(0, y - g.y); g.v.style.transform = 'translateY(' + g.d + 'px)'; g.v.style.opacity = 1 - clamp5(g.d / innerHeight, 0, .6);
  }, { passive: false });
  const end = () => {
    if (!g || !g.on) { g = null; return; } const v = g.v, d = g.d || 0, sp = vel(); g = null;
    const clear = () => { v.style.transform = ''; v.style.opacity = ''; v.classList.remove('pull5'); };
    if (d > 130 || sp > 650) { leave(); setTimeout(clear, 460); return; }
    const s = sp5(d, () => { v.style.transform = 'translateY(' + s.v + 'px)'; v.style.opacity = 1 - clamp5(s.v / innerHeight, 0, .6); }); run5(s, 0, { r: .3, v: sp, done: clear });
  };
  main.addEventListener('touchend', end); main.addEventListener('touchcancel', end);
}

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
phoneHead = function (title) { return '<div class="cthead">' + (U5 && /^(Comics|Chronologie)$/.test(title) ? uniBar5() : '<span class="cthead-t">' + esc(title || '') + '</span>') + settingsBtn() + '</div>'; };

SUBS.comics = [['une', 'À la une'], ['edit', 'Séries'], ...(typeof CT_COLLS !== 'undefined' && CT_COLLS.length ? [['must', CT_COLLS[0].name]] : []), ['events', 'Événements'], ['perso', 'Personnages'], ['chrono', 'Chronologie'], ['runs', 'Runs'], ['kiosk', 'Magazines']];
function subs5(p, cur) {
  return '<nav class="sub5" aria-label="' + PART_NAME[p] + '">' + (p === 'comics' ? uniTabs5(U5) : SUBS[p]).map(([k, l]) => '<button class="press" data-c5="' + k + '" data-p="' + p + '"' + (k === cur ? ' aria-current="page"' : '') + '>' + l + '</button>').join('') + '</nav>';
}
partHead = function (p, list, cur) {
  if (p === 'comics') return uniHead5(cur);
  return '<div class="s5"><h1>' + PART_NAME[p] + '</h1>' + '<p>' + plural(list.length, p === 'livre' ? 'livre' : 'série') + '</p>' + '</div>' + subs5(p, cur);
};

/* ---------- Comics : un univers à la fois ----------
   L'onglet Comics ouvre une planche de quatre cases (Marvel, DC, Star Wars, Indépendants). Chacune mène à la même page, avec seulement ses comics.
   U5 : l'univers affiché, '' sur la page de choix. Il voyage dans l'historique (route.u). Logos fournis par Olivier (dossier logos/) ; la plume des indépendants est dessinée ici. */
let U5 = '', LAST5 = null;
const UNI5 = [
  { k: 'marvel', t: 'Marvel', bg: '#100506', a: '#ed1a23', b: '#9c0f16', img: 'marvel', w: 900, h: 408, s: '<path fill="currentColor" fill-rule="evenodd" d="M4 36C20 25 39 30 50 38C61 30 80 25 96 36C99 60 85 74 69 72C59 71 54 62 50 57C46 62 41 71 31 72C15 74 1 60 4 36zM17 46C20 58 32 61 41 53C35 45 25 42 17 46zM83 46C80 58 68 61 59 53C65 45 75 42 83 46z"/>' },
  { k: 'dc', t: 'DC', bg: '#050a16', a: '#081a3d', b: '#0b2a66', img: 'dc', w: 560, h: 560, s: '<g fill="currentColor"><circle cx="50" cy="15" r="10"/><path d="M36 30Q50 23 64 30C67 50 78 72 96 86C82 83 74 93 63 86C54 95 45 85 36 92C27 84 16 93 4 82C22 70 33 50 36 30z"/></g>' },
  { k: 'starwars', t: 'Star Wars', bg: '#0b0803', a: '#0c0b08', b: '#2b230c', img: 'starwars', w: 634, h: 271, s: '<path fill="currentColor" d="M50 24a26 26 0 0 1 25 19L26 60a26 26 0 0 1 24-36zM29 66l46-16a26 26 0 0 1-46 16z"/><path d="M27 48C12 56 2 64 4 69C7 76 34 71 58 62C82 53 99 40 96 33C94 28 84 29 71 33" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><g fill="currentColor"><circle cx="14" cy="22" r="3"/><circle cx="84" cy="80" r="3.5"/><circle cx="88" cy="12" r="2"/></g>' },
  { k: 'indes', t: 'Indépendants', bg: '#030d08', a: '#1f8a5b', b: '#0b4a30', s: '<path fill="currentColor" fill-rule="evenodd" d="M36 4H64L68 22C70 32 79 40 79 50C79 66 60 78 52 97H48C40 78 21 66 21 50C21 40 30 32 32 22zM48 58V88L52 88V58A8 8 0 1 0 48 58z"/>' }];
const uni5 = (k) => UNI5.find((x) => x.k === k), logo5 = (u, alt) => '<img class="lg5 l-' + u.k + '" src="logos/' + u.img + '.webp?v=122" width="' + u.w + '" height="' + u.h + '" alt="' + (alt ? u.t : '') + '" draggable="false" decoding="sync">', sym5 = (u) => u.img ? logo5(u) : '<svg class="sym5" viewBox="0 0 100 100" aria-hidden="true">' + u.s + '</svg>';
const LOGOS5 = UNI5.filter((u) => u.img).map((u) => { const i = new Image(); i.src = 'logos/' + u.img + '.webp?v=122'; return i; }); // prêts avant qu'on ouvre la page
const uniSer5 = (s) => pubPath(s).pub.k;
const comSer5 = (k) => partSeries('comics').filter((s) => uniSer5(s) === k);
function mostUni5(l) { const n = new Map(); for (const s of l || []) { const k = uniSer5(s); n.set(k, (n.get(k) || 0) + 1); } return [...n].sort((a, b) => b[1] - a[1]).map((x) => x[0])[0] || ''; }
const heroUni5 = (h) => mostUni5(h.items) || (h.pub === 'DC' ? 'dc' : 'marvel');
const uniHeroes5 = (k, all) => { const pub = CTPUBS.find((p) => p.k === k); return myHeroes().filter((h) => heroUni5(h) === k && (all || (!colMatch(pub, h.name) && !/^star ?wars\b/i.test(h.name)))); }; // « New 52 » ou « DC Rebirth » sont des collections, pas des personnages
const guideUni5 = (slug) => (/^(batman|green-lantern)$/.test(slug) ? 'dc' : 'marvel');
function kiosk5(k) {
  const cx = buildComics(), inK = new Set(cx.kiosk.flatMap((x) => x.items.map((y) => y.id))), more = partSeries('comics').filter((x) => x.mag && !inK.has(x.id));
  return [...cx.kiosk, ...(more.length ? [{ k: 'Autour d’un héros', items: more }] : [])].map((x) => ({ k: x.k, items: x.items.filter((s) => uniSer5(s) === k) })).filter((x) => x.items.length);
}
const dcEvents5 = () => buildComics().events.filter((e) => e.pub === 'DC').map((ev) => chronoEntry({ name: ev.name, year: ev.year, core: 0, by: '', ev })).sort((a, b) => a.year - b.year);
// Un onglet n'apparaît que s'il a quelque chose à montrer dans cet univers
let UTB5 = { k: null };
function uniTabs5(k) {
  const key = LIBSIG + ':' + partSeries('comics').length; if (UTB5.k !== key) UTB5 = { k: key };
  if (UTB5[k]) return UTB5[k];
  const has = { une: () => comSer5(k).length > 0, edit: () => true, must: () => k === 'marvel', events: () => k === 'marvel' || (k === 'dc' && dcEvents5().length > 0), perso: () => uniHeroes5(k).length > 0,
    chrono: () => k === 'marvel' || k === 'dc' && uniHeroes5(k, true).some((h) => chronoFil(h.name).length > 0), runs: () => !!runs5(comSer5(k)), kiosk: () => kiosk5(k).length > 0 };
  return (UTB5[k] = SUBS.comics.filter(([x]) => { try { return has[x](); } catch (e) { return true; } }));
}
const uniBar5 = () => '<div class="ubar5"><button class="ub5 press" data-u5="" aria-label="Choisir un autre univers">' + I.back + '<span>Univers</span></button><span class="us5" role="group" aria-label="Changer d’univers">' +
  UNI5.map((u) => '<button class="press" data-u5="' + u.k + '" aria-label="' + u.t + '" aria-pressed="' + (u.k === U5) + '" style="--a:' + u.a + '">' + sym5(u) + '</button>').join('') + '</span></div>';
function uniHead5(cur) {
  const u = uni5(U5); if (!u) return '<div class="s5"><h1>Comics</h1></div>';
  return '<div class="s5 uni5">' + uniBar5() + '<h1' + (u.t.length > 9 ? ' class="lg"' : u.img ? ' class="hl5"' : '') + '>' + (u.img ? logo5(u, true) : u.t) + '</h1></div>' + subs5('comics', cur);
}
const uniRoot5 = (r) => !!r && ((r.v === 'lib' && !r.f && (r.p || LPART) === 'comics') || (r.v === 'persos' && r.c !== 'saga') || r.v === 'chrono' || (r.v === 'coll' && !!r.tab));
const uniPick5 = (r) => !!r && r.v === 'lib' && !r.f && !r.sub && (r.p || LPART) === 'comics';
// L'univers d'un écran : le sien pour une série, un héros, un événement ou un guide ; sinon celui où tu es
function uniOf5(r) {
  if (!LIB || uniPick5(r)) return '';
  let k = '';
  try {
    if (r.v === 'series') { const s = seriesOf(r.s); k = s && seriesType(s.id) === 'comics' ? uniSer5(s) : ''; if (!k) return U5; }
    else if (r.v === 'hero') { const h = buildComics().heroes.find((x) => x.name === r.h); k = h ? heroUni5(h) : ''; }
    else if (r.v === 'event') { const e = buildComics().evByKey.get(r.e); k = e && e.pub === 'DC' ? 'dc' : e ? 'marvel' : ''; }
    else if (r.v === 'guide') k = r.g ? guideUni5(r.g) : mostUni5((heroRuns5().find((x) => x.title === r.run) || {}).folders);
    else if (r.v === 'coll') k = r.mc ? (CT_COLLS.find((c) => c.k === r.mc) || {}).pub : r.pub;
    else if (r.v === 'chrono' && !r.u) { const h = CHFIL !== 'marvel' && buildComics().heroes.find((x) => x.name === CHFIL); k = h ? heroUni5(h) : 'marvel'; }
  } catch (e) {}
  return uni5(k) ? k : r.u || U5 || 'marvel';
}
const _go5 = go;
go = function (r, replace) {
  const c = route(), root = uniRoot5(r);
  if (root && !uniPick5(r)) {
    r = { ...r, u: r.u || (fade5 && U5) || uniOf5(r) };
    if (replace ? c.fc : uniPick5(c)) r.fc = 1; // la page de choix est juste derrière : « Univers » y revient
  }
  _go5(r, replace);
};
const _apply5u = apply;
apply = function (r) { if (/^(lib|persos|chrono|coll|series|hero|event|guide|arc|shelf)$/.test(r.v)) U5 = r.v === 'lib' && !uniRoot5(r) ? '' : uniOf5(r); LAST5 = r; _apply5u(r); };
const _paintAmb5 = paintAmb;
paintAmb = function () {
  _paintAmb5(); const d = document.documentElement, k = U5 && curTab() === 'comics' ? U5 : ''; if ((d.dataset.uni || '') !== k) { if (k) d.dataset.uni = k; else delete d.dataset.uni; }
  const m = $('meta[name="theme-color"]'); if (k && m && VIEW !== 'read') m.content = uni5(k).bg;
};
function pickUni5() { if (route().fc && depth > 0) history.back(); else go({ v: 'lib', p: 'comics' }, true); }
const _tab5u = tab;
tab = function (n) { const r = route(); if (n === 'comics' && VIEW !== 'read' && uniRoot5(r) && !uniPick5(r)) { closeSheet(true); pickUni5(); return; } _tab5u(n); };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-u5]'); if (!b) return; const k = b.dataset.u5;
  if (!k) { pickUni5(); return; } if (k === U5 && !uniPick5(route())) { const v = $('#v-' + VIEW); if (v) v.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
  LPART = PART = 'comics'; EH5 = SF5 = ''; go({ v: 'lib', p: 'comics', sub: 'une', u: k }, !uniPick5(route()));
});
const _renderPart5 = renderPart;
renderPart = function (p, r) {
  if (p !== 'comics' || !LIB || !partSeries('comics').length) { if (p === 'comics') U5 = ''; _renderPart5(p, r); return; }
  const v = $('#v-lib'); LPART = PART = p; ls.set('cpc:lpart', p); ls.set('cpc:part', p);
  const pick = uniPick5({ v: 'lib', p, ...r }); if (!pick && !U5) U5 = uniOf5({ v: 'lib', p, ...r }); if (pick) U5 = '';
  const key = p + '/' + (r.sub || '') + '/' + U5, same = v.dataset.ctk === key; v.dataset.ctk = key;
  if (pick) v.innerHTML = phoneHead('Comics') + '<div class="page ctpage pick5">' + uniHead5('') + '</div><div class="un5">' + UNI5.map((u) => { const n = comSer5(u.k).length; return '<button class="press' + (u.img ? ' lo5' : '') + '" data-u5="' + u.k + '" style="--a:' + u.a + ';--b:' + u.b + '">' + sym5(u) + '<span><b>' + u.t + '</b><small>' + (n ? plural(n, 'série') : 'Rien pour l’instant') + '</small></span></button>'; }).join('') + '</div>';
  else {
    const list = comSer5(U5), cur = r.sub === 'tout' || (r.sub === 'une' && !list.length) ? 'edit' : r.sub || 'une';
    v.innerHTML = phoneHead('Comics') + '<div class="page ctpage">' + uniHead5(cur) + (cur === 'une' ? '<div id="une5">' + uneUni5(U5) + '</div>' : comicsEditBody(list)) + '</div>';
  }
  if (!same) v.scrollTop = 0; if (v.scrollTop < 35) v.classList.remove('scrolled'); hydrateCovers(v); matchAll(); if (r.sub === 'une') gbFallback(v);
};
const comHead5 = (cur) => partHead('comics', partSeries('comics'), cur);
let fade5 = false;
const _kindFor5 = kindFor;
kindFor = function (a, b) { return fade5 ? 'fade' : _kindFor5(a, b); };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-c5]'); if (!b) return;
  const k = b.dataset.c5, p = b.dataset.p;
  if (b.hasAttribute('aria-current')) { const v = $('#v-' + VIEW); if (v) v.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
  if (p === 'comics' && k === 'must') { const x0 = b.parentNode ? b.parentNode.scrollLeft : 0; fade5 = true; try { go({ v: 'coll', mc: CT_COLLS[0].k, tab: 1 }, true); } finally { fade5 = false; } sub5At(x0); return; }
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

/* ---------- Un univers, « À la une » : la lecture en cours, quatre idées prises dans ton Drive avec leur raison, puis les guides.
   Le reste (Must-Have, événements, personnages, magazines…) n'est que dans son onglet. ---------- */
for (const k of ['marvel', 'dc', 'starwars', 'indes']) idbGet('covers', 'une5-' + k).then((x) => { if (x && x.b && !CASE5[k]) { CASE5[k] = { id: x.id, url: URL.createObjectURL(x.b) }; const i = U5 === k && VIEW === 'lib' && $('#une5 .r5case[data-t="' + CSS.escape(x.id) + '"]'); if (i) i.src = CASE5[k].url; } }).catch(() => {});
let GP5 = { k: null };
// Les albums d'un guide et tes fichiers en face : calculé une fois par bibliothèque, l'avancement se relit à chaque affichage
function guides5(k) {
  if (GP5.k !== LIBSIG) GP5 = { k: LIBSIG };
  if (!GP5[k]) GP5[k] = CT_GUIDES.filter((g) => guideUni5(g[0]) === k).map(([slug, title, secs]) => ({ slug, title, items: secs.flatMap((sec) => sec[3].map((it) => { const m = matchItem(it, sec[1]); return { title: it[1], f: m.st === 'none' || !m.list ? [] : m.list.filter((x) => !x.miss) }; })) }));
  const rd = (t) => POS[t.id] && isDone(t, POS[t.id]);
  return GP5[k].map((g) => {
    const own = g.items.filter((x) => x.f.length), lu = own.filter((x) => x.f.every(rd)).length, going = own.find((x) => x.f.some((t) => POS[t.id] && !rd(t)));
    const nx = going || own.find((x) => !x.f.every(rd)), last = Math.max(0, ...own.flatMap((x) => x.f.map((t) => (POS[t.id] ? POS[t.id].t : 0))));
    return { ...g, n: g.items.length, have: own.length, lu, on: lu > 0 || !!going, last, nx, t: nx ? nx.f.find((t) => !rd(t)) : own[0] && own[0].f[0] };
  }).sort((a, b) => (b.on - a.on) || (a.on ? b.last - a.last : b.have / b.n - a.have / a.n));
}
function resume5(k) {
  const l = lastTouchedSeries(comSer5(k)), s = l.find((x) => lastTouched(x) && !nextTome(x).done); if (s) return { s, n: nextTome(s) };
  const f = l.filter((x) => !x.mag && !lastTouched(x)).sort((a, b) => b.tomes.length - a.tomes.length)[0] || l[0]; return f ? { s: f, n: nextTome(f), first: true } : null;
}
const IDX5 = {}, has5 = (l, s) => l.some((x) => x.id === s.id), evOf5 = (s) => buildComics().events.find((e) => has5(e.versions, s)) || (s.event ? eventOfSeries(s) : null); // par identifiant : la bibliothèque peut avoir été relue entre-temps
function ideas5(k, cur) {
  const cx = buildComics(), out = [], seen = new Set(), day = new Date().toDateString(), mix = (l, f) => l.sort((a, b) => hash5(day + f(a)) - hash5(day + f(b)));
  const hero = cur && cx.heroes.find((h) => !/^autres?\b/i.test(h.name) && has5(h.items, cur.s) && !colMatch(CTPUBS.find((p) => p.k === k), h.name));
  const gl = guides5(k).map((g) => nrmT(g.title)), evs = (k === 'marvel' ? chronoFil('marvel').filter((e) => e.kind === 'Événement') : k === 'dc' ? dcEvents5() : []).filter((e) => !e.absent && chTarget(e) && e.st.state !== 'lu' && !(cur && e.ev && has5(e.ev.versions, cur.s)) && !gl.some((g) => g.includes(nrmT(e.name))));
  const sers = comSer5(k).filter((s) => !(cur && s === cur.s) && s.tomes.length && !(evOf5(s) && evs.length) && !(typeof CT_COLLS !== 'undefined' && inCollFolder(pubPath(s).pub, pubPath(s).col, s)));
  const S = (s, why) => ({ key: nrmT(s.title), title: s.title, why, t: coverTome(s), at: seriesHref(s) }), E = (e, why) => ({ key: nrmT(e.name), title: e.name, why, t: coverTome(chTarget(e)), at: e.go });
  const going = lastTouchedSeries(sers).filter((s) => lastTouched(s) && !nextTome(s).done).map((s) => { const st = seriesStats(s), left = st.n - st.done; return S(s, st.done && left <= 9 ? 'Plus que ' + plural(left, unitOf(s) || 'numéro') : 'Commencé, à reprendre'); })
    .concat(evs.filter((e) => e.st.state === 'cours').map((e) => E(e, 'Commencé, à reprendre')));
  const fresh = (s) => !lastTouched(s), avec = hero ? 'Avec ' + hero.name : '';
  const same = hero ? evs.filter((e) => !e.st.state && heroesOf5(e).has(hero.name)).map((e) => E(e, avec)).concat(sers.filter((s) => fresh(s) && !s.mag && has5(hero.items, s)).map((s) => S(s, avec))) : [];
  const must = k === 'marvel' && typeof CT_COLLS !== 'undefined' ? CT_COLLS.flatMap((c) => { const own = collOwned(c); return c.items.filter((it) => own.has(it[0]) && !POS[own.get(it[0]).id]).map((it) => ({ key: nrmT(it[1]), title: it[1], why: 'Must-Have jamais ouvert', t: own.get(it[0]), at: 'data-open="' + own.get(it[0]).id + '"', gb: it[5] })); }) : [];
  const neuf = evs.filter((e) => !e.st.state).map((e) => E(e, 'Événement jamais ouvert')).concat(sers.filter((s) => fresh(s) && !s.mag).map((s) => S(s, 'Jamais ouvert')));
  const L = [going, mix(same, (x) => x.key), mix(must, (x) => x.key), mix(neuf, (x) => x.key)];
  for (let i = 0; i < 12; i++) for (const l of L) { const x = l[i]; if (x && x.t && !seen.has(x.key)) { seen.add(x.key); out.push(x); } }
  return out;
}
function uneUni5(k) {
  const cur = resume5(k); if (!cur) return ''; const { s, n } = cur, ev = evOf5(s), name = ev ? ev.name : s.title, st = seriesStats(s), pool = ideas5(k, cur), m = Math.min(4, pool.length);
  const at = (IDX5[k] || 0) % Math.max(1, pool.length), L = Array.from({ length: m }, (_, i) => pool[(at + i) % pool.length]), cs = CASE5[k] && CASE5[k].id === n.t.id ? CASE5[k].url : '';
  const re = '<button class="c5 re5 press" data-open="' + n.t.id + '"' + (n.done ? ' data-at="start"' : '') + '><span class="r5cv">' + covHTML(n.t, name) + '</span><span class="r5bg" aria-hidden="true">' + covHTML(n.t, '') + '</span><img class="r5case" data-t="' + n.t.id + '" alt="" draggable="false"' + (cs ? ' src="' + cs + '"' : '') + '>' +
    '<span class="r5tx"><small>' + (cur.first ? 'Pour commencer' : 'Tu en es là') + '</small><b' + (name.length > 20 ? ' class="lg"' : '') + '>' + esc(name) + '</b><span class="r5s">' + esc([n.t.title !== name ? n.t.title : '', n.p ? 'page ' + (n.p.p + 1) + ' sur ' + n.p.n : ''].filter(Boolean).join(', ')) + '</span>' +
    (st.done || n.p ? '<span class="u5bar"><i style="transform:scaleX(' + Math.max(0.02, (st.done + (n.p ? (n.p.p + 1) / n.p.n : 0)) / st.n) + ')"></i></span>' : '') + '<span class="u5go">' + PLAY5 + (cur.first ? 'Commencer' : n.p ? 'Continuer' : 'Lire la suite') + '</span></span></button>';
  const cell = (x) => { const c = PAL5[(1 + pool.indexOf(x)) % 6]; // deux voisines n'ont jamais la même couleur
    return '<button class="c5 id5 press" ' + x.at + (x.gb ? ' data-gbf="' + esc(gbURL(x.gb)) + '"' : '') + ' style="--a:' + c[0] + ';--b:' + c[1] + '">' + covHTML(x.t, x.title) + '<span class="i5"><b>' + esc(x.title) + '</b><small>' + esc(x.why) + '</small></span></button>'; };
  const g = guides5(k);
  return '<section class="ctsec">' + secHead('À lire maintenant', pool.length > 4 ? '<button class="b5m press" data-idee5>D’autres idées</button>' : '') + '<div class="pla5 n' + m + '">' + re + L.map(cell).join('') + '</div></section>' +
    (g.length ? '<section class="ctsec">' + secHead('Guides de lecture') + '<div class="gds5">' + g.map((x) => '<button class="gd5 press" data-guide="' + esc(x.slug) + '">' + covHTML(x.t || null, x.title) + '<span><b>' + esc(x.title) + '</b><small>' + (x.on ? (x.lu ? x.lu + ' lu' + (x.lu > 1 ? 's' : '') + ' sur ' + x.n : 'Commencé, ' + plural(x.n, 'album')) : x.have + ' sur ' + x.n + ' dans ton Drive') + '</small>' + (x.on ? '<span class="u5bar"><i style="transform:scaleX(' + Math.max(0.02, x.lu / x.n) + ')"></i></span>' : '') + (x.nx ? '<small class="nx">' + (x.on ? 'Ensuite' : 'Commence par') + ' : ' + esc(x.nx.title) + '</small>' : '') + '</span></button>').join('') + '</div></section>' : '');
}
document.addEventListener('click', (e) => { if (!e.target.closest('[data-idee5]')) return; IDX5[U5] = (IDX5[U5] || 0) + 4; const b = $('#une5'); if (b) { const g = $('.gds5', b), x = g ? g.scrollLeft : 0; b.innerHTML = uneUni5(U5); if (g) $('.gds5', b).scrollLeft = x; hydrateCovers(b); gbFallback(b); } });

const _renderMColl5 = renderMColl;
renderMColl = function (r) {
  _renderMColl5(r); if (!r.tab) return;
  const v = $('#v-coll'), pg = $('.page', v), h = pg && $('.f5h, .evh2', pg); if (!h) return;
  const nav = $('.navbar', v); if (nav) nav.outerHTML = phoneHead('Comics');
  const acts = $('.ctacts', h), hint = $('.mhhint', pg); h.outerHTML = comHead5('must'); pg.classList.add('tab5');
  const foot = $('.gfootrow', pg); if (foot) { if (hint) foot.before(hint); if (acts) foot.before(acts); } // les albums d'abord, le mode d'emploi en bas
};
/* Comics › Séries : toutes les séries de l'univers, tes collections en filtres, tes dossiers repliés en bas */
let SF5 = '';
document.addEventListener('click', (e) => { const b = e.target.closest('[data-sf5]'); if (!b) return; SF5 = b.dataset.sf5; const n = b.parentNode.scrollLeft; renderLib(route()); const c = $('#v-lib .chips5'); if (c) c.scrollLeft = n; });
comicsEditBody = function (list) {
  const sub = (route() || {}).sub;
  if (sub === 'events') return events5();
  if (sub === 'runs') return runs5(list) || '<div class="empty"><h2>Pas encore de run</h2><span>Quand une série de ton Drive suit un auteur (« Venom par Donny Cates »), elle apparaît ici.</span></div>';
  const i = CTPUBS.findIndex((x) => x.k === U5), pub = CTPUBS[i], fold = (s) => { const c = pubPath(s).col; if (!c) return ''; const m = colMatch(pub, c); return m ? m.name : c; };
  // ce qui a déjà son onglet (événements, magazines, Must-Have) n'est pas répété ici
  const tabs = new Set(uniTabs5(U5).map((x) => x[0])), mh = new Set(typeof CT_COLLS === 'undefined' ? [] : CT_COLLS.flatMap((c) => [...collOwned(c).values()].map((t) => t.id)));
  const L = list.filter((s) => !(evOf5(s) && tabs.has('events')) && !(s.mag && tabs.has('kiosk')) && !(inCollFolder(pub, pubPath(s).col, s) && s.tomes.every((t) => mh.has(t.id))));
  const F = [...new Set(L.map(fold))].filter((x) => x && !/^(personnages?|[ée]v[ée]nements?|magazines|must-have)$/i.test(x)).sort(natural); if (SF5 && !F.includes(SF5)) SF5 = '';
  const body = comicsBody(list, true)[i] || '', d = document.createElement('template'); d.innerHTML = body; const tiles = d.content.querySelector('.coltiles');
  return (F.length > 1 || (F.length && L.some((s) => fold(s) !== F[0])) ? '<div class="chips5" role="group" aria-label="Filtrer par collection">' + ['', ...F].map((x) => '<button class="press" data-sf5="' + esc(x) + '" aria-pressed="' + (x === SF5) + '">' + esc(x || 'Toutes') + '</button>').join('') + '</div>' : '') +
    (L.length ? '<section class="ctsec"><div class="ctgrid">' + lastTouchedSeries(L.filter((s) => !SF5 || fold(s) === SF5)).map((s) => { const st = seriesStats(s); return card(s, plural(st.n, unitOf(s) || 'tome') + (st.done ? ', ' + st.done + ' lu' + (st.done > 1 ? 's' : '') : ''), st.started && st.done < st.n ? Math.max(4, Math.round(100 * st.done / st.n)) : null); }).join('') + '</div></section>'
      : '<div class="empty"><h2>Rien ici pour l’instant</h2><span>Crée une collection, puis range tes comics dedans depuis Google Drive : ils apparaîtront ici tout seuls.</span></div>') +
    '<section class="ctsec dos5">' + (MKPICK[U5] ? '<button class="btn soft press" data-mkpick="' + U5 + '">' + ICX.plus + '<span class="bt">Créer une collection</span></button>' : '') + (tiles && list.length ? '<details><summary class="press">Mes dossiers dans le Drive' + CHEV + '</summary>' + tiles.outerHTML + '</details>' : '') + '</section>';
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
  const mv = U5 !== 'dc', L = mv ? chronoFil('marvel').filter((e) => e.kind !== 'Magazine' && e.kind !== 'Série') : dcEvents5();
  const cnt = new Map(); for (const e of L) for (const h of heroesOf5(e)) cnt.set(h, (cnt.get(h) || 0) + 1);
  const hs = [...cnt].sort((a, b) => b[1] - a[1] || natural(a[0], b[0])).slice(0, 10).map((x) => x[0]); if (EH5 && !hs.includes(EH5)) EH5 = '';
  const ok = (e) => !EH5 || heroesOf5(e).has(EH5);
  const cell = (e) => { const [k, txt] = chState(e), alt = (EVENT_INFO[e.name] || {}).alt;
    return '<button class="e5 press ' + k + '" ' + e.go + '>' + chCov(e, k) + '<b>' + esc(e.name) + '</b><small>' + esc([e.year, k === 'nd' ? 'Non dispo' : k === 'lu' ? 'Lu' : k === 'part' ? 'En cours' : alt || ''].filter(Boolean).join(', ')) + '</small></button>'; };
  let h = hs.length < 2 ? '' : '<div class="chips5" role="group" aria-label="Filtrer par héros">' + ['', ...hs].map((x) => '<button class="press" data-eh5="' + esc(x) + '" aria-pressed="' + (x === EH5) + '">' + esc(x || 'Tous') + '</button>').join('') + '</div>';
  if (!EH5) {
    const own = L.filter((e) => !e.absent), top = [...TOP5.map((n) => own.find((e) => e.name === n)).filter(Boolean), ...own.filter((e) => !TOP5.includes(e.name)).sort((a, b) => b.have - a.have)].slice(0, 9);
    if (top.length) h += '<section class="ctsec">' + secHead('Les incontournables') + '<div class="ev5row">' + top.map((e) => { const c = PAL5[hash5(e.name) % 6];
      return '<button class="ev5 press" ' + e.go + ' style="--a:' + c[0] + ';--b:' + c[1] + '"><span class="n">' + esc(e.name) + '</span><span class="y">' + (e.year || '') + '<br>' + plural(e.have, 'numéro') + '</span>' + covHTML(coverTome(chTarget(e)), '') + '</button>'; }).join('') + '</div></section>';
  }
  const sec = (t, l) => (l.length ? '<section class="ctsec">' + secHead(t) + '<div class="ctgrid">' + l.map(cell).join('') + '</div></section>' : '');
  for (const [t, a, b] of [['Années 60 et 70', 0, 1979], ['Années 80', 1980, 1989], ['Années 90', 1990, 1999], ['Années 2000', 2000, 2009], ['Années 2010', 2010, 2019], ['Années 2020', 2020, 2029]]) h += sec(t, L.filter((e) => e.year >= a && e.year <= b && ok(e)));
  h += sec('Sans date', L.filter((e) => !(e.year > 0) && ok(e)));
  if (mv && !EH5 && comSer5('marvel').some((x) => x.event)) h += '<div class="gfootrow"><button class="btn soft press" data-coll="Événements" data-pub="marvel" data-folder="Événements"><span class="bt">Ouvrir le dossier Événements</span></button></div>';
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
  const shelves = kiosk5(U5);
  if (c === 'kiosk') {
    h += shelves.map((sh) => '<section class="ctsec">' + secHead(/^sans date$/i.test(sh.k) ? 'Les revues' : esc(sh.k)) + '<div class="kiosk5">' + sh.items.map((s) => {
      const n = nextTome(s), i = Math.max(0, s.tomes.indexOf(n.t)), st = seriesStats(s), l = s.tomes.slice(i, i + 5); while (l.length < 5 && s.tomes[l.length] && !l.includes(s.tomes[l.length])) l.push(s.tomes[l.length]);
      return '<button class="fan5 press" data-series="' + s.id + '"><span class="fc">' + l.map((t, j) => '<span style="--i:' + j + '">' + covHTML(t, t.title) + '</span>').reverse().join('') + '</span><b>' + esc(s.title) + '</b><small>' + (st.done ? st.done + ' lu' + (st.done > 1 ? 's' : '') + ' sur ' + st.n : plural(st.n, 'numéro')) + '</small></button>';
    }).join('') + '</div></section>').join('') || '<div class="empty"><h2>Pas de magazine</h2><span>Tes revues (Marvel Icons, Strange…) apparaîtront ici.</span></div>';
  } else {
    const hs = uniHeroes5(U5), sec = (l) => (l.length ? '<section class="ctsec"><div class="heros5">' + l.map(pcardHTML).join('') + '</div></section>' : '');
    h += '<label class="find5">' + I.search + '<input type="search" id="pxq" placeholder="Chercher un personnage" aria-label="Chercher un personnage" autocomplete="off" spellcheck="false"></label>' +
      sec(hs) + '<p class="none5" hidden>Aucun personnage à ce nom.</p>';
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
  const cx = buildComics(), mv = U5 !== 'dc' && U5 !== 'starwars' && U5 !== 'indes', hs = uniHeroes5(mv ? 'marvel' : U5, true).filter((x) => mv || chronoFil(x.name).length);
  if (CHFIL === 'marvel' ? !mv : !cx.heroes.some((x) => x.name === CHFIL && heroUni5(x) === (mv ? 'marvel' : U5))) CHFIL = mv || !hs.length ? 'marvel' : hs[0].name;
  const list = chronoFil(CHFIL), hero = CHFIL !== 'marvel' && cx.heroes.find((x) => x.name === CHFIL), pers = CH_PER[hero && /dc/i.test(hero.pub || '') ? 'dc' : 'marvel'];
  const owned = list.filter((e) => !e.absent), last = owned.slice().sort((a, b) => b.st.last - a.st.last)[0], cur = last && last.st.last ? last : owned.find((e) => e.st.state !== 'lu') || owned[0];
  let h = phoneHead('Chronologie') + '<div class="page ctpage">' + comHead5('chrono') + '<div class="chips5" role="group" aria-label="Le fil à suivre">' + (mv ? [['marvel', 'Univers Marvel']] : []).concat(hs.map((x) => [x.name, x.name])).map(([k, l]) => '<button class="press" data-fil5="' + esc(k) + '" aria-pressed="' + (k === CHFIL) + '">' + esc(l) + '</button>').join('') + '</div>';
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

/* ---------- Runs répartis sur plusieurs dossiers (« Spider-Man par Dan Slott » : Superior, Spider-Verse, Amazing 2015, Legacy…) ----------
   On part de la liste des numéros de chaque run sur la fiche du héros, et on regarde ce que tu en as dans tout ton Drive. */
// Les numéros américains de chaque album, là où tes fichiers sont des numéros à l'unité ; l'année évite de confondre deux séries du même nom
const RUNC5 = { 'spider-man_par_dan_slott': [
  [/^Spider-Man (Hors Série )?n°/, '', '2011', (it) => { const n = it[1].match(/(\d+)$/)[1], x = typeof evmPick === 'function' && evmPick((/Hors/.test(it[1]) ? 'sm.2h:' : 'sm.2:') + n)[0]; return x && x.t; }], [/^All-New Amazing Spider-Man Tome 1/, 'Amazing Spider-Man #1-5', '2015'], [/^All-New Amazing Spider-Man Tome 2/, 'Amazing Spider-Man #6-11', '2015'],
  [/^All-New Amazing Spider-Man Tome 3/, 'Amazing Spider-Man #12-15', '2015'], [/^All-New Amazing Spider-Man Tome 4/, 'Amazing Spider-Man #16-19', '2015'], [/^All-New Amazing Spider-Man Tome 5/, 'Amazing Spider-Man #20-24, The Clone Conspiracy #1-5', '2015–2016'],
  [/^All-New Amazing Spider-Man Tome 6/, 'Amazing Spider-Man #25-28', '2015'], [/^Amazing Spider-Man Tome 1: La chute/, 'Amazing Spider-Man #29-32, Amazing Spider-Man #789-791', '2015–2017'], [/^Amazing Spider-Man Tome 2: Fin/, 'Amazing Spider-Man #794-801', '2015–2018'],
  [/^Superior Spider-Man/, '', '2013', (it) => { const n = (it[1].match(/Tome (\d+)/) || [])[1], s = own5(/^(the )?superior spider-?man$/i); return s && s.tomes.find((t) => new RegExp('(^|\\D)0*' + n + '(\\D|$)').test(t.title)); }], [/^Spider-Man: Spider-Verse/, '', '2014', () => own5(/^spider-?verse \(slott\)/i)] ] };
const own5 = (re) => _partAll('comics').find((x) => re.test(x.title.trim()));
const _matchItem5 = matchItem;
matchItem = function (it, years) {
  if (it[4]) { const x = it[4](it); if (x && x.tomes && x.tomes.length) return { s: x, t: nextTome(x).t, st: 'have', list: x.tomes.slice() }; if (x && !x.tomes) return { t: x, st: 'have', list: [x] }; }
  return _matchItem5(it, it[3] || years);
};
let RUNS5 = { k: null, l: [] };
// « Avengers (Hickman) » ne compte pas pour le run de Jason Aaron : le nom entre parenthèses d'un dossier est celui de son auteur
let AUT5 = null;
function signed5(s) {
  if (!AUT5) { AUT5 = new Set(); for (const r of CT_RUNS) for (const w of nrmT((r[1].match(/\spar\s+(.+)$/i) || [])[1]).split(' ')) if (w.length > 3) AUT5.add(w); for (const d of Object.values(CT_HEROES)) for (const e of d.e) for (const x of e[2]) for (const w of nrmT((x[1].match(/\spar\s+(.+)$/i) || [])[1]).split(' ')) if (w.length > 3) AUT5.add(w); }
  const t = s ? s.title : '', m = t.match(/\(([^)\d]+)\)/) || t.match(/\spar\s+(.+)$/i);
  return m ? nrmT(m[1]).split(' ').filter((w) => AUT5.has(w)) : [];
}
function heroRuns5() {
  if (RUNS5.k === LIBSIG) return RUNS5.l;
  const seen = new Set(), l = [];
  if (typeof CT_HEROES !== 'undefined') for (const [hero, d] of Object.entries(CT_HEROES)) for (const era of d.e) for (const [y, title, c] of era[2]) {
    const m = title.match(/^(.+?)\s+par\s+(.+)$/i), k = nrmT(title); if (!m || !c || seen.has(k)) continue; seen.add(k);
    const own = runOwn5(y, title, c); if (!own) continue;
    l.push({ title, hero, y, c, ...own });
  }
  l.sort((a, b) => b.files.length - a.files.length);
  RUNS5 = { k: LIBSIG, l }; return l;
}
function runOwn5(y, title, c) {
  const ds = [...c.matchAll(/\((\d{4})\)/g)].map((x) => +x[1]).filter((x) => x >= y - 1), yr = [y, Math.max(y, ...ds) + 4];
  const au = title.replace(/^.*?\spar\s+/i, '').split(/\s*(?:\/|&|,|\bet\b)\s*/).map((x) => x.trim().split(' ').pop()).filter(Boolean);
  const m = hxIssues(c, yr, au); if (!m) return null;
  let tot = 0; for (const p of c.split('|')) tot += issuesOf(p.replace(/\s*\(\d{4}\)/, '')).length;
  const folders = m.sers.map((id) => LIB.series.find((s) => s.id === id)).filter(Boolean), whole = folders.filter((s) => m.names.includes(s.title));
  if (!whole.length && !(m.n >= 3 && m.n >= tot * .2)) return null;
  const aw = nrmT(title.replace(/^.*?\spar\s+/i, '')).split(' '), other = (s) => { const w = signed5(s); return w.length > 0 && !w.some((x) => aw.includes(x)); };
  const files = [...new Set([...whole.flatMap((s) => s.tomes), ...runFiles5(c, yr)])].filter((t) => !other(seriesOf(t.s)));
  const keep = folders.filter((s) => !other(s)), wh = keep.filter((s) => whole.includes(s));
  if (!files.length || (!wh.length && !(files.length >= 3 && files.length >= tot * .2))) return null;
  return { files, folders: keep, tot, yr };
}
// Les numéros du run que tu as, dans l'ordre des séries
function runFiles5(c, yr) {
  const G = guideIndex(), out = [];
  for (const line of c.split('|')) {
    const vy = +(line.match(/\((\d{4})\)/) || [])[1] || 0;
    for (const [ser, num] of issuesOf(line.replace(/\s*\(\d{4}\)/, ''))) {
      let best = null, bd = 3;
      for (const t of new Set([...(G.keys.get(ser + '|i|' + num) || []), ...(G.byNum.get('i|' + num) || []).filter(([fs]) => serClose(fs, ser) && !stripEvP(fs)[0]).map((x) => x[1])])) { const d = hxDist(t, vy, yr); if (d < bd) { bd = d; best = t; } }
      if (best) out.push(best);
    }
  }
  return out;
}
function runs5(list) {
  const one = new Set(), h0 = runTiles(list), d = document.createElement('template'); d.innerHTML = h0;
  const tiles = [...d.content.querySelectorAll('.coltile')]; for (const t of tiles) one.add(nrmT($('.ctn2 b', t).textContent));
  const more = heroRuns5().filter((r) => !one.has(nrmT(r.title)) && list.some((s) => r.folders.includes(s))).map((r) => '<button class="coltile press" data-run5="' + esc(r.title) + '">' + bgCover(r.files[0], r.title, 'tl') + '<span class="ctn2"><b>' + esc(r.title) + '</b></span><span class="voir">' + plural(r.files.length, 'fichier') + ' dans ton Drive</span></button>');
  if (!tiles.length && !more.length) return '';
  return '<section class="ctsec">' + secHead('Tes runs') + '<div class="coltiles">' + tiles.map((x) => x.outerHTML).join('') + more.join('') + '</div></section>';
}
const _renderGuide5 = renderGuide;
renderGuide = function (r) {
  if (!r.run) { _renderGuide5(r); return; }
  const v = $('#v-guide'), R = heroRuns5().find((x) => x.title === r.run); if (!R) { go({ v: 'lib', p: 'comics', sub: 'runs' }, true); return; }
  SNK.length = 0;
  const run = CT_RUNS.find((x) => nrmT(x[1]) === nrmT(R.title)), map = run && RUNC5[run[0]], years = R.yr[0] + '–' + R.yr[1];
  let res;
  if (run && map) {
    const secs = runSecs(run).map(([n, y, note, items]) => [n, y, note, items.map((it) => { const x = map.find((m) => m[0].test(it[1])); return x ? ['', it[1], x[1], x[2], x[3]] : ['', it[1], it[2], years]; })]);
    res = guideSections(secs, R.files, { compact: true });
    PREFER = null;
  } else {
    // pas de liste d'albums : tes fichiers, dossier par dossier
    let h = '', all = []; const by = new Map(); for (const t of R.files) { const a = by.get(t.s) || []; a.push(t); by.set(t.s, a); }
    for (const [id, ts] of by) { const s = seriesOf(id), cells = ts.map((t, i) => ({ t, st: 'have', n: i + 1, title: t.title })); all.push(...cells); h += '<section class="ctsec gsect">' + secHead(esc(s ? s.title : R.title)) + snakeSlot(cells) + '</section>'; }
    const cur = all.find((o) => POS[o.t.id] && !isDone(o.t, POS[o.t.id])) || all.find((o) => !(POS[o.t.id] && isDone(o.t, POS[o.t.id]))); if (cur) cur.on = true;
    for (const sec of SNK) for (let i = 0; i < sec.length; i++) if (typeof sec[i] === 'object') sec[i] = frameCell(sec[i]);
    res = { h, n: all.length, nd: 0, cur };
  }
  const cur = res.cur && res.cur.t, m = R.title.match(/^(.+?)\s+par\s+(.+)$/i);
  v.innerHTML = navbar({ back: r.from || 'Comics', title: R.title }) + '<div class="page ctpage">' + bgCover(cur || R.files[0], R.title, 'bn tp') +
    evHead(R.y, kick(esc('Run de ' + m[2])) + '<h1 class="pt evt">' + esc(R.title) + '</h1>',
      '<div class="evst"><span><b>' + R.files.length + '</b>' + kick('fichiers dans ton Drive') + '</span>' + (res.nd ? '<span><b>' + (res.n - res.nd) + '</b>' + kick('albums sur ' + res.n) + '</span>' : '') + '</div>' +
      (cur ? '<div class="ctacts"><button class="ctgo press" data-open="' + cur.id + '"><span class="gi">' + BOOKI + '</span><span class="bt">' + (POS[cur.id] ? 'Reprendre ' : 'Commencer ') + esc(run && map ? res.cur.title : tomeName(cur)) + '</span></button></div>' : '')) +
    res.h + '<div class="gfootrow">' + '<button class="btn soft press" data-hero="' + esc(R.hero) + '"><span class="bt">Tout ' + esc(R.hero) + '</span></button>' + (run ? runCredit(run) : '') + '</div></div>';
  hydrateCovers(v); fillSnakes(v); paintSegs(v);
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-run5]'); if (b) go({ v: 'guide', run: b.dataset.run5, from: VIEW === 'hero' ? 'Personnage' : 'Comics' }); });

/* ---------- Mini-lecteur : une croix pour le fermer. L'écoute s'arrête, ta place est gardée ; il revient quand tu relances la lecture ---------- */
let miniOff5 = false;
const _paintMini5 = paintMini;
paintMini = function () { _paintMini5(); if (miniOff5) { $('#miniplayer').classList.remove('on'); document.body.classList.remove('has-mini'); } };
AU.addEventListener('play', () => { miniOff5 = false; paintMini(); });
addEventListener('click', (e) => { if (!e.target.closest || !e.target.closest('#miniX5')) return; e.stopPropagation(); e.preventDefault(); /* avant le lecteur, qui ouvrirait sa page */ miniOff5 = true; if (!AU.paused) AU.pause(); savePos(); paintMini(); }, true);

/* ---------- Livres audio : couper le texte ----------
   Coupé, l'appli n'affiche plus de texte et ne retranscrit plus rien. Le même choix vaut pour tous les livres audio et se retrouve dans Réglages. */
const _renderSeries6 = renderSeries;
renderSeries = function (sid) {
  _renderSeries6(sid);
  const s = LIB && LIB.series.find((x) => x.id === sid), l = s && s.audio && $('#v-series #tomeList'); if (!l || $('#v-series .tr5')) return;
  l.insertAdjacentHTML('beforebegin', '<div class="tr5"><span><b>Texte pendant l’écoute</b><small>Le texte suit la voix. Si tu le coupes, l’appli ne retranscrit plus aucun livre audio.</small></span>' +
    '<button class="switch" role="switch" aria-checked="' + !!SET.transcribe + '" aria-label="Texte pendant l’écoute" data-sw="transcribe"></button></div>');
};
function text5() {
  const p = $('#lpage'), b = $('#ltr'); if (!p || p.classList.contains('full')) return;
  const on = !!SET.transcribe && (wide() || ls.get('cpc:trOn', true));
  p.classList.toggle('tr-on', on); p.classList.toggle('notr5', !on); if (b) { b.classList.remove('phone-only'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Couper le texte' : 'Afficher le texte'); }
}
const _renderListen6 = renderListen;
renderListen = function (r) { _renderListen6(r); text5(); };
addEventListener('click', (e) => { // avant le lecteur, qui a son propre bouton « Texte »
  const b = e.target.closest && e.target.closest('#ltr'); if (!b) return; e.stopPropagation(); e.preventDefault();
  const on = !$('#lpage').classList.contains('tr-on'); ls.set('cpc:trOn', true); setSet('transcribe', on); text5();
  if (on) { LST.scrolledAt = 0; paintTranscript(true); TR.kick(); }
}, true);
document.addEventListener('click', (e) => { if (e.target.closest('[data-sw="transcribe"]')) setTimeout(() => { ls.set('cpc:trOn', true); if (SET.transcribe) TR.kick(); }, 0); });

/* ---------- Les premières couvertures de chaque rayon sont prêtes avant qu'on y aille : rien n'apparaît après coup ---------- */
let warm5 = '';
function warmCovers5() {
  if (!LIB || !LIB.series || document.hidden || VIEW === 'read' || warm5 === LIBSIG) return; warm5 = LIBSIG;
  const ids = [], d = document.createElement('template'), take = (h, n) => { d.innerHTML = h; for (const c of [...d.content.querySelectorAll('.cov[data-c]')].slice(0, n)) if (c.dataset.c && !ids.includes(c.dataset.c)) ids.push(c.dataset.c); };
  try {
    if (partSeries('comics').length) { for (const u of UNI5) take(uneUni5(u.k), 12); }
    for (const p of ['manga', 'livre']) for (const s of partSeries(p).slice(0, 14)) { const t = coverTome(s); if (t && !ids.includes(t.id)) ids.push(t.id); }
  } catch (e) { return; }
  let i = 0;
  const next = async () => {
    if (i >= ids.length) return; if (VIEW === 'read' || document.hidden) { setTimeout(next, 3000); return; }
    const id = ids[i++], t = TOMES.get(id);
    try { const u = await coverURL(id); if (!u) wantCover(t); else if (!SEENSRC.has(u)) { const m = new Image(); m.src = u; await m.decode(); SEENSRC.add(u); } } catch (e) {}
    (window.requestIdleCallback || ((f) => setTimeout(f, 30)))(next);
  };
  next(); next();
}
setInterval(warmCovers5, 1500);

/* ---------- Livres : un bloc par saga ----------
   Une saga = le dossier qui contient les livres (Harry Potter, The Witcher…). Chaque bloc a sa couleur, ses tomes dans l'ordre et sa reprise. */
const SAGC5 = ['#5a1c28', '#124650', '#4a3410', '#2c2f7a', '#1d4a2e', '#55205c'];
const sagaOf5 = (s) => { const g = String(s.group || '').trim(); return !g || g === (ROOT && ROOT.name) || /^(mes )?(livres?|romans?|audio ?books?|audio|ebooks?|epub|pdf)( audios?| pdf)?$/i.test(g) ? '' : g; };
const volOf5 = (s) => { const m = /^(?:t|tome|livre|vol\.?|volume)\s*0*(\d+)\s*(?:[-–—:.]+\s*)?(.*)$/i.exec(s.title); return m ? { n: +m[1], t: m[2] || s.title } : { n: null, t: s.title }; };
// La carte de reprise dit le titre du livre, puis sa saga (« T1 - … » ne disait pas laquelle)
const _livreHero5 = livreHero;
livreHero = function (list) { return _livreHero5(list.map((s) => { const v = volOf5(s), g = sagaOf5(s); return g ? { ...s, title: v.t.replace(/\s+[–—-]\s+/g, ', ') + ' – ' + g + (v.n != null ? ', tome ' + v.n : '') } : s; })); };
livresBody = function (list, cur) {
  const L = list.filter((s) => cur === 'tout' || (cur === 'audio') === !!s.audio); if (!L.length) return '<div class="empty rise">Rien dans cette partie pour l’instant.</div>';
  const names = [...new Set(list.map(sagaOf5).filter(Boolean))].sort(natural), recent = (l) => Math.max(...l.map(lastTouched));
  const hero = cur === 'tout' ? livreHero(list) : '', top = hero ? lastTouchedSeries(list).find((x) => lastTouched(x)) : null;
  const sag = names.map((g, i) => ({ g, c: SAGC5[i % SAGC5.length], l: L.filter((s) => sagaOf5(s) === g).sort((a, b) => ((volOf5(a).n ?? 1e4) - (volOf5(b).n ?? 1e4)) || natural(a.title, b.title)) })).filter((x) => x.l.length).sort((a, b) => recent(b.l) - recent(a.l));
  const block = ({ g, c, l }) => {
    const nb = l.filter((s) => { const st = seriesStats(s); return st.n && st.done >= st.n; }).length, cours = l.filter((s) => lastTouched(s) && !nextTome(s).done).sort((a, b) => lastTouched(b) - lastTouched(a))[0], n = cours && !(top && top.id === cours.id) ? nextTome(cours) : null;
    return '<section class="ctsec sag5" style="--sg:' + c + '"><div class="cth"><h2>' + esc(g) + '</h2></div><p>' + plural(l.length, l.every((s) => s.audio) ? 'livre audio' : 'livre').replace('livre audios', 'livres audio') + (nb ? ', ' + nb + (nb > 1 ? ' terminés' : ' terminé') : '') + '</p>' +
      (n ? '<button class="u5go press" data-open="' + n.t.id + '">' + PLAY5 + '<span class="bt">Reprendre ' + esc(volOf5(cours).t) + '</span></button>' : '') +
      '<div class="ctgrid' + (l.every((s) => s.audio) ? ' sqg' : '') + '">' + l.map((s) => { const v = volOf5(s), st = seriesStats(s), fini = st.n && st.done >= st.n;
        return card({ ...s, title: v.t }, (v.n != null ? 'Tome ' + v.n : s.audio ? 'Livre audio' : 'Roman') + (fini ? ', terminé' : lastTouched(s) ? ', en cours' : ''), st.started && !fini ? Math.max(4, Math.round(100 * st.done / st.n)) : null); }).join('') + '</div></section>';
  };
  const rest = L.filter((s) => !sagaOf5(s)), au = rest.filter((s) => s.audio), ro = rest.filter((s) => !s.audio);
  return hero + sag.map(block).join('') + (au.length ? gridSec(sag.length ? 'Autres livres audio' : 'Livres audio', au, '', 'sqg') : '') + (ro.length ? gridSec(sag.length && !names.length ? 'Autres romans' : 'Romans', ro) : '');
};

/* ---------- Pastille « lu » ----------
   Sur chaque couverture qui ouvre un tome : un rond vide, coché quand il est lu. Un toucher le marque, un autre revient en arrière. */
const LUSEL5 = '.ctcard, .citem, .snit, .tcov, .mhit, .hxm, .hxr', isLu5 = (id) => isDone(TOMES.get(id), POS[id]); let luT5 = 0;
function luId5(b) {
  let id = b.dataset.open;
  if (!id && b.dataset.series && b.matches('.ctcard')) { const s = seriesOf(b.dataset.series); if (s && s.tomes.length === 1) id = s.tomes[0].id; } // un dossier d'un seul tome
  const t = id && TOMES.get(id); return t && !isAudio(t) ? id : '';
}
function luDraw5(el, on) { el.setAttribute('aria-pressed', on); el.title = on ? 'Lu. Toucher pour le remettre à lire' : 'Marquer comme lu'; el.setAttribute('aria-label', el.title); }
function luPaint5(root) {
  const R = root || document, l = $$(LUSEL5, R); if (R.matches && R.matches(LUSEL5)) l.push(R);
  for (const b of l) {
    const id = luId5(b), c = id && $('.cov', b); if (!c || $('.lu5', c)) continue;
    for (const o of $$('.snok, .mhck', b)) o.remove();
    const el = document.createElement('span'); el.className = 'lu5'; el.dataset.lu = id; el.setAttribute('role', 'button'); el.tabIndex = 0; el.innerHTML = ICX.check;
    luDraw5(el, isLu5(id)); c.append(el);
  }
}
const _hydrateLu5 = hydrateCovers;
hydrateCovers = function (root) { _hydrateLu5(root); luPaint5(root); };
function luToggle5(id) {
  const on = !isLu5(id); markRead(id, on);
  for (const el of $$('.lu5')) if (el.dataset.lu === id) luDraw5(el, on);
  if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
  const p = POS[id]; toast(on ? 'Marqué comme lu' : p ? 'Remis en cours, page ' + (p.p + 1) : 'Remis à lire');
  clearTimeout(luT5); luT5 = setTimeout(luRefresh5, 600);
}
// Les compteurs, la suite à lire et les barres de la page suivent, sans bouger de place
function luRefresh5() {
  luT5 = 0; const v = $('#v-' + VIEW); if (!v || !VKEEP.has(VIEW)) return;
  const y = v.scrollTop, nth = (e) => $$('*', v).filter((x) => x.className === e.className).indexOf(e), rows = $$('*', v).filter((e) => e.scrollLeft > 0).map((e) => [e.className, nth(e), e.scrollLeft]);
  const q = ($('#mhq', v) || {}).value || '', f = document.activeElement, id = f && f.matches('.lu5') ? f.dataset.lu : '';
  apply(route());
  if (q && $('#mhq', v)) { $('#mhq', v).value = q; mhFilter(v); }
  for (const [c, i, x] of rows) { const e = $$('*', v).filter((z) => z.className === c)[i]; if (e) e.scrollLeft = x; }
  v.scrollTop = y;
  if (id) { const e = $$('.lu5', v).find((z) => z.dataset.lu === id); if (e) e.focus({ preventScroll: true }); }
}
// avant tout le monde : toucher la pastille n'ouvre pas le tome
addEventListener('click', (e) => { const el = e.target.closest && e.target.closest('.lu5'); if (!el) return; e.stopImmediatePropagation(); e.preventDefault(); luToggle5(el.dataset.lu); }, true);
addEventListener('keydown', (e) => { if (!(e.key === 'Enter' || e.key === ' ') || !e.target.matches || !e.target.matches('.lu5')) return; e.stopImmediatePropagation(); e.preventDefault(); luToggle5(e.target.dataset.lu); }, true);
addEventListener('pointerdown', () => { if (luT5) { clearTimeout(luT5); luT5 = setTimeout(luRefresh5, 600); } }, true); // on ne refait pas la page sous le doigt

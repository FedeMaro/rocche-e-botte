// Palco: ciò che tutte le partite a turni hanno in comune, qualunque sia il gioco. Le regole stanno nel motore di ogni gioco, i disegni nel suo game.js.
const $ = id => document.getElementById(id);
const mk = (t, txt, cls) => { const e = document.createElement(t); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; };
// Telefono dritto = schermata ruotata di 90 gradi (rot). gira = di quanto è ruotata davvero, in senso orario: 90 o 270 col telefono dritto, 0 o 180 di traverso.
// Chi legge la gravità (Covo Kart) chiama VIEW.tieni(presa): presa = di quanto è girata l'immagine rispetto al telefono (90 = la cima del telefono è a sinistra). Così, anche se il sistema ruota la pagina, chi gioca la vede sempre diritta. VIEW.tieni(null) torna al solito.
const VIEW = { rot: false, w: 0, h: 0, gira: 0, presa: null, volte: 0 }; // volte: quante volte la pagina ha cambiato verso o misura
(() => {
  VIEW.angolo = () => { const o = screen.orientation, a = o && typeof o.angle === 'number' ? o.angle : Number(window.orientation) || 0; return (a % 360 + 360) % 360; }; // quanto il sistema ha già girato la pagina
  const fit = () => { const w = innerWidth, h = innerHeight, r = h > w && w < 700, g = VIEW.presa === null ? -1 : (VIEW.presa - VIEW.angolo() + 720) % 360; VIEW.rot = r; VIEW.gira = g % 180 === (r ? 90 : 0) ? g : r ? 90 : 0; VIEW.w = r ? h : w; VIEW.h = r ? w : h; VIEW.volte++; const d = document.documentElement; d.classList.toggle('rot', r); d.classList.toggle('rot270', VIEW.gira === 270); d.classList.toggle('rot180', VIEW.gira === 180); d.style.setProperty('--lw', VIEW.w + 'px'); d.style.setProperty('--lh', VIEW.h + 'px'); };
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', fit); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', fit);
  VIEW.fit = fit; VIEW.tieni = p => { if (p !== VIEW.presa) { VIEW.presa = p; fit(); } };
  VIEW.pt = e => { const x = e.clientX, y = e.clientY; return VIEW.gira === 90 ? { x: y, y: innerWidth - x } : VIEW.gira === 270 ? { x: innerHeight - y, y: x } : VIEW.gira === 180 ? { x: innerWidth - x, y: innerHeight - y } : { x, y }; };
})();
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
// Tenere premuto: on() dopo un attimo, off() al rilascio
function hold(el, on, off) {
  let t = 0, held = false; el.held = false; const end = () => { clearTimeout(t); if (held) { held = false; if (off) off(); } };
  el.addEventListener('pointerdown', () => { end(); el.held = false; t = setTimeout(() => { held = el.held = true; on(); }, 320); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(e, end); el.addEventListener('contextmenu', e => e.preventDefault());
}

// ---- suoni sintetizzati: SOUND.play(frequenza iniziale, finale, durata, volume, 'n' = rumore | 'sine' | 'square' | 'sawtooth' | 'triangle')
const SOUND = (() => {
  let ac = null, noise = null, muted = store.get('mute', false);
  function play(f0, f1, t, vol, type) {
    if (muted || !ac || ac.state !== 'running') return;
    const g = ac.createGain(), n = ac.currentTime; g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + t); g.connect(ac.destination);
    if (type === 'n') { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(); s.buffer = noise; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, n); fl.frequency.exponentialRampToValueAtTime(f1, n + t); s.connect(fl).connect(g); s.start(n, Math.random() * .5, t); }
    else { const o = ac.createOscillator(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); o.connect(g); o.start(n); o.stop(n + t); }
  }
  addEventListener('pointerdown', () => {
    if (!ac) try { ac = new AudioContext(); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { return; }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }, true);
  return { play, mute(v) { if (v !== undefined) { muted = v; store.set('mute', v); } return muted; } };
})();

// Un palco per ogni schermata di gioco.
// o = { cv: canvas, root: elemento della partita (dentro: .emo, .says, .zout), canZoom(): si può ingrandire ora?, cancel(): annulla mira e tocchi in corso, ink: colore dei contorni, floor(x): altezza del suolo per i detriti, sprite(c, p): disegna una particella 'fly' }
function STAGE(o) {
  const { cv, root } = o, c = cv.getContext('2d'), V = { x: 20, y: 5, u: 20 }, INK = o.ink || '#2a1430', FONT = o.font || "'Lilita One',Nunito,sans-serif", BOLD = o.bold || 400;
  const st = { c, V, W: 0, H: 0, time: 0, zoom: null, taken: [], parts: [], texts: [], fx: { shake: 0, punch: 0, flash: 0 }, rep: null };
  let size = '', autoU = 20, pinch = null, bub = {}; const fingers = new Map();
  const X = st.X = x => st.W / 2 + (x - V.x) * V.u, Y = st.Y = y => st.H / 2 - (y - V.y) * V.u;
  st.fit = () => { if (size === VIEW.w + 'x' + VIEW.h && cv.width !== 300) return false; const d = Math.min(2, devicePixelRatio || 1); size = VIEW.w + 'x' + VIEW.h; st.W = VIEW.w; st.H = VIEW.h; cv.width = st.W * d; cv.height = st.H * d; c.setTransform(d, 0, 0, d, 0, 0); return true; };

  // ---- telecamera: inquadra il rettangolo b = { x0, x1, y0, y1 } di un campo largo `world`, con lo zoom del giocatore sopra
  st.look = (b, world, dt, snap) => {
    const { x0, x1, y0, y1 } = b, { W, H } = st, high = Math.max(0, Math.min(1, (y1 - y0 - 13) / 5)); // scene alte: si usa anche lo spazio dietro ai pulsanti
    const pt = b.pt ?? 58 - high * 8, pb = b.pb ?? Math.min(96, H * .2) * (1 - high * .25), u = Math.min(W / (x1 - x0), (H - pt - pb) / (y1 - y0), 72), k = snap ? 1 : 1 - Math.exp(-dt * (st.zoom ? 16 : 3.6)); let cx = (x0 + x1) / 2; const hw = W / u / 2; if (hw * 2 < world + 6) cx = Math.max(hw - 3, Math.min(world + 3 - hw, cx)); else cx = world / 2; cx = Math.max(cx, x1 - W / 2 / u);
    let cy = b.mid ? (y0 + y1) / 2 + (pt - pb) / 2 / u : y0 + (H / 2 - pb) / u, z = u; autoU = u; if (st.zoom && !o.canZoom()) st.zoom = null; // terreno appoggiato sopra i pulsanti
    if (st.zoom) { const q = st.zoom; z = u * q.k; const rx = W / 2 / u - W / 2 / z, ry = H / 2 / u - H / 2 / z; cx = q.x = Math.max(cx - rx, Math.min(cx + rx, q.x)); cy = q.y = Math.max(cy - ry, Math.min(cy + ry, q.y)); }
    V.u += (z - V.u) * k; V.x += (cx - V.x) * k; V.y += (cy - V.y) * k;
  };
  // ---- zoom con due dita (o rotella): dura finché non parte un colpo
  const mid = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  const zoomTo = (k, wx, wy, sx, sy) => { k = Math.max(1, Math.min(4.5, k)); const u = autoU * k; st.zoom = k < 1.06 ? null : { k, x: wx - (sx - st.W / 2) / u, y: wy + (sy - st.H / 2) / u }; };
  st.pinched = (e, kind) => { // da chiamare per primo in ogni evento del dito: vero se il gesto è uno zoom, e quindi non una mira
    if (kind === 'down') { if (e.isPrimary) { fingers.clear(); pinch = null; } fingers.set(e.pointerId, VIEW.pt(e)); if (fingers.size === 2 && o.canZoom()) { try { cv.setPointerCapture(e.pointerId); } catch {} const m = mid(); o.cancel(); pinch = { d: m.d, k: st.zoom ? st.zoom.k : 1, x: V.x + (m.x - st.W / 2) / V.u, y: V.y - (m.y - st.H / 2) / V.u }; } return fingers.size > 1; }
    if (kind === 'move') { if (!fingers.has(e.pointerId)) return !!pinch; fingers.set(e.pointerId, VIEW.pt(e)); if (pinch && fingers.size === 2 && o.canZoom()) { const m = mid(); zoomTo(pinch.k * m.d / pinch.d, pinch.x, pinch.y, m.x, m.y); } return !!pinch; }
    fingers.delete(e.pointerId); const was = !!pinch; if (!fingers.size) pinch = null; return was;
  };
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { fingers.delete(e.pointerId); if (!fingers.size) pinch = null; });
  cv.addEventListener('wheel', e => { if (!o.canZoom() || (o.busy && o.busy())) return; e.preventDefault(); const p = VIEW.pt(e); zoomTo((st.zoom ? st.zoom.k : 1) * Math.exp(-e.deltaY * .0015), V.x + (p.x - st.W / 2) / V.u, V.y - (p.y - st.H / 2) / V.u, p.x, p.y); }, { passive: false });
  const zout = root.querySelector('.zout'), says = root.querySelector('.says'), emo = root.querySelector('.emo'); zout.onclick = () => { st.zoom = null; };

  // ---- reazioni: una nuvoletta sopra chi la manda
  STAGE.SAY.forEach((s, i) => { const b = mk('button', s); b.onclick = () => { says.hidden = true; NET.react(i); }; says.append(b); }); emo.onclick = () => { says.hidden = !says.hidden; };
  STAGE.all.push({ root, say(k, i) { bub[k] = { s: STAGE.SAY[i], t: 3 }; SOUND.play(500, 900, .1, .12, 'sine'); } });
  st.hideSays = () => { says.hidden = true; };
  st.balloons = at => { // at(k) = punto dello schermo sopra il giocatore k, o null
    const { W, H } = st; for (const i in bub) { const b = bub[i], a = at(+i); if (!a || (b.t -= 1 / 60) <= 0) { delete bub[i]; continue; } const s = b.s, x = a.x, y = Math.max(120, Math.min(H - 130, a.y - 34)), q = st.claim('  ' + s + '  ', x, y, 19, 0, 10); if (!q) continue;
      const w = st.wide(s, 19) + 18, by = y + q.d, tx = Math.max(q.x - w / 2 + 16, Math.min(q.x + w / 2 - 16, x)), pop = Math.min(1, (3 - b.t) * 7 + .4); c.save(); c.translate(q.x, by - 8); c.scale(pop, pop); c.translate(-q.x, -(by - 8)); c.lineJoin = 'round';
      c.beginPath(); c.roundRect(q.x - w / 2, by - 24, w, 32, 14); c.moveTo(tx - 8, by + 7); c.lineTo(tx, by + 19); c.lineTo(tx + 8, by + 7); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.fillStyle = INK; c.textAlign = 'center'; c.font = BOLD + ' 19px ' + FONT; c.fillText(s, q.x, by - 1); c.restore(); }
  };

  // ---- particelle: k = star, ring, ember, smoke, plus, fly, oppure niente per un detrito. Coordinate del mondo, t = vita da 1 a 0
  const add = st.add = p => { if (st.parts.length < 420) st.parts.push(p); };
  st.burst = (x, y, col, n, sp, g) => { if (CALM.matches) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = sp * (.3 + Math.random()); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3, r: .1 + Math.random() * .2, col, t: 1, a: Math.random() * 7, g }); } };
  st.smoke = (x, y, n, r, col = '#fff') => { if (CALM.matches) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 7; add({ k: 'smoke', x: x + Math.cos(a) * r * .5, y: y + Math.sin(a) * r * .5, vx: Math.cos(a) * r, vy: Math.sin(a) * r + 1, r: r * (.25 + Math.random() * .3), col, t: 1 }); } };
  st.sparks = dt => { // muove e disegna le particelle
    st.parts = st.parts.filter(p => (p.t -= dt * (p.k === 'star' ? 2.8 : 1.3)) > 0);
    for (const p of st.parts) {
      const x = X(p.x), y = Y(p.y); if (p.k === 'star') { const r = p.r * V.u * (1.25 - p.t * .5); c.globalAlpha = Math.min(1, p.t * 2); for (const [z, col] of [[1, INK], [.88, p.col], [.5, '#fff']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10 + p.r, q = r * z * (i % 2 ? .62 : 1); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } c.globalAlpha = 1; continue; }
      if (p.k === 'ring') { c.globalAlpha = p.t * .8; c.strokeStyle = p.col; c.lineWidth = Math.max(1, V.u * .35 * p.t); c.beginPath(); c.arc(x, y, p.r * V.u * (1.1 - p.t * .8), 0, 7); c.stroke(); c.globalAlpha = 1; continue; }
      if (p.k === 'ember') { p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.strokeStyle = p.col; c.lineWidth = V.u * p.r * p.t * 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * V.u * .05, y + p.vy * V.u * .05); c.stroke(); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'smoke') { p.vx *= .94; c.globalAlpha = Math.min(.85, p.t); c.fillStyle = p.col; c.beginPath(); c.arc(x, y, p.r * V.u * (1.7 - p.t * .7), 0, 7); c.fill(); c.globalAlpha = 1; continue; }
      if (p.k === 'plus') { c.globalAlpha = p.t; st.label('+', x, y, V.u * .9, p.col); c.globalAlpha = 1; continue; } p.vy -= 18 * dt;
      c.save(); c.translate(x, y); if (p.k === 'fly') { p.a += dt * 9; c.rotate(p.a); c.scale(V.u, V.u); o.sprite(c, p); c.restore(); continue; }
      const g = p.g ?? o.floor(p.x); if (p.y < g + .1) { p.y = g + .1; p.vy *= -.35; p.vx *= .6; } c.rotate(p.a + p.x * 2); c.globalAlpha = Math.min(1, p.t * 2.5); const z = p.r * V.u * 1.7; c.fillStyle = INK; c.fillRect(-z * .65, -z * .65, z * 1.3, z * 1.3); c.fillStyle = p.col; c.fillRect(-z / 2, -z / 2, z, z); c.restore();
    }
  };
  // ---- scosse e lampi: begin() prima di disegnare la scena, lampo con blink() alla fine
  const fx = st.fx; st.begin = dt => { const { W, H } = st; if (fx.shake > .3 && !CALM.matches) c.translate((Math.random() - .5) * fx.shake, (Math.random() - .5) * fx.shake); fx.shake *= Math.exp(-dt * 7); if (fx.punch > .003 && !CALM.matches) { c.translate(W / 2, H / 2); c.scale(1 + fx.punch, 1 + fx.punch); c.translate(-W / 2, -H / 2); } fx.punch *= Math.exp(-dt * 6); };
  st.blink = dt => { if (fx.flash > .02 && !CALM.matches) { c.globalAlpha = Math.min(.55, fx.flash); c.fillStyle = '#fff'; c.fillRect(-30, -30, st.W + 60, st.H + 60); c.globalAlpha = 1; } fx.flash *= Math.exp(-dt * 6); };

  // ---- scritte: ognuna cerca un posto libero, così non si coprono tra loro né finiscono sotto i riquadri
  let page = [], pageAt = -1;
  st.wide = (s, z) => { c.font = `${BOLD} ${z}px ${FONT}`; return c.measureText(s).width + z * .35; };
  st.label = (s, x, y, z, col) => { c.font = `${BOLD} ${z}px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = z * .32; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
  st.claim = (s, x, y, z, dy, up) => { // spostamento verticale libero più vicino, o null se non c'è posto
    const w = st.wide(s, z), h = z * 1.2 + (up || 0), cx = Math.max(w / 2 + 4, Math.min(st.W - w / 2 - 4, x)), sp = Math.max(5, z * .4), lo = h + 2, hi = st.H - 92;
    const free = d => { const b = y + d + z * .25, t = b - h; return b >= lo && b <= hi && !st.taken.some(q => cx - w / 2 < q.x + q.w && cx + w / 2 > q.x && t < q.y + q.h && b > q.y); };
    for (let i = 0; i < 26; i++) for (const d of i ? [dy - i * sp, dy + i * sp] : [dy]) if (free(d)) { st.taken.push({ x: cx - w / 2, y: y + d + z * .25 - h, w, h }); return { x: cx, d }; } return null;
  };
  st.areas = (big, boxes) => { // cosa occupa già lo schermo: boxes(box) dichiara gli elementi della pagina, big è il titolo al centro
    if (Math.abs(st.time - pageAt) > .1) { pageAt = st.time; page = []; boxes((e, dx = 0, dy = 0, mid) => { if (e && !e.hidden && e.offsetWidth) page.push({ x: e.offsetLeft + dx - (mid ? e.offsetWidth / 2 : 0) - 4, y: e.offsetTop + dy - 3, w: e.offsetWidth + 8, h: e.offsetHeight + 6 }); }); }
    st.taken = page.slice(); if (big) { const z = Math.max(28, Math.min(64, st.W * .05)), w = st.wide(big, z) + 14; st.taken.push({ x: st.W / 2 - w / 2, y: 58, w, h: z + 12 }); }
  };
  st.say = (x, y, s, col = '#fff', z = 1) => { const T = st.texts; if (T.some(t => t.s === s && t.t > .5 && Math.abs(t.x - x) < 9)) return; T.push({ x, y, s, col, z, t: 1, dy: 0 }); if (T.length > 6) { const i = T.findIndex(t => t.z < 1); T.splice(Math.max(0, i), 1); } };
  st.tally = (id, x, y, d, col, z) => { const T = st.texts, q = T.find(t => t.id === id && t.t > .45); if (q) { q.d += d; q.t = Math.max(q.t, .85); } else T.push({ id, x, y, d, col, t: 1, dy: 0 }); const t = q || T[T.length - 1]; t.s = '−' + Math.max(1, Math.round(t.d)) + '%'; t.z = z; }; // colpi ravvicinati sullo stesso bersaglio: un numero solo, che cresce
  st.age = dt => { st.texts = st.texts.filter(t => (t.t -= dt * .75) > 0); };
  st.bubbles = () => { for (const t of st.texts) { const z = Math.max(16, V.u * (o.text || .8)) * t.z, x = X(t.x), y = Y(t.y + 1.8 * (1 - t.t)); if (x < -40 || x > st.W + 40) continue; const q = st.claim(t.s, x, y, z, t.dy); if (!q) continue; t.dy = q.d; st.label(t.s, q.x, y + q.d, z * Math.min(1, (1 - t.t) * 9 + .3), t.col); } };

  // ---- replay del colpo decisivo: si riparte dall'istantanea presa prima del tiro (M.snap) e si rigioca al rallentatore
  st.film = M => { const s = M.snap; if (!s || CALM.matches || M.S.over - s.S.tick > 340) return false; st.clear(); st.rep = { key: M.key, rest: 0, hold: 1.1, end: M.S.over, cut: true, M: { ...M, me: -1, quiet: false, frac: 0, ptr: s.from, S: structuredClone(s.S), ...M.G.live && { log: M.log.filter(c => c[0] >= s.S.tick).sort((a, b) => a[0] - b[0]) } } }; return true; }; // dal vivo il registro non è in ordine di tempo
  st.roll = dt => { // vero quando è finito
    const r = st.rep, m = r.M, S = m.S, sim = m.G.sim; if (r.hold > 0) { r.hold -= dt; m.frac = 0; return false; } const left = r.end - S.tick; r.rest += dt * sim.TPS * (left < 0 ? .7 : left < 34 ? .32 : left < 110 ? .6 : 1);
    while (r.rest >= 1) { r.rest--; const q = []; while (m.ptr < m.log.length && m.log[m.ptr][0] <= S.tick) q.push(m.log[m.ptr++]); sim.step(S, q); } m.frac = r.rest; return S.tick > r.end + 38;
  };
  st.clear = () => { st.parts = []; st.texts = []; }; // il gioco può aggiungere le sue pulizie: const base = st.clear; st.clear = () => { base(); … }
  st.fresh = () => { st.clear(); st.zoom = pinch = null; bub = {}; fingers.clear(); }; // partita nuova
  st.flags = () => { root.classList.toggle('film', !!st.rep); root.classList.toggle('solo', NET.local); zout.hidden = !st.zoom; };
  return st;
}
STAGE.SAY = ['Bel colpo!', 'Ahia!', 'Ah ah!', 'Che fortuna!', 'Mira meglio!', 'Ora ti prendo!', 'Dai, muoviti!', 'Brindiamo!']; STAGE.all = [];
NET.onReact = (k, i, who) => { if (!STAGE.SAY[i]) return; const on = k >= 0 && STAGE.all.find(s => !s.root.hidden); if (on) on.say(k, i); else if (who !== NET.myIdx()) APP.toast((NET.t.pl[who] ? NET.t.pl[who].n + ': ' : '') + STAGE.SAY[i]); };

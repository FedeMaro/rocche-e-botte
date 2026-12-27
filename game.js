// Vista della partita: telecamera, mira, effetti e suoni. Le regole stanno tutte in sim.js.
const VIEW = { rot: false, w: 0, h: 0 }; // telefono dritto = schermata ruotata di 90 gradi
(() => {
  const fit = () => { const w = innerWidth, h = innerHeight, r = h > w && w < 700; VIEW.rot = r; VIEW.w = r ? h : w; VIEW.h = r ? w : h; const d = document.documentElement; d.classList.toggle('rot', r); d.style.setProperty('--lw', VIEW.w + 'px'); d.style.setProperty('--lh', VIEW.h + 'px'); };
  fit(); addEventListener('resize', fit);
  VIEW.pt = e => VIEW.rot ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
})();
const GAME = (() => {
  const $ = id => document.getElementById(id), cv = $('cv'), c = cv.getContext('2d'), game = $('game');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), COLS = SIM.COLS, Z = SIM.Z;
  let W = 0, H = 0, key = '', size = '', parts = [], texts = [], bolts = [], beams = [], tails = [], shake = 0, punch = 0, flash = 0, time = 0, sel = 0, aims = {}, drag = null, pend = 0, tray = [], hud = [], muted = store.get('mute', false);
  let info = null, spots = {}, missed = false; // riquadro della stanza toccata, spostamenti in corso, tiro a vuoto
  let boing = {}, warp = null, trail = [], ghost = [], focus = null, pops = {}, joy = {}, big = { s: '', t: 0 }, endAt = 0, moving = 0, theme = 0;
  const V = { x: 20, y: 5, u: 20 };

  // ---- suoni sintetizzati
  let ac = null, noise = null;
  function sound(f0, f1, t, vol, type) {
    if (muted || !ac || ac.state !== 'running') return;
    const g = ac.createGain(), n = ac.currentTime; g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + t); g.connect(ac.destination);
    if (type === 'n') { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(); s.buffer = noise; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, n); fl.frequency.exponentialRampToValueAtTime(f1, n + t); s.connect(fl).connect(g); s.start(n, Math.random() * .5, t); }
    else { const o = ac.createOscillator(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); o.connect(g); o.start(n); o.stop(n + t); }
  }
  addEventListener('pointerdown', () => {
    if (!ac) try { ac = new AudioContext(); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { return; }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }, true);

  const X = x => W / 2 + (x - V.x) * V.u, Y = y => H / 2 - (y - V.y) * V.u;
  const names = M => M.pl.map(i => NET.t && NET.t.pl[i] ? NET.t.pl[i].n : '?');
  const mine = M => M.me >= 0 && !M.S.forts[M.me].deadTick ? M.S.forts[M.me] : null;
  const myTurn = M => M.S.turn.p === M.me && M.S.turn.ph === 'play' && !M.S.over && performance.now() > pend;
  const top = f => { let m = 1; f.grid.forEach((q, k) => { if (q) m = Math.max(m, (Math.floor(k / COLS) + 1) * Z); }); return m + SIM.BASE; };

  // ---- effetti
  const add = p => { if (parts.length < 420) parts.push(p); };
  function burst(x, y, col, n, sp) { if (calm.matches) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = sp * (.3 + Math.random()); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3, r: .1 + Math.random() * .2, col, t: 1, a: Math.random() * 7 }); } }
  function smoke(x, y, n, r, col = '#fff') { if (calm.matches) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 7; add({ k: 'smoke', x: x + Math.cos(a) * r * .5, y: y + Math.sin(a) * r * .5, vx: Math.cos(a) * r, vy: Math.sin(a) * r + 1, r: r * (.25 + Math.random() * .3), col, t: 1 }); } }
  const say = (x, y, s, col = '#fff', z = 1) => { if (texts.some(t => t.s === s && t.t > .5 && Math.abs(t.x - x) < 9)) return; texts.push({ x, y, s, col, z, t: 1, dy: 0 }); if (texts.length > 6) { const i = texts.findIndex(t => t.z < 1); texts.splice(Math.max(0, i), 1); } };
  function tally(id, x, y, d, col, z) { // colpi ravvicinati sullo stesso castello: un numero solo, che cresce
    const o = texts.find(t => t.id === id && t.t > .45); if (o) { o.d += d; o.t = Math.max(o.t, .85); } else texts.push({ id, x, y, d, col, t: 1, dy: 0 }); const t = o || texts[texts.length - 1]; t.s = '−' + Math.max(1, Math.round(t.d)) + '%'; t.z = z;
  }
  const CRY = { b: 'Botto!', p: 'Boing!', g: 'Assaggia!', t: 'Permesso!', f: 'Scotta!', m: 'Bum bum!', a: 'Incornata!', n: 'Vieni qui!', h: 'Scavo!', x: 'Tuono!', y: 'All’attacco!', z: 'Brrr!', K: 'Ptùh!', l: 'Zzzap!', u: 'Ratatà!', q: 'Bombe via!', v: 'Rotolo!', A: 'Splat!', B: 'Vado e torno!', C: 'Muahaha!' };
  const DUST = { w: '#d38b45', s: '#b4b1c4', i: '#66788f', c: '#efc98a', e: '#ff8ad0', F: '#f2cf5b', V: '#6fb04a', Z: '#5b5f7d', R: '#d9783f', Q: '#c8f6fc' };
  const shout = s => { big = { s, t: 1.5 }; };
  function effects(M) {
    const S = M.S, nm = names(M);
    for (const e of S.ev) {
      if (e.e === 'boom') { add({ k: 'star', x: e.x, y: e.y, r: e.r * 1.25, t: 1, col: e.k === 'f' ? '#ff7a1f' : e.k === 'z' ? '#a9e8ff' : e.k === 'n' ? '#ff6f91' : '#ffe14a' }); smoke(e.x, e.y, 5 + e.r * 2, e.r, e.k === 'z' ? '#d8f6ff' : '#fff'); burst(e.x, e.y, ART.THEME[theme].dirt, 6, 7); shake = Math.min(18, shake + e.r * 5); punch = Math.min(.16, punch + e.r * .05); add({ k: 'ring', x: e.x, y: e.y, r: e.r * 2.6, t: 1, col: '#fff' }); for (let i = 0; i < (calm.matches ? 0 : 7); i++) { const a = Math.random() * 7, v = 5 + Math.random() * 8; add({ k: 'ember', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 5, r: .13, col: e.k === 'z' ? '#c9f1ff' : '#ffb52b', t: 1 }); } sound(1000, 50, .2 + e.r * .16, .3, 'n'); sound(150, 40, .3, .25, 'sine'); focus = { x: e.x, y: e.y }; }
      if (e.e === 'break') { burst(e.x, e.y, DUST[e.t] || ART.TINT[e.t], e.q ? 3 : 7, 7); if (!e.q) sound(320, 90, .1, .06, 'square'); if (SIM.UNIT[e.t]) { add({ k: 'fly', c: e.t, p: e.p, x: e.x, y: e.y, vx: (Math.random() - .5) * 9, vy: 10 + Math.random() * 4, t: 2, a: 0, r: 1 }); if (!e.q) say(e.x, e.y + 1, SIM.UNIT[e.t].name + ' è fuori!'); } if (e.t === 'd' && !e.q) say(e.x, e.y + 1, 'Era finta!', '#ffc62b', 1.3); S.forts.forEach(f => { if (f.p !== e.p) joy[f.p] = 1.6; }); }
      if (e.e === 'dmg' && e.d > 4) missed = false; // quanto ha tolto lo dicono le barrette
      if (e.e === 'ouch' && texts.length < 3 && Math.random() < .5) say(e.x, e.y + .7, ['Ahi!', 'Ehi!', 'Uffa!', 'Oplà!', 'Mamma!'][Math.floor(Math.random() * 5)], '#ffe14a', .85);
      if (e.e === 'flee') { spots[e.p + '.' + e.u] = { dx: e.dx, dy: e.dy, t: 1 }; if (!e.own) say(e.x, e.y + .8, 'Cambio stanza!', '#b4ec5c', .9); sound(420, 760, .16, .12, 'sine'); }
      if (e.e === 'trap') say(e.x, e.y + .9, e.t === 'K' ? 'Botte scoperta!' : 'Reggo io!', '#ffc62b', 1.1);
      if (e.e === 'cap') say(e.x, e.y + 2, 'La botte regge!', '#ffe14a', 1.3);
      if (e.e === 'core') { flash = Math.max(flash, .25); tally('k' + e.p, e.x, e.y + 1.2, e.d, '#ff4d3d', 1.5); sound(220, 110, .25, .15, 'sawtooth'); joy[S.turn.p] = 2; }
      if (e.e === 'fire') { smoke(e.x, e.y, 5, .8); say(e.x, e.y + 1.2, CRY[e.k], '#fff', 1.1); if (e.pw > 1.3) { say(e.x, e.y + 2.4, 'FURIA!', '#ff4d3d', 1.8); sound(120, 500, .5, .25, 'sawtooth'); } if (e.k === 'l' || e.k === 'q') sound(300, 1600, .3, .15, 'sawtooth'); sound(e.k === 'm' ? 140 : 340, 60, .25, .28); shake = Math.min(16, shake + 3); trail = []; focus = null; missed = true; }
      if (e.e === 'bolt') { bolts.push({ x: e.x, y: e.y, t: 1, z: Array.from({ length: 9 }, () => Math.random() * 1.4 - .7) }); shake = 16; sound(2400, 80, .6, .35, 'n'); focus = { x: e.x, y: e.y + 2 }; }
      if (e.e === 'puff') { pops[e.p + '.' + e.u] = 1; if (e.k === 'u') { smoke(e.x, e.y, 2, .4); sound(500, 120, .07, .16, 'square'); } }
      if (e.e === 'beam') { beams.push({ ...e, t: 1 }); shake = 12; sound(1800, 200, .5, .22, 'sawtooth'); focus = { x: e.x2, y: e.y2 }; add({ k: 'star', x: e.x2, y: e.y2, r: 1.6, t: 1, col: '#d6ff5a' }); }
      if (e.e === 'tap') { add({ k: 'star', x: e.x, y: e.y, r: 1, t: 1, col: '#ffe14a' }); if (e.k === 't') say(e.x, e.y + 1, 'Turbo!', '#ffe14a', 1.3); if (e.k === 'm') say(e.x, e.y + 1, 'Giù!', '#ffe14a', 1.5); sound(600, 1300, .15, .18, 'sine'); }
      if (e.e === 'stick') { say(e.x, e.y + 1, 'Appiccicata!', '#ffb27a', 1.2); sound(260, 120, .15, .2, 'sine'); focus = { x: e.x, y: e.y }; }
      if (e.e === 'double') { say(e.x, e.y + 1.2, 'Doppio colpo!', '#ffe14a', 1.4); sound(400, 900, .3, .15, 'sine'); }
      if (e.e === 'cure') { say(e.x, e.y + 1.5, '+' + Math.max(1, Math.round(e.d)) + '%', '#59d64a', 1.4); for (let i = 0; i < 6; i++) add({ k: 'plus', x: e.x + Math.random() * 4 - 2, y: e.y - Math.random() * 3, vx: 0, vy: 2, r: .3, t: 1, col: '#59d64a' }); }
      if (e.e === 'gift') { add({ k: 'star', x: e.x, y: e.y + 1, r: 1.8, t: 1, col: '#ffe14a' }); say(e.x, e.y + 3, SIM.GIFT[e.t] + '!', '#ffe14a', 1.5); sound(500, 1100, .35, .2, 'sine'); joy[e.p] = 2; }
      if (e.e === 'boing') { say(e.x, e.y + 1, 'Rimandato!', '#ff8ad0', 1.4); sound(200, 700, .25, .2, 'sine'); }
      if (e.e === 'block') { burst(e.x, e.y, '#ff6f91', 8, 5); say(e.x, e.y + .6, 'Parato!', '#ffc0d0'); sound(700, 300, .15, .15, 'sine'); focus = { x: e.x, y: e.y }; }
      if (e.e === 'pop') { smoke(e.x, e.y, 10, 3, '#ffc0d0'); sound(900, 200, .2, .15); }
      if (e.e === 'drill') { burst(e.x, e.y, '#fff36b', 4, 6); sound(500, 900, .07, .07, 'sawtooth'); focus = { x: e.x, y: e.y }; }
      if (e.e === 'dig') { burst(e.x, e.y, ART.THEME[theme].dirt, 3, 4); sound(120, 60, .08, .08, 'n'); }
      if (e.e === 'heal') { for (let i = 0; i < 10; i++) add({ k: 'plus', x: e.x + Math.random() * 6 - 3, y: e.y + Math.random() * 4 - 2, vx: 0, vy: 2, r: .35, t: 1, col: '#59d64a' }); sound(400, 900, .3, .15, 'sine'); }
      if (e.e === 'shield') sound(250, 700, .35, .15, 'sine');
      if (e.e === 'wrap') { for (const x of [e.x, e.x2]) { add({ k: 'ring', x, y: e.y, r: 2.4, t: 1, col: '#ffe14a' }); burst(x, e.y, '#ffe14a', 4, 5); } say(Math.max(3, Math.min(S.W - 3, e.x2)), e.y + 1, 'Giro largo!', '#ffe14a', 1.1); sound(500, 1200, .18, .12, 'sine'); }
      if (e.e === 'gate') { add({ k: 'ring', x: e.x, y: e.y, r: 1.8, t: 1, col: ART.GATE[e.col] }, 0); add({ k: 'ring', x: e.x2, y: e.y2, r: 1.8, t: 1, col: ART.GATE[e.col] }); sound(900, 300, .16, .1, 'sine'); }
      if (e.e === 'warp') { add({ k: 'ring', x: e.x, y: e.y + 4, r: 6, t: 1, col: ART.GATE[e.col] }); smoke(e.x, e.y + 3, 12, 3, ART.GATE[e.col]); burst(e.x, e.y + 4, ART.GATE[e.col], 10, 8); if (e.swap) say(e.x, e.y + 9, 'Scambio di posto!', '#fff', 1.4); sound(300, 1400, .4, .15, 'sine'); }
      if (e.e === 'spring') { boing[e.i] = 1; smoke(e.x, e.y, 8, 2); say(e.x, e.y + 8, 'Boing!', '#ffe14a', 1.6); sound(160, 900, .35, .22, 'sine'); }
      if (e.e === 'lift') sound(140, 260, .5, .14, 'square');
      if (e.e === 'fly') { say(e.x, e.y + 10, 'Si vola!', '#ffc0d0', 1.6); sound(300, 700, .6, .12, 'sine'); }
      if (e.e === 'bridge') { smoke(e.x, e.y, 10, 3, '#f3e3cf'); say(e.x, e.y + 1.5, 'Ponte pronto!', '#ffe0a0', 1.2); for (let i = 0; i < 4; i++) setTimeout(() => sound(260, 120, .07, .14, 'square'), i * 90); }
      if (e.e === 'plank') { burst(e.x, e.y, e.k === 'r' ? ART.THEME[theme].dirt : '#c9803f', 7, 6); sound(240, 70, .12, .12, 'square'); }
      if (e.e === 'wall') { say(e.x, e.y + 1.5, e.low ? 'Poca benzina!' : 'Troppo ripido!', '#fff', 1.1); if (e.p === M.me) APP.toast(e.low ? 'Per salire il gradino servono 3 tacche di benzina: riprova al prossimo turno' : 'Parete alta: usa la molla o un oggetto dello zaino'); }
      if (e.e === 'lip') { say(e.x, e.y, 'Occhio al bordo!', '#ffe14a', 1.1); if (e.p === M.me && !rep) APP.toast('Sei sul bordo: tieni premuta la freccia per scendere lo stesso'); sound(700, 420, .12, .12, 'square'); }
      if (e.e === 'jump') { smoke(e.x, e.y, 10, 2); say(e.x, e.y + 8, 'Opplà!', '#b4ec5c', 1.4); sound(200, 800, .4, .2, 'sine'); }
      if (e.e === 'split') { smoke(e.x, e.y, 4, .6); sound(800, 500, .1, .14); }
      if (e.e === 'thud' && e.v > 2) { shake = Math.min(16, shake + 1); smoke(e.x, e.y, 2, .5, '#f3e3cf'); sound(200, 50, .12, .12, 'n'); }
      if (e.e === 'slam') { shake = Math.min(16, shake + 8); smoke(e.x, e.y, 12, 3, '#f3e3cf'); say(e.x, e.y + 7, 'Crash!', '#ffc62b', 1.5); sound(300, 40, .4, .3, 'n'); }
      if (e.e === 'splash' || e.e === 'drown') { burst(e.x, e.y, '#bfe9ff', 14, 8); sound(900, 200, .35, .16, 'n'); if (e.e === 'drown') say(e.x, e.y + 5, 'Glu glu…', '#bfe9ff', 1.5); }
      if (e.e === 'dead') { shake = 18; punch = .25; flash = .8; smoke(e.x, e.y, 26, 4); add({ k: 'star', x: e.x, y: e.y, r: 5, t: 1, col: '#ff7a1f' }); sound(500, 30, 1.2, .45, 'n'); focus = { x: e.x, y: e.y }; }
      if (e.e === 'flood') { say(S.W / 2, S.water + 3, 'L’acqua sale!', '#bfe9ff', 2); sound(200, 400, .6, .1, 'n'); }
      if (e.e === 'late') shout('Tempo scaduto!');
      if (e.e === 'block' || e.e === 'boing' || e.e === 'slam' || e.e === 'stick') missed = false;
      if (e.e === 'turn') { turnAt = performance.now(); if (missed) S.forts.forEach(f => { if (!f.deadTick && f.p !== lastP) { say(f.x, f.y + top(f) + 1.6, ['Mancato!', 'Ah ah!', 'Troppo storto!'][Math.floor(Math.random() * 3)], '#fff', 1.2); joy[f.p] = 1.6; } }); missed = false; lastP = e.p; info = null; focus = null; keys = false; if (e.p === M.me) { shout('Tocca a te!'); sound(520, 780, .18, .14, 'sine'); pickBest(M); } else shout('Tocca a ' + nm[e.p]); if (trail.length && ghostOwner === M.me) ghost = trail; trail = []; }
    }
    S.ev.length = 0;
  }
  // ---- replay del colpo decisivo: si riparte dall'istantanea presa prima del tiro e si rigioca al rallentatore
  let rep = null;
  const wipe = () => { parts = []; texts = []; bolts = []; beams = []; tails = []; ghost = []; trail = []; focus = null; joy = {}; pops = {}; spots = {}; boing = {}; tagDy = {}; info = null; };
  function film(M) { const s = M.snap; if (!s || calm.matches || M.S.over - s.S.tick > 340) return false; wipe(); rep = { key: M.key, rest: 0, hold: 1.1, end: M.S.over, cut: true, M: { ...M, me: -1, quiet: false, frac: 0, ptr: s.from, S: structuredClone(s.S) } }; return true; }
  function roll(dt) { // vero quando è finito
    const m = rep.M, S = m.S; if (rep.hold > 0) { rep.hold -= dt; m.frac = 0; return false; } const left = rep.end - S.tick; rep.rest += dt * SIM.TPS * (left < 0 ? .7 : left < 34 ? .32 : left < 110 ? .6 : 1);
    while (rep.rest >= 1) { rep.rest--; const q = []; while (m.ptr < m.log.length && m.log[m.ptr][0] <= S.tick) q.push(m.log[m.ptr++]); SIM.step(S, q); } m.frac = rep.rest; return S.tick > rep.end + 38;
  }
  function cutFilm() { const k = rep.key; rep = null; endAt = 0; wipe(); APP.finished(k); }
  // ---- reazioni: una nuvoletta sopra il castello di chi la manda
  const SAY = ['Bel colpo!', 'Ahia!', 'Ah ah!', 'Che fortuna!', 'Mira meglio!', 'Ora ti prendo!', 'Dai, muoviti!', 'Brindiamo!']; let bub = {};
  NET.onReact = (k, i, who) => { if (!SAY[i]) return; if (k < 0 || game.hidden) { if (who !== NET.myIdx()) APP.toast((NET.t.pl[who] ? NET.t.pl[who].n + ': ' : '') + SAY[i]); return; } bub[k] = { s: SAY[i], t: 3 }; sound(500, 900, .1, .12, 'sine'); };
  SAY.forEach((s, i) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => { $('says').hidden = true; NET.react(i); }; $('says').append(b); }); $('emo').onclick = () => { $('says').hidden = !$('says').hidden; };
  // ---- zoom con due dita (o rotella): dura finché non parte un colpo
  let zoom = null, pinch = null, autoU = 20; const fingers = new Map(), mid = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  const zoomTo = (k, wx, wy, sx, sy) => { k = Math.max(1, Math.min(4.5, k)); const u = autoU * k; zoom = k < 1.06 ? null : { k, x: wx - (sx - W / 2) / u, y: wy + (sy - H / 2) / u }; };
  const canZoom = () => { const M = NET.match; return M && !rep && !warp && M.S.turn.ph === 'play' && !M.S.over; };
  function pinched(e, kind) { // vero se il gesto è uno zoom, e quindi non una mira
    if (kind === 'down') { if (e.isPrimary) { fingers.clear(); pinch = null; } fingers.set(e.pointerId, VIEW.pt(e)); if (fingers.size === 2 && canZoom()) { try { cv.setPointerCapture(e.pointerId); } catch {} const m = mid(); drag = press = null; info = null; unhow(); pinch = { d: m.d, k: zoom ? zoom.k : 1, x: V.x + (m.x - W / 2) / V.u, y: V.y - (m.y - H / 2) / V.u }; } return fingers.size > 1; }
    if (kind === 'move') { if (!fingers.has(e.pointerId)) return !!pinch; fingers.set(e.pointerId, VIEW.pt(e)); if (pinch && fingers.size === 2 && canZoom()) { const m = mid(); zoomTo(pinch.k * m.d / pinch.d, pinch.x, pinch.y, m.x, m.y); } return !!pinch; }
    fingers.delete(e.pointerId); const was = !!pinch; if (!fingers.size) pinch = null; return was;
  }
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { fingers.delete(e.pointerId); if (!fingers.size) pinch = null; });
  cv.addEventListener('wheel', e => { if (!canZoom() || drag) return; e.preventDefault(); const p = VIEW.pt(e); zoomTo((zoom ? zoom.k : 1) * Math.exp(-e.deltaY * .0015), V.x + (p.x - W / 2) / V.u, V.y - (p.y - H / 2) / V.u, p.x, p.y); }, { passive: false });
  $('zout').onclick = () => { zoom = null; };
  let ghostOwner = -1, lastP = -1, turnAt = 0;

  // ---- comandi
  const at = (M, u) => { const f = mine(M); return f ? SIM.find(f, u) : null; };
  function aimOf(M, u) { if (!aims[u]) { const f = mine(M); let d = f ? f.dir : 1, m = 1e9; if (f) for (const o of M.S.forts) if (o !== f && !o.deadTick && Math.abs(o.x - f.x) < m) { m = Math.abs(o.x - f.x); d = o.x > f.x ? 1 : -1; } aims[u] = { a: d > 0 ? 50 : 130, p: 72, x: f ? f.x + d * 15 : 10 }; } return aims[u]; }
  const vec = (a, t) => { const v = (SIM.spec(t).v || 0) * (t === 'l' ? 100 : a.p) / 100, r = a.a * Math.PI / 180; return [Math.cos(r) * v, Math.sin(r) * v]; };
  let selAt = 0, holdT = 0; // tenere premuto un personaggio mostra come funziona
  const how = t => { const e = $('how'); e.textContent = ''; e.append(...facts(t)); e.hidden = false; }, unhow = () => { clearTimeout(holdT); $('how').hidden = true; };
  function buildTray(M) {
    const el = $('tray'); el.textContent = ''; tray = []; sel = -1; aims = {}; if (M.me < 0) return;
    M.S.forts[M.me].grid.map(q => q && q.o).filter(q => q && q.u >= 0).sort((a, b) => a.u - b.u).forEach((q, i) => {
      const b = document.createElement('button'), s = document.createElement('b'); b.setAttribute('aria-label', SIM.spec(q.t).name); b.title = SIM.spec(q.t).name; b.append(ART.icon(q.t, 60, M.me), s); if (SIM.spec(q.t).free) b.className = 'free'; b.onclick = () => { if (b.held) { b.held = false; return; } sel = q.u; selAt = performance.now(); showAim(M); }; hold(b, () => how(q.t), unhow); el.append(b); tray.push({ u: q.u, t: q.t, b, s, i });
    });
  }
  function pickBest(M) { const ok = t => { const a = at(M, t.u); return a && a.c.cd <= 0; }, cur = tray.find(t => t.u === sel); if (!cur || !ok(cur) || SIM.spec(cur.t).free) { const t = tray.filter(t => ok(t) && !SIM.spec(t.t).free).sort((a, b) => SIM.spec(b.t).cost - SIM.spec(a.t).cost)[0]; if (t) sel = t.u; } }
  let aimT = 0; function showAim(M) { clearTimeout(aimT); aimT = setTimeout(() => { if (NET.match !== M || !myTurn(M)) return; const t = tray.find(t => t.u === sel); if (t && !SIM.spec(t.t).self && t.t !== 'q') NET.act(11, sel, SIM.packAim(...vec(aimOf(M, sel), t.t))); }, 250); }
  function fire() {
    const M = NET.match; if (M && canTap(M)) return tap(M); if (!M || !myTurn(M)) return; const a = at(M, sel); if (!a) return; const sp = SIM.spec(a.c.t);
    if (a.c.cd > 0) return APP.toast(sp.name + ' torna tra ' + a.c.cd + (a.c.cd > 1 ? ' turni' : ' turno')); if (sp.free && M.S.turn.free) return APP.toast('Hai già usato la mossa gratis');
    const v = sp.self ? [0, 0] : a.c.t === 'q' ? [aimOf(M, sel).x, 0] : vec(aimOf(M, sel), a.c.t); go(0); NET.act(sel, v[0] * 100, v[1] * 100); pend = performance.now() + 700; ghostOwner = M.me; if (sp.free) setTimeout(() => { if (NET.match === M) pickBest(M); }, 650);
  }
  const canTap = M => M.S.turn.p === M.me && M.S.turn.ph === 'shot' && M.S.shots.some(s => s.o === M.me && !s.tap && !s.m && SIM.TAP[s.k]);
  let tapAt = 0; function tap() { if (performance.now() - tapAt < 250) return; tapAt = performance.now(); NET.act(12, 0, 0); }
  $('rage').onclick = () => { const M = NET.match, f = M && mine(M); if (!f || !myTurn(M)) return; if (f.rage < 100) return APP.toast('La Furia si carica facendo e subendo danni'); NET.act(13, 0, 0); };
  const steer = M => M.S.turn.p === M.me && M.S.turn.ph === 'play' && !M.S.over;
  function go(d) { const M = NET.match; if (d === moving) return; if (d && (!M || !steer(M))) return; moving = d; if (d) lastDir = d; if (M && M.me >= 0) NET.act(10, d, 0); }
  $('fire').onclick = fire;
  for (const [id, d] of [['ml', -1], ['mr', 1]]) { const b = $(id); b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} go(d); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => go(0); b.oncontextmenu = e => e.preventDefault(); }
  // Salto, congegni della mappa e oggetti da viaggio
  const reach15 = M => { const f = mine(M); return f && steer(M) ? SIM.reach(M.S, f) : -1; };
  function leap(on) { const M = NET.match, f = M && mine(M); if (!f || !steer(M)) return; if (f.fly > 0) return NET.act(17, on ? 1 : 0, 0); if (!on || f.air) return; if (f.ice || f.fuel < SIM.JUMP) return APP.toast(f.ice ? 'Ruote ghiacciate: niente salti' : 'Per saltare serve più benzina'); NET.act(16, moving, 0); }
  function gadget() { const M = NET.match, i = M ? reach15(M) : -1; if (i >= 0) { go(0); NET.act(15, i, 0); } }
  function kit(open) { const M = NET.match, f = M && mine(M), e = $('kit'); if (warp) { warp = null; return; } if (open === undefined) open = e.hidden; e.hidden = !open || !f; if (e.hidden) return; e.textContent = '';
    SIM.ITEM.forEach((it, i) => { const b = document.createElement('button'), d = document.createElement('span'), s = document.createElement('strong'); s.textContent = it.name + ' ×' + f.bag[i]; d.append(s, it.info); b.append(ART.tool(it.k, 44), d); b.disabled = !f.bag[i] || !!M.S.turn.item; b.onclick = () => { e.hidden = true; if (!steer(M)) return; if (i === 1) { warp = { x: f.x, y: f.y, on: false }; return; } if (i === 2) { let d = lastDir; if (!d) { d = 1; let m = 1e9; for (const o of M.S.forts) if (o !== f && !o.deadTick && Math.abs(o.x - f.x) < m) { m = Math.abs(o.x - f.x); d = o.x > f.x ? 1 : -1; } } NET.act(18, 2, d); } else NET.act(18, 0, 0); }; e.append(b); });
    if (M.S.turn.item) { const p = document.createElement('p'); p.textContent = 'Un oggetto a turno: ne riparli al prossimo.'; e.append(p); }
  }
  let lastDir = 0; $('bag').onclick = () => kit(); $('gad').onclick = gadget;
  { const b = $('mj'); b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} leap(true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { const M = NET.match, f = M && mine(M); if (f && f.fly > 0) leap(false); }; b.oncontextmenu = e => e.preventDefault(); }
  function place(p) { if (warp) { warp.x = V.x + (p.x - W / 2) / V.u; warp.y = V.y - (p.y - H / 2) / V.u; warp.on = true; } }
  function land() { // conferma il punto d'arrivo del teletrasporto
    const M = NET.match, f = M && mine(M), q = warp; if (!f || !steer(M)) { warp = null; return; } if (!q.on) return; if (!SIM.spot(M.S, f, q.x, q.y)) return APP.toast(Math.abs(q.x - f.x) > SIM.WARP ? 'Troppo lontano: scegli un punto più vicino' : 'Lì non ci stai: scegli un altro punto');
    warp = null; NET.act(18, 1, Math.round(q.x * 100) * 10000 + Math.round(Math.max(0, Math.min(40, q.y)) * 100));
  }
  let keys = false; // mira da tastiera: frecce per regolare, spazio per lanciare
  function nudge(da, dp) { keys = true; const M = NET.match; if (!M || !mine(M)) return; const a = aimOf(M, sel), it = at(M, sel); if (it && it.c.t === 'q') { a.x = Math.max(1, Math.min(M.S.W - 1, a.x + (da ? -da * flip() : dp) * .3)); return; } a.a = (a.a + da + 360) % 360; a.p = Math.max(10, Math.min(100, a.p + dp)); showAim(M); }
  const flip = () => { const M = NET.match; return M && mine(M) && aimOf(M, sel).a > 90 && aimOf(M, sel).a < 270 ? -1 : 1; };
  addEventListener('keydown', e => {
    if (game.hidden || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(), t = tray[+k - 1], M = NET.match; if (t && M) { sel = t.u; showAim(M); }
    if (k === 'escape') { drag = warp = null; $('kit').hidden = true; } else if (k === 'w') { if (!e.repeat) leap(true); } else if (k === 'e') gadget(); else if (k === 'q') kit(); else if (k === 'a') go(-1); else if (k === 'd') go(1); else if (k === 'arrowup') nudge(flip(), 0); else if (k === 'arrowdown') nudge(-flip(), 0); else if (k === 'arrowright') nudge(0, 1); else if (k === 'arrowleft') nudge(0, -1); else if (k === ' ' && !e.repeat) fire(); else if (k === 'f') $('rage').click(); else return; e.preventDefault();
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'a' || k === 'd') go(0); if (k === 'w') { const M = NET.match, f = M && mine(M); if (f && f.fly > 0) leap(false); } }); addEventListener('blur', () => go(0));
  // Fionda: premi ovunque, tira indietro, lascia e il colpo parte. Tornare al punto di partenza annulla.
  const FULL = () => Math.min(170, H * .4, W * .22);
  function pull(e) {
    const M = NET.match, a = M && at(M, sel); if (!a || !drag) return; const p = VIEW.pt(e), t = a.c.t; drag.px = p.x; drag.py = p.y; const dx = drag.x - p.x, dy = p.y - drag.y, l = Math.hypot(dx, dy), q = aimOf(M, sel); drag.far = Math.max(drag.far, l);
    if (t === 'q') { drag.live = p.y < H - 88 && (!drag.own || drag.far > 12); q.x = Math.max(1, Math.min(M.S.W - 1, V.x + (p.x - W / 2) / V.u)); return; }
    drag.live = l > FULL() * .14; if (!drag.live) return; info = null; q.a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; q.p = Math.max(12, Math.min(100, l / FULL() * 100));
    const k = Math.floor(q.p / 10); if (k !== drag.k) { drag.k = k; sound(140 + k * 28, 150 + k * 30, .05, .07); } // scricchiolio dell'elastico
    if (performance.now() - drag.sent > 350 && !SIM.spec(t).self) { drag.sent = performance.now(); NET.act(11, sel, SIM.packAim(...vec(q, t))); }
  }
  const under = (M, p) => { const x = V.x + (p.x - W / 2) / V.u, y = V.y - (p.y - H / 2) / V.u; for (const f of M.S.forts) if (!f.deadTick) { const k = SIM.hitCell(f, x, y); if (k >= 0) return { f, k, q: f.grid[k] }; } return null; };
  const near = (a, k) => a && a.k >= 0 && Math.abs(a.gx - k % COLS) + Math.abs(a.gy - Math.floor(k / COLS)) === 1;
  const canMove = (M, k) => { const f = mine(M), q = f && f.grid[k]; return !!q && myTurn(M) && !M.S.turn.free && !q.o && q.hp > 0 && near(at(M, sel), k); };
  let press = null;
  function touch(M, h) { // tocco senza trascinare: scegli chi c'è dentro, spostalo o guarda com'è messa la stanza
    if (!h) { info = null; return; } const old = info; info = { p: h.f.p, k: h.k, t: 3.2 }; if (h.f.p !== M.me) return;
    if (h.q.o && h.q.o.u >= 0) { sel = h.q.o.u; selAt = performance.now(); return; }
    if (canMove(M, h.k)) { if (old && old.p === M.me && old.k === h.k && old.move) { info = null; NET.act(14, sel, h.k); } else info.move = 1; }
  }
  cv.addEventListener('pointerdown', e => {
    $('says').hidden = true; if (rep) return cutFilm(); if (pinched(e, 'down')) return; const M = NET.match; if (!M) return; const p = VIEW.pt(e); $('kit').hidden = true; if (warp) { try { cv.setPointerCapture(e.pointerId); } catch {} place(p); return; } const f = mine(M), h = under(M, p); press = { x: p.x, y: p.y, h }; unhow(); if (h) { const me = press; holdT = setTimeout(() => { if (press !== me) return; const o = h.q.o; info = null; press.held = true; how(o ? (o.t === 'd' && h.f.p !== M.me ? 'K' : o.t) : h.q.t); }, 320); } if (!f) return; if (canTap(M)) { press = null; return tap(); }
    const own = !!h && h.f === f; if (own && h.q.o && h.q.o.u >= 0) sel = h.q.o.u;
    if (!myTurn(M)) return; const a = at(M, sel), sp = a && SIM.spec(a.c.t); if (!a || sp.self) return; if (a.c.cd > 0) return APP.toast(sp.name + ' torna tra ' + a.c.cd + (a.c.cd > 1 ? ' turni' : ' turno'));
    drag = { x: p.x, y: p.y, px: p.x, py: p.y, far: 0, own, live: false, k: 0, sent: 0, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch {} if (a.c.t === 'q') pull(e);
  });
  cv.addEventListener('pointermove', e => { if (pinched(e, 'move')) return; if (warp && (warp.on ? e.buttons || e.pointerType === 'mouse' : e.pointerType === 'mouse')) place(VIEW.pt(e)); if (press) { const p = VIEW.pt(e); if (Math.hypot(p.x - press.x, p.y - press.y) > 10) { press = null; unhow(); } } if (drag && e.pointerId === drag.id) pull(e); });
  cv.addEventListener('pointerup', e => { if (pinched(e, 'up')) return; if (warp) { place(VIEW.pt(e)); land(); return; } const M = NET.match, p = VIEW.pt(e), held = press && press.held; unhow(); if (held) { press = drag = null; return; } if (press && M && Math.hypot(p.x - press.x, p.y - press.y) < 10 && !(drag && drag.live)) touch(M, press.h); press = null; if (!drag || e.pointerId !== drag.id) return; pull(e); const go = drag.live; drag = null; if (go) fire(); });
  cv.addEventListener('pointercancel', e => { pinched(e, 'up'); unhow(); drag = press = null; });

  // ---- telecamera
  function camera(M, dt, snap) {
    const S = M.S, live = S.forts.filter(f => !f.deadTick), fs = live.length ? live : S.forts; let x0, x1, y0, y1; const T = S.turn;
    if (S.shots.length || (T.ph !== 'play' && T.ph !== 'intro' && focus)) {
      const p = S.shots.length ? { x: S.shots.reduce((a, s) => a + s.x, 0) / S.shots.length, y: Math.max(...S.shots.map(s => s.y)) } : focus, g = SIM.H(S, p.x), w = S.n > 2 ? 26 : 22, edge = S.shots.some(s => s.x < 7 || s.x > S.W - 7 || s.wr && s.age < 330 && (s.x < 14 || s.x > S.W - 14));
      x0 = edge ? 0 : p.x - w / 2; x1 = edge ? S.W : p.x + w / 2; y0 = Math.min(g, S.water + 1) - 1.5; y1 = Math.max(g + 9, Math.min(p.y + 2.5, 24)); // vicino al bordo si vede tutto il campo, così il rientro si segue
      for (const f of fs) if (f.x > x0 - 2 && f.x < x1 + 2) y1 = Math.max(y1, f.y + top(f) + 1.8);

    } else if (warp) { const f = S.forts[T.p]; x0 = Math.max(0, f.x - SIM.WARP - 2); x1 = Math.min(S.W, f.x + SIM.WARP + 2); y0 = 0; y1 = Math.max(12, ...S.plat.map(P => P.y + 8.5), f.y + 9);
    } else if (T.ph === 'play' && T.t > S.len - 42 && !drag && !zoom && !rep && !S.forts[T.p].deadTick && !calm.matches) { // a inizio turno si guarda da vicino chi gioca
      const f = S.forts[T.p]; x0 = f.x - 7; x1 = f.x + 7; y0 = f.y - 1.2; y1 = f.y + top(f) + 2.2;
    } else { const bx = S.crates.map(q => q.x); x0 = Math.min(...fs.map(f => f.x), ...bx.map(x => x + 3)) - 5.4; x1 = Math.max(...fs.map(f => f.x), ...bx.map(x => x - 3)) + 5.4; y0 = Math.min(...fs.map(f => f.y)) - 1.4; y1 = Math.max(...fs.map(f => f.y + top(f) + (f.fly > 0 ? 3.5 : 0))) + 2.2; for (const P of S.plat) if (P.x < x1 && P.x + P.hp.length > x0) y1 = Math.max(y1, (P.hi || P.y) + 1.6); if (S.map === 2) y0 = Math.min(y0, 1.2); if (S.map === 1) y0 = Math.min(y0, 2.4); }
    const high = Math.max(0, Math.min(1, (y1 - y0 - 13) / 5)); // con i castelli a piani diversi si usa anche lo spazio dietro ai pulsanti
    const side = 0, pt = 58 - high * 8, pb = Math.min(96, H * .2) * (1 - high * .25), u = Math.min((W - side) / (x1 - x0), (H - pt - pb) / (y1 - y0), 72), k = snap ? 1 : 1 - Math.exp(-dt * (zoom ? 16 : 3.6)); let cx = (x0 + x1) / 2; const hw = W / u / 2; if (hw * 2 < S.W + 6) cx = Math.max(hw - 3, Math.min(S.W + 3 - hw, cx)); cx = Math.max(cx, x1 - (W / 2 - side) / u);
    // terreno appoggiato sopra i pulsanti
    let cy = y0 + (H / 2 - pb) / u, z = u; autoU = u; if (zoom && !canZoom()) zoom = null;
    if (zoom) { z = u * zoom.k; const rx = W / 2 / u - W / 2 / z, ry = H / 2 / u - H / 2 / z; cx = zoom.x = Math.max(cx - rx, Math.min(cx + rx, zoom.x)); cy = zoom.y = Math.max(cy - ry, Math.min(cy + ry, zoom.y)); }
    V.u += (z - V.u) * k; V.x += (cx - V.x) * k; V.y += (cy - V.y) * k;
  }

  // ---- disegno
  function guest(M, f, r, gx, gy, k) { // chi abita la stanza
    const S = M.S, q = r.o, id = f.p + '.' + q.u, hot = f.p === M.me && q.u === sel && q.u >= 0, pulled = drag && drag.live && hot && q.t !== 'q'; c.save(); c.translate(((gx + .5) * Z - SIM.HALF) * f.dir, -((gy + .5) * Z + SIM.BASE) + .1);
    const mv = spots[id]; if (mv) { const e = mv.t * mv.t; c.translate(mv.dx * Z * f.dir * e, -mv.dy * Z * e - Math.sin(mv.t * Math.PI) * .5); }
    if (pulled) { const m = aimOf(M, sel), z = m.p / 100 * .62, w = m.a * Math.PI / 180; c.translate(-Math.cos(w) * z + (m.p > 96 ? (Math.random() - .5) * .06 : 0), Math.sin(w) * z); }
    const lunge = pops[id] || 0; if (lunge > .55) c.translate(f.dir * (lunge - .55) * .9, -(lunge - .55) * .5); if (r.hp <= 0) c.translate((Math.random() - .5) * .03, 0);
    if (f.dir < 0 && !(q.t === 'd' && f.p === M.me)) c.scale(-1, 1); const z = q.t === 'K' || q.t === 'd' ? .92 : .98; c.scale(z, z);
    const o = { team: f.p, k, hp: q.hp / q.max, time: time + k * .7, mark: q.t === 'd' && f.p === M.me }, scared = S.shots.some(s => s.p !== f.p && Math.abs(s.x - f.x) < 9) || f.air || f.fall.length || r.burn > 0 || r.hp <= 0;
    o.mood = q.ice > 0 ? 'ice' : pulled ? 'angry' : scared || q.hit > 0 ? 'scared' : joy[f.p] > 0 ? 'happy' : 'ok'; o.blink = (time * .9 + k * .37) % 3.1 < .13; o.sq = calm.matches ? 0 : pulled ? aimOf(M, sel).p / 100 * .22 : Math.sin(time * 3 + k) * .025 + (pops[id] || 0) * .3 * Math.sin((pops[id] || 0) * 9) + (joy[f.p] > 0 ? Math.abs(Math.sin(time * 11 + k)) * -.09 : 0);
    if (q.t === 'b') { let a = 30; if (hot) a = aimOf(M, sel).a; else if (f.aim && f.aim.u === q.u) a = Math.atan2(f.aim.vy, f.aim.vx) * 180 / Math.PI; if (f.dir < 0) a = 180 - a; o.aim = -a * Math.PI / 180; }
    ART.piece(c, q.t, o); if (q.hit > 0) { c.globalAlpha = q.hit / 9; c.fillStyle = '#ff4d3d'; c.beginPath(); c.arc(0, 0, .5, 0, 7); c.fill(); c.globalAlpha = 1; } c.restore();
  }
  function chamber(M, f, r, gx, gy, k) { // fondo, abitante, muro davanti
    const box = fn => { c.save(); c.translate(((gx + .5) * Z - SIM.HALF) * f.dir, -((gy + .5) * Z + SIM.BASE)); c.scale(Z, Z); fn(); c.restore(); }, o = { ruin: r.hp <= 0, flat: r.flat, hp: r.hp / r.max, team: f.p, empty: !r.o, time }, id = r.o && f.p + '.' + r.o.u, out = r.o && (spots[id] || (pops[id] || 0) > .5 || (drag && drag.live && f.p === M.me && r.o.u === sel));
    box(() => ART.room(c, r.t, k, o)); if (r.o && !out) guest(M, f, r, gx, gy, k);
    box(() => { ART.wall(c, r.t, k, o); if (r.hit > 0) { c.globalAlpha = r.hit / 9; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-.5, -.5, 1, 1, .06); c.fill(); c.globalAlpha = 1; }
      if (r.burn > 0) for (let i = 0; i < 4; i++) { const w = Math.sin(time * 20 + k + i * 2) * .06, x = i % 2 ? .22 : -.2, z = i > 1 ? .55 : 1; c.fillStyle = i > 1 ? '#ffe14a' : '#ff5a1f'; c.beginPath(); c.moveTo(x - .2 * z, .5); c.quadraticCurveTo(x - .24 * z, .1, x + w, .5 - .8 * z); c.quadraticCurveTo(x + .26 * z, .15, x + .2 * z, .5); c.fill(); } });
    lives.push({ f, r, gx, gy }); return out ? () => guest(M, f, r, gx, gy, k) : null;
  }
  // ---- barrette: fissa e minuscola per chi abita la stanza, sul muro solo per un paio di secondi dopo un colpo
  let lives = [], walls = new WeakMap();
  const life = (M, f, o) => o.t === 'd' && f.p !== M.me ? f.hp / f.max : o.hp / o.max; // la Botte finta degli altri imita quella vera
  function bars(M) {
    const h = Math.max(.055, 2.2 / (V.u * Z)); for (const { f, r, gx, gy } of lives) {
      let w = walls.get(r); if (!w) walls.set(r, w = { hp: r.hp, t: 0 }); if (Math.abs(r.hp - w.hp) > .5) { w.t = time + 2.2; w.hp = r.hp; } const a = Math.min(1, (w.t - time) * 2.5); if (!r.o && !(a > 0 && r.hp > 0)) continue;
      c.save(); c.translate(((gx + .5) * Z - SIM.HALF) * f.dir, -((gy + .5) * Z + SIM.BASE)); c.scale(Z, Z); if (a > 0 && r.hp > 0) ART.bar(c, 0, -.4, .74, h * 1.25, r.hp / r.max, a); if (r.o) ART.bar(c, 0, .42, .46, h, Math.max(0, life(M, f, r.o))); c.restore();
    }
  }
  function fort(M, f, fr) {
    const S = M.S, x = f.x + (f.vx + f.dv) * fr, y = f.y + (f.air ? f.vy * fr : f.dv * fr * f.s / f.c + f.ride * fr); c.save(); c.translate(X(x), Y(y)); c.scale(V.u, V.u); c.transform(f.c, -f.s, f.s, f.c, 0, 0);
    if (f.fly > 0) { c.save(); ART.balloon(c, f.p, top(f), time); c.restore(); }
    c.save(); c.translate(-3.3 * f.dir, -.95); if (f.dir < 0) c.scale(-1, 1); c.translate(-.1, 0); ART.flag(c, f.p, time); c.restore();
    lives = []; const G = f.grid, solid = (x, y) => x >= 0 && x < COLS && y >= 0 && y < SIM.ROWS && !!G[y * COLS + x], late = [];
    G.forEach((q, k) => { // merli sui tetti piatti, punta sulle torrette
      const x = k % COLS, y = Math.floor(k / COLS); if (!q || solid(x, y + 1) || q.hp <= 0) return; c.save(); c.translate(((x + .5) * Z - SIM.HALF) * f.dir, -((y + 1) * Z + SIM.BASE)); c.scale(Z, Z);
      if (!solid(x - 1, y) && !solid(x + 1, y) && y > 1) ART.roof(c, f.p, time); else if (q.t !== 'e') ART.merlon(c, q.t, 0, 0); c.restore();
    });
    G.forEach((q, k) => { if (q) late.push(chamber(M, f, q, k % COLS, Math.floor(k / COLS), k)); });
    for (const q of f.fall) late.push(chamber(M, f, q.c, q.gx, Math.max(0, q.y - q.v * fr / Z), q.gx));
    ART.cart(c, f.p, (f.turn || 0) / .44, f.ice > 0);
    if (f.p === M.me) { // stanza scelta e stanze libere in cui può spostarsi
      const a = SIM.find(f, sel), box = (gx, gy, d) => { c.beginPath(); c.roundRect((gx * Z - SIM.HALF) * f.dir - (f.dir < 0 ? Z : 0) - d, -((gy + 1) * Z + SIM.BASE) - d, Z + 2 * d, Z + 2 * d, .16); };
      if (a && myTurn(M)) { box(a.gx, a.gy, .05); c.strokeStyle = '#ffe14a'; c.lineWidth = .16; c.stroke(); for (let k = 0; k < G.length; k++) if (canMove(M, k)) { box(k % COLS, Math.floor(k / COLS), -.12); c.strokeStyle = '#fff'; c.globalAlpha = .55 + Math.sin(time * 4) * .25; c.lineWidth = .09; c.setLineDash([.28, .2]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } }
    }
    for (const g of late) if (g) g(); bars(M);
    if (f.shield > 0) { c.fillStyle = 'rgba(255,111,145,.28)'; c.strokeStyle = '#fff'; c.lineWidth = .14; c.beginPath(); c.arc(0, -3, 5.5 + Math.sin(time * 4) * .08, 0, 7); c.fill(); c.stroke(); c.lineWidth = .3; c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(0, -3, 4.9, 3.6, 4.4); c.stroke(); }
    c.restore();
    tags.push({ p: f.p, x: X(x), y: Y(y + top(f) + .7) });
  }
  function card(M) { // com'è messa la stanza toccata
    const f = M.S.forts[info.p], r = f && !f.deadTick && f.grid[info.k]; if (!r) { info = null; return; } const o = r.o, pc = (a, b) => Math.max(1, Math.ceil(a / b * 100)) + '%', who = o ? (o.t === 'd' && f.p !== M.me ? SIM.spec('K') : SIM.spec(o.t)).name : '';
    const L = [r.hp > 0 ? SIM.MAT[r.t].name + ' ' + pc(r.hp, r.max) : 'Muro sfondato', o ? who + ' ' + pc(life(M, f, o), 1) : 'Libera']; if (info.move) L.push('Tocca ancora: ' + SIM.spec(at(M, sel).c.t).name + ' va qui');
    const a = SIM.cellPos(f, info.k % COLS, Math.floor(info.k / COLS)); c.font = "800 15px Nunito,sans-serif"; const w = Math.max(...L.map(t => c.measureText(t).width)) + 24, h = L.length * 20 + 12, x = Math.max(6, Math.min(W - w - 6, X(a.x) - w / 2)), up = Y(a.y) - V.u * .9 - h, y = up < 62 ? Y(a.y) + V.u * .9 : up; info.box = { x: x - 4, y: y - 4, w: w + 8, h: h + 8 };
    c.beginPath(); c.roundRect(x, y, w, h, 12); c.fillStyle = '#fffaf0'; c.fill(); c.strokeStyle = ART.INK; c.lineWidth = 3; c.stroke(); c.textAlign = 'center'; L.forEach((t, i) => { c.fillStyle = i === 2 ? '#e0322a' : ART.INK; c.fillText(t, x + w / 2, y + 22 + i * 20); });
  }
  // ---- scritte: ognuna cerca un posto libero, così non si coprono tra loro né finiscono sotto i riquadri
  let tags = [], taken = [], page = [], pageAt = -1, tagDy = {}, bigS = '';
  const wide = (s, z) => { c.font = `400 ${z}px 'Lilita One',Nunito,sans-serif`; return c.measureText(s).width + z * .35; };
  function claim(s, x, y, z, dy, up) { // spostamento verticale libero più vicino, o null se non c'è posto
    const w = wide(s, z), h = z * 1.2 + (up || 0), cx = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)), st = Math.max(5, z * .4), lo = h + 2, hi = H - 92;
    const free = d => { const b = y + d + z * .25, t = b - h; return b >= lo && b <= hi && !taken.some(q => cx - w / 2 < q.x + q.w && cx + w / 2 > q.x && t < q.y + q.h && b > q.y); };
    for (let i = 0; i < 26; i++) for (const d of i ? [dy - i * st, dy + i * st] : [dy]) if (free(d)) { taken.push({ x: cx - w / 2, y: y + d + z * .25 - h, w, h }); return { x: cx, d }; } return null;
  }
  function areas(M) { // cosa occupa già lo schermo: riquadri della pagina, titolo, scheda aperta, mira
    if (Math.abs(time - pageAt) > .1) { pageAt = time; page = []; const box = (e, dx = 0, dy = 0, mid) => { if (e && !e.hidden && e.offsetWidth) page.push({ x: e.offsetLeft + dx - (mid ? e.offsetWidth / 2 : 0) - 4, y: e.offsetTop + dy - 3, w: e.offsetWidth + 8, h: e.offsetHeight + 6 }); }, h = $('hud'); for (const e of h.children) if (e.className !== 'sp') box(e, h.offsetLeft, h.offsetTop); if (!game.classList.contains('idle') || game.classList.contains('tapnow')) box($('tip')); box($('gad')); const t = $('toast'); if (t.parentNode === game) box(t, 0, 0, true); }
    taken = page.slice(); if (bigS) { const z = Math.max(28, Math.min(64, W * .05)), w = wide(bigS, z) + 14; taken.push({ x: W / 2 - w / 2, y: 58, w, h: z + 12 }); }
    if (info && info.box) taken.push(info.box);
  }
  function signs(M) { // nomi dei castelli e segnalino del turno
    const S = M.S, nm = names(M);
    for (const i in bub) { const b = bub[i], f = S.forts[i]; if (!f || (b.t -= 1 / 60) <= 0) { delete bub[i]; continue; } const s = b.s, x = X(f.x), y = Math.max(120, Math.min(H - 130, Y(f.y + top(f) + 1.2) - 34)), q = claim('  ' + s + '  ', x, y, 19, 0, 10); if (!q) continue;
      const w = wide(s, 19) + 18, by = y + q.d, tx = Math.max(q.x - w / 2 + 16, Math.min(q.x + w / 2 - 16, x)), pop = Math.min(1, (3 - b.t) * 7 + .4); c.save(); c.translate(q.x, by - 8); c.scale(pop, pop); c.translate(-q.x, -(by - 8)); c.lineJoin = 'round';
      c.beginPath(); c.roundRect(q.x - w / 2, by - 24, w, 32, 14); c.moveTo(tx - 8, by + 7); c.lineTo(tx, by + 19); c.lineTo(tx + 8, by + 7); c.strokeStyle = ART.INK; c.lineWidth = 6; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.fillStyle = ART.INK; c.textAlign = 'center'; c.font = "400 19px 'Lilita One',Nunito,sans-serif"; c.fillText(s, q.x, by - 1); c.restore(); }
    for (const g of tags.sort((a, b) => (b.p === S.turn.p) - (a.p === S.turn.p) || a.p - b.p)) {
      if (g.x < -30 || g.x > W + 30) continue; const s = nm[g.p] + (g.p === M.me ? ' (tu)' : ''), on = S.turn.p === g.p && !S.over && S.turn.ph === 'play', q = claim(s, g.x, g.y, 15, 0, on ? 26 : 0); if (!q) continue; const o = tagDy[g.p], d = tagDy[g.p] = o === undefined || Math.abs(q.d) > Math.abs(o) ? q.d : o + (q.d - o) * .4, y = g.y + d;
      if (on) { const b = calm.matches ? 0 : Math.abs(Math.sin(time * 4)) * 6, z = 10; c.fillStyle = ART.TEAM[g.p]; c.strokeStyle = ART.INK; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(q.x - z, y - 30 - b); c.lineTo(q.x + z, y - 30 - b); c.lineTo(q.x, y - 16 - b); c.closePath(); c.fill(); c.stroke(); }
      label(s, q.x, y, 15, '#fff');
    }
  }
  function bubbles() { for (const t of texts) { const z = Math.max(16, V.u * .8) * t.z, x = X(t.x), y = Y(t.y + 1.8 * (1 - t.t)); if (x < -40 || x > W + 40) continue; const q = claim(t.s, x, y, z, t.dy); if (!q) continue; t.dy = q.d; label(t.s, q.x, y + q.d, z * Math.min(1, (1 - t.t) * 9 + .3), t.col); } }
  function label(s, x, y, z, col) { c.font = `400 ${z}px 'Lilita One',Nunito,sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = z * .32; c.strokeStyle = ART.INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
  function scenery(S) { // alberi e cespugli dietro i castelli, spariscono dove il terreno è saltato
    for (let i = 0; i < S.W / 3.4; i++) { const x = i * 3.4 + (i * i * 7 % 10) * .2, h = SIM.H(S, x), h0 = base0[Math.round(x / SIM.CELL)]; if (h < S.water + .2 || Math.abs(h - h0) > .3) continue; c.save(); c.translate(X(x), Y(h)); c.scale(V.u, V.u); ART.plant(c, theme, (i * 5 + S.rs0) % 4, Math.sin(time * 1.4 + i) * .03 + S.wind * .02); c.restore(); }
  }
  let base0 = [];
  function decks(S, fr) { // piattaforme e congegni, dietro ai castelli
    const at = (x, y, fn) => { c.save(); c.translate(X(x), Y(y)); c.scale(V.u, V.u); fn(); c.restore(); };
    for (const P of S.plat) if (P.k === 'l') at(P.x, SIM.H(S, P.x + 3.5), () => ART.rails(c, P.hi - SIM.H(S, P.x + 3.5)));
    if (S.map === 3) for (const P of S.plat) if (P.k === 'b' && P.max > 90 - 6 && P.hp.length > 10) for (const i of [Math.floor(P.hp.length / 3), Math.ceil(P.hp.length * 2 / 3)]) if (P.hp[i] > 0) at(P.x + i, P.y, () => { c.fillStyle = '#8a4f2a'; c.strokeStyle = ART.INK; c.lineWidth = .1; c.beginPath(); c.roundRect(-.22, .3, .44, P.y - SIM.H(S, P.x + i), .06); c.fill(); c.stroke(); });
    for (const P of S.plat) at(P.x, P.y + P.v * fr, () => ART.deck(c, P, theme));
    S.gad.forEach((g, i) => { if (g.k === 's') at(g.x, g.y, () => ART.spring(c, boing[i] ? Math.abs(Math.sin(boing[i] * 12)) * boing[i] : Math.sin(time * 3 + i) * .06 + .06, g.tx - g.x)); if (g.k === 'w') at(g.x, g.y, () => ART.portal(c, g.col, time)); });
  }
  function edges(S) { // bordi del campo: i colpi escono di qui e rientrano dall'altra parte
    for (const [x, d] of [[X(0), -1], [X(S.W), 1]]) {
      const out = d < 0 ? x : W - x; if (out > 0) { c.fillStyle = 'rgba(42,20,48,.42)'; c.fillRect(d < 0 ? -30 : x, -30, out + 30, H + 60); } if (x < -30 || x > W + 30) continue;
      c.setLineDash([V.u * .5, V.u * .4]); c.lineDashOffset = -time * V.u * 1.2; c.lineCap = 'round'; for (const [w, col] of [[.32, ART.INK], [.16, '#ffe14a']]) { c.strokeStyle = col; c.lineWidth = V.u * w; c.beginPath(); c.moveTo(x, -20); c.lineTo(x, H + 20); c.stroke(); } c.setLineDash([]);
      for (let i = 0; i < 4; i++) { const y = H * (.22 + i * .16), z = V.u * .42, m = x + d * V.u * (.9 + Math.sin(time * 3 + i) * .15); c.fillStyle = '#ffe14a'; c.strokeStyle = ART.INK; c.lineWidth = Math.max(2, V.u * .1); c.lineJoin = 'round'; c.beginPath(); c.moveTo(m - d * z * .6, y - z); c.lineTo(m + d * z * .7, y); c.lineTo(m - d * z * .6, y + z); c.closePath(); c.stroke(); c.fill(); }
    }
  }
  function target(M) { // dove arriverebbe il castello col teletrasporto
    const S = M.S, f = mine(M); if (!f) return; const a = X(Math.max(0, f.x - SIM.WARP)), b = X(Math.min(S.W, f.x + SIM.WARP)); c.fillStyle = 'rgba(47,208,200,.2)'; c.fillRect(a, -20, b - a, H + 40); if (!warp.on) return;
    const q = SIM.spot(S, f, warp.x, warp.y), y = q ? q.y : warp.y; c.fillStyle = q ? 'rgba(180,236,92,.6)' : 'rgba(255,77,61,.5)'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.setLineDash([10, 8]); c.lineDashOffset = -time * 40; c.beginPath(); c.roundRect(X(warp.x - 3.5), Y(y + 7.9), V.u * 7, V.u * 7.9, V.u * .4); c.fill(); c.stroke(); c.setLineDash([]); label(q ? 'Arrivi qui' : 'Qui no', X(warp.x), Y(y + 4), 20, '#fff');
  }
  function ground(S) {
    const q = ART.THEME[theme], g = S.ground, n = g.length, C = SIM.CELL, a = Math.max(0, Math.floor((V.x - W / V.u / 2) / C) - 2), b = Math.min(n - 1, Math.ceil((V.x + W / V.u / 2) / C) + 2);
    const path = d => { c.beginPath(); if (a === 0) c.lineTo(-20, Y(g[0]) + d); for (let i = a; i <= b; i++) c.lineTo(X(i * C), Y(g[i]) + d); if (b === n - 1) c.lineTo(W + 20, Y(g[n - 1]) + d); };
    path(0); c.lineTo(W + 20, H + 20); c.lineTo(-20, H + 20); c.closePath(); const gd = c.createLinearGradient(0, H * .4, 0, H); gd.addColorStop(0, q.dirt); gd.addColorStop(1, q.d2); c.fillStyle = gd; c.fill(); c.save(); c.clip(); c.strokeStyle = q.d2; c.lineWidth = V.u * .5; for (const d of [2.1, 4]) { path(d * V.u); c.stroke(); }
    c.fillStyle = q.d2; for (let i = 0; i < 40; i++) { const x = (i * 7.31) % S.W, y = SIM.H(S, x) - 1.1 - (i * 1.7) % 4; c.beginPath(); c.ellipse(X(x), Y(y), V.u * .22, V.u * .14, i, 0, 7); c.fill(); } c.restore();
    c.lineJoin = c.lineCap = 'round'; path(V.u * .16); c.strokeStyle = ART.INK; c.lineWidth = V.u * .62; c.stroke(); path(V.u * .14); c.strokeStyle = q.grass; c.lineWidth = V.u * .44; c.stroke(); path(V.u * .02); c.strokeStyle = q.gl; c.lineWidth = V.u * .12; c.stroke();
    for (let i = 0; i < S.W / 1.7; i++) { const x = (i * 1.7 + i * i % 5 * .23), h = SIM.H(S, x); if (h < S.water) continue; const px = X(x), py = Y(h), z = V.u * (.2 + i % 3 * .07); c.strokeStyle = q.grass; c.lineWidth = V.u * .09; c.beginPath(); for (const d of [-.6, 0, .6]) { c.moveTo(px + d * z * .4, py); c.lineTo(px + d * z, py - z * 1.3); } c.stroke(); if (i % 4 === 1) { c.fillStyle = ['#ff6f91', '#fff', '#ffe14a'][i % 3]; c.beginPath(); c.arc(px, py - z * 1.5, V.u * .13, 0, 7); c.fill(); } }
  }
  function sea(S) { const q = ART.THEME[theme], y = Y(S.water); if (y > H) return; const w = (d, a) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 14; x += 14) c.lineTo(x, y + d + Math.sin(x * .025 + time * 2 + d) * V.u * .1); c.lineTo(W, H); c.closePath(); c.globalAlpha = a; c.fillStyle = q.sea; c.fill(); c.globalAlpha = 1; }; w(0, .55); w(V.u * .35, .5); c.strokeStyle = '#ffffffb0'; c.lineWidth = Math.max(2, V.u * .1); c.beginPath(); for (let x = 0; x <= W + 14; x += 14) c.lineTo(x, y + Math.sin(x * .025 + time * 2) * V.u * .1); c.stroke(); }
  const HUE = { b: '#ffb52b', p: '#fff', K: '#fff', g: '#c98be8', t: '#dfe9f2', f: '#ff5a1f', m: '#7fe0a4', a: '#ffd98a', n: '#ff6f91', h: '#c79a7c', x: '#ffe14a', y: '#ffc928', z: '#c9f1ff', u: '#ffe14a', q: '#fff', v: '#e0b080', A: '#ffb27a', B: '#ffe04a', C: '#ff8a1f' };
  function ribbons(S, dt) {
    for (const s of S.shots) { let r = tails.find(r => r.s && Math.abs(r.x - s.x) < 2.2 && Math.abs(r.y - s.y) < 2.2 && r.k === s.k && r.used !== time); if (!r) { r = { k: s.k, pw: s.pw, pts: [], s: 1 }; tails.push(r); } r.used = time; r.x = s.x; r.y = s.y; r.pts.push([s.x, s.y]); if (r.pts.length > 16) r.pts.shift(); }
    for (const r of tails) { if (r.used !== time) { r.pts.shift(); } const n = r.pts.length; c.lineCap = 'round'; for (let i = 1; i < n; i++) { c.globalAlpha = i / n * .75; c.strokeStyle = r.pw > 1.3 ? '#ff4d3d' : HUE[r.k] || '#fff'; c.lineWidth = V.u * (r.k === 'u' ? .22 : .5) * i / n; c.beginPath(); c.moveTo(X(r.pts[i - 1][0]), Y(r.pts[i - 1][1])); c.lineTo(X(r.pts[i][0]), Y(r.pts[i][1])); c.stroke(); } } c.globalAlpha = 1; tails = tails.filter(r => r.pts.length > 1 || r.used === time);
  }
  function shot(s, fr) {
    if (s.pw > 1.3 && !calm.matches) add({ k: 'smoke', x: s.x, y: s.y, vx: 0, vy: 1, r: .5, col: '#ff5a1f', t: .8 });
    const x = X(s.x + s.vx * fr), y = Y(s.y + s.vy * fr), a = Math.atan2(-s.vy, s.vx), z = V.u * (s.k === 'm' ? 1.25 : s.m === 1 || s.m === 'bee' ? .6 : .85); if (s.m === 'dig') return;
    c.save(); c.translate(x, y); c.lineJoin = 'round'; c.strokeStyle = ART.INK; c.lineWidth = Math.max(2, z * .12);
    if (s.m === 'bee') { c.scale(z * (s.vx < 0 ? -1 : 1), z); ART.piece(c, 'y', { team: s.p, time }); }
    else if (s.k === 't') { c.rotate(a); c.scale(z, z); c.lineWidth = .3; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(i * .17 - .8, Math.sin(i * 1.6 + time * 40) * .28); c.stroke(); c.strokeStyle = '#eef3f7'; c.lineWidth = .15; c.stroke(); }
    else if (s.k === 'a' || s.k === 'h' || s.k === 'z' || s.k === 'v' || s.k === 'B' || s.k === 'C') { c.rotate(time * 9 * Math.sign(s.vx)); c.scale(z, z); ART.piece(c, s.k, { team: s.p, time, mood: 'happy' }); }
    else if (s.k === 'u' || s.m === 'egg') { c.fillStyle = s.k === 'u' ? '#ffd23f' : '#fff'; c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, 0, V.u * (s.k === 'u' ? .2 : .36), V.u * (s.k === 'u' ? .28 : .48), 0, 0, 7); c.fill(); c.stroke(); }
    else { c.rotate(time * 8 * Math.sign(s.vx || 1)); const col = { b: '#4a4560', p: '#e9b872', K: '#e9b872', g: '#9a4fc0', f: '#ff7a1f', m: '#3fae6e', n: '#e33b52', x: '#ffe14a', y: '#d9912c', A: '#ff9a5c' }[s.k]; c.fillStyle = col; c.beginPath(); if (s.k === 'p' || s.k === 'K') c.roundRect(-z * .3, -z * .4, z * .6, z * .8, z * .12); else c.arc(0, 0, z * .45, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#ffffff90'; c.beginPath(); c.arc(-z * .15, -z * .15, z * .12, 0, 7); c.fill(); }
    c.restore(); if (!calm.matches && Math.random() < .3) add({ k: 'smoke', x: s.x, y: s.y, vx: 0, vy: .5, r: s.k === 'm' ? .35 : .2, col: s.k === 'f' ? '#ffb52b' : '#fff', t: .7 });
    if (y < 44) { c.fillStyle = ART.TEAM[s.p]; c.strokeStyle = ART.INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 56); c.lineTo(x - 10, 74); c.lineTo(x + 10, 74); c.closePath(); c.fill(); c.stroke(); }
  }
  function bomb(S, b) {
    const f = b.f >= 0 && !S.forts[b.f].deadTick ? S.forts[b.f] : null, p = f ? SIM.world(f, b.gx, b.gy) : { x: b.x, y: Math.max(b.y, SIM.H(S, b.x)) }, r = V.u * (.5 + Math.abs(Math.sin(time * 6)) * .1), x = X(p.x), y = Y(p.y); c.strokeStyle = ART.INK; c.lineWidth = V.u * .1; c.fillStyle = Math.sin(time * 12) > 0 ? '#ff4d3d' : '#ff9a5c'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); label(S.turn.n >= b.due ? '!' : '1', x, y + V.u * .28, V.u * .8, '#fff');
  }
  // La mira mostra solo l'inizio del volo: la lunghezza conta da dove il tiro esce dal castello, mai oltre un terzo dello spazio fino al nemico
  const reach = M => { const f = mine(M); let gap = 99; if (f) for (const o of M.S.forts) if (o !== f && !o.deadTick) gap = Math.min(gap, Math.abs(o.x - f.x) - 7); return Math.max(1.5, Math.min(4, gap * .33)); };
  const inside = (M, x, y) => { const f = mine(M); return !!f && Math.abs(x - f.x) < 3.7 && y < f.y + top(f) && y > f.y; };
  function along(M, path, x, y, max, gap, fn) { // punti a distanza regolare lungo la traiettoria
    let run = 0, next = gap, out = 0; for (const [px, py] of path) { const d = Math.hypot(px - x, py - y); if (d > 4) { x = px; y = py; continue; } while (d > 0 && run + d >= next) { const k = (next - run) / d, qx = x + (px - x) * k, qy = y + (py - y) * k; if (!inside(M, qx, qy)) out += gap; if (out > max) return; fn(qx, qy, out / max); next += gap; } run += d; x = px; y = py; }
  }
  function elastic(a, m) {
    const w = m.a * Math.PI / 180, x = X(a.x), y = Y(a.y), z = m.p / 100 * V.u * .62, bx = x - Math.cos(w) * z, by = y + Math.sin(w) * z, nx = Math.sin(w) * V.u * .55, ny = Math.cos(w) * V.u * .55; c.lineCap = 'round';
    for (const [l, col] of [[V.u * .24, ART.INK], [V.u * .12, m.p > 80 ? '#ff4d3d' : '#ffb800']]) { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(x + nx, y + ny); c.lineTo(bx + nx * .5, by + ny * .5); c.moveTo(x - nx, y - ny); c.lineTo(bx - nx * .5, by - ny * .5); c.stroke(); }
    // guida sotto il dito: quanto stai tirando
    const f = FULL(); c.globalAlpha = .5; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(drag.x, drag.y, f, 0, 7); c.stroke(); c.globalAlpha = 1; const l = Math.min(1, Math.hypot(drag.px - drag.x, drag.py - drag.y) / f), g = Math.atan2(drag.py - drag.y, drag.px - drag.x), hx = drag.x + Math.cos(g) * f * l, hy = drag.y + Math.sin(g) * f * l;
    for (const [q, col] of [[12, ART.INK], [6, m.p > 80 ? '#ff4d3d' : '#ffb800']]) { c.strokeStyle = col; c.lineWidth = q; c.beginPath(); c.moveTo(drag.x, drag.y); c.lineTo(hx, hy); c.stroke(); } c.fillStyle = '#fff'; c.strokeStyle = ART.INK; c.lineWidth = 4; c.beginPath(); c.arc(hx, hy, 15, 0, 7); c.fill(); c.stroke();
  }
  function foeAim(M) { // gli altri vedono dove stai mirando
    const T = M.S.turn, f = T.ph === 'play' && T.p !== M.me ? M.S.forts[T.p] : null; if (!f || !f.aim) return; const a = SIM.find(f, f.aim.u); if (!a) return; const l = Math.hypot(f.aim.vx, f.aim.vy) || 1;
    for (let i = 1; i < 6; i++) { c.globalAlpha = 1 - i * .14; c.fillStyle = ART.TEAM[f.p]; c.strokeStyle = ART.INK; c.lineWidth = 2; c.beginPath(); c.arc(X(a.x + f.aim.vx / l * i * .8), Y(a.y + f.aim.vy / l * i * .8), V.u * .16, 0, 7); c.fill(); c.stroke(); } c.globalAlpha = 1;
  }
  function draw(M, dt) {
    const S = M.S, fr = M.frac * SIM.DT; ART.sky(c, W, H, theme, time, (V.x - S.W / 2) / 10); c.save(); if (shake > .3 && !calm.matches) c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= Math.exp(-dt * 7); if (punch > .003 && !calm.matches) { c.translate(W / 2, H / 2); c.scale(1 + punch, 1 + punch); c.translate(-W / 2, -H / 2); } punch *= Math.exp(-dt * 6);
    for (const i in boing) if ((boing[i] -= dt * 1.4) <= 0) delete boing[i];
    tags = []; scenery(S); decks(S, fr); for (const f of S.forts) if (!f.deadTick) fort(M, f, fr); ground(S); for (const q of S.crates) { c.save(); c.translate(X(q.x), Y(q.y)); c.scale(V.u, V.u); ART.crate(c, q.t, q.land, time); c.restore(); } for (const b of S.stuck) bomb(S, b); sea(S);
    for (const f of S.forts) if (f.deadTick) { c.save(); c.translate(X(f.x), Y(SIM.surf(S, f.x, f.y).y) - V.u * .1); c.scale(V.u, V.u); ART.flag(c, f.p, 0); c.restore(); }
    edges(S); if (warp) target(M); ribbons(S, dt); for (const s of S.shots) shot(s, fr); if (S.shots.length) { const s = S.shots[0]; trail.push([s.x, s.y]); }
    for (const b of beams) { c.lineCap = 'round'; for (const [w, col] of [[.9, '#d6ff5a'], [.35, '#fff']]) { c.globalAlpha = Math.max(0, b.t); c.strokeStyle = col; c.lineWidth = V.u * w * b.t; c.beginPath(); c.moveTo(X(b.x), Y(b.y)); c.lineTo(X(b.x2), Y(b.y2)); c.stroke(); } c.globalAlpha = 1; b.t -= dt * 1.8; } beams = beams.filter(b => b.t > 0);
    for (const b of bolts) { c.lineJoin = 'miter'; for (const [w, col] of [[.7, '#ffe14a'], [.28, '#fff']]) { c.globalAlpha = Math.max(0, b.t); c.strokeStyle = col; c.lineWidth = V.u * w; c.beginPath(); b.z.forEach((d, i) => c.lineTo(X(b.x + (i === 8 ? 0 : d)), Y(b.y + (8 - i) * 2.4))); c.stroke(); } c.globalAlpha = b.t * .3; c.fillStyle = '#fff'; c.fillRect(-20, -20, W + 40, H + 40); c.globalAlpha = 1; b.t -= dt * 2.4; } bolts = bolts.filter(b => b.t > 0);
    parts = parts.filter(p => (p.t -= dt * (p.k === 'star' ? 2.8 : 1.3)) > 0);
    for (const p of parts) {
      const x = X(p.x), y = Y(p.y); if (p.k === 'star') { const r = p.r * V.u * (1.25 - p.t * .5); c.globalAlpha = Math.min(1, p.t * 2); for (const [z, col] of [[1, ART.INK], [.88, p.col], [.5, '#fff']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10 + p.r, q = r * z * (i % 2 ? .62 : 1); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } c.globalAlpha = 1; continue; }
      if (p.k === 'ring') { c.globalAlpha = p.t * .8; c.strokeStyle = p.col; c.lineWidth = Math.max(1, V.u * .35 * p.t); c.beginPath(); c.arc(x, y, p.r * V.u * (1.1 - p.t * .8), 0, 7); c.stroke(); c.globalAlpha = 1; continue; }
      if (p.k === 'ember') { p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.strokeStyle = p.col; c.lineWidth = V.u * p.r * p.t * 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * V.u * .05, y + p.vy * V.u * .05); c.stroke(); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'smoke') { p.vx *= .94; c.globalAlpha = Math.min(.85, p.t); c.fillStyle = p.col; c.beginPath(); c.arc(x, y, p.r * V.u * (1.7 - p.t * .7), 0, 7); c.fill(); c.globalAlpha = 1; continue; }
      if (p.k === 'plus') { c.globalAlpha = p.t; label('+', x, y, V.u * .9, p.col); c.globalAlpha = 1; continue; } p.vy -= 18 * dt;
      c.save(); c.translate(x, y); if (p.k === 'fly') { p.a += dt * 9; c.rotate(p.a); c.scale(V.u, V.u); ART.piece(c, p.c, { team: p.p, mood: 'scared', time, hp: .3 }); c.restore(); continue; }
      const g = SIM.H(S, p.x); if (p.y < g + .1) { p.y = g + .1; p.vy *= -.35; p.vx *= .6; } c.rotate(p.a + p.x * 2); c.globalAlpha = Math.min(1, p.t * 2.5); const z = p.r * V.u * 1.7; c.fillStyle = ART.INK; c.fillRect(-z * .65, -z * .65, z * 1.3, z * 1.3); c.fillStyle = p.col; c.fillRect(-z / 2, -z / 2, z, z); c.restore();
    }
    const T = S.turn, a = T.p === M.me && T.ph === 'play' ? at(M, sel) : null; foeAim(M);
    if (a && !SIM.spec(a.c.t).self) {
      if (ghost.length) { c.fillStyle = '#ffffff70'; along(M, ghost, ghost[0][0], ghost[0][1], reach(M) * 1.2, .6, (x, y) => { c.beginPath(); c.arc(X(x), Y(y), Math.max(1.5, V.u * .07), 0, 7); c.fill(); }); }
      const m = aimOf(M, sel), sp = SIM.spec(a.c.t), ok = a.c.cd <= 0; let v = vec(m, a.c.t), o = { x: a.x, y: a.y }; if (a.c.t === 'j') { const f = mine(M); o = { x: f.x, y: f.y + 1 }; v = [v[0] * .5, Math.max(3, v[1] * .5)]; }
      if (drag && drag.live && a.c.t !== 'q') elastic(a, m);
      if (a.c.t === 'q' && (drag || keys)) { const x = X(m.x), g = Y(SIM.surf(S, m.x, 30).y), z = V.u * 3.6; c.fillStyle = 'rgba(255,77,61,.28)'; c.fillRect(x - z, 0, z * 2, g); c.strokeStyle = '#fff'; c.lineWidth = 4; for (const r of [.5, 1.1]) { c.beginPath(); c.arc(x, g, V.u * r, 0, 7); c.stroke(); } }
      else if (a.c.t === 'l' && (drag ? drag.live : keys)) { const l = Math.hypot(v[0], v[1]); c.setLineDash([10, 8]); c.lineDashOffset = -time * 40; for (const [w, col] of [[8, ART.INK], [4, ok ? '#d6ff5a' : '#a59ab0']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X(a.x), Y(a.y)); let e = 0; while (e < 12 && inside(M, a.x + v[0] / l * e, a.y + v[1] / l * e)) e += .2; e += reach(M); c.lineTo(X(a.x + v[0] / l * e), Y(a.y + v[1] / l * e)); c.stroke(); } c.setLineDash([]); }
      else if (drag ? drag.live : keys) along(M, SIM.trace(a.c.t === 'j' ? { ...S, wind: 0, plat: [], gad: [] } : S, o.x, o.y, v[0], v[1], sp.v, 40, a.c.t, M.me), o.x, o.y, reach(M), .72, (x, y, k) => { const r = Math.max(2.2, V.u * .2 * (1.1 - k * .6)); c.fillStyle = ART.INK; c.beginPath(); c.arc(X(x), Y(y), r + 2, 0, 7); c.fill(); c.fillStyle = ok ? '#fff' : '#a59ab0'; c.beginPath(); c.arc(X(x), Y(y), r, 0, 7); c.fill(); });
    }
    if (flash > .02 && !calm.matches) { c.globalAlpha = Math.min(.55, flash); c.fillStyle = '#fff'; c.fillRect(-30, -30, W + 60, H + 60); c.globalAlpha = 1; } flash *= Math.exp(-dt * 6);
    texts = texts.filter(t => (t.t -= dt * .75) > 0); areas(M); if (a && a.c.t === 'q' && (drag || keys)) { const q = claim('Oca in arrivo', X(aimOf(M, sel).x), 84, 18, 0); if (q) label('Oca in arrivo', q.x, 84 + q.d, 18, '#fff'); } if (a && drag && a.c.t !== 'q' && (drag.live || drag.far > FULL() * .14)) { // forza e angolo, piccoli, dalla parte opposta al dito
      const m = aimOf(M, sel), r = m.a * Math.PI / 180, deg = m.a > 90 && m.a < 270 ? 180 - m.a : m.a > 180 ? m.a - 360 : m.a, s = drag.live ? Math.round(m.p) + '%  ' + Math.round(deg) + '°' : 'Lascia per annullare', x = drag.x + (drag.live ? Math.cos(r) * 44 : 0), y = drag.y - (drag.live ? Math.sin(r) * 26 : 0) + (drag.live && deg < 0 ? 22 : -8), q = claim(s, x, y, 17, 0); if (q) label(s, q.x, y + q.d, 17, '#fff');
    } signs(M); bubbles(); c.restore();
    if (info) { info.t -= dt; if (info.t <= 0) info = null; else card(M); }
    if (S.over && !calm.matches && Math.random() < .5) { const w = S.ranks.indexOf(0); add({ x: V.x + (Math.random() - .5) * W / V.u, y: V.y + H / V.u / 2, vx: 0, vy: -2, r: .16, col: ['#ff4d3d', '#ffe14a', '#59d64a', '#1f9df0'][Math.floor(Math.random() * 4)], t: 2, a: Math.random() * 7 }); if (w >= 0) joy[w] = 1; }
  }
  const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }; let clock, wind;
  function buildHud(M) {
    const el = $('hud'); el.textContent = ''; hud = []; const D = (t, k) => { const e = document.createElement(t); if (k) e.className = k; return e; };
    M.pl.forEach((_, k) => { const d = D('div', 'hp'), s = D('span'), v = D('b'), q = D('p'), w = D('div'), b = D('i'); b.style.background = ART.TEAM[k]; w.append(b); q.append(s, v); d.append(q, w); el.append(d); hud.push({ d, s, v, b }); });
    wind = D('div', 'chip'); clock = D('div', 'chip'); const q = D('button'); q.textContent = 'Esci'; q.onclick = () => APP.quit(); el.append(D('div', 'sp'), wind, clock, q);
  }
  let last = 0; const T0 = M => M.S.turn.p === M.me && M.S.turn.ph === 'play';
  function frame(now) {
    requestAnimationFrame(frame); const live = NET.match, dt = Math.min(.05, (now - last) / 1000); last = now; if (rep && (!live || live.key !== rep.key)) rep = null; if (!live || game.hidden) return; NET.advance(); time += dt;
    if (rep && roll(dt)) return cutFilm(); const M = rep ? rep.M : live;
    if (size !== VIEW.w + 'x' + VIEW.h || cv.width === 300) { const d = Math.min(2, devicePixelRatio || 1); size = VIEW.w + 'x' + VIEW.h; W = VIEW.w; H = VIEW.h; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); }
    let snap = false; const id = live.key + '.' + live.me; if (key !== id) { key = id; parts = []; texts = []; bolts = []; beams = []; tails = []; ghost = []; trail = []; focus = null; joy = {}; pops = {}; drag = null; moving = 0; pend = 0; endAt = 0; big = { s: '', t: 0 }; tagDy = {}; turnAt = 0; theme = M.S.rs0 % 3; info = null; unhow(); selAt = 0; spots = {}; missed = false; lastP = -1; base0 = M.S.g0; boing = {}; warp = null; lastDir = 0; zoom = pinch = null; bub = {}; fingers.clear(); if (M.S.rule && NET.local) setTimeout(() => { if (NET.match === M) APP.toast('Regola: ' + SIM.RULES[M.S.rule].name + '. ' + SIM.RULES[M.S.rule].info); }, 2700); $('kit').hidden = true; if (VIEW.rot) APP.toast('Gira il telefono di lato'); buildTray(M); buildHud(M); snap = true; pickBest(M); }
    for (const k in pops) pops[k] = Math.max(0, pops[k] - dt * 2); for (const k in joy) joy[k] -= dt; for (const k in spots) if ((spots[k].t -= dt * 2.6) <= 0) delete spots[k];
    if (rep && rep.cut) { rep.cut = false; snap = true; } game.classList.toggle('film', !!rep); game.classList.toggle('solo', NET.local); $('zout').hidden = !zoom; if (T0(M)) $('says').hidden = true;
    effects(M); camera(M, dt, snap); draw(M, dt); const S = M.S, T = S.turn, nm = names(M), me = myTurn(M);
    hud.forEach((h, k) => { const f = S.forts[k], v = Math.max(0, f.hp); put(h.s, nm[k]); put(h.v, Math.ceil(v / f.max * 100) + '%'); h.b.style.width = v / f.max * 100 + '%'; h.d.classList.toggle('out', !!f.deadTick); h.d.classList.toggle('now', T.p === k && !S.over); });
    put(wind, 'Vento ' + (S.wind < 0 ? '← ' : S.wind > 0 ? '→ ' : '') + Math.abs(S.wind).toFixed(1).replace('.', ',')); const sec = Math.ceil(T.t / SIM.TPS); put(clock, T.ph === 'play' ? String(sec) : '…'); clock.classList.toggle('hot', T.ph === 'play' && sec <= 8);
    game.classList.toggle('idle', !(T.p === M.me && T.ph === 'play') || M.me < 0); if (moving && !steer(M)) moving = 0; const can = steer(M); if (!can) { warp = null; $('kit').hidden = true; }
    { const i = reach15(M), g = i >= 0 ? S.gad[i] : null; $('gad').hidden = !g; if (g) { const n = SIM.near(S, S.forts[M.me], g); put($('gad'), g.k === 's' ? 'Usa la molla' : g.k === 'w' ? 'Entra nel portale' : n === 2 ? 'Chiama l’ascensore' : S.plat[g.p].to ? 'Scendi' : 'Sali con l’ascensore'); } const q = mine(M), k = q ? q.bag[0] + q.bag[1] + q.bag[2] : 0; put($('bagn'), String(k)); $('bag').classList.toggle('on', !!warp); $('mj').classList.toggle('off', !q || (!q.fly && (q.fuel < SIM.JUMP || q.ice > 0))); }
    const f = mine(M); $('fuel').firstChild.style.width = (f ? Math.max(0, f.fuel) / SIM.FUEL * 100 : 0) + '%'; let cur = null;
    for (const t of tray) { const a = at(M, t.u); t.b.classList.toggle('dead', !a); t.b.classList.toggle('sel', t.u === sel); const used = a && a.c.cd > 0; t.s.hidden = !used; if (used) put(t.s, String(a.c.cd)); if (t.u === sel) cur = t; }
    const ct = canTap(M), sh = ct ? S.shots.find(s => s.o === M.me && !s.tap && !s.m) : null; game.classList.toggle('tapnow', ct); $('rage').hidden = !f; if (f) { $('rage').firstChild.style.height = f.rage + '%'; $('rage').classList.toggle('full', f.rage >= 100); $('rage').classList.toggle('armed', !!T.rage && T.p === M.me); }
    if (warp) { put($('tip'), 'Tocca dove vuoi arrivare e lascia. Tocca lo zaino per annullare'); }
    else if (f && f.fly > 0 && can) { put($('tip'), 'Tieni ▲ per salire, usa le frecce per spostarti: ' + Math.ceil(f.fly / SIM.TPS)); }
    else if (ct) { put($('tip'), 'Tocca per ' + SIM.TAP[sh.k]); put($('fire'), 'Ora!'); }
    else if (cur && f) { const sp = SIM.spec(cur.t), q = cur.t === 'q', fresh = now - turnAt < 5000; put($('tip'), drag ? (q && !drag.live && drag.far > 12 ? 'Lascia per annullare' : '') : now - selAt < 5000 ? sp.name + ': ' + sp.info : !fresh ? '' : sp.self ? sp.name + ': ' + sp.info : T.n <= S.n ? (q ? 'Tocca il punto da bombardare e lascia' : 'Tira indietro col dito e lascia per lanciare') : T.n <= S.n * 2 ? 'Tieni premuto un personaggio per vedere come funziona' : T.n <= S.n * 3 && !SIM.spec(cur.t).free ? 'Puoi tirare anche verso l’esterno: il colpo rientra dall’altro lato' : ''); put($('fire'), 'Usa!'); game.classList.toggle('self', !!sp.self); if (!at(M, sel)) pickBest(M); }
    big.t -= dt; let b = big.t > 0 ? big.s : ''; if (rep) b = 'Il colpo decisivo'; else if (NET.seeking) b = 'Mi ricollego agli altri…'; else if (NET.lost && !NET.host) b = 'Chi ospita non risponde: tra poco si continua'; else if (M.quiet) b = 'Recupero la partita…'; else if (S.over) { const w = S.ranks.indexOf(0); b = S.tie ? 'Pareggio!' : w === M.me ? 'Hai vinto!' : 'Vince ' + nm[w] + '!'; } else if (T.ph === 'intro') b = S.rule && S.tick > 40 ? SIM.RULES[S.rule].name : SIM.MAPS[S.map].name; if (rep && rep.hold <= 0) b = ''; if (drag || !$('toast').hidden) b = ''; put($('big'), b); bigS = b; if (rep) put($('tip'), 'Tocca per saltare il replay'); $('tip').hidden = !$('tip').textContent; game.classList.toggle('aiming', !!(drag && drag.live));
    if (S.over && !rep) { endAt = endAt || now; if (now - endAt > 2300 && !M.shown) { M.shown = 1; if (film(M)) return; } if (now - endAt > 4200) { endAt = 0; APP.finished(M.key); } }
  }
  requestAnimationFrame(frame);
  return { mute(v) { if (v !== undefined) { muted = v; store.set('mute', v); } return muted; }, X, Y, V, aims: () => aims };
})();

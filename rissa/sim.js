// Rissa Robot, il motore: robot visti di lato su un'isola sospesa, tutto dal vivo a 60 tick al secondo. Solo + - * / e radici, niente caso del browser: uguale su ogni telefono (vedi CONTRATTO.md).
// Formule dei voli, lanci e tempi vengono da Super Bash Folds (https://github.com/Swarek/Super_Bash_Folds), riscritti per 4 robot, pezzi staccabili e gioco in rete. La sua licenza è in fondo al file.
// Ogni colpo alza la percentuale: più è alta, più si vola. Si perde una vita solo uscendo dai confini (BOX). I pezzi sono quelli dell'officina di Robot Wars (RSIM.PART).
// Regola di casa: si deve capire cosa succede. I colpi forti si vedono arrivare, dopo un colpo preso c'è un attimo di protezione (safe), i comandi sono Salto, Colpo, Arma, Scudo e la super mossa.
const SSIM_SRC = () => {
  const { sqrt, min, max, abs, floor, ceil, round } = Math, TPS = 60, DT = 1 / 60, W = 28, F0 = 6, F1 = 22, DEEP = 3.2, BOX = { x0: -4.5, x1: 32.5, y0: -8, y1: 17 }, TIME = 14400, LIVES = 3, HANG = -2.05, KEYS = { L: 1, R: 2, U: 4, D: 8, A: 16, B: 32, S: 64, X: 128, J: 256 };
  // basi: passo, spinta, attrito, salto, salti in aria, peso (più pesa, meno vola)
  const BASE = { w: { sp: 10, ac: 85, fr: 60, jp: 17.6, air: 1, wt: 94 }, c: { sp: 7.6, ac: 80, fr: 90, jp: 16.8, air: 1, wt: 110 }, r: { sp: 8.4, ac: 95, fr: 90, jp: 18, air: 2, wt: 94 }, h: { sp: 9.4, ac: 62, fr: 28, jp: 18.2, air: 1, wt: 91 }, g: { sp: 8.8, ac: 100, fr: 90, jp: 19, air: 1, wt: 92 } };
  const LIMB = { w: 1, c: 1, r: 1, h: 1, g: 1, M: 48, S: 44, R: 44, P: 40, D: 70, L: 40, G: 40, T: 38, F: 40, B: 42, A: 42, z: 38, o: 40, m: 38, j: 38, q: 38, E: 64, V: 40, H: 56, I: 40 }, REGROW = 480;
  // Mosse, cinque in tutto. a quando colpisce, v quanto resta attiva, e quanto ci mette a finire, d percentuale, (x, y) dove manda, b spinta di base, g quanto cresce con la percentuale, r raggio, (ox, oy) dove arriva
  // f normale, F caricata tenendo premuto, u in su, d in giù a terra e s in giù in aria (schiacciata), a in aria
  const MOVE = {
    f: { a: 8, v: 4, e: 15, d: 11, x: .788, y: .616, b: 34, g: .6, r: .72, ox: 1.45, oy: .15 }, F: { a: 8, v: 5, e: 26, d: 16, x: .766, y: .643, b: 36, g: .74, r: .95, ox: 1.8, oy: .15 },
    u: { a: 7, v: 6, e: 16, d: 10, x: .07, y: .997, b: 40, g: .64, r: .9, ox: .2, oy: 1.6 }, d: { a: 8, v: 5, e: 16, d: 10, x: .45, y: .893, b: 34, g: .56, r: .72, ox: 1.35, oy: -.75, two: 1 },
    a: { a: 7, v: 8, e: 16, d: 12, x: .743, y: .669, b: 36, g: .62, r: .95, ox: 1.15, oy: .1 }, s: { a: 11, v: 7, e: 20, d: 14, x: .15, y: -.99, b: 34, g: .66, r: .9, ox: 0, oy: -1.35 }
  }, FULL = 45, WARN = 10, MORE = .4; // carica piena, carica minima (prima di partire il colpo forte si vede sempre) e quanto male in più fa la carica piena
  // armi da mischia: p potenza, s velocità, r portata, rip quanto rovina i pezzi. '.' = braccio vuoto o perso: resta il pugno
  const WPN = { M: { p: 1.05, s: .85, r: 1.12, rip: 1.5 }, S: { p: 1.02, s: 1.06, r: 1.04, rip: 2.4 }, R: { p: 1.06, s: .98, r: 1.05, rip: 1 }, D: { p: .84, s: 1.02, r: 1, rip: 1 }, '.': { p: .8, s: 1.12, r: .9, rip: .7 } };
  // armi a distanza: a quando parte (fino a lì si vede arrivare), z quando si può fare altro, cd ricarica. Alzano la percentuale ma spingono poco: a buttare fuori ci pensa il Colpo caricato
  const ACT = { L: { a: 24, z: 38, cd: 78, d: 14, b: 32, g: .52 }, T: { a: 13, z: 26, cd: 66, d: 10, b: 30, g: .52 }, B: { a: 12, z: 24, cd: 92 }, A: { a: 10, z: 20, cd: 50 }, G: { a: 11, z: 34, cd: 46 }, F: { a: 12, z: 30, cd: 48, d: 15, b: 30, g: .52 }, P: { a: 9, z: 26, cd: 36, r: 1.3 } };
  // lanci della pinza: percentuale, direzione, spinta di base e crescita
  const THROW = { f: [11, .819, .574, 40, .58], b: [12, -.819, .574, 42, .6], u: [11, .139, .99, 42, .58], d: [11, .375, .927, 34, .48] };
  const RULES = [{ name: 'Nessuna', info: '' }, { name: 'Supercarica', info: 'La super mossa si carica tre volte più in fretta.' }, { name: 'Gravità bassa', info: 'Salti lunghissimi e voli lenti.' }, { name: 'Colpi di frusta', info: 'Ogni colpo spinge molto più lontano.' }, { name: 'Piovono casse', info: 'Riparazioni e potenza a ripetizione.' }];
  const MAPS = [{ name: 'L’Isola', info: 'Un’isola sospesa con tre piattaforme. Fuori si cade: aggrappati al bordo.' }];
  const rnd = S => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return (S.rs >>> 8) / 16777216; }, ev = (S, e) => { S.ev.push(e); }, len = (x, y) => sqrt(x * x + y * y), foe = (S, a, b) => a.team !== b.team;
  const has = (f, t) => f.mods.includes(t), head = (f, t) => f.t[5] === t && f.hp[5] > 0, ok = (f, i) => f.t[i] !== '.' && f.hp[i] > 0;
  // Chi fa cosa: Colpo è il braccio con l'arma da mischia (o un pugno), Arma è l'altro braccio. Due armi a distanza si alternano da sole
  const roles = t => { const a = !!WPN[t[2]] && t[2] !== '.', b = !!WPN[t[3]] && t[3] !== '.'; return a && b ? t[2] === 'D' && t[3] !== 'D' ? [3, 2, 0] : [2, 3, 0] : a ? [2, 3, 0] : b ? [3, 2, 0] : t[2] === '.' ? [2, 3, 0] : t[3] === '.' ? [3, 2, 0] : [2, 2, 3]; };

  // ---- robot e partita
  function fresh(S, p, x, y, old) {
    const s = S.su[p], c = RSIM.check(s), mods = s.slice(6), t = [...s.slice(0, 6)], hp = t.map(q => q === '.' ? 0 : LIMB[q] ? LIMB[q] * (mods.includes('Z') ? 1.5 : 1) : 1), B = BASE[t[0]], load = min(1, c.w / c.load), [ca, aa, ab] = roles(t);
    return { p, team: S.mode === 't' ? p % 2 : p, s, t, mods, hp, max: hp.slice(), rg: [0, 0, 0, 0, 0, 0], ca, aa, ab, pc: 0, lives: old ? old.lives : LIVES, x, y, vx: 0, vy: 0, face: x < W / 2 ? 1 : -1, on: y ? -1 : 0, air: B.air, ad: 1, gt: 0, jb: 0, jh: 0, drop: 0, dn: 0, inp: old ? old.inp : 0, pr: 0, stun: 0, tum: 0, dizzy: 0, inv: 0, safe: 0, lag: 0, dash: 0, dk: 0, dx: 0, dy: 0, dcd: 0, xb: 0, ll: 0, lx: 0, ly: 0, di: 0, rush: 0, sh: 100, bub: 0, gd: 0, sb: 0, led: 0, lt: 0, lc: 0, lg: 0, clb: 0, halo: 0, act: null, cd: [0, 0, 0, 0], bf: [0, 0, 0], grab: -1, gl: 0, held: -1, boost: 0, sup: old ? old.sup : 0, by: -1, bt: 0, dead: 0, back: 0, px: x, py: y,
      sp: B.sp * (1.1 - .22 * load) * (t[1] === 'l' ? 1.07 : 1) * (mods.includes('N') ? 1.13 : 1), jp: B.jp * (1.04 - .07 * load), wt: B.wt + 14 * min(1, c.w / 105) - 8 + (t[1] === 'k' ? 5 : 0) + (mods.includes('J') ? 14 : 0) + (t[2] === 'D' || t[3] === 'D' ? 6 : 0), gain: (mods.includes('Y') ? 1.35 : 1) * (t[1] === 'e' ? 1.2 : 1), quick: mods.includes('X') ? .75 : 1 };
  }
  const SPOT = n => n === 2 ? [9, 19] : [7.4, 20.6, 11.6, 16.4];
  function create(su, seed, map = 0, rule = 0, mode = 'd') {
    const n = su.length, S = { tick: 0, W, n, map, rule, mode, rs: (seed >>> 0) || 1, su: su.slice(), rob: [], shots: [], mines: [], loot: [], plat: [{ x0: 7.3, x1: 11.3, y: 3.6 }, { x0: 16.7, x1: 20.7, y: 3.6 }, { x0: 12, x1: 16, y: 6.9 }], order: [], id: 1, ev: [], sud: 0, slow: 0, crate: rule === 4 ? 200 : 900, over: 0, ranks: null, tie: false, st: su.map(() => ({ d: 0, b: 0, k: '', s: 0, h: 0, r: 0, o: 0, w: 0 })), turn: { p: -1, ph: 'intro', n: 1, t: 200 } };
    const L = SPOT(n), off = floor(rnd(S) * n); S.rob = su.map((_, p) => fresh(S, p, L[mode === 't' ? p : (p + off) % n], 0)); return S;
  }
  // Copia svelta: la previsione ne fa una a ogni fotogramma
  const copy = S => ({ ...S, ev: [], rob: S.rob.map(f => ({ ...f, t: f.t.slice(), hp: f.hp.slice(), max: f.max.slice(), rg: f.rg.slice(), cd: f.cd.slice(), bf: f.bf.slice(), act: f.act && { ...f.act } })), shots: S.shots.map(s => ({ ...s })), mines: S.mines.map(s => ({ ...s })), loot: S.loot.map(s => ({ ...s })), plat: S.plat.slice(), order: S.order.slice(), st: S.st.map(s => ({ ...s })), turn: { ...S.turn } });

  // ---- colpi e voli
  function free(S, f) { if (f.grab >= 0) { const o = S.rob[f.grab]; if (o) o.held = -1; f.grab = -1; } if (f.held >= 0) { const o = S.rob[f.held]; if (o) o.grab = -1; f.held = -1; } }
  function gain(S, f, v) { if (f.sup >= 100 || f.act && f.act.w === '!') return; f.sup = min(100, f.sup + v * f.gain * (S.rule === 1 ? 3 : 1)); if (f.sup >= 100) ev(S, { e: 'ready', p: f.p, x: f.x, y: f.y }); } // la super mossa si carica colpendo, e un po' anche prendendole
  function off(S, o, i, by) { // un pezzo si stacca e vola via: dopo REGROW tick torna da solo, come con la vita nuova
    o.hp[i] = 0; o.rg[i] = REGROW; if (o.act && o.act.i === i && o.act.w !== '!') o.act = null; if (by >= 0 && by !== o.p) S.st[by].r++; ev(S, { e: 'off', p: o.p, i, t: o.t[i], x: o.x, y: o.y + 1.4 });
  }
  function kill(S, o, how) {
    const by = o.bt && o.by >= 0 && foe(S, S.rob[o.by], o) ? o.by : -1; free(S, o); o.dead = S.tick || 1; o.act = null; o.bub = o.led = 0; o.lives--; o.back = 90; S.slow = 36; if (by >= 0) S.st[by].o++; ev(S, { e: 'dead', p: o.p, by, how, x: max(BOX.x0, min(BOX.x1, o.x)), y: max(BOX.y0, min(BOX.y1, o.y)), n: o.lives }); if (o.lives <= 0) S.order.push(o.p);
  }
  // Formula dei voli di Super Bash Folds (la classica dei giochi di questo tipo): dipende da percentuale, danno e peso
  // La percentuale pesa poco fino a 80 e molto dopo: con poca si resta sull'isola, con tanta (arancione e rossa) si vola via
  const heat = v => v * .6 + max(0, v - 80) * 1.25;
  const kick = (S, o, d, b, g) => (heat(o.pc) * (.1 + d / 20) * 280 / (o.wt + 100) + 18) * g * (S.rule === 3 ? 1.35 : 1) + b, SPEED = .125, SLOW = 11.5; // unità al secondo per punto di spinta, e quanto rallenta il volo
  const still = o => { o.lx = o.ly = 0; o.di = 0; };
  function crack(S, o) { o.bub = o.gd = 0; o.sh = 50; o.act = null; o.stun = 60; o.dizzy = 1; o.tum = 0; o.vy = 7; o.vx = 0; still(o); o.on = -1; ev(S, { e: 'crack', p: o.p, x: o.x, y: o.y + 1.3 }); }
  // Il braccio con lo scudo para da davanti: finché resta alzato (premuto) e mentre dà la botta
  const wall = (o, sx) => { const a = o.act; return !!a && a.w === 'D' && !!a.m && a.m !== 's' && (sx - o.x) * o.face > -.2 && (!a.go || a.q < 14) && ok(o, a.i); };
  // Un colpo: d percentuale, b e g spinta nella direzione (dx, dy), (sx, sy) da dove arriva; push = spintarella che non interrompe. Torna 0 niente, 1 preso, 2 parato
  function hit(S, o, d, by, w, dx, dy, b, g, sx, sy, q = {}) {
    if (o.dead || S.turn.ph !== 'play' || (o.inv > 0 || o.halo || o.safe > 0) && !q.sure) return 0; const f = by >= 0 ? S.rob[by] : null; if (f && (f === o || !foe(S, f, o))) return 0;
    if ((o.bub || wall(o, sx)) && !q.pierce) { // parato: non alza la percentuale, consuma lo scudo e sbilancia chi ha colpito da vicino
      o.sh -= (d * 1.25 + 1.5) * (q.heavy || 1) * (o.bub && (ok(o, 2) && o.t[2] === 'D' || ok(o, 3) && o.t[3] === 'D') ? .6 : 1); if (!q.many) { o.vx += (o.x < sx ? -1 : 1) * min(4, 1 + d * .15); o.lag = 4; if (q.near && f) { f.lag = 5; f.act = null; f.ll = 18; f.vx = (f.x < o.x ? -1 : 1) * 7; } } ev(S, { e: 'block', p: o.p, by, x: o.x, y: o.y + 1.3, s: sx < o.x ? -1 : 1, many: q.many ? 1 : 0 }); if (o.sh <= 0) crack(S, o); return 2; }
    d *= 1.2 * (o.t[1] === 'k' ? .9 : 1) * (head(o, 'E') ? .9 : 1) * (f && f.boost ? 1.3 : 1); let i = sy > o.y + 2.5 ? 5 : (sx - o.x) * o.face < -.3 ? 4 : rnd(S) < .5 ? 2 : 3; if (!ok(o, i)) i = [2, 3, 4, 5].find(j => ok(o, j)) || 0; if (i) { o.hp[i] -= d * .62 * (q.rip || 1); if (o.hp[i] <= 0) off(S, o, i, by); }
    o.pc = min(999, o.pc + d); let v = 0; o.led = o.clb = 0; o.bub = 0; if (o.dizzy) { o.dizzy = 0; o.stun = 0; }
    if (q.push) { o.vx += dx * q.push; if (o.on < 0) o.vy += dy * q.push; } else {
      const kb = kick(S, o, d, b, g); v = kb * SPEED; o.lx = dx * v; o.ly = dy * v; o.vx = o.vy = 0; if (o.on >= 0 && o.ly < 0) o.ly *= -.7; if (o.ly > 1.5 || o.on < 0) o.on = -1; o.air = max(o.air, 1); o.ad = 1; o.di = 1; o.tum = kb >= 80 ? 1 : 0; o.stun = max(9, min(38, floor(kb * .23))); o.safe = o.stun + 22; o.act = null; o.dash = 0; if (o.grab >= 0) free(S, o); } // safe: finché vola e un attimo dopo nessuno può ricolpirlo
    if (!q.many) { const n = floor(min(11, 4 + d * .36)); o.lag = n; if (f && q.near) f.lag = n; } // un attimo di fermo immagine: si sente il colpo
    if (f) { const a = S.st[by]; a.d += d; if (d > a.b) { a.b = d; a.k = w; } if (!q.many) a.h++; o.by = by; o.bt = 420; if (!q.free) gain(S, f, d * .5); } gain(S, o, d * .16);
    ev(S, { e: 'dmg', p: o.p, by, d, w, x: o.x, y: o.y + 1.4, dx, dy, v, many: q.many ? 1 : 0 }); return 1;
  }
  function boom(S, x, y, r, d, b, g, by, w, free = 0) { // un'esplosione non fa male a chi l'ha lanciata
    ev(S, { e: 'boom', x, y, r, w }); for (const o of S.rob) { if (o.dead || o.p === by) continue; const dx = o.x - x, dy = o.y + 1.2 - y, l = len(dx, dy); if (l > r + .7) continue; const q = 1 - .3 * min(1, l / (r + .7)), n = l || 1, ux = dx / n * .85, uy = dy / n * .5 + .68, m = len(ux, uy); hit(S, o, d * q, by, w, ux / m, uy / m, b * q, g * q, x, y, { rip: 1.15, free }); }
    for (const m of S.mines) if (m.t > 12 && len(m.x - x, m.y - y) < r) m.boom = 1;
  }

  // ---- mira: verso il nemico più comodo nella direzione della levetta. Levetta ferma = il più vicino, anche alle spalle
  function aim(S, f, range) {
    const b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), sy = (b & 4 ? 1 : 0) - (b & 8 && f.on < 0 ? 1 : 0), still = !sx && !sy, l = len(sx, sy) || 1, dx = still ? f.face : sx / l, dy = still ? 0 : sy / l, wide = still ? -1 : head(f, 'V') ? .1 : head(f, 'I') ? .25 : .4; let best = 1e9, ax = dx, ay = dy;
    for (const o of S.rob) { if (o.dead || !foe(S, f, o)) continue; const ox = o.x - f.x, oy = o.y - f.y, d = len(ox, oy) || 1, k = (ox * dx + oy * dy) / d; if (d > range * 1.15 || k < wide) continue; const v = d * (2.2 - k); if (v < best) { best = v; ax = ox / d; ay = oy / d; } }
    if (abs(ax) > .15) f.face = ax > 0 ? 1 : -1; return [ax, ay];
  }
  const far = f => head(f, 'I') ? 1.2 : 1, near = f => f.t[0] === 'g' ? 1.12 : 1, unit = (x, y) => { const l = len(x, y) || 1; return [x / l, y / l]; };
  const shot = (S, f, k, ax, ay, v, o) => { S.shots.push({ id: S.id++, k, p: f.p, x: f.x + ax * 1.1, y: f.y + 1.45 + ay * 1.1, vx: ax * v, vy: ay * v, life: 60, wait: 0, ...o }); };
  const touch = (o, x, y, r) => { const dx = max(0, abs(o.x - x) - .85), dy = y < o.y ? o.y - y : y > o.y + 2.9 ? y - o.y - 2.9 : 0; return dx * dx + dy * dy < r * r; };
  const mark = (S, f, range, a) => { let b = 1e9, o = null; for (const q of S.rob) { if (q.dead || !foe(S, f, q)) continue; const dx = q.x - f.x, dy = q.y - f.y, l = len(dx, dy) || 1; if (l < range && (dx * a.ax + dy * a.ay) / l > .6 && l < b) { b = l; o = q; } } return o ? [o.x + o.vx * .25, o.y + .8] : [f.x + (abs(a.ax) > .2 ? a.ax : f.face * .5) * 7, max(0, f.y)]; };
  const fr = (n, W) => max(1, round(n / W.s)), fist = (f, i) => ok(f, i) ? f.t[i] : '.';
  function swing(S, f, a, M, W) { // la mossa colpisce lungo il braccio, dal corpo alla punta: ogni nemico una volta sola
    const k = 1 + MORE * a.c / FULL, dm = M.d * W.p * k * near(f), r = M.r * W.r, y = f.y + 1.3 + M.oy, L = []; for (const s of M.two ? [1, -1] : [1]) for (const z of M.ox || M.oy > 1 ? [1, .45] : [1]) L.push([f.x + f.face * s * M.ox * W.r * z, f.y + 1.3 + M.oy * z, r]);
    for (const o of S.rob) { if (o === f || o.dead || !foe(S, f, o) || a.got & 1 << o.p || !L.some(t => touch(o, ...t))) continue; a.got |= 1 << o.p;
      const b = o.act; if (b && b.m && b.go && o.on >= 0 && f.on >= 0 && !o.stun && (f.x - o.x) * o.face > 0) { const N = MOVE[b.m], V = WPN[b.w], A = fr(N.a, V); if (b.q >= A - 3 && b.q < A + N.v) { const e = N.d * V.p * (1 + MORE * b.c / FULL), m = max(dm, e), z = min(16, ceil((m + 10) * .5)); ev(S, { e: 'clank', x: (f.x + o.x) / 2, y }); for (const [u, i, j] of [[f, dm, e], [o, e, dm]]) if (i - j <= 9) { u.act = null; u.ll = z; u.lag = 4; u.vx = -u.face * 6; } if (f.act !== a) return; } } // due armi che si incrociano: rimbalzano, a meno che una sia molto più forte
      const s = M.two ? o.x < f.x ? -1 : 1 : f.face, up = a.w === 'R' && M.y > 0; hit(S, o, dm, f.p, a.w, up ? .2 * s : M.x * s, up ? .98 : M.y, M.b * W.p, M.g * W.p, f.x, f.y + 1.3, { near: 1, rip: W.rip, heavy: a.w === 'R' ? 1.7 : a.m === 'F' ? 1.25 : 1 }); }
  }
  function melee(S, f, i, w, bit) { // sceglie la mossa dalla levetta. Ferma = verso il nemico più vicino
    const b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), gr = f.on >= 0; let d = 3.8, o = null; for (const q of S.rob) if (!q.dead && foe(S, f, q) && abs(q.y - f.y) < 3 && abs(q.x - f.x) < d && (!sx || (q.x - f.x) * sx > 0)) { d = abs(q.x - f.x); o = q; } if (sx) f.face = sx; else if (o && d > .2) f.face = o.x < f.x ? -1 : 1;
    const m = b & 4 ? 'u' : b & 8 ? gr ? 'd' : 's' : gr ? 'f' : 'a'; f.act = { i, w, m, k: bit, q: 0, c: 0, go: m === 'f' ? 0 : 1, got: 0, ax: f.face, ay: 0, d: o ? d : 0 }; S.st[f.p].s++; if (m !== 'f') ev(S, { e: 'use', p: f.p, w, i, m, c: 0 });
  }
  // ---- bracci: ciò che è già partito va avanti da solo
  function acting(S, f) {
    const a = f.act, w = a.w, Q = ACT[w]; a.q++; if (w === '!') return great(S, f, a);
    if (a.m) { // tocco = colpo svelto; tenendo premuto a terra si carica, e chi carica si vede da lontano
      const W = WPN[w], held = f.inp & a.k; let M = MOVE[a.m], A = fr(M.a, W);
      if (!a.go) { if (a.c) { a.c = min(FULL, a.c + 1); const b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0); if (sx) f.face = sx; if (a.c < WARN || held && a.q < (w === 'D' ? 150 : 96)) return; } else if (held) { if (a.q >= 10) { a.m = 'F'; a.c = 1; ev(S, { e: 'load', p: f.p, x: f.x, y: f.y }); } return; } a.go = 1; a.q = a.c ? max(0, A - 8) : min(a.q, max(0, A - 3)); ev(S, { e: 'use', p: f.p, w, i: a.i, m: a.m, c: a.c / FULL }); }
      if (a.q === A - 2 && f.on >= 0 && a.d > 1.7 && a.m !== 'u') f.vx = f.face * min(11, (a.d - 1.3) * 7); // un passo avanti da solo se il nemico è appena fuori portata
      if (a.q >= A && a.q < A + M.v) swing(S, f, a, M, W); if (f.act === a && a.q >= A + M.v + fr(M.e, W)) f.act = null; return; }
    if (a.q < Q.a - (w === 'L' ? 9 : 3)) [a.ax, a.ay] = aim(S, f, REACH[w]); // poi la mira è ferma: si fa in tempo a spostarsi
    if (w === 'P') { if (a.q >= Q.a && a.q < Q.a + 6 && f.grab < 0) { const x = f.x + a.ax * 1.6, y = f.y + 1.35 + a.ay * 1.3; for (const o of S.rob) if (o !== f && !o.dead && foe(S, f, o) && o.held < 0 && o.inv <= 0 && o.safe <= 0 && !o.halo && !o.led && touch(o, x, y, Q.r)) { free(S, o); const bub = o.bub; o.act = null; o.bub = o.gd = o.dash = o.dizzy = o.stun = o.tum = 0; still(o); f.grab = o.p; o.held = f.p; f.gl = 0; f.act = null; f.cd[a.i] = Q.cd * f.quick; o.by = f.p; o.bt = 420; ev(S, { e: 'grab', p: f.p, o: o.p, bub }); return; } } }
    else if (w === 'F') { if (a.q >= Q.a && a.q < Q.a + 14) { if (a.q === Q.a) ev(S, { e: 'burn', p: f.p }); for (const o of S.rob) if (o !== f && !o.dead && !(a.got & 1 << o.p) && [1.3, 2.4, 3.4].some((z, n) => a.q >= Q.a + n * 3 && touch(o, f.x + a.ax * z * far(f), f.y + 1.4 + a.ay * z * far(f), .75))) { a.got |= 1 << o.p; hit(S, o, Q.d, f.p, w, ...unit(a.ax * .8, .5), Q.b, Q.g, f.x, f.y + 1.4); } } }
    else if (w === 'G') { const n = (a.q - Q.a) / 6; if (n >= 0 && n < 4 && n === floor(n)) { shot(S, f, 'G', a.ax, a.ay, 27, { life: floor(34 * far(f)), l: n === 3 ? 1 : 0 }); ev(S, { e: 'gun', p: f.p, x: f.x + a.ax * 1.3, y: f.y + 1.45 + a.ay * 1.3 }); } } // quattro colpi, l'ultimo spinge
    else if (a.q === Q.a) {
      if (w === 'L') { // raggio: il primo nemico sulla linea, l'isola lo ferma
        const x0 = f.x + a.ax, y0 = f.y + 1.45 + a.ay; let best = 22 * far(f), who = null; if (a.ay < 0 && y0 > 0) { const l = -y0 / a.ay, x = x0 + a.ax * l; if (x > F0 && x < F1) best = min(best, l); }
        for (const o of S.rob) { if (o === f || o.dead || !foe(S, f, o)) continue; for (const h of [.6, 1.4, 2.2]) { const ox = o.x - x0, oy = o.y + h - y0, l = ox * a.ax + oy * a.ay, m = abs(ox * a.ay - oy * a.ax); if (l > -.4 && l < best && m < .66) { best = max(0, l - .5); who = o; } } }
        ev(S, { e: 'beam', p: f.p, x: x0, y: y0, x2: x0 + a.ax * best, y2: y0 + a.ay * best }); f.vx -= a.ax * 3; if (who) hit(S, who, Q.d, f.p, w, ...unit(a.ax * .92, a.ay * .7 + .42), Q.b, Q.g, x0, y0, { rip: 1.2 });
      } else if (w === 'T') { // scarica: il più vicino, poi salta su un altro
        let o = null, b = 5.6 * far(f); for (const q of S.rob) { const l = len(q.x - f.x, q.y - f.y); if (!q.dead && foe(S, f, q) && l < b && q.inv <= 0 && q.safe <= 0 && !q.halo) { b = l; o = q; } } const x0 = f.x + f.face * 1.1, y0 = f.y + 1.5;
        if (!o) ev(S, { e: 'zap', x: x0, y: y0, x2: x0 + a.ax * 3, y2: y0 + a.ay * 3 }); else { const go = (q, x, y, k) => { ev(S, { e: 'zap', x, y, x2: q.x, y2: q.y + 1.4 }); hit(S, q, Q.d * k, f.p, w, q.x < x ? -.75 : .75, .66, Q.b, Q.g, x, y); }; go(o, x0, y0, 1); let p = null; b = 4.6; for (const q of S.rob) { const l = len(q.x - o.x, q.y - o.y); if (q !== o && !q.dead && foe(S, f, q) && l < b) { b = l; p = q; } } if (p) go(p, o.x, o.y + 1.4, .7); }
      } else if (w === 'B') { const o = mark(S, f, 11, a), dx = o[0] - f.x, dy = o[1] - f.y - 1.4, t = .5 + abs(dx) * .025, g = 32; shot(S, f, 'B', a.ax * .6, .8, 0, { vx: dx / t, vy: (dy + g / 2 * t * t) / t, life: 80 }); ev(S, { e: 'pop', p: f.p, w }); }
      else if (w === 'A') { shot(S, f, 'A', a.ax, a.ay, 31, { life: floor(23 * far(f)) }); ev(S, { e: 'pop', p: f.p, w }); }
    }
    if (a.q >= Q.z) { f.cd[a.i] = floor(Q.cd * f.quick); f.act = null; }
  }
  const REACH = { L: 20, G: 14, T: 6, F: 4.6, B: 11, A: 13, P: 3 };
  // ---- super mossa: la decidono le spalle. Prima un attimo di carica che vedono tutti, poi parte. Senza spalle è un raggio
  function great(S, f, a) {
    const q = a.q, t = a.t, end = n => { if (q >= n) { f.act = null; f.ll = 6; } }; if (q < 28) { f.vx = f.vy = 0; still(f); f.inv = max(f.inv, 3); const b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0); if (sx) f.face = sx; return; }
    if (t === 'z') { if ((q - 28) % 6 === 0 && q < 58) { shot(S, f, 'z', f.face * (q % 12 < 6 ? .4 : -.2), .9, 11, { life: 140, y: f.y + 2.4, free: 1 }); ev(S, { e: 'pop', p: f.p, w: 'z' }); } end(62); }
    else if (t === 'o') { if (q === 28) { const L = S.rob.filter(o => !o.dead && !o.halo && foe(S, f, o)); for (let i = 0; i < 5; i++) { const o = L.length ? L[i % L.length] : null, k = (i - (i % (L.length || 1))) / (L.length || 1), x = max(F0 + .6, min(F1 - .6, (o ? o.x : f.x) + (k % 2 ? 1 : -1) * ceil(k / 2) * 2.7)); S.shots.push({ id: S.id++, k: 'o', p: f.p, x, y: 16, vx: 0, vy: -15, life: 200, wait: i * 11, tx: x, ty: under(S, x), free: 1, sky: 1 }); } } end(48); }
    else if (t === 'm') { if (q === 28) for (let i = -2; i < 3; i++) S.mines.push({ id: S.id++, p: f.p, x: f.x, y: f.y + 1.2, vx: i * 3.4, vy: 10 - abs(i), on: 0, t: 0, boom: 0 }); end(44); }
    else if (t === 'j') { // carica a razzo: verso la levetta, travolge tutti
      if (q === 28) { const b = f.inp, x = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), y = (b & 4 ? 1 : 0) - (b & 8 && f.on < 0 ? 1 : 0), u = x || y ? unit(x, y) : [f.face, 0]; a.ax = u[0]; a.ay = u[1]; if (x) f.face = x; }
      f.inv = max(f.inv, 3); f.vx = a.ax * 25; f.vy = a.ay * 23 + .7; if (a.ay > 0) f.on = -1; still(f); for (const o of S.rob) if (!o.dead && !(a.got & 1 << o.p) && touch(o, f.x + a.ax * .8, f.y + 1.4 + a.ay, 1.25)) { a.got |= 1 << o.p; hit(S, o, 19, f.p, 'j', ...unit(a.ax * .85 + f.face * .15, a.ay * .6 + .5), 46, .78, f.x, f.y + 1.4, { near: 1, free: 1, sure: o.safe > 0 && o.inv <= 0 && !o.halo ? 1 : 0 }); } if (q >= 58) { f.vx *= .3; f.vy *= .3; f.air = BASE[f.t[0]].air; f.ad = 1; } end(58); }
    else if (t === 'q') { if (q === 30) { f.pc = max(0, f.pc - 25); mend(f); ev(S, { e: 'wave', p: f.p, x: f.x, y: f.y + 1.3, r: 4.2 }); for (const o of S.rob) if (o !== f && !o.dead && len(o.x - f.x, o.y - f.y) < 4.6) hit(S, o, 12, f.p, 'q', o.x < f.x ? -.8 : .8, .6, 44, .66, f.x, f.y + 1.3, { free: 1 }); } end(46); }
    else { f.inv = max(f.inv, 3); f.vx = f.vy = 0; if (q >= 34 && q < 66 && q % 8 === 0 || q === 68) for (const o of S.rob) if (!o.dead && foe(S, f, o) && (o.x - f.x) * f.face > -.6 && abs(o.x - f.x) < 12.5 && abs(o.y - f.y) < 2.4) hit(S, o, q === 68 ? 11 : 2.5, f.p, '!', f.face * .85, .53, q === 68 ? 44 : 20, q === 68 ? .78 : 0, f.x, f.y + 1.3, { sure: !o.inv && !o.halo ? 1 : 0, many: q === 68 ? 0 : 1, free: 1 }); end(80); }
  }
  const mend = f => { for (const k of [2, 3, 4, 5]) if (f.t[k] !== '.') { f.hp[k] = f.max[k]; f.rg[k] = 0; } }, under = (S, x) => { let y = 0; for (const p of S.plat) if (x > p.x0 && x < p.x1) y = max(y, p.y); return y; };

  function arms(S, f, press) { // pulsanti: 16 Colpo, 32 Arma, 64 super mossa
    for (const i of [2, 3]) if (f.cd[i] > 0) f.cd[i]--; for (let i = 0; i < 3; i++) if (press & 16 << i) f.bf[i] = 9; else if (f.bf[i] > 0) f.bf[i]--;
    if (f.stun || f.held >= 0 || f.dash || f.led || f.clb || f.ll || S.turn.ph !== 'play') return;
    if (f.grab >= 0) { if (++f.gl >= 24 || f.gl > 9 && press & 304) launch(S, f); return; } if (f.act) return;
    if (f.bf[2] && f.sup >= 100) { f.sup = 0; f.bf[2] = 0; f.act = { i: 4, w: '!', t: ok(f, 4) ? f.t[4] : '.', q: 0, c: 0, go: 0, got: 0, ax: f.face, ay: 0 }; S.st[f.p].s++; ev(S, { e: 'sup', p: f.p, t: f.act.t, x: f.x, y: f.y + 1.4, f: f.face }); return; }
    if (f.bf[0]) { f.bf[0] = 0; const w = fist(f, f.ca); return melee(S, f, f.ca, WPN[w] ? w : '.', 16); }
    if (!f.bf[1] && !(f.inp & 32)) return; const L = f.ab ? [f.aa, f.ab].filter(i => ok(f, i)) : [f.aa], i = L.find(i => !f.cd[i]) || L[0] || f.aa, w = fist(f, i);
    if (WPN[w]) { if (f.bf[1]) { f.bf[1] = 0; melee(S, f, i, w, 32); } return; } if (f.cd[i]) return; f.bf[1] = 0;
    const [ax, ay] = aim(S, f, REACH[w]); f.act = { i, w, q: 0, c: 0, go: 0, got: 0, ax, ay }; S.st[f.p].s++; ev(S, { e: 'use', p: f.p, w, i });
  }
  function launch(S, f) { // lancio della pinza: avanti, indietro, in alto o a terra, secondo la levetta
    const o = S.rob[f.grab], b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), T = THROW[b & 4 ? 'u' : b & 8 ? 'd' : sx && sx !== f.face ? 'b' : 'f'], s = f.face; free(S, f); o.x = f.x + s * (T[1] < 0 ? -1.2 : 1.3); o.y = max(o.y, f.y + .3); f.ll = 12; f.bf[0] = f.bf[1] = 0; hit(S, o, T[0], f.p, 'P', s * T[1], T[2], T[3], T[4], f.x, f.y + 1.3, { sure: 1, pierce: 1 }); if (T[1] < 0) f.face = -s; ev(S, { e: 'throw', p: f.p });
  }

  // ---- corpo: passo, salto, scudo e schivate, bordo dell'isola, voli
  const ground = (x, m = .3) => x > F0 - m && x < F1 + m;
  function land(S, f, y0) { // dove poggia dopo il passo da y0 a f.y: 0 isola, 1... piattaforma, -1 in aria
    if (f.vy + f.ly > 0) return -1; if (f.y <= 0 && y0 > -.12 && ground(f.x)) { f.y = 0; return 0; } if (f.drop <= 0) for (let i = 0; i < S.plat.length; i++) { const p = S.plat[i]; if (f.y <= p.y && y0 >= p.y - .05 && f.x > p.x0 - .35 && f.x < p.x1 + .35) { f.y = p.y; return i + 1; } } return -1;
  }
  function ledge(S, f, b, press) { // appeso al bordo: salta, oppure sali con la levetta o con un pulsante; giù o via per lasciarsi
    const s = f.led; f.lt++; f.x = s < 0 ? F0 - .75 : F1 + .75; f.y = HANG; f.vx = f.vy = 0; still(f); f.face = -s; const inn = s < 0 ? 2 : 1, away = 3 - inn; if (f.lt < 9) return;
    if (press & 256) { f.led = 0; f.lc = 26; f.vy = f.jp * 1.04; f.vx = -s * 3.5; f.jh = 1; f.inv = max(f.inv, 10); ev(S, { e: 'jump', p: f.p, x: f.x, y: f.y, two: 0 }); } else if (press & (inn | 4 | 128 | 16 | 32)) { f.led = 0; f.lc = 26; f.clb = 12; f.dx = press & 128 ? 3.4 : 1; if (press & 48) f.bf[press & 16 ? 0 : 1] = 22; f.inv = max(f.inv, press & 128 ? 26 : 18); } else if (press & (8 | away) || f.lt > 260) { f.led = 0; f.lc = 34; }
  }
  function body(S, f, press) {
    const b = f.inp, B = BASE[f.t[0]], play = S.turn.ph !== 'intro'; for (const k of ['stun', 'inv', 'safe', 'dcd', 'drop', 'jb', 'bt', 'boost', 'gt', 'lc', 'xb', 'll', 'gd', 'sb']) if (f[k] > 0) f[k]--; if (!f.stun) f.tum = f.dizzy = 0; if (f.stun && press & 128) f.xb = 14;
    for (let i = 2; i < 6; i++) if (f.rg[i] > 0 && !--f.rg[i]) { f.hp[i] = f.max[i]; ev(S, { e: 'grow', p: f.p, i, x: f.x, y: f.y }); }
    if (f.halo > 0) { f.halo--; f.y = max(8.6, f.y - .12); f.vx = f.vy = 0; if (f.halo < 150 && press || !f.halo) { f.halo = 0; f.inv = 90; f.gt = 6; f.on = -1; } else return; }
    if (!f.bub) f.sh = min(100, f.sh + .3);
    if (f.held >= 0) { const q = S.rob[f.held]; f.x = q.x + q.face * 1.6; f.y = q.y + .25; f.vx = q.vx; f.vy = 0; f.on = -1; still(f); return; }
    if (f.led) return ledge(S, f, b, press); if (f.clb > 0) { f.clb--; if (f.clb >= 6) f.y = HANG * (f.clb - 6) / 6; else { f.y = 0; const x = f.x < 14 ? F0 + f.dx : F1 - f.dx; f.x += (x - f.x) / (f.clb + 1); } f.vx = f.vy = 0; f.on = f.clb ? -1 : 0; return; }
    if (press & 128) { f.gd = 12; const a = f.act; if (a && !f.stun && (a.m ? !a.go && a.w !== 'D' : a.w !== '!' && a.q < ACT[a.w].a - 3)) f.act = null; } // lo scudo risponde sempre: interrompe la carica e la mira
    const a = f.act, can = !f.stun && !f.ll && play && !f.dash && !(a && a.w === '!'), dir = can ? (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0) : 0, low = S.rule === 2 ? .58 : 1; if (f.on >= 0) { f.air = B.air; f.ad = 1; f.gt = 7; f.lg = 0; }
    // scudo: sopra l'isola apre sempre la bolla, a terra o in aria, qualunque cosa faccia la levetta. Con la bolla aperta, un colpetto di lato rotola via. Fuori dall'isola è lo scatto per rientrare
    const open = f.bub, home = f.on >= 0 || f.y > -.3 && ground(f.x, .2); f.bub = 0; if (can && !a && f.grab < 0) {
      if (home) { if (open && f.on >= 0 && b & 128 && press & 3 && !(press & 128) && dir && f.gd <= 0) { f.dash = 19; f.dk = 1; f.dx = dir * 15.5; f.dy = 0; f.inv = 15; f.dcd = 22; f.rush = 0; f.face = dir; ev(S, { e: 'dash', p: f.p, x: f.x, y: f.y }); } else if ((b & 128 || f.gd > 0) && f.dcd <= 0 && f.sb <= 0 && !(press & 256)) { f.bub = 1; f.sh -= .36; if (f.sh <= 4) { f.bub = 0; f.sb = 90; } } }
      else if (press & 128 && f.dcd <= 0 && f.ad) { const in_ = f.x < 14 ? 1 : -1, x = dir || (b & 12 ? 0 : in_), y = (b & 4 ? 1 : 0) - (b & 8 ? 1 : 0) || (dir || b & 12 ? 0 : .8), l = len(x, y); f.ad = 0; f.dash = 11; f.dk = 3; f.dx = x / l * 23; f.dy = y / l * 21; f.inv = 12; f.dcd = 16; f.rush = 0; if (x) f.face = x; ev(S, { e: 'dash', p: f.p, x: f.x, y: f.y }); }
    }
    const slow = f.bub ? 0 : (a ? a.m ? f.on < 0 ? .95 : a.c ? a.w === 'D' ? .5 : .25 : a.go ? .15 : .7 : f.on < 0 ? .85 : .3 : 1) * (f.grab >= 0 ? .4 : 1), sp = f.sp * slow;
    if (f.dash > 0) { f.dash--; if (f.dk === 1) { f.vx = f.dx * min(1, f.dash / 7 + .15); if (!f.dash) f.vx = 0; } else { still(f); f.vx = f.dx; f.vy = f.dy; f.on = f.dy > 0 ? -1 : f.on; if (!f.dash) { f.vx *= .42; f.vy *= .42; } } if (head(f, 'H')) for (const o of S.rob) if (o !== f && !o.dead && foe(S, f, o) && !(f.rush & 1 << o.p) && touch(o, f.x + f.face * .9, f.y + 1.5, .8)) { f.rush |= 1 << o.p; hit(S, o, 10, f.p, 'H', f.face * .8, .6, 42, .76, f.x, f.y + 1.4, { near: 1 }); } }
    if (!(f.dash > 0 && f.dk === 3)) {
      const ac = (f.on >= 0 ? B.ac : 46) * DT, fr = (f.on >= 0 ? B.fr : 8) * DT, want = dir * sp; if (f.dash > 0 || a && a.w === '!') { /* va da sé */ } else if (f.stun) { const k = (f.on >= 0 ? f.tum ? 30 : B.fr * .6 : 9) * DT; if (f.on >= 0) f.lx = f.lx > 0 ? max(0, f.lx - k) : min(0, f.lx + k); f.vx = f.vx > 0 ? max(0, f.vx - k) : min(0, f.vx + k); if (!f.dizzy && f.on < 0) f.vx += ((b & 2 ? 1 : 0) - (b & 1 ? 1 : 0)) * 9 * DT; } // anche volando la levetta sposta un po' la traiettoria
      else if (want && abs(f.vx) <= sp + 1.6) f.vx = f.vx < want ? min(want, f.vx + ac) : max(want, f.vx - ac); else { f.vx = f.vx > 0 ? max(0, f.vx - fr) : min(0, f.vx + fr); if (dir && dir * f.vx < 0) f.vx += dir * ac; }
      if (dir && !a && !f.bub && f.grab < 0 && !f.dash) f.face = dir;
      if (can && press & 256) f.jb = 8; if (can && f.jb && f.grab < 0 && !f.dash && !(a && a.c)) { const side = f.t[0] === 'r' && f.on < 0 && f.y < -.3 && f.y > -5 ? abs(f.x - F0 + .75) < .3 ? -1 : abs(f.x - F1 - .75) < .3 ? 1 : 0 : 0; if (f.gt || side || f.air > 0) { if (!f.gt && !side) f.air--; f.vy = f.jp * (f.gt ? 1 : .95) * (low < 1 ? .86 : 1); if (side) f.vx = side * 5; else if (!f.gt && dir) f.vx = dir * max(abs(f.vx) * .6, sp * .8); ev(S, { e: 'jump', p: f.p, x: f.x, y: f.y, two: f.gt ? 0 : 1 }); f.gt = f.jb = 0; f.on = -1; f.jh = 1; f.bub = 0; } }
      if (f.jh && !(b & 256)) { if (f.vy > 0 && !f.stun) f.vy *= .55; f.jh = 0; } if (f.vy <= 0) f.jh = 0; f.dn = can && b & 8 && f.on > 0 && !a && !(b & 128) ? f.dn + 1 : 0; if (f.dn > 7) { f.drop = 12; f.on = -1; f.gt = 0; f.dn = 0; } if (can && press & 8 && f.on < 0 && f.vy < 5 && !f.drop) f.vy = min(f.vy, -17);
      { const l = len(f.lx, f.ly), n = SLOW * (f.stun ? 1 : 2.4) * DT, k = l <= n ? 0 : 1 - n / l; f.lx *= k; f.ly *= k; } f.vy -= (f.stun && f.tum ? 21 : 45) * low * DT; if (f.t[0] === 'h' && can && b & 256 && f.vy < -4.5) f.vy = -4.5; f.vy = max(f.stun && f.tum ? -8.5 : -20, f.vy);
    }
    const x0 = f.x, y0 = f.y, vy = f.vy + f.ly, vx = f.vx + f.lx, was = f.on; f.x += vx * DT; f.y += vy * DT; const lo = F0 - .75, hi = F1 + .75;
    if (f.y < -.12 && f.y > -DEEP - 2.2 && f.x > lo && f.x < hi && !(y0 >= -.12 && x0 > lo && x0 < hi)) { if (y0 > -DEEP - 2.2) { f.x = f.x < 14 ? lo : hi; if (f.tum && abs(vx) > 9) { ev(S, { e: 'wall', p: f.p, x: f.x, y: f.y + 1.2, v: abs(vx) }); if (f.xb) { f.stun = f.tum = 0; f.vx = f.vy = 0; still(f); f.inv = 18; } else { f.vx *= -.6; f.lx *= -.6; } } else f.vx = f.lx = 0; } else { f.y = -DEEP - 2.2; f.vy = min(0, f.vy); f.ly = min(0, f.ly); } } // fianchi e fondo dell'isola. Chi arriva da sopra non c'entra: lo ferma il pavimento, qui sotto
    if (f.on < 0 && !f.stun && !f.lc && !f.act && f.dash <= 0 && vy < 4 && !(b & 8) && f.y < -.4 && f.y > -3.9) { const s = f.x < 14 ? -1 : 1; if (abs(f.x - (s < 0 ? lo : hi)) < 1.5 && !(b & (s < 0 ? 1 : 2)) && !S.rob.some(o => !o.dead && o.led === s)) { f.led = s; f.lt = 0; f.vx = f.vy = 0; still(f); f.air = B.air; f.ad = 1; if (f.lg++ < 2) f.inv = max(f.inv, 34); ev(S, { e: 'ledge', p: f.p, x: s < 0 ? F0 : F1, y: 0 }); return; } }
    f.on = land(S, f, y0); if (f.on >= 0) { if (f.tum && f.stun && vy < -11) { if (f.xb) { f.stun = f.tum = 0; f.vx = 0; f.vy = 0; still(f); f.inv = 20; ev(S, { e: 'tech', p: f.p, x: f.x, y: f.y }); } else { f.vy = -vy * .42; f.ly = 0; f.lx *= .7; f.on = -1; ev(S, { e: 'thud', p: f.p, x: f.x, y: f.y, v: -vy }); } } else { f.vy = f.ly = 0; if (was < 0 && f.act && f.act.m) { f.act = null; f.ll = 6; } if (was < 0 && vy < -9) ev(S, { e: 'land', p: f.p, x: f.x, y: f.y }); } }
    if (f.x < BOX.x0) kill(S, f, 'x0'); else if (f.x > BOX.x1) kill(S, f, 'x1'); else if (f.y < BOX.y0) kill(S, f, 'y0'); else if (f.y > BOX.y1 && (f.stun || f.ly > 3)) kill(S, f, 'y1'); else if (f.y > BOX.y1) { f.y = BOX.y1; f.vy = min(0, f.vy); }
  }

  // ---- colpi in volo, mine e casse
  const rock = (x, y) => y <= .1 && y > -DEEP && x > F0 && x < F1;
  function fly(S) {
    for (const s of S.shots) {
      const own = S.rob[s.p]; if (s.wait > 0) { s.wait--; continue; }
      s.life--; const x0 = s.x, y0 = s.y, bad = o => !own || foe(S, own, o);
      if (s.k === 'B') s.vy -= 32 * DT; else if (s.k === 'z' && s.life < 128) { let o = null, b = 22; for (const q of S.rob) { const l = len(q.x - s.x, q.y + 1.2 - s.y); if (!q.dead && !q.halo && bad(q) && l < b) { b = l; o = q; } } if (o) { const dx = o.x - s.x, dy = o.y + 1.2 - s.y, l = len(dx, dy) || 1, k = .075; let vx = s.vx + (dx / l * 13 - s.vx) * k, vy = s.vy + (dy / l * 13 - s.vy) * k; const v = len(vx, vy) || 1, m = min(14, v + .5); s.vx = vx / v * m; s.vy = vy / v * m; } }
      s.x += s.vx * DT; s.y += s.vy * DT; let end = s.life <= 0, bang = end && s.k !== 'G' && s.k !== 'A';
      if (!end) for (const o of S.rob) { if (o.p === s.p || o.dead || !bad(o) || o.inv > 0 || o.safe > 0 || o.halo || !touch(o, s.x, s.y, s.k === 'G' ? .2 : .35)) continue; const l = len(s.vx, s.vy) || 1, ux = s.vx / l; end = true;
        if (s.k === 'G') { if (s.l) hit(S, o, 10, s.p, 'G', ...unit(ux * .85, .5), 34, .58, x0, y0, { rip: .7 }); else hit(S, o, 3.7, s.p, 'G', ux, .25, 0, 0, x0, y0, { many: 1, push: .8, rip: .7 }); }
        else if (s.k === 'A') { if (hit(S, o, 13, s.p, 'A', 0, 1, 20, 0, x0, y0) === 1 && !own.dead) { const dx = own.x - o.x, dy = own.y - o.y, d = len(dx, dy) || 1, v = min(24, 7 + d * 1.9); still(o); o.stun = 26; o.safe = 12; o.tum = 0; o.vx = dx / d * v; o.vy = dy / d * v * .7 + 7; o.on = -1; ev(S, { e: 'hook', p: s.p, o: o.p }); } }
        else bang = true; break; }
      const floor_ = rock(s.x, s.y), p = S.plat.find(p => s.x > p.x0 && s.x < p.x1 && (y0 - p.y) * (s.y - p.y) <= 0);
      if (s.k === 'A' && !end && (floor_ || p) && !own.dead && own.held < 0) { const dx = s.x - own.x, dy = s.y - own.y - 1.2, d = len(dx, dy) || 1; if (d > 2) { still(own); own.vx = dx / d * 21; own.vy = dy / d * 19 + 6; own.on = -1; own.air = max(own.air, 1); own.led = 0; ev(S, { e: 'reel', p: s.p }); } end = true; }
      if (s.k === 'B' && !end) { if (floor_ && s.vy < 0 && y0 > 0 || p && s.vy < 0) { s.y = p && !floor_ ? p.y + .12 : .12; s.vy *= -.45; s.vx *= .7; } else if (floor_) s.vx *= -.6; }
      else if (floor_ || s.k === 'o' && p && s.vy < 0) { end = true; bang = bang || s.k === 'z' || s.k === 'o'; } if (s.y < -8 || s.x < -7 || s.x > 35) { end = true; bang = false; }
      if (bang) { if (s.k === 'o') boom(S, s.x, max(.2, s.y), 2.4, 17, 52, .92, s.p, 'o', s.free); else if (s.k === 'B') boom(S, s.x, s.y, 2.2, 14, 44, .78, s.p, 'B'); else boom(S, s.x, s.y, 1.4, 10, 42, .74, s.p, 'z', s.free); } if (end) s.life = -1;
    }
    S.shots = S.shots.filter(s => s.life > 0); const fall = o => { const y0 = o.y; o.x += (o.vx || 0) * DT; o.y += o.vy * DT; if (o.vy < 0) { if (o.y <= 0 && y0 > -.3 && ground(o.x, 0)) { o.y = 0; o.on = 1; } else for (let i = 0; i < 3; i++) { const p = S.plat[i]; if (o.y <= p.y && y0 >= p.y - .02 && o.x > p.x0 && o.x < p.x1) { o.y = p.y; o.on = i + 2; } } } };
    for (const m of S.mines) { m.t++; if (!m.on) { m.vy -= 40 * DT; fall(m); if (m.y < -8) m.t = 9999; } const f = S.rob[m.p]; if (m.t > 40 && m.on) for (const o of S.rob) if (!o.dead && foe(S, f, o) && o.safe <= 0 && o.inv <= 0 && touch(o, m.x, m.y + .3, .75)) m.boom = 1; if (m.boom || m.t === 1100) m.boom = 2; }
    const go = S.mines.filter(m => m.boom === 2); S.mines = S.mines.filter(m => m.boom !== 2 && m.t < 1100); for (const m of go) boom(S, m.x, m.y + .3, 2, 15, 52, .84, m.p, 'm', 1);
    for (const l of S.loot) { l.age++; l.life--; if (!l.on) { l.vy = max(-3.4, l.vy - 20 * DT); fall(l); if (l.y < -8) l.life = 0; }
      if (l.age > 24) for (const f of S.rob) { if (f.dead || f.stun || f.halo || abs(f.x - l.x) > 1.35 || l.y > f.y + 2.8 || l.y < f.y - .9) continue; if (l.t === '+') { f.pc = max(0, f.pc - 40); mend(f); } else { f.boost = 420; gain(S, f, 30); } l.life = 0; ev(S, { e: 'loot', p: f.p, t: l.t, x: l.x, y: l.y }); break; } }
    S.loot = S.loot.filter(l => l.life > 0);
  }

  // ---- un tick
  function step(S, cmds = []) {
    for (const c of cmds) { const f = S.rob[c[1]]; if (f && c[2] === 0) { f.pr |= c[3] & ~f.inp; f.inp = c[3]; } } S.tick++; const T = S.turn, R4 = S.rule === 4;
    if (S.slow > 0 && T.ph === 'play' && --S.slow % 3) return S; // dopo un K.O. il mondo va a un terzo della velocità per un attimo: si vede chi è volato via
    for (const f of S.rob) { f.px = f.x; f.py = f.y; }
    if (T.ph === 'play') { if (--T.t <= 0) late(S);
      if (S.loot.length < (R4 ? 3 : 1) && !S.sud && --S.crate <= 0) { S.crate = R4 ? 170 + floor(rnd(S) * 60) : 900 + floor(rnd(S) * 420); const x = F0 + 1.4 + rnd(S) * (F1 - F0 - 2.8), t = rnd(S) < .6 ? '+' : '*'; S.loot.push({ id: S.id++, t, x, y: 14, vy: 0, on: 0, life: 900, age: 0 }); ev(S, { e: 'crate', x, t }); }
      if (S.sud && T.t < 3240 && T.t % 45 === 0) { const x = F0 + rnd(S) * (F1 - F0); S.shots.push({ id: S.id++, k: 'o', p: -1, x, y: 16, vx: 0, vy: -14, life: 240, wait: 0, tx: x, ty: under(S, x), sky: 1 }); } // morte improvvisa: piovono bombe
    } else if (T.ph === 'intro' && --T.t <= 0) { T.ph = 'play'; T.t = TIME; ev(S, { e: 'go' }); }
    for (const f of T.t % 2 ? S.rob.slice() : S.rob.slice().reverse()) { // l'ordine si alterna: nessun posto è avvantaggiato quando ci si colpisce nello stesso istante
      const press = f.pr; f.pr = 0; if (f.dead) { if (f.lives > 0 && T.ph === 'play' && --f.back <= 0) { const l = S.rob.filter(o => o.halo).length, n = S.rob[f.p] = fresh(S, f.p, 14 + (l % 2 ? 3 : -3) * (l ? 1 : 0), 13, f); n.on = -1; n.halo = 240; ev(S, { e: 'back', p: f.p }); } continue; }
      if (f.lag > 0) { if (!--f.lag && f.di) { f.di = 0; const b = f.inp, x = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), y = (b & 4 ? 1 : 0) - (b & 8 ? 1 : 0), v = len(f.lx, f.ly), l = len(x, y); if (l && v) { const ux = f.lx / v, uy = f.ly / v, t = (ux * y - uy * x) / l * .325, m = sqrt(1 + t * t); f.lx = (ux - uy * t) / m * v; f.ly = (uy + ux * t) / m * v; } } // con la levetta si piega la traiettoria, fino a 18 gradi
        for (let i = 0; i < 3; i++) if (press & 16 << i) f.bf[i] = 12; if (press & 256) f.jb = 10; if (press & 128) f.xb = f.gd = 14; continue; }
      if (T.ph !== 'intro') { if (f.act) { if (f.stun || f.held >= 0 || f.led) f.act = null; else acting(S, f); } arms(S, f, press); } body(S, f, press);
    }
    for (const f of S.rob) if (f.grab >= 0) { const o = S.rob[f.grab]; if (f.dead || f.stun || o.dead) free(S, f); }
    for (let i = 0; i < S.n; i++) for (let j = i + 1; j < S.n; j++) { const a = S.rob[i], b = S.rob[j]; if (a.dead || b.dead || a.held >= 0 || b.held >= 0 || a.inv || b.inv || a.led || b.led || a.halo || b.halo || abs(a.y - b.y) > 2.1) continue; const d = b.x - a.x, g = 2.3 - abs(d); if (g > 0) { const s = (d === 0 ? (i % 2 ? 1 : -1) : d > 0 ? 1 : -1) * min(.11, g / 2); a.x -= s; b.x += s; } } // non si sovrappongono: si spostano a vicenda
    fly(S); if (T.ph === 'play') finish(S); return S;
  }
  const teams = S => [...new Set(S.rob.filter(f => f.lives > 0).map(f => f.team))];
  function late(S) { // tempo scaduto: chi ha meno vite esce. Se sono pari, morte improvvisa col 300 per cento
    const v = t => S.rob.reduce((n, f) => n + (f.team === t ? f.lives : 0), 0), L = teams(S), top = max(...L.map(v)), out = f => { free(S, f); f.dead = S.tick; f.lives = 0; f.act = null; f.led = f.halo = 0; S.order.push(f.p); }; S.turn.t = 3600;
    if (S.sud) { S.rob.filter(f => f.lives > 0).sort((a, b) => b.pc - a.pc || a.p - b.p).slice(0, -1).forEach(out); return; } S.rob.filter(f => f.lives > 0 && v(f.team) < top).sort((a, b) => a.lives - b.lives || b.pc - a.pc || a.p - b.p).forEach(out); if (teams(S).length < 2) return;
    S.sud = 1; S.shots = []; S.mines = []; S.loot = []; const P = SPOT(S.n); S.rob.forEach((f, p) => { if (f.lives > 0) { free(S, f); const n = S.rob[p] = fresh(S, p, P[p], 0, f); n.lives = 1; n.pc = 300; } }); ev(S, { e: 'sudden' });
  }
  function finish(S) {
    const L = teams(S); if (L.length > 1) return; const w = L.length ? L[0] : S.rob[S.order[S.order.length - 1]].team; S.over = S.tick; S.turn.ph = 'end'; S.rob.forEach(f => { S.st[f.p].w = f.lives; });
    if (S.mode === 't' || S.n === 2) S.ranks = S.rob.map(f => f.team === w ? 0 : 1); else { const o = [...S.rob.filter(f => f.lives > 0).map(f => f.p), ...S.order.slice().reverse()]; S.ranks = S.rob.map(f => o.indexOf(f.p)); } ev(S, { e: 'over', w });
  }
  return { TPS, DT, W, F0, F1, DEEP, BOX, TIME, LIVES, KEYS, BASE, LIMB, ACT, MOVE, WPN, FULL, REGROW, fist, roles, RULES, MAPS, PRESETS: RSIM.PRESETS, create, step, copy, aim, ok, head, foe, len, ground };
};
const SSIM = SSIM_SRC();
SSIM.VER = (() => { let h = 7; for (const c of String(SSIM_SRC)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return 's' + h.toString(36); })(); // impronta delle regole: versioni diverse non giocano insieme

/* Licenza di Super Bash Folds, da cui sono riprese mosse e formule:

MIT License

Copyright (c) 2026 Super Bash Folds contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

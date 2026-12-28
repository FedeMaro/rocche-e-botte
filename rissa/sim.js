// Rissa Robot, il motore: robot visti di lato su un'isola sospesa, tutto dal vivo a 60 tick al secondo. Solo + - * / e radici, niente caso del browser: uguale su ogni telefono (vedi CONTRATTO.md).
// Mosse, formule dei voli, lanci e tempi vengono da Super Bash Folds (https://github.com/Swarek/Super_Bash_Folds), riscritti per 4 robot, pezzi staccabili e gioco in rete. La sua licenza è in fondo al file.
// Ogni colpo alza la percentuale: più è alta, più si vola. Si perde una vita solo uscendo dai confini (BOX). I pezzi sono quelli dell'officina di Robot Wars (RSIM.PART).
const SSIM_SRC = () => {
  const { sqrt, min, max, abs, floor, ceil, round } = Math, TPS = 60, DT = 1 / 60, W = 28, F0 = 4.6, F1 = 23.4, DEEP = 3.2, BOX = { x0: -7, x1: 35, y0: -8, y1: 17.5 }, TIME = 14400, LIVES = 3, HANG = -2.05, KEYS = { L: 1, R: 2, U: 4, D: 8, A: 16, B: 32, S: 64, X: 128 };
  // basi: passo, spinta, attrito, salto, salti in aria, peso (più pesa, meno vola)
  const BASE = { w: { sp: 10.8, ac: 85, fr: 55, jp: 17.6, air: 1, wt: 94 }, c: { sp: 7.8, ac: 80, fr: 90, jp: 16.8, air: 1, wt: 110 }, r: { sp: 8.8, ac: 95, fr: 90, jp: 18.2, air: 2, wt: 94 }, h: { sp: 9.8, ac: 48, fr: 14, jp: 17.8, air: 1, wt: 84 }, g: { sp: 9.2, ac: 100, fr: 90, jp: 19, air: 1, wt: 92 } };
  const LIMB = { w: 1, c: 1, r: 1, h: 1, g: 1, M: 48, S: 44, R: 44, P: 40, D: 90, L: 40, G: 40, T: 38, F: 40, B: 42, A: 42, z: 38, o: 40, m: 38, j: 38, q: 38, E: 64, V: 40, H: 56, I: 40 };
  // Mosse con le braccia, una per direzione, a terra e in aria: a quando colpisce, v quanto resta attiva, e quanto ci mette a finire, d percentuale, (x, y) dove manda, b spinta di base, g quanto cresce con la percentuale, r raggio, (ox, oy) dove arriva
  // j ferma, f di lato, u in su, d in giù, D in corsa; F U W le stesse caricate tenendo premuto; in aria n ferma, a di lato, p in su, s in giù (schiacciata)
  const MOVE = {
    j: { a: 3, v: 3, e: 9, d: 3, x: .766, y: .643, b: 25, g: .48, r: .62, ox: 1.2, oy: .1 }, f: { a: 7, v: 4, e: 17, d: 9, x: .788, y: .616, b: 40, g: .76, r: .66, ox: 1.42, oy: .15 }, u: { a: 6, v: 5, e: 16, d: 8, x: .035, y: .999, b: 37, g: .72, r: .78, ox: .25, oy: 1.65 }, d: { a: 6, v: 4, e: 14, d: 7, x: .391, y: .921, b: 33, g: .64, r: .62, ox: 1.35, oy: -.8 }, D: { a: 7, v: 8, e: 20, d: 10, x: .669, y: .743, b: 44, g: .8, r: .72, ox: 1.3, oy: 0 },
    F: { a: 14, v: 5, e: 28, d: 17, x: .766, y: .643, b: 61, g: 1.02, r: .9, ox: 1.75, oy: .15 }, U: { a: 11, v: 6, e: 26, d: 16, x: .052, y: .999, b: 58, g: 1, r: .98, ox: .2, oy: 1.95 }, W: { a: 10, v: 7, e: 26, d: 15, x: .857, y: .515, b: 56, g: .96, r: .84, ox: 1.4, oy: -.7, two: 1 },
    n: { a: 5, v: 9, e: 14, d: 9, x: .669, y: .743, b: 40, g: .75, r: 1.2, ox: 0, oy: .1, two: 1 }, a: { a: 8, v: 6, e: 20, d: 12, x: .743, y: .669, b: 49, g: .88, r: .78, ox: 1.35, oy: .1 }, p: { a: 6, v: 6, e: 15, d: 9, x: .122, y: .993, b: 40, g: .78, r: .85, ox: .1, oy: 1.5 }, s: { a: 10, v: 7, e: 20, d: 12, x: .15, y: -.99, b: 40, g: .8, r: .85, ox: 0, oy: -1.35 }
  }, BIG = { j: 'F', f: 'F', D: 'F', u: 'U', d: 'W' };
  // armi da mischia: p potenza, s velocità, r portata, rip quanto rovina i pezzi, n colpi a raffica. '.' = braccio vuoto, perso o surriscaldato: resta il pugno
  const WPN = { M: { p: 1.07, s: .84, r: 1.15, rip: 1.6, h: 4 }, S: { p: 1, s: 1, r: 1.06, rip: 1.3, n: 3, h: 5 }, R: { p: .93, s: .95, r: 1.05, rip: 1, h: 5 }, D: { p: 1, s: 1.12, r: 1, rip: 1, h: 2 }, '.': { p: .72, s: 1.1, r: .86, rip: .7, h: 0 } };
  // armi speciali: a quando parte, z quando si può fare altro, cd attesa, heat calore. g = presa a mani nude (dallo scudo)
  const ACT = { P: { a: 5, z: 22, cd: 30, r: 1.15, heat: 6 }, g: { a: 5, z: 24, cd: 0, r: .95, heat: 0 }, L: { a: 14, z: 27, cd: 26, d: 13, b: 38, g: .72, heat: 25, rip: 1.2 }, T: { a: 7, z: 18, cd: 34, d: 5, b: 34, g: .5, heat: 22 }, B: { a: 5, z: 14, cd: 22, heat: 17 }, A: { a: 4, z: 14, cd: 20, heat: 12 } };
  // lanci: percentuale, direzione, spinta di base e crescita
  const THROW = { f: [7, .819, .574, 49, .78], b: [8, -.819, .574, 52, .83], u: [6, .139, .99, 47, .8], d: [6, .375, .927, 34, .65] };
  const RULES = [{ name: 'Nessuna', info: '' }, { name: 'Motori freddi', info: 'Le armi non scaldano mai.' }, { name: 'Gravità bassa', info: 'Salti lunghissimi e voli lenti.' }, { name: 'Colpi di frusta', info: 'Ogni colpo spinge molto più lontano.' }, { name: 'Piovono pezzi', info: 'Casse e super sfere a ripetizione.' }];
  const MAPS = [{ name: 'L’Isola', info: 'Un’isola sospesa con tre piattaforme, quella in alto si muove. Fuori si cade: aggrappati al bordo.' }];
  const rnd = S => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return (S.rs >>> 8) / 16777216; }, ev = (S, e) => { S.ev.push(e); }, len = (x, y) => sqrt(x * x + y * y), foe = (S, a, b) => a.team !== b.team;
  const has = (f, t) => f.mods.includes(t), head = (f, t) => f.t[5] === t && f.hp[5] > 0, ok = (f, i) => f.t[i] !== '.' && f.hp[i] > 0;

  // ---- robot e partita
  function fresh(S, p, x, y, old) {
    const s = S.su[p], c = RSIM.check(s), mods = s.slice(6), t = [...s.slice(0, 6)], hp = t.map(q => q === '.' ? 0 : LIMB[q] ? LIMB[q] * (mods.includes('Z') ? 1.35 : 1) : 1), B = BASE[t[0]], load = min(1, c.w / c.load);
    return { p, team: S.mode === 't' ? p % 2 : p, s, t, mods, hp, max: hp.slice(), pc: 0, lives: old ? old.lives : LIVES, x, y, vx: 0, vy: 0, face: x < W / 2 ? 1 : -1, on: y ? -1 : 0, air: B.air, ad: 1, gt: 0, jb: 0, jh: 0, drop: 0, inp: old ? old.inp : 0, old: old ? old.old : 0, stun: 0, tum: 0, dizzy: 0, inv: 0, lag: 0, dash: 0, dk: 0, dx: 0, dy: 0, dcd: 0, xb: 0, ll: 0, ju: 0, jy: 0, jo: 0, lx: 0, ly: 0, di: 0, lm: '', ln: 0, rush: 0, sh: 100, bub: 0, led: 0, lt: 0, lc: 0, lg: 0, clb: 0, halo: 0, heat: 0, hc: 0, hot: 0, act: null, cd: [0, 0, 0, 0, 0], bf: [0, 0, 0, 0, 0], guard: 0, gq: 0, saw: 0, jet: 0, fix: 0, grab: -1, gi: 0, gl: 0, gh: 0, held: -1, boost: 0, sup: 0, by: -1, bt: 0, dead: 0, back: 0, px: x, py: y, ax: 1, ay: 0,
      sp: B.sp * (1.1 - .22 * load) * (t[1] === 'l' ? 1.07 : 1) * (mods.includes('N') ? 1.13 : 1), jp: B.jp * (1.04 - .07 * load), wt: B.wt + 14 * min(1, c.w / 105) - 8 + (t[1] === 'k' ? 5 : 0) + (mods.includes('J') ? 14 : 0) + (t[2] === 'D' || t[3] === 'D' ? 8 : 0), cool: 27 * (mods.includes('X') ? 1.35 : 1) * (t[1] === 'e' ? 1.22 : 1), warm: mods.includes('Y') ? .8 : 1 };
  }
  const SPOT = n => n === 2 ? [8.5, 19.5] : [6.6, 21.4, 11, 17];
  function create(su, seed, map = 0, rule = 0, mode = 'd') {
    const n = su.length, S = { tick: 0, W, n, map, rule, mode, rs: (seed >>> 0) || 1, su: su.slice(), rob: [], shots: [], mines: [], loot: [], plat: [{ x0: 6.6, x1: 10.8, y: 3.5, v: 0 }, { x0: 17.2, x1: 21.4, y: 3.5, v: 0 }, { x0: 11.9, x1: 16.1, y: 6.7, v: 1.5 }], orb: null, orbt: rule === 4 ? 900 : 1500, order: [], id: 1, ev: [], sud: 0, crate: rule === 4 ? 200 : 480, over: 0, ranks: null, tie: false, st: su.map(() => ({ d: 0, b: 0, k: '', s: 0, h: 0, r: 0, o: 0, w: 0 })), turn: { p: -1, ph: 'intro', n: 1, t: 200 } };
    const L = SPOT(n), off = floor(rnd(S) * n); S.rob = su.map((_, p) => fresh(S, p, L[mode === 't' ? p : (p + off) % n], 0)); return S;
  }
  // Copia svelta: la previsione ne fa una a ogni fotogramma
  const copy = S => ({ ...S, ev: [], rob: S.rob.map(f => ({ ...f, t: f.t.slice(), hp: f.hp.slice(), max: f.max.slice(), cd: f.cd.slice(), bf: f.bf.slice(), act: f.act && { ...f.act } })), shots: S.shots.map(s => ({ ...s })), mines: S.mines.map(s => ({ ...s })), loot: S.loot.map(s => ({ ...s })), plat: S.plat.map(s => ({ ...s })), orb: S.orb && { ...S.orb }, order: S.order.slice(), st: S.st.map(s => ({ ...s })), turn: { ...S.turn } });

  // ---- colpi e voli
  function heat(S, f, h) { if (S.rule === 1 || f.boost || f.hot) return; f.heat += h * f.warm; f.hc = 20; if (f.heat >= 100) { f.heat = 100; f.hot = 110; f.act = null; f.guard = 0; ev(S, { e: 'hot', p: f.p }); } }
  function free(S, f) { if (f.grab >= 0) { const o = S.rob[f.grab]; if (o) o.held = -1; f.grab = -1; } if (f.held >= 0) { const o = S.rob[f.held]; if (o) o.grab = -1; f.held = -1; } }
  function off(S, o, i, by) { // un pezzo si stacca: braccia, spalle e testa restano a terra per chi li raccoglie. Tornano tutti con la vita nuova
    const t = o.t[i]; o.hp[i] = 0; if (o.act && o.act.i === i) o.act = null; if (o.guard === i) o.guard = 0; if (by >= 0 && by !== o.p) S.st[by].r++; ev(S, { e: 'off', p: o.p, i, t, x: o.x, y: o.y + 1.4 }); S.loot.push({ id: S.id++, t, x: o.x, y: o.y + 1.6, vx: (14 - o.x) * .3 + (rnd(S) - .5) * 8, vy: 9 + rnd(S) * 4, on: 0, life: 840, age: 0, par: 0 });
  }
  function kill(S, o, how) {
    const by = o.bt && o.by >= 0 && foe(S, S.rob[o.by], o) ? o.by : -1; free(S, o); o.dead = S.tick || 1; o.act = null; o.guard = o.bub = o.led = 0; o.lives--; o.back = 100; if (by >= 0) S.st[by].o++; ev(S, { e: 'dead', p: o.p, by, how, x: max(BOX.x0, min(BOX.x1, o.x)), y: max(BOX.y0, min(BOX.y1, o.y)), n: o.lives }); if (o.lives <= 0) S.order.push(o.p);
  }
  // Formula dei voli di Super Bash Folds (la classica dei giochi di questo tipo): dipende da percentuale, danno e peso
  const kick = (S, o, d, b, g) => ((o.pc / 10 + o.pc * d / 20) * 280 / (o.wt + 100) + 18) * g * (S.rule === 3 ? 1.35 : 1) + b, SPEED = .108, SLOW = 11; // unità al secondo per punto di spinta, e quanto rallenta il volo
  const still = o => { o.lx = o.ly = 0; o.di = 0; };
  function crack(S, o) { o.bub = 0; o.sh = 45; o.stun = 135; o.dizzy = 1; o.tum = 0; o.vy = 13; o.vx = 0; still(o); o.on = -1; ev(S, { e: 'crack', p: o.p, x: o.x, y: o.y + 1.3 }); }
  // Un colpo: d percentuale, b e g spinta nella direzione (dx, dy), (sx, sy) da dove arriva; push = spintarella che non interrompe. Torna 0 niente, 1 preso, 2 parato, 3 rimandato
  function hit(S, o, d, by, w, dx, dy, b, g, sx, sy, q = {}) {
    if (o.dead || S.turn.ph !== 'play' || (o.inv > 0 || o.halo) && !q.sure) return 0; const f = by >= 0 ? S.rob[by] : null; if (f && f !== o && !foe(S, f, o)) return 0;
    if (o.bub && !q.pierce) { o.sh -= d * 1.5 + 1.5; o.vx += (o.x < sx ? -1 : 1) * min(6, 1 + d * .25); if (!q.many) { o.lag = 3; if (q.near && f) f.lag = 4; } ev(S, { e: 'block', p: o.p, x: o.x, y: o.y + 1.3 }); if (o.sh <= 0) crack(S, o); return 2; }
    if (o.guard && !q.pierce && (sx - o.x) * o.face > -.2) { // lo scudo montato sul braccio: nei primi istanti rimanda, poi assorbe scaldandosi
      if (o.gq <= 13) { ev(S, { e: 'parry', p: o.p, x: o.x + o.face, y: o.y + 1.4 }); o.heat = max(0, o.heat - 12); if (q.near && f) { f.stun = 34; f.tum = 0; still(f); f.act = null; f.lag = 6; o.lag = 4; f.vx = (f.x < o.x ? -1 : 1) * 9; f.vy = 6; } return 3; }
      heat(S, o, d * 1.2); o.vx += (o.x < sx ? -1 : 1) * min(5, 1 + d * .2); o.hp[o.guard] -= d * .3; if (o.hp[o.guard] <= 0) off(S, o, o.guard, by); ev(S, { e: 'block', p: o.p, x: o.x + o.face, y: o.y + 1.4 }); return 2; }
    d *= (o.t[1] === 'k' ? .9 : 1) * (head(o, 'E') ? .9 : 1) * (f && f.boost ? 1.3 : 1); let i = sy > o.y + 2.5 ? 5 : (sx - o.x) * o.face < -.3 ? 4 : rnd(S) < .5 ? 2 : 3; if (!ok(o, i)) i = [2, 3, 4, 5].find(j => ok(o, j)) || 0; if (i) { o.hp[i] -= d * .8 * (q.rip || 1); if (o.hp[i] <= 0) off(S, o, i, by); }
    o.pc = min(999, o.pc + d); let v = 0; o.led = o.clb = 0; o.bub = 0; if (o.dizzy) { o.dizzy = 0; o.stun = 0; }
    if (q.push) { o.vx += dx * q.push; if (o.on < 0) o.vy += dy * q.push; if (q.stun) o.stun = max(o.stun, q.stun); } else {
      const same = !q.many && o.stun && o.by === by && o.lm === w + (q.m || ''); o.ln = same ? o.ln + 1 : 1; o.lm = w + (q.m || ''); const kb = kick(S, o, d, b, g) * (q.k || 1) * (same ? 1.45 : 1); v = kb * SPEED; // la stessa mossa ripetuta allontana di più: niente catene infinite
      o.lx = dx * v; o.ly = dy * v; o.vx = o.vy = 0; if (o.on >= 0 && o.ly < 0) o.ly *= -.7; if (o.ly > 1.5 || o.on < 0) o.on = -1; o.air = max(o.air, 1); o.ad = 1; o.di = 1; o.tum = kb >= 80 ? 1 : 0; o.stun = max(7, floor(kb * .4)); o.act = null; o.guard = o.dash = o.jet = 0; if (o.grab >= 0) free(S, o); }
    if (!q.many) { const n = floor(min(11, 3 + d * .45)); o.lag = n; if (f && q.near) f.lag = n; } // un attimo di fermo immagine: si sente il colpo
    if (f && f !== o) { const a = S.st[by]; a.d += d; if (d > a.b) { a.b = d; a.k = w; } if (!q.many) a.h++; o.by = by; o.bt = 420; }
    ev(S, { e: 'dmg', p: o.p, by, d, w, x: o.x, y: o.y + 1.4, dx, dy, v }); return 1;
  }
  function boom(S, x, y, r, d, b, g, by, w) {
    ev(S, { e: 'boom', x, y, r, w }); for (const o of S.rob) { if (o.dead) continue; const dx = o.x - x, dy = o.y + 1.2 - y, l = len(dx, dy); if (l > r + .7) continue; const q = 1 - .4 * min(1, l / (r + .7)), n = l || 1, ux = dx / n * .85, uy = dy / n * .5 + .68, m = len(ux, uy); hit(S, o, d * q * (o.p === by ? .5 : 1), by, w, ux / m, uy / m, b * q, g * q, x, y, { rip: 1.15 }); }
    for (const m of S.mines) if (m.t > 12 && len(m.x - x, m.y - y) < r) m.boom = 1; ball(S, x, y, r, d, by);
  }
  function ball(S, x, y, r, d, p) { // la super sfera: chi la rompe si carica
    const o = S.orb; if (!o || p < 0 || len(o.x - x, o.y - y) > r + .75) return false; o.hp -= d; o.vx += (o.x < x ? -1 : 1) * min(5, d * .4); o.vy += 1.5; o.hit = 8; if (o.hp <= 0) { S.orb = null; S.rob[p].sup = 1; ev(S, { e: 'orbok', p, x: o.x, y: o.y }); } else ev(S, { e: 'orbhit', x: o.x, y: o.y }); return true;
  }

  // ---- mira: verso il nemico più comodo nella direzione della levetta. Levetta ferma = il più vicino, anche alle spalle
  function aim(S, f, range) {
    const b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), sy = (b & 4 ? 1 : 0) - (b & 8 && f.on < 0 ? 1 : 0), still = !sx && !sy, l = len(sx, sy) || 1, dx = still ? f.face : sx / l, dy = still ? 0 : sy / l, wide = still ? -1 : head(f, 'V') ? .1 : head(f, 'I') ? .3 : .45; let best = 1e9, ax = dx, ay = dy;
    const see = (ox, oy, more) => { const d = len(ox, oy) || 1, k = (ox * dx + oy * dy) / d; if (d > range * 1.15 || k < wide) return; const v = d * (2.2 - k) + more; if (v < best) { best = v; ax = ox / d; ay = oy / d; } };
    for (const o of S.rob) if (!o.dead && foe(S, f, o)) see(o.x - f.x, o.y - f.y, 0); if (S.orb) see(S.orb.x - f.x, S.orb.y - f.y - 1.4, 2); if (abs(ax) > .15) f.face = ax > 0 ? 1 : -1; f.ax = ax; f.ay = ay; return [ax, ay];
  }
  const far = f => head(f, 'I') ? 1.2 : 1, near = f => f.t[0] === 'g' ? 1.12 : 1;
  const shot = (S, f, k, ax, ay, v, o) => { S.shots.push({ id: S.id++, k, p: f.p, x: f.x + ax * 1.1, y: f.y + 1.45 + ay * 1.1, vx: ax * v, vy: ay * v, life: 60, wait: 0, ...o }); };
  const touch = (o, x, y, r) => { const dx = max(0, abs(o.x - x) - .72), dy = y < o.y ? o.y - y : y > o.y + 2.4 ? y - o.y - 2.4 : 0; return dx * dx + dy * dy < r * r; };
  function swing(S, f, a, M, W, q = {}) { // la mossa colpisce lungo il braccio, dal corpo alla punta: ogni nemico una volta sola
    const k = 1 + .5 * a.c / 55, dm = M.d * W.p * k * near(f) / (W.n || 1), r = M.r * W.r, y = f.y + 1.3 + M.oy, L = []; for (const s of M.two && M.ox ? [1, -1] : [1]) for (const z of M.ox || M.oy > 1 ? [1, .45] : [1]) L.push([f.x + f.face * s * M.ox * W.r * z, f.y + 1.3 + M.oy * z, r]); if (!(a.got & 256) && L.some(t => ball(S, t[0], t[1], t[2], M.d * W.p * k, f.p))) a.got |= 256; let n = 0;
    for (const o of S.rob) { if (o === f || o.dead || !foe(S, f, o) || a.got & 1 << o.p || !L.some(t => touch(o, ...t))) continue; a.got |= 1 << o.p;
      const b = o.act; if (b && b.m && b.go && o.on >= 0 && f.on >= 0 && !q.many && !o.stun && (f.x - o.x) * o.face > 0) { const N = MOVE[b.m], V = WPN[b.w], A = fr(N.a, V); if (b.q >= A - 3 && b.q < A + N.v) { const e = N.d * V.p * (1 + .5 * b.c / 55), m = max(dm, e), z = min(16, ceil((m + 10) * .5)); ev(S, { e: 'clank', x: (f.x + o.x) / 2, y: y }); for (const [u, i, j] of [[f, dm, e], [o, e, dm]]) if (i - j <= 9) { u.act = null; u.ll = z; u.lag = 3; u.vx = -u.face * 5; } if (f.act !== a) return n; } } // due armi che si incrociano: rimbalzano, a meno che una sia molto più forte
      const s = M.two ? o.x < f.x ? -1 : 1 : f.face, up = a.w === 'R' && M.y > 0, v = hit(S, o, dm, f.p, a.w, up ? .2 * s : M.x * s, up ? .98 : M.y, M.b * W.p * k * (M === MOVE.j ? .76 + min(1, o.pc / 80) * .24 : 1), M.g * W.p * k, f.x, f.y + 1.3, { near: 1, rip: W.rip, pierce: a.w === 'R', m: a.m, ...q }); if (v === 1) n++; if (v === 3) return -1; } return n;
  }
  const fr = (n, W) => max(1, round(n / W.s)), fist = (f, i) => ok(f, i) && !f.hot ? f.t[i] : '.';
  function melee(S, f, i, w, press) { // sceglie la mossa dalla levetta. Fermo = verso il nemico più vicino
    const b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), up = b & 4, dn = b & 8; if (f.on < 0 && f.ju > 0 && up && !sx) { f.y = f.jy; f.on = f.jo; f.vy = 0; f.ju = 0; } const gr = f.on >= 0, run = gr && sx && f.vx * sx > f.sp * .72;
    if (!sx) { let d = 3.6, o = null; for (const q of S.rob) if (q !== f && !q.dead && foe(S, f, q) && abs(q.y - f.y) < 3 && abs(q.x - f.x) < d) { d = abs(q.x - f.x); o = q; } if (o && d > .2) f.face = o.x < f.x ? -1 : 1; } else f.face = sx;
    const m = gr ? sx ? run ? 'D' : 'f' : up ? 'u' : dn ? 'd' : 'j' : sx ? 'a' : up ? 'p' : dn ? 's' : 'n'; f.act = { i, w, m, q: 0, c: 0, go: gr ? 0 : 1, got: 0, ax: f.face, ay: 0 }; S.st[f.p].s++; heat(S, f, WPN[w].h); if (!gr) ev(S, { e: 'use', p: f.p, w, i, m, c: 0 });
  }
  // ---- bracci: ciò che è già partito va avanti da solo
  function acting(S, f) {
    const a = f.act, w = a.w, Q = ACT[w]; a.q++;
    if (w === '!') { // super colpo: un raggio enorme davanti a sé
      f.inv = max(f.inv, 3); f.vx = f.vy = 0; if (a.q >= 34 && a.q < 100 && a.q % 6 === 0 || a.q === 100) for (const o of S.rob) if (!o.dead && foe(S, f, o) && (o.x - f.x) * f.face > -.6 && abs(o.y - f.y) < 2.9) { if (a.q === 100) hit(S, o, 12, f.p, '!', f.face * .85, .53, 80, 1.25, f.x, f.y + 1.3, { sure: 1, pierce: 1 }); else hit(S, o, 3, f.p, '!', f.face * .95, .3, 24, 0, f.x, f.y + 1.3, { sure: 1, pierce: 1, many: 1 }); } if (a.q >= 116) f.act = null; return; }
    if (a.m) { // tocco = colpo svelto, tenendo premuto a terra si carica
      const W = WPN[w], bit = 8 << a.i - 1, held = f.inp & bit; let M = MOVE[a.m], A = fr(M.a, W);
      if (!a.go) { if (a.c) { a.c = min(55, a.c + 1); if (!held || a.q > 90) { a.go = 1; a.q = max(0, A - 5); ev(S, { e: 'use', p: f.p, w, i: a.i, m: a.m, c: a.c / 55 }); } return; } if (held) { if (a.q >= 9) { a.m = BIG[a.m]; a.c = 1; const b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0); if (sx) f.face = sx; } return; } a.go = 1; a.q = min(a.q, A); ev(S, { e: 'use', p: f.p, w, i: a.i, m: a.m, c: 0 }); }
      const n = W.n && a.m !== 'j' ? W.n : 1, V = M.v + (n - 1) * 3; if (w === 'S') f.saw |= bit;
      if (a.q >= A && a.q < A + V) { if (n === 1) swing(S, f, a, M, W); else { const k = floor((a.q - A) / 3), last = k >= n - 1; if ((a.q - A) % 3 === 0 && k < n) a.got &= 256; if (swing(S, f, a, M, { ...W, n: last ? 2 : 4 }, last ? {} : { many: 1, k: .3 }) > 0) ev(S, { e: 'grind', p: f.p, x: f.x + f.face * M.ox * .9, y: f.y + 1.3 + M.oy }); } }
      if (f.act === a && a.q >= A + V + fr(M.e, W)) f.act = null; return; }
    if (w === 'L' && a.q < 10) [a.ax, a.ay] = aim(S, f, 20);
    if ((w === 'P' || w === 'g') && a.q >= Q.a && a.q < Q.a + 5 && f.grab < 0) { const x = f.x + a.ax * 1.6, y = f.y + 1.35 + a.ay * 1.3; for (const o of S.rob) if (o !== f && !o.dead && foe(S, f, o) && o.held < 0 && o.inv <= 0 && !o.halo && !o.led && touch(o, x, y, Q.r)) { free(S, o); o.act = null; o.guard = o.bub = o.dash = o.dizzy = o.stun = o.tum = 0; still(o); f.grab = o.p; o.held = f.p; f.gi = a.i; f.gl = 0; f.gh = 46 + min(60, o.pc * .4); f.act = null; o.by = f.p; o.bt = 420; ev(S, { e: 'grab', p: f.p, o: o.p }); return; } }
    else if (a.q === Q.a) {
      if (w === 'L') { // raggio: il primo nemico sulla linea, l'isola lo ferma
        const x0 = f.x + a.ax, y0 = f.y + 1.45 + a.ay; let best = 22 * far(f), who = null; if (a.ay < 0 && y0 > 0) { const l = -y0 / a.ay, x = x0 + a.ax * l; if (x > F0 && x < F1) best = min(best, l); }
        for (const o of S.rob) { if (o === f || o.dead || !foe(S, f, o)) continue; for (const h of [.6, 1.4, 2.1]) { const ox = o.x - x0, oy = o.y + h - y0, l = ox * a.ax + oy * a.ay, m = abs(ox * a.ay - oy * a.ax); if (l > -.4 && l < best && m < .62) { best = max(0, l - .5); who = o; } } } const b = S.orb; if (b) { const l = (b.x - x0) * a.ax + (b.y - y0) * a.ay; if (l > 0 && l < best && abs((b.x - x0) * a.ay - (b.y - y0) * a.ax) < 1) ball(S, b.x, b.y, 1, Q.d, f.p); }
        ev(S, { e: 'beam', p: f.p, x: x0, y: y0, x2: x0 + a.ax * best, y2: y0 + a.ay * best }); f.vx -= a.ax * 3; if (who) { const v = hit(S, who, Q.d, f.p, w, ...unit(a.ax * .92, a.ay * .7 + .42), Q.b, Q.g, x0, y0, { rip: Q.rip }); if (v === 3) { ev(S, { e: 'beam', p: who.p, x: x0 + a.ax * best, y: y0 + a.ay * best, x2: x0, y2: y0 }); hit(S, f, Q.d, who.p, w, ...unit(-a.ax, .5), Q.b, Q.g, who.x, who.y + 1.4); } }
      } else if (w === 'T') { // scarica: il più vicino, poi salta su un altro
        let o = null, b = 5.4 * far(f); for (const q of S.rob) { const l = len(q.x - f.x, q.y - f.y); if (!q.dead && foe(S, f, q) && l < b && q.inv <= 0 && !q.halo) { b = l; o = q; } } const x0 = f.x + f.face * 1.1, y0 = f.y + 1.5; ball(S, x0 + a.ax * 1.5, y0 + a.ay * 1.5, 1.6, Q.d, f.p);
        if (!o) ev(S, { e: 'zap', x: x0, y: y0, x2: x0 + a.ax * 3, y2: y0 + a.ay * 3 }); else { const go = (q, x, y, k) => { ev(S, { e: 'zap', x, y, x2: q.x, y2: q.y + 1.4 }); if (hit(S, q, Q.d * k, f.p, w, q.x < x ? -.75 : .75, .66, Q.b, Q.g, x, y) === 1) { q.heat = min(99, q.heat + 8); q.lag += 5; } }; go(o, x0, y0, 1); let p = null; b = 4.6; for (const q of S.rob) { const l = len(q.x - o.x, q.y - o.y); if (q !== o && !q.dead && foe(S, f, q) && l < b) { b = l; p = q; } } if (p) go(p, o.x, o.y + 1.4, .7); }
      } else if (w === 'B') { const o = mark(S, f, 11, a), dx = o[0] - f.x, dy = o[1] - f.y - 1.4, t = .5 + abs(dx) * .025, g = 32; shot(S, f, 'B', a.ax * .6, .8, 0, { vx: dx / t, vy: (dy + g / 2 * t * t) / t, life: 80 }); ev(S, { e: 'pop', p: f.p, w }); }
      else if (w === 'A') shot(S, f, 'A', a.ax, a.ay, 31, { life: floor(23 * far(f)) });
    }
    if (a.q >= Q.z) { f.cd[a.i] = Q.cd; f.act = null; }
  }
  const unit = (x, y) => { const l = len(x, y) || 1; return [x / l, y / l]; };
  const mark = (S, f, range, a) => { let b = 1e9, o = null; for (const q of S.rob) { if (q.dead || !foe(S, f, q)) continue; const dx = q.x - f.x, dy = q.y - f.y, l = len(dx, dy) || 1; if (l < range && (dx * a.ax + dy * a.ay) / l > .6 && l < b) { b = l; o = q; } } return o ? [o.x + o.vx * .25, o.y + .8] : [f.x + (abs(a.ax) > .2 ? a.ax : f.face * .5) * 7, max(0, f.y)]; };

  function arms(S, f, press) { // pulsanti: 16 braccio sinistro, 32 destro, 64 spalle
    f.saw = f.act && f.act.w === 'S' ? f.saw : 0; f.jet = f.fix = 0; for (let i = 2; i < 5; i++) { if (f.cd[i] > 0) f.cd[i]--; if (press & 8 << i - 1) f.bf[i] = 9; else if (f.bf[i] > 0) f.bf[i]--; }
    if (f.stun || f.held >= 0 || f.dash || f.led || f.clb || f.ll || S.turn.ph !== 'play') { f.guard = 0; return; } const b = f.inp; let guard = 0;
    if (f.grab >= 0) { f.gl++; if (f.gl > 9 && press & 63) launch(S, f); return; }
    if (f.sup && press & 64 && !f.act) { f.sup = 0; f.act = { i: 4, w: '!', q: 0, c: 0, go: 0, got: 0, ax: f.face, ay: 0 }; ev(S, { e: 'sup', p: f.p, x: f.x, y: f.y + 1.4, f: f.face }); return; }
    if (f.bub && press & 48) { f.bub = 0; f.bf[2] = f.bf[3] = 0; const [ax, ay] = aim(S, f, 2.6); f.act = { i: 1, w: 'g', q: 0, c: 0, go: 0, got: 0, ax, ay }; return; } // scudo + braccio = presa
    if (f.bub) { f.guard = 0; return; }
    for (let i = 2; i < 5; i++) {
      const bit = 8 << i - 1, w = i < 4 ? fist(f, i) : f.t[i], held = b & bit, tap = f.bf[i] > 0; if (i === 4 && (!ok(f, 4) || f.hot)) continue;
      if (w === 'D') { if (held && !f.act) guard = i; else if (f.guard === i && f.gq < 9 && !f.act) { f.bf[i] = 0; melee(S, f, i, w); if (f.act) f.act.go = 1; } continue; } // toccato appena: colpo di scudo
      if (WPN[w]) { if (tap && !f.act) { f.bf[i] = 0; melee(S, f, i, w); } continue; }
      if (w === 'G') { if (held && !f.act) { f.saw |= bit; if (S.tick % 5 === 0) { const [ax, ay] = aim(S, f, 14); shot(S, f, 'G', ax, ay, 27, { vy: ay * 27 + (rnd(S) - .5) * 2.6, life: floor(32 * far(f)) }); heat(S, f, 2.4); if (press & bit) S.st[f.p].s++; ev(S, { e: 'gun', p: f.p, x: f.x + ax * 1.3, y: f.y + 1.45 + ay * 1.3 }); } } continue; }
      if (w === 'F') { if (held && !f.act) { f.saw |= bit; if (S.tick % 4 === 0) { const [ax, ay] = aim(S, f, 4.4); shot(S, f, 'F', ax, ay, 13.5, { vx: ax * 13.5 + f.vx * .5, vy: ay * 13.5 + (rnd(S) - .5) * 4, life: floor(18 * far(f)) }); heat(S, f, 1.75); if (press & bit) S.st[f.p].s++; } } continue; }
      if (w === 'j') { if (held) { f.jet = 1; heat(S, f, .95); f.vy = min(10.5, f.vy + 88 * DT); f.on = -1; } continue; }
      if (w === 'q') { if (held && f.on >= 0) { f.fix = 1; heat(S, f, .6); if (S.tick % 12 === 0) { f.pc = max(0, f.pc - 1.8); for (const k of [2, 3, 4, 5]) if (ok(f, k)) f.hp[k] = min(f.max[k], f.hp[k] + 1); ev(S, { e: 'fix', p: f.p }); } } continue; }
      if (!tap || f.cd[i] || f.act && i < 4) continue; f.bf[i] = 0;
      if (i < 4) { const a = f.act = { i, w, q: 0, c: 0, go: 0, got: 0, ax: f.face, ay: 0 }; { [a.ax, a.ay] = aim(S, f, w === 'L' ? 20 : w === 'A' ? 13 : w === 'B' ? 11 : 4.5); S.st[f.p].s++; heat(S, f, ACT[w].heat); ev(S, { e: 'use', p: f.p, w, i }); if (f.hot) f.act = null; } continue; }
      S.st[f.p].s++; ev(S, { e: 'use', p: f.p, w, i });
      if (w === 'z') { const [ax] = aim(S, f, 18); for (let n = 0; n < 3; n++) shot(S, f, 'z', (ax > 0 ? .35 : -.35), .9, 11, { life: 130, wait: n * 8 }); f.cd[i] = 102; heat(S, f, 30); }
      else if (w === 'o') { const [ax, ay] = aim(S, f, 16), o = mark(S, f, 16, { ax, ay }), g = 26, vy = 21, t = (vy + sqrt(max(0, vy * vy + 2 * g * (f.y + 2.4 - o[1])))) / g; shot(S, f, 'o', 0, 1, 0, { vx: (o[0] - f.x) / t, vy, life: 200, tx: o[0], ty: max(0, o[1] - .8) }); f.cd[i] = 80; heat(S, f, 26); ev(S, { e: 'pop', p: f.p, w }); }
      else if (w === 'm') { const L = S.mines.filter(m => m.p === f.p); if (L.length > 2) S.mines.splice(S.mines.indexOf(L[0]), 1); S.mines.push({ id: S.id++, p: f.p, x: f.x - f.face * .6, y: f.y + .4, vy: 0, on: 0, t: 0, boom: 0 }); f.cd[i] = 40; heat(S, f, 9); }
    }
    if (guard && !f.act && !f.hot) { if (f.guard !== guard) f.gq = 0; f.guard = guard; f.gq++; } else f.guard = 0;
  }
  function launch(S, f) { // lancio: avanti, indietro, in alto o a terra, secondo la levetta
    const o = S.rob[f.grab], b = f.inp, sx = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), T = THROW[b & 4 ? 'u' : b & 8 ? 'd' : sx && sx !== f.face ? 'b' : 'f'], pin = f.gi !== 1 ? 1.04 : 1, s = f.face; free(S, f); o.x = f.x + s * (T[1] < 0 ? -1.2 : 1.3); o.y = max(o.y, f.y + .3); f.cd[f.gi] = 24; f.ll = 12; hit(S, o, T[0] * pin, f.p, 'P', s * T[1], T[2], T[3] * pin, T[4] * pin, f.x, f.y + 1.3, { sure: 1, pierce: 1 }); if (T[1] < 0) f.face = -s; ev(S, { e: 'throw', p: f.p });
  }

  // ---- corpo: passo, salto, scudo e schivate, bordo dell'isola, voli
  const ground = (x, m = .3) => x > F0 - m && x < F1 + m;
  function land(S, f, y0) { // dove poggia dopo il passo da y0 a f.y: 0 isola, 1... piattaforma, -1 in aria
    if (f.vy + f.ly > 0) return -1; if (f.y <= 0 && y0 > -.12 && ground(f.x)) { f.y = 0; return 0; } if (f.drop <= 0) for (let i = 0; i < S.plat.length; i++) { const p = S.plat[i]; if (f.y <= p.y && y0 >= p.y - .05 && f.x > p.x0 - .35 && f.x < p.x1 + .35) { f.y = p.y; return i + 1; } } return -1;
  }
  function ledge(S, f, b, press) { // appeso al bordo: su salta, verso l'isola o colpisci per salire, giù o via per lasciarsi
    const s = f.led; f.lt++; f.x = s < 0 ? F0 - .75 : F1 + .75; f.y = HANG; f.vx = f.vy = 0; still(f); f.face = -s; const inn = s < 0 ? 2 : 1, away = 3 - inn; if (f.lt < 9) return;
    if (press & 4) { f.led = 0; f.lc = 26; f.vy = f.jp * 1.04; f.vx = -s * 3.5; f.jh = 1; f.inv = max(f.inv, 6); ev(S, { e: 'jump', p: f.p, x: f.x, y: f.y, two: 0 }); } else if (press & (inn | 128 | 16 | 32)) { f.led = 0; f.lc = 26; f.clb = 12; f.dx = press & 128 ? 3.4 : 1; if (press & 48) f.bf[press & 16 ? 2 : 3] = 22; f.inv = max(f.inv, press & 128 ? 24 : 13); } else if (press & (8 | away) || f.lt > 260) { f.led = 0; f.lc = 34; }
  }
  function body(S, f, press) {
    const b = f.inp, B = BASE[f.t[0]], play = S.turn.ph !== 'intro'; for (const k of ['stun', 'inv', 'dcd', 'drop', 'jb', 'bt', 'boost', 'gt', 'lc', 'xb', 'll', 'ju']) if (f[k] > 0) f[k] = max(0, f[k] - 1); if (!f.stun) { if (f.on >= 0) f.tum = 0; f.dizzy = 0; } if (f.stun && press & 128) f.xb = 14;
    if (f.halo > 0) { f.halo--; f.y = max(8.4, f.y - .12); f.vx = f.vy = 0; if (f.halo < 150 && press || !f.halo) { f.halo = 0; f.inv = 90; f.gt = 6; f.on = -1; } else return; }
    if (f.hot) { f.hot--; f.heat = f.hot / 110 * 100; } else if (f.hc > 0) f.hc--; else f.heat = max(0, f.heat - f.cool * DT); if (!f.bub) f.sh = min(100, f.sh + .22);
    if (f.held >= 0) { const q = S.rob[f.held]; f.x = q.x + q.face * 1.55; f.y = q.y + .25; f.vx = q.vx; f.vy = 0; f.on = -1; still(f); if (press) q.gh -= 5; return; }
    if (f.led) return ledge(S, f, b, press); if (f.clb > 0) { f.clb--; if (f.clb >= 6) f.y = HANG * (f.clb - 6) / 6; else { f.y = 0; const x = f.x < 14 ? F0 + f.dx : F1 - f.dx; f.x += (x - f.x) / (f.clb + 1); } f.vx = f.vy = 0; f.on = f.clb ? -1 : 0; return; }
    const can = !f.stun && !f.ll && play && !f.dash && !(f.act && f.act.w === '!'), dir = can ? (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0) : 0, low = S.rule === 2 ? .58 : 1; if (f.on > 0) { const p = S.plat[f.on - 1]; f.x += p.v * DT; } if (f.on >= 0) { f.air = B.air; f.ad = 1; f.gt = 7; f.lg = 0; }
    // scudo: fermo a terra una bolla che si consuma; con la levetta si rotola, in giù si schiva sul posto; in aria uno scatto con cui si può rientrare
    f.bub = 0; if (can && !f.act && !f.guard && f.grab < 0) {
      if (f.on >= 0) { if (b & 128 && f.dcd <= 0) { const go = press & 3 ? dir : press & 128 ? dir : 0; if (go) { f.dash = 19; f.dk = 1; f.dx = go * 15.5; f.dy = 0; f.inv = 14; f.dcd = 24; f.rush = 0; f.face = go; ev(S, { e: 'dash', p: f.p, x: f.x, y: f.y }); } else if (press & 8 || press & 128 && b & 8) { f.dash = 20; f.dk = 2; f.dx = 0; f.dy = 0; f.inv = 16; f.dcd = 26; ev(S, { e: 'dash', p: f.p, x: f.x, y: f.y }); } else if (!(press & 4) && f.sh > 6) { f.bub = 1; f.sh -= .4; if (f.sh <= 6) return crack(S, f); } } }
      else if (press & 128 && f.dcd <= 0) { const dy = (b & 4 ? 1 : 0) - (b & 8 ? 1 : 0), l = len(dir, dy); if (l && f.ad) { f.ad = 0; f.dash = 11; f.dk = 3; f.dx = dir / l * 23; f.dy = dy / l * 21; f.inv = 12; f.dcd = 16; f.rush = 0; if (dir) f.face = dir; } else { f.dash = 1; f.dk = 2; f.inv = 18; f.dcd = 42; } ev(S, { e: 'dash', p: f.p, x: f.x, y: f.y }); }
    }
    const a = f.act, slow = f.bub ? 0 : (f.guard ? .45 : a ? a.m ? f.on < 0 ? .95 : a.m === 'D' ? 1 : a.c || a.go ? .12 : .7 : a.w === 'L' ? .3 : f.on < 0 ? .9 : .55 : f.saw ? .8 : f.fix ? .15 : 1) * (f.grab >= 0 ? .5 : 1), sp = f.sp * slow;
    if (f.dash > 0) { f.dash--; if (f.dk === 1) { f.vx = f.dx * min(1, f.dash / 7 + .15); if (!f.dash) f.vx = 0; } else if (f.dk === 3) { still(f); f.vx = f.dx; f.vy = f.dy; f.on = f.dy > 0 ? -1 : f.on; if (!f.dash) { f.vx *= .42; f.vy *= .42; } } else f.vx *= .8; if (head(f, 'H') && f.dk !== 2) for (const o of S.rob) if (o !== f && !o.dead && foe(S, f, o) && !(f.rush & 1 << o.p) && touch(o, f.x + f.face * .9, f.y + 1.5, .8)) { f.rush |= 1 << o.p; hit(S, o, 9, f.p, 'H', f.face * .8, .6, 44, .78, f.x, f.y + 1.4, { near: 1 }); } }
    if (!(f.dash > 0 && f.dk === 3)) {
      const ac = (f.on >= 0 ? B.ac : 46) * DT, fr = (f.on >= 0 ? B.fr : 8) * DT, want = (a && a.m === 'D' && a.go ? f.face * 1.12 : dir) * sp; if (f.dash > 0) { /* rotola */ } else if (f.stun) { const k = (f.on >= 0 ? f.tum ? 30 : B.fr * .6 : 9) * DT; if (f.on >= 0) f.lx = f.lx > 0 ? max(0, f.lx - k) : min(0, f.lx + k); f.vx = f.vx > 0 ? max(0, f.vx - k) : min(0, f.vx + k); if (!f.dizzy && f.on < 0) f.vx += ((b & 2 ? 1 : 0) - (b & 1 ? 1 : 0)) * 9 * DT; } // anche volando la levetta sposta un po' la traiettoria
      else if (want && abs(f.vx) <= sp + 1.6) f.vx = f.vx < want ? min(want, f.vx + ac) : max(want, f.vx - ac); else { f.vx = f.vx > 0 ? max(0, f.vx - fr) : min(0, f.vx + fr); if (dir && dir * f.vx < 0) f.vx += dir * ac; }
      if (dir && !a && !f.guard && !f.bub && f.grab < 0 && !f.dash) f.face = dir;
      if (can && press & 4) f.jb = 7; if (can && f.jb && f.grab < 0 && !f.dash) { const side = f.t[0] === 'r' && f.on < 0 && f.y < -.3 && f.y > -5 ? abs(f.x - F0 + .75) < .3 ? -1 : abs(f.x - F1 - .75) < .3 ? 1 : 0 : 0; if (f.gt || side || f.air > 0) { if (!f.gt && !side) f.air--; f.vy = f.jp * (f.gt ? 1 : .93) * (low < 1 ? .86 : 1); if (side) f.vx = side * 5; else if (!f.gt && dir) f.vx = dir * max(abs(f.vx) * .6, sp * .8); ev(S, { e: 'jump', p: f.p, x: f.x, y: f.y, two: f.gt ? 0 : 1 }); if (f.gt) { f.ju = 5; f.jy = f.y; f.jo = max(0, f.on); } f.gt = f.jb = 0; f.on = -1; f.jh = 1; f.bub = 0; } }
      if (f.jh && !(b & 4)) { if (f.vy > 0 && !f.stun) f.vy *= .55; f.jh = 0; } if (f.vy <= 0) f.jh = 0; if (can && press & 8 && f.on > 0 && !(b & 128)) { f.drop = 12; f.on = -1; f.gt = 0; } if (can && press & 8 && f.on < 0 && f.vy < 5 && !f.drop) f.vy = min(f.vy, -17);
      { const l = len(f.lx, f.ly), k = l <= SLOW * DT ? 0 : 1 - SLOW * DT / l; f.lx *= k; f.ly *= k; } f.vy -= (f.stun && f.tum ? 21 : 45) * low * DT; if (f.t[0] === 'h' && can && b & 4 && f.vy < -4.5) f.vy = -4.5; f.vy = max(f.stun && f.tum ? -8.5 : -20, f.vy);
    }
    const y0 = f.y, vy = f.vy + f.ly, vx = f.vx + f.lx, was = f.on; f.x += vx * DT; f.y += vy * DT; const lo = F0 - .75, hi = F1 + .75;
    if (f.y < -.12 && f.y > -DEEP - 2.2 && f.x > lo && f.x < hi) { const g = min(f.x - lo, hi - f.x), u = f.y + DEEP + 2.2; if (g < u + .4) { f.x = f.x < 14 ? lo : hi; if (f.tum && abs(vx) > 9) { ev(S, { e: 'wall', p: f.p, x: f.x, y: f.y + 1.2, v: abs(vx) }); if (f.xb) { f.stun = f.tum = 0; f.vx = f.vy = 0; still(f); f.inv = 18; } else { f.vx *= -.6; f.lx *= -.6; } } else f.vx = f.lx = 0; } else { f.y = -DEEP - 2.2; f.vy = min(0, f.vy); f.ly = min(0, f.ly); } } // fianchi e fondo dell'isola
    if (f.on < 0 && !f.stun && !f.lc && !f.act && f.dash <= 0 && vy < 4 && !(b & 8) && f.y < -.5 && f.y > -3.1) { const s = f.x < 14 ? -1 : 1; if (abs(f.x - (s < 0 ? lo : hi)) < .9 && !(b & (s < 0 ? 1 : 2)) && !S.rob.some(o => !o.dead && o.led === s)) { f.led = s; f.lt = 0; f.vx = f.vy = 0; still(f); f.air = B.air; f.ad = 1; f.saw = f.jet = 0; if (f.lg++ < 2) f.inv = max(f.inv, 34); ev(S, { e: 'ledge', p: f.p, x: s < 0 ? F0 : F1, y: 0 }); return; } }
    f.on = land(S, f, y0); if (f.on >= 0) { if (f.tum && f.stun && vy < -11) { if (f.xb) { f.stun = f.tum = 0; f.vx = 0; f.vy = 0; still(f); f.inv = 20; ev(S, { e: 'tech', p: f.p, x: f.x, y: f.y }); } else { f.vy = -vy * .42; f.ly = 0; f.lx *= .7; f.on = -1; ev(S, { e: 'thud', p: f.p, x: f.x, y: f.y, v: -vy }); } } else { f.vy = f.ly = 0; if (was < 0 && f.act && f.act.m) { f.act = null; f.ll = 7; } if (was < 0 && vy < -9) ev(S, { e: 'land', p: f.p, x: f.x, y: f.y }); } }
    if (f.x < BOX.x0) kill(S, f, 'x0'); else if (f.x > BOX.x1) kill(S, f, 'x1'); else if (f.y < BOX.y0) kill(S, f, 'y0'); else if (f.y > BOX.y1 && (f.stun || f.ly > 3)) kill(S, f, 'y1'); else if (f.y > BOX.y1) { f.y = BOX.y1; f.vy = min(0, f.vy); }
  }

  // ---- colpi in volo, mine, pezzi da raccogliere, super sfera
  const rock = (x, y) => y <= .1 && y > -DEEP && x > F0 && x < F1;
  function fly(S) {
    for (const s of S.shots) {
      const own = S.rob[s.p]; if (s.wait > 0) { s.wait--; if (own.dead || !ok(own, 4)) { s.life = 0; continue; } s.x = own.x; s.y = own.y + 2.3; if (!s.wait) ev(S, { e: 'pop', p: s.p, w: s.k }); continue; }
      s.life--; const x0 = s.x, y0 = s.y, bad = o => !own || foe(S, own, o);
      if (s.k === 'B') s.vy -= 32 * DT; else if (s.k === 'o') s.vy -= 26 * DT; else if (s.k === 'F') { s.vx *= .955; s.vy = s.vy * .955 + .12; }
      else if (s.k === 'z' && s.life < 118) { let o = null, b = 22; for (const q of S.rob) { const l = len(q.x - s.x, q.y + 1.2 - s.y); if (!q.dead && !q.halo && bad(q) && l < b) { b = l; o = q; } } if (o) { const dx = o.x - s.x, dy = o.y + 1.2 - s.y, l = len(dx, dy) || 1, k = .085; let vx = s.vx + (dx / l * 14 - s.vx) * k, vy = s.vy + (dy / l * 14 - s.vy) * k; const v = len(vx, vy) || 1, m = min(15, v + .5); s.vx = vx / v * m; s.vy = vy / v * m; } }
      s.x += s.vx * DT; s.y += s.vy * DT; let end = s.life <= 0, bang = end && (s.k === 'B' || s.k === 'z' || s.k === 'o'); if (own && !(s.got & 256) && ball(S, s.x, s.y, .25, s.k === 'G' ? 1.8 : s.k === 'F' ? 1.2 : s.k === 'A' ? 8 : 0, s.p)) { if (s.k === 'F') s.got = (s.got || 0) | 256; else { end = true; bang = s.k !== 'G' && s.k !== 'A'; } }
      if (!end) for (const o of S.rob) { if (o.p === s.p || o.dead || !bad(o) || o.inv > 0 || o.halo || !touch(o, s.x, s.y, s.k === 'F' ? .55 : s.k === 'G' ? .15 : .35) || s.k === 'F' && s.got & 1 << o.p) continue; const l = len(s.vx, s.vy) || 1, ux = s.vx / l, uy = s.vy / l;
        if (o.guard && (s.x - o.x) * o.face > -.2 && o.gq <= 13) { hit(S, o, 1, s.p, s.k, 0, 0, 0, 0, s.x, s.y); s.p = o.p; s.vx *= -1.15; s.vy = s.k === 'B' ? 6 : -s.vy; s.life = max(s.life, 40); s.got = 0; end = bang = false; break; }
        if (s.k === 'G') { hit(S, o, 2.4, s.p, 'G', ux, .25, 0, 0, x0, y0, { many: 1, push: 1.9 }); end = true; } else if (s.k === 'F') { s.got = (s.got || 0) | 1 << o.p; hit(S, o, 1.9, s.p, 'F', ux, .25, 0, 0, x0, y0, { many: 1, push: 1.6, stun: 5 }); o.heat = min(99, o.heat + 2.4); if (o.guard || o.bub) end = true; }
        else if (s.k === 'A') { end = true; if (hit(S, o, 8, s.p, 'A', 0, 1, 20, 0, x0, y0) === 1 && !own.dead) { const dx = own.x - o.x, dy = own.y - o.y, d = len(dx, dy) || 1, v = min(24, 7 + d * 1.9); still(o); o.stun = 26; o.vx = dx / d * v; o.vy = dy / d * v * .7 + 7; o.on = -1; o.act = null; o.guard = 0; ev(S, { e: 'hook', p: s.p, o: o.p }); } }
        else bang = end = true; if (end) break; }
      const floor_ = rock(s.x, s.y), p = S.plat.find(p => s.x > p.x0 && s.x < p.x1 && (y0 - p.y) * (s.y - p.y) <= 0);
      if (s.k === 'A' && !end && (floor_ || p) && !own.dead && own.held < 0) { const dx = s.x - own.x, dy = s.y - own.y - 1.2, d = len(dx, dy) || 1; if (d > 2) { still(own); own.vx = dx / d * 21; own.vy = dy / d * 19 + 6; own.on = -1; own.air = max(own.air, 1); own.led = 0; ev(S, { e: 'reel', p: s.p }); } end = true; }
      if (s.k === 'B' && !end) { if (floor_ && s.vy < 0 && y0 > 0 || p && s.vy < 0) { s.y = p && !floor_ ? p.y + .12 : .12; s.vy *= -.45; s.vx *= .7; } else if (floor_) s.vx *= -.6; }
      else if (floor_ || s.k === 'o' && p && s.vy < 0) { end = true; bang = bang || s.k === 'z' || s.k === 'o'; } if (s.y < -8 || s.x < -9 || s.x > 37) { end = true; bang = false; }
      if (bang) { if (s.k === 'o') boom(S, s.x, max(.2, s.y), 2.7, 17, 52, .98, s.p, 'o'); else if (s.k === 'B') boom(S, s.x, s.y, 2.4, 12, 46, .85, s.p, 'B'); else boom(S, s.x, s.y, 1.2, 4, 30, .5, s.p, 'z'); } if (end) s.life = -1;
    }
    S.shots = S.shots.filter(s => s.life > 0); const fall = (o, r) => { const y0 = o.y; o.y += o.vy * DT; if (o.vy < 0) { if (o.y <= 0 && y0 > -.3 && ground(o.x, 0)) { o.y = 0; o.on = 1; } else for (let i = 0; i < 3; i++) { const p = S.plat[i]; if (o.y <= p.y && y0 >= p.y - .02 && o.x > p.x0 - r && o.x < p.x1 + r) { o.y = p.y; o.on = i + 2; } } } };
    for (const m of S.mines) { m.t++; if (!m.on) { m.vy -= 40 * DT; fall(m, 0); if (m.y < -8) m.t = 9999; } else if (m.on > 1) m.x += S.plat[m.on - 2].v * DT; const f = S.rob[m.p]; if (m.t > 30) for (const o of S.rob) if (!o.dead && foe(S, f, o) && touch(o, m.x, m.y + .3, .75)) m.boom = 1; if (m.boom || m.t === 1500) m.boom = 2; }
    const go = S.mines.filter(m => m.boom === 2); S.mines = S.mines.filter(m => m.boom !== 2 && m.t < 1500); for (const m of go) boom(S, m.x, m.y + .3, 2.1, 14, 54, .86, m.p, 'm');
    for (const l of S.loot) { l.age++; l.life--; if (!l.on) { l.vy = l.par ? max(-3.4, l.vy - 20 * DT) : l.vy - 34 * DT; l.x += l.vx * DT; fall(l, .2); if (l.on && l.vy < -7 && !l.par) { l.vy *= -.35; l.vx *= .5; l.on = 0; } else if (l.on) l.par = 0; if (l.y < -8) l.life = 0; } else if (l.on > 1) l.x += S.plat[l.on - 2].v * DT;
      if (l.age > 24) for (const f of S.rob) { if (f.dead || f.stun || f.halo || abs(f.x - l.x) > 1.25 || l.y > f.y + 2.4 || l.y < f.y - .9) continue; const c = l.t === '+' || l.t === '*' ? l.t : RSIM.PART[l.t].cat, i = c === 'a' ? !ok(f, 2) ? 2 : !ok(f, 3) ? 3 : 0 : c === 's' ? ok(f, 4) ? 0 : 4 : c === 'h' ? ok(f, 5) ? 0 : 5 : 0; if (c === '+') { f.pc = max(0, f.pc - 40); for (const k of [2, 3, 4, 5]) if (ok(f, k)) f.hp[k] = f.max[k]; } else if (c === '*') { f.boost = 420; f.heat = f.hot = 0; } else if (i) { f.t[i] = l.t; f.hp[i] = f.max[i] = LIMB[l.t] * .8; f.cd[i] = 10; } else continue; l.life = 0; ev(S, { e: 'loot', p: f.p, t: l.t, x: l.x, y: l.y }); break; } }
    S.loot = S.loot.filter(l => l.life > 0);
    const o = S.orb; if (o) { o.t++; if (o.hit) o.hit--; if (o.t % 50 === 1) { o.ax = (6 + rnd(S) * 16 - o.x) * .5; o.ay = (3 + rnd(S) * 5 - o.y) * .6; } o.vx += (o.ax - o.vx) * .03; o.vy += (o.ay - o.vy) * .03; o.x = max(3, min(25, o.x + o.vx * DT)); o.y = max(1.6, min(9.5, o.y + o.vy * DT)); if (o.t > 1500) S.orb = null; }
  }

  // ---- un tick
  function step(S, cmds = []) {
    for (const c of cmds) { const f = S.rob[c[1]]; if (f && c[2] === 0) f.inp = c[3]; } S.tick++; const T = S.turn, R4 = S.rule === 4; for (const f of S.rob) { f.px = f.x; f.py = f.y; }
    const mv = S.plat[2]; mv.x0 += mv.v * DT; mv.x1 += mv.v * DT; if (mv.x1 > 18.6 && mv.v > 0 || mv.x0 < 9.4 && mv.v < 0) mv.v = -mv.v;
    if (T.ph === 'play') { if (--T.t <= 0) late(S);
      if (--S.crate <= 0) { S.crate = R4 ? 170 + floor(rnd(S) * 60) : 560 + floor(rnd(S) * 260); const L = '+*+MSRPDLGTFBAzomjq', w = L[floor(rnd(S) * L.length)], x = F0 + 1.2 + rnd(S) * (F1 - F0 - 2.4); S.loot.push({ id: S.id++, t: w, x, y: 14, vx: 0, vy: 0, on: 0, life: 1100, age: 0, par: 1 }); ev(S, { e: 'crate', x, t: w }); }
      if (!S.orb && !S.sud && !S.rob.some(f => f.sup || f.act && f.act.w === '!') && --S.orbt <= 0) { S.orbt = R4 ? 1100 : 2100 + floor(rnd(S) * 900); S.orb = { x: 14, y: 9.5, vx: 0, vy: 0, ax: 0, ay: -3, hp: 26, t: 0, hit: 0 }; ev(S, { e: 'orb' }); }
      if (S.sud && T.t < 3240 && T.t % 45 === 0) S.shots.push({ id: S.id++, k: 'o', p: -1, x: F0 + rnd(S) * (F1 - F0), y: 15, vx: 0, vy: -4, life: 240, wait: 0 }); // morte improvvisa: piovono bombe
    } else if (T.ph === 'intro' && --T.t <= 0) { T.ph = 'play'; T.t = TIME; ev(S, { e: 'go' }); }
    for (const f of T.t % 2 ? S.rob.slice() : S.rob.slice().reverse()) { // l'ordine si alterna: nessun posto è avvantaggiato quando ci si colpisce nello stesso istante
      const press = f.inp & ~f.old; f.old = f.inp; if (f.dead) { if (f.lives > 0 && T.ph === 'play' && --f.back <= 0) { const l = S.rob.filter(o => o.halo).length, n = S.rob[f.p] = fresh(S, f.p, 14 + (l % 2 ? 3 : -3) * (l ? 1 : 0), 13, f); n.on = -1; n.halo = 240; ev(S, { e: 'back', p: f.p }); } continue; }
      if (f.lag > 0) { if (!--f.lag && f.di) { f.di = 0; const b = f.inp, x = (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), y = (b & 4 ? 1 : 0) - (b & 8 ? 1 : 0), v = len(f.lx, f.ly), l = len(x, y); if (l && v) { const ux = f.lx / v, uy = f.ly / v, t = (ux * y - uy * x) / l * .325, m = sqrt(1 + t * t); f.lx = (ux - uy * t) / m * v; f.ly = (uy + ux * t) / m * v; } } // con la levetta si piega la traiettoria, fino a 18 gradi
        for (let i = 2; i < 5; i++) if (press & 8 << i - 1) f.bf[i] = 12; if (press & 4) f.jb = 10; if (press & 128) f.xb = 14; continue; }
      if (T.ph !== 'intro') { if (f.act) { if (f.stun || f.hot && f.act.w !== '!' && f.act.w !== 'g' && !f.act.m || f.held >= 0 || f.led) f.act = null; else acting(S, f); } arms(S, f, press); } body(S, f, press);
    }
    for (const f of S.rob) if (f.grab >= 0) { const o = S.rob[f.grab]; if (f.dead || f.stun || o.dead || f.gi > 1 && !ok(f, f.gi)) free(S, f); else if (--f.gh <= 0) { free(S, f); f.ll = 16; o.stun = 6; o.vx = f.face * 7; o.vy = 7; f.vx = -f.face * 5; } }
    for (let i = 0; i < S.n; i++) for (let j = i + 1; j < S.n; j++) { const a = S.rob[i], b = S.rob[j]; if (a.dead || b.dead || a.held >= 0 || b.held >= 0 || a.inv || b.inv || a.led || b.led || a.halo || b.halo || abs(a.y - b.y) > 1.9) continue; const d = b.x - a.x, g = 1.25 - abs(d); if (g > 0) { const s = (d === 0 ? (i % 2 ? 1 : -1) : d > 0 ? 1 : -1) * min(.07, g / 2); a.x -= s; b.x += s; } }
    fly(S); if (T.ph === 'play') finish(S); return S;
  }
  const teams = S => [...new Set(S.rob.filter(f => f.lives > 0).map(f => f.team))];
  function late(S) { // tempo scaduto: chi ha meno vite esce. Se sono pari, morte improvvisa col 300 per cento
    const v = t => S.rob.reduce((n, f) => n + (f.team === t ? f.lives : 0), 0), L = teams(S), top = max(...L.map(v)), out = f => { free(S, f); f.dead = S.tick; f.lives = 0; f.act = null; f.led = f.halo = 0; S.order.push(f.p); }; S.turn.t = 3600;
    if (S.sud) { S.rob.filter(f => f.lives > 0).sort((a, b) => b.pc - a.pc || a.p - b.p).slice(0, -1).forEach(out); return; } S.rob.filter(f => f.lives > 0 && v(f.team) < top).sort((a, b) => a.lives - b.lives || b.pc - a.pc || a.p - b.p).forEach(out); if (teams(S).length < 2) return;
    S.sud = 1; S.orb = null; S.shots = []; S.mines = []; const P = SPOT(S.n); S.rob.forEach((f, p) => { if (f.lives > 0) { free(S, f); const n = S.rob[p] = fresh(S, p, P[p], 0, f); n.lives = 1; n.pc = 300; } }); ev(S, { e: 'sudden' });
  }
  function finish(S) {
    const L = teams(S); if (L.length > 1) return; const w = L.length ? L[0] : S.rob[S.order[S.order.length - 1]].team; S.over = S.tick; S.turn.ph = 'end'; S.rob.forEach(f => { S.st[f.p].w = f.lives; });
    if (S.mode === 't' || S.n === 2) S.ranks = S.rob.map(f => f.team === w ? 0 : 1); else { const o = [...S.rob.filter(f => f.lives > 0).map(f => f.p), ...S.order.slice().reverse()]; S.ranks = S.rob.map(f => o.indexOf(f.p)); } ev(S, { e: 'over', w });
  }
  return { TPS, DT, W, F0, F1, DEEP, BOX, TIME, LIVES, KEYS, BASE, LIMB, ACT, MOVE, WPN, fist, RULES, MAPS, PRESETS: RSIM.PRESETS, create, step, copy, aim, ok, head, foe, len, ground };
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

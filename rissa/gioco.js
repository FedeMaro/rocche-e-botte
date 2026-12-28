// Rissa Robot: iscrizione per la rete e bot. Il bot gira solo da chi ospita e manda gli stessi pulsanti di una persona, quindi qui il caso del browser va bene.
const SBOT = (S, p, B, eta, add) => {
  const K = SSIM.KEYS, f = S.rob[p], { abs, sign, min, max, random, hypot } = Math, { F0, F1 } = SSIM, send = b => { if (b !== B.b) { B.b = b; add(0, b, 0); } }; if (B.b === undefined) { B.b = f ? f.inp : 0; B.tap = {}; B.at = 0; }
  if (!f || f.dead || S.turn.ph !== 'play') return send(0); const now = S.tick, foes = S.rob.filter(o => !o.dead && !o.halo && SSIM.foe(S, f, o)), mid = 14, prev = B.b; let b = 0, go = 0;
  const tap = (k, gap = 5) => { if (now >= (B.tap[k] || 0)) { b |= k; if (prev & k) { B.tap[k] = now + gap; } } }, bit = i => 8 << i - 1, dirs = () => { if (go > 0) b |= K.R; else if (go < 0) b |= K.L; }, arms = [2, 3, 4].filter(i => SSIM.ok(f, i)), has = s => arms.some(i => s.includes(f.t[i]));
  if (f.halo) { if (f.halo < 120) tap(K.D, 20); return send(b); } if (f.led) { if (B.led !== f.lt - 1) B.wait = 12 + random() * 28; B.led = f.lt; if (f.lt > B.wait) tap(random() < .45 ? K.U : random() < .6 ? K.X : f.led < 0 ? K.R : K.L, 9); return send(b); }
  if (f.stun) { go = f.x < mid ? 1 : -1; dirs(); if (f.y < 3 && f.vy < -8 && random() < .06) b |= K.X; return send(b); }
  // fuori dall'isola: rientrare viene prima di tutto
  const inn = f.x < mid ? 1 : -1, out = f.x < F0 - .4 || f.x > F1 + .4, gap = max(F0 - f.x, f.x - F1);
  if (out && f.on < 0) { go = inn; if (f.y < 1.2 && gap < .75) go = f.y < -3 ? 0 : inn; if (has('j') && !f.hot && f.y < 2 && f.vy < 4) b |= K.S; else if (f.vy < -1 && (f.y < .5 || gap > 4)) { if (f.air > 0) tap(K.U, 4); else if (f.ad && !f.dcd && (f.y < -1.4 || gap > 4.5 && f.y < 2)) { b |= K.U; if (!(prev & K.X)) b |= K.X; } } else if (prev & K.U && f.vy > 0) b |= K.U; const t = foes.find(o => abs(o.x - f.x) < 3 && abs(o.y - f.y) < 2); if (t && random() < .1) tap(bit(random() < .5 ? 2 : 3), 9); dirs(); return send(b); }
  if (!foes.length) { go = abs(f.x - mid) > 2 ? sign(mid - f.x) : 0; dirs(); return send(b); }
  if (now >= B.at) { // ogni tanto ripensa: chi colpire, cosa raccogliere, quanto rischiare
    B.at = now + 8 + random() * 10; const far = o => hypot(o.x - f.x, (o.y - f.y) * 1.3); B.o = foes.sort((a, b) => far(a) - a.pc * .02 - far(b) + b.pc * .02)[0].p; B.luck = random(); B.shy = random();
    const lack = [2, 3].some(i => !SSIM.ok(f, i)), L = S.loot.filter(l => l.on && far(l) < 9 && (l.t === '*' || l.t === '+' && f.pc > 40 || lack && 'MSRPDLGTFBA'.includes(l.t) || !SSIM.ok(f, 4) && 'zomjq'.includes(l.t))); B.l = L.length ? L.sort((a, b) => far(a) - far(b))[0].id : 0; B.orb = !!S.orb && random() < .75;
  }
  const o = S.rob[B.o] && foes.includes(S.rob[B.o]) ? S.rob[B.o] : foes[0], l = S.loot.find(q => q.id === B.l), orb = B.orb && S.orb, G = l || orb || o, dx = o.x - f.x, dy = o.y - f.y, d = hypot(dx, dy), side = sign(dx) || 1, warm = f.hot > 0 || f.heat > 84;
  if (f.grab >= 0) { if (f.gl > 10 + B.shy * 14) { const to = f.x < mid ? -1 : 1, q = random(); if (o.pc < 45 && q < .4) tap(K.U); else if (o.pc < 30) tap(K.D); else { go = to; dirs(); } } return send(b); }
  if (f.sup) { if (abs(dy) < 2.2 && abs(dx) < 17) { go = sign(dx) === f.face ? 0 : side; if (!go) tap(K.S); dirs(); return send(b); } }
  // dove andare
  let want = l ? l.x : orb ? orb.x - side * .8 : warm ? f.x - side * 5 : !has('GLBTFA') || has('MSRP') && B.shy < .75 ? o.x - side * 1.5 : has('FT') ? o.x - side * 3 : o.x - side * (6 + B.shy * 3); const off = o.x < F0 - .5 || o.x > F1 + .5; if (off && !l && !orb) want = o.x < mid ? F0 + 1.3 : F1 - 1.3; want = max(F0 + .8, min(F1 - .8, want)); if (abs(want - f.x) > .5) go = sign(want - f.x);
  const ty = l ? l.y : orb ? orb.y - 1.6 : dy + f.y; if (f.on < 0) { if (prev & K.U && f.vy > 2) b |= K.U; else if (ty > f.y + 1.6 && f.vy < 2 && f.air > 0 && abs(G.x - f.x) < 4 && B.luck < .5) tap(K.U, 9); else if (ty < f.y - 2.5 && f.vy < 0 && B.luck < .3) tap(K.D, 20); } else { if (ty > f.y + 1.6 && abs(G.x - f.x) < 5 && (l || orb || B.luck < .7)) tap(K.U, 12); else if (d < 4 && B.luck > .9) tap(K.U, 20); if (ty < f.y - 1.6 && f.on > 0 && abs(G.x - f.x) < 6 && B.luck < .7) tap(K.D, 10); }
  // difendersi: scudo, rotolata o parata se arriva qualcosa
  const sw = foes.find(q => q.act && (q.act.go || !q.act.m) && q.act.q < 8 && hypot(q.x - f.x, q.y - f.y) < (q.act.w === 'L' ? 14 : 3.2)), sh = S.shots.find(s => (s.p < 0 || s.p !== p && SSIM.foe(S, f, S.rob[s.p])) && hypot(s.x - f.x, s.y - f.y - 1.2) < 3.6 && s.k !== 'F'), id = sw ? 'a' + sw.p + sw.act.i + (now >> 5) : sh ? 's' + sh.id : ''; if (id && B.seen !== id) { B.seen = id; const r = random(); B.def = B.bub = B.roll = 0; if (has('D') && r < .4) B.def = now + 26; else if (r < .62) B.bub = now + 10 + random() * 16; else if (r < .76) B.roll = now + 3; }
  if (now < B.roll) { go = f.x < F0 + 5 ? 1 : f.x > F1 - 5 ? -1 : -side; b |= K.X; dirs(); return send(b); } if (now < B.bub && f.on >= 0 && f.sh > 30) { b |= K.X; if (prev & K.X && d < 2.3 && abs(dy) < 1.5 && !sw && B.luck < .5) { b |= K.A; B.bub = 0; } return send(b); }
  if (f.on >= 0 && d < 2.2 && abs(dy) < 1.2 && (o.bub || o.guard || B.luck < .07) && !f.act) { b |= K.X; if (prev & K.X) b |= K.A; return send(b); }
  // attaccare: da vicino sceglie la mossa secondo dove sta il nemico, e la carica se quello è stanco
  const T = orb && hypot(orb.x - f.x, orb.y - f.y - 1.3) < d ? { x: orb.x, y: orb.y - 1.3 } : o, tx = T.x - f.x, ty2 = T.y - f.y, near = abs(tx) < 2.5 && ty2 > -2.6 && ty2 < 3, face = sign(tx) || 1;
  for (const i of [2, 3, 4]) {
    const w = i < 4 ? SSIM.fist(f, i) : f.t[4], k = bit(i), a = f.act, can = f.heat < 80, W = SSIM.WPN[w]; if (i === 4 && (!SSIM.ok(f, 4) || f.hot)) continue; if (w === 'D' && now < B.def) { b |= k; continue; }
    if (a && a.i === i && a.m) { if (!a.go && B.charge > (a.c || 0) && !(o.stun && near && a.c > 4)) b |= k; continue; } if (a || now < B.def) continue;
    if (W) { // due colpi a mani nude non valgono un'arma vera: preferisce quella
      if (!near || i === 3 && b & 16 || now < (B.next || 0) || w === '.' && [2, 3].some(q => q !== i && SSIM.WPN[SSIM.fist(f, q)] && SSIM.fist(f, q) !== '.') && B.luck < .8) continue; tap(k, 6); if (b & k) { B.next = now + 6 + B.shy * 26; B.charge = f.on >= 0 && (o.stun > 20 || o.dizzy || random() < .12 + min(.45, o.pc / 260)) ? 6 + random() * (o.dizzy ? 50 : 26) : 0; b &= ~(K.L | K.R | K.U | K.D); go = 0;
        if (f.on >= 0) { if (ty2 > 1.5 && abs(tx) < 1.4) b |= K.U; else if (abs(tx) < 1.1 && random() < .4) b |= K.D; else if (o.pc < 35 && random() < .35) { /* colpo fermo */ } else go = face; } else if (abs(tx) < 1.3 && ty2 > 1) b |= K.U; else if (abs(tx) < 1.1 && ty2 < -1 && !out) b |= K.D; else if (random() < .75) go = face; } }
    else if (w === 'P') { if (d < 2.6 && abs(dy) < 1.6 && B.luck < .7) tap(k, 14); } else if (w === 'G') { if (d < 12 && (can || prev & k && f.heat < 92)) b |= k; } else if (w === 'F') { if (d < 4 && (can || prev & k && f.heat < 92)) b |= k; }
    else if (w === 'L') { if (d < 17 && f.heat < 68 && B.luck < .45) tap(k, 30); } else if (w === 'T') { if (d < 5 && can) tap(k, 12); } else if (w === 'B') { if (d < 10.5 && d > 2.5 && f.heat < 72 && B.luck < .5) tap(k, 24); } else if (w === 'A') { if (d < 10 && d > 2.8 && can && B.luck < .5) tap(k, 24); }
    else if (w === 'z') { if (d > 2.5 && f.heat < 62 && B.luck < .4) tap(k, 30); } else if (w === 'o') { if (d > 3 && f.heat < 62 && B.luck < .4) tap(k, 30); } else if (w === 'm') { if (f.on >= 0 && B.luck < .12) tap(k, 60); } else if (w === 'q') { if (d > 6 && f.pc > 25 && f.heat < 80 && f.on >= 0) { b |= k; go = 0; } }
  }
  dirs(); send(b);
};
GIOCHI.add({
  id: 's', name: 'Rissa Robot', sim: SSIM, modes: 'dmt', max: 4, live: 1, // live: tutti giocano insieme, senza turni (vedi net.js)
  ok: (u, a, b) => u === 0 && a >= 0 && a < 256 && b === 0, shot: () => false,
  valid: s => RSIM.check(s).ok, spare: () => RSIM.PRESETS[Math.floor(Math.random() * RSIM.PRESETS.length)].s, fix: s => s, entry() { return this.mine(); },
  sure: ['go', 'dead', 'back', 'off', 'loot', 'crate', 'hot', 'grab', 'throw', 'orb', 'orbok', 'sup', 'sudden', 'over', 'crack'], // si mostrano solo quando sono certi, gli altri in anticipo
  slip(M, o, V) { const L = M.err = M.err || M.pl.map(() => [0, 0]); V.rob.forEach((f, p) => { const a = o.rob[p], e = L[p]; e[0] += a.x - f.x; e[1] += a.y - f.y; if (Math.abs(e[0]) + Math.abs(e[1]) > 5 || a.lives !== f.lives || !a.dead !== !f.dead) e[0] = e[1] = 0; }); }, // correzioni della previsione: chi disegna le assorbe un po' alla volta
  create: (su, seed, map, rule, mode) => SSIM.create(su, seed, map, rule, mode), bot: SBOT,
  stat: { // d percentuale inflitta, b colpo migliore, k con che arma, s attacchi, h a segno, r pezzi staccati, o robot buttati fuori, w vite rimaste
    clean: q => ({ d: Number(q && q.d) || 0, b: Number(q && q.b) || 0, k: q && (q.k === '!' || q.k === 'P' || Object.hasOwn(RSIM.PART, q.k)) ? q.k : '', s: Number(q && q.s) || 0, h: Number(q && q.h) || 0, r: Number(q && q.r) || 0, o: Number(q && q.o) || 0, w: Number(q && q.w) || 0 }),
    add(a, b) { for (const x of ['d', 's', 'h', 'r', 'o', 'w']) a[x] += b[x]; a.d = Math.round(a.d * 10) / 10; if (b.b > a.b) { a.b = Math.round(b.b * 10) / 10; a.k = b.k; } }
  }
});

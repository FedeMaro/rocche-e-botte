// Rissa Robot: iscrizione per la rete e bot. Il bot gira solo da chi ospita e manda gli stessi pulsanti di una persona, quindi qui il caso del browser va bene.
const SBOT = (S, p, B, eta, add) => {
  const K = SSIM.KEYS, f = S.rob[p], { abs, sign, min, max, random, hypot } = Math, { F0, F1 } = SSIM, Q = SBOT.LV[SBOT.lv] || SBOT.LV[2], send = b => { if (b !== B.b) { B.b = b; add(0, b, 0); } }; if (B.b === undefined) { B.b = f ? f.inp : 0; B.tap = {}; B.at = B.next = B.rest = 0; }
  if (!f || f.dead || S.turn.ph !== 'play') return send(0); const now = S.tick, foes = S.rob.filter(o => !o.dead && !o.halo && SSIM.foe(S, f, o)), mid = 14, prev = B.b; let b = 0, go = 0;
  const tap = (k, gap = 5) => { if (now >= (B.tap[k] || 0)) { b |= k; if (prev & k) B.tap[k] = now + gap; } }, dirs = () => { if (go > 0) b |= K.R; else if (go < 0) b |= K.L; };
  if (f.halo) { if (f.halo < 120) tap(K.D, 20); return send(b); } if (f.led) { if (B.led !== f.lt - 1) B.wait = 14 + random() * (60 - 16 * SBOT.lv); B.led = f.lt; if (f.lt > B.wait) tap(random() < .45 ? K.J : random() < .5 ? K.X : f.led < 0 ? K.R : K.L, 9); return send(b); }
  if (f.stun) { go = f.x < mid ? 1 : -1; dirs(); if (f.y < 3 && f.vy < -8 && random() < Q.def * .08) b |= K.X; return send(b); }
  // fuori dall'isola: rientrare viene prima di tutto
  const inn = f.x < mid ? 1 : -1, out = f.x < F0 - .4 || f.x > F1 + .4, gap = max(F0 - f.x, f.x - F1);
  if (out && f.on < 0) { go = inn; if (f.y < 1.2 && gap < .75) go = f.y < -3.2 ? 0 : inn; if (f.sup >= 100 && f.t[4] === 'j' && SSIM.ok(f, 4) && f.y < -2) { b |= f.y < -3 ? K.U : 0; tap(K.S); } else if (f.vy < -1 && (f.y < .5 || gap > 4)) { if (f.air > 0) tap(K.J, 4); else if (f.ad && !f.dcd && (f.y < -1.4 || gap > 4.5 && f.y < 2)) { b |= K.U; if (!(prev & K.X)) b |= K.X; } } else if (prev & K.J && f.vy > 0) b |= K.J; dirs(); return send(b); }
  if (SBOT.doll) { // allenamento guidato: 1 = sta fermo al suo posto, 2 = ogni tanto carica un colpo, così si impara a parare
    const o = foes[0], w = mid, near = SBOT.doll === 2 && o; if (f.act) return send(f.act.m && !f.act.go && (f.act.c || 0) < 34 ? K.A : 0); if (near && abs(o.x - f.x) < 3 && abs(o.y - f.y) < 1.5) { if (now > B.next && f.on >= 0) { B.next = now + 130; B.hold = now + 12; } if (now < B.hold) b |= K.A; return send(b); } const t = near ? o.x : w; if (f.on > 0) b |= K.D; else if (abs(t - f.x) > 1.2) go = sign(t - f.x); dirs(); return send(b);
  }
  if (!foes.length) { go = abs(f.x - mid) > 2 ? sign(mid - f.x) : 0; dirs(); return send(b); }
  if (now >= B.at) { // ogni tanto ripensa: chi colpire, se andare alla cassa, quanto rischiare
    B.at = now + Q.think * (1 + random()); const far = o => hypot(o.x - f.x, (o.y - f.y) * 1.3); B.o = foes.sort((a, b) => far(a) - a.pc * .02 - far(b) + b.pc * .02)[0].p; B.luck = random(); B.shy = random(); const l = S.loot.find(l => l.on && far(l) < 9 && (l.t === '*' || f.pc > 40)); B.l = l ? l.id : 0;
  }
  const o = foes.find(o => o.p === B.o) || foes[0], l = S.loot.find(q => q.id === B.l), dx = o.x - f.x, dy = o.y - f.y, d = hypot(dx, dy), side = sign(dx) || 1, gun = SSIM.ok(f, f.aa) && !SSIM.WPN[f.t[f.aa]] ? f.t[f.aa] : '', ready = gun && !f.cd[f.aa] || f.ab && SSIM.ok(f, f.ab) && !f.cd[f.ab], rest = now < B.rest;
  if (f.grab >= 0) { if (f.gl > 6) { if (o.pc < 45 && B.shy < .4) b |= K.U; else { go = f.x < mid ? -1 : 1; dirs(); } } return send(b); }
  if (f.sup >= 100 && f.on >= 0 && !f.act) { B.sup = B.sup || now + Q.sup * (.5 + random()); const t = SSIM.ok(f, 4) ? f.t[4] : '.', good = t === 'z' || t === 'o' ? d > 2 : t === 'm' ? d < 7 : t === 'q' ? f.pc > 70 || d < 3.5 && f.pc > 30 : abs(dy) < 2 && abs(dx) < 10; if (now > B.sup && good && !o.safe && !o.inv) { if (sign(dx) !== f.face) { go = side; dirs(); } tap(K.S); return send(b); } } else if (f.sup < 100) B.sup = 0;
  // dove andare: dopo un attacco si prende fiato, e quanto fiato dipende dal livello
  let want = l ? l.x : rest ? f.x - side * (d < 5 ? 3 : 0) : !gun || !ready ? o.x - side * 1.7 : 'FTP'.includes(gun) ? o.x - side * 2.8 : B.shy < .5 ? o.x - side * 1.7 : o.x - side * 7; if (!l && (o.x < F0 - .5 || o.x > F1 + .5)) want = o.x < mid ? F0 + 1.3 : F1 - 1.3; want = max(F0 + .8, min(F1 - .8, want)); if (abs(want - f.x) > .5) go = sign(want - f.x);
  const ty = l ? l.y : o.y, gx = l ? l.x : o.x; if (!rest) { if (f.on < 0) { if (prev & K.J && f.vy > 2) b |= K.J; else if (ty > f.y + 1.6 && f.vy < 2 && f.air > 0 && abs(gx - f.x) < 4 && B.luck < .5) tap(K.J, 9); } else { if (ty > f.y + 1.6 && abs(gx - f.x) < 5 && B.luck < .6) tap(K.J, 14); else if (d < 4 && B.luck > .93) tap(K.J, 20); if (ty < f.y - 1.6 && f.on > 0 && abs(gx - f.x) < 6 && B.luck < .7) b |= K.D; } }
  // difendersi: scudo o rotolata se arriva qualcosa
  const sw = foes.find(q => q.act && (q.act.c || q.act.go || !q.act.m) && q.act.q < 26 && hypot(q.x - f.x, q.y - f.y) < (q.act.w === 'L' ? 14 : 3.6)), sh = S.shots.find(s => (s.p < 0 || s.p !== p && SSIM.foe(S, f, S.rob[s.p])) && hypot(s.x - f.x, s.y - f.y - 1.2) < 3.6), id = sw ? 'a' + sw.p + sw.act.i + (now >> 5) : sh ? 's' + sh.id : ''; if (id && B.seen !== id) { B.seen = id; const r = random(); B.bub = B.roll = 0; if (r < Q.def * .65) B.bub = now + 14 + random() * 20; else if (r < Q.def) B.roll = now + 14; }
  if (now < B.roll && f.on >= 0) { b |= K.X; if (B.roll - now < 3) { go = f.x < F0 + 5 ? 1 : f.x > F1 - 5 ? -1 : -side; dirs(); } return send(b); } if (now < B.bub && f.sh > 25 && !(f.act && f.act.go)) return send(b | K.X);
  // attaccare: da vicino sceglie la mossa secondo dove sta il nemico, e la carica se quello è stanco
  const a = f.act, close = abs(dx) < 2.9 && dy > -2.6 && dy < 3; if (a) { if (a.m && !a.go && B.load > (a.c || 0)) b |= a.k; else if (f.on < 0) dirs(); return send(b); }
  if (!rest && !o.safe && !o.inv && now >= B.next) {
    const n = Q.gap[0] + random() * Q.gap[1]; if (ready && B.luck < Q.gun && (gun === 'P' ? d < 2.7 && abs(dy) < 1.5 : gun === 'F' ? d < 4 : gun === 'T' ? d < 5.2 : gun === 'B' || gun === 'A' ? d > 2.8 && d < 10 : d < 12)) { tap(K.B, 8); if (b & K.B) { B.next = now + 30 + n; B.rest = now + n * .4; } }
    else if (close) { const k = !gun && SSIM.ok(f, f.aa) && random() < .4 ? K.B : K.A; tap(k, 6); if (b & k) { B.next = now + 14 + n; B.rest = now + 10 + n * .6; B.load = f.on >= 0 && (o.stun > 20 || o.dizzy || random() < Q.load + min(.35, o.pc / 330)) ? 14 + random() * 26 : 0; b &= ~(K.L | K.R | K.U | K.D); go = side; if (abs(dx) < 1.5 && dy > 1.3) { b |= K.U; go = 0; } else if (abs(dx) < 1.6 && f.on < 0 && dy < -1 && !out) { b |= K.D; go = 0; } else if (abs(dx) < 1.5 && f.on >= 0 && random() < .25) { b |= K.D; go = 0; } } }
  }
  dirs(); send(b);
};
// facile, medio, difficile: ogni quanto ripensa, quanto aspetta tra un attacco e l'altro, quanto si difende, quanto carica, quanto spara, quanto tarda la super mossa
SBOT.LV = [{ think: 26, gap: [70, 60], def: .12, load: .05, gun: .3, sup: 200 }, { think: 16, gap: [32, 36], def: .4, load: .14, gun: .6, sup: 60 }, { think: 9, gap: [8, 20], def: .65, load: .22, gun: 1, sup: 12 }]; SBOT.NAMES = ['facili', 'medi', 'difficili'];
SBOT.lv = typeof store === 'undefined' ? 2 : store.get('lvS', 0);
GIOCHI.add({
  id: 's', name: 'Rissa Robot', sim: SSIM, modes: 'dmt', max: 4, live: 1, // live: tutti giocano insieme, senza turni (vedi net.js)
  ok: (u, a, b) => u === 0 && a >= 0 && a < 512 && b === 0, shot: () => false,
  valid: s => RSIM.check(s).ok, spare: () => RSIM.PRESETS[Math.floor(Math.random() * RSIM.PRESETS.length)].s, fix: s => s, entry() { return this.mine(); },
  sure: ['go', 'dead', 'back', 'off', 'grow', 'loot', 'crate', 'ready', 'grab', 'throw', 'sup', 'wave', 'sudden', 'over', 'crack'], // si mostrano solo quando sono certi, gli altri in anticipo
  slip(M, o, V) { const L = M.err = M.err || M.pl.map(() => [0, 0]); V.rob.forEach((f, p) => { const a = o.rob[p], e = L[p]; e[0] += a.x - f.x; e[1] += a.y - f.y; if (Math.abs(e[0]) + Math.abs(e[1]) > 5 || a.lives !== f.lives || !a.dead !== !f.dead) e[0] = e[1] = 0; }); }, // correzioni della previsione: chi disegna le assorbe un po' alla volta
  create: (su, seed, map, rule, mode) => SSIM.create(su, seed, map, rule, mode), bot: SBOT,
  stat: { // d percentuale inflitta, b colpo migliore, k con che arma, s attacchi, h a segno, r pezzi staccati, o robot buttati fuori, w vite rimaste
    clean: q => ({ d: Number(q && q.d) || 0, b: Number(q && q.b) || 0, k: q && (q.k === '!' || q.k === '.' || Object.hasOwn(RSIM.PART, q.k)) ? q.k : '', s: Number(q && q.s) || 0, h: Number(q && q.h) || 0, r: Number(q && q.r) || 0, o: Number(q && q.o) || 0, w: Number(q && q.w) || 0 }),
    add(a, b) { for (const x of ['d', 's', 'h', 'r', 'o', 'w']) a[x] += b[x]; a.d = Math.round(a.d * 10) / 10; if (b.b > a.b) { a.b = Math.round(b.b * 10) / 10; a.k = b.k; } }
  }
});

// Bot di Robot Wars: scrive tanti programmi possibili, li prova in testa contro quello che pensa faranno gli altri e tiene il migliore. Gira solo da chi ospita, quindi può usare il caso.
const RBOT = (() => {
  const R = RSIM, { PART } = R, any = Math.random, pick = l => l[Math.floor(any() * l.length)], len = R.len, TRIES = 44;
  const WANT = { L: 7, G: 4.6, T: 3.6, F: 3, B: 5.5, A: 5, z: 6.5, o: 7, j: 4, m: 3, q: 6 }; // a che distanza conviene stare per ogni arma
  function draft(S, f, k0 = 0) { // un programma sensato ma a caso
    const foes = R.foes(S, f); if (!foes.length) return [null, null, null]; const near = foes.slice().sort((a, b) => len(a.x - f.x, a.y - f.y) - len(b.x - f.x, b.y - f.y)), o = any() < .65 ? near[0] : pick(foes), out = [null, null, null];
    let x = f.x, y = f.y, e = f.e, heat = f.heat, ox = o.x, oy = o.y; const go = R.reach(f), drift = any() * 6.28, far = any() * R.reach(o) * .6;
    for (let k = k0; k < 3; k++) {
      ox += Math.cos(drift) * far * .5; oy += Math.sin(drift) * far * .5; const guns = [2, 3, 4].filter(i => R.can(f, i) && PART[f.t[i]].e <= e && (heat + PART[f.t[i]].heat < R.HOT || any() < .12)), d = len(ox - x, oy - y) || .01;
      let i = guns.length && any() < .88 ? pick(guns) : 0; if (i) { const P = PART[f.t[i]], room = R.span(f, P) + go * .8; if (d > room + 1 && any() < .85) i = guns.find(q => R.span(f, PART[f.t[q]]) + go * .8 > d) || 0; if (f.t[i] === 'q' && !f.hp.some((h, j) => h > 0 && h < f.max[j] - 8)) i = 0; }
      const t = i && f.t[i], P = t && PART[t], a = { m: null, u: null }; if (P) { e -= P.e; heat += P.heat; }
      if (t === 'j') { const g = Math.min(1, P.rng / d); x += (ox - x) * g; y += (oy - y) * g; }
      else if (e >= 1 && any() < .9) {
        let gx, gy; const loot = S.loot.length && any() < .25 ? pick(S.loot) : null; if (loot) { gx = loot.x; gy = loot.y; } else if (any() < .14) { gx = x + (any() - .5) * go * 2; gy = y + (any() - .5) * go * 2; }
        else { const w = (P && P.near ? 1.9 : WANT[t] || (R.can(f, 2) && PART[f.t[2]].near ? 2 : 5)) + (any() - .5) * 1.4, turn = (any() - .5) * (d < 4 ? 3.4 : 1.6), ux = (x - ox) / d, uy = (y - oy) / d, c = Math.cos(turn), s = Math.sin(turn); gx = ox + (ux * c - uy * s) * w; gy = oy + (uy * c + ux * s) * w; }
        const l = len(gx - x, gy - y), m = Math.min(1, go / (l || 1)); if (l > .5) { [gx, gy] = R.clear(S, x + (gx - x) * m, y + (gy - y) * m, 1); a.m = [gx, gy]; e--; x = gx; y = gy; }
      }
      if (i) a.u = { i, x: Math.max(0, Math.min(S.W, ox + (any() - .5) * .5)), y: Math.max(0, Math.min(S.D, oy + (any() - .5) * .5)) }; if (a.m || a.u) out[k] = a;
    }
    return out;
  }
  const worth = f => { if (f.deadTick) return -55; let v = f.hp[1] / f.max[1] * 78; for (const i of [0, 2, 3, 4, 5]) if (f.t[i] !== '.') v += f.hp[i] > 0 ? (i === 0 ? 7 : i === 5 ? 3 : 8) + 5 * f.hp[i] / f.max[i] : 0; return v; };
  function rate(S, p, mine, others) {
    const f0 = S.rob[p], C = R.peek(S, S.rob.map((o, i) => i === p ? mine : others[i])), f = C.rob[p]; let v = (worth(f) - worth(f0)) * .95; for (const o of S.rob) { if (o === f0 || o.deadTick) continue; const d = worth(C.rob[o.p]) - worth(o); v += o.team === f.team ? d * .7 : -d * (S.n > 2 && S.mode === 'm' ? .8 : 1.05); }
    if (C.over && C.ranks[p] === 0 && !C.tie) v += 60; if (f.deadTick) return v; if (f.heat >= R.HOT) v -= 16; v += Math.min(f.e, f.cap - f.gain) * .45; const M = R.MAPS[S.map]; for (const h of M.pit) { const d = len(f.x - h.x, f.y - h.y) - h.r; if (d < 2.2 && !R.hover(f)) v -= (2.2 - d) * 2.4; }
    const edge = C.edge + (S.turn.n > 6 ? 1.2 : 0); if (edge && (f.x < edge || f.x > S.W - edge || f.y < edge * .55 || f.y > S.D - edge * .55)) v -= 7; const foe = R.foes(C, f).map(o => ({ o, d: len(o.x - f.x, o.y - f.y) })).sort((a, b) => a.d - b.d)[0]; if (foe) { const close = [2, 3].every(i => !R.can(f, i) || PART[f.t[i]].near); v -= close ? foe.d * 1.2 : Math.abs(foe.d - 5) * .8; v += ((foe.o.x - f.x) * f.ax + (foe.o.y - f.y) * f.ay) / (foe.d || 1) * 2; } return v;
  }
  const mix = (a, b) => a.map((q, i) => any() < .5 ? q : b[i]);
  return function (S, p, B, age, add) {
    const f = S.rob[p]; if (B.done || !f || f.ok) return; if (!B.sets) { B.at = 24 + any() * 60; B.i = 0; B.best = null; B.sets = [0, 1].map(() => S.rob.map(o => o.p === p || o.deadTick ? null : o.team === f.team && o.ok ? o.plan : draft(S, o))); }
    const t0 = performance.now(); while (B.i < TRIES && performance.now() - t0 < 9) { const q = B.best && any() < .45 ? mix(B.best.q, draft(S, f)) : B.i ? draft(S, f) : [null, null, null]; let v = 0; for (const o of B.sets) v += rate(S, p, q, o) / B.sets.length; if (!B.best || v > B.best.v) B.best = { q, v }; B.i++; }
    if (B.i < TRIES && S.turn.t > 60 || age < B.at) return; B.done = 1; B.best.q.forEach((a, k) => { if (!a) return; if (a.m) add(k, 1, R.pack(...a.m)); if (a.u) add(k + 3, a.u.i, R.pack(a.u.x, a.u.y)); }); add(9, 1, 0);
  };
})();

GIOCHI.add({
  id: 'r', name: 'Robot Wars', sim: RSIM, modes: 'dmt', max: 4,
  ok: (u, a, b) => (u >= 0 && u <= 5 || u === 8 || u === 9) && a >= 0 && a <= 4 && b >= 0 && b <= 22001060,
  shot: u => u === 9, cut: S => S.turn.ph === 'play' && S.turn.t <= 1, // quando può partire lo scontro: prima si tiene un'istantanea per il replay
  valid: s => RSIM.check(s).ok,
  spare: () => RSIM.PRESETS[Math.floor(Math.random() * RSIM.PRESETS.length)].s,
  fix: (s, rule) => RSIM.fit(s, rule), // regola "solo corpo a corpo": le armi da lontano diventano martelli
  entry(rule) { return this.fix(this.mine(), rule); },
  create: (su, seed, map, rule, mode) => RSIM.create(su, seed, map, rule, mode),
  bot: RBOT,
  stat: { // d danni in percentuale di robot, b mossa migliore, k con che arma, s mosse d'attacco, h mosse a segno, r pezzi staccati, o robot messi fuori gioco
    clean: q => ({ d: Number(q && q.d) || 0, b: Number(q && q.b) || 0, k: q && Object.hasOwn(RSIM.PART, q.k) ? q.k : '', s: Number(q && q.s) || 0, h: Number(q && q.h) || 0, r: Number(q && q.r) || 0, o: Number(q && q.o) || 0 }),
    add(a, b) { for (const x of ['d', 's', 'h', 'r', 'o']) a[x] += b[x]; a.d = Math.round(a.d * 10) / 10; if (b.b > a.b) { a.b = Math.round(b.b * 10) / 10; a.k = b.k; } }
  }
});

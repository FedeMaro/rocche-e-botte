// Robot Wars per la rete: come si leggono i comandi, come gioca il bot, quali numeri si contano. Le regole stanno in sim.js.
// Il bot gira solo da chi ospita, quindi qui il caso del browser è permesso. Pensa poco per volta: qualche tiro provato a ogni passo, il resto lo ricorda in B.
const RBOT = (() => {
  const R = RSIM, { PART, LEN, COLS, SHOT, kx, ky, idx } = R, any = Math.random, pick = a => a[Math.floor(any() * a.length)], len = Math.hypot;
  const VALUE = { K: 3.2, b: 1.5, x: 1.2, f: .5, a: .7, i: .8, g: .6, m: .8, r: 1, t: 1, p: 1.3 }, worth = t => VALUE[t] || 2; // le armi altrui valgono: un robot disarmato quasi non fa male
  const gain = (q, d) => { d = Math.min(q.hp, d); return d * worth(q.t) + (d >= q.hp ? q.t === 'K' ? 900 : 12 * worth(q.t) : 0); };
  function dents(f, X, y, r, dmg, main) { // quanto farebbe male uno scoppio lì: stessi conti del motore, senza effetti
    const l = R.local(f, X, y); let sum = 0;
    for (let k = 0; k < LEN; k++) {
      const q = f.grid[k]; if (!q) continue; const a = kx(k) + .5 - l.lx, b = ky(k) + .5 - l.ly, D = Math.sqrt(a * a + b * b), d = Math.max(0, D - .5); if (d > r && k !== main) continue; let z = k === main ? 1 : 1 - .62 * d / r;
      if (k !== main) { const n = Math.ceil(D / .45); let last = k; for (let i = 1; i < n; i++) { const j = idx(Math.floor(l.lx + a * i / n), Math.floor(l.ly + b * i / n)); if (j >= 0 && j !== k && j !== last && f.grid[j]) { last = j; z *= .52; } } }
      sum += gain(q, dmg * z * (q.t === 'g' ? .5 : q.t === 'm' ? 1.5 : 1));
    } return sum;
  }
  function boom(S, p, x, y, r, dmg, hf, hk) { // guadagno di uno scoppio: nemici meno alleati e meno sé stessi
    let v = 0; for (const f of S.rob) { if (f.deadTick) continue; const X = f.x + R.lap(S, x - f.x); if (len(X - f.x, y - f.y) > f.rad + r) continue; const own = f.p === p, mate = f.team === S.rob[p].team; if (!mate && f.dome > 0 && len(X - f.x, y - f.y) > f.rad + .3) { v += Math.min(f.dome, dmg) * .25; continue; } const d = dents(f, X, y, r, dmg * (own ? .35 : mate ? .5 : 1), f === hf ? hk : -1); v += own ? -d * 1.1 : mate ? -d * 2.2 : d; } return v;
  }
  function ray(S, p, x, y, dx, dy) { // dove arriva un laser
    const f = S.rob[p]; let out = 0; for (let i = 0; i < 150; i++) { x += dx * .3; y += dy * .3; if (S.wrap) x = R.round(S, x); if (y > 30 || x < -1 || x > S.W + 1 || y <= R.H(S, x) || S.plat.some(P => x > P.x && x < P.x + P.w && Math.abs(y - P.y) < .16 && i > 6)) return null; for (const o of S.rob) { if (o.deadTick) continue; const X = o.x + R.lap(S, x - o.x), D = len(X - o.x, y - o.y); if (o === f) { if (D > f.rad + .2) out = 1; if (!out) continue; } if (D > o.rad) continue; const k = R.cellAt(o, X, y); if (k >= 0) return { x, y, X, f: o, k }; } } return null;
  }
  // quanto male fa ogni arma, provata una volta verso un bersaglio a caso: { v valore, vx, vy }
  function sample(S, p, k, foe) {
    const f = S.rob[p], t = f.grid[k].t, P = PART[t], a = R.pos(f, k), cells = []; foe.grid.forEach((q, j) => { if (q) for (let i = q.t === 'K' ? 7 : 1; i > 0; i--) cells.push(j); }); const j = pick(cells), b = R.pos(foe, j); let dx = R.lap(S, b.x - a.x), dy = b.y - a.y; const d = len(dx, dy) || 1;
    if (t === 'e') { if (d > P.reach + .9) return null; const q = foe.grid[j]; return { v: Math.min(2.4 * q.hp, 105) * worth(q.t) + (q.t === 'K' ? 60 : 0), vx: dx / d * 18, vy: dy / d * 18 }; }
    if (t === 'l' || t === 'K') { if (t === 'K' && d > P.reach + .4) return null; const h = ray(S, p, a.x + dx / d * .55, a.y + dy / d * .55, dx / d, dy / d); if (!h || h.f.team === f.team || h.f.grid[h.k].t === 'm') return null; let v = 0, pw = P.dmg, seen = [], X = h.X, y = h.y; if (h.f.dome > 0) return { v: 12, vx: dx / d * 18, vy: dy / d * 18 }; for (let i = 0; i < 30 && seen.length < (t === 'l' ? 3 : 1); i++) { const c = R.cellAt(h.f, X, y); if (c >= 0 && !seen.includes(c)) { if (h.f.grid[c].t === 'm') break; seen.push(c); v += gain(h.f.grid[c], pw); pw *= .72; } X += dx / d * .3; y += dy / d * .3; } return { v, vx: dx / d * 18, vy: dy / d * 18 }; }
    if (S.wrap && any() < .3 && t !== 'z') dx += dx > 0 ? -S.W : S.W; let vx, vy; if (t === 'z') { const h = any() * .3; vx = dx / d * P.v; vy = dy / d * P.v + h * P.v * any(); } else if (t === 'w') { const an = .5 + any() * 1.3; vx = Math.sign(dx) * Math.cos(an) * P.v; vy = Math.sin(an) * P.v; }
    else { const G = S.G * SHOT[t].g, T = t === 'u' ? d / (17 + any() * 9) : (.5 + any() * 2.2) * Math.sqrt(15 / S.G), w = SHOT[t].g > .2 ? S.wind : 0; if (t === 'v') dx += (any() - .5) * 5; vx = dx / T - w * T / 2; vy = dy / T + G * T / 2; if (len(vx, vy) > P.v) return null; if (t === 'o' && vy < Math.abs(vx)) return null; if (len(vx, vy) < P.v * .15) return null; }
    const [ux, uy] = R.tame(t, vx, vy), m = R.muzzle(f, k, ux, uy), h = R.trace(S, p, t, m.x, m.y, ux, uy, t === 'n' ? 62 : t === 'w' ? 150 : 110); if (!h) return null; const mate = h.f && h.f.team === f.team;
    if (t === 'u') { if (!h.f || mate) return null; return { v: gain(h.f.grid[h.k], P.dmg * 4.2) * (h.f.dome > 0 ? .3 : 1), vx: ux, vy: uy }; }
    if (t === 'v') { if (h.f && !mate) return { v: boom(S, p, h.x, h.y, P.r, P.dmg * .6, h.f, h.k), vx: ux, vy: uy }; const near = R.foes(S, p).some(o => Math.abs(R.lap(S, o.x - h.x)) < o.rad + 1.2 && Math.abs(o.y - h.y) < o.rad + 2), self = Math.abs(R.lap(S, f.x - h.x)) < f.rad + 2; return near && !self && !h.f ? { v: 42, vx: ux, vy: uy } : null; }
    if (t === 'n' && h.age < 60) { // dopo il rimbalzo si ferma qualche metro più in là
      const x = h.x + h.vx * .25 * (1 - h.age / 62), y = h.y + .4; if (h.f) return { v: boom(S, p, h.x, h.y, P.r, P.dmg) * .75, vx: ux, vy: uy }; return { v: boom(S, p, x, y, P.r, P.dmg) * .8, vx: ux, vy: uy }; }
    if (t === 'y') { let v = 0; for (const e of [-1.6, 0, 1.6]) v += boom(S, p, h.x + e, h.y + .2, P.r, P.dmg); return { v: v * 1.1, vx: ux, vy: uy }; }
    return { v: boom(S, p, h.x, h.y, P.r, P.dmg, h.f, h.k), vx: ux, vy: uy };
  }
  // In due contro due: quel tiro, con l'errore di mano già dentro, può finire addosso all'alleato? Meglio rinunciare
  function safe(S, p, k, vx, vy) {
    const f = S.rob[p], pals = S.rob.filter(o => o !== f && !o.deadTick && o.team === f.team); if (!pals.length || !f.grid[k]) return true; const t = f.grid[k].t, P = PART[t], a = R.pos(f, k), l = len(vx, vy) || 1, by = (x, y, r) => pals.some(o => len(R.lap(S, x - o.x), y - o.y) < o.rad + r);
    if (P.use !== 'aim') return !by(a.x, a.y, P.r * .8); if (t === 'e') return ![1, 2, 3].some(i => by(a.x + vx / l * i, a.y + vy / l * i, -.4));
    if (t === 'l' || t === 'K') { const h = ray(S, p, a.x + vx / l * .55, a.y + vy / l * .55, vx / l, vy / l); return !h || h.f.team !== f.team; }
    for (const e of t === 'u' ? [-.09, -.045, 0, .045, .09] : [0]) { const [ux, uy] = R.tame(t, vx - vy * e, vy + vx * e), m = R.muzzle(f, k, ux, uy), h = R.trace(S, p, t, m.x, m.y, ux, uy, t === 'n' ? 62 : 150); if (!h) continue; if (h.f && h.f.team === f.team && h.f !== f) return false; if (t !== 'u' && by(h.x + (t === 'n' ? h.vx * .25 * (1 - h.age / 62) : 0), h.y, t === 'y' ? 2.4 : t === 'n' ? 3 : t === 'z' ? 2 : P.r * .7)) return false; } return true;
  }
  const guns = f => { const best = {}; f.grid.forEach((q, k) => { if (!q || PART[q.t].cat !== 'a' && q.t !== 'K' || R.bar(f, k)) return; const c = R.price(f, k); if (!best[q.t] || c < best[q.t].c) best[q.t] = { k, c, t: q.t }; }); return Object.values(best); };
  const find = (f, t) => { let b = -1; f.grid.forEach((q, k) => { if (q && q.t === t && !R.bar(f, k) && (b < 0 || R.price(f, k) < R.price(f, b))) b = k; }); return b; };
  const brawl = f => { let n = 0; for (const q of f.grid) if (q && PART[q.t].cat === 'a') n += PART[q.t].melee ? 1.01 : -1; return n >= 0; }; // più armi da vicino che da lontano: va addosso
  const pit = (S, f, d) => S.lava > 0 && R.H(S, f.x + d * (f.rad + .6)) < S.lava + .4 && R.surf(S, f.x + d * (f.rad + .6), f.y) < S.lava + .4;
  function travel(S, f, B, add, foe) { // si avvicina, cambia posto, salta o vola. Vero se ha trovato qualcosa da fare
    const gap = R.lap(S, foe.x - f.x), d = gap > 0 ? 1 : -1, dist = Math.abs(gap), close = brawl(f), want = close ? f.rad + foe.rad - 2.6 : 9 + any() * 4, dir = dist > want ? d : -d, step = Math.min(Math.abs(dist - want), close ? 40 : 3 + any() * 4); if (step < .7 && close && Math.abs(foe.y - f.y) < 3) return false;
    const jump = find(f, 's'), dash = find(f, 'j'), wheels = f.whl.length && !R.fallen(f), spare = close ? 2.5 : 0; if (close && f.dir !== d && f.e > 4 && dist < 14 && !B.turned) { B.turned = 1; add(55, 0, 0); B.wait = S.tick + 12; return true; }
    const leap = (k, v) => { const T = Math.sqrt(2 * 15 / S.G) * (.75 + any() * .35), far = Math.min(step, 13), vx = dir * Math.min(v * .75, far / T), vy = Math.sqrt(Math.max(9, v * v - vx * vx)) * (Math.abs(foe.y - f.y) > 3 || pit(S, f, dir) ? 1 : .8); add(k, Math.round(vx * 100), Math.round(vy * 100)); B.wait = S.tick + 30; B.air = 1; return true; };
    if (R.thrust(f) && f.e > 2.5 && !(wheels && !pit(S, f, dir) && any() < .3)) { B.go = { fly: 1, dir, x: f.x, step, up: Math.max(R.H(S, f.x + dir * 4), foe.y, f.y) + 2.5 + any() * 2, end: S.tick + 120 }; add(54, 1, 0); add(50, dir, 0); return true; }
    if (wheels && f.e > 1 && !(pit(S, f, dir) && (jump >= 0 || dash >= 0 || !close)) && !(close && jump >= 0 && Math.abs(foe.y - f.y) > 4)) { B.go = { dir, x: f.x, step, keep: spare, end: S.tick + 170, last: f.x, at: S.tick }; add(50, dir, 0); return true; }
    if (jump >= 0 && f.e >= R.price(f, jump) + (close ? 0 : 2)) return leap(jump, PART.s.v); if (dash >= 0 && f.e >= R.price(f, dash) + (close ? 0 : 2)) return leap(dash, PART.j.v); return false;
  }
  function moving(S, f, B, add) { // controlla il viaggio in corso
    const G = B.go, done = Math.abs(R.lap(S, f.x - G.x)) >= G.step || S.tick > G.end || f.e < (G.keep || .3); if (G.fly) { if (f.y > G.up && f.up) add(54, 0, 0); if (f.y < G.up - 1.5 && !f.up && !done && f.e > 1) add(54, 1, 0); }
    if (S.tick - (G.at || S.tick) > 24) { if (Math.abs(f.x - G.last) < .5) G.stuck = 1; G.at = S.tick; G.last = f.x; } const wall = !G.fly && pit(S, f, G.dir) && G.keep === 0; if (!done && !G.stuck && !wall) return; add(50, 0, 0); if (G.fly) add(54, 0, 0); if (G.stuck) B.moves++; B.go = null; B.wait = S.tick + 14; B.best = null; B.look = 0;
  }
  return function (S, p, B, age, add) {
    const f = S.rob[p], T = S.turn; if (B.wait === undefined) Object.assign(B, { wait: S.tick + 16 + Math.floor(any() * 10), look: 0, best: null, moves: 0, shots: 0, flips: 0, air: 0, go: null, fire: null, start: S.tick }); if (B.go) return moving(S, f, B, add); if (S.tick < B.wait) return;
    if (B.fire) { const q = B.fire; B.fire = null; if (f.grid[q.k] && !R.bar(f, q.k)) { add(q.k, Math.round(q.vx * 100), Math.round(q.vy * 100)); B.shots++; } B.best = null; B.look = 0; B.wait = S.tick + 10; return; }
    const foes = R.foes(S, p), end = () => { B.wait = 1e9; add(57, 0, 0); }; if (!foes.length) return; if (T.t < 40) return end(); if (R.fallen(f) && f.e >= R.RISE && B.flips < 2 && f.land) { B.flips++; add(56, 0, 0); B.wait = S.tick + 50; return; } if (f.rage >= 100 && !B.rage && B.best && B.best.v > 26) { B.rage = 1; // solo se c'è di che spenderlo
      add(53, 0, 0); B.wait = S.tick + 12; return; }
    if (R.thrust(f) && f.rise === 0 && !f.land && f.fly) { B.wait = S.tick + 6; if ((B.fall = (B.fall || 0) + 1) < 12) return; }
    const L = guns(f); if (!B.moves && brawl(f) && f.e > 5 && S.tick < B.start + 40) { const o = foes.reduce((a, b) => Math.abs(R.lap(S, a.x - f.x)) < Math.abs(R.lap(S, b.x - f.x)) ? a : b); if (Math.abs(R.lap(S, o.x - f.x)) > f.rad + o.rad + .5) { B.moves++; if (travel(S, f, B, add, o)) return; } } foes.sort((a, b) => Math.abs(R.lap(S, a.x - f.x)) - Math.abs(R.lap(S, b.x - f.x))); B.look++; // ogni passo prova pochi tiri
    if (L.length) for (let i = 0; i < 9; i++) { const g = L[(B.look * 9 + i) % L.length], foe = any() < .6 ? foes[0] : pick(foes); let r; if (g.t === 'x') { const q = R.pos(f, g.k), P = PART.x; r = { v: boom(S, p, q.x, q.y, P.r, P.dmg) - 14, vx: 0, vy: 0 }; } else r = sample(S, p, g.k, foe); if (!r) continue; const s = r.v / Math.pow(g.c, .85) * (.9 + any() * .2); if (r.v > 16 && (!B.best || s > B.best.s)) B.best = { s, ...r, k: g.k, t: g.t, c: g.c }; }
    if (B.look < 9) return; const hurt = f.grid.reduce((n, q) => n + (q ? 1 - q.hp / q.max : 0), 0), b = B.best, mend = find(f, 'h'), dome = find(f, 'd'), wall = find(f, 'q'), left = b ? f.e - b.c : f.e;
    if (b && (b.v > 26 || B.moves > 1 || !f.whl.length)) { const good = b.v / b.c; if (!(dome >= 0 && left < R.price(f, dome) && good < 9 && B.shots) && !(mend >= 0 && hurt > 2 && left < R.price(f, mend) && good < 9)) { const e = () => 1 + (any() - .5) * .07; let vx = 0, vy = 0, i = 0; do { vx = b.vx * e(); vy = b.vy * e(); } while (i++ < 4 && !safe(S, p, b.k, vx, vy)); if (i > 4 && !safe(S, p, b.k, vx, vy)) { B.best = null; B.look = 0; if ((B.nope = (B.nope || 0) + 1) < 5) return; } else { if (PART[b.t].use === 'aim') add(51, b.k, R.packAim(vx, vy)); B.fire = { k: b.k, vx, vy }; B.wait = S.tick + 13; return; } } }
    if (!b && B.moves < 5 && f.e > 1.2 && S.tick - B.start < 560) { B.moves++; B.look = 0; if (travel(S, f, B, add, foes[0])) return; if (f.whl.length && !R.fallen(f) && f.e > 1.5) { B.go = { dir: any() < .5 ? 1 : -1, x: f.x, step: 2 + any() * 3, keep: 0, end: S.tick + 60, last: f.x, at: S.tick }; if (!pit(S, f, B.go.dir)) { add(50, B.go.dir, 0); return; } B.go = null; } }
    for (const k of [hurt > .8 ? mend : -1, dome, wall]) if (k >= 0) { if (k === wall && f.dir !== (R.lap(S, foes[0].x - f.x) > 0 ? 1 : -1)) { if (f.e < 3 || B.turned) continue; B.turned = 1; add(55, 0, 0); B.wait = S.tick + 20; return; } add(k, 0, 0); B.wait = S.tick + 14; return; }
    end();
  };
})();

GIOCHI.add({
  id: 'r', name: 'Robot Wars', sim: RSIM, modes: 'dmt', max: 4,
  ok: (u, a, b) => (u >= 0 && u < RSIM.LEN || u >= 50 && u <= 57) && Math.abs(a) <= 9999 && b >= -9999 && b <= 59999999,
  shot: u => u < RSIM.LEN, // comandi che lanciano qualcosa: prima di questi si tiene un'istantanea per il replay
  valid: s => RSIM.check(s).ok,
  spare: () => RSIM.PRESETS[Math.floor(Math.random() * RSIM.PRESETS.length)].s,
  fix: (s, rule) => RSIM.fit(s, rule), // regola "solo corpo a corpo": le armi da lontano diventano seghe
  entry(rule) { return this.fix(this.mine(), rule); },
  create: (su, seed, map, rule, mode) => RSIM.create(su, seed, map, rule, mode),
  bot: RBOT,
  stat: { // d danni in percentuale di robot, b colpo migliore, k con che arma, s tiri, h a segno, r pezzi rotti, o robot messi fuori gioco
    clean: q => ({ d: Number(q && q.d) || 0, b: Number(q && q.b) || 0, k: q && Object.hasOwn(RSIM.PART, q.k) ? q.k : '', s: Number(q && q.s) || 0, h: Number(q && q.h) || 0, r: Number(q && q.r) || 0, o: Number(q && q.o) || 0 }),
    add(a, b) { for (const x of ['d', 's', 'h', 'r', 'o']) a[x] += b[x]; a.d = Math.round(a.d * 10) / 10; if (b.b > a.b) { a.b = Math.round(b.b * 10) / 10; a.k = b.k; } }
  }
});

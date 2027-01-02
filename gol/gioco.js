// Turbo Gol: iscrizione per la rete e bot (vedi CONTRATTO.md, giochi dal vivo). Il bot gira solo da chi ospita e manda gli stessi comandi di una persona.
const GBOT = (S, p, B, eta, add) => {
  const c = S.car[p]; if (!c) return; if (B.a === undefined) { B.a = 0; B.b = 144; B.at = 0; B.m = {}; } const [a, x, y] = S.over || GBOT.fermo ? [0, 0, 0] : GSIM.pilota(S, p, GBOT.lv, B.m), b = (x + 8) * 17 + y + 8;
  if (a === B.a && (b === B.b || S.tick < B.at)) return; B.a = a; B.b = b; B.at = S.tick + 5; add(a || b !== 144 ? 1 : 0, a || b !== 144 ? a : 0, a || b !== 144 ? b : 0);
};
GBOT.fermo = 0; GBOT.lv = typeof store === 'undefined' ? 1 : store.get('lvG', 0);
GIOCHI.add({
  id: 'g', name: 'Turbo Gol', sim: GSIM, modes: 'dt', tre: 1, max: 4, live: 1,
  ok: (u, a, b) => u === 0 && a === 0 && b === 0 || u === 1 && a >= 0 && a < 16 && b >= 0 && b < 289, shot: () => false,
  valid: s => GSIM.check(s).ok, spare: () => GSIM.PRESETS[Math.floor(Math.random() * GSIM.PRESETS.length)].s, fix: s => s, entry() { return this.mine(); },
  sure: ['via', 'conto', 'gol', 'botto', 'torna', 'benzina', 'parata', 'tiro', 'dieci', 'oltre', 'over'],
  // Correzioni della previsione: M.err[i] = [x, y, z] da sommare al disegno delle macchine, l'ultima è la palla. Gli altri tre numeri sono quanto cambia ogni secondo: chi disegna chiama smorza(M, dt) a ogni fotogramma.
  // Così ciò che si vede non salta né di posto né di velocità: la palla piega verso la strada giusta in un paio di decimi, come spinta da una molla.
  slip(M, o, V) {
    const n = V.car.length, L = M.err = M.err || Array.from({ length: n + 1 }, () => [0, 0, 0, 0, 0, 0]), su = (e, a, b, via) => { if (via) return e.fill(0); e[0] += a.x - b.x; e[1] += a.y - b.y; e[2] += a.z - b.z; e[3] += a.vx - b.vx; e[4] += a.vy - b.vy; e[5] += a.vz - b.vz; if (Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) > 14) e.fill(0); };
    V.car.forEach((c, i) => su(L[i], o.car[i], c, !c.ko !== !o.car[i].ko)); su(L[n], o.palla, V.palla, o.fase !== V.fase);
  },
  smorza(M, dt) { const w = 13, k = Math.exp(-w * dt); for (const e of M.err || []) for (let i = 0; i < 3; i++) { const x = e[i], a = e[i + 3] + w * x; e[i] = (x + a * dt) * k; e[i + 3] = (e[i + 3] - w * a * dt) * k; } },
  create: (su, seed, map, rule, mode) => GSIM.create(su, seed, map, rule, mode), bot: GBOT,
  stat: { // s partite, g gol, a assist, t tocchi, p parate, b macchine fatte esplodere, v tiro più forte in km/h, c tiri in porta
    clean: q => { const n = k => Number(q && q[k]) || 0; return { s: n('s'), g: n('g'), a: n('a'), t: n('t'), p: n('p'), b: n('b'), v: n('v'), c: n('c') }; },
    add(a, b) { a.v = Math.max(a.v, b.v); for (const x of ['s', 'g', 'a', 't', 'p', 'b', 'c']) a[x] += b[x]; }
  }
});

// Castle smashers per la rete: come si leggono i comandi, come gioca il bot, quali numeri si contano. Le regole stanno in sim.js.
GIOCHI.add({
  id: 'c', name: 'Castle smashers', sim: SIM, modes: 'dm', max: 3, trio: [],
  ok: (u, a, b) => u >= 0 && u <= 18 && Math.abs(a) <= 9999 && b >= -9999 && b <= 59999999,
  shot: u => u <= 6, // comandi che lanciano qualcosa: prima di questi si tiene un'istantanea per il replay
  valid: s => SIM.check(s).ok,
  spare: () => SIM.PRESETS[Math.floor(Math.random() * SIM.PRESETS.length)].s,
  fix: (s, rule, keep) => rule === 3 && SIM.crew(s).length > 3 ? SIM.trim(s, keep) : s, // regola "in tre": si portano solo tre personaggi
  entry(rule) { return rule === 3 ? SIM.trim(this.mine(), this.trio) : this.mine(); },
  create: (su, seed, map, rule) => SIM.create(su, seed, map, rule),
  // il bot pensa, si muove, mira e spara. B è la sua memoria per questo turno, age i tick passati dall'inizio
  bot(S, k, B, age, add) {
    if (!B.plan) { B.plan = SIM.botPlan(S, k, .1); B.i = 0; B.late = B.plan.go ? 95 : 0; } if (B.i > 1) age -= B.late;
    if (B.i === 0 && age > 25) { B.i = 1; if (B.plan.go) add(...B.plan.go); else if (B.plan.move) add(10, B.plan.move, 0); }
    if (B.i === 1 && age > 50) { B.i = 2; if (B.plan.move && !B.plan.go) add(10, 0, 0); }
    if (B.i === 2 && age > 58) { B.i = 3; B.plan = SIM.botPlan(S, k, .1); if (B.plan.free) add(...B.plan.free); if (B.plan.rage) add(13, 0, 0); }
    if (B.i === 3 && age > 72) { B.i = 4; const c = B.plan.shot; if (c && c[2]) add(11, c[0], SIM.packAim(c[1] / 100, c[2] / 100)); }
    if (B.i === 4 && age > 98) { B.i = 5; if (B.plan.shot) add(...B.plan.shot); }
  },
  stat: { // d danni, b colpo migliore, k con chi, s tiri, h a segno, r stanze distrutte, o personaggi fuori gioco
    clean: q => ({ d: Number(q && q.d) || 0, b: Number(q && q.b) || 0, k: SIM.UNIT[q && q.k] || q && q.k === 'K' ? q.k : '', s: Number(q && q.s) || 0, h: Number(q && q.h) || 0, r: Number(q && q.r) || 0, o: Number(q && q.o) || 0 }),
    add(a, b) { for (const x of ['d', 's', 'h', 'r', 'o']) a[x] += b[x]; a.d = Math.round(a.d * 10) / 10; if (b.b > a.b) { a.b = Math.round(b.b * 10) / 10; a.k = b.k; } }
  }
});

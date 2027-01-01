// Covo Kart: iscrizione per la rete e bot. Il bot gira solo da chi ospita e manda gli stessi comandi di una persona (vedi CONTRATTO.md, giochi dal vivo).
const KBOT = (S, p, B, eta, add) => {
  const f = S.kar[p]; if (!f) return; if (B.a === undefined) { B.a = f.inp; B.b = f.vol; B.at = 0; } const manda = (a, b) => { if (a === B.a && (b === B.b || S.tick < B.at)) return; B.a = a; B.b = b; B.at = S.tick + 4; add(a || b ? 1 : 0, a, b); }; // i pulsanti subito, il volante non più di 15 volte al secondo
  if (KBOT.fermo || S.over || f.fine) return manda(0, 0); const [a, b] = KSIM.pilota(S, f, KBOT.LV[KBOT.lv] ?? 1); manda(a, b); // fermo: nella lezione guidata l'avversario aspetta
};
KBOT.fermo = 0; KBOT.NOMI = ['facili', 'medi', 'difficili']; KBOT.LV = [0, .55, 1.8]; // livello scelto → bravura per KSIM.pilota
 KBOT.lv = typeof store === 'undefined' ? 1 : store.get('lvK', 0);
GIOCHI.add({
  id: 'k', name: 'Covo Kart', sim: KSIM, modes: 'dmt', max: 4, live: 1,
  ok: (u, a, b) => u === 0 && a === 0 && b === 0 || u === 1 && a >= 0 && a < 16 && b >= -KSIM.STERZO && b <= KSIM.STERZO, shot: () => false, // un comando = pulsanti premuti e volante
  valid: s => KSIM.check(s).ok, spare: () => KSIM.PRESETS[Math.floor(Math.random() * KSIM.PRESETS.length)].s, fix: s => s, entry() { return this.mine(); },
  sure: ['via', 'giro', 'arrivo', 'over', 'cassa', 'ogg', 'colpo', 'para', 'scoppio', 'cade', 'torna', 'macchia', 'fulmine', 'falsa'], // si mostrano solo quando sono certi, gli altri in anticipo
  slip(M, o, V) { const L = M.err = M.err || M.pl.map(() => null); V.kar.forEach((f, p) => { const a = o.kar[p], e = L[p] = L[p] || [0, 0, 0]; e[0] += a.x - f.x; e[1] += a.y - f.y; e[2] += a.z - f.z; if (Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) > 9) e[0] = e[1] = e[2] = 0; }); }, // correzioni della previsione (anche per le comparse): chi disegna le assorbe un po' alla volta
  create: (su, seed, map, rule, mode) => KSIM.create(su, seed, map, rule, mode), bot: KBOT,
  stat: { // s corse fatte, g giro migliore in tick, t tempo in tick, h colpi a segno, d derapate con turbo, v vittorie, o oggetti usati
    clean: q => { const n = k => Number(q && q[k]) || 0; return { s: n('s'), g: n('g'), t: n('t'), h: n('h'), d: n('d'), v: n('v'), o: n('o') }; },
    add(a, b) { a.g = a.g && b.g ? Math.min(a.g, b.g) : a.g || b.g; for (const x of ['s', 't', 'h', 'd', 'v', 'o']) a[x] += b[x]; }
  }
});

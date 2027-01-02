// Covo Quiz: iscrizione per la rete e bot. Il bot gira solo da chi ospita e manda gli stessi comandi di una persona, anche al posto di chi si è scollegato.
const QBOT = (S, p, B, eta, add) => {
  const caso = Math.random, L = QBOT.LV[QBOT.lv] || QBOT.LV[1], D = S.dom;
  if (S.fase === 'scelta') { if (!B.t) B.t = 70 + caso() * 90; if (eta < B.t || B.ok) return; B.ok = 1; const o = QSIM.ordine(S), l = QSIM.bottino(S, p).sort((a, b) => o.indexOf(a[0]) - o.indexOf(b[0])), m = l.filter(q => q[0] === l[0][0] || caso() < .2), q = m[caso() * m.length | 0]; return add(3, q[0], q[1]); } // di solito ruba a chi è primo
  if (S.fase === 'punta') { if (!B.t) B.t = 45 + caso() * 90; if (eta < B.t || B.ok) return; B.ok = 1; return add(4, caso() < .55 ? 0 : 1, 0); }
  if (S.fase !== 'domanda' || S.tick > D.dl[p] + 3) { if (S.fase === 'domanda' && !B.via) { B.via = 1; add(1, 4, S.tick); } return; }
  if (!B.t) { // pensa una volta sola: la sa? dopo quanto risponde?
    const d = D.id ? QDOM.by[D.id].d : 2, forte = D.c < 6 ? QBOT.forte(S, p, D.c) : 0, x = QSIM.testo(D); B.sa = caso() < L.sa[d - 1] + forte * .16; B.t = Math.max(38, (L.t + x.q.length * .55) * (.6 + caso() * .9) * (S.sf ? .8 : 1) * (B.sa ? 1 : 1.2)); const a = S.gio[p].ai;
    if (caso() < .2) { const v = S.turn.all.filter(q => q !== p).sort((a, b) => QSIM.somma(S.gio[b]) - QSIM.somma(S.gio[a]))[0], l = [0, 1, 2, 3].filter(k => a[k] > 0 && (k < 2 ? !B.sa : v !== undefined)); if (l.length) B.aiuto = [l[caso() * l.length | 0], v ?? p, 20 + caso() * 30]; }
  }
  if (B.aiuto && eta > B.aiuto[2]) { const [k, v] = B.aiuto; B.aiuto = 0; add(2, k, k < 2 ? p : v); if (k < 2 && caso() < .35) B.sa = 1; return; }
  if (D.ink[p] && !B.ink) { B.ink = 1; B.t += 50; } if (eta < B.t) return;
  const l = [0, 1, 2, 3].filter(i => i !== D.ok && !(D.via[p] >> i & 1) && D.pr[p] !== i), a = B.sa || !l.length ? D.ok : l[caso() * l.length | 0]; B.t = eta + 40; B.sa = caso() < .5; add(1, a, S.tick);
};
QBOT.NOMI = ['facili', 'medi', 'difficili']; QBOT.LV = [{ sa: [.72, .46, .3], t: 150 }, { sa: [.88, .67, .44], t: 125 }, { sa: [.97, .86, .64], t: 90 }]; QBOT.lv = typeof store === 'undefined' ? 1 : store.get('lvQ', 0); // sa: quanto ne sa, per difficoltà; t: tick per pensare, oltre a leggere
QBOT.forte = (S, p, c) => { let h = Math.imul(S.rs0 + p * 7919 + c * 104729 | 1, 0x5bd1e995); h ^= h >>> 15; return ((h >>> 0) % 201 - 100) / 100; }; // ogni bot ha categorie forti e deboli, diverse a ogni partita
GIOCHI.add({
  id: 'q', name: 'Covo Quiz', sim: QSIM, modes: 'dm', max: 4,
  ok: (u, a, b) => u >= 1 && u <= 5 && a >= 0 && a <= 5 && b >= 0 && b <= 200000, shot: () => false,
  valid: s => QSIM.check(s).ok, spare: () => QSIM.PRESETS[Math.floor(Math.random() * QSIM.PRESETS.length)].s, fix: s => s, entry() { return this.mine(); },
  create: (su, seed, map, rule, mode, ex) => QSIM.create(su, seed, map, rule, mode, ex), bot: QBOT,
  stat: { // s domande, g giuste, v volte il più svelto, t tempo delle giuste in tick, m la più svelta, r rubati, k conquistati, x scommesse vinte, f sbagli degli altri sulle sue domande
    clean: q => { const n = k => Number(q && q[k]) || 0; return { s: n('s'), g: n('g'), v: n('v'), t: n('t'), m: n('m'), r: n('r'), k: n('k'), x: n('x'), f: n('f') }; },
    add(a, b) { a.m = a.m && b.m ? Math.min(a.m, b.m) : a.m || b.m; for (const x of ['s', 'g', 'v', 't', 'r', 'k', 'x', 'f']) a[x] += b[x]; }
  }
});

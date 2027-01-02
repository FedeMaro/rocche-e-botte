// Registro dei giochi di CovoHub. Ogni gioco si iscrive due volte: prima il motore (nomegioco/gioco.js, prima di net.js), poi le schermate (nomegioco/app.js, dopo stage.js).
// La rete, la sala e la casa parlano con i giochi solo attraverso questi campi. Il contratto completo è in CONTRATTO.md.
const GIOCHI = {
  list: [],
  add(g) { this.list.push(g); this[g.id] = g; return g; },
  get VER() { return this.list.map(g => g.sim.VER).join('.') + '.h2'; }, // versioni diverse non giocano insieme
  // Un incontro è una stringa corta: gioco, modo, giocatori. 'cd01' = Castle smashers, duello tra 0 e 1. 'st0213' = Rissa Robot, 2 contro 2.
  // Modi: d duello, m tutti contro tutti, t due contro due (le squadre si alternano: posti 0 e 2 contro 1 e 3).
  OK: /^[a-z?][dmt][0-3]{2,4}$/,
  read(s) { return { g: s[0], m: s[1], p: [...s.slice(2)].map(Number) }; },
  mode: { d: 'Duello', m: 'Tutti contro tutti', t: 'Due contro due' },
  // Incontro giocabile da n persone? '?' = gioco ancora da scegliere, al suo turno uno dei giocatori lo decide
  fit(s, n) { if (typeof s !== 'string' || !this.OK.test(s)) return false; const { g, m, p } = this.read(s), G = this[g]; return (g === '?' || !!G && p.length <= G.max && G.modes.includes(m)) && new Set(p).size === p.length && p.every(i => i < n) && (m === 't' ? p.length === 4 || p.length === 3 && !!G && !!G.tre : m === 'm' || p.length === 2); },
  // Tutti insieme in n: 'm' se il gioco ce l'ha, se no a squadre (in tre solo con G.tre: il quarto lo guida il motore), se no niente
  whole(g, n) { const G = this[g]; return G.max < n ? '' : G.modes.includes('m') ? 'm' : G.modes.includes('t') && (n === 4 || n === 3 && G.tre) ? 't' : ''; },
  // Un incontro '?' diventa vero. Se il gioco non ha quel modo o quei posti si spezza in duelli: così nessuno resta a guardare più degli altri
  split(g, m, p) { const G = this[g], n = p.length, s = m => g + m + p.join(''); if (n < 3) return [s('d')]; const w = this.whole(g, n); if (m === 't' && n === 4 && n <= G.max && G.modes.includes('t')) return [s('t')]; if (w) return [s(w)]; return (n === 4 ? [[0, 1], [2, 3]] : [[0, 1], [0, 2], [1, 2]]).map(([a, b]) => g + 'd' + p[a] + p[b]); }
};

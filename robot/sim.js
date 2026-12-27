// Robot Wars, motore deterministico a turni: solo + - * / e sqrt, più un generatore intero con seme. Come per Castle, in rete viaggiano solo i comandi.
// Comando: [tick, posto, azione, a, b]. Azione 0-41 = usa il pezzo di quella casella (a, b = velocità di lancio × 100), 50 = muovi (a = direzione), 51 = mostra la mira (a = casella, b = mira impacchettata),
// 52 = tocco mentre un colpo vola, 53 = sovraccarico, 54 = propulsori su (a = 1) o fermi, 55 = girati, 56 = raddrizzati, 57 = fine turno.
// Per aggiungere un pezzo: una riga in PART, se si usa una voce in ACT, se vola una voce in SHOT, un disegno in draw.js. Per un'arena: una voce in MAPS e uno sfondo in draw.js. Vedi LEGGIMI.md.
const RSIM_SRC = () => {
  const TPS = 30, DT = 1 / TPS, COLS = 7, ROWS = 6, LEN = COLS * ROWS, CELL = .5, GRAV = 15, BUDGET = 120, START = 75, TURN = 25 * TPS, POWER = 10, CAP = .3, REST = 9;
  const abs = Math.abs, sqrt = Math.sqrt, floor = Math.floor, min = Math.min, max = Math.max, clamp = (v, a, b) => max(a, min(b, v));
  const FLIP = 1, RISE = 2, HEAT = 1, SHRINK = 5; // energia per girarsi e raddrizzarsi, rincaro di un'arma riusata nello stesso turno, giri dopo i quali l'arena si stringe

  // cat = m movimento, n neutri, e energia e difesa, a armi. hp resistenza, w peso, cost crediti, e energia per usarlo.
  // use: 'aim' si lancia a fionda, 'self' si usa con un tocco, niente = lavora da solo. v velocità massima, dmg danno, r raggio dello scoppio, push spinta, top = quanti al massimo
  const PART = {
    r: { cat: 'm', name: 'Ruote', hp: 55, w: 3, cost: 3, mode: 'Si guida con le frecce', info: 'Veloci ed economiche. In salita faticano.' },
    t: { cat: 'm', name: 'Cingoli', hp: 105, w: 8, cost: 5, mode: 'Si guida con le frecce', info: 'Lenti, ma salgono ovunque e dimezzano le spinte.' },
    s: { cat: 'm', name: 'Molla', hp: 55, w: 4, cost: 4, e: 3, use: 'aim', v: 15, info: 'Un gran salto dove decidi tu. Più pesi, meno salti.' },
    j: { cat: 'm', name: 'Razzetti', hp: 50, w: 4, cost: 6, e: 3, use: 'aim', v: 13, dmg: 26, r: 1.2, push: 1, info: 'Spinta secca, anche in aria. La fiammata brucia chi sta dietro.' },
    p: { cat: 'm', name: 'Propulsori', hp: 50, w: 4, cost: 8, mode: 'Si vola con ▲ e le frecce', info: 'Voli finché hai energia. Più pesi, più consumi.' },
    f: { cat: 'n', name: 'Telaio leggero', hp: 50, w: 2, cost: 1, info: 'Quasi gratis: tiene insieme il robot e pesa poco.' },
    a: { cat: 'n', name: 'Piastra d’acciaio', hp: 125, w: 7, cost: 3, info: 'Robusta e conveniente, ma pesante.' },
    i: { cat: 'n', name: 'Titanio', hp: 145, w: 4, cost: 6, info: 'Forte come l’acciaio, leggero, costoso.' },
    g: { cat: 'n', name: 'Gomma', hp: 120, w: 3, cost: 2, info: 'Dimezza scoppi e cadute, e smorza le spinte.' },
    m: { cat: 'n', name: 'Specchio', hp: 70, w: 3, cost: 4, info: 'Rimbalza i laser. Coi proiettili si crepa in fretta.' },
    K: { cat: 'e', name: 'Nucleo', hp: 170, w: 6, cost: 0, e: 3, use: 'aim', v: 20, dmg: 34, reach: 13, top: 1, info: 'È la tua vita: se si rompe hai perso. Senza più armi spara un raggio corto dal visore.' },
    b: { cat: 'e', name: 'Batteria', hp: 50, w: 4, cost: 8, top: 3, info: 'Due punti di energia in più a turno. Se si rompe scoppia.' },
    d: { cat: 'e', name: 'Cupola', hp: 60, w: 5, cost: 10, e: 4, use: 'self', top: 1, info: 'Uno scudo tutto intorno, fino al tuo prossimo turno.' },
    q: { cat: 'e', name: 'Scudo frontale', hp: 75, w: 4, cost: 7, e: 2, use: 'self', top: 1, info: 'Rimanda i proiettili che arrivano da davanti. I laser passano.' },
    h: { cat: 'e', name: 'Riparatore', hp: 60, w: 4, cost: 8, e: 3, use: 'self', top: 2, info: 'Ripara i pezzi vicini, Nucleo compreso.' },
    u: { cat: 'a', name: 'Mitragliatrice', hp: 95, w: 4, cost: 7, e: 2, use: 'aim', v: 26, dmg: 19, n: 6, push: .35, info: 'Sei colpi a ventaglio. Consuma poco.' },
    c: { cat: 'a', name: 'Cannone', hp: 100, w: 9, cost: 11, e: 4, use: 'aim', v: 23, dmg: 48, r: 1.5, push: 5, info: 'La palla fa una parabola, colpisce forte e spinge.' },
    o: { cat: 'a', name: 'Mortaio', hp: 100, w: 9, cost: 10, e: 4, use: 'aim', v: 23, dmg: 41, r: 2.1, push: 3, info: 'Tira solo in alto: scavalca tutto e piove sulla testa.' },
    l: { cat: 'a', name: 'Laser', hp: 100, w: 5, cost: 10, e: 4, use: 'aim', v: 20, dmg: 59, info: 'Dritto e immediato, buca fino a tre pezzi. Teme gli specchi.' },
    z: { cat: 'a', name: 'Razzo', hp: 95, w: 5, cost: 10, e: 4, use: 'aim', v: 20, dmg: 56, r: 2, push: 5, tap: 'farlo scoppiare', info: 'Parte piano e accelera. Vola quasi dritto.' },
    w: { cat: 'a', name: 'Missile a ricerca', hp: 95, w: 5, cost: 12, e: 4, use: 'aim', v: 14, dmg: 50, r: 1.5, push: 2, info: 'Insegue da solo il nemico più vicino.' },
    n: { cat: 'a', name: 'Granata', hp: 90, w: 4, cost: 8, e: 3, use: 'aim', v: 21, dmg: 52, r: 2.1, push: 4, info: 'Rimbalza e scoppia dopo due secondi.' },
    y: { cat: 'a', name: 'Bomba a grappolo', hp: 95, w: 6, cost: 12, e: 5, use: 'aim', v: 21, dmg: 24, r: 1.3, n: 5, push: 1.5, tap: 'aprirla', info: 'Si apre in cinque bombette: decidi tu quando.' },
    v: { cat: 'a', name: 'Mina', hp: 80, w: 4, cost: 7, e: 3, use: 'aim', v: 14, dmg: 60, r: 2, push: 6, info: 'Resta a terra e scoppia sotto il primo nemico che passa.' },
    e: { cat: 'a', name: 'Sega', hp: 130, w: 6, cost: 9, e: 3, use: 'aim', v: 20, dmg: 7.2, reach: 2.6, melee: 1, info: 'Fortissima, ma solo da vicino. Passa anche sotto la cupola.' },
    x: { cat: 'a', name: 'Carica esplosiva', hp: 55, w: 4, cost: 5, e: 2, use: 'self', top: 4, dmg: 120, r: 2.9, push: 9, melee: 1, info: 'Scoppia quando vuoi tu, oppure quando te la rompono.' }
  };
  const CATS = [['m', 'Movimento'], ['n', 'Neutri'], ['e', 'Energia e difesa'], ['a', 'Armi']];
  const has = t => Object.hasOwn(PART, t), WHEEL = { r: 1, t: 1 }, BLOW = { b: 1, x: 1 };
  const RULES = [
    { name: 'Nessuna', info: '' },
    { name: 'Gravità lunare', info: 'Si pesa la metà: salti lunghi e colpi che volano lontano.' },
    { name: 'Energia doppia', info: 'Venti punti di energia a turno invece di dieci.' },
    { name: 'Solo corpo a corpo', info: 'Le armi da lontano diventano seghe.' },
    { name: 'Pesi leggeri', info: 'Ogni pezzo pesa la metà: più veloci, ma si vola via per niente.' },
    { name: 'Stesso robot per tutti', info: 'Si sorteggia uno dei robot in gara e lo usano tutti.' }
  ];

  // ---- costruzione: 42 caratteri, una casella ciascuno, dalla riga in basso e da dietro (sinistra) a davanti (destra)
  const kx = k => k % COLS, ky = k => floor(k / COLS), idx = (x, y) => x < 0 || x >= COLS || y < 0 || y >= ROWS ? -1 : y * COLS + x;
  const SIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function linked(on, from) { // caselle collegate per un lato a quella di partenza
    const seen = new Array(LEN).fill(false), q = [from]; seen[from] = true;
    while (q.length) { const k = q.pop(), x = kx(k), y = ky(k); for (const [a, b] of SIDE) { const j = idx(x + a, y + b); if (j >= 0 && !seen[j] && on(j)) { seen[j] = true; q.push(j); } } }
    return seen;
  }
  function check(s) {
    const no = { ok: false, cost: 0, weight: 0, energy: POWER, n: 0, bad: [], err: 'Robot non valido', warn: [], cx: 3.5, cy: 0, cnt: {} };
    if (typeof s !== 'string' || s.length !== LEN) return no; const cnt = {}; let cost = 0, w = 0, x = 0, y = 0, n = 0, low = 99, a = 99, b = -1;
    for (let k = 0; k < LEN; k++) { const t = s[k]; if (t === '.') continue; if (!has(t)) return no; const P = PART[t], h = ky(k); cnt[t] = (cnt[t] || 0) + 1; cost += P.cost; w += P.w; x += P.w * (kx(k) + .5); y += P.w * (h + .5); n++; if (h < low) { low = h; a = 99; b = -1; } if (h === low) { a = min(a, kx(k)); b = max(b, kx(k) + 1); } }
    const core = s.indexOf('K'), bad = [], warn = []; let err = ''; if (core >= 0) { const on = linked(k => s[k] !== '.', core); for (let k = 0; k < LEN; k++) if (s[k] !== '.' && !on[k]) bad.push(k); }
    const over = Object.keys(cnt).find(t => cnt[t] > (PART[t].top || 99));
    if (cnt.K !== 1) err = 'Serve un Nucleo'; else if (cost > BUDGET) err = 'Hai speso troppi crediti'; else if (over) err = 'Troppi: ' + PART[over].name + ', al massimo ' + PART[over].top; else if (bad.length) err = 'I pezzi in rosso sono staccati dal Nucleo';
    if (n) { x /= w; y /= w; } const move = 'rtsjp'.split('').some(t => cnt[t]), arms = Object.keys(cnt).some(t => PART[t].cat === 'a');
    if (!arms) warn.push('Senza armi'); if (!move) warn.push('Senza movimento'); if (n && (x < a + .35 || x > b - .35)) warn.push(x < a + .35 ? 'Sbilanciato: cade all’indietro' : 'Sbilanciato: cade in avanti'); else if (n && y - low > 1.7 * (b - a)) warn.push('Alto e stretto: si ribalta facilmente');
    return { ok: !err, cost, weight: w, energy: POWER + 2 * (cnt.b || 0), n, bad, err, warn, cx: x, cy: y, cnt, move, arms };
  }
  const rows = a => a.slice().reverse().join('').replace(/ /g, '').padEnd(LEN, '.');
  const PRESETS = [
    { name: 'Corazzato', s: rows(['. . . . . . .', '. . a c a . .', '. o a u a i .', '. a h K b i q', '. a a a a a .', '. t t t t t .']) },
    { name: 'Volante', s: rows(['. . . . . . .', '. . . z . . .', '. p i i i p .', '. i w K b i .', '. i i n i i .', '. . r . r . .']) },
    { name: 'Artigliere', s: rows(['. . . . . . .', '. o . c . . .', '. a a a i y .', '. a b K h i q', '. a a a a a .', '. r r r r r .']) },
    { name: 'Laser', s: rows(['. . . . . . .', '. . l a l . .', '. m a a a m .', '. a b K b i m', '. i a d a i .', '. r r r r r .']) },
    { name: 'Sega', s: rows(['. . . . . . .', '. . . . . . .', 'j a a u a e .', '. a b K a a e', '. a s a a a e', '. r r r r r .']) },
    { name: 'Kamikaze', s: rows(['. . . . . . .', '. . a g a . .', '. a z u i x .', '. i b K i i x', '. s i i i x .', '. r r r r r .']) }
  ];
  // Regola "solo corpo a corpo": le armi da lontano diventano seghe; se i crediti non bastano, telaio
  const cheap = s => { while (check(s).cost > BUDGET) { const k = s.lastIndexOf('e'); if (k < 0) break; s = s.slice(0, k) + 'f' + s.slice(k + 1); } return s; };
  const fit = (s, rule) => rule === 3 && typeof s === 'string' ? cheap(s.replace(/[a-z]/g, t => has(t) && PART[t].cat === 'a' && !PART[t].melee ? 'e' : t)) : s;

  const rnd = S => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return (S.rs >>> 8) / 16777216; };

  // ---- arene. build prepara terreno, piattaforme e congegni; late(S, n) si chiama a ogni turno quando l'arena si stringe (n = 1, 2, …)
  // terreno: spezzata simmetrica; piattaforme: reggono solo dall'alto, si muovono solo tra un turno e l'altro
  const land = (S, pts) => { const N = S.W / CELL + 1; for (let i = 0; i < N; i++) { const x = i * CELL; let j = 0; while (j < pts.length - 2 && pts[j + 1][0] < x) j++; const [a, p] = pts[j], [b, q] = pts[j + 1]; S.ground.push(p + (q - p) * clamp((x - a) / (b - a), 0, 1)); } };
  const deck = (S, x, y, w, to) => S.plat.push({ x: x - w / 2, y, w, vx: 0, vy: 0, a: [x - w / 2, y], b: to ? [to[0] - w / 2, to[1]] : null, at: 0, k: S.plat.length });
  const MAPS = [
    { name: 'Arena neon', info: 'Piattaforme che si spostano a ogni turno e una rampa al centro. Poi le pareti si stringono.', wind: 1.6,
      build(S, sp) {
        const c = S.W / 2, y = 2.4; if (S.n < 3) land(S, [[0, y], [c - 5.5, y], [c - 2, y + 2.1], [c + 2, y + 2.1], [c + 5.5, y], [S.W, y]]); else land(S, [[0, y], ...sp.slice(1).flatMap((x, i) => { const m = (sp[i] + x) / 2; return [[m - 3, y], [m - 1, y + 1.2], [m + 1, y + 1.2], [m + 3, y]]; }), [S.W, y]]);
        if (S.n < 3) { for (const d of [-1, 1]) deck(S, c + d * 14, y + 6.2, 6, [c + d * 9.5, y + 6.2]); deck(S, c, y + 4.8, 7, [c, y + 8.6]); }
        else for (let i = 0; i + 1 < sp.length; i++) { const m = (sp[i] + sp[i + 1]) / 2; deck(S, m, i % 2 ? y + 8.2 : y + 4.4, 7, [m, i % 2 ? y + 4.4 : y + 8.2]); }
      }, late(S, n) { S.goal = min(n * S.W * .034, S.W * .31); } },
    { name: 'Fonderia', info: 'Buche di lava e presse che si abbattono ogni tre turni. Alla fine la lava sale.', wind: .8, lava: 1.7,
      build(S, sp) {
        const y = 3.6, pts = [[0, y + 1.6], [2.5, y + 1.6], [5, y]]; for (let i = 0; i + 1 < sp.length; i++) { const m = (sp[i] + sp[i + 1]) / 2, h = S.n < 3 ? 1.6 : .8; pts.push([m - h - 2.2, y], [m - h, .8], [m + h, .8], [m + h + 2.2, y]); if (S.n < 3 || i !== 1) deck(S, m, y + 5, S.n < 3 ? 8 : 6); }
        pts.push([S.W - 5, y], [S.W - 2.5, y + 1.6], [S.W, y + 1.6]); land(S, pts); const c = S.W / 2;
        for (const x of S.n < 3 ? [c - 6.2, c + 6.2] : S.n < 4 ? [c - 11.5, c, c + 11.5] : [sp[0] + 1, sp[1], sp[2], sp[3] - 1]) S.gad.push({ k: 'press', x, w: 4.2, y: 15.5, d: 0, n: S.gad.length % 2 + 2, t: 0 });
      }, late(S) { S.rise = min(S.rise + (S.n > 2 ? .34 : .46), 7.5); } },
    { name: 'Stazione orbitale', info: 'Si pesa poco e chi esce da un lato rientra dall’altro. Poi arriva la tempesta solare.', wind: 0, G: .5, wrap: 1,
      build(S, sp) {
        const y = 2.2, c = S.W / 2, pts = [[0, y + 1]]; sp.forEach((x, i) => { pts.push([x - 4.6, y], [x + 4.6, y]); if (i + 1 < sp.length) pts.push([(x + sp[i + 1]) / 2, y + (S.n < 3 ? 1.7 : 1)]); }); pts.push([S.W, y + 1]); land(S, pts);
        if (S.n < 3) { deck(S, c, y + 6.2, 8); deck(S, c - 10.5, y + 10, 6); deck(S, c + 10.5, y + 10, 6); } else for (let i = 0; i < sp.length; i++) deck(S, i + 1 < sp.length ? (sp[i] + sp[i + 1]) / 2 : S.W - 4, y + (i % 2 ? 9.6 : 6.4), 6.5);
      }, late(S, n) { S.goal = min(n * S.W * .034, S.W * .31); } }
  ];

  function create(setups, seed, map, rule, mode) {
    const n = setups.length, W = n > 3 ? 56 : n > 2 ? 46 : 36; if (!MAPS[map]) map = 0; if (!RULES[rule]) rule = 0; const M = MAPS[map], team = mode === 't' && n === 4;
    const S = { tick: 0, W, n, map, rule, mode: team ? 't' : n > 2 ? 'm' : 'd', len: TURN, G: GRAV * (M.G || 1) * (rule === 1 ? .5 : 1), wrap: M.wrap ? 1 : 0, st: setups.map(() => ({ d: 0, b: 0, k: '', s: 0, h: 0, r: 0, o: 0 })), now: null, who: -1, ground: [], plat: [], gad: [], lava: M.lava || -9, rise: M.lava || -9, edge: 0, goal: 0, push: 0, wall: M.wrap ? 0 : 1, rob: [], junk: [], shots: [], queue: [], saws: [], mines: [], scrap: [], bits: 0, order: [], ev: [], over: 0, ranks: null, tie: false, wind: 0, rs: (seed >>> 0) || 1, rs0: (seed >>> 0) || 1, turn: { p: -1, ph: 'intro', t: 0, n: 0, w: 0, still: 0, done: 0, mid: 0, idle: 0 } };
    for (let i = 0; i < 5; i++) rnd(S); const sp = n > 3 ? [7.4, 21.1, 34.9, 48.6] : n > 2 ? [7.4, 23, 38.6] : [8, 28]; M.build(S, sp);
    if (rule === 5) { const s = setups[floor(rnd(S) * n) % n]; setups = setups.map(() => s); }
    setups.forEach((s, p) => {
      s = fit(s, rule); if (!check(s).ok) s = PRESETS[p % PRESETS.length].s; const x = sp[team ? [0, 3, 1, 2][p] : p], f = body(p, x < W / 2 ? 1 : -1);
      Object.assign(f, { team: team ? p % 2 : p, set: s, e: 0, top: 0, rage: 0, dome: 0, wall: 0, mv: 0, up: 0, fly: 0, rise: 0, run: 0, grip: 0, was: 0, stall: 0, aim: null, took: 0, tot: 0, hp: PART.K.hp, max: PART.K.hp, deadTick: 0, burn: -1, roll: 0, said: 0 });
      f.grid = [...s].map(t => { if (t === '.') return null; const hp = PART[t].hp; f.tot += hp; return { t, hp, max: hp, hit: 0, n: 0 }; }); weigh(S, f); const lo = low(f);
      f.x = x; f.y = H(S, x) + f.cy - lo + .02; S.rob.push(f);
    });
    // chi pesa meno agisce prima; in due contro due si alternano le squadre
    const o = S.rob.map(f => [f.m + rnd(S) * .5, f.p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[1]);
    if (team) { const A = o.filter(p => p % 2 === o[0] % 2), B = o.filter(p => p % 2 !== o[0] % 2); S.order = [A[0], B[0], A[1], B[1]]; } else S.order = o; return S;
  }

  // ---- terreno
  const round = (S, x) => S.wrap ? x < 0 ? x + S.W : x > S.W ? x - S.W : x : x; // sulla stazione il campo è un anello
  function H(S, x) { const n = S.ground.length - 1, q = clamp(round(S, x) / CELL, 0, n - .001), i = floor(q), k = q - i; return S.ground[i] * (1 - k) + S.ground[i + 1] * k; }
  function slope(S, x) { const n = S.ground.length - 1, i = floor(clamp(round(S, x) / CELL, 0, n - .001)); return (S.ground[i + 1] - S.ground[i]) / CELL; }
  function surf(S, x, y) { let b = H(S, x); for (const P of S.plat) if (x >= P.x && x <= P.x + P.w && P.y <= y && P.y > b) b = P.y; return b; } // appoggio più alto sotto y
  const lap = (S, d) => S.wrap ? d > S.W / 2 ? d - S.W : d < -S.W / 2 ? d + S.W : d : d; // distanza più breve, anche passando dal bordo

  // ---- corpi rigidi fatti di caselle. (x, y) = baricentro nel mondo, (cx, cy) = baricentro nella griglia, (c, s) = rotazione, dir = -1 se guarda a sinistra
  // hard = spigoli contro l'arena, whl = ruote [x, y, casella], tips = spigoli contro gli altri robot, on = piattaforme che lo reggono (un bit ciascuna), still = da quanti tick è fermo
  const body = (p, dir) => ({ p, dir, x: 0, y: 0, c: 1, s: 0, vx: 0, vy: 0, w: 0, m: 0, im: 0, ii: 0, cx: 0, cy: 0, rad: 1, px: 0, py: 0, pw: 0, still: 0, on: 0, land: 0, jolt: 0, dirty: 0, grid: [], hard: [], whl: [], tips: [] });
  const world = (f, lx, ly) => { const a = (lx - f.cx) * f.dir, b = ly - f.cy; return { x: f.x + f.c * a - f.s * b, y: f.y + f.s * a + f.c * b }; };
  const local = (f, x, y) => { const dx = x - f.x, dy = y - f.y; return { lx: (f.c * dx + f.s * dy) * f.dir + f.cx, ly: f.c * dy - f.s * dx + f.cy }; };
  const pos = (f, k) => world(f, kx(k) + .5, ky(k) + .5);
  const cellAt = (f, x, y) => { const l = local(f, x, y), k = idx(floor(l.lx), floor(l.ly)); return k >= 0 && f.grid[k] ? k : -1; };
  const low = f => { let lo = 99; for (const [, y] of f.hard) lo = min(lo, y); for (const q of f.whl) lo = min(lo, q[1] - .5); return lo; };
  function weigh(S, f) { // peso, baricentro, inerzia e contorno: si rifà quando si perde un pezzo, senza spostare il robot
    const G = f.grid, half = S.rule === 4 ? .5 : 1; let m = 0, x = 0, y = 0; for (let k = 0; k < LEN; k++) if (G[k]) { const w = PART[G[k].t].w * half; m += w; x += w * (kx(k) + .5); y += w * (ky(k) + .5); } if (!m) return;
    x /= m; y /= m; if (f.m) { const q = world(f, x, y), dx = q.x - f.x, dy = q.y - f.y; f.vx -= f.w * dy; f.vy += f.w * dx; f.x = q.x; f.y = q.y; } f.cx = x; f.cy = y; f.m = m; f.im = 1 / m; f.still = 0;
    let I = 0, R = 0; for (let k = 0; k < LEN; k++) if (G[k]) { const a = kx(k) + .5 - x, b = ky(k) + .5 - y, d = a * a + b * b; I += PART[G[k].t].w * half * (d + .17); R = max(R, d); } f.ii = 1 / (I * 1.2); f.rad = sqrt(R) + .75;
    f.hard = []; f.whl = []; f.tips = []; const at = (a, b, all) => { const k = idx(a, b); return k >= 0 && G[k] && (all || !WHEEL[G[k].t]) ? k : -1; };
    for (let k = 0; k < LEN; k++) if (G[k] && WHEEL[G[k].t]) f.whl.push([kx(k) + .5, ky(k) + .5, k]);
    for (let b = 0; b <= ROWS; b++) for (let a = 0; a <= COLS; a++) for (const all of [0, 1]) { const q = [at(a - 1, b - 1, all), at(a, b - 1, all), at(a - 1, b, all), at(a, b, all)], n = q.filter(k => k >= 0), diag = n.length === 2 && ((q[0] >= 0 && q[3] >= 0) || (q[1] >= 0 && q[2] >= 0)); if (all ? n.length === 1 || diag : n.length === 1 || n.length === 2) (all ? f.tips : f.hard).push([a, b, n[0]]); }
  }
  const wake = f => { f.still = 0; };
  function shove(S, f, x, y, jx, jy) { // colpo secco in un punto: sposta e fa ruotare
    let g = 0, t = 0; for (const q of f.grid) if (q) { if (q.t === 'g') g++; if (q.t === 't') t++; } let z = max(.5, 1 - g * .08); if (t && f.land > 0) z *= .5; jx *= z; jy *= z;
    const rx = clamp(lap(S, x - f.x), -3, 3), ry = clamp(y - f.y, -3, 3); f.vx += jx * f.im; f.vy += jy * f.im; f.w = clamp(f.w + (rx * jy - ry * jx) * f.ii * .55, -7, 7); const v = sqrt(f.vx * f.vx + f.vy * f.vy); if (v > 17) { f.vx *= 17 / v; f.vy *= 17 / v; } wake(f);
  }
  const count = (f, t) => { let n = 0; for (const q of f.grid) if (q && q.t === t) n++; return n; }, thrust = f => count(f, 'p') > 0;
  const speed = f => clamp(6.4 - f.m * .02, 3, 6) * (count(f, 'r') ? 1 : .72), thirst = f => .16 + f.m * .0022, drain = f => (1.2 + f.m * .014) * (count(f, 'p') > 1 ? .85 : 1); // velocità, consumo per passo, consumo al secondo in volo
  function touch(S, f, L, mine) { // contatti del corpo con pavimento, piattaforme e pareti
    const run = mine && f.mv && !f.fly ? f.run : 0, add = (k, x, y, nx, ny, d, mu, vt, ux, uy, arm = 1) => L.push({ a: f, b: null, k, j: -1, z: 0, arm, x, y, nx, ny, d, mu, vt, ux, uy, jn: 0, jt: 0, ax: 0, ay: 0, bx: 0, by: 0, kn: 0, kt: 0, bias: 0, v0: 0 });
    const lo = f.y - f.rad; let near = false; for (const P of S.plat) if (f.on >> P.k & 1 && lo < P.y) near = true; const dry = lo > maxH(S, f.x, f.rad), side = S.wall && (f.x - f.rad < S.edge || f.x + f.rad > S.W - S.edge); if (dry && !near && !side) return;
    const probe = (lx, ly, k, r, mu, vt, arm) => {
      const a = (lx - f.cx) * f.dir, b = ly - f.cy, x = f.x + f.c * a - f.s * b, y = f.y + f.s * a + f.c * b;
      if (!dry) { const g = H(S, x), q = slope(S, x), l = 1 / sqrt(1 + q * q), d = (g - y) * l + r; if (d > -.015) add(k, x + q * l * r, y - l * r, -q * l, l, d, mu, vt, 0, 0, arm); }
      if (near) for (const P of S.plat) if (f.on >> P.k & 1 && x > P.x && x < P.x + P.w) { const d = P.y - y + r; if (d > -.015 && d < 1.2 + r) add(k, x, y - r, 0, 1, d, mu, vt, P.vx, P.vy, arm); }
      if (side) { if (x - r < S.edge) add(k, x - r, y, 1, 0, S.edge - x + r, .1, 0, S.push, 0); if (x + r > S.W - S.edge) add(k, x + r, y, -1, 0, x + r - S.W + S.edge, .1, 0, -S.push, 0); }
    };
    const drag = run ? .2 : .6; for (const [x, y, k] of f.hard) probe(x, y, k, 0, drag, 0); for (const [x, y, k] of f.whl) probe(x, y, k, .5, f.grid[k].t === 't' ? 2.4 : 1.2, run, run ? 0 : .3); // le ruote spingono senza impennare
  }
  function maxH(S, x, r) { let h = -9; for (let i = -r; i <= r + .5; i += CELL) h = max(h, H(S, x + i)); return h + .1; }
  const pair = (a, b, k, j, x, y, nx, ny, d, z) => ({ a, b, k, j, z, arm: 1, x, y, nx, ny, d, mu: .25, vt: 0, ux: 0, uy: 0, jn: 0, jt: 0, ax: 0, ay: 0, bx: 0, by: 0, kn: 0, kt: 0, bias: 0, v0: 0 });
  function clash(S, A, B, L) { // robot contro robot: gli spigoli di uno dentro le caselle dell'altro
    const sh = B.x + lap(S, A.x - B.x) - A.x, dx = A.x + sh - B.x, dy = A.y - B.y, R = A.rad + B.rad; if (dx * dx + dy * dy > R * R) return;
    for (const [f, o, z] of [[A, B, sh], [B, A, -sh]]) for (const [a, b, k] of f.tips) {
      const q = world(f, a, b), l = local(o, q.x + z, q.y), gx = floor(l.lx), gy = floor(l.ly), j = idx(gx, gy); if (j < 0 || !o.grid[j]) continue; const u = l.lx - gx, v = l.ly - gy, free = (a, b) => { const i = idx(gx + a, gy + b); return i < 0 || !o.grid[i]; }; let d = 9, nx = 0, ny = 0;
      if (free(-1, 0) && u < d) { d = u; nx = -1; ny = 0; } if (free(1, 0) && 1 - u < d) { d = 1 - u; nx = 1; ny = 0; } if (free(0, 1) && 1 - v < d) { d = 1 - v; nx = 0; ny = 1; } if (free(0, -1) && v < d) { d = v; nx = 0; ny = -1; }
      if (d > 8) { const e = sqrt(dx * dx + dy * dy) || 1, sg = f === A ? 1 : -1; L.push(pair(f, o, k, j, q.x, q.y, dx / e * sg, dy / e * sg, .3, z)); continue; } if (d < .03) continue; nx *= o.dir; L.push(pair(f, o, k, j, q.x, q.y, o.c * nx - o.s * ny, o.s * nx + o.c * ny, d - .03, z));
    }
  }
  const kick = (f, rx, ry, jx, jy, g) => { f.vx += jx * f.im * g; f.vy += jy * f.im * g; f.w += (rx * jy - ry * jx) * f.ii * g; }, nudge = (f, rx, ry, jx, jy, g) => { f.px += jx * f.im * g; f.py += jy * f.im * g; f.pw += (rx * jy - ry * jx) * f.ii * g; };
  function solve(L, h) { // impulsi in sequenza; la penetrazione si corregge a parte, senza aggiungere velocità
    for (const q of L) {
      const { a, b, nx, ny } = q, tx = ny, ty = -nx; q.ax = q.x - a.x; q.ay = q.y - a.y; let rn = q.ax * ny - q.ay * nx, rt = (q.ax * ty - q.ay * tx) * q.arm, kn = a.im + rn * rn * a.ii, kt = a.im + rt * rt * a.ii;
      if (b) { q.bx = q.x + q.z - b.x; q.by = q.y - b.y; rn = q.bx * ny - q.by * nx; rt = q.bx * ty - q.by * tx; kn += b.im + rn * rn * b.ii; kt += b.im + rt * rt * b.ii; } q.kn = kn > 0 ? 1 / kn : 0; q.kt = kt > 0 ? 1 / kt : 0;
      let vx = a.vx - a.w * q.ay - q.ux, vy = a.vy + a.w * q.ax - q.uy; if (b) { vx -= b.vx - b.w * q.by; vy -= b.vy + b.w * q.bx; } const vn = vx * nx + vy * ny; q.v0 = vn; q.bias = !b && !ny && vn < -2 ? -vn * .6 : a.bounce && vn < -2 ? -vn * .3 : 0;
    }
    for (let i = 0; i < 8; i++) for (const q of L) {
      const { a, b, nx, ny } = q, tx = ny, ty = -nx; let vx = a.vx - a.w * q.ay - q.ux, vy = a.vy + a.w * q.ax - q.uy; if (b) { vx -= b.vx - b.w * q.by; vy -= b.vy + b.w * q.bx; }
      const top = q.mu * q.jn, old = q.jt, turn = a.w * (q.ax * ty - q.ay * tx) * (1 - q.arm); q.jt = clamp(old + (q.vt + turn - (vx * tx + vy * ty)) * q.kt, -top, top); let j = q.jt - old; kick(a, q.ax * q.arm, q.ay * q.arm, tx * j, ty * j, 1); if (b) kick(b, q.bx, q.by, tx * j, ty * j, -1);
      vx = a.vx - a.w * q.ay - q.ux; vy = a.vy + a.w * q.ax - q.uy; if (b) { vx -= b.vx - b.w * q.by; vy -= b.vy + b.w * q.bx; } const was = q.jn; q.jn = max(0, was + (q.bias - (vx * nx + vy * ny) - (q.d < 0 ? -q.d / h : 0)) * q.kn); j = q.jn - was; kick(a, q.ax, q.ay, nx * j, ny * j, 1); if (b) kick(b, q.bx, q.by, nx * j, ny * j, -1);
    }
    for (const q of L) q.jt = 0; // da qui jt serve per la correzione di posizione
    for (let i = 0; i < 4; i++) for (const q of L) { if (q.d < .012) continue; const { a, b, nx, ny } = q; let v = (a.px - a.pw * q.ay) * nx + (a.py + a.pw * q.ax) * ny; if (b) v -= (b.px - b.pw * q.by) * nx + (b.py + b.pw * q.bx) * ny; const was = q.jt; q.jt = max(0, was + (min(5, (q.d - .01) * .25 / h) - v) * q.kn); const j = q.jt - was; nudge(a, q.ax, q.ay, nx * j, ny * j, 1); if (b) nudge(b, q.bx, q.by, nx * j, ny * j, -1); }
  }
  function spin(f, a) { const c = f.c - f.s * a, s = f.s + f.c * a, l = 1 / sqrt(c * c + s * s); f.c = c * l; f.s = s * l; }
  const tilt = f => f.c > 0 ? f.s : f.s < 0 ? -1 : 1; // quanto manca per stare dritto, col segno
  const asleep = f => f.still >= REST;

  function bodies(S) {
    const T = S.turn, all = S.rob.filter(f => !f.deadTick).concat(S.junk), h = DT / 3, ph = T.ph === 'play', calm = !ph && T.w > 45, stir = calm ? 1 : .45; for (const f of all) { if (f.jolt > 0) f.jolt--; if (f.land > 0 && !asleep(f)) f.land--; }
    for (const f of S.rob) if (!f.deadTick) pilot(S, f, ph && T.p === f.p);
    for (let i = 0; i < 3; i++) {
      const L = [], live = all.filter(f => !asleep(f)); if (!live.length) break;
      for (const f of live) { // soffitto morbido: a gravità bassa un salto non deve sparire dallo schermo
        f.vy -= S.G * h * (f.fly || f.rise ? 0 : 1); if (f.y > 20 && f.vy > 0) f.vy *= .9; f.w *= .994; touch(S, f, L, ph && T.p === f.p);
      }
      for (let a = 0; a < S.rob.length; a++) for (let b = a + 1; b < S.rob.length; b++) { const A = S.rob[a], B = S.rob[b]; if (A.deadTick || B.deadTick || asleep(A) && asleep(B)) continue; const n = L.length; clash(S, A, B, L); if (L.length > n) { if (asleep(A) && abs(B.vx) + abs(B.vy) > stir) wake(A); if (asleep(B) && abs(A.vx) + abs(A.vy) > stir) wake(B); } }
      const doze = all.filter(asleep).map(f => [f, f.im, f.ii]); for (const [f] of doze) f.im = f.ii = 0; solve(L, h); for (const [f, a, b] of doze) { f.im = a; f.ii = b; f.px = f.py = f.pw = 0; }
      for (const q of L) bump(S, q);
      for (const f of live) { f.w = clamp(f.w, -9, 9); f.x += (f.vx + f.px) * h; f.y += (f.vy + f.py) * h; spin(f, (f.w + f.pw) * h); f.px = f.py = f.pw = 0; if (S.wrap && (f.x < 0 || f.x > S.W)) { const x = f.x < 0 ? S.W : 0; f.x += x ? S.W : -S.W; f.was += x ? S.W : -S.W; if (f.set) S.ev.push({ e: 'round', p: f.p, x, y: f.y }); } }
    }
    for (const f of all) { // piattaforme su cui si può stare, sonno
      if (asleep(f)) continue; let lo = 99; for (const [a, b] of f.hard) lo = min(lo, f.y + f.s * (a - f.cx) * f.dir + f.c * (b - f.cy)); for (const [a, b] of f.whl) lo = min(lo, f.y + f.s * (a - f.cx) * f.dir + f.c * (b - f.cy) - .5);
      for (const P of S.plat) { if (f.x < P.x - .45 || f.x > P.x + P.w + .45 || f.y < P.y - .2) f.on &= ~(1 << P.k); else if (lo > P.y - .12) f.on |= 1 << P.k; }
      if (calm && f.land && abs(f.vx) + abs(f.vy) < 1.2) { f.vx *= .8; f.vy *= .8; f.w *= .8; } const lull = calm ? .5 : .16; // dopo un secondo e mezzo ci si assesta per forza: nessun robot in bilico tiene ferma la partita
      if (f.land && !f.mv && !f.fly && !f.rise && abs(f.vx) + abs(f.vy) < lull && abs(f.w) < lull * .56) { if (++f.still >= REST) f.vx = f.vy = f.w = 0; } else f.still = 0;
    }
    for (const P of S.plat) if (P.vx || P.vy) for (const f of all) if (f.on >> P.k & 1) wake(f);
  }
  const soft = (f, k) => f.grid[k] && f.grid[k].t === 'g' ? .5 : 1;
  function bump(S, q) { // conseguenze di un contatto: appoggio, botte, ruote che spingono
    const { a, b } = q, v = -q.v0; if (q.jn <= 0) return; if (q.ny > .3) a.land = 3; if (b && q.ny < -.3) b.land = 3; if (!a.set) return;
    if (!b) { const c = a.grid[q.k]; if (q.vt && c && WHEEL[c.t]) a.grip = 1; if (v < 4 || a.jolt) return; a.jolt = 10; S.ev.push(q.ny ? { e: v > 9.5 ? 'slam' : 'thud', x: q.x, y: q.y, p: a.p, v } : { e: 'rope', x: q.x, y: q.y }); if (v > 9.5 && q.ny) hurt(S, a, q.k, (v - 9) * 7 * soft(a, q.k) * (count(a, 'g') ? .75 : 1)); return; }
    if (v > 2.6 && !a.jolt && !b.jolt) { a.jolt = b.jolt = 14; const f = clamp(b.m / a.m, .6, 1.7), n = a.team === b.team ? 0 : min(34, (v - 2) * 6); /* tra alleati ci si spinge senza farsi male */ S.ev.push({ e: 'crash', x: q.x, y: q.y, v }); hurt(S, a, q.k, n * f * soft(a, q.k)); hurt(S, b, q.j, n / f * soft(b, q.j)); }
  }
  function pilot(S, f, mine) { // comandi di guida, volo, raddrizzamento
    if (!mine) f.mv = f.up = 0; if ((f.mv || f.up) && f.e <= .02) { f.e = 0; f.mv = f.up = 0; S.ev.push({ e: 'empty', p: f.p, x: f.x, y: f.y }); }
    if (f.rise > 0) { f.rise--; wake(f); f.vy = f.y - surf(S, f.x, f.y) < f.rad + .3 && f.rise > 8 ? 3.4 : 0; f.vx *= .8; f.w = -tilt(f) * 9; if (f.rise <= 0 || f.c > .995 && f.rise < 24) { f.rise = 0; f.w = 0; } return; }
    const can = thrust(f), g = clamp(1.25 - f.m * .004, .6, 1.1), level = () => { f.w += clamp(-tilt(f) * 6 - f.w, -1, 1); };
    if (can && (f.up || f.mv && !f.land)) { f.fly = 1; wake(f); f.e = max(0, f.e - drain(f) * DT * (f.up ? 1 : .6)); f.vy += clamp((f.up ? 6 * g : 0) - f.vy, -.7, .7); f.vx += clamp(f.mv * 6.6 * g - f.vx, -.45, .45); level(); if (f.y > 17 && f.vy > 0) f.vy = 0; } // volo comandato
    else if (f.fly) { if (!can || f.land) f.fly = 0; else { wake(f); f.vy += clamp(-4 - f.vy, -.5, .8); f.vx *= .95; level(); } } // planata: chi ha i propulsori atterra piano
    if (f.mv && !f.fly) drive(S, f); else f.stall = f.run = 0; f.grip = 0;
  }
  function drive(S, f) { // consumo e, se non si va avanti, il perché
    wake(f); f.run = clamp(f.run + f.mv * .5, -speed(f), speed(f)); if (f.run * f.mv < 0) f.run = 0; const go = (f.x - f.was) * f.mv; f.was = f.x; if (go > .02 && f.grip) { const d = min(go, .4); f.e = max(0, f.e - d * thirst(f)); f.roll += d * f.mv; f.stall = 0; return; } if (++f.stall < 14 || f.said === S.turn.n * 10 + f.mv) return; f.said = S.turn.n * 10 + f.mv;
    const block = S.rob.some(o => { const d = lap(S, o.x - f.x) * f.mv; return o !== f && !o.deadTick && d > 0 && d < o.rad + f.rad && abs(o.y - f.y) < 6; });
    S.ev.push({ e: 'stuck', p: f.p, x: f.x, y: f.y, why: !f.whl.length ? 'none' : f.c < .6 ? 'flip' : !f.grip ? f.land ? 'lift' : 'air' : block ? 'robot' : S.wall && (f.mv < 0 ? f.x - f.rad < S.edge + .6 : f.x + f.rad > S.W - S.edge - .6) ? 'wall' : slope(S, f.x + f.mv * 2.5) * f.mv > .3 ? 'steep' : 'heavy' });
  }

  // ---- danni
  const foes = (S, p) => S.rob.filter(f => !f.deadTick && (p < 0 || f.team !== S.rob[p].team)), heart = f => f.grid.findIndex(q => q && q.t === 'K');
  function tally(S, f, n) { const p = S.who >= 0 ? S.who : S.turn.p, q = S.st[p]; if (!q || S.rob[p].team === f.team) return; const d = n / f.tot * 100, w = S.now; q.d += d; if (w && w.p === p) { if (!w.d) q.h++; w.d += d; if (w.d > q.b) { q.b = w.d; q.k = w.k; } } }
  function hurt(S, f, k, amt, mild) {
    const q = f.grid[k]; if (!q || S.over || !(amt > 0) || !(q.hp > 0)) return 0; if (mild && BLOW[q.t]) amt = min(amt, q.hp - 1); // uno scoppio in casa non ne fa partire altri: niente reazioni a catena
    if (q.t === 'K') { const left = max(0, q.max * CAP - f.took); if (amt > left) { if (left > 0) S.ev.push({ e: 'cap', p: f.p, ...pos(f, k) }); amt = left; } f.took += min(amt, q.hp); } const real = min(q.hp, amt); if (!(real > 0)) return 0; q.hp -= real; q.hit = 6;
    if (q.t === 'K') { f.hp = q.hp; S.ev.push({ e: 'core', p: f.p, d: real / q.max * 100, ...pos(f, k) }); } if (q.hp < .01) { q.hp = 0; f.dirty = 1; q.by = S.who >= 0 ? S.who : S.turn.p; } if (f.rage < 100) { f.rage = min(100, f.rage + real * .17); if (f.rage >= 100) S.ev.push({ e: 'full', p: f.p, x: f.x, y: f.y }); } tally(S, f, real); return real;
  }
  // Scoppio: ogni pezzo in mezzo ferma metà della botta, così le corazze proteggono davvero quello che c'è dietro. o = { k, p chi tira (-1 nessuno), o a chi va il merito, r, dmg, push, vx, vy }
  function blast(S, o, x, y, df, dk) {
    const r = o.r, who = o.p >= 0 ? S.rob[o.p] : null; S.who = o.o === undefined ? o.p : o.o; S.ev.push({ e: 'boom', x, y, r: max(.7, r), k: o.k, p: o.p }); let sum = 0;
    for (const f of S.rob) {
      if (f.deadTick) continue; const X = f.x + lap(S, x - f.x), dx = X - f.x, dy = y - f.y; if (dx * dx + dy * dy > (f.rad + r) * (f.rad + r)) continue; const l = local(f, X, y), part = who && f === who ? .35 : who && f.team === who.team ? .5 : 1; let got = 0, near = 9, nk = -1;
      for (let k = 0; k < LEN; k++) {
        const q = f.grid[k]; if (!q || q.hp <= 0) continue; const a = kx(k) + .5 - l.lx, b = ky(k) + .5 - l.ly, D = sqrt(a * a + b * b), d = max(0, D - .5); if (d < near) { near = d; nk = k; } const main = f === df && k === dk; if (d > r && !main) continue; let z = main ? 1 : 1 - .62 * d / r;
        if (!main) { const n = Math.ceil(D / .45); let last = k; for (let i = 1; i < n; i++) { const j = idx(floor(l.lx + a * i / n), floor(l.ly + b * i / n)); if (j >= 0 && j !== k && j !== last && f.grid[j] && f.grid[j].hp > 0) { last = j; z *= .52; } } }
        got += hurt(S, f, k, o.dmg * z * part * (q.t === 'g' ? .5 : q.t === 'm' ? 1.5 : 1), o.mild);
      }
      if (near < r && nk >= 0 && o.push) { const c = pos(f, nk); let ex = f.x - X, ey = f.y - y + .9, e = sqrt(ex * ex + ey * ey) || 1; const z = o.push * 78 * (1 - .5 * near / r) * (part < 1 ? .6 : 1); if (f === df && o.vx) { const v = sqrt(o.vx * o.vx + o.vy * o.vy) || 1; ex = ex / e + o.vx / v; ey = ey / e + .25; e = sqrt(ex * ex + ey * ey) || 1; } shove(S, f, c.x, c.y, ex / e * z, ey / e * z); }
      if (got) S.ev.push({ e: 'dmg', p: f.p, d: got, x, y }); sum += got;
    }
    S.mines = S.mines.filter(m => { const a = lap(S, m.x - x), b = m.y - y; if (a * a + b * b > r * r) return true; S.ev.push({ e: 'pop', x: m.x, y: m.y }); return false; }); S.who = -1; return sum;
  }
  function heal(f, k, n) { const q = f.grid[k]; if (!q || q.hp <= 0) return 0; n = min(n, q.max - q.hp); if (n < .5) return 0; q.hp += n; if (q.t === 'K') f.hp = q.hp; return n; }
  function detach(S, f) { // a fine tick: toglie i pezzi rotti, stacca quelli rimasti senza Nucleo
    f.dirty = 0; const lost = []; for (let k = 0; k < LEN; k++) { const q = f.grid[k]; if (q && q.hp <= 0) { lost.push([k, q, pos(f, k)]); f.grid[k] = null; } } if (!lost.length) return;
    for (const [k, q, at] of lost) { S.ev.push({ e: 'break', p: f.p, t: q.t, k, ...at }); if (q.t === 'K') { f.hp = 0; continue; } const w = S.rob[q.by]; if (w && w.team !== f.team) S.st[q.by].r++; if (BLOW[q.t]) S.queue.push({ w: 4, k: q.t, x: at.x, y: at.y, o: q.by, p: -1 }); else if (++S.bits % 2) drop(S, at.x, at.y, q.t, f.vx, f.p); }
    if (f.hp <= 0) return; const on = linked(k => !!f.grid[k], heart(f));
    for (let k = 0; k < LEN; k++) if (f.grid[k] && !on[k]) { const part = linked(j => !!f.grid[j] && !on[j], k), g = f.grid.map((q, j) => part[j] ? q : null); chunk(S, f, g); for (let j = 0; j < LEN; j++) if (part[j]) f.grid[j] = null; } weigh(S, f);
  }
  function chunk(S, f, g) { // pezzo di robot che cade: corpo vero, ma non urta i robot, così non incastra nessuno
    const b = body(f.p, f.dir); b.grid = g; weigh(S, b); const q = world(f, b.cx, b.cy); b.x = q.x; b.y = q.y; b.c = f.c; b.s = f.s; b.w = f.w + (rnd(S) - .5) * 3; b.vx = f.vx - f.w * (q.y - f.y) + (q.x > f.x ? 1 : -1) * (1 + rnd(S)); b.vy = f.vy + f.w * (q.x - f.x) + 2; b.bounce = 1; b.t = 0; b.on = f.on; b.id = ++S.bits; S.junk.push(b); S.ev.push({ e: 'fall', p: f.p, x: q.x, y: q.y, n: g.filter(Boolean).length });
    if (S.junk.length > 8) scatter(S, S.junk.shift());
  }
  function drop(S, x, y, t, vx, p) { if (S.scrap.length > 9) S.scrap.shift(); S.scrap.push({ x, y, vx: vx * .4 + (rnd(S) - .5) * 5, vy: 5 + rnd(S) * 3, t, p, a: 0 }); }
  function scatter(S, b) { let n = 0; for (let k = 0; k < LEN; k++) if (b.grid[k] && n++ % 3 === 0) { const q = pos(b, k); drop(S, q.x, q.y, b.grid[k].t, 0, b.p); } }

  // ---- armi e movimenti speciali: ACT = cosa succede quando si usa il pezzo, SHOT = come vola il colpo
  const launch = (f, t, m, vx, vy, o) => ({ k: t, p: f.p, o: f.p, x: m.x, y: m.y, vx, vy, age: 0, out: 0, tap: 0, ...o });
  const muzzle = (f, k, vx, vy) => { const q = pos(f, k), l = sqrt(vx * vx + vy * vy) || 1; return { x: q.x + vx / l * .55, y: q.y + vy / l * .55 }; };
  const recoil = (S, f, k, vx, vy, n) => { const l = sqrt(vx * vx + vy * vy) || 1, q = pos(f, k); shove(S, f, q.x, q.y, -vx / l * n * 9, -vy / l * n * 2); };
  const gun = t => (S, f, k, vx, vy) => { S.shots.push(launch(f, t, muzzle(f, k, vx, vy), vx, vy)); recoil(S, f, k, vx, vy, PART[t].w * .5); };
  const ACT = {
    s(S, f, k, vx, vy) { const z = clamp(1.32 - f.m * .0052, .55, 1.15); f.vx = f.vx * .3 + vx * z; f.vy = max(f.vy, 0) * .3 + vy * z; f.w *= .2; wake(f); f.land = 0; S.ev.push({ e: 'jump', p: f.p, k, ...pos(f, k) }); },
    j(S, f, k, vx, vy) { const z = clamp(1.3 - f.m * .005, .5, 1.15), q = pos(f, k), l = sqrt(vx * vx + vy * vy) || 1; f.vx = f.vx * .5 + vx * z; f.vy = f.vy * .5 + vy * z; f.w = clamp(f.w * .5 + ((q.x - f.x) * vy - (q.y - f.y) * vx) * .02, -2, 2); wake(f); f.land = 0; S.ev.push({ e: 'boost', p: f.p, k, dx: -vx / l, dy: -vy / l, ...q });
      for (let d = .6; d < 4.4; d += .3) { const x = q.x - vx / l * d, y = q.y - vy / l * d, on = o => cellAt(o, o.x + lap(S, x - o.x), y), o = S.rob.find(o => o.team !== f.team && !o.deadTick && on(o) >= 0); if (o) { const P = PART.j; blast(S, { k: 'j', p: f.p, r: P.r, dmg: P.dmg, push: P.push }, x, y, o, on(o)); break; } } },
    d(S, f) { f.dome = 105; S.ev.push({ e: 'dome', p: f.p, x: f.x, y: f.y }); },
    q(S, f) { f.wall = 1; S.ev.push({ e: 'wall', p: f.p, x: f.x, y: f.y }); },
    h(S, f, k) { let n = 0; for (let j = 0; j < LEN; j++) { const a = kx(j) - kx(k), b = ky(j) - ky(k); if (f.grid[j] && a * a + b * b < 3) n += heal(f, j, f.grid[j].t === 'K' ? 16 : 34); } S.ev.push({ e: 'heal', p: f.p, n, ...pos(f, k) }); },
    u(S, f, k, vx, vy) { for (let i = 0; i < PART.u.n; i++) { const a = (rnd(S) - .5) * .15; S.queue.push({ w: i * 3, k: 'u', p: f.p, c: k, vx: vx - vy * a, vy: vy + vx * a }); } },
    z(S, f, k, vx, vy) { const l = sqrt(vx * vx + vy * vy) || 1; S.shots.push(launch(f, 'z', muzzle(f, k, vx, vy), vx * .3, vy * .3, { dx: vx / l, dy: vy / l, top: l })); },
    c: gun('c'), o: gun('o'), w: gun('w'), n: gun('n'), y: gun('y'), v: gun('v'), l: (S, f, k, vx, vy) => beam(S, f, k, vx, vy, 3), K: (S, f, k, vx, vy) => beam(S, f, k, vx, vy, 1),
    e(S, f, k, vx, vy) { const l = sqrt(vx * vx + vy * vy) || 1; S.saws.push({ p: f.p, k, dx: vx / l, dy: vy / l, t: 0 }); },
    x(S, f, k) { const q = pos(f, k), P = PART.x; f.grid[k] = { ...f.grid[k], t: 'f', hp: 0, by: -1 }; f.dirty = 1; blast(S, { k: 'x', p: f.p, r: P.r, dmg: P.dmg, push: P.push, mild: 1 }, q.x, q.y); }
  };
  const spent = s => { const P = PART[s.k]; return { k: s.k, p: s.p, o: s.o, r: P.r, dmg: P.dmg, push: P.push, vx: s.vx, vy: s.vy }; }, burst = (S, s, r) => { const o = spent(s); if (r) o.r = r; blast(S, o, s.x, s.y); return true; };
  const split = (S, s) => { S.ev.push({ e: 'split', x: s.x, y: s.y }); for (let i = 0; i < PART.y.n; i++) S.shots.push({ ...s, m: 1, tap: 1, age: 0, vx: s.vx * .75 + (i - 2) * 1.9, vy: s.vy * .5 + 2.4 - abs(i - 2) * .5 }); return true; };
  const mate = (S, s, f) => f.p === s.p ? .35 : s.p >= 0 && f.team === S.rob[s.p].team ? .5 : 1;
  const SHOT = { // g = gravità, step = guida o miccia (vero = finito), hit = tocca qualcosa (vero = finito; senza, scoppia), tap = tocco in volo
    u: { g: .3, hit(S, s, h) { S.ev.push({ e: 'ping', x: s.x, y: s.y, on: h.f ? 1 : 0 }); if (!h.f) return true; const P = PART.u; S.who = s.o; const d = hurt(S, h.f, h.k, P.dmg * (h.f.grid[h.k].t === 'm' ? 1.5 : 1) * mate(S, s, h.f)); S.who = -1; shove(S, h.f, s.x, s.y, s.vx * P.push, s.vy * P.push * .5); if (d) S.ev.push({ e: 'dmg', p: h.f.p, d, x: s.x, y: s.y }); return true; } },
    c: { g: 1 }, o: { g: 1.35 },
    z: { g: .12, step(S, s) { const v = min(27, 6 + s.age * 1.15) * (.55 + s.top / 20 * .45); s.vx = s.dx * v; s.vy = s.dy * v - s.age * .035; return s.age > 130 && burst(S, s); }, tap: (S, s) => burst(S, s, 2.4) },
    w: { g: 0, step(S, s) {
      if (s.age > 170) return burst(S, s); if (s.age < 9) return false; let t = null, m = 1e9; for (const f of foes(S, s.p)) { const a = lap(S, f.x - s.x), b = f.y - s.y, d = a * a + b * b; if (d < m) { m = d; t = f; } } if (!t) return false;
      const a = lap(S, t.x - s.x), b = t.y - s.y, l = sqrt(a * a + b * b) || 1, v = sqrt(s.vx * s.vx + s.vy * s.vy) || 1, V = min(13, v + .5), k = .115, x = s.vx / v * (1 - k) + a / l * k; let y = s.vy / v * (1 - k) + b / l * k; if (s.y < H(S, s.x + x * 2.2) + 1.4) y += .12; const z = sqrt(x * x + y * y) || 1; s.vx = x / z * V; s.vy = y / z * V; return false; } },
    n: { g: 1, step: (S, s) => s.age > 65 && burst(S, s), hit(S, s, h) { const v = s.vx * h.nx + s.vy * h.ny; if (v < 0) { s.vx = (s.vx - 1.55 * v * h.nx) * .82; s.vy = (s.vy - 1.55 * v * h.ny) * .9; } s.x = h.px; s.y = h.py; if (v < -1.5) S.ev.push({ e: 'tock', x: s.x, y: s.y }); return false; } },
    y: { g: 1, step: (S, s) => !s.m && !s.tap && s.vy < -1 && s.age > 14 && (s.y - H(S, s.x) < 4.6 || foes(S, s.p).some(f => abs(lap(S, f.x - s.x)) < f.rad && s.y - f.y < f.rad + 3 && s.y > f.y)) && split(S, s), tap: split },
    v: { g: 1, hit(S, s, h) {
      if (h.f && h.f.team !== S.rob[s.p].team) { const o = spent(s); o.dmg *= .6; blast(S, o, s.x, s.y, h.f, h.k); return true; } if (h.ny < .4 || h.f) { const v = s.vx * h.nx + s.vy * h.ny; if (v < 0) { s.vx -= 1.3 * v * h.nx; s.vy -= 1.3 * v * h.ny; } s.x = h.px; s.y = h.py; if (s.age < 200) return false; }
      const own = S.mines.filter(m => m.p === s.p); if (own.length > 2) S.mines.splice(S.mines.indexOf(own[0]), 1); S.mines.push({ p: s.p, x: s.x, y: surf(S, s.x, s.y + .4), n: S.turn.n, on: h.d === undefined ? -1 : h.d }); S.ev.push({ e: 'mine', x: s.x, y: s.y }); return true; } }
  };
  const inDome = (f, X, y) => { const a = X - f.x, b = y - f.y, R = f.rad + .7; return a * a + b * b < R * R; };
  function parry(S, f, n, x, y) { f.dome -= n; S.ev.push({ e: 'block', x, y, p: f.p }); if (f.dome <= 0) S.ev.push({ e: 'pop', x: f.x, y: f.y, p: f.p, big: 1 }); }
  const gate = f => { let a = -9, lo = 9, hi = 0; for (let k = 0; k < LEN; k++) if (f.grid[k]) { a = max(a, kx(k) + 1); lo = min(lo, ky(k)); hi = max(hi, ky(k) + 1); } return { x: a + .55, lo: lo - .2, hi: hi + .5 }; }; // piano dello scudo frontale
  const face = (f, k, l) => { let nx = l.lx - kx(k) - .5, ny = l.ly - ky(k) - .5; if (abs(nx) > abs(ny)) { nx = nx > 0 ? f.dir : -f.dir; ny = 0; } else { ny = ny > 0 ? 1 : -1; nx = 0; } return { nx: f.c * nx - f.s * ny, ny: f.s * nx + f.c * ny }; }; // lato della casella da cui arriva il punto l
  function sail(S, s, h) { const g = SHOT[s.k].g; if (g) { s.vy -= S.G * g * h; if (g > .2) s.vx += S.wind * h; } s.x += s.vx * h; s.y += s.vy * h; }
  function strike(S, s, h) { const K = SHOT[s.k]; if (K.hit && !s.m) return K.hit(S, s, h); blast(S, spent(s), s.x, s.y, h.f, h.k); return true; }
  function moveShot(S, s) {
    const K = SHOT[s.k]; s.age++; if (K.step && K.step(S, s)) return true; const h = DT / 4;
    next: for (let i = 0; i < 4; i++) {
      const px = s.x, py = s.y; sail(S, s, h); if (s.y > 60 || s.y < -4 || s.age > 400) return true;
      if (S.wrap) { if (s.x < 0 || s.x > S.W) { const x = s.x < 0 ? S.W : 0; s.x += x ? S.W : -S.W; s.wr = 1; S.ev.push({ e: 'wrap', x: S.W - x, x2: x, y: s.y }); continue; } } else if (s.x < -3 || s.x > S.W + 3) { S.ev.push({ e: 'gone', x: s.x, y: s.y }); return true; }
      if (s.y < S.lava) { S.ev.push({ e: 'hiss', x: s.x, y: S.lava }); if (K.hit) return true; }
      if (s.y <= H(S, s.x)) { const q = slope(S, s.x), l = 1 / sqrt(1 + q * q); if (strike(S, s, { nx: -q * l, ny: l, px, py: max(py, H(S, px) + .02) })) return true; continue; }
      for (const P of S.plat) if (s.x > P.x && s.x < P.x + P.w && (py - P.y) * (s.y - P.y) <= 0 && py !== s.y) { const up = py > P.y; if (!up && s.age < 25 && !s.out) continue; s.y = P.y + (up ? .02 : -.4); if (strike(S, s, { nx: 0, ny: up ? 1 : -1, px, py: P.y + (up ? .05 : -.45), d: P.k })) return true; continue next; }
      for (const f of S.rob) {
        if (f.deadTick) continue; const X = f.x + lap(S, s.x - f.x), dx = X - f.x, dy = s.y - f.y, D = dx * dx + dy * dy, foe = s.p < 0 || f.team !== S.rob[s.p].team; if (f.p === s.p && !s.out) { if (D > (f.rad + .2) * (f.rad + .2)) s.out = 1; continue; } if (D > (f.rad + 1.6) * (f.rad + 1.6)) continue;
        if (foe && f.dome > 0 && inDome(f, X, s.y) && !inDome(f, X - s.vx * h, s.y - s.vy * h)) { parry(S, f, PART[s.k].dmg * (s.m ? .8 : 1), s.x, s.y); return true; } const o = local(f, X - (s.x - px), py);
        if (foe && f.wall && count(f, 'q')) { const w = gate(f), l = local(f, X, s.y); if (o.lx > w.x && l.lx <= w.x && l.ly > w.lo && l.ly < w.hi) { // lo scudo frontale rimanda indietro, e il colpo cambia padrone
          const a = f.c * s.vx + f.s * s.vy, b = f.c * s.vy - f.s * s.vx; s.vx = (-a * f.c - b * f.s) * .85; s.vy = (-a * f.s + b * f.c) * .85 + 1.5; s.x = px; s.y = py; s.p = f.p; s.out = 1; s.age = min(s.age, 30); if (s.dx !== undefined) { const v = sqrt(s.vx * s.vx + s.vy * s.vy) || 1; s.dx = s.vx / v; s.dy = s.vy / v; } S.ev.push({ e: 'mirror', x: s.x, y: s.y, p: f.p }); continue next; } }
        const k = cellAt(f, X, s.y); if (k < 0) continue; if (strike(S, s, { f, k, ...face(f, k, o), px, py })) return true; continue next;
      }
    }
    return false;
  }
  function beam(S, f, k, vx, vy, left) { // raggio dritto: buca fino a left pezzi, rimbalza sugli specchi
    const P = PART[f.grid[k].t], far = P.reach ? P.reach / .12 : 620, m = muzzle(f, k, vx, vy), l = sqrt(vx * vx + vy * vy) || 1; let dx = vx / l * .12, dy = vy / l * .12, x = m.x, y = m.y, x0 = x, y0 = y, pw = 1, out = 0, wr = 0, turn = 0, seen = [], stop = 0; const cut = () => S.ev.push({ e: 'beam', p: f.p, x: x0, y: y0, x2: x, y2: y }); S.who = f.p;
    for (let i = 0; i < far && !stop; i++) {
      const px = x, py = y; x += dx; y += dy; if (y > 34 || !S.wrap && (x < -4 || x > S.W + 4)) break; if (S.wrap && (x < 0 || x > S.W)) { cut(); if (++wr > 1) { S.who = -1; return; } x += x < 0 ? S.W : -S.W; x0 = x; y0 = y; }
      if (y <= H(S, x) || y < S.lava || S.plat.some(P => x > P.x && x < P.x + P.w && (py - P.y) * (y - P.y) <= 0 && py !== y && (i > 25 || dy < 0))) { S.ev.push({ e: 'burn', x, y }); break; }
      for (const o of S.rob) {
        if (o.deadTick) continue; const X = o.x + lap(S, x - o.x), a = X - o.x, b = y - o.y, D = a * a + b * b, foe = o.team !== f.team; if (o === f && !turn && !out) { if (D > (o.rad + .2) * (o.rad + .2)) out = 1; continue; } if (D > (o.rad + 1) * (o.rad + 1)) continue;
        if (foe && o.dome > 0 && inDome(o, X, y) && !inDome(o, X - dx, y - dy)) { parry(S, o, P.dmg * 1.4 * pw, x, y); stop = 1; break; } const c = cellAt(o, X, y), id = o.p * 100 + c; if (c < 0 || seen.includes(id)) continue; const q = o.grid[c];
        if (q.t === 'm' && turn < 3) { const { nx, ny } = face(o, c, local(o, X - dx, y - dy)), d = dx * nx + dy * ny; cut(); if (d < 0) { dx -= 2 * d * nx; dy -= 2 * d * ny; } x = x0 = px; y = y0 = py; turn++; seen = []; hurt(S, o, c, 9); S.ev.push({ e: 'shine', x, y, p: o.p }); break; }
        seen.push(id); const d = hurt(S, o, c, P.dmg * pw * (foe ? 1 : .5)); pw *= .72; if (d) S.ev.push({ e: 'dmg', p: o.p, d, x, y }); S.ev.push({ e: 'drill', x, y }); if (!--left) { stop = 1; break; }
      }
    }
    cut(); S.who = -1;
  }
  const SAWN = 32, blade = (S, q) => { const a = pos(S.rob[q.p], q.k), z = q.t < 6 ? q.t / 6 : q.t > SAWN - 6 ? max(0, (SAWN - q.t) / 6) : 1, d = PART.e.reach * z; return { x: a.x + q.dx * d, y: a.y + q.dy * d, ax: a.x, ay: a.y }; };
  function sawing(S) {
    S.saws = S.saws.filter(q => {
      const f = S.rob[q.p]; if (f.deadTick || !f.grid[q.k] || ++q.t > SAWN) return false; const b = blade(S, q); S.who = q.p;
      for (const o of foes(S, q.p)) { const X = o.x + lap(S, b.x - o.x), done = []; for (const [i, j] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]]) { const k = cellAt(o, X + i, b.y + j); if (k < 0 || done.includes(k) || done.length > 1) continue; done.push(k); hurt(S, o, k, PART.e.dmg * (done.length > 1 ? .5 : 1)); if (q.t % 4 === 0) S.ev.push({ e: 'grind', x: b.x + i, y: b.y + j, p: o.p }); } } S.who = -1; return true;
    });
  }

  // ---- azioni
  const price = (f, k) => { const q = f.grid[k]; return q && PART[q.t].e ? PART[q.t].e + q.n * HEAT : 99; }; // riusare la stessa arma nello stesso turno costa ogni volta un punto in più
  // perché non si può usare quel pezzo adesso? '' = si può
  function bar(f, k) { const q = f.grid[k]; if (!q || !PART[q.t].use) return 'no'; if (q.t === 'K' && armed(f)) return 'armed'; if (q.t === 'd' && f.dome > 0 || q.t === 'q' && f.wall) return 'on'; if (q.t === 's' && !f.land) return 'air'; return f.e + 1e-9 < price(f, k) ? 'low' : ''; }
  const armed = f => f.grid.some(q => q && q.hp > 0 && PART[q.t].cat === 'a'); // finché c'è un'arma il raggio del visore resta spento
  const fallen = f => f.c < .72 && !f.fly;
  const able = f => f.e >= 1 && (f.whl.length > 0 && !fallen(f) || thrust(f) || f.e >= RISE && fallen(f) || f.grid.some((q, k) => q && PART[q.t].use && !bar(f, k)));
  function tame(t, vx, vy) { // velocità di lancio nei limiti del pezzo; il mortaio tira solo in alto
    const P = PART[t], l = sqrt(vx * vx + vy * vy) || 1, v = min(P.v, max(l, P.v * .15)); vx *= v / l; vy *= v / l; if (t === 'o' && vy < abs(vx)) { vx = (vx < 0 ? -1 : 1) * v * .7071; vy = v * .7071; } return [vx, vy];
  }
  function use(S, f, k, a, b) {
    if (bar(f, k)) return; const q = f.grid[k], t = q.t, P = PART[t], T = S.turn; let vx = a / 100, vy = b / 100; if (P.use === 'aim') { if (vx * vx + vy * vy < .25) return; [vx, vy] = tame(t, vx, vy); }
    f.e -= price(f, k); q.n++; f.mv = f.up = 0; f.aim = null; S.ev.push({ e: 'fire', p: f.p, k: t, c: k, vx, vy, ...pos(f, k) }); if (P.cat === 'a' || t === 'K') { S.st[f.p].s++; S.now = { p: f.p, k: t, d: 0 }; T.ph = 'shot'; T.w = T.still = 0; } ACT[t](S, f, k, vx, vy);
  }
  const stop = (f, T) => { f.mv = f.up = 0; T.done = 1; T.ph = 'shot'; T.w = T.still = 0; };
  function act(S, p, u, a, b) {
    const T = S.turn, f = S.rob[p]; if (!f || f.deadTick || S.over) return;
    if (u === 52) { const old = S.shots, keep = []; S.shots = []; for (const s of old) { const K = SHOT[s.k]; if (s.o === p && s.p === p && !s.tap && K.tap && s.age > 4) { S.ev.push({ e: 'tap', x: s.x, y: s.y, k: s.k }); s.tap = 1; if (K.tap(S, s)) continue; } keep.push(s); } S.shots = keep.concat(S.shots); return; }
    if (T.p !== p || T.ph !== 'play') return;
    if (u === 50) { f.mv = a > 0 ? 1 : a < 0 ? -1 : 0; f.was = f.x; f.stall = 0; if (f.mv && !f.whl.length && !thrust(f)) { S.ev.push({ e: 'stuck', p, why: 'none', x: f.x, y: f.y }); f.mv = 0; } if (f.mv) wake(f); }
    else if (u === 51) f.aim = f.grid[a] ? { k: a, vx: floor(b / 10000) / 100 - 30, vy: (b % 10000) / 100 - 30 } : null;
    else if (u === 53) { if (f.rage >= 100) { f.rage = 0; f.e += f.top; f.top = max(f.top, f.e); S.ev.push({ e: 'over', p, x: f.x, y: f.y }); } }
    else if (u === 54) { f.up = a > 0 && thrust(f) && f.e > .3 ? 1 : 0; if (f.up) wake(f); }
    else if (u === 55) { if (f.e >= FLIP) { f.e -= FLIP; f.dir = -f.dir; f.mv = 0; wake(f); S.ev.push({ e: 'turned', p, x: f.x, y: f.y }); } }
    else if (u === 56) { if (f.e >= RISE && !f.rise && f.c < .9) { f.e -= RISE; f.rise = 45; f.mv = 0; wake(f); S.ev.push({ e: 'rise', p, x: f.x, y: f.y }); } }
    else if (u === 57) stop(f, T); else if (u >= 0 && u < LEN) use(S, f, u, a, b);
  }

  // ---- oggetti a terra
  const near = (S, f, x, y, r) => { const X = f.x + lap(S, x - f.x), a = X - f.x, b = y - f.y; if (a * a + b * b > (f.rad + r) * (f.rad + r)) return false; for (const [i, j] of [[0, 0], [r, 0], [-r, 0], [0, r], [r * .7, r * .7], [-r * .7, r * .7]]) if (cellAt(f, X + i, y + j) >= 0) return true; return false; };
  function things(S) { // rottami e mine. Vero se qualcosa cade
    let go = false; S.scrap = S.scrap.filter(q => {
      const g = surf(S, q.x, q.y + .1); if (q.y > g + .01 || q.vy > 0) { const y = q.y; q.vy -= S.G * DT; q.y += q.vy * DT; q.x = round(S, q.x + q.vx * DT); if (!S.wrap && (q.x < 1 || q.x > S.W - 1)) { q.x = clamp(q.x, 1, S.W - 1); q.vx *= -.5; } const h = surf(S, q.x, y + .1); if (q.y <= h) { q.y = h; q.vy = q.vy < -4 ? -q.vy * .3 : 0; q.vx *= .5; } go = true; }
      q.a++; if (q.y < S.lava - .2) { S.ev.push({ e: 'hiss', x: q.x, y: S.lava }); return false; } if (q.a > 20) for (const f of S.rob) if (!f.deadTick && near(S, f, q.x, q.y + .3, .75)) return !pick(S, f, q); return true;
    });
    S.mines = S.mines.filter(m => { const P = S.plat[m.on]; if (P) { m.x += P.vx * DT; m.y = P.y; } if (S.turn.n <= m.n) return true; if (m.y < S.lava) return false; const f = foes(S, m.p).find(f => near(S, f, m.x, m.y + .2, .6)); if (!f) return true; S.queue.push({ w: 0, k: 'v', p: m.p, o: m.p, x: m.x, y: m.y + .1 }); return false; }); return go;
  }
  function pick(S, f, q) { // rottame raccolto: ripara il pezzo messo peggio, altrimenti ne rimonta uno perso
    let k = -1, m = .92; for (let i = 0; i < LEN; i++) { const c = f.grid[i]; if (c && c.hp / c.max < m) { m = c.hp / c.max; k = i; } } if (k >= 0) { heal(f, k, 45); S.ev.push({ e: 'fix', p: f.p, t: f.grid[k].t, ...pos(f, k) }); return true; }
    for (let i = 0; i < LEN; i++) if (!f.grid[i] && f.set[i] !== '.' && !BLOW[f.set[i]] && SIDE.some(([a, b]) => { const j = idx(kx(i) + a, ky(i) + b); return j >= 0 && f.grid[j]; })) { const t = f.set[i], hp = PART[t].hp; f.grid[i] = { t, hp: hp * .5, max: hp, hit: 0, n: 0 }; weigh(S, f); S.ev.push({ e: 'fix', p: f.p, t, full: 1, ...pos(f, i) }); return true; } return false;
  }
  const dipped = (S, f, d) => { const l = []; if (S.lava > 0 && f.y - f.rad < S.lava + d) for (let k = 0; k < LEN; k++) if (f.grid[k] && pos(f, k).y < S.lava + d) l.push(k); return l; };
  function lavas(S) { if (S.lava > 0) for (const f of S.rob) if (!f.deadTick && f.burn !== S.turn.n) { const l = dipped(S, f, .35); if (l.length) scald(S, f, l); } } // chi tocca la lava si scotta sotto e viene sbalzato verso l'alto, una volta per turno
  function scald(S, f, l) { f.burn = S.turn.n; S.ev.push({ e: 'lava', p: f.p, x: f.x, y: S.lava }); const w = S.who; S.who = f.p; for (const k of l) hurt(S, f, k, f.grid[k].t === 'K' ? 40 : 30); hurt(S, f, heart(f), 9); S.who = w; const up = H(S, f.x + 5) - H(S, f.x - 5), d = abs(up) < .3 ? f.x < S.W / 2 ? -1 : 1 : up > 0 ? 1 : -1; f.vy = max(f.vy, 9.5); f.vx = d * 4.4; f.w *= .2; wake(f); }
  function press(S, g) { // pressa: scende, schiaccia i pezzi più alti che trova sotto, risale
    if (!g.t) return false; g.t++; const lo = 11, under = (f, k) => abs(pos(f, k).x - g.x) < g.w / 2; if (g.t <= lo) { let y = surf(S, g.x, 9) + .2; for (const f of S.rob) if (!f.deadTick) for (let k = 0; k < LEN; k++) if (f.grid[k] && under(f, k)) y = max(y, pos(f, k).y + .5); g.d = (g.y - y) * (g.t / lo) * (g.t / lo); }
    if (g.t === lo) { S.ev.push({ e: 'press', x: g.x, y: g.y - g.d, w: g.w }); for (const f of S.rob) if (!f.deadTick) { const top = []; for (let k = 0; k < LEN; k++) if (f.grid[k] && under(f, k)) { const q = pos(f, k); if (!f.grid.some((o, j) => { if (!o || j === k) return false; const r = pos(f, j); return abs(r.x - q.x) < .6 && r.y > q.y + .3; })) top.push(k); } S.who = f.p; for (const k of top) hurt(S, f, k, 38); S.who = -1; if (top.length) shove(S, f, f.x, f.y, 0, -120); } }
    if (g.t > lo + 8) { g.d = max(0, g.d - .45); if (!g.d) g.t = 0; } return true;
  }
  function arena(S) { // ciò che succede tra un turno e l'altro
    const T = S.turn, late = T.n - SHRINK * S.n; for (const P of S.plat) if (P.b) P.at ^= 1; for (const g of S.gad) if (g.k === 'press' && --g.n <= 0) { g.n = 3; g.t = 1; } if (late > 0) { MAPS[S.map].late(S, late); if (late === 1 || late % 3 === 0) S.ev.push({ e: 'shrink', first: late === 1 ? 1 : 0 }); }
    for (const f of S.rob) {
      if (f.deadTick) continue; S.who = f.p; const l = dipped(S, f, .4); if (l.length && f.burn !== T.n) scald(S, f, l);
      if (S.wrap && S.edge > 0 && (f.x < S.edge || f.x > S.W - S.edge)) { S.ev.push({ e: 'storm', p: f.p, x: f.x, y: f.y }); hurt(S, f, heart(f), f.max * .12); f.vx += (f.x < S.edge ? 1 : -1) * 5; f.vy += 3; wake(f); }
      if (S.wall && S.edge > 0 && (f.x - f.rad < S.edge + .2 || f.x + f.rad > S.W - S.edge - .2)) { S.ev.push({ e: 'zap', p: f.p, x: f.x, y: f.y }); hurt(S, f, heart(f), f.max * .05); }
    }
    const end = T.n - 4 - floor(6.5 * S.n); if (end > 0) { const live = S.rob.filter(f => !f.deadTick), best = max(...live.map(f => f.hp)); let kept = 0; S.ev.push({ e: 'fade', n: end }); for (const f of live) { const n = f.max * (.02 + end * .02); f.took = 0; S.who = f.p; hurt(S, f, heart(f), f.hp === best && !kept++ ? min(n, f.hp - 1) : n); } } S.who = -1; // corto circuito: la partita finisce sempre
  }
  function moving(S) { // piattaforme, pareti, lava, presse. Vero se qualcosa si muove
    let go = false; for (const P of S.plat) { if (!P.b) continue; const t = P.at ? P.b : P.a, v = 3.4 * DT, dx = clamp(t[0] - P.x, -v, v), dy = clamp(t[1] - P.y, -v, v); P.x += dx; P.y += dy; P.vx = dx * TPS; P.vy = dy * TPS; if (dx || dy) go = true; }
    const d = clamp(S.goal - S.edge, 0, 2 * DT); S.edge += d; S.push = S.wall ? d * TPS : 0; if (d > 0) { go = true; if (S.wall) for (const f of S.rob) wake(f); } if (S.rise > S.lava) { S.lava = min(S.rise, S.lava + .5 * DT); go = true; } for (const g of S.gad) if (g.k === 'press' && press(S, g)) go = true; return go;
  }

  // ---- turni
  function begin(S) {
    const T = S.turn; S.now = null; let i = T.p < 0 ? -1 : S.order.indexOf(T.p); do i = (i + 1) % S.order.length; while (S.rob[S.order[i]].deadTick); T.p = S.order[i]; T.ph = 'play'; T.t = S.len; T.n++; T.w = T.still = T.done = T.mid = T.idle = 0; const f = S.rob[T.p], w = MAPS[S.map].wind;
    for (const o of S.rob) o.took = 0; S.wind = w ? Math.round((rnd(S) * 2 - 1) * w * 10) / 10 : 0; f.dome = f.wall = f.mv = f.up = 0; f.aim = null; f.was = f.x; let n = POWER + 2 * count(f, 'b'); for (const q of f.grid) if (q) q.n = 0; if (S.rule === 2) n *= 2; if (T.n === 1) n = Math.ceil(n * .75); f.e = f.top = n; S.ev.push({ e: 'turn', p: T.p }); // chi comincia ha meno energia: partire per primi non è un vantaggio
  }
  function kill(S) {
    for (const f of S.rob) if (!f.deadTick && f.hp <= 0) {
      f.deadTick = S.tick; f.dome = f.wall = f.mv = f.up = 0; const by = S.rob[S.turn.p]; if (by && by.team !== f.team) S.st[by.p].o++; S.ev.push({ e: 'dead', p: f.p, x: f.x, y: f.y }); let n = 0;
      for (let k = 0; k < LEN; k++) { const q = f.grid[k]; if (!q) continue; const a = pos(f, k); if (n++ % 4 || S.junk.length > 7) { S.ev.push({ e: 'break', p: f.p, t: q.t, q: 1, ...a }); continue; } const b = body(f.p, f.dir); b.grid = new Array(LEN).fill(null); b.grid[k] = q; weigh(S, b); Object.assign(b, { x: a.x, y: a.y, c: f.c, s: f.s, vx: (a.x - f.x) * 2.4 + (rnd(S) - .5) * 5, vy: 6 + rnd(S) * 5, w: (rnd(S) - .5) * 12, bounce: 1, t: 0, id: ++S.bits }); S.junk.push(b); }
      f.grid = new Array(LEN).fill(null); S.saws = S.saws.filter(q => q.p !== f.p);
    }
    if (S.over) return; const live = S.rob.filter(f => !f.deadTick), teams = [...new Set(live.map(f => f.team))]; if (teams.length > 1) return; S.over = S.tick; S.turn.ph = 'end'; for (const f of live) f.mv = f.up = 0; S.tie = !teams.length; const key = f => f.deadTick || 1e9;
    S.ranks = S.mode === 't' ? S.rob.map(f => S.tie || f.team === teams[0] ? 0 : 1) : S.rob.map(f => S.rob.filter(o => key(o) > key(f)).length);
  }
  const BANG = { b: [1.7, 36, 3], x: [2.3, 52, 6], v: [PART.v.r, PART.v.dmg, PART.v.push] };
  function later(S) { // colpi in coda della raffica, scoppi ritardati di batterie, cariche e mine
    const old = S.queue, wait = []; S.queue = []; for (const q of old) { if (q.w-- > 0) { wait.push(q); continue; } if (q.k !== 'u') { const [r, dmg, push] = BANG[q.k]; blast(S, { k: q.k, p: q.p, o: q.o, r, dmg, push, mild: q.k !== 'v' }, q.x, q.y); continue; } const f = S.rob[q.p]; if (f.deadTick || !f.grid[q.c]) continue; const m = muzzle(f, q.c, q.vx, q.vy); S.shots.push(launch(f, 'u', m, q.vx, q.vy)); S.ev.push({ e: 'puff', p: q.p, c: q.c, x: m.x, y: m.y }); } S.queue = wait.concat(S.queue);
  }
  function step(S, cmds) {
    const T = S.turn; if (cmds) for (const c of cmds) act(S, c[1], c[2], c[3], c[4]); if (S.queue.length) later(S);
    const drift = moving(S); if (S.shots.length) { const old = S.shots, left = []; S.shots = []; for (const s of old) if (!moveShot(S, s)) left.push(s); S.shots = left.concat(S.shots); } if (S.saws.length) sawing(S);
    bodies(S); lavas(S); const items = things(S); for (const f of S.rob) if (!f.deadTick) { if (f.dirty) detach(S, f); for (const q of f.grid) if (q && q.hit > 0) q.hit--; }
    S.junk = S.junk.filter(b => { b.t++; if (b.y < S.lava) { S.ev.push({ e: 'hiss', x: b.x, y: S.lava }); return false; } if (!asleep(b) && b.t < 130) return true; scatter(S, b); S.ev.push({ e: 'crumble', x: b.x, y: b.y }); return false; });
    S.tick++; kill(S); if (S.over) return; if (T.ph === 'intro') { if (S.tick >= START) begin(S); return; } const f = S.rob[T.p];
    if (T.ph === 'play') { if (f.deadTick) stop(f, T); else if (--T.t <= 0) { stop(f, T); S.ev.push({ e: 'late' }); } else { T.idle = able(f) || f.rise || !f.land ? 0 : T.idle + 1; if (T.idle > 18) stop(f, T); } return; }
    const busy = drift || items || S.shots.length || S.queue.length || S.saws.length || S.junk.length || S.rob.some(o => !o.deadTick && !asleep(o) && (T.done || abs(o.vx) + abs(o.vy) > .8 || abs(o.w) > .6 || !o.land)); T.w++; T.still = busy ? 0 : T.still + 1; if (T.still < (T.done ? 7 : 4) && T.w < 330) return;
    if (!T.done && !f.deadTick) { T.ph = 'play'; T.w = T.still = T.idle = 0; f.was = f.x; } else if (!T.mid) { T.mid = 1; T.w = T.still = 0; arena(S); kill(S); } else begin(S);
  }

  // Dove va a finire un colpo: stessa integrazione dei colpi veri, senza effetti. Con `out` raccoglie i punti e ignora i robot (mira), senza si ferma sul primo robot (bot)
  function trace(S, p, t, x, y, vx, vy, ticks, out) {
    const f = S.rob[p], l = sqrt(vx * vx + vy * vy) || 1, z = t === 'z' ? .3 : 1, s = { k: t, p, o: p, x, y, vx: vx * z, vy: vy * z, age: 0, dx: vx / l, dy: vy / l, top: l }, K = SHOT[t], h = DT / 2; let gone = 0; const end = (i, f = null, k = -1) => ({ x: s.x, y: s.y, vx: s.vx, vy: s.vy, f, k, age: i });
    for (let i = 0; i < ticks; i++) {
      s.age++; if (t === 'z' && s.age < 130 || t === 'w' && s.age < 170) K.step(S, s);
      for (let j = 0; j < 2; j++) {
        const py = s.y; sail(S, s, h); if (S.wrap) s.x = round(S, s.x); else if (s.x < -2 || s.x > S.W + 2) return null; if (s.y > 58) return null; if (s.y <= H(S, s.x)) return end(i); for (const P of S.plat) if (s.x > P.x && s.x < P.x + P.w && (py - P.y) * (s.y - P.y) <= 0 && (py > P.y || i > 24 || gone)) return end(i);
        if (!out) for (const o of S.rob) { if (o.deadTick) continue; const X = o.x + lap(S, s.x - o.x), a = X - o.x, b = s.y - o.y, D = a * a + b * b; if (o === f && !gone) { if (D > (o.rad + .2) * (o.rad + .2)) gone = 1; continue; } if (D > o.rad * o.rad) continue; const k = cellAt(o, X, s.y); if (k >= 0) return end(i, o, k); }
      } if (out) out.push([s.x, s.y]);
    } return end(ticks);
  }
  const packAim = (vx, vy) => Math.round((clamp(vx, -29, 29) + 30) * 100) * 10000 + Math.round((clamp(vy, -29, 29) + 30) * 100);
  return { TPS, DT, COLS, ROWS, LEN, CELL, BUDGET, START, TURN, POWER, CAP, FLIP, RISE, HEAT, SHRINK, PART, CATS, RULES, MAPS, PRESETS, SHOT, WHEEL, BLOW, check, fit, create, step, trace, tame, packAim, H, surf, slope, lap, round, world, local, pos, cellAt, blade, gate, price, bar, able, armed, fallen, thrust, speed, thirst, drain, count, foes, heart, linked, muzzle, kx, ky, idx };
};
const RSIM = RSIM_SRC();
// Impronta delle regole: chi ha una versione diversa della pagina viene avvisato invece di giocare una partita diversa
RSIM.VER = (() => { let h = 7; for (const c of String(RSIM_SRC)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return 'a' + h.toString(36); })();

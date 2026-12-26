// Motore deterministico a turni: solo + - * / e sqrt, più un generatore intero con seme.
// Chi riceve gli stessi comandi calcola la stessa identica partita, su qualunque browser.
// Comando: [tick, giocatore, azione, a, b]  azione 0-6 = usa quel pezzo, 10 = muovi, 11 = mostra mira, 12 = comando in volo, 13 = Furia, 14 = cambia stanza (a = personaggio, b = casella)
const SIM_SRC = () => {
  const TPS = 30, DT = 1 / TPS, COLS = 5, ROWS = 5, Z = 1.4, G = 13, BASE = .9, HALF = 3.5, CELL = .25;
  // Il castello è fatto di stanze (muri) che possono ospitare qualcuno. Setup = 50 caratteri: muro + ospite per casella, dal basso.
  const LEN = COLS * ROWS * 2, CAP = .4; // CAP = quota massima di Gran Botte che si può perdere in un turno
  const BUDGET = 120, MAX_UNITS = 6, OVERHANG = 2, START = 75, TURN = 30 * TPS, FUEL = 8, FLOOD = 8;

  const MAT = {
    w: { name: 'Stanza di legno', hp: 100, cost: 2, burn: 1.1, info: 'Costa poco, ma brucia in fretta.' },
    s: { name: 'Stanza di pietra', hp: 180, cost: 3, burn: .4, info: 'Solida e conveniente.' },
    i: { name: 'Stanza di ferro', hp: 300, cost: 5, burn: .15, info: 'Durissima, ma conduce i fulmini alla stanza sotto.' },
    c: { name: 'Stanza di sughero', hp: 145, cost: 3, burn: .9, info: 'Dimezza i danni delle esplosioni vicine.' },
    e: { name: 'Stanza di gelatina', hp: 130, cost: 5, burn: .7, info: 'Rimanda il colpo al mittente!' }
  };
  const HOST = {
    d: { name: 'Botte finta', hp: 60, cost: 3, info: 'Gli avversari la credono la Gran Botte.' },
    K: { name: 'Gran Botte', hp: 240, cost: 0, cd: 1, v: 24, dmg: 60, r: 1.1, push: 2, info: 'Se si rompe hai perso. Sputa tappi, sempre pronta.' }
  };
  // cd = ogni quanti tuoi turni si può usare; free = non consuma il tiro
  const UNIT = {
    b: { name: 'Botto', hp: 90, cost: 9, cd: 2, v: 24, dmg: 150, r: 1.8, push: 4, info: 'Cannonata classica: un gran botto e una bella spinta.' },
    p: { name: 'Tappino', hp: 60, cost: 6, cd: 1, v: 24, dmg: 135, r: 1.3, push: 2, info: 'Rimbalza 3 volte. Pronto a ogni turno.' },
    g: { name: 'Nonna Uva', hp: 80, cost: 12, cd: 3, v: 24, dmg: 62, r: 1.2, push: 1, info: 'Il grappolo si apre in 5 acini esplosivi.' },
    t: { name: 'Vito Cavatappi', hp: 80, cost: 12, cd: 3, v: 24, dmg: 145, r: 0, push: 1, info: 'Trapana tutto in linea retta finché ha forza.' },
    f: { name: 'Peperino', hp: 70, cost: 10, cd: 3, v: 23, dmg: 130, r: 2.2, push: 1, info: 'Incendia i blocchi. Terrore del legno.' },
    m: { name: 'Donna Damigiana', hp: 120, cost: 16, cd: 4, v: 22, dmg: 175, r: 2.7, push: 7, info: 'Lenta a ricaricare, ma fa un cratere.' },
    a: { name: 'Cornelio', hp: 90, cost: 9, cd: 2, v: 24, dmg: 122, r: 1.3, push: 14, info: 'Incornata! Fa scivolare lontano il castello.' },
    n: { name: 'Nina Calamita', hp: 80, cost: 9, cd: 2, v: 24, dmg: 155, r: 1.6, push: -13, info: 'Attira il castello verso di te. O dentro l’acqua.' },
    h: { name: 'Talpa Gina', hp: 80, cost: 11, cd: 3, v: 22, dmg: 128, r: 2, push: 0, info: 'Tocca terra, scava e sbuca sotto il castello.' },
    x: { name: 'Fulgenzio', hp: 70, cost: 12, cd: 3, v: 24, dmg: 240, r: 0, push: 1, info: 'Dove cade chiama un fulmine che colpisce dall’alto.' },
    y: { name: 'Ape Marisa', hp: 70, cost: 12, cd: 3, v: 20, dmg: 78, r: .9, push: .5, info: 'Libera 5 api che inseguono il nemico più vicino.' },
    z: { name: 'Gelsomino', hp: 80, cost: 10, cd: 3, v: 23, dmg: 80, r: 2.1, push: 5, info: 'Congela: botti ferme 2 turni e ruote che scivolano.' },
    l: { name: 'Lucciola Lux', hp: 70, cost: 12, cd: 3, v: 24, dmg: 155, r: 0, push: 2, mode: 'Raggio', info: 'Laser dritto: attraversa 3 stanze e colpisce chi è dentro.' },
    u: { name: 'Zio Pannocchia', hp: 80, cost: 11, cd: 2, v: 24, dmg: 44, r: .8, push: .7, mode: 'Raffica', info: 'Mitraglia 7 chicchi uno dopo l’altro.' },
    q: { name: 'Oca Tempesta', hp: 80, cost: 14, cd: 4, v: 24, dmg: 72, r: 1.3, push: .5, mode: 'Bombardamento', info: 'Scegli un punto: piovono 5 uova dal cielo.' },
    v: { name: 'Riccio Rollo', hp: 80, cost: 10, cd: 2, v: 23, dmg: 124, r: 2, push: 7, mode: 'Rotola', info: 'Quando tocca terra rotola e scoppia sotto le ruote.' },
    A: { name: 'Lumaca Colla', hp: 80, cost: 12, cd: 3, v: 23, dmg: 148, r: 2.4, push: 8, mode: 'Bomba a tempo', info: 'Si appiccica e scoppia dopo un turno. Su chiunque sia vicino!' },
    B: { name: 'Banana Bea', hp: 70, cost: 10, cd: 2, v: 24, dmg: 215, r: 1.8, push: -4, mode: 'Boomerang', info: 'Supera il castello e torna a colpirlo alle spalle.' },
    C: { name: 'Conte Zucca', hp: 90, cost: 11, cd: 2, v: 24, dmg: 145, r: 1.6, push: 2, mode: 'Vampiro', info: 'Parte del danno fatto cura la tua Gran Botte.' },
    E: { name: 'Moka Rina', hp: 70, cost: 9, cd: 3, free: 1, self: 1, info: 'Mossa gratis: il prossimo tiro parte due volte.' },
    o: { name: 'Fungo Ombrello', hp: 80, cost: 9, cd: 3, free: 1, self: 1, info: 'Mossa gratis: una cupola ti protegge fino al tuo turno.' },
    r: { name: 'Mastro Doga', hp: 90, cost: 9, cd: 2, free: 1, self: 1, info: 'Mossa gratis: ripara le stanze vicine e chi ci abita.' },
    j: { name: 'Rana Molla', hp: 70, cost: 8, cd: 2, v: 24, free: 1, info: 'Mossa gratis: fa saltare tutto il tuo castello!' }
  };
  // comandi in volo: un tocco mentre il colpo è in aria
  const TAP = { g: 'aprire il grappolo', y: 'liberare le api', t: 'dare il turbo', m: 'schiacciare in picchiata', x: 'chiamare il fulmine', B: 'farla tornare', p: 'rimbalzare in aria' };
  const GIFT = { h: 'Vita +70', r: 'Furia piena', c: 'Tutti pronti', o: 'Scudo' };
  const spec = t => UNIT[t] || HOST[t] || MAT[t], abs = Math.abs, sqrt = Math.sqrt, floor = Math.floor;

  function unstable(has) {
    const d = new Array(COLS * ROWS).fill(99), q = [];
    for (let x = 0; x < COLS; x++) if (has(x)) { d[x] = 0; q.push(x); }
    while (q.length) {
      const k = q.shift(), x = k % COLS, y = (k - x) / COLS;
      const go = (nx, ny, c) => { if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return; const j = ny * COLS + nx, v = d[k] + c; if (has(j) && v <= OVERHANG && v < d[j]) { d[j] = v; q.push(j); } };
      go(x, y + 1, 0); go(x - 1, y, 1); go(x + 1, y, 1); go(x, y - 1, 1);
    }
    const bad = []; for (let k = 0; k < d.length; k++) if (has(k) && d[k] === 99) bad.push(k); return bad;
  }
  const parse = s => { const a = []; for (let i = 0; i < LEN; i += 2) a.push([s[i], s[i + 1]]); return a; };
  function check(s) {
    const no = { ok: false, cost: 0, units: 0, bad: [], err: 'Setup non valido' };
    if (typeof s !== 'string' || s.length !== LEN) return no;
    let cost = 0, units = 0, cores = 0, err = ''; const g = parse(s);
    for (const [w, o] of g) {
      if (w !== '.') { if (!Object.hasOwn(MAT, w)) return no; cost += MAT[w].cost; }
      if (o === '.') continue; if (w === '.' || !(Object.hasOwn(UNIT, o) || Object.hasOwn(HOST, o))) return no;
      cost += spec(o).cost; if (UNIT[o]) units++; if (o === 'K') cores++;
    }
    const bad = unstable(k => g[k][0] !== '.');
    if (cores !== 1) err = 'Serve una Gran Botte'; else if (cost > BUDGET) err = 'Hai speso troppe monete';
    else if (units > MAX_UNITS) err = 'Massimo ' + MAX_UNITS + ' in squadra'; else if (bad.length) err = 'Le stanze in rosso cadrebbero';
    return { ok: !err, cost, units, bad, err };
  }
  const rows = a => a.slice().reverse().join('').replace(/ /g, '').padEnd(LEN, '.');
  const PRESETS = [
    { name: 'Rocca classica', s: rows(['sb .. .. .. sp', 's. .. sg .. s.', 'w. sr s. sa s.', 'w. s. sK s. s.', 'w. s. s. s. s.']) },
    { name: 'Bunker rotolante', s: rows(['.. sm so sg ..', 's. s. s. s. s.', 's. sh iK sj s.', 's. s. s. s. s.']) },
    { name: 'Spingi e affoga', s: rows(['.. sa .. sn ..', 's. sb sv s. s.', 's. sr iK sz i.', 's. s. s. s. i.']) },
    { name: 'Trucchi e api', s: rows(['.. sy .. sx ..', 's. s. st s. s.', 's. sd iK sr s.', 's. sh s. s. i.']) },
    { name: 'Orto armato', s: rows(['su .. .. .. sB', 's. s. sC s. s.', 's. sE iK s. s.', 'w. w. s. sv s.']) },
    { name: 'Notte dei raggi', s: rows(['.. sl .. su ..', 's. s. sq s. s.', 's. sA iK sr s.', 's. s. s. s. s.']) },
    { name: 'Forno a legna', s: rows(['.. sf .. sg ..', 's. s. sh s. s.', 's. sr iK sb s.', 's. s. s. s. i.']) }
  ];

  const rnd = S => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return (S.rs >>> 8) / 16777216; };

  function create(setups, seed) {
    const n = setups.length, W = n > 2 ? 54 : 40;
    const S = { tick: 0, W, n, rs: (seed >>> 0) || 1, rs0: (seed >>> 0) || 1, ground: [], water: 0, forts: [], shots: [], queue: [], stuck: [], crates: [], ev: [], over: 0, ranks: null, tie: false, wind: 0, turn: { p: -1, ph: 'intro', t: 0, n: 0, free: 0, still: 0, dbl: 0, rage: 0 } };
    for (let i = 0; i < 5; i++) rnd(S);
    // colline: somma di gobbe paraboliche, spianate sotto ogni castello
    const spots = setups.map((_, i) => n > 2 ? 9 + i * 18 : 9.5 + i * 21), N = W / CELL + 1, h = new Array(N).fill(2.6), humps = [];
    for (let i = 0; i < (n > 2 ? 9 : 7); i++) humps.push([rnd(S) * W, 4 + rnd(S) * 6, rnd(S) * 4 - 1.3]);
    for (let i = 0; i + 1 < n; i++) humps.push([(spots[i] + spots[i + 1]) / 2 + rnd(S) * 2 - 1, 5 + rnd(S) * 2, rnd(S) < .7 ? 1 + rnd(S) * 2.6 : -4.5]);
    for (let i = 0; i < N; i++) { const x = i * CELL; for (const [cx, w, a] of humps) { const d = (x - cx) / w; if (d > -1 && d < 1) { const q = 1 - d * d; h[i] += a * q * q; } } }
    const lv = spots.map(x => { let m = 0; for (let k = -14; k <= 14; k++) m += h[Math.round(x / CELL) + k]; return Math.max(1.4, Math.min(5, m / 29)); });
    for (let i = 0; i < N; i++) { const x = i * CELL; spots.forEach((c, j) => { const d = abs(x - c); if (d < 7) { const k = d < 4 ? 1 : (7 - d) / 3, s = k * k * (3 - 2 * k); h[i] = h[i] * (1 - s) + lv[j] * s; } }); h[i] = Math.max(-2, h[i]); }
    S.ground = h;
    setups.forEach((s, p) => {
      if (!check(s).ok) s = PRESETS[0].s;
      const mid = n > 2 && p === 1, f = { p, dir: p === n - 1 ? -1 : 1, x: spots[p], y: lv[p], vx: 0, vy: 0, c: 1, s: 0, air: false, mv: 0, dv: 0, took: 0, fuel: 0, ice: 0, aim: null, grid: [], fall: [], shield: 0, deadTick: 0, dirty: false, hp: 0, max: 0, soft: 0, rage: 0 };
      let u = 1;
      for (const [w, t] of parse(s)) {
        if (w === '.') { f.grid.push(null); continue; } let o = null;
        if (t !== '.') { const hp = spec(t).hp * (mid && t === 'K' ? 1.35 : 1); o = { t, hp, max: hp, u: t === 'K' ? 0 : UNIT[t] ? u++ : -1, cd: 0, hit: 0, ice: 0 }; if (t === 'K') f.hp = f.max = hp; }
        f.grid.push({ t: w, hp: MAT[w].hp, max: MAT[w].hp, burn: 0, hit: 0, o });
      }
      S.forts.push(f);
    });
    S.first = floor(rnd(S) * n) % n;
    return S;
  }
  const H = (S, x) => { const q = Math.max(0, Math.min(S.ground.length - 1.001, x / CELL)), i = floor(q), k = q - i; return S.ground[i] * (1 - k) + S.ground[i + 1] * k; };
  const world = (f, lx, ly) => { const a = lx * f.dir; return { x: f.x + f.c * a - f.s * ly, y: f.y + f.s * a + f.c * ly }; };
  const local = (f, x, y) => { const dx = x - f.x, dy = y - f.y; return { lx: (f.c * dx + f.s * dy) * f.dir, ly: f.c * dy - f.s * dx }; };
  const cellPos = (f, gx, gy) => world(f, (gx + .5) * Z - HALF, (gy + .5) * Z + BASE);
  // -1 niente, -2 telaio, altrimenti indice del pezzo
  function hitCell(f, x, y) {
    const l = local(f, x, y), gx = floor((l.lx + HALF) / Z), gy = floor((l.ly - BASE) / Z);
    if (gx < 0 || gx >= COLS || l.ly < 0 || gy >= ROWS) return -1;
    if (gy < 0) return -2;
    return f.grid[gy * COLS + gx] ? gy * COLS + gx : -1;
  }
  function find(f, u) {
    for (let k = 0; k < f.grid.length; k++) if (f.grid[k] && f.grid[k].o && f.grid[k].o.u === u) return { c: f.grid[k].o, k, gx: k % COLS, gy: floor(k / COLS), ...cellPos(f, k % COLS, floor(k / COLS)) };
    for (const q of f.fall) if (q.c.o && q.c.o.u === u) return { c: q.c.o, k: -1, gx: q.gx, gy: q.y, ...cellPos(f, q.gx, q.y) };
    return null;
  }
  const alive = S => S.forts.filter(f => !f.deadTick);

  const pos = (f, k) => cellPos(f, k % COLS, floor(k / COLS));
  const anger = (S, f, n) => { const by = S.forts[S.turn.p]; f.rage = Math.min(100, f.rage + n * .08); if (by && by !== f) by.rage = Math.min(100, by.rage + n * .05); };
  // danno a chi abita la stanza
  function harm(S, f, k, amt) {
    const c = f.grid[k], o = c && c.o; if (!o || !(amt > 0)) return 0;
    if (o.t === 'K') { const left = Math.max(0, o.max * CAP - f.took); if (amt > left) { if (left > 0) S.ev.push({ e: 'cap', p: f.p, ...pos(f, k) }); amt = left; } f.took += amt; }
    const real = Math.min(o.hp, amt); if (!real) return 0; o.hp -= amt; o.hit = 6;
    if (o.t === 'K') { f.hp = o.hp; if (amt > 3) S.ev.push({ e: 'core', p: f.p, d: amt, ...pos(f, k) }); }
    if (o.hp <= 0) { c.o = null; S.ev.push({ e: 'break', p: f.p, t: o.t, ...pos(f, k) }); if (o.t === 'K') f.hp = 0; } else if (amt > 8 && o.t !== 'K') S.ev.push({ e: 'ouch', p: f.p, u: o.u, ...pos(f, k) });
    return real;
  }
  // Prima cede il muro, poi chi è dentro. thru = parte del colpo che passa dalla finestra
  function hurt(S, f, k, amt, thru = .2) {
    const c = f.grid[k]; if (!c || S.over || !(amt > 0)) return 0;
    const wall = Math.min(c.hp, amt); let real = wall; c.hp -= wall; c.hit = 6;
    real += harm(S, f, k, wall ? wall * thru + (amt - wall) * .6 : amt); anger(S, f, real); if (c.hp <= 0) breach(S, f, k, wall > 0); return real;
  }
  // Muro sfondato: chi è dentro scappa in una stanza libera accanto; se è in trappola resta a reggere il soffitto
  function breach(S, f, k, fresh) {
    const c = f.grid[k], x = k % COLS, y = floor(k / COLS); if (fresh) S.ev.push({ e: 'break', p: f.p, t: c.t, ...pos(f, k) });
    if (c.o && UNIT[c.o.t]) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = x + dx, ny = y + dy, g = nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS ? f.grid[ny * COLS + nx] : null;
      if (g && g.hp > 0 && !g.o) { g.o = c.o; c.o = null; S.ev.push({ e: 'flee', p: f.p, u: g.o.u, dx: -dx, dy: -dy, ...pos(f, ny * COLS + nx) }); break; }
    }
    if (!c.o) { f.grid[k] = null; f.dirty = true; } else if (fresh) S.ev.push({ e: 'trap', p: f.p, t: c.o.t, ...pos(f, k) });
  }
  const dent = (c, n) => { if (c.hp > 0) { c.hp = Math.max(1, c.hp - n); c.hit = 6; } }; // ammacca, non distrugge mai
  function crater(S, x, y, r) {
    const a = Math.max(0, Math.ceil((x - r) / CELL)), b = Math.min(S.ground.length - 1, floor((x + r) / CELL));
    for (let i = a; i <= b; i++) { const d = i * CELL - x, low = y - sqrt(r * r - d * d); if (S.ground[i] > low) S.ground[i] = Math.max(-3, S.ground[i] - Math.min(S.ground[i] - low, r * 1.2)); }
  }
  function shove(S, f, from, push, up) { f.vx += (f.x >= from ? 1 : -1) * push * (f.ice ? 1.5 : 1); if (up) { f.vy = Math.max(f.vy, up); f.air = true; } }
  function blast(S, sh, x, y, direct, df) {
    const sp = spec(sh.k), pw = sh.pw || 1, r = sp.r * (pw > 1 ? 1.25 : 1), dmg = sp.dmg * pw, from = S.forts[sh.o].x; let sum = 0;
    S.ev.push({ e: 'boom', x, y, r: Math.max(r, .8), k: sh.k });
    if (r && y - H(S, x) < r) crater(S, x, y, r * (sh.k === 'm' || sh.k === 'h' ? .95 : .7));
    S.crates = S.crates.filter(q => { const dx = q.x - x, dy = q.y + .6 - y; if (dx * dx + dy * dy > (r + .8) * (r + .8)) return true; gift(S, S.forts[sh.o], q); return false; });
    for (const f of S.forts) {
      if (f.p === sh.p || f.deadTick) continue;
      const l = local(f, x, y), cx = l.lx + HALF, cy = l.ly - BASE, ox = Math.max(0, -cx, cx - COLS * Z), oy = Math.max(0, -cy - BASE, cy - ROWS * Z), near = ox * ox + oy * oy;
      if (f === df || near < r * r) {
        const k = f === df ? 1 : .6;
        if (sh.k === 'h') shove(S, f, x, 2, 7); else shove(S, f, sh.k === 'a' || sh.k === 'n' ? from : x === f.x ? from : x, sp.push * k, 0);
        if (sh.k === 'z') f.ice = 2;
      }
      if (near > (r + 1) * (r + 1) && f !== df) continue;
      let got = 0;
      for (let k = 0; k < f.grid.length; k++) {
        const c = f.grid[k]; if (!c) continue; // distanza dal bordo della stanza, non dal centro
        const dx = (k % COLS + .5) * Z - cx, dy = (floor(k / COLS) + .5) * Z - cy, main = f === df && k === direct, d = Math.max(0, sqrt(dx * dx + dy * dy) - .6);
        if (!main && d > r) continue;
        if (sh.k === 'f') c.burn = 60;
        if (sh.k === 'z') { c.burn = 0; if (c.o && c.o.u > 0) { c.o.cd = Math.max(c.o.cd, 2) + 1; c.o.ice = 2; } }
        got += hurt(S, f, k, main ? dmg : dmg * (1 - .65 * d / r) * (c.t === 'c' ? .5 : 1));
      }
      if (got) S.ev.push({ e: 'dmg', p: f.p, d: got, x, y }); sum += got;
    }
    if (sh.k === 'C' && sum) heal(S, S.forts[sh.o], Math.min(45, sum * .25));
  }
  function heal(S, f, n) { const it = find(f, 0), c = it && it.c; if (!c || f.deadTick) return; c.hp = Math.min(c.max, c.hp + n); f.hp = c.hp; S.ev.push({ e: 'cure', p: f.p, d: n, x: f.x, y: f.y + 5 }); }
  function gift(S, f, q) {
    if (!f || f.deadTick) return; S.ev.push({ e: 'gift', p: f.p, t: q.t, x: q.x, y: q.y });
    if (q.t === 'h') heal(S, f, 70); if (q.t === 'r') f.rage = 100; if (q.t === 'o') f.shield = Math.max(f.shield, 150); if (q.t === 'c') for (const c of f.grid) if (c && c.o) { c.o.cd = 0; c.o.ice = 0; }
  }
  function crates(S) {
    S.crates = S.crates.filter(q => {
      const g = H(S, q.x); q.y = Math.max(g, q.y - 4.5 * DT); q.land = q.y <= g; if (g < S.water - .3 && q.land) return false;
      for (const f of S.forts) if (!f.deadTick && abs(f.x - q.x) < 4 && q.y < f.y + 5) { gift(S, f, q); return false; } return true;
    });
  }
  function beam(S, sh) { // raggio dritto, fino a 3 stanze, passa anche dentro
    const l = sqrt(sh.vx * sh.vx + sh.vy * sh.vy), dx = sh.vx / l * .12, dy = sh.vy / l * .12, seen = []; let x = sh.x, y = sh.y, left = 3, on = true;
    for (let i = 0; i < 520 && on; i++) {
      x += dx; y += dy; if (x < -2 || x > S.W + 2) break; if (y <= H(S, x)) { crater(S, x, y, .8); break; }
      for (const f of S.forts) {
        if (f.p === sh.p || f.deadTick) continue; const q = local(f, x, y);
        if (f.shield > 0 && q.lx * q.lx + (q.ly - 3) * (q.ly - 3) < 30) { f.shield -= 110; S.ev.push({ e: 'block', x, y }); if (f.shield <= 0) S.ev.push({ e: 'pop', x: f.x, y: f.y + 3 }); on = false; break; }
        const k = hitCell(f, x, y), id = f.p * 100 + k; if (k === -2) { on = false; break; } if (k < 0 || seen.includes(id)) continue;
        seen.push(id); S.ev.push({ e: 'dmg', p: f.p, d: hurt(S, f, k, spec('l').dmg * sh.pw, .5), x, y }, { e: 'drill', x, y }); if (!--left) { shove(S, f, S.forts[sh.o].x, 2, 0); on = false; break; }
      }
    }
    S.ev.push({ e: 'beam', p: sh.p, x: sh.x, y: sh.y, x2: x, y2: y });
  }
  function bolt(S, sh, x) {
    S.ev.push({ e: 'bolt', x, y: H(S, x) });
    for (const f of S.forts) {
      if (f.p === sh.p || f.deadTick || abs(x - f.x) > HALF + 1) continue;
      const gx = floor((local(f, x, f.y + 4).lx + HALF) / Z); let got = 0;
      for (let i = -1; i <= 1; i++) { let left = i ? 1 : 2; const g = gx + i; if (g < 0 || g >= COLS) continue; for (let gy = ROWS - 1; gy >= 0 && left; gy--) { const c = f.grid[gy * COLS + g]; if (c) { if (c.t !== 'i') left--; got += hurt(S, f, gy * COLS + g, (i ? 85 : spec('x').dmg) * (sh.pw || 1), .4); } } }
      if (got) S.ev.push({ e: 'dmg', p: f.p, d: got, x, y: f.y + 8 });
    }
  }

  // ---- azioni
  function act(S, p, u, a, b) {
    const f = S.forts[p], T = S.turn; if (!f || S.over || T.p !== p) return;
    if (u === 12) { if (T.ph === 'shot') for (const s of S.shots) if (s.o === p && !s.tap && s.age > 3 && TAP[s.k] && !s.m) { s.tap = 1; S.ev.push({ e: 'tap', x: s.x, y: s.y, k: s.k }); if (s.k === 't') { s.vx *= 1.5; s.vy *= 1.5; s.pow *= 1.25; } if (s.k === 'm') { s.vx = 0; s.vy = -20; } if (s.k === 'p') s.vy = 9; } return; }
    if (T.ph !== 'play') return;
    if (u === 13) { if (f.rage >= 100) T.rage = T.rage ? 0 : 1; return; }
    if (u === 10) { f.mv = a > 0 ? 1 : a < 0 ? -1 : 0; return; }
    if (u === 11) { f.aim = { u: a, vx: floor(b / 10000) / 100 - 30, vy: b % 10000 / 100 - 30 }; return; }
    if (u === 14) { // cambia stanza: mossa gratis, solo verso una stanza libera accanto
      const m = find(f, a), g = f.grid[b]; if (T.free || !m || m.k < 0 || !g || g.o || g.hp <= 0) return; const dx = m.gx - b % COLS, dy = m.gy - floor(b / COLS); if (abs(dx) + abs(dy) !== 1) return;
      const old = f.grid[m.k]; g.o = m.c; old.o = null; if (old.hp <= 0) { f.grid[m.k] = null; f.dirty = true; } T.free = 1; S.ev.push({ e: 'flee', p, u: a, dx, dy, own: 1, ...pos(f, b) }); return;
    }
    const it = find(f, u); if (!it || it.c.cd > 0) return;
    const sp = spec(it.c.t); if (!sp.cd || (sp.free && T.free)) return;
    let vx = a / 100, vy = b / 100;
    if (it.c.t === 'q') { if (!(vx > 0 && vx < S.W)) return; } else if (!sp.self) { const l = sqrt(vx * vx + vy * vy); if (!(l > 1)) return; if (l > sp.v) { vx = vx * sp.v / l; vy = vy * sp.v / l; } }
    it.c.cd = sp.cd; f.mv = 0;
    if (sp.free) {
      T.free = 1; if (it.c.t === 'E') { T.dbl = 1; S.ev.push({ e: 'double', x: it.x, y: it.y }); }
      if (it.c.t === 'o') { f.shield = 200; S.ev.push({ e: 'shield', x: f.x, y: f.y + 4 }); }
      if (it.c.t === 'j') { f.vx = vx * .5; f.vy = Math.max(3, vy * .5); f.air = true; f.soft = 1; S.ev.push({ e: 'jump', x: f.x, y: f.y }); }
      if (it.c.t === 'r') {
        f.grid.forEach((c, k) => { if (!c) return; const dx = k % COLS - it.gx, dy = floor(k / COLS) - it.gy; if (dx * dx + dy * dy > 4) return; c.hp = Math.min(c.max, c.hp + 70); c.burn = 0; if (c.o) { c.o.hp = Math.min(c.o.max, c.o.hp + 25); if (c.o.t === 'K') f.hp = c.o.hp; } });
        S.ev.push({ e: 'heal', x: it.x, y: it.y });
      }
      return;
    }
    const k = it.c.t, pw = T.rage ? 1.6 : 1; if (T.rage) f.rage = 0;
    for (let d = 0; d <= T.dbl; d++) {
      const put = (w, o) => S.queue.push({ w: w + d * 24, u, s: { k, p, o: p, x: it.x, y: it.y, vx, vy, age: 0, pw, pow: sp.dmg * pw, n: k === 'p' || k === 't' ? 3 : 0, last: -1, m: 0, ...o } });
      if (k === 'u') for (let i = 0; i < 7; i++) { const e = 1 + (rnd(S) - .5) * .09, g = (rnd(S) - .5) * .07; put(i * 4, { vx: vx * e - vy * g, vy: vy * e + vx * g }); }
      else if (k === 'q') for (let i = -2; i <= 2; i++) put(14 + (i + 2) * 5, { x: vx + i * 1.5, y: H(S, Math.max(0, Math.min(S.W, vx + i * 1.5))) + 20, vx: 0, vy: -4, m: 'egg' });
      else put(0, {});
    }
    f.vx -= (vx > 0 ? 1 : -1) * (it.c.t === 'm' ? 3 : 1);
    S.ev.push({ e: 'fire', x: it.x, y: it.y, k: it.c.t, p, u, pw }); T.ph = 'shot'; T.t = 0; T.still = 0;
  }

  function moveShot(S, s) { // true = finito
    s.age++; if (s.age > 330) return true;
    if (s.m === 'dig') {
      s.x += s.vx * DT; s.y = H(S, s.x) - .7; if (s.age % 3 === 0) S.ev.push({ e: 'dig', x: s.x, y: s.y + .7 });
      const f = S.forts.find(f => f.p !== s.p && !f.deadTick && abs(f.x - s.x) < 1.2);
      if (f || --s.n <= 0) { blast(S, s, s.x, f ? f.y + .6 : H(S, s.x), -2, f || null); return true; }
      return s.x < 0 || s.x > S.W;
    }
    if (s.m === 'roll') {
      const g = H(S, s.x); s.vx -= (H(S, s.x + .4) - H(S, s.x - .4)) / .8 * 13 * DT; s.vx *= .992; s.x += s.vx * DT; s.y = H(S, s.x) + .35; if (s.age % 4 === 0) S.ev.push({ e: 'dig', x: s.x, y: g });
      if (s.x < 0 || s.x > S.W) return true; if (s.y < S.water) { S.ev.push({ e: 'splash', x: s.x, y: S.water }); return true; }
      const f = S.forts.find(f => f.p !== s.p && !f.deadTick && abs(f.x - s.x) < 3.9 && abs(f.y - s.y) < 2.5); if (f || --s.n <= 0 || abs(s.vx) < .5) { blast(S, s, s.x, s.y + (f ? .7 : 0), -2, f || null); return true; } return false;
    }
    if (s.k === 'x' && s.tap) { bolt(S, s, s.x); return true; }
    if (s.k === 'B' && !s.m && (s.tap || s.vy < -3)) { s.m = 'ret'; s.n = s.vx > 0 ? 1 : -1; S.ev.push({ e: 'split', x: s.x, y: s.y, k: 'B' }); }
    if (s.m === 'ret') { s.vx = s.n > 0 ? Math.max(-19, s.vx - 42 * DT) : Math.min(19, s.vx + 42 * DT); s.vy += G * .55 * DT; }
    if (s.k === 'g' && !s.m && ((s.vy < 1 && s.age > 8) || s.tap)) { for (let i = -2; i <= 2; i++) S.shots.push({ ...s, m: 1, vx: s.vx + i * .9, vy: s.vy + (i % 2 ? 1 : 0), age: 0 }); S.ev.push({ e: 'split', x: s.x, y: s.y, k: 'g' }); return true; }
    if (s.k === 'y' && !s.m && (s.age > 24 || s.tap)) { for (let i = -2; i <= 2; i++) S.shots.push({ ...s, m: 'bee', n: i, vx: s.vx * .7 + i, vy: s.vy * .5 - i, age: 0 }); S.ev.push({ e: 'split', x: s.x, y: s.y, k: 'y' }); return true; }
    if (s.m === 'bee') {
      let best = null; for (const f of S.forts) if (f.p !== s.p && !f.deadTick && (!best || abs(f.x - s.x) < abs(best.x - s.x))) best = f;
      if (best) { const t = world(best, s.n * 1.3, 4), dx = t.x - s.x, dy = t.y - s.y, d = sqrt(dx * dx + dy * dy) + .01; s.vx += dx / d * 1.6; s.vy += dy / d * 1.6 + G * DT; const v = sqrt(s.vx * s.vx + s.vy * s.vy); if (v > 13) { s.vx *= 13 / v; s.vy *= 13 / v; } }
      if (s.age > 200) return true;
    }
    const h = DT / 5;
    for (let i = 0; i < 5; i++) {
      const px = s.x, py = s.y;
      s.vy -= G * h; if (s.m !== 'egg') s.vx += S.wind * h; s.x += s.vx * h; s.y += s.vy * h;
      if (s.x < -8 || s.x > S.W + 8) return true;
      if (s.y < S.water && H(S, s.x) < S.water) { S.ev.push({ e: 'splash', x: s.x, y: S.water }); return true; }
      if (s.x > 0 && s.x < S.W && s.y <= H(S, s.x)) {
        if (s.k === 't') { S.ev.push({ e: 'thud', x: s.x, y: s.y, v: 3 }); crater(S, s.x, s.y, .7); return true; }
        if (s.k === 'x') { bolt(S, s, s.x); return true; }
        if (s.k === 'A') { S.stuck.push({ f: -1, gx: 0, gy: 0, x: s.x, y: s.y, o: s.o, pw: s.pw, due: S.turn.n + 1 }); S.ev.push({ e: 'stick', x: s.x, y: s.y }); return true; }
        if (s.k === 'v') { s.m = 'roll'; s.vx = (s.vx > 0 ? 1 : -1) * Math.max(8, abs(s.vx) * .8); s.n = 120; return false; }
        if (s.k === 'h') { s.m = 'dig'; s.vx = s.vx > 0 ? 9 : -9; s.n = 34; return false; }
        blast(S, s, s.x, s.y, -1, null);
        if (s.n > 0 && s.k === 'p') { s.n--; s.vy = abs(s.vy) * .65; s.vx *= .85; s.x = px; s.y = Math.max(py, H(S, px)) + .1; continue; }
        return true;
      }
      for (const f of S.forts) {
        if (f.p === s.p || f.deadTick) continue;
        const l = local(f, s.x, s.y);
        if (f.shield > 0 && l.lx * l.lx + (l.ly - 3) * (l.ly - 3) < 30) { f.shield -= s.k === 't' ? 100 : s.m && s.k !== 'h' ? 45 : spec(s.k).dmg || 50; S.ev.push({ e: 'block', x: s.x, y: s.y }); if (f.shield <= 0) S.ev.push({ e: 'pop', x: f.x, y: f.y + 3 }); return true; }
        const k = hitCell(f, s.x, s.y); if (k === -1) continue;
        if (k >= 0 && f.grid[k].t === 'e' && f.grid[k].hp > 0 && s.k !== 't' && s.m !== 'back' && s.m !== 'bee') {
          hurt(S, f, k, 35); S.ev.push({ e: 'boing', x: s.x, y: s.y }); s.p = f.p; s.o = f.p; s.m = s.k === 'g' ? 1 : 'back'; s.vx *= -.9; s.vy = abs(s.vy) * .4 + 5; s.x = px; s.y = py; s.age = 0; break;
        }
        if (s.k === 'x') { bolt(S, s, s.x); return true; }
        if (s.k === 'A') { S.stuck.push({ f: f.p, gx: l.lx, gy: l.ly, x: s.x, y: s.y, o: s.o, pw: s.pw, due: S.turn.n + 1 }); S.ev.push({ e: 'stick', x: s.x, y: s.y }); return true; }
        if (s.k === 't') {
          if (k < 0) return true;
          if (k === s.last) continue; s.last = k; const got = hurt(S, f, k, s.pow, .45); s.pow *= .8; s.vx *= .92; s.vy *= .92; S.ev.push({ e: 'drill', x: s.x, y: s.y }, { e: 'dmg', p: f.p, d: got, x: s.x, y: s.y }); if (--s.n <= 0) { shove(S, f, S.forts[s.o].x, 1.5, 0); return true; }
          continue;
        }
        blast(S, s, s.x, s.y, k, f);
        if (s.n > 0 && s.k === 'p') { s.n--; if (local(f, px, py).ly - BASE > ROWS * Z || floor((local(f, px, py).lx + HALF) / Z) === floor((l.lx + HALF) / Z)) s.vy = -s.vy * .65; else s.vx = -s.vx * .6; s.x = px; s.y = py; break; }
        return true;
      }
    }
    return false;
  }

  function inner(S, f) { // le stanze rimaste senza appoggio scendono: si ammaccano, ma un crollo non ne distrugge altre
    if (f.dirty) { f.dirty = false; for (const k of unstable(k => !!f.grid[k])) { f.fall.push({ c: f.grid[k], gx: k % COLS, y: floor(k / COLS), v: 0 }); f.grid[k] = null; } }
    if (!f.fall.length) return;
    f.fall.sort((a, b) => a.y - b.y || a.gx - b.gx); const keep = [];
    for (const q of f.fall) {
      q.v += G * DT; q.y -= q.v * DT / Z; let gy = floor(q.y); const under = gy >= 0 ? f.grid[gy * COLS + q.gx] : null;
      if (q.y > 0 && !under) { keep.push(q); continue; }
      gy = q.y <= 0 ? 0 : gy + 1; while (gy < ROWS - 1 && f.grid[gy * COLS + q.gx]) gy++;
      S.ev.push({ e: 'thud', ...cellPos(f, q.gx, gy), v: q.v }); dent(q.c, q.c.max * .12); if (under) dent(under, under.max * .06); f.grid[gy * COLS + q.gx] = q.c;
    }
    f.fall = keep;
  }
  function jolt(S, f, d) { // scossone: ammacca la fila bassa e scuote la Gran Botte
    S.ev.push({ e: 'slam', x: f.x, y: f.y, v: d }); for (let k = 0; k < COLS; k++) if (f.grid[k]) dent(f.grid[k], Math.min(d * 1.5, f.grid[k].max * .3)); const it = find(f, 0); if (it && it.k >= 0) harm(S, f, it.k, Math.min(45, d * .6));
  }
  function roll(S, f) { // ruote, scivolate, salti
    let drive = false; f.dv = 0; // finché si tiene premuto il motore resta acceso: in salita rallenta, non si spegne
    if (f.fuel <= 0) f.mv = 0;
    if (f.mv && !f.air) {
      const up = (H(S, f.x + f.mv * 3.2) - H(S, f.x)) / 3.2, go = 4.6 * Math.max(.4, Math.min(1, 1.25 - up * .7)) * DT, nx = f.x + f.mv * go;
      if (nx > 4 && nx < S.W - 4 && !S.forts.some(o => o !== f && !o.deadTick && abs(o.x - nx) < 7.6 && abs(o.x - nx) < abs(o.x - f.x))) { f.x = nx; f.dv = f.mv * go / DT; f.fuel -= go; f.turn = (f.turn || 0) + f.mv * go; drive = true; }
    }
    f.x += f.vx * DT; f.turn = (f.turn || 0) + f.vx * DT;
    if (f.x < 4 || f.x > S.W - 4) { f.x = f.x < 4 ? 4 : S.W - 4; if (abs(f.vx) > 4) jolt(S, f, abs(f.vx) * 4); f.vx *= -.4; }
    for (const o of S.forts) if (o !== f && !o.deadTick && abs(o.x - f.x) < 7.4 && abs(o.y - f.y) < 6) {
      const d = f.x < o.x ? -1 : 1, rel = abs(f.vx - o.vx), m = (7.4 - abs(o.x - f.x)) / 2; f.x += d * m; o.x -= d * m;
      if (rel > 2) { jolt(S, f, rel * 4); jolt(S, o, rel * 4); const v = f.vx; f.vx = o.vx * .8; o.vx = v * .8; }
    }
    const hl = H(S, f.x - 2.6), hr = H(S, f.x + 2.6), base = Math.max((hl + hr) / 2, H(S, f.x) - .5), slope = Math.max(-.7, Math.min(.7, (hr - hl) / 5.2));
    if (f.vy <= 0 && !f.air && f.y > base && f.y < base + .5) f.y = base; // ruote a terra anche in discesa
    if (f.y > base + .03 || f.vy > 0) { f.air = true; f.vy -= G * DT; f.y += f.vy * DT; }
    if (f.y <= base + .03 && f.vy <= 0) {
      if (f.air && f.vy < -5.5 && !f.soft) jolt(S, f, (-f.vy - 4) * 9); else if (f.air && f.vy < -2) S.ev.push({ e: 'thud', x: f.x, y: base, v: 4 });
      f.air = false; f.soft = 0; f.vy = 0; f.y += (base - f.y) * .6; if (abs(base - f.y) < .02) f.y = base;
      f.vx *= f.ice ? .955 : .89; if (!drive && abs(slope) > (f.ice ? .4 : .62)) f.vx -= (slope > 0 ? 1 : -1) * (abs(slope) - .35) * 14 * DT; if (abs(f.vx) < .12) f.vx = 0;
    }
    const ts = f.air ? f.s : slope / sqrt(1 + slope * slope); f.s += (ts - f.s) * .25; f.c = sqrt(1 - f.s * f.s);
  }

  function nextTurn(S) {
    const T = S.turn;
    // le bombe adesive scoppiano a fine turno e colpiscono chiunque sia vicino, anche chi le ha tirate
    const due = S.stuck.filter(b => T.n >= b.due); if (due.length) {
      S.stuck = S.stuck.filter(b => T.n < b.due); T.ph = 'shot'; T.t = 0; T.still = 0;
      for (const b of due) { const f = b.f >= 0 && !S.forts[b.f].deadTick ? S.forts[b.f] : null, q = f ? world(f, b.gx, b.gy) : { x: b.x, y: Math.max(H(S, b.x), b.y) }; blast(S, { k: 'A', p: -1, o: b.o, pw: b.pw }, q.x, q.y, -1, f); } return;
    }
    if (T.p >= 0) for (const f of S.forts) if (!f.deadTick && f.y < S.water - .1) { const it = find(f, 0); S.ev.push({ e: 'drown', x: f.x, y: S.water }); if (it && it.k >= 0) harm(S, f, it.k, 45 + Math.max(0, T.n - FLOOD * S.n) * 6); }
    kill(S); if (S.over) return; for (const f of S.forts) f.took = 0;
    let p = T.p < 0 ? S.first : T.p; if (T.p >= 0) do p = (p + 1) % S.n; while (S.forts[p].deadTick);
    T.p = p; T.ph = 'play'; T.t = TURN; T.free = 0; T.dbl = 0; T.rage = 0; T.n++; T.still = 0;
    if (T.n > FLOOD * S.n) { S.water += .55; S.ev.push({ e: 'flood' }); }
    if (T.n % 3 === 0 && S.crates.length < 2) for (let i = 0; i < 8; i++) { const x = 5 + rnd(S) * (S.W - 10), t = 'hrco'[floor(rnd(S) * 4)]; if (H(S, x) > S.water + .4 && !S.forts.some(f => !f.deadTick && abs(f.x - x) < 6)) { S.crates.push({ x, y: H(S, x) + 15, t, land: false }); break; } }
    S.wind = Math.round((rnd(S) * 6 - 3) * 10) / 10;
    const f = S.forts[p]; f.shield = 0; f.fuel = f.ice ? 0 : FUEL; if (f.ice) f.ice--; f.mv = 0;
    for (const c of f.grid) if (c && c.o) { if (c.o.cd > 0) c.o.cd--; if (c.o.ice > 0) c.o.ice--; }
    S.ev.push({ e: 'turn', p });
  }
  function kill(S) {
    for (const f of S.forts) if (!f.deadTick && f.hp <= 0) {
      f.deadTick = S.tick; f.shield = 0; S.ev.push({ e: 'dead', p: f.p, x: f.x, y: f.y + 3 });
      f.grid.forEach((c, k) => { if (c) for (const t of [c.t, c.o && c.o.t]) if (t) S.ev.push({ e: 'break', p: f.p, t, q: 1, ...pos(f, k) }); }); f.grid.fill(null); f.fall = [];
    }
    if (S.over) return; const live = alive(S);
    if (live.length < 2) { S.over = S.tick; S.turn.ph = 'end'; const key = f => f.deadTick || 1e9; S.ranks = S.forts.map(f => S.forts.filter(o => key(o) > key(f)).length); S.tie = !live.length; }
  }
  function step(S, cmds) {
    const T = S.turn;
    if (cmds) for (const c of cmds) act(S, c[1], c[2], c[3], c[4]);
    const wait = []; for (const q of S.queue) {
      if (q.w-- > 0) { wait.push(q); continue; } const f = S.forts[q.s.p], a = q.s.m === 'egg' ? null : find(f, q.u); if (a) { q.s.x = a.x; q.s.y = a.y; } if (f.deadTick) continue;
      if (q.s.k === 'l') beam(S, q.s); else S.shots.push(q.s); if (!q.first && a) S.ev.push({ e: 'puff', x: q.s.x, y: q.s.y, p: q.s.p, u: q.u, k: q.s.k });
    } S.queue = wait; crates(S);
    const old = S.shots, left = []; S.shots = []; for (const s of old) if (!moveShot(S, s)) left.push(s); S.shots = left.concat(S.shots);
    let busy = S.shots.length > 0 || S.queue.length > 0;
    for (const f of S.forts) {
      if (f.deadTick) continue;
      f.grid.forEach((c, k) => { if (!c) return; if (c.hit > 0) c.hit--; if (c.o && c.o.hit > 0) c.o.hit--; if (c.burn > 0) { c.burn--; busy = true; const h = c.hit; hurt(S, f, k, .9 * MAT[c.t].burn, .3); c.hit = h; } });
      inner(S, f); roll(S, f); if (f.fall.length || f.air || f.vx || f.dirty) busy = true;
    }
    S.tick++; kill(S); if (S.over) return;
    if (T.ph === 'intro') { if (S.tick >= START) nextTurn(S); }
    else if (T.ph === 'play') { if (--T.t <= 0) { S.forts[T.p].mv = 0; T.ph = 'shot'; T.t = 0; S.ev.push({ e: 'late' }); } else if (S.forts[T.p].deadTick) { T.ph = 'shot'; T.t = 0; } }
    else { T.t++; T.still = busy ? 0 : T.still + 1; if (T.still > 26 || T.t > 480) nextTurn(S); }
  }
  // Traiettoria prevista, stessa integrazione dei colpi veri
  function trace(S, x, y, vx, vy, vmax, ticks, k) {
    let ret = 0;
    const l = sqrt(vx * vx + vy * vy); if (l > vmax) { vx *= vmax / l; vy *= vmax / l; } const out = [], h = DT / 5;
    for (let i = 0; i < ticks && y > H(S, x); i++) { if (k === 'B' && !ret && vy < -3) ret = vx > 0 ? 1 : -1; if (ret) { vx = ret > 0 ? Math.max(-19, vx - 42 * DT) : Math.min(19, vx + 42 * DT); vy += G * .55 * DT; } for (let j = 0; j < 5; j++) { vy -= G * h; vx += S.wind * h; x += vx * h; y += vy * h; } out.push([x, y]); } return out;
  }
  const packAim = (vx, vy) => Math.round((Math.max(-29, Math.min(29, vx)) + 30) * 100) * 10000 + Math.round((Math.max(-29, Math.min(29, vy)) + 30) * 100);
  // Mossa del bot: gira solo da chi ospita, quindi qui il caso è permesso
  function botPlan(S, p, err) {
    const R = Math.random, f = S.forts[p], out = { move: 0, free: null, shot: null, rage: f.rage >= 100 }; const box = S.crates.find(q => abs(q.x - f.x) < 9); if (f.y < S.water + .8) out.move = H(S, f.x + 5) > H(S, f.x - 5) ? 1 : -1; else if (box) out.move = box.x > f.x ? 1 : -1; else if (R() < .35) out.move = R() < .5 ? 1 : -1;
    const mine = f.grid.map(c => c && c.o).filter(o => o && o.u >= 0 && o.cd <= 0), dmg = f.grid.some(c => c && c.hp < c.max * .6), core = find(f, 0);
    for (const c of mine) if (c.t === 'E' || c.t === 'o' && R() < .6 || c.t === 'r' && dmg) out.free = [c.u, 0, 0];
    if (core && core.k >= 0 && f.grid[core.k].hp <= 0) for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const x = core.gx + dx, y = core.gy + dy, g = x >= 0 && x < COLS && y >= 0 && y < ROWS ? f.grid[y * COLS + x] : null; if (g && !g.o && g.hp > 40) { out.free = [14, 0, y * COLS + x]; break; } }
    const guns = mine.filter(c => !spec(c.t).free), foes = S.forts.filter(o => o !== f && !o.deadTick); if (!guns.length || !foes.length) return out;
    let best = null;
    for (let n = 0; n < 60; n++) {
      const g = guns.length > 1 && R() < .8 ? guns.filter(c => c.u)[floor(R() * (guns.length - (guns.some(c => !c.u) ? 1 : 0)))] || guns[0] : guns[0], foe = foes[floor(R() * foes.length)], a = find(f, g.u), tg = [];
      foe.grid.forEach((q, k) => { if (q) for (let i = !q.o ? 1 : q.o.u > 0 ? 3 : 9; i > 0; i--) tg.push(k); }); if (!tg.length) continue;
      const k = tg[floor(R() * tg.length)], t = cellPos(foe, k % COLS, floor(k / COLS)), T = 1 + R() * 2, vm = spec(g.t).v; let vx = (t.x - a.x) / T - S.wind * T / 2, vy = (t.y - a.y) / T + G * T / 2;
      const rate = (clear, x, y) => { const s = (clear ? 10 : 0) + spec(g.t).cost / 4 + R() * 3; if (!best || s > best.s) best = { s, u: g.u, vx: x, vy: y, q: g.t === 'q' }; };
      if (g.t === 'q') { rate(true, t.x + (R() - .5) * 2, 0); continue; }
      if (g.t === 'l') { const dx = t.x - a.x, dy = t.y - a.y, d = sqrt(dx * dx + dy * dy); let ok = true; for (let i = 1; i < 30; i++) if (H(S, a.x + dx * i / 30) > a.y + dy * i / 30) ok = false; rate(ok, dx / d * 20, dy / d * 20); continue; }
      if (g.t === 'B') { const s = foe.x > a.x ? 1 : -1, v = 13 + R() * 11, k = .4 + R() * .8, z = sqrt(1 + k * k); vx = s * v / z; vy = v * k / z; rate(trace(S, a.x, a.y, vx, vy, vm, 120, 'B').some(([x, y]) => abs(x - t.x) < 1 && abs(y - t.y) < 1), vx, vy); continue; }
      if (vx * vx + vy * vy > vm * vm) continue; const path = trace(S, a.x, a.y, vx, vy, vm, floor(T * TPS) - 8), clear = path.length >= floor(T * TPS) - 9;
      const score = (clear ? 10 : 0) + spec(g.t).cost / 4 + R() * 3; if (!best || score > best.s) best = { s: score, u: g.u, vx, vy };
    }
    if (best) { const e = () => 1 + (R() - .5) * err; out.shot = best.q ? [best.u, Math.round(best.vx * 100), 0] : [best.u, Math.round(best.vx * e() * 100), Math.round(best.vy * e() * 100)]; }
    return out;
  }
  return { TPS, DT, COLS, ROWS, Z, LEN, CAP, HOST, parse, hitCell, G, BASE, HALF, BUDGET, MAX_UNITS, START, TURN, FUEL, FLOOD, MAT, UNIT, TAP, GIFT, spec, check, PRESETS, create, step, find, trace, botPlan, packAim, world, local, cellPos, H, CELL };
};
const SIM = SIM_SRC();
// Impronta delle regole: chi ha una versione diversa della pagina viene avvisato invece di giocare una partita diversa
SIM.VER = (() => { let h = 7; for (const c of String(SIM_SRC)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return 'a' + h.toString(36); })();

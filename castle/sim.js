// Motore deterministico a turni: solo + - * / e sqrt, più un generatore intero con seme.
// Chi riceve gli stessi comandi calcola la stessa identica partita, su qualunque browser.
// Comando: [tick, giocatore, azione, a, b]  azione 0-6 = usa quel pezzo, 10 = muovi, 11 = mostra mira, 12 = comando in volo, 13 = Furia, 14 = cambia stanza (a = personaggio, b = casella),
// 15 = usa ascensore, molla o portale (a = quale), 16 = salta (a = direzione), 17 = mongolfiera su (a = 1) o giù, 18 = oggetto da viaggio (a = quale, b = punto o direzione)
const SIM_SRC = () => {
  const TPS = 30, DT = 1 / TPS, COLS = 5, ROWS = 5, Z = 1.4, G = 13, BASE = .9, HALF = 3.5, CELL = .25;
  // Il castello è fatto di stanze (muri) che possono ospitare qualcuno. Setup = 50 caratteri: muro + ospite per casella, dal basso.
  const LEN = COLS * ROWS * 2, CAP = .4; // CAP = quota massima di Gran Botte che si può perdere in un turno
  const BUDGET = 120, MAX_UNITS = 6, OVERHANG = 2, START = 75, TURN = 40 * TPS, FUEL = 14, FLOOD = 10;

  const MAT = {
    w: { name: 'Stanza di legno', hp: 100, cost: 2, burn: 1.1, info: 'Costa poco, ma brucia in fretta.' },
    s: { name: 'Stanza di pietra', hp: 180, cost: 3, burn: .4, info: 'Solida e conveniente.' },
    i: { name: 'Stanza di ferro', hp: 300, cost: 6, burn: .15, info: 'Durissima, ma conduce i fulmini alla stanza sotto.' },
    c: { name: 'Stanza di sughero', hp: 145, cost: 3, burn: .9, info: 'Dimezza i danni delle esplosioni vicine.' },
    e: { name: 'Stanza di gelatina', hp: 80, cost: 7, burn: .9, info: 'Rimanda indebolito il primo colpo, poi si sgonfia e resta un muro fragile.' },
    F: { name: 'Stanza di paglia', hp: 45, cost: 1, burn: 2, info: 'Quasi regalata: riempie i buchi, ma cede subito e brucia in un attimo.' },
    V: { name: 'Stanza di muschio', hp: 125, cost: 4, burn: .8, info: 'Ricresce: a ogni tuo turno recupera un quarto della vita.' },
    Z: { name: 'Stanza di piombo', hp: 400, cost: 6, burn: .1, info: 'Pesantissima: meno spinte per il castello, ma anche meno benzina.' },
    R: { name: 'Stanza di rame', hp: 180, cost: 4, burn: .3, info: 'Quando viene colpita carica la tua Furia il triplo.' },
    Q: { name: 'Stanza di cristallo', hp: 105, cost: 4, burn: .3, info: 'Fragile, ma chi spara da qui fa il 25% di danni in più.' }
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
    a: { name: 'Cornelio', hp: 90, cost: 9, cd: 2, v: 24, dmg: 145, r: 1.3, push: 14, info: 'Incornata! Fa scivolare lontano il castello.' },
    n: { name: 'Nina Calamita', hp: 80, cost: 9, cd: 2, v: 24, dmg: 155, r: 1.6, push: -13, info: 'Attira il castello verso di te. O dentro l’acqua.' },
    h: { name: 'Talpa Gina', hp: 80, cost: 11, cd: 3, v: 22, dmg: 128, r: 2, push: 0, info: 'Tocca terra, scava e sbuca sotto il castello.' },
    x: { name: 'Fulgenzio', hp: 70, cost: 12, cd: 3, v: 24, dmg: 240, r: 0, push: 1, info: 'Dove cade chiama un fulmine che colpisce dall’alto.' },
    y: { name: 'Ape Marisa', hp: 70, cost: 12, cd: 3, v: 20, dmg: 78, r: .9, push: .5, info: 'Libera 5 api che inseguono il nemico più vicino.' },
    z: { name: 'Gelsomino', hp: 80, cost: 10, cd: 3, v: 23, dmg: 80, r: 2.1, push: 5, info: 'Congela: botti ferme 2 turni e ruote che scivolano.' },
    l: { name: 'Lucciola Lux', hp: 70, cost: 12, cd: 3, v: 24, dmg: 155, r: 0, push: 2, mode: 'Raggio', info: 'Laser dritto: attraversa 3 stanze e colpisce chi è dentro.' },
    u: { name: 'Zio Pannocchia', hp: 80, cost: 11, cd: 2, v: 24, dmg: 44, r: .8, push: .7, mode: 'Raffica', info: 'Mitraglia 7 chicchi uno dopo l’altro.' },
    q: { name: 'Oca Tempesta', hp: 80, cost: 13, cd: 3, v: 24, dmg: 78, r: 1.3, push: .5, mode: 'Bombardamento', info: 'Scegli un punto: piovono 5 uova dal cielo.' },
    v: { name: 'Riccio Rollo', hp: 80, cost: 10, cd: 2, v: 23, dmg: 124, r: 2, push: 7, mode: 'Rotola', info: 'Quando tocca terra rotola e scoppia sotto le ruote.' },
    A: { name: 'Lumaca Colla', hp: 80, cost: 12, cd: 3, v: 23, dmg: 148, r: 2.4, push: 8, mode: 'Bomba a tempo', info: 'Si appiccica e scoppia dopo un turno. Su chiunque sia vicino!' },
    B: { name: 'Banana Bea', hp: 70, cost: 10, cd: 2, v: 24, dmg: 215, r: 1.8, push: -4, mode: 'Boomerang', info: 'Supera il castello e torna a colpirlo alle spalle.' },
    C: { name: 'Conte Zucca', hp: 90, cost: 11, cd: 2, v: 24, dmg: 145, r: 1.6, push: 2, mode: 'Vampiro', info: 'Parte del danno fatto cura la tua Gran Botte.' },
    E: { name: 'Moka Rina', hp: 70, cost: 9, cd: 3, free: 1, self: 1, info: 'Mossa gratis: il prossimo tiro parte due volte.' },
    o: { name: 'Fungo Ombrello', hp: 80, cost: 9, cd: 3, free: 1, self: 1, info: 'Mossa gratis: una cupola ti protegge fino al tuo turno.' },
    r: { name: 'Mastro Doga', hp: 90, cost: 9, cd: 2, free: 1, self: 1, info: 'Mossa gratis: ripara le stanze vicine e chi ci abita.' },
    j: { name: 'Rana Molla', hp: 90, cost: 5, cd: 2, v: 24, free: 1, info: 'Mossa gratis: fa saltare tutto il tuo castello!' }
  };
  // comandi in volo: un tocco mentre il colpo è in aria
  const TAP = { g: 'aprire il grappolo', y: 'liberare le api', t: 'dare il turbo', m: 'schiacciare in picchiata', x: 'chiamare il fulmine', B: 'farla tornare', p: 'rimbalzare in aria' };
  const GIFT = { h: 'Vita +70', r: 'Furia piena', c: 'Tutti pronti', o: 'Scudo', M: 'Mongolfiera +1', W: 'Teletrasporto +1', P: 'Ponte +1' };
  // Mappe a più livelli. Il terreno si scava, le piattaforme (S.plat) si rompono asse per asse; dal basso ci si passa attraverso, dall'alto reggono.
  const MAPS = [
    { name: 'Colline', info: 'Un colle da conquistare, dossi per ripararsi.' },
    { name: 'Ponti sul canyon', info: 'Ponti di legno sui burroni: se si rompono si cade. Le molle in fondo riportano su.' },
    { name: 'Isole nel cielo', info: 'Isole sospese a più altezze, con un riparo alle spalle. Chi cade trova una molla.' },
    { name: 'Miniera a due piani', info: 'Un ascensore a testa porta al piano di sopra. Quello in mezzo è di chi ci arriva.' },
    { name: 'Rocca dei portali', info: 'Un altopiano da conquistare. Nei portali passano castelli e colpi.' }
  ];
  const ITEM = [
    { k: 'M', name: 'Mongolfiera', info: 'Voli per 5 secondi: tieni ▲ per salire, le frecce per spostarti.' },
    { k: 'W', name: 'Teletrasporto', info: 'Tocca un punto della mappa e ci arrivi subito. Se è troppo lontano non parte.' },
    { k: 'P', name: 'Ponte portatile', info: 'Nove assi davanti alle ruote per superare un buco o raggiungere un piano.' }
  ];
  const RULES = [
    { name: 'Nessuna', info: '' },
    { name: 'Vento forte', info: 'Il vento soffia più del doppio.' },
    { name: 'Alta marea', info: 'L’acqua comincia a salire dal terzo giro.' },
    { name: 'Solo in tre', info: 'Ognuno porta solo tre personaggi.' },
    { name: 'Furia pronta', info: 'Si parte con la Furia piena, e si ricarica il doppio più in fretta.' },
    { name: 'Turni lampo', info: 'Solo 16 secondi per turno.' },
    { name: 'Pioggia di casse', info: 'Una cassa nuova quasi a ogni turno.' }
  ];
  const DIG = 1.2, JUMP = 3, FLY = 150, WARP = 26, THICK = { b: .5, r: 1.4, l: .5 };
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
  const crew = s => parse(s).map(([, o], k) => [o, k]).filter(([o]) => Object.hasOwn(UNIT, o)); // personaggi del setup, in ordine di stanza
  function trim(s, ks) { // tiene solo i personaggi nelle stanze indicate, al massimo tre
    const c = crew(s), own = (Array.isArray(ks) ? ks : []).filter(k => c.some(q => q[1] === k)).slice(0, 3), keep = own.length ? own : c.sort((a, b) => UNIT[b[0]].cost - UNIT[a[0]].cost || a[1] - b[1]).slice(0, 3).map(q => q[1]);
    return parse(s).map(([w, o], k) => w + (Object.hasOwn(UNIT, o) && !keep.includes(k) ? '.' : o)).join('');
  }
  const rows = a => a.slice().reverse().join('').replace(/ /g, '').padEnd(LEN, '.');
  const PRESETS = [
    { name: 'Rocca classica', s: rows(['sb .. .. .. sp', 's. .. sg .. s.', 'w. sr s. sa s.', 'w. s. sK s. s.', 'w. s. s. s. s.']) },
    { name: 'Bunker rotolante', s: rows(['.. sm so sg ..', 's. s. s. s. s.', 's. sh iK sj s.', 's. s. s. s. s.']) },
    { name: 'Spingi e affoga', s: rows(['.. sa .. sn ..', 's. sb sv s. s.', 's. sr iK sz i.', 's. s. s. s. i.']) },
    { name: 'Trucchi e api', s: rows(['.. sy .. sx ..', 's. s. st s. s.', 's. sd iK sr s.', 's. sh s. s. i.']) },
    { name: 'Orto armato', s: rows(['su .. .. .. sB', 's. s. sC s. s.', 's. sE iK s. s.', 'w. w. s. sv s.']) },
    { name: 'Notte dei raggi', s: rows(['.. sl .. su ..', 's. s. sq s. s.', 's. sA iK sr s.', 's. s. s. s. s.']) },
    { name: 'Forno a legna', s: rows(['.. sf .. sg ..', 's. s. sh s. s.', 's. sr iK sb s.', 's. s. s. s. i.']) },
    { name: 'Palla di piombo', s: rows(['.. sg .. sm ..', 's. sn sb s. s.', 'Z. sr ZK F. Z.', 's. s. F. s. s.']) },
    { name: 'Giardino di vetro', s: rows(['Qb .. .. .. Qg', 'V. s. Qx s. V.', 'V. sr VK sa V.', 's. s. F. s. s.']) },
    { name: 'Rame rabbioso', s: rows(['.. sm .. sg ..', 'R. s. sC s. R.', 'R. sr iK sb R.', 's. s. F. s. s.']) }
  ];

  const rnd = S => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return (S.rs >>> 8) / 16777216; };

  function create(setups, seed, map, rule) {
    const n = setups.length, W = n > 2 ? 84 : 64; // campo ad anello: i castelli partono tutti alla stessa distanza, da un lato e dall'altro
    if (!MAPS[map]) map = 0; if (!RULES[rule]) rule = 0;
    const S = { tick: 0, W, n, map, rule, len: rule === 5 ? 16 * TPS : TURN, st: setups.map(() => ({ d: 0, b: 0, k: '', s: 0, h: 0, r: 0, o: 0 })), now: null, who: -1, plat: [], gad: [], cliff: [], rs: (seed >>> 0) || 1, rs0: (seed >>> 0) || 1, ground: [], water: 0, forts: [], shots: [], queue: [], stuck: [], crates: [], ev: [], over: 0, ranks: null, tie: false, wind: 0, turn: { p: -1, ph: 'intro', t: 0, n: 0, free: 0, still: 0, dbl: 0, rage: 0, item: 0 } };
    for (let i = 0; i < 5; i++) rnd(S);
    // colline: somma di gobbe paraboliche, spianate sotto ogni castello
    const spots = setups.map((_, i) => n > 2 ? 14 + i * 28 : map === 1 ? 14.5 + i * 35 : 16 + i * 32), N = W / CELL + 1, h = new Array(N).fill(2.6), humps = [];
    for (let i = 0; i < (n > 2 ? 12 : 9); i++) humps.push([rnd(S) * W, 5 + rnd(S) * 6, rnd(S) * 3 - 1]);
    // tra un castello e l'altro: un colle da conquistare con due dossi dietro cui ripararsi, oppure uno stagno tra due colli
    const up = rnd(S) < .7, hill = 3.2 + rnd(S) * 1.4, far = 7.4 + rnd(S) * 1.6, side = 1.8 + rnd(S) * 1.2;
    for (let i = 0; i + 1 < n; i++) { const q = (spots[i] + spots[i + 1]) / 2; humps.push([q, up ? 10 : 5.5, up ? hill : -4.5], [q - far, 5.5, up ? side : side + 1], [q + far, 5.5, up ? side : side + 1]); }
    for (const x of [0, W]) humps.push([x, 9, side + .6]); // un dosso anche alle spalle, contro i colpi che fanno il giro largo
    for (let i = 0; i < N; i++) { const x = i * CELL; for (const [cx, w, a] of humps) { const d = (x - cx) / w; if (d > -1 && d < 1) { const q = 1 - d * d; h[i] += a * q * q; } } }
    const lv = spots.map(x => { let m = 0; for (let k = -14; k <= 14; k++) m += h[Math.round(x / CELL) + k]; return Math.max(1.4, Math.min(5, m / 29)); });
    for (let i = 0; i < N; i++) { const x = i * CELL; spots.forEach((c, j) => { const d = abs(x - c); if (d < 7) { const k = d < 4 ? 1 : (7 - d) / 3, s = k * k * (3 - 2 * k); h[i] = h[i] * (1 - s) + lv[j] * s; } }); h[i] = Math.max(-2, h[i]); }
    for (let i = 1; i < N; i++) h[i] = Math.min(h[i], h[i - 1] + CELL * 1.05); for (let i = N - 2; i >= 0; i--) h[i] = Math.min(h[i], h[i + 1] + CELL * 1.05); // niente pareti: le ruote salgono ovunque
    for (let j = 0; j < 4; j++) { const o = h.slice(); for (let i = 3; i < N - 3; i++) h[i] = (o[i - 3] + o[i - 2] + o[i - 1] + o[i] + o[i + 1] + o[i + 2] + o[i + 3]) / 7; } // cime e fondi tondi
    S.ground = h; if (map) build(S, spots, lv);
    S.g0 = S.ground.slice();
    setups.forEach((s, p) => {
      if (!check(s).ok) s = PRESETS[0].s; if (rule === 3 && crew(s).length > 3) s = trim(s);
      const mid = n > 2 && p === 1, f = { p, dir: p === n - 1 ? -1 : 1, x: spots[p], y: lv[p], vx: 0, vy: 0, c: 1, s: 0, air: false, mv: 0, dv: 0, ride: 0, hx: 0, hy: 0, fly: 0, up: 0, bag: [1, 1, 1], took: 0, fuel: 0, ice: 0, aim: null, grid: [], fall: [], shield: 0, lip: 0, tot: 0, deadTick: 0, dirty: false, hp: 0, max: 0, soft: 0, rage: rule === 4 ? 100 : 0 };
      let u = 1;
      for (const [w, t] of parse(s)) {
        if (w === '.') { f.grid.push(null); continue; } let o = null;
        if (t !== '.') { const hp = spec(t).hp * (mid && t === 'K' ? 1.5 : 1); o = { t, hp, max: hp, u: t === 'K' ? 0 : UNIT[t] ? u++ : -1, cd: 0, hit: 0, ice: 0 }; if (t === 'K') f.hp = f.max = hp; }
        f.grid.push({ t: w, hp: MAT[w].hp, max: MAT[w].hp, burn: 0, hit: 0, o });
      }
      for (const c of f.grid) if (c) f.tot += c.hp + (c.o ? c.o.hp : 0); S.forts.push(f);
    });
    S.first = floor(rnd(S) * n) % n;
    for (let p = 0; p + 1 < n; p++) drop(S, (spots[p] + spots[p + 1]) / 2); // una cassa in mezzo da subito: conviene andarci
    return S;
  }
  function drop(S, x) { // una cassa dal cielo, se lì sotto c'è un posto asciutto e libero
    const y = surf(S, x, 30).y; if (!(y > S.water + .4) || S.forts.some(f => !f.deadTick && abs(f.x - x) < 6) || S.crates.some(q => abs(q.x - x) < 5)) return false; S.crates.push({ x, y: y + 14, t: 'hrcoMWP'[floor(rnd(S) * 7)], land: false }); return true;
  }
  // ---- mappe a più livelli: tutte simmetriche, così nessuno parte avvantaggiato
  function build(S, spots, lv) {
    const h = S.ground, W = S.W, c = W / 2, m = S.map, tall = rnd(S) * .8, amp = .25 + rnd(S) * .35, wav = 2.2 + rnd(S) * 2;
    const flat = (y, a) => { for (let i = 0; i < h.length; i++) { const d = abs(i * CELL - c) / wav, q = d - 2 * floor(d / 2); h[i] = y + a * (1 - (q - 1) * (q - 1) * 2); } };
    const plat = (k, x, y, w) => S.plat.push({ k, x, y, v: 0, max: k === 'r' ? 260 : 85, hp: new Array(w).fill(k === 'r' ? 260 : 85) });
    const wall = (x, sd, lo, hi) => { for (let i = 0; i < h.length; i++) { const d = (i * CELL - x) * sd; if (d > -.5 && d < .5) h[i] = lo + (hi - lo) * (d + .5); } S.cliff.push({ x, s: sd }); };
    const level = (a, b, y) => { for (let i = 0; i < h.length; i++) if (i * CELL >= a && i * CELL <= b) h[i] = y; };
    const spring = (x, y, tx, ty) => S.gad.push({ k: 's', x, y, tx, ty }), port = (x, y, col) => S.gad.push({ k: 'w', x, y, col, o: 0, h: 0 });
    if (m === 1) { // canyon tra un castello e l'altro, con ponte di legno
      const hi = 6.6 + tall; flat(hi, 0); spots.forEach((_, p) => { lv[p] = hi; });
      // in due c'è una rupe in mezzo ai due burroni; in tre un burrone tra ogni coppia
      const gaps = S.n > 2 ? [0, 1].map(p => [(spots[p] + spots[p + 1]) / 2 + (p ? 1.5 : -1.5), 4.25, spots[p] + 1, spots[p + 1] - 1]) : [[c - 9.2, 4.7, spots[0] + 1, c], [c + 9.2, 4.7, c, spots[1] - 1]];
      for (const [q, half, l, r] of gaps) { const w = floor(half * 2) + 3; level(q - half, q + half, 1); wall(q - half, -1, 1, hi); wall(q + half, 1, 1, hi); plat('b', q - w / 2, hi + .06, w); spring(q - half + 3.4, 1, l, hi); spring(q + half - 3.4, 1, r, hi); }
    }
    if (m === 2) { // isole: le estreme più basse, quella centrale più alta
      flat(1.2, amp); const y0 = 6 + tall * .6, y1 = y0 + 3; spots.forEach((x, p) => { const mid = S.n > 2 && p === 1; lv[p] = mid ? y1 : y0; plat('r', x - 5.5, lv[p], 11); spring(x, 1, x, lv[p]); });
      if (S.n > 2) for (const sd of [-1, 1]) { plat('b', c + sd * 14 - 3.5, y0 + 1.5, 7); spring(c + sd * 14, 1, c + sd * 14, y0 + 1.5); } // una passerella a metà strada
      else { plat('r', c - 4.5, y1, 9); spring(c, 1, c, y1); for (const sd of [-1, 1]) plat('b', c + sd * 7.5 - 2, y0 + 1.5, 4); }
      const w = S.n > 2 ? 9 : 10; for (const x of [1, W - 1 - w]) plat('r', x, y0 - 2.2, w); // isolotti bassi alle spalle, per ripararsi
    }
    if (m === 3) { // due piani: ogni castello parte sul suo ascensore
      flat(1.6, amp * .6); const hi = 10 + tall * .3, lift = x => { S.gad.push({ k: 'l', x, y: 0, p: S.plat.length }); S.plat.push({ k: 'l', x: x - 3.5, y: 1.8, v: 0, hi, to: 0, max: 1e9, hp: new Array(7).fill(1e9) }); }; spots.forEach((x, p) => { lv[p] = 1.6; lift(x); });
      for (let p = 0; p + 1 < S.n; p++) { const q = (spots[p] + spots[p + 1]) / 2, w = floor(q - spots[p] - 7); lift(q); plat('b', spots[p] + 3.5, hi, w); plat('b', q + 3.5, hi, w); } // un ascensore in più a metà, da contendersi
    }
    if (m === 4) { // altopiano al centro: ci si sale saltando, con la molla o dai portali
      const hi = 5.1, half = S.n > 2 ? 10 : 8.5; flat(1.8, amp * .5); level(c - half, c + half, hi); wall(c - half, 1, 1.8, hi); wall(c + half, -1, 1.8, hi); spots.forEach((x, p) => { lv[p] = S.n > 2 && p === 1 ? hi : 1.8; });
      if (S.n < 3) plat('b', c - 4.5, hi + 5.4, 9);
      port(5, 2, 0); port(c - half + 3, hi, 0); port(W - 5, 2, 1); port(c + half - 3, hi, 1); S.gad.forEach((g, i) => { g.o = i ^ 1; }); // le molle vengono dopo, così i portali restano a coppie
      if (S.n < 3) spring(c, hi, c, hi + 5.4); else for (const sd of [-1, 1]) spring(c + sd * (half + 3.8), 1.8, c + sd * (half - 3.4), hi);
    }
    spots.forEach((x, p) => { if (m !== 2) for (let i = 0; i < h.length; i++) { const d = abs(i * CELL - x); if (d < 3.6) h[i] = lv[p]; } });
    for (const g of S.gad) if (g.k !== 'l') g.y = surf(S, g.x, g.y + .6).y;
  }
  // Il punto d'appoggio più alto sotto (o appena sopra) l'altezza y: p = 0 terreno, altrimenti piattaforma p-1
  function surf(S, x, y) {
    let b = H(S, x), p = 0; for (let i = 0; i < S.plat.length; i++) { const P = S.plat[i], k = floor(x - P.x); if (k >= 0 && k < P.hp.length && P.hp[k] > 0 && P.y <= y + .9 && P.y > b) { b = P.y; p = i + 1; } } return { y: b, p };
  }
  // Asse colpita da un tiro nel punto dato
  function plank(S, x, y) { for (const P of S.plat) if (y <= P.y && y > P.y - THICK[P.k]) { const k = floor(x - P.x); if (k >= 0 && k < P.hp.length && P.hp[k] > 0) return { P, k }; } return null; }
  function crack(S, P, k, n) { if (P.k === 'l' || !(P.hp[k] > 0)) return; P.hp[k] -= n; if (P.hp[k] <= 0) S.ev.push({ e: 'plank', x: P.x + k + .5, y: P.y, k: P.k }); }
  const inBox = (f, x, y) => { const l = local(f, x, y); return abs(l.lx) < HALF + .1 && l.ly > -.2 && l.ly < BASE + ROWS * Z + .2; };
  const gate = (S, x, y) => { for (const g of S.gad) if (g.k === 'w') { const a = (x - g.x) / 1.1, b = (y - g.y - 2.4) / 2.2; if (a * a + b * b < 1) return g; } return null; };
  // Pareti di roccia: si scalano solo con molle, salti, portali o voli, finché i crateri non le spianano
  const cliffUp = (S, w) => H(S, w.x + w.s * 1.2) - H(S, w.x - w.s * 1.2) > 2.2;
  const cliffTop = (S, w) => H(S, w.x + w.s * 1.2);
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
  const anger = (S, f, n) => { const by = S.forts[S.turn.p]; const x = S.rule === 4 ? 2 : 1; f.rage = Math.min(100, f.rage + n * .08 * x); if (by && by !== f) by.rage = Math.min(100, by.rage + n * .05 * x); };
  // numeri della partita: danni in percentuale del castello colpito
  function tally(S, f, n) { const p = S.who >= 0 ? S.who : S.turn.p, q = S.st[p]; if (!q || p === f.p || !(n > 0)) return; const d = n / f.tot * 100, w = S.now; q.d += d; if (w && w.p === p) { if (!w.d) q.h++; w.d += d; if (w.d > q.b) { q.b = w.d; q.k = w.k; } } }
  const credit = (S, f, k) => { const p = S.who >= 0 ? S.who : S.turn.p; if (S.st[p] && p !== f.p) S.st[p][k]++; };
  // danno a chi abita la stanza
  function harm(S, f, k, amt) {
    const c = f.grid[k], o = c && c.o; if (!o || !(amt > 0)) return 0;
    if (o.t === 'K') { const left = Math.max(0, o.max * CAP - f.took); if (amt > left) { if (left > 0) S.ev.push({ e: 'cap', p: f.p, ...pos(f, k) }); amt = left; } f.took += amt; }
    const real = Math.min(o.hp, amt); if (!real) return 0; o.hp -= amt; o.hit = 6;
    if (o.t === 'K') { f.hp = o.hp; if (amt > 3) S.ev.push({ e: 'core', p: f.p, d: amt / o.max * 100, ...pos(f, k) }); }
    if (o.hp <= 0) { credit(S, f, 'o'); c.o = null; S.ev.push({ e: 'break', p: f.p, t: o.t, ...pos(f, k) }); if (o.t === 'K') f.hp = 0; } else if (amt > 8 && o.t !== 'K') S.ev.push({ e: 'ouch', p: f.p, u: o.u, ...pos(f, k) });
    return real;
  }
  // Prima cede il muro, poi chi è dentro. thru = parte del colpo che passa dalla finestra
  function hurt(S, f, k, amt, thru = .2) {
    const c = f.grid[k]; if (!c || S.over || !(amt > 0)) return 0;
    const wall = Math.min(c.hp, amt); let real = wall; c.hp -= wall; c.hit = 6; if (c.t === 'R') f.rage = Math.min(100, f.rage + wall * .16);
    real += harm(S, f, k, wall ? wall * thru + (amt - wall) * .6 : amt); anger(S, f, real); tally(S, f, real); if (c.hp <= 0) breach(S, f, k, wall > 0); return real;
  }
  // Muro sfondato: chi è dentro scappa in una stanza libera accanto; se è in trappola resta a reggere il soffitto
  function breach(S, f, k, fresh) {
    const c = f.grid[k], x = k % COLS, y = floor(k / COLS); if (fresh) credit(S, f, 'r'); if (fresh) S.ev.push({ e: 'break', p: f.p, t: c.t, ...pos(f, k) });
    if (c.o && UNIT[c.o.t]) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = x + dx, ny = y + dy, g = nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS ? f.grid[ny * COLS + nx] : null;
      if (g && g.hp > 0 && !g.o) { g.o = c.o; c.o = null; S.ev.push({ e: 'flee', p: f.p, u: g.o.u, dx: -dx, dy: -dy, ...pos(f, ny * COLS + nx) }); break; }
    }
    if (!c.o) { f.grid[k] = null; f.dirty = true; } else if (fresh) S.ev.push({ e: 'trap', p: f.p, t: c.o.t, ...pos(f, k) });
  }
  const dent = (c, n) => { if (c.hp > 0) { c.hp = Math.max(1, c.hp - n); c.hit = 6; } }; // ammacca, non distrugge mai
  function crater(S, x, y, r, few) { // conca larga e bassa: mai più di DIG sotto il terreno di partenza
    const deep = Math.min(.7, r * .42) * (few ? .5 : 1) * Math.max(.3, Math.min(1, 1 - (y - H(S, x)) / (r * 1.5))), w = r * 1.15, a = Math.max(0, Math.ceil((x - w) / CELL)), b = Math.min(S.ground.length - 1, floor((x + w) / CELL));
    for (let i = a; i <= b; i++) { const d = (i * CELL - x) / w; S.ground[i] = Math.min(S.ground[i], Math.max(S.g0[i] - DIG, S.ground[i] - deep * (1 - d * d))); }
  }
  // Il campo è chiuso ad anello: ciò che esce da un lato rientra dall'altro
  function around(S, s) { if (s.x >= 0 && s.x <= S.W) return false; const x = s.x; s.x += x < 0 ? S.W : -S.W; s.wr = (s.wr || 0) + 1; S.ev.push({ e: 'wrap', x: x < 0 ? 0 : S.W, x2: x < 0 ? S.W : 0, y: s.y, k: s.k }); return true; }
  const origin = (S, sh, x) => sh.wr ? x - (sh.vx < 0 ? -9 : 9) : S.forts[sh.o].x; // da che parte arriva la spinta
  const lead = f => { let n = 0; for (const c of f.grid) if (c && c.t === 'Z') n++; return n; }; // stanze di piombo: il castello pesa
  function shove(S, f, from, push, up) { push *= Math.max(.4, 1 - lead(f) * .1); f.vx += (f.x >= from ? 1 : -1) * push * (f.ice ? 1.5 : 1); if (up) { f.vy = Math.max(f.vy, up); f.air = true; } }
  function blast(S, sh, x, y, direct, df) {
    const sp = spec(sh.k), pw = sh.pw || 1, r = sp.r * (pw > 1.3 ? 1.25 : 1), dmg = sp.dmg * pw, from = origin(S, sh, x); let sum = 0; S.who = sh.o;
    S.ev.push({ e: 'boom', x, y, r: Math.max(r, .8), k: sh.k });
    if (r && y - H(S, x) < r) crater(S, x, y, r * (sh.k === 'm' || sh.k === 'h' ? .95 : .7), 'ugpyq'.includes(sh.k));
    for (const P of S.plat) if (P.k !== 'l') for (let k = 0; k < P.hp.length; k++) {
      if (!(P.hp[k] > 0)) continue; const th = THICK[P.k] / 2, dx = Math.max(0, abs(P.x + k + .5 - x) - .5), dy = Math.max(0, abs(P.y - th - y) - th), d = sqrt(dx * dx + dy * dy), R = Math.max(r, .6); if (d < R) crack(S, P, k, Math.max(25, dmg) * (1 - .6 * d / R));
    }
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
    S.who = -1; if (sh.k === 'C' && sum) heal(S, S.forts[sh.o], Math.min(45, sum * .25));
  }
  function heal(S, f, n) { const it = find(f, 0), c = it && it.c; if (!c || f.deadTick) return; n = Math.min(n, c.max - c.hp); if (n <= 0) return; c.hp = Math.min(c.max, c.hp + n); f.hp = c.hp; S.ev.push({ e: 'cure', p: f.p, d: n / c.max * 100, x: f.x, y: f.y + 5 }); }
  function gift(S, f, q) {
    if (!f || f.deadTick) return; S.ev.push({ e: 'gift', p: f.p, t: q.t, x: q.x, y: q.y });
    const it = ITEM.findIndex(i => i.k === q.t); if (it >= 0) f.bag[it]++; if (q.t === 'h') heal(S, f, 70); if (q.t === 'r') f.rage = 100; if (q.t === 'o') f.shield = Math.max(f.shield, 150); if (q.t === 'c') for (const c of f.grid) if (c && c.o) { c.o.cd = 0; c.o.ice = 0; }
  }
  function crates(S) {
    S.crates = S.crates.filter(q => {
      const g = surf(S, q.x, q.y - .8).y; q.y = Math.max(g, q.y - 4.5 * DT); q.land = q.y <= g; if (g < S.water - .3 && q.land) return false;
      for (const f of S.forts) if (!f.deadTick && abs(f.x - q.x) < 4 && q.y < f.y + 5 && q.y > f.y - 3) { gift(S, f, q); return false; } return true;
    });
  }
  function beam(S, sh) { // raggio dritto, fino a 3 stanze, passa anche dentro
    const l = sqrt(sh.vx * sh.vx + sh.vy * sh.vy), dx = sh.vx / l * .12, dy = sh.vy / l * .12, seen = []; let x = sh.x, y = sh.y, left = 3, on = true, x0 = x, y0 = y, wr = 0;
    for (let i = 0; i < 640 && on; i++) {
      x += dx; y += dy; if (y > 40) break; if (x < 0 || x > S.W) { S.ev.push({ e: 'beam', p: sh.p, x: x0, y: y0, x2: x, y2: y }); if (++wr > 2) return; x += x < 0 ? S.W : -S.W; x0 = x; y0 = y; } if (y <= H(S, x)) { crater(S, x, y, .8); break; }
      const w = inBox(S.forts[sh.p], x, y) ? null : plank(S, x, y); if (w) { crack(S, w.P, w.k, spec('l').dmg * sh.pw); S.ev.push({ e: 'drill', x, y }); break; }
      for (const f of S.forts) {
        if (f.p === sh.p || f.deadTick) continue; const q = local(f, x, y);
        if (f.shield > 0 && q.lx * q.lx + (q.ly - 3) * (q.ly - 3) < 30) { f.shield -= 110; S.ev.push({ e: 'block', x, y }); if (f.shield <= 0) S.ev.push({ e: 'pop', x: f.x, y: f.y + 3 }); on = false; break; }
        const k = hitCell(f, x, y), id = f.p * 100 + k; if (k === -2) { on = false; break; } if (k < 0 || seen.includes(id)) continue;
        seen.push(id); S.ev.push({ e: 'dmg', p: f.p, d: hurt(S, f, k, spec('l').dmg * sh.pw, .5), x, y }, { e: 'drill', x, y }); if (!--left) { shove(S, f, f.x - dx, 2, 0); on = false; break; }
      }
    }
    S.ev.push({ e: 'beam', p: sh.p, x: x0, y: y0, x2: x, y2: y });
  }
  function bolt(S, sh, x) {
    // cade dal cielo: prende solo il castello più in alto
    const hit = S.forts.filter(f => f.p !== sh.p && !f.deadTick && abs(x - f.x) <= HALF + 1).sort((a, b) => b.y - a.y || a.p - b.p)[0]; S.ev.push({ e: 'bolt', x, y: hit ? hit.y : surf(S, x, 30).y });
    if (hit) { const f = hit;
      const gx = floor((local(f, x, f.y + 4).lx + HALF) / Z); let got = 0;
      for (let i = -1; i <= 1; i++) { let left = i ? 1 : 2; const g = gx + i; if (g < 0 || g >= COLS) continue; for (let gy = ROWS - 1; gy >= 0 && left; gy--) { const c = f.grid[gy * COLS + g]; if (c) { if (c.t !== 'i') left--; got += hurt(S, f, gy * COLS + g, (i ? 85 : spec('x').dmg) * (sh.pw || 1), .4); } } }
      if (got) S.ev.push({ e: 'dmg', p: f.p, d: got, x, y: f.y + 8 });
    }
  }

  // ---- azioni
  // 1 = ci sei sopra, 2 = ascensore da chiamare al tuo piano, 0 = troppo lontano
  function near(S, f, g) {
    if (!g || f.air || f.fly) return 0; if (g.k !== 'l') return abs(f.x - g.x) < 2.6 && abs(f.y - g.y) < 1.2 ? 1 : 0;
    const P = S.plat[g.p], d = abs(f.x - g.x); return d < 2.4 && abs(f.y - P.y) < .8 ? 1 : d < 9.5 && abs(P.y - f.y) > 2 && abs(P.y - (P.to ? P.hi : H(S, g.x))) < .5 ? 2 : 0;
  }
  function reach(S, f) { let b = -1, m = 99; S.gad.forEach((g, i) => { const n = near(S, f, g), d = abs(g.x - f.x) + (n === 2 ? 20 : 0); if (n && d < m) { m = d; b = i; } }); return b; } // il congegno a portata più vicino
  function hop(S, f, tx, ty) { // balzo calcolato per atterrare nel punto dato
    const h = Math.max(0, ty - f.y) + 2.6; f.vy = G * sqrt(2 * h / G); f.vx = 0; f.air = true; f.soft = 1; f.hx = tx; f.hy = ty; // prima su dritto, poi di lato: così non sbatte sulla parete
  }
  function spot(S, f, x, y) { // arrivo del teletrasporto, o null
    if (!(x >= 4 && x <= S.W - 4 && abs(x - f.x) <= WARP)) return null; const q = surf(S, x, y); return S.forts.some(o => o !== f && !o.deadTick && abs(o.x - x) < 7.6 && abs(o.y - q.y) < 6) ? null : { x, y: q.y };
  }
  function act(S, p, u, a, b) {
    const f = S.forts[p], T = S.turn; if (!f || S.over || T.p !== p) return;
    if (u === 12) { if (T.ph === 'shot') for (const s of S.shots) if (s.o === p && !s.tap && s.age > 3 && TAP[s.k] && !s.m) { s.tap = 1; S.ev.push({ e: 'tap', x: s.x, y: s.y, k: s.k }); if (s.k === 't') { s.vx *= 1.5; s.vy *= 1.5; s.pow *= 1.25; } if (s.k === 'm') { s.vx = 0; s.vy = -20; } if (s.k === 'p') s.vy = 9; } return; }
    if (T.ph !== 'play') return;
    if (u === 15) { // ascensore, molla, portale
      const g = S.gad[a], w = near(S, f, g); if (!w) return; f.mv = 0;
      if (g.k === 'l') { const P = S.plat[g.p]; P.to = w === 2 ? (f.y > (P.hi + H(S, g.x)) / 2 ? 1 : 0) : P.to ? 0 : 1; S.ev.push({ e: 'lift', x: g.x, y: P.y }); return; }
      if (g.k === 's') { hop(S, f, g.tx, g.ty); S.ev.push({ e: 'spring', i: a, x: g.x, y: g.y, p }); return; }
      const o = S.gad[g.o], x = f.x, y = f.y; for (const q of S.forts) if (q !== f && !q.deadTick && abs(q.x - o.x) < 7.4 && abs(q.y - o.y) < 6) { q.x = x; q.y = y + .1; q.vx = 0; S.ev.push({ e: 'warp', x, y, col: g.col, p: q.p, swap: 1 }); break; }
      f.x = o.x; f.y = o.y + .1; f.vx = 0; S.ev.push({ e: 'warp', x, y, col: g.col, p }, { e: 'warp', x: f.x, y: f.y, col: g.col, p }); return;
    }
    if (u === 16) { if (f.air || f.fly || f.ice || f.fuel < JUMP) return; const d = a > 0 ? 1 : a < 0 ? -1 : 0; f.fuel -= JUMP; f.vy = 9.2; f.vx = d * 6.4; f.air = true; f.soft = 1; S.ev.push({ e: 'jump', x: f.x, y: f.y, p, small: 1 }); return; }
    if (u === 17) { f.up = a > 0 ? 1 : 0; return; }
    if (u === 18) { // un oggetto da viaggio a turno, senza consumare il tiro
      if (T.item || !ITEM[a] || !(f.bag[a] > 0)) return;
      if (a === 0) { f.fly = FLY; f.vy = 3.5; f.air = true; f.up = 0; S.ev.push({ e: 'fly', x: f.x, y: f.y, p }); }
      if (a === 1) { const t = spot(S, f, floor(b / 10000) / 100, b % 10000 / 100); if (!t) return; S.ev.push({ e: 'warp', x: f.x, y: f.y, col: 2, p }, { e: 'warp', x: t.x, y: t.y, col: 2, p }); f.x = t.x; f.y = t.y; f.vx = f.vy = 0; f.air = false; f.fly = 0; f.mv = 0; }
      if (a === 2) { if (f.air || S.plat.length > 15) return; const w = 9, x = b < 0 ? f.x - 2.3 - w : f.x + 2.3; S.plat.push({ k: 'b', x, y: f.y + .05, v: 0, max: 90, hp: new Array(w).fill(90) }); S.ev.push({ e: 'bridge', x: x + w / 2, y: f.y, p }); }
      f.bag[a]--; T.item = 1; return;
    }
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
    it.c.cd = sp.cd; f.mv = 0; f.up = 0;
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
    const k = it.c.t, room = it.k >= 0 && f.grid[it.k], pw = (T.rage ? 1.6 : 1) * (room && room.t === 'Q' && room.hp > 0 ? 1.25 : 1); if (T.rage) f.rage = 0;
    for (let d = 0; d <= T.dbl; d++) {
      const put = (w, o) => S.queue.push({ w: w + d * 24, u, s: { k, p, o: p, x: it.x, y: it.y, vx, vy, age: 0, pw, pow: sp.dmg * pw, n: k === 'p' || k === 't' ? 3 : 0, last: -1, m: 0, ...o } });
      if (k === 'u') for (let i = 0; i < 7; i++) { const e = 1 + (rnd(S) - .5) * .09, g = (rnd(S) - .5) * .07; put(i * 4, { vx: vx * e - vy * g, vy: vy * e + vx * g }); }
      else if (k === 'q') for (let i = -2; i <= 2; i++) put(14 + (i + 2) * 5, { x: vx + i * 1.5, y: Math.max(24, H(S, Math.max(0, Math.min(S.W, vx + i * 1.5))) + 20), vx: 0, vy: -4, m: 'egg' });
      else put(0, {});
    }
    f.vx -= (vx > 0 ? 1 : -1) * (it.c.t === 'm' ? 3 : 1);
    S.st[p].s++; S.now = { p, k, d: 0 }; S.ev.push({ e: 'fire', x: it.x, y: it.y, k: it.c.t, p, u, pw }); T.ph = 'shot'; T.t = 0; T.still = 0;
  }

  function moveShot(S, s) { // true = finito
    s.age++; if (s.age > 330) return true;
    if (s.m === 'dig') {
      s.x += s.vx * DT; s.y = H(S, s.x) - .7; if (s.age % 3 === 0) S.ev.push({ e: 'dig', x: s.x, y: s.y + .7 });
      const f = S.forts.find(f => f.p !== s.p && !f.deadTick && abs(f.x - s.x) < 1.2 && f.y - s.y < 3.5);
      if (f || --s.n <= 0) { blast(S, s, s.x, f ? f.y + .6 : H(S, s.x), -2, f || null); return true; }
      around(S, s); return false;
    }
    if (s.m === 'roll') {
      const a = surf(S, s.x, s.y - .35), g = a.y; if (!a.p) s.vx -= (H(S, s.x + .4) - H(S, s.x - .4)) / .8 * 13 * DT; s.vx *= .992; s.x += s.vx * DT; const b = surf(S, s.x, s.y - .35).y + .35; if (s.y - b > 1) { s.m = 0; s.vy = 0; return false; } s.y = b; if (s.age % 4 === 0) S.ev.push({ e: 'dig', x: s.x, y: g });
      if (around(S, s)) s.y = surf(S, s.x, s.y + 1).y + .35; if (s.y < S.water) { S.ev.push({ e: 'splash', x: s.x, y: S.water }); return true; }
      const f = S.forts.find(f => f.p !== s.p && !f.deadTick && abs(f.x - s.x) < 3.9 && abs(f.y - s.y) < 2.5); if (f || --s.n <= 0 || abs(s.vx) < .5) { blast(S, s, s.x, s.y + (f ? .7 : 0), -2, f || null); return true; } return false;
    }
    if (s.k === 'x' && s.tap) { bolt(S, s, s.x); return true; }
    if (s.k === 'B' && !s.m && (s.tap || s.vy < -3)) { s.m = 'ret'; s.n = s.vx > 0 ? 1 : -1; S.ev.push({ e: 'split', x: s.x, y: s.y, k: 'B' }); }
    if (s.m === 'ret') { s.vx = s.n > 0 ? Math.max(-19, s.vx - 42 * DT) : Math.min(19, s.vx + 42 * DT); s.vy += G * .55 * DT; }
    if (s.k === 'g' && !s.m && ((s.vy < 1 && s.age > 8) || s.tap)) { for (let i = -2; i <= 2; i++) S.shots.push({ ...s, m: 1, vx: s.vx + i * .9, vy: s.vy + (i % 2 ? 1 : 0), age: 0 }); S.ev.push({ e: 'split', x: s.x, y: s.y, k: 'g' }); return true; }
    if (s.k === 'y' && !s.m && (s.age > 24 || s.tap)) { for (let i = -2; i <= 2; i++) S.shots.push({ ...s, m: 'bee', n: i, vx: s.vx * .7 + i, vy: s.vy * .5 - i, age: 0 }); S.ev.push({ e: 'split', x: s.x, y: s.y, k: 'y' }); return true; }
    if (s.m === 'bee') {
      let best = null; for (const f of S.forts) if (f.p !== s.p && !f.deadTick && (!best || abs(f.x - s.x) < abs(best.x - s.x))) best = f;
      if (best) { const t = world(best, s.n * 1.3, 4); let dx = t.x - s.x; if (abs(dx) > S.W / 2) dx -= dx > 0 ? S.W : -S.W; const dy = t.y - s.y, d = sqrt(dx * dx + dy * dy) + .01; s.vx += dx / d * 1.6; s.vy += dy / d * 1.6 + G * DT; const v = sqrt(s.vx * s.vx + s.vy * s.vy); if (v > 13) { s.vx *= 13 / v; s.vy *= 13 / v; } }
      if (s.age > 200) return true;
    }
    const h = DT / 5;
    for (let i = 0; i < 5; i++) {
      const px = s.x, py = s.y;
      s.vy -= G * h; if (s.m !== 'egg') s.vx += S.wind * h; s.x += s.vx * h; s.y += s.vy * h;
      if (around(S, s)) { if (s.wr > 2) return true; continue; }
      if (s.y < S.water && H(S, s.x) < S.water) { S.ev.push({ e: 'splash', x: s.x, y: S.water }); return true; }
      if (s.y <= H(S, s.x)) {
        if (s.k === 't') { S.ev.push({ e: 'thud', x: s.x, y: s.y, v: 3 }); crater(S, s.x, s.y, .7); return true; }
        if (s.k === 'x') { bolt(S, s, s.x); return true; }
        if (s.k === 'A') { S.stuck.push({ f: -1, gx: 0, gy: 0, x: s.x, y: s.y, o: s.o, pw: s.pw, due: S.turn.n + 1 }); S.ev.push({ e: 'stick', x: s.x, y: s.y }); return true; }
        if (s.k === 'v') { s.m = 'roll'; s.vx = (s.vx > 0 ? 1 : -1) * Math.max(8, abs(s.vx) * .8); s.n = 120; return false; }
        if (s.k === 'h') { s.m = 'dig'; s.vx = s.vx > 0 ? 9 : -9; s.n = 34; return false; }
        blast(S, s, s.x, s.y, -1, null);
        if (s.n > 0 && s.k === 'p') { s.n--; s.vy = abs(s.vy) * .65; s.vx *= .85; s.x = px; s.y = Math.max(py, H(S, px)) + .1; continue; }
        return true;
      }
      if ((S.plat.length || S.gad.length) && !(s.p >= 0 && !S.forts[s.p].deadTick && inBox(S.forts[s.p], s.x, s.y))) {
        const w = s.k === 'h' || s.m === 'bee' ? null : plank(S, s.x, s.y), g = s.age > (s.wp || 0) ? gate(S, s.x, s.y) : null;
        if (g) { const o = S.gad[g.o]; S.ev.push({ e: 'gate', x: s.x, y: s.y, x2: s.x + o.x - g.x, y2: s.y + o.y - g.y, col: g.col }); s.x += o.x - g.x; s.y += o.y - g.y; s.wp = s.age + 14; continue; }
        if (w) {
          const up = py > w.P.y - .02, key = 1000 + S.plat.indexOf(w.P) * 100 + w.k;
          if (s.k === 't') { if (s.last === key) continue; s.last = key; crack(S, w.P, w.k, s.pow); S.ev.push({ e: 'drill', x: s.x, y: s.y }); if (w.P.k === 'l' || --s.n <= 0) return true; continue; }
          if (s.k === 'x') { bolt(S, s, s.x); return true; }
          if (s.k === 'A') { S.stuck.push({ f: -1, gx: 0, gy: 0, x: s.x, y: up ? w.P.y : s.y, o: s.o, pw: s.pw, due: S.turn.n + 1 }); S.ev.push({ e: 'stick', x: s.x, y: s.y }); return true; }
          if (s.k === 'v' && up) { s.m = 'roll'; s.y = w.P.y + .35; s.vx = (s.vx > 0 ? 1 : -1) * Math.max(8, abs(s.vx) * .8); s.n = 120; return false; }
          blast(S, s, s.x, up ? w.P.y : s.y, -1, null);
          if (s.n > 0 && s.k === 'p') { s.n--; s.vy = abs(s.vy) * (up ? .65 : -.65); s.vx *= .85; s.x = px; s.y = up ? w.P.y + .1 : py; continue; }
          return true;
        }
      }
      for (const f of S.forts) {
        if (f.p === s.p || f.deadTick) continue;
        const l = local(f, s.x, s.y);
        if (f.shield > 0 && l.lx * l.lx + (l.ly - 3) * (l.ly - 3) < 30) { f.shield -= s.k === 't' ? 100 : s.m && s.k !== 'h' ? 45 : spec(s.k).dmg || 50; S.ev.push({ e: 'block', x: s.x, y: s.y }); if (f.shield <= 0) S.ev.push({ e: 'pop', x: f.x, y: f.y + 3 }); return true; }
        const k = hitCell(f, s.x, s.y); if (k === -1) continue;
        if (k >= 0 && f.grid[k].t === 'e' && f.grid[k].hp > 0 && !f.grid[k].flat && s.k !== 't' && s.m !== 'back' && s.m !== 'bee') {
          f.grid[k].flat = 1; hurt(S, f, k, 45); S.ev.push({ e: 'boing', x: s.x, y: s.y }); s.pw = (s.pw || 1) * .6; s.p = f.p; s.o = f.p; s.m = s.k === 'g' ? 1 : 'back'; s.vx *= -.9; s.vy = abs(s.vy) * .4 + 5; s.x = px; s.y = py; s.age = 0; break;
        }
        if (s.k === 'x') { bolt(S, s, s.x); return true; }
        if (s.k === 'A') { S.stuck.push({ f: f.p, gx: l.lx, gy: l.ly, x: s.x, y: s.y, o: s.o, pw: s.pw, due: S.turn.n + 1 }); S.ev.push({ e: 'stick', x: s.x, y: s.y }); return true; }
        if (s.k === 't') {
          if (k < 0) return true;
          if (k === s.last) continue; s.last = k; const got = hurt(S, f, k, s.pow, .45); s.pow *= .8; s.vx *= .92; s.vy *= .92; S.ev.push({ e: 'drill', x: s.x, y: s.y }, { e: 'dmg', p: f.p, d: got, x: s.x, y: s.y }); if (--s.n <= 0) { shove(S, f, origin(S, s, s.x), 1.5, 0); return true; }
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
  function wheel(S, f, d, sc) { // appoggio di una ruota: chi sporge nel vuoto o tocca una parete si regge sul centro
    const x = f.x + d, q = surf(S, x, f.y); if (sc.p || q.p || S.cliff.some(w => (w.x - f.x) * (w.x - x) < 0 && cliffUp(S, w))) { if (q.y > sc.y + 2) q.y = sc.y; else if (q.y < sc.y - 1.2) q.y = sc.y - 1.2; } return q;
  }
  function roll(S, f) { // ruote, scivolate, salti
    let drive = false; f.dv = 0; f.ride = 0; // finché si tiene premuto il motore resta acceso: in salita rallenta, non si spegne
    const play = S.turn.p === f.p && S.turn.ph === 'play'; if (f.fly > 0) {
      if (--f.fly <= 0) f.soft = 1; const up = play && f.up; f.vy += ((up ? 4.4 : play ? -1.8 : -4) - f.vy) * .12; f.vx += ((play ? f.mv * 5.6 : 0) - f.vx) * .12; if (f.y > 14 && f.vy > 0) f.vy = 0;
    }
    else if (f.fuel <= 0) f.mv = 0;
    if (!f.mv) f.lip = 0;
    if (f.mv && !f.air && !f.fly) {
      const up = (H(S, f.x + f.mv * 3.2) - H(S, f.x)) / 3.2, go = 4.6 * (surf(S, f.x, f.y).p ? 1 : Math.max(.4, Math.min(1, 1.25 - up * .7))) * DT, nx = f.x + f.mv * go;
      const wall = S.cliff.find(w => w.s === f.mv && (w.x - f.x) * f.mv > 0 && (w.x - nx) * f.mv < 3.35 && f.y < cliffTop(S, w) - .9 && cliffUp(S, w)); if (wall && f.fuel >= JUMP && !f.ice && cliffTop(S, wall) - f.y < 4) { f.fuel -= JUMP; hop(S, f, wall.x + wall.s * 3, cliffTop(S, wall)); S.ev.push({ e: 'jump', x: f.x, y: f.y, p: f.p, small: 1 }); } // sui gradini bassi sale da solo
      else if (wall && f.wall !== S.turn.n) { f.wall = S.turn.n; S.ev.push({ e: 'wall', x: f.x + f.mv * 3, y: f.y + 2, p: f.p, low: cliffTop(S, wall) - f.y < 4 }); }
      const deep = x => { const q = surf(S, x, f.y).y; return f.y - q > 2.5 || q < S.water - .1 && f.y > S.water + .5; }, lip = !wall && nx + f.mv * .9 > 4 && nx + f.mv * .9 < S.W - 4 && deep(nx + f.mv * .9) && deep(nx + f.mv * 2.7);
      if (!lip) f.lip = 0; else if (f.lip < 24 && f.lip++ === 0) S.ev.push({ e: 'lip', x: f.x + f.mv * 3, y: f.y + 1.5, p: f.p });
      if (!wall && !(lip && f.lip < 24) && nx > 4 && nx < S.W - 4 && !S.forts.some(o => o !== f && !o.deadTick && abs(o.y - f.y) < 6 && abs(o.x - nx) < 7.6 && abs(o.x - nx) < abs(o.x - f.x))) { f.x = nx; f.dv = f.mv * go / DT; f.fuel -= go; f.turn = (f.turn || 0) + f.mv * go; drive = true; }
    }
    if (f.hx) { if (!f.air) f.hx = 0; else if (f.y > f.hy || f.vy <= 0) { f.vx = (f.hx - f.x) / Math.max(.3, (f.vy + sqrt(Math.max(0, f.vy * f.vy + 2 * G * (f.y - f.hy)))) / G); f.hx = 0; } }
    f.x += f.vx * DT; f.turn = (f.turn || 0) + f.vx * DT;
    if (f.x < 4 || f.x > S.W - 4) { f.x = f.x < 4 ? 4 : S.W - 4; if (abs(f.vx) > 4 && !f.fly) jolt(S, f, abs(f.vx) * 4); f.vx *= -.4; }
    for (const w of S.cliff) { const d = (w.x - f.x) * w.s; if (d > -.4 && d < 3.3 && f.y < cliffTop(S, w) - .9 && cliffUp(S, w)) { f.x -= w.s * Math.min(.25, 3.3 - d); if (f.vx * w.s > 4 && !f.air) jolt(S, f, abs(f.vx) * 3); if (f.vx * w.s > 0) f.vx = 0; } }
    for (const o of S.forts) if (o !== f && !o.deadTick && abs(o.x - f.x) < 7.4 && abs(o.y - f.y) < 6) {
      const d = f.x < o.x || (f.x === o.x && f.p < o.p) ? -1 : 1, rel = abs(f.vx - o.vx), m = (7.4 - abs(o.x - f.x)) / 2; f.x += d * m; o.x -= d * m;
      if (rel > 2) { jolt(S, f, rel * 4); jolt(S, o, rel * 4); const v = f.vx; f.vx = o.vx * .8; o.vx = v * .8; }
    }
    const sc = surf(S, f.x, f.y), a = wheel(S, f, -2.6, sc), b = wheel(S, f, 2.6, sc), two = a.p && a.p === b.p && S.plat[a.p - 1].y >= sc.y, hl = a.y, hr = b.y; // due ruote sulla stessa piattaforma reggono anche sopra un buco
    let base = Math.max((hl + hr) / 2, sc.y - (sc.p ? 0 : .5)), slope = Math.max(-.7, Math.min(.7, (hr - hl) / 5.2)); if (two) { base = S.plat[a.p - 1].y; slope = 0; }
    const on = S.plat[(two ? a.p : sc.p) - 1]; if (on && !f.air && abs(f.y - on.y) < .6) f.ride = on.v;
    if (f.fly > 0) {
      f.air = true; f.y += f.vy * DT; if (f.y <= base && f.vy <= 0) { f.y = base; f.vy = 0; if (!play) f.fly = 0; } if (!f.fly) f.air = false; f.s += (f.vx * -.02 - f.s) * .15; f.c = sqrt(1 - f.s * f.s); return;
    }
    if (f.vy <= 0 && !f.air && f.y > base && f.y < base + .5) f.y = base; // ruote a terra anche in discesa
    if (f.y > base + .03 || f.vy > 0) { if (!f.air && drive && f.y - base < 4) f.soft = 1; f.air = true; f.vy -= G * DT; f.y += f.vy * DT; }
    if (f.y <= base + .03 && f.vy <= 0) {
      if (f.air && f.vy < -5.5 && !f.soft) jolt(S, f, (-f.vy - 4) * 9); else if (f.air && f.vy < -2) S.ev.push({ e: 'thud', x: f.x, y: base, v: 4 });
      f.air = false; f.soft = 0; f.vy = 0; f.y += (base - f.y) * .6; if (abs(base - f.y) < .02) f.y = base;
      f.vx *= f.ice ? .955 : .89; if (!drive && abs(slope) > (f.ice ? .4 : .62)) f.vx -= (slope > 0 ? 1 : -1) * (abs(slope) - .35) * 14 * DT; if (abs(f.vx) < .12) f.vx = 0;
    }
    const ts = f.air ? f.s : slope / sqrt(1 + slope * slope); f.s += (ts - f.s) * .25; f.c = sqrt(1 - f.s * f.s);
  }
  function lifts(S) { // vero se qualcosa si muove
    let go = false; for (const P of S.plat) if (P.k === 'l') { const x = P.x + 3.5, lo = Math.min(P.hi - 1, Math.max(H(S, x - 2.6), H(S, x), H(S, x + 2.6)) + .15), t = P.to ? P.hi : lo, d = t - P.y, m = 3.9 * DT, y = P.y; P.y = abs(d) < m ? t : P.y + (d > 0 ? m : -m); P.v = (P.y - y) / DT; if (abs(P.v) > .5) go = true; }
    for (const g of S.gad) if (g.k !== 'l') { const t = surf(S, g.x, g.y - .5).y; g.y = g.y - t > .25 ? g.y - .2 : t; } return go;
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
    T.p = p; T.ph = 'play'; T.t = S.len; T.free = 0; T.item = 0; T.dbl = 0; T.rage = 0; T.n++; T.still = 0;
    if (T.n > (S.rule === 2 ? 2 : FLOOD) * S.n) { S.water += .55; S.ev.push({ e: 'flood' }); }
    if (S.rule === 6 ? S.crates.length < S.n + 3 : T.n % 2 === 0 && S.crates.length < S.n) for (let i = 0; i < 8; i++) if (drop(S, 5 + rnd(S) * (S.W - 10))) break;
    S.wind = Math.round((rnd(S) * 6 - 3) * (S.rule === 1 ? 24 : 10)) / 10;
    const f = S.forts[p]; f.shield = 0; f.fuel = f.ice ? 0 : Math.max(6, FUEL - lead(f) * .7); if (f.ice) f.ice--; f.mv = 0; f.up = 0;
    for (const c of f.grid) if (c && c.o) { if (c.o.cd > 0) c.o.cd--; if (c.o.ice > 0) c.o.ice--; }
    for (const c of f.grid) if (c && c.t === 'V' && c.hp > 0) c.hp = Math.min(c.max, c.hp + c.max / 4);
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
    } S.queue = wait; crates(S); const moving = lifts(S);
    const old = S.shots, left = []; S.shots = []; for (const s of old) if (!moveShot(S, s)) left.push(s); S.shots = left.concat(S.shots);
    let busy = S.shots.length > 0 || S.queue.length > 0 || moving;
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
  function trace(S, x, y, vx, vy, vmax, ticks, k, p) {
    let ret = 0, wp = 0; const own = S.forts[p], more = S.plat.length + S.gad.length > 0;
    const l = sqrt(vx * vx + vy * vy); if (l > vmax) { vx *= vmax / l; vy *= vmax / l; } const out = [], h = DT / 5;
    for (let i = 0; i < ticks && y > H(S, x); i++) { if (k === 'B' && !ret && vy < -3) ret = vx > 0 ? 1 : -1; if (ret) { vx = ret > 0 ? Math.max(-19, vx - 42 * DT) : Math.min(19, vx + 42 * DT); vy += G * .55 * DT; } for (let j = 0; j < 5; j++) { vy -= G * h; vx += S.wind * h; x += vx * h; y += vy * h; if (x < 0) x += S.W; else if (x > S.W) x -= S.W; if (more && !(own && inBox(own, x, y))) { const g = i > wp ? gate(S, x, y) : null; if (g) { const o = S.gad[g.o]; x += o.x - g.x; y += o.y - g.y; wp = i + 14; } if (k !== 'h' && plank(S, x, y)) return out; } } out.push([x, y]); } return out;
  }
  const packAim = (vx, vy) => Math.round((Math.max(-29, Math.min(29, vx)) + 30) * 100) * 10000 + Math.round((Math.max(-29, Math.min(29, vy)) + 30) * 100);
  // Mossa del bot: gira solo da chi ospita, quindi qui il caso è permesso
  function botPlan(S, p, err) {
    const R = Math.random, f = S.forts[p], out = { move: 0, free: null, shot: null, rage: f.rage >= 100 }; const box = S.crates.find(q => abs(q.x - f.x) < 14 && abs(q.y - f.y) < 5); if (f.y < S.water + .8) out.move = H(S, f.x + 5) > H(S, f.x - 5) ? 1 : -1; else if (box) out.move = box.x > f.x ? 1 : -1; else if (R() < .35) out.move = R() < .5 ? 1 : -1;
    const mine = f.grid.map(c => c && c.o).filter(o => o && o.u >= 0 && o.cd <= 0), dmg = f.grid.some(c => c && c.hp < c.max * .6), core = find(f, 0);
    for (const c of mine) if (c.t === 'E' || c.t === 'o' && R() < .6 || c.t === 'r' && dmg) out.free = [c.u, 0, 0];
    if (core && core.k >= 0 && f.grid[core.k].hp <= 0) for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const x = core.gx + dx, y = core.gy + dy, g = x >= 0 && x < COLS && y >= 0 && y < ROWS ? f.grid[y * COLS + x] : null; if (g && !g.o && g.hp > 40) { out.free = [14, 0, y * COLS + x]; break; } }
    const guns = mine.filter(c => !spec(c.t).free), foes = S.forts.filter(o => o !== f && !o.deadTick); if (!guns.length || !foes.length) return out;
    let best = null;
    for (let n = 0; n < 60; n++) {
      const g = guns.length > 1 && R() < .8 ? guns.filter(c => c.u)[floor(R() * (guns.length - (guns.some(c => !c.u) ? 1 : 0)))] || guns[0] : guns[0], foe = foes[floor(R() * foes.length)], a = find(f, g.u), tg = [];
      foe.grid.forEach((q, k) => { if (q) for (let i = !q.o ? 1 : q.o.u > 0 ? 3 : 9; i > 0; i--) tg.push(k); }); if (!tg.length) continue;
      const k = tg[floor(R() * tg.length)], t = cellPos(foe, k % COLS, floor(k / COLS)), T = 1 + R() * 2, far = abs(t.x - a.x) > S.W / 2, tx = t.x + ((R() < .3) !== far ? (t.x > a.x ? -S.W : S.W) : 0), // di solito per la via corta dell'anello
        vm = spec(g.t).v; let vx = (tx - a.x) / T - S.wind * T / 2, vy = (t.y - a.y) / T + G * T / 2;
      const rate = (clear, x, y) => { const s = (clear ? 10 : 0) + spec(g.t).cost / 4 + R() * 3; if (!best || s > best.s) best = { s, u: g.u, vx: x, vy: y, q: g.t === 'q' }; };
      if (g.t === 'q') { rate(true, t.x + (R() - .5) * 2, 0); continue; }
      if (g.t === 'l') { const dx = tx - a.x, dy = t.y - a.y, d = sqrt(dx * dx + dy * dy); let ok = true; for (let i = 1; i < 60; i++) { let x = a.x + dx * i / 60; if (x < 0) x += S.W; if (x > S.W) x -= S.W; const y = a.y + dy * i / 60; if (H(S, x) > y || !inBox(f, x, y) && plank(S, x, y)) ok = false; } rate(ok, dx / d * 20, dy / d * 20); continue; }
      if (g.t === 'B') { const s = foe.x > a.x ? 1 : -1, v = 13 + R() * 11, k = .4 + R() * .8, z = sqrt(1 + k * k); vx = s * v / z; vy = v * k / z; rate(trace(S, a.x, a.y, vx, vy, vm, 120, 'B', p).some(([x, y]) => abs(x - t.x) < 1 && abs(y - t.y) < 1), vx, vy); continue; }
      if (vx * vx + vy * vy > vm * vm) continue; const path = trace(S, a.x, a.y, vx, vy, vm, floor(T * TPS) - 8, g.t === 'h' ? 'h' : '', p), clear = path.length >= floor(T * TPS) - 9;
      const score = (clear ? 10 : 0) + spec(g.t).cost / 4 + R() * 3; if (!best || score > best.s) best = { s: score, u: g.u, vx, vy };
    }
    if (!best || best.s < 10 || R() < .15) { // nessun tiro pulito: prova a cambiare posizione
      const g = reach(S, f); if (g >= 0 && R() < .8) out.go = [15, g, 0];
      else if (f.bag[1] > 0 && R() < .5) { for (let i = 0; i < 8 && !out.go; i++) { const o = foes[floor(R() * foes.length)], x = o.x + (R() < .5 ? 1 : -1) * (9 + R() * 6); if (spot(S, f, x, 30) && surf(S, x, 30).y > S.water + .5) out.go = [18, 1, Math.round(x * 100) * 10000 + 3000]; } }
      else if (!out.move) out.go = [16, foes[0].x > f.x ? 1 : -1, 0];
    }
    if (best) { const e = () => 1 + (R() - .5) * err; out.shot = best.q ? [best.u, Math.round(best.vx * 100), 0] : [best.u, Math.round(best.vx * e() * 100), Math.round(best.vy * e() * 100)]; }
    return out;
  }
  return { TPS, DT, COLS, ROWS, Z, LEN, CAP, HOST, parse, hitCell, G, BASE, HALF, BUDGET, MAX_UNITS, RULES, crew, trim, START, TURN, FUEL, FLOOD, MAT, UNIT, TAP, GIFT, spec, check, PRESETS, create, step, H, DIG, find, trace, near, reach, surf, spot, MAPS, ITEM, JUMP, WARP, THICK, botPlan, packAim, world, local, cellPos, CELL };
};
const SIM = SIM_SRC();
// Impronta delle regole: chi ha una versione diversa della pagina viene avvisato invece di giocare una partita diversa
SIM.VER = (() => { let h = 7; for (const c of String(SIM_SRC)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return 'a' + h.toString(36); })();

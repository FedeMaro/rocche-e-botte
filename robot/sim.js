// Motore di Robot Wars: arena vista dall'alto, tutti programmano 3 mosse e poi si muovono insieme. Deterministico: solo + - * / sqrt e interi, il caso viene dal seme.
// Misure: x verso destra, y verso chi guarda. Un robot è largo circa 2. Direzioni = coppie (x, y) di lunghezza 1.
const RSIM_SRC = () => {
  const { sqrt, abs, floor, round, min, max } = Math, TPS = 30, DT = 1 / 30, W = 22, D = 10.6, CUT = 1.9;
  const START = 54, SL = 48, NS = 3, REST = 26; // tick d'attesa iniziale, tick di una mossa, mosse per round, pausa finale
  const PLAN = 750, FIRST = 1050, CAP = 12, HOT = 100, COOL = 30, SHRINK = 7, RAD = 1;
  const SLOTS = ['base', 'busto', 'braccio sinistro', 'braccio destro', 'spalle', 'testa', 'modulo', 'modulo'], KIND = 'btaashmm', LEN = 8;
  // w peso, hp resistenza, e energia, heat calore, at tick della mossa in cui parte (to = fino a quando dura), rng portata, cone coseno di metà ampiezza, need: point punto dell'arena, self niente mira
  const PART = {
    w: { cat: 'b', name: 'Ruote', hp: 44, w: 10, load: 86, go: 4.6, grip: .8, info: 'Le più veloci in campo aperto. Le spinte però le portano lontano.' },
    c: { cat: 'b', name: 'Cingoli', hp: 70, w: 20, load: 110, go: 3.5, grip: .68, info: 'Lenti, ma reggono molto peso e le spinte li spostano poco.' },
    r: { cat: 'b', name: 'Gambe di ragno', hp: 48, w: 14, load: 92, go: 3.9, grip: .76, info: 'Scavalcano mine, nastri e griglie di fuoco senza accorgersene.' },
    h: { cat: 'b', name: 'Cuscino d’aria', hp: 34, w: 8, load: 80, go: 4.4, grip: .9, info: 'Passa sopra la fossa finché la base è intera. Quando lo spingono scivola molto.' },
    g: { cat: 'b', name: 'Gambe', hp: 56, w: 14, load: 96, go: 3.9, grip: .74, info: 'Non si ribaltano e danno il 20% di forza in più ai colpi da vicino.' },
    n: { cat: 't', name: 'Telaio', hp: 122, w: 16, gain: 6, info: 'Il busto equilibrato. Dà 6 di energia a round.' },
    k: { cat: 't', name: 'Corazzato', hp: 136, w: 28, gain: 5, arm: 0.86, info: 'Tanta vita e colpi attutiti, ma pesa e dà solo 5 di energia.' },
    e: { cat: 't', name: 'Reattore', hp: 110, w: 18, gain: 8, info: '8 di energia a round. Se salta in aria fa un gran botto.' },
    l: { cat: 't', name: 'Leggero', hp: 110, w: 8, gain: 6, quick: 1.14, info: 'Pesa pochissimo e fa andare più lontano a ogni mossa.' },
    M: { cat: 'a', name: 'Martello', hp: 32, w: 13, e: 2, heat: 12, at: 30, rng: 1, cone: 0.72, dmg: 38, rip: 1.6, near: 1, verb: 'Colpisci', info: 'Lento e devastante: stacca i pezzi più di ogni altra arma.' },
    S: { cat: 'a', name: 'Sega', hp: 30, w: 12, e: 2, heat: 14, at: 8, to: 44, rng: .7, cone: .68, dmg: 37, near: 1, verb: 'Taglia', info: 'Gira per tutta la mossa: fa male a chi resta a contatto.' },
    R: { cat: 'a', name: 'Ribaltatore', hp: 32, w: 13, e: 2, heat: 10, at: 24, rng: .8, cone: 0.7, dmg: 21, push: 4.2, near: 1, verb: 'Ribalta', info: 'Lancia via il nemico a pancia all’aria: perde la mossa dopo. Ignora gli scudi.' },
    P: { cat: 'a', name: 'Pinza', hp: 30, w: 12, e: 2, heat: 12, at: 18, rng: 1, cone: .7, dmg: 12, near: 1, verb: 'Afferra', info: 'Tiene stretto il nemico per una mossa e te lo porti dietro. Anche nella fossa.' },
    D: { cat: 'a', name: 'Scudo', hp: 54, w: 14, e: 1, heat: 0, at: 2, to: 47, rng: .5, cone: .34, near: 1, verb: 'Para verso', info: 'Per tutta la mossa ferma quasi tutto ciò che arriva di fronte, e respinge chi tocchi.' },
    L: { cat: 'a', name: 'Laser', hp: 26, w: 12, e: 3, heat: 25, at: 26, rng: 14, cone: .978, dmg: 32, ray: 1, verb: 'Spara', info: 'Preciso e lungo quanto l’arena. Scalda parecchio.' },
    G: { cat: 'a', name: 'Mitraglia', hp: 30, w: 12, e: 2, heat: 20, at: 10, to: 42, rng: 7.5, cone: .925, dmg: 36, n: 9, ray: 1, verb: 'Spara', info: 'Raffica di 9 colpi mentre ti muovi. Da lontano perde forza.' },
    T: { cat: 'a', name: 'Bobina tesla', hp: 28, w: 12, e: 2, heat: 18, at: 22, rng: 5, cone: .82, dmg: 26, verb: 'Scarica', info: 'La scarica salta su un secondo nemico vicino e ruba 2 di energia.' },
    F: { cat: 'a', name: 'Lanciafiamme', hp: 28, w: 11, e: 2, heat: 22, at: 12, to: 40, rng: 3.8, cone: .87, dmg: 19, warm: 32, verb: 'Brucia', info: 'Fiammata larga e corta. Surriscalda chi la prende.' },
    B: { cat: 'a', name: 'Lanciagranate', hp: 28, w: 12, e: 2, heat: 16, at: 18, fly: 18, rng: 9, need: 'point', dmg: 39, r: 1.95, push: 1.1, verb: 'Lancia', info: 'Cade nel punto scelto e scoppia: passa sopra a pilastri e scudi.' },
    A: { cat: 'a', name: 'Arpione', hp: 26, w: 12, e: 2, heat: 14, at: 14, rng: 6, cone: .95, dmg: 10, ray: 1, verb: 'Aggancia', info: 'Colpisce da lontano e trascina il nemico addosso a te.' },
    z: { cat: 's', name: 'Razzi guidati', hp: 28, w: 14, e: 3, heat: 28, at: 14, rng: 15, cone: .5, dmg: 10, n: 4, r: .8, verb: 'Lancia', info: 'Quattro razzi che inseguono il nemico in quella direzione. I pilastri li fermano.' },
    o: { cat: 's', name: 'Mortaio', hp: 28, w: 12, e: 2, heat: 24, at: 16, fly: 50, rng: 16, need: 'point', dmg: 56, r: 2.45, push: 1.8, verb: 'Bombarda', info: 'Il colpo cade una mossa dopo, e tutti vedono dove. Chi non si sposta la paga.' },
    m: { cat: 's', name: 'Mine', hp: 24, w: 8, e: 1, heat: 4, at: 6, need: 'self', dmg: 28, r: 1.5, push: 1.4, verb: 'Posa', info: 'Lascia una mina dove ti trovi. Ne restano al massimo 4.' },
    j: { cat: 's', name: 'Razzetti', hp: 24, w: 8, e: 2, heat: 16, at: 2, need: 'point', rng: 6.6, dmg: 14, r: 1.9, push: 1.6, verb: 'Salta', info: 'Salti nel punto scelto, sopra a tutto, e atterri con un’onda d’urto. Prende il posto del movimento.' },
    q: { cat: 's', name: 'Riparatore', hp: 26, w: 11, e: 2, heat: 14, at: 20, need: 'self', dmg: 0, fix: 13, verb: 'Ripara', info: 'Rimette a posto il pezzo messo peggio e un po’ il busto.' },
    E: { cat: 'h', name: 'Casco', hp: 50, w: 8, info: 'Finché c’è, ogni colpo fa il 10% di danni in meno.' },
    V: { cat: 'h', name: 'Radar', hp: 24, w: 4, info: 'Mentre programmi vedi la prima mossa già decisa dagli altri.' },
    H: { cat: 'h', name: 'Corna', hp: 54, w: 6, info: 'Gli urti contro gli altri robot fanno più del doppio dei danni.' },
    I: { cat: 'h', name: 'Mirino', hp: 24, w: 5, info: 'Tutte le armi agganciano più largo e arrivano il 15% più lontano.' },
    N: { cat: 'm', name: 'Nitro', w: 5, info: 'Ogni movimento arriva il 18% più lontano.' },
    Y: { cat: 'm', name: 'Batteria', w: 6, info: '1 di energia in più a round, e ne puoi mettere da parte 3 in più.' },
    X: { cat: 'm', name: 'Dissipatore', w: 5, info: 'A ogni round smaltisci 16 di calore in più.' },
    Z: { cat: 'm', name: 'Piastre', w: 9, info: '20 di vita in più al busto e 10 a ogni altro pezzo.' },
    J: { cat: 'm', name: 'Ancora', w: 4, info: 'Dimezza spinte, lanci e trascinamenti.' }
  };
  const CATS = { b: 'Base', t: 'Busto', a: 'Braccia', s: 'Spalle', h: 'Testa', m: 'Moduli' };
  const RULES = [
    { name: 'Nessuna', info: '' },
    { name: 'Riserva piena', info: 'A ogni round l’energia torna al massimo.' },
    { name: 'Arena che si stringe', info: 'Le barriere elettriche avanzano dal secondo round.' },
    { name: 'Solo corpo a corpo', info: 'Le armi da lontano diventano martelli.' },
    { name: 'Bulloni lenti', info: 'I pezzi si staccano con la metà dei danni.' },
    { name: 'Lampo', info: 'Solo 10 secondi per programmare.' }
  ];
  // k = in quale mossa (0, 1, 2) scatta la trappola, at = posti di partenza (d duello, 3 e 4 tutti contro tutti, t due contro due)
  const MAPS = [
    { name: 'La Fossa', info: 'Una fossa di punte al centro, nastri che trascinano e griglie che si accendono a turno.', pit: [{ x: 11, y: 5.3, r: 1.75 }], belt: [{ x: 4.4, y: 5.3, w: .85, h: 3.9, v: 1.5 }, { x: 17.6, y: 5.3, w: .85, h: 3.9, v: -1.5 }], fire: [{ x: 8, y: 1.9, k: 1 }, { x: 14, y: 8.7, k: 1 }, { x: 14, y: 1.9, k: 2 }, { x: 8, y: 8.7, k: 2 }], saw: [{ x: .1, y: 5.3, s: 1 }, { x: 21.9, y: 5.3, s: -1 }], press: [], pil: [], bar: [], at: { d: [[6.2, 5.3], [15.8, 5.3]], 3: [[2.8, 2.6], [19.2, 2.6], [11, 9.2]], 4: [[2.4, 2.5], [19.6, 8.1], [19.6, 2.5], [2.4, 8.1]], t: [[4, 2.6], [18, 8], [4, 8], [18, 2.6]] } },
    { name: 'Officina delle presse', info: 'Le presse calano alla mossa scritta sopra. Bidoni che esplodono, pilastri per ripararsi.', pit: [{ x: 4.7, y: 8.7, r: 1.2 }, { x: 17.3, y: 1.9, r: 1.2 }], belt: [], fire: [], saw: [], press: [{ x: 11, y: 2.1, k: 0 }, { x: 11, y: 8.5, k: 0 }, { x: 7.7, y: 5.3, k: 2 }, { x: 14.3, y: 5.3, k: 2 }], pil: [{ x: 7.4, y: 2.2, r: .75 }, { x: 14.6, y: 8.4, r: .75 }], bar: [[11, 5.3], [4.4, 1.9], [17.6, 8.7]], at: { d: [[3.6, 5.3], [18.4, 5.3]], 3: [[2.6, 3], [19.4, 4.2], [8.2, 8.8]], 4: [[2.4, 3.2], [19.6, 7.4], [19.6, 4], [2.4, 6.6]], t: [[2.6, 2.4], [19.4, 8.2], [2.6, 5.9], [19.4, 4.7]] } },
    { name: 'Pista ghiacciata', info: 'Si scivola: ogni spinta porta lontano, e le buche sono due. I respingenti rimbalzano.', ice: 1, pit: [{ x: 7.3, y: 5.3, r: 1.35 }, { x: 14.7, y: 5.3, r: 1.35 }], belt: [], fire: [], saw: [], press: [], pil: [{ x: 11, y: 2.3, r: .8, b: 1 }, { x: 11, y: 8.3, r: .8, b: 1 }], bar: [], at: { d: [[3, 5.3], [19, 5.3]], 3: [[2.8, 2.6], [19.2, 2.6], [8.2, 9.2]], 4: [[2.4, 2.5], [19.6, 8.1], [19.6, 2.5], [2.4, 8.1]], t: [[3.4, 2.6], [18.6, 8], [3.4, 8], [18.6, 2.6]] } }
  ];
  const PRESETS = [
    { name: 'Spaccatutto', s: 'gnMDjHJ.' }, { name: 'Ragno laser', s: 'rnLGzIX.' }, { name: 'Carro armato', s: 'ckMRzEZ.' }, { name: 'Tempesta', s: 'heTPjVN.' },
    { name: 'Tritacarne', s: 'wlSSqENX' }, { name: 'Pescatore', s: 'cnARmEJY' }, { name: 'Artigliere', s: 'rnBToEX.' }, { name: 'Drago', s: 'wnFDjEX.' }
  ];

  const rnd = S => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return (S.rs >>> 8) / 16777216; };
  const ev = (S, e) => { if (!S.mute) S.ev.push(e); }, len = (x, y) => sqrt(x * x + y * y), pack = (x, y) => round(max(0, min(W, x)) * 100) * 10000 + round(max(0, min(D, y)) * 100), unpack = b => [floor(b / 10000) / 100, b % 10000 / 100];

  // ---- costruzione: 8 lettere, una per posto (base, busto, braccia, spalle, testa, due moduli). '.' = vuoto
  function check(s) {
    const no = { ok: false, err: 'Robot non valido', w: 0, load: 1 }; if (typeof s !== 'string' || s.length !== LEN) return no;
    let w = 0, gain = 0, hp = 0; for (let i = 0; i < LEN; i++) { const t = s[i]; if (t === '.') { if (i < 2) return no; continue; } if (!Object.hasOwn(PART, t) || PART[t].cat !== KIND[i]) return no; const P = PART[t]; w += P.w; hp += P.hp || 0; if (P.gain) gain = P.gain; }
    if (s[6] !== '.' && s[6] === s[7]) return { ...no, w, err: 'I due moduli devono essere diversi' }; const mods = s.slice(6), load = PART[s[0]].load, arms = [2, 3, 4].some(i => s[i] !== '.' && PART[s[i]].dmg);
    if (mods.includes('Y')) gain++; if (mods.includes('Z')) hp += 20 + 10 * [0, 2, 3, 4, 5].filter(i => s[i] !== '.').length;
    return { ok: w <= load && arms, err: w > load ? 'Troppo pesante per questa base' : arms ? '' : 'Serve almeno un’arma', w, load, gain, hp, go: reachOf(s, w), cool: COOL + (mods.includes('X') ? 16 : 0) };
  }
  const reachOf = (s, w) => { const B = PART[s[0]]; return B.go * (1.14 - .28 * min(1, w / B.load)) * (PART[s[1]].quick || 1) * (s[6] === 'N' || s[7] === 'N' ? 1.18 : 1); };
  const FAR = 'LGTFBA'; // con la regola "solo corpo a corpo"
  const fit = (s, rule) => { if (rule !== 3) return s; let q = [...s].map((t, i) => i > 1 && i < 4 && FAR.includes(t) ? 'M' : i === 4 && (t === 'z' || t === 'o') ? 'j' : t).join(''); while (!check(q).ok) { const i = [7, 6, 5, 4].find(i => q[i] !== '.'); if (!i) return 'wnM.....'; q = q.slice(0, i) + '.' + q.slice(i + 1); } return q; };

  function create(setups, seed, map = 0, rule = 0, mode = 'd') {
    const n = setups.length, M = MAPS[map], S = { tick: 0, W, D, n, map, rule, mode, ice: M.ice || 0, rs: (seed >>> 0) || 1, rs0: (seed >>> 0) || 1, edge: 0, rob: [], loot: [], mines: [], shells: [], rk: [], bar: M.bar.map(([x, y]) => ({ x, y, vx: 0, vy: 0, by: -1 })), id: 1, ev: [], over: 0, ranks: null, tie: false, st: setups.map(() => ({ d: 0, b: 0, k: '', s: 0, h: 0, r: 0, o: 0 })), turn: { p: -1, all: [], ph: 'intro', n: 0, t: START, k: 0, q: 0 } };
    const spot = M.at[mode === 't' ? 't' : n > 2 ? n : 'd'];
    const off = mode === 't' ? 0 : floor(rnd(S) * n);
    setups.forEach((s, p) => {
      const c = check(s), [x, y] = spot[mode === 't' ? p : (p + off) % n], dx = 11 - x, dy = 5.3 - y, l = len(dx, dy) || 1, Z = s.slice(6).includes('Z'), loose = rule === 4 ? .5 : 1, t = [...s.slice(0, 6)];
      const hp = t.map((q, i) => q === '.' ? 0 : i === 1 ? PART[q].hp + (Z ? 20 : 0) : (PART[q].hp + (Z ? 10 : 0)) * loose);
      S.rob.push({ p, team: mode === 't' ? p % 2 : p, s, mods: s.slice(6), t, hp, max: hp.slice(), x, y, kx: 0, ky: 0, vx: 0, vy: 0, ax: dx / l, ay: dy / l, fx: dx / l, fy: dy / l, w: c.w, go: c.go, gain: c.gain, cool: c.cool, cap: CAP + (s.slice(6).includes('Y') ? 3 : 0), e: 8, heat: 0, stun: 0, off: 0, shield: 0, hold: null, held: -1, jump: null, cold: 0, deadTick: 0, how: '', by: -1, plan: [null, null, null], ok: 0, to: null, use: null, acc: 0, hit: 0 });
      if (rule === 1) S.rob[p].e = S.rob[p].cap;
    }); return S;
  }

  // ---- domande utili a chi disegna, ai comandi e ai bot
  const foes = (S, f) => S.rob.filter(o => !o.deadTick && o.team !== f.team), live = S => S.rob.filter(f => !f.deadTick), can = (f, i) => i >= 2 && i <= 4 && f.t[i] !== '.' && f.hp[i] > 0;
  const total = f => f.max.reduce((a, b) => a + b, 0), aim = f => f.t[5] === 'I' && f.hp[5] > 0;
  const span = (f, P) => (P.near ? P.rng + RAD * 2 : P.rng) * (aim(f) ? 1.15 : 1), wide = (f, P) => aim(f) ? P.cone - (1 - P.cone) * .45 : P.cone;
  const reach = f => f.go * (f.hp[0] > 0 ? 1 : .4), hover = f => f.t[0] === 'h' && f.hp[0] > 0, step_ = f => f.t[0] === 'r' && f.hp[0] > 0;
  const costOf = (f, a) => a ? (a.m && !(a.u && f.t[a.u.i] === 'j') ? 1 : 0) + (a.u && can(f, a.u.i) ? PART[f.t[a.u.i]].e : 0) : 0;
  const heatOf = (f, a) => a && a.u && can(f, a.u.i) ? PART[f.t[a.u.i]].heat : 0;
  const blocked = (S, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1; let b = 1; for (const q of MAPS[S.map].pil) { const t = ((q.x - x0) * dx + (q.y - y0) * dy) / L; if (t <= 0 || t >= 1) continue; const ex = x0 + dx * t - q.x, ey = y0 + dy * t - q.y; if (ex * ex + ey * ey < q.r * q.r * .8) b = min(b, t); } return b; }; // quanta parte della linea è libera
  function lock(S, f, P, all) { // chi aggancia l'arma: il nemico più vicino dentro il cono (o tutti)
    const R = span(f, P), C = wide(f, P), l = []; for (const o of foes(S, f)) { if (o.jump && P.near) continue; const dx = o.x - f.x, dy = o.y - f.y, d = len(dx, dy) || .01; if (d - (P.near ? 0 : RAD * .8) > R) continue; const c = (dx * f.ax + dy * f.ay) / d, slack = P.near ? 0 : min(.3, .09 / d); if (c + slack < C) continue; if (P.ray && blocked(S, f.x, f.y, o.x, o.y) < 1) continue; l.push({ o, d }); }
    l.sort((a, b) => a.d - b.d || a.o.p - b.o.p); return all ? l : l[0];
  }

  // ---- danni
  const push = (S, o, dx, dy, m) => { if (o.deadTick || o.jump) return; const l = len(dx, dy) || 1, k = m * 6 * (o.mods.includes('J') ? .5 : 1) * (1.35 - .4 * min(1.2, o.w / 90)); o.kx += dx / l * k; o.ky += dy / l * k; };
  // Colpo da (sx, sy). area = scoppio, over = scavalca lo scudo, rip = quanto stacca i pezzi
  function hurt(S, o, d, sx, sy, p, k, { area, over, rip = 1 } = {}) {
    if (o.deadTick || !(d > 0)) return 0; d *= 1.15; let dx = sx - o.x, dy = sy - o.y; const l = len(dx, dy); if (l < .05) { dx = o.ax; dy = o.ay; } else { dx /= l; dy /= l; } const f = dx * o.ax + dy * o.ay, side = dx * -o.ay + dy * o.ax, z = [0, 0, 0, 0, 0, 0];
    if (o.shield && f > .3 && !over) { const i = o.shield; ev(S, { e: 'block', x: o.x + dx, y: o.y + dy, p: o.p }); d *= area ? .5 : .22; z[i] = .7; z[1] = .3; }
    else if (area) { z[0] = .2; z[1] = .34; z[2] = z[3] = .16; z[4] = .09; z[5] = .05; }
    else if (f < -.45) { d *= 1.3; z[4] = .42; z[1] = .43; z[0] = .15; ev(S, { e: 'back', x: o.x + dx, y: o.y + dy, p: o.p }); }
    else if (abs(side) > .62) { z[side > 0 ? 3 : 2] = .6; z[1] = .26; z[0] = .14; }
    else { z[1] = .4; z[side > 0 ? 3 : 2] = .4; z[5] = .1; z[0] = .1; }
    d *= (PART[o.t[1]].arm || 1) * (o.t[5] === 'E' && o.hp[5] > 0 ? .9 : 1); let sum = 0, extra = 0;
    for (const i of [0, 2, 3, 4, 5, 1]) {
      if (!z[i] && i !== 1) continue; let v = d * z[i] * (i !== 1 ? rip : 1); if (i === 1) v += extra * .75; else if (!(o.hp[i] > 0)) { extra += d * z[i]; continue; }
      const got = min(v, o.hp[i]); o.hp[i] -= got; sum += got; if (i !== 1 && o.hp[i] <= .01) { extra += v - got; o.hp[i] = 0; lose(S, o, i, p, dx, dy); }
    }
    const pc = sum / total(o) * 100; if (p >= 0 && p !== o.p) { S.st[p].d += pc; const a = S.rob[p]; a.acc += pc; a.hit = 1; if (a.acc > S.st[p].b) { S.st[p].b = a.acc; if (PART[k]) S.st[p].k = k; } o.by = p; o.bt = S.tick; } ev(S, { e: 'dmg', p: o.p, d: pc, x: o.x, y: o.y, k, by: p }); return sum;
  }
  function lose(S, o, i, p, dx, dy) { // un pezzo si stacca: braccia e spalle restano a terra e le può prendere chiunque
    if (p >= 0 && p !== o.p) S.st[p].r++; ev(S, { e: i ? 'off' : 'wreck', p: o.p, i, t: o.t[i], x: o.x, y: o.y, dx: -dx, dy: -dy }); if (o.shield === i) o.shield = 0; if (i === 0 || i === 5) return;
    if (o.hold && o.hold.i === i) free(S, o); const r = [rnd(S) - .5, rnd(S) - .5]; let x = o.x - dx * 2.2 + r[0] * 1.6, y = o.y - dy * 2.2 + r[1] * 1.6; x = max(1.4, min(W - 1.4, x)); y = max(1.4, min(D - 1.4, y)); [x, y] = clear(S, x, y, .5); S.loot.push({ id: S.id++, x, y, x0: o.x, y0: o.y, t: o.t[i], i, at: S.tick, own: o.p }); if (S.loot.length > 8) S.loot.shift();
  }
  const free = (S, f) => { if (f.hold) { const o = S.rob[f.hold.p]; if (o) o.held = -1; f.hold = null; } };
  function boom(S, x, y, r, d, p, k, m = 0) {
    ev(S, { e: 'boom', x, y, r, k }); const me = p >= 0 ? S.rob[p] : null; for (const o of S.rob) { if (o.deadTick || o.jump || me && o !== me && o.team === me.team) continue; const dx = o.x - x, dy = o.y - y, q = max(0, len(dx, dy) - RAD * .7); if (q > r) continue; hurt(S, o, d * (1 - .55 * q / r) * (o === me ? .4 : 1), x, y, p, k, { area: 1, over: 0 }); if (m) push(S, o, dx, dy, m * (1 - .5 * q / r)); }
    for (const b of S.bar) if (!b.go && len(b.x - x, b.y - y) < r + .5) { b.go = 3; b.by = p; } for (const q of S.mines) if (!q.go && len(q.x - x, q.y - y) < r) q.go = 3;
  }
  function clear(S, x, y, r) { // un punto fuori da fosse e pilastri, dentro l'arena
    for (let n = 0; n < 3; n++) for (const [L, g] of [[MAPS[S.map].pit, .55], [MAPS[S.map].pil, r + .1]]) for (const q of L) { let dx = x - q.x, dy = y - q.y, l = len(dx, dy); const m = q.r + g; if (l < m) { if (l < .05) { dx = 0; dy = 1; l = 1; } x = q.x + dx / l * m; y = q.y + dy / l * m; } } return inside(x, y, r);
  }
  function inside(x, y, r) { x = max(r, min(W - r, x)); y = max(r, min(D - r, y)); for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = sx ? W - x : x, b = sy ? D - y : y, m = CUT + r * .42 - a - b; if (m > 0) { x += (sx ? -1 : 1) * m / 2; y += (sy ? -1 : 1) * m / 2; } } return [x, y]; }

  // ---- programmare: 0-2 = dove andare nella mossa, 3-5 = quale pezzo usare e verso dove, 8 cancella tutto, 9 pronto o no
  function act(S, p, u, a, b) {
    const f = S.rob[p], T = S.turn; if (!f || f.deadTick || S.over || T.ph !== 'play' || f.off) return; if (u === 9) { f.ok = a ? 1 : 0; return; } if (f.ok) return; if (u === 8) { f.plan = [null, null, null]; return; }
    if (u < 0 || u > 5) return; const i = u % 3, q = f.plan[i] || { m: null, u: null }, [x, y] = unpack(b); if (x > W || y > D) return; if (u < 3) q.m = a ? [x, y] : null; else q.u = a >= 2 && a <= 4 && f.t[a] !== '.' ? { i: a, x, y } : null; f.plan[i] = q.m || q.u ? q : null;
  }
  function plan(S) { // comincia un round: energia, raffreddamento, chi è fermo
    const T = S.turn; T.n++; T.ph = 'play'; T.k = 0; T.q = 0; T.t = S.rule === 5 ? 300 : T.n === 1 ? FIRST : PLAN; if (T.n >= (S.rule === 2 ? 2 : SHRINK)) { S.edge = min(3.4, S.edge + .7); ev(S, { e: 'edge' }); }
    for (const f of live(S)) { if (T.n > 1) { f.e = S.rule === 1 ? f.cap : min(f.cap, f.e + f.gain); const hot = f.heat >= HOT; f.heat = max(0, f.heat - f.cool); f.off = hot ? 1 : 0; if (hot) { f.heat = min(f.heat, 40); ev(S, { e: 'hot', p: f.p, x: f.x, y: f.y }); } } f.plan = [null, null, null]; f.ok = f.off; f.stun = f.off ? 999 : 0; f.shield = 0; f.kx = f.ky = 0; }
    ev(S, { e: 'plan', n: T.n }); T.all = live(S).filter(f => !f.ok).map(f => f.p);
  }

  // ---- la mossa
  function begin(S) { // si leggono i programmi e si paga
    const T = S.turn; ev(S, { e: 'slot', k: T.k }); for (const f of live(S)) {
      f.to = f.use = null; f.acc = 0; f.hit = 0; f.shield = 0; const a = f.plan[T.k]; if (!a || f.off || f.stun > 16) { if (a && !f.off && f.stun > 16) ev(S, { e: 'skip', p: f.p, x: f.x, y: f.y }); continue; }
      let u = a.u && can(f, a.u.i) ? { ...a.u, t: f.t[a.u.i], n: 0, done: 0 } : null; const P = u && PART[u.t]; if (u && f.e < P.e) { ev(S, { e: 'dry', p: f.p, x: f.x, y: f.y }); u = null; } const leap = u && u.t === 'j';
      if (u) { f.e -= P.e; f.heat = min(140, f.heat + P.heat); f.use = u; if (P.dmg) S.st[f.p].s++; if (leap) { let [x, y] = [u.x - f.x, u.y - f.y]; const l = len(x, y), R = P.rng; if (l > R) { x *= R / l; y *= R / l; } [x, y] = clear(S, f.x + x, f.y + y, RAD); f.jump = { x0: f.x, y0: f.y, x1: x, y1: y, t: 0 }; free(S, f); if (f.held >= 0) free(S, S.rob[f.held]); ev(S, { e: 'leap', p: f.p, x: f.x, y: f.y }); } }
      if (a.m && !leap) { if (f.e < 1) ev(S, { e: 'dry', p: f.p, x: f.x, y: f.y }); else if (len(a.m[0] - f.x, a.m[1] - f.y) > .25) { f.e--; f.to = a.m; } }
    }
  }
  const turnTo = (f, x, y, k) => { let ax = f.ax + (x - f.ax) * k, ay = f.ay + (y - f.ay) * k; const l = len(ax, ay); if (l < .05) { ax = -f.ay; ay = f.ax; f.ax = ax; f.ay = ay; return; } f.ax = ax / l; f.ay = ay / l; };
  function drive(S, f) {
    const q = S.turn.q, M = MAPS[S.map]; if (f.stun > 0) f.stun--; let wx = 0, wy = 0; if (f.jump) { const J = f.jump; J.t++; const t = min(1, J.t / 30); f.x = J.x0 + (J.x1 - J.x0) * t; f.y = J.y0 + (J.y1 - J.y0) * t; f.kx = f.ky = f.vx = f.vy = 0; if (t >= 1) { f.jump = null; const P = PART.j; boom(S, f.x, f.y, P.r, P.dmg, f.p, 'j', P.push); } return; }
    if (f.to && !f.stun && f.held < 0) { const dx = f.to[0] - f.x, dy = f.to[1] - f.y, l = len(dx, dy), v = reach(f) * (f.hold ? .7 : 1) * (f.cold ? .5 : 1) / 1.1, k = min(v, l * 7); if (l > .04) { wx = dx / l * k; wy = dy / l * k; f.fx = f.fx + (dx / l - f.fx) * .25; f.fy = f.fy + (dy / l - f.fy) * .25; const m = len(f.fx, f.fy) || 1; f.fx /= m; f.fy /= m; } }
    const g = S.ice ? .12 : .3; f.vx += (wx - f.vx) * g; f.vy += (wy - f.vy) * g; if (f.stun || f.held >= 0) f.vx = f.vy = 0;
    if (!hover(f)) for (const h of M.pit) { const dx = f.x - h.x, dy = f.y - h.y, d = len(dx, dy) || .01, m = h.r + .4; if (d < m + .25) { const nx = dx / d, ny = dy / d; if (d < m && f.held < 0) { f.x += nx * .045; f.y += ny * .045; } const s = f.vx * nx + f.vy * ny; if (s < 0) { const t = f.vx * -ny + f.vy * nx, way = abs(t) < abs(s) * .9 ? (t >= 0 ? 1 : -1) * abs(s) * .9 : t; f.vx = -ny * way; f.vy = nx * way; } } } // freno automatico: da solo nella fossa non ci entri, le giri attorno
    f.x += (f.vx + f.kx) * DT; f.y += (f.vy + f.ky) * DT; const grip = PART[f.t[0]].grip, z = S.ice ? grip + (1 - grip) * .55 : grip; f.kx *= z; f.ky *= z; if (abs(f.kx) + abs(f.ky) < .05) f.kx = f.ky = 0;
    if (!hover(f) && !step_(f)) for (const b of M.belt) if (abs(f.x - b.x) < b.w + .3 && abs(f.y - b.y) < b.h) f.y += b.v * DT;
    const u = f.use; if (f.stun) return; if (u && PART[u.t].need !== 'self' && q < (PART[u.t].to || PART[u.t].at) + 4) { const dx = u.x - f.x, dy = u.y - f.y, l = len(dx, dy); if (l > .3) turnTo(f, dx / l, dy / l, .34); } else if (f.to && !f.hold) turnTo(f, f.fx, f.fy, .16); // il busto guarda dove si mira, altrimenti dove si va
  }
  const base = f => f.t[0] === 'g' && f.hp[0] > 0;
  function weapon(S, f) {
    const u = f.use, q = S.turn.q; if (!u || u.done) return; const P = PART[u.t]; if (f.stun || !can(f, u.i)) { if (q > P.at) return; if (f.stun) { u.done = 1; ev(S, { e: 'skip', p: f.p, x: f.x, y: f.y }); } return; } if (q < P.at || P.to && q > P.to) { if (u.t === 'D') f.shield = 0; return; }
    const last = !P.to || q === P.to, pow = P.near && base(f) ? 1.2 : 1; if (last) u.done = 1; if (q === P.at) ev(S, { e: 'use', p: f.p, i: u.i, t: u.t, x: f.x, y: f.y, ax: f.ax, ay: f.ay }); const tip = [f.x + f.ax * 1.2, f.y + f.ay * 1.2];
    const hitbar = R => { for (const b of S.bar) { const dx = b.x - f.x, dy = b.y - f.y, d = len(dx, dy) || .01; if (!b.go && d < R && (dx * f.ax + dy * f.ay) / d > (P.cone || .8) - .02 && blocked(S, f.x, f.y, b.x, b.y) === 1) { b.go = 2; b.by = f.p; return b; } } };
    if (u.t === 'D') { f.shield = last ? 0 : u.i; if (q % 6 === 0) for (const h of lock(S, f, P, 1)) if (u.n < 3) { u.n++; push(S, h.o, f.ax, f.ay, .55); f.hit = 1; } return; }
    if (u.t === 'S' || u.t === 'F') { const T = lock(S, f, P, 1), n = P.to - P.at; for (const h of u.t === 'S' ? T.slice(0, 1) : T) { hurt(S, h.o, P.dmg * pow / n, f.x, f.y, f.p, u.t); if (P.warm) h.o.heat = min(140, h.o.heat + P.warm / n); if (q % 5 === 0) ev(S, { e: u.t === 'S' ? 'grind' : 'burn', x: (f.x + h.o.x) / 2, y: (f.y + h.o.y) / 2, p: h.o.p }); } if (q % 8 === 0) hitbar(span(f, P)); return; }
    if (u.t === 'G') { if ((q - P.at) % 4) return; const h = lock(S, f, P), R = span(f, P); if (h) { ev(S, { e: 'shot', x: tip[0], y: tip[1], x2: h.o.x, y2: h.o.y, p: f.p, hit: h.o.p }); hurt(S, h.o, P.dmg / P.n * (1.15 - .45 * h.d / R), f.x, f.y, f.p, 'G'); } else { const b = hitbar(R), t = blocked(S, f.x, f.y, f.x + f.ax * R, f.y + f.ay * R); ev(S, { e: 'shot', x: tip[0], y: tip[1], x2: b ? b.x : f.x + f.ax * R * t, y2: b ? b.y : f.y + f.ay * R * t, p: f.p, hit: -1 }); } return; }
    if (u.t === 'm') { S.mines.push({ id: S.id++, x: f.x - f.fx * .9, y: f.y - f.fy * .9, p: f.p, at: S.tick }); const own = S.mines.filter(m => m.p === f.p); if (own.length > 4) S.mines.splice(S.mines.indexOf(own[0]), 1); return; }
    if (u.t === 'q') { let w = 1; for (const i of [0, 2, 3, 4, 5]) if (f.hp[i] > 0 && f.hp[i] / f.max[i] < f.hp[w] / f.max[w]) w = i; const add = (i, v) => { f.hp[i] = min(f.max[i], f.hp[i] + v); }; add(w, P.fix); add(1, 9); ev(S, { e: 'fix', p: f.p, x: f.x, y: f.y }); return; }
    if (P.fly) { let dx = u.x - f.x, dy = u.y - f.y; const l = len(dx, dy) || 1, R = span(f, P); if (l > R) { dx *= R / l; dy *= R / l; } S.shells.push({ id: S.id++, x0: tip[0], y0: tip[1], x1: f.x + dx, y1: f.y + dy, t: 0, T: P.fly, p: f.p, k: u.t }); return; }
    if (u.t === 'j') return;
    if (u.t === 'z') { const h = lock(S, f, P), R = S.rk; for (let i = 0; i < P.n; i++) { const s = (i - 1.5) * .5; R.push({ id: S.id++, x: f.x - f.ay * s, y: f.y + f.ax * s, vx: f.ax * 3 - f.ay * s * 5, vy: f.ay * 3 + f.ax * s * 5, p: f.p, to: h ? h.o.p : -1, t: -i * 3 }); } return; }
    const h = lock(S, f, P), o = h && h.o;
    if (u.t === 'L') { const R = span(f, P), b = o ? null : hitbar(R), t = o ? 1 : blocked(S, f.x, f.y, f.x + f.ax * R, f.y + f.ay * R); ev(S, { e: 'beam', x: tip[0], y: tip[1], x2: o ? o.x : b ? b.x : f.x + f.ax * R * t, y2: o ? o.y : b ? b.y : f.y + f.ay * R * t, p: f.p, hit: o ? o.p : -1 }); if (o) hurt(S, o, P.dmg, f.x, f.y, f.p, 'L'); return; }
    if (u.t === 'A') { const R = span(f, P), t = o ? 1 : blocked(S, f.x, f.y, f.x + f.ax * R, f.y + f.ay * R); ev(S, { e: 'hook', x: tip[0], y: tip[1], x2: o ? o.x : f.x + f.ax * R * t, y2: o ? o.y : f.y + f.ay * R * t, p: f.p, hit: o ? o.p : -1 }); if (o) { const s = o.shield && (f.x - o.x) * o.ax + (f.y - o.y) * o.ay > .3 * h.d; hurt(S, o, P.dmg, f.x, f.y, f.p, 'A'); if (!s) { free(S, o); push(S, o, f.x - o.x, f.y - o.y, max(0, h.d - 2) * 1.02); o.stun = max(o.stun, 14); } } return; }
    if (u.t === 'T') { if (!o) { hitbar(span(f, P)); return ev(S, { e: 'zap', x: tip[0], y: tip[1], x2: f.x + f.ax * 3.4, y2: f.y + f.ay * 3.4, p: f.p, hit: -1 }); } const zap = (o, x, y, d) => { ev(S, { e: 'zap', x, y, x2: o.x, y2: o.y, p: f.p, hit: o.p }); hurt(S, o, d, x, y, f.p, 'T'); const v = min(2, o.e); o.e -= v; f.e = min(f.cap, f.e + v); }; zap(o, tip[0], tip[1], P.dmg); const n = foes(S, f).filter(q => q !== o && len(q.x - o.x, q.y - o.y) < 4).sort((a, b) => len(a.x - o.x, a.y - o.y) - len(b.x - o.x, b.y - o.y))[0]; if (n) zap(n, o.x, o.y, P.dmg * .6); return; }
    if (!o) { hitbar(span(f, P)); return ev(S, { e: 'miss', p: f.p, x: f.x + f.ax * 2, y: f.y + f.ay * 2, t: u.t }); }
    if (u.t === 'M') { hurt(S, o, P.dmg * pow, f.x, f.y, f.p, 'M', { rip: P.rip }); push(S, o, f.ax, f.ay, .7); ev(S, { e: 'smash', x: (f.x + o.x) / 2 + f.ax * .3, y: (f.y + o.y) / 2 + f.ay * .3, p: o.p }); return; }
    if (u.t === 'R') { hurt(S, o, P.dmg * pow, f.x, f.y, f.p, 'R', { over: 1 }); const firm = base(o); free(S, o); if (o.held >= 0) free(S, S.rob[o.held]); push(S, o, f.ax, f.ay, P.push * (firm ? .7 : 1)); if (!firm) { o.stun = max(o.stun, 50); o.flip = S.tick; } ev(S, { e: 'flip', p: o.p, x: o.x, y: o.y, firm }); return; }
    if (u.t === 'P') { hurt(S, o, P.dmg * pow, f.x, f.y, f.p, 'P'); if (o.held < 0 && f.held !== o.p) { free(S, f); free(S, o); f.hold = { p: o.p, t: 64, i: u.i }; o.held = f.p; ev(S, { e: 'grab', p: o.p, x: o.x, y: o.y }); } }
  }
  function grips(S) { // chi è preso segue chi lo tiene
    for (const f of S.rob) { const h = f.hold; if (!h) continue; const o = S.rob[h.p]; if (--h.t <= 0 || f.deadTick || o.deadTick || f.stun || !can(f, h.i)) { free(S, f); continue; } const tx = f.x + f.ax * 2.05, ty = f.y + f.ay * 2.05, k = o.mods.includes('J') ? .16 : .34; o.x += (tx - o.x) * k; o.y += (ty - o.y) * k; o.kx = o.ky = 0; if (f.to) turnTo(f, f.fx, f.fy, .12); if (len(o.x - f.x, o.y - f.y) > 3.4) free(S, f); }
  }
  function bodies(S) { // urti tra robot, contro muri, pilastri, bidoni
    const L = live(S), M = MAPS[S.map];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.jump || b.jump || a.held === b.p || b.held === a.p) continue; const dx = b.x - a.x, dy = b.y - a.y, d = len(dx, dy) || .01, m = RAD * 2 - d; if (m <= 0) continue; const nx = dx / d, ny = dy / d, A = a.w + (a.mods.includes('J') ? 40 : 0), B = b.w + (b.mods.includes('J') ? 40 : 0), t = B / (A + B); a.x -= nx * m * t; a.y -= ny * m * t; b.x += nx * m * (1 - t); b.y += ny * m * (1 - t);
      const va = (a.vx + a.kx) * nx + (a.vy + a.ky) * ny, vb = (b.vx + b.kx) * nx + (b.vy + b.ky) * ny, v = va - vb; if (v < 1.2) continue; const key = a.p * 4 + b.p; if (S['r' + key] > S.tick) continue; S['r' + key] = S.tick + 16; const horn = (f, s) => f.t[5] === 'H' && f.hp[5] > 0 && s * (f.ax * nx + f.ay * ny) > .3 ? 2.4 : [2, 3, 4].some(i => can(f, i) && PART[f.t[i]].dmg) ? 1 : 2, mate = a.team === b.team;
      ev(S, { e: 'bump', x: a.x + nx, y: a.y + ny, v }); const da = max(0, va) / (abs(va) + abs(vb) + .01), db = max(0, -vb) / (abs(va) + abs(vb) + .01), hit = max(0, v - 2) * 1.5; if (!mate) { if (da > .1) hurt(S, b, hit * da * horn(a, 1) * (A / 80), a.x, a.y, a.p, 'H'); if (db > .1) hurt(S, a, hit * db * horn(b, -1) * (B / 80), b.x, b.y, b.p, 'H'); } push(S, b, nx, ny, v * .17 * da * A / B); push(S, a, -nx, -ny, v * .17 * db * B / A);
    }
    for (const f of L) {
      if (f.jump) continue; for (const q of M.pil) { const dx = f.x - q.x, dy = f.y - q.y, d = len(dx, dy) || .01, m = q.r + RAD * .92 - d; if (m > 0) { const nx = dx / d, ny = dy / d, v = -(f.kx * nx + f.ky * ny); f.x += nx * m; f.y += ny * m; const s = f.vx * nx + f.vy * ny; if (s < 0) { const t = f.vx * -ny + f.vy * nx, way = (t >= 0 ? 1 : -1) * max(abs(t), abs(s) * .85); f.vx = -ny * way; f.vy = nx * way; } if (v > 0) { f.kx += nx * v * (q.b ? 2.1 : 1.2); f.ky += ny * v * (q.b ? 2.1 : 1.2); slam(S, f, v, q.x, q.y); if (q.b && v > 2) ev(S, { e: 'spring', x: q.x, y: q.y }); } } }
      const [x, y] = inside(f.x, f.y, RAD), dx = x - f.x, dy = y - f.y, l = len(dx, dy); if (l > .001) { const nx = dx / l, ny = dy / l, v = -(f.kx * nx + f.ky * ny); f.x = x; f.y = y; if (v > 0) { f.kx += nx * v * 1.25; f.ky += ny * v * 1.25; slam(S, f, v, f.x - nx * 2, f.y - ny * 2); } }
    }
    for (const b of S.bar) { for (const f of L) { if (f.jump) continue; const dx = b.x - f.x, dy = b.y - f.y, d = len(dx, dy) || .01, m = RAD + .45 - d; if (m > 0) { b.x += dx / d * m; b.y += dy / d * m; b.vx = (f.vx + f.kx) * .9; b.vy = (f.vy + f.ky) * .9; if (len(f.kx, f.ky) > 7 && !b.go) { b.go = 3; b.by = f.by; } } } b.x += b.vx * DT; b.y += b.vy * DT; b.vx *= .9; b.vy *= .9; [b.x, b.y] = clear(S, b.x, b.y, .45); }
  }
  const slam = (S, f, v, x, y) => { if (v < 5 || f.slam > S.tick) return; f.slam = S.tick + 14; ev(S, { e: 'slam', p: f.p, x: f.x, y: f.y, v }); const by = f.by >= 0 && S.tick - f.bt < 60 ? f.by : -1; hurt(S, f, min(13, (v - 3) * .95), x, y, by, 'H', { over: 1 }); };
  function flying(S) { // razzi, granate, mine, bidoni
    S.shells = S.shells.filter(s => { if (++s.t < s.T) return true; const P = PART[s.k]; boom(S, s.x1, s.y1, P.r, P.dmg, s.p, s.k, P.push); return false; });
    S.rk = S.rk.filter(s => {
      if (++s.t <= 0) return true; const o = s.to >= 0 && !S.rob[s.to].deadTick ? S.rob[s.to] : null, v = min(11, 4 + s.t * .3), l0 = len(s.vx, s.vy) || 1; let dx = s.vx / l0, dy = s.vy / l0; if (o) { const l = len(o.x - s.x, o.y - s.y) || 1; dx = (o.x - s.x) / l; dy = (o.y - s.y) / l; } s.vx += (dx * v - s.vx) * .13; s.vy += (dy * v - s.vy) * .13; s.x += s.vx * DT; s.y += s.vy * DT; const P = PART.z, me = S.rob[s.p];
      let bang = s.t > 66 || s.x < .2 || s.y < .2 || s.x > W - .2 || s.y > D - .2 || MAPS[S.map].pil.some(q => len(q.x - s.x, q.y - s.y) < q.r + .1); for (const f of S.rob) if (!f.deadTick && !f.jump && f.team !== me.team && len(f.x - s.x, f.y - s.y) < RAD + .15) bang = true; for (const b of S.bar) if (len(b.x - s.x, b.y - s.y) < .6) bang = true; if (bang) { const x = s.x - s.vx * .05, y = s.y - s.vy * .05; boom(S, x, y, P.r, P.dmg, s.p, 'z', .15); } return !bang;
    });
    const M = [], K = S.mines; S.mines = []; for (const m of K) { const me = S.rob[m.p]; if (!m.go && S.tick - m.at > 20 && S.rob.some(f => !f.deadTick && !f.jump && f.team !== me.team && !step_(f) && len(f.x - m.x, f.y - m.y) < 1.15)) m.go = 1; if (m.go && --m.go <= 0) M.push(m); else S.mines.push(m); } for (const m of M) boom(S, m.x, m.y, PART.m.r, PART.m.dmg, m.p, 'm', PART.m.push);
    const E = [], Q = S.bar; S.bar = []; for (const b of Q) if (b.go && --b.go <= 0) E.push(b); else S.bar.push(b); for (const b of E) boom(S, b.x, b.y, 2.2, 28, b.by, 'O', 1.8);
  }
  function traps(S) {
    const M = MAPS[S.map], { k, q, ph } = S.turn, on = ph === 'go'; for (const f of live(S)) {
      if (f.jump) continue; const by = f.by >= 0 && S.tick - f.bt < 70 ? f.by : -1;
      if (!hover(f)) for (const h of M.pit) if (len(f.x - h.x, f.y - h.y) < h.r - .45) { f.how = 'pit'; f.hp[1] = 0; f.fall = [h.x, h.y]; if (by >= 0) S.rob[by].hit = 1; ev(S, { e: 'fall', p: f.p, x: f.x, y: f.y, px: h.x, py: h.y }); break; }
      if (on && !step_(f)) for (const h of M.fire) if (h.k === k && q >= 8 && q < 42 && abs(f.x - h.x) < 1.35 && abs(f.y - h.y) < 1.35) { hurt(S, f, .42, f.x - f.ax, f.y - f.ay, by, 'f', { area: 1 }); f.heat = min(140, f.heat + .7); }
      if (on) for (const h of M.press) if (h.k === k && q === 34 && abs(f.x - h.x) < 1.6 && abs(f.y - h.y) < 1.6) { hurt(S, f, 33, f.x + f.ax, f.y + f.ay, by, 'p', { area: 1 }); f.stun = max(f.stun, 34); ev(S, { e: 'crush', p: f.p, x: f.x, y: f.y }); }
      for (const h of M.saw) if (len(f.x - h.x, f.y - h.y) < 1.95) { hurt(S, f, 4, h.x, h.y, by, 's', { over: 1 }); push(S, f, h.s, (f.y - h.y) * .5, .55); ev(S, { e: 'grind', x: h.x + h.s * .8, y: h.y, p: f.p }); }
      if (S.edge && on && q % 12 === 6 && (f.x < S.edge + .5 || f.x > W - S.edge - .5 || f.y < S.edge * .55 + .5 || f.y > D - S.edge * .55 - .5)) { hurt(S, f, 4.5, f.x < 11 ? 0 : W, f.y, by, 'x', { over: 1 }); ev(S, { e: 'fence', p: f.p, x: f.x, y: f.y }); }
    } if (on && q === 34) for (const h of M.press) if (h.k === k) { ev(S, { e: 'press', x: h.x, y: h.y }); for (const b of S.bar) if (abs(b.x - h.x) < 1.4 && abs(b.y - h.y) < 1.4) b.go = 1; }
    for (const l of S.loot) if (!l.got && S.tick - l.at > 40) for (const f of live(S)) if (!f.jump && len(f.x - l.x, f.y - l.y) < 1.25) { take(S, f, l); break; } S.loot = S.loot.filter(l => !l.got);
  }
  function take(S, f, l) { // raccogliere un pezzo: se il posto è libero si monta, altrimenti serve da ricambio
    l.got = 1; const j = l.i === 4 ? [4] : [2, 3], k = j.find(i => f.t[i] === '.' || !(f.hp[i] > 0)); if (k !== undefined) { f.t[k] = l.t; f.max[k] = PART[l.t].hp; f.hp[k] = f.max[k] * .6; ev(S, { e: 'loot', p: f.p, x: f.x, y: f.y, t: l.t, i: k }); return; }
    let w = 1; for (let i = 0; i < 6; i++) if (f.hp[i] > 0 && f.hp[i] / f.max[i] < f.hp[w] / f.max[w]) w = i; f.hp[w] = min(f.max[w], f.hp[w] + 16); ev(S, { e: 'loot', p: f.p, x: f.x, y: f.y, t: l.t, i: -1 });
  }
  function kill(S) {
    for (const f of S.rob) if (!f.deadTick && f.hp[1] <= .01) { f.deadTick = S.tick; f.hp[1] = 0; f.shield = 0; free(S, f); if (f.held >= 0) free(S, S.rob[f.held]); const by = f.by >= 0 && S.tick - f.bt < 90 ? f.by : -1; if (by >= 0) S.st[by].o++; ev(S, { e: 'dead', p: f.p, x: f.x, y: f.y, how: f.how, by }); if (f.how !== 'pit') boom(S, f.x, f.y, f.t[1] === 'e' ? 3.2 : 2.4, f.t[1] === 'e' ? 26 : 12, f.p, 'K', 1.2); }
    if (S.over) return; const teams = [...new Set(live(S).map(f => f.team))]; if (teams.length > 1) return; if (S.end === undefined) { S.end = S.tick + 14; return; } if (S.tick < S.end) return; // un attimo in più: se muoiono insieme è pareggio
    S.over = S.tick; S.tie = !teams.length; const key = f => f.deadTick ? S.tie && f.deadTick > S.end - 16 ? 1e8 : f.deadTick : 1e9; S.ranks = S.mode === 't' ? S.rob.map(f => S.tie || f.team === teams[0] ? 0 : 1) : S.rob.map(f => S.rob.filter(o => key(o) > key(f)).length); S.turn.ph = 'end'; S.turn.all = [];
  }

  function step(S, cmds) {
    const T = S.turn; if (cmds) for (const c of cmds) act(S, c[1], c[2], c[3], c[4]); S.tick++; if (S.over) { if (T.ph === 'end') flying(S); return; }
    if (T.ph === 'intro') { if (--T.t <= 0) plan(S); return; }
    if (T.ph === 'play') { T.all = live(S).filter(f => !f.ok).map(f => f.p); T.t--; if (!T.all.length || T.t <= 0) { if (T.all.length) ev(S, { e: 'late' }); T.all = []; T.ph = 'go'; T.k = T.q = T.t = 0; ev(S, { e: 'fire' }); } return; }
    if (T.ph === 'go') { if (T.q === 0) begin(S); const L = live(S); for (const f of L) drive(S, f); grips(S); bodies(S); for (const f of L) weapon(S, f); flying(S); traps(S); kill(S); if (S.over) return; if (++T.q >= SL) { for (const f of S.rob) if (f.hit) { S.st[f.p].h++; f.hit = 0; } T.q = 0; if (++T.k >= NS) { T.ph = 'rest'; T.t = 0; } } return; }
    T.t++; for (const f of live(S)) { f.to = f.use = null; f.shield = 0; drive(S, f); } grips(S); bodies(S); flying(S); traps(S); kill(S); if (S.over) return; // le ultime cose in volo finiscono la corsa
    if (T.t > REST && !S.shells.length && !S.rk.length && !S.rob.some(f => !f.deadTick && (f.jump || abs(f.kx) + abs(f.ky) > .6)) || T.t > 110) { for (const f of S.rob) free(S, f); if (T.n >= 12) { const L = live(S), top = max(...L.map(f => f.hp[1])), d = min(9 * (T.n - 11), top - 1); for (const f of L) { f.hp[1] = max(0, f.hp[1] - d); ev(S, { e: 'fence', p: f.p, x: f.x, y: f.y }); } } kill(S); if (!S.over && S.end === undefined) plan(S); }
  }
  // Come andrebbe il round con questi programmi? Copia lo stato e lo fa correre: serve all'anteprima di chi gioca e ai bot
  function peek(S, plans, each) {
    const C = structuredClone({ ...S, ev: [] }); C.mute = 1; C.rob.forEach((o, p) => { o.plan = plans[p] ? structuredClone(plans[p]) : [null, null, null]; }); /* chi non ha un programma dichiarato resta fermo: quello vero è segreto */ C.turn.ph = 'go'; C.turn.k = C.turn.q = 0; C.turn.t = 0; C.turn.all = []; for (let i = 0; i < NS * SL + 40 && !C.over && C.turn.ph !== 'play'; i++) { step(C); if (each) each(C); } return C;
  }
  return { TPS, DT, W, D, CUT, SL, NS, RAD, CAP, HOT, COOL, SHRINK, PLAN, FIRST, LEN, KIND, SLOTS, PART, CATS, RULES, MAPS, PRESETS, FAR, check, fit, create, step, peek, pack, unpack, foes, live, can, total, span, wide, reach, hover, costOf, heatOf, blocked, clear, inside, lock, len };
};
const RSIM = RSIM_SRC();
// Impronta delle regole: chi ha una versione diversa della pagina viene avvisato invece di giocare una partita diversa
RSIM.VER = (() => { let h = 7; for (const c of String(RSIM_SRC)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return 'b' + h.toString(36); })();

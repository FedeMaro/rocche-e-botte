// Covo Kart, il motore: corsa dal vivo a 60 tick al secondo, sei kart in pista (chi gioca più le comparse guidate dal computer). Solo + - * / e radici: uguale su ogni telefono (vedi CONTRATTO.md).
// Assi: x destra, z verso chi guarda, y in su. Direzione = coppia (hx, hz) di lunghezza 1; destra = (-hz, hx). Niente angoli, niente seni: girare di poco = sommare un pezzetto di destra e rimettere la lunghezza a 1.
// Il gas è automatico. Il kart ha un muso (hx, hz) e una velocità vera (vx, vz): in strada la seconda insegue il primo, in derapata resta di traverso. Numeri di partenza da @zaisma/kart (MIT).
const KSIM_SRC = () => {
  const { sqrt, min, max, abs, floor, ceil, round } = Math, TPS = 60, DT = 1 / 60, PASSO = 2, CAMPO = 6, TIME = 60 * 240, STERZO = 16, KEYS = { DERAPA: 1, OGGETTO: 2, FRENO: 4, DIETRO: 8 };
  const TOP = 25, ERBA = 13.5, G = 24, CARICA = [48, 102, 168], SPINTA = [36, 66, 102], FORZA = [0, 3, 4, 5.5], LARGO = .9, TORNA = 45; // velocità massima, sull'erba, gravità, tick di carica, tick di turbo, m/s in più del turbo, mezza larghezza di un kart, tick appeso al drone
  const RULES = [{ name: 'Nessuna', info: '' }, { name: 'Solo noi', info: 'In pista solo chi gioca, senza comparse.' }], MAPS = KPISTE.map(p => ({ name: p.name, info: p.info }));
  // vel, acc, ten, peso: da 1 a 5, come li mostra il garage. Le differenze vere sono piccole (vedi fisico)
  const KARTS = {
    a: { name: 'Classico', info: 'Fa tutto bene: il kart per cominciare.', vel: 3, acc: 3, ten: 3, peso: 3 }, b: { name: 'Saetta', info: 'Veloce sul dritto, va accompagnato in curva.', vel: 4, acc: 3, ten: 2, peso: 2 }, c: { name: 'Carretto', info: 'Di legno e leggero: riparte subito.', vel: 2, acc: 5, ten: 4, peso: 2 },
    d: { name: 'Bolide', info: 'Punta alta, partenze pigre.', vel: 5, acc: 1, ten: 3, peso: 4 }, e: { name: 'Cinghiale', info: 'Pesante: negli urti si sposta l’altro, e sull’erba tiene.', vel: 3, acc: 3, ten: 4, peso: 5 }, f: { name: 'Zanzara', info: 'Scatta come un grillo, ma vola via se la toccano.', vel: 4, acc: 4, ten: 2, peso: 1 }
  };
  const PILOTI = { a: { name: 'Treocchi', peso: 3 }, b: { name: 'Ciclope', peso: 2 }, c: { name: 'Dormiglione', peso: 3 }, d: { name: 'Gatto', peso: 2 }, e: { name: 'Volpe', peso: 2 }, f: { name: 'Carlino', peso: 3 }, g: { name: 'Rana', peso: 1 }, h: { name: 'Shiba', peso: 3 }, i: { name: 'Yeti', peso: 5 }, j: { name: 'Ninja', peso: 2 }, k: { name: 'Mago', peso: 4 }, l: { name: 'Fantasma', peso: 1 } };
  const OGGETTI = {
    t: { name: 'Turbo', info: 'Una spinta forte per un secondo e mezzo.' }, b: { name: 'Buccia', info: 'Resta a terra dietro di te. Con Dietro la lanci davanti.' }, p: { name: 'Palla', info: 'Rotola dritta e rimbalza sui bordi. Con Dietro parte all’indietro.' }, r: { name: 'Razzo', info: 'Segue la strada e colpisce chi ti precede.' },
    s: { name: 'Bolla', info: 'Ti protegge da un colpo per otto secondi.' }, i: { name: 'Inchiostro', info: 'Macchia lo schermo di chi è davanti.' }, f: { name: 'Fulmine', info: 'Gli altri diventano piccoli e lenti e perdono l’oggetto.' }, g: { name: 'Super carica', info: 'Sei secondi veloce e invincibile: chi tocchi vola via.' }
  };
  const PRESETS = [{ name: 'Classico', s: 'aa0' }, { name: 'Saetta', s: 'be1' }, { name: 'Carretto', s: 'cd2' }, { name: 'Bolide', s: 'dh3' }, { name: 'Cinghiale', s: 'ei4' }, { name: 'Zanzara', s: 'fg5' }];
  const len = (x, y) => sqrt(x * x + y * y), clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = S => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return (S.rs >>> 8) / 16777216; }, ev = (S, e) => { S.ev.push(e); };
  const check = s => ({ ok: typeof s === 'string' && /^[a-f][a-l][0-7]$/.test(s) }), amici = (a, b) => a.team >= 0 && a.team === b.team;
  const fisico = s => { const k = KARTS[s[0]], p = PILOTI[s[1]]; return { top: TOP * (1 + (k.vel - 3) * .004 + (k.peso - 3) * .0012), acc: 15 * (1 + (k.acc - 3) * .1), ten: 1 + (k.ten - 3) * .035, peso: 1 + (k.peso - 3) * .13 + (p.peso - 3) * .04 }; }; // da scelta del garage a numeri di guida

  // ---- pista: dai punti a campioni ogni PASSO metri. Si calcola una volta sola e non sta nello stato
  const fatte = {};
  // da una lista di punti [x, z, ...] chiusa a campioni alla stessa distanza uno dall'altro
  function passi(F, passo) {
    const m = F.length, S = [0]; for (let i = 0; i < m; i++) { const a = F[i], b = F[(i + 1) % m]; S.push(S[i] + len(b[0] - a[0], b[1] - a[1])); } const N = round(S[m] / passo), R = [];
    for (let i = 0, j = 0; i < N; i++) { const s = i * S[m] / N; while (S[j + 1] < s) j++; const q = (s - S[j]) / (S[j + 1] - S[j] || 1), a = F[j], b = F[(j + 1) % m]; R.push(a.map((v, k) => v + (b[k] - v) * q)); } return [R, S[m]];
  }
  function pista(k) {
    if (fatte[k]) return fatte[k]; const D = KPISTE[k], P = D.punti.map(p => [p[0], p[1], p[2], p[3], p[4] ?? D.prato, p[5] ?? p[4] ?? D.prato]), n = P.length, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); let F = [], L;
    for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; for (let j = 0; j < 40; j++) F.push(b.map((_, q) => cr(a[q], b[q], c[q], d[q], j / 40))); }
    [F] = passi(F, PASSO); for (let g = 0; g < (D.liscia ?? 12); g++) F = F.map((b, i) => { const a = F[(i + F.length - 1) % F.length], c = F[(i + 1) % F.length]; return b.map((v, q) => (a[q] + 2 * v + c[q]) / 4); }); [F, L] = passi(F, PASSO); // qualche passata di lima: curve tonde, senza spigoli tra un punto e l'altro
    const N = F.length, col = q => F.map(p => p[q]), T = { k, N, L, passo: L / N, x: col(0), z: col(1), y: col(2), w: col(3), sx: col(4), dx: col(5), tx: [], tz: [], cv: [], f: F.map(() => ''), giri: D.giri, prato: D.prato, tema: D.tema, casse: [], turbo: [], ostacoli: [], posti: [], qui: F.map(() => null) };
    for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, x = T.x[b] - T.x[a], z = T.z[b] - T.z[a], l = len(x, z); T.tx.push(x / l); T.tz.push(z / l); }
    for (let i = 0; i < N; i++) { const a = (i + N - 2) % N, b = (i + 2) % N; T.cv.push((T.tx[a] * T.tz[b] - T.tz[a] * T.tx[b]) / (4 * T.passo)); } // curvatura (1 / raggio), positiva verso destra
    for (const [u, su, al, vu] of D.rampe || []) { const a = round(u * N), m = round(su / T.passo), v = round((vu || 0) / T.passo); for (let j = 0; j <= m; j++) { const i = (a + j) % N; T.y[i] += al * j / m; T.f[i] = 'r'; } for (let j = 1; j <= v; j++) T.f[(a + m + j) % N] = 'v'; } // rampa larga quanto la strada; dopo, se serve, il vuoto
    const at = (u, d, o) => { const i = round(u * N) % N; return { i, d, x: T.x[i] - T.tz[i] * d, z: T.z[i] + T.tx[i] * d, y: T.y[i], ...o }; };
    for (const [u, c, d = 0] of D.casse) for (let j = 0; j < c; j++) T.casse.push(at(u, d + (j - (c - 1) / 2) * 2.7)); for (const [u, d] of D.turbo) T.turbo.push(at(u, d, { w: 3.6, l: 4.8 })); for (const [t, u, d, r] of D.ostacoli || []) T.ostacoli.push(at(u, d, { t, r })); for (const o of D.posti || []) T.posti.push({ ...at(o.u, o.d), ...o });
    for (const [c, L] of [['c', T.casse], ['t', T.turbo], ['o', T.ostacoli]]) L.forEach((o, j) => { const r = 2 + ceil((o.r || 0) / T.passo); for (let q = -r; q <= r; q++) { const i = (o.i + q + N) % N; T.qui[i] = T.qui[i] || { c: [], t: [], o: [] }; T.qui[i][c].push(j); } }); // cosa c'è vicino a ogni campione: il motore guarda solo lì
    // scorciatoia: ogni campione tiene la sabbia fino a metà strada con quelli di fronte. vr = da qui si passa di là (niente muro a destra)
    if (D.taglio) { const [a, b] = D.taglio.map(u => round(u * N)); T.taglio = [a, b]; T.vr = F.map(() => 0); for (let i = a; i <= b; i++) { const fin = T.w[i] + T.dx[i]; let d = T.w[i]; for (; d < fin; d += .25) { const x = T.x[i] - T.tz[i] * d, z = T.z[i] + T.tx[i] * d; if (abs(vicino(T, x, z, i) - i) > 2) { T.vr[i] = 1; break; } } T.dx[i] = max(1, d - T.w[i]); } }
    linea(T); return fatte[k] = T;
  }
  // Traiettoria dei piloti del computer: una striscia elastica che si tende tra i bordi della strada, prima a maglie larghe e poi strette. lin = metri dal centro, lk = curvatura
  function linea(T) {
    const N = T.N, l = T.lin = T.x.map(() => 0), X = T.x.slice(), Z = T.z.slice();
    for (const k of [24, 12, 6, 3]) for (let g = 0; g < 150; g++) for (let i = 0; i < N; i++) { const a = (i + N - k) % N, b = (i + k) % N, c = (i + N - 2 * k) % N, d = (i + 2 * k) % N, x = (4 * (X[a] + X[b]) - X[c] - X[d]) / 6 - X[i], z = (4 * (Z[a] + Z[b]) - Z[c] - Z[d]) / 6 - Z[i], m = T.w[i] - 3.3; l[i] = clamp(l[i] + (-x * T.tz[i] + z * T.tx[i]) * 1.3, -m, m); X[i] = T.x[i] - T.tz[i] * l[i]; Z[i] = T.z[i] + T.tx[i] * l[i]; }
    T.lk = l.map((_, i) => { const a = (i + N - 3) % N, b = (i + 3) % N, x = X[i] - X[a], z = Z[i] - Z[a], u = X[b] - X[i], v = Z[b] - Z[i], p = len(x, z), q = len(u, v); return (x * v - z * u) / (p * q) * 2 / (p + q); });
  }
  function vicino(T, x, z, i) { let b = i, e = 1e9; for (let j = T.taglio[0]; j <= T.taglio[1]; j++) { const u = x - T.x[j], v = z - T.z[j], q = u * u + v * v; if (q < e) { e = q; b = j; } } return b; } // campione più vicino dentro la scorciatoia
  const qui = { y: 0, w: 0, sx: 0, dx: 0 }; // appunti di dove(): quota, mezza strada e bordi nel punto esatto. Non è stato: si riscrive sempre prima di leggerlo
  function dove(T, f) { // campione appena passato (f.i), metri dal centro (f.d), strada fatta (f.prog). Si cerca solo lì vicino: un ponte sopra la strada non confonde
    const N = T.N, su = i => (f.x - T.x[i]) * T.tx[i] + (f.z - T.z[i]) * T.tz[i]; let i = f.i; if (T.taglio && i >= T.taglio[0] && i <= T.taglio[1] && f.d > T.w[i] + 1) i = vicino(T, f.x, f.z, i); let a = su(i), j = i, b = 0; // nella scorciatoia si può saltare dall'altra parte della curva
    for (let k = 0; k < 9; k++) if (a < 0) { j = i; b = a; if (--i < 0) { i = N - 1; f.giro--; } a = su(i); if (a >= 0) break; } else { j = i + 1 === N ? 0 : i + 1; b = su(j); if (b < 0) break; i = j; a = b; if (!i) f.giro++; }
    const q = a >= 0 && b < 0 ? a / (a - b) : 0, mix = L => L[i] + (L[j] - L[i]) * q, di = (f.z - T.z[i]) * T.tx[i] - (f.x - T.x[i]) * T.tz[i], dj = (f.z - T.z[j]) * T.tx[j] - (f.x - T.x[j]) * T.tz[j];
    f.i = i; f.d = di + (dj - di) * q; f.prog = f.giro * N + i + q; qui.w = mix(T.w); qui.sx = mix(T.sx); qui.dx = mix(T.dx); return qui.y = mix(T.y);
  }

  // ---- partita
  const LETTERE = 'abcdefghijkl';
  function create(su, seed, map = 0, rule = 0, mode = 'm') {
    const n = su.length, T = pista(map), S = { tick: 0, W: 100, n, map, rule, mode, rs: (seed >>> 0) || 1, su: su.slice(), kar: [], cose: [], casse: T.casse.map(() => 0), ev: [], id: 1, via: 0, ful: 0, over: 0, ranks: null, tie: false, primo: 0, st: su.map(() => ({ s: 0, g: 0, t: 0, h: 0, d: 0, v: 0, o: 0 })), turn: { p: -1, ph: 'intro', n: 1, t: 300 } };
    const tot = rule === 1 ? n : max(n, CAMPO), posti = Array.from({ length: tot }, (_, i) => i); for (let i = tot - 1; i > 0; i--) { const j = floor(rnd(S) * (i + 1)); [posti[i], posti[j]] = [posti[j], posti[i]]; }
    const presi = su.map(s => [s, LETTERE.indexOf(s[1]), +s[2]]), libero = (q, m) => { let i = floor(rnd(S) * m); while (presi.some(o => o[q] === i)) i = (i + 1) % m; presi.push(q === 1 ? ['', i, -1] : ['', -1, i]); return i; }, scala = floor(rnd(S) * 4); // comparse: piloti e colori mai ripetuti, e bravura a gradini, così chi comincia ha qualcuno da superare
    for (let p = 0; p < tot; p++) {
      const s = p < n ? su[p] : 'abcdef'[floor(rnd(S) * 6)] + LETTERE[libero(1, 12)] + libero(2, 8), g = posti[p], i = T.N - 3 - g, d = g % 2 ? 2.6 : -2.6, x = T.x[i] - T.tz[i] * d, z = T.z[i] + T.tx[i] * d;
      S.kar.push({ p, cpu: p >= n ? 1 : 0, team: mode === 't' && p < n ? p % 2 : -1, s, ...fisico(s), x, y: T.y[i], z, hx: T.tx[i], hz: T.tz[i], px: x, py: T.y[i], pz: z, phx: T.tx[i], phz: T.tz[i], v: 0, vx: 0, vz: 0, vy: 0, aria: 0, hop: 0, acr: 0,
        st: 0, inp: 0, vol: 0, pr: 0, der: 0, sl: 0, att: 0, car: 0, liv: 0, turbo: 0, tl: 0, piu: 0, sci: 0, fuori: 0, raz: 0, urt: 0, fer: 0, ela: 0, i, d, giro: -1, gm: -1, prog: 0, pos: g + 1, fine: 0, best: 0, lt: 0,
        ogg: '', oq: 0, rul: 0, bol: 0, fur: 0, pic: 0, ink: 0, ko: 0, inv: 0, cad: 0, tic: rnd(S), lv: p < n ? 1 : .1 + (p - n + scala) % 4 * .35 + rnd(S) * .3 }); // tic = carattere del pilota (0..1), lv = bravura delle comparse, ela = elastico delle comparse
    }
    for (const f of S.kar) dove(T, f); return S;
  }
  // Copia svelta: la previsione ne fa una a ogni notizia
  const copy = S => ({ ...S, su: S.su.slice(), ev: [], kar: S.kar.map(f => ({ ...f })), cose: S.cose.map(f => ({ ...f })), casse: S.casse.slice(), ranks: S.ranks && S.ranks.slice(), st: S.st.map(s => ({ ...s })), turn: { ...S.turn } });

  // ---- guida
  const VO = 2.6, VK = .046, VM = 1.45, DB = 1.25, DV = .8, DF = 1, MORBIDO = .8; // volante: rad/s da fermo, quanto cala con la velocità, il minimo; derapata: quanto gira da sola, quanto stringe e quanto allarga il volante; MORBIDO: 1 = risposta dritta
  const volta = v => { const a = abs(v); return a < 7 ? .326 * a : max(VM, VO - VK * a); }; // quanto può girare (rad/s) a volante tutto girato: piano si gira stretto, forte si gira largo
  const piega = s => s * (MORBIDO + (1 - MORBIDO) * abs(s)), spiega = s => (sqrt(MORBIDO * MORBIDO + 4 * (1 - MORBIDO) * s) - MORBIDO) / (2 - 2 * MORBIDO); // dal volante alla curva e ritorno
  function gira(f, g) { const x = f.hx - f.hz * g, z = f.hz + f.hx * g, l = len(x, z); f.hx = x / l; f.hz = z / l; }
  function spinge(S, f, t, l, w) { const q = w === 't' ? 10 : FORZA[l]; f.tl = f.turbo > 0 ? max(f.tl, l) : l; f.piu = f.turbo > 0 ? max(f.piu, q) : q; f.turbo = max(f.turbo, t); ev(S, { e: 'turbo', p: f.p, l, w }); }
  function molla(S, f) { // fine della derapata: la carica diventa turbo
    if (f.liv && !f.ko) { spinge(S, f, SPINTA[f.liv - 1], f.liv, 'd'); if (!f.cpu) S.st[f.p].d++; } f.der = f.car = f.liv = f.att = 0;
  }
  function cade(S, T, f) { // giù nel vuoto, poi il drone lo posa oltre la buca
    f.cad--; if (f.cad > TORNA) { f.vy -= G * DT; f.y += f.vy * DT; f.x += f.vx * DT; f.z += f.vz * DT; f.vx *= .97; f.vz *= .97; return; }
    if (f.cad === TORNA) { let i = f.i; for (let q = 0; T.f[i] || q < 3; i = (i + 1) % T.N, q += T.f[i] ? 0 : 1) if (i === T.N - 1) f.giro++; f.i = i; f.d = clamp(f.d, 2 - T.w[i], T.w[i] - 2); f.x = T.x[i] - T.tz[i] * f.d; f.z = T.z[i] + T.tx[i] * f.d; f.hx = T.tx[i]; f.hz = T.tz[i]; f.v = f.vx = f.vz = f.vy = f.sl = 0; dove(T, f); f.px = f.x; f.pz = f.z; f.phx = f.hx; f.phz = f.hz; f.py = T.y[i] + 6; }
    f.y = T.y[f.i] + 6 * f.cad / TORNA; if (!f.cad) { f.aria = f.hop = f.acr = 0; f.inv = 60; ev(S, { e: 'torna', p: f.p }); }
  }
  // Contro un bordo o un ostacolo: (nx, nz) punta fuori. Si perde la spinta contro, non quella lungo il bordo, e il muso si gira da solo verso la strada: si scivola via, non ci si pianta
  function sbatte(S, T, f, nx, nz, rim) {
    const n = f.vx * nx + f.vz * nz; if (n > 0) { const k = 1 - .2 * min(1, n / 14); f.vx = (f.vx - nx * n) * k - nx * n * rim; f.vz = (f.vz - nz * n) * k - nz * n * rim; if (n > 7) f.der = f.car = f.liv = 0; if (n > 1.5 && !f.urt) { f.urt = 15; ev(S, { e: 'urto', p: f.p, o: -1, f: min(1, n / 15) }); } }
    const m = f.hx * nx + f.hz * nz; if (m > 0 && !(f.inp & KEYS.FRENO)) { const x = f.hx - nx * m * .14 + T.tx[f.i] * .015, z = f.hz - nz * m * .14 + T.tz[f.i] * .015, l = len(x, z); f.hx = x / l; f.hz = z / l; }
  }
  const TEMPI = ['inv', 'bol', 'fur', 'pic', 'ink', 'urt', 'att'];
  function guida(S, T, f) { // un tick di un kart
    f.px = f.x; f.py = f.y; f.pz = f.z; f.phx = f.hx; f.phz = f.hz; for (const k of TEMPI) if (f[k] > 0) f[k]--; if (f.cad) return cade(S, T, f);
    if (f.ogg) f.oq++; if (f.rul && !--f.rul) { f.ogg = sorte(S, f); f.oq = 0; ev(S, { e: 'ogg', p: f.p, t: f.ogg }); }
    const Q = S.turn, K = KEYS, corre = Q.ph !== 'intro', preme = f.pr & K.DERAPA, tiene = f.inp & K.DERAPA; f.st += clamp((f.vol / STERZO - f.st) * .36, -.16, .16); if (abs(f.st) < .004) f.st = 0;
    // partenza: chi preme Derapa nell'attimo del via parte a razzo, chi ha troppa fretta tossisce. raz: 1 pronto, -1 falsa, sotto -1 tick di motore spento
    if (!corre) { if (preme && Q.t <= 75 && !f.raz) { f.raz = Q.t <= 12 ? 1 : -1; if (f.raz < 0) ev(S, { e: 'falsa', p: f.p }); } return; }
    if (S.tick - S.via <= 8 && !f.fine) { if (f.raz === 1 || preme && !f.raz) { f.raz = 2; spinge(S, f, 66, 2, 'v'); } else if (f.raz === -1) f.raz = -45; } if (f.raz < -1) f.raz++;
    const volo = f.aria && !f.hop, giu = f.ko > 0, fuori = !f.aria && abs(f.d) > T.w[f.i] + .3; f.fuori = fuori ? 1 : 0; if (f.turbo > 0 && !--f.turbo) f.tl = 0; if (f.ko) f.ko--;
    let vf = f.vx * f.hx + f.vz * f.hz, vs; const va = abs(vf), frena = f.inp & K.FRENO && !f.fine;
    // derapata: saltello, poi finché si tiene premuto basta un filo di volante per scegliere il lato
    if (preme && !giu && !f.fine) { if (volo) { if (f.aria > 5 && !f.acr) { f.acr = 1; ev(S, { e: 'acro', p: f.p }); } } else if (vf > 4 && !f.aria) { f.vy = 3; f.aria = f.hop = 1; f.att = 30; ev(S, { e: 'saltello', p: f.p }); } }
    if (f.att && tiene && !giu) f.att = 30; if (!f.der && f.att && tiene && vf > 9 && abs(f.st) > .1 && !volo) { f.der = f.st > 0 ? 1 : -1; f.att = f.car = f.liv = 0; ev(S, { e: 'derapa', p: f.p }); }
    if (f.der) { if (!tiene || vf < 7 || giu) molla(S, f); else if (!volo && !fuori) { f.car++; if (f.liv < 3 && f.car >= CARICA[f.liv]) { f.liv++; ev(S, { e: 'carica', p: f.p, l: f.liv }); } } }
    if (f.pr & K.OGGETTO && f.ogg && !giu && !f.fine) usa(S, T, f);
    // volante: curva dolce al centro, piena in fondo. In derapata il kart gira da solo verso il suo lato e il volante stringe o allarga
    const s = piega(f.st), sl = f.sl, dentro = f.st * f.der; let w = f.der ? f.der * (DB + (dentro > 0 ? DV : DF) * dentro) * clamp(va / 20, .6, 1) : s * volta(vf) * (vf < 0 ? -1 : 1); w *= f.ten; if (giu) w = 0; else if (volo) w *= .45; else if (fuori) w *= .9;
    f.sl += ((f.der ? f.der * (.4 + .12 * dentro) : 0) - f.sl) * (f.der ? .14 : .1); gira(f, w * DT + (f.sl - sl) * (f.der ? 1 : .75)); // sl: di quanto il muso è girato rispetto a dove si va davvero
    // motore
    const forza = f.fur ? max(6.5, f.turbo ? f.piu : 0) : f.turbo ? f.piu : 0, top = (forza ? f.top + forza : fuori ? ERBA * f.ten : f.top * (f.der ? (1 - .03 * max(0, dentro)) * (1 - f.sl * f.sl / 2) : 1 - .05 * s * s)) * (f.pic ? .7 : 1) * (f.fine ? .7 : 1) * (1 + f.ela * .05);
    vf = f.vx * f.hx + f.vz * f.hz; vs = f.vz * f.hx - f.vx * f.hz;
    if (!volo) {
      const sp = vf * vf + vs * vs, v1 = -f.sl * sqrt(sp), pr = giu ? .03 : f.der ? .3 : fuori ? .1 : .2; vs += (v1 - vs) * pr; if (vf > 3 && !giu) vf += (sqrt(max(0, sp - vs * vs)) - vf) * .9; // girando la velocità cambia verso, non si perde
      if (giu) vf *= .962; else if (f.raz < -1) vf *= .9; else if (frena) vf = vf > .5 ? max(0, vf - 30 * DT) : max(-7, vf - 12 * DT); else if (vf < top) vf = min(top, vf + (forza ? 34 : f.acc * (vf < 0 ? 2 : 1.13 - vf / f.top)) * DT); else vf = max(top, vf - (fuori ? 20 : 12) * DT);
    }
    f.vx = f.hx * vf - f.hz * vs; f.vz = f.hz * vf + f.hx * vs; f.x += f.vx * DT; f.z += f.vz * DT; const prima = T.f[f.i], y = dove(T, f), vuoto = T.f[f.i] === 'v';
    // bordi
    const lim = f.d > 0 ? qui.w + qui.dx - LARGO : qui.w + qui.sx - LARGO; if (abs(f.d) > lim && !(f.d > 0 && T.vr && T.vr[f.i])) { const e = min(.35, abs(f.d) - lim), q = f.d > 0 ? 1 : -1, nx = -T.tz[f.i] * q, nz = T.tx[f.i] * q; f.x -= nx * e; f.z -= nz * e; f.d -= e * q; sbatte(S, T, f, nx, nz, .15); }
    // su e giù: a terra si segue la strada; se manca sotto (rampa, vuoto) si vola
    if (!f.aria) { if (vuoto || y < f.y - .16) { f.aria = 1; f.hop = f.acr = 0; f.vy = prima === 'r' ? clamp(.28 * vf, 2, 8.5) : max(-3, f.vy); if (f.der) molla(S, f); ev(S, { e: 'volo', p: f.p }); } else { f.vy = (y - f.y) * TPS; f.y = y; } }
    else {
      f.aria++; f.vy -= G * DT; f.y += f.vy * DT;
      if (vuoto) { if (f.y < y) f.hop = 0; if (f.y < y - .9) { f.cad = 2 * TORNA; f.der = f.car = f.liv = f.turbo = f.ko = 0; ev(S, { e: 'cade', p: f.p }); return; } }
      else if (f.y <= y) { if (!f.hop) { ev(S, { e: 'atterra', p: f.p, f: clamp(-f.vy / 14, 0, 1) }); if (f.acr && !giu) spinge(S, f, 40, 1, 'r'); } f.y = y; f.vy = 0; f.aria = f.hop = f.acr = 0; }
    }
    f.v = f.vx * f.hx + f.vz * f.hz; if (f.v < 1.5 && !f.ko) { if (++f.fer > 130) f.fer = 0; } else if (f.v > 3) f.fer = 0; // fer: da quanto è fermo (lo leggono i piloti del computer)
    const C = T.qui[f.i]; if (C) incontra(S, T, f, C);
  }
  const PRESA = 4.9, TORNANO = 45; // casse: distanza di presa al quadrato (le file coprono quasi tutta la strada) e tick prima che ricompaiano
  function incontra(S, T, f, C) { // casse, strisce turbo e ostacoli vicini a questo campione
    for (const j of C.c) if (!S.casse[j]) { const o = T.casse[j], x = f.x - o.x, z = f.z - o.z; if (x * x + z * z < PRESA && f.y < o.y + 2.6) { S.casse[j] = TORNANO; ev(S, { e: 'cassa', p: f.p, j }); if (!f.ogg && !f.rul && !f.fine) f.rul = 60; } }
    for (const j of C.t) { const o = T.turbo[j], x = f.x - o.x, z = f.z - o.z; if (!f.aria && f.turbo < 40 && abs(x * T.tx[o.i] + z * T.tz[o.i]) < o.l / 2 && abs(z * T.tx[o.i] - x * T.tz[o.i]) < o.w / 2) spinge(S, f, 54, 2, 'p'); }
    for (const j of C.o) { // un ostacolo spinge sempre indietro e verso la strada: tra lui e il muro nessuno resta incastrato
      const o = T.ostacoli[j], x = o.x - f.x, z = o.z - f.z, r = o.r + LARGO, q = x * x + z * z; if (q >= r * r || f.y > o.y + 2) continue;
      const l = sqrt(q) || 1, e = min(.35, r - l), m = o.d > 0 ? 1 : -1, tx = T.tx[o.i], tz = T.tz[o.i], a = (x * tx + z * tz) / l, b = max(.45, (z * tx - x * tz) / l * m), k = len(a, b), nx = (tx * a - tz * b * m) / k, nz = (tz * a + tx * b * m) / k; f.x -= nx * e; f.z -= nz * e; sbatte(S, T, f, nx, nz, .35); dove(T, f);
    }
  }
  function tocca(S) { // urti tra kart: cerchi che si respingono secondo il peso
    const K = S.kar; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], b = K[j], x = b.x - a.x, z = b.z - a.z, q = x * x + z * z; if (q > 3.24 || q < 1e-6 || a.cad || b.cad || abs(a.y - b.y) > 1.3) continue;
      const l = sqrt(q), nx = x / l, nz = z / l, ma = a.peso * (a.pic ? .5 : 1) * (a.fur ? 3 : 1), mb = b.peso * (b.pic ? .5 : 1) * (b.fur ? 3 : 1), ka = mb / (ma + mb), kb = 1 - ka, e = min(.2, 1.8 - l), n = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (a.fur && !b.fur) colpisci(S, b, a.p, 'g'); else if (b.fur && !a.fur) colpisci(S, a, b.p, 'g');
      a.x -= nx * e * ka; a.z -= nz * e * ka; b.x += nx * e * kb; b.z += nz * e * kb; if (n <= 0) continue; const u = n * 1.35 + .6; a.vx -= nx * u * ka; a.vz -= nz * u * ka; b.vx += nx * u * kb; b.vz += nz * u * kb;
      if (n > 1 && !(a.urt && b.urt)) { a.urt = b.urt = 12; ev(S, { e: 'urto', p: a.p, o: b.p, f: min(1, n / 10) }); }
    }
  }
  function scia(S) { // un secondo vicino e dietro a un altro: l'aria non frena più
    for (const f of S.kar) { let s = 0; if (f.v > 17 && !f.aria && !f.turbo) for (const o of S.kar) { const x = o.x - f.x, z = o.z - f.z, a = x * f.hx + z * f.hz; if (o !== f && a > 2 && a < 12 && abs(z * f.hx - x * f.hz) < 1.5 && o.v > 15 && abs(o.y - f.y) < 2) { s = 1; break; } } f.sci = s ? f.sci + 1 : max(0, f.sci - 2); if (f.sci >= 60) { f.sci = 0; spinge(S, f, 48, 1, 's'); } }
  }

  // ---- oggetti
  // Cosa esce dalle casse secondo la posizione (riga 0 = primo): una lettera a caso della riga. Chi è davanti si difende, chi è dietro recupera
  const SORTE = ['bbbbbssssppp', 'bbbppptttrrssi', 'ttttbpprrrssii', 'ttttpprrrrsiigf', 'tttttrrrriigggf', 'tttrrrriggggff'], FERMO = { b: 42, p: 42, r: 50, g: 46 }, DOPO = 100;
  function sorte(S, f) { const n = S.kar.length, r = n > 1 ? round((f.pos - 1) / (n - 1) * min(5, n)) : 2, L = SORTE[r], t = L[floor(rnd(S) * L.length)]; return t === 'f' && S.tick < S.ful ? 't' : t; } // un fulmine ogni tanto, mai due di fila
  function colpisci(S, o, by, t) { // vero se il colpo arriva addosso (anche se la bolla lo para)
    if (o.fine || o.cad || o.inv || o.fur || by !== o.p && amici(S.kar[by], o)) return false; if (o.bol) { o.bol = 0; o.inv = 40; ev(S, { e: 'para', p: o.p }); return true; }
    o.ko = FERMO[t]; o.inv = o.ko + DOPO; o.der = o.car = o.liv = o.turbo = o.tl = o.att = o.sl = 0; if (t === 'r' || t === 'g') { o.vy = 5; o.aria = o.aria || 1; o.hop = 1; } if (by < S.n && by !== o.p) S.st[by].h++; ev(S, { e: 'colpo', p: o.p, by, t, x: o.x, y: o.y, z: o.z }); return true;
  }
  function usa(S, T, f) {
    const t = f.ogg, m = f.inp & KEYS.DIETRO ? -1 : 1; f.ogg = ''; f.oq = 0; if (!f.cpu) S.st[f.p].o++; ev(S, { e: 'usa', p: f.p, t });
    if (t === 't') spinge(S, f, 90, 3, 't'); else if (t === 's') f.bol = 480; else if (t === 'g') { f.fur = 360; f.pic = f.ink = 0; }
    else if (t === 'i') { for (const o of S.kar) if (o.pos < f.pos && !o.fine && !o.cad && !o.fur && !amici(f, o)) { if (o.bol) { o.bol = 0; ev(S, { e: 'para', p: o.p }); } else { o.ink = 240; ev(S, { e: 'macchia', p: o.p, by: f.p }); } } }
    else if (t === 'f') { S.ful = S.tick + 1500; ev(S, { e: 'fulmine', p: f.p }); for (const o of S.kar) if (o !== f && !o.fine && !o.cad && !o.fur && !o.inv && !amici(f, o)) { if (o.bol) { o.bol = 0; ev(S, { e: 'para', p: o.p }); } else { o.pic = 180; o.ogg = ''; o.rul = o.turbo = o.tl = 0; } } }
    else { const k = t === 'b' ? -m : m, c = { id: S.id++, t, p: f.p, x: f.x + f.hx * 2.3 * k, y: f.y, z: f.z + f.hz * 2.3 * k, hx: f.hx * k, hz: f.hz * k, q: 0, v: t === 'b' ? m < 0 ? max(8, f.v) + 11 : 0 : t === 'p' ? max(20, k * f.v) + 11 : 37, m: k, n: 0, i: f.i, d: 0, giro: f.giro, prog: 0 }; dove(T, c); S.cose.push(c); if (S.cose.length > 24) { const o = S.cose.shift(); ev(S, { e: 'scoppio', x: o.x, y: o.y, z: o.z, t: o.t }); } }
  }
  function muovi(S, T) { // bucce, palle e razzi: si spostano, poi si guarda chi toccano
    let via = 0; for (const c of S.cose) {
      c.q++; let fine = 0; if (c.t === 'r') { // il razzo segue la strada, e da vicino punta dritto
        let o = null, e = 1e9; for (const g of S.kar) { const a = (g.prog - c.prog) * c.m; if (g.p !== c.p && !g.fine && !g.cad && a > -1 && a < e && !amici(S.kar[c.p], g)) { e = a; o = g; } }
        let x, z; if (o && e * T.passo < 15) { x = o.x - c.x; z = o.z - c.z; } else { const i = (c.i + 4 * c.m + T.N) % T.N, d = c.d + clamp((o ? clamp(o.d, -T.w[i], T.w[i]) : 0) - c.d, -1.5, 1.5); x = T.x[i] - T.tz[i] * d - c.x; z = T.z[i] + T.tx[i] * d - c.z; }
        const l = len(x, z) || 1, a = c.hx + (x / l - c.hx) * .3, b = c.hz + (z / l - c.hz) * .3, k = len(a, b) || 1; c.hx = a / k; c.hz = b / k; if (c.q > 480) fine = 1;
      }
      if (c.v) {
        c.x += c.hx * c.v * DT; c.z += c.hz * c.v * DT; c.y = dove(T, c); const lim = c.d > 0 ? qui.w + qui.dx - .6 : qui.w + qui.sx - .6;
        if (abs(c.d) > lim && !(c.d > 0 && T.vr && T.vr[c.i])) { const q = c.d > 0 ? 1 : -1, nx = -T.tz[c.i] * q, nz = T.tx[c.i] * q, e = abs(c.d) - lim, n = c.hx * nx + c.hz * nz; c.x -= nx * e; c.z -= nz * e; c.d = lim * q; if (n > 0) { c.hx -= 2 * n * nx; c.hz -= 2 * n * nz; c.n++; } if (c.t === 'p' && c.n > 5) fine = 1; }
        if (c.t === 'b') { c.y += c.q * (40 - c.q) * .007; if (c.q >= 40) { c.v = 0; if (T.f[c.i] === 'v') fine = 1; } } else if (c.t === 'p' && c.q > 360) fine = 1;
      } else if (c.q > 3600) fine = 1;
      if (!fine) for (const o of S.kar) { const x = o.x - c.x, z = o.z - c.z; if (x * x + z * z < 2.2 && abs(o.y - c.y) < 1.7 && (o.p !== c.p || c.t !== 'r' && c.q > 30) && !o.fine && !o.cad && (o.p === c.p || !amici(S.kar[c.p], o))) { if (o.fur || colpisci(S, o, c.p, c.t)) fine = 1; break; } }
      if (!fine && c.t !== 'b') for (const o of S.cose) if (o !== c && !o.v && !o.via) { const x = o.x - c.x, z = o.z - c.z; if (x * x + z * z < 1.4 && abs(o.y - c.y) < 1.5) { o.via = fine = 1; ev(S, { e: 'scoppio', x: o.x, y: o.y, z: o.z, t: o.t }); break; } } // una palla spazza via una buccia
      if (fine && !c.via) { c.via = 1; ev(S, { e: 'scoppio', x: c.x, y: c.y, z: c.z, t: c.t }); } if (c.via) via = 1;
    }
    if (via) S.cose = S.cose.filter(c => !c.via);
  }

  // ---- il pilota del computer: dà [pulsanti, volante]. Lo usano le comparse (dentro il motore) e i bot che tengono il posto di qualcuno (gioco.js). Legge S e non lo tocca mai
  // lv: 0 facile (non derapa, frena in curva, usa gli oggetti tardi), 1 medio, 2 difficile; vanno bene anche i valori in mezzo
  const onda = u => abs(u % 2 - 1) * 2 - 1; // un'onda a punte tra -1 e 1, al posto del seno
  function pilota(S, f, lv = 1) {
    const T = pista(S.map), N = T.N, K = KEYS, Q = S.turn, v = f.v, at = k => (f.i + k + N) % N; if (Q.ph === 'intro') return [lv > .4 + f.tic && Q.t <= 2 + f.tic * 8 ? K.DERAPA : 0, 0];
    // dove puntare: la traiettoria, un po' spostata secondo il carattere, poi casse, strisce e cose da schivare
    const L = 6.8 + .41 * max(0, v), nL = max(2, round(L / T.passo)), j = at(nL), bordo = T.w[j] - 1.4; let d = T.lin[j] * min(1, .15 + lv) + (f.tic - .5) * (3.4 - lv) + onda(S.tick / (70 + 50 * f.tic) + f.p) * (f.ink ? 2.2 : max(.15, .9 - .4 * lv)); d = clamp(d + f.der, -bordo, bordo);
    const vede = round((lv > .5 ? 34 : 20) / T.passo); let e = 1e9, meta = d; for (let k = 3; k < vede; k++) { const C = T.qui[at(k)]; if (!C) continue; if (!f.ogg && !f.rul) for (const q of C.c) { const o = T.casse[q], l = abs(o.d - d) + abs(o.d - f.d) * .5; if (o.i === at(k) && !S.casse[q] && l < e && abs(o.d - f.d) < k * T.passo * .3) { e = l; meta = o.d; } } for (const q of C.t) { const o = T.turbo[q], l = abs(o.d - d); if (lv > .5 && o.i === at(k) && e > 1e8 && l < 3.5) meta = clamp(d, o.d - 1, o.d + 1); } } d = meta;
    const schiva = (o, k, r) => { if (k < .5 || k > vede) return; const qd = f.d + (d - f.d) * min(1, k / nL); if (abs(o.d - qd) < r) { const su = o.d + r + .3, giu = o.d - r - .3; d = su > bordo ? giu : giu < -bordo ? su : abs(su - qd) < abs(giu - qd) ? su : giu; } };
    for (const c of S.cose) if (!c.v || c.m < 0) schiva(c, c.prog - f.prog, 2); for (const o of S.kar) if (o !== f && !f.fur && (o.fur || o.ko || o.v < v - 5) && abs(o.y - f.y) < 2) schiva(o, o.prog - f.prog, 2.1);
    for (let k = 1; k < 12; k++) { const C = T.qui[at(k)]; if (C) for (const q of C.o) if (T.ostacoli[q].i === at(k)) schiva(T.ostacoli[q], k, T.ostacoli[q].r + 1.3); }
    // quanto girare: l'arco che dal kart passa per quel punto
    const W = T.taglio, corto = W && lv > 1.2 && !f.ink && f.i >= W[0] && f.i < (W[0] + W[1]) / 2 && (f.d > T.w[f.i] + 2 || f.fur > 90 || f.ogg === 't' && f.oq > 20 || f.turbo > 50 && f.piu > 9), m = corto ? W[1] : j; if (corto) d = 1; // scorciatoia: solo con una spinta in tasca, puntando dritto all'altro capo
    const x = T.x[m] - T.tz[m] * d - f.x, z = T.z[m] + T.tx[m] * d - f.z, l2 = x * x + z * z || 1, sp = len(f.vx, f.vz), ux = v > 5 ? f.vx / sp : f.hx, uz = v > 5 ? f.vz / sp : f.hz, lato = ux * z - uz * x, avanti = ux * x + uz * z, giro = avanti < 0 ? (lato < 0 ? -3 : 3) : 2 * lato / l2 * max(5, v); // rad/s
    let a = 0, st; if (f.der) { const q = giro * f.der / (f.ten * clamp(abs(v) / 20, .6, 1)) - DB; st = clamp(q / (q > 0 ? DV : DF), -1, 1) * f.der; } else st = spiega(min(1, abs(giro) / (volta(v) * f.ten || 1))) * (giro < 0 ? -1 : 1);
    // frenare prima delle curve che non si riescono a fare. I facili ci arrivano più piano del necessario
    const bravo = lv < .5 ? .69 + .4 * lv : 1, derapa = lv > .6 && !corto; let freno = 0; if (!corto) for (let k = 1; k < 16; k++) { const c = abs(T.lk[at(k)]) * (lv < .5 ? 1.1 : 1); if (c < .015) continue; const vm = max(17, (derapa ? (DB + DV) * 1.05 / c : max(VO / (c + VK), VM / c)) * f.ten * bravo); if (v > vm + 1 && v * v > vm * vm + 16 * k * T.passo) freno = 1; }
    const calma = f.top * min(1, .915 + .19 * lv); if (lv < .46 && !f.turbo && !f.fur && v > calma - (f.inp & K.FRENO ? 2.2 : 0)) freno = 1; // i meno bravi ogni tanto alzano il piede: chi comincia deve poterli superare
    if (v > 9 && (freno || abs(f.d) < T.w[f.i] && abs(giro) > 2.4 && v > 15 && !f.der)) a |= K.FRENO;
    // derapare: quando la traiettoria gira parecchio e sempre dallo stesso lato. Si molla alla carica voluta, o quando la curva finisce
    if (derapa && !f.ko) {
      let A = 0, B = 0; for (let k = 1; k < 16; k++) { const c = T.lk[at(k)] * T.passo; A += c; if (k < 7) B += c; } const q = A < 0 ? -1 : 1, vuole = lv < .9 ? 1 : lv < 1.6 ? 2 : 3;
      if (f.der) { const r = B * f.der, dentro = f.d * f.der, largo = T.w[f.i] - 1.2; if (!(f.liv >= vuole && r < 1.1 || r < -.05 && (f.liv && CARICA[f.liv] - f.car > 14 || r < -.12) || dentro > largo + .9)) a |= K.DERAPA; }
      else if (f.att && f.inp & K.DERAPA) { a |= K.DERAPA; st = q * max(.45, st * q); }
      else if (!f.aria && v > 15 && !(f.inp & K.DERAPA) && abs(A) > .76 - .34 * lv && B * q > .05 && giro * q > .38 && !(a & K.FRENO) && f.d * q < T.w[f.i] - .2) { a |= K.DERAPA; st = q * max(.5, st * q); }
      if (f.aria > 7 && !f.hop && !f.acr && !(f.inp & K.DERAPA) && f.tic < .3 + lv * .5) a |= K.DERAPA;
    }
    if (f.fer > 50 && Q.ph === 'play') { a = K.FRENO; st = -st || 1; } // fermo da un po': un pezzetto di retromarcia girando al contrario
    else if (f.ogg && !f.fine && !f.ko && !(f.inp & K.OGGETTO)) a |= corto && f.ogg === 't' ? f.d > T.w[f.i] - 2.5 ? K.OGGETTO : 0 : adopera(S, T, f, lv, abs(T.lk[at(6)]) + abs(T.lk[at(12)]) < .04);
    return [a, clamp(round(st * STERZO), -STERZO, STERZO)];
  }
  function adopera(S, T, f, lv, dritto) { // il momento buono per ogni oggetto: 0 = aspetta
    const K = KEYS, U = K.OGGETTO, t = f.ogg, q = f.oq; if (q < (2.3 - lv) * (20 + 60 * f.tic) + 8) return 0; let su = 1e9, giu = 1e9, mira = 0, dietro = 0; // distanza in metri da chi è davanti e da chi è dietro, e se sono in linea col muso
    for (const o of S.kar) if (o !== f && !o.fine && !o.cad && !amici(f, o)) { const m = (o.prog - f.prog) * T.passo, x = o.x - f.x, z = o.z - f.z, al = x * f.hx + z * f.hz, la = abs(z * f.hx - x * f.hz), ok = !o.inv && !o.fur && la < 1 + abs(al) * .07; if (m >= 0) { su = min(su, m); if (ok && al > 3 && al < 34) mira = 1; } else { giu = min(giu, -m); if (ok && al < -3 && al > -24) dietro = 1; } }
    if (t === 't') return f.turbo < 6 && !f.der && !f.aria && (dritto || f.fuori) || q > 500 ? U : 0; if (t === 'b') return giu > 3 && giu < 16 || q > 700 ? U : lv > 1.4 && mira && su > 14 && su < 30 ? U | K.DIETRO : 0;
    if (t === 'p') return mira && dritto ? U : dietro && dritto ? U | K.DIETRO : q > 800 ? U : 0; if (t === 'r') return su < 110 ? U : f.pos === 1 && giu < 60 ? U | K.DIETRO : q > 500 ? U : 0;
    if (t === 's') return q > 260 - 60 * lv || S.cose.some(c => c.t === 'r' && c.p !== f.p && abs(c.prog - f.prog) < 14) ? U : 0; return f.pos > 1 && (t !== 'g' || !f.turbo) || q > 400 ? U : 0;
  }
  function elastico(S, T, f) { // le comparse lontane da chi gioca guidano un po' peggio o un po' meglio (ela da -1 a 1: cambia la bravura, e di pochissimo la velocità): così la corsa resta viva senza che si noti
    let a = -1e9, b = 1e9; for (const o of S.kar) if (!o.cpu) { a = max(a, o.prog); b = min(b, o.prog); } const m = f.prog > a ? (f.prog - a) * T.passo : f.prog < b ? (f.prog - b) * T.passo : 0, q = m > 6 ? -min(1, (m - 6) * .025) : m < -10 ? min(.8, (-m - 10) * .015) : 0; f.ela += (q - f.ela) * .02;
  }

  const davanti = (a, b) => a.fine || b.fine ? (a.fine || 1e9) < (b.fine || 1e9) || a.fine === b.fine && a.p < b.p : a.prog > b.prog || a.prog === b.prog && a.p < b.p;
  function fineGara(S) {
    S.over = S.tick; S.turn.ph = 'end'; const L = S.kar.filter(f => !f.cpu).sort((a, b) => davanti(a, b) ? -1 : 1), r = []; L.forEach((f, i) => { r[f.p] = i; });
    if (S.mode === 't') { const q = [0, 0]; L.forEach((f, i) => { q[f.team] += i; }); const v = q[0] === q[1] ? L[0].team : q[0] < q[1] ? 0 : 1; S.ranks = r.map((_, p) => p % 2 === v ? 0 : 1); } else S.ranks = r;
    for (const f of L) { const s = S.st[f.p]; s.s = 1; s.g = f.best; s.t = (f.fine || S.tick) - S.via; s.v = S.ranks[f.p] ? 0 : 1; } ev(S, { e: 'over' });
  }
  function step(S, cmds = []) {
    for (const c of cmds) { const f = S.kar[c[1]]; if (f && !f.cpu) { f.pr |= c[3] & ~f.inp; f.inp = c[3]; f.vol = c[4]; } } S.tick++; const T = pista(S.map), Q = S.turn;
    if (Q.ph === 'intro' && --Q.t <= 0) { Q.ph = 'play'; Q.t = TIME; S.via = S.tick; for (const f of S.kar) f.lt = S.tick; ev(S, { e: 'via' }); } else if (Q.ph === 'play') Q.t--;
    for (const f of S.kar) { if (f.cpu) elastico(S, T, f); if (f.cpu || f.fine) { const [a, b] = pilota(S, f, clamp(f.lv + f.ela * 1.2, 0, 1.8)); f.pr = a & ~f.inp; f.inp = a; f.vol = b; } guida(S, T, f); f.pr = 0; }
    tocca(S); if (S.cose.length) muovi(S, T); if (Q.ph !== 'intro') scia(S); for (let j = 0; j < S.casse.length; j++) if (S.casse[j]) S.casse[j]--;
    for (const f of S.kar) if (f.giro > f.gm && Q.ph !== 'intro') { // traguardo: gm = giro più alto raggiunto, così tornare indietro e ripassare non conta
      f.gm = f.giro; if (!f.giro || f.fine) continue; const t = S.tick - f.lt; f.best = f.best ? min(f.best, t) : t; f.lt = S.tick;
      if (f.giro >= T.giri) { f.fine = S.tick; f.der = f.car = f.liv = 0; if (!f.cpu && !S.primo) S.primo = S.tick; let n = 1; for (const o of S.kar) if (o !== f && o.fine && davanti(o, f)) n++; f.pos = n; if (Q.ph === 'play') ev(S, { e: 'arrivo', p: f.p, pos: n, t: S.tick - S.via }); } else ev(S, { e: 'giro', p: f.p, n: f.giro + 1, t });
    }
    for (const f of S.kar) if (!f.fine) { let n = 1; for (const o of S.kar) if (o !== f && davanti(o, f)) n++; f.pos = n; }
    if (Q.ph === 'play' && (S.kar.every(f => f.cpu || f.fine) || S.primo && S.tick - S.primo > 60 * 25 || Q.t <= 0)) fineGara(S); return S;
  }
  return { TPS, DT, TIME, STERZO, KEYS, RULES, MAPS, PRESETS, KARTS, PILOTI, OGGETTI, CARICA, CAMPO, check, pista, create, copy, step, pilota };
};
const KSIM = KSIM_SRC(); KSIM.VER = (s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); })(KSIM_SRC.toString() + JSON.stringify(KPISTE));

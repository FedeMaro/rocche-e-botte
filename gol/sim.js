// Turbo Gol, il motore: calcio con le macchine dal vivo a 60 tick al secondo. Solo + - * / e radici: uguale su ogni telefono (vedi CONTRATTO.md).
// Idee e molti numeri vengono da RocketSim di ZealanL (MIT, https://github.com/ZealanL/RocketSim), riscalati al nostro campo piccolo; il codice è nostro.
// Assi: x larghezza, z lunghezza (la squadra 0 attacca verso +z), y in su. Muso f, tetto u, destra r = f × u. Niente angoli: girare di poco = sommare un pezzetto di destra al muso e rimettere la lunghezza a 1.
// Tutto ciò che serve sta in S: copy e step bastano per rifare un pezzo di partita (previsione, replay, chi rientra).
const GSIM_SRC = () => {
  const { sqrt, min, max, abs, floor, round } = Math, TPS = 60, DT = 1 / 60, TEMPO = 180 * TPS, EXTRA = 90 * TPS, KEYS = { SALTO: 1, TURBO: 2, DERAPA: 4, MONDO: 8 }, AUTO = { l: 2.6, w: 1.5, h: 1 };
  const VM = 14, VT = 21, VB = 19.5, GA = 17, CONSUMO = .55, GIRO = 3.5, CAP = 30, REPLAY = 210, FESTA = 90, KO = 180; // velocità col motore e col turbo, da quale si fa esplodere, gravità delle macchine, benzina a tick, rad/s di sterzo, tick di capriola, di replay, di esultanza, di assenza
  const RITARDO = 3; // un comando ha effetto dopo 3 tick (5 centesimi): il dito non se ne accorge, ma gli altri telefoni lo sanno prima che conti, e la palla prevista sbaglia molto meno
  const PALO = .22, BMAX = 38; // raggio dei pali, velocità massima della palla
  const RULES = [{ name: 'Nessuna', info: '' }, { name: 'Turbo infinito', info: 'La benzina non finisce mai.' }, { name: 'Palla gigante', info: 'Il doppio della palla, porte più larghe.' }, { name: 'Luna', info: 'Poca gravità per tutti.' }, { name: 'Super tiri', info: 'Ogni tocco è una cannonata.' }];
  const MAPS = [{ name: 'Stadio del Covo', info: 'Il campo classico.' }, { name: 'Spiaggia', info: 'Pallone leggero che rimbalza tanto.' }, { name: 'Hangar al neon', info: 'Di notte, più stretto e alto.' }];
  const PRESETS = [{ name: 'Classica', s: 'a0aa' }, { name: 'Sportiva', s: 'b3bb' }, { name: 'Furgone', s: 'c5cc' }, { name: 'Fuoristrada', s: 'd1dd' }];
  const check = s => typeof s === 'string' && /^[a-f][0-7][a-h][a-f]$/.test(s) ? { ok: true } : { ok: false, err: 'Scelta non valida' };
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, ev = (S, o) => { S.ev.push(o); };
  const rnd = S => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return (S.rs >>> 8) / 16777216; };

  // ---- stadi. W L H larghezza, lunghezza, altezza; R raggio tra terra (o soffitto) e pareti; A raggio degli angoli visti dall'alto; porta: w h p misure, s metri in cui la curva a terra si spiana prima del palo, g raggio degli spigoli in fondo
  const campi = {}, campo = (k, rule = 0) => campi[k + '-' + rule] = campi[k + '-' + rule] || (() => {
    const [W, L, H, R, A] = [[44, 64, 14, 4.5, 11], [48, 64, 14, 4.5, 12], [36, 62, 18, 4.5, 7.5]][k], big = rule === 2, w = big ? 15 : 12, a = W / 2, b = L / 2, pad = [], due = (x, z, g) => { for (const s of x ? [-1, 1] : [1]) for (const t of z ? [-1, 1] : [1]) pad.push({ x: x * s, z: z * t, g }); };
    due(a - A + 3.5, b - A + 3.5, 1); due(a - R - 1.5, 0, 1); due(0, b * .8, 0); due(a * .36, b * .58, 0); due(0, b * .42, 0); due(a * .66, b * .34, 0); due(a * .3, b * .2, 0);
    return { k, W, L, H, R, A, porta: { w, h: big ? 7.2 : 5, p: big ? 6.6 : 4.5, s: min(5, a - A - w / 2), g: 2 }, palo: PALO, palla: { r: big ? 2.6 : 1.4, g: (k === 1 ? 8 : 12) * (rule === 3 ? .45 : 1), e: k === 1 ? .8 : .62 }, ga: GA * (rule === 3 ? .5 : 1), tiro: rule === 4 ? 1.8 : k === 1 ? 1.08 : 1, pad,
      via: [-1, 1].map(s => [[0, 18], [4, 23], [9, 16], [-3, 22], [-9, 16], [3, 22]].map(([x, z]) => [x * -s, z * s])), torna: [-1, 1].map(s => [[a - 9, b - 8], [9 - a, b - 8], [a - 14, b - 7], [14 - a, b - 7]].map(([x, z]) => [x * -s, z * s])), tema: ['stadio', 'spiaggia', 'neon'][k] };
  })();
  // Distanza dalla superficie più vicina e sua direzione (verso l'interno), in Q. È un conto solo per tutto lo stadio: niente triangoli, e gli spigoli curvi vengono da soli
  const Q = { d: 0, x: 0, y: 0, z: 0 }, met = (d, x, y, z) => { Q.d = d; Q.x = x; Q.y = y; Q.z = z; return Q; };
  function dist(C, x, y, z) {
    const ax = abs(x), az = abs(z), sx = x < 0 ? -1 : 1, sz = z < 0 ? -1 : 1, a = C.W / 2, b = C.L / 2, P = C.porta;
    if (az > b) { // dentro la porta: una scatola con gli spigoli di fondo curvi
      const ex = P.w / 2 - ax, et = P.h - y, ez = b + P.p - az, g = min(P.g, az - b), ey = min(y, et), i = max(0, g - ex), j = max(0, g - ey), k = max(0, g - ez), l = sqrt(i * i + j * j + k * k), s = y < et ? 1 : -1;
      if (l > 0) return met(g - l, -sx * i / l, s * j / l, -sz * k / l); if (ey <= ex && ey <= ez) return met(ey, 0, s, 0); return ex < ez ? met(ex, -sx, 0, 0) : met(ez, 0, 0, -sz);
    }
    const px = ax - a + C.A, pz = az - b + C.A, t = C.H - y; let d, nx = 0, nz = 0, r = C.R, q = 0;
    if (px > 0 && pz > 0) { const l = sqrt(px * px + pz * pz); d = C.A - l; nx = -sx * px / l; nz = -sz * pz / l; } else if (a - ax < b - az) { d = a - ax; nx = -sx; }
    else { if (ax < P.w / 2 && y < P.h) return met(y, 0, 1, 0); d = b - az; nz = -sz; const u = (ax - P.w / 2) / P.s; if (u < 1) { r = C.R * max(0, u); q = u > 0 ? C.R / P.s : 0; } } // davanti alla porta la parete non c'è; ai suoi lati la curva a terra si spiana
    if (d < r && y < r) { const i = r - d, j = r - y, l = sqrt(i * i + j * j), g = q * sx * (1 - (i + j) / l), X = nx * i / l + g, Y = j / l, Z = nz * i / l, m = q ? sqrt(X * X + Y * Y + Z * Z) : 1; return met((r - l) / m, X / m, Y / m, Z / m); }
    if (d < C.R && t < C.R) { const i = C.R - d, j = C.R - t, l = sqrt(i * i + j * j); return met(C.R - l, nx * i / l, -j / l, nz * i / l); }
    return y <= d && y <= t ? met(y, 0, 1, 0) : t < d ? met(t, 0, -1, 0) : met(d, nx, 0, nz);
  }
  function palo(C, x, y, z) { // distanza dal tubo della porta (due pali e la traversa), in Q
    const P = C.porta, sx = x < 0 ? -1 : 1, sz = z < 0 ? -1 : 1, Z = z - sz * C.L / 2, X = x - sx * P.w / 2, Y = y - P.h, d1 = X * X + Z * Z + (Y > 0 ? Y * Y : 0), o = X * sx > 0 ? X : 0, d2 = o * o + Y * Y + Z * Z, l = sqrt(min(d1, d2)) || 1e-9;
    if (d1 < d2) { Q.x = X / l; Q.y = Y > 0 ? Y / l : 0; } else { Q.x = o / l; Q.y = Y / l; } Q.z = Z / l; Q.d = l - PALO; return Q;
  }

  // ---- inizio partita e ripartenze
  function ferma(C, c, x, z, fx, fz, ben) { const l = sqrt(fx * fx + fz * fz) || 1; Object.assign(c, { x, y: .5, z, fx: fx / l, fy: 0, fz: fz / l, ux: 0, uy: 1, uz: 0, vx: 0, vy: 0, vz: 0, v: 0, ben, ko: 0, cap: 0, salti: 2, sal: 0, aria: 0, ter: 1, tur: 0, der: 0, gi: 0, ret: 0, inv: 0, tap: 0, urt: 0, cdx: 0, cdz: 0 }); c.sup = [0, 1, 0]; c.pr = [x, .5, z, c.fx, 0, c.fz, 0, 1, 0]; }
  function posti(S) {
    const C = campo(S.map, S.rule), B = S.palla, r = C.palla.r, k = floor(rnd(S) * 3) * 2; S.car.forEach((c, i) => { const [x, z] = C.via[c.team][k + (i >> 1)]; ferma(C, c, x, z, -x, -z, 33); c.tt = -9999; });
    Object.assign(B, { x: 0, y: r, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, r, tocco: -1, tt: 0, mira: -1, fe: 0 }); B.pr = [0, r, 0]; S.corre = 0; S.att = 0;
  }
  function create(su, seed, map = 0, rule = 0, mode = 'd') {
    const n = su.length, q = n === 3 ? [...su, PRESETS[seed % PRESETS.length].s] : su, S = { tick: 0, W: 1, n, map: map % 3, rule, mode, rs: (seed >>> 0) || 1, over: 0, ranks: null, tie: 0, turn: { ph: 'intro', p: -1, n: 1, t: 300 }, fase: 'via', ft: 300, resta: TEMPO, corre: 0, att: 0, oltre: 0, eq: 0, gol: [0, 0], ult: null, ev: [], st: su.map(() => ({ s: 1, g: 0, a: 0, t: 0, p: 0, b: 0, v: 0, c: 0 })) };
    S.car = q.map((s, i) => ({ p: i, s, team: i % 2, cpu: i >= n ? 1 : 0, inp: 0, lx: 0, ly: 0, coda: [], mem: null })); S.palla = {}; S.pad = campo(S.map, rule).pad.map(() => 0); posti(S); return S;
  }
  // Copia svelta: la previsione ne fa una a ogni notizia
  const copy = S => ({ ...S, ev: [], turn: { ...S.turn }, gol: S.gol.slice(), ult: S.ult && { ...S.ult }, ranks: S.ranks && S.ranks.slice(), st: S.st.map(s => ({ ...s })), car: S.car.map(c => ({ ...c, pr: c.pr.slice(), sup: c.sup.slice(), coda: c.coda.slice(), mem: c.mem && { ...c.mem } })), palla: { ...S.palla, pr: S.palla.pr.slice() }, pad: S.pad.slice() });

  // ---- macchina
  const SP = (c, x, y, z) => abs(c.fx * x + c.fy * y + c.fz * z) * 1.3 + abs(c.ux * x + c.uy * y + c.uz * z) * .5 + abs((c.fy * c.uz - c.fz * c.uy) * x + (c.fz * c.ux - c.fx * c.uz) * y + (c.fx * c.uy - c.fy * c.ux) * z) * .75; // quanto sporge la scatola in quella direzione
  function dritta(c) { // muso di lunghezza 1 e ad angolo retto col tetto
    let l = sqrt(c.ux * c.ux + c.uy * c.uy + c.uz * c.uz) || 1; c.ux /= l; c.uy /= l; c.uz /= l; const k = c.fx * c.ux + c.fy * c.uy + c.fz * c.uz; c.fx -= k * c.ux; c.fy -= k * c.uy; c.fz -= k * c.uz; l = sqrt(c.fx * c.fx + c.fy * c.fy + c.fz * c.fz);
    if (l < 1e-3) { c.fx = c.uy; c.fy = c.uz; c.fz = c.ux; return dritta(c); } c.fx /= l; c.fy /= l; c.fz /= l;
  }
  const verso = (c, x, y, z, k) => { c.ux += (x - c.ux) * k; c.uy += (y - c.uy) * k; c.uz += (z - c.uz) * k; if (abs(c.ux * x + c.uy * y + c.uz * z + 1) < .02) { c.ux += c.fz * .1; c.uz -= c.fx * .1; } dritta(c); }; // il tetto gira verso una direzione; da capovolta esatta serve una spintarella di lato
  function guida(S, C, c) {
    const K = KEYS, B = S.palla, fermo = S.over || S.fase === 'gol' && S.ft <= REPLAY, inp = fermo ? 0 : c.inp, tap = fermo ? 0 : c.tap, mondo = inp & K.MONDO, n = c.sup; c.tap = 0; if (c.inv) c.inv--; if (c.urt) c.urt--;
    let gx = fermo ? 0 : c.lx / 8, gz = fermo ? 0 : c.ly / 8, gy = 0; const l0 = sqrt(gx * gx + gz * gz), leva = min(1, l0);
    if (S.rule === 1) c.ben = 100; const T = inp & K.TURBO && c.ben > 0 && !c.cap; c.tur = T ? 1 : 0; if (T) { c.ben = max(0, c.ben - CONSUMO); if (!c.ben) ev(S, { e: 'vuoto', p: c.p }); } else if (tap & K.TURBO && !c.ben) ev(S, { e: 'vuoto', p: c.p });
    let rx = c.fy * c.uz - c.fz * c.uy, ry = c.fz * c.ux - c.fx * c.uz, rz = c.fx * c.uy - c.fy * c.ux, vf = c.vx * c.fx + c.vy * c.fy + c.vz * c.fz;
    if (c.ter) {
      // dove vuole andare, steso sulla superficie: su una parete «verso la parete» diventa «in su»
      let w = 0, gas = 0, top = VM; const wm = GIRO * (inp & K.DERAPA ? 1.45 : 1) * min(1, .45 + abs(vf) / 9) * (abs(vf) > VM ? VM / abs(vf) * .25 + .75 : 1);
      if (mondo) {
        if (leva < .1) { gas = T ? 1 : 0; c.ret = 0; } else {
          const q = (n[0] * gx + n[2] * gz) / max(.15, 1 + n[1]); gx -= q * n[0]; gy = -q * (1 + n[1]); gz -= q * n[2]; const l = sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l;
          const cs = gx * c.fx + gy * c.fy + gz * c.fz, sn = gx * rx + gy * ry + gz * rz, e = cs > 0 ? sn * (1 + .3 * sn * sn) : (sn < 0 ? -1 : 1) * (1.4 - cs * 1.7); // e = più o meno l'angolo che manca
          if (c.ret) { if (cs > -.2 || T) c.ret = 0; } else if (cs < -.75 && vf < 3 && !T) c.ret = 1; // da quasi ferma, verso dietro: parte a marcia indietro e intanto gira il muso
          w = (e - c.gi * .05) * 9; gas = c.ret ? -1 : 1; top = c.ret ? 7 : leva * VM * (abs(e) > 1 ? .5 : 1);
        }
      } else { gas = T ? 1 : gz; w = gx * (.55 + .35 * abs(gx)) * wm * (vf < -.5 ? -1 : 1); top = VM * abs(gas); }
      c.gi += lim(lim(w, -wm, wm) - c.gi, -.5, .5); const g = c.gi * DT; c.fx += rx * g; c.fy += ry * g; c.fz += rz * g; dritta(c); rx = c.fy * c.uz - c.fz * c.uy; ry = c.fz * c.ux - c.fx * c.uz; rz = c.fx * c.uy - c.fy * c.ux;
      // motore, freno, turbo, e quanto tengono le ruote di lato
      vf = c.vx * c.fx + c.vy * c.fy + c.vz * c.fz; let vs = c.vx * rx + c.vy * ry + c.vz * rz; const sp = vf * vf + vs * vs; c.der = inp & K.DERAPA && sp > 16 ? 1 : 0; vs *= c.der ? .965 : .78; if (abs(vf) > 1) vf += ((vf < 0 ? -1 : 1) * sqrt(max(0, sp - vs * vs)) - vf) * (c.der ? .5 : .9); // girando la velocità cambia verso, non si perde
      const s = gas < 0 ? -1 : 1, a = vf * s; let b = a;
      if (!gas) b = T ? a : max(0, abs(vf) - 7 * DT) * (vf * s < 0 ? -1 : 1); else if (a < -.3) b = min(0, a + 34 * DT); else if (a < top) b = min(top, a + 17 * (1.12 - a / VM) * DT); else if (!T) b = max(top, a - (top < VM * .9 ? 20 : 3) * DT);
      if (T && b < VT) b = min(VT, b + 13 * DT); vf = b * s;
      const q = C.ga * .65 * DT; c.vx = c.fx * vf + rx * vs + q * n[1] * n[0]; c.vy = c.fy * vf + ry * vs + q * (n[1] * n[1] - 1); c.vz = c.fz * vf + rz * vs + q * n[1] * n[2]; c.salti = 2; c.aria = 0;
      if (tap & K.SALTO) { c.ter = 0; c.salti = 1; c.sal = 10; c.vx += n[0] * 5.6; c.vy += n[1] * 5.6; c.vz += n[2] * 5.6; ev(S, { e: 'salta', p: c.p }); }
    } else {
      c.aria++; c.der = 0; const su = inp & K.SALTO; if (c.sal) { if (su) { const q = (C.ga + 11) * DT; c.vx += c.ux * q; c.vy += c.uy * q; c.vz += c.uz * q; c.sal--; } else c.sal = 0; }
      let hx = c.fx, hz = c.fz, h = sqrt(hx * hx + hz * hz); if (h < .05) { hx = -c.ux; hz = -c.uz; h = sqrt(hx * hx + hz * hz) || 1; } hx /= h; hz /= h; // dove guarda, in piano
      if (!mondo && l0 > 0) { const a = gx, b = gz; gx = hx * b - hz * a; gz = hz * b + hx * a; } if (l0 > 1e-6) { gx /= l0; gz /= l0; }
      if (tap & K.SALTO && c.salti && c.aria > 2 && !c.cap) {
        c.salti = 0; c.sal = 0; if (leva > .3) { c.cap = CAP; c.cdx = gx; c.cdz = gz; c.vx += gx * 6.5; c.vz += gz * 6.5; c.vy = max(c.vy * .5, .5); ev(S, { e: 'capriola', p: c.p }); } else { c.vy = max(c.vy * .6, 0) + 5.8; ev(S, { e: 'salta', p: c.p }); }
      } else if (c.aria > 84) c.salti = 0;
      if (c.cap) { // capriola: 360 gradi attorno all'asse orizzontale di traverso, 12 alla volta (coseno e seno in chiaro)
        const a = c.cdz, b = -c.cdx, co = .9781476007338057, si = .20791169081775934, gira = (x, y, z) => { const k = (a * x + b * z) * (1 - co); return [x * co - b * y * si + a * k, y * co + (b * x - a * z) * si, z * co + a * y * si + b * k]; };
        [c.fx, c.fy, c.fz] = gira(c.fx, c.fy, c.fz); [c.ux, c.uy, c.uz] = gira(c.ux, c.uy, c.uz); dritta(c); if (--c.cap > 6 && c.vy < 0) c.vy *= .6;
      } else { // si raddrizza da sola: verso la superficie su cui sta per cadere, se no in piano. Col turbo alza il muso, verso la palla se ce l'ha davanti
        dist(C, c.x, c.y, c.z); let tx = 0, ty = 1, tz = 0; if (Q.d < 3.5 && c.vx * Q.x + c.vy * Q.y + c.vz * Q.z < 1) { tx = Q.x; ty = Q.y; tz = Q.z; }
        if (leva > .1) { const cs = gx * hx + gz * hz, sn = -gx * hz + gz * hx, e = cs > 0 ? sn : sn < 0 ? -1.2 : 1.2; c.gi += lim(lim(e * 6, -3.4, 3.4) - c.gi, -.35, .35); } else c.gi *= .85;
        const g = c.gi * DT; let x = hx - hz * g, z = hz + hx * g; const m = sqrt(x * x + z * z); x /= m; z /= m; let fx = x, fy = 0, fz = z;
        if (T) { const dx = B.x - c.x, dy = B.y - c.y, dz = B.z - c.z, d = sqrt(dx * dx + dy * dy + dz * dz) || 1, p = leva < .1 ? .94 : (dx * x + dz * z) > .6 * sqrt(dx * dx + dz * dz) ? lim(.48 + .5 * dy / d, .35, .94) : .76, q = sqrt(1 - p * p); fx = x * q; fy = p; fz = z * q; tx = -x * p; ty = q; tz = -z * p; }
        const k = T ? .16 : .12; c.fx += (fx - c.fx) * k; c.fy += (fy - c.fy) * k; c.fz += (fz - c.fz) * k; verso(c, tx, ty, tz, k);
      }
      if (T) { const q = 27 * DT; c.vx += c.fx * q; c.vy += c.fy * q; c.vz += c.fz * q; } else if (leva > .1 && !c.cap) { c.vx += gx * 3 * DT; c.vz += gz * 3 * DT; }
      c.vy -= C.ga * DT;
    }
    const v = sqrt(c.vx * c.vx + c.vy * c.vy + c.vz * c.vz), m = c.cap ? VT + 2 : VT; if (v > m) { const k = m / v; c.vx *= k; c.vy *= k; c.vz *= k; }
    c.x += c.vx * DT; c.y += c.vy * DT; c.z += c.vz * DT;
  }
  function appoggia(S, C, c) { // macchina contro lo stadio
    const B2 = C.L / 2 - 1.5; if (abs(c.z) > B2 && abs(c.x) < C.porta.w / 2 + 2 && c.y < C.porta.h + 1.5) for (const s of [.6, -.6]) { palo(C, c.x + c.fx * s, c.y + c.fy * s, c.z + c.fz * s); if (Q.d < .72) { const e = .72 - Q.d, v = c.vx * Q.x + c.vy * Q.y + c.vz * Q.z; c.x += Q.x * e; c.y += Q.y * e; c.z += Q.z * e; if (v < 0) { c.vx -= Q.x * v; c.vy -= Q.y * v; c.vz -= Q.z * v; urto(S, c, -1, -v); } } }
    if (c.ter) { // muso o coda contro una parete senza curva (i fianchi della porta): ci si ferma, non ci si entra
      const s = c.vx * c.fx + c.vy * c.fy + c.vz * c.fz < 0 ? -1 : 1, n = c.sup; dist(C, c.x + c.fx * s, c.y + c.fy * s, c.z + c.fz * s); if (Q.d < .35 && Q.x * n[0] + Q.y * n[1] + Q.z * n[2] < .4) { const e = .35 - Q.d, v = c.vx * Q.x + c.vy * Q.y + c.vz * Q.z; c.x += Q.x * e; c.y += Q.y * e; c.z += Q.z * e; if (v < 0) { c.vx -= Q.x * v; c.vy -= Q.y * v; c.vz -= Q.z * v; urto(S, c, -1, -v); } }
    }
    dist(C, c.x, c.y, c.z); const nx = Q.x, ny = Q.y, nz = Q.z, d = Q.d, v = c.vx * nx + c.vy * ny + c.vz * nz, un = c.ux * nx + c.uy * ny + c.uz * nz, sp = sqrt(c.vx * c.vx + c.vy * c.vy + c.vz * c.vz), regge = ny > .5 || sp > 3 + (.5 - ny) * 6; // su una parete e sul soffitto si sta solo con un po' di velocità
    if (c.ter) {
      if (d > .85 || un < .4 || !regge) { c.ter = 0; if (!regge) { c.vx += nx * 1.5; c.vy += ny * 1.5; c.vz += nz * 1.5; } return; }
      const e = .5 - d, k = e > 0 ? 1 : .3; c.x += nx * e * k; c.y += ny * e * k; c.z += nz * e * k; c.vx -= nx * v; c.vy -= ny * v; c.vz -= nz * v; const t = sqrt(c.vx * c.vx + c.vy * c.vy + c.vz * c.vz); if (v < 0 && t > .5 && t > sp * .8) { const q = sp / t; c.vx *= q; c.vy *= q; c.vz *= q; } // nella curva la velocità cambia verso senza perdersi
      c.sup[0] = nx; c.sup[1] = ny; c.sup[2] = nz; verso(c, nx, ny, nz, .35); return;
    }
    const s = c.cap ? .85 : SP(c, nx, ny, nz); if (d >= s + .02 || v > .5 && d > .5) return;
    if (d < s) { const e = s - d; c.x += nx * e; c.y += ny * e; c.z += nz * e; } if (v < 0) { c.vx -= nx * v; c.vy -= ny * v; c.vz -= nz * v; }
    if (regge && un > .55 && c.cap < 8) { c.ter = 1; c.cap = 0; c.sal = 0; c.gi = 0; c.sup[0] = nx; c.sup[1] = ny; c.sup[2] = nz; ev(S, { e: 'atterra', p: c.p, f: min(1, -v / 14) }); } else if (!c.cap) { if (v < -3) urto(S, c, -1, -v); verso(c, nx, ny, nz, .2); } // sul fianco o sul tetto: rotola finché è dritta
  }
  function urto(S, c, o, v) { if (v < 2.5 || c.urt) return; c.urt = 12; ev(S, { e: 'urto', p: c.p, o, f: min(1, v / 18) }); }
  function esplode(S, c, by) { c.ko = KO; c.tur = c.der = c.cap = 0; c.vx = c.vy = c.vz = c.v = 0; if (S.st[by]) S.st[by].b++; ev(S, { e: 'botto', p: c.p, by, x: c.x, y: c.y, z: c.z }); }
  function torna(S, C, c) { // rientra nella sua metà, nel posto più lontano dalla palla
    let m = C.torna[c.team][0], e = -1; for (const q of C.torna[c.team]) { let d = abs(q[0] - S.palla.x) + abs(q[1] - S.palla.z); for (const o of S.car) if (o !== c && !o.ko && abs(o.x - q[0]) + abs(o.z - q[1]) < 5) d = 0; if (d > e) { e = d; m = q; } }
    ferma(C, c, m[0], m[1], -m[0], -m[1] * 2, 33); c.inv = 90; ev(S, { e: 'torna', p: c.p });
  }
  function scontro(S, a, b) { // due macchine: due capsule lungo il muso, così il contatto è dolce anche se la previsione sbaglia di poco
    const H = .58, R = 1.5, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; if (dx * dx + dy * dy + dz * dz > 7.2) return;
    const k = a.fx * b.fx + a.fy * b.fy + a.fz * b.fz, p = dx * a.fx + dy * a.fy + dz * a.fz, q = dx * b.fx + dy * b.fy + dz * b.fz, D = 1 - k * k; let s = D > 1e-4 ? lim((p - k * q) / D, -H, H) : 0, t = lim(k * s - q, -H, H); s = lim(k * t + p, -H, H);
    let nx = dx + b.fx * t - a.fx * s, ny = dy + b.fy * t - a.fy * s, nz = dz + b.fz * t - a.fz * s, l = sqrt(nx * nx + ny * ny + nz * nz); if (l >= R) return; if (l < 1e-4) { nx = 0; ny = 1; nz = 0; l = 1; } nx /= l; ny /= l; nz /= l;
    if (k < -.8 && a.ter && b.ter && abs(a.v) < 4 && abs(b.v) < 4) for (const c of [a, b]) { c.vx += (c.fy * c.uz - c.fz * c.uy) * .9; c.vz += (c.fx * c.uy - c.fy * c.ux) * .9; } // muso contro muso a spingere: scivolano di fianco e si liberano
    const e = (R - min(l, R)) / 2, v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz; if (a.ter && b.ter) { const m = a.sup, o = ny; if (m[1] > .9) { ny = 0; const q = sqrt(nx * nx + nz * nz) || 1; nx /= q; nz /= q; } else ny = o; }
    a.x -= nx * e; a.y -= ny * e; a.z -= nz * e; b.x += nx * e; b.y += ny * e; b.z += nz * e; if (v <= 0) return;
    const razzo = (c, g) => (c.vx * nx + c.vy * ny + c.vz * nz) * g > VB * .75 && c.vx * c.vx + c.vy * c.vy + c.vz * c.vz > VB * VB && (c.fx * nx + c.fy * ny + c.fz * nz) * g > .6, ra = razzo(a, 1), rb = razzo(b, -1);
    if (a.team !== b.team && ra !== rb) { const o = ra ? b : a; if (!o.inv) { esplode(S, o, (ra ? a : b).p); return; } } // a tutta velocità di muso: l'altra esplode. Muso contro muso si rimbalza e basta
   
    const j = v * .62; a.vx -= nx * j; a.vy -= ny * j; a.vz -= nz * j; b.vx += nx * j; b.vy += ny * j; b.vz += nz * j; if (v > 6) for (const [c, g] of [[a, -1], [b, 1]]) if ((c.fx * nx + c.fy * ny + c.fz * nz) * -g < .5 && c.ter) { c.vy += v * .18; c.ter = 0; c.salti = 1; c.aria = 3; } urto(S, a, b.p, v);
  }

  // ---- palla
  function muovi(C, B, S) { // un tick di palla contro lo stadio. S solo per gli eventi: senza, serve a prevedere dove va
    B.vy -= C.palla.g * DT; const k = 1 - .035 * DT; B.vx *= k; B.vy *= k; B.vz *= k; const v = sqrt(B.vx * B.vx + B.vy * B.vy + B.vz * B.vz); if (v > BMAX) { const q = BMAX / v; B.vx *= q; B.vy *= q; B.vz *= q; } B.x += B.vx * DT; B.y += B.vy * DT; B.z += B.vz * DT; stadio(C, B, S);
  }
  function stadio(C, B, S) {
    const r = B.r; for (let g = 0; g < 3; g++) { const P = C.porta; let p = 0; if (g === 0 && abs(abs(B.z) - C.L / 2) < r + PALO && abs(B.x) < P.w / 2 + r + PALO && B.y < P.h + r + PALO) { palo(C, B.x, B.y, B.z); p = Q.d < r ? 1 : 0; } if (!p) dist(C, B.x, B.y, B.z); if (Q.d >= r) { if (g) return; continue; }
      const nx = Q.x, ny = Q.y, nz = Q.z, e = r - Q.d, vn = B.vx * nx + B.vy * ny + B.vz * nz; B.x += nx * e; B.y += ny * e; B.z += nz * e; if (vn >= 0) continue;
      const j = -vn * (1 + (vn > -1.2 ? 0 : C.palla.e)); B.vx += nx * j; B.vy += ny * j; B.vz += nz * j;
      // attrito: il punto che tocca striscia, la palla prende o perde giro (palla piena: 2/7 per farla rotolare)
      const rx = -nx * r, ry = -ny * r, rz = -nz * r; let tx = B.vx + B.wy * rz - B.wz * ry, ty = B.vy + B.wz * rx - B.wx * rz, tz = B.vz + B.wx * ry - B.wy * rx; const t = tx * nx + ty * ny + tz * nz; tx -= t * nx; ty -= t * ny; tz -= t * nz; const l = sqrt(tx * tx + ty * ty + tz * tz);
      if (l > 1e-6) { const q = -min(l * 2 / 7, j * .35) / l, i = 2.5 / (r * r); tx *= q; ty *= q; tz *= q; B.vx += tx; B.vy += ty; B.vz += tz; B.wx += (ry * tz - rz * ty) * i; B.wy += (rz * tx - rx * tz) * i; B.wz += (rx * ty - ry * tx) * i; }
      if (ny > .9) { const q = 1 - .22 * DT; B.vx *= q; B.vz *= q; }
      if (S) { if (p && vn < -2) ev(S, { e: 'palo', x: B.x - nx * r, y: B.y - ny * r, z: B.z - nz * r, f: min(1, -vn / 20) }); else if (vn < -2) ev(S, { e: 'rimbalzo', f: min(1, -vn / 22), x: B.x - nx * r, y: B.y - ny * r, z: B.z - nz * r }); }
    }
  }
  const P = {}, ombra = B => { for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz', 'r']) P[k] = B[k]; return P; }; // palla finta per le previsioni: si riscrive sempre prima di usarla
  const dentro = (C, B) => abs(B.z) > C.L / 2 + B.r * .8 ? B.z > 0 ? 0 : 1 : -1; // squadra che segna, se la palla è tutta oltre la linea
  function diretta(C, B) { const p = ombra(B); for (let i = 0; i < 130; i++) { muovi(C, p); const t = dentro(C, p); if (t >= 0) return t; } return -1; } // se nessuno la tocca più, entra?
  // Dove va la palla: posizioni ogni `passo` tick. Serve ai bot e a chi disegna il cerchio a terra
  function strada(S, n = 50, passo = 3) { const C = campo(S.map, S.rule), p = ombra(S.palla), L = []; for (let i = 1; i <= n * passo; i++) { muovi(C, p); if (i % passo === 0) L.push([p.x, p.y, p.z]); } return L; }
  function cade(S) { const C = campo(S.map, S.rule), p = ombra(S.palla); let i = 0; for (; i < 240 && p.y > p.r + .12; i++) muovi(C, p); return { x: p.x, z: p.z, t: i }; } // dove e tra quanti tick tocca terra
  const O = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; // la palla com'era prima dei colpi di questo tick: se la toccano in due i colpi si sommano, e non vince chi viene dopo nell'elenco
  function colpo(C, c, B) { // ritorna con che velocità l'ha presa (0 = niente)
    const dx = O.x - c.x, dy = O.y - c.y, dz = O.z - c.z, R = B.r, dd = dx * dx + dy * dy + dz * dz; if (dd > (R + 1.7) * (R + 1.7)) return 0; const d = sqrt(dd) || 1e-6; let nx, ny, nz, e;
    if (c.cap) { e = R + 1.1 - d; nx = dx / d; ny = dy / d; nz = dz / d; } // in capriola conta come una sfera: dove colpisce non dipende dall'attimo esatto del giro
    else { const rx = c.fy * c.uz - c.fz * c.uy, ry = c.fz * c.ux - c.fx * c.uz, rz = c.fx * c.uy - c.fy * c.ux, a = dx * c.fx + dy * c.fy + dz * c.fz, b = dx * c.ux + dy * c.uy + dz * c.uz, q = dx * rx + dy * ry + dz * rz, i = a - lim(a, -1.3, 1.3), j = b - lim(b, -.5, .5), k = q - lim(q, -.75, .75), l = sqrt(i * i + j * j + k * k); if (l < 1e-6) { nx = dx / d; ny = dy / d; nz = dz / d; e = .3; } else { e = R - l; nx = (c.fx * i + c.ux * j + rx * k) / l; ny = (c.fy * i + c.uy * j + ry * k) / l; nz = (c.fz * i + c.uz * j + rz * k) / l; } }
    if (e <= 0) return 0; B.x += nx * e; B.y += ny * e; B.z += nz * e;
    // la direzione del colpo è una via di mezzo tra la faccia toccata e la linea dal centro della macchina alla palla: di muso va dritta, di spigolo va di lato, senza scatti tra un caso e l'altro
    const h = sqrt(dx * dx + dy * dy * .25 + dz * dz) || 1, ax = dx / h, ay = dy * .5 / h, az = dz / h; nx = nx * .5 + ax * .5; ny = ny * .5 + ay * .5; nz = nz * .5 + az * .5; { const l = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; }
    const vn = (c.vx - O.vx) * nx + (c.vy - O.vy) * ny + (c.vz - O.vz) * nz; if (vn <= 0) return 0;
    const j = vn * 6 / 7; B.vx += nx * j; B.vy += ny * j; B.vz += nz * j; c.vx -= nx * vn / 7; c.vy -= ny * vn / 7; c.vz -= nz * vn / 7;
    // spinta in più, come nel gioco vero: un po' dal centro della macchina alla palla (più larga di lato, così si può scegliere dove tirare), un po' dove la macchina sta andando (in capriola: dove punta la capriola, cioè la levetta), e sempre un filo in su
    const v = sqrt(c.vx * c.vx + c.vy * c.vy + c.vz * c.vz) || 1, m = c.cap ? .6 : .4 * min(1, v / 8), hx = ax * (1 - m) + (c.cap ? c.cdx : c.vx / v) * m, hy = ay * (1 - m) + max(0, c.vy / v) * m + (c.cap ? .26 : .12), hz = az * (1 - m) + (c.cap ? c.cdz : c.vz / v) * m, l = sqrt(hx * hx + hy * hy + hz * hz) || 1, f = vn * (.52 - .005 * vn) * (c.cap ? 1.35 : 1) * C.tiro; B.vx += hx / l * f; B.vy += hy / l * f; B.vz += hz / l * f;
    return vn;
  }
  function colpi(S, C, B) { // tutte le macchine contro la palla
    for (const k in O) O[k] = B[k]; let n = 0, m = 0, chi = null, nuovo = 0; const was = B.mira;
    for (const c of S.car) { const v = c.ko ? 0 : colpo(C, c, B); if (!v) continue; n++; const primo = S.tick - c.tt > 2; c.tt = S.tick; if (primo && v >= 1 && !S.over) { if (S.st[c.p]) S.st[c.p].t++; ev(S, { e: 'tocca', p: c.p, f: min(1, v / 24), x: (B.x + c.x) / 2, y: (B.y + c.y) / 2, z: (B.z + c.z) / 2 }); } if (v > m) { m = v; chi = c; nuovo = primo; } }
    // ferma tra macchine, o tra una macchina e la parete: dopo tre quarti di secondo schizza in alto, verso il centro del campo
    if (S.tick - B.tt < 12 && B.vx * B.vx + B.vy * B.vy + B.vz * B.vz < 9) { if (++B.fe > 45) { const l = sqrt(B.x * B.x + B.z * B.z) || 1; B.fe = 0; B.vy = 10.5; B.vx = -B.x / l * 4; B.vz = -B.z / l * 4; } } else if (B.fe) B.fe--;
    if (!n) return; if (O.y - chi.y > B.r + .3) { let x = B.x - chi.x, z = B.z - chi.z, l = sqrt(x * x + z * z); if (l < .04) { x = chi.fz; z = -chi.fx; l = 1; } B.vx += x / l * .12; B.vz += z / l * .12; } // sul tetto non ci resta: scivola giù
    B.tt = S.tick; B.tocco = chi.p; if (S.fase === 'gioco') S.corre = 1; if (n > 1) B.vy += 3 + m * .15; else if (nuovo && m > 4) mirino(C, chi, B); // schiacciata tra due macchine: schizza in su
    const w = sqrt(B.wx * B.wx + B.wy * B.wy + B.wz * B.wz); if (w > 14) { const k = 14 / w; B.wx *= k; B.wy *= k; B.wz *= k; }
    stadio(C, B); for (const c of S.car) if (!c.ko && c.tt === S.tick) cede(c, B); if (!nuovo && n < 2 || m < 1 || S.over) return;
    B.mira = diretta(C, B); const s = S.st[chi.p]; if (was === 1 - chi.team && B.mira !== was) { if (s) s.p++; ev(S, { e: 'parata', p: chi.p }); } else if (B.mira === chi.team && was !== chi.team) { if (s) s.c++; ev(S, { e: 'tiro', p: chi.p }); }
  }
  function mirino(C, c, B) { // aiutino che non si vede: un tiro quasi giusto si raddrizza un poco verso la porta, e prende un po' dell'arco che serve per entrarci
    const g = c.team ? -1 : 1, z = g * C.L / 2 - B.z, x = lim(B.x, -C.porta.w * .3, C.porta.w * .3) - B.x, l = sqrt(x * x + z * z) || 1, v = sqrt(B.vx * B.vx + B.vz * B.vz); if (v < 5) return; const cs = (B.vx * x + B.vz * z) / (l * v); if (cs < .9) return; const t = l / (cs * v), y = (2.4 - B.y) / t + C.palla.g * t / 2; if (t < 1.6) B.vy += (lim(y, -8, 11) - B.vy) * .45; const k = .3, a = B.vx / v * (1 - k) + x / l * k, b = B.vz / v * (1 - k) + z / l * k, m = sqrt(a * a + b * b) || 1; B.vx = a / m * v; B.vz = b / m * v;
  }

  // ---- gara
  function segna(S, C, t) {
    const B = S.palla, D = S.car.filter(c => c.team === t).sort((a, b) => b.tt - a.tt), u = S.car[B.tocco], au = u && u.team !== t && S.tick - D[0].tt > 360, c = au ? u : D[0], m = !au && D[1] && c.tt - D[1].tt < 360 && D[1].tt > 0 ? D[1] : null, v = round(sqrt(B.vx * B.vx + B.vy * B.vy + B.vz * B.vz) * 3.6);
    S.gol[t]++; S.fase = 'gol'; S.ft = FESTA + REPLAY; S.corre = 0; S.ult = { p: c.p, as: m ? m.p : -1, v, t, auto: au ? 1 : 0 }; const s = S.st[c.p]; if (s && !au) { s.g++; s.v = max(s.v, v); } if (m && S.st[m.p]) S.st[m.p].a++;
    ev(S, { e: 'gol', ...S.ult, x: B.x, y: B.y, z: B.z }); B.vx = B.vy = B.vz = B.wx = B.wy = B.wz = 0;
    for (const o of S.car) if (!o.ko) { const x = o.x - B.x, y = o.y - B.y + 1, z = o.z - B.z, l = sqrt(x * x + y * y + z * z) || 1; if (l < 16) { const k = (16 - l) * 1.1 / l; o.vx += x * k; o.vy += y * k * .6 + 3; o.vz += z * k; o.ter = 0; o.salti = 1; o.aria = 3; } }
  }
  function fine(S) { const [a, b] = S.gol; S.over = S.tick; S.tie = a === b ? 1 : 0; S.ranks = S.st.map((_, i) => S.tie ? 0 : S.gol[i % 2] > S.gol[1 - i % 2] ? 0 : 1); S.turn.ph = 'end'; S.corre = 0; ev(S, { e: 'over' }); }
  function riparte(S) { S.fase = 'via'; S.ft = 180; posti(S); }
  function suona(S) { // tempo scaduto e palla a terra
    if (S.oltre || S.gol[0] !== S.gol[1]) return fine(S); S.oltre = 1; S.resta = EXTRA; ev(S, { e: 'oltre' }); riparte(S);
  }
  function step(S, cmds) {
    for (const [, p, u, a, b] of cmds || []) { const c = S.car[p]; if (c && !c.cpu) c.coda.push(S.tick + RITARDO, u ? a : 0, u ? b : 144); }
    for (const c of S.car) while (c.coda.length && c.coda[0] <= S.tick) { const [, k, b] = c.coda.splice(0, 3); c.tap |= k & ~c.inp; c.inp = k; c.lx = floor(b / 17) - 8; c.ly = b % 17 - 8; }
    S.tick++; const C = campo(S.map, S.rule), B = S.palla; if (S.turn.ph === 'intro' && --S.turn.t <= 0) S.turn.ph = 'play';
    for (const c of S.car) { const p = c.pr; p[0] = c.x; p[1] = c.y; p[2] = c.z; p[3] = c.fx; p[4] = c.fy; p[5] = c.fz; p[6] = c.ux; p[7] = c.uy; p[8] = c.uz; } B.pr[0] = B.x; B.pr[1] = B.y; B.pr[2] = B.z;
    if (S.fase === 'via') { for (const c of S.car) c.tap = 0; if (S.ft % 60 === 0 && S.ft <= 180) ev(S, { e: 'conto', n: S.ft / 60 }); if (--S.ft <= 0) { S.fase = 'gioco'; ev(S, { e: 'via' }); } return S; }
    if (S.fase === 'gol' && !S.over && --S.ft <= 0) { if (S.oltre || S.resta <= 0 && S.gol[0] !== S.gol[1]) fine(S); else if (S.resta <= 0) suona(S); else riparte(S); return S; }
    for (const c of S.car) if (c.cpu && !S.over) { const q = pilota(S, c.p, 1, c.mem = c.mem || {}); c.tap |= q[0] & ~c.inp; c.inp = q[0]; c.lx = q[1]; c.ly = q[2]; }
    for (const c of S.car) if (c.ko) { if (!--c.ko) { torna(S, C, c); const p = c.pr; p[0] = c.x; p[1] = c.y; p[2] = c.z; } } else { guida(S, C, c); appoggia(S, C, c); }
    for (let i = 0; i < S.car.length; i++) for (let j = i + 1; j < S.car.length; j++) if (!S.car[i].ko && !S.car[j].ko) scontro(S, S.car[i], S.car[j]);
    if (S.fase === 'gioco') { muovi(C, B, S); colpi(S, C, B); }
    C.pad.forEach((p, j) => { if (S.pad[j]) { S.pad[j]--; return; } const r = p.g ? 2.2 : 1.75; for (const c of S.car) { const x = c.x - p.x, z = c.z - p.z; if (!c.ko && c.ben < 100 && c.y < 2 && x * x + z * z < r * r) { c.ben = min(100, c.ben + (p.g ? 100 : 12)); S.pad[j] = p.g ? 600 : 240; ev(S, { e: 'benzina', p: c.p, j, g: p.g }); break; } } });
    for (const c of S.car) { c.v = c.vx * c.fx + c.vy * c.fy + c.vz * c.fz; if (!c.ko && !(abs(c.x) + abs(c.y) + abs(c.z) < 200)) torna(S, C, c); }
    if (S.over || S.fase !== 'gioco') return S;
    if (!S.corre && ++S.att >= 480) S.corre = 1; // nessuno tocca la palla: dopo 8 secondi l'orologio parte lo stesso, se no la partita non finirebbe mai
    const t = dentro(C, B); if (t >= 0) { segna(S, C, t); return S; }
    if (S.car.length > S.n) S.eq = lim(S.eq + B.z / C.L * .0045, -.8, 1.9);
    if (S.corre && S.resta > 0) { S.resta--; if (S.resta === 600) ev(S, { e: 'dieci' }); if (!S.resta) S.att = 0; } else if (S.resta <= 0 && (B.y < B.r + .06 || ++S.att > 600)) suona(S); // zero: si gioca ancora finché la palla non tocca terra (al massimo altri 10 secondi)
    return S;
  }
  function cede(c, B) { // palla chiusa tra la macchina e una parete: è la macchina a tirarsi indietro
    const dx = c.x - B.x, dy = c.y - B.y, dz = c.z - B.z, d = sqrt(dx * dx + dy * dy + dz * dz) || 1, e = B.r + .45 - d; if (e > 0) { c.x += dx / d * e; c.y += dy / d * e; c.z += dz / d * e; }
  }

  // ---- bot: [pulsanti, x, z]. M = appunti del bot (solo numeri). Non bara: vede quello che si vede e manda gli stessi comandi di una persona
  // passo: tick tra un pensiero e l'altro; sba: quanto sbaglia la mira; gas: quanto preme la levetta; tur, tiro, volo: quanto spesso usa il turbo, la capriola sulla palla, il turbo in volo; giu: quanto sa aspettare che la palla scenda. Facile, medio, difficile
  const BRAVI = [{ passo: 28, sba: .55, gas: .63, tur: .05, tiro: .08, volo: 0, giu: 0 }, { passo: 13, sba: .26, gas: .9, tur: .35, tiro: .35, volo: 0, giu: .35 }, { passo: 5, sba: .02, gas: 1, tur: 1, tiro: .95, volo: .7, giu: 1 }];
  const quarto = S => { const q = lim(.2 + S.eq + .75 * (S.gol[0] - S.gol[1]), -.6, 2), h = q > 1 ? 1 : 0, k = q - h, a = BRAVI[h], b = BRAVI[h + 1], m = n => max(0, a[n] + (b[n] - a[n]) * k); return { passo: round(m('passo')), sba: m('sba'), gas: min(1, m('gas')), tur: m('tur'), tiro: m('tiro'), volo: 0, giu: m('giu'), lont: lim(1 - q, 0, 1) }; }; // il quarto in campo quando si gioca in tre: aiuta chi è in due, non decide. Gioca un po' meglio se la sua squadra (la 1) è sotto o schiacciata nella sua metà (S.eq), un po' peggio se domina: così la partita resta in equilibrio qualunque sia la bravura degli altri
  const tempo = (x, z, vx, vz, fx, fz, tx, tz, top) => { const a = tx - x, b = tz - z, d = sqrt(a * a + b * b) || 1, cs = (a * fx + b * fz) / d, v = (a * vx + b * vz) / d; return d / top + (1 - cs) * .32 + max(0, top - v) / top * .42; }; // secondi per arrivare fin lì, a occhio
  function pilota(S, i, lv = 1, M = {}) {
    const c = S.car[i], b = S.palla, g = c.team ? -1 : 1, K = KEYS, C = campo(S.map, S.rule), Z = c.cpu ? quarto(S) : BRAVI[lv] || BRAVI[1], lat = c.cpu ? 0 : 7, hl = C.L / 2, caso = () => { M.rs = (Math.imul(M.rs, 1664525) + 1013904223) >>> 0; return (M.rs >>> 8) / 16777216; }; // lat: tick tra quando decide e quando la macchina risponde
    if (M.at === undefined) Object.assign(M, { rs: (S.rs ^ (i + 1) * 77777) >>> 0, at: 0, a: 0, x: 0, y: 0, mo: 0, mt: 0, rt: 0, ru: 0, fuori: -1, voglia: 0, vt: 0, tx: 0, ty: 0, tz: 0, ex: 0, ez: 0 });
    if (c.ko || S.fase !== 'gioco') { M.mo = 0; M.at = 0; if (S.fase === 'via') return [K.MONDO | (lv && c.ben && S.ft < 30 && i < 2 ? K.TURBO : 0), round(c.fx * 8), round(c.fz * 8)]; return [0, 0, 0]; }
    const q = lat * DT, cx = c.x + c.vx * q, cy = c.y + c.vy * q, cz = c.z + c.vz * q, dove = (x, z, k = 1) => { const l = sqrt(x * x + z * z) || 1; M.x = round(x / l * 8 * k); M.y = round(z / l * 8 * k); };
    if (S.tick >= M.vt) { M.vt = S.tick + 70; M.voglia = caso(); }
    if (abs(c.z) > hl - 1.5 && abs(c.x) < C.porta.w / 2 + .6 && M.fuori !== S.tick) { M.fuori = S.tick; const r = pilota(S, i, lv, M), s = c.z < 0 ? -1 : 1, X = c.x + M.x; if (!M.mo && (abs(X) > C.porta.w / 2 - 1.5 || abs(c.z) > hl) && M.y * s < 7) { dove(lim(c.x, 2 - C.porta.w / 2, C.porta.w / 2 - 2) - c.x, -s * 4); return [M.a & ~K.TURBO, M.x, M.y]; } return r; } // dentro la porta: prima si esce dritti, poi si gira
    if (M.mo) { // mossa già cominciata: salto e capriola sulla palla (1), salto e turbo fino alla palla alta (2)
      const s = S.tick - M.mt, bx = b.x + b.vx * q - cx, by = b.y + b.vy * q - cy, bz = b.z + b.vz * q - cz, d = sqrt(bx * bx + by * by + bz * bz); let a = K.MONDO;
      if (M.mo === 1) { if (M.rt) { a |= K.SALTO; if (s > M.rt + 3) M.mo = 0; } else if (s < M.ty) a |= K.SALTO; else if (s > M.ty + 2 && (d < b.r + 2.5 || s > 24)) { M.rt = s; a |= K.SALTO; } dove(bx - M.tx * 1.9, bz - M.tz * 1.9); }
      else { const t = (M.rt - S.tick - lat) * DT; if (t < -.15 || s > 16 && c.ter || !c.ben) M.mo = 0; const u = max(.15, t), ax = (M.tx - cx - c.vx * u) * 2 / (u * u), ay = (M.ty - cy - c.vy * u) * 2 / (u * u) + C.ga, az = (M.tz - cz - c.vz * u) * 2 / (u * u); if (s < 11) a |= K.SALTO; else if (ay > 9 || ax * ax + az * az > 90) a |= K.TURBO; dove(ax, az); }
      M.at = 0; return [M.a = a, M.x, M.y];
    }
    const L = strada(S, 38, 4), top = (Z.tur > .3 && c.ben > 25 ? 17 : 12.5) * Z.gas, al = (p, x, z, g1 = g) => { const mia = p[2] * g1 < -hl * .45 && Z.tiro > .3, dx = mia ? (p[0] < 0 ? -10 : 10) : lim(p[0] * .3, -C.porta.w * .3, C.porta.w * .3) - p[0], dz = mia ? g1 * 12 : g1 * (hl + 1) - p[2], l = sqrt(dx * dx + dz * dz) || 1, a = p[0] - x, e = p[2] - z, m = sqrt(a * a + e * e) || 1; return [dx / l, dz / l, (a * dx / l + e * dz / l) / m, m]; }; // direzione del tiro (vicino alla propria porta si spazza di lato), quanto ci arrivo già allineato, distanza
    // salto sulla palla: si decide a ogni tick, è questione di attimi
    const ora = L[min(L.length - 1, lat >> 2)], hx = ora[0] - cx, hz = ora[2] - cz, h = sqrt(hx * hx + hz * hz) || 1, vc = ((c.vx - b.vx) * hx + (c.vz - b.vz) * hz) / h;
    if (c.ter && c.sup[1] > .8 && vc > 5 && M.voglia < Z.tiro) { const t = (h - b.r - 1.3) / vc, p = L[lim((lat >> 2) + round(t * 15), 0, L.length - 1)], w = al(p, cx, cz), su = p[1] - .5; if (t > .1 && t < (su > 2.2 ? .42 : .27) && w[2] > (p[2] * g < -hl * .45 ? .5 : .8) && su < 4.4 && (c.vx * hx + c.vz * hz) / h > 4) { Object.assign(M, { mo: 1, mt: S.tick, rt: 0, ty: su < 1.6 ? 2 : su < 2.6 ? 7 : 12, tx: w[0], tz: w[1], vt: S.tick + 90, voglia: caso() }); return [M.a = K.MONDO | K.SALTO, M.x, M.y]; } }
    if (S.tick < M.at) return [M.a, M.x, M.y]; M.at = S.tick + Z.passo; M.ex = M.ex * .5 + (caso() - .5) * Z.sba * 2; M.ez = M.ez * .5 + (caso() - .5) * Z.sba * 2;
    // dove e quando posso prendere la palla
    const alto = Z.tiro > .3 ? 3.6 : b.r + 1; let k = lat >> 2, P = null; for (; k < L.length; k++) { const p = L[k]; if (p[1] > alto + b.r - 1.4) continue; const w = al(p, cx, cz); if (tempo(cx, cz, c.vx, c.vz, c.fx, c.fz, p[0] - w[0] * 2, p[2] - w[1] * 2, top) + max(0, -w[2]) * .9 <= (k + 1) * 4 * DT - q + .1) { P = p; break; } } if (!P) { k = L.length - 1; P = L[k]; }
    const w = al(P, cx, cz), t = (k + 1) * 4 * DT - q; let a = K.MONDO, x, z, gas = Z.gas, lontano = w[3], mate = null; for (const o of S.car) if (o !== c && o.team === c.team && !o.ko) mate = o;
    const suo = (o, g1) => tempo(o.x, o.z, o.vx, o.vz, o.fx, o.fz, P[0], P[2], top) + (al(P, o.x, o.z, g1)[2] < 0 ? .7 : 0), miei = tempo(cx, cz, c.vx, c.vz, c.fx, c.fz, P[0], P[2], top) + (w[2] < 0 ? .7 : 0) + (c.cpu ? .35 * (1 - Z.lont) : 0); let copre = mate && miei - (M.ru ? 0 : .3) > suo(mate, g) ? 1 : 0;
    if (!copre && lv && P[2] * g < 4) for (const o of S.car) if (o.team !== c.team && !o.ko && miei > suo(o, -g) + .45) copre = 1; M.ru = copre; // ci arriva prima l'avversario: meglio mettersi tra lui e la porta
    if (!copre) {
      // palla alta a tiro di volo
      if (c.ter && c.sup[1] > .8 && M.voglia < Z.volo && c.ben > 30) for (let j = (lat >> 2) + 9; j < 25; j++) { const p = L[j], u = (j + 1) * 4 * DT - q, e = al(p, cx, cz); if (p[1] < 4.4 || p[1] > 10 || e[2] < .7 || p[2] * g < -12 || abs(p[0]) > C.W * .3 || e[3] > u * 15 || e[3] < u * 5 || (p[1] - 1) / u > 9) continue; if (((p[0] - cx) * c.fx + (p[2] - cz) * c.fz) / e[3] < .88) break; Object.assign(M, { mo: 2, mt: S.tick, rt: S.tick + (j + 1) * 4, tx: p[0] - e[0] * 1.2, ty: p[1] - .2, tz: p[2] - e[1] * 1.2, vt: S.tick + 120, voglia: caso() }); return [M.a = K.MONDO | K.SALTO, M.x, M.y]; }
      const die = P[2] * g - cz * g; // di quanto la palla è davanti a me, verso la porta avversaria
      if (w[2] < .05) { // dalla parte sbagliata: ci giro attorno, senza spingerla verso la mia porta
        const lato = (cx - P[0]) * w[1] - (cz - P[2]) * w[0] > 0 ? 1 : -1, j = b.r + 3.4; if (b.mira === 1 - c.team && lv) { x = lim(P[0], -C.porta.w * .4, C.porta.w * .4) - cx; z = -g * (hl - .5) - cz; } else { x = P[0] - w[0] * 5 + w[1] * lato * j - cx; z = lim(P[2] - w[1] * 5 - w[0] * lato * j, 1 - hl, hl - 1) - cz; } lontano = sqrt(x * x + z * z);
      } else { const r = min(w[3] * .55, 7) * min(1, (1 - w[2]) * 3) + .6; x = P[0] - w[0] * r - cx; z = P[2] - w[1] * r - cz; if (die > 0 && caso() < Z.giu && w[3] < t * VM * .8 && w[3] > 3) gas *= lim(w[3] / (t * VM) * 1.15, .25, 1); } // arrivo troppo presto: rallento
      const o = sqrt(x * x + z * z) || 1; x += M.ex * o; z += M.ez * o; if (c.ben > 5 && c.ter && (x * c.fx + z * c.fz) / o > .93 && gas > .7 && (lontano / max(.2, t) > 11 || w[2] > .9 && P[2] * g > -8 && w[3] < 14 || c.ben > 80 && lontano > 14) && caso() < Z.tur) a |= K.TURBO; // solo se serve: per arrivare in tempo o per tirare
    } else { // copre: tra la palla e la propria porta, e intanto fa benzina
      const pz = b.z * g, v = Z.lont || 0, u = (pz > 0 ? .5 : .3) + v * .35; x = b.x * u * .8 + v * (b.x > 0 ? -7 : 7) - cx; // lont: il quarto in campo, quando va piano, sta largo e non fa il portiere
      z = -g * hl + (b.z + g * hl) * u + (pz < -8 ? g * 1.5 : 0) - cz; const d = sqrt(x * x + z * z);
      if (c.ben < 45 && pz > -5) { let m = 15 * 15, n = -1; C.pad.forEach((p, j) => { if (S.pad[j] || p.z * g > b.z * g - 6) return; const e = (p.x - cx) * (p.x - cx) + (p.z - cz) * (p.z - cz); if (e < m * (p.g ? 1 : .25)) { m = e / (p.g ? 1 : .25); n = j; } }); if (n >= 0) { x = C.pad[n].x - cx; z = C.pad[n].z - cz; } else if (d < 3.5) gas = 0; } else if (d < 3.5) gas = 0;
      if (!gas) { x = b.x - cx; z = b.z - cz; const l = sqrt(x * x + z * z) || 1; gas = (x * c.fx + z * c.fz) / l < .8 ? .25 : 0; } // arrivata: si gira verso la palla e aspetta
    }
    if (copre || w[2] < .05) { // torna indietro e ha la palla in mezzo: le passa di fianco, se no la butta nella propria porta
      const bx = b.x + b.vx * .25 - cx - c.vx * .1, bz = b.z + b.vz * .25 - cz - c.vz * .1, d = sqrt(bx * bx + bz * bz) || 1, o = sqrt(x * x + z * z) || 1, D = b.r + 2.9;
      if (b.y < 4.5 && d < 13 && bz * g < .15 * d && (bx * x + bz * z) / (d * o) > .35 && o > d * .6 && abs(bx * z - bz * x) / o < D) { const q = bx * z - bz * x, v = abs(q) / o > .8 ? q : b.x * bz || 1, l = v > 0 ? 1 : -1; x = bx - bz / d * D * l * 1.25; z = bz + bx / d * D * l * 1.25; if (d < 5) { x -= bx * 1.3; z -= bz * 1.3; } a &= ~K.TURBO; gas = max(gas, .7); }
    }
    dove(x, z, gas); return [M.a = a, M.x, M.y];
  }
  return { TPS, DT, TEMPO, EXTRA, KEYS, AUTO, VM, VT, CAP, REPLAY, FESTA, RULES, MAPS, PRESETS, check, campo, dist, palo, create, copy, step, strada, cade, pilota };
};
const GSIM = GSIM_SRC(); GSIM.VER = (s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); })(GSIM_SRC.toString());

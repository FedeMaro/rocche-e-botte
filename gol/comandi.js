// Turbo Gol: chi guida e come. GCOM.leggi(dt, S, me) → { a: pulsanti, b: levetta } come li vuole il motore (vedi LEGGIMI.md), da chiamare una volta per fotogramma.
// Tre strade: le dita ('mani'), la tastiera ('tasti'), il gamepad ('pad'). Prende il comando l'ultima usata.
// Due modi: 'punto', la levetta indica una direzione sullo schermo e la macchina ci va (qui diventa una direzione del campo), e 'volante', a destra e sinistra si sterza, su e giù gas e retromarcia.
const GCOM = (() => {
  const K = GSIM.KEYS, { abs, min, max, hypot, atan2, sin, cos, round, exp, PI } = Math, lim = (v, a, b) => max(a, min(b, v)), ora = () => performance.now(), giro = a => a - round(a / (2 * PI)) * 2 * PI;
  const TOCCO = !matchMedia('(hover: hover) and (pointer: fine)').matches, RAG = 52, MORTA = .2, PIENO = .68, BOT = { salto: K.SALTO, turbo: K.TURBO, derapa: K.DERAPA }, NULLA = 144, ANTICIPO = .45; // ANTICIPO: secondi, di quanto al massimo si mira avanti alla palla. RAG: pixel della levetta tutta in fondo. Sotto MORTA non conta, da PIENO in poi è a tavoletta
  const leg = (k, d, ok) => { const v = store.get(k, d); return ok.includes(v) ? v : d; };
  let guida = leg('guidaG', 'punto', ['punto', 'volante']), misura = leg('misG', 1, [0, 1, 2]), manca = leg('manG', 0, [0, 1]), vista = leg('vistaG', 'palla', ['palla', 'auto']), ultimo = TOCCO ? 'mani' : 'tasti', aperto = false, pad = null;

  // ---- le dita: una tiene la levetta, le altre i pulsanti. Un dito che nasce sui pulsanti può scivolare da uno all'altro; a metà tra Salto e Turbo li preme tutti e due
  let dito = null, zone = []; const dita = new Map(), tieni = {}, buco = {}; // tieni[k] = fino a quando un tocco brevissimo resta premuto, buco[k] = fino a quando risulta lasciato: così nessun colpetto si perde, nemmeno due di fila rapidissimi
  const giu = k => { const t = ora(), era = tieni[k] > t; buco[k] = era ? t + 20 : 0; tieni[k] = t + (era ? 70 : 50); };
  function sotto(p, primo) { // quali pulsanti stanno sotto un punto
    let m = null, s = 9, t = 9; for (const z of zone) { const d = hypot(p.x - z.x, p.y - z.y) / z.r; if (!m || d < m.d) m = { k: z.k, d }; if (z.k === 'salto') s = d; if (z.k === 'turbo') t = d; }
    if (!m || m.d > (primo ? 1.5 : 2.4)) return []; if (max(s, t) < 1.5 && abs(s - t) < .42 && (m.k === 'salto' || m.k === 'turbo')) return ['salto', 'turbo']; return [m.k];
  }
  const metti = (id, L) => { const v = dita.get(id) || []; for (const k of L) if (!v.includes(k)) giu(k); if (L.length) dita.set(id, L); else dita.delete(id); return L.some(k => !v.includes(k)) || v.some(k => !L.includes(k)); };
  function tocco(e, che) { // vero se qualcosa è cambiato e conviene mandare subito
    const p = VIEW.pt(e), id = e.pointerId, topo = e.pointerType === 'mouse';
    if (che === 'giu') {
      if (!topo) ultimo = 'mani'; const lato = (p.x < VIEW.w / 2) !== !!manca;
      if (lato && !topo) { if (dito) return false; dito = { id, x0: p.x, y0: p.y, x: p.x, y: p.y, r: raggio() }; fresco = true; return true; } // nasce dove si appoggia il pollice
      const L = sotto(p, true); if (L[0] === 'vista') { api.cambiaVista(); return false; } if (L.length) return metti(id, L); dita.set(id, []); return false;
    }
    if (dito && dito.id === id) { if (che === 'su') { dito = null; return true; } dito.x = p.x; dito.y = p.y; const d = hypot(p.x - dito.x0, p.y - dito.y0), o = dito.r * 1.2; if (d > o) { const k = 1 - o / d; dito.x0 += (p.x - dito.x0) * k; dito.y0 += (p.y - dito.y0) * k; } return false; } // il centro segue il pollice che va oltre: per tornare indietro basta poco
    if (!dita.has(id)) return false; if (che === 'su') { const c = metti(id, []); dita.delete(id); return c; } const L = sotto(p).filter(k => k !== 'vista'), c = metti(id, L); if (!L.length) dita.set(id, L); return c;
  }
  const raggio = () => RAG * [.88, 1, 1.12][misura];

  // ---- tastiera e gamepad
  const tasti = new Set(), TASTI = { ArrowUp: 'su', KeyW: 'su', ArrowDown: 'giu', KeyS: 'giu', ArrowLeft: 'sx', KeyA: 'sx', ArrowRight: 'dx', KeyD: 'dx', Space: 'salto', KeyK: 'salto', ShiftLeft: 'turbo', ShiftRight: 'turbo', KeyL: 'turbo', KeyJ: 'derapa', KeyQ: 'derapa', KeyE: 'derapa', KeyC: 'vista' };
  addEventListener('keydown', e => { const k = TASTI[e.code]; if (!aperto || !k || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return; ultimo = 'tasti'; if (k === 'vista') return api.cambiaVista(); tasti.add(e.code); if (BOT[k]) { giu(k); if (api.subito) api.subito(); } });
  addEventListener('keyup', e => tasti.delete(e.code));
  const PAD = { 0: 'salto', 1: 'turbo', 5: 'turbo', 2: 'derapa', 4: 'derapa' }; let eraY = false;
  function leggiPad() { // A salto, B o dorsale destro turbo, X o dorsale sinistro derapa, Y vista. I grilletti: gas e retromarcia col volante, turbo e derapa se si va dove si punta
    const L = navigator.getGamepads ? navigator.getGamepads() : []; pad = null; for (const g of L) if (g && g.connected) { const B = i => g.buttons[i] && (g.buttons[i].pressed ? g.buttons[i].value || 1 : 0) || 0, ax = i => abs(g.axes[i] || 0) > .15 ? g.axes[i] : 0; let x = ax(0) || B(15) - B(14), y = -ax(1) || B(12) - B(13), a = 0; for (const i in PAD) if (B(i)) a |= BOT[PAD[i]]; if (guida === 'volante') { if (B(7) || B(6)) y = B(7) - B(6); } else { if (B(7) > .3) a |= K.TURBO; if (B(6) > .3) a |= K.DERAPA; } const Y = !!B(3); if (Y && !eraY && aperto) { ultimo = 'pad'; api.cambiaVista(); } eraY = Y; pad = { x, y, a }; if (a || hypot(x, y) > .3) ultimo = 'pad'; return; }
  }

  // ---- dalla levetta al comando
  const PUNTI = []; for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) if (hypot(x, y) >= 7.4) PUNTI.push([x, y, atan2(x, y)]); // le direzioni a tavoletta: con tutti i punti del bordo si sbaglia al più di tre o quattro gradi
  let ux = 0, uz = 1, fresco = true, da = 9, vb = NULLA, vA = 0, vm = 0; // (ux, uz): dov'è «su» nel campo; da: angolo della levetta l'ultima volta che l'ho preso dalla telecamera
  function su(dt, a, S, me) { // «Su» è dove guarda la telecamera. Con la vista sulla palla e il pollice quasi dritto è la palla stessa, un attimo avanti a dove rotola: la telecamera arriva sempre un po' dopo, e a seguirla la macchina le girerebbe intorno
    const d = G3.dir(), c = S && vista === 'palla' && S.car[me], t = atan2(d.x, d.z); let m = t, w = 0;
    if (c) { const B = S.palla, l = hypot(B.x - c.x, B.z - c.z), q = min(ANTICIPO, l / max(10, abs(c.v)) * .8); w = lim((.62 - abs(giro(a))) / .35, 0, 1) * lim((l - 1.6) / 2, 0, 1); m += lim(giro(atan2(B.x + B.vx * q - c.x, B.z + B.vz * q - c.z) - t), -1.2, 1.2) * w; }
    if (fresco || abs(giro(a - da)) > .35) { ux = sin(m); uz = cos(m); da = a; fresco = false; return; } // il pollice si è mosso davvero: si riparte da quello che si vede
    const o = atan2(ux, uz); m = o + lim(giro(m - o) * (1 - exp(-dt * (11 + 14 * w))), -12 * dt, 12 * dt); ux = sin(m); uz = cos(m); // il pollice sta fermo: la si segue con calma, niente serpente
  }
  function verso(x, y) { // direzione del campo → i due numeri più vicini; resta quella di prima se è ancora quasi giusta: meno comandi e volante più calmo
    const m = hypot(x, y), a = atan2(x, y); if (vb !== NULLA && abs(giro(a - vA)) < .07 && abs(m - vm) < .12) return vb; let X, Y;
    if (m > .94) { let w = 9; for (const q of PUNTI) { const d = abs(giro(q[2] - a)); if (d < w) { w = d; X = q[0]; Y = q[1]; } } } else { X = round(x * 8); Y = round(y * 8); }
    vA = atan2(X, Y); vm = m; return vb = (X + 8) * 17 + Y + 8;
  }
  const api = {
    TOCCO, BOT, lasciato: null, subito: null, cambiata: null, tocco,
    leggi(dt, S, me) {
      leggiPad(); const t = ora(), T = [...tasti].map(c => TASTI[c]), ha = k => T.includes(k) ? 1 : 0; let a = pad ? pad.a : 0, x = 0, y = 0;
      for (const k in BOT) if (ha(k) || tieni[k] > t) a |= BOT[k]; for (const L of dita.values()) for (const k of L) a |= BOT[k] || 0; for (const k in buco) if (buco[k] > t) a &= ~BOT[k];
      const mani = ultimo === 'mani' && dito, r = mani ? dito.r : 1; if (mani) { x = (dito.x - dito.x0) / r; y = (dito.y0 - dito.y) / r; } else if (ultimo === 'pad' && pad) { x = pad.x; y = pad.y; } else if (ultimo === 'tasti') { x = ha('dx') - ha('sx'); y = ha('su') - ha('giu'); }
      const l = hypot(x, y), p = l ? lim((l - MORTA) / (PIENO - MORTA), 0, 1) : 0; api.forza = p; api.ang = atan2(x, y); if (!p) { fresco = true; vb = NULLA; return { a, b: NULLA }; }
      if (guida === 'volante') { // col dito basta appoggiarlo e spostarlo: il gas c'è finché non si tira in giù. In aria conta la direzione vera, per la capriola
        let gx = x, gy = y; if (mani && (!S || !S.car[me] || S.car[me].ter)) { gx = lim((abs(x) - .14) / .62, 0, 1) * Math.sign(x); gy = (abs(api.ang) < 1.95 ? 1 : -1) * p; } return { a, b: (round(lim(gx, -1, 1) * 8) + 8) * 17 + round(lim(gy, -1, 1) * 8) + 8 };
      }
      x *= p / l; y *= p / l; su(dt, api.ang, S, me); return { a: a | K.MONDO, b: verso(ux * y - uz * x, uz * y + ux * x) }; // destra dello schermo = (-uz, ux)
    },
    zone(z) { zone = z; }, lascia() { dito = null; dita.clear(); tasti.clear(); for (const k in tieni) tieni[k] = 0; fresco = true; vb = NULLA; if (api.lasciato) api.lasciato(); },
    apri(on) { if (on === aperto) return; aperto = on; if (!on) api.lascia(); },
    cambiaVista() { vista = vista === 'palla' ? 'auto' : 'palla'; store.set('vistaG', vista); fresco = true; if (api.cambiata) api.cambiata(vista); return vista; },
    get guida() { return guida; }, set guida(v) { guida = v; store.set('guidaG', v); }, get misura() { return misura; }, set misura(v) { misura = v; store.set('misG', v); }, get manca() { return manca; }, set manca(v) { manca = v ? 1 : 0; store.set('manG', manca); }, get vista() { return vista; },
    get usa() { return ultimo; }, get dito() { return dito; }, get raggio() { return raggio(); }, get aperto() { return aperto; }, forza: 0, ang: 0
  };
  addEventListener('blur', () => api.lascia()); addEventListener('pagehide', () => api.lascia()); document.addEventListener('visibilitychange', () => { if (document.hidden) api.lascia(); });
  return api;
})();

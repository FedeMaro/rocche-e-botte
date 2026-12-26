// Rete e torneo. Tutto viaggia nella "presenza" della stanza (sempre l'ultimo stato completo),
// quindi un messaggio perso non rompe nulla. Chi crea il torneo ospita: ordina i comandi e tiene i punti.
//  h = torneo   g = partita (orologio + registro comandi)   jn/rd/su/q/ak = dati di ogni giocatore
const NET = (() => {
  let room = null, seen = 0;
  const N = { on: false, dead: false, me: '', t: null, host: false, local: false, match: null, join: '', ready: '', changed() {} };
  try { N.me = sessionStorage.getItem('rb-id') || ''; if (!N.me) sessionStorage.setItem('rb-id', N.me = Math.random().toString(36).slice(2, 10)); } catch { N.me = Math.random().toString(36).slice(2, 10); }
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const text = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
  const keep = id => { try { sessionStorage.setItem('rb-join', id); } catch {} };
  const nick = () => store.get('nick', '') || 'Botte ' + N.me.slice(0, 3);
  const send = p => { if (room) room.presence(p).catch(() => {}); };
  const others = () => room ? room.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.v === SIM.VER) : [];
  Object.defineProperty(N, 'stale', { get: () => !!room && room.peers().some(p => !p.sameTab && p.kind === 'viewer' && p.presence.id && p.presence.v !== SIM.VER) }); // qualcuno ha una pagina vecchia

  // ---- torneo (solo chi ospita lo modifica)
  function schedule(t) {
    const n = t.pl.length, duel = [];
    for (let l = 0; l < t.legs; l++) for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) duel.push(l % 2 ? [b, a] : [a, b]);
    const all = [...Array(n).keys()];
    if (n < 3 || t.fmt === 'd') return duel;
    if (t.fmt === 'm') return Array.from({ length: t.legs * 3 }, (_, i) => all.map(k => (k + i) % n));
    return [...duel, all];
  }
  const save = () => { if (N.host && !N.local) store.set('tour', { at: Date.now(), t: N.t }); };
  const pub = () => { if (N.host && !N.local) send({ h: N.t }); save(); N.changed(); };
  function newTour(local) {
    N.leave(); N.host = true; N.local = !!local; N.match = null;
    N.t = { id: Math.random().toString(36).slice(2, 8), ph: 'lobby', fmt: 'x', legs: 1, map: store.get('map', 0), mp: -1, pl: [{ id: N.me, n: nick() }], sch: [], i: 0, sc: [0], w: [0], mk: '', su: [], last: null };
    if (!local) pub();
  }
  N.create = () => { if (P2P && P2P.client) P2P.own(); newTour(false); };
  N.saved = () => { const s = store.get('tour', null); return s && s.t && s.t.pl && s.t.ph !== 'end' && Date.now() - s.at < 6 * 36e5 ? s.t : null; };
  N.resume = () => {
    const t = N.saved(); if (!t) return; N.leave(); if (P2P && P2P.client) P2P.own();
    N.host = true; N.local = false; N.t = t; t.pl[0].id = N.me; if (t.ph === 'play') prep(); pub();
  };
  N.train = n => { newTour(true); N.t.fmt = n > 1 ? 'm' : 'd'; for (let i = 0; i < n; i++) N.addBot(); N.t.legs = 1; N.start(); N.t.sch = [N.t.pl.map((_, i) => i)]; N.setReady(); };
  const BOTS = ['Bot Barbera', 'Bot Malvasia'];
  N.addBot = () => { const t = N.t; if (t.pl.length > 2) return; const n = BOTS.find(b => !t.pl.some(p => p.n === b)); t.pl.push({ id: 'bot-' + n, n, b: 1 }); t.sc.push(0); t.w.push(0); pub(); };
  N.kick = i => { const t = N.t; if (t.ph !== 'lobby' || !i) return; t.pl.splice(i, 1); t.sc.pop(); t.w.pop(); pub(); };
  N.set = (k, v) => { N.t[k] = v; if (k === 'map') store.set('map', v); pub(); };
  N.start = () => { const t = N.t; t.sc = t.pl.map(() => 0); t.w = t.pl.map(() => 0); t.i = 0; t.last = null; t.sch = schedule(t); prep(); };
  function prep() { const t = N.t; t.ph = 'prep'; t.mk = t.id + '-' + t.i + '-' + Math.random().toString(36).slice(2, 5); t.su = []; N.ready = '';
    if (t.map) t.mp = t.map - 1; else { const l = SIM.MAPS.map((_, i) => i).filter(i => i !== t.mp); t.mp = l[Math.floor(Math.random() * l.length)]; } pub(); } // la mappa si sa prima, così si può adattare il castello
  N.next = () => { const t = N.t; if (t.ph === 'lobby') return; t.i++; if (t.i >= t.sch.length) { t.ph = 'end'; N.match = null; pub(); } else prep(); };
  N.again = () => { N.t.ph = 'lobby'; N.match = null; pub(); };
  N.setReady = () => { N.ready = N.t.mk; send({ rd: N.ready, su: mySetup() }); hostTick(); N.changed(); };
  N.join = id => { N.join_ = id; seen = performance.now(); keep(id); N.host = N.local = false; send({ jn: id, n: nick(), id: N.me, rd: '', su: mySetup() }); };
  N.leave = () => { N.join_ = ''; keep(''); N.raw = ''; N.t = null; N.host = N.local = false; N.match = null; N.ready = ''; send({ jn: null, h: null, g: null, q: null, ak: null, rd: null, su: null }); };
  N.rooms = () => others().map(p => clean(p.presence.h)).filter(Boolean);
  N.online = id => id === N.me || id.startsWith('bot-') || others().some(p => p.presence.id === id);
  N.readyOf = i => { const p = N.t.pl[i]; return p.b || (p.id === N.me ? N.ready === N.t.mk : others().some(o => o.presence.id === p.id && o.presence.rd === N.t.mk)); };
  N.myIdx = () => N.t ? N.t.pl.findIndex(p => p.id === N.me) : -1;

  function clean(h) { // ciò che arriva dagli altri non è fidato: si ricontrolla tutto
    try {
      if (!h || !['lobby', 'prep', 'play', 'res', 'end'].includes(h.ph) || !Array.isArray(h.pl) || !h.pl.length || h.pl.length > 3) return null;
      const n = h.pl.length, num = a => h.pl.map((_, i) => Number(a && a[i]) || 0);
      const sch = (Array.isArray(h.sch) ? h.sch : []).slice(0, 30).map(m => m.filter(i => int(i, 0, n - 1)).slice(0, 3)).filter(m => m.length > 1);
      return { id: text(h.id, 12), ph: h.ph, fmt: text(h.fmt, 1), legs: int(h.legs, 1, 3) ? h.legs : 1, pl: h.pl.map(p => ({ id: text(p.id, 24), n: text(p.n, 14) || 'Botte', b: p.b ? 1 : 0 })), sch, i: int(h.i, 0, 99) ? h.i : 0, sc: num(h.sc), w: num(h.w), mk: text(h.mk, 30), su: (Array.isArray(h.su) ? h.su : []).slice(0, 3).map(s => text(s, 60)), sd: int(h.sd, 1, 2147483647) ? h.sd : 1, map: int(h.map, 0, SIM.MAPS.length) ? h.map : 0, mp: int(h.mp, 0, SIM.MAPS.length - 1) ? h.mp : 0, last: Array.isArray(h.last) ? h.last.map(Number) : null };
    } catch { return null; }
  }

  // ---- partita
  function newMatch(t) {
    const m = t.sch[t.i]; if (!m || t.su.length !== m.length) return null;
    return { key: t.mk, S: SIM.create(t.su, t.sd, t.mp), pl: m, me: m.indexOf(N.myIdx()), log: [], T: 0, at: performance.now(), rest: 0, frac: 0, done: false, seq: {}, q: [], ptr: 0, bots: {}, lag: 0 };
  }
  N.act = (u, vx, vy) => { // interi: vedi il formato dei comandi in sim.js
    const M = N.match; if (!M || M.me < 0) return; vx = Math.round(vx); vy = Math.round(vy);
    if (N.host) { M.log.push([M.T, M.me, u, vx, vy]); return; }
    M.q.push([Date.now() * 10 + M.q.length, u, vx, vy]); if (M.q.length > 8) M.q.shift();
    send({ q: [M.key, M.q] });
  };
  function hostTick() {
    const t = N.t; if (!N.host || !t) return;
    const ps = others();
    if (!N.local) for (const p of ps) { // ingressi, rientri, uscite
      const d = p.presence, id = text(d.id, 24), nm = text(d.n, 14) || 'Botte';
      const i = t.pl.findIndex(x => x.id === id);
      if (d.jn !== t.id) { if (i > 0 && t.ph === 'lobby') N.kick(i); continue; }
      if (!id || i >= 0) { if (i > 0 && t.pl[i].n !== nm) { t.pl[i].n = nm; pub(); } continue; }
      const back = t.pl.findIndex(x => !x.b && x.n === nm && !N.online(x.id));
      if (back > 0) { t.pl[back].id = id; pub(); }
      else if (t.ph === 'lobby' && t.pl.length < 3) { t.pl.push({ id, n: nm }); t.sc.push(0); t.w.push(0); pub(); }
    }
    if (t.ph === 'prep' && t.sch[t.i] && t.sch[t.i].every(N.readyOf)) N.go();
    const M = N.match; if (!M || M.key !== t.mk || (t.ph !== 'play' && t.ph !== 'res')) return;
    const now = performance.now(), adv = Math.min(60, Math.floor((now - M.at) / 1000 * SIM.TPS));
    if (t.ph === 'play') {
      for (const p of ps) {
        const k = M.pl.findIndex(i => t.pl[i].id === p.presence.id), q = p.presence.q;
        if (k < 0 || !Array.isArray(q) || q[0] !== M.key || !Array.isArray(q[1])) continue;
        for (const c of q[1].slice(0, 8)) if (Array.isArray(c) && Number.isSafeInteger(c[0]) && c[0] > (M.seq[k] || 0) && int(c[1], 0, 18) && int(c[2], -9999, 9999) && int(c[3], -9999, 59999999)) {
          M.seq[k] = c[0]; if (M.log.length < 4000) M.log.push([M.T, k, c[1], c[2], c[3]]);
        }
      }
      const U = M.S.turn, k = U.p, B = M.bots; // il bot pensa, si muove, mira e spara
      if (U.ph === 'play' && t.pl[M.pl[k]].b && M.S.tick >= M.T - 1) {
        if (B.n !== U.n) { B.n = U.n; B.at = M.T; B.i = 0; B.plan = SIM.botPlan(M.S, k, .1); B.late = B.plan.go ? 95 : 0; }
        const age = M.T - B.at - (B.i > 1 ? B.late : 0), add = (...c) => M.log.push([M.T, k, ...c]);
        if (B.i === 0 && age > 25) { B.i = 1; if (B.plan.go) add(...B.plan.go); else if (B.plan.move) add(10, B.plan.move, 0); }
        if (B.i === 1 && age > 50) { B.i = 2; if (B.plan.move && !B.plan.go) add(10, 0, 0); }
        if (B.i === 2 && age > 58) { B.i = 3; B.plan = SIM.botPlan(M.S, k, .1); if (B.plan.free) add(...B.plan.free); if (B.plan.rage) add(13, 0, 0); }
        if (B.i === 3 && age > 72) { B.i = 4; const c = B.plan.shot; if (c && c[2]) add(11, c[0], SIM.packAim(c[1] / 100, c[2] / 100)); }
        if (B.i === 4 && age > 98) { B.i = 5; if (B.plan.shot) add(...B.plan.shot); }
      }
    }
    if (adv > 0) { M.T += adv; M.at = adv === 60 ? now : M.at + adv * 1000 / SIM.TPS; }
    if (!N.local) {
      let min = M.log.length;
      for (const p of ps) if (p.presence.jn === t.id) { const a = p.presence.ak; min = Math.min(min, Array.isArray(a) && a[0] === M.key && int(a[1], 0, 4000) ? a[1] : 0); }
      const s = Math.max(0, M.log.length - 35);
      send({ g: { k: M.key, T: M.T, n: M.log.length, s, l: M.log.slice(s), fs: min, f: min < s ? M.log.slice(min, Math.min(s, min + 35)) : [], a: M.pl.map((_, k) => M.seq[k] || 0) } });
    }
    N.advance();
    if (t.ph === 'play' && M.S.over) {
      t.ph = 'res'; t.last = M.S.ranks.slice();
      M.pl.forEach((i, k) => { const r = M.S.ranks[k]; t.sc[i] += M.S.tie && r === 0 ? 1 : r === 0 ? 3 : r === 1 && M.pl.length === 3 ? 1 : 0; if (r === 0 && !M.S.tie) t.w[i]++; });
      pub();
    }
  }
  N.go = () => { // si parte: i setup diventano pubblici
    const t = N.t, ps = others(); if (t.ph !== 'prep') return;
    t.su = t.sch[t.i].map(i => {
      const p = t.pl[i], o = ps.find(o => o.presence.id === p.id), s = p.b ? null : p.id === N.me ? mySetup() : o && o.presence.su;
      return SIM.check(s).ok ? s : SIM.PRESETS[Math.floor(Math.random() * SIM.PRESETS.length)].s;
    });
    t.sd = 1 + Math.floor(Math.random() * 2147483646); t.ph = 'play'; N.match = newMatch(t); pub();
  };
  function clientTick() {
    if (!N.join_ || N.host) return;
    const h = others().find(p => p.presence.h && p.presence.h.id === N.join_);
    N.lost = !h; if (!h) { if (performance.now() - seen > 3000) N.changed(); return; }
    seen = performance.now();
    const raw = JSON.stringify(h.presence.h);
    if (raw !== N.raw) { N.raw = raw; const t = clean(h.presence.h); if (t) { N.t = t; if (t.ph === 'play' || t.ph === 'res') { if (!N.match || N.match.key !== t.mk) N.match = newMatch(t); } else N.match = null; N.changed(); } }
    const g = h.presence.g, M = N.match;
    if (!M || !g || g.k !== M.key || g === M.raw) return; M.raw = g;
    const add = (s, l) => { if (int(s, 0, 4000) && Array.isArray(l)) l.slice(0, 40).forEach((c, i) => { if (s + i === M.log.length && Array.isArray(c) && c.length === 5 && c.every(Number.isInteger)) M.log.push(c); }); };
    const had = M.log.length; add(g.fs, g.f); add(g.s, g.l);
    if (M.log.length >= g.n && int(g.T, 0, 200000)) M.T = Math.max(M.T, g.T);
    if (M.log.length !== had || !M.acked) { M.acked = 1; send({ ak: [M.key, M.log.length] }); }
    if (M.me >= 0 && Array.isArray(g.a) && M.q.length) { const k = M.q.length; M.q = M.q.filter(c => c[0] > g.a[M.me]); if (M.q.length !== k) send({ q: [M.key, M.q] }); }
  }
  // Fa avanzare la simulazione locale verso l'orologio di chi ospita
  N.advance = () => {
    const M = N.match; if (!M) return;
    const now = performance.now(), dt = Math.min(1, (now - (M.last || now)) / 1000); M.last = now;
    const lag = M.T - M.S.tick, want = N.host ? 1 : 4;
    let rate = lag > 60 ? 0 : 1 + Math.max(-.5, Math.min(1, (lag - want) * .06));
    M.rest += dt * SIM.TPS * rate; if (lag > 60) M.rest = Math.min(lag - want, 300);
    M.quiet = lag > 60;
    while (M.rest >= 1 && M.S.tick < M.T) {
      M.rest--; const c = [];
      while (M.ptr < M.log.length && M.log[M.ptr][0] <= M.S.tick) c.push(M.log[M.ptr++]);
      SIM.step(M.S, c); if (M.quiet) M.S.ev.length = 0;
    }
    if (M.S.tick >= M.T) M.rest = Math.min(M.rest, .99);
    M.frac = Math.min(1, M.rest);
  };
  N.name = v => { store.set('nick', v); if (N.host && N.t && !N.local) { N.t.pl[0].n = nick(); pub(); } send({ n: nick() }); };
  setInterval(() => { clientTick(); hostTick(); N.advance(); }, 50);

  (async () => {
    const fail = () => { N.dead = true; N.on = false; N.changed(); };
    try {
      const r = P2P ? P2P.room() : await claude.use('room'); if (!r) return fail();
      room = r; r.onConnection(c => { N.on = c; N.changed(); }, fail);
      r.onPeers(() => { clientTick(); hostTick(); N.changed(); }, fail);
      send({ id: N.me, n: nick(), v: SIM.VER });
      let j = ''; try { j = sessionStorage.getItem('rb-join') || ''; } catch {} if (j && !(P2P && !P2P.client)) N.join(j); // ricarica pagina: rientra da solo
    } catch { fail(); }
  })();
  return N;
})();

// Rete e torneo. Tutto viaggia nella "presenza" della stanza (sempre l'ultimo stato completo),
// quindi un messaggio perso non rompe nulla. Chi crea il torneo ospita: ordina i comandi e tiene i punti.
// Se chi ospita sparisce, il comando passa a un altro giocatore (t.h, t.ep) e chi torna rientra da ospite.
//  h = torneo   g = partita (orologio + registro comandi)   jn/rd/su/q/ak = dati di ogni giocatore
const NET = (() => {
  let room = null, seen = 0, hid = '', back = null, checking = false, lastTick = 0, lone = 0, outage = 0, probe = 0, tries = 0, was = false, savedAt = 0, beatAt = 0; const pulse = new Map(); // was: la rete era su, outage: poi è caduta
  const alive = {}, off = {}, ems = {}, known = {}; // ultimi segni di vita, assenze, reazioni viste, castelli già usati
  const N = { on: false, dead: false, me: '', t: null, host: false, local: false, match: null, join: '', ready: '', trio: [], changed() {}, note() {}, onReact() {} };
  try { N.me = sessionStorage.getItem('rb-id') || ''; if (!N.me) sessionStorage.setItem('rb-id', N.me = Math.random().toString(36).slice(2, 10)); } catch { N.me = Math.random().toString(36).slice(2, 10); }
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const text = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
  const keep = (id, k = 'rb-join') => { try { sessionStorage.setItem(k, id); } catch {} };
  const RUN = ['prep', 'play', 'res'], rank = h => h.ep * 4 + 3 - h.h, SURE = SIM.MAPS.length + 1; // SURE: mappa scelta a turno dai giocatori
  const online = () => !P2P ? Promise.resolve(N.on) : location.protocol.startsWith('http') ? fetch(location.pathname + '?' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(() => true, () => false) : Promise.resolve(true);
  const nick = () => store.get('nick', '') || 'Botte ' + N.me.slice(0, 3);
  const send = p => { if (room) room.presence(p).catch(() => {}); };
  const others = () => room ? room.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.v === SIM.VER && breathes(p)) : [];
  // Nella stanza di Claude chi si addormenta resta in elenco: si guarda se il suo battito va avanti (P2P lo fa già per conto suo).
  function breathes(p) { const b = p.presence.bt, now = performance.now(); if (P2P || !Number.isInteger(b)) return true; const o = pulse.get(p.peer); if (!o || o[0] !== b) { pulse.set(p.peer, [b, now]); return true; } return now - o[1] < 7000; }
  const beat = () => { const now = performance.now(); if (!P2P && N.t && !N.local && now - beatAt > 2000) { beatAt = now; send({ bt: Date.now() / 1000 | 0 }); } };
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
  const save = () => { if (!N.host || N.local) return; savedAt = performance.now(); const M = N.match; store.set('tour', { at: Date.now(), t: N.t, code: P2P ? P2P.code : '', M: M && M.key === N.t.mk ? { key: M.key, T: M.T, log: M.log, seq: M.seq } : null }); };
  const pub = () => { if (N.host && !N.local) send({ h: N.t }); save(); N.changed(); };
  function newTour(local) {
    N.leave(); N.host = true; N.local = !!local; N.match = null; if (!local && P2P) P2P.own();
    N.t = { id: Math.random().toString(36).slice(2, 8), ph: 'lobby', ep: 0, h: 0, fmt: 'x', legs: 1, map: store.get('map', 0), mp: -1, rule: store.get('rule', 0), rl: 0, no: [], pk: -1, ch: -1, ord: [], st: [], pl: [{ id: N.me, n: nick() }], sch: [], i: 0, sc: [0], w: [0], mk: '', su: [], last: null };
    if (!local) { keep(N.t.id, 'rb-host'); pub(); }
  }
  N.create = () => newTour(false);
  N.saved = () => { const s = store.get('tour', null); return s && s.t && s.t.pl && s.t.ph !== 'end' && Date.now() - s.at < 6 * 36e5 ? s.t : null; };
  N.resume = () => {
    const t = N.saved(), s = store.get('tour', null); if (!t) return; N.leave(); t.ep = (t.ep || 0) + 1; t.h = t.h || 0; t.pl[t.h].id = N.me;
    N.host = true; N.local = false; N.t = t; keep(t.id, 'rb-host'); lone = outage = 0; was = false; lastTick = performance.now();
    if (t.ph === 'play' || t.ph === 'res') { const M = newMatch(t), m = s.M; if (M && m && m.key === t.mk) { M.log = m.log; M.T = m.T; M.seq = m.seq || {}; N.match = M; } else if (t.ph === 'play') prep(); }
    // sono stato via a lungo: può darsi che un altro abbia preso il comando, quindi prima lo cerco
    if (P2P && RUN.includes(t.ph) && Date.now() - s.at > 7000 && t.pl.some((p, i) => !p.b && i !== t.h)) { t.ep--; seek(9000, s.code || P2P.code); } else { if (P2P) P2P.host(s.code); pub(); }
  };
  N.train = n => { newTour(true); N.t.fmt = n > 1 ? 'm' : 'd'; for (let i = 0; i < n; i++) N.addBot(); N.t.legs = 1; N.start(); N.t.sch = [N.t.pl.map((_, i) => i)]; N.setReady(); };
  const BOTS = ['Bot Barbera', 'Bot Malvasia'];
  N.addBot = () => { const t = N.t; if (t.pl.length > 2) return; const n = BOTS.find(b => !t.pl.some(p => p.n === b)); t.pl.push({ id: 'bot-' + n, n, b: 1 }); t.sc.push(0); t.w.push(0); pub(); };
  N.kick = i => { const t = N.t; if (t.ph !== 'lobby' || i === t.h) return; t.pl.splice(i, 1); if (i < t.h) t.h--; t.sc.pop(); t.w.pop(); pub(); };
  N.set = (k, v) => { N.t[k] = v; if (k === 'map' || k === 'rule') store.set(k, v); pub(); };
  N.start = () => { const t = N.t; t.sc = t.pl.map(() => 0); t.w = t.pl.map(() => 0); t.i = 0; t.last = null; t.st = t.pl.map(() => ({ d: 0, b: 0, k: '', s: 0, h: 0, r: 0, o: 0 })); t.sch = schedule(t); prep(); };
  function prep() { const t = N.t; t.ph = 'prep'; t.mk = t.id + '-' + t.i + '-' + Math.random().toString(36).slice(2, 5); t.su = []; N.ready = ''; N.vt = null; const any = n => Math.floor(Math.random() * n);
    t.rl = t.rule === SIM.RULES.length ? 1 + any(SIM.RULES.length - 1) : t.rule || 0; t.no = []; t.pk = t.ch = -1;
    if (t.map && t.map < SURE) t.mp = t.map - 1; else { const l = SIM.MAPS.map((_, i) => i).filter(i => i !== t.mp).sort(() => Math.random() - .5); if (t.mp >= 0) l.push(t.mp); t.ord = l; t.mp = l[0]; }
    if (t.map === SURE && t.sch[t.i]) { const m = t.sch[t.i].filter(i => !t.pl[i].b), all = t.pl.map((_, i) => i).filter(i => m.includes(i)); if (m.length) { t.ch = all[t.i % all.length]; t.no = t.pl.map(() => -1); } } pub(); }
  // mappa a turno: uno sceglie, gli altri ne scartano una a testa
  N.vote = (pick, no) => { N.vt = [N.t.mk, pick, no]; send({ vt: N.vt }); hostTick(); N.changed(); };
  function votes(t, ps) {
    if (t.map !== SURE || t.ch < 0) return; const top = SIM.MAPS.length - 1, of = i => { const p = t.pl[i], v = p.id === N.me ? N.vt : (ps.find(o => o.presence.id === p.id) || { presence: {} }).presence.vt; return Array.isArray(v) && v[0] === t.mk ? v : null; };
    const no = t.pl.map((_, i) => { const v = i !== t.ch && t.sch[t.i].includes(i) && of(i); return v && int(v[2], 0, top) ? v[2] : -1; }), v = of(t.ch), pk = v && int(v[1], 0, top) && !no.includes(v[1]) ? v[1] : -1;
    const mp = pk >= 0 ? pk : t.ord.find(i => !no.includes(i)); if (pk !== t.pk || mp !== t.mp || no.join() !== t.no.join()) { t.pk = pk; t.no = no; t.mp = mp; pub(); }
  }
  const setup = () => N.t && N.t.rl === 3 ? SIM.trim(mySetup(), N.trio) : mySetup();
  N.setup = setup; N.touch = () => { if (N.ready) send({ su: setup() }); }; // castello o squadra cambiati dopo il Pronto

  N.next = () => { const t = N.t; if (t.ph === 'lobby') return; t.i++; if (t.i >= t.sch.length) { t.ph = 'end'; N.match = null; pub(); } else prep(); };
  N.again = () => { N.t.ph = 'lobby'; N.match = null; pub(); };
  N.setReady = () => { N.ready = N.t.mk; send({ rd: N.ready, su: setup() }); hostTick(); N.changed(); };
  N.join = id => { N.join_ = id; seen = performance.now(); keep(id); N.host = N.local = false; send({ jn: id, n: nick(), id: N.me, rd: '', su: mySetup() }); };
  N.leave = () => { if (N.host && !N.local && N.t && RUN.includes(N.t.ph) && N.t.pl.filter(p => !p.b).length > 1) { if (P2P) P2P.cede(); store.set('tour', null); } back = null; hid = ''; keep('', 'rb-host'); N.join_ = ''; keep(''); N.raw = ''; N.t = null; N.host = N.local = false; N.match = null; N.ready = ''; send({ jn: null, h: null, g: null, bt: null, q: null, ak: null, rd: null, su: null, vt: null }); };
  N.rooms = () => others().map(p => clean(p.presence.h)).filter(Boolean);
  N.online = id => id === N.me || id.startsWith('bot-') || others().some(p => p.presence.id === id);
  N.readyOf = i => { const p = N.t.pl[i]; return p.b || (p.id === N.me ? N.ready === N.t.mk : others().some(o => o.presence.id === p.id && o.presence.rd === N.t.mk)); };
  N.myIdx = () => N.t ? N.t.pl.findIndex(p => p.id === N.me) : -1;

  function clean(h) { // ciò che arriva dagli altri non è fidato: si ricontrolla tutto
    try {
      if (!h || !['lobby', 'prep', 'play', 'res', 'end'].includes(h.ph) || !Array.isArray(h.pl) || !h.pl.length || h.pl.length > 3) return null;
      const n = h.pl.length, num = a => h.pl.map((_, i) => Number(a && a[i]) || 0);
      const sch = (Array.isArray(h.sch) ? h.sch : []).slice(0, 30).map(m => m.filter(i => int(i, 0, n - 1)).slice(0, 3)).filter(m => m.length > 1);
      const st = a => (Array.isArray(a) ? a : []).slice(0, n).map(q => ({ d: Number(q && q.d) || 0, b: Number(q && q.b) || 0, k: SIM.UNIT[q && q.k] || q && q.k === 'K' ? q.k : '', s: Number(q && q.s) || 0, h: Number(q && q.h) || 0, r: Number(q && q.r) || 0, o: Number(q && q.o) || 0 }));
      const top = SIM.MAPS.length - 1, list = (a, m) => (Array.isArray(a) ? a : []).slice(0, m).map(v => int(v, 0, top) ? v : -1), own = int(h.h, 0, n - 1) ? h.h : 0;
      return { ep: int(h.ep, 0, 9999) ? h.ep : 0, h: own, rule: int(h.rule, 0, SIM.RULES.length) ? h.rule : 0, rl: int(h.rl, 0, SIM.RULES.length - 1) ? h.rl : 0, no: list(h.no, 3), pk: int(h.pk, 0, top) ? h.pk : -1, ch: int(h.ch, 0, n - 1) ? h.ch : -1, ord: list(h.ord, 9), st: st(h.st), id: text(h.id, 12), ph: h.ph, fmt: text(h.fmt, 1), legs: int(h.legs, 1, 3) ? h.legs : 1, pl: h.pl.map(p => ({ id: text(p.id, 24), n: text(p.n, 14) || 'Botte', b: p.b ? 1 : 0 })), sch, i: int(h.i, 0, 99) ? h.i : 0, sc: num(h.sc), w: num(h.w), mk: text(h.mk, 30), su: (Array.isArray(h.su) ? h.su : []).slice(0, 3).map(s => text(s, 60)), sd: int(h.sd, 1, 2147483647) ? h.sd : 1, map: int(h.map, 0, SURE) ? h.map : 0, mp: int(h.mp, 0, SIM.MAPS.length - 1) ? h.mp : 0, last: Array.isArray(h.last) ? h.last.map(Number) : null };
    } catch { return null; }
  }

  // ---- partita
  function newMatch(t) {
    const m = t.sch[t.i]; if (!m || t.su.length !== m.length) return null;
    m.forEach((i, k) => { known[t.pl[i].n] = t.su[k]; });
    return { key: t.mk, ep: t.ep, S: SIM.create(t.su, t.sd, t.mp, t.rl), pl: m, me: m.indexOf(N.myIdx()), log: [], T: 0, at: performance.now(), rest: 0, frac: 0, done: false, seq: {}, q: [], ptr: 0, bots: {}, lag: 0 };
  }
  N.act = (u, vx, vy) => { // interi: vedi il formato dei comandi in sim.js
    const M = N.match; if (!M || M.me < 0) return; vx = Math.round(vx); vy = Math.round(vy);
    if (N.host) { M.log.push([M.T, M.me, u, vx, vy]); return; }
    M.q.push([Date.now() * 10 + M.q.length, u, vx, vy]); if (M.q.length > 8) M.q.shift();
    send({ q: [M.key, M.q] });
  };
  function hostTick() {
    const t = N.t, tk = performance.now(), gap = tk - lastTick; lastTick = tk; if (!N.host || !t) return;
    const ps = others();
    if (!N.local && RUN.includes(t.ph)) { // qualcuno ha preso il comando mentre non c'ero?
      const r = ps.map(p => p.presence.h && p.presence.h.id === t.id && clean(p.presence.h)).find(h => h && rank(h) > rank(t)); if (r) return yieldTo();
      if (P2P) {
        if (ps.some(p => p.presence.jn === t.id)) lone = outage = tries = 0; else if (!lone) lone = tk; if (P2P.wired) was = true; else if (was) outage = tk;
        if (t.pl.some((p, i) => !p.b && i !== t.h) && (gap > 9000 || lone && tk - lone > 7000 && (outage && P2P.wired || P2P.taken > lone && tk > probe))) { probe = tk + (30000 + Math.random() * 15000) * 2 ** Math.min(4, tries++); // se resta solo cerca sempre più di rado
          return seek(gap > 9000 ? 12000 : 8000); }
      }
      if (tk - savedAt > 1000) save();
    }
    for (const p of t.pl) if (p.b || N.online(p.id)) off[p.id] = 0; else if (!off[p.id]) off[p.id] = tk;
    if (!N.local) for (const p of ps) { // ingressi, rientri, uscite
      const d = p.presence, id = text(d.id, 24), nm = text(d.n, 14) || 'Botte';
      const i = t.pl.findIndex(x => x.id === id);
      if (d.jn !== t.id) { if (i >= 0 && t.ph === 'lobby') N.kick(i); continue; }
      if (!id || i >= 0) { if (i >= 0 && i !== t.h && t.pl[i].n !== nm) { t.pl[i].n = nm; pub(); } continue; }
      const old = t.pl.findIndex((x, i) => i !== t.h && !x.b && x.n === nm && !N.online(x.id));
      if (old >= 0) { t.pl[old].id = id; pub(); }
      else if (t.ph === 'lobby' && t.pl.length < 3) { t.pl.push({ id, n: nm }); t.sc.push(0); t.w.push(0); pub(); }
    }
    if (t.ph === 'prep') votes(t, ps); if (t.ph === 'prep' && t.sch[t.i] && t.sch[t.i].every(N.readyOf)) N.go();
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
      const U = M.S.turn, k = U.p, B = M.bots, who = k >= 0 && t.pl[M.pl[k]]; // il bot pensa, si muove, mira e spara; sostituisce anche chi manca da un po'
      if (U.ph === 'play' && who && (who.b || !N.local && off[who.id] && now - off[who.id] > 25000) && M.S.tick >= M.T - 1) {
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
      M.pl.forEach((i, k) => { const r = M.S.ranks[k]; t.sc[i] += M.S.tie && r === 0 ? 1 : r === 0 ? 3 : r === 1 && M.pl.length === 3 ? 1 : 0; if (r === 0 && !M.S.tie) t.w[i]++;
        const a = t.st[i], b = M.S.st[k]; if (a) { for (const x of ['d', 's', 'h', 'r', 'o']) a[x] += b[x]; a.d = Math.round(a.d * 10) / 10; if (b.b > a.b) { a.b = Math.round(b.b * 10) / 10; a.k = b.k; } } });
      pub();
    }
  }
  N.go = () => { // si parte: i setup diventano pubblici
    const t = N.t, ps = others(); if (t.ph !== 'prep') return;
    t.su = t.sch[t.i].map(i => {
      const p = t.pl[i], o = ps.find(o => o.presence.id === p.id), s = p.b ? null : p.id === N.me ? setup() : o && o.presence.su || known[p.n], q = SIM.check(s).ok ? s : SIM.PRESETS[Math.floor(Math.random() * SIM.PRESETS.length)].s;
      return t.rl === 3 && SIM.crew(q).length > 3 ? SIM.trim(q) : q;
    });
    t.sd = 1 + Math.floor(Math.random() * 2147483646); t.ph = 'play'; N.match = newMatch(t); pub();
  };
  function clientTick() {
    if (!N.join_ || N.host) return;
    const now = performance.now(), ps = others(), all = ps.filter(p => p.presence.h && p.presence.h.id === N.join_ ), gap = now - (N.beat || now); N.beat = now; if (gap > 3000) { seen = Math.max(seen, now - 1000); pulse.clear(); } // la pagina dormiva: non è chi ospita a mancare
    const h = all.find(p => p.presence.id === hid) || all.sort((a, b) => rank(clean(b.presence.h) || { ep: 0, h: 0 }) - rank(clean(a.presence.h) || { ep: 0, h: 0 }))[0];
    N.lost = !h; if (!h) { if (now - seen > 3000) N.changed(); if (back) { if (now > back.until) resumeHost(); } else heir(now); return; }
    if (back) { back = null; N.match = null; keep('', 'rb-host'); store.set('tour', null); if (P2P) P2P.cede(); } // il comando ormai è suo
    seen = now; hid = h.presence.id; for (const p of ps) if (p.presence.id) alive[p.presence.id] = now;
    const raw = JSON.stringify(h.presence.h);
    if (raw !== N.raw) { N.raw = raw; const t = clean(h.presence.h); if (t) { if (N.t && N.t.id === t.id && N.t.h !== t.h) N.note('Ora ospita ' + t.pl[t.h].n + ': si continua'); if (t.mk !== (N.t && N.t.mk)) { N.vt = null; N.ready = N.ready === t.mk ? t.mk : ''; } N.t = t;
      if (t.ph === 'play' || t.ph === 'res') { const o = N.match; if (!o || o.key !== t.mk || o.ep !== t.ep) { N.match = newMatch(t); if (N.match && o && o.key === t.mk) { N.match.q = o.q; send({ ak: [t.mk, 0] }); } } } else N.match = null; if (N.match) N.match.me = N.match.pl.indexOf(N.myIdx()); N.changed(); } } // cambiato chi ospita: si riparte dal suo registro. Chi rientra da una scheda nuova ritrova il posto un attimo dopo (me)
    const g = h.presence.g, M = N.match;
    if (!M || !g || g.k !== M.key || g === M.raw) return; M.raw = g; if (Array.isArray(g.a)) M.a = g.a;
    const add = (s, l) => { if (int(s, 0, 4000) && Array.isArray(l)) l.slice(0, 40).forEach((c, i) => { if (s + i === M.log.length && Array.isArray(c) && c.length === 5 && c.every(Number.isInteger)) M.log.push(c); }); };
    const had = M.log.length; add(g.fs, g.f); add(g.s, g.l);
    if (M.log.length >= g.n && int(g.T, 0, 200000)) M.T = Math.max(M.T, g.T);
    if (M.log.length !== had || !M.acked) { M.acked = 1; send({ ak: [M.key, M.log.length] }); }
    if (M.me >= 0 && Array.isArray(g.a) && M.q.length) { const k = M.q.length; M.q = M.q.filter(c => c[0] > g.a[M.me]); if (M.q.length !== k) send({ q: [M.key, M.q] }); }
  }
  // ---- passaggio di consegne
  function heir(now) { // chi ospita non risponde: tocca al primo giocatore ancora collegato
    const t = N.t, me = N.myIdx(); if (!t || me < 0 || !RUN.includes(t.ph) || checking) return;
    const turn = t.pl.map((_, i) => i).filter(i => i !== t.h && !t.pl[i].b && (i === me || alive[t.pl[i].id] > seen - 9000)).indexOf(me);
    if (turn < 0 || now - seen < (P2P ? 6000 : 10000) + turn * 9000) return;
    checking = true; online().then(ok => { setTimeout(() => { checking = false; }, ok ? 0 : 3000); if (ok && N.lost && N.t === t && !N.host && !back) takeover(); });
  }
  function takeover() {
    const t = N.t, M = N.match, now = performance.now(); t.ep++; t.h = N.myIdx(); probe = tries = 0; N.host = true; N.local = false; N.join_ = hid = ''; keep(''); keep(t.id, 'rb-host'); N.lost = false; lone = outage = 0; was = false; lastTick = now;
    if (M) { M.ep = t.ep; M.at = now; M.seq = {}; (M.a || []).forEach((v, k) => { M.seq[k] = v; }); flush(M); }
    if (P2P) P2P.host(P2P.code); send({ jn: null, q: null, ak: null, vt: null }); N.note('Chi ospitava è sparito: ora ospiti tu, si continua'); pub();
  }
  const flush = M => { for (const c of M.q) if (c[0] > (M.seq[M.me] || 0)) { M.seq[M.me] = c[0]; M.log.push([M.T, M.me, c[1], c[2], c[3]]); } M.q = []; };
  function guest(id) { N.host = N.local = false; N.join_ = id; hid = N.raw = ''; seen = performance.now(); keep(id); keep('', 'rb-host'); send({ h: null, g: null, jn: id, n: nick(), id: N.me, rd: N.ready, su: setup(), vt: N.vt || null }); }
  function yieldTo() { const id = N.t.id; store.set('tour', null); N.match = null; guest(id); N.changed(); }
  function seek(ms, code = P2P.code) { back = { t: N.t, M: N.match, until: performance.now() + ms }; guest(N.t.id); keep(N.t.id, 'rb-host'); N.lost = true; P2P.join(code); N.changed(); }
  function resumeHost() { // nessuno ha preso il comando: continuo io
    const { t, M } = back; back = null; N.host = true; N.join_ = ''; keep(''); keep(t.id, 'rb-host'); N.lost = false; N.t = t; N.match = M; t.ep++; lone = outage = 0; was = false; lastTick = performance.now(); if (M) { M.ep = t.ep; M.at = lastTick; flush(M); }
    P2P.host(P2P.code); send({ jn: null, q: null, ak: null, vt: null }); pub();
  }
  Object.defineProperty(N, 'seeking', { get: () => !!back });
  // ---- reazioni veloci
  let emAt = 0; N.react = i => { const now = Date.now(); if (now - emAt < 1200 || !N.t) return; emAt = now; send({ em: [now, i] }); const k = N.match ? N.match.pl.indexOf(N.myIdx()) : -1; N.onReact(k, i, N.myIdx()); };
  function reacts() { for (const p of others()) { const id = p.presence.id, e = p.presence.em, v = Array.isArray(e) && Number.isSafeInteger(e[0]) ? e[0] : 0; if (!id) continue; if (ems[id] !== undefined && v > ems[id] && int(e[1], 0, 9) && N.t) { const i = N.t.pl.findIndex(q => q.id === id); if (i >= 0) N.onReact(N.match ? N.match.pl.indexOf(i) : -1, e[1], i); } ems[id] = Math.max(ems[id] || 0, v); } }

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
      const cut = c.some(q => q[2] <= 6) ? { S: structuredClone(M.S), from: M.ptr - c.length } : null; // istantanea prima di ogni tiro, per il replay
      SIM.step(M.S, c); if (cut && M.S.ev.some(e => e.e === 'fire')) { cut.S.ev.length = 0; M.snap = cut; } if (M.quiet) M.S.ev.length = 0;
    }
    if (M.S.tick >= M.T) M.rest = Math.min(M.rest, .99);
    M.frac = Math.min(1, M.rest);
  };
  N.name = v => { store.set('nick', v); if (N.host && N.t && !N.local) { N.t.pl[N.t.h].n = nick(); pub(); } send({ n: nick() }); };
  setInterval(() => { beat(); clientTick(); hostTick(); N.advance(); reacts(); }, 50);

  (async () => {
    const fail = () => { N.dead = true; N.on = false; N.changed(); };
    try {
      const r = P2P ? P2P.room() : await claude.use('room'); if (!r) return fail();
      room = r; r.onConnection(c => { N.on = c; N.changed(); }, fail);
      r.onPeers(() => { clientTick(); hostTick(); N.changed(); }, fail);
      send({ id: N.me, n: nick(), v: SIM.VER });
      let j = ''; try { j = sessionStorage.getItem('rb-join') || ''; } catch {} let o = ''; try { o = sessionStorage.getItem('rb-host') || ''; } catch {} const s = N.saved(); // ricarica pagina: rientra da solo
      if (o && s && s.id === o) N.resume(); else if (j && !(P2P && !P2P.client)) N.join(j);
    } catch { fail(); }
  })();
  return N;
})();

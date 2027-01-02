// Rete e torneo. Tutto viaggia nella "presenza" della stanza (sempre l'ultimo stato completo),
// quindi un messaggio perso non rompe nulla. Chi crea il torneo ospita: ordina i comandi e tiene i punti.
// Se chi ospita sparisce, il comando passa a un altro giocatore (t.h, t.ep) e chi torna rientra da ospite.
//  h = torneo   g = partita (orologio + registro comandi)   jn/rd/su/q/ak = dati di ogni giocatore
// Qui non c'è niente di un gioco in particolare: tutto passa dai campi di GIOCHI (vedi CONTRATTO.md).
const NET = (() => {
  let room = null, seen = 0, hid = '', back = null, checking = false, lastTick = 0, lone = 0, outage = 0, probe = 0, tries = 0, was = false, savedAt = 0, beatAt = 0, nap = 0; const pulse = new Map(); // was: la rete era su, outage: poi è caduta
  const alive = {}, off = {}, ems = {}, known = {}; // ultimi segni di vita, assenze, reazioni viste, castelli già usati
  const N = { on: false, dead: false, me: '', t: null, host: false, local: false, match: null, join: '', ready: '', changed() {}, note() {}, onReact() {} };
  try { N.me = sessionStorage.getItem('rb-id') || ''; if (!N.me) sessionStorage.setItem('rb-id', N.me = Math.random().toString(36).slice(2, 10)); } catch { N.me = Math.random().toString(36).slice(2, 10); }
  const BAG = 600; // caratteri che ogni giocatore può portare con G.porta
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const text = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
  const keep = (id, k = 'rb-join') => { try { sessionStorage.setItem(k, id); } catch {} };
  const RUN = ['prep', 'play', 'res'], rank = h => h.ep * 4 + 3 - h.h, SURE = 99, MAX = 4; // SURE: mappa scelta a turno dai giocatori, oppure regola a sorpresa
  const online = () => !P2P ? Promise.resolve(N.on) : location.protocol.startsWith('http') ? fetch(location.pathname + '?' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(() => true, () => false) : Promise.resolve(true);
  const nick = () => store.get('nick', '') || 'Ospite ' + N.me.slice(0, 3);
  const now_ = t => { const m = t && t.sch[t.i]; return m ? GIOCHI.read(m) : null; }; N.now = () => now_(N.t); // l'incontro in corso: { g, m, p }
  const game = t => { const m = now_(t); return m && GIOCHI[m.g] || GIOCHI.list[0]; }; Object.defineProperty(N, 'G', { get: () => N.t ? game(N.t) : null });
  const kits = () => { const o = {}, G = N.G; for (const g of GIOCHI.list) o[g.id] = g === G && N.t.ph !== 'lobby' ? g.entry(N.t.rl) : g.mine(); return o; }; // quello che porto in campo, gioco per gioco
  const bag = () => { const G = N.G; return G && G.porta && N.t.ph !== 'lobby' ? text(G.porta(), BAG) : ''; }; // ciò che un gioco porta solo per questo incontro (le domande private di Covo Quiz): viaggia cifrato e non resta a nessuno
  const send = p => { if (room) room.presence(p).catch(() => {}); };
  const others = () => room ? room.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.v === GIOCHI.VER && breathes(p)) : [];
  // Nella stanza di Claude chi si addormenta resta in elenco: si guarda se il suo battito va avanti (P2P lo fa già per conto suo).
  function breathes(p) { const b = p.presence.bt, now = performance.now(); if (P2P || !Number.isInteger(b)) return true; const o = pulse.get(p.peer); if (!o || o[0] !== b) { pulse.set(p.peer, [b, now]); return true; } return now - o[1] < 7000; }
  const beat = () => { const now = performance.now(); if (!P2P && N.t && !N.local && now - beatAt > 2000) { beatAt = now; send({ bt: Date.now() / 1000 | 0 }); } };
  Object.defineProperty(N, 'stale', { get: () => !!room && room.peers().some(p => !p.sameTab && p.kind === 'viewer' && p.presence.id && p.presence.v !== GIOCHI.VER) }); // qualcuno ha una pagina vecchia

  // ---- torneo (solo chi ospita lo modifica)
  const lineup = t => { const all = GIOCHI.list.map(g => g.id); return all.length > 1 && t.gf === '*' ? all : all.length > 1 && t.gf === '?' ? ['?'] : [all.includes(t.gf) ? t.gf : all[0]]; }; N.lineup = lineup; // scaletta: un gioco, '*' misto, '?' sceglie a turno uno di noi
  const formats = t => t.pl.length < 3 ? ['d'] : ['x', 'd', 'm', ...(t.pl.length === 4 && lineup(t).some(g => g === '?' ? GIOCHI.list.some(g => g.modes.includes('t')) : GIOCHI[g].modes.includes('t')) ? ['t'] : [])];
  N.fmt = t => { const f = formats(t); return f.includes(t.fmt) ? t.fmt : f[0] === 'd' ? 'd' : 'm'; }; N.formats = formats;
  // Calendario: x duelli e gran finale, d solo duelli, m tutti contro tutti, t due contro due. In ogni formula ognuno gioca lo stesso numero di incontri.
  function schedule(t) {
    const n = t.pl.length, ids = lineup(t), k = ids.length, free = ids[0] === '?', fmt = N.fmt(t), wh = g => g === '?' ? 'm' : GIOCHI.whole(g, n), holds = g => !!wh(g), out = [];
    const pairs = { 2: [['01']], 3: [['01'], ['02'], ['12']], 4: [['01', '23'], ['02', '13'], ['03', '12']] }[n], whole = n === 3 ? ['012', '120', '201'] : ['0123', '1302', '2130', '3201'], trio = ['012', '123', '230', '301'], back = s => [...s].reverse().join(''); if (!pairs) return [];
    const duos = ['0213', '0123', '0132', '2031'], melee = g => wh(g) === 't' && n === 4 ? duos.slice(0, 3).map(p => g + 't' + p) : holds(g) ? whole.map(p => g + wh(g) + p) : GIOCHI[g].max === 3 && GIOCHI[g].modes.includes('m') ? trio.map(p => g + 'm' + p) : pairs.flat().map(p => g + 'd' + p); // gioco da tre in quattro: a turno uno riposa e guarda
    if (!t.legs) { // lampo: ogni gioco una volta sola, con le squadre e i posti che girano; con «a turno» ognuno sceglie una volta
      const giro = i => [...Array(n).keys()].map(k => (k + i) % n), m = fmt === 't' ? 't' : 'm', uno = (g, i) => GIOCHI.split(g, m, giro(i)).map(s => s[1] === 't' && n === 4 ? g + 't' + duos[i % 3] : s);
      if (fmt === 'd' && n > 2) return ids.flatMap((g, i) => (n === 4 ? pairs[i % 3] : pairs.flat()).map(p => g + 'd' + p));
      return free ? giro(0).map(i => '?' + (n === 2 ? 'd' : m) + (m === 't' ? duos[i % 3] : giro(i).join(''))) : ids.flatMap(uno);
    }
    for (let l = 0; l < t.legs; l++) {
      const L = ids.map(() => []), put = (i, m, p) => L[i % k].push(ids[i % k] + (m === 'm' ? wh(ids[i % k]) : m) + p);
      if (n === 2) for (let q = 0; q < (free ? 2 : k); q++) put(q, 'd', (l + q) % 2 ? '10' : '01');
      else if (fmt === 'd' || fmt === 'x') (fmt === 'x' && n === 4 && !ids.some(holds) ? [pairs[l % 3]] : pairs).forEach((r, j) => r.forEach(p => put(j + l, 'd', l % 2 ? back(p) : p)));
      else if (fmt === 't') ids.forEach((g, i) => { if (g !== '?' && !GIOCHI[g].modes.includes('t')) L[i].push(...melee(g)); else for (const p of duos.slice(0, free ? 4 : 3)) put(i, 't', l % 2 ? p[1] + p[0] + p[3] + p[2] : p); });
      else if (n === 3 && ids.every(holds)) whole.forEach((p, j) => put(j + l, 'm', p)); else ids.forEach((g, i) => L[i].push(...melee(g)));
      out.push(...L.flatMap((a, i) => a.map((s, j) => [(j + .5) / a.length, i, s])).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2])); // giochi mescolati in modo regolare
    }
    if (fmt === 'x') { const c = g => out.filter(s => s[0] === g).length, all = ids.filter(holds).sort((a, b) => c(a) - c(b)); out.push(...all.length ? [melee(all[0])[0]] : melee(ids[0])); } // gran finale tutti insieme, o un giro di mischie da tre
    return out.slice(0, 60);
  }
  N.plan = (t = N.t) => schedule(t);
  const save = () => { if (!N.host || N.local) return; savedAt = performance.now(); const M = N.match; store.set('covo', { at: Date.now(), v: GIOCHI.VER, t: N.t, code: P2P ? P2P.code : '', M: M && M.key === N.t.mk ? { key: M.key, T: M.T, log: M.log, seq: M.seq } : null }); };
  const pub = () => { if (N.host && !N.local) send({ h: N.t }); save(); N.changed(); };
  const key = (g, k) => g.id === 'c' ? k : k + '-' + g.id; // mappa e regola preferite, gioco per gioco
  const pref = (g, k) => { const v = store.get(key(g, k), 0), top = k === 'map' ? g.sim.MAPS.length : g.sim.RULES.length - 1; return int(v, 0, top) ? v : k === 'rule' ? SURE : 0; }; N.pref = pref;
  N.opt = (g, k, v) => { store.set(key(GIOCHI[g], k), v); if (N.t && N.host) { N.t.set[g][k] = v; pub(); } };
  function newTour(local) {
    N.leave(); N.host = true; N.local = !!local; N.match = null; if (!local && P2P) P2P.own();
    N.t = { id: Math.random().toString(36).slice(2, 8), ph: 'lobby', ep: 0, h: 0, gf: GIOCHI.list[0].id, fmt: 'x', legs: 1, set: Object.fromEntries(GIOCHI.list.map(g => [g.id, { map: pref(g, 'map'), rule: pref(g, 'rule') }])), old: {}, mp: 0, rl: 0, no: [], pk: -1, ch: -1, gc: -1, pc: [], out: [], ord: [], st: [], pl: [{ id: N.me, n: nick() }], sch: [], i: 0, sc: [0], w: [0], by: [], mk: '', su: [], ex: [], last: null };
    if (!local) { keep(N.t.id, 'rb-host'); pub(); }
  }
  N.create = () => newTour(false);
  N.saved = () => { const s = store.get('covo', null); const t = s && s.t && s.t.ph !== 'end' && Date.now() - s.at < 6 * 36e5 && clean(s.t); return t && (t.ph === 'lobby' || t.sch.length) ? t : null; }; // un torneo fatto di giochi che non ci sono più non si riprende
  N.resume = () => {
    const t = N.saved(), s = store.get('covo', null); if (!t) return; N.leave(); t.ep = (t.ep || 0) + 1; t.h = t.h || 0; t.pl[t.h].id = N.me;
    N.host = true; N.local = false; N.t = t; keep(t.id, 'rb-host'); lone = outage = 0; was = false; lastTick = performance.now();
    if (t.ph === 'play' || t.ph === 'res') { const M = newMatch(t), m = s.M; if (M && m && m.key === t.mk && s.v === GIOCHI.VER) { M.log = m.log; M.T = m.T; M.seq = m.seq || {}; N.match = M; } else if (t.ph === 'play') prep(); }
    // sono stato via a lungo (dal vivo bastano pochi istanti): può darsi che un altro abbia preso il comando, quindi prima lo cerco
    const L = playing(); if (P2P && RUN.includes(t.ph) && (L || Date.now() - s.at > 7000) && t.pl.some((p, i) => !p.b && i !== t.h)) { t.ep--; seek(L ? 6000 : 9000, s.code || P2P.code); } else { if (P2P) P2P.host(s.code); pub(); }
  };
  N.train = (n, g = GIOCHI.list[0].id, m = n > 1 ? 'm' : 'd', plain) => { n = Math.min(n, GIOCHI[g].max - 1); newTour(true); for (let i = 0; i < n; i++) N.addBot(); N.start([g + (n < 2 ? 'd' : m === 't' && n < 3 && !GIOCHI[g].tre ? 'm' : m) + [...Array(n + 1).keys()].join('')]); if (plain) N.t.rl = 0; N.setReady(); }; // contro n bot, subito (plain: senza regola speciale)
  const BOTS = ['Bot Barbera', 'Bot Malvasia', 'Bot Bonarda'];
  N.addBot = () => { const t = N.t; if (t.pl.length >= MAX) return; const n = BOTS.find(b => !t.pl.some(p => p.n === b)); t.pl.push({ id: 'bot-' + n, n, b: 1 }); t.sc.push(0); t.w.push(0); pub(); };
  N.kick = i => { const t = N.t; if (t.ph !== 'lobby' || i === t.h) return; t.pl.splice(i, 1); if (i < t.h) t.h--; t.sc.pop(); t.w.pop(); pub(); };
  N.set = (k, v) => { N.t[k] = v; pub(); };
  N.start = sch => { const t = N.t; t.sc = t.pl.map(() => 0); t.w = t.pl.map(() => 0); t.i = 0; t.last = null; t.by = t.pl.map(() => ({})); t.st = t.pl.map(() => Object.fromEntries(GIOCHI.list.map(g => [g.id, g.stat.clean(null)]))); t.old = {}; t.pc = t.pl.map(() => 0); t.out = []; t.sch = sch || schedule(t); prep(); };
  function prep() { const t = N.t; t.ph = 'prep'; t.mk = t.id + '-' + t.i + '-' + Math.random().toString(36).slice(2, 5); t.su = []; t.ex = []; N.ready = ''; N.vt = null; const any = n => Math.floor(Math.random() * n);
    const M = now_(t), G = game(t), o = t.set[G.id], maps = G.sim.MAPS, was = t.old[G.id]; if (!M) return pub();
    if (M.g === '?') { // il gioco lo sceglie uno di chi gioca: tocca a chi l'ha fatto meno volte
      const can = M.p.filter(i => !t.pl[i].b && N.online(t.pl[i].id)).sort((a, b) => (t.pc[a] || 0) - (t.pc[b] || 0)); t.no = []; t.ord = []; t.pk = t.ch = -1; t.rl = t.mp = 0; t.gc = can.length ? can[0] : -1; return can.length ? pub() : settle(); }
    t.rl = o.rule === SURE ? 1 + any(G.sim.RULES.length - 1) : o.rule; t.no = []; t.pk = t.ch = t.gc = -1; t.ord = [];
    if (o.map && o.map !== SURE) t.mp = o.map - 1; else { const l = maps.map((_, i) => i).filter(i => i !== was).sort(() => Math.random() - .5); if (int(was, 0, maps.length - 1)) l.push(was); t.ord = l; t.mp = l[0]; }
    if (o.map === SURE) { const m = M.p.filter(i => !t.pl[i].b), all = t.pl.map((_, i) => i).filter(i => m.includes(i)); if (m.length) { t.ch = all[t.i % all.length]; t.no = t.pl.map(() => -1); } } pub(); }
  // Gioco a turno: arriva la scelta (o la fa il caso, tra i giochi usciti meno) e l'incontro '?' diventa vero
  function settle(id) {
    const t = N.t, q = now_(t); if (!q || q.g !== '?') return; const used = g => t.sch.slice(0, t.i).filter(s => s[0] === g.id).length, low = Math.min(...GIOCHI.list.map(used)), l = GIOCHI.list.filter(g => used(g) === low);
    if (t.gc >= 0) t.pc[t.gc] = (t.pc[t.gc] || 0) + 1; t.sch.splice(t.i, 1, ...GIOCHI.split(id || l[Math.floor(Math.random() * l.length)].id, q.m, q.p)); prep();
  }
  function choice(t, ps, now) { const v = voteOf(t, ps, t.gc), p = t.pl[t.gc]; if (v && GIOCHI.list.some(g => g.id === v[1])) settle(v[1]); else if (!p || off[p.id] && now - off[p.id] > 10000) settle(); }
  N.choose = id => { N.vt = [N.t.mk, id]; send({ vt: N.vt }); hostTick(); N.changed(); };
  const voteOf = (t, ps, i) => { const p = t.pl[i], v = p && (p.id === N.me ? N.vt : (ps.find(o => o.presence.id === p.id) || { presence: {} }).presence.vt); return Array.isArray(v) && v[0] === t.mk ? v : null; };
  // mappa a turno: uno sceglie, gli altri ne scartano una a testa
  N.SURE = SURE; N.MAX = MAX; N.vote = (pick, no) => { N.vt = [N.t.mk, pick, no]; send({ vt: N.vt }); hostTick(); N.changed(); };
  function votes(t, ps) {
    if (t.ch < 0) return; const top = game(t).sim.MAPS.length - 1, of = i => voteOf(t, ps, i);
    const no = t.pl.map((_, i) => { const v = i !== t.ch && now_(t).p.includes(i) && of(i); return v && int(v[2], 0, top) ? v[2] : -1; }), v = of(t.ch), pk = v && int(v[1], 0, top) && !no.includes(v[1]) ? v[1] : -1;
    const mp = pk >= 0 ? pk : t.ord.find(i => !no.includes(i)); if (pk !== t.pk || mp !== t.mp || no.join() !== t.no.join()) { t.pk = pk; t.no = no; t.mp = mp; pub(); }
  }
  N.touch = () => { if (N.t || N.join_) send({ su: kits() }); }; // costruzione o squadra cambiata

  N.next = () => { const t = N.t; if (t.ph === 'lobby') return; t.i++; if (t.i >= t.sch.length) { t.ph = 'end'; t.ex = []; N.match = null; pub(); } else prep(); }; // a torneo finito i testi privati di tutti spariscono anche dalla copia salvata da chi ospita
  N.again = () => { N.t.ph = 'lobby'; N.match = null; pub(); };
  N.setReady = () => { N.ready = N.t.mk; send({ rd: N.ready, su: kits(), ex: bag() }); hostTick(); N.changed(); };
  N.join = id => { N.join_ = id; seen = performance.now(); keep(id); N.host = N.local = false; send({ jn: id, n: nick(), id: N.me, rd: '', su: kits() }); };
  N.leave = () => { if (N.host && !N.local && N.t && RUN.includes(N.t.ph) && N.t.pl.filter(p => !p.b).length > 1) { if (P2P) P2P.cede(); store.set('covo', null); } back = null; hid = ''; keep('', 'rb-host'); N.join_ = ''; keep(''); N.raw = ''; N.t = null; N.host = N.local = false; N.match = null; N.ready = ''; send({ jn: null, h: null, g: null, bt: null, q: null, ak: null, rd: null, su: null, ex: null, vt: null, fm: null }); };
  N.rooms = () => others().map(p => clean(p.presence.h)).filter(Boolean);
  N.online = id => id === N.me || id.startsWith('bot-') || others().some(p => p.presence.id === id);
  N.readyOf = i => { const p = N.t.pl[i]; return p.b || (p.id === N.me ? N.ready === N.t.mk : others().some(o => o.presence.id === p.id && o.presence.rd === N.t.mk)); };
  N.myIdx = () => N.t ? N.t.pl.findIndex(p => p.id === N.me) : -1;

  function clean(h) { // ciò che arriva dagli altri non è fidato: si ricontrolla tutto
    try {
      if (!h || !['lobby', 'prep', 'play', 'res', 'end'].includes(h.ph) || !Array.isArray(h.pl) || !h.pl.length || h.pl.length > MAX) return null;
      const n = h.pl.length, num = a => h.pl.map((_, i) => Number(a && a[i]) || 0);
      const sch = (Array.isArray(h.sch) ? h.sch : []).slice(0, 60).filter(m => GIOCHI.fit(m, n));
      const at = int(h.i, 0, 99) ? h.i : 0, G = game({ sch, i: at }), top = G.sim.MAPS.length - 1, list = (a, m, to = top) => (Array.isArray(a) ? a : []).slice(0, m).map(v => int(v, 0, to) ? v : -1), own = int(h.h, 0, n - 1) ? h.h : 0;
      const each = f => h.pl.map((_, i) => Object.fromEntries(GIOCHI.list.map(g => [g.id, f(g, i)]))), val = (v, m) => int(v, 0, m) || v === SURE ? v : 0;
      const st = each((g, i) => g.stat.clean(h.st && h.st[i] && h.st[i][g.id])), by = each((g, i) => { const q = h.by && h.by[i] && h.by[i][g.id]; return [Number(q && q[0]) || 0, Number(q && q[1]) || 0]; });
      const set = Object.fromEntries(GIOCHI.list.map(g => { const o = h.set && h.set[g.id] || {}; return [g.id, { map: val(o.map, g.sim.MAPS.length), rule: val(o.rule, g.sim.RULES.length - 1) }]; })), old = Object.fromEntries(GIOCHI.list.map(g => [g.id, int(h.old && h.old[g.id], 0, 99) ? h.old[g.id] : -1]));
      return { ep: int(h.ep, 0, 9999) ? h.ep : 0, h: own, gf: ['*', '?'].includes(h.gf) || GIOCHI.list.some(g => g.id === h.gf) ? h.gf : GIOCHI.list[0].id, gc: int(h.gc, 0, n - 1) ? h.gc : -1, pc: num(h.pc), out: (Array.isArray(h.out) ? h.out : []).slice(0, 60).map(s => /^[0-3]{2,4}=?$/.test(s) ? s : ''), set, old, rl: int(h.rl, 0, G.sim.RULES.length - 1) ? h.rl : 0, no: list(h.no, MAX), pk: int(h.pk, 0, top) ? h.pk : -1, ch: int(h.ch, 0, n - 1) ? h.ch : -1, ord: list(h.ord, 20), st, by, id: text(h.id, 12), ph: h.ph, fmt: ['x', 'd', 'm', 't'].includes(h.fmt) ? h.fmt : 'x', legs: int(h.legs, 0, 3) ? h.legs : 1, pl: h.pl.map(p => ({ id: text(p.id, 24), n: text(p.n, 14) || 'Ospite', b: p.b ? 1 : 0 })), sch, i: at, sc: num(h.sc), w: num(h.w), mk: text(h.mk, 30), su: (Array.isArray(h.su) ? h.su : []).slice(0, MAX).map(s => text(s, 240)), ex: (Array.isArray(h.ex) ? h.ex : []).slice(0, MAX).map(s => text(s, BAG)), sd: int(h.sd, 1, 2147483647) ? h.sd : 1, mp: int(h.mp, 0, top) ? h.mp : 0, last: Array.isArray(h.last) ? h.last.map(Number) : null };
    } catch { return null; }
  }

  // ---- partita
  function newMatch(t) {
    const m = now_(t), G = game(t); if (!m || t.su.length !== m.p.length) return null;
    m.p.forEach((i, k) => { (known[t.pl[i].n] = known[t.pl[i].n] || {})[G.id] = t.su[k]; });
    return { key: t.mk, ep: t.ep, G, m: m.m, S: G.create(t.su, t.sd, t.mp, t.rl, m.m, t.ex), pl: m.p, me: m.p.indexOf(N.myIdx()), log: [], T: 0, at: performance.now(), rest: 0, frac: 0, done: false, seq: {}, q: [], ptr: 0, bots: {}, lag: 0, ...G.live && { V: null, ev: [], by: new Map(), ix: 0, lt: {}, from: {}, need: [], seen: [], sq: 0, snaps: [] } };
  }
  N.act = (u, vx, vy) => { // interi: il significato lo decide il motore del gioco
    const M = N.match; if (!M || M.me < 0) return; vx = Math.round(vx); vy = Math.round(vy);
    if (M.G.live) { if (N.host) put(M, M.me, u, vx, vy); else { M.sq = Math.max(M.sq + 1, Date.now() * 10); M.q.push([M.sq, u, vx, vy, M.V ? M.V.tick : M.T]); if (M.q.length > 40) M.q.shift(); whisper(M, performance.now(), true); } return; }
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
        const L = playing(); if (gap > 2500) nap = tk; else if (tk - nap > 30000) nap = 0; // nap: la mia pagina si è appena addormentata
        if (ps.some(p => p.presence.jn === t.id)) lone = outage = tries = 0; else if (!lone) lone = tk; if (P2P.wired) was = true; else if (was) outage = tk;
        if (t.pl.some((p, i) => !p.b && i !== t.h) && (gap > (L ? 5000 : 9000) || lone && L && nap && tk - lone > 2500 || lone && tk - lone > 7000 && (outage && P2P.wired || P2P.taken > lone && tk > probe))) { probe = tk + (30000 + Math.random() * 15000) * 2 ** Math.min(4, tries++); // se resta solo cerca sempre più di rado
          nap = 0; return seek(L || gap > 9000 ? 12000 : 8000); }
      }
      if (tk - savedAt > (N.match && N.match.G.live && t.ph === 'play' ? 4000 : 1000)) save();
    }
    for (const p of t.pl) if (p.b || N.online(p.id)) off[p.id] = 0; else if (!off[p.id]) off[p.id] = tk;
    if (!N.local) for (const p of ps) { // ingressi, rientri, uscite
      const d = p.presence, id = text(d.id, 24), nm = text(d.n, 14) || 'Ospite';
      const i = t.pl.findIndex(x => x.id === id);
      if (d.jn !== t.id) { if (i >= 0 && t.ph === 'lobby') N.kick(i); continue; }
      if (!id || i >= 0) { if (i >= 0 && i !== t.h && t.pl[i].n !== nm) { t.pl[i].n = nm; pub(); } continue; }
      const old = t.pl.findIndex((x, i) => i !== t.h && !x.b && x.n === nm && !N.online(x.id));
      if (old >= 0) { t.pl[old].id = id; pub(); }
      else if (t.ph === 'lobby' && t.pl.length < MAX) { t.pl.push({ id, n: nm }); t.sc.push(0); t.w.push(0); pub(); }
    }
    if (t.ph === 'prep') { const q = now_(t); if (q && q.g === '?') choice(t, ps, tk); else { votes(t, ps); if (q && q.p.every(N.readyOf)) N.go(); } }
    const M = N.match; if (!M || M.key !== t.mk || (t.ph !== 'play' && t.ph !== 'res')) return;
    const now = performance.now(), adv = M.G.live ? 0 : Math.min(60, Math.floor((now - M.at) / 1000 * M.G.sim.TPS));
    if (M.G.live) { if (!P2P) for (const p of ps) if (p.presence.fm) feed(p.presence.id, p.presence.fm); }
    else if (t.ph === 'play') {
      for (const p of ps) {
        const k = M.pl.findIndex(i => t.pl[i].id === p.presence.id), q = p.presence.q;
        if (k < 0 || !Array.isArray(q) || q[0] !== M.key || !Array.isArray(q[1])) continue;
        for (const c of q[1].slice(0, 8)) if (Array.isArray(c) && Number.isSafeInteger(c[0]) && c[0] > (M.seq[k] || 0) && int(c[1], 0, 99) && Number.isSafeInteger(c[2]) && Number.isSafeInteger(c[3]) && M.G.ok(c[1], c[2], c[3])) {
          M.seq[k] = c[0]; if (M.log.length < 4000) M.log.push([M.T, k, c[1], c[2], c[3]]);
        }
      }
      const U = M.S.turn; // turno di un bot, che sostituisce anche chi manca da un po'. U.all = chi sta decidendo, nei giochi dove si programma insieme
      if (U.ph === 'play' && M.S.tick >= M.T - 1) { if (M.bots.n !== U.n) M.bots = { n: U.n, at: M.T, m: {} };
        for (const k of U.all || [U.p]) { const who = k >= 0 && t.pl[M.pl[k]]; if (who && (who.b || !N.local && off[who.id] && now - off[who.id] > 25000)) M.G.bot(M.S, k, M.bots.m[k] = M.bots.m[k] || { n: U.n }, M.T - M.bots.at, (...c) => M.log.push([M.T, k, ...c])); }
      }
    }
    if (adv > 0) { M.T += adv; M.at = adv === 60 ? now : M.at + adv * 1000 / M.G.sim.TPS; }
    if (!N.local && !M.G.live) {
      let min = M.log.length;
      for (const p of ps) if (p.presence.jn === t.id) { const a = p.presence.ak; min = Math.min(min, Array.isArray(a) && a[0] === M.key && int(a[1], 0, 4000) ? a[1] : 0); }
      const s = Math.max(0, M.log.length - 35);
      send({ g: { k: M.key, T: M.T, n: M.log.length, s, l: M.log.slice(s), fs: min, f: min < s ? M.log.slice(min, Math.min(s, min + 35)) : [], a: M.pl.map((_, k) => M.seq[k] || 0) } });
    }
    N.advance();
    if (t.ph === 'play' && M.S.over) {
      if (M.G.live) M.done = true; t.ph = 'res'; t.last = M.S.ranks.slice(); t.out[t.i] = M.S.ranks.join('') + (M.S.tie ? '=' : '');
      const g = M.G.id; t.old[g] = t.mp; M.pl.forEach((i, k) => {
        const r = M.S.ranks[k], p = points(r, M.pl.length, M.m, M.S.tie), won = r === 0 && !M.S.tie ? 1 : 0; t.sc[i] += p; t.w[i] += won; const y = t.by[i][g] = t.by[i][g] || [0, 0]; y[0] += p; y[1] += won; if (t.st[i]) M.G.stat.add(t.st[i][g], M.S.st[k]);
      });
      pub();
    }
  }
  // Punti: 3 a chi vince (in due contro due, 3 a testa), 1 a testa se si pareggia. Tutti contro tutti in tre: 3, 1, 0. In quattro: 3, 2, 1, 0.
  const points = N.points = (r, n, m, tie) => tie ? r === 0 ? 1 : 0 : r === 0 ? 3 : m === 'm' && n > 2 ? Math.max(0, n - 1 - r) : 0;
  N.go = () => { // si parte: le costruzioni diventano pubbliche
    const t = N.t, ps = others(); if (t.ph !== 'prep' || !now_(t)) return; if (now_(t).g === '?') return settle();
    const G = game(t); t.su = now_(t).p.map(i => {
      const p = t.pl[i], o = ps.find(o => o.presence.id === p.id), q = p.b ? null : p.id === N.me ? kits() : o && o.presence.su || known[p.n], s = q && text(q[G.id], 240);
      return G.fix(s && G.valid(s) ? s : G.spare(), t.rl);
    });
    t.ex = G.porta ? now_(t).p.map(i => { const p = t.pl[i], o = ps.find(o => o.presence.id === p.id); return p.b ? '' : text(p.id === N.me ? bag() : o && o.presence.ex, BAG); }) : [];
    t.sd = 1 + Math.floor(Math.random() * 2147483646); t.ph = 'play'; N.match = newMatch(t); pub();
  };
  const playing = () => { const M = N.match; return M && M.G.live && N.t && N.t.ph === 'play' && !M.S.over ? M : null; };
  function clientTick() {
    if (!N.join_ || N.host) return;
    const now = performance.now(), ps = others(), all = ps.filter(p => p.presence.h && p.presence.h.id === N.join_ ), gap = now - (N.beat || now); N.beat = now; const L = playing(); if (gap > 3000) { seen = Math.max(seen, now - 1000); pulse.clear(); if (L) L.fed = now; } // la pagina dormiva: non è chi ospita a mancare
    const mute = L && L.fed && (now - L.fed > 3000 || P2P && P2P.gone > L.fed && now - L.fed > 500 && (L.bye = 1)); if (mute && P2P && now - (L.dial || 0) > 1500) { L.dial = now; P2P.redial(); } if (mute) for (let i = all.length; i--;) if (all[i].presence.id === hid) all.splice(i, 1); // dal vivo tre secondi di silenzio bastano (o la chiusura del collegamento): chi ospita manca, anche se il suo segnale non è ancora scaduto
    const h = all.find(p => p.presence.id === hid) || all.sort((a, b) => rank(clean(b.presence.h) || { ep: 0, h: 0 }) - rank(clean(a.presence.h) || { ep: 0, h: 0 }))[0];
    N.lost = !h; if (!h) { if (now - seen > 3000) N.changed(); if (back) { if (now > back.until) resumeHost(); } else heir(now); return; }
    if (back) { back = null; N.match = null; keep('', 'rb-host'); store.set('covo', null); if (P2P) P2P.cede(); } // il comando ormai è suo
    seen = now; hid = h.presence.id; for (const p of ps) if (p.presence.id) alive[p.presence.id] = now;
    const raw = JSON.stringify(h.presence.h);
    if (raw !== N.raw) { N.raw = raw; const t = clean(h.presence.h); if (t) { if (N.t && N.t.id === t.id && N.t.h !== t.h) N.note('Ora ospita ' + t.pl[t.h].n + ': si continua'); if (t.mk !== (N.t && N.t.mk)) { N.vt = null; N.ready = N.ready === t.mk ? t.mk : ''; } N.t = t;
      if (t.ph === 'play' || t.ph === 'res') { const o = N.match; if (!o || o.key !== t.mk || o.ep !== t.ep) { N.match = newMatch(t); if (N.match && o && o.key === t.mk) { N.match.q = o.q; send({ ak: [t.mk, 0] }); } } } else N.match = null; if (N.match) N.match.me = N.match.pl.indexOf(N.myIdx()); N.changed(); } } // cambiato chi ospita: si riparte dal suo registro. Chi rientra da una scheda nuova ritrova il posto un attimo dopo (me)
    const g = h.presence.g, M = N.match; if (M && M.G.live) { if (!P2P && h.presence.fm) feed(hid, h.presence.fm); return; }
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
    const L = playing(), wait = L ? (L.bye ? 200 : 3000) + turn * 3500 : (P2P ? 6000 : 10000) + turn * 9000; if (turn < 0 || now - seen < wait) return;
    checking = true; online().then(ok => { setTimeout(() => { checking = false; }, ok ? 0 : 3000); if (ok && N.lost && N.t === t && !N.host && !back) takeover(); });
  }
  function takeover() {
    const t = N.t, M = N.match, now = performance.now(); t.ep++; t.h = N.myIdx(); probe = tries = 0; N.host = true; N.local = false; N.join_ = hid = ''; keep(''); keep(t.id, 'rb-host'); N.lost = false; lone = outage = 0; was = false; lastTick = now;
    if (M) { M.ep = t.ep; M.at = now; M.seq = {}; (M.a || []).forEach((v, k) => { M.seq[k] = v; }); if (M.G.live) { M.V = null; M.from = {}; } flush(M); }
    if (P2P) P2P.host(P2P.code); send({ jn: null, q: null, ak: null, vt: null }); N.note('Chi ospitava è sparito: ora ospiti tu, si continua'); pub();
  }
  const flush = M => { if (M.G.live) for (const c of M.log) M.lt[c[1]] = c[0]; for (const c of M.q) if (c[0] > (M.seq[M.me] || 0)) { M.seq[M.me] = c[0]; if (M.G.live) put(M, M.me, c[1], c[2], c[3]); else M.log.push([M.T, M.me, c[1], c[2], c[3]]); } M.q = []; };
  function guest(id) { N.host = N.local = false; N.join_ = id; hid = N.raw = ''; seen = performance.now(); keep(id); keep('', 'rb-host'); send({ h: null, g: null, jn: id, n: nick(), id: N.me, rd: N.ready, su: kits(), vt: N.vt || null }); }
  function yieldTo() { const id = N.t.id; store.set('covo', null); N.match = null; guest(id); N.changed(); }
  function seek(ms, code = P2P.code) { back = { t: N.t, M: N.match, until: performance.now() + ms }; guest(N.t.id); keep(N.t.id, 'rb-host'); N.lost = true; P2P.join(code); N.changed(); }
  function resumeHost() { // nessuno ha preso il comando: continuo io
    const { t, M } = back; back = null; N.host = true; N.join_ = ''; keep(''); keep(t.id, 'rb-host'); N.lost = false; N.t = t; N.match = M; t.ep++; lone = outage = 0; was = false; lastTick = performance.now(); if (M) { M.ep = t.ep; M.at = lastTick; flush(M); }
    P2P.host(P2P.code); send({ jn: null, q: null, ak: null, vt: null }); pub();
  }
  Object.defineProperty(N, 'seeking', { get: () => !!back });
  // ---- reazioni veloci
  let emAt = 0; N.react = i => { const now = Date.now(); if (now - emAt < 1200 || !N.t) return; emAt = now; send({ em: [now, i] }); const k = N.match ? N.match.pl.indexOf(N.myIdx()) : -1; N.onReact(k, i, N.myIdx()); };
  function reacts() { for (const p of others()) { const id = p.presence.id, e = p.presence.em, v = Array.isArray(e) && Number.isSafeInteger(e[0]) ? e[0] : 0; if (!id) continue; if (ems[id] !== undefined && v > ems[id] && int(e[1], 0, 9) && N.t) { const i = N.t.pl.findIndex(q => q.id === id); if (i >= 0) N.onReact(N.match ? N.match.pl.indexOf(i) : -1, e[1], i); } ems[id] = Math.max(ems[id] || 0, v); } }

  // ---- giochi dal vivo (G.live): ognuno gioca sempre, senza turni. Il registro è lo stesso, cambia il modo di viverlo:
  //  chi ospita fa correre l'orologio a ogni fotogramma e manda messaggi piccoli e frequenti (feed), che possono anche perdersi;
  //  gli altri tengono lo stato certo (S, fin dove arriva il registro) e ne disegnano uno previsto (V), più avanti di quanto serve
  //  perché i propri comandi arrivino in tempo: così il proprio robot risponde subito. A ogni notizia V si ricalcola da S.
  const LONG = 30000, AHEAD = 45; let fm = null;
  const fast = m => { if (P2P) P2P.fast(m); else fm = m; };
  if (P2P) P2P.onFast((id, d) => feed(id, d));
  function put(M, k, u, a, b, at = M.T) { if (M.log.length >= LONG) return; const T = M.lt[k] = Math.max(M.T, Math.min(M.T + 15, at), M.lt[k] || 0); M.log.push([T, k, u, a, b]); }
  function clock(M, now) { const v = 1000 / M.G.sim.TPS, adv = Math.floor((now - M.at) / v); if (adv > 60) { M.T += 60; M.at = now; } else if (adv > 0) { M.T += adv; M.at += adv * v; } }
  function feed(id, d) {
    const M = N.match, t = N.t, now = performance.now(); if (!M || !M.G.live || !d || d.k !== M.key || d === M.fm) return; M.fm = P2P ? null : d;
    if (N.host) {
      if (t.ph !== 'play' && t.ph !== 'res') return; clock(M, now); const w = M.from[id] = M.from[id] || {}; if (int(d.n, 0, LONG)) w.n = d.n; if (Number.isFinite(d.d) && int(d.p, 0, 1e6)) w.need = Math.round((d.d - d.p + M.T) * 10) / 10; // quanto avanti deve stare chi scrive
      const k = M.pl.findIndex(i => t.pl[i].id === id); if (k >= 0 && t.ph === 'play' && Array.isArray(d.q)) for (const c of d.q.slice(0, 40)) if (Array.isArray(c) && Number.isSafeInteger(c[0]) && c[0] > (M.seq[k] || 0) && int(c[4], 0, 1e6) && M.G.ok(c[1], c[2], c[3])) { M.seq[k] = c[0]; put(M, k, c[1], c[2], c[3], c[4]); }
    } else if (id === hid && d.e === M.ep) {
      M.fed = now; M.bye = 0;
      const had = M.log.length, add = (s, l) => { if (int(s, 0, LONG) && Array.isArray(l)) l.slice(0, 200).forEach((c, i) => { if (s + i === M.log.length && Array.isArray(c) && c.length === 5 && c.every(Number.isInteger) && M.pl[c[1]] !== undefined && M.G.ok(c[2], c[3], c[4])) M.log.push(c); }); }; add(d.fs, d.f); add(d.s, d.l); if (M.log.length !== had) M.dirty = true;
      if (Array.isArray(d.a)) M.a = M.pl.map((_, k) => Math.max(M.a && M.a[k] || 0, Number(d.a[k]) || 0)); const w = d.w && d.w[N.me]; if (Number.isFinite(w) && w !== M.need[M.need.length - 1]) { M.need.push(w); if (M.need.length > 36) M.need.shift(); }
      if (M.log.length >= d.n) { if (int(d.T, 0, 1e6)) M.T = Math.max(M.T, d.T); if (M.me >= 0 && M.q.length && M.a) { const k = M.q.length; M.q = M.q.filter(c => c[0] > M.a[M.me]); if (M.q.length !== k) M.dirty = true; } }
    }
  }
  function shout(M, now) { // chi ospita → tutti
    if (now - (M.said || 0) < 28) return; M.said = now; const n = M.log.length, w = {}; let min = n; for (const p of others()) if (p.presence.jn === N.t.id) { const o = M.from[p.presence.id] || {}; min = Math.min(min, o.n || 0); if (o.need !== undefined) w[p.presence.id] = o.need; }
    const s = Math.max(min, n - 24); fast({ k: M.key, e: M.ep, T: M.T, n, s, l: M.log.slice(s), ...min < s && { fs: min, f: M.log.slice(min, Math.min(s, min + 200)) }, a: M.pl.map((_, k) => M.seq[k] || 0), w });
  }
  function whisper(M, now, soon) { if (!soon && now - (M.said || 0) < 45) return; M.said = now; if (M.D !== undefined) fast({ k: M.key, n: M.log.length, p: Math.max(0, Math.floor(now * M.G.sim.TPS / 1000 + M.D)), d: Math.round(M.D * 10) / 10, q: M.q }); }
  const due = (M, t) => { while (M.ix < M.log.length) { const c = M.log[M.ix++], l = M.by.get(c[0]); if (l) l.push(c); else M.by.set(c[0], [c]); } return M.by.get(t) || []; };
  // Un fatto già mostrato in anticipo non si ripete quando diventa certo; quelli importanti (G.sure) aspettano la certezza
  function show(M, S, sure, pass) {
    for (const e of S.ev) { if (M.G.sure.includes(e.e)) { if (sure) M.ev.push(e); continue; } const k = e.e + (e.p ?? '') + (e.w || e.t || ''), o = M.seen.find(o => o.k === k && !o.ok && o.pass !== pass && Math.abs(o.t - S.tick) <= 12); if (o) { o.pass = pass; if (sure) o.ok = 1; } else { M.ev.push(e); M.seen.push({ k, t: S.tick, pass, ok: sure }); } } S.ev.length = 0;
  }
  function live(M) {
    const now = performance.now(), dt = Math.min(.1, (now - (M.last || now)) / 1000), sim = M.G.sim, v = sim.TPS / 1000; M.last = now; if (N.host) clock(M, now);
    let n = 0, S = M.S; const lag = M.T - S.tick; M.quiet = lag > 90;
    while (S.tick < M.T && n++ < 500) {
      if (S.tick % 60 === 0 && !S.over) { M.snaps.push({ S: sim.copy(S), from: 0 }); if (M.snaps.length > 5) M.snaps.shift(); } sim.step(S, due(M, S.tick)); M.dirty = true; if (S.over && !M.snap) M.snap = M.snaps.find(s => s.S.tick > S.tick - 200 && s.S.turn.ph === 'play') || M.snaps[M.snaps.length - 1];
      if (M.quiet) S.ev.length = 0; else if (N.host) { M.ev.push(...S.ev); S.ev.length = 0; } else show(M, S, 1);
      if (N.host && N.t.ph === 'play') M.pl.forEach((i, k) => { const p = N.t.pl[i], away = p.b || !N.local && off[p.id] && now - off[p.id] > 4000; if (away) M.G.bot(S, k, M.bots[k] = M.bots[k] || {}, 0, (u, a, b) => put(M, k, u, a, b, M.T + 4)); else if (M.bots[k]) { delete M.bots[k]; put(M, k, 0, 0, 0); } }); // chi manca da un po' lo guida un bot
    }
    if (N.host || M.quiet) { M.V = S; M.P = S.tick; M.frac = N.host ? Math.max(0, Math.min(1, (now - M.at) * v)) : 0; if (M.quiet) M.seen.length = 0; if (N.host && !N.local) shout(M, now); else if (!N.host) { if (M.D === undefined) M.D = M.T + 8 - now * v; whisper(M, now); } return; }
    if (M.D === undefined) M.D = M.T + 8 - now * v; if (M.need.length) { const l = M.need.slice().sort((a, b) => b - a), e = l[l.length > 8 ? 1 : 0] + 1.5 - M.D; M.D += Math.abs(e) > 25 ? e : Math.max(-.12, Math.min(.4, e * .06)) * dt * 60; }
    M.P = Math.max(S.tick, Math.min(S.tick + AHEAD, now * v + M.D)); const to = Math.floor(M.P), pass = M.pass = (M.pass || 0) + 1, one = V => { const c = due(M, V.tick).slice(); while (M.vp < M.q.length && M.q[M.vp][4] <= V.tick) { const q = M.q[M.vp++]; c.push([V.tick, M.me, q[1], q[2], q[3]]); } sim.step(V, c); show(M, V, 0, pass); };
    if (!M.V || M.V === S || M.dirty || M.V.tick > to + 12) { const o = M.V, V = sim.copy(S); M.vp = 0; M.dirty = false; if (o && o !== S && o.tick >= V.tick && o.tick <= to + 12) { while (V.tick < o.tick) one(V); M.G.slip(M, o, V); } M.V = V; }
    while (M.V.tick < to) one(M.V); M.frac = Math.max(0, Math.min(1, M.P - M.V.tick)); while (M.seen.length && M.seen[0].t < S.tick - 60) M.seen.shift(); whisper(M, now);
  }

  // Fa avanzare la simulazione locale verso l'orologio di chi ospita
  N.advance = () => {
    const M = N.match; if (!M) return; if (M.G.live) return live(M);
    const now = performance.now(), dt = Math.min(1, (now - (M.last || now)) / 1000); M.last = now;
    const lag = M.T - M.S.tick, want = N.host ? 1 : 4;
    let rate = lag > 60 ? 0 : 1 + Math.max(-.5, Math.min(1, (lag - want) * .06));
    M.rest += dt * M.G.sim.TPS * rate; if (lag > 60) M.rest = Math.min(lag - want, 300);
    M.quiet = lag > 60;
    while (M.rest >= 1 && M.S.tick < M.T) {
      M.rest--; const c = [];
      while (M.ptr < M.log.length && M.log[M.ptr][0] <= M.S.tick) c.push(M.log[M.ptr++]);
      const cut = c.some(q => M.G.shot(q[2])) || M.G.cut && M.G.cut(M.S) ? { S: structuredClone(M.S), from: M.ptr - c.length } : null; // istantanea prima di ogni tiro, per il replay
      M.G.sim.step(M.S, c); if (cut && M.S.ev.some(e => e.e === 'fire')) { cut.S.ev.length = 0; M.snap = cut; } if (M.quiet) M.S.ev.length = 0;
    }
    if (M.S.tick >= M.T) M.rest = Math.min(M.rest, .99);
    M.frac = Math.min(1, M.rest);
  };
  N.name = v => { store.set('nick', v); if (N.host && N.t && !N.local) { N.t.pl[N.t.h].n = nick(); pub(); } send({ n: nick() }); };
  setInterval(() => { if (!room && !N.local) return; beat(); clientTick(); hostTick(); N.advance(); reacts(); if (fm && !P2P) { send({ fm }); fm = null; } }, 50);

  N.boot = async () => { // chiamata da app.js quando tutti i giochi sono pronti
    const fail = () => { N.dead = true; N.on = false; N.changed(); };
    try {
      const r = P2P ? P2P.room() : await claude.use('room'); if (!r) return fail();
      room = r; r.onConnection(c => { N.on = c; N.changed(); }, fail);
      r.onPeers(() => { clientTick(); hostTick(); N.changed(); }, fail);
      send({ id: N.me, n: nick(), v: GIOCHI.VER });
      let j = ''; try { j = sessionStorage.getItem('rb-join') || ''; } catch {} let o = ''; try { o = sessionStorage.getItem('rb-host') || ''; } catch {} const s = N.saved(); // ricarica pagina: rientra da solo
      if (o && s && s.id === o) N.resume(); else if (j && !(P2P && !P2P.client)) N.join(j);
    } catch { fail(); }
  };
  return N;
})();

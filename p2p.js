// Stanza per GitHub Pages, a stella attorno a chi ospita, raggiungibile con un codice di 5 caratteri.
// Due strade insieme: diretta tra i browser (PeerJS) e di riserva tramite server ponte MQTT pubblici, con messaggi cifrati dal codice.
// La riserva serve quando le reti (spesso quelle mobili) impediscono il collegamento diretto.
// Offre le stesse quattro chiamate usate da net.js: presence, peers, onPeers, onConnection.
const P2P = window.claude ? null : (() => {
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE = /^[A-HJKMNP-Z2-9]{5}$/, PRE = 'rocche-botte-', LOST = 6000;
  const RELAYS = window.ROCCHE_RELAY || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
  const some = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ABC[b % ABC.length]).join(''), tidy = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const uid = some(10), inHash = tidy(location.hash);
  let own = store.get('code', ''); if (!CODE.test(own)) store.set('code', own = some(5));
  const mark = v => { try { sessionStorage.setItem('rb-guest', v); } catch {} }, marked = () => { try { return sessionStorage.getItem('rb-guest'); } catch { return ''; } };
  let taken = -1e9; // ultima volta in cui il codice risultava già usato da un altro
  let client = CODE.test(inHash) && (inHash !== own || marked() === inHash), code = client ? inHash : own; // il proprio codice significa: ospito io
  const mine = {}, hp = [], hc = [], rem = new Map(); // rem: chi è raggiungibile, per qualunque strada
  let conns = [], relays = [], relayed = [], up = false, peer = null, was = null, seq = 0, beat = 0, relBeat = 0, relAt = 0, relLast = '', since = performance.now(), key = null, topic = '', gen = 0;
  const obj = o => o && typeof o === 'object' && !Array.isArray(o), now = () => performance.now();
  const wrap = (id, p) => ({ peer: id, sameTab: false, isMe: false, kind: 'viewer', presence: p });
  const peers = () => [{ ...wrap('me', mine), sameTab: true, isMe: true }, ...[...rem].map(([id, r]) => wrap(id, r.p)), ...relayed.map(([id, p]) => wrap(id, p))];
  const tell = () => { const s = peers(); hp.forEach(f => f({ peers: s })); };
  const state = () => { const on = client ? rem.size > 0 : up || relays.some(r => r.open); if (on !== was) { was = on; hc.forEach(f => f(on)); } };
  const quick = [], heard = d => { const r = rem.get(d.u); if (r && r.p.id) { r.at = now(); quick.forEach(f => f(r.p.id, d.f)); } }; let fq = '', fqAt = 0; // messaggi veloci dei giochi dal vivo: conta solo l'ultimo, se uno si perde pazienza
  function receive(d, conn, via) {
    if (obj(d) && typeof d.u === 'string' && obj(d.f)) return heard(d); if (!obj(d) || typeof d.u !== 'string' || d.u.length > 24 || d.u === uid || !obj(d.p)) return;
    let r = rem.get(d.u); if (!r) { for (const [k, x] of rem) if (x.p.id === d.p.id) rem.delete(k); if (rem.size > 7) return; rem.set(d.u, r = { n: 0, p: {}, via: -1, rtc: null, rtcAt: 0 }); }
    r.at = now(); if (conn) { r.rtc = conn; r.rtcAt = r.at; } else r.via = via;
    if (!(d.n > r.n)) return; r.n = d.n; r.p = d.p; // la stessa notizia può arrivare da due strade
    if (client) relayed = (Array.isArray(d.o) ? d.o : []).slice(0, 8).filter(o => Array.isArray(o) && typeof o[0] === 'string' && o[0] !== uid && obj(o[1]));
    state(); tell();
  }

  // ---- strada diretta
  function link(c) {
    if (conns.length > (client ? 9 : 7)) return c.close(); const l = { c, at: now(), last: '' }, off = () => { conns = conns.filter(x => x !== l); for (const r of rem.values()) if (r.rtc === l) r.rtc = null; try { c.close(); } catch {} };
    l.off = off; conns.push(l); const lane = () => { try { const q = c.peerConnection.createDataChannel('v', { negotiated: true, id: 90, ordered: false, maxRetransmits: 0 }); q.onmessage = e => { if (!conns.includes(l)) return; l.at = now(); try { const d = JSON.parse(e.data); if (obj(d) && obj(d.f)) heard(d); } catch {} }; l.q = q; } catch {} }; if (c.open) lane(); else c.on('open', lane); c.on('data', d => { if (!conns.includes(l)) return; /* posta vecchia di un collegamento già lasciato */ l.at = now(); l.ok = 1; dials = 0; if (client) conns.filter(x => !x.c.open).forEach(x => x.off()); receive(d, l); }); c.on('close', () => { if (client && l.ok && conns.includes(l)) gone = now(); off(); }); c.on('error', off);
  }
  // Il codice ha tre porte: se chi ospitava si è addormentato tenendo occupata la prima, chi prende il comando apre la successiva e gli altri le provano tutte.
  const door = n => PRE + code + (n ? '-' + n : ''); let dials = 0, gone = -1e9; // gone: quando chi ospita ha chiuso il collegamento
  const dial = () => { if (!client || !peer || !peer.open || conns.some(l => l.c.open)) return; for (const n of dials++ ? /* una chiamata a una porta non ancora aperta può restare appesa: alle altre due si richiama ogni volta */ [0, 1, 2] : [0]) if (n || !conns.some(l => l.c.peer === door(n))) link(peer.connect(door(n), { reliable: true, serialization: 'json' })); };
  function direct(n = 0) {
    const g = gen, me = peer = client ? new Peer(window.ROCCHE_PEER || {}) : new Peer(door(n), window.ROCCHE_PEER || {});
    me.on('open', () => { up = true; state(); dial(); }); me.on('connection', c => { if (!client) link(c); else c.close(); }); me.on('disconnected', () => { up = false; state(); });
    me.on('error', e => {
      if (g !== gen) return; if (e.type === 'peer-unavailable') { const first = dials === 1; conns.filter(l => !l.c.open && String(e.message).endsWith(l.c.peer)).forEach(l => l.off()); if (first) dial(); return; }
      // prima porta occupata (ricarica veloce, o chi ospitava si è addormentato): si apre la successiva
      if (e.type === 'unavailable-id') taken = now(); up = false; state(); if (me.destroyed || e.type === 'unavailable-id') { me.destroy(); if (peer === me) { peer = null; const busy = e.type === 'unavailable-id', next = busy ? (n + 1) % 3 : n; setTimeout(() => { if (g === gen) direct(next); }, busy && next ? 100 : 2500); } }
    });
  }

  // ---- strada di riserva: un client MQTT 3.1.1 ridotto all'osso (solo QoS 0)
  function relay(url, i) {
    const g = gen, R = { open: false, send() {}, close() {} }, te = new TextEncoder(), str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
    const inbox = topic + (client ? 'h' : 'g'), outbox = topic + (client ? 'g' : 'h'); let ws, ping, buf = new Uint8Array(0);
    const packet = (h, body) => { const l = []; let n = body.length; do { l.push(n % 128 | (n > 127 ? 128 : 0)); n >>= 7; } while (n); const a = new Uint8Array(1 + l.length + body.length); a[0] = h; a.set(l, 1); a.set(body, 1 + l.length); return a; };
    const put = (h, body) => { if (ws.readyState === 1) ws.send(packet(h, body)); };
    function got(h, b) {
      if (h >> 4 === 2) { if (b[1] === 0) put(0x82, [0, 1, ...str(inbox), 0]); else ws.close(); }
      if (h >> 4 === 9) { R.open = true; relBeat = 0; state(); }
      if (h >> 4 === 3) { const n = b[0] << 8 | b[1], m = b.slice(2 + n); if (m.length > 12 && m.length < 20000) crypto.subtle.decrypt({ name: 'AES-GCM', iv: m.slice(0, 12) }, key, m.slice(12)).then(t => { if (g === gen) receive(JSON.parse(new TextDecoder().decode(t)), null, i); }).catch(() => {}); }
    }
    function start() {
      if (g !== gen) return; try { ws = new WebSocket(url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer'; buf = new Uint8Array(0);
      ws.onopen = () => { put(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('rb' + uid + i)]); clearInterval(ping); ping = setInterval(() => put(0xC0, []), 25000); };
      ws.onmessage = e => {
        const a = new Uint8Array(e.data), all = new Uint8Array(buf.length + a.length); all.set(buf); all.set(a, buf.length); buf = all;
        while (buf.length > 1) { let n = 0, k = 1, z = 1, d; do { if (k >= buf.length) return; d = buf[k++]; n += (d & 127) * z; z *= 128; } while (d & 128 && k < 5); if (buf.length < k + n) return; const h = buf[0], b = buf.slice(k, k + n); buf = buf.slice(k + n); got(h, b); }
      };
      ws.onclose = () => { clearInterval(ping); R.open = false; state(); if (g === gen) setTimeout(start, 3000); };
    }
    R.send = s => { if (!R.open) return; const iv = crypto.getRandomValues(new Uint8Array(12)); crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(s)).then(c => { const m = new Uint8Array(12 + c.byteLength); m.set(iv); m.set(new Uint8Array(c), 12); const t = str(outbox), b = new Uint8Array(t.length + m.length); b.set(t); b.set(m, t.length); put(0x30, b); }).catch(() => {}); };
    R.close = () => { clearInterval(ping); try { ws.close(); } catch {} }; start(); return R;
  }
  async function bridge() {
    const g = gen; if (!crypto.subtle || !RELAYS.length) return; const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
    const k = await crypto.subtle.importKey('raw', await sha('rocche e botte ' + code), 'AES-GCM', false, ['encrypt', 'decrypt']), t = [...await sha('stanza ' + code)].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('');
    if (g !== gen) return; key = k; topic = 'rocche-botte/' + t + '/'; relays = RELAYS.map(relay);
  }

  function boot() { gen++; dials = 0; since = now(); up = false; relBeat = 0; relLast = ''; direct(); bridge().catch(() => {}); }
  function move(asClient, to) { // cambia stanza senza ricaricare la pagina
    if (asClient === client && to === code && peer) { since = now(); return; } const p = peer; gen++; peer = null; conns.slice().forEach(l => l.off()); relays.forEach(r => r.close()); relays = []; rem.clear(); relayed = []; if (p) p.destroy();
    client = asClient; code = to; mark(client ? to : ''); try { history.replaceState(null, '', location.pathname + location.search + (client ? '#' + code : '')); } catch {} boot(); state(); tell();
  }
  const far = t => [...rem.values()].filter(r => !(r.rtc && r.rtc.c.open && t - r.rtcAt < 2500)); // chi si raggiunge solo dal ponte
  function fast(m) { const s = JSON.stringify({ u: uid, f: m }); for (const l of conns) if (l.c.open) try { if (l.q && l.q.readyState === 'open') { if (l.q.bufferedAmount < 30000) l.q.send(s); } else l.c.send({ u: uid, f: m }); } catch {} fq = s; spill(now()); }
  function spill(t) { if (!fq || t - fqAt < 95) return; const n = far(t); if (n.length) { fqAt = t; relays.forEach((r, i) => { if (n.some(x => x.via === i)) r.send(fq); }); } fq = ''; }
  setInterval(() => { // si invia solo ciò che cambia, più un battito regolare
    const t = now(), o = client ? undefined : [...rem].map(([k, r]) => [k, { id: r.p.id, n: r.p.n, jn: r.p.jn, rd: r.p.rd, v: r.p.v, em: r.p.em }]), body = JSON.stringify({ p: mine, o }), msg = () => ({ u: uid, n: ++seq, p: mine, o }), tick = t - beat > 1000; if (tick) beat = t; spill(t);
    for (const [k, r] of rem) if (t - r.at > LOST) { rem.delete(k); if (client) relayed = []; state(); tell(); }
    for (const l of conns.slice()) { if (t - l.at > (l.c.open ? LOST : client && l.c.peer !== door(0) ? 7000 : 12000)) { l.off(); continue; } if (!l.c.open || (body === l.last && !tick)) continue; l.last = body; try { l.c.send(msg()); } catch {} }
    const need = far(t), all = t - relBeat > (need.length || !rem.size ? 1000 : 4000);
    if (relays.length && (all || (need.length && body !== relLast && t - relAt > 110))) { relAt = t; relLast = body; if (all) relBeat = t; const s = JSON.stringify(msg()); relays.forEach((r, i) => { if (all || need.some(x => x.via === i)) r.send(s); }); }
  }, 50);
  const wake = () => { if (peer && peer.disconnected && !peer.destroyed) peer.reconnect(); dial(); };
  setInterval(wake, 2500); addEventListener('visibilitychange', () => { if (!document.hidden) { relBeat = 0; wake(); } }); addEventListener('online', wake);
  addEventListener('hashchange', () => location.reload()); addEventListener('pagehide', () => { if (peer) peer.destroy(); });
  return {
    get client() { return client; }, get code() { return code; }, get found() { return rem.size > 0; }, get wired() { return up || relays.some(r => r.open); }, get waited() { return now() - since; },
    get route() { return [...rem.values()].map(r => r.rtc && now() - r.rtcAt < 2500 ? 'diretta' : 'ponte').join(); },
    ok: s => CODE.test(tidy(s)), tidy, join: s => move(true, tidy(s)), own() { move(false, own); }, get taken() { return taken; },
    host(c) { move(false, CODE.test(c) ? c : own); }, // ospitare un codice, anche quello di chi se n’è andato
    cede() { if (code === own) store.set('code', own = some(5)); }, // il mio codice ora è di chi ha preso il comando

    refresh: () => Promise.allSettled([location.pathname, ...[...document.scripts].map(s => s.src)].map(u => fetch(u, { cache: 'reload' }))).then(() => location.reload()),
    get gone() { return gone; }, redial() { conns.filter(l => l.c.open).forEach(l => l.off()); dials = Math.max(1, dials); dial(); }, // chi ospita non risponde: si lascia il vecchio collegamento e si provano tutte le porte
    fast, onFast: f => { quick.push(f); },
    room() {
      if (typeof Peer === 'undefined' || typeof RTCPeerConnection === 'undefined') return null; boot();
      return { peers, presence: async q => { for (const k in q) if (q[k] === null) delete mine[k]; else mine[k] = q[k]; }, onPeers: f => { hp.push(f); }, onConnection: f => { hc.push(f); } };
    }
  };
})();

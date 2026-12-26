// Stanza per GitHub Pages: collegamento diretto tra browser con PeerJS, a stella attorno a chi ospita.
// Offre le stesse quattro chiamate usate da net.js: presence, peers, onPeers, onConnection.
const P2P = window.claude ? null : (() => {
  const CODE = /^[a-z0-9]{8}$/, PRE = 'rocche-botte4-', LOST = 6000;
  const inHash = location.hash.slice(1), client = CODE.test(inHash);
  const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
  let code = client ? inHash : store.get('code', ''); if (!CODE.test(code)) store.set('code', code = fresh());
  const mine = {}, links = new Map(), hp = [], hc = []; // links: chi è collegato a me
  let relayed = [], up = false, peer = null, taken = 0, was = null, sent = 0;
  const obj = o => o && typeof o === 'object' && !Array.isArray(o);
  const wrap = (id, p) => ({ peer: id, sameTab: false, isMe: false, kind: 'viewer', presence: p });
  const peers = () => [{ ...wrap('me', mine), sameTab: true, isMe: true }, ...[...links].filter(([, l]) => l.p).map(([id, l]) => wrap(id, l.p)), ...relayed.map(([id, p]) => wrap(id, p))];
  const tell = () => { const s = peers(); hp.forEach(f => f({ peers: s })); };
  const state = () => { const on = client ? [...links.values()].some(l => l.p) : up; if (on !== was) { was = on; hc.forEach(f => f(on)); } };
  const drop = id => { const l = links.get(id); if (!l) return; links.delete(id); if (client) relayed = []; try { l.c.close(); } catch {} state(); tell(); };
  function link(c) {
    if (links.size > 5) return c.close();
    links.set(c.connectionId, { c, p: null, at: performance.now(), last: '' });
    c.on('data', d => {
      const l = links.get(c.connectionId); if (!l || !obj(d) || !obj(d.p)) return;
      l.p = d.p; l.at = performance.now();
      if (client) relayed = (Array.isArray(d.o) ? d.o : []).slice(0, 6).filter(o => Array.isArray(o) && typeof o[0] === 'string' && obj(o[1]));
      state(); tell();
    });
    c.on('close', () => drop(c.connectionId)); c.on('error', () => drop(c.connectionId));
  }
  const dial = () => { if (client && peer && peer.open && !links.size) link(peer.connect(PRE + code, { reliable: true, serialization: 'json' })); };
  function boot() {
    peer = client ? new Peer(window.ROCCHE_PEER || {}) : new Peer(PRE + code, window.ROCCHE_PEER || {});
    const me = peer;
    peer.on('open', () => { up = true; taken = 0; state(); dial(); });
    peer.on('connection', c => { if (!client) link(c); else c.close(); });
    peer.on('disconnected', () => { up = false; state(); });
    peer.on('error', e => {
      if (e.type === 'peer-unavailable') { for (const [id, l] of links) if (!l.p) drop(id); return; }
      // dopo una ricarica il codice resta occupato qualche secondo; se insiste, un'altra scheda lo usa
      if (e.type === 'unavailable-id' && ++taken > 6) { taken = 0; code = fresh(); }
      up = false; state(); if (me.destroyed || e.type === 'unavailable-id') { me.destroy(); if (peer === me) { peer = null; setTimeout(boot, 2500); } }
    });
  }
  setInterval(() => { // invia solo ciò che cambia, più un battito al secondo
    const now = performance.now(), beat = now - sent > 1000; if (beat) sent = now;
    for (const [id, l] of links) {
      if (now - l.at > (l.p ? LOST : 15000)) { drop(id); continue; }
      if (!l.c.open) continue;
      const o = client ? undefined : [...links].filter(([k, x]) => k !== id && x.p).map(([k, x]) => [k, { id: x.p.id, n: x.p.n, jn: x.p.jn, rd: x.p.rd }]);
      const m = { p: mine, o }, s = JSON.stringify(m); if (s === l.last && !beat) continue;
      l.last = s; try { l.c.send(m); } catch {}
    }
  }, 50);
  setInterval(() => { if (peer && peer.disconnected && !peer.destroyed) peer.reconnect(); dial(); }, 2500);
  addEventListener('hashchange', () => location.reload());
  addEventListener('pagehide', () => { if (peer) peer.destroy(); });
  return {
    client, link: () => location.href.split('#')[0] + '#' + code,
    room() {
      if (typeof Peer === 'undefined' || typeof RTCPeerConnection === 'undefined') return null; boot();
      return { peers, presence: async q => { for (const k in q) if (q[k] === null) delete mine[k]; else mine[k] = q[k]; }, onPeers: f => { hp.push(f); }, onConnection: f => { hc.push(f); } };
    }
  };
})();

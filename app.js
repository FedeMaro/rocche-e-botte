// Schermate: casa, officina, sala del torneo.
const $ = id => document.getElementById(id);
const mk = (t, txt, cls) => { const e = document.createElement(t); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; };
let slots = store.get('slots3', null); if (!Array.isArray(slots) || slots.length !== 3 || slots.some(s => typeof s !== 'string' || s.length !== SIM.LEN)) slots = SIM.PRESETS.slice(0, 3).map(p => p.s);
let slot = store.get('slot', 0); if (![0, 1, 2].includes(slot)) slot = 0;
// Castelli salvati con i vecchi prezzi: la gelatina di troppo diventa pietra
let traded = 0; slots = slots.map(s => { while (SIM.check(s).cost > SIM.BUDGET) { let k = -1; for (let i = 0; i < s.length; i += 2) if (s[i] === 'e') k = i; for (let i = 0; k < 0 && i < s.length; i += 2) if (s[i] === 'i') k = i; if (k < 0) break; s = s.slice(0, k) + 's' + s.slice(k + 1); traded++; } return s; }); if (traded) store.set('slots3', slots);
function mySetup() { return SIM.check(slots[slot]).ok ? slots[slot] : SIM.PRESETS[0].s; }

// Scheda di un pezzo: nome, spiegazione e numeri. Usata in officina e tenendo premuto durante la partita
function facts(t) {
  const i = SIM.spec(t), st = ['Resistenza ' + i.hp]; if (i.mode) st.unshift(i.mode); if (i.free) st.unshift('Mossa gratis');
  if (i.dmg) st.push(('gyq'.includes(t) ? 'danno 5 × ' : t === 'u' ? 'danno 7 × ' : 'danno ') + i.dmg); if (Math.abs(i.push) > 3) st.push(i.push < 0 ? 'attira' : 'spinge'); if (i.cd) st.push(i.cd === 1 ? 'pronto ogni turno' : 'ogni ' + i.cd + ' turni');
  const e = mk('div'), n = mk('div', st.join(', ')); n.style.opacity = .75; e.append(mk('strong', i.name), mk('div', i.info.replace('Mossa gratis: ', ''))); if (SIM.TAP[t]) e.append(mk('div', 'In volo: tocca per ' + SIM.TAP[t] + '.')); e.append(n); return [ART.icon(t, 66, 0, { mood: 'happy', time: 1 }), e];
}
// Tenere premuto: on() dopo un attimo, off() al rilascio
function hold(el, on, off) {
  let t = 0, held = false; el.held = false; const end = () => { clearTimeout(t); if (held) { held = false; if (off) off(); } };
  el.addEventListener('pointerdown', () => { end(); el.held = false; t = setTimeout(() => { held = el.held = true; on(); }, 320); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(e, end); el.addEventListener('contextmenu', e => e.preventDefault());
}
const APP = (() => {
  let scr = 'home', editing = false, trying = false, seenKey = '', toastT = 0;
  const show = s => { scr = s; for (const i of ['home', 'ed', 'lob', 'game']) $(i).hidden = i !== s; if (s === 'home' || s === 'lob') scrollTo(0, 0); (s === 'game' || s === 'ed' ? $(s) : document.body).append($('toast')); if (s === 'ed') ED.draw(); if (s === 'home') cast(); };
  const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 2600); };
  function route() {
    const t = NET.t; if (!t) { if (NET.join_) lobby(); else home(); $('prep').hidden = $('stats').hidden = true; if (!editing) { const s = NET.join_ ? 'lob' : 'home'; if (scr !== s) show(s); } return; }
    if (NET.match && seenKey !== NET.match.key) { editing = false; if (scr !== 'game') show('game'); return; }
    if (NET.local) { if (t.ph === 'res' && !editing) { quit(); } return; }
    lobby(); if (!editing && scr !== 'lob') show('lob');
  }
  function home() {
    const c = SIM.check(slots[slot]);
    $('mysetup').textContent = `Castello ${slot + 1} attivo: ${c.cost} monete su ${SIM.BUDGET}, ${c.units} personaggi in squadra.` + (c.ok ? '' : ' Non è valido, quindi giocheresti con la Rocca classica.');
    const guest = !!P2P && P2P.client, late = guest && P2P.waited > 7000;
    $('net').textContent = NET.dead ? 'Questo browser non permette il gioco online. L’allenamento funziona comunque.' : NET.stale ? 'Tu e il tuo amico avete due versioni diverse del gioco. Aggiornate la pagina tutti e due.' :
      guest ? (P2P.found ? 'Trovato! Entri appena il tuo amico crea il torneo.' : !P2P.wired && late ? 'Non riesco a collegarmi: controlla la connessione a Internet.' : late ? 'Non trovo il torneo ' + P2P.code + '. Controlla il codice e che il tuo amico abbia la pagina aperta davanti. Continuo a cercare…' : 'Cerco il torneo ' + P2P.code + '…') :
      P2P ? 'Crea un torneo e detta il codice agli amici, oppure scrivi il codice di un amico.' : NET.on ? 'Collegato. Crea un torneo, oppure entra in quello di un amico quando compare qui.' : 'Collegamento alla stanza…';
    $('host').disabled = !P2P && !NET.on; $('byCode').hidden = !P2P; $('upd').hidden = !P2P || !NET.stale; $('resume').hidden = (!P2P && !NET.on) || guest || !NET.saved();
    if (guest && !NET.join_ && NET.rooms().length) { NET.join(NET.rooms()[0].id); return route(); } // col codice si entra da soli
    const r = $('rooms'), list = NET.on && !P2P ? NET.rooms() : [], sig = JSON.stringify(list.map(t => [t.id, t.pl[0].n, t.ph]));
    if (r.dataset.s !== sig) { r.dataset.s = sig; r.textContent = ''; for (const t of list) { const b = mk('button', 'Entra nel torneo di ' + t.pl[0].n, 'go'); b.onclick = () => { NET.join(t.id); route(); }; r.append(b); } }
  }
  const MAPN = { 0: 'A sorpresa' }; SIM.MAPS.forEach((m, i) => { MAPN[i + 1] = m.name; });
  for (const k in MAPN) { const o = mk('option', MAPN[k]); o.value = k; $('tmap').append(o); } $('tmap').value = MAPN[store.get('map', 0)] ? store.get('map', 0) : 0; $('tmap').onchange = e => store.set('map', +e.target.value);
  const SURE = SIM.MAPS.length + 1, RULEN = {}; SIM.RULES.forEach((r, i) => { RULEN[i] = r.name; }); RULEN[SIM.RULES.length] = 'A sorpresa';
  for (const k in RULEN) { const o = mk('option', RULEN[k]); o.value = k; $('trule').append(o); } $('trule').value = store.get('rule', 0); $('trule').onchange = e => store.set('rule', +e.target.value);
  // Prima dell'incontro: scelta o scarto della mappa, e i tre da portare quando la regola lo chiede
  function before(t, me, plays) {
    const e = $('prep'), pick = plays && t.map === SURE && t.ch >= 0, trio = plays && t.rl === 3; e.hidden = !pick && !trio; e.textContent = ''; if (e.hidden) return; const nm = i => t.pl[i].n, locked = NET.ready === t.mk;
    if (pick) {
      const own = t.ch === me, row = mk('div', undefined, 'row'), v = NET.vt && NET.vt[0] === t.mk ? NET.vt : [t.mk, -1, -1];
      e.append(mk('h3', own ? 'Scegli tu la mappa' : 'Sceglie ' + nm(t.ch) + ': tu puoi scartarne una'));
      SIM.MAPS.forEach((m, i) => { const no = t.no.indexOf(i), b = mk('button', m.name, no >= 0 ? 'no' : i === t.mp ? 'y' : ''); b.title = m.info; b.disabled = locked || own && no >= 0; b.onclick = () => own ? NET.vote(v[1] === i ? -1 : i, -1) : NET.vote(-1, v[2] === i ? -1 : i); row.append(b); }); e.append(row);
      const out = t.no.map((m, i) => m >= 0 ? nm(i) + ' ha scartato ' + SIM.MAPS[m].name : '').filter(Boolean); if (out.length) e.append(mk('p', out.join('. ') + '.'));
    }
    if (trio) {
      const all = SIM.crew(mySetup()), on = SIM.crew(NET.setup()).map(q => q[1]), row = mk('div', undefined, 'row'); e.append(mk('h3', 'Chi porti? Solo tre'));
      for (const [o, k] of all) { const b = mk('button', undefined, 'mate' + (on.includes(k) ? ' y' : '')); b.append(ART.icon(o, 52, 0)); b.title = SIM.UNIT[o].name; b.setAttribute('aria-label', SIM.UNIT[o].name); b.setAttribute('aria-pressed', on.includes(k)); b.disabled = locked; b.onclick = () => { NET.trio = on.includes(k) ? on.length > 1 ? on.filter(x => x !== k) : on : [...on, k].slice(-3); sig = ''; lobby(); }; row.append(b); } e.append(row);
    }
  }
  function numbers(t) { // statistiche del torneo
    const e = $('stats'), n = t.st || [], tot = n.reduce((a, q) => a + q.s, 0); e.hidden = !['res', 'end'].includes(t.ph) || !tot; e.textContent = ''; if (e.hidden) return; e.append(mk('h3', t.ph === 'end' ? 'I numeri del torneo' : 'I numeri finora'));
    const best = f => n.map((_, i) => i).sort((a, b) => f(n[b]) - f(n[a]))[0], per = v => String(Math.round(v * 10) / 10).replace('.', ',') + '%', ul = mk('ul', undefined, 'sch'), li = (a, i, b) => { const l = mk('li'); l.append(mk('strong', a + ': '), t.pl[i].n + ', ' + b); ul.append(l); };
    let i = best(q => q.b); if (n[i].b > 0) li('Colpo migliore', i, 'via ' + per(n[i].b) + ' del castello con ' + (n[i].k ? SIM.spec(n[i].k).name : 'un tiro'));
    i = best(q => q.s ? q.h / q.s * Math.min(1, q.s / 3) : 0); if (n[i].h) li('Mira migliore', i, n[i].h + (n[i].h === 1 ? ' colpo' : ' colpi') + ' a segno su ' + n[i].s);
    i = best(q => q.r); if (n[i].r) li('Demolitore', i, n[i].r + (n[i].r === 1 ? ' stanza distrutta' : ' stanze distrutte'));
    i = best(q => q.o); if (n[i].o) li('Buttafuori', i, n[i].o + (n[i].o === 1 ? ' personaggio messo' : ' personaggi messi') + ' fuori gioco');
    i = best(q => q.d); if (n[i].d > 0) li('Più danni', i, n[i].d < 100 ? 'in tutto ' + per(n[i].d) + ' di un castello' : per(n[i].d / 100).replace('%', '') + ' castelli interi buttati giù'); e.append(ul);
  }
  const FMT = { x: 'Duelli e mischia finale', d: 'Solo duelli', m: 'Solo mischia' };
  let sig = '';
  function lobby() {
    const t = NET.t;
    if (!t) { $('lt').textContent = 'Entro nel torneo…'; $('ls').textContent = NET.lost ? 'Chi ospita non risponde. Puoi attendere o uscire.' : ''; for (const i of ['ready', 'force']) $(i).hidden = true; return; }
    const me = NET.myIdx(), m = t.sch[t.i], on = t.pl.map(p => p.b || NET.online(p.id)), rd = t.ph === 'prep' ? t.pl.map((_, i) => !!NET.readyOf(i)) : [];
    const s = JSON.stringify([t, on, rd, NET.lost, NET.seeking, NET.host, NET.vt, NET.ready, slot, slots[slot], NET.stale, P2P && P2P.code]); if (s === sig) return; sig = s;
    const H = NET.host, plays = t.ph === 'prep' && m.includes(me), nm = i => t.pl[i].n;
    $('lt').textContent = t.ph === 'end' ? 'Fine torneo' : 'Torneo di ' + nm(0);
    const best = Math.max(...t.sc), win = t.pl.filter((_, i) => t.sc[i] === best).map(p => p.n);
    $('ls').textContent = NET.stale ? 'Un amico ha una versione diversa del gioco: aggiornate la pagina tutti e due, poi rientrate col codice.' : NET.seeking ? 'Cerco gli altri: se qualcuno ha continuato la partita rientro da lui.' : NET.lost && !H ? t.ph === 'lobby' || t.ph === 'end' ? 'Chi ospita si è scollegato: attendo che torni.' : 'Chi ospita si è scollegato: tra pochi secondi il comando passa a un altro e si continua.' :
      t.ph === 'lobby' ? (me < 0 ? 'Il torneo è al completo: puoi guardare.' : H ? (t.pl.length < 2 ? P2P ? 'Detta il codice ai tuoi amici: lo scrivono nella prima schermata e premono Entra. Tieni aperta questa pagina.' : 'Fai aprire questa pagina ai tuoi amici: vedranno il pulsante per entrare.' : 'Quando ci siete tutti, dai il via.') : 'Sei dentro. Si parte quando ' + nm(t.h) + ' dà il via.') :
      t.ph === 'prep' ? `Incontro ${t.i + 1} di ${t.sch.length}: ${m.map(nm).join(' contro ')}. Mappa: ${SIM.MAPS[t.mp].name}. ` + (t.rl ? `Regola: ${SIM.RULES[t.rl].name}. ${SIM.RULES[t.rl].info} ` : '') + (plays ? (rd[me] ? 'Sei pronto, attendo gli altri.' : 'Ritocca il castello e premi Pronto.') : 'Tu guardi in diretta.') :
      t.ph === 'end' ? (win.length > 1 ? 'Parità in testa: ' + win.join(' e ') + '.' : 'Vince ' + win[0] + '!') :
      t.ph === 'res' ? 'Incontro finito.' : 'Partita in corso.';
    const tb = $('tab'); tb.textContent = ''; const hr = mk('tr'); hr.append(mk('th', 'Giocatore'), mk('th', 'Vinte', 'n'), mk('th', 'Punti', 'n'), mk('th', '')); tb.append(hr);
    t.pl.map((p, i) => i).sort((a, b) => t.sc[b] - t.sc[a] || t.w[b] - t.w[a]).forEach(i => {
      const r = mk('tr'), n = mk('td'), d = mk('span', undefined, 'dot'), x = mk('td', undefined, 'n'); d.style.background = on[i] ? '#138a86' : '#fff'; n.append(d, t.pl[i].n + (i === me ? ' (tu)' : ''));
      if (t.ph === 'lobby' && H && i !== t.h) { const b = mk('button', 'Togli'); b.onclick = () => NET.kick(i); if (t.pl[i].b) x.append(b); } else x.textContent = !on[i] ? 'Scollegato' : rd[i] && m.includes(i) ? 'Pronto' : '';
      r.append(n, mk('td', t.w[i], 'n'), mk('td', t.sc[i], 'n'), x); tb.append(r);
    });
    const hs = $('hostset'); hs.textContent = '';
    if (t.ph === 'lobby' && H) {
      const sel = (lab, o, v, f) => { const l = mk('label', lab), e = mk('select'); for (const k in o) { const q = mk('option', o[k]); q.value = k; e.append(q); } e.value = v; e.onchange = () => f(e.value); l.append(e); l.style.flex = '1 1 180px'; hs.append(l); };
      if (t.pl.length === 3) sel('Formula', FMT, t.fmt, v => NET.set('fmt', v));
      sel('Mappa', { ...MAPN, [SURE]: 'A turno, con uno scarto' }, t.map || 0, v => NET.set('map', +v)); sel('Regola speciale', RULEN, t.rule || 0, v => NET.set('rule', +v));
      sel('Durata', { 1: 'Breve', 2: 'Media (doppia)', 3: 'Lunga (tripla)' }, t.legs, v => NET.set('legs', +v));
      if (P2P) {
        const l = mk('div', undefined, 'code'), q = mk('strong', P2P.code), b = mk('button', 'Copia codice', 'go'); q.id = 'bigcode'; l.append(mk('span', 'Codice del torneo'), q); l.style.flex = '1 1 100%';
        b.onclick = () => { const p = navigator.clipboard ? navigator.clipboard.writeText(P2P.code) : Promise.reject(); p.then(() => toast('Codice copiato'), () => toast('Detta il codice: ' + P2P.code)); }; l.append(b); hs.append(l);
      }
      if (t.pl.length < 3) { const b = mk('button', 'Aggiungi un bot'); b.onclick = NET.addBot; hs.append(b); }
    } else hs.append(mk('p', 'Duello: 3 punti a chi vince. Mischia: 3 al primo, 1 al secondo. Pareggio: 1 a testa.'));
    before(t, me, plays); numbers(t);
    const ul = $('sch'); ul.textContent = ''; if (!t.sch.length || t.ph === 'lobby') ul.append(mk('li', 'Il calendario nasce al via.'));
    else t.sch.forEach((q, i) => ul.append(mk('li', q.map(nm).join(' – '), t.ph === 'end' || i < t.i || (i === t.i && t.ph === 'res') ? 'done' : i === t.i ? 'now' : '')));
    const R = $('ready'), F = $('force'); R.hidden = F.hidden = true; R.disabled = false;
    const set = (b, txt, fn) => { b.hidden = false; b.textContent = txt; b.onclick = fn; };
    if (t.ph === 'lobby' && H) { set(R, 'Dai il via', () => NET.start()); R.disabled = t.pl.length < 2; }
    if (plays) { set(R, rd[me] ? 'Pronto, attendo…' : 'Pronto', () => NET.setReady()); R.disabled = rd[me]; }
    if (t.ph === 'prep' && H) set(F, 'Parti senza attendere', () => NET.go());
    if (t.ph === 'res' && H) set(R, t.i + 1 < t.sch.length ? 'Prossimo incontro' : 'Vedi il podio', () => NET.next());
    if (t.ph === 'end' && H) set(R, 'Rivincita', () => NET.again());
  }
  function quit() { NET.leave(); if (P2P) P2P.own(); seenKey = ''; editing = trying; show(trying ? 'ed' : 'home'); trying = false; home(); }
  // Uscire durante un incontro è definitivo: il primo tocco chiede conferma
  let askT = 0; const askQuit = () => { if (performance.now() - askT < 2600) quit(); else { askT = performance.now(); toast('Tocca di nuovo Esci per abbandonare'); } };
  NET.changed = route; NET.note = toast;
  $('nick').value = store.get('nick', ''); $('nick').onchange = e => NET.name(e.target.value.trim());
  $('host').onclick = () => { NET.create(); route(); }; $('upd').onclick = () => P2P.refresh();
  $('join').onclick = () => { const v = $('code').value; if (!P2P.ok(v)) return toast('Il codice ha 5 caratteri, per esempio K7PQ4'); P2P.join(v); $('code').blur(); home(); }; $('code').onkeydown = e => { if (e.key === 'Enter') $('join').click(); };
  if (P2P && P2P.client) $('code').value = P2P.code; if (P2P) setInterval(() => { if (scr === 'home' && P2P.client) home(); }, 1000);
  // schermo acceso durante il torneo: se si spegne, chi ospita sparisce
  let lock = null; setInterval(() => { if (NET.t && !NET.local && !document.hidden && navigator.wakeLock && (!lock || lock.released)) navigator.wakeLock.request('screen').then(l => { lock = l; }, () => {}); else if (!NET.t && lock && !lock.released) lock.release(); }, 3000); $('resume').onclick = () => { NET.resume(); route(); };
  $('t1').onclick = () => { NET.train(1); route(); }; $('t2').onclick = () => { NET.train(2); route(); };
  $('try').onclick = () => { if (NET.t && !NET.local) return toast('Prima finisci il torneo'); if (!SIM.check(slots[slot]).ok) return toast(SIM.check(slots[slot]).err); NET.train(1); trying = true; editing = false; route(); };
  $('toEd').onclick = $('lobEd').onclick = () => { editing = true; show('ed'); };
  $('edBack').onclick = () => { editing = false; if (!SIM.check(slots[slot]).ok) toast('Castello non valido: useresti la Rocca classica'); NET.touch(); show(NET.t || NET.join_ ? 'lob' : 'home'); sig = ''; route(); };
  $('leave').onclick = () => !NET.t || NET.t.ph === 'lobby' || NET.t.ph === 'end' ? quit() : askQuit();
  const snd = () => { $('snd').textContent = 'Suoni: ' + (GAME.mute() ? 'no' : 'sì'); }; $('snd').onclick = () => { GAME.mute(!GAME.mute()); snd(); }; snd();
  function cast() { // la ciurma in parata
    const e = $('cast'), w = e.clientWidth, h = e.clientHeight; if (!w) return; const d = Math.min(2, devicePixelRatio || 1); e.width = w * d; e.height = h * d; const x = e.getContext('2d'); x.scale(d, d);
    const L = (w > 760 ? 'pyxuoBKmgltfaqnhCzvrAjEd'.slice(0, 22) : 'pyuBKoqClv'), n = L.length / 2, u = Math.min(w / (n * 1.16), h / 2.75);
    [...L].forEach((t, i) => { const r = i < n ? 0 : 1, k = i % n; x.save(); x.translate(w / 2 + (k - (n - 1) / 2) * u * 1.16, h - u * (r ? .56 : 1.78)); x.scale(u, u); ART.piece(x, t, { team: i % 3, look: k < n / 2 ? 1 : -1, mood: i % 5 === 3 ? 'happy' : 'ok', time: 1 }); x.restore(); });
  }
  const bg = () => { const c = $('bg'); c.width = innerWidth; c.height = innerHeight; ART.sky(c.getContext('2d'), innerWidth, innerHeight, 0, 8, 0); cast(); }; bg(); addEventListener('resize', bg);
  return { show, toast, route, quit: askQuit, finished(k) { seenKey = k; if (NET.local) quit(); else { sig = ''; route(); } } };
})();

const ED = (() => {
  const cv = $('grid'), c = cv.getContext('2d'), C = SIM.COLS, R = SIM.ROWS, Z = SIM.Z, SPAN = 9.4, OX = 1.2, OY = 1.05; let tool = 's', hist = [], u = 40, mode = null; const cur = () => slots[slot];
  function put(s, log = true) { if (s === cur()) return; if (log) hist.push(cur()); if (hist.length > 60) hist.shift(); slots[slot] = s; store.set('slots3', slots); draw(); }
  const guest = t => !!(SIM.UNIT[t] || SIM.HOST[t]), at = (s, k) => [s[k * 2], s[k * 2 + 1]], write = (s, k, w, o) => s.slice(0, k * 2) + w + o + s.slice(k * 2 + 2);
  function set(k, ch, first) { // muri e ospiti si scelgono separatamente: chi entra in una casella vuota porta con sé una stanza di legno
    let s = cur(), [w, o] = at(s, k);
    if (ch === '.') { if (o === 'K') { if (first) APP.toast('La Gran Botte si sposta trascinandola'); return; } if (o !== '.') { if (!first) return; o = '.'; } else w = '.'; }
    else if (!guest(ch)) w = ch;
    else { if (o === 'K' && ch !== 'K') return APP.toast('Questa stanza è della Gran Botte'); if (w === '.') w = 'w'; if (ch === 'K') { const j = [...s].findIndex((c, i) => i % 2 && c === 'K'); if (j >= 0) s = s.slice(0, j) + '.' + s.slice(j + 1); } o = ch; }
    apply(write(s, k, w, o), first);
  }
  function apply(s, log) { const q = SIM.check(s), p = SIM.check(cur()); if (q.cost > SIM.BUDGET && q.cost > p.cost) return APP.toast('Monete finite'); if (q.units > SIM.MAX_UNITS && q.units > p.units) return APP.toast('Massimo 6 personaggi'); put(s, log); }
  const loc = e => { const p = VIEW.pt(e); return { x: (p.x - cv.offsetLeft - 4) / u - OX, y: (p.y - cv.offsetTop - 4) / u - OY }; };
  const pos = e => { const p = loc(e), x = Math.floor(p.x / Z), y = R - 1 - Math.floor(p.y / Z); return x < 0 || x >= C || y < 0 || y >= R ? -1 : y * C + x; };
  let look = '', lookT = 0; // pezzo tenuto premuto nella griglia: se ne legge la scheda
  let carry = null; // ospite trascinato da una stanza all'altra
  cv.onpointerdown = e => {
    const k = pos(e); if (k < 0) return; try { cv.setPointerCapture(e.pointerId); } catch {} const [w, o] = at(cur(), k);
    look = ''; clearTimeout(lookT); if (o !== '.') { carry = { k, o, on: false, ...loc(e) }; const me = carry; lookT = setTimeout(() => { if (carry === me && !me.on) { look = o; me.held = true; draw(); } }, 320); return; } mode = !guest(tool) && w === tool ? '.' : tool; set(k, mode, true); if (guest(mode)) mode = null;
  };
  cv.onpointermove = e => { if (carry) { const p = loc(e); if (pos(e) !== carry.k) carry.on = true; carry.x = p.x; carry.y = p.y; if (carry.on) draw(); } else if (mode) { const k = pos(e); if (k >= 0) set(k, mode, false); } };
  cv.onpointerup = e => {
    mode = null; clearTimeout(lookT); if (!carry) return; const { k, o, on, held } = carry, j = pos(e); carry = null; if (held && !on) return; if (!on) { const w = at(cur(), k)[0]; if (tool === o && o !== 'K') set(k, '.', true); else if (tool !== w) set(k, tool, true); return; }
    if (j < 0 || j === k) return draw(); let s = cur(); const [w1] = at(s, k), [w2, o2] = at(s, j); s = write(s, k, w1, o2); s = write(s, j, w2 === '.' ? 'w' : w2, o); apply(s, true); draw();
  };
  cv.onpointercancel = () => { clearTimeout(lookT); mode = carry = null; draw(); };
  function draw() {
    if ($('ed').hidden) return; const side = Math.floor(Math.min($('ed').clientHeight - $('edtop').offsetHeight - 26, $('ed').clientWidth * .5)); u = (side - 8) / SPAN; const w = side - 8, d = 2; cv.style.width = cv.style.height = side + 'px'; cv.width = w * d; cv.height = w * d; c.setTransform(d, 0, 0, d, 0, 0); ART.sky(c, w, w, 0, 3, 0);
    const q = SIM.check(cur()), x0 = u * OX, y0 = u * OY, gy = y0 + (R * Z + SIM.BASE) * u; c.fillStyle = '#7ed23f'; c.fillRect(0, gy, w, w); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x0, y0, C * Z * u, R * Z * u); c.strokeStyle = 'rgba(42,20,48,.25)'; c.lineWidth = 1; for (let i = 0; i <= C; i++) { const z = i * Z * u, l = C * Z * u; c.beginPath(); c.moveTo(x0 + z, y0); c.lineTo(x0 + z, y0 + l); c.moveTo(x0, y0 + z); c.lineTo(x0 + l, y0 + z); c.stroke(); }
    c.save(); c.translate(x0 + C * Z / 2 * u, gy); c.scale(u, u); ART.cart(c, 0, 0, 0); c.restore();
    const G = SIM.parse(cur()), has = (x, y) => x >= 0 && x < C && y >= 0 && y < R && G[y * C + x][0] !== '.', who = (t, x, y) => { c.save(); c.translate(x, y + .1 * u); c.scale(u * .96, u * .96); ART.piece(c, t, { team: 0, mark: t === 'd', time: 1 }); c.restore(); };
    G.forEach(([t, o], k) => {
      if (t === '.') return; const x = k % C, y = (k - x) / C, px = x0 + (x + .5) * Z * u, py = y0 + (R - y - .5) * Z * u, lifted = carry && carry.on && carry.k === k, box = f => { c.save(); c.translate(px, py); c.scale(u * Z, u * Z); f(); c.restore(); };
      box(() => { if (!has(x, y + 1)) { c.save(); c.translate(0, -.5); if (!has(x - 1, y) && !has(x + 1, y) && y > 1) ART.roof(c, 0, 1); else if (t !== 'e') ART.merlon(c, t, 0, 0); c.restore(); } ART.room(c, t, k, { team: 0, empty: o === '.' || lifted, time: 1 }); }); if (o !== '.' && !lifted) who(o, px, py);
      box(() => { ART.wall(c, t, k, { time: 1 }); if (q.bad.includes(k)) { c.fillStyle = 'rgba(226,40,40,.55)'; c.fillRect(-.5, -.5, 1, 1); } });
    });
    if (carry && carry.on) who(carry.o, x0 + carry.x * u, y0 + carry.y * u);
    $('cost').textContent = q.cost + ' / ' + SIM.BUDGET + ' monete'; $('meter').firstChild.style.width = Math.min(100, q.cost / SIM.BUDGET * 100) + '%'; $('meter').className = 'meter' + (q.ok ? '' : ' bad'); $('msg').textContent = q.ok ? q.units + ' in squadra' : q.err; [...$('slots').children].forEach((b, i) => b.classList.toggle('on', i === slot));
    for (const b of document.querySelectorAll('.pal button')) { b.classList.toggle('on', b.dataset.t === tool); b.setAttribute('aria-pressed', b.dataset.t === tool); }
    const e = $('info'), t = mk('div'); e.textContent = ''; if (!look && tool === '.') { t.append(mk('strong', 'Gomma'), mk('div', 'Tocca una stanza: prima esce chi ci abita, poi si toglie il muro.')); e.append(mk('span'), t); return; }
    e.append(...facts(look || tool));
  }
  const btn = (box, t, n, cost) => { const b = mk('button'); b.dataset.t = t; b.setAttribute('aria-label', n); if (t === '.') { b.append(mk('b', '✕')); b.firstChild.style.cssText = 'font-size:28px;line-height:56px'; } else b.append(ART.icon(t, 58, 0), mk('span', cost)); const pick = () => { tool = t; look = ''; draw(); }; b.onclick = pick; hold(b, pick); box.append(b); };
  for (const t of 'FwscVRQeiZ') btn($('pm'), t, SIM.MAT[t].name, SIM.MAT[t].cost); for (const t of 'Kd') btn($('pu'), t, SIM.HOST[t].name, SIM.HOST[t].cost); btn($('pm'), '.', 'Gomma', ''); for (const t in SIM.UNIT) btn($('pu'), t, SIM.UNIT[t].name, SIM.UNIT[t].cost);
  for (let i = 0; i < 3; i++) { const b = mk('button', String(i + 1)); b.setAttribute('aria-label', 'Castello ' + (i + 1)); b.onclick = () => { slot = i; hist = []; store.set('slot', i); draw(); }; $('slots').append(b); }
  $('preset').append(new Option('Modelli…', '')); SIM.PRESETS.forEach((p, i) => $('preset').append(new Option(p.name, i))); $('preset').onchange = e => { if (e.target.value) put(SIM.PRESETS[e.target.value].s); e.target.value = ''; };
  $('undo').onclick = () => { if (hist.length) put(hist.pop(), false); }; $('clear').onclick = () => put('....wK'.padEnd(SIM.LEN, '.')); addEventListener('resize', () => draw()); return { draw };
})();
APP.route(); if (traded) APP.toast('Gelatina e ferro ora costano di più: nei tuoi castelli ne ho cambiata una parte in pietra');

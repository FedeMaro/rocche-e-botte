// Castle smashers: officina, scheda dei pezzi e ciò che la sala chiede al gioco.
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
  $('try').onclick = () => APP.tryOut('c'); $('edBack').onclick = () => { if (!SIM.check(cur()).ok) APP.toast('Castello non valido: useresti la Rocca classica'); APP.edited(); };
  $('undo').onclick = () => { if (hist.length) put(hist.pop(), false); }; $('clear').onclick = () => put('....wK'.padEnd(SIM.LEN, '.')); addEventListener('resize', () => draw()); return { draw };
})();

// Castello intero su ruote, per l'illustrazione: origine a terra al centro, un'unità = una unità del campo
function keep(c, s, team) {
  const C = SIM.COLS, Z = SIM.Z, G = SIM.parse(s), full = (x, y) => x >= 0 && x < C && y >= 0 && y < SIM.ROWS && G[y * C + x][0] !== '.', o = { team, time: 1 }; ART.cart(c, team, 0);
  G.forEach(([t, g], k) => {
    if (t === '.') return; const x = k % C, y = (k - x) / C, box = (z, f) => { c.save(); c.translate((x - C / 2 + .5) * Z, -SIM.BASE - (y + .5) * Z); c.scale(z, z); f(); c.restore(); };
    box(Z, () => { if (!full(x, y + 1)) { c.save(); c.translate(0, -.5); if (!full(x - 1, y) && !full(x + 1, y) && y > 1) ART.roof(c, team, 1); else if (t !== 'e') ART.merlon(c, t, 0, 0); c.restore(); } ART.room(c, t, k, { ...o, empty: g === '.' }); });
    if (g !== '.') box(.96, () => { c.translate(0, .1); ART.piece(c, g, { ...o, mark: g === 'd' }); }); box(Z, () => ART.wall(c, t, k, o));
  });
}

Object.assign(GIOCHI.c, {
  root: 'game', editor: 'ed', draw: () => ED.draw(), mine: mySetup, info: 'Costruisci un castello su ruote, facci abitare una ciurma e butta giù quello degli altri.',
  check: () => SIM.check(slots[slot]), // ok, err: si può giocare con la costruzione scelta?
  state() { const c = SIM.check(slots[slot]); return `Castello ${slot + 1} attivo: ${c.cost} monete su ${SIM.BUDGET}, ${c.units} personaggi in squadra.` + (c.ok ? '' : ' Non è valido, quindi giocheresti con la Rocca classica.'); },
  sig: () => slot + slots[slot] + GIOCHI.c.trio, // cambia quando cambia qualcosa che la sala mostra
  boot() { if (traded) APP.toast('Gelatina e ferro ora costano di più: nei tuoi castelli ne ho cambiata una parte in pietra'); },
  before(e, rule, locked, redo) { // scelte prima dell'incontro: con la regola "in tre" si decide chi portare
    if (rule !== 3) return false; const G = this;
    const all = SIM.crew(mySetup()), on = SIM.crew(G.entry(3)).map(q => q[1]), row = mk('div', undefined, 'row'); e.append(mk('h3', 'Chi porti? Solo tre'));
    for (const [o, k] of all) { const b = mk('button', undefined, 'mate' + (on.includes(k) ? ' y' : '')); b.append(ART.icon(o, 52, 0)); b.title = SIM.UNIT[o].name; b.setAttribute('aria-label', SIM.UNIT[o].name); b.setAttribute('aria-pressed', on.includes(k)); b.disabled = locked; b.onclick = () => { G.trio = on.includes(k) ? on.length > 1 ? on.filter(x => x !== k) : on : [...on, k].slice(-3); redo(); }; row.append(b); } e.append(row);

    return true;
  },
  numbers(n, li) { // n = numeri di ogni giocatore in questo gioco, li(titolo, giocatore, testo) aggiunge una riga
    const best = f => n.map((_, i) => i).sort((a, b) => f(n[b]) - f(n[a]))[0], per = v => String(Math.round(v * 10) / 10).replace('.', ',') + '%';
    let i = best(q => q.b); if (n[i].b > 0) li('Colpo migliore', i, 'via ' + per(n[i].b) + ' del castello con ' + (n[i].k ? SIM.spec(n[i].k).name : 'un tiro'));
    i = best(q => q.s ? q.h / q.s * Math.min(1, q.s / 3) : 0); if (n[i].h) li('Mira migliore', i, n[i].h + (n[i].h === 1 ? ' colpo' : ' colpi') + ' a segno su ' + n[i].s);
    i = best(q => q.r); if (n[i].r) li('Demolitore', i, n[i].r + (n[i].r === 1 ? ' stanza distrutta' : ' stanze distrutte'));
    i = best(q => q.o); if (n[i].o) li('Buttafuori', i, n[i].o + (n[i].o === 1 ? ' personaggio messo' : ' personaggi messi') + ' fuori gioco');
    i = best(q => q.d); if (n[i].d > 0) li('Più danni', i, n[i].d < 100 ? 'in tutto ' + per(n[i].d) + ' di un castello' : per(n[i].d / 100).replace('%', '') + ' castelli interi buttati giù');
  },
  noun: 'castello', tint: '#ffb02e',
  how: ['Nel tuo turno muovi il castello con le frecce, scegli un personaggio, premi sullo schermo, tira indietro come una fionda e lascia: il colpo parte subito.', 'Più tiri, più va forte. Se torni al punto di partenza annulli. I puntini mostrano solo l’inizio del volo, e una scia chiara ricorda come partiva il tuo ultimo tiro.', 'Tieni premuto un personaggio, nei pulsanti o nella sua stanza, per vedere come funziona.', 'Il campo è chiuso ad anello: un colpo che esce da un lato rientra dall’altro, quindi puoi colpire anche passando da fuori.', 'Le mappe hanno più livelli. ▲ fa saltare il castello; vicino a molle, ascensori e portali compare un pulsante giallo per usarli. Ponti e isole si rompono sotto i colpi, e chi cade si fa male.', 'Nello zaino hai mongolfiera, teletrasporto e ponte portatile: uno per turno, senza rinunciare al tiro. Altri arrivano con le casse.', 'I personaggi con lo sfondo verde sono mosse gratis: li usi e puoi ancora sparare.', 'Alcuni colpi hanno un comando in volo: tocca lo schermo mentre volano per aprirli, accelerarli o farli tornare indietro.', 'La Furia si carica con i danni fatti e subiti: quando è piena, attivala per un tiro molto più potente.', 'Le casse col paracadute danno vita, Furia, scudo o ricariche: raggiungile col castello o colpiscile.', 'I personaggi abitano nelle stanze. Un colpo rompe prima il muro, poi ferisce chi è dentro. Se il muro cede, chi ci abita scappa in una stanza libera accanto: se non c’è, resta allo scoperto.', 'La vita è in percentuale. Sotto ogni personaggio c’è una barretta fissa; quella dei muri compare quando li colpisci e poi sparisce.', 'Tocca una stanza, tua o nemica, per vedere quanto regge. Nel tuo turno puoi spostare gratis chi hai scelto, anche la Gran Botte, in una stanza libera vicina: toccala due volte.', 'I crolli ammaccano le stanze ma non le distruggono, e in un turno la Gran Botte può perdere al massimo il 40% della vita.', 'Sul bordo di un’isola o di un burrone il castello frena: tieni premuta la freccia per scendere lo stesso.', 'Il vento cambia a ogni turno. Chi finisce il turno in acqua perde vita, e dopo 8 giri l’acqua sale.', 'Spingi, attira e fai cadere: i castelli scivolano, si scontrano e si ammaccano nelle cadute.'],
  cover(x, w, h) { // il tuo castello contro uno pronto, con un colpo già in volo
    ART.sky(x, w, h, 0, 8, 0); const gy = h * .88, u = Math.min(h * .082, w / 23); x.fillStyle = '#7ed23f'; x.fillRect(0, gy, w, h); x.fillStyle = '#b4ec5c'; x.fillRect(0, gy, w, Math.max(3, h * .025));
    const far = Math.min(w * .5 - u * 4.6, u * 13), who = [[-1, mySetup(), 0], [1, SIM.PRESETS[mySetup() === SIM.PRESETS[1].s ? 4 : 1].s, 1]], arc = k => [w / 2 + (k - .5) * far * 1.3, h * (.17 + 1.1 * (k - .6) * (k - .6))], z = Math.min(h * .27, (far - u * 4) * .56), [fx, fy] = arc(.6);
    for (const [d, s, team] of who) { x.save(); x.translate(w / 2 + d * far, gy); x.scale(-d * u, u); keep(x, s, team); x.restore(); }
    for (let k = .06; k < .5; k += .08) { const [a, b] = arc(k); x.beginPath(); x.arc(a, b, u * (.12 + k * .4), 0, 7); x.fillStyle = '#fff'; x.strokeStyle = ART.INK; x.lineWidth = Math.max(1.5, u * .1); x.stroke(); x.fill(); }
    const one = (t, a, b, r, team, look) => { x.save(); x.translate(a, b); x.scale(z, z); x.rotate(r); ART.piece(x, t, { team, look, mood: 'happy', time: 1 }); x.restore(); }; one('r', fx, fy, .35, 0, 1);
    ['p', 'K', 'x'].forEach((t, i) => one(t, w / 2 + (i - 1) * z * 1.12, gy - z * (i === 1 ? .38 : .3), 0, i === 2 ? 1 : 0, 1 - i));
  }
});

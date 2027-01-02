// Schermate di CovoHub: casa e sala del torneo. Le officine e le partite stanno nelle cartelle dei giochi.
const APP = (() => {
  let scr = 'home', editing = '', trying = '', seenKey = '', toastT = 0, at = '', all = false;
  const GAMES = GIOCHI.list, spare = () => { const d = mk('div'); d.append(eyes(3, 1, '', 34), mk('strong', 'Un bot')); return d; }, SURE = NET.SURE, noun = g => g.noun || 'costruzione', tint = g => g.tint || ['#ffb02e', '#2fe0d0', '#ff8fc8', '#b6ec5a'][GAMES.indexOf(g) % 4];
  const PAGES = ['home', 'lob', ...GAMES.flatMap(g => [g.root, g.editor])];
  const show = s => { scr = s; for (const i of PAGES) $(i).hidden = i !== s; const flat = s === 'home' || s === 'lob'; if (flat) scrollTo(0, 0); (flat ? document.body : $(s)).append($('toast')); const g = GAMES.find(g => g.editor === s); if (g) g.draw(); if (s === 'home') covers(); };
  const edit = id => { editing = id; show(GIOCHI[id].editor); };
  const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 2600); };
  function route() {
    const t = NET.t; if (!t) { if (NET.join_) lobby(); else home(); if (!editing) { const s = NET.join_ ? 'lob' : 'home'; if (scr !== s) show(s); } return; }
    if (NET.match && seenKey !== NET.match.key) { editing = ''; const r = NET.match.G.root; if (scr !== r) show(r); return; }
    if (NET.local) { if (t.ph === 'res' && !editing) { quit(); } return; }
    lobby(); if (!editing && scr !== 'lob') show('lob');
  }

  // ---- pezzi comuni
  const btn = (txt, f, cls) => { const b = mk('button', txt, cls); b.onclick = f; return b; }, col = (e, c) => { e.style.setProperty('--t', c); return e; }, tag = g => col(mk('span', g.name, 'h-tag'), tint(g));
  const paint = (e, g) => { const w = e.clientWidth, h = e.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !g.cover) return; e.width = w * d; e.height = h * d; const x = e.getContext('2d'); x.scale(d, d); g.cover(x, w, h); };
  const names = g => { const o = { 0: 'A sorpresa' }; g.sim.MAPS.forEach((m, i) => { o[i + 1] = m.name; }); return o; }, rules = g => { const o = {}; g.sim.RULES.forEach((r, i) => { o[i] = r.name; }); o[SURE] = 'A sorpresa'; return o; };
  const sel = (lab, o, v, f, cls) => { const l = mk('label', lab, cls), e = mk('select'); for (const k in o) { const q = mk('option', o[k]); q.value = k; e.append(q); } e.value = v; e.dataset.f = lab; e.onchange = () => f(e.value); l.append(e); return l; };
  // Ognuno, nel covo, è un paio di occhi: aperti se è collegato, chiusi se manca, felici se è pronto. I bot hanno l'antenna
  const SKIN = ['#ff9355', '#45d3b8', '#ff8fc8', '#93b7ff'];
  function eyes(i, bot, mood, z = 40) {
    const s = mk('span'), k = '#2a1430', w = `stroke="${k}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"`, two = f => f(15) + f(29);
    s.innerHTML = `<svg width="${z}" height="${z}" viewBox="0 0 44 46" aria-hidden="true">${bot ? `<path d="M22 9V4" ${w}/><circle cx="22" cy="4" r="2.5" fill="${k}"/><rect x="4" y="9" width="36" height="33" rx="9" fill="${SKIN[i]}" ${w}/>` : `<path d="M5 26C5 11 12 5 22 5s17 6 17 21c0 11-5 16-17 16S5 37 5 26z" fill="${mood === 'off' ? '#b9adc4' : SKIN[i]}" ${w}/>`}${mood === 'off' ? two(x => `<path d="M${x - 5} 25q5 4 10 0" fill="none" ${w}/>`) : mood === 'yes' ? two(x => `<path d="M${x - 5} 27q5-8 10 0" fill="none" ${w}/>`) : two(x => (bot ? `<rect x="${x - 6}" y="17" width="12" height="13" rx="3" fill="#fff"/>` : `<circle cx="${x}" cy="23" r="6.800" fill="#fff"/>`) + `<circle cx="${x + (x < 22 ? 1.8 : -1.8)}" cy="24" r="3.300" fill="${k}"/>`) + (bot ? `<path d="M15 36h14" ${w}/>` : `<path d="M18 34q4 3 8 0" fill="none" ${w}/>`)}</svg>`;
    return s.firstChild;
  }
  // Ridisegna un riquadro solo se cambia qualcosa che mostra: così un menu aperto non si chiude da solo
  const sigs = new Map(), part = (id, sig, f) => { const e = $(id), s = JSON.stringify(sig); if (sigs.get(id) === s) return; sigs.set(id, s); const a = document.activeElement, k = a && e.contains(a) && a.dataset.f; e.textContent = ''; e.hidden = f(e) === false; const b = k && [...e.querySelectorAll('[data-f]')].find(b => b.dataset.f === k); if (b) b.focus({ preventScroll: true }); };

  // ---- casa
  const many = g => g.sim.MAPS.length > 1; // con una mappa sola non c'è niente da scegliere
  const cards = GAMES.map(g => { // una carta per gioco: illustrazione, costruzione attiva, allenamento, officina
    const foes = {}; foes['1d'] = 'Un bot, duello'; for (let n = 2; n < Math.min(NET.MAX, g.max); n++) { if (g.modes.includes('m')) foes[n + 'm'] = n + ' bot, tutti contro tutti'; if (n === 3 && g.modes.includes('t')) foes[n + 't'] = '3 bot, due contro due'; }
    let foe = store.get('foe', {})[g.id]; if (!foes[foe]) foe = '1d'; const card = col(mk('section', undefined, 'panel h-game'), tint(g)), cov = mk('canvas', undefined, 'h-cov'), bd = mk('div', undefined, 'h-bd'), mine = mk('p'), opt = mk('details', undefined, 'h-opt'), sum = mk('summary'), say = mk('small'), box = mk('div', undefined, 'h-sel'), row = mk('div', undefined, 'row'); cov.setAttribute('aria-hidden', 'true');
    const tell = () => { const m = NET.pref(g, 'map'), r = NET.pref(g, 'rule'); say.textContent = foes[foe] + (g.levels ? ', ' + g.levels[g.level()].toLowerCase() : '') + (many(g) ? '. Mappa: ' + names(g)[m === SURE ? 0 : m].toLowerCase() : '') + '. Regola: ' + rules(g)[r].toLowerCase() + '.'; };
    const fill = () => { box.textContent = ''; const m = NET.pref(g, 'map'); box.append(sel('Avversari', foes, foe, v => { foe = v; store.set('foe', { ...store.get('foe', {}), [g.id]: v }); tell(); }, 'h-all'), ...g.levels ? [sel('Quanto sono bravi', g.levels, g.level(), v => { g.level(+v); tell(); }, 'h-all')] : [], ...many(g) ? [sel('Mappa', names(g), m === SURE ? 0 : m, v => { NET.opt(g.id, 'map', +v); tell(); })] : [], sel('Regola speciale', rules(g), NET.pref(g, 'rule'), v => { NET.opt(g.id, 'rule', +v); tell(); })); tell(); };
    const txt = mk('div'); txt.append(mk('b', 'Allenamento'), say); sum.append(txt); opt.append(sum, box); opt.id = 'opt-' + g.id; row.append(btn('Allenati', () => { NET.train(+foe[0], g.id, foe[1]); route(); }, 'h-play'), btn('Apri ' + (g.shop || 'l’officina'), () => edit(g.id))); row.children[0].id = 'play-' + g.id; row.children[1].id = 'ed-' + g.id;
    if (g.learn) { const b = btn('Impara in un minuto', () => { g.learn(); route(); }); b.id = 'learn-' + g.id; if (!store.get('les' + g.id.toUpperCase(), 0)) b.classList.add('go'); row.append(b); }
    bd.append(mk('p', g.info), mine, opt, row); card.append(cov, mk('h2', g.name), bd); $('cards').append(card); fill(); return { g, cov, mine, fill };
  });
  $('cards').dataset.n = GAMES.length; const covers = () => { for (const k of cards) { paint(k.cov, k.g); k.fill(); } };
  function help(title, items) { const d = mk('details', undefined, 'panel h-help'), s = mk('summary'), u = mk('ul'); s.append(mk('h2', title)); for (const i of items) u.append(mk('li', i)); d.append(s, u); $('help').append(d); }
  help('Come funziona la stanza', ['Uno crea la stanza e detta il codice, gli altri lo scrivono ed entrano: fino a quattro persone. I posti vuoti si possono riempire con i bot.', GAMES.length > 1 ? 'Chi ospita sceglie la scaletta: un gioco solo, tutti alternati, oppure a turno ognuno sceglie a cosa si gioca.' : 'Chi ospita sceglie come si gioca, su che mappa e quanto dura il torneo.', 'La classifica è una sola: 3 punti a chi vince, 1 a testa se si pareggia. Tutti contro tutti in tre vale 3, 1 e 0 punti; in quattro 3, 2, 1 e 0. In due contro due prendono 3 punti a testa i vincitori.',
    'In partita, con due dita ingrandisci la scena; “Vista intera” riporta alla vista normale. Nel turno degli altri puoi mandare una reazione col fumetto in basso a sinistra.', 'Se chi ospita se ne va, dopo una decina di secondi il comando passa a un altro e la partita continua. Chi torna rientra col codice da dove siete arrivati; intanto, al suo turno, gioca un bot.']);
  for (const g of GAMES) help('Come si gioca a ' + g.name, g.how || [g.info]);
  function home() {
    for (const k of cards) k.mine.textContent = k.g.state();
    const guest = !!P2P && P2P.client, late = guest && P2P.waited > 7000;
    $('net').textContent = NET.dead ? 'Questo browser non permette il gioco online. L’allenamento funziona comunque.' : NET.stale ? 'Tu e il tuo amico avete due versioni diverse della pagina. Aggiornatela tutti e due.' :
      guest ? (P2P.found ? 'Trovata! Entri appena il tuo amico crea la stanza.' : !P2P.wired && late ? 'Non riesco a collegarmi: controlla la connessione a Internet.' : late ? 'Non trovo la stanza ' + P2P.code + '. Controlla il codice e che il tuo amico abbia la pagina aperta davanti. Continuo a cercare…' : 'Cerco la stanza ' + P2P.code + '…') :
      P2P ? 'Crea la stanza e detta il codice agli amici, oppure scrivi quello che ti hanno dato.' : NET.on ? 'Collegato. Crea una stanza, oppure entra in quella di un amico quando compare qui.' : 'Collegamento alla stanza…';
    $('host').disabled = !P2P && !NET.on; $('byCode').hidden = !P2P; $('upd').hidden = !P2P || !NET.stale; $('resume').hidden = (!P2P && !NET.on) || guest || !NET.saved();
    if (guest && !NET.join_ && NET.rooms().length) { NET.join(NET.rooms()[0].id); return route(); } // col codice si entra da soli
    const list = NET.on && !P2P ? NET.rooms() : []; part('rooms', list.map(t => [t.id, t.pl[t.h].n]), e => { for (const t of list) e.append(btn('Entra nella stanza di ' + t.pl[t.h].n, () => { NET.join(t.id); route(); }, 'go')); return !!list.length; });
  }

  // ---- sala
  const FMT = { x: ['Duelli e gran finale'], d: ['Solo duelli'], m: ['Tutti contro tutti'], t: ['Due contro due'] }, LONG = { 0: 'Lampo', 1: 'Breve', 2: 'Media', 3: 'Lunga' }, aperti = new Set(); // aperti: impostazioni dei giochi lasciate aperte in sala
  const who = (t, m) => { const n = i => t.pl[i] ? t.pl[i].n : '?', p = m.p; return m.m === 't' ? n(p[0]) + ' e ' + n(p[2]) + ' contro ' + n(p[1]) + ' e ' + (p.length > 3 ? n(p[3]) : 'un bot') : m.m === 'd' ? p.map(n).join(' contro ') : p.map(n).join(', '); };
  const won = (t, i) => { const s = t.out[i]; if (!s) return ''; const w = GIOCHI.read(t.sch[i]).p.filter((_, k) => s[k] === '0').map(p => t.pl[p].n); return s.endsWith('=') || !w.length ? 'Pari' : (w.length > 1 ? 'Vincono ' : 'Vince ') + w.join(' e '); };
  const pick = (e, title, o, v, f, m, c) => { const s = mk('fieldset'), q = mk('div', undefined, 'h-pick'); q.style.setProperty('--m', m || '130px'); s.append(mk('legend', title)); for (const k in o) { const b = btn(o[k][0], () => f(k)); if (o[k][1]) b.append(mk('small', o[k][1])); b.setAttribute('aria-pressed', k === String(v)); b.dataset.f = title + k; if (c && c(k)) col(b, c(k)); q.append(b); } s.append(q); e.append(s); };
  const copy = () => { const c = P2P.code, p = navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject(); p.then(() => toast('Codice copiato'), () => toast('Detta il codice: ' + c)); };
  const order = t => t.pl.map((_, i) => i).sort((a, b) => t.sc[b] - t.sc[a] || t.w[b] - t.w[a]);
  const played = t => GAMES.filter(g => t.sch.some(s => s[0] === g.id || s[0] === '?')); // giochi di questo torneo

  // Prima dell'incontro: a cosa si gioca, contro chi, su che mappa, e le scelte che chiede il gioco
  function ready(e, t, me, now) {
    if (t.ph !== 'prep' || !now) return false; const nm = i => t.pl[i].n, plays = now.p.includes(me), locked = NET.ready === t.mk, head = mk('div', undefined, 'row');
    if (now.g === '?') {
      const own = t.gc === me; e.append(mk('h2', own ? 'Scegli tu: a cosa si gioca?' : t.gc >= 0 ? 'Sceglie ' + nm(t.gc) : 'Si sceglie il gioco'), mk('p', GIOCHI.mode[now.m] + ': ' + who(t, now) + '.' + (own ? '' : ' Se non risponde, chi ospita può andare avanti e decide il caso.')));
      if (own) { const q = mk('div', undefined, 'h-tiles'); for (const g of GAMES) { const b = col(btn(undefined, () => NET.choose(g.id)), tint(g)), c = mk('canvas'); b.append(c, mk('strong', g.name)); b.dataset.g = g.id; q.append(b); requestAnimationFrame(() => paint(c, g)); } e.append(q); } return;
    }
    const G = NET.G, maps = G.sim.MAPS, vs = mk('div', undefined, 'h-vs'), one = i => { const d = mk('div'); d.append(eyes(i, t.pl[i].b, NET.readyOf(i) ? 'yes' : NET.online(t.pl[i].id) ? '' : 'off', 34), mk('strong', nm(i))); return d; }, p = now.p;
    head.append(tag(G), mk('strong', GIOCHI.mode[now.m])); if (now.m === 't') vs.append(...[[0, 2], 0, [1, 3]].map(q => { if (!q) return mk('i', 'contro'); const d = mk('div', undefined, 'h-duo'); d.append(one(p[q[0]]), p.length > q[1] ? one(p[q[1]]) : spare()); return d; })); else p.forEach((i, k) => vs.append(...k && now.m === 'd' ? [mk('i', 'contro')] : [], one(i))); e.append(head, vs);
    const map = mk('p'), rule = G.sim.RULES[t.rl]; map.append(mk('strong', maps[t.mp].name + '. '), maps[t.mp].info || ''); e.append(map); if (t.rl) { const r = mk('p'); r.append(mk('strong', 'Regola: ' + rule.name + '. '), rule.info); e.append(r); }
    if (plays && t.ch >= 0) {
      const own = t.ch === me, row = mk('div', undefined, 'row'), v = NET.vt && NET.vt[0] === t.mk ? NET.vt : [t.mk, -1, -1]; e.append(mk('h3', own ? 'Scegli tu la mappa' : 'Sceglie ' + nm(t.ch) + ': tu puoi scartarne una'));
      maps.forEach((m, i) => { const no = t.no.indexOf(i), b = btn(m.name, () => own ? NET.vote(v[1] === i ? -1 : i, -1) : NET.vote(-1, v[2] === i ? -1 : i), no >= 0 ? 'no' : i === t.mp ? 'y' : ''); b.title = m.info || ''; b.disabled = locked || own && no >= 0; b.dataset.f = 'm' + i; row.append(b); }); e.append(row);
      const out = t.no.map((m, i) => m >= 0 ? nm(i) + ' ha scartato ' + maps[m].name : '').filter(Boolean); if (out.length) e.append(mk('p', out.join('. ') + '.'));
    }
    if (plays && G.before) G.before(e, t.rl, locked, () => { sigs.delete('prep'); lobby(); });
  }
  function result(e, t) { // com'è andato l'incontro appena finito
    if (t.ph !== 'res' || !NET.now()) return false; const m = NET.now(), s = t.out[t.i] || '', tie = s.endsWith('='), row = mk('div', undefined, 'h-vs'), head = mk('div', undefined, 'row'); head.append(tag(NET.G), mk('strong', GIOCHI.mode[m.m])); e.append(head, mk('h2', tie ? 'Pareggio!' : won(t, t.i) + '!'));
    m.p.map((i, k) => [i, +s[k] || 0]).sort((a, b) => a[1] - b[1]).forEach(([i, r]) => { const d = mk('div'), q = NET.points(r, m.p.length, m.m, tie); d.append(eyes(i, t.pl[i].b, r ? '' : 'yes', 34), mk('strong', t.pl[i].n + '  +' + q)); row.append(d); }); e.append(row);
  }
  function podium(e, t) {
    if (t.ph !== 'end') return false; const o = order(t), best = t.sc[o[0]], win = o.filter(i => t.sc[i] === best).map(i => t.pl[i].n), row = mk('div', undefined, 'h-pod'), pos = i => t.sc.filter(s => s > t.sc[i]).length;
    e.append(mk('h2', win.length > 1 ? 'Parità in testa: ' + win.join(' e ') : 'Vince ' + win[0] + '!')); for (const i of [1, 0, 2].map(k => o[k]).filter(i => i !== undefined)) { const d = mk('div'), k = pos(i), b = mk('b', k + 1); b.style.height = [104, 76, 52][k] + 'px'; b.style.setProperty('--c', ['#ffc62b', '#dfe4ee', '#e8a06a'][k]); d.append(eyes(i, t.pl[i].b, k ? '' : 'yes', 54), mk('strong', t.pl[i].n), mk('small', t.sc[i] + (t.sc[i] === 1 ? ' punto' : ' punti')), b); row.append(d); } e.append(row);
  }
  function seats(e, t, me, on) { // in sala prima del via: chi c'è e i posti liberi
    const g = mk('div', undefined, 'h-seats'); e.append(mk('h3', 'Nel covo')); t.pl.forEach((p, i) => { const d = mk('div', undefined, 'h-seat'); d.append(eyes(i, p.b, on[i] ? '' : 'off', 52), mk('strong', p.n), mk('small', i === me ? i === t.h ? 'tu, ospiti' : 'tu' : i === t.h ? 'ospita' : p.b ? 'bot' : on[i] ? 'collegato' : 'scollegato')); if (NET.host && p.b) { const x = btn(undefined, () => NET.kick(i), 'h-x'); x.append(mk('i', '✕')); x.setAttribute('aria-label', 'Togli ' + p.n); x.dataset.f = 'x' + i; d.append(x); } g.append(d); });
    for (let i = t.pl.length; i < NET.MAX; i++) { const d = mk('div', undefined, 'h-seat no'); d.append(mk('small', 'Posto libero')); if (NET.host && i === t.pl.length) { const b = btn('Aggiungi un bot', NET.addBot); b.dataset.f = 'bot'; d.append(b); } g.append(d); } e.append(g);
  }
  function table(e, t, me, on, rd, now) { // classifica unica: una colonna per gioco e il totale. Da quattro giochi in su le colonne non ci stanno: i punti di ogni gioco vanno in una riga sotto il nome
    const P = played(t), lot = P.length > 3, G = lot ? [] : P, T = mk('table', undefined, 'h-pts'), hr = mk('tr'), one = G.length < 2; e.append(mk('h3', 'Classifica')); hr.append(mk('th', 'Giocatore')); hr.children[0].style.width = one ? '50%' : G.length > 2 ? '34%' : '43%'; const cell = (v, small, cls) => { const d = mk('td', undefined, 'n ' + (cls || '')); d.append(mk('b', v)); if (small) d.append(mk('small', small)); return d; }, wins = n => n + (n === 1 ? ' vinta' : ' vinte');
    if (!one) for (const g of G) { const h = mk('th', undefined, 'n'), q = col(mk('span', g.name.split(' ')[0], 'h-tag'), tint(g)); q.title = g.name; h.append(q); hr.append(h); } hr.append(mk('th', 'Punti', 'n')); if (one) hr.append(mk('th', 'Vinte', 'n')); T.append(hr);
    for (const i of order(t)) { const r = mk('tr'), c = mk('td'), d = mk('div', undefined, 'h-pl'), q = mk('div'), s = !on[i] ? 'scollegato' : rd[i] ? 'pronto' : t.ph === 'prep' && now && now.g !== '?' && !now.p.includes(i) ? 'guarda' : i === me ? 'tu' : i === t.h ? 'ospita' : ''; q.append(mk('strong', t.pl[i].n)); if (s) q.append(mk('small', s)); d.append(eyes(i, t.pl[i].b, !on[i] ? 'off' : rd[i] ? 'yes' : '', 27), q); c.append(d); r.append(c);
      if (!one) for (const g of G) { const y = t.by[i] && t.by[i][g.id] || [0, 0]; r.append(cell(y[0], wins(y[1]))); } r.append(cell(t.sc[i], one ? '' : wins(t.w[i]), 'h-tot')); if (one) r.append(cell(t.w[i])); T.append(r); if (lot) { const r2 = mk('tr', undefined, 'h-per'), c2 = mk('td'), z = mk('div'); c2.colSpan = 3; for (const g of P) { const y = t.by[i] && t.by[i][g.id] || [0, 0], k = col(mk('span', g.name.split(' ')[g.name.startsWith('Covo') ? 1 : 0] + ' ' + y[0], 'h-tag'), tint(g)); k.title = g.name + ': ' + wins(y[1]); z.append(k); } c2.append(z); r2.append(c2); T.append(r2); } } e.append(T);
  }
  function settings(e, t) { // scaletta, modo, durata, e mappa e regola gioco per gioco. Chi non ospita legge e basta
    if (t.ph !== 'lobby') return false; const H = NET.host, L = NET.lineup(t), used = L[0] === '?' ? GAMES : L.map(i => GIOCHI[i]), f = NET.fmt(t), n = t.pl.length, long = {}, line = (a, b) => { const p = mk('p'); p.append(mk('strong', a + ': '), b); e.append(p); };
    for (const l in LONG) { const k = NET.plan({ ...t, legs: +l }).length; long[l] = [LONG[l], k ? k + (k === 1 ? ' incontro' : ' incontri') : '']; }
    const gf = { ...Object.fromEntries(GAMES.map(g => [g.id, ['Solo ' + g.name]])), '*': ['Misto', 'un gioco e poi l’altro'], '?': ['A turno', 'ognuno sceglie'] }, cur = L[0] === '?' ? '?' : L.length > 1 ? '*' : L[0]; e.append(mk('h3', 'Il torneo'));
    if (H) { if (GAMES.length > 1) pick(e, 'A cosa si gioca', gf, cur, v => NET.set('gf', v), '130px', k => GIOCHI[k] && GAMES.includes(GIOCHI[k]) && tint(GIOCHI[k])); if (n > 2) pick(e, 'Come', Object.fromEntries(NET.formats(t).map(k => [k, FMT[k]])), f, v => NET.set('fmt', v)); pick(e, 'Durata', long, t.legs, v => NET.set('legs', +v), '120px'); }
    else { line('A cosa si gioca', cur === '*' ? 'misto, un gioco e poi l’altro' : cur === '?' ? 'a turno ognuno sceglie il gioco' : 'solo ' + GIOCHI[cur].name); if (n > 2) line('Come', FMT[f][0].toLowerCase()); line('Durata', LONG[t.legs].toLowerCase() + (long[t.legs][1] ? ', ' + long[t.legs][1] : '')); }
    const three = f === 'd' ? [] : used.filter(g => g.max < n && (cur === '?' || NET.plan().some(s => s[0] === g.id && s[1] === 'm' && s.length < n + 2))), pair = f === 't' ? used.filter(g => !g.modes.includes('t')) : [], nl = l => l.map(g => g.name).join(' e ');
    if (three.length) e.append(mk('p', nl(three) + (cur === '?' ? ': in quattro diventa due duelli.' : ' si gioca al massimo in ' + (three[0].max === 3 ? 'tre' : 'due') + ': a turno uno riposa e guarda.'))); else if (pair.length) e.append(mk('p', nl(pair) + ' non ha il due contro due: lì si gioca tutti contro tutti.'));
    for (const g of used) { const o = t.set[g.id], corto = used.length > 2, s = col(mk(corto ? 'details' : 'div', undefined, 'h-set'), tint(g)), M = { ...names(g), [SURE]: 'A turno, con uno scarto' }, R = rules(g), info = g.sim.RULES[o.rule]; if (corto) { const q = mk('summary'), d = mk('div'); d.append(mk('strong', g.name), mk('small', (many(g) ? 'Mappa: ' + M[o.map].toLowerCase() + '. ' : '') + 'Regola: ' + R[o.rule].toLowerCase() + '.')); q.append(d); q.dataset.f = 'set' + g.id; s.append(q); s.open = aperti.has(g.id); s.ontoggle = () => s.open ? aperti.add(g.id) : aperti.delete(g.id); } else s.append(mk('strong', g.name)); if (H) { const q = mk('div', undefined, 'h-sel'), a = sel('Mappa', M, o.map, v => NET.opt(g.id, 'map', +v)), b = sel('Regola', R, o.rule, v => NET.opt(g.id, 'rule', +v)); a.lastChild.dataset.f += g.id; b.lastChild.dataset.f += g.id; if (many(g)) q.append(a); q.append(b); if (g.levels && t.pl.some(p => p.b)) q.append(sel('Bot', g.levels, g.level(), v => g.level(+v))); s.append(q); } else s.append(mk('p', (many(g) ? 'Mappa: ' + M[o.map].toLowerCase() + '. ' : '') + 'Regola speciale: ' + R[o.rule].toLowerCase() + '.'));
      if (info && info.info && o.rule) s.append(mk('small', info.info)); s.append(mk('small', g.state()), btn('Cambia ' + noun(g), () => edit(g.id))); e.append(s); }
  }
  function calendar(e, t) { // già in sala si vede come verrà
    const pre = t.ph === 'lobby', L = pre ? NET.plan() : t.sch, n = L.length, i0 = pre ? -1 : t.i, cut = !all && n > 9, a = cut ? Math.max(0, Math.min(n - 7, i0 - 1)) : 0, b = cut ? a + 7 : n, ol = mk('ol', undefined, 'sch h-cal'); e.append(mk('h3', n ? 'Calendario, ' + n + (n === 1 ? ' incontro' : ' incontri') : 'Calendario')); if (!n) return void e.append(mk('p', 'Nasce quando siete almeno in due.'));
    L.slice(a, b).forEach((s, k) => { const i = a + k, m = GIOCHI.read(s), G = GIOCHI[m.g], done = !pre && (i < i0 || i === i0 && t.ph !== 'prep' && t.ph !== 'h-play'), l = mk('li', undefined, done ? 'done' : i === i0 ? 'now' : ''), d = mk('div'), h = mk('div', undefined, 'h-t'); h.append(m.g === '?' ? col(mk('span', 'Da scegliere', 'h-tag'), '#fff') : tag(G), mk('span', GIOCHI.mode[m.m])); if (done && won(t, i)) h.append(mk('strong', won(t, i))); d.append(h, mk('div', who(t, m))); l.append(mk('b', i + 1), d); ol.append(l); }); e.append(ol);
    if (n > 9) { const q = btn(all ? 'Mostra meno' : 'Mostra tutti', () => { all = !all; lobby(); }); q.dataset.f = 'all'; e.append(q); }
  }
  function numbers(e, t) { // statistiche del torneo, gioco per gioco
    const s = t.st || [], on = GAMES.filter(g => s.some(q => q[g.id] && q[g.id].s)); if (!['res', 'end'].includes(t.ph) || !on.length) return false; e.append(mk('h3', t.ph === 'end' ? 'I numeri del torneo' : 'I numeri finora'));
    for (const g of on) { const ul = mk('ul', undefined, 'sch'); if (played(t).length > 1) e.append(tag(g)); g.numbers(s.map(q => q[g.id]), (a, i, b) => { const l = mk('li'); l.append(mk('strong', a + ': '), t.pl[i].n + ', ' + b); ul.append(l); }); e.append(ul); }
  }
  function lobby() {
    const t = NET.t, B = (id, txt, f, off) => { const b = $(id); b.hidden = !txt; if (txt) { b.textContent = txt; b.onclick = f; b.disabled = !!off; } }; $('lcode').hidden = !P2P || !!t && t.ph === 'lobby'; if (P2P) { $('lcode').textContent = P2P.code; $('lcode').onclick = copy; }
    if (!t) { $('lt').textContent = 'Entro nella stanza…'; $('ls').textContent = NET.lost ? 'Chi ospita non risponde. Puoi attendere o uscire.' : ''; for (const i of ['podium', 'prep', 'tab', 'hostset', 'stats', 'sch']) { $(i).hidden = true; sigs.delete(i); } for (const i of ['ready', 'force', 'lobEd']) B(i); return; }
    const me = NET.myIdx(), now = NET.now(), H = NET.host, m = now ? now.p : [], nm = i => t.pl[i].n, on = t.pl.map(p => p.b || NET.online(p.id)), rd = t.ph === 'prep' && now && now.g !== '?' ? t.pl.map((_, i) => m.includes(i) && !!NET.readyOf(i)) : [], plays = t.ph === 'prep' && m.includes(me), open = !!now && now.g === '?', mine = GAMES.map(g => g.sig());
    const step = t.ph + t.mk; if (at !== step) { at = step; all = false; if (scr === 'lob') scrollTo(0, 0); else if (editing && plays && (!open || t.gc === me)) toast(open ? 'Tocca a te scegliere il gioco: premi Salva' : 'Si gioca: premi Salva, poi Pronto'); }
    $('lt').textContent = t.ph === 'end' ? 'Fine torneo' : t.ph === 'lobby' ? 'Stanza di ' + nm(t.h) : 'Incontro ' + (t.i + 1) + ' di ' + t.sch.length;
    $('ls').textContent = NET.stale ? 'Un amico ha una versione diversa della pagina: aggiornatela tutti, poi rientrate col codice.' : NET.seeking ? 'Cerco gli altri: se qualcuno ha continuato la partita rientro da lui.' : NET.lost && !H ? t.ph === 'lobby' || t.ph === 'end' ? 'Chi ospita si è scollegato: attendo che torni.' : 'Chi ospita si è scollegato: tra pochi secondi il comando passa a un altro e si continua.' :
      t.ph === 'lobby' ? (me < 0 ? 'La stanza è al completo: puoi guardare.' : H ? (t.pl.length < 2 ? P2P ? 'Detta il codice agli amici: lo scrivono nella prima schermata e premono Entra. Tieni aperta questa pagina.' : 'Fai aprire questa pagina agli amici: vedranno il pulsante per entrare.' : 'Quando ci siete tutti, dai il via.') : 'Sei dentro. Si parte quando ' + nm(t.h) + ' dà il via.') :
      t.ph === 'prep' ? open ? t.gc === me ? '' : 'Aspettiamo la scelta di ' + (t.gc >= 0 ? nm(t.gc) : 'un giocatore') + '.' : plays ? rd[me] ? 'Sei pronto: aspettiamo gli altri.' : 'Puoi ancora cambiare ' + noun(NET.G) + ', poi premi Pronto.' : 'Questa volta riposi: guardi in diretta.' :
      t.ph === 'end' ? 'Il torneo è finito.' : t.ph === 'res' ? 'Incontro finito.' + (H ? '' : ' Il prossimo lo fa partire ' + nm(t.h) + '.') : 'Partita in corso.';
    part('podium', [t.ph === 'end' && [t.sc, t.pl]], e => podium(e, t));
    part('prep', [t.ph, t.ph === 'prep' && [t.mk, t.mp, t.rl, t.ch, t.gc, t.no, t.pl, NET.vt, NET.ready, rd, on, me, mine], t.ph === 'res' && [t.i, t.out]], e => t.ph === 'res' ? result(e, t) : ready(e, t, me, now));
    part('tab', [t.ph === 'lobby', t.pl, t.sc, t.by, t.h, on, rd, me, H, t.ph, t.i, t.sch], e => { if (t.ph === 'lobby') { if (P2P) { const l = mk('div', undefined, 'code'), q = mk('strong', P2P.code); q.id = 'bigcode'; l.append(mk('span', 'Codice della stanza'), q, btn('Copia', copy)); e.append(l); } seats(e, t, me, on); } else table(e, t, me, on, rd, now); });
    part('hostset', [t.ph === 'lobby' && [t.gf, t.fmt, t.legs, t.set, t.pl.length, H, mine]], e => settings(e, t));
    part('stats', [t.ph, t.st, t.pl], e => numbers(e, t)); part('sch', [t.ph, t.i, t.sch, t.out, t.pl, t.ph === 'lobby' && [t.gf, t.fmt, t.legs], all], e => calendar(e, t));
    const next = t.ph === 'res' && t.sch[t.i + 1], ed = t.ph === 'prep' && !open ? NET.G : next ? GIOCHI[next[0]] : t.ph === 'play' ? NET.G : null;
    if (t.ph === 'lobby' && H) B('ready', 'Dai il via', () => NET.start(), t.pl.length < 2); else if (plays && !open) B('ready', rd[me] ? 'Pronto, attendo…' : 'Pronto', () => NET.setReady(), rd[me]); else if (t.ph === 'res' && H) B('ready', next ? 'Prossimo incontro' : 'Vedi il podio', () => NET.next()); else if (t.ph === 'end' && H) B('ready', 'Rivincita', () => NET.again()); else B('ready');
    if (t.ph === 'prep' && H) B('force', open ? 'Decidi a caso e continua' : 'Parti senza attendere', () => NET.go()); else B('force'); if (ed && me >= 0) B('lobEd', 'Cambia ' + noun(ed), () => edit(ed.id)); else B('lobEd');
  }
  function quit() { NET.leave(); if (P2P) P2P.own(); seenKey = ''; editing = trying; trying = ''; if (editing) edit(editing); else show('home'); home(); }
  // Uscire durante un incontro è definitivo: il primo tocco chiede conferma
  let askT = 0; const askQuit = () => { if (performance.now() - askT < 2600) quit(); else { askT = performance.now(); toast('Tocca di nuovo Esci per abbandonare'); } };
  NET.changed = route; NET.note = toast;
  $('nick').value = store.get('nick', ''); $('nick').onchange = e => NET.name(e.target.value.trim());
  $('host').onclick = () => { NET.create(); route(); }; $('upd').onclick = () => P2P.refresh();
  $('join').onclick = () => { const v = $('code').value; if (!P2P.ok(v)) return toast('Il codice ha 5 caratteri, per esempio K7PQ4'); P2P.join(v); $('code').blur(); home(); }; $('code').onkeydown = e => { if (e.key === 'Enter') $('join').click(); };
  if (P2P && P2P.client) $('code').value = P2P.code; if (P2P) setInterval(() => { if (scr === 'home' && P2P.client) home(); }, 1000);
  // schermo acceso durante il torneo: se si spegne, chi ospita sparisce
  let lock = null; setInterval(() => { if (NET.t && !NET.local && !document.hidden && navigator.wakeLock && (!lock || lock.released)) navigator.wakeLock.request('screen').then(l => { lock = l; }, () => {}); else if (!NET.t && lock && !lock.released) lock.release(); }, 3000); $('resume').onclick = () => { NET.resume(); route(); };
  // Dalle officine: prova contro un bot e ritorno alla sala o alla casa
  function tryOut(id) { if (NET.t && !NET.local) return toast('Prima finisci il torneo'); const q = GIOCHI[id].check(); if (!q.ok) return toast(q.err); NET.train(1, id); trying = id; editing = ''; route(); }
  function edited() { editing = ''; NET.touch(); show(NET.t || NET.join_ ? 'lob' : 'home'); route(); }
  $('leave').onclick = () => !NET.t || NET.t.ph === 'lobby' || NET.t.ph === 'end' ? quit() : askQuit();
  const snd = () => { const m = SOUND.mute(), b = $('snd'); b.setAttribute('aria-label', 'Suoni'); b.setAttribute('aria-pressed', !m); b.title = m ? 'Suoni spenti' : 'Suoni accesi'; b.innerHTML = `<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#2a1430" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v8h5l7 6V4l-7 6z" fill="#ffc62b"/><path d="${m ? 'M19 10l7 8M26 10l-7 8' : 'M19 10q3 4 0 8M23 7q5.500 7 0 14'}"/></svg>`; }; $('snd').onclick = () => { SOUND.mute(!SOUND.mute()); snd(); }; snd();

  // ---- il covo: il nome con gli occhi che seguono chi guarda, e la parete dietro a tutto
  { const eye = () => { const i = mk('i', undefined, 'h-eye'); i.innerHTML = '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="#fff" stroke="#2a1430" stroke-width="8"/><g><circle cx="30" cy="30" r="12.500" fill="#2a1430"/><circle cx="34" cy="25" r="4" fill="#fff"/></g></svg>'; return i; }, l = $('logo'), E = [eye(), eye()]; l.append('C', E[0], 'v', E[1], 'Hub');
    const look = (x, y) => { for (const e of E) { const r = e.getBoundingClientRect(), a = x - r.left - r.width / 2, b = y - r.top - r.height / 2, d = Math.hypot(a, b) || 1, k = Math.min(9, d / 14); e.querySelector('g').setAttribute('transform', `translate(${a / d * k} ${b / d * k})`); } }; look(innerWidth / 2, 400); addEventListener('pointermove', e => { if (scr === 'home') look(e.clientX, e.clientY); }); addEventListener('pointerdown', e => { if (scr === 'home') look(e.clientX, e.clientY); }); }
  function den() { // parete di mattoni viola, luce calda dall'alto, qualche cuscino in fondo
    const c = $('bg'), w = c.width = innerWidth, h = c.height = innerHeight, x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6b45a8'); g.addColorStop(1, '#3a2266'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let r = 0, s = 7; r * 46 < h; r++) for (let q = -1; q * 104 < w; q++) { s = (s * 73 + 41) % 997; if (s % 5 > 1) continue; x.fillStyle = s % 2 ? 'rgba(255,255,255,.045)' : 'rgba(42,20,48,.12)'; x.beginPath(); x.roundRect(q * 104 + (r % 2) * 52 + 4, r * 46 + 4, 96, 38, 11); x.fill(); }
    const l = x.createRadialGradient(w / 2, -40, 20, w / 2, -40, Math.max(420, w * .6)); l.addColorStop(0, 'rgba(255,214,110,.42)'); l.addColorStop(1, 'rgba(255,214,110,0)'); x.fillStyle = l; x.fillRect(0, 0, w, h);
  }
  den(); let wide = innerWidth; addEventListener('resize', () => { den(); if (innerWidth !== wide) { wide = innerWidth; covers(); sigs.delete('prep'); if (scr === 'lob') lobby(); } });
  return { get editing() { return editing; }, show, toast, route, edit, edited, tryOut, quit: askQuit, learned(id) { quit(); toast('Ora prova una partita: comincia dai bot facili'); const b = $('learn-' + id); if (b) b.classList.remove('go'); }, finished(k) { seenKey = k; if (NET.local) quit(); else route(); } };
})();
for (const g of GIOCHI.list) if (g.boot) g.boot();
NET.boot(); APP.show('home'); APP.route();

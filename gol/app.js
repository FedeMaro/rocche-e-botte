// Turbo Gol: garage (macchina, secondo colore, cappello, scia, comandi) e ciò che la casa e la sala chiedono al gioco. Una scelta = quattro caratteri: macchina a-f, colore 0-7, cappello a-h, scia a-f
const GED = (() => {
  const ed = $('g-ed'), view = $('g-view'), pal = $('g-pal'), TAB = { auto: 'Macchina', colore: 'Colore', cappello: 'Cappello', scia: 'Scia', comandi: 'Comandi' }, QUALE = { auto: 0, colore: 1, cappello: 2, scia: 3 }, TINTE = ['Bianco', 'Nero', 'Giallo', 'Verde', 'Rosa', 'Viola', 'Azzurro', 'Rosso'], { min, max, exp } = Math;
  const nome = (t, x) => t === 'colore' ? TINTE[+x] : G3.NOMI[t][x];
  let cur = store.get('auto', GSIM.PRESETS[0].s); if (!GSIM.check(cur).ok) cur = GSIM.PRESETS[0].s; let tab = 'auto', giro = .7, corsa = .3, presa = null, anim = 0, last = 0, sig = '';
  const metti = (i, x) => { if (cur[i] === x) return; cur = cur.slice(0, i) + x + cur.slice(i + 1); store.set('auto', cur); SOUND.play(420, 760, .09, .1, 'square'); draw(); }, bot = (txt, su, f, cls = '') => { const b = mk('button', txt, cls + (su ? ' on' : '')); b.setAttribute('aria-pressed', !!su); b.onclick = f; return b; };
  const foto = s => { const d = min(2, devicePixelRatio || 1), e = G3.foto(s, 96 * d, 62 * d); if (!e) return null; const v = mk('canvas'); v.width = 96 * d; v.height = 62 * d; v.getContext('2d').drawImage(e, 0, 0, v.width, v.height); return v; };
  view.onpointerdown = e => { presa = { x: VIEW.pt(e).x, g: giro }; corsa = 0; try { view.setPointerCapture(e.pointerId); } catch {} }; view.onpointermove = e => { if (!presa) return; const g = presa.g + (VIEW.pt(e).x - presa.x) * .011; corsa = max(-6, min(6, (g - giro) * 22)); giro = g; }; view.onpointerup = view.onpointercancel = () => { presa = null; };
  function tick(now) { if (ed.hidden) { anim = 0; return; } anim = requestAnimationFrame(tick); const dt = min(.05, (now - last) / 1000); last = now; if (!presa) { giro += corsa * dt; corsa += ((CALM.matches ? 0 : .3) - corsa) * (1 - exp(-dt * 1.6)); } G3.size(VIEW.w, VIEW.h); G3.show(cur, giro, dt, { x: -.24, y: -.02 }); }

  function comandi() { // come si guida: vale subito, anche in partita
    const riga = (t, L, v, f) => { const r = mk('div', undefined, 'g-riga'); r.append(mk('b', t)); for (const [k, n] of L) r.append(bot(n, v === k, () => { f(k); SOUND.play(500, 700, .07, .08, 'square'); draw(); })); pal.append(r); }; riga('Guida', [['punto', 'Vai dove punto'], ['volante', 'Volante']], GCOM.guida, v => { GCOM.guida = v; });
    if (GCOM.TOCCO) { riga('Pulsanti', [[0, 'Piccoli'], [1, 'Medi'], [2, 'Grandi']], GCOM.misura, v => { GCOM.misura = v; }); riga('Levetta', [[0, 'A sinistra'], [1, 'A destra']], GCOM.manca, v => { GCOM.manca = v; }); } riga('Vista', [['palla', 'Sulla palla'], ['auto', 'In avanti']], GCOM.vista, v => { if (v !== GCOM.vista) GCOM.cambiaVista(); });
    pal.append(mk('p', GCOM.guida === 'punto' ? 'La macchina va dove punti: in su va ' + (GCOM.vista === 'palla' ? 'verso la palla.' : 'dritta.') : 'Di lato sterzi, in su il gas, in giù la retromarcia.')); if (!GCOM.TOCCO) pal.append(mk('p', 'Tastiera: W, A, S, D o frecce; Spazio o K salta, Maiusc o L turbo, Q o J derapa, C cambia vista. Gamepad: A salta, B turbo, X derapa, Y cambia vista.'));
  }
  function draw() {
    if (ed.hidden) return; G3.mount(ed); const N = $('g-nomi'); N.textContent = ''; N.append(mk('strong', nome('auto', cur[0])), mk('span', cur[2] === 'a' ? 'Senza cappello' : nome('cappello', cur[2])), mk('span', 'Scia: ' + nome('scia', cur[3]).toLowerCase()));
    const T = $('g-tab'); T.textContent = ''; for (const t in TAB) { const b = bot(TAB[t], t === tab, () => { tab = t; sig = ''; draw(); }); b.setAttribute('role', 'tab'); T.append(b); } const s = tab + '|' + (tab === 'comandi' ? [GCOM.guida, GCOM.misura, GCOM.manca, GCOM.vista] : cur); if (s === sig) return; const su = sig.startsWith(tab + '|') ? pal.scrollTop : 0; sig = s; pal.textContent = ''; pal.className = 'p-' + tab;
    const i = QUALE[tab]; if (tab === 'comandi') comandi(); else for (const x of { auto: 'abcdef', colore: '01234567', cappello: 'abcdefgh', scia: 'abcdef' }[tab]) { const b = bot('', cur[i] === x, () => metti(i, x)), n = mk('span', nome(tab, x)), f = tab === 'colore' ? mk('i') : foto(cur.slice(0, i) + x + cur.slice(i + 1)); if (tab === 'colore') f.style.setProperty('--c', G3.COL[+x]); if (f) b.append(f); b.append(n); pal.append(b); const l = b.clientWidth - 8; if (n.offsetWidth > l) n.style.fontSize = max(14, l / n.offsetWidth * parseFloat(getComputedStyle(n).fontSize)) + 'px'; } // i nomi lunghi si stringono
    if (tab === 'auto') pal.append(mk('p', 'La carrozzeria prende il colore della squadra. Le macchine vanno tutte uguali: scegli quella che ti piace.')); pal.scrollTop = su; avvia();
  }
  const avvia = () => { if (!anim) { last = performance.now(); anim = requestAnimationFrame(tick); } }; addEventListener('resize', () => { if (!ed.hidden) { sig = ''; draw(); } });
  $('g-try').onclick = () => APP.tryOut('g'); $('g-back').onclick = () => APP.edited();
  return { draw() { sig = ''; draw(); }, get cur() { return cur; }, nome, vai(t) { tab = t; sig = ''; } };
})();
Object.assign(GIOCHI.g, {
  root: 'g-game', editor: 'g-ed', noun: 'macchina', shop: 'il garage', tint: '#6fe06a', draw: () => GED.draw(), mine: () => GED.cur, learn: () => GGAME.learn(),
  info: 'Calcio con le macchine, in 3D e dal vivo: salti, turbo e tiri al volo per mandare un pallone gigante in porta.',
  levels: ['Facili', 'Medi', 'Difficili'], level(v) { if (v !== undefined) { GBOT.lv = v; store.set('lvG', v); } return GBOT.lv; },
  how: ['Due squadre, blu e arancio, tre minuti: vince chi segna di più. Se siete in tre, il quarto posto lo prende una macchina guidata dal computer. In parità si continua: il prossimo gol vince.',
    'Pollice sinistro: la levetta nasce dove appoggi il dito, e la macchina va dove punti. La telecamera guarda sempre la palla, quindi levetta in su vuol dire «verso la palla». Nel garage puoi passare al volante, ingrandire i pulsanti o metterli a sinistra.',
    'Pollice destro: Salto e Turbo sono vicini, e premendo a metà si usano insieme. Derapa fa girare stretto. Il tasto piccolo cambia vista: sulla palla o in avanti.',
    'Salto due volte di fila fa la capriola verso dove punta la levetta. Se la finisci contro la palla è il tiro più forte che ci sia.',
    'Il Turbo consuma benzina: la riprendi passando sui cristalli gialli. Quelli grandi fanno il pieno. In aria il turbo ti solleva: così si arriva ai palloni alti.',
    'La palla va dove guarda la macchina: prima di tirare, mettiti dietro in linea con la porta. Le pareti e gli angoli sono curvi: ci si può salire, e la palla torna in campo da sola.',
    'A tutta velocità contro un avversario lo fai esplodere: torna dopo tre secondi nella sua metà. Il compagno non esplode.',
    'Al computer: W, A, S, D o le frecce per muoversi, Spazio salta, Maiusc turbo, Q derapa, C cambia vista. Oppure J, K e L per derapata, salto e turbo. Va bene anche un gamepad.'],
  check: () => GSIM.check(GED.cur), sig: () => GED.cur, state: () => { const n = GED.nome('auto', GED.cur[0]), c = GED.cur[2]; return 'In campo: ' + n + (c === 'a' ? '' : ', con ' + GED.nome('cappello', c).toLowerCase()) + '.'; },
  before(e, regola, fermo, ridisegna) { // in sala, prima dell'incontro: squadra, compagno e, la prima volta, come si guida
    const t = NET.t, m = NET.now(), i = m ? m.p.indexOf(NET.myIdx()) : -1; if (i < 0) return false; const nm = k => t.pl[m.p[k]] ? ' a ' + t.pl[m.p[k]].n : ' al computer', p = mk('p'); p.append(mk('strong', 'Giochi con la squadra ' + (i % 2 ? 'arancio' : 'blu')), m.m === 't' ? ', insieme' + nm((i + 2) % 4) + '.' : '.'); e.append(p);
    if (store.get('sceltoG', 0) || fermo) return true; const r = mk('div', undefined, 'row'), b = (v, txt) => { const b = mk('button', txt, v === 'punto' ? 'y' : ''); b.onclick = () => { GCOM.guida = v; store.set('sceltoG', 1); ridisegna(); }; b.dataset.f = 'g' + v; return b; }; r.append(b('punto', 'Vai dove punto'), b('volante', 'Volante')); e.append(mk('h3', 'Come vuoi guidare?'), mk('p', 'Con «Vai dove punto» la levetta è una freccia: consigliato. Con «Volante» sterzi e dai gas. Si cambia quando vuoi nel garage.'), r); return true;
  },
  numbers(n, li) { // g gol, a assist, t tocchi, p parate, b macchine fatte esplodere, v tiro più forte in km/h
    const top = f => n.map((_, i) => i).sort((a, b) => f(n[b]) - f(n[a]))[0]; let i = top(q => q.g); if (n[i].g) li('Capocannoniere', i, n[i].g === 1 ? 'un gol' : n[i].g + ' gol'); i = top(q => q.a); if (n[i].a) li('Assist', i, n[i].a === 1 ? 'un passaggio vincente' : n[i].a + ' passaggi vincenti');
    i = top(q => q.p); if (n[i].p) li('Miglior portiere', i, n[i].p === 1 ? 'una parata' : n[i].p + ' parate'); i = top(q => q.v); if (n[i].v) li('Tiro più forte', i, Math.round(n[i].v) + ' km/h'); i = top(q => q.b); if (n[i].b) li('Demolitore', i, n[i].b === 1 ? 'una macchina fatta esplodere' : n[i].b + ' macchine fatte esplodere');
  },
  cover: (x, w, h) => G3.cover(x, w, h)
});

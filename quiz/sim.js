// Motore di Covo Quiz: 30 tick al secondo, solo interi e dati semplici, così ogni telefono calcola la stessa partita (vedi CONTRATTO.md).
// Le domande stanno in domande.js (QDOM.list): nello stato ci va solo il loro numero, tranne quelle private che viaggiano con chi gioca.
const QSIM_SRC = () => {
  const TPS = 30, GRAZIA = 60, AVANTI = 50; // GRAZIA: una risposta data in tempo vale anche se arriva due secondi dopo. AVANTI: da quando si può saltare il resto della risposta
  // TACCHE per avere un personaggio; PRIMO = tacche in più a chi è più svelto; SPINTA = di quanti personaggi deve essere indietro l'ultimo per prenderle anche lui; GIRI = tetto
  const TACCHE = 2, PRIMO = 1, SPINTA = 2, GIRI = 22;
  const SFIDA = { dal: 4, ogni: 3, su: 3, duello: 2, domande: 3 }, CASA = { dal: 3, ogni: 4 }; // da che giro, ogni quanti giri almeno, una volta su quanti (in due più spesso, se no la partita è corta)
  const T = { via: 105, ruota: 90, dom: 360, lampo: 210, duello: 240, duelloLampo: 180, esito: 165, esitoDuello: 105, scelta: 300, punta: 210, fineSfida: 135, colpo: 60 };
  const CAT = [
    { name: 'Storia', chi: 'Tarta', col: '#ffc23c', dice: 'Io c’ero!' },
    { name: 'Geografia', chi: 'Gino', col: '#45b0ff', dice: 'Ci sono passato sopra.' },
    { name: 'Scienza e natura', chi: 'Ugo', col: '#5fd068', dice: 'Facciamo una prova?' },
    { name: 'Arte e libri', chi: 'Briciola', col: '#b08bff', dice: 'L’ho letto, anzi mangiato.' },
    { name: 'Cinema, TV e musica', chi: 'Diva', col: '#ff82c3', dice: 'Niente autografi.' },
    { name: 'Sport e giochi', chi: 'Scatto', col: '#ff8350', dice: 'Pronti, via!' }
  ], SF = 6, DC = 7; // le altre due caselle della ruota: Sfida e Domanda di casa
  const AIUTI = [
    { name: '50 e 50', info: 'Toglie due risposte sbagliate.' }, { name: 'Doppia', info: 'Se sbagli puoi riprovare.' },
    { name: 'Inchiostro', info: 'Macchia lo schermo di un altro.' }, { name: 'Fretta', info: 'Dimezza il tempo di un altro.' }
  ];
  const MAPS = [{ name: 'Lo studio', info: '' }];
  const RULES = [
    { name: 'Nessuna', info: '' }, { name: 'Facile', info: 'Solo domande alla portata di tutti.' }, { name: 'Difficile', info: 'Niente domande facili.' },
    { name: 'Di corsa', info: 'Sette secondi per rispondere.' }, { name: 'Solo Italia', info: 'Tutte le domande parlano dell’Italia.' }, { name: 'Senza aiuti', info: 'Ognuno con la propria testa.' }
  ];
  const AV = 'abcdefghijkl', B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const PRESETS = [...AV].map((c, i) => ({ name: c, s: c + (1 + i % 4) + '.' }));
  // La scelta di un giocatore: faccia a-l, aiuto doppio 1-4, domande segnalate (due caratteri l'una), punto, mappa di bit delle domande viste di recente (sei per carattere)
  const check = s => typeof s === 'string' && s.length <= 240 && /^[a-l][1-4](?:[\w-]{2}){0,20}\.[\w-]*$/.test(s) ? { ok: true, err: '' } : { ok: false, err: 'Scelta non valida' };
  const scrivi = (av, aiuto, viste, segnate) => { // viste e segnate: numeri di domanda
    const b = []; for (const id of viste) { const k = id / 6 | 0; if (k < 190) { while (b.length <= k) b.push(0); b[k] |= 1 << id % 6; } }
    return av + aiuto + segnate.slice(-20).map(id => B64[id >> 6 & 63] + B64[id & 63]).join('') + '.' + b.map(v => B64[v]).join('');
  };
  const leggi = s => { const p = s.indexOf('.'), no = []; for (let i = 2; i + 1 < p; i += 2) no.push(B64.indexOf(s[i]) * 64 + B64.indexOf(s[i + 1])); return { av: s[0], aiuto: +s[1] - 1, no, v: p + 1 }; };
  const vista = (s, p, id) => { const k = B64.indexOf(s[p + (id / 6 | 0)] || 'A'); return k > 0 && k >> id % 6 & 1; };
  // Domande private: arrivano da fuori, quindi si controlla tutto. Una persona manda almeno '[]', i bot niente
  const pulita = (s, n) => { if (typeof s !== 'string') return ''; s = s.slice(0, 900).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g, ' ').replace(/ +/g, ' ').replace(/^ | $/g, '').slice(0, n); const c = s.charCodeAt(s.length - 1); return c >= 0xd800 && c < 0xdc00 ? s.slice(0, -1) : s; };
  function casa(ex) { // → [{ p, q, a: [giusta, tre sbagliate] }]
    const out = []; for (let p = 0; p < 4; p++) {
      let l = [], n = 0; try { l = JSON.parse(ex && ex[p] || '[]'); } catch {} if (!Array.isArray(l)) continue;
      for (const d of l.slice(0, 3)) { if (!Array.isArray(d) || n > 1) continue; const q = pulita(d[0], 110), a = [1, 2, 3, 4].map(i => pulita(d[i], 30)); if (q.length < 3 || a.some((x, i) => !x || a.indexOf(x) !== i)) continue; out.push({ p, q, a }); n++; }
    } return out;
  }

  const rnd = (S, n) => { S.rs = (Math.imul(S.rs, 48271) >>> 0) % 2147483647 || 1; let x = S.rs ^ S.rs >>> 13; x = Math.imul(x, 0x5bd1e995) >>> 0; x ^= x >>> 15; return (x >>> 0) % n; };
  const mix = (S, l) => { for (let i = l.length - 1; i > 0; i--) { const k = rnd(S, i + 1), t = l[i]; l[i] = l[k]; l[k] = t; } return l; };
  const ev = (S, e) => { S.ev.push(e); };
  const posti = S => S.gio.map((_, p) => p);
  const presi = g => g.pg.reduce((n, v) => n + (v >= TACCHE ? 1 : 0), 0), somma = g => g.pg.reduce((a, b) => a + b, 0);
  const meglio = (S, a, b) => { const x = S.gio[a], y = S.gio[b]; return presi(y) - presi(x) || somma(y) - somma(x) || y.pt - x.pt || x.tt - y.tt; }; // chi sta davanti: personaggi, tacche, punti, tempo
  const ordine = S => posti(S).sort((a, b) => meglio(S, a, b) || a - b);

  function create(su, seed, map, rule, mode, ex) {
    const n = su.length, rs = seed >>> 0 || 1, S = {
      tick: 0, W: 10, rs, rs0: rs, n, map: 0, rule: rule | 0, mode, su: su.slice(), fase: 'via', fino: T.via, giro: 0, cat: -1, prima: -1, turn: { p: -1, all: [], ph: 'intro', n: 0, t: T.via },
      gio: su.map((s, p) => { const k = leggi(s), a = [1, 1, 1, 1]; a[k.aiuto]++; return { av: k.av, um: ex && ex[p] ? 1 : 0, pg: [0, 0, 0, 0, 0, 0], pt: 0, tt: 0, ai: rule === 5 ? [0, 0, 0, 0] : a }; }),
      dom: null, usate: [], casa: [], sf: null, ultS: 0, ultC: 0, gu: [], av: [], over: 0, ranks: su.map(() => 0), tie: false, ev: [],
      st: su.map(() => ({ s: 0, g: 0, v: 0, t: 0, m: 0, r: 0, k: 0, x: 0, f: 0 })) // domande, giuste, volte primo, tempo delle giuste, la più svelta, rubati, conquistati, scommesse vinte, sbagli altrui sulla propria domanda
    };
    S.casa = mix(S, casa(ex).filter(d => d.p < n)); return S;
  }

  // ---- domande
  const facili = [1, 1, 1, 2, 2], misto = [1, 1, 2, 2, 3], duri = [2, 2, 3];
  function pesca(S, c, corta) { // prima quelle che nessuno ha visto, poi le meno viste; le segnalate solo se non c'è altro
    const k = S.su.map(leggi), voglio = S.rule === 1 ? (rnd(S, 6) ? 1 : 2) : S.rule === 2 ? duri[rnd(S, 3)] : corta || S.giro < 4 ? facili[rnd(S, 5)] : misto[rnd(S, 5)]; let best = 1e9, l = [];
    for (const d of QDOM.list) {
      if (d.c !== c || S.rule === 4 && !d.it || S.usate.includes(d.id)) continue; let v = Math.abs(d.d - voglio) * 2; if (S.rule === 1 && d.d > 2 || S.rule === 2 && d.d < 2) v += 40; if (corta && d.q.length > 75) v++;
      for (let p = 0; p < S.n; p++) { if (vista(S.su[p], k[p].v, d.id)) v += 6; if (k[p].no.includes(d.id)) v += 500; } if (v < best) { best = v; l = []; } if (v === best) l.push(d);
    }
    return l.length ? l[rnd(S, l.length)] : null;
  }
  function chiedi(S, chi, d, autore, tempo) { // d = domanda (pubblica o privata), chi = posti che rispondono
    const o = mix(S, [0, 1, 2, 3]), zeri = v => S.gio.map(() => v);
    S.dom = { id: d.id || 0, c: S.sf ? S.sf.c : S.cat, o, ok: o.indexOf(0), by: autore, t0: S.tick, T: tempo, dl: zeri(S.tick + tempo), via: zeri(0), dop: zeri(0), pr: zeri(-1), ink: zeri(0), fre: zeri(0), ris: zeri(-1), rt: zeri(0), pri: [] };
    if (d.id) S.usate.push(d.id); else { S.dom.q = d.q; S.dom.a = d.a; } fase(S, 'domanda', tempo + GRAZIA, chi.slice()); ev(S, { e: 'dom' });
  }
  const testo = D => { const d = D.id ? QDOM.by[D.id] : D; return d ? { q: d.q, a: D.o.map(i => d.a[i]) } : { q: '', a: ['', '', '', ''] }; }; // testo e risposte di una domanda, nell'ordine in cui si vedono

  function fase(S, f, t, all) { S.fase = f; S.fino = S.tick + t; S.turn.ph = all ? 'play' : f; S.turn.all = all || []; if (all) S.turn.n++; S.turn.t = t; }
  const manca = (S, p) => { const g = S.gio[p]; let m = -1; for (let c = 0; c < 6; c++) if (g.pg[c] < TACCHE && (m < 0 || g.pg[c] > g.pg[m])) m = c; return m; }; // il personaggio a cui manca meno
  function tacca(S, p, c, n) { // n tacche; c < 0 = vanno dove manca meno. S.gu = [posto, categoria, tacche, conquistato?]
    const g = S.gio[p]; for (; n > 0; n--) { const k = c < 0 ? manca(S, p) : c; if (k < 0 || g.pg[k] >= TACCHE) return; g.pg[k]++; let q = S.gu.find(q => q[0] === p && q[1] === k); if (q) q[2]++; else S.gu.push(q = [p, k, 1, 0]); if (g.pg[k] === TACCHE) { q[3] = 1; S.st[p].k++; ev(S, { e: 'preso', p, c: k }); } }
  }

  // ---- la ruota: preferisce le categorie che servono ancora a qualcuno. Ogni tanto una Sfida o una domanda scritta da uno di noi
  const bottino = (S, a) => { const l = []; for (const b of posti(S)) if (b !== a) for (let c = 0; c < 6; c++) if (S.gio[b].pg[c] >= TACCHE && S.gio[a].pg[c] < TACCHE) l.push([b, c]); return l; };
  const ultimo = S => { const o = ordine(S); return o[o.length - 1]; };
  function gira(S) {
    S.giro++; S.sf = null; S.dom = null; S.gu = []; S.av = []; let c = -1; const u = ultimo(S), primo = ordine(S)[0];
    if (S.giro >= SFIDA.dal && S.giro - S.ultS >= SFIDA.ogni && presi(S.gio[primo]) > presi(S.gio[u]) && bottino(S, u).length && !rnd(S, Math.max(1, (S.n > 2 ? SFIDA.su : SFIDA.duello) - (S.giro - S.ultS - SFIDA.ogni)))) { c = SF; S.ultS = S.giro; }
    else if (S.casa.length && S.giro >= CASA.dal && S.giro - S.ultC >= CASA.ogni) { c = DC; S.ultC = S.giro; }
    else { const w = CAT.map((_, k) => { const n = S.gio.reduce((n, g) => n + (g.pg[k] < TACCHE ? 1 : 0), 0); return k === S.prima ? 0 : n * n * 2 + (S.gio[u].pg[k] < TACCHE ? 1 : 0); }); let t = w.reduce((a, b) => a + b, 0); if (!t) { w.fill(1); t = 6; } t = rnd(S, t); for (c = 0; t >= w[c]; c++) t -= w[c]; S.prima = c; }
    S.cat = c; fase(S, 'ruota', T.ruota); ev(S, { e: 'ruota', c });
  }
  function dopoRuota(S) {
    const tempo = S.rule === 3 ? T.lampo : T.dom; if (S.cat === SF) { const a = ultimo(S); S.sf = { a, b: -1, c: -1, k: 0, pa: 0, pb: 0, bet: S.gio.map(() => -1), v: -1 }; return fase(S, 'scelta', T.scelta, [a]); }
    if (S.cat === DC) { const d = S.casa.pop(); return chiedi(S, posti(S).filter(p => p !== d.p), d, d.p, tempo); }
    const d = pesca(S, S.cat, 0); if (d) chiedi(S, posti(S), d, -1, tempo); else if (S.giro < GIRI) gira(S); else fine(S);
  }

  // ---- com'è andata una domanda
  function giudica(S) {
    const D = S.dom, chi = posti(S).filter(p => D.ris[p] >= 0), ok = chi.filter(p => D.ris[p] === D.ok), t = Math.min(...ok.map(p => D.rt[p])), primi = ok.filter(p => D.rt[p] === t); S.gu = []; S.av = []; D.pri = primi;
    for (const p of chi) { const s = S.st[p], g = S.gio[p]; s.s++; if (D.ris[p] !== D.ok) continue; s.g++; s.t += D.rt[p]; s.m = s.m ? Math.min(s.m, D.rt[p]) : D.rt[p]; g.tt += D.rt[p]; g.pt += 10 + Math.floor(Math.max(0, D.T - D.rt[p]) * 10 / D.T); if (primi.includes(p)) s.v++; }
    if (S.sf) { const s = S.sf; s.k++; if (D.ris[s.a] === D.ok) s.pa++; if (D.ris[s.b] === D.ok) s.pb++; fase(S, 'esito', T.esitoDuello); return ev(S, { e: 'esito' }); }
    const u = ultimo(S), dietro = presi(S.gio[ordine(S)[0]]) - presi(S.gio[u]); for (const p of ok) tacca(S, p, D.c === DC ? -1 : D.c, 1 + (D.by < 0 && (primi.includes(p) || p === u && dietro >= SPINTA) ? PRIMO : 0));
    if (D.by >= 0) { const no = S.n - 1 - ok.length; S.st[D.by].f += no; if (no) S.gio[D.by].pt += 5; if (no && (ok.length || S.n < 3)) tacca(S, D.by, -1, 1); } // chi l'ha scritta prende una tacca se qualcuno sbaglia, ma non se sbagliano tutti: conviene farla giusta
    fase(S, 'esito', T.esito); ev(S, { e: 'esito' });
  }
  const pieno = S => S.gio.some(g => presi(g) >= 6);
  function avanti(S) { // finita la risposta: altra domanda della sfida, esito della sfida, fine o nuovo giro
    const s = S.sf; if (s && S.fase === 'esito') {
      const restano = SFIDA.domande - s.k; if (restano > 0 && Math.abs(s.pa - s.pb) <= restano && duello(S)) return;
      S.gu = []; S.av = []; const vince = s.pa > 0 && s.pa >= s.pb; s.v = vince ? 1 : 0; // a pari vince chi sfida: è chi deve rimontare
      if (vince) { S.gio[s.b].pg[s.c] = 0; S.gio[s.a].pg[s.c] = TACCHE; S.gio[s.a].pt += 20; S.st[s.a].r++; S.st[s.a].k++; ev(S, { e: 'rubato', p: s.a, q: s.b, c: s.c }); } else { S.gio[s.b].pt += 20; ev(S, { e: 'difeso', p: s.b, q: s.a, c: s.c }); }
      s.bet.forEach((v, p) => { if (v === (vince ? 0 : 1)) { S.st[p].x++; tacca(S, p, -1, 1); S.gio[p].pt += 5; } }); return fase(S, 'fineSfida', T.fineSfida);
    }
    if (pieno(S) || S.giro >= GIRI) return fine(S); gira(S);
  }
  function duello(S) { const s = S.sf, d = pesca(S, s.c, 1); if (d) chiedi(S, [s.a, s.b], d, -1, S.rule === 3 ? T.duelloLampo : T.duello); return !!d; }
  function fine(S) {
    const o = ordine(S); o.forEach((p, i) => { S.ranks[p] = i; }); if (!meglio(S, o[0], o[1])) { S.tie = true; for (const p of o) if (!meglio(S, o[0], p)) S.ranks[p] = 0; }
    S.over = S.tick; fase(S, 'fine', 0); S.sf = null; S.dom = null; ev(S, { e: 'over' });
  }
  const scegli = (S, b, c) => { S.sf.b = b; S.sf.c = c; const altri = posti(S).filter(p => p !== S.sf.a && p !== b); ev(S, { e: 'sfida', p: S.sf.a, q: b, c }); fase(S, 'punta', altri.length ? T.punta : T.colpo + 15, altri.length ? altri : 0); };

  // ---- comandi: 1 risposta (a = 0-3, 4 = tempo scaduto; b = tick di chi risponde), 2 aiuto (a = quale, b = a chi), 3 chi sfido (a = posto, b = categoria), 4 scommessa (0 chi sfida, 1 chi difende), 5 andiamo avanti
  function comando(S, p, u, a, b) {
    if (S.over || !S.gio[p]) return; const tu = S.turn.all.includes(p), D = S.dom, tolto = () => { S.turn.all = S.turn.all.filter(q => q !== p); };
    if (u === 1 && S.fase === 'domanda' && tu) {
      const t = Math.max(S.tick - GRAZIA, Math.min(S.tick, b)); if (t < D.t0) return; // vale il momento visto da chi risponde
      if (a === 4 || t > D.dl[p]) { if (t >= D.dl[p]) { D.ris[p] = 4; D.rt[p] = D.T; tolto(); ev(S, { e: 'scaduto', p }); } return; }
      if (a < 0 || a > 3 || D.via[p] >> a & 1 || D.pr[p] === a) return;
      if (D.dop[p] === 1 && a !== D.ok) { D.dop[p] = 2; D.pr[p] = a; ev(S, { e: 'riprova', p }); return; }
      D.ris[p] = a; D.rt[p] = Math.max(1, t - D.t0); tolto(); ev(S, { e: 'risp', p });
    } else if (u === 2 && S.fase === 'domanda' && a >= 0 && a < 4 && S.gio[p].ai[a] > 0) {
      if (a < 2) { if (!tu || S.tick > D.dl[p] + GRAZIA || (a ? D.dop : D.via)[p]) return; if (a) D.dop[p] = 1; else { const l = mix(S, [0, 1, 2, 3].filter(i => i !== D.ok && i !== D.pr[p])); D.via[p] = 1 << l[0] | 1 << l[1]; } }
      else { if (b === p || !S.turn.all.includes(b) || S.tick >= D.dl[b] || (a === 2 ? D.ink : D.fre)[b]) return; if (a === 2) D.ink[b] = S.tick; else { D.fre[b] = S.tick; D.dl[b] = Math.min(D.dl[b], S.tick + Math.max(60, D.dl[b] - S.tick >> 1)); } }
      S.gio[p].ai[a]--; ev(S, { e: 'aiuto', p, k: a, v: a < 2 ? p : b });
    } else if (u === 3 && S.fase === 'scelta' && tu) { if (bottino(S, p).some(q => q[0] === a && q[1] === b)) scegli(S, a, b); }
    else if (u === 4 && S.fase === 'punta' && tu && (a === 0 || a === 1)) { S.sf.bet[p] = a; tolto(); ev(S, { e: 'punta', p }); }
    else if (u === 5 && (S.fase === 'esito' || S.fase === 'fineSfida') && !S.av.includes(p)) { S.av.push(p); S.av.sort(); }
  }
  function step(S, cmd) {
    for (const c of cmd) comando(S, c[1], c[2], c[3], c[4]); S.tick++; if (S.over) return; const f = S.fase; S.turn.t = Math.max(0, S.fino - S.tick);
    if (f === 'domanda') { const D = S.dom; S.turn.t = Math.max(0, D.t0 + D.T - S.tick); let tardi = 0; for (const p of S.turn.all) tardi = Math.max(tardi, D.dl[p]); if (!S.turn.all.length || S.tick > tardi + GRAZIA) { for (const p of S.turn.all) { D.ris[p] = 4; D.rt[p] = D.T; } giudica(S); } return; }
    if (f === 'punta' && S.turn.ph === 'play' && !S.turn.all.length) S.fino = Math.min(S.fino, S.tick + T.colpo); // tutti hanno scommesso: si parte tra poco
    if ((f === 'esito' || f === 'fineSfida') && S.av.length && S.fino - S.tick < (f === 'fineSfida' ? T.fineSfida : S.sf ? T.esitoDuello : T.esito) - AVANTI && S.gio.every((g, p) => !g.um || S.av.includes(p))) S.fino = S.tick; // tutti quelli in carne e ossa vogliono andare avanti
    if (S.tick < S.fino) return;
    if (f === 'via') gira(S); else if (f === 'ruota') dopoRuota(S); else if (f === 'punta') { if (!duello(S)) { S.sf = null; gira(S); } } else if (f !== 'scelta') avanti(S);
    else { const l = bottino(S, S.sf.a), o = ordine(S), mio = S.gio[S.sf.a].pg, q = l.sort((x, y) => o.indexOf(x[0]) - o.indexOf(y[0]) || mio[x[1]] - mio[y[1]] || x[1] - y[1])[0]; scegli(S, q[0], q[1]); } // non ha scelto: si sfida chi è primo
  }
  return { TPS, TACCHE, GIRI, T, GRAZIA, AVANTI, CAT, SF, DC, AIUTI, MAPS, RULES, PRESETS, AV, check, scrivi, leggi, casa, pulita, create, step, testo, presi, somma, ordine, bottino, ultimo, SFIDA };
};
const QSIM = QSIM_SRC(); QSIM.VER = (s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return 'q' + h.toString(36); })(QSIM_SRC.toString() + JSON.stringify(QDOM.list));

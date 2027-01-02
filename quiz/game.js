// Covo Quiz: la partita. Quello che si vede si ricava sempre dallo stato (M.S), così chi rientra a metà trova subito la scena giusta; gli eventi servono solo a suoni e avvisi.
const QGAME = (() => {
  const root = $('q-game'), scena = $('q-scena'), gio = $('q-gio'), says = $('q-dico'), cor = $('q-cor'), { CAT, SF, DC, AIUTI, TACCHE, T, TPS } = QSIM, { min, max, floor, ceil, PI } = Math, suono = SOUND.play;
  const SCOPRI = 20, GUADAGNI = 46; // tick dell'esito: prima chi ha risposto cosa, poi la giusta, poi chi ci guadagna
  const LETTERE = 'ABCD', DENTRO = { ruota: 'r', scelta: 's', punta: 'p', domanda: 'd', esito: 'd', fineSfida: 'f' };
  let M = null, key = '', cosa = '', U = null, carte = [], mia = -1, mandati = {}, finita = 0, passo = -1, prima = false, detto = {};
  const nome = p => NET.t.pl[M.pl[p]].n, div = (cls, txt) => mk('div', txt, cls), col = (e, c) => { e.style.setProperty('--c', c); return e; }, colore = c => c < 6 ? CAT[c].col : c === SF ? '#ff6b5c' : '#9ad7c8', io = p => p === M.me;
  const testa = (p, m, cls) => QART.testa(p, M.S.gio[p].av, m, cls), put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, metti = (e, k, f) => { if (e.k !== k) { e.k = k; e.textContent = ''; e.append(...[f()].flat()); } }, tacche = n => n === 1 ? 'una tacca' : n + ' tacche';
  const eta = S => { const d = { esito: S.sf ? T.esitoDuello : T.esito, punta: T.punta }[S.fase] || T[S.fase] || 0; return S.tick - (S.fino - d) + M.frac; }; // da quanti tick dura questa fase

  // ---- il testo si stringe finché ci sta, mai sotto la misura minima
  const adatta = (e, a, b) => { let z = a; e.style.fontSize = z + 'px'; while (z > b && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) e.style.fontSize = --z + 'px'; };
  const unaRiga = (e, a, b) => { e.style.whiteSpace = 'nowrap'; adatta(e, a, b); if (e.scrollWidth > e.clientWidth + 1) { e.style.whiteSpace = ''; e.classList.add('lungo'); } }; // i nomi lunghi si stringono; solo se non basta vanno a capo

  // ---- in alto: chi gioca, i personaggi presi, chi ha già risposto
  function faiCarte() {
    gio.textContent = ''; gio.dataset.n = M.pl.length; carte = M.pl.map((_, p) => {
      const e = div('q-carta' + (io(p) ? ' io' : '')), viso = mk('span', undefined, 'q-viso'), ok = mk('i', undefined, 'q-ok'), piu = mk('em', undefined, 'q-piu'), dice = mk('span', undefined, 'q-dice'), pers = mk('span', undefined, 'q-pers'); e.style.setProperty('--p', QART.SKIN[p]); dice.hidden = piu.hidden = true;
      const t = CAT.map((c, i) => { const s = col(mk('span'), c.col); s.append(QART.faccia(i)); pers.append(s); return s; }); e.append(viso, mk('b', nome(p)), pers, ok, piu, dice); gio.append(e); return { e, viso, ok, piu, dice, t, m: null, fino: 0 };
    });
  }
  function aggiornaCarte(S, now) {
    const D = S.dom, q = S.fase === 'domanda', es = S.fase === 'esito', t = es || S.fase === 'fineSfida' ? eta(S) : 0, visto = !es || t >= GUADAGNI, gira = es && t >= SCOPRI;
    carte.forEach((c, p) => {
      const g = S.gio[p], meno = k => visto ? 0 : S.gu.reduce((n, u) => n + (u[0] === p && u[1] === k ? u[2] : 0), 0), n = S.gu.reduce((n, u) => n + (u[0] === p ? u[2] : 0), 0), via = !NET.local && M.pl[p] !== undefined && !NET.online(NET.t.pl[M.pl[p]].id);
      const m = via ? 'off' : gira && D.ris[p] >= 0 ? D.ris[p] === D.ok ? 'si' : 'no' : S.fase === 'fineSfida' ? p === (S.sf.v ? S.sf.a : S.sf.b) ? 'si' : p === (S.sf.v ? S.sf.b : S.sf.a) ? 'no' : '' : S.over ? S.ranks[p] ? '' : 'si' : ''; if (c.m !== m) { c.m = m; c.viso.textContent = ''; c.viso.append(testa(p, m)); }
      c.t.forEach((e, k) => { const v = String(g.pg[k] - meno(k)); if (e.dataset.v !== v) { if (e.dataset.v && v > e.dataset.v) { e.classList.remove('su'); void e.offsetWidth; e.classList.add('su'); } e.dataset.v = v; } });
      c.ok.hidden = !(q && !S.turn.all.includes(p) && D.ris[p] >= 0 || q && io(p) && mia >= 0 || S.fase === 'punta' && S.sf.bet[p] >= 0); c.e.classList.toggle('fuori', !!S.sf && S.fase !== 'punta' && S.fase !== 'scelta' && p !== S.sf.a && p !== S.sf.b); c.e.classList.toggle('pronto', (es || S.fase === 'fineSfida') && S.av.includes(p));
      const su = n && visto && (es || S.fase === 'fineSfida'); if (su && c.piu.hidden) put(c.piu, '+' + n); c.piu.hidden = !su; if (!c.dice.hidden && now > c.fino) c.dice.hidden = true;
    });
  }
  STAGE.SAY.forEach((s, i) => { const b = mk('button', s); b.onclick = () => { says.hidden = true; NET.react(i); }; says.append(b); }); $('q-emo').onclick = () => { says.hidden = !says.hidden; }; $('q-esci').onclick = () => APP.quit();
  STAGE.all.push({ root, say(p, i) { const c = carte[p]; if (!c) return; put(c.dice, STAGE.SAY[i]); c.dice.hidden = true; void c.e.offsetWidth; c.dice.hidden = false; c.fino = performance.now() + 2600; suono(500, 900, .1, .12, 'sine'); } });

  // ---- scene. Ognuna costruisce i suoi elementi e restituisce la funzione che li aggiorna a ogni fotogramma
  const SCENE = {
    via(S) {
      const e = div('q-via'), l = div('q-sei'); CAT.forEach((c, i) => { const d = col(div('q-tess'), c.col); d.style.animationDelay = i * .09 + 's'; d.append(QART.faccia(i, 'si'), mk('b', c.name)); l.append(d); }); const r = QSIM.RULES[S.rule];
      e.append(mk('h2', S.rule ? 'Regola: ' + r.name : 'Chi ne sa di più?'), l, mk('p', S.rule ? r.info : 'Vince chi riunisce per primo i sei personaggi.')); scena.append(e); CAT.forEach((_, i) => setTimeout(() => { if (cosa === 'via') suono(330 * 1.122 ** i, 420 * 1.122 ** i, .12, .1); }, 90 * i));
    },

    ruota(S) {
      const list = CAT.map((c, i) => ({ c: i, col: c.col })); if (S.casa.length || S.ultC) list.splice(3, 0, { c: DC, col: colore(DC) }); list.push({ c: SF, col: '#fff' }); const n = list.length, k = list.findIndex(q => q.c === S.cat), fine = 1440 - k * 360 / n + (S.giro * 37 % 21 - 10) * 7 / n;
      const e = div('q-ruota'), box = div('q-giostra'), disco = QART.ruota(list), esce = col(div('q-esce'), colore(S.cat)), nom = mk('h2', ''), sotto = mk('p', '', 'q-sotto'), c = S.cat; box.append(disco, div('q-punta'), esce); e.append(box, nom, sotto); scena.append(e); esce.hidden = true; let tic = 0, fermo = false;
      if (prima && S.giro < 3) put(sotto, S.giro === 1 ? 'Rispondete tutti insieme. Giusta: una tacca, due a chi è più svelto. Con due tacche il personaggio è tuo.' : S.rule === 5 ? '' : 'Gli aiuti stanno in basso: provane uno quando non la sai. Ognuno vale una volta, il tuo preferito due.');
      return S => {
        const t = min(1, max(0, eta(S) - 4) / 54), a = fine * (1 - (1 - t) ** 3); disco.style.transform = `rotate(${a}deg)`; const q = floor(a * n / 360 + .5); if (q !== tic) { tic = q; suono(900, 500, .035, .07, 'square'); }
        if (t < 1 || fermo) return; fermo = true; esce.hidden = false; esce.append(c < 6 ? QART.faccia(c, 'si') : QART.altra(c === SF ? 'sfida' : 'casa')); put(nom, c < 6 ? CAT[c].name : c === SF ? 'Sfida!' : 'Domanda di casa'); if (!(prima && S.giro < 3)) put(sotto, c < 6 ? M.me >= 0 && S.gio[M.me].pg[c] >= TACCHE ? 'È già con te: se rispondi prima degli altri, li rallenti' : '«' + CAT[c].dice + '»' : c === SF ? 'Chi è più indietro prova a rubare un personaggio' : 'L’ha scritta uno di voi'); root.style.setProperty('--c', colore(c)); suono(520, 780, .12, .14); setTimeout(() => suono(780, 1040, .16, .14), 90);
      };
    },

    domanda(S) {
      const D = S.dom, x = QSIM.testo(D), sf = S.sf, me = M.me, autore = D.by >= 0 && D.by === me, gioco = me >= 0 && !autore && (!sf || me === sf.a || me === sf.b), car = D.c < 6 ? D.c : -1; root.style.setProperty('--c', colore(D.c)); mia = -1; mandati = {};
      const e = div('q-dom' + (gioco ? '' : ' guarda')), pan = div('q-pan'), nas = div('q-nastro'), fac = mk('span', undefined, 'q-chi'), tit = mk('b'), num = mk('strong', '', 'q-sec'), tes = div('q-testo'), p = mk('p', x.q.replace(/(«\S{1,3}) /g, '$1\u00a0')), tem = div('q-tempo'), bar = mk('i'), ris = div('q-risp'), pie = div('q-piede'), aiu = div('q-aiuti'), chi = div('q-aiuti'), dopo = div('q-dopo'), nota = mk('p', '', 'q-nota');
      tes.append(p); tem.append(bar); nas.append(fac, tit, num); pan.append(nas, tes, tem); const B = x.a.map((t, i) => { const b = mk('button'), s = mk('span', t), v = mk('i', undefined, 'q-visi'); b.append(mk('b', LETTERE[i]), s, v); b.onclick = () => rispondi(i); ris.append(b); return { b, s, v, k: '' }; });
      if (D.id) QED.vista(D.id); else if (autore) QED.uscita(D.q);
      const A = AIUTI.map((a, k) => { const b = mk('button'), n = mk('em'); b.append(QART.aiuto(k), mk('span', a.name), n); b.setAttribute('aria-label', a.name + ': ' + a.info); b.onclick = () => aiuto(k); aiu.append(b); return { b, n }; });
      const av = mk('button', 'Avanti', 'go'), male = mk('button', 'Domanda sbagliata?'); av.onclick = () => { if (!S.av.includes(me)) NET.act(5, 0, 0); mandati.av = 1; av.disabled = true; suono(500, 700, .06, .08); }; male.onclick = () => { QED.segna(D.id); male.disabled = true; put(male, 'Segnata: non torna più'); }; if (me >= 0) dopo.append(av); if (D.id) dopo.append(male); chi.hidden = true;
      if (autore) put(nota, S.n > 2 ? 'È tua: prendi una tacca se qualcuno sbaglia, ma non se sbagliano tutti.' : 'È tua: prendi una tacca se la risposta è sbagliata.'); else if (me >= 0 && !gioco) put(nota, ''); pie.append(nota, aiu, chi, dopo); e.append(pan, ris, pie); scena.append(e);
      const macchie = div('q-ink'); e.append(macchie); let pulito = false, scoperto = false, ultimoSec = 99; suono(300, 620, .12, .1, 'sine');
      nota.hidden = !nota.textContent; dopo.hidden = true; aiu.hidden = me < 0 || autore || S.rule === 5;
      const taglia = () => { adatta(tes, root.clientWidth > 900 && root.clientHeight > 560 ? 40 : 30, 17); for (const q of B) adatta(q.s, root.clientWidth > 900 && root.clientHeight > 560 ? 24 : 21, 15); }; taglia(); U.taglia = taglia;
      const puo = (S, k) => S.fase === 'domanda' && !autore && S.gio[me].ai[k] - (mandati[k] === S.gio[me].ai[k] ? 1 : 0) > 0 && (k < 2 ? gioco && mia < 0 && S.turn.all.includes(me) && S.tick < S.dom.dl[me] && !(k ? S.dom.dop : S.dom.via)[me] : bersagli(S, k).length > 0), bersagli = (S, k) => S.turn.all.filter(q => q !== me && !(k === 2 ? S.dom.ink : S.dom.fre)[q] && S.tick < S.dom.dl[q]);
      function manda(k, v) { mandati[k] = M.S.gio[me].ai[k]; NET.act(2, k, v); suono(420, 840, .1, .12, 'square'); chi.hidden = true; aiu.hidden = false; }
      function aiuto(k) { const S = M.S; if (!puo(S, k)) return; if (k < 2) return manda(k, 0); const l = bersagli(S, k); if (l.length === 1) return manda(k, l[0]); chi.textContent = ''; for (const q of l) { const b = mk('button'); b.append(testa(q), mk('span', nome(q))); b.onclick = () => manda(k, q); chi.append(b); } const no = mk('button', 'Annulla'); no.onclick = () => { chi.hidden = true; aiu.hidden = false; }; chi.append(no); aiu.hidden = true; chi.hidden = false; }
      function rispondi(i) { const S = M.S, D = S.dom; if (!gioco || !D || S.fase !== 'domanda' || mia >= 0 || !S.turn.all.includes(me) || S.tick > D.dl[me] || D.via[me] >> i & 1 || D.pr[me] === i) return; mia = i; NET.act(1, i, S.tick); suono(440, 660, .07, .16, 'square'); }
      U.rispondi = rispondi; U.avanti = () => { if (!dopo.hidden && !av.disabled && me >= 0) av.onclick(); };
      function sporca() { const w = e.clientWidth, h = ris.offsetTop + ris.offsetHeight; for (let i = 0; i < 9; i++) { const s = mk('span'), z = min(w, h) * (.3 + Math.random() * .16); s.append(QART.nodo(`<svg viewBox="0 0 100 100"><path d="${QART.MACCHIA}" fill="#2b2166"/><circle cx="38" cy="36" r="6" fill="#6f63c4"/></svg>`)); s.style.cssText = `width:${z}px;height:${z}px;left:${(i % 3 + .5) / 3 * w - z / 2 + (Math.random() - .5) * w * .16}px;top:${h * (.12 + floor(i / 3) * .36) - z / 2 + h * .06 + (Math.random() - .5) * 30}px;rotate:${Math.random() * 360}deg`; macchie.append(s); } suono(300, 60, .3, .3, 'n'); }
      let tolta = false; e.addEventListener('click', v => { if (tolta && v.detail) { v.stopPropagation(); v.preventDefault(); } tolta = false; }, true); // il tocco che toglie una macchia non vale come risposta
      e.onpointerdown = e.onpointermove = v => { if (v.type === 'pointerdown') tolta = false; for (const s of [...macchie.children]) { const r = s.getBoundingClientRect(); if (Math.hypot(v.clientX - r.x - r.width / 2, v.clientY - r.y - r.height / 2) < r.width * .42 || s.contains(v.target)) { s.remove(); tolta = true; suono(200, 500, .08, .12, 'n'); } } };

      return S => {
        const D = S.dom, es = S.fase === 'esito', t = es ? eta(S) : 0, tu = S.turn.all.includes(me), gira = es && t >= SCOPRI; if (mia >= 0 && !es && D.pr[me] === mia) { mia = -1; suono(300, 180, .2, .16, 'sawtooth'); }
        const dl = gioco ? D.dl[me] : max(...D.dl.filter((_, p) => p !== D.by && (!sf || p === sf.a || p === sf.b))), resta = es ? 0 : max(0, dl - S.tick - M.frac), s = ceil(resta / TPS), stop = es || gioco && mia >= 0; bar.style.transform = `scaleX(${stop && !es ? bar.q || 0 : bar.q = es ? 0 : resta / D.T})`; bar.className = s <= 3 ? 'rosso' : s <= 6 ? 'giallo' : ''; tem.style.visibility = es ? 'hidden' : '';
        if (!es && gioco && mia < 0 && tu) { if (resta <= 0) { mia = 4; NET.act(1, 4, S.tick); suono(260, 120, .3, .16, 'sawtooth'); } else if (s < ultimoSec && s <= 3) suono(880, 880, .06, .1, 'square'); } ultimoSec = s; num.hidden = es || stop || !resta; put(num, String(s));
        // il nastro in alto: di che si parla, e poi com'è andata
        const u = gira && esito(S), avviso = !es && U.avviso && U.avviso.fino > S.tick ? U.avviso : null; metti(fac, u ? 'e' + u.m : 'c', () => car >= 0 ? QART.faccia(car, u ? u.m : '') : QART.altra('casa')); nas.className = 'q-nastro' + (u ? u.m === 'si' ? ' bene' : u.m === 'no' ? ' male' : '' : avviso ? ' occhio' : '');
        const misto = avviso || (sf && (!u || !u.m) ? { k: 'sf' + sf.pa + sf.pb, l: [sf.a, ` ${sf.pa} a ${sf.pb} `, sf.b] } : null); // un numero = la faccia di quel posto
        if (misto) metti(tit, misto.k, () => misto.l.map(p => { if (typeof p === 'string') return p; const s = mk('span'); s.append(testa(p)); return s; })); else if (tit.k) { tit.k = 0; tit.textContent = ''; }
        if (!misto) put(tit, u ? u.t : (es ? 'Vediamo…' : mia === 4 ? 'Tempo scaduto' : mia >= 0 ? S.turn.all.some(p => p !== me) ? 'Aspettiamo gli altri…' : 'Vediamo…' : D.pr[me] >= 0 && gioco ? 'Riprova!' : D.by >= 0 ? autore ? 'La tua domanda' : 'L’ha scritta ' + nome(D.by) : CAT[D.c].name));
        B.forEach((q, i) => {
          const tolta = !es && gioco && D.via[me] >> i & 1, provata = gioco && D.pr[me] === i, k = gira ? i === D.ok ? 'giusta' : gioco && (D.ris[me] === i || provata) ? 'errata' : 'spenta' : tolta ? 'tolta' : provata ? 'errata' : mia === i || gioco && D.ris[me] === i ? 'mia' : mia >= 0 ? 'spenta' : ''; if (q.k !== k) { q.k = k; q.b.className = k; } const d = !gioco || es || mia >= 0 || !!tolta || provata || !tu; if (q.b.disabled !== d) q.b.disabled = d;
          if (es && !q.v.childNodes.length) { const l = D.ris.map((r, p) => r === i ? p : -1).filter(p => p >= 0); l.forEach((p, j) => { const s = mk('span'); s.style.animationDelay = j * .1 + 's'; s.append(testa(p)); q.v.append(s); }); }
        });
        // sotto: gli aiuti, poi «Avanti»
        if (es) { aiu.hidden = chi.hidden = true; nota.hidden = true; dopo.hidden = !gira; if (me >= 0) { const n = S.gio.filter((g, p) => g.um && !S.av.includes(p)).length, fatto = mandati.av || S.av.includes(me); av.disabled = !!fatto; put(av, fatto && n ? 'Un momento…' : 'Avanti'); } }
        else { dopo.hidden = true; const no = me < 0 || autore || S.rule === 5; if (no) aiu.hidden = chi.hidden = true; nota.hidden = !nota.textContent; if (!no) A.forEach((a, k) => { const n = S.gio[me].ai[k] - (mandati[k] === S.gio[me].ai[k] ? 1 : 0), d = !puo(S, k); if (a.b.disabled !== d) a.b.disabled = d; put(a.n, n > 1 ? String(n) : ''); a.b.classList.toggle('finito', n < 1); a.b.classList.toggle('acceso', k === 1 && D.dop[me] === 1); }); if (!chi.hidden && !S.turn.all.some(p => p !== me)) { chi.hidden = true; aiu.hidden = false; } }
        if (!pulito && !es && gioco && D.ink[me] && tu && mia < 0) { if (!U.ink) { U.ink = 1; sporca(); } if (S.tick - D.ink[me] > 5 * TPS) { macchie.classList.add('via'); pulito = true; } } if ((es || mia >= 0) && macchie.firstChild) macchie.textContent = '';
        if (gira && !scoperto) { scoperto = true; const m = u.m; if (m === 'si') [523, 659, 784].forEach((f, i) => setTimeout(() => suono(f, f, .16, .16), i * 80)); else if (m === 'no') { suono(300, 210, .22, .14, 'sawtooth'); setTimeout(() => suono(210, 130, .3, .14, 'sawtooth'), 170); } else suono(440, 520, .2, .12); }
        if (es && t >= GUADAGNI && !U.presi) { U.presi = 1; const l = S.gu.filter(g => g[3]); if (l.length) { festa(l.map(g => carte[g[0]].e), 36); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => suono(f, f, .2, .15, 'square'), i * 90)); } }
      };
    },

    scelta(S) {
      const a = S.sf.a, e = div('q-scelta'), tem = div('q-tempo'), bar = mk('i'); tem.append(bar); root.style.setProperty('--c', colore(SF)); mia = -1;
      if (io(a)) {
        e.append(mk('h2', 'A chi lo rubi?'), mk('p', 'Tre domande veloci a due: se pareggiate vinci tu.')); const l = QSIM.bottino(S, a), per = QSIM.ordine(S).filter(p => l.some(q => q[0] === p));
        for (const p of per) { const r = div('q-riga'), h = div('q-chie'), b = div('q-prede'); h.append(testa(p), mk('b', nome(p))); for (const [, c] of l.filter(q => q[0] === p)) { const k = col(mk('button'), CAT[c].col); k.append(QART.faccia(c)); k.setAttribute('aria-label', CAT[c].chi + ', ' + CAT[c].name + ', di ' + nome(p)); k.onclick = () => { if (mia >= 0) return; mia = c; k.classList.add('mia'); NET.act(3, p, c); suono(440, 880, .12, .14, 'square'); }; b.append(k); } r.append(h, b); e.append(r); }
      } else { const v = div('q-attesa'); v.append(QART.altra('sfida', 'q-spade'), testa(a)); e.append(v, mk('h2', 'Tocca a ' + nome(a)), mk('p', 'Sceglie chi sfidare per rubargli un personaggio.')); }
      e.append(tem); scena.append(e); return S => { bar.style.transform = `scaleX(${max(0, S.fino - S.tick - M.frac) / T.scelta})`; };
    },

    punta(S) {
      const { a, b, c } = S.sf, me = M.me, e = div('q-vs'), lati = div('q-lati'), lato = (p, d) => { const l = mk(me >= 0 && me !== a && me !== b ? 'button' : 'div', undefined, 'q-lato'); l.style.setProperty('--p', QART.SKIN[p]); l.append(testa(p), mk('b', nome(p))); if (l.tagName === 'BUTTON') l.onclick = () => { if (mia >= 0) return; mia = d; NET.act(4, d, 0); suono(440, 660, .08, .14, 'square'); }; return l; }, A = lato(a, 0), B = lato(b, 1), pre = col(div('q-premio'), CAT[c].col), scommetti = A.tagName === 'BUTTON'; mia = -1; root.style.setProperty('--c', CAT[c].col);
      pre.append(QART.faccia(c), QART.altra('sfida')); lati.append(A, pre, B); U.taglia = () => { for (const l of [A, B]) unaRiga(l.lastChild, 20, 14); }; e.append(mk('h2', io(a) ? 'Rubi ' + CAT[c].chi + '?' : io(b) ? 'Difendi ' + CAT[c].chi + '!' : 'Chi vince?'), lati, mk('p', scommetti ? 'Tocca chi vince: se indovini prendi una tacca.' : io(a) ? 'Tre domande veloci. A pari, vinci tu.' : io(b) ? 'Tre domande veloci. A pari, vince chi ti sfida.' : 'In palio: ' + CAT[c].chi + ', ' + CAT[c].name + '.')); scena.append(e); U.taglia();
      return S => { const v = mia >= 0 ? mia : me >= 0 ? S.sf.bet[me] : -1; A.classList.toggle('mia', v === 0); B.classList.toggle('mia', v === 1); if (scommetti) A.disabled = B.disabled = v >= 0; };
    },

    fineSfida(S) {
      const { a, b, c, v } = S.sf, w = v ? a : b, l = v ? b : a, me = M.me, e = div('q-vinto'), box = col(div('q-trofeo'), CAT[c].col), n = S.gu.find(g => g[0] === me); root.style.setProperty('--c', CAT[c].col); box.append(QART.faccia(c, 'si'), testa(w, 'si'));
      e.append(box, mk('h2', v ? io(a) ? 'Hai rubato ' + CAT[c].chi + '!' : nome(a) + ' ruba ' + CAT[c].chi + '!' : io(b) ? CAT[c].chi + ' resta con te!' : CAT[c].chi + ' resta a ' + nome(b)), mk('p', `${nome(a)} ${S.sf.pa} a ${S.sf.pb} ${nome(b)}` + (v && S.sf.pa === S.sf.pb ? ': a pari vince chi sfida.' : '.') + (n ? ' Hai indovinato: una tacca per te.' : S.sf.bet[me] >= 0 ? ' Scommessa persa.' : ''))); const av = mk('button', 'Avanti', 'go'); av.onclick = () => { NET.act(5, 0, 0); av.disabled = true; }; if (me >= 0) e.append(av); U.avanti = () => { if (!av.disabled) av.onclick(); }; scena.append(e);
      if (w === me || n) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => suono(f, f, .2, .15, 'square'), i * 90)); else if (l === me) suono(300, 120, .5, .16, 'sawtooth'); else suono(440, 660, .2, .12); festa([carte[w].e], 30);
    },

    fine(S) {
      const o = S.ranks.map((_, p) => p).sort((a, b) => S.ranks[a] - S.ranks[b]), w = o[0], e = div('q-fine'), box = div('q-campione'), l = div('q-class'), me = M.me; root.style.setProperty('--c', QART.SKIN[w]); for (const p of o.filter(p => !S.ranks[p])) box.append(testa(p, 'si'));
      o.forEach(p => { const r = div('q-posto' + (io(p) ? ' io' : '')), n = QSIM.presi(S.gio[p]); r.style.setProperty('--p', QART.SKIN[p]); r.append(mk('b', S.ranks[p] + 1 + 'º'), testa(p, S.ranks[p] ? '' : 'si'), mk('strong', nome(p)), mk('span', n === 1 ? '1 personaggio' : n + ' personaggi')); l.append(r); });
      const c = mk('button', 'Continua', 'go'); c.onclick = () => chiudi(); e.append(box, mk('h2', S.tie ? 'Pareggio!' : w === me ? 'Hai vinto!' : 'Vince ' + nome(w) + '!'), l, c); scena.append(e); U.taglia = () => { for (const n of l.querySelectorAll('strong')) unaRiga(n, 17, 14); }; if (S.gio[w].pg.some(v => v < TACCHE)) { e.classList.add('giri'); const [x, y] = [S.gio[w], S.gio[o[1]]], n = QSIM.somma(x), k = QSIM.somma(y); l.before(mk('p', 'Giri finiti: ' + (S.tie ? 'siete pari in tutto.' : QSIM.presi(x) !== QSIM.presi(y) ? 'vince chi ha più personaggi.' : n !== k ? `a pari personaggi contano le tacche, ${n} a ${k}.` : x.pt !== y.pt ? 'a pari tacche conta chi ha risposto meglio.' : 'a pari tacche conta chi è stato più svelto.'))); }; U.taglia(); U.avanti = () => chiudi();
      (w === me || me < 0 ? [523, 659, 784, 1047, 784, 1047] : [440, 392, 349, 330]).forEach((f, i) => setTimeout(() => suono(f, f, .22, .16, 'square'), i * 120)); if (w === me || me < 0) festa([box], 110); finita = performance.now();
    }
  };
  function chiudi() { if (!finita) return; finita = 0; const k = M.key; cosa = 'chiusa'; APP.finished(k); }

  // com'è andata per chi guarda lo schermo: una frase e una faccia
  function esito(S) {
    const D = S.dom, me = M.me, r = me >= 0 ? D.ris[me] : -1, n = S.gu.reduce((n, g) => n + (g[0] === me ? g[2] : 0), 0), preso = S.gu.find(g => g[0] === me && g[3]), sf = S.sf; if (sf && !(me === sf.a || me === sf.b)) return { m: '', t: '' };
    if (D.by >= 0 && D.by === me) { const ok = D.ris.filter(v => v === D.ok).length, no = S.n - 1 - ok; return n ? { m: 'si', t: 'Ci sono cascati: +1' } : { m: '', t: no ? 'Troppo difficile!' : S.n > 2 ? 'La sapevano tutti' : 'La sapeva' }; }
    if (r < 0) return { m: '', t: 'La risposta giusta' }; if (r === 4) return { m: 'no', t: 'Tempo scaduto' }; if (r !== D.ok) return { m: 'no', t: sf ? `Sbagliata: ${sf.pa} a ${sf.pb}` : 'Sbagliata' }; if (sf) return { m: 'si', t: `Giusta: ${sf.pa} a ${sf.pb}` };
    if (preso) return { m: 'si', t: CAT[preso[1]].chi + ' è con te!' }; const svelto = D.pri.includes(me) && D.ris.filter(v => v >= 0).length > 1; return { m: 'si', t: (svelto ? 'Giusta e prima!' : 'Giusta!') + (n ? ' +' + n : '') };
  }

  // ---- coriandoli: partono dal centro degli elementi dati
  let pezzi = [], cx = null; function festa(da, n) { if (CALM.matches) return; const d = min(2, devicePixelRatio || 1), R = root.getBoundingClientRect(); cor.width = R.width * d; cor.height = R.height * d; cx = cor.getContext('2d'); cx.scale(d, d); for (const e of da) { const r = e.getBoundingClientRect(); for (let i = 0; i < n; i++) { const a = -Math.random() * PI, v = 120 + Math.random() * 420; pezzi.push({ x: r.x - R.x + r.width / 2, y: r.y - R.y + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: Math.random() * 7, g: Math.random() * 12 - 6, c: CAT[i % 6].col, t: 1.5 + Math.random() }); } } }
  function coriandoli(dt) { if (!pezzi.length) return; cx.clearRect(0, 0, cor.width, cor.height); pezzi = pezzi.filter(p => (p.t -= dt) > 0 && p.y < cor.height); for (const p of pezzi) { p.vy += 620 * dt; p.vx *= 1 - dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.g * dt; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.globalAlpha = min(1, p.t * 2); cx.fillStyle = p.c; cx.strokeStyle = QART.INK; cx.lineWidth = 1.5; cx.beginPath(); cx.rect(-5, -3.5, 10, 7); cx.fill(); cx.stroke(); cx.restore(); } }

  function eventi(S) { // solo suoni e avvisi: se ne sono rimasti indietro tanti (pagina addormentata) si buttano
    const l = S.ev.splice(0), tanti = l.length > 12; for (const e of l) { if (tanti) break; if (e.e === 'risp' && !io(e.p)) suono(660, 720, .05, .07, 'sine'); else if (e.e === 'aiuto' && !io(e.p)) { const t = e.k === 2 ? 'Inchiostro' : e.k === 3 ? 'Fretta' : ''; if (t) U.avviso = { k: S.tick + t, l: io(e.v) ? [e.p, ` ${t}!`] : [e.p, ` ${t} a `, e.v], fino: S.tick + 60 }; if (e.k === 3 && io(e.v)) { suono(700, 300, .25, .16, 'square'); } } else if (e.e === 'punta' && !io(e.p)) suono(560, 640, .06, .08, 'sine'); else if (e.e === 'sfida') { suono(200, 400, .2, .16, 'sawtooth'); setTimeout(() => suono(400, 800, .25, .14, 'sawtooth'), 150); } }
  }

  let last = 0; function frame(now) {
    requestAnimationFrame(frame); M = NET.match; const dt = min(.05, (now - last) / 1000); last = now; if (!M || root.hidden || M.G.id !== 'q') { if (key && !M) key = ''; return; } NET.advance(); const S = M.S;
    if (key !== M.key + M.ep) { const nuova = key.slice(0, M.key.length) !== M.key; key = M.key + M.ep; if (nuova) { finita = 0; pezzi = []; if (cx) cx.clearRect(0, 0, cor.width, cor.height); } cosa = ''; says.hidden = true; prima = !store.get('howQ', 0); faiCarte(); root.classList.toggle('solo', NET.local); }
    const rete = NET.seeking ? 'Mi ricollego agli altri…' : NET.lost && !NET.host ? 'Chi ospita non risponde: tra poco si continua' : M.quiet ? 'Recupero la partita…' : ''; put($('q-rete'), rete); $('q-rete').hidden = !rete; $('q-giro').hidden = !!rete; put($('q-giro'), S.giro ? `Giro ${S.giro} di ${QSIM.GIRI}` : 'Covo Quiz'); if (M.quiet) { S.ev.length = 0; return; }
    const k = S.over ? 'fine' : S.fase === 'via' ? 'via' : DENTRO[S.fase] + (S.fase === 'domanda' || S.fase === 'esito' ? S.turn.n : S.giro); if (cosa === 'chiusa') return;
    if (k !== cosa) { cosa = k; scena.textContent = ''; U = { up: null }; const f = S.over ? 'fine' : S.fase === 'esito' ? 'domanda' : S.fase; if (f === 'via') root.style.setProperty('--c', '#8a63e0'); U.up = SCENE[f](S) || null; if (S.over) store.set('howQ', 1); } eventi(S); if (U.up) U.up(S); aggiornaCarte(S, now); coriandoli(dt);
    if (S.over && finita && now - finita > 12000) chiudi();
  }
  requestAnimationFrame(frame); const rifai = () => { if (!root.hidden && U && U.taglia) U.taglia(); }; addEventListener('resize', rifai); if (document.fonts && document.fonts.ready) document.fonts.ready.then(rifai);
  addEventListener('keydown', e => { if (root.hidden || !U || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const i = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase()); if (i >= 0 && e.key && U.rispondi) { e.preventDefault(); U.rispondi(i); } else if (e.key === 'Enter' && U.avanti && !(document.activeElement && root.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON')) U.avanti(); });
  addEventListener('pointerdown', e => { if (!says.hidden && !says.contains(e.target) && !$('q-emo').contains(e.target)) says.hidden = true; });
  return { nome };
})();

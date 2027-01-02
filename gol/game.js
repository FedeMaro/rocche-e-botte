// Turbo Gol, i suoni: tutti sintetizzati. Il motore che sale con la velocità, il soffio del turbo, le gomme, e il pubblico che si scalda quando la palla è vicina a una porta.
const GSON = (() => {
  const { min, max, abs, hypot } = Math; let ac = null, su = null, N = null, rumore = null, vivo = false, turno = 0, boatoA = 0;
  const muto = () => SOUND.mute();
  function monta() { // i suoni continui girano sempre: si alza e si abbassa solo il volume
    const fonte = (tipo, f) => { const o = ac.createOscillator(); o.type = tipo; o.frequency.value = f; o.start(); return o; }, vol = (v = 0) => { const g = ac.createGain(); g.gain.value = v; return g; }, filtro = (tipo, f, q = 1) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; };
    const fruscio = (tipo, f, q, v = 1) => { const s = ac.createBufferSource(), b = filtro(tipo, f, q), g = vol(); s.buffer = rumore; s.loop = true; s.playbackRate.value = v; s.start(0, Math.random() * .9); s.connect(b).connect(g).connect(su); return { b, g }; };
    su = ac.createDynamicsCompressor(); const tutto = vol(0); su.connect(tutto).connect(ac.destination); N = { tutto };
    { const a = fonte('sawtooth', 60), b = fonte('square', 30), l = filtro('lowpass', 420, 2), g = vol(), h = vol(.5); a.connect(l); b.connect(h).connect(l); l.connect(g).connect(su); N.io = { a, b, l, g }; }
    N.altri = [0, 1, 2].map(i => { const a = fonte('sawtooth', 56 + i * 7), l = filtro('lowpass', 380), g = vol(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; a.connect(l).connect(g); if (p) g.connect(p).connect(su); else g.connect(su); return { a, g, p }; });
    N.turbo = fruscio('bandpass', 620, .7); { const a = fonte('sawtooth', 92), l = filtro('lowpass', 300), g = vol(); a.connect(l).connect(g).connect(su); N.spinta = { a, g }; } N.gomme = fruscio('bandpass', 1500, 3); N.aria = fruscio('bandpass', 480, .6);
    N.folla = fruscio('bandpass', 520, .7, .7); N.voci = fruscio('bandpass', 1150, 1.1, .55); // il pubblico: un brusio basso e le voci più in alto
  }
  function sveglia() { // dentro un tocco o un tasto: prima il browser non lascia suonare
    if (muto()) return; if (!ac) { if (!NET.match || NET.match.G.id !== 'g') return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); rumore = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; monta(); } catch { ac = null; return; } } if (ac.state !== 'running' && vivo) ac.resume().catch(() => {});
  }
  for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, () => { sveglia(); setTimeout(sveglia, 0); }, true); // setTimeout: la partita nasce subito dopo il tocco che la comincia
  const va = (p, v, t = .05) => p.setTargetAtTime(v, ac.currentTime, t), pronto = () => ac && vivo && !muto() && ac.state === 'running';
  function nota(f0, f1, t, vol = .15, tipo = 'triangle', dopo = 0) { // un suono breve: 'n' = rumore filtrato
    if (!pronto() || vol < .004) return; const g = ac.createGain(), n = ac.currentTime + dopo; g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(vol, n + .006); g.gain.exponentialRampToValueAtTime(.001, n + t); g.connect(su);
    if (tipo === 'n') { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = rumore; b.type = 'lowpass'; b.frequency.setValueAtTime(f0, n); b.frequency.exponentialRampToValueAtTime(f1, n + t); s.connect(b).connect(g); s.start(n, Math.random() * .9, t + .05); } else { const o = ac.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); o.connect(g); o.start(n); o.stop(n + t + .02); }
  }
  function fischio(t = .5, dopo = 0) { // il fischietto: due note quasi uguali che si battono, e la pallina che trema dentro
    if (!pronto()) return; const n = ac.currentTime + dopo, g = ac.createGain(), m = ac.createOscillator(), q = ac.createGain(); m.frequency.value = 31; q.gain.value = .035; m.connect(q).connect(g.gain); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(.075, n + .02); g.gain.setValueAtTime(.075, n + t); g.gain.linearRampToValueAtTime(.0001, n + t + .06); g.connect(su); m.start(n); m.stop(n + t + .07);
    for (const f of [2050, 2130]) { const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(f * .9, n); o.frequency.linearRampToValueAtTime(f, n + .04); const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 3200; o.connect(l).connect(g); o.start(n); o.stop(n + t + .07); }
  }
  return {
    sveglia, nota, fischio,
    palla(f, k = 1) { nota(210 + f * 60, 58, .16 + f * .12, (.14 + f * .3) * k, 'sine'); nota(900 + f * 2600, 180, .07 + f * .1, (.06 + f * .22) * k, 'n'); if (f > .7) nota(95, 34, .45, .26 * k, 'sine'); }, // un tocco: più forte, più profondo e più secco
    palo(k = 1) { for (const [f, v] of [[540, .2], [1390, .12], [2230, .07]]) nota(f, f * .985, .7, v * k, 'sine'); nota(3000, 400, .06, .2 * k, 'n'); },
    botto(k = 1) { nota(2600, 70, .9, .42 * k, 'n'); nota(130, 28, .7, .34 * k, 'sine'); nota(420, 50, .4, .14 * k, 'sawtooth'); },
    boato(t = 3) { boatoA = performance.now() + t * 1000; },
    suona(S, c, o) { // a ogni fotogramma: c = la macchina che si guarda (o niente), o = { ferma: niente motori, fuori: la palla è in gioco }
      if (!ac || muto() || document.hidden) return; if (!vivo) { vivo = true; if (ac.state !== 'running') ac.resume().catch(() => {}); } va(N.tutto.gain, .9, .08);
      const v = c ? abs(c.v) : 0, m = min(1, v / 24), su2 = c && !o.ferma && !c.ko, giri = 54 + m * 96 + (c && c.tur ? 30 : 0) + (c && !c.ter ? 22 : 0); va(N.io.a.frequency, giri, .06); va(N.io.b.frequency, giri / 2 * 1.006, .06); va(N.io.l.frequency, 280 + m * 560 + (c && c.tur ? 500 : 0), .08); va(N.io.g.gain, su2 ? .04 + m * .035 : 0, .08);
      const T = su2 && (c.tur || o.turbo); va(N.turbo.g.gain, T ? .16 : 0, T ? .03 : .07); va(N.turbo.b.frequency, 560 + m * 420, .1); va(N.spinta.g.gain, T ? .05 : 0, .04); va(N.gomme.g.gain, su2 && c.der && c.ter && v > 4 ? .055 : 0, .05); va(N.aria.g.gain, su2 && !c.ter ? min(.05, v * .0025) : 0, .12);
      if (turno++ % 3 === 0) { const L = c ? S.car.filter(q => q !== c && !q.ko).map(q => { const x = q.x - c.x, z = q.z - c.z; return { q, l: hypot(x, z), d: -x * c.fz + z * c.fx }; }).sort((a, b) => a.l - b.l) : []; N.altri.forEach((q, i) => { const a = L[i]; va(q.g.gain, a && su2 ? .045 * max(0, 1 - a.l / 34) ** 2 * (a.q.tur ? 1.6 : 1) : 0, .1); if (!a) return; va(q.a.frequency, 52 + abs(a.q.v) * 4 + i * 6, .08); if (q.p) va(q.p.pan, max(-.8, min(.8, a.d / 9)), .1); });
        const C = GSIM.campo(S.map, S.rule), B = S.palla, z = C.L / 2 - abs(B.z), vicino = max(0, 1 - z / (C.L * .34)) * max(.25, 1 - abs(B.x) / (C.W * .55)), corre = B.vz * B.z > 0 ? min(1, abs(B.vz) / 25) : 0, caldo = o.fuori ? vicino * (.55 + corre * .6) : 0, urlo = max(0, min(1, (boatoA - performance.now()) / 900)); // più la palla è vicina a una porta e ci corre, più il pubblico si alza in piedi
        va(N.folla.g.gain, .016 + caldo * .07 + urlo * .34, urlo ? .09 : .35); va(N.voci.g.gain, .004 + caldo * .05 + urlo * .3, urlo ? .12 : .35); va(N.folla.b.frequency, 480 + caldo * 220 + urlo * 260, .3); va(N.voci.b.frequency, 1050 + caldo * 300 + urlo * 350 + Math.sin(performance.now() / 260) * 90, .15); }
    },
    zitto() { if (!vivo) return; vivo = false; boatoA = 0; if (!ac) return; const t = ac.currentTime; N.tutto.gain.cancelScheduledValues(t); va(N.tutto.gain, 0, .025); setTimeout(() => { if (!vivo && ac.state === 'running') ac.suspend().catch(() => {}); }, 200); },
    get stato() { return ac ? { stato: ac.state, vivo, tutto: N.tutto.gain.value, motore: N.io.g.gain.value, turbo: N.turbo.g.gain.value, folla: N.folla.g.gain.value } : null; }
  };
})();

// Turbo Gol, la partita sullo schermo. Le regole stanno in sim.js, la scena 3D in draw.js (G3), chi guida in comandi.js (GCOM): qui ci sono comandi in rete, punteggio, avvisi, replay del gol, fine e lezione.
// Regola di casa: si guarda la palla. Una scritta alla volta, in alto sotto il punteggio; i pulsanti sotto i pollici; niente sopra la palla e la macchina.
const GGAME = (() => {
  const { min, max, abs, floor, ceil, round, sin, cos, PI, hypot, atan2 } = Math, game = $('g-game'), cv = $('g-cv'), INK = '#0b0e18', put = (e, s) => { if (e.textContent !== s) e.textContent = s; }, mostra = (e, si) => { if (e.hidden === !!si) e.hidden = !si; }, lim = (v, a, b) => max(a, min(b, v)), nota = GSON.nota;
  const st = STAGE({ cv, root: game, canZoom: () => false, cancel() {}, ink: INK, font: "'Barlow Condensed','Arial Narrow',sans-serif", bold: 800, floor: () => -99, sprite() {} }), c = st.c, buzz = n => { if (navigator.vibrate) try { navigator.vibrate(n); } catch {} };
  const SQ = ['#4f9dff', '#ff9a3c'], SQN = ['blu', 'arancio'], RIPRESA = GSIM.REPLAY; // colori di squadra schiariti per le scritte; RIPRESA: gli ultimi tick dopo un gol, in cui va il replay
  let key = '', last = 0, W = 0, H = 0, endAt = 0, nm = [], segui = 0, tre = false, howT = 0, fase = '', viaT = 0, vista = '', fuori = 0, dieci = 0, vuotoT = 0, conta = 0;
  const nome = (S, p) => p < 0 ? '' : S.car[p] && S.car[p].cpu ? 'Computer' : nm[p] || '', nomeA = (prep, S, p) => { const n = nome(S, p); return n !== 'Computer' ? prep + n : { '': 'il computer', 'di ': 'del computer', 'con ': 'con il computer', 'Con ': 'Con il computer' }[prep]; }, compagno = S => { const M = NET.match, i = M.me; if (i < 0 || S.mode !== 't') return -1; return S.car.findIndex((q, p) => p !== i && q.team === S.car[i].team); };

  // ---- comandi in rete: i pulsanti partono subito, la levetta al più 12 volte al secondo e solo se cambia davvero. Mani via appena si lascia tutto, si esce o la pagina va dietro
  let inv = { a: 0, b: 144, t: 0 }; function manda(M, a, b, now) {
    const zero = !a && b === 144 || !(a & 7) && b === 144, n = M.log.length, passo = n > 24000 ? 250 : n > 16000 ? 120 : 84; if (zero) { if (inv.a || inv.b !== 144) { inv = { a: 0, b: 144, t: now }; NET.act(0, 0, 0); } return; } // partite lunghissime: meno comandi, il registro ha un tetto
    if ((a & 7) === (inv.a & 7) && (b === inv.b && a === inv.a || now - inv.t < passo)) return; inv = { a, b, t: now }; NET.act(1, a, b);
  }
  const mia = () => { const M = NET.match; return M && M.G.id === 'g' && M.me >= 0 && !game.hidden ? M : null; };
  // Il motore esegue un comando 3 tick dopo: pulsante, suono e vibrazione partono invece nell'istante del tocco. Durante il 3-2-1 e il replay non si manda niente; appena prima del via parte una volta sola lo stato di quel momento (un turbo già premuto vale)
  let giu = 0, saltoA = -1e9; const PRESTO = 4, ferma = S => S.fase === 'via' && S.ft > PRESTO || S.fase === 'gol' && S.ft <= RIPRESA && !les; function guida(M, S, dt, now) {
    const q = GCOM.leggi(dt, S, M.me); if (M.me < 0) return; const zitti = S.over || M.quiet, su = q.a & 7 & ~giu, c = S.car[M.me]; giu = zitti ? 0 : q.a & 7; if (zitti) return manda(M, 0, 144, now);
    if (su && !game.classList.contains('fermo')) { buzz(8); if (su & 1 && !ferma(S) && !c.ko && (c.ter || c.salti && !c.cap)) { saltoA = now; salta(1); } } if (!ferma(S)) manda(M, q.a, q.b, now);
  } const salta = k => { nota(210, 470, .13, .13 * k, 'sine'); nota(900, 300, .1, .07 * k, 'n'); };
  GCOM.lasciato = () => { const M = mia(); giu = 0; if (M && (inv.a || inv.b !== 144) && (document.hidden || !ferma(M.V || M.S))) { inv = { a: 0, b: 144, t: performance.now() }; if (!M.S.over) NET.act(0, 0, 0); } };
  GCOM.subito = () => { const M = mia(), S = M && (M.V || M.S); if (S) guida(M, S, 0, performance.now()); }; GCOM.cambiata = v => { buzz(10); nota(700, 900, .07, .1, 'square'); avviso(v === 'palla' ? 'Vista sulla palla' : 'Vista in avanti', '', '', 1); };
  const tocca = $('g-tocca'), dito = (e, che) => { if (mia() && GCOM.tocco(e, che)) GCOM.subito(); };
  tocca.addEventListener('pointerdown', e => { e.preventDefault(); st.hideSays(); GSON.sveglia(); try { tocca.setPointerCapture(e.pointerId); } catch {} if (NET.match && NET.match.me < 0) return cambia(); dito(e, 'giu'); }); tocca.addEventListener('pointermove', e => dito(e, 'va')); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) tocca.addEventListener(k, e => dito(e, 'su'));
  for (const k of ['touchstart', 'touchmove']) tocca.addEventListener(k, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); tocca.addEventListener('contextmenu', e => e.preventDefault()); // niente lente, zoom o scorrimento sotto i pollici
  $('g-esci').onclick = () => { GCOM.lascia(); APP.quit(); }; const cambia = () => { const M = NET.match; if (M) segui = (segui + 1) % (M.S.car.length + 1); }; $('g-segui').onclick = cambia;

  // ---- avvisi: uno alla volta, chi conta di più passa davanti
  let av = null, coda = [], avS = ''; const avE = $('g-av'); function avviso(s, sotto = '', cls = '', t = 1.5, conta = 1) { const a = { s, sotto, cls, t, conta }; if (av && av.conta > conta) { if (coda.length < 2 && conta > 1) coda.push(a); return; } av = a; }
  function avvisi(dt, altro, zitto) { // altro = avviso che dura finché dura la cosa; zitto = c'è già una scritta più importante
    if (av && (av.t -= dt) <= 0) av = coda.shift() || null; const a = av && av.conta > 1 ? av : altro || av, s = a ? a.cls + '|' + a.s + '|' + a.sotto : ''; mostra(avE, a && !zitto && $('toast').hidden); if (s === avS) return; avS = s; if (!a) return; avE.textContent = ''; avE.className = a.cls; avE.append(mk('strong', a.s)); if (a.sotto) avE.append(mk('span', a.sotto)); avE.style.animation = 'none'; void avE.offsetWidth; avE.style.animation = '';
  }

  // ---- cosa succede: suono, vibrazione, al massimo una scritta
  function eventi(M, S, L, film) { // film: sono gli eventi del replay, rallentati
    const io = film ? -1 : M.me, o = S.car[M.me >= 0 ? M.me : max(0, segui - 1)]; for (const e of L) {
      G3.event(e, S); if (film) { if (e.e === 'tocca') GSON.palla(e.f || 0, .45); else if (e.e === 'palo') GSON.palo(.5); else if (e.e === 'gol') GSON.boato(1.2); continue; } if (les) lezione(M, S, e);
      const q = e.p >= 0 ? S.car[e.p] : null, mio = e.p === io, x = e.x !== undefined ? e : q, k = mio ? 1 : o && x ? .75 * max(.1, 1 - hypot(x.x - o.x, x.z - o.z) / 60) : .5;
      switch (e.e) {
        case 'via': break; // il fischio parte quando si vede partire, vedi frame()
        case 'tocca': GSON.palla(e.f || 0, mio ? 1 : k); if (mio && e.f > .15) buzz(round(10 + e.f * 30)); break;
        case 'rimbalzo': if (e.f > .12) nota(150 + e.f * 40, 60, .14, e.f * .22 * k, 'sine'); break;
        case 'palo': GSON.palo(max(.4, k)); if ((e.f || 1) > .3) avviso('Palo!', '', '', 1); break;
        case 'salta': if (!mio || performance.now() - saltoA > 400) salta(k); break; case 'capriola': nota(500, 1900, .24, .15 * k, 'n'); nota(330, 620, .16, .08 * k, 'triangle'); break;
        case 'atterra': if ((e.f || 0) > .08) { nota(130, 52, .18, (.08 + e.f * .25) * k, 'sine'); nota(500, 120, .1, e.f * .14 * k, 'n'); if (mio && e.f > .4) buzz(15); } break;
        case 'urto': { const d = e.f || 0, v = mio || e.o === io; if (d < .1) break; nota(240, 66, .15, (.07 + d * .28) * (v ? 1 : k * .6), 'sine'); nota(1500, 220, .12, (.05 + d * .2) * (v ? 1 : k * .6), 'n'); if (v && d > .25 && e.o >= 0) buzz(round(14 + d * 36)); break; }
        case 'botto': GSON.botto(mio || e.by === io ? 1 : k); if (mio) { buzz([90, 40, 60]); avviso('Ti hanno fatto esplodere!', e.by >= 0 && nome(S, e.by) ? 'È stato ' + nomeA('', S, e.by) : '', 'male', 1.6, 2); } else if (e.by === io && io >= 0) { buzz(60); avviso('Hai fatto esplodere ' + nomeA('', S, e.p) + '!', '', 'bene', 1.6, 2); } break;
        case 'torna': if (mio) nota(300, 700, .25, .14, 'sine'); break;
        case 'benzina': if (mio) { if (e.g) [520, 780, 1170].forEach((f, i) => nota(f, f * 1.05, .1, .11, 'square', i * .05)); else nota(880, 1240, .07, .09, 'square'); } break;
        case 'vuoto': if (mio) { nota(190, 120, .12, .14, 'square'); vuotoT = .5; } break;
        case 'parata': nota(660, 990, .18, .1, 'triangle'); GSON.boato(.5); if (mio) { buzz(25); avviso('Parata!', '', 'bene', 1.3, 1); } else if (nome(S, e.p)) avviso('Parata ' + nomeA('di ', S, e.p), '', '', 1.3); break;
        case 'gol': if (S.fase !== 'gol' && M.S.fase !== 'gol') break; GSON.boato(3.2); GSON.fischio(.28); GSON.botto(.55); buzz(S.ult && M.me >= 0 && S.car[M.me].team === S.ult.t ? [50, 40, 50, 40, 120] : 60); av = null; coda = []; prendi(M); break;
        case 'oltre': GSON.fischio(.3); buzz([40, 40, 40]); break;
        case 'over': GSON.fischio(.22); GSON.fischio(.22, .34); GSON.fischio(.8, .68); GSON.boato(2.6); av = null; coda = []; buzz([40, 50, 90]); break;
      }
    } L.length = 0;
  }

  // ---- replay del gol. Si riparte da un'istantanea certa (M.snaps, una al secondo) e si rigiocano i comandi del registro: sono i fatti, non una previsione. Pochi tick a fotogramma, durante l'esultanza, per arrivarci senza scatti
  let rep = null; const PRIMA = 74; // tick da mostrare prima del tiro
  function prendi(M) {
    rep = null; const S = M.S, gol = S.tick - (GSIM.FESTA + RIPRESA - S.ft), suo = S.car[S.ult.p].tt, t0 = gol - suo < 170 ? suo : S.palla.tt, lungo = gol - t0 > 170, tiro = lungo ? gol - 14 : min(gol - 1, t0), L = M.snaps.filter(s => s.S.tick < tiro - 24 && s.S.fase !== 'gol'), s = L.filter(s => s.S.tick <= tiro - PRIMA).pop() || L[0]; if (!s) return; // chi è rientrato da poco può non avere un ricordo abbastanza vecchio: vede la ripresa larga
    const da = max(s.S.tick, tiro - PRIMA); rep = { S: GSIM.copy(s.S), da, tiro, gol, resto: 0, va: da, on: false, by: M.by, k: M.key }; const A = max(0, tiro - 10 - da), L0 = min(tiro + 12, gol) - (da + A), Z = max(0, gol - tiro - 12), v = lim((A + Z) / 105, .75, 1.9); rep.tappe = [[A, v], [L0, .38], [Z, v], [99, .55]]; // quanti tick e a che velocità: attorno al tiro si rallenta
  }
  const avanti = r => { if (r.S.fase !== 'via' || r.S.tick < r.gol) GSIM.step(r.S, r.by.get(r.S.tick) || []); };
  function gira(M, S, dt) { // vero quando il replay è sullo schermo
    const r = rep; if (!r) return false; if (S.fase !== 'gol' && M.S.fase !== 'gol' || S.over) { rep = null; return false; } if (!r.on) { for (let i = 0; i < 4 && r.S.tick < r.da; i++) { avanti(r); r.S.ev.length = 0; } if (S.ft > RIPRESA || S.fase !== 'gol' || r.S.tick < r.da) return false; r.on = true; G3.taglio(); nota(1400, 500, .22, .1, 'n'); return true; }
    // dove dev'essere il replay lo dice l'orologio della partita, non i fotogrammi: così anche un telefono lento arriva a vedere la palla entrare
    let e = RIPRESA - S.ft + M.frac, p = r.da; for (const [n, v] of r.tappe) { const q = min(n, e * v); p += q; e -= q / v; if (e <= 0) break; } r.va = max(r.va, p); for (let n = 0; r.S.tick < floor(r.va) && n < 30; n++) { avanti(r); eventi(M, r.S, r.S.ev, true); } r.resto = lim(r.va - r.S.tick, 0, 1); return true;
  }

  // ---- pulsanti e benzina
  const AVANTI = '<svg viewBox="0 0 40 40"><path d="M20 5l11 14h-7v15h-8V19H9z" fill="#fff" stroke="#1a1533" stroke-width="3" stroke-linejoin="round"/></svg>', LAB = { salto: 'Salto', turbo: 'Turbo', derapa: 'Derapa', vista: '' }, ctlE = $('g-ctl'), ctl = [...ctlE.querySelectorAll('.g-b')], T = Object.fromEntries(ctl.map(b => [b.dataset.k, b])), ben = $('g-ben');
  for (const b of ctl) { const k = b.dataset.k, u = mk('u'); if (k !== 'vista') u.append(G3.icon(k)); b.append(u, mk('span', LAB[k])); } T.turbo.append(mk('b'));
  let pulS = '', modoS = '', zonS = '';
  function zone() { const s = [W, H, GCOM.misura, GCOM.manca, T.turbo.offsetWidth].join(); if (s === zonS) return; zonS = s; game.classList.toggle('manca', !!GCOM.manca); game.style.setProperty('--z', [.86, 1, 1.14][GCOM.misura] * (H < 345 ? .88 : 1)); GCOM.zone(ctl.map(b => ({ k: b.dataset.k, x: b.offsetLeft + b.offsetWidth / 2, y: b.offsetTop + b.offsetHeight / 2, r: b.offsetWidth / 2 }))); } // misure della pagina, non dello schermo: valgono anche col telefono dritto
  function pulsanti(M, S, f) {
    const u = GCOM.usa; if (modoS !== u) { modoS = u; for (const m of ['mani', 'tasti', 'pad']) game.classList.toggle('m-' + m, m === u); zonS = ''; } zone(); const b = round(f.ben), inf = S.rule === 1, s = [b, f.tur, giu, GCOM.vista, vuotoT > 0].join(); if (s === pulS) return; pulS = s;
    for (const e of [T.turbo, ben]) { e.style.setProperty('--h', (inf ? 100 : b) + '%'); e.classList.toggle('poca', !inf && b < 12); e.classList.toggle('va', !!f.tur); e.classList.toggle('vuoto', vuotoT > 0); } put(T.turbo.lastChild, inf ? '∞' : String(b)); put(ben.firstChild, inf ? '∞' : String(b));
    for (const k in GCOM.BOT) T[k].classList.toggle('on', !!(giu & GCOM.BOT[k])); if (T.vista.dataset.v !== GCOM.vista) { T.vista.dataset.v = GCOM.vista; const u = T.vista.firstChild; if (GCOM.vista === 'palla') u.replaceChildren(G3.icon('palla')); else u.innerHTML = AVANTI; put(T.vista.lastChild, GCOM.vista === 'palla' ? 'Palla' : 'Avanti'); }
  }

  // ---- in alto: punteggio e orologio, e il mio compagno
  const punE = $('g-pun'), temE = $('g-tempo'), conE = $('g-con'); let punS = '';
  function alto(M, S) {
    const s = S.gol.join(); if (s !== punS) { const P = punS.split(','); punS = s; for (const t of [0, 1]) { const e = punE.querySelector('.g-q' + t); put(e, String(S.gol[t])); if (P[1] !== undefined && +P[t] !== S.gol[t]) { e.classList.remove('su'); void e.offsetWidth; e.classList.add('su'); } } }
    const r = max(0, ceil(S.resta / 60)), ult = S.fase === 'gioco' && r <= 10 && S.resta > 0 && !S.over; put(temE, S.over ? 'Fine' : floor(r / 60) + ':' + String(r % 60).padStart(2, '0')); punE.classList.toggle('dieci', ult); punE.classList.toggle('oltre', !!S.oltre && !S.over); if (ult && r !== dieci) { dieci = r; nota(r < 4 ? 1180 : 880, r < 4 ? 1180 : 880, .09, .15, 'square'); temE.style.animation = 'none'; void temE.offsetWidth; temE.style.animation = ''; } if (!ult) dieci = 0;
    const k = compagno(S); mostra(conE, k >= 0 && !les); if (k >= 0) { put(conE, nomeA('Con ', S, k)); conE.style.setProperty('--c', SQ[S.car[k].team]); }
  }

  // ---- sul canvas: nomi, freccia della palla, levetta
  const punto = (M, S, p, su, k = M.frac, er = M.err) => { const f = S.car[p], e = er && er[p] || [0, 0, 0]; return f && !f.ko ? G3.screen(f.pr[0] + (f.x - f.pr[0]) * k + e[0], f.pr[1] + (f.y - f.pr[1]) * k + e[1] + su, f.pr[2] + (f.z - f.pr[2]) * k + e[2]) : null; };
  const palla = (M, S, su = 0) => { const B = S.palla, e = M.err && M.err[S.car.length] || [0, 0, 0], k = M.frac; return G3.screen(B.pr[0] + (B.x - B.pr[0]) * k + e[0], B.pr[1] + (B.y - B.pr[1]) * k + e[1] + su, B.pr[2] + (B.z - B.pr[2]) * k + e[2]); };
  function nomi(M, S, io) { // il compagno sempre, gli altri quando sono vicini. Mai sopra la palla o la mia macchina
    const B = palla(M, S), R = palla(M, S, S.palla.r), me = S.car[io], L = [], q0 = io >= 0 && punto(M, S, io, .3); if (B.ok) { const r = max(12, abs(R.y - B.y)) + 6; st.taken.push({ x: B.x - r, y: B.y - r, w: r * 2, h: r * 2 }); } if (q0 && q0.ok) { const r = max(30, H * .13); st.taken.push({ x: q0.x - r * 1.2, y: q0.y - r * .9, w: r * 2.4, h: r * 1.7 }); }
    for (let p = 0; p < S.car.length; p++) if (p !== io) { const f = S.car[p], l = me ? hypot(f.x - me.x, f.z - me.z) : 24, am = me && f.team === me.team, q = (am || l < 60) && punto(M, S, p, 1.9); if (q && q.ok && q.x > 0 && q.x < W && q.y > 20 && q.y < H) L.push({ p, l, q, am, t: f.team }); } L.sort((a, b) => b.am - a.am || a.l - b.l);
    for (const { p, l, q, am, t } of L) { const n = nome(S, p), z = round(max(15, 21 - l * .1)), g = st.claim(n, q.x, q.y, z, 0); if (!g || abs(g.d) > 24 || abs(g.x - q.x) > 30) continue; c.globalAlpha = am ? 1 : lim((66 - l) / 14, .25, 1); st.label(n, g.x, q.y + g.d, z, SQ[t]); c.globalAlpha = 1; }
  }
  function freccia(M, S, dt) { // la palla è fuori vista: una freccia sul bordo dice da che parte sta
    const q = palla(M, S), via = !q.ok || q.x < 4 || q.x > W - 4 || q.y < 2 || q.y > H - 2; fuori = via ? fuori + dt : 0; if (fuori < .12) return; const { dx, dy } = q, hx = W / 2 - 46, h0 = H / 2 - 96, h1 = H / 2 - 40, k = min(hx / max(.001, abs(dx)), (dy < 0 ? h0 : h1) / max(.001, abs(dy))), x = W / 2 + dx * k, y = H / 2 + dy * k, a = atan2(dy, dx);
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(36, 0); c.lineTo(17, -15); c.lineTo(17, 15); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#ffcf3d'; c.fill(); c.rotate(-a); c.beginPath(); c.arc(0, 0, 16, 0, 7); c.lineWidth = 5; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.fillStyle = INK; c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(sin(i * 1.2566) * 7, -cos(i * 1.2566) * 7); c.fill(); c.restore(); st.taken.push({ x: x - 24, y: y - 24, w: 48, h: 48 });
  }
  function levetta(attesa) {
    if (GCOM.usa !== 'mani') return; const p = GCOM.dito, r = GCOM.raggio, s = GCOM.manca ? -1 : 1, x = p ? p.x0 : W / 2 - s * (W / 2 - 112), y = p ? p.y0 : H - 92; let dx = p ? p.x - p.x0 : 0, dy = p ? p.y - p.y0 : 0; const l = hypot(dx, dy); if (l > r) { dx *= r / l; dy *= r / l; } c.save(); c.translate(x, y); c.globalAlpha = p ? .95 : attesa ? .85 : .6;
    c.beginPath(); c.arc(0, 0, r + 8, 0, 7); c.fillStyle = 'rgba(11,14,24,.38)'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#0b0e1899'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffffffd0'; c.stroke(); c.fillStyle = '#fff'; const F = GCOM.guida === 'volante' ? [1, 3] : [0, 1, 2, 3]; if (!p) for (const i of F) { c.save(); c.rotate(i * PI / 2); c.beginPath(); c.moveTo(0, -r - 1); c.lineTo(7, -r + 9); c.lineTo(-7, -r + 9); c.fill(); c.restore(); }
    if (p && GCOM.forza) { const a = atan2(dy, dx); c.beginPath(); c.arc(0, 0, r + 8, a - .42, a + .42); c.lineWidth = 7; c.strokeStyle = '#ffcf3d'; c.stroke(); } c.beginPath(); c.arc(dx, dy, 25, 0, 7); c.fillStyle = p ? '#fff' : '#ffffffc0'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore();
  }

  // ---- gol: nome, velocità, assist
  const golE = $('g-gol'); let golS = '';
  function gol(M, S, on) { // durante l'esultanza grande e in alto, durante il replay una riga in basso
    const u = S.ult, si = !S.over && (rep && rep.on || S.fase === 'gol' && M.S.fase === 'gol') && u; mostra(golE, si); if (!si) { golS = ''; return false; } const s = [u.p, u.as, u.v, u.t, on].join(); if (s === golS) return true; golS = s; const io = M.me, n = nome(S, u.p), auto = u.auto || u.p >= 0 && S.car[u.p].team !== u.t, mio = u.p === io && io >= 0;
    golE.textContent = ''; golE.className = on ? 'film' : ''; golE.style.setProperty('--c', ['#1767d8', '#d85a00'][u.t]); if (on) golE.append(mk('em', 'Replay')); else golE.append(mk('strong', auto ? 'Autogol!' : 'Gol!')); const t = mk('span'), chi = n ? auto ? on ? 'Autogol ' + (mio ? 'tuo' : nomeA('di ', S, u.p)) : 'L’ultimo a toccarla: ' + (mio ? 'tu' : n) : mio ? 'Hai segnato tu' : n : 'La squadra ' + SQN[u.t]; t.append(mk('b', chi + (u.v ? ', ' + u.v + ' km/h' : ''))); if (u.as >= 0 && !auto) t.append(mk('i', u.as === io ? 'Assist tuo' : 'Assist ' + nomeA('di ', S, u.as))); golE.append(t); return true;
  }

  // ---- fine: risultato e numeri di ognuno
  const fineE = $('g-fine'); let fineS = ''; function fine(M, S) {
    mostra(fineE, S.over); if (!S.over || fineS) return; fineS = '1'; const io = M.me, w = S.tie ? -1 : S.gol[0] > S.gol[1] ? 0 : 1, won = io >= 0 && S.car[io].team === w, due = S.mode === 't', t = S.tie ? 'Pareggio' : io < 0 ? due ? 'Vince la squadra ' + SQN[w] : 'Vince ' + nm[w] : won ? due ? 'Avete vinto!' : 'Hai vinto!' : due ? 'Avete perso' : 'Ha vinto ' + nm[w]; if (won) [523, 659, 784, 1047].forEach((n, i) => nota(n, n, i === 3 ? .5 : .15, .15, 'square', 1.2 + i * .13));
    fineE.textContent = ''; const r = mk('div', undefined, 'g-ris'); for (const k of [0, 1]) { const b = mk('b', S.gol[k], 'g-q' + k); r.append(b); } r.insertBefore(mk('span', 'a'), r.lastChild); fineE.append(mk('h2', t), r); const tab = mk('div', undefined, 'g-num'); tab.append(mk('small', ''), ...['Gol', 'Assist', 'Parate', 'Tocchi'].map(s => mk('small', s)));
    S.st.map((_, i) => i).sort((a, b) => S.car[a].team - S.car[b].team || S.st[b].g - S.st[a].g).forEach(i => { const q = S.st[i], n = mk('span', i === io ? 'Tu' : nm[i]); n.style.setProperty('--c', SQ[S.car[i].team]); tab.append(n, ...[q.g, q.a, q.p, q.t].map(v => mk('b', v || '–'))); }); fineE.append(tab); const v = S.st.map((q, i) => [q.v || 0, i]).sort((a, b) => b[0] - a[0])[0]; if (v && v[0] > 0) fineE.append(mk('p', 'Tiro più forte: ' + (v[1] === io ? 'il tuo' : nm[v[1]]) + ', ' + round(v[0]) + ' km/h'));
  }

  // ---- lezione guidata: cinque passi da soli in campo. Gira solo in locale, per questo può ritoccare lo stato
  const howE = $('g-how'), dire = (a, b) => { const d = mk('div'); d.append(mk('strong', a), mk('p', b)); return d; }; let les = null, chiesta = false; const modo = () => ({ mani: 0, tasti: 1, pad: 2 })[GCOM.usa];
  const posa = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; o.vx = o.vy = o.vz = 0; o.pr = o.pr.slice(); o.pr[0] = x; o.pr[1] = y; o.pr[2] = z; }, suolo = S => S.car[0].pr[1], qui = S => { const f = S.car[NET.match.me], B = S.palla; B.wx = B.wy = B.wz = 0; return { f, B, C: GSIM.campo(S.map, S.rule) }; };
  function metti(S, z, zp, xp = 0) { const { f, B } = qui(S); posa(f, 0, les.y, z); Object.assign(f, { fx: 0, fy: 0, fz: 1, ux: 0, uy: 1, uz: 0, v: 0, ko: 0, cap: 0, ter: 1, salti: 2, gi: 0, aria: 0 }); B.tocco = B.mira = -1; f.pr = [0, les.y, z, 0, 0, 1, 0, 1, 0]; posa(B, xp, B.r, zp); G3.taglio(); } // la mia macchina in asse col campo e la palla davanti
  const alta = S => { const { f, B, C } = qui(S), t = 2, h = 3.3, z = lim(f.z + 4, -C.L / 2 + 8, C.L / 2 - 10), y = B.r + .5, g = C.palla.g; posa(B, f.x * .4, y, z + 9 > C.L / 2 - 4 ? z - 9 : z + 9); B.vz = (z - B.z) / t; B.vx = (f.x - B.x) / t; B.vy = (h - y) / t + g * t / 2; les.lancio = 0; }; // un pallone a parabola che arriva davanti alla macchina, all'altezza giusta per saltarci contro
  const LES = [
    { s: 'Vai sulla palla', d: () => GCOM.guida === 'volante' ? ['Levetta: in su il gas, di lato lo sterzo, in giù la retromarcia. Tocca la palla.', 'W o freccia su per il gas, A e D per sterzare. Tocca la palla.', 'Levetta per sterzare, grilletto destro per il gas. Tocca la palla.'] : ['Appoggia il pollice sinistro e spingi in su: la macchina va dove punti. Tocca la palla.', 'Tieni premuto W o la freccia su: la macchina va verso la palla. Toccala.', 'Spingi la levetta in su: la macchina va dove punti. Tocca la palla.'], inizio: S => metti(S, -16, 0), ev: (e, io) => e.e === 'tocca' && e.p === io },
    { s: 'Spingila in porta', d: () => ['La porta davanti a te è quella da attaccare. Spingici dentro la palla.'], inizio: S => { const { C } = qui(S); metti(S, C.L / 2 - 27, C.L / 2 - 15); }, ev: (e, io, S) => e.e === 'gol' && S.ult && S.ult.t === S.car[io].team, ogni: S => { const { f, B, C } = qui(S); if (S.fase === 'gioco' && f.z > B.z + 9 && B.z < 4) metti(S, C.L / 2 - 27, C.L / 2 - 15); } },
    { s: 'Salta e fai la capriola', k: ['salto'], d: () => ['Premi Salto, poi subito un’altra volta con la levetta in avanti. È il tiro più forte.', 'Premi Spazio, poi subito un’altra volta tenendo W. È il tiro più forte.', 'Premi A, poi subito un’altra volta con la levetta in avanti. È il tiro più forte.'], inizio: S => metti(S, -14, 6), ev: (e, io) => e.e === 'capriola' && e.p === io },
    { s: 'Usa il turbo', k: ['turbo'], d: () => ['Tieni premuto Turbo. I cristalli gialli ti ridanno la benzina.', 'Tieni premuto Maiusc, oppure L. I cristalli gialli ti ridanno la benzina.', 'Tieni premuto B. I cristalli gialli ti ridanno la benzina.'], n: 1.5, inizio: S => { const { C } = qui(S); metti(S, -C.L / 2 + 8, C.L / 2 - 14); S.car[NET.match.me].ben = 100; }, ogni: (S, dt) => { const f = S.car[NET.match.me]; if (f.tur) les.n += dt; if (f.ben < 5 && f.ter) f.ben = 50; } },
    { s: 'Prova una palla alta', k: ['salto', 'turbo'], d: () => ['Quando la palla scende davanti a te, salta e colpiscila in aria. Col turbo voli più su.'], inizio: S => { metti(S, -8, 20); alta(S); }, ev: (e, io, S) => e.e === 'tocca' && e.p === io && (!S.car[io].ter || e.y > S.palla.r + 1.1), ogni: (S, dt) => { const { f, B, C } = qui(S); f.ben = max(f.ben, 40); if (B.y < B.r + .3) les.lancio += dt; if (les.lancio > 1.6 && f.ter) { if (abs(f.z) > C.L / 2 - 14) metti(S, -8, 20); alta(S); } } }
  ];
  function passo(S) {
    les = { i: les.i + 1, n: 0, t: 0, da: 0, tk: S.tick, y: les.y ?? suolo(S), lancio: 0 }; const q = LES[les.i]; for (const b of ctl) b.classList.toggle('guarda', !!q && !!q.k && q.k.includes(b.dataset.k)); if (!q) { store.set('lesG', 1); les.fine = 2.4; howE.hidden = true; avviso('Sei pronto!', 'Ora gioca davvero', 'oro', 2.4, 5); [523, 659, 784, 1047].forEach((n, i) => nota(n, n, .2, .16, 'square', i * .11)); return; }
    if (les.i) nota(700, 1200, .18, .14, 'square'); S.fase = 'gioco'; S.ft = 0; S.turn.ph = 'play'; q.inizio(S); scheda();
  }
  function scheda() { const q = LES[les.i], b = mk('button', les.i === LES.length - 1 ? 'Finisci' : 'Salta'), d = q.d(); b.onclick = () => passo(NET.match.S); les.m = modo() + GCOM.guida; howE.className = 'how les'; howE.textContent = ''; howE.append(mk('em', les.i + 1 + ' di ' + LES.length), dire(q.s, d[modo()] || d[0]), b); howE.hidden = false; }
  function lezione(M, S, e, dt) { // vero quando è finita. Il tempo è quello del gioco, non dei fotogrammi: uguale anche su un telefono lento
    const q = LES[les.i]; if (e) { if (q && q.ev && !les.t && !les.fine && q.ev(e, M.me, S)) { les.t = e.e === 'gol' ? 1.5 : .9; if (e.e !== 'gol') avviso('Bravo!', '', 'bene', .8, 2); } return; } dt = (S.tick - les.tk) / 60; les.tk = S.tick; if (les.fine) { if ((les.fine -= dt) <= 0) { les = null; GBOT.fermo = 0; APP.learned('g'); return true; } return; } if (les.m !== modo() + GCOM.guida) scheda();
    S.resta = max(S.resta, GSIM.TEMPO || 10800); S.gol[0] = S.gol[1] = 0; S.oltre = 0; for (const o of S.car) if (o.p !== M.me) { const C = GSIM.campo(S.map, S.rule); posa(o, C.W / 2 - 8, les.y, 9 - C.L / 2); } // il bot resta in un angolo, alle spalle
    if (S.fase !== 'gioco' && !les.t) { if (S.fase === 'gol' && S.ft > 80) return; S.fase = 'gioco'; S.ft = 0; q.inizio(S); } // gol nella porta sbagliata: si rimette la palla
    if (q.ogni && !les.t) q.ogni(S, dt); if (q.n && les.n >= q.n && !les.t) { les.t = .9; avviso('Bravo!', '', 'bene', .8, 2); } if (les.i === 4 && les.da > 5) howE.classList.add('corta'); if ((les.da += dt) > 22) howE.querySelector('button').classList.add('y'); if (les.t && (les.t -= dt) <= 0) passo(S);
  }
  let howM = -1; function primeVolte(M) { const n = store.get('howG', 0); howE.hidden = true; if (les || n > 1 || M.me < 0) return; store.set('howG', n + 1); howT = 6; howM = -1; }
  function consigli(M, dt, aspetta) { // le prime due volte, prima del 3-2-1
    if (howT <= 0) return; if (!aspetta) { howT = 0; howE.hidden = true; return; } howT -= dt; if (NET.local && howT > 0) { const S = M.S; S.ft = max(S.ft, 190); if (S.turn.ph === 'intro') S.turn.t = max(S.turn.t, S.ft); } const m = modo(); if (m === howM) return; howM = m; howE.className = 'how due'; howE.textContent = ''; const v = GCOM.guida === 'volante';
    howE.append(dire([GCOM.manca ? 'Pollice destro' : 'Pollice sinistro', 'Per muoverti', 'Levetta sinistra'][m], [v ? 'La levetta: di lato sterzi, in su il gas, in giù la retromarcia.' : 'La levetta: la macchina va dove punti. In su vai verso la palla.', v ? 'W gas, S retromarcia, A e D sterzo. C cambia vista.' : 'W, A, S, D o le frecce: vai dove punti. W va verso la palla. C cambia vista.', v ? 'Sterzi; gas e retromarcia coi grilletti. Y cambia vista.' : 'La macchina va dove punti. Y cambia vista.'][m]),
      dire(['Salto e Turbo', 'Spazio e Maiusc', 'A e B'][m], ['Salto due volte fa la capriola, il tiro più forte. Col Turbo in aria voli.', 'Spazio salta, due volte fa la capriola: il tiro più forte. Maiusc è il turbo, Q derapa.', 'A salta, due volte fa la capriola: il tiro più forte. B è il turbo, X derapa.'][m])); mostra(howE, true);
  }

  // ---- un fotogramma
  function inizia(M) {
    const S = M.S; st.fresh(); inv = { a: 0, b: 144, t: 0 }; giu = 0; endAt = howT = viaT = fuori = dieci = vuotoT = 0; av = null; coda = []; rep = null; punS = pulS = modoS = avS = golS = fineS = zonS = vista = ''; fase = S.fase; segui = 0; les = chiesta && NET.local ? { i: -1 } : null; chiesta = false; GBOT.fermo = les ? 1 : 0; for (const b of ctl) b.classList.remove('guarda'); nm = M.pl.map(i => NET.t.pl[i].n.replace(/^Bot /, ''));
    tre = G3.mount(game); G3.size(VIEW.w, VIEW.h); G3.load(S.map, S.rule); G3.cars(S); if (S.rule && NET.local && !les) setTimeout(() => APP.toast('Regola: ' + GSIM.RULES[S.rule].name + '. ' + GSIM.RULES[S.rule].info), 1200); game.classList.toggle('lez', !!les); mostra(howE, false); mostra(golE, false); mostra(fineE, false); if (les) passo(S); else primeVolte(M);
  }
  function frame(now) {
    requestAnimationFrame(frame); const M = NET.match, dt = min(.05, (now - last) / 1000); last = now; if (!M || game.hidden || M.G.id !== 'g') return; GCOM.apri(true); let S = M.V || M.S; const id = M.key + '.' + M.me; if (key !== id) { key = id; inizia(M); } guida(M, S, dt, now); NET.advance(); st.time += dt; st.fit(); W = st.W; H = st.H; G3.size(W, H); S = M.V || M.S;
    const io = M.me, me = S.car[io]; if (les && lezione(M, S, null, dt)) return; eventi(M, S, M.ev); M.G.smorza(M, dt); vuotoT -= dt; viaT -= dt;
    if (fase !== S.fase) { if (fase === 'via' && S.fase === 'gioco' && !les) { viaT = .8; GSON.fischio(.55); buzz(40); } if (fase === 'gol' && S.fase !== 'gol') { rep = null; G3.taglio(); } fase = S.fase; }
    const film = gira(M, S, dt), attesa = S.fase === 'via', griglia = attesa && S.ft > 180 && S.turn.ph === 'intro', chi = io >= 0 ? io : segui - 1, v = film ? 'replay' : S.over ? 'fine' : griglia ? 'griglia' : io < 0 && !segui || S.fase === 'gol' && S.ft <= RIPRESA && !les ? 'replay' : GCOM.vista; if (vista && v !== vista && (film || vista === 'replay' || v === 'fine' || v === 'replay')) G3.taglio(); vista = v;
    if (film) G3.draw(rep.S, rep.resto, dt, { me: rep.S.ult ? rep.S.ult.p : M.S.ult ? M.S.ult.p : -1, err: null, vista: v }); else G3.draw(S, M.frac, dt, { me: chi, err: M.err, vista: v, lato: v === 'fine' ? -.24 : 0 }); // lato: alla fine la macchina sta a sinistra del riquadro coi numeri
     GSON.suona(S, film || chi < 0 ? null : S.car[chi], { turbo: chi === io && giu & 2 && !ferma(S) && !me.ko && me.ben > 0 && !me.cap, ferma: S.over || S.fase === 'gol' && S.ft <= RIPRESA, fuori: S.fase === 'gioco' });
    const fermo = griglia || film || S.over || S.fase === 'gol' && S.ft <= RIPRESA && !les; game.classList.toggle('watch', io < 0); game.classList.toggle('fermo', !!fermo); st.flags(); if (me) pulsanti(M, S, me); alto(M, S); const g = gol(M, S, film || S.fase === 'gol' && S.ft <= RIPRESA); fine(M, S); consigli(M, dt, griglia);
    // 3-2-1, avvisi
    const n = attesa && S.ft <= 180 && !les ? ceil(S.ft / 60) : 0, sem = $('g-sem'), oro = S.oltre && n > 1, sn = oro ? '' : n ? String(n) : viaT > 0 ? 'Via!' : ''; mostra(sem, sn); // prima del «prossimo gol vince» la scritta vale più del 3 e del 2
    if (oro && n !== conta) nota(440, 440, .15, .17, 'square'); conta = n; if (sn && sem.textContent !== sn) { sem.textContent = sn; sem.className = n ? '' : 'via'; sem.style.animation = 'none'; void sem.offsetWidth; sem.style.animation = ''; if (n) { nota(440, 440, .15, .17, 'square'); buzz(12); } } if (!sn) sem.textContent = '';
    const b = NET.seeking ? 'Mi ricollego agli altri…' : NET.lost && !NET.host ? 'Chi ospita non risponde: tra poco si continua' : M.quiet ? 'Recupero la partita…' : !tre ? 'Il 3D non parte su questo telefono' : '', bE = $('g-big'), k = compagno(S); put(bE, b); const altri = io >= 0 ? S.car.filter(q => q.team !== S.car[io].team).map(q => nomeA('', S, q.p)) : [];
    avvisi(dt, oro ? { s: 'Prossimo gol vince', sotto: 'Al massimo un minuto e mezzo', cls: 'oro' } : me && me.ko ? { s: 'Torni tra ' + ceil(me.ko / 60), sotto: '', cls: 'male' } : griglia && howT <= 0 ? { s: GSIM.MAPS[S.map].name, sotto: io < 0 ? '' : 'Sei ' + (me.team ? 'arancio' : 'blu') + (k >= 0 ? ', ' + nomeA('con ', S, k) : '') + ', contro ' + altri.join(' e '), cls: io < 0 ? '' : 'q' + me.team } : null, b || sn || g || S.over); const sg = $('g-segui'); mostra(sg, io < 0 && !film && !S.over && !attesa); if (io < 0) put(sg, segui ? 'Segui ' + nomeA('', S, segui - 1) + '. Tocca per cambiare' : 'Ripresa larga. Tocca per seguire una macchina');
    // canvas: prima si dichiara cosa è occupato, poi nomi, freccia e levetta
    c.clearRect(0, 0, W, H); st.areas('', box => { for (const e of $('g-hud').children) if (!e.classList.contains('sp')) box(e, $('g-hud').offsetLeft, $('g-hud').offsetTop); for (const e of [avE, sem, howE, golE, fineE, sg]) box(e); box(punE, 0, 0, true); box($('toast'), 0, 0, true); if (b) box(bE); if (io >= 0 && !fermo) for (const e of ctl) box(e); });
    if (!S.over && !film && !griglia) { nomi(M, S, chi); if (io >= 0 && S.fase !== 'gol' || segui) freccia(M, S, dt); } st.balloons(p => { const q = !film && S.car[p] && punto(M, S, p, 2.2); return q && q.ok ? { x: q.x, y: q.y } : null; }); if (io >= 0 && !fermo) levetta(attesa || !!les);
    if (M.S.over) { endAt = endAt || now; if (now - endAt > 7000) { endAt = 0; GCOM.apri(false); APP.finished(M.key); } }
  }
  const eco = STAGE.all[STAGE.all.length - 1], dillo = eco.say; eco.say = (k, i) => { const M = NET.match, S = M && (M.V || M.S), q = S && !(rep && rep.on) && S.car[k] && punto(M, S, k, 2.2); if (q && q.ok && q.x > 0 && q.x < W && q.y > 0 && q.y < H) dillo(k, i); else avviso((nm[k] || '') + ': ' + STAGE.SAY[i], '', '', 1.8); }; // chi è fuori dallo schermo parla negli avvisi
  requestAnimationFrame(frame);
  // Guardiano: fuori dalla partita niente suoni e mani via
  const guardia = () => { const M = NET.match, g = !!(M && M.G.id === 'g' && !game.hidden); if (!g || document.hidden || SOUND.mute()) GSON.zitto(); if (!g) { GCOM.apri(false); if (les) { les = null; GBOT.fermo = 0; } } }; setInterval(guardia, 150); document.addEventListener('visibilitychange', guardia); addEventListener('pagehide', () => GSON.zitto());
  return { st, learn() { chiesta = true; NET.train(1, 'g', 'd', true); }, get les() { return les; }, get rep() { return rep; }, get inviato() { return inv; }, get vista() { return vista; }, get avviso() { return avE.hidden ? '' : avE.textContent; } };
})();

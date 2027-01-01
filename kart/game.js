// Covo Kart, i suoni: tutti sintetizzati. Un motore che sale con la velocità, quello degli altri più piano con la distanza, le gomme in derapata, la carica che sale.
const KSON = (() => {
  const { min, max, abs, hypot } = Math; let ac = null, su = null, N = null, rumore = null, vivo = false, turno = 0;
  const muto = () => SOUND.mute();
  function monta() { // i suoni continui: girano sempre, si alza e si abbassa solo il volume
    const fonte = (tipo, f) => { const o = ac.createOscillator(); o.type = tipo; o.frequency.value = f; o.start(); return o; }, vol = (v = 0) => { const g = ac.createGain(); g.gain.value = v; return g; }, filtro = (tipo, f, q = 1) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; }, soffio = () => { const s = ac.createBufferSource(); s.buffer = rumore; s.loop = true; s.start(); return s; };
    su = ac.createDynamicsCompressor(); const tutto = vol(0); su.connect(tutto).connect(ac.destination); N = { tutto };
    { const a = fonte('sawtooth', 70), b = fonte('square', 35), l = filtro('lowpass', 500, 2), g = vol(), h = vol(.5); a.connect(l); b.connect(h).connect(l); l.connect(g).connect(su); N.io = { a, b, l, g }; }
    N.altri = [0, 1, 2].map(i => { const a = fonte('sawtooth', 60 + i * 7), l = filtro('lowpass', 420), g = vol(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; a.connect(l).connect(g); if (p) g.connect(p).connect(su); else g.connect(su); return { a, g, p }; });
    const fruscio = (tipo, f, q) => { const s = soffio(), b = filtro(tipo, f, q), g = vol(); s.connect(b).connect(g).connect(su); return { b, g }; }; N.gomme = fruscio('bandpass', 1500, 3); N.erba = fruscio('lowpass', 300, 1); N.aria = fruscio('bandpass', 700, .6);
    { const a = fonte('triangle', 300), g = vol(); a.connect(g).connect(su); N.carica = { a, g }; }
  }
  function sveglia() { // dentro un tocco o un tasto: prima il browser non lascia suonare
    if (muto()) return; if (!ac) { if (!NET.match || NET.match.G.id !== 'k') return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); rumore = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; monta(); } catch { ac = null; return; } } if (ac.state !== 'running' && vivo) ac.resume().catch(() => {});
  }
  for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, () => { sveglia(); setTimeout(sveglia, 0); }, true); // setTimeout: la partita nasce subito dopo il tocco che la comincia
  const va = (p, v, t = .05) => p.setTargetAtTime(v, ac.currentTime, t);
  function nota(f0, f1, t, vol = .15, tipo = 'triangle', dopo = 0) { // un suono breve: come SOUND.play, ma si può mettere in fila
    if (!ac || !vivo || muto() || ac.state !== 'running' || vol < .004) return; const g = ac.createGain(), n = ac.currentTime + dopo; g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(vol, n + .006); g.gain.exponentialRampToValueAtTime(.001, n + t); g.connect(su);
    if (tipo === 'n') { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = rumore; b.type = 'lowpass'; b.frequency.setValueAtTime(f0, n); b.frequency.exponentialRampToValueAtTime(f1, n + t); s.connect(b).connect(g); s.start(n, Math.random() * .4, t + .05); } else { const o = ac.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); o.connect(g); o.start(n); o.stop(n + t + .02); }
  }
  const USA = { t: k => { nota(300, 1500, .5, .16 * k, 'sawtooth'); nota(900, 3000, .5, .2 * k, 'n'); }, b: k => nota(700, 260, .2, .18 * k, 'sine'), p: k => { nota(200, 110, .22, .28 * k, 'sine'); nota(1200, 300, .15, .14 * k, 'n'); }, r: k => { nota(500, 2200, .55, .22 * k, 'n'); nota(180, 700, .5, .12 * k, 'sawtooth'); }, s: k => { nota(420, 840, .3, .2 * k, 'sine'); nota(630, 1260, .35, .12 * k, 'sine', .08); }, i: k => { nota(260, 90, .3, .26 * k, 'sine'); nota(700, 200, .25, .16 * k, 'n'); }, f: k => { nota(5000, 200, .7, .34 * k, 'n'); nota(1400, 60, .5, .14 * k, 'sawtooth'); }, g: k => [392, 523, 659, 784, 1047].forEach((f, i) => nota(f, f, .16, .15 * k, 'square', i * .07)) };
  return {
    sveglia, nota, usa(t, k) { if (USA[t]) USA[t](k); },
    suona(S, f, io) { // a ogni fotogramma: f = chi si guarda, io = guido io?
      if (!ac || muto() || document.hidden) return; if (!vivo) { vivo = true; if (ac.state !== 'running') ac.resume().catch(() => {}); } va(N.tutto.gain, .9, .08); const v = abs(f.v), via = S.turn.ph !== 'intro', marcia = v < 9 ? v / 9 : v < 17 ? .45 + (v - 9) / 8 * .5 : .6 + (v - 17) / 14 * .55, giri = via ? 62 + marcia * 92 + (f.turbo ? 34 : 0) + (f.aria > 8 ? 26 : 0) : 58 + Math.sin(performance.now() / 90) * 3; // tre marce: la nota sale, scende e risale
      va(N.io.a.frequency, giri, .05); va(N.io.b.frequency, giri / 2 * 1.006, .05); va(N.io.l.frequency, 320 + marcia * 620 + (f.turbo ? 700 : 0), .08); va(N.io.g.gain, f.cad ? 0 : (via ? .05 + marcia * .035 : .05) * (f.ko ? .5 : 1), .08);
      va(N.gomme.g.gain, f.der && !f.aria ? .07 : f.ko > 0 ? .08 : abs(f.st) > .85 && v > 17 && !f.aria ? .018 : 0, .05); va(N.gomme.b.frequency, 1250 + abs(f.st) * 500, .1); va(N.erba.g.gain, f.fuori && !f.aria ? min(.3, v * .02) : 0, .06); va(N.aria.g.gain, f.turbo || f.fur ? .09 : f.aria > 10 ? .05 : 0, .1);
      const C = KSIM.CARICA || [48, 102, 168]; va(N.carica.g.gain, io && f.der && f.car > 6 ? .022 + f.liv * .008 : 0, .05); va(N.carica.a.frequency, 240 + min(1, f.car / C[2]) * 420 + f.liv * 60 + Math.sin(performance.now() / 22) * f.liv * 9, .04);
      if (turno++ % 3 === 0) { const L = S.kar.filter(o => o !== f && !o.cad).map(o => { const x = o.x - f.x, z = o.z - f.z; return { o, l: hypot(x, z), d: -x * f.hz + z * f.hx }; }).sort((a, b) => a.l - b.l); N.altri.forEach((q, i) => { const a = L[i]; va(q.g.gain, a && via ? .05 * max(0, 1 - a.l / 38) ** 2 : 0, .1); if (!a) return; va(q.a.frequency, 58 + abs(a.o.v) * 4.2 + i * 6, .08); if (q.p) va(q.p.pan, max(-.8, min(.8, a.d / 9)), .1); }); }
    },
    zitto() { if (!vivo) return; vivo = false; if (!ac) return; va(N.tutto.gain, 0, .03); setTimeout(() => { if (!vivo && ac.state === 'running') ac.suspend().catch(() => {}); }, 250); },
    get stato() { return ac ? { stato: ac.state, vivo, motore: N.io.g.gain.value, giri: N.io.a.frequency.value } : null; }
  };
})();

// Covo Kart, la partita sullo schermo. Le regole stanno in sim.js, la scena 3D in draw.js (K3), chi guida in volante.js (KVOL): qui ci sono comandi in rete, scritte, avvisi, classifica e lezione.
// Regola di casa: chi corre guarda la strada. Un avviso alla volta, in alto; i pulsanti sotto i pollici; niente scritte sopra il kart.
const KGAME = (() => {
  const { min, max, abs, floor, ceil, round, sin, cos, PI, exp, hypot } = Math, game = $('k-game'), cv = $('k-cv'), INK = '#0b0e18', TPS = KSIM.TPS, put = (e, s) => { if (e.textContent !== s) e.textContent = s; }, mostra = (e, si) => { if (e.hidden === !!si) e.hidden = !si; }, nota = KSON.nota;
  const st = STAGE({ cv, root: game, canZoom: () => false, cancel() {}, ink: INK, font: "'Barlow Condensed','Arial Narrow',sans-serif", bold: 800, floor: () => -99, sprite() {} }), c = st.c, buzz = n => { if (navigator.vibrate) try { navigator.vibrate(n); } catch {} };
  let key = '', last = 0, W = 0, H = 0, endAt = 0, nm = [], guarda = 0, tic = 0, contro = 0, viaT = 0, fermoT = 0, howT = 0, tre = false;
  const tempo = t => { const q = max(0, round(t / TPS * 100)), m = floor(q / 6000), s = floor(q / 100) % 60; return m + ':' + String(s).padStart(2, '0') + ',' + String(q % 100).padStart(2, '0'); }, colore = f => K3.COL[+f.s[2]] || '#fff', nome = f => f.cpu ? (KSIM.PILOTI && KSIM.PILOTI[f.s[1]] || { name: 'Comparsa' }).name : nm[f.p];

  // ---- comandi: i pulsanti partono subito, il volante al più 15 volte al secondo e solo se cambia. Mani via appena si arriva, si esce o la pagina va dietro
  let inv = { a: 0, b: 0, t: 0 }; function manda(a, b, now) { if (a === inv.a && (b === inv.b || now - inv.t < 67)) return; inv = { a, b, t: now }; NET.act(a || b ? 1 : 0, a, b); }
  const mia = () => { const M = NET.match; return M && M.G.id === 'k' && M.me >= 0 && !game.hidden ? M : null; };
  function guida(M, S, dt, now) {
    const q = KVOL.leggi(dt); if (M.me < 0) return; const f = S.kar[M.me], T = S.turn; if (S.over || f.fine || M.quiet) return manda(0, 0, now); if (T.ph === 'intro' && T.t > 180 && !les) return; manda(q.a, q.b, now);
  }
  KVOL.lasciato = () => { const M = mia(); if (M && (inv.a || inv.b)) { inv = { a: 0, b: 0, t: performance.now() }; if (!M.S.over) NET.act(0, 0, 0); } }; KVOL.avviso = s => APP.toast(s);
  const tocca = $('k-tocca'), ctl = [...$('k-ctl').children], cambia = n => { const M = NET.match; if (M && M.me < 0) guarda = (guarda + n + M.S.n) % M.S.n; };
  tocca.addEventListener('pointerdown', e => { e.preventDefault(); st.hideSays(); if (NET.match && NET.match.me < 0) return cambia(1); if (e.pointerType !== 'mouse') KVOL.mani(); const p = VIEW.pt(e); if (e.pointerType === 'mouse' || p.x > VIEW.w * .6) return; if (KVOL.dito(e, 'giu')) try { tocca.setPointerCapture(e.pointerId); } catch {} }); tocca.addEventListener('pointermove', e => KVOL.dito(e, 'va')); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) tocca.addEventListener(k, e => KVOL.dito(e, 'su'));
  for (const b of ctl) { b.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType !== 'mouse') KVOL.mani(); KVOL.premi(b.dataset.k, true, e.pointerId); try { b.setPointerCapture(e.pointerId); } catch {} const M = mia(), S = M && (M.V || M.S); if (S) guida(M, S, 0, performance.now()); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, e => KVOL.premi(b.dataset.k, false, e.pointerId)); b.addEventListener('contextmenu', e => e.preventDefault()); }
  for (const e of [tocca, $('k-ctl')]) for (const k of ['touchstart', 'touchmove']) e.addEventListener(k, q => { if (q.cancelable) q.preventDefault(); }, { passive: false }); // niente lente, zoom o scorrimento sotto i pollici
  $('k-esci').onclick = () => APP.quit(); $('k-drit').onclick = () => { if (KVOL.raddrizza()) { avviso('Volante raddrizzato', '', '', 1); buzz(15); } };
  const senS = $('k-sens'), dimmi = () => { senS.textContent = 'Sensibilità ' + ['bassa', 'media', 'alta'][KVOL.sens()]; }; senS.onclick = () => { KVOL.sens((KVOL.sens() + 1) % 3); dimmi(); buzz(15); }; // solo da soli: si prova e si cambia senza uscire

  // ---- avvisi: uno alla volta. Chi conta di più passa davanti
  let av = null, coda = []; const avE = $('k-av'); function avviso(s, sotto = '', cls = '', t = 1.5, conta = 1) { const a = { s, sotto, cls, t, conta }; if (av && av.conta > conta) { if (coda.length < 2) coda.push(a); return; } if (av && av.conta === conta && av.t > .9 && conta > 1) coda.unshift({ ...av }); av = a; }
  let avS = ''; function avvisi(dt, altro) { // altro = avviso che dura finché dura la cosa (contromano, telefono dritto)
    if (av && (av.t -= dt) <= 0) av = coda.shift() || null; const a = altro || av, s = a ? a.cls + '|' + a.s + '|' + a.sotto : ''; mostra(avE, a && $('toast').hidden && !(KASK.aperta && W < 1000)); if (s === avS) return; avS = s; if (!a) return; avE.textContent = ''; avE.className = a.cls; avE.append(mk('strong', a.s)); if (a.sotto) avE.append(mk('span', a.sotto)); avE.style.animation = 'none'; void avE.offsetWidth; avE.style.animation = '';
  }

  // ---- cosa succede: suono, vibrazione, al massimo una scritta
  function eventi(M, S, L) {
    const io = M.me, f = S.kar[fuoco(M, S)]; for (const e of L) {
      K3.event(e, S); if (les) lezione(M, S, e); const o = e.p >= 0 ? S.kar[e.p] : e, mio = e.p === io, k = mio ? 1 : o && o.x !== undefined ? .7 * max(0, 1 - hypot(o.x - f.x, o.z - f.z) / 55) : .5;
      switch (e.e) {
        case 'via': nota(880, 880, .6, .2, 'square'); nota(1760, 1760, .5, .07, 'square'); viaT = 1; buzz(40); break;
        case 'falsa': if (mio) { nota(110, 50, .5, .3, 'sawtooth'); nota(300, 90, .4, .2, 'n'); avviso('Troppo presto!', 'Il motore tossisce', 'male', 1.3, 2); } break;
        case 'turbo': if (e.w === 't') break; nota(260, 620 + e.l * 260, .25 + e.l * .1, .12 * k, 'sawtooth'); nota(700, 2400 + e.l * 500, .3 + e.l * .12, .2 * k, 'n'); if (mio) { buzz(15 + e.l * 12); if (e.w === 'v') avviso('Partenza a razzo!', '', 'bene', 1.2, 2); } break;
        case 'carica': if (mio) { const q = [0, 660, 880, 1175][e.l]; nota(q, q, .1, .13, 'square'); nota(q * 1.5, q * 1.5, .16, .1, 'square', .07); buzz(10); } break;
        case 'saltello': nota(240, 420, .1, .1 * k, 'sine'); break; case 'volo': if (mio) nota(300, 700, .3, .08, 'sine'); break;
        case 'acro': nota(500, 1400, .25, .13 * k, 'triangle'); break; case 'atterra': nota(160, 60, .2, (.1 + .25 * (e.f || 0)) * k, 'sine'); if (mio && e.f > .3) buzz(20); break;
        case 'cassa': nota(700, 1400, .12, .14 * k, 'square'); nota(2400, 900, .14, .1 * k, 'n'); if (mio) tic = 0; break; case 'ogg': if (mio) { nota(990, 990, .09, .14, 'square'); nota(1480, 1480, .2, .12, 'square', .08); buzz(12); } break;
        case 'usa': KSON.usa(e.t, mio ? 1 : k); if (mio) buzz(15); break;
        case 'colpo': nota(900, 90, .35, .36 * k, 'n'); nota(320, 70, .4, .22 * k, 'sawtooth'); if (mio) { buzz([70, 40, 90]); const q = S.kar[e.by]; avviso('Colpito!', q && q.p !== io && !q.cpu ? 'È stato ' + nome(q) : '', 'male', 1.3, 2); } else if (e.by === io) { nota(784, 1175, .16, .14, 'square', .1); avviso(o.cpu ? 'Preso!' : 'Hai preso ' + nome(o) + '!', '', 'bene', 1.2); } break;
        case 'para': nota(1200, 1900, .2, .18 * k, 'sine'); if (mio) { buzz(25); avviso('Parato!', '', 'bene', 1); } break; case 'scoppio': nota(500, 80, .22, .18 * (e.x === undefined ? .4 : k), 'n'); break;
        case 'macchia': if (mio) { nota(240, 80, .35, .3, 'sine'); nota(900, 200, .3, .2, 'n'); const q = S.kar[e.by]; avviso('Inchiostro!', q && !q.cpu ? 'Da ' + nome(q) : '', 'male', 1.2); } break;
        case 'fulmine': if (!mio) { buzz(60); avviso('Fulmine!', o.cpu ? '' : 'Da ' + nome(o), 'male', 1.3, 2); } break;
        case 'urto': { const q = mio || e.o === io, d = e.f || 0; if (d < .12) break; nota(260, 70, .14, (.08 + d * .3) * (q ? 1 : k * .6), 'sine'); nota(1400, 250, .12, (.05 + d * .2) * (q ? 1 : k * .6), 'n'); if (q && d > .25) buzz(round(15 + d * 40)); break; }
        case 'cade': if (mio) { nota(700, 120, .7, .2, 'sine'); buzz(40); } break; case 'torna': if (mio) nota(300, 600, .2, .14, 'sine'); break;
        case 'giro': if (mio) { const T = KSIM.pista(S.map), ult = e.n >= T.giri, q = S.kar[io], rec = e.n > 2 && q.best === e.t, s = e.t ? tempo(e.t) + (rec ? ', il tuo giro migliore' : '') : ''; if (ult) { [784, 784, 1047].forEach((n, i) => nota(n, n, .12, .15, 'square', i * .12)); avviso('Ultimo giro!', s, 'oro', 2, 3); } else { nota(784, 1047, .2, .14, 'square'); avviso('Giro ' + e.n, s, '', 1.8, 2); } } break;
        case 'arrivo': if (mio) { const w = e.pos === 1; (w ? [523, 659, 784, 1047, 784, 1047] : [523, 659, 784]).forEach((n, i) => nota(n, n, i === 5 ? .5 : .15, .17, 'square', i * .13)); buzz([40, 50, 90]); av = null; coda = []; } else if (o && !o.cpu) { const q = S.primo && S.kar.filter(x => !x.cpu && x.fine).length === 1; avviso(nome(o) + ' è al traguardo', q && io >= 0 && !S.kar[io].fine && S.n > 1 ? 'Hai 25 secondi per finire' : '', '', 2.2, 2); } break;
      }
    } L.length = 0;
  }
  const razzo = (S, f) => { let d = 0; for (const o of S.cose) if (o.t === 'r' && o.p !== f.p && !(S.mode === 't' && o.p < S.n && o.p % 2 === f.p % 2)) { const x = f.x - o.x, z = f.z - o.z, l = hypot(x, z); if (l > 48 || x * f.hx + z * f.hz < -2 || x * o.hx + z * o.hz < l * .15) continue; if (S.kar.some(k => k !== f && k.p !== o.p && hypot(k.x - o.x, k.z - o.z) < l - 2 && (k.x - o.x) * o.hx + (k.z - o.z) * o.hz > 0 && hypot(k.x - f.x, k.z - f.z) < l)) continue; d = d ? min(d, l) : l; } return d; }; // quanto è lontano il razzo che sta per prendermi

  // ---- pulsanti
  const ICO = {
    derapa: '<svg viewBox="0 0 64 52"><g fill="none" stroke="#0b0e18" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path d="M11 43C11 23 21 15 39 15"/><path d="M38 6l15 9-15 9z"/></g><path d="M11 43C11 23 21 15 39 15" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M38 6l15 9-15 9z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M27 45c1-8 5-12 12-13M41 46c1-3 3-5 7-6" fill="none" stroke="#ffcf3d" stroke-width="5" stroke-linecap="round"/></svg>',
    freno: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="none" stroke="#fff" stroke-width="5"/><path d="M12 20h16" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>', dietro: '<svg viewBox="0 0 40 40"><path d="M7 27V17q0-9 9-9h8q9 0 9 9v4" fill="none" stroke="#fff" stroke-width="5.500" stroke-linecap="round"/><path d="M25 19l8 9 7-9z" transform="translate(-.5 2)" fill="#fff"/></svg>'
  }, LAB = { derapa: 'Derapa', oggetto: 'Oggetto', freno: 'Freno', dietro: 'Dietro' }, TAS = { tasti: { derapa: 'Spazio', oggetto: 'L', freno: 'S', dietro: 'C' }, pad: { derapa: 'A', oggetto: 'X', freno: 'B', dietro: 'Y' } };
  for (const b of ctl) { const k = b.dataset.k; b.append(mk('u'), mk('span', LAB[k]), mk('kbd')); if (ICO[k]) b.firstChild.innerHTML = ICO[k]; }
  const [bD, bO, bF, bR] = ctl, icone = {}, icona = t => { if (!icone[t]) { let e = K3.icon && K3.icon(t); if (!e) { e = mk('canvas'); e.width = e.height = 128; const x = e.getContext('2d'); x.fillStyle = '#ffcf3d'; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.fillStyle = INK; x.font = '800 74px sans-serif'; x.textAlign = 'center'; x.fillText(t.toUpperCase(), 64, 90); } icone[t] = e; } const e = icone[t]; if (e.tagName !== 'CANVAS') return e.cloneNode(true); const v = mk('canvas'); v.width = e.width; v.height = e.height; v.getContext('2d').drawImage(e, 0, 0); return v; };
  let oggS = '', modoS = '', pulS = ''; const LIV = ['#ffffff66', '#4db8ff', '#ff9a2e', '#c07bff'], GIRA = 'tbprsif';
  function pulsanti(M, S, f, dt) {
    const u = KVOL.usa; if (modoS !== u) { modoS = u; for (const m of KVOL.MODI) game.classList.toggle('m-' + m, m === u); for (const b of ctl) put(b.children[2], TAS[u] ? TAS[u][b.dataset.k] : ''); }
    let l = f.ogg; if (f.rul > 0) { tic += dt * (f.rul > 20 ? 14 : 7); l = GIRA[floor(tic) % GIRA.length]; } const s = l + (f.rul > 0 ? '~' : ''); if (s !== oggS) { oggS = s; bO.firstChild.textContent = ''; if (l) bO.firstChild.append(icona(l)); put(bO.children[1], f.rul > 0 ? '' : l ? (KSIM.OGGETTI && KSIM.OGGETTI[l] || { name: LAB.oggetto }).name : LAB.oggetto); bO.classList.toggle('ruota', f.rul > 0); bO.classList.toggle('pieno', !!f.ogg && !f.rul); bO.classList.toggle('vuoto', !l); if (f.rul > 0) nota(1150, 1150, .03, .04, 'square'); }
    const C = KSIM.CARICA || [48, 102, 168], car = f.der ? f.liv >= 3 ? 100 : round((f.car - (f.liv ? C[f.liv - 1] : 0)) / (C[f.liv] - (f.liv ? C[f.liv - 1] : 0)) * 25) * 4 : 0, bol = ceil(f.bol / 24) * 5, p = [car, f.der ? f.liv : 0, bol, f.sci > 12 ? 1 : 0, inv.a].join(); if (p === pulS) return; pulS = p; // l'anello di Derapa si riempie fino al colore dopo
    bD.style.setProperty('--h', car + '%'); bD.style.setProperty('--c1', LIV[f.liv + 1] || LIV[3]); bD.style.setProperty('--c0', f.der && f.liv ? LIV[f.liv] : '#0b0e1888'); bD.classList.toggle('carica', f.der && f.liv > 0); bO.classList.toggle('bolla', f.bol > 0); bO.style.setProperty('--h', bol + '%'); for (const b of ctl) b.classList.toggle('on', !!(inv.a & { derapa: 1, oggetto: 2, freno: 4, dietro: 8 }[b.dataset.k]));
  }

  // ---- in alto: posizione, giro, tempo, mappa piccola
  const posE = $('k-pos'), map = $('k-map'), mx = map.getContext('2d'); let posS = 0, mapT = 0, foglio = null; const ORO = ['', '#ffd23d', '#dfe8f5', '#ffa05a'];
  function alto(M, S, f, dt) {
    const T = KSIM.pista(S.map), via = S.via || S.tick, t = (f.fine || S.over || S.tick) - via; if (posS !== f.pos + '.' + S.kar.length) { const su = posS && parseInt(posS) > f.pos; posS = f.pos + '.' + S.kar.length; put(posE.firstChild, f.pos + '°'); put(posE.lastChild, 'di ' + S.kar.length); posE.style.setProperty('--c', ORO[f.pos] || '#fff'); posE.classList.remove('su', 'giu'); void posE.offsetWidth; posE.classList.add(su ? 'su' : 'giu'); }
    put($('k-giro'), 'Giro ' + max(1, min(T.giri, f.giro + 1)) + '/' + T.giri); put($('k-tempo'), S.turn.ph === 'intro' ? '0:00' : f.fine || S.over ? tempo(t) : tempo(t).slice(0, -3)); if ((mapT -= dt) > 0) return; mapT = .08;
    if (!K3.pista || !K3.su) return mostra(map, false); const d = min(2, devicePixelRatio || 1), w = map.clientWidth, h = map.clientHeight; if (!w) return; if (map.width !== round(w * d) || map.height !== round(h * d) || !foglio || foglio.k !== S.map) { map.width = round(w * d); map.height = round(h * d); foglio = { k: S.map, c: K3.pista(S.map, map.width, map.height) }; } mx.clearRect(0, 0, map.width, map.height); if (foglio.c) mx.drawImage(foglio.c, 0, 0, map.width, map.height);
    for (const o of S.kar.slice().sort((a, b) => (a === f) - (b === f) || b.cpu - a.cpu)) { const q = K3.su(S.map, o.x, o.z), x = q.x * map.width, y = q.y * map.height, r = (o === f ? 5.2 : o.cpu ? 2.6 : 4.2) * d; mx.beginPath(); mx.arc(x, y, r, 0, 7); mx.fillStyle = o.cpu ? '#aab4cc' : colore(o); mx.fill(); mx.lineWidth = (o === f ? 2.4 : 1.2) * d; mx.strokeStyle = o === f ? '#fff' : INK; mx.stroke(); }
  }

  // ---- sul canvas: nomi degli amici, volante
  const punto = (M, S, p, su) => { const f = S.kar[p], e = M.err && M.err[p] || [0, 0, 0], k = M.frac; return f && !f.cad ? K3.screen(f.px + (f.x - f.px) * k + e[0], f.py + (f.y - f.py) * k + e[1] + su, f.pz + (f.z - f.pz) * k + e[2]) : null; };
  function nomi(M, S, io) {
    const me = S.kar[io], L = []; for (let p = 0; p < min(S.n, S.kar.length); p++) if (p !== io) { const f = S.kar[p], l = hypot(f.x - me.x, f.z - me.z), q = l < 85 && punto(M, S, p, 2.3); if (q && q.ok && q.x > 0 && q.x < W && q.y > 30 && q.y < H - 40) L.push({ p, l, q }); } L.sort((a, b) => a.l - b.l);
    for (const { p, l, q } of L) { const z = round(max(15, 21 - l * .09)), g = st.claim(nm[p], q.x, q.y, z, 0); if (!g || abs(g.d) > 26 || abs(g.x - q.x) > 30) continue; c.globalAlpha = l > 60 ? 1 - (l - 60) / 25 : 1; st.label(nm[p], g.x, q.y + g.d, z, S.mode === 't' ? p % 2 ? '#7fd0ff' : '#ff9a8c' : '#fff'); c.globalAlpha = 1; }
  }
  function volante(dt) {
    const u = KVOL.usa, v = KVOL.quota; if (u === 'tel' || u === 'pad') { const R = 150, A = .62, y = H + R - 30, a = v * A - PI / 2; c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(11,14,24,.55)'; c.beginPath(); c.arc(W / 2, y, R, -PI / 2 - A, -PI / 2 + A); c.stroke(); if (abs(v) > .01) { c.lineWidth = 4; c.strokeStyle = '#ffcf3d'; c.beginPath(); c.arc(W / 2, y, R, min(-PI / 2, a), max(-PI / 2, a)); c.stroke(); } c.fillStyle = '#ffffffb0'; c.fillRect(W / 2 - 1, y - R - 7, 2, 14); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(W / 2 + cos(a) * R, y + sin(a) * R, 6.5, 0, 7); c.fill(); c.stroke(); return; } // un arco sottile in basso: quanto sto girando
    if (u !== 'dito') return; const p = KVOL.punto, x = p ? p.x0 : 112, y = p ? p.y0 : H - 88; c.save(); c.globalAlpha = p ? .9 : .5; c.translate(x, y); c.rotate(v * 1.5); c.lineWidth = 15; c.strokeStyle = 'rgba(11,14,24,.6)'; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.stroke(); c.lineWidth = 8; c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(-46, 0); c.lineTo(46, 0); c.moveTo(0, 0); c.lineTo(0, 46); c.stroke(); c.fillStyle = '#ffcf3d'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.fillRect(-4, -56, 8, 13); c.restore();
    if (p) { c.globalAlpha = .9; c.fillStyle = '#ffcf3d'; c.beginPath(); c.arc(p.x, p.y, 8, 0, 7); c.fill(); c.globalAlpha = 1; } else { c.fillStyle = '#fff'; c.globalAlpha = .7; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 84, y); c.lineTo(x + s * 70, y - 9); c.lineTo(x + s * 70, y + 9); c.fill(); } c.globalAlpha = 1; }
  }

  // ---- arrivo: la classifica con i tempi
  const fineE = $('k-fine'); let fineS = ''; function classifica(M, S, f) {
    const io = M.me >= 0, si = f.fine || S.over; mostra(fineE, si); if (!si) return; const L = S.kar.slice().sort((a, b) => a.pos - b.pos), s = L.map(k => k.p + '.' + k.fine).join() + S.over; if (s === fineS) return; fineS = s; fineE.textContent = ''; let t; if (S.over) { const w = S.ranks.indexOf(0), won = io && S.ranks[M.me] === 0; t = won ? S.mode === 't' ? 'Avete vinto!' : 'Hai vinto!' : S.mode === 't' ? 'Vince la squadra ' + (w % 2 ? 'blu' : 'rossa') : 'Vince ' + nm[w] + '!'; } else t = io ? f.pos === 1 ? 'Primo al traguardo!' : 'Arrivato ' + f.pos + '°' : 'Arrivi'; fineE.append(mk('h2', t));
    L.forEach((k, i) => { const r = mk('p', undefined, (k.cpu ? 'cpu' : '') + (k === f && io ? ' io' : '')), q = mk('i'); q.style.background = k.cpu ? '#6b7694' : S.mode === 't' ? k.p % 2 ? '#3f9dff' : '#ff5a4d' : colore(k); r.append(mk('b', i + 1 + '°'), q, mk('span', k === f && io ? 'Tu' : nome(k)), mk('em', k.fine ? tempo(k.fine - S.via) : S.over ? 'fuori tempo' : 'in corsa')); fineE.append(r); }); if (f.best && io) fineE.append(mk('small', 'Il tuo giro migliore: ' + tempo(f.best))); if (L.some(k => k.cpu)) fineE.append(mk('small', 'I grigi li guida il computer: non contano.', 'nota')); // senza, un «Hai vinto!» da quinto non si capisce
  }

  // ---- lezione guidata: cinque passi da soli in pista. Gira solo in locale, per questo può ritoccare lo stato
  const howE = $('k-how'), dire = (a, b) => { const d = mk('div'); d.append(mk('strong', a), mk('p', b)); return d; }; let les = null, chiesta = false; const modo = () => ({ tel: 0, dito: 1, tasti: 2, pad: 3 })[KVOL.usa];
  const LES = [
    { s: 'Gira il volante', d: ['Tieni il telefono di traverso con due mani. Giralo a destra, poi a sinistra: basta poco.', 'Appoggia il pollice sinistro e trascinalo: tutto a destra, poi tutto a sinistra.', 'Premi la freccia destra, poi la sinistra. Vanno bene anche D e A.', 'Muovi la levetta sinistra: tutta a destra, poi tutta a sinistra.'], n: 2, fermo: 1, run() { const v = KVOL.volante, o = les; if (v > 9) o.dx = 1; if (v < -9) o.sx = 1; return (o.dx ? 1 : 0) + (o.sx ? 1 : 0) - o.n; } },
    { s: 'Resta in strada', d: ['Il gas va da solo. Segui la strada per sei secondi senza finire sull’erba.'], n: 6, run: (S, f, dt) => S.turn.ph === 'play' && f.v > 9 && !f.fuori ? dt : 0 },
    { s: 'Derapa', k: 'derapa', d: ['In curva tieni premuto Derapa e gira appena. Quando il cerchio è blu, lascia: parte il turbo!', 0, 'In curva tieni premuto Spazio e gira appena. Quando le scintille sono blu, lascia: parte il turbo!', 'In curva tieni premuto A e gira appena. Quando le scintille sono blu, lascia: parte il turbo!'], n: 1, ev: (e, io) => e.e === 'turbo' && e.p === io && e.w === 'd' },
    { s: 'Prendi una cassa', k: 'oggetto', d: ['Passa sopra una cassa. Quando la rotella si ferma, premi Oggetto per usarlo.', 0, 'Passa sopra una cassa. Quando la rotella si ferma, premi L per usare l’oggetto.', 'Passa sopra una cassa. Quando la rotella si ferma, premi X per usare l’oggetto.'], n: 1, ev: (e, io) => e.e === 'usa' && e.p === io },
    { s: 'Partenza a razzo', k: 'derapa', d: ['Aspetta il 3, 2, 1. Premi Derapa nell’istante del Via: né prima né dopo.', 0, 'Aspetta il 3, 2, 1. Premi Spazio nell’istante del Via: né prima né dopo.', 'Aspetta il 3, 2, 1. Premi A nell’istante del Via: né prima né dopo.'], n: 1, ev: (e, io) => e.e === 'turbo' && e.p === io && e.w === 'v', inizio: griglia, run(S) { if (S.turn.ph === 'play' && !les.t && (les.w = (les.w || 0) + 1) > 110) { les.w = 0; griglia(S); avviso('Riproviamo', '', '', 1); } return 0; } }
  ];
  function griglia(S) { // di nuovo alla partenza, con pochi secondi di attesa
    const n = KSIM.create(S.su, 1, S.map, 1, S.mode).kar; for (let p = 0; p < S.kar.length; p++) Object.assign(S.kar[p], n[p], { p, inp: S.kar[p].inp, vol: S.kar[p].vol }); S.turn = { p: -1, ph: 'intro', n: 1, t: 235 }; S.via = 0; S.cose = [];
  }
  function passo(S) { const o = les = { i: les.i + 1, n: 0 }, q = LES[o.i]; for (const b of ctl) b.classList.toggle('guarda', !!q && b.dataset.k === q.k); if (!q) { store.set('lesK', 1); o.fine = 2.6; howE.hidden = true; avviso('Sei pronto!', 'Ora corri davvero', 'oro', 2.5, 5); [523, 659, 784, 1047].forEach((n, i) => nota(n, n, .2, .16, 'square', i * .11)); return; } if (o.i) nota(700, 1200, .18, .14, 'square'); if (q.inizio) q.inizio(S); scheda(); }
  function scheda() { const q = LES[les.i], b = mk('button', les.i === LES.length - 1 ? 'Finisci' : 'Salta'); b.onclick = () => passo(NET.match.S); les.m = modo(); howE.className = 'how les'; howE.textContent = ''; howE.append(mk('em', les.i + 1 + ' di ' + LES.length), dire(q.s, q.d[les.m] || q.d[0]), b, mk('i')); howE.hidden = false; }
  function lezione(M, S, e, dt) { // vero quando è finita
    const f = S.kar[M.me], q = LES[les.i]; if (e) { if (q && q.ev && q.ev(e, M.me)) les.n++; return; } if (les.fine) { if ((les.fine -= dt) <= 0) { les = null; KBOT.fermo = 0; APP.learned('k'); return true; } return; } if (les.m !== modo()) scheda();
    if (S.turn.ph === 'play') S.turn.t = max(S.turn.t, 3600); else if (q.fermo && !les.t) S.turn.t = max(S.turn.t, 200); if (f.giro > 1) { f.giro = f.gm = 1; } if (q.run) les.n += q.run(S, f, dt) || 0; howE.lastChild.style.setProperty('--v', min(1, les.n / q.n) * 100 + '%'); if (les.n >= q.n && !les.t) les.t = .8; if (les.t && (les.t -= dt) <= 0) passo(S);
  }
  let howM = -1; function primeVolte() { const n = store.get('howK', 0); howE.hidden = true; if (les || n > 1 || NET.match.me < 0) return; store.set('howK', n + 1); howT = 6; howM = -1; }
  function consigli(dt, aspetta) { // le prime due volte, prima del 3-2-1
    if (howT <= 0) return; if (!aspetta) { howT = 0; howE.hidden = true; return; } mostra(howE, !KASK.aperta); if (KASK.aperta) return; howT -= dt; const m = modo(), D = ['Derapa', 'Derapa', 'Spazio', 'A'][m]; if (NET.local && howT > 0) NET.match.S.turn.t = max(NET.match.S.turn.t, 190); if (m === howM) return; howM = m; howE.className = 'how due'; howE.textContent = ''; howE.append(dire('Il gas va da solo', ['Gira il telefono come un volante.', 'Trascina il pollice sinistro per sterzare.', 'Sterza con le frecce o con A e D.', 'Sterza con la levetta sinistra.'][m]), dire('In curva derapa', 'Tieni premuto ' + D + ', poi lascia: parte il turbo.'));
  }

  // ---- un fotogramma
  const fuoco = (M, S) => M.me >= 0 ? M.me : guarda % S.n;
  function inizia(M) {
    st.fresh(); inv = { a: 0, b: 0, t: 0 }; endAt = contro = viaT = fermoT = howT = 0; av = null; coda = []; posS = pulS = modoS = avS = fineS = ''; oggS = '?'; foglio = null; guarda = 0; les = chiesta && NET.local ? { i: -1 } : null; chiesta = false; KBOT.fermo = les ? 1 : 0; for (const b of ctl) b.classList.remove('guarda'); nm = M.pl.map(i => NET.t.pl[i].n.replace(/^Bot /, '')); const S = M.S; if (les) S.kar.length = 1; // da soli in pista
    tre = K3.mount(game); K3.load(S.map); K3.karts(S); if (S.rule && NET.local) setTimeout(() => APP.toast('Regola: ' + KSIM.RULES[S.rule].name + '. ' + KSIM.RULES[S.rule].info), 1500); mostra(howE, false); game.classList.toggle('lez', !!les); game.classList.toggle('sola', NET.local); dimmi(); if (les) passo(S); else primeVolte(); KVOL.tara(0, true);
  }
  function frame(now) {
    requestAnimationFrame(frame); const M = NET.match, dt = min(.05, (now - last) / 1000); last = now; if (!M || game.hidden || M.G.id !== 'k') return; KVOL.apri(true); let S = M.V || M.S; const id = M.key + '.' + M.me; if (key !== id) { key = id; inizia(M); } guida(M, S, dt, now); NET.advance(); st.time += dt; st.fit(); W = st.W; H = st.H; K3.size(W, H); S = M.V || M.S;
    const T = S.turn, p = fuoco(M, S), f = S.kar[p], io = M.me >= 0, attesa = T.ph === 'intro', corre = T.ph === 'play' && !f.fine, domanda = KASK.guarda(io && game, !attesa && !NET.local), dritto = io && KVOL.usa === 'tel' && KVOL.dritto; if (les && lezione(M, S, null, dt)) return;
    if (NET.local && attesa && !les && (domanda || dritto && (fermoT += dt) < 15)) T.t = max(T.t, 240); // da soli si aspetta chi sta scegliendo o sta ancora girando il telefono
    if (io && attesa && T.t <= 180) KVOL.tara(dt, T.t >= 178); eventi(M, S, M.ev); if (M.err) { const k = exp(-dt * 9); for (const e of M.err) if (e) for (let i = 0; i < 3; i++) e[i] *= k; }
    K3.draw(S, M.frac, dt, { me: p, err: M.err, back: io && !!(inv.a & 8), vista: f.fine || S.over ? 'fine' : attesa && T.t > 180 && !les ? 'griglia' : '' }); KSON.suona(S, f, io);
    game.classList.toggle('watch', !io); game.classList.toggle('finito', !!(f.fine || S.over)); game.classList.toggle('attesa', attesa && T.t > 180 && !les); st.flags(); if (io) pulsanti(M, S, f, dt); alto(M, S, f, dt); classifica(M, S, f); consigli(dt, attesa && T.t > 180);
    // semaforo, contromano, razzo
    const n = attesa && T.t <= 180 ? ceil(T.t / 60) : 0, sem = $('k-sem'); viaT -= dt; mostra(sem, (n || viaT > 0) && !domanda); const cls = n ? 'r' + (4 - n) : 'via'; if (sem.className !== cls) { sem.className = cls; put(sem.lastChild, n ? String(n) : 'Via!'); if (n) { nota(440, 440, .16, .18, 'square'); buzz(15); } }
    const P = KSIM.pista(S.map), storto = corre && f.v > 3 && !f.ko && !f.cad && f.hx * P.tx[f.i] + f.hz * P.tz[f.i] < -.3; contro = storto ? contro + dt : 0; const rz = corre && io ? razzo(S, f) : 0, rE = $('k-razzo'); mostra(rE, rz); if (rz && (rE.t = (rE.t || 0) - dt) <= 0) { rE.t = .1 + rz * .011; nota(1300, 1300, .06, .12, 'square'); }
    const b = NET.seeking ? 'Mi ricollego agli altri…' : NET.lost && !NET.host ? 'Chi ospita non risponde: tra poco si continua' : M.quiet ? 'Recupero la gara…' : !tre ? 'Il 3D non parte su questo telefono' : '', bE = $('k-big'); put(bE, b);
    avvisi(dt, b || !sem.hidden || domanda && W < 1000 ? null : dritto && !S.over && !f.fine ? { s: 'Gira il telefono di traverso', sotto: '', cls: '' } : contro > .7 ? { s: 'Contromano!', sotto: 'Torna indietro', cls: 'male' } : !io && !S.over ? { s: 'Guardi ' + nome(f), sotto: 'Tocca per cambiare', cls: 'piano' } : attesa && T.t > 180 && !les ? { s: KSIM.MAPS[S.map].name, sotto: P.giri + ' giri' + (S.mode === 't' && io ? p % 2 ? ', sei nella squadra blu' : ', sei nella squadra rossa' : ''), cls: '' } : null); if (b || !sem.hidden || f.fine || S.over) mostra(avE, false); // dopo l'arrivo parla la classifica
    // canvas delle scritte: prima si dichiara cosa è occupato, poi i nomi
    c.clearRect(0, 0, W, H); st.areas('', box => { for (const e of $('k-hud').children) if (!e.classList.contains('sp')) box(e, $('k-hud').offsetLeft, $('k-hud').offsetTop); for (const e of [posE, map, avE, sem, howE, fineE, rE, $('k-drit'), senS, $('k-vol')]) box(e); box($('toast'), 0, 0, true); box(bE); for (const e of ctl) box(e, $('k-ctl').offsetLeft, $('k-ctl').offsetTop); }); if (!f.fine && !S.over) nomi(M, S, p); st.balloons(k => { const q = S.kar[k] && punto(M, S, k, 2.8); return q && q.ok ? { x: q.x, y: q.y } : null; }); if (io && corre || io && attesa && !domanda) volante(dt);
    if (S.over) { endAt = endAt || now; if (now - endAt > 5200) { endAt = 0; APP.finished(M.key); } }
  }
  const eco = STAGE.all[STAGE.all.length - 1], dillo = eco.say; eco.say = (k, i) => { const M = NET.match, S = M && (M.V || M.S), q = S && S.kar[k] && punto(M, S, k, 2.8); if (q && q.ok && q.x > 0 && q.x < W) dillo(k, i); else avviso((nm[k] || '') + ': ' + STAGE.SAY[i], '', '', 1.8); }; // chi è fuori dallo schermo parla negli avvisi
  requestAnimationFrame(frame);
  // Guardiano: fuori dalla gara niente motore, niente schermo intero, schermo che si può spegnere, pagina nel suo verso normale
  let era = false; setInterval(() => { const M = NET.match, g = !!(M && M.G.id === 'k' && !game.hidden), v = g && !document.hidden; if (!v || SOUND.mute()) KSON.zitto(); KVOL.sveglio(v && !M.S.over); if (!g && era) { KVOL.libera(); if (les) { les = null; KBOT.fermo = 0; } } era = g; KVOL.apri(g || !$('k-ed').hidden); }, 200);
  return { st, tempo, learn() { chiesta = true; NET.train(1, 'k', 'd', true); }, get les() { return les; }, get inviato() { return inv; }, get avviso() { return avE.hidden ? '' : avE.textContent; } };
})();

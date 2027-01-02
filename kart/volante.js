// Covo Kart: chi guida e come. KVOL.leggi(dt) → { a: pulsanti, b: volante da -16 (sinistra) a 16 (destra) }, da chiamare una volta per fotogramma.
// Quattro modi: il telefono tenuto di traverso e girato come un volante ('tel'), il dito ('dito'), la tastiera ('tasti'), il gamepad ('pad'). Tastiera e gamepad prendono il comando da soli appena si usano.
// Il telefono: da beta e gamma si ricava dov'è "su" visto dal telefono. Ruotandolo nel piano dell'immagine si ha l'angolo del volante, e vale col telefono dritto davanti al viso, inclinato o quasi piatto.
// "presa" = di quanto è girata l'immagine rispetto al telefono (90: la cima è a sinistra, 270: a destra). L'angolo si misura sulla presa e mai sulla pagina: se il sistema ruota la pagina a metà curva lo sterzo non se ne accorge, e VIEW rimette dritta l'immagine.
const KVOL = (() => {
  const K = KSIM.KEYS, MAX = KSIM.STERZO, GR = Math.PI / 180, { abs, min, max, sign, round, hypot, atan2, asin, sin, cos } = Math, lim = (v, a, b) => max(a, min(b, v)), ora = () => performance.now();
  const MORTA = 1.5, TUTTO = [34, 24, 17], CURVA = 1.1, CENTRO = 12, RAG = 64, MODI = ['tel', 'dito', 'tasti', 'pad']; // gradi: zona morta, tutto sterzo per le tre sensibilità; RAG: pixel del dito per tutto sterzo
  const TOCCO = !matchMedia('(hover: hover) and (pointer: fine)').matches, ORI = window.DeviceOrientationEvent, CHIEDE = !!(ORI && ORI.requestPermission), BOT = { derapa: K.DERAPA, oggetto: K.OGGETTO, freno: K.FRENO, dietro: K.DIETRO };
  let modo = store.get('volK', ''), sens = store.get('sensK', 1), ultimo = TOCCO ? 'mani' : 'tasti', v = 0, b = 0, aperto = false, pad = null; if (!MODI.includes(modo)) modo = ''; if (!TUTTO[sens]) sens = 1; if (modo === 'pad') ultimo = 'pad';

  // ---- il telefono
  const tel = { stato: '', ok: false, grezzo: 0, liscio: null, piano: 0, centro: 0, acceso: false, causa: null }; // stato: '' mai provato, 'chiedi' serve un tocco, 'attesa' dei dati, 'ok', oppure perché non va: 'negato', 'muto', 'manca'
  let su = null, presa = null, volte = -1, daCapo = 0, daStorto = 0, daDiverso = 0, angolo = -1, certo = 0, visto = 0, bugia = false, somma = 0, peso = 0, prima = 0;
  function giro(u, p) { // u = "su" nel riferimento del telefono (x a destra, y verso la cima, z fuori dallo schermo), p = presa. Dà i gradi (destra positivo) e quanta parte di "su" sta nel piano dello schermo
    const s = [0, 1, 0, -1][p / 90], c = [1, 0, -1, 0][p / 90], x = u[0] * c - u[1] * s, y = u[0] * s + u[1] * c, m = hypot(x, y); return { m, g: (m >= .45 ? atan2(-x, y) : asin(lim(-x / (.675 - .5 * m), -1, 1))) / GR }; // quasi piatto: conta quanto pende di lato, senza esagerare il tremolio
  }
  function impugna(t) { // com'è tenuto il telefono: la presa cambia solo se è davvero capovolto
    const A = VIEW.angolo(), r = VIEW.rot; if (A !== angolo) { angolo = A; certo = 0; if (A % 180) bugia = false; if (aperto) VIEW.fit(); } const nuova = volte !== VIEW.volte; volte = VIEW.volte;
    const base = bugia && !r ? 90 : (A + (r ? 90 : 0)) % 360; if (presa === null) presa = base; else if ((presa - base) % 180) { daDiverso = daDiverso || t; if (t - daDiverso > 500) { presa = base; daDiverso = certo = 0; tel.liscio = null; } } else daDiverso = 0; // mentre la pagina ruota misure e angolo arrivano in momenti diversi: intanto lo sterzo resta com'era
    let q = giro(su, presa); if (q.m > .35 && abs(q.g) > 100) { daCapo = daCapo || t; if (nuova && !daDiverso || t - daCapo > 300 && abs(q.g) > 120) { presa = (presa + 180) % 360; tel.liscio = null; daCapo = 0; q = giro(su, presa); } } else daCapo = 0;
    if (q.m > .45 && abs(q.g) < 45) certo += min(100, t - visto); visto = t; if (!r && A % 180 === 0 && !bugia && certo < 800 && q.m > .5 && abs(abs(q.g) - 90) < 35) { daStorto = daStorto || t; if (t - daStorto > 600) { bugia = true; presa = null; daStorto = 0; volte = -1; return impugna(t); } } else daStorto = 0; // pagina di traverso ma il sistema dice "angolo zero": in certe app è falso, e allora ci si fida della gravità. Mai se per un po' i conti sono tornati (tavolette)
    if (aperto) VIEW.tieni(bugia && !r ? null : presa); volte = VIEW.volte; tel.piano = q.m; tel.grezzo = abs(q.g) > 120 ? q.g - 180 * sign(q.g) : q.g; // capovolto da un attimo: lo sterzo è già giusto, l'immagine arriva tra poco
  }
  function senti(e) {
    if (e.beta === null || e.gamma === null || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return; const B = e.beta * GR, G = e.gamma * GR; su = [-cos(B) * sin(G), sin(B), cos(B) * cos(G)]; if (!tel.ok) { tel.ok = true; tel.stato = 'ok'; tel.liscio = null; } impugna(ora());
  }
  function ascolta() { if (tel.ok) return; removeEventListener('deviceorientation', senti); addEventListener('deviceorientation', senti); tel.acceso = true; tel.stato = 'attesa'; } // si riattacca da capo: su iPhone chi ascoltava già prima del permesso può restare muto
  const quota = g => { const d = g - tel.centro; return sign(d) * lim((abs(d) - MORTA) / (TUTTO[sens] - MORTA), 0, 1) ** CURVA; };
  function liscia(dt) { // filtro: fermo toglie il tremolio (40 ms), appena si gira davvero segue quasi subito
    if (volte !== VIEW.volte) impugna(ora()); const g = tel.grezzo; if (tel.liscio === null) return tel.liscio = g; const d = g - tel.liscio; return tel.liscio += d * (1 - Math.exp(-dt * (25 + 6 * abs(d))));
  }
  // perché il giroscopio non parte e cosa fare: una frase corta per l'avviso e il rimedio per intero
  const UA = navigator.userAgent, DENTRO = /; wv\)|FBA[NV]|Instagram|WhatsApp|Telegram|Line\//.test(UA) || CHIEDE && !/Safari\//.test(UA), BR = CHIEDE ? 'Safari' : 'Chrome'; // DENTRO: pagina aperta dentro un'altra app, che spesso spegne i sensori
  const PERCHE = { negato: ['Permesso negato', 'Per cambiare idea chiudi del tutto il browser, riapri la pagina e tocca “Consenti”.'], muto: ['Il browser blocca i sensori', CHIEDE ? 'Chiudi del tutto il browser, riapri la pagina e tocca “Consenti” quando te lo chiede.' : 'Tocca il simbolo a sinistra dell’indirizzo, poi Autorizzazioni, e consenti i sensori di movimento. Se non c’è: impostazioni del browser, Impostazioni sito, Sensori di movimento. Poi ricarica la pagina.'], manca: ['Qui il giroscopio non c’è', 'Questo browser non lo usa, o il telefono non ce l’ha. Prova ad aprire la pagina in ' + BR + '.'], riquadro: ['Dentro questo riquadro non si può', 'Apri CovoHub direttamente nel browser.'], app: ['Sei dentro un’altra app', 'Hai aperto la pagina dentro un’app che blocca i sensori. Copia l’indirizzo e aprilo in ' + BR + '.'] }, chiuso = () => { try { return window.self !== window.top; } catch { return true; } };
  const guasto = s => { tel.stato = s; tel.ok = false; tel.causa = PERCHE[chiuso() ? 'riquadro' : DENTRO ? 'app' : s]; if (api.avviso && !api.zitto) api.avviso(tel.causa[0] + ': guidi col dito.'); return false; };
  const dati = () => new Promise(si => { const t0 = ora(), q = () => tel.ok ? si(true) : ora() - t0 > 1000 ? si(false) : setTimeout(q, 40); q(); });
  async function attiva(intero = true) { // dentro un tocco: chiede il permesso (iPhone), schermo intero e blocco di traverso (Android). Vero se il telefono risponde
    modo = 'tel'; store.set('volK', modo); ultimo = 'mani'; if (!ORI) return guasto('manca'); let r = 'granted'; let p = null; if (CHIEDE && !tel.ok) try { p = ORI.requestPermission(); tel.stato = 'attesa'; } catch { r = ''; } if (intero) schermo(); if (p) try { r = await p; } catch { r = ''; }
    if (r === 'denied') return guasto('negato'); ascolta(); if (await dati()) return true; if (r === 'granted') return guasto('muto'); tel.stato = 'chiedi'; if (api.avviso) api.avviso('Tocca “Consenti” per usare il telefono come volante.'); return false;
  }
  async function prova() { // senza tocco: di solito Android dà i dati da solo, iPhone solo se ha già detto di sì in questa visita
    if (!TOCCO || !ORI || tel.acceso || modo === 'dito') return; ascolta(); if (CHIEDE) try { if (await ORI.requestPermission() === 'granted') ascolta(); } catch {}
    if (!await dati() && tel.stato === 'attesa') { if (CHIEDE) tel.stato = 'chiedi'; else if (modo === 'tel') guasto('muto'); else { tel.stato = 'muto'; tel.causa = PERCHE[chiuso() ? 'riquadro' : DENTRO ? 'app' : 'muto']; } }
  }

  // ---- schermo: intero e bloccato di traverso dove si può, e sempre acceso durante la corsa
  let pieno = false, luce = null; function schermo() {
    const o = screen.orientation, d = document.documentElement; if (!TOCCO || !o || !o.lock) return; const ferma = () => { try { Promise.resolve(o.lock('landscape')).catch(() => {}); } catch {} };
    if (!document.fullscreenElement && d.requestFullscreen) try { Promise.resolve(d.requestFullscreen({ navigationUI: 'hide' })).then(() => { pieno = true; ferma(); }, ferma); } catch { ferma(); } else ferma();
  }
  function libera() { if (!pieno) return; pieno = false; try { screen.orientation.unlock(); } catch {} if (document.fullscreenElement) Promise.resolve(document.exitFullscreen()).catch(() => {}); }
  function sveglio(on) { if (!navigator.wakeLock) return; if (!on) { if (luce && luce.release) luce.release().catch(() => {}); luce = null; } else if (!document.hidden && (!luce || luce.released)) { luce = { released: false }; navigator.wakeLock.request('screen').then(l => { if (luce) luce = l; else l.release(); }, () => {}); } }
  addEventListener('click', e => { // chi ha già scelto il telefono non rivede la domanda: basta il tocco con cui comincia
    const q = e.target.closest && e.target.closest('#play-k,#learn-k,#ed-k,#k-try,#ready,#force'); if (!q || modo !== 'tel' || !TOCCO) return; if (q.id === 'ready' || q.id === 'force') { const n = NET.now && NET.now(); if (!n || n.g !== 'k') return; }
    if (CHIEDE && !tel.ok && tel.stato !== 'negato') attiva(); else if (q.id !== 'ed-k') schermo();
  }, true);

  // ---- dito, tastiera, gamepad
  const dita = new Map(), tasti = new Set(), TASTI = { ArrowLeft: 'sx', KeyA: 'sx', ArrowRight: 'dx', KeyD: 'dx', ArrowDown: 'freno', KeyS: 'freno', Space: 'derapa', KeyL: 'oggetto', Enter: 'oggetto', KeyC: 'dietro' }; let dito = null;
  const PAD = { 0: 'derapa', 5: 'derapa', 7: 'derapa', 2: 'oggetto', 4: 'oggetto', 1: 'freno', 6: 'freno', 3: 'dietro', 11: 'dietro' };
  function leggiPad() { const L = navigator.getGamepads ? navigator.getGamepads() : []; pad = null; for (const g of L) if (g && g.connected) { const x = abs(g.axes[0] || 0) > .12 ? g.axes[0] : (g.buttons[15] && g.buttons[15].pressed ? 1 : 0) - (g.buttons[14] && g.buttons[14].pressed ? 1 : 0); let a = 0; for (const i in PAD) if (g.buttons[i] && g.buttons[i].pressed) a |= BOT[PAD[i]]; pad = { x, a }; if (a || abs(x) > .25) ultimo = 'pad'; return; } }
  addEventListener('keydown', e => { if (!aperto || $('k-game').hidden && !api.saggio || !TASTI[e.code] || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (!e.repeat) { ultimo = 'tasti'; tasti.add(e.code); } }); addEventListener('keyup', e => tasti.delete(e.code));
  const lascia = () => { dita.clear(); tasti.clear(); dito = null; v = b = 0; if (api.lasciato) api.lasciato(); }; addEventListener('blur', () => { tasti.clear(); }); addEventListener('pagehide', lascia); document.addEventListener('visibilitychange', () => { if (document.hidden) lascia(); });
  const usa = () => ultimo !== 'mani' ? ultimo : modo === 'tel' && tel.ok ? 'tel' : 'dito';
  const verso = (w, dt, k) => v + lim(w - v, -k * dt, k * dt);

  const api = {
    MODI, TOCCO, CHIEDE, tel, saggio: false, zitto: false, avviso: null, lasciato: null, attiva, prova, schermo, libera, sveglio, lascia,
    leggi(dt) {
      if (TOCCO || pad || ultimo === 'pad' || api.conPad) leggiPad(); const u = usa(), T = [...tasti].map(c => TASTI[c]), ha = k => T.includes(k); let a = 0; for (const k of T) a |= BOT[k] || 0; for (const k of dita.values()) a |= BOT[k] || 0; if (pad) a |= pad.a;
      if (tel.ok) liscia(dt);
      if (u === 'tel') v = quota(tel.liscio); else if (u === 'pad') v = pad ? sign(pad.x) * lim((abs(pad.x) - .12) / .84, 0, 1) ** 1.3 : 0; else if (u === 'tasti') { const w = (ha('dx') ? 1 : 0) - (ha('sx') ? 1 : 0); v = verso(w, dt, w && w * v >= 0 ? 5 : 9); } else { const d = dito ? dito.x - dito.x0 : 0, w = sign(d) * lim((abs(d) - 3) / (RAG - 3), 0, 1) ** 1.2; v = dito ? w : verso(0, dt, 10); }
      const q = v * MAX; if (!v || abs(v) >= 1 || abs(q - b) > .6) b = round(q) || 0; return { a, b }; // un po' di gioco tra un numero e l'altro: niente comandi inutili
    },
    premi(k, on, id = k) { if (on) dita.set(id, k); else dita.delete(id); }, mani() { ultimo = 'mani'; },
    dito(e, che) { const p = VIEW.pt(e); if (che === 'giu') { if (dito || usa() !== 'dito') return false; dito = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y }; return true; } if (!dito || dito.id !== e.pointerId) return false; if (che === 'su') { dito = null; return true; } dito.x = p.x; dito.y = p.y; const d = p.x - dito.x0, o = RAG * 1.15; if (abs(d) > o) dito.x0 += d - o * sign(d); return true; }, // il centro segue il dito che va oltre: per tornare indietro basta poco
    // il centro: durante il 3-2-1 si fa la media di come viene tenuto il telefono, pesando di più quando sta fermo
    tara(dt, nuova) { if (nuova) { somma = peso = 0; prima = tel.liscio || 0; } if (!tel.ok || tel.liscio === null) return; const g = tel.liscio, w = dt > 0 ? abs(g - prima) / dt : 0; prima = g; if (abs(g) > 40 || tel.piano < .15) return; const k = dt / (1 + (w / 25) ** 2); somma += g * k; peso += k; if (peso > .25) tel.centro = lim(somma / peso, -CENTRO, CENTRO); },
    raddrizza() { if (!tel.ok) return false; tel.centro = lim(tel.liscio === null ? tel.grezzo : tel.liscio, -40, 40); return true; },
    consiglio() { if (!CHIEDE || screen.orientation && screen.orientation.lock || store.get('bloccoK', 0) || VIEW.rot && tel.ok && !api.dritto) return false; store.set('bloccoK', 1); return true; }, // iPhone, una volta sola: suggerire il blocco rotazione. Se la pagina è dritta e il telefono di traverso, è già acceso
    apri(on) { if (on === aperto) return; aperto = on; if (on) { if (tel.ok) impugna(ora()); prova(); } else { dita.clear(); tasti.clear(); dito = null; v = b = 0; VIEW.tieni(null); } },
    scegli(m) { if (!MODI.includes(m)) return; modo = m; store.set('volK', m); ultimo = m === 'tasti' || m === 'pad' ? m : 'mani'; dito = null; }, sens(k) { if (TUTTO[k]) { sens = k; store.set('sensK', k); } return sens; },
    get modo() { return modo; }, get usa() { return usa(); }, get quota() { return v; }, get volante() { return b; }, get gradi() { return tel.ok ? (tel.liscio === null ? tel.grezzo : tel.liscio) - tel.centro : 0; }, get presa() { return presa; }, get punto() { return dito; },
    get dritto() { return tel.ok && tel.piano > .5 && abs(tel.grezzo) > 62; }, // tenuto in piedi invece che di traverso
    get domanda() { return TOCCO && !!ORI && ultimo === 'mani' && (modo === '' && (tel.ok || tel.stato === 'chiedi') || modo === 'tel' && tel.stato === 'chiedi'); } // va mostrata la schermata "Usa il telefono come volante"?
  };
  addEventListener('gamepadconnected', () => { api.conPad = true; }); return api;
})();

// La schermata "Usa il telefono come volante": compare in partita o nel garage la prima volta (o quando l'iPhone vuole un tocco), senza fermare chi è in rete
const KASK = (() => {
  const el = $('k-vol'); let stato = '', saltato = false, fineA = 0, gara = false; const BLOCCO = 'Un consiglio: accendi il blocco rotazione nel Centro di Controllo, così lo schermo non gira mentre sterzi. Il gioco resta di traverso lo stesso.'; // '' chiusa, 'chiedi', 'attendi', 'blocco' (il consiglio sul blocco rotazione, una volta sola)
  const TEL = '<svg viewBox="0 0 120 84" aria-hidden="true"><g class="k-gira"><rect x="14" y="17" width="92" height="50" rx="9" fill="#0b0e18" stroke="#fff" stroke-width="4"/><rect x="23" y="23" width="74" height="38" rx="3" fill="#3fb8ff"/><path d="M52 61l5-38h6l5 38z" fill="#59657f"/><circle cx="26" cy="49" r="7" fill="#ffcf3d"/><circle cx="94" cy="49" r="7" fill="#ff5a4d"/></g><path d="M10 12Q24 2 40 5M110 12Q96 2 80 5" fill="none" stroke="#ffcf3d" stroke-width="4" stroke-linecap="round"/></svg>';
  function scheda(titolo, testo, bot) { el.textContent = ''; const p = mk('div', undefined, 'k-pic'), t = mk('div', undefined, 'k-txt'), r = mk('div', undefined, 'k-bot'); p.innerHTML = TEL; t.append(mk('strong', titolo), mk('p', testo)); for (const [s, f, cls] of bot) { const b = mk('button', s, cls); b.onclick = f; r.append(b); } el.append(p, t, r); el.hidden = false; }
  const chiudi = () => { stato = ''; el.hidden = true; };
  function domanda() { stato = 'chiedi'; scheda('Usa il telefono come volante', 'Tienilo di traverso con due mani e giralo: il kart gira con te.' + (KVOL.CHIEDE && !KVOL.tel.ok ? ' Il telefono chiederà un permesso: tocca “Consenti”.' : ''), [['Usa il giroscopio', tasto, 'y'], ['Guido col dito', () => { saltato = true; KVOL.scegli('dito'); chiudi(); }]]); }
    // il tasto «Usa il giroscopio» in corsa: dentro il tocco, così l'iPhone può chiedere il permesso. Se non parte dice perché e cosa fare
  async function tasto() {
    if (stato === 'attendi' || stato === 'prova') return; const era = !!stato; KVOL.zitto = true; stato = era ? 'attendi' : 'prova'; for (const b of el.querySelectorAll('button')) b.disabled = true; const ok = await KVOL.attiva(); KVOL.zitto = false; if (stato !== 'attendi' && stato !== 'prova') return; chiudi();
    if (ok) { if (!gara && KVOL.consiglio()) { stato = 'blocco'; fineA = performance.now() + 12000; scheda('Giroscopio attivo', BLOCCO, [['Ho capito', chiudi, 'y']]); } else if (!era) KVOL.avviso('Giroscopio attivo: gira il telefono come un volante'); return; }
    if (KVOL.tel.stato === 'chiedi') return domanda(); const c = KVOL.tel.causa || ['Il giroscopio non parte', '']; if (gara) return KVOL.avviso(c[0] + ': guidi col dito.'); // in rete non si copre la strada
    stato = 'guasto'; scheda(c[0], c[1], [['Riprova', tasto, 'y'], ['Guido col dito', () => { KVOL.scegli('dito'); chiudi(); }]]);
  }
  return {
    tasto, guarda(root, corsa) { gara = !!corsa; if (!root) { if (stato) chiudi(); return false; } // a ogni fotogramma; corsa = si sta già correndo, e allora resta solo una riga di pulsanti in alto. Vero se è aperta
      if (!stato && KVOL.domanda && !saltato) domanda(); if (stato === 'chiedi' && !KVOL.domanda || stato === 'blocco' && performance.now() > fineA) chiudi(); if (!stato || stato === 'prova') return false; if (el.parentNode !== root) root.append(el); el.classList.toggle('mini', !!corsa && stato !== 'blocco' && stato !== 'guasto'); return true;
    }, riapri() { saltato = false; }, get aperta() { return !!stato; }
  };
})();

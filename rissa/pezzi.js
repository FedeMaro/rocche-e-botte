// I pezzi con cui si monta un robot: peso, cosa regge la base, quali sono armi. Cosa fa ogni pezzo in partita sta in sim.js, come si descrive in app.js, come si disegna in robot.js.
// Un robot è una parola di 8 lettere, una per posto: base, busto, braccio sinistro, braccio destro, spalle, testa, due moduli. '.' = vuoto
const RSIM_SRC = () => {
  const KIND = 'btaashmm', LEN = 8, PART = {
    w: { cat: 'b', name: 'Ruote', w: 10, load: 86 },
    c: { cat: 'b', name: 'Cingoli', w: 20, load: 110 },
    r: { cat: 'b', name: 'Gambe di ragno', w: 14, load: 92 },
    h: { cat: 'b', name: 'Cuscino d’aria', w: 8, load: 80 },
    g: { cat: 'b', name: 'Gambe', w: 14, load: 96 },
    n: { cat: 't', name: 'Telaio', w: 16 },
    k: { cat: 't', name: 'Corazzato', w: 28 },
    e: { cat: 't', name: 'Reattore', w: 18 },
    l: { cat: 't', name: 'Leggero', w: 8 },
    M: { cat: 'a', name: 'Martello', w: 13, arma: 1 },
    S: { cat: 'a', name: 'Sega', w: 12, arma: 1 },
    R: { cat: 'a', name: 'Ribaltatore', w: 13, arma: 1 },
    P: { cat: 'a', name: 'Pinza', w: 12, arma: 1 },
    D: { cat: 'a', name: 'Scudo', w: 14 },
    L: { cat: 'a', name: 'Laser', w: 12, arma: 1 },
    G: { cat: 'a', name: 'Mitraglia', w: 12, arma: 1 },
    T: { cat: 'a', name: 'Bobina tesla', w: 12, arma: 1 },
    F: { cat: 'a', name: 'Lanciafiamme', w: 11, arma: 1 },
    B: { cat: 'a', name: 'Lanciagranate', w: 12, arma: 1 },
    A: { cat: 'a', name: 'Arpione', w: 12, arma: 1 },
    z: { cat: 's', name: 'Razzi guidati', w: 14, arma: 1 },
    o: { cat: 's', name: 'Mortaio', w: 12, arma: 1 },
    m: { cat: 's', name: 'Mine', w: 8, arma: 1 },
    j: { cat: 's', name: 'Razzetti', w: 8, arma: 1 },
    q: { cat: 's', name: 'Riparatore', w: 11 },
    E: { cat: 'h', name: 'Casco', w: 8 },
    V: { cat: 'h', name: 'Radar', w: 4 },
    H: { cat: 'h', name: 'Corna', w: 6 },
    I: { cat: 'h', name: 'Mirino', w: 5 },
    N: { cat: 'm', name: 'Nitro', w: 5 },
    Y: { cat: 'm', name: 'Batteria', w: 6 },
    X: { cat: 'm', name: 'Dissipatore', w: 5 },
    Z: { cat: 'm', name: 'Piastre', w: 9 },
    J: { cat: 'm', name: 'Ancora', w: 4 }
  };
  const PRESETS = [
    { name: 'Spaccatutto', s: 'gnMDjHJ.' }, { name: 'Ragno laser', s: 'rnLGzIX.' }, { name: 'Carro armato', s: 'ckMRzEZ.' }, { name: 'Tempesta', s: 'heTPjVN.' },
    { name: 'Tritacarne', s: 'wlSSqENX' }, { name: 'Pescatore', s: 'cnARmEJY' }, { name: 'Artigliere', s: 'rnBToEX.' }, { name: 'Drago', s: 'wnFDjEX.' }
  ];
  function check(s) {
    const no = { ok: false, err: 'Robot non valido', w: 0, load: 1 }; if (typeof s !== 'string' || s.length !== LEN) return no;
    let w = 0; for (let i = 0; i < LEN; i++) { const t = s[i]; if (t === '.') { if (i < 2) return no; continue; } if (!Object.hasOwn(PART, t) || PART[t].cat !== KIND[i]) return no; w += PART[t].w; }
    if (s[6] !== '.' && s[6] === s[7]) return { ...no, w, err: 'I due moduli devono essere diversi' }; const load = PART[s[0]].load, arms = [2, 3, 4].some(i => s[i] !== '.' && PART[s[i]].arma);
    return { ok: w <= load && arms, err: w > load ? 'Troppo pesante per questa base' : arms ? '' : 'Serve almeno un’arma', w, load };
  }
  return { LEN, KIND, PART, PRESETS, check };
};
const RSIM = RSIM_SRC();

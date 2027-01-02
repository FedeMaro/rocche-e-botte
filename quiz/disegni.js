// Disegni di Covo Quiz: i sei personaggi delle categorie, le facce dei giocatori, le icone degli aiuti e la ruota. Tutti fatti di tracciati in un riquadro 100×100,
// così la stessa lista di forme diventa SVG nella pagina oppure disegno su canvas per la copertina della casa. Una forma = [tracciato, riempimento, spessore del contorno, colore del contorno].
const QART = (() => {
  const INK = '#2a1430', { PI, cos, sin } = Math, C = (x, y, r, s = r) => `M${x - r} ${y}a${r} ${s} 0 1 0 ${r * 2} 0a${r} ${s} 0 1 0 ${-r * 2} 0z`, R = (x, y, w, h, r) => `M${x + r} ${y}h${w - r * 2}a${r} ${r} 0 0 1 ${r} ${r}v${h - r * 2}a${r} ${r} 0 0 1 ${-r} ${r}h${r * 2 - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${r * 2 - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  const star = (x, y, r, k = .46, n = 5) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i * PI / n - PI / 2, q = i % 2 ? r * k : r; return (x + cos(a) * q).toFixed(1) + ' ' + (y + sin(a) * q).toFixed(1); }).join('L') + 'z';
  // occhi: aperti, felici (chiusi in su), tristi
  const occhi = (m, a, b, y, r = 9, p = r * .5) => m === 'si' ? [[`M${a - r * .8} ${y + 2}q${r * .8} ${-r * 1.3} ${r * 1.6} 0M${b - r * .8} ${y + 2}q${r * .8} ${-r * 1.3} ${r * 1.6} 0`, '', 5]] : [[C(a, y, r), '#fff', 3.5], [C(b, y, r), '#fff', 3.5], [C(a + 1.5, y + (m === 'no' ? 3 : 1), p), INK], [C(b - 1.5, y + (m === 'no' ? 3 : 1), p), INK], [C(a + 3, y - 1.5, p * .36), '#fff'], [C(b, y - 1.5, p * .36), '#fff'], ...m === 'no' ? [[`M${a - r} ${y - r - 2}l${r * 1.7} ${-r * .6}M${b + r} ${y - r - 2}l${-r * 1.7} ${-r * .6}`, '', 4]] : []];
  const bocca = (m, x, y, w = 10) => m === 'si' ? [[`M${x - w} ${y - 2}h${w * 2}q-1 ${w * 1.2} ${-w} ${w * 1.2}t${-w} ${-w * 1.2}z`, '#b3273a', 3.5], [`M${x - w * .5} ${y + w * .75}q${w * .5} ${-w * .45} ${w} 0q${-w * .5} ${w * .55} ${-w} 0z`, '#ff8f9e']] : m === 'no' ? [[`M${x - w * .8} ${y + 5}q${w * .8} -8 ${w * 1.6} 0`, '', 4]] : [[`M${x - w * .8} ${y}q${w * .8} 7 ${w * 1.6} 0`, '', 4]];

  const FACCE = [
    m => [ // Tarta, tartaruga centenaria con la corona d'alloro
      ['M8 96C4 58 24 34 50 34s46 24 42 62z', '#b9762f', 5], ['M22 60l16-10 12 10v18M78 60L62 50 50 60M30 84l-12 4M70 84l12 4', '', 3.5, '#7d4b1c'], ['M26 52c0-24 10-38 24-38s24 14 24 38-10 34-24 34-24-10-24-34z', '#a5cf63', 5], ['M33 72q17 14 34 0', '', 2.5, '#6f9a3a'],
      ...occhi(m, 40, 60, 45, 9), [C(60, 45, 12.5), '', 4, '#f0b62a'], ['M72 48q6 14 2 26', '', 2.5, '#f0b62a'], ['M47 56h0M53 56h0', '', 3.5], ...bocca(m, 50, 67, 9),
      ['M24 34c-5-10 0-20 8-24 1 7 0 12-4 16 5-8 10-12 18-13-2 7-7 11-13 12 7-2 12-1 17 3M76 34c5-10 0-20-8-24-1 7 0 12 4 16-5-8-10-12-18-13 2 7 7 11 13 12-7-2-12-1-17 3', '#4fa64a', 3.5]],
    m => [ // Gino, piccione viaggiatore col casco da aviatore
      ['M18 98c0-18 12-28 32-28s32 10 32 28z', '#e5484d', 5], ['M30 80q20 12 40 0', '', 4, '#fff'], ['M24 48c0-22 10-34 26-34s26 12 26 34-10 34-26 34-26-12-26-34z', '#9fb6cf', 5], ['M38 70q12 9 24 0l-3 9q-9 5-18 0z', '#6fd0b0', 0],
      ['M22 48C19 22 32 8 50 8s31 14 28 40l-7 2c0-16-6-22-21-22s-21 6-21 22z', '#8a5a33', 5], [C(39, 22, 10), '#bfe9ff', 4], [C(61, 22, 10), '#bfe9ff', 4], ['M34 20l6-5M56 20l6-5', '', 3, '#fff'],
      ...occhi(m, 38, 62, 46, 9), ['M50 50l-9 9q9 13 18 0z', '#ffb52b', 4], ['M44 58h12', '', 3], ['M43 52q7-7 14 0', '#fff', 3]],
    m => [ // Ugo, rana da laboratorio con gli occhialoni
      ['M14 98c2-16 14-22 36-22s34 6 36 22z', '#fff', 5], ['M50 78l-9 12M50 78l9 12', '', 4], [C(27, 27, 17), '#62c462', 5], [C(73, 27, 17), '#62c462', 5], ['M8 56c0-20 16-32 42-32s42 12 42 32-16 30-42 30S8 76 8 56z', '#62c462', 5], ['M13 62q37 30 74 0-6 22-37 22T13 62z', '#c9efa0', 0],
      ['M12 34q38-14 76 0', '', 6, '#e8622d'], [C(29, 30, 16), '#d7f6ff', 5, '#e8622d'], [C(71, 30, 16), '#d7f6ff', 5, '#e8622d'], ...m === 'si' ? occhi(m, 29, 71, 31, 10) : [[C(31, 31, 6.5), INK], [C(69, 31, 6.5), INK], [C(33, 28, 2.3), '#fff'], [C(71, 28, 2.3), '#fff']],
      [C(44, 49, 1.8), INK], [C(56, 49, 1.8), INK], ...m === 'si' ? [['M26 58h48q-2 20-24 20T26 58z', '#b3273a', 4], ['M38 72q12-8 24 0-12 9-24 0z', '#ff8f9e']] : [[m === 'no' ? 'M30 68q20-12 40 0' : 'M24 58q26 20 52 0', '', 4.5]], [C(20, 60, 5), '#ff9c8a'], [C(80, 60, 5), '#ff9c8a']],
    m => [ // Briciola, topo di biblioteca col basco
      [C(20, 36, 17), '#b7a9c9', 5], [C(80, 36, 17), '#b7a9c9', 5], [C(20, 37, 9), '#ffb3c4'], [C(80, 37, 9), '#ffb3c4'], ['M22 98c2-12 12-18 28-18s26 6 28 18z', '#5f4bb0', 5], ['M50 92c-18 0-30-14-30-34s12-32 30-32 30 12 30 32-12 34-30 34z', '#cdc1dc', 5], ['M50 90c-11 0-18-8-18-17s8-13 18-13 18 4 18 13-7 17-18 17z', '#f5eefa', 0],
      ['M18 30c-4-18 16-26 36-24 18 1 30 8 28 20-1 8-12 8-30 7s-30 4-34-3z', '#d8404a', 5], ['M52 7l2-6', '', 5], ...occhi(m, 37, 63, 52, 8), [C(37, 52, 13), '', 4, '#4a3a2a'], [C(63, 52, 13), '', 4, '#4a3a2a'], ['M49 51h2', '', 4, '#4a3a2a'],
      [C(50, 68, 5, 4), '#ff7f9c', 3], ...m === 'si' ? bocca(m, 50, 76, 7) : [[m === 'no' ? 'M43 82q7-6 14 0' : 'M50 73v4M43 77q3.500 4 7 0 3.500 4 7 0', '', 3.5]], ['M30 70l-16-3M30 75l-15 4M70 70l16-3M70 75l15 4', '', 2.5]],
    m => [ // Diva, gatta con gli occhiali a stella
      ['M16 98c2-16 14-22 34-22s32 6 34 22z', '#7d3cb5', 5], ['M14 50L16 8l24 18zM86 50L84 8 60 26z', '#ffb36b', 5], ['M21 32l1-14 11 9zM79 32l-1-14-11 9z', '#ff8fae'], ['M50 84C26 84 12 72 12 52s14-32 38-32 38 12 38 32-14 32-38 32z', '#ffb36b', 5], ['M50 21v14M39 22l3 10M61 22l-3 10', '', 4, '#d97a2c'], ['M50 82c-13 0-21-6-21-14s9-10 21-10 21 2 21 10-8 14-21 14z', '#fff1df', 0],
      [star(32, 47, 19, .55), m === 'no' ? '#8a5fd0' : '#ff3f8e', 4], [star(68, 47, 19, .55), m === 'no' ? '#8a5fd0' : '#ff3f8e', 4], ['M44 46q6-4 12 0', '', 4], ['M26 45l6-6M62 45l6-6', '', 3.5, '#fff'],
      ['M45 62h10l-5 5z', '#ff6f8e', 3], ...m === 'si' ? bocca(m, 50, 71, 8) : [[m === 'no' ? 'M42 77q8-8 16 0' : 'M42 71q4 5 8 0 4 5 8 0', '', 3.5]], ['M24 66L6 63M24 71L7 75M76 66l18-3M76 71l17 4', '', 2.5], ...[30, 40, 50, 60, 70].map((x, i) => [C(x, [88, 91, 92, 91, 88][i], 4.5), '#fff', 2.5])],
    m => [ // Scatto, lepre con la fascia da corsa
      ['M36 40C22 26 20 2 30 2s18 18 18 34zM64 40C78 26 80 2 70 2S52 20 52 36z', '#d6a06a', 5], ['M36 32c-6-10-7-22-4-23s9 11 10 23zM64 32c6-10 7-22 4-23s-9 11-10 23z', '#ffb9b0'], ['M20 98c2-14 12-18 30-18s28 4 30 18z', '#2f7fe0', 5], ['M50 82l-8 12h16z', '#fff', 3], ['M50 92c-20 0-32-12-32-30s12-32 32-32 32 14 32 32-12 30-32 30z', '#d6a06a', 5], ['M50 90c-12 0-20-7-20-15s9-12 20-12 20 4 20 12-8 15-20 15z', '#fff3e2', 0],
      ['M20 50c8-14 52-14 60 0l1-8C70 26 30 26 19 42z', '#e5322d', 4.5], ['M34 38q16-5 32 0', '', 3, '#fff'], ...occhi(m, 37, 63, 58, 9), ['M45 68h10l-5 5z', '#ff6f8e', 3], ['M43 76h14v9q-7 4-14 0z', '#fff', 3], ['M50 76v10', '', 2.5], ...m === 'no' ? [['M36 82q4-6 8-5M64 82q-4-6-8-5', '', 3.5]] : [['M34 73q6 6 16 3 10 3 16-3', '', 3.5]]]
  ];
  // Le facce dei giocatori: il paio di occhi del covo, nel colore del posto, con qualcosa in testa
  const SKIN = ['#ff9355', '#45d3b8', '#ff8fc8', '#93b7ff'], TESTE = {
    a: ['Ciuffo', [['M44 26C36 12 42 4 50 2c-2 6 0 9 6 8-2 4 0 6 6 5-4 3-4 7-4 11z', '#8a4b2a', 4]]], b: ['Cuoco', [['M27 30c-14-2-14-20 2-20C32-2 50-3 54 5c10-6 24 2 19 14 6 8-2 13-7 11v6H31z', '#fff', 4.5], ['M31 29h35', '', 3.5]]],
    c: ['Corona', [['M28 30l-4-24 14 10L50 2l12 14L76 6l-4 24z', '#ffcf3d', 4.5], [C(50, 22, 3.5), '#e5322d'], [C(37, 24, 2.6), '#2f7fe0'], [C(63, 24, 2.6), '#2f7fe0']]], d: ['Cilindro', [['M33 26L30 0h40l-3 26z', '#4b3a63', 4.5], ['M31.500 17h37', '', 7, '#e5322d'], ['M18 27q32 8 64 0', '', 7]]],
    e: ['Cuffie', [['M16 50C14 16 32 8 50 8s36 8 34 42', '', 7, '#3a3350'], [R(6, 44, 15, 26, 7), '#e5322d', 4.5], [R(79, 44, 15, 26, 7), '#e5322d', 4.5]]], f: ['Fiore', [...[0, 1, 2, 3, 4].map(i => [C(66 + cos(i * 1.257) * 11, 20 + sin(i * 1.257) * 11, 7.5), '#ff6fb0', 3.5]), [C(66, 20, 6.5), '#ffd84a', 3.5]]],
    g: ['Baffoni', [['M28 25c0-14 8-20 22-20s22 6 22 20z', '#3a3350', 4.5], ['M18 26q32 7 64 0', '', 6.5], ['M50 70c-6-6-16-5-19 1-3 5-9 4-10 0 0 9 12 14 20 10 5-2 8-5 9-8 1 3 4 6 9 8 8 4 20-1 20-10-1 4-7 5-10 0-3-6-13-7-19-1z', '#5b3420', 3]]], h: ['Festa', [['M32 30L54-4l14 32q-18 6-36 2z', '#45b0ff', 4.5], ['M38 22l25 2M44 12l15 2', '', 4, '#ffd84a'], [C(54, -2, 5), '#ff6fb0', 3]]],
    i: ['Occhiali da sole', [['M16 42h68', '', 5], [R(18, 40, 28, 19, 8), INK, 4], [R(54, 40, 28, 19, 8), INK, 4], ['M25 46l7-3M61 46l7-3', '', 3, '#fff']]], j: ['Professore', [[C(35, 50, 15), '', 4, '#6b4a2a'], [C(65, 50, 15), '', 4, '#6b4a2a'], ['M49 50h2', '', 4, '#6b4a2a'], ['M50 92l-16-8v16zM50 92l16-8v16z', '#e5322d', 4], ['M24 24q6-12 16-10M76 24q-6-12-16-10', '', 11], ['M24 24q6-12 16-10M76 24q-6-12-16-10', '', 4.5, '#f4f0fa']]],
    k: ['Pirata', [['M15 36C18 10 34 6 50 6s32 4 35 30q-35-12-70 0z', '#e5322d', 4.5], [C(34, 20, 3), '#fff'], [C(50, 16, 3), '#fff'], [C(66, 20, 3), '#fff'], ['M84 34l12-6-4 14z', '#e5322d', 4], ['M18 42l60 4', '', 3.5], [C(65, 50, 12), INK, 3]]], l: ['Paperella', [['M34 24c-4-10 6-14 12-10 0-10 14-14 20-6 4 6 2 10-1 12 6 2 3 10-8 10H44c-6 0-9-2-10-6z', '#ffd84a', 4], ['M66 10l10 2-9 5z', '#ff8a2a', 3], [C(60, 9, 1.8), INK]]]
  };
  const viso = (posto, t, m) => { // m: '' | 'si' | 'no' | 'off'
    const s = typeof posto === 'number' ? SKIN[posto] : posto, T = TESTE[t] || TESTE.a, sotto = t === 'd' || t === 'e' && 0; return [['M12 60C12 30 26 18 50 18s38 12 38 42c0 24-12 34-38 34S12 84 12 60z', m === 'off' ? '#b9adc4' : s, 5], ...m === 'off' ? [['M26 54q8 6 16 0M58 54q8 6 16 0', '', 5]] : occhi(m, 35, 65, 50, 12, 6), ...t === 'g' ? [] : bocca(m, 50, 76, 9), ...T[1]];
  };
  const MACCHIA = 'M50 6c10 14 8 20 20 20 14 0 22 12 18 24-3 9 6 14 2 24-5 12-18 6-26 12s-22 12-32 4-4-16-14-22S2 46 12 34s18-2 24-12 6-16 14-16z', AIUTO = [
    [[C(50, 50, 42), '#fff', 6], ['M50 8a42 42 0 0 1 0 84z', '#ffcf3d', 6], ['M24 50l8 9 12-18', '', 7, '#35a34a'], ['M62 42l16 16M78 42L62 58', '', 7]],
    [[R(8, 24, 54, 54, 12), '#ffcf3d', 6], [R(38, 10, 54, 54, 12), '#fff', 6], ['M50 38l10 11 20-22', '', 8, '#35a34a']],
    [[MACCHIA, '#4a3f9e', 6], [C(40, 42, 7), '#8f84e0'], [C(62, 60, 4.5), '#8f84e0']],
    [[C(50, 56, 36), '#fff', 6], ['M40 8h20M50 8v12M80 22l8 8', '', 7], ['M50 56L50 34', '', 7], ['M50 56l16 8', '', 7, '#e5322d'], [C(50, 56, 5), INK]]
  ];
  const ALTRE = { sfida: [['M14 18l50 50M86 18L36 68', '', 15], ['M14 18l50 50M86 18L36 68', '', 7, '#e8eef6'], ['M52 74l22-22M48 74L26 52', '', 8, '#ffb52b'], ['M66 70l16 18M34 70L18 88', '', 12], ['M66 70l16 18M34 70L18 88', '', 5, '#b9762f']], casa: [['M50 10L8 48h12v40h60V48h12z', '#fff', 6], ['M42 88V62h16v26', '#ffcf3d', 5], ['M43 34q0-7 7-7t7 6-7 9v3', '', 5]] };

  const svg = (f, cls = '', box = '0 0 100 100') => `<svg viewBox="${box}" class="${cls}" aria-hidden="true">${f.map(([d, r, w, k]) => `<path d="${d}" fill="${r || 'none'}"${w ? ` stroke="${k || INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`).join('')}</svg>`;
  const dipingi = (x, f, px, py, z, giro = 0) => { x.save(); x.translate(px, py); x.rotate(giro); x.scale(z / 100, z / 100); x.translate(-50, -50); x.lineJoin = x.lineCap = 'round'; for (const [d, r, w, k] of f) { const p = new Path2D(d); if (r) { x.fillStyle = r; x.fill(p); } if (w) { x.strokeStyle = k || INK; x.lineWidth = w; x.stroke(p); } } x.restore(); };
  const nodo = s => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstChild; };
  const faccia = (c, m, cls) => nodo(svg(FACCE[c](m || ''), cls, '-3 -3 106 103')), testa = (p, t, m, cls) => nodo(svg(viso(p, t, m), cls, '4 -10 92 108')), aiuto = (k, cls) => nodo(svg(AIUTO[k], cls, '-2 -2 104 104')), altra = (k, cls) => nodo(svg(ALTRE[k], cls, '0 0 100 100'));

  // La ruota: spicchi larghi uguali, il nome sta fuori. list = [{ c: categoria | 6 | 7, col }]
  function ruota(list) {
    const n = list.length, A = 2 * PI / n, P = (a, r) => (100 + sin(a) * r).toFixed(2) + ' ' + (100 - cos(a) * r).toFixed(2); let s = `<circle cx="100" cy="100" r="98" fill="${INK}"/>`;
    list.forEach((q, i) => { const a = i * A - A / 2, b = a + A; s += `<path d="M100 100L${P(a, 91)}A91 91 0 0 1 ${P(b, 91)}z" fill="${q.col}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`; });
    list.forEach((q, i) => { const z = n > 7 ? 44 : 50, f = q.c < 6 ? FACCE[q.c]('') : ALTRE[q.c === 6 ? 'sfida' : 'casa']; s += `<g transform="rotate(${i * 360 / n} 100 100) translate(${100 - z / 2} ${35 - z / 2}) scale(${z / 100})">${svg(f).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`; });
    for (let i = 0; i < n * 2; i++) { const a = i * A / 2; s += `<circle cx="${(100 + sin(a) * 94.500).toFixed(1)}" cy="${(100 - cos(a) * 94.500).toFixed(1)}" r="2.3" fill="${i % 2 ? '#fff' : '#ffd84a'}"/>`; }
    return nodo(`<svg viewBox="0 0 200 200" class="q-disco" aria-hidden="true">${s}<circle cx="100" cy="100" r="17" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="${star(100, 100, 10, .5)}" fill="#ffcf3d" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></svg>`);
  }
  // Copertina della casa: la ruota a sinistra (o dietro), i sei personaggi in fila
  function cover(x, w, h) {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6c3fc0'); g.addColorStop(1, '#3a1d78'); x.fillStyle = g; x.fillRect(0, 0, w, h); const largo = w > h * 2.6, cx = w / 2, cy = h * (largo ? 1.15 : .92);
    x.save(); x.translate(cx, cy); for (let i = 0; i < 24; i += 2) { x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, w + h, i * PI / 12, (i + 1) * PI / 12); x.fill(); } x.restore();
    const r = h * (largo ? .98 : .72), k = [QSIM.CAT[0].col, QSIM.CAT[1].col, QSIM.CAT[2].col, QSIM.CAT[3].col, QSIM.CAT[4].col, QSIM.CAT[5].col]; x.save(); x.translate(cx, cy); x.fillStyle = INK; x.beginPath(); x.arc(0, 0, r * 1.05, 0, 7); x.fill(); for (let i = 0; i < 12; i++) { x.fillStyle = k[i % 6]; x.strokeStyle = INK; x.lineWidth = Math.max(1.5, h * .014); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, i * PI / 6 - .1, (i + 1) * PI / 6 - .1); x.closePath(); x.fill(); x.stroke(); } x.restore();
    for (const [a, b] of [[.08, .2], [.2, .1], [.8, .1], [.92, .2], [.05, .5], [.95, .5]]) { x.save(); x.translate(w * a, h * b); x.rotate(a * 9); x.fillStyle = '#ffd84a'; x.font = `400 ${h * .17}px 'Lilita One',sans-serif`; x.textAlign = 'center'; x.strokeStyle = INK; x.lineWidth = h * .035; x.lineJoin = 'round'; x.strokeText('?', 0, 0); x.fillText('?', 0, 0); x.restore(); }
    const z = Math.min(h * .62, w / 5.2), passo = Math.min(z * .92, (w - z) / 5.2), alto = [0, -.1, -.18, -.18, -.1, 0]; for (const i of [0, 5, 1, 4, 2, 3]) dipingi(x, FACCE[i]('si'), w / 2 + (i - 2.5) * passo, h - z * .42 + alto[i] * z, z, (i - 2.5) * .05);
  }
  return { INK, MACCHIA, FACCE, TESTE, SKIN, faccia, testa, aiuto, altra, ruota, cover, nodo, star, viso };
})();

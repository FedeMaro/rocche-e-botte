// Disegni originali: 15 personaggi, blocchi, carro, colline. Unità di misura: 1 = una casella, y verso il basso.
const ART = (() => {
  const INK = '#2a1430', TEAM = ['#ff4d3d', '#1f9df0', '#ffb800'], DARK = ['#c22a22', '#1169b3', '#c47f00'];
  const TINT = { b: '#e8663c', p: '#e9b872', g: '#9a4fc0', t: '#9fb0c0', f: '#f0402c', m: '#3fae6e', a: '#f4ead8', n: '#e33b52', h: '#7a5a4a', x: '#8fa3c4', y: '#ffc928', z: '#c9f1ff', o: '#ff6f91', r: '#c98545', j: '#7ccb3a', l: '#3d4a78', u: '#ffd23f', q: '#ffffff', v: '#a8744f', A: '#ff9a5c', B: '#ffe04a', C: '#ff8a1f', E: '#c3cdd8', K: '#ffc233', d: '#ffc233' };
  const T = Math.PI * 2;
  let c;
  const line = (w = .06, s = INK) => { c.lineWidth = w; c.strokeStyle = s; c.lineCap = c.lineJoin = 'round'; };
  const fs = (f, w = .06) => { c.fillStyle = f; c.fill(); if (w) { line(w); c.stroke(); } };
  const el = (x, y, rx, ry = rx, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, T); };
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const pl = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); };
  const sh = f => { f(); c.save(); c.clip(); c.fillStyle = 'rgba(42,20,48,.18)'; c.beginPath(); c.rect(.12, -1, 1, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; el(-.2, -.12, .1, .2, .3); c.fill(); c.restore(); };
  // occhi + bocca, il cuore dell'espressione
  function face(x, y, r, gap, o, m = {}) {
    const mood = o.mood || 'ok', bl = o.blink ? .12 : 1, lx = (o.look ?? 1) * r * .32, ly = (o.lookY || 0) * r * .3;
    for (const s of [-1, 1]) {
      const X = x + s * gap;
      if (mood === 'ice') { line(.055); c.beginPath(); c.moveTo(X - r * .6, y - r * .5); c.lineTo(X + r * .6, y); c.lineTo(X - r * .6, y + r * .5); c.stroke(); continue; }
      el(X, y, r, r * 1.15 * bl * (mood === 'scared' ? 1.2 : 1)); fs('#fff', .045);
      if (bl === 1) { el(X + lx, y + ly, r * (mood === 'scared' ? .3 : .52)); c.fillStyle = INK; c.fill(); el(X + lx + r * .18, y + ly - r * .2, r * .17); c.fillStyle = '#fff'; c.fill(); }
    }
    if (!m.soft && mood !== 'scared') { /* sopracciglia battagliere */ line(.075); c.beginPath(); c.moveTo(x - gap - r, y - r * 1.75); c.lineTo(x - gap + r * .7, y - r * 1.15); c.moveTo(x + gap + r, y - r * 1.75); c.lineTo(x + gap - r * .7, y - r * 1.15); c.stroke(); }
    if (m.mouth === 0) return; const my = y + (m.my || r * 1.75);
    if (mood === 'scared') { el(x, my + .02, .06, .075); fs('#7c1f3a', .045); }
    else if (mood === 'happy') { c.beginPath(); c.arc(x, my - .03, .12, 0, Math.PI); c.closePath(); fs('#7c1f3a', .045); }
    else { line(.05); c.beginPath(); c.moveTo(x - .09, my); c.quadraticCurveTo(x + .02, my + .08, x + .12, my - .03); c.stroke(); }
  }
  const barrel = (col, band) => {
    const p = () => { c.beginPath(); c.moveTo(-.32, -.36); c.quadraticCurveTo(-.54, .04, -.34, .47); c.lineTo(.34, .47); c.quadraticCurveTo(.54, .04, .32, -.36); c.closePath(); };
    p(); c.fillStyle = col; c.fill(); sh(p); c.save(); p(); c.clip(); c.fillStyle = band; c.fillRect(-.6, -.3, 1.2, .1); c.fillRect(-.6, .3, 1.2, .1); c.restore(); p(); line(.065); c.stroke();
  };
  const feet = (col = INK) => { for (const s of [-1, 1]) { el(s * .17, .47, .13, .07); fs(col, .04); } };
  const CHAR = {
    b(o) { // Botto: barile con elmo-cannone
      feet(); barrel(TINT.b, o.team); c.save(); c.translate(0, -.36); c.rotate(o.aim ?? -.5); rr(-.16, -.16, .62, .32, .08); fs('#4a4560'); rr(.36, -.2, .15, .4, .05); fs('#6c6788'); c.restore();
      c.beginPath(); c.arc(0, -.32, .26, Math.PI, T); c.closePath(); fs('#4a4560'); face(.03, -.02, .115, .13, o);
    },
    p(o) { // Tappino: sughero su una molla
      line(.07, INK); c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(i % 2 ? .17 : -.17, .48 - i * .055); c.stroke(); line(.03, '#dfe6ee'); c.stroke();
      const p = () => { c.beginPath(); c.moveTo(-.26, .2); c.lineTo(-.33, -.4); c.quadraticCurveTo(0, -.55, .33, -.4); c.lineTo(.26, .2); c.closePath(); }; p(); c.fillStyle = TINT.p; c.fill(); sh(p); p(); line(); c.stroke();
      c.fillStyle = '#c08a45'; for (const [x, y] of [[-.2, .08], [.17, .1], [-.05, -.4], [.22, -.33]]) { el(x, y, .035, .02); c.fill(); } rr(-.34, -.36, .68, .11, .04); fs(o.team, .045); face(.02, -.07, .12, .13, o, { brow: 1 });
    },
    g(o) { // Nonna Uva: chicchi, chignon, occhiali
      feet('#6b2f8a'); for (const [x, y, r] of [[-.3, .22, .17], [.3, .22, .17], [0, .32, .17], [-.36, -.03, .16], [.36, -.03, .16], [0, .02, .34]]) { el(x, y, r); fs(TINT.g, .05); el(x - r * .35, y - r * .4, r * .22); c.fillStyle = '#d9a6ee'; c.fill(); }
      el(0, -.52, .15); fs('#e9e3f2'); c.beginPath(); c.moveTo(-.32, -.14); c.quadraticCurveTo(-.3, -.46, 0, -.46); c.quadraticCurveTo(.3, -.46, .32, -.14); c.quadraticCurveTo(0, -.4, -.32, -.14); fs('#e9e3f2'); face(.02, .0, .115, .15, o, { soft: 1 }); line(.045, o.team); for (const s of [-1, 1]) { el(.02 + s * .15, 0, .16); c.stroke(); }
    },
    t(o) { // Vito: metallo e naso a spirale
      feet(); const p = () => rr(-.27, -.5, .54, .96, .2); p(); c.fillStyle = TINT.t; c.fill(); sh(p); p(); line(); c.stroke(); rr(-.42, -.5, .84, .16, .08); fs(o.team); rr(-.27, .24, .54, .1, 0); fs('#6f8194', .04);
      face(0, -.14, .11, .125, o, { my: .28, brow: 1 }); line(.1); const z = () => { c.beginPath(); c.moveTo(.06, .06); for (let i = 1; i < 8; i++) c.lineTo(.06 + i * .07, .06 + (i % 2 ? .08 : -.08) * (1 - i / 11)); c.stroke(); }; z(); line(.045, '#f4f8fb'); z();
    },
    f(o) { // Peperino: peperoncino con cresta di fuoco
      const w = Math.sin((o.time || 0) * 9) * .04; c.beginPath(); c.moveTo(-.2, -.3); c.quadraticCurveTo(-.32 + w, -.58, -.1, -.74); c.quadraticCurveTo(-.06, -.58, .05 + w, -.68); c.quadraticCurveTo(.32, -.52, .2, -.3); c.closePath(); fs('#ffc62b'); c.beginPath(); c.moveTo(-.09, -.32); c.quadraticCurveTo(-.08, -.5, .03 + w, -.55); c.quadraticCurveTo(.14, -.44, .1, -.32); c.fillStyle = '#ff7a1f'; c.fill();
      const p = () => { c.beginPath(); c.moveTo(-.34, -.2); c.quadraticCurveTo(-.3, -.4, 0, -.38); c.quadraticCurveTo(.36, -.4, .36, -.1); c.quadraticCurveTo(.34, .42, -.28, .5); c.quadraticCurveTo(-.12, .3, -.24, .12); c.quadraticCurveTo(-.36, -.02, -.34, -.2); }; p(); c.fillStyle = TINT.f; c.fill(); sh(p); p(); line(); c.stroke();
      c.beginPath(); c.moveTo(-.33, -.26); c.quadraticCurveTo(0, -.12, .36, -.24); c.lineTo(.3, -.38); c.lineTo(-.26, -.38); c.closePath(); fs(o.team, .045); face(.05, -.02, .115, .13, o, { brow: 1 });
    },
    m(o) { // Donna Damigiana: vetro panciuto, collana e tappo
      feet('#e2b45f'); const p = () => { c.beginPath(); c.moveTo(-.13, -.5); c.lineTo(-.13, -.36); c.quadraticCurveTo(-.54, -.22, -.52, .14); c.quadraticCurveTo(-.5, .48, 0, .48); c.quadraticCurveTo(.5, .48, .52, .14); c.quadraticCurveTo(.54, -.22, .13, -.36); c.lineTo(.13, -.5); c.closePath(); };
      p(); c.fillStyle = TINT.m; c.fill(); sh(p); c.save(); p(); c.clip(); c.fillStyle = '#e2b45f'; c.fillRect(-.6, .26, 1.2, .3); line(.03, '#a87a2e'); c.beginPath(); for (let i = -6; i < 7; i++) { c.moveTo(i * .1, .26); c.lineTo(i * .1 + .12, .5); c.moveTo(i * .1 + .12, .26); c.lineTo(i * .1, .5); } c.stroke(); c.restore(); p(); line(.065); c.stroke();
      rr(-.17, -.66, .34, .18, .05); fs('#e9b872'); line(.05); for (let i = -2; i < 3; i++) { el(i * .12, -.27 - Math.abs(i) * -.025, .05); fs(o.team, .03); } face(.02, -.03, .125, .16, o, { brow: 1.1 }); for (const s of [-1, 1]) { el(.02 + s * .32, .12, .06, .035); c.fillStyle = '#ff8fa3'; c.fill(); }
    },
    a(o) { // Cornelio: ariete con le corna a spirale
      feet('#4b3b46'); for (const [x, y] of [[-.28, .2], [.28, .2], [0, .27], [-.33, -.05], [.33, -.05], [0, -.3], [-.2, -.24], [.2, -.24]]) { el(x, y, .19); fs(TINT.a, .055); } el(0, .05, .34, .32); c.fillStyle = TINT.a; c.fill();
      rr(-.2, -.2, .42, .5, .19); fs('#8a6a5c', .05); for (const s of [-1, 1]) { c.save(); c.translate(s * .36, -.16); c.scale(s, 1); line(.2); c.beginPath(); c.arc(0, 0, .13, -2.6, 2); c.stroke(); line(.1, '#ffd98a'); c.stroke(); c.restore(); } rr(-.24, -.46, .48, .12, .05); fs(o.team, .045); face(.01, -.04, .1, .115, o, { my: .2, brow: 1 });
    },
    n(o) { // Nina Calamita: magnete a ferro di cavallo
      feet(); const u = () => { c.beginPath(); c.moveTo(-.44, -.5); c.lineTo(-.44, .06); c.arc(0, .06, .44, Math.PI, 0, true); c.lineTo(.44, -.5); c.lineTo(.2, -.5); c.lineTo(.2, -.24); c.lineTo(-.2, -.24); c.lineTo(-.2, -.5); c.closePath(); }; u(); c.fillStyle = TINT.n; c.fill(); sh(u); u(); line(.065); c.stroke();
      for (const s of [-1, 1]) { rr(s * .32 - .13, -.6, .26, .19, .03); fs('#eef3f7', .05); } if (o.time) { line(.045, '#fff36b'); const k = Math.sin(o.time * 14) * .05; pl(-.14, -.5, -.04, -.56 + k, .04, -.46 - k, .14, -.52); c.stroke(); } face(.01, .02, .12, .145, o, { brow: 1 }); el(0, .45, .06); fs(o.team, .035);
    },
    h(o) { // Talpa Gina: casco da minatore
      feet('#ff9fb0'); const p = () => { c.beginPath(); c.moveTo(-.42, .47); c.quadraticCurveTo(-.46, -.42, 0, -.42); c.quadraticCurveTo(.46, -.42, .42, .47); c.closePath(); }; p(); c.fillStyle = TINT.h; c.fill(); sh(p); p(); line(); c.stroke();
      for (const s of [-1, 1]) { el(s * .4, .26, .13, .1, s * .4); fs('#ffb9c4', .045); } face(0, -.06, .09, .13, o, { brow: 1, my: .27 }); el(.03, .1, .1, .075); fs('#ff7f98', .045); c.beginPath(); c.arc(0, -.26, .37, Math.PI, T); c.closePath(); fs(o.team); rr(-.44, -.3, .88, .09, .04); fs(o.team, .05); el(0, -.44, .1); fs('#fff7a8', .05);
    },
    x(o) { // Fulgenzio: nuvola scontrosa
      const p = () => { c.beginPath(); c.arc(-.27, .06, .22, 1.6, 4.4); c.arc(-.1, -.22, .24, 3.2, 5.6); c.arc(.2, -.14, .22, 4.4, .5); c.arc(.3, .1, .18, 5, 1.7); c.closePath(); };
      line(.05); pl(-.08, .2, -.18, .4, -.04, .37, -.12, .58, .14, .3, .02, .32, .1, .2); c.closePath(); fs('#ffe14a', .05); p(); c.fillStyle = TINT.x; c.fill(); sh(p); p(); line(.065); c.stroke(); face(.02, -.02, .12, .14, o, { brow: 1 }); pl(-.18, -.44, -.05, -.62, .06, -.46, .2, -.6, .24, -.36); fs(o.team, .05);
    },
    y(o) { // Ape Marisa: strisce, ali, alveare in testa
      const k = Math.sin((o.time || 0) * 40) * .12; for (const s of [-1, 1]) { el(s * .4, -.18, .24, .13, s * (-.6 + k)); fs('rgba(225,246,255,.9)', .045); } feet(); const p = () => el(0, .08, .37, .39); p(); c.fillStyle = TINT.y; c.fill(); c.save(); c.clip(); c.fillStyle = '#4b2b1c'; c.fillRect(-.5, .16, 1, .11); c.fillRect(-.5, .36, 1, .2); c.restore(); sh(p); p(); line(.065); c.stroke();
      line(.045); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .12, -.28); c.quadraticCurveTo(s * .14, -.5, s * .28, -.54); c.stroke(); el(s * .28, -.54, .05); fs(o.team, .03); } face(.02, -.06, .13, .145, o, { my: .1, brow: 1 });
    },
    z(o) { // Gelsomino: gelato nel cono
      pl(-.3, .08, .3, .08, 0, .54); c.closePath(); fs('#e8a552'); line(.025, '#a86c22'); c.beginPath(); c.moveTo(-.18, .1); c.lineTo(.08, .4); c.moveTo(0, .1); c.lineTo(.14, .28); c.moveTo(.18, .1); c.lineTo(-.08, .4); c.moveTo(0, .1); c.lineTo(-.14, .28); c.stroke();
      const p = () => { c.beginPath(); c.moveTo(-.38, .1); c.quadraticCurveTo(-.48, -.2, -.26, -.34); c.quadraticCurveTo(-.16, -.64, .1, -.66); c.quadraticCurveTo(.04, -.54, .2, -.42); c.quadraticCurveTo(.48, -.26, .38, .1); c.quadraticCurveTo(.3, .22, .2, .11); c.quadraticCurveTo(.1, .24, 0, .12); c.quadraticCurveTo(-.12, .28, -.2, .11); c.quadraticCurveTo(-.32, .2, -.38, .1); }; p(); c.fillStyle = TINT.z; c.fill(); sh(p); p(); line(); c.stroke();
      for (const [x, y, k] of [[-.2, -.32, '#ff6f91'], [.24, -.28, '#ffc233'], [.02, -.44, '#7ccb3a']]) { c.fillStyle = k; rr(x, y, .1, .045, .02); c.fill(); } rr(-.36, .03, .72, .1, .05); fs(o.team, .045); face(.02, -.13, .115, .135, o, { brow: 1, my: -.0 });
    },
    o(o) { // Fungo Ombrello
      rr(-.24, -.14, .48, .62, .2); fs('#fff1dc'); const p = () => { c.beginPath(); c.moveTo(-.54, -.08); c.quadraticCurveTo(-.5, -.66, 0, -.66); c.quadraticCurveTo(.5, -.66, .54, -.08); c.quadraticCurveTo(0, -.22, -.54, -.08); }; p(); c.fillStyle = TINT.o; c.fill(); c.save(); c.clip(); for (const [x, y, r] of [[-.28, -.32, .1], [.08, -.5, .12], [.34, -.26, .09]]) { el(x, y, r); c.fillStyle = '#fff'; c.fill(); } c.restore(); sh(p); p(); line(.065); c.stroke(); face(.02, .07, .1, .115, o, { soft: 1 }); rr(-.24, .32, .48, .09, .03); fs(o.team, .045);
    },
    r(o) { // Mastro Doga: baffi, berretto, martello
      feet(); barrel(TINT.r, o.team); c.beginPath(); c.arc(-.02, -.3, .3, Math.PI, T); c.closePath(); fs(o.team); rr(.08, -.36, .36, .09, .04); fs(o.team, .05); face(.03, -.06, .1, .12, o, { soft: 1, mouth: 0 }); c.beginPath(); c.moveTo(.03, .1); c.quadraticCurveTo(.2, .04, .32, .2); c.quadraticCurveTo(.16, .26, .03, .18); c.quadraticCurveTo(-.1, .26, -.26, .2); c.quadraticCurveTo(-.14, .04, .03, .1); fs('#fff', .045);
      c.save(); c.translate(.42, .22); c.rotate(.35 + (o.mood === 'happy' ? Math.sin((o.time || 0) * 14) * .5 : 0)); rr(-.035, -.4, .07, .5, .02); fs('#8a5a2e', .04); rr(-.16, -.52, .32, .17, .04); fs('#8e9bab', .05); c.restore();
    },
    j(o) { // Rana Molla
      for (const s of [-1, 1]) { el(s * .34, .36, .2, .13, s * .5); fs('#5aa526', .055); el(s * .3, .47, .16, .055); fs('#ffb800', .04); } const p = () => el(0, .14, .37, .33); p(); c.fillStyle = TINT.j; c.fill(); sh(p); p(); line(.065); c.stroke(); el(.02, .26, .2, .15); c.fillStyle = '#e6f7b5'; c.fill();
      for (const s of [-1, 1]) { el(s * .2, -.24, .19); fs(TINT.j, .06); } face(0, -.25, .125, .2, o, { mouth: 0, soft: 1 }); line(.05); c.beginPath(); c.moveTo(-.2, .07); c.quadraticCurveTo(0, .22, .22, .06); c.stroke(); pl(-.13, .36, .13, .36, .17, .46, -.17, .46); c.closePath(); fs(o.team, .04);
    },
    l(o) { // Lucciola Lux: visiera e lanterna
      const k = .5 + Math.sin((o.time || 0) * 6) * .2; el(0, .3, .42, .34); c.fillStyle = `rgba(214,255,90,${k * .7})`; c.fill(); for (const s of [-1, 1]) { el(s * .36, -.08, .2, .12, s * -.5); fs('rgba(210,235,255,.9)', .045); }
      el(0, .28, .27, .22); fs('#d6ff5a', .06); const p = () => el(0, -.1, .34, .32); p(); c.fillStyle = TINT.l; c.fill(); sh(p); p(); line(.065); c.stroke(); line(.045); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .1, -.4); c.lineTo(s * .22, -.6); c.stroke(); el(s * .22, -.6, .055); fs('#d6ff5a', .035); }
      face(.02, -.12, .115, .135, o, { my: .19 }); rr(-.2, .14, .4, .08, .03); fs(o.team, .04);
    },
    u(o) { // Zio Pannocchia: chicchi e bandoliera
      feet('#4d8a2a'); const p = () => { c.beginPath(); c.ellipse(0, -.06, .28, .54, 0, 0, T); }; p(); c.fillStyle = TINT.u; c.fill(); c.save(); c.clip(); line(.022, '#d99a1e'); c.beginPath(); for (let i = -3; i < 4; i++) { c.moveTo(i * .1, -.7); c.lineTo(i * .1, .5); c.moveTo(-.4, i * .14); c.lineTo(.4, i * .14); } c.stroke(); c.restore(); sh(p); p(); line(.065); c.stroke();
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .04, .48); c.quadraticCurveTo(s * .52, .4, s * .42, -.12); c.quadraticCurveTo(s * .22, .16, s * .04, .48); fs('#6cb93c', .055); } rr(-.27, -.42, .54, .11, .04); fs(o.team, .045); face(.02, -.14, .11, .125, o);
    },
    q(o) { // Oca Tempesta: occhialoni da pilota
      for (const s of [-1, 1]) { el(s * .13, .47, .13, .06); fs('#ff9a2b', .04); } const p = () => { c.beginPath(); c.moveTo(-.5, -.02); c.quadraticCurveTo(-.3, .06, -.18, -.06); c.quadraticCurveTo(-.24, -.64, .06, -.64); c.quadraticCurveTo(.34, -.62, .28, -.2); c.quadraticCurveTo(.5, .44, 0, .45); c.quadraticCurveTo(-.46, .44, -.5, -.02); }; p(); c.fillStyle = TINT.q; c.fill(); sh(p); p(); line(.065); c.stroke();
      c.beginPath(); c.moveTo(-.3, .16); c.quadraticCurveTo(-.02, .06, .14, .22); c.quadraticCurveTo(-.06, .42, -.3, .16); fs('#dfe8f2', .05); pl(.26, -.36, .56, -.26, .27, -.18); c.closePath(); fs('#ff9a2b', .055); rr(-.24, -.47, .5, .09, .02); fs('#7a4a2c', .04); face(.08, -.4, .105, .115, o, { mouth: 0, soft: 1 }); pl(-.18, -.1, .3, -.1, .3, .01, -.02, .02, -.16, .17); c.closePath(); fs(o.team, .045);
    },
    v(o) { // Riccio Rollo: aculei
      c.beginPath(); for (let i = 0; i < 17; i++) { const a = Math.PI * .93 + i * Math.PI * 1.14 / 16, r = i % 2 ? .4 : .62; c.lineTo(Math.cos(a) * r, .1 + Math.sin(a) * r); } c.closePath(); fs('#6b4636'); feet('#8a5a40'); const p = () => el(.02, .14, .38, .33); p(); c.fillStyle = '#f3d3a8'; c.fill(); sh(p); p(); line(.06); c.stroke(); rr(-.33, -.14, .7, .1, .04); fs(o.team, .045); face(.04, .06, .11, .13, o, { my: .22, brow: 1 }); el(.06, .19, .055, .045); c.fillStyle = INK; c.fill();
    },
    A(o) { // Lumaca Colla: guscio con miccia
      c.beginPath(); c.moveTo(-.5, .48); c.quadraticCurveTo(-.4, .28, 0, .32); c.quadraticCurveTo(.18, .3, .16, -.2); c.quadraticCurveTo(.3, -.36, .46, -.18); c.quadraticCurveTo(.56, .48, .3, .48); c.closePath(); fs('#b6e36a', .06); const p = () => el(-.14, .04, .36, .36); p(); c.fillStyle = TINT.A; c.fill(); sh(p); p(); line(.065); c.stroke(); line(.07, '#c65a26'); c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * .42, r = .27 - i * .01; c.lineTo(-.14 + Math.cos(a) * r, .04 + Math.sin(a) * r); } c.stroke();
      line(.05); c.beginPath(); c.moveTo(-.2, -.32); c.quadraticCurveTo(-.24, -.5, -.08, -.52); c.stroke(); el(-.06, -.53, .07 + Math.sin((o.time || 0) * 12) * .02); fs('#ffe14a', .035); for (const s of [0, 1]) { line(.05); pl(.24 + s * .14, -.2, .22 + s * .2, -.42); c.stroke(); } face(.33, -.42, .1, .115, o, { mouth: 0 }); line(.045); c.beginPath(); c.arc(.33, -.1, .08, .3, 2.6); c.stroke(); rr(.17, .08, .32, .09, .03); fs(o.team, .04);
    },
    B(o) { // Banana Bea: occhiali da sole in testa
      const p = () => { c.beginPath(); c.moveTo(-.02, -.68); c.quadraticCurveTo(.12, -.68, .1, -.54); c.quadraticCurveTo(.52, -.12, .26, .3); c.quadraticCurveTo(.02, .6, -.4, .42); c.quadraticCurveTo(-.46, .34, -.36, .3); c.quadraticCurveTo(-.1, .2, -.2, -.1); c.quadraticCurveTo(-.24, -.4, -.04, -.54); c.closePath(); }; p(); c.fillStyle = TINT.B; c.fill(); sh(p); p(); line(.065); c.stroke(); rr(-.07, -.72, .17, .13, .03); fs('#7a5a24', .045); el(-.39, .37, .055); fs('#7a5a24', .035);
      face(.05, -.12, .115, .125, o); c.beginPath(); c.moveTo(-.14, -.36); c.quadraticCurveTo(.1, -.24, .27, -.34); c.lineTo(.22, -.43); c.quadraticCurveTo(.06, -.36, -.1, -.45); c.closePath(); fs(o.team, .045);
    },
    C(o) { // Conte Zucca: mantello e canini
      c.beginPath(); c.moveTo(-.2, -.26); c.lineTo(-.6, -.42); c.lineTo(-.5, .48); c.lineTo(.5, .48); c.lineTo(.6, -.42); c.lineTo(.2, -.26); c.closePath(); fs(o.team); for (const x of [-.26, .26]) { el(x, .1, .2, .33); fs('#e8701a', .055); } const p = () => el(0, .1, .26, .36); p(); c.fillStyle = TINT.C; c.fill(); sh(p); p(); line(.055); c.stroke(); c.beginPath(); c.moveTo(-.06, -.22); c.quadraticCurveTo(-.1, -.46, .1, -.52); c.lineTo(.16, -.42); c.quadraticCurveTo(.06, -.38, .08, -.22); c.closePath(); fs('#4d8a2a', .05);
      face(.02, .02, .12, .15, o, { mouth: 0 }); rr(-.16, .22, .36, .08, .04); fs('#7c1f3a', .035); for (const x of [-.09, .13]) { pl(x - .035, .24, x + .035, .24, x, .35); c.closePath(); fs('#fff', .025); }
    },
    E(o) { // Moka Rina: caffettiera col vapore
      const k = Math.sin((o.time || 0) * 5) * .05; line(.05, '#ffffffd0'); c.beginPath(); c.moveTo(-.1, -.66); c.quadraticCurveTo(-.2 + k, -.78, -.08, -.9); c.moveTo(.1, -.66); c.quadraticCurveTo(k, -.78, .12, -.9); c.stroke(); line(.1); c.beginPath(); c.moveTo(-.24, -.3); c.lineTo(-.48, -.28); c.lineTo(-.42, .1); c.stroke(); const p = () => { c.beginPath(); c.moveTo(-.28, -.44); c.lineTo(.4, -.48); c.lineTo(.22, -.02); c.lineTo(.34, .47); c.lineTo(-.34, .47); c.lineTo(-.22, -.02); c.closePath(); }; p(); c.fillStyle = TINT.E; c.fill(); sh(p); p(); line(.065); c.stroke(); rr(-.27, -.06, .54, .12, .03); fs(o.team, .05); pl(-.26, -.46, 0, -.58, .28, -.47); c.closePath(); fs('#8b98a8', .05); el(0, -.6, .06); fs(INK, .03); face(.02, -.25, .1, .115, o, { mouth: 0, soft: 1 }); line(.05); c.beginPath(); c.arc(.02, .18, .1, .2, 2.9); c.stroke();
    },
    K(o) { // Gran Botte incoronata
      feet('#7a4a1c'); barrel(TINT.K, o.team); pl(-.3, -.36, -.37, -.7, -.17, -.54, 0, -.78, .17, -.54, .37, -.7, .3, -.36); c.closePath(); fs('#fff07a'); for (const [x, y] of [[-.37, -.7], [0, -.78], [.37, -.7]]) { el(x, y, .055); fs(o.team, .035); } face(.02, -.03, .13, .155, o, { soft: 1 }); el(.02, .4, .06, .045); fs('#7a4a1c', .035);
    }
  };
  CHAR.d = o => { CHAR.K(o); if (o.mark) { rr(-.3, .12, .6, .26, .05); fs('#fff', .04); c.fillStyle = INK; c.font = '800 .2px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('FINTA', 0, .32); } };
  // Stanza in sezione, lato 1, centrata. Prima il fondo con l'arredo, poi (sopra a chi ci abita) i muri
  const WALL = { w: ['#d38b45', '#f0b26c', '#a8632a', '#8a5732', '#a06a40'], s: ['#b4b1c4', '#dcdaea', '#8a86a0', '#6f6690', '#8a80ad'], i: ['#66788f', '#9db1c8', '#46566a', '#3f4d66', '#566884'], c: ['#efc98a', '#fdeabf', '#cf9d55', '#a97a45', '#c39256'], e: ['#ff8ad0', '#ffd0ee', '#d957a8', '#c04c98', '#dd6fb4'],
    F: ['#f2cf5b', '#fff0a6', '#c99a2e', '#a8812f', '#c9a04a'], V: ['#6fb04a', '#a9dc74', '#437a34', '#4c6b45', '#648a58'], Z: ['#5b5f7d', '#8a8fb3', '#383b57', '#34374f', '#484c69'], R: ['#d9783f', '#ffb884', '#a04c22', '#7e4530', '#a05c40'], Q: ['#8fe3ee', '#e6fdff', '#4fb0c8', '#4c93ab', '#6fb6c9'], flat: ['#d59abc', '#e8bcd3', '#a86a8d', '#8a5674', '#a56d8e'] };
  function room(ctx, t, k, o = {}) {
    c = ctx; const q = WALL[t]; rr(-.47, -.47, .94, .94, .06); c.fillStyle = q[3]; c.fill(); if (o.ruin) { c.fillStyle = 'rgba(255,240,200,.28)'; c.fill(); line(.03); c.beginPath(); c.moveTo(-.1, -.4); c.lineTo(.02, -.2); c.lineTo(-.08, -.05); c.moveTo(.02, -.2); c.lineTo(.2, -.12); c.stroke(); return; }
    line(.022, q[4]); c.beginPath(); for (let i = 0; i < 4; i++) { const y = -.26 + i * .19; c.moveTo(-.42, y); c.lineTo(.42, y); if (t !== 'w') for (const x of [-.22, .22]) { const z = x + (i % 2 ? .11 : 0); c.moveTo(z, y); c.lineTo(z, y + .19); } } c.stroke();
    const g = c.createRadialGradient(0, .05, .05, 0, .05, .5); g.addColorStop(0, 'rgba(255,222,130,.5)'); g.addColorStop(1, 'rgba(255,222,130,0)'); c.fillStyle = g; c.fillRect(-.45, -.45, .9, .9); if (!o.empty) return;
    const f = k * 7 % 5, w = Math.sin((o.time || 0) * 11 + k) * .012; // arredo delle stanze libere
    if (f === 0) { el(-.12, .24, .13, .15); fs('#c9803f', .035); line(.025, '#7a4a1c'); c.beginPath(); c.moveTo(-.24, .19); c.lineTo(0, .19); c.moveTo(-.24, .3); c.lineTo(0, .3); c.stroke(); el(.15, .28, .1, .11); fs('#d99552', .035); }
    if (f === 1) { rr(-.24, .16, .48, .06, .02); fs('#c9803f', .035); line(.045); c.beginPath(); c.moveTo(-.17, .22); c.lineTo(-.17, .38); c.moveTo(.17, .22); c.lineTo(.17, .38); c.stroke(); rr(-.13, -.02, .09, .18, .03); fs('#3fae6e', .03); rr(.05, .06, .11, .1, .02); fs('#ffe14a', .03); }
    if (f === 2) { c.beginPath(); c.moveTo(-.15, -.18); c.lineTo(.15, -.18); c.quadraticCurveTo(.17, .1, 0, .2); c.quadraticCurveTo(-.17, .1, -.15, -.18); fs(TEAM[o.team || 0], .04); line(.04, '#fff'); c.beginPath(); c.moveTo(0, -.14); c.lineTo(0, .13); c.moveTo(-.11, -.04); c.lineTo(.11, -.04); c.stroke(); }
    if (f === 3) { rr(-.19, .13, .38, .25, .04); fs('#a8632a', .04); rr(-.19, .13, .38, .09, .04); fs('#d38b45', .035); rr(-.035, .18, .07, .08, .02); fs('#ffe14a', .025); }
    if (f === 4) { line(.045); c.beginPath(); c.moveTo(0, .14); c.lineTo(0, -.02); c.stroke(); c.beginPath(); c.moveTo(-.08, -.02); c.quadraticCurveTo(-.09, -.16, w, -.26); c.quadraticCurveTo(.1, -.14, .08, -.02); c.closePath(); fs('#ff9a2b', .035); el(0, -.05, .035, .05); c.fillStyle = '#ffe14a'; c.fill(); }
  }
  function wall(ctx, t, k, o = {}) {
    c = ctx; const q = WALL[o.flat ? 'flat' : t], hp = o.hp ?? 1, s = k % 2 ? 1 : -1;
    if (o.ruin) { // muro sfondato: resta un bordo spezzato con le macerie a terra
      for (const m of [1, -1]) { pl(m * .5, .5, m * .5, -.5, m * .16, -.5, m * .22, -.4, m * .34, -.43, m * .4, -.3, m * .36, -.12, m * .43, 0, m * .38, .2, m * .3, .33, m * .12, .4, m * .14, .5); c.closePath(); fs(q[0], .035); } for (const [x, y, r] of [[-.17, .43, .07], [0, .45, .05], [.16, .42, .08]]) { rr(x - r, y - r * .8, r * 2, r * 1.6, .02); fs(q[1], .03); } return;
    }
    const j = t === 'e' && !o.flat ? Math.sin((o.time || 0) * 4 + k) * .012 : 0, path = () => { c.beginPath(); c.roundRect(-.5 - j, -.5 + j, 1 + 2 * j, 1 - j, t === 'e' ? .17 : .05); c.moveTo(-.37, .39); c.lineTo(.37, .39); c.lineTo(.37, -.18); c.quadraticCurveTo(.35, -.39, 0, -.39); c.quadraticCurveTo(-.35, -.39, -.37, -.18); c.closePath(); };
    path(); c.fillStyle = q[0]; c.fill('evenodd'); c.save(); path(); c.clip('evenodd'); c.fillStyle = q[1]; c.fillRect(-.5, -.5, 1, .055); c.fillRect(-.5, -.5, .04, 1); c.fillStyle = q[2]; c.fillRect(-.5, .455, 1, .05); c.fillRect(.455, -.5, .05, 1);
    line(.028, q[2]); c.beginPath(); if (t === 's') for (const [x, y, X, Y] of [[-.5, -.2, -.3, -.2], [-.5, .1, -.37, .1], [.5, -.05, .37, -.05], [.5, .24, .37, .24], [-.17, -.5, -.17, -.36], [.19, -.5, .19, -.36], [0, .39, 0, .5]]) { c.moveTo(x, y); c.lineTo(X, Y); }
    if (t === 'w') { c.moveTo(-.435, -.3); c.lineTo(-.435, .4); c.moveTo(.435, -.3); c.lineTo(.435, .4); c.moveTo(-.4, -.445); c.lineTo(.4, -.445); } c.stroke();
    if (t === 'i' || t === 'w') { c.fillStyle = t === 'i' ? q[1] : q[2]; for (const x of [-.435, .435]) for (const y of [-.435, 0, .435]) { el(x, y, .03); c.fill(); } } if (t === 'c') { c.fillStyle = q[2]; for (const [x, y] of [[-.43, -.2], [.43, -.1], [-.44, .25], [.42, .3], [-.2, -.44], [.24, -.43], [.05, .44]]) { el(x, y, .04, .022, .4); c.fill(); } }
    if (t === 'e' && !o.flat) { el(-.33, -.4, .07, .04, -.5); c.fillStyle = '#fff'; c.fill(); }
    if (t === 'F') { line(.024, q[2]); c.beginPath(); for (let i = 0; i < 9; i++) { const y = -.44 + i * .11, d = i % 2 ? .05 : -.04; for (const x of [-.5, .38]) { c.moveTo(x, y); c.lineTo(x + .12, y + d); } } for (let i = 0; i < 7; i++) { c.moveTo(-.34 + i * .11, -.5); c.lineTo(-.3 + i * .11, -.39); } c.stroke(); line(.05, '#c4502e'); c.beginPath(); for (const y of [-.02, .26]) for (const x of [-.5, .37]) { c.moveTo(x, y); c.lineTo(x + .13, y); } c.stroke(); }
    if (t === 'V') { for (const [x, y, r] of [[-.44, -.36, .09], [-.43, -.02, .07], [-.45, .3, .09], [.43, -.2, .08], [.45, .12, .07], [.43, .38, .08], [-.2, -.46, .08], [.1, -.47, .09], [.32, -.44, .07]]) { el(x, y, r, r * .8); c.fillStyle = q[1]; c.fill(); } for (const [x, y] of [[-.43, .12], [.43, -.38], [-.05, -.44]]) { el(x, y, .035); c.fillStyle = '#fff'; c.fill(); el(x, y, .015); c.fillStyle = '#ffc62b'; c.fill(); } }
    if (t === 'Z') { c.fillStyle = q[2]; for (const [x, y, w, h] of [[-.5, -.14, .14, .05], [.36, -.14, .14, .05], [-.5, .18, .14, .05], [.36, .18, .14, .05]]) c.fillRect(x, y, w, h); for (const x of [-.435, .435]) for (const y of [-.32, .02, .34]) { rr(x - .045, y - .045, .09, .09, .02); c.fillStyle = q[1]; c.fill(); } rr(-.13, -.49, .26, .09, .03); c.fillStyle = q[1]; c.fill(); }
    if (t === 'R') { line(.03, q[2]); c.beginPath(); for (const y of [-.2, .12, .4]) for (const x of [-.5, .37]) { c.moveTo(x, y); c.lineTo(x + .13, y); } c.stroke(); for (const [x, y] of [[-.435, -.03], [.435, -.03]]) { c.beginPath(); c.moveTo(x + .03, y - .12); c.lineTo(x - .045, y + .02); c.lineTo(x + .005, y + .02); c.lineTo(x - .03, y + .14); c.lineTo(x + .05, y - .02); c.lineTo(x, y - .02); c.closePath(); c.fillStyle = '#fff36b'; c.fill(); } }
    if (t === 'Q') { c.globalAlpha = .8; for (const [x, y, h] of [[-.5, -.4, .3], [-.47, .02, .24], [.4, -.24, .3], [.43, .14, .22], [-.24, -.5, .1], [.12, -.5, .1]]) { pl(x, y + h, x + .035, y, x + .09, y + h * .4); c.closePath(); c.fillStyle = q[1]; c.fill(); } c.globalAlpha = 1; line(.02, q[2]); c.beginPath(); c.moveTo(-.5, -.1); c.lineTo(-.37, .02); c.moveTo(.5, .06); c.lineTo(.37, -.04); c.moveTo(-.02, -.5); c.lineTo(.05, -.39); c.stroke(); }
    c.restore();
    path(); line(.045); c.stroke();
    if (hp < .75) { line(.035); c.beginPath(); c.moveTo(-.5 * s, -.3); c.lineTo(-.42 * s, -.22); c.lineTo(-.45 * s, -.12); c.lineTo(-.37 * s, -.03); if (hp < .5) { c.moveTo(.1 * s, -.5); c.lineTo(.16 * s, -.44); c.lineTo(.08 * s, -.38); c.moveTo(.5 * s, .1); c.lineTo(.43 * s, .15); c.lineTo(.45 * s, .24); c.lineTo(.37 * s, .3); } c.stroke(); }
    if (hp < .3) for (const [x, y] of [[-.5 * s, .22], [.5 * s, -.32], [-.12 * s, -.5]]) { pl(x, y - .1, x * .74, y + .02 * s, x, y + .11); c.closePath(); c.fillStyle = INK; c.fill(); }
  }
  function roof(ctx, team, time) { // tetto a punta delle torrette, origine sul bordo alto della stanza
    c = ctx; c.beginPath(); c.moveTo(-.6, .04); c.quadraticCurveTo(-.2, -.2, 0, -.68); c.quadraticCurveTo(.2, -.2, .6, .04); c.closePath(); fs(TEAM[team], .05); c.save(); c.clip(); c.fillStyle = DARK[team]; c.beginPath(); c.moveTo(.12, .06); c.quadraticCurveTo(.1, -.3, 0, -.68); c.lineTo(.7, .06); c.fill(); c.restore(); line(.035, 'rgba(255,255,255,.45)'); c.beginPath(); c.moveTo(-.36, -.05); c.quadraticCurveTo(-.15, -.2, -.05, -.42); c.stroke(); el(0, -.7, .055); fs('#ffe14a', .04);
  }
  // o: team (indice), look, mood, blink, time, hp (0-1), k, mark
  function piece(ctx, t, o = {}) {
    c = ctx; const q = { ...o, team: TEAM[o.team || 0] };
    if (CHAR[t]) { const s = o.sq || 0; c.save(); c.translate(0, .5); c.scale(1 + s * .6, 1 - s); c.translate(0, -.5); CHAR[t](q); c.restore(); if (o.mood === 'ice') { rr(-.5, -.55, 1, 1.05, .14); c.fillStyle = 'rgba(170,230,255,.55)'; c.fill(); line(.05, '#fff'); c.stroke(); } else if (o.hp < .5) { c.save(); c.translate(-.24, .2); c.rotate(-.6); rr(-.13, -.05, .26, .1, .04); fs('#ffe0c2', .035); c.restore(); } }
    else { room(ctx, t, o.k ?? 2, { team: o.team, empty: 1, time: o.time }); wall(ctx, t, o.k || 0, o); }
  }
  // carro con le ruote: origine in basso al centro, largo 7
  function cart(ctx, team, spin, ice) {
    c = ctx; rr(-3.75, -.98, 7.5, .5, .2); fs(TEAM[team], .08); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-3.5, -.9, 7, .1); c.fillStyle = DARK[team]; c.fillRect(-3.6, -.65, 7.2, .12);
    for (const x of [-2.7, 0, 2.7]) { c.save(); c.translate(x, -.42); c.rotate(spin); el(0, 0, .44); fs('#8a4f2a', .09); el(0, 0, .3); fs('#d99552', .04); line(.07, '#8a4f2a'); c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * .3, Math.sin(a) * .3); c.lineTo(-Math.cos(a) * .3, -Math.sin(a) * .3); } c.stroke(); el(0, 0, .1); fs('#ffe08a', .04); c.restore(); if (ice) { rr(x - .55, -.12, 1.1, .16, .06); c.fillStyle = 'rgba(190,238,255,.9)'; c.fill(); } }
  }
  const MC = { w: ['#d38b45', '#eeb06a'], s: ['#b4b1c4', '#d6d4e2'], i: ['#66788f', '#8fa2b8'], c: ['#efc98a', '#fbe2b4'], F: ['#f2cf5b', '#fff0a6'], V: ['#6fb04a', '#a9dc74'], Z: ['#5b5f7d', '#8a8fb3'], R: ['#d9783f', '#ffb884'], Q: ['#8fe3ee', '#e6fdff'] };
  // barretta di vita, centrata; h in unità di stanza
  function bar(ctx, x, y, w, h, v, a = 1) { c = ctx; c.globalAlpha = a; rr(x - w / 2 - h * .45, y - h * .95, w + h * .9, h * 1.9, h * .9); c.fillStyle = INK; c.fill(); if (v > 0) { rr(x - w / 2, y - h / 2, Math.max(h, w * v), h, h / 2); c.fillStyle = v > .6 ? '#59d64a' : v > .3 ? '#ffc62b' : '#ff4d3d'; c.fill(); } c.globalAlpha = 1; }
  function merlon(ctx, t, x, y) { c = ctx; for (const d of [-.34, 0, .34]) { rr(x + d - .12, y - .2, .24, .26, .04); fs(MC[t][0], .055); c.fillStyle = MC[t][1]; c.fillRect(x + d - .08, y - .17, .16, .05); } }
  function plant(ctx, th, kind, sway) {
    c = ctx; const col = [['#3fa34d', '#69c95a'], ['#c9553a', '#f08a3c'], ['#5a78c8', '#9db6f0']][th]; c.transform(1, 0, -sway, 1, 0, 0);
    if (kind === 0) { rr(-.16, -1.7, .32, 1.8, .08); fs('#8a5a3a', .08); for (const [x, y, r] of [[-.6, -1.9, .65], [.6, -1.9, .65], [0, -2.5, .85]]) { el(x, y, r); fs(col[0], .1); } for (const [x, y, r] of [[-.6, -1.95, .55], [.55, -1.95, .55], [0, -2.45, .78]]) { el(x, y, r); c.fillStyle = col[0]; c.fill(); } el(-.25, -2.75, .4, .28, -.4); c.fillStyle = col[1]; c.fill(); }
    else if (kind === 1) { rr(-.12, -.6, .24, .7, .05); fs('#8a5a3a', .07); for (const [y, w] of [[-.4, .95], [-1.1, .75], [-1.75, .52]]) { c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y + .22, w, y); c.lineTo(0, y - 1.05); c.closePath(); fs(col[0], .09); pl(-w * .5, y - .14, 0, y - .85, -.06, y - .1); c.closePath(); c.fillStyle = col[1]; c.fill(); } if (th === 2) { pl(-.2, -2.35, 0, -2.8, .2, -2.35); c.closePath(); c.fillStyle = '#fff'; c.fill(); } }
    else if (kind === 2) { for (const [x, r] of [[-.45, .36], [.45, .34], [0, .5]]) { el(x, -r * .7, r); fs(col[0], .08); } el(-.1, -.55, .22, .14, -.4); c.fillStyle = col[1]; c.fill(); for (const [x, y] of [[-.4, -.3], [.2, -.4], [.5, -.2]]) { el(x, y, .07); c.fillStyle = '#ff6f91'; c.fill(); } }
    else { c.beginPath(); c.moveTo(-.6, .1); c.quadraticCurveTo(-.55, -.5, -.05, -.52); c.quadraticCurveTo(.55, -.5, .62, .1); c.closePath(); fs('#a9a4bc', .08); el(-.15, -.3, .2, .1, -.3); c.fillStyle = '#d0ccdd'; c.fill(); }
  }
  function crate(ctx, t, land, time) { // cassa col paracadute: origine alla base
    c = ctx; if (!land) { c.save(); c.rotate(Math.sin(time * 2) * .08); line(.05); c.beginPath(); for (const x of [-1, -.35, .35, 1]) { c.moveTo(x, -2.4); c.lineTo(x > 0 ? .5 : -.5, -1.1); } c.stroke(); c.beginPath(); c.arc(0, -2.4, 1.1, Math.PI, T); c.quadraticCurveTo(.7, -2.65, .37, -2.4); c.quadraticCurveTo(0, -2.65, -.37, -2.4); c.quadraticCurveTo(-.7, -2.65, -1.1, -2.4); fs('#ff6f91', .08); c.restore(); }
    rr(-.6, -1.2, 1.2, 1.2, .16); fs({ h: '#59d64a', r: '#ff4d3d', c: '#ffc62b', o: '#4fb6ff', M: '#ff9ac0', W: '#2fd0c8', P: '#d99552' }[t], .09); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-.5, -1.1, 1, .16); c.translate(0, -.56); if (TOOL[t]) { c.scale(.5, .5); TOOL[t](); return; } c.beginPath();
    if (t === 'h') { c.rect(-.1, -.32, .2, .64); c.rect(-.32, -.1, .64, .2); c.fillStyle = '#fff'; c.fill(); } else { if (t === 'r') { c.moveTo(-.22, .3); c.quadraticCurveTo(-.4, -.1, 0, -.42); c.quadraticCurveTo(.4, 0, .22, .3); } if (t === 'c') { c.moveTo(.1, -.38); c.lineTo(-.24, .06); c.lineTo(0, .06); c.lineTo(-.1, .38); c.lineTo(.24, -.08); c.lineTo(0, -.08); } if (t === 'o') { c.moveTo(-.28, -.28); c.lineTo(.28, -.28); c.quadraticCurveTo(.3, .2, 0, .36); c.quadraticCurveTo(-.3, .2, -.28, -.28); } c.closePath(); fs('#fff', .05); }
  }
  // ---- mappe a più livelli
  const GATE = ['#a06bff', '#ff8a1f', '#2fd0c8'];
  function deck(ctx, P, th) { // piattaforma: origine in alto a sinistra, un'asse per unità
    c = ctx; const n = P.hp.length, on = i => i >= 0 && i < n && P.hp[i] > 0, q = THEME[th];
    const scar = i => { if (P.hp[i] < P.max * .6) { line(.07); pl(i + .3, .04, i + .5, .16, i + .38, .24, i + .6, .4); c.stroke(); } };
    if (P.k === 'l') { rr(.05, 0, n - .1, .44, .14); fs('#ffc62b', .1); c.save(); c.clip(); c.fillStyle = INK; for (let x = -1; x < n; x++) { pl(x, .5, x + .45, .5, x + .95, -.05, x + .5, -.05); c.closePath(); c.fill(); } c.restore(); rr(.05, 0, n - .1, .44, .14); line(.1); c.stroke(); return; }
    if (P.k === 'b') {
      for (let i = 0; i < n; i++) if (on(i)) { if (on(i + 1)) { rr(i + .5, .26, 1, .2, .05); fs('#8a4f2a', .07); } }
      for (let i = 0; i <= n; i += 2) if (on(i) || on(i - 1)) { rr(i - .1, -.95, .2, 1.05, .07); fs('#b9713f', .07); if (on(i) && on(i + 1) && i + 2 <= n) { c.beginPath(); c.moveTo(i, -.8); c.quadraticCurveTo(i + 1, -.42, i + 2, -.8); line(.15); c.stroke(); line(.07, '#ffe0a0'); c.stroke(); } }
      for (let i = 0; i < n; i++) if (on(i)) { rr(i + .04, 0, .92, .36, .09); fs(i % 2 ? '#d99552' : '#c9803f', .08); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(i + .14, .06, .7, .07); scar(i); } return;
    }
    for (let a = 0; a < n; a++) { // isola di roccia: un blocco per ogni tratto ancora intero
      if (!on(a) || on(a - 1)) continue; let b = a; while (on(b)) b++; const w = b - a, dep = x => .55 + Math.min(1.5, w * .35) * Math.sin(Math.PI * Math.max(.04, Math.min(.96, x / w))) + (Math.floor(x * 2 + a) % 2 ? .22 : 0);
      c.beginPath(); c.moveTo(a, .1); c.lineTo(b, .1); for (let x = w; x >= 0; x -= .5) c.lineTo(a + x, dep(x)); c.closePath(); fs(q.dirt, .12); c.save(); c.clip(); c.fillStyle = q.d2; for (let x = .6; x < w; x += 1.5) { el(a + x, .75 + x % 1 * .5, .3, .17, x); c.fill(); } c.restore();
      rr(a - .14, -.1, w + .28, .46, .2); fs(q.grass, .1); c.fillStyle = q.gl; rr(a, -.03, w, .12, .06); c.fill(); for (let i = a; i < b; i++) scar(i);
    }
  }
  function rails(ctx, h) { // guide e carrucole dell'ascensore: origine in basso a sinistra, largo 7
    c = ctx; for (const x of [.1, 6.9]) { rr(x - .14, -h - .9, .28, h + 1, .08); fs('#8fa2b8', .08); line(.05, '#66788f'); c.beginPath(); for (let y = .3; y < h; y += .7) { c.moveTo(x - .1, -y); c.lineTo(x + .1, -y - .3); } c.stroke(); el(x, -h - .9, .34); fs('#ffc62b', .08); el(x, -h - .9, .1); fs(INK, 0); }
  }
  function spring(ctx, k, tx) { // k = quanto è compressa, tx = verso dove lancia
    c = ctx; const h = .95 * (1 - k * .55); rr(-1.1, -.2, 2.2, .3, .1); fs('#66788f', .08); c.beginPath(); for (let i = 0; i < 7; i++) c.lineTo(i % 2 ? .55 : -.55, -.2 - h * i / 6); line(.24); c.stroke(); line(.12, '#dfe9f2'); c.stroke(); rr(-1.2, -h - .45, 2.4, .32, .14); fs('#ff4d3d', .09); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-1, -h - .39, 2, .08);
    c.save(); c.translate(0, -h - .75); c.rotate(Math.max(-.7, Math.min(.7, tx * .09))); pl(-.4, 0, 0, -.55, .4, 0); c.closePath(); fs('#ffe14a', .08); c.restore();
  }
  function portal(ctx, col, time) {
    c = ctx; rr(-1.25, -.3, 2.5, .4, .12); fs('#b4b1c4', .09); c.translate(0, -2.4); el(0, 0, 1.25, 2.35); fs(GATE[col], .12); el(0, 0, .95, 2); fs(INK, 0); c.save(); c.clip(); for (let i = 0; i < 5; i++) { const r = (time * .5 + i / 5) % 1; el(Math.sin(time * 2 + i) * .12, 0, .95 * (1 - r), 2 * (1 - r), Math.sin(time + i) * .2); line(.13 * (1 - r) + .04, i % 2 ? '#fff' : GATE[col]); c.globalAlpha = Math.min(1, r * 2.5); c.stroke(); } c.restore(); c.globalAlpha = 1; el(-.98, -1.1, .1, .4, .2); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
  }
  function balloon(ctx, team, top, time) { // sopra il castello: top = altezza dei tetti
    c = ctx; const s = Math.sin(time * 2) * .15; line(.08); c.beginPath(); for (const x of [-3, -1.2, 1.2, 3]) { c.moveTo(x, -top + 1); c.lineTo(x * .35 + s, -top - 1.9); } c.stroke(); c.translate(s, -top - 4.6); c.beginPath(); c.moveTo(-.9, 2.9); c.bezierCurveTo(-4.6, 0, -3.4, -3.6, 0, -3.6); c.bezierCurveTo(3.4, -3.6, 4.6, 0, .9, 2.9); c.closePath(); fs(TEAM[team], .13); c.save(); c.clip(); c.fillStyle = '#fff'; for (const x of [-2.4, 0, 2.4]) { el(x, -.2, .62, 4); c.fill(); } c.restore(); c.beginPath(); c.moveTo(-.9, 2.9); c.bezierCurveTo(-4.6, 0, -3.4, -3.6, 0, -3.6); c.bezierCurveTo(3.4, -3.6, 4.6, 0, .9, 2.9); c.closePath(); line(.13); c.stroke(); rr(-1, 2.75, 2, .4, .12); fs('#8a4f2a', .09);
  }
  const TOOL = { // simboli degli oggetti da viaggio, circa 1,2 di lato
    M() { c.beginPath(); c.moveTo(-.16, .3); c.bezierCurveTo(-.85, -.1, -.6, -.75, 0, -.75); c.bezierCurveTo(.6, -.75, .85, -.1, .16, .3); c.closePath(); fs('#ff4d3d', .08); el(0, -.24, .17, .5); c.fillStyle = '#fff'; c.fill(); line(.05); pl(-.16, .3, -.14, .5); c.stroke(); pl(.16, .3, .14, .5); c.stroke(); rr(-.2, .48, .4, .26, .06); fs('#c9803f', .07); },
    W() { el(0, 0, .48, .72); fs(GATE[2], .08); el(0, 0, .3, .52); fs(INK, 0); el(.03, .02, .15, .3); line(.07, '#fff'); c.stroke(); },
    P() { for (let i = 0; i < 4; i++) { rr(-.76 + i * .39, -.02, .35, .24, .05); fs(i % 2 ? '#d99552' : '#c9803f', .06); } for (const x of [-.72, .72]) { rr(x - .07, -.5, .14, .54, .05); fs('#b9713f', .06); } c.beginPath(); c.moveTo(-.7, -.42); c.quadraticCurveTo(0, -.05, .7, -.42); line(.1); c.stroke(); line(.04, '#ffe0a0'); c.stroke(); }
  };
  function tool(k, px) { const e = document.createElement('canvas'), d = 2; e.width = e.height = px * d; e.style.width = e.style.height = px + 'px'; c = e.getContext('2d'); c.scale(px * d / 1.7, px * d / 1.7); c.translate(.85, .85); TOOL[k](); return e; }
  function flag(ctx, team, time) { c = ctx; line(.09); pl(0, 0, 0, -1.5); c.stroke(); const w = Math.sin(time * 5) * .09; c.beginPath(); c.moveTo(0, -1.5); c.quadraticCurveTo(.4, -1.7 + w, .95, -1.4 + w); c.lineTo(.72, -1.17 + w); c.lineTo(.95, -.9 + w); c.quadraticCurveTo(.4, -1.05 + w, 0, -.85); c.closePath(); fs(TEAM[team], .07); }
  function icon(t, px, team = 0, o = {}) {
    const e = document.createElement('canvas'), d = 2; e.width = e.height = px * d; e.style.width = e.style.height = px + 'px';
    const x = e.getContext('2d'); x.scale(px * d / 1.45, px * d / 1.45); x.translate(.725, WALL[t] ? .725 : .86); piece(x, t, { team, ...o }); return e;
  }
  const THEME = [
    { sky: ['#3cc3f2', '#c8f3ff'], sun: '#fff6b8', far: '#8fd8d2', mid: '#5cc08a', grass: '#7ed23f', gl: '#b4ec5c', dirt: '#b9713f', d2: '#96552c', sea: '#1c8fe0', cl: '#fff' },
    { sky: ['#ff8a5c', '#ffe08f'], sun: '#fff3c4', far: '#e8806c', mid: '#c85a6a', grass: '#f0a92c', gl: '#ffd45c', dirt: '#8d4258', d2: '#6d2f48', sea: '#a23a86', cl: '#ffe9d6' },
    { sky: ['#4a3fa8', '#b08ae8'], sun: '#fffbe0', far: '#7a68c8', mid: '#5a4aa8', grass: '#e9f4ff', gl: '#fff', dirt: '#6f7fb8', d2: '#566499', sea: '#2747a8', cl: '#cfc6ff' }
  ];
  function sky(ctx, w, h, th, t, par) {
    const q = THEME[th], g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, q.sky[0]); g.addColorStop(.8, q.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const u = Math.max(w, h * 1.6) / 30; c = ctx; const sx = w * .74 - par * 6, sy = h * .24; ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * .03); ctx.fillStyle = q.sun; ctx.globalAlpha = .16; for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-u * 2.2, -u * 22); ctx.lineTo(u * 2.2, -u * 22); ctx.fill(); } ctx.restore(); ctx.globalAlpha = .35; el(sx, sy, u * 3.1); ctx.fillStyle = q.sun; ctx.fill(); ctx.globalAlpha = 1; el(sx, sy, u * 2.1); ctx.fill();
    if (th === 2) { ctx.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { el((i * 137.5) % w, (i * 71.3) % (h * .6), 1 + i % 3 * .6); ctx.fill(); } }
    ctx.fillStyle = q.cl; for (let i = 0; i < 6; i++) { const x = ((i * 211 + t * (6 + i % 3 * 3) - par * (14 + i * 3)) % (w + u * 8) + w + u * 8) % (w + u * 8) - u * 4, y = h * (.08 + i % 4 * .1), s = u * (.6 + i % 3 * .25); ctx.globalAlpha = .9; for (const [a, b, r] of [[-1.2, .2, .7], [0, -.2, 1], [1.2, .15, .75], [0, .35, .8]]) { el(x + a * s, y + b * s, r * s, r * s * .8); ctx.fill(); } } ctx.globalAlpha = 1;
    const hill = (col, base, amp, f, p) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w + 12; x += 12) ctx.lineTo(x, base + Math.sin((x + par * p) / w * f) * amp + Math.sin((x + par * p) / w * f * 2.3 + 1) * amp * .4); ctx.lineTo(w, h); ctx.fill(); };
    ctx.globalAlpha = .55; hill(q.far, h * .47, h * .09, 9, 12); ctx.globalAlpha = 1; hill(q.far, h * .56, h * .07, 6, 22); hill(q.mid, h * .7, h * .06, 8, 40);
    ctx.fillStyle = 'rgba(42,20,48,.13)'; for (let i = 0; i < 12; i++) { const x = ((i * 173 - par * 40) % (w + 80) + w + 80) % (w + 80) - 40, y = h * .76; el(x, y, u * .5, u * (.8 + i % 3 * .3)); ctx.fill(); }
  }
  // ---- cose lanciate: ognuna ha la sua sagoma, sempre girata verso dove va. Origine al centro, larghe circa 1. a = angolo di volo, dir = verso, m = fase
  const flame = (l, w, t, cols = ['#ff5a1f', '#ffb52b', '#fff3b0']) => cols.forEach((col, i) => { const k = 1 - i * .28, f = Math.sin(t * 38 + i) * .1; c.beginPath(); c.moveTo(.1, -w * k); c.quadraticCurveTo(-l * k * .5, -w * k * 1.1, -l * k, f); c.quadraticCurveTo(-l * k * .5, w * k * 1.1, .1, w * k); c.closePath(); if (i) { c.fillStyle = col; c.fill(); } else fs(col, .05); });
  const shine = (x, y, r) => { el(x, y, r, r * .7, -.6); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); };
  const cork = foil => { rr(-.42, -.24, .7, .48, .09); fs('#e9b872', .06); c.fillStyle = '#b97f3c'; for (const [x, y] of [[-.22, -.08], [-.05, .1], [.08, -.12], [-.28, .1]]) { el(x, y, .045, .03); c.fill(); } c.beginPath(); c.moveTo(.2, -.3); c.quadraticCurveTo(.56, -.26, .56, 0); c.quadraticCurveTo(.56, .26, .2, .3); c.closePath(); fs(foil, .06); shine(.34, -.12, .07); };
  const AMMO = {
    b(o) { c.rotate(o.time * 6 * o.dir); el(0, 0, .46); fs('#3b3650', .07); shine(-.17, -.17, .13); rr(-.13, -.6, .26, .2, .05); fs('#77708f', .05); line(.07, '#d9a35c'); c.beginPath(); c.moveTo(0, -.6); c.quadraticCurveTo(.06, -.76, .2, -.76); c.stroke(); const k = .11 + Math.sin(o.time * 40) * .04; c.beginPath(); for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8, r = k * (i % 2 ? .8 : 2); c.lineTo(.22 + Math.cos(q) * r, -.77 + Math.sin(q) * r); } c.closePath(); fs('#ffe14a', .03); },
    p(o) { c.rotate(o.a); cork('#ff8a3c'); }, // tappo a molla: rimbalza
    K(o) { c.rotate(o.a); cork(o.team); },
    g(o) { if (o.m === 1) { el(0, 0, .42); fs('#9a4fc0', .08); shine(-.14, -.14, .13); return; } c.rotate(Math.sin(o.time * 9) * .3); for (const [x, y] of [[-.34, -.12], [.34, -.12], [0, -.16], [-.18, .16], [.18, .16], [0, .44]]) { el(x, y, .23); fs('#9a4fc0', .055); shine(x - .08, y - .08, .06); } line(.09, '#6b4a2b'); c.beginPath(); c.moveTo(0, -.32); c.lineTo(.04, -.6); c.stroke(); c.beginPath(); c.moveTo(.02, -.42); c.quadraticCurveTo(.2, -.76, .5, -.56); c.quadraticCurveTo(.34, -.32, .02, -.42); c.closePath(); fs('#59b83a', .05); },
    t(o) { c.rotate(o.a); for (const [w, s] of [[.24, INK], [.12, '#f4f8fb']]) { line(w, s); c.beginPath(); for (let i = 0; i <= 26; i++) c.lineTo(-.25 + i * .038, Math.sin(i * .95 - o.time * 46) * .2 * (1 - i / 34)); c.stroke(); } rr(-.52, -.48, .26, .96, .12); fs(o.team, .06); rr(-.3, -.12, .14, .24, .04); fs('#8a95a3', .05); },
    f(o) { c.rotate(o.a); flame(1.35, .44, o.time); el(.08, 0, .4); fs('#ff7a1f', .06); el(.12, 0, .25); c.fillStyle = '#ffd24a'; c.fill(); el(.16, 0, .12); c.fillStyle = '#fff8d8'; c.fill(); },
    m(o) { c.rotate(o.time * 4 * o.dir); el(0, .06, .52, .48); fs('#3fae6e', .07); c.save(); el(0, .06, .5, .46); c.clip(); c.fillStyle = '#e2b45f'; c.fillRect(-.6, .16, 1.2, .5); line(.035, '#a87a2e'); c.beginPath(); for (let i = -4; i < 5; i++) { c.moveTo(i * .14, .16); c.lineTo(i * .14 + .16, .56); c.moveTo(i * .14 + .16, .16); c.lineTo(i * .14, .56); } c.stroke(); c.restore(); rr(-.13, -.62, .26, .26, .04); fs('#3fae6e', .06); rr(-.17, -.74, .34, .17, .05); fs('#e9b872', .05); shine(-.24, -.12, .1); },
    a(o) { // testata d'ariete: sempre a corna avanti, con le scie di velocità
      const k = Math.sin(o.time * 30) * .05; line(.08, '#fff'); c.save(); c.rotate(o.a); c.beginPath(); for (const y of [-.4, 0, .4]) { c.moveTo(-.62 + k, y); c.lineTo(-1.15 - k, y); } c.stroke(); c.restore(); c.scale(o.dir, 1); c.rotate(o.dir > 0 ? o.a : Math.PI - o.a);
      el(-.3, .02, .36, .32); fs('#f4ead8', .06); for (const [x, y] of [[-.5, -.2], [-.2, -.27], [-.52, .16]]) { el(x, y, .16); fs('#fff', .045); } el(.14, .06, .34, .28); fs('#8a6a5c', .06); el(.34, .12, .15, .13); fs('#c9a08e', .045); el(.12, -.03, .085, .1); fs('#fff', .04); el(.15, -.03, .045); c.fillStyle = INK; c.fill(); line(.07); c.beginPath(); c.moveTo(0, -.2); c.lineTo(.22, -.1); c.stroke(); for (const [w, s] of [[.25, INK], [.14, '#ffd98a']]) { line(w, s); c.beginPath(); c.arc(.12, -.2, .2, 2.5, 6.1); c.quadraticCurveTo(.52, -.16, .56, -.3); c.stroke(); } },
    n(o) { c.rotate(o.a); for (let i = 0; i < 3; i++) { const q = (o.time * 2.2 + i / 3) % 1; c.globalAlpha = (1 - q) * .8; line(.07, '#ffe14a'); c.beginPath(); c.arc(.3, 0, .25 + (1 - q) * .55, -.8, .8); c.stroke(); } c.globalAlpha = 1; for (const [w, s] of [[.42, INK], [.29, '#e33b52']]) { c.lineCap = 'butt'; c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(.42, -.27); c.lineTo(0, -.27); c.arc(0, 0, .27, -Math.PI / 2, Math.PI / 2, true); c.lineTo(.42, .27); c.stroke(); } for (const y of [-1, 1]) { rr(.26, y * .27 - .18, .22, .36, .03); fs('#eef3f7', .05); } },
    h(o) { // Gina in volo: a capofitto con la trivella; sotto terra: il mucchio che avanza, con casco e lampada fuori
      if (o.m !== 'dig') { c.scale(o.dir, 1); c.rotate(o.dir > 0 ? o.a : Math.PI - o.a); el(-.12, 0, .44, .33); fs('#7a5a4a', .06); c.beginPath(); c.arc(.12, 0, .33, -Math.PI / 2, Math.PI / 2); c.closePath(); fs(o.team, .06); pl(.4, -.2, .86, 0, .4, .2); c.closePath(); fs('#cfd8e2', .06); line(.04); const k = (o.time * 5) % 1 * .12; c.beginPath(); for (const x of [.42, .56]) { c.moveTo(x + k, -.15 + (x - .4) * .4); c.lineTo(x + k, .15 - (x - .4) * .4); } c.stroke(); el(-.02, -.1, .07, .09); fs('#fff', .035); el(.01, -.1, .035); c.fillStyle = INK; c.fill(); for (const s of [-1, 1]) { el(-.5, s * .16, .12, .08); fs('#ffb9c4', .045); } return; }
      const j = Math.sin(o.time * 34) * .05; c.scale(o.dir, 1); c.beginPath(); c.moveTo(-1.25, .1); c.quadraticCurveTo(-.7, -.2 + j, -.35, -.34); c.quadraticCurveTo(.1, -.62 - j, .5, -.3); c.quadraticCurveTo(.8, -.08, .95, .1); c.closePath(); fs(o.dirt, .08); c.beginPath(); c.arc(.1, -.36 + j, .34, Math.PI, T); c.closePath(); fs(o.team, .06); rr(-.32, -.4 + j, .92, .1, .04); fs(o.team, .05); el(.42, -.5 + j, .1); fs('#fff7a8', .05); c.fillStyle = 'rgba(255,247,168,.45)'; pl(.5, -.56 + j, 1.7, -.95, 1.7, -.15, .5, -.44 + j); c.closePath(); c.fill(); for (let i = 0; i < 3; i++) { const q = (o.time * 3 + i / 3) % 1; el(-.7 - q * .7, -.1 - Math.sin(q * 3.1) * .7, .1 * (1 - q * .5)); fs(o.dirt, .04); } },
    x(o) { const k = Math.floor(o.time * 14) % 2; for (const [x, y, z] of [[-.42, .3, 1], [.36, .32, -1]]) { pl(x, y, x + .1 * z, y + .22, x - .04 * z, y + .2, x + .06 * z, y + .5 + k * .1); line(.15); c.stroke(); line(.07, '#ffe14a'); c.stroke(); } const p = () => { c.beginPath(); c.arc(-.34, .1, .24, 1.6, 4.3); c.arc(-.12, -.18, .28, 3.3, 5.4); c.arc(.22, -.12, .25, 4.3, .4); c.arc(.38, .12, .22, 5, 1.7); c.closePath(); }; p(); fs(k ? '#8fa3c4' : '#b9c8e2', .07); pl(.08, -.24, -.16, .12, .02, .1, -.08, .42, .26, -.02, .06, 0, .2, -.24); c.closePath(); fs('#ffe14a', .055); },
    y(o) { if (o.m === 'bee') { c.scale(o.dir, 1); const k = Math.sin(o.time * 60) * .3; for (const s of [-.12, .12]) { el(s - .05, -.42, .16, .3, s + k); fs('rgba(225,246,255,.92)', .05); } el(0, 0, .5, .36); fs('#ffc928', .07); c.save(); el(0, 0, .48, .34); c.clip(); c.fillStyle = '#4b2b1c'; for (const x of [-.32, -.06]) c.fillRect(x, -.5, .14, 1); c.restore(); pl(-.48, -.08, -.76, 0, -.48, .08); c.closePath(); fs(INK, .03); el(.26, -.06, .11, .13); fs('#fff', .04); el(.3, -.06, .055); c.fillStyle = INK; c.fill(); line(.07); c.beginPath(); c.moveTo(.12, -.26); c.lineTo(.4, -.16); c.stroke(); return; }
      c.rotate(Math.sin(o.time * 10) * .35); for (const [y, r] of [[-.36, .24], [-.12, .4], [.14, .44], [.36, .32]]) { rr(-r, y - .14, r * 2, .28, .13); fs('#e8a13a', .06); } el(0, .16, .13); c.fillStyle = INK; c.fill(); for (let i = 0; i < 3; i++) { const q = o.time * 7 + i * 2.1; el(Math.cos(q) * .66, Math.sin(q * 1.3) * .5, .08); fs('#ffc928', .04); } },
    z(o) { c.rotate(o.time * 3 * o.dir); el(0, 0, .42); fs('#c9f1ff', .07); shine(-.15, -.16, .12); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); for (const [w, s] of [[.15, INK], [.075, '#fff']]) { line(w, s); c.beginPath(); c.moveTo(0, 0); c.lineTo(.62, 0); c.moveTo(.42, 0); c.lineTo(.56, -.15); c.moveTo(.42, 0); c.lineTo(.56, .15); c.stroke(); } c.restore(); } },
    u(o) { c.rotate(o.a); c.beginPath(); c.moveTo(.34, 0); c.quadraticCurveTo(.2, -.3, -.14, -.26); c.quadraticCurveTo(-.32, 0, -.14, .26); c.quadraticCurveTo(.2, .3, .34, 0); c.closePath(); fs('#ffd23f', .09); el(-.12, 0, .08, .15); c.fillStyle = '#fff6cf'; c.fill(); },
    q(o) { c.rotate(Math.sin(o.time * 12) * .12); c.beginPath(); c.moveTo(0, .52); c.bezierCurveTo(.46, .5, .42, -.5, 0, -.5); c.bezierCurveTo(-.42, -.5, -.46, .5, 0, .52); fs('#fff', .07); pl(-.33, .06, -.18, -.06, -.04, .08, .1, -.06, .22, .08, .33, 0); line(.05); c.stroke(); shine(-.12, .24, .08); },
    v(o) { c.rotate(o.roll); c.beginPath(); for (let i = 0; i < 26; i++) { const q = i * Math.PI / 13, r = i % 2 ? .38 : .62; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); fs('#6b4a35', .06); el(.05, .05, .32); fs('#e0b080', .05); el(.17, -.02, .07, .085); fs('#fff', .035); el(.19, -.02, .035); c.fillStyle = INK; c.fill(); el(.35, .1, .07); c.fill(); },
    A(o) { c.rotate(o.a * .4); c.fillStyle = 'rgba(180,236,92,.8)'; for (let i = 0; i < 3; i++) { el(-.4 - i * .26, .22 + Math.sin(o.time * 9 + i) * .08, .13 - i * .03); c.fill(); } el(.05, .3, .56, .17); fs('#b4ec5c', .06); el(0, 0, .42); fs('#ff9a5c', .07); line(.08, '#a84f1f'); c.beginPath(); for (let i = 0; i < 26; i++) { const r = .32 - i * .012, q = i * .42; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.stroke(); line(.06); c.beginPath(); c.moveTo(0, -.42); c.lineTo(.08, -.62); c.stroke(); el(.09, -.66, .1 + Math.sin(o.time * 30) * .03); fs('#ffe14a', .04); },
    B(o) { c.rotate(o.time * 15 * o.dir); c.beginPath(); c.moveTo(-.56, -.3); c.quadraticCurveTo(-.1, .16, .56, -.26); c.quadraticCurveTo(.5, .4, -.02, .42); c.quadraticCurveTo(-.5, .4, -.56, -.3); c.closePath(); fs('#ffe04a', .07); line(.05, '#d9a51f'); c.beginPath(); c.moveTo(-.38, .02); c.quadraticCurveTo(0, .3, .42, .02); c.stroke(); for (const [x, y] of [[-.56, -.3], [.56, -.26]]) { el(x, y, .08); fs('#7a5a2b', .04); } },
    C(o) { const k = Math.sin(o.time * 22) * .3; for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(.3, -.05); c.rotate(-k); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.3, -.5, .72, -.4); c.quadraticCurveTo(.66, -.12, .56, .12); c.quadraticCurveTo(.42, -.02, .32, .16); c.quadraticCurveTo(.2, .02, 0, .16); c.closePath(); fs('#5a2c78', .06); c.restore(); } for (const [x, r] of [[-.2, .28], [.2, .28], [0, .3]]) { el(x, .04, r, .37); fs('#ff8a1f', .055); } line(.09, '#4f8a2b'); c.beginPath(); c.moveTo(0, -.3); c.lineTo(.06, -.48); c.stroke(); c.fillStyle = INK; for (const s of [-1, 1]) { pl(s * .26, -.12, s * .06, -.02, s * .24, .04); c.closePath(); c.fill(); } pl(-.24, .14, .24, .14, .12, .28, -.12, .28); c.closePath(); c.fill(); for (const x of [-.12, .06]) { pl(x, .14, x + .06, .26, x + .1, .14); c.closePath(); c.fillStyle = '#fff'; c.fill(); } }
  };
  function ammo(ctx, k, o) { c = ctx; c.save(); (AMMO[k] || AMMO.b)({ time: 0, a: 0, dir: 1, roll: 0, dirt: '#8a4f2a', ...o, team: TEAM[o.team || 0] }); c.restore(); }
  return { ammo, GATE, deck, rails, spring, portal, balloon, tool, INK, TEAM, DARK, TINT, THEME, piece, cart, crate, merlon, bar, room, wall, roof, plant, flag, icon, sky, CHARS: Object.keys(CHAR) };
})();

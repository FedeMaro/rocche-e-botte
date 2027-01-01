// Legge un GLB (Kenney, Quaternius) e ne fa una forma nostra: posa fissa, colori per vertice presi dalla texture o dal materiale, triangoli ridotti
import { createRequire } from 'module'; import { pathToFileURL } from 'url'; import { F } from './forme.mjs';
export async function apri(moduli, modelli) { // moduli = cartella con node_modules, modelli = cartella dei .glb
  const rq = createRequire(moduli.replace(/\/$/, '') + '/package.json'), im = async n => import(pathToFileURL(rq.resolve(n))), { NodeIO } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), mo = await im('meshoptimizer'), sharp = (await im('sharp')).default; await mo.MeshoptDecoder.ready; await mo.MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': mo.MeshoptDecoder });
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), srgb = v => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055), mul = (A, B) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o.push(A[r] * B[c * 4] + A[4 + r] * B[c * 4 + 1] + A[8 + r] * B[c * 4 + 2] + A[12 + r] * B[c * 4 + 3]); return o; };
  const trs = (t, q, s) => { const [x, y, z, w] = q; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
  // o: { nodo: filtro sul nome, anim: [indice, secondi], colori: {materiale o colore: nuovo} o funzione }
  async function leggi(nome, o = {}) {
    const R = (await io.read(modelli.replace(/\/$/, '') + '/' + nome + '.glb')).getRoot(), posa = new Map(), out = new F([], [], []);
    if (o.anim) for (const ch of R.listAnimations()[o.anim[0]].listChannels()) { const n = ch.getTargetNode(), s = ch.getSampler(), T = s.getInput().getArray(), t = o.anim[1]; if (!n) continue; let k = 0; while (k < T.length - 1 && T[k + 1] < t) k++; const V = s.getOutput(), a = V.getElement(k, []), b = V.getElement(Math.min(T.length - 1, k + 1), []), q = T.length > 1 ? Math.max(0, Math.min(1, (t - T[k]) / (T[k + 1] - T[k] || 1))) : 0, giro = ch.getTargetPath() === 'rotation', sg = giro && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; let v = a.map((x, j) => x + (b[j] * sg - x) * q); if (giro) { const l = Math.hypot(...v); v = v.map(x => x / l); } const e = posa.get(n) || {}; e[ch.getTargetPath()] = v; posa.set(n, e); }
    const mondo = new Map(), W = n => { if (mondo.has(n)) return mondo.get(n); const e = posa.get(n) || {}, L = trs(e.translation || n.getTranslation(), e.rotation || n.getRotation(), e.scale || n.getScale()), p = n.getParentNode(), m = p ? mul(W(p), L) : L; mondo.set(n, m); return m; }, ap = (M, v) => [0, 1, 2].map(r => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r]);
    for (const q of R.listNodes()) {
      const m = q.getMesh(); if (!m || o.nodo && !o.nodo(q.getName())) continue; const sk = q.getSkin(), J = sk && sk.listJoints().map((j, k) => { const ib = sk.getInverseBindMatrices(); return ib ? mul(W(j), ib.getElement(k, [])) : W(j); }), M = W(q);
      for (const p of m.listPrimitives()) {
        const P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), JJ = p.getAttribute('JOINTS_0'), WW = p.getAttribute('WEIGHTS_0'), I = p.getIndices(), mt = p.getMaterial(), tx = mt.getBaseColorTexture(), base = out.p.length; let img = null; if (tx) img = await sharp(Buffer.from(tx.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const fisso = hex(mt.getBaseColorFactor().slice(0, 3).map(srgb));
        for (let i = 0; i < P.getCount(); i++) {
          let v = P.getElement(i, []), c = fisso; if (J && JJ) { const j = JJ.getElement(i, []), w = WW.getElement(i, []), s = [0, 0, 0]; let tot = 0; for (let k = 0; k < 4; k++) if (w[k]) { const a = ap(J[j[k]], v); tot += w[k]; for (let r = 0; r < 3; r++) s[r] += a[r] * w[k]; } v = s.map(x => x / tot); } else v = ap(M, v);
          if (img) { const u = U.getElement(i, []), w = img.info.width, h = img.info.height, x = Math.min(w - 1, Math.floor((u[0] % 1 + 1) % 1 * w)), y = Math.min(h - 1, Math.floor((u[1] % 1 + 1) % 1 * h)), e = (y * w + x) * 4; c = hex([img.data[e], img.data[e + 1], img.data[e + 2]]); }
          const g = typeof o.colori === 'function' ? o.colori(c, mt.getName(), v) : o.colori && (o.colori[mt.getName()] || o.colori[c]); out.p.push(v); out.c.push(g || c);
        }
        for (let t = 0; t < I.getCount(); t++) out.i.push(base + I.getScalar(t));
      }
    }
    return out.salda();
  }
  function pezzi(f) { // le parti staccate di un modello
    const par = f.p.map((_, j) => j), fi = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, k = {}; f.p.forEach((v, j) => { const s = v.map(a => Math.round(a * 2000)).join(); if (k[s] === undefined) k[s] = j; else par[fi(j)] = fi(k[s]); }); for (let t = 0; t < f.i.length; t += 3) { par[fi(f.i[t])] = fi(f.i[t + 1]); par[fi(f.i[t + 1])] = fi(f.i[t + 2]); }
    const G = {}; for (let t = 0; t < f.i.length; t += 3) (G[fi(f.i[t])] ||= []).push(f.i[t], f.i[t + 1], f.i[t + 2]); return Object.values(G).map(i => { const o = new F(f.p.map(v => v.slice()), i, f.c.slice()); const u = {}, p = [], c = []; o.i = i.map(j => { if (u[j] === undefined) { u[j] = p.length; p.push(o.p[j]); c.push(o.c[j]); } return u[j]; }); o.p = p; o.c = c; o.min = [0, 1, 2].map(a => Math.min(...p.map(v => v[a]))); o.max = [0, 1, 2].map(a => Math.max(...p.map(v => v[a]))); return o; });
  }
  // riduce i triangoli senza mischiare i colori
  function riduci(f, quota, errore = .03) { f.salda(); const pos = new Float32Array(f.p.flat()), col = new Float32Array(f.c.flatMap(c => { const s = c.replace(/^!/, ''); return s[0] === '@' ? [2, +s.slice(1), 0] : [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16) / 255); })), [ix] = mo.MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(f.i), pos, 3, col, 3, [1, 1, 1], null, Math.floor(f.tri * quota) * 3, errore, []); f.i = [...ix]; f.s = new Array(ix.length / 3).fill(50); f.q = f.s.map(() => 0); const u = {}, p = [], c = []; f.i = f.i.map(j => { if (u[j] === undefined) { u[j] = p.length; p.push(f.p[j]); c.push(f.c[j]); } return u[j]; }); f.p = p; f.c = c; return f; }
  return { leggi, riduci, pezzi, sharp };
}

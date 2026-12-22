/* Motor de Machine Learning didáctico: fuga de datos, sobreajuste, descenso de gradiente, umbral y matriz de
   confusión, validación cruzada, k-means y una red neuronal pequeña. Todo determinista. Sin DOM. window.MLE */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MLE = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const gauss = R => { let u = 0, v = 0; while (u === 0) u = R(); v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

  /* ---------- álgebra mínima ---------- */
  function solve(A, b) { // eliminación gaussiana con pivoteo parcial
    const n = A.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  }

  /* ---------- 1. Sobreajuste: polinomio de grado d ---------- */
  const truth = x => Math.sin(Math.PI * x);
  function polyData(seed) {
    const R = rng(seed || 3), mk = (n, noise) => Array.from({ length: n }, () => { const x = R() * 2 - 1; return [x, truth(x) + gauss(R) * noise]; });
    return { train: mk(14, 0.25).sort((a, b) => a[0] - b[0]), test: mk(60, 0.25) };
  }
  function polyFit(pts, d, ridge) {
    const n = d + 1, A = Array.from({ length: n }, () => Array(n).fill(0)), b = Array(n).fill(0);
    pts.forEach(([x, y]) => { const p = Array.from({ length: n }, (_, i) => Math.pow(x, i)); for (let i = 0; i < n; i++) { b[i] += p[i] * y; for (let j = 0; j < n; j++) A[i][j] += p[i] * p[j]; } });
    for (let i = 1; i < n; i++) A[i][i] += ridge == null ? 1e-9 : ridge;
    return solve(A, b);
  }
  const polyEval = (w, x) => w.reduce((s, c, i) => s + c * Math.pow(x, i), 0);
  const rmse = (w, pts) => Math.sqrt(mean(pts.map(([x, y]) => (polyEval(w, x) - y) ** 2)));
  function overfitCurve(data, maxD) { return Array.from({ length: maxD }, (_, i) => { const w = polyFit(data.train, i + 1); return { d: i + 1, train: rmse(w, data.train), test: rmse(w, data.test) }; }); }

  /* ---------- 2. Descenso de gradiente: y = w x + b ---------- */
  function lineData(seed) { const R = rng(seed || 5); return Array.from({ length: 30 }, () => { const x = R() * 4 - 2; return [x, 1.5 * x + 0.8 + gauss(R) * 0.5]; }); }
  function gd(pts, lr, steps) {
    let w = -1, b = 2; const hist = [];
    const loss = () => mean(pts.map(([x, y]) => (w * x + b - y) ** 2));
    hist.push({ w, b, loss: loss() });
    for (let s = 0; s < steps; s++) {
      let gw = 0, gb = 0; pts.forEach(([x, y]) => { const e = w * x + b - y; gw += 2 * e * x / pts.length; gb += 2 * e / pts.length; });
      w -= lr * gw; b -= lr * gb; const L = loss(); hist.push({ w, b, loss: L }); if (!isFinite(L) || L > 1e8) break;
    }
    return hist;
  }
  function ols(pts) { const mx = mean(pts.map(p => p[0])), my = mean(pts.map(p => p[1])); let sxy = 0, sxx = 0; pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }); const w = sxy / sxx; return { w, b: my - w * mx }; }

  /* ---------- 3. Umbral y matriz de confusión ---------- */
  function scores(seed, n, posRate) {
    const R = rng(seed || 9), out = [];
    for (let i = 0; i < (n || 400); i++) { const y = R() < (posRate || 0.1) ? 1 : 0; const s = Math.min(.99, Math.max(.01, (y ? .66 : .33) + gauss(R) * .15)); out.push({ y, s }); }
    return out;
  }
  function confusion(data, thr) {
    let tp = 0, fp = 0, fn = 0, tn = 0;
    data.forEach(({ y, s }) => { const p = s >= thr ? 1 : 0; if (p && y) tp++; else if (p && !y) fp++; else if (!p && y) fn++; else tn++; });
    const n = data.length, prec = tp + fp ? tp / (tp + fp) : null, rec = tp + fn ? tp / (tp + fn) : null;
    return { tp, fp, fn, tn, acc: (tp + tn) / n, prec, rec, f1: prec && rec ? 2 * prec * rec / (prec + rec) : 0, base: Math.max(tp + fn, fp + tn) / n };
  }

  /* ---------- 4. Fuga de datos: elegir variables con todo el conjunto (como el ejemplo de scikit-learn) ---------- */
  function leakage(seed, opts) {
    opts = opts || {}; const R = rng(seed || 11), n = opts.n || 120, p = opts.p || 1000, k = opts.k || 15;
    const X = Array.from({ length: n }, () => Array.from({ length: p }, () => gauss(R))), y = Array.from({ length: n }, () => R() < .5 ? 1 : 0);
    const idx = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const tr = idx.slice(0, Math.floor(n * .7)), te = idx.slice(Math.floor(n * .7));
    const pick = rows => { // las k variables más correlacionadas con y en esas filas
      const ym = mean(rows.map(i => y[i])), sc = [];
      for (let j = 0; j < p; j++) { const xm = mean(rows.map(i => X[i][j])); let c = 0, vx = 0; rows.forEach(i => { c += (X[i][j] - xm) * (y[i] - ym); vx += (X[i][j] - xm) ** 2; }); sc.push([Math.abs(c) / Math.sqrt(vx + 1e-12), j]); }
      return sc.sort((a, b) => b[0] - a[0]).slice(0, k).map(s => s[1]);
    };
    const centroid = (rows, feats, cls) => feats.map(j => mean(rows.filter(i => y[i] === cls).map(i => X[i][j])));
    const accOf = feats => { const c0 = centroid(tr, feats, 0), c1 = centroid(tr, feats, 1); let ok = 0; te.forEach(i => { const d0 = feats.reduce((s, j, t) => s + (X[i][j] - c0[t]) ** 2, 0), d1 = feats.reduce((s, j, t) => s + (X[i][j] - c1[t]) ** 2, 0); if ((d1 < d0 ? 1 : 0) === y[i]) ok++; }); return ok / te.length; };
    return { n, p, k, train: tr.length, test: te.length, leaky: accOf(pick(idx)), clean: accOf(pick(tr)) };
  }

  /* ---------- 5. Validación cruzada (k pliegues) con un clasificador de centroides ---------- */
  function blobs(seed, n, centers, spread) {
    const R = rng(seed || 13), out = [];
    for (let i = 0; i < n; i++) { const c = i % centers.length; out.push({ x: centers[c][0] + gauss(R) * spread, y: centers[c][1] + gauss(R) * spread, c }); }
    return out;
  }
  function crossVal(pts, k) {
    const folds = Array.from({ length: k }, (_, f) => pts.map((_, i) => i).filter(i => i % k === f));
    return folds.map((te, f) => {
      const tr = pts.map((_, i) => i).filter(i => i % k !== f), cent = [0, 1].map(c => { const r = tr.filter(i => pts[i].c === c); return [mean(r.map(i => pts[i].x)), mean(r.map(i => pts[i].y))]; });
      const ok = te.filter(i => { const d = cent.map(([cx, cy]) => (pts[i].x - cx) ** 2 + (pts[i].y - cy) ** 2); return (d[1] < d[0] ? 1 : 0) === pts[i].c; }).length;
      return { fold: f, test: te, acc: ok / te.length };
    });
  }

  /* ---------- 6. k-means paso a paso ---------- */
  function kmeans(pts, k, iters, seed) {
    const R = rng(seed || 17), cent = []; const used = new Set();
    while (cent.length < k) { const i = Math.floor(R() * pts.length); if (!used.has(i)) { used.add(i); cent.push([pts[i].x, pts[i].y]); } }
    const steps = [{ kind: 'init', cent: cent.map(c => c.slice()), assign: pts.map(() => -1) }];
    let assign = pts.map(() => -1);
    for (let it = 0; it < (iters || 10); it++) {
      const na = pts.map(p => { let b = 0, bd = Infinity; cent.forEach(([cx, cy], j) => { const d = (p.x - cx) ** 2 + (p.y - cy) ** 2; if (d < bd) { bd = d; b = j; } }); return b; });
      const changed = na.some((a, i) => a !== assign[i]); assign = na;
      steps.push({ kind: 'assign', cent: cent.map(c => c.slice()), assign: assign.slice() });
      cent.forEach((c, j) => { const m = pts.filter((_, i) => assign[i] === j); if (m.length) { c[0] = mean(m.map(p => p.x)); c[1] = mean(m.map(p => p.y)); } });
      steps.push({ kind: 'update', cent: cent.map(c => c.slice()), assign: assign.slice() });
      if (!changed) break;
    }
    const inertia = pts.reduce((s, p, i) => s + (p.x - cent[assign[i]][0]) ** 2 + (p.y - cent[assign[i]][1]) ** 2, 0);
    return { steps, inertia };
  }

  /* ---------- 7. Red neuronal 2-H-1 (tanh, salida sigmoide), descenso de gradiente por lotes ---------- */
  function nnData(kind, seed) {
    const R = rng(seed || 21), out = [];
    for (let i = 0; i < 200; i++) {
      const x = R() * 2 - 1, y = R() * 2 - 1;
      const c = kind === 'xor' ? (x * y > 0 ? 1 : 0) : kind === 'line' ? (y > 0.6 * x + 0.1 ? 1 : 0) : (x * x + y * y < 0.42 ? 1 : 0);
      out.push({ x, y, c });
    }
    return out;
  }
  function Net(H, seed) {
    const R = rng(seed || 31), s = () => (R() * 2 - 1) * 0.9;
    this.H = H; this.W1 = Array.from({ length: H }, () => [s(), s()]); this.b1 = Array.from({ length: H }, s); this.W2 = Array.from({ length: H }, s); this.b2 = 0;
  }
  const sig = z => 1 / (1 + Math.exp(-z));
  Net.prototype.forward = function (x, y) { const h = this.W1.map((w, j) => Math.tanh(w[0] * x + w[1] * y + this.b1[j])); return { h, o: sig(h.reduce((s, v, j) => s + v * this.W2[j], this.b2)) }; };
  Net.prototype.predict = function (x, y) { return this.forward(x, y).o; };
  Net.prototype.train = function (data, lr, epochs) {
    for (let e = 0; e < epochs; e++) {
      const gW1 = this.W1.map(() => [0, 0]), gb1 = Array(this.H).fill(0), gW2 = Array(this.H).fill(0); let gb2 = 0;
      data.forEach(p => { const { h, o } = this.forward(p.x, p.y), d = o - p.c; gb2 += d; h.forEach((hv, j) => { gW2[j] += d * hv; const dh = d * this.W2[j] * (1 - hv * hv); gW1[j][0] += dh * p.x; gW1[j][1] += dh * p.y; gb1[j] += dh; }); });
      const n = data.length; this.b2 -= lr * gb2 / n; for (let j = 0; j < this.H; j++) { this.W2[j] -= lr * gW2[j] / n; this.W1[j][0] -= lr * gW1[j][0] / n; this.W1[j][1] -= lr * gW1[j][1] / n; this.b1[j] -= lr * gb1[j] / n; }
    }
    return this;
  };
  Net.prototype.loss = function (data) { return mean(data.map(p => { const o = Math.min(1 - 1e-9, Math.max(1e-9, this.predict(p.x, p.y))); return -(p.c * Math.log(o) + (1 - p.c) * Math.log(1 - o)); })); };
  Net.prototype.acc = function (data) { return mean(data.map(p => (this.predict(p.x, p.y) >= .5 ? 1 : 0) === p.c ? 1 : 0)); };

  return { rng, gauss, mean, solve, truth, polyData, polyFit, polyEval, rmse, overfitCurve, lineData, gd, ols, scores, confusion, leakage, blobs, crossVal, kmeans, nnData, Net };
});

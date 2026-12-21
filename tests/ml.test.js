// Pruebas del motor de Machine Learning: node tests/ml.test.js
const M = require('../assets/ml-engine.js');
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALLA:', m); } };
const near = (a, b, t, m) => ok(Math.abs(a - b) <= t, `${m} (${a} vs ${b})`);

// álgebra
const x = M.solve([[2, 1], [1, 3]], [3, 5]); near(x[0], 0.8, 1e-9, 'solve x'); near(x[1], 1.4, 1e-9, 'solve y');
const w = M.polyFit([[0, 1], [1, 3], [2, 5], [3, 7]], 1, 0); near(w[0], 1, 1e-6, 'intercepto exacto'); near(w[1], 2, 1e-6, 'pendiente exacta');

// sobreajuste
const D = M.polyData(3), C = M.overfitCurve(D, 12);
ok(C[0].train > C[3].train && C[3].train > C[11].train, 'el error de entrenamiento baja con el grado');
ok(C[11].train < 0.2 && C[11].train < C[0].train / 2, 'grado 12 se pega a los puntos los 14 puntos: ' + C[11].train.toFixed(3));
const best = C.reduce((b, c) => c.test < b.test ? c : b);
ok(best.d >= 2 && best.d <= 6, 'el mejor grado en prueba es moderado: ' + best.d);
ok(C[11].test > best.test * 1.5, 'grado 12 empeora en prueba: ' + C[11].test.toFixed(2));
ok(C[0].test > best.test, 'grado 1 se queda corto (subajuste)');

// descenso de gradiente
const L = M.lineData(5), o = M.ols(L), h = M.gd(L, 0.1, 200);
near(h[h.length - 1].w, o.w, 1e-3, 'GD converge a la solución de mínimos cuadrados (w)'); near(h[h.length - 1].b, o.b, 1e-3, '(b)');
ok(h.every((s, i) => i === 0 || s.loss <= h[i - 1].loss + 1e-12), 'con tasa chica la pérdida nunca sube');
const big = M.gd(L, 0.9, 60); ok(big[big.length - 1].loss > big[0].loss, 'con tasa grande diverge');

// umbral
const S = M.scores(9, 400, 0.1), c5 = M.confusion(S, .5), c3 = M.confusion(S, .3), c8 = M.confusion(S, .8);
ok(c5.tp + c5.fp + c5.fn + c5.tn === 400, 'la matriz suma n');
ok(c3.rec >= c5.rec && c5.rec >= c8.rec, 'subir el umbral baja el recall');
ok(c8.prec >= c3.prec, 'subir el umbral sube la precisión');
const allNeg = M.confusion(S, 1.01); ok(allNeg.rec === 0 && allNeg.acc > .85, 'decir que todo es negativo da exactitud alta y recall 0');
near(c5.base, allNeg.acc, 1e-12, 'línea base = clase mayoritaria');

// fuga de datos
const lk = M.leakage(11);
ok(lk.leaky > 0.75, 'con fuga, exactitud inflada: ' + lk.leaky.toFixed(2));
ok(lk.clean < 0.68 && lk.clean > 0.3, 'sin fuga, cerca del azar: ' + lk.clean.toFixed(2));

// validación cruzada
const B = M.blobs(13, 100, [[-1, 0], [1, 0]], 0.9), cv = M.crossVal(B, 5);
ok(cv.length === 5 && cv.reduce((s, f) => s + f.test.length, 0) === 100, 'cinco pliegues cubren todo una vez');
ok(new Set(cv.map(f => f.acc.toFixed(2))).size > 1, 'los pliegues dan resultados distintos');
ok(M.mean(cv.map(f => f.acc)) > .7, 'promedio razonable');

// k-means
const K = M.blobs(7, 90, [[-1.2, -1], [1.2, -1], [0, 1.2]], 0.35), km = M.kmeans(K, 3, 20, 4);
const last = km.steps[km.steps.length - 1];
ok(km.steps[0].kind === 'init' && last.kind === 'update', 'pasos alternan asignar y actualizar');
ok(new Set(last.assign).size === 3, 'tres grupos usados');
const purity = [0, 1, 2].reduce((s, g) => { const m = K.filter((_, i) => last.assign[i] === g); const cnt = [0, 1, 2].map(c => m.filter(p => p.c === c).length); return s + Math.max(...cnt); }, 0) / K.length;
ok(purity > .9, 'recupera los grupos: ' + purity.toFixed(2));
ok(M.kmeans(K, 5, 20, 4).inertia < km.inertia, 'más k, menos inercia (por eso no sirve sola para elegir k)');

// red neuronal
const circ = M.nnData('circle', 21);
const net8 = new M.Net(8, 31).train(circ, 0.5, 2500), net1 = new M.Net(1, 31).train(circ, 0.5, 2500);
ok(net8.acc(circ) > .9, 'con 8 neuronas separa el círculo: ' + net8.acc(circ).toFixed(2));
ok(net1.acc(circ) < .8, 'con 1 neurona no puede (frontera casi recta): ' + net1.acc(circ).toFixed(2));
const lin = M.nnData('line', 21), netL = new M.Net(1, 31).train(lin, 0.5, 2000);
ok(netL.acc(lin) > .9, 'una neurona basta para una frontera recta: ' + netL.acc(lin).toFixed(2));
const n0 = new M.Net(6, 31), l0 = n0.loss(circ); n0.train(circ, 0.5, 300); ok(n0.loss(circ) < l0, 'entrenar baja la pérdida');

console.log(`${n} comprobaciones, ${fails} fallas`);
process.exit(fails ? 1 : 0);

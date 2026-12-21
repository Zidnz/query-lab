// Pruebas del motor de "Ve cómo piensa": node tests/think.test.js
const T = require('../assets/think-engine.js');
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALLA:', m); } };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, m + ` (${a} vs ${b})`);

// --- nombres y valores
let f = T.runNames(T.NAME_PROGRAMS.alias.lines);
ok(f.length === 3, 'alias: 3 pasos');
ok(f[1].names.a === f[1].names.b, 'b = a no copia');
ok(JSON.stringify(f[2].objs[f[2].names.a].val) === '[1,2,3]', 'append se ve desde a');
f = T.runNames(T.NAME_PROGRAMS.copia.lines);
ok(f[1].names.a !== f[1].names.b, 'copy crea valor nuevo');
ok(JSON.stringify(f[2].objs[f[2].names.a].val) === '[1,2]', 'a intacta tras copy');
f = T.runNames(T.NAME_PROGRAMS.entero.lines);
ok(f[2].objs[f[2].names.x].val === 23 && f[2].objs[f[2].names.y].val === 24, 'enteros inmutables');
ok(Object.keys(f[2].objs).length === 2, 'solo objetos vivos');
f = T.runNames(T.NAME_PROGRAMS.nueva.lines);
ok(JSON.stringify(f[2].objs[f[2].names.a].val) === '[1,2]' && JSON.stringify(f[2].objs[f[2].names.b].val) === '[1,2,3]', '+ no muta');
let threw = false; try { T.runNames(['print(x)']); } catch (e) { threw = true; } ok(threw, 'linea desconocida lanza error');

// --- máscara
const m = T.mask(T.VENTAS, 'importe', '>', 60);
ok(m.filter(Boolean).length === 4, 'mascara >60 deja 4');
ok(T.mask(T.VENTAS, 'region', '==', 'Sur').filter(Boolean).length === 3, 'mascara texto');

// --- groupby
const g = T.groupBy(T.VENTAS, 'region', 'importe', 'sum');
ok(g.split.length === 3 && g.combined.map(c => c.key).join() === 'Centro,Norte,Sur', 'grupos ordenados');
ok(g.combined.find(c => c.key === 'Norte').value === 205, 'suma Norte');
ok(T.groupBy(T.VENTAS, 'region', 'importe', 'count').combined.every(c => c.value >= 2), 'count');
ok(T.groupBy(T.VENTAS, 'mes', 'importe', 'max').combined.find(c => c.key === 'Feb').value === 120, 'max Feb');
near(T.groupBy(T.VENTAS, 'region', 'importe', 'mean').combined.find(c => c.key === 'Sur').value, 45, 0.01, 'mean Sur');
ok(sumAll(g.combined) === T.VENTAS.reduce((s, r) => s + r.importe, 0), 'combinar conserva total');
function sumAll(c) { return c.reduce((s, x) => s + x.value, 0); }

// --- ancho/largo ida y vuelta
const L = T.melt(T.WIDE, 'region', ['Ene', 'Feb', 'Mar'], 'mes', 'importe');
ok(L.length === 9, 'melt 3x3 = 9 filas');
const P = T.pivot(L, 'region', 'mes', 'importe');
ok(JSON.stringify(P.rows) === JSON.stringify(T.WIDE), 'pivot(melt(x)) == x');

// --- Anscombe: estadísticos casi idénticos
Object.keys(T.ANSCOMBE).forEach(k => {
  const s = T.stats(T.ANSCOMBE[k].x, T.ANSCOMBE[k].y);
  ok(s.n === 11, k + ' n=11');
  near(s.mx, 9, 1e-9, k + ' media x'); near(s.my, 7.5, 0.01, k + ' media y');
  near(s.vx, 11, 1e-9, k + ' var x'); near(s.vy, 4.12, 0.01, k + ' var y');
  near(s.r, 0.816, 0.002, k + ' r'); near(s.slope, 0.5, 0.002, k + ' pendiente'); near(s.intercept, 3.0, 0.01, k + ' intercepto');
});

// --- Simpson
const S = T.simpson();
ok(S.small.A > S.small.B && S.large.A > S.large.B, 'A gana en cada grupo');
ok(S.total.B > S.total.A, 'B gana en el total');
near(S.total.A, 273 / 350, 1e-9, 'A total 78%'); near(S.total.B, 289 / 350, 1e-9, 'B total 83%');
ok(S.counts.A[1] === 350 && S.counts.B[1] === 350, '350 pacientes cada uno');

// --- supervivencia
const sv = T.survival(400, 3);
ok(sv.returned.length < 400 && sv.returned.length > 100, 'algunos no vuelven');
ok(sv.shareReturned.motor < sv.shareAll.motor, 'los que vuelven subrepresentan motores');
ok(sv.shareReturned.fuselaje > sv.shareAll.fuselaje, 'y sobrerrepresentan fuselaje');
const sv2 = T.survival(400, 3); ok(JSON.stringify(sv2.shareAll) === JSON.stringify(sv.shareAll), 'determinista');
near(T.ZONES.reduce((s, z) => s + z.area, 0), 1, 1e-9, 'areas suman 1');

// --- orden de oración
T.ORDER_ITEMS.forEach((it, i) => {
  ok(T.checkOrder(it, it.ok[0].split(' ')), 'orden correcto ' + i);
  const toks = it.chunks.map(c => c[0]);
  ok(it.ok.some(o => T.normSent(o).split(' ').sort().join() === T.normSent(toks.join(' ')).split(' ').sort().join()), 'piezas = respuesta ' + i);
  ok(!T.checkOrder(it, toks.slice().reverse()), 'al revés falla ' + i);
});

// --- ritmo
const sm = T.stressMap('I want to check the data');
ok(sm.map(w => w.strong ? 1 : 0).join('') === '010101', 'contenido/funcion');
T.RHYTHM.forEach(s => ok(T.stressMap(s).some(w => w.strong) && T.stressMap(s).some(w => !w.strong), 'mezcla en ' + s));

// --- tiempo
ok(T.tenseFor('yesterday') === 'past' && T.tenseFor('since 2025') === 'perfect' && T.tenseFor('nope') === null, 'tenseFor');
ok(T.TIME_EXPR.filter(t => t.open).length >= 4 && T.TIME_EXPR.filter(t => !t.open).length >= 4, 'equilibrio');

// --- make/do
ok(T.COLLOC.length === 16 && T.COLLOC.filter(c => c[1] === 'make').length === 8, 'colocaciones');
ok(new Set(T.COLLOC.map(c => c[0])).size === 16, 'sin duplicados');

// --- retención
const r0 = T.retention(30, []), r1 = T.retention(30, [1, 3, 7, 15]);
ok(r0[0][1] === 1, 'empieza en 1');
ok(r0[r0.length - 1][1] < 0.01, 'sin repasos se olvida');
ok(r1[r1.length - 1][1] > r0[r0.length - 1][1] + 0.3, 'con repasos se retiene');
ok(r1.every(p => p[1] <= 1 && p[1] > 0), 'rango (0,1]');

console.log(`${n} comprobaciones, ${fails} fallas`);
process.exit(fails ? 1 : 0);

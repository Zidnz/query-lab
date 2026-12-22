// Pruebas del motor de BI: node tests/bi.test.js
const B = require('../assets/bi-engine.js');
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALLA:', m); } };
const near = (a, b, m) => ok(Math.abs(a - b) < 1e-9, `${m} (${a} vs ${b})`);
const V = B.VENTAS, sum = rs => rs.reduce((s, r) => s + r.Importe, 0);

// datos
ok(V.length > 100, 'hay suficientes hechos: ' + V.length);
ok(V.every(r => r.Importe === r.Unidades * r.Precio), 'importe = unidades x precio');
ok(!V.some(r => r.Región === 'Sur' && r.Producto === 'Tablet'), 'Tablet no se vende en Sur (para la demo de relaciones)');
ok(V.some(r => r.Fecha.startsWith('2025-12')) && !V.some(r => r.Fecha >= '2026-07'), 'rango de fechas');
ok(JSON.stringify(B.VENTAS) === JSON.stringify(require('../assets/bi-engine.js').VENTAS), 'determinista');

// contexto de filtro
const total = sum(V);
near(B.measure('ventas'), total, 'sin filtros = gran total');
near(B.measure('ventas', { Región: ['Norte'] }), sum(V.filter(r => r.Región === 'Norte')), 'filtro región');
near(B.measure('ventas', { Categoría: ['Cómputo'], Año: [2026] }), sum(V.filter(r => (r.Producto === 'Laptop' || r.Producto === 'Tablet') && r.Fecha.startsWith('2026'))), 'filtro de dimensión llega por la relación');
const m = B.matrix('Región', 'Categoría', 'ventas', { Año: [2025] });
near(m.total.v, sum(V.filter(r => r.Fecha.startsWith('2025'))), 'total de la matriz respeta el segmentador');
near(m.rowTot.reduce((s, c) => s + c.v, 0), m.total.v, 'filas suman el total');
near(m.cells[0].reduce((s, c) => s + c.v, 0), m.rowTot[0].v, 'celdas suman su total de fila');
ok(m.cells[1][0].rows.every(id => { const r = V.find(x => x.Id === id); return r.Región === 'Sur' && r.Fecha.startsWith('2025'); }), 'filas de la celda');

// CALCULATE / REMOVEFILTERS
const p = B.matrix('Región', 'Categoría', 'pctReg', {});
B.DOMAIN.Categoría.forEach((c, j) => near(p.cells.reduce((s, row) => s + row[j].v, 0), 1, '% regiones suma 100 en cada columna ' + c));
near(B.measure('pctAll', {}), 1, '% del total sin filtros es 1');
const pa = B.matrix('Región', null, 'pctAll', { Año: [2026] });
ok(pa.total.v < 1, '% del gran total ignora también el segmentador de año');
near(B.measure('norte', { Región: ['Sur'] }), B.measure('ventas', { Región: ['Norte'] }), 'CALCULATE reemplaza el filtro existente de la misma columna');
near(B.measure('ticket', { Región: ['Centro'] }), B.measure('ventas', { Región: ['Centro'] }) / B.measure('pedidos', { Región: ['Centro'] }), 'ticket promedio');
ok(B.DIVIDE(5, 0) === null, 'DIVIDE entre cero da BLANK');

// SUM contra SUMX
const mg = B.measure('margen', {}), real = V.reduce((s, r) => { const q = B.prodOf(r.Producto); return s + r.Unidades * (q.Precio - q.Costo); }, 0);
near(mg, real, 'SUMX calcula fila por fila');
ok(B.measure('margenMal', {}) !== mg && B.measure('margenMal', {}) > mg * 2, 'multiplicar sumas da otro número (mucho mayor)');
near(B.measure('margenMal', { Producto: ['Mouse'] }), B.measure('margen', { Producto: ['Mouse'] }), 'con un solo producto coinciden');

// columna calculada
ok(B.COLUMN.f({ Importe: 36000 }) === 'Grande' && B.COLUMN.f({ Importe: 3500 }) === 'Chico', 'columna calculada fila por fila');

// relaciones
ok(B.productsVisible(['Sur'], false).length === 4, 'dirección única: la lista de productos no cambia');
ok(B.productsVisible(['Sur'], true).indexOf('Tablet') < 0 && B.productsVisible(['Sur'], true).length === 3, 'ambas direcciones: oculta productos sin ventas');

// inteligencia de tiempo
const tt = B.timeTable(2026, {});
ok(tt.length === 6, 'seis meses de 2026');
near(tt[5].ytd, tt.reduce((s, r) => s + r.ventas, 0), 'YTD de junio = suma ene-jun');
near(tt[0].ytd, tt[0].ventas, 'YTD de enero = enero');
near(tt[2].anterior, B.measure('ventas', { Año: [2025], Mes: [3] }), 'mismo periodo del año anterior');
const tn = B.timeTable(2026, { Región: ['Norte'] });
near(tn[5].ytd, B.measure('ventas', { Año: [2026], Región: ['Norte'] }), 'YTD respeta otros filtros');

// Tableau FIXED
const t1 = B.tableauShare('Norte', false), t2 = B.tableauShare('Norte', true);
near(t1[0].fixed, total, 'FIXED ignora el filtro de dimensión');
near(t2.reduce((s, x) => s + x.share, 0), 1, 'como filtro de contexto, el FIXED sí lo respeta');
ok(t1.reduce((s, x) => s + x.share, 0) < 1, 'sin contexto, las partes no suman 100%');

console.log(`${n} comprobaciones, ${fails} fallas`);
process.exit(fails ? 1 : 0);

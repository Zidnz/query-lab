/* Compara el motor del laboratorio contra SQLite real (sql.js). Uso: node tests/lab.test.js */
const path = require('path');
const E = require('../assets/lab-engine.js');
const init = require('../vendor/sql-wasm.js');
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log('FALLA:', m); } };
const key = r => r.map(v => v === null ? 'NULL' : String(v)).join('|');
const multiset = rows => rows.map(key).sort().join('\n');

init({ locateFile: f => path.join(__dirname, '../vendor', f) }).then(SQL => {
  const db = new SQL.Database();
  console.log('SQLite', db.exec('select sqlite_version()')[0].values[0][0]);

  /* --- JOIN explorer --- */
  for (const dup of [false, true]) for (const swapped of [false, true]) for (const type of E.JOIN_TYPES) {
    const t = E.joinTables(dup);
    db.run('DROP TABLE IF EXISTS Clientes; DROP TABLE IF EXISTS Ventas; CREATE TABLE Clientes (IdCliente INT, RazonSocial TEXT); CREATE TABLE Ventas (IdVenta INT, IdCliente INT, FechaVenta TEXT, Importe REAL)');
    t.clientes.forEach(r => db.run('INSERT INTO Clientes VALUES (?,?)', r));
    t.ventas.forEach(r => db.run('INSERT INTO Ventas VALUES (?,?,?,?)', r));
    const real = db.exec(E.joinSQL(type, swapped).replace(/;$/, ''))[0];
    const mine = E.joinRun(type, swapped, dup);
    ok(multiset(real ? real.values : []) === multiset(mine.rows), `JOIN ${type} swapped=${swapped} dup=${dup}\nSQLite:\n${real && multiset(real.values)}\nMotor:\n${multiset(mine.rows)}`);
  }
  // Valores conocidos
  ok(E.joinRun('inner', false, false).rows.length === 3, 'inner = 3 filas');
  ok(E.joinRun('left', false, false).rows.length === 4, 'left = 4 filas');
  ok(E.joinRun('full', false, false).rows.length === 5, 'full = 5 filas');
  ok(E.joinRun('left', false, true).sum === 290 && E.joinRun('left', false, true).truth === 180, 'llave repetida infla la suma: 290 contra 180 reales');
  ok(E.joinRun('inner', false, false).sum === 160, 'INNER pierde la venta huérfana: 160 contra 180');

  /* --- Filtro ON vs WHERE: todas las combinaciones --- */
  const places = ['on', 'where', 'off'];
  for (const f of places) for (const n of places) {
    const pl = { fecha: f, nulo: n };
    db.run('DROP TABLE IF EXISTS Clientes; DROP TABLE IF EXISTS Ventas; CREATE TABLE Clientes (IdCliente INT, Nombre TEXT); CREATE TABLE Ventas (IdVenta INT, IdCliente INT, FechaVenta TEXT)');
    E.FILTER_DATA.clientes.forEach(r => db.run('INSERT INTO Clientes VALUES (?,?)', r));
    E.FILTER_DATA.ventas.forEach(r => db.run('INSERT INTO Ventas VALUES (?,?,?)', r));
    const real = db.exec(E.filterSQL(pl).replace(/;$/, ''))[0];
    const mine = E.filterRun(pl);
    ok(multiset(real ? real.values : []) === multiset(mine.result), `Filtro fecha=${f} nulo=${n}\nSQLite: ${real && multiset(real.values)}\nMotor: ${multiset(mine.result)}`);
  }
  [1, 2, 3].forEach(p => { const r = E.filterRun(E.filterPresets[p]); ok(r.ok === (p === 3), 'preset ' + p + ' ok=' + r.ok); });
  ok(E.filterRun(E.filterPresets[2]).result.length === 1, 'preset 2 deja solo a Ana');

  /* --- Agregar antes de unir --- */
  db.run('DROP TABLE IF EXISTS Ventas; DROP TABLE IF EXISTS Presupuesto; CREATE TABLE Ventas (IdVenta INT, Mes INT, IdEjecutivo INT, Importe REAL); CREATE TABLE Presupuesto (Mes INT, IdEjecutivo INT, ImportePresupuesto REAL)');
  E.AGG_DATA.ventas.forEach(r => db.run('INSERT INTO Ventas VALUES (?,?,?,?)', r));
  E.AGG_DATA.ppto.forEach(r => db.run('INSERT INTO Presupuesto VALUES (?,?,?)', r));
  const j = db.exec(E.aggSQL('join').replace(/;$/, ''))[0].values, jm = E.aggJoinFirst();
  ok(multiset(j) === multiset(jm.rows.map(r => [r.mes, r.venta, r.ppto])), 'agg unir primero\n' + multiset(j) + '\n' + multiset(jm.rows.map(r => [r.mes, r.venta, r.ppto])));
  ok(jm.totalPpto === 300, 'presupuesto inflado = 300');
  for (const type of ['inner', 'left', 'full']) {
    const real = db.exec(E.aggSQL('agg', type).replace(/;$/, ''))[0], mine = E.aggAggFirst(type);
    ok(multiset(real ? real.values : []) === multiset(mine.rows.map(r => [r.mes, r.venta, r.ppto, r.variacion])), 'agg primero ' + type + '\nSQLite:\n' + (real && multiset(real.values)) + '\nMotor:\n' + multiset(mine.rows.map(r => [r.mes, r.venta, r.ppto, r.variacion])));
  }
  const full = E.aggAggFirst('full');
  ok(full.totalVenta === E.AGG_TRUTH.venta && full.totalPpto === E.AGG_TRUTH.ppto, 'FULL concilia: 200 y 150');
  ok(E.aggAggFirst('left').totalPpto === 100 && E.aggAggFirst('inner').totalVenta === 160, 'LEFT pierde Feb; INNER pierde Mar');

  /* --- Camino de una consulta --- */
  db.run('DROP TABLE IF EXISTS Ventas; CREATE TABLE Ventas (IdVenta INT, IdEjecutivo INT, Estatus TEXT, Importe REAL)');
  E.PATH_DATA.forEach(r => db.run('INSERT INTO Ventas VALUES (?,?,?,?)', r));
  const pr = db.exec(E.PATH_SQL.join('\n').replace(/;$/, ''))[0].values, pm = E.pathRun();
  ok(JSON.stringify(pr) === JSON.stringify(pm.ord), 'camino: ' + JSON.stringify(pr) + ' vs ' + JSON.stringify(pm.ord));
  ok(pm.ord.length === 2 && pm.ord[0][0] === 2, 'E2 primero');

  /* --- Esquema --- */
  const p1 = E.schemaPath('Ventas', 'Subentidades');
  ok(p1 && p1.tables.join('>') === 'Ventas>Clientes>Subentidades', 'camino Ventas a Subentidades');
  const p2 = E.schemaPath('Presupuesto', 'Ventas');
  ok(p2 && p2.tables.join('>') === 'Presupuesto>Ejecutivos>Ventas', 'camino Presupuesto a Ventas');
  // el SQL generado para cada camino se ejecuta de verdad
  ['Ventas','Clientes','Presupuesto','Subentidades','Productos','Ejecutivos'].forEach(n => db.run('DROP TABLE IF EXISTS ' + n));
  for (const [n, t] of Object.entries(E.TABLES)) db.run('CREATE TABLE ' + n + ' (' + t.cols.map(c => c[0]).join(', ') + ')');
  const names = Object.keys(E.TABLES);
  for (const a of names) for (const b of names) { const p = E.schemaPath(a, b); ok(!!p, 'hay camino ' + a + '-' + b); try { db.exec(E.pathSQL(p).replace(/;$/, '')); ok(true); } catch (e) { ok(false, 'SQL de ' + a + '-' + b + ': ' + e.message); } }
  console.log(checks + ' comprobaciones, ' + fails + ' fallas');
  process.exit(fails ? 1 : 0);
});

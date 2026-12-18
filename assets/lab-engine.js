/* Motor puro del Laboratorio visual de SQL.
   Sin DOM: lo usa assets/lab.js en el navegador y tests/lab.test.js en Node,
   donde cada resultado se compara contra SQLite real (sql.js). */
(function (root) {
  'use strict';
  const E = {};

  /* ============ 1. JOIN explorer ============ */
  // clientes: [IdCliente, RazonSocial]   ventas: [IdVenta, IdCliente, FechaVenta, Importe]
  E.JOIN_DATA = {
    clientes: [[1, 'Ana'], [2, 'Luis'], [3, 'Sofía']],
    ventas: [[101, 1, '2025-03-10', 80], [102, 1, '2025-05-02', 50], [103, 2, '2024-11-20', 30], [104, 9, '2025-02-14', 20]]
  };
  E.JOIN_TYPES = ['inner', 'left', 'right', 'full', 'anti'];

  // Devuelve filas {a, b, ai, bi}: a es la fila de la tabla izquierda, b la de la derecha (null si no hay pareja).
  E.joinRows = function (type, A, B, ka, kb) {
    const out = [], usedB = new Set();
    A.forEach((a, ai) => {
      let m = false;
      B.forEach((b, bi) => { if (a[ka] != null && a[ka] === b[kb]) { out.push({ a, b, ai, bi }); usedB.add(bi); m = true; } });
      if (!m && (type === 'left' || type === 'full' || type === 'anti')) out.push({ a, b: null, ai, bi: -1 });
    });
    if (type === 'right' || type === 'full') B.forEach((b, bi) => { if (!usedB.has(bi)) out.push({ a: null, b, ai: -1, bi }); });
    let res = out;
    if (type === 'anti') res = out.filter(r => r.b === null);
    if (type === 'right') res = out.slice().sort((x, y) => x.bi - y.bi || x.ai - y.ai);
    return res;
  };

  // Datos con o sin la fila duplicada de Ana en el catálogo (la "llave repetida").
  E.joinTables = function (dup) {
    const clientes = E.JOIN_DATA.clientes.map(r => r.slice());
    if (dup) clientes.splice(1, 0, [1, 'Ana']);
    return { clientes, ventas: E.JOIN_DATA.ventas.map(r => r.slice()) };
  };

  // swapped=false: Clientes a la izquierda. swapped=true: Ventas a la izquierda.
  E.joinRun = function (type, swapped, dup) {
    const t = E.joinTables(dup);
    const pairs = swapped
      ? E.joinRows(type, t.ventas, t.clientes, 1, 0).map(p => ({ c: p.b, v: p.a, ci: p.bi, vi: p.ai }))
      : E.joinRows(type, t.clientes, t.ventas, 0, 1).map(p => ({ c: p.a, v: p.b, ci: p.ai, vi: p.bi }));
    const rows = pairs.map(p => [p.c ? p.c[0] : null, p.c ? p.c[1] : null, p.v ? p.v[0] : null, p.v ? p.v[3] : null]);
    const sum = rows.reduce((s, r) => s + (r[3] || 0), 0);
    const truth = t.ventas.reduce((s, v) => s + v[3], 0);
    return { tables: t, pairs, rows, sum, truth, cols: ['IdCliente', 'RazonSocial', 'IdVenta', 'Importe'] };
  };

  E.joinSQL = function (type, swapped) {
    const A = swapped ? ['Ventas', 'v'] : ['Clientes', 'c'], B = swapped ? ['Clientes', 'c'] : ['Ventas', 'v'];
    const kw = { inner: 'INNER JOIN', left: 'LEFT JOIN', right: 'RIGHT JOIN', full: 'FULL JOIN', anti: 'LEFT JOIN' }[type];
    let s = 'SELECT c.IdCliente, c.RazonSocial, v.IdVenta, v.Importe\nFROM ' + A[0] + ' ' + A[1] + '\n' + kw + ' ' + B[0] + ' ' + B[1] + '\n  ON v.IdCliente = c.IdCliente';
    if (type === 'anti') s += '\nWHERE ' + B[1] + '.' + (B[1] === 'v' ? 'IdVenta' : 'IdCliente') + ' IS NULL';
    return s + ';';
  };

  // Cuáles regiones del Venn se pintan: [solo izquierda, intersección, solo derecha]
  E.vennRegions = { inner: [0, 1, 0], left: [1, 1, 0], anti: [1, 0, 0], right: [0, 1, 1], full: [1, 1, 1] };

  /* ============ 2. Filtro en ON o en WHERE (ejercicio 4) ============ */
  // clientes: [IdCliente, Nombre]   ventas: [IdVenta, IdCliente, FechaVenta]
  E.FILTER_DATA = {
    clientes: [[1, 'Ana'], [2, 'Luis'], [3, 'Sofía']],
    ventas: [[1, 1, '2025-03-10'], [2, 2, '2024-11-20']]
  };
  // Cada predicado devuelve true, false o null (desconocido, como en SQL).
  E.PREDS = {
    fecha: { sql: "v.FechaVenta >= '2025-01-01'", f: v => v == null ? null : v[2] >= '2025-01-01' },
    nulo: { sql: 'v.IdVenta IS NULL', f: v => v == null }
  };
  E.PRED_KEYS = ['fecha', 'nulo'];
  // placement: { fecha: 'on'|'where'|'off', nulo: 'on'|'where'|'off' }
  E.filterRun = function (placement) {
    const D = E.FILTER_DATA, onP = E.PRED_KEYS.filter(k => placement[k] === 'on'), whP = E.PRED_KEYS.filter(k => placement[k] === 'where');
    const afterOn = [];
    D.clientes.forEach(c => {
      const m = D.ventas.filter(v => v[1] === c[0] && onP.every(k => E.PREDS[k].f(v) === true));
      if (m.length) m.forEach(v => afterOn.push({ c, v })); else afterOn.push({ c, v: null });
    });
    const stage = afterOn.map(r => ({ c: r.c, v: r.v, keep: whP.every(k => E.PREDS[k].f(r.v) === true) }));
    const result = stage.filter(r => r.keep).map(r => [r.c[0], r.c[1]]);
    const target = [[2, 'Luis'], [3, 'Sofía']];
    const ok = JSON.stringify(result) === JSON.stringify(target);
    return { afterOn, stage, result, target, ok, onP, whP };
  };
  E.filterSQL = function (placement) {
    const onP = E.PRED_KEYS.filter(k => placement[k] === 'on'), whP = E.PRED_KEYS.filter(k => placement[k] === 'where');
    let s = 'SELECT c.IdCliente, c.Nombre\nFROM Clientes c\nLEFT JOIN Ventas v\n  ON v.IdCliente = c.IdCliente';
    onP.forEach(k => { s += '\n AND ' + E.PREDS[k].sql; });
    whP.forEach((k, i) => { s += '\n' + (i ? '  AND ' : 'WHERE ') + E.PREDS[k].sql; });
    return s + ';';
  };
  E.filterPresets = {
    1: { fecha: 'off', nulo: 'off' },
    2: { fecha: 'where', nulo: 'off' },
    3: { fecha: 'on', nulo: 'where' }
  };
  E.filterVerdict = function (run, placement) {
    if (run.ok) return { tone: 'good', head: 'Correcto: salen Luis y Sofía', text: 'El filtro de fecha vive en el ON: decide qué ventas cuentan como pareja. Luego el WHERE se queda con los clientes que no encontraron ninguna. Es lo mismo que NOT EXISTS.' };
    if (placement.fecha === 'where') {
      const lost = run.afterOn.filter(r => !r.keep && r.v === null).map(r => r.c[1]);
      return { tone: 'bad', head: 'El WHERE de fecha elimina justo a quien buscas', text: 'Para ' + (lost.join(' y ') || 'los clientes sin ventas') + ' la fecha es NULL, y NULL >= fecha no es verdadero: la fila se descarta. El LEFT JOIN actúa como un INNER.' };
    }
    if (placement.fecha === 'off' && placement.nulo === 'off') return { tone: 'warn', head: 'Todavía salen todos los clientes', text: 'Un LEFT JOIN sin filtros devuelve a todos. Ana y Luis traen su venta; Sofía trae NULL. Falta decidir qué ventas cuentan (2025 en adelante) y quedarte con quien no tiene ninguna.' };
    if (placement.fecha === 'on' && placement.nulo !== 'where') return { tone: 'warn', head: 'El ON ya filtra, pero falta quedarte con los NULL', text: 'Con la fecha en el ON, Luis ya aparece con NULL (su venta es de 2024). Añade IS NULL en el WHERE para dejar solo a los que no encontraron pareja.' };
    return { tone: 'bad', head: 'Ese resultado no es el que se busca', text: 'Se buscan los clientes sin ventas en 2025: Luis y Sofía. Prueba la fecha en el ON y IS NULL en el WHERE.' };
  };

  /* ============ 3. Agregar antes de unir (ejercicio 5) ============ */
  // ventas: [IdVenta, Mes, IdEjecutivo, Importe]   ppto: [Mes, IdEjecutivo, ImportePresupuesto]
  E.AGG_DATA = {
    ventas: [[1, 1, 1, 80], [2, 1, 1, 50], [3, 1, 1, 30], [4, 3, 1, 40]],
    ppto: [[1, 1, 100], [2, 1, 50]]
  };
  E.MESES = { 1: 'Ene', 2: 'Feb', 3: 'Mar' };
  // Unir línea por línea y luego sumar (la trampa): Ventas LEFT JOIN Presupuesto.
  E.aggJoinFirst = function () {
    const D = E.AGG_DATA, lines = [];
    D.ventas.forEach(v => {
      const m = D.ppto.filter(p => p[0] === v[1] && p[1] === v[2]);
      if (m.length) m.forEach(p => lines.push({ mes: v[1], venta: v[3], ppto: p[2] })); else lines.push({ mes: v[1], venta: v[3], ppto: null });
    });
    const months = {};
    lines.forEach(l => { const m = months[l.mes] || (months[l.mes] = { mes: l.mes, venta: 0, ppto: null }); m.venta += l.venta; if (l.ppto != null) m.ppto = (m.ppto || 0) + l.ppto; });
    const rows = Object.values(months).sort((a, b) => a.mes - b.mes);
    return { lines, rows, totalVenta: rows.reduce((s, r) => s + r.venta, 0), totalPpto: rows.reduce((s, r) => s + (r.ppto || 0), 0) };
  };
  // Agregar primero y unir después con el tipo elegido: inner | left | full.
  E.aggAggFirst = function (type) {
    const D = E.AGG_DATA, real = {}, pp = {};
    D.ventas.forEach(v => { const k = v[1] + '|' + v[2]; real[k] = (real[k] || 0) + v[3]; });
    D.ppto.forEach(p => { const k = p[0] + '|' + p[1]; pp[k] = (pp[k] || 0) + p[2]; });
    const keys = new Set(Object.keys(real));
    if (type === 'full') Object.keys(pp).forEach(k => keys.add(k));
    let ks = [...keys];
    if (type === 'inner') ks = ks.filter(k => k in pp);
    const rows = ks.map(k => ({ mes: +k.split('|')[0], venta: k in real ? real[k] : 0, ppto: k in pp ? pp[k] : 0, hasReal: k in real, hasPpto: k in pp }))
      .sort((a, b) => a.mes - b.mes).map(r => Object.assign(r, { variacion: r.venta - r.ppto }));
    return { rows, totalVenta: rows.reduce((s, r) => s + r.venta, 0), totalPpto: rows.reduce((s, r) => s + r.ppto, 0) };
  };
  E.AGG_TRUTH = { venta: 200, ppto: 150 };
  E.aggSQL = function (mode, type) {
    if (mode === 'join') return 'SELECT v.Mes, SUM(v.Importe) AS venta,\n       SUM(p.ImportePresupuesto) AS ppto\nFROM Ventas v\nLEFT JOIN Presupuesto p\n  ON p.Mes = v.Mes AND p.IdEjecutivo = v.IdEjecutivo\nGROUP BY v.Mes\nORDER BY v.Mes;';
    const kw = { inner: 'INNER JOIN', left: 'LEFT JOIN', full: 'FULL JOIN' }[type];
    return 'WITH real AS (\n  SELECT Mes, IdEjecutivo, SUM(Importe) AS venta\n  FROM Ventas GROUP BY Mes, IdEjecutivo),\nppto AS (\n  SELECT Mes, IdEjecutivo, SUM(ImportePresupuesto) AS ppto\n  FROM Presupuesto GROUP BY Mes, IdEjecutivo)\nSELECT COALESCE(r.Mes, p.Mes) AS mes,\n       COALESCE(r.venta, 0) AS venta,\n       COALESCE(p.ppto, 0) AS ppto,\n       COALESCE(r.venta, 0) - COALESCE(p.ppto, 0) AS variacion\nFROM real r\n' + kw + ' ppto p\n  ON p.Mes = r.Mes AND p.IdEjecutivo = r.IdEjecutivo\nORDER BY mes;';
  };

  /* ============ 4. El camino de una consulta ============ */
  // ventas: [IdVenta, IdEjecutivo, Estatus, Importe]
  E.PATH_DATA = [[1, 1, 'Activa', 40], [2, 1, 'Activa', 50], [3, 2, 'Cancelada', 90], [4, 2, 'Activa', 60], [5, 3, 'Activa', 30], [6, 3, 'Activa', 20], [7, 1, 'Cancelada', 10], [8, 2, 'Activa', 70]];
  E.PATH_SQL = ["SELECT IdEjecutivo, SUM(Importe) AS total", "FROM Ventas", "WHERE Estatus <> 'Cancelada'", "GROUP BY IdEjecutivo", "HAVING SUM(Importe) > 80", "ORDER BY total DESC;"];
  E.PATH_MIN = 80;
  E.pathRun = function () {
    const all = E.PATH_DATA, kept = all.filter(r => r[2] !== 'Cancelada');
    const g = {}; kept.forEach(r => { (g[r[1]] || (g[r[1]] = [])).push(r); });
    const groups = Object.keys(g).map(k => ({ id: +k, rows: g[k], total: g[k].reduce((s, r) => s + r[3], 0) }));
    const having = groups.map(x => Object.assign({}, x, { pass: x.total > E.PATH_MIN }));
    const sel = having.filter(x => x.pass).map(x => [x.id, x.total]);
    const ord = sel.slice().sort((a, b) => b[1] - a[1]);
    const unfiltered = {}; all.forEach(r => { unfiltered[r[1]] = (unfiltered[r[1]] || 0) + r[3]; });
    return { all, kept, groups, having, sel, ord, unfiltered };
  };

  /* ============ 5. Esquema ============ */
  E.TABLES = {
    Ventas: { color: '#2b2350', cols: [['IdVenta', 'PK'], ['FechaVenta'], ['IdCliente', 'FK'], ['IdProducto', 'FK'], ['IdEjecutivo', 'FK'], ['Cantidad'], ['Importe'], ['Estatus']],
      grain: 'Una fila por línea de venta', role: 'Tabla de hechos',
      about: 'Aquí viven Cantidad e Importe. Todo lo demás son catálogos que explican cada venta.',
      trap: 'COUNT(*) cuenta líneas, no ventas: una venta con 3 productos cuenta 3 veces. Para contar ventas usa COUNT(DISTINCT IdVenta).',
      rows: [[5001, '2025-01-14', 12, 'P-310', 3, 4, 480, 'Activa'], [5001, '2025-01-14', 12, 'P-118', 3, 1, 95, 'Activa'], [5002, '2025-01-15', 7, 'P-310', 2, 2, 240, 'Cancelada']] },
    Clientes: { color: '#0b9bd0', cols: [['IdCliente', 'PK'], ['RazonSocial'], ['IdSubentidad', 'FK'], ['Estado'], ['LineaCredito']],
      grain: 'Una fila por cliente', role: 'Catálogo',
      about: 'Cada cliente pertenece a una subentidad (su canal de venta) y tiene un estado y una línea de crédito.',
      trap: 'Si IdCliente se repite aquí, cada venta de ese cliente se duplica al unir. Antes de unir, comprueba con GROUP BY IdCliente HAVING COUNT(*) > 1.',
      rows: [[7, 'CLIENTE FORANEO 1111', 'F', 'Nuevo León', 750000], [12, 'CLIENTE METROPOLITANO 2112', 'M', 'CDMX', 300000], [19, 'CLIENTE SUPERMAYOREO 1313', 'S', 'Jalisco', 500000]] },
    Subentidades: { color: '#6b5f8f', cols: [['IdSubentidad', 'PK'], ['NombreSubentidad']],
      grain: 'Una fila por subentidad', role: 'Catálogo',
      about: 'El canal al que pertenece el cliente: Foráneo, Supermayoreo, Metropolitano, Departamental o Exportación.',
      trap: 'Para llegar de Ventas a Subentidades hay que pasar por Clientes: no hay llave directa.',
      rows: [['F', 'FORANEO'], ['S', 'SUPERMAYOREO'], ['M', 'METROPOLITANO']] },
    Productos: { color: '#d4409b', cols: [['IdProducto', 'PK'], ['Descripcion'], ['IdLinea'], ['CostoUnitario']],
      grain: 'Una fila por producto', role: 'Catálogo',
      about: 'El catálogo de lo que se vende, con su línea y su costo.',
      trap: 'CostoUnitario es el costo actual, no el del día de la venta. Un producto sin costo debe dar margen vacío, no 100%.',
      rows: [['P-310', 'ACEITE MULTIUSOS 100 ML', 'ACE', 58.5], ['P-118', 'DEDAL DE PLASTICO', 'BOL', null], ['P-042', 'CAJA ALMACENADORA', 'CLO', 31.2]] },
    Ejecutivos: { color: '#8a4bbf', cols: [['IdEjecutivo', 'PK'], ['NombreEjecutivo']],
      grain: 'Una fila por ejecutivo', role: 'Catálogo',
      about: 'Quien atiende la cartera. Se relaciona con Ventas y con Presupuesto.',
      trap: 'Presupuesto llega a Ejecutivos con dos columnas: ejecutivo y mes. Si unes solo por ejecutivo, mezclas todos los meses.',
      rows: [[2, 'ADRIANA FRAGOSO'], [3, 'NORMA ALVAREZ'], [4, 'RICARDO PAEZ']] },
    Presupuesto: { color: '#178a5a', cols: [['Anio', 'PK'], ['Mes', 'PK'], ['IdEjecutivo', 'FK'], ['ImportePresupuesto']],
      grain: 'Una fila por ejecutivo y mes', role: 'Metas',
      about: 'La meta de cada ejecutivo por mes. Tiene un grano distinto al de Ventas.',
      trap: 'Unirlo línea por línea a Ventas repite el presupuesto en cada línea y lo infla. Primero agrega por mes y ejecutivo; después une (mira el laboratorio de abajo).',
      rows: [[2025, 1, 3, 100000], [2025, 2, 3, 90000], [2025, 1, 2, 60000]] }
  };
  // from.col se une con to.col (muchos a uno)
  E.RELS = [
    { id: 'r1', from: 'Ventas', to: 'Clientes', label: 'IdCliente', on: 'v.IdCliente = c.IdCliente', note: 'Muchas ventas pertenecen a un cliente.' },
    { id: 'r2', from: 'Clientes', to: 'Subentidades', label: 'IdSubentidad', on: 'c.IdSubentidad = s.IdSubentidad', note: 'Muchos clientes pertenecen a una subentidad.' },
    { id: 'r3', from: 'Ventas', to: 'Productos', label: 'IdProducto', on: 'v.IdProducto = p.IdProducto', note: 'Muchas líneas de venta mencionan un mismo producto.' },
    { id: 'r4', from: 'Ventas', to: 'Ejecutivos', label: 'IdEjecutivo', on: 'v.IdEjecutivo = e.IdEjecutivo', note: 'Muchas ventas las atiende un mismo ejecutivo.' },
    { id: 'r5', from: 'Presupuesto', to: 'Ejecutivos', label: 'IdEjecutivo + mes', on: 'pr.IdEjecutivo = e.IdEjecutivo', note: 'Un ejecutivo tiene un presupuesto por cada mes.', dashed: true }
  ];
  E.ALIAS = { Ventas: 'v', Clientes: 'c', Subentidades: 's', Productos: 'p', Ejecutivos: 'e', Presupuesto: 'pr' };

  // Camino más corto entre dos tablas (el esquema es un grafo no dirigido).
  E.schemaPath = function (a, b) {
    if (a === b) return { tables: [a], rels: [] };
    const adj = {};
    E.RELS.forEach(r => { (adj[r.from] || (adj[r.from] = [])).push([r.to, r]); (adj[r.to] || (adj[r.to] = [])).push([r.from, r]); });
    const prev = { [a]: null }, q = [a];
    while (q.length) { const x = q.shift(); if (x === b) break; (adj[x] || []).forEach(([y, r]) => { if (!(y in prev)) { prev[y] = [x, r]; q.push(y); } }); }
    if (!(b in prev)) return null;
    const tabs = [], rels = []; let c = b;
    while (c) { tabs.unshift(c); const p = prev[c]; if (p) rels.unshift(p[1]); c = p ? p[0] : null; }
    return { tables: tabs, rels };
  };
  E.pathSQL = function (path) {
    const t = path.tables, A = E.ALIAS;
    let s = 'SELECT *\nFROM ' + t[0] + ' ' + A[t[0]];
    for (let i = 1; i < t.length; i++) {
      const r = path.rels[i - 1];
      s += '\nLEFT JOIN ' + t[i] + ' ' + A[t[i]] + '\n  ON ' + r.on;
    }
    return s + ';';
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.LABE = E;
})(typeof window !== 'undefined' ? window : globalThis);

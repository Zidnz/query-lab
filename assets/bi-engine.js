/* Motor de BI (subconjunto didáctico de un modelo tipo Power BI): modelo estrella, contexto de filtro,
   CALCULATE con REMOVEFILTERS, columna contra medida, SUM contra SUMX e inteligencia de tiempo.
   Sin DOM: se prueba en Node. window.BIE */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BIE = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /* ---------- dimensiones ---------- */
  const PRODUCTO = [
    { Producto: 'Laptop', Categoría: 'Cómputo', Precio: 18000, Costo: 14000 },
    { Producto: 'Monitor', Categoría: 'Periféricos', Precio: 4500, Costo: 3000 },
    { Producto: 'Mouse', Categoría: 'Periféricos', Precio: 350, Costo: 150 },
    { Producto: 'Tablet', Categoría: 'Cómputo', Precio: 9000, Costo: 6500 }
  ];
  const REGION = [{ Región: 'Norte', Gerente: 'Ana' }, { Región: 'Sur', Gerente: 'Luis' }, { Región: 'Centro', Gerente: 'Sofía' }];
  const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  /* ---------- hechos: generados con semilla, 2025 y 2026 (hasta junio) ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const VENTAS = (function () {
    const R = rng(2026), out = []; let id = 1;
    const prob = { Norte: [.35, .3, .2, .15], Sur: [.15, .35, .35, .15], Centro: [.25, .2, .3, .25] }; // Tablet no se vende en Sur
    for (const year of [2025, 2026]) for (let m = 1; m <= (year === 2026 ? 6 : 12); m++) for (const rg of REGION) {
      const n = 2 + Math.floor(R() * 2) + (year === 2026 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        let u = R(), pi = 0; for (; pi < 3; pi++) { if (u < prob[rg.Región][pi]) break; u -= prob[rg.Región][pi]; }
        const p = PRODUCTO[pi]; if (rg.Región === 'Sur' && p.Producto === 'Tablet') continue;
        const unidades = p.Producto === 'Mouse' ? 3 + Math.floor(R() * 8) : 1 + Math.floor(R() * 3);
        const dia = 1 + Math.floor(R() * 27);
        out.push({ Id: id++, Fecha: `${year}-${String(m).padStart(2, '0')}-${String(dia).padStart(2, '0')}`, Producto: p.Producto, Región: rg.Región, Unidades: unidades, Precio: p.Precio, Importe: unidades * p.Precio });
      }
    }
    return out;
  })();
  const prodOf = name => PRODUCTO.find(p => p.Producto === name);
  const year = f => +f.slice(0, 4), month = f => +f.slice(5, 7);

  /* ---------- contexto de filtro ----------
     ctx = { Región: ['Norte'], Categoría: ['Cómputo'], Producto: [...], Año: [2026], Mes: [3], hasta: 'YYYY-MM-DD' }
     Los filtros de dimensión viajan hacia Ventas por las relaciones (de uno a muchos). */
  const DIMCOL = { Región: r => r.Región, Producto: r => r.Producto, Categoría: r => prodOf(r.Producto).Categoría, Año: r => year(r.Fecha), Mes: r => month(r.Fecha) };
  function rowsIn(ctx) {
    return VENTAS.filter(r => Object.keys(ctx || {}).every(k => {
      if (k === 'desde') return r.Fecha >= ctx.desde; if (k === 'hasta') return r.Fecha <= ctx.hasta;
      const v = ctx[k]; return !v || !v.length || v.indexOf(DIMCOL[k](r)) >= 0;
    }));
  }
  const sum = (rs, f) => rs.reduce((s, r) => s + f(r), 0);
  const without = (ctx, keys) => { const c = Object.assign({}, ctx); keys.forEach(k => delete c[k]); return c; };
  const DIVIDE = (a, b) => b ? a / b : null; // DIVIDE devuelve BLANK al dividir entre cero

  /* ---------- medidas ---------- */
  const MEASURES = {
    ventas: { name: 'Ventas', dax: 'Ventas = SUM ( Ventas[Importe] )', f: ctx => sum(rowsIn(ctx), r => r.Importe) },
    pedidos: { name: 'Pedidos', dax: 'Pedidos = COUNTROWS ( Ventas )', f: ctx => rowsIn(ctx).length },
    ticket: { name: 'Ticket promedio', dax: 'Ticket promedio = DIVIDE ( [Ventas], [Pedidos] )', f: ctx => DIVIDE(MEASURES.ventas.f(ctx), MEASURES.pedidos.f(ctx)) },
    pctReg: { name: '% del total de regiones', dax: '% regiones =\nDIVIDE (\n    [Ventas],\n    CALCULATE ( [Ventas], REMOVEFILTERS ( Region ) )\n)', f: ctx => DIVIDE(MEASURES.ventas.f(ctx), MEASURES.ventas.f(without(ctx, ['Región']))) },
    pctAll: { name: '% del gran total', dax: '% total =\nDIVIDE (\n    [Ventas],\n    CALCULATE ( [Ventas], REMOVEFILTERS () )\n)', f: ctx => DIVIDE(MEASURES.ventas.f(ctx), MEASURES.ventas.f({})) },
    norte: { name: 'Ventas Norte', dax: 'Ventas Norte =\nCALCULATE ( [Ventas], Region[Región] = "Norte" )', f: ctx => MEASURES.ventas.f(Object.assign({}, ctx, { Región: ['Norte'] })) },
    margenMal: { name: 'Margen (mal)', dax: 'Margen mal =\nSUM ( Ventas[Unidades] ) * ( SUM ( Producto[Precio] ) - SUM ( Producto[Costo] ) )', f: ctx => { const rs = rowsIn(ctx), ps = [...new Set(rs.map(r => r.Producto))].map(prodOf); return sum(rs, r => r.Unidades) * (sum(ps, p => p.Precio) - sum(ps, p => p.Costo)); } },
    margen: { name: 'Margen', dax: 'Margen =\nSUMX (\n    Ventas,\n    Ventas[Unidades] * ( RELATED ( Producto[Precio] ) - RELATED ( Producto[Costo] ) )\n)', f: ctx => sum(rowsIn(ctx), r => r.Unidades * (prodOf(r.Producto).Precio - prodOf(r.Producto).Costo)) }
  };
  const measure = (k, ctx) => MEASURES[k].f(ctx || {});

  /* ---------- matriz: filas x columnas, con totales ---------- */
  const DOMAIN = { Región: REGION.map(r => r.Región), Producto: PRODUCTO.map(p => p.Producto), Categoría: [...new Set(PRODUCTO.map(p => p.Categoría))], Año: [2025, 2026], Mes: MESES.map((m, i) => i + 1) };
  function matrix(rowDim, colDim, mk, slicers) {
    slicers = slicers || {};
    const R = rowDim ? DOMAIN[rowDim] : [null], C = colDim ? DOMAIN[colDim] : [null];
    const ctxOf = (rv, cv) => { const c = Object.assign({}, slicers); if (rowDim && rv !== null) c[rowDim] = [rv]; if (colDim && cv !== null) c[colDim] = [cv]; return c; };
    const cell = (rv, cv) => { const ctx = ctxOf(rv, cv); return { ctx, v: measure(mk, ctx), rows: rowsIn(ctx).map(r => r.Id) }; };
    return { R, C, cells: R.map(rv => C.map(cv => cell(rv, cv))), rowTot: R.map(rv => cell(rv, null)), colTot: C.map(cv => cell(null, cv)), total: cell(null, null) };
  }

  /* ---------- columna calculada: se calcula una vez por fila, al refrescar ---------- */
  const COLUMN = { name: 'Tamaño', dax: 'Tamaño =\nIF ( Ventas[Importe] >= 20000, "Grande", "Chico" )', f: r => r.Importe >= 20000 ? 'Grande' : 'Chico' };

  /* ---------- relaciones: dirección del filtro ---------- */
  // Con dirección única, un filtro de Región llega a Ventas pero no regresa a Producto.
  // Con ambas direcciones, la lista de productos solo muestra los que tienen ventas en esa región.
  function productsVisible(regiones, both) {
    if (!both || !regiones || !regiones.length) return PRODUCTO.map(p => p.Producto);
    const sold = new Set(rowsIn({ Región: regiones }).map(r => r.Producto));
    return PRODUCTO.map(p => p.Producto).filter(p => sold.has(p));
  }

  /* ---------- inteligencia de tiempo (requiere tabla de calendario) ---------- */
  const lastDay = (y, m) => new Date(y, m, 0).getDate();
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  function ytd(y, m, ctx) { return MEASURES.ventas.f(Object.assign(without(ctx || {}, ['Año', 'Mes']), { desde: iso(y, 1, 1), hasta: iso(y, m, lastDay(y, m)) })); }
  function sply(y, m, ctx) { return MEASURES.ventas.f(Object.assign(without(ctx || {}, ['Año', 'Mes']), { Año: [y - 1], Mes: [m] })); }
  function timeTable(y, ctx) {
    const months = [...new Set(VENTAS.filter(r => year(r.Fecha) === y).map(r => month(r.Fecha)))].sort((a, b) => a - b);
    return months.map(m => { const v = MEASURES.ventas.f(Object.assign({}, ctx, { Año: [y], Mes: [m] })), a = sply(y, m, ctx); return { m, mes: MESES[m - 1], ventas: v, ytd: ytd(y, m, ctx), anterior: a, crec: DIVIDE(v - a, a) }; });
  }

  /* ---------- Tableau: FIXED se calcula antes de los filtros de dimensión ---------- */
  function tableauShare(regionFilter, asContext) {
    const rs = rowsIn({ Región: regionFilter ? [regionFilter] : [] }), all = rowsIn(asContext && regionFilter ? { Región: [regionFilter] } : {});
    const fixedTotal = sum(all, r => r.Importe);
    return DOMAIN.Categoría.map(c => { const v = sum(rs.filter(r => prodOf(r.Producto).Categoría === c), r => r.Importe); return { cat: c, v, fixed: fixedTotal, share: DIVIDE(v, fixedTotal) }; });
  }

  return { PRODUCTO, REGION, MESES, VENTAS, DOMAIN, DIMCOL, rowsIn, MEASURES, measure, matrix, COLUMN, productsVisible, ytd, sply, timeTable, tableauShare, DIVIDE, prodOf };
});

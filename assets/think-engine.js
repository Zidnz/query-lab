/* Motor puro de "Ve cómo piensa" para Python, Análisis e Inglés. Sin DOM: se prueba en Node.
   window.THINKE (o module.exports) */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.THINKE = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /* ---------------- utilidades ---------------- */
  function rng(seed) { // mulberry32, determinista
    let a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const sum = a => a.reduce((s, v) => s + v, 0);
  const mean = a => a.length ? sum(a) / a.length : NaN;

  /* =================================================================
     PYTHON 1 · Nombres y valores (Ned Batchelder, PyCon 2015)
     Mini intérprete de un subconjunto: asignación, alias, append, +=, copy.
     ================================================================= */
  function parseLit(s) {
    s = s.trim();
    if (/^-?\d+$/.test(s)) return { type: 'int', val: +s };
    if (/^\[.*\]$/.test(s)) { const inner = s.slice(1, -1).trim(); return { type: 'list', val: inner ? inner.split(',').map(x => +x.trim()) : [] }; }
    return null;
  }
  function runNames(lines) {
    const names = {}, objs = {}; let next = 1;
    const frames = [];
    const newObj = (type, val) => { const id = 'o' + next++; objs[id] = { type, val: type === 'list' ? val.slice() : val }; return id; };
    const snap = (line, note) => {
      // recolecta objetos alcanzables (como el recolector de basura)
      const live = new Set(Object.values(names));
      const o = {}; Object.keys(objs).forEach(k => { if (live.has(k)) o[k] = { type: objs[k].type, val: objs[k].type === 'list' ? objs[k].val.slice() : objs[k].val }; });
      frames.push({ line, names: Object.assign({}, names), objs: o, note: note || '' });
    };
    lines.forEach((ln, i) => {
      let m;
      if ((m = ln.match(/^(\w+)\s*=\s*(\w+)\.copy\(\)$/))) { const src = objs[names[m[2]]]; names[m[1]] = newObj(src.type, src.val); snap(i, `copy() crea un valor nuevo: ${m[1]} ya no comparte con ${m[2]}.`); }
      else if ((m = ln.match(/^(\w+)\.append\((-?\d+)\)$/))) { objs[names[m[1]]].val.push(+m[2]); const sh = Object.keys(names).filter(n => names[n] === names[m[1]]); snap(i, sh.length > 1 ? `append cambia el valor en su lugar: lo ven ${sh.join(' y ')}.` : 'append cambia el valor en su lugar.'); }
      else if ((m = ln.match(/^(\w+)\s*\+=\s*(-?\d+)$/))) { const v = objs[names[m[1]]]; if (v.type !== 'int') throw new Error('+= numérico sobre lista no soportado'); names[m[1]] = newObj('int', v.val + +m[2]); snap(i, `Los enteros no cambian: ${m[1]} pasa a referirse a un entero nuevo.`); }
      else if ((m = ln.match(/^(\w+)\s*=\s*(\w+)\s*\+\s*(\[.*\])$/))) { const v = objs[names[m[2]]]; names[m[1]] = newObj('list', v.val.concat(parseLit(m[3]).val)); snap(i, `+ construye una lista nueva; ${m[1]} se mueve a ella.`); }
      else if ((m = ln.match(/^(\w+)\s*=\s*(.+)$/))) {
        const lit = parseLit(m[2]);
        if (lit) { names[m[1]] = newObj(lit.type, lit.val); snap(i, `${m[1]} se refiere a un valor nuevo.`); }
        else if (/^\w+$/.test(m[2]) && names[m[2]]) { names[m[1]] = names[m[2]]; snap(i, `La asignación nunca copia: ${m[1]} y ${m[2]} son dos nombres para el mismo valor.`); }
        else throw new Error('No entiendo: ' + ln);
      } else throw new Error('No entiendo: ' + ln);
    });
    return frames;
  }
  const NAME_PROGRAMS = {
    alias: { label: 'Lista compartida', lines: ['a = [1, 2]', 'b = a', 'b.append(3)'] },
    copia: { label: 'Con copy()', lines: ['a = [1, 2]', 'b = a.copy()', 'b.append(3)'] },
    entero: { label: 'Entero', lines: ['x = 23', 'y = x', 'y += 1'] },
    nueva: { label: 'Con +', lines: ['a = [1, 2]', 'b = a', 'b = b + [3]'] }
  };

  /* =================================================================
     PYTHON 2 · Piensa en columnas: máscara booleana
     ================================================================= */
  const VENTAS = [
    { id: 101, region: 'Norte', mes: 'Ene', importe: 80 },
    { id: 102, region: 'Sur', mes: 'Ene', importe: 50 },
    { id: 103, region: 'Norte', mes: 'Feb', importe: 30 },
    { id: 104, region: 'Centro', mes: 'Feb', importe: 120 },
    { id: 105, region: 'Sur', mes: 'Feb', importe: 65 },
    { id: 106, region: 'Centro', mes: 'Mar', importe: 40 },
    { id: 107, region: 'Norte', mes: 'Mar', importe: 95 },
    { id: 108, region: 'Sur', mes: 'Mar', importe: 20 }
  ];
  function mask(rows, col, op, v) {
    const f = { '>': (a, b) => a > b, '>=': (a, b) => a >= b, '<': (a, b) => a < b, '==': (a, b) => a === b }[op];
    return rows.map(r => f(r[col], v));
  }

  /* =================================================================
     PYTHON 3 · Split-apply-combine (Wickham 2011) = groupby = GROUP BY
     ================================================================= */
  const AGGS = {
    sum: { py: 'sum()', sql: 'SUM', f: a => sum(a) },
    mean: { py: 'mean()', sql: 'AVG', f: a => Math.round(mean(a) * 100) / 100 },
    count: { py: 'count()', sql: 'COUNT', f: a => a.length },
    max: { py: 'max()', sql: 'MAX', f: a => Math.max(...a) }
  };
  function groupBy(rows, key, col, agg) {
    const groups = {}, order = [];
    rows.forEach(r => { if (!groups[r[key]]) { groups[r[key]] = []; order.push(r[key]); } groups[r[key]].push(r); });
    order.sort();
    return { split: order.map(k => ({ key: k, rows: groups[k] })), combined: order.map(k => ({ key: k, value: AGGS[agg].f(groups[k].map(r => r[col])) })) };
  }

  /* =================================================================
     PYTHON 4 · Ancho y largo (Tidy data, Wickham 2014)
     ================================================================= */
  function melt(wide, id, cols, varName, valName) {
    const out = [];
    wide.forEach(r => cols.forEach(c => out.push({ [id]: r[id], [varName]: c, [valName]: r[c] })));
    return out;
  }
  function pivot(long, id, varName, valName) {
    const rows = {}, ids = [], cols = [];
    long.forEach(r => { if (!rows[r[id]]) { rows[r[id]] = { [id]: r[id] }; ids.push(r[id]); } if (cols.indexOf(r[varName]) < 0) cols.push(r[varName]); rows[r[id]][r[varName]] = r[valName]; });
    return { rows: ids.map(k => rows[k]), cols };
  }
  const WIDE = [{ region: 'Norte', Ene: 80, Feb: 30, Mar: 95 }, { region: 'Sur', Ene: 50, Feb: 65, Mar: 20 }, { region: 'Centro', Ene: 0, Feb: 120, Mar: 40 }];

  /* =================================================================
     ANÁLISIS 1 · Cuarteto de Anscombe (1973)
     ================================================================= */
  const X123 = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
  const ANSCOMBE = {
    I: { x: X123, y: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68] },
    II: { x: X123, y: [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74] },
    III: { x: X123, y: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73] },
    IV: { x: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8], y: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89] }
  };
  function stats(xs, ys) {
    const n = xs.length, mx = mean(xs), my = mean(ys);
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    const slope = sxy / sxx;
    return { n, mx, my, vx: sxx / (n - 1), vy: syy / (n - 1), r: sxy / Math.sqrt(sxx * syy), slope, intercept: my - slope * mx };
  }

  /* =================================================================
     ANÁLISIS 2 · Paradoja de Simpson (Charig et al., BMJ 1986)
     ================================================================= */
  const SIMPSON = {
    A: { name: 'Cirugía abierta', small: [81, 87], large: [192, 263] },
    B: { name: 'Nefrolitotomía percutánea', small: [234, 270], large: [55, 80] }
  };
  function simpson() {
    const r = ([ok, n]) => ok / n;
    const tot = t => [t.small[0] + t.large[0], t.small[1] + t.large[1]];
    return {
      small: { A: r(SIMPSON.A.small), B: r(SIMPSON.B.small) },
      large: { A: r(SIMPSON.A.large), B: r(SIMPSON.B.large) },
      total: { A: r(tot(SIMPSON.A)), B: r(tot(SIMPSON.B)) },
      counts: { A: tot(SIMPSON.A), B: tot(SIMPSON.B) }
    };
  }

  /* =================================================================
     ANÁLISIS 3 · Sesgo de supervivencia (Wald, SRG). Simulación ilustrativa.
     ================================================================= */
  const ZONES = [
    { id: 'motor', name: 'Motores', area: 0.14, kill: 0.55 },
    { id: 'cabina', name: 'Cabina', area: 0.08, kill: 0.45 },
    { id: 'fuselaje', name: 'Fuselaje', area: 0.34, kill: 0.05 },
    { id: 'alas', name: 'Alas', area: 0.32, kill: 0.04 },
    { id: 'cola', name: 'Cola', area: 0.12, kill: 0.06 }
  ];
  function survival(planes, seed) {
    const R = rng(seed || 7), out = [];
    for (let p = 0; p < planes; p++) {
      const k = 1 + Math.floor(R() * 4), hits = []; let lost = false;
      for (let h = 0; h < k; h++) {
        let u = R(), z = ZONES[0];
        for (const c of ZONES) { if (u < c.area) { z = c; break; } u -= c.area; }
        hits.push({ zone: z.id, u: R(), v: R() });
        if (R() < z.kill) lost = true;
      }
      out.push({ hits, lost });
    }
    const share = (list) => { const c = {}; ZONES.forEach(z => c[z.id] = 0); let n = 0; list.forEach(p => p.hits.forEach(h => { c[h.zone]++; n++; })); ZONES.forEach(z => c[z.id] = n ? c[z.id] / n : 0); return c; };
    return { planes: out, returned: out.filter(p => !p.lost), shareReturned: share(out.filter(p => !p.lost)), shareAll: share(out) };
  }

  /* =================================================================
     ANÁLISIS 4 · Limpiar una gráfica (Knaflic, Storytelling with Data, cap. 3)
     ================================================================= */
  const DECLUTTER = [
    { k: 'base', t: 'Lo que sale por defecto', d: 'Borde, cuadrícula, leyenda aparte, todos los colores iguales de fuertes y un título que no dice nada.' },
    { k: 'grid', t: 'Quita borde y cuadrícula', d: 'Cada elemento cuesta atención. Si no aporta información, se va.' },
    { k: 'label', t: 'Etiqueta directo', d: 'Pon el número sobre la barra y borra el eje: el ojo deja de ir y venir.' },
    { k: 'focus', t: 'Resalta solo lo que importa', d: 'Gris para el contexto, un color para el dato que cuenta la historia.' },
    { k: 'title', t: 'Un título que diga la conclusión', d: 'No "Ventas por región", sino lo que quieres que la persona recuerde.' }
  ];

  /* =================================================================
     INGLÉS 1 · Orden fijo de la oración
     ================================================================= */
  const ORDER_ITEMS = [
    { es: 'Ayer Ana le mandó el reporte al cliente.', esAlt: ['Ana le mandó ayer el reporte al cliente.', 'El reporte se lo mandó Ana al cliente ayer.'],
      chunks: [['Ana', 'S'], ['sent', 'V'], ['the client', 'O'], ['the report', 'O2'], ['yesterday', 'T']],
      ok: ['Ana sent the client the report yesterday', 'Yesterday Ana sent the client the report'] },
    { es: 'Es importante revisar los datos.', esAlt: ['Revisar los datos es importante.'],
      chunks: [['It', 'S'], ['is', 'V'], ['important', 'C'], ['to check', 'X'], ['the data', 'O']],
      ok: ['It is important to check the data'] },
    { es: 'Hay tres filas duplicadas en la tabla.', esAlt: ['En la tabla hay tres filas duplicadas.'],
      chunks: [['There', 'S'], ['are', 'V'], ['three duplicate rows', 'O'], ['in the table', 'P']],
      ok: ['There are three duplicate rows in the table'] },
    { es: 'El equipo presentó los resultados en la junta el lunes.', esAlt: ['El lunes, en la junta, el equipo presentó los resultados.'],
      chunks: [['The team', 'S'], ['presented', 'V'], ['the results', 'O'], ['at the meeting', 'P'], ['on Monday', 'T']],
      ok: ['The team presented the results at the meeting on Monday', 'On Monday the team presented the results at the meeting'] }
  ];
  const normSent = s => s.toLowerCase().replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
  function checkOrder(item, tokens) {
    const s = normSent(tokens.join(' '));
    return item.ok.some(o => normSent(o) === s);
  }

  /* =================================================================
     INGLÉS 2 · Palabras de contenido y de función (ritmo, schwa)
     ================================================================= */
  const FUNCTION_WORDS = new Set(('a an the and but or of to for from at in on by with as than that this these those is are was were be been am do does did have has had can could will would should must shall may might ' +
    'i you he she it we they me him her us them my your his its our their some any not so if then there').split(' '));
  function stressMap(sentence) {
    return sentence.split(/\s+/).filter(Boolean).map(w => {
      const bare = w.toLowerCase().replace(/[^a-z']/g, '');
      return { w, strong: !FUNCTION_WORDS.has(bare) };
    });
  }
  const RHYTHM = [
    'I want to check the data before the meeting',
    'We need to talk about the results',
    'She has been working on the report for two weeks',
    'Can you send me the file by Friday'
  ];
  const WEAK = [['to', '/tə/'], ['for', '/fə/'], ['and', '/ən/'], ['of', '/əv/'], ['can', '/kən/'], ['at', '/ət/'], ['from', '/frəm/'], ['was', '/wəz/']];

  /* =================================================================
     INGLÉS 3 · Tiempo: periodo cerrado o abierto hasta ahora
     ================================================================= */
  const TIME_EXPR = [
    { e: 'yesterday', open: false }, { e: 'in 2023', open: false }, { e: 'last month', open: false }, { e: 'two days ago', open: false }, { e: 'when I was a student', open: false },
    { e: 'since 2025', open: true }, { e: 'for three years', open: true, note: 'Abierto si sigue siendo verdad hoy. "I worked there for three years" también existe: periodo terminado.' },
    { e: 'this week', open: true }, { e: 'ever', open: true }, { e: 'yet', open: true }, { e: 'so far', open: true }, { e: 'recently', open: true, note: 'Con "recently" el inglés de EE. UU. también acepta pasado simple.' }
  ];
  const tenseFor = e => { const t = TIME_EXPR.find(x => x.e === e); return t ? (t.open ? 'perfect' : 'past') : null; };

  /* =================================================================
     INGLÉS 4 · Bloques: make o do (enfoque léxico, Lewis 1993)
     ================================================================= */
  const COLLOC = [
    ['a decision', 'make'], ['a mistake', 'make'], ['progress', 'make'], ['money', 'make'], ['sense', 'make'], ['an effort', 'make'], ['a phone call', 'make'], ['a suggestion', 'make'],
    ['research', 'do'], ['business', 'do'], ['your best', 'do'], ['homework', 'do'], ['someone a favor', 'do'], ['damage', 'do'], ['the dishes', 'do'], ['your job', 'do']
  ];

  /* =================================================================
     INGLÉS 5 · Repaso espaciado. Modelo ilustrativo de olvido: R = exp(-t/S).
     Cada repaso pone R en 1 y multiplica la estabilidad S.
     ================================================================= */
  function retention(days, reviews, S0, gain) {
    S0 = S0 || 1.2; gain = gain || 2.2;
    const pts = []; let S = S0, last = 0; const rv = reviews.slice().sort((a, b) => a - b);
    for (let t = 0; t <= days; t += 0.25) {
      while (rv.length && rv[0] <= t) { last = rv.shift(); S *= gain; }
      pts.push([t, Math.exp(-(t - last) / S)]);
    }
    return pts;
  }

  return { rng, mean, runNames, NAME_PROGRAMS, VENTAS, mask, AGGS, groupBy, melt, pivot, WIDE, ANSCOMBE, stats, SIMPSON, simpson, ZONES, survival, DECLUTTER,
    ORDER_ITEMS, checkOrder, normSent, stressMap, RHYTHM, WEAK, FUNCTION_WORDS, TIME_EXPR, tenseFor, COLLOC, retention };
});

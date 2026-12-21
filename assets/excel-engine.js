/* Motor de fórmulas de Excel (subconjunto) para el laboratorio y los ejercicios. Sin DOM: se prueba en Node.
   Acepta nombres en inglés y en español (SUMIFS / SUMAR.SI.CONJUNTO) y separador , o ;  window.XLE */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.XLE = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /* ---------------- datos de práctica ---------------- */
  const VENTAS_H = ['Pedido', 'Región', 'Vendedor', 'Producto', 'Unidades', 'Importe'];
  const VENTAS = [
    [101, 'Norte', 'Ana', 'Laptop', 2, 36000], [102, 'Sur', 'Luis', 'Monitor', 5, 22500], [103, 'Centro', 'Sofía', 'Laptop', 1, 18000],
    [104, 'Norte', 'Ana', 'Mouse', 10, 3500], [105, 'Sur', 'Luis', 'Laptop', 3, 54000], [106, 'Centro', 'Marco', 'Monitor', 2, 9000],
    [107, 'Norte', 'Pedro', 'Monitor', 4, 18000], [108, 'Centro', 'Sofía', 'Mouse', 6, 2100], [109, 'Sur', 'Carla', 'Laptop', 1, 18000],
    [110, 'Norte', 'Pedro', 'Laptop', 2, 36000], [111, 'Centro', 'Marco', 'Mouse', 8, 2800], [112, 'Sur', 'Carla', 'Monitor', 3, 13500]
  ];
  // Catálogo a propósito sin ordenar: así se ve el problema de BUSCARV aproximado.
  const CAT_H = ['Producto', 'Categoría', 'Precio'];
  const CAT = [['Monitor', 'Periféricos', 4500], ['Laptop', 'Cómputo', 18000], ['Mouse', 'Accesorios', 350]];
  const METAS_H = ['Región', 'Meta'];
  const METAS = [['Norte', 80000], ['Sur', 100000], ['Centro', 40000]];

  /* ---------------- referencias ---------------- */
  const colNum = s => s.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
  const colName = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const addr = (c, r) => colName(c) + r;
  function parseRef(s) { const m = /^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(s.toUpperCase()); if (!m) return null; return { absC: !!m[1], c: colNum(m[2]), absR: !!m[3], r: +m[4] }; }
  function fmtRef(o) { return (o.absC ? '$' : '') + colName(o.c) + (o.absR ? '$' : '') + o.r; }

  function makeSheet() {
    const cells = {};
    const put = (c0, r0, head, rows) => { head.forEach((h, j) => { cells[addr(c0 + j, r0)] = h; }); rows.forEach((row, i) => row.forEach((v, j) => { cells[addr(c0 + j, r0 + 1 + i)] = v; })); };
    put(1, 1, VENTAS_H, VENTAS);     // A1:F13
    put(8, 1, CAT_H, CAT);           // H1:J4
    put(12, 1, METAS_H, METAS);      // L1:M4
    cells.O1 = 'Comisión'; cells.O2 = 0.05; // tasa de comisión en O2
    return { cells, get: a => (a in cells ? cells[a] : null) };
  }

  /* ---------------- nombres de funciones ---------------- */
  const ES = {
    SUM: 'SUMA', SUMIF: 'SUMAR.SI', SUMIFS: 'SUMAR.SI.CONJUNTO', COUNT: 'CONTAR', COUNTA: 'CONTARA', COUNTIF: 'CONTAR.SI', COUNTIFS: 'CONTAR.SI.CONJUNTO',
    AVERAGE: 'PROMEDIO', AVERAGEIFS: 'PROMEDIO.SI.CONJUNTO', MAX: 'MAX', MIN: 'MIN', ROUND: 'REDONDEAR', IF: 'SI', IFS: 'SI.CONJUNTO', AND: 'Y', OR: 'O', NOT: 'NO',
    IFERROR: 'SI.ERROR', IFNA: 'SI.ND', VLOOKUP: 'BUSCARV', XLOOKUP: 'BUSCARX', INDEX: 'INDICE', MATCH: 'COINCIDIR', TRUE: 'VERDADERO', FALSE: 'FALSO'
  };
  const FROM_ES = Object.fromEntries(Object.entries(ES).map(([k, v]) => [v, k]));
  FROM_ES['ÍNDICE'] = 'INDEX';
  const canon = name => { const u = name.toUpperCase(); return FROM_ES[u] || u; };
  function toLocale(formula, lang) { // traduce nombres de función de una fórmula escrita en inglés
    if (lang !== 'es') return formula;
    return formula.replace(/"[^"]*"|\b([A-Z][A-Z.]*)(?=\s*\()|\b(TRUE|FALSE)\b/g, (m, f, b) => m[0] === '"' ? m : (ES[f || b] || m));
  }

  /* ---------------- errores ---------------- */
  const err = e => ({ err: e });
  const isErr = v => v && typeof v === 'object' && 'err' in v;

  /* ---------------- tokenizador y parser ---------------- */
  function tokenize(src) {
    const t = []; let i = 0;
    const s = src.replace(/^\s*=/, '');
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"') { let j = i + 1, v = ''; while (j < s.length) { if (s[j] === '"') { if (s[j + 1] === '"') { v += '"'; j += 2; continue; } break; } v += s[j++]; } if (j >= s.length) throw new Error('Falta cerrar comillas'); t.push({ k: 'str', v }); i = j + 1; continue; }
      let m;
      if ((m = /^\d+(\.\d+)?%?/.exec(s.slice(i)))) { const pctg = m[0].endsWith('%'); t.push({ k: 'num', v: parseFloat(m[0]) / (pctg ? 100 : 1) }); i += m[0].length; continue; }
      if ((m = /^\$?[A-Za-z]{1,3}\$?\d+(:\$?[A-Za-z]{1,3}\$?\d+)?(?![\w.(])/.exec(s.slice(i)))) { t.push({ k: 'ref', v: m[0].toUpperCase() }); i += m[0].length; continue; }
      if ((m = /^[A-Za-zÁÉÍÓÚáéíóú_][A-Za-zÁÉÍÓÚáéíóú_.\d]*/.exec(s.slice(i)))) { t.push({ k: 'name', v: m[0] }); i += m[0].length; continue; }
      if ((m = /^(<>|<=|>=|[-+*/^&=<>(),;])/.exec(s.slice(i)))) { t.push({ k: 'op', v: m[0] === ';' ? ',' : m[0] }); i += m[0].length; continue; }
      throw new Error('Carácter no reconocido: ' + ch);
    }
    return t;
  }
  function parse(src) {
    const t = tokenize(src); let p = 0;
    const peek = () => t[p], eat = v => { const x = t[p]; if (!x || (v && x.v !== v)) throw new Error(v ? `Esperaba "${v}"` : 'Fórmula incompleta'); p++; return x; };
    const isOp = (...vs) => t[p] && t[p].k === 'op' && vs.indexOf(t[p].v) >= 0;
    function cmp() { let l = cat(); while (isOp('=', '<>', '<', '>', '<=', '>=')) { const o = eat().v; l = { k: 'bin', o, l, r: cat() }; } return l; }
    function cat() { let l = add(); while (isOp('&')) { eat(); l = { k: 'bin', o: '&', l, r: add() }; } return l; }
    function add() { let l = mul(); while (isOp('+', '-')) { const o = eat().v; l = { k: 'bin', o, l, r: mul() }; } return l; }
    function mul() { let l = pow(); while (isOp('*', '/')) { const o = eat().v; l = { k: 'bin', o, l, r: pow() }; } return l; }
    function pow() { let l = un(); while (isOp('^')) { eat(); l = { k: 'bin', o: '^', l, r: un() }; } return l; }
    function un() { if (isOp('-')) { eat(); return { k: 'neg', e: un() }; } if (isOp('+')) { eat(); return un(); } return prim(); }
    function prim() {
      const x = peek(); if (!x) throw new Error('Fórmula incompleta');
      if (x.k === 'num') { p++; return { k: 'lit', v: x.v }; }
      if (x.k === 'str') { p++; return { k: 'lit', v: x.v }; }
      if (x.k === 'ref') { p++; return { k: 'ref', v: x.v }; }
      if (x.k === 'name') {
        p++; const n = canon(x.v);
        if (isOp('(')) { eat('('); const args = []; if (!isOp(')')) { do { if (isOp(',') || isOp(')')) args.push({ k: 'lit', v: null }); else args.push(cmp()); } while (isOp(',') && eat()); } eat(')'); return { k: 'fn', n, args, raw: x.v }; }
        if (n === 'TRUE' || n === 'FALSE') return { k: 'lit', v: n === 'TRUE' };
        return { k: 'badname', v: x.v };
      }
      if (x.v === '(') { eat('('); const e = cmp(); eat(')'); return e; }
      throw new Error('No esperaba "' + x.v + '"');
    }
    const ast = cmp(); if (p < t.length) throw new Error('Sobra "' + t[p].v + '"');
    return ast;
  }

  /* ---------------- evaluación ---------------- */
  function rangeOf(sheet, ref) {
    const [a, b] = ref.split(':'), A = parseRef(a), B = parseRef(b || a);
    const r0 = Math.min(A.r, B.r), r1 = Math.max(A.r, B.r), c0 = Math.min(A.c, B.c), c1 = Math.max(A.c, B.c), vals = [];
    for (let r = r0; r <= r1; r++) { const row = []; for (let c = c0; c <= c1; c++) row.push(sheet.get(addr(c, r))); vals.push(row); }
    return { range: true, r0, r1, c0, c1, vals, h: r1 - r0 + 1, w: c1 - c0 + 1 };
  }
  const flat = v => v && v.range ? v.vals.reduce((a, r) => a.concat(r), []) : [v];
  const scalar = v => v && v.range ? (v.h === 1 && v.w === 1 ? v.vals[0][0] : err('#VALUE!')) : v;
  const num = v => { v = scalar(v); if (isErr(v)) return v; if (v === null || v === '') return 0; if (typeof v === 'boolean') return v ? 1 : 0; if (typeof v === 'number') return v; const n = Number(v); return isNaN(n) ? err('#VALUE!') : n; };
  const txt = v => { v = scalar(v); if (v === null) return ''; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; return String(v); };
  const bool = v => { v = scalar(v); if (isErr(v)) return v; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v === null) return false; return err('#VALUE!'); };

  function compare(a, b) { // orden de Excel: números < texto < booleanos; texto sin mayúsculas
    const rank = v => typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : typeof v === 'boolean' ? 2 : 0;
    if (a === null) a = typeof b === 'string' ? '' : 0; if (b === null) b = typeof a === 'string' ? '' : 0;
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (typeof a === 'string') { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const wild = p => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/~\*/g, '\u0001').replace(/~\?/g, '\u0002').replace(/\*/g, '.*').replace(/\?/g, '.').replace(/\u0001/g, '\\*').replace(/\u0002/g, '\\?') + '$', 'i');
  function crit(value, c) { // criterio estilo SUMIF: 32, ">32", "Norte", "<>Sur", "L*"
    let op = '=', operand = c;
    if (typeof c === 'string') { const m = /^(<>|<=|>=|=|<|>)?(.*)$/.exec(c); op = m[1] || '='; operand = m[2]; }
    const nOp = typeof operand === 'number' ? operand : (operand !== '' && !isNaN(Number(operand)) ? Number(operand) : null);
    if (nOp !== null) {
      const v = typeof value === 'number' ? value : (typeof value === 'string' && value !== '' && !isNaN(Number(value)) ? Number(value) : null);
      if (v === null) return op === '<>';
      return { '=': v === nOp, '<>': v !== nOp, '<': v < nOp, '>': v > nOp, '<=': v <= nOp, '>=': v >= nOp }[op];
    }
    const sv = value === null ? '' : String(value);
    if (op === '=' || op === '<>') { const hit = /[*?]/.test(operand) ? wild(operand).test(sv) : sv.toLowerCase() === String(operand).toLowerCase(); return op === '=' ? hit : !hit; }
    if (typeof value !== 'string') return false;
    const k = compare(sv, String(operand));
    return { '<': k < 0, '>': k > 0, '<=': k <= 0, '>=': k >= 0 }[op];
  }

  /* trazas reutilizables por el laboratorio */
  function condMask(rangeVals, pairs) { // pairs: [[rangeFlat, criterio], ...]
    return rangeVals.map((_, i) => pairs.map(([rg, c]) => crit(rg[i], c)));
  }
  function vlookupTrace(key, table, col, approx) {
    const first = table.map(r => r[0]), steps = [];
    if (!approx) { for (let i = 0; i < first.length; i++) { steps.push(i); if (compare(first[i], key) === 0 && typeof first[i] === typeof key) return { steps, row: i, value: col <= table[0].length ? table[i][col - 1] : err('#REF!') }; } return { steps, row: -1, value: err('#N/A') }; }
    let lo = 0, hi = first.length - 1, best = -1; // búsqueda binaria: supone la primera columna ordenada
    while (lo <= hi) { const mid = (lo + hi) >> 1; steps.push(mid); if (compare(first[mid], key) <= 0) { best = mid; lo = mid + 1; } else hi = mid - 1; }
    if (best < 0) return { steps, row: -1, value: err('#N/A') };
    return { steps, row: best, value: col <= table[0].length ? table[best][col - 1] : err('#REF!') };
  }
  function xlookupTrace(key, look, ret, notFound) {
    const steps = [];
    for (let i = 0; i < look.length; i++) { steps.push(i); if (compare(look[i], key) === 0 && typeof look[i] === typeof key) return { steps, row: i, value: ret[i] }; }
    return { steps, row: -1, value: notFound === undefined ? err('#N/A') : notFound };
  }

  function evalAst(node, sheet, trace) {
    const ev = n => evalAst(n, sheet, trace);
    switch (node.k) {
      case 'lit': return node.v;
      case 'badname': return err('#NAME?');
      case 'ref': return node.v.indexOf(':') >= 0 ? rangeOf(sheet, node.v) : sheet.get(node.v.replace(/\$/g, ''));
      case 'neg': { const v = num(ev(node.e)); return isErr(v) ? v : -v; }
      case 'bin': {
        const a = scalar(ev(node.l)), b = scalar(ev(node.r));
        if (isErr(a)) return a; if (isErr(b)) return b;
        if (node.o === '&') return txt(a) + txt(b);
        if (['=', '<>', '<', '>', '<=', '>='].indexOf(node.o) >= 0) { const k = compare(a, b); return { '=': k === 0, '<>': k !== 0, '<': k < 0, '>': k > 0, '<=': k <= 0, '>=': k >= 0 }[node.o]; }
        const x = num(a), y = num(b); if (isErr(x)) return x; if (isErr(y)) return y;
        if (node.o === '/') return y === 0 ? err('#DIV/0!') : x / y;
        return { '+': x + y, '-': x - y, '*': x * y, '^': Math.pow(x, y) }[node.o];
      }
      case 'fn': return callFn(node, sheet, trace);
    }
  }
  const need = (node, n, m) => { if (node.args.length < n || node.args.length > (m === undefined ? n : m)) throw new Error(`${node.raw} lleva ${n === m || m === undefined ? n : n + ' a ' + m} argumentos`); };
  function callFn(node, sheet, trace) {
    const ev = n => evalAst(n, sheet, trace), A = node.args;
    const nums = list => { let out = []; for (const a of list) { const v = ev(a); if (v && v.range) out = out.concat(flat(v).filter(x => typeof x === 'number')); else { const n = num(v); if (isErr(n)) return n; out.push(n); } } return out; };
    const sizes = (...rs) => rs.every(r => r && r.range && r.h === rs[0].h && r.w === rs[0].w);
    switch (node.n) {
      case 'SUM': { const v = nums(A); return isErr(v) ? v : v.reduce((s, x) => s + x, 0); }
      case 'AVERAGE': { const v = nums(A); return isErr(v) ? v : v.length ? v.reduce((s, x) => s + x, 0) / v.length : err('#DIV/0!'); }
      case 'MAX': { const v = nums(A); return isErr(v) ? v : v.length ? Math.max(...v) : 0; }
      case 'MIN': { const v = nums(A); return isErr(v) ? v : v.length ? Math.min(...v) : 0; }
      case 'COUNT': return A.reduce((s, a) => s + flat(ev(a)).filter(x => typeof x === 'number').length, 0);
      case 'COUNTA': return A.reduce((s, a) => s + flat(ev(a)).filter(x => x !== null && x !== '').length, 0);
      case 'ROUND': { need(node, 2); const x = num(ev(A[0])), d = num(ev(A[1])); if (isErr(x)) return x; const f = Math.pow(10, d); return Math.round(x * f) / f; }
      case 'SUMIF': case 'SUMIFS': case 'COUNTIF': case 'COUNTIFS': case 'AVERAGEIFS': {
        const isSum = node.n === 'SUMIF' || node.n === 'SUMIFS', isAvg = node.n === 'AVERAGEIFS', isCount = node.n.startsWith('COUNT');
        let sumR, pairs;
        if (node.n === 'SUMIF') { need(node, 2, 3); const r = ev(A[0]); sumR = A[2] ? ev(A[2]) : r; pairs = [[r, scalar(ev(A[1]))]]; }
        else if (node.n === 'COUNTIF') { need(node, 2); pairs = [[ev(A[0]), scalar(ev(A[1]))]]; sumR = pairs[0][0]; }
        else if (isCount) { if (A.length % 2) throw new Error(`${node.raw} lleva pares de rango y criterio`); pairs = []; for (let i = 0; i < A.length; i += 2) pairs.push([ev(A[i]), scalar(ev(A[i + 1]))]); sumR = pairs[0][0]; }
        else { if (A.length < 3 || A.length % 2 === 0) throw new Error(`${node.raw}: primero el rango a sumar y luego pares de rango y criterio`); sumR = ev(A[0]); pairs = []; for (let i = 1; i < A.length; i += 2) pairs.push([ev(A[i]), scalar(ev(A[i + 1]))]); }
        if (!sizes(sumR, ...pairs.map(p => p[0]))) return err('#VALUE!');
        const sv = flat(sumR), mask = condMask(sv, pairs.map(([r, c]) => [flat(r), c])).map(ch => ch.every(Boolean));
        if (trace) trace.push({ fn: node.n, sum: sumR, pairs: pairs.map(([r, c]) => ({ range: r, crit: c })), mask });
        const picked = sv.filter((_, i) => mask[i]);
        if (isCount) return picked.length;
        const ns = picked.filter(x => typeof x === 'number');
        if (isAvg) return ns.length ? ns.reduce((s, x) => s + x, 0) / ns.length : err('#DIV/0!');
        return ns.reduce((s, x) => s + x, 0);
      }
      case 'IF': { need(node, 2, 3); const c = bool(ev(A[0])); if (isErr(c)) return c; return c ? ev(A[1]) : (A[2] ? ev(A[2]) : false); }
      case 'IFS': { if (A.length % 2) throw new Error(`${node.raw} lleva pares de condición y valor`); for (let i = 0; i < A.length; i += 2) { const c = bool(ev(A[i])); if (isErr(c)) return c; if (c) { if (trace) trace.push({ fn: 'IFS', hit: i / 2 }); return ev(A[i + 1]); } } if (trace) trace.push({ fn: 'IFS', hit: -1 }); return err('#N/A'); }
      case 'AND': case 'OR': { let any = false, all = true; for (const a of A) for (const v of flat(ev(a))) { const b = bool(v); if (isErr(b)) return b; any = any || b; all = all && b; } return node.n === 'AND' ? all : any; }
      case 'NOT': { need(node, 1); const b = bool(ev(A[0])); return isErr(b) ? b : !b; }
      case 'IFERROR': { need(node, 2); const v = ev(A[0]); return isErr(scalar(v)) ? ev(A[1]) : v; }
      case 'IFNA': { need(node, 2); const v = ev(A[0]); const s = scalar(v); return isErr(s) && s.err === '#N/A' ? ev(A[1]) : v; }
      case 'VLOOKUP': {
        need(node, 3, 4); const key = scalar(ev(A[0])), tb = ev(A[1]), col = num(ev(A[2]));
        const approx = A[3] && !(A[3].k === 'lit' && A[3].v === null) ? bool(ev(A[3])) : true;
        if (!tb || !tb.range) return err('#VALUE!'); if (col < 1) return err('#VALUE!');
        const r = vlookupTrace(key, tb.vals, col, approx);
        if (trace) trace.push({ fn: 'VLOOKUP', table: tb, col, approx, steps: r.steps, row: r.row });
        return r.value;
      }
      case 'XLOOKUP': {
        need(node, 3, 6); const key = scalar(ev(A[0])), lk = ev(A[1]), rt = ev(A[2]);
        if (!sizes(lk, rt)) return err('#VALUE!');
        const nf = A[3] && !(A[3].k === 'lit' && A[3].v === null) ? ev(A[3]) : undefined;
        const r = xlookupTrace(key, flat(lk), flat(rt), nf);
        if (trace) trace.push({ fn: 'XLOOKUP', look: lk, ret: rt, steps: r.steps, row: r.row });
        return r.value;
      }
      case 'MATCH': {
        need(node, 2, 3); const key = scalar(ev(A[0])), lk = flat(ev(A[1])), mt = A[2] ? num(ev(A[2])) : 1;
        if (mt === 0) { const r = xlookupTrace(key, lk, lk); return r.row < 0 ? err('#N/A') : r.row + 1; }
        const r = vlookupTrace(key, lk.map(v => [v]), 1, true); return r.row < 0 ? err('#N/A') : r.row + 1;
      }
      case 'INDEX': { need(node, 2, 3); const rg = ev(A[0]); const r = num(ev(A[1])), c = A[2] ? num(ev(A[2])) : 1; if (!rg || !rg.range) return err('#VALUE!'); if (isErr(r)) return r; if (r < 1 || r > rg.h || c < 1 || c > rg.w) return err('#REF!'); return rg.vals[r - 1][c - 1]; }
      default: return err('#NAME?');
    }
  }

  function evaluate(formula, sheet, opts) {
    sheet = sheet || makeSheet();
    const trace = opts && opts.trace ? [] : null;
    try { const v = evalAst(parse(formula), sheet, trace); const s = v && v.range ? (v.h === 1 && v.w === 1 ? v.vals[0][0] : err('#VALUE!')) : v; return { value: s, trace }; }
    catch (e) { return { value: null, error: e.message, trace }; }
  }
  const show = v => v === null || v === undefined ? '' : isErr(v) ? v.err : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? (Math.round(v * 1e6) / 1e6).toLocaleString('es-MX') : String(v);
  const same = (a, b) => isErr(a) || isErr(b) ? (isErr(a) && isErr(b) && a.err === b.err) : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : String(a).toLowerCase() === String(b).toLowerCase();
  const usesFunctionOrRef = f => { try { const ast = parse(f); let ok = false; (function walk(n) { if (!n) return; if (n.k === 'fn' || n.k === 'ref') ok = true; if (n.args) n.args.forEach(walk); if (n.l) walk(n.l); if (n.r) walk(n.r); if (n.e) walk(n.e); })(ast); return ok; } catch (e) { return false; } };

  /* ---------------- copiar una fórmula: referencias relativas y absolutas ---------------- */
  function shiftFormula(f, dr, dc) {
    return f.replace(/"[^"]*"|(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\w(])/g, (m, a, c, b, r) => {
      if (m[0] === '"') return m;
      const nc = a ? colNum(c) : colNum(c) + dc, nr = b ? +r : +r + dr;
      if (nc < 1 || nr < 1) return '#REF!';
      return (a || '') + colName(nc) + (b || '') + nr;
    });
  }
  const REFSTYLES = [['rel', 'A1'], ['col', '$A1'], ['row', 'A$1'], ['abs', '$A$1']];
  function styleRef(ref, style) { const o = parseRef(ref.replace(/\$/g, '')); o.absC = style === 'col' || style === 'abs'; o.absR = style === 'row' || style === 'abs'; return fmtRef(o); }

  /* ---------------- tabla dinámica ---------------- */
  const FIELDS = VENTAS_H.slice(1);
  const records = () => VENTAS.map(r => Object.fromEntries(VENTAS_H.map((h, j) => [h, r[j]])));
  const PAGG = { sum: ['Suma', 'SUMIFS', 'SUM'], count: ['Cuenta', 'COUNTIFS', 'COUNT'], avg: ['Promedio', 'AVERAGEIFS', 'AVG'] };
  function pivotFull(rowF, colF, valF, agg) {
    const recs = records(), keys = f => f ? [...new Set(recs.map(r => r[f]))].sort((a, b) => compare(a, b)) : [null];
    const R = keys(rowF), C = keys(colF);
    const calc = sel => ({ n: sel.length, v: agg === 'count' ? sel.length : !sel.length ? null : agg === 'avg' ? sel.reduce((s, r) => s + r[valF], 0) / sel.length : sel.reduce((s, r) => s + r[valF], 0), rows: sel.map(r => r.Pedido) });
    const pick = (rk, ck) => recs.filter(r => (rk === undefined || !rowF || r[rowF] === rk) && (ck === undefined || !colF || r[colF] === ck));
    return { R, C, cells: R.map(rk => C.map(ck => calc(pick(rk, ck)))), rowTot: R.map(rk => calc(pick(rk, undefined))), colTot: C.map(ck => calc(pick(undefined, ck))), total: calc(recs) };
  }
  const COLOF = { 'Pedido': 'A', 'Región': 'B', 'Vendedor': 'C', 'Producto': 'D', 'Unidades': 'E', 'Importe': 'F' };
  function pivotFormula(rowF, rk, colF, ck, valF, agg) {
    const rng = f => `${COLOF[f]}2:${COLOF[f]}13`, q = v => typeof v === 'number' ? v : `"${v}"`;
    const pairs = []; if (rowF && rk !== undefined) pairs.push(`${rng(rowF)},${q(rk)}`); if (colF && ck !== undefined) pairs.push(`${rng(colF)},${q(ck)}`);
    const fn = PAGG[agg][1];
    if (agg === 'count') return pairs.length ? `=COUNTIFS(${pairs.join(',')})` : `=COUNTA(${rng(valF)})`;
    if (!pairs.length) return agg === 'sum' ? `=SUM(${rng(valF)})` : `=AVERAGE(${rng(valF)})`;
    return `=${fn}(${rng(valF)},${pairs.join(',')})`;
  }
  function pivotSQL(rowF, colF, valF, agg) {
    const id = f => ({ 'Región': 'region', 'Vendedor': 'vendedor', 'Producto': 'producto', 'Unidades': 'unidades', 'Importe': 'importe' }[f]);
    const g = [rowF, colF].filter(Boolean).map(id), a = agg === 'count' ? 'COUNT(*)' : `${PAGG[agg][2]}(${id(valF)})`;
    return `SELECT ${g.concat([a]).join(', ')}\nFROM ventas${g.length ? '\nGROUP BY ' + g.join(', ') : ''};`;
  }

  return { VENTAS_H, VENTAS, CAT_H, CAT, METAS_H, METAS, makeSheet, colName, colNum, parseRef, fmtRef, parse, tokenize, evaluate, show, same, isErr, crit, compare,
    vlookupTrace, xlookupTrace, shiftFormula, styleRef, REFSTYLES, toLocale, ES, canon, FIELDS, records, pivot: pivotFull, pivotFormula, pivotSQL, PAGG, COLOF, usesFunctionOrRef };
});

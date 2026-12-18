/* Laboratorio visual de SQL: esquema, JOINs, filtro en ON o WHERE, agregar antes de unir y orden de ejecución.
   Usa el motor puro de lab-engine.js y las utilidades globales de la app (esc, hl, tableHTML, DB). */
(function () {
  'use strict';
  const E = window.LABE;
  const q = (r, s) => r.querySelector(s), qa = (r, s) => Array.from(r.querySelectorAll(s));
  const money = n => n == null ? 'NULL' : '$' + Number(n).toLocaleString('es-MX');
  const code = sql => '<pre class="code lb-code">' + hl(sql, 'sql') + '</pre>';
  const nul = v => v == null ? '<i class="lb-null">NULL</i>' : esc(v);
  let uid = 0;

  /* ---------- piezas visuales comunes ---------- */
  const COLOR = { Ventas: '#2b2350', Clientes: '#0b9bd0', Subentidades: '#6b5f8f', Productos: '#d4409b', Ejecutivos: '#8a4bbf', Presupuesto: '#178a5a' };

  function vennSVG(type, a, b, opts) {
    opts = opts || {};
    const id = 'vn' + (++uid), on = E.vennRegions[type];
    return `<svg class="lb-venn${opts.small ? ' sm' : ''}" viewBox="0 0 200 136" role="img" aria-label="Diagrama de Venn de ${type}" data-venn>
      <defs>
        <mask id="${id}nb" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="120"><rect width="200" height="120" fill="#fff"/><circle cx="122" cy="60" r="46" fill="#000"/></mask>
        <mask id="${id}na" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="120"><rect width="200" height="120" fill="#fff"/><circle cx="78" cy="60" r="46" fill="#000"/></mask>
        <clipPath id="${id}ca"><circle cx="78" cy="60" r="46"/></clipPath>
      </defs>
      <circle class="vr a" data-on="${on[0]}" cx="78" cy="60" r="46" mask="url(#${id}nb)"/>
      <circle class="vr b" data-on="${on[2]}" cx="122" cy="60" r="46" mask="url(#${id}na)"/>
      <circle class="vr ab" data-on="${on[1]}" cx="122" cy="60" r="46" clip-path="url(#${id}ca)"/>
      <circle class="vo" cx="78" cy="60" r="46"/><circle class="vo" cx="122" cy="60" r="46"/>
      ${opts.small ? '' : `<text class="vt" x="70" y="130" text-anchor="middle">${esc(a || '')}</text><text class="vt" x="130" y="130" text-anchor="middle">${esc(b || '')}</text>`}
    </svg>`;
  }
  function setVenn(svg, type) { const on = E.vennRegions[type]; qa(svg, '.vr').forEach(c => { c.dataset.on = c.classList.contains('a') ? on[0] : c.classList.contains('b') ? on[2] : on[1]; }); }

  function seg(items, cur, name) { // control segmentado accesible
    return `<div class="lb-seg" role="group" aria-label="${name}" style="--n:${items.length}">${items.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
  }
  function miniTable(name, cols, rows, o) {
    o = o || {};
    return `<div class="lb-mt${o.cls ? ' ' + o.cls : ''}" ${o.attrs || ''}><div class="lb-mth" style="--tc:${COLOR[name] || '#555'}">${esc(name)}</div>
      <div class="lb-mtr h">${cols.map(c => `<span>${esc(c)}</span>`).join('')}</div>
      ${rows.map((r, i) => `<div class="lb-mtr ${o.rowCls ? o.rowCls(r, i) : ''}" data-i="${i}" ${o.rowAttr ? o.rowAttr(r, i) : ''}>${r.map((v, j) => `<span class="${typeof v === 'number' ? 'n' : ''}">${o.fmt ? o.fmt(v, j, r) : nul(v)}</span>`).join('')}${o.extra ? o.extra(r, i) : ''}</div>`).join('')}
    </div>`;
  }
  const callout = (tone, head, text) => `<div class="lb-call ${tone}"><b>${head}</b><p>${text}</p></div>`;
  const kick = t => `<span class="lb-kick">${t}</span>`;

  // Ejecuta SQL real sobre una base temporal (si el motor ya cargó).
  function realRun(setup, query, into) {
    if (typeof DB === 'undefined' || !DB) { into.innerHTML = '<p class="note">El motor SQL todavía no está listo.</p>'; return; }
    try {
      const d = new DB.constructor();
      d.run(setup);
      const r = d.exec(query.replace(/;\s*$/, ''));
      into.innerHTML = tableHTML(r.length ? r[r.length - 1] : { columns: [], values: [] }, 'Resultado real de SQLite', 20);
      d.close();
    } catch (err) { into.innerHTML = '<div class="fb no"><p class="mono" style="font-size:13px">' + esc(err.message) + '</p></div>'; }
  }
  const sqlInsert = (name, cols, rows) => 'CREATE TABLE ' + name + ' (' + cols.join(', ') + ');' + rows.map(r => 'INSERT INTO ' + name + ' VALUES (' + r.map(v => v === null ? 'NULL' : typeof v === 'number' ? v : "'" + String(v).replace(/'/g, "''") + "'").join(',') + ');').join('');

  /* =====================================================================
     1. ESQUEMA INTERACTIVO
     ===================================================================== */
  const LAYOUT = {
    wide: { W: 820, H: 440, row: 22, head: 32, fs: 13, t: { Subentidades: [16, 16, 190], Clientes: [16, 232, 190], Ventas: [315, 112, 200], Productos: [614, 16, 190], Ejecutivos: [614, 172, 190], Presupuesto: [614, 296, 190] } },
    compact: { W: 344, H: 548, row: 20, head: 30, fs: 11.5, t: { Subentidades: [0, 0, 160], Productos: [184, 0, 160], Clientes: [0, 150, 160], Ventas: [184, 170, 160], Presupuesto: [0, 420, 160], Ejecutivos: [184, 420, 160] } }
  };
  function rect(L, name) { const [x, y, w] = L.t[name], n = E.TABLES[name].cols.length; return { x, y, w, h: L.head + n * L.row + 8 }; }
  function anchors(a, b) { // elige lados enfrentados
    const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 }, dx = cb.x - ca.x, dy = cb.y - ca.y;
    if (Math.abs(dx) > a.w * 0.55 + b.w * 0.05 && Math.abs(dx) >= Math.abs(dy) * 0.6) {
      const p = { x: dx > 0 ? a.x + a.w : a.x, y: ca.y }, r = { x: dx > 0 ? b.x : b.x + b.w, y: cb.y };
      return { p, r, hor: true };
    }
    return { p: { x: ca.x, y: dy > 0 ? a.y + a.h : a.y }, r: { x: cb.x, y: dy > 0 ? b.y : b.y + b.h }, hor: false };
  }
  function curve(an) {
    const { p, r, hor } = an, k = hor ? Math.abs(r.x - p.x) * 0.5 : Math.abs(r.y - p.y) * 0.5, sx = hor ? Math.sign(r.x - p.x) : 0, sy = hor ? 0 : Math.sign(r.y - p.y);
    const c1 = { x: p.x + sx * k, y: p.y + sy * k }, c2 = { x: r.x - sx * k, y: r.y - sy * k };
    const mid = { x: (p.x + 3 * c1.x + 3 * c2.x + r.x) / 8, y: (p.y + 3 * c1.y + 3 * c2.y + r.y) / 8 };
    return { d: `M${p.x},${p.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${r.x},${r.y}`, mid };
  }

  function secSchema(root) {
    const names = Object.keys(E.TABLES);
    const st = { sel: { kind: 'table', id: 'Ventas' }, from: '', to: '', mode: null };
    root.innerHTML = `${kick('SQL · EL ESQUEMA')}<h2>Todo gira alrededor de Ventas</h2>
      <p class="lb-lead">Toca una tabla para ver qué guarda y qué trampa esconde. Toca una línea para ver cómo se une. O elige dos tablas y te muestro el camino.</p>
      <div class="lb-path"><label>Unir <select id="lbFrom" aria-label="Tabla de origen">${names.map(n => `<option>${n}</option>`).join('')}</select></label><label>con <select id="lbTo" aria-label="Tabla de destino"><option value="">elige una tabla</option>${names.map(n => `<option>${n}</option>`).join('')}</select></label><button type="button" class="lb-ghost" id="lbClr" hidden>Quitar camino</button></div>
      <div class="lb-erd"><div class="lb-erdsvg" id="lbSvg"></div><div class="lb-erdinfo" id="lbInfo" aria-live="polite"></div></div>`;
    const svgBox = q(root, '#lbSvg'), info = q(root, '#lbInfo'), selFrom = q(root, '#lbFrom'), selTo = q(root, '#lbTo'), clr = q(root, '#lbClr');
    selFrom.value = 'Ventas';
    let layout = null, path = null;

    const relSel = r => st.sel.kind === 'rel' && st.sel.id === r.id;
    function active() { // tablas y relaciones resaltadas
      if (path) return { t: new Set(path.tables), r: new Set(path.rels.map(r => r.id)) };
      if (st.sel.kind === 'table') { const rs = E.RELS.filter(r => r.from === st.sel.id || r.to === st.sel.id); return { t: new Set([st.sel.id].concat(rs.flatMap(r => [r.from, r.to]))), r: new Set(rs.map(r => r.id)) }; }
      const r = E.RELS.find(x => x.id === st.sel.id); return { t: new Set([r.from, r.to]), r: new Set([r.id]) };
    }
    function drawSvg() {
      const L = layout, act = active();
      const rels = E.RELS.map(r => { const an = anchors(rect(L, r.from), rect(L, r.to)), c = curve(an); return { r, an, c }; });
      svgBox.innerHTML = `<svg viewBox="0 0 ${L.W} ${L.H}" role="group" aria-label="Diagrama del esquema" class="lb-erdsv ${L === LAYOUT.compact ? 'cmp' : ''}">
        <defs><marker id="lbArr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" class="lb-arr"/></marker></defs>
        ${rels.map(({ r, an, c }) => `<g class="lb-rel${act.r.has(r.id) ? ' on' : ' dim'}${relSel(r) ? ' sel' : ''}" data-rel="${r.id}" tabindex="0" role="button" aria-label="Relación ${r.from} con ${r.to} por ${r.label}">
          <path class="hit" d="${c.d}"/><path class="ln${r.dashed ? ' dash' : ''}" d="${c.d}" marker-end="url(#lbArr)"/>
          <text class="card" x="${an.p.x + (an.hor ? (an.r.x > an.p.x ? 9 : -9) : 9)}" y="${an.p.y + (an.hor ? -7 : (an.r.y > an.p.y ? 15 : -7))}" text-anchor="${an.hor && an.r.x < an.p.x ? 'end' : 'start'}">N</text>
          <text class="card" x="${an.r.x + (an.hor ? (an.r.x > an.p.x ? -9 : 9) : 9)}" y="${an.r.y + (an.hor ? -7 : (an.r.y > an.p.y ? -7 : 15))}" text-anchor="${an.hor && an.r.x > an.p.x ? 'end' : 'start'}">1</text>
          ${(L === LAYOUT.wide || (act.r.has(r.id) && !an.hor)) ? `<g class="pill" transform="translate(${c.mid.x},${c.mid.y})"><rect x="${-(r.label.length * 3.6 + 10)}" y="-11" width="${r.label.length * 7.2 + 20}" height="22" rx="11"/><text text-anchor="middle" y="4">${esc(r.label)}</text></g>` : ''}</g>`).join('')}
        ${names.map(n => { const t = E.TABLES[n], b = rect(L, n), on = act.t.has(n); return `<g class="lb-tb${on ? ' on' : ' dim'}${st.sel.kind === 'table' && st.sel.id === n && !path ? ' sel' : ''}" data-tb="${n}" tabindex="0" role="button" aria-label="Tabla ${n}" transform="translate(${b.x},${b.y})">
          <rect class="body" width="${b.w}" height="${b.h}" rx="14"/><path class="head" d="M0,14 a14,14 0 0 1 14,-14 h${b.w - 28} a14,14 0 0 1 14,14 v${L.head - 14} h-${b.w} z" style="fill:${t.color}"/>
          <text class="th" x="${b.w / 2}" y="${L.head / 2 + 5}" text-anchor="middle">${n}</text>
          ${t.cols.map((c, i) => `<text class="tc${c[1] === 'PK' ? ' pk' : ''}" x="12" y="${L.head + 16 + i * L.row}" style="font-size:${L.fs}px">${esc(c[0])}</text>${c[1] ? `<text class="tag ${c[1]}" x="${b.w - 12}" y="${L.head + 15 + i * L.row}" text-anchor="end">${c[1]}</text>` : ''}`).join('')}</g>`; }).join('')}
      </svg>`;
    }
    function drawInfo() {
      if (path) {
        const sql = E.pathSQL(path), grain = path.tables.includes('Presupuesto') && path.tables.includes('Ventas');
        info.innerHTML = `<h3>${path.tables.length > 1 ? 'Camino: ' + path.tables.join(' → ') : 'Elige otra tabla de destino'}</h3>
          <p class="lb-p">${path.tables.length > 1 ? `Para llegar de <b>${path.tables[0]}</b> a <b>${path.tables[path.tables.length - 1]}</b> se une paso por paso${path.tables.length > 2 ? ', pasando por <b>' + path.tables.slice(1, -1).join(', ') + '</b>' : ''}. Cada salto es una relación de muchos a uno.` : ''}</p>${code(sql)}
          ${grain ? callout('warn', 'La trampa: grano distinto', 'Ventas tiene una fila por línea; Presupuesto, una por ejecutivo y mes. Si las unes así, el presupuesto se repite en cada línea. Agrega cada lado por mes y ejecutivo y después únelos.') : callout('info', 'Por qué LEFT JOIN', 'Parto de la tabla principal y uso LEFT JOIN: una fila sin pareja en el catálogo no debe desaparecer del total sin avisar.')}`;
        return;
      }
      if (st.sel.kind === 'table') {
        const n = st.sel.id, t = E.TABLES[n], rels = E.RELS.filter(r => r.from === n || r.to === n);
        info.innerHTML = `<div class="lb-chips"><span class="lb-chip" style="--tc:${t.color}">${t.role}</span><span class="lb-chip ghost">${t.grain}</span></div>
          <h3>${n}</h3><p class="lb-p">${t.about}</p>
          ${miniTable(n, t.cols.map(c => c[0]), t.rows, { fmt: v => v == null ? '<i class="lb-null">NULL</i>' : esc(v), cls: 'sample' })}
          ${callout('warn', 'La trampa', t.trap)}
          <div class="lb-rels"><b>Se une con</b>${rels.map(r => `<button type="button" class="lb-ghost" data-rel="${r.id}">${r.from === n ? r.to : r.from} <small>${r.label}</small></button>`).join('')}</div>`;
        return;
      }
      const r = E.RELS.find(x => x.id === st.sel.id), parent = r.to, child = r.from;
      const sql = `SELECT *\nFROM ${child} ${E.ALIAS[child]}\nLEFT JOIN ${parent} ${E.ALIAS[parent]}\n  ON ${r.on};`;
      info.innerHTML = `<div class="lb-chips"><span class="lb-chip" style="--tc:${E.TABLES[child].color}">${child}</span><span class="lb-chip ghost">muchas a una</span><span class="lb-chip" style="--tc:${E.TABLES[parent].color}">${parent}</span></div>
        <h3>${child} → ${parent}</h3><p class="lb-p">${r.note} Se unen por <b>${r.label}</b>.</p>${code(sql)}
        ${callout('info', 'Qué mirar al unir', `Cada fila de <b>${child}</b> debería encontrar una sola fila en <b>${parent}</b>. Si encuentra varias, el resultado se multiplica; si no encuentra ninguna, con LEFT JOIN llega con NULL.`)}`;
    }
    function layoutFor() { return svgBox.clientWidth >= 620 || (svgBox.clientWidth === 0 && window.innerWidth >= 900) ? LAYOUT.wide : LAYOUT.compact; }
    function redraw() { const next = layoutFor(); if (!layout || next !== layout || !q(svgBox, 'svg')) layout = next; drawSvg(); drawInfo(); clr.hidden = !path; }
    function applyPath() {
      if (selFrom.value && selTo.value && selFrom.value !== selTo.value) path = E.schemaPath(selFrom.value, selTo.value); else path = null;
      redraw();
    }
    root.addEventListener('click', ev => {
      const tb = ev.target.closest('[data-tb]'), rl = ev.target.closest('[data-rel]');
      if (tb && root.contains(tb)) { path = null; selTo.value = ''; st.sel = { kind: 'table', id: tb.dataset.tb }; redraw(); }
      else if (rl && root.contains(rl)) { path = null; selTo.value = ''; st.sel = { kind: 'rel', id: rl.dataset.rel }; redraw(); }
    });
    root.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-tb],[data-rel]')) { ev.preventDefault(); ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
    selFrom.addEventListener('change', applyPath); selTo.addEventListener('change', applyPath);
    clr.addEventListener('click', () => { selTo.value = ''; path = null; redraw(); });
    redraw();
    if (typeof ResizeObserver !== 'undefined') { let w0 = svgBox.clientWidth; const ro = new ResizeObserver(() => { if (!root.isConnected) return ro.disconnect(); const w = svgBox.clientWidth; if ((w >= 620) !== (w0 >= 620)) { w0 = w; layout = null; redraw(); } else w0 = w; }); ro.observe(svgBox); }
  }

  /* =====================================================================
     2. EXPLORADOR DE JOINS
     ===================================================================== */
  const JDESC = {
    inner: ['INNER JOIN', 'Solo lo que existe en los dos lados.', 'Una fila sin pareja desaparece sin aviso. Si falta un cliente en el catálogo, sus ventas salen del total.'],
    left: ['LEFT JOIN', 'La tabla de la izquierda manda: conserva todas sus filas.', 'Si la tabla derecha repite la llave, la izquierda se multiplica.'],
    right: ['RIGHT JOIN', 'Es un LEFT JOIN con las tablas al revés.', 'Pulsa Intercambiar tablas: el resultado es el mismo que un LEFT. Por eso casi nadie lo usa.'],
    full: ['FULL JOIN', 'Todo de ambos lados; NULL donde no hay pareja.', 'Es la herramienta para conciliar dos fuentes: real contra presupuesto.'],
    anti: ['LEFT JOIN + IS NULL', 'Solo las filas de la izquierda que no tienen pareja.', 'Es la forma de preguntar: quiénes no tienen ventas. El IS NULL va en el WHERE, sobre una columna de la derecha que nunca es NULL.']
  };
  const JNAME = { inner: 'INNER', left: 'LEFT', right: 'RIGHT', full: 'FULL', anti: 'Sin pareja' };
  const KEYC = { 1: '#38a3ff', 2: '#f2b94b', 3: '#f06fa3', 9: '#9aa3b5' };

  function secJoin(root) {
    const st = { type: 'left', swapped: false, dup: false };
    root.innerHTML = `${kick('SQL · JOINS')}<h2>Un JOIN, cuatro resultados</h2>
      <p class="lb-lead">Cambia el tipo de JOIN y mira qué filas sobreviven. Abajo, el diagrama de Venn solo resume; las filas muestran lo que de verdad pasa.</p>
      ${seg(E.JOIN_TYPES.map(k => [k, JNAME[k]]), st.type, 'Tipo de JOIN')}
      <div class="lb-jgrid">
        <div class="lb-jleft">
          <div class="lb-vennbox">${vennSVG('left', 'Clientes', 'Ventas')}</div>
          <div class="lb-jtog"><button type="button" class="lb-tog" id="lbSwap" aria-pressed="false">Intercambiar tablas</button><button type="button" class="lb-tog" id="lbDup" aria-pressed="false">Llave repetida en Clientes</button></div>
          <div id="lbJDesc"></div>
        </div>
        <div class="lb-jright">
          <div class="lb-jt" id="lbJT"></div>
          <div class="lb-legend"><span><i style="background:#38a3ff"></i>Mismo color: se emparejan</span><span><i style="background:var(--py)"></i>Sin pareja, se conserva con NULL</span><span><i style="background:var(--bad);opacity:.5"></i>Tachada: se pierde</span></div>
          <div class="lb-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4v14M6 13l6 6 6-6"/></svg></div>
          <div id="lbJRes"></div>
        </div>
      </div>
      <div id="lbJSql"></div>
      <div class="lb-acts"><button type="button" class="lb-ghost" id="lbJRun">Ejecutar en SQLite</button></div><div id="lbJOut"></div>`;
    const venn = q(root, '[data-venn]'), jt = q(root, '#lbJT'), res = q(root, '#lbJRes'), sqlBox = q(root, '#lbJSql'), desc = q(root, '#lbJDesc');
    const segEl = q(root, '.lb-seg'), swapB = q(root, '#lbSwap'), dupB = q(root, '#lbDup');

    function render(animate) {
      const R = E.joinRun(st.type, st.swapped, st.dup), t = R.tables, T = st.type;
      const full = E.joinRun('inner', st.swapped, st.dup); // para saber quién tiene pareja
      const A = st.swapped ? { n: 'Ventas', cols: ['IdVenta', 'IdCliente', 'Importe'], rows: t.ventas.map(r => [r[0], r[1], r[3]]), isV: true } : { n: 'Clientes', cols: ['IdCliente', 'RazonSocial'], rows: t.clientes, isV: false };
      const B = st.swapped ? { n: 'Clientes', cols: ['IdCliente', 'RazonSocial'], rows: t.clientes, isV: false } : { n: 'Ventas', cols: ['IdVenta', 'IdCliente', 'Importe'], rows: t.ventas.map(r => [r[0], r[1], r[3]]), isV: true };
      const idxA = p => st.swapped ? p.vi : p.ci, idxB = p => st.swapped ? p.ci : p.vi;
      const surv = { a: new Set(), b: new Set() }, partner = { a: new Set(), b: new Set() };
      R.pairs.forEach(p => { if (idxA(p) >= 0) surv.a.add(idxA(p)); if (idxB(p) >= 0) surv.b.add(idxB(p)); });
      full.pairs.forEach(p => { partner.a.add(idxA(p)); partner.b.add(idxB(p)); });
      const status = (side, i) => !surv[side].has(i) ? 'gone' : partner[side].has(i) ? 'hit' : 'keep';
      const keyOf = (tb, r) => tb.isV ? r[1] : r[0];
      const mk = (tb, side) => miniTable(tb.n, tb.cols, tb.rows, {
        cls: 'side-' + side, attrs: 'data-side="' + side + '"',
        rowCls: (r, i) => 'st-' + status(side, i),
        rowAttr: (r) => 'style="--kc:' + (KEYC[keyOf(tb, r)] || '#999') + '"',
        fmt: (v) => esc(v),
        extra: (r, i) => { const s = status(side, i); return s === 'gone' ? '<em class="lb-tag gone">se pierde</em>' : s === 'keep' ? '<em class="lb-tag keep">sin pareja</em>' : ''; }
      });
      jt.innerHTML = mk(A, 'a') + '<div class="lb-gut"></div>' + mk(B, 'b') + '<svg class="lb-lines" aria-hidden="true"></svg>';
      // resultado
      const diff = R.sum - R.truth;
      const sumTone = diff === 0 ? 'good' : diff < 0 ? 'bad' : 'bad';
      res.innerHTML = `<div class="lb-mt res"><div class="lb-mth" style="--tc:#2b2350">Resultado · ${R.rows.length} fila${R.rows.length === 1 ? '' : 's'}</div>
        <div class="lb-mtr h">${['c.IdCliente', 'c.RazonSocial', 'v.IdVenta', 'v.Importe'].map(c => `<span>${c}</span>`).join('')}</div>
        ${R.rows.length ? R.rows.map((r, i) => `<div class="lb-mtr${r.some(v => v === null) ? ' hasnull' : ''}" style="--i:${i}">${r.map((v, j) => `<span class="${typeof v === 'number' ? 'n' : ''}">${nul(v)}</span>`).join('')}</div>`).join('') : '<div class="lb-mtr empty"><span>Sin filas</span></div>'}
      </div>
      <div class="lb-sum ${sumTone}"><span>SUM(v.Importe)</span><b>${money(R.sum)}</b><span class="lb-sumnote">${diff === 0 ? 'Cuadra con las ventas reales (' + money(R.truth) + ')' : diff < 0 ? 'Faltan ' + money(-diff) + ' de las ventas reales (' + money(R.truth) + ')' : 'Sobran ' + money(diff) + ' sobre las ventas reales (' + money(R.truth) + ')'}</span></div>`;
      // narración y SQL
      const lostA = [...Array(A.rows.length).keys()].filter(i => !surv.a.has(i)), lostB = [...Array(B.rows.length).keys()].filter(i => !surv.b.has(i));
      const nm = (tb, i) => tb.isV ? 'la venta ' + tb.rows[i][0] : tb.rows[i][1];
      const keptNull = { a: [...surv.a].filter(i => !partner.a.has(i)), b: [...surv.b].filter(i => !partner.b.has(i)) };
      const bits = [];
      if (T === 'anti') bits.push(keptNull.a.length ? 'Quedan solo las filas de ' + A.n + ' sin pareja: ' + keptNull.a.map(i => nm(A, i)).join(' y ') + '.' : 'Todas las filas de ' + A.n + ' tienen pareja: no queda ninguna.');
      else {
        if (keptNull.a.length) bits.push(nm(A, keptNull.a[0]).replace(/^./, c => c.toUpperCase()) + (keptNull.a.length > 1 ? ' y ' + (keptNull.a.length - 1) + ' más' : '') + ' no tiene pareja en ' + B.n + ' y se conserva con NULL.');
        if (keptNull.b.length) bits.push(nm(B, keptNull.b[0]).replace(/^./, c => c.toUpperCase()) + ' no tiene pareja en ' + A.n + ' y se conserva con NULL.');
        if (lostA.length && T !== 'anti') bits.push(nm(A, lostA[0]).replace(/^./, c => c.toUpperCase()) + ' se pierde.');
        if (lostB.length) bits.push(nm(B, lostB[0]).replace(/^./, c => c.toUpperCase()) + ' se pierde.');
        if (!bits.length) bits.push('Todas las filas encontraron pareja.');
      }
      if (st.dup) bits.push('La fila repetida de Ana duplica sus ventas: el total se infla.');
      desc.innerHTML = `<div class="lb-jd"><b>${JDESC[T][0]}</b><p>${JDESC[T][1]}</p><p class="what">${bits.join(' ')}</p></div>${callout('warn', 'Cuidado', JDESC[T][2])}`;
      sqlBox.innerHTML = code(E.joinSQL(T, st.swapped));
      // venn
      qa(venn, '.vt').forEach((el, i) => { el.textContent = i === 0 ? A.n : B.n; });
      setVenn(venn, T);
      qa(root, '.lb-seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === T));
      segEl.style.setProperty('--idx', E.JOIN_TYPES.indexOf(T));
      jt.classList.toggle('anim', !!animate);
      requestAnimationFrame(() => drawLines(R, idxA, idxB));
    }
    function drawLines(R, idxA, idxB) {
      const svg = q(jt, '.lb-lines'); if (!svg) return;
      const box = jt.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`); svg.setAttribute('width', box.width); svg.setAttribute('height', box.height);
      const rowsA = qa(jt, '.side-a .lb-mtr:not(.h)'), rowsB = qa(jt, '.side-b .lb-mtr:not(.h)');
      let out = '';
      R.pairs.forEach((p, n) => {
        const ia = idxA(p), ib = idxB(p); if (ia < 0 || ib < 0) return;
        const ra = rowsA[ia].getBoundingClientRect(), rb = rowsB[ib].getBoundingClientRect();
        const x1 = ra.right - box.left, y1 = ra.top + ra.height / 2 - box.top, x2 = rb.left - box.left, y2 = rb.top + rb.height / 2 - box.top, k = (x2 - x1) * 0.5;
        const key = (st.swapped ? E.joinTables(st.dup).ventas[ia][1] : E.joinTables(st.dup).clientes[ia][0]);
        out += `<path d="M${x1},${y1} C${x1 + k},${y1} ${x2 - k},${y2} ${x2},${y2}" style="stroke:${KEYC[key] || '#999'};--d:${n * 70}ms"/>`;
      });
      svg.innerHTML = out;
    }
    segEl.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; st.type = b.dataset.k; render(true); });
    swapB.addEventListener('click', () => { st.swapped = !st.swapped; swapB.setAttribute('aria-pressed', st.swapped); render(true); });
    dupB.addEventListener('click', () => { st.dup = !st.dup; dupB.setAttribute('aria-pressed', st.dup); render(true); });
    q(root, '#lbJRun').addEventListener('click', () => {
      const t = E.joinTables(st.dup);
      realRun(sqlInsert('Clientes', ['IdCliente', 'RazonSocial'], t.clientes) + sqlInsert('Ventas', ['IdVenta', 'IdCliente', 'FechaVenta', 'Importe'], t.ventas), E.joinSQL(st.type, st.swapped), q(root, '#lbJOut'));
    });
    render(false);
    if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => { if (!root.isConnected) return ro.disconnect(); drawLines(E.joinRun(st.type, st.swapped, st.dup), p => st.swapped ? p.vi : p.ci, p => st.swapped ? p.ci : p.vi); }); ro.observe(jt); }
    root._setType = t => { st.type = t; render(true); };
  }

  /* =====================================================================
     3. FILTRO EN ON O EN WHERE
     ===================================================================== */
  function secFilter(root) {
    const st = { pl: Object.assign({}, E.filterPresets[2]) };
    const D = E.FILTER_DATA;
    root.innerHTML = `${kick('SQL · EJERCICIO 4 · CLIENTES SIN VENTAS EN 2025')}<h2>Dónde pones el filtro cambia el resultado</h2>
      <p class="lb-lead">La meta: los clientes que no compraron en 2025. Arrastra cada condición entre <b>ON</b>, <b>WHERE</b> o fuera, o usa sus botones.</p>
      <div class="lb-two">
        <div class="lb-src">${miniTable('Clientes', ['Id', 'Nombre'], D.clientes, { fmt: esc, rowCls: r => r[0] > 1 ? 'want' : '' })}${miniTable('Ventas', ['Id', 'Cliente', 'Fecha'], D.ventas, { fmt: esc, rowCls: r => r[2] < '2025' ? 'want' : '' })}</div>
        <div class="lb-meta">${callout('info', 'Se buscan los clientes 2 y 3', '<b>Cliente 3:</b> nunca compró. <b>Cliente 2:</b> solo compró en 2024.')}</div>
      </div>
      <div class="lb-presets" role="group" aria-label="Ejemplos"><button type="button" data-p="1">1 · LEFT JOIN</button><button type="button" data-p="2">2 · + WHERE</button><button type="button" data-p="3">3 · filtro en el ON</button></div>
      <div class="lb-builder" id="lbB"></div>
      <div class="lb-stages" id="lbS"></div>
      <div id="lbV" aria-live="polite"></div>
      <details class="lb-det"><summary>La misma idea con NOT EXISTS</summary>${code("SELECT c.IdCliente, c.Nombre\nFROM Clientes c\nWHERE NOT EXISTS (\n  SELECT 1 FROM Ventas v\n  WHERE v.IdCliente = c.IdCliente\n    AND v.FechaVenta >= '2025-01-01');")}<p class="lb-p">El filtro de fecha vive dentro de la subconsulta, igual que en el ON. Es la forma que menos se presta a errores.</p></details>`;
    const B = q(root, '#lbB'), S = q(root, '#lbS'), V = q(root, '#lbV');
    const LBL = { fecha: E.PREDS.fecha.sql, nulo: E.PREDS.nulo.sql };
    const chip = k => `<div class="lb-cond" data-c="${k}" tabindex="0" aria-label="Condición ${LBL[k]}"><code>${esc(LBL[k])}</code><span class="lb-mv" role="group" aria-label="Mover condición">${[['on', 'ON'], ['where', 'WHERE'], ['off', 'Fuera']].map(([z, l]) => `<button type="button" data-z="${z}" aria-pressed="${st.pl[k] === z}">${l}</button>`).join('')}</span></div>`;
    const zone = (z, label) => `<div class="lb-zone" data-zone="${z}"><small>${label}</small>${E.PRED_KEYS.filter(k => st.pl[k] === z).map(chip).join('') || '<span class="lb-ph">suelta aquí</span>'}</div>`;
    const stageTbl = (title, rows, o) => `<div class="lb-stage"><h4>${title}</h4><div class="lb-mt"><div class="lb-mtr h"><span>c.Id</span><span>Nombre</span><span>v.Fecha</span></div>${rows.map(r => `<div class="lb-mtr ${r.cls || ''}"><span>${r.c[0]}</span><span>${esc(r.c[1])}</span><span>${r.v ? esc(r.v[2]) : '<i class="lb-null">NULL</i>'}</span>${r.tag ? `<em class="lb-tag ${r.tagc}">${r.tag}</em>` : ''}</div>`).join('')}</div>${o || ''}</div>`;

    function render() {
      const run = E.filterRun(st.pl), sql = E.filterSQL(st.pl), ver = E.filterVerdict(run, st.pl);
      B.innerHTML = `<div class="lb-code lb-slotcode"><pre class="code">${hl('SELECT c.IdCliente, c.Nombre\nFROM Clientes c\nLEFT JOIN Ventas v\n  ON v.IdCliente = c.IdCliente', 'sql')}</pre>
        ${zone('on', 'Se suma al ON (AND ...)')}<pre class="code mid">${hl('WHERE', 'sql')}<span class="lb-w"> condiciones del WHERE</span></pre>${zone('where', 'WHERE')}${zone('off', 'Sin usar')}</div>`;
      const stage = run.stage;
      S.innerHTML = stageTbl('1 · Después del JOIN', run.afterOn.map(r => ({ c: r.c, v: r.v, cls: r.v ? '' : 'nullrow' }))) +
        stageTbl('2 · Después del WHERE', stage.map(r => ({ c: r.c, v: r.v, cls: r.keep ? 'keepr' : 'gone', tag: r.keep ? '' : 'descartada', tagc: 'gone' }))) +
        `<div class="lb-stage"><h4>3 · Resultado</h4><div class="lb-mt"><div class="lb-mtr h"><span>IdCliente</span><span>Nombre</span></div>${run.result.length ? run.result.map(r => `<div class="lb-mtr ${run.ok ? 'okr' : ''}"><span>${r[0]}</span><span>${esc(r[1])}</span></div>`).join('') : '<div class="lb-mtr empty"><span>Sin filas</span></div>'}</div><p class="lb-goal">Se esperaba: Luis y Sofía</p></div>`;
      V.innerHTML = callout(ver.tone, ver.head, ver.text) + code(sql);
      qa(root, '.lb-presets button').forEach(b => b.setAttribute('aria-pressed', JSON.stringify(E.filterPresets[b.dataset.p]) === JSON.stringify(st.pl)));
    }
    root.addEventListener('click', ev => {
      const bz = ev.target.closest('.lb-mv button'); if (bz && root.contains(bz)) { st.pl[bz.closest('[data-c]').dataset.c] = bz.dataset.z; render(); return; }
      const pr = ev.target.closest('.lb-presets button'); if (pr) { st.pl = Object.assign({}, E.filterPresets[pr.dataset.p]); render(); }
    });
    // arrastrar condiciones entre zonas (mouse y dedo)
    let drag = null;
    root.addEventListener('pointerdown', ev => {
      const c = ev.target.closest('.lb-cond'); if (!c || ev.target.closest('button') || !root.contains(c)) return;
      drag = { c, k: c.dataset.c, x: ev.clientX, y: ev.clientY, ghost: null, id: ev.pointerId };
    });
    window.addEventListener('pointermove', ev => {
      if (!drag || ev.pointerId !== drag.id) return;
      if (!drag.ghost) {
        if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 6) return;
        const g = drag.c.cloneNode(true); g.classList.add('lb-ghost-chip'); document.body.appendChild(g); drag.ghost = g; drag.c.classList.add('lifting');
      }
      drag.ghost.style.left = ev.clientX + 'px'; drag.ghost.style.top = ev.clientY + 'px';
      const el = document.elementFromPoint(ev.clientX, ev.clientY), z = el && el.closest('.lb-zone');
      qa(root, '.lb-zone').forEach(x => x.classList.toggle('hot', x === z));
    });
    const end = ev => {
      if (!drag || ev.pointerId !== drag.id) return;
      if (drag.ghost) {
        const el = document.elementFromPoint(ev.clientX, ev.clientY), z = el && el.closest('.lb-zone');
        drag.ghost.remove(); if (z && root.contains(z)) st.pl[drag.k] = z.dataset.zone;
        render();
      }
      drag = null;
    };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    render();
  }

  /* =====================================================================
     4. AGREGAR ANTES DE UNIR
     ===================================================================== */
  function secAgg(root) {
    const st = { mode: 'agg', type: 'full' }, D = E.AGG_DATA, M = E.MESES;
    root.innerHTML = `${kick('SQL · EJERCICIO 5 · REAL CONTRA PRESUPUESTO')}<h2>Agregar primero, unir después</h2>
      <p class="lb-lead">Ventas tiene una fila por línea; Presupuesto, una por ejecutivo y mes. Mira qué pasa si las unes tal cual y qué pasa si primero las resumes.</p>
      <div class="lb-two"><div class="lb-src">${miniTable('Ventas', ['Mes', 'Ejec.', 'Importe'], D.ventas.map(r => [M[r[1]], r[2], r[3]]), { fmt: esc })}${miniTable('Presupuesto', ['Mes', 'Ejec.', 'Importe'], D.ppto.map(r => [M[r[0]], r[1], r[2]]), { fmt: esc })}</div>
      <div class="lb-meta">${callout('info', 'Qué hay en los datos', 'Marzo tiene ventas pero ningún presupuesto. Febrero tiene presupuesto pero ninguna venta.')}</div></div>
      ${seg([['join', 'Unir y luego sumar'], ['agg', 'Sumar y luego unir']], st.mode, 'Orden')}
      <div class="lb-subseg" id="lbAT">${seg([['inner', 'INNER'], ['left', 'LEFT'], ['full', 'FULL']], st.type, 'Tipo de JOIN')}</div>
      <div id="lbAV"></div><div id="lbAS"></div>
      <div class="lb-acts"><button type="button" class="lb-ghost" id="lbARun">Ejecutar en SQLite</button></div><div id="lbAO"></div>`;
    const V = q(root, '#lbAV'), S = q(root, '#lbAS'), AT = q(root, '#lbAT');
    const segs = qa(root, '.lb-seg');
    function render() {
      AT.hidden = st.mode === 'join';
      segs[0].querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === st.mode)); segs[0].style.setProperty('--idx', st.mode === 'join' ? 0 : 1);
      segs[1].querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === st.type)); segs[1].style.setProperty('--idx', ['inner', 'left', 'full'].indexOf(st.type));
      if (st.mode === 'join') {
        const J = E.aggJoinFirst();
        V.innerHTML = `<div class="lb-two wide"><div class="lb-mt"><div class="lb-mth" style="--tc:#d4409b">1 · Cada venta se une al presupuesto de su mes</div><div class="lb-mtr h"><span>Mes</span><span>Venta</span><span>Presupuesto</span></div>${J.lines.map((l, i) => `<div class="lb-mtr ${l.ppto != null && J.lines.filter(x => x.mes === l.mes).length > 1 ? 'dupe' : ''}" style="--i:${i}"><span>${M[l.mes]}</span><span class="n">${money(l.venta)}</span><span class="n">${l.ppto == null ? '<i class="lb-null">NULL</i>' : money(l.ppto)}</span></div>`).join('')}</div>
          <div class="lb-mt"><div class="lb-mth" style="--tc:#2b2350">2 · Se suma por mes</div><div class="lb-mtr h"><span>Mes</span><span>Venta</span><span>Presupuesto</span></div>${J.rows.map(r => `<div class="lb-mtr ${r.ppto > 100 ? 'bad' : ''}"><span>${M[r.mes]}</span><span class="n">${money(r.venta)}</span><span class="n">${r.ppto == null ? '<i class="lb-null">NULL</i>' : money(r.ppto)}</span></div>`).join('')}<div class="lb-mtr tot"><span>Total</span><span class="n">${money(J.totalVenta)}</span><span class="n">${money(J.totalPpto)}</span></div></div></div>`;
        S.innerHTML = callout('bad', 'La trampa: unir antes de agregar', 'Las 3 ventas de enero se unen al mismo presupuesto de $100, que se repite 3 veces: suma <b>$300</b> en vez de $100. Además febrero desaparece (no tiene ventas) y el total de presupuesto sale de $300 cuando el real es <b>$150</b>.') + code(E.aggSQL('join'));
      } else {
        const A = E.aggAggFirst(st.type), T = E.AGG_TRUTH, okV = A.totalVenta === T.venta, okP = A.totalPpto === T.ppto;
        const miss = [1, 2, 3].filter(m => !A.rows.some(r => r.mes === m)).map(m => M[m]);
        V.innerHTML = `<div class="lb-two wide"><div class="lb-mt"><div class="lb-mth" style="--tc:#0b9bd0">real · ventas por mes</div><div class="lb-mtr h"><span>Mes</span><span>Venta</span></div>${[[1, 160], [3, 40]].map(([m, v]) => `<div class="lb-mtr"><span>${M[m]}</span><span class="n">${money(v)}</span></div>`).join('')}</div>
          <div class="lb-mt"><div class="lb-mth" style="--tc:#d4409b">ppto · presupuesto por mes</div><div class="lb-mtr h"><span>Mes</span><span>Presupuesto</span></div>${[[1, 100], [2, 50]].map(([m, v]) => `<div class="lb-mtr"><span>${M[m]}</span><span class="n">${money(v)}</span></div>`).join('')}</div></div>
          <div class="lb-mt res"><div class="lb-mth" style="--tc:#2b2350">Resultado del ${st.type.toUpperCase()} JOIN</div><div class="lb-mtr h"><span>Mes</span><span>Venta</span><span>Presupuesto</span><span>Variación</span></div>
          ${A.rows.length ? A.rows.map((r, i) => `<div class="lb-mtr" style="--i:${i}"><span>${M[r.mes]}</span><span class="n">${r.hasReal ? money(r.venta) : '<i class="lb-null">0</i>'}</span><span class="n">${r.hasPpto ? money(r.ppto) : '<i class="lb-null">0</i>'}</span><span class="n ${r.variacion < 0 ? 'neg' : ''}">${r.variacion > 0 ? '+' : ''}${money(r.variacion).replace('$-', '-$')}</span></div>`).join('') : '<div class="lb-mtr empty"><span>Sin filas</span></div>'}
          <div class="lb-mtr tot"><span>Total</span><span class="n">${money(A.totalVenta)}</span><span class="n">${money(A.totalPpto)}</span><span class="n"></span></div></div>`;
        S.innerHTML = `<div class="lb-checks"><div class="${okV ? 'good' : 'bad'}"><span>Venta total</span><b>${money(A.totalVenta)}</b><small>${okV ? 'cuadra con $200' : 'faltan ' + money(T.venta - A.totalVenta)}</small></div><div class="${okP ? 'good' : 'bad'}"><span>Presupuesto total</span><b>${money(A.totalPpto)}</b><small>${okP ? 'cuadra con $150' : 'faltan ' + money(T.ppto - A.totalPpto)}</small></div></div>` +
          (st.type === 'full' ? callout('good', 'FULL JOIN concilia', 'Conserva febrero (presupuesto sin ventas) y marzo (ventas sin presupuesto). Con COALESCE, el NULL se vuelve 0 y la variación se puede calcular.') : callout('warn', st.type === 'left' ? 'LEFT JOIN pierde febrero' : 'INNER JOIN pierde febrero y marzo', st.type === 'left' ? 'Parte de las ventas, así que el presupuesto de febrero, que no tiene ventas, se cae del reporte: falta $50.' : 'Solo quedan los meses presentes en los dos lados. Se pierden ' + miss.join(' y ') + '.')) + code(E.aggSQL('agg', st.type));
      }
    }
    root.addEventListener('click', ev => {
      const b = ev.target.closest('.lb-seg button'); if (!b || !root.contains(b)) return;
      if (b.closest('.lb-subseg')) st.type = b.dataset.k; else st.mode = b.dataset.k;
      render();
    });
    q(root, '#lbARun').addEventListener('click', () => {
      realRun(sqlInsert('Ventas', ['IdVenta', 'Mes', 'IdEjecutivo', 'Importe'], D.ventas) + sqlInsert('Presupuesto', ['Mes', 'IdEjecutivo', 'ImportePresupuesto'], D.ppto), st.mode === 'join' ? E.aggSQL('join') : E.aggSQL('agg', st.type), q(root, '#lbAO'));
    });
    render();
  }

  /* =====================================================================
     5. EL CAMINO DE UNA CONSULTA
     ===================================================================== */
  const STEPS = [
    { k: 'FROM', lines: [1], t: 'FROM: se juntan todas las filas', p: 'SQL empieza por la tabla. Aquí no se ha filtrado nada: son las 8 líneas de venta.' },
    { k: 'WHERE', lines: [2], t: 'WHERE: se descartan filas', p: 'Cada fila se revisa sola. Las canceladas salen antes de agrupar.' },
    { k: 'GROUP BY', lines: [3], t: 'GROUP BY: filas que comparten ejecutivo se juntan', p: 'Ahora hay un grupo por ejecutivo. Desde aquí ya no se trabaja con filas sueltas.' },
    { k: 'HAVING', lines: [4], t: 'HAVING: se descartan grupos', p: 'HAVING sí puede usar SUM porque el grupo ya existe. En WHERE esto daría error.' },
    { k: 'SELECT', lines: [0], t: 'SELECT: se arma cada columna del resultado', p: 'Recién aquí se calcula total y se le pone alias. Por eso WHERE no puede usar ese alias.' },
    { k: 'ORDER BY', lines: [5], t: 'ORDER BY: se ordena el resultado', p: 'Ordenar es lo último, y por eso sí puede usar el alias total.' }
  ];
  function secPath(root) {
    const st = { i: 0, timer: null }, R = E.pathRun();
    root.innerHTML = `${kick('SQL · EL ORDEN REAL')}<h2>El camino de una consulta</h2>
      <p class="lb-lead">Escribes SELECT primero, pero SQL lo ejecuta en otro orden. Avanza paso a paso y mira qué le pasa a los datos.</p>
      <div class="lb-pathgrid"><div class="lb-pcode" id="lbPC"></div><div class="lb-pview" id="lbPV" aria-live="polite"></div></div>
      <div class="lb-pctl"><button type="button" class="lb-ghost" id="lbPp">Anterior</button><div class="lb-dots" id="lbPd" role="tablist" aria-label="Pasos"></div><button type="button" class="lb-ghost" id="lbPn">Siguiente</button><button type="button" class="lb-ghost" id="lbPa">Reproducir</button></div>`;
    const PC = q(root, '#lbPC'), PV = q(root, '#lbPV'), PD = q(root, '#lbPd');
    const row = (r, cls, tag) => `<div class="lb-mtr ${cls || ''}"><span>${r[0]}</span><span>E${r[1]}</span><span>${r[2]}</span><span class="n">${r[3]}</span>${tag ? `<em class="lb-tag ${tag[1]}">${tag[0]}</em>` : ''}</div>`;
    const head = '<div class="lb-mtr h"><span>Id</span><span>Ejec.</span><span>Estatus</span><span>Importe</span></div>';
    const groups = (arr, mode) => `<div class="lb-groups">${arr.map(g => `<div class="lb-grp ${mode === 'having' ? (g.pass ? 'pass' : 'fail') : ''}"><h5>Ejecutivo ${g.id}</h5>${g.rows.map(r => `<div class="lb-mtr"><span>${r[0]}</span><span class="n">${r[3]}</span></div>`).join('')}${mode ? `<div class="lb-mtr tot"><span>SUM</span><span class="n">${g.total}</span></div>` : ''}${mode === 'having' ? `<em class="lb-tag ${g.pass ? 'keep' : 'gone'}">${g.pass ? g.total + ' > ' + E.PATH_MIN + ': pasa' : g.total + ' no es > ' + E.PATH_MIN + ': fuera'}</em>` : ''}</div>`).join('')}</div>`;
    function view() {
      const s = STEPS[st.i];
      let h = '';
      if (st.i === 0) h = `<div class="lb-mt">${head}${R.all.map(r => row(r)).join('')}</div>`;
      else if (st.i === 1) h = `<div class="lb-mt">${head}${R.all.map(r => row(r, r[2] === 'Cancelada' ? 'gone' : '', r[2] === 'Cancelada' ? ['descartada', 'gone'] : null)).join('')}</div>` + callout('info', 'Qué habría pasado sin el WHERE', `El ejecutivo 2 sumaría <b>${R.unfiltered[2]}</b> en vez de <b>${R.groups.find(g => g.id === 2).total}</b>: contaría una venta cancelada.`);
      else if (st.i === 2) h = groups(R.groups);
      else if (st.i === 3) h = groups(R.having, 'having');
      else if (st.i === 4) h = `<div class="lb-mt res"><div class="lb-mtr h"><span>IdEjecutivo</span><span>total</span></div>${R.sel.map(r => `<div class="lb-mtr"><span>${r[0]}</span><span class="n">${r[1]}</span></div>`).join('')}</div>`;
      else h = `<div class="lb-mt res"><div class="lb-mtr h"><span>IdEjecutivo</span><span>total</span></div>${R.ord.map((r, i) => `<div class="lb-mtr okr" style="--i:${i}"><span>${r[0]}</span><span class="n">${r[1]}</span></div>`).join('')}</div>` + callout('good', 'Resultado final', 'Dos filas: el ejecutivo 2 (130) y el 1 (90), de mayor a menor. El ejecutivo 3 quedó fuera en el HAVING.');
      PV.innerHTML = `<h3>${st.i + 1} de ${STEPS.length} · ${s.t}</h3><p class="lb-p">${s.p}</p>${h}`;
      PC.innerHTML = `<pre class="code lb-pcodepre">${E.PATH_SQL.map((l, i) => `<span class="lb-ln${s.lines.includes(i) ? ' on' : ''}">${hl(l, 'sql')}</span>`).join('')}</pre><div class="lb-order"><b>Orden real</b>${STEPS.map((x, i) => `<span class="${i === st.i ? 'on' : i < st.i ? 'done' : ''}">${x.k}</span>`).join('')}</div>`;
      PD.innerHTML = STEPS.map((x, i) => `<button type="button" role="tab" data-i="${i}" aria-selected="${i === st.i}" aria-label="Paso ${i + 1}: ${x.k}"></button>`).join('');
      q(root, '#lbPp').disabled = st.i === 0; q(root, '#lbPn').disabled = st.i === STEPS.length - 1;
      q(root, '#lbPa').textContent = st.timer ? 'Pausar' : 'Reproducir';
    }
    const stop = () => { if (st.timer) { clearInterval(st.timer); st.timer = null; } };
    root.addEventListener('click', ev => {
      const d = ev.target.closest('#lbPd button'); if (d) { stop(); st.i = +d.dataset.i; view(); return; }
      const id = ev.target.closest('button') && ev.target.closest('button').id;
      if (id === 'lbPn') { stop(); st.i = Math.min(STEPS.length - 1, st.i + 1); view(); }
      else if (id === 'lbPp') { stop(); st.i = Math.max(0, st.i - 1); view(); }
      else if (id === 'lbPa') {
        if (st.timer) { stop(); view(); return; }
        if (st.i === STEPS.length - 1) st.i = 0;
        view(); st.timer = setInterval(() => { if (!root.isConnected) return stop(); if (st.i >= STEPS.length - 1) { stop(); view(); return; } st.i++; view(); }, 2200); view();
      }
    });
    view();
  }

  /* =====================================================================
     6. CUATRO REGLAS Y TABLA DE DECISIÓN
     ===================================================================== */
  function secRules(root) {
    root.innerHTML = `${kick('SQL · PARA LLEVARTE')}<h2>Cuatro reglas antes de entregar una consulta</h2>
      <div class="lb-rules">
        <div class="lb-rule"><h4>Agregar antes de unir</h4><p>Ventas y presupuesto se suman por separado y luego se cruzan, para no multiplicar el presupuesto.</p></div>
        <div class="lb-rule"><h4>Filtrar dentro del ON o del NOT EXISTS</h4><p>Para clientes sin ventas, el filtro de fecha va en la unión; en el WHERE eliminaría justo a esos clientes.</p></div>
        <div class="lb-rule"><h4>Conciliar totales</h4><p>Si el total por cliente es mayor al general, compara con y sin JOIN y busca llaves duplicadas.</p></div>
        <div class="lb-rule"><h4>Detectar, no borrar</h4><p>Los posibles duplicados se confirman contra folio y hora antes de excluirlos.</p></div>
      </div>
      <h3 class="lb-h3">Qué JOIN elegir</h3>
      <div class="lb-decide">${['inner', 'left', 'right', 'full'].map(k => `<button type="button" class="lb-dc" data-t="${k}">${vennSVG(k, '', '', { small: true })}<span><b>${JDESC[k][0]}</b><small>${k === 'inner' ? 'Cuando una fila sin pareja no tiene sentido.' : k === 'left' ? 'Cuando la tabla principal no puede perder filas.' : k === 'right' ? 'Es un LEFT invertido: casi siempre se escribe como LEFT.' : 'Cuando comparas dos fuentes: real contra presupuesto.'}</small></span></button>`).join('')}</div>
      <p class="note">Toca una tarjeta para verla en el explorador de JOINs.</p>`;
  }

  /* =====================================================================
     MONTAJE
     ===================================================================== */
  const SECTIONS = [['lb-esq', 'Esquema', secSchema], ['lb-join', 'JOINs', secJoin], ['lb-fil', 'ON o WHERE', secFilter], ['lb-agg', 'Agregar y unir', secAgg], ['lb-path', 'Orden real', secPath], ['lb-rules', 'Reglas', secRules]];
  function mount(el) {
    el.innerHTML = `<section class="card lb-hero"><span class="lb-kick">SQL · LABORATORIO VISUAL</span><h1>Ve cómo piensa SQL</h1><p>Cada bloque se toca, se arrastra y se cambia. Todo corre con las mismas reglas que SQLite: puedes comprobarlo con el botón Ejecutar de cada bloque.</p>
      <nav class="lb-toc" aria-label="Secciones del laboratorio">${SECTIONS.map(([id, l]) => `<button type="button" data-to="${id}">${l}</button>`).join('')}</nav></section>
      ${SECTIONS.map(([id]) => `<section class="card lbc" id="${id}"></section>`).join('')}`;
    SECTIONS.forEach(([id, , fn]) => fn(el.querySelector('#' + id)));
    el.querySelector('.lb-toc').addEventListener('click', ev => { const b = ev.target.closest('[data-to]'); if (b) el.querySelector('#' + b.dataset.to).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
    el.querySelector('#lb-rules').addEventListener('click', ev => { const b = ev.target.closest('.lb-dc'); if (!b) return; const j = el.querySelector('#lb-join'); j._setType(b.dataset.t); j.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }
  if (window.CHEATS && window.CHEATS.sql && window.CHEATS.sql.indexOf('lb-cheatnote') < 0) window.CHEATS.sql = '<div class="lb-call info lb-cheatnote"><b>Para ver los JOINs en movimiento</b><p>Abre la pestaña Laboratorio: ahí puedes cambiar el tipo de JOIN, mover el filtro entre ON y WHERE y ver qué filas sobreviven.</p></div>' + window.CHEATS.sql;
  window.LAB = { mount };
})();

/* Laboratorio de BI (pestaña "BI" dentro de Excel y BI): cómo piensa un modelo tipo Power BI, más las
   equivalencias en Tableau y Looker Studio. Usa bi-engine.js (window.BIE). */
(function () {
  'use strict';
  const B = window.BIE;
  const q = (r, s) => r.querySelector(s), qa = (r, s) => Array.from(r.querySelectorAll(s));
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kick = t => `<span class="lb-kick">${t}</span>`;
  const callout = (tone, head, text) => `<div class="lb-call ${tone}"><b>${head}</b><p>${text}</p></div>`;
  const a = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
  const src = html => `<p class="th-src"><b>De dónde sale:</b> ${html}</p>`;
  const money = v => v == null ? '' : '$' + Math.round(v).toLocaleString('es-MX');
  const pct = v => v == null ? '' : (v * 100).toFixed(1) + '%';
  const fmtM = (k, v) => v == null ? '(en blanco)' : /^pct/.test(k) ? pct(v) : k === 'pedidos' ? String(v) : money(v);
  function dax(s) {
    return '<pre class="code lb-code bi-dax">' + E(s).replace(/(&quot;[^&]*&quot;)|\b([A-Z][A-Z]+)(?=\s*\()|(\[[^\]]+\])|(\b[A-ZÁÉÍÓÚa-z]+\[[^\]]+\])/g,
      (m, s1, fn, ms, col) => s1 ? `<span class="k3">${s1}</span>` : fn ? `<span class="k1">${fn}</span>` : ms ? `<span class="bi-m">${ms}</span>` : `<span class="xl-r">${col}</span>`) + '</pre>';
  }
  function seg(items, cur, name, id) {
    const i = Math.max(0, items.findIndex(x => x[0] === cur));
    return `<div class="lb-seg"${id ? ` id="${id}"` : ''} role="group" aria-label="${name}" style="--n:${items.length};--idx:${i}">${items.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
  }
  function bindSeg(el, fn) { el.addEventListener('click', ev => { const b = ev.target.closest('button[data-k]'); if (!b) return; const bs = qa(el, 'button'); bs.forEach(x => x.setAttribute('aria-pressed', x === b)); el.style.setProperty('--idx', bs.indexOf(b)); fn(b.dataset.k); }); }
  const chips = (id, label, opts, cur) => `<div class="bi-sl"><span>${label}</span><div class="bi-chips" id="${id}">${opts.map(([v, t]) => `<button type="button" data-v="${E(v)}" aria-pressed="${cur.indexOf(String(v)) >= 0}">${E(t)}</button>`).join('')}</div></div>`;
  function bindChips(el, st, key, multi, cb) {
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v, i = st[key].indexOf(v);
      if (multi) { if (i >= 0) st[key].splice(i, 1); else st[key].push(v); } else st[key] = i >= 0 ? [] : [v];
      qa(el, '[data-v]').forEach(x => x.setAttribute('aria-pressed', st[key].indexOf(x.dataset.v) >= 0)); cb();
    });
  }
  const ctxChips = ctx => Object.keys(ctx).filter(k => ctx[k] && ctx[k].length).map(k => `<span class="bi-cx"><b>${k}</b> = ${E(ctx[k].map(v => k === 'Mes' ? B.MESES[v - 1] : v).join(', '))}</span>`).join('') || '<span class="bi-cx">sin filtros: todas las filas</span>';
  function matrixHTML(mx, rowDim, colDim, mk, pick) {
    const lab = (d, v) => v == null ? 'Total' : d === 'Mes' ? B.MESES[v - 1] : v;
    let h = `<div class="xl-pv bi-mx"><table><thead><tr><th>${E(rowDim || '')}</th>${mx.C.map(c => `<th>${E(c == null ? B.MEASURES[mk].name : lab(colDim, c))}</th>`).join('')}${colDim ? '<th>Total</th>' : ''}</tr></thead><tbody>`;
    const isP = (i, j) => pick && pick[0] === i && pick[1] === j;
    mx.R.forEach((rv, i) => { h += `<tr><th>${E(lab(rowDim, rv))}</th>${mx.C.map((c, j) => `<td data-i="${i}" data-j="${j}" class="${isP(i, j) ? 'pick' : ''}">${fmtM(mk, mx.cells[i][j].v)}</td>`).join('')}${colDim ? `<td data-i="${i}" data-j="-1" class="tot${isP(i, -1) ? ' pick' : ''}">${fmtM(mk, mx.rowTot[i].v)}</td>` : ''}</tr>`; });
    if (rowDim) h += `<tr class="tot"><th>Total</th>${mx.C.map((c, j) => `<td data-i="-1" data-j="${j}" class="${isP(-1, j) ? 'pick' : ''}">${fmtM(mk, mx.colTot[j].v)}</td>`).join('')}${colDim ? `<td data-i="-1" data-j="-1" class="${isP(-1, -1) ? 'pick' : ''}">${fmtM(mk, mx.total.v)}</td>` : ''}</tr>`;
    return h + '</tbody></table></div>';
  }
  const cellOf = (mx, i, j) => i >= 0 && j >= 0 ? mx.cells[i][j] : i >= 0 ? mx.rowTot[i] : j >= 0 ? mx.colTot[j] : mx.total;

  /* 1. Modelo estrella */
  function biModel(root) {
    const st = { both: false, reg: ['Sur'] };
    root.innerHTML = `${kick('BI · MODELO')}<h2>Una tabla de hechos, varias que la describen</h2>
      <p class="lb-lead">En un modelo estrella, la tabla de hechos (Ventas) guarda lo que pasó: una fila por venta. Las dimensiones (Producto, Región, Calendario) describen el quién, qué y cuándo. Los filtros viajan por las relaciones, del lado "uno" al lado "muchos".</p>
      <div class="lb-two"><div id="bmS"></div><div>${seg([['1', 'Dirección única'], ['2', 'Ambas direcciones']], '1', 'Dirección del filtro', 'bmD')}${chips('bmR', 'Segmentador de Región', B.REGION.map(r => [r.Región, r.Región]), st.reg)}<div id="bmP"></div></div></div>
      ${callout('warn', 'La trampa', 'Activar "ambas direcciones" para que un segmentador "se vea bien" parece inofensivo, pero puede generar ambigüedad y resultados inesperados cuando hay más tablas. Microsoft recomienda dirección única por defecto y usar ambas solo con una razón concreta.')}
      ${src(`Microsoft Learn: ${a('https://learn.microsoft.com/power-bi/guidance/star-schema', 'Understand star schema and the importance for Power BI')} y ${a('https://learn.microsoft.com/power-bi/guidance/relationships-bidirectional-filtering', 'Bi-directional relationship guidance')}.`)}`;
    function draw() {
      const box = (x, y, w, t, cols, cls) => `<g class="bm-t ${cls || ''}"><rect x="${x}" y="${y}" width="${w}" height="${30 + cols.length * 18}" rx="12"/><text class="bm-h" x="${x + 12}" y="${y + 20}">${t}</text>${cols.map((c, i) => `<text class="bm-c" x="${x + 12}" y="${y + 44 + i * 18}">${c}</text>`).join('')}</g>`;
      const arrow = (x1, y1, x2, y2) => `<path class="bm-rel" d="M${x1},${y1} L${x2},${y2}" marker-end="url(#bmA)"${st.both ? ' marker-start="url(#bmA2)"' : ''}/>`;
      q(root, '#bmS').innerHTML = `<svg class="th-svg bm-svg" viewBox="0 0 400 300" role="img" aria-label="Modelo estrella">
        <defs><marker id="bmA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1L9,5L0,9z" fill="currentColor"/></marker><marker id="bmA2" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M10,1L1,5L10,9z" fill="currentColor"/></marker></defs>
        ${arrow(118, 70, 150, 112)}${arrow(282, 70, 250, 112)}${arrow(118, 232, 150, 200)}
        ${box(10, 10, 112, 'Producto', ['Producto', 'Categoría', 'Precio'])}${box(278, 10, 112, 'Región', ['Región', 'Gerente'])}${box(10, 214, 112, 'Calendario', ['Fecha', 'Mes', 'Año'])}
        ${box(146, 104, 112, 'Ventas', ['Fecha', 'Producto', 'Región', 'Unidades', 'Importe'], 'fact')}
        <text class="th-ax" x="300" y="250">1 a muchos</text><text class="th-ax" x="300" y="266">${st.both ? 'el filtro va y viene' : 'el filtro va hacia Ventas'}</text></svg>`;
      const vis = B.productsVisible(st.reg, st.both);
      q(root, '#bmP').innerHTML = `<p class="th-eq">Segmentador de Producto</p><div class="bi-chips static">${B.PRODUCTO.map(p => `<span class="${vis.indexOf(p.Producto) >= 0 ? '' : 'gone'}">${p.Producto}</span>`).join('')}</div>
        <p class="th-note">${st.both && st.reg.length ? `Con ambas direcciones, el filtro de ${st.reg.join(', ')} regresa desde Ventas hasta Producto y esconde lo que no se vendió ahí${vis.length < 4 ? ' (Tablet no se vende en Sur)' : ''}.` : 'Con dirección única, Región filtra Ventas, pero la lista de productos no se entera: muestra los cuatro.'}</p>`;
    }
    bindSeg(q(root, '#bmD'), k => { st.both = k === '2'; draw(); });
    bindChips(q(root, '#bmR'), st, 'reg', true, draw);
    draw();
  }

  /* 2. Contexto de filtro */
  function biContext(root) {
    const st = { yr: ['2026'], cat: [], pick: [0, 0], mk: 'ventas' };
    root.innerHTML = `${kick('BI · CONTEXTO DE FILTRO')}<h2>Cada celda calcula con sus propios filtros</h2>
      <p class="lb-lead">Una medida no tiene un valor fijo: se calcula de nuevo en cada celda. La fila, la columna y los segmentadores juntos forman el contexto de filtro, y la medida solo ve las filas de Ventas que pasan todos esos filtros. Toca una celda.</p>
      ${chips('bcY', 'Segmentador Año', [['2025', '2025'], ['2026', '2026']], st.yr)}${chips('bcC', 'Segmentador Categoría', B.DOMAIN.Categoría.map(c => [c, c]), st.cat)}
      ${seg([['ventas', 'Ventas'], ['pedidos', 'Pedidos'], ['ticket', 'Ticket promedio']], st.mk, 'Medida', 'bcM')}
      <div id="bcT"></div><div class="lb-two"><div id="bcX"></div><div id="bcD"></div></div>
      ${callout('warn', 'La trampa', 'El total de una matriz no es la suma de lo que ves arriba: es la misma medida calculada con menos filtros. Con sumas coincide; con promedios, porcentajes o conteos distintos, no. Por eso el ticket promedio del total no es el promedio de los tickets de cada región.')}
      ${src(`Microsoft Learn, módulo ${a('https://learn.microsoft.com/training/modules/dax-power-bi-modify-filter', 'Modify DAX filter context in semantic models')}.`)}`;
    function draw() {
      const sl = { Año: st.yr.map(Number), Categoría: st.cat }, mx = B.matrix('Región', 'Producto', st.mk, sl);
      q(root, '#bcT').innerHTML = matrixHTML(mx, 'Región', 'Producto', st.mk, st.pick);
      const c = cellOf(mx, st.pick[0], st.pick[1]);
      q(root, '#bcX').innerHTML = `<p class="th-eq">Contexto de filtro de esta celda</p><div class="bi-ctx">${ctxChips(c.ctx)}</div><div class="th-kpi"><b>${c.rows.length}</b><span>filas de Ventas pasan los filtros</span></div>`;
      q(root, '#bcD').innerHTML = dax(B.MEASURES[st.mk].dax) + `<div class="th-kpi xl-res"><b>${fmtM(st.mk, c.v)}</b><span>resultado en esta celda</span></div>`;
    }
    bindChips(q(root, '#bcY'), st, 'yr', true, draw);
    bindChips(q(root, '#bcC'), st, 'cat', true, draw);
    bindSeg(q(root, '#bcM'), k => { st.mk = k; draw(); });
    q(root, '#bcT').addEventListener('click', ev => { const td = ev.target.closest('td[data-i]'); if (td) { st.pick = [+td.dataset.i, +td.dataset.j]; draw(); } });
    draw();
  }

  /* 3. CALCULATE */
  function biCalc(root) {
    const st = { mk: 'pctReg', yr: ['2026'], pick: [0, 0] };
    root.innerHTML = `${kick('BI · CALCULATE')}<h2>CALCULATE cambia los filtros antes de calcular</h2>
      <p class="lb-lead">CALCULATE es la función más importante de DAX: evalúa una medida con un contexto de filtro modificado. Puede quitar filtros (REMOVEFILTERS) o reemplazarlos. El caso clásico es el porcentaje del total: arriba la celda, abajo el total que tú decides.</p>
      ${seg([['pctReg', '% de las regiones'], ['pctAll', '% del gran total'], ['norte', 'Fijar Norte']], st.mk, 'Medida', 'bkM')}
      ${chips('bkY', 'Segmentador Año', [['2025', '2025'], ['2026', '2026']], st.yr)}
      <div id="bkT"></div><div class="lb-two"><div id="bkD"></div><div id="bkX"></div></div>
      ${callout('info', 'Dos reglas de CALCULATE', 'Si la columna del filtro no está en el contexto, el filtro se agrega. Si ya está, el nuevo filtro reemplaza al anterior. Por eso "Fijar Norte" muestra las ventas del Norte en la fila del Sur.')}
      ${src(`Microsoft Learn: ${a('https://learn.microsoft.com/dax/calculate-function-dax', 'CALCULATE function')} y ${a('https://learn.microsoft.com/training/modules/dax-power-bi-modify-filter/3-filter-modifier-functions', 'Use filter modifier functions')}.`)}`;
    function draw() {
      const mx = B.matrix('Región', 'Categoría', st.mk, { Año: st.yr.map(Number) }), c = cellOf(mx, st.pick[0], st.pick[1]);
      q(root, '#bkT').innerHTML = matrixHTML(mx, 'Región', 'Categoría', st.mk, st.pick);
      q(root, '#bkD').innerHTML = dax(B.MEASURES[st.mk].dax);
      const after = Object.assign({}, c.ctx);
      if (st.mk === 'pctReg') delete after.Región; if (st.mk === 'pctAll') Object.keys(after).forEach(k => delete after[k]); if (st.mk === 'norte') after.Región = ['Norte'];
      q(root, '#bkX').innerHTML = `<p class="th-eq">Antes de CALCULATE</p><div class="bi-ctx">${ctxChips(c.ctx)}</div><p class="th-eq">Dentro de CALCULATE</p><div class="bi-ctx">${ctxChips(after)}</div>
        <div class="th-kpi xl-res"><b>${fmtM(st.mk, c.v)}</b><span>en la celda elegida</span></div>
        ${st.mk === 'pctAll' ? '<p class="th-note">REMOVEFILTERS() sin argumentos quita todo, incluido el año: la suma de la columna Total ya no da 100%.</p>' : ''}`;
    }
    bindSeg(q(root, '#bkM'), k => { st.mk = k; draw(); });
    bindChips(q(root, '#bkY'), st, 'yr', true, draw);
    q(root, '#bkT').addEventListener('click', ev => { const td = ev.target.closest('td[data-i]'); if (td) { st.pick = [+td.dataset.i, +td.dataset.j]; draw(); } });
    draw();
  }

  /* 4. Columna contra medida; SUM contra SUMX */
  function biColumn(root) {
    const st = { reg: [] };
    const sample = B.VENTAS.filter(r => r.Fecha.startsWith('2026-06'));
    root.innerHTML = `${kick('BI · COLUMNA O MEDIDA')}<h2>Fila por fila o sobre el resultado</h2>
      <p class="lb-lead">Una columna calculada se calcula una vez por fila al refrescar los datos y se guarda. Una medida se calcula al momento, con los filtros del visual. Para un margen, el orden importa: multiplicar y luego sumar (SUMX) no es lo mismo que sumar y luego multiplicar.</p>
      ${chips('bcR', 'Segmentador Región', B.REGION.map(r => [r.Región, r.Región]), st.reg)}
      <div class="lb-two"><div id="bcolT"></div><div id="bcolM"></div></div>
      ${callout('warn', 'La trampa', 'SUM(Precio) suma los precios de los productos que aparecen, no los de cada venta. Si una celda mezcla Laptop y Mouse, el "precio" vale 18,350 y el margen se dispara. SUMX recorre Ventas fila por fila: unidades por margen de ese producto, y luego suma.')}
      ${src(`Microsoft Learn: ${a('https://learn.microsoft.com/training/modules/dax-power-bi-add-measures/5-compare-calculated-columns-measures', 'Compare calculated columns with measures')} y ${a('https://learn.microsoft.com/training/modules/dax-power-bi-create-calculations/6-iterator-functions', 'Use iterator functions')}.`)}`;
    function draw() {
      const rs = sample.filter(r => !st.reg.length || st.reg.indexOf(r.Región) >= 0);
      q(root, '#bcolT').innerHTML = `<p class="th-eq">Ventas de junio 2026 · columna calculada "Tamaño"</p><div class="xl-pv"><table><thead><tr><th>Región</th><th>Producto</th><th>Unidades</th><th>Importe</th><th>Tamaño</th></tr></thead><tbody>${rs.map(r => `<tr><th>${r.Región}</th><td>${r.Producto}</td><td>${r.Unidades}</td><td>${money(r.Importe)}</td><td class="${B.COLUMN.f(r) === 'Grande' ? 'pick' : ''}">${B.COLUMN.f(r)}</td></tr>`).join('')}</tbody></table></div>${dax(B.COLUMN.dax)}<p class="th-note">El segmentador oculta filas, pero no cambia el valor de la columna en ninguna: se calculó al cargar.</p>`;
      const ctx = { Año: [2026], Mes: [6], Región: st.reg };
      q(root, '#bcolM').innerHTML = dax(B.MEASURES.margenMal.dax) + `<div class="th-kpi"><b class="bad">${money(B.measure('margenMal', ctx))}</b><span>sumar y luego multiplicar</span></div>` + dax(B.MEASURES.margen.dax) + `<div class="th-kpi xl-res"><b>${money(B.measure('margen', ctx))}</b><span>multiplicar fila por fila y luego sumar</span></div>`;
    }
    bindChips(q(root, '#bcR'), st, 'reg', true, draw);
    draw();
  }

  /* 5. Inteligencia de tiempo */
  function biTime(root) {
    const st = { reg: [] };
    root.innerHTML = `${kick('BI · TIEMPO')}<h2>Acumulado del año y comparación contra el año anterior</h2>
      <p class="lb-lead">Las funciones de tiempo cambian el filtro de fechas por ti: TOTALYTD toma desde el 1 de enero hasta el último día del contexto, SAMEPERIODLASTYEAR mueve el periodo un año atrás. Necesitan una tabla de calendario con un día por fila, sin huecos.</p>
      ${chips('btR', 'Segmentador Región', B.REGION.map(r => [r.Región, r.Región]), st.reg)}
      <div id="btT"></div><div class="lb-two"><div>${dax('Ventas YTD =\nTOTALYTD ( [Ventas], Calendario[Fecha] )')}</div><div>${dax('Ventas año anterior =\nCALCULATE (\n    [Ventas],\n    SAMEPERIODLASTYEAR ( Calendario[Fecha] )\n)')}</div></div>
      ${callout('warn', 'La trampa', 'Usar la columna de fecha de la tabla de hechos en lugar de una tabla de calendario. Si un día no tuvo ventas, ese día no existe en la tabla de hechos y las funciones de tiempo dejan de funcionar bien. Marca tu tabla de calendario como tabla de fechas.')}
      ${src(`Microsoft Learn: ${a('https://learn.microsoft.com/training/modules/dax-power-bi-time-intelligence/2-functions', 'Use DAX time intelligence functions')} y ${a('https://learn.microsoft.com/power-bi/transform-model/desktop-date-tables', 'Set and use date tables in Power BI Desktop')}.`)}`;
    function draw() {
      const tt = B.timeTable(2026, { Región: st.reg }), mx = Math.max(...tt.map(r => Math.max(r.ytd, 1)));
      q(root, '#btT').innerHTML = `<div class="xl-pv"><table><thead><tr><th>2026</th><th>Ventas</th><th>Ventas YTD</th><th>Año anterior</th><th>Crecimiento</th></tr></thead><tbody>${tt.map(r => `<tr><th>${r.mes}</th><td>${money(r.ventas)}</td><td class="bi-bar" style="--w:${(r.ytd / mx * 100).toFixed(1)}%">${money(r.ytd)}</td><td>${money(r.anterior)}</td><td class="${r.crec == null ? '' : r.crec >= 0 ? 'up' : 'down'}">${r.crec == null ? '' : (r.crec >= 0 ? '+' : '') + pct(r.crec)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    bindChips(q(root, '#btR'), st, 'reg', true, draw);
    draw();
  }

  /* 6. Tableau y Looker Studio */
  function biTools(root) {
    const st = { reg: 'Norte', ctx: false };
    root.innerHTML = `${kick('BI · OTRAS HERRAMIENTAS')}<h2>Las mismas ideas en Tableau y Looker Studio</h2>
      <p class="lb-lead">Cambia el nombre de los botones, no el razonamiento. En Tableau, la pregunta "¿con qué filtros se calcula esto?" se responde con el orden de operaciones y las expresiones LOD. En Looker Studio, con cómo se combinan las fuentes.</p>
      <div class="bi-eq"><div><b>Power BI</b><span>Medida con CALCULATE y REMOVEFILTERS</span></div><div><b>Tableau</b><span>{ FIXED : SUM([Ventas]) } o EXCLUDE</span></div><div><b>Looker Studio</b><span>Campo calculado y combinación (blend)</span></div></div>
      <p class="th-eq">Tableau: participación con FIXED y un filtro de Región</p>
      ${seg([['dim', 'Filtro de dimensión'], ['ctx', 'Filtro de contexto']], 'dim', 'Tipo de filtro', 'bxF')}<div id="bxT"></div>
      ${callout('warn', 'La trampa de Tableau', 'FIXED se calcula antes de los filtros de dimensión, así que los ignora. Si filtras Norte y divides entre un total FIXED, las partes no suman 100%. La solución es volver el filtro un filtro de contexto, o usar EXCLUDE.')}
      ${callout('warn', 'La trampa de Looker Studio', 'Una combinación (blend) agrupa y agrega cada tabla con sus dimensiones antes de unirlas, y por defecto usa una unión externa izquierda. Si esperas el mismo número de filas que un JOIN de SQL, agrega un identificador único a las dimensiones.')}
      ${src(`Tableau: ${a('https://help.tableau.com/current/pro/desktop/en-us/order_of_operations.htm', "Tableau's Order of Operations")} y ${a('https://help.tableau.com/current/pro/desktop/en-us/calculations_calculatedfields_lod.htm', 'Create Level of Detail Expressions')}. Looker Studio: ${a('https://docs.cloud.google.com/looker/docs/studio/how-blends-work-in-looker-studio', 'How blends work')} y ${a('https://docs.cloud.google.com/looker/docs/studio/blending-tips-and-advanced-concepts', 'Blending tips and advanced concepts')}.`)}`;
    function draw() {
      const r = B.tableauShare(st.reg, st.ctx), tot = r.reduce((s, x) => s + x.share, 0);
      q(root, '#bxT').innerHTML = `<div class="lb-two"><div class="th-bars"><h4>Región = ${st.reg} · participación por categoría</h4>${r.map(x => `<div class="th-bar"><span>${x.cat}</span><i style="width:${(x.share * 100).toFixed(1)}%"></i><b>${pct(x.share)}</b></div>`).join('')}</div>
        <div><pre class="code lb-code">${E('SUM([Ventas]) / SUM({ FIXED : SUM([Ventas]) })')}</pre><div class="th-kpi"><b class="${Math.abs(tot - 1) < 1e-9 ? '' : 'bad'}">${pct(tot)}</b><span>suma de las partes</span></div>
        <p class="th-note">${st.ctx ? 'Como filtro de contexto, Norte se aplica antes del FIXED: el total es el del Norte y las partes suman 100%.' : 'Como filtro de dimensión, el FIXED se calculó antes: el total es el de todas las regiones.'}</p></div></div>`;
    }
    bindSeg(q(root, '#bxF'), k => { st.ctx = k === 'ctx'; draw(); });
    draw();
  }

  const SOURCES = [
    ['Curso', 'Microsoft Learn: DAX en Power BI', 'Microsoft', 'Módulos gratis de contexto de filtro, CALCULATE e inteligencia de tiempo.', 'https://learn.microsoft.com/training/modules/dax-power-bi-modify-filter'],
    ['Guía', 'Star schema y Power BI', 'Microsoft Learn', 'Por qué el modelo estrella y cómo se relacionan las tablas.', 'https://learn.microsoft.com/power-bi/guidance/star-schema'],
    ['Sitio', 'SQLBI', 'Marco Russo y Alberto Ferrari', 'La referencia sobre DAX: artículos y el libro The Definitive Guide to DAX.', 'https://www.sqlbi.com/'],
    ['Documentación', 'Expresiones LOD', 'Tableau', 'FIXED, INCLUDE y EXCLUDE con ejemplos.', 'https://help.tableau.com/current/pro/desktop/en-us/calculations_calculatedfields_lod.htm'],
    ['Documentación', 'Orden de operaciones', 'Tableau', 'En qué orden se aplican filtros y cálculos.', 'https://help.tableau.com/current/pro/desktop/en-us/order_of_operations.htm'],
    ['Documentación', 'Cómo funcionan las combinaciones', 'Looker Studio', 'Uniones, agregación previa y campos calculados.', 'https://docs.cloud.google.com/looker/docs/studio/how-blends-work-in-looker-studio']
  ];
  function biSources(root) {
    root.innerHTML = `${kick('PARA SEGUIR')}<h2>Las fuentes, por si quieres ir más hondo</h2>
      <div class="th-srcs">${SOURCES.map(([k, t, by, why, href]) => `<a class="th-sc" href="${href}" target="_blank" rel="noopener"><span class="th-sk">${k}</span><b>${E(t)}</b><span class="th-by">${E(by)}</span><span class="th-why">${E(why)}</span></a>`).join('')}</div>`;
  }

  const SECTIONS = [['bi-mod', 'Modelo', biModel], ['bi-ctx', 'Contexto de filtro', biContext], ['bi-calc', 'CALCULATE', biCalc], ['bi-col', 'Columna o medida', biColumn], ['bi-time', 'Tiempo', biTime], ['bi-tools', 'Tableau y Looker', biTools], ['bi-src', 'Fuentes', biSources]];
  function mount(el) {
    el.innerHTML = `<section class="card lb-hero th-hero th-xl bi-hero">${window.MD ? window.MD.art('an', 'th-art') : ''}<span class="lb-kick">BI · CÓMO PIENSA</span><h1>Ve cómo piensa Power BI</h1>
      <p>En una herramienta de BI casi todo se reduce a una pregunta: ¿con qué filtros se está calculando este número? Aquí ves el modelo, el contexto de filtro de cada celda y cómo DAX lo cambia. Al final, lo mismo en Tableau y Looker Studio.</p>
      <nav class="lb-toc" aria-label="Secciones">${SECTIONS.map(([id, l]) => `<button type="button" data-to="${id}">${l}</button>`).join('')}</nav></section>
      ${SECTIONS.map(([id]) => `<section class="card lbc th-sec th-xl" id="${id}"></section>`).join('')}
      <p class="note bi-note">Datos sintéticos. Esto simula cómo calcula un modelo de Power BI para las funciones que aparecen aquí; no es Power BI.</p>`;
    SECTIONS.forEach(([id, , fn]) => { try { fn(el.querySelector('#' + id)); } catch (err) { el.querySelector('#' + id).innerHTML = '<p class="note">No se pudo cargar: ' + E(err.message) + '</p>'; } });
    el.querySelector('.lb-toc').addEventListener('click', ev => { const b = ev.target.closest('[data-to]'); if (b) el.querySelector('#' + b.dataset.to).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
  }

  window.PANELS = window.PANELS || {};
  window.PANELS.xl = (window.PANELS.xl || []).filter(p => p.id !== 13).concat([{ id: 13, name: 'BI', mount }]);

  /* ejercicios de BI dentro del área */
  if (window.MODS && window.MODS.xl) {
    window.MODS.xl.name = 'Excel y BI';
    window.MODS.xl.desc = 'Fórmulas, tablas dinámicas y BI como en una prueba técnica: SUMAR.SI.CONJUNTO, BUSCARX, referencias, y en BI el contexto de filtro, CALCULATE y el modelo estrella.';
    window.MODS.xl.ex.push(
      { id: 'x19', lvl: 0, d: 1, t: 'mc', title: 'Medida o columna', prompt: 'Quieres un total de ventas que cambie cuando el usuario mueve un segmentador. ¿Qué creas?', opts: ['Una columna calculada', 'Una medida', 'Una tabla calculada', 'Una columna en Power Query'], a: 1, why: 'Las medidas se calculan al momento con el contexto de filtro del visual. Las columnas calculadas se calculan una vez por fila al refrescar y no responden a los segmentadores.' },
      { id: 'x20', lvl: 0, d: 2, t: 'mc', title: 'Qué hace CALCULATE', prompt: 'En una matriz por región, ¿qué muestra <code>Ventas Norte = CALCULATE ( [Ventas], Region[Región] = "Norte" )</code> en la fila "Sur"?', opts: ['Las ventas del Sur', 'En blanco', 'Las ventas del Norte', 'La suma de Norte y Sur'], a: 2, why: 'CALCULATE reemplaza el filtro que ya existe sobre la misma columna. La fila Sur filtraba Región = Sur; dentro de CALCULATE pasa a ser Región = Norte.' },
      { id: 'x21', lvl: 0, d: 2, t: 'mc', title: 'El porcentaje del total', prompt: '¿Cuál calcula el porcentaje de cada región sobre el total de todas las regiones?', opts: ['DIVIDE ( [Ventas], SUM ( Ventas[Importe] ) )', 'DIVIDE ( [Ventas], CALCULATE ( [Ventas], REMOVEFILTERS ( Region ) ) )', '[Ventas] / 100', 'CALCULATE ( [Ventas], Region[Región] = "Total" )'], a: 1, why: 'El denominador necesita el mismo cálculo sin el filtro de región: CALCULATE con REMOVEFILTERS(Region). SUM sin CALCULATE respeta el contexto de la celda y daría 100% en cada fila.' },
      { id: 'x22', lvl: 0, d: 2, t: 'mc', title: 'SUM contra SUMX', prompt: 'Ventas solo tiene Unidades; el precio está en Producto. ¿Cómo calculas el importe correcto?', opts: ['SUM ( Ventas[Unidades] ) * SUM ( Producto[Precio] )', 'SUMX ( Ventas, Ventas[Unidades] * RELATED ( Producto[Precio] ) )', 'AVERAGE ( Producto[Precio] ) * COUNTROWS ( Ventas )', 'SUM ( Producto[Precio] )'], a: 1, why: 'SUMX recorre Ventas fila por fila, multiplica las unidades por el precio de ese producto y luego suma. Multiplicar dos sumas mezcla precios de productos distintos.' },
      { id: 'x23', lvl: 0, d: 2, t: 'mc', title: 'Dirección del filtro', prompt: 'En un modelo estrella, ¿hacia dónde viajan normalmente los filtros?', opts: ['De la tabla de hechos a las dimensiones', 'De las dimensiones a la tabla de hechos', 'En ambas direcciones siempre', 'No viajan: cada tabla se filtra sola'], a: 1, why: 'Del lado "uno" (la dimensión) al lado "muchos" (los hechos). Ambas direcciones es una excepción para casos concretos, no la regla.' },
      { id: 'x24', lvl: 0, d: 3, t: 'mc', title: 'Tiempo sin calendario', prompt: 'TOTALYTD da resultados raros. Usas la columna Fecha de la tabla de Ventas. ¿Qué cambias primero?', opts: ['Uso SUMX en lugar de SUM', 'Creo una tabla de calendario con un día por fila, la relaciono con Ventas y la marco como tabla de fechas', 'Activo ambas direcciones en la relación', 'Cambio TOTALYTD por TOTALMTD'], a: 1, why: 'Las funciones de tiempo necesitan una tabla de fechas completa, sin huecos. La tabla de hechos solo tiene los días con ventas.' },
      { id: 'x25', lvl: 0, d: 3, t: 'mc', title: 'FIXED en Tableau', prompt: 'Filtras Región = Norte (filtro de dimensión) y divides entre { FIXED : SUM([Ventas]) }. ¿Qué total usa el denominador?', opts: ['El del Norte', 'El de todas las regiones', 'Ninguno: da error', 'El de la región con más ventas'], a: 1, why: 'FIXED se calcula antes de los filtros de dimensión, así que los ignora. Para que respete el filtro, conviértelo en filtro de contexto.' }
    );
  }
})();

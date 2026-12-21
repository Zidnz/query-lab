/* "Ve cómo piensa" para Python, Análisis e Inglés. Mismo lenguaje visual que el laboratorio de SQL.
   Usa el motor puro de think-engine.js y utilidades globales de la app (esc, hl, speak). */
(function () {
  'use strict';
  const T = window.THINKE;
  const q = (r, s) => r.querySelector(s), qa = (r, s) => Array.from(r.querySelectorAll(s));
  const E = s => (typeof esc === 'function' ? esc(s) : String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  const H = (s, l) => (typeof hl === 'function' ? hl(s, l) : E(s));
  const kick = t => `<span class="lb-kick">${t}</span>`;
  const callout = (tone, head, text) => `<div class="lb-call ${tone}"><b>${head}</b><p>${text}</p></div>`;
  const code = (s, l) => `<pre class="code lb-code">${H(s, l || 'py')}</pre>`;
  const src = html => `<p class="th-src"><b>De dónde sale:</b> ${html}</p>`;
  const a = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
  const pct = v => Math.round(v * 100) + '%';
  function seg(items, cur, name, id) {
    const i = Math.max(0, items.findIndex(x => x[0] === cur));
    return `<div class="lb-seg"${id ? ` id="${id}"` : ''} role="group" aria-label="${name}" style="--n:${items.length};--idx:${i}">${items.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
  }
  function bindSeg(el, fn) {
    el.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-k]'); if (!b) return;
      const bs = qa(el, 'button'); bs.forEach(x => x.setAttribute('aria-pressed', x === b)); el.style.setProperty('--idx', bs.indexOf(b)); fn(b.dataset.k);
    });
  }
  function mini(name, color, cols, rows, o) {
    o = o || {};
    return `<div class="lb-mt ${o.cls || ''}"><div class="lb-mth" style="--tc:${color}">${E(name)}</div>
      <div class="lb-mtr h" style="${o.grid ? 'grid-template-columns:' + o.grid : ''}">${cols.map(c => `<span>${E(c)}</span>`).join('')}</div>
      ${rows.map((r, i) => `<div class="lb-mtr ${o.rowCls ? o.rowCls(r, i) : ''}" style="${o.grid ? 'grid-template-columns:' + o.grid : ''}">${r.map(v => `<span class="${typeof v === 'number' ? 'n' : ''}">${v === true ? '<b class="t">True</b>' : v === false ? '<b class="f">False</b>' : E(v)}</span>`).join('')}</div>`).join('')}</div>`;
  }
  const C = { py: 'var(--py)', an: 'var(--an)', en: 'var(--en)', sql: 'var(--sql)' };
  const GC = { Norte: '#0b9bd0', Sur: '#d4409b', Centro: '#e0a030', Ene: '#0b9bd0', Feb: '#d4409b', Mar: '#e0a030' };

  /* =====================================================================
     PYTHON
     ===================================================================== */
  function pyNames(root) {
    const st = { p: 'alias', i: 0 };
    root.innerHTML = `${kick('PYTHON · NOMBRES Y VALORES')}<h2>Una variable es una etiqueta, no una caja</h2>
      <p class="lb-lead">En Python, <code>b = a</code> no copia nada: pega una segunda etiqueta al mismo valor. Avanza línea por línea y mira a qué apunta cada nombre.</p>
      ${seg(Object.keys(T.NAME_PROGRAMS).map(k => [k, T.NAME_PROGRAMS[k].label]), st.p, 'Programa', 'thNP')}
      <div class="th-names"><div><pre class="code lb-code th-lines" id="thNL"></pre>
        <div class="lb-acts"><button type="button" class="lb-ghost" id="thNPrev">Anterior</button><button type="button" class="lb-ghost" id="thNNext">Siguiente</button></div></div>
        <div class="th-ndia"><div id="thND"></div><p class="th-note" id="thNN" aria-live="polite"></p></div></div>
      ${callout('warn', 'La trampa', 'Pasar una lista a una función no la copia: el parámetro es otro nombre para tu misma lista. Si la función hace <code>append</code>, tu lista cambia afuera. Si no quieres eso, usa <code>.copy()</code>. En pandas pasa lo mismo: usa <code>df.copy()</code> antes de modificar un recorte.')}
      ${src(`Ned Batchelder, ${a('https://nedbatchelder.com/text/names1.html', 'Python Names and Values')} (charla de PyCon 2015, con texto y diagramas). Para ver tu propio código así, paso a paso: ${a('https://pythontutor.com', 'Python Tutor')}, de Philip Guo.`)}`;
    const L = q(root, '#thNL'), D = q(root, '#thND'), N = q(root, '#thNN');
    function draw() {
      const prog = T.NAME_PROGRAMS[st.p], frames = T.runNames(prog.lines), f = frames[st.i];
      L.innerHTML = prog.lines.map((ln, i) => `<span class="th-ln${i === st.i ? ' on' : i < st.i ? ' done' : ''}">${H(ln, 'py')}</span>`).join('');
      const ids = Object.keys(f.objs), names = Object.keys(f.names);
      const rowH = 64, H0 = Math.max(names.length, ids.length) * rowH + 20, oy = {};
      ids.forEach((id, k) => { oy[id] = 20 + k * rowH; });
      const obj = id => { const o = f.objs[id], y = oy[id];
        if (o.type === 'int') return `<rect class="th-ob" x="210" y="${y}" width="70" height="40" rx="10"/><text class="th-ov" x="245" y="${y + 26}" text-anchor="middle">${o.val}</text>`;
        const w = Math.max(1, o.val.length) * 38; return `<rect class="th-ob" x="210" y="${y}" width="${w}" height="40" rx="10"/>${o.val.map((v, j) => `${j ? `<line class="th-sep" x1="${210 + j * 38}" y1="${y + 6}" x2="${210 + j * 38}" y2="${y + 34}"/>` : ''}<text class="th-ov" x="${229 + j * 38}" y="${y + 26}" text-anchor="middle">${v}</text>`).join('')}<text class="th-ot" x="210" y="${y - 5}">list</text>`;
      };
      D.innerHTML = `<svg class="th-svg" viewBox="0 0 380 ${H0}" role="img" aria-label="Nombres y valores">
        <defs><marker id="thArr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1L9,5L0,9z" fill="currentColor"/></marker></defs>
        ${names.map((n, k) => { const y = 20 + k * rowH, ty = oy[f.names[n]] + 20; return `<g class="th-tag"><rect x="10" y="${y + 4}" width="74" height="32" rx="16"/><text x="47" y="${y + 25}" text-anchor="middle">${n}</text></g><path class="th-arrow" d="M84,${y + 20} C150,${y + 20} 150,${ty} 206,${ty}" marker-end="url(#thArr)"/>`; }).join('')}
        ${ids.map(obj).join('')}</svg>`;
      N.textContent = `Línea ${st.i + 1}: ${f.note}`;
      q(root, '#thNPrev').disabled = st.i === 0; q(root, '#thNNext').disabled = st.i === prog.lines.length - 1;
    }
    bindSeg(q(root, '#thNP'), k => { st.p = k; st.i = 0; draw(); });
    q(root, '#thNPrev').onclick = () => { st.i--; draw(); };
    q(root, '#thNNext').onclick = () => { st.i++; draw(); };
    draw();
  }

  function pyMask(root) {
    const st = { op: '>', v: 60 };
    root.innerHTML = `${kick('PYTHON · PANDAS')}<h2>Piensa en columnas, no en filas</h2>
      <p class="lb-lead">En pandas no recorres la tabla con <code>for</code>. Escribes una condición sobre la columna completa, pandas la evalúa en todas las filas a la vez y te regresa una columna de True y False: la máscara. Con ella filtras.</p>
      <div class="th-ctl">${seg([['>', 'mayor que'], ['<', 'menor que']], st.op, 'Operador', 'thMO')}
        <label class="th-range">importe <b id="thMV">${st.v}</b><input type="range" min="0" max="130" step="5" value="${st.v}" id="thMR" aria-label="Umbral"></label></div>
      <div class="lb-two"><div id="thMT"></div><div id="thMC"></div></div>
      ${callout('warn', 'La trampa', 'Para combinar condiciones, pandas usa <code>&amp;</code> y <code>|</code>, no <code>and</code> y <code>or</code>, y cada condición va entre paréntesis: <code>df[(df["importe"] &gt; 60) | (df["region"] == "Sur")]</code>. Sin paréntesis, Python evalúa en otro orden y falla.')}
      ${src(`la documentación de pandas, ${a('https://pandas.pydata.org/docs/getting_started/comparison/comparison_with_sql.html', 'Comparison with SQL')}, que traduce WHERE a "boolean indexing".`)}`;
    function draw() {
      const m = T.mask(T.VENTAS, 'importe', st.op, st.v), n = m.filter(Boolean).length;
      q(root, '#thMV').textContent = st.v;
      q(root, '#thMT').innerHTML = mini('df', C.py, ['id', 'region', 'importe', 'máscara'], T.VENTAS.map((r, i) => [r.id, r.region, r.importe, m[i]]), { rowCls: (r, i) => m[i] ? 'th-keep' : 'th-drop' });
      q(root, '#thMC').innerHTML = `<div class="th-kpi"><b>${n}</b><span>de ${T.VENTAS.length} filas pasan</span></div>
        ${code(`mascara = df["importe"] ${st.op} ${st.v}\ndf[mascara]`)}<p class="th-eq">Lo mismo en SQL</p>${code(`SELECT * FROM df\nWHERE importe ${st.op} ${st.v};`, 'sql')}`;
    }
    bindSeg(q(root, '#thMO'), k => { st.op = k; draw(); });
    q(root, '#thMR').addEventListener('input', e => { st.v = +e.target.value; draw(); });
    draw();
  }

  function pyGroup(root) {
    const st = { key: 'region', agg: 'sum', stage: 2 };
    root.innerHTML = `${kick('PYTHON · SPLIT-APPLY-COMBINE')}<h2>Dividir, aplicar, combinar</h2>
      <p class="lb-lead">Casi todo resumen de datos tiene tres pasos: partes la tabla en grupos, calculas algo en cada grupo por separado y juntas los resultados. Es el GROUP BY de SQL, la tabla dinámica de Excel y el <code>groupby</code> de pandas.</p>
      <div class="th-ctl">${seg([['region', 'Por región'], ['mes', 'Por mes']], st.key, 'Agrupar por', 'thGK')}${seg([['sum', 'Suma'], ['mean', 'Promedio'], ['count', 'Conteo'], ['max', 'Máximo']], st.agg, 'Función', 'thGA')}</div>
      ${seg([['0', '1. Dividir'], ['1', '2. Aplicar'], ['2', '3. Combinar']], String(st.stage), 'Paso', 'thGS')}
      <div class="th-sac" id="thGV"></div><div class="lb-two"><div id="thGP"></div><div id="thGQ"></div></div>
      ${callout('warn', 'La trampa', 'En pandas, <code>count()</code> cuenta solo los valores no vacíos de cada columna; <code>size()</code> cuenta filas. Si tu columna tiene NaN, darán números distintos. Es la misma diferencia que entre <code>COUNT(columna)</code> y <code>COUNT(*)</code>.')}
      ${src(`Hadley Wickham, ${a('https://www.jstatsoft.org/v40/i01', 'The Split-Apply-Combine Strategy for Data Analysis')} (Journal of Statistical Software, 2011). El paper nombra el patrón y lo conecta con el GROUP BY de SQL y las tablas dinámicas.`)}`;
    function draw() {
      const g = T.groupBy(T.VENTAS, st.key, 'importe', st.agg), ag = T.AGGS[st.agg];
      q(root, '#thGV').innerHTML = `<div class="th-col${st.stage === 0 ? ' on' : ''}"><h4>Dividir</h4>${g.split.map(s => `<div class="th-grp" style="--gc:${GC[s.key]}"><b>${s.key}</b>${s.rows.map(r => `<span>${r.importe}</span>`).join('')}</div>`).join('')}</div>
        <div class="th-arr" aria-hidden="true"></div>
        <div class="th-col${st.stage === 1 ? ' on' : ''}"><h4>Aplicar ${ag.py}</h4>${g.combined.map(c => `<div class="th-grp" style="--gc:${GC[c.key]}"><b>${c.key}</b><em>${c.value}</em></div>`).join('')}</div>
        <div class="th-arr" aria-hidden="true"></div>
        <div class="th-col${st.stage === 2 ? ' on' : ''}"><h4>Combinar</h4>${mini('resultado', C.py, [st.key, st.agg], g.combined.map(c => [c.key, c.value]))}</div>`;
      q(root, '#thGP').innerHTML = code(`df.groupby("${st.key}")["importe"].${ag.py}`);
      q(root, '#thGQ').innerHTML = code(`SELECT ${st.key}, ${ag.sql}(importe)\nFROM df\nGROUP BY ${st.key};`, 'sql');
    }
    bindSeg(q(root, '#thGK'), k => { st.key = k; draw(); });
    bindSeg(q(root, '#thGA'), k => { st.agg = k; draw(); });
    bindSeg(q(root, '#thGS'), k => { st.stage = +k; draw(); });
    draw();
  }

  function pyTidy(root) {
    const st = { f: 'wide' };
    root.innerHTML = `${kick('PYTHON · DATOS ORDENADOS')}<h2>Ancho para leer, largo para analizar</h2>
      <p class="lb-lead">Un reporte con un mes por columna se lee bien, pero cuesta analizarlo. En formato largo cada fila es una observación y cada columna una variable: así funcionan <code>groupby</code>, las gráficas y los modelos.</p>
      ${seg([['wide', 'Ancho (reporte)'], ['long', 'Largo (ordenado)']], st.f, 'Formato', 'thTF')}
      <div class="lb-two"><div id="thTT"></div><div id="thTC"></div></div>
      ${callout('info', 'Ya lo has hecho', 'En Power Query esto es "Anular dinamización de columnas" y el camino inverso es "Columna dinámica". Las tablas de hechos de un esquema estrella van en formato largo.')}
      ${src(`Hadley Wickham, "Tidy Data" (Journal of Statistical Software, 2014), y el capítulo ${a('https://r4ds.hadley.nz/data-tidy.html', 'Data tidying')} de R for Data Science (2.ª ed.). En pandas: <code>melt</code> y <code>pivot</code>.`)}`;
    const L = T.melt(T.WIDE, 'region', ['Ene', 'Feb', 'Mar'], 'mes', 'importe');
    function draw() {
      q(root, '#thTT').innerHTML = st.f === 'wide'
        ? mini('reporte', C.py, ['region', 'Ene', 'Feb', 'Mar'], T.WIDE.map(r => [r.region, r.Ene, r.Feb, r.Mar]))
        : mini('ordenado', C.py, ['region', 'mes', 'importe'], L.map(r => [r.region, r.mes, r.importe]), { rowCls: r => 'th-m' + r[1] });
      q(root, '#thTC').innerHTML = st.f === 'wide'
        ? `<div class="th-kpi"><b>3 × 4</b><span>una fila por región, un mes por columna</span></div>${code('largo = df.melt(id_vars="region",\n               var_name="mes",\n               value_name="importe")')}`
        : `<div class="th-kpi"><b>9 × 3</b><span>una fila por región y mes</span></div>${code('ancho = largo.pivot(index="region",\n                    columns="mes",\n                    values="importe")')}<p class="th-eq">Ahora sí: total por mes</p>${code('largo.groupby("mes")["importe"].sum()')}`;
    }
    bindSeg(q(root, '#thTF'), k => { st.f = k; draw(); });
    draw();
  }

  const SQLPD = [
    ['select', 'SELECT columnas', 'SELECT region, importe\nFROM df;', 'df[["region", "importe"]]', 'Doble corchete: le pasas una lista de columnas.'],
    ['where', 'WHERE', "SELECT * FROM df\nWHERE region = 'Sur';", 'df[df["region"] == "Sur"]', 'La condición produce una máscara de True/False.'],
    ['or', 'WHERE con OR', "SELECT * FROM df\nWHERE importe > 60 OR region = 'Sur';", 'df[(df["importe"] > 60) | (df["region"] == "Sur")]', '| en vez de OR y paréntesis en cada condición.'],
    ['null', 'IS NOT NULL', 'SELECT * FROM df\nWHERE importe IS NOT NULL;', 'df[df["importe"].notna()]', 'NULL en SQL es NaN en pandas.'],
    ['group', 'GROUP BY + COUNT(*)', 'SELECT region, COUNT(*)\nFROM df GROUP BY region;', 'df.groupby("region").size()', 'size() cuenta filas como COUNT(*); count() ignora NaN.'],
    ['order', 'ORDER BY + LIMIT', 'SELECT * FROM df\nORDER BY importe DESC\nLIMIT 3;', 'df.nlargest(3, "importe")\n# o: df.sort_values("importe", ascending=False).head(3)', 'nlargest dice la intención en una palabra.'],
    ['calc', 'Columna calculada', 'SELECT *, importe * 1.16 AS con_iva\nFROM df;', 'df.assign(con_iva=df["importe"] * 1.16)', 'assign regresa una tabla nueva; no modifica df.'],
    ['left', 'LEFT JOIN', 'SELECT *\nFROM ventas v\nLEFT JOIN clientes c\n  ON v.id_cliente = c.id;', 'ventas.merge(clientes, how="left",\n             left_on="id_cliente", right_on="id")', 'Ojo: merge empareja llaves vacías entre sí y SQL no. Limpia los NaN de las llaves antes.'],
    ['union', 'UNION ALL', 'SELECT * FROM ene\nUNION ALL\nSELECT * FROM feb;', 'pd.concat([ene, feb])', 'Para UNION (sin duplicados), agrega .drop_duplicates().']
  ];
  function pyTranslate(root) {
    root.innerHTML = `${kick('PYTHON · DE SQL A PANDAS')}<h2>Ya sabes pandas, solo en otro idioma</h2>
      <p class="lb-lead">Cada cláusula de SQL tiene su equivalente. Toca una y compara. Las notas marcan dónde se parecen y dónde no.</p>
      <div class="th-chips" id="thXC">${SQLPD.map((r, i) => `<button type="button" class="lb-ghost" data-i="${i}" aria-pressed="${i === 0}">${r[1]}</button>`).join('')}</div>
      <div class="lb-two th-x"><div><p class="th-eq">SQL</p><div id="thXS"></div></div><div><p class="th-eq">pandas</p><div id="thXP"></div></div></div><div id="thXN"></div>
      ${src(`la documentación oficial de pandas, ${a('https://pandas.pydata.org/docs/getting_started/comparison/comparison_with_sql.html', 'Comparison with SQL')}. La advertencia sobre llaves vacías en <code>merge</code> está ahí mismo.`)}`;
    const show = i => { const r = SQLPD[i]; q(root, '#thXS').innerHTML = code(r[2], 'sql'); q(root, '#thXP').innerHTML = code(r[3]); q(root, '#thXN').innerHTML = callout(r[0] === 'left' ? 'warn' : 'info', r[0] === 'left' ? 'La trampa' : 'Fíjate', r[4]); qa(root, '#thXC button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i)); };
    q(root, '#thXC').addEventListener('click', ev => { const b = ev.target.closest('[data-i]'); if (b) show(+b.dataset.i); });
    show(0);
  }

  const IDIOMS = [
    ['Índices a mano', 'colores = ["rojo", "verde", "azul"]\nfor i in range(len(colores)):\n    print(i, colores[i])', 'for i, color in enumerate(colores):\n    print(i, color)', 'Si estás manejando índices a mano, casi siempre hay una forma más directa.'],
    ['Dos listas a la vez', 'for i in range(min(len(nombres), len(montos))):\n    print(nombres[i], montos[i])', 'for nombre, monto in zip(nombres, montos):\n    print(nombre, monto)', 'zip recorre varias colecciones en paralelo.'],
    ['Contar', 'conteo = {}\nfor r in regiones:\n    if r not in conteo:\n        conteo[r] = 0\n    conteo[r] += 1', 'conteo = {}\nfor r in regiones:\n    conteo[r] = conteo.get(r, 0) + 1\n# o: from collections import Counter', 'get con valor por defecto evita el if.'],
    ['Unir texto', 's = nombres[0]\nfor n in nombres[1:]:\n    s += ", " + n', 's = ", ".join(nombres)', 'join arma la cadena de una vez.'],
    ['Desempacar', 'nombre = fila[0]\nregion = fila[1]\nmonto = fila[2]', 'nombre, region, monto = fila', 'Un nombre por pieza, en una línea.']
  ];
  function pyIdioms(root) {
    const st = { i: 0, after: false };
    root.innerHTML = `${kick('PYTHON · ESTILO')}<h2>Cuando veas esto, escribe aquello</h2>
      <p class="lb-lead">Python premia leer el código como una frase. Estas transformaciones vienen de una charla clásica; cada una quita ruido sin cambiar el resultado.</p>
      <div class="th-chips" id="thIC">${IDIOMS.map((r, i) => `<button type="button" class="lb-ghost" data-i="${i}" aria-pressed="${i === 0}">${r[0]}</button>`).join('')}</div>
      ${seg([['0', 'Antes'], ['1', 'Después']], '0', 'Versión', 'thIS')}<div id="thIV"></div>
      <div class="th-zen"><b>Del Zen de Python</b> <span>(escribe <code>import this</code>)</span>
        <ul><li>Beautiful is better than ugly.</li><li>Explicit is better than implicit.</li><li>Simple is better than complex.</li><li>Readability counts.</li></ul></div>
      ${src(`Raymond Hettinger, ${a('https://speakerdeck.com/pyconslides/transforming-code-into-beautiful-idiomatic-python-by-raymond-hettinger-1', 'Transforming Code into Beautiful, Idiomatic Python')} (PyCon 2013). El Zen es el ${a('https://peps.python.org/pep-0020/', 'PEP 20')}, de Tim Peters.`)}`;
    const draw = () => { const r = IDIOMS[st.i]; q(root, '#thIV').innerHTML = code(st.after ? r[2] : r[1]) + (st.after ? callout('good', 'Por qué', r[3]) : ''); qa(root, '#thIC button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === st.i)); };
    q(root, '#thIC').addEventListener('click', ev => { const b = ev.target.closest('[data-i]'); if (b) { st.i = +b.dataset.i; draw(); } });
    bindSeg(q(root, '#thIS'), k => { st.after = k === '1'; draw(); });
    draw();
  }

  /* =====================================================================
     ANÁLISIS
     ===================================================================== */
  const ANS_NOTE = { I: 'Una relación lineal con ruido: lo que la recta promete.', II: 'Una curva perfecta. La recta no sirve: hace falta otro modelo.', III: 'Una recta exacta con un solo punto atípico que la inclina.', IV: 'No hay relación: un único punto extremo fabrica toda la correlación.' };
  function anAnscombe(root) {
    const st = { k: 'I' };
    root.innerHTML = `${kick('ANÁLISIS · GRAFICA PRIMERO')}<h2>Mismos números, otra historia</h2>
      <p class="lb-lead">Cuatro tablas de 11 puntos. Misma media, misma varianza, misma correlación y la misma recta de regresión. Cambia de tabla: los números de la derecha casi no se mueven, el dibujo sí.</p>
      ${seg([['I', 'Tabla I'], ['II', 'Tabla II'], ['III', 'Tabla III'], ['IV', 'Tabla IV']], st.k, 'Tabla', 'thAK')}
      <div class="lb-two"><div id="thAP"></div><div id="thAS"></div></div>
      ${callout('info', 'Versión 2017', 'Justin Matejka y George Fitzmaurice (Autodesk) llevaron la idea más lejos: 13 conjuntos con las mismas estadísticas a dos decimales, uno con forma de dinosaurio. Se llama Datasaurus Dozen.')}
      ${src(`F. J. Anscombe, "Graphs in Statistical Analysis" (The American Statistician, 1973). Datos reales del artículo; los cálculos se hacen aquí mismo. Datasaurus: ${a('https://www.research.autodesk.com/publications/same-stats-different-graphs/', 'Same Stats, Different Graphs')} (CHI 2017).`)}`;
    function draw() {
      const d = T.ANSCOMBE[st.k], s = T.stats(d.x, d.y), W = 340, Hh = 240, px = x => 34 + (x - 2) / 18 * (W - 50), py = y => Hh - 28 - (y - 2) / 12 * (Hh - 44);
      q(root, '#thAP').innerHTML = `<svg class="th-svg th-plot" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Diagrama de dispersión tabla ${st.k}">
        ${[4, 8, 12].map(y => `<line class="th-grid" x1="34" x2="${W - 8}" y1="${py(y)}" y2="${py(y)}"/><text class="th-ax" x="28" y="${py(y) + 4}" text-anchor="end">${y}</text>`).join('')}
        ${[5, 10, 15, 20].map(x => `<text class="th-ax" x="${px(x)}" y="${Hh - 10}" text-anchor="middle">${x}</text>`).join('')}
        <line class="th-reg" x1="${px(3)}" y1="${py(s.intercept + s.slope * 3)}" x2="${px(20)}" y2="${py(s.intercept + s.slope * 20)}"/>
        ${d.x.map((x, i) => `<circle class="th-pt" cx="${px(x)}" cy="${py(d.y[i])}" r="6" style="--d:${i * 40}ms"/>`).join('')}</svg>
        <p class="th-note">${ANS_NOTE[st.k]}</p>`;
      const row = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
      q(root, '#thAS').innerHTML = `<div class="th-stats">${row('Media de x', s.mx.toFixed(2))}${row('Media de y', s.my.toFixed(2))}${row('Varianza de x', s.vx.toFixed(2))}${row('Varianza de y', s.vy.toFixed(2))}${row('Correlación', s.r.toFixed(3))}${row('Recta', 'y = ' + s.intercept.toFixed(2) + ' + ' + s.slope.toFixed(3) + 'x')}</div>
        ${code(`df.groupby("tabla")[["x", "y"]].agg(["mean", "var"])\ndf.groupby("tabla")[["x", "y"]].corr()`)}`;
    }
    bindSeg(q(root, '#thAK'), k => { st.k = k; draw(); });
    draw();
  }

  function anSimpson(root) {
    const st = { v: 'total', guess: null }, S = T.simpson();
    root.innerHTML = `${kick('ANÁLISIS · PARADOJA DE SIMPSON')}<h2>El total puede mentir</h2>
      <p class="lb-lead">Un estudio comparó dos tratamientos para cálculos renales, con 350 pacientes cada uno. Antes de abrir los datos: ¿cuál elegirías?</p>
      <div class="lb-acts" id="thSG"><button type="button" class="lb-ghost" data-g="A">${T.SIMPSON.A.name}</button><button type="button" class="lb-ghost" data-g="B">${T.SIMPSON.B.name}</button></div>
      <div id="thSR" hidden>${seg([['total', 'Total'], ['size', 'Por tamaño del cálculo']], st.v, 'Vista', 'thSV')}<div class="lb-two"><div id="thSB"></div><div id="thSE"></div></div></div>
      ${src(`Charig y otros, "Comparison of treatment of renal calculi..." (${a('https://pubmed.ncbi.nlm.nih.gov/3083922/', 'BMJ, 1986')}). Es el ejemplo clásico de la paradoja en los libros de estadística; los conteos son los del estudio.`)}`;
    const bar = (label, vA, vB) => `<div class="th-bars"><h4>${label}</h4>${[['A', vA], ['B', vB]].map(([k, v]) => `<div class="th-bar th-${k}"><span>${T.SIMPSON[k].name}</span><i style="width:${v * 100}%"></i><b>${pct(v)}</b></div>`).join('')}</div>`;
    function draw() {
      const win = (x, y) => x > y ? 'A' : 'B';
      q(root, '#thSB').innerHTML = st.v === 'total' ? bar('Éxito total', S.total.A, S.total.B) : bar('Cálculos pequeños', S.small.A, S.small.B) + bar('Cálculos grandes', S.large.A, S.large.B);
      q(root, '#thSE').innerHTML = st.v === 'total'
        ? callout('info', 'En el total gana la percutánea', `${pct(S.total.B)} contra ${pct(S.total.A)}. Si te quedas aquí, elegirías la percutánea. Ahora separa por tamaño del cálculo.`)
        : callout('warn', 'Separado, gana la cirugía abierta en los dos grupos', `La cirugía abierta recibió ${T.SIMPSON.A.large[1]} de sus 350 casos con cálculos grandes, que son los difíciles; la percutánea solo ${T.SIMPSON.B.large[1]}. El tamaño del cálculo influye en el tratamiento que se elige y en el resultado: es una variable de confusión. El total mezcla grupos de tamaños distintos.`)
        + mini('pacientes', C.an, ['', 'pequeños', 'grandes'], [['Abierta', T.SIMPSON.A.small[1], T.SIMPSON.A.large[1]], ['Percutánea', T.SIMPSON.B.small[1], T.SIMPSON.B.large[1]]])
        + code('df.groupby(["tamano", "tratamiento"])["exito"].mean()') + (st.guess ? `<p class="th-note">Elegiste ${T.SIMPSON[st.guess].name.toLowerCase()}. ${st.guess === win(S.small.A, S.small.B) ? 'Coincide con lo que dicen los grupos.' : 'El total te habría llevado a esa respuesta.'}</p>` : '');
    }
    q(root, '#thSG').addEventListener('click', ev => { const b = ev.target.closest('[data-g]'); if (!b) return; st.guess = b.dataset.g; qa(root, '#thSG button').forEach(x => x.setAttribute('aria-pressed', x === b)); q(root, '#thSR').hidden = false; draw(); });
    bindSeg(q(root, '#thSV'), k => { st.v = k; draw(); });
  }

  const ZBOX = { motor: [[70, 92, 22, 26], [248, 92, 22, 26]], cabina: [[150, 18, 40, 28]], fuselaje: [[152, 50, 36, 150]], alas: [[30, 104, 112, 34], [198, 104, 112, 34]], cola: [[120, 206, 100, 24]] };
  function anWald(root) {
    const st = { all: false }, sim = T.survival(260, 11);
    root.innerHTML = `${kick('ANÁLISIS · SESGO DE SUPERVIVENCIA')}<h2>Mira también los datos que no llegaron</h2>
      <p class="lb-lead">Segunda Guerra Mundial: registran dónde reciben impactos los aviones que regresan para decidir dónde blindar. Los agujeros se juntan en alas y fuselaje. ¿Blindas ahí?</p>
      ${seg([['ret', 'Solo los que regresaron'], ['all', 'Todos, incluidos los derribados']], 'ret', 'Muestra', 'thWS')}
      <div class="lb-two"><div id="thWP"></div><div id="thWB"></div></div>
      ${callout('info', 'En tu trabajo', 'Una encuesta de satisfacción solo a clientes activos, un análisis de "qué tienen en común las empresas exitosas" o un modelo entrenado solo con créditos aprobados tienen el mismo problema: falta el grupo que salió de la muestra.')}
      ${src(`Abraham Wald trabajó en el Statistical Research Group de Columbia durante la guerra. La anécdota del blindaje es en parte leyenda: ${a('https://www.ams.org/publicoutreach/feature-column/fc-2016-06', 'Bill Casselman (AMS)')} revisa qué está documentado. Los datos de esta simulación son inventados; la lección es la misma.`)}`;
    function draw() {
      const list = st.all ? sim.planes : sim.returned, share = st.all ? sim.shareAll : sim.shareReturned;
      const dots = []; list.forEach((p, k) => p.hits.forEach(h => { const boxes = ZBOX[h.zone], b = boxes[Math.floor(h.u * boxes.length) % boxes.length]; dots.push(`<circle class="th-hit${p.lost ? ' lost' : ''}" cx="${(b[0] + 3 + h.u * (b[2] - 6)).toFixed(1)}" cy="${(b[1] + 3 + h.v * (b[3] - 6)).toFixed(1)}" r="2.6"/>`); }));
      q(root, '#thWP').innerHTML = `<svg class="th-svg th-plane" viewBox="0 0 340 240" role="img" aria-label="Impactos sobre el avión">
        <path class="th-pl" d="M170 14c12 0 20 14 20 34v56l120 14v20l-120 6v60l30 12v14h-100v-14l30-12v-60l-120-6v-20l120-14v-56c0-20 8-34 20-34z"/>
        <rect class="th-eng" x="70" y="92" width="22" height="26" rx="6"/><rect class="th-eng" x="248" y="92" width="22" height="26" rx="6"/>${dots.join('')}</svg>
        <p class="th-note">${list.length} aviones · ${dots.length} impactos${st.all ? ` · en rojo, los de ${sim.planes.length - sim.returned.length} aviones que no volvieron` : ''}</p>`;
      q(root, '#thWB').innerHTML = `<div class="th-bars"><h4>Parte de los impactos por zona</h4>${T.ZONES.map(z => `<div class="th-bar${z.id === 'motor' || z.id === 'cabina' ? ' th-hot' : ''}"><span>${z.name}</span><i style="width:${share[z.id] * 250}%"></i><b>${pct(share[z.id])}</b></div>`).join('')}</div>
        ${st.all ? callout('warn', 'La respuesta de Wald', 'Pocos agujeros en motores entre los que regresan no significa que no les peguen ahí: significa que los que reciben un impacto ahí no vuelven. Se blinda donde faltan agujeros.') : callout('info', 'Pregunta', '¿Qué zona blindarías con estos datos? Cambia a la muestra completa antes de contestar.')}`;
    }
    bindSeg(q(root, '#thWS'), k => { st.all = k === 'all'; draw(); });
    draw();
  }

  const CYCLE = [
    ['import', 'Importar', 'Traer los datos a un lugar donde puedas trabajarlos.', 'pd.read_csv, pd.read_excel, pd.read_sql', 'Conectar a la base y explorar el esquema.', 'Obtener datos, Power Query'],
    ['tidy', 'Ordenar', 'Una fila por observación y una columna por variable. Tipos correctos.', 'melt, pivot, astype, to_datetime', 'Normalizar tablas, CAST.', 'Anular dinamización, tipos de columna'],
    ['transform', 'Transformar', 'Filtrar, crear variables, resumir por grupo.', 'query, assign, groupby, merge', 'WHERE, GROUP BY, JOIN, CTE.', 'Columnas calculadas, medidas DAX'],
    ['visualize', 'Visualizar', 'Mirar antes de concluir: distribución, atípicos, relaciones.', 'matplotlib, seaborn, df.plot', 'Revisar conteos y extremos con consultas.', 'Visuales del reporte'],
    ['model', 'Modelar', 'Responder con precisión lo que la gráfica sugiere.', 'scikit-learn, statsmodels', 'Agregados como base del modelo.', 'Pronóstico, líneas de tendencia'],
    ['communicate', 'Comunicar', 'Contar la conclusión a quien decide, con lo mínimo necesario.', 'Jupyter, Quarto, una sola gráfica clara', 'La consulta que respalda el número.', 'Página del reporte con el mensaje']
  ];
  function anCycle(root) {
    const st = { k: 'import' };
    root.innerHTML = `${kick('ANÁLISIS · EL PROCESO')}<h2>El juego completo</h2>
      <p class="lb-lead">Un proyecto de datos no es una línea recta. Importas, ordenas y luego das vueltas entre transformar, visualizar y modelar hasta entender. Al final comunicas. Toca cada paso para ver con qué herramienta lo haces.</p>
      <div class="lb-two"><div id="thCD"></div><div id="thCI" aria-live="polite"></div></div>
      ${src(`Hadley Wickham, Mine Çetinkaya-Rundel y Garrett Grolemund, ${a('https://r4ds.hadley.nz/whole-game', 'R for Data Science (2.ª ed.), parte "Whole game"')}. El diagrama es el del libro; la columna de herramientas es mía.`)}`;
    const P = { import: [40, 110], tidy: [130, 110], transform: [230, 46], visualize: [310, 132], model: [230, 200], communicate: [380, 46] };
    function draw() {
      q(root, '#thCD').innerHTML = `<svg class="th-svg th-cyc" viewBox="0 0 440 250" role="img" aria-label="Ciclo de ciencia de datos">
        <rect class="th-und" x="190" y="18" width="170" height="214" rx="26"/><text class="th-ax" x="275" y="244" text-anchor="middle">Entender</text>
        <path class="th-flow" d="M70 110H98M162 110C190 110 196 70 206 58M262 54C292 62 304 88 306 104M302 158C292 186 276 196 262 200M206 196C186 178 186 90 206 64M346 54H350"/>
        ${CYCLE.map(([k, l]) => { const [x, y] = P[k]; return `<g class="th-node${st.k === k ? ' on' : ''}" data-k="${k}" tabindex="0" role="button" aria-label="${l}"><circle cx="${x}" cy="${y}" r="${k === 'transform' || k === 'model' ? 30 : 32}"/><text x="${x}" y="${y + 4}" text-anchor="middle">${l}</text></g>`; }).join('')}</svg>`;
      const c = CYCLE.find(r => r[0] === st.k);
      q(root, '#thCI').innerHTML = `<div class="th-card"><h3>${c[1]}</h3><p>${c[2]}</p><dl><dt>Python</dt><dd><code>${E(c[3])}</code></dd><dt>SQL</dt><dd>${c[4]}</dd><dt>Power BI</dt><dd>${c[5]}</dd></dl></div>`;
    }
    root.addEventListener('click', ev => { const g = ev.target.closest('.th-node'); if (g) { st.k = g.dataset.k; draw(); } });
    root.addEventListener('keydown', ev => { const g = ev.target.closest('.th-node'); if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); st.k = g.dataset.k; draw(); } });
    draw();
  }

  function anDeclutter(root) {
    const st = { i: 0 }, DATA = [['Norte', 205], ['Centro', 160], ['Occidente', 150], ['Sur', 92], ['Golfo', 140]];
    root.innerHTML = `${kick('ANÁLISIS · COMUNICAR')}<h2>Quita hasta que se vea el mensaje</h2>
      <p class="lb-lead">La misma gráfica en cinco pasos. Cada elemento que agregas le cuesta atención a quien la lee: si no ayuda a entender, estorba.</p>
      ${seg(T.DECLUTTER.map((d, i) => [String(i), String(i + 1)]), '0', 'Paso', 'thDS')}
      <div class="lb-two"><div id="thDC"></div><div id="thDT" aria-live="polite"></div></div>
      ${src(`Cole Nussbaumer Knaflic, ${a('https://www.storytellingwithdata.com/blog/2017/3/29/declutter-this-graph', 'Storytelling with Data')} (Wiley, 2015), capítulo 3: el desorden es tu enemigo.`)}`;
    function draw() {
      const i = st.i, W = 360, Hh = 250, max = 220, bw = 46, x0 = 40;
      const grid = i < 1, label = i >= 2, focus = i >= 3, title = i >= 4;
      const bars = DATA.map(([n, v], k) => { const x = x0 + k * 62, h = v / max * 170, y = 210 - h, hot = n === 'Sur';
        return `<rect class="th-b${focus ? (hot ? ' hot' : ' dim') : ''}${!focus && !label ? ' rainbow' : ''}" style="--k:${k}" x="${x}" y="${y}" width="${bw}" height="${h}" rx="${grid ? 0 : 6}"/>${label ? `<text class="th-bl${focus && !hot ? ' dim' : ''}" x="${x + bw / 2}" y="${y - 6}" text-anchor="middle">${v}</text>` : ''}<text class="th-ax" x="${x + bw / 2}" y="228" text-anchor="middle">${n}</text>`; }).join('');
      q(root, '#thDC').innerHTML = `<svg class="th-svg th-dc${grid ? ' boxed' : ''}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Gráfica de ventas por región, paso ${i + 1}">
        <text class="th-tt${title ? ' msg' : ''}" x="${title ? 12 : W / 2}" y="20" text-anchor="${title ? 'start' : 'middle'}">${title ? 'Sur es la única región bajo la meta de 120' : 'Ventas por región'}</text>
        ${grid ? [0, 50, 100, 150, 200].map(v => `<line class="th-grid" x1="34" x2="${W - 8}" y1="${210 - v / max * 170}" y2="${210 - v / max * 170}"/><text class="th-ax" x="30" y="${214 - v / max * 170}" text-anchor="end">${v}</text>`).join('') : ''}
        ${focus ? `<line class="th-goal" x1="34" x2="${W - 8}" y1="${210 - 120 / max * 170}" y2="${210 - 120 / max * 170}"/><text class="th-ax" x="${W - 8}" y="${204 - 120 / max * 170}" text-anchor="end">meta 120</text>` : ''}${bars}
        ${grid ? `<rect class="th-legend" x="${W - 98}" y="34" width="88" height="22" rx="4"/><text class="th-ax" x="${W - 54}" y="49" text-anchor="middle">Ventas (MXN)</text>` : ''}</svg>`;
      const d = T.DECLUTTER[i];
      q(root, '#thDT').innerHTML = `<div class="th-card"><span class="th-step">Paso ${i + 1} de 5</span><h3>${d.t}</h3><p>${d.d}</p></div>`;
    }
    bindSeg(q(root, '#thDS'), k => { st.i = +k; draw(); });
    draw();
  }

  /* =====================================================================
     INGLÉS
     ===================================================================== */
  const ROLE = { S: 'sujeto', V: 'verbo', O: 'objeto', O2: 'objeto', C: 'complemento', X: 'infinitivo', P: 'lugar', T: 'tiempo' };
  function enOrder(root) {
    const st = { i: 0, picked: [] };
    root.innerHTML = `${kick('INGLÉS · ORDEN')}<h2>En inglés el orden es la gramática</h2>
      <p class="lb-lead">En español puedes mover casi todo porque el verbo ya dice quién hace la acción. En inglés no: el orden sujeto, verbo, objeto carga el significado y el sujeto casi nunca falta. Arma la oración tocando las piezas.</p>
      ${seg(T.ORDER_ITEMS.map((x, i) => [String(i), String(i + 1)]), '0', 'Oración', 'thOS')}
      <div id="thOV"></div>
      ${callout('warn', 'La trampa', 'El español omite el sujeto ("Es importante", "Hay tres filas"). El inglés pone uno aunque no signifique nada: <b>It</b> is important, <b>There</b> are three rows. Y tiempo y lugar van al final: lugar primero, luego tiempo.')}
      ${src(`Michael Swan, <i>Practical English Usage</i> (Oxford), entradas sobre orden de palabras, <i>it</i> y <i>there</i>. Para practicar: Raymond Murphy, <i>English Grammar in Use</i> (Cambridge).`)}`;
    function draw(res) {
      const it = T.ORDER_ITEMS[st.i], left = it.chunks.map((c, k) => k).filter(k => st.picked.indexOf(k) < 0);
      const order = left.slice().sort((p, r) => ((p * 7 + st.i * 3) % 5) - ((r * 7 + st.i * 3) % 5));
      q(root, '#thOV').innerHTML = `<div class="th-es"><b>${E(it.es)}</b><span>También en español: ${it.esAlt.map(E).join(' · ')}</span></div>
        <div class="th-slot" aria-live="polite">${st.picked.length ? st.picked.map(k => `<button type="button" class="th-chunk r-${it.chunks[k][1]}" data-u="${k}">${E(it.chunks[k][0])}${res ? `<small>${ROLE[it.chunks[k][1]]}</small>` : ''}</button>`).join('') : '<span class="th-ph">Toca las piezas en orden</span>'}</div>
        <div class="th-pool">${order.map(k => `<button type="button" class="th-chunk" data-p="${k}">${E(it.chunks[k][0])}</button>`).join('')}</div>
        <div class="lb-acts"><button type="button" class="lb-ghost" id="thOC"${left.length ? ' disabled' : ''}>Comprobar</button><button type="button" class="lb-ghost" id="thOR">Reiniciar</button></div>
        ${res === true ? callout('good', 'Correcto', 'Esa es la oración. Fíjate en el papel de cada pieza.') : res === false ? callout('bad', 'Todavía no', 'Revisa dónde va el sujeto y deja lugar y tiempo al final. Respuesta: ' + E(it.ok[0]) + '.') : ''}`;
    }
    root.addEventListener('click', ev => {
      const p = ev.target.closest('[data-p]'), u = ev.target.closest('[data-u]');
      if (p) { st.picked.push(+p.dataset.p); draw(); }
      else if (u) { st.picked.splice(st.picked.indexOf(+u.dataset.u), 1); draw(); }
      else if (ev.target.id === 'thOC') { const it = T.ORDER_ITEMS[st.i]; draw(T.checkOrder(it, st.picked.map(k => it.chunks[k][0]))); }
      else if (ev.target.id === 'thOR') { st.picked = []; draw(); }
    });
    bindSeg(q(root, '#thOS'), k => { st.i = +k; st.picked = []; draw(); });
    draw();
  }

  function enRhythm(root) {
    const st = { i: 0 };
    root.innerHTML = `${kick('INGLÉS · RITMO')}<h2>Unas palabras pesan, otras casi desaparecen</h2>
      <p class="lb-lead">En una oración en inglés, las palabras que llevan el significado (sustantivos, verbos, adjetivos) se dicen fuertes y claras. Las de función (to, the, for, can) se reducen, muchas veces a una vocal neutra llamada schwa, /ə/. El español pronuncia cada sílaba con más parejo.</p>
      ${seg(T.RHYTHM.map((x, i) => [String(i), String(i + 1)]), '0', 'Oración', 'thRS')}
      <div class="th-rh" id="thRV"></div>
      <div class="lb-acts"><button type="button" class="lb-ghost" id="thRP">Escuchar</button><button type="button" class="lb-ghost" id="thRL">Escuchar lento</button></div>
      <div class="th-weak">${T.WEAK.map(([w, f]) => `<span><b>${w}</b> ${f}</span>`).join('')}</div>
      ${callout('info', 'Con matiz', 'Se suele decir que el inglés "marca el tiempo por acentos" y el español "por sílabas". La investigación fonética no encontró esa regularidad exacta en ninguno de los dos idiomas, así que tómalo como imagen, no como ley. Lo que sí es real y se oye es lo de arriba: palabras fuertes y formas débiles.')}
      ${src(`BBC Learning English, ${a('https://www.bbc.co.uk/learningenglish/english/features/pronunciation', "Tim's Pronunciation Workshop")} (formas débiles y schwa). Sobre el debate del ritmo: Peter Roach, <i>English Phonetics and Phonology</i> (Cambridge). La voz depende de tu navegador.`)}`;
    function draw() {
      const s = T.RHYTHM[st.i], m = T.stressMap(s), wk = Object.fromEntries(T.WEAK);
      q(root, '#thRV').innerHTML = m.map((w, k) => `<span class="th-w ${w.strong ? 'st' : 'wk'}" style="--d:${k * 60}ms">${E(w.w)}${!w.strong && wk[w.w.toLowerCase()] ? `<small>${wk[w.w.toLowerCase()]}</small>` : ''}</span>`).join('');
    }
    const say = rate => { const s = T.RHYTHM[st.i]; try { const sy = window.speechSynthesis; if (!sy) return; sy.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = 'en-US'; u.rate = rate; sy.speak(u); } catch (e) { } };
    q(root, '#thRP').onclick = () => say(1); q(root, '#thRL').onclick = () => say(0.6);
    if (!window.speechSynthesis) { q(root, '#thRP').hidden = q(root, '#thRL').hidden = true; }
    bindSeg(q(root, '#thRS'), k => { st.i = +k; draw(); });
    draw();
  }

  function enTime(root) {
    const st = { e: 'yesterday' };
    root.innerHTML = `${kick('INGLÉS · TIEMPO')}<h2>¿El periodo ya cerró o sigue abierto?</h2>
      <p class="lb-lead">La pregunta que decide entre pasado simple y present perfect no es "¿ya pasó?". Es "¿el periodo del que hablo sigue abierto hasta ahora?". Toca una expresión de tiempo.</p>
      <div class="th-chips" id="thTE">${T.TIME_EXPR.map(t => `<button type="button" class="lb-ghost" data-e="${E(t.e)}" aria-pressed="${t.e === st.e}">${E(t.e)}</button>`).join('')}</div>
      <div class="lb-two"><div id="thTL"></div><div id="thTX" aria-live="polite"></div></div>
      ${callout('warn', 'La trampa del español de México', 'Decimos "¿Ya comiste?" o "Nunca fui a Monterrey" en pretérito. En inglés, "ya", "nunca" y "todavía no" piden present perfect: <b>Have you eaten yet?</b>, <b>I have never been to Monterrey.</b>')}
      ${src(`Raymond Murphy, <i>English Grammar in Use</i> (Cambridge), unidades de present perfect contra past simple; Michael Swan, <i>Practical English Usage</i>.`)}`;
    const EX = { past: ['I checked the data', 'Did you send the report', 'past simple'], perfect: ['I have checked the data', 'Have you sent the report', 'present perfect'] };
    function draw() {
      const t = T.TIME_EXPR.find(x => x.e === st.e), k = t.open ? 'perfect' : 'past';
      q(root, '#thTL').innerHTML = `<svg class="th-svg th-tl" viewBox="0 0 360 140" role="img" aria-label="Línea del tiempo">
        <line class="th-axis" x1="16" x2="344" y1="80" y2="80"/><line class="th-now" x1="290" x2="290" y1="36" y2="110"/><text class="th-ax" x="290" y="128" text-anchor="middle">ahora</text>
        ${t.open ? `<rect class="th-per open" x="120" y="62" width="170" height="36" rx="10"/><text class="th-pt2" x="205" y="54" text-anchor="middle">${E(t.e)}</text>` : `<rect class="th-per" x="60" y="62" width="120" height="36" rx="10"/><text class="th-pt2" x="120" y="54" text-anchor="middle">${E(t.e)}</text><text class="th-ax" x="235" y="72" text-anchor="middle">cerrado</text>`}</svg>`;
      q(root, '#thTX').innerHTML = `<div class="th-card"><span class="th-step">${EX[k][2]}</span><h3>${EX[k][0]} ${E(t.e)}.</h3><p>${EX[k][1]} ${E(t.e)}?</p>${t.note ? `<p class="th-note">${E(t.note)}</p>` : ''}</div>`;
      qa(root, '#thTE button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === st.e));
    }
    q(root, '#thTE').addEventListener('click', ev => { const b = ev.target.closest('[data-e]'); if (b) { st.e = b.dataset.e; draw(); } });
    draw();
  }

  function enChunks(root) {
    const st = { i: 0, ok: 0, done: 0, order: T.COLLOC.map((c, k) => k).sort((p, r) => ((p * 5) % 16) - ((r * 5) % 16)) };
    root.innerHTML = `${kick('INGLÉS · BLOQUES')}<h2>Aprende la frase entera, no la palabra suelta</h2>
      <p class="lb-lead">"Hacer" se dice <i>make</i> o <i>do</i>, y ninguna regla lo resuelve del todo: se aprende en bloque. La gente fluida no arma cada frase palabra por palabra; recupera bloques completos. Elige el verbo.</p>
      <div id="thKV" aria-live="polite"></div>
      ${callout('info', 'Una guía, no una regla', 'Con <i>make</i> sueles crear o producir algo (a decision, money, a plan). Con <i>do</i>, haces una tarea o actividad (research, homework, your job). Las excepciones son justo las que hay que memorizar como bloque.')}
      ${src(`Michael Lewis, <i>The Lexical Approach</i> (1993), y Scott Thornbury, ${a('https://www.cambridgeenglish.org/Images/765399-learning-language-in-chunks.pdf', 'Learning language in chunks')} (Cambridge Papers in ELT, 2019). Para comprobar una combinación: el ${a('https://dictionary.cambridge.org/', 'Cambridge Dictionary')} muestra ejemplos reales.`)}`;
    function draw(res) {
      if (st.i >= st.order.length) { q(root, '#thKV').innerHTML = `<div class="th-card"><h3>${st.ok} de ${st.done}</h3><p>Repasa los que fallaste diciendo la frase completa en voz alta.</p><div class="lb-acts"><button type="button" class="lb-ghost" id="thKR">Otra vez</button></div></div>`; return; }
      const c = T.COLLOC[st.order[st.i]];
      q(root, '#thKV').innerHTML = `<div class="th-kq"><span class="th-step">${st.i + 1} de ${T.COLLOC.length} · ${st.ok} correctas</span>
        <div class="th-kw"><span class="th-gap">${res ? c[1] : '____'}</span> ${E(c[0])}</div>
        ${res ? '' : `<div class="lb-acts"><button type="button" class="lb-ghost" data-v="make">make</button><button type="button" class="lb-ghost" data-v="do">do</button></div>`}
        ${res ? callout(res === 'ok' ? 'good' : 'bad', res === 'ok' ? 'Bien' : 'Es ' + c[1], `<b>${c[1]} ${E(c[0])}</b>`) + '<div class="lb-acts"><button type="button" class="lb-ghost" id="thKN">Siguiente</button></div>' : ''}</div>`;
    }
    root.addEventListener('click', ev => {
      const v = ev.target.closest('[data-v]');
      if (v) { const c = T.COLLOC[st.order[st.i]], good = v.dataset.v === c[1]; st.done++; if (good) st.ok++; draw(good ? 'ok' : 'no'); }
      else if (ev.target.id === 'thKN') { st.i++; draw(); }
      else if (ev.target.id === 'thKR') { st.i = 0; st.ok = 0; st.done = 0; draw(); }
    });
    draw();
  }

  function enSpacing(root) {
    const st = { r: [1, 3, 7, 15] }, OPTS = [1, 2, 3, 4, 7, 8, 15, 16];
    root.innerHTML = `${kick('INGLÉS · MEMORIA')}<h2>Repasar justo antes de olvidar</h2>
      <p class="lb-lead">Lo que estudias una vez se olvida rápido. Cada repaso espaciado hace que lo siguiente se olvide más lento. Elige en qué días repasas y mira cómo cambia la curva.</p>
      <div class="th-chips" id="thPC">${OPTS.map(d => `<button type="button" class="lb-ghost" data-d="${d}" aria-pressed="${st.r.indexOf(d) >= 0}">día ${d}</button>`).join('')}</div>
      <div id="thPV"></div>
      <div class="lb-acts"><button type="button" class="lb-ghost" id="thPG">Ir a Vocabulario</button></div>
      ${callout('info', 'Con matiz', 'La curva es un modelo simple para ilustrar la idea, no una medición tuya. Lo que sí está bien respaldado es el efecto: repasar espaciado retiene más que repasar todo de golpe. La pestaña Vocabulario usa intervalos de 1, 2, 4, 8 y 16 días.')}
      ${src(`Cepeda y otros, ${a('https://pubmed.ncbi.nlm.nih.gov/16719566/', '"Distributed practice in verbal recall tasks"')} (Psychological Bulletin, 2006): metaanálisis de 317 experimentos. La idea de la curva del olvido viene de Hermann Ebbinghaus (1885).`)}`;
    function draw() {
      const W = 360, Hh = 200, D = 30, x = t => 30 + t / D * (W - 44), y = v => 170 - v * 150;
      const path = pts => 'M' + pts.map(([t, v]) => x(t).toFixed(1) + ',' + y(v).toFixed(1)).join('L');
      const r0 = T.retention(D, []), r1 = T.retention(D, st.r), end = r1[r1.length - 1][1];
      q(root, '#thPV').innerHTML = `<svg class="th-svg th-cur" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Curva de retención">
        ${[0, .5, 1].map(v => `<line class="th-grid" x1="30" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}"/><text class="th-ax" x="24" y="${y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('')}
        ${[0, 10, 20, 30].map(t => `<text class="th-ax" x="${x(t)}" y="190" text-anchor="middle">día ${t}</text>`).join('')}
        <path class="th-c0" d="${path(r0)}"/><path class="th-c1" d="${path(r1)}"/>
        ${st.r.map(d => `<circle class="th-rv" cx="${x(d)}" cy="${y(1)}" r="5"/>`).join('')}</svg>
        <p class="th-note">Día 30: sin repasos, casi nada. Con ${st.r.length} repaso${st.r.length === 1 ? '' : 's'}, el modelo conserva ${pct(end)}.</p>`;
      qa(root, '#thPC button').forEach(b => b.setAttribute('aria-pressed', st.r.indexOf(+b.dataset.d) >= 0));
    }
    q(root, '#thPC').addEventListener('click', ev => { const b = ev.target.closest('[data-d]'); if (!b) return; const d = +b.dataset.d, k = st.r.indexOf(d); if (k >= 0) st.r.splice(k, 1); else st.r.push(d); st.r.sort((p, r) => p - r); draw(); });
    q(root, '#thPG').onclick = () => { const t = document.querySelector('.tab[data-lv="11"]'); if (t) t.click(); };
    draw();
  }

  /* =====================================================================
     FUENTES
     ===================================================================== */
  const SOURCES = {
    py: [
      ['Charla', 'Python Names and Values', 'Ned Batchelder · PyCon 2015', 'Por qué asignar nunca copia y cuándo una lista cambia "sola".', 'https://nedbatchelder.com/text/names1.html'],
      ['Herramienta', 'Python Tutor', 'Philip Guo', 'Pega tu código y míralo correr paso a paso, con nombres y valores dibujados.', 'https://pythontutor.com'],
      ['Charla', 'Transforming Code into Beautiful, Idiomatic Python', 'Raymond Hettinger · PyCon 2013', 'Patrones de "cuando veas esto, haz aquello".', 'https://speakerdeck.com/pyconslides/transforming-code-into-beautiful-idiomatic-python-by-raymond-hettinger-1'],
      ['Documentación', 'Comparison with SQL', 'pandas', 'La tabla de traducción SQL a pandas, con las diferencias finas.', 'https://pandas.pydata.org/docs/getting_started/comparison/comparison_with_sql.html'],
      ['Artículo', 'The Split-Apply-Combine Strategy for Data Analysis', 'Hadley Wickham · JSS 2011', 'El patrón detrás de groupby, GROUP BY y las tablas dinámicas.', 'https://www.jstatsoft.org/v40/i01'],
      ['Documentación', 'El tutorial oficial de Python', 'python.org', 'La referencia para estructuras de datos y control de flujo.', 'https://docs.python.org/3/tutorial/']
    ],
    an: [
      ['Libro', 'R for Data Science (2.ª ed.)', 'Wickham, Çetinkaya-Rundel y Grolemund · 2023', 'El ciclo completo del análisis. Gratis en línea; las ideas aplican igual en Python.', 'https://r4ds.hadley.nz/'],
      ['Libro', 'Storytelling with Data', 'Cole Nussbaumer Knaflic · 2015', 'Cómo pasar de una gráfica por defecto a una que dice algo.', 'https://www.storytellingwithdata.com/'],
      ['Artículo', 'Same Stats, Different Graphs', 'Matejka y Fitzmaurice · CHI 2017', 'El Datasaurus: por qué siempre se grafica primero.', 'https://www.research.autodesk.com/publications/same-stats-different-graphs/'],
      ['Charla', 'The best stats you\'ve ever seen', 'Hans Rosling · TED 2006', 'Datos que se entienden al primer vistazo, contados con ritmo.', 'https://www.ted.com/talks/hans_rosling_the_best_stats_you_ve_ever_seen'],
      ['Artículo', 'The Legend of Abraham Wald', 'Bill Casselman · AMS 2016', 'Qué es historia y qué es leyenda en el ejemplo del sesgo de supervivencia.', 'https://www.ams.org/publicoutreach/feature-column/fc-2016-06'],
      ['Artículo', 'Estudio original de Simpson', 'Charig y otros · BMJ 1986', 'Los datos de los cálculos renales.', 'https://pubmed.ncbi.nlm.nih.gov/3083922/']
    ],
    en: [
      ['Libro', 'English Grammar in Use', 'Raymond Murphy · Cambridge', 'Una página de regla, una de práctica. El estándar para estudiar solo.', 'https://www.cambridge.org/us/cambridgeenglish/catalog/grammar-vocabulary-and-pronunciation/english-grammar-use-5th-edition'],
      ['Libro', 'Practical English Usage', 'Michael Swan · Oxford', 'Para resolver dudas concretas: cada problema típico tiene su entrada.', 'https://elt.oup.com/catalogue/items/global/grammar_vocabulary/practical_english_usage_4th_edition/'],
      ['Video', "Tim's Pronunciation Workshop", 'BBC Learning English', 'Videos cortos sobre cómo se habla de verdad: schwa, formas débiles, enlaces.', 'https://www.bbc.co.uk/learningenglish/english/features/pronunciation'],
      ['Artículo', 'Learning language in chunks', 'Scott Thornbury · Cambridge 2019', 'Qué dice la investigación sobre aprender en bloques.', 'https://www.cambridgeenglish.org/Images/765399-learning-language-in-chunks.pdf'],
      ['Herramienta', 'YouGlish', 'youglish.com', 'Busca una palabra y escúchala en miles de videos reales en contexto.', 'https://youglish.com/'],
      ['Artículo', 'Distributed practice in verbal recall tasks', 'Cepeda y otros · 2006', 'La evidencia de por qué repasar espaciado funciona.', 'https://pubmed.ncbi.nlm.nih.gov/16719566/']
    ]
  };
  function sources(sec) {
    return function (root) {
      root.innerHTML = `${kick('PARA SEGUIR')}<h2>Las fuentes, por si quieres ir más hondo</h2>
        <p class="lb-lead">Todo lo de esta pestaña sale de aquí. Las ligas abren en otra pestaña.</p>
        <div class="th-srcs">${SOURCES[sec].map(([k, t, by, why, href]) => `<a class="th-sc" href="${href}" target="_blank" rel="noopener"><span class="th-sk">${k}</span><b>${E(t)}</b><span class="th-by">${E(by)}</span><span class="th-why">${E(why)}</span></a>`).join('')}</div>`;
    };
  }

  /* =====================================================================
     MONTAJE
     ===================================================================== */
  const MODS = {
    py: { kick: 'PYTHON · CÓMO PIENSA', h: 'Ve cómo piensa Python', p: 'Python y pandas tienen su propia forma de ver los datos: nombres que apuntan a valores, columnas enteras en vez de filas sueltas, grupos que se dividen y se vuelven a juntar. Cada bloque se toca y se cambia.',
      s: [['th-py1', 'Nombres', pyNames], ['th-py2', 'Columnas', pyMask], ['th-py3', 'Agrupar', pyGroup], ['th-py4', 'Ancho y largo', pyTidy], ['th-py5', 'SQL a pandas', pyTranslate], ['th-py6', 'Estilo', pyIdioms], ['th-py7', 'Fuentes', sources('py')]] },
    an: { kick: 'ANÁLISIS · CÓMO PIENSA', h: 'Ve cómo piensa un analista', p: 'Antes de calcular, se mira. Antes de concluir, se pregunta qué datos faltan. Antes de presentar, se quita lo que sobra. Estos son los casos clásicos que lo demuestran, con sus datos reales.',
      s: [['th-an1', 'Grafica primero', anAnscombe], ['th-an2', 'Simpson', anSimpson], ['th-an3', 'Supervivencia', anWald], ['th-an4', 'El proceso', anCycle], ['th-an5', 'Comunicar', anDeclutter], ['th-an6', 'Fuentes', sources('an')]] },
    en: { kick: 'INGLÉS · CÓMO PIENSA', h: 'Ve cómo piensa el inglés', p: 'Traducir palabra por palabra falla porque el inglés organiza la información de otra manera: orden fijo, ritmo de palabras fuertes y débiles, tiempos que miran si el periodo sigue abierto y frases que se aprenden en bloque.',
      s: [['th-en1', 'Orden', enOrder], ['th-en2', 'Ritmo', enRhythm], ['th-en3', 'Tiempo', enTime], ['th-en4', 'Bloques', enChunks], ['th-en5', 'Memoria', enSpacing], ['th-en6', 'Fuentes', sources('en')]] }
  };
  function mount(el, sec) {
    const m = MODS[sec];
    el.innerHTML = `<section class="card lb-hero th-hero th-${sec}">${window.MD ? window.MD.art(sec, 'th-art') : ''}<span class="lb-kick">${m.kick}</span><h1>${m.h}</h1><p>${m.p}</p>
      <nav class="lb-toc" aria-label="Secciones">${m.s.map(([id, l]) => `<button type="button" data-to="${id}">${l}</button>`).join('')}</nav></section>
      ${m.s.map(([id]) => `<section class="card lbc th-sec th-${sec}" id="${id}"></section>`).join('')}`;
    m.s.forEach(([id, , fn]) => { try { fn(el.querySelector('#' + id)); } catch (err) { el.querySelector('#' + id).innerHTML = '<p class="note">No se pudo cargar esta sección: ' + E(err.message) + '</p>'; } });
    el.querySelector('.lb-toc').addEventListener('click', ev => { const b = ev.target.closest('[data-to]'); if (b) el.querySelector('#' + b.dataset.to).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
  }

  window.THINK = { mount };
  const P = window.PANELS = window.PANELS || {};
  const panel = sec => ({ id: 12, name: 'Cómo piensa', mount: el => mount(el, sec) });
  P.py = [panel('py')].concat((P.py || []).filter(x => x.id !== 12));
  P.an = [panel('an')].concat((P.an || []).filter(x => x.id !== 12));
  P.en = [panel('en')].concat((P.en || []).filter(x => x.id !== 12));
})();

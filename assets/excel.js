/* Excel: módulo de ejercicios, laboratorio visual "Ve cómo piensa Excel" y tipo de ejercicio "escribe la fórmula".
   Depende de excel-engine.js (window.XLE). Se carga antes del script principal para registrar MODS.xl. */
(function () {
  'use strict';
  const X = window.XLE;
  const q = (r, s) => r.querySelector(s), qa = (r, s) => Array.from(r.querySelectorAll(s));
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kick = t => `<span class="lb-kick">${t}</span>`;
  const callout = (tone, head, text) => `<div class="lb-call ${tone}"><b>${head}</b><p>${text}</p></div>`;
  const a = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
  const src = html => `<p class="th-src"><b>De dónde sale:</b> ${html}</p>`;
  const SHEET = X.makeSheet();

  /* ---------- idioma de las funciones ---------- */
  let LANG = 'es';
  try { LANG = localStorage.getItem('xl-lang') || 'es'; } catch (e) { }
  const L = f => X.toLocale(f, LANG);
  const fx = f => `<pre class="code lb-code xl-fx"><span class="xl-fxl">fx</span>${hlx(L(f))}</pre>`;
  function hlx(f) {
    return E(f).replace(/(&quot;[^&]*?&quot;)|(\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?)|([A-ZÁÉÍÓÚ][A-ZÁÉÍÓÚ.]*)(?=\()|(\b(?:TRUE|FALSE|VERDADERO|FALSO)\b)/g,
      (m, s, r, fn, b) => s ? `<span class="k3">${s}</span>` : r ? `<span class="xl-r">${r}</span>` : fn ? `<span class="k1">${fn}</span>` : `<span class="k2">${b}</span>`);
  }

  /* ---------- cuadrícula tipo hoja ---------- */
  function grid(c0, r0, c1, r1, mark, o) {
    o = o || {};
    let h = `<div class="xl-grid${o.cls ? ' ' + o.cls : ''}"><table><thead><tr><th></th>`;
    for (let c = c0; c <= c1; c++) h += `<th>${X.colName(c)}</th>`;
    h += '</tr></thead><tbody>';
    for (let r = r0; r <= r1; r++) {
      h += `<tr><th>${r}</th>`;
      for (let c = c0; c <= c1; c++) {
        const ad = X.colName(c) + r, v = o.vals && ad in o.vals ? o.vals[ad] : SHEET.get(ad), k = mark ? mark(ad, c, r) : '';
        h += `<td class="${r === 1 ? 'hd ' : ''}${typeof v === 'number' ? 'n ' : ''}${k || ''}" data-a="${ad}">${o.fmt ? o.fmt(ad, v) : E(X.show(v))}</td>`;
      }
      h += '</tr>';
    }
    return h + '</tbody></table></div>';
  }
  const inRange = (ad, rg) => { if (!rg) return false; const p = X.parseRef(ad); return p.c >= rg.c0 && p.c <= rg.c1 && p.r >= rg.r0 && p.r <= rg.r1; };
  function seg(items, cur, name, id) {
    const i = Math.max(0, items.findIndex(x => x[0] === cur));
    return `<div class="lb-seg"${id ? ` id="${id}"` : ''} role="group" aria-label="${name}" style="--n:${items.length};--idx:${i}">${items.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
  }
  function bindSeg(el, fn) { el.addEventListener('click', ev => { const b = ev.target.closest('button[data-k]'); if (!b) return; const bs = qa(el, 'button'); bs.forEach(x => x.setAttribute('aria-pressed', x === b)); el.style.setProperty('--idx', bs.indexOf(b)); fn(b.dataset.k); }); }
  const sel = (id, label, opts, cur) => `<label class="xl-sel"><span>${label}</span><select id="${id}">${opts.map(([v, t]) => `<option value="${E(v)}"${v === cur ? ' selected' : ''}>${E(t)}</option>`).join('')}</select></label>`;
  const big = (v, label) => `<div class="th-kpi xl-res"><b>${E(X.show(v))}</b><span>${label}</span></div>`;

  /* =====================================================================
     LABORATORIO
     ===================================================================== */
  function xlRefs(root) {
    const st = { s: 'rel' };
    root.innerHTML = `${kick('EXCEL · REFERENCIAS')}<h2>Al copiar, la fórmula se mueve contigo</h2>
      <p class="lb-lead">Una referencia como <code>O2</code> no significa "la celda O2". Significa "la celda que está a tantas filas y columnas de mí". Al arrastrar la fórmula hacia abajo, esa distancia se conserva. El signo <code>$</code> la ancla.</p>
      <p class="lb-lead">Columna G = comisión: importe por la tasa que está en <b>O2</b> (5%). Elige cómo escribes la referencia a la tasa y copia la fórmula hacia abajo.</p>
      ${seg(X.REFSTYLES.map(([k, l]) => [k, l.replace('A1', 'O2').replace('A$1', 'O$2').replace('$A$1', '$O$2').replace('$A1', '$O2').replace('A', 'O').replace('1', '2')]), st.s, 'Referencia a la tasa', 'xRS')}
      <div class="lb-two xl-two"><div id="xRG"></div><div id="xRI"></div></div>
      ${callout('info', 'Atajo', 'Con el cursor sobre la referencia, <b>F4</b> recorre O2 → $O$2 → O$2 → $O2. En Mac es Cmd + T.')}
      ${src(`Microsoft, ${a('https://support.microsoft.com/office/switch-between-relative-absolute-and-mixed-references-dfec08cd-ae65-4f56-839e-5f0d8d0baca9', 'Switch between relative, absolute, and mixed references')}.`)}`;
    function draw() {
      const tasa = X.styleRef('O2', st.s), base = `=F2*${tasa}`, vals = {}, forms = [];
      vals.G1 = 'Comisión';
      for (let r = 2; r <= 7; r++) { const f = X.shiftFormula(base, r - 2, 0), v = X.evaluate(f, SHEET).value; vals['G' + r] = v; forms.push([r, f, v]); }
      const bad = forms.some(([, , v]) => v === 0);
      q(root, '#xRG').innerHTML = grid(5, 1, 7, 7, (ad, c, r) => c === 7 && r > 1 ? (vals[ad] === 0 ? 'bad' : 'good') : '', { vals }) + grid(15, 1, 15, 4, ad => ad === 'O2' ? 'key' : '', {});
      q(root, '#xRI').innerHTML = `<div class="xl-forms">${forms.map(([r, f, v]) => `<div class="${v === 0 ? 'bad' : ''}"><span>G${r}</span><code>${hlx(L(f))}</code><b>${E(X.show(v))}</b></div>`).join('')}</div>`
        + (bad ? callout('bad', 'La tasa se movió', `Al bajar, ${tasa} se convierte en O3, O4... que están vacías, así que la comisión da 0. Para copiar hacia abajo tienes que fijar la <b>fila</b>: O$2 o $O$2.`)
          : callout('good', 'La tasa se quedó fija', `La fila está anclada, así que todas las filas usan O2. ${st.s === 'row' ? 'O$2 basta para copiar hacia abajo; si también copias a la derecha, usa $O$2.' : '$O$2 no se mueve en ninguna dirección.'}`));
    }
    bindSeg(q(root, '#xRS'), k => { st.s = k; draw(); });
    draw();
  }

  function xlSumifs(root) {
    const st = { reg: 'Sur', prod: 'Laptop', op: '', u: 2, sum: 'F' };
    root.innerHTML = `${kick('EXCEL · SUMAR.SI.CONJUNTO')}<h2>Suma solo las filas que cumplen todo</h2>
      <p class="lb-lead">SUMAR.SI.CONJUNTO (SUMIFS) revisa cada fila: si cumple <b>todas</b> las condiciones, suma su valor. Cada condición es un par: en qué columna miras y qué tiene que cumplir. Es un WHERE con AND seguido de un SUM.</p>
      <div class="xl-ctl">${sel('xSR', 'Región', [['', 'Cualquiera'], ['Norte', 'Norte'], ['Sur', 'Sur'], ['Centro', 'Centro']], st.reg)}${sel('xSP', 'Producto', [['', 'Cualquiera'], ['Laptop', 'Laptop'], ['Monitor', 'Monitor'], ['Mouse', 'Mouse'], ['M*', 'Empieza con M']], st.prod)}
        ${sel('xSO', 'Unidades', [['', 'Cualquiera'], ['>=', 'Al menos'], ['<', 'Menos de']], st.op)}<label class="xl-sel"><span>Valor</span><input id="xSU" type="number" min="0" max="12" value="${st.u}"></label>${sel('xSS', 'Sumar', [['F', 'Importe'], ['E', 'Unidades']], st.sum)}</div>
      <div id="xSF"></div><div class="lb-two xl-two"><div id="xSG"></div><div id="xSI"></div></div>
      ${callout('warn', 'La trampa', 'SUMAR.SI (una condición) pide el rango a sumar al <b>final</b>; SUMAR.SI.CONJUNTO lo pide al <b>principio</b>. Si copias una para hacer la otra, revisa el orden. Y si un criterio es texto, va entre comillas: "Sur".')}
      ${src(`Microsoft, ${a('https://support.microsoft.com/en-us/office/sumifs-function-c9e748f5-7ea7-455d-9406-611cebce642b', 'SUMIFS function')}: el orden de argumentos, los comodines * y ? y el requisito de que todos los rangos tengan el mismo tamaño.`)}`;
    function draw() {
      const pairs = []; if (st.reg) pairs.push(['B2:B13', `"${st.reg}"`]); if (st.prod) pairs.push(['D2:D13', `"${st.prod}"`]); if (st.op) pairs.push(['E2:E13', `"${st.op}${st.u}"`]);
      const sr = st.sum + '2:' + st.sum + '13';
      const f = pairs.length ? `=SUMIFS(${sr},${pairs.map(p => p.join(',')).join(',')})` : `=SUM(${sr})`;
      const r = X.evaluate(f, SHEET, { trace: true }), t = r.trace && r.trace[0], mask = t ? t.mask : Array(12).fill(true);
      const critCols = { B: !!st.reg, D: !!st.prod, E: !!st.op };
      q(root, '#xSF').innerHTML = fx(f);
      q(root, '#xSG').innerHTML = grid(1, 1, 6, 13, (ad, c, row) => {
        if (row === 1) return ''; const i = row - 2, col = X.colName(c);
        const ci = t ? t.pairs.findIndex(p => p.range.c0 === c) : -1;
        if (ci >= 0) return X.crit(SHEET.get(ad), t.pairs[ci].crit) ? 'good' : 'bad';
        if (col === st.sum) return mask[i] ? 'sum' : 'off';
        return mask[i] ? '' : 'off';
      });
      const n = mask.filter(Boolean).length, sqlW = [st.reg && `region = '${st.reg}'`, st.prod && (st.prod.endsWith('*') ? `producto LIKE '${st.prod.replace('*', '%')}'` : `producto = '${st.prod}'`), st.op && `unidades ${st.op} ${st.u}`].filter(Boolean);
      q(root, '#xSI').innerHTML = big(r.value, `suma de ${n} fila${n === 1 ? '' : 's'}`) + `<p class="th-note">Verde: la celda cumple su condición. Rojo: no cumple, y basta una para que la fila no entre.</p>
        <p class="th-eq">Lo mismo en SQL</p><pre class="code lb-code">${typeof hl === 'function' ? hl(`SELECT SUM(${st.sum === 'F' ? 'importe' : 'unidades'})\nFROM ventas${sqlW.length ? '\nWHERE ' + sqlW.join('\n  AND ') : ''};`, 'sql') : ''}</pre>`;
    }
    q(root, '#xSR').onchange = e => { st.reg = e.target.value; draw(); };
    q(root, '#xSP').onchange = e => { st.prod = e.target.value; draw(); };
    q(root, '#xSO').onchange = e => { st.op = e.target.value; draw(); };
    q(root, '#xSU').oninput = e => { st.u = Math.max(0, +e.target.value || 0); draw(); };
    q(root, '#xSS').onchange = e => { st.sum = e.target.value; draw(); };
    draw();
  }

  const LK = {
    vx: ['BUSCARV exacto', p => `=VLOOKUP("${p}",H2:J4,3,FALSE)`, 'Busca en la primera columna de arriba hacia abajo hasta encontrar el valor exacto. Luego cuenta 3 columnas a la derecha.'],
    va: ['BUSCARV sin 4.º argumento', p => `=VLOOKUP("${p}",H2:J4,3)`, 'Sin el cuarto argumento, BUSCARV hace coincidencia aproximada: supone que la primera columna está ordenada y salta por la mitad. Este catálogo no está ordenado.'],
    xl: ['BUSCARX', p => `=XLOOKUP("${p}",H2:H4,J2:J4,"Sin precio")`, 'Le dices dónde buscar y de dónde devolver, por separado. Exacto por defecto, y puedes decir qué mostrar si no encuentra.'],
    im: ['INDICE + COINCIDIR', p => `=INDEX(J2:J4,MATCH("${p}",H2:H4,0))`, 'COINCIDIR da la posición (con 0 = exacto) e INDICE toma esa posición de otra columna. Funciona en cualquier versión de Excel.']
  };
  function xlLookup(root) {
    const st = { p: 'Monitor', m: 'vx', step: -1, timer: null };
    root.innerHTML = `${kick('EXCEL · BUSCAR')}<h2>Cómo busca cada función</h2>
      <p class="lb-lead">Todas las búsquedas responden lo mismo: "dame el precio de este producto". Cambia la forma en que buscan, y con ella los errores que pueden darte. Elige qué buscar y con qué.</p>
      <div class="xl-ctl">${sel('xLP', 'Buscar', [['Monitor', 'Monitor'], ['Laptop', 'Laptop'], ['Mouse', 'Mouse'], ['Teclado', 'Teclado (no existe)']], st.p)}</div>
      ${seg(Object.keys(LK).map(k => [k, LK[k][0]]), st.m, 'Función', 'xLM')}
      <div id="xLF"></div><div class="lb-two xl-two"><div id="xLG"></div><div id="xLI" aria-live="polite"></div></div>
      ${callout('warn', 'La otra trampa de BUSCARV', 'El 3 de BUSCARV está escrito a mano. Si alguien inserta una columna dentro del rango, el 3 ya apunta a otra columna y nadie se entera. BUSCARX e INDICE + COINCIDIR apuntan a la columna misma, así que se ajustan solas.')}
      ${src(`Microsoft: ${a('https://support.microsoft.com/en-us/office/vlookup-function-0bbc8083-26fe-4963-8ab8-93a18ad188a1', 'VLOOKUP')} (sin el 4.º argumento usa coincidencia aproximada) y ${a('https://support.microsoft.com/en-us/office/xlookup-function-b7fd680e-6d10-43e6-84f9-88eae8bf5929', 'XLOOKUP')} (exacta por defecto; no existe en Excel 2016 y 2019).`)}`;
    function run() {
      clearInterval(st.timer);
      const f = LK[st.m][1](st.p), r = X.evaluate(f, SHEET, { trace: true }), t = r.trace.find(x => x.fn === 'VLOOKUP' || x.fn === 'XLOOKUP') || { steps: [0, 1, 2].slice(0, (r.value && !X.isErr(r.value)) ? ['Monitor', 'Laptop', 'Mouse'].indexOf(st.p) + 1 : 3), row: X.isErr(r.value) ? -1 : ['Monitor', 'Laptop', 'Mouse'].indexOf(st.p) };
      q(root, '#xLF').innerHTML = fx(f);
      let k = 0; st.step = -1;
      const paint = done => {
        const seen = t.steps.slice(0, k), cur = t.steps[k - 1], retC = st.m === 'vx' || st.m === 'va' ? 10 : 10;
        q(root, '#xLG').innerHTML = grid(8, 1, 10, 4, (ad, c, row) => {
          const i = row - 2; if (row === 1) return '';
          if (c === 8) return i === cur && !done ? 'scan' : seen.indexOf(i) >= 0 ? (done && i === t.row ? 'good' : 'seen') : '';
          if (c === retC && done && i === t.row) return 'key';
          return '';
        });
        if (done) {
          const right = { Monitor: 4500, Laptop: 18000, Mouse: 350 }[st.p], wrong = !X.isErr(r.value) && right !== undefined && r.value !== right && st.p !== 'Teclado';
          q(root, '#xLI').innerHTML = big(r.value, 'resultado') + (wrong ? callout('bad', 'Precio equivocado, sin aviso', `Devolvió ${X.show(r.value)}, pero ${st.p} cuesta ${X.show(right)}. Mira el recorrido: saltó por la mitad suponiendo un orden que no existe. Excel no marca error. Por eso el último argumento de BUSCARV casi siempre debe ser FALSO.`)
            : X.isErr(r.value) ? callout('info', 'No lo encontró', `${X.show(r.value)} quiere decir "no está". ${st.m === 'xl' ? '' : 'BUSCARX te deja poner un texto en su lugar; con las otras, envuelve la fórmula en SI.ERROR.'}`)
              : callout('good', 'Correcto', LK[st.m][2])) + `<p class="th-note">Revisó ${t.steps.length} fila${t.steps.length === 1 ? '' : 's'}: ${t.steps.map(i => 'fila ' + (i + 2)).join(', ')}.</p>`;
        } else q(root, '#xLI').innerHTML = `<p class="th-note">${LK[st.m][2]}</p>`;
      };
      paint(false);
      st.timer = setInterval(() => { k++; if (k > t.steps.length) { clearInterval(st.timer); paint(true); } else paint(false); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 30 : 520);
    }
    q(root, '#xLP').onchange = e => { st.p = e.target.value; run(); };
    bindSeg(q(root, '#xLM'), k => { st.m = k; run(); });
    run();
  }

  function xlIfs(root) {
    const st = { v: 22500, order: 'ok', def: true };
    root.innerHTML = `${kick('EXCEL · SI.CONJUNTO')}<h2>La primera condición verdadera gana</h2>
      <p class="lb-lead">SI.CONJUNTO (IFS) revisa las condiciones en orden y se detiene en la primera que sea verdadera. No elige "la mejor": elige la primera. Mueve el importe y cambia el orden.</p>
      <label class="th-range">Importe <b id="xIV">${st.v}</b><input type="range" min="0" max="60000" step="500" value="${st.v}" id="xIR" aria-label="Importe"></label>
      ${seg([['ok', 'De mayor a menor'], ['bad', 'De menor a mayor']], st.order, 'Orden', 'xIO')}${seg([['1', 'Con VERDADERO al final'], ['0', 'Sin respaldo']], '1', 'Respaldo', 'xID')}
      <div id="xIF"></div><div class="lb-two xl-two"><div id="xIT"></div><div id="xII"></div></div>
      ${src(`Microsoft, ${a('https://support.microsoft.com/en-us/office/ifs-function-36329a26-37b2-467c-972b-4a39bd951d45', 'IFS function')}: devuelve el valor de la primera condición verdadera, y #N/A si ninguna lo es. Existe desde Excel 2019.`)}`;
    function draw() {
      const C = st.order === 'ok' ? [['>=30000', 'Alta'], ['>=10000', 'Media']] : [['>=10000', 'Media'], ['>=30000', 'Alta']];
      const parts = C.map(([c, t]) => `x${c},"${t}"`).concat(st.def ? ['TRUE,"Baja"'] : []);
      const fShow = `=IFS(${parts.join(',')})`.replace(/x/g, 'F2'), f = `=IFS(${parts.join(',').replace(/x/g, String(st.v))})`;
      const r = X.evaluate(f, SHEET, { trace: true }), hit = r.trace.find(x => x.fn === 'IFS').hit;
      q(root, '#xIV').textContent = st.v.toLocaleString('es-MX');
      q(root, '#xIF').innerHTML = fx(fShow);
      const rows = C.map(([c, t]) => [`F2 ${c.replace('>=', '≥ ')}`, t, st.v >= +c.slice(2)]).concat(st.def ? [['VERDADERO', 'Baja', true]] : []);
      q(root, '#xIT').innerHTML = `<div class="xl-tree">${rows.map(([c, t, ok], i) => `<div class="${i === hit ? 'hit' : i < hit || hit < 0 ? 'no' : 'skip'}"><span>${i + 1}</span><b>${E(c)}</b><em>${i > hit && hit >= 0 ? 'no se revisa' : ok ? 'verdadero' : 'falso'}</em><i>${E(t)}</i></div>`).join('')}</div>`;
      const wrongOrder = st.order === 'bad' && st.v >= 30000;
      q(root, '#xII').innerHTML = big(r.value, 'resultado') + (X.isErr(r.value) ? callout('bad', 'Ninguna fue verdadera', 'Sin una condición final que siempre sea verdadera, SI.CONJUNTO devuelve #N/A. Termina con VERDADERO,"valor por defecto".')
        : wrongOrder ? callout('bad', 'Nunca llega a "Alta"', 'Cualquier importe de 30,000 o más también es ≥ 10,000, así que la primera condición lo atrapa. Ordena de la más exigente a la menos exigente.')
          : st.order === 'bad' ? callout('warn', 'Funciona con este importe, pero está mal ordenada', 'Sube el importe arriba de 30,000: la primera condición (≥ 10,000) lo atrapa antes y nunca llega a "Alta". Una fórmula puede dar bien en unas filas y mal en otras; prueba los extremos.')
          : callout('good', 'Bien', 'Las condiciones van de la más exigente a la menos exigente y hay un respaldo al final.'))
        + `<p class="th-eq">En SQL</p><pre class="code lb-code">${typeof hl === 'function' ? hl(`CASE\n  ${C.map(([c, t]) => `WHEN importe ${c} THEN '${t}'`).join('\n  ')}${st.def ? "\n  ELSE 'Baja'" : ''}\nEND`, 'sql') : ''}</pre>`;
    }
    q(root, '#xIR').oninput = e => { st.v = +e.target.value; draw(); };
    bindSeg(q(root, '#xIO'), k => { st.order = k; draw(); });
    bindSeg(q(root, '#xID'), k => { st.def = k === '1'; draw(); });
    draw();
  }

  function xlPivot(root) {
    const st = { r: 'Región', c: 'Producto', v: 'Importe', g: 'sum', pick: null };
    const dims = [['', 'Nada'], ['Región', 'Región'], ['Vendedor', 'Vendedor'], ['Producto', 'Producto']];
    root.innerHTML = `${kick('EXCEL · TABLA DINÁMICA')}<h2>Una tabla dinámica es un montón de SUMAR.SI.CONJUNTO</h2>
      <p class="lb-lead">Arrastrar un campo a Filas o Columnas es decir "agrupa por esto". Cada celda del resultado es una suma con condiciones. Arma la tabla y toca cualquier celda para ver qué filas la forman y la fórmula equivalente.</p>
      <div class="xl-zones"><div><span>Filas</span>${seg(dims, st.r, 'Filas', 'xPR')}</div><div><span>Columnas</span>${seg(dims, st.c, 'Columnas', 'xPC')}</div>
        <div><span>Valores</span>${seg([['Importe', 'Importe'], ['Unidades', 'Unidades']], st.v, 'Valores', 'xPV')}</div><div><span>Resumir</span>${seg([['sum', 'Suma'], ['count', 'Cuenta'], ['avg', 'Promedio']], st.g, 'Resumir', 'xPG')}</div></div>
      <div id="xPT"></div><div class="lb-two xl-two"><div id="xPS"></div><div id="xPX" aria-live="polite"></div></div>
      ${callout('info', 'El mismo patrón en todas partes', 'Tabla dinámica en Excel, GROUP BY en SQL, groupby en pandas, matriz en Power BI: dividir en grupos, calcular en cada uno y juntar. Si dominas uno, ya entiendes los otros.')}
      ${src(`Microsoft, ${a('https://support.microsoft.com/en-us/office/overview-of-pivottables-and-pivotcharts-527c8fa3-02c0-445a-a2db-7794676bce96', 'Overview of PivotTables and PivotCharts')}. La equivalencia con GROUP BY la plantea Wickham en "The Split-Apply-Combine Strategy for Data Analysis" (2011).`)}`;
    function draw() {
      if (st.r && st.r === st.c) st.c = '';
      qa(root, '#xPC button').forEach((b, i) => { b.setAttribute('aria-pressed', b.dataset.k === st.c); if (b.dataset.k === st.c) q(root, '#xPC').style.setProperty('--idx', i); });
      const p = X.pivot(st.r || null, st.c || null, st.v, st.g), fmt = c => c.v == null ? '' : E(X.show(st.g === 'avg' ? Math.round(c.v) : c.v));
      const isPick = (i, j) => st.pick && st.pick[0] === i && st.pick[1] === j;
      let h = `<div class="xl-pv"><table><thead><tr><th>${E(st.r || '')}</th>${p.C.map(ck => `<th>${ck == null ? X.PAGG[st.g][0] + ' de ' + st.v : E(ck)}</th>`).join('')}${st.c ? '<th>Total</th>' : ''}</tr></thead><tbody>`;
      p.R.forEach((rk, i) => { h += `<tr><th>${rk == null ? 'Total' : E(rk)}</th>${p.C.map((ck, j) => `<td data-i="${i}" data-j="${j}" class="${isPick(i, j) ? 'pick' : ''}">${fmt(p.cells[i][j])}</td>`).join('')}${st.c ? `<td data-i="${i}" data-j="-1" class="tot${isPick(i, -1) ? ' pick' : ''}">${fmt(p.rowTot[i])}</td>` : ''}</tr>`; });
      if (st.r) h += `<tr class="tot"><th>Total</th>${p.C.map((ck, j) => `<td data-i="-1" data-j="${j}" class="${isPick(-1, j) ? 'pick' : ''}">${fmt(p.colTot[j])}</td>`).join('')}${st.c ? `<td data-i="-1" data-j="-1" class="${isPick(-1, -1) ? 'pick' : ''}">${fmt(p.total)}</td>` : ''}</tr>`;
      q(root, '#xPT').innerHTML = h + '</tbody></table></div>';
      let cell = null, rk, ck;
      if (st.pick) { const [i, j] = st.pick; rk = i >= 0 ? p.R[i] : undefined; ck = j >= 0 ? p.C[j] : undefined; cell = i >= 0 && j >= 0 ? p.cells[i][j] : i >= 0 ? p.rowTot[i] : j >= 0 ? p.colTot[j] : p.total; }
      const rows = cell ? cell.rows : [], vc = X.COLOF[st.v];
      q(root, '#xPS').innerHTML = grid(1, 1, 6, 13, (ad, c, row) => { if (row === 1 || !cell) return ''; const inSel = rows.indexOf(SHEET.get('A' + row)) >= 0; return inSel ? (X.colName(c) === vc ? 'sum' : 'pickrow') : 'off'; });
      if (!cell) { q(root, '#xPX').innerHTML = `<p class="th-note">Toca una celda de la tabla dinámica.</p><p class="th-eq">Toda la tabla en SQL</p><pre class="code lb-code">${typeof hl === 'function' ? hl(X.pivotSQL(st.r, st.c, st.v, st.g), 'sql') : ''}</pre>`; return; }
      const f = X.pivotFormula(st.r || null, rk == null ? undefined : rk, st.c || null, ck == null ? undefined : ck, st.v, st.g), check = X.evaluate(f, SHEET).value;
      q(root, '#xPX').innerHTML = big(cell.v == null ? '' : st.g === 'avg' ? Math.round(cell.v) : cell.v, `${rows.length} fila${rows.length === 1 ? '' : 's'} de la tabla`) + fx(f)
        + `<p class="th-note">La fórmula da ${E(X.show(st.g === 'avg' ? Math.round(check) : check))}: el mismo número que la celda.</p><p class="th-eq">Toda la tabla en SQL</p><pre class="code lb-code">${typeof hl === 'function' ? hl(X.pivotSQL(st.r, st.c, st.v, st.g), 'sql') : ''}</pre>`;
    }
    bindSeg(q(root, '#xPR'), k => { st.r = k; st.pick = null; draw(); });
    bindSeg(q(root, '#xPC'), k => { st.c = k; st.pick = null; draw(); });
    bindSeg(q(root, '#xPV'), k => { st.v = k; draw(); });
    bindSeg(q(root, '#xPG'), k => { st.g = k; draw(); });
    q(root, '#xPT').addEventListener('click', ev => { const td = ev.target.closest('td[data-i]'); if (!td) return; st.pick = [+td.dataset.i, +td.dataset.j]; draw(); });
    st.pick = [2, 0]; draw();
  }

  const SOURCES = [
    ['Documentación', 'Funciones de Excel por categoría', 'Microsoft Support', 'La referencia oficial de cada función, con ejemplos que puedes copiar.', 'https://support.microsoft.com/en-us/office/excel-functions-by-category-5f91f4e9-7b42-46d2-9bd1-63f26a86c0eb'],
    ['Documentación', 'SUMIFS, VLOOKUP, XLOOKUP, IFS', 'Microsoft Support', 'Cada laboratorio de esta pestaña enlaza su página exacta.', 'https://support.microsoft.com/en-us/office/xlookup-function-b7fd680e-6d10-43e6-84f9-88eae8bf5929'],
    ['Sitio', 'Exceljet', 'Dave Bruns', 'Explicaciones cortas de cada función y cientos de fórmulas resueltas.', 'https://exceljet.net/'],
    ['Video', 'Leila Gharani', 'YouTube', 'Tutoriales claros de fórmulas, tablas dinámicas y Power Query.', 'https://www.youtube.com/@LeilaGharani'],
    ['Documentación', 'Tablas dinámicas', 'Microsoft Support', 'Cómo crear, filtrar y resumir una tabla dinámica.', 'https://support.microsoft.com/en-us/office/overview-of-pivottables-and-pivotcharts-527c8fa3-02c0-445a-a2db-7794676bce96'],
    ['Artículo', 'The Split-Apply-Combine Strategy', 'Hadley Wickham · 2011', 'Por qué la tabla dinámica, GROUP BY y groupby son lo mismo.', 'https://www.jstatsoft.org/v40/i01']
  ];
  function xlSources(root) {
    root.innerHTML = `${kick('PARA SEGUIR')}<h2>Las fuentes, por si quieres ir más hondo</h2>
      <p class="lb-lead">Todo lo de esta pestaña sale de aquí. Las ligas abren en otra pestaña.</p>
      <div class="th-srcs">${SOURCES.map(([k, t, by, why, href]) => `<a class="th-sc" href="${href}" target="_blank" rel="noopener"><span class="th-sk">${k}</span><b>${E(t)}</b><span class="th-by">${E(by)}</span><span class="th-why">${E(why)}</span></a>`).join('')}</div>`;
  }

  const SECTIONS = [['xl-ref', 'Referencias', xlRefs], ['xl-sum', 'SUMAR.SI.CONJUNTO', xlSumifs], ['xl-lk', 'Buscar', xlLookup], ['xl-ifs', 'SI.CONJUNTO', xlIfs], ['xl-pv', 'Tabla dinámica', xlPivot], ['xl-src', 'Fuentes', xlSources]];
  function mount(el) {
    el.innerHTML = `<section class="card lb-hero th-hero th-xl">${window.MD ? window.MD.art('xl', 'th-art') : ''}<span class="lb-kick">EXCEL · CÓMO PIENSA</span><h1>Ve cómo piensa Excel</h1>
      <p>Una fórmula de Excel es una pregunta sobre otras celdas. Aquí ves qué celdas mira cada función, en qué orden y por qué a veces responde algo equivocado sin avisar. La hoja es la misma en todos los bloques.</p>
      <div class="xl-lang">Nombres de funciones: ${seg([['es', 'Español'], ['en', 'Inglés']], LANG, 'Idioma de funciones', 'xLang')}</div>
      <nav class="lb-toc" aria-label="Secciones">${SECTIONS.map(([id, l]) => `<button type="button" data-to="${id}">${l}</button>`).join('')}</nav></section>
      ${SECTIONS.map(([id]) => `<section class="card lbc th-sec th-xl" id="${id}"></section>`).join('')}`;
    SECTIONS.forEach(([id, , fn]) => { try { fn(el.querySelector('#' + id)); } catch (err) { el.querySelector('#' + id).innerHTML = '<p class="note">No se pudo cargar: ' + E(err.message) + '</p>'; } });
    el.querySelector('.lb-toc').addEventListener('click', ev => { const b = ev.target.closest('[data-to]'); if (b) el.querySelector('#' + b.dataset.to).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
    bindSeg(el.querySelector('#xLang'), k => { LANG = k; try { localStorage.setItem('xl-lang', k); } catch (e) { } mount(el); });
  }

  /* =====================================================================
     TIPO DE EJERCICIO: escribe la fórmula
     ===================================================================== */
  function rForm(e) {
    const A = window.APP;
    const target = X.evaluate(e.ref, SHEET).value;
    A.$('#body').innerHTML = `<p class="prompt">${e.prompt}</p>
      <p class="note">Escribe la fórmula, no el resultado. Acepto nombres en español o inglés y separador coma o punto y coma.</p>
      ${grid(1, 1, 15, 13, ad => /^[HIJ][1-4]$|^[LM][1-4]$|^O[12]$/.test(ad) || /^[A-F]\d+$/.test(ad) ? '' : 'empty', { cls: 'xl-full' })}
      <div class="xl-input"><span class="xl-fxl">fx</span><input id="xfIn" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="=" aria-label="Fórmula"></div>
      <div id="xfPrev" class="xl-prev" aria-live="polite"></div>`;
    const inp = A.$('#xfIn'), prev = A.$('#xfPrev');
    inp.addEventListener('input', () => { const v = inp.value.trim(); if (!v) { prev.textContent = ''; return; } const r = X.evaluate(v.startsWith('=') ? v : '=' + v, SHEET); prev.innerHTML = r.error ? `<span class="bad">${E(r.error)}</span>` : `Da: <b>${E(X.show(r.value))}</b>`; });
    A.acts('<button type="button" class="pill coral" id="xfChk">Revisar</button><button type="button" class="pill ghost" id="xfSol">Ver una solución</button>');
    A.$('#xfChk').addEventListener('click', () => {
      let v = inp.value.trim(); if (!v) return A.fb(false, 'Escribe una fórmula', '<p>Empieza con = y el nombre de la función.</p>');
      if (!v.startsWith('=')) v = '=' + v;
      if (!X.usesFunctionOrRef(v)) return A.fb(false, 'Eso es el número, no la fórmula', '<p>En un examen te piden la fórmula para que siga funcionando si cambian los datos. Usa referencias a la hoja.</p>');
      const r = X.evaluate(v, SHEET);
      if (r.error) { A.mark(e.id, 'try'); return A.fb(false, 'La fórmula no se puede leer', `<p>${E(r.error)}</p>`); }
      if (X.same(r.value, target)) { A.mark(e.id, 'ok'); A.fb(true, 'Correcto', `<p>Da ${E(X.show(r.value))}.</p>${e.why ? '<p>' + e.why + '</p>' : ''}<p class="note">Otra forma: <code>${E(X.toLocale(e.ref, 'es'))}</code></p>`); }
      else { A.mark(e.id, 'try'); A.fb(false, `Da ${E(X.show(r.value))}`, `<p>No es el resultado que se pide. ${e.hint || 'Revisa qué rango sumas y cada criterio.'}</p>`); }
    });
    A.$('#xfSol').addEventListener('click', () => { A.mark(e.id, 'sol'); A.fb(false, 'Una solución', `${fx(e.ref)}<p>Da ${E(X.show(target))}.</p>${e.why ? '<p>' + e.why + '</p>' : ''}`); });
  }
  window.XTYPES = Object.assign(window.XTYPES || {}, { xform: rForm });
  window.XLBL = Object.assign(window.XLBL || {}, { xform: 'Fórmula' });
  // "Ver resultado" de ejercicios con código Excel
  window.XLRUN = function (code, box) { const r = X.evaluate(code, SHEET, { trace: true }); box.innerHTML = r.error ? `<p class="note">${E(r.error)}</p>` : `<p class="note">Sobre la hoja de práctica, da <b>${E(X.show(r.value))}</b>.</p>`; };

  /* =====================================================================
     MÓDULO
     ===================================================================== */
  const xl = 'Excel';
  window.MODS.xl = {
    name: 'Excel', color: 'var(--xl)', hex: '#4fd18b',
    desc: 'Fórmulas y tablas dinámicas como en una prueba técnica: SUMAR.SI.CONJUNTO, BUSCARV y BUSCARX, SI.CONJUNTO y referencias. La hoja es siempre la misma: Ventas en A:F, Catálogo en H:J, Metas en L:M y la tasa de comisión en O2.',
    levels: [['Leer', 'Lee la fórmula y predice qué hace o qué da.'], ['Ordenar', 'Arma la fórmula en orden. Hay piezas que sobran.'], ['Completar', 'Llena los huecos de la fórmula.'], ['Escribir', 'Escribe la fórmula completa. Se calcula sobre la hoja de verdad.'], ['Chuleta', '']],
    ex: [
      { id: 'x1', lvl: 0, d: 2, t: 'mc', title: 'BUSCARV sin el último argumento', code: '=BUSCARV("Monitor";H2:J4;3)', lang: 'xl', prompt: 'El catálogo en H2:J4 no está ordenado. ¿Qué pasa con esta fórmula?', opts: ['Devuelve el precio de Monitor', 'Devuelve #N/A porque falta un argumento', 'Hace coincidencia aproximada y puede devolver el precio de otro producto sin avisar', 'Devuelve el primer precio de la tabla'], a: 2, why: 'Sin el cuarto argumento, BUSCARV usa coincidencia aproximada (VERDADERO) y supone que la primera columna está ordenada. Con una lista desordenada puede regresar otro precio sin marcar error. Usa FALSO.' },
      { id: 'x2', lvl: 0, d: 1, t: 'mc', title: 'El orden de SUMAR.SI.CONJUNTO', prompt: '¿Cuál suma el importe (F) de los pedidos del Norte (B)?', opts: ['=SUMAR.SI.CONJUNTO(B2:B13;"Norte";F2:F13)', '=SUMAR.SI.CONJUNTO(F2:F13;B2:B13;"Norte")', '=SUMAR.SI.CONJUNTO(F2:F13;"Norte";B2:B13)', '=SUMAR.SI(F2:F13;B2:B13;"Norte")'], a: 1, why: 'SUMAR.SI.CONJUNTO pide primero el rango a sumar y después pares de rango y criterio. SUMAR.SI es al revés: rango, criterio y al final el rango a sumar.' },
      { id: 'x3', lvl: 0, d: 1, t: 'mc', title: 'Contar con dos condiciones', code: '=CONTAR.SI.CONJUNTO(B2:B13;"Norte";E2:E13;">=4")', lang: 'xl', prompt: 'En la hoja, Norte tiene pedidos de 2, 10, 4 y 2 unidades. ¿Qué devuelve?', opts: ['4', '2', '16', '1'], a: 1, why: 'Cuenta filas que cumplen las dos condiciones: Norte y al menos 4 unidades. Solo los pedidos de 10 y de 4.' },
      { id: 'x4', lvl: 0, d: 2, t: 'mc', title: 'SI.CONJUNTO sin respaldo', code: '=SI.CONJUNTO(F5>=30000;"Alta";F5>=10000;"Media")', lang: 'xl', prompt: 'F5 vale 3,500. ¿Qué devuelve?', opts: ['"Baja"', '"Media"', '#N/A', '0'], a: 2, why: 'Ninguna condición es verdadera y no hay un VERDADERO al final, así que SI.CONJUNTO devuelve #N/A.' },
      { id: 'x5', lvl: 0, d: 1, t: 'mc', title: 'Copiar hacia abajo', code: '=F2*O2', lang: 'xl', prompt: 'Escribes esto en G2 y lo arrastras hasta G13. La tasa solo está en O2. ¿Qué pasa en G3?', opts: ['Calcula F3*O2', 'Calcula F3*O3, que está vacía, y da 0', 'Calcula F2*O2 otra vez', 'Da #REF!'], a: 1, why: 'Sin $, las dos referencias bajan una fila. La tasa debe quedar fija: =F2*$O$2 (o F2*O$2 si solo copias hacia abajo).' },
      { id: 'x6', lvl: 1, d: 1, t: 'order', title: 'Ventas de Laptop en el Sur', prompt: 'Arma la fórmula que suma el importe de las Laptop vendidas en el Sur.', lang: 'xl', pieces: ['=SUMAR.SI.CONJUNTO(', 'F2:F13;', 'B2:B13;"Sur";', 'D2:D13;"Laptop")'], extra: ['=SUMAR.SI('] },
      { id: 'x7', lvl: 1, d: 2, t: 'order', title: 'Precio con BUSCARX', prompt: 'Arma la fórmula que trae el precio del producto en D2 desde el catálogo, con "Sin precio" si no existe.', lang: 'xl', pieces: ['=BUSCARX(D2;', '$H$2:$H$4;', '$J$2:$J$4;', '"Sin precio")'], extra: ['3;'] },
      { id: 'x8', lvl: 1, d: 2, t: 'order', title: 'Clasificar con SI.CONJUNTO', prompt: 'Arma la clasificación: Alta desde 30,000; Media desde 10,000; si no, Baja.', lang: 'xl', pieces: ['=SI.CONJUNTO(', 'F2>=30000;"Alta";', 'F2>=10000;"Media";', 'VERDADERO;"Baja")'], extra: ['FALSO;"Baja")'] },
      { id: 'x9', lvl: 2, d: 1, t: 'fill', title: 'Qué se suma', lang: 'xl', tpl: '=SUMAR.SI.CONJUNTO(__;B2:B13;"Norte")', ans: ['F2:F13'], extra: ['B2:B13', 'E2:E13'] },
      { id: 'x10', lvl: 2, d: 2, t: 'fill', title: 'BUSCARV bien hecho', lang: 'xl', tpl: '=BUSCARV(D2;$H$2:$J$4;__;__)', ans: ['3', 'FALSO'], extra: ['2', 'VERDADERO'] },
      { id: 'x11', lvl: 2, d: 2, t: 'fill', title: 'BUSCARX por partes', lang: 'xl', tpl: '=BUSCARX(D2;__;__;"Sin precio")', ans: ['$H$2:$H$4', '$J$2:$J$4'], extra: ['$I$2:$I$4', '$H$2:$J$4'] },
      { id: 'x12', lvl: 2, d: 1, t: 'fill', title: 'Fijar la tasa', lang: 'xl', tpl: '=F2*__', ans: ['$O$2'], extra: ['O2', '$O2'] },
      { id: 'x13', lvl: 3, d: 1, t: 'xform', title: 'Total del Centro', prompt: 'Escribe una fórmula que dé el importe total de la región Centro.', ref: '=SUMIFS(F2:F13,B2:B13,"Centro")', why: 'Una condición: también sirve SUMAR.SI(B2:B13;"Centro";F2:F13).' },
      { id: 'x14', lvl: 3, d: 2, t: 'xform', title: 'Mouse que vendió Ana', prompt: 'Escribe una fórmula que dé cuántas unidades de Mouse vendió Ana.', ref: '=SUMIFS(E2:E13,C2:C13,"Ana",D2:D13,"Mouse")', hint: 'Suma la columna de unidades (E) con dos condiciones: vendedor y producto.' },
      { id: 'x15', lvl: 3, d: 2, t: 'xform', title: 'Precio desde el catálogo', prompt: 'Escribe una fórmula que traiga el precio de "Monitor" desde el catálogo (H1:J4).', ref: '=XLOOKUP("Monitor",H2:H4,J2:J4)', hint: 'Si usas BUSCARV, no olvides FALSO al final: el catálogo no está ordenado.' },
      { id: 'x16', lvl: 3, d: 2, t: 'xform', title: 'Laptops grandes', prompt: 'Escribe una fórmula que cuente los pedidos de Laptop con importe mayor a 20,000.', ref: '=COUNTIFS(D2:D13,"Laptop",F2:F13,">20000")', hint: 'Contar con dos condiciones: CONTAR.SI.CONJUNTO, con el criterio numérico entre comillas: ">20000".' },
      { id: 'x17', lvl: 3, d: 2, t: 'xform', title: 'Ticket promedio del Sur', prompt: 'Escribe una fórmula que dé el importe promedio de los pedidos del Sur.', ref: '=AVERAGEIFS(F2:F13,B2:B13,"Sur")', why: 'PROMEDIO.SI.CONJUNTO tiene el mismo orden que SUMAR.SI.CONJUNTO.' },
      { id: 'x18', lvl: 3, d: 3, t: 'xform', title: '¿El Norte llegó a su meta?', prompt: 'Escribe una fórmula que devuelva "Sí" si el importe total del Norte alcanza su meta (tabla Metas, L1:M4) y "No" si no.', ref: '=IF(SUMIFS(F2:F13,B2:B13,"Norte")>=XLOOKUP("Norte",L2:L4,M2:M4),"Sí","No")', hint: 'Combina tres cosas: un SUMAR.SI.CONJUNTO para el total, una búsqueda para la meta y un SI para comparar.' }
    ]
  };
  if (window.CHEATS) window.CHEATS.xl = `<div class="cheat">
    <div class="lb-call info"><b>Para verlo en movimiento</b><p>Abre la pestaña Cómo piensa: cada función muestra qué celdas revisa.</p></div>
    <h3>Las cinco que más piden</h3>
    <dl class="xl-cheat">
      <dt>SUMAR.SI.CONJUNTO (SUMIFS)</dt><dd><code>=SUMAR.SI.CONJUNTO(qué_sumo; dónde_miro; qué_busco; ...)</code> Primero lo que sumas.</dd>
      <dt>CONTAR.SI.CONJUNTO (COUNTIFS)</dt><dd><code>=CONTAR.SI.CONJUNTO(dónde_miro; qué_busco; ...)</code> Sin rango a sumar.</dd>
      <dt>BUSCARX (XLOOKUP)</dt><dd><code>=BUSCARX(valor; dónde_busco; qué_devuelvo; "si no está")</code> Exacta por defecto.</dd>
      <dt>BUSCARV (VLOOKUP)</dt><dd><code>=BUSCARV(valor; tabla; núm_columna; FALSO)</code> Siempre FALSO al final. Busca solo a la derecha.</dd>
      <dt>SI.CONJUNTO (IFS)</dt><dd><code>=SI.CONJUNTO(cond1; valor1; cond2; valor2; VERDADERO; otro)</code> De la condición más exigente a la menos; respaldo al final.</dd>
    </dl>
    <h3>Las trampas</h3>
    <ul><li>Criterios de texto y comparaciones van entre comillas: <code>"Sur"</code>, <code>"&gt;=4"</code>.</li><li>Para copiar una fórmula, fija lo que no debe moverse con $ (F4).</li><li>#N/A = no encontró. #REF! = apunta fuera. #VALUE! = rangos de distinto tamaño o tipo equivocado. #NAME? = función mal escrita.</li><li>En Excel en español de México el separador es coma o punto y coma según la configuración regional; aquí acepto los dos.</li></ul>
  </div>`;

  window.PANELS = window.PANELS || {};
  window.PANELS.xl = [{ id: 12, name: 'Cómo piensa', mount }];
  window.XLLAB = { mount, grid };
})();

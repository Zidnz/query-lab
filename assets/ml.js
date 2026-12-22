/* Laboratorio de Machine Learning (pestaña dentro de Python): fuga de datos, sobreajuste, descenso de gradiente,
   umbral y matriz de confusión, validación cruzada, k-means y una red neuronal que entrena en el navegador.
   Usa ml-engine.js (window.MLE). */
(function () {
  'use strict';
  const M = window.MLE;
  const q = (r, s) => r.querySelector(s), qa = (r, s) => Array.from(r.querySelectorAll(s));
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kick = t => `<span class="lb-kick">${t}</span>`;
  const callout = (tone, head, text) => `<div class="lb-call ${tone}"><b>${head}</b><p>${text}</p></div>`;
  const a = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
  const src = html => `<p class="th-src"><b>De dónde sale:</b> ${html}</p>`;
  const code = s => `<pre class="code lb-code">${E(s)}</pre>`;
  const pct = v => v == null ? '—' : (v * 100).toFixed(1) + '%';
  const f2 = v => v == null || !isFinite(v) ? '∞' : v.toFixed(2);
  const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function seg(items, cur, name, id) {
    const i = Math.max(0, items.findIndex(x => x[0] === cur));
    return `<div class="lb-seg"${id ? ` id="${id}"` : ''} role="group" aria-label="${name}" style="--n:${items.length};--idx:${i}">${items.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
  }
  function bindSeg(el, fn) { el.addEventListener('click', ev => { const b = ev.target.closest('button[data-k]'); if (!b) return; const bs = qa(el, 'button'); bs.forEach(x => x.setAttribute('aria-pressed', x === b)); el.style.setProperty('--idx', bs.indexOf(b)); fn(b.dataset.k); }); }
  const slider = (id, label, min, max, step, val) => `<label class="ml-sl"><span>${label} <b id="${id}V">${val}</b></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  const stat = (k, v, tone) => `<div class="ml-st ${tone || ''}"><span>${k}</span><b>${v}</b></div>`;
  // escala de [-1,1] o rango dado a la caja SVG
  const sx = (x, lo, hi, W, pad) => pad + (x - lo) / (hi - lo) * (W - 2 * pad);
  const sy = (y, lo, hi, H, pad) => H - pad - (y - lo) / (hi - lo) * (H - 2 * pad);

  /* 1. Entrenar y probar, y la fuga de datos */
  function mlSplit(root) {
    const lk = M.leakage(11);
    root.innerHTML = `${kick('ML · PARTIR LOS DATOS')}<h2>El examen no se estudia antes</h2>
      <p class="lb-lead">Un modelo se mide con datos que nunca vio. Si algo del conjunto de prueba se cuela al entrenar, aunque sea solo para elegir variables o escalar, el resultado sale inflado y en producción se cae.</p>
      <p class="lb-lead">El experimento: ${lk.n} filas, ${lk.p} columnas de puro ruido y una etiqueta al azar. No hay nada que aprender: lo honesto es acertar cerca de 50%.</p>
      ${seg([['bad', 'Elegir variables con todo'], ['good', 'Partir primero']], 'bad', 'Orden', 'mlSo')}
      <div class="lb-two"><div id="mlSc"></div><div id="mlSr"></div></div>
      ${callout('warn', 'Dónde se cuela', 'Elegir variables, escalar, imputar o hacer PCA con todas las filas antes de partir. La regla de scikit-learn: <code>fit</code> solo con entrenamiento, <code>transform</code> en ambos. Un <code>Pipeline</code> lo hace por ti, también dentro de la validación cruzada.')}
      ${src(`scikit-learn, ${a('https://scikit-learn.org/stable/common_pitfalls.html', 'Common pitfalls and recommended practices')} (el ejemplo con SelectKBest y etiquetas al azar es la base de este experimento).`)}`;
    const C = {
      bad: `X_sel = SelectKBest(k=${lk.k}).fit_transform(X, y)   # mira y de TODAS las filas
X_tr, X_te, y_tr, y_te = train_test_split(X_sel, y)
modelo.fit(X_tr, y_tr)
modelo.score(X_te, y_te)`,
      good: `X_tr, X_te, y_tr, y_te = train_test_split(X, y)   # primero partir
pipe = make_pipeline(SelectKBest(k=${lk.k}), modelo)
pipe.fit(X_tr, y_tr)        # elige variables solo con entrenamiento
pipe.score(X_te, y_te)`
    };
    function show(k) {
      const v = k === 'bad' ? lk.leaky : lk.clean;
      q(root, '#mlSc').innerHTML = code(C[k]);
      q(root, '#mlSr').innerHTML = `<div class="ml-big ${k === 'bad' ? 'bad' : 'good'}"><span>Exactitud en prueba</span><b>${pct(v)}</b></div>
        <div class="ml-bar"><i style="width:${v * 100}%"></i><em style="left:50%">azar</em></div>
        <p class="note">${k === 'bad' ? `Parece que el modelo encontró algo. No: de ${lk.p} columnas de ruido eligió las ${lk.k} que por casualidad coincidían con la etiqueta, mirando también las filas de prueba.` : 'Cerca del azar, que es la respuesta correcta: no había nada que aprender.'}</p>`;
    }
    bindSeg(q(root, '#mlSo'), show); show('bad');
  }

  /* 2. Sobreajuste */
  function mlFit(root) {
    const D = M.polyData(3), curve = M.overfitCurve(D, 12), best = curve.reduce((b, c) => c.test < b.test ? c : b);
    root.innerHTML = `${kick('ML · SOBREAJUSTE')}<h2>Memorizar no es aprender</h2>
      <p class="lb-lead">Catorce puntos de entrenamiento salen de una curva suave con ruido. Sube el grado del polinomio: el error de entrenamiento siempre baja, pero el de prueba primero baja y después se dispara.</p>
      ${slider('mlFd', 'Grado del polinomio', 1, 12, 1, 1)}
      <div class="lb-two"><div id="mlFp"></div><div id="mlFe"></div></div><div class="ml-sts" id="mlFs"></div>
      ${callout('info', 'Cómo leer la gráfica de la derecha', 'Es la curva de validación. A la izquierda el modelo es demasiado simple (subajuste: falla en los dos). A la derecha memoriza el ruido (sobreajuste: entrenamiento casi perfecto, prueba mala). Se elige donde la prueba es mínima, no donde el entrenamiento lo es.')}
      ${src(`James, Witten, Hastie, Tibshirani y Taylor, ${a('https://www.statlearning.com/', 'An Introduction to Statistical Learning with Applications in Python')} (2023), cap. 2: el equilibrio entre sesgo y varianza.`)}`;
    const W = 360, H = 240, P = 22;
    function draw(d) {
      const w = M.polyFit(D.train, d);
      const pathOf = fn => Array.from({ length: 121 }, (_, i) => { const x = -1 + i / 60; return `${i ? 'L' : 'M'}${sx(x, -1, 1, W, P).toFixed(1)},${sy(Math.max(-2.2, Math.min(2.2, fn(x))), -2.2, 2.2, H, P).toFixed(1)}`; }).join('');
      q(root, '#mlFp').innerHTML = `<svg class="th-svg ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ajuste de grado ${d}">
        <defs><clipPath id="mlFclip"><rect x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" rx="10"/></clipPath></defs>
        <rect class="ml-frame" x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" rx="10"/><g clip-path="url(#mlFclip)">
        <path class="ml-true" d="${pathOf(M.truth)}"/>
        ${D.test.map(([x, y]) => `<circle class="ml-te" cx="${sx(x, -1, 1, W, P)}" cy="${sy(y, -2.2, 2.2, H, P)}" r="2.6"/>`).join('')}
        ${D.train.map(([x, y]) => `<circle class="ml-tr" cx="${sx(x, -1, 1, W, P)}" cy="${sy(y, -2.2, 2.2, H, P)}" r="4.5"/>`).join('')}
        <path class="ml-fit" d="${pathOf(x => M.polyEval(w, x))}"/></g>
        <text class="th-ax" x="${P + 6}" y="${P + 14}">punteada: la curva real · gruesa: el modelo</text></svg>`;
      const mx = 2.2, ex = v => Math.min(v, mx);
      const line = k => curve.map((c, i) => `${i ? 'L' : 'M'}${sx(c.d, 1, 12, W, P).toFixed(1)},${sy(ex(c[k]), 0, mx, H, P).toFixed(1)}`).join('');
      q(root, '#mlFe').innerHTML = `<svg class="th-svg ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Error contra grado">
        <rect class="ml-frame" x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" rx="10"/>
        <line class="ml-now" x1="${sx(d, 1, 12, W, P)}" x2="${sx(d, 1, 12, W, P)}" y1="${P}" y2="${H - P}"/>
        <path class="ml-ltr" d="${line('train')}"/><path class="ml-lte" d="${line('test')}"/>
        <circle class="ml-best" cx="${sx(best.d, 1, 12, W, P)}" cy="${sy(ex(best.test), 0, mx, H, P)}" r="6"/>
        <text class="th-ax" x="${P + 6}" y="${P + 14}">error (RMSE) por grado · recortado en ${mx}</text>
        <text class="th-ax ml-ktr" x="${W - P - 6}" y="${H - P - 22}" text-anchor="end">entrenamiento</text><text class="th-ax ml-kte" x="${W - P - 6}" y="${H - P - 8}" text-anchor="end">prueba</text></svg>`;
      const c = curve[d - 1], verdict = d < best.d ? ['warn', 'Subajuste'] : d === best.d ? ['good', 'El punto dulce'] : c.test > best.test * 1.5 ? ['bad', 'Sobreajuste'] : ['', 'Cerca del mejor'];
      q(root, '#mlFs').innerHTML = stat('Error en entrenamiento', f2(c.train)) + stat('Error en prueba', f2(c.test), verdict[0]) + stat('Diagnóstico', verdict[1], verdict[0]);
    }
    const s = q(root, '#mlFd'); s.addEventListener('input', () => { q(root, '#mlFdV').textContent = s.value; draw(+s.value); }); draw(1);
  }

  /* 3. Descenso de gradiente */
  function mlGd(root) {
    const L = M.lineData(5), o = M.ols(L);
    root.innerHTML = `${kick('ML · CÓMO APRENDE')}<h2>Bajar la colina paso a paso</h2>
      <p class="lb-lead">Casi todo modelo moderno aprende igual: mide qué tan mal va (la pérdida), calcula hacia dónde baja más rápido (el gradiente) y da un paso. El tamaño del paso es la tasa de aprendizaje.</p>
      ${slider('mlGl', 'Tasa de aprendizaje', 0.01, 0.95, 0.01, 0.1)}
      <div class="ml-row"><button type="button" class="pill coral" id="mlGg">Entrenar</button><span class="note" id="mlGn"></span></div>
      <div class="lb-two"><div id="mlGp"></div><div id="mlGc"></div></div>
      ${code(`w, b = -1.0, 2.0
for paso in range(pasos):
    error = (w * x + b) - y
    w -= tasa * 2 * (error * x).mean()   # derivada de la pérdida respecto a w
    b -= tasa * 2 * error.mean()`)}
      ${callout('info', 'Qué probar', 'Con 0.01 avanza tan lento que no llega. Con 0.1 converge. Arriba de 0.8 los pasos se pasan del fondo y la pérdida explota. En redes neuronales es el mismo algoritmo con millones de parámetros.')}
      ${src(`3Blue1Brown, ${a('https://www.3blue1brown.com/topics/neural-networks', 'Neural Networks')}, capítulo 2: Gradient descent, how neural networks learn.`)}`;
    const W = 360, H = 240, P = 22; let timer = null;
    function frame(hist, k) {
      const h = hist[Math.min(k, hist.length - 1)];
      const y0 = -4.5, y1 = 5.5, ln = (w, b, cls) => `<line class="${cls}" x1="${sx(-2, -2, 2, W, P)}" y1="${sy(w * -2 + b, y0, y1, H, P)}" x2="${sx(2, -2, 2, W, P)}" y2="${sy(w * 2 + b, y0, y1, H, P)}"/>`;
      q(root, '#mlGp').innerHTML = `<svg class="th-svg ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Recta ajustada"><defs><clipPath id="mlGclip"><rect x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" rx="10"/></clipPath></defs>
        <rect class="ml-frame" x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" rx="10"/>
        <g clip-path="url(#mlGclip)">${ln(o.w, o.b, 'ml-true')}${L.map(([x, y]) => `<circle class="ml-tr" cx="${sx(x, -2, 2, W, P)}" cy="${sy(y, y0, y1, H, P)}" r="4"/>`).join('')}${ln(h.w, h.b, 'ml-fit')}</g>
        <text class="th-ax" x="${P + 6}" y="${P + 14}">paso ${Math.min(k, hist.length - 1)} · w = ${f2(h.w)}, b = ${f2(h.b)}</text></svg>`;
      const shown = hist.slice(0, k + 1), lmax = Math.max(hist[0].loss, 1) * 1.05, cap = v => Math.min(isFinite(v) ? v : lmax, lmax), N = hist.length - 1 || 1;
      q(root, '#mlGc').innerHTML = `<svg class="th-svg ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pérdida por paso">
        <rect class="ml-frame" x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" rx="10"/>
        <path class="ml-lte" d="${shown.map((s, i) => `${i ? 'L' : 'M'}${sx(i, 0, N, W, P).toFixed(1)},${sy(cap(s.loss), 0, lmax, H, P).toFixed(1)}`).join('')}"/>
        <text class="th-ax" x="${P + 6}" y="${P + 14}">pérdida (error cuadrático medio): ${f2(h.loss)}</text></svg>`;
    }
    function run() {
      clearInterval(timer); const lr = +q(root, '#mlGl').value, hist = M.gd(L, lr, 80), last = hist[hist.length - 1];
      q(root, '#mlGn').textContent = !isFinite(last.loss) || last.loss > hist[0].loss ? 'Diverge: los pasos son tan grandes que rebota cada vez más lejos.' : Math.abs(last.w - o.w) < 0.02 ? 'Converge a la misma recta que mínimos cuadrados.' : 'Avanza, pero en 80 pasos no llega al fondo.';
      if (reduced()) return frame(hist, hist.length - 1);
      let k = 0; timer = setInterval(() => { frame(hist, k); if (++k >= hist.length) clearInterval(timer); }, 45);
    }
    const s = q(root, '#mlGl'); s.addEventListener('input', () => { q(root, '#mlGlV').textContent = (+s.value).toFixed(2); });
    q(root, '#mlGg').addEventListener('click', run); frame(M.gd(L, 0.1, 0), 0);
  }

  /* 4. Umbral y matriz de confusión */
  function mlThr(root) {
    const S = M.scores(9, 400, 0.1), pr = S.filter(p => p.y).length / S.length;
    root.innerHTML = `${kick('ML · CLASIFICAR')}<h2>El modelo da una probabilidad; tú eliges el corte</h2>
      <p class="lb-lead">Un clasificador no dice "sí" o "no": da un puntaje entre 0 y 1. El umbral lo convierte en decisión, y cada umbral produce una matriz de confusión distinta. Aquí solo ${pct(pr)} de los casos son positivos (por ejemplo, fraude).</p>
      ${slider('mlTt', 'Umbral', 0.05, 0.95, 0.01, 0.5)}
      <div class="ml-row"><button type="button" class="pill ghost" id="mlTz">Probar: decir que nada es fraude</button></div>
      <div class="lb-two"><div id="mlTh"></div><div id="mlTm"></div></div><div class="ml-sts" id="mlTs"></div>
      ${callout('warn', 'La trampa de la exactitud', `Con clases desbalanceadas, un modelo que dice "nunca es fraude" saca ${pct(1 - pr)} de exactitud y no sirve para nada. Mira recall (cuántos positivos atrapas), precisión (cuántas alarmas eran ciertas) y F1. Subir el umbral suele subir la precisión y bajar el recall.`)}
      ${callout('info', 'Cómo se elige el umbral', 'Por costo, no por costumbre. Si dejar pasar un fraude cuesta mucho más que revisar una alarma falsa, bajas el umbral. 0.5 es solo el valor por defecto.')}
      ${src(`Google, Machine Learning Crash Course: ${a('https://developers.google.com/machine-learning/crash-course/classification/thresholding', 'Thresholds and the confusion matrix')} y ${a('https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall', 'Accuracy, recall, precision and related metrics')}.`)}`;
    const W = 360, H = 200, P = 20, BINS = 20;
    function draw(t) {
      const c = M.confusion(S, t), bins = [0, 1].map(y => { const b = Array(BINS).fill(0); S.filter(p => p.y === y).forEach(p => b[Math.min(BINS - 1, Math.floor(p.s * BINS))]++); return b; });
      const mx = Math.max(...bins[0], ...bins[1]), bw = (W - 2 * P) / BINS, tx = sx(Math.min(t, 1), 0, 1, W, P);
      q(root, '#mlTh').innerHTML = `<svg class="th-svg ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Puntajes por clase">
        ${[0, 1].map(y => bins[y].map((n, i) => { const h = n / mx * (H - 2 * P); return `<rect class="${y ? 'ml-pos' : 'ml-neg'}" x="${P + i * bw + 1}" y="${H - P - h}" width="${bw - 2}" height="${h}" rx="2"/>`; }).join('')).join('')}
        <line class="ml-cut" x1="${tx}" x2="${tx}" y1="${P - 6}" y2="${H - P}"/><text class="th-ax" x="${tx + 4}" y="${P + 2}">umbral ${t > 1 ? '> 1' : t.toFixed(2)}</text>
        <text class="th-ax" x="${P}" y="${H - 4}">0</text><text class="th-ax" x="${W - P}" y="${H - 4}" text-anchor="end">1 · puntaje del modelo</text></svg>
        <p class="note"><span class="ml-dot neg"></span>casos negativos <span class="ml-dot pos"></span>casos positivos</p>`;
      q(root, '#mlTm').innerHTML = `<table class="ml-cm"><thead><tr><th></th><th>Real positivo</th><th>Real negativo</th></tr></thead><tbody>
        <tr><th>Predice positivo</th><td class="ok">VP <b>${c.tp}</b></td><td class="no">FP <b>${c.fp}</b><small>falsa alarma</small></td></tr>
        <tr><th>Predice negativo</th><td class="no">FN <b>${c.fn}</b><small>se escapó</small></td><td class="ok">VN <b>${c.tn}</b></td></tr></tbody></table>`;
      q(root, '#mlTs').innerHTML = stat('Exactitud', pct(c.acc), c.acc <= c.base + 1e-9 ? 'bad' : '') + stat('Precisión', pct(c.prec)) + stat('Recall', pct(c.rec), c.rec === 0 ? 'bad' : '') + stat('F1', pct(c.f1)) + stat('Línea base', pct(c.base));
    }
    const s = q(root, '#mlTt'); s.addEventListener('input', () => { q(root, '#mlTtV').textContent = (+s.value).toFixed(2); draw(+s.value); });
    q(root, '#mlTz').addEventListener('click', () => { q(root, '#mlTtV').textContent = '> 1'; draw(1.01); }); draw(0.5);
  }

  /* 5. Validación cruzada */
  function mlCv(root) {
    const B = M.blobs(13, 100, [[-1, 0], [1, 0]], 0.9), cv = M.crossVal(B, 5), avg = M.mean(cv.map(f => f.acc)), sd = Math.sqrt(M.mean(cv.map(f => (f.acc - avg) ** 2)));
    root.innerHTML = `${kick('ML · VALIDACIÓN CRUZADA')}<h2>Una sola partición es una sola tirada de dados</h2>
      <p class="lb-lead">Con pocos datos, el resultado cambia según qué filas cayeron en prueba. La validación cruzada con k pliegues usa cada fila como prueba exactamente una vez y te da un promedio y una dispersión.</p>
      ${seg(cv.map((f, i) => [String(i), 'Pliegue ' + (i + 1)]), '0', 'Pliegue', 'mlCf')}
      <div class="lb-two"><div id="mlCp"></div><div id="mlCb"></div></div>
      ${code(`from sklearn.model_selection import cross_val_score
scores = cross_val_score(pipe, X, y, cv=5)   # pipe incluye el preprocesamiento
print(scores.mean(), scores.std())`)}
      ${callout('info', 'Qué reportar', `No el mejor pliegue: el promedio con su dispersión. Aquí: ${pct(avg)} ± ${pct(sd)}. Si la dispersión es grande, la diferencia entre dos modelos puede ser puro azar.`)}
      ${src(`ISLP, cap. 5 (Resampling Methods) y la guía de scikit-learn ${a('https://scikit-learn.org/stable/modules/cross_validation.html', 'Cross-validation: evaluating estimator performance')}.`)}`;
    const W = 360, H = 220, P = 18;
    function draw(f) {
      const te = new Set(cv[f].test);
      q(root, '#mlCp').innerHTML = `<svg class="th-svg ml-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pliegue ${f + 1}">
        <rect class="ml-frame" x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" rx="10"/>
        ${B.map((p, i) => `<circle class="${p.c ? 'ml-c1' : 'ml-c0'}${te.has(i) ? ' ml-hold' : ' ml-dim'}" cx="${sx(p.x, -3.5, 3.5, W, P)}" cy="${sy(p.y, -3, 3, H, P)}" r="${te.has(i) ? 5 : 3.5}"/>`).join('')}
        <text class="th-ax" x="${P + 6}" y="${P + 14}">resaltados: los ${te.size} de prueba en este pliegue</text></svg>`;
      q(root, '#mlCb').innerHTML = `<div class="ml-folds">${cv.map((c, i) => `<div class="ml-fold${i === f ? ' on' : ''}"><span>Pliegue ${i + 1}</span><i style="--w:${c.acc * 100}%"></i><b>${pct(c.acc)}</b></div>`).join('')}<div class="ml-fold avg"><span>Promedio</span><i style="--w:${avg * 100}%"></i><b>${pct(avg)}</b></div></div>`;
    }
    bindSeg(q(root, '#mlCf'), k => draw(+k)); draw(0);
  }

  /* 6. k-means */
  function mlKm(root) {
    const K = M.blobs(7, 90, [[-1.2, -1], [1.2, -1], [0, 1.2]], 0.45);
    root.innerHTML = `${kick('ML · SIN ETIQUETAS')}<h2>k-means: asignar, mover, repetir</h2>
      <p class="lb-lead">Aquí no hay respuesta correcta que copiar. k-means pone k centros, asigna cada punto al más cercano, mueve cada centro al promedio de sus puntos y repite hasta que nada cambia.</p>
      ${seg([['2', 'k = 2'], ['3', 'k = 3'], ['4', 'k = 4']], '3', 'Número de grupos', 'mlKk')}
      <div class="ml-row"><button type="button" class="pill coral" id="mlKs">Siguiente paso</button><button type="button" class="pill ghost" id="mlKr">Reiniciar</button><span class="note" id="mlKn"></span></div>
      <div id="mlKp"></div>
      ${callout('warn', 'Lo que k-means no te dice', 'Cuántos grupos hay. La inercia (suma de distancias al centro) siempre baja al subir k, así que no sirve sola para elegirlo: se usa el codo, la silueta o, mejor, si los grupos tienen sentido para el negocio. Escala las variables antes: usa distancias.')}
      ${code(`from sklearn.cluster import KMeans
km = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X_escalado)
df['grupo'] = km.labels_`)}
      ${src(`ISLP, cap. 12 (Unsupervised Learning), sección de K-means clustering; scikit-learn, ${a('https://scikit-learn.org/stable/modules/clustering.html#k-means', 'Clustering: K-means')}.`)}`;
    const W = 420, H = 260, P = 18; let k = 3, run, step;
    const NAMES = { init: 'Centros iniciales al azar', assign: 'Asignar cada punto al centro más cercano', update: 'Mover cada centro al promedio de su grupo' };
    function reset() { run = M.kmeans(K, k, 20, 4); step = 0; draw(); }
    function draw() {
      const s = run.steps[step];
      q(root, '#mlKp').innerHTML = `<svg class="th-svg ml-svg ml-wide" viewBox="0 0 ${W} ${H}" role="img" aria-label="k-means">
        <rect class="ml-frame" x="${P}" y="${P}" width="${W - 2 * P}" height="${H - 2 * P}" rx="10"/>
        ${K.map((p, i) => `<circle class="ml-g${s.assign[i]}" cx="${sx(p.x, -2.8, 2.8, W, P)}" cy="${sy(p.y, -2.6, 2.6, H, P)}" r="4.2"/>`).join('')}
        ${s.cent.map(([x, y], j) => `<g class="ml-cen ml-g${j}" transform="translate(${sx(x, -2.8, 2.8, W, P)},${sy(y, -2.6, 2.6, H, P)})"><path d="M-9,0H9M0,-9V9"/><circle r="6"/></g>`).join('')}</svg>`;
      const last = step === run.steps.length - 1;
      q(root, '#mlKn').textContent = `Paso ${step}: ${NAMES[s.kind]}.${last ? ' Ya no cambia nada: convergió. Inercia ' + run.inertia.toFixed(1) + '.' : ''}`;
      q(root, '#mlKs').disabled = last;
    }
    bindSeg(q(root, '#mlKk'), v => { k = +v; reset(); });
    q(root, '#mlKs').addEventListener('click', () => { step = Math.min(step + 1, run.steps.length - 1); draw(); });
    q(root, '#mlKr').addEventListener('click', reset); reset();
  }

  /* 7. Red neuronal */
  function mlNn(root) {
    root.innerHTML = `${kick('ML · REDES NEURONALES')}<h2>Una red neuronal dibujando su frontera</h2>
      <p class="lb-lead">Dos entradas (x, y), una capa oculta y una salida que da la probabilidad de que el punto sea de la clase cálida. Cada neurona oculta es una recta con una curva suave encima; la red las combina para dibujar fronteras que una sola recta no puede.</p>
      <div class="ml-nnc">${seg([['circle', 'Círculo'], ['xor', 'Cuadrantes'], ['line', 'Recta']], 'circle', 'Datos', 'mlNd')}
      ${slider('mlNh', 'Neuronas ocultas', 1, 8, 1, 4)}
      <div class="ml-row"><button type="button" class="pill coral" id="mlNg">Entrenar</button><button type="button" class="pill ghost" id="mlNr">Reiniciar</button></div></div>
      <div class="lb-two"><div class="ml-cv"><canvas id="mlNc" width="240" height="240" aria-label="Frontera de decisión"></canvas></div><div><div id="mlNa"></div><div class="ml-sts" id="mlNs"></div></div></div>
      ${callout('info', 'Qué probar', 'Con 1 neurona la frontera es una recta: resuelve "Recta" y falla en "Círculo". Con 3 o 4 ya puede cerrar el círculo. "Cuadrantes" (el clásico XOR) necesita al menos 2. Más neuronas no siempre es mejor: también pueden sobreajustar.')}
      ${code(`from sklearn.neural_network import MLPClassifier
red = MLPClassifier(hidden_layer_sizes=(4,), activation='tanh', max_iter=2000)
red.fit(X_tr, y_tr)
red.score(X_te, y_te)`)}
      ${callout('warn', 'Cuándo no usar una red', 'Con tablas de negocio de pocas miles de filas, una regresión logística o un bosque aleatorio (o gradient boosting) suelen igualarla o ganarle, entrenan en segundos y se explican mejor. Las redes brillan con imágenes, texto, audio y muchísimos datos.')}
      ${src(`Inspirado en ${a('https://playground.tensorflow.org/', 'TensorFlow Playground')} (Smilkov y Carter). La intuición, en ${a('https://www.3blue1brown.com/topics/neural-networks', '3Blue1Brown: Neural Networks')}. Esta red es una implementación mínima en JavaScript.`)}`;
    let kind = 'circle', H = 4, net, data, epoch = 0, raf = null;
    const cv = q(root, '#mlNc'), cx = cv.getContext('2d');
    const col = (v, fb) => { const s = getComputedStyle(root).getPropertyValue(v).trim(); return s || fb; };
    function hexRgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h); if (!m) return [128, 128, 128]; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    function reset() { stop(); data = M.nnData(kind, 21); net = new M.Net(H, 31); epoch = 0; paint(); }
    function paint() {
      const A = hexRgb(col('--sql', '#7cc8ff')), Bc = hexRgb(col('--en', '#ff8fa3')), N = 48, cell = cv.width / N, img = cx.createImageData(cv.width, cv.height);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const p = net.predict(-1 + (i + .5) / N * 2, 1 - (j + .5) / N * 2), c = p >= .5 ? Bc : A, al = 40 + Math.abs(p - .5) * 2 * 120;
        for (let u = 0; u < cell; u++) for (let v = 0; v < cell; v++) { const o = ((Math.floor(j * cell) + v) * cv.width + Math.floor(i * cell) + u) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = al; }
      }
      cx.putImageData(img, 0, 0);
      data.forEach(p => { cx.beginPath(); cx.arc((p.x + 1) / 2 * cv.width, (1 - p.y) / 2 * cv.height, 3.2, 0, 7); cx.fillStyle = `rgb(${(p.c ? Bc : A).join(',')})`; cx.fill(); cx.lineWidth = 1.2; cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.stroke(); });
      drawNet(); q(root, '#mlNs').innerHTML = stat('Época', epoch) + stat('Pérdida', net.loss(data).toFixed(3)) + stat('Exactitud', pct(net.acc(data)), net.acc(data) > .95 ? 'good' : '');
    }
    function drawNet() {
      const W = 300, Hh = 190, yIn = [70, 120], yH = Array.from({ length: H }, (_, j) => H === 1 ? 95 : 20 + j * 150 / (H - 1)), mxw = Math.max(1, ...net.W2.map(Math.abs), ...net.W1.flat().map(Math.abs));
      const edge = (x1, y1, x2, y2, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${w >= 0 ? 'ml-wp' : 'ml-wn'}" stroke-width="${(0.6 + Math.abs(w) / mxw * 4).toFixed(2)}"/>`;
      q(root, '#mlNa').innerHTML = `<svg class="th-svg ml-svg ml-net" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Red con ${H} neuronas ocultas">
        ${yH.map((y, j) => edge(40, yIn[0], 150, y, net.W1[j][0]) + edge(40, yIn[1], 150, y, net.W1[j][1]) + edge(150, y, 260, 95, net.W2[j])).join('')}
        ${yIn.map((y, i) => `<circle class="ml-n" cx="40" cy="${y}" r="13"/><text class="th-ax" x="40" y="${y + 4}" text-anchor="middle">${i ? 'y' : 'x'}</text>`).join('')}
        ${yH.map(y => `<circle class="ml-n h" cx="150" cy="${y}" r="10"/>`).join('')}<circle class="ml-n o" cx="260" cy="95" r="14"/>
        <text class="th-ax" x="150" y="${Hh - 2}" text-anchor="middle">grosor = tamaño del peso · color = signo</text></svg>`;
    }
    function loop() { net.train(data, 0.5, 20); epoch += 20; paint(); if (epoch < 3000 && root.isConnected) raf = requestAnimationFrame(loop); else stop(); }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; const b = q(root, '#mlNg'); if (b) b.textContent = 'Entrenar'; }
    q(root, '#mlNg').addEventListener('click', ev => {
      if (raf) return stop();
      if (reduced()) { net.train(data, 0.5, 1500); epoch += 1500; return paint(); }
      ev.currentTarget.textContent = 'Pausa'; raf = requestAnimationFrame(loop);
    });
    q(root, '#mlNr').addEventListener('click', reset);
    bindSeg(q(root, '#mlNd'), k => { kind = k; reset(); });
    const s = q(root, '#mlNh'); s.addEventListener('input', () => { q(root, '#mlNhV').textContent = s.value; H = +s.value; reset(); });
    reset();
  }

  /* 8. Fuentes */
  const SOURCES = [
    ['Libro gratis', 'An Introduction to Statistical Learning (Python)', 'James, Witten, Hastie, Tibshirani y Taylor, 2023', 'El mejor punto de entrada serio. Cada capítulo trae un laboratorio en Python.', 'https://www.statlearning.com/'],
    ['Documentación', 'Common pitfalls and recommended practices', 'scikit-learn', 'Fuga de datos, preprocesamiento inconsistente y aleatoriedad, con el código malo y el bueno.', 'https://scikit-learn.org/stable/common_pitfalls.html'],
    ['Curso gratis', 'Machine Learning Crash Course', 'Google', 'Umbrales, matriz de confusión y métricas con widgets interactivos.', 'https://developers.google.com/machine-learning/crash-course'],
    ['Video', 'Neural Networks', '3Blue1Brown (Grant Sanderson)', 'Qué es una red, descenso de gradiente y retropropagación, explicado con animaciones.', 'https://www.3blue1brown.com/topics/neural-networks'],
    ['Interactivo', 'TensorFlow Playground', 'Daniel Smilkov y Shan Carter', 'Una red de verdad en el navegador: capas, activaciones y regularización.', 'https://playground.tensorflow.org/'],
    ['Libro', 'Hands-On Machine Learning with Scikit-Learn and PyTorch', 'Aurélien Géron', 'El libro práctico más usado para pasar de la teoría al código. Es de pago.', 'https://www.oreilly.com/library/view/hands-on-machine-learning/9798341607972/']
  ];
  function mlSources(root) {
    root.innerHTML = `${kick('PARA SEGUIR')}<h2>Las fuentes, por si quieres ir más hondo</h2>
      <div class="th-srcs">${SOURCES.map(([k, t, by, why, href]) => `<a class="th-sc" href="${href}" target="_blank" rel="noopener"><span class="th-sk">${k}</span><b>${E(t)}</b><span class="th-by">${E(by)}</span><span class="th-why">${E(why)}</span></a>`).join('')}</div>
      ${callout('info', 'Orden sugerido', 'ISLP capítulos 2, 4, 5 y 8 con sus laboratorios; en paralelo la guía de scikit-learn. Los videos de 3Blue1Brown cuando llegues a redes. Practica con un dataset de Kaggle o de INEGI de principio a fin: partir, Pipeline, validación cruzada y una métrica que tenga sentido para el negocio.')}`;
  }

  const SECTIONS = [['ml-split', 'Fuga de datos', mlSplit], ['ml-fit', 'Sobreajuste', mlFit], ['ml-gd', 'Descenso de gradiente', mlGd], ['ml-thr', 'Umbral y métricas', mlThr], ['ml-cv', 'Validación cruzada', mlCv], ['ml-km', 'k-means', mlKm], ['ml-nn', 'Red neuronal', mlNn], ['ml-src', 'Fuentes', mlSources]];
  function mount(el) {
    el.innerHTML = `<section class="card lb-hero th-hero th-py ml-hero">${window.MD ? window.MD.art('py', 'th-art') : ''}<span class="lb-kick">MACHINE LEARNING · CÓMO PIENSA</span><h1>Ve cómo aprende un modelo</h1>
      <p>Lo que más se pregunta en entrevistas y lo que más se rompe en la práctica: medir bien, no sobreajustar y elegir la métrica correcta. Todo corre aquí, sin instalar nada.</p>
      <nav class="lb-toc" aria-label="Secciones">${SECTIONS.map(([id, l]) => `<button type="button" data-to="${id}">${l}</button>`).join('')}</nav></section>
      ${SECTIONS.map(([id]) => `<section class="card lbc th-sec th-py" id="${id}"></section>`).join('')}
      <p class="note">Datos sintéticos generados aquí mismo. Los cálculos son implementaciones mínimas en JavaScript para ver la idea; en tu trabajo usa scikit-learn.</p>`;
    SECTIONS.forEach(([id, , fn]) => { try { fn(el.querySelector('#' + id)); } catch (err) { el.querySelector('#' + id).innerHTML = '<p class="note">No se pudo cargar: ' + E(err.message) + '</p>'; } });
    el.querySelector('.lb-toc').addEventListener('click', ev => { const b = ev.target.closest('[data-to]'); if (b) el.querySelector('#' + b.dataset.to).scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); });
  }

  window.PANELS = window.PANELS || {};
  window.PANELS.py = (window.PANELS.py || []).filter(p => p.id !== 13).concat([{ id: 13, name: 'Machine Learning', mount }]);

  if (window.MODS && window.MODS.py) {
    window.MODS.py.ex.push(
      { id: 'p34', lvl: 0, d: 1, t: 'mc', title: 'Cuándo partir', prompt: '¿En qué momento haces <code>train_test_split</code>?', opts: ['Al final, para reportar', 'Antes de escalar, imputar o elegir variables', 'Después de escalar con todos los datos', 'Solo si el dataset es grande'], a: 1, why: 'Todo lo que aprende de los datos (medias, escalas, variables elegidas) debe aprender solo del entrenamiento. Si no, la prueba se filtra y la métrica sale inflada.' },
      { id: 'p35', lvl: 0, d: 2, t: 'mc', title: 'Escalar sin fuga', prompt: 'Tienes <code>sc = StandardScaler()</code>. ¿Cuál es correcto?', opts: ['sc.fit_transform(X) y luego partir', 'X_tr = sc.fit_transform(X_tr); X_te = sc.transform(X_te)', 'X_tr = sc.fit_transform(X_tr); X_te = sc.fit_transform(X_te)', 'No hace falta escalar la prueba'], a: 1, why: 'fit solo con entrenamiento y transform en ambos. Volver a hacer fit en la prueba la escala con otra media y otra desviación.' },
      { id: 'p36', lvl: 0, d: 2, t: 'mc', title: 'Síntoma de sobreajuste', prompt: 'Exactitud en entrenamiento 99%, en prueba 71%. ¿Qué pasa?', opts: ['Subajuste: el modelo es muy simple', 'Sobreajuste: memorizó el entrenamiento', 'Fuga de datos', 'Todo bien: la prueba siempre es más baja'], a: 1, why: 'Una brecha grande entre entrenamiento y prueba es la firma del sobreajuste. Se corrige simplificando el modelo, regularizando o con más datos.' },
      { id: 'p37', lvl: 0, d: 2, t: 'mc', title: 'La trampa de la exactitud', prompt: 'Solo 2% de las transacciones son fraude. Tu modelo tiene 98% de exactitud. ¿Qué revisas primero?', opts: ['Nada: 98% es excelente', 'El recall de la clase fraude', 'El tiempo de entrenamiento', 'El número de variables'], a: 1, why: 'Decir "nunca es fraude" ya da 98%. Con clases desbalanceadas importa cuántos fraudes atrapa (recall) y cuántas alarmas son ciertas (precisión).' },
      { id: 'p38', lvl: 0, d: 2, t: 'mc', title: 'Mover el umbral', prompt: 'Bajas el umbral de 0.5 a 0.3. ¿Qué suele pasar?', opts: ['Sube el recall y baja la precisión', 'Sube la precisión y baja el recall', 'Suben los dos', 'No cambia nada'], a: 0, why: 'Con un umbral más bajo marcas más casos como positivos: atrapas más positivos reales (recall) pero también más falsas alarmas (precisión).' },
      { id: 'p39', lvl: 0, d: 3, t: 'mc', title: 'Elegir k', prompt: 'En k-means la inercia baja de k=3 a k=8. ¿Qué concluyes?', opts: ['k=8 es mejor', 'Nada todavía: la inercia siempre baja al subir k', 'k=3 es mejor', 'El modelo está mal'], a: 1, why: 'Más centros siempre acercan los puntos a algún centro. Se elige con el codo, la silueta y, sobre todo, si los grupos significan algo para el negocio.' },
      { id: 'p40', lvl: 0, d: 3, t: 'mc', title: 'Red o no red', prompt: 'Tabla de 5,000 clientes con 20 columnas para predecir cancelación. ¿Con qué empiezas?', opts: ['Una red neuronal profunda', 'Una regresión logística como base y después un modelo de árboles', 'Un modelo de lenguaje', 'k-means'], a: 1, why: 'En datos tabulares pequeños, una base simple y luego bosques o gradient boosting suelen rendir igual o mejor que una red, más rápido y más fácil de explicar.' }
    );
  }
})();

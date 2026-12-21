/* Chuleta de Python: lo que más se repite en un trabajo de análisis, por librería, con botón de copiar.
   Reemplaza CHEATS.py (conserva la tabla SQL a pandas al final). */
(function () {
  'use strict';
  const E = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // [grupo, código, para qué]
  const G = [
    ['arranque', 'Arranque', 'pandas · numpy · gráficas', [
      ['import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\nimport seaborn as sns', 'Los cuatro imports de casi todo notebook'],
      ["pd.set_option('display.max_columns', None)", 'Ver todas las columnas'],
      ["df = pd.read_csv('datos.csv')", 'Leer un CSV'],
      ["df = pd.read_excel('datos.xlsx', sheet_name='Hoja1')", 'Leer una hoja de Excel'],
      ["df = pd.read_sql(query, conn)", 'Traer el resultado de una consulta SQL'],
      ["df.to_csv('salida.csv', index=False)", 'Guardar sin la columna de índice']]],
    ['vistazo', 'Primer vistazo', 'lo primero con datos nuevos', [
      ['df.head()', 'Primeras 5 filas'],
      ['df.shape', '(filas, columnas)'],
      ['df.info()', 'Tipos y nulos por columna'],
      ['df.describe()', 'Resumen numérico'],
      ['df.isna().sum()', 'Nulos por columna'],
      ['df.duplicated().sum()', 'Filas repetidas'],
      ["df['col'].value_counts(normalize=True)", 'Proporción de cada valor'],
      ["df['col'].nunique()", 'Cuántos valores distintos']]],
    ['limpiar', 'Limpiar', 'tipos, nulos, texto', [
      ['df = df.drop_duplicates()', 'Quitar filas repetidas'],
      ["df = df.dropna(subset=['col'])", 'Quitar filas sin ese dato'],
      ["df['col'] = df['col'].fillna(0)", 'Rellenar nulos'],
      ["df['f'] = pd.to_datetime(df['f'], errors='coerce')", 'Texto a fecha; lo inválido queda NaT'],
      ["df['n'] = pd.to_numeric(df['n'], errors='coerce')", 'Texto a número'],
      ["df['t'] = df['t'].str.strip().str.lower()", 'Quitar espacios y unificar mayúsculas'],
      ["df = df.rename(columns={'viejo': 'nuevo'})", 'Renombrar columnas'],
      ["df.columns = df.columns.str.lower().str.replace(' ', '_')", 'Nombres de columna en snake_case']]],
    ['filtrar', 'Filtrar y elegir', 'el WHERE de pandas', [
      ["df[df['monto'] > 100]", 'Una condición'],
      ["df[(df['monto'] > 100) & (df['estado'] == 'ok')]", 'Varias: & y | con paréntesis'],
      ["df.query('monto > 100 and estado == \"ok\"')", 'Lo mismo, más legible'],
      ["df[df['ciudad'].isin(['CDMX', 'GDL'])]", 'Está en una lista'],
      ["df[df['monto'].between(100, 500)]", 'En un rango (incluye extremos)'],
      ["df[df['texto'].str.contains('promo', case=False, na=False)]", 'Contiene un texto'],
      ["df.loc[df['monto'] > 100, ['id', 'monto']]", 'Filas y columnas a la vez']]],
    ['agrupar', 'Agrupar y resumir', 'GROUP BY, tablas dinámicas', [
      ["df.groupby('g')['monto'].sum()", 'Una métrica por grupo'],
      ["df.groupby('g').agg(n=('id', 'count'), total=('monto', 'sum'))", 'Varias métricas con nombre'],
      ["df.pivot_table(index='mes', columns='region', values='monto', aggfunc='sum', fill_value=0)", 'Tabla dinámica'],
      ["pd.crosstab(df['a'], df['b'], normalize='index')", 'Tabla de proporciones por fila'],
      ["df['share'] = df['monto'] / df.groupby('g')['monto'].transform('sum')", 'Peso de cada fila dentro de su grupo'],
      ["df.sort_values('monto', ascending=False).head(10)", 'Top 10']]],
    ['unir', 'Unir tablas', 'JOIN y UNION', [
      ["a.merge(b, on='id', how='left')", 'LEFT JOIN'],
      ["a.merge(b, on='id', how='left', validate='m:1')", 'Falla si b tiene llaves repetidas'],
      ["a.merge(b, on='id', how='left', indicator=True)", 'Columna _merge: cuáles no encontraron pareja'],
      ["pd.concat([ene, feb], ignore_index=True)", 'Pegar una tabla debajo de otra']]],
    ['columnas', 'Columnas nuevas', 'CASE WHEN y cálculos', [
      ["df['alto'] = np.where(df['monto'] > 100, 'sí', 'no')", 'Si/no en una línea'],
      ["df['nivel'] = np.select([df['m'] >= 500, df['m'] >= 100], ['alto', 'medio'], default='bajo')", 'Varias condiciones, en orden'],
      ["df['rango'] = pd.cut(df['edad'], bins=[0, 25, 40, 120], labels=['joven', 'medio', 'mayor'])", 'Agrupar números en rangos'],
      ["df = df.assign(iva=df['monto'] * 0.16)", 'Columna nueva sin modificar df'],
      ["df['mes'] = df['f'].dt.to_period('M')", 'Mes de una fecha'],
      ["df['dias'] = (df['f2'] - df['f1']).dt.days", 'Días entre dos fechas']]],
    ['ventana', 'Tiempo y ventanas', 'LAG, acumulados, promedios móviles', [
      ["df.resample('W', on='f')['monto'].sum()", 'Total por semana'],
      ["df.groupby('g')['monto'].shift(1)", 'Valor anterior del mismo grupo (LAG)'],
      ["df['monto'].rolling(7).mean()", 'Promedio móvil de 7'],
      ["df.groupby('g')['monto'].cumsum()", 'Acumulado por grupo'],
      ["df['monto'].pct_change()", 'Cambio porcentual contra la fila anterior'],
      ["df['rank'] = df.groupby('g')['monto'].rank(method='dense', ascending=False)", 'Ranking dentro del grupo']]],
    ['numpy', 'NumPy', 'números rápidos', [
      ["np.median(x), np.percentile(x, 90)", 'Mediana y percentil 90'],
      ["np.log1p(x)", 'Log que acepta ceros (para datos sesgados)'],
      ["np.round(x, 2)", 'Redondear'],
      ["rng = np.random.default_rng(42)", 'Aleatorio reproducible'],
      ["np.corrcoef(x, y)[0, 1]", 'Correlación entre dos arreglos']]],
    ['graficas', 'Gráficas', 'matplotlib y seaborn', [
      ["df['col'].value_counts().plot(kind='barh')", 'Barras rápidas desde pandas'],
      ["sns.histplot(df, x='monto', bins=30)", 'Distribución'],
      ["sns.boxplot(df, x='grupo', y='monto')", 'Comparar grupos y ver atípicos'],
      ["sns.scatterplot(df, x='a', y='b', hue='grupo')", 'Relación entre dos números'],
      ["sns.lineplot(df, x='mes', y='monto', hue='region')", 'Tendencia en el tiempo'],
      ["fig, ax = plt.subplots(figsize=(8, 4))", 'Tamaño de la figura'],
      ["plt.tight_layout(); plt.savefig('grafica.png', dpi=150)", 'Guardar sin cortes']]],
    ['stats', 'Estadística', 'scipy.stats', [
      ["from scipy import stats", 'Import'],
      ["stats.ttest_ind(a, b, equal_var=False)", 'Diferencia de medias (prueba t de Welch)'],
      ["stats.chi2_contingency(pd.crosstab(df['a'], df['b']))", 'Independencia entre dos categorías'],
      ["df[['a', 'b', 'c']].corr()", 'Matriz de correlación'],
      ["stats.mannwhitneyu(a, b)", 'Comparar grupos sin suponer normalidad']]],
    ['ml', 'Machine Learning', 'scikit-learn', [
      ["from sklearn.model_selection import train_test_split\nX_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)", 'Separar entrenamiento y prueba'],
      ["from sklearn.linear_model import LogisticRegression\nmodelo = LogisticRegression(max_iter=1000).fit(X_tr, y_tr)", 'Entrenar un clasificador'],
      ["pred = modelo.predict(X_te)\nprob = modelo.predict_proba(X_te)[:, 1]", 'Predecir clase y probabilidad'],
      ["from sklearn.metrics import classification_report, confusion_matrix\nprint(classification_report(y_te, pred))", 'Precisión, recall y F1 por clase'],
      ["from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nmodelo = make_pipeline(StandardScaler(), LogisticRegression())", 'Escalar y entrenar en un solo paso'],
      ["from sklearn.model_selection import cross_val_score\ncross_val_score(modelo, X, y, cv=5, scoring='roc_auc').mean()", 'Validación cruzada'],
      ["X = pd.get_dummies(df[cols], drop_first=True)", 'Variables categóricas a columnas 0/1']]],
    ['python', 'Python puro', 'lo que usas dentro de todo', [
      ["f'{total:,.2f} MXN'", 'Formatear números en texto'],
      ["[x * 2 for x in nums if x > 0]", 'Lista por comprensión'],
      ["for i, x in enumerate(lista):", 'Índice y valor'],
      ["for a, b in zip(lista1, lista2):", 'Dos listas a la vez'],
      ["conteo[k] = conteo.get(k, 0) + 1", 'Contar con un diccionario'],
      ["sorted(items, key=lambda x: x['monto'], reverse=True)", 'Ordenar por un campo'],
      ["try:\n    ...\nexcept ValueError as e:\n    print(e)", 'Manejar un error']]]
  ];
  const DOCS = [['pandas', 'https://pandas.pydata.org/docs/user_guide/10min.html'], ['NumPy', 'https://numpy.org/doc/stable/user/absolute_beginners.html'], ['seaborn', 'https://seaborn.pydata.org/tutorial.html'],
    ['scipy.stats', 'https://docs.scipy.org/doc/scipy/reference/stats.html'], ['scikit-learn', 'https://scikit-learn.org/stable/getting_started.html']];
  const COPY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg>';
  const hlpy = s => (typeof hl === 'function' ? hl(s, 'py') : E(s));
  function build(oldTable) {
    return `<div class="cheat pyc">
      <p class="note pyc-intro">Lo que vas a escribir una y otra vez. Toca un grupo para filtrar y el botón para copiar.</p>
      <div class="pyc-f" role="group" aria-label="Filtrar"><button type="button" data-cf="all" aria-pressed="true">Todo</button>${G.map(([k, n]) => `<button type="button" data-cf="${k}" aria-pressed="false">${n}</button>`).join('')}</div>
      ${G.map(([k, n, sub, items]) => `<section class="pyc-g" data-g="${k}"><h3>${n} <span>${sub}</span></h3><div class="pyc-list">${items.map(([c, w]) => `<div class="pyc-i"><pre>${hlpy(c)}</pre><span>${E(w)}</span><button type="button" class="pyc-cp" data-copy="${E(c)}" aria-label="Copiar">${COPY}</button></div>`).join('')}</div></section>`).join('')}
      <section class="pyc-g" data-g="sqlpd"><h3>De SQL a pandas <span>la traducción directa</span></h3>${oldTable}</section>
      <p class="note pyc-docs">Documentación oficial: ${DOCS.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p></div>`;
  }
  if (window.CHEATS && typeof window.CHEATS.py === 'string' && window.CHEATS.py.indexOf('pyc') < 0) {
    const m = window.CHEATS.py.match(/<table class="stack">[\s\S]*?<\/table>/);
    window.CHEATS.py = build(m ? m[0] : '');
  }
  document.addEventListener('click', ev => {
    const f = ev.target.closest('[data-cf]');
    if (f) {
      const root = f.closest('.pyc'), k = f.dataset.cf;
      root.querySelectorAll('[data-cf]').forEach(b => b.setAttribute('aria-pressed', b === f));
      root.querySelectorAll('.pyc-g').forEach(g => { g.hidden = k !== 'all' && g.dataset.g !== k; });
      return;
    }
    const c = ev.target.closest('[data-copy]');
    if (c) {
      const t = c.dataset.copy, done = () => { c.classList.add('ok'); setTimeout(() => c.classList.remove('ok'), 1200); };
      try { navigator.clipboard.writeText(t).then(done, done); } catch (e) { done(); }
    }
  });
})();

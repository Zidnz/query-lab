# Escalón

Escalón es una app de práctica por escalones para entrevistas de analista y científico de datos: SQL, Python (pandas y machine learning), inglés de entrevista, razonamiento analítico, Excel y BI.

Hecha por Omar Gutiérrez Escoto ([GitHub](https://github.com/Zidnz)).

**Ver en línea:** https://zidnz.github.io/query-lab/

## Qué incluye

| Módulo | Escalones |
|---|---|
| SQL | Laboratorio visual (esquema, JOINs, filtro en ON o WHERE, agregar antes de unir, orden de ejecución) y, además, leer, ordenar, completar y escribir consultas que se ejecutan de verdad |
| Python | Leer, ordenar líneas, completar y escribir código pandas (con ejecución opcional en el navegador), chuleta de librerías y un laboratorio de machine learning |
| Inglés | 12 lecciones con la regla y una prueba, vocabulario con repaso espaciado (escribes, no eliges), ejercicios para encontrar errores, armar, completar, dictar, traducir y hablar con cronómetro y voz |
| Excel y BI | Referencias, SUMAR.SI.CONJUNTO, BUSCARV/BUSCARX, SI.CONJUNTO y tablas dinámicas; ejercicios que calculan tu fórmula sobre una hoja real. En BI: modelo estrella, contexto de filtro, CALCULATE, columna contra medida, inteligencia de tiempo y equivalencias en Tableau y Looker Studio |
| Análisis | Qué hacer antes de consultar, primeras consultas exploratorias, casos de negocio y exploración de la base |

## Cómo funciona

- Es una sola página estática: no hay servidor ni base de datos en línea.
- La base de práctica (`drivers`, `trips`, `online_hours`) se crea en el navegador con [sql.js](https://github.com/sql-js/sql.js) (SQLite compilado a WebAssembly), incluido en `vendor/`.
- La ejecución de Python usa [Pyodide](https://pyodide.org) y se descarga solo si la pides.
- El avance, tu nombre, tus niveles y la paleta (8 opciones) se guardan en el `localStorage` del navegador.
- Incluye pantalla de bienvenida con selector de nivel por área (básico, intermedio, avanzado) y un tablero de progreso con métricas por escalón, dificultad y tipo de ejercicio.
- Los datos son sintéticos e incluyen un viaje duplicado y un conductor sin ciudad a propósito, para practicar revisión de calidad.

## Laboratorio de SQL

Pestaña **Laboratorio** dentro de SQL. Todo es interactivo y se puede comprobar con el botón *Ejecutar en SQLite*:

- **Esquema:** toca una tabla o una relación; elige dos tablas y muestra el camino de JOINs con su SQL.
- **JOINs:** INNER, LEFT, RIGHT, FULL y "sin pareja", con Venn, filas emparejadas, intercambio de tablas y una llave repetida que infla el total.
- **ON o WHERE:** arrastra las condiciones entre ON, WHERE o fuera y mira las tres etapas.
- **Agregar antes de unir:** real contra presupuesto; unir primero repite el presupuesto, sumar primero lo concilia.
- **Orden real de ejecución:** FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, paso a paso.

La lógica vive en `assets/lab-engine.js` y se prueba contra SQLite real.

## Inglés

Pestañas **Lecciones** y **Vocabulario** dentro de Inglés. El contenido está en `assets/english-data.js` y es material propio, sin revisión de un profesor. El dictado usa la voz del navegador y el dictado por micrófono solo aparece donde el navegador lo ofrece (sobre todo Chrome y Edge).

## Sectores de práctica

En Inicio (o en el panel de la base de datos) eliges el sector: movilidad, e-commerce y retail, aerolínea o farmacéutica. Los datos y las respuestas son los mismos; cambian los nombres de tablas, columnas, categorías y los enunciados de SQL, Python y Análisis (`assets/sector.js`). Inglés no cambia. El avance se conserva al cambiar de sector.

## Ve cómo piensa

Cada área tiene una pestaña **Cómo piensa** con bloques interactivos basados en fuentes públicas (cada bloque dice de dónde sale):

- **Python:** nombres y valores (Ned Batchelder, PyCon 2015), máscaras booleanas, dividir-aplicar-combinar (Wickham 2011), ancho contra largo, de SQL a pandas (documentación de pandas) y estilo (Hettinger, PyCon 2013).
- **Análisis:** cuarteto de Anscombe, paradoja de Simpson (Charig y otros, BMJ 1986), sesgo de supervivencia, el ciclo de R for Data Science y limpiar una gráfica (Knaflic).
- **Inglés:** orden de la oración, palabras fuertes y débiles, pasado simple contra present perfect, bloques make/do y repaso espaciado (Cepeda y otros, 2006).
- **Excel:** referencias relativas y absolutas, SUMAR.SI.CONJUNTO celda por celda, cómo busca cada función (incluida la trampa de BUSCARV sin FALSO), SI.CONJUNTO y una tabla dinámica que muestra su fórmula equivalente. Los nombres de función se pueden ver en español o inglés.

El motor de fórmulas (`assets/excel-engine.js`) es un subconjunto: no es Excel, pero sigue la documentación de Microsoft en lo que implementa.

## Machine Learning

Pestaña **Machine Learning** dentro de Python. Todo corre en el navegador con datos sintéticos e implementaciones mínimas (`assets/ml-engine.js`), solo para ver la idea:

- **Fuga de datos:** elegir variables con todo el conjunto infla la exactitud sobre etiquetas al azar (el ejemplo de *Common pitfalls* de scikit-learn).
- **Sobreajuste:** polinomio de grado 1 a 12, con la curva de error de entrenamiento y de prueba.
- **Descenso de gradiente:** la tasa de aprendizaje que no llega, converge o diverge.
- **Umbral y métricas:** matriz de confusión, precisión, recall, F1 y la trampa de la exactitud con clases desbalanceadas.
- **Validación cruzada**, **k-means** paso a paso y una **red neuronal** 2-H-1 que entrena en vivo y dibuja su frontera (inspirada en TensorFlow Playground).

Fuentes: ISLP (James y otros, 2023), documentación de scikit-learn, Machine Learning Crash Course de Google y 3Blue1Brown.

## BI

Pestaña **BI** dentro de Excel y BI (`assets/bi-engine.js`, `assets/bi.js`). Simula cómo calcula un modelo de Power BI para las funciones que aparecen; no es Power BI.

## Modo escritorio

A partir de 900 px aparece una barra lateral, el contenido se ensancha y la base de datos se abre como panel. Atajos: `1` a `6` cambian de sección, `P` abre el progreso y `/` enfoca el campo de texto.

## Pruebas

```bash
node tests/lab.test.js      # motor del laboratorio contra SQLite real
node tests/english.test.js  # motor de inglés e integridad del contenido
node tests/think.test.js    # motor de Ve cómo piensa
node tests/excel.test.js    # motor de fórmulas de Excel
node tests/sector.test.js   # cambio de sector
node tests/bi.test.js       # motor de BI
node tests/ml.test.js       # motor de machine learning
```

## Instalar en el celular

- **iPhone (Safari):** abre la página, toca Compartir y luego "Agregar a inicio".
- **Android (Chrome):** abre la página, toca el menú de tres puntos y luego "Agregar a la pantalla principal".

La app queda como un ícono más. El avance se guarda en ese teléfono.

## Correr localmente

```bash
python -m http.server 8000
# abre http://localhost:8000
```

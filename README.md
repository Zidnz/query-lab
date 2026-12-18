# Escalón

Escalón es una app de práctica por escalones para entrevistas de analista de datos: SQL, Python (pandas), inglés de entrevista y razonamiento analítico.

**Ver en línea:** https://zidnz.github.io/query-lab/

## Qué incluye

| Módulo | Escalones |
|---|---|
| SQL | Laboratorio visual (esquema, JOINs, filtro en ON o WHERE, agregar antes de unir, orden de ejecución) y, además, leer, ordenar, completar y escribir consultas que se ejecutan de verdad |
| Python | Leer, ordenar líneas, completar y escribir código pandas (con ejecución opcional en el navegador) |
| Inglés | 12 lecciones con la regla y una prueba, vocabulario con repaso espaciado (escribes, no eliges), ejercicios para encontrar errores, armar, completar, dictar, traducir y hablar con cronómetro y voz |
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

## Modo escritorio

A partir de 900 px aparece una barra lateral, el contenido se ensancha y la base de datos se abre como panel. Atajos: `1` a `5` cambian de sección, `P` abre el progreso y `/` enfoca el campo de texto.

## Pruebas

```bash
node tests/lab.test.js      # motor del laboratorio contra SQLite real
node tests/english.test.js  # motor de inglés e integridad del contenido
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

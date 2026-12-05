# Escalón

Escalón es una app de práctica por escalones para entrevistas de analista de datos: SQL, Python (pandas), inglés de entrevista y razonamiento analítico.

**Ver en línea:** https://zidnz.github.io/query-lab/

## Qué incluye

| Módulo | Escalones |
|---|---|
| SQL | Leer, ordenar piezas, completar huecos y escribir consultas que se ejecutan de verdad |
| Python | Leer, ordenar líneas, completar y escribir código pandas (con ejecución opcional en el navegador) |
| Inglés | Errores típicos de hispanohablantes, oraciones para armar y respuestas de entrevista con cronómetro y voz |
| Análisis | Qué hacer antes de consultar, primeras consultas exploratorias, casos de negocio y exploración de la base |

## Cómo funciona

- Es una sola página estática: no hay servidor ni base de datos en línea.
- La base de práctica (`drivers`, `trips`, `online_hours`) se crea en el navegador con [sql.js](https://github.com/sql-js/sql.js) (SQLite compilado a WebAssembly), incluido en `vendor/`.
- La ejecución de Python usa [Pyodide](https://pyodide.org) y se descarga solo si la pides.
- El avance, tu nombre, tus niveles y la paleta (8 opciones) se guardan en el `localStorage` del navegador.
- Incluye pantalla de bienvenida con selector de nivel por área (básico, intermedio, avanzado) y un tablero de progreso con métricas por escalón, dificultad y tipo de ejercicio.
- Los datos son sintéticos e incluyen un viaje duplicado y un conductor sin ciudad a propósito, para practicar revisión de calidad.

## Instalar en el celular

- **iPhone (Safari):** abre la página, toca Compartir y luego "Agregar a inicio".
- **Android (Chrome):** abre la página, toca el menú de tres puntos y luego "Agregar a la pantalla principal".

La app queda como un ícono más. El avance se guarda en ese teléfono.

## Correr localmente

```bash
python -m http.server 8000
# abre http://localhost:8000
```

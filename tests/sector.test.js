// Pruebas del cambio de sector: node tests/sector.test.js
const S = require('../assets/sector.js');
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALLA:', m); } };
const didi = S.translator('didi');
ok(didi('drivers y trips') === 'drivers y trips', 'didi no cambia nada');
const e = S.translator('ecom'), a = S.translator('aero'), f = S.translator('farma');
ok(e('SELECT trip_id FROM trips JOIN drivers ON driver_id') === 'SELECT order_id FROM orders JOIN sellers ON seller_id', 'identificadores en una pasada');
ok(e('trip_date, distance_km, fare_mxn, vehicle_type, online_hours') === 'order_date, weight_kg, amount_mxn, channel, shift_hours', 'columnas');
ok(e('Los conductores con más viajes') === 'Los vendedores con más pedidos', 'prosa plural');
ok(e('pero en el total los autos ganan') === 'pero en el total las ventas en tienda ganan', 'concordancia de género');
ok(a('Conductores que nunca han viajado') === 'Pilotos que nunca han volado', 'verbo');
ok(f('Horas conectado por conductor') === 'Horas en ruta por representante', 'horas conectado');
ok(e('la hora conectada') === 'la hora en turno', 'hora conectada');
ok(e('autopista y motocicleta') === 'autopista y motocicleta', 'no toca palabras que contienen la clave');
ok(e('mis_trips_tabla') === 'mis_trips_tabla', 'no toca identificadores más largos');
ok(a("trips['fare_mxn']") === "flights['fare_mxn']", 'aerolínea conserva fare_mxn');
const rx = S.walk([/\[\s*trips\s*\]/i], e)[0];
ok(rx instanceof RegExp && rx.source.indexOf('orders') >= 0 && rx.flags === 'i', 'traduce expresiones regulares');
// apply sobre un contexto falso
const ctx = { TABLES: { drivers: { cols: ['driver_id', 'vehicle_type'], rows: [[1, 'auto'], [2, 'moto']], desc: 'Un conductor' }, trips: { cols: ['trip_id', 'driver_id'], rows: [], desc: 'Un viaje' } },
  MODS: { sql: { desc: 'drivers', ex: [{ id: 's1', t: 'mc', a: 1, lang: 'sql', code: 'SELECT * FROM trips', opts: ['viajes'] }] }, en: { ex: [{ id: 'e1', text: 'drivers' }] } }, CHEATS: { sql: 'drivers', en: 'drivers' } };
S.apply('aero', ctx);
ok(Object.keys(ctx.TABLES).join() === 'pilots,flights', 'renombra tablas');
ok(ctx.TABLES.pilots.cols.join() === 'pilot_id,aircraft' && ctx.TABLES.pilots.rows[0][1] === 'jet' && ctx.TABLES.pilots.rows[1][1] === 'regional', 'columnas y categorías');
ok(ctx.MODS.sql.ex[0].code === 'SELECT * FROM flights' && ctx.MODS.sql.ex[0].opts[0] === 'vuelos' && ctx.MODS.sql.ex[0].id === 's1', 'ejercicios, sin tocar id');
ok(ctx.MODS.en.ex[0].text === 'drivers' && ctx.CHEATS.en === 'drivers' && ctx.CHEATS.sql === 'pilots', 'inglés intacto');
ok(Object.keys(S.SECTORS).length === 4, 'cuatro sectores');
console.log(`${n} comprobaciones, ${fails} fallas`); process.exit(fails ? 1 : 0);

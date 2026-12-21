/* Sector de práctica: el mismo esquema (personas, eventos, actividad) con otro vocabulario.
   Los datos y los números no cambian, así que todas las respuestas siguen siendo correctas.
   Reescribe tablas, columnas, categorías y enunciados de SQL, Python y Análisis en una sola pasada.
   Debe cargarse después de TABLES, MODS y CHEATS y antes del script principal. window.SECTOR */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SECTOR = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const KEY = 'escalon-sector';
  const SECTORS = {
    didi: { name: 'Movilidad', who: 'Conductores, viajes y horas conectado, como en una app de transporte.', ex: 'DiDi, Uber, Cabify', map: {} },
    ecom: { name: 'E-commerce y retail', who: 'Vendedores, pedidos y horas en turno, con canal tienda u online.', ex: 'Liverpool, Mercado Libre, Coppel',
      map: { drivers: 'sellers', driver_id: 'seller_id', trips: 'orders', trip_id: 'order_id', trip_date: 'order_date', fare_mxn: 'amount_mxn', distance_km: 'weight_kg', vehicle_type: 'channel', online_hours: 'shift_hours',
        conductor: 'vendedor', conductores: 'vendedores', Conductor: 'Vendedor', Conductores: 'Vendedores', viaje: 'pedido', viajes: 'pedidos', Viaje: 'Pedido', Viajes: 'Pedidos',
        viajado: 'vendido', 'viajó': 'vendió', tarifa: 'venta', tarifas: 'ventas', flota: 'plantilla', pasajeros: 'clientes', 'tipo de vehículo': 'canal', motos: 'ventas online', autos: 'ventas en tienda', 'los autos': 'las ventas en tienda', 'Los autos': 'Las ventas en tienda',
        'plataforma de transporte': 'tienda en línea', km: 'kg' },
      values: { auto: 'tienda', moto: 'online' }, hours: 'en turno' },
    aero: { name: 'Aerolínea', who: 'Pilotos, vuelos y horas de servicio, con aeronave regional o jet.', ex: 'Viva Aerobus, Volaris, Aeroméxico',
      map: { drivers: 'pilots', driver_id: 'pilot_id', trips: 'flights', trip_id: 'flight_id', trip_date: 'flight_date', distance_km: 'delay_min', vehicle_type: 'aircraft', online_hours: 'duty_hours',
        conductor: 'piloto', conductores: 'pilotos', Conductor: 'Piloto', Conductores: 'Pilotos', viaje: 'vuelo', viajes: 'vuelos', Viaje: 'Vuelo', Viajes: 'Vuelos',
        viajado: 'volado', 'viajó': 'voló', flota: 'flota', 'tipo de vehículo': 'tipo de aeronave', motos: 'aeronaves regionales', autos: 'aeronaves jet', 'los autos': 'las aeronaves jet', 'Los autos': 'Las aeronaves jet',
        'plataforma de transporte': 'aerolínea', km: 'min' },
      values: { auto: 'jet', moto: 'regional' }, hours: 'de servicio' },
    farma: { name: 'Farmacéutica', who: 'Representantes médicos, pedidos y horas en ruta, en auto o moto.', ex: 'Carnot, Bayer, Sanofi',
      map: { drivers: 'reps', driver_id: 'rep_id', trips: 'orders', trip_id: 'order_id', trip_date: 'order_date', fare_mxn: 'amount_mxn', online_hours: 'route_hours',
        conductor: 'representante', conductores: 'representantes', Conductor: 'Representante', Conductores: 'Representantes', viaje: 'pedido', viajes: 'pedidos', Viaje: 'Pedido', Viajes: 'Pedidos',
        viajado: 'vendido', 'viajó': 'vendió', tarifa: 'venta', tarifas: 'ventas', flota: 'fuerza de ventas', pasajeros: 'médicos', 'plataforma de transporte': 'farmacéutica' },
      values: {}, hours: 'en ruta' }
  };

  function current() { try { const s = localStorage.getItem(KEY); return SECTORS[s] ? s : 'didi'; } catch (e) { return 'didi'; } }
  function set(k) { try { localStorage.setItem(KEY, k); } catch (e) { } }

  function translator(k) {
    const S = SECTORS[k]; if (!S || k === 'didi') return s => s;
    const keys = Object.keys(S.map).sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp('(?<![\\wÁÉÍÓÚáéíóúñÑ])(' + keys.join('|') + ')(?![\\wÁÉÍÓÚáéíóúñÑ])', 'g');
    const hrs = /\b([Hh]oras?) conectad[oa]s?\b/g;
    return s => s.replace(hrs, (m, h) => h + ' ' + S.hours).replace(re, w => S.map[w]);
  }
  function walk(o, T, skip) {
    if (typeof o === 'string') return T(o);
    if (o instanceof RegExp) return new RegExp(T(o.source), o.flags);
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) o[i] = walk(o[i], T, skip); return o; }
    if (o && typeof o === 'object') { for (const k of Object.keys(o)) if (!skip || skip.indexOf(k) < 0) o[k] = walk(o[k], T, skip); return o; }
    return o;
  }
  // Aplica el sector a las estructuras de la app (llamado desde el navegador).
  function apply(k, ctx) {
    const S = SECTORS[k]; if (!S || k === 'didi') return false;
    const T = translator(k);
    const tables = ctx.TABLES, names = Object.keys(tables), copy = {};
    names.forEach(n => { copy[n] = tables[n]; delete tables[n]; });
    names.forEach(n => {
      const t = copy[n], vi = t.cols.indexOf('vehicle_type');
      if (vi >= 0 && S.values) t.rows.forEach(r => { if (S.values[r[vi]]) r[vi] = S.values[r[vi]]; });
      t.cols = t.cols.map(T); t.desc = T(t.desc);
      tables[T(n)] = t;
    });
    ['sql', 'py', 'an'].forEach(m => { if (ctx.MODS[m]) walk(ctx.MODS[m], T, ['id', 't', 'color', 'hex', 'lang', 'a']); });
    if (ctx.CHEATS) ['sql', 'py', 'an'].forEach(m => { if (typeof ctx.CHEATS[m] === 'string') ctx.CHEATS[m] = T(ctx.CHEATS[m]); });
    return true;
  }
  return { SECTORS, KEY, current, set, translator, walk, apply };
});

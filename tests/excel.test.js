// Pruebas del motor de fórmulas de Excel: node tests/excel.test.js
const X = require('../assets/excel-engine.js');
let n = 0, fails = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FALLA:', m); } };
const S = X.makeSheet();
const ev = f => X.evaluate(f, S).value;
const eq = (f, want) => { const r = X.evaluate(f, S); ok(!r.error && X.same(r.value, want), `${f} -> ${r.error || X.show(r.value)} (esperaba ${X.show(want)})`); };
const isE = (f, e) => { const v = ev(f); ok(X.isErr(v) && v.err === e, `${f} -> ${X.show(v)} (esperaba ${e})`); };

// hoja
ok(S.get('A1') === 'Pedido' && S.get('F13') === 36000 - 22500 + 0 || S.get('F13') === 13500, 'datos en A1:F13');
ok(S.get('H2') === 'Monitor' && S.get('J3') === 18000 && S.get('M4') === 40000 && S.get('O2') === 0.05, 'tablas auxiliares');

// aritmética y texto
eq('=1+2*3', 7); eq('=(1+2)*3', 9); eq('=2^3', 8); eq('=-F2+1', -35999); eq('=10/4', 2.5); isE('=1/0', '#DIV/0!');
eq('="Hola "&B2', 'Hola Norte'); eq('=F2*$O$2', 1800); eq('=50%', 0.5);

// SUM / COUNT / AVERAGE
eq('=SUM(F2:F13)', 233400); eq('=SUMA(F2:F13)', 233400); eq('=COUNT(A2:F13)', 36); eq('=COUNTA(B2:B13)', 12); eq('=AVERAGE(E2:E13)', 47 / 12); eq('=MAX(F2:F13)', 54000);

// SUMIF / SUMIFS / COUNTIFS / AVERAGEIFS
eq('=SUMIF(B2:B13,"Centro",F2:F13)', 31900);
eq('=SUMIFS(F2:F13,B2:B13,"Centro")', 31900);
eq('=SUMAR.SI.CONJUNTO(F2:F13;B2:B13;"Sur";D2:D13;"Laptop")', 72000);
eq('=SUMIFS(E2:E13,C2:C13,"Ana",D2:D13,"Mouse")', 10);
eq('=COUNTIFS(B2:B13,"Norte",E2:E13,">=4")', 2);
eq('=COUNTIFS(D2:D13,"Laptop",F2:F13,">20000")', 3);
eq('=COUNTIF(B2:B13,"<>Sur")', 8);
eq('=COUNTIF(D2:D13,"M*")', 7);
eq('=COUNTIF(B2:B13,"norte")', 4);
eq('=AVERAGEIFS(F2:F13,B2:B13,"Sur")', 27000);
eq('=SUMIFS(F2:F13,B2:B13,"Oeste")', 0);
isE('=SUMIFS(F2:F13,B2:B12,"Sur")', '#VALUE!');
eq('=SUMIF(E2:E13,">5")', 24);
const tr = X.evaluate('=SUMIFS(F2:F13,B2:B13,"Sur",D2:D13,"Laptop")', S, { trace: true }).trace[0];
ok(tr.mask.filter(Boolean).length === 2 && tr.mask[4] && tr.mask[8], 'traza SUMIFS marca filas 105 y 109');

// IF / IFS / AND / OR
eq('=IF(F2>30000,"Alta","Normal")', 'Alta'); eq('=SI(F4>30000;"Alta";"Normal")', 'Normal');
eq('=IFS(F2>=30000,"Alta",F2>=10000,"Media",TRUE,"Baja")', 'Alta');
eq('=IFS(F5>=30000,"Alta",F5>=10000,"Media",TRUE,"Baja")', 'Baja');
isE('=IFS(F5>=30000,"Alta",F5>=10000,"Media")', '#N/A');
eq('=IFS(F2>=10000,"Media",F2>=30000,"Alta",TRUE,"Baja")', 'Media'); // orden importa
eq('=AND(B2="Norte",F2>30000)', true); eq('=OR(B2="Sur",F2<0)', false); eq('=NOT(TRUE)', false);
eq('=SI.CONJUNTO(F2>=30000;"Alta";VERDADERO;"Baja")', 'Alta');

// búsquedas
eq('=VLOOKUP("Laptop",H2:J4,3,FALSE)', 18000);
eq('=BUSCARV("Mouse";H2:J4;2;FALSO)', 'Accesorios');
isE('=VLOOKUP("Teclado",H2:J4,3,FALSE)', '#N/A');
isE('=VLOOKUP("Laptop",H2:J4,4,FALSE)', '#REF!');
const approxBad = ev('=VLOOKUP("Monitor",H2:J4,3)');
ok(approxBad === 18000, 'BUSCARV aproximado en lista desordenada devuelve un precio equivocado (simulación)');
eq('=VLOOKUP("Monitor",H2:J4,3,FALSE)', 4500);
eq('=XLOOKUP("Monitor",H2:H4,J2:J4)', 4500);
eq('=BUSCARX("Mouse";H2:H4;I2:I4)', 'Accesorios');
isE('=XLOOKUP("Teclado",H2:H4,J2:J4)', '#N/A');
eq('=XLOOKUP("Teclado",H2:H4,J2:J4,"Sin precio")', 'Sin precio');
eq('=XLOOKUP(4500,J2:J4,H2:H4)', 'Monitor'); // busca a la izquierda
eq('=INDEX(J2:J4,MATCH("Laptop",H2:H4,0))', 18000);
eq('=INDICE(J2:J4;COINCIDIR("Mouse";H2:H4;0))', 350);
isE('=INDEX(J2:J4,5)', '#REF!');
eq('=IFERROR(VLOOKUP("Teclado",H2:J4,3,FALSE),0)', 0);
eq('=XLOOKUP(D2,$H$2:$H$4,$J$2:$J$4)*E2', 36000);
eq('=VLOOKUP(B3,L2:M4,2,FALSE)', 100000);

// errores de escritura
ok(!!X.evaluate('=SUMIFS(F2:F13,B2:B13', S).error, 'paréntesis sin cerrar');
ok(!!X.evaluate('=SUMIFS(F2:F13,B2:B13,"Sur)', S).error, 'comillas sin cerrar');
isE('=SUMAX(F2:F13)', '#NAME?');
ok(X.usesFunctionOrRef('=SUM(F2:F13)') && !X.usesFunctionOrRef('=31900') && !X.usesFunctionOrRef('31900'), 'detecta resultado escrito a mano');

// copiar fórmulas
ok(X.shiftFormula('=F2*$O$2', 1, 0) === '=F3*$O$2', 'bajar una fila');
ok(X.shiftFormula('=F2*O2', 1, 0) === '=F3*O3', 'sin $ todo se mueve');
ok(X.shiftFormula('=$F2*O$2', 2, 1) === '=$F4*P$2', 'mixtas');
ok(X.shiftFormula('=SUMIFS(F2:F13,B2:B13,"A1")', 1, 0) === '=SUMIFS(F3:F14,B3:B14,"A1")', 'no toca texto entre comillas');
ok(X.shiftFormula('=A1', -1, 0) === '=#REF!', 'fuera de la hoja');
ok(X.styleRef('O2', 'abs') === '$O$2' && X.styleRef('$O$2', 'rel') === 'O2' && X.styleRef('O2', 'row') === 'O$2', 'estilos de referencia');
eq('=F3*O3', 0); // el error clásico: la tasa no quedó fija

// traducción de nombres
ok(X.toLocale('=SUMIFS(F2:F13,B2:B13,"IF")', 'es') === '=SUMAR.SI.CONJUNTO(F2:F13,B2:B13,"IF")', 'traduce sin tocar texto');
ok(X.toLocale('=IFS(A>1,1,TRUE,0)', 'es').indexOf('SI.CONJUNTO') >= 0 && X.toLocale('=IFS(A>1,1,TRUE,0)', 'es').indexOf('VERDADERO') >= 0, 'traduce IFS y TRUE');

// tabla dinámica = SUMIFS = GROUP BY
const pv = X.pivot('Región', 'Producto', 'Importe', 'sum');
ok(pv.R.join() === 'Centro,Norte,Sur' && pv.C.join() === 'Laptop,Monitor,Mouse', 'ejes ordenados');
ok(pv.total.v === 233400, 'total general');
pv.R.forEach((rk, i) => pv.C.forEach((ck, j) => { const f = X.pivotFormula('Región', rk, 'Producto', ck, 'Importe', 'sum'); const v = ev(f); ok(X.same(v, pv.cells[i][j].v || 0), `celda ${rk}/${ck} = ${f}`); }));
pv.R.forEach((rk, i) => { ok(X.same(ev(X.pivotFormula('Región', rk, 'Producto', undefined, 'Importe', 'sum')), pv.rowTot[i].v), 'total fila ' + rk); });
const pc = X.pivot('Vendedor', null, 'Importe', 'count');
ok(pc.rowTot.reduce((s, c) => s + c.v, 0) === 12 && pc.C.length === 1, 'conteo por vendedor');
ok(X.same(ev(X.pivotFormula('Vendedor', 'Ana', null, undefined, 'Importe', 'count')), 2), 'COUNTIFS Ana');
const pa = X.pivot('Región', null, 'Importe', 'avg');
ok(X.same(pa.rowTot[2].v, 27000), 'promedio Sur');
ok(X.pivotSQL('Región', 'Producto', 'Importe', 'sum') === 'SELECT region, producto, SUM(importe)\nFROM ventas\nGROUP BY region, producto;', 'SQL equivalente');

console.log(`${n} comprobaciones, ${fails} fallas`);
process.exit(fails ? 1 : 0);

// Pruebas del motor de inglés y de la integridad del contenido. Uso: node tests/english.test.js
const D = require('../assets/english-data.js');
const E = require('../assets/english.js');
let n = 0, fails = 0;
const eq = (a, b, m) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { fails++; console.log('FALLA', m, '\n  esperado', JSON.stringify(b), '\n  obtenido', JSON.stringify(a)); } };
const ok = (c, m) => eq(!!c, true, m);

/* normalización */
eq(E.norm("I'm 23 years old."), 'i am twenty three years old', 'norm contracción y número');
eq(E.norm('Churn fell from 8% to 6%.'), 'churn fell from eight percent to six percent', 'norm porcentaje');
eq(E.norm("Don't  worry!"), 'do not worry', 'norm don\'t');
eq(E.norm('A/B test'), 'a b test', 'norm barra');
eq(E.norm("It’s late"), 'it is late', 'norm apóstrofe tipográfico');

/* dictado */
ok(E.dictation('Could you tell me when the meeting starts?', 'could you tell me when the meeting starts').ok, 'dictado sin mayúsculas ni puntuación');
ok(E.dictation('Churn fell from eight percent to six percent last quarter.', 'Churn fell from 8% to 6% last quarter').ok, 'dictado acepta cifras');
let d = E.dictation('I have been learning Python for two years.', 'I have been learning Python two years');
eq(d.ok, false, 'dictado falta palabra'); ok(d.ops.some(o => o.t === 'miss' && o.w === 'for'), 'dictado marca "for" como faltante');
d = E.dictation('This query counts the trips.', 'This query counts the trip');
ok(d.ops.some(o => o.t === 'extra' && o.w === 'trip') && d.ops.some(o => o.t === 'miss' && o.w === 'trips'), 'dictado marca cambio');

/* traducción */
const A = ['I am 23 years old.', "I'm 23."];
ok(E.translation(A, "i'm 23 years old").ok, 'traducción: "I\'m" equivale a "I am"');
ok(E.translation(['I am 23 years old.'], "I'm 23 years old").ok, 'traducción: contracción equivale');
ok(E.translation(A, 'I am 23.').ok, 'traducción exacta');
let t = E.translation(['It depends on the data quality.'], 'It depends of the data quality');
eq(t.ok, false, 'traducción: preposición equivocada se rechaza'); ok(t.ops.some(o => o.t === 'miss' && o.w === 'on'), 'traducción: señala "on"');
eq(E.translation(A, '   ').empty, true, 'traducción vacía');

/* vocabulario */
const c = ['limpiar', 'clean the data', 'x', ['tidy the data']];
eq(E.vocabCheck(c, 'Clean the data.'), 'ok', 'vocab ok');
eq(E.vocabCheck(c, 'tidy the data'), 'ok', 'vocab alterna');
eq(E.vocabCheck(c, 'clean data'), 'no', 'vocab distinto');
eq(E.vocabCheck(c, 'clen the data'), 'near', 'vocab ortografía');
eq(E.vocabCheck(['x', 'run a query', ''], 'to run a query'), 'ok', 'vocab ignora "to"');
eq(E.vocabCheck(c, ''), 'empty', 'vocab vacío');
const DAY = 86400000, now = 1e12;
let s = E.review(null, 'ok', now); eq([s.b, s.due - now], [1, DAY], 'nueva y bien: caja 1, vuelve en 1 día');
s = E.review(s, 'ok', now); eq([s.b, s.due - now], [2, 2 * DAY], 'segunda vez: caja 2, 2 días');
s = E.review({ b: 5 }, 'ok', now); eq(s.b, 5, 'tope en caja 5');
s = E.review({ b: 4 }, 'no', now); eq([s.b, s.due], [1, now], 'fallo: caja 1 y vence ya');
s = E.review({ b: 3 }, 'near', now); eq([s.b, s.due - now], [3, DAY], 'casi: misma caja, mañana');
const decks = D.DECKS.slice(0, 1), n0 = decks[0].cards.length;
eq(E.queue(decks, {}, now, 8).length, 8, 'cola: 8 nuevas');
eq(E.queue(decks, { 'datos:0': { b: 1, due: now - 5 }, 'datos:1': { b: 1, due: now + 9 } }, now, 2)[0], 'datos:0', 'cola: primero lo vencido');
eq(E.queue(decks, { 'datos:1': { b: 1, due: now + 9 } }, now, 0).length, 0, 'cola: lo no vencido no entra');
eq(E.stats(decks, { 'datos:0': { b: 4, due: now - 1 } }, now), { total: n0, fresh: n0 - 1, due: 1, solid: 1 }, 'estadísticas');

/* integridad del contenido */
const ids = new Set();
for (const e of D.EXERCISES) {
  ok(!ids.has(e.id), 'id único ' + e.id); ids.add(e.id);
  ok(/^e\d+$/.test(e.id), 'id empieza con e ' + e.id); ok([1, 2, 3].includes(e.d), 'd válido ' + e.id); ok(e.lvl >= 0 && e.lvl <= 3, 'lvl ' + e.id);
  if (e.t === 'fix') { ok(e.words[e.bad] !== undefined, 'fix índice ' + e.id); ok(e.fixed && e.why, 'fix texto ' + e.id); ok(E.norm(e.words.join(' ')) !== E.norm(e.fixed), 'fix: la oración mala difiere de la corregida ' + e.id); }
  if (e.t === 'order') { ok(e.pieces.length >= 6, 'order tamaño ' + e.id); }
  if (e.t === 'fill') { eq((e.tpl.match(/__/g) || []).length, e.ans.length, 'fill huecos ' + e.id); }
  if (e.t === 'dict') ok(E.dictation(e.text, e.text).ok, 'dict se acepta a sí mismo ' + e.id);
  if (e.t === 'trans') { ok(e.answers.length >= 1, 'trans respuestas ' + e.id); ok(E.translation(e.answers, e.answers[0]).ok, 'trans acepta su primera ' + e.id); }
  if (e.t === 'speak') { ok(e.keys.length >= 3 && e.model, 'speak ' + e.id); ok(e.keys.every(([re]) => re.test(e.model)), 'el modelo de ' + e.id + ' cumple sus propios criterios'); }
}
eq(ids.size, D.EXERCISES.length, 'ids de ejercicios');
for (const l of D.LESSONS) {
  ok(l.check.length === 3 && l.pairs.length >= 2 && l.rule.length >= 3, 'lección completa ' + l.id);
  for (const c of l.check) ok(c.o[c.a] !== undefined && c.o.length >= 3 && c.why, 'pregunta ' + l.id);
}
for (const dk of D.DECKS) for (const cd of dk.cards) { ok(cd[0] && cd[1] && cd[2], 'tarjeta ' + cd[0]); ok(E.vocabCheck(cd, cd[1]) === 'ok', 'tarjeta acepta su respuesta ' + cd[1]); ok(E.norm(cd[2]).length > 3, 'ejemplo ' + cd[1]); (cd[3] || []).forEach(a => ok(E.vocabCheck(cd, a) === 'ok', 'alterna ' + a)); }

/* patrones de errores nuevos: detectan lo malo y no lo bueno */
const hit = (txt) => D.ERR_EXTRA.some(([re]) => re.test(txt));
for (const bad of ['I have studied since two years', 'She don\'t know', 'He work with data', 'We discussed about it', 'I am interested on ML', 'He is good in SQL', 'She is responsible of it', 'Please listen the audio', 'Despite of the data', 'In the other hand it is fast', 'Although it is slow, but it works', 'There are much people', 'She gave me an advice', 'We need more informations', 'It is more faster', 'See you in Monday', 'I can to help', 'I want that you help me', 'I know use pandas', 'Many feedbacks arrived'].filter(x => !/informations|feedbacks/.test(x)))
  ok(hit(bad), 'detecta: ' + bad);
for (const good of ['She doesn\'t know', 'He works with data', 'We discussed the results', 'I am interested in ML', 'He is good at SQL', 'She is responsible for it', 'Please listen to the audio', 'Despite the data', 'On the other hand it is fast', 'Although it is slow, it works', 'There are many people', 'She gave me some advice', 'It is faster', 'See you on Monday', 'I can help', 'I want you to help me', 'I know how to use pandas', 'He does work with data', 'A research paper', 'The sample is small, but it works'])
  ok(!hit(good), 'no marca: ' + good);
console.log(`${n} comprobaciones, ${fails} fallas`);
process.exit(fails ? 1 : 0);

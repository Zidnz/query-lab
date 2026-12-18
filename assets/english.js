/* Módulo de inglés: motor puro (E), tipos de ejercicio nuevos (dictado, traducir), lecciones y vocabulario.
   El motor no toca el DOM y se prueba en Node (tests/english.test.js). La interfaz usa window.APP, que expone index.html. */
(function (root) {
  'use strict';
  const D = root.ENDATA;
  const E = {};
  const DAY = 86400000;

  /* ---------- normalización y comparación ---------- */
  const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const numWord = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  E.norm = s => {
    let t = String(s == null ? '' : s).toLowerCase().replace(/[\u2018\u2019\u00b4`]/g, "'");
    t = t.replace(/%/g, ' percent ').replace(/\//g, ' ')
      .replace(/\bcan't\b/g, 'cannot').replace(/\bwon't\b/g, 'will not').replace(/\blet's\b/g, 'let us')
      .replace(/n't\b/g, ' not').replace(/\b(i|you|we|they)'re\b/g, '$1 are').replace(/\b(i)'m\b/g, 'i am')
      .replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/'d\b/g, ' would')
      .replace(/\b(it|that|there|here|what|who)'s\b/g, '$1 is');
    t = t.replace(/\b\d{1,2}\b/g, m => numWord(+m));
    t = t.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    return t;
  };
  const toks = s => { const n = E.norm(s); return n ? n.split(' ') : []; };
  E.toks = toks;

  function lcsTable(a, b) {
    const m = a.length, n = b.length, t = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    return t;
  }
  // Operaciones alineadas: ok (coincide), miss (estaba en el objetivo y falta), extra (lo escribiste y sobra).
  E.diff = (target, typed) => {
    const a = toks(target), b = toks(typed), t = lcsTable(a, b), ops = [];
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) { ops.push({ w: a[i], t: 'ok' }); i++; j++; }
      else if (j >= b.length || (i < a.length && t[i + 1][j] >= t[i][j + 1])) { ops.push({ w: a[i], t: 'miss' }); i++; }
      else { ops.push({ w: b[j], t: 'extra' }); j++; }
    }
    return ops;
  };
  E.dictation = (target, typed) => {
    const ops = E.diff(target, typed), n = toks(target).length, hit = ops.filter(o => o.t === 'ok').length;
    return { ok: ops.every(o => o.t === 'ok') && n > 0, acc: n ? hit / n : 0, ops };
  };
  E.translation = (answers, typed) => {
    const nt = E.norm(typed);
    if (!nt) return { ok: false, empty: true };
    if (answers.some(a => E.norm(a) === nt)) return { ok: true };
    let best = null, bf = -1;
    for (const a of answers) {
      const x = toks(a), y = toks(typed), l = lcsTable(x, y)[0][0], f = x.length && y.length ? 2 * l / (x.length + y.length) : 0;
      if (f > bf) { bf = f; best = a; }
    }
    return { ok: false, best, f1: bf, ops: E.diff(best, typed) };
  };

  /* ---------- vocabulario: comparar y repasar ---------- */
  const editDist = (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i].concat(new Array(n).fill(0))); for (let j = 0; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
  const strip = s => E.norm(s).replace(/^to /, '').replace(/^the /, '').trim();
  E.vocabCheck = (card, typed) => {
    const t = strip(typed); if (!t) return 'empty';
    const goods = [card[1]].concat(card[3] || []).map(strip);
    if (goods.includes(t)) return 'ok';
    if (goods.some(g => g.length > 7 && editDist(g, t) <= 1)) return 'near';
    return 'no';
  };
  E.INTERVALS = [1, 2, 4, 8, 16]; // días de espera según la caja a la que llegas (1 a 5)
  E.review = (st, result, now) => {
    const b0 = st ? st.b : 0;
    if (result === 'ok') { const b = Math.min(5, b0 + 1); return { b, due: now + E.INTERVALS[b - 1] * DAY, n: (st ? st.n : 0) + 1 }; }
    if (result === 'near') { const b = Math.max(1, b0); return { b, due: now + DAY, n: (st ? st.n : 0) + 1 }; }
    return { b: 1, due: now, n: (st ? st.n : 0) + 1, lapses: ((st && st.lapses) || 0) + 1 };
  };
  E.cardId = (deck, i) => deck + ':' + i;
  E.queue = (decks, vocab, now, newLimit) => {
    const due = [], fresh = [];
    for (const d of decks) d.cards.forEach((c, i) => { const id = E.cardId(d.id, i), st = vocab[id]; if (!st) fresh.push(id); else if (st.due <= now) due.push([st.due, id]); });
    due.sort((x, y) => x[0] - y[0]);
    return due.map(x => x[1]).concat(fresh.slice(0, Math.max(0, newLimit)));
  };
  E.stats = (decks, vocab, now) => {
    let total = 0, fresh = 0, due = 0, solid = 0;
    for (const d of decks) d.cards.forEach((c, i) => { total++; const st = vocab[E.cardId(d.id, i)]; if (!st) fresh++; else { if (st.due <= now) due++; if (st.b >= 4) solid++; } });
    return { total, fresh, due, solid };
  };

  /* ---------- parches sobre el resto de la app ---------- */
  E.install = function (M, ERR, CHEATS) {
    if (!M || !M.en) return;
    const en = M.en;
    en.levels[3] = ['Producir', 'Aquí ya no eliges: dictas lo que oyes, traduces del español y hablas. Es lo más parecido a usar el inglés de verdad.'];
    en.desc = 'Inglés de trabajo para quien piensa en español: lecciones con la regla, vocabulario que se repasa a intervalos y ejercicios para encontrar, armar, completar y producir.';
    const have = new Set(en.ex.map(e => e.id));
    D.EXERCISES.forEach(e => { if (!have.has(e.id)) en.ex.push(Object.assign({}, e)); });
    if (ERR) D.ERR_EXTRA.forEach(r => ERR.push(r));
    if (CHEATS && CHEATS.en && CHEATS.en.indexOf('Los diez errores') < 0) CHEATS.en = D.CHEAT_EXTRA + CHEATS.en;
  };

  root.ENX = E;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  if (typeof document === 'undefined') return;

  /* =====================================================================
     INTERFAZ
     ===================================================================== */
  const app = () => root.APP;
  const q = (r, s) => r.querySelector(s), qa = (r, s) => Array.from(r.querySelectorAll(s));
  const SPK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  const canSpeak = () => !!(root.speechSynthesis && root.SpeechSynthesisUtterance);
  function say(text, rate) {
    try {
      const s = root.speechSynthesis; if (!s) return false; s.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate || 0.9;
      const v = s.getVoices().find(v => /en[-_]US/i.test(v.lang)); if (v) u.voice = v; s.speak(u); return true;
    } catch (e) { return false; }
  }
  const spkBtn = (text, label) => `<button type="button" class="en-spk" data-say="${esc(text)}" aria-label="${label || 'Escuchar'}">${SPK}</button>`;
  function bindSay(rootEl) { rootEl.addEventListener('click', ev => { const b = ev.target.closest('[data-say]'); if (b && rootEl.contains(b)) { if (!say(b.dataset.say)) b.title = 'Tu navegador no tiene voz'; } }); }
  const diffHTML = ops => '<p class="en-diff">' + ops.map(o => o.t === 'ok' ? `<span>${esc(o.w)}</span>` : o.t === 'miss' ? `<span class="miss" title="Faltó">${esc(o.w)}</span>` : `<span class="extra" title="Sobró">${esc(o.w)}</span>`).join(' ') + '</p><p class="note">Verde subrayado: te faltó. Rojo tachado: sobró.</p>';

  /* ---------- tipos de ejercicio ---------- */
  function rDict(e) {
    const A = app(), ok = canSpeak();
    A.$('#body').innerHTML = `<p class="prompt">Escucha la oración y escribe exactamente lo que oyes. Puedes repetirla las veces que quieras.</p>
      ${ok ? `<div class="en-dict"><button type="button" class="pill sky" id="dPlay">${SPK} Escuchar</button><button type="button" class="pill ghost" id="dSlow">Más lenta</button></div>` : '<div class="fb no"><b class="h">Tu navegador no tiene voz</b><p>Sin voz no hay dictado. Puedes ver el texto y escribirlo para practicar la ortografía.</p></div>'}
      <textarea id="dAns" class="prose" rows="3" autocapitalize="off" spellcheck="false" placeholder="Escribe aquí lo que oyes..." aria-label="Lo que oyes"></textarea>`;
    if (ok) { A.$('#dPlay').addEventListener('click', () => say(e.text, 0.9)); A.$('#dSlow').addEventListener('click', () => say(e.text, 0.6)); }
    A.acts('<button type="button" class="pill coral" id="dChk">Revisar</button><button type="button" class="pill ghost" id="dSol">Ver el texto</button>');
    let tries = 0;
    A.$('#dChk').addEventListener('click', () => {
      const t = A.$('#dAns').value; if (!t.trim()) return A.fb(false, 'Escribe lo que oyes', '<p>Aunque sea una parte: así sabes qué se te escapa.</p>');
      tries++; const r = E.dictation(e.text, t);
      if (r.ok) { A.mark(e.id, tries === 1 ? 'ok' : 'ok'); A.fb(true, 'Exacto', `<p>${esc(e.text)}</p><p class="note">Comparo palabras, no mayúsculas ni puntuación.</p>`); }
      else { A.mark(e.id, 'try'); A.fb(false, Math.round(r.acc * 100) + '% de las palabras', diffHTML(r.ops) + '<p>Escúchala otra vez, más lenta, y corrige. No te muestro el texto completo hasta que lo pidas.</p>'); }
    });
    A.$('#dSol').addEventListener('click', () => { A.mark(e.id, 'sol'); A.fb(false, 'El texto', `<p>${esc(e.text)}</p><p class="note">Escúchala mientras la lees y vuelve a intentarlo sin mirar.</p>` + spkBtn(e.text, 'Escuchar la oración')); });
  }

  function rTrans(e) {
    const A = app();
    A.$('#body').innerHTML = `<p class="prompt">Traduce al inglés. Piensa en cómo lo diría alguien que habla inglés, no en palabra por palabra.</p>
      <div class="en-es">${esc(e.es)}</div>
      <textarea id="tAns" class="prose" rows="3" autocapitalize="sentences" spellcheck="false" placeholder="Write it in English..." aria-label="Tu traducción"></textarea>`;
    A.acts('<button type="button" class="pill coral" id="tChk">Revisar</button><button type="button" class="pill ghost" id="tSol">Ver respuestas aceptadas</button>');
    A.$('#tChk').addEventListener('click', () => {
      const t = A.$('#tAns').value, r = E.translation(e.answers, t);
      if (r.empty) return A.fb(false, 'Escribe tu traducción', '<p>Aunque sea con dudas.</p>');
      if (r.ok) { A.mark(e.id, 'ok'); A.fb(true, 'Correcto', `<p>${esc(t.trim())}</p>` + spkBtn(t.trim(), 'Escuchar') + `<p class="note">Otras versiones aceptadas: ${e.answers.filter(a => E.norm(a) !== E.norm(t)).slice(0, 2).map(esc).join(' · ') || 'ninguna más'}.</p>`); return; }
      A.mark(e.id, 'try');
      const errs = typeof englishErrors === 'function' ? englishErrors(t) : [];
      A.fb(false, r.f1 >= 0.75 ? 'Casi' : 'Todavía no', `<p>Comparado con la versión más parecida:</p>${diffHTML(r.ops)}` +
        (errs.length ? errs.map(x => `<div class="err"><s>${esc(x.found)}</s> → <ins>${esc(x.good)}</ins><br><span class="note">${x.why}</span></div>`).join('') : '') +
        '<p class="note">Compruebo contra varias versiones correctas. Si la tuya es natural pero distinta, compárala con las aceptadas: mi lista no es exhaustiva.</p>');
    });
    A.$('#tSol').addEventListener('click', () => { A.mark(e.id, 'sol'); A.fb(false, 'Aceptadas', '<ul class="en-acc">' + e.answers.slice(0, 4).map(a => `<li>${esc(a)} ${spkBtn(a)}</li>`).join('') + '</ul><p class="note">Vuelve a escribirla de memoria.</p>'); });
  }
  root.XTYPES = Object.assign(root.XTYPES || {}, { dict: rDict, trans: rTrans });
  root.XLBL = Object.assign(root.XLBL || {}, { dict: 'Dictado', trans: 'Traducir' });

  /* ---------- panel: Lecciones ---------- */
  const LVC = { A2: 'var(--good)', B1: 'var(--en)', B2: 'var(--an)' };
  function mountLessons(el) {
    const A = app(), st = { id: null };
    const best = id => { const P = A.P(); return (P.lessons || {})[id]; };
    const saveBest = (id, n) => { const P = A.P(); P.lessons = P.lessons || {}; if (!(P.lessons[id] >= n)) P.lessons[id] = n; A.save(); };
    function list() {
      const done = D.LESSONS.filter(l => best(l.id) === 3).length;
      el.innerHTML = `<section class="card lb-hero en-hero"><span class="lb-kick">INGLÉS · LECCIONES</span><h1>La regla, el error y la prueba</h1>
        <p>Cada lección parte de un error que comete quien piensa en español. Lees la regla, ves el error junto a la corrección, escuchas la oración correcta y te comprueban con tres preguntas.</p>
        <div class="en-prog"><b>${done} de ${D.LESSONS.length}</b> lecciones con 3 de 3</div></section>
        <div class="en-grid">${D.LESSONS.map(l => { const b = best(l.id); return `<button type="button" class="card en-lcard" data-l="${l.id}" style="--lc:${LVC[l.lvl]}"><span class="en-lvl">${l.lvl}</span><h3>${esc(l.title)}</h3><p>${esc(l.hook)}</p><span class="en-st${b === 3 ? ' ok' : ''}">${b == null ? 'Sin hacer' : b + ' de 3'}</span></button>`; }).join('')}</div>
        <p class="note en-disc">Material propio, sin revisión de un profesor. Las reglas son las habituales, pero ante una duda de fondo contrástalas con una gramática o con tu profesor.</p>`;
      qa(el, '[data-l]').forEach(b => b.addEventListener('click', () => { st.id = b.dataset.l; detail(); window.scrollTo(0, 0); }));
    }
    function detail() {
      const L = D.LESSONS.find(x => x.id === st.id);
      el.innerHTML = `<button type="button" class="back" id="enBack"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>Lecciones</button>
        <section class="card en-lesson" style="--lc:${LVC[L.lvl]}"><span class="en-lvl">${L.lvl}</span><h2>${esc(L.title)}</h2>
          <div class="lb-call warn"><b>El error</b><p>${esc(L.hook)}</p></div>
          <h3>La regla</h3><ul class="en-rule">${L.rule.map(r => `<li>${r}</li>`).join('')}</ul>
          ${L.say ? `<h3>Escúchalo</h3><div class="en-say">${L.say.map(s => `<div>${esc(s)} ${spkBtn(s)}</div>`).join('')}</div>` : ''}
          <h3>Error y corrección</h3><div class="en-pairs">${L.pairs.map(p => `<div class="en-pair"><div class="bad"><s>${esc(p[0])}</s></div><div class="good"><ins>${esc(p[1])}</ins>${L.say ? '' : spkBtn(p[1].replace(/\s*\(.*$/, ''), 'Escuchar la correcta')}</div><p>${p[2]}</p></div>`).join('')}</div>
          <h3>Ponte a prueba</h3><div id="enQ"></div></section>`;
      bindSay(el); q(el, '#enBack').addEventListener('click', () => { st.id = null; list(); window.scrollTo(0, 0); });
      quiz(L);
    }
    function quiz(L) {
      const box = q(el, '#enQ'); let i = 0, ok = 0;
      const step = () => {
        if (i >= L.check.length) { saveBest(L.id, ok); box.innerHTML = `<div class="fb ${ok === 3 ? 'ok' : 'no'}"><b class="h">${ok} de 3</b><p>${ok === 3 ? 'Lo tienes. Ahora busca este patrón en los ejercicios de Errores.' : 'Relee la regla y vuelve a intentarlo: tu mejor resultado se guarda.'}</p></div><div class="acts"><button type="button" class="pill ghost" id="enAgain">Otra vez</button></div>`; q(box, '#enAgain').addEventListener('click', () => { i = 0; ok = 0; step(); }); return; }
        const c = L.check[i], ord = A.shuffle(c.o.map((_, k) => k), (i + 3) * 17 + L.id.length);
        box.innerHTML = `<p class="prompt">${i + 1} de ${L.check.length}. ${esc(c.q)}</p><div class="opts">${ord.map(k => `<button type="button" class="opt" data-o="${k}">${esc(c.o[k])}</button>`).join('')}</div><div id="enFb"></div>`;
        let first = true;
        box.addEventListener('click', function h(ev) {
          const b = ev.target.closest('.opt'); if (!b || !box.contains(b)) return; const k = +b.dataset.o;
          if (k === c.a) { b.classList.add('right'); if (first) ok++; qa(box, '.opt').forEach(x => x.disabled = true); q(box, '#enFb').innerHTML = `<div class="fb ok"><b class="h">${first ? 'Correcto' : 'Ahora sí'}</b><p>${esc(c.why)}</p></div><div class="acts"><button type="button" class="pill coral" id="enNext">${i + 1 < L.check.length ? 'Siguiente' : 'Ver resultado'}</button></div>`; box.removeEventListener('click', h); q(box, '#enNext').addEventListener('click', () => { i++; step(); }); }
          else { b.classList.add('wrong'); b.disabled = true; first = false; }
        });
      };
      step();
    }
    list();
  }

  /* ---------- panel: Vocabulario ---------- */
  function mountVocab(el) {
    const A = app(), now = () => Date.now();
    const S = { screen: 'home', queue: [], idx: 0, res: { ok: 0, near: 0, no: 0 }, retry: [], shown: null, newLimit: 8 };
    const P = () => A.P();
    const vocab = () => { const p = P(); p.vocab = p.vocab || {}; return p.vocab; };
    const active = () => { const sel = P().vocabDecks; return D.DECKS.filter(d => !sel || sel[d.id] !== false); };
    const cardOf = id => { const [d, i] = id.split(':'); const deck = D.DECKS.find(x => x.id === d); return { deck, card: deck.cards[+i] }; };
    const today = () => new Date().toDateString();
    const introLeft = () => { const p = P(); if (!p.vocabDay || p.vocabDay.d !== today()) p.vocabDay = { d: today(), n: 0 }; return Math.max(0, S.newLimit - p.vocabDay.n); };
    function home() {
      const st = E.stats(active(), vocab(), now()), left = introLeft(), will = Math.min(st.fresh, left), total = st.due + will;
      const sel = P().vocabDecks || {};
      el.innerHTML = `<section class="card lb-hero en-hero"><span class="lb-kick">INGLÉS · VOCABULARIO</span><h1>Recuerda el inglés, no lo reconozcas</h1>
        <p>Te doy la frase en español y tú escribes la versión en inglés. Si fallas, vuelve pronto; si aciertas, tarda más en volver. Escribirla cuesta más que elegirla, y por eso funciona mejor.</p>
        <div class="en-stats"><div><b>${st.due}</b><span>para repasar</span></div><div><b>${st.fresh}</b><span>nuevas</span></div><div><b>${st.solid}</b><span>bien aprendidas</span></div><div><b>${st.total}</b><span>en total</span></div></div>
        <div class="acts"><button type="button" class="pill coral" id="vGo"${total ? '' : ' disabled'}>${total ? 'Empezar (' + total + ')' : 'Nada por hoy'}</button>${st.fresh > will ? '<button type="button" class="pill ghost" id="vMore">Añadir 8 nuevas</button>' : ''}</div></section>
        <section class="card"><h3 class="ct">Mazos</h3><div class="en-decks">${D.DECKS.map(d => { const s = E.stats([d], vocab(), now()); return `<label class="en-deck"><input type="checkbox" data-d="${d.id}"${sel[d.id] === false ? '' : ' checked'}><span><b>${esc(d.name)}</b><small>${d.cards.length} tarjetas · ${s.solid} bien aprendidas</small></span></label>`; }).join('')}</div>
        <p class="note">Las respuestas aceptan variantes comunes. "Casi" cuenta cuando te falla una letra: no avanzas de caja, pero tampoco retrocedes.</p></section>`;
      const go = q(el, '#vGo'); if (go) go.addEventListener('click', start);
      const more = q(el, '#vMore'); if (more) more.addEventListener('click', () => { S.newLimit += 8; home(); });
      qa(el, '[data-d]').forEach(c => c.addEventListener('change', () => { const p = P(); p.vocabDecks = p.vocabDecks || {}; p.vocabDecks[c.dataset.d] = c.checked; A.save(); home(); }));
    }
    function start() {
      S.queue = E.queue(active(), vocab(), now(), introLeft()); S.idx = 0; S.res = { ok: 0, near: 0, no: 0 }; S.retry = []; S.screen = 'study'; showCard();
    }
    function bar() { return `<div class="bar" style="margin:6px 0 14px"><i style="width:${S.queue.length ? S.idx / S.queue.length * 100 : 0}%;background:var(--en)"></i></div>`; }
    function showCard() {
      if (S.idx >= S.queue.length) {
        if (S.retry.length) { S.queue = S.queue.concat(S.retry); S.retry = []; }
        else return done();
      }
      const id = S.queue[S.idx], { deck, card } = cardOf(id), s = vocab()[id], box = s ? s.b : 0;
      S.shown = null;
      el.innerHTML = `<button type="button" class="back" id="vBack"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>Vocabulario</button>
        <section class="card en-study"><div class="exhead"><span class="c">${esc(deck.name)} · ${S.idx + 1} de ${S.queue.length}</span><span class="en-box" aria-label="Caja ${box} de 5">${[1, 2, 3, 4, 5].map(n => `<i${n <= box ? ' class="on"' : ''}></i>`).join('')}</span></div>${bar()}
          <p class="lbl">Dilo en inglés</p><div class="en-es">${esc(card[0])}</div>
          <input id="vIn" class="en-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Tu respuesta en inglés" placeholder="Escribe en inglés...">
          <div id="vFb" aria-live="polite"></div><div class="acts" id="vActs"><button type="button" class="pill coral" id="vChk">Comprobar</button><button type="button" class="pill ghost" id="vDont">No me acuerdo</button></div></section>`;
      q(el, '#vBack').addEventListener('click', () => { S.screen = 'home'; home(); });
      const inp = q(el, '#vIn'); inp.focus();
      const grade = r => {
        if (S.shown) return; S.shown = r; const p = P(), v = vocab(), prev = v[id];
        if (!prev && r !== 'empty') { p.vocabDay = p.vocabDay || { d: today(), n: 0 }; if (p.vocabDay.d !== today()) p.vocabDay = { d: today(), n: 0 }; p.vocabDay.n++; }
        v[id] = E.review(prev, r, now()); A.save(); S.res[r]++; if (r === 'no') S.retry.push(id);
        const head = r === 'ok' ? '<div class="fb ok"><b class="h">Correcto</b>' : r === 'near' ? '<div class="fb no"><b class="h">Casi: revisa la ortografía</b>' : '<div class="fb no"><b class="h">' + (inp.value.trim() ? 'No es esa' : 'Esta es la respuesta') + '</b>';
        q(el, '#vFb').innerHTML = head + `<p class="en-ans">${esc(card[1])} ${spkBtn(card[1])}</p><p class="note">${esc(card[2])} ${spkBtn(card[2], 'Escuchar el ejemplo')}</p>${card[3] && card[3].length ? '<p class="note">También: ' + card[3].slice(0, 2).map(esc).join(' · ') + '</p>' : ''}${r === 'no' ? '<p class="note">Volverá a salir al final de esta ronda.</p>' : ''}</div>`;
        q(el, '#vActs').innerHTML = '<button type="button" class="pill coral" id="vNext">Siguiente</button>';
        inp.disabled = true; const nx = q(el, '#vNext'); nx.focus(); nx.addEventListener('click', () => { S.idx++; showCard(); });
      };
      q(el, '#vChk').addEventListener('click', () => { const r = E.vocabCheck(card, inp.value); if (r === 'empty') { inp.focus(); return; } grade(r); });
      q(el, '#vDont').addEventListener('click', () => grade('no'));
      inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); q(el, '#vChk') && q(el, '#vChk').click(); } });
      bindSay(el);
    }
    function done() {
      S.screen = 'done'; const r = S.res, n = r.ok + r.near + r.no;
      el.innerHTML = `<section class="card en-hero"><span class="lb-kick">SESIÓN TERMINADA</span><h2>${r.ok} de ${n} a la primera</h2>
        <div class="en-stats"><div><b>${r.ok}</b><span>bien</span></div><div><b>${r.near}</b><span>casi</span></div><div><b>${r.no}</b><span>fallos</span></div></div>
        <p class="lb-p">Las que fallaste vuelven mañana; las que sabes tardan cada vez más. ${r.no > r.ok ? 'Hoy fueron muchas nuevas o difíciles: no pasa nada, es lo normal al empezar.' : ''}</p><div class="acts"><button type="button" class="pill coral" id="vHome">Volver</button></div></section>`;
      q(el, '#vHome').addEventListener('click', () => { S.screen = 'home'; home(); });
    }
    home();
  }

  root.PANELS = root.PANELS || {};
  root.PANELS.en = [{ id: 10, name: 'Lecciones', mount: mountLessons }, { id: 11, name: 'Vocabulario', mount: mountVocab }];
  E.mountLessons = mountLessons; E.mountVocab = mountVocab;
})(typeof window !== 'undefined' ? window : globalThis);

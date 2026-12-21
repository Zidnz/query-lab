/* Atajos de teclado, solo en escritorio. 1 a 5 cambian de sección; P abre el progreso; / enfoca el primer campo de texto. */
(function () {
  'use strict';
  const wide = () => matchMedia('(min-width: 900px)').matches;
  document.addEventListener('keydown', ev => {
    if (!wide() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const t = ev.target, tag = (t.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return;
    if (document.querySelector('#splash.on, .sheet.open')) return;
    if (/^[1-6]$/.test(ev.key)) { const b = document.querySelectorAll('#nav button')[+ev.key - 1]; if (b) { ev.preventDefault(); b.click(); } }
    else if (ev.key === 'p' || ev.key === 'P') { const b = document.getElementById('progBtn'); if (b) b.click(); }
    else if (ev.key === '/') { const i = document.querySelector('#view textarea, #view input[type=text]'); if (i) { ev.preventDefault(); i.focus(); } }
  });
})();

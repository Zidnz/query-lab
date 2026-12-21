/* Menos texto a la vista y navegación móvil más ligera.
   - Las fuentes ("De dónde sale") y las notas informativas se pliegan; las trampas quedan abiertas.
   - Los párrafos largos se recortan a tres líneas con "Leer más" en pantallas chicas.
   - En móvil el inicio se abre tocando el logo; la barra inferior queda con las cinco áreas. */
(function () {
  'use strict';
  const small = () => window.matchMedia('(max-width: 899px)').matches;

  function lighten(root) {
    root.querySelectorAll('p.th-src:not([data-l])').forEach(p => {
      p.dataset.l = 1;
      const d = document.createElement('details'); d.className = 'th-srcd';
      const b = p.querySelector('b'); if (b && /De dónde sale/.test(b.textContent)) b.remove();
      d.innerHTML = '<summary>Fuentes</summary><p>' + p.innerHTML.trim() + '</p>';
      p.replaceWith(d);
    });
    root.querySelectorAll('.lb-call.info:not([data-l])').forEach(c => {
      c.dataset.l = 1;
      const b = c.querySelector(':scope > b'), p = c.querySelector(':scope > p'); if (!b || !p) return;
      const d = document.createElement('details'); d.className = c.className + ' fold'; d.dataset.l = 1;
      d.innerHTML = '<summary>' + b.innerHTML + '</summary><p>' + p.innerHTML + '</p>';
      c.replaceWith(d);
    });
    if (!small()) return;
    requestAnimationFrame(() => root.querySelectorAll('.lb-lead:not([data-l]), .lb-hero > p:not([data-l]), .modhead > p:not([data-l])').forEach(p => {
      p.dataset.l = 1;
      // los párrafos que siguen al primero se esconden hasta "Leer más"
      const extra = []; let n = p.nextElementSibling;
      while (n && n.matches('.lb-lead')) { n.dataset.l = 1; extra.push(n); n = n.nextElementSibling; }
      p.classList.add('clamp'); extra.forEach(x => x.hidden = true);
      if (p.scrollHeight <= p.clientHeight + 2 && !extra.length) { p.classList.remove('clamp'); return; }
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'more'; btn.textContent = 'Leer más';
      btn.addEventListener('click', () => { const open = p.classList.toggle('clamp'); extra.forEach(x => x.hidden = open); btn.textContent = open ? 'Leer más' : 'Leer menos'; });
      (extra.length ? extra[extra.length - 1] : p).after(btn);
    }));
  }

  function homeState() {
    const home = document.querySelector('#nav button[data-sec="home"]');
    document.body.classList.toggle('at-home', !!(home && home.getAttribute('aria-current') === 'page'));
  }

  function init() {
    const view = document.getElementById('view'), nav = document.getElementById('nav'), brand = document.querySelector('.brand');
    if (brand) {
      brand.setAttribute('role', 'button'); brand.tabIndex = 0; brand.setAttribute('aria-label', 'Ir al inicio');
      const ic = document.createElement('span'); ic.className = 'bhome'; ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
      brand.prepend(ic);
      const goHome = () => { const b = document.querySelector('#nav button[data-sec="home"]'); if (b) b.click(); window.scrollTo(0, 0); };
      brand.addEventListener('click', goHome);
      brand.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } });
    }
    let t = null;
    const run = () => { clearTimeout(t); t = setTimeout(() => { if (view) lighten(view); homeState(); }, 30); };
    if (view && window.MutationObserver) new MutationObserver(run).observe(view, { childList: true, subtree: true });
    if (nav && window.MutationObserver) new MutationObserver(run).observe(nav, { childList: true, subtree: true, attributes: true });
    run();
  }
  window.LIGHT = { lighten };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

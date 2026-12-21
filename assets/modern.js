/* Piezas visuales: formas, ilustraciones por área, radar, mapa de actividad, fondo animado y efectos de puntero.
   Todo son cadenas SVG puras (sin emojis); index.html las inserta. window.MD */
(function () {
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- fondo ---------- */
  function ambient() {
    if (document.getElementById('ambient')) return;
    const d = document.createElement('div');
    d.id = 'ambient'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `
      <i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i><i class="orb o4"></i>
      <svg class="amb-shapes" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle class="s s1" cx="130" cy="140" r="46"/>
        <rect class="s s2" x="820" y="90" width="84" height="84" rx="22"/>
        <path class="s s3" d="M610 560l52 90H558z"/>
        <path class="s s4" d="M240 470l42-24 42 24v48l-42 24-42-24z"/>
        <circle class="s s5" cx="900" cy="470" r="22"/>
        <rect class="s s6" x="420" y="60" width="38" height="38" rx="10"/>
        <path class="s s7" d="M70 600h120M70 618h80M70 636h100" stroke-linecap="round"/>
      </svg>
      <div class="dots"></div>`;
    document.body.prepend(d);
  }

  /* ---------- glifos por tipo de ejercicio ---------- */
  const G = {
    mc: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
    order: '<rect x="4" y="4" width="16" height="4" rx="2"/><rect x="4" y="10" width="11" height="4" rx="2"/><rect x="4" y="16" width="14" height="4" rx="2"/>',
    fill: '<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M9 12h6" stroke-linecap="round"/>',
    write: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14" stroke-linecap="round" stroke-linejoin="round"/>',
    fix: '<path d="M12 3l9.5 17h-19z" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.2v.1" stroke-linecap="round"/>',
    speak: '<path d="M4 12v0M8 8v8M12 4v16M16 8v8M20 12v0" stroke-linecap="round"/>',
    dict: '<path d="M5 9v6M9 6v12M13 9v6M17 4v16" stroke-linecap="round"/><path d="M20.5 12h.1" stroke-linecap="round"/>',
    xform: '<text x="3" y="17" font-size="13" font-weight="700" font-family="monospace" fill="currentColor" stroke="none">fx</text>',
    trans: '<path d="M4 8h13l-3-3M20 16H7l3 3" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  const glyph = t => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">${G[t] || G.mc}</svg>`;

  /* ---------- ilustraciones por área (viewBox 320x220) ---------- */
  const ART = {
    sql: `<circle class="f1" cx="120" cy="104" r="62" fill="var(--c)" fill-opacity=".22" stroke="var(--c)" stroke-width="2"/>
      <circle class="f2" cx="188" cy="104" r="62" fill="var(--c2)" fill-opacity=".2" stroke="var(--c2)" stroke-width="2"/>
      <path d="M154 56a62 62 0 0 1 0 96a62 62 0 0 1 0-96z" fill="var(--c)" fill-opacity=".5"/>
      <rect x="40" y="168" width="64" height="34" rx="8" fill="none" stroke="var(--c)" stroke-width="2"/><path d="M40 185h64M72 168v34" stroke="var(--c)" stroke-width="1.5"/>
      <rect x="214" y="22" width="64" height="34" rx="8" fill="none" stroke="var(--c2)" stroke-width="2"/><path d="M214 39h64M246 22v34" stroke="var(--c2)" stroke-width="1.5"/>
      <path d="M104 168c20-18 40-20 52-30" fill="none" stroke="var(--c)" stroke-width="2" stroke-dasharray="4 5" stroke-linecap="round"/>`,
    py: `<path class="f1" d="M104 56L48 110l56 54" fill="none" stroke="var(--c)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="f2" d="M216 56l56 54-56 54" fill="none" stroke="var(--c2)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M178 40l-36 140" stroke="var(--c)" stroke-opacity=".6" stroke-width="10" stroke-linecap="round"/>
      <rect x="236" y="178" width="46" height="26" rx="8" fill="var(--c2)" fill-opacity=".3"/><rect x="40" y="26" width="26" height="26" rx="8" fill="var(--c)" fill-opacity=".3"/>
      <circle cx="262" cy="34" r="6" fill="var(--c)"/><circle cx="60" cy="196" r="6" fill="var(--c2)"/>`,
    en: `<path class="f1" d="M42 40h140a16 16 0 0 1 16 16v54a16 16 0 0 1-16 16H92l-30 26v-26H42a16 16 0 0 1-16-16V56a16 16 0 0 1 16-16z" fill="var(--c)" fill-opacity=".24" stroke="var(--c)" stroke-width="2"/>
      <path class="f2" d="M138 118h140a16 16 0 0 1 16 16v44a16 16 0 0 1-16 16h-20v24l-30-24h-90a16 16 0 0 1-16-16v-44a16 16 0 0 1 16-16z" fill="var(--c2)" fill-opacity=".22" stroke="var(--c2)" stroke-width="2"/>
      <path d="M56 72h110M56 92h72" stroke="var(--c)" stroke-width="5" stroke-linecap="round"/>
      <path d="M170 150v14M188 140v34M206 148v18M224 134v42M242 150v14" stroke="var(--c2)" stroke-width="5" stroke-linecap="round"/>`,
    an: `<path d="M30 186h262" stroke="var(--c)" stroke-opacity=".5" stroke-width="2"/><path d="M30 30v156" stroke="var(--c)" stroke-opacity=".5" stroke-width="2"/>
      <rect class="f1" x="56" y="124" width="30" height="62" rx="8" fill="var(--c)" fill-opacity=".3"/><rect class="f2" x="100" y="92" width="30" height="94" rx="8" fill="var(--c2)" fill-opacity=".34"/>
      <rect class="f1" x="144" y="62" width="30" height="124" rx="8" fill="var(--c)" fill-opacity=".3"/><rect class="f2" x="188" y="104" width="30" height="82" rx="8" fill="var(--c2)" fill-opacity=".34"/>
      <path d="M62 112l56-34 56-26 60 34 36-30" fill="none" stroke="var(--c)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="62" cy="112" r="6" fill="var(--c)"/><circle cx="118" cy="78" r="6" fill="var(--c)"/><circle cx="174" cy="52" r="6" fill="var(--c)"/><circle cx="234" cy="86" r="6" fill="var(--c)"/><circle cx="270" cy="56" r="6" fill="var(--c2)"/>`,
    xl: `<rect class="f1" x="40" y="30" width="240" height="160" rx="16" fill="var(--c)" fill-opacity=".14" stroke="var(--c)" stroke-width="2"/>
      <path d="M40 70h240M40 110h240M40 150h240M110 30v160M190 30v160" stroke="var(--c)" stroke-opacity=".45" stroke-width="1.5"/>
      <rect class="f2" x="190" y="110" width="90" height="40" fill="var(--c2)" fill-opacity=".35" stroke="var(--c2)" stroke-width="3"/>
      <path d="M60 50l20 0M130 50h40M210 50h50" stroke="var(--c)" stroke-width="6" stroke-linecap="round"/>
      <text x="58" y="138" font-family="JetBrains Mono,monospace" font-size="26" font-weight="700" fill="var(--c)">fx</text>`,
    home: `<rect class="f1" x="30" y="150" width="62" height="50" rx="10" fill="var(--c)" fill-opacity=".34"/>
      <rect class="f2" x="100" y="116" width="62" height="84" rx="10" fill="var(--c2)" fill-opacity=".34"/>
      <rect class="f1" x="170" y="82" width="62" height="118" rx="10" fill="var(--c)" fill-opacity=".34"/>
      <rect class="f2" x="240" y="48" width="62" height="152" rx="10" fill="var(--c2)" fill-opacity=".34"/>
      <circle cx="271" cy="26" r="12" fill="var(--c)"/><path d="M42 140l60-26 66-34 62-34" fill="none" stroke="var(--c)" stroke-opacity=".7" stroke-width="2.5" stroke-dasharray="3 7" stroke-linecap="round"/>`
  };
  const COL = { sql: ['--sql', '--sky'], py: ['--py', '--coral'], en: ['--en', '--sky'], an: ['--an', '--coral'], xl: ['--xl', '--sky'], home: ['--coral', '--sky'] };
  function art(sec, cls) {
    const c = COL[sec] || COL.home;
    return `<svg class="art ${cls || ''}" viewBox="0 0 320 220" style="--c:var(${c[0]});--c2:var(${c[1]})" aria-hidden="true">${ART[sec] || ART.home}</svg>`;
  }

  /* ---------- radar (4 ejes) ---------- */
  function radar(items, size) {
    size = size || 260; const c = size / 2, R = size / 2 - 44, n = items.length;
    const pt = (i, k) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * R * k, c + Math.sin(a) * R * k]; };
    const ring = k => items.map((_, i) => pt(i, k).join(',')).join(' ');
    const poly = items.map((it, i) => pt(i, Math.max(.04, it.v)).join(',')).join(' ');
    return `<svg class="radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="Dominio por área">
      ${[.25, .5, .75, 1].map(k => `<polygon points="${ring(k)}" fill="none" stroke="rgba(var(--fg),${k === 1 ? .22 : .12})" stroke-width="1"/>`).join('')}
      ${items.map((_, i) => { const p = pt(i, 1); return `<line x1="${c}" y1="${c}" x2="${p[0]}" y2="${p[1]}" stroke="rgba(var(--fg),.12)"/>`; }).join('')}
      <polygon points="${ring(.8)}" fill="none" stroke="var(--good)" stroke-opacity=".7" stroke-width="1.5" stroke-dasharray="4 5"/>
      <polygon class="rpoly" points="${poly}" fill="var(--coral)" fill-opacity=".26" stroke="var(--coral)" stroke-width="2.5" stroke-linejoin="round"/>
      ${items.map((it, i) => { const p = pt(i, Math.max(.04, it.v)); return `<circle class="rdot" cx="${p[0]}" cy="${p[1]}" r="6" fill="${it.color}" stroke="var(--bg1)" stroke-width="2"/>`; }).join('')}
      ${items.map((it, i) => { const p = pt(i, 1.2); const a = i % 2 ? 'start' : 'middle'; const anchor = Math.abs(p[0] - c) < 4 ? 'middle' : (p[0] > c ? 'start' : 'end'); return `<text x="${p[0]}" y="${p[1] + 4}" text-anchor="${anchor}" font-size="13" font-weight="600" fill="currentColor">${it.name}</text>`; }).join('')}
    </svg>`;
  }

  /* ---------- mapa de actividad (semanas x días) ---------- */
  function heat(counts, weeks) {
    weeks = weeks || 18; const end = new Date(); end.setHours(0, 0, 0, 0);
    const start = new Date(end); start.setDate(start.getDate() - (weeks * 7 - 1) - end.getDay());
    const max = Math.max(3, ...Object.values(counts));
    let cells = '';
    for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
      const x = new Date(start); x.setDate(start.getDate() + w * 7 + d);
      if (x > end) { cells += '<i class="hz"></i>'; continue; }
      const k = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
      const v = counts[k] || 0, lv = v ? Math.min(4, 1 + Math.floor(v / max * 3.99)) : 0;
      cells += `<i class="hc l${lv}" title="${k}: ${v}"></i>`;
    }
    return `<div class="heatmap" style="--w:${weeks}">${cells}</div>`;
  }

  /* ---------- efectos: foco que sigue al puntero y entrada escalonada ---------- */
  function fx() {
    document.addEventListener('pointermove', e => {
      const t = e.target.closest && e.target.closest('.card,.mc,.exi,.dayc');
      if (!t) return; const r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    const v = document.getElementById('view');
    if (v && window.MutationObserver) new MutationObserver(() => {
      let i = 0; [...v.children].forEach(el => { el.style.setProperty('--i', Math.min(i++, 14)); });
    }).observe(v, { childList: true });
  }

  window.MD = { ambient, glyph, art, radar, heat, fx };
  ambient(); fx();
})();

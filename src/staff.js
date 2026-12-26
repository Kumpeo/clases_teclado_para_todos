/* Pentagrama en SVG (clave de sol): redondas, blancas, negras, corcheas y semicorcheas,
   puntillos, líneas adicionales, barras de compás y cursor. Sin librerías. */
const STAFF = (() => {
  const LET = [[0, ''], [0, '#'], [1, ''], [1, '#'], [2, ''], [3, ''], [3, '#'], [4, ''], [4, '#'], [5, ''], [5, '#'], [6, '']];
  const NAMES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  const diat = m => { const [l, acc] = LET[((m % 12) + 12) % 12]; return {d: l + 7 * (Math.floor(m / 12) - 1), acc, name: NAMES[l] + acc}; };
  const GAP = 10, H = 118, TOP = 34;

  function render(el, song, opt = {}) {
    const colors = !!opt.colors, labels = !!opt.labels;
    let cur = -1, ro = null;
    const draw = () => {
      const width = Math.max(300, el.clientWidth || 600);
      const items = song.n.map(([m, dur], i) => ({i, m, dur, w: 22 + Math.min(4, dur) * 13 + (diat(m).acc ? 8 : 0)}));
      const systems = []; let line = [], x = 64, beat = 0, first = true;
      const barAt = new Set(); const pick = song.pickup || 0, meter = song.meter || 4;
      items.forEach(it => {
        const startX = first ? 92 : 50;
        if (x + it.w > width - 12 && line.length) { systems.push(line); line = []; x = startX; first = false; }
        if (!line.length) x = systems.length ? 50 : 92;
        const pos = beat - pick;
        it.bar = (beat > 0 && Math.abs(((pos % meter) + meter) % meter) < 1e-6 && (pos >= 0 || pick === 0)) || (pick && Math.abs(beat - pick) < 1e-6);
        it.x = x + (it.bar && line.length ? 8 : 0); if (it.bar && line.length) x += 8;
        line.push(it); x += it.w; beat += it.dur;
      });
      if (line.length) systems.push(line);
      const total = systems.length * H + 10;
      let s = `<svg viewBox="0 0 ${width} ${total}" width="${width}" height="${total}" role="img" aria-label="Partitura de ${song.t}">`;
      systems.forEach((sys, si) => {
        const y0 = si * H + TOP, yb = y0 + 4 * GAP, last = sys[sys.length - 1];
        const end = Math.min(width - 6, last.x + last.w);
        for (let k = 0; k < 5; k++) s += `<line x1="6" x2="${end}" y1="${y0 + k * GAP}" y2="${y0 + k * GAP}" class="sl"/>`;
        s += `<text x="8" y="${yb + 12}" class="clef">𝄞</text>`;
        if (si === 0) s += `<text x="62" y="${y0 + 18}" class="ts">${song.meter || 4}</text><text x="62" y="${y0 + 38}" class="ts">4</text>`;
        s += `<line x1="${end}" x2="${end}" y1="${y0}" y2="${yb}" class="bl"/>`;
        sys.forEach(it => {
          const {d, acc, name} = diat(it.m), y = yb - (d - 30) * GAP / 2, x = it.x + 10;
          if (it.bar && sys[0] !== it) s += `<line x1="${it.x - 4}" x2="${it.x - 4}" y1="${y0}" y2="${yb}" class="bl"/>`;
          let g = `<g class="nt" data-i="${it.i}">`;
          g += `<circle class="halo" cx="${x}" cy="${y}" r="13"/>`;
          for (let ld = 28; ld >= d; ld -= 2) g += `<line x1="${x - 10}" x2="${x + 10}" y1="${yb - (ld - 30) * GAP / 2}" y2="${yb - (ld - 30) * GAP / 2}" class="sl"/>`;
          for (let ld = 40; ld <= d; ld += 2) g += `<line x1="${x - 10}" x2="${x + 10}" y1="${yb - (ld - 30) * GAP / 2}" y2="${yb - (ld - 30) * GAP / 2}" class="sl"/>`;
          if (acc) g += `<text x="${x - 19}" y="${y + 5}" class="acc">♯</text>`;
          const filled = it.dur < 2, up = d < 34;
          const fill = colors ? NOTE_COLORS[((it.m % 12) + 12) % 12] : (filled ? 'currentColor' : 'none');
          g += `<ellipse cx="${x}" cy="${y}" rx="6.4" ry="4.6" transform="rotate(-20 ${x} ${y})" class="nh${filled ? ' f' : ''}" fill="${filled || colors ? fill : 'none'}"/>`;
          if (colors && !filled) g += `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="2" transform="rotate(-20 ${x} ${y})" fill="#fff"/>`;
          if (it.dur < 4) {
            const sx = up ? x + 5.8 : x - 5.8, sy2 = up ? y - 32 : y + 32;
            g += `<line x1="${sx}" x2="${sx}" y1="${y}" y2="${sy2}" class="stem"/>`;
            const flags = it.dur <= 0.25 ? 2 : it.dur < 1 ? 1 : 0;
            for (let k = 0; k < flags; k++) { const fy = sy2 + (up ? k * 7 : -k * 7); g += `<path d="M${sx} ${fy} q9 ${up ? 7 : -7} 6 ${up ? 18 : -18}" class="flag"/>`; }
          }
          if ([0.75, 1.5, 3].includes(it.dur)) g += `<circle cx="${x + 11}" cy="${y - (d % 2 === 0 ? 3 : 0)}" r="1.9" fill="currentColor"/>`;
          if (labels) g += `<text x="${x}" y="${yb + 30 + (d < 28 ? 10 : 0)}" class="nl">${name}</text>`;
          s += g + '</g>';
        });
      });
      el.innerHTML = s + '</svg>';
      api.cursor(cur);
    };
    const api = {
      cursor(i) {
        cur = i;
        el.querySelectorAll('.nt').forEach(g => { const k = +g.dataset.i; g.classList.toggle('done', k < i); g.classList.toggle('cur', k === i); });
        const c = el.querySelector('.nt.cur');
        if (c && el.scrollHeight > el.clientHeight + 4) { const r = c.getBoundingClientRect(), b = el.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) el.scrollTop += r.top - b.top - 30; }
      },
      destroy() { if (ro) ro.disconnect(); }
    };
    draw();
    if (window.ResizeObserver) { let w = el.clientWidth; ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 20) { w = el.clientWidth; draw(); } }); ro.observe(el); }
    return api;
  }
  return {render, diat};
})();

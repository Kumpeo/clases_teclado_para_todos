/* Ilustraciones propias en SVG: manos con números, postura, mano redonda, paso del pulgar,
   teclados pequeños para acordes e íconos. Sin imágenes externas. */
const ART = (() => {
  const SKIN = '#f3cfae', SKIN_D = '#9b6a48', FELT = '#c8102e';
  const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

  // Mano vista desde arriba (palma hacia abajo). Derecha: pulgar a la izquierda.
  const FINGERS = [
    {f: 1, x: 34, y: 120, w: 30, h: 58, r: -42},
    {f: 2, x: 58, y: 32, w: 27, h: 92, r: -4},
    {f: 3, x: 89, y: 18, w: 27, h: 104, r: 0},
    {f: 4, x: 120, y: 28, w: 27, h: 96, r: 4},
    {f: 5, x: 150, y: 58, w: 23, h: 74, r: 10}
  ];
  function hand({side = 'R', active = null, tappable = false, label = ''} = {}) {
    const flip = side === 'L' ? 'transform="translate(190 0) scale(-1 1)"' : '';
    const fingers = FINGERS.map(F => {
      const on = F.f === active, cx = F.x + F.w / 2, cy = F.y + F.h / 2;
      const tipX = F.x + F.w / 2, tipY = F.y + 16;
      return `<g class="fg${on ? ' on' : ''}" data-f="${F.f}" ${tappable ? 'role="button" tabindex="0" aria-label="Dedo ' + F.f + '"' : ''} transform="rotate(${F.r} ${cx} ${F.y + F.h + 10})">
        <rect x="${F.x}" y="${F.y}" width="${F.w}" height="${F.h + 20}" rx="${F.w / 2}" fill="${on ? FELT : SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
        <rect x="${F.x + 5}" y="${F.y + 5}" width="${F.w - 10}" height="13" rx="6" fill="${on ? '#ff8a8a' : '#fbe7d6'}"/>
        <g transform="translate(${tipX} ${tipY + 22}) rotate(${-F.r})${side === 'L' ? ' scale(-1 1)' : ''}"><circle r="12" fill="${on ? '#fff' : FELT}"/><text y="5" text-anchor="middle" font-size="15" font-weight="800" fill="${on ? FELT : '#fff'}" font-family="Archivo,Inter,sans-serif">${F.f}</text></g>
      </g>`;
    }).join('');
    return `<svg class="art hand" viewBox="0 0 190 215" role="img" aria-label="${label || ('Mano ' + (side === 'L' ? 'izquierda' : 'derecha') + (active ? ', dedo ' + active : ''))}">
      <g ${flip}>${fingers}<rect x="52" y="104" width="124" height="98" rx="42" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/>
      <path d="M70 186 q45 14 92 -4" fill="none" stroke="${SKIN_D}" stroke-width="1.5" opacity=".5"/></g>
      <text x="95" y="212" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor" font-family="Inter,sans-serif">${side === 'L' ? 'Mano izquierda' : 'Mano derecha'}</text>
    </svg>`;
  }

  // Postura: niño de perfil frente al teclado.
  function posture() {
    return `<svg class="art posture" viewBox="0 0 360 260" role="img" aria-label="Postura correcta frente al teclado">
      <rect x="0" y="236" width="360" height="24" fill="#e8e1d3"/>
      <rect x="208" y="118" width="130" height="14" rx="3" fill="#1a1a1a"/><rect x="214" y="113" width="118" height="6" rx="2" fill="#f7f2e6"/>
      <path d="M232 132 L222 236 M314 132 L324 236 M226 190 L320 190" stroke="#555" stroke-width="6" stroke-linecap="round"/>
      <rect x="70" y="150" width="96" height="14" rx="4" fill="#8a5a3c"/><rect x="80" y="164" width="10" height="72" fill="#8a5a3c"/><rect x="146" y="164" width="10" height="72" fill="#8a5a3c"/>
      <rect x="168" y="212" width="40" height="24" rx="3" fill="#c9b79a"/>
      <circle cx="122" cy="52" r="24" fill="${SKIN}" stroke="${SKIN_D}" stroke-width="2"/><path d="M100 44 q22 -30 46 0" fill="#3b2a20"/>
      <circle cx="134" cy="54" r="2.6" fill="#3b2a20"/><path d="M130 64 q5 3 10 0" stroke="#3b2a20" stroke-width="2" fill="none"/>
      <path d="M118 76 L118 150" stroke="#2f6fb3" stroke-width="22" stroke-linecap="round"/>
      <path d="M120 150 L176 152 L180 222" stroke="#33415c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M172 222 L196 222" stroke="#222" stroke-width="10" stroke-linecap="round"/>
      <path d="M122 88 L150 118 L214 116" stroke="${SKIN}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M122 88 L150 118 L214 116" stroke="${SKIN_D}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".6"/>
      <path d="M140 118 L340 118" stroke="${FELT}" stroke-width="2" stroke-dasharray="6 5"/>
      <g font-family="Archivo,Inter,sans-serif" font-weight="800" font-size="14" fill="#fff">
        <circle cx="88" cy="110" r="13" fill="${FELT}"/><text x="88" y="115" text-anchor="middle">1</text>
        <circle cx="200" cy="232" r="13" fill="${FELT}"/><text x="200" y="237" text-anchor="middle">2</text>
        <circle cx="150" cy="96" r="13" fill="${FELT}"/><text x="150" y="101" text-anchor="middle">3</text>
      </g>
    </svg>`;
  }

  // Mano redonda de perfil, con una naranja imaginaria.
  function curvedHand() {
    return `<svg class="art curve" viewBox="0 0 360 200" role="img" aria-label="Mano redonda sobre las teclas, como sosteniendo una naranja">
      <rect x="0" y="150" width="360" height="22" fill="#f7f2e6" stroke="#2b2a28"/><rect x="0" y="172" width="360" height="28" fill="#1a1a1a"/>
      <circle cx="176" cy="112" r="34" fill="#f59e0b" opacity=".85"/><path d="M176 78 q6 -10 14 -8" stroke="#3f7d2c" stroke-width="4" fill="none"/>
      <path d="M40 92 C90 70 150 52 205 58 C240 62 262 90 268 150" fill="none" stroke="${SKIN}" stroke-width="30" stroke-linecap="round"/>
      <path d="M40 92 C90 70 150 52 205 58 C240 62 262 90 268 150" fill="none" stroke="${SKIN_D}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
      <circle cx="268" cy="150" r="7" fill="${FELT}"/>
      <path d="M296 120 L274 146" stroke="${FELT}" stroke-width="2.5" marker-end="url(#ah)"/>
      <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${FELT}"/></marker></defs>
      <g font-family="Archivo,Inter,sans-serif" font-weight="800" font-size="14" fill="#fff">
        <circle cx="306" cy="112" r="13" fill="${FELT}"/><text x="306" y="117" text-anchor="middle">1</text>
        <circle cx="176" cy="40" r="13" fill="${FELT}"/><text x="176" y="45" text-anchor="middle">2</text>
      </g>
    </svg>`;
  }

  // Teclado pequeño con marcas (acordes, mapa de dedos).
  function miniKeys({from = 48, to = 72, marks = {}, colors = false, label = 'Teclado'} = {}) {
    const wk = [], bk = [];
    for (let m = from; m <= to; m++) (isBlack(m) ? bk : wk).push(m);
    const W = 40, H = 140, BW = 24, BH = 88;
    let s = `<svg class="art mini" viewBox="0 0 ${wk.length * W} ${H + 6}" role="img" aria-label="${label}">`;
    wk.forEach((m, i) => {
      const c = colors ? NOTE_COLORS[m % 12] : null;
      s += `<rect x="${i * W + 1}" y="1" width="${W - 2}" height="${H}" rx="4" fill="#fffdf7" stroke="#2b2a28"/>`;
      if (c) s += `<rect x="${i * W + 5}" y="${H - 14}" width="${W - 10}" height="9" rx="4" fill="${c}"/>`;
    });
    bk.forEach(m => { const i = wk.indexOf(m - 1); s += `<rect x="${(i + 1) * W - BW / 2}" y="1" width="${BW}" height="${BH}" rx="3" fill="#191919"/>`; });
    for (const [m, mk] of Object.entries(marks)) {
      const mm = +m, blk = isBlack(mm);
      const x = blk ? (wk.indexOf(mm - 1) + 1) * W : wk.indexOf(mm) * W + W / 2, y = blk ? BH - 18 : H - 38;
      if (x < 0) continue;
      s += `<circle cx="${x}" cy="${y}" r="14" fill="${mk.color || FELT}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="Archivo,Inter,sans-serif">${mk.label || ''}</text>`;
    }
    return s + '</svg>';
  }

  // Animación del paso del pulgar en la escala de Do.
  function mountThumb(el) {
    const keys = [60, 62, 64, 65, 67, 69, 71, 72], fing = [1, 2, 3, 1, 2, 3, 4, 5];
    el.innerHTML = `<div class="thumbwrap"><div class="tk">${miniKeys({from: 60, to: 72, label: 'Escala de Do con paso del pulgar'})}</div><div class="thumbcap" aria-live="polite"></div></div>`;
    const svg = el.querySelector('svg'), cap = el.querySelector('.thumbcap');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); svg.appendChild(g);
    const W = 40, xOf = m => [60, 62, 64, 65, 67, 69, 71, 72].indexOf(m) * W + W / 2;
    let i = 0;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = upto => {
      g.innerHTML = keys.slice(0, upto + 1).map((m, k) => `<g opacity="${k === upto ? 1 : .45}"><circle cx="${xOf(m)}" cy="102" r="14" fill="${k === 3 ? '#1d5fa8' : FELT}" stroke="#fff" stroke-width="2"/><text x="${xOf(m)}" y="107" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="Archivo,Inter,sans-serif">${fing[k]}</text></g>`).join('') +
        (upto >= 3 ? `<path d="M${xOf(60)} 124 Q${(xOf(60) + xOf(65)) / 2} 140 ${xOf(65) - 14} 124" fill="none" stroke="#1d5fa8" stroke-width="3" stroke-dasharray="5 4"/>` : '');
      cap.textContent = upto < 3 ? `Dedo ${fing[upto]} en ${DSP.midiName(keys[upto])}` : upto === 3 ? 'El pulgar pasa por debajo hasta el Fa' : `Dedo ${fing[upto]} en ${DSP.midiName(keys[upto])}`;
    };
    if (reduce) { draw(7); cap.textContent = 'El pulgar (azul) pasa por debajo de la mano después del Mi.'; return () => {}; }
    draw(0);
    const t = setInterval(() => { i = (i + 1) % 10; draw(Math.min(i, 7)); }, 900);
    return () => clearInterval(t);
  }

  const icon = {
    speaker: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    star: on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>`,
    flame: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.6 1.3-4 2.4-5.2C10.6 10 12 12 12 12s-1-3 0-10z" fill="#f97316"/><path d="M12 14c1.2 1 2 2 2 3.3a2 2 0 0 1-4 0c0-1.1.7-1.9 2-3.3z" fill="#fde047"/></svg>',
    up: '<svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true"><path d="M12 4l8 9h-5v7H9v-7H4z" fill="currentColor"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true"><path d="M12 20l-8-9h5V4h6v7h5z" fill="currentColor"/></svg>'
  };
  return {hand, posture, curvedHand, miniKeys, mountThumb, icon, isBlack};
})();

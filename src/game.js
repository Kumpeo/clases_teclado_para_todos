/* Juego de notas que caen. La validación llega desde afuera con hit(midi, t) (micrófono o MIDI). */
const GAME = (() => {
  function mount(el, song, o) {
    const speed = o.speed || 1, lat = o.lat || 0, win = o.lenient ? 0.38 : 0.25, clock = o.clock;
    const spb = 60 / (song.bpm * speed);
    const lanes = [...new Set(song.n.map(x => x[0]))].sort((a, b) => a - b);
    let notes = [], t0 = 0, running = false, raf = 0, pops = [], flashLane = {}, endT = 0;
    el.innerHTML = `<div class="game"><canvas aria-label="Juego de notas que caen"></canvas><div class="ghud"><span class="gs">0 puntos</span><span class="gc"></span></div></div>`;
    const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), hud = el.querySelector('.gs'), combo = el.querySelector('.gc');
    let W = 0, Hh = 0;
    const size = () => { const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; W = r.width; Hh = r.height; cv.width = W * d; cv.height = Hh * d; cx.setTransform(d, 0, 0, d, 0, 0); };
    size(); const ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(cv);
    const laneX = i => (i + 0.5) * W / lanes.length, laneW = () => Math.min(90, W / lanes.length - 10);
    const hitY = () => Hh - 70, pps = () => (Hh - 90) / 2.6;
    let score = 0, streak = 0;
    function start() {
      let b = 0; t0 = clock() + 3;
      notes = song.n.map(([m, dur]) => { const n = {m, t: t0 + b * spb, d: dur * spb, judged: false, res: ''}; b += dur; return n; });
      endT = t0 + b * spb + 1.2; score = 0; streak = 0; pops = []; running = true; hud.textContent = '0 puntos'; combo.textContent = '';
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    function judge(n, dt) {
      n.judged = true;
      if (dt === null) { n.res = 'miss'; streak = 0; pops.push({lane: lanes.indexOf(n.m), txt: 'Ups', c: '#9ca3af', t: clock()}); }
      else { const p = Math.abs(dt) < 0.12 ? 100 : 60; score += p; streak++; n.res = p === 100 ? 'perfect' : 'good'; pops.push({lane: lanes.indexOf(n.m), txt: p === 100 ? '¡Perfecto!' : '¡Bien!', c: p === 100 ? '#16a34a' : '#2563eb', t: clock()}); }
      hud.textContent = score + ' puntos'; combo.textContent = streak >= 3 ? 'Racha ×' + streak : '';
    }
    function hit(m, t) {
      if (!running) return;
      const te = t - lat; let best = null, bd = 1e9;
      for (const n of notes) { if (n.judged || ((n.m - m) % 12 + 12) % 12) continue; const dt = te - n.t; if (Math.abs(dt) < win && Math.abs(dt) < bd) { bd = Math.abs(dt); best = n; } }
      if (best) judge(best, te - best.t); else { const li = lanes.findIndex(x => ((x - m) % 12 + 12) % 12 === 0); if (li >= 0) flashLane[li] = clock(); }
    }
    function frame() {
      const now = clock();
      for (const n of notes) if (!n.judged && now - lat > n.t + win) judge(n, null);
      cx.clearRect(0, 0, W, Hh);
      const lw = laneW(), hy = hitY(), v = pps();
      lanes.forEach((m, i) => {
        const x = laneX(i);
        cx.fillStyle = 'rgba(127,127,127,.08)'; cx.fillRect(x - lw / 2, 0, lw, hy);
        const fl = flashLane[i] && now - flashLane[i] < 0.25;
        cx.fillStyle = NOTE_COLORS[m % 12]; cx.globalAlpha = fl ? 1 : .85;
        roundRect(x - lw / 2, hy + 8, lw, 46, 10); cx.fill(); cx.globalAlpha = 1;
        cx.fillStyle = '#fff'; cx.font = '700 16px Archivo, Inter, sans-serif'; cx.textAlign = 'center'; cx.fillText(STAFF.diat(m).name, x, hy + 37);
      });
      cx.strokeStyle = '#c8102e'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(0, hy); cx.lineTo(W, hy); cx.stroke();
      for (const n of notes) {
        const y = hy - (n.t - now) * v, h = Math.min(150, Math.max(18, n.d * v * 0.85));
        if (y < -10 || y - h > hy + 20) continue;
        const x = laneX(lanes.indexOf(n.m));
        if (n.res === 'perfect' || n.res === 'good') continue;
        cx.globalAlpha = n.res === 'miss' ? .25 : 1; cx.fillStyle = NOTE_COLORS[n.m % 12];
        roundRect(x - lw / 2 + 6, y - h, lw - 12, h, 9); cx.fill(); cx.globalAlpha = 1;
      }
      pops = pops.filter(p => now - p.t < 0.8);
      pops.forEach(p => { cx.globalAlpha = 1 - (now - p.t) / 0.8; cx.fillStyle = p.c; cx.font = '800 20px Archivo, Inter, sans-serif'; cx.textAlign = 'center'; cx.fillText(p.txt, laneX(p.lane), hy - 18 - (now - p.t) * 50); cx.globalAlpha = 1; });
      if (now < t0) { cx.fillStyle = '#c8102e'; cx.font = '800 64px Archivo, Inter, sans-serif'; cx.textAlign = 'center'; cx.fillText(String(Math.ceil(t0 - now)), W / 2, Hh / 2 - 20); }
      if (now > endT) { running = false; const pct = Math.round(score / (notes.length * 100) * 100), stars = pct >= 85 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0; o.onDone && o.onDone(pct, stars, notes.filter(n => n.res === 'miss').map(n => n.m)); return; }
      raf = requestAnimationFrame(frame);
    }
    function roundRect(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
    return {start, hit, running: () => running, destroy() { running = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); }};
  }
  return {mount};
})();

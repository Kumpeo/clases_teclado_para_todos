/* Clases de teclado para todos: estado, audio, ejercicios, recompensas, perfiles, panel del adulto y nube. */
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const N = DSP.midiName;
const pcOf = m => ((m % 12) + 12) % 12;
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* ---------------- Estado ---------------- */
const KEY = 'psr360v2';
const DEF_SET = {src: 'mic', oct: false, sens: 0.015, a4: 440, click: true, lat: 0.15};
let D = {v: 3, profiles: {}, order: [], deleted: {}, active: null, set: {...DEF_SET}};
const fixProfile = p => {
  p.ruta = p.ruta || 'completa'; p.done = p.done || {}; p.best = p.best || {}; p.stars = p.stars || {};
  if (typeof p.cur === 'string' || !p.cur) p.cur = {completa: typeof p.cur === 'string' ? p.cur : undefined};
  p.days = p.days || {}; p.errs = p.errs || {}; p.medals = p.medals || {}; p.updated = p.updated || Date.now();
  for (const id in p.done) if (p.done[id] && !p.stars[id]) p.stars[id] = (p.best[id] || 0) >= 90 ? 3 : (p.best[id] || 0) >= 70 ? 2 : 1;
  return p;
};
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (raw) D = {...D, ...raw, set: {...DEF_SET, ...(raw.set || {})}, deleted: raw.deleted || {}};
  else {
    const old = JSON.parse(localStorage.getItem('psr360') || 'null');
    if (old) { ['src', 'oct', 'sens', 'a4', 'click'].forEach(k => { if (k in old) D.set[k] = old[k]; });
      if (old.done && Object.keys(old.done).length) { const id = 'p' + Date.now(); D.profiles[id] = {name: 'Yo', color: 0, done: old.done, best: old.best || {}, cur: old.cur}; D.order = [id]; D.active = id; } }
  }
} catch (e) {}
Object.values(D.profiles).forEach(fixProfile);
const S = D.set;
let P = D.profiles[D.active] || null;
let pushTimer = 0;
const save = (touch = true) => {
  if (touch && P) P.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {}
  if (CLOUD.user()) { clearTimeout(pushTimer); pushTimer = setTimeout(syncUp, 2500); }
};
const ruta = () => RUTAS[(P && P.ruta) || 'completa'];
const ALL = () => ruta().all;
const isKid = () => P && P.ruta === 'peques';

/* ---------------- Recompensas ---------------- */
const starsFor = score => score >= 90 ? 3 : score >= 70 ? 2 : 1;
const totalStars = p => Object.values(p.stars || {}).reduce((a, b) => a + b, 0);
function streak(p) {
  let n = 0; const d = new Date();
  if (!((p.days[dayKey(d)] || 0) >= 60)) d.setDate(d.getDate() - 1);
  while ((p.days[dayKey(d)] || 0) >= 60) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const MEDALS = [
  ['primera', 'Primera lección', p => Object.keys(p.done).length >= 1],
  ['cinco', 'Cinco lecciones', p => Object.keys(p.done).length >= 5],
  ['diez', 'Diez lecciones', p => Object.keys(p.done).length >= 10],
  ['cancion', 'Primera canción', p => Object.keys(p.done).some(id => /^(k-)?s-/.test(id))],
  ['estrellas', '15 estrellas', p => totalStars(p) >= 15],
  ['racha3', '3 días seguidos', p => streak(p) >= 3],
  ['racha7', '7 días seguidos', p => streak(p) >= 7],
  ['juego', '3 estrellas en un juego', p => Object.entries(p.stars).some(([id, s]) => s === 3 && /g-|juego/.test(id))],
  ['ruta', 'Ruta completa', p => RUTAS[p.ruta].all.every(l => p.done[l.id])]
];
function checkMedals() { const nw = []; MEDALS.forEach(([id, t, f]) => { if (!P.medals[id] && f(P)) { P.medals[id] = dayKey(); nw.push(t); } }); return nw; }
// Tiempo de práctica: suma segundos cuando hay sonido y la página está visible
let lastSound = 0;
setInterval(() => {
  if (!P || document.hidden || !A.ctx) return;
  if (A.ctx.currentTime - lastSound < 5) { const k = dayKey(); P.days[k] = (P.days[k] || 0) + 5; save(); renderHead(); }
}, 5000);

/* ---------------- Voz ---------------- */
let voice = null;
function pickVoice() {
  if (!window.speechSynthesis) return;
  const vs = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang));
  voice = vs.find(v => /es[-_](CL)/i.test(v.lang)) || vs.find(v => /es[-_](419|MX|US|AR|CO)/i.test(v.lang)) || vs[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text) {
  if (!window.speechSynthesis) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  u.lang = voice ? voice.lang : 'es-MX'; if (voice) u.voice = voice; u.rate = isKid() ? 0.9 : 1;
  speechSynthesis.speak(u); return true;
}

/* ---------------- Audio ---------------- */
const A = {ctx: null, input: null, an: null, anF: null, buf: null, fbuf: null, cm: null, src: null, stream: null, suppress: 0, run: false, midi: false};
const held = new Set();
async function ctx() {
  if (!A.ctx) {
    A.ctx = new (window.AudioContext || window.webkitAudioContext)();
    A.input = A.ctx.createGain();
    A.an = A.ctx.createAnalyser(); A.an.fftSize = 2048;
    A.anF = A.ctx.createAnalyser(); A.anF.fftSize = 8192; A.anF.smoothingTimeConstant = 0.4;
    A.input.connect(A.an); A.input.connect(A.anF);
    A.buf = new Float32Array(2048); A.fbuf = new Float32Array(4096);
    A.cm = DSP.makeChromaMap(4096, A.ctx.sampleRate, 8192);
  }
  if (A.ctx.state !== 'running') { try { await A.ctx.resume(); } catch (e) {} }
  return A.ctx;
}
const now = () => A.ctx ? A.ctx.currentTime : performance.now() / 1000;
function stopSrc() {
  try { if (A.src) { A.src.disconnect(); if (A.src.stop) A.src.stop(); } } catch (e) {}
  if (A.stream) A.stream.getTracks().forEach(t => t.stop());
  A.src = null; A.stream = null;
}
const status = (t, cls = '') => { const s = $('#status'); s.textContent = t; s.className = 'status ' + cls; };
async function startMic() {
  await ctx();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return status('Aquí no hay acceso al micrófono. Abre el curso desde su dirección web (kumpeo.github.io/clases_teclado_para_todos).', 'err');
  try {
    const st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}});
    stopSrc(); A.stream = st; A.src = A.ctx.createMediaStreamSource(st); A.src.connect(A.input);
    status(isKid() ? '¡Te estoy escuchando! Toca una tecla.' : 'Micrófono activo. Toca algo y mira el medidor.', 'ok'); loop();
    $('#go').classList.add('live'); $('#go').textContent = 'Micrófono activo';
    if (EX && EX.onInput) EX.onInput();
  } catch (e) {
    status(e.name === 'NotAllowedError' ? 'El micrófono está bloqueado. En el iPad: Ajustes → Safari → Micrófono → Permitir, y vuelve a intentar.' : 'No pude abrir el micrófono (' + e.name + ').', 'err');
  }
}
async function startMidi() {
  await ctx();
  if (!navigator.requestMIDIAccess) return status('Este navegador no tiene MIDI (en iPad no existe). Usa el micrófono.', 'err');
  try {
    const acc = await navigator.requestMIDIAccess(), ins = [...acc.inputs.values()];
    if (!ins.length) return status('No hay dispositivos MIDI conectados.', 'err');
    ins.forEach(i => i.onmidimessage = onMidi); A.midi = true;
    status('MIDI activo: ' + ins.map(i => i.name).join(', '), 'ok');
  } catch (e) { status('Acceso MIDI bloqueado (' + e.name + ').', 'err'); }
}
function onMidi(e) {
  const [st, n, v] = e.data, cmd = st & 0xf0;
  if (cmd === 0x90 && v > 0) {
    held.add(n); kb.live(n, true); showNote(n, 'MIDI · velocidad ' + v); lastSound = now();
    if (EX) { EX.onOnset && EX.onOnset(now()); EX.onNote && EX.onNote(n, now()); EX.onMidiChord && EX.onMidiChord(held); }
  } else if (cmd === 0x80 || (cmd === 0x90 && v === 0)) { held.delete(n); kb.live(n, false); }
}
async function startFile(f) {
  await ctx();
  try {
    const b = await A.ctx.decodeAudioData(await f.arrayBuffer());
    stopSrc();
    const s = A.ctx.createBufferSource(); s.buffer = b; s.connect(A.input); s.connect(A.ctx.destination);
    s.onended = () => status('La grabación terminó. Puedes subir otra.', '');
    A.src = s; s.start(); loop();
    status('Analizando “' + f.name + '” (' + b.duration.toFixed(1) + ' s)…', 'ok');
  } catch (e) { status('No pude leer ese archivo. Prueba con .wav, .mp3 o .m4a.', 'err'); }
}
const tracker = new DSP.NoteTracker(), onset = new DSP.OnsetDetector();
function loop() { if (A.run) return; A.run = true; const f = () => { try { analyze(); } catch (e) {} requestAnimationFrame(f); }; requestAnimationFrame(f); }
let liveMidi = -1;
function showNote(m, info) {
  $('#note').textContent = m >= 0 ? N(m) : '—';
  if (info !== undefined) $('#hz').textContent = info;
  const bub = $('#bub');
  bub.textContent = m >= 0 ? STAFF.diat(m).name : '—';
  bub.style.background = m >= 0 ? NOTE_COLORS[pcOf(m)] : '';
}
function analyze() {
  A.an.getFloatTimeDomainData(A.buf); A.anF.getFloatFrequencyData(A.fbuf);
  const t = A.ctx.currentTime, sr = A.ctx.sampleRate;
  const p = DSP.yin(A.buf, sr), rms = p.rms;
  $('#lvl').style.width = Math.min(100, rms / 0.2 * 100) + '%';
  let midi = -1, cents = 0;
  if (rms > S.sens && p.freq > 0 && p.conf > 0.85) { const m = DSP.freqToMidi(p.freq, S.a4); midi = Math.round(m); cents = Math.round((m - midi) * 100); }
  const on = onset.push(rms, t, S.sens);
  if (rms > S.sens) lastSound = t;
  if (CAL && on) CAL(t);
  const ch = rms > S.sens ? DSP.chroma(A.fbuf, A.cm) : null;
  const cen = rms > S.sens ? DSP.centroid(A.fbuf, sr, 8192) : 0;
  if (t < A.suppress) return;
  const ev = tracker.update(midi, on);
  if (midi !== liveMidi) { if (liveMidi >= 0) kb.live(liveMidi, false); if (midi >= 0) kb.live(midi, true); liveMidi = midi; }
  showNote(midi, midi >= 0 ? p.freq.toFixed(1) + ' Hz · ' + (cents > 0 ? '+' : '') + cents + ' cents' : (rms > S.sens ? 'Señal sin altura clara (acorde o ruido)' : 'Sin señal'));
  $('#cents').style.left = (50 + cents) + '%';
  drawChroma(ch);
  if (!EX) return;
  if (on && EX.onOnset) EX.onOnset(t);
  if (ev != null && EX.onNote) EX.onNote(ev, t);
  if (EX.onFrame) EX.onFrame({midi, rms, ch, cen, t});
}
function synth(midis, when, dur = 0.9) {
  const c = A.ctx, g = c.createGain(); g.connect(c.destination);
  g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(0.25 / Math.sqrt(midis.length), when + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  midis.forEach(m => [1, 2, 3].forEach((h, i) => { const o = c.createOscillator(), og = c.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = DSP.midiToFreq(m, S.a4) * h; og.gain.value = [1, .35, .15][i]; o.connect(og); og.connect(g); o.start(when); o.stop(when + dur + 0.05); }));
  A.suppress = Math.max(A.suppress, when + dur + 0.35);
}
async function play(groups, gap = 0.55) { await ctx(); let t = A.ctx.currentTime + 0.1; groups.forEach(g => { synth(g, t, gap * 1.6); t += gap; }); return t; }
function click(when, accent) {
  if (!S.click) return;
  const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = accent ? 1500 : 1000;
  g.gain.setValueAtTime(0.3, when); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05); o.connect(g); g.connect(c.destination); o.start(when); o.stop(when + 0.06);
}
let CAL = null;

/* ---------------- Teclado ---------------- */
const kb = (() => {
  const LO = 48, HI = 84, el = $('#kb'), wk = [], bk = [];
  for (let m = LO; m <= HI; m++) (ART.isBlack(m) ? bk : wk).push(m);
  const W = 100 / wk.length;
  let svg = `<svg viewBox="0 0 100 14" preserveAspectRatio="none" role="img" aria-label="Teclado de Do3 a Do6">`;
  wk.forEach((m, i) => { svg += `<rect class="w" data-m="${m}" x="${i * W}" y="0" width="${W}" height="14" rx=".3"/><rect class="cstrip" x="${i * W + W * .18}" y="11.6" width="${W * .64}" height="1.3" rx=".5" fill="${NOTE_COLORS[m % 12]}" pointer-events="none"/>`; });
  bk.forEach(m => { const i = wk.indexOf(m - 1); svg += `<rect class="b" data-m="${m}" x="${(i + 1) * W - W * 0.3}" y="0" width="${W * 0.6}" height="8.6" rx=".2"/>`; });
  svg += '<g id="fnums"></g></svg>';
  el.innerHTML = svg;
  const lab = document.createElement('div'); lab.className = 'kblab';
  lab.style.gridTemplateColumns = `repeat(${wk.length},minmax(0,1fr))`;
  lab.innerHTML = wk.map(m => `<span>${m % 12 === 0 ? (m === 60 ? '<b>Do4</b>' : N(m)) : ''}</span>`).join('');
  el.appendChild(lab);
  const key = m => el.querySelector(`[data-m="${m}"]`);
  const fold = m => { if (m >= LO && m <= HI) return m; return LO + 12 + pcOf(m); };
  const fnums = el.querySelector('#fnums');
  let onTap = null;
  el.addEventListener('pointerdown', e => { const r = e.target.closest('[data-m]'); if (r && onTap) { e.preventDefault(); onTap(+r.dataset.m); } });
  return {
    target(ms, fingers) {
      el.querySelectorAll('.tg').forEach(k => k.classList.remove('tg'));
      (ms || []).forEach(m => { const k = key(fold(m)); if (k) k.classList.add('tg'); });
      fnums.innerHTML = (fingers || []).map((f, i) => { if (f == null) return ''; const m = fold(ms[i]); const blk = ART.isBlack(m); const x = blk ? (wk.indexOf(m - 1) + 1) * W : wk.indexOf(m) * W + W / 2; return `<g class="fn"><circle cx="${x}" cy="${blk ? 6.2 : 5.2}" r="1.7"/><text x="${x}" y="${blk ? 7.05 : 6.05}" text-anchor="middle">${f}</text></g>`; }).join('');
    },
    live(m, on) { const k = key(fold(m)); if (k) k.classList.toggle('hit', on); },
    bad(m) { const k = key(fold(m)); if (!k) return; k.classList.add('bad'); setTimeout(() => k.classList.remove('bad'), 500); },
    tap(fn) { onTap = fn; el.classList.toggle('tap', !!fn); }
  };
})();
const chromaEl = $('#chroma');
chromaEl.innerHTML = DSP.NOTE.map(n => `<div><span></span>${n}</div>`).join('');
const cBars = [...chromaEl.querySelectorAll('span')];
let chromaTarget = [];
function drawChroma(ch) { cBars.forEach((b, i) => { b.style.height = (ch ? ch[i] * 70 : 0) + 'px'; b.parentElement.classList.toggle('t', chromaTarget.includes(i)); }); }
function handNow(side, f) { $('#handnow').innerHTML = side ? ART.hand({side, active: f}) : ''; }

/* ---------------- Ejercicios ---------------- */
let EX = null, CUR = null;
const host = $('#ex');
function confetti() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('div'); c.className = 'confetti';
  c.innerHTML = Array.from({length: 40}, (_, i) => `<i style="left:${Math.random() * 100}%;background:${NOTE_COLORS[[0, 2, 4, 5, 7, 9, 11][i % 7]]};animation-delay:${Math.random() * .4}s"></i>`).join('');
  document.body.appendChild(c); setTimeout(() => c.remove(), 2200);
}
function complete(L, score, stars) {
  stars = stars || starsFor(score);
  const first = !P.done[L.id];
  P.done[L.id] = true; P.best[L.id] = Math.max(P.best[L.id] || 0, score); P.stars[L.id] = Math.max(P.stars[L.id] || 0, stars);
  const k = dayKey(); P.days[k] = Math.max(P.days[k] || 0, 60);
  const nw = checkMedals(); save(); renderNav(); renderHead();
  const all = ALL(), i = all.findIndex(x => x.id === L.id), nx = all[i + 1];
  host.querySelector('.done-banner')?.remove();
  const b = document.createElement('div'); b.className = 'done-banner';
  b.innerHTML = `<span class="stars">${[1, 2, 3].map(s => ART.icon.star(s <= stars)).join('')}</span><span>${isKid() ? ['', '¡Bien!', '¡Muy bien!', '¡Excelente!'][stars] : '¡Lección lograda!'}${first ? ' +10 XP' : ''}</span>` +
    (nx ? `<button class="btn">Siguiente: ${esc(nx.t)}</button>` : '<span>Terminaste la ruta.</span>') +
    (nw.length ? `<span class="medal-new">Nueva medalla: ${nw.map(esc).join(', ')}</span>` : '');
  if (nx) b.querySelector('button').onclick = () => open(nx.id);
  host.appendChild(b);
  if (stars >= 2 || nw.length) confetti();
  if (isKid()) speak(['', '¡Bien!', '¡Muy bien!', '¡Excelente!'][stars] + (nw.length ? ' Ganaste una medalla.' : ''));
}
const msg = (t, cls = '') => { const m = host.querySelector('.msg.out') || host.querySelector('.msg'); if (m) { m.textContent = t; m.className = 'msg out ' + cls; } };
const needInput = () => { if (!A.run && !A.midi) { msg(isKid() ? 'Pídele a un adulto que active el micrófono arriba.' : 'Primero activa el micrófono arriba.', 'bad'); return true; } return false; };
const noteErr = m => { P.errs[m] = (P.errs[m] || 0) + 1; };
const chordVoicing = c => { const {root, q} = DSP.parseChord(c); return DSP.QUAL[q].map(x => 48 + root + x + (root > 7 ? 0 : 12)); };
const lhFingers = n => n === 3 ? [5, 3, 1] : n === 4 ? [5, 3, 2, 1] : n === 5 ? [5, 4, 3, 2, 1] : [5, 1];
function chipsHTML(seq, fing) { return `<div class="seq">${seq.map((m, k) => `<span class="chipn">${STAFF.diat(m).name}${fing ? `<small>dedo ${fing[k]}</small>` : `<small>${N(m)}</small>`}<span class="cd" style="background:${NOTE_COLORS[pcOf(m)]}"></span></span>`).join('')}</div>`; }

const T = {
 check(L) {
  host.innerHTML = `<div class="check">${L.items.map((it, i) => `<label><input type="checkbox" data-i="${i}"><span>${esc(it)}</span></label>`).join('')}</div>
   <div class="exbar" style="margin-top:12px"><button class="btn felt" id="ok" disabled>Marcar como lograda</button><span class="msg">Autoevaluación: marca cada paso cuando lo hayas hecho en tu teclado.</span></div>`;
  const boxes = [...host.querySelectorAll('input')], btn = host.querySelector('#ok');
  if (P.done[L.id]) boxes.forEach(b => b.checked = true);
  const upd = () => btn.disabled = !boxes.every(b => b.checked);
  boxes.forEach(b => b.onchange = upd); upd();
  btn.onclick = () => { btn.disabled = true; complete(L, 100, 3); };
  return {};
 },
 look(L) {
  host.innerHTML = `<ol class="steps">${L.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol><div class="exbar"><button class="btn felt" id="ok">¡Listo, ya lo hice!</button><span class="msg"></span></div>`;
  host.querySelector('#ok').onclick = e => { e.target.disabled = true; complete(L, 100, 3); };
  return {};
 },
 fingers(L) {
  let round = 0, misses = 0, tgt = 0, side = 'R';
  host.innerHTML = `<div class="bigq"><div style="width:min(260px,70vw)" id="hb"></div><div><div class="big" id="fq"></div><div class="msg" style="margin-top:8px">Toca el dedo en el dibujo.</div></div></div>`;
  const next = () => {
    side = round >= L.rounds / 2 ? 'L' : 'R';
    let n; do { n = 1 + Math.floor(Math.random() * 5); } while (n === tgt); tgt = n;
    host.querySelector('#fq').textContent = `Dedo ${tgt}`;
    host.querySelector('#hb').innerHTML = ART.hand({side, tappable: true});
    host.querySelectorAll('.fg').forEach(g => g.onclick = () => pick(+g.dataset.f));
    speak(`Toca el dedo ${tgt} de la mano ${side === 'L' ? 'izquierda' : 'derecha'}`);
  };
  const pick = f => {
    if (f === tgt) {
      round++; host.querySelector('#hb').innerHTML = ART.hand({side, active: f});
      msg(['', 'Es el pulgar', 'Es el índice', 'Es el del medio', 'Es el anular', 'Es el meñique'][f] + '. ¡Bien!', 'ok');
      if (round >= L.rounds) complete(L, Math.max(40, 100 - misses * 15), misses === 0 ? 3 : misses <= 2 ? 2 : 1); else setTimeout(next, 1100);
    } else { misses++; msg('Ese es el dedo ' + f + '. Busca el ' + tgt + '.', 'bad'); }
  };
  next();
  return {};
 },
 tapkeys(L) {
  let i = 0, misses = 0;
  host.innerHTML = `<div class="big" id="tq"></div><div class="exbar"><span class="msg">Toca la tecla en el teclado de la pantalla.</span></div>`;
  const ask = () => { const pc = L.targets[i], name = STAFF.diat(60 + pc).name; host.querySelector('#tq').innerHTML = `Toca un <span style="color:${NOTE_COLORS[pc]}">${name}</span>`; speak('Toca un ' + name); };
  kb.tap(m => {
    if (i >= L.targets.length) return;
    if (pcOf(m) === L.targets[i]) { kb.live(m, true); setTimeout(() => kb.live(m, false), 400); i++; msg('¡Ese es! ' + STAFF.diat(m).name, 'ok'); if (i >= L.targets.length) { kb.tap(null); complete(L, Math.max(40, 100 - misses * 15), misses === 0 ? 3 : misses <= 2 ? 2 : 1); } else setTimeout(ask, 700); }
    else { misses++; kb.bad(m); msg('Esa es ' + STAFF.diat(m).name + '. Mira las teclas negras.', 'bad'); }
  });
  ask();
  return {destroy() { kb.tap(null); }};
 },
 quiz(L) {
  host.innerHTML = `<form class="quiz">${L.qs.map(([q, ops], i) => `<fieldset><legend>${i + 1}. ${esc(q)}</legend>${ops.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}"><span>${esc(o)}</span></label>`).join('')}</fieldset>`).join('')}
   <div class="exbar"><button class="btn felt">Revisar respuestas</button><span class="msg"></span></div></form>`;
  const f = host.querySelector('form'); let tries = 0;
  f.onsubmit = e => {
   e.preventDefault(); let good = 0; tries++;
   L.qs.forEach(([q, ops, ans], i) => {
    f.querySelectorAll(`[name=q${i}]`).forEach(r => { const lab = r.parentElement; lab.classList.remove('right', 'wrong'); if (r.checked) lab.classList.add(+r.value === ans ? 'right' : 'wrong'); });
    const sel = f.querySelector(`[name=q${i}]:checked`); if (sel && +sel.value === ans) good++;
   });
   if (good === L.qs.length) { msg('Todas correctas.', 'ok'); if (!f.dataset.done) { f.dataset.done = 1; complete(L, 100, tries === 1 ? 3 : tries === 2 ? 2 : 1); } }
   else msg(`${good} de ${L.qs.length} correctas. Revisa las marcadas en naranjo.`, 'bad');
  };
  return {};
 },
 notes(L) {
  let i = 0, err = 0;
  host.innerHTML = chipsHTML(L.seq, L.fing) + `<div class="exbar"><button class="btn ghost" id="hear">Mira y escucha</button><button class="btn ghost" id="rst">Reiniciar</button><span class="msg">${isKid() ? 'Toca la nota roja en tu teclado.' : 'Toca la nota marcada en rojo.'}</span></div>`;
  const chips = [...host.querySelectorAll('.chipn')];
  const paint = () => { chips.forEach((c, k) => { c.classList.toggle('ok', k < i); c.classList.toggle('now', k === i); }); const done = i >= L.seq.length; kb.target(done ? [] : [L.seq[i]], done || !L.fing ? [] : [L.fing[i]]); handNow(L.fing && !done ? L.hand || 'R' : null, L.fing && !done ? L.fing[i] : null); chromaTarget = []; };
  host.querySelector('#hear').onclick = () => demo(L.seq.map(m => [m, 1]), 100, L.fing, L.hand, k => { chips.forEach((c, j) => c.classList.toggle('now', j === k)); }).then(paint);
  host.querySelector('#rst').onclick = () => { i = 0; err = 0; paint(); msg('Desde el principio.'); host.querySelector('.done-banner')?.remove(); };
  paint();
  return {onNote(m) {
   if (i >= L.seq.length || DEMO) return;
   if (same(m, L.seq[i])) { i++; paint(); msg(i === L.seq.length ? '¡Secuencia completa!' : '¡Bien! ' + STAFF.diat(m).name, 'ok'); if (i === L.seq.length) complete(L, Math.max(40, 100 - err * 8), err === 0 ? 3 : err <= 2 ? 2 : 1); }
   else { err++; noteErr(L.seq[i]); kb.bad(m); msg(isKid() ? `Esa es ${STAFF.diat(m).name}. Busca ${STAFF.diat(L.seq[i]).name}.` : `Sonó ${N(m)}; la nota esperada es ${N(L.seq[i])}.`, 'bad'); }
  }};
 },
 chords(L) {
  let i = 0, hold = 0, fails = 0;
  host.innerHTML = `<div class="seq">${L.seq.map(c => isKid() ? `<span class="chipn">${esc(DSP.chordLabel(c))}</span>` : `<span class="chipn">${c}<small>${esc(DSP.chordLabel(c))}</small></span>`).join('')}</div>
   <div class="arts"><div class="artbox" style="max-width:340px"><b id="cn"></b><div id="cshape"></div><div class="msg" id="cnotes"></div></div></div>
   <div class="score"><i id="sc"></i></div>
   <div class="exbar"><button class="btn ghost" id="hear">Escuchar acorde</button><button class="btn ghost" id="rst">Reiniciar</button><span class="msg">Mantén el acorde hasta que se llene la barra.</span></div>`;
  const chips = [...host.querySelectorAll('.chipn')], sc = host.querySelector('#sc');
  const paint = () => {
   chips.forEach((c, k) => { c.classList.toggle('ok', k < i); c.classList.toggle('now', k === i); });
   if (i < L.seq.length) {
    const c = L.seq[i], v = chordVoicing(c), f = lhFingers(v.length);
    host.querySelector('#cn').textContent = c + ' · ' + DSP.chordLabel(c);
    host.querySelector('#cnotes').textContent = 'Notas: ' + DSP.chordPcs(c).map(p => DSP.NOTE[p]).join(' – ') + ' · dedos de la mano izquierda: ' + f.join('‑');
    const lo = Math.min(...v), marks = {}; v.forEach((m, k) => marks[m] = {label: f[k], color: NOTE_COLORS[pcOf(m)]});
    let to = Math.max(...v) + 1; while (ART.isBlack(to)) to++;
    host.querySelector('#cshape').innerHTML = ART.miniKeys({from: lo - pcOf(lo) + (pcOf(lo) >= 5 ? 5 : 0), to, marks, label: 'Forma del acorde ' + c});
    kb.target(v, f); chromaTarget = DSP.chordPcs(c); handNow('L', null);
   } else { kb.target([]); chromaTarget = []; handNow(null); }
  };
  const adv = () => { i++; hold = 0; sc.style.width = '0'; paint(); if (i === L.seq.length) { msg('¡Progresión completa!', 'ok'); complete(L, Math.max(50, 100 - fails * 5), fails === 0 ? 3 : fails <= 3 ? 2 : 1); } else msg('¡Correcto! Siguiente acorde.', 'ok'); };
  host.querySelector('#hear').onclick = () => i < L.seq.length && play([chordVoicing(L.seq[i])], 1);
  host.querySelector('#rst').onclick = () => { i = 0; hold = 0; paint(); host.querySelector('.done-banner')?.remove(); };
  paint();
  let lastWarn = 0;
  return {
   onFrame(f) {
    if (i >= L.seq.length) return;
    if (!f.ch) { hold = Math.max(0, hold - 1); sc.style.width = hold / 8 * 100 + '%'; return; }
    const r = DSP.matchChord(f.ch, L.seq[i]);
    if (r.ok) hold++; else { hold = Math.max(0, hold - 1); if (f.t - lastWarn > 1.5 && r.rival > r.score + 0.1 && r.rival > 0.6) { lastWarn = f.t; fails++; msg(`Suena más a ${DSP.chordLabel(r.rivalName)} (${r.rivalName}). Revisa las notas.`, 'bad'); } }
    sc.style.width = Math.min(100, hold / 8 * 100) + '%';
    if (hold >= 8) adv();
   },
   onMidiChord(h) {
    if (i >= L.seq.length) return;
    const pcs = new Set([...h].map(pcOf)), tg = DSP.chordPcs(L.seq[i]);
    if (tg.every(p => pcs.has(p)) && [...pcs].every(p => tg.includes(p))) adv();
   }
  };
 },
 rhythm(L) {
  let on = [], t0 = 0, t1 = 0, active = false;
  host.innerHTML = (L.ball ? `<div class="ballbox"><div class="ball" id="ball"></div></div>` : '') + `<div class="beats">${Array.from({length: 4 + L.beats}, (_, k) => `<span class="${k < 4 ? 'ci' : ''}"></span>`).join('')}</div>
   <div class="exbar"><button class="btn felt" id="go2">Empezar</button><span class="msg">${L.ball ? 'Primero cuatro botes de práctica. Después toca el Do cada vez que la pelota toque el suelo.' : 'Los 4 círculos punteados son la cuenta de entrada.'}</span></div>`;
  const dots = [...host.querySelectorAll('.beats span')], P0 = 60 / L.bpm, ball = host.querySelector('#ball');
  host.querySelector('#go2').onclick = async e => {
   await ctx(); if (needInput()) return;
   on = []; host.querySelector('.done-banner')?.remove(); e.target.disabled = true;
   const start = A.ctx.currentTime + 0.5; t0 = start + 4 * P0 - P0 / 2; t1 = start + (4 + L.beats) * P0; active = true;
   if (ball) { ball.style.setProperty('--p', P0 + 's'); ball.classList.remove('go'); setTimeout(() => { void ball.offsetWidth; ball.classList.add('go'); }, (start - A.ctx.currentTime) * 1000); }
   dots.forEach((d, k) => { click(start + k * P0, k % 4 === 0); setTimeout(() => { dots.forEach(x => x.classList.remove('on')); d.classList.add('on'); }, (start + k * P0 - A.ctx.currentTime) * 1000); });
   msg(isKid() ? '¡Atento a la pelota!' : 'Escucha la cuenta… y toca en cada tiempo.');
   setTimeout(() => {
    active = false; e.target.disabled = false; dots.forEach(x => x.classList.remove('on')); if (ball) ball.classList.remove('go');
    const r = DSP.rhythmScore(on, L.bpm, L.beats), ok = L.lenient ? (r.hits >= L.beats * 0.7 && r.meanAbsMs < 130) : r.ok;
    const tend = Math.abs(r.driftMs) < 10 ? 'tempo estable' : r.driftMs > 0 ? 'tiendes a atrasarte' : 'tiendes a apurarte';
    msg(isKid() ? (ok ? '¡Muy bien, seguiste el ritmo!' : '¡Casi! Probemos otra vez mirando la pelota.') : `${r.hits}/${L.beats} golpes · desviación media ${r.meanAbsMs} ms · ${tend} · puntaje ${r.score}`, ok ? 'ok' : 'bad');
    if (ok) complete(L, Math.max(r.score, L.lenient ? 70 : 0));
   }, (t1 - A.ctx.currentTime + 0.6) * 1000);
  };
  // Cuenta solo notas reales (bajo Sol5): así el click del metrónomo no se cuela como golpe
  return {onNote(m, t) { if (active && m <= 79 && t >= t0 && t <= t1 + P0 / 2) on.push(t); }};
 },
 ear(L) {
  let round = 0, hits = 0, tgt = null, wait = false;
  host.innerHTML = `<div class="big" id="er">Ronda 1 de ${L.rounds}</div>
   <div class="exbar"><button class="btn felt" id="pl">Tocar nota</button><button class="btn ghost" id="rp" disabled>Repetir</button><span class="msg">Pulsa “Tocar nota”, escucha y respóndela en tu teclado.</span></div>`;
  const pl = host.querySelector('#pl'), rp = host.querySelector('#rp');
  const next = async () => { tgt = L.pool[Math.floor(Math.random() * L.pool.length)]; await play([[tgt]], 1); wait = true; rp.disabled = false; pl.disabled = true; msg('¿Qué nota fue?'); };
  pl.onclick = () => { if (!needInput()) next(); }; rp.onclick = () => play([[tgt]], 1);
  return {onNote(m) {
   if (!wait) return; wait = false; round++;
   if (pcOf(m) === pcOf(tgt)) { hits++; msg('¡Exacto! Era ' + STAFF.diat(tgt).name + '.', 'ok'); }
   else { msg(`Era ${STAFF.diat(tgt).name}; tocaste ${STAFF.diat(m).name}.`, 'bad'); kb.bad(m); }
   const er = host.querySelector('#er');
   if (round < L.rounds) { er.textContent = `Ronda ${round + 1} de ${L.rounds} · aciertos ${hits}`; pl.disabled = false; rp.disabled = true; }
   else { er.textContent = `Resultado: ${hits} de ${L.rounds}`; if (hits >= L.rounds - 1) complete(L, hits * 20, hits === L.rounds ? 3 : 2); else { msg('Te faltó poco. Inténtalo de nuevo.', 'bad'); round = 0; hits = 0; pl.disabled = false; rp.disabled = true; } }
  }};
 },
 highlow(L) {
  let round = 0, hits = 0, ans = 0, busy = false;
  host.innerHTML = `<div class="big" id="hq">Ronda 1 de ${L.rounds}</div><div class="bigq"><button class="btn ghost" id="hp">Escuchar</button><button class="btn felt" id="up" disabled aria-label="Sube">${ART.icon.up}Sube</button><button class="btn felt" id="dn" disabled aria-label="Baja">${ART.icon.down}Baja</button></div><div class="exbar"><span class="msg">Pulsa “Escuchar”.</span></div>`;
  const up = host.querySelector('#up'), dn = host.querySelector('#dn'), hp = host.querySelector('#hp');
  let pair = null;
  const listen = async () => { if (busy) return; busy = true; if (!pair) { const a = 60 + [0, 2, 4, 5, 7][Math.floor(Math.random() * 5)]; let b; do { b = 60 + [0, 2, 4, 5, 7, 9, 12][Math.floor(Math.random() * 7)]; } while (b === a); pair = [a, b]; ans = b > a ? 1 : -1; } await play([[pair[0]], [pair[1]]], 0.8); setTimeout(() => { busy = false; up.disabled = dn.disabled = false; msg('¿La segunda nota sube o baja?'); }, 1700); };
  const answer = v => {
   up.disabled = dn.disabled = true; round++;
   if (v === ans) { hits++; msg(v > 0 ? '¡Sí! Subió.' : '¡Sí! Bajó.', 'ok'); } else msg(ans > 0 ? 'Era hacia arriba. ¡La próxima!' : 'Era hacia abajo. ¡La próxima!', 'bad');
   pair = null;
   if (round >= L.rounds) { host.querySelector('#hq').textContent = `${hits} de ${L.rounds}`; if (hits >= L.rounds - 2) complete(L, Math.round(hits / L.rounds * 100), hits === L.rounds ? 3 : hits >= L.rounds - 1 ? 2 : 1); else { msg('Juguemos otra vez.', 'bad'); round = 0; hits = 0; } }
   else host.querySelector('#hq').textContent = `Ronda ${round + 1} de ${L.rounds}`;
  };
  hp.onclick = listen; up.onclick = () => answer(1); dn.onclick = () => answer(-1);
  return {};
 },
 bright(L) {
  const cap = {A: null, B: null}; let cur = null, acc = [], until = 0;
  host.innerHTML = `<div class="cap">${['A', 'B'].map(k => `<div><b>${k === 'A' ? '(A) 003 Bright Piano' : '(B) 004 Mellow Piano'}</b><div class="big" id="v${k}">—</div><button class="btn ghost" data-k="${k}">Capturar ${k} (2 s)</button></div>`).join('')}</div>
   <div class="exbar"><span class="msg">Pulsa capturar y toca el acorde de Do mayor de inmediato.</span></div>`;
  kb.target([48, 52, 55, 60]); chromaTarget = [0, 4, 7];
  host.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => { await ctx(); if (!A.run) { msg('Primero activa el micrófono o sube una grabación.', 'bad'); return; } cur = b.dataset.k; acc = []; until = A.ctx.currentTime + 2.2; msg('Capturando ' + cur + '…'); });
  return {onFrame(f) {
   if (!cur) return;
   if (f.cen && f.rms > S.sens * 1.5) acc.push(f.cen);
   if (f.t > until) {
    const k = cur; cur = null;
    if (acc.length < 10) { msg('No escuché suficiente sonido. Repite la captura ' + k + '.', 'bad'); return; }
    acc.sort((a, b) => a - b); cap[k] = acc[acc.length >> 1];
    host.querySelector('#v' + k).textContent = Math.round(cap[k]) + ' Hz';
    if (cap.A && cap.B) {
     const d = Math.round((1 - cap.B / cap.A) * 100);
     if (d >= 5) { msg(`La voz Mellow es ${d}% más opaca que la Bright. Esa es la dirección del sonido de “La Maison”.`, 'ok'); complete(L, 100, 3); }
     else msg(`La diferencia es de solo ${d}%. Revisa que cambiaste de voz y que tocaste con la misma fuerza.`, 'bad');
    } else msg('Listo. Ahora captura la otra voz.', 'ok');
   }
  }};
 },
 song(L) { return songEx(L, ['mira', 'practica', 'juego', 'grabar']); },
 game(L) { return songEx(L, ['juego'], L.speed); }
};
function same(a, b) { return S.oct ? a === b : pcOf(a) === pcOf(b); }

/* Demostración animada: suena el modelo y se iluminan teclado, dedo y partitura */
let DEMO = null;
function demo(notes, bpm, fing, hand, onStep) {
  return ctx().then(() => new Promise(res => {
    if (DEMO) DEMO.stop();
    const spb = 60 / bpm; let t = A.ctx.currentTime + 0.25; const timers = [];
    notes.forEach(([m, d], k) => {
      synth([m], t, Math.max(0.35, d * spb * 0.95));
      timers.push(setTimeout(() => { kb.target([m], fing ? [fing[k]] : []); handNow(fing ? hand || 'R' : null, fing ? fing[k] : null); kb.live(m, true); setTimeout(() => kb.live(m, false), Math.max(150, d * spb * 800)); onStep && onStep(k); }, (t - A.ctx.currentTime) * 1000));
      t += d * spb;
    });
    const end = setTimeout(() => { DEMO = null; res(); }, (t - A.ctx.currentTime) * 1000 + 300);
    DEMO = {stop() { timers.forEach(clearTimeout); clearTimeout(end); DEMO = null; res(); }};
  }));
}

/* Canciones: Mira y escucha, Practica, Juego y Grabar */
function songEx(L, modes, speed0) {
  const song = SONG[L.song], kid = isKid();
  const names = {mira: 'Mira y escucha', practica: 'Practica', juego: 'Juego', grabar: 'Grabar'};
  host.innerHTML = (modes.length > 1 ? `<div class="tabs" role="tablist">${modes.map((m, k) => `<button data-m="${m}" class="${k ? '' : 'on'}">${names[m]}</button>`).join('')}</div>` : '') + `<div id="sbody"></div>`;
  const body = host.querySelector('#sbody');
  let sub = null;
  const setMode = m => {
   if (sub && sub.destroy) sub.destroy(); if (DEMO) DEMO.stop();
   host.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
   $('#kbwrap').hidden = m === 'juego';
   sub = MODES[m](body); EX.sub = sub;
  };
  const staffHTML = `<div class="staffbox" id="stf"></div>`;
  const MODES = {
   mira(el) {
    el.innerHTML = staffHTML + `<div class="exbar"><button class="btn felt" id="pl">Reproducir</button><label class="msg"><input type="checkbox" id="slow" ${kid ? 'checked' : ''}> Lento</label><span class="msg out">Mira cómo se mueve cada dedo.</span></div>`;
    const st = STAFF.render(el.querySelector('#stf'), song, {colors: kid, labels: kid});
    el.querySelector('#pl').onclick = () => { const slow = el.querySelector('#slow').checked; demo(song.n, song.bpm * (slow ? 0.65 : 1), song.fing, song.hand, k => st.cursor(k)).then(() => st.cursor(-1)); };
    kb.target([]); handNow(null);
    return {destroy() { st.destroy(); }};
   },
   practica(el) {
    let i = 0, err = 0;
    el.innerHTML = staffHTML + `<div class="exbar"><button class="btn ghost" id="rst">Desde el principio</button><span class="msg out">${kid ? 'La canción te espera. Toca la nota que brilla.' : 'Modo espera: avanza cuando tocas la nota correcta.'}</span></div>`;
    const st = STAFF.render(el.querySelector('#stf'), song, {colors: kid, labels: kid});
    const paint = () => { st.cursor(i); const done = i >= song.n.length; kb.target(done ? [] : [song.n[i][0]], done || !song.fing ? [] : [song.fing[i]]); handNow(song.fing && !done ? song.hand : null, song.fing && !done ? song.fing[i] : null); };
    el.querySelector('#rst').onclick = () => { i = 0; err = 0; paint(); host.querySelector('.done-banner')?.remove(); };
    paint();
    return {destroy() { st.destroy(); }, onNote(m) {
     if (i >= song.n.length) return;
     if (same(m, song.n[i][0])) { i++; paint(); if (i === song.n.length) { msg('¡Terminaste la canción!', 'ok'); complete(L, Math.max(40, 100 - err * 4), err <= 1 ? 3 : err <= 4 ? 2 : 1); } }
     else { err++; noteErr(song.n[i][0]); kb.bad(m); msg(kid ? `Esa es ${STAFF.diat(m).name}. Busca ${STAFF.diat(song.n[i][0]).name}.` : `Sonó ${N(m)}; esperaba ${N(song.n[i][0])}.`, 'bad'); }
    }};
   },
   juego(el) {
    el.innerHTML = `<div id="gm"></div><div class="exbar"><button class="btn felt" id="gs">Jugar</button><label class="msg">Velocidad <select id="sp"><option value="0.5">Tortuga</option><option value="0.6">Muy lenta</option><option value="0.7">Lenta</option><option value="0.85">Media</option><option value="1">Normal</option></select></label><span class="msg out">Toca cada nota cuando llegue a la línea roja.</span></div>`;
    const sp = el.querySelector('#sp'); sp.value = String(speed0 || (kid ? 0.7 : 0.85)); if (!sp.value) sp.value = '0.7';
    let g = null;
    const mk = () => { if (g) g.destroy(); g = GAME.mount(el.querySelector('#gm'), song, {speed: +sp.value, lat: S.lat, lenient: kid, clock: now, onDone(pct, stars, missed) {
      missed.forEach(noteErr);
      msg(`Puntaje ${pct}%. ` + (stars ? '¡Ganaste ' + stars + (stars === 1 ? ' estrella!' : ' estrellas!') : '¡Inténtalo de nuevo más lento!'), stars ? 'ok' : 'bad');
      el.querySelector('#gs').disabled = false;
      if (stars) complete(L, pct, stars);
    }}); };
    mk();
    el.querySelector('#gs').onclick = async e => { await ctx(); if (needInput()) return; host.querySelector('.done-banner')?.remove(); mk(); e.target.disabled = true; g.start(); };
    sp.onchange = mk;
    return {destroy() { g && g.destroy(); }, onNote(m, t) { g && g.hit(m, t); }};
   },
   grabar(el) {
    el.innerHTML = `<div class="rec"><button class="btn felt" id="rec">Grabar</button><button class="btn ghost" id="model">Escuchar el modelo</button><span class="msg out">Graba tu versión y compárala con el modelo. La grabación no se guarda ni se envía.</span></div><div id="out"></div>`;
    let mr = null, chunks = [], url = null;
    const recBtn = el.querySelector('#rec');
    recBtn.onclick = () => {
     if (mr && mr.state === 'recording') { mr.stop(); return; }
     if (!A.stream || !window.MediaRecorder) { msg(window.MediaRecorder ? 'Primero activa el micrófono arriba.' : 'Este navegador no permite grabar.', 'bad'); return; }
     chunks = []; mr = new MediaRecorder(A.stream);
     mr.ondataavailable = e => e.data.size && chunks.push(e.data);
     mr.onstop = () => { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob(chunks, {type: mr.mimeType || 'audio/mp4'})); el.querySelector('#out').innerHTML = `<p><b>Tu versión:</b></p><audio controls src="${url}"></audio>`; recBtn.textContent = 'Grabar otra vez'; msg('¡Escúchate! ¿Qué te gustó y qué mejorarías?', 'ok'); };
     mr.start(); recBtn.textContent = 'Detener'; msg('Grabando… toca la canción.', 'ok');
    };
    el.querySelector('#model').onclick = () => demo(song.n, song.bpm * (kid ? 0.75 : 1), song.fing, song.hand);
    kb.target([]); handNow(null);
    return {destroy() { if (mr && mr.state === 'recording') mr.stop(); if (url) URL.revokeObjectURL(url); }};
   }
  };
  host.querySelectorAll('.tabs button').forEach(b => b.onclick = () => setMode(b.dataset.m));
  const ex = {onNote(m, t) { EX.sub && EX.sub.onNote && EX.sub.onNote(m, t); }, destroy() { if (sub && sub.destroy) sub.destroy(); $('#kbwrap').hidden = false; }};
  EX = ex; setMode(modes[0]);
  return ex;
}

/* ---------------- Navegación ---------------- */
function renderHead() {
  if (!P) return;
  const all = ALL(), n = all.filter(l => P.done[l.id]).length;
  $('#pct').textContent = Math.round(n / all.length * 100) + '%'; $('#pbar').style.width = n / all.length * 100 + '%';
  $('#starsH').innerHTML = ART.icon.star(true) + totalStars(P);
  const s = streak(P); $('#streakH').innerHTML = ART.icon.flame + s + (s === 1 ? ' día' : ' días');
  $('#rutaname').textContent = ruta().t + ' · ' + ruta().sub;
  document.body.classList.toggle('kid', isKid());
  $('#src').hidden = isKid();
  [...$('#src').options].forEach(o => { if (o.value === 'midi') o.hidden = !navigator.requestMIDIAccess; });
}
function renderNav() {
  const mods = ruta().mods;
  $('#nav').innerHTML = mods.map((mod, mi) => `<h3>${mi + 1}. ${esc(mod.m)}</h3>` + mod.l.map(l => `<button data-id="${l.id}" class="${P.done[l.id] ? 'done' : ''} ${CUR && CUR.id === l.id ? 'cur' : ''}"><span class="dot">${P.done[l.id] ? '✓' : ''}</span><span>${esc(l.t)}</span>${P.stars[l.id] ? `<span class="st">${[1, 2, 3].map(k => ART.icon.star(k <= P.stars[l.id])).join('')}</span>` : ''}</button>`).join('')).join('');
  $('#nav').querySelectorAll('button').forEach(b => b.onclick = () => { open(b.dataset.id); $('#nav').classList.remove('open'); });
  renderHead();
}
let artCleanup = [];
function renderArts(L) {
  artCleanup.forEach(f => f()); artCleanup = [];
  const box = $('#arts'); box.innerHTML = '';
  (L.art || []).forEach(a => {
    const d = document.createElement('div'); d.className = 'artbox';
    if (a === 'postura') d.innerHTML = ART.posture() + '<ol><li>Espalda derecha</li><li>Pies apoyados (en el suelo o en un cajón)</li><li>Codos a la altura del teclado</li></ol>';
    else if (a === 'mano') d.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${ART.hand({side: 'L'})}${ART.hand({side: 'R'})}</div><p class="msg">El pulgar es el 1 y el meñique es el 5, en las dos manos.</p>`;
    else if (a === 'mano-izq') d.innerHTML = ART.hand({side: 'L'}) + '<p class="msg">En la mano izquierda el meñique (5) queda a la izquierda.</p>';
    else if (a === 'mano-curva') d.innerHTML = ART.curvedHand() + '<ol><li>Toca con la puntita del dedo</li><li>Mano redonda, como con una naranja adentro</li></ol>';
    else if (a === 'pulgar') { d.innerHTML = '<b>Paso del pulgar</b><div></div>'; artCleanup.push(ART.mountThumb(d.lastChild)); }
    box.appendChild(d);
  });
}
function open(id) {
  if (!P) return showWho();
  const all = ALL(), L = all.find(l => l.id === id) || all[0];
  if (EX && EX.destroy) EX.destroy(); if (DEMO) DEMO.stop(); kb.tap(null);
  CUR = L; P.cur[P.ruta] = L.id; save(false);
  if (location.hash !== '#' + L.id) history.replaceState(null, '', '#' + L.id);
  $('#crumb').textContent = `Módulo ${L.mi + 1} · ${L.mod}`;
  $('#title').textContent = L.t; $('#theory').innerHTML = L.th; $('#tip').innerHTML = L.tip || ''; $('#tip').hidden = !L.tip;
  renderArts(L);
  const audio = ['notes', 'chords', 'rhythm', 'ear', 'bright', 'song', 'game', 'tapkeys'].includes(L.type);
  $('#kbwrap').hidden = !audio || L.type === 'rhythm' || L.type === 'game';
  $('#live').style.display = audio && !['tapkeys', 'game'].includes(L.type) ? '' : 'none';
  $('#kidnote').style.display = audio && !['tapkeys', 'game'].includes(L.type) ? '' : 'none';
  kb.target([]); handNow(null); chromaTarget = [];
  EX = null; EX = T[L.type](L);
  renderNav();
  window.scrollTo({top: 0});
}
$('#say').innerHTML = ART.icon.speaker + '<span>Escuchar</span>';
$('#say').onclick = () => { if (!CUR) return; if (!speak(CUR.t + '. ' + CUR.th + (CUR.steps ? ' ' + CUR.steps.join('. ') : ''))) status('Este dispositivo no tiene lectura en voz alta.', 'err'); };
if (!window.speechSynthesis) $('#say').hidden = true;

/* ---------------- Controles ---------------- */
$('#src').value = S.src;
const goLabel = () => { $('#go').textContent = S.src === 'file' ? 'Elegir grabación' : S.src === 'midi' ? 'Activar MIDI' : (A.stream ? 'Micrófono activo' : 'Activar micrófono'); };
$('#src').onchange = e => { S.src = e.target.value; save(false); goLabel(); };
goLabel();
$('#go').onclick = () => { const src = isKid() ? 'mic' : S.src; if (src === 'mic') startMic(); else if (src === 'midi') startMidi(); else $('#file').click(); };
$('#file').onchange = e => e.target.files[0] && startFile(e.target.files[0]);
$('#navt').onclick = () => $('#nav').classList.toggle('open');
window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (P && id && (!CUR || id !== CUR.id) && ALL().some(l => l.id === id)) open(id); });

/* ---------------- Perfiles ---------------- */
const COLORS = ['#b3141f', '#1d5fa8', '#17713f', '#9a5b00', '#6b3fa0', '#0f7c84'];
const pctOf = p => { const a = RUTAS[p.ruta].all; return Math.round(a.filter(l => p.done[l.id]).length / a.length * 100); };
let editing = false, armed = null, booted = false, newRuta = 'peques';
function renderWho() {
  const f = $('#faces');
  f.innerHTML = D.order.filter(id => D.profiles[id]).map(id => { const p = D.profiles[id]; return `<div class="face"><button class="pick" data-id="${id}"><span class="av" style="background:${COLORS[p.color % COLORS.length]}">${esc(p.name.slice(0, 1).toUpperCase())}</span><b>${esc(p.name)}</b><small>${RUTAS[p.ruta].t} · ${pctOf(p)}%</small><small>${ART.icon.star(true)} ${totalStars(p)}</small></button>${editing ? `<button class="del" data-del="${id}">${armed === id ? '¿Seguro? Toca otra vez' : 'Borrar'}</button>` : ''}</div>`; }).join('') || '<p class="msg">Todavía no hay perfiles. Agrega el primero abajo.</p>';
  f.querySelectorAll('.pick').forEach(b => b.onclick = () => choose(b.dataset.id));
  f.querySelectorAll('.del').forEach(b => b.onclick = () => {
    const id = b.dataset.del;
    if (armed !== id) { armed = id; return renderWho(); }
    delete D.profiles[id]; D.order = D.order.filter(x => x !== id); D.deleted[id] = Date.now();
    if (D.active === id) { D.active = null; P = null; } armed = null; save(false); renderWho();
  });
  $('#edit').textContent = editing ? 'Listo' : 'Editar perfiles'; $('#edit').hidden = !D.order.length;
}
function showWho() { editing = false; armed = null; renderWho(); $('#who').hidden = false; if (EX && EX.destroy) EX.destroy(); EX = null; }
function choose(id) {
  D.active = id; P = D.profiles[id]; save(false);
  $('#who').hidden = true; $('#me').textContent = P.name; $('#me').style.setProperty('--c', COLORS[P.color % COLORS.length]);
  const h = location.hash.slice(1);
  open(!booted && h && ALL().some(l => l.id === h) ? h : P.cur[P.ruta]); booted = true;
}
document.querySelectorAll('#addf .seg button').forEach(b => b.onclick = () => { newRuta = b.dataset.r; document.querySelectorAll('#addf .seg button').forEach(x => x.classList.toggle('on', x === b)); });
$('#addf').onsubmit = e => {
  e.preventDefault();
  const name = $('#newname').value.trim().replace(/\s+/g, ' ').slice(0, 16);
  if (!name) return;
  if (D.order.some(id => D.profiles[id] && D.profiles[id].name.toLowerCase() === name.toLowerCase())) { $('#addmsg').textContent = 'Ya existe un perfil con ese apodo.'; return; }
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  D.profiles[id] = fixProfile({name, color: D.order.length, ruta: newRuta}); D.order.push(id);
  const pp = P; P = D.profiles[id]; save(); P = pp;
  $('#newname').value = ''; $('#addmsg').textContent = ''; renderWho();
};
$('#edit').onclick = () => { editing = !editing; armed = null; renderWho(); };
$('#me').onclick = showWho;

/* ---------------- Panel del adulto ---------------- */
let gateAns = 0, gateNext = null;
function adultGate(then) {
  const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4); gateAns = a * b; gateNext = then;
  $('#gq').textContent = `¿Cuánto es ${a} × ${b}?`; $('#ga').value = ''; $('#gmsg').textContent = ''; $('#gate').hidden = false; setTimeout(() => $('#ga').focus(), 50);
}
$('#gatef').onsubmit = e => { e.preventDefault(); if (+$('#ga').value === gateAns) { $('#gate').hidden = true; gateNext && gateNext(); } else $('#gmsg').textContent = 'Esa no es la respuesta.'; };
$('#gx').onclick = () => $('#gate').hidden = true;
$('#adultBtn').onclick = () => adultGate(() => openPanel('avance'));
$('#adult2').onclick = () => adultGate(() => openPanel('avance'));
$('#px').onclick = () => { $('#panel').hidden = true; CAL = null; renderNav(); };
document.querySelectorAll('.ptabs button').forEach(b => b.onclick = () => openPanel(b.dataset.p));
function openPanel(tab) {
  $('#panel').hidden = false;
  document.querySelectorAll('.ptabs button').forEach(b => b.classList.toggle('on', b.dataset.p === tab));
  const pb = $('#pbody');
  if (tab === 'avance') {
    const days = Array.from({length: 7}, (_, k) => { const d = new Date(); d.setDate(d.getDate() - 6 + k); return d; });
    pb.innerHTML = D.order.filter(id => D.profiles[id]).map(id => {
      const p = D.profiles[id], mins = days.map(d => Math.round((p.days[dayKey(d)] || 0) / 60)), mx = Math.max(10, ...mins);
      const errs = Object.entries(p.errs).sort((a, b) => b[1] - a[1]).slice(0, 5);
      return `<div class="pcard"><h3><span class="av" style="width:36px;height:36px;font-size:18px;background:${COLORS[p.color % COLORS.length]}">${esc(p.name[0].toUpperCase())}</span>${esc(p.name)}</h3>
        <div class="kpis"><div><b>${pctOf(p)}%</b><span>de la ${RUTAS[p.ruta].t}</span></div><div><b>${totalStars(p)}</b><span>estrellas</span></div><div><b>${streak(p)}</b><span>días seguidos</span></div><div><b>${mins.reduce((a, b) => a + b, 0)}</b><span>minutos en 7 días</span></div></div>
        <div class="week" aria-label="Minutos por día">${days.map((d, k) => `<div><span style="height:${mins[k] / mx * 60}px"></span>${['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'][d.getDay()]}</div>`).join('')}</div>
        <div class="medals">${MEDALS.map(([mid, t]) => `<span class="medal${p.medals[mid] ? '' : ' off'}"><i></i>${esc(t)}</span>`).join('')}</div>
        <div class="msg">${errs.length ? 'Notas donde más se equivoca: ' + errs.map(([m, c]) => `${N(+m)} (${c})`).join(', ') : 'Todavía no hay errores registrados.'}</div>
        <label class="msg">Ruta: <select data-ruta="${id}"><option value="peques">Ruta Peques (5–8)</option><option value="completa">Ruta Completa (9+)</option></select></label></div>`;
    }).join('') || '<p class="msg">No hay perfiles todavía.</p>';
    pb.querySelectorAll('[data-ruta]').forEach(s => { s.value = D.profiles[s.dataset.ruta].ruta; s.onchange = () => { const p = D.profiles[s.dataset.ruta]; p.ruta = s.value; p.updated = Date.now(); save(false); if (p === P) open(P.cur[P.ruta]); }; });
  }
  if (tab === 'ajustes') {
    pb.innerHTML = `<div class="setgrid">
      <label>Sensibilidad (umbral de ruido) <input type="range" id="sens" min="0.004" max="0.06" step="0.002" value="${S.sens}"></label>
      <label>Afinación La4 (Hz) <input type="number" id="a4" min="427" max="453" step="0.2" value="${S.a4}"></label>
      <label><span><input type="checkbox" id="oct" ${S.oct ? 'checked' : ''}> Exigir la octava exacta</span></label>
      <label><span><input type="checkbox" id="click" ${S.click ? 'checked' : ''}> Click del metrónomo audible</span></label>
      <label>Retraso del micrófono para el juego: <b id="latv">${Math.round(S.lat * 1000)} ms</b><input type="range" id="lat" min="0" max="0.4" step="0.01" value="${S.lat}"></label>
      <div><button class="btn ghost" id="cal">Calibrar retraso automáticamente</button><div class="msg" id="calm">Con el micrófono activo y el volumen del iPad alto, la tablet escucha sus propios clicks y mide el retraso.</div></div>
    </div>`;
    pb.querySelector('#sens').oninput = e => { S.sens = +e.target.value; save(false); };
    pb.querySelector('#a4').onchange = e => { S.a4 = Math.min(453, Math.max(427, +e.target.value || 440)); save(false); };
    pb.querySelector('#oct').onchange = e => { S.oct = e.target.checked; save(false); };
    pb.querySelector('#click').onchange = e => { S.click = e.target.checked; save(false); };
    pb.querySelector('#lat').oninput = e => { S.lat = +e.target.value; pb.querySelector('#latv').textContent = Math.round(S.lat * 1000) + ' ms'; save(false); };
    pb.querySelector('#cal').onclick = async () => {
      await ctx(); const m = pb.querySelector('#calm');
      if (!A.run) { m.textContent = 'Primero activa el micrófono (botón de arriba) y vuelve a intentar.'; return; }
      const prev = S.click; S.click = true; const st = A.ctx.currentTime + 0.5, times = Array.from({length: 8}, (_, k) => st + k * 0.6), hits = [];
      times.forEach(t => click(t, true)); S.click = prev;
      CAL = t => { const c = times.find(x => t > x && t - x < 0.45); if (c !== undefined && !hits.some(h => h.c === c)) hits.push({c, d: t - c}); };
      m.textContent = 'Escuchando los clicks…';
      setTimeout(() => {
        CAL = null;
        if (hits.length < 4) { m.textContent = 'No alcancé a escuchar los clicks. Sube el volumen del iPad y repite.'; return; }
        const ds = hits.map(h => h.d).sort((a, b) => a - b), med = ds[ds.length >> 1], out = A.ctx.outputLatency || A.ctx.baseLatency || 0;
        S.lat = Math.max(0, Math.min(0.4, med - out + 0.05)); save(false);
        pb.querySelector('#lat').value = S.lat; pb.querySelector('#latv').textContent = Math.round(S.lat * 1000) + ' ms';
        m.textContent = `Listo: retraso de ${Math.round(S.lat * 1000)} ms (${hits.length} de 8 clicks escuchados).`;
      }, 5600);
    };
  }
  if (tab === 'nube') renderCloud();
  if (tab === 'respaldo') {
    pb.innerHTML = `<p>El avance se guarda en este dispositivo${CLOUD.user() ? ' y en la nube' : ''}. Con este texto puedes copiarlo a otro dispositivo o recuperarlo si se borra el navegador.</p>
      <div class="exbar"><button class="btn ghost" id="exp">Copiar respaldo</button><button class="btn ghost" id="imp">Restaurar desde el texto</button></div>
      <textarea id="bk" rows="4" aria-label="Texto del respaldo"></textarea><div class="msg" id="bkmsg" aria-live="polite"></div>`;
    pb.querySelector('#exp').onclick = async () => {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify({v: 3, profiles: D.profiles, order: D.order})))); pb.querySelector('#bk').value = code;
      try { await navigator.clipboard.writeText(code); pb.querySelector('#bkmsg').textContent = 'Respaldo copiado. Guárdalo en un correo o una nota.'; } catch (e) { pb.querySelector('#bk').select(); pb.querySelector('#bkmsg').textContent = 'Copia el texto del recuadro y guárdalo.'; }
    };
    pb.querySelector('#imp').onclick = () => {
      try { const d = JSON.parse(decodeURIComponent(escape(atob(pb.querySelector('#bk').value.trim())))); if (!d.profiles || !Array.isArray(d.order)) throw 0; mergeIn(d); save(false); renderWho(); pb.querySelector('#bkmsg').textContent = 'Avance restaurado.'; }
      catch (e) { pb.querySelector('#bkmsg').textContent = 'Ese texto no es un respaldo válido.'; }
    };
  }
}

/* ---------------- Nube ---------------- */
function mergeIn(r) {
  if (!r || !r.profiles) return false;
  let changed = false; const del = {...(r.deleted || {})};
  for (const [id, t] of Object.entries(D.deleted || {})) del[id] = Math.max(del[id] || 0, t);
  for (const [id, rp] of Object.entries(r.profiles)) {
    if (del[id] && del[id] >= (rp.updated || 0)) continue;
    const lp = D.profiles[id];
    if (!lp || (rp.updated || 0) > (lp.updated || 0)) { D.profiles[id] = fixProfile(rp); changed = true; if (P && D.active === id) P = D.profiles[id]; }
  }
  for (const id of Object.keys(del)) if (D.profiles[id] && del[id] >= (D.profiles[id].updated || 0)) { delete D.profiles[id]; changed = true; if (D.active === id) { D.active = null; P = null; } }
  D.deleted = del;
  const order = [...(r.order || []), ...D.order].filter((id, k, a) => D.profiles[id] && a.indexOf(id) === k);
  if (order.join() !== D.order.join()) { D.order = order; changed = true; }
  return changed;
}
let syncMsg = '';
async function syncUp() { try { await CLOUD.push({v: 3, profiles: D.profiles, order: D.order, deleted: D.deleted}); syncMsg = 'Sincronizado ' + new Date().toLocaleTimeString('es-CL', {hour: '2-digit', minute: '2-digit'}); } catch (e) { syncMsg = 'No se pudo sincronizar: ' + CLOUD.tr(e); } if (!$('#panel').hidden) renderCloudStatus(); }
async function syncAll() {
  try { const r = await CLOUD.pull(); if (mergeIn(r)) { save(false); if (P) { renderNav(); } else if (!$('#who').hidden) renderWho(); } await syncUp(); }
  catch (e) { syncMsg = 'No se pudo sincronizar: ' + CLOUD.tr(e); }
  if (!$('#who').hidden) renderWho();
}
function renderCloudStatus() { const s = document.getElementById('cst'); if (s) s.textContent = syncMsg; }
function renderCloud() {
  const pb = $('#pbody'), u = CLOUD.user();
  if (!CLOUD.available()) { pb.innerHTML = '<p>La nube no está disponible en esta vista. Abre el curso desde kumpeo.github.io/clases_teclado_para_todos.</p>'; return; }
  if (u) {
    pb.innerHTML = `<p>Sesión iniciada como <b>${esc(u.email)}</b>. El avance de todos los perfiles se respalda solo y se puede abrir en otro dispositivo con la misma cuenta.</p>
      <div class="exbar"><button class="btn felt" id="syn">Sincronizar ahora</button><button class="btn ghost" id="out">Cerrar sesión</button></div><div class="msg" id="cst">${esc(syncMsg)}</div>
      <p class="msg">En la nube solo se guardan apodos y avance. Cada cuenta ve solo sus datos.</p>`;
    pb.querySelector('#syn').onclick = async () => { pb.querySelector('#cst').textContent = 'Sincronizando…'; await syncAll(); renderCloudStatus(); };
    pb.querySelector('#out').onclick = async () => { await CLOUD.signOut(); syncMsg = ''; renderCloud(); };
    return;
  }
  pb.innerHTML = `<p>Inicia sesión para respaldar el avance en la nube y verlo en otros dispositivos. La primera vez, crea la cuenta: te llegará un correo para confirmarla.</p>
    <form id="cf" class="setgrid">
      <label>Correo <input type="email" id="cem" autocomplete="username" required></label>
      <label>Contraseña (mínimo 6) <input type="password" id="cpw" autocomplete="current-password" minlength="6" required></label>
    </form>
    <div class="exbar"><button class="btn felt" id="cin">Iniciar sesión</button><button class="btn ghost" id="cup">Crear cuenta</button></div><div class="msg" id="cst" aria-live="polite"></div>`;
  const go = async up => {
    const em = pb.querySelector('#cem').value.trim(), pw = pb.querySelector('#cpw').value, st = pb.querySelector('#cst');
    if (!em || pw.length < 6) { st.textContent = 'Escribe tu correo y una contraseña de al menos 6 caracteres.'; return; }
    st.textContent = up ? 'Creando la cuenta…' : 'Entrando…';
    try {
      if (up) { const r = await CLOUD.signUp(em, pw); if (!r.session) { st.textContent = 'Listo. Revisa tu correo y abre el enlace de confirmación. Después vuelve aquí y pulsa “Iniciar sesión”.'; return; } }
      else await CLOUD.signIn(em, pw);
      await syncAll(); renderCloud();
    } catch (e) { st.textContent = CLOUD.tr(e); }
  };
  pb.querySelector('#cin').onclick = () => go(false); pb.querySelector('#cup').onclick = () => go(true);
}

/* ---------------- Inicio ---------------- */
CLOUD.init().then(u => { if (u) syncAll(); });
CLOUD.on((ev, u) => { if (ev === 'SIGNED_IN' && u) syncAll(); });
if (P) choose(D.active); else showWho();
}

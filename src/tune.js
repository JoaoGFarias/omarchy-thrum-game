// ---- Sound: every noise from parts, and the mill's own rhythm ------------------------------------------------------
// Each noise is a list of parts, heard from where it happens: [kind, from Hz, to Hz, seconds, loudness, delay].
const NOISES = {
  'shot tack-gun': [['hiss', 5200, 900, 0.035, 0.5], ['square', 210, 60, 0.07, 0.3], ['hiss', 1400, 300, 0.11, 0.32], ['triangle', 2400, 1500, 0.03, 0.16, 0.05]],
  'shot rag-gun': [['hiss', 3200, 200, 0.09, 0.9], ['sine', 130, 32, 0.32, 0.9], ['hiss', 700, 90, 0.42, 0.55, 0.01], ['square', 340, 180, 0.03, 0.1, 0.42], ['square', 250, 420, 0.03, 0.1, 0.56]],
  'shot hook': [['hiss', 900, 2600, 0.1, 0.22]], strike: [['hiss', 2600, 300, 0.07, 0.6], ['sine', 170, 55, 0.13, 0.6], ['hiss', 700, 150, 0.16, 0.4, 0.03]], clang: [['triangle', 1450, 1380, 0.22, 0.24], ['triangle', 2210, 2130, 0.16, 0.13], ['hiss', 4000, 900, 0.04, 0.3]],
  hit: [['hiss', 1500, 240, 0.075, 0.42], ['sine', 210, 80, 0.07, 0.34]], tick: [['triangle', 1700, 1500, 0.035, 0.13]], stick: [['hiss', 4200, 1400, 0.03, 0.14], ['triangle', 900, 700, 0.03, 0.06]],
  'kill remnant': [['hiss', 2400, 180, 0.3, 0.5], ['sawtooth', 230, 55, 0.4, 0.2], ['sine', 95, 38, 0.24, 0.5, 0.32]], 'kill overlooker': [['triangle', 1900, 700, 0.5, 0.2], ['hiss', 5200, 1800, 0.18, 0.4], ['sine', 80, 34, 0.3, 0.5, 0.42]], 'kill shearman': [['sawtooth', 130, 38, 0.6, 0.32], ['hiss', 1700, 130, 0.45, 0.5], ['sine', 70, 30, 0.35, 0.6, 0.35]],
  torn: [['hiss', 900, 110, 0.5, 0.7], ['sine', 120, 30, 0.35, 0.7], ['hiss', 2600, 500, 0.24, 0.4, 0.06]],
  'wake remnant': [['sawtooth', 115, 175, 0.28, 0.15], ['sawtooth', 170, 105, 0.3, 0.13, 0.26]], 'wake overlooker': [['triangle', 920, 1240, 0.16, 0.18], ['triangle', 1240, 1240, 0.22, 0.15, 0.16]], 'wake shearman': [['sawtooth', 70, 160, 0.32, 0.26], ['triangle', 2600, 3400, 0.05, 0.16, 0.3], ['triangle', 2600, 3400, 0.05, 0.16, 0.42]],
  'warn remnant': [['triangle', 520, 1040, 0.34, 0.2], ['hiss', 3200, 6200, 0.3, 0.09]], 'warn overlooker': [['sine', 300, 1500, 0.78, 0.2], ['triangle', 303, 1515, 0.78, 0.1]], 'warn shearman': [['triangle', 3100, 2400, 0.05, 0.26], ['triangle', 3500, 2600, 0.06, 0.26, 0.11]],
  throw: [['hiss', 5200, 1500, 0.12, 0.28]], thread: [['triangle', 2700, 320, 0.17, 0.36], ['hiss', 6200, 900, 0.09, 0.34]], leap: [['hiss', 700, 3200, 0.15, 0.36], ['triangle', 3300, 2100, 0.08, 0.2, 0.05]],
  hurt: [['sine', 150, 52, 0.18, 0.75], ['hiss', 1000, 200, 0.12, 0.5]], lost: [['sine', 130, 26, 1.3, 0.8], ['sawtooth', 160, 34, 1.1, 0.2]],
  door: [['hiss', 380, 620, 0.42, 0.42], ['square', 62, 84, 0.4, 0.13], ['sine', 105, 48, 0.12, 0.6, 0.42]], locked: [['square', 175, 160, 0.06, 0.22], ['square', 145, 130, 0.09, 0.22, 0.1]], empty: [['square', 1250, 900, 0.022, 0.18]], swap: [['hiss', 2400, 3800, 0.04, 0.16], ['square', 420, 300, 0.028, 0.1, 0.06]],
  item: [['triangle', 620, 640, 0.07, 0.24], ['triangle', 930, 940, 0.12, 0.22, 0.06]], weapon: [['triangle', 330, 330, 0.1, 0.26], ['triangle', 495, 495, 0.1, 0.26, 0.09], ['triangle', 660, 660, 0.24, 0.26, 0.18]], card: [['triangle', 440, 440, 0.12, 0.26], ['triangle', 660, 660, 0.12, 0.26, 0.12], ['triangle', 880, 880, 0.36, 0.26, 0.24]], secret: [['sine', 520, 780, 0.2, 0.26], ['sine', 780, 1040, 0.34, 0.24, 0.18]], won: [['triangle', 330, 330, 0.2, 0.26], ['triangle', 440, 440, 0.2, 0.26, 0.16], ['triangle', 660, 660, 0.6, 0.26, 0.32]],
};
const _recent = new Map();
function hear(name, at = null) {
  const list = NOISES[name]; if (!list || _muted || _audio?.state !== 'running') return;
  const now = _audio.currentTime; if (now - (_recent.get(name) ?? -1) < 0.028) return; _recent.set(name, now);       // equal sounds at the same moment are only louder
  let loud = 1, side = 0; if (at) { const { me } = playing_(), dx = at.x - me.x, dz = at.z - me.z, d = Math.hypot(dx, dz); loud = 1 / (1 + (d / 7) ** 1.6); side = d < 1 ? 0 : Math.sin(Math.atan2(dz, dx) - me.yaw) * 0.75; if (loud < 0.03) return; }
  const pan = _audio.createStereoPanner(), out = _audio.createGain(); pan.pan.value = side; out.gain.value = loud * 0.75; pan.connect(out).connect(speakers());
  const pitch = 0.95 + Math.random() * 0.1; for (const [kind, from, to, long, volume, wait = 0] of list) voice(pan, kind, from * pitch, to * pitch, long, volume, now + wait);
}
function voice(out, kind, from, to, long, volume, t) {
  const gain = _audio.createGain(); gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0008, t + long); gain.connect(out);
  if (kind === 'hiss') { if (!_hiss) noise(0.01, 0.0001); const s = _audio.createBufferSource(), f = _audio.createBiquadFilter(); s.buffer = _hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); s.connect(f).connect(gain); s.start(t, Math.random()); s.stop(t + long); return; }
  const o = _audio.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); o.connect(gain); o.start(t); o.stop(t + long);
}
// The rhythm is the loom's: seven beats, shuttle and beater. Bass and drums come in as danger grows, at a bar's start.
// Eight bars make a phrase, and the phrases go A A B A. A quiet hum lies under everything, so the mill is never silent.
const LOOM = { bus: null, next: 0, beat: 0, layer: 0 }, LOOMBEAT = 0.155;
const PARTS = [
  { shuttle: 'x..x..x.x..x..', beater: '...x.....x...x', bass: '0..0.3.0..5.3.', kick: 'x..x...x..x...', snare: '....x......x..', lead: '7...a..7..c.a.', comb: '.x.x.x..x.x.x.', roots: [1, 1, 1, 1.189, 1, 1, 0.891, 0.944] },
  { shuttle: 'x..x..x.x..x..', beater: '...x.....x...x', bass: '0.0..7.0.0.a.7', kick: 'x.x..x.x.x..x.', snare: '...x......x...', lead: 'c..a..7.a..5.3', comb: 'x.xx.x.x.xx.x.', roots: [1.335, 1.335, 1.189, 1.189, 1.335, 1.335, 1.498, 0.944] },
], FORM = [0, 0, 1, 0], ROLL = '.......x.xxxxx';
function loomMusic(danger, on) {
  if (!_audio || _audio.state !== 'running') return;
  if (!LOOM.bus) { const bus = LOOM.bus = _audio.createGain(), grit = LOOM.grit = _audio.createWaveShaper(), curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.6); grit.curve = curve; bus.gain.value = 0; const low = _audio.createBiquadFilter(), soft = _audio.createGain(); low.type = 'lowpass'; low.frequency.value = 900; soft.gain.value = 0.32; grit.connect(low).connect(soft).connect(bus); bus.connect(speakers()); }
  const loud = _muted || !on || comfort.music === false ? 0 : 0.5; if (loud !== LOOM.loud) { LOOM.loud = loud; LOOM.bus.gain.setTargetAtTime(loud, _audio.currentTime, 0.3); } if (!loud) { LOOM.next = 0; return; }
  const now = _audio.currentTime; if (LOOM.next < now) LOOM.next = now + 0.05;
  while (LOOM.next < now + 0.18) {
    const t = LOOM.next, b = LOOM.beat % 14, count = Math.floor(LOOM.beat / 14), bar = count % 8, P = PARTS[FORM[Math.floor(count / 8) % 4]]; if (b === 0) LOOM.layer = Math.max(danger, LOOM.layer - 1); const root = 41.2 * P.roots[bar], note = ch => root * 2 ** (parseInt(ch, 13) / 12), v = (kind, f0, f1, len, vol) => voice(LOOM.bus, kind, f0, f1, len, vol, t);
    if (b === 0 && bar % 2 === 0) for (const [kind, k, vol] of [['triangle', 2, 0.1], ['triangle', 3.01, 0.07], ['sine', 4.76, 0.045]]) hum(kind, 41.2 * P.roots[bar] * k, LOOMBEAT * 30, vol, t);
    if (P.shuttle[b] === 'x') v('hiss', 2600, 1300, 0.045, 0.13); if (P.beater[b] === 'x') { v('hiss', 520, 240, 0.09, 0.26); v('triangle', 150, 95, 0.07, 0.13); }
    if (LOOM.layer > 0 && P.bass[b] !== '.') { const f = note(P.bass[b]); voice(LOOM.grit, 'sawtooth', f, f, 0.2, 0.6, t); v('sine', f, f, 0.22, 0.32); }
    if (LOOM.layer > 1) { if (P.kick[b] === 'x') v('sine', 130, 40, 0.16, 0.6); if (P.snare[b] === 'x') { v('hiss', 1900, 700, 0.12, 0.42); v('triangle', 210, 140, 0.08, 0.2); } }
    if (LOOM.layer > 1 && bar === 7 && ROLL[b] === 'x') v('hiss', 2300, 900, 0.07, 0.16 + b * 0.015);
    if (LOOM.layer > 2 && P.comb[b] === 'x') v('hiss', 7200, 5200, 0.03, 0.12);
    if (LOOM.layer > 2 && bar % 4 > 1 && P.lead[b] !== '.') { const f = note(P.lead[b]) * 4; voice(LOOM.grit, 'square', f, f, 0.24, 0.24, t); }
    LOOM.next += LOOMBEAT; LOOM.beat++;
  }
}
function hum(kind, f, long, volume, t) { const o = _audio.createOscillator(), g = _audio.createGain(); o.type = kind; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(volume, t + long * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + long); o.connect(g).connect(LOOM.bus); o.start(t); o.stop(t + long); }

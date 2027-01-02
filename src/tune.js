// ---- Sound: every noise from parts, and the mill's own rhythm ------------------------------------------------------
// Each noise is a list of parts, heard from where it happens: [kind, from Hz, to Hz, seconds, loudness, delay].
// A kind that is a vowel (ah, eh, oh, uh, ee) is a voice: a buzz through the two strongest tones of that vowel.
const NOISES = {
  'shot tack-gun': [
    ['hiss', 5200, 900, 0.035, 0.5],
    ['square', 210, 60, 0.07, 0.3],
    ['hiss', 1400, 300, 0.11, 0.32],
    ['triangle', 2400, 1500, 0.03, 0.16, 0.05],
  ],
  'shot rag-gun': [
    ['hiss', 3200, 200, 0.09, 0.9],
    ['sine', 130, 32, 0.32, 0.9],
    ['hiss', 700, 90, 0.42, 0.55, 0.01],
    ['square', 340, 180, 0.03, 0.1, 0.42],
    ['square', 250, 420, 0.03, 0.1, 0.56],
  ],
  'shot hook': [['hiss', 900, 2600, 0.1, 0.22]],
  strike: [
    ['hiss', 2600, 300, 0.07, 0.6],
    ['sine', 170, 55, 0.13, 0.6],
    ['hiss', 700, 150, 0.16, 0.4, 0.03],
  ],
  clang: [
    ['triangle', 1450, 1380, 0.22, 0.24],
    ['triangle', 2210, 2130, 0.16, 0.13],
    ['hiss', 4000, 900, 0.04, 0.3],
  ],
  hit: [
    ['hiss', 1500, 240, 0.075, 0.42],
    ['sine', 210, 80, 0.07, 0.34],
  ],
  // What each of them sounds like when it is hurt. Cloth rips, wood knocks, wire rings, and some have a voice left.
  'ouch remnant': [
    ['uh', 190, 130, 0.2, 0.5],
    ['hiss', 2800, 900, 0.09, 0.3],
  ],
  'ouch overlooker': [
    ['ee', 420, 610, 0.16, 0.36],
    ['triangle', 1500, 1100, 0.1, 0.14, 0.02],
  ],
  'ouch shearman': [
    ['oh', 105, 78, 0.26, 0.7],
    ['triangle', 2900, 2300, 0.06, 0.16, 0.03],
  ],
  'ouch lint': [['hiss', 3400, 5200, 0.06, 0.24]],
  'ouch dummy': [
    ['square', 620, 300, 0.05, 0.24],
    ['triangle', 1250, 1120, 0.13, 0.2],
  ],
  'ouch bolt': [
    ['sine', 120, 62, 0.16, 0.6],
    ['hiss', 620, 210, 0.16, 0.44],
  ],
  'ouch carder': [
    ['triangle', 2350, 2210, 0.3, 0.2],
    ['triangle', 3140, 3010, 0.22, 0.13, 0.01],
    ['eh', 150, 112, 0.2, 0.4, 0.02],
  ],
  'ouch foreman': [
    ['oh', 74, 55, 0.42, 0.85],
    ['sawtooth', 52, 44, 0.3, 0.2],
  ],
  // Walking. Short and soft: many of them are heard at once.
  'step remnant': [
    ['hiss', 900, 320, 0.09, 0.26],
    ['sine', 105, 66, 0.05, 0.3],
  ],
  'step overlooker': [
    ['square', 480, 360, 0.02, 0.14],
    ['sine', 150, 90, 0.05, 0.26],
  ],
  'step shearman': [
    ['sine', 92, 46, 0.08, 0.6],
    ['hiss', 1300, 420, 0.05, 0.26],
    ['triangle', 2700, 2500, 0.03, 0.05, 0.03],
  ],
  'step lint': [['hiss', 3900, 2700, 0.05, 0.13]],
  'step dummy': [
    ['square', 760, 540, 0.024, 0.18],
    ['square', 560, 420, 0.02, 0.1, 0.07],
  ],
  'step bolt': [
    ['sine', 66, 50, 0.2, 0.42],
    ['hiss', 360, 260, 0.18, 0.2],
  ],
  'step carder': [
    ['sine', 84, 48, 0.09, 0.5],
    ['triangle', 2050, 1900, 0.05, 0.07, 0.03],
  ],
  'step foreman': [
    ['sine', 64, 30, 0.22, 0.7],
    ['hiss', 420, 120, 0.16, 0.35],
    ['triangle', 640, 520, 0.08, 0.1, 0.05],
  ],
  // A blow to the head, or right in the chest: heard over everything else, so you know you aimed well.
  head: [
    ['square', 1900, 420, 0.035, 0.3],
    ['triangle', 2600, 2540, 0.16, 0.2],
    ['hiss', 3000, 700, 0.07, 0.4],
  ],
  heart: [
    ['sine', 190, 62, 0.13, 0.7],
    ['triangle', 1300, 1260, 0.1, 0.14],
  ],
  // Hester. Low, short and angry: she is forty-nine and has worked among looms all her life.
  'step 0': [
    ['hiss', 1050, 380, 0.05, 0.13],
    ['sine', 118, 70, 0.045, 0.2],
  ],
  'step 1': [
    ['hiss', 1250, 430, 0.05, 0.12],
    ['sine', 132, 78, 0.045, 0.18],
  ],
  'hurt 0': [
    ['uh', 236, 168, 0.17, 0.6],
    ['hiss', 1900, 1100, 0.08, 0.08],
  ],
  'hurt 1': [
    ['ah', 262, 186, 0.2, 0.55],
    ['hiss', 2100, 1000, 0.1, 0.08],
  ],
  'hurt 2': [
    ['eh', 220, 176, 0.14, 0.6],
    ['hiss', 1700, 1000, 0.07, 0.08],
  ],
  'hurt badly': [
    ['ah', 300, 190, 0.42, 0.8],
    ['hiss', 2400, 900, 0.3, 0.12, 0.04],
  ],
  'hurt dye': [
    ['eh', 330, 250, 0.2, 0.45],
    ['hiss', 5200, 3800, 0.2, 0.16],
  ],
  tick: [['triangle', 1700, 1500, 0.035, 0.13]],
  stick: [
    ['hiss', 4200, 1400, 0.03, 0.14],
    ['triangle', 900, 700, 0.03, 0.06],
  ],
  'kill remnant': [
    ['uh', 180, 62, 0.5, 0.6],
    ['hiss', 2400, 180, 0.3, 0.5],
    ['sawtooth', 230, 55, 0.4, 0.2],
    ['sine', 95, 38, 0.24, 0.5, 0.32],
  ],
  'kill overlooker': [
    ['ee', 640, 170, 0.6, 0.42],
    ['triangle', 1900, 700, 0.5, 0.2],
    ['hiss', 5200, 1800, 0.18, 0.4],
    ['sine', 80, 34, 0.3, 0.5, 0.42],
  ],
  'kill shearman': [
    ['oh', 125, 44, 0.75, 0.9],
    ['sawtooth', 130, 38, 0.6, 0.32],
    ['hiss', 1700, 130, 0.45, 0.5],
    ['sine', 70, 30, 0.35, 0.6, 0.35],
  ],
  torn: [
    ['hiss', 900, 110, 0.5, 0.7],
    ['sine', 120, 30, 0.35, 0.7],
    ['hiss', 2600, 500, 0.24, 0.4, 0.06],
  ],
  'wake remnant': [
    ['sawtooth', 115, 175, 0.28, 0.15],
    ['sawtooth', 170, 105, 0.3, 0.13, 0.26],
  ],
  'wake overlooker': [
    ['triangle', 920, 1240, 0.16, 0.18],
    ['triangle', 1240, 1240, 0.22, 0.15, 0.16],
  ],
  'wake shearman': [
    ['sawtooth', 70, 160, 0.32, 0.26],
    ['triangle', 2600, 3400, 0.05, 0.16, 0.3],
    ['triangle', 2600, 3400, 0.05, 0.16, 0.42],
  ],
  'warn remnant': [
    ['triangle', 520, 1040, 0.34, 0.2],
    ['hiss', 3200, 6200, 0.3, 0.09],
  ],
  'warn overlooker': [
    ['sine', 300, 1500, 0.78, 0.2],
    ['triangle', 303, 1515, 0.78, 0.1],
  ],
  'warn shearman': [
    ['triangle', 3100, 2400, 0.05, 0.26],
    ['triangle', 3500, 2600, 0.06, 0.26, 0.11],
  ],
  throw: [['hiss', 5200, 1500, 0.12, 0.28]],
  thread: [
    ['triangle', 2700, 320, 0.17, 0.36],
    ['hiss', 6200, 900, 0.09, 0.34],
  ],
  leap: [
    ['hiss', 700, 3200, 0.15, 0.36],
    ['triangle', 3300, 2100, 0.08, 0.2, 0.05],
  ],
  'shot bobbin-gun': [
    ['hiss', 4200, 1200, 0.03, 0.4],
    ['square', 320, 120, 0.045, 0.22],
    ['triangle', 1500, 900, 0.03, 0.12, 0.02],
  ],
  'shot shuttle': [
    ['hiss', 600, 3400, 0.16, 0.4],
    ['triangle', 240, 720, 0.14, 0.32],
    ['square', 190, 90, 0.05, 0.3, 0.16],
  ],
  'shot steam-lance': [
    ['hiss', 5200, 3800, 0.13, 0.34],
    ['hiss', 900, 700, 0.12, 0.2],
  ],
  'wake lint': [
    ['hiss', 2600, 4200, 0.16, 0.16],
    ['triangle', 1500, 2300, 0.1, 0.1, 0.05],
  ],
  'warn lint': [['triangle', 1900, 3100, 0.24, 0.14]],
  'kill lint': [
    ['hiss', 900, 3600, 0.1, 0.3],
    ['triangle', 2600, 900, 0.12, 0.12],
  ],
  flare: [
    ['hiss', 420, 2400, 0.34, 0.75],
    ['sine', 160, 48, 0.3, 0.7],
    ['hiss', 3800, 700, 0.3, 0.4, 0.08],
  ],
  'wake dummy': [
    ['square', 1100, 700, 0.03, 0.2],
    ['square', 900, 560, 0.03, 0.2, 0.09],
    ['square', 1250, 800, 0.03, 0.22, 0.18],
  ],
  'warn dummy': [
    ['triangle', 1800, 2900, 0.32, 0.24],
    ['square', 700, 500, 0.03, 0.16],
  ],
  'kill dummy': [
    ['hiss', 1500, 200, 0.3, 0.5],
    ['square', 420, 90, 0.22, 0.26],
    ['triangle', 2600, 1200, 0.14, 0.2, 0.12],
  ],
  'wake bolt': [
    ['sine', 55, 90, 0.5, 0.6],
    ['hiss', 300, 700, 0.4, 0.3],
  ],
  'warn bolt': [
    ['sine', 48, 150, 0.72, 0.7],
    ['hiss', 240, 1500, 0.72, 0.4],
    ['sawtooth', 60, 190, 0.7, 0.16],
  ],
  'kill bolt': [
    ['hiss', 1100, 90, 0.7, 0.6],
    ['sine', 90, 28, 0.55, 0.8],
  ],
  roll: [
    ['hiss', 420, 260, 1.1, 0.6],
    ['sine', 74, 52, 1.1, 0.6],
  ],
  'wake carder': [
    ['hiss', 5200, 6800, 0.4, 0.2],
    ['sawtooth', 90, 130, 0.4, 0.2],
  ],
  'warn carder': [
    ['hiss', 2400, 7200, 0.58, 0.24],
    ['triangle', 700, 1500, 0.58, 0.2],
  ],
  'kill carder': [
    ['eh', 165, 58, 0.7, 0.6],
    ['triangle', 2900, 900, 0.5, 0.24],
    ['triangle', 2100, 600, 0.6, 0.2, 0.08],
    ['hiss', 1200, 120, 0.5, 0.5],
    ['sine', 75, 30, 0.4, 0.6, 0.3],
  ],
  'wake foreman': [
    ['sawtooth', 48, 82, 1.1, 0.42],
    ['triangle', 520, 260, 0.9, 0.2],
    ['sine', 40, 30, 1.2, 0.7],
  ],
  'warn foreman': [
    ['sine', 180, 980, 0.78, 0.28],
    ['sawtooth', 90, 180, 0.78, 0.18],
  ],
  'kill foreman': [
    ['oh', 96, 30, 2, 0.5],
    ['ah', 145, 40, 1.5, 0.3, 0.25],
    ['sawtooth', 120, 22, 1.8, 0.24],
    ['hiss', 2600, 90, 1.6, 0.4],
    ['sine', 82, 24, 1.8, 0.5],
    ['triangle', 1400, 160, 1.3, 0.24, 0.3],
  ],
  drain: [
    ['hiss', 900, 160, 1.5, 0.6],
    ['sine', 210, 60, 1.3, 0.4],
  ],
  hurt: [
    ['sine', 150, 52, 0.18, 0.75],
    ['hiss', 1000, 200, 0.12, 0.5],
  ],
  lost: [
    ['ah', 290, 120, 0.7, 0.6],
    ['uh', 150, 80, 0.8, 0.35, 0.62],
    ['sine', 78, 34, 0.24, 0.9, 1.15],
    ['hiss', 700, 140, 0.3, 0.45, 1.15],
    ['sine', 130, 26, 1.3, 0.45],
    ['sawtooth', 160, 34, 1.1, 0.1],
  ],
  door: [
    ['hiss', 380, 620, 0.42, 0.42],
    ['square', 62, 84, 0.4, 0.13],
    ['sine', 105, 48, 0.12, 0.6, 0.42],
  ],
  locked: [
    ['square', 175, 160, 0.06, 0.22],
    ['square', 145, 130, 0.09, 0.22, 0.1],
  ],
  empty: [['square', 1250, 900, 0.022, 0.18]],
  swap: [
    ['hiss', 2400, 3800, 0.04, 0.16],
    ['square', 420, 300, 0.028, 0.1, 0.06],
  ],
  // What is picked up: small iron, cloth, a padded coat with its buckle, a bottle, a valve.
  'take metal': [
    ['triangle', 2900, 2500, 0.05, 0.2],
    ['triangle', 3400, 3000, 0.04, 0.18, 0.05],
    ['triangle', 2650, 2400, 0.07, 0.2, 0.1],
    ['hiss', 5200, 3600, 0.1, 0.16],
  ],
  'take rags': [
    ['hiss', 1500, 520, 0.12, 0.4],
    ['hiss', 2600, 900, 0.11, 0.3, 0.1],
  ],
  'take padding': [
    ['hiss', 620, 240, 0.16, 0.5],
    ['sine', 150, 84, 0.1, 0.4, 0.02],
    ['triangle', 1450, 1400, 0.07, 0.2, 0.17],
  ],
  'take bottle': [
    ['triangle', 1180, 1190, 0.14, 0.22],
    ['sine', 420, 760, 0.07, 0.28, 0.13],
    ['sine', 480, 860, 0.07, 0.26, 0.22],
  ],
  'take steam': [
    ['triangle', 760, 740, 0.06, 0.24],
    ['hiss', 4800, 2600, 0.24, 0.34, 0.04],
  ],
  // What is under Hester's boots, on top of her step.
  'on boards': [['sine', 165, 95, 0.07, 0.17]],
  'on flags': [['hiss', 2100, 900, 0.03, 0.08]],
  'on cobbles': [
    ['hiss', 1500, 600, 0.035, 0.1],
    ['triangle', 620, 520, 0.025, 0.06],
  ],
  'on iron': [
    ['triangle', 540, 520, 0.12, 0.07],
    ['triangle', 1270, 1240, 0.08, 0.04],
  ],
  'on wet': [['hiss', 900, 2200, 0.13, 0.17]],
  // Her heart, when little health is left.
  beat: [
    ['sine', 62, 40, 0.13, 0.5],
    ['sine', 54, 36, 0.15, 0.38, 0.19],
  ],
  // A gate that opens somewhere else: the floor says it more than the ears.
  'far gate': [
    ['sine', 70, 44, 0.7, 0.5],
    ['hiss', 300, 180, 0.8, 0.4],
    ['triangle', 330, 310, 0.12, 0.14, 0.75],
    ['sine', 58, 34, 0.25, 0.6, 0.78],
  ],
  // The room itself, from where it stands.
  'near dye': [
    ['sine', 170, 330, 0.07, 0.24],
    ['sine', 230, 420, 0.05, 0.16, 0.09],
    ['hiss', 700, 400, 0.14, 0.08],
  ],
  'near fire': [
    ['hiss', 420, 240, 0.55, 0.22],
    ['hiss', 2400, 1600, 0.02, 0.14, 0.16],
  ],
  'near steam': [['hiss', 3800, 2400, 0.5, 0.13]],
  'near loom': [
    ['hiss', 1500, 700, 0.04, 0.16],
    ['triangle', 210, 140, 0.06, 0.17],
    ['triangle', 170, 120, 0.06, 0.13, 0.31],
  ],
  weapon: [
    ['triangle', 330, 330, 0.1, 0.26],
    ['triangle', 495, 495, 0.1, 0.26, 0.09],
    ['triangle', 660, 660, 0.24, 0.26, 0.18],
  ],
  card: [
    ['triangle', 440, 440, 0.12, 0.26],
    ['triangle', 660, 660, 0.12, 0.26, 0.12],
    ['triangle', 880, 880, 0.36, 0.26, 0.24],
  ],
  secret: [
    ['sine', 520, 780, 0.2, 0.26],
    ['sine', 780, 1040, 0.34, 0.24, 0.18],
  ],
  won: [
    ['triangle', 330, 330, 0.2, 0.26],
    ['triangle', 440, 440, 0.2, 0.26, 0.16],
    ['triangle', 660, 660, 0.6, 0.26, 0.32],
  ],
};

const _recent = new Map();
// at: where it is, or null for right here. soft: how much of its loudness is left. wait: seconds from now.
function hear(name, at = null, soft = 1, wait = 0) {
  const list = NOISES[name];
  if (!list || _muted || _audio?.state !== 'running') return;
  const now = _audio.currentTime + wait;
  if (now - (_recent.get(name) ?? -1) < 0.028) return;
  _recent.set(name, now); // equal sounds at the same moment are only louder
  let loud = soft;
  let side = 0;
  if (at) {
    const { me } = playing_();
    const dx = at.x - me.x;
    const dz = at.z - me.z;
    const d = Math.hypot(dx, dz);
    loud = soft / (1 + (d / 7) ** 1.6);
    side = d < 1 ? 0 : Math.sin(Math.atan2(dz, dx) - me.yaw) * 0.75;
    if (loud < 0.03) return;
  }
  const pan = _audio.createStereoPanner();
  const out = _audio.createGain();
  pan.pan.value = side;
  out.gain.value = loud * 0.75;
  pan.connect(out).connect(speakers(kindOf(name)));
  const pitch = 0.95 + Math.random() * 0.1;
  for (const [kind, from, to, long, volume, later = 0] of list) voice(pan, kind, from * pitch, to * pitch, long, volume, now + later);
}

// The two strongest tones of each vowel, in Hz, and how loud the second one is.
const VOWELS = { ah: [800, 1250, 0.6], eh: [560, 1800, 0.45], oh: [460, 820, 0.6], uh: [600, 1050, 0.5], ee: [340, 2300, 0.4] };
function cry(out, [first, second, share], from, to, long, volume, start) {
  const o = _audio.createOscillator();
  const shake = _audio.createOscillator();
  const depth = _audio.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(from * 0.86, start);
  o.frequency.linearRampToValueAtTime(from, start + long * 0.14);
  o.frequency.exponentialRampToValueAtTime(to, start + long);
  shake.frequency.value = 31; // rough, not sung
  depth.gain.value = from * 0.05;
  shake.connect(depth).connect(o.frequency);
  for (const [hz, loud] of [
    [first, 1],
    [second, share],
  ]) {
    const f = _audio.createBiquadFilter();
    const g = _audio.createGain();
    f.type = 'bandpass';
    f.Q.value = 5;
    f.frequency.setValueAtTime(hz, start);
    f.frequency.linearRampToValueAtTime(hz * 0.82, start + long);
    g.gain.setValueAtTime(0.0008, start);
    g.gain.linearRampToValueAtTime(volume * loud * 2.7, start + Math.min(0.03, long * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, start + long);
    o.connect(f).connect(g).connect(out);
  }
  for (const one of [o, shake]) {
    one.start(start);
    one.stop(start + long);
  }
}

function voice(out, kind, from, to, long, volume, start) {
  if (VOWELS[kind]) {
    cry(out, VOWELS[kind], from, to, long, volume, start);
    return;
  }
  const gain = _audio.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0008, start + long);
  gain.connect(out);
  if (kind === 'hiss') {
    if (!_hiss) noise(0.01, 0.0001);
    const s = _audio.createBufferSource();
    const f = _audio.createBiquadFilter();
    s.buffer = _hiss;
    s.loop = true;
    f.type = 'bandpass';
    f.Q.value = 0.7;
    f.frequency.setValueAtTime(from, start);
    f.frequency.exponentialRampToValueAtTime(to, start + long);
    s.connect(f).connect(gain);
    s.start(start, Math.random());
    s.stop(start + long);
    return;
  }
  const o = _audio.createOscillator();
  o.type = kind;
  o.frequency.setValueAtTime(from, start);
  o.frequency.exponentialRampToValueAtTime(to, start + long);
  o.connect(gain);
  o.start(start);
  o.stop(start + long);
}

// The rhythm is the loom's: seven beats, shuttle and beater. Bass and drums come in as danger grows, at a bar's start.
// Eight bars make a phrase, and the phrases go A A B A. A quiet hum lies under everything, so the mill is never silent.
const LOOM = { bus: null, next: 0, beat: 0, layer: 0 };
const LOOMBEAT = 0.155;
const PARTS = [
  {
    shuttle: 'x..x..x.x..x..',
    beater: '...x.....x...x',
    bass: '0..0.3.0..5.3.',
    kick: 'x..x...x..x...',
    snare: '....x......x..',
    lead: '7...a..7..c.a.',
    comb: '.x.x.x..x.x.x.',
    roots: [1, 1, 1, 1.189, 1, 1, 0.891, 0.944],
  },
  {
    shuttle: 'x..x..x.x..x..',
    beater: '...x.....x...x',
    bass: '0.0..7.0.0.a.7',
    kick: 'x.x..x.x.x..x.',
    snare: '...x......x...',
    lead: 'c..a..7.a..5.3',
    comb: 'x.xx.x.x.xx.x.',
    roots: [1.335, 1.335, 1.189, 1.189, 1.335, 1.335, 1.498, 0.944],
  },
];
const FORM = [0, 0, 1, 0];
const ROLL = '.......x.xxxxx';
function loomMusic(danger, on) {
  if (!_audio || _audio.state !== 'running') return;
  if (!LOOM.bus) {
    const bus = (LOOM.bus = _audio.createGain());
    const grit = (LOOM.grit = _audio.createWaveShaper());
    const curve = new Float32Array(257);
    for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.6);
    grit.curve = curve;
    bus.gain.value = 0;
    const low = _audio.createBiquadFilter();
    const soft = _audio.createGain();
    low.type = 'lowpass';
    low.frequency.value = 900;
    soft.gain.value = 0.32;
    grit.connect(low).connect(soft).connect(bus);
    bus.connect(speakers('music'));
  }
  const loud = _muted || !on ? 0 : 0.5;
  if (loud !== LOOM.loud) {
    LOOM.loud = loud;
    LOOM.bus.gain.setTargetAtTime(loud, _audio.currentTime, 0.3);
  }
  if (!loud) {
    LOOM.next = 0;
    return;
  }
  const now = _audio.currentTime;
  if (LOOM.next < now) LOOM.next = now + 0.05;
  while (LOOM.next < now + 0.18) {
    const start = LOOM.next;
    const beat = LOOM.beat % 14;
    const count = Math.floor(LOOM.beat / 14);
    const bar = count % 8;
    const part = PARTS[FORM[Math.floor(count / 8) % 4]];
    if (beat === 0) LOOM.layer = Math.max(danger, LOOM.layer - 1);
    const root = 41.2 * part.roots[bar];
    const note = ch => root * 2 ** (parseInt(ch, 13) / 12);
    const play = (kind, f0, f1, len, vol) => voice(LOOM.bus, kind, f0, f1, len, vol, start);
    if (beat === 0 && bar % 2 === 0)
      for (const [kind, k, vol] of [
        ['triangle', 2, 0.1],
        ['triangle', 3.01, 0.07],
        ['sine', 4.76, 0.045],
      ])
        hum(kind, 41.2 * part.roots[bar] * k, LOOMBEAT * 48, vol, start);
    if (part.shuttle[beat] === 'x') play('hiss', 2600, 1300, 0.045, 0.13);
    if (part.beater[beat] === 'x') {
      play('hiss', 520, 240, 0.09, 0.26);
      play('triangle', 150, 95, 0.07, 0.13);
    }
    if (LOOM.layer > 0 && part.bass[beat] !== '.') {
      const f = note(part.bass[beat]);
      voice(LOOM.grit, 'sawtooth', f, f, 0.2, 0.6, start);
      play('sine', f, f, 0.22, 0.32);
    }
    if (LOOM.layer > 1) {
      if (part.kick[beat] === 'x') play('sine', 130, 40, 0.16, 0.6);
      if (part.snare[beat] === 'x') {
        play('hiss', 1900, 700, 0.12, 0.42);
        play('triangle', 210, 140, 0.08, 0.2);
      }
    }
    if (LOOM.layer > 1 && bar === 7 && ROLL[beat] === 'x') play('hiss', 2300, 900, 0.07, 0.16 + beat * 0.015);
    if (LOOM.layer > 2 && part.comb[beat] === 'x') play('hiss', 7200, 5200, 0.03, 0.12);
    if (LOOM.layer > 2 && bar % 4 > 1 && part.lead[beat] !== '.') {
      const f = note(part.lead[beat]) * 4;
      voice(LOOM.grit, 'square', f, f, 0.24, 0.4, start);
    }
    LOOM.next += LOOMBEAT;
    LOOM.beat++;
  }
}

function hum(kind, f, long, volume, t) {
  const o = _audio.createOscillator();
  const g = _audio.createGain();
  o.type = kind;
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(volume, t + long * 0.35);
  g.gain.linearRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(LOOM.bus);
  o.start(t);
  o.stop(t + long);
}

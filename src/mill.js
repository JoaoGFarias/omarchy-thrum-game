// ---- The mill: what its rooms sound like when nobody is near ----------------------------------------------------------
// Hester is deaf, and has the mill through the floor. So its sound is low, more felt than heard.
const SOUND_KINDS = { effects: 5, surroundings: 5, voices: 5, music: comfort.music === false ? 0 : 5 }; // versions before 1.2 had a switch for the music
const SOUND_SAMPLES = { effects: () => hear('strike'), voices: () => hear('hurt 1') };

// Engines under the floor: the hum every shift has, higher or lower.
const engines = (hz, volume) => ({
  kind: 'hum',
  tones: [
    [hz, 1],
    [hz * 2, 0.5],
    [hz * 3.01, 0.15],
  ],
  volume,
  sway: [3, 0.35],
});

const MILLS = {
  // the yard: wind over the walls, and the looms inside that never stop
  'core/clocking-on': [
    { kind: 'hiss', low: 480, high: 110, volume: 0.014, sway: [3, 0.85] },
    { kind: 'drops', times: 100, tone: [88, 104], decay: 26, volume: 0.022 },
    engines(41, 0.004),
  ],
  // lint in the air, that crackles where it burns
  'core/carding-room': [
    { kind: 'hiss', low: 1500, high: 500, volume: 0.006, sway: [5, 0.5] },
    { kind: 'drops', times: 70, tone: [1900, 4200], decay: 260, volume: 0.018 },
    engines(55, 0.006),
  ],
  // three hundred looms
  'core/weaving-shed': [
    { kind: 'drops', times: 206, tone: [118, 150], decay: 34, volume: 0.02 },
    { kind: 'drops', times: 103, tone: [320, 420], decay: 70, volume: 0.008 },
    engines(49, 0.007),
  ],
  // vats that boil, and water that runs off
  'core/dye-house': [
    { kind: 'drops', times: 120, tone: [130, 330], decay: 24, volume: 0.016 },
    { kind: 'hiss', low: 2200, high: 800, volume: 0.004, sway: [4, 0.6] },
    engines(44, 0.004),
  ],
  // the furnace: a roar far below, and coal that settles
  'core/boilers': [
    { kind: 'hiss', low: 210, high: 50, volume: 0.03, sway: [4, 0.4] },
    { kind: 'drops', times: 18, tone: [180, 520], decay: 45, volume: 0.014 },
    engines(36, 0.008),
  ],
};

const warmMill = createWarming(
  (name, layers) => !_muted && _audio?.state === 'running' && !document.hidden && (ambience(name, layers, 1e-6), true),
);

// Seconds until each is heard again. Looms keep the beat of the music.
const AGAIN = { dye: () => 0.35 + Math.random() * 0.5, fire: () => 0.5 + Math.random() * 0.4, loom: () => LOOMBEAT * 7 };
const due = { dye: 0, fire: 0, loom: 0, beat: 0 };
const around_ = { level: null, murmurs: [] };
function hearMill(dt) {
  if (_audio?.state !== 'running') return;
  const layers = MILLS[level.id];
  // One shift at a time: the next one is made while its rooms are.
  if (warmMill({ [level.id]: layers }))
    ambience(level.id, layers, ['playing', 'title'].includes(state) && (level.id === 'core/boilers' ? ended.fire : 1));
  if (state !== 'playing' || !dt) return;
  if (around_.level !== level) Object.assign(around_, { level, murmurs: murmursOf(level) });
  const { me } = round;
  for (const sort of ['dye', 'fire', 'loom']) {
    due[sort] -= dt;
    if (due[sort] > 0) continue;
    due[sort] = AGAIN[sort]();
    const at = murmurNear(level, around_.murmurs, sort, me, round.drained);
    if (!at) continue;
    const soft = sort === 'fire' ? ended.fire : 1;
    hear(`near ${sort}`, at, soft);
    if (sort === 'fire' && Math.random() < 0.16) hear('near steam', at, soft);
  }
  const every = beatEvery(me.hp);
  due.beat = every ? due.beat - dt : 0;
  if (every && due.beat <= 0) {
    hear('beat');
    due.beat = every;
  }
}

// A door beside you, or a gate that opens somewhere else: several at once are heard one after the other.
let gatesUntil = 0;
function hearDoor(event) {
  const soft = farGate(Math.hypot(event.x - round.me.x, event.z - round.me.z));
  if (!soft || _audio?.state !== 'running') {
    hear('door', event);
    return;
  }
  const now = _audio.currentTime;
  const wait = Math.max(0, Math.min(3, gatesUntil - now));
  gatesUntil = now + wait + 0.45;
  hear('far gate', event, soft, wait);
}

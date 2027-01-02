// Every sound of this game, for the page that page.mjs makes. Runs inside the game's page: see render.js.
// @include testlib/bot.js
const forgetSounds = () => {
  LOOM.bus = null;
  LOOM.loud = undefined;
  LOOM.next = 0;
  _recent.clear();
};

const inTurn = (names, gap) => () => names.forEach((name, n) => hear(name, null, 1, n * gap));
const WHO = ['remnant', 'overlooker', 'shearman', 'lint', 'dummy', 'bolt', 'carder', 'foreman'];
const beside = () => ({ x: round.me.x + 2, z: round.me.z });
const oldItem = () => {
  const out = _audio.createGain();
  out.gain.value = 0.75;
  out.connect(speakers('effects'));
  voice(out, 'triangle', 620, 640, 0.07, 0.24, _audio.currentTime);
  voice(out, 'triangle', 930, 940, 0.12, 0.22, _audio.currentTime + 0.06);
};

const SOUND_LIST = [
  { name: 'Before: anything picked up', says: 'Version 1.1.0', play: oldItem },
  ...[
    ['metal', 'Tacks, bobbins, shuttles'],
    ['rags', 'Rags'],
    ['padding', 'Padding'],
    ['bottle', 'Liniment'],
    ['steam', 'Steam'],
  ].map(([made, says]) => ({ name: `Picked up: ${made}`, says, play: () => hear(`take ${made}`) })),
  ...['boards', 'flags', 'cobbles', 'iron', 'wet'].map(ground => ({
    name: `Hester walks: ${ground}`,
    says: 'Four steps',
    play: () =>
      [0, 1, 0, 1].forEach((foot, n) => {
        hear(`step ${foot}`, null, 1, n * 0.3);
        hear(`on ${ground}`, null, 1, n * 0.3);
      }),
  })),
  { name: 'Her heart', says: 'Little health left', play: () => [0, 1, 2].forEach(n => hear('beat', null, 1, n * 0.85)), seconds: 3 },
  {
    name: 'A gate opens somewhere else',
    says: 'From the right',
    play: () => hear('far gate', { x: round.me.x - Math.sin(round.me.yaw) * 30, z: round.me.z + Math.cos(round.me.yaw) * 30 }, farGate(30)),
  },
  { name: 'Dye boils', says: 'Two metres away', play: () => [0, 0.5, 1].forEach(wait => hear('near dye', beside(), 1, wait)) },
  { name: 'A fire, two metres away', play: () => [0, 0.7, 1.4].forEach(wait => hear('near fire', beside(), 1, wait)) },
  { name: 'Steam, two metres away', play: () => hear('near steam', beside()) },
  { name: 'A loom, two metres away', play: () => [0, 1].forEach(n => hear('near loom', beside(), 1, n * LOOMBEAT * 7)) },
  ...SHIFTS.map(one => ({
    name: `Surroundings: ${one.name.en}`,
    each: () => ambience(one.id, MILLS[one.id]),
    seconds: 12,
  })),
  ...WHO.flatMap(kind => [
    { name: `${kind}: wakes`, play: () => hear(`wake ${kind}`) },
    { name: `${kind}: warns`, play: () => hear(`warn ${kind}`) },
    { name: `${kind}: walks`, play: () => hear(`step ${kind}`) },
    { name: `${kind}: is hit`, play: () => hear(`ouch ${kind}`) },
    { name: `${kind}: falls`, play: () => hear(`kill ${kind}`), seconds: 3 },
  ]),
  ...ARMS.map(({ id }) => ({ name: `Shot: ${id}`, play: () => hear(`shot ${id}`) })),
  ...[
    ['strike', 'The hook meets somebody'],
    ['clang', 'A shot meets a wall'],
    ['hit', 'A shot meets somebody'],
    ['head', 'In the head'],
    ['heart', 'In the chest'],
    ['tick', 'In an arm or a leg'],
    ['stick', 'A tack sticks'],
    ['torn', 'Torn to pieces'],
    ['throw', 'Thrown at you'],
    ['thread', 'A thread is shot at you'],
    ['leap', 'Somebody leaps'],
    ['roll', 'The bolt rolls'],
    ['flare', 'Lint bursts into flame'],
    ['drain', 'The dye is let out'],
    ['hurt', 'You are hit'],
    ['door', 'A door beside you'],
    ['locked', 'It stays shut'],
    ['empty', 'Nothing left to shoot'],
    ['swap', 'Another tool'],
    ['weapon', 'A new tool'],
    ['card', 'A card'],
    ['secret', 'A hidden room'],
    ['won', 'The shift is over'],
  ].map(([name, says]) => ({ name: `${name[0].toUpperCase()}${name.slice(1)}`, says, play: () => hear(name) })),
  { name: 'Hester is hurt', says: 'Three ways, little', play: inTurn(['hurt 0', 'hurt 1', 'hurt 2'], 0.5) },
  { name: 'Hester is hurt badly', play: () => hear('hurt badly') },
  { name: 'Hester, in the dye', play: () => hear('hurt dye') },
  { name: 'Hester falls', play: () => hear('lost'), seconds: 3 },
  ...[0, 1, 2, 3].map(danger => ({ name: `Music, danger ${danger}`, each: () => loomMusic(danger, true), seconds: 10 })),
];

// Shifts that play themselves, with the player that the tests have, at the hardest level where the mill is fullest.
let shiftsPlayed = 0;
let hands_ = null;
const hold = (key, on) => (on ? _held.set(`auto ${key}`, key) : _held.delete(`auto ${key}`));
const REAL_ROUND = {
  seconds: 120,
  begin() {
    _held.clear();
    setStage(SHIFTS.length - 1 - (shiftsPlayed++ % SHIFTS.length));
    choose(2);
    from = 'new';
    startRound();
    hands_ = { round, next: bot(round, { seed: shiftsPlayed }) };
  },
  step() {
    if (state !== 'playing' || hands_.round !== round) return;
    const input = hands_.next();
    hold('ArrowUp', input.ahead > 0);
    hold('ArrowDown', input.ahead < 0);
    hold('x', input.side > 0);
    hold('z', input.side < 0);
    hold('ArrowRight', input.turn > 0);
    hold('ArrowLeft', input.turn < 0);
    hold('PageUp', input.rise > 0);
    hold('PageDown', input.rise < 0);
    hold('Space', input.fire);
    Object.assign(wants, { pick: input.pick || 0, next: !!input.next, use: !!input.use, back: !!input.back });
  },
};

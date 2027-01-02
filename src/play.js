// ---- Playing: input, screens, and showing what the rules say happened ------------------------------------------------
const LEVELS = [
  '@json levels/clocking-on.json',
  '@json levels/carding-room.json',
  '@json levels/weaving-shed.json',
  '@json levels/dye-house.json',
  '@json levels/boilers.json',
];
const SHIFTS = LEVELS.map(readLevel);
// In the order of SKILL in foes.js, and as they are shown, from the gentlest on.
const SKILLS = ['easy', 'normal', 'hard', 'gentle', 'merciless'];
const HARDNESS = [3, 0, 1, 2, 4];
const local = text => text[LANG] ?? text.en;
for (const [key, value] of Object.entries({
  gore: 'full',
  angle: 90,
  turn: 1,
  mouse: 1,
  help: 2,
  height: 'mine',
  flip: false,
  auto: false,
  pace: 1,
  marks: 'marks',
  keys: 'both',
}))
  comfort[key] ??= value;
let stage = 0;
let onward = false;
let round = null;
let level = null;
let skill = saved.get('skill', 1);
let from = null;
let kept = null;
let time60 = 0;
let spin = 0;
let tilt = 0;
let chart = false;
let triggerFree = false;
let chartInk = null;
const playing_ = () => round;
const before = { x: 0, z: 0, yaw: 0, pitch: 0, foes: [] };
const view = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
const wants = { pick: 0, next: false, use: false, back: false };
const moods = []; // for each foe, how it moves just now: only for show
const marks = []; // sounds, as marks: { sort, x, z, left, whole }
const mouse = { on: false, down: false };
const bestKey = () => `best-${level.id}-${SKILLS[skill]}`;
const clock_ = $('over-all').getContext('2d');

function build() {
  renderer.shadowMap.enabled = false;
  scene.background = new THREE.Color(NIGHT);
  scene.fog = new THREE.Fog(NIGHT, shared_.uFar.value.x, shared_.uFar.value.y);
  camera.near = 0.04;
  camera.far = 300;
  camera.rotation.order = 'YXZ';
  SKINS = makeSurfaces();
  const weave_ = makeWeave();
  shared_.uWeave.value = weave_.map;
  shared_.uWeaveRelief.value = weave_.relief;
  buildGlow(0.38, 0.92);
  buildCrowd();
  buildHands();
  buildFx();
  HARDNESS.forEach(n => {
    const b = document.createElement('button');
    b.textContent = say(SKILLS[n]);
    b.onclick = () => choose(n);
    $('skills').append(b);
  });
  $('skills').setAttribute('aria-label', say('pickSkill'));
  $('fresh').onclick = () => {
    from = 'new';
    startRound();
  };
  SHIFTS.forEach((one, n) => {
    const b = document.createElement('button');
    b.textContent = `${n + 1} ${local(one.name)}`;
    b.onclick = () => {
      if (n <= reached() && n !== stage) {
        setStage(n);
        from = 'new';
        reset();
        offer();
      }
    };
    $('shifts').append(b);
  });
  $('shifts').setAttribute('aria-label', say('pickShift'));
  $('shifts').hidden = SHIFTS.length < 2;
  const old = FIXED_SEED ? null : saved.get('state', null);
  setKeys();
  setStage(
    Math.max(
      0,
      FIXED_SEED
        ? Number(launchParam('shift') ?? 1) - 1
        : old
          ? SHIFTS.findIndex(l => l.id === old.id)
          : Math.min(reached(), saved.get('stage', 0)),
    ),
  );
  offer();
}

// The shifts: which one is on, how far the player has come, and what they carried out of the one before.
const reached = () => (FIXED_SEED ? SHIFTS.length - 1 : Math.min(SHIFTS.length - 1, saved.get('reached', 0)));
function setStage(n) {
  stage = n;
  onward = false;
  if (!FIXED_SEED) saved.set('stage', n);
  if (level !== SHIFTS[n]) {
    level = SHIFTS[n];
    weave(level);
  }
  choose(skill);
  [...$('shifts').children].forEach((b, i) => {
    b.classList.toggle('on', i === n);
    b.setAttribute('aria-pressed', i === n);
    b.disabled = i > reached();
    b.setAttribute('aria-label', i > reached() ? say('shiftLocked', { n: i + 1 }) : b.textContent);
  });
}

function choose(n) {
  skill = n;
  if (!FIXED_SEED) saved.set('skill', n);
  [...$('skills').children].forEach((b, i) => {
    b.classList.toggle('on', HARDNESS[i] === n);
    b.setAttribute('aria-pressed', HARDNESS[i] === n);
  });
  $('skill-says').textContent = say(`${SKILLS[n]}Says`);
  best = saved.get(bestKey(), null);
  $('best').textContent = best === null ? '—' : formatScore(best);
}

function offer() {
  const old = FIXED_SEED ? null : resume(level, saved.get('state', null));
  kept = old;
  $('resume').hidden = $('fresh').hidden = !old;
  $('begin').hidden = !!old;
}

function resized() {
  const wide = (comfort.angle * Math.PI) / 180;
  camera.aspect = innerWidth / innerHeight;
  camera.fov = (2 * Math.atan(Math.tan(wide / 2) / Math.max(1.2, camera.aspect)) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  fitPixels();
  const c = $('over-all');
  const k = Math.min(2, devicePixelRatio);
  c.width = innerWidth * k;
  c.height = innerHeight * k;
  clock_.setTransform(k, 0, 0, k, 0, 0);
}

// What the options say about aiming, which may change in the middle of a round.
const steering = () => ({ help: comfort.help, auto: comfort.auto, turn: comfort.turn, free: comfort.height === 'mine' });
function steer() {
  Object.assign(round.how, steering());
  if (!round.how.free) round.me.pitch = before.pitch = 0;
}

const howNow = () => ({
  skill,
  ...steering(),
  gear: FIXED_SEED ? null : saved.get(`gear-${stage}`, null),
});

function reset() {
  if (onward && from !== 'new') {
    setStage(stage + 1);
    kept = null;
  }
  onward = false;
  const old = from === 'new' ? null : kept;
  round = old
    ? (resume(level, old) ?? begin(level, howNow(), FIXED_SEED ? _seed : Date.now()))
    : begin(level, howNow(), FIXED_SEED ? _seed : Date.now());
  if (old) skill = round.how.skill;
  from = null;
  clearEnd();
  steer();
  time60 = spin = tilt = 0;
  chart = triggerFree = false;
  score = round.t;
  moods.length = 0;
  for (const f of round.foes)
    moods.push({
      stride: f.id * 1.7,
      pace: 0,
      warn: 0,
      act: 0,
      jolt: 0,
      flash: 0,
      down: f.mode === 'dead' ? 1 : 0,
      age: f.id,
      lean: f.id % 2 ? 1 : -1,
      lit: null,
      look: f.id % 9,
    });
  marks.length = 0;
  for (const o of mill.goods) o.holder.removeFromParent();
  mill.goods.length = 0;
  buildGoods(level, round.goods);
  clearFx();
  remember();
  view.y = round.me.y;
  hands.now = null;
  $('says').textContent = '';
  says.queue.length = 0;
  says.left = 0;
  drawCards();
  if (state !== 'playing' && !FIXED_SEED && !old) kept = keep(round);
}

function remember() {
  const { me } = round;
  before.x = me.x;
  before.z = me.z;
  before.yaw = me.yaw;
  before.pitch = me.pitch;
  round.foes.forEach((f, i) => {
    const b = (before.foes[i] ??= {});
    b.x = f.x;
    b.y = f.y;
    b.z = f.z;
    b.yaw = f.yaw;
  });
}

function store() {
  if (FIXED_SEED || (state !== 'playing' && state !== 'paused') || !round || round.over) return;
  saved.set('state', keep(round));
}

addEventListener('pagehide', store);
const pausesAway = () => true; // the mill does not wait
document.addEventListener('visibilitychange', () => {
  if (document.hidden) store();
}); // a hidden page draws nothing more, and draw() is what stores

// ---- Keys --------------------------------------------------------------------------------------------------------
// Three sets, chosen in the options: for both hands, or everything within reach of one. The arrows, Space and Enter
// always work, and so does the gamepad, whose buttons press the keys of the set.
const KEYS = {
  both: {
    up: ['w'],
    down: ['s'],
    left: [],
    right: [],
    stepLeft: ['z', 'a'],
    stepRight: ['x', 'd'],
    use: ['e'],
    next: ['c'],
    back: ['b'],
    chart: ['t'],
    info: ['i'],
    lookUp: ['PageUp', 'r'],
    lookDown: ['PageDown', 'f'],
  },
  left: {
    up: ['w'],
    down: ['s'],
    left: ['a'],
    right: ['d'],
    stepLeft: ['q'],
    stepRight: ['e'],
    use: ['f'],
    next: ['r'],
    back: ['x'],
    chart: ['c'],
    info: ['z'],
    lookUp: ['t'],
    lookDown: ['g'],
  },
  right: {
    up: ['i'],
    down: ['k'],
    left: ['j'],
    right: ['l'],
    stepLeft: ['u'],
    stepRight: ['o'],
    use: ['h'],
    next: ['n'],
    back: ['b'],
    chart: ['y'],
    info: ['g'],
    lookUp: ['PageUp'],
    lookDown: ['PageDown'],
  },
};

const ARROW = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const PAD_FOR = { 1: 'back', 2: 'use', 3: 'next', 4: 'stepLeft', 5: 'stepRight', 6: 'chart', 10: 'info' };
const keyFor = action => ACTIONS[action].at(-1).toUpperCase();
const keysFor = (...actions) =>
  actions
    .flatMap(a => KEYS[comfort.keys][a])
    .map(k => (k.length > 1 ? k.replace('Page', 'Pg ') : k.toUpperCase()))
    .join(' ');
function setKeys() {
  if (!KEYS[comfort.keys]) comfort.keys = 'both';
  for (const [action, keys] of Object.entries(KEYS[comfort.keys])) ACTIONS[action] = ARROW[action] ? [ARROW[action], ...keys] : keys;
  for (const [button, action] of Object.entries(PAD_FOR)) PAD[button] = ACTIONS[action][0];
  for (const [id, text] of Object.entries({
    'key-move': `↑ ↓ ← → / ${keysFor('up', 'left', 'down', 'right')}`,
    'key-step': ACTIONS.stepLeft
      .map((key, i) => `${key} ${ACTIONS.stepRight[i]}`)
      .join(' / ')
      .toUpperCase(),
    'key-look': keysFor('lookUp', 'lookDown'),
    'key-arms': `1 – 6 / ${keysFor('next')}`,
    'key-use': keysFor('use'),
    'key-back': keysFor('back'),
    'key-chart': keysFor('chart'),
    'key-info': keysFor('info'),
  }))
    $(id).textContent = text;
  drawHud.tip = null;
}

// ---- Input -------------------------------------------------------------------------------------------------------
// The mouse is taken with a click in the picture. The browser gives it back on Esc, and that pauses the game.
function capture() {
  if (document.pointerLockElement) return;
  try {
    renderer.domElement
      .requestPointerLock({ unadjustedMovement: true })
      ?.catch(() => renderer.domElement.requestPointerLock()?.catch?.(error => log('info', 'mouse not taken', error.name)));
  } catch (error) {
    log('info', 'mouse not taken', error.name);
  }
}

renderer.domElement.addEventListener('click', () => {
  if (state === 'playing' && !chart) capture();
});

document.addEventListener('pointerlockchange', () => {
  mouse.on = document.pointerLockElement === renderer.domElement;
  mouse.down = false;
  log('info', 'mouse', mouse.on);
  if (!mouse.on && state === 'playing') {
    show('paused');
    store();
  }
});

addEventListener('mousemove', event => {
  if (!mouse.on || state !== 'playing') return;
  spin += clamp(event.movementX, -400, 400) * 0.0022 * comfort.mouse;
  if (round.how.free) tilt -= clamp(event.movementY, -400, 400) * 0.0022 * comfort.mouse * (comfort.flip ? -1 : 1);
});

addEventListener('mousedown', event => {
  if (mouse.on && event.button === 0) mouse.down = true;
});

addEventListener('mouseup', event => {
  if (event.button === 0) mouse.down = false;
});

addEventListener(
  'wheel',
  event => {
    if (mouse.on && Math.abs(event.deltaY) > 3) wants.next = true;
  },
  { passive: true },
);
// The sticks: the left one walks and sidesteps, the right one turns and looks up and down. The frame reads the left one as arrow keys, so those are left out.
const byStick = () => {
  let pads = [];
  try {
    pads = [...navigator.getGamepads()].filter(Boolean);
  } catch {}
  const pad = pads.find(p => p.axes.length > 2);
  if (!pad) return null;
  const ease = v => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
  return {
    side: ease(pad.axes[0]),
    ahead: -ease(pad.axes[1]),
    turn: ease(pad.axes[2]),
    rise: -ease(pad.axes[3] ?? 0) * (comfort.flip ? -1 : 1),
    cross: i => pad.buttons[i]?.pressed,
  };
};

const held_ = (action, stick) =>
  [..._held].some(([code, key]) => ACTIONS[action].includes(key) && !(stick && String(code).startsWith('pad Arrow')));

function update() {
  for (const [name, key] of [
    ['next', 'next'],
    ['use', 'use'],
    ['back', 'back'],
  ])
    if (wasPressed(key)) wants[name] = true;
  for (let i = 1; i <= ARMS.length; i++) if (wasPressed(`tool${i}`)) wants.pick = i;
  if (wasPressed('info')) urge(standing());
  if (wasPressed('chart')) {
    chart = !chart;
    if (chart) tell(say('chart'));
  }
  if (chart) return;
  time60 += (1 / 120) * comfort.pace;
  if (time60 < DT - 1e-9) return;
  time60 -= DT;
  if (!isHeld('action') && !mouse.down) triggerFree = true;
  const stick = byStick();
  const on = action => (held_(action, stick) ? 1 : 0);
  const cross = i => (stick?.cross(i) ? 1 : 0);
  const input = {
    ahead: clamp(on('up') - on('down') + cross(12) - cross(13) + (stick?.ahead ?? 0), -1, 1),
    side: clamp(on('stepRight') - on('stepLeft') + (stick?.side ?? 0), -1, 1),
    turn: clamp(on('right') - on('left') + cross(15) - cross(14) + (stick?.turn ?? 0), -1, 1),
    spin,
    rise: clamp(on('lookUp') - on('lookDown') + (stick?.rise ?? 0), -1, 1),
    tilt,
    settle: !mouse.on,
    fire: triggerFree && (isHeld('action') || mouse.down),
    pick: wants.pick,
    next: wants.next,
    use: wants.use,
    back: wants.back,
  };
  spin = tilt = 0;
  Object.assign(wants, { pick: 0, next: false, use: false, back: false });
  remember();
  const events = step(round, input);
  score = round.t;
  for (const e of events) react(e);
  if (round.over) finish();
}

function finish() {
  const won = round.over === 'won';
  const t = round.tally;
  const share = t.shots ? Math.round((t.good / t.shots) * 100) : 0;
  const rows = [
    ['tSeconds', say('of', { n: t.kills, all: round.foes.length })],
    ['tMends', say('of', { n: round.found, all: level.zones.filter(z => z.secret).length })],
    ['tGoods', say('of', { n: t.goods, all: round.goods.length })],
    ['tAim', say('percent', { n: share })],
    ...(round.how.free ? [['tFine', String(t.fine)]] : []),
    ['tTime', formatScore(round.t)],
  ];
  $('ticket').replaceChildren(
    ...rows.map(([key, value]) => {
      const row = document.createElement('tr');
      for (const text of [say(key), value]) {
        const cell = document.createElement('td');
        cell.textContent = text;
        row.append(cell);
      }
      return row;
    }),
  );
  if (won) {
    kept = null;
    if (!FIXED_SEED) saved.remove('state');
  } else if (!FIXED_SEED && kept) saved.set('state', kept.level ? keep(kept) : kept);
  const last = stage === SHIFTS.length - 1;
  onward = won && !last;
  if (onward && !FIXED_SEED) {
    const { arms, ammo, pad } = round.me;
    saved.set('reached', Math.max(reached(), stage + 1));
    saved.set(`gear-${stage + 1}`, { arms, ammo, pad });
    saved.set('stage', stage + 1);
  }
  // The button says what {Space} does, the line above it what else there is. kept is the place of the last card, or the start of the shift.
  const fromKept = !won && kept?.t > 0;
  $('again').dataset.say = onward ? 'toNext' : fromKept ? 'toKept' : 'sameShift';
  fill($('again'), $('again').dataset.say);
  $('over-how').textContent = won && last ? say('epSays') : '';
  if (onward) fill($('over-how'), 'nextShift', { name: local(SHIFTS[stage + 1].name) });
  if (fromKept) fill($('over-how'), 'orFresh');
  prepareEnd();
  endRound(won, {
    title: say(won ? (last && SHIFTS.length > 1 ? 'episode' : 'done') : 'dead'),
    detail: won ? local(level.name) : say('deadBy', { who: say(round.by), place: placeName() }),
  });
  if (document.pointerLockElement) document.exitPointerLock();
}

const placeName = () => {
  const a = level.areas[level.letter[cellOf(level, round.me.x, round.me.z)]];
  return a?.name ? local(a.name) : local(level.name);
};

function screenInput(key) {
  if (key === 'n') {
    from = 'new';
    startRound();
    return true;
  }
  if (state === 'title' && ['ArrowLeft', 'ArrowRight'].includes(key)) {
    const all = HARDNESS.length;
    choose(HARDNESS[(HARDNESS.indexOf(skill) + (key === 'ArrowLeft' ? all - 1 : 1)) % all]);
    return true;
  }
  return false;
}

function gameOptions(row) {
  const pick = (name, key, list) =>
    row(
      say(name),
      list.map(([text]) => text),
      list.findIndex(([, v]) => v === comfort[key]),
      n => {
        _comfortable(key, list[n][1]);
        if (key === 'angle') resized();
        if (key === 'keys') setKeys();
        if (round) steer();
      },
    );
  const three = [
    [say('slow'), 0.7],
    [say('middle'), 1],
    [say('fast'), 1.4],
  ];
  const yes = [
    [say('on'), true],
    [say('off'), false],
  ];
  pick('optGore', 'gore', [
    [say('goreFull'), 'full'],
    [say('goreThread'), 'thread'],
  ]);
  pick(
    'optAngle',
    'angle',
    [70, 80, 90, 100, 110].map(n => [say('degrees', { n }), n]),
  );
  pick('optTurn', 'turn', three);
  pick('optMouse', 'mouse', three);
  pick('optHeight', 'height', [
    [say('heightMine'), 'mine'],
    [say('heightGame'), 'game'],
  ]);
  pick('optFlip', 'flip', yes);
  pick('optHelp', 'help', [
    [say('none'), 0],
    [say('light'), 1],
    [say('middle'), 2],
    [say('strong'), 3],
  ]);
  pick('optAuto', 'auto', yes);
  pick(
    'optPace',
    'pace',
    [0.6, 0.8, 1].map(n => [say('percent', { n: n * 100 }), n]),
  );
  pick('optMarks', 'marks', [
    [say('marksOnly'), 'marks'],
    [say('marksWords'), 'words'],
    [say('off'), 'off'],
  ]);
  pick('optKeys', 'keys', [
    [say('keysBoth'), 'both'],
    [say('keysLeft'), 'left'],
    [say('keysRight'), 'right'],
  ]);
}

// ---- What happened, shown and heard ------------------------------------------------------------------------------
function herald(text, seconds = 1.8) {
  $('herald').textContent = text;
  $('herald').className = 'show';
  clearTimeout(herald.timer);
  herald.timer = setTimeout(() => {
    $('herald').className = '';
  }, seconds * 1000);
}

function says(text) {
  says.queue.push(text);
  tell(text);
}

says.queue = [];
says.left = 0;
const sideOf = at => {
  const a = turnTo(round.me.yaw, Math.atan2(at.z - round.me.z, at.x - round.me.x));
  return say(Math.abs(a) < 0.79 ? 'ahead' : Math.abs(a) > 2.36 ? 'behind' : a > 0 ? 'right' : 'left');
};

const cardName = kind => say(kind === 'hook' ? 'hookCard' : kind);
// A sound worth knowing about leaves a mark at the edge of the view, and words if the player wants them.
function mark(sort, at, seconds, word) {
  if (comfort.marks === 'off') return;
  marks.push({ sort, x: at.x, z: at.z, left: seconds, whole: seconds });
  if (marks.length > 14) marks.shift();
  if (word && comfort.marks === 'words') herald(say(word, { side: sideOf(at), who: at.kind ? say(at.kind) : say('someone') }), 1.5);
}

const _muzzle = V3();
const _aimAt = V3();
function flashAtMuzzle(rag) {
  camera.localToWorld(_muzzle.set(rag ? 0.13 : 0.15, -0.13, rag ? -0.75 : -0.72));
  hands.flash.visible = true;
  hands.flash.userData.left = rag ? 0.075 : 0.045;
  hands.flash.material.rotation = Math.random() * 6;
  flare(
    _muzzle.x,
    _muzzle.y,
    _muzzle.z,
    tone(DIP.yellow, DIP.orange, 0.4),
    rag ? (DARK ? 9 : 2) : DARK ? 4.5 : 1.1,
    rag ? 13 : 8,
    rag ? 0.12 : 0.07,
  );
}

// Where each piece of the shot went, and what it struck.
function drawShotEnds(event, rag) {
  const { me } = round;
  for (const end of event.ends) {
    trail(_muzzle, _aimAt.set(end.x, end.y, end.z), rag ? 0.02 : 0.011, rag ? 0.09 : 0.06);
    if (!end.n || !end.what) continue;
    const d = [end.x - me.x, end.y - me.y - EYE, end.z - me.z];
    const len = Math.hypot(...d);
    if (!rag)
      pin(
        end.x,
        end.y,
        end.z,
        d.map(v => v / len),
      );
    spray(
      end.x,
      end.y,
      end.z,
      end.n.map(v => v * 2.2),
      rag ? 3 : 5,
      {
        color: rag ? [DIP.red, DIP.cyan, DIP.yellow][Math.floor(Math.random() * 3)] : tone(PALETTE.foreground, '#ffffff', 0.3),
        size: rag ? 0.05 : 0.026,
        life: 0.4,
        spread: 1.6,
      },
    );
    if (!rag) hear('stick', end);
  }
}

// How Hester cries out: by what it was, and how bad.
const hesterSays = ({ by, damage }) => (by === 'dye' ? 'hurt dye' : damage >= 18 ? 'hurt badly' : `hurt ${Math.floor(Math.random() * 3)}`);
const REACTIONS = {
  shot(event) {
    const { me } = round;

    hands.kick = 1;
    hands.swing = event.arm === 'hook' ? 1 : 0;
    hear(`shot ${event.arm}`);
    if (event.arm === 'hook') {
      for (const end of event.ends)
        if (end.what === 'foe') hear('strike');
        else {
          hear('clang');
          spray(end.x, end.y, end.z, [end.n[0] * 2, 1, end.n[2] * 2], 8, { color: BRASS, size: 0.03, life: 0.35 });
        }
      return;
    }
    if (event.arm === 'steam-lance') {
      camera.localToWorld(_muzzle.set(0.12, -0.12, -0.8));
      const c = Math.cos(me.yaw);
      const s = Math.sin(me.yaw);
      hands.kick = 0.3;
      const level_ = Math.cos(me.pitch);
      spray(_muzzle.x, _muzzle.y, _muzzle.z, [c * 19 * level_, 0.4 + Math.sin(me.pitch) * 19, s * 19 * level_], 7, {
        color: tone(PALETTE.foreground, '#ffffff', 0.6),
        size: 0.24,
        life: 0.3,
        heavy: -2,
        spread: 2.2,
        wet: false,
      });
      return;
    }
    if (event.arm === 'shuttle') {
      camera.localToWorld(_muzzle.set(0.13, -0.12, -0.6));
      const end = event.ends.at(-1);
      const hit = event.ends.length > 1;
      trail(_muzzle, _aimAt.set(end.x, end.y, end.z), 0.045, hit ? 0.3 : 0.14);
      if (!hit && end.n) {
        hear('clang', end);
        spray(
          end.x,
          end.y,
          end.z,
          end.n.map(v => v * 2.5),
          9,
          { color: BRASS, size: 0.04, life: 0.5 },
        );
      }
      return;
    }
    const rag = event.arm === 'rag-gun';
    flashAtMuzzle(rag);
    drawShotEnds(event, rag);
    if (rag)
      spray(_muzzle.x, _muzzle.y, _muzzle.z, [Math.cos(me.yaw) * 7, 0.6 + Math.sin(me.pitch) * 7, Math.sin(me.yaw) * 7], 14, {
        color: tone(PALETTE.foreground, NIGHT, 0.4),
        size: 0.09,
        life: 0.4,
        heavy: 1,
        spread: 2.4,
      });
  },
  hit(event) {
    const mood = moods[event.id];
    const foe = round.foes[event.id];
    const { me } = round;

    const high = event.high ?? foe.y + KINDS[foe.kind].tall * 0.66;
    const push = event.push;
    const power = event.type === 'kill' ? 40 : event.damage;
    mood.flash = 1;
    hear('hit', foe);
    if (event.type === 'hit' || event.mine) {
      hud.hit = event.type === 'kill' ? 1.6 : 1;
      hud.part = event.part ?? 'body';
      hear({ head: 'head', heart: 'heart' }[event.part] ?? 'tick');
    }
    if (event.type === 'hit' && mood.age > (mood.hushed ?? 0)) {
      hear(`ouch ${foe.kind}`, foe);
      mood.hushed = mood.age + 0.24; // many small hits are one cry
    }
    spray(foe.x, high, foe.z, [push[0] * 0.9, 1.6, push[1] * 0.9], Math.round(power * (gory() ? 0.8 : 0.5)), {
      spread: 3.2,
      size: power > 30 ? 0.07 : 0.05,
    });
    splash(foe.x, high, foe.z, push[0] || Math.cos(me.yaw), push[1] || Math.sin(me.yaw), 0.35 + power * 0.022);
    if (power > 30) splash(foe.x, high, foe.z, push[0] || Math.cos(me.yaw), push[1] || Math.sin(me.yaw), 1.2);
    if (event.type === 'hit') {
      mood.jolt = Math.max(mood.jolt, event.flinch ? 1 : 0.35);
      return;
    }
    hear(`kill ${foe.kind}`, foe);
    mark('fall', event, 0.5, 'heardKill');
    mood.act = 0;
    if (event.torn) {
      hear('torn', foe);
      spray(foe.x, high, foe.z, [push[0], 4, push[1]], 70, { size: 0.09, spread: 7, life: 1.2 });
      tear(foe, jointsOf(foe.kind, foe, mood, foe.x, foe.y, foe.z, foe.yaw), push);
      if (gory())
        for (let i = 0; i < 5; i++) stain(foe.x + loose() * 2.2, foe.y, foe.z + loose() * 2.2, V3(0, 1, 0), 0.7 + Math.random() * 1.2);
    }
    if (gory()) mood.pool = 0.55;
  },
  kill(event) {
    REACTIONS.hit(event);
  },
  wake(event) {
    hear(`wake ${event.kind}`, event);
    mark('wake', event, 0.9, 'heardWake');
  },
  warn(event) {
    hear(`warn ${event.kind}`, event);
    mark('warn', event, event.lasts, 'heardWarn');
  },
  throw(event) {
    const mood = moods[event.id];

    mood.act = 1;
    hear('throw', event);
    mark('throw', event, 0.6, 'heardThrow');
  },
  leap(event) {
    const mood = moods[event.id];

    mood.act = 1;
    hear('leap', event);
    mark('warn', event, event.kind === 'bolt' ? 1 : 0.3, event.kind === 'shearman' ? 'heardLeap' : 'heardWarn');
    if (event.kind === 'bolt') hear('roll', event);
  },
  flare(event) {
    hear('flare', event);
    mark('fall', event, 0.5);
    const high = event.y + 0.4;
    flare(event.x, high, event.z, tone(DIP.orange, DIP.yellow, 0.4), DARK ? 7 : 1.6, 11, 0.22);
    spray(event.x, high, event.z, [0, 2.4, 0], 26, { color: DIP.orange, size: 0.13, life: 0.5, heavy: -1, spread: 7, wet: false });
    spray(event.x, high, event.z, [0, 1.5, 0], 12, { color: DIP.yellow, size: 0.07, life: 0.4, heavy: 0, spread: 9, wet: false });
  },
  drain(event) {
    hear('drain');
    const p = mill.pools.find(o => o.letter === event.letter);
    const c = p?.cells[p.cells.length >> 1];
    if (p) tell(say('drained', { side: sideOf({ x: ((c % level.w) + 0.5) * 2, z: (Math.floor(c / level.w) + 0.5) * 2 }) }));
  },
  thread(event) {
    const mood = moods[event.id];

    mood.act = 1;
    hear('thread', event);
    mark('throw', event, 0.4, 'heardThread');
    trail(V3(...event.from), V3(...event.to), 0.035, 0.18);
    spray(...event.to, [0, 1, 0], 6, { color: PALETTE.red, size: 0.03, life: 0.3 });
  },
  stick(event) {
    hear('stick', event);
    spray(
      event.x,
      event.y,
      event.z,
      event.n.map(v => v * 2),
      5,
      { color: DIP.orange, size: 0.03, life: 0.3, spread: 1.5 },
    );
  },
  hurt(event) {
    const { me } = round;

    hear('hurt');
    if (event.damage && !round.over) hear(hesterSays(event));
    hud.hurt = 1;
    hud.from = { x: event.x, z: event.z };
    hud.arrow = 1;
    if (gory())
      spray(me.x + Math.cos(me.yaw) * 0.5, me.y + EYE - 0.35, me.z + Math.sin(me.yaw) * 0.5, [0, 1, 0], 10, { size: 0.03, spread: 2 });
  },
  lost() {
    hear('lost');
  },
  door(event) {
    hearDoor(event);
    mark('door', event, 1, event.secret ? null : 'heardDoor');
  },
  locked(event) {
    hear('locked', event);
    const text = event.kind === 'shut' ? say('stuck') : say('needs', { what: cardName(event.kind) });
    herald(text, 2.6);
    urge(text);
  },
  take(event) {
    hear(takeSound(event));
    const o = mill.goods.find(g => round.goods[g.id].gone && g.holder.visible);
    for (const g of mill.goods) if (round.goods[g.id].gone) g.holder.visible = false;
    if (o)
      spray(event.x, event.y + 0.5, event.z, [0, 2, 0], 8, {
        color: event.sort === 'card' ? DIP[CARD_HUE[event.what]] : DIP.yellow,
        size: 0.04,
        heavy: 3,
        life: 0.5,
        spread: 1.4,
      });
    const text =
      event.sort === 'card'
        ? cardName(event.what)
        : event.sort === 'weapon'
          ? say('gotTool', { what: say(event.what), n: armOf(event.what) + 1 })
          : say('gotAmount', { what: say(event.what), n: GIVES[event.what] });
    herald(text, event.sort === 'item' ? 1.2 : 2.6);
    tell(text);
    hud.gain = 1;
    if (event.sort === 'card') {
      drawCards();
      if (!FIXED_SEED) {
        kept = keep(round);
        saved.set('state', kept);
      }
    }
  },
  empty(event) {
    hear('empty');
    const text = say('noAmmo', { what: say(event.what) });
    herald(text);
    urge(text);
  },
  swap() {
    hear('swap');
    hands.change = 1;
  },
  secret() {
    hear('secret');
    herald(say('mend'), 2.6);
    tell(say('mend'));
  },
  say(event) {
    says(local(event.text));
  },
  won() {
    hear('won');
  },
};

function react(event) {
  REACTIONS[event.type]?.(event);
}

// The room in words, for the key that reads it out.
function standing() {
  const a = around(round);
  const item = (what, o) => say('metres', { what, side: say(o.side), n: o.far });
  const doors = { plain: 'door', shut: 'doorShut' };
  return sentences(
    [
      say('inPlace', { place: placeName() }),
      say('youHave', { hp: a.hp, pad: a.pad, tool: say(a.arm), ammo: a.ammo ?? '' }).trim(),
      a.cards.length ? say('holding', { what: listed(a.cards.map(cardName), LANG) }) : '',
      ...(a.foes.length ? a.foes.slice(0, 5).map(f => item(say(f.what), f)) : [say('nobody')]),
      ...a.doors.map(d =>
        item(d.open ? say('doorOpen') : doors[d.what] ? say(doors[d.what]) : say('doorCard', { what: cardName(d.what) }), d),
      ),
      ...a.goods.slice(0, 4).map(g => item(CARDS.includes(g.what) && g.what !== 'hook' ? cardName(g.what) : say(g.what), g)),
    ],
    LANG,
  );
}

// ---- Drawing -------------------------------------------------------------------------------------------------------
const hud = { hit: 0, hurt: 0, arrow: 0, from: { x: 0, z: 0 }, gain: 0, danger: 0 };
const damp_ = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const TITLE_VIEW = { x: 17.5, z: 33, y: 1.9, yaw: -0.95 };
let was = 'title';
function draw(dt, share = 0) {
  if (state !== was) {
    if (state === 'title' || was === 'title') document.body.classList.toggle('playing', state !== 'title');
    if (state === 'paused') {
      store();
      if (document.pointerLockElement) document.exitPointerLock();
    }
    if (state === 'title') {
      if (onward) {
        from = null;
        reset();
      }
      offer();
    }
    was = state;
  }
  document.body.classList.toggle('playing', state === 'playing' || state === 'paused');
  document.body.classList.toggle('ending', !!ended.sort && state !== 'title');
  const moving = state === 'playing' && !chart ? dt * comfort.pace : ['ending', 'over', 'won', 'title'].includes(state) ? dt : 0;
  const k = clamp((time60 + (share / 120) * comfort.pace) / DT, 0, 1);
  const { me } = round;
  shared_.uTime.value += moving;
  // The view: between the last two steps, and turned at once by the mouse. The height follows steps softly.
  if (state === 'title') {
    const t = calm() ? 0 : Math.sin(shared_.uTime.value * 0.12) * 0.22;
    const from_ = stage ? { x: level.start.x, z: level.start.z, y: level.start.y + 1.9, yaw: level.start.yaw } : TITLE_VIEW;
    Object.assign(view, { x: from_.x, z: from_.z, y: from_.y - EYE, yaw: from_.yaw + t });
  } else {
    view.x = mix_(before.x, me.x, k);
    view.z = mix_(before.z, me.z, k);
    view.yaw = before.yaw + turnTo(before.yaw, me.yaw) * k + spin;
    view.pitch = clamp(mix_(before.pitch, me.pitch, k) + tilt, -LOOK, LOOK);
    view.y = calm() || Math.abs(view.y - me.y) > 3 ? me.y : damp_(view.y, me.y, 16, dt);
  }
  camera.position.set(view.x, view.y + EYE, view.z);
  camera.rotation.set(state === 'title' ? 0 : view.pitch, -view.yaw - Math.PI / 2, 0);
  if (ended.sort && state !== 'title') showEnd();
  burn(dt);
  camera.updateMatrixWorld();
  drawMill(moving);
  drawCrowd(moving, k);
  if (state === 'playing') footsteps(moving);
  drawHands(dt, moving);
  moveFx(moving, round);
  drawHud(dt);
  const near = round.foes.reduce((n, f) => n + (f.mode !== 'dead' && f.mode !== 'idle' ? 1 : 0), 0);
  hud.danger = near > 4 ? 3 : near > 1 ? 2 : near ? 1 : 0;
  hearMill(moving);
  loomMusic(state === 'title' ? 0 : hud.danger, state === 'playing' || state === 'title');
}

// Steps are heard when a foot comes down: Hester's own, softly, and those of the nearest three who set one down just now.
// Whoever walks up behind you leaves a mark as well.
const walked = { far: 0, foot: 0 };
function footsteps(dt) {
  const { me } = round;
  const speed = Math.hypot(me.vx, me.vz);
  walked.far += speed * dt;
  if (speed > 2 && walked.far > 2.5) {
    walked.far = 0;
    walked.foot = 1 - walked.foot;
    hear(`step ${walked.foot}`);
    hear(`on ${groundAt(level, cellOf(level, me.x, me.z), round.drained)}`);
  }
  const down = [];
  round.foes.forEach((foe, i) => {
    const mood = moods[i];
    const foot = Math.floor(mood.stride / Math.PI);
    const fell = foot !== mood.foot && mood.foot !== undefined;
    mood.foot = foot;
    if (fell && dt && mood.pace > 0.15 && foe.mode !== 'dead') down.push([Math.hypot(foe.x - me.x, foe.z - me.z), foe, mood]);
  });
  for (const [far, foe, mood] of down.sort((a, b) => a[0] - b[0]).slice(0, 3)) {
    hear(`step ${foe.kind}`, foe, foe.sees ? 1 : 0.4); // through a wall it is faint
    const aside = Math.abs(turnTo(me.yaw, Math.atan2(foe.z - me.z, foe.x - me.x)));
    if (far < 10 && aside > 0.9 && mood.age > (mood.marked ?? 0)) {
      mark('step', foe, 0.6);
      mood.marked = mood.age + 1;
    }
  }
}

const resting = () => false;
function drawMill(dt) {
  const time = shared_.uTime.value;
  mill.doors.forEach((d, i) => {
    const open = round.doors[i];
    d.leaf.position.y = open * open * (3 - 2 * open) * (d.high - 0.06);
  });
  for (const p of mill.pools) {
    const out_ = round.drained.includes(p.letter);
    p.low = damp_(p.low ?? 0, out_ ? 1 : 0, 2.2, dt);
    p.pool.position.y = -0.3 * p.low + (calm() ? 0 : Math.sin(time * 1.3) * 0.02);
    p.pool.visible = p.low < 0.97;
    if (!out_ && dt && Math.random() < dt * Math.min(14, p.cells.length * 0.35)) {
      const c = p.cells[Math.floor(Math.random() * p.cells.length)];
      spray(((c % level.w) + Math.random()) * 2, p.y + 0.2, (Math.floor(c / level.w) + Math.random()) * 2, [0, 0.8, 0], 1, {
        color: tone(p.hue, PALETTE.foreground, 0.5),
        size: 0.3,
        life: 1.4,
        heavy: -0.6,
        spread: 0.3,
        wet: false,
      });
    }
  }
  if (dt && !calm()) {
    for (const m of mill.moving) {
      const b = (time / (LOOMBEAT * 7) + m.at) * Math.PI * 2;
      m.frames[0].position.y = m.y + Math.sin(b) * 0.13;
      m.frames[1].position.y = m.y - Math.sin(b) * 0.13;
      m.beater.position.z = m.z + Math.max(0, Math.sin(b * 2)) * 0.32;
    }
    for (const s of mill.shafts)
      if (s.spin) s.spin.rotation.x = time * 5;
      else s.sway.rotation.set(Math.sin(time * 1.1 + s.at) * 0.16, Math.sin(time * 0.7 + s.at * 2) * 0.12, 0);
  }
  for (const g of mill.goods) {
    if (g.holder.visible !== !round.goods[g.id].gone) g.holder.visible = !round.goods[g.id].gone;
    if (g.turns && !calm()) {
      g.holder.rotation.y += dt * 1.4;
      g.holder.position.y = round.goods[g.id].y + Math.sin(time * 2) * 0.06;
    }
  }
}

const _way = V3();
const _bright = { color: new THREE.Color(), way: V3() };
function drawCrowd(dt, k) {
  for (const c of Object.values(crowd)) c.n = 0;
  let blobs = 0;
  let threads = 0;
  round.foes.forEach((foe, i) => {
    const mood = moods[i];
    const was = before.foes[i];
    const kind_ = crowd[foe.kind];
    const n = kind_.n++;
    const x = mix_(was.x, foe.x, k);
    const z = mix_(was.z, foe.z, k);
    const y = mix_(was.y, foe.y, k);
    const yaw = was.yaw + turnTo(was.yaw, foe.yaw) * k;
    const dead = foe.mode === 'dead';
    const speed = Math.hypot(foe.x - was.x, foe.z - was.z) / DT;
    mood.age += dt;
    mood.pace = damp_(mood.pace, dead ? 0 : Math.min(1, speed / (KINDS[foe.kind].speed * 0.7)), 10, dt);
    mood.stride += dt * Math.min(speed, 7) * (foe.kind === 'shearman' ? 2.1 : 3.1);
    mood.act = Math.max(0, mood.act - dt * 3.4);
    mood.jolt = damp_(mood.jolt, 0, 8, dt);
    mood.flash = Math.max(0, mood.flash - dt * 9);
    mood.warn = foe.mode === 'warn' ? damp_(mood.warn, 1, 22, dt) : damp_(mood.warn, 0, 16, dt);
    if (dead && mood.down < 1) mood.down = Math.min(1, mood.down + dt * 2.1);
    if (mood.pool && (mood.pool -= dt) <= 0) {
      mood.pool = 0;
      stain(
        foe.x - Math.cos(foe.yaw) * 0.7,
        level.floor[cellOf(level, foe.x, foe.z)],
        foe.z - Math.sin(foe.yaw) * 0.7,
        V3(0, 1, 0),
        2.1 + Math.random() * 0.6,
        { slow: 2.5 },
      );
    }
    if (!mood.lit || (--mood.look < 0 && !dead)) {
      lightAt(level, round.doors, foe.x, foe.y + 1.2, foe.z, null, _bright);
      mood.lit = { color: _bright.color.clone(), way: _bright.way.clone() };
      mood.look = 9;
      mood.shown ??= mood.lit.color.clone();
    }
    mood.shown.lerp(mood.lit.color, 0.15);
    const joints =
      fx.wrecks.get(foe.id)?.map((p, j) => placed_[j].compose(p.at, p.turn, _one)) ?? jointsOf(foe.kind, foe, mood, x, y, z, yaw);
    for (let j = 0; j < 11; j++) kind_.meshes[j].setMatrixAt(n, joints[j]);
    const worn = 0.72 + dice(foe.id, 9) * 0.4;
    const warm = (dice(foe.id, 10) - 0.5) * 0.16;
    kind_.lit.setXYZ(
      n,
      Math.max(mood.shown.r, 0.16) * (worn + warm),
      Math.max(mood.shown.g, 0.16) * worn,
      Math.max(mood.shown.b, 0.16) * (worn - warm),
    );
    kind_.way.setXYZ(n, mood.lit.way.x, mood.lit.way.y, mood.lit.way.z);
    kind_.state.setXYZ(
      n,
      mood.flash * (calm() ? 0.5 : 1),
      foe.mode === 'warn' ? 0.35 + 0.65 * (1 - foe.left / foe.whole) : dead ? -0.12 : 0.1,
      foe.kind === 'remnant' ? foe.id % 3 : 0,
    );
    if (blobs < 80 && !fx.wrecks.has(foe.id)) {
      const size = ({ shearman: 2, lint: 0.8, bolt: 2.3, foreman: 2.6 }[foe.kind] ?? 1.5) * (1 + mood.down * 0.5);
      holder_.position.set(
        x - Math.cos(yaw) * mood.down * 0.8,
        level.floor[cellOf(level, x, z)] + 0.02,
        z - Math.sin(yaw) * mood.down * 0.8,
      );
      holder_.rotation.set(0, -yaw, 0);
      holder_.scale.set(size * (1 + mood.down * 0.6), 1, size);
      holder_.updateMatrix();
      fx.blobs.setMatrixAt(blobs++, holder_.matrix);
    }
    if (foe.mode === 'warn' && foe.aim && threads < 8) {
      const t = fx.threads[threads++];
      const last = foe.left < 0.25;
      _way.set(x, y + KINDS[foe.kind].tall * 0.9, z);
      stretch(t, _way, _aimAt.set(...foe.aim), last ? 0.022 : 0.008);
      t.material.opacity = last ? 1 : 0.65;
    }
  });
  for (; threads < 8; threads++) fx.threads[threads].visible = false;
  for (const c of Object.values(crowd)) {
    for (const m of c.meshes) {
      m.count = c.n;
      m.instanceMatrix.needsUpdate = true;
    }
    c.lit.needsUpdate = c.way.needsUpdate = c.state.needsUpdate = true;
  }
  fx.blobs.count = blobs;
  fx.blobs.instanceMatrix.needsUpdate = true;
}

// The light on the hands is that of the place, never quite dark.
function lightHands(held) {
  const { me } = round;
  lightAt(level, round.doors, me.x, me.y + 1.3, me.z, null, _bright);
  held.own.iLit.lerp(_bright.color.multiplyScalar(1.15), 0.12);
  held.own.iLit.r = Math.max(held.own.iLit.r, 0.3);
  held.own.iLit.g = Math.max(held.own.iLit.g, 0.3);
  held.own.iLit.b = Math.max(held.own.iLit.b, 0.3);
  held.own.iWay.set(-0.2, 0.55, 0.25).applyAxisAngle(V3(0, 1, 0), -view.yaw - Math.PI / 2);
}

function drawFlash(dt, held, rag) {
  held.flash.userData.left = (held.flash.userData.left ?? 0) - dt;
  held.flash.visible = held.flash.userData.left > 0 && !['hook', 'shuttle', 'steam-lance'].includes(held.now);
  held.flash.position.set(0, rag ? 0.05 : 0.06, rag ? -0.43 : -0.36);
  held.flash.scale.setScalar(rag ? 0.42 : 0.2);
}

function drawHands(dt, moving) {
  const { me } = round;
  const id = ARMS[me.arm].id;
  const held = hands;
  const dropped = ended.sort === 'fall' && state === 'ending' && !calm() ? sinceEnd() : 0; // what she held falls from her hand
  const show_ = state === 'playing' || state === 'paused' || (dropped > 0 && dropped < 0.6);
  held.root.visible = show_;
  if (!show_) return;
  if (held.now !== id) {
    if (held.now === null) {
      held.now = id;
      held.change = 0.6;
    } else if (held.change < 0.55) held.now = id;
  }
  for (const [name, m] of Object.entries(held.tools)) m.visible = name === held.now;
  const rag = held.now === 'rag-gun';
  const tack = ['tack-gun', 'bobbin-gun', 'shuttle', 'steam-lance'].includes(held.now);
  held.change = Math.max(0, held.change - dt * 4.5);
  held.kick = damp_(held.kick, 0, rag ? 6.5 : 17, moving);
  held.swing = Math.max(0, held.swing - moving * 3.4);
  lightHands(held);
  // Little movement: a slow lag behind the turn, a slight dip with the step. None in calm mode.
  const still = calm();
  const speed = Math.hypot(me.vx, me.vz) / SPEED;
  held.lag = damp_(held.lag ?? 0, still ? 0 : clamp(me.spin * 0.011, -0.05, 0.05), 12, dt);
  held.step = (held.step ?? 0) + moving * speed * 11;
  const sway = still ? 0 : speed * 0.007;
  const s = held.swing;
  const arc = Math.sin(Math.min(1, (1 - s) * 1.7) * Math.PI) * (s > 0 ? 1 : 0);
  const dip = held.change > 0.55 ? (1 - held.change) / 0.45 : held.change / 0.55;
  const load = rag && me.cool > 0.12 && me.cool < 0.58 ? Math.sin(((me.cool - 0.12) / 0.46) * Math.PI) : 0;
  held.root.position.set(
    (rag ? 0.11 : tack ? 0.13 : 0.17) + Math.sin(held.step) * sway - held.lag - arc * 0.2,
    -0.155 - Math.abs(Math.cos(held.step)) * sway - dip * 0.24 - load * 0.055 + held.kick * (rag ? 0.02 : 0.008) + arc * 0.06,
    -0.36 + held.kick * (rag ? 0.15 : tack ? 0.055 : 0) - arc * 0.2,
  );
  held.root.rotation.set(
    (still ? 0.4 : 1) * held.kick * (rag ? 0.42 : tack ? 0.12 : 0) - arc * 0.95 + load * 0.28 + dip * -0.5,
    (rag ? 0.05 : 0.07) - held.lag * 1.5 + arc * 0.75,
    load * 0.3 + arc * 0.5,
  );
  held.root.position.y -= dropped * dropped * 3;
  held.root.rotation.x -= dropped * 2;
  drawFlash(dt, held, rag);
}

function drawCards() {
  $('cards').replaceChildren(
    ...round.me.cards.map(kind => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 80;
      drawCard(c.getContext('2d'), kind, 128, 80);
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', cardName(kind));
      return c;
    }),
  );
}

let toolsShown = '';
// The plates along the edge: health, padding, ammunition, place, and how many are cut.
function showPlates() {
  const { me } = round;
  const arm = ARMS[me.arm];
  put_('hp', String(me.hp));
  put_('pad', String(me.pad));
  $('plate-hp').style.setProperty('--full', `${me.hp}%`);
  $('plate-pad').style.setProperty('--full', `${me.pad}%`);
  $('plate-hp').classList.toggle('low', me.hp <= 30);
  $('plate-pad').hidden = !me.pad;
  put_('ammo', arm.uses ? String(me.ammo[arm.uses]) : '∞');
  put_('ammo-name', say(arm.uses ?? arm.id));
  $('plate-ammo').classList.toggle(
    'low',
    !!arm.uses && me.ammo[arm.uses] < ({ 'rag-gun': 3, shuttle: 2, 'bobbin-gun': 30, 'steam-lance': 30 }[arm.id] ?? 12),
  );
  put_('place', placeName());
  put_('cut', say('of', { n: round.tally.kills, all: round.foes.length }));
}

function showTools() {
  const { me } = round;
  const tools = `${me.arms} ${me.arm}`;
  if (tools !== toolsShown) {
    toolsShown = tools;
    $('tools').replaceChildren(
      ...me.arms.map(n => {
        const el = document.createElement('span');
        const b = document.createElement('b');
        el.className = `tool${n === me.arm ? ' on' : ''}`;
        b.textContent = n + 1;
        el.append(b, ` ${say(ARMS[n].id)}`);
        return el;
      }),
    );
  }
}

// What the door ahead asks for.
function showTip() {
  const door = state === 'playing' ? doorAhead(round) : -1;
  const tip = door >= 0 && !level.doors[door].secret ? 'opens' : '';
  if (drawHud.tip !== tip) {
    drawHud.tip = tip;
    if (tip) fill($('tip'), 'opens', { key: `{${keyFor('use')}}` });
    else $('tip').textContent = '';
  }
}

// Lines that are said, one after the other.
function showSaying(dt) {
  if (state === 'playing') {
    says.left -= dt;
    if (says.left <= 0) {
      const next = says.queue.shift();
      put_('says', next ?? '');
      says.left = next ? 2.2 + next.length * 0.055 : 0;
    }
  }
}

function drawWound(x, w, h) {
  const { me } = round;
  const red = Math.max(hud.hurt * (calm() ? 0.3 : 0.55), me.hp <= 30 ? 0.28 : 0);
  if (red > 0.01) {
    const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) * 0.55);
    g.addColorStop(0, 'transparent');
    g.addColorStop(
      1,
      `${BLOOD}${Math.round(red * 255)
        .toString(16)
        .padStart(2, '0')}`,
    );
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }
}

// The aim: a dot and four strokes that close when it would hit someone, with a dark edge for bright walls.
function drawAim(x, w, h) {
  const target = state === 'playing' && onTarget(round);
  const part = target && round.how.free ? lookedAt(round)?.[2] : undefined;
  const fine = WORTH[part] > 1;
  const gap = fine ? 7 : target ? 5 : 9 + hands.kick * 6;
  for (const [style, wide] of [
    [DARK ? '#000000aa' : '#ffffffcc', 5],
    [target ? PALETTE.red : tone(PALETTE.foreground, DARK ? '#ffffff' : '#000000', 0.4), 2],
  ]) {
    x.strokeStyle = x.fillStyle = style;
    x.lineWidth = wide;
    x.beginPath();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      x.moveTo(w / 2 + a * gap, h / 2 + b * gap);
      x.lineTo(w / 2 + a * (gap + 8), h / 2 + b * (gap + 8));
    }
    x.stroke();
    x.beginPath();
    x.arc(w / 2, h / 2, wide / 2, 0, 7);
    x.fill();
    if (!fine) continue;
    x.beginPath();
    x.arc(w / 2, h / 2, 7, 0, 7); // a ring: this would be the head, or the middle of the chest
    x.stroke();
  }
}

// Four strokes round the aim when a shot has hit: thick and in a ring for the head and the heart, thin for arms and legs.
function drawHit(x, w, h) {
  if (hud.hit > 0) {
    const d = 13 + (1 - hud.hit) * 5;
    const big = hud.hit > 1 ? 10 : 7;
    x.strokeStyle = hud.hit > 0.9 ? PALETTE.red : tone(PALETTE.foreground, '#ffffff', 0.5);
    const worth = WORTH[hud.part] ?? 1;
    x.lineWidth = worth > 1 ? 5 : worth < 1 ? 1.5 : 3;
    x.globalAlpha = Math.min(1, hud.hit * 1.5);
    x.beginPath();
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        x.moveTo(w / 2 + a * d, h / 2 + b * d);
        x.lineTo(w / 2 + a * (d + big), h / 2 + b * (d + big));
      }
    x.stroke();
    if (worth > 1) {
      x.beginPath();
      x.arc(w / 2, h / 2, d + big + 6, 0, 7);
      x.stroke();
    }
    x.globalAlpha = 1;
  }
}

// Marks for sounds, on a ring round the middle: above is ahead, below is behind. Near ones are bigger.
function drawMarks(dt, w, h, x) {
  const ring_ = Math.min(w, h) * 0.33;
  for (const m of marks) {
    m.left -= state === 'playing' ? dt : 0;
    const a = Math.atan2(m.z - view.z, m.x - view.x) - view.yaw;
    const d = Math.hypot(m.x - view.x, m.z - view.z);
    const size = clamp(24 - d * 0.55, 10, 22);
    drawMark(x, m, w / 2 + Math.sin(a) * ring_, h / 2 - Math.cos(a) * ring_, a, size, clamp((m.left / m.whole) * 2, 0, 1));
  }
  while (marks.length && marks[0].left <= 0) marks.shift();
  return ring_;
}

// An arc toward whoever hurt the player.
function drawHurtFrom(x, w, h, ring_) {
  if (hud.arrow > 0) {
    const a = Math.atan2(hud.from.z - view.z, hud.from.x - view.x) - view.yaw - Math.PI / 2;
    x.globalAlpha = Math.min(1, hud.arrow * 1.5);
    x.strokeStyle = PALETTE.red;
    x.lineWidth = 11;
    x.beginPath();
    x.arc(w / 2, h / 2, ring_ * 0.72, a - 0.34, a + 0.34);
    x.stroke();
    x.globalAlpha = 1;
  }
}

function drawHud(dt) {
  showPlates();
  showTools();
  showTip();
  showSaying(dt);
  const x = clock_;
  const w = innerWidth;
  const h = innerHeight;
  x.clearRect(0, 0, w, h);
  if (ended.sort) drawEnd(x, w, h);
  if (state !== 'playing' && state !== 'paused') return;
  if (chart) {
    drawChart(x, w, h);
    return;
  }
  hud.hit = Math.max(0, hud.hit - dt * 5);
  hud.hurt = Math.max(0, hud.hurt - dt * 2.2);
  hud.arrow = Math.max(0, hud.arrow - dt * 1.1);
  drawWound(x, w, h);
  drawAim(x, w, h);
  drawHit(x, w, h);
  const ring_ = drawMarks(dt, w, h, x);
  drawHurtFrom(x, w, h, ring_);
}

// The shape says what it was: a filled wedge for an attack about to come, an open eye for one that woke, strokes for
// something flying, two dots for steps, a gate for a door, a cross for one that fell.
function drawMark(x, mark, px, py, angle, size, strength) {
  if (strength <= 0) return;
  const ink = {
    warn: PALETTE.red,
    wake: DIP.yellow,
    throw: DIP.orange,
    door: PALETTE.blue,
    fall: PALETTE.foreground,
    step: PALETTE.foreground,
  }[mark.sort];
  x.save();
  x.translate(px, py);
  x.rotate(angle);
  x.globalAlpha = strength;
  for (const [style, wide] of [
    [DARK ? '#000000' : '#ffffff', 7],
    [ink, 3],
  ]) {
    x.strokeStyle = x.fillStyle = style;
    x.lineWidth = wide;
    x.lineJoin = 'round';
    x.beginPath();
    if (mark.sort === 'warn') {
      x.moveTo(0, -size);
      x.lineTo(size * 0.85, size * 0.6);
      x.lineTo(-size * 0.85, size * 0.6);
      x.closePath();
      x.fill();
      x.stroke();
    } else if (mark.sort === 'wake') {
      x.ellipse(0, 0, size * 0.95, size * 0.5, 0, 0, 7);
      x.stroke();
      x.beginPath();
      x.arc(0, 0, size * 0.2, 0, 7);
      x.fill();
    } else if (mark.sort === 'throw') {
      for (const i of [-0.5, 0, 0.5]) {
        x.moveTo(i * size, -size * 0.6);
        x.lineTo(i * size, size * (i ? 0.3 : 0.7));
      }
      x.stroke();
    } else if (mark.sort === 'step') {
      for (const i of [-1, 1]) {
        x.moveTo(i * size * 0.28 + size * 0.16, i * size * 0.3);
        x.arc(i * size * 0.28, i * size * 0.3, size * 0.16, 0, 7);
      }
      x.fill();
      x.stroke();
    } else if (mark.sort === 'door') {
      x.rect(-size * 0.55, -size * 0.7, size * 1.1, size * 1.4);
      x.moveTo(0, -size * 0.7);
      x.lineTo(0, size * 0.7);
      x.stroke();
    } else {
      x.moveTo(-size * 0.4, -size * 0.4);
      x.lineTo(size * 0.4, size * 0.4);
      x.moveTo(size * 0.4, -size * 0.4);
      x.lineTo(-size * 0.4, size * 0.4);
      x.stroke();
    }
  }
  x.restore();
}

// The chart: what has been seen, drawn like the punched card the mill weaves it from.
function drawChart(x, w, h) {
  x.fillStyle = `${NIGHT}f2`;
  x.fillRect(0, 0, w, h);
  const size = Math.floor(Math.min((w - 60) / level.w, (h - 190) / level.h));
  const ox = (w - size * level.w) / 2;
  const oy = 70;
  const seen = c => {
    const z = level.zone[c];
    return (
      z >= 0 &&
      (round.seen[z] ||
        (level.door[c] >= 0 &&
          !level.doors[level.door[c]].secret &&
          [1, -1, level.w, -level.w].some(d => level.zone[c + d] >= 0 && level.door[c + d] < 0 && round.seen[level.zone[c + d]])) ||
        (level.areas[level.letter[c]].machine &&
          [1, -1, level.w, -level.w, 2, -2].some(d => level.zone[c + d] >= 0 && round.seen[level.zone[c + d]])) ||
        (level.areas[level.letter[c]].window && round.seen[level.zone[c + 1]]))
    );
  };
  const ink = readable(PALETTE.foreground, NIGHT, 7);
  x.lineWidth = 2;
  for (let cell = 0; cell < level.n; cell++) {
    const cx = ox + (cell % level.w) * size;
    const cy = oy + Math.floor(cell / level.w) * size;
    if (level.solid[cell]) {
      x.fillStyle = tone(PALETTE.foreground, NIGHT, 0.86);
      x.beginPath();
      x.arc(cx + size / 2, cy + size / 2, size * 0.1, 0, 7);
      x.fill();
      continue;
    }
    if (!seen(cell)) continue;
    const a = level.areas[level.letter[cell]];
    const door = level.door[cell];
    x.fillStyle = tone(DIP[a.dye] ?? PALETTE.foreground, NIGHT, a.machine ? 0.45 : 0.72);
    x.fillRect(cx, cy, size + 0.5, size + 0.5);
    x.strokeStyle = ink;
    for (const [d, x0, y0, x1, y1] of [
      [1, 1, 0, 1, 1],
      [-1, 0, 0, 0, 1],
      [level.w, 0, 1, 1, 1],
      [-level.w, 0, 0, 1, 0],
    ])
      if (level.solid[cell + d]) {
        x.beginPath();
        x.moveTo(cx + x0 * size, cy + y0 * size);
        x.lineTo(cx + x1 * size, cy + y1 * size);
        x.stroke();
      }
    if (door >= 0) {
      const { kind, along } = level.doors[door];
      const card = CARDS.includes(kind);
      x.fillStyle = round.opening[door] ? tone(ink, NIGHT, 0.6) : card ? DIP[CARD_HUE[kind]] : ink;
      if (along === 'x') x.fillRect(cx + size * 0.35, cy, size * 0.3, size);
      else x.fillRect(cx, cy + size * 0.35, size, size * 0.3);
      if (card && !round.opening[door]) x.strokeRect(cx + 1, cy + 1, size - 2, size - 2);
    }
    if (level.exit[cell]) {
      x.fillStyle = PALETTE.green;
      x.fillRect(cx + 3, cy + 3, size - 6, size - 6);
    }
  }
  for (const g of round.goods)
    if (!g.gone && seen(cellOf(level, g.x, g.z))) {
      const card = g.sort === 'card';
      x.fillStyle = card ? DIP[CARD_HUE[g.what]] : ink;
      x.beginPath();
      x.arc(ox + (g.x / 2) * size, oy + (g.z / 2) * size, size * (card ? 0.42 : 0.15), 0, 7);
      x.fill();
    }
  x.save();
  x.translate(ox + (round.me.x / 2) * size, oy + (round.me.z / 2) * size);
  x.rotate(round.me.yaw);
  x.fillStyle = PALETTE.red;
  x.strokeStyle = ink;
  x.beginPath();
  x.moveTo(size * 0.85, 0);
  x.lineTo(-size * 0.55, size * 0.55);
  x.lineTo(-size * 0.25, 0);
  x.lineTo(-size * 0.55, -size * 0.55);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
  x.fillStyle = ink;
  x.textAlign = 'center';
  x.font = `26px ${FACE}`;
  x.fillText(local(level.name), w / 2, 46);
  x.font = `16px ${FACE}`;
  x.fillText(
    spoken('chartSays', { key: keyFor('chart'), n: level.zones.filter((z, i) => z.secret && !round.seen[i]).length }),
    w / 2,
    oy + size * level.h + 24,
  );
}

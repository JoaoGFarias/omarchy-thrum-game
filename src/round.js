// ---- A round: one level, played in fixed steps of a sixtieth of a second --------------------------------------------
// begin makes a round, step takes one step with what the player does and returns what happened. The same seed and the
// same input always give the same round. keep turns a round into plain data, resume takes it back after checking it.
import { cellOf } from './level.js';
import { walk, flood, clear, footing, AJAR } from './space.js';
import { KINDS, SKILL, EYE, HEARS, newFoe, notice, hurtMe, stepFoe, stepShots, makeRoom, turnTo } from './foes.js';
import { ARMS, START, HOLDS, GIVES, armOf, fire, onTarget, beyond } from './arms.js';

export const DT = 1 / 60;
export const SPEED = 10;
export const REACH = 2.6;
// How far up and down you can look, in radians. After SETTLE seconds without it, the game may look at the right height for you.
export const LOOK = 1.3;
export const SETTLE = 0.7;
export const IDLE = {
  ahead: 0,
  side: 0,
  turn: 0,
  spin: 0,
  rise: 0,
  tilt: 0,
  settle: false,
  fire: false,
  use: false,
  pick: 0,
  next: false,
  back: false,
};

// how: { skill: a place in SKILL, help: 0 to 3, auto: fire by itself when on a target, turn: speed of turning by key,
//   free: you aim up and down, and it counts which part you hit; without it the game aims at the chest }
// gear: { arms, ammo, pad } brought along from the level before.
export function begin(level, how, seed) {
  const { x, y, z, yaw } = level.start;
  const rules = { skill: 1, help: 2, auto: false, turn: 1, free: false, gear: null, ...how };
  const { gear } = rules;
  const there = o => o.from <= SKILL[rules.skill].crew;
  const round = {
    level,
    id: level.id,
    how: rules,
    t: 0,
    tick: 0,
    seed: seed >>> 0,
    over: null,
    by: null,
    noise: false,
    starts: [],
    me: {
      x,
      y,
      z,
      yaw,
      pitch: 0,
      level: 0,
      lift: 0,
      chosen: false,
      r: 0.36,
      vx: 0,
      vz: 0,
      spin: 0,
      held: 0,
      hp: 100,
      pad: gear?.pad ?? 0,
      cards: [],
      arms: [...(gear?.arms ?? [0, 1])],
      arm: 1,
      cool: 0,
      swap: 0,
      whirl: 0,
      dry: false,
      ammo: Object.fromEntries(Object.entries(START).map(([k, n]) => [k, Math.max(n, gear?.ammo[k] ?? 0)])),
    },
    doors: level.doors.map(() => 0),
    opening: level.doors.map(() => false),
    shots: [],
    fired: level.events.map(() => false),
    seen: level.zones.map(() => false),
    found: 0,
    drained: [],
    foes: level.foes.filter(there).map(newFoe),
    goods: level.goods.filter(there).map((g, i) => ({ id: i, sort: g.sort, what: g.what, x: g.x, y: g.y, z: g.z, gone: false })),
    tally: { shots: 0, good: 0, hits: 0, fine: 0, kills: 0, hurt: 0, goods: 0 },
  };
  mapped(round);
  return round;
}

// What isn't kept, because it follows from the rest: the map to the player.
const MAPS = new WeakMap();
function mapped(round) {
  // Doors never shut again, so how many are open says which.
  // Stryker disable EqualityOperator: counting the shut ones would do as well
  const { level, me } = round;
  const open = round.doors.filter(d => d >= AJAR).length;
  const stand = footing(level, round.doors, me.x, me.z);
  const kept = MAPS.get(round) ?? { map: new Uint16Array(level.n) };
  // Stryker restore EqualityOperator
  // Stryker disable ConditionalExpression,CallExpression,ObjectLiteral: without it the same map is worked out again and again
  if (kept.here !== stand || kept.open !== open) {
    flood(level, round.doors, stand, false, kept.map);
    Object.assign(kept, { here: stand, open });
    MAPS.set(round, kept);
  }
  // Stryker restore ConditionalExpression,CallExpression,ObjectLiteral
  round.map = kept.map;
}

function look(round, out) {
  mapped(round);
  const { level, me } = round;
  const here = cellOf(level, me.x, me.z);
  const zone = level.zone[here];
  if (!round.seen[zone]) {
    round.seen[zone] = true;
    if (level.zones[zone].secret) {
      round.found++;
      out.push({ type: 'secret', x: me.x, y: me.y, z: me.z });
    }
  }
  happen(round, 'enter', level.letter[here], out);
}

function happen(round, cause, what, out) {
  round.level.events.forEach((event, i) => {
    if (round.fired[i] || event.when[cause] !== what) return;
    round.fired[i] = true;
    for (const act of event.then) {
      round.level.doors.forEach((door, k) => {
        if (door.letter === act.open) openDoor(round, k, out);
      });
      for (const f of round.foes) if (round.level.letter[cellOf(round.level, f.x, f.z)] === act.wake) notice(f, out, 0.6);
      if (act.drain && !round.drained.includes(act.drain)) {
        round.drained.push(act.drain);
        out.push({ type: 'drain', letter: act.drain, x: round.me.x, y: round.me.y, z: round.me.z });
      }
      if (act.say) out.push({ type: 'say', text: act.say, x: round.me.x, y: round.me.y, z: round.me.z });
    }
  });
}

const middle = (round, door) => {
  const { cells } = round.level.doors[door];
  const sum = cells.reduce(([x, z], c) => [x + (c % round.level.w) + 0.5, z + Math.floor(c / round.level.w) + 0.5], [0, 0]);
  return { x: (sum[0] / cells.length) * 2, z: (sum[1] / cells.length) * 2, y: round.level.floor[cells[0]] };
};

function openDoor(round, k, out) {
  if (round.opening[k]) return;
  round.opening[k] = true;
  out.push({ type: 'door', door: k, kind: round.level.doors[k].kind, secret: round.level.doors[k].secret, ...middle(round, k) });
  happen(round, 'open', round.level.doors[k].letter, out);
}

// The door in front of the player, near enough to be used and not yet opening: its number, or -1.
export function doorAhead(round) {
  const { me, level } = round;
  let best = -1;
  let near = REACH;
  level.doors.forEach((door, k) => {
    if (round.opening[k]) return;
    for (const c of door.cells) {
      const x = ((c % level.w) + 0.5) * 2;
      const z = (Math.floor(c / level.w) + 0.5) * 2;
      const d = Math.hypot(x - me.x, z - me.z);
      // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
      if (d < near && Math.abs(level.floor[c] - me.y) < 1 && Math.abs(turnTo(me.yaw, Math.atan2(z - me.z, x - me.x))) < 1.05) {
        near = d;
        best = k;
      }
    }
  });
  // Stryker restore EqualityOperator
  return best;
}

function use(round, out) {
  const k = doorAhead(round);
  if (k < 0) return;
  const { kind } = round.level.doors[k];
  if (kind === 'plain' || round.me.cards.includes(kind)) openDoor(round, k, out);
  else out.push({ type: 'locked', door: k, kind, ...middle(round, k) });
}

function take(round, out) {
  const { me } = round;
  for (const good of round.goods) {
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (good.gone || Math.hypot(good.x - me.x, good.z - me.z) > 1.1 || Math.abs(good.y - me.y) > 1) continue;
    // Stryker restore EqualityOperator
    const { what } = good;
    if (good.sort === 'card') me.cards.push(what);
    else if (good.sort === 'weapon') {
      const n = armOf(what);
      const { uses } = ARMS[n];
      if (!me.arms.includes(n)) {
        me.arms.push(n);
        me.arms.sort();
        swap(round, n, out);
      }
      me.ammo[uses] = Math.min(HOLDS[uses], me.ammo[uses] + GIVES[uses]);
    } else if (what in HOLDS) {
      if (me.ammo[what] >= HOLDS[what]) continue;
      me.ammo[what] = Math.min(HOLDS[what], me.ammo[what] + GIVES[what]);
    } else {
      const part = what === 'padding' ? 'pad' : 'hp';
      if (me[part] >= 100) continue;
      me[part] = Math.min(100, me[part] + GIVES[what]);
    }
    good.gone = true;
    round.tally.goods++;
    out.push({ type: 'take', sort: good.sort, what, x: good.x, y: good.y, z: good.z });
    happen(round, 'take', what, out);
  }
}

function swap(round, n, out) {
  const { me } = round;
  if (n === me.arm || !me.arms.includes(n)) return;
  me.arm = n;
  me.cool = Math.max(me.cool, 0.22);
  me.dry = false;
  out.push({ type: 'swap', arm: ARMS[n].id, x: me.x, y: me.y, z: me.z });
}

// Looking up and down. By key it starts slowly, like turning. Whoever plays without a mouse has no hand free for it all the time:
// then, with any aim help, the view settles by itself on the middle of a foe, and level when there is none. Where the player has
// put it on a foe, on the head for instance, it stays for as long as it is on that height.
function lookUp(round, input, target) {
  const { me, how } = round;
  const moved = input.rise !== 0 || input.tilt !== 0;
  me.level = moved ? 0 : me.level + DT;
  if (moved) me.chosen = true;
  me.lift = input.rise === 0 ? 0 : me.lift + DT;
  me.pitch += input.tilt + input.rise * (0.7 + 1.1 * Math.min(1, me.lift / 0.28)) * how.turn * DT;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (input.settle && how.help && me.level > SETTLE) {
    // Stryker restore EqualityOperator
    const d = target && Math.hypot(target.x - me.x, target.z - me.z);
    if (!target || beyond(me, target, d)) me.chosen = false;
    const want = me.chosen ? me.pitch : target ? Math.atan2(target.y + KINDS[target.kind].tall * 0.5 - me.y - EYE, d) : 0;
    me.pitch += (want - me.pitch) * (1 - Math.exp(-DT * 7));
  }
  me.pitch = Math.max(-LOOK, Math.min(LOOK, me.pitch));
}

export function step(round, input) {
  const out = [];
  const { me, level, how } = round;
  if (round.over) return out;
  round.t += DT;
  round.tick++;
  round.noise = false;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  round.starts = round.starts.filter(t => round.t - t < 0.5);

  // Stryker restore EqualityOperator
  // Turning by key starts slowly, for aiming, and speeds up; it slows down over a foe as well.
  const target = onTarget(round, undefined, true);
  const held = input.turn !== 0;
  me.held = held ? me.held + DT : 0;
  const want = input.turn * (1.7 + 2.3 * Math.min(1, me.held / 0.28)) * how.turn * (target ? 1 - 0.16 * how.help : 1);
  me.spin += (want - me.spin) * (1 - Math.exp(-DT * 28));
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (!held && Math.abs(me.spin) < 0.01) me.spin = 0;
  // Stryker restore EqualityOperator
  if (input.back && !me.whirl) me.whirl = Math.PI;
  const whirl = Math.min(me.whirl, (Math.PI * DT) / 0.16);
  me.whirl -= whirl;
  me.yaw = turnTo(0, me.yaw + me.spin * DT + input.spin + whirl);

  if (how.free) lookUp(round, input, target);

  // Walking: full speed at once in every direction, and no faster slantwise.
  const len = Math.max(1, Math.hypot(input.ahead, input.side));
  const c = Math.cos(me.yaw);
  const s = Math.sin(me.yaw);
  const vx = ((c * input.ahead - s * input.side) / len) * SPEED;
  const vz = ((s * input.ahead + c * input.side) / len) * SPEED;
  const k = 1 - Math.exp(-DT * 20);
  me.vx += (vx - me.vx) * k;
  me.vz += (vz - me.vz) * k;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (Math.hypot(me.vx, me.vz) > 0.02) walk(level, round.doors, me, me.vx * DT, me.vz * DT, DT);
  else {
    me.vx = me.vz = 0;
    walk(level, round.doors, me, 0, 0, DT);
  }

  // Stryker restore EqualityOperator
  swap(round, input.pick - 1, out);
  if (input.next) swap(round, me.arms[(me.arms.indexOf(me.arm) + 1) % me.arms.length], out);
  if (input.use) use(round, out);
  me.cool -= DT;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (
    input.fire ||
    (how.auto &&
      target &&
      (!how.free || onTarget(round)) &&
      (!ARMS[me.arm].reach || Math.hypot(target.x - me.x, target.z - me.z) < ARMS[me.arm].reach - 0.3))
  )
    fire(round, out);
  else me.dry = false;
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (me.cool < 0) me.cool = 0;
  // Stryker restore EqualityOperator
  take(round, out);
  round.opening.forEach((moving, i) => {
    if (moving) round.doors[i] = Math.min(1, round.doors[i] + DT / 0.45);
  });
  look(round, out);

  if (round.noise) {
    const heard = flood(level, round.doors, footing(level, round.doors, me.x, me.z), true);
    for (const f of round.foes) if (heard[cellOf(level, f.x, f.z)] <= HEARS) notice(f, out, 0.7 + (f.id % 5) * 0.15);
  }
  for (const f of round.foes) stepFoe(round, f, DT, out);
  stepShots(round, DT, out);
  makeRoom(round, DT);
  // Scalding dye, twice a second, until it is let out. And what the level does when somebody is half beaten, or falls.
  const letter = level.letter[cellOf(level, me.x, me.z)];
  const { harm } = level.areas[letter];
  if (harm && !round.drained.includes(letter) && round.tick % 30 === 0) hurtMe(round, harm / 2, me, 'dye', out);
  for (const e of [...out])
    if (e.type === 'kill') {
      happen(round, 'half', e.kind, out);
      happen(round, 'dead', e.kind, out);
    } else if (e.type === 'hit' && round.foes[e.id].hp * 2 < KINDS[e.kind].hp) happen(round, 'half', e.kind, out);
  if (!round.over && level.exit[cellOf(level, me.x, me.z)]) {
    round.over = 'won';
    out.push({ type: 'won', x: me.x, y: me.y, z: me.z });
  }
  return out;
}

// What a player would want to know, for the text that is read out: foes in sight, doors and goods near, by direction.
export function around(round) {
  const { me, level } = round;
  const from = { x: me.x, y: me.y + EYE, z: me.z };
  const zone = level.zone[cellOf(level, me.x, me.z)];
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  const side = o => {
    const a = turnTo(me.yaw, Math.atan2(o.z - me.z, o.x - me.x));
    return Math.abs(a) < 0.79 ? 'ahead' : Math.abs(a) > 2.36 ? 'behind' : a > 0 ? 'right' : 'left';
  };
  const seen = o => clear(level, round.doors, from, { x: o.x, y: o.y + 1, z: o.z });
  // Stryker restore EqualityOperator
  const spot = (what, o) => ({ what, side: side(o), far: Math.round(Math.hypot(o.x - me.x, o.z - me.z)) });
  const near = (a, b) => a.far - b.far;
  return {
    letter: level.letter[cellOf(level, me.x, me.z)],
    hp: me.hp,
    pad: me.pad,
    cards: me.cards,
    arm: ARMS[me.arm].id,
    ammo: me.ammo[ARMS[me.arm].uses],
    foes: round.foes
      .filter(f => f.mode !== 'dead' && seen(f))
      .map(f => spot(f.kind, f))
      .sort(near),
    goods: round.goods
      .filter(g => !g.gone && seen(g))
      .map(g => spot(g.what, g))
      .sort(near),
    // Stryker disable ArithmeticOperator: the four sides are the same ones backwards
    doors: level.doors
      .map((door, k) => ({ ...spot(door.kind, middle(round, k)), door, open: round.opening[k] }))
      .filter(({ door }) => !door.secret && door.cells.some(c => [1, -1, level.w, -level.w].some(d => level.zone[c + d] === zone)))
      .map(({ what, side: s, far, open }) => ({ what, side: s, far, open }))
      .sort(near),
  };
}

// Stryker restore ArithmeticOperator
export const keep = round => JSON.parse(JSON.stringify({ ...round, level: undefined, map: undefined }));
// Takes a kept round back, or null if anything about it can't be: it may be old, cut off or changed by hand.
export function resume(level, kept) {
  try {
    if (kept.id !== level.id || kept.over !== null) return null;
    // Rounds kept by an older version know nothing of looking up and down.
    const data = {
      ...kept,
      how: { free: false, ...kept.how },
      me: { pitch: 0, level: 0, lift: 0, chosen: false, ...kept.me },
      tally: { fine: 0, ...kept.tally },
    };
    const fresh = begin(level, data.how, data.seed);
    const same = (a, b) => {
      if (a === null) return true;
      if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return false;
      if (typeof a === 'number') return Number.isFinite(b);
      return typeof a !== 'object' || Array.isArray(a) || Object.keys(a).every(key => key in b && same(a[key], b[key]));
    };
    for (const key of ['doors', 'opening', 'fired', 'seen', 'foes', 'goods'])
      if (data[key].length !== fresh[key].length || !data[key].every((v, i) => same(fresh[key][i], v))) return null;
    if (!same({ ...fresh, level: 0, map: 0 }, { ...data, level: 0, map: 0 })) return null;
    const { me } = data;
    const here = b => {
      const c = cellOf(level, b.x, b.z);
      return level.solid[c] === 0;
    };
    if (
      !here(me) ||
      me.hp <= 0 ||
      me.hp > 100 ||
      !me.arms.includes(me.arm) ||
      me.arms.some(a => !ARMS[a]) ||
      !data.foes.every(f => here(f) && KINDS[f.kind] && f.foe < data.foes.length) ||
      !data.shots.every(s => here(s) && data.foes[s.by])
    )
      return null;
    const r = { ...structuredClone(data), level };
    mapped(r);
    return r;
  } catch {
    return null;
  }
}

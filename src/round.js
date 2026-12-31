// ---- A round: one level, played in fixed steps of a sixtieth of a second --------------------------------------------
// begin makes a round, step takes one step with what the player does and returns what happened. The same seed and the
// same input always give the same round. keep turns a round into plain data, resume takes it back after checking it.
import { cellOf } from './level.js';
import { walk, flood, clear, footing, AJAR } from './space.js';
import { KINDS, EYE, HEARS, newFoe, notice, hurtMe, stepFoe, stepShots, makeRoom, turnTo } from './foes.js';
import { ARMS, START, HOLDS, GIVES, armOf, fire, onTarget } from './arms.js';

export const DT = 1 / 60;
export const SPEED = 10;
export const REACH = 2.6;
export const IDLE = { ahead: 0, side: 0, turn: 0, spin: 0, fire: false, use: false, pick: 0, next: false, back: false };

// how: { skill: 0 to 2, help: 0 to 3, auto: fire by itself when on a target, turn: speed of turning by key }
// gear: { arms, ammo, pad } brought along from the level before.
export function begin(level, how, seed) {
  const { x, y, z, yaw } = level.start;
  const rules = { skill: 1, help: 2, auto: false, turn: 1, gear: null, ...how };
  const { gear } = rules;
  const there = o => o.from <= rules.skill;
  const r = {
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
    tally: { shots: 0, good: 0, hits: 0, kills: 0, hurt: 0, goods: 0 },
  };
  mapped(r);
  return r;
}

// What isn't kept, because it follows from the rest: the map to the player.
const MAPS = new WeakMap();
function mapped(r) {
  // Doors never shut again, so how many are open says which.
  // Stryker disable EqualityOperator: counting the shut ones would do as well
  const { level, me } = r;
  const open = r.doors.filter(d => d >= AJAR).length;
  const stand = footing(level, r.doors, me.x, me.z);
  const kept = MAPS.get(r) ?? { map: new Uint16Array(level.n) };
  // Stryker restore EqualityOperator
  // Stryker disable ConditionalExpression,CallExpression,ObjectLiteral: without it the same map is worked out again and again
  if (kept.here !== stand || kept.open !== open) {
    flood(level, r.doors, stand, false, kept.map);
    Object.assign(kept, { here: stand, open });
    MAPS.set(r, kept);
  }
  // Stryker restore ConditionalExpression,CallExpression,ObjectLiteral
  r.map = kept.map;
}

function look(r, out) {
  mapped(r);
  const { level, me } = r;
  const here = cellOf(level, me.x, me.z);
  const zone = level.zone[here];
  if (!r.seen[zone]) {
    r.seen[zone] = true;
    if (level.zones[zone].secret) {
      r.found++;
      out.push({ type: 'secret', x: me.x, y: me.y, z: me.z });
    }
  }
  happen(r, 'enter', level.letter[here], out);
}

function happen(r, cause, what, out) {
  r.level.events.forEach((event, i) => {
    if (r.fired[i] || event.when[cause] !== what) return;
    r.fired[i] = true;
    for (const act of event.then) {
      r.level.doors.forEach((door, k) => {
        if (door.letter === act.open) openDoor(r, k, out);
      });
      for (const f of r.foes) if (r.level.letter[cellOf(r.level, f.x, f.z)] === act.wake) notice(f, out, 0.6);
      if (act.drain && !r.drained.includes(act.drain)) {
        r.drained.push(act.drain);
        out.push({ type: 'drain', letter: act.drain, x: r.me.x, y: r.me.y, z: r.me.z });
      }
      if (act.say) out.push({ type: 'say', text: act.say, x: r.me.x, y: r.me.y, z: r.me.z });
    }
  });
}

const middle = (r, door) => {
  const { cells } = r.level.doors[door];
  const sum = cells.reduce(([x, z], c) => [x + (c % r.level.w) + 0.5, z + Math.floor(c / r.level.w) + 0.5], [0, 0]);
  return { x: (sum[0] / cells.length) * 2, z: (sum[1] / cells.length) * 2, y: r.level.floor[cells[0]] };
};

function openDoor(r, k, out) {
  if (r.opening[k]) return;
  r.opening[k] = true;
  out.push({ type: 'door', door: k, kind: r.level.doors[k].kind, secret: r.level.doors[k].secret, ...middle(r, k) });
  happen(r, 'open', r.level.doors[k].letter, out);
}

// The door in front of the player, near enough to be used and not yet opening: its number, or -1.
export function doorAhead(r) {
  const { me, level } = r;
  let best = -1;
  let near = REACH;
  level.doors.forEach((door, k) => {
    if (r.opening[k]) return;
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

function use(r, out) {
  const k = doorAhead(r);
  if (k < 0) return;
  const { kind } = r.level.doors[k];
  if (kind === 'plain' || r.me.cards.includes(kind)) openDoor(r, k, out);
  else out.push({ type: 'locked', door: k, kind, ...middle(r, k) });
}

function take(r, out) {
  const { me } = r;
  for (const g of r.goods) {
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (g.gone || Math.hypot(g.x - me.x, g.z - me.z) > 1.1 || Math.abs(g.y - me.y) > 1) continue;
    // Stryker restore EqualityOperator
    const { what } = g;
    if (g.sort === 'card') me.cards.push(what);
    else if (g.sort === 'weapon') {
      const n = armOf(what);
      const { uses } = ARMS[n];
      if (!me.arms.includes(n)) {
        me.arms.push(n);
        me.arms.sort();
        swap(r, n, out);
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
    g.gone = true;
    r.tally.goods++;
    out.push({ type: 'take', sort: g.sort, what, x: g.x, y: g.y, z: g.z });
    happen(r, 'take', what, out);
  }
}

function swap(r, n, out) {
  const { me } = r;
  if (n === me.arm || !me.arms.includes(n)) return;
  me.arm = n;
  me.cool = Math.max(me.cool, 0.22);
  me.dry = false;
  out.push({ type: 'swap', arm: ARMS[n].id, x: me.x, y: me.y, z: me.z });
}

export function step(r, input) {
  const out = [];
  const { me, level, how } = r;
  if (r.over) return out;
  r.t += DT;
  r.tick++;
  r.noise = false;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  r.starts = r.starts.filter(t => r.t - t < 0.5);

  // Stryker restore EqualityOperator
  // Turning by key starts slowly, for aiming, and speeds up; it slows down over a foe as well.
  const target = onTarget(r);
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
  if (Math.hypot(me.vx, me.vz) > 0.02) walk(level, r.doors, me, me.vx * DT, me.vz * DT, DT);
  else {
    me.vx = me.vz = 0;
    walk(level, r.doors, me, 0, 0, DT);
  }

  // Stryker restore EqualityOperator
  swap(r, input.pick - 1, out);
  if (input.next) swap(r, me.arms[(me.arms.indexOf(me.arm) + 1) % me.arms.length], out);
  if (input.use) use(r, out);
  me.cool -= DT;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (
    input.fire ||
    (how.auto && target && (!ARMS[me.arm].reach || Math.hypot(target.x - me.x, target.z - me.z) < ARMS[me.arm].reach - 0.3))
  )
    fire(r, out);
  else me.dry = false;
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (me.cool < 0) me.cool = 0;
  // Stryker restore EqualityOperator
  take(r, out);
  r.opening.forEach((moving, i) => {
    if (moving) r.doors[i] = Math.min(1, r.doors[i] + DT / 0.45);
  });
  look(r, out);

  if (r.noise) {
    const heard = flood(level, r.doors, footing(level, r.doors, me.x, me.z), true);
    for (const f of r.foes) if (heard[cellOf(level, f.x, f.z)] <= HEARS) notice(f, out, 0.7 + (f.id % 5) * 0.15);
  }
  for (const f of r.foes) stepFoe(r, f, DT, out);
  stepShots(r, DT, out);
  makeRoom(r, DT);
  // Scalding dye, twice a second, until it is let out. And what the level does when somebody is half beaten, or falls.
  const letter = level.letter[cellOf(level, me.x, me.z)];
  const { harm } = level.areas[letter];
  if (harm && !r.drained.includes(letter) && r.tick % 30 === 0) hurtMe(r, harm / 2, me, 'dye', out);
  for (const e of [...out])
    if (e.type === 'kill') {
      happen(r, 'half', e.kind, out);
      happen(r, 'dead', e.kind, out);
    } else if (e.type === 'hit' && r.foes[e.id].hp * 2 < KINDS[e.kind].hp) happen(r, 'half', e.kind, out);
  if (!r.over && level.exit[cellOf(level, me.x, me.z)]) {
    r.over = 'won';
    out.push({ type: 'won', x: me.x, y: me.y, z: me.z });
  }
  return out;
}

// What a player would want to know, for the text that is read out: foes in sight, doors and goods near, by direction.
export function around(r) {
  const { me, level } = r;
  const from = { x: me.x, y: me.y + EYE, z: me.z };
  const zone = level.zone[cellOf(level, me.x, me.z)];
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  const side = o => {
    const a = turnTo(me.yaw, Math.atan2(o.z - me.z, o.x - me.x));
    return Math.abs(a) < 0.79 ? 'ahead' : Math.abs(a) > 2.36 ? 'behind' : a > 0 ? 'right' : 'left';
  };
  const seen = o => clear(level, r.doors, from, { x: o.x, y: o.y + 1, z: o.z });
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
    foes: r.foes
      .filter(f => f.mode !== 'dead' && seen(f))
      .map(f => spot(f.kind, f))
      .sort(near),
    goods: r.goods
      .filter(g => !g.gone && seen(g))
      .map(g => spot(g.what, g))
      .sort(near),
    // Stryker disable ArithmeticOperator: the four sides are the same ones backwards
    doors: level.doors
      .map((door, k) => ({ ...spot(door.kind, middle(r, k)), door, open: r.opening[k] }))
      .filter(({ door }) => !door.secret && door.cells.some(c => [1, -1, level.w, -level.w].some(d => level.zone[c + d] === zone)))
      .map(({ what, side: s, far, open }) => ({ what, side: s, far, open }))
      .sort(near),
  };
}

// Stryker restore ArithmeticOperator
export const keep = r => JSON.parse(JSON.stringify({ ...r, level: undefined, map: undefined }));
// Takes a kept round back, or null if anything about it can't be: it may be old, cut off or changed by hand.
export function resume(level, data) {
  try {
    if (data.id !== level.id || data.over !== null) return null;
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

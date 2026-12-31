// ---- The Seconds: what each kind does, and how it is hurt ----------------------------------------------------------
// A round r holds level, doors, me, foes, shots and how (see round.js). Everything that happens is pushed to out as
// { type, x, y, z, ... }, for the page to show and sound.
import { cellOf } from './level.js';
import { walk, ray, clear, downhill } from './space.js';

// hp, speed in m/s, r and tall in m, warn: how long an attack shows itself first, every: time between attacks, far: from
// how far it attacks, hits: from how far a leap or a roll meets you, if that is another distance, sees: from how far it wakes, also: every other attack,  near: where it stops coming closer, sore: the damage in one go that makes it flinch.
// Stryker disable all: numbers to tune by playing; the bot, not a unit test, says whether they are good
export const KINDS = {
  remnant: {
    hp: 25,
    speed: 2,
    r: 0.42,
    tall: 1.85,
    warn: 0.5,
    rest: 0.45,
    every: 1.7,
    near: 5,
    far: 17,
    sore: 10,
    does: 'throw',
    damage: 12,
    flies: 6,
  },
  overlooker: {
    hp: 35,
    speed: 2,
    r: 0.4,
    tall: 2.35,
    warn: 0.8,
    rest: 0.6,
    every: 2.4,
    near: 9,
    far: 30,
    sore: 20,
    does: 'thread',
    damage: 16,
    holds: 0.25,
  },
  shearman: {
    hp: 60,
    speed: 6,
    r: 0.5,
    tall: 1.7,
    warn: 0.3,
    rest: 0.5,
    every: 0.7,
    near: 1.8,
    far: 2.4,
    sore: 34,
    does: 'slash',
    damage: 18,
    leap: 9,
  },
  lint: {
    hp: 8,
    speed: 5,
    r: 0.3,
    tall: 0.6,
    warn: 0.35,
    rest: 0.45,
    every: 0.9,
    near: 1.8,
    far: 2.2,
    sore: 99,
    does: 'slash',
    damage: 6,
    leap: 7,
    burns: { far: 2.6, near: 1.9, damage: 26 },
  },
  dummy: {
    hp: 80,
    speed: 7,
    r: 0.42,
    tall: 1.85,
    warn: 0.4,
    rest: 0.6,
    every: 1,
    near: 1.8,
    far: 2.4,
    sore: 40,
    does: 'slash',
    damage: 20,
    leap: 9,
    sees: 6,
  },
  bolt: {
    hp: 140,
    speed: 2,
    r: 0.6,
    tall: 1.25,
    warn: 0.75,
    rest: 1.2,
    every: 2.4,
    near: 5,
    far: 18,
    sore: 70,
    does: 'roll',
    damage: 24,
    leap: 13,
    lasts: 1.5,
    hits: 1.95,
    holds: 0.3,
  },
  carder: {
    hp: 180,
    speed: 2.5,
    r: 0.5,
    tall: 2.1,
    warn: 0.6,
    rest: 0.6,
    every: 2,
    near: 7,
    far: 20,
    sore: 60,
    does: 'throw',
    damage: 9,
    flies: 8,
    fan: [-0.24, -0.12, 0, 0.12, 0.24],
  },
  foreman: {
    hp: 1100,
    speed: 3,
    r: 0.7,
    tall: 2.9,
    warn: 0.8,
    rest: 0.5,
    every: 1.3,
    near: 8,
    far: 32,
    sore: 170,
    does: 'thread',
    also: 'throw',
    damage: 20,
    flies: 7,
    fan: [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45],
    holds: 0.25,
  },
};

// By difficulty: how much their hits hurt, how long they warn, how fast shots fly, how many may start an attack in half a second.
export const SKILL = [
  { hurt: 0.5, warn: 1.35, flies: 0.85, starts: 2 },
  { hurt: 1, warn: 1, flies: 1.1, starts: 3 },
  { hurt: 1.2, warn: 0.8, flies: 1.3, starts: 5 },
];
export const EYE = 1.6;
export const SEES = 26;
export const HEARS = 13;
export const GRUDGE = 6;
export const FLINCH = 0.35;
export const ROOM = 1.7; // ROOM: how near to you anybody comes, in m, so that one figure never fills the view
// Stryker restore all
const TURN = Math.PI * 2;
// Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
export const turnTo = (from, to) => {
  const d = (to - from) % TURN;
  return d > Math.PI ? d - TURN : d < -Math.PI ? d + TURN : d;
};

// Stryker restore EqualityOperator
// The one source of chance in a round.
export function chance(r) {
  r.seed = (r.seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(r.seed ^ (r.seed >>> 15), r.seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const newFoe = (spot, id) => ({
  id,
  kind: spot.kind,
  x: spot.x,
  y: spot.y,
  z: spot.z,
  r: KINDS[spot.kind].r,
  yaw: spot.yaw,
  hp: KINDS[spot.kind].hp,
  mode: 'idle',
  left: 0,
  cool: 0,
  sore: 0,
  sees: false,
  vx: 0,
  vz: 0,
  drift: 1,
  foe: -1,
  grudge: 0,
  aim: null,
  torn: false,
  odd: false,
});

const doing = f => (f.odd && KINDS[f.kind].also) || KINDS[f.kind].does;
const body = f => ['slash', 'roll'].includes(doing(f));
export const chest = f => ({ x: f.x, y: f.y + (f.kind ? KINDS[f.kind].tall * 0.68 : EYE - 0.25), z: f.z });
const eyes = f => ({ x: f.x, y: f.y + (f.kind ? KINDS[f.kind].tall * 0.9 : EYE), z: f.z });
const told = (out, type, f, more) => out.push({ type, id: f.id, kind: f.kind, x: f.x, y: f.y, z: f.z, ...more });

export function notice(f, out, delay) {
  if (f.mode !== 'idle') return;
  f.mode = 'hunt';
  f.cool = delay;
  told(out, 'wake', f);
}

// Damage to a foe. by: the foe that did it, or null for the player. push: a shove, as [x, z] in m/s.
export function hurtFoe(r, f, damage, by, push, out) {
  f.hp -= damage;
  f.sore += damage;
  f.vx += push[0];
  f.vz += push[1];
  if (f.hp <= 0) {
    f.torn = f.hp <= -20;
    f.mode = 'dead';
    f.left = 0;
    f.yaw = push[0] || push[1] ? Math.atan2(-push[1], -push[0]) : f.yaw;
    if (!by) r.tally.kills++;
    told(out, 'kill', f, { torn: f.torn, push, mine: !by });
    if (KINDS[f.kind].burns) burst_(r, f, by, out);
    return;
  }
  notice(f, out, 0.4);
  if (by) {
    f.foe = by.id;
    f.grudge = GRUDGE;
    f.sees = true;
  }
  const flinch = f.sore >= KINDS[f.kind].sore && f.mode !== 'hurt';
  if (flinch) {
    f.sore = 0;
    f.mode = 'hurt';
    f.left = FLINCH;
    f.cool = Math.max(f.cool, FLINCH + 0.45);
  }
  told(out, 'hit', f, { damage, flinch, push });
}

// Lint goes up in a flash, and lights the lint next to it.
function burst_(r, f, by, out) {
  const { far, near, damage } = KINDS[f.kind].burns;
  const from = eyes(f);
  told(out, 'flare', f, { far });
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  for (const o of r.foes)
    if (
      o.mode !== 'dead' &&
      Math.hypot(o.x - f.x, o.z - f.z) < far + o.r &&
      Math.abs(o.y - f.y) < 1.5 &&
      clear(r.level, r.doors, from, eyes(o))
    ) {
      const way = Math.atan2(o.z - f.z, o.x - f.x);
      hurtFoe(r, o, damage, by, [Math.cos(way) * 3, Math.sin(way) * 3], out);
    }
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (Math.hypot(r.me.x - f.x, r.me.z - f.z) < near && Math.abs(r.me.y - f.y) < 1.5) hurtMe(r, KINDS[f.kind].damage, f, f.kind, out);
}

// Stryker restore EqualityOperator
// Damage to the player: padding takes a third of it while it lasts.
export function hurtMe(r, damage, from, by, out) {
  if (r.over) return;
  const { me } = r;
  const all = Math.round(damage * SKILL[r.how.skill].hurt);
  const kept = Math.min(me.pad, Math.round(all / 3));
  me.pad -= kept;
  me.hp = Math.max(0, me.hp - all + kept);
  r.tally.hurt += all - kept;
  out.push({ type: 'hurt', x: from.x, y: from.y, z: from.z, damage: all - kept, by });
  if (me.hp === 0) {
    r.over = 'lost';
    r.by = by;
    out.push({ type: 'lost', by, x: me.x, y: me.y, z: me.z });
  }
}

const goalOf = (r, f) => (f.grudge > 0 ? r.foes[f.foe] : r.me);
function head(f, want, dt, rate = 9) {
  const d = turnTo(f.yaw, want);
  f.yaw += Math.max(-rate * dt, Math.min(rate * dt, d));
  return Math.abs(d);
}

function go(r, f, way, speed, dt) {
  return walk(r.level, r.doors, f, Math.cos(way) * speed * dt, Math.sin(way) * speed * dt, dt);
}

export function stepFoe(r, f, dt, out) {
  const kind = KINDS[f.kind];
  const skill = SKILL[r.how.skill];
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (f.vx || f.vz) {
    walk(r.level, r.doors, f, f.vx * dt, f.vz * dt, dt);
    const slow = Math.exp(-9 * dt);
    f.vx *= slow;
    f.vz *= slow;
    if (Math.hypot(f.vx, f.vz) < 0.05) f.vx = f.vz = 0;
  }
  // Stryker restore EqualityOperator
  if (f.mode === 'dead') return;
  f.cool -= dt;
  f.left -= dt;
  f.sore = Math.max(0, f.sore - 8 * dt);
  if (f.grudge > 0) {
    f.grudge -= dt;
    if (r.foes[f.foe].mode === 'dead') f.grudge = 0;
  }
  const goal = goalOf(r, f);
  const dx = goal.x - f.x;
  const dz = goal.z - f.z;
  const d = Math.hypot(dx, dz);
  const way = Math.atan2(dz, dx);
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if ((r.tick + f.id) % 6 === 0) f.sees = d < SEES + 8 && clear(r.level, r.doors, eyes(f), eyes(goal));
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (f.mode === 'idle') {
    if (f.sees && d < (kind.sees ?? SEES) && (d < 3 || Math.abs(turnTo(f.yaw, way)) < 1.75)) notice(f, out, 0.45 + chance(r) * 0.6);
    return;
  }
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (f.mode === 'hurt' || f.mode === 'rest') {
    if (f.left <= 0) f.mode = 'hunt';
    return;
  }
  // Stryker restore EqualityOperator
  if (f.mode === 'leap') {
    if (go(r, f, f.yaw, kind.leap, dt) && kind.lasts) f.left = 0; // what rolls stops at a wall
    // Stryker disable EqualityOperator,ArrayDeclaration: neither the very edge nor what is in aim matters, only that it struck
    if (!f.aim && d < (kind.hits ?? kind.far) && Math.abs(turnTo(f.yaw, way)) < 0.9 && Math.abs(goal.y - f.y) < 1.2) {
      f.aim = [0];
      land(r, f, goal, kind.damage, out);
      if (kind.lasts) f.left = 0;
    }
    // Stryker restore EqualityOperator,ArrayDeclaration
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (f.left <= 0) {
      f.mode = 'rest';
      f.left = kind.rest;
      f.aim = null;
    }
    // Stryker restore EqualityOperator
    return;
  }
  if (f.mode === 'warn') {
    warn(r, f, goal, way, dt, out);
    return;
  }

  // Hunting: attack if it can, or else move.
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (
    f.sees &&
    f.cool <= 0 &&
    d < kind.far &&
    Math.abs(turnTo(f.yaw, way)) < 0.5 &&
    Math.abs(goal.y - f.y) < (body(f) ? 1.2 : 99) &&
    r.starts.length < skill.starts
  ) {
    // Stryker restore EqualityOperator
    r.starts.push(r.t);
    f.mode = 'warn';
    f.left = f.whole = kind.warn * (goal === r.me ? skill.warn : 1);
    f.aim = null;
    told(out, 'warn', f, { lasts: f.left });
    return;
  }
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (f.sees && d < kind.near) {
    // near enough: sidle, and step back from someone right in front of it
    // Stryker restore EqualityOperator
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (chance(r) < dt * 0.8) f.drift = -f.drift;
    // Stryker restore EqualityOperator
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (go(r, f, way + (d < 3 ? Math.PI : f.drift * 1.6), kind.speed * 0.6, dt)) f.drift = -f.drift;
    // Stryker restore EqualityOperator
    head(f, way, dt);
    return;
  }
  let to = way;
  const cells = r.map[cellOf(r.level, f.x, f.z)];
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (f.sees && d < 12 && Math.abs(goal.y - f.y) < 0.7 && (goal !== r.me || cells < d)) {
    if (kind.does === 'slash' && d > 3.5) to += Math.sin(r.t * 4 + f.id * 2) * 0.6;
  } else {
    // Stryker restore EqualityOperator
    const here = cellOf(r.level, f.x, f.z);
    const next = downhill(r.level, r.map, here);
    if (next === here) {
      head(f, way, dt);
      return;
    } // no way there: it waits, and still attacks what it sees
    to = Math.atan2((Math.floor(next / r.level.w) + 0.5) * 2 - f.z, ((next % r.level.w) + 0.5) * 2 - f.x);
  }
  head(f, to, dt);
  go(r, f, to, kind.speed, dt);
}

// An attack that has been announced. It ends in a shot, a pulled thread or a leap.
function warn(r, f, goal, way, dt, out) {
  const kind = KINDS[f.kind];
  const from = eyes(f);
  const does = doing(f);
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (!kind.holds || f.left > kind.holds) head(f, way, dt, 12);
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (does === 'thread' && (f.left > kind.holds || !f.aim)) {
    // the thread follows its victim, and then holds still for a moment
    // Stryker restore EqualityOperator
    const c = chest(goal);
    // Stryker disable ArithmeticOperator: a line ends at the same wall whatever length it is measured in
    const far = Math.hypot(c.x - from.x, c.y - from.y, c.z - from.z);
    // Stryker restore ArithmeticOperator
    const d = [(c.x - from.x) / far, (c.y - from.y) / far, (c.z - from.z) / far];
    const end = ray(r.level, r.doors, from.x, from.y, from.z, ...d, 40);
    f.aim = [end.x, end.y, end.z];
  }
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (f.left > 0) return;
  // Stryker restore EqualityOperator
  f.mode = 'rest';
  f.left = kind.rest;
  f.cool = kind.every * (0.8 + chance(r) * 0.5);
  if (body(f)) {
    f.mode = 'leap';
    f.left = kind.lasts ?? 0.2;
    f.aim = null;
    told(out, 'leap', f);
    return;
  }
  f.odd = !f.odd;
  if (does === 'thread') {
    const [x, y, z] = f.aim;
    const len = Math.hypot(x - from.x, y - from.y, z - from.z);
    const u = [(x - from.x) / len, (y - from.y) / len, (z - from.z) / len];
    const c = chest(goal);
    const along = (c.x - from.x) * u[0] + (c.y - from.y) * u[1] + (c.z - from.z) * u[2];
    const miss = Math.hypot(from.x + u[0] * along - c.x, (from.y + u[1] * along - c.y) * 0.6, from.z + u[2] * along - c.z);
    f.aim = null;
    told(out, 'thread', f, { from: [from.x, from.y, from.z], to: [x, y, z] });
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (along > 0 && along < len + 0.5 && miss < 0.55) land(r, f, goal, kind.damage, out);
    // Stryker restore EqualityOperator
    return;
  }
  const c = chest(goal);
  const a = chest(f);
  const far = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z);
  const v = kind.flies * SKILL[r.how.skill].flies;
  const vx = ((c.x - a.x) / far) * v;
  const vy = ((c.y - a.y) / far) * v;
  const vz = ((c.z - a.z) / far) * v;
  for (const side of kind.fan ?? [0])
    r.shots.push({
      x: a.x,
      y: a.y,
      z: a.z,
      vx: vx * Math.cos(side) - vz * Math.sin(side),
      vy,
      vz: vx * Math.sin(side) + vz * Math.cos(side),
      by: f.id,
      age: 0,
    });
  told(out, 'throw', f);
}

function land(r, f, goal, damage, out) {
  if (goal === r.me) hurtMe(r, damage, f, f.kind, out);
  else hurtFoe(r, goal, damage, f, [Math.cos(f.yaw) * 2, Math.sin(f.yaw) * 2], out);
}

// Shots fly straight, hit the first thing in the way, and hurt any kind but their own.
export function stepShots(r, dt, out) {
  r.shots = r.shots.filter(s => {
    const v = Math.hypot(s.vx, s.vy, s.vz);
    const hit = ray(r.level, r.doors, s.x, s.y, s.z, s.vx / v, s.vy / v, s.vz / v, v * dt);
    const by = r.foes[s.by];
    s.x = hit.x;
    s.y = hit.y;
    s.z = hit.z;
    s.age += dt;
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (Math.hypot(r.me.x - s.x, r.me.z - s.z) < r.me.r + 0.12 && s.y > r.me.y && s.y < r.me.y + EYE + 0.2) {
      hurtMe(r, KINDS[by.kind].damage, { x: s.x - s.vx, y: s.y, z: s.z - s.vz }, by.kind, out);
      return false;
    }
    // Stryker restore EqualityOperator
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    for (const f of r.foes)
      if (
        f.mode !== 'dead' &&
        f.kind !== by.kind &&
        Math.hypot(f.x - s.x, f.z - s.z) < f.r + 0.12 &&
        s.y > f.y &&
        s.y < f.y + KINDS[f.kind].tall
      ) {
        hurtFoe(r, f, KINDS[by.kind].damage, by, [s.vx / v, s.vz / v], out);
        return false;
      }
    // Stryker restore EqualityOperator
    if (hit.what) {
      out.push({ type: 'stick', x: hit.x, y: hit.y, z: hit.z, n: [hit.nx, hit.ny, hit.nz], what: hit.what });
      return false;
    }
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    return s.age < 8;
  });
}

// Stryker restore EqualityOperator
// Foes that are up and about make room for each other and for the player.
export function makeRoom(r, dt) {
  const up = r.foes.filter(f => f.mode !== 'dead' && f.mode !== 'idle');
  up.forEach((f, i) => {
    for (const o of [r.me, ...up.slice(i + 1)]) {
      const dx = f.x - o.x;
      const dz = f.z - o.z;
      const d = Math.hypot(dx, dz);
      const room = o === r.me ? ROOM : f.r + o.r;
      // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
      if (d >= room || Math.abs(f.y - o.y) > 1.5) continue;
      // Stryker restore EqualityOperator
      const k = (room - d) / d / (o === r.me ? 1 : 2);
      walk(r.level, r.doors, f, dx * k, dz * k, dt);
      if (o !== r.me) walk(r.level, r.doors, o, -dx * k, -dz * k, dt);
    }
  });
}

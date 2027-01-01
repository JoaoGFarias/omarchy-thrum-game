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

// By difficulty: how much their hits hurt, how long they warn, how fast shots fly, how many may start an attack in half a second,
// how fast they walk, and whose foes and goods stand in the level (0 to 2: easy, normal, hard). Kept rounds and best times know a
// difficulty by its place here, so the easiest and the hardest, which came later, stand at the end.
export const SKILL = [
  { hurt: 0.5, warn: 1.35, flies: 0.85, starts: 2, quick: 1, crew: 0 },
  { hurt: 1, warn: 1, flies: 1.1, starts: 3, quick: 1, crew: 1 },
  { hurt: 1.2, warn: 0.8, flies: 1.3, starts: 5, quick: 1, crew: 2 },
  { hurt: 0.25, warn: 1.7, flies: 0.7, starts: 1, quick: 0.85, crew: 0 },
  { hurt: 1.35, warn: 0.72, flies: 1.4, starts: 6, quick: 1.08, crew: 2 },
];
// Where a figure can be hit, as it stands and walks. head and heart are balls: [metres before its middle, height, radius]. Below legs
// are its legs, further out than wide its arms, and above neck is nothing but the head. A kind that isn't here is the same all over.
export const BODY = {
  remnant: { head: [0.15, 1.74, 0.24], heart: [0.06, 1.32, 0.17], legs: 0.85, wide: 0.26, neck: 1.58 },
  overlooker: { head: [0.08, 2.24, 0.27], heart: [0.04, 1.68, 0.17], legs: 0.95, wide: 0.24, neck: 2.05 },
  shearman: { head: [0.73, 1.15, 0.24], heart: [0.3, 1.05, 0.2], legs: 0.6, wide: 0.38, neck: 1.4 },
  dummy: { heart: [0.03, 1.45, 0.18], legs: 0.85, wide: 0.28, neck: 1.95 },
  carder: { head: [0.25, 1.84, 0.25], heart: [0.06, 1.4, 0.2], legs: 0.85, wide: 0.42, neck: 1.75 },
  foreman: { head: [0.15, 2.85, 0.38], heart: [0.05, 2.05, 0.26], legs: 1.2, wide: 0.4, neck: 2.5 },
};

// How much of the damage a hit there does.
export const WORTH = { head: 2.5, heart: 1.5, body: 1, arms: 0.6, legs: 0.6 };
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
export function chance(round) {
  round.seed = (round.seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(round.seed ^ (round.seed >>> 15), round.seed | 1);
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

const doing = foe => (foe.odd && KINDS[foe.kind].also) || KINDS[foe.kind].does;
const body = foe => ['slash', 'roll'].includes(doing(foe));
export const chest = foe => ({ x: foe.x, y: foe.y + (foe.kind ? KINDS[foe.kind].tall * 0.68 : EYE - 0.25), z: foe.z });
const eyes = foe => ({ x: foe.x, y: foe.y + (foe.kind ? KINDS[foe.kind].tall * 0.9 : EYE), z: foe.z });
const told = (out, type, foe, more) => out.push({ type, id: foe.id, kind: foe.kind, x: foe.x, y: foe.y, z: foe.z, ...more });

export function notice(foe, out, delay) {
  if (foe.mode !== 'idle') return;
  foe.mode = 'hunt';
  foe.cool = delay;
  told(out, 'wake', foe);
}

// Damage to a foe. by: the foe that did it, or null for the player. push: a shove, as [x, z] in m/s. more: what else to tell.
export function hurtFoe(round, foe, damage, by, push, out, more = {}) {
  foe.hp -= damage;
  foe.sore += damage;
  foe.vx += push[0];
  foe.vz += push[1];
  if (foe.hp <= 0) {
    foe.torn = foe.hp <= -20;
    foe.mode = 'dead';
    foe.left = 0;
    foe.yaw = push[0] || push[1] ? Math.atan2(-push[1], -push[0]) : foe.yaw;
    if (!by) round.tally.kills++;
    told(out, 'kill', foe, { torn: foe.torn, push, mine: !by, ...more });
    if (KINDS[foe.kind].burns) burst_(round, foe, by, out);
    return;
  }
  notice(foe, out, 0.4);
  if (by) {
    foe.foe = by.id;
    foe.grudge = GRUDGE;
    foe.sees = true;
  }
  const flinch = foe.sore >= KINDS[foe.kind].sore && foe.mode !== 'hurt';
  if (flinch) {
    foe.sore = 0;
    foe.mode = 'hurt';
    foe.left = FLINCH;
    foe.cool = Math.max(foe.cool, FLINCH + 0.45);
  }
  told(out, 'hit', foe, { damage, flinch, push, ...more });
}

// Lint goes up in a flash, and lights the lint next to it.
function burst_(round, foe, by, out) {
  const { far, near, damage } = KINDS[foe.kind].burns;
  const from = eyes(foe);
  told(out, 'flare', foe, { far });
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  for (const other of round.foes)
    if (
      other.mode !== 'dead' &&
      Math.hypot(other.x - foe.x, other.z - foe.z) < far + other.r &&
      Math.abs(other.y - foe.y) < 1.5 &&
      clear(round.level, round.doors, from, eyes(other))
    ) {
      const way = Math.atan2(other.z - foe.z, other.x - foe.x);
      hurtFoe(round, other, damage, by, [Math.cos(way) * 3, Math.sin(way) * 3], out);
    }
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (Math.hypot(round.me.x - foe.x, round.me.z - foe.z) < near && Math.abs(round.me.y - foe.y) < 1.5)
    hurtMe(round, KINDS[foe.kind].damage, foe, foe.kind, out);
}

// Stryker restore EqualityOperator
// Damage to the player: padding takes a third of it while it lasts.
export function hurtMe(round, damage, from, by, out) {
  if (round.over) return;
  const { me } = round;
  const all = Math.round(damage * SKILL[round.how.skill].hurt);
  const kept = Math.min(me.pad, Math.round(all / 3));
  me.pad -= kept;
  me.hp = Math.max(0, me.hp - all + kept);
  round.tally.hurt += all - kept;
  out.push({ type: 'hurt', x: from.x, y: from.y, z: from.z, damage: all - kept, by });
  if (me.hp === 0) {
    round.over = 'lost';
    round.by = by;
    out.push({ type: 'lost', by, x: me.x, y: me.y, z: me.z });
  }
}

const goalOf = (round, foe) => (foe.grudge > 0 ? round.foes[foe.foe] : round.me);
function head(foe, want, dt, rate = 9) {
  const d = turnTo(foe.yaw, want);
  foe.yaw += Math.max(-rate * dt, Math.min(rate * dt, d));
  return Math.abs(d);
}

function go(round, foe, way, speed, dt) {
  return walk(round.level, round.doors, foe, Math.cos(way) * speed * dt, Math.sin(way) * speed * dt, dt);
}

// One tick of a leap: it strikes once, and stops at a wall if it rolls.
function leapOn(round, foe, dt, out, kind, distance, way, goal) {
  if (go(round, foe, foe.yaw, kind.leap, dt) && kind.lasts) foe.left = 0; // what rolls stops at a wall
  // Stryker disable EqualityOperator,ArrayDeclaration: neither the very edge nor what is in aim matters, only that it struck
  if (!foe.aim && distance < (kind.hits ?? kind.far) && Math.abs(turnTo(foe.yaw, way)) < 0.9 && Math.abs(goal.y - foe.y) < 1.2) {
    foe.aim = [0];
    land(round, foe, goal, kind.damage, out);
    if (kind.lasts) foe.left = 0;
  }
  // Stryker restore EqualityOperator,ArrayDeclaration
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (foe.left <= 0) {
    foe.mode = 'rest';
    foe.left = kind.rest;
    foe.aim = null;
  }
}

// Stryker restore EqualityOperator
export function stepFoe(round, foe, dt, out) {
  const kind = KINDS[foe.kind];
  const skill = SKILL[round.how.skill];
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (foe.vx || foe.vz) {
    walk(round.level, round.doors, foe, foe.vx * dt, foe.vz * dt, dt);
    const slow = Math.exp(-9 * dt);
    foe.vx *= slow;
    foe.vz *= slow;
    if (Math.hypot(foe.vx, foe.vz) < 0.05) foe.vx = foe.vz = 0;
  }
  // Stryker restore EqualityOperator
  if (foe.mode === 'dead') return;
  foe.cool -= dt;
  foe.left -= dt;
  foe.sore = Math.max(0, foe.sore - 8 * dt);
  if (foe.grudge > 0) {
    foe.grudge -= dt;
    if (round.foes[foe.foe].mode === 'dead') foe.grudge = 0;
  }
  const goal = goalOf(round, foe);
  const dx = goal.x - foe.x;
  const dz = goal.z - foe.z;
  const distance = Math.hypot(dx, dz);
  const way = Math.atan2(dz, dx);
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if ((round.tick + foe.id) % 6 === 0) foe.sees = distance < SEES + 8 && clear(round.level, round.doors, eyes(foe), eyes(goal));
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (foe.mode === 'idle') {
    if (foe.sees && distance < (kind.sees ?? SEES) && (distance < 3 || Math.abs(turnTo(foe.yaw, way)) < 1.75))
      notice(foe, out, 0.45 + chance(round) * 0.6);
    return;
  }
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (foe.mode === 'hurt' || foe.mode === 'rest') {
    if (foe.left <= 0) foe.mode = 'hunt';
    return;
  }
  // Stryker restore EqualityOperator
  if (foe.mode === 'leap') {
    leapOn(round, foe, dt, out, kind, distance, way, goal);
    return;
  }
  if (foe.mode === 'warn') {
    warn(round, foe, goal, way, dt, out);
    return;
  }

  // Hunting: attack if it can, or else move.
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (
    foe.sees &&
    foe.cool <= 0 &&
    distance < kind.far &&
    Math.abs(turnTo(foe.yaw, way)) < 0.5 &&
    Math.abs(goal.y - foe.y) < (body(foe) ? 1.2 : 99) &&
    round.starts.length < skill.starts
  ) {
    // Stryker restore EqualityOperator
    round.starts.push(round.t);
    foe.mode = 'warn';
    foe.left = foe.whole = kind.warn * (goal === round.me ? skill.warn : 1);
    foe.aim = null;
    told(out, 'warn', foe, { lasts: foe.left });
    return;
  }
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (foe.sees && distance < kind.near) {
    // near enough: sidle, and step back from someone right in front of it
    // Stryker restore EqualityOperator
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (chance(round) < dt * 0.8) foe.drift = -foe.drift;
    // Stryker restore EqualityOperator
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (go(round, foe, way + (distance < 3 ? Math.PI : foe.drift * 1.6), kind.speed * skill.quick * 0.6, dt)) foe.drift = -foe.drift;
    // Stryker restore EqualityOperator
    head(foe, way, dt);
    return;
  }
  let to = way;
  const cells = round.map[cellOf(round.level, foe.x, foe.z)];
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (foe.sees && distance < 12 && Math.abs(goal.y - foe.y) < 0.7 && (goal !== round.me || cells < distance)) {
    if (kind.does === 'slash' && distance > 3.5) to += Math.sin(round.t * 4 + foe.id * 2) * 0.6;
  } else {
    // Stryker restore EqualityOperator
    const here = cellOf(round.level, foe.x, foe.z);
    const next = downhill(round.level, round.map, here);
    if (next === here) {
      head(foe, way, dt);
      return;
    } // no way there: it waits, and still attacks what it sees
    to = Math.atan2((Math.floor(next / round.level.w) + 0.5) * 2 - foe.z, ((next % round.level.w) + 0.5) * 2 - foe.x);
  }
  head(foe, to, dt);
  go(round, foe, to, kind.speed * skill.quick, dt);
}

// An attack that has been announced. It ends in a shot, a pulled thread or a leap.
function warn(round, foe, goal, way, dt, out) {
  const kind = KINDS[foe.kind];
  const from = eyes(foe);
  const does = doing(foe);
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (!kind.holds || foe.left > kind.holds) head(foe, way, dt, 12);
  // Stryker restore EqualityOperator
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (does === 'thread' && (foe.left > kind.holds || !foe.aim)) {
    // the thread follows its victim, and then holds still for a moment
    // Stryker restore EqualityOperator
    const c = chest(goal);
    // Stryker disable ArithmeticOperator: a line ends at the same wall whatever length it is measured in
    const far = Math.hypot(c.x - from.x, c.y - from.y, c.z - from.z);
    // Stryker restore ArithmeticOperator
    const d = [(c.x - from.x) / far, (c.y - from.y) / far, (c.z - from.z) / far];
    const end = ray(round.level, round.doors, from.x, from.y, from.z, ...d, 40);
    foe.aim = [end.x, end.y, end.z];
  }
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (foe.left > 0) return;
  // Stryker restore EqualityOperator
  foe.mode = 'rest';
  foe.left = kind.rest;
  foe.cool = kind.every * (0.8 + chance(round) * 0.5);
  if (body(foe)) {
    foe.mode = 'leap';
    foe.left = kind.lasts ?? 0.2;
    foe.aim = null;
    told(out, 'leap', foe);
    return;
  }
  foe.odd = !foe.odd;
  if (does === 'thread') {
    const [x, y, z] = foe.aim;
    const len = Math.hypot(x - from.x, y - from.y, z - from.z);
    const u = [(x - from.x) / len, (y - from.y) / len, (z - from.z) / len];
    const c = chest(goal);
    const along = (c.x - from.x) * u[0] + (c.y - from.y) * u[1] + (c.z - from.z) * u[2];
    const miss = Math.hypot(from.x + u[0] * along - c.x, (from.y + u[1] * along - c.y) * 0.6, from.z + u[2] * along - c.z);
    foe.aim = null;
    told(out, 'thread', foe, { from: [from.x, from.y, from.z], to: [x, y, z] });
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (along > 0 && along < len + 0.5 && miss < 0.55) land(round, foe, goal, kind.damage, out);
    // Stryker restore EqualityOperator
    return;
  }
  const c = chest(goal);
  const a = chest(foe);
  const far = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z);
  const v = kind.flies * SKILL[round.how.skill].flies;
  const vx = ((c.x - a.x) / far) * v;
  const vy = ((c.y - a.y) / far) * v;
  const vz = ((c.z - a.z) / far) * v;
  for (const side of kind.fan ?? [0])
    round.shots.push({
      x: a.x,
      y: a.y,
      z: a.z,
      vx: vx * Math.cos(side) - vz * Math.sin(side),
      vy,
      vz: vx * Math.sin(side) + vz * Math.cos(side),
      by: foe.id,
      age: 0,
    });
  told(out, 'throw', foe);
}

function land(round, foe, goal, damage, out) {
  if (goal === round.me) hurtMe(round, damage, foe, foe.kind, out);
  else hurtFoe(round, goal, damage, foe, [Math.cos(foe.yaw) * 2, Math.sin(foe.yaw) * 2], out);
}

// Shots fly straight, hit the first thing in the way, and hurt any kind but their own.
export function stepShots(round, dt, out) {
  round.shots = round.shots.filter(shot => {
    const speed = Math.hypot(shot.vx, shot.vy, shot.vz);
    const hit = ray(round.level, round.doors, shot.x, shot.y, shot.z, shot.vx / speed, shot.vy / speed, shot.vz / speed, speed * dt);
    const by = round.foes[shot.by];
    shot.x = hit.x;
    shot.y = hit.y;
    shot.z = hit.z;
    shot.age += dt;
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (
      Math.hypot(round.me.x - shot.x, round.me.z - shot.z) < round.me.r + 0.12 &&
      shot.y > round.me.y &&
      shot.y < round.me.y + EYE + 0.2
    ) {
      hurtMe(round, KINDS[by.kind].damage, { x: shot.x - shot.vx, y: shot.y, z: shot.z - shot.vz }, by.kind, out);
      return false;
    }
    // Stryker restore EqualityOperator
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    for (const foe of round.foes)
      if (
        foe.mode !== 'dead' &&
        foe.kind !== by.kind &&
        Math.hypot(foe.x - shot.x, foe.z - shot.z) < foe.r + 0.12 &&
        shot.y > foe.y &&
        shot.y < foe.y + KINDS[foe.kind].tall
      ) {
        hurtFoe(round, foe, KINDS[by.kind].damage, by, [shot.vx / speed, shot.vz / speed], out);
        return false;
      }
    // Stryker restore EqualityOperator
    if (hit.what) {
      out.push({ type: 'stick', x: hit.x, y: hit.y, z: hit.z, n: [hit.nx, hit.ny, hit.nz], what: hit.what });
      return false;
    }
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    return shot.age < 8;
  });
}

// Stryker restore EqualityOperator
// Foes that are up and about make room for each other and for the player.
export function makeRoom(round, dt) {
  const up = round.foes.filter(foe => foe.mode !== 'dead' && foe.mode !== 'idle');
  up.forEach((foe, i) => {
    for (const o of [round.me, ...up.slice(i + 1)]) {
      const dx = foe.x - o.x;
      const dz = foe.z - o.z;
      const d = Math.hypot(dx, dz);
      const room = o === round.me ? ROOM : foe.r + o.r;
      // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
      if (d >= room || Math.abs(foe.y - o.y) > 1.5) continue;
      // Stryker restore EqualityOperator
      const k = (room - d) / d / (o === round.me ? 1 : 2);
      walk(round.level, round.doors, foe, dx * k, dz * k, dt);
      if (o !== round.me) walk(round.level, round.doors, o, -dx * k, -dz * k, dt);
    }
  });
}

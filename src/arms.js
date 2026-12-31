// ---- Weapons: aiming and firing ------------------------------------------------------------------------------------
import { KINDS, EYE, chest, hurtFoe, turnTo } from './foes.js';
import { ray, clear } from './space.js';

// uses: what it fires, or nothing. rate: shots a second. push: how hard it shoves, in m/s.
// through: it goes through everybody on its line, and comes back to the hand if it struck anyone.
// Stryker disable all: numbers to tune by playing; the bot, not a unit test, says whether they are good
export const ARMS = [
  { id: 'hook', damage: 35, rate: 2.2, reach: 2.7, arc: 0.7, push: 3.5, quiet: true },
  { id: 'tack-gun', uses: 'tacks', damage: 12, rate: 4, push: 1 },
  {
    id: 'rag-gun',
    uses: 'rags',
    damage: 9,
    rate: 1.1,
    push: 1.5,
    spread: [
      [-0.13, 0.02],
      [-0.09, -0.03],
      [-0.05, 0.04],
      [-0.015, -0.01],
      [0.015, 0.03],
      [0.05, -0.04],
      [0.09, 0.01],
      [0.13, -0.02],
    ],
  },
  { id: 'bobbin-gun', uses: 'bobbins', damage: 11, rate: 9, push: 0.7 },
  { id: 'shuttle', uses: 'shuttles', damage: 55, rate: 1.1, push: 2, through: true },
  { id: 'steam-lance', uses: 'steam', damage: 14, rate: 12, reach: 5.6, arc: 0.3, push: 0.9 },
];
// Stryker restore all
export const armOf = id => ARMS.findIndex(a => a.id === id);
// Stryker disable all: numbers to tune by playing; the bot, not a unit test, says whether they are good
export const START = { tacks: 50, rags: 0, bobbins: 0, shuttles: 0, steam: 0 };
export const HOLDS = { tacks: 200, rags: 40, bobbins: 240, shuttles: 12, steam: 160 };
export const GIVES = { tacks: 20, rags: 6, bobbins: 40, shuttles: 3, steam: 50, liniment: 15, 'liniment-large': 40, padding: 40 };
// How far beside a foe the aim may be and still count, in radians, by the strength of the help.
export const HELP = [0, 0.035, 0.075, 0.13];
export const SHOT = 60;
// Stryker restore all

// The foe nearest to the middle of the view that can be seen and is close enough to it, or null.
export function onTarget(round, extra = HELP[round.how.help]) {
  const { me } = round;
  const from = { x: me.x, y: me.y + EYE, z: me.z };
  let best = null;
  let least = Infinity;
  for (const foe of round.foes) {
    if (foe.mode === 'dead') continue;
    const d = Math.hypot(foe.x - me.x, foe.z - me.z);
    const off = Math.abs(turnTo(me.yaw, Math.atan2(foe.z - me.z, foe.x - me.x)));
    const room = Math.atan2(foe.r, d) + extra;
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (d > SHOT || off > room || off >= least || !clear(round.level, round.doors, from, chest(foe))) continue;
    // Stryker restore EqualityOperator
    best = foe;
    least = off;
  }
  return best;
}

// Fires the weapon in hand, if it is ready and has something to fire.
export function fire(round, out) {
  const { me } = round;
  const arm = ARMS[me.arm];
  if (me.cool > 0) return;
  if (arm.uses && !me.ammo[arm.uses]) {
    if (!me.dry) out.push({ type: 'empty', x: me.x, y: me.y, z: me.z, what: arm.uses });
    me.dry = true;
    return;
  }
  me.cool += 1 / arm.rate;
  me.dry = false;
  if (arm.uses) me.ammo[arm.uses]--;
  if (!arm.quiet) round.noise = true;
  round.tally.shots++;
  const before = round.tally.hits;
  const shot = { type: 'shot', arm: arm.id, x: me.x, y: me.y, z: me.z, ends: [] };
  out.push(shot);
  if (arm.reach) swing(round, arm, shot, out);
  else {
    const target = onTarget(round);
    const at = target && chest(target);
    const from = { x: me.x, y: me.y + EYE, z: me.z };
    const yaw = target ? Math.atan2(at.z - from.z, at.x - from.x) : me.yaw;
    const rise = target ? Math.atan2(at.y - from.y, Math.hypot(at.x - from.x, at.z - from.z)) : 0;
    const struck = new Map();
    for (const [side, up] of arm.spread ?? [[0, 0]]) {
      const d = [Math.cos(yaw + side) * Math.cos(rise + up), Math.sin(rise + up), Math.sin(yaw + side) * Math.cos(rise + up)];
      const wall = ray(round.level, round.doors, from.x, from.y, from.z, ...d, SHOT);
      const met = foesOn(round, from, d, wall.t);
      const end = (t, foe) =>
        shot.ends.push({
          x: from.x + d[0] * t,
          y: from.y + d[1] * t,
          z: from.z + d[2] * t,
          n: foe ? null : [wall.nx, wall.ny, wall.nz],
          what: foe ? 'foe' : wall.what,
        });
      for (const [foe, t] of arm.through ? met : met.slice(0, 1)) {
        end(t, foe);
        struck.set(foe, (struck.get(foe) ?? 0) + 1);
      }
      if (arm.through || !met.length) end(wall.t, null);
    }
    if (arm.through && struck.size) me.ammo[arm.uses]++;
    for (const [foe, n] of struck) {
      round.tally.hits++;
      hurtFoe(round, foe, arm.damage * n, null, [Math.cos(yaw) * arm.push * n, Math.sin(yaw) * arm.push * n], out);
    }
  }
  if (round.tally.hits > before) round.tally.good++;
}

function swing(round, arm, shot, out) {
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  const { me } = round;
  const near = round.foes.filter(
    foe =>
      foe.mode !== 'dead' &&
      Math.hypot(foe.x - me.x, foe.z - me.z) - foe.r < arm.reach - 0.4 &&
      Math.abs(foe.y - me.y) < 1.3 &&
      Math.abs(turnTo(me.yaw, Math.atan2(foe.z - me.z, foe.x - me.x))) < arm.arc &&
      clear(round.level, round.doors, { x: me.x, y: me.y + 1.2, z: me.z }, chest(foe)),
  );
  // Stryker restore EqualityOperator
  for (const foe of near) {
    round.tally.hits++;
    const c = chest(foe);
    shot.ends.push({ ...c, n: null, what: 'foe' });
    hurtFoe(round, foe, arm.damage, null, [Math.cos(me.yaw) * arm.push, Math.sin(me.yaw) * arm.push], out);
  }
  if (near.length) return;
  const wall = ray(round.level, round.doors, me.x, me.y + 1.3, me.z, Math.cos(me.yaw), 0, Math.sin(me.yaw), arm.reach - 0.6);
  if (wall.what) shot.ends.push({ x: wall.x, y: wall.y, z: wall.z, n: [wall.nx, wall.ny, wall.nz], what: wall.what });
}

// The foes a line meets before far, as upright cylinders, and how far away, the nearest first. A line that goes by has no such
// point: the root of a negative number, which is less and more than nothing.
function foesOn(round, o, d, far) {
  const met = [];
  const flat = d[0] ** 2 + d[2] ** 2;
  for (const foe of round.foes) {
    if (foe.mode === 'dead') continue;
    const px = o.x - foe.x;
    const pz = o.z - foe.z;
    const half = px * d[0] + pz * d[2];
    const root = half * half - flat * (px * px + pz * pz - foe.r * foe.r);
    const at = Math.max(0, (-half - Math.sqrt(root)) / flat);
    const y = o.y + d[1] * at;
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (half < 0 && at < far && y > foe.y - 0.1 && y < foe.y + KINDS[foe.kind].tall + 0.1) met.push([foe, at]);
  }
  // Stryker restore EqualityOperator
  return met.sort((a, b) => a[1] - b[1]);
}

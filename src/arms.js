// ---- Weapons: aiming and firing ------------------------------------------------------------------------------------
import { KINDS, EYE, BODY, WORTH, chest, hurtFoe, turnTo } from './foes.js';
import { ray, clear } from './space.js';

// uses: what it fires, or nothing. rate: shots a second. push: how hard it shoves, in m/s.
// through: it goes through everybody on its line, and comes back to the hand if it struck anyone.
// aims: though it reaches everybody before you, it matters which part of one you look at.
// Stryker disable all: numbers to tune by playing; the bot, not a unit test, says whether they are good
export const ARMS = [
  { id: 'hook', damage: 35, rate: 2.2, reach: 2.7, arc: 0.7, push: 3.5, quiet: true, aims: true },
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

// The foe nearest to the middle of the view that can be seen and is close enough to it, or null. Where the player aims up and down,
// its height counts as well, unless anyHeight says it doesn't.
export function onTarget(round, extra = HELP[round.how.help], anyHeight = !round.how.free) {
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
    const over = anyHeight ? 0 : beyond(me, foe, d);
    if (d > SHOT || off > room || over > extra || off + over >= least || !clear(round.level, round.doors, from, chest(foe))) continue;
    // Stryker restore EqualityOperator
    best = foe;
    least = off + over;
  }
  return best;
}

// How far above or below a foe the player looks, in radians: 0 from its feet to the top of its head.
export function beyond(me, foe, d) {
  const eye = me.y + EYE;
  return Math.max(0, Math.atan2(foe.y - eye, d) - me.pitch, me.pitch - Math.atan2(foe.y + KINDS[foe.kind].tall - eye, d));
}

// Which part of a foe a line from o along d meets, and how far away: [part, metres], or null if it goes by.
export function partMet(foe, o, d) {
  const body = BODY[foe.kind];
  const ball = ([ahead, high, r]) => {
    const to = [foe.x + Math.cos(foe.yaw) * ahead - o.x, foe.y + high - o.y, foe.z + Math.sin(foe.yaw) * ahead - o.z];
    const along = to[0] * d[0] + to[1] * d[1] + to[2] * d[2];
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    return along > 0 && to[0] ** 2 + to[1] ** 2 + to[2] ** 2 - along * along < r * r ? along : 0;
  };
  // Stryker restore EqualityOperator
  const [first] = ['head', 'heart']
    .map(part => [part, body?.[part] ? ball(body[part]) : 0])
    .filter(([, far]) => far)
    .sort((a, b) => a[1] - b[1]);
  if (first) return first;
  const at = ((foe.x - o.x) * d[0] + (foe.z - o.z) * d[2]) / (d[0] ** 2 + d[2] ** 2);
  const side = Math.hypot(o.x + d[0] * at - foe.x, o.z + d[2] * at - foe.z);
  const high = o.y + d[1] * at - foe.y;
  const top = body?.neck ?? KINDS[foe.kind].tall + 0.1;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  if (at < 0 || side > foe.r + 0.06 || high < -0.1 || high > top) return null;
  if (!body) return ['body', at];
  return [high < body.legs ? 'legs' : side > body.wide ? 'arms' : 'body', at];
}

// Stryker restore EqualityOperator
// What the middle of the view is on: the nearest foe before any wall as [foe, metres, part], or undefined.
const ahead_ = (yaw, pitch) => [Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)];
export function lookedAt(round) {
  const { me } = round;
  const from = { x: me.x, y: me.y + EYE, z: me.z };
  const d = ahead_(me.yaw, me.pitch);
  return partsOn(round, from, d, ray(round.level, round.doors, from.x, from.y, from.z, ...d, SHOT).t)[0];
}

function partsOn(round, o, d, far) {
  const met = [];
  for (const foe of round.foes) {
    const hit = foe.mode !== 'dead' && partMet(foe, o, d);
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (hit && hit[1] < far) met.push([foe, hit[1], hit[0]]);
  }
  // Stryker restore EqualityOperator
  return met.sort((a, b) => a[1] - b[1]);
}

// Where a shot goes: [yaw, pitch], and whether the game bent it toward a foe. A bent one goes for the middle of the figure.
function aimOf(round) {
  const { me, how } = round;
  const from = { x: me.x, y: me.y + EYE, z: me.z };
  if (how.free && (!how.help || lookedAt(round))) return [me.yaw, me.pitch];
  const target = onTarget(round);
  if (!target) return [me.yaw, how.free ? me.pitch : 0];
  const at = chest(target);
  if (how.free) at.y = target.y + KINDS[target.kind].tall * 0.5;
  return [Math.atan2(at.z - from.z, at.x - from.x), Math.atan2(at.y - from.y, Math.hypot(at.x - from.x, at.z - from.z)), true];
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
    const { free } = round.how;
    const from = { x: me.x, y: me.y + EYE, z: me.z };
    const [yaw, rise, bent] = aimOf(round);
    const struck = new Map();
    for (const [side, up] of arm.spread ?? [[0, 0]]) {
      const d = [Math.cos(yaw + side) * Math.cos(rise + up), Math.sin(rise + up), Math.sin(yaw + side) * Math.cos(rise + up)];
      const wall = ray(round.level, round.doors, from.x, from.y, from.z, ...d, SHOT);
      const met = free ? partsOn(round, from, d, wall.t) : foesOn(round, from, d, wall.t);
      const end = (t, foe) =>
        shot.ends.push({
          x: from.x + d[0] * t,
          y: from.y + d[1] * t,
          z: from.z + d[2] * t,
          n: foe ? null : [wall.nx, wall.ny, wall.nz],
          what: foe ? 'foe' : wall.what,
        });
      for (const [foe, t, part = 'body'] of arm.through ? met : met.slice(0, 1)) {
        end(t, foe);
        if (!struck.has(foe)) struck.set(foe, []);
        // Stryker disable EqualityOperator: what is worth as much as the body is the body
        struck.get(foe).push({ part: bent && WORTH[part] > 1 ? 'body' : part, high: from.y + d[1] * t });
      }
      // Stryker restore EqualityOperator
      if (arm.through || !met.length) end(wall.t, null);
    }
    if (arm.through && struck.size) me.ammo[arm.uses]++;
    for (const [foe, hits] of struck) {
      const n = hits.length;
      const push = [Math.cos(yaw) * arm.push * n, Math.sin(yaw) * arm.push * n];
      strike(round, foe, arm.damage * hits.reduce((sum, { part }) => sum + WORTH[part], 0), push, hits, out);
    }
  }
  if (round.tally.hits > before) round.tally.good++;
}

// What the player's own hit does. hits: [{ part, high }]; the best of them is told, and where it struck.
function strike(round, foe, damage, push, hits, out) {
  const best = hits.reduce((a, b) => (WORTH[b.part] > WORTH[a.part] ? b : a));
  round.tally.hits++;
  if (WORTH[best.part] > 1) round.tally.fine++;
  hurtFoe(round, foe, Math.round(damage), null, push, out, best);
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
  const eyed = round.how.free && arm.aims ? lookedAt(round) : undefined;
  for (const foe of near) {
    const c = chest(foe);
    const part = eyed?.[0] === foe ? eyed[2] : 'body';
    shot.ends.push({ ...c, n: null, what: 'foe' });
    strike(round, foe, arm.damage * WORTH[part], [Math.cos(me.yaw) * arm.push, Math.sin(me.yaw) * arm.push], [{ part, high: c.y }], out);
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

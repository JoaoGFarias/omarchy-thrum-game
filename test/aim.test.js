// Aiming up and down, which part of a figure a shot meets, and what that is worth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { begin, step, keep, resume, IDLE, DT, LOOK, SETTLE } from '../src/round.js';
import { KINDS, BODY, WORTH, SKILL, EYE, stepFoe } from '../src/foes.js';
import { ARMS, HELP, armOf, onTarget, beyond, partMet, lookedAt, fire } from '../src/arms.js';
import { level, put } from '../testlib/levels.js';

const HALL = ['################', ...Array(6).fill(`#${'a'.repeat(14)}#`), `#${'a'.repeat(13)}X#`, '################'];
const near = (a, b, d = 1e-9) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
// A remnant 8 m ahead that looks at you and does nothing, unless another kind or place is asked for.
function facing({ kind = 'remnant', far = 8, how = {}, arm = 'tack-gun', hall = HALL } = {}) {
  const marks = put(
    HALL.map(r => '.'.repeat(r.length)),
    [
      [1, 3, '@'],
      [5, 3, 'r'],
    ],
  );
  const r = begin(level(hall, marks), { skill: 1, help: 0, free: true, ...how }, 5);
  const f = r.foes[0];
  Object.assign(f, { kind, r: KINDS[kind].r, hp: 5000, x: r.me.x + far, z: r.me.z, yaw: Math.PI, mode: 'rest', left: 1e9 });
  r.me.arms = ARMS.map((_, i) => i);
  r.me.arm = armOf(arm);
  for (const k of Object.keys(r.me.ammo)) r.me.ammo[k] = 50;
  return { r, f };
}

// Looks at a point of the foe: metres toward you, aside and up from its feet.
function look(r, f, ahead, aside, high) {
  const d = f.x - ahead - r.me.x;
  r.me.yaw = Math.atan2(aside, d);
  r.me.pitch = Math.atan2(high - EYE, Math.hypot(d, aside));
}

const shoot = (r, input = {}) => {
  r.me.cool = 0;
  return step(r, { ...IDLE, ...input, fire: true });
};

const play = (r, input = {}, n = 1) => {
  const out = [];
  for (let i = 0; i < n; i++) out.push(...step(r, { ...IDLE, ...input }));
  return out;
};

test('the head is worth most, then the middle of the chest, and arms and legs least', () => {
  assert.ok(WORTH.head > WORTH.heart && WORTH.heart > WORTH.body && WORTH.body > WORTH.arms && WORTH.body > WORTH.legs);
  for (const [part, at] of [
    ['head', [0.15, 0, 1.74]],
    ['heart', [0.06, 0, 1.32]],
    ['body', [0, 0.1, 1.0]],
    ['arms', [0, 0.35, 1.2]],
    ['legs', [0, 0.1, 0.4]],
  ]) {
    const { r, f } = facing();
    look(r, f, ...at);
    const hit = shoot(r).find(e => e.type === 'hit');
    assert.equal(hit?.part, part);
    assert.equal(hit.damage, Math.round(12 * WORTH[part]));
    assert.equal(5000 - f.hp, hit.damage);
    near(hit.high, at[2], 0.12);
    assert.equal(r.tally.fine, part === 'head' || part === 'heart' ? 1 : 0);
    assert.equal(r.tally.hits, 1);
  }
});

test('a shot beside the head, over it, under the feet or past the arms goes by', () => {
  for (const at of [
    [0.15, 0.3, 1.74],
    [0.15, 0, 2.1],
    [0, 0, -0.4],
    [0, 0.55, 1.2],
  ]) {
    const { r, f } = facing();
    look(r, f, ...at);
    assert.deepEqual(
      shoot(r).filter(e => e.type === 'hit'),
      [],
      String(at),
    );
    assert.equal(lookedAt(r), undefined);
  }
});

test('the head of somebody bent forward is where it is seen: before the body, and behind it from the back', () => {
  const o = { x: 0, y: EYE, z: 0 };
  const [ahead, high] = BODY.shearman.head;
  const line = (x, y, z) => {
    const n = Math.hypot(x, y, z);
    return [x / n, y / n, z / n];
  };
  const f = { kind: 'shearman', x: 6, y: 0, z: 0, r: KINDS.shearman.r, yaw: Math.PI };
  const [part, far] = partMet(f, o, line(6 - ahead, high - EYE, 0));
  assert.equal(part, 'head');
  near(far, Math.hypot(6 - ahead, high - EYE), 1e-9);
  // seen from the side it is out in front, where nothing else is
  const turned = { ...f, yaw: Math.PI / 2 };
  assert.equal(partMet(turned, o, line(6, high - EYE, ahead))[0], 'head');
  assert.equal(partMet(turned, o, line(6, high - EYE, -ahead)), null);
  // nothing behind your back is met
  assert.equal(partMet(f, o, line(-(6 - ahead), -(high - EYE), 0)), null);
  assert.equal(partMet({ ...f, x: -6 }, o, line(6, -0.3, 0)), null);
});

test('the parts begin and end where they should', () => {
  const o = { x: 0, y: 1, z: 0 };
  const b = BODY.remnant;
  const at = (high, side, kind = 'remnant') =>
    partMet({ kind, x: 5, y: 1 - high, z: -side, r: KINDS[kind].r, yaw: Math.PI }, o, [1, 0, 0])?.[0] ?? null;
  assert.equal(at(b.legs - 0.01, 0), 'legs');
  assert.equal(at(b.legs + 0.01, 0), 'body');
  assert.equal(at(1.05, b.wide - 0.01), 'body');
  assert.equal(at(1.05, b.wide + 0.01), 'arms');
  assert.equal(at(1.05, -b.wide - 0.01), 'arms');
  assert.equal(at(0.4, b.wide + 0.01), 'legs');
  assert.equal(at(1.05, KINDS.remnant.r + 0.05), 'arms');
  assert.equal(at(1.05, KINDS.remnant.r + 0.07), null);
  assert.equal(at(b.neck - 0.01, 0.3), 'arms');
  assert.equal(at(b.neck + 0.01, 0.3), null);
  assert.equal(at(-0.09, 0), 'legs');
  assert.equal(at(-0.11, 0), null);
  assert.equal(at(b.head[1], b.head[2] - 0.01), 'head');
  assert.equal(at(b.head[1], b.head[2] + 0.01), null);
  assert.equal(at(b.heart[1], b.heart[2] - 0.01), 'heart');
  assert.equal(at(b.heart[1], b.heart[2] + 0.01), 'body');
  // lint and rolls of cloth are the same all over, and a dummy has no head
  for (const kind of ['lint', 'bolt']) {
    assert.equal(at(0.05, 0, kind), 'body');
    assert.equal(at(KINDS[kind].tall + 0.09, 0, kind), 'body');
    assert.equal(at(KINDS[kind].tall + 0.11, 0, kind), null);
  }
  assert.equal(at(1.9, 0, 'dummy'), 'body');
  assert.equal(at(2, 0, 'dummy'), null);
});

test('steep lines meet a figure where they pass it', () => {
  const f = { kind: 'bolt', x: 3, y: 0, z: 0, r: KINDS.bolt.r, yaw: 0 };
  const o = { x: 0, y: 4, z: 0 };
  const n = Math.hypot(3, 3.4);
  const [part, far] = partMet(f, o, [3 / n, -3.4 / n, 0]);
  assert.equal(part, 'body');
  near(far, n);
});

test('every kind can be looked at in all the parts it has', () => {
  for (const [kind, b] of Object.entries(BODY)) {
    assert.ok(KINDS[kind] && b.legs < b.heart[1] && b.heart[1] < b.neck, kind);
    for (const part of ['head', 'heart'].filter(p => b[p])) {
      const { r, f } = facing({ kind });
      // the chest of somebody bent forward is behind the head, except from the back
      const back = kind === 'shearman' && part === 'heart';
      if (back) f.yaw = 0;
      look(r, f, back ? -b[part][0] : b[part][0], 0, b[part][1]);
      assert.equal(lookedAt(r)[2], part, kind);
      assert.equal(lookedAt(r)[0], f);
    }
  }
});

test('the nearest on the line is hit, nobody behind a wall, and never the dead', () => {
  const { r, f } = facing();
  const back = { ...structuredClone(f), id: 1, x: f.x + 3 };
  r.foes = [back, f];
  look(r, f, 0.06, 0, 1.32);
  assert.equal(lookedAt(r)[0], f);
  near(lookedAt(r)[1], Math.hypot(8 - 0.06, 1.32 - EYE), 0.02);
  f.mode = 'dead';
  assert.equal(lookedAt(r)[0], back);
  back.x = 500;
  assert.equal(lookedAt(r), undefined);
  // with a shuttle, both, each in its own part
  f.mode = 'rest';
  back.x = f.x + 3;
  r.me.arm = armOf('shuttle');
  const hits = shoot(r).filter(e => e.type === 'hit');
  assert.deepEqual(
    hits.map(e => e.id),
    [0, 1],
  );
  assert.equal(hits[0].damage, Math.round(55 * WORTH.heart));
});

test('each rag counts for the part it meets, and the best of them is told', () => {
  const { r, f } = facing({ far: 2.4, arm: 'rag-gun' });
  look(r, f, 0.15, 0, 1.74);
  const hit = shoot(r).find(e => e.type === 'hit');
  assert.equal(hit.part, 'head');
  assert.equal(r.tally.fine, 1);
  assert.equal(r.tally.hits, 1);
  assert.ok(hit.damage > 9 * WORTH.head && hit.damage <= 72 * WORTH.head, String(hit.damage));
  // the first rag flies aside and meets an arm, a later one the middle of the chest
  const mid = facing({ far: 2.4, arm: 'rag-gun' });
  look(mid.r, mid.f, 0.06, 0, 1.32);
  const chest = shoot(mid.r).find(e => e.type === 'hit');
  assert.equal(chest.part, 'heart');
  near(chest.high, 1.32, 0.2);
  const low = facing({ far: 2.4, arm: 'rag-gun' });
  look(low.r, low.f, 0, 0, 0.45);
  const legs = shoot(low.r).find(e => e.type === 'hit');
  assert.equal(legs.part, 'legs');
  assert.ok(legs.damage <= Math.round(72 * WORTH.legs));
  // of equal ones the first is told: it flies a little higher than the last
  near(legs.high, EYE + Math.tan(low.r.me.pitch + 0.02) * 2.4, 0.03);
});

test('help bends a near miss onto the body, but never onto head or heart', () => {
  const shot = help => {
    const { r, f } = facing({ how: { help } });
    look(r, f, 0, 0.62, 1.0);
    return shoot(r).find(e => e.type === 'hit');
  };
  assert.equal(shot(0), undefined);
  const bent = shot(2);
  assert.equal(bent.part, 'body');
  assert.equal(bent.damage, 12);
  near(bent.high, KINDS.remnant.tall / 2, 0.1);
  // a little over its head is near enough with strong help, and far over is not
  const over = (help, up) => {
    const { r, f } = facing({ how: { help } });
    look(r, f, 0, 0, KINDS.remnant.tall + 0.1);
    r.me.pitch += up;
    return shoot(r).find(e => e.type === 'hit')?.part;
  };
  assert.equal(over(3, 0.05), 'body');
  assert.equal(over(1, 0.05), undefined);
  assert.equal(over(3, 0.4), undefined);
  // one that goes past with help still flies where you look, not level
  const { r, f } = facing({ how: { help: 1 } });
  look(r, f, 0, 0, 4);
  const [end] = shoot(r).find(e => e.type === 'shot').ends;
  assert.ok(end.y > 3, String(end.y));
});

test('a bent shot through the chest counts as the body', () => {
  const { r, f } = facing({ kind: 'shearman', how: { help: 3 } });
  // its middle height is close to the heart, so a shot bent there would meet it
  BODY.shearman.heart[1] -= 0.2;
  look(r, f, 0, 1.2, 1.0);
  const hit = shoot(r).find(e => e.type === 'hit');
  BODY.shearman.heart[1] += 0.2;
  assert.equal(hit.part, 'body');
  assert.equal(hit.damage, 12);
});

test('how far over or under somebody you look', () => {
  const me = { y: 1, pitch: 0 };
  const foe = { kind: 'remnant', y: 1 };
  assert.equal(beyond(me, foe, 5), 0);
  near(beyond({ ...me, pitch: 0.5 }, foe, 5), 0.5 - Math.atan2(KINDS.remnant.tall - EYE, 5));
  near(beyond({ ...me, pitch: -0.5 }, foe, 5), 0.5 - Math.atan2(EYE, 5));
});

test('of two foes the one you look at the height of is meant', () => {
  const { r, f } = facing({ how: { help: 3 } });
  const high = { ...structuredClone(f), id: 1, x: f.x - 1, y: 2.4, z: f.z + 0.05 };
  r.foes.push(high);
  r.me.pitch = Math.atan2(0.9 - EYE, 8);
  assert.equal(onTarget(r), f);
  r.me.pitch = Math.atan2(2.4 + 1 - EYE, 7);
  assert.equal(onTarget(r), high);
  r.me.pitch = 1;
  assert.equal(onTarget(r), null);
  assert.ok(onTarget(r, HELP[3], true));
  r.how.free = false;
  assert.ok(onTarget(r));
});

test('beside and above add up when the nearest to the middle is looked for', () => {
  for (const turned of [false, true]) {
    const { r, f } = facing({ how: { help: 3 } });
    const beside = { ...structuredClone(f), id: 1, z: f.z + 0.4 };
    const above = { ...structuredClone(f), id: 2, y: 1.2, z: f.z };
    r.me.pitch = Math.atan2(1.2 - EYE, 8) - 0.09;
    r.foes = turned ? [above, beside] : [beside, above];
    assert.equal(onTarget(r), beside);
  }
});

test('the hook counts the part you look at, and the body for everybody else', () => {
  const { r, f } = facing({ far: 2, arm: 'hook' });
  const beside = { ...structuredClone(f), id: 1, z: f.z + 1 };
  r.foes.push(beside);
  look(r, f, 0.15, 0, 1.74);
  const hits = shoot(r).filter(e => e.type === 'hit');
  assert.deepEqual(
    hits.map(e => [e.part, e.damage]),
    [
      ['head', Math.round(35 * WORTH.head)],
      ['body', 35],
    ],
  );
  look(r, f, 0, 0, 0.3);
  assert.equal(shoot(r).find(e => e.type === 'hit').part, 'legs');
  // steam is everywhere at once
  r.me.arm = armOf('steam-lance');
  look(r, f, 0.15, 0, 1.74);
  assert.equal(shoot(r).find(e => e.type === 'hit').damage, 14);
  // and if the game aims the height, a part means nothing
  r.how.free = false;
  r.me.arm = armOf('hook');
  assert.equal(shoot(r).find(e => e.type === 'hit').damage, 35);
});

test('where the game aims the height, looking up changes nothing', () => {
  const { r, f } = facing({ how: { free: false } });
  play(r, { rise: 1, tilt: 0.3 }, 10);
  assert.equal(r.me.pitch, 0);
  const hit = shoot(r).find(e => e.type === 'hit');
  assert.equal(hit.part, 'body');
  assert.equal(hit.damage, 12);
  assert.equal(f.hp, 4988);
});

test('the mouse looks up and down at once, a key slowly and then faster, and not further than it should', () => {
  const { r } = facing();
  play(r, { tilt: 0.2 });
  near(r.me.pitch, 0.2);
  play(r, { tilt: -0.5 });
  near(r.me.pitch, -0.3);
  play(r, { tilt: 9 });
  assert.equal(r.me.pitch, LOOK);
  play(r, { tilt: -9 });
  assert.equal(r.me.pitch, -LOOK);
  r.me.pitch = 0;
  play(r, { rise: 1 });
  near(r.me.pitch, (0.7 + (1.1 * DT) / 0.28) * DT);
  const first = r.me.pitch;
  play(r, { rise: 1 }, 29);
  const then = r.me.pitch;
  play(r, { rise: 1 });
  near(r.me.pitch - then, 1.8 * DT);
  assert.ok(r.me.pitch - then > first * 2);
  play(r);
  assert.equal(r.me.lift, 0);
  play(r, { rise: -1 });
  assert.ok(r.me.pitch < then + 1.8 * DT);
  const slow = facing({ how: { turn: 0.5 } }).r;
  play(slow, { rise: 1 });
  near(slow.me.pitch, first / 2);
});

test('without a mouse the view settles on whoever is ahead, or level, after a moment and only with help', () => {
  const wait = Math.ceil(SETTLE / DT);
  const { r, f } = facing({ how: { help: 2 } });
  r.me.pitch = 0.8;
  play(r, { settle: true }, wait - 1);
  assert.equal(r.me.pitch, 0.8);
  play(r, { settle: true }, 120);
  assert.equal(beyond(r.me, f, 8), 0);
  near(r.me.pitch, Math.atan2(KINDS.remnant.tall / 2 - EYE, 8), 1e-3);
  // on the foe already, it stays where you put it: on the head, say
  look(r, f, 0.15, 0, 1.74);
  const head = r.me.pitch;
  r.me.pitch = 0.4;
  play(r, { settle: true, tilt: head - 0.4 });
  play(r, { settle: true }, 60);
  near(r.me.pitch, head);
  // with nobody there, level
  f.mode = 'dead';
  r.me.pitch = 0.6;
  play(r, { settle: true }, 200);
  near(r.me.pitch, 0, 1e-3);
  // touching the keys or the mouse starts the wait again, and it goes up as well as down
  f.mode = 'rest';
  r.me.pitch = -1;
  play(r, { settle: true, rise: -0.001 });
  play(r, { settle: true }, 10);
  assert.ok(r.me.pitch <= -1);
  play(r, { settle: true }, 200);
  assert.equal(beyond(r.me, f, 8), 0);
  for (const [how, input] of [
    [{ help: 0 }, { settle: true }],
    [{ help: 2 }, {}],
  ]) {
    const still = facing({ how }).r;
    still.me.pitch = 0.5;
    play(still, input, 120);
    assert.equal(still.me.pitch, 0.5);
  }
  const tilted = facing({ how: { help: 2 } }).r;
  play(tilted, { settle: true }, wait + 5);
  play(tilted, { settle: true, tilt: 0.5 });
  near(tilted.me.pitch, 0.5, 0.1);
  assert.equal(tilted.me.level, 0);
});

test('a foe on another height is found by settling', () => {
  const { r, f } = facing({ how: { help: 2 }, hall: HALL.map(row => row.replaceAll('a', 'u')) }); // a floor at 0.5
  for (let i = 0; i < 200; i++) {
    f.y = 1.5;
    play(r, { settle: true });
  }
  f.y = 1.5;
  near(r.me.y, 0.5);
  assert.equal(beyond(r.me, f, 8), 0);
  near(r.me.pitch, Math.atan2(1 + KINDS.remnant.tall / 2 - EYE, 8), 1e-3);
});

test('firing by itself waits until the height is right as well', () => {
  const { r, f } = facing({ how: { help: 1, auto: true } });
  r.me.pitch = 0.7;
  assert.equal(play(r).filter(e => e.type === 'shot').length, 0);
  look(r, f, 0, 0, 1);
  assert.equal(play(r).filter(e => e.type === 'shot').length, 1);
  const game = facing({ how: { help: 1, auto: true, free: false } });
  game.r.me.pitch = 0.7;
  assert.equal(play(game.r).filter(e => e.type === 'shot').length, 1);
});

test('the five difficulties: the gentlest hurts least, the hardest walks fastest, and each has the foes of its crew', () => {
  const order = [3, 0, 1, 2, 4].map(i => SKILL[i]);
  for (let i = 1; i < order.length; i++) {
    assert.ok(order[i].hurt > order[i - 1].hurt);
    assert.ok(order[i].warn < order[i - 1].warn);
    assert.ok(order[i].flies > order[i - 1].flies);
    assert.ok(order[i].starts > order[i - 1].starts);
    assert.ok(order[i].quick >= order[i - 1].quick);
    assert.ok(order[i].crew >= order[i - 1].crew);
  }
  const marks = put(
    HALL.map(r => '.'.repeat(r.length)),
    [
      [1, 1, '@'],
      [9, 1, 'r'],
      [9, 4, 'n'],
    ],
  );
  const count = skill => begin(level(HALL, marks), { skill }, 5).foes.length;
  assert.deepEqual([0, 1, 2, 3, 4].map(count), [1, 1, 2, 1, 2]);
  // how far one walks in a tick, toward you and sideways close by
  const walked = (skill, far) => {
    const { r, f } = facing({ far, how: { skill } });
    Object.assign(f, { mode: 'hunt', cool: 99, sees: true, left: 0 });
    const { x, z } = f;
    stepFoe(r, f, DT, []);
    return Math.hypot(f.x - x, f.z - z);
  };
  for (const [far, share] of [
    [10, 1],
    [4, 0.6],
  ])
    for (const skill of [1, 3, 4]) near(walked(skill, far), KINDS.remnant.speed * SKILL[skill].quick * share * DT, 1e-9);
});

test('a round kept before there was looking up and down can still be played', () => {
  const { r } = facing({ how: { free: false } });
  play(r, {}, 30);
  const old = keep(r);
  delete old.how.free;
  delete old.me.pitch;
  delete old.me.level;
  delete old.me.lift;
  delete old.me.chosen;
  delete old.tally.fine;
  const back = resume(r.level, old);
  assert.equal(back.how.free, false);
  assert.deepEqual([back.me.pitch, back.me.level, back.me.lift, back.me.chosen, back.tally.fine], [0, 0, 0, false, 0]);
  assert.equal(back.me.x, r.me.x);
  const now = facing().r;
  play(now, { tilt: 0.3, rise: 1 }, 3);
  now.tally.fine = 4;
  const again = resume(now.level, keep(now));
  assert.equal(again.me.pitch, now.me.pitch);
  assert.equal(again.me.lift, now.me.lift);
  assert.equal(again.tally.fine, 4);
  assert.equal(again.how.free, true);
  const wrong = keep(now);
  wrong.me.pitch = 'up';
  assert.equal(resume(now.level, wrong), null);
});

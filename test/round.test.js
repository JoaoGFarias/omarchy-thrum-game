import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { begin, step, keep, resume, around, doorAhead, IDLE, DT } from '../src/round.js';
import { KINDS, EYE, chance, turnTo, notice, newFoe, hurtFoe, hurtMe, stepFoe, stepShots, makeRoom, chest } from '../src/foes.js';
import { ARMS, START, armOf, onTarget, fire } from '../src/arms.js';
import { readLevel, cellOf } from '../src/level.js';
import { bot } from '../testlib/bot.js';
import { level, ROOM, blank, put } from '../testlib/levels.js';

const HALL = ['################', ...Array(6).fill(`#${'a'.repeat(14)}#`), `#${'a'.repeat(13)}X#`, '################'];
const none = HALL.map(r => '.'.repeat(r.length));
const room = (marks, how = {}, more = {}, plan = HALL) =>
  begin(
    level(
      plan,
      put(
        plan.map(r => '.'.repeat(r.length)),
        marks,
      ),
      more,
    ),
    { skill: 1, help: 2, ...how },
    5,
  );
const play = (r, input = {}, n = 1) => {
  const out = [];
  for (let i = 0; i < n; i++) out.push(...step(r, { ...IDLE, ...input }));
  return out;
};

const kindsOf = events => events.map(e => e.type);
const until = (r, type, input = {}, most = 1200) => {
  for (let i = 0; i < most; i++) {
    const e = step(r, { ...IDLE, ...input }).find(x => x.type === type);
    if (e) return e;
  }
  assert.fail(`never ${type}`);
};

const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);

// ---- Walking and turning
test('you are at full speed within a tenth of a second, and stop as fast', () => {
  const r = room([[1, 3, '@']]);
  play(r, { ahead: 1 }, 9);
  near(Math.hypot(r.me.vx, r.me.vz), 10, 0.6);
  const x = r.me.x;
  play(r, { ahead: 1 }, 60);
  near(r.me.x - x, 10, 0.3);
  play(r, {}, 9);
  assert.ok(r.me.vx < 0.6);
  play(r, {}, 60);
  assert.equal(r.me.vx, 0);
});

test('slantwise is no faster', () => {
  const r = room([[2, 3, '@']]);
  play(r, { ahead: 1, side: 1 }, 20);
  near(Math.hypot(r.me.vx, r.me.vz), 10, 0.2);
  assert.ok(r.me.z > 7);
});

test('a tap turns a little, holding turns fast, and letting go stops', () => {
  const r = room([[2, 3, '@']]);
  play(r, { turn: 1 }, 6);
  play(r, {}, 20);
  assert.ok(r.me.yaw > 0.1 && r.me.yaw < 0.25, String(r.me.yaw));
  assert.equal(r.me.spin, 0);
  const y = r.me.yaw;
  play(r, { turn: -1 }, 40);
  assert.ok(y - r.me.yaw > 2);
});

test('the mouse turns at once, and one key turns you round', () => {
  const r = room([[2, 3, '@']]);
  play(r, { spin: 0.4 });
  near(r.me.yaw, 0.4, 1e-9);
  play(r, { spin: -0.4, back: true });
  play(r, { back: true });
  play(r, {}, 15);
  near(Math.abs(r.me.yaw), Math.PI, 1e-6);
});

test('turning slows down over a foe, by the help asked for', () => {
  const swept = help => {
    const r = room(
      [
        [1, 3, '@'],
        [9, 3, 'r'],
      ],
      { help },
    );
    play(r, { turn: 1 }, 3);
    return r.me.yaw;
  };
  assert.ok(swept(3) < swept(1));
  assert.ok(swept(1) < swept(0));
});

test('the shortest way round is never more than half a turn', () => {
  near(turnTo(3, -3), Math.PI * 2 - 6, 1e-9);
  near(turnTo(-3, 3), 6 - Math.PI * 2, 1e-9);
  assert.equal(turnTo(1, 2), 1);
});

// ---- Weapons
test('tacks fly where you look, four a second, and stick in the wall', () => {
  const r = room([[1, 3, '@']]);
  const shots = play(r, { fire: true }, 61).filter(e => e.type === 'shot');
  assert.equal(shots.length, 5);
  assert.equal(r.me.ammo.tacks, 45);
  assert.equal(shots[0].ends[0].what, 'wall');
  near(shots[0].ends[0].x, 30, 0.01);
  assert.equal(r.tally.good, 0);
});

test('the aim is helped onto a foe that is nearly in the middle, but not without help', () => {
  const aim = help => {
    const r = room(
      [
        [1, 3, '@'],
        [11, 3, 'o'],
      ],
      { help },
    );
    r.me.yaw = 0.08;
    return onTarget(r);
  };
  assert.equal(aim(2).kind, 'overlooker');
  assert.equal(aim(0), null);
});

test('of two foes the one nearer to the middle is meant, and walls hide them', () => {
  const r = room([
    [1, 3, '@'],
    [11, 3, 'o'],
    [11, 4, 'r'],
  ]);
  r.me.yaw = 0.09;
  assert.equal(onTarget(r, 0.2).kind, 'remnant');
  r.me.yaw = 0;
  assert.equal(onTarget(r, 0.2).kind, 'overlooker');
  r.me.yaw = 0.09;
  r.foes[1].mode = 'dead';
  assert.equal(onTarget(r, 0.2).kind, 'overlooker');
  const w = room(
    [
      [1, 1, '@'],
      [5, 1, 'r'],
    ],
    {},
    {},
    ['#######', '#aa#aa#', '#aaaaX#', '#######'],
  );
  assert.equal(onTarget(w), null);
});

test('three tacks fell a remnant, and the second makes it flinch only if the first did not', () => {
  const r = room([
    [1, 3, '@'],
    [6, 3, 'r'],
  ]);
  r.foes[0].cool = 99;
  const e = play(r, { fire: true }, 40).filter(x => ['hit', 'kill'].includes(x.type));
  assert.deepEqual(kindsOf(e), ['hit', 'hit', 'kill']);
  assert.equal(e[0].flinch, true);
  assert.equal(r.tally.kills, 1);
  assert.equal(r.foes[0].mode, 'dead');
  assert.equal(e[2].torn, false);
});

test('rags at close range tear a figure apart, and shove what survives', () => {
  const r = room([
    [1, 3, '@'],
    [3, 3, 'r'],
    [2, 5, 'G'],
  ]);
  r.me.arms = [0, 1, 2];
  r.me.arm = 2;
  r.me.ammo.rags = 3;
  const e = play(r, { fire: true });
  assert.equal(e.find(x => x.type === 'kill').torn, true);
  const p = room([
    [1, 3, '@'],
    [5, 3, 'p'],
  ]);
  p.me.arms = [0, 1, 2];
  p.me.arm = 2;
  p.me.ammo.rags = 3;
  const hit = play(p, { fire: true }).find(x => x.type === 'hit' || x.type === 'kill');
  assert.ok(hit.push[0] > 2);
  assert.equal(p.me.ammo.rags, 2);
});

test('the hook needs no ammunition, reaches a short way and is quiet', () => {
  const r = room([
    [1, 3, '@'],
    [2, 3, 'r'],
    [12, 3, 'r'],
  ]);
  r.foes[1].yaw = 0;
  r.me.arm = 0;
  const e = play(r, { fire: true });
  assert.ok(e.some(x => x.type === 'kill'));
  assert.equal(r.foes[1].mode, 'idle');
  r.me.yaw = Math.PI;
  r.me.cool = 0;
  assert.equal(play(r, { fire: true }).find(x => x.type === 'shot').ends[0].what, 'wall');
  r.me.yaw = 0;
  r.me.cool = 0;
  assert.equal(play(r, { fire: true }).find(x => x.type === 'shot').ends.length, 0);
});

test('empty clicks once, until you let go', () => {
  const r = room([[1, 3, '@']]);
  r.me.ammo.tacks = 0;
  assert.equal(play(r, { fire: true }, 30).filter(e => e.type === 'empty').length, 1);
  play(r);
  assert.equal(play(r, { fire: true }).length, 1);
});

test('a line passes over, behind and beside whoever isn’t in it', () => {
  const r = room(
    [
      [4, 3, '@'],
      [6, 3, 'r'],
      [2, 3, 'r'],
      [6, 6, 'r'],
    ],
    { help: 0 },
  );
  for (const f of r.foes) f.cool = 99;
  r.foes[1].y = -5;
  const out = [];
  fire(r, out);
  assert.equal(out.length, 1);
  assert.equal(out[0].ends[0].what, 'wall');
});

test('tools change by number or in turn, and only those you have', () => {
  const r = room([[1, 3, '@']]);
  assert.equal(play(r, { pick: 1 })[0].arm, 'hook');
  assert.equal(play(r, { pick: 3 }).length, 0);
  assert.equal(play(r, { pick: 1 }).length, 0);
  play(r, { next: true });
  assert.equal(ARMS[r.me.arm].id, 'tack-gun');
  play(r, { next: true });
  assert.equal(r.me.arm, 0);
});

test('it can fire by itself when it is on someone', () => {
  const r = room(
    [
      [1, 3, '@'],
      [9, 3, 'r'],
    ],
    { auto: true },
  );
  assert.ok(kindsOf(play(r)).includes('shot'));
  const h = room(
    [
      [1, 3, '@'],
      [9, 3, 'r'],
    ],
    { auto: true },
  );
  h.me.arm = 0;
  assert.ok(!kindsOf(play(h)).includes('shot'));
  h.foes[0].x = h.me.x + 1.5;
  assert.ok(kindsOf(play(h)).includes('shot'));
});

test('the hook reaches 2.3 m and a foe’s width, on one height, and shoves what it hits', () => {
  const swing = (dx, dy = 0, up = 0, yaw = 0, x = 9) => {
    const r = room([
      [4, 3, '@'],
      [6, 3, 'p'],
    ]);
    const f = r.foes[0];
    Object.assign(r.me, { x, y: up, yaw, arm: 0 });
    Object.assign(f, { x: x + Math.cos(yaw) * dx, z: r.me.z + Math.sin(yaw) * dx, y: up + dy });
    const out = [];
    fire(r, out);
    return { r, f, shot: out[0], hit: out.find(e => e.type === 'hit') };
  };
  assert.ok(swing(2.7).hit);
  assert.ok(!swing(2.9).hit);
  assert.ok(swing(2, 1.2).hit);
  assert.ok(!swing(2, 1.4).hit);
  assert.ok(swing(2, 0, 2).hit);
  const { r, f, shot, hit } = swing(2, 0, 0, Math.PI / 2);
  assert.deepEqual(shot.ends, [{ ...chest(f), n: null, what: 'foe' }]);
  near(hit.push[0], 0, 1e-9);
  near(hit.push[1], 3.5, 1e-9);
  near(swing(2).hit.push[0], 3.5, 1e-9);
  assert.deepEqual([r.tally.shots, r.tally.hits, r.tally.good], [1, 1, 1]);
  assert.deepEqual(r.me.ammo, START);
  assert.equal(swing(1.3, 0, 0, 0, 28.2).shot.ends.length, 1);
  const wall = swing(-5, 0, 0, 0, 28.2).shot.ends;
  assert.equal(wall.length, 1);
  assert.deepEqual([wall[0].n[0], wall[0].n[1], wall[0].what], [-1, 0, 'wall']);
  assert.equal(swing(-5, 0, 0, 0, 27.6).shot.ends.length, 0);
});

test('a tack ends where it should, and hits only at the height of the figure', () => {
  const shoot = (y, yaw = 0) => {
    const r = room(
      [
        [1, 3, '@'],
        [6, 3, 'p'],
      ],
      { help: 0 },
    );
    const out = [];
    r.foes[0].y = y;
    r.me.yaw = yaw;
    fire(r, out);
    return out;
  };
  const end = shoot(0)[0].ends[0];
  assert.deepEqual([end.what, end.n], ['foe', null]);
  near(end.x, 12.5, 0.02);
  const south = shoot(0, Math.PI / 2)[0].ends[0];
  near(south.z, 16, 1e-6);
  near(south.x, 3, 1e-6);
  assert.deepEqual(
    south.n.map(v => v + 0),
    [0, 0, -1],
  );
  const over = y => {
    const r = room(
      [
        [1, 3, '@'],
        [6, 3, 'p'],
        [11, 3, 'p'],
      ],
      { help: 0 },
    );
    const out = [];
    const [a, b] = r.foes;
    [a.x, b.x] = [b.x, a.x];
    b.y = y;
    fire(r, out);
    return out.find(e => e.type === 'hit').id === b.id;
  };
  assert.deepEqual([over(0), over(1.35), over(1.75)], [true, true, false]);
});

test('nobody is aimed at beyond 60 m, and of two in one line the first is meant', () => {
  const wide = ['#'.repeat(40), `#${'a'.repeat(37)}X#`, '#'.repeat(40)];
  const far = x =>
    onTarget(
      room(
        [
          [1, 1, '@'],
          [x, 1, 'r'],
        ],
        {},
        {},
        wide,
      ),
    );
  assert.ok(far(30));
  assert.equal(far(35), null);
  assert.equal(
    onTarget(
      room(
        [
          [1, 1, '@'],
          [5, 1, 'r'],
          [9, 1, 'o'],
        ],
        {},
        {},
        wide,
      ),
    ).kind,
    'remnant',
  );
});

test('the last tack is followed by a click', () => {
  const r = room([[1, 3, '@']]);
  r.me.ammo.tacks = 1;
  assert.deepEqual(kindsOf(play(r, { fire: true }, 40)), ['shot', 'empty']);
});

// ---- The Seconds
test('a figure that sees you wakes, shows its attack, throws, and the pins hurt', () => {
  const r = room([
    [1, 3, '@'],
    [7, 3, 'r'],
  ]);
  const woke = until(r, 'wake');
  assert.equal(woke.kind, 'remnant');
  const warned = until(r, 'warn');
  const t = r.t;
  assert.equal(warned.lasts, 0.5);
  until(r, 'throw');
  near(r.t - t, 0.5, 0.03);
  assert.equal(until(r, 'hurt').damage, 12);
  assert.equal(r.me.hp, 88);
});

test('a sidestep is enough to let pins go by', () => {
  const r = room([
    [1, 3, '@'],
    [7, 3, 'r'],
  ]);
  until(r, 'throw');
  const out = play(r, { side: 1 }, 20);
  out.push(...play(r, {}, 170));
  assert.ok(!kindsOf(out).includes('hurt'));
  assert.ok(kindsOf(out).includes('stick'));
});

test('who looks away sleeps on, unless you come close or make a noise', () => {
  const r = room(
    [
      [1, 3, '@'],
      [9, 3, 'r'],
    ],
    {},
    { things: { r: { enemy: 'remnant', face: 'east' } } },
  );
  play(r, {}, 120);
  assert.equal(r.foes[0].mode, 'idle');
  r.me.yaw = 1;
  play(r, { fire: true });
  assert.equal(r.foes[0].mode, 'hunt');
  const c = room(
    [
      [1, 3, '@'],
      [2, 3, 'r'],
    ],
    {},
    { things: { r: { enemy: 'remnant', face: 'east' } } },
  );
  until(c, 'wake');
});

test('a shut door keeps the noise in', () => {
  const r = room(
    [
      [1, 1, '@'],
      [5, 1, 'r'],
    ],
    {},
    { things: { r: { enemy: 'remnant', face: 'east' } } },
    ['########', '#aaDaaX#', '########'],
  );
  r.me.yaw = Math.PI;
  play(r, { fire: true }, 20);
  assert.equal(r.foes[0].mode, 'idle');
});

test('the overlooker’s thread follows you, holds still, and then cuts', () => {
  const r = room([
    [1, 3, '@'],
    [10, 3, 'o'],
  ]);
  until(r, 'warn');
  play(r);
  assert.ok(r.foes[0].aim);
  near(r.foes[0].aim[2], 7, 0.5);
  assert.equal(until(r, 'hurt').by, 'overlooker');
  const s = room([
    [1, 3, '@'],
    [10, 3, 'o'],
  ]);
  until(s, 'warn');
  play(s, {}, 34);
  assert.ok(!kindsOf(play(s, { side: 1 }, 20)).includes('hurt'));
});

test('stepping behind a column breaks the thread', () => {
  const r = room([
    [1, 3, '@'],
    [3, 3, 'i'],
    [10, 3, 'o'],
  ]);
  r.foes[0].mode = 'hunt';
  r.foes[0].sees = true;
  const out = [];
  r.map = r.map;
  Object.assign(r.foes[0], { mode: 'warn', left: 0.001, aim: null });
  stepFoe(r, r.foes[0], DT, out);
  assert.deepEqual(kindsOf(out), ['thread']);
});

test('a shearman runs at you, shows its shears, and leaps', () => {
  const r = room([
    [1, 3, '@'],
    [12, 3, 'p'],
  ]);
  until(r, 'wake');
  const t = r.t;
  until(r, 'warn');
  assert.ok(r.t - t < 4.5);
  until(r, 'leap');
  assert.equal(until(r, 'hurt').damage, 18);
});

test('two loads of rags stop its charge', () => {
  const r = room([
    [1, 3, '@'],
    [4, 3, 'p'],
  ]);
  r.me.arms.push(2);
  r.me.arm = 2;
  r.me.ammo.rags = 5;
  assert.equal(until(r, 'hit', { fire: true }).flinch, true);
  assert.equal(r.foes[0].mode, 'hurt');
  until(r, 'kill', { fire: true });
  assert.equal(r.me.hp, 100);
});

test('an attack is broken off by a hit that hurts enough', () => {
  const r = room([
    [1, 3, '@'],
    [7, 3, 'r'],
  ]);
  until(r, 'warn');
  play(r, { fire: true });
  assert.equal(r.foes[0].mode, 'hurt');
  play(r, {}, 30);
  assert.equal(r.foes[0].mode, 'hunt');
});

test('it walks round corners to find you', () => {
  const plan = ['########', '#aaaaaa#', '#aa##aa#', '#aa##aa#', '#aaaaaX#', '########'];
  const r = room(
    [
      [1, 4, '@'],
      [6, 1, 'r'],
    ],
    {},
    {},
    plan,
  );
  notice(r.foes[0], [], 0);
  r.foes[0].cool = 99;
  const far = () => Math.hypot(r.foes[0].x - r.me.x, r.foes[0].z - r.me.z);
  const was = far();
  play(r, {}, 240);
  assert.ok(far() < was - 3, `${was} ${far()}`);
});

test('where there is no way to you it waits, and still attacks what it sees', () => {
  const r = room(
    [
      [1, 1, '@'],
      [5, 1, 'r'],
    ],
    {},
    {},
    ['########', '#aahhhh#', '#aaaaaX#', '########'],
  );
  r.level.floor[13] = 3;
  r.foes[0].y = 1.2;
  notice(r.foes[0], [], 99);
  r.foes[0].cool = 99;
  r.level.solid[cellOf(r.level, 7, 5)] = 0;
  const p = room(
    [
      [1, 1, '@'],
      [5, 1, 'r'],
    ],
    {},
    {},
    ['########', '#aawaa##', '#X######', '########'],
  );
  notice(p.foes[0], [], 99);
  p.foes[0].cool = 99;
  const x = p.foes[0].x;
  play(p, {}, 60);
  assert.equal(p.foes[0].x, x);
});

test('close by it sidles, steps back from your face, and turns at walls', () => {
  const r = room([
    [4, 3, '@'],
    [6, 3, 'r'],
  ]);
  notice(r.foes[0], [], 0);
  r.foes[0].cool = 1e6;
  const f = r.foes[0];
  const z = new Set();
  let turns = 0;
  let was = f.drift;
  for (let i = 0; i < 1500; i++) {
    play(r);
    z.add(Math.round(f.z));
    if (f.drift !== was) {
      turns++;
      was = f.drift;
    }
  }
  assert.ok(z.size > 3);
  assert.ok(turns > 3);
  f.x = r.me.x + 1.5;
  f.z = r.me.z;
  f.sees = true;
  play(r, {}, 20);
  assert.ok(f.x - r.me.x > 1.6);
});

test('hit by another kind it turns on them for six seconds; its own kind never hits it', () => {
  const r = room([
    [1, 3, '@'],
    [9, 3, 'r'],
    [6, 3, 'p'],
    [5, 3, 'r'],
  ]);
  const [a, p, b] = r.foes;
  const out = [];
  r.me.z = 13;
  for (const f of r.foes) {
    f.mode = 'hunt';
    f.cool = 99;
  }
  p.mode = 'rest';
  p.left = 9;
  b.mode = 'rest';
  b.left = 9;
  r.shots.push({ x: 17, y: 1, z: 7, vx: -6, vy: 0, vz: 0, by: a.id, age: 0 });
  for (let i = 0; i < 60; i++) out.push(...play(r));
  assert.equal(out.find(e => e.type === 'hit').id, p.id);
  assert.equal(p.foe, a.id);
  assert.ok(p.grudge > 4);
  p.left = 0;
  p.cool = 0;
  for (let i = 0; i < 300 && a.mode !== 'dead'; i++) out.push(...play(r));
  assert.ok(out.some(e => e.type === 'leap'));
  assert.equal(a.mode, 'dead');
  assert.equal(out.find(e => e.type === 'kill').mine, false);
  assert.equal(r.tally.kills, 0);
  play(r);
  assert.equal(p.grudge, 0);
  r.shots.push({ x: b.x + 2, y: 1, z: b.z, vx: -6, vy: 0, vz: 0, by: a.id, age: 0 });
  const hp = b.hp;
  play(r, {}, 60);
  assert.equal(b.hp, hp);
});

test('a grudge runs out, and nobody strikes the dead', () => {
  const r = room([
    [1, 6, '@'],
    [9, 1, 'r'],
    [9, 2, 'p'],
  ]);
  const [a, p] = r.foes;
  const out = [];
  hurtFoe(r, p, 5, a, [0, 0], out);
  assert.equal(p.grudge, 6);
  p.cool = a.cool = 99;
  a.mode = 'hunt';
  play(r, {}, 380);
  assert.equal(p.grudge <= 0, true);
  Object.assign(p, { mode: 'leap', left: 0.1, grudge: 1, aim: null, x: a.x - 1, z: a.z, yaw: 0 });
  a.mode = 'dead';
  r.foes[0].hp = 0;
  const hp = a.hp;
  stepFoe(r, p, DT, out);
  assert.equal(a.hp, hp);
});

test('only three start an attack in the same half second, more on hard and fewer on easy', () => {
  const most = skill => {
    const r = room([[1, 3, '@'], ...[0, 1, 2, 3, 4, 5].map(i => [8 + (i % 2), 1 + i, 'r'])], { skill });
    for (const f of r.foes) {
      f.mode = 'hunt';
      f.sees = true;
      f.yaw = Math.atan2(r.me.z - f.z, r.me.x - f.x);
    }
    return play(r, {}, 8).filter(e => e.type === 'warn').length;
  };
  assert.deepEqual([most(0), most(1), most(2)], [2, 3, 5]);
});

test('difficulty changes who is there, how long they warn and how much it hurts', () => {
  const easy = room(
    [
      [1, 3, '@'],
      [7, 3, 'r'],
      [9, 3, 'n'],
    ],
    { skill: 0 },
  );
  const hard = room(
    [
      [1, 3, '@'],
      [7, 3, 'r'],
      [9, 3, 'n'],
    ],
    { skill: 2 },
  );
  assert.deepEqual([easy.foes.length, hard.foes.length], [1, 2]);
  assert.ok(until(easy, 'warn').lasts > 0.6);
  assert.ok(until(hard, 'warn').lasts < 0.45);
  assert.equal(until(easy, 'hurt').damage, 6);
});

test('they make room for each other and for you', () => {
  const r = room([
    [4, 3, '@'],
    [5, 3, 'r'],
    [6, 3, 'p'],
  ]);
  const [a, b] = r.foes;
  a.mode = b.mode = 'rest';
  a.left = b.left = 9;
  a.x = r.me.x + 0.2;
  b.x = a.x + 0.1;
  for (let i = 0; i < 20; i++) makeRoom(r, DT);
  assert.ok(Math.hypot(a.x - r.me.x, a.z - r.me.z) > 1.69);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.8);
  a.x = 20;
  b.x = 20.1;
  b.z = a.z;
  b.y = 5;
  makeRoom(r, DT);
  assert.equal(b.x, 20.1);
  b.y = 0;
  b.x = a.x;
  makeRoom(r, DT);
  assert.deepEqual([a.x, b.x, a.y, b.y], [20, 20, 0, 0]);
});

test('nobody stands so near that they fill the view, and shears still reach you', () => {
  const r = room(
    [
      [1, 3, '@'],
      [8, 3, 'p'],
    ],
    { skill: 0 },
  );
  r.me.hp = 1e6;
  let least = 9;
  let hurt = 0;
  for (let i = 0; i < 600; i++) {
    hurt += play(r).filter(e => e.type === 'hurt').length;
    least = Math.min(least, Math.hypot(r.foes[0].x - r.me.x, r.foes[0].z - r.me.z));
  }
  assert.ok(least > 1.6, `${least}`);
  assert.ok(hurt > 3, `${hurt}`);
});

test('padding takes a third, and at nothing you are lost', () => {
  const r = room([[1, 3, '@']]);
  const out = [];
  r.me.pad = 2;
  hurtMe(r, 12, { x: 9, y: 1, z: 7 }, 'shearman', out);
  assert.deepEqual([r.me.pad, r.me.hp], [0, 90]);
  hurtMe(r, 200, r.me, 'shearman', out);
  assert.deepEqual([r.over, r.by, r.me.hp], ['lost', 'shearman', 0]);
  assert.equal(out.at(-1).type, 'lost');
  hurtMe(r, 5, r.me, 'remnant', out);
  assert.equal(r.by, 'shearman');
  assert.deepEqual(play(r), []);
});

test('the dead lie as they were pushed, and shots grow old', () => {
  const r = room([
    [1, 6, '@'],
    [9, 1, 'r'],
  ]);
  const f = r.foes[0];
  const out = [];
  hurtFoe(r, f, 30, null, [0, 0], out);
  assert.equal(f.yaw, Math.PI);
  f.vx = 0.04;
  play(r);
  assert.equal(f.vx, 0);
  r.shots.push({ x: 5, y: 1, z: 3, vx: 0.01, vy: 0, vz: 0, by: 0, age: 7.99 });
  play(r);
  assert.equal(r.shots.length, 0);
  assert.equal(chest(r.me).y, 1.35);
});

// ---- The Seconds, exactly
const one = (kind, x = 6, more = {}, how = {}, plan = HALL) => {
  const r = room(
    [
      [1, 3, '@'],
      [x, 3, kind],
    ],
    how,
    {},
    plan,
  );
  const f = r.foes[0];
  Object.assign(f, { mode: 'hunt', sees: true, cool: 99, yaw: Math.PI }, more);
  return {
    r,
    f,
    me: r.me,
    out: [],
    go(n = 1) {
      for (let i = 0; i < n; i++) {
        r.tick++;
        stepFoe(r, f, DT, this.out);
      }
      return this;
    },
  };
};

test('padding gives way as much as it keeps off', () => {
  const { r, me, out } = one('r');
  me.pad = 40;
  hurtMe(r, 12, me, 'remnant', out);
  assert.deepEqual([me.pad, me.hp, out[0].damage, r.tally.hurt], [36, 92, 8, 8]);
});

test('a hit is felt: which way it falls, when it is torn, when it flinches, and whom it blames', () => {
  const { r, f, out } = one('p');
  const [a] = room([
    [1, 3, '@'],
    [3, 3, 'r'],
  ]).foes;
  assert.equal(newFoe(r.level.foes[0], 0).torn, false);
  f.sees = false;
  hurtFoe(r, f, 34, a, [0, 0], out);
  assert.equal(out[0].flinch, true);
  assert.deepEqual([f.foe, f.grudge, f.sees, f.sore], [0, 6, true, 0]);
  const small = one('p');
  hurtFoe(small.r, small.f, 33, null, [0, 0], small.out);
  assert.equal(small.out[0].flinch, false);
  for (const [damage, push, torn, yaw] of [
    [80, [2, 0], true, Math.PI],
    [79, [0, 2], false, -Math.PI / 2],
  ]) {
    const k = one('p');
    hurtFoe(k.r, k.f, damage, null, push, k.out);
    assert.equal(k.f.torn, torn);
    near(Math.abs(turnTo(k.f.yaw, yaw)), 0, 1e-9);
  }
});

test('nobody sees further than 34 m, and shears need you in front and on one height', () => {
  const wide = ['#'.repeat(40), ...Array(4).fill(`#${'a'.repeat(38)}#`), `#${'a'.repeat(37)}X#`, '#'.repeat(40)];
  for (const [x, sees] of [
    [17, true],
    [20, false],
  ]) {
    const o = one('o', x, {}, {}, wide);
    o.f.speed = 0;
    o.go(6);
    assert.equal(o.f.sees, sees);
  }
  const leap = more => {
    const o = one('p', 2, { mode: 'leap', left: 0.1, yaw: Math.PI });
    if (more.high !== undefined) {
      o.f.y = more.high;
      o.me.y = more.low;
    }
    if (more.yaw !== undefined) o.f.yaw = more.yaw;
    o.go(1);
    return o.out.some(e => e.type === 'hurt');
  };
  assert.deepEqual([leap({}), leap({ yaw: 0 }), leap({ high: 0, low: 2 }), leap({ high: 2, low: 2 })], [true, false, false, true]);
  const start = (kind, x, high, low) => {
    const o = one(kind, x, { cool: 0 });
    o.f.y = high;
    o.me.y = low;
    o.go(1);
    return o.f.mode;
  };
  assert.deepEqual([start('p', 2, 0, 2), start('p', 2, 2, 2), start('r', 6, 0, 2)], ['hunt', 'warn', 'warn']);
});

test('only you are warned longer or shorter by the difficulty', () => {
  const r = room(
    [
      [1, 6, '@'],
      [6, 1, 'r'],
      [9, 1, 'p'],
    ],
    { skill: 2 },
  );
  const [a, b] = r.foes;
  const out = [];
  Object.assign(a, { mode: 'hunt', sees: true, cool: 0, yaw: 0, foe: b.id, grudge: 5 });
  stepFoe(r, a, DT, out);
  assert.equal(out.find(e => e.type === 'warn').lasts, KINDS.remnant.warn);
});

test('pins fly straight at your chest, at their own speed', () => {
  const o = one('r', 6, { mode: 'warn', left: 0.001, whole: 1 });
  o.f.y = 0.8;
  o.me.z += 3;
  o.go(1);
  const [s] = o.r.shots;
  const v = [s.vx, s.vy, s.vz];
  const c = chest(o.me);
  const d = [c.x - s.x, c.y - s.y, c.z - s.z];
  const far = Math.hypot(...d);
  near(Math.hypot(...v), 6.6, 1e-9);
  v.forEach((k, i) => near(k / 6.6, d[i] / far, 1e-9));
});

test('the thread follows its victim, holds still at the end, and is the only thing that aims', () => {
  const turned = (kind, left) => {
    const o = one(kind, 6, { mode: 'warn', left, whole: 1, aim: kind === 'o' ? [1, 1, 1] : null });
    o.me.z += 3;
    o.go(1);
    return o;
  };
  assert.equal(turned('o', 0.2).f.yaw, Math.PI);
  assert.notEqual(turned('o', 0.5).f.yaw, Math.PI);
  assert.notEqual(turned('r', 0.2).f.yaw, Math.PI);
  assert.equal(turned('r', 0.4).f.aim, null);
  assert.deepEqual(turned('o', 0.2).f.aim, [1, 1, 1]);
  const { f, me } = turned('o', 0.5);
  const eye = [f.x, f.y + KINDS.overlooker.tall * 0.9, f.z];
  const c = chest(me);
  const way = v => {
    const n = Math.hypot(...v);
    return v.map(k => k / n);
  };
  const a = way(f.aim.map((v, i) => v - eye[i]));
  const b = way([c.x - eye[0], c.y - eye[1], c.z - eye[2]]);
  a.forEach((v, i) => near(v, b[i], 1e-6));
});

test('a thread cuts whoever is within reach of its line, and nobody beside, beyond or behind it', () => {
  const cut = (u, along, off, len = 9) => {
    const o = one('o', 7, { mode: 'warn', left: 0.001, whole: 1 });
    const { f, me } = o;
    const eye = [f.x, f.y + KINDS.overlooker.tall * 0.9, f.z];
    const at = eye.map((v, i) => v + u[i] * along + off[i]);
    f.aim = eye.map((v, i) => v + u[i] * len);
    Object.assign(me, { x: at[0], y: at[1] - (EYE - 0.25), z: at[2] });
    const aim = [...f.aim];
    o.go(1);
    const e = o.out.find(x => x.type === 'thread');
    assert.deepEqual([e.from, e.to], [eye, aim]);
    assert.equal(f.aim, null);
    return o.out.some(x => x.type === 'hurt');
  };
  for (const v of [
    [-3, 0.8, 2],
    [-2, -0.7, -3],
    [2.5, -0.6, 1.5],
  ]) {
    const n = Math.hypot(...v);
    const u = v.map(k => k / n);
    const flat = Math.hypot(u[0], u[2]);
    const side = [-u[2] / flat, 0, u[0] / flat];
    const up = [(-u[0] * u[1]) / flat, flat, (-u[2] * u[1]) / flat];
    const by = (d, k) => d.map(w => w * k);
    const reach = 0.55 / Math.hypot(up[0], up[1] * 0.6, up[2]);
    assert.deepEqual(
      [
        cut(u, 6, by(side, 0.53)),
        cut(u, 6, by(side, 0.57)),
        cut(u, 6, by(side, -0.53)),
        cut(u, 6, by(up, reach - 0.02)),
        cut(u, 6, by(up, reach + 0.02)),
        cut(u, 6, by(up, 0.02 - reach)),
      ],
      [true, false, true, true, false, true],
    );
    assert.deepEqual([cut(u, 6, [0, 0, 0], 5.6), cut(u, 6, [0, 0, 0], 5.4), cut(u, -0.4, [0, 0, 0])], [true, false, false]);
  }
});

test('pins hit from the feet to just above the eyes, and leave their mark on walls', () => {
  const fly = (y, me = 0) => {
    const o = one('r', 9);
    o.r.me.y = me;
    o.r.shots.push({ x: 4.5, y, z: 7, vx: -6, vy: 0, vz: 0, by: 0, age: 0 });
    for (let i = 0; i < 40; i++) stepShots(o.r, DT, o.out);
    return o.out.map(e => e.type);
  };
  assert.deepEqual([fly(1.7), fly(1.9), fly(1.9, 2), fly(2.1, 2)], [['hurt'], ['stick'], ['stick'], ['hurt']]);
  const past = (y, high) => {
    const r = room([
      [1, 6, '@'],
      [9, 3, 'r'],
      [4, 3, 'p'],
    ]);
    const out = [];
    r.foes.find(f => f.kind === 'shearman').y = high;
    r.shots.push({ x: 12, y, z: 7, vx: -6, vy: 0, vz: 0, by: r.foes.findIndex(f => f.kind === 'remnant'), age: 0 });
    for (let i = 0; i < 160; i++) stepShots(r, DT, out);
    return out;
  };
  assert.deepEqual(
    [past(1.6, 0), past(1.8, 0), past(1.5, 1.6), past(1.7, 1.6)].map(o => (o.some(e => e.type === 'hit') ? 'hit' : o[0].type)),
    ['hit', 'stick', 'stick', 'hit'],
  );
  assert.deepEqual(
    past(1.8, 0)[0].n.map(v => v + 0),
    [1, 0, 0],
  );
});

// ---- Doors, things and events
const LONG = ['###########', '#aabbDaCaX#', '###########'];
test('doors open when asked to, card doors only with their card', () => {
  const r = room([[4, 1, '@']], {}, {}, LONG);
  assert.equal(doorAhead(r), 0);
  assert.equal(play(r, { use: true })[0].type, 'door');
  assert.equal(doorAhead(r), -1);
  play(r, { ahead: 1 }, 40);
  assert.equal(r.doors[0], 1);
  near(r.me.x, 14.5, 0.1);
  assert.deepEqual(kindsOf(play(r, { use: true })), ['locked']);
  r.me.cards.push('comb');
  assert.equal(play(r, { use: true })[0].kind, 'comb');
  r.me.yaw = Math.PI;
  assert.deepEqual(play(r, { use: true }), []);
});

test('things are taken when they are of use', () => {
  const r = room([
    [1, 3, '@'],
    [3, 3, 't'],
    [4, 3, 'L'],
    [5, 3, 'P'],
    [6, 3, 'G'],
    [7, 3, 'g'],
    [8, 3, 'G'],
    [9, 3, '*'],
  ]);
  const out = play(r, { ahead: 1 }, 110)
    .filter(e => e.type === 'take')
    .map(e => e.what);
  assert.deepEqual(out, ['tacks', 'padding', 'rag-gun', 'rags', 'rag-gun', 'comb']);
  assert.deepEqual([r.me.ammo.tacks, r.me.ammo.rags, r.me.pad, r.me.arm], [70, 18, 40, 2]);
  r.me.ammo.tacks = 200;
  r.me.hp = 95;
  r.me.x = 5;
  r.goods[0].gone = false;
  const again = play(r, { ahead: 1 }, 25);
  assert.deepEqual(
    again.filter(e => e.type === 'take').map(e => e.what),
    ['liniment'],
  );
  assert.equal(r.me.hp, 100);
  r.goods[1].gone = false;
  r.goods[1].y = 3;
  r.me.x = 9;
  play(r);
  assert.equal(r.goods[1].gone, false);
});

test('events open, wake and say, each once', () => {
  const r = room(
    [
      [1, 1, '@'],
      [4, 1, '*'],
      [8, 1, 'r'],
    ],
    {},
    {
      events: [
        { when: { enter: 'b' }, then: [{ say: { en: 'Hm.' } }, { open: 'D' }] },
        { when: { open: 'D' }, then: [{ wake: 'a' }] },
        { when: { take: 'comb' }, then: [{ open: 'D' }] },
      ],
      things: { r: { enemy: 'remnant', face: 'east' } },
    },
    LONG,
  );
  const out = play(r, { ahead: 1 }, 50);
  assert.equal(out.filter(e => e.type === 'say').length, 1);
  assert.equal(out.filter(e => e.type === 'door').length, 1);
  assert.equal(r.foes[0].mode !== 'idle', true);
  assert.deepEqual(r.fired, [true, true, true]);
});

test('a secret counts when you step in, and the exit ends the round', () => {
  const r = room([[1, 1, '@']], {}, {}, ['##########', '#aaaSssaX#', '##########']);
  assert.equal(until(r, 'door', { ahead: 1, use: true }).secret, true);
  until(r, 'secret', { ahead: 1 });
  assert.equal(r.found, 1);
  until(r, 'won', { ahead: 1 });
  assert.equal(r.over, 'won');
});

test('a round begins like this', () => {
  const r = room(
    [
      [1, 3, '@'],
      [4, 3, 't'],
      [5, 3, 'J'],
      [6, 3, 'r'],
    ],
    {},
    { things: { J: { item: 'rags', from: 'hard' } } },
  );
  const { me, foes, goods, ...rest } = keep(r);
  assert.deepEqual(rest, {
    id: 'test/room',
    how: { skill: 1, help: 2, auto: false, turn: 1, free: false, gear: null },
    t: 0,
    tick: 0,
    seed: 5,
    over: null,
    by: null,
    noise: false,
    starts: [],
    doors: [],
    opening: [],
    shots: [],
    fired: [],
    seen: [false, false],
    found: 0,
    drained: [],
    tally: { shots: 0, good: 0, hits: 0, fine: 0, kills: 0, hurt: 0, goods: 0 },
  });
  assert.deepEqual(me, {
    x: 3,
    y: 0,
    z: 7,
    yaw: 0,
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
    pad: 0,
    cards: [],
    arms: [0, 1],
    arm: 1,
    cool: 0,
    swap: 0,
    whirl: 0,
    dry: false,
    ammo: { tacks: 50, rags: 0, bobbins: 0, shuttles: 0, steam: 0 },
  });
  assert.deepEqual(goods, [{ id: 0, sort: 'item', what: 'tacks', x: 9, y: 0, z: 7, gone: false }]);
  assert.equal(foes.length, 1);
});

test('a door on another height is out of reach, and so are things', () => {
  const r = room([[4, 1, '@']], {}, {}, LONG);
  r.me.y = 0.9;
  assert.equal(doorAhead(r), 0);
  r.me.y = 1.2;
  assert.equal(doorAhead(r), -1);
  const g = room([
    [1, 3, '@'],
    [1, 4, 't'],
  ]);
  g.goods[0].z = 7.5;
  g.goods[0].y = 1.2;
  play(g);
  assert.equal(g.goods[0].gone, false);
  g.goods[0].y = 0.9;
  play(g);
  assert.equal(g.goods[0].gone, true);
});

test('a tool found twice is carried once, in its place, and changing tools hides no wait and no click', () => {
  const r = room([
    [1, 3, '@'],
    [2, 3, 'G'],
    [3, 3, 'G'],
  ]);
  r.me.arms = [1, 0];
  play(r, { ahead: 1 }, 30);
  assert.deepEqual(r.me.arms, [0, 1, 2]);
  r.me.cool = 0.8;
  play(r, { pick: 1 });
  near(r.me.cool, 0.8 - DT, 1e-9);
  r.me.cool = 0;
  play(r, { pick: 2 });
  near(r.me.cool, 0.22 - DT, 1e-9);
  r.me.ammo = { tacks: 0, rags: 0 };
  r.me.cool = 0;
  const out = [...play(r, { fire: true }, 5), ...play(r, { fire: true, pick: 3 }), ...play(r, { fire: true }, 30)];
  assert.deepEqual(kindsOf(out), ['empty', 'swap', 'empty']);
});

test('whoever stands still falls too, a mend counts once, and after the end nothing moves', () => {
  const r = room([[1, 3, '@']]);
  r.me.y = 2;
  play(r, {}, 60);
  assert.equal(r.me.y, 0);
  const s = room([[1, 1, '@']], {}, {}, ['##########', '#aaaSssaX#', '##########']);
  const out = [...play(s, { ahead: 1, use: true }, 60)];
  assert.equal(out.filter(e => e.type === 'secret').length, 1);
  assert.equal(s.found, 1);
  until(s, 'won', { ahead: 1 });
  const { t, tick } = s;
  play(s, { ahead: 1 }, 3);
  assert.deepEqual([s.t, s.tick], [t, tick]);
});

// ---- Text, saves and sameness
test('the room can be told in words', () => {
  const r = room(
    [
      [3, 1, '@'],
      [4, 1, 'r'],
      [1, 1, 't'],
      [2, 1, 'L'],
      [6, 1, 'r'],
    ],
    {},
    {},
    LONG,
  );
  const a = around(r);
  assert.deepEqual(a.foes, [{ what: 'remnant', side: 'ahead', far: 2 }]);
  assert.deepEqual(a.goods, [
    { what: 'liniment', side: 'behind', far: 2 },
    { what: 'tacks', side: 'behind', far: 4 },
  ]);
  assert.deepEqual(a.doors, [{ what: 'plain', side: 'ahead', far: 4, open: false }]);
  r.me.yaw = Math.PI / 2;
  assert.equal(around(r).foes[0].side, 'left');
  r.me.yaw = -Math.PI / 2;
  assert.equal(around(r).foes[0].side, 'right');
  assert.equal(a.ammo, 50);
});

test('the room is told nearest first, without the dead, the taken, the hidden and what other rooms hold', () => {
  const plan = ['##########', '#aaaaaaD##', '#aaaaaaSs#', '#aaaaaaaC#', '#aaaWaaaX#', '#####b####', '##########'];
  const r = room(
    [
      [2, 2, '@'],
      [6, 2, 'r'],
      [4, 1, 'o'],
      [3, 3, 'p'],
      [5, 1, 't'],
      [3, 2, 'L'],
      [1, 2, 'g'],
    ],
    {},
    {},
    plan,
  );
  const a = around(r);
  assert.deepEqual(
    a.foes.map(f => [f.what, f.side, f.far]),
    [
      ['shearman', 'ahead', 3],
      ['overlooker', 'ahead', 4],
      ['remnant', 'ahead', 8],
    ],
  );
  assert.deepEqual(
    a.goods.map(g => [g.what, g.side, g.far]),
    [
      ['rags', 'behind', 2],
      ['liniment', 'ahead', 2],
      ['tacks', 'ahead', 6],
    ],
  );
  assert.deepEqual(
    a.doors.map(d => [d.what, d.side, d.far, d.open]),
    [
      ['shut', 'ahead', 6, false],
      ['plain', 'ahead', 10, false],
      ['comb', 'ahead', 12, false],
    ],
  );
  r.foes.find(f => f.kind === 'shearman').mode = 'dead';
  r.goods.find(g => g.what === 'liniment').gone = true;
  r.opening[r.level.doors.findIndex(d => d.kind === 'comb')] = true;
  r.me.pad = 7;
  r.me.cards.push('comb');
  r.me.arm = 0;
  const b = around(r);
  assert.deepEqual(
    [b.foes.length, b.goods.length, b.doors[2].open, b.pad, b.cards, b.arm, b.ammo, b.letter, b.hp],
    [2, 2, true, 7, ['comb'], 'hook', undefined, 'a', 100],
  );
  const wide = room([[1, 1, '@']], {}, {}, ['#####', '#aDb#', '##Db#', '##bX#', '#####']);
  assert.equal(around(wide).doors.length, 1);
  const side = deg => {
    const s = room([
      [4, 3, '@'],
      [6, 3, 'r'],
    ]);
    s.me.yaw = (-deg * Math.PI) / 180;
    return around(s).foes[0].side;
  };
  assert.deepEqual([44, 46, 134, 137, -44, -46, -134, -137].map(side), [
    'ahead',
    'right',
    'right',
    'behind',
    'ahead',
    'left',
    'left',
    'behind',
  ]);
});

test('a kept round goes on exactly as it would have', () => {
  const l = readLevel(JSON.parse(fs.readFileSync(new URL('../src/levels/clocking-on.json', import.meta.url), 'utf8')));
  const a = begin(l, { skill: 1 }, 3);
  const next = bot(a, { seed: 3 });
  const keys = [];
  for (let i = 0; i < 1800; i++) {
    const k = next();
    keys.push(k);
    step(a, k);
    if (i === 1200) a.half = keep(a);
  }
  const { half, ...rest } = a;
  const b = resume(l, half);
  assert.ok(b);
  for (const k of keys.slice(1201)) step(b, k);
  assert.deepEqual(keep(b), keep({ ...rest }));
});

test('a kept round that can’t be true is refused', () => {
  const r = room([
    [1, 3, '@'],
    [7, 3, 'r'],
    [5, 3, 't'],
  ]);
  until(r, 'throw');
  r.foes[0].aim = [1, 2, 3];
  const l = r.level;
  const fresh = () => keep(r);
  assert.ok(resume(l, fresh()));
  const spoil = change => {
    const d = fresh();
    change(d);
    assert.equal(resume(l, d), null, String(change));
  };
  spoil(d => {
    d.id = 'x/y';
  });
  spoil(d => {
    d.over = 'won';
  });
  spoil(d => {
    d.me.hp = 0;
  });
  spoil(d => {
    d.me.hp = 1000;
  });
  spoil(d => {
    d.me.x = 0;
  });
  spoil(d => {
    d.me.x = 'left';
  });
  spoil(d => {
    d.me.x = -500;
  });
  spoil(d => {
    d.me.arm = 2;
  });
  spoil(d => {
    d.me.arms = [1, 9];
  });
  spoil(d => {
    d.foes = [];
  });
  spoil(d => {
    delete d.foes[0].hp;
  });
  spoil(d => {
    d.foes[0].kind = 'imp';
  });
  spoil(d => {
    d.foes[0].foe = 7;
  });
  spoil(d => {
    d.shots[0].by = 9;
  });
  spoil(d => {
    d.shots[0].x = 999;
  });
  spoil(d => {
    d.seen = {};
  });
  spoil(d => {
    d.goods[0] = null;
    d.me = null;
  });
  spoil(d => {
    d.me.cards = 'comb';
  });
  spoil(d => {
    d.t = 'late';
  });
  spoil(d => {
    d.me.z = 1e9;
  });
  assert.equal(resume(l, null), null);
  assert.equal(resume(l, undefined), null);
  spoil(d => {
    d.me.vx = null;
  });
  spoil(d => {
    d.me.dry = 1;
  });
  spoil(d => {
    d.me.cards = {};
  });
  spoil(d => {
    d.goods[0].what = 5;
  });
  spoil(d => {
    d.goods = [];
  });
  spoil(d => {
    d.seen.push(true);
  });
  spoil(d => {
    d.me.z = -3;
  });
  const two = room([
    [1, 3, '@'],
    [7, 3, 'r'],
    [9, 3, 'p'],
  ]);
  const pair = change => {
    const d = keep(two);
    change(d.foes);
    return resume(two.level, d);
  };
  assert.ok(pair(() => {}));
  assert.ok(
    pair(f => {
      f[0].foe = 1;
    }),
  );
  assert.equal(
    pair(f => {
      f[0].foe = 2;
    }),
    null,
  );
  assert.equal(
    pair(f => {
      f[1].kind = 'imp';
    }),
    null,
  );
  assert.deepEqual([...resume(l, fresh()).map], [...r.map]);
  const early = room([[1, 3, '@']], {}, { events: [{ when: { enter: 'a' }, then: [{ say: { en: 'Hello.' } }] }] });
  assert.ok(kindsOf(play(resume(early.level, keep(early)))).includes('say'));
  const nan = fresh();
  nan.t = NaN;
  assert.equal(resume(l, nan), null);
});

test('chance is even, and comes from the seed', () => {
  const r = { seed: 1 };
  const all = Array.from({ length: 4000 }, () => chance(r));
  near(all.reduce((a, b) => a + b) / 4000, 0.5, 0.02);
  assert.ok(all.every(v => v >= 0 && v < 1));
  assert.equal(chance({ seed: 1 }), all[0]);
  assert.equal(begin(level(HALL, put(none, [[1, 1, '@']])), {}, 7).how.skill, 1);
  assert.equal(armOf('hook'), 0);
  assert.ok(KINDS.remnant.hp < KINDS.shearman.hp);
});

test('what is said where you begin is said at the first step, once', () => {
  const r = room([[1, 3, '@']], {}, { events: [{ when: { enter: 'a' }, then: [{ say: { en: 'Hello.' } }] }] });
  assert.deepEqual(
    kindsOf(play(r, {}, 30)).filter(t => t === 'say'),
    ['say'],
  );
});

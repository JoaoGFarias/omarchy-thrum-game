import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { solve, explore, SUPPLY } from '../src/solve.js';
import { readLevel, faults } from '../src/level.js';
import { data, level, kinds, put } from '../testlib/levels.js';

const why = l => solve(l).faults.map(f => `${f.why}${typeof f.what === 'string' ? ` ${f.what}` : ''}`);
const PLAN = ['#########', '#aaa#bbb#', '#aaaCbbX#', '#aaa#bbb#', '#########'];
const MARKS = ['.........', '.@.......', '..t......', '.*.......', '.........'];
const real = () => JSON.parse(fs.readFileSync(new URL('../src/levels/clocking-on.json', import.meta.url), 'utf8'));

test('a level with its card before its door is proved', () => {
  const s = solve(level(PLAN, MARKS));
  assert.deepEqual(s.faults, []);
  assert.ok(s.ok);
  assert.equal(s.steps, 9);
  assert.equal(s.supplies[1].least, Infinity);
});

test('every level of the game is proved: a way out, needed cards, no traps, secrets that are only extra, and enough to shoot', () => {
  for (const f of fs.readdirSync(new URL('../src/levels/', import.meta.url))) {
    const s = solve(readLevel(JSON.parse(fs.readFileSync(new URL(`../src/levels/${f}`, import.meta.url), 'utf8'))));
    assert.deepEqual(s.faults, [], f);
    s.supplies.forEach((x, i) => assert.ok(x.least >= SUPPLY[i]));
    assert.ok(s.secrets >= 3);
  }
});

// The first level, broken on purpose in one place each time.
test('the first level is refused when its card is behind its own gate', () => {
  const d = real();
  d.marks = d.marks.map(r => r.replace('*', '.'));
  d.marks = put(d.marks, [[12, 2, '*']]);
  assert.deepEqual(faults(d, kinds), []);
  const f = why(readLevel(d));
  assert.ok(f.includes('no way out'));
  assert.ok(f.includes('out of reach comb'));
});

test('the first level is refused when a hole beside the gate makes the card useless', () => {
  const d = real();
  d.plan = put(d.plan, [[12, 5, 'x']]);
  assert.deepEqual(faults(d, kinds), []);
  assert.ok(why(readLevel(d)).includes('card not needed comb'));
});

test('the first level is refused when the way back from the office is walled up', () => {
  const d = real();
  d.events = d.events.map(e => ({ ...e, then: e.then.filter(a => a.open !== 'L') }));
  d.plan = put(d.plan, [[30, 14, 'L']]);
  assert.ok(!solve(readLevel(d)).ok);
});

test('a drop nobody can climb out of is a trap', () => {
  const pit = level(
    ['##########', '#aaa#bbbb#', '#aaaCbbbX#', '#aaa#bbbb#', '#hppp#####', '##########'],
    ['..........', '.@........', '..........', '.*........', '..........', '..........'],
    { areas: { p: { floor: -3, ceiling: 4 }, h: { floor: 0, ceiling: 4 } } },
  );
  const f = solve(pit).faults;
  assert.deepEqual(f, [{ why: 'trap', what: { x: 2, z: 4 } }]);
});

test('a secret must be reachable, and must not be the way', () => {
  const s = ['#########', '#aaaSssX#', '#########'];
  const m = ['.........', '.@.......', '.........'];
  assert.deepEqual(why(level(s, m)), ['needs a secret']);
  assert.deepEqual(why(level(['#########', '#aaX#sss#', '#########'], m)), ['secret shut s']);
});

test('events open doors: by entering, by taking a card, and by another door', () => {
  const m = ['...........', '.@..*......', '...........'];
  assert.ok(why(level(['###########', '#aabbWaCaX#', '###########'], m)).includes('no way out'));
  assert.deepEqual(
    why(level(['###########', '#aabbWaCaX#', '###########'], m, { events: [{ when: { enter: 'b' }, then: [{ open: 'W' }] }] })),
    [],
  );
  assert.deepEqual(
    why(level(['###########', '#aabbWaCaX#', '###########'], m, { events: [{ when: { take: 'comb' }, then: [{ open: 'W' }] }] })),
    [],
  );
  const chain = [
    { when: { take: 'comb' }, then: [{ open: 'C' }, { say: { en: 'x' } }] },
    { when: { open: 'C' }, then: [{ open: 'W' }] },
  ];
  assert.deepEqual(why(level(['###########', '#aabbWaCaX#', '###########'], m, { events: chain })), []);
  assert.deepEqual(
    why(level(['###########', '#aabbDaCWX#', '###########'], m, { events: [{ when: { open: 'D' }, then: [{ open: 'W' }] }] })),
    [],
  );
});

test('too little to shoot is found, for the difficulty where it is so', () => {
  const m = put(MARKS, [
    [5, 1, 'p'],
    [6, 1, 'p'],
    [7, 1, 'p'],
    [5, 3, 'p'],
    [6, 3, 'n'],
    [2, 2, '.'],
  ]);
  const f = solve(level(PLAN, m));
  assert.deepEqual(
    f.faults.map(x => [x.why, x.what.skill]),
    [],
  );
  const more = put(m, [[2, 1, 'p']]);
  assert.deepEqual(
    solve(level(PLAN, more)).faults.map(x => x.what.skill),
    [0],
  );
  const s = solve(
    level(
      PLAN,
      put(m, [
        [2, 1, 'G'],
        [3, 1, 'g'],
        [2, 2, 't'],
        [3, 2, 'L'],
      ]),
    ),
  ).supplies[2];
  assert.equal(s.stages[0].given, 600 + 240 + 432 * 2);
  assert.equal(s.stages.at(-1).met, 265);
});

test('nobody waits where no player can come, and secrets count for nothing', () => {
  const l = level(
    ['#########', '#aaaX####', '#S#######', '#s###bb##', '#########'],
    ['.........', '.@.......', '.........', '.t...r...', '.........'],
  );
  const s = solve(l);
  assert.deepEqual(s.supplies[1].stages, [{ given: 600, met: 25 }]);
  assert.ok(explore(l).list.length > explore(l, { secrets: false }).list.length);
});

// ---- Every way a level can go wrong, one at a time
const row = (cells, marks, events, more) =>
  level(
    ['#'.repeat(cells.length + 2), `#${cells}#`, '#'.repeat(cells.length + 2)],
    ['.'.repeat(cells.length + 2), `.${marks}.`, '.'.repeat(cells.length + 2)],
    { events, ...more },
  );
const to = letter => [{ open: letter }];
test('an event happens only when its own cause does', () => {
  assert.deepEqual(
    why(
      row('aabbWX', '@.....', [
        { when: { enter: 'b' }, then: to('W') },
        { when: { enter: 'h' }, then: to('W') },
      ]),
    ),
    [],
  );
  assert.deepEqual(
    why(
      row('aabbWX', '@.....', [
        { when: { enter: 'h' }, then: to('W') },
        { when: { enter: 'b' }, then: to('W') },
      ]),
    ),
    [],
  );
  assert.ok(why(row('aaWaaX', '@..*..', [{ when: { take: 'comb' }, then: to('W') }])).includes('no way out'));
  assert.ok(why(row('aaWaaX', '@..*..', [{ when: { open: 'S' }, then: to('W') }])).includes('no way out'));
  assert.ok(
    why(
      row('aaWaaX', '@..*..', [
        { when: { open: 'S' }, then: to('W') },
        { when: { enter: 'a' }, then: [{ say: { en: 'x' } }] },
      ]),
    ).includes('no way out'),
  );
  assert.ok(
    why(
      row('aaWaaX', '@.....', [
        { when: { enter: 'a' }, then: [{ say: { en: 'x' } }] },
        { when: { take: 'comb' }, then: to('W') },
      ]),
    ).includes('no way out'),
  );
  assert.ok(
    why(
      row('aaWaaX', '@.....', [
        { when: { enter: 'a' }, then: to('S') },
        { when: { open: 'W' }, then: to('W') },
      ]),
    ).includes('no way out'),
  );
});

test('columns, ledges and low ceilings stop the solver as they stop a player', () => {
  assert.ok(why(row('aaaaX', '@.i..', [])).includes('no way out'));
  assert.ok(why(row('aahaX', '@....', [])).includes('no way out'));
  const low = { areas: { l: { floor: 1, ceiling: 2.6, window: true } } };
  assert.ok(why(row('aulaX', '@....', [], low)).includes('no way out'));
  assert.deepEqual(why(row('aulaX', '@....', [], { areas: { l: { floor: 1, ceiling: 3, window: true } } })), []);
});

test('the states are counted exactly: where you stand times what you hold', () => {
  assert.deepEqual(explore(row('aaX', '@..', [])).list, [
    [6, 0],
    [7, 0],
    [8, 0],
  ]);
  assert.deepEqual(explore(row('aXa', '@..', [])).list, [
    [6, 0],
    [7, 0],
  ]);
  const l = row('aaCaX', '@*...', []);
  const { list, from } = explore(l);
  assert.deepEqual(list, [
    [8, 0],
    [9, 1],
    [10, 1],
    [8, 1],
    [11, 1],
    [12, 1],
  ]);
  assert.deepEqual(from[1], [0, 2, 3]);
  const s = solve(l);
  assert.deepEqual([s.ok, s.states, s.steps, s.secrets], [true, 6, 4, 0]);
  const two = solve(level(['######', '#aaaX#', '#S####', '#ss###', '######'], ['......', '.@....', '......', '..i...', '......']));
  assert.deepEqual([two.faults, two.secrets], [[], 1]);
});

test('supplies are counted stage by stage, and by difficulty', () => {
  const l = row('aaaaaaCaaX', '@*tJr.....', [], { things: { J: { item: 'tacks', from: 'hard' }, r: { enemy: 'remnant' } } });
  const s = solve(l).supplies;
  assert.deepEqual(
    s.map(x => x.stages),
    [840, 840, 1080].map(n => [
      { given: 600, met: 0 },
      { given: n, met: 25 },
    ]),
  );
  assert.deepEqual(
    s.map(x => x.least),
    [840 / 25, 840 / 25, 1080 / 25],
  );
  const poor = row('aaaaaaaaaX', '@ppppppppp'.slice(0, 9) + '.', []);
  assert.deepEqual(
    solve(poor).faults.map(f => f.why),
    ['too little ammunition', 'too little ammunition', 'too little ammunition'],
  );
});

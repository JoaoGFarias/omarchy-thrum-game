import { test, assert } from '../testlib/soft.js';
import { LOW, beatEvery, farGate, groundAt, kindOf, murmurNear, murmursOf, takeSound } from '../src/heard.js';
import { ITEMS } from '../src/level.js';
import { level } from '../testlib/levels.js';

test('who cries, wakes, falls or is hurt is a voice; the rest is an effect', () => {
  for (const name of ['ouch lint', 'kill dummy', 'wake bolt', 'hurt 0', 'hurt badly', 'lost']) assert.equal(kindOf(name), 'voices', name);
  for (const name of ['hurt', 'hit', 'step lint', 'warn lint', 'take rags', 'on lost boards', 'a wake x', 'a hurt x', 'awake', 'killed'])
    assert.equal(kindOf(name), 'effects', name);
});

test('what is picked up sounds like what it is made of', () => {
  assert.deepEqual(
    ITEMS.map(what => takeSound({ sort: 'item', what })),
    ['metal', 'rags', 'metal', 'metal', 'steam', 'bottle', 'bottle', 'padding'].map(made => `take ${made}`),
  );
  assert.equal(takeSound({ sort: 'weapon', what: 'rag-gun' }), 'weapon');
  assert.equal(takeSound({ sort: 'card', what: 'comb' }), 'card');
});

test('a heart is heard when the health is low, and faster the lower it is', () => {
  assert.equal(LOW, 30);
  assert.deepEqual([100, 31, 30, 15, 0, -5].map(beatEvery), [0, 0, 1.1, 0.85, 0, 0]);
});

test('a gate far away is a third as loud as one right here, however far', () => {
  assert.deepEqual([0, 9].map(farGate), [null, null]);
  for (const far of [9.01, 20, 90]) assert.ok(Math.abs(farGate(far) / (1 + (far / 7) ** 1.6) - 1 / 3) < 1e-12);
});

// Two rooms in a row: dye in the first, a loom and a furnace in the second.
const PLAN = ['#########', '#ddadlfa#', '#ddadlfX#', '#########'];
const mill = level(PLAN, null, {
  areas: {
    a: { floor: 0, ceiling: 4, ground: 'iron' },
    d: { floor: 0, ceiling: 4, harm: 20, ground: 'boards' },
    l: { floor: 1, ceiling: 4, machine: 'loom' },
    f: { floor: 1, ceiling: 4, machine: 'furnace' },
    X: { exit: true, floor: 0, ceiling: 4 },
  },
});

test('the ground under her: wet dye, what the area says, or flags', () => {
  const at = (x, z, drained = []) => groundAt(mill, z * 9 + x, drained);
  assert.deepEqual([at(3, 1), at(7, 2), at(1, 1), at(1, 1, ['d']), at(1, 1, ['x'])], ['iron', 'flags', 'wet', 'boards', 'wet']);
});

test('looms, fires and dye make a noise, each stretch by itself', () => {
  assert.deepEqual(
    murmursOf(mill).map(({ sort, letter, cells }) => [sort, letter, cells.length]),
    [
      ['dye', 'd', 4],
      ['dye', 'd', 2],
      ['loom', 'l', 2],
      ['fire', 'f', 2],
    ],
  );
});

test('the nearest within nine metres is heard, unless it was let out', () => {
  const all = murmursOf(mill);
  const near = (sort, x, z, drained = []) => murmurNear(mill, all, sort, { x, z }, drained);
  assert.deepEqual(near('dye', 7, 3), { x: 5, z: 3 }); // as near on the other side: the first counts
  assert.deepEqual(near('dye', 7.2, 3), { x: 9, z: 3 });
  assert.deepEqual(near('dye', 7.2, 5), { x: 9, z: 5 });
  assert.deepEqual(near('loom', 7, 3), { x: 11, z: 3 });
  assert.deepEqual(near('fire', 7, 3), { x: 13, z: 3 });
  assert.equal(near('dye', 7, 3, ['d']), null);
  assert.equal(near('loom', 2, 3), null); // exactly nine
  assert.deepEqual(near('loom', 2.1, 3), { x: 11, z: 3 });
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walk, ray, clear, flood, downhill, footing, FAR } from '../src/space.js';
import { cellOf } from '../src/level.js';
import { level, ROOM, blank, put } from '../testlib/levels.js';

const near = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
const body = (x, z, y = 0) => ({ x, y, z, r: 0.4 });
const run = (l, doors, b, dx, dz, n = 60) => {
  let hit = false;
  for (let i = 0; i < n; i++) hit = walk(l, doors, b, dx / n, dz / n, 1 / 60) || hit;
  return hit;
};

const plain = level(ROOM);

test('walls stop you a body’s width away, and you slide along them', () => {
  const b = body(4, 4);
  assert.equal(run(plain, [], b, 0, -9), true);
  near(b.z, 2.4);
  run(plain, [], b, 5, -5);
  near(b.z, 2.4);
  near(b.x, 9);
  assert.equal(walk(plain, [], b, 0, 0.1, 1 / 60), false);
});

test('a long step in one go still can’t pass a wall', () => {
  const b = body(4, 4);
  walk(plain, [], b, 0, -30, 1 / 60);
  near(b.z, 2.4);
});

test('steps are climbed, ledges are not, and a drop is a fall', () => {
  const l = level(['#######', '#auhaa#', '#auhaa#', '#######']);
  const b = body(3, 4);
  run(l, [], b, 2, 0);
  near(b.y, 0.5);
  assert.equal(run(l, [], b, 3, 0), true);
  near(b.x, 5.6);
  const top = body(7, 4, 1.2);
  walk(l, [], top, 1.6, 0, 1 / 60);
  assert.ok(top.y < 1.2 && top.y > 1);
  run(l, [], top, 0, 0, 30);
  assert.equal(top.y, 0);
  assert.equal(run(l, [], top, -3, 0), true);
});

test('a low ceiling stops nobody who fits, and a window everybody', () => {
  const l = level(['#######', '#alwab#', '#######'], undefined);
  const b = body(3, 3);
  run(l, [], b, 4, 0);
  near(b.x, 5.6);
  const low = level(['######', '#alaa#', '######'], undefined, { areas: { l: { floor: 0, ceiling: 1.7, window: true } } });
  const c = body(3, 3);
  assert.equal(run(low, [], c, 4, 0), false);
  low.ceil[8] = 1.6;
  const d = body(3, 3);
  assert.equal(run(low, [], d, 4, 0), true);
});

test('a door holds until it is open, both ways round', () => {
  const l = level(['######', '#aDaa#', '#D####', '#aa###', '######']);
  const b = body(3, 3);
  assert.equal(run(l, [0, 0], b, 4, 0), true);
  near(b.x, 4.48, 0.02);
  run(l, [1, 0], b, 3, 0);
  near(b.x, 7.48, 0.03);
  const c = body(3, 3);
  run(l, [0, 0], c, 0, 4);
  near(c.z, 4.48, 0.02);
  run(l, [0, 1], c, 0, 2.5);
  near(c.z, 6.98, 0.03);
});

test('columns are round and cut corners slant', () => {
  const l = level(
    ROOM,
    put(blank, [
      [4, 2, 'i'],
      [1, 1, '/'],
    ]),
  );
  const b = body(6, 5.2);
  run(l, [], b, 5, 0, 120);
  assert.ok(b.x > 9.5);
  assert.ok(b.z > 5.5);
  const c = body(5, 5);
  assert.equal(run(l, [], c, -4, -4), true);
  near(c.x, 3 + 0.4 * Math.SQRT1_2, 0.02);
  near(c.z, c.x, 0.001);
});

test('a line finds the wall, floor and ceiling it meets, and which way they look', () => {
  const east = ray(plain, [], 4, 1.5, 4, 1, 0, 0, 60);
  assert.deepEqual([east.what, east.nx, east.nz], ['wall', -1, 0]);
  near(east.t, 14);
  const north = ray(plain, [], 4, 1.5, 5, 0, 0, -1, 60);
  assert.deepEqual([north.what, north.nz], ['wall', 1]);
  near(north.t, 3);
  const k = Math.SQRT1_2;
  const down = ray(plain, [], 4, 1.5, 4, k, -k, 0, 60);
  assert.deepEqual([down.what, down.ny], ['floor', 1]);
  near(down.x, 5.5);
  const up = ray(plain, [], 4, 1.5, 4, k, k, 0, 60);
  assert.deepEqual([up.what, up.ny], ['ceiling', -1]);
  near(up.y, 4);
  assert.equal(ray(plain, [], 4, 1.5, 4, 1, 0, 0, 3).what, null);
  near(ray(plain, [], 4, 1.5, 4, 1, 0, 0, 3).x, 7);
  assert.equal(ray(plain, [], 0.5, 1, 0.5, 1, 0, 0, 9).t, 0);
  assert.equal(ray(plain, [], 4, 1.5, 4, 0, -1, 0, 9).what, 'floor');
});

test('ledges stop low lines and let high ones by', () => {
  const l = level(['#######', '#aahaa#', '#######']);
  assert.equal(ray(l, [], 3, 1, 3, 1, 0, 0, 60).t, 3);
  near(ray(l, [], 3, 1.6, 3, 1, 0, 0, 60).t, 9);
});

test('a shut door is as thick from the far side', () => {
  const l = level(['######', '#aDaa#', '#D####', '#aa###', '######']);
  let b = body(7, 3);
  assert.equal(run(l, [0, 0], b, -4, 0), true);
  near(b.x, 5.52, 0.02);
  b = body(3, 7);
  assert.equal(run(l, [0, 0], b, 0, -4), true);
  near(b.z, 5.52, 0.02);
});

test('doors stop a line in the middle of their cell until they open', () => {
  const l = level(['######', '#aDaa#', '#D####', '#aa###', '######']);
  const d = ray(l, [0, 0], 3, 1, 3, 1, 0, 0, 60);
  assert.deepEqual([d.what, d.nx], ['door', -1]);
  near(d.x, 5);
  assert.equal(ray(l, [1, 0], 3, 1, 3, 1, 0, 0, 60).what, 'wall');
  const s = ray(l, [0, 0], 3, 1, 3, 0, 0, 1, 60);
  assert.deepEqual([s.what, s.nz], ['door', -1]);
  near(s.z, 5);
});

test('columns and cut corners stop a line, and near misses go by', () => {
  const l = level(
    ROOM,
    put(blank, [
      [4, 2, 'i'],
      [1, 1, '/'],
    ]),
  );
  const p = ray(l, [], 5, 1, 5, 1, 0, 0, 60);
  assert.equal(p.what, 'post');
  near(p.x, 8.7);
  near(p.nx, -1);
  assert.equal(ray(l, [], 5, 1, 5.4, 1, 0, 0, 60).what, 'wall');
  assert.equal(ray(l, [], 9.6, 1, 5, 1, 0, 0, 60).what, 'wall');
  const c = ray(l, [], 5, 1, 3, -1, 0, 0, 60);
  near(c.x, 3);
  near(c.nx, Math.SQRT1_2);
  assert.equal(ray(l, [], 3.2, 1, 3.2, 1, 0, 0, 2).what, null);
});

test('two points see each other unless something is between', () => {
  const l = level(ROOM, put(blank, [[4, 2, 'i']]));
  assert.ok(clear(l, [], { x: 5, y: 1, z: 3 }, { x: 13, y: 1, z: 3 }));
  assert.ok(!clear(l, [], { x: 5, y: 1, z: 5 }, { x: 13, y: 1, z: 5 }));
  assert.ok(clear(l, [], { x: 5, y: 1, z: 5 }, { x: 5, y: 1, z: 5 }));
});

test('the map counts cells, and knows ledges, columns and doors', () => {
  const l = level(['########', '#auhaDa#', '########']);
  const far = flood(l, [0], cellOf(l, 9, 3));
  assert.deepEqual([...far.slice(9, 15)], [FAR, FAR, 1, 0, FAR, FAR]);
  assert.deepEqual([...flood(l, [1], cellOf(l, 3, 3)).slice(9, 15)], [0, 1, 2, FAR, FAR, FAR]);
  assert.deepEqual([...flood(l, [1], cellOf(l, 3, 3), true).slice(9, 15)], [0, 1, 2, 3, 4, 5]);
  assert.equal(flood(level(ROOM, put(blank, [[4, 2, 'i']])), [], 11)[24], FAR);
  const low = level(['#####', '#ala#', '#####'], undefined, { areas: { l: { floor: 0.5, ceiling: 2, window: true } } });
  assert.equal(flood(low, [], 6)[7], FAR);
});

test('whoever follows the map downhill gets there, cutting corners only where there is room', () => {
  const map = flood(plain, [], cellOf(plain, 15, 9));
  let c = 11;
  let n = 0;
  while (map[c] && n++ < 20) c = downhill(plain, map, c);
  assert.equal(map[c], 0);
  assert.equal(n, 6);
  const l = level(['#####', '#aa##', '##aa#', '#####']);
  const turn = flood(l, [], 13);
  assert.equal(downhill(l, turn, 6), 7);
  assert.equal(downhill(l, turn, 13), 13);
  const back = flood(plain, [], 11);
  assert.equal(downhill(plain, back, 33), 22);
  const ledge = level(['######', '#aaha#', '######']);
  assert.equal(downhill(ledge, flood(ledge, [], 9), 8), 8);
});

test('in front of a shut door you count as standing on your own side of it', () => {
  const l = level(['######', '#aDaa#', '#D####', '#aa###', '######']);
  assert.deepEqual(
    [
      footing(l, [0, 0], 4.4, 3),
      footing(l, [0, 0], 5.6, 3),
      footing(l, [1, 0], 4.4, 3),
      footing(l, [0, 0], 3, 4.4),
      footing(l, [0, 0], 3, 5.6),
      footing(l, [0, 0], 3, 3),
    ],
    [7, 9, 8, 7, 19, 7],
  );
});

test('all four corners can be cut, for walking and for looking', () => {
  const l = level(
    ROOM,
    put(blank, [
      [1, 1, '/'],
      [8, 1, '/'],
      [1, 4, '/'],
      [7, 4, '/'],
    ]).map((row, z) => row),
    { areas: {} },
  );
  assert.deepEqual([l.cut[11], l.cut[18], l.cut[41]].map(Boolean), [true, true, true]);
  for (const [x, z, dx, dz] of [
    [5, 5, -4, -4],
    [15, 5, 4, -4],
    [5, 7, -4, 4],
  ]) {
    const b = body(x, z);
    assert.equal(run(l, [], b, dx, dz), true);
    near(b.x, x + Math.sign(dx) * (2 - 0.4 * Math.SQRT1_2), 0.02);
    near(b.z, z + Math.sign(dz) * (2 - 0.4 * Math.SQRT1_2), 0.02);
    const k = Math.SQRT1_2;
    const hit = ray(l, [], x, 1, z, Math.sign(dx) * k, 0, Math.sign(dz) * k, 60);
    near(hit.t, 2 * Math.SQRT2, 0.001);
    near(hit.nx, -Math.sign(dx) * k);
    near(hit.nz, -Math.sign(dz) * k);
  }
});

test('a line stops where the ceiling of the next room is lower', () => {
  const l = level(['#######', '#alaa##', '#######']);
  const hit = ray(l, [], 3, 3, 3, 1, 0, 0, 60);
  assert.deepEqual([hit.what, hit.t, hit.nx], ['wall', 1, -1]);
  assert.equal(ray(l, [], 3, 1.5, 3, 1, 0, 0, 60).t, 7);
});

test('a column looks back the way you hit it', () => {
  const l = level(ROOM, put(blank, [[4, 2, 'i']]));
  const p = ray(l, [], 5, 1, 5.15, 1, 0, 0, 60);
  near(p.nx, -Math.sqrt(0.75), 1e-6);
  near(p.nz, 0.5, 1e-6);
  const s = ray(l, [], 9.15, 1, 3, 0, 0, 1, 60);
  near(s.nz, -Math.sqrt(0.75), 1e-6);
  near(s.nx, 0.5, 1e-6);
  near(s.z, 5 - 0.3 * Math.sqrt(0.75), 1e-6);
});

test('nobody fits between a raised floor and a low ceiling, not even from half a step below', () => {
  const l = level(['#######', '#aulaa#', '#######'], undefined, { areas: { l: { floor: 1, ceiling: 2.6, window: true } } });
  const b = body(5, 3, 0.5);
  assert.equal(run(l, [], b, 2, 0), true);
  near(b.x, 5.6);
});

test('whoever stands in the very middle of a wall is left there, not lost', () => {
  const b = body(1, 1);
  walk(plain, [], b, 0, 0, 1 / 60);
  assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z));
});

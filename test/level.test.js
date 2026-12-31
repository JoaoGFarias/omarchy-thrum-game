import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { faults, readLevel, cellOf } from '../src/level.js';
import { data, level, kinds, ROOM, blank, put } from '../testlib/levels.js';

const good = () => data(ROOM, put(blank, [[1, 1, '@']]));
const why = d => faults(d, kinds).map(f => `${f.why} ${f.what}`);
const wrong = (change, ...expected) => {
  const d = good();
  change(d);
  const found = why(d);
  for (const e of expected) assert.ok(found.includes(e), `${e} in ${JSON.stringify(found)}`);
  assert.ok(expected.length || !found.length, JSON.stringify(found));
};

test('a small room is a good level', () => assert.deepEqual(why(good()), []));
test('every level of the game is well formed', () => {
  for (const f of fs.readdirSync(new URL('../src/levels/', import.meta.url)))
    assert.deepEqual(why(JSON.parse(fs.readFileSync(new URL(`../src/levels/${f}`, import.meta.url), 'utf8'))), [], f);
});

test('something else than a level is refused', () => {
  assert.equal(why(null)[0], 'format undefined');
  assert.equal(why({ format: 2 })[0], 'format 2');
});

test('the name and the id must be there', () => {
  wrong(d => {
    d.id = 'Room 1';
  }, 'value id');
  wrong(d => {
    d.name = 'Room';
  }, 'value name');
  wrong(d => {
    d.name = { pt: 'Sala' };
  }, 'value name');
});

test('the grids must be whole', () => {
  wrong(d => {
    d.marks = 7;
  }, 'grid size');
  wrong(d => {
    d.plan = ['##', '##'];
  }, 'grid size');
  wrong(d => {
    d.plan = [1, 2, 3];
  }, 'grid size');
  wrong(d => {
    d.plan = d.marks = Array(97).fill('###');
  }, 'grid size');
  wrong(d => {
    d.plan[2] += '#';
  }, 'grid rows');
  wrong(d => {
    d.marks.pop();
  }, 'grid rows');
  wrong(d => {
    d.plan = d.marks = ['##', '##', '##'];
  }, 'grid rows');
  wrong(d => {
    d.plan = d.marks = Array(3).fill('#'.repeat(97));
  }, 'grid rows');
  wrong(d => {
    d.areas = null;
  }, 'missing lists');
  wrong(d => {
    d.events = {};
  }, 'missing lists');
});

test('a mistyped field, a value out of bounds and a missing height are found', () => {
  wrong(d => {
    d.areas.a.flor = 1;
  }, 'field a.flor');
  wrong(d => {
    d.areas.a.wall = 'gold';
  }, 'value a.wall');
  wrong(d => {
    d.areas.a.floor = '0';
  }, 'value a.floor');
  wrong(d => {
    d.areas.a.floor = 50;
  }, 'value a.floor');
  wrong(d => {
    delete d.areas.b.floor;
  }, 'missing b.floor');
  wrong(d => {
    d.areas.b.ceiling = 1;
  }, 'low b');
  wrong(d => {
    d.areas.X.exit = false;
  }, 'value X.exit');
  wrong(d => {
    d.areas.D.door = 'red';
  }, 'value D.door');
  wrong(d => {
    d.things.r.enemy = 'imp';
  }, 'value r.enemy');
  wrong(d => {
    d.things.q = { boss: 1 };
  }, 'field q');
});

test('letters nobody explained, open edges and things in walls are found, with their place', () => {
  const d = good();
  d.plan = put(ROOM, [
    [2, 2, 'z'],
    [0, 1, 'a'],
  ]);
  d.marks = put(d.marks, [
    [3, 3, '?'],
    [9, 2, 't'],
  ]);
  assert.deepEqual(
    faults(d, kinds)
      .filter(f => f.x !== undefined)
      .map(f => [f.why, f.what, f.x, f.z]),
    [
      ['edge', 'a', 0, 1],
      ['letter', 'z', 2, 2],
      ['place', 't', 9, 2],
      ['letter', '?', 3, 3],
    ],
  );
  wrong(e => {
    e.plan = put(ROOM, [[2, 2, 'm']]);
    e.marks = put(e.marks, [[2, 2, 't']]);
  }, 'place t');
  wrong(e => {
    e.plan = put(ROOM, [[2, 2, 'm']]);
    e.marks = put(e.marks, [[2, 2, '1']]);
  });
  wrong(e => {
    e.plan = put(ROOM, [[2, 2, 'D']]);
    e.marks = put(e.marks, [[2, 2, 't']]);
  }, 'place t');
});

test('there is one start and at least one exit, and not too many foes', () => {
  wrong(d => {
    d.marks = blank;
  }, 'count start');
  wrong(d => {
    d.plan = put(ROOM, [[8, 4, 'a']]);
  }, 'count exit');
  const big = Array.from({ length: 20 }, (_, z) => (z % 19 ? `#${'a'.repeat(18)}#` : '#'.repeat(20)));
  big[1] = big[1].replace('a', 'X');
  assert.ok(
    why(
      data(
        big,
        big.map(r => r.replace(/a/g, 'r').replace(/[#X]/g, '.')),
      ),
    ).includes('count enemy'),
  );
});

test('a corner can only be cut where two walls meet', () => {
  wrong(d => {
    d.marks = put(d.marks, [[8, 1, '/']]);
  });
  wrong(d => {
    d.marks = put(d.marks, [[4, 2, '/']]);
  }, 'cut /');
  wrong(d => {
    d.marks = put(d.marks, [[4, 1, '/']]);
  }, 'cut /');
});

test('events use only what the level has', () => {
  const say = { say: { en: 'Hm.' } };
  wrong(d => {
    d.events = [{ when: { enter: 'a' }, then: [say, { wake: 'a' }] }];
  });
  wrong(d => {
    d.plan = put(ROOM, [[2, 2, 'D']]);
    d.marks = put(d.marks, [[4, 2, '*']]);
    d.events = [
      { when: { take: 'comb' }, then: [{ open: 'D' }] },
      { when: { open: 'D' }, then: [say] },
    ];
  });
  for (const when of [undefined, {}, { enter: 'a', take: 'comb' }, { enter: 'q' }, { take: 'comb' }, { open: 'a' }, { fly: 'a' }])
    wrong(d => {
      d.events = [{ when, then: [say] }];
    }, 'value events.0.when');
  wrong(
    d => {
      d.events = [null];
    },
    'value events.0.when',
    'value events.0.then',
  );
  wrong(d => {
    d.events = [{ when: { enter: 'a' }, then: [] }];
  }, 'value events.0.then');
  wrong(
    d => {
      d.events = [{ when: { enter: 'a' }, then: [{ open: 'a' }, { run: 'x' }] }];
    },
    'value events.0.then.open',
    'value events.0.then.run',
  );
  wrong(d => {
    d.events = Array(11).fill({ when: { enter: 'a' }, then: [say] });
  }, 'count events');
});

test('reading gives heights, zones, doors and everything that stands about', () => {
  const l = level(
    ['#######', '#aaDuu#', '#aa#uu#', '#WW#uX#', '#bb####', '#######'],
    ['.......', '.@t.r1.', '...../.', '.......', '.Gk....', '.......'].map((r, i) => (i === 2 ? '.i..n..' : r)),
  );
  assert.equal(l.w, 7);
  assert.equal(l.floor[cellOf(l, 9, 3)], 0.5);
  assert.equal(l.solid[0], 1);
  assert.deepEqual(l.start, { x: 3, y: 0, z: 3, cell: 8, yaw: 0 });
  assert.deepEqual(
    l.doors.map(d => [d.letter, d.kind, d.along, d.cells.length]),
    [
      ['D', 'plain', 'x', 1],
      ['W', 'shut', 'z', 2],
    ],
  );
  assert.ok(Math.abs(l.ceil[10] - 2.8) < 1e-6);
  assert.deepEqual(
    l.foes.map(f => [f.kind, f.from]),
    [
      ['remnant', 0],
      ['remnant', 2],
    ],
  );
  assert.equal(l.foes[0].yaw, Math.PI);
  assert.equal(l.foes[1].yaw, Math.PI / 2);
  assert.deepEqual(
    l.goods.map(g => [g.sort, g.what, g.from]),
    [
      ['item', 'tacks', 0],
      ['weapon', 'rag-gun', 0],
    ],
  );
  assert.equal(l.lamps[0].y, 3.1);
  assert.equal(l.post[15], 1);
  assert.equal(l.exit[26], 1);
  assert.equal(l.decor[0].kind, 'clock');
  assert.equal(l.zones.length, 6);
});

test('each cut corner knows which side is wall', () => {
  const l = level(
    ROOM,
    put(blank, [
      [1, 1, '/'],
      [8, 1, '/'],
      [1, 4, '/'],
    ]),
  );
  assert.deepEqual(
    [11, 18, 41].map(c => l.cut[c]),
    [3, 4, 2],
  );
  assert.equal(level(put(ROOM, [[8, 4, 'a']]), put(blank, [[8, 4, '/']])).cut[48], 1);
});

test('lamps, things and cards say more when asked', () => {
  const l = readLevel(
    data(
      ROOM,
      put(blank, [
        [2, 2, 'J'],
        [3, 2, '*'],
        [4, 2, 'K'],
        [5, 2, 'I'],
      ]),
      { things: { J: { lamp: 'blue', height: 1, power: 2 }, K: { decor: 'clock', face: 'north' }, I: { item: 'tacks', from: 'normal' } } },
    ),
  );
  assert.deepEqual([l.lamps[0].y, l.lamps[0].power, l.goods[0].sort, l.goods[1].from, l.decor[0].yaw], [1, 2, 'card', 1, -Math.PI / 2]);
});

// ---- Every rule at its edge
test('ids, names and texts are checked to the letter', () => {
  for (const id of ['!x/y', 'x/y!', 'x', 'X/y'])
    wrong(d => {
      d.id = id;
    }, 'value id');
  wrong(d => {
    d.id = 'four-legends/room-12';
  });
  for (const name of [null, 5, 'abc', { en: '' }, { en: 'x'.repeat(400) }, { en: 'Room', pt: '' }, { en: 'Room', pt: 7 }])
    wrong(d => {
      d.name = name;
    }, 'value name');
  wrong(d => {
    d.name = { en: 'x'.repeat(399), pt: 'y' };
  });
});

test('numbers may reach their bounds and not pass them', () => {
  for (const [light, ok] of [
    [0, true],
    [1, true],
    [-0.01, false],
    [1.01, false],
  ])
    wrong(
      d => {
        d.areas.a.light = light;
      },
      ...(ok ? [] : ['value a.light']),
    );
  wrong(d => {
    Object.assign(d.areas.a, { floor: 3, ceiling: 4 });
  }, 'low a');
  wrong(d => {
    Object.assign(d.areas.a, { floor: 0, ceiling: 1.7 });
  });
  for (const key of ['floor', 'ceiling']) {
    wrong(d => {
      delete d.areas.X[key];
    }, `missing X.${key}`);
    wrong(d => {
      delete d.areas.a[key];
    }, `missing a.${key}`);
  }
});

test('a grid is at least 3 and at most 96 cells each way, and all of it text', () => {
  wrong(d => {
    d.plan = [...d.plan.slice(1), 7];
  }, 'grid size');
  wrong(d => {
    d.areas = 'ab';
  }, 'missing lists');
  wrong(d => {
    d.things = 5;
  }, 'missing lists');
  assert.ok(!why(data(['###', '#X#', '###'])).some(f => f.startsWith('grid')));
  const long = n => ['#'.repeat(n), `#${'a'.repeat(n - 3)}X#`, '#'.repeat(n)];
  const tall = n => ['###', ...Array(n - 3).fill('#a#'), '#X#', '###'];
  for (const make of [long, tall])
    for (const [n, ok] of [
      [96, true],
      [97, false],
    ]) {
      const plan = make(n);
      const marks = plan.map(row => '.'.repeat(row.length));
      assert.equal(why(data(plan, put(marks, [[1, 1, '@']]))).length === 0, ok, `${n}`);
    }
});

test('no side of the level may be open', () => {
  for (const [x, z] of [
    [0, 2],
    [9, 2],
    [4, 0],
    [4, 5],
  ])
    wrong(d => {
      d.plan = put(ROOM, [[x, z, 'a']]);
    }, 'edge a');
});

test('150 foes are enough, any number of things may lie about, and ten events may happen', () => {
  const big = Array.from({ length: 20 }, (_, z) => (z % 19 ? `#${'a'.repeat(18)}#` : '#'.repeat(20)));
  big[1] = big[1].replace('a', 'X');
  const cells = n =>
    big
      .map(r => '.'.repeat(r.length))
      .map((row, z) => [...row].map((c, x) => (z > 1 && z < 19 && x > 0 && x < 19 && (z - 2) * 18 + x <= n ? 'r' : c)).join(''));
  const found = (n, ch) =>
    why(
      data(
        big,
        put(
          cells(n).map(r => r.replace(/r/g, ch)),
          [[2, 1, '@']],
        ),
      ),
    );
  assert.deepEqual(found(150, 'r'), []);
  assert.deepEqual(found(151, 'r'), ['count enemy']);
  assert.deepEqual(found(200, 't'), []);
  wrong(d => {
    d.events = Array(10).fill({ when: { enter: 'a' }, then: [{ wake: 'a' }] });
  });
});

test('a mark or an event on a letter nobody explained is a fault, not a crash', () => {
  wrong(
    d => {
      d.plan = put(ROOM, [[2, 2, 'z']]);
      d.marks = put(d.marks, [[2, 2, 't']]);
      d.events = [
        { when: { enter: 'z' }, then: [{ wake: 'a' }] },
        { when: { open: 'z' }, then: [{ open: 'z' }] },
      ];
    },
    'letter z',
    'value events.1.when',
    'value events.1.then.open',
  );
  wrong(
    d => {
      d.events = [{ when: { enter: 'y' }, then: [{ wake: 'k' }] }];
    },
    'value events.0.when',
    'value events.0.then.wake',
  );
  wrong(d => {
    d.marks = put(d.marks, [[3, 0, '/']]);
  }, 'place /');
  wrong(d => {
    d.marks = put(d.marks, [[3, 5, '/']]);
  }, 'place /');
});

test('a door closes the way between its two open sides, and a zone says whether it is a secret room', () => {
  const along = plan => level(plan).doors.map(d => [d.along, d.cells.length, d.secret]);
  assert.deepEqual(along(['#####', '#aDa#', '#aDa#', '#####']), [['x', 2, false]]);
  assert.deepEqual(along(['####', '#aa#', '#aS#', '#aa#', '####']), [['z', 1, true]]);
  assert.deepEqual(along(['####', '#aa#', '#Da#', '#aa#', '####']), [['z', 1, false]]);
  const l = level(['#######', '#aSssX#', '#######']);
  assert.deepEqual(l.zones, [
    { letter: 'a', cells: [8], secret: false },
    { letter: 'S', cells: [9], secret: false },
    { letter: 's', cells: [10, 11], secret: true },
    { letter: 'X', cells: [12], secret: false },
  ]);
  assert.equal(l.door[8], -1);
  assert.equal(l.zone[0], -1);
  assert.deepEqual(l.events, []);
  assert.equal(cellOf(l, 9, 3), 11);
  const bare = data(
    ROOM,
    put(blank, [
      [3, 3, 'k'],
      [1, 1, '@'],
    ]),
  );
  delete bare.events;
  assert.deepEqual(why(bare), []);
  assert.deepEqual(readLevel(bare).events, []);
  assert.equal(readLevel(bare).decor[0].yaw, Math.PI / 2);
});

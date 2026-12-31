// The Seconds, tools and tricks that come after the first level.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { begin, step, keep, resume, IDLE, DT } from '../src/round.js';
import { KINDS, chest, hurtFoe } from '../src/foes.js';
import { ARMS, START, armOf, fire } from '../src/arms.js';
import { faults } from '../src/level.js';
import { solve, explore } from '../src/solve.js';
import { data, level, kinds, put } from '../testlib/levels.js';

const HALL = ['################', ...Array(6).fill(`#${'a'.repeat(14)}#`), `#${'a'.repeat(13)}X#`, '################'];
const dots = plan => plan.map(r => '.'.repeat(r.length));
const THINGS = {
  L: { enemy: 'lint', face: 'west' },
  d: { enemy: 'dummy', face: 'west' },
  b: { enemy: 'bolt', face: 'west' },
  c: { enemy: 'carder', face: 'west' },
  F: { enemy: 'foreman', face: 'west' },
};

const room = (marks, more = {}, plan = HALL, how = {}) =>
  begin(level(plan, put(dots(plan), marks), { ...more, things: { ...THINGS, ...more.things } }), { skill: 1, help: 2, ...how }, 5);
const play = (r, input = {}, n = 1) => {
  const out = [];
  for (let i = 0; i < n; i++) out.push(...step(r, { ...IDLE, ...input }));
  return out;
};

const types = out => out.map(e => e.type);
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);

test('lint goes up in a flash, lights the lint beside it, and burns who stands close', () => {
  const r = room([
    [1, 3, '@'],
    [8, 3, 'L'],
    [9, 3, 'L'],
    [10, 3, 'L'],
    [13, 3, 'L'],
    [9, 4, 'r'],
  ]);
  const out = [];
  hurtFoe(r, r.foes[0], 9, null, [1, 0], out);
  assert.equal(types(out).filter(t => t === 'burst_' || t === 'flare').length, 3);
  assert.equal(r.foes.filter(f => f.mode === 'dead').length, 4, 'three of lint and the remnant');
  assert.equal(r.tally.kills, 4);
  assert.ok(!types(out).includes('hurt'));
  const [a, b] = out.filter(e => e.type === 'kill').slice(0, 2);
  assert.ok(a.push[0] > 0 && b.push[0] > 0);
  const close = far => {
    const s = room([
      [4, 3, '@'],
      [8, 3, 'L'],
    ]);
    const f = s.foes[0];
    const seen = [];
    f.x = s.me.x + far;
    hurtFoe(s, f, 9, null, [0, 0], seen);
    return seen.find(e => e.type === 'hurt')?.damage;
  };
  assert.equal(close(1.8), KINDS.lint.damage);
  assert.equal(close(2), undefined);
  const up = room([
    [4, 3, '@'],
    [8, 3, 'L'],
    [9, 3, 'L'],
  ]);
  const seen = [];
  up.foes[1].y = 2;
  up.foes[0].x = up.me.x + 1;
  up.me.y = 2;
  hurtFoe(up, up.foes[0], 9, null, [0, 0], seen);
  assert.deepEqual(types(seen), ['kill', 'flare']);
  const wall = room(
    [
      [2, 1, '@'],
      [4, 1, 'L'],
      [6, 1, 'L'],
    ],
    {},
    ['##########', '#aaaa#aaX#', '#aaaaaaaa#', '##########'],
  );
  wall.foes[1].x = 12.4;
  wall.foes[0].x = 9.6;
  hurtFoe(wall, wall.foes[0], 9, null, [0, 0], []);
  assert.notEqual(wall.foes[1].mode, 'dead');
});

test('lint set off by a figure counts for nobody', () => {
  const r = room([
    [1, 3, '@'],
    [8, 3, 'L'],
    [9, 3, 'L'],
    [12, 3, 'r'],
  ]);
  hurtFoe(r, r.foes[0], 9, r.foes[2], [0, 0], []);
  assert.equal(r.foes[1].mode, 'dead');
  assert.equal(r.tally.kills, 0);
});

test('a flash reaches 2.6 m and the width of who stands there, on the same floor, and throws them outwards', () => {
  const lit = (dx, dz, from = 0, to = 0) => {
    const r = room([
      [1, 1, '@'],
      [7, 4, 'L'],
      [9, 4, 'c'],
    ]);
    const [f, o] = r.foes;
    const out = [];
    Object.assign(o, { x: f.x + dx, z: f.z + dz, y: to });
    f.y = from;
    hurtFoe(r, f, 9, null, [0, 0], out);
    return { out, hit: out.find(e => e.type === 'hit') };
  };
  const { out, hit } = lit(1.2, 0.9);
  assert.equal(out.find(e => e.type === 'flare').far, KINDS.lint.burns.far);
  near(hit.push[0], 2.4, 1e-9);
  near(hit.push[1], 1.8, 1e-9);
  assert.ok(lit(2.6 + KINDS.carder.r - 0.05, 0).hit);
  assert.ok(!lit(2.6 + KINDS.carder.r + 0.05, 0).hit);
  assert.ok(lit(1, 0, 1, 1).hit, 'both a metre up');
  assert.ok(!lit(1, 0, 0, 1.6).hit);
  assert.ok(!lit(1, 0, 1.6, 0).hit);
  const me = (up, lint) => {
    const r = room([
      [4, 3, '@'],
      [8, 3, 'L'],
    ]);
    const out = [];
    r.me.y = up;
    Object.assign(r.foes[0], { x: r.me.x + 1, y: lint });
    hurtFoe(r, r.foes[0], 9, null, [0, 0], out);
    return types(out).includes('hurt');
  };
  assert.ok(me(1, 1));
  assert.ok(!me(1.6, 0));
  assert.ok(!me(0, 1.6));
});

test('a bolt that strikes you stops there', () => {
  const r = room([
    [1, 3, '@'],
    [7, 3, 'b'],
  ]);
  const [f] = r.foes;
  r.me.x = 12;
  f.x = 20;
  Object.assign(f, { mode: 'hunt', sees: true, cool: 0, yaw: Math.PI });
  for (let i = 0; i < 300; i++)
    if (types(play(r)).includes('hurt')) {
      assert.equal(f.mode, 'rest');
      return;
    }
  assert.fail('never struck');
});

test('wires fan out evenly whichever way they are thrown', () => {
  const r = room([
    [2, 1, '@'],
    [8, 6, 'c'],
  ]);
  const [f] = r.foes;
  const way = Math.atan2(r.me.z - f.z, r.me.x - f.x);
  Object.assign(f, { mode: 'hunt', sees: true, cool: 0, yaw: way });
  for (let i = 0; i < 200 && !r.shots.length; i++) play(r);
  assert.equal(r.shots.length, 5);
  const middle = Math.atan2(r.shots[2].vz, r.shots[2].vx);
  const speed = Math.hypot(r.shots[2].vx, r.shots[2].vz);
  near(middle, way, 0.1);
  r.shots.forEach((s, i) => {
    const at = middle + KINDS.carder.fan[i];
    near(s.vx, Math.cos(at) * speed, 1e-9);
    near(s.vz, Math.sin(at) * speed, 1e-9);
  });
});

test('a card that is picked up is kept', () => {
  const r = room(
    [
      [1, 3, '@'],
      [2, 3, 'k'],
    ],
    { things: { k: { card: 'comb' } } },
  );
  r.me.x = r.goods[0].x;
  r.me.z = r.goods[0].z;
  play(r);
  assert.deepEqual(r.me.cards, ['comb']);
});

test('a dummy stands still until you are close', () => {
  const at = x => {
    const r = room([
      [1, 3, '@'],
      [x, 3, 'd'],
    ]);
    const out = play(r, {}, 40);
    return types(out).includes('wake');
  };
  assert.ok(!at(5));
  assert.ok(at(3));
});

test('a bolt shows itself, holds its line, rolls until a wall, and can be stepped aside from', () => {
  const met = side => {
    const r = room([
      [1, 3, '@'],
      [7, 3, 'b'],
    ]);
    const [f] = r.foes;
    Object.assign(f, { mode: 'hunt', sees: true, cool: 0, yaw: Math.PI });
    const out = [];
    let from = null;
    for (let i = 0; i < 200; i++) {
      const e = play(r, { side: f.mode === 'warn' && f.left < 0.28 ? side : 0 });
      out.push(...e);
      if (e.some(x => x.type === 'leap')) from = f.x;
      if (from !== null && f.mode === 'rest') break;
    }
    return { out, f, r, from };
  };
  const hit = met(0);
  assert.deepEqual(
    types(hit.out).filter(t => ['warn', 'leap', 'hurt'].includes(t)),
    ['warn', 'leap', 'hurt'],
  );
  assert.equal(hit.r.me.hp, 100 - KINDS.bolt.damage);
  assert.ok(hit.f.x > hit.r.me.x);
  const by = met(1);
  assert.ok(!types(by.out).includes('hurt'));
  assert.ok(by.from - by.f.x > 8);
  assert.ok(by.f.x < 3.5, 'as far as the wall');
  near(by.f.left, KINDS.bolt.rest, 1.2);
});

test('a carder throws five wires side by side', () => {
  const r = room([
    [1, 3, '@'],
    [8, 3, 'c'],
  ]);
  Object.assign(r.foes[0], { mode: 'hunt', sees: true, cool: 0, yaw: Math.PI });
  for (let i = 0; i < 200 && !r.shots.length; i++) play(r);
  assert.equal(r.shots.length, 5);
  const ways = r.shots.map(s => Math.atan2(s.vz, s.vx)).map(a => (a < 0 ? a + Math.PI * 2 : a));
  ways.slice(1).forEach((a, i) => near(a - ways[i], 0.12, 1e-6));
  near(ways[2], Math.PI, 0.05);
  const v = r.shots.map(s => Math.hypot(s.vx, s.vy, s.vz));
  for (const one of v) near(one, v[0], 1e-9);
});

test('the foreman pulls a thread and throws wires, in turns', () => {
  const r = room([
    [1, 3, '@'],
    [8, 3, 'F'],
  ]);
  const [f] = r.foes;
  Object.assign(f, { mode: 'hunt', sees: true, yaw: Math.PI });
  const seen = [];
  for (let i = 0; i < 900 && seen.length < 4; i++) {
    r.me.hp = 100;
    for (const e of play(r))
      if (e.type === 'thread' || e.type === 'throw') {
        seen.push(e.type);
        if (e.type === 'throw') assert.ok(r.shots.length >= 7);
      }
  }
  assert.deepEqual(seen, ['thread', 'throw', 'thread', 'throw']);
});

test('half beaten and beaten: the level answers', () => {
  const r = room(
    [
      [1, 3, '@'],
      [8, 3, 'F'],
      [9, 5, 'r'],
    ],
    {
      events: [
        { when: { half: 'foreman' }, then: [{ say: { en: 'half' } }] },
        { when: { dead: 'foreman' }, then: [{ say: { en: 'dead' } }] },
      ],
    },
  );
  const [f] = r.foes;
  const said = out => out.filter(e => e.type === 'say').map(e => e.text.en);
  const shoot = hp => {
    f.hp = hp;
    r.me.cool = 0;
    Object.assign(f, { x: 15, z: 7, mode: 'rest', left: 9 });
    r.me.x = 3;
    r.me.z = 7;
    r.me.yaw = 0;
    return said(play(r, { fire: true }));
  };
  assert.deepEqual(shoot(KINDS.foreman.hp / 2 + 12), []);
  assert.deepEqual(shoot(KINDS.foreman.hp / 2 + 11), ['half']);
  assert.deepEqual(shoot(100), []);
  assert.deepEqual(shoot(5), ['dead']);
  const at_once = room(
    [
      [1, 3, '@'],
      [6, 3, 'L'],
    ],
    { events: [{ when: { half: 'lint' }, then: [{ say: { en: 'half' } }] }] },
  );
  assert.deepEqual(said(play(at_once, { fire: true })), ['half']);
});

test('the shuttle goes through everybody and comes back; into a wall it is lost', () => {
  const r = room([
    [1, 3, '@'],
    [5, 3, 'r'],
    [8, 3, 'r'],
    [11, 3, 'o'],
  ]);
  const { me } = r;
  me.arms.push(4);
  me.arm = 4;
  me.ammo.shuttles = 2;
  const out = [];
  fire(r, out);
  assert.equal(out.filter(e => e.type === 'kill').length, 3);
  assert.equal(me.ammo.shuttles, 2);
  assert.deepEqual(
    out[0].ends.map(e => e.what),
    ['foe', 'foe', 'foe', 'wall'],
  );
  assert.ok(out[0].ends[0].x < out[0].ends[1].x);
  assert.equal(out[0].ends[3].n[0], -1);
  me.cool = 0;
  fire(r, out);
  assert.equal(me.ammo.shuttles, 1);
});

test('steam reaches five metres, and everyone in it', () => {
  const r = room([
    [1, 3, '@'],
    [3, 3, 'p'],
    [3, 3, 'p'],
    [6, 3, 'p'],
  ]);
  const { me } = r;
  me.arm = armOf('steam-lance');
  me.ammo.steam = 1;
  r.foes[0].x = me.x + 5;
  r.foes.at(-1).x = me.x + 6;
  const out = [];
  fire(r, out);
  assert.equal(out.filter(e => e.type === 'hit').length, 1);
  assert.equal(me.ammo.steam, 0);
  const auto = far => {
    const s = room(
      [
        [1, 3, '@'],
        [3, 3, 'p'],
      ],
      {},
      HALL,
      { auto: true },
    );
    s.me.arm = 5;
    s.me.ammo.steam = 9;
    s.foes[0].x = s.me.x + far;
    play(s);
    return s.me.ammo.steam < 9;
  };
  assert.ok(auto(5.1));
  assert.ok(!auto(5.6));
});

test('every tool that needs something can be found, held and filled', () => {
  for (const a of ARMS.filter(x => x.uses && x.id !== 'tack-gun')) {
    const r = room(
      [
        [1, 3, '@'],
        [2, 3, 'w'],
      ],
      { things: { w: { weapon: a.id } } },
    );
    play(r, { ahead: 1 }, 20);
    assert.ok(r.me.arms.includes(armOf(a.id)));
    assert.equal(r.me.arm, armOf(a.id));
    assert.ok(r.me.ammo[a.uses] > 0);
  }
});

test('what was carried out of one level is there in the next', () => {
  const gear = { arms: [0, 1, 3], ammo: { tacks: 7, bobbins: 60 }, pad: 25 };
  const r = room([[1, 3, '@']], {}, HALL, { gear });
  assert.deepEqual(r.me.arms, [0, 1, 3]);
  assert.deepEqual(r.me.ammo, { ...START, bobbins: 60 });
  assert.equal(r.me.pad, 25);
  r.me.arms.push(4);
  assert.equal(gear.arms.length, 3);
  const back = resume(r.level, keep(r));
  assert.deepEqual(back.me, r.me);
});

const POOL = {
  areas: { p: { floor: 0, ceiling: 4, light: 0.5, harm: 20 }, q: { floor: 0, ceiling: 4, light: 0.5 } },
  events: [{ when: { enter: 'q' }, then: [{ drain: 'p' }] }],
};

test('dye scalds twice a second until it is let out', () => {
  const r = room([[1, 1, '@']], POOL, ['#########', '#aappqqX#', '#########']);
  r.me.x = 7;
  r.me.z = 3;
  const out = play(r, {}, 60);
  assert.deepEqual(
    out.filter(e => e.type === 'hurt').map(e => [e.damage, e.by]),
    [
      [10, 'dye'],
      [10, 'dye'],
    ],
  );
  r.me.x = 11;
  assert.deepEqual(
    types(play(r)).filter(t => t === 'drain'),
    ['drain'],
  );
  r.me.x = 7;
  assert.equal(play(r, {}, 60).filter(e => e.type === 'hurt').length, 0);
  assert.deepEqual(r.drained, ['p']);
});

test('a way that leads only through dye is no way, unless the dye can be let out first', () => {
  const through = plan => explore(level(plan, put(dots(plan), [[1, 1, '@']]), POOL)).list.some(([c]) => plan.join('')[c] === 'X');
  assert.ok(!through(['#########', '#aappqqX#', '#########']));
  assert.ok(through(['#########', '#qaappaX#', '#########']));
  const plan = ['#########', '#aappqqX#', '#########'];
  assert.ok(
    !explore(level(plan, put(dots(plan), [[1, 1, '@']]), { areas: POOL.areas })).list.some(([c]) => plan.join('')[c] === 'X'),
    'dye that nothing lets out',
  );
});

test('a door that opens when somebody falls can be opened once you can reach them', () => {
  const plan = ['###########', '#aaaaaaWaX#', '###########'];
  const made = (marks, cause) =>
    level(plan, put(dots(plan), [[1, 1, '@'], ...marks]), {
      things: { ...THINGS, t: { item: 'tacks' } },
      events: [{ when: { [cause]: 'dummy' }, then: [{ open: 'W' }] }],
    });
  for (const cause of ['half', 'dead']) {
    assert.ok(solve(made([[4, 1, 'd']], cause)).ok);
    assert.ok(solve(made([[4, 1, 'L']], cause)).faults.some(f => f.why === 'no way out'));
  }
});

test('levels may say these things, and mistakes in them are found', () => {
  const plan = ['#########', '#aappqqX#', '#########'];
  const wrong = (events, areas = {}) =>
    faults(data(plan, put(dots(plan), [[1, 1, '@']]), { areas: { ...POOL.areas, ...areas }, events }), kinds).map(f => f.what);
  assert.deepEqual(
    wrong([
      { when: { half: 'foreman' }, then: [{ drain: 'p' }] },
      { when: { dead: 'lint' }, then: [{ drain: 'p' }] },
    ]),
    [],
  );
  assert.deepEqual(
    wrong([
      { when: { dead: 'nobody' }, then: [{ drain: 'q' }] },
      { when: { half: 'nobody' }, then: [{ drain: 'Z' }] },
    ]),
    ['events.0.when', 'events.0.then.drain', 'events.1.when', 'events.1.then.drain'],
  );
  assert.deepEqual(wrong([], { p: { floor: 0, ceiling: 4, harm: 0 } }), ['p.harm']);
  assert.deepEqual(wrong([{ when: { dead: 'lint' }, then: [{ drain: '#' }] }]), ['events.0.then.drain']);
  assert.ok(
    wrong([{ when: { dead: 'lint' }, then: [{ drain: 'u' }] }], { u: { floor: 0, ceiling: 4, light: 0.5, harm: 20 } }).includes(
      'events.0.then.drain',
    ),
    'dye that is nowhere in the level',
  );
});

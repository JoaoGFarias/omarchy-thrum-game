// Five rounds as they went when they were recorded, to the last digit. Any change to how things move, see, aim or
// hurt shows up here. If it was meant: RECORD=1 node --test test/recorded.test.js writes them anew.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { begin, step, around, IDLE } from '../src/round.js';
import { readLevel } from '../src/level.js';
import { bot } from '../testlib/bot.js';

const file = new URL('recorded.json', import.meta.url);
const level = readLevel(JSON.parse(fs.readFileSync(new URL('../src/levels/clocking-on.json', import.meta.url), 'utf8')));
const PLAYED = [
  [{ skill: 2, help: 2 }, 11, 4200],
  [{ skill: 1, help: 0, turn: 1.4 }, 6, 4200],
  [{ skill: 0, help: 3, auto: true, turn: 0.7 }, 3, 3600],
  [{ skill: 4, help: 2, free: true }, 9, 3000],
  [{ skill: 3, help: 0, free: true }, 4, 3000, 'heart'],
];
const short = v => Number(v.toFixed(6));
const sum = list => short(list.reduce((n, v) => n * 0.9 + v, 0));
function play([how, seed, steps, aim]) {
  const r = begin(level, how, seed);
  const next = bot(r, { seed, aim });
  const out = [];
  const told = {};
  for (let i = 1; i <= steps && !r.over; i++) {
    for (const e of step(r, { ...IDLE, ...next() }))
      told[e.type] = short(
        (told[e.type] ?? 0) * 0.99 + e.x + e.z + (e.damage ?? 0) + (e.ends ? sum(e.ends.map(p => p.x + p.y + (p.n?.[1] ?? 0))) : 0),
      );
    if (i % 600 === 0) {
      const a = around(r);
      out.push({
        x: short(r.me.x),
        z: short(r.me.z),
        yaw: short(r.me.yaw),
        ...(how.free ? { pitch: short(r.me.pitch) } : {}),
        hp: r.me.hp,
        ammo: r.me.ammo.tacks,
        seed: r.seed,
        foes: sum(r.foes.map(f => f.x + f.z + f.yaw + f.hp)),
        room: `${a.foes.length} ${a.goods.length} ${a.doors.map(d => d.what + d.side + d.far)}`,
      });
    }
  }
  return { over: r.over, tally: { ...r.tally }, told, out };
}

if (process.env.RECORD) fs.writeFileSync(file, JSON.stringify(PLAYED.map(play), null, 1) + '\n');
const kept = JSON.parse(fs.readFileSync(file, 'utf8'));
PLAYED.forEach((how, i) => test(`round ${i + 1} goes as it was recorded`, () => assert.deepEqual(play(how), kept[i])));

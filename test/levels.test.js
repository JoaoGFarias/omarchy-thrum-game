// All levels of the game: each can be finished, has enough to shoot, says everything in six languages, and is played
// to its end by the bot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readLevel } from '../src/level.js';
import { solve } from '../src/solve.js';
import { playOut } from '../testlib/bot.js';
import { draw } from '../scripts/levels.mjs';

const dir = new URL('../src/levels/', import.meta.url);
const all = Object.fromEntries(
  fs.readdirSync(dir).map(f => [f.replace('.json', ''), JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'))]),
);
test('the first part has five shifts, each with a name of its own', () => {
  assert.deepEqual(
    Object.values(all)
      .map(d => d.id)
      .sort(),
    ['core/boilers', 'core/carding-room', 'core/clocking-on', 'core/dye-house', 'core/weaving-shed'],
  );
});

for (const [name, data] of Object.entries(all)) {
  test(`${name}: can be finished, with three secrets and twice the ammunition it takes`, () => {
    const proof = solve(readLevel(data));
    assert.deepEqual(proof.faults, []);
    assert.ok(proof.secrets >= 3);
    for (const s of proof.supplies) assert.ok(s.least >= 2, `${s.least}`);
  });
  test(`${name}: every text is there in six languages`, () => {
    const texts = [
      data.name,
      ...Object.values(data.areas).flatMap(a => a.name ?? []),
      ...data.events.flatMap(e => e.then.flatMap(a => a.say ?? [])),
    ];
    assert.ok(texts.length > 5);
    for (const t of texts) {
      assert.deepEqual(Object.keys(t).sort(), ['de', 'en', 'es', 'fr', 'pt', 'zh']);
      assert.match(t.zh, /[\u4e00-\u9fff]/);
    }
  });
  test(`${name}: somebody who plays middling gets through on Easy`, () => {
    const won = [1, 2, 3, 4].filter(seed => playOut(readLevel(data), 0, seed).won);
    assert.ok(won.length >= 3, `${won.length} of 4`);
  });
}

test('the drawn levels are what their descriptions say', async () => {
  for (const f of fs.readdirSync(new URL('../scripts/shifts/', import.meta.url)))
    assert.deepEqual(
      JSON.parse(JSON.stringify(draw((await import(`../scripts/shifts/${f}`)).default))),
      all[f.replace('.mjs', '')],
      `${f}: run npm run levels`,
    );
});

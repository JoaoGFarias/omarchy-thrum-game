// Every noise the game asks for exists, and is made of parts that can be played.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KINDS } from '../src/foes.js';
import { ARMS } from '../src/arms.js';

const read = name => fs.readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const tune = read('tune.js');
const { NOISES, VOWELS } = new Function(`${tune}\nreturn { NOISES, VOWELS };`)();

test('everybody can be heard when it wakes, warns, walks, is hit and dies', () => {
  for (const kind of Object.keys(KINDS))
    for (const what of ['wake', 'warn', 'step', 'ouch', 'kill']) assert.ok(NOISES[`${what} ${kind}`]?.length, `${what} ${kind}`);
  for (const arm of ARMS) assert.ok(NOISES[`shot ${arm.id}`], arm.id);
  for (const own of ['step 0', 'step 1', 'hurt', 'hurt 0', 'hurt 1', 'hurt 2', 'hurt badly', 'hurt dye', 'lost', 'head', 'heart'])
    assert.ok(NOISES[own], own);
});

test('no two kinds sound the same', () => {
  for (const what of ['step', 'ouch', 'kill']) {
    const all = Object.keys(KINDS).map(kind => JSON.stringify(NOISES[`${what} ${kind}`]));
    assert.equal(new Set(all).size, all.length, what);
  }
});

test('every name that is played is there', () => {
  for (const [, name] of read('play.js').matchAll(/hear\('([^']+)'/g)) assert.ok(NOISES[name], name);
});

test('parts are short, above nothing, and of a kind that is known', () => {
  const kinds = ['hiss', 'sine', 'square', 'triangle', 'sawtooth', ...Object.keys(VOWELS)];
  for (const [name, parts] of Object.entries(NOISES))
    for (const [kind, from, to, long, loud, wait = 0] of parts) {
      assert.ok(kinds.includes(kind), `${name}: ${kind}`);
      assert.ok(from > 20 && to > 20 && from < 12000 && to < 12000, name);
      assert.ok(long > 0 && long + wait <= 2.6 && loud > 0 && loud <= 1, name);
    }
});

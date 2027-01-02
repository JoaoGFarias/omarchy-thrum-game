// What Game Hunter reads from the page: one tag on a line, within the first 16 KB.
import fs from 'node:fs';
import { test, assert } from '../testlib/soft.js';

test('the page says its kind, for whom it is, players and controls near the top', () => {
  const head = fs
    .readFileSync(new URL('../index.html', import.meta.url))
    .subarray(0, 16384)
    .toString('utf8')
    .split('\n');
  for (const line of [
    '<meta name="game-category" content="shooter">',
    '<meta name="game-adult" content="Blood and violence against woven figures, from first to last. The options can turn the blood to thread.">',
    '<meta name="game-players" content="1">',
    '<meta name="game-input" content="keyboard gamepad">',
  ])
    assert.ok(head.includes(line), line);
});

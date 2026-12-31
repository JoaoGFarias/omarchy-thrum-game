// Says whether a level holds up: node testlib/proof.mjs src/levels/clocking-on.json
import fs from 'node:fs';
import { faults, readLevel } from '../src/level.js';
import { solve } from '../src/solve.js';
import { KINDS } from '../src/foes.js';
import { ARMS } from '../src/arms.js';

let failed = false;
for (const file of process.argv.slice(2)) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const wrong = faults(data, { foes: Object.keys(KINDS), arms: ARMS.map(a => a.id) });
  const proof = wrong.length ? null : solve(readLevel(data));
  console.log(file, JSON.stringify(proof ?? wrong, null, 1));
  failed ||= !proof?.ok;
}

process.exit(failed ? 1 : 0);

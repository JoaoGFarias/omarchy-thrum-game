// Draws the levels that are described as rooms: node scripts/levels.mjs writes src/levels/*.json from scripts/shifts/*.mjs.
// (The first level, clocking-on.json, was drawn by hand.) The same description always gives the same level.
import fs from 'node:fs';

const T = ([en, pt, es, fr, de, zh]) => ({ en, pt, es, fr, de, zh });
// What the letters of the marks mean, the same in all of these levels.
const THINGS = {
  '@': { start: 'east' },
  r: { enemy: 'remnant' },
  n: { enemy: 'remnant', from: 'normal' },
  h: { enemy: 'remnant', from: 'hard' },
  o: { enemy: 'overlooker' },
  q: { enemy: 'overlooker', from: 'normal' },
  Q: { enemy: 'overlooker', from: 'hard' },
  c: { enemy: 'shearman' },
  N: { enemy: 'shearman', from: 'normal' },
  H: { enemy: 'shearman', from: 'hard' },
  v: { enemy: 'lint' },
  V: { enemy: 'lint', from: 'normal' },
  d: { enemy: 'dummy' },
  D: { enemy: 'dummy', from: 'normal' },
  b: { enemy: 'bolt' },
  B: { enemy: 'bolt', from: 'normal' },
  k: { enemy: 'carder' },
  K: { enemy: 'carder', from: 'normal' },
  F: { enemy: 'foreman' },
  t: { item: 'tacks' },
  s: { item: 'rags' },
  w: { item: 'bobbins' },
  u: { item: 'shuttles' },
  y: { item: 'steam' },
  l: { item: 'liniment' },
  L: { item: 'liniment-large' },
  p: { item: 'padding' },
  G: { weapon: 'rag-gun' },
  W: { weapon: 'bobbin-gun' },
  U: { weapon: 'shuttle' },
  Y: { weapon: 'steam-lance' },
  C: { card: 'comb' },
  J: { card: 'hook' },
  X: { card: 'knot' },
  i: { post: true },
  x: { decor: 'dummy' },
  e: { decor: 'barrel' },
  1: { lamp: 'yellow', power: 1.3 },
  2: { lamp: 'accent', power: 1.4, height: 3 },
  3: { lamp: 'green', power: 1.3 },
  4: { lamp: 'orange', power: 1.5 },
  5: { lamp: 'cyan', power: 1.4 },
  6: { lamp: 'magenta', power: 1.4 },
  7: { lamp: 'red', power: 1.4 },
  8: { lamp: 'blue', power: 1.6 },
};

const FOES = 'rnhoqQcNHvVdDbBkKF';

export function draw({ id, name, size: [w, h], seed, rooms, doors, marks, strew, events, face = 'east' }) {
  let luck = seed;
  const rnd = () => {
    luck = (luck + 0x6d2b79f5) | 0;
    let t = Math.imul(luck ^ (luck >>> 15), 1 | luck);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const plan = Array.from({ length: h }, () => Array(w).fill('#'));
  const mark = Array.from({ length: h }, () => Array(w).fill('.'));
  const areas = {};
  const gates = [];
  const lay = (letter, [x0, z0, x1 = x0, z1 = z0]) => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) plan[z][x] = letter;
  };
  for (const [letter, places, about] of rooms) {
    for (const p of Array.isArray(places[0]) ? places : [places]) lay(letter, p);
    areas[letter] = { ...about, ...(about.name ? { name: T(about.name) } : {}) };
  }
  for (const [letter, places, about] of doors) {
    for (const p of Array.isArray(places[0]) ? places : [places]) {
      lay(letter, p);
      gates.push(p);
    }
    areas[letter] = about;
  }
  for (const [x, z, what] of marks) mark[z][x] = what;
  // Strewn things keep off the doors; figures also keep off the start and each other.
  const start = marks.find(m => m[2] === '@');
  for (const [letters, what] of strew) {
    const cells = [];
    for (let z = 1; z < h - 1; z++)
      for (let x = 1; x < w - 1; x++) if (letters.includes(plan[z][x]) && !areas[plan[z][x]].machine) cells.push([x, z]);
    for (const one of what) {
      const foe = FOES.includes(one);
      const post = one === 'i';
      let best = null;
      let most = -1;
      for (let k = 0; k < (foe ? 5 : 9); k++) {
        const [x, z] = cells[Math.floor(rnd() * cells.length)];
        if (mark[z][x] !== '.') continue;
        const gate = Math.min(...gates.map(([a, b, c = a, d = b]) => Math.max(a - x, x - c, 0) + Math.max(b - z, z - d, 0)));
        if (gate < (foe || post ? 3 : 2)) continue;
        if (foe && Math.hypot(x - start[0], z - start[1]) < 5) continue;
        if (post && [-1, 0, 1].some(a => [-1, 0, 1].some(b => plan[z + b][x + a] === '#' || areas[plan[z + b][x + a]].machine))) continue;
        let gap = 9;
        for (let b = -4; b <= 4; b++)
          for (let a = -4; a <= 4; a++)
            if ((mark[z + b]?.[x + a] ?? '.') !== '.' && foe === FOES.includes(mark[z + b][x + a])) gap = Math.min(gap, Math.hypot(a, b));
        if (one === 'v' || one === 'V') gap = -gap; // lint gathers, so that one flash finds the next
        gap += 20;
        if (gap > most) {
          most = gap;
          best = [x, z];
        }
      }
      if (best) mark[best[1]][best[0]] = one;
    }
  }
  const used = new Set(mark.flat());
  const things = Object.fromEntries(
    Object.entries(THINGS)
      .filter(([k]) => used.has(k))
      .map(([k, v]) => [k, k === '@' ? { start: face } : v]),
  );
  return {
    format: 1,
    id: `core/${id}`,
    name: T(name),
    plan: plan.map(r => r.join('')),
    marks: mark.map(r => r.join('')),
    areas,
    things,
    events: events.map(([when, then]) => ({ when, then: then.map(a => (Array.isArray(a) ? { say: T(a) } : a)) })),
  };
}

// JSON with one line for each row and each entry, so that changes can be read.
const text = d =>
  `{\n${Object.entries(d)
    .map(
      ([k, v]) =>
        `  ${JSON.stringify(k)}: ${
          Array.isArray(v)
            ? `[\n${v.map(o => `    ${JSON.stringify(o)}`).join(',\n')}\n  ]`
            : v && typeof v === 'object' && k !== 'name'
              ? `{\n${Object.entries(v)
                  .map(([a, b]) => `    ${JSON.stringify(a)}: ${JSON.stringify(b)}`)
                  .join(',\n')}\n  }`
              : JSON.stringify(v)
        }`,
    )
    .join(',\n')}\n}\n`;
if (process.argv[1] === new URL(import.meta.url).pathname)
  for (const file of fs.readdirSync(new URL('shifts/', import.meta.url))) {
    const d = draw((await import(new URL(`shifts/${file}`, import.meta.url))).default);
    fs.writeFileSync(new URL(`../src/levels/${file.replace('.mjs', '.json')}`, import.meta.url), text(d));
  }

// ---- Levels: reading one from its text, and saying what is wrong with it -----------------------------------------
// A level is JSON: two text grids of 2 m cells, plan (which area a cell belongs to) and marks (what stands there), and
// lists that explain the letters. '#' is wall and '.' is nothing. x runs east, z runs south, y up; east is yaw 0 and
// yaw grows clockwise as seen from above, so south is a quarter turn. No drawing here.
export const CELL = 2;
export const STEP_UP = 0.6;
export const HEAD = 1.7;
export const HARDER = ['easy', 'normal', 'hard'];
export const FACES = { east: 0, south: Math.PI / 2, west: Math.PI, north: -Math.PI / 2 };
// Stryker disable all: lists of names and limits, which a test could only repeat
export const CARDS = ['comb', 'hook', 'knot'];
export const ITEMS = ['tacks', 'rags', 'bobbins', 'shuttles', 'steam', 'liniment', 'liniment-large', 'padding'];
const WALLS = ['brick', 'plank', 'tile', 'plaster', 'iron'];
const GROUNDS = ['flags', 'boards', 'cobbles', 'iron'];
const DYES = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'magenta', 'accent'];
const MACHINES = ['loom', 'bales', 'furnace'];
const DECOR = ['clock', 'barrel', 'washing', 'dummy'];
const LIMIT = { size: 96, foes: 150, events: 10 };
// Stryker restore all
const SIDES = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

const word = v => typeof v === 'string' && v.length > 0 && v.length < 400;
const number = (low, high) => v => typeof v === 'number' && v >= low && v <= high;
const among = list => v => list.includes(v);
const yes = v => v === true;
const texts = v => !!v && word(v.en) && Object.values(v).every(word);
// What each entry may say. A name that isn't here is refused, so a mistyped one never passes unseen.
const AREA = {
  floor: number(-20, 20),
  ceiling: number(-20, 40),
  light: number(0, 1),
  wall: among(WALLS),
  ground: among(GROUNDS),
  dye: among(DYES),
  sky: yes,
  beams: yes,
  machine: among(MACHINES),
  window: yes,
  secret: yes,
  harm: number(1, 60),
  name: texts,
};

const DOOR = { door: among(['plain', 'shut', ...CARDS]), floor: number(-20, 20), height: number(2, 8), secret: yes };
const EXIT = {
  exit: yes,
  floor: number(-20, 20),
  ceiling: number(-20, 40),
  light: number(0, 1),
  wall: among(WALLS),
  ground: among(GROUNDS),
  dye: among(DYES),
};

const thingRules = kinds => ({
  start: { start: among(Object.keys(FACES)) },
  enemy: { enemy: among(kinds.foes), from: among(HARDER), face: among(Object.keys(FACES)) },
  item: { item: among(ITEMS), from: among(HARDER) },
  weapon: { weapon: among(kinds.arms) },
  card: { card: among(CARDS) },
  lamp: { lamp: among(DYES), power: number(0.1, 6), height: number(0.2, 20) },
  post: { post: yes },
  cut: { cut: yes },
  decor: { decor: among(DECOR), face: among(Object.keys(FACES)) },
});

// Everything wrong with a level, as [{ why, what, x, z }]: an empty list means it can be read.
export function faults(data, kinds) {
  const out = [];
  const bad = (why, what, x, z) => out.push({ why, what, x, z });
  const fields = (entry, rules, must, name) => {
    for (const [key, value] of Object.entries(entry))
      if (!rules[key]) bad('field', `${name}.${key}`);
      else if (!rules[key](value)) bad('value', `${name}.${key}`);
    for (const key of must) if (!(key in entry)) bad('missing', `${name}.${key}`);
  };
  if (!data || data.format !== 1) return [{ why: 'format', what: data?.format }];
  const { plan, marks, areas, things, events = [] } = data;
  if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(data.id)) bad('value', 'id');
  if (!texts(data.name)) bad('value', 'name');
  if (![plan, marks].every(g => Array.isArray(g) && g.length > 2 && g.length <= LIMIT.size && g.every(row => typeof row === 'string')))
    return [...out, { why: 'grid', what: 'size' }];
  const wide = plan[0].length;
  if (wide < 3 || wide > LIMIT.size || marks.length !== plan.length || [...plan, ...marks].some(row => row.length !== wide))
    return [...out, { why: 'grid', what: 'rows' }];
  if (![areas, things].every(o => o && typeof o === 'object') || !Array.isArray(events)) return [...out, { why: 'missing', what: 'lists' }];

  for (const [letter, entry] of Object.entries(areas)) {
    if ('door' in entry) fields(entry, DOOR, [], letter);
    else if ('exit' in entry) fields(entry, EXIT, ['floor', 'ceiling'], letter);
    else {
      fields(entry, AREA, ['floor', 'ceiling'], letter);
      if (entry.window !== true && !entry.machine && entry.ceiling - entry.floor < HEAD) bad('low', letter);
    }
  }
  const sorts = thingRules(kinds);
  for (const [letter, entry] of Object.entries(things)) {
    const sort = Object.keys(sorts).find(s => s in entry);
    if (sort) fields(entry, sorts[sort], [], letter);
    else bad('field', letter);
  }

  // Stryker disable EqualityOperator: a corner has two open sides and two shut ones, so either will do
  const open = (x, z) => plan[z]?.[x] !== '#';
  const count = { start: 0, enemy: 0 };
  let ways = false;
  // Stryker restore EqualityOperator
  for (let z = 0; z < plan.length; z++)
    for (let x = 0; x < wide; x++) {
      const letter = plan[z][x];
      const mark = marks[z][x];
      const thing = things[mark];
      if (letter !== '#') {
        if (!areas[letter]) bad('letter', letter, x, z);
        else if (areas[letter].exit) ways = true;
        if (x === 0 || z === 0 || x === wide - 1 || z === plan.length - 1) bad('edge', letter, x, z);
      }
      if (mark === '.') continue;
      if (!thing) {
        bad('letter', mark, x, z);
        continue;
      }
      if (letter === '#' || areas[letter]?.door || (areas[letter]?.machine && !thing.lamp)) bad('place', mark, x, z);
      if (thing.start) count.start++;
      if (thing.enemy) count.enemy++;
      if (
        thing.cut &&
        SIDES.filter(([a, b], i) => !open(x + a, z + b) && !open(x + SIDES[(i + 1) % 4][0], z + SIDES[(i + 1) % 4][1])).length !== 1
      )
        bad('cut', mark, x, z);
    }
  if (count.start !== 1) bad('count', 'start');
  if (!ways) bad('count', 'exit');
  if (count.enemy > LIMIT.foes) bad('count', 'enemy');

  if (events.length > LIMIT.events) bad('count', 'events');
  const used = new Set(plan.join(''));
  const given = new Set(marks.flatMap(row => [...row]).map(mark => things[mark]?.card));
  const when = {
    enter: v => used.has(v) && !areas[v]?.door,
    take: v => given.has(v),
    open: v => used.has(v) && !!areas[v]?.door,
    half: v => kinds.foes.includes(v),
    dead: v => kinds.foes.includes(v),
  };
  const then = {
    open: v => used.has(v) && !!areas[v]?.door,
    wake: v => used.has(v),
    drain: v => used.has(v) && !!areas[v]?.harm,
    say: texts,
  };
  events.forEach((event, i) => {
    const [cause, ...more] = Object.entries(event?.when ?? {});
    if (!cause || more.length || !when[cause[0]]?.(cause[1])) bad('value', `events.${i}.when`);
    if (!Array.isArray(event?.then) || !event.then.length) {
      bad('value', `events.${i}.then`);
      return;
    }
    for (const act of event.then)
      for (const [key, value] of Object.entries(act)) if (!then[key]?.(value)) bad('value', `events.${i}.then.${key}`);
  });
  return out;
}

// The level as the rules use it. Cells are numbered row by row. floor and ceil hold heights, door the number of the
// door in a cell or -1, zone the number of its stretch of one letter, cut the solid corner (1 to 4, clockwise from
// south-east), or 0.
export function readLevel(data) {
  const { plan, marks, areas, things, events = [] } = data;
  const w = plan[0].length;
  const h = plan.length;
  const n = w * h;
  const level = {
    id: data.id,
    name: data.name,
    w,
    h,
    n,
    areas,
    events,
    letter: [...plan.join('')],
    solid: new Uint8Array(n),
    floor: new Float32Array(n),
    ceil: new Float32Array(n),
    door: new Int16Array(n).fill(-1),
    doors: [],
    zone: new Int16Array(n).fill(-1),
    zones: [],
    cut: new Uint8Array(n),
    post: new Uint8Array(n),
    exit: new Uint8Array(n),
    foes: [],
    goods: [],
    lamps: [],
    decor: [],
    start: null,
  };
  // Stryker disable EqualityOperator: what is written past the end of a level is lost
  for (let c = 0; c < n; c++) {
    // Stryker restore EqualityOperator
    const area = areas[level.letter[c]];
    if (!area) {
      level.solid[c] = 1;
      continue;
    }
    level.floor[c] = area.floor ?? 0;
    level.ceil[c] = area.door ? level.floor[c] + (area.height ?? 2.8) : area.ceiling;
    level.exit[c] = area.exit ? 1 : 0;
  }
  // Neighbouring cells with the same letter belong together: a room, or a door two cells wide.
  for (let cell = 0; cell < n; cell++) {
    if (level.solid[cell] || level.zone[cell] >= 0) continue;
    const id = level.zones.length;
    const cells = [cell];
    const letter = level.letter[cell];
    level.zone[cell] = id;
    for (const at of cells)
      for (const [a, b] of SIDES) {
        // Stryker disable ArithmeticOperator: the four sides are the same ones backwards
        const next = at + a + b * w;
        // Stryker restore ArithmeticOperator
        if (level.letter[next] === letter && level.zone[next] < 0) {
          level.zone[next] = id;
          cells.push(next);
        }
      }
    const area = areas[letter];
    level.zones.push({ letter, cells, secret: !!area.secret && !area.door });
    if (area.door) {
      for (const at of cells) level.door[at] = level.doors.length;
      // A door closes the way between two open sides: along x when the cells east and west of it are open.
      level.doors.push({
        letter,
        cells,
        kind: area.door,
        secret: !!area.secret,
        along: level.letter[cell - 1] !== '#' && level.letter[cells.at(-1) + 1] !== '#' ? 'x' : 'z',
      });
    }
  }
  marks
    .join('')
    .split('')
    .forEach((mark, cell) => {
      const thing = things[mark];
      if (!thing) return;
      const x = ((cell % w) + 0.5) * CELL;
      const z = (Math.floor(cell / w) + 0.5) * CELL;
      const y = level.floor[cell];
      const at = { x, y, z, cell: cell };
      if (thing.start) level.start = { ...at, yaw: FACES[thing.start] };
      else if (thing.enemy)
        level.foes.push({ ...at, kind: thing.enemy, from: HARDER.indexOf(thing.from ?? 'easy'), yaw: FACES[thing.face ?? 'south'] });
      else if (thing.item || thing.weapon || thing.card)
        level.goods.push({
          ...at,
          sort: thing.item ? 'item' : thing.weapon ? 'weapon' : 'card',
          what: thing.item ?? thing.weapon ?? thing.card,
          from: HARDER.indexOf(thing.from ?? 'easy'),
        });
      else if (thing.lamp) level.lamps.push({ ...at, y: y + (thing.height ?? 2.6), color: thing.lamp, power: thing.power ?? 1 });
      else if (thing.post) level.post[cell] = 1;
      else if (thing.cut)
        level.cut[cell] =
          1 +
          SIDES.findIndex(([a, b], i) => {
            const [p, q] = SIDES[(i + 1) % 4];
            return level.solid[cell + a + b * w] && level.solid[cell + p + q * w];
          });
      else level.decor.push({ ...at, kind: thing.decor, yaw: FACES[thing.face ?? 'south'] });
    });
  return level;
}

export const cellOf = (level, x, z) => Math.floor(z / CELL) * level.w + Math.floor(x / CELL);

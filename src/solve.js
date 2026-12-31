// ---- Proof that a level can be finished ---------------------------------------------------------------------------
// Walks through every state a player can bring about: where they stand, which cards they hold and which events have
// happened. Doors never shut again and cards are never lost, so the number of states stays small.
import { STEP_UP, HEAD } from './level.js';
import { KINDS } from './foes.js';
import { ARMS, GIVES, START } from './arms.js';

export const SUPPLY = [2.5, 2, 1.6]; // the damage a level must hand out for each point of health in it, by difficulty

// The states of a level, as bits: one for each card and each event. opts.without: a card to leave where it is.
// opts.secrets false: secret doors stay shut.
export function explore(level, { without = null, secrets = true } = {}) {
  const { w, events } = level;
  const cards = level.goods.filter(g => g.sort === 'card' && g.what !== without);
  const bit = i => 1 << i;
  const event = i => 1 << (cards.length + i);
  const cardAt = new Map(cards.map((g, i) => [g.cell, i]));
  const opens = new Map(); // door letter: the bits that open it
  events.forEach((e, i) => {
    for (const act of e.then) for (const letter of [act.open, act.drain]) opens.set(letter, (opens.get(letter) ?? 0) | event(i));
  });
  const homes = new Map(level.foes.map(f => [f.cell, f.kind])); // who stands there can be beaten there
  const passes = (c, bits) => {
    const door = level.doors[level.door[c]];
    const letter = level.letter[c];
    if (level.areas[letter].harm) return !!(bits & (opens.get(letter) ?? 0));
    if (!door) return true;
    if (door.secret && !secrets) return false;
    return door.kind === 'plain' || !!(bits & (opens.get(door.letter) ?? 0)) || cards.some((g, i) => g.what === door.kind && bits & bit(i));
  };
  // What happens by itself on reaching a cell.
  const settle = (c, bits) => {
    const letter = level.letter[c];
    const took = cardAt.has(c) ? cards[cardAt.get(c)].what : null;
    if (took) bits |= bit(cardAt.get(c));
    for (let before = -1; before !== bits;) {
      before = bits;
      events.forEach((e, i) => {
        if (
          e.when.enter === letter ||
          e.when.take === took ||
          (homes.has(c) && [e.when.half, e.when.dead].includes(homes.get(c))) ||
          (e.when.open &&
            (e.when.open === letter || events.some((other, k) => bits & event(k) && other.then.some(act => act.open === e.when.open))))
        )
          bits |= event(i);
      });
    }
    return bits;
  };
  const first = settle(level.start.cell, 0);
  const key = (c, bits) => `${c} ${bits}`;
  const states = new Map([[key(level.start.cell, first), 0]]);
  const list = [[level.start.cell, first]];
  const from = [[]];
  for (let at = 0; at < list.length; at++) {
    const [c, bits] = list[at];
    if (level.exit[c]) continue;
    for (const d of [1, w, -1, -w]) {
      // Stryker disable ArithmeticOperator: the four steps are the same ones backwards
      const next = c + d;
      // Stryker restore ArithmeticOperator
      // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
      if (
        level.solid[next] ||
        level.post[next] ||
        level.floor[next] - level.floor[c] > STEP_UP ||
        level.ceil[next] - Math.max(level.floor[next], level.floor[c]) < HEAD ||
        !passes(next, bits)
      )
        continue;
      // Stryker restore EqualityOperator
      const after = settle(next, bits);
      const k = key(next, after);
      if (!states.has(k)) {
        states.set(k, list.length);
        list.push([next, after]);
        from.push([]);
      }
      from[states.get(k)].push(at);
    }
  }
  return { list, from, cards };
}

// Everything the solver has to say about a level. ok when faults is empty.
export function solve(level) {
  const { list, from, cards } = explore(level);
  const out = [];
  const bad = (why, what) => out.push({ why, what });
  const ends = list.flatMap(([c], i) => (level.exit[c] ? [i] : []));
  const reached = new Set(list.map(([c]) => c));
  if (!ends.length) bad('no way out');
  else {
    // Back from the exit: a state that isn't met on the way is one the player can never leave.
    const good = new Set(ends);
    for (const i of good) for (const before of from[i]) good.add(before);
    const trap = list.find((_, i) => !good.has(i));
    if (trap) bad('trap', { x: trap[0] % level.w, z: Math.floor(trap[0] / level.w) });
    if (!explore(level, { secrets: false }).list.some(([c]) => level.exit[c])) bad('needs a secret');
    for (const g of cards) if (explore(level, { without: g.what }).list.some(([c]) => level.exit[c])) bad('card not needed', g.what);
  }
  level.zones.forEach(zone => {
    if (zone.secret && !zone.cells.some(c => reached.has(c))) bad('secret shut', zone.letter);
  });
  for (const g of level.goods) if (!reached.has(g.cell)) bad('out of reach', g.what);
  const walked = explore(level, { secrets: false });
  const supplies = SUPPLY.map((need, skill) => {
    const s = supply(level, walked, skill);
    if (s.least < need) bad('too little ammunition', { skill, least: s.least });
    return s;
  });
  return {
    ok: !out.length,
    faults: out,
    states: list.length,
    steps: far(list, from, ends),
    supplies,
    secrets: level.zones.filter(z => z.secret).length,
  };
}

// The fewest cells from the start to the exit, cards fetched on the way.
function far(list, from, ends) {
  const steps = list.map(() => Infinity);
  for (const e of ends) steps[e] = 0;
  const queue = [...ends];
  for (const i of queue)
    for (const before of from[i])
      if (steps[before] === Infinity) {
        steps[before] = steps[i] + 1;
        queue.push(before);
      }
  return steps[0];
}

// Damage handed out against health met, without secrets, stage by stage as the ways open. least: the smallest share at
// any stage. What the player starts with counts; the hook doesn't.
function supply(level, { list }, skill) {
  const at = new Map();
  for (const [c, bits] of list) {
    const n = bits.toString(2).split('1').length - 1;
    at.set(c, Math.min(at.get(c) ?? n, n));
  }
  const damage = what => {
    const arm = ARMS.find(a => a.uses && (a.uses === what || a.id === what));
    return arm ? GIVES[arm.uses] * arm.damage * (arm.spread?.length ?? 1) : 0;
  };
  let given = START.tacks * ARMS[1].damage;
  let met = 0;
  let least = Infinity;
  const stages = [];
  for (let stage = 0; stage <= Math.max(...at.values()); stage++) {
    for (const g of level.goods) if (g.from <= skill && at.get(g.cell) === stage) given += damage(g.what);
    for (const f of level.foes) if (f.from <= skill && (at.get(f.cell) ?? 0) === stage) met += KINDS[f.kind].hp;
    least = Math.min(least, given / met);
    stages.push({ given, met });
  }
  return { least, stages };
}

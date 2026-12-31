// Small levels for tests, drawn as text. Letters: a and b floors, u a step up, h a ledge, D a door, C a door for the
// comb card, W a door that only events open, S a secret door with the secret room s, X the exit.
import { readLevel } from '../src/level.js';
import { KINDS } from '../src/foes.js';
import { ARMS } from '../src/arms.js';

export const kinds = { foes: Object.keys(KINDS), arms: ARMS.map(a => a.id) };
const room = { floor: 0, ceiling: 4, light: 0.5 };
export const data = (plan, marks, more = {}) => ({
  format: 1,
  id: 'test/room',
  name: { en: 'Room' },
  plan: [...plan],
  marks: marks ? [...marks] : plan.map(row => '.'.repeat(row.length)),
  areas: {
    a: { ...room, wall: 'brick' },
    b: { ...room },
    u: { ...room, floor: 0.5 },
    h: { ...room, floor: 1.2 },
    l: { floor: 0, ceiling: 1.8 },
    w: { floor: 1, ceiling: 3, window: true },
    m: { floor: 1, ceiling: 4, machine: 'loom' },
    s: { ...room, secret: true },
    D: { door: 'plain' },
    C: { door: 'comb' },
    W: { door: 'shut' },
    S: { door: 'plain', secret: true },
    X: { exit: true, floor: 0, ceiling: 4 },
    ...more.areas,
  },
  things: {
    '@': { start: 'east' },
    '*': { card: 'comb' },
    r: { enemy: 'remnant', face: 'west' },
    o: { enemy: 'overlooker', face: 'west' },
    p: { enemy: 'shearman', face: 'west' },
    n: { enemy: 'remnant', from: 'hard' },
    t: { item: 'tacks' },
    g: { item: 'rags' },
    L: { item: 'liniment' },
    P: { item: 'padding' },
    G: { weapon: 'rag-gun' },
    '1': { lamp: 'red' },
    i: { post: true },
    '/': { cut: true },
    k: { decor: 'clock' },
    ...more.things,
  },
  events: more.events ?? [],
});

export const level = (...args) => readLevel(data(...args));
export const ROOM = ['##########', '#aaaaaaaa#', '#aaaaaaaa#', '#aaaaaaaa#', '#aaaaaaaX#', '##########'];
export const blank = ROOM.map(r => '.'.repeat(r.length));
export const put = (rows, list) => {
  const out = rows.map(r => [...r]);
  for (const [x, z, ch] of list) out[z][x] = ch;
  return out.map(r => r.join(''));
};

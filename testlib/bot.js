// A player for tests. It presses the same keys a person has (turn, walk, sidestep, fire, use, change weapon), notices
// things 0.35 s late, and aims with an unsteady hand. It knows the level's plan, but not what the foes will do.
import { cellOf } from '../src/level.js';
import { flood, downhill, clear } from '../src/space.js';
import { begin, step, DT, IDLE } from '../src/round.js';
import { EYE, chest, turnTo, KINDS } from '../src/foes.js';
import { ARMS } from '../src/arms.js';

const LATE = 21;                                 // steps between seeing and doing: 0.35 s
export function bot(r, { shake = 0.15, seed = 1 } = {}) {
  let luck = seed * 7919 >>> 0; const rnd = () => (luck = Math.imul(luck ^ luck >>> 15, 0x2c1b3c6d) + 0x9e3779b9 >>> 0) / 4294967296;
  const past = []; let wobble = 0, side = 1, goalMap = null, goalKey = '', stuck = 0, last = null, away = 0;
  const { level } = r, at = (x, z) => cellOf(level, x, z);
  // A column stands in the middle of a cell that maps leave out, so the cells round it count as well.
  const near = (map, c) => [0, 1, -1, level.w, -level.w].some(d => map[c + d] < 65535);
  const goal = () => {                           // what to walk to: something it needs and can reach, the card, or the exit
    const { me } = r, here = flood(level, r.doors.map((d, k) => { const { kind, secret } = level.doors[k]; return secret ? d : kind === 'plain' || me.cards.includes(kind) ? 1 : d; }), at(me.x, me.z)), open = [];
    // The map runs toward the player; for the way there it is turned round, so ledges are checked again from the goal.
    const want = g => g.sort !== 'item' ? 0 : g.what === 'tacks' ? (me.ammo.tacks < 70 ? 2 : 40) : g.what === 'rags' ? (me.ammo.rags < 14 && me.arms.includes(2) ? 4 : 40) : g.what === 'padding' ? (me.pad < 50 ? 10 : 99) : me.hp < 45 ? 0 : me.hp < 75 ? 12 : 99;
    for (const g of r.goods) { if (g.gone || level.zones[level.zone[at(g.x, g.z)]].secret) continue; const c = at(g.x, g.z), far = Math.hypot(g.x - me.x, g.z - me.z) / 2 + want(g) * 1.5; if (want(g) < 99 && far < 45) open.push([far, c]); }
    open.push([me.cards.length ? 46 : 200, level.exit.indexOf(1)]);
    for (const [, c] of open.sort((a, b) => a[0] - b[0])) { const map = way(c); if (near(map, at(me.x, me.z))) return [c, map]; }
    return [at(me.x, me.z), here];
  };
  const way = c => flood(level, r.doors.map((d, k) => { const { kind, secret } = level.doors[k]; return secret ? d : kind === 'plain' || r.me.cards.includes(kind) ? 1 : d; }), c);
  return () => {
    const { me } = r, input = { ...IDLE }, from = { x: me.x, y: me.y + EYE, z: me.z };
    if (r.tick % 30 === 0 || !goalMap) { const key = `${me.cards.length} ${r.goods.filter(g => g.gone).length} ${me.hp < 45} ${r.opening.filter(Boolean).length}`; if (key !== goalKey || r.tick % 180 === 0) { [, goalMap] = goal(); goalKey = key; } }
    if (r.tick % 12 === 0) wobble = (rnd() + rnd() + rnd() - 1.5) * shake * 2;
    // What it sees now is what it acts on 0.35 s later.
    past.push(r.foes.filter(f => f.mode !== 'dead' && Math.hypot(f.x - me.x, f.z - me.z) < 30 && clear(level, r.doors, from, chest(f))).map(f => ({ id: f.id, kind: f.kind, x: f.x, z: f.z, mode: f.mode })));
    const seen = past.length > LATE ? past.shift() : [], alive = seen.filter(f => r.foes[f.id].mode !== 'dead' || rnd() < 0.5).map(f => ({ ...f, d: Math.hypot(f.x - me.x, f.z - me.z), way: Math.atan2(f.z - me.z, f.x - me.x) }));
    const danger = f => f.d - (f.kind === 'shearman' ? 6 : 0) + Math.abs(turnTo(me.yaw, f.way)) * 2, foe = alive.sort((a, b) => danger(a) - danger(b))[0];
    let face = null, move = null;
    if (near(goalMap, at(me.x, me.z))) { const c = downhill(level, goalMap, at(me.x, me.z)), x = (c % level.w + 0.5) * 2, z = (Math.floor(c / level.w) + 0.5) * 2; move = Math.atan2(z - me.z, x - me.x); if (Math.hypot(x - me.x, z - me.z) < 0.2) move = me.yaw; }
    if (foe) {
      face = foe.way + wobble * Math.min(1.6, 5 / foe.d + 0.6); const off = Math.abs(turnTo(me.yaw, foe.way + wobble));
      const best = foe.d < 2.2 && !me.ammo.tacks && !me.ammo.rags ? 0 : me.arms.includes(2) && me.ammo.rags && foe.d < 8 ? 2 : me.ammo.tacks ? 1 : me.ammo.rags ? 2 : 0;
      if (me.arm !== best && me.arms.includes(best) && r.tick % 10 === 0) input.next = true;
      input.fire = off < Math.max(0.06, KINDS[foe.kind].r / foe.d) + shake && (best !== 0 || foe.d < 2.8);
      // Sidestep while fighting, back off from what comes close, and go on when it is far.
      if (rnd() < DT * 1.1) side = -side;
      const near = foe.kind === 'shearman' ? 7 : 4;
      move = best === 0 ? foe.way : foe.d < near ? foe.way + Math.PI - side * 0.8 : foe.way + side * (foe.d > 12 ? 1 : 1.5);
    } else if (move !== null) face = move;
    // Shots coming near are stepped away from.
    for (const s of r.shots) if (s.age > 0.35) { const dx = me.x - s.x, dz = me.z - s.z, v = Math.hypot(s.vx, s.vz), t = (dx * s.vx + dz * s.vz) / v / v; if (t > 0 && t < 0.7) { const miss = (dx * s.vz - dz * s.vx) / v; if (Math.abs(miss) < 0.8) { const w = Math.atan2(s.vz, s.vx); move = w + (miss > 0 ? -Math.PI / 2 : Math.PI / 2); } } }
    if (last && Math.hypot(me.x - last.x, me.z - last.z) < 0.02 && move !== null) stuck++; else stuck = Math.max(0, stuck - 2);
    last = { x: me.x, z: me.z };
    if (stuck > 25) { away = 25; stuck = 0; side = -side; }
    if (away > 0) { away--; move = (move ?? me.yaw) + side * 1.7; }
    if (face !== null) { const d = turnTo(me.yaw, face); if (Math.abs(d) > 2.7 && foe && r.tick % 30 === 0) input.back = true; else if (Math.abs(d) > 0.05) input.turn = Math.sign(d); }
    if (move !== null) { const d = turnTo(me.yaw, move), c = Math.cos(d), s = Math.sin(d); input.ahead = c > 0.38 ? 1 : c < -0.38 ? -1 : 0; input.side = s > 0.38 ? 1 : s < -0.38 ? -1 : 0; if (!foe && Math.abs(d) > 0.9) input.ahead = input.side = 0; }
    if (r.tick % 15 === 0) input.use = true;
    return input;
  };
}
// Plays one round to its end, at most limit seconds.
export function playOut(level, skill, seed, { limit = 900, ...opts } = {}) {
  const r = begin(level, { skill, help: 2 }, seed), next = bot(r, { ...opts, seed }), hits = {};
  let least = 100, dry = 0;
  while (!r.over && r.t < limit) { for (const e of step(r, next())) if (e.type === 'hurt') hits[e.by] = (hits[e.by] ?? 0) + e.damage; least = Math.min(least, r.me.hp); if (!r.me.ammo.tacks && !r.me.ammo.rags) dry++; }
  return { r, won: r.over === 'won', over: r.over, t: r.t, hits, least, dry: dry * DT, by: r.by, kills: r.tally.kills, left: { ...r.me.ammo } };
}

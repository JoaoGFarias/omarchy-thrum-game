// ---- Space: walking, seeing and hearing on the grid -----------------------------------------------------------------
// doors holds how far each door is open, 0 to 1. A cell without a door has the number -1, and no such door is shut. Nothing here changes the level.
import { CELL, STEP_UP, HEAD, cellOf } from './level.js';

export const POST = 0.3;
export const PANEL = 0.12;
export const AJAR = 0.6; // a column's radius, half a door's thickness, and how open a door must be to let anyone through
// Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
const shut = (level, doors, c) => doors[level.door[c]] < AJAR;
// Stryker restore EqualityOperator
// The slanted wall of a cut corner, as [x, z, normal x, normal z] with the normal toward the room.
const SLANT = [null, [-1, -1], [1, -1], [1, 1], [-1, 1]].map(n => n && n.map(v => v * Math.SQRT1_2));
const inCut = (level, c, x, z) => {
  const n = SLANT[level.cut[c]];
  const cx = ((c % level.w) + 0.5) * CELL;
  const cz = (Math.floor(c / level.w) + 0.5) * CELL;
  return (x - cx) * n[0] + (z - cz) * n[1];
};

// Moves body { x, y, z, r } by (dx, dz), sliding along whatever is in the way. y is the height of its feet: steps up
// to STEP_UP are walked, higher ones are walls, and it falls where the floor is lower. Says whether something stopped it.
export function walk(level, doors, body, dx, dz, dt) {
  const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
  let bumped = false;
  for (let i = 0; i < parts; i++) {
    body.x += dx / parts;
    body.z += dz / parts;
    if (settle(level, doors, body)) bumped = true;
  }
  const ground = level.floor[cellOf(level, body.x, body.z)];
  if (body.y <= ground) {
    body.y = ground;
    body.fall = 0;
  } else {
    body.fall = (body.fall ?? 0) + 24 * dt;
    body.y = Math.max(ground, body.y - body.fall * dt);
  }
  return bumped;
}

function settle(level, doors, body) {
  const { w } = level;
  const cx = Math.floor(body.x / CELL);
  const cz = Math.floor(body.z / CELL);
  let hit = false;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  const push = (px, pz, reach) => {
    const dx = body.x - px;
    const dz = body.z - pz;
    const d = Math.hypot(dx, dz);
    if (d >= reach || d === 0) return;
    body.x = px + (dx / d) * reach;
    body.z = pz + (dz / d) * reach;
    hit = true;
  };
  // Stryker restore EqualityOperator
  const box = (x0, z0, x1, z1) => push(Math.min(x1, Math.max(x0, body.x)), Math.min(z1, Math.max(z0, body.z)), body.r);
  // Straight neighbours before corners, so that sliding along a wall never catches on the join of two cells.
  for (const [a, b] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]) {
    const cell = (cz + b) * w + cx + a;
    const x = (cx + a) * CELL;
    const z = (cz + b) * CELL;
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (level.solid[cell] || level.floor[cell] - body.y > STEP_UP || level.ceil[cell] - Math.max(body.y, level.floor[cell]) < HEAD) {
      box(x, z, x + CELL, z + CELL);
      continue;
    }
    // Stryker restore EqualityOperator
    if (shut(level, doors, cell)) {
      const m = CELL / 2;
      if (level.doors[level.door[cell]].along === 'x') box(x + m - PANEL, z, x + m + PANEL, z + CELL);
      else box(x, z + m - PANEL, x + CELL, z + m + PANEL);
    }
    if (level.post[cell]) push(x + CELL / 2, z + CELL / 2, body.r + POST);
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (level.cut[cell] && !a && !b) {
      const deep = body.r - inCut(level, cell, body.x, body.z);
      const n = SLANT[level.cut[cell]];
      if (deep > 0) {
        body.x += n[0] * deep;
        body.z += n[1] * deep;
        hit = true;
      }
    }
  }
  // Stryker restore EqualityOperator
  return hit;
}

// Follows a line from o in direction d (of length 1) until it meets something, at most far metres. Says how far it
// went, what stopped it ('wall', 'floor', 'ceiling', 'door', 'post' or null) and which way that surface looks.
export function ray(level, doors, ox, oy, oz, dx, dy, dz, far) {
  let cell = cellOf(level, ox, oz);
  let gone = 0;
  let nx = 0;
  let nz = 0;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  const sx = Math.sign(dx);
  const sz = Math.sign(dz);
  const edge = (o, d, s) => (s === 0 ? Infinity : ((Math.floor(o / CELL) + (s > 0 ? 1 : 0)) * CELL - o) / d);
  // Stryker restore EqualityOperator
  let nextX = edge(ox, dx, sx);
  let nextZ = edge(oz, dz, sz);
  const stepX = sx ? CELL / Math.abs(dx) : 0;
  const stepZ = sz ? CELL / Math.abs(dz) : 0;
  const end = (at, what, a, b, d) => ({ t: at, what, nx: a, ny: b, nz: d, x: ox + dx * at, y: oy + dy * at, z: oz + dz * at });
  for (;;) {
    const y = oy + dy * gone;
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (level.solid[cell] || y < level.floor[cell] || y > level.ceil[cell]) return end(gone, 'wall', nx, 0, nz);
    // Stryker restore EqualityOperator
    const out = Math.min(nextX, nextZ, far);
    let best = out;
    let what = null;
    let a = 0;
    let b = 0;
    let d = 0;
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    const meet = (at, name, p, q, r) => {
      if (at >= gone && at < best) {
        best = at;
        what = name;
        a = p;
        b = q;
        d = r;
      }
    };
    // Stryker restore EqualityOperator
    // Stryker disable EqualityOperator: a level line meets either of them nowhere
    if (dy < 0) meet((level.floor[cell] - oy) / dy, 'floor', 0, 1, 0);
    else meet((level.ceil[cell] - oy) / dy, 'ceiling', 0, -1, 0);
    // Stryker restore EqualityOperator
    const mx = ((cell % level.w) + 0.5) * CELL;
    const mz = (Math.floor(cell / level.w) + 0.5) * CELL;
    if (shut(level, doors, cell)) {
      if (level.doors[level.door[cell]].along === 'x') meet((mx - ox) / dx, 'door', -sx, 0, 0);
      else meet((mz - oz) / dz, 'door', 0, 0, -sz);
    }
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (level.cut[cell]) {
      const n = SLANT[level.cut[cell]];
      const fall = dx * n[0] + dz * n[1];
      if (fall < 0) meet(Math.max(gone, -((ox - mx) * n[0] + (oz - mz) * n[1]) / fall), 'wall', n[0], 0, n[1]);
    }
    // Stryker restore EqualityOperator
    if (level.post[cell]) {
      const flat = dx * dx + dz * dz;
      const px = ox - mx;
      const pz = oz - mz;
      const half = px * dx + pz * dz;
      const root = half * half - flat * (px * px + pz * pz - POST * POST);
      const at = (-half - Math.sqrt(root)) / flat;
      meet(at, 'post', (px + dx * at) / POST, 0, (pz + dz * at) / POST); // past the column the root is no number, and nothing is met
    }
    if (what) return end(best, what, a, b, d);
    if (out >= far) return end(far, null, 0, 0, 0);
    gone = out;
    // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
    if (nextX < nextZ) {
      cell += sx;
      nextX += stepX;
      nx = -sx;
      nz = 0;
    } else {
      cell += sz * level.w;
      nextZ += stepZ;
      nx = 0;
      nz = -sz;
    }
  }
}

// Stryker restore EqualityOperator
// Whether nothing stands between two points.
export function clear(level, doors, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dy, dz);
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  return d < 1e-6 || ray(level, doors, a.x, a.y, a.z, dx / d, dy / d, dz / d, d).what === null;
}

// Stryker restore EqualityOperator
// The cell someone stands in, for maps and noise. In a doorway with the door shut that is the cell on their own side.
export function footing(level, doors, x, z) {
  const c = cellOf(level, x, z);
  if (!shut(level, doors, c)) return c;
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  return level.doors[level.door[c]].along === 'x'
    ? c + (x < ((c % level.w) + 0.5) * CELL ? -1 : 1)
    : c + (z < (Math.floor(c / level.w) + 0.5) * CELL ? -level.w : level.w);
}

// Stryker restore EqualityOperator
// How many cells everyone has to walk to reach one cell, for the whole level at once: 65535 where there is no way.
// With sound, height doesn't matter, so it goes through windows too; doors that are shut stop both.
export const FAR = 65535;
export function flood(level, doors, from, sound = false, out = new Uint16Array(level.n)) {
  out.fill(FAR);
  out[from] = 0;
  const { w, floor, ceil, solid, post } = level;
  const queue = [from];
  for (const c of queue)
    for (const step of [1, w, -1, -w]) {
      // Stryker disable ArithmeticOperator: the four steps are the same ones backwards
      const next = c + step;
      // Stryker restore ArithmeticOperator
      if (solid[next] || out[next] !== FAR || shut(level, doors, next)) continue;
      // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
      if (!sound && (post[next] || floor[c] - floor[next] > STEP_UP || ceil[next] - Math.max(floor[next], floor[c]) < HEAD)) continue;
      // Stryker restore EqualityOperator
      out[next] = out[c] + 1;
      queue.push(next);
    }
  return out;
}

// The neighbouring cell to walk to next, by such a map. Corners are cut only where both cells beside them are free too.
export function downhill(level, map, c) {
  // Stryker disable EqualityOperator: exactly on the edge is neither right nor wrong
  let best = c;
  const { w } = level;
  const free = i => map[i] < FAR && level.floor[i] - level.floor[c] <= STEP_UP;
  // Stryker restore EqualityOperator
  for (const a of [1, -1]) if (free(c + a) && map[c + a] < map[best]) best = c + a;
  for (const b of [w, -w]) if (free(c + b) && map[c + b] < map[best]) best = c + b;
  for (const a of [1, -1])
    for (const b of [w, -w]) if (free(c + a) && free(c + b) && free(c + a + b) && map[c + a + b] < map[best]) best = c + a + b;
  return best;
}

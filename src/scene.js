// ---- The scene: a level built out of its grid, with its light worked out beforehand ------------------------------
let SKINS = null;
const CLOTHS = {};
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glowing = (hex, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), fog: true });
const DYED = Object.fromEntries(
  Object.entries(DIP).map(([k, v]) => [k, new THREE.Color(DARK ? tone(v, PALETTE.background, 0.12) : tone(v, '#ffffff', 0.12))]),
);
const PLAIN = new THREE.Color(1, 1, 1);
const LAMPLIGHT = Object.fromEntries(
  Object.entries(DIP).map(([k, v]) => [
    k,
    new THREE.Color(DARK && ['yellow', 'orange'].includes(k) ? tone(v, '#ffdfae', 0.62) : tone(v, '#ffffff', DARK ? 0.42 : 0.6)),
  ]),
);
const SKYLIGHT = new THREE.Color(DARK ? tone(PALETTE.foreground, PALETTE.blue, 0.45) : '#ffffff');
const INDOORS = new THREE.Color(DARK ? tone(PALETTE.foreground, PALETTE.accent, 0.15) : '#ffffff');
const AMBIENT = DARK ? 0.85 : 1.05;
const LAMP = DARK ? 4.6 : 0.8;
const REACH_ = 17;

// The light at a point: { color, way }, from the area's own light and every lamp that can be seen from there.
function lightAt(level, doors, x, y, z, up, out = { color: new THREE.Color(), way: V3() }) {
  const c = cellOf(level, x, z);
  const area = level.areas[level.letter[c]] ?? { light: 0.4 };
  const base = (area.light ?? 0.4) * AMBIENT;
  const tint = area.sky ? SKYLIGHT : INDOORS;
  out.color.copy(tint).multiplyScalar(base);
  out.way.set(area.sky ? 0.35 : 0, 0.55, area.sky ? 0.25 : 0).multiplyScalar(base * 0.8);
  let sum = base;
  for (const lamp of level.lamps) {
    const dx = lamp.x - x;
    const dy = lamp.y - y;
    const dz = lamp.z - z;
    const d = Math.hypot(dx, dy, dz);
    if (d > REACH_ || d < 0.01) continue;
    const front = up ? (dx * up.x + dy * up.y + dz * up.z) / d : 0.7;
    if (front < -0.25) continue;
    if (!clear(level, doors, { x: lamp.x, y: lamp.y, z: lamp.z }, { x, y, z })) continue;
    const k = ((LAMP * lamp.power) / (1 + (d / 3.2) ** 2)) * (1 - d / REACH_) * (0.35 + 0.65 * Math.max(0, front));
    const hue = LAMPLIGHT[lamp.color];
    out.color.r += hue.r * k;
    out.color.g += hue.g * k;
    out.color.b += hue.b * k;
    out.way.x += (dx / d) * k;
    out.way.y += (dy / d) * k;
    out.way.z += (dz / d) * k;
    sum += k;
  }
  out.way.divideScalar(sum * 1.05);
  return out;
}

// Collects triangles for one surface.
class Bolt {
  constructor() {
    this.at = [];
    this.up = [];
    this.uv = [];
    this.dye = [];
    this.mark = [];
    this.lit = [];
    this.way = [];
    this.index = [];
    this.n = 0;
  }
  point(p, n, u, v, dye, mark, light, shade) {
    this.at.push(p.x, p.y, p.z);
    this.up.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.dye.push(dye.r, dye.g, dye.b);
    this.mark.push(mark);
    this.lit.push(light.color.r * shade, light.color.g * shade, light.color.b * shade);
    this.way.push(light.way.x, light.way.y, light.way.z);
    return this.n++;
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    const put = (name, list, size) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    put('position', this.at, 3);
    put('normal', this.up, 3);
    put('uv', this.uv, 2);
    put('aDye', this.dye, 3);
    put('aMark', this.mark, 1);
    put('aLit', this.lit, 3);
    put('aWay', this.way, 3);
    g.setIndex(this.index);
    return new THREE.Mesh(g, material);
  }
}

let mill = null; // what is built for the level now showing: { level, root, doors, goods, moving, ... }

function weave(level) {
  if (mill) {
    scene.remove(mill.root);
    mill.root.traverse(o => {
      if (o.isMesh || o.isPoints) o.geometry.dispose();
    });
  }
  const shutDoors = level.doors.map(() => 0);
  const bolts = {};
  const bolt = name => (bolts[name] ??= new Bolt());
  const root = new THREE.Group();
  const { w } = level;
  const light = { color: new THREE.Color(), way: V3() };
  const p = V3();
  const q = V3();
  mill = { level, root, doors: [], goods: [], pools: [], moving: [], shafts: [], halos: [], gates: [], fires: [] };
  const flame = glowing(DIP.orange, DARK ? 1.8 : 1);
  mill.flame = { material: flame, full: flame.color.clone() };
  scene.add(root);
  const solidAt = (x, y, z) => {
    const c = cellOf(level, x, z);
    return level.solid[c] || y < level.floor[c] - 0.01 || y > level.ceil[c] + 0.01;
  };

  // A flat piece from corner o along a and b (their lengths in metres), split small enough for the light to fall well.
  function sheet(name, corner, a, b, normal, { dye = PLAIN, mark = 0, step = 0.5, uv = null } = {}) {
    const la = a.length();
    const lb = b.length();
    if (la < 1e-3 || lb < 1e-3) return;
    const stepsA = Math.max(1, Math.round(la / step));
    const stepsB = Math.max(1, Math.round(lb / step));
    const to = bolt(name);
    const first = to.n;
    const wayA = a.clone().divideScalar(la);
    const wayB = b.clone().divideScalar(lb);
    for (let j = 0; j <= stepsB; j++)
      for (let i = 0; i <= stepsA; i++) {
        p.copy(corner)
          .addScaledVector(a, i / stepsA)
          .addScaledVector(b, j / stepsB);
        // The light is taken a little off the surface and toward its middle, so that it never sits inside a wall.
        q.copy(p)
          .addScaledVector(normal, 0.07)
          .addScaledVector(wayA, (0.5 - i / stepsA) * 0.12)
          .addScaledVector(wayB, (0.5 - j / stepsB) * 0.12);
        let hidden = 0;
        for (const s of [-0.42, 0.42])
          for (const t of [-0.42, 0.42])
            if (
              solidAt(
                p.x + normal.x * 0.34 + wayA.x * s + wayB.x * t,
                p.y + normal.y * 0.34 + wayA.y * s + wayB.y * t,
                p.z + normal.z * 0.34 + wayA.z * s + wayB.z * t,
              )
            )
              hidden++;
        lightAt(level, shutDoors, q.x, q.y, q.z, normal, light);
        const [u, v] = uv
          ? uv(p)
          : Math.abs(normal.y) > 0.5
            ? [p.x / 4, p.z / 4]
            : [((Math.abs(normal.x) > Math.abs(normal.z) ? p.z : p.x) / 4) * (Math.abs(normal.x * normal.z) > 0.1 ? 1.414 : 1), p.y / 4];
        to.point(p, normal, u, v, dye, mark, light, 1 - hidden * 0.14);
      }
    const flip = q.crossVectors(wayA, wayB).dot(normal) < 0;
    for (let j = 0; j < stepsB; j++)
      for (let i = 0; i < stepsA; i++) {
        const k = first + j * (stepsA + 1) + i;
        const m = k + stepsA + 1;
        if (flip) to.index.push(k, m, k + 1, k + 1, m, m + 1);
        else to.index.push(k, k + 1, m, k + 1, m + 1, m);
      }
  }
  // Any three.js shape, put where matrix says and lit where it stands.
  function shape(name, geometry, matrix, { dye = PLAIN, mark = 0, uv = 0.5, shade = 1 } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const to = bolt(name);
    const normals = new THREE.Matrix3().getNormalMatrix(matrix);
    const n = V3();
    const c = V3().setFromMatrixPosition(matrix);
    const first = to.n;
    for (let i = 0; i < g.attributes.position.count; i++) {
      p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(matrix);
      n.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(normals).normalize();
      q.copy(p).addScaledVector(n, 0.08);
      if (solidAt(q.x, q.y, q.z)) q.lerp(c, 0.4);
      lightAt(level, shutDoors, q.x, q.y, q.z, n, light);
      to.point(p, n, (Math.abs(n.x) > 0.6 ? p.z : p.x) * uv, (Math.abs(n.y) > 0.6 ? p.z : p.y) * uv, dye, mark, light, shade);
      to.index.push(first + i);
    }
  }
  const at = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) =>
    new THREE.Matrix4().compose(
      V3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
      typeof s === 'number' ? V3(s, s, s) : V3(...s),
    );
  const box = (name, x, y, z, sx, sy, sz, opts = {}) =>
    shape(
      name,
      new THREE.BoxGeometry(
        sx,
        sy,
        sz,
        Math.max(1, Math.round(sx / 1.2)),
        Math.max(1, Math.round(sy / 1.2)),
        Math.max(1, Math.round(sz / 1.2)),
      ),
      at(x, y, z, opts.turn ?? 0, opts.tip ?? 0, opts.roll ?? 0),
      opts,
    );
  const rod = (name, x, y, z, r, len, opts = {}) =>
    shape(
      name,
      new THREE.CylinderGeometry(opts.top ?? r, r, len, opts.sides ?? 10, Math.max(1, Math.round(len / 1.5))),
      at(x, y, z, opts.turn ?? 0, opts.tip ?? 0, opts.roll ?? 0),
      opts,
    );
  const extra = o => {
    root.add(o);
    return o;
  };

  const SIDE = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const area = c => level.areas[level.letter[c]];
  const wallOf = c => {
    let a = area(c);
    if (!a.wall)
      for (const d of [1, -1, w, -w])
        if (area(c + d)?.wall && !area(c + d).door) {
          a = { ...area(c + d), light: a.light ?? area(c + d).light };
          break;
        }
    return a;
  };
  for (let cell = 0; cell < level.n; cell++) {
    if (level.solid[cell]) continue;
    const x = (cell % w) * 2;
    const z = Math.floor(cell / w) * 2;
    const room = area(cell);
    const look_ = wallOf(cell);
    const floor = level.floor[cell];
    const ceil = level.ceil[cell];
    const dye = DYED[look_.dye] ?? PLAIN;
    const wall = look_.wall ?? 'brick';
    sheet(look_.ground ?? 'flags', V3(x, room.machine ? ground(cell) : floor, z), V3(2, 0, 0), V3(0, 0, 2), V3(0, 1, 0));
    if (!room.sky && !(room.machine && area(cell + 1)?.sky)) {
      const over = room.machine ? Math.max(ceil, 0) : ceil;
      if (!level.areas[level.letter[cell]].sky && !(room.machine && [1, -1, w, -w, 2, -2].some(d => area(cell + d)?.sky)))
        sheet(wall === 'brick' || wall === 'plank' ? 'plank' : 'plaster', V3(x, over, z), V3(2, 0, 0), V3(0, 0, 2), V3(0, -1, 0));
    }
    if (level.cut[cell]) {
      const k = level.cut[cell] - 1;
      const n = V3(
        ...[
          [-1, 0, -1],
          [1, 0, -1],
          [1, 0, 1],
          [-1, 0, 1],
        ][k],
      ).normalize();
      const s = V3(-n.z, 0, n.x);
      const o = V3(x + 1, 0, z + 1).addScaledVector(s, -Math.SQRT2);
      panel(o, s.clone().multiplyScalar(2 * Math.SQRT2), n, floor, ceil, wall, dye, floor, ceil, room.sky);
    }
    SIDE.forEach(([dx, dz], side) => {
      const next = cell + dx + dz * w;
      const normal = V3(-dx, 0, -dz);
      const corner = V3(x + (dx > 0 ? 2 : 0), 0, z + (dz > 0 ? 2 : 0));
      const along = dx ? V3(0, 0, 2) : V3(2, 0, 0);
      if (level.cut[cell] && (level.cut[cell] - 1 === side || level.cut[cell] - 1 === (side + 3) % 4)) return;
      if (level.solid[next]) {
        panel(corner, along, normal, floor, ceil, wall, dye, floor, ceil, room.sky);
        return;
      }
      if (level.floor[next] > floor + 0.01 && !area(next).machine) {
        const rise = level.floor[next] - floor;
        if (rise <= 0.6) {
          sheet(look_.ground ?? 'flags', V3(corner.x, floor, corner.z), along, V3(0, rise, 0), normal);
          box(
            'metal',
            corner.x + along.x / 2 - dx * 0.02,
            level.floor[next] - 0.03,
            corner.z + along.z / 2 - dz * 0.02,
            dx ? 0.06 : 2,
            0.06,
            dx ? 2 : 0.06,
            { dye: DYED.yellow, mark: 0.7 },
          );
        } else panel(corner, along, normal, floor, Math.min(level.floor[next], ceil), wall, dye, floor, ceil, true);
      }
      if (level.ceil[next] < ceil - 0.01 && !area(next).machine)
        panel(corner, along, normal, Math.max(level.ceil[next], floor), ceil, wall, dye, floor, ceil, room.sky);
    });
    // The way out is edged with light, on the floor and overhead.
    if (level.exit[cell])
      SIDE.forEach(([dx, dz]) => {
        const next = cell + dx + dz * w;
        if (level.solid[next] || level.exit[next]) return;
        for (const [y, high] of [
          [floor + 0.03, 0.06],
          [ceil - 0.12, 0.24],
        ]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(dx ? 0.12 : 2, high, dx ? 2 : 0.12), glowing(DIP.green, DARK ? 1.7 : 1));
          bar.position.set(x + 1 + dx, y, z + 1 + dz);
          extra(bar);
        }
        gate(x + 1 + dx * 1.2, z + 1 + dz * 1.2, floor, ceil - floor, dx, dz);
      });
    if (level.post[cell]) post(x + 1, z + 1, floor, Math.min(ceil, floor + 8));
    if (room.window) bars(x + 1, z + 1, floor, ceil, area(cell + 1) && !area(cell + 1).window ? 'x' : 'z');
  }
  // A stretch of wall from height y0 to y1: painted low down, plain above, with a rail between, a skirting and a cornice.
  function panel(corner, along, normal, y0, y1, wall, dye, floor, ceil, bare) {
    const rail = floor + 1.15;
    const paint = dye !== PLAIN && wall !== 'brick' ? 0.88 : dye !== PLAIN ? 0.5 : 0;
    const mid = corner.clone().addScaledVector(along, 0.5);
    const len = along.length();
    const turn = Math.atan2(-along.z, along.x);
    const piece = (a, b, mark) => {
      if (b > a + 0.01) sheet(wall, V3(corner.x, a, corner.z), along, V3(0, b - a, 0), normal, { dye, mark });
    };
    if (bare) {
      piece(y0, y1, 0);
      if (y0 <= floor + 0.01) strip('flags', 0.24, floor + 0.12, 0.07);
      return;
    }
    piece(y0, Math.min(y1, rail), paint);
    piece(Math.max(y0, rail), y1, 0);
    if (y0 < rail && y1 > rail) strip(wall === 'tile' ? 'tile' : 'plank', 0.1, rail, 0.05, wall === 'tile' ? 0.75 : 0);
    if (y0 <= floor + 0.01) strip('plank', 0.2, floor + 0.1, 0.05);
    if (y1 >= ceil - 0.01 && y1 - y0 > 0.3) strip('plank', 0.18, ceil - 0.09, 0.09);
    function strip(name, high, y, deep, mark = 0) {
      box(name, mid.x + (normal.x * deep) / 2, y, mid.z + (normal.z * deep) / 2, len, high, deep, {
        turn,
        dye,
        mark,
        uv: 0.25,
        shade: 0.9,
      });
    }
  }
  // A cast-iron column with foot, ring and brackets.
  function post(x, z, y0, y1) {
    const high = y1 - y0;
    const geometry = new THREE.LatheGeometry(
      [
        [0.3, 0],
        [0.3, 0.12],
        [0.2, 0.2],
        [0.17, 0.3],
        [0.15, high * 0.5],
        [0.14, high - 0.7],
        [0.2, high - 0.62],
        [0.2, high - 0.52],
        [0.14, high - 0.46],
        [0.16, high - 0.2],
        [0.34, high - 0.05],
        [0.34, high],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      14,
    );
    shape('metal', geometry, at(x, y0, z), { dye: new THREE.Color(HUES.iron), mark: 1, uv: 1 });
    for (let i = 0; i < 4; i++) {
      const t = (i * Math.PI) / 2;
      box('metal', x + Math.cos(t) * 0.36, y1 - 0.32, z + Math.sin(t) * 0.36, 0.06, 0.72, 0.06, {
        turn: -t,
        roll: -0.9,
        dye: new THREE.Color(HUES.iron),
        mark: 1,
      });
    }
  }
  function bars(x, z, y0, y1, way) {
    const iron = { dye: new THREE.Color(HUES.iron), mark: 1, sides: 6 };
    for (let i = -2; i <= 2; i++)
      rod('metal', x + (way === 'z' ? i * 0.4 : 0), (y0 + y1) / 2, z + (way === 'x' ? i * 0.4 : 0), 0.028, y1 - y0, iron);
    for (const y of [0.33, 0.66]) box('metal', x, mix_(y0, y1, y), z, way === 'x' ? 0.05 : 2, 0.05, way === 'x' ? 2 : 0.05, iron);
    box('flags', x, y0 + 0.03, z, way === 'x' ? 2.3 : 2, 0.1, way === 'x' ? 2 : 2.3);
  }

  // Beams, machines and lamps.
  level.zones.forEach(zone => {
    const room = level.areas[zone.letter];
    const xs = zone.cells.map(c => c % w);
    const zs = zone.cells.map(c => Math.floor(c / w));
    const x0 = Math.min(...xs) * 2;
    const x1 = Math.max(...xs) * 2 + 2;
    const z0 = Math.min(...zs) * 2;
    const z1 = Math.max(...zs) * 2 + 2;
    if (room.beams) {
      const wide = x1 - x0 < z1 - z0; // across the shorter way
      for (let t = (wide ? z0 : x0) + 2; t < (wide ? z1 : x1); t += 4) {
        box(
          'plank',
          wide ? (x0 + x1) / 2 : t,
          room.ceiling - 0.2,
          wide ? t : (z0 + z1) / 2,
          wide ? x1 - x0 : 0.28,
          0.4,
          wide ? 0.28 : z1 - z0,
          { uv: 0.3, shade: 0.8 },
        );
      }
      box(
        'plank',
        wide ? (x0 + x1) / 2 : (x0 + x1) / 2,
        room.ceiling - 0.34,
        (z0 + z1) / 2,
        wide ? 0.34 : x1 - x0,
        0.3,
        wide ? z1 - z0 : 0.34,
        { uv: 0.3, shade: 0.75 },
      );
    }
    if (room.machine === 'loom') loom(x0, z0, x1, z1, room.floor);
    if (room.machine === 'bales') bales(x0, z0, x1, z1, zone.cells[0]);
    if (room.machine === 'furnace') furnace(x0, z0, x1, z1, ground(zone.cells[0]), room.floor);
    if (room.harm) {
      const hue = DIP[room.dye] ?? DIP.red;
      const skin = new THREE.MeshBasicMaterial({
        color: new THREE.Color(hue).multiplyScalar(DARK ? 0.75 : 1),
        transparent: true,
        opacity: 0.86,
        fog: true,
      });
      const pool = new THREE.Group();
      for (const c of zone.cells) {
        const g = new THREE.PlaneGeometry(2, 2);
        g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, skin);
        m.position.set((c % w) * 2 + 1, room.floor + 0.14, Math.floor(c / w) * 2 + 1);
        pool.add(m);
      }
      extra(pool);
      mill.pools.push({ letter: zone.letter, pool, cells: zone.cells, y: room.floor, hue });
    }
    if (room.sky) yard(zone, x0, z0, x1, z1, room);
  });
  function ground(c) {
    for (const d of [1, -1, w, -w, 2, -2]) if (area(c + d) && !area(c + d).machine && !level.solid[c + d]) return level.floor[c + d];
    return level.floor[c];
  }
  function loom(x0, z0, x1, z1, top) {
    const c = cellOf(level, x0 + 1, z0 + 1);
    const y0 = ground(c - 1);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const wide = x1 - x0 - 0.5;
    const deep = z1 - z0 - 0.7;
    const iron = { dye: new THREE.Color(HUES.iron), mark: 1 };
    const hue = ['red', 'cyan', 'yellow', 'green'][Math.floor(x0 / 4 + z0 / 8) % 4];
    const cloth = { dye: DYED[hue], mark: 1, uv: 0.8 };
    for (const s of [-1, 1]) {
      const x = mx + (s * wide) / 2;
      box('metal', x, y0 + 0.55, mz, 0.16, 0.2, deep, iron);
      box('metal', x, y0 + 1.15, mz, 0.14, 0.16, deep, iron);
      for (const t of [-1, -0.33, 0.33, 1]) box('metal', x, y0 + 0.62, mz + t * (deep / 2 - 0.1), 0.18, 1.24, 0.18, iron);
      box('metal', x, y0 + 1.75, mz - 0.3, 0.12, 1.2, 0.14, iron);
      shape('metal', new THREE.CylinderGeometry(0.42, 0.42, 0.09, 20), at(x + s * 0.16, y0 + 0.75, mz + 0.5, 0, 0, Math.PI / 2), {
        dye: DYED.orange,
        mark: 0.8,
      });
    }
    box('metal', mx, y0 + 2.32, mz - 0.3, wide + 0.12, 0.12, 0.16, iron);
    rod('cloth', mx, y0 + 0.62, z1 - 0.62, 0.36, wide - 0.2, { ...cloth, roll: Math.PI / 2, sides: 18 });
    rod('cloth', mx, y0 + 0.75, z0 + 0.6, 0.42, wide - 0.2, { dye: new THREE.Color(LINEN), mark: 1, roll: Math.PI / 2, sides: 18 });
    // The woven cloth in front of the frames, and behind them the warp: a sheet of single threads.
    box('cloth', mx, y0 + 1.22, mz + 0.95, wide - 0.35, 0.03, deep / 2 - 0.35, cloth);
    for (let i = 0; i < 22; i++)
      box('cloth', mx - wide / 2 + 0.25 + (i * (wide - 0.5)) / 21, y0 + 1.22, mz - 1.0, 0.022, 0.022, deep / 2 - 0.3, {
        dye: new THREE.Color(LINEN),
        mark: 1,
      });
    // Two heddle frames that go up and down in turn, and the beater that swings: these move, so they are meshes of their own.
    const lamp = lightAt(level, shutDoors, mx, y0 + 1.9, mz + 0.4, null);
    const own = { iLit: lamp.color.clone(), iWay: lamp.way.clone() };
    const frames = [0, 1].map(k => {
      const g = [];
      for (let i = 0; i < 24; i++) g.push([mx - wide / 2 + 0.3 + (i * (wide - 0.6)) / 23, 0, 0.012, 0.62, 0.012]);
      const m = parts_(
        [
          ...g.map(([x, y, sx, sy, sz]) => [x - mx, y, 0, sx, sy, sz]),
          [0, 0.33, 0, wide - 0.45, 0.07, 0.05],
          [0, -0.33, 0, wide - 0.45, 0.07, 0.05],
        ],
        new THREE.Color(LINEN),
        own,
      );
      m.position.set(mx, y0 + 1.4, mz - 0.42 + k * 0.16);
      return extra(m);
    });
    const beater = parts_(
      [
        [0, 0, 0, wide - 0.4, 0.16, 0.12],
        [-wide / 2 + 0.35, -0.5, 0, 0.09, 1, 0.09],
        [wide / 2 - 0.35, -0.5, 0, 0.09, 1, 0.09],
      ],
      DYED.orange,
      own,
    );
    beater.position.set(mx, y0 + 1.35, mz + 0.2);
    extra(beater);
    mill.moving.push({ frames, beater, y: y0 + 1.4, z: mz + 0.2, x: mx, at: mill.moving.length * 0.37 });
  }
  // Boxes in one mesh, lit as a whole.
  function parts_(list, dye, own) {
    const geometry = new THREE.BufferGeometry();
    const places = [];
    const normals = [];
    const uvs = [];
    const dyes = [];
    const marks = [];
    for (const [x, y, z, sx, sy, sz] of list) {
      const b = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed();
      for (let i = 0; i < b.attributes.position.count; i++) {
        places.push(b.attributes.position.getX(i) + x, b.attributes.position.getY(i) + y, b.attributes.position.getZ(i) + z);
        normals.push(b.attributes.normal.getX(i), b.attributes.normal.getY(i), b.attributes.normal.getZ(i));
        uvs.push(places.at(-3) * 2, places.at(-2) * 2 + places.at(-1));
        dyes.push(dye.r, dye.g, dye.b);
        marks.push(0);
      }
    }
    for (const [name, data, size] of [
      ['position', places, 3],
      ['normal', normals, 3],
      ['uv', uvs, 2],
      ['aDye', dyes, 3],
      ['aMark', marks, 1],
    ])
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    const m = woven(SKINS.metal, 'prop');
    m.uniforms.uLit = { value: own.iLit };
    m.uniforms.uWay = { value: own.iWay };
    return new THREE.Mesh(geometry, m);
  }
  // A boiler: riveted iron with a fire behind its bars, on the sides that can be seen.
  function furnace(x0, z0, x1, z1, y0, y1) {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const sx = x1 - x0;
    const sz = z1 - z0;
    const high = y1 - y0;
    const iron = { dye: new THREE.Color(HUES.iron), mark: 1, uv: 0.6 };
    box('metal', cx, y0 + high / 2, cz, sx - 0.1, high, sz - 0.1, iron);
    for (const y of [0.12, 0.5, 0.94]) box('metal', cx, y0 + high * y, cz, sx, 0.14, sz, { dye: new THREE.Color(BRASS), mark: 1 });
    rod('metal', cx, y1 + 1.4, cz, Math.min(sx, sz) * 0.2, 2.8, iron);
    for (const [dx, dz] of SIDE) {
      const fire = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(1.5, (dx ? sz : sx) * 0.6), high * 0.3), flame);
      fire.position.set(cx + dx * (sx / 2 - 0.02), y0 + high * 0.3, cz + dz * (sz / 2 - 0.02));
      fire.rotation.y = Math.atan2(dx, dz);
      mill.fires.push(extra(fire));
      for (let i = -2; i <= 2; i++)
        rod(
          'metal',
          cx + (dx * sx) / 2 + (dz ? i * 0.28 : 0),
          y0 + high * 0.3,
          cz + (dz * sz) / 2 + (dx ? i * 0.28 : 0),
          0.035,
          high * 0.32,
          { ...iron, sides: 6 },
        );
    }
  }
  function bales(x0, z0, x1, z1, c) {
    const y0 = ground(c);
    const high = level.floor[c] - y0;
    const hues = ['cyan', 'red', 'yellow', 'blue', 'magenta'];
    let k = c;
    for (let z = z0; z < z1; z += 2)
      for (let x = x0; x < x1; x += 2)
        for (let y = 0; y < high - 0.1; y += high / 2) {
          const mx = x + 1 + (dice(k, 1) - 0.5) * 0.12;
          const mz = z + 1 + (dice(k, 2) - 0.5) * 0.12;
          const turn = (dice(k, 3) - 0.5) * 0.12;
          const dye = DYED[hues[Math.floor(dice(k++, 4) * 5)]];
          const half = high / 2;
          const g = new THREE.BoxGeometry(1.86, half - 0.03, 1.86, 5, 3, 5);
          const pos = g.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const a = pos.getX(i) / 0.93;
            const b = pos.getY(i) / (half / 2);
            const d = pos.getZ(i) / 0.93;
            const soft = 1 - 0.07 * (Math.abs(a * b) + Math.abs(b * d) + Math.abs(a * d)) + 0.03;
            pos.setXYZ(i, pos.getX(i) * soft, pos.getY(i) * soft, pos.getZ(i) * soft);
          }
          g.computeVertexNormals();
          shape('cloth', g, at(mx, y0 + y + half / 2, mz, turn), { dye, mark: 1, uv: 0.9 });
          for (const s of [-0.45, 0.45])
            box('plank', mx + Math.cos(turn) * s, y0 + y + half / 2, mz - Math.sin(turn) * s, 0.07, half - 0.0, 1.9, { turn });
        }
  }
  // The yard: a coping on its walls, rows of lit windows, and warp threads strung over it from wall to wall.
  function yard(zone, x0, z0, x1, z1, a) {
    if (zone.cells.length < 20) return;
    const top = a.ceiling;
    const pane = glowing(DARK ? tone(DIP.yellow, DIP.orange, 0.3) : tone(PALETTE.blue, '#ffffff', 0.45), DARK ? 1.25 : 0.9);
    const panes = [];
    const cell = new THREE.PlaneGeometry(0.36, 0.5);
    for (const cell of zone.cells)
      SIDE.forEach(([dx, dz]) => {
        const next = cell + dx + dz * w;
        if (!level.solid[next]) return;
        const x = ((cell % w) + 0.5) * 2 + dx;
        const z = (Math.floor(cell / w) + 0.5) * 2 + dz;
        const turn = Math.atan2(-dx, -dz);
        box('flags', x, top + 0.1, z, dx ? 0.7 : 2.02, 0.24, dx ? 2.02 : 0.7, { uv: 0.25 });
        if (((cell % w) + Math.floor(cell / w)) % 2) return;
        for (const y of [5.2, 8.4]) {
          box('flags', x - dx * 0.05, y - 0.95, z - dz * 0.05, dx ? 0.22 : 1.45, 0.14, dx ? 1.45 : 0.22, { uv: 0.25 });
          box('brick', x - dx * 0.03, y + 0.98, z - dz * 0.03, dx ? 0.12 : 1.4, 0.24, dx ? 1.4 : 0.12, { uv: 0.4, shade: 1.25 });
          const dead = dice(cell, (y * 10) | 0) < 0.3;
          box('metal', x - dx * 0.02, y, z - dz * 0.02, dx ? 0.03 : 1.26, 1.72, dx ? 1.26 : 0.03, {
            dye: new THREE.Color(DARK ? '#0a0a10' : HUES.iron),
            mark: 1,
          });
          if (!dead)
            for (let i = -1; i <= 1; i++)
              for (let j = -1; j <= 1; j++)
                if (dice(cell * 9 + i, (y * 10 + j) | 0) > 0.12)
                  panes.push(at(x - dx * 0.045 + (dx ? 0 : i * 0.4), y + j * 0.55, z - dz * 0.045 + (dx ? i * 0.4 : 0), turn));
        }
      });
    const glass = new THREE.InstancedMesh(cell, pane, panes.length);
    panes.forEach((m, i) => glass.setMatrixAt(i, m));
    extra(glass);
    const threads = new THREE.CylinderGeometry(0.02, 0.02, 1, 5);
    const hues = [DIP.accent, DIP.red, DIP.yellow];
    const strung = new THREE.InstancedMesh(threads, new THREE.MeshBasicMaterial(), 54);
    let k = 0;
    for (let i = 0; i < 54; i++) {
      const a_ = V3(mix_(x0, x1, dice(i, 71)), top - 0.3 - dice(i, 72) * 2.4, z0);
      const b_ = V3(a_.x + (dice(i, 73) - 0.5) * 9, top - 0.3 - dice(i, 74) * 2.4, z1);
      if (i % 2) {
        a_.set(x0, a_.y, mix_(z0, z1, dice(i, 75)));
        b_.set(x1, b_.y, a_.z + (dice(i, 76) - 0.5) * 8);
      }
      b_.x = clamp(b_.x, x0, x1);
      b_.z = clamp(b_.z, z0, z1);
      const d = b_.clone().sub(a_);
      const len = d.length();
      strung.setMatrixAt(
        k,
        new THREE.Matrix4().compose(
          a_.add(b_).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()),
          V3(1, len, 1),
        ),
      );
      strung.setColorAt(k++, new THREE.Color(hues[i % 3]).lerp(new THREE.Color(NIGHT), 0.45));
    }
    extra(strung);
    heavens(x0, z0, x1, z1, top);
  }
  function heavens(x0, z0, x1, z1, top) {
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    const low = new THREE.Color(DARK ? tone(NIGHT, PALETTE.blue, 0.34) : '#ffffff');
    const high = new THREE.Color(DARK ? tone(NIGHT, '#000000', 0.3) : tone(PALETTE.blue, '#ffffff', 0.62));
    const dome = new THREE.SphereGeometry(110, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const tint = [];
    const pos = dome.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const c = low.clone().lerp(high, smooth(5, 75, pos.getY(i)));
      tint.push(c.r, c.g, c.b);
    }
    dome.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    const sky = new THREE.Mesh(
      dome,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }),
    );
    sky.position.set(mx, 0, mz);
    sky.renderOrder = -2;
    extra(sky);
    const flat = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k ?? 1), fog: false });
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(5.2, 40),
      flat(DARK ? tone(PALETTE.foreground, '#ffffff', 0.5) : '#ffffff', DARK ? 1.15 : 1),
    );
    moon.position.set(mx + 52, 62, mz - 70);
    moon.lookAt(mx, 2, mz);
    moon.renderOrder = -1;
    extra(moon);
    const ink = flat(DARK ? tone(NIGHT, '#000000', 0.35) : tone(PALETTE.foreground, '#ffffff', 0.62));
    for (const [x, z, r, high_] of [
      [x1 + 14, z0 - 26, 2.4, 46],
      [x0 - 22, z0 - 14, 1.8, 34],
      [x0 + 6, z0 - 40, 2, 40],
    ]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, high_, 14), ink);
      m.position.set(x, high_ / 2, z);
      extra(m);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 0.86, 1.4, 14), ink);
      rim.position.set(x, high_ - 1.4, z);
      extra(rim);
    }
    for (const [x, z, sx, high_] of [
      [mx, Math.min(z0, 0) - 40, 90, 44],
      [Math.max(x1, w * 2) + 26, mz, 24, 40],
      [Math.min(x0, 0) - 34, mz, 24, 32],
    ]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, high_, 14), ink);
      m.position.set(x, high_ / 2, z);
      extra(m);
      for (let i = 0; i * 7 < sx; i++) {
        const saw = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 4.6, 4, 4, 1), ink);
        saw.rotation.y = Math.PI / 4;
        saw.position.set(x - sx / 2 + 3.5 + i * 7, high_ + 2, z);
        extra(saw);
      }
    }
  }

  // Lamps: a hanging shade indoors, a tall post in the yard, each with its flame and a soft ring of light.
  for (const lamp of level.lamps) {
    const a = area(lamp.cell);
    const iron = { dye: new THREE.Color(HUES.iron), mark: 1 };
    const top = level.ceil[lamp.cell];
    const base = level.floor[lamp.cell];
    const hue = DIP[lamp.color];
    if (a.sky) {
      rod('metal', lamp.x, (base + lamp.y) / 2 + 0.1, lamp.z, 0.06, lamp.y - base, iron);
      shape('metal', new THREE.CylinderGeometry(0.09, 0.22, 0.5, 10), at(lamp.x, base + 0.25, lamp.z), iron);
    } else rod('metal', lamp.x, (top + lamp.y) / 2 + 0.15, lamp.z, 0.022, Math.max(0.1, top - lamp.y - 0.2), { ...iron, sides: 6 });
    shape(
      'metal',
      new THREE.LatheGeometry(
        [
          [0.05, 0.34],
          [0.1, 0.28],
          [0.34, 0.12],
          [0.42, 0.04],
          [0.4, 0.04],
          [0.3, 0.12],
          [0.06, 0.24],
        ].map(([r, y]) => new THREE.Vector2(r, y)),
        18,
      ),
      at(lamp.x, lamp.y + 0.04, lamp.z),
      { dye: DYED[lamp.color], mark: 1 },
    );
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), glowing(tone(hue, '#ffffff', 0.55), DARK ? 2.6 : 1.1));
    flame.position.set(lamp.x, lamp.y, lamp.z);
    flame.scale.y = 1.35;
    extra(flame);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softDot(),
        color: new THREE.Color(hue).multiplyScalar(DARK ? 0.5 : 1),
        transparent: true,
        opacity: DARK ? 0.55 : 0.3,
        depthWrite: false,
        blending: DARK ? THREE.AdditiveBlending : THREE.NormalBlending,
        fog: false,
      }),
    );
    halo.position.copy(flame.position);
    halo.scale.setScalar(1.9 * Math.sqrt(lamp.power));
    extra(halo);
    mill.halos.push(halo);
  }
  for (const thing of level.decor) decor(thing);
  function decor({ kind, x, y, z, yaw }) {
    const turn = -yaw - Math.PI / 2;
    const matrix = at(x, y, z, turn);
    const put = (name, sx, sy, sz, dx, dy, dz, opts) =>
      shape(name, new THREE.BoxGeometry(sx, sy, sz), matrix.clone().multiply(at(dx, dy, dz)), opts);
    const wood = { uv: 0.3 };
    const brass = { dye: new THREE.Color(BRASS), mark: 1 };
    if (kind === 'barrel') {
      for (const [dx, dz, size] of [
        [0, 0, 1],
        [0.62, 0.5, 0.82],
      ]) {
        shape(
          'plank',
          new THREE.LatheGeometry(
            [
              [0, 0],
              [0.34, 0],
              [0.43, 0.3],
              [0.46, 0.55],
              [0.43, 0.8],
              [0.34, 1.1],
              [0.3, 1.06],
              [0, 1.06],
            ].map(([r, h_]) => new THREE.Vector2(r * size, h_ * size)),
            14,
          ),
          at(x + dx - 0.25, y, z + dz - 0.25),
          { uv: 0.6 },
        );
        for (const h_ of [0.28, 0.82])
          shape(
            'metal',
            new THREE.TorusGeometry(0.44 * size, 0.022, 5, 18),
            at(x + dx - 0.25, y + h_ * size, z + dz - 0.25, 0, Math.PI / 2),
            {
              dye: new THREE.Color(HUES.iron),
              mark: 1,
            },
          );
      }
    }
    // A dummy that is only a dummy: it has no pins.
    if (kind === 'dummy') {
      const cloth = { dye: new THREE.Color(tone(DIP.yellow, LINEN, 0.72)), mark: 1, uv: 0.9 };
      const lathe = (list, up) =>
        shape(
          'cloth',
          new THREE.LatheGeometry(
            list.map(([r, h_]) => new THREE.Vector2(r, h_)),
            14,
          ),
          at(x, y + up, z, turn, 0, 0, [1.12, 1, 0.84]),
          cloth,
        );
      lathe(
        [
          [0.02, -0.2],
          [0.17, -0.18],
          [0.24, 0],
          [0.2, 0.12],
        ],
        0.98,
      );
      lathe(
        [
          [0.2, -0.16],
          [0.17, 0.04],
          [0.22, 0.3],
          [0.25, 0.44],
          [0.12, 0.6],
          [0.075, 0.74],
          [0.02, 0.75],
        ],
        1.06,
      );
      rod('plank', x, y + 0.46, z, 0.028, 0.72);
      rod('plank', x, y + 0.05, z, 0.3, 0.07, { top: 0.05 });
    }
    // The time recorder of the clocking-on hall: a case, a dial, a slot, and a rack of cards on either side.
    if (kind === 'clock') {
      put('plank', 1.05, 2.3, 0.42, 0, 1.15, 0.62, wood);
      put('plank', 1.25, 0.12, 0.52, 0, 2.34, 0.6, wood);
      put('metal', 0.5, 0.34, 0.1, 0, 1.12, 0.37, brass);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), new THREE.MeshBasicMaterial({ map: dial(), fog: false }));
      face.position.set(0, 1.82, 0.4).applyMatrix4(matrix);
      face.rotation.y = turn + Math.PI;
      extra(face);
      shape('metal', new THREE.TorusGeometry(0.42, 0.04, 8, 30), matrix.clone().multiply(at(0, 1.82, 0.4)), brass);
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          put('plank', 0.72, 0.04, 0.12, s * 1.02, 0.9 + i * 0.25, 0.8, wood);
          for (let k = 0; k < 4; k++)
            if (dice(i * 4 + k, s + 5) > 0.25) put('plaster', 0.12, 0.2, 0.02, s * 1.02 - 0.26 + k * 0.17, 1.0 + i * 0.25, 0.78);
        }
    }
    // The washing that hangs on the same line outside every window.
    if (kind === 'washing') {
      const line = new THREE.Group();
      const hues = ['foreground', 'red', 'foreground', 'blue', 'yellow'];
      line.position.set(x, 6.4, z - 0.35);
      extra(line);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 7, 4), new THREE.MeshBasicMaterial({ color: HUES.iron }));
      cord.rotation.z = Math.PI / 2;
      line.add(cord);
      hues.forEach((hue, i) => {
        const s = new THREE.Shape();
        s.moveTo(-0.3, 0);
        s.lineTo(0.3, 0);
        s.lineTo(0.62, -0.45);
        s.lineTo(0.45, -0.58);
        s.lineTo(0.3, -0.4);
        s.lineTo(0.32, -1.2);
        s.lineTo(-0.32, -1.2);
        s.lineTo(-0.3, -0.4);
        s.lineTo(-0.45, -0.58);
        s.lineTo(-0.62, -0.45);
        const shirt = new THREE.Mesh(
          new THREE.ShapeGeometry(s),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(PALETTE[hue]).lerp(new THREE.Color(DARK ? '#000000' : '#ffffff'), DARK ? 0.45 : 0.2),
            side: THREE.DoubleSide,
          }),
        );
        shirt.position.x = -2.7 + i * 1.35;
        line.add(shirt);
        mill.shafts.push({ sway: shirt, at: i });
      });
    }
  }

  // A shaft under the ceiling of the weaving room, with pulleys and a belt down to every loom.
  const turning = mill.moving.filter(m => m.frames);
  for (const z of new Set(turning.map(m => m.z))) {
    const mine = turning.filter(m => m.z === z);
    const x0 = Math.min(...mine.map(m => m.x)) - 4;
    const x1 = Math.max(...mine.map(m => m.x)) + 4;
    const y = mine[0].y + 4.1;
    const own = lightAt(level, shutDoors, (x0 + x1) / 2, y - 0.4, z + 1, null);
    const set = { iLit: own.color.clone(), iWay: own.way.clone() };
    const shaft = parts_(
      [
        [0, 0, 0, x1 - x0, 0.09, 0.09],
        ...mine.flatMap(m => [0, Math.PI / 4].map(() => [m.x + 1.95 - (x0 + x1) / 2, 0, 0, 0.16, 0.62, 0.62])),
      ],
      new THREE.Color(HUES.iron),
      set,
    );
    shaft.position.set((x0 + x1) / 2, y, z);
    extra(shaft);
    mill.shafts.push({ spin: shaft });
    for (const m of mine)
      for (const s of [-0.28, 0.28])
        box('cloth', m.x + 1.95, (y + m.y - 0.6) / 2, z + 0.2 + s, 0.11, y - m.y + 0.6, 0.02, {
          dye: new THREE.Color(HUES.plank),
          mark: 1,
          tip: s * 0.03,
        });
  }

  level.doors.forEach((door, k) => mill.doors.push(doorOf(door, k)));
  // A door slides up into the wall. A secret one looks like the wall, but for a mend: long stitches round its edge.
  // What comes down behind Hester when she is out: iron bars, seen only at the end of a shift. dx and dz point back into the mill.
  function gate(x, z, y, high, dx, dz) {
    const own = lightAt(level, shutDoors, x - dx * 1.2, y + 1.5, z - dz * 1.2, null);
    const set = { iLit: own.color.clone().multiplyScalar(1.1), iWay: V3(0, 0.3, 0) };
    const group = new THREE.Group();
    const leaf = new THREE.Group();
    group.position.set(x, y, z);
    if (dx) group.rotation.y = Math.PI / 2;
    const iron = propSkin('metal', set, new THREE.Color(HUES.iron));
    for (let i = 0; i < 6; i++) {
      const bar = new THREE.Mesh(blockOf(0.07, high, 0.07), iron);
      bar.position.set((i - 2.5) / 3, high / 2, 0);
      leaf.add(bar);
    }
    for (const t of [0.03, 0.3, 0.57, 0.84]) {
      const strap = new THREE.Mesh(blockOf(2, 0.12, 0.1), iron);
      strap.position.y = high * t;
      leaf.add(strap);
    }
    group.add(leaf);
    group.visible = false;
    mill.gates.push({ group: extra(group), leaf, x, z, high, dx, dz });
  }
  function doorOf(door) {
    const cells = door.cells;
    const x = (cells.reduce((s, c) => s + (c % w) + 0.5, 0) / cells.length) * 2;
    const z = (cells.reduce((s, c) => s + Math.floor(c / w) + 0.5, 0) / cells.length) * 2;
    const y = level.floor[cells[0]];
    const high = level.ceil[cells[0]] - y;
    const wide = cells.length * 2;
    const across = door.along === 'z';
    const group = new THREE.Group();
    group.position.set(x, y, z);
    if (!across) group.rotation.y = Math.PI / 2;
    const own = lightAt(
      level,
      level.doors.map(() => 1),
      x + (across ? 0 : -0.5),
      y + 1.5,
      z + (across ? 0.6 : 0),
      null,
    );
    const side = lightAt(level, shutDoors, x + (across ? 0 : 0.8), y + 1.4, z + (across ? 0.8 : 0), null);
    if (side.color.r + side.color.g > own.color.r + own.color.g) own.color.copy(side.color);
    const set = { iLit: own.color.clone().multiplyScalar(1.1), iWay: V3(0, 0.3, 0) };
    const next = cells.flatMap(c => [1, -1, w, -w].map(d => area(c + d))).find(a => a && a.wall) ?? {};
    const skin = door.secret ? (next.wall ?? 'brick') : door.kind === 'plain' || door.kind === 'shut' ? 'plank' : 'iron';
    const slab = new THREE.Mesh(blockOf(wide, high, 0.24), propSkin(skin, set));
    slab.position.y = high / 2;
    const leaf = new THREE.Group();
    leaf.add(slab);
    group.add(leaf);
    const add = (mesh, px, py, pz) => {
      mesh.position.set(px, py, pz);
      leaf.add(mesh);
      return mesh;
    };
    if (door.secret) {
      // The mend is on this side of the wall and on that.
      const stitch = new THREE.MeshBasicMaterial({ color: new THREE.Color(DYED[next.dye] ?? DIP.red).multiplyScalar(DARK ? 0.75 : 0.9) });
      const g = new THREE.CylinderGeometry(0.018, 0.018, 0.26, 5);
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++)
          for (const t of [-1, 1]) {
            const m = add(new THREE.Mesh(g, stitch), t * (wide / 2 - 0.24), 0.3 + (i * (high - 0.6)) / 8, s * 0.13);
            m.rotation.z = Math.PI / 2 + (i % 2 ? 0.7 : -0.7);
          }
    } else {
      const iron = propSkin('metal', set, new THREE.Color(HUES.iron));
      for (const s of [-1, 1]) {
        for (const t of [0.18, 0.5, 0.82]) add(new THREE.Mesh(blockOf(wide - 0.12, 0.13, 0.06), iron), 0, high * t, s * 0.14);
      }
      if (door.kind === 'shut')
        for (const s of [-1, 1])
          add(new THREE.Mesh(blockOf(0.7, 0.7, 0.05), propSkin('metal', set, DYED.red)), 0, high * 0.5, s * 0.16).rotation.z = Math.PI / 4;
      if (CARDS.includes(door.kind))
        for (const s of [-1, 1]) {
          add(new THREE.Mesh(blockOf(1.5, 1.05, 0.08), propSkin('metal', set, new THREE.Color(BRASS))), 0, 1.62, s * 0.19);
          const sign = add(cardSign(door.kind, 1.15), 0, 1.62, s * 0.24);
          if (s < 0) sign.rotation.y = Math.PI;
        }
    }
    // The frame stays where it is.
    if (!door.secret)
      for (const s of [-1, 1]) {
        const f = new THREE.Mesh(blockOf(0.2, high, 0.62), propSkin('plank', set));
        f.position.set(s * (wide / 2 - 0.06), high / 2, 0);
        group.add(f);
      }
    if (!door.secret) {
      const f = new THREE.Mesh(blockOf(wide, 0.2, 0.62), propSkin('plank', set));
      f.position.set(0, high - 0.08, 0);
      group.add(f);
    }
    extra(group);
    return { leaf, high, group };
  }
  for (const [name, b] of Object.entries(bolts)) root.add(b.mesh((CLOTHS[name] ??= woven(SKINS[name], 'wall'))));
}

function blockOf(x, y, z) {
  const g = new THREE.BoxGeometry(x, y, z);
  const uv = g.attributes.uv;
  const n = g.attributes.normal;
  const p = g.attributes.position;
  const count = p.count;
  for (let i = 0; i < count; i++)
    uv.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 4, (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i)) / 4);
  g.setAttribute('aDye', new THREE.Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  g.setAttribute('aMark', new THREE.Float32BufferAttribute(new Float32Array(count), 1));
  return g;
}

// A material for things that move: lit as a whole, and dyed by a colour of its own.
function propSkin(name, own, dye = null) {
  const m = woven(SKINS[name], 'prop');
  m.uniforms.uLit = { value: own.iLit };
  m.uniforms.uWay = { value: own.iWay };
  if (dye) {
    m.vertexShader = m.vertexShader.replace('vDye = aDye', `vDye = vec3(${dye.r.toFixed(4)}, ${dye.g.toFixed(4)}, ${dye.b.toFixed(4)})`);
  }
  return m;
}

let _dot = null;
function softDot() {
  if (_dot) return _dot;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,.42)');
  g.addColorStop(0.6, 'rgba(255,255,255,.1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return (_dot = new THREE.CanvasTexture(c));
}

function dial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const x = canvas.getContext('2d');
  x.fillStyle = tone(PALETTE.foreground, '#ffffff', DARK ? 0.35 : 0.85);
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = DARK ? PALETTE.background : PALETTE.foreground;
  x.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6;
    x.lineWidth = i % 3 ? 4 : 10;
    x.beginPath();
    x.moveTo(128 + Math.sin(t) * 96, 128 - Math.cos(t) * 96);
    x.lineTo(128 + Math.sin(t) * 112, 128 - Math.cos(t) * 112);
    x.stroke();
  }
  for (const [t, len, wide] of [
    [5.75, 58, 12],
    [1.6, 88, 7],
  ]) {
    x.lineWidth = wide;
    x.beginPath();
    x.moveTo(128, 128);
    x.lineTo(128 + Math.sin(t) * len, 128 - Math.cos(t) * len);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// The three pattern cards, told apart by the shape of their holes as well as by colour.
const CARD_HUE = { comb: 'accent', hook: 'red', knot: 'green' };
function cardHoles(kind) {
  const on = [];
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 9; x++)
      if (
        kind === 'comb'
          ? y === 0 || x % 2 === 0
          : kind === 'hook'
            ? x === 6 || (y === 4 && x > 2) || (x === 3 && y > 2)
            : (x + y) % 4 === 0 || (x - y + 8) % 4 === 0
      )
        on.push([x, y]);
  return on;
}

function drawCard(x, kind, w, h) {
  x.fillStyle = tone(DIP.yellow, DARK ? PALETTE.foreground : '#ffffff', 0.62);
  x.fillRect(0, 0, w, h);
  x.fillStyle = tone(DIP[CARD_HUE[kind]], '#000000', DARK ? 0.25 : 0.1);
  for (const [i, j] of cardHoles(kind)) {
    x.beginPath();
    x.arc(w * (0.11 + i * 0.0975), h * (0.17 + j * 0.165), w * 0.037, 0, 7);
    x.fill();
  }
}

const _signs = {};
function cardSign(kind, wide) {
  const map = (_signs[kind] ??= (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    drawCard(c.getContext('2d'), kind, 256, 160);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })());
  return new THREE.Mesh(
    new THREE.PlaneGeometry(wide, wide * 0.625),
    new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: new THREE.Color(1, 1, 1).multiplyScalar(DARK ? 1.15 : 1) }),
  );
}

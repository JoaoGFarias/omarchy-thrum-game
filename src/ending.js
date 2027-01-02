// ---- The last moment ---------------------------------------------------------------------------------------------
// What happened last is seen before the page with the words comes: how Hester falls, how the gate comes down behind her, or how
// the fires of the mill go out. Nothing here changes the round. In calm mode only the last picture of it is shown, and it stands still.
const ended = { sort: null, from: null, to: null, rung: 0, fire: 1 };
const SECONDS = { fall: 3, out: 2.8, fires: 4.5 };
const EMBERS = 0.35; // what is left of the fires once the foreman is down
const lastMoment = () => (calm() ? 1.6 : SECONDS[ended.sort]);

// From 0 to 1 while the moment goes from second a to second b, softly.
function part_(a, b) {
  const t = calm() || state !== 'ending' ? 1 : clamp((sinceEnd() - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

const foremanDown = () => round.foes.some(f => f.kind === 'foreman' && f.mode === 'dead');
function clearEnd() {
  ended.sort = null;
  ended.lit = false;
  for (const gate of mill.gates) gate.group.visible = false;
  ended.fire = foremanDown() ? EMBERS : 1;
}

// As far as walls and figures allow, from where she stands, along way.
function backOff(way, far) {
  const { me } = round;
  const body = { x: me.x, y: me.y, z: me.z, r: me.r };
  const dx = (Math.cos(way) * far) / 20;
  const dz = (Math.sin(way) * far) / 20;
  const into = f => Math.hypot(f.x - body.x - dx, f.z - body.z - dz) < Math.min(1.1, Math.hypot(f.x - body.x, f.z - body.z));
  for (let i = 0; i < 20 && !round.foes.some(f => f.mode !== 'dead' && into(f)); i++) walk(level, round.doors, body, dx, dz, 1 / 60);
  return body;
}

function prepareEnd() {
  ended.from = { x: view.x, y: view.y + EYE, z: view.z, yaw: view.yaw, pitch: view.pitch, roll: 0 };
  ended.rung = 0;
  ended.sort = round.over === 'lost' ? 'fall' : onward || !foremanDown() || !mill.fires.length ? 'out' : 'fires';
  ended.to = { fall: fallTo, out: outTo, fires: firesTo }[ended.sort]();
  remember(); // nobody takes another step
}

// On her back, looking up at whoever did it.
function fallTo() {
  const { me } = round;
  const { from } = hud;
  const near = Math.hypot(from.x - me.x, from.z - me.z);
  const met = near > 0.3; // not the dye, which is where she stands
  const way = met ? Math.atan2(from.z - me.z, from.x - me.x) : me.yaw;
  const body = backOff(way + Math.PI, clamp(3 - near, 0.3, 2));
  const far = Math.hypot(from.x - body.x, from.z - body.z);
  const tall = KINDS[round.by]?.tall ?? 1.5;
  return {
    x: body.x,
    y: body.y + 0.42,
    z: body.z,
    yaw: met ? Math.atan2(from.z - body.z, from.x - body.x) : way,
    pitch: met ? clamp(Math.atan2(tall * 0.6 - 0.42, far), 0.05, 0.7) : 0.5,
    roll: 0.3,
  };
}

// A few steps on, and a look back at the gate she came through. She stops where nothing stands in the way, as the clock does.
function outTo() {
  const { me } = round;
  const far = o => Math.hypot(o.x - me.x, o.z - me.z);
  const mine = mill.gates.reduce((a, b) => (far(b) < far(a) ? b : a));
  const row = mill.gates.filter(g => g.dx === mine.dx && g.dz === mine.dz);
  const mid = key => row.reduce((sum, g) => sum + g[key], 0) / row.length;
  const way = Math.atan2(-mine.dz, -mine.dx);
  const spots = [];
  for (let c = 0; c < level.n; c++) {
    if (!level.exit[c]) continue;
    const x = ((c % level.w) + 0.5) * 2 - mine.dx * 0.55;
    const z = (Math.floor(c / level.w) + 0.5) * 2 - mine.dz * 0.55;
    const free = level.decor.every(d => Math.hypot(d.x - x, d.z - z) > 1.5);
    const deep = (x - mine.x) * Math.cos(way) + (z - mine.z) * Math.sin(way);
    spots.push({ x, z, worth: (free ? 10 : 0) + Math.min(deep, 4) * 2 - far({ x, z }) * 0.5 });
  }
  const { x, z } = spots.reduce((a, b) => (b.worth > a.worth ? b : a));
  return { x, y: me.y + EYE, z, yaw: Math.atan2(mid('z') - z, mid('x') - x), pitch: 0.05, roll: 0 };
}

// In front of the foreman where he lies, with a fire behind him.
function firesTo() {
  const him = round.foes.find(f => f.kind === 'foreman');
  const gap = f => Math.hypot(f.position.x - him.x, f.position.z - him.z);
  const fire = mill.fires.reduce((a, b) => (gap(b) < gap(a) ? b : a)).position;
  const behind = Math.atan2(fire.z - him.z, fire.x - him.x);
  const floor = him.y;
  let best = null;
  for (const far of [6, 4.5, 3])
    for (let i = 0; i < 24; i++) {
      const way = (i / 24) * Math.PI * 2;
      const x = him.x + Math.cos(way) * far;
      const z = him.z + Math.sin(way) * far;
      const cell = cellOf(level, x, z);
      if (level.solid[cell] || Math.abs(level.floor[cell] - floor) > 0.6) continue;
      const eye = { x, y: floor + 2.3, z };
      if (!clear(level, round.doors, eye, { x: him.x, y: floor + 0.6, z: him.z })) continue;
      const seen = clear(level, round.doors, eye, { x: fire.x + (x - fire.x) * 0.1, y: fire.y, z: fire.z + (z - fire.z) * 0.1 });
      const worth = -Math.cos(way - behind) + (seen ? 1 : 0) + far * 0.1;
      if (!best || worth > best.worth) best = { ...eye, worth };
    }
  best ??= { x: him.x, y: floor + 2.3, z: him.z + 0.5 };
  ended.fireAt = fire;
  return { ...best, yaw: Math.atan2(him.z - best.z, him.x - best.x), pitch: -0.2, roll: 0, him };
}

// Sounds that belong to a second of the moment, each once.
const RINGS = {
  fall: [
    [0.9, 'thread', 0.7],
    [1.5, 'thread', 0.6],
    [2.1, 'thread', 0.5],
  ],
  out: [
    [1.2, 'door', 1],
    [2, 'clang', 1],
  ],
  // The fires hiss and go out. One loom, somewhere above, does not stop.
  fires: [
    [0.5, 'drain', 1],
    [3, 'clang', 0.25],
    [3.5, 'clang', 0.25],
    [4, 'clang', 0.25],
  ],
};

function ring_out() {
  const next = RINGS[ended.sort][ended.rung];
  if (state !== 'ending' || !next || (!calm() && sinceEnd() < next[0])) return;
  ended.rung++;
  hear(next[1], null, next[2]);
}

// Puts the camera where the moment is seen from.
function showEnd() {
  const { sort, from, to } = ended;
  ring_out();
  let go = 1;
  let turn = 1;
  if (sort === 'fall') {
    go = part_(0, 0.9);
    turn = part_(0, 0.6);
  } else if (sort === 'out') {
    go = part_(0, 1.2);
    turn = part_(0.3, 1.2);
    const shut = part_(1.2, 2);
    for (const gate of mill.gates) {
      gate.group.visible = shut > 0;
      gate.leaf.position.y = gate.high * (1 - shut * shut);
    }
  }
  if (sort === 'fires') {
    const nearer = part_(0, SECONDS.fires) * 0.22;
    camera.position.set(mix_(to.x, to.him.x, nearer), to.y, mix_(to.z, to.him.z, nearer));
  } else camera.position.set(mix_(from.x, to.x, go), mix_(from.y, to.y, sort === 'fall' ? go * go : go), mix_(from.z, to.z, go));
  const start = sort === 'fires' ? to : from;
  camera.rotation.set(
    mix_(start.pitch, to.pitch, turn),
    -(start.yaw + turnTo(start.yaw, to.yaw) * turn) - Math.PI / 2,
    mix_(start.roll, to.roll, go),
  );
}

// The fires behind the bars: full, then embers once the foreman is down, then out.
function burn(dt) {
  if (!mill.fires.length) return;
  const last = ended.sort === 'fires' && state !== 'title';
  const want = last ? mix_(EMBERS * 2, calm() ? EMBERS : 0.04, part_(0.5, 3.2)) : foremanDown() ? EMBERS : 1;
  ended.fire = last ? want : damp_(ended.fire, want, 1.2, dt);
  mill.flame.material.color.copy(mill.flame.full).multiplyScalar(ended.fire);
  if (!last || state !== 'ending') return;
  const { x, y, z } = ended.fireAt;
  if (!ended.lit) flare(x, y + 0.6, z, DIP.orange, DARK ? 5 : 1.2, 14, calm() ? 60 : 3.2);
  ended.lit = true;
  if (!calm() && Math.random() < dt * 14)
    spray(x, y, z, [0, 1.2, 0], 1, {
      color: tone(PALETTE.foreground, NIGHT, 0.4),
      size: 0.3,
      life: 1.6,
      heavy: -0.8,
      spread: 0.8,
      wet: false,
    });
}

// Over the picture: the mill weaves her in, from the edges on, and the dark comes when the fires are out.
function drawEnd(x, w, h) {
  if (ended.sort === 'fires') {
    x.fillStyle = '#000000';
    x.globalAlpha = 0.4 * part_(1, 3.4);
    x.fillRect(0, 0, w, h);
    x.globalAlpha = 1;
  }
  if (ended.sort !== 'fall') return;
  const grown = part_(0.7, 2.7);
  if (!grown) return;
  const open = mix_(1.5, 0.62, grown); // how wide the hole in the cloth still is: 1 touches the edges
  const gap = Math.max(14, Math.min(w, h) / 34);
  const hues = [DIP.red, DIP.cyan, DIP.yellow, DIP.blue].map(hue => tone(hue, NIGHT, DARK ? 0.45 : 0.15));
  x.lineWidth = gap * 0.62;
  // Warp first, then weft in short pieces, over one thread and under the next.
  for (const [long, wide, down] of [
    [h, w, true],
    [w, h, false],
  ]) {
    x.setLineDash(down ? [] : [gap, gap]);
    for (let i = 0; i * gap < wide; i++) {
      const at = (i + 0.5) * gap;
      const off = (at / wide) * 2 - 1;
      const reach = off / open;
      const loose_ = (dice(i, down ? 31 : 32) - 0.5) * 0.18; // no two threads end alike
      const hole = Math.abs(reach) < 1 ? Math.max(0, Math.sqrt(1 - reach * reach) * open + loose_) : 0;
      const end = (long / 2) * (1 - Math.min(1, hole));
      if (end <= 0) continue;
      x.strokeStyle = hues[(i >> 2) % hues.length];
      x.lineDashOffset = i % 2 ? gap : 0;
      x.beginPath();
      for (const [a, b] of [
        [0, end],
        [long - end, long],
      ]) {
        x.moveTo(down ? at : a, down ? a : at);
        x.lineTo(down ? at : b, down ? b : at);
      }
      x.stroke();
    }
  }
  x.setLineDash([]);
}

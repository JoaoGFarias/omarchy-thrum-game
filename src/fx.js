// ---- What flies, sticks and stains --------------------------------------------------------------------------------
// With thread only, nothing bleeds: the same hits throw lint and thread in the colours of the cloth.
const fx = {
  drops: null,
  stains: null,
  darts: null,
  tacks: null,
  trails: null,
  threads: null,
  blobs: null,
  lamps: [],
  wrecks: new Map(),
  lint: null,
};

const gory = () => comfort.gore !== 'thread';
const DROPS = 900;
const STAINS = 260;
const _o = new THREE.Object3D();
const _c = new THREE.Color();
const _v = V3();
const _w = V3();
const _hidden = new THREE.Matrix4().makeScale(0, 0, 0);
function buildFx() {
  const g = new THREE.BufferGeometry();
  fx.drops = {
    at: new Float32Array(DROPS * 3),
    color: new Float32Array(DROPS * 3),
    size: new Float32Array(DROPS),
    v: new Float32Array(DROPS * 3),
    life: new Float32Array(DROPS),
    heavy: new Float32Array(DROPS),
    soft: new Float32Array(DROPS),
    wet: new Uint8Array(DROPS),
    next: 0,
  };
  g.setAttribute('position', new THREE.BufferAttribute(fx.drops.at, 3));
  g.setAttribute('color', new THREE.BufferAttribute(fx.drops.color, 3));
  g.setAttribute('size', new THREE.BufferAttribute(fx.drops.size, 1));
  g.setAttribute('soft', new THREE.BufferAttribute(fx.drops.soft, 1));
  g.setAttribute('v', new THREE.BufferAttribute(fx.drops.v, 3));
  // Drops are drawn out along their way across the screen; smoke is a soft, thin ball.
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTall: { value: 720 }, uMist: shared_.uMist, uFar: shared_.uFar },
    vertexShader: `attribute float size, soft; attribute vec3 color, v; varying vec3 vC; varying float vFar, vSoft, vLong; varying vec2 vWay; uniform float uTall;
      void main() {
        vC = color; vSoft = soft; vec4 p = modelViewMatrix * vec4(position, 1.0), q = modelViewMatrix * vec4(position + v * 0.03, 1.0); vFar = -p.z; vec2 way = q.xy / max(0.2, -q.z) - p.xy / max(0.2, -p.z); float len = length(way) * max(0.2, -p.z);
        vLong = soft > 0.5 ? 1.0 : 1.0 + min(2.6, len / max(0.01, size)); vWay = len > 0.0001 ? normalize(way) : vec2(1.0, 0.0); gl_PointSize = clamp(size * uTall / max(0.2, -p.z), 0.0, mix(9.0, 150.0, soft) * uTall / 648.0) * vLong; gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `varying vec3 vC; varying float vFar, vSoft, vLong; varying vec2 vWay; uniform vec3 uMist; uniform vec2 uFar;
      void main() {
        vec2 q = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y); q = vec2(dot(q, vWay), dot(q, vec2(-vWay.y, vWay.x)) * vLong); float d = length(q); if (d > 0.5) discard; float thin = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(vC * (0.8 + 0.35 * thin * (1.0 - vSoft)), uMist, smoothstep(uFar.x, uFar.y, vFar)), mix(smoothstep(0.5, 0.36, d), thin * thin * 0.3, vSoft));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  scene.add(points);
  fx.drops.mesh = points;
  const flat = new THREE.PlaneGeometry(1, 1);
  fx.stains = {
    mesh: new THREE.InstancedMesh(
      flat,
      new THREE.MeshBasicMaterial({
        map: splat(),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      STAINS,
    ),
    next: 0,
    grow: [],
  };
  fx.stains.mesh.frustumCulled = false;
  for (let i = 0; i < STAINS; i++) {
    fx.stains.mesh.setMatrixAt(i, _hidden);
    fx.stains.mesh.setColorAt(i, _c);
  }
  fx.stains.mesh.renderOrder = 1;
  scene.add(fx.stains.mesh);
  // Pins in flight: a bright sheaf with a glow, so that they are seen against any wall.
  const sheaf = new Doll();
  for (let i = 0; i < 7; i++)
    sheaf.add(new THREE.ConeGeometry(0.022, 0.62, 5), [i ? Math.cos(i * 0.9) * 0.05 : 0, i ? Math.sin(i * 0.9) * 0.05 : 0, 0.1], {
      turn: [Math.PI / 2, 0, 0],
    });
  fx.darts = new THREE.InstancedMesh(
    sheaf.geometry(),
    glowing(tone(DIP.orange, DARK ? '#ffffff' : '#000000', DARK ? 0.45 : 0.1), DARK ? 1.9 : 1),
    40,
  );
  fx.darts.frustumCulled = false;
  fx.darts.count = 0;
  scene.add(fx.darts);
  fx.dartGlow = Array.from({ length: 24 }, () => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softDot(),
        color: new THREE.Color(PALETTE.red).multiplyScalar(DARK ? 1.3 : 1),
        transparent: true,
        opacity: DARK ? 0.75 : 0.6,
        depthWrite: false,
        fog: false,
        blending: DARK ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    );
    s.scale.setScalar(0.85);
    s.visible = false;
    scene.add(s);
    return s;
  });
  const tack = new THREE.ConeGeometry(0.016, 0.1, 5);
  tack.rotateX(-Math.PI / 2);
  fx.tacks = { mesh: new THREE.InstancedMesh(tack, new THREE.MeshBasicMaterial({ color: DARK ? '#c9d2e0' : '#5a6070' }), 120), next: 0 };
  fx.tacks.mesh.frustumCulled = false;
  for (let i = 0; i < 120; i++) fx.tacks.mesh.setMatrixAt(i, _hidden);
  scene.add(fx.tacks.mesh);
  const beam = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  beam.rotateX(Math.PI / 2);
  beam.translate(0, 0, 0.5);
  fx.trails = Array.from({ length: 10 }, () => {
    const t = new THREE.Mesh(
      beam,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(tone(DIP.yellow, '#ffffff', 0.5)).multiplyScalar(DARK ? 1.6 : 1),
        transparent: true,
        depthWrite: false,
      }),
    );
    t.visible = false;
    t.userData.left = 0;
    scene.add(t);
    return t;
  });
  fx.threads = Array.from({ length: 8 }, () => {
    const t = new THREE.Mesh(
      beam,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(PALETTE.red).multiplyScalar(DARK ? 1.8 : 1),
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    t.visible = false;
    scene.add(t);
    return t;
  });
  fx.pulled = [];
  fx.blobs = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: softDot(),
      color: DARK ? '#000000' : tone(PALETTE.foreground, '#000000', 0.2),
      transparent: true,
      opacity: DARK ? 0.75 : 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    80,
  );
  fx.blobs.frustumCulled = false;
  scene.add(fx.blobs);
  // Lint in the air, always round the player.
  const n = 240;
  const spots = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) spots[i] = dice(i, 8) * 16;
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  fx.lint = new THREE.Points(
    lg,
    new THREE.PointsMaterial({
      size: 0.035,
      color: DARK ? tone(PALETTE.foreground, '#ffffff', 0.3) : tone(PALETTE.foreground, '#ffffff', 0.45),
      transparent: true,
      opacity: 0.5,
      map: softDot(),
      depthWrite: false,
    }),
  );
  fx.lint.frustumCulled = false;
  scene.add(fx.lint);
}

// One good splash, turned and stretched each time.
function splat() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = x.strokeStyle = '#fff';
  const drop = (a, b, r) => {
    x.beginPath();
    x.arc(a, b, r, 0, 7);
    x.fill();
  };
  drop(128, 128, 46);
  for (let i = 0; i < 26; i++) {
    const t = (i / 26) * Math.PI * 2 + dice(i, 1) * 0.3;
    const far = 38 + dice(i, 2) * 26;
    drop(128 + Math.cos(t) * far, 128 + Math.sin(t) * far, 8 + dice(i, 3) * 15);
  }
  for (let i = 0; i < 34; i++) {
    const t = dice(i, 4) * Math.PI * 2;
    const far = 70 + dice(i, 5) * 48;
    drop(128 + Math.cos(t) * far, 128 + Math.sin(t) * far, 1.5 + dice(i, 6) * 5);
    x.lineWidth = 2 + dice(i, 7) * 3;
    if (i % 3 === 0) {
      x.beginPath();
      x.moveTo(128 + Math.cos(t) * 50, 128 + Math.sin(t) * 50);
      x.lineTo(128 + Math.cos(t) * far, 128 + Math.sin(t) * far);
      x.stroke();
    }
  }
  return new THREE.CanvasTexture(c);
}

const FRESH = tone(PALETTE.red, '#b00018', 0.6);
const loose = () => Math.random() - 0.5;
// n drops from a point, thrown along (dx, dy, dz) and spread.
function spray(x, y, z, [dx, dy, dz], n, { color = null, size = 0.055, spread = 3, life = 0.9, heavy = 13, wet = true } = {}) {
  const d = fx.drops;
  const hues = gory() ? [BLOOD, GORE, FRESH] : [DIP.yellow, LINEN, PALETTE.cyan];
  if (calm()) n = Math.ceil(n / 2);
  for (let k = 0; k < n; k++) {
    const i = (d.next = (d.next + 1) % DROPS);
    const j = i * 3;
    const far = Math.random();
    d.at[j] = x;
    d.at[j + 1] = y;
    d.at[j + 2] = z;
    d.v[j] = dx * (0.3 + far) + loose() * spread;
    d.v[j + 1] = dy * (0.3 + far) + loose() * spread + 1;
    d.v[j + 2] = dz * (0.3 + far) + loose() * spread;
    d.life[i] = life * (0.6 + Math.random() * 0.8);
    d.size[i] = size * (heavy <= 1 ? 1 : 0.65) * (0.4 + Math.random() ** 2 * 1.3);
    d.heavy[i] = heavy;
    d.soft[i] = heavy <= 1 ? 1 : 0;
    d.wet[i] = wet && color === null ? 1 : 0;
    _c.set(color ?? hues[k % 3]);
    _c.toArray(d.color, j);
  }
}

function stain(x, y, z, n, size, { slow = 0, color = null } = {}) {
  const s = fx.stains;
  const i = (s.next = (s.next + 1) % STAINS);
  _o.position.set(x + n.x * 0.015, y + n.y * 0.015, z + n.z * 0.015);
  _v.copy(_o.position).add(n);
  _o.up.set(0, Math.abs(n.y) > 0.9 ? 0 : 1, Math.abs(n.y) > 0.9 ? 1 : 0);
  _o.lookAt(_v);
  _o.rotateZ(Math.random() * 6.28);
  _o.scale.set(size, size * (0.8 + Math.random() * 0.4), 1);
  _o.updateMatrix();
  s.mesh.setMatrixAt(i, _o.matrix);
  s.mesh.instanceMatrix.needsUpdate = true;
  const own = lightAt(mill.level, playing_().doors, x + n.x * 0.1, y + n.y * 0.1, z + n.z * 0.1, null).color;
  _c.set(color ?? (gory() ? BLOOD : LINEN));
  for (const k of ['r', 'g', 'b']) _c[k] *= clamp(own[k], 0.12, 1.1);
  s.mesh.setColorAt(i, _c);
  s.mesh.instanceColor.needsUpdate = true;
  s.grow = s.grow.filter(g => g.i !== i);
  if (slow) s.grow.push({ i, m: _o.matrix.clone(), t: 0, slow });
}

// Blood on what stands behind someone who was hit.
function splash(x, y, z, dx, dz, size) {
  if (!gory()) return;
  const len = Math.hypot(dx, dz) || 1;
  const a = loose() * 0.7;
  const ux = (dx * Math.cos(a) - dz * Math.sin(a)) / len;
  const uz = (dx * Math.sin(a) + dz * Math.cos(a)) / len;
  const hit = ray(mill.level, playing_().doors, x, y, z, ux * 0.96, -0.28, uz * 0.96, 5);
  if (hit.what && hit.what !== 'post') stain(hit.x, hit.y, hit.z, V3(hit.nx, hit.ny, hit.nz), size * (0.7 + Math.random() * 0.6));
}

function stretch(mesh, from, to, wide) {
  mesh.position.copy(from);
  mesh.lookAt(to);
  mesh.scale.set(wide, wide, Math.max(0.01, from.distanceTo(to)));
  mesh.visible = true;
}

function trail(from, to, wide = 0.012, lasts = 0.07) {
  const t = fx.trails.find(t => t.userData.left <= 0);
  if (!t) return;
  stretch(t, from, to, wide);
  t.userData.left = t.userData.whole = lasts;
}

function pin(x, y, z, dir) {
  const t = fx.tacks;
  const i = (t.next = (t.next + 1) % 120);
  _o.position.set(x, y, z);
  _v.set(x - dir[0], y - dir[1], z - dir[2]);
  _o.up.set(0, 1, 0);
  _o.lookAt(_v);
  _o.scale.setScalar(1);
  _o.updateMatrix();
  t.mesh.setMatrixAt(i, _o.matrix);
  t.mesh.instanceMatrix.needsUpdate = true;
}

function flare(x, y, z, hex, strength, far, lasts) {
  fx.lamps.push({ x, y, z, color: new THREE.Color(hex).multiplyScalar(strength), far, left: lasts, whole: lasts });
  if (fx.lamps.length > 5) fx.lamps.shift();
}

// A figure torn apart: every part flies on its own, bounces and lies where it stops.
function tear(f, joints, push) {
  fx.wrecks.set(
    f.id,
    joints.map(m => ({
      at: V3().setFromMatrixPosition(m),
      turn: new THREE.Quaternion().setFromRotationMatrix(m),
      v: V3(
        push[0] * (0.6 + Math.random() * 0.7) + loose() * 6,
        2 + Math.random() * 4.5,
        push[1] * (0.6 + Math.random() * 0.7) + loose() * 6,
      ),
      spin: V3(loose() * 16, loose() * 16, loose() * 16),
      still: false,
    })),
  );
}

function clearFx() {
  fx.wrecks.clear();
  fx.lamps.length = 0;
  fx.pulled.length = 0;
  fx.drops.life.fill(0);
  fx.drops.size.fill(0);
  fx.stains.grow.length = 0;
  for (const [m, n] of [
    [fx.stains.mesh, STAINS],
    [fx.tacks.mesh, 120],
  ]) {
    for (let i = 0; i < n; i++) m.setMatrixAt(i, _hidden);
    m.instanceMatrix.needsUpdate = true;
  }
  for (const t of fx.trails) {
    t.visible = false;
    t.userData.left = 0;
  }
}

const _spinQ = new THREE.Quaternion();
const SHOTLIGHT = new THREE.Color(PALETTE.red).multiplyScalar(DARK ? 2.4 : 0.5);
function moveFx(dt, r) {
  const d = fx.drops;
  const { level } = mill;
  for (let i = 0; i < DROPS; i++) {
    if (d.life[i] <= 0) {
      d.size[i] = 0;
      continue;
    }
    const j = i * 3;
    d.life[i] -= dt;
    d.v[j + 1] -= d.heavy[i] * dt;
    const x = (d.at[j] += d.v[j] * dt);
    const y = (d.at[j + 1] += d.v[j + 1] * dt);
    const z = (d.at[j + 2] += d.v[j + 2] * dt);
    const c = cellOf(level, x, z);
    if (!(c >= 0 && c < level.n) || level.solid[c]) {
      d.life[i] = 0;
      continue;
    }
    if (y < level.floor[c] + 0.02) {
      if (d.wet[i] && gory() && Math.random() < 0.3) stain(x, level.floor[c], z, V3(0, 1, 0), 0.16 + Math.random() * 0.3);
      d.life[i] = 0;
    } else if (d.life[i] < 0.2) d.size[i] *= 0.9;
  }
  const { mesh } = d;
  for (const name of ['position', 'color', 'size', 'soft', 'v']) mesh.geometry.attributes[name].needsUpdate = true;
  mesh.material.uniforms.uTall.value = innerHeight * renderer.getPixelRatio() * 0.9;
  for (const g of fx.stains.grow) {
    g.t = Math.min(1, g.t + dt / g.slow);
    const k = 0.15 + 0.85 * Math.sqrt(g.t);
    fx.stains.mesh.setMatrixAt(g.i, _j.copy(g.m).scale(_v.set(k, k, 1)));
    fx.stains.mesh.instanceMatrix.needsUpdate = true;
  }
  fx.stains.grow = fx.stains.grow.filter(g => g.t < 1);
  for (const t of fx.trails)
    if (t.userData.left > 0) {
      t.userData.left -= dt;
      t.material.opacity = Math.max(0, t.userData.left / t.userData.whole) * 0.8;
      if (t.userData.left <= 0) t.visible = false;
    }
  for (const l of fx.lamps) l.left -= dt;
  fx.lamps = fx.lamps.filter(l => l.left > 0);
  for (const list of fx.wrecks.values())
    for (const p of list) {
      if (p.still) continue;
      p.v.y -= 18 * dt;
      const x = p.at.x + p.v.x * dt;
      const z = p.at.z + p.v.z * dt;
      const c = cellOf(level, x, z);
      const y = p.at.y + p.v.y * dt;
      if (level.solid[c] || level.floor[c] > p.at.y + 0.3) {
        p.v.x *= -0.35;
        p.v.z *= -0.35;
      } else {
        p.at.x = x;
        p.at.z = z;
      }
      const low = level.floor[cellOf(level, p.at.x, p.at.z)] + 0.1;
      p.at.y = Math.max(low, y);
      if (y <= low) {
        if (p.v.y < -3 && gory()) stain(p.at.x, low - 0.1, p.at.z, V3(0, 1, 0), 0.4 + Math.random() * 0.5);
        p.v.y *= -0.28;
        p.v.x *= 0.62;
        p.v.z *= 0.62;
        p.spin.multiplyScalar(0.55);
        if (p.v.length() < 0.6) p.still = true;
      } else if (gory() && Math.random() < dt * 14) spray(p.at.x, p.at.y, p.at.z, [0, 0, 0], 1, { size: 0.045, spread: 0.6 });
      p.turn.premultiply(_spinQ.setFromAxisAngle(_v.copy(p.spin).normalize(), p.spin.length() * dt));
    }
  // Moving lights: guns, and shots in the air.
  const near = [
    ...fx.lamps.map(l => ({ ...l, k: l.left / l.whole })),
    ...r.shots.slice(-4).map(s => ({ x: s.x, y: s.y, z: s.z, color: SHOTLIGHT, far: 4.5, k: 1 })),
  ].slice(-LIGHTS);
  for (let i = 0; i < LIGHTS; i++) {
    const l = near[i];
    if (!l) {
      lights.at[i].set(0, -99, 0, 0.001);
      continue;
    }
    lights.at[i].set(l.x, l.y, l.z, l.far);
    lights.glow[i].set(l.color.r * l.k, l.color.g * l.k, l.color.b * l.k);
  }
  const n = Math.min(40, r.shots.length);
  fx.darts.count = n;
  for (let i = 0; i < n; i++) {
    const s = r.shots[i];
    _o.up.set(0, 1, 0);
    _o.position.set(s.x, s.y, s.z);
    _v.set(s.x + s.vx, s.y + s.vy, s.z + s.vz);
    _o.lookAt(_v);
    _o.scale.setScalar(1.25);
    _o.rotateZ(s.age * 9);
    _o.updateMatrix();
    fx.darts.setMatrixAt(i, _o.matrix);
  }
  fx.darts.instanceMatrix.needsUpdate = true;
  fx.dartGlow.forEach((s, i) => {
    s.visible = i < n;
    if (i < n) s.position.set(r.shots[i].x, r.shots[i].y, r.shots[i].z);
  });
  const eye = camera.position;
  const p = fx.lint.geometry.attributes.position;
  const time = shared_.uTime.value;
  fx.lint.visible = !calm();
  if (!calm()) {
    const wrap = (v, o) => o + ((((v - o) % 16) + 16) % 16);
    for (let i = 0; i < p.count; i++)
      p.setXYZ(
        i,
        wrap(p.getX(i) + Math.sin(time * 0.5 + i) * dt * 0.2, eye.x - 8),
        wrap(p.getY(i) - dt * 0.09, eye.y - 8),
        wrap(p.getZ(i) + Math.cos(time * 0.4 + i) * dt * 0.2, eye.z - 8),
      );
    p.needsUpdate = true;
  }
}

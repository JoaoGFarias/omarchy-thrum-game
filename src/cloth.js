// ---- Cloth: every surface, drawn from the theme's colours -------------------------------------------------------------
// A surface is a colour picture and a relief, both made here. The whole mill is woven, so a fine weave lies over all.
const DARK = PALETTE.mode === 'dark';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix_ = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const tone = (a, b, k) => blend(a, b, k);
const dice = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Noise that repeats after p cells, so surfaces join without a seam.
function grain(x, y, p, s = 0) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = x - i;
  const b = y - j;
  const u = a * a * (3 - 2 * a);
  const v = b * b * (3 - 2 * b);
  const at = (m, n) => dice((((m % p) + p) % p) + s * 97, (((n % p) + p) % p) + s * 31);
  return mix_(mix_(at(i, j), at(i + 1, j), u), mix_(at(i, j + 1), at(i + 1, j + 1), u), v);
}

const cloud = (u, v, p, s) =>
  grain(u * p, v * p, p, s) * 0.55 + grain(u * p * 2, v * p * 2, p * 2, s + 1) * 0.28 + grain(u * p * 4, v * p * 4, p * 4, s + 2) * 0.17;

// The theme's colours as the mill wears them. In a light theme everything is bleached and stands in white mist.
// Some themes have a red for yellow and for orange. Lamps and wood then turn the mill red, so those two keep their lightness and get a warm hue.
function warm(hex, hue) {
  const c = new THREE.Color(hex);
  const hsl = c.getHSL({}, THREE.SRGBColorSpace);
  const at = hsl.h * 360;
  return hsl.s < 0.15 || (at > 18 && at < 70)
    ? hex
    : '#' + c.setHSL(hue / 360, Math.min(0.75, hsl.s), Math.max(0.5, hsl.l), THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace);
}

const DIP = Object.fromEntries(['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'magenta', 'accent'].map(n => [n, PALETTE[n]]));
DIP.orange = warm(DIP.orange, 28);
DIP.yellow = warm(DIP.yellow, 42);
const _dim = DARK ? '#000000' : '#ffffff';
const NIGHT = DARK ? tone(PALETTE.background, '#000000', 0.25) : tone(PALETTE.background, '#ffffff', 0.2);
const HUES = {
  brick: tone(tone(PALETTE.red, PALETTE.orange, 0.55), DARK ? tone(PALETTE.muted, '#5a2418', 0.55) : '#f4efe8', DARK ? 0.55 : 0.5),
  mortar: tone(PALETTE.foreground, DARK ? PALETTE.background : '#ffffff', 0.62),
  plank: tone(tone(DIP.orange, DIP.yellow, 0.5), DARK ? tone(PALETTE.muted, '#76583a', 0.6) : '#f2ead8', DARK ? 0.62 : 0.52),
  tile: tone(PALETTE.foreground, DARK ? '#ffffff' : '#ffffff', DARK ? 0.12 : 0.72),
  plaster: tone(PALETTE.foreground, DARK ? DIP.yellow : '#ffffff', DARK ? 0.25 : 0.7),
  flags: tone(PALETTE.foreground, DARK ? PALETTE.muted : '#ffffff', DARK ? 0.45 : 0.5),
  cobbles: tone(tone(PALETTE.blue, PALETTE.foreground, 0.72), DARK ? PALETTE.muted : '#ffffff', 0.4),
  iron: tone(PALETTE.muted, DARK ? PALETTE.foreground : '#30323c', DARK ? 0.35 : 0.55),
};

const BLOOD = tone(PALETTE.red, '#7a0010', 0.55);
const GORE = tone(PALETTE.red, '#3a0008', 0.62);
const BRASS = tone(DIP.yellow, DIP.orange, 0.35);
const LINEN = tone(PALETTE.foreground, DIP.yellow, DARK ? 0.3 : 0.35);

// paint(u, v) gives [height 0 to 1, red, green, blue, dye 0 to 1, gloss 0 to 1] for a point of the surface.
function surface(size, deep, paint) {
  const n = size * size;
  const high = new Float32Array(n);
  const color = new Uint8Array(n * 4);
  const relief = new Uint8Array(n * 4);
  for (let y = 0, i = 0; y < size; y++)
    for (let x = 0; x < size; x++, i++) {
      const p = paint((x + 0.5) / size, (y + 0.5) / size);
      high[i] = p[0];
      for (let k = 0; k < 3; k++) color[i * 4 + k] = clamp(p[k + 1], 0, 1) * 255;
      color[i * 4 + 3] = clamp(p[4], 0, 1) * 255;
      relief[i * 4 + 2] = clamp(p[5], 0, 1) * 255;
      relief[i * 4 + 3] = 255;
    }
  for (let y = 0, i = 0; y < size; y++)
    for (let x = 0; x < size; x++, i++) {
      const row = y * size;
      const e = high[row + ((x + 1) % size)] - high[row + ((x + size - 1) % size)];
      const s = high[((y + 1) % size) * size + x] - high[((y + size - 1) % size) * size + x];
      relief[i * 4] = clamp(0.5 - e * deep, 0, 1) * 255;
      relief[i * 4 + 1] = clamp(0.5 - s * deep, 0, 1) * 255;
    }
  const make = (data, srgb) => {
    const t = new THREE.DataTexture(data, size, size);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: make(color, true), relief: make(relief, false) };
}

const lit_ = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function makeSurfaces() {
  const hues = Object.fromEntries(Object.entries(HUES).map(([k, v]) => [k, rgb(v)]));
  const shade = DARK ? 1 : 0.55; // how far dirt and joints darken: less in a light theme
  const dark = (v, k) => 1 - (1 - v) * k;
  return {
    // Four metres of wall: bricks of half a metre, rough and unequal, each pushed a little in or out.
    brick: surface(512, 3.2, (u, v) => {
      const row = Math.floor(v * 20);
      const at = u * 8 + (row % 2) * 0.5;
      const i = Math.floor(at);
      const fx = (at - i) * 0.5;
      const fy = (v * 20 - row) * 0.2;
      const wob = (cloud(u, v, 16, 3) - 0.5) * 0.022;
      const edge = Math.min(fx, 0.5 - fx, fy, 0.2 - fy) + wob;
      const face = smooth(0.006, 0.022, edge);
      const id = dice(((i % 8) + 8) % 8, row + 50);
      const rough = cloud(u, v, 24, 7);
      const hue = lit_(hues.brick, dark(0.72 + id * 0.42 + (rough - 0.5) * 0.35, shade + 0.2));
      const burnt = id > 0.86 ? 0.62 : 1;
      const joint = lit_(hues.mortar, 0.5 + rough * 0.3);
      const old = dark(0.8 + cloud(u, v, 4, 11) * 0.4, shade + 0.25);
      return [
        face * (0.7 + id * 0.3) + rough * 0.18,
        ...[0, 1, 2].map(k => mix_(joint[k], hue[k] * dark(burnt, shade), face) * old),
        0,
        0.12 * face,
      ];
    }),
    plank: surface(512, 2.6, (u, v) => {
      const at = u * 16;
      const i = Math.floor(at);
      const f = at - i;
      const id = dice(i, 9);
      const edge = Math.min(f, 1 - f);
      const run = grain(u * 128, v * 4 + id * 8, 128, 5) * 0.6 + grain(u * 64, v * 8 + id * 4, 64, 6) * 0.4;
      const knot = grain(u * 16, v * 8, 16, 21) > 0.86 ? 0.75 : 1;
      const gap = smooth(0.02, 0.08, edge);
      const nail = Math.hypot((f - 0.5) * 0.25, ((v * 4 + id * 0) % 2) - 1.9) < 0.012 ? 0.3 : 1;
      const k = dark((0.62 + id * 0.3 + run * 0.35) * knot, shade + 0.15) * mix_(0.35, 1, gap) * nail;
      return [gap * 0.8 + run * 0.25, ...lit_(hues.plank, k), 0, 0.2];
    }),
    tile: surface(512, 2.4, (u, v) => {
      const row = Math.floor(v * 20);
      const at = u * 10 + (row % 2) * 0.5;
      const i = Math.floor(at);
      const fx = (at - i) * 0.4;
      const fy = (v * 20 - row) * 0.2;
      const edge = Math.min(fx, 0.4 - fx, fy, 0.2 - fy);
      const face = smooth(0.004, 0.011, edge);
      const dome = smooth(0.0, 0.035, edge);
      const id = dice(((i % 10) + 10) % 10, row + 7);
      const crack = id > 0.93 ? smooth(0.0, 0.01, Math.abs(fx - 0.2 + (fy - 0.1) * 0.8 + (cloud(u, v, 32, 2) - 0.5) * 0.06)) : 1;
      const dirt = dark(0.72 + cloud(u, v, 5, 4) * 0.5, shade + 0.25);
      const k = mix_(0.42, (0.86 + id * 0.14) * mix_(0.5, 1, crack), face) * dirt;
      return [dome * 0.9 + crack * 0.05, ...lit_(hues.tile, k), 0, 0.85 * face];
    }),
    plaster: surface(256, 2, (u, v) => {
      const q = cloud(u, v, 6, 8);
      const w = cloud(u, v, 24, 9);
      const chip = smooth(0.62, 0.66, q);
      return [w * 0.25 + (1 - chip) * 0.5, ...lit_(hues.plaster, dark(mix_(0.8 + w * 0.25, 0.5 + w * 0.2, chip), shade + 0.2)), 0, 0.08];
    }),
    flags: surface(512, 2.4, (u, v) => {
      const row = Math.floor(v * 4);
      const at = u * 3 + dice(row, 3);
      const i = Math.floor(at);
      const fx = (at - i) * 1.33;
      const fy = v * 4 - row;
      const wob = (cloud(u, v, 12, 31) - 0.5) * 0.05;
      const edge = Math.min(fx, 1.33 - fx, fy, 1 - fy) + wob;
      const face = smooth(0.012, 0.05, edge);
      const id = dice(((i % 3) + 3) % 3, row + 77);
      const q = cloud(u, v, 16, 33);
      return [
        face * (0.75 + id * 0.15) + q * 0.3,
        ...lit_(hues.flags, mix_(0.3, dark(0.62 + id * 0.24 + q * 0.3, shade + 0.2), face)),
        0,
        0.3 * face * (0.5 + q),
      ];
    }),
    boards: surface(512, 2.2, (u, v) => {
      const at = v * 14;
      const i = Math.floor(at);
      const f = at - i;
      const id = dice(i, 19);
      const long = u * 2 + id * 2;
      const j = Math.floor(long);
      const g = long - j;
      const edge = Math.min(f, 1 - f);
      const end = Math.min(g, 1 - g) * 8;
      const run = grain(u * 6 + id * 6, v * 112, 112, 15) * 0.6 + grain(u * 12, v * 56, 56, 16) * 0.4;
      const gap = Math.min(smooth(0.02, 0.09, edge), smooth(0.01, 0.05, end));
      const own = dice(i, (((j % 2) + 2) % 2) + 40);
      const wear = dark(0.75 + cloud(u, v, 5, 17) * 0.45, shade + 0.2);
      return [
        gap * 0.8 + run * 0.2,
        ...lit_(hues.plank, dark(0.52 + own * 0.28 + run * 0.3, shade + 0.15) * mix_(0.3, 1, gap) * wear),
        0,
        0.28,
      ];
    }),
    // Setts: worn stones of unequal length in rows, wet between.
    cobbles: surface(512, 2.6, (u, v) => {
      const row = Math.floor(v * 13);
      const wide = 8 + ((row * 5) % 3);
      const at = u * wide + dice(row, 61) + (cloud(u, v, 5, 45) - 0.5) * 0.5;
      const i = Math.floor(at);
      const high = v * 13 - row;
      const fx = ((at - i) * 4) / wide;
      const fy = (high * 4) / 13;
      const long = 4 / wide;
      const wob = (cloud(u, v, 20, 41) - 0.5) * 0.05;
      const edge = Math.min(fx, long - fx, fy, 4 / 13 - fy) + wob;
      const id = dice(((i % wide) + wide) % wide, row + 200);
      const face = smooth(0.008, 0.045, edge);
      const dome = smooth(0, 0.05, edge);
      const q = cloud(u, v, 32, 43);
      const wet = smooth(0.5, 0.62, cloud(u, v, 3, 44));
      const hue = [0, 1, 2].map(k => mix_(hues.cobbles[k], hues.flags[k], id));
      const top = dark((0.56 + id * 0.3 + q * 0.3) * mix_(1, 0.72, wet), shade + 0.2);
      return [dome * (0.42 + id * 0.14) + q * 0.2, ...lit_(hue, mix_(0.3, top, face)), 0, mix_(0.22, 0.9, wet) * mix_(1, 0.5, face)];
    }),
    iron: surface(256, 1.6, (u, v) => {
      const q = cloud(u, v, 8, 51);
      const w = cloud(u, v, 32, 52);
      const rust = smooth(0.58, 0.72, q);
      const r = rgb(tone(PALETTE.orange, '#40200c', 0.45));
      const k = 0.7 + w * 0.4;
      return [
        w * 0.4,
        mix_(hues.iron[0] * k, r[0] * k, rust * 0.7),
        mix_(hues.iron[1] * k, r[1] * k, rust * 0.7),
        mix_(hues.iron[2] * k, r[2] * k, rust * 0.7),
        0,
        0.6 * (1 - rust),
      ];
    }),
    // Plain cloth, taking its colour from what wears it: a coarse basket weave with worn places.
    cloth: surface(256, 2.6, (u, v) => {
      const n = 32;
      const x = u * n;
      const y = v * n;
      const over = (Math.floor(x) + Math.floor(y)) % 2;
      const fx = (x % 1) - 0.5;
      const fy = (y % 1) - 0.5;
      const bow = Math.cos((over ? fy : fx) * Math.PI) * 0.5 + Math.cos((over ? fx : fy) * Math.PI) * 0.5;
      const q = cloud(u, v, 8, 71);
      const k = 0.6 + bow * 0.4 + (q - 0.5) * 0.35;
      return [bow * 0.9 + q * 0.3, k, k, k, 1, 0.05];
    }),
    metal: surface(128, 1, (u, v) => {
      const w = cloud(u, v, 16, 81);
      const s = grain(u * 4, v * 128, 128, 82);
      const k = 0.72 + w * 0.2 + s * 0.16;
      return [w * 0.3 + s * 0.2, k, k, k, 1, 0.9];
    }),
    skin: surface(128, 0.35, (u, v) => {
      const w = cloud(u, v, 16, 91);
      const k = 0.72 + w * 0.4;
      return [w, k, k, k, 1, 0.25];
    }),
  };
}

// The fine weave over everything: a twill, seen only from close by.
function makeWeave() {
  return surface(128, 1.6, (u, v) => {
    const n = 16;
    const x = Math.floor(u * n);
    const y = Math.floor(v * n);
    const over = (((x + y) % 4) + 4) % 4 < 2;
    const fx = u * n - x - 0.5;
    const fy = v * n - y - 0.5;
    const k = Math.cos((over ? fy : fx) * Math.PI);
    return [k, 0.72 + k * 0.28, 0.72 + k * 0.28, 0.72 + k * 0.28, 1, 0];
  });
}

// One way of lighting for walls, figures and hands. Lamps that stand still are worked out beforehand and arrive as a
// colour (aLit) and the way it comes from (aWay); up to eight moving lights are added for every point.
const LIGHTS = 8;
const lights = {
  at: Array.from({ length: LIGHTS }, () => new THREE.Vector4()),
  glow: Array.from({ length: LIGHTS }, () => new THREE.Vector3()),
};

const _mist = new THREE.Color(NIGHT);
const shared_ = {
  uAt: { value: lights.at },
  uGlow: { value: lights.glow },
  uMist: { value: _mist },
  uFar: { value: new THREE.Vector2(DARK ? 12 : 10, DARK ? 75 : 62) },
  uWeave: { value: null },
  uWeaveRelief: { value: null },
  uRim: { value: new THREE.Color(DARK ? tone(PALETTE.foreground, PALETTE.accent, 0.35) : tone(PALETTE.foreground, '#000000', 0.5)) },
  uTime: { value: 0 },
  uEmber: { value: new THREE.Color(PALETTE.orange) },
  uHurt: { value: new THREE.Color(DARK ? '#ffffff' : PALETTE.red) },
};

function woven(skin, kind = 'wall') {
  const figure = kind !== 'wall';
  return new THREE.ShaderMaterial({
    defines: { [kind.toUpperCase()]: 1, ...(figure ? { FIGURE: 1 } : {}), ...(DARK ? { NIGHT: 1 } : {}) },
    side: kind === 'wall' ? THREE.FrontSide : THREE.DoubleSide,
    uniforms: {
      ...shared_,
      uMap: { value: skin.map },
      uRelief: { value: skin.relief },
      uLit: { value: new THREE.Color(1, 1, 1) },
      uWay: { value: new THREE.Vector3(0, 1, 0) },
    },
    vertexShader: `
      attribute vec3 aDye; attribute float aMark;
      #ifdef WALL
        attribute vec3 aLit; attribute vec3 aWay;
      #endif
      #ifdef CROWD
        attribute vec3 iLit; attribute vec3 iWay; attribute vec3 iState;
      #endif
      uniform vec3 uLit; uniform vec3 uWay;
      varying vec3 vAt; varying vec3 vUp; varying vec2 vUv; varying vec3 vDye; varying vec3 vLit; varying vec3 vWay; varying float vMark; varying vec3 vState;
      void main() {
        vec4 at = vec4(position, 1.0); vec3 up = normal;
        #ifdef USE_INSTANCING
          at = instanceMatrix * at; up = mat3(instanceMatrix) * up;
        #endif
        at = modelMatrix * at; up = mat3(modelMatrix) * up;
        vAt = at.xyz; vUp = normalize(up); vUv = uv; vDye = aDye; vMark = aMark; vState = vec3(0.0);
        #ifdef WALL
          vLit = aLit; vWay = aWay;
        #else
          vLit = uLit; vWay = uWay;
        #endif
        #ifdef CROWD
          vLit = iLit; vWay = iWay; vState = iState; float strong = smoothstep(0.12, 0.3, max(vDye.r, max(vDye.g, vDye.b)) - min(vDye.r, min(vDye.g, vDye.b))); vDye = mix(vDye, iState.z > 1.5 ? vDye.brg : iState.z > 0.5 ? vDye.gbr : vDye, strong);   // the same patches in other colours, the linen as it is
        #endif
        gl_Position = projectionMatrix * viewMatrix * at;
        #ifdef HAND
          gl_Position.z = gl_Position.z * 0.06 - gl_Position.w * 0.94;   // hands are drawn in front of any wall
        #endif
      }`,
    fragmentShader: `
      uniform sampler2D uMap, uRelief, uWeave, uWeaveRelief; uniform vec4 uAt[${LIGHTS}]; uniform vec3 uGlow[${LIGHTS}]; uniform vec3 uMist, uRim, uEmber, uHurt; uniform vec2 uFar; uniform float uTime;
      varying vec3 vAt; varying vec3 vUp; varying vec2 vUv; varying vec3 vDye; varying vec3 vLit; varying vec3 vWay; varying float vMark; varying vec3 vState;
      void main() {
        vec4 skin = texture2D(uMap, vUv); vec4 relief = texture2D(uRelief, vUv); vec3 up = normalize(vUp); vec3 eye = cameraPosition - vAt; float far = length(eye); eye /= far;
        #ifdef FIGURE
          if (!gl_FrontFacing) up = -up;
        #endif
        vec3 q0 = dFdx(vAt), q1 = dFdy(vAt); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv);
        vec3 t = q0 * s1.y - q1 * s0.y, b = q1 * s0.x - q0 * s1.x; float big = max(dot(t, t), dot(b, b)); float inv = big > 0.0 ? inversesqrt(big) : 0.0;
        vec2 tilt = relief.xy * 2.0 - 1.0; vec3 albedo = skin.rgb;
        #ifdef WALL
          float close = smoothstep(9.0, 1.5, far); vec2 fine = vUv * 14.0; albedo *= mix(1.0, texture2D(uWeave, fine).r * 1.12, close * 0.75); tilt += (texture2D(uWeaveRelief, fine).xy * 2.0 - 1.0) * close * 0.55;
          albedo = mix(albedo, dot(albedo, vec3(0.45, 0.4, 0.15)) * vDye * 1.9, clamp(vMark, 0.0, 1.0));
        #else
          albedo = mix(albedo, albedo * vDye, skin.a);
        #endif
        vec3 n = normalize(up + (t * tilt.x + b * tilt.y) * inv * 0.9);
        float lean = length(vWay); vec3 way = lean > 0.001 ? vWay / lean : up;
        float front = dot(n, way), sheen = pow(max(dot(n, normalize(way + eye)), 0.0), 24.0) * relief.b;
        vec3 light = vLit * (mix(1.0, max(front, 0.0) * 1.55 + 0.12, lean) + sheen * 1.4);
        for (int i = 0; i < ${LIGHTS}; i++) {
          vec3 to = uAt[i].xyz - vAt; float d = length(to); if (d > uAt[i].w) continue; to /= d; float fade = 1.0 - d / uAt[i].w;
          light += uGlow[i] * fade * fade * (max(dot(n, to), 0.0) * 0.85 + 0.15 + pow(max(dot(n, normalize(to + eye)), 0.0), 20.0) * relief.b * 0.8);
        }
        float peak = max(light.r, max(light.g, light.b)); if (peak > 1.15) light *= (1.15 + (peak - 1.15) / (1.0 + (peak - 1.15) * 0.8)) / peak;   // near a lamp the light flattens out instead of burning white
        vec3 color = albedo * light;
        #ifdef FIGURE
          float edge = pow(1.0 - max(dot(up, eye), 0.0), 2.6);
          #ifdef NIGHT
            color += uRim * edge * (0.16 + 0.35 * dot(vLit, vec3(0.33)));
          #else
            color = mix(color, uRim * 0.25, edge * 0.55);
          #endif
          color = mix(color, uEmber * 2.4, clamp(vMark * (0.12 + vState.y), 0.0, 1.0));
          color = mix(color, uHurt, vState.x * 0.75);
        #endif
        #ifndef HAND
          float haze = smoothstep(uFar.x, uFar.y, far); color = mix(color, uMist, haze * 0.92);
        #endif
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

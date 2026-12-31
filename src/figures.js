// ---- Figures: the Seconds, the hands with their tools, and what lies about -----------------------------------------
// A figure is eleven stiff parts of cloth on joints. Parts of one kind are drawn together for the whole crowd.
const JOINTS = ['hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR'];
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
const dyeOf = hex => new THREE.Color(hex);
// Collects shapes for one part: [geometry, place, colour, ember].
class Doll {
  constructor() {
    this.P = [];
    this.N = [];
    this.U = [];
    this.D = [];
    this.M = [];
  }
  add(geometry, [x = 0, y = 0, z = 0] = [], { turn = [0, 0, 0], size = [1, 1, 1], dye = '#ffffff', ember = 0, uv = 2.4 } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), V3(...size));
    const n3 = new THREE.Matrix3().getNormalMatrix(m);
    const point = V3();
    const n = V3();
    const color = dyeOf(dye);
    const rough = dye === LINEN ? 1 : 0;
    for (let i = 0; i < g.attributes.position.count; i++) {
      point.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m);
      n.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(n3).normalize();
      this.P.push(point.x, point.y, point.z);
      this.N.push(n.x, n.y, n.z);
      const a = Math.abs(n.x);
      const b = Math.abs(n.y);
      const d = Math.abs(n.z);
      if (b >= a && b >= d) this.U.push(point.x * uv, point.z * uv);
      else if (a >= d) this.U.push(point.z * uv, point.y * uv);
      else this.U.push(point.x * uv, point.y * uv);
      const k = 0.93 + 0.14 * dice(i >> 2, 3) * rough;
      this.D.push(color.r * k, color.g * k, color.b * k);
      this.M.push(ember);
    }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, data, size] of [
      ['position', this.P, 3],
      ['normal', this.N, 3],
      ['uv', this.U, 2],
      ['aDye', this.D, 3],
      ['aMark', this.M, 1],
    ])
      g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    return g;
  }
}

const ball = (r = 1, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const tube = (r0, r1, len, sides = 9) => new THREE.CylinderGeometry(r0, r1, len, sides, 1);
const brick_ = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const ring = (r, w, arc = Math.PI * 2) => new THREE.TorusGeometry(r, w, 7, 22, arc);
const turned = list =>
  new THREE.LatheGeometry(
    list.map(([r, y]) => new THREE.Vector2(r, y)),
    14,
  );
// A limb hangs down from its joint: a stuffed sleeve, thicker in the middle, with a seam along it.
function limb(doll, len, r0, r1, dye, seam) {
  doll.add(
    turned(
      [
        [0.01, 0.05],
        [r0 * 0.8, 0.03],
        [r0, -0.05],
        [r0 * 1.12, -len * 0.4],
        [r1, -len + 0.05],
        [r1 * 0.7, -len],
        [0.01, -len - 0.01],
      ].reverse(),
    ),
    [],
    { dye },
  );
  for (let i = 1; i < 6; i++)
    doll.add(tube(0.008, 0.008, r0 * 0.9, 4), [0, (-len * i) / 6, r0 * 1.02], {
      turn: [0, 0, Math.PI / 2 + (i % 2 ? 0.5 : -0.5)],
      dye: seam,
    });
  return doll;
}

const hang = (doll, x, y, z, len, dye, tilt = 0) =>
  doll.add(tube(0.008, 0.005, len, 4), [x, y - len / 2, z], { dye, turn: [tilt, 0, tilt * 0.6] });

// Where each joint sits on the one before it, by kind, and the part that hangs from it. All face +z.
const DOLLS = {
  remnant() {
    const linen = LINEN;
    const dark = DARK ? tone(LINEN, NIGHT, 0.55) : tone(LINEN, '#20222c', 0.45);
    const seam = DARK ? '#1a1418' : '#2a2430';
    const patch = [DIP.yellow, DIP.green, DIP.magenta, DIP.cyan].map(h => tone(h, linen, 0.35));
    const part = () => new Doll();
    const chest = part().add(
      turned([
        [0.02, -0.12],
        [0.2, -0.08],
        [0.25, 0.1],
        [0.235, 0.28],
        [0.27, 0.44],
        [0.2, 0.58],
        [0.08, 0.63],
        [0.02, 0.64],
      ]),
      [],
      { size: [1.12, 1, 0.8], dye: linen },
    );
    chest
      .add(brick_(0.2, 0.22, 0.03), [-0.1, 0.32, 0.2], { turn: [-0.08, -0.2, 0.18], dye: patch[0] })
      .add(brick_(0.17, 0.15, 0.03), [0.12, 0.08, 0.2], { turn: [0.1, 0.2, -0.2], dye: patch[1] })
      .add(brick_(0.24, 0.2, 0.03), [0.05, 0.36, -0.215], { dye: patch[2], turn: [0.05, 0, 0.1] });
    for (let i = 0; i < 7; i++)
      chest.add(tube(0.011, 0.011, 0.11, 4), [0.03 + (i % 2) * 0.012, -0.02 + i * 0.075, 0.222 - Math.abs(i - 3) * 0.004], {
        turn: [0, 0, Math.PI / 2 + (i % 2 ? 0.45 : -0.45)],
        dye: seam,
      });
    for (let i = 0; i < 9; i++)
      hang(
        chest,
        Math.sin(i * 2.4) * 0.24,
        0.05 + (i % 3) * 0.12,
        Math.cos(i * 2.4) * 0.17,
        0.18 + (i % 4) * 0.07,
        i % 2 ? patch[i % 4] : linen,
        0.1,
      );
    chest.add(ball(0.11, 8, 6), [0.24, 0.06, 0.03], { size: [0.8, 1.2, 0.8], dye: '#f2ece0' });
    // A sack for a head, tied at the neck, with one seam where a face should be.
    const head = part()
      .add(
        turned([
          [0.02, -0.04],
          [0.1, -0.02],
          [0.075, 0.03],
          [0.15, 0.1],
          [0.175, 0.22],
          [0.15, 0.33],
          [0.08, 0.38],
          [0.02, 0.385],
        ]),
        [],
        { size: [0.96, 1, 1.05], dye: linen },
      )
      .add(ring(0.085, 0.018), [0, 0.03, 0], { turn: [Math.PI / 2, 0, 0], dye: DIP.red });
    head.add(brick_(0.016, 0.24, 0.02), [0, 0.2, 0.176], { dye: seam, ember: 1 });
    for (let i = 0; i < 5; i++)
      head.add(tube(0.01, 0.01, 0.085, 4), [0, 0.11 + i * 0.046, 0.182 - Math.abs(i - 2) * 0.007], {
        turn: [0, 0, Math.PI / 2 + (i % 2 ? 0.3 : -0.3)],
        dye: seam,
      });
    head
      .add(brick_(0.07, 0.045, 0.02), [-0.078, 0.235, 0.158], { dye: seam, turn: [0, -0.45, 0.2], ember: 0.8 })
      .add(brick_(0.05, 0.05, 0.02), [0.08, 0.22, 0.158], { dye: seam, turn: [0, 0.45, 0.7], ember: 0.8 });
    hang(head, 0.09, 0.03, 0.09, 0.26, DIP.red, 0.1);
    hang(head, 0.05, 0.03, 0.12, 0.18, DIP.red, 0.05);
    const fore = side => {
      const doll = limb(part(), 0.4, 0.062, 0.05, linen, seam);
      doll.add(ball(0.075, 9, 7), [0, -0.44, 0.01], { size: [0.8, 1.2, 0.7], dye: dark });
      for (let i = 0; i < 6; i++)
        doll.add(tube(0.006, 0.003, 0.17, 4), [(i - 2.5) * 0.018, -0.55, 0.02 + (i % 2) * 0.02], {
          dye: '#e8ecf2',
          turn: [(i - 2) * 0.09, 0, (i - 2.5) * 0.1],
          ember: side > 0 ? 0.9 : 0,
        });
      return doll;
    };
    return {
      at: [
        [0, 0.92, 0],
        [0, 0.1, 0],
        [0, 0.63, 0.02],
        [-0.29, 0.5, 0],
        [0, -0.38, 0],
        [0.29, 0.5, 0],
        [0, -0.38, 0],
        [-0.12, -0.04, 0],
        [0, -0.44, 0],
        [0.12, -0.04, 0],
        [0, -0.44, 0],
      ],
      parts: [
        part()
          .add(ball(0.2, 12, 8), [0, 0.02, 0], { size: [1.1, 0.75, 0.85], dye: dark })
          .add(brick_(0.3, 0.3, 0.03), [0.02, -0.16, 0.15], { dye: patch[3], turn: [0.1, 0, 0.06] })
          .add(brick_(0.32, 0.26, 0.03), [0, -0.14, -0.15], { dye: dark, turn: [-0.1, 0, 0] }),
        chest,
        head,
        limb(part(), 0.38, 0.075, 0.06, linen, seam).add(tube(0.085, 0.09, 0.12), [0, -0.18, 0], { dye: patch[1] }),
        fore(-1),
        limb(part(), 0.38, 0.075, 0.06, linen, seam),
        fore(1),
        limb(part(), 0.44, 0.1, 0.075, dark, seam),
        limb(part(), 0.42, 0.075, 0.055, linen, seam).add(brick_(0.12, 0.08, 0.25), [0, -0.43, 0.05], { dye: dark }),
        limb(part(), 0.44, 0.1, 0.075, dark, seam).add(tube(0.1, 0.095, 0.13), [0, -0.3, 0], { dye: patch[0] }),
        limb(part(), 0.42, 0.075, 0.055, linen, seam).add(brick_(0.12, 0.08, 0.25), [0, -0.43, 0.05], { dye: dark }),
      ],
    };
  },
  // A long coat, a bowler hat, and a weaver's magnifying glass where the face should be.
  overlooker() {
    const coat = DARK ? tone(PALETTE.magenta, NIGHT, 0.45) : tone(PALETTE.magenta, '#1c1828', 0.55);
    const black = DARK ? tone(PALETTE.foreground, '#000000', 0.72) : '#26232e';
    const brass = BRASS;
    const part = () => new Doll();
    const chest = part()
      .add(
        turned([
          [0.02, -0.14],
          [0.19, -0.1],
          [0.17, 0.1],
          [0.2, 0.42],
          [0.24, 0.62],
          [0.13, 0.74],
          [0.05, 0.78],
          [0.01, 0.78],
        ]),
        [],
        { size: [1.15, 1, 0.75], dye: coat },
      )
      .add(brick_(0.09, 0.6, 0.03), [0, 0.33, 0.165], { dye: '#efe9dc', turn: [-0.05, 0, 0] })
      .add(brick_(0.05, 0.44, 0.03), [0, 0.36, 0.185], { dye: DIP.red, turn: [-0.05, 0, 0] });
    for (const s of [-1, 1])
      chest
        .add(brick_(0.11, 0.5, 0.03), [s * 0.1, 0.42, 0.165], { dye: coat, turn: [-0.04, 0, s * -0.16] })
        .add(ball(0.018, 6, 5), [s * 0.05, 0.1, 0.17], { dye: brass });
    chest.add(ring(0.16, 0.01, Math.PI), [0.02, 0.2, 0.16], { dye: brass, turn: [0, 0, Math.PI], size: [1, 0.5, 1] });
    const head = part()
      .add(tube(0.05, 0.06, 0.16), [0, 0.02, 0], { dye: black })
      .add(ball(0.13), [0, 0.18, -0.03], { dye: black, size: [1, 1.15, 0.95] })
      .add(ring(0.145, 0.03), [0, 0.19, 0.12], { dye: brass })
      .add(tube(0.13, 0.13, 0.05, 20), [0, 0.19, 0.11], { turn: [Math.PI / 2, 0, 0], dye: '#ffffff', ember: 1.6 })
      .add(ball(0.045, 8, 6), [0, 0.19, 0.14], { dye: '#200000', size: [1, 1, 0.5] });
    head
      .add(
        turned([
          [0.27, 0.27],
          [0.28, 0.29],
          [0.17, 0.3],
          [0.168, 0.4],
          [0.12, 0.475],
          [0.01, 0.49],
        ]),
        [0, 0, -0.02],
        { dye: black },
      )
      .add(tube(0.172, 0.172, 0.045, 14), [0, 0.32, -0.02], { dye: DIP.red });
    const hips = part()
      .add(
        turned([
          [0.36, -0.62],
          [0.37, -0.6],
          [0.27, -0.25],
          [0.2, 0.06],
          [0.02, 0.08],
        ]),
        [],
        { size: [1.05, 1, 0.85], dye: coat },
      )
      .add(brick_(0.03, 0.62, 0.03), [0, -0.3, 0.255], { dye: black, turn: [-0.2, 0, 0] });
    const fore = doll => {
      doll.add(ball(0.06, 8, 6), [0, -0.52, 0], { dye: '#efe9dc' });
      for (let i = 0; i < 4; i++)
        doll.add(tube(0.012, 0.007, 0.2, 5), [(i - 1.5) * 0.026, -0.64, 0.01], { dye: '#efe9dc', turn: [0.12, 0, (i - 1.5) * 0.12] });
      return doll;
    };
    return {
      at: [
        [0, 1.16, 0],
        [0, 0.08, 0],
        [0, 0.78, 0.02],
        [-0.27, 0.62, 0],
        [0, -0.48, 0],
        [0.27, 0.62, 0],
        [0, -0.48, 0],
        [-0.1, -0.1, 0],
        [0, -0.52, 0],
        [0.1, -0.1, 0],
        [0, -0.52, 0],
      ],
      parts: [
        hips,
        chest,
        head,
        limb(part(), 0.48, 0.065, 0.05, coat, black),
        fore(limb(part(), 0.48, 0.05, 0.04, coat, black)),
        limb(part(), 0.48, 0.065, 0.05, coat, black),
        fore(limb(part(), 0.48, 0.05, 0.04, coat, black)),
        limb(part(), 0.52, 0.07, 0.055, black, coat),
        limb(part(), 0.5, 0.055, 0.045, black, coat).add(brick_(0.1, 0.07, 0.27), [0, -0.51, 0.06], { dye: black }),
        limb(part(), 0.52, 0.07, 0.055, black, coat),
        limb(part(), 0.5, 0.055, 0.045, black, coat).add(brick_(0.1, 0.07, 0.27), [0, -0.51, 0.06], { dye: black }),
      ],
    };
  },
  // Broad, bent forward, with cropping shears for hands.
  shearman() {
    const hide = DARK ? tone(PALETTE.red, DIP.orange, 0.3) : tone(PALETTE.red, '#3a1420', 0.3);
    const dark = tone(hide, DARK ? NIGHT : '#1c1420', 0.6);
    const pale = LINEN;
    const steel = DARK ? '#dfe6f2' : '#aab2c2';
    const part = () => new Doll();
    const chest = part()
      .add(ball(0.34, 16, 12), [0, 0.3, 0.02], { size: [1.28, 1.02, 0.95], dye: hide })
      .add(ball(0.24), [0, 0.02, 0], { size: [1.1, 0.9, 0.9], dye: dark })
      .add(brick_(0.3, 0.32, 0.03), [-0.12, 0.36, 0.33], { dye: pale, turn: [-0.35, -0.25, 0.2] })
      .add(brick_(0.22, 0.2, 0.03), [0.2, 0.2, 0.3], { dye: tone(DIP.yellow, hide, 0.3), turn: [0, 0.4, -0.3] });
    for (let i = 0; i < 9; i++)
      chest.add(tube(0.014, 0.014, 0.13, 4), [Math.sin((i / 8) * 2.4 - 1.2) * 0.34, 0.55 - Math.abs(i - 4) * 0.045, 0.2], {
        dye: '#1a1014',
        turn: [0.4, 0, i % 2 ? 0.4 : -0.4],
      });
    for (let i = 0; i < 12; i++)
      hang(
        chest,
        Math.sin(i * 1.7) * 0.36,
        0.32 - (i % 3) * 0.1,
        -0.12 + Math.cos(i * 1.7) * 0.24,
        0.3 + (i % 4) * 0.09,
        i % 3 ? hide : pale,
        0.15,
      );
    const head = part()
      .add(ball(0.15), [0, 0.06, 0.06], { size: [1, 0.95, 1.1], dye: pale })
      .add(brick_(0.22, 0.018, 0.02), [0, 0.0, 0.215], { dye: '#1a1014' });
    for (let i = 0; i < 6; i++) head.add(tube(0.008, 0.008, 0.07, 4), [-0.09 + i * 0.036, 0, 0.222], { dye: '#1a1014' });
    for (const s of [-1, 1]) head.add(ball(0.03, 8, 6), [s * 0.065, 0.09, 0.19], { dye: '#140808', ember: 1.4 });
    for (let i = 0; i < 7; i++) hang(head, (i - 3) * 0.04, 0.16, -0.04, 0.3, i % 2 ? hide : dark, -0.5);
    const blade = doll => {
      for (const s of [-1, 1])
        doll.add(new THREE.ConeGeometry(0.055, 0.62, 4), [s * 0.045, -0.78, 0.02], {
          size: [0.5, 1, 1.4],
          turn: [Math.PI, 0.78, s * 0.1],
          dye: steel,
          ember: 0.25,
        });
      return doll.add(ring(0.07, 0.024), [0, -0.45, 0], { dye: steel }).add(ball(0.09, 9, 7), [0, -0.42, 0], { dye: dark });
    };
    return {
      at: [
        [0, 0.82, 0],
        [0, 0.1, 0.1],
        [0, 0.52, 0.24],
        [-0.42, 0.44, 0.04],
        [0, -0.42, 0],
        [0.42, 0.44, 0.04],
        [0, -0.42, 0],
        [-0.17, -0.02, 0],
        [0, -0.4, 0],
        [0.17, -0.02, 0],
        [0, -0.4, 0],
      ],
      parts: [
        part().add(ball(0.22, 12, 8), [], { size: [1.15, 0.85, 0.9], dye: dark }),
        chest,
        head,
        limb(part(), 0.42, 0.12, 0.09, hide, pale),
        blade(limb(part(), 0.4, 0.09, 0.07, pale, hide)),
        limb(part(), 0.42, 0.12, 0.09, hide, pale),
        blade(limb(part(), 0.4, 0.09, 0.07, pale, hide)),
        limb(part(), 0.4, 0.13, 0.09, dark, pale),
        limb(part(), 0.38, 0.085, 0.06, hide, pale).add(brick_(0.15, 0.09, 0.3), [0, -0.38, 0.06], { dye: dark }),
        limb(part(), 0.4, 0.13, 0.09, dark, pale),
        limb(part(), 0.38, 0.085, 0.06, hide, pale).add(brick_(0.15, 0.09, 0.3), [0, -0.38, 0.06], { dye: dark }),
      ],
    };
  },
};

// The later kinds. Those with fewer parts leave the others empty.
const NOTHING = () => new Doll().add(new THREE.TetrahedronGeometry(0.0001));
const SCALE = { foreman: 1.24 };
const STILL = Array(10).fill([0, 0, 0]);
Object.assign(DOLLS, {
  // A knot of fluff with two sparks in it.
  lint() {
    const pale = DARK ? tone(LINEN, '#ffffff', 0.2) : tone(LINEN, '#8a8494', 0.25);
    const doll = new Doll();
    doll.add(ball(0.19, 9, 7), [], { dye: pale });
    for (let i = 0; i < 11; i++)
      doll.add(ball(0.09 + dice(i, 21) * 0.05, 7, 5), [Math.sin(i * 2.4) * 0.17, (i / 10 - 0.5) * 0.3, Math.cos(i * 2.4) * 0.17], {
        dye: i % 3 ? pale : tone([DIP.yellow, DIP.cyan, DIP.magenta][i % 3], pale, 0.4),
      });
    for (let i = 0; i < 14; i++)
      doll.add(tube(0.008, 0.002, 0.26, 4), [Math.sin(i * 1.7) * 0.24, (dice(i, 22) - 0.5) * 0.3, Math.cos(i * 1.7) * 0.24], {
        dye: pale,
        turn: [i, 0, i * 1.3],
      });
    for (const s of [-1, 1]) doll.add(ball(0.032, 7, 5), [s * 0.075, 0.05, 0.2], { dye: DIP.orange, ember: 1.6 });
    return { at: [[0, 0.3, 0], ...STILL], parts: [doll, ...STILL.map(NOTHING)] };
  },
  // A tailor's dummy on its stand, with pins for fingers. Without the pins it is only a dummy.
  dummy() {
    const cloth = tone(DIP.yellow, LINEN, 0.72);
    const wood = tone(HUES.plank, '#2a1608', 0.3);
    const seam = '#3a2c28';
    const part = () => new Doll();
    const chest = part()
      .add(
        turned([
          [0.02, -0.2],
          [0.2, -0.16],
          [0.17, 0.04],
          [0.22, 0.3],
          [0.25, 0.44],
          [0.12, 0.6],
          [0.075, 0.66],
          [0.075, 0.74],
          [0.02, 0.75],
        ]),
        [],
        { size: [1.15, 1, 0.82], dye: cloth },
      )
      .add(ball(0.065, 10, 8), [0, 0.8, 0], { dye: wood });
    for (let i = 0; i < 10; i++)
      chest.add(tube(0.006, 0.006, 0.07, 4), [0, -0.1 + i * 0.07, 0.19 + Math.sin((i / 9) * 3) * 0.015], { dye: seam, turn: [0, 0, 1.57] });
    for (const y of [0.02, 0.3]) chest.add(ring(0.235, 0.006), [0, y, 0], { size: [1.05, 0.8, 1], turn: [Math.PI / 2, 0, 0], dye: seam });
    const pins = doll => {
      for (let i = 0; i < 5; i++)
        doll.add(tube(0.008, 0.002, 0.34, 4), [(i - 2) * 0.022, -0.52, 0.02], {
          dye: '#eef2fa',
          ember: 0.5,
          turn: [0.1, 0, (i - 2) * 0.13],
        });
      return doll;
    };
    const arm = () => limb(part(), 0.36, 0.06, 0.05, cloth, seam);
    return {
      at: [[0, 0.98, 0], [0, 0.08, 0], [0, 0, 0], [-0.27, 0.42, 0], [0, -0.36, 0], [0.27, 0.42, 0], [0, -0.36, 0], ...STILL.slice(6)],
      parts: [
        part()
          .add(
            turned([
              [0.02, -0.2],
              [0.17, -0.18],
              [0.24, 0],
              [0.2, 0.12],
              [0.02, 0.14],
            ]),
            [],
            { size: [1.1, 1, 0.85], dye: cloth },
          )
          .add(tube(0.028, 0.028, 0.72), [0, -0.52, 0], { dye: wood })
          .add(tube(0.05, 0.3, 0.07, 16), [0, -0.93, 0], { dye: wood }),
        chest,
        NOTHING(),
        arm(),
        pins(limb(part(), 0.36, 0.05, 0.04, cloth, seam)),
        arm(),
        pins(limb(part(), 0.36, 0.05, 0.04, cloth, seam)),
        NOTHING(),
        NOTHING(),
        NOTHING(),
        NOTHING(),
      ],
    };
  },
  // A roll of cloth, taller than your waist, with an eye at each end.
  bolt() {
    const hue = DARK ? tone(DIP.cyan, DIP.blue, 0.4) : tone(DIP.blue, '#1c2440', 0.3);
    const core = tone(HUES.plank, '#2a1608', 0.4);
    const doll = new Doll();
    doll.add(tube(0.58, 0.58, 1.25, 22), [], { dye: hue, turn: [0, 0, Math.PI / 2] });
    for (const x of [-0.36, 0, 0.36])
      doll.add(tube(0.588, 0.588, 0.1, 22), [x, 0, 0], { dye: x ? DIP.yellow : LINEN, turn: [0, 0, Math.PI / 2] });
    for (const s of [-1, 1]) {
      for (const r of [0.5, 0.38, 0.26]) doll.add(ring(r, 0.02), [s * 0.63, 0, 0], { dye: LINEN, turn: [0, Math.PI / 2, 0] });
      doll
        .add(tube(0.13, 0.13, 0.12, 14), [s * 0.64, 0, 0], { dye: core, turn: [0, 0, Math.PI / 2] })
        .add(ball(0.06, 8, 6), [s * 0.71, 0, 0], { dye: PALETTE.red, ember: 1.5 });
    }
    doll.add(brick_(1.2, 0.05, 0.34), [0, 0.56, 0.12], { dye: tone(hue, '#ffffff', 0.25), turn: [0.22, 0, 0] });
    return { at: [[0, 0.6, 0], ...STILL], parts: [doll, ...STILL.map(NOTHING)] };
  },
  // A remnant wound round a carding drum: its chest is all wire.
  carder() {
    const made = DOLLS.remnant();
    const iron = DARK ? '#8b93a6' : '#6a7080';
    const wire = '#eef2fa';
    const drum = new Doll().add(tube(0.42, 0.42, 0.74, 20), [0, 0.34, 0.02], { dye: iron, turn: [0, 0, Math.PI / 2] });
    for (let i = 0; i < 60; i++) {
      const t = i * 0.62;
      const x = ((i % 12) - 5.5) * 0.06;
      drum.add(tube(0.009, 0.003, 0.17, 4), [x, 0.34 + Math.cos(t) * 0.48, 0.02 + Math.sin(t) * 0.48], {
        dye: wire,
        ember: 0.25,
        turn: [t, 0, 0],
      });
    }
    for (const s of [-1, 1]) drum.add(tube(0.3, 0.3, 0.06, 18), [s * 0.41, 0.34, 0.02], { dye: BRASS, turn: [0, 0, Math.PI / 2] });
    drum.add(tube(0.17, 0.2, 0.3), [0, -0.02, 0], { dye: DIP.red });
    made.parts[1] = drum;
    made.at[2] = [0, 0.72, 0.1];
    made.at[3] = [-0.5, 0.42, 0];
    made.at[5] = [0.5, 0.42, 0];
    return made;
  },
  // An overlooker grown huge, with a crown of needles and the mill's thread wound round it.
  foreman() {
    const made = DOLLS.overlooker();
    const red = DARK ? tone(PALETTE.red, NIGHT, 0.25) : tone(PALETTE.red, '#30101c', 0.3);
    for (let i = 0; i < 13; i++)
      made.parts[2].add(tube(0.016, 0.003, 0.42, 5), [Math.sin((i / 13) * 6.283) * 0.2, 0.5, Math.cos((i / 13) * 6.283) * 0.2 - 0.02], {
        dye: '#eef2fa',
        ember: 0.5,
        turn: [Math.cos((i / 13) * 6.283) * 0.35, 0, -Math.sin((i / 13) * 6.283) * 0.35],
      });
    for (const s of [-1, 1]) made.parts[1].add(ball(0.18, 12, 9), [s * 0.26, 0.64, 0], { dye: red, size: [1.2, 0.75, 1.1] });
    for (let i = 0; i < 6; i++)
      made.parts[1].add(ring(0.225, 0.016), [0, 0.02 + i * 0.09, 0], {
        dye: i % 2 ? red : DIP.yellow,
        turn: [Math.PI / 2 + (i % 2 ? 0.16 : -0.16), 0, 0],
        size: [1.15, 0.85, 1],
      });
    made.parts[0].add(
      turned([
        [0.4, -0.64],
        [0.41, -0.6],
        [0.36, -0.5],
      ]),
      [],
      { size: [1.05, 1, 0.9], dye: red },
    );
    return made;
  },
});

// The crowd: for each kind one mesh for every part, with places for as many as the level can hold.
const crowd = {};
const MOST = 60;
function buildCrowd() {
  for (const [kind, make] of Object.entries(DOLLS)) {
    const { at, parts } = make();
    const lit = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
    const way = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
    const state_ = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
    const skin = woven(SKINS.cloth, 'crowd');
    const meshes = parts.map(doll => {
      const g = doll.geometry();
      g.setAttribute('iLit', lit);
      g.setAttribute('iWay', way);
      g.setAttribute('iState', state_);
      const m = new THREE.InstancedMesh(g, skin, MOST);
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
      return m;
    });
    crowd[kind] = { at: at.map(a => V3(...a)), meshes, lit, way, state: state_, n: 0 };
  }
}

// How a figure holds itself: turns for every joint as [x, y, z], and how far the hips are off their place.
const _pose = JOINTS.map(() => [0, 0, 0]);
const _hips = [0, 0, 0];
function poseOf(kind, foe, mood) {
  for (const p of _pose) p[0] = p[1] = p[2] = 0;
  _hips[0] = _hips[1] = _hips[2] = 0;
  const [hips, chest, head, armL, foreL, armR, foreR, legL, shinL, legR, shinR] = _pose;
  const walk_ = mood.stride;
  const swing = Math.sin(walk_);
  const lift = Math.cos(walk_);
  const go_ = mood.pace;
  const warn = mood.warn;
  const idle = Math.sin(mood.age * 1.3 + foe.id) * 0.04;
  if (kind === 'lint') {
    hips[0] = walk_ * 0.9;
    hips[2] = Math.sin(mood.age * 2 + foe.id) * 0.2;
    _hips[1] = Math.abs(swing) * 0.14 * go_ + warn * 0.12 + mood.act * 0.35;
    return;
  }
  if (kind === 'bolt') {
    hips[0] = walk_ * 0.55 - warn * 0.35 + Math.sin(mood.age * 60) * 0.03 * warn;
    _hips[1] = -0.35 * mood.down;
    return;
  }
  if (kind === 'dummy') {
    const up = foe.mode === 'idle' ? 0 : 1;
    hips[2] = swing * 0.1 * go_;
    hips[0] = 0.16 * go_;
    armL[0] = -0.12 + up * mix_(-0.9, -2.3, warn) + mood.act * 1.2;
    armR[0] = -0.05 + up * mix_(-0.7, -2.5, warn) + mood.act * 1.2;
    armL[2] = -0.12;
    armR[2] = 0.12;
    foreL[0] = foreR[0] = -0.3 * up;
    if (mood.jolt > 0) {
      hips[0] -= 0.4 * mood.jolt;
      chest[2] = 0.3 * mood.jolt * mood.lean;
    }
    return;
  }
  if (kind === 'remnant' || kind === 'carder') {
    legL[0] = swing * 0.55 * go_;
    legR[0] = -swing * 0.55 * go_;
    shinL[0] = Math.max(0, -lift) * 0.9 * go_;
    shinR[0] = Math.max(0, lift) * 0.9 * go_;
    _hips[1] = Math.abs(lift) * 0.04 * go_;
    hips[2] = swing * 0.07 * go_;
    chest[0] = 0.12 + idle;
    chest[2] = -swing * 0.12 * go_ + 0.05;
    head[2] = 0.22 + Math.sin(mood.age * 0.9 + foe.id * 2) * 0.1;
    head[0] = 0.1;
    armL[0] = -0.35 - swing * 0.4 * go_ + idle;
    armL[2] = -0.14;
    foreL[0] = -0.5;
    armR[0] = mix_(-0.3 + swing * 0.4 * go_, -2.75, warn);
    armR[2] = 0.14;
    foreR[0] = mix_(-0.5, -0.75, warn);
    chest[1] = mix_(0, -0.45, warn);
    head[1] = mix_(0, 0.4, warn);
    if (mood.act > 0) {
      armR[0] = mix_(-0.5, -1.5, mood.act);
      foreR[0] = -0.1;
      chest[1] = 0.5 * mood.act;
      chest[0] = 0.4 * mood.act;
    }
  } else if (kind === 'overlooker' || kind === 'foreman') {
    legL[0] = swing * 0.35 * go_;
    legR[0] = -swing * 0.35 * go_;
    shinL[0] = Math.max(0, -lift) * 0.5 * go_;
    shinR[0] = Math.max(0, lift) * 0.5 * go_;
    chest[0] = 0.06 + idle * 0.5;
    head[0] = mix_(0.08, 0.02, warn);
    head[2] = Math.sin(mood.age * 0.7 + foe.id) * 0.06;
    armL[0] = mix_(0.45, -1.25, warn);
    armL[2] = mix_(-0.18, 0.35, warn);
    foreL[0] = mix_(-0.9, -0.95, warn);
    armR[0] = mix_(0.45, -1.45, warn);
    armR[2] = mix_(0.18, -0.1, warn);
    foreR[0] = mix_(-0.9, -0.15, warn);
    if (mood.act > 0) {
      chest[0] = -0.25 * mood.act;
      head[0] = -0.2 * mood.act;
    }
  } else {
    const lope = go_ * 0.95;
    hips[0] = 0.25;
    chest[0] = mix_(0.5, 0.15, warn) + idle;
    head[0] = -0.55;
    legL[0] = -0.4 + swing * 0.95 * lope;
    legR[0] = -0.4 - swing * 0.95 * lope;
    shinL[0] = 0.5 + Math.max(0, -lift) * 1.0 * lope;
    shinR[0] = 0.5 + Math.max(0, lift) * 1.0 * lope;
    _hips[1] = -0.04 + Math.abs(swing) * 0.09 * lope;
    armL[0] = mix_(-0.5 - swing * 0.7 * lope, -2.5, warn);
    armR[0] = mix_(-0.5 + swing * 0.7 * lope, -2.5, warn);
    armL[2] = mix_(-0.35, -0.75, warn);
    armR[2] = mix_(0.35, 0.75, warn);
    foreL[0] = foreR[0] = mix_(-0.75, -0.5, warn);
    if (mood.act > 0) {
      armL[0] = armR[0] = mix_(-0.4, -1.5, mood.act);
      armL[2] = 0.5 * mood.act;
      armR[2] = -0.5 * mood.act;
      chest[0] = 0.75;
    }
  }
  // Struck: thrown back from the waist. The seams give, and the arms fly.
  if (mood.jolt > 0) {
    const k = mood.jolt;
    chest[0] -= 0.75 * k;
    head[0] -= 0.7 * k;
    chest[2] += 0.35 * k * mood.lean;
    armL[2] -= 1.0 * k;
    armR[2] += 1.0 * k;
    armL[0] += 0.3 * k;
    armR[0] += 0.3 * k;
    _hips[2] -= 0.12 * k;
  }
  if (mood.down > 0) {
    // falling: the knees go, then the whole figure tips back and lies loose
    const k = mood.down;
    const fold = Math.sin(Math.min(1, k * 1.3) * Math.PI);
    legL[0] = mix_(legL[0], -0.25 * mood.lean, k) - fold * 0.6;
    legR[0] = mix_(legR[0], 0.22, k) - fold * 0.5;
    shinL[0] = fold * 1.3 + 0.25 * k;
    shinR[0] = fold * 1.2;
    chest[0] = mix_(chest[0], -0.08, k);
    chest[2] = 0.18 * k * mood.lean;
    head[0] = mix_(head[0], -0.35, k);
    head[2] = 0.5 * k * mood.lean;
    armL[2] = mix_(armL[2], -1.35, k);
    armR[2] = mix_(armR[2], 1.0, k);
    armL[0] = mix_(armL[0], -0.1, k);
    armR[0] = mix_(armR[0], 0.1, k);
    foreL[0] = -0.3;
    foreR[0] = -0.7 * k;
  }
}

const placed_ = JOINTS.map(() => new THREE.Matrix4());
const joint_ = new THREE.Matrix4();
const angles_ = new THREE.Euler();
const _qt = new THREE.Quaternion();
const _one = V3(1, 1, 1);
const _size = V3();
const _base = new THREE.Matrix4();
const _at = V3();
// Works out where every part of a figure is. Its feet stand at (x, y, z); it looks along yaw.
function jointsOf(kind, foe, mood, x, y, z, yaw) {
  poseOf(kind, foe, mood);
  const { at } = crowd[kind];
  const low = mood.down * mood.down * (3 - 2 * mood.down);
  angles_.set(((-low * Math.PI) / 2) * 0.97, Math.PI / 2 - yaw, 0, 'YXZ');
  _base.compose(
    _at.set(x, y + low * 0.15, z),
    _qt.setFromEuler(angles_),
    _size.setScalar((SCALE[kind] ?? 1) * (0.94 + dice(foe.id, 11) * 0.12)),
  );
  for (let i = 0; i < 11; i++) {
    const p = at[i];
    const [rx, ry, rz] = _pose[i];
    angles_.set(rx, ry, rz, 'YXZ');
    joint_.compose(
      _at.set(
        p.x + (i ? 0 : _hips[0]),
        p.y + (i ? 0 : _hips[1] - Math.sin(Math.min(1, mood.down * 1.4) * Math.PI) * 0.3),
        p.z + (i ? 0 : _hips[2]),
      ),
      _qt.setFromEuler(angles_),
      _one,
    );
    placed_[i].multiplyMatrices(i ? placed_[PARENT[i]] : _base, joint_);
  }
  return placed_;
}

// ---- Hands and tools: x right, y up, -z forward, in metres before the eye ----------------------------------------
let hands = null;
function buildHands() {
  const glove = tone(DIP.orange, DARK ? '#2a1a14' : '#5a4030', 0.6);
  const sleeve = tone(PALETTE.blue, DARK ? '#10121c' : '#2c3450', 0.55);
  const steel = DARK ? '#c9d2e0' : '#8d95a6';
  const dark = DARK ? '#3a3d4c' : '#3c4050';
  const wood = tone(HUES.plank, '#2a1608', 0.35);
  const brass = BRASS;
  const z90 = [Math.PI / 2, 0, 0];
  // A flat piece with soft edges, from its outline seen from the side: forward and up, in metres.
  const slab = (list, thick, soft = 0.004) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(list.map(([f, u]) => new THREE.Vector2(f, u))), {
      depth: thick - soft * 2,
      bevelEnabled: true,
      bevelSize: soft,
      bevelThickness: soft,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.translate(0, 0, soft - thick / 2);
    g.rotateY(Math.PI / 2);
    return g;
  };
  const turnedFine = list =>
    new THREE.LatheGeometry(
      list.map(([r, y]) => new THREE.Vector2(r, y)),
      30,
    );
  const finger = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);
  const deep = tone(glove, '#000000', 0.35);
  // A gloved fist round a grip at (x, y, z). s: 1 for the right hand, -1 for the left. The arm goes down and back.
  // A tool that lies on the floor has none.
  let held = true;
  const fist = (doll, x, y, z, side) => {
    if (!held) return doll;
    doll
      .add(ball(0.05, 24, 18), [x + side * 0.017, y - 0.004, z + 0.016], { size: [0.68, 1.02, 0.98], dye: glove, uv: 7 })
      .add(ball(0.03, 18, 14), [x - side * 0.004, y + 0.03, z + 0.03], { size: [1.05, 0.72, 1.1], dye: glove, uv: 7 });
    doll
      .add(finger(0.0135, 0.034), [x - side * 0.026, y + 0.036, z + 0.004], {
        turn: [Math.PI / 2 - 0.12, 0, side * 0.18],
        dye: glove,
        uv: 7,
      })
      .add(finger(0.0125, 0.02), [x - side * 0.03, y + 0.039, z - 0.028], { turn: [Math.PI / 2 + 0.16, 0, 0], dye: glove, uv: 7 });
    for (let i = 0; i < 4; i++) {
      const down = y + 0.012 - i * 0.0225;
      const less = i === 3 ? 0.88 : 1;
      doll
        .add(finger(0.0125 * less, 0.046), [x + side * 0.002, down, z - 0.033 + i * 0.003], {
          turn: [0, 0, Math.PI / 2],
          dye: glove,
          uv: 7,
        })
        .add(finger(0.0122 * less, 0.022), [x - side * 0.031, down - 0.001, z - 0.014 + i * 0.003], {
          turn: [Math.PI / 2, 0, side * 0.12],
          dye: glove,
          uv: 7,
        })
        .add(ball(0.0145 * less, 12, 10), [x + side * 0.028, down + 0.002, z - 0.024 + i * 0.003], { dye: glove, uv: 7 });
    }
    const from = V3(x + side * 0.02, y - 0.022, z + 0.045);
    const way = V3(side * 0.2, -0.42, 0.88).normalize();
    const put = (near, far, r0, r1, dye, uv = 5) => {
      const g = new THREE.CylinderGeometry(r1, r0, far - near, 26);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), way));
      const at = from.clone().addScaledVector(way, (near + far) / 2);
      doll.add(g, [at.x, at.y, at.z], { dye, uv });
    };
    put(-0.012, 0.03, 0.031, 0.036, glove, 7);
    put(0.024, 0.036, 0.04, 0.041, deep, 7);
    put(0.032, 0.05, 0.043, 0.045, sleeve);
    put(0.05, 0.3, 0.041, 0.068, sleeve);
    return doll;
  };
  const kinds = {
    hook: () => {
      const doll = new Doll();
      doll.add(tube(0.0165, 0.0165, 0.15, 18), [0, 0, 0], { turn: [0, 0, Math.PI / 2], dye: wood, uv: 6 });
      for (const x of [-0.074, 0.074]) doll.add(tube(0.0185, 0.0185, 0.012, 18), [x, 0, 0], { turn: [0, 0, Math.PI / 2], dye: brass });
      doll
        .add(tube(0.0085, 0.0115, 0.17, 16), [0, 0.09, -0.012], { dye: steel })
        .add(new THREE.TorusGeometry(0.062, 0.0085, 12, 36, Math.PI), [0, 0.174, -0.074], { turn: [0, Math.PI / 2, 0], dye: steel })
        .add(new THREE.ConeGeometry(0.0086, 0.085, 16), [0, 0.132, -0.133], { turn: [Math.PI + 0.08, 0, 0], dye: '#ffffff' })
        .add(tube(0.016, 0.016, 0.02, 16), [0, 0.022, -0.012], { dye: brass });
      return fist(doll, 0.012, -0.004, 0.006, 1);
    },
    'tack-gun': () => {
      const doll = new Doll();
      doll
        .add(
          slab(
            [
              [-0.03, 0.024],
              [-0.036, 0.058],
              [-0.018, 0.08],
              [0.185, 0.08],
              [0.205, 0.07],
              [0.205, 0.034],
              [0.06, 0.02],
            ],
            0.04,
            0.005,
          ),
          [],
          { dye: dark, uv: 5 },
        )
        .add(
          slab(
            [
              [0.02, 0.079],
              [0.19, 0.079],
              [0.19, 0.089],
              [0.035, 0.089],
            ],
            0.022,
            0.003,
          ),
          [],
          { dye: steel },
        )
        .add(tube(0.0115, 0.0145, 0.12, 18), [0, 0.06, -0.265], { turn: z90, dye: steel })
        .add(tube(0.018, 0.018, 0.022, 20), [0, 0.06, -0.322], { turn: z90, dye: brass })
        .add(tube(0.0085, 0.0085, 0.024, 12), [0, 0.06, -0.3235], { turn: z90, dye: '#08080a' });
      doll
        .add(tube(0.04, 0.04, 0.03, 30), [0, 0.012, -0.15], { turn: [0, 0, Math.PI / 2], dye: brass })
        .add(tube(0.03, 0.03, 0.036, 26), [0, 0.012, -0.15], { turn: [0, 0, Math.PI / 2], dye: dark })
        .add(tube(0.009, 0.009, 0.042, 14), [0, 0.012, -0.15], { turn: [0, 0, Math.PI / 2], dye: brass });
      for (let i = 0; i < 8; i++)
        doll.add(ball(0.0042, 8, 6), [-0.018, 0.012 + Math.sin(i * 0.785) * 0.0225, -0.15 + Math.cos(i * 0.785) * 0.0225], {
          dye: '#ffffff',
        });
      for (let i = 0; i < 4; i++) doll.add(brick_(0.0425, 0.028, 0.004), [0, 0.056, 0.012 - i * 0.009], { dye: steel });
      doll
        .add(
          slab(
            [
              [-0.034, 0.03],
              [0.018, 0.026],
              [-0.002, -0.07],
              [-0.046, -0.066],
            ],
            0.034,
            0.005,
          ),
          [],
          { dye: wood, uv: 6 },
        )
        .add(brick_(0.005, 0.012, 0.012), [-0.008, 0.094, 0.01], { dye: brass })
        .add(brick_(0.005, 0.012, 0.012), [0.008, 0.094, 0.01], { dye: brass })
        .add(brick_(0.005, 0.016, 0.009), [0, 0.095, -0.186], { dye: brass })
        .add(ring(0.022, 0.0032), [0, 0.006, -0.036], { turn: [0, Math.PI / 2, 0], dye: brass });
      return fist(doll, 0.004, -0.018, 0.026, 1);
    },
    'rag-gun': () => {
      const doll = new Doll();
      doll
        .add(
          turnedFine([
            [0.027, 0],
            [0.028, 0.16],
            [0.026, 0.24],
            [0.034, 0.3],
            [0.058, 0.365],
            [0.063, 0.378],
            [0.056, 0.38],
            [0.045, 0.35],
            [0.02, 0.3],
          ]),
          [0, 0.05, -0.02],
          { turn: [-Math.PI / 2, 0, 0], dye: brass, uv: 4 },
        )
        .add(tube(0.03, 0.03, 0.006, 18), [0, 0.05, -0.335], { turn: z90, dye: '#0a0808' });
      for (const z of [-0.06, -0.2]) doll.add(new THREE.TorusGeometry(0.03, 0.0055, 10, 30), [0, 0.05, z], { dye: steel });
      doll
        .add(tube(0.03, 0.028, 0.03, 26), [0, 0.05, -0.012], { turn: z90, dye: steel })
        .add(
          slab(
            [
              [0.21, 0.03],
              [0.2, 0.004],
              [0.03, 0.0],
              [-0.02, -0.012],
              [-0.17, -0.09],
              [-0.2, -0.055],
              [-0.06, 0.03],
              [0.0, 0.036],
            ],
            0.04,
            0.008,
          ),
          [],
          { dye: wood, uv: 6 },
        )
        .add(
          slab(
            [
              [-0.012, 0.06],
              [0.002, 0.062],
              [-0.018, 0.098],
              [-0.036, 0.1],
            ],
            0.012,
            0.003,
          ),
          [0.012, 0, 0],
          { dye: steel },
        );
      [
        [DIP.red, -0.024],
        [DIP.yellow, 0.002],
        [DIP.cyan, 0.026],
      ].forEach(([h, x], i) =>
        doll.add(brick_(0.02, 0.046, 0.008), [x, 0.01 + i * 0.004, -0.385 - i * 0.004], { turn: [0.3, 0, x * 8], dye: h }),
      );
      fist(doll, 0.002, -0.014, 0.05, 1);
      return fist(doll, -0.006, -0.004, -0.16, -1);
    },
    'bobbin-gun': () => {
      const doll = new Doll();
      doll.add(
        slab(
          [
            [-0.05, 0.02],
            [-0.04, 0.075],
            [0.2, 0.08],
            [0.24, 0.06],
            [0.22, 0.02],
          ],
          0.05,
          0.006,
        ),
        [],
        { dye: dark, uv: 5 },
      );
      [DIP.red, DIP.yellow, DIP.cyan, DIP.green].forEach((h, i) => {
        const t = (i * Math.PI) / 2 + 0.4;
        const x = Math.cos(t) * 0.026;
        const y = 0.05 + Math.sin(t) * 0.026;
        doll.add(tube(0.011, 0.011, 0.24, 14), [x, y, -0.27], { turn: z90, dye: steel }).add(tube(0.021, 0.021, 0.06, 18), [x, y, -0.19], {
          turn: z90,
          dye: h,
        });
      });
      doll
        .add(tube(0.05, 0.05, 0.022, 26), [0, 0.05, -0.15], { turn: z90, dye: brass })
        .add(tube(0.045, 0.045, 0.02, 26), [0, 0.05, -0.36], { turn: z90, dye: brass })
        .add(
          slab(
            [
              [-0.034, 0.03],
              [0.018, 0.026],
              [-0.002, -0.07],
              [-0.046, -0.066],
            ],
            0.034,
            0.005,
          ),
          [],
          { dye: wood, uv: 6 },
        );
      return fist(doll, 0.004, -0.018, 0.026, 1);
    },
    shuttle: () => {
      const doll = new Doll();
      doll.add(
        turnedFine([
          [0.001, -0.17],
          [0.02, -0.12],
          [0.034, -0.04],
          [0.034, 0.04],
          [0.02, 0.12],
          [0.001, 0.17],
        ]),
        [0, 0.055, -0.2],
        { turn: z90, dye: wood, uv: 6 },
      );
      for (const s of [-1, 1])
        doll.add(new THREE.ConeGeometry(0.0125, 0.05, 14), [0, 0.055, -0.2 + s * 0.16], {
          turn: [(s * Math.PI) / 2, 0, 0],
          dye: '#ffffff',
        });
      doll.add(tube(0.022, 0.022, 0.11, 18), [0, 0.078, -0.2], { turn: z90, dye: DIP.magenta });
      doll
        .add(
          slab(
            [
              [-0.04, 0.0],
              [-0.04, 0.03],
              [0.32, 0.03],
              [0.32, 0.01],
            ],
            0.03,
            0.004,
          ),
          [],
          { dye: dark, uv: 5 },
        )
        .add(tube(0.006, 0.006, 0.2, 8), [0, 0.03, -0.05], { turn: [0, 0, Math.PI / 2], dye: steel });
      return fist(doll, 0.004, -0.018, 0.026, 1);
    },
    'steam-lance': () => {
      const doll = new Doll();
      doll
        .add(tube(0.015, 0.017, 0.42, 20), [0, 0.05, -0.2], { turn: z90, dye: brass })
        .add(
          turnedFine([
            [0.016, 0],
            [0.034, 0.05],
            [0.036, 0.062],
            [0.026, 0.055],
          ]),
          [0, 0.05, -0.41],
          { turn: [-Math.PI / 2, 0, 0], dye: steel },
        )
        .add(tube(0.037, 0.037, 0.13, 26), [0, 0.092, -0.06], { turn: z90, dye: tone(DIP.red, '#3a1418', 0.35) });
      for (const z of [0.005, -0.125]) doll.add(ball(0.037, 16, 10), [0, 0.092, z], { size: [1, 1, 0.45], dye: brass });
      doll.add(ring(0.024, 0.005), [0.045, 0.092, -0.06], { turn: [0, Math.PI / 2, 0], dye: DIP.yellow });
      for (let i = 0; i < 5; i++) doll.add(tube(0.021, 0.021, 0.008, 18), [0, 0.05, -0.17 - i * 0.02], { turn: z90, dye: wood });
      fist(doll, 0.002, -0.014, 0.05, 1);
      return fist(doll, -0.006, -0.004, -0.2, -1);
    },
  };
  const own = { iLit: new THREE.Color(1, 1, 1), iWay: V3() };
  const skin = woven(SKINS.skin, 'hand');
  skin.uniforms.uLit = { value: own.iLit };
  skin.uniforms.uWay = { value: own.iWay };
  const root = new THREE.Group();
  hands = { root, own, tools: {}, lying: {}, kick: 0, swing: 0, change: 0, now: null };
  for (const [id, make] of Object.entries(kinds)) {
    const m = new THREE.Mesh(make().geometry(), skin);
    m.frustumCulled = false;
    m.visible = false;
    root.add(m);
    hands.tools[id] = m;
  }
  held = false;
  for (const [id, make] of Object.entries(kinds)) hands.lying[id] = make().geometry();
  hands.flash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: burst(),
      color: new THREE.Color(tone(DIP.yellow, '#ffffff', 0.4)).multiplyScalar(DARK ? 2.4 : 1),
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      blending: DARK ? THREE.AdditiveBlending : THREE.NormalBlending,
    }),
  );
  hands.flash.visible = false;
  root.add(hands.flash);
  camera.add(root);
  scene.add(camera);
}

function burst() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const x = canvas.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 60);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.beginPath();
  for (let i = 0; i < 14; i++) {
    const t = (i / 14) * Math.PI * 2;
    const r = i % 2 ? 20 : 62 - dice(i, 3) * 22;
    x.lineTo(64 + Math.cos(t) * r, 64 + Math.sin(t) * r);
  }
  x.fill();
  return new THREE.CanvasTexture(canvas);
}

// ---- Things to pick up ------------------------------------------------------------------------------------------
function goodsShape(what) {
  const doll = new Doll();
  const steel = DARK ? '#d5dcea' : '#8d95a6';
  if (what === 'tacks') {
    doll
      .add(brick_(0.42, 0.22, 0.3), [0, 0.11, 0], { dye: tone(DIP.yellow, '#8a5a20', 0.35) })
      .add(brick_(0.43, 0.07, 0.31), [0, 0.12, 0], {
        dye: DIP.red,
      });
    for (let i = 0; i < 16; i++)
      doll.add(tube(0.02, 0.003, 0.09, 6), [(dice(i, 1) - 0.5) * 0.34, 0.25, (dice(i, 2) - 0.5) * 0.22], {
        dye: steel,
        turn: [dice(i, 3) - 0.5, 0, (dice(i, 4) - 0.5) * 2],
      });
  }
  if (what === 'rags')
    for (let i = 0; i < 4; i++)
      doll
        .add(tube(0.085, 0.085, 0.4, 12), [(i % 2) * 0.19 - 0.09, 0.09 + (i > 1 ? 0.15 : 0), i > 1 ? 0.03 : 0], {
          turn: [Math.PI / 2, 0, 0.1],
          dye: [DIP.red, DIP.cyan, DIP.yellow, DIP.magenta][i],
        })
        .add(tube(0.088, 0.088, 0.05, 12), [(i % 2) * 0.19 - 0.09, 0.09 + (i > 1 ? 0.15 : 0), i > 1 ? 0.03 : 0], {
          turn: [Math.PI / 2, 0, 0],
          dye: '#f2ece0',
        });
  if (what.startsWith('liniment')) {
    const size = what === 'liniment' ? 1 : 1.5;
    doll
      .add(
        turned([
          [0.01, 0],
          [0.1, 0],
          [0.11, 0.03],
          [0.11, 0.22],
          [0.05, 0.3],
          [0.04, 0.36],
          [0.055, 0.37],
          [0.055, 0.41],
          [0.01, 0.41],
        ]),
        [],
        { size: [size, size, size], dye: DIP.green },
      )
      .add(brick_(0.13, 0.13, 0.02), [0, 0.13 * size, 0.103 * size], { size: [size, size, 1], dye: tone(DIP.green, '#06281a', 0.6) })
      .add(brick_(0.09, 0.028, 0.022), [0, 0.13 * size, 0.11 * size], { size: [size, size, 1], dye: '#ffffff' })
      .add(brick_(0.028, 0.09, 0.022), [0, 0.13 * size, 0.11 * size], { size: [size, size, 1], dye: '#ffffff' });
  }
  if (what === 'bobbins')
    [DIP.red, DIP.yellow, DIP.cyan].forEach((h, i) => {
      const x = (i - 1) * 0.2;
      const z = (i % 2) * 0.12;
      doll.add(tube(0.085, 0.085, 0.24, 14), [x, 0.17, z], { dye: h });
      for (const y of [0.03, 0.31]) doll.add(tube(0.11, 0.11, 0.035, 14), [x, y, z], { dye: HUES.plank });
    });
  if (what === 'shuttles')
    for (let i = 0; i < 3; i++)
      doll
        .add(ball(0.1, 12, 8), [0, 0.1 + i * 0.13, (i - 1) * 0.05], {
          size: [2.7, 0.62, 0.8],
          turn: [0, i * 0.5, 0],
          dye: tone(HUES.plank, DIP.orange, 0.3),
        })
        .add(ball(0.05, 8, 6), [0, 0.15 + i * 0.13, (i - 1) * 0.05], { size: [2, 0.7, 1], turn: [0, i * 0.5, 0], dye: DIP.magenta });
  if (what === 'steam') {
    doll
      .add(tube(0.17, 0.17, 0.42, 18), [0, 0.27, 0], { dye: tone(DIP.red, '#3a1418', 0.3) })
      .add(ball(0.17, 14, 8), [0, 0.48, 0], { size: [1, 0.55, 1], dye: BRASS })
      .add(tube(0.04, 0.04, 0.12), [0, 0.6, 0], { dye: BRASS })
      .add(ring(0.09, 0.016), [0, 0.66, 0], { turn: [Math.PI / 2, 0, 0], dye: DIP.yellow });
  }
  if (what === 'padding') {
    doll.add(ball(0.24), [0, 0.3, 0], { size: [1.1, 1.2, 0.55], dye: tone(DIP.blue, LINEN, 0.2) });
    for (let i = -1; i <= 1; i++)
      doll
        .add(tube(0.012, 0.012, 0.42, 5), [i * 0.12, 0.3, 0.13], { dye: '#f2ece0' })
        .add(brick_(0.4, 0.014, 0.02), [0, 0.3 + i * 0.13, 0.13], { dye: '#f2ece0' });
  }
  return doll;
}

function buildGoods(level, goods) {
  const skin = {};
  const spin = [];
  for (const good of goods) {
    const holder = new THREE.Group();
    const lamp = lightAt(
      level,
      level.doors.map(() => 1),
      good.x,
      good.y + 0.5,
      good.z,
      null,
    );
    const own = { iLit: lamp.color.clone().multiplyScalar(1.35), iWay: V3(0, 0.3, 0) };
    holder.position.set(good.x, good.y, good.z);
    if (good.sort === 'card') {
      const sign = cardSign(good.what, 0.62);
      sign.position.y = 1.05;
      holder.add(sign);
    } else {
      let geometry;
      if (good.sort === 'weapon') {
        geometry = hands.lying[good.what].clone();
        geometry.rotateY(Math.PI / 2);
        geometry.scale(3, 3, 3);
        geometry.translate(-0.4, 0.55, 0);
      } else geometry = goodsShape(good.what).geometry();
      const m = propSkin('cloth', own);
      holder.add(new THREE.Mesh(geometry, m));
    }
    const big = good.sort !== 'item';
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softDot(),
        color:
          good.sort === 'card'
            ? DIP[CARD_HUE[good.what]]
            : good.what.startsWith('lin')
              ? DIP.green
              : good.what === 'padding'
                ? DIP.blue
                : DIP.yellow,
        transparent: true,
        opacity: big ? 0.5 : DARK ? 0.24 : 0.34,
        depthWrite: false,
        fog: false,
        blending: DARK ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    );
    halo.scale.setScalar(big ? 2 : 1);
    halo.position.y = big ? 1.05 : 0.25;
    holder.add(halo);
    holder.rotation.y = dice(good.id, 5) * 6;
    mill.root.add(holder);
    mill.goods.push({ holder, turns: big, id: good.id });
    spin.push(holder);
  }
  return skin;
}

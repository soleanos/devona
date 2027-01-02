import * as T from "three";
import { joint, sculpt, sides } from "./sculpt";
export function originHero() {
  const root = new T.Group(),
    hips = joint(root, 0, 0.98),
    chest = joint(hips),
    head = joint(chest, 0, 0.79, 0.02);
  const { oval, loft, line, point, ring, finish } = sculpt();
  const ink = 0x101421,
    cloth = 0x202940,
    plate = 0x3c5067,
    edge = 0x8192a3,
    brass = 0xc49962,
    mint = 0x60ffe1,
    skin = 0xe0a47b;
  loft(chest, cloth, [
    [-0.05, 0.21, 0.14],
    [0.08, 0.187, 0.134],
    [0.22, 0.171, 0.124],
    [0.43, 0.235, 0.159],
    [0.545, 0.267, 0.137],
    [0.6, 0.184, 0.124],
    [0.64, 0.098, 0.09],
  ]);
  loft(chest, skin, [
    [0.56, 0.083, 0.086],
    [0.77, 0.075, 0.075],
  ]);
  loft(
    chest,
    ink,
    [
      [0.53, 0.174, 0.15],
      [0.675, 0.215, 0.179],
      [0.7, 0.22, 0.186],
    ],
    20,
    0.64,
    5.64,
  );
  loft(
    chest,
    mint,
    [
      [0.68, 0.22, 0.185],
      [0.694, 0.222, 0.187],
    ],
    20,
    1.3,
    4.98,
  );
  loft(hips, ink, [
    [-0.09, 0.178, 0.117],
    [0.014, 0.22, 0.15],
    [0.1, 0.19, 0.14],
  ]);
  loft(hips, brass, [
    [0.032, 0.22, 0.155],
    [0.044, 0.218, 0.153],
  ]);
  loft(head, skin, [
    [-0.105, 0.041, 0.045, 0, 0.073],
    [-0.079, 0.088, 0.085, 0, 0.046],
    [-0.01, 0.128, 0.126, 0, 0.018],
    [0.076, 0.14, 0.132],
    [0.16, 0.101, 0.092],
    [0.18, 0.02, 0.02],
  ]);
  oval(head, 0x331f22, 0, 0.082, -0.042, 0.157, 0.16, 0.148);
  oval(head, skin, 0, -0.013, 0.142, 0.017, 0.024, 0.021);
  line(
    head,
    0x8c5349,
    0.003,
    [-0.032, -0.054, 0.133],
    [0, -0.057, 0.136],
    [0.032, -0.052, 0.133],
  );
  for (const s of sides) {
    oval(head, skin, 0.128 * s, 0.01, -0.007, 0.021, 0.043, 0.028);
    oval(
      head,
      0xf5ebdf,
      0.055 * s,
      0.022,
      0.137,
      0.033,
      0.011,
      0.008,
      0.12 * s,
    );
    oval(head, ink, 0.055 * s, 0.022, 0.145, 0.011, 0.012, 0.005);
    line(
      head,
      0x392020,
      0.007,
      [s * 0.022, 0.045, 0.147],
      [s * 0.071, 0.058, 0.132],
      [s * 0.102, 0.051, 0.097],
    );
    line(
      head,
      ink,
      0.005,
      [s * 0.022, 0.028, 0.147],
      [s * 0.065, 0.033, 0.141],
      [s * 0.093, 0.038, 0.12],
    );
    line(
      head,
      mint,
      0.009,
      [s * 0.14, 0.028, -0.041],
      [s * 0.143, -0.006, -0.043],
      [s * 0.126, -0.035, -0.048],
    );
  }
  // Swept locks following the scalp, layered over a dark undercut.
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4,
      h = 0.21 + 0.034 * Math.sin(i * 7),
      x = Math.sin(a),
      z = Math.cos(a),
      tip =
        z > 0.52 ? 0.046 + 0.049 * Math.sin(i) : -0.063 + 0.04 * Math.cos(i);
    loft(
      head,
      [0x38222a, 0x4d302a, 0x241925, 0x56352a][i % 4],
      [
        [tip, 0.001, 0.001, 0.18 * x + 0.04, 0.167 * z - 0.02],
        [0.103, 0.04, 0.043, 0.142 * x, 0.125 * z],
        [h - 0.025, 0.052, 0.049, 0.097 * x - 0.014, 0.077 * z],
        [h, 0.02, 0.024, 0.056 * x - 0.021, 0.04 * z],
        [h + 0.008, 0.001, 0.001, 0.04 * x - 0.049, 0.03 * z],
      ],
      7,
    );
  }
  const limbs = sides.map((s) => {
    const thigh = joint(hips, s * 0.107, -0.008),
      shin = joint(thigh, 0, -0.456),
      boot = joint(shin, 0, -0.42);
    const arm = joint(chest, 0.264 * s, 0.523),
      elbow = joint(arm, 0, -0.306),
      hand = joint(elbow, 0, -0.294);
    loft(thigh, ink, [
      [-0.48, 0.074, 0.08],
      [-0.367, 0.081, 0.093],
      [-0.193, 0.098, 0.116],
      [-0.06, 0.107, 0.133],
      [0.043, 0.093, 0.104],
    ]);
    loft(thigh, plate, [
      [-0.23, 0.099, 0.12],
      [-0.19, 0.102, 0.122],
    ]);
    loft(shin, cloth, [
      [-0.431, 0.068, 0.07],
      [-0.32, 0.058, 0.062],
      [-0.16, 0.085, 0.095, 0, -0.012],
      [0.015, 0.078, 0.084],
    ]);
    oval(shin, plate, 0, -0.016, 0.055, 0.077, 0.089, 0.056);
    for (const y of [-0.307, -0.267])
      loft(shin, edge, [
        [y, 0.071, 0.074],
        [y + 0.012, 0.072, 0.076],
      ]);
    loft(boot, ink, [
      [-0.09, 0.079, 0.153, 0, 0.065],
      [-0.055, 0.084, 0.162, 0, 0.065],
      [-0.013, 0.078, 0.153, 0, 0.057],
      [0.06, 0.069, 0.083],
    ]);
    loft(boot, plate, [
      [-0.097, 0.081, 0.155, 0, 0.065],
      [-0.071, 0.084, 0.161, 0, 0.065],
    ]);
    loft(arm, cloth, [
      [-0.346, 0.062, 0.07],
      [-0.23, 0.072, 0.078],
      [-0.09, 0.086, 0.102],
      [0.038, 0.086, 0.09],
      [0.068, 0.022, 0.025],
    ]);
    loft(arm, plate, [
      [-0.089, 0.1, 0.115, s * 0.012],
      [-0.02, 0.108, 0.122, s * 0.009],
      [0.048, 0.088, 0.103],
      [0.072, 0.043, 0.044],
      [0.076, 0, 0],
    ]);
    loft(arm, brass, [
      [-0.09, 0.101, 0.117, s * 0.012],
      [-0.077, 0.104, 0.121, s * 0.012],
    ]);
    loft(elbow, ink, [
      [-0.32, 0.056, 0.06],
      [-0.17, 0.063, 0.071],
      [-0.08, 0.077, 0.081],
      [0.037, 0.057, 0.063],
    ]);
    loft(elbow, plate, [
      [-0.263, 0.059, 0.069],
      [-0.11, 0.079, 0.087],
      [-0.065, 0.082, 0.091],
    ]);
    line(
      elbow,
      mint,
      0.009,
      [s * 0.038, -0.247, -0.053],
      [s * 0.062, -0.14, -0.059],
      [s * 0.056, -0.114, -0.065],
      [s * 0.052, -0.066, -0.074],
    );
    oval(hand, ink, 0, -0.035, 0, 0.058, 0.078, 0.064);
    for (let j = 0; j < 4; j++)
      oval(
        hand,
        plate,
        s * 0.033,
        -0.074,
        -0.039 + j * 0.025,
        0.024,
        0.037,
        0.014,
      );
    line(
      chest,
      plate,
      0.022,
      [s * 0.22, 0.555, -0.081],
      [s * 0.155, 0.466, -0.133],
      [s * 0.056, 0.355, -0.158],
      [0, 0.313, -0.159],
    );
    line(
      chest,
      brass,
      0.008,
      [s * 0.193, 0.55, -0.106],
      [s * 0.139, 0.466, -0.147],
      [0, 0.326, -0.17],
    );
    line(
      chest,
      edge,
      0.008,
      [s * 0.169, 0.58, 0.087],
      [s * 0.132, 0.464, 0.14],
      [0, 0.262, 0.14],
    );
    const tail = joint(hips, 0, 0.063, -0.021);
    const a = s > 0 ? 1.09 : 3.18,
      b = s > 0 ? 3.1 : 5.19;
    loft(
      tail,
      cloth,
      [
        [-0.796, 0.45, 0.367, s * 0.063, -0.148],
        [-0.57, 0.356, 0.282, s * 0.042, -0.104],
        [-0.25, 0.254, 0.187, s * 0.027, -0.062],
        [0, 0.204, 0.144],
      ],
      12,
      a,
      b,
    );
    loft(
      tail,
      brass,
      [
        [-0.791, 0.452, 0.369, s * 0.063, -0.15],
        [-0.777, 0.448, 0.366, s * 0.062, -0.15],
      ],
      12,
      a,
      b,
    );
    line(
      tail,
      plate,
      0.011,
      [s * 0.112, -0.004, -0.124],
      [s * 0.175, -0.3, -0.239],
      [s * 0.331, -0.789, -0.451],
    );
    return { thigh, shin, boot, arm, elbow, hand, tail };
  });
  ring(chest, brass, 0, 0.32, -0.179, 0.048, 0.009);
  oval(chest, mint, 0, 0.32, -0.18, 0.027, 0.039, 0.013);
  const blade = joint(limbs[0].hand, 0, -0.055, 0);
  line(blade, ink, 0.024, [0, -0.18, 0], [0, 0.21, 0]);
  ring(blade, brass, 0, 0.176, 0, 0.069, 0.012);
  for (const s of sides) {
    point(blade, edge, 0.033, [0, 0.14, 0], [s * 0.187, 0.243, 0]);
    line(
      blade,
      mint,
      0.012,
      [s * 0.045, 0.2, 0],
      [s * 0.057, 0.365, 0],
      [0, 1.28, 0],
    );
  }
  loft(
    blade,
    plate,
    [
      [0.18, 0.038, 0.021],
      [0.355, 0.058, 0.027],
      [1.29, 0.001, 0.001],
    ],
    4,
  );
  line(
    blade,
    0xd4fff8,
    0.007,
    [0, 0.21, 0.024],
    [0, 0.363, 0.029],
    [0, 1.26, 0.002],
  );
  finish();
  const up = new T.Vector3(0, 1, 0),
    aim = new T.Vector3(),
    grip = new T.Quaternion(),
    pose = new T.Quaternion();
  let cycle = 0,
    run = 0,
    lean = 0,
    block = 0;
  function updateAnim(
    dt: number,
    t: number,
    speed: number,
    attack: number,
    guard: boolean,
    dash: boolean,
    _combo: number,
    air: boolean,
  ) {
    const damp = (a: number, b: number) => T.MathUtils.damp(a, b, 13, dt);
    run = damp(run, Math.min(1, speed / 5));
    block = damp(block, guard ? 1 : 0);
    lean = damp(lean, dash ? 0.55 : run * 0.18);
    cycle += dt * (5 + Math.min(7, speed) * 1.12);
    hips.position.y =
      0.974 +
      run * (0.045 * Math.abs(Math.sin(cycle)) - 0.038) -
      block * 0.067 -
      lean * 0.1 +
      0.006 * Math.sin(t * 2.7);
    chest.rotation.set(
      lean + 0.17 * attack,
      0.18 * run * Math.sin(cycle) - 0.54 * block + attack * 0.94,
      0,
    );
    head.rotation.y = -chest.rotation.y * 0.65;
    head.rotation.x = -lean * 0.63;
    limbs.forEach(({ thigh, shin, boot, arm, elbow, tail }, i) => {
      const s = i ? 1 : -1,
        phase = cycle + i * Math.PI,
        step = run * Math.sin(phase);
      thigh.rotation.x = air
        ? s * 0.55 - 0.28
        : step * 0.77 - run * 0.22 - 0.09 - block * (0.35 + s * 0.28);
      thigh.rotation.z = s * (0.084 + block * 0.19);
      shin.rotation.x = air
        ? 0.91
        : 0.17 +
          run * (0.19 + 0.93 * Math.max(0, Math.cos(phase))) +
          block * 0.41;
      boot.rotation.x = -(thigh.rotation.x + shin.rotation.x) * 0.71;
      arm.rotation.x =
        -step * 0.73 +
        0.19 * run -
        0.14 -
        block * 0.58 -
        (i ? 0 : attack * 1.08);
      arm.rotation.z = s * (0.17 + 0.24 * run + 0.32 * block + attack * 0.48);
      elbow.rotation.x = -0.19 - 0.72 * run - block * 0.76;
      tail.rotation.x =
        0.16 + run * 0.48 + lean * 0.32 + Math.sin(t * 4 + i) * 0.055;
      tail.rotation.z = s * (0.044 + 0.065 * run);
    });
    // Aim in character space so the wrist compensates for the elbow and torso.
    const blend = Math.max(block, attack);
    if (blend > 0.001) {
      grip
        .copy(chest.quaternion)
        .multiply(limbs[0].arm.quaternion)
        .multiply(limbs[0].elbow.quaternion)
        .invert();
      aim.set(0.25 + 0.48 * attack, 0.65 - 0.9 * attack, 1).normalize();
      pose.setFromUnitVectors(up, aim).premultiply(grip);
    }
    blade.rotation.set(-1.75, -0.2, 0.72);
    if (blend > 0.001) blade.quaternion.slerp(pose, blend);
  }
  return { root, updateAnim };
}

import * as T from "three";
export function originHero() {
  const root = new T.Group(),
    torso = new T.Group();
  root.add(torso);
  torso.position.y = 0.95;
  const coat = 0x172036,
    ink = 0x0c101f,
    plate = 0x334257,
    skin = 0xe6a57b,
    mint = 0x53ffdf;
  const mats = new Map<number, T.Material>();
  const sphere = new T.SphereGeometry(1, 12, 10),
    box = new T.BoxGeometry(),
    spike = new T.ConeGeometry(1, 1, 6);
  function part(
    p: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = sphere,
  ) {
    if (!mats.has(c))
      mats.set(
        c,
        c === mint
          ? new T.MeshBasicMaterial({ color: c })
          : new T.MeshToonMaterial({ color: c, side: T.DoubleSide }),
      );
    const m = new T.Mesh(g, mats.get(c));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    p.add(m);
    return m;
  }
  part(torso, coat, 0, 0.32, 0, 0.28, 0.44, 0.17);
  part(torso, ink, 0, 0.04, 0, 0.24, 0.14, 0.16);
  part(torso, skin, 0, 0.7, 0, 0.09, 0.16, 0.085);
  part(torso, skin, 0, 0.88, 0.02, 0.162, 0.213, 0.16);
  part(torso, 0x211c28, 0, 0.97, -0.04, 0.186, 0.2, 0.177);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4;
    part(
      torso,
      0x261e28,
      0.136 * Math.cos(a),
      1.05 + 0.054 * Math.sin(i),
      0.115 * Math.sin(a) - 0.03,
      0.076,
      0.24,
      0.092,
      spike,
    ).rotation.set(-0.6, 0.1, -0.65 + 0.46 * Math.cos(a));
  }
  const limbs = [-1, 1].map((side) => {
    const pivot = (x: number, y: number) => {
      const a = new T.Group();
      a.position.set(x, y, 0);
      torso.add(a);
      return a;
    };
    const leg = pivot(side * 0.12, 0.02),
      arm = pivot(side * 0.275, 0.55),
      tail = pivot(side * 0.13, 0.09);
    part(leg, ink, 0, -0.24, 0, 0.108, 0.29, 0.118);
    part(leg, coat, 0, -0.63, 0, 0.085, 0.267, 0.099);
    part(leg, plate, 0, -0.49, 0.07, 0.092, 0.1, 0.047);
    part(leg, ink, 0, -0.877, 0.05, 0.101, 0.091, 0.18);
    part(arm, plate, 0, -0.04, 0, 0.13, 0.15, 0.15);
    part(arm, coat, 0, -0.19, 0, 0.09, 0.22, 0.094);
    part(arm, plate, 0, -0.45, 0.055, 0.086, 0.2, 0.094);
    part(arm, mint, 0, -0.45, -0.04, 0.023, 0.24, 0.019, box);
    part(arm, ink, 0, -0.64, 0.12, 0.077, 0.104, 0.082);
    part(
      torso,
      plate,
      side * 0.11,
      0.655,
      -0.07,
      0.23,
      0.17,
      0.23,
      box,
    ).rotation.z = side * 0.19;
    part(
      torso,
      mint,
      side * 0.09,
      0.67,
      -0.192,
      0.15,
      0.023,
      0.014,
      box,
    ).rotation.z = side * 0.24;
    part(torso, mint, side * 0.164, 0.874, -0.047, 0.023, 0.066, 0.029);
    part(torso, ink, side * 0.067, 0.9, 0.16, 0.034, 0.013, 0.012);
    part(
      torso,
      plate,
      side * 0.05,
      0.32,
      -0.158,
      0.085,
      0.7,
      0.03,
      box,
    ).rotation.z = side * 0.53;
    const cloth = new T.CylinderGeometry(
      0.13,
      0.21,
      0.92,
      9,
      1,
      true,
      side > 0 ? 1.35 : Math.PI,
      1.79,
    );
    part(tail, coat, 0, -0.39, -0.06, 1, 1, 1, cloth);
    return { leg, arm, tail };
  });
  const blade = new T.Group();
  limbs[1].arm.add(blade);
  blade.position.set(0, -0.63, 0.13);
  part(blade, plate, 0, 0, 0.13, 0.29, 0.07, 0.061, box);
  part(
    blade,
    mint,
    0,
    0,
    0.74,
    0.083,
    0.061,
    0.73,
    new T.OctahedronGeometry(1),
  );
  part(blade, plate, 0, 0, 0.43, 0.037, 0.052, 0.7, box);
  let cycle = 0;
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
    cycle += dt * (6 + speed * 0.85);
    const run = Math.min(1, speed / 5),
      s = Math.sin(cycle) * run;
    torso.position.y = 0.95 + Math.abs(s) * 0.054 + Math.sin(t * 2) * 0.012;
    torso.rotation.x = dash ? 0.46 : run * 0.13;
    torso.rotation.y = attack * 1.1;
    limbs.forEach(({ arm, leg, tail }, i) => {
      const sign = i ? 1 : -1;
      leg.rotation.x = air ? sign * 0.65 : sign * s * 0.65;
      arm.rotation.x = guard
        ? -1.35
        : i
          ? -0.2 - attack * 1.72 + s * 0.32
          : -s * 0.65;
      arm.rotation.z = sign * (0.16 + attack * 0.5);
      tail.rotation.x = 0.18 + run * 0.45 + Math.sin(t * 3 + i) * 0.08;
      tail.rotation.z = sign * 0.12;
    });
    blade.rotation.set(0.34 - attack * 1.8, 1.15 - attack * 1.65, 0);
  }
  return { root, updateAnim };
}

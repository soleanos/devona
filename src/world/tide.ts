import * as T from "three";
import { chapters } from "../game/tide";
import { eco } from "./realism";

function random(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function batch(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  count: number,
  light = false,
) {
  const mesh = new T.InstancedMesh(
    geo,
    light
      ? new T.MeshBasicMaterial({ side: T.DoubleSide })
      : new T.MeshStandardMaterial({ roughness: 0.83, side: T.DoubleSide }),
    count,
  );
  mesh.count = 0;
  parent.add(mesh);
  const pose = new T.Object3D();
  return (
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) => {
    if (mesh.count >= count) throw new RangeError("Capacité du décor dépassée");
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(rx, ry, rz);
    pose.updateMatrix();
    mesh.setColorAt(mesh.count, new T.Color(color));
    mesh.setMatrixAt(mesh.count++, pose.matrix);
  };
}
export function wildflowers(parent: T.Object3D, beds: number[][]) {
  const rand = random(801);
  const stems = batch(parent, new T.ConeGeometry(1, 1, 4), beds.length * 200);
  const petals = batch(
    parent,
    new T.SphereGeometry(1, 5, 3),
    beds.length * 160,
  );
  for (const [x, y, z] of beds) {
    for (let i = 0; i < 200; i++) {
      const a = rand() * 6.28,
        r = Math.sqrt(rand()) * 1.35,
        px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r,
        h = 0.16 + rand() * 0.36;
      stems(
        i % 2 ? 0x48743d : 0x88af54,
        px,
        y + h * 0.45,
        pz,
        0.04,
        h,
        0.04,
        Math.sin(a) * 0.5,
        a,
      );
      if (i % 8 === 0)
        for (let j = 0; j < 6; j++) {
          const t = (j * Math.PI) / 3;
          petals(
            i % 24 === 0 ? 0xffaf52 : i % 24 === 8 ? 0xffe8dd : 0xdf86bd,
            px + 0.05 * Math.sin(t),
            y + h,
            pz + 0.05 * Math.cos(t),
            0.037,
            0.023,
            0.064,
            0.2,
            t,
          );
        }
    }
  }
}

export function coastline(level: number) {
  const scene = new T.Scene(),
    cfg = chapters[level],
    rand = random(1996 + level);
  scene.fog = new T.FogExp2(cfg.fog, 0.026);
  scene.background = new T.Color(cfg.sky);
  const sun = new T.DirectionalLight(0xffdfae, 2.7);
  sun.position.set(-9, 12, -7);
  scene.add(sun, new T.HemisphereLight(0xfff4ef, 0x9a8daa, 1.9));
  const sky = new T.Mesh(
    new T.SphereGeometry(115, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new T.Color([0x367db2, 0x251945, 0x060925][level]) },
        low: { value: new T.Color(cfg.sky) },
      },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform vec3 top,low;void main(){
 vec3 n=normalize(v);float d=distance(n,normalize(vec3(-.21,.29,-1.)));
 vec3 c=mix(low,top,smoothstep(.03,.61,n.y))+vec3(1.,.84,.51)*(.1/(d+.06)+2.*(1.-smoothstep(.085,.087,d)));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  const stone = batch(scene, new T.DodecahedronGeometry(1, 0), 600);
  const beam = batch(scene, new T.BoxGeometry(), 800);
  const spire = batch(scene, new T.ConeGeometry(1, 1, 8), 700);
  const glow = batch(scene, new T.BoxGeometry(), 1320, true);
  const rim = batch(scene, new T.TorusGeometry(1, 0.018, 6, 64), 100, true);
  const grass = batch(scene, new T.ConeGeometry(1, 1, 3), 4000);
  const ground = new T.PlaneGeometry(28, 78, 100, 180);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.getAttribute("position"),
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      edge = Math.abs(x) - 5.8 + Math.sin(z * 1.2) * 0.34;
    pos.setY(i, edge > 0 ? -edge * 0.85 : rand() * 0.035 - 0.032);
    const col = new T.Color([0xc3aa7f, 0x70495a, 0x426285][level])
      .lerp(
        new T.Color([0x486935, 0x36233d, 0x283464][level]),
        T.MathUtils.smoothstep(
          Math.abs(x) + rand() * 0.85 + Math.sin(z * 0.45),
          1.2,
          5,
        ),
      )
      .multiplyScalar(0.76 + rand() * 0.27);
    colors.push(...col.toArray());
  }
  ground.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  scene.add(
    new T.Mesh(ground, new T.MeshStandardMaterial({ vertexColors: true })),
  );
  const sea = new T.Mesh(
    new T.PlaneGeometry(200, 190),
    new T.MeshStandardMaterial({
      color: [0x268e92, 0x663963, 0x204588][level],
      roughness: 0.25,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.54;
  scene.add(sea);
  for (let i = 0; i < 250; i++)
    glow(
      i % 4 ? cfg.color : 0xfff2d5,
      (i % 2 ? 1 : -1) * (6 + rand() * 22),
      -0.52,
      rand() * 60 - 40,
      rand() * 2,
      0.01,
      0.025,
    );
  for (let i = 0; i < 90; i++)
    stone(
      i % 2 ? 0x34455d : 0x506273,
      (i % 2 ? 1 : -1) * (14 + rand() * 35),
      -5,
      rand() * 86 - 65,
      4 + rand() * 6,
      8 + rand() * 19,
      6,
      rand() * 0.6,
    );
  for (let i = 0; i < 340; i++) {
    const x = (i % 2 ? 1 : -1) * (5.45 + rand() * 2),
      z = rand() * 51 - 33;
    stone(
      i % 2 ? 0x655f60 : 0x545367,
      x,
      -0.32,
      z,
      0.3 + rand(),
      0.35 + rand() * 0.68,
      0.65,
      rand(),
      rand(),
    );
  }
  for (let i = 0; i < (eco ? 1200 : 3800); i++) {
    const x = (i % 2 ? 1 : -1) * (3.6 + rand() * 2.2),
      z = rand() * 44 - 28,
      h = 0.18 + rand() * 0.66;
    grass(
      i % 5
        ? [0x729149, 0xc57848, 0x628bce][level]
        : [0xd7b659, 0xe7a1a0, 0x9e91ff][level],
      x,
      h * 0.4,
      z,
      0.04,
      h,
      0.05,
      rand() - 0.5,
      rand() * 6,
    );
  }
  for (let i = 0; i < 56; i++) {
    const sign = i % 2 ? 1 : -1,
      x = sign * (5.6 + rand() * 5),
      z = 16 - i * 0.88,
      h = 5 + rand() * 9;
    if (level === 0) {
      beam(0x513b36, x, h * 0.4 - 1, z, 0.4, h + 0.8, 0.4, -sign * 0.07);
      for (let j = 0; j < 10; j++) {
        const r = (1 - j * 0.07) * (1.55 + rand());
        spire(
          [0x154d47, 0x2a6755, 0x48835a][j % 3],
          x + rand() * 0.6,
          h * (0.42 + j * 0.06),
          z,
          r,
          2.8,
          r,
          rand() * 0.18,
          rand() * 6,
        );
      }
      if (i % 3 === 0) {
        beam(0x30222b, x - sign, 3, z, 0.025, 3, 0.025);
        glow(0xffd675, x - sign, 1.65, z, 0.24, 0.53, 0.24);
      }
    } else if (level === 1) {
      beam(0x442743, x, h * 0.45 - 1, z, 1.7, h, 1.8);
      for (let j = 0; j < 12; j++)
        glow(
          j % 4 ? 0xffa15c : 0xffedb5,
          x - sign * 0.87,
          (h * j) / 13,
          z,
          0.04,
          0.18,
          1.27,
        );
      if (i % 4 < 2) {
        rim(cfg.color, x, h, z, 2, 2, 2);
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6;
          glow(
            cfg.color,
            x + 1.73 * Math.sin(a),
            h + 1.73 * Math.cos(a),
            z,
            0.09,
            0.28,
            0.08,
            -a,
          );
        }
        beam(0xf4cb81, x + 0.35, h + 0.35, z, 0.12, 1.4, 0.1, -0.8);
        beam(0xf4cb81, x, h - 0.66, z, 0.08, 1.32, 0.08);
      }
    } else {
      spire(0x709acc, x, h * 0.35, z, 1.45, h, 1.2, -sign * 0.16);
      if (i % 8 < 2)
        for (let j = 0; j < 18; j++) {
          const a = (j * Math.PI) / 36;
          beam(
            0x485481,
            sign * 5.6 * Math.cos(a),
            4 + 6 * Math.sin(a),
            z,
            0.45,
            0.69,
            0.65,
            sign * a,
          );
          glow(
            j % 2 ? 0x76ecff : 0xf9a8ed,
            sign * 5.28 * Math.cos(a),
            4 + 5.68 * Math.sin(a),
            z,
            0.13,
            0.57,
            0.67,
            sign * a,
          );
        }
    }
  }
  for (let i = 0; i < 34; i++) {
    const z = 12 - i * 1.2;
    if (level) beam(0xb79974, 0, 0, z, 6, 0.035, 0.038);
    if (i % 5 === 0)
      for (const side of [-1, 1]) {
        beam(0x322736, side * 4, 0.42, z, 0.17, 0.88, 0.17);
        glow(cfg.color, side * 4, 1, z, 0.22, 0.46, 0.22);
      }
  }
  // The rose window marks the end of the walk.
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    rim(
      i % 2 ? 0xffda86 : cfg.color,
      1.6 * Math.sin(a),
      3 + 1.6 * Math.cos(a),
      -23,
      0.68,
      1.58,
      1,
      -a,
    );
  }
  for (const r of [2.4, 3.3, 3.5]) rim(cfg.color, 0, 3, -23, r, r, r);
  if (level === 0) {
    const beds = [];
    for (let i = 0; i < 16; i++)
      beds.push([(i % 2 ? 1 : -1) * 4.85, 0.02, 11 - i * 2.2]);
    wildflowers(scene, beds);
  } else if (level === 1) {
    // Suspended bronze escapements form an avenue of clock faces.
    for (let i = 0; i < 5; i++) {
      const z = 5 - i * 6;
      for (const side of [-1, 1]) {
        const x = side * 4.85;
        rim(0xffcc79, x, 4, z, 1.95, 1.95, 1);
        rim(0xcb763a, x, 4, z, 1.78, 1.78, 1);
        for (let j = 0; j < 24; j++) {
          const a = (j * Math.PI) / 12;
          beam(
            0xf6c783,
            x + 1.57 * Math.sin(a),
            4 + 1.57 * Math.cos(a),
            z,
            0.065,
            j % 2 ? 0.13 : 0.31,
            0.08,
            -a,
          );
        }
        beam(0xffd18e, x - 0.44, 4.44, z, 0.12, 1.25, 0.1, 0.79);
        beam(0xffd18e, x, 3.35, z, 0.12, 1.3, 0.1);
      }
    }
  } else {
    const glass = batch(scene, new T.OctahedronGeometry(1), 260, true);
    for (let i = 0; i < 12; i++) {
      for (const side of [-1, 1])
        for (let j = 0; j < 10; j++)
          glass(
            [0x6080bf, 0x9648ad, 0x2db5c4, 0xffac7c][(i + j) % 4],
            side * 5.25,
            1.1 + j * 0.68,
            9 - i * 2.75,
            0.15,
            0.65,
            1.3,
          );
    }
  }
  const heart = batch(scene, new T.OctahedronGeometry(1), 4, true);
  for (let i = 0; i < 4; i++)
    heart(
      i % 2 ? cfg.color : 0xffe6aa,
      0,
      3,
      -23,
      0.35,
      1.15,
      0.18,
      (i * Math.PI) / 4,
    );
  const shade = new T.Mesh(
    new T.CircleGeometry(0.65, 32),
    new T.MeshBasicMaterial({
      color: 0x151023,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  scene.add(shade);
  const relic = new T.Group();
  scene.add(relic);
  relic.position.set(-3.35, 1, 7);
  const gem = batch(relic, new T.OctahedronGeometry(0.31), 1, true);
  gem(0xffe789, 0, 0, 0, 0.68, 1.5, 0.68);
  const orbit = batch(relic, new T.TorusGeometry(0.48, 0.015, 6, 36), 2, true);
  orbit(cfg.color, 0, 0, 0, 1, 1, 1);
  orbit(0xffdd97, 0, 0, 0, 1, 1, 1, 0, 1.57);
  const motes = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 1350 }, (_, i) =>
        i % 3 === 0
          ? rand() * 17 - 8
          : i % 3 === 1
            ? rand() * 9
            : rand() * 43 - 28,
      ),
      3,
    ),
  );
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      color: cfg.color,
      size: 0.065,
      transparent: true,
      opacity: 0.85,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  return { scene, dust, sky, relic, shade };
}

export function sentinel(scene: T.Scene, level: number) {
  const body = new T.Group(),
    root = new T.Group();
  scene.add(root);
  root.add(body);
  const shell = batch(body, new T.IcosahedronGeometry(1, 1), 30);
  const horn = batch(body, new T.ConeGeometry(1, 1, 7), 48);
  const fire = batch(body, new T.SphereGeometry(1, 8, 6), 12, true);
  const color = [0x523143, 0x38243e, 0x252955][level];
  shell(color, 0, 0.92, 0, 0.67, 0.67, 0.67);
  shell(0xe4ccab, 0, 1.22, 0.44, 0.49, 0.5, 0.3);
  shell(0x261835, 0, 1.29, 0.68, 0.44, 0.22, 0.11);
  for (const side of [-1, 1]) {
    fire(0xff4a34, 0.175 * side, 1.3, 0.79, 0.103, 0.057, 0.055, side * 0.33);
    horn(0xffe6be, side * 0.39, 1.86, 0.34, 0.125, 0.79, 0.12, -side * 0.41);
    for (let i = 0; i < 6; i++)
      horn(
        i % 2 ? color : 0x835568,
        side * (0.66 + i * 0.14),
        1.24 + i * 0.1,
        0,
        0.19,
        0.95 + i * 0.09,
        0.3,
        -side * (0.24 + i * 0.13),
      );
    for (let i = 0; i < 3; i++)
      horn(
        color,
        side * (0.48 + i * 0.13),
        0.58,
        0.22 - i * 0.22,
        0.16,
        1,
        0.15,
        Math.PI + side * 0.4,
      );
  }
  if (level === 1) {
    const halo = batch(body, new T.TorusGeometry(0.98, 0.04, 5, 36), 2, true);
    halo(0xffb346, 0, 1.44, -0.45, 1, 1, 1);
    halo(0xffd39e, 0, 1.44, -0.45, 0.87, 0.87, 1);
  } else if (level === 2) {
    for (let i = -3; i <= 3; i++)
      horn(
        0x67cdef,
        i * 0.2,
        1.96,
        0,
        0.13,
        1.4 - Math.abs(i) * 0.27,
        0.14,
        -i * 0.18,
      );
  }
  const ring = new T.Mesh(
    new T.RingGeometry(0.96, 1, 64),
    new T.MeshBasicMaterial({
      color: 0xff5544,
      transparent: true,
      opacity: 0.85,
      side: T.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.065;
  ring.visible = false;
  root.add(ring);
  return { body, root, ring };
}

export function releaseWorld(scene: T.Scene) {
  scene.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) obj.dispose();
    if (obj instanceof T.Mesh || obj instanceof T.Points) {
      obj.geometry.dispose();
      for (const mat of [obj.material].flat()) mat.dispose();
    }
  });
  scene.clear();
}

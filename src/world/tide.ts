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

export function coastline(zone: number) {
  const level = [0, 1, 2, 1, 0, 1][zone];
  const scene = new T.Scene(),
    cfg = chapters[zone],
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
  const portal = new T.Group();
  portal.visible = zone !== 0;
  scene.add(portal);
  const rim = batch(portal, new T.TorusGeometry(1, 0.018, 6, 64), 100, true);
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
  if (zone !== 0) {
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
      if (zone === 4) {
        spire(0xd07838, x, 1, z, 3, h * 0.75, 3);
      } else if (zone === 3) {
        beam(0x191733, x, h * 0.62, z, 2, h * 1.6, 1.5);
        for (let j = 0; j < 10; j++)
          glow(
            j % 2 ? 0x62dbff : 0xff3873,
            x - sign * 1.02,
            j * 1.23,
            z,
            0.04,
            0.32,
            1,
          );
        if (i % 6 === 0) beam(0x282442, 0, h + 6, z, 13, 3, 2);
      } else if (zone === 5) {
        beam(0xded1ae, sign * 6, 3, z, 1, 7, 1);
        if (i % 4 < 2) {
          beam(0xffe6be, sign * 5.25, 3, z, 0.52, 6, 0.56);
          glow(0xffbc53, sign * 5.25, 5.75, z, 1, 0.14, 1);
        }
        beam(0x841d32, 0, 0.013, z, 3.8, 0.01, 0.95);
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
  if (zone === 0) {
    // Keep the horizon at eye level as the camera travels down the promenade.
    const panorama = new T.TextureLoader().load("./assets/art/remblai.webp");
    panorama.colorSpace = T.SRGBColorSpace;
    sky.material.uniforms.panorama = { value: panorama };
    sky.material.fragmentShader = `
      varying vec3 v;
      uniform sampler2D panorama;
      void main(){
        vec3 n=normalize(v);
        vec2 uv=vec2(.5+atan(n.x,-n.z)/2.55,.126+asin(n.y)/.98);
        gl_FragColor=texture2D(panorama,uv);
        #include <colorspace_fragment>
      }`;
    sky.material.toneMapped = false;
    sea.material.color.setHex(0x12304d);
    sea.material.fog = false;
    scene.fog = new T.FogExp2(0xffc28e, 0.016);
    sun.position.set(-3, 5, -12);
    const fill = new T.DirectionalLight(0xffead9, 1.65);
    fill.position.set(6, 5, 4);
    scene.add(fill);
    const navy = 0x203246;
    for (let i = 0; i < 32; i++) {
      const z = 18 - 2 * i;
      beam(navy, -5.25, 0.51, z, 0.09, 1.02, 0.09);
      for (const y of [0.23, 0.55, 0.98])
        beam(navy, -5.25, y, z - 1, 0.06, 0.06, 2);
      if (i % 4 === 0) {
        beam(navy, 5.3, 1.95, z, 0.11, 3.9, 0.11);
        beam(navy, 4.92, 3.9, z, 0.86, 0.09, 0.13);
        glow(0xffdf96, 4.6, 3.82, z, 0.52, 0.11, 0.24);
      }
    }
    for (let i = 0; i < 9; i++) {
      const z = 14 - i * 7,
        floors = 3 + (i % 3);
      beam(0xf3d9bb, 10, floors * 1.35, z, 4, floors * 2.7, 6.95);
      for (let j = 0; j < floors; j++) {
        const y = j * 2.7;
        beam(0xf4eee2, 7.36, y + 0.07, z, 1.45, 0.16, 7);
        beam(navy, 6.7, y + 1, z, 0.05, 0.06, 7);
        for (let k = -3; k <= 3; k++) {
          beam(navy, 6.7, y + 0.52, z + k, 0.035, 0.94, 0.035);
          if (k % 2)
            beam(
              rand() < 0.3 ? 0xffbe76 : 0x344962,
              7.95,
              y + 1.23,
              z + k * 0.84,
              0.14,
              2.1,
              1.52,
            );
        }
      }
    }
    // Wet paving with staggered joints and a broken band of sunlight.
    const paving = new T.Mesh(
      new T.PlaneGeometry(13, 62),
      new T.ShaderMaterial({
        vertexShader: `varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 p; void main(){
        vec2 q=p.xz*vec2(1.,1.7);
        q.x+=mod(floor(q.y),2.)*.5;
        float seed=fract(sin(dot(floor(q),vec2(42.4,78.2)))*4321.);
        vec2 f=abs(fract(q)-.5);
        float grout=smoothstep(.462,.5,max(f.x,f.y));
        vec3 d=normalize(p-cameraPosition);
        float shimmer=.5+.5*sin(p.z*41.+sin(p.x*16.));
        float sun=exp(-abs(d.x+.04*seed)*13.)*(.25+shimmer);
        vec3 c=mix(vec3(.045,.074,.12),vec3(.31,.24,.21),seed*.6+pow(1.+d.y,4.));
        gl_FragColor=vec4((c+sun*vec3(1.,.51,.19))*(1.-grout*.68),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      }),
    );
    paving.rotation.x = -Math.PI / 2;
    paving.position.set(1, 0.01, -10);
    scene.add(paving);
  } else if (zone === 1 || zone === 4) {
    const pyramid = new T.Mesh(
      new T.ConeGeometry(13, 11, 4),
      new T.MeshStandardMaterial({
        color: zone === 1 ? 0x87dedc : 0xedb460,
        transparent: true,
        opacity: 0.74,
      }),
    );
    pyramid.position.set(0, 5, -30);
    pyramid.rotation.y = Math.PI / 4;
    scene.add(pyramid);
    for (let i = 0; i < 15; i++) {
      const y = i * 0.7,
        r = 9 * (1 - y / 11);
      for (const side of [-1, 1])
        glow(cfg.color, 0, y, -30 + side * r, 2 * r, 0.045, 0.06);
    }
  } else if (zone === 5) {
    for (let i = -6; i <= 6; i++) {
      beam(0xd7b98b, i * 1.55, 3.8, -28, 1.48, 8, 2);
      for (let j = 0; j < 3; j++)
        glow(0xffce68, i * 1.55, 1.2 + j * 2.6, -26.96, 0.79, 1.7, 0.1);
    }
    beam(0x20243a, 0, 8, -28, 22, 1.4, 3);
    beam(0xffe7c2, 0, 10, -28, 0.08, 4, 0.08);
    [0x234bb9, 0xffffff, 0xd22943].forEach((c, i) =>
      beam(c, 0.42 + 0.78 * i, 11, -28, 0.78, 1.4, 0.1),
    );
  } else if (zone === 2) {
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
  const heart = batch(portal, new T.OctahedronGeometry(1), 4, true);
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
  return { scene, dust, sky, relic, shade, portal };
}

export function sentinel(scene: T.Scene, level: number, name: string) {
  const body = new T.Group(),
    root = new T.Group();
  scene.add(root);
  root.add(body);
  const shell = batch(body, new T.IcosahedronGeometry(1, 1), 30);
  const horn = batch(body, new T.ConeGeometry(1, 1, 7), 48);
  const fire = batch(body, new T.SphereGeometry(1, 8, 6), 12, true);
  const color = [0x523143, 0x38243e, 0x252955][level % 3];
  const metal = batch(body, new T.BoxGeometry(), 36);
  const anchorArm = new T.Group();
  if (name === "Le Scaphandrier") {
    const copper = 0xad6032,
      patina = 0x28615e,
      iron = 0x172636;
    const plate = batch(body, new T.SphereGeometry(1, 24, 16), 26);
    const hoop = batch(body, new T.TorusGeometry(1, 0.105, 8, 36), 12);
    plate(iron, 0, 1.36, 0, 0.68, 0.78, 0.5);
    plate(patina, 0, 1.58, 0.15, 0.65, 0.49, 0.45);
    plate(copper, 0, 2.17, 0, 0.53, 0.53, 0.51);
    hoop(iron, 0, 2.19, 0.39, 0.39, 0.39, 0.39);
    hoop(copper, 0, 2.19, 0.44, 0.33, 0.33, 0.33);
    fire(0xff7616, 0, 2.19, 0.46, 0.31, 0.31, 0.09);
    for (let i = -1; i <= 1; i++)
      metal(iron, i * 0.15, 2.19, 0.55, 0.026, 0.55, 0.03);
    for (const s of [-1, 1]) {
      plate(copper, s * 0.65, 1.71, 0, 0.37, 0.36, 0.38);
      plate(iron, s * 0.34, 0.57, 0, 0.27, 0.54, 0.29);
      plate(patina, s * 0.34, 0.2, 0.1, 0.32, 0.21, 0.45);
      plate(copper, s * 0.34, 0.58, 0.21, 0.24, 0.26, 0.14);
      for (let i = 0; i < 5; i++)
        horn(
          iron,
          s * (0.42 + 0.12 * i),
          1.98,
          -0.25,
          0.115,
          0.9 - i * 0.08,
          0.14,
          -s * (0.22 + 0.16 * i),
        );
    }
    plate(iron, -0.82, 1.27, 0.12, 0.23, 0.47, 0.24, -0.25);
    plate(copper, -0.91, 0.96, 0.26, 0.25, 0.3, 0.28);
    body.add(anchorArm);
    anchorArm.position.set(0.69, 1.7, 0);
    anchorArm.rotation.z = -0.63;
    const weapon = batch(anchorArm, new T.BoxGeometry(), 8);
    const glove = batch(anchorArm, new T.SphereGeometry(1, 16, 12), 3);
    glove(iron, 0.21, 0, 0.32, 0.24, 0.25, 0.49, 0, 0.55);
    glove(copper, 0.36, 0, 0.68, 0.26, 0.27, 0.26);
    weapon(iron, 0.36, 0.42, 0.68, 0.12, 1.6, 0.12);
    weapon(copper, 0.36, -0.22, 0.68, 0.7, 0.08, 0.08);
    for (const s of [-1, 1]) {
      weapon(iron, 0.36 + s * 0.26, 1.09, 0.68, 0.65, 0.15, 0.16, -s * 0.45);
      weapon(patina, 0.36 + s * 0.53, 0.83, 0.68, 0.16, 0.38, 0.16, -s * 0.38);
    }
  } else if (
    /implanté|Valcourt|Préfet|Conservatrice|Ronin|Architecte/.test(name)
  ) {
    const chief = name.includes("Valcourt");
    shell(0xe4ae8c, 0, 1.66, 0, 0.21, 0.26, 0.22);
    shell(chief ? 0x80776d : 0x221631, 0, 1.82, -0.04, 0.23, 0.17, 0.23);
    metal(0x172535, 0, 1.05, 0, 0.58, 0.77, 0.39);
    metal(chief ? 0xe53940 : 0x00eeff, 0, 1.18, 0.21, 0.09, 0.46, 0.04);
    fire(0xff233a, 0.21, 1.67, 0.09, 0.06, 0.065, 0.09);
    for (const side of [-1, 1]) {
      metal(0x252840, side * 0.16, 0.34, 0, 0.22, 0.71, 0.24);
      metal(0x35425a, side * 0.42, 1.09, 0, 0.24, 0.68, 0.26, side * 0.24);
      metal(0xe2af55, side * 0.36, 1.44, 0, 0.32, 0.11, 0.34);
      fire(0xff3322, side * 0.082, 1.69, 0.2, 0.04, 0.024, 0.022);
    }
    if (chief)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        metal(
          0xe1b360,
          Math.cos(a) * 1.1,
          1.3 + Math.sin(a),
          -0.46,
          0.14,
          0.65,
          0.14,
          a - 1.57,
        );
      }
  } else if (/Drone|Patrouilleur|Veilleur|Garde|Copiste|Régisseur/.test(name)) {
    metal(0x495b6d, 0, 1, 0, 1.18, 0.64, 0.65);
    metal(0x112131, 0, 1, 0.35, 0.9, 0.42, 0.12);
    fire(0xff4422, 0, 1, 0.45, 0.28, 0.08, 0.08);
    for (const side of [-1, 1]) {
      metal(0xdac297, side * 0.9, 1.17, 0, 0.63, 0.24, 0.51, side * 0.32);
      metal(0x28374c, side * 0.63, 0.68, 0, 0.22, 0.44, 0.74);
      fire(0xff6441, side * 0.63, 0.45, 0, 0.09, 0.22, 0.14);
    }
  } else {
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
    if (name === "Léviathan de verre")
      for (let i = 0; i < 10; i++) {
        shell(
          0x24bccc,
          Math.sin(i * 0.62) * 0.72,
          1 + i * 0.25,
          -0.6 - i * 0.24,
          0.49,
          0.5,
          0.5,
        );
        horn(
          0xffcf84,
          Math.sin(i * 0.62) * 0.72,
          1.5 + i * 0.25,
          -0.6 - i * 0.24,
          0.14,
          0.65,
          0.14,
        );
      }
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
  return { body, root, ring, anchorArm };
}

export function releaseWorld(scene: T.Object3D) {
  scene.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) obj.dispose();
    if (obj instanceof T.Mesh || obj instanceof T.Points) {
      obj.geometry.dispose();
      for (const mat of [obj.material].flat()) {
        mat.uniforms?.panorama?.value.dispose();
        mat.dispose();
      }
    }
  });
  scene.clear();
}

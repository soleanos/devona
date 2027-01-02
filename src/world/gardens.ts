import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { high } from "./realism";

const root = "assets/architecture/";

// Keep open sight lines between the four wings of the academy.
export function galleries(scene: T.Group) {
  new GLTFLoader().load(
    root + "gallery.glb",
    ({ scene: model }) => {
      model.updateMatrixWorld(true);
      model.traverse((part) => {
        if (!(part instanceof T.Mesh)) return;
        const bays = new T.InstancedMesh(part.geometry, part.material, 16);
        const pose = new T.Object3D();
        for (let i = 0; i < 16; i++) {
          const a = (Math.floor(i / 4) * Math.PI) / 2 + Math.PI / 4;
          const x = ((i % 4) - 1.5) * 8.48;
          pose.position.set(
            Math.sin(a) * 33 + x * Math.cos(a),
            -1,
            Math.cos(a) * 33 - x * Math.sin(a),
          );
          pose.rotation.y = a + Math.PI;
          pose.updateMatrix();
          bays.setMatrixAt(i, pose.matrix.clone().multiply(part.matrixWorld));
        }
        bays.receiveShadow = true;
        scene.add(bays);
      });
    },
    undefined,
    (err) => console.warn("Galeries indisponibles", err),
  );
}

export function paving(group: T.Group) {
  const loader = new T.TextureLoader();
  const names = high
    ? ["diff", "nor_gl", "arm", "disp"]
    : ["diff", "nor_gl", "arm"];
  Promise.all(names.map((n) => loader.loadAsync(root + n + ".webp")))
    .then((maps) => {
      const [map, normalMap, arm, height] = maps;
      map.colorSpace = T.SRGBColorSpace;
      for (const t of maps) {
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.repeat.set(12, 12);
        t.anisotropy = 4;
      }
      const geo = new T.RingGeometry(
        3.2,
        25.9,
        high ? 160 : 96,
        high ? 48 : 1,
      );
      const mat = new T.MeshStandardMaterial({
        map,
        normalMap,
        roughnessMap: arm,
        aoMap: arm,
        normalScale: new T.Vector2(0.8, 0.8),
        roughness: 0.79,
        displacementMap: height ?? null,
        displacementScale: 0.022,
        displacementBias: 0,
      });
      const ground = new T.Mesh(geo, mat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = 0.008;
      ground.receiveShadow = true;
      group.add(ground);
    })
    .catch((err) => console.warn("Dallage indisponible", err));
}

// Seeded branch growth and bent individual leaves, batched by tree.
export function canopy(tree: T.Group, bark: T.Material) {
  let seed = 127;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const twigs = new T.InstancedMesh(
    new T.CylinderGeometry(0.42, 1, 1, 7),
    bark,
    60,
  );
  const shape = new T.PlaneGeometry(1, 1, 2, 2);
  const pos = shape.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, pos.getX(i) * (pos.getY(i) === 0 ? 1 : 0.07));
    pos.setZ(i, 0.26 * Math.abs(pos.getX(i)) + 0.23 * pos.getY(i) ** 2);
  }
  shape.computeVertexNormals();
  const perTip = high ? 56 : 22;
  const leaves = new T.InstancedMesh(
    shape,
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.72 }),
    48 * perTip,
  );
  const up = new T.Vector3(0, 1, 0),
    pose = new T.Object3D();
  let branchIndex = 0,
    leafIndex = 0;
  function branch(start: T.Vector3, end: T.Vector3, r: number) {
    const dir = end.clone().sub(start);
    pose.position.lerpVectors(start, end, 0.5);
    pose.scale.set(r, dir.length(), r);
    pose.quaternion.setFromUnitVectors(up, dir.normalize());
    pose.updateMatrix();
    twigs.setMatrixAt(branchIndex++, pose.matrix);
  }
  for (let i = 0; i < 12; i++) {
    const a = 2.4 * i,
      r = 0.5 + rand() * 0.84;
    const base = new T.Vector3(0, 1.52 + rand(), 0);
    const fork = new T.Vector3(
      Math.cos(a) * r,
      2.7 + rand() * 1.7,
      Math.sin(a) * r,
    );
    branch(base, fork, 0.105);
    for (let j = 0; j < 4; j++) {
      const b = a + rand() * 2.9 - 1.45;
      const tip = fork
        .clone()
        .add(
          new T.Vector3(0.74 * Math.cos(b), rand() + 0.32, 0.74 * Math.sin(b)),
        );
      branch(fork, tip, 0.05);
      for (let k = 0; k < perTip; k++) {
        pose.position
          .copy(tip)
          .add(
            new T.Vector3(
              rand() - 0.5,
              rand() - 0.5,
              rand() - 0.5,
            ).multiplyScalar(1.38),
          );
        pose.rotation.set(rand() * 3, rand() * 6, rand() * 3);
        pose.scale.set(0.12 + rand() * 0.13, 0.26 + rand() * 0.22, 1);
        pose.updateMatrix();
        leaves.setMatrixAt(leafIndex, pose.matrix);
        leaves.setColorAt(
          leafIndex++,
          new T.Color().setHSL(
            0.21 + rand() * 0.08,
            0.42 + rand() * 0.31,
            0.18 + rand() * 0.27,
          ),
        );
      }
    }
  }
  leaves.castShadow = false;
  // Branches retain shadows; avoiding thousands of individual leaf shadows saves a full pass.
  leaves.receiveShadow = true;
  twigs.castShadow = true;
  tree.rotation.y = tree.position.x * 0.7;
  tree.add(twigs, leaves);
}

import * as THREE from "three";

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cape: THREE.Mesh;
  weaponGroup: THREE.Group;
  auraRing: THREE.Mesh;
  accentMat: THREE.MeshStandardMaterial;
  setWeaponMode: (mode: 0 | 1 | 2) => void;
  updateAnim: (
    dt: number,
    time: number,
    speed: number,
    attackPhase?: number,
    guarding?: boolean,
  ) => void;
}

export function createCharacterRig(
  accentColor: number,
  jacketColor: number,
  isNpc = false,
): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const darkMat = new THREE.MeshStandardMaterial({
    color: jacketColor,
    roughness: 0.42,
    metalness: 0.35,
  });
  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x0f1422,
    roughness: 0.55,
    metalness: 0.25,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf4d2bc,
    roughness: 0.6,
    metalness: 0.05,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isNpc ? 0x262338 : 0x111521,
    roughness: 0.45,
    metalness: 0.3,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.6,
  });

  // Torso (stylized anime-proportion jacket)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.22, 0.72, 8),
    darkMat,
  );
  torso.position.y = 1.18;
  torso.castShadow = true;
  body.add(torso);

  // Glowing chest emblem / Academy tie
  const tie = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.36, 0.06),
    accentMat,
  );
  tie.position.set(0, 1.24, 0.23);
  body.add(tie);

  // High collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.27, 0.16, 8, 1, true),
    darkMat,
  );
  collar.position.y = 1.56;
  body.add(collar);

  const collarTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.245, 0.018, 6, 16),
    accentMat,
  );
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.y = 1.63;
  body.add(collarTrim);

  // Flowing Persona-style scarf / coat tail
  const capeGeo = new THREE.PlaneGeometry(0.54, 0.95, 2, 4);
  capeGeo.translate(0, -0.47, 0);
  const capeMat = new THREE.MeshStandardMaterial({
    color: jacketColor,
    emissive: accentColor,
    emissiveIntensity: 0.22,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 1.48, -0.22);
  cape.rotation.x = 0.22;
  cape.castShadow = true;
  body.add(cape);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.78, 0);
  body.add(head);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 14),
    skinMat,
  );
  cranium.castShadow = true;
  head.add(cranium);

  // Stylized swept hair
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.245, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.y = 0.03;
  hairCap.rotation.x = -0.18;
  head.add(hairCap);

  // Spiky anime hair bangs
  for (let i = -2; i <= 2; i++) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.22, 5),
      hairMat,
    );
    spike.position.set(i * 0.075, 0.12, 0.16);
    spike.rotation.set(0.75, 0, -i * 0.25);
    head.add(spike);
  }

  // Glowing cyber-visor / eyes
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.055, 0.08),
    accentMat,
  );
  visor.position.set(0, 0.01, 0.19);
  head.add(visor);

  // Limbs
  const makeLimb = (
    radius: number,
    length: number,
    mat: THREE.Material,
    trimY: number,
  ) => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.85, length, 8),
      mat,
    );
    mesh.position.y = -length / 2;
    mesh.castShadow = true;
    g.add(mesh);

    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.95, 0.016, 6, 12),
      accentMat,
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = trimY;
    g.add(cuff);
    return g;
  };

  const leftArm = makeLimb(0.085, 0.64, darkMat, -0.52);
  leftArm.position.set(-0.33, 1.48, 0);
  body.add(leftArm);

  const rightArm = makeLimb(0.085, 0.64, darkMat, -0.52);
  rightArm.position.set(0.33, 1.48, 0);
  body.add(rightArm);

  const leftLeg = makeLimb(0.105, 0.84, suitMat, -0.68);
  leftLeg.position.set(-0.13, 0.84, 0);
  body.add(leftLeg);

  const rightLeg = makeLimb(0.105, 0.84, suitMat, -0.68);
  rightLeg.position.set(0.13, 0.84, 0);
  body.add(rightLeg);

  // Weapon attached to right hand
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.58, 0.12);
  rightArm.add(weaponGroup);

  // 3 Weapon forms (0 = Plasma Blade, 1 = Photon Bow, 2 = Impulse Gauntlet)
  const bladeMesh = new THREE.Group();
  const bladeCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 1.35, 0.14),
    accentMat,
  );
  bladeCore.position.set(0, 0.55, 0.25);
  bladeCore.rotation.x = Math.PI * 0.35;
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8),
    suitMat,
  );
  hilt.rotation.x = Math.PI * 0.35;
  bladeMesh.add(bladeCore, hilt);

  const bowMesh = new THREE.Group();
  const bowArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.032, 8, 20, Math.PI * 1.15),
    accentMat,
  );
  bowArc.rotation.z = -Math.PI * 0.58;
  bowArc.rotation.y = Math.PI / 2;
  bowArc.position.set(0, 0.05, 0.28);
  bowMesh.add(bowArc);
  bowMesh.visible = false;

  const gauntletMesh = new THREE.Group();
  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 1),
    accentMat,
  );
  orb.position.set(0, -0.05, 0.14);
  gauntletMesh.add(orb);
  gauntletMesh.visible = false;

  if (!isNpc) {
    weaponGroup.add(bladeMesh, bowMesh, gauntletMesh);
  }

  // Ground tactical aura ring
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.58, 32),
    new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: isNpc ? 0.35 : 0.65,
      side: THREE.DoubleSide,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  const setWeaponMode = (mode: 0 | 1 | 2) => {
    bladeMesh.visible = mode === 0;
    bowMesh.visible = mode === 1;
    gauntletMesh.visible = mode === 2;
    const colors = [0x00f5d4, 0xffc300, 0xff2a6d];
    accentMat.color.setHex(colors[mode]);
    accentMat.emissive.setHex(colors[mode]);
    (auraRing.material as THREE.MeshBasicMaterial).color.setHex(colors[mode]);
  };

  const updateAnim = (
    _dt: number,
    time: number,
    speed: number,
    attackPhase = 0,
    guarding = false,
  ) => {
    const moving = speed > 0.2;
    const stride = moving ? Math.sin(time * (speed > 7 ? 13 : 9)) : 0;
    const amp = moving ? Math.min(0.85, speed * 0.095) : 0;

    // Legs
    leftLeg.rotation.x = stride * amp;
    rightLeg.rotation.x = -stride * amp;

    // Body bob & lean
    body.position.y = moving
      ? Math.abs(Math.cos(time * (speed > 7 ? 13 : 9))) * 0.08
      : Math.sin(time * 2.4) * 0.03;
    body.rotation.x = moving ? Math.min(0.22, speed * 0.024) : 0;

    // Cape flutter
    cape.rotation.x =
      0.18 + (moving ? 0.45 : 0) + Math.sin(time * (moving ? 11 : 3)) * 0.1;

    // Arms
    if (attackPhase > 0) {
      const swing = Math.sin(attackPhase * Math.PI);
      rightArm.rotation.x = -2.2 * swing;
      rightArm.rotation.z = -0.6 * swing;
      leftArm.rotation.x = 0.6 * swing;
      body.rotation.y = -0.45 * swing;
    } else if (guarding) {
      rightArm.rotation.x = -1.25;
      rightArm.rotation.z = 0.45;
      leftArm.rotation.x = -1.25;
      leftArm.rotation.z = -0.45;
      body.rotation.y = 0;
    } else {
      leftArm.rotation.x = -stride * amp * 0.85;
      rightArm.rotation.x = stride * amp * 0.85;
      rightArm.rotation.z = 0.08;
      leftArm.rotation.z = -0.08;
      body.rotation.y = 0;
    }

    auraRing.rotation.z = time * 0.7;
    const pulse = 1 + Math.sin(time * 3.5) * 0.06;
    auraRing.scale.set(pulse, pulse, 1);
  };

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    weaponGroup,
    auraRing,
    accentMat,
    setWeaponMode,
    updateAnim,
  };
}

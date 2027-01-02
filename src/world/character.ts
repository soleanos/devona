import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  VRM,
  VRMExpressionPresetName,
  VRMHumanBoneName,
  VRMLoaderPlugin,
  VRMUtils,
} from "@pixiv/three-vrm";
import { CharacterPresetId } from "../game/data";
import { WeaponShape } from "../game/systems";

export interface CharacterRig {
  root: THREE.Group;
  weaponGroup: THREE.Group;
  auraRing: THREE.Mesh;
  setWeaponMode: (mode: 0 | 1 | 2) => void;
  setWeaponSkin: (shape: WeaponShape, colorHex: number) => void;
  setAuraColor: (hex: number) => void;
  loadCustomModel: (url: string) => Promise<void>;
  updateAnim: (
    dt: number,
    time: number,
    speed: number,
    attackPhase?: number,
    guarding?: boolean,
    dashing?: boolean,
    comboStep?: number,
    airborne?: boolean,
  ) => void;
}

const PRESET_MODELS: Record<
  CharacterPresetId,
  { url: string; accent: number; scale: number }
> = {
  kai: { url: "assets/models/kai.vrm", accent: 0x00f5d4, scale: 1.06 },
  soren: { url: "assets/models/soren.vrm", accent: 0x38bdf8, scale: 1.1 },
  mina: { url: "assets/models/mina.vrm", accent: 0xff6b9d, scale: 1.03 },
  strategia: { url: "assets/models/mina.vrm", accent: 0xf97316, scale: 1.06 },
  nox: { url: "assets/models/soren.vrm", accent: 0xffb703, scale: 1.08 },
};

const sharedLoader = new GLTFLoader();
sharedLoader.register((parser) => new VRMLoaderPlugin(parser));

function lerpBoneRot(
  bone: THREE.Object3D | null | undefined,
  tx: number,
  ty: number,
  tz: number,
  alpha: number,
) {
  if (!bone) return;
  bone.rotation.x += (tx - bone.rotation.x) * alpha;
  bone.rotation.y += (ty - bone.rotation.y) * alpha;
  bone.rotation.z += (tz - bone.rotation.z) * alpha;
}

function buildWeaponSet(accentColor: number): {
  weaponGroup: THREE.Group;
  setMode: (mode: 0 | 1 | 2) => void;
  setSkin: (shape: WeaponShape, colorHex: number) => void;
} {
  const weaponGroup = new THREE.Group();
  let bladeSkinColor = accentColor;
  let activeMode: 0 | 1 | 2 = 0;

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.05,
    roughness: 0.18,
    metalness: 0.7,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.3,
    metalness: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c851,
    roughness: 0.25,
    metalness: 0.85,
  });

  // 0: Main Blade Group with 6 swappable 3D Armory silhouettes
  const bladeMesh = new THREE.Group();
  bladeMesh.rotation.set(Math.PI * 0.5, 0, 0);
  bladeMesh.position.set(0, -0.02, 0.04);
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.018, 0.28, 8),
    steelMat,
  );
  const tsuba = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.024, 0.13),
    goldMat,
  );
  tsuba.position.y = 0.14;
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 1.04, 0.046),
    accentMat,
  );
  edge.position.set(0, 0.66, 0.014);
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 1.02, 0.03),
    steelMat,
  );
  spine.position.set(0, 0.65, -0.014);
  bladeMesh.add(hilt, tsuba, edge, spine);

  // Extra 3D Armory attachments toggled per WeaponShape
  const plasmaExt = new THREE.Group();
  const plasmaRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 1.12, 0.018),
    accentMat,
  );
  plasmaRail.position.set(0, 0.72, 0.042);
  const plasmaTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.034, 0.24, 4),
    accentMat,
  );
  plasmaTip.position.set(0, 1.28, 0.012);
  plasmaExt.add(plasmaRail, plasmaTip);
  plasmaExt.visible = false;

  const quantumExt = new THREE.Group();
  const qBlade = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    accentMat,
  );
  qBlade.scale.set(0.32, 6.4, 1.15);
  qBlade.position.set(0, 0.72, 0.01);
  const qRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.012, 6, 18),
    accentMat,
  );
  qRing.rotation.x = Math.PI / 2;
  qRing.position.set(0, 0.24, 0);
  quantumExt.add(qBlade, qRing);
  quantumExt.visible = false;

  const solarExt = new THREE.Group();
  const sHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.016, 8, 22),
    goldMat,
  );
  sHalo.position.set(0, 0.17, 0);
  const sCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 1.16, 0.072),
    accentMat,
  );
  sCore.position.set(0, 0.74, 0.01);
  solarExt.add(sHalo, sCore);
  solarExt.visible = false;

  const scytheExt = new THREE.Group();
  const scPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 1.32, 8),
    steelMat,
  );
  scPole.position.set(0, 0.68, 0);
  const scCrescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.032, 6, 20, Math.PI * 0.92),
    accentMat,
  );
  scCrescent.position.set(0, 1.24, 0.26);
  scCrescent.rotation.set(0, Math.PI / 2, -Math.PI * 0.18);
  scytheExt.add(scPole, scCrescent);
  scytheExt.visible = false;

  const prismExt = new THREE.Group();
  const pBladeA = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 1.18, 0.056),
    accentMat,
  );
  pBladeA.position.set(-0.028, 0.75, 0.015);
  const pBladeB = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 1.18, 0.056),
    accentMat,
  );
  pBladeB.position.set(0.028, 0.75, 0.015);
  const pGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.075, 0),
    goldMat,
  );
  pGem.position.set(0, 0.22, 0.04);
  prismExt.add(pBladeA, pBladeB, pGem);
  prismExt.visible = false;

  bladeMesh.add(plasmaExt, quantumExt, solarExt, scytheExt, prismExt);

  // 1: Photon Bow
  const bowMesh = new THREE.Group();
  const bowArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.024, 8, 24, Math.PI * 1.15),
    accentMat,
  );
  bowArc.rotation.z = -Math.PI * 0.58;
  bowArc.rotation.y = Math.PI / 2;
  bowArc.position.set(0, 0.04, 0.24);
  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.92, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  bowString.position.set(0, 0.04, 0.08);
  bowMesh.add(bowArc, bowString);
  bowMesh.visible = false;

  // 2: Kinetic Pulse Gauntlet
  const gauntletMesh = new THREE.Group();
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), accentMat);
  orb.position.set(0, 0, 0.1);
  const orbRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.018, 8, 20),
    goldMat,
  );
  orbRing.position.set(0, 0, 0.1);
  gauntletMesh.add(orb, orbRing);
  gauntletMesh.visible = false;

  weaponGroup.add(bladeMesh, bowMesh, gauntletMesh);

  const setMode = (mode: 0 | 1 | 2) => {
    activeMode = mode;
    bladeMesh.visible = mode === 0;
    bowMesh.visible = mode === 1;
    gauntletMesh.visible = mode === 2;
    const col = mode === 0 ? bladeSkinColor : mode === 1 ? 0xffc300 : 0xff2a6d;
    accentMat.color.setHex(col);
    accentMat.emissive.setHex(col);
  };

  const setSkin = (shape: WeaponShape, colorHex: number) => {
    bladeSkinColor = colorHex;
    edge.visible = shape === "katana" || shape === "plasma";
    spine.visible = shape === "katana" || shape === "plasma" || shape === "solar";
    plasmaExt.visible = shape === "plasma";
    quantumExt.visible = shape === "quantum";
    solarExt.visible = shape === "solar";
    scytheExt.visible = shape === "scythe";
    prismExt.visible = shape === "prism";
    if (activeMode === 0) {
      accentMat.color.setHex(colorHex);
      accentMat.emissive.setHex(colorHex);
    }
  };

  return { weaponGroup, setMode, setSkin };
}

export function createCharacterRig(
  preset: CharacterPresetId,
  isNpc = false,
  customUrl?: string,
): CharacterRig {
  const cfg = PRESET_MODELS[preset];
  const root = new THREE.Group();
  const modelHolder = new THREE.Group();
  root.add(modelHolder);

  const loadingBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshBasicMaterial({
      color: cfg.accent,
      wireframe: true,
      transparent: true,
      opacity: 0.7,
    }),
  );
  loadingBeacon.position.y = 1.05;
  root.add(loadingBeacon);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.54, 36),
    new THREE.MeshBasicMaterial({
      color: cfg.accent,
      transparent: true,
      opacity: isNpc ? 0.28 : 0.58,
      side: THREE.DoubleSide,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  const { weaponGroup, setMode, setSkin } = buildWeaponSet(cfg.accent);
  let activeVrm: VRM | null = null;
  let activeMixer: THREE.AnimationMixer | null = null;
  let glbActions: {
    idle?: THREE.AnimationAction;
    walk?: THREE.AnimationAction;
    run?: THREE.AnimationAction;
  } = {};
  let currentGlbState: "idle" | "walk" | "run" = "idle";

  // Smooth continuous locomotion state (ZERO snapping!)
  let animPhase = 0;
  let smoothSpeed = 0;
  let flight = 0;
  let landing = 0;
  let blinkTimer = 1.8 + Math.random() * 2.5;
  let blinkPhase = 0;

  const setWeaponMode = (mode: 0 | 1 | 2) => {
    setMode(mode);
    const colors = [0x00f5d4, 0xffc300, 0xff2a6d];
    (auraRing.material as THREE.MeshBasicMaterial).color.setHex(colors[mode]);
  };

  const loadModelUrl = async (url: string): Promise<void> => {
    try {
      const gltf = await sharedLoader.loadAsync(url);

      while (modelHolder.children.length > 0) {
        modelHolder.remove(modelHolder.children[0]);
      }
      activeVrm = null;
      activeMixer = null;
      glbActions = {};

      const vrm = gltf.userData.vrm as VRM | undefined;
      if (vrm) {
        VRMUtils.rotateVRM0(vrm);
        vrm.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
          }
        });
        vrm.scene.scale.setScalar(cfg.scale);
        modelHolder.add(vrm.scene);
        activeVrm = vrm;

        if (!isNpc) {
          const rightHand = vrm.humanoid?.getNormalizedBoneNode(
            VRMHumanBoneName.RightHand,
          );
          if (rightHand) {
            weaponGroup.position.set(-0.04, 0.0, 0.02);
            rightHand.add(weaponGroup);
          }
        }
      } else {
        const sceneObj = gltf.scene;
        const box = new THREE.Box3().setFromObject(sceneObj);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetHeight = 1.72;
        if (size.y > 0.01) {
          const s = targetHeight / size.y;
          sceneObj.scale.setScalar(s);
          const scaledBox = new THREE.Box3().setFromObject(sceneObj);
          sceneObj.position.y -= scaledBox.min.y;
        }
        sceneObj.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
          }
        });
        modelHolder.add(sceneObj);

        if (gltf.animations && gltf.animations.length > 0) {
          activeMixer = new THREE.AnimationMixer(sceneObj);
          const findClip = (re: RegExp) =>
            gltf.animations.find((c) => re.test(c.name));
          const idleClip = findClip(/idle/i) || gltf.animations[0];
          const walkClip = findClip(/walk/i) || idleClip;
          const runClip = findClip(/run/i) || walkClip;
          glbActions.idle = activeMixer.clipAction(idleClip);
          glbActions.walk = activeMixer.clipAction(walkClip);
          glbActions.run = activeMixer.clipAction(runClip);
          glbActions.idle.play();
          currentGlbState = "idle";
        }
      }

      loadingBeacon.visible = false;
    } catch (err) {
      console.error("Erreur chargement modèle 3D VRM/GLB:", url, err);
    }
  };

  void loadModelUrl(customUrl || cfg.url);

  const updateAnim = (
    dt: number,
    time: number,
    speed: number,
    attackPhase = 0,
    guarding = false,
    dashing = false,
    comboStep = 0,
    airborne = false,
  ) => {
    auraRing.rotation.z = time * 0.65;
    if (loadingBeacon.visible) {
      loadingBeacon.rotation.y = time * 2.4;
      loadingBeacon.rotation.x = time * 1.3;
    }

    smoothSpeed += (speed - smoothSpeed) * -Math.expm1(-dt * 12);

    if (activeMixer) {
      activeMixer.update(dt);
      const nextState: "idle" | "walk" | "run" =
        smoothSpeed > 7.5 ? "run" : smoothSpeed > 0.3 ? "walk" : "idle";
      if (nextState !== currentGlbState) {
        const prev = glbActions[currentGlbState];
        const next = glbActions[nextState];
        if (next && prev && next !== prev) {
          next.reset().fadeIn(0.22).play();
          prev.fadeOut(0.22);
        }
        currentGlbState = nextState;
      }
      return;
    }

    if (!activeVrm || !activeVrm.humanoid) return;

    const bone = (name: VRMHumanBoneName) =>
      activeVrm!.humanoid.getNormalizedBoneNode(name);

    const hips = bone(VRMHumanBoneName.Hips);
    const spine = bone(VRMHumanBoneName.Spine);
    const chest = bone(VRMHumanBoneName.Chest);
    const head = bone(VRMHumanBoneName.Head);
    const lUpperArm = bone(VRMHumanBoneName.LeftUpperArm);
    const lLowerArm = bone(VRMHumanBoneName.LeftLowerArm);
    const rUpperArm = bone(VRMHumanBoneName.RightUpperArm);
    const rLowerArm = bone(VRMHumanBoneName.RightLowerArm);
    const lUpperLeg = bone(VRMHumanBoneName.LeftUpperLeg);
    const lLowerLeg = bone(VRMHumanBoneName.LeftLowerLeg);
    const lFoot = bone(VRMHumanBoneName.LeftFoot);
    const rUpperLeg = bone(VRMHumanBoneName.RightUpperLeg);
    const rLowerLeg = bone(VRMHumanBoneName.RightLowerLeg);
    const rFoot = bone(VRMHumanBoneName.RightFoot);

    // Continuous gait phase integration (zero snapping!)
    if (!airborne && flight > 0.12) landing = 0.18;
    flight = airborne ? flight + dt : 0;
    landing = Math.max(0, landing - dt);
    const tuck = Math.sin(Math.PI * Math.min(1, flight / 0.78));
    const moveBlend = airborne ? 0 : Math.min(1, smoothSpeed / 3.0);
    const sprintBlend = Math.max(0, Math.min(1, (smoothSpeed - 5.5) / 5.5));
    const phaseRate = 5.2 + Math.min(11, smoothSpeed) * 0.84;
    animPhase += dt * phaseRate * moveBlend;

    const s = Math.sin(animPhase);
    const c = Math.cos(animPhase);
    // Natural, grounded anime stride amplitude (never kicking high!)
    const strideAmp = (0.34 + sprintBlend * 0.28) * moveBlend;
    const boneAlpha = -Math.expm1(-dt * (attackPhase > 0 || dashing ? 22 : 14));

    const targetBob =
      airborne || dashing
        ? 0
        : Math.abs(c) * (0.025 + sprintBlend * 0.025) * moveBlend;
    modelHolder.position.y +=
      (targetBob - 0.105 * Math.sin(landing / 0.18 * Math.PI) - modelHolder.position.y) * -Math.expm1(-dt * 21);

    // Subtle hip counter-twist
    lerpBoneRot(
      hips,
      dashing ? -0.18 : 0,
      s * 0.1 * moveBlend,
      -c * 0.025 * moveBlend,
      boneAlpha,
    );

    // LEGS & KNEES:
    // On @pixiv/three-vrm normalized bones (facing -Z before rotateVRM0):
    // Thigh FORWARD = +X, Thigh BACKWARD = -X, Knee BEND BACKWARD = -X!
    if (airborne) {
      // Dynamic anime mid-air jump tuck pose!
      lerpBoneRot(lUpperLeg, 0.25 + 0.52 * tuck, 0, 0.04, boneAlpha);
      lerpBoneRot(lLowerLeg, -0.38 - 0.68 * tuck, 0, 0, boneAlpha);
      lerpBoneRot(lFoot, -0.25, 0, 0, boneAlpha);
      lerpBoneRot(rUpperLeg, -0.16 + 0.36 * tuck, 0, -0.04, boneAlpha);
      lerpBoneRot(rLowerLeg, -0.45, 0, 0, boneAlpha);
      lerpBoneRot(rFoot, -0.2, 0, 0, boneAlpha);
    } else if (dashing) {
      lerpBoneRot(lUpperLeg, 0.45, 0, 0.04, boneAlpha);
      lerpBoneRot(lLowerLeg, -0.65, 0, 0, boneAlpha);
      lerpBoneRot(rUpperLeg, -0.48, 0, -0.04, boneAlpha);
      lerpBoneRot(rLowerLeg, -0.35, 0, 0, boneAlpha);
    } else {
      const lLegX = THREE.MathUtils.lerp(0.03, s * strideAmp, moveBlend);
      const rLegX = THREE.MathUtils.lerp(-0.03, -s * strideAmp, moveBlend);
      // Knees strictly bend BACKWARD (-X <= 0), peaking during leg recovery!
      const lKneeFlex = Math.max(0.03, (-c * 0.5 + 0.5) * (0.42 + sprintBlend * 0.48));
      const rKneeFlex = Math.max(0.03, (c * 0.5 + 0.5) * (0.42 + sprintBlend * 0.48));
      const lKneeX = THREE.MathUtils.lerp(-0.04, -lKneeFlex, moveBlend);
      const rKneeX = THREE.MathUtils.lerp(-0.03, -rKneeFlex, moveBlend);

      lerpBoneRot(
        lUpperLeg,
        lLegX,
        THREE.MathUtils.lerp(0.05, 0, moveBlend),
        THREE.MathUtils.lerp(0.03, 0, moveBlend),
        boneAlpha,
      );
      lerpBoneRot(
        rUpperLeg,
        rLegX,
        THREE.MathUtils.lerp(-0.05, 0, moveBlend),
        THREE.MathUtils.lerp(-0.03, 0, moveBlend),
        boneAlpha,
      );
      lerpBoneRot(lLowerLeg, lKneeX, 0, 0, boneAlpha);
      lerpBoneRot(rLowerLeg, rKneeX, 0, 0, boneAlpha);
      lerpBoneRot(lFoot, -lKneeX * 0.25, 0, 0, boneAlpha);
      lerpBoneRot(rFoot, -rKneeX * 0.25, 0, 0, boneAlpha);
    }

    // Spine, Chest & Head (forward lean is -X in VRM normalized space!)
    const breath = Math.sin(time * 2.1) * 0.018;
    const targetSpineX = dashing
      ? -0.26
      : airborne
        ? -0.14
        : THREE.MathUtils.lerp(breath, -(0.06 + sprintBlend * 0.12), moveBlend);
    const targetSpineY =
      attackPhase > 0
        ? (comboStep % 2 === 0 ? -0.5 : 0.5) * Math.sin(attackPhase * Math.PI)
        : -s * 0.12 * moveBlend;
    lerpBoneRot(spine, targetSpineX, targetSpineY, 0, boneAlpha);
    lerpBoneRot(chest, breath * 0.7, -s * 0.08 * moveBlend, 0, boneAlpha);
    lerpBoneRot(
      head,
      THREE.MathUtils.lerp(Math.sin(time * 1.4) * 0.02, 0.05, moveBlend),
      THREE.MathUtils.lerp(Math.sin(time * 0.85) * 0.09, 0, moveBlend),
      0,
      boneAlpha,
    );

    // Arms: Left down = +Z, Right down = -Z, swing forward = +X, backward = -X!
    if (attackPhase > 0) {
      const swing = Math.sin(attackPhase * Math.PI);
      const dir = comboStep % 2 === 0 ? 1 : -1;
      lerpBoneRot(
        rUpperArm,
        1.4 * swing,
        -0.4 * dir * swing,
        -0.65,
        boneAlpha,
      );
      lerpBoneRot(rLowerArm, 0, 0.45, 0, boneAlpha);
      lerpBoneRot(lUpperArm, -0.4 * swing, 0, 1.15, boneAlpha);
      lerpBoneRot(lLowerArm, 0, -0.4, 0, boneAlpha);
    } else if (guarding) {
      lerpBoneRot(rUpperArm, 1.0, 0.45, -0.65, boneAlpha);
      lerpBoneRot(rLowerArm, 0, 1.2, 0, boneAlpha);
      lerpBoneRot(lUpperArm, 0.95, -0.45, 0.65, boneAlpha);
      lerpBoneRot(lLowerArm, 0, -1.2, 0, boneAlpha);
    } else if (airborne) {
      lerpBoneRot(lUpperArm, -0.35, 0, 0.88, boneAlpha);
      lerpBoneRot(lLowerArm, 0, -0.48, 0, boneAlpha);
      lerpBoneRot(rUpperArm, -0.35, 0, -0.88, boneAlpha);
      lerpBoneRot(rLowerArm, 0, 0.48, 0, boneAlpha);
    } else if (dashing) {
      lerpBoneRot(lUpperArm, -0.65, 0, 1.18, boneAlpha);
      lerpBoneRot(lLowerArm, 0, -0.45, 0, boneAlpha);
      lerpBoneRot(rUpperArm, -0.65, 0, -1.18, boneAlpha);
      lerpBoneRot(rLowerArm, 0, 0.45, 0, boneAlpha);
    } else {
      const armAmp = (0.36 + sprintBlend * 0.32) * moveBlend;
      const elbowBend = THREE.MathUtils.lerp(
        0.18,
        0.48 + sprintBlend * 0.42,
        moveBlend,
      );
      lerpBoneRot(
        lUpperArm,
        THREE.MathUtils.lerp(-0.04, -s * armAmp, moveBlend),
        0,
        1.28 - breath,
        boneAlpha,
      );
      lerpBoneRot(lLowerArm, 0, -elbowBend, 0, boneAlpha);
      lerpBoneRot(
        rUpperArm,
        THREE.MathUtils.lerp(isNpc ? -0.04 : 0.12, s * armAmp, moveBlend),
        0,
        -1.26 + breath,
        boneAlpha,
      );
      lerpBoneRot(
        rLowerArm,
        0,
        isNpc ? elbowBend : Math.max(0.32, elbowBend),
        0,
        boneAlpha,
      );
    }

    // Natural VRM facial blinking + combat expressions
    if (activeVrm.expressionManager) {
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkPhase += dt * 9;
        const val = Math.sin(blinkPhase * Math.PI);
        activeVrm.expressionManager.setValue(
          VRMExpressionPresetName.Blink,
          Math.max(0, val),
        );
        if (blinkPhase >= 1) {
          blinkPhase = 0;
          blinkTimer = 2.4 + Math.random() * 3.2;
          activeVrm.expressionManager.setValue(
            VRMExpressionPresetName.Blink,
            0,
          );
        }
      }
      activeVrm.expressionManager.setValue(
        VRMExpressionPresetName.Happy,
        attackPhase > 0 || dashing ? 0.0 : 0.16,
      );
      activeVrm.expressionManager.setValue(
        VRMExpressionPresetName.Angry,
        attackPhase > 0 || dashing ? 0.65 : 0.0,
      );
    }

    activeVrm.update(dt);
  };

  const setAuraColor = (hex: number) => {
    (auraRing.material as THREE.MeshBasicMaterial).color.setHex(hex);
  };

  return {
    root,
    weaponGroup,
    auraRing,
    setWeaponMode,
    setWeaponSkin: setSkin,
    setAuraColor,
    loadCustomModel: loadModelUrl,
    updateAnim,
  };
}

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

export interface CharacterRig {
  root: THREE.Group;
  weaponGroup: THREE.Group;
  auraRing: THREE.Mesh;
  setWeaponMode: (mode: 0 | 1 | 2) => void;
  loadCustomModel: (url: string) => Promise<void>;
  updateAnim: (
    dt: number,
    time: number,
    speed: number,
    attackPhase?: number,
    guarding?: boolean,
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

function buildWeaponSet(accentColor: number): {
  weaponGroup: THREE.Group;
  setMode: (mode: 0 | 1 | 2) => void;
} {
  const weaponGroup = new THREE.Group();

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.9,
    roughness: 0.2,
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

  // 0: Cyber Katana
  const bladeMesh = new THREE.Group();
  bladeMesh.rotation.set(Math.PI * 0.5, 0, 0);
  bladeMesh.position.set(0, -0.02, 0.04);
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.018, 0.26, 8),
    steelMat,
  );
  const tsuba = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.022, 0.12),
    goldMat,
  );
  tsuba.position.y = 0.13;
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 1.02, 0.045),
    accentMat,
  );
  edge.position.set(0, 0.65, 0.014);
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 1.0, 0.03),
    steelMat,
  );
  spine.position.set(0, 0.64, -0.014);
  bladeMesh.add(hilt, tsuba, edge, spine);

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
    bladeMesh.visible = mode === 0;
    bowMesh.visible = mode === 1;
    gauntletMesh.visible = mode === 2;
    const colors = [0x00f5d4, 0xffc300, 0xff2a6d];
    accentMat.color.setHex(colors[mode]);
    accentMat.emissive.setHex(colors[mode]);
  };

  return { weaponGroup, setMode };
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

  // Subtle holographic summoning crystal while async VRM/GLB streams in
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
      opacity: isNpc ? 0.3 : 0.62,
      side: THREE.DoubleSide,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  const { weaponGroup, setMode } = buildWeaponSet(cfg.accent);
  let activeVrm: VRM | null = null;
  let activeMixer: THREE.AnimationMixer | null = null;
  let glbActions: {
    idle?: THREE.AnimationAction;
    walk?: THREE.AnimationAction;
    run?: THREE.AnimationAction;
  } = {};
  let currentGlbState: "idle" | "walk" | "run" = "idle";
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

      // Clean up any previous loaded model
      while (modelHolder.children.length > 0) {
        modelHolder.remove(modelHolder.children[0]);
      }
      activeVrm = null;
      activeMixer = null;
      glbActions = {};

      const vrm = gltf.userData.vrm as VRM | undefined;
      if (vrm) {
        // Normalize VRM 0.x orientation to face +Z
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

        // Attach weapon directly to the real 3D VRM right hand bone!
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
        // Standard GLB / Mixamo / Blender rigged model support!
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

  // Start loading immediately
  void loadModelUrl(customUrl || cfg.url);

  const updateAnim = (
    dt: number,
    time: number,
    speed: number,
    attackPhase = 0,
    guarding = false,
  ) => {
    auraRing.rotation.z = time * 0.65;
    if (loadingBeacon.visible) {
      loadingBeacon.rotation.y = time * 2.4;
      loadingBeacon.rotation.x = time * 1.3;
    }

    if (activeMixer) {
      activeMixer.update(dt);
      const nextState: "idle" | "walk" | "run" =
        speed > 7.5 ? "run" : speed > 0.25 ? "walk" : "idle";
      if (nextState !== currentGlbState) {
        const prev = glbActions[currentGlbState];
        const next = glbActions[nextState];
        if (next && prev && next !== prev) {
          next.reset().fadeIn(0.2).play();
          prev.fadeOut(0.2);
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
    const rUpperLeg = bone(VRMHumanBoneName.RightUpperLeg);
    const rLowerLeg = bone(VRMHumanBoneName.RightLowerLeg);

    const moving = speed > 0.25;
    const sprinting = speed > 7.8;
    const freq = sprinting ? 12.0 : 8.2;
    const stride = moving ? Math.sin(time * freq) : 0;
    const amp = moving ? Math.min(0.75, speed * 0.085) : 0;

    // Legs & Knees (Real anatomical knee bend while running!)
    if (moving) {
      if (lUpperLeg) lUpperLeg.rotation.set(-stride * amp, 0, 0);
      if (rUpperLeg) rUpperLeg.rotation.set(stride * amp, 0, 0);
      if (lLowerLeg) {
        lLowerLeg.rotation.x = Math.max(0, Math.cos(time * freq) * amp * 1.15);
      }
      if (rLowerLeg) {
        rLowerLeg.rotation.x = Math.max(0, -Math.cos(time * freq) * amp * 1.15);
      }
      modelHolder.position.y = Math.abs(Math.cos(time * freq)) * 0.055;
      if (spine) spine.rotation.x = sprinting ? 0.2 : 0.1;
    } else {
      modelHolder.position.y = 0;
      // Natural Persona-style relaxed heroic stance
      if (lUpperLeg) lUpperLeg.rotation.set(-0.04, 0.08, -0.05);
      if (rUpperLeg) rUpperLeg.rotation.set(0.05, -0.08, 0.05);
      if (lLowerLeg) lLowerLeg.rotation.x = 0.05;
      if (rLowerLeg) rLowerLeg.rotation.x = 0.04;
      if (spine) spine.rotation.set(Math.sin(time * 2.1) * 0.025, 0, 0);
    }

    if (chest) {
      chest.rotation.set(Math.sin(time * 2.1) * 0.02, 0, 0);
    }
    if (head) {
      head.rotation.set(
        Math.sin(time * 1.4) * 0.03,
        moving ? 0 : Math.sin(time * 0.9) * 0.11,
        0,
      );
    }

    // Arms & Combat Poses
    // Verified visually on @pixiv/three-vrm normalized bones: LeftUpperArm down = +Z, RightUpperArm down = -Z!
    if (attackPhase > 0) {
      const swing = Math.sin(attackPhase * Math.PI);
      if (rUpperArm) rUpperArm.rotation.set(-1.5 * swing, -0.35 * swing, -0.65);
      if (rLowerArm) rLowerArm.rotation.set(0, 0.45, 0);
      if (lUpperArm) lUpperArm.rotation.set(0.45 * swing, 0, 1.15);
      if (lLowerArm) lLowerArm.rotation.set(0, -0.4, 0);
      if (spine) spine.rotation.y = -0.45 * swing;
    } else if (guarding) {
      if (rUpperArm) rUpperArm.rotation.set(-1.05, 0.45, -0.65);
      if (rLowerArm) rLowerArm.rotation.set(0, 1.25, 0);
      if (lUpperArm) lUpperArm.rotation.set(-1.0, -0.45, 0.65);
      if (lLowerArm) lLowerArm.rotation.set(0, -1.25, 0);
    } else if (moving) {
      if (lUpperArm) lUpperArm.rotation.set(stride * amp * 0.85, 0, 1.25);
      if (lLowerArm) lLowerArm.rotation.set(0, -0.42, 0);
      if (rUpperArm) rUpperArm.rotation.set(-stride * amp * 0.85, 0, -1.25);
      if (rLowerArm) rLowerArm.rotation.set(0, 0.42, 0);
    } else {
      // Natural relaxed anime arms down at sides with soft elbow bend
      if (lUpperArm) {
        lUpperArm.rotation.set(0.05, 0, 1.26 - Math.sin(time * 2.1) * 0.025);
      }
      if (lLowerArm) lLowerArm.rotation.set(0, -0.22, 0);
      if (rUpperArm) {
        rUpperArm.rotation.set(
          isNpc ? 0.05 : -0.14,
          0,
          -1.24 + Math.sin(time * 2.1) * 0.025,
        );
      }
      if (rLowerArm) rLowerArm.rotation.set(0, isNpc ? 0.22 : 0.38, 0);
    }

    // Natural VRM facial blinking + subtle smile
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
        attackPhase > 0 ? 0.0 : 0.18,
      );
      activeVrm.expressionManager.setValue(
        VRMExpressionPresetName.Angry,
        attackPhase > 0 ? 0.65 : 0.0,
      );
    }

    // Update VRM spring bones (real flowing hair & clothes physics!)
    activeVrm.update(dt);
  };

  return {
    root,
    weaponGroup,
    auraRing,
    setWeaponMode,
    loadCustomModel: loadModelUrl,
    updateAnim,
  };
}

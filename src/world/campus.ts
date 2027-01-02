import { wildflowers } from "./tide";
import { galleries, paving, canopy } from "./gardens";
import { high, eco, sky, relief, ornament, polishedFloor, jade } from "./realism";
import * as THREE from "three";
import {
  HeroConfig,
  TIME_SLOTS,
  TimeSlot,
  WeatherId,
  ZoneId,
} from "../game/data";
import { CharacterRig, createCharacterRig } from "./character";
import { DroneStyleId, WeaponShape } from "../game/systems";
import {
  createAcademyBannerTexture,
  createBookshelfTexture,
  createCampusFloorTextures,
  createHologramBoardTexture,
  createMarbleColumnTextures,
  createSunlitWindowTexture,
  createWoodParquetTextures,
} from "./textures";

export interface ZoneInteractable {
  id: string;
  kind: "activity" | "travel" | "dungeon";
  label: string;
  sublabel: string;
  position: THREE.Vector3;
  radius: number;
  accentHex: string;
  targetZone?: ZoneId;
  activityId?:
    | "train"
    | "class"
    | "hangout"
    | "shop"
    | "confidant-ally"
    | "confidant-strategia"
    | "chrono"
    | "sandbox"
    | "photo"
    | "jukebox"
    | "campus-event";
}

export interface RadarPoint {
  x: number;
  z: number;
  color: string;
  kind: ZoneInteractable["kind"];
  id: string;
}

export interface RadarData {
  zone: ZoneId;
  radius: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  points: RadarPoint[];
}

export type TrainingMode = "crystals" | "waves" | "dummy";

export const TRAINING_MODE_LABELS: Record<TrainingMode, string> = {
  crystals: "⚡ COURSE AUX CRISTAUX",
  waves: "🦘 SURVIE ONDES & MÉTÉORES",
  dummy: "🎯 DÉFI COMBO MANNEQUIN 3D",
};

export interface TrainingState {
  active: boolean;
  mode: TrainingMode;
  modeLabel: string;
  timeLeft: number;
  score: number;
  combo: number;
  rank: "S" | "A" | "B" | "C";
  atkReward: number;
  hpReward: number;
  eventText?: string;
}

interface TrainingTarget {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  points: number;
  color: number;
  aerial: boolean;
}

interface TrainingShockwave {
  mesh: THREE.Mesh;
  originX: number;
  originZ: number;
  radius: number;
  speed: number;
  resolved: boolean;
}

interface TrainingMeteor {
  group: THREE.Group;
  fill: THREE.Mesh;
  x: number;
  z: number;
  radius: number;
  age: number;
  duration: number;
}

interface Obstacle {
  x: number;
  z: number;
  r: number;
}

export class CampusWorld {
  public readonly group = new THREE.Group();
  public player: CharacterRig;
  public playerPos = new THREE.Vector3(0, 0, 8.5);
  public playerYaw = Math.PI;
  public cameraYaw = 0;
  public cameraPitch = 0.34;
  public currentZone: ZoneId = "plaza";

  // Smooth console-style movement inertia, 3D Jump, Dash & damped camera look target
  private velX = 0;
  private velY = 0;
  private velZ = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private attackAnimTimer = 0;
  private comboStep = 0;
  private camLookSmooth = new THREE.Vector3(0, 1.5, 8.5);

  // Real-time 3D Plaza Training Minigame (3 Varied Drills!)
  public trainingActive = false;
  public trainingMode: TrainingMode = "crystals";
  private trainingGroup = new THREE.Group();
  private trainingTime = 0;
  private trainingScore = 0;
  private trainingCombo = 0;
  private trainingTargets: TrainingTarget[] = [];
  private shockwaves: TrainingShockwave[] = [];
  private meteors: TrainingMeteor[] = [];
  private shockwaveTimer = 2.6;
  private meteorTimer = 1.8;
  private survivalTick = 0;

  // Holo-Dummy Drill state
  private dummyGroup: THREE.Group | null = null;
  private dummyCoreMat: THREE.MeshStandardMaterial | null = null;
  private dummyRingMat: THREE.MeshBasicMaterial | null = null;
  private dummyPos = new THREE.Vector3(0, 0, 8.5);
  private dummyReq: "ground" | "jump" | "dash" = "ground";
  private dummyReqTimer = 0;
  private dummyHitCd = 0;

  private burstRings: { mesh: THREE.Mesh; age: number }[] = [];
  public onTrainingUpdate?: (state: TrainingState) => void;
  public onTrainingComplete?: (state: TrainingState) => void;
  public onTrainingSfx?: (kind: "hit" | "dash" | "jump" | "hurt" | "finish") => void;

  private zoneGroups: Record<ZoneId, THREE.Group> = {
    plaza: new THREE.Group(),
    school: new THREE.Group(),
    hideout: new THREE.Group(),
    rooftop: new THREE.Group(),
  };
  private zoneInteractables: Record<ZoneId, ZoneInteractable[]> = {
    plaza: [],
    school: [],
    hideout: [],
    rooftop: [],
  };
  private zoneObstacles: Record<ZoneId, Obstacle[]> = {
    plaza: [],
    school: [],
    hideout: [],
    rooftop: [],
  };
  private zoneBounds: Record<ZoneId, number> = {
    plaza: 22.4,
    school: 10.6,
    hideout: 11.4,
    rooftop: 15.8,
  };
  private zoneSpawns: Record<ZoneId, THREE.Vector3> = {
    plaza: new THREE.Vector3(0, 0, 8.5),
    school: new THREE.Vector3(0, 0, 4.2),
    hideout: new THREE.Vector3(0, 0, 6.2),
    rooftop: new THREE.Vector3(0, 0, 5.5),
  };

  private sunDir: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private heroLight: THREE.PointLight;
  private skyDomeMat: THREE.MeshBasicMaterial | null = null;
  private rooftopSkyMat: THREE.MeshBasicMaterial | null = null;
  public skyTextures: Record<TimeSlot, THREE.Texture> | null = null;
  private lampGlowMat: THREE.MeshStandardMaterial | null = null;
  private plazaAllyRig: CharacterRig | null = null;
  private animatedSpinners: THREE.Object3D[] = [];
  private portalRings: THREE.Mesh[] = [];
  private npcRigs: CharacterRig[] = [];
  private particles: THREE.Points;
  private particleMat: THREE.PointsMaterial;
  public weather: WeatherId = "sakura";
  public photoMode = false;
  public photoPose: "idle" | "attack" | "guard" | "jump" = "idle";
  public photoZoom = 4.6;
  private customAuraHex: number | null = null;
  private customWeaponShape: WeaponShape = "katana";
  private customWeaponColor = 0x00f5d4;
  public onOrbCollected?: (xp: number, credits: number) => void;
  private droneStyle: DroneStyleId = "cyber-cat";
  private droneGroup = new THREE.Group();
  private dronePos = new THREE.Vector3(1.4, 1.85, 8.5);
  private droneWings: THREE.Object3D[] = [];
  private orbGroup = new THREE.Group();
  private campusOrbs: {
    mesh: THREE.Mesh;
    zone: ZoneId;
    baseY: number;
    active: boolean;
    respawnTimer: number;
  }[] = [];

  constructor(hero: HeroConfig) {
    this.hemi = new THREE.HemisphereLight(0xb8dcff, 0x5c4738, 0.62);
    this.group.add(this.hemi);

    this.sunDir = new THREE.DirectionalLight(0xfff1dc, 1.15);
    this.sunDir.position.set(18, 32, 16);
    this.sunDir.castShadow = true;
    this.sunDir.shadow.mapSize.setScalar(high ? 2048 : 1024);
    this.sunDir.shadow.normalBias = 0.025;
    this.sunDir.shadow.camera.far = 95;
    const d = 28;
    this.sunDir.shadow.camera.left = -d;
    this.sunDir.shadow.camera.right = d;
    this.sunDir.shadow.camera.top = d;
    this.sunDir.shadow.camera.bottom = -d;
    this.group.add(this.sunDir);

    const texLoader = new THREE.TextureLoader();

    this.buildPlaza(texLoader);
    this.buildSchool();
    this.buildHideout(texLoader);
    this.buildRooftop();

    this.group.add(
      this.zoneGroups.plaza,
      this.zoneGroups.school,
      this.zoneGroups.hideout,
      this.zoneGroups.rooftop,
    );

    // Dynamic 3D Weather Particle System (Sunlit Motes / Sakura Petals / Neon Rain!)
    const count = 240;
    const posArr = new Float32Array(count * 3);
    const colArr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const rad = 1.5 + Math.random() * 21;
      const a = Math.random() * Math.PI * 2;
      posArr[i * 3] = Math.cos(a) * rad;
      posArr[i * 3 + 1] = 0.5 + Math.random() * 13;
      posArr[i * 3 + 2] = Math.sin(a) * rad;
      colArr[i * 3] = 1;
      colArr[i * 3 + 1] = 0.72;
      colArr[i * 3 + 2] = 0.85;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
    this.particleMat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
    });
    this.particles = new THREE.Points(pGeo, this.particleMat);
    this.group.add(this.particles);
    this.applyWeather("sakura");

    this.player = createCharacterRig(hero.preset);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.group.add(this.player.root);

    this.heroLight = new THREE.PointLight(hero.accentColor, 2.5, 9);
    this.group.add(this.heroLight);

    // 3D Companion Drone Pet + Floating Collectible XP/Credit Orbs!
    this.buildDroneMesh(this.droneStyle);
    this.group.add(this.droneGroup);
    this.initCampusOrbs();
    this.group.add(this.orbGroup);

    this.setZone("plaza");
  }

  private buildDetailedTree(
    parent: THREE.Group,
    x: number,
    z: number,
    marbleMat: THREE.Material,
  ) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    if (!eco) wildflowers(tree, [[0, .61, 0]]);

    // Carved octagonal marble planter with dark soil
    const planter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.55, 0.55, 8),
      marbleMat,
    );
    planter.position.y = 0.275;
    planter.castShadow = true;
    planter.receiveShadow = true;
    tree.add(planter);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(1.56, 1.56, 0.12, 8),
      marbleMat,
    );
    rim.position.y = 0.56;
    tree.add(rim);

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.3, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.95 }),
    );
    soil.position.y = 0.56;
    tree.add(soil);

    // Sculpted bark trunk + 3 branches
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x543624,
      roughness: 0.9,
    });
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.3, 2.1, 8),
      barkMat,
    );
    trunk.position.y = 1.55;
    trunk.castShadow = true;
    tree.add(trunk);
    if (!eco) {
      canopy(tree, barkMat);
      parent.add(tree);
      return;
    }

    const foliageMats = [
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.7 }),
    ];

    // Multi-layered lush anime tree crown (9 sculpted foliage puffs — zero ugly single sphere!)
    const puffs: [number, number, number, number, number][] = [
      [0, 3.1, 0, 1.15, 0],
      [-0.85, 2.75, 0.45, 0.92, 1],
      [0.85, 2.8, 0.35, 0.95, 1],
      [0.15, 2.85, -0.85, 0.95, 0],
      [-0.65, 2.9, -0.65, 0.85, 2],
      [0.6, 3.45, -0.15, 0.85, 2],
      [-0.45, 3.55, 0.35, 0.82, 1],
      [0.05, 3.9, 0.05, 0.72, 2],
    ];
    puffs.forEach(([px, py, pz, r, mIdx]) => {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        foliageMats[mIdx],
      );
      puff.position.set(px, py, pz);
      puff.scale.set(1.12, 0.84, 1.08);
      puff.castShadow = true;
      tree.add(puff);
    });

    // Subtle blue/white hydrangea flower clusters around planter base
    const flowerMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x2563eb,
      emissiveIntensity: 0.25,
    });
    for (let f = 0; f < 5; f++) {
      const a = (f / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), flowerMat);
      fl.position.set(Math.cos(a) * 0.85, 0.74, Math.sin(a) * 0.85);
      tree.add(fl);
    }

    parent.add(tree);
  }

  private createSkyDomeTexture(slot: TimeSlot): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    if (slot === 0) {
      grad.addColorStop(0.0, "#1d4ed8");
      grad.addColorStop(0.32, "#3b82f6");
      grad.addColorStop(0.58, "#7dd3fc");
      grad.addColorStop(0.78, "#cbd5e1");
      grad.addColorStop(1.0, "#475569");
    } else if (slot === 1) {
      grad.addColorStop(0.0, "#312e81");
      grad.addColorStop(0.28, "#9333ea");
      grad.addColorStop(0.52, "#f97316");
      grad.addColorStop(0.72, "#fdba74");
      grad.addColorStop(1.0, "#431407");
    } else {
      grad.addColorStop(0.0, "#050714");
      grad.addColorStop(0.34, "#13113a");
      grad.addColorStop(0.62, "#2e1065");
      grad.addColorStop(0.82, "#4c1d95");
      grad.addColorStop(1.0, "#0f172a");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    if (slot === 2) {
      // Crisp twinkling starfield + pale crescent moon in the evening sky!
      for (let i = 0; i < 95; i++) {
        const sx = (i * 97 + 23) % 512;
        const sy = 18 + ((i * 53) % 240);
        const r = i % 5 === 0 ? 1.8 : 1.0;
        ctx.fillStyle =
          i % 7 === 0 ? "rgba(103,232,249,0.9)" : "rgba(255,255,255,0.78)";
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(254, 240, 138, 0.92)";
      ctx.beginPath();
      ctx.arc(370, 118, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#13113a";
      ctx.beginPath();
      ctx.arc(380, 112, 19, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Soft atmospheric cloud streaks
      ctx.fillStyle =
        slot === 1 ? "rgba(255, 220, 175, 0.22)" : "rgba(255,255,255,0.16)";
      for (let i = 0; i < 18; i++) {
        const cx = (i * 83) % 512;
        const cy = 155 + (i % 5) * 26;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          55 + (i % 3) * 24,
          9 + (i % 3) * 4,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildPlaza(_texLoader: THREE.TextureLoader) {
    const g = this.zoneGroups.plaza;
    const obs = this.zoneObstacles.plaza;
    const inter = this.zoneInteractables.plaza;

    // Crisp procedural atmospheric sky dome with live Morning / Afternoon / Evening palettes!
    this.skyTextures = {
      0: sky(this.createSkyDomeTexture(0), 0),
      1: sky(this.createSkyDomeTexture(1), 1),
      2: sky(this.createSkyDomeTexture(2), 2),
    };
    this.skyDomeMat = new THREE.MeshBasicMaterial({
      map: this.skyTextures[0],
      side: THREE.BackSide,
      fog: false,
    });
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(140, 32, 20),
      this.skyDomeMat,
    );
    g.add(skyDome);

    // Balanced warm stone travertine Plaza floor (readable, crisp, never blinding!)
    const floorTex = createCampusFloorTextures();
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 27, 1, 48),
      new THREE.MeshStandardMaterial({
        color: 0xc2b8a8,
        map: floorTex.map,
        ...relief(floorTex.bumpMap),
        emissive: 0x38bdf8,
        emissiveMap: floorTex.emissiveMap,
        emissiveIntensity: 0.16,
        roughness: 0.62,
        metalness: 0.08,
      }),
    );
    floor.position.y = -0.5;
    floor.receiveShadow = true;
    g.add(floor);
    if (!eco) {
      galleries(g);
      paving(g);
    }

    const marbleTex = createMarbleColumnTextures();
    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0xd6cfc2,
      map: marbleTex.map,
      bumpMap: marbleTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.5,
      metalness: 0.08,
    });
    const cleanMarbleMat = new THREE.MeshStandardMaterial({
      color: 0xd5cec2,
      roughness: 0.48,
      metalness: 0.08,
    });
    const slateTrimMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.35,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd49b1a,
      roughness: 0.3,
      metalness: 0.72,
    });
    const bannerTex = createAcademyBannerTexture();
    const bannerMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });

    // Central Academy Armillary Monolith (stepped marble + spinning gold astrolabe rings!)
    const step1 = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 3.0, 0.35, 8),
      cleanMarbleMat,
    );
    step1.position.y = 0.175;
    step1.receiveShadow = true;
    g.add(step1);
    ornament(g, goldMat);

    const step2 = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.2, 0.65, 8),
      marbleMat,
    );
    step2.position.y = 0.67;
    step2.castShadow = true;
    g.add(step2);
    obs.push({ x: 0, z: 0, r: 2.9 });

    const armillary = new THREE.Group();
    armillary.position.y = 2.85;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, high ? 6 : 0),
      high ? jade() :
      new THREE.MeshStandardMaterial({
        color: 0x00f5d4,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.15,
        roughness: 0.15,
      }),
    );
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.06, high ? 32 : 8, high ? 192 : 32), goldMat);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.05, high ? 32 : 8, high ? 192 : 32), goldMat);
    ringB.rotation.x = Math.PI / 3;
    ringB.rotation.y = Math.PI / 4;
    armillary.add(crystal, ringA, ringB);
    g.add(armillary);
    this.animatedSpinners.push(armillary);

    inter.push({
      id: "plaza-train",
      kind: "activity",
      activityId: "train",
      label: "⚡ CRISTAL D'ENTRAÎNEMENT (3 DÉFIS)",
      sublabel: "Cristaux · Survie Ondes · Combo Mannequin (+ATQ & PV)",
      position: new THREE.Vector3(0, 3.2, 0),
      radius: 5.2,
      accentHex: "#00f5d4",
    });

    // Fluted Classical Columns + Crested Banners + Lamp Posts + Lush Trees
    const lampMetal = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.75,
    });
    const lampGlow = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    this.lampGlowMat = lampGlow;

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      if (Math.abs(Math.sin(ang)) < 0.28 && Math.cos(ang) < -0.5) continue;
      const px = Math.sin(ang) * 23.2;
      const pz = Math.cos(ang) * 23.2;

      // Pedestal base
      const ped = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.85, 1.9),
        cleanMarbleMat,
      );
      ped.position.set(px, 0.425, pz);
      ped.lookAt(0, 0.425, 0);
      g.add(ped);

      // Fluted cylindrical column shaft
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.78, 8.2, 16),
        marbleMat,
      );
      col.position.set(px, 4.9, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
      obs.push({ x: px, z: pz, r: 1.35 });

      // Ornate gold & marble capital
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(1.95, 0.5, 1.95),
        goldMat,
      );
      cap.position.set(px, 9.2, pz);
      cap.lookAt(0, 9.2, 0);
      g.add(cap);

      // Crested Academy Silk Banner
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 3.8),
        bannerMat,
      );
      banner.position.set(Math.sin(ang) * 22.1, 5.9, Math.cos(ang) * 22.1);
      banner.lookAt(0, 5.9, 0);
      g.add(banner);

      // Alternating Lush Trees & Academy Streetlamp Lanterns
      const tAng = ang + Math.PI / 12;
      const tx = Math.sin(tAng) * 18.6;
      const tz = Math.cos(tAng) * 18.6;
      if (Math.abs(tx) > 5.5 || tz > -8) {
        if (i % 2 === 0) {
          this.buildDetailedTree(g, tx, tz, cleanMarbleMat);
          obs.push({ x: tx, z: tz, r: 1.55 });
        } else {
          // Wrought-iron Academy lamp post
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.14, 4.2, 8),
            lampMetal,
          );
          pole.position.set(tx, 2.1, tz);
          g.add(pole);
          const lantern = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.32, 0),
            lampGlow,
          );
          lantern.position.set(tx, 4.4, tz);
          g.add(lantern);
          obs.push({ x: tx, z: tz, r: 0.65 });
        }
      }
    }

    // Crisp 3D Perimeter Stone Parapet Wall + Balusters + Upper Colonnade Entablature Ring
    const lowWall = new THREE.Mesh(
      new THREE.CylinderGeometry(24.9, 25.1, 0.72, 48, 1, true),
      cleanMarbleMat,
    );
    lowWall.position.y = 0.36;
    lowWall.material.side = THREE.DoubleSide;
    g.add(lowWall);

    const balus = new THREE.Mesh(
      new THREE.TorusGeometry(24.6, 0.24, 8, 64),
      slateTrimMat,
    );
    balus.rotation.x = Math.PI / 2;
    balus.position.y = 1.25;
    g.add(balus);

    for (let b = 0; b < 48; b++) {
      const a = (b / 48) * Math.PI * 2;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 0.6, 6),
        cleanMarbleMat,
      );
      post.position.set(Math.sin(a) * 24.6, 0.95, Math.cos(a) * 24.6);
      g.add(post);
    }

    // Upper Stone Colonnade Entablature + Gold Cornice connecting the columns
    const upperBeam = new THREE.Mesh(
      new THREE.TorusGeometry(23.2, 0.62, 8, 64),
      cleanMarbleMat,
    );
    upperBeam.rotation.x = Math.PI / 2;
    upperBeam.position.y = 9.75;
    g.add(upperBeam);

    const upperGoldTrim = new THREE.Mesh(
      new THREE.TorusGeometry(22.75, 0.14, 6, 64),
      goldMat,
    );
    upperGoldTrim.rotation.x = Math.PI / 2;
    upperGoldTrim.position.y = 9.3;
    g.add(upperGoldTrim);

    // Crisp 3D Distant Academy Skyline Towers & Floating Crystal Spires around the Plaza
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x3b4d6b,
      roughness: 0.65,
      metalness: 0.2,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.4,
    });
    const towerWinMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
    });
    for (let t = 0; t < 16; t++) {
      const a = (t / 16) * Math.PI * 2 + 0.18;
      const dist = 46 + (t % 3) * 11;
      const h = 16 + (t % 4) * 7.5;
      const w = 5.2 + (t % 3) * 2.2;
      const tx = Math.sin(a) * dist;
      const tz = Math.cos(a) * dist;

      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), towerMat);
      tower.position.set(tx, h * 0.5 - 6, tz);
      tower.lookAt(0, h * 0.5 - 6, 0);
      g.add(tower);

      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(w * 0.72, 6.5 + (t % 3) * 2.5, 4),
        roofMat,
      );
      spire.position.set(tx, h - 6 + 3.25 + (t % 3) * 1.25, tz);
      spire.rotation.y = a + Math.PI / 4;
      g.add(spire);

      // Crisp illuminated vertical academy window strip
      const winStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.32, h * 0.52),
        towerWinMat,
      );
      winStrip.position.set(
        Math.sin(a) * (dist - w * 0.52),
        h * 0.55 - 5,
        Math.cos(a) * (dist - w * 0.52),
      );
      winStrip.lookAt(0, h * 0.55 - 5, 0);
      g.add(winStrip);
    }

    // West Arch: L'ÉCOLE (Salle de Classe)
    this.addZoneArch(g, -14.5, 0, Math.PI / 2, 0x38bdf8);
    inter.push({
      id: "door-school",
      kind: "travel",
      targetZone: "school",
      label: "🏫 ALLER À L'ÉCOLE",
      sublabel: "Vrais cours de dev avec Strategia (+ATQ)",
      position: new THREE.Vector3(-14.5, 3.2, 0),
      radius: 4.2,
      accentHex: "#38bdf8",
    });

    // East Arch: TERRASSE / REPAIRE
    this.addZoneArch(g, 14.5, 0, -Math.PI / 2, 0xffb703);
    inter.push({
      id: "door-hideout",
      kind: "travel",
      targetZone: "hideout",
      label: "☕ ALLER AU REPAIRE",
      sublabel: "Terrasse Café · Amis & Réunion Donjon",
      position: new THREE.Vector3(14.5, 3.2, 0),
      radius: 4.2,
      accentHex: "#ffb703",
    });

    // North Portal: DONJON (La Faille)
    const portalPos = new THREE.Vector3(0, 3.2, -18.2);
    const portalMat = new THREE.MeshStandardMaterial({
      color: 0xff2a6d,
      emissive: 0xff1e56,
      emissiveIntensity: 2.4,
      roughness: 0.15,
    });
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.8 - i * 0.55, 0.14 - i * 0.02, 12, 40),
        portalMat,
      );
      ring.position.copy(portalPos);
      g.add(ring);
      this.portalRings.push(ring);
    }
    const vortex = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 32),
      new THREE.MeshBasicMaterial({
        color: 0x2d0626,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    );
    vortex.position.copy(portalPos);
    g.add(vortex);

    inter.push({
      id: "plaza-dungeon",
      kind: "dungeon",
      label: "🔥 ENTRER DANS LE DONJON",
      sublabel: "Infiltrer le Palais et affronter le Boss",
      position: new THREE.Vector3(0, 3.5, -17.5),
      radius: 4.8,
      accentHex: "#ff2a6d",
    });

    // South-East Plaza: 3D BOUTIQUE TECH KIOSK (Potions, ATB Tonics & Cyber-Chips!)
    const shopGroup = new THREE.Group();
    shopGroup.position.set(10.2, 0, 10.2);
    shopGroup.rotation.y = -Math.PI * 0.75;
    const kioskBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.85, 1.05, 8),
      slateTrimMat,
    );
    kioskBase.position.y = 0.525;
    kioskBase.castShadow = true;
    kioskBase.receiveShadow = true;
    shopGroup.add(kioskBase);

    const kioskGlowMat = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      emissive: 0x00f5d4,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const kioskCounter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.7, 0.14, 8),
      kioskGlowMat,
    );
    kioskCounter.position.y = 1.08;
    shopGroup.add(kioskCounter);

    const canopyPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 3.0, 8),
      goldMat,
    );
    canopyPillar.position.set(0, 2.5, -0.9);
    shopGroup.add(canopyPillar);

    const canopyTop = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.35, 0.22, 8),
      slateTrimMat,
    );
    canopyTop.position.set(0, 3.9, 0);
    shopGroup.add(canopyTop);

    const holoChip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffc300,
        emissive: 0xffb703,
        emissiveIntensity: 1.9,
        roughness: 0.15,
        metalness: 0.6,
      }),
    );
    holoChip.position.set(0, 2.15, 0);
    shopGroup.add(holoChip);
    this.animatedSpinners.push(holoChip);
    g.add(shopGroup);
    obs.push({ x: 10.2, z: 10.2, r: 2.05 });

    inter.push({
      id: "plaza-shop",
      kind: "activity",
      activityId: "shop",
      label: "🛒 BOUTIQUE & ARMURERIE 3D",
      sublabel: "Armes 3D, Sérums, Expresso ATB & Puces (Crédits ¥)",
      position: new THREE.Vector3(10.2, 2.8, 10.2),
      radius: 4.3,
      accentHex: "#ffc300",
    });

    // North-East Plaza: Golden Persona Campus Event Beacon!
    const evGroup = new THREE.Group();
    evGroup.position.set(10.6, 0, -9.8);
    const evPed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.9, 1.0, 8),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.3,
        metalness: 0.75,
      }),
    );
    evPed.position.y = 0.5;
    const evStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xec4899,
        emissiveIntensity: 1.5,
        roughness: 0.15,
      }),
    );
    evStar.position.y = 1.95;
    evGroup.add(evPed, evStar);
    this.animatedSpinners.push(evStar);
    g.add(evGroup);
    obs.push({ x: 10.6, z: -9.8, r: 1.25 });
    inter.push({
      id: "plaza-event",
      kind: "activity",
      activityId: "campus-event",
      label: "🎲 ÉVÉNEMENT CAMPUS DU JOUR",
      sublabel: "Dialogue interactif à 3 choix (Cartes, XP, ATQ ou ¥)",
      position: new THREE.Vector3(10.6, 2.7, -9.8),
      radius: 4.2,
      accentHex: "#f472b6",
    });

    // South-West Plaza: 3D Squad Ally NPC (Confidant Le Chariot!)
    const allyRig = createCharacterRig("mina", true);
    allyRig.root.position.set(-10.2, 0, 10.2);
    allyRig.root.rotation.y = Math.PI * 0.75;
    g.add(allyRig.root);
    this.plazaAllyRig = allyRig;
    this.npcRigs.push(allyRig);
    obs.push({ x: -10.2, z: 10.2, r: 1.15 });

    inter.push({
      id: "plaza-ally",
      kind: "activity",
      activityId: "confidant-ally",
      label: "⚡ LIEN ESCOUADE (LE CHARIOT)",
      sublabel: "Renforce ton Soutien d'équipe & l'Assaut Général",
      position: new THREE.Vector3(-10.2, 2.4, 10.2),
      radius: 3.9,
      accentHex: "#00f5d4",
    });

    // South Arch: TOIT-OBSERVATOIRE (Sandbox Code Live + Mode Photo 3D + Jukebox!)
    this.addZoneArch(g, 0, 17.8, Math.PI, 0xc084fc);
    inter.push({
      id: "door-rooftop",
      kind: "travel",
      targetZone: "rooftop",
      label: "🔭 MONTER AU TOIT-OBSERVATOIRE",
      sublabel: "Vue panoramique · Sandbox JS, Mode Photo & Jukebox",
      position: new THREE.Vector3(0, 3.2, 17.4),
      radius: 4.4,
      accentHex: "#c084fc",
    });
  }

  private buildSchool() {
    const g = this.zoneGroups.school;
    const obs = this.zoneObstacles.school;
    const inter = this.zoneInteractables.school;

    // Warm sunlit polished wood parquet floor
    const parquet = createWoodParquetTextures(false);
    const woodFloor = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.8, 22, high ? 96 : 1, 1, high ? 88 : 1),
      new THREE.MeshStandardMaterial({
        map: parquet.map,
        ...relief(parquet.bumpMap),
        roughness: 0.34,
        metalness: 0.12,
      }),
    );
    woodFloor.position.y = -0.4;
    woodFloor.receiveShadow = true;
    g.add(woodFloor);
    polishedFloor(g);

    // Architectural Walls & Vaulted Ceiling (crisp interior matching b1.webp!)
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xe8e2d5,
      roughness: 0.65,
    });
    const wainscotMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.5,
      metalness: 0.25,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.28,
      metalness: 0.72,
    });

    // Front wall (behind holographic chalkboard) & Back wall
    [-10.6, 10.8].forEach((wz) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 8.6, 0.5), wallMat);
      wall.position.set(0, 4.3, wz);
      wall.receiveShadow = true;
      g.add(wall);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(24, 1.3, 0.58),
        wainscotMat,
      );
      trim.position.set(0, 0.65, wz);
      g.add(trim);
    });

    // Left wall: Bookshelves packed with colorful books + Academy banners
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8.6, 22), wallMat);
    leftWall.position.set(-11.8, 4.3, 0);
    g.add(leftWall);

    const shelfTex = createBookshelfTexture();
    const shelfMat = new THREE.MeshStandardMaterial({
      map: shelfTex,
      roughness: 0.6,
    });
    [-5.5, 0, 5.5].forEach((sz) => {
      const bookcase = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 5.4, 4.2),
        shelfMat,
      );
      bookcase.position.set(-11.1, 2.7, sz);
      bookcase.castShadow = true;
      g.add(bookcase);
    });

    // Right wall: Giant Sunlit Academy Glass Windows flooding the classroom with daylight!
    const winTex = createSunlitWindowTexture();
    const winMat = new THREE.MeshStandardMaterial({
      map: winTex,
      emissive: 0xbae6fd,
      emissiveMap: winTex,
      emissiveIntensity: 0.55,
      roughness: 0.15,
    });
    const rightWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 8.6, 22),
      wainscotMat,
    );
    rightWall.position.set(11.8, 4.3, 0);
    g.add(rightWall);

    [-6, 0, 6].forEach((wz) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 6.2), winMat);
      win.rotation.y = -Math.PI / 2;
      win.position.set(11.55, 4.3, wz);
      g.add(win);
    });

    // Ceiling & Golden Halo Chandelier Rings (from b1.webp!)
    const ceiling = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.5, 22),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }),
    );
    ceiling.position.y = 8.6;
    g.add(ceiling);

    [2.6, 3.8].forEach((r, idx) => {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.08, 8, 36),
        goldMat,
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 7.2 - idx * 0.35, -1);
      g.add(halo);
    });
    const roomLight = new THREE.PointLight(0xfff7ed, 6.5, 26);
    roomLight.position.set(2, 6.5, -1);
    g.add(roomLight);

    // Giant Holographic Dev Blueprint Chalkboard (matching b1.webp!)
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 4.5, 0.35),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.35,
        metalness: 0.7,
      }),
    );
    boardFrame.position.set(0, 3.4, -10.2);
    g.add(boardFrame);

    const holoTex = createHologramBoardTexture();
    const boardScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 3.9),
      new THREE.MeshStandardMaterial({
        map: holoTex,
        emissive: 0xffffff,
        emissiveMap: holoTex,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      }),
    );
    boardScreen.position.set(0, 3.4, -9.98);
    g.add(boardScreen);

    // Academy Banners flanking chalkboard
    const bannerMat = new THREE.MeshStandardMaterial({
      map: createAcademyBannerTexture(),
      side: THREE.DoubleSide,
    });
    [-7.6, 7.6].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.6), bannerMat);
      b.position.set(bx, 4.6, -10.25);
      g.add(b);
    });

    // Teacher's Podium Desk with Holographic City/Code Projector
    const deskWood = new THREE.MeshStandardMaterial({
      color: 0x784824,
      roughness: 0.42,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.7,
      roughness: 0.3,
    });
    const cyanLed = new THREE.MeshBasicMaterial({ color: 0x22e6f5 });

    const teacherDesk = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.05, 1.35),
      deskWood,
    );
    teacherDesk.position.set(0, 0.525, -6.4);
    teacherDesk.castShadow = true;
    g.add(teacherDesk);
    obs.push({ x: 0, z: -6.4, r: 1.8 });

    const deskGlow = new THREE.Mesh(
      new THREE.BoxGeometry(3.44, 0.06, 1.38),
      cyanLed,
    );
    deskGlow.position.set(0, 0.96, -6.4);
    g.add(deskGlow);

    // Detailed Student Desks (wood top + blue LED edge + metal legs + chair + open notebook!)
    const notebookMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });
    [-6.6, -3.5, 3.5, 6.6].forEach((dx) => {
      [-2.2, 1.4, 4.8].forEach((dz) => {
        const deskGroup = new THREE.Group();
        deskGroup.position.set(dx, 0, dz);

        const top = new THREE.Mesh(
          new THREE.BoxGeometry(1.65, 0.1, 1.05),
          deskWood,
        );
        top.position.y = 0.88;
        top.castShadow = true;
        deskGroup.add(top);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(1.68, 0.035, 1.08),
          cyanLed,
        );
        trim.position.y = 0.82;
        deskGroup.add(trim);

        // 4 slender legs
        [
          [-0.7, -0.42],
          [0.7, -0.42],
          [-0.7, 0.42],
          [0.7, 0.42],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.84, 0.08),
            darkMetal,
          );
          leg.position.set(lx, 0.42, lz);
          deskGroup.add(leg);
        });

        // Open notebook on desk
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.04, 0.3),
          notebookMat,
        );
        book.position.set(-0.22, 0.95, 0.05);
        book.rotation.y = 0.12;
        deskGroup.add(book);

        // Chair tucked behind desk
        const seat = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.08, 0.58),
          deskWood,
        );
        seat.position.set(0, 0.48, 0.68);
        const back = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.52, 0.08),
          deskWood,
        );
        back.position.set(0, 0.76, 0.95);
        deskGroup.add(seat, back);

        g.add(deskGroup);
        obs.push({ x: dx, z: dz, r: 1.15 });
      });
    });

    // Professeure Strategia standing in front of her desk
    const strategia = createCharacterRig("strategia", true);
    strategia.root.position.set(0, 0, -7.85);
    strategia.root.rotation.y = 0;
    g.add(strategia.root);
    this.npcRigs.push(strategia);

    inter.push({
      id: "school-class",
      kind: "activity",
      activityId: "class",
      label: "📚 COURS CODE REVIEW",
      sublabel: "Patche de vrais bugs en classe (+15 ATQ & +¥200)",
      position: new THREE.Vector3(0, 2.6, -6.4),
      radius: 3.4,
      accentHex: "#00f5d4",
    });

    inter.push({
      id: "school-strategia",
      kind: "activity",
      activityId: "confidant-strategia",
      label: "✦ LIEN PROF. STRATEGIA",
      sublabel: "Dialogue Confidant · Débloque ATB 85% & +ATQ",
      position: new THREE.Vector3(4.5, 2.4, -5.8),
      radius: 3.3,
      accentHex: "#38bdf8",
    });

    inter.push({
      id: "school-chrono",
      kind: "activity",
      activityId: "chrono",
      label: "⏱️ DÉFI CHRONO DEV (60s)",
      sublabel: "Quiz express dev · Gagne Crédits ¥ & +ATQ",
      position: new THREE.Vector3(-4.5, 2.4, -5.8),
      radius: 3.3,
      accentHex: "#ffc300",
    });

    // Exit Arch back to Plaza
    this.addZoneArch(g, 0, 9.9, 0, 0xf59e0b);
    inter.push({
      id: "school-exit",
      kind: "travel",
      targetZone: "plaza",
      label: "← RETOUR PLACE CENTRALE",
      sublabel: "Sortir de la salle de classe",
      position: new THREE.Vector3(0, 3.0, 9.4),
      radius: 3.6,
      accentHex: "#f59e0b",
    });
  }

  private buildHideout(texLoader: THREE.TextureLoader) {
    const g = this.zoneGroups.hideout;
    const obs = this.zoneObstacles.hideout;
    const inter = this.zoneInteractables.hideout;

    // Far golden sunset ocean panorama using b2.webp
    const cafeTex = texLoader.load("assets/art/b2.webp");
    cafeTex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(86, 86, 56, 40, 1, true),
      new THREE.MeshBasicMaterial({
        map: cafeTex,
        side: THREE.BackSide,
        fog: false,
      }),
    );
    dome.position.y = 18;
    dome.rotation.y = Math.PI * 0.5;
    g.add(dome);

    // Rich Wooden Rooftop Terrace Deck Floor
    const deckTex = createWoodParquetTextures(true);
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(13.2, 13.8, 0.9, 32),
      new THREE.MeshStandardMaterial({
        map: deckTex.map,
        bumpMap: deckTex.bumpMap,
        bumpScale: 0.06,
        roughness: 0.52,
        metalness: 0.08,
      }),
    );
    deck.position.y = -0.45;
    deck.receiveShadow = true;
    g.add(deck);

    // Wrought-iron Terrace Perimeter Railings + Posts
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.8,
    });
    const topRail = new THREE.Mesh(
      new THREE.TorusGeometry(12.8, 0.075, 8, 48),
      ironMat,
    );
    topRail.rotation.x = Math.PI / 2;
    topRail.position.y = 1.1;
    const midRail = new THREE.Mesh(
      new THREE.TorusGeometry(12.8, 0.045, 6, 48),
      ironMat,
    );
    midRail.rotation.x = Math.PI / 2;
    midRail.position.y = 0.6;
    g.add(topRail, midRail);

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.06, 1.15, 6),
        ironMat,
      );
      post.position.set(Math.cos(a) * 12.8, 0.575, Math.sin(a) * 12.8);
      g.add(post);
    }

    // Café Conservatory Glass Façade along back-left (matching b2.webp!)
    const winTex = createSunlitWindowTexture();
    const conservatory = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 5.2, 0.45),
      new THREE.MeshStandardMaterial({
        map: winTex,
        emissive: 0xffb703,
        emissiveMap: winTex,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      }),
    );
    conservatory.position.set(-7.5, 2.6, -7.8);
    conservatory.rotation.y = 0.52;
    g.add(conservatory);

    // Warm Hanging Edison String Lights overhead
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = -5; i <= 5; i++) {
      const bx = i * 1.9;
      const by = 4.65 - Math.cos(i * 0.28) * 0.55;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bulbMat);
      bulb.position.set(bx, by, -3.2);
      g.add(bulb);
    }
    const cafeLight = new THREE.PointLight(0xffb703, 7, 24);
    cafeLight.position.set(0, 4.5, -2.5);
    g.add(cafeLight);

    // Stone Planters with Hydrangeas (matching b2.webp!)
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.7,
    });
    const bushMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.8,
    });
    const blueHydrangea = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      roughness: 0.55,
    });
    const pinkHydrangea = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      roughness: 0.55,
    });
    [
      [-9.5, 2.5],
      [9.5, 2.5],
      [-8.5, -5.5],
      [8.5, -5.5],
    ].forEach(([px, pz], idx) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 1.2), stoneMat);
      box.position.set(px, 0.375, pz);
      g.add(box);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), bushMat);
      bush.scale.set(1.2, 0.75, 0.9);
      bush.position.set(px, 0.95, pz);
      g.add(bush);
      for (let f = -1; f <= 1; f++) {
        const fl = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.28, 0),
          (idx + f) % 2 === 0 ? blueHydrangea : pinkHydrangea,
        );
        fl.position.set(px + f * 0.45, 1.25, pz + 0.12);
        g.add(fl);
      }
      obs.push({ x: px, z: pz, r: 1.25 });
    });

    // Café Tables + Parasols + Iced Coffee Glasses + Laptop on Main Table!
    const tableWood = new THREE.MeshStandardMaterial({
      color: 0x6b3f24,
      roughness: 0.4,
    });
    const parasolMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const tableCoords = [
      { x: 0, z: -3.2, big: true },
      { x: -6.4, z: -1.4, big: false },
      { x: 6.4, z: -1.4, big: false },
    ];
    tableCoords.forEach((tc) => {
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(
          tc.big ? 1.65 : 1.05,
          tc.big ? 1.65 : 1.05,
          0.14,
          20,
        ),
        tableWood,
      );
      top.position.set(tc.x, 1.0, tc.z);
      top.castShadow = true;
      g.add(top);

      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.22, 1.0, 10),
        ironMat,
      );
      leg.position.set(tc.x, 0.5, tc.z);
      g.add(leg);

      // 2 Iced coffee glasses on each table
      [-0.45, 0.45].forEach((cx) => {
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.065, 0.22, 8),
          new THREE.MeshStandardMaterial({
            color: 0xc2783e,
            roughness: 0.2,
          }),
        );
        cup.position.set(tc.x + cx, 1.18, tc.z + 0.35);
        g.add(cup);
      });

      if (!tc.big) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 3.2, 6),
          ironMat,
        );
        pole.position.set(tc.x, 2.1, tc.z);
        g.add(pole);
        const shade = new THREE.Mesh(
          new THREE.ConeGeometry(2.25, 0.8, 12),
          parasolMat,
        );
        shade.position.set(tc.x, 3.8, tc.z);
        g.add(shade);
      } else {
        // Open Silver Laptop on Main Hideout Table (matching b2.webp!)
        const laptopBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.04, 0.38),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7 }),
        );
        laptopBase.position.set(0.5, 1.09, -3.15);
        laptopBase.rotation.y = -0.35;
        g.add(laptopBase);
        const laptopScreen = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.36, 0.03),
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.7,
          }),
        );
        laptopScreen.position.set(0.44, 1.27, -3.32);
        laptopScreen.rotation.set(-0.2, -0.35, 0);
        g.add(laptopScreen);
      }
      obs.push({ x: tc.x, z: tc.z, r: tc.big ? 1.9 : 1.35 });
    });

    // Floating Holographic Dungeon Beacon above the meeting table
    const holoMap = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({
        color: 0xff2a6d,
        emissive: 0xff2a6d,
        emissiveIntensity: 2.0,
      }),
    );
    holoMap.position.set(-0.2, 1.95, -3.2);
    g.add(holoMap);
    this.animatedSpinners.push(holoMap);

    // Nox waiting at the café terrace
    const nox = createCharacterRig("nox", true);
    nox.root.position.set(-2.7, 0, -4.4);
    nox.root.rotation.y = 0.45;
    g.add(nox.root);
    this.npcRigs.push(nox);

    inter.push({
      id: "hideout-nox",
      kind: "activity",
      activityId: "hangout",
      label: "☕ PASSER DU TEMPS AVEC NOX",
      sublabel: "Lien Social +1 · +20 PV Max & +20% Ultime",
      position: new THREE.Vector3(-2.7, 2.4, -4.4),
      radius: 3.5,
      accentHex: "#ffb703",
    });

    inter.push({
      id: "hideout-dungeon",
      kind: "dungeon",
      label: "🔥 LANCER LE DONJON (RÉUNION)",
      sublabel: "Infiltrer le Palais maintenant !",
      position: new THREE.Vector3(0, 2.6, -3.2),
      radius: 3.5,
      accentHex: "#ff2a6d",
    });

    // Exit back to Plaza
    this.addZoneArch(g, 0, 10.2, 0, 0x00f5d4);
    inter.push({
      id: "hideout-exit",
      kind: "travel",
      targetZone: "plaza",
      label: "← RETOUR PLACE CENTRALE",
      sublabel: "Quitter le Repaire Café",
      position: new THREE.Vector3(0, 3.0, 9.6),
      radius: 3.6,
      accentHex: "#00f5d4",
    });
  }

  private addZoneArch(
    parent: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    color: number,
  ) {
    const arch = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.25,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const pillarGeo = new THREE.BoxGeometry(0.4, 3.9, 0.4);
    const left = new THREE.Mesh(pillarGeo, stoneMat);
    left.position.set(-1.55, 1.95, 0);
    const right = new THREE.Mesh(pillarGeo, stoneMat);
    right.position.set(1.55, 1.95, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.4, 0.46), stoneMat);
    top.position.set(0, 3.95, 0);
    const neonStrip = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.1, 0.5),
      glowMat,
    );
    neonStrip.position.set(0, 3.74, 0);
    const veil = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 3.5),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      }),
    );
    veil.position.set(0, 1.8, 0);
    arch.add(left, right, top, neonStrip, veil);
    arch.position.set(x, 0, z);
    arch.rotation.y = rotY;
    parent.add(arch);
  }

  private buildRooftop() {
    const g = this.zoneGroups.rooftop;
    const obs = this.zoneObstacles.rooftop;
    const inter = this.zoneInteractables.rooftop;

    // Panoramic sky dome shared with dynamic Morning / Sunset / Evening textures!
    this.rooftopSkyMat = new THREE.MeshBasicMaterial({
      map: this.skyTextures ? this.skyTextures[0] : this.createSkyDomeTexture(0),
      side: THREE.BackSide,
      fog: false,
    });
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(140, 32, 20),
      this.rooftopSkyMat,
    );
    g.add(sky);

    // Elevated Sky-Deck Marble & Slate Observatory Platform
    const floorTex = createCampusFloorTextures();
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(17.2, 16.0, 1.2, 48),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        map: floorTex.map,
        emissive: 0x38bdf8,
        emissiveMap: floorTex.emissiveMap,
        emissiveIntensity: 0.35,
        roughness: 0.38,
        metalness: 0.42,
      }),
    );
    deck.position.y = -0.6;
    deck.receiveShadow = true;
    g.add(deck);

    // Glowing Observatory Compass Ring
    const compassRing = new THREE.Mesh(
      new THREE.RingGeometry(11.6, 12.1, 48),
      new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      }),
    );
    compassRing.rotation.x = -Math.PI / 2;
    compassRing.position.y = 0.03;
    g.add(compassRing);

    // Glass & Chrome Perimeter Railing Posts
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.85,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.24,
      roughness: 0.1,
      metalness: 0.2,
    });
    const railRing = new THREE.Mesh(
      new THREE.TorusGeometry(16.6, 0.08, 8, 48),
      postMat,
    );
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = 1.25;
    g.add(railRing);

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 1.3, 8),
        postMat,
      );
      post.position.set(Math.sin(a) * 16.6, 0.65, Math.cos(a) * 16.6);
      g.add(post);
      if (i % 2 === 0) {
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(3.1, 1.05, 0.06),
          glassMat,
        );
        const mid = a + Math.PI / 16;
        panel.position.set(Math.sin(mid) * 16.55, 0.6, Math.cos(mid) * 16.55);
        panel.lookAt(0, 0.6, 0);
        g.add(panel);
      }
    }

    // Center-North Celestial Telescope & Rotating Holographic Solar Orrery!
    const orreryGroup = new THREE.Group();
    orreryGroup.position.set(0, 0, -6.4);
    const basePed = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.8, 0.7, 12),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.35,
        metalness: 0.65,
      }),
    );
    basePed.position.y = 0.35;
    orreryGroup.add(basePed);

    const holoSun = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 1),
      new THREE.MeshStandardMaterial({
        color: 0xffc300,
        emissive: 0xffb703,
        emissiveIntensity: 1.9,
        roughness: 0.15,
      }),
    );
    holoSun.position.y = 3.2;
    orreryGroup.add(holoSun);
    this.animatedSpinners.push(holoSun);

    [2.1, 2.9, 3.6].forEach((rad, i) => {
      const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.055, 8, 40),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0x00f5d4 : i === 1 ? 0xc084fc : 0xffc300,
          transparent: true,
          opacity: 0.85,
        }),
      );
      orbitRing.position.y = 3.2;
      orbitRing.rotation.set(0.55 + i * 0.4, i * 0.7, 0.25);
      orreryGroup.add(orbitRing);
      this.animatedSpinners.push(orbitRing);
    });
    g.add(orreryGroup);
    obs.push({ x: 0, z: -6.4, r: 2.8 });

    // West Platform: 💻 TERMINAL SANDBOX CODE LIVE (Real JS IDE!)
    const sbGroup = new THREE.Group();
    sbGroup.position.set(-7.6, 0, -1.6);
    sbGroup.rotation.y = Math.PI * 0.35;
    const sbDesk = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.1, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.7 }),
    );
    sbDesk.position.y = 0.55;
    const sbScreen = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.15, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x10b981,
        emissiveIntensity: 1.5,
      }),
    );
    sbScreen.position.set(0, 1.65, -0.2);
    sbGroup.add(sbDesk, sbScreen);
    g.add(sbGroup);
    obs.push({ x: -7.6, z: -1.6, r: 1.5 });
    inter.push({
      id: "rooftop-sandbox",
      kind: "activity",
      activityId: "sandbox",
      label: "💻 TERMINAL SANDBOX JS LIVE",
      sublabel: "Écris du vrai code JS et lance les tests unitaires (+XP & ¥)",
      position: new THREE.Vector3(-7.6, 2.5, -1.6),
      radius: 4.1,
      accentHex: "#22c55e",
    });

    // East-North Platform: 📸 SPOT MODE PHOTO 3D
    const photoSpot = new THREE.Group();
    photoSpot.position.set(7.6, 0, -2.0);
    const tripod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.55, 1.5, 6),
      postMat,
    );
    tripod.position.y = 0.75;
    const camLens = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffc300 }),
    );
    camLens.position.y = 1.95;
    photoSpot.add(tripod, camLens);
    this.animatedSpinners.push(camLens);
    g.add(photoSpot);
    obs.push({ x: 7.6, z: -2.0, r: 1.1 });
    inter.push({
      id: "rooftop-photo",
      kind: "activity",
      activityId: "photo",
      label: "📸 MODE PHOTO 3D PANORAMA",
      sublabel: "Caméra libre, poses du héros, météo & capture PNG",
      position: new THREE.Vector3(7.6, 2.5, -2.0),
      radius: 4.0,
      accentHex: "#ffc300",
    });

    // East-South Platform: 🎵 BORNE JUKEBOX SYNTHÉ
    const jbGroup = new THREE.Group();
    jbGroup.position.set(7.2, 0, 5.2);
    const jbBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.75, 2.1, 8),
      new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        emissive: 0xc084fc,
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.7,
      }),
    );
    jbBody.position.y = 1.05;
    jbGroup.add(jbBody);
    g.add(jbGroup);
    obs.push({ x: 7.2, z: 5.2, r: 1.1 });
    inter.push({
      id: "rooftop-jukebox",
      kind: "activity",
      activityId: "jukebox",
      label: "🎵 JUKEBOX SYNTHÉ DEVONA",
      sublabel: "Change la musique (Lo-Fi, Cyber Synthwave, Académie)",
      position: new THREE.Vector3(7.2, 2.5, 5.2),
      radius: 3.8,
      accentHex: "#c084fc",
    });

    // South Elevator Arch back to Central Plaza
    this.addZoneArch(g, 0, 14.5, 0, 0x00f5d4);
    inter.push({
      id: "rooftop-exit",
      kind: "travel",
      targetZone: "plaza",
      label: "← DESCENDRE PLACE CENTRALE",
      sublabel: "Quitter le Toit-Observatoire",
      position: new THREE.Vector3(0, 3.0, 14.0),
      radius: 4.0,
      accentHex: "#00f5d4",
    });
  }

  private buildDroneMesh(style: DroneStyleId) {
    while (this.droneGroup.children.length > 0) {
      this.droneGroup.remove(this.droneGroup.children[0]);
    }
    this.droneWings = [];
    const accent =
      style === "cyber-cat"
        ? 0x00f5d4
        : style === "holo-owl"
          ? 0xffc300
          : 0xc084fc;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.25,
      metalness: 0.78,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });

    if (style === "cyber-cat") {
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 12),
        bodyMat,
      );
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 4), glowMat);
      earL.position.set(-0.14, 0.24, 0);
      earL.rotation.z = 0.25;
      const earR = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 4), glowMat);
      earR.position.set(0.14, 0.24, 0);
      earR.rotation.z = -0.25;
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.04), glowMat);
      eyeL.position.set(-0.08, 0.04, 0.22);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.04), glowMat);
      eyeR.position.set(0.08, 0.04, 0.22);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 6, 20), glowMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = -0.18;
      this.droneGroup.add(head, earL, earR, eyeL, eyeR, halo);
      this.droneWings.push(halo);
    } else if (style === "holo-owl") {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.23, 12, 12),
        bodyMat,
      );
      body.scale.set(0.95, 1.15, 0.9);
      const eyeL = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 6, 12), glowMat);
      eyeL.position.set(-0.085, 0.06, 0.2);
      const eyeR = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 6, 12), glowMat);
      eyeR.position.set(0.085, 0.06, 0.2);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.16), glowMat);
      wingL.position.set(-0.32, 0.04, -0.02);
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.16), glowMat);
      wingR.position.set(0.32, 0.04, -0.02);
      this.droneGroup.add(body, eyeL, eyeR, wingL, wingR);
      this.droneWings.push(wingL, wingR);
    } else {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), bodyMat);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.05), glowMat);
      visor.position.set(0, 0.02, 0.17);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.02, 6, 20), glowMat);
      ring.rotation.x = Math.PI / 2.4;
      const antenna = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), glowMat);
      antenna.position.y = 0.28;
      this.droneGroup.add(cube, visor, ring, antenna);
      this.droneWings.push(ring);
    }
    this.droneGroup.position.copy(this.dronePos);
  }

  private initCampusOrbs() {
    const spots: { zone: ZoneId; x: number; z: number }[] = [
      { zone: "plaza", x: -7.5, z: -6.5 },
      { zone: "plaza", x: 6.8, z: 3.4 },
      { zone: "plaza", x: -5.2, z: 12.6 },
      { zone: "plaza", x: 12.5, z: -2.0 },
      { zone: "rooftop", x: -5.5, z: 4.5 },
      { zone: "rooftop", x: 5.5, z: -5.5 },
      { zone: "rooftop", x: -2.5, z: -9.5 },
    ];
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      const mat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xffc300 : 0x00f5d4,
        emissive: i % 2 === 0 ? 0xf59e0b : 0x06b6d4,
        emissiveIntensity: 1.5,
        roughness: 0.15,
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mat);
      mesh.position.set(s.x, 1.05, s.z);
      this.orbGroup.add(mesh);
      this.campusOrbs.push({
        mesh,
        zone: s.zone,
        baseY: 1.05,
        active: true,
        respawnTimer: 0,
      });
    }
  }

  public setDroneStyle(style: DroneStyleId) {
    this.droneStyle = style;
    this.buildDroneMesh(style);
  }

  public setHeroWeapon(shape: WeaponShape, colorHex: number) {
    this.customWeaponShape = shape;
    this.customWeaponColor = colorHex;
    this.player.setWeaponSkin(shape, colorHex);
  }

  public setZone(zone: ZoneId) {
    this.velX = this.velY = this.velZ = this.dashTimer = 0;
    this.currentZone = zone;
    this.zoneGroups.plaza.visible = zone === "plaza";
    this.zoneGroups.school.visible = zone === "school";
    this.zoneGroups.hideout.visible = zone === "hideout";
    this.zoneGroups.rooftop.visible = zone === "rooftop";
    this.particles.visible = zone === "plaza" || zone === "rooftop";
    this.playerPos.copy(this.zoneSpawns[zone]);
    this.playerYaw = Math.PI;
    this.cameraYaw = 0;
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.dronePos.set(this.playerPos.x + 1.2, 1.85, this.playerPos.z + 0.6);
    this.droneGroup.position.copy(this.dronePos);
    this.campusOrbs.forEach((orb) => {
      orb.mesh.visible = orb.zone === zone && orb.active;
    });
  }

  public applyWeather(weather: WeatherId) {
    this.weather = weather;
    const cAttr = this.particles.geometry.getAttribute(
      "color",
    ) as THREE.BufferAttribute;
    const c1 = new THREE.Color(
      weather === "sakura"
        ? 0xf472b6
        : weather === "rain"
          ? 0x38bdf8
          : 0x00f5d4,
    );
    const c2 = new THREE.Color(
      weather === "sakura"
        ? 0xfbcfe8
        : weather === "rain"
          ? 0xbae6fd
          : 0xfef08a,
    );
    for (let i = 0; i < cAttr.count; i++) {
      const col = i % 3 === 0 ? c2 : c1;
      cAttr.setXYZ(i, col.r, col.g, col.b);
    }
    cAttr.needsUpdate = true;
    this.particleMat.size =
      weather === "sakura" ? 0.28 : weather === "rain" ? 0.14 : 0.16;
    this.particleMat.opacity =
      weather === "sakura" ? 0.92 : weather === "rain" ? 0.78 : 0.7;
  }

  public setHeroAura(hex: number) {
    this.customAuraHex = hex;
    this.heroLight.color.setHex(hex);
    this.player.setAuraColor(hex);
  }

  public setPhotoMode(
    active: boolean,
    pose?: "idle" | "attack" | "guard" | "jump",
  ) {
    this.photoMode = active;
    if (pose) this.photoPose = pose;
    if (active) {
      this.photoZoom = 4.4;
      this.cameraPitch = 0.22;
      this.cameraYaw = this.playerYaw;
    }
  }

  public adjustPhotoZoom(delta: number) {
    this.photoZoom = Math.max(2.6, Math.min(9.5, this.photoZoom + delta));
  }

  public getTimeAtmosphere(slot: TimeSlot): {
    bgHex: number;
    fogHex: number;
    fogDensity: number;
    exposure: number;
  } {
    if (this.weather === "rain" && slot === 0) {
      return {
        bgHex: 0x334155,
        fogHex: 0x475569,
        fogDensity: 0.011,
        exposure: 0.72,
      };
    }
    if (slot === 0) {
      return {
        bgHex: 0x5fa8e6,
        fogHex: 0x8bc2eb,
        fogDensity: 0.0082,
        exposure: 0.78,
      };
    }
    if (slot === 1) {
      return {
        bgHex: 0x9a3412,
        fogHex: 0xd97757,
        fogDensity: 0.0088,
        exposure: 0.82,
      };
    }
    return {
      bgHex: 0x0b1026,
      fogHex: 0x1e1b4b,
      fogDensity: 0.0105,
      exposure: 0.74,
    };
  }

  public applyTimeSlot(slot: TimeSlot) {
    const cfg = TIME_SLOTS[slot];
    this.sunDir.intensity =
      this.weather === "rain" ? cfg.lightIntensity * 0.82 : cfg.lightIntensity;
    if (this.skyTextures) {
      if (this.skyDomeMat) {
        this.skyDomeMat.map = this.skyTextures[slot];
        this.skyDomeMat.needsUpdate = true;
      }
      if (this.rooftopSkyMat) {
        this.rooftopSkyMat.map = this.skyTextures[slot];
        this.rooftopSkyMat.needsUpdate = true;
      }
    }
    if (slot === 0) {
      this.sunDir.position.set(18, 32, 16);
      this.sunDir.color.setHex(0xfff5e4);
      this.hemi.color.setHex(0xcbe8ff);
      this.hemi.groundColor.setHex(0x5c4738);
      this.hemi.intensity = 0.65;
      if (this.lampGlowMat) this.lampGlowMat.emissiveIntensity = 0.35;
    } else if (slot === 1) {
      this.sunDir.position.set(-24, 14, 18);
      this.sunDir.color.setHex(0xff9e54);
      this.hemi.color.setHex(0xfdba74);
      this.hemi.groundColor.setHex(0x4c2838);
      this.hemi.intensity = 0.62;
      if (this.lampGlowMat) this.lampGlowMat.emissiveIntensity = 1.35;
    } else {
      this.sunDir.position.set(-14, 24, -18);
      this.sunDir.color.setHex(0x93c5fd);
      this.hemi.color.setHex(0x5b21b6);
      this.hemi.groundColor.setHex(0x0f172a);
      this.hemi.intensity = 0.56;
      if (this.lampGlowMat) this.lampGlowMat.emissiveIntensity = 2.6;
    }
  }

  public getRadarData(): RadarData {
    const list = this.zoneInteractables[this.currentZone];
    return {
      zone: this.currentZone,
      radius: this.zoneBounds[this.currentZone],
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      points: list.map((it) => ({
        x: it.position.x,
        z: it.position.z,
        color: it.accentHex,
        kind: it.kind,
        id: it.id,
      })),
    };
  }

  public setHero(hero: HeroConfig, customModelUrl?: string) {
    this.group.remove(this.player.root);
    this.player = createCharacterRig(hero.preset, false, customModelUrl);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.group.add(this.player.root);
    const auraHex = this.customAuraHex ?? hero.accentColor;
    this.heroLight.color.setHex(auraHex);
    this.player.setAuraColor(auraHex);
    this.player.setWeaponSkin(this.customWeaponShape, this.customWeaponColor);

    // Ensure Plaza Squad Ally NPC doesn't duplicate the player's own hero!
    if (this.plazaAllyRig) {
      const idx = this.npcRigs.indexOf(this.plazaAllyRig);
      if (idx >= 0) this.npcRigs.splice(idx, 1);
      this.zoneGroups.plaza.remove(this.plazaAllyRig.root);
      const allyPreset = hero.preset === "mina" ? "soren" : "mina";
      const nextRig = createCharacterRig(allyPreset, true);
      nextRig.root.position.set(-10.2, 0, 10.2);
      nextRig.root.rotation.y = Math.PI * 0.75;
      this.zoneGroups.plaza.add(nextRig.root);
      this.plazaAllyRig = nextRig;
      this.npcRigs.push(nextRig);
    }
  }

  public triggerJump() {
    if (this.playerPos.y > 0.06 || this.velY > 0) return;
    this.velY = 10.8;
    this.onTrainingSfx?.("jump");
    this.spawnBurstRing(this.playerPos.x, this.playerPos.z, 0x38bdf8);
  }

  public triggerDash() {
    if (this.dashCooldown > 0) return;
    this.dashTimer = 0.24;
    this.dashCooldown = 0.65;
    const speedMag = Math.hypot(this.velX, this.velZ);
    if (speedMag > 0.5) {
      this.dashDirX = this.velX / speedMag;
      this.dashDirZ = this.velZ / speedMag;
    } else {
      this.dashDirX = Math.sin(this.playerYaw);
      this.dashDirZ = Math.cos(this.playerYaw);
    }
    this.onTrainingSfx?.("dash");
    this.spawnBurstRing(this.playerPos.x, this.playerPos.z, 0x00f5d4);
  }

  public recenterCamera() {
    this.cameraYaw = this.playerYaw + Math.PI;
    this.cameraPitch = 0.34;
    this.onTrainingSfx?.("dash");
  }

  public triggerPlazaStrike() {
    if (!this.trainingActive || this.attackAnimTimer > 0.08) return;
    this.attackAnimTimer = 0.32;
    this.comboStep = (this.comboStep + 1) % 3;

    // Soft console melee magnetism toward nearest target within 4.8m!
    let snapX: number | null = null;
    let snapZ: number | null = null;
    if (this.trainingMode === "dummy" && this.dummyGroup) {
      const d = Math.hypot(
        this.dummyPos.x - this.playerPos.x,
        this.dummyPos.z - this.playerPos.z,
      );
      if (d < 5.2 && d > 0.4) {
        snapX = this.dummyPos.x;
        snapZ = this.dummyPos.z;
      }
    } else if (this.trainingMode === "crystals") {
      let best = 4.8;
      for (const t of this.trainingTargets) {
        const d = Math.hypot(t.x - this.playerPos.x, t.z - this.playerPos.z);
        if (d < best && d > 0.2) {
          best = d;
          snapX = t.x;
          snapZ = t.z;
        }
      }
    }

    if (snapX !== null && snapZ !== null) {
      const dx = snapX - this.playerPos.x;
      const dz = snapZ - this.playerPos.z;
      const dist = Math.max(0.1, Math.hypot(dx, dz));
      this.playerYaw = Math.atan2(dx, dz);
      if (dist > 1.8) {
        this.velX = (dx / dist) * 9.5;
        this.velZ = (dz / dist) * 9.5;
      }
    }

    if (this.trainingMode === "crystals") {
      this.checkTrainingTargetHits(4.0);
    } else if (this.trainingMode === "dummy") {
      this.tryHitDummy(false);
    }
  }

  public startTrainingChallenge(mode: TrainingMode = "crystals") {
    if (this.currentZone !== "plaza") this.setZone("plaza");
    this.stopTrainingChallenge();
    if (!this.trainingGroup.parent) {
      this.zoneGroups.plaza.add(this.trainingGroup);
    }
    this.trainingMode = mode;
    this.trainingActive = true;
    this.trainingTime = 24.0;
    this.trainingScore = 0;
    this.trainingCombo = 0;
    this.shockwaveTimer = mode === "waves" ? 1.2 : 2.6;
    this.meteorTimer = 1.6;
    this.survivalTick = 0;
    this.dummyHitCd = 0;
    this.playerPos.set(0, 0, 10.5);
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;

    if (mode === "crystals") {
      for (let i = 0; i < 4; i++) {
        this.spawnTrainingTarget(i === 3);
      }
      this.emitTrainingState(
        "⚡ DÉTRUISEZ LES CRISTAUX ! Sautez (ESPACE) pour les verts en l'air & les ondes rouges !",
      );
    } else if (mode === "waves") {
      this.spawnShockwave(0, 0, 7.6);
      this.emitTrainingState(
        "🦘 SAUTEZ (ESPACE) par-dessus les ondes rouges & fuyez les cercles météores !",
      );
    } else {
      this.buildHoloDummy();
      this.pickNextDummyRequirement();
    }
  }

  public stopTrainingChallenge() {
    this.trainingActive = false;
    while (this.trainingGroup.children.length > 0) {
      this.trainingGroup.remove(this.trainingGroup.children[0]);
    }
    this.trainingTargets = [];
    this.shockwaves = [];
    this.meteors = [];
    this.burstRings = [];
    this.dummyGroup = null;
    this.dummyCoreMat = null;
    this.dummyRingMat = null;
  }

  private spawnTrainingTarget(forceAerial = false) {
    const roll = Math.random();
    const aerial = forceAerial || roll < 0.28;
    const isGold = !aerial && roll < 0.56;
    const color = aerial ? 0x22c55e : isGold ? 0xffc300 : 0x00f5d4;
    const ang = Math.random() * Math.PI * 2;
    const dist = 6.2 + Math.random() * 9.5;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    const y = aerial ? 2.55 : 1.35;

    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(aerial ? 0.68 : isGold ? 0.62 : 0.54, 0),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.4,
        roughness: 0.18,
      }),
    );
    crystal.position.y = y;

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.36, 5.2, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    beacon.position.y = 2.6;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.08, 24),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;

    g.add(crystal, beacon, ring);
    this.trainingGroup.add(g);
    this.trainingTargets.push({
      mesh: g,
      x,
      y,
      z,
      points: aerial ? 3 : isGold ? 2 : 1,
      color,
      aerial,
    });
  }

  private spawnShockwave(originX = 0, originZ = 0, speed = 7.6) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.0, 56),
      new THREE.MeshBasicMaterial({
        color: 0xff2a6d,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(originX, 0.14, originZ);
    this.trainingGroup.add(ring);
    this.shockwaves.push({
      mesh: ring,
      originX,
      originZ,
      radius: 2.2,
      speed,
      resolved: false,
    });
  }

  private spawnTrainingMeteor(targetX: number, targetZ: number) {
    const dist = Math.hypot(targetX, targetZ);
    const x = dist > 18 ? (targetX / dist) * 18 : targetX;
    const z = dist > 18 ? (targetZ / dist) * 18 : targetZ;
    const r = 2.7;

    const g = new THREE.Group();
    g.position.set(x, 0.1, z);

    const border = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.14, r, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      }),
    );
    border.rotation.x = -Math.PI / 2;

    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(r, 32),
      new THREE.MeshBasicMaterial({
        color: 0xff2a6d,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
      }),
    );
    fill.rotation.x = -Math.PI / 2;
    fill.scale.setScalar(0.05);

    g.add(border, fill);
    this.trainingGroup.add(g);
    this.meteors.push({
      group: g,
      fill,
      x,
      z,
      radius: r,
      age: 0,
      duration: 1.45,
    });
  }

  private buildHoloDummy() {
    const g = new THREE.Group();
    this.dummyPos.set(0, 0, 5.8);
    g.position.copy(this.dummyPos);

    this.dummyCoreMat = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      emissive: 0x00f5d4,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.5,
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.75,
    });

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.35, 0.32, 8),
      armorMat,
    );
    base.position.y = 0.16;

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.35, 1.25, 8),
      armorMat,
    );
    torso.position.y = 1.25;

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      this.dummyCoreMat,
    );
    core.position.y = 1.32;

    const head = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 1),
      this.dummyCoreMat,
    );
    head.position.y = 2.25;

    this.dummyRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f5d4,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.05, 36),
      this.dummyRingMat,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;

    g.add(base, torso, core, head, ring);
    this.trainingGroup.add(g);
    this.dummyGroup = g;
  }

  private pickNextDummyRequirement() {
    const modes: ("ground" | "jump" | "dash")[] = ["ground", "jump", "dash"];
    const next = modes[Math.floor(Math.random() * modes.length)];
    this.dummyReq = next;
    this.dummyReqTimer = 3.2;

    // Teleport dummy around the arena so the player actively repositions!
    const ang = Math.random() * Math.PI * 2;
    const dist = 6.2 + Math.random() * 5.2;
    this.dummyPos.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
    if (this.dummyGroup) this.dummyGroup.position.copy(this.dummyPos);

    const col = next === "ground" ? 0x00f5d4 : next === "jump" ? 0xffc300 : 0xd946ef;
    this.dummyCoreMat?.color.setHex(col);
    this.dummyCoreMat?.emissive.setHex(col);
    this.dummyRingMat?.color.setHex(col);

    if (next === "ground") {
      this.emitTrainingState(
        "🩵 AURA CYAN : Approche & FRAPPE AU SOL (Clic / J / E) -> +2 PTS !",
      );
    } else if (next === "jump") {
      this.emitTrainingState(
        "💛 AURA OR : SAUTE (ESPACE) + FRAPPE EN L'AIR près du Mannequin -> +3 PTS !",
      );
    } else {
      this.emitTrainingState(
        "💜 AURA MAGENTA : DASH (SHIFT) à travers le Mannequin -> +3 PTS !",
      );
    }
  }

  private tryHitDummy(fromDashContact: boolean) {
    if (!this.dummyGroup || this.dummyHitCd > 0) return;
    const d = Math.hypot(
      this.playerPos.x - this.dummyPos.x,
      this.playerPos.z - this.dummyPos.z,
    );
    if (d > 3.9) return;

    const airborne = this.playerPos.y > 0.55;
    const dashing = this.dashTimer > 0 || fromDashContact;
    let matched = false;
    let pts = 0;

    if (this.dummyReq === "ground" && !airborne && !fromDashContact) {
      matched = true;
      pts = 2;
    } else if (this.dummyReq === "jump" && airborne) {
      matched = true;
      pts = 3;
    } else if (this.dummyReq === "dash" && dashing) {
      matched = true;
      pts = 3;
    }

    if (matched) {
      this.dummyHitCd = 0.45;
      this.trainingCombo++;
      this.trainingScore += pts;
      this.attackAnimTimer = 0.32;
      this.comboStep++;
      this.spawnBurstRing(
        this.dummyPos.x,
        this.dummyPos.z,
        this.dummyReq === "ground"
          ? 0x00f5d4
          : this.dummyReq === "jump"
            ? 0xffc300
            : 0xd946ef,
      );
      this.onTrainingSfx?.("hit");
      const msg =
        this.dummyReq === "jump"
          ? `🦘 FRAPPE AÉRIENNE PARFAITE ! +3 PTS (COMBO x${this.trainingCombo})`
          : this.dummyReq === "dash"
            ? `💨 PERCÉE DASH PARFAITE ! +3 PTS (COMBO x${this.trainingCombo})`
            : `⚔️ COMBO AU SOL ! +2 PTS (COMBO x${this.trainingCombo})`;
      this.pickNextDummyRequirement();
      this.emitTrainingState(msg);
    } else if (!fromDashContact) {
      this.dummyHitCd = 0.35;
      this.onTrainingSfx?.("hurt");
      const hint =
        this.dummyReq === "jump"
          ? "Saute (ESPACE) avant de frapper !"
          : this.dummyReq === "dash"
            ? "Utilise DASH (SHIFT) à travers le mannequin !"
            : "Frappe au sol !";
      this.emitTrainingState(`❌ Mauvaise posture ! ${hint}`);
    }
  }

  private spawnBurstRing(x: number, z: number, color: number) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.65, 24),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.14, z);
    if (this.trainingGroup.parent) {
      this.trainingGroup.add(ring);
    } else {
      this.zoneGroups.plaza.add(this.trainingGroup);
      this.trainingGroup.add(ring);
    }
    this.burstRings.push({ mesh: ring, age: 0 });
  }

  private checkTrainingTargetHits(hitRadius: number) {
    for (let i = this.trainingTargets.length - 1; i >= 0; i--) {
      const t = this.trainingTargets[i];
      const d = Math.hypot(this.playerPos.x - t.x, this.playerPos.z - t.z);
      const heightOk = !t.aerial || this.playerPos.y > 0.72;
      if (d < hitRadius && heightOk) {
        this.trainingGroup.remove(t.mesh);
        this.trainingTargets.splice(i, 1);
        this.trainingCombo++;
        this.trainingScore += t.points;
        this.attackAnimTimer = 0.3;
        this.comboStep++;
        this.spawnBurstRing(t.x, t.z, t.color);
        this.onTrainingSfx?.("hit");
        this.spawnTrainingTarget();
        this.emitTrainingState(
          t.aerial
            ? `🦘 CRISTAL AÉRIEN +3 ! (COMBO x${this.trainingCombo})`
            : t.points > 1
              ? `✨ CRISTAL OR +2 ! (COMBO x${this.trainingCombo})`
              : `⚡ CIBLE DÉTRUITE ! (COMBO x${this.trainingCombo})`,
        );
      }
    }
  }

  private computeTrainingResult(eventText?: string): TrainingState {
    const s = this.trainingScore;
    let rank: "S" | "A" | "B" | "C" = "C";
    let atkReward = 4;
    let hpReward = 8;
    if (s >= 18) {
      rank = "S";
      atkReward = 15;
      hpReward = 25;
    } else if (s >= 12) {
      rank = "A";
      atkReward = 10;
      hpReward = 18;
    } else if (s >= 6) {
      rank = "B";
      atkReward = 6;
      hpReward = 12;
    }
    return {
      active: this.trainingActive,
      mode: this.trainingMode,
      modeLabel: TRAINING_MODE_LABELS[this.trainingMode],
      timeLeft: Math.max(0, this.trainingTime),
      score: s,
      combo: this.trainingCombo,
      rank,
      atkReward,
      hpReward,
      eventText,
    };
  }

  private emitTrainingState(eventText?: string) {
    this.onTrainingUpdate?.(this.computeTrainingResult(eventText));
  }

  private updateTraining(dt: number, time: number) {
    if (!this.trainingActive) return;

    this.trainingTime -= dt;
    if (this.dummyHitCd > 0) this.dummyHitCd = Math.max(0, this.dummyHitCd - dt);

    // Drill-specific logic
    if (this.trainingMode === "crystals") {
      this.trainingTargets.forEach((t, idx) => {
        t.mesh.children[0].rotation.y = time * 2.8 + idx;
        t.mesh.children[0].position.y = t.y + Math.sin(time * 4 + idx) * 0.16;
      });
      this.checkTrainingTargetHits(this.dashTimer > 0 ? 2.85 : 2.15);

      this.shockwaveTimer -= dt;
      if (this.shockwaveTimer <= 0) {
        this.spawnShockwave(0, 0, 7.6);
        this.shockwaveTimer = 3.6;
      }
    } else if (this.trainingMode === "waves") {
      // Escalating shockwaves + double waves + ground meteors!
      this.survivalTick += dt;
      if (this.survivalTick >= 2.8) {
        this.survivalTick = 0;
        this.trainingScore += 1;
      }
      this.shockwaveTimer -= dt;
      if (this.shockwaveTimer <= 0) {
        this.spawnShockwave(0, 0, 8.4);
        if (this.trainingTime < 14) {
          // Follow-up twin wave!
          setTimeout(() => {
            if (this.trainingActive && this.trainingMode === "waves") {
              this.spawnShockwave(0, 0, 8.4);
            }
          }, 680);
        }
        this.shockwaveTimer = this.trainingTime < 10 ? 2.1 : 2.6;
      }
      this.meteorTimer -= dt;
      if (this.meteorTimer <= 0) {
        this.spawnTrainingMeteor(this.playerPos.x, this.playerPos.z);
        this.meteorTimer = 2.0;
      }
    } else if (this.trainingMode === "dummy") {
      if (this.dummyGroup) {
        this.dummyGroup.children[2].rotation.y = time * 3.0;
        this.dummyGroup.children[3].position.y = 2.25 + Math.sin(time * 4.5) * 0.08;
      }
      // Allow dashing straight into magenta dummy OR jumping into gold dummy
      if (this.dashTimer > 0 && this.dummyReq === "dash") {
        this.tryHitDummy(true);
      } else if (this.playerPos.y > 0.6 && this.dummyReq === "jump") {
        const d = Math.hypot(
          this.playerPos.x - this.dummyPos.x,
          this.playerPos.z - this.dummyPos.z,
        );
        if (d < 2.2) this.tryHitDummy(false);
      }

      this.dummyReqTimer -= dt;
      if (this.dummyReqTimer <= 0) {
        this.pickNextDummyRequirement();
      }
      this.shockwaveTimer -= dt;
      if (this.shockwaveTimer <= 0) {
        this.spawnShockwave(this.dummyPos.x, this.dummyPos.z, 7.2);
        this.shockwaveTimer = 4.0;
      }
    }

    // Update all active shockwaves (can JUMP cleanly over them OR dash through!)
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += dt * sw.speed;
      sw.mesh.scale.set(sw.radius, sw.radius, 1);

      const playerDist = Math.hypot(
        this.playerPos.x - sw.originX,
        this.playerPos.z - sw.originZ,
      );
      if (!sw.resolved && Math.abs(playerDist - sw.radius) < 0.72) {
        sw.resolved = true;
        if (this.playerPos.y > 0.62) {
          this.trainingCombo++;
          this.trainingScore += 2;
          this.onTrainingSfx?.("jump");
          this.emitTrainingState(
            `🦘 SAUT PARFAIT PAR-DESSUS L'ONDE ! +2 PTS (COMBO x${this.trainingCombo})`,
          );
        } else if (this.dashTimer > 0) {
          this.trainingCombo++;
          this.trainingScore += 1;
          this.onTrainingSfx?.("dash");
          this.emitTrainingState("💨 ESQUIVE DASH DE L'ONDE ! +1 PT");
        } else {
          this.trainingCombo = 0;
          this.trainingTime = Math.max(0.1, this.trainingTime - 1.2);
          this.onTrainingSfx?.("hurt");
          this.emitTrainingState(
            "💥 TOUCHÉ PAR L'ONDE ! (-1.2s · Saute avec ESPACE !)",
          );
        }
      }

      if (sw.radius > 22.5) {
        this.trainingGroup.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
      }
    }

    // Update active ground meteors (for Waves & Meteors drill)
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.age += dt;
      const t = m.age / m.duration;
      m.fill.scale.setScalar(Math.min(1, t));
      if (t >= 1) {
        const d = Math.hypot(this.playerPos.x - m.x, this.playerPos.z - m.z);
        this.spawnBurstRing(m.x, m.z, 0xff2a6d);
        if (d < m.radius && this.dashTimer <= 0) {
          this.trainingCombo = 0;
          this.trainingTime = Math.max(0.1, this.trainingTime - 1.3);
          this.onTrainingSfx?.("hurt");
          this.emitTrainingState("☄️ TOUCHÉ PAR UN MÉTÉORE ! (-1.3s)");
        } else {
          this.trainingScore += 1;
          this.emitTrainingState("✨ MÉTÉORE ESQUIVÉ ! +1 PT");
        }
        this.trainingGroup.remove(m.group);
        this.meteors.splice(i, 1);
      }
    }

    if (this.trainingTime <= 0) {
      this.trainingActive = false;
      const finalState = this.computeTrainingResult("🏆 ENTRAÎNEMENT TERMINÉ !");
      this.stopTrainingChallenge();
      this.onTrainingSfx?.("finish");
      this.onTrainingComplete?.(finalState);
    } else {
      this.emitTrainingState();
    }
  }

  public update(
    dt: number,
    time: number,
    input: {
      moveX: number;
      moveZ: number;
      sprint: boolean;
      camTurn: number;
    },
    camera: THREE.PerspectiveCamera,
    isTitleMode: boolean,
  ): ZoneInteractable | null {
    this.animatedSpinners.forEach((s, idx) => {
      s.rotation.y = time * 1.1 + idx;
    });

    this.portalRings.forEach((r, idx) => {
      r.rotation.z = time * (idx % 2 === 0 ? 1.2 : -1.6);
      r.rotation.x = Math.sin(time * 0.9 + idx) * 0.22;
    });

    this.npcRigs.forEach((n, i) => {
      n.updateAnim(dt, time + i * 1.5, 0);
    });

    const pAttr = this.particles.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    for (let i = 0; i < pAttr.count; i++) {
      let x = pAttr.getX(i);
      let y = pAttr.getY(i);
      let z = pAttr.getZ(i);
      if (this.weather === "rain") {
        y -= dt * 11.5;
        if (y < 0.2) y = 13.5;
      } else if (this.weather === "sakura") {
        y -= dt * 1.35;
        x += Math.sin(time * 1.6 + i) * dt * 0.9 + dt * 0.55;
        z += Math.cos(time * 1.2 + i) * dt * 0.45;
        if (y < 0.2) y = 12.8;
        if (x > 22) x = -22;
      } else {
        y += dt * 0.35;
        if (y > 11.5) y = 0.4;
      }
      pAttr.setXYZ(i, x, y, z);
    }
    pAttr.needsUpdate = true;

    // Always animate ground burst rings (jump, dash, target smash)
    for (let i = this.burstRings.length - 1; i >= 0; i--) {
      const b = this.burstRings[i];
      b.age += dt;
      const t = b.age / 0.42;
      if (t >= 1) {
        this.trainingGroup.remove(b.mesh);
        this.burstRings.splice(i, 1);
      } else {
        const s = 1 + t * 4.2;
        b.mesh.scale.set(s, s, 1);
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
      }
    }

    // 3D Companion Drone Pet + Auto-Collect Glowing XP/Credit Orbs!
    let nearestOrb: (typeof this.campusOrbs)[number] | null = null;
    let nearestOrbDist = 5.4;
    for (const orb of this.campusOrbs) {
      if (!orb.active) {
        orb.respawnTimer -= dt;
        if (orb.respawnTimer <= 0) {
          orb.active = true;
          orb.mesh.visible = orb.zone === this.currentZone;
        }
        continue;
      }
      const inZone = orb.zone === this.currentZone && !isTitleMode && !this.trainingActive;
      orb.mesh.visible = inZone;
      if (!inZone) continue;
      orb.mesh.rotation.y = time * 2.2;
      orb.mesh.position.y = orb.baseY + Math.sin(time * 3.1 + orb.mesh.position.x) * 0.18;
      const distToHero = Math.hypot(
        orb.mesh.position.x - this.playerPos.x,
        orb.mesh.position.z - this.playerPos.z,
      );
      if (distToHero < nearestOrbDist) {
        nearestOrbDist = distToHero;
        nearestOrb = orb;
      }
    }

    const shoulderX = this.playerPos.x + Math.cos(this.playerYaw) * 1.05;
    const shoulderZ = this.playerPos.z - Math.sin(this.playerYaw) * 1.05;
    const targetDroneX = nearestOrb ? nearestOrb.mesh.position.x : shoulderX;
    const targetDroneY = nearestOrb
      ? nearestOrb.mesh.position.y + 0.15
      : this.playerPos.y + 1.82 + Math.sin(time * 3.4) * 0.16;
    const targetDroneZ = nearestOrb ? nearestOrb.mesh.position.z : shoulderZ;
    const droneFollowSpeed = nearestOrb ? 9.5 : 5.2;
    this.dronePos.x += (targetDroneX - this.dronePos.x) * Math.min(1, dt * droneFollowSpeed);
    this.dronePos.y += (targetDroneY - this.dronePos.y) * Math.min(1, dt * droneFollowSpeed);
    this.dronePos.z += (targetDroneZ - this.dronePos.z) * Math.min(1, dt * droneFollowSpeed);
    this.droneGroup.position.copy(this.dronePos);
    this.droneGroup.rotation.y = nearestOrb
      ? Math.atan2(targetDroneX - this.dronePos.x, targetDroneZ - this.dronePos.z)
      : this.playerYaw;
    this.droneWings.forEach((w, idx) => {
      if (this.droneStyle === "holo-owl") {
        w.rotation.z = (idx === 0 ? 1 : -1) * Math.sin(time * 11) * 0.42;
      } else {
        w.rotation.z = time * 2.5;
      }
    });
    if (
      nearestOrb &&
      Math.hypot(
        this.dronePos.x - nearestOrb.mesh.position.x,
        this.dronePos.z - nearestOrb.mesh.position.z,
      ) < 0.75
    ) {
      nearestOrb.active = false;
      nearestOrb.mesh.visible = false;
      nearestOrb.respawnTimer = 18;
      this.spawnBurstRing(nearestOrb.mesh.position.x, nearestOrb.mesh.position.z, 0xffc300);
      this.onTrainingSfx?.("hit");
      this.onOrbCollected?.(18, 25);
    }

    const portraitBoost = Math.max(0, 1 - camera.aspect);

    // 3D Photo Mode: freeze movement, strike selected hero pose, free camera orbit & zoom!
    if (this.photoMode && !isTitleMode) {
      if (Math.abs(input.camTurn) > 0.05) {
        this.cameraYaw -= input.camTurn * dt * 2.1;
      }
      if (Math.abs(input.moveX) > 0.05) {
        this.cameraYaw -= input.moveX * dt * 2.0;
      }
      if (Math.abs(input.moveZ) > 0.05) {
        this.adjustPhotoZoom(input.moveZ * dt * 3.8);
      }
      const poseAttack =
        this.photoPose === "attack" ? 0.45 + Math.sin(time * 2.2) * 0.1 : 0;
      const poseGuard = this.photoPose === "guard";
      const poseAir = this.photoPose === "jump";
      this.player.root.position.set(
        this.playerPos.x,
        poseAir ? 0.65 + Math.sin(time * 3) * 0.12 : 0,
        this.playerPos.z,
      );
      this.player.root.rotation.y = this.playerYaw;
      this.player.auraRing.position.y =
        0.03 - this.player.root.position.y;
      this.player.updateAnim(
        dt,
        time,
        0,
        poseAttack,
        poseGuard,
        false,
        2,
        poseAir,
      );
      const pCam = new THREE.Vector3(
        this.playerPos.x +
          Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * this.photoZoom,
        1.5 + Math.sin(this.cameraPitch) * this.photoZoom,
        this.playerPos.z +
          Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * this.photoZoom,
      );
      camera.position.lerp(pCam, Math.min(1, dt * 10));
      this.camLookSmooth.lerp(
        new THREE.Vector3(this.playerPos.x, 1.35, this.playerPos.z),
        Math.min(1, dt * 12),
      );
      camera.lookAt(this.camLookSmooth);
      return null;
    }

    if (isTitleMode) {
      this.player.root.position.set(0, 0, 8.5);
      this.player.root.rotation.y =
        camera.aspect < 0.95
          ? Math.sin(time * 0.5) * 0.22
          : -0.22 + Math.sin(time * 0.5) * 0.22;
      this.player.auraRing.position.y = 0.03;
      this.player.updateAnim(dt, time, 0);

      const titleFov = 52 + portraitBoost * 10;
      if (Math.abs(camera.fov - titleFov) > 0.05) {
        camera.fov = titleFov;
        camera.updateProjectionMatrix();
      }

      if (camera.aspect < 0.95) {
        // Portrait Phone: frame 3D VRoid Hero centered in the open showcase window above the bottom dock!
        camera.position.set(
          Math.sin(time * 0.35) * 0.16,
          1.38 + Math.cos(time * 0.4) * 0.03,
          11.75,
        );
        camera.lookAt(0, 0.9, 8.5);
        this.heroLight.position.set(0.3, 2.2, 10.6);
      } else {
        camera.position.set(
          -1.2 + Math.sin(time * 0.35) * 0.2,
          1.48 + Math.cos(time * 0.4) * 0.04,
          11.15,
        );
        camera.lookAt(-0.72, 1.15, 8.5);
        this.heroLight.position.set(-0.6, 2.2, 10.6);
      }
      this.heroLight.color.setHex(0xfff1e0);
      this.heroLight.intensity = 1.6;
      return null;
    }
    this.heroLight.intensity = 1.5;

    this.cameraYaw -= input.camTurn * dt * 2.2;
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    const dashTime = this.dashTimer;
    this.dashTimer = Math.max(0, dashTime - dt);
    if (this.attackAnimTimer > 0) {
      this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    }

    // Real 3D Jump & Gravity Physics
    if (this.playerPos.y > 0 || this.velY > 0) {
      this.playerPos.y += (this.velY - 13.25 * dt) * dt;
      this.velY -= 26.5 * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.velY = 0;
      }
    }

    // Smooth console-style acceleration & braking (ZERO jerky stop-start!)
    const mag = Math.hypot(input.moveX, input.moveZ);
    let desiredVx = 0;
    let desiredVz = 0;

    if (dashTime > 0) {
      // Integrate the easing curve over the frame, including the final partial step.
      const distance = (t: number) => t * (10 + 9 * t / 0.24);
      const burst = (distance(dashTime) - distance(this.dashTimer)) / Math.max(dt, 1e-6);
      desiredVx = this.dashDirX * burst;
      desiredVz = this.dashDirZ * burst;
    } else if (mag > 0.05) {
      const nx = input.moveX / Math.max(1, mag);
      const nz = input.moveZ / Math.max(1, mag);
      const maxSpeed = input.sprint || this.trainingActive ? 11.2 : 6.8;
      const targetSpd = maxSpeed;
      const sin = Math.sin(this.cameraYaw);
      const cos = Math.cos(this.cameraYaw);
      desiredVx = (nx * cos + nz * sin) * targetSpd;
      desiredVz = (-nx * sin + nz * cos) * targetSpd;

      // Soft console follow-camera when turning horizontally on mobile joystick!
      if (Math.abs(input.camTurn) < 0.01 && Math.abs(nx) > 0.25) {
        this.cameraYaw -= nx * dt * 0.45;
      }
    }

    const accel = this.dashTimer > 0 ? 28 : mag > 0.05 ? 11 : 13;
    const blend = -Math.expm1(-dt * accel);
    this.velX += (desiredVx - this.velX) * blend;
    this.velZ += (desiredVz - this.velZ) * blend;

    const currentSpeed = Math.hypot(this.velX, this.velZ);
    if (currentSpeed > 0.05) {
      const tryMove = (tx: number, tz: number) => {
        const bound = this.zoneBounds[this.currentZone];
        const inside =
          this.currentZone === "school"
            ? Math.abs(tx) < bound && Math.abs(tz) < 9.6
            : Math.hypot(tx, tz) < bound;
        if (!inside) return false;
        for (const p of this.zoneObstacles[this.currentZone]) {
          if (Math.hypot(tx - p.x, tz - p.z) < p.r) return false;
        }
        return true;
      };

      const nextX = this.playerPos.x + this.velX * dt;
      const nextZ = this.playerPos.z + this.velZ * dt;
      if (tryMove(nextX, nextZ)) {
        this.playerPos.x = nextX;
        this.playerPos.z = nextZ;
      } else if (tryMove(nextX, this.playerPos.z)) {
        // Smooth wall sliding instead of getting stuck!
        this.playerPos.x = nextX;
      } else if (tryMove(this.playerPos.x, nextZ)) {
        this.playerPos.z = nextZ;
      }

      const targetYaw = Math.atan2(this.velX, this.velZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * -Math.expm1(-dt * 15);
    }

    const airborne = this.playerPos.y > 0.08;
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    // Keep ground shadow/aura ring pinned on the floor so jump height reads clearly!
    this.player.auraRing.position.y = 0.03 - this.playerPos.y;
    const attackPhase =
      this.attackAnimTimer > 0 ? 1 - this.attackAnimTimer / 0.32 : 0;
    this.player.updateAnim(
      dt,
      time,
      currentSpeed,
      attackPhase,
      false,
      this.dashTimer > 0,
      this.comboStep,
      airborne,
    );
    this.heroLight.position.set(
      this.playerPos.x,
      this.playerPos.y + 2.2,
      this.playerPos.z,
    );

    // Subtle dynamic FOV boost + portrait-adaptive wide framing for vertical phones!
    const baseFov =
      (52 + Math.min(6, Math.max(0, currentSpeed - 6) * 0.55)) +
      portraitBoost * 14;
    if (Math.abs(camera.fov - baseFov) > 0.05) {
      camera.fov += (baseFov - camera.fov) * -Math.expm1(-dt * 7);
      camera.updateProjectionMatrix();
    }

    const camDist =
      (this.currentZone === "plaza" ? 7.4 : 5.6) + portraitBoost * 2.1;
    const desiredCamPos = new THREE.Vector3(
      this.playerPos.x +
        Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist,
      this.playerPos.y * 0.26 + 2.0 + Math.sin(this.cameraPitch) * camDist,
      this.playerPos.z +
        Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist,
    );
    if (this.currentZone === "school") {
      desiredCamPos.x = Math.max(-10.8, Math.min(10.8, desiredCamPos.x));
      desiredCamPos.z = Math.max(-9.4, Math.min(9.8, desiredCamPos.z));
      desiredCamPos.y = Math.min(7.5, desiredCamPos.y);
    }
    camera.position.lerp(desiredCamPos, -Math.expm1(-dt * 10));
    this.camLookSmooth.lerp(
      new THREE.Vector3(this.playerPos.x, this.playerPos.y * 0.42 + 1.45, this.playerPos.z),
      -Math.expm1(-dt * 12),
    );
    camera.lookAt(this.camLookSmooth);

    if (this.trainingActive) {
      this.updateTraining(dt, time);
      return null;
    }

    let closest: ZoneInteractable | null = null;
    let bestDist = Infinity;
    for (const item of this.zoneInteractables[this.currentZone]) {
      const d = Math.hypot(
        this.playerPos.x - item.position.x,
        this.playerPos.z - item.position.z,
      );
      if (d < item.radius && d < bestDist) {
        bestDist = d;
        closest = item;
      }
    }
    return closest;
  }
}

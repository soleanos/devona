import { parryTime } from "../game/tide";
import * as THREE from "three";
import { BossChapter, HEROES, HeroConfig, SIMPLE_MOVES } from "../game/data";
import { CombatPassives, ConsumableId, WeaponShape } from "../game/systems";
import { CharacterRig, createCharacterRig } from "../world/character";
import { SoundEngine } from "../audio/sound";
import {
  createHydraArmorTexture,
  createRiftFloorTextures,
} from "../world/textures";

export type StyleRank = "D" | "C" | "B" | "A" | "S" | "SSS";

export interface CombatSnapshot {
  hp: number;
  maxHp: number;
  bossHp: number;
  bossMaxHp: number;
  atb: number;
  atbCost: number;
  rupture: number;
  stagger: number;
  bossForm: number;
  bossCharge: number;
  guarding: boolean;
  staggered: boolean;
  allOutAvailable: boolean;
  assistCharge: number;
  nextAllyName: string;
  overdriveActive: boolean;
  combo: number;
  styleRank: StyleRank;
  peakStyleRank: StyleRank;
  perfectDodges: number;
  allOutCount: number;
  statusText: string;
  outcome: "fighting" | "victory" | "defeat";
}

export interface FloatingPop {
  text: string;
  subtext?: string;
  color: string;
  big?: boolean;
  x: number;
  y: number;
}

interface ActiveVfx {
  mesh: THREE.Object3D;
  vel?: THREE.Vector3;
  age: number;
  maxAge: number;
  kind: "slash" | "bolt" | "ring" | "beam";
}

interface GroundHazard {
  kind: "circle" | "ring" | "laser";
  mesh: THREE.Group;
  fillMesh: THREE.Mesh;
  x: number;
  z: number;
  radius: number;
  age: number;
  duration: number;
  resolved: boolean;
  angle?: number;
  hitCd?: number;
}

export class CombatArena {
  public readonly group = new THREE.Group();
  private hero: CharacterRig;
  private heroConfig: HeroConfig;
  private chapter: BossChapter;
  private sound: SoundEngine;
  private bonusAtk: number;
  private passives: CombatPassives;
  private squadAllies: HeroConfig[];
  private allyCursor = 0;

  // Live 3D AI Companion fighting alongside the hero!
  private companionRig: CharacterRig;
  private companionConfig: HeroConfig;
  private companionPos = new THREE.Vector3(-4.2, 0, 5.8);
  private companionYaw = Math.PI;
  private companionOrbitAngle = -0.7;
  private companionAttackCd = 2.6;
  private companionAttackAnim = 0;

  // Boss 3D rig
  private bossRoot = new THREE.Group();
  private bossCore: THREE.Mesh;
  private bossCoreMat: THREE.MeshStandardMaterial;
  private bossAuraMat: THREE.MeshBasicMaterial;
  private bossAuraRing: THREE.Mesh;
  private bossHeads: THREE.Group[] = [];
  private bossShields: THREE.Mesh[] = [];
  private dragonWings: THREE.Mesh[] = [];
  private bossLight: THREE.PointLight;
  private arenaRings: THREE.Mesh[] = [];
  private shards: THREE.Mesh[] = [];

  // Combat stats
  private hp = 120;
  private maxHp = 120;
  private bossHp = 240;
  private bossMaxHp = 240;
  private atb = 65;
  private rupture = 35;
  private stagger = 0; // 0..100 -> Break/Choc!
  private bossForm = 0;
  private bossCharge = 0;
  private guarding = false;
  private guardTimer = 0;
  private counterWindow = 0;
  private counterPending = false;
  private staggerTimer = 0;
  private allOutUsedThisStagger = false;
  private allOutCount = 0;
  private assistCharge = 100;
  private overdriveTimer = 0;
  private endureUsed = false;
  private combo = 0;
  private comboDecayTimer = 0;
  private stylePoints = 0;
  private peakStylePoints = 0;
  private perfectDodges = 0;
  private outcome: "fighting" | "victory" | "defeat" = "fighting";
  private statusText = "";

  // Real-Time Action Movement, 3D Jump, Dash & Melee Combo state
  private heroPos = new THREE.Vector3(0, 0, 7.2);
  private heroYaw = Math.PI;
  private velX = 0;
  private velY = 0;
  private velZ = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private invulnTimer = 0;
  private lightAttackCd = 0;
  private comboStep = 0;
  private slowMoTimer = 0;

  private bossBasePos = new THREE.Vector3(0, 1.4, -3.4);
  private attackAnimTimer = 0;
  private attackAnimDur = 0.36;
  private bossAttackAnim = 0;
  private bossHitFlash = 0;
  private camMode: "action" | "skill" | "rupture" = "action";
  private camTimer = 0;
  private shakeIntensity = 0;
  private camLookSmooth = new THREE.Vector3(0, 1.8, 0);

  private vfxList: ActiveVfx[] = [];
  private hazards: GroundHazard[] = [];
  private hazardCooldown = 2.4;
  private burnTimer = 0;
  private burnTickAccum = 0;
  private phase2Triggered = false;
  private singularityClones: THREE.Object3D[] = [];

  public onFloatingPop?: (pop: FloatingPop) => void;
  public onCutIn?: (label: string, colorHex: string, portraitUrl?: string) => void;

  constructor(
    heroConfig: HeroConfig,
    chapter: BossChapter,
    sound: SoundEngine,
    bonusAtk = 0,
    bonusMaxHp = 0,
    initialRupture = 35,
    customModelUrl?: string,
    passives?: CombatPassives,
    carryHp?: number,
    auraHex?: number,
    weaponSkin?: { shape: WeaponShape; colorHex: number },
  ) {
    this.heroConfig = heroConfig;
    this.chapter = chapter;
    this.sound = sound;
    this.passives = passives ?? {
      atbCost: 100,
      atbRateMult: 1,
      staggerBonusMult: 1,
      assistCooldownMult: 1,
      assistDamageMult: 1,
      assistHeal: 0,
      allOutDamageMult: 1,
      endureOnce: false,
      weakHealBonus: 0,
      lifestealOnFinisher: 0,
      chipBonusAtk: 0,
      chipBonusHp: 0,
      chipDamageReduce: 0,
      critChance: 0,
      ultDamageMult: 1,
      dodgeWindowMult: 1,
      styleRegenPerSec: 0,
      ultGainMult: 1,
      companionPowerMult: 1,
      creditMult: 1,
      burnDps: 0,
      weaponLifesteal: 0,
    };
    this.squadAllies = HEROES.filter((h) => h.id !== heroConfig.id);
    this.companionConfig = this.squadAllies[0] ?? heroConfig;
    this.bonusAtk = bonusAtk + this.passives.chipBonusAtk;
    this.maxHp =
      heroConfig.hp +
      bonusMaxHp +
      this.passives.chipBonusHp +
      chapter.id * 25;
    this.hp =
      carryHp !== undefined
        ? Math.min(this.maxHp, Math.max(Math.round(this.maxHp * 0.35), carryHp))
        : this.maxHp;
    this.bossMaxHp = chapter.bossMaxHp + 80;
    this.bossHp = this.bossMaxHp;
    this.rupture = Math.min(100, initialRupture);
    this.bossForm = 0;
    this.statusText = `⚔️ Frappe pour charger · Esquive le rouge !`;

    // Dramatic Rift Lighting
    const hemi = new THREE.HemisphereLight(0xa5b4fc, 0x2e1065, 1.15);
    this.group.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xeef6ff, 1.7);
    keyLight.position.set(10, 18, 12);
    keyLight.castShadow = true;
    this.group.add(keyLight);

    const crimsonRim = new THREE.DirectionalLight(0xff2a6d, 1.5);
    crimsonRim.position.set(-14, 10, -14);
    this.group.add(crimsonRim);

    const cyanRim = new THREE.DirectionalLight(0x00f5d4, 1.1);
    cyanRim.position.set(14, 6, 8);
    this.group.add(cyanRim);

    // Panoramic Rift Dome using b3.webp
    const texLoader = new THREE.TextureLoader();
    const riftTex = texLoader.load("assets/art/b3.webp");
    riftTex.colorSpace = THREE.SRGBColorSpace;
    const riftDome = new THREE.Mesh(
      new THREE.CylinderGeometry(64, 64, 44, 40, 1, true),
      new THREE.MeshBasicMaterial({
        map: riftTex,
        side: THREE.BackSide,
        fog: false,
        color: 0xc4b5fd,
      }),
    );
    riftDome.position.y = 12;
    riftDome.rotation.y = Math.PI * 0.5;
    this.group.add(riftDome);

    // Wide 14m Obsidian Neon-Circuit Arena Platform for free dodging!
    const floorTex = createRiftFloorTextures();
    const plat = new THREE.Mesh(
      new THREE.CylinderGeometry(14.2, 12.6, 1.2, 40),
      new THREE.MeshStandardMaterial({
        map: floorTex.map,
        bumpMap: floorTex.bumpMap,
        bumpScale: 0.06,
        emissive: 0xffffff,
        emissiveMap: floorTex.emissiveMap,
        emissiveIntensity: 1.25,
        roughness: 0.18,
        metalness: 0.7,
      }),
    );
    plat.position.y = -0.6;
    plat.receiveShadow = true;
    this.group.add(plat);

    // 3D Crimson Torii Gates framing the arena
    this.buildToriiGate(0, -15.5, 1.3, 0);
    this.buildToriiGate(-15.2, -6.5, 0.98, 0.72);
    this.buildToriiGate(15.2, -6.5, 0.98, -0.72);

    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(17.5 + i * 4.5, 0.12, 8, 48),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xff2a6d : 0x00f5d4,
          transparent: true,
          opacity: 0.45 - i * 0.08,
        }),
      );
      ring.rotation.x = Math.PI / 2 + (i - 1) * 0.18;
      ring.position.y = -2 + i * 4.5;
      this.group.add(ring);
      this.arenaRings.push(ring);
    }

    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: 0x701a75,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.8,
    });
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const dist = 18 + (i % 3) * 3;
      const shard = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 4.0 + (i % 3) * 1.4, 5),
        shardMat,
      );
      shard.position.set(
        Math.cos(ang) * dist,
        1.5 + Math.sin(i * 2) * 3.5,
        Math.sin(ang) * dist,
      );
      shard.rotation.set(0.2 * (i % 2 ? 1 : -1), ang, 0.15);
      this.group.add(shard);
      this.shards.push(shard);
    }

    // Hero VRM/GLB Rig + Custom 3D Aura & Armory Weapon
    this.hero = createCharacterRig(heroConfig.preset, false, customModelUrl);
    this.hero.root.position.copy(this.heroPos);
    this.hero.root.rotation.y = this.heroYaw;
    if (auraHex !== undefined) this.hero.setAuraColor(auraHex);
    if (weaponSkin) {
      this.hero.setWeaponSkin(weaponSkin.shape, weaponSkin.colorHex);
    }
    this.group.add(this.hero.root);

    // Live 3D AI Companion fighting alongside the hero in the Rift!
    this.companionRig = createCharacterRig(this.companionConfig.preset, false);
    this.companionRig.root.position.copy(this.companionPos);
    this.companionRig.root.rotation.y = this.companionYaw;
    this.companionRig.setAuraColor(this.companionConfig.accentColor);
    this.group.add(this.companionRig.root);

    // Towering 3D Cyber-Hydra / Cyber-Dragon / Singularity Architect Boss
    this.bossRoot.position.copy(this.bossBasePos);
    this.group.add(this.bossRoot);

    this.bossCoreMat = new THREE.MeshStandardMaterial({
      color: chapter.forms[0].color,
      emissive: chapter.forms[0].color,
      emissiveIntensity: 2.0,
      roughness: 0.18,
      metalness: 0.65,
    });

    if (chapter.hasRotatingLasers) {
      // Dramatic glowing 3D Cyber-Dragon wings for Donjon 4+ / High Boss Rush!
      const wingMat = new THREE.MeshStandardMaterial({
        color: chapter.hasSingularityMeteors ? 0xffc300 : 0xc084fc,
        emissive: chapter.hasSingularityMeteors ? 0xf59e0b : 0x9333ea,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.7,
        side: THREE.DoubleSide,
      });
      [-1, 1].forEach((side) => {
        for (let w = 0; w < 2; w++) {
          const wing = new THREE.Mesh(
            new THREE.ConeGeometry(1.15 - w * 0.2, 5.2 - w * 0.8, 4),
            wingMat,
          );
          wing.position.set(side * (2.6 + w * 1.1), 3.1 - w * 0.8, -0.8);
          wing.rotation.set(0.25, 0, side * (-0.95 - w * 0.3));
          this.bossRoot.add(wing);
          this.dragonWings.push(wing);
        }
      });
    }

    if (chapter.hasSingularityMeteors) {
      // Architecte Zéro · Singularité: 3 orbiting Holographic Clones + Celestial Crown!
      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(2.8, 0.1, 8, 36),
        new THREE.MeshBasicMaterial({
          color: 0xffc300,
          transparent: true,
          opacity: 0.9,
        }),
      );
      crown.rotation.x = Math.PI / 2.2;
      crown.position.y = 4.6;
      this.bossRoot.add(crown);
      this.singularityClones.push(crown);

      const cloneMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xc084fc,
        emissiveIntensity: 1.8,
        wireframe: true,
        transparent: true,
        opacity: 0.82,
      });
      for (let c = 0; c < 3; c++) {
        const clone = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.72, 1),
          cloneMat,
        );
        const a = (c / 3) * Math.PI * 2;
        clone.position.set(Math.cos(a) * 4.4, 2.8, Math.sin(a) * 4.4);
        this.bossRoot.add(clone);
        this.singularityClones.push(clone);
      }
    }
    const hydraTex = createHydraArmorTexture();
    const darkArmorMat = new THREE.MeshStandardMaterial({
      map: hydraTex.map,
      bumpMap: hydraTex.bumpMap,
      bumpScale: 0.14,
      color: 0x3b4270,
      emissive: 0x1e1642,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.78,
    });

    this.bossCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.45, 1),
      this.bossCoreMat,
    );
    this.bossCore.position.y = 1.6;
    this.bossCore.castShadow = true;
    this.bossRoot.add(this.bossCore);

    const torsoShell = new THREE.Mesh(
      new THREE.ConeGeometry(2.0, 3.4, 6),
      darkArmorMat,
    );
    torsoShell.position.y = 1.4;
    torsoShell.rotation.x = Math.PI;
    this.bossRoot.add(torsoShell);

    for (let h = 0; h < 3; h++) {
      const headGroup = new THREE.Group();
      const offsetX = (h - 1) * 2.15;
      const offsetY = h === 1 ? 3.35 : 2.6;
      headGroup.position.set(offsetX, offsetY, 0.65);

      for (let s = 0; s < 3; s++) {
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32 + s * 0.05, 0.38 + s * 0.06, 0.65, 6),
          darkArmorMat,
        );
        seg.position.set(0, -0.45 - s * 0.45, -0.25 - s * 0.22);
        seg.rotation.x = 0.45;
        headGroup.add(seg);
      }

      const skull = new THREE.Mesh(
        new THREE.ConeGeometry(0.68, 1.85, 5),
        darkArmorMat,
      );
      skull.rotation.x = Math.PI / 2;
      skull.castShadow = true;
      headGroup.add(skull);

      [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.09, 0.25),
          this.bossCoreMat,
        );
        eye.position.set(side * 0.26, 0.14, 0.42);
        eye.rotation.z = side * -0.25;
        headGroup.add(eye);
      });

      const jawGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.16, 0.72),
        this.bossCoreMat,
      );
      jawGlow.position.set(0, -0.18, 0.42);
      headGroup.add(jawGlow);

      [-1, 0, 1].forEach((side) => {
        const horn = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, side === 0 ? 1.15 : 0.95, 4),
          side === 0 ? this.bossCoreMat : darkArmorMat,
        );
        horn.position.set(side * 0.42, 0.42, -0.28);
        horn.rotation.set(-0.55, 0, side * -0.48);
        headGroup.add(horn);
      });

      this.bossRoot.add(headGroup);
      this.bossHeads.push(headGroup);
    }

    for (let i = 0; i < 6; i++) {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.76, 0.18, 6),
        darkArmorMat,
      );
      plate.rotation.x = Math.PI / 2;
      const trim = new THREE.Mesh(
        new THREE.TorusGeometry(0.74, 0.065, 6, 6),
        this.bossCoreMat,
      );
      plate.add(trim);
      this.bossRoot.add(plate);
      this.bossShields.push(plate);
    }

    this.bossAuraMat = new THREE.MeshBasicMaterial({
      color: chapter.forms[0].color,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    this.bossAuraRing = new THREE.Mesh(
      new THREE.RingGeometry(2.7, 3.25, 32),
      this.bossAuraMat,
    );
    this.bossAuraRing.rotation.x = -Math.PI / 2;
    this.bossAuraRing.position.set(
      this.bossBasePos.x,
      0.06,
      this.bossBasePos.z,
    );
    this.group.add(this.bossAuraRing);

    this.bossLight = new THREE.PointLight(chapter.forms[0].color, 12, 22);
    this.bossLight.position.set(0, 3.5, -3.5);
    this.group.add(this.bossLight);
  }

  private buildToriiGate(x: number, z: number, scale: number, rotY: number) {
    const g = new THREE.Group();
    const toriiMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.45,
      roughness: 0.4,
      metalness: 0.3,
    });
    const darkTopMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.6,
    });

    [-2.4, 2.4].forEach((px) => {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.34, 6.2, 8),
        toriiMat,
      );
      p.position.set(px, 3.1, 0);
      g.add(p);
    });
    const topBeam = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.48, 0.62),
      darkTopMat,
    );
    topBeam.position.set(0, 6.35, 0);
    const subBeam = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.36, 0.44),
      toriiMat,
    );
    subBeam.position.set(0, 5.2, 0);
    g.add(topBeam, subBeam);
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    g.rotation.y = rotY;
    this.group.add(g);
  }

  private pointsToStyleRank(pts: number): StyleRank {
    if (pts >= 92) return "SSS";
    if (pts >= 74) return "S";
    if (pts >= 54) return "A";
    if (pts >= 34) return "B";
    if (pts >= 16) return "C";
    return "D";
  }

  private getStyleDmgMult(): number {
    const r = this.pointsToStyleRank(this.stylePoints);
    if (r === "SSS") return 1.28;
    if (r === "S") return 1.2;
    if (r === "A") return 1.12;
    if (r === "B") return 1.06;
    return 1.0;
  }

  private getTotalDmgMult(): number {
    return this.getStyleDmgMult() * (this.overdriveTimer > 0 ? 1.2 : 1.0);
  }

  private addStyle(pts: number) {
    this.stylePoints = Math.min(100, Math.max(0, this.stylePoints + pts));
    if (this.stylePoints > this.peakStylePoints) {
      this.peakStylePoints = this.stylePoints;
    }
  }

  public getSnapshot(): CombatSnapshot {
    const nextAlly =
      this.squadAllies[this.allyCursor % Math.max(1, this.squadAllies.length)] ??
      this.heroConfig;
    return {
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      bossHp: Math.max(0, Math.round(this.bossHp)),
      bossMaxHp: this.bossMaxHp,
      atb: Math.min(100, Math.round(this.atb)),
      atbCost: this.passives.atbCost,
      rupture: Math.min(100, Math.round(this.rupture)),
      stagger: Math.min(100, Math.round(this.stagger)),
      bossForm: this.bossForm,
      bossCharge: Math.min(100, Math.round(this.bossCharge)),
      guarding: this.guarding,
      staggered: this.staggerTimer > 0,
      allOutAvailable:
        this.staggerTimer > 0 &&
        !this.allOutUsedThisStagger &&
        this.outcome === "fighting",
      assistCharge: Math.min(100, Math.round(this.assistCharge)),
      nextAllyName: nextAlly.name,
      overdriveActive: this.overdriveTimer > 0,
      combo: this.combo,
      styleRank: this.pointsToStyleRank(this.stylePoints),
      peakStyleRank: this.pointsToStyleRank(this.peakStylePoints),
      perfectDodges: this.perfectDodges,
      allOutCount: this.allOutCount,
      statusText: this.statusText,
      outcome: this.outcome,
    };
  }

  /**
   * Use a bought Tech Shop consumable mid-battle!
   */
  public useConsumable(id: ConsumableId): boolean {
    if (this.outcome !== "fighting") return false;
    if (id === "potion") {
      if (this.hp >= this.maxHp) {
        this.statusText = "🧪 PV déjà au maximum !";
        return false;
      }
      this.hp = Math.min(this.maxHp, this.hp + 65);
      this.sound.weakChime();
      this.spawnRingAt(this.heroPos.x, this.heroPos.z, 0x22c55e);
      this.onFloatingPop?.({
        text: "+65 PV",
        subtext: "SÉRUM NANO",
        color: "#4ade80",
        big: true,
        x: 0.32,
        y: 0.44,
      });
      this.statusText = "🧪 Sérum Nano utilisé : +65 PV restaurés !";
      return true;
    }
    if (id === "tonic") {
      this.atb = 100;
      this.sound.weakChime();
      this.spawnRingAt(this.heroPos.x, this.heroPos.z, 0x00f5d4);
      this.onFloatingPop?.({
        text: "ATB MAX !",
        subtext: "EXPRESSO",
        color: "#00f5d4",
        big: true,
        x: 0.32,
        y: 0.44,
      });
      this.statusText = "⚡ Expresso ATB : Jauge ATB remplie à 100% !";
      return true;
    }
    this.rupture = Math.min(100, this.rupture + 50);
    this.overdriveTimer = 12.0;
    this.sound.ruptureBoom();
    this.spawnRingAt(this.heroPos.x, this.heroPos.z, 0xffc300);
    this.onFloatingPop?.({
      text: "OVERDRIVE !",
      subtext: "+50% ULT · +20% ATQ",
      color: "#ffc300",
      big: true,
      x: 0.34,
      y: 0.42,
    });
    this.statusText = "🔋 Overdrive actif (12s) : +20% ATQ & +50% Ultime !";
    return true;
  }

  /**
   * Persona 5 Royal Style Ally Assist (Summon Mina / Soren / Kaï for combo support!)
   */
  public triggerAllyAssist(): boolean {
    if (this.outcome !== "fighting" || this.assistCharge < 100) return false;
    this.assistCharge = 0;
    const ally =
      this.squadAllies[this.allyCursor % Math.max(1, this.squadAllies.length)] ??
      this.heroConfig;
    this.allyCursor++;

    this.camMode = "skill";
    this.camTimer = 0.72;
    this.shakeIntensity = 0.28;
    this.addStyle(18);

    const baseDmg = Math.round(
      (42 + this.bonusAtk * 0.85) *
        this.passives.assistDamageMult *
        this.getTotalDmgMult(),
    );

    if (ally.preset === "mina") {
      const heal = 28 + this.passives.assistHeal;
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.bossHp = Math.max(0, this.bossHp - baseDmg);
      this.sound.arrowVolley(true);
      this.spawnArrowVolley(0xff6b9d);
      this.spawnRingAt(this.heroPos.x, this.heroPos.z, 0xff6b9d);
      this.onCutIn?.(`🤝 SOUTIEN · MINA (+${heal} PV) !`, "#ff6b9d", ally.portrait);
      this.onFloatingPop?.({
        text: `-${baseDmg}`,
        subtext: `MINA · +${heal} PV`,
        color: "#ff6b9d",
        big: true,
        x: 0.52,
        y: 0.3,
      });
      this.statusText = `🤝 Mina te soigne (+${heal} PV) et perce le Boss (-${baseDmg}) !`;
    } else if (ally.preset === "soren") {
      this.guarding = true;
      this.guardTimer = Math.max(this.guardTimer, 2.0);
      if (this.passives.assistHeal > 0) {
        this.hp = Math.min(this.maxHp, this.hp + this.passives.assistHeal);
      }
      this.bossHp = Math.max(0, this.bossHp - baseDmg);
      if (this.staggerTimer <= 0) {
        this.stagger = Math.min(
          100,
          this.stagger + Math.round(36 * this.passives.assistDamageMult),
        );
      }
      this.sound.shockwave(true);
      this.spawnShockwave(0x38bdf8);
      this.onCutIn?.("🤝 SOUTIEN · SOREN (BRISE-GARDE) !", "#38bdf8", ally.portrait);
      this.onFloatingPop?.({
        text: `-${baseDmg}`,
        subtext: "SOREN · +CHOC & BOUCLIER",
        color: "#38bdf8",
        big: true,
        x: 0.52,
        y: 0.3,
      });
      this.statusText = `🤝 Soren déchaîne un mur de choc (-${baseDmg}) et te protège !`;
    } else {
      const kaiDmg = Math.round(baseDmg * 1.25);
      this.bossHp = Math.max(0, this.bossHp - kaiDmg);
      this.atb = Math.min(100, this.atb + 24 * this.passives.atbRateMult);
      if (this.passives.assistHeal > 0) {
        this.hp = Math.min(this.maxHp, this.hp + this.passives.assistHeal);
      }
      this.sound.slash(true);
      this.spawnSlashVfx(0x00f5d4);
      this.onCutIn?.("🤝 SOUTIEN · KAÏ (LAME ÉCLAIR) !", "#00f5d4", ally.portrait);
      this.onFloatingPop?.({
        text: `-${kaiDmg}`,
        subtext: "KAÏ · +24 ATB",
        color: "#00f5d4",
        big: true,
        x: 0.52,
        y: 0.3,
      });
      this.statusText = `🤝 Kaï traverse l'arène en éclair (-${kaiDmg} & +24 ATB) !`;
    }

    this.combo += 2;
    this.comboDecayTimer = 4.2;
    this.bossHitFlash = 0.3;
    this.checkBossStaggerAndVictory();
    return true;
  }

  /**
   * Persona 5 Royal ALL-OUT ATTACK (Assaut Général) when Boss is Staggered!
   */
  public executeAllOutAttack(): boolean {
    if (
      this.outcome !== "fighting" ||
      this.staggerTimer <= 0 ||
      this.allOutUsedThisStagger
    ) {
      return false;
    }
    this.allOutUsedThisStagger = true;
    this.allOutCount++;
    this.attackAnimDur = 1.05;
    this.attackAnimTimer = 1.05;
    this.camMode = "rupture";
    this.camTimer = 1.25;
    this.slowMoTimer = 0.28;
    this.shakeIntensity = 0.62;
    this.clearHazards();
    this.addStyle(30);
    this.combo += 4;
    this.comboDecayTimer = 4.5;

    const dmg = Math.round(
      (118 + this.heroConfig.bonusDmg * 1.4 + this.bonusAtk * 1.45) *
        this.passives.allOutDamageMult *
        this.passives.staggerBonusMult *
        this.getTotalDmgMult(),
    );
    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossHitFlash = 0.65;
    this.rupture = Math.min(100, this.rupture + 22);
    this.sound.ruptureBoom();

    this.onCutIn?.("💥 ASSAUT GÉNÉRAL !", "#ff2a6d", this.heroConfig.portrait);
    this.spawnSlashVfx(0x00f5d4);
    this.spawnSlashVfx(0xffc300);
    this.spawnRuptureBeams();

    this.onFloatingPop?.({
      text: `-${dmg}`,
      subtext: "💥 ASSAUT GÉNÉRAL !",
      color: "#ffc300",
      big: true,
      x: 0.5,
      y: 0.24,
    });
    this.statusText = `💥 ASSAUT GÉNÉRAL DE L'ESCOUADE ! -${dmg} DÉGÂTS DÉVASTATEURS !`;
    this.checkBossStaggerAndVictory();
    return true;
  }

  /**
   * Real-Time 3D Jump to leap cleanly over expanding red shockwave rings!
   */
  public triggerJump() {
    if (this.outcome !== "fighting" || this.heroPos.y > 0.06 || this.velY > 0) return;
    this.velY = 10.8;
    this.sound.uiClick();
    this.spawnRingAt(this.heroPos.x, this.heroPos.z, 0x38bdf8);
  }

  /**
   * Real-Time Action Dodge / Dash (with Perfect Dodge slow-mo counter!)
   */
  public triggerDash() {
    if (this.outcome !== "fighting" || this.dashCooldown > 0) return;
    this.dashTimer = 0.26;
    this.invulnTimer = 0.34 * this.passives.dodgeWindowMult;
    this.dashCooldown = 0.65;
    const spd = Math.hypot(this.velX, this.velZ);
    if (spd > 0.5) {
      this.dashDirX = this.velX / spd;
      this.dashDirZ = this.velZ / spd;
    } else {
      // Strafe-dash right around the boss if standing still
      const toBossX = this.bossBasePos.x - this.heroPos.x;
      const toBossZ = this.bossBasePos.z - this.heroPos.z;
      const len = Math.max(0.01, Math.hypot(toBossX, toBossZ));
      this.dashDirX = -toBossZ / len;
      this.dashDirZ = toBossX / len;
    }
    this.sound.uiClick();
    this.spawnRingAt(this.heroPos.x, this.heroPos.z, 0x00f5d4);
  }

  /**
   * Real-Time 3-Hit Light Combo Attack (FF7 Remake style) to actively charge ATB & Stagger!
   */
  public triggerLightAttack() {
    if (this.outcome !== "fighting" || this.lightAttackCd > 0) return;
    this.lightAttackCd = 0.3;
    this.attackAnimDur = 0.32;
    this.attackAnimTimer = 0.32;
    this.comboStep = (this.comboStep + 1) % 3;
    this.hero.setWeaponMode(0);

    // Face boss & lunge forward smoothly toward boss!
    const dx = this.bossBasePos.x - this.heroPos.x;
    const dz = this.bossBasePos.z - this.heroPos.z;
    const dist = Math.hypot(dx, dz);
    this.heroYaw = Math.atan2(dx, dz);

    if (dist > 3.6 && dist < 11) {
      this.velX = (dx / dist) * 14;
      this.velZ = (dz / dist) * 14;
    }

    if (dist <= 7.8) {
      const isFinisher = this.comboStep === 2;
      const isCrit =
        this.passives.critChance > 0 && Math.random() < this.passives.critChance;
      const base =
        (isFinisher ? 20 : 12) +
        Math.round((this.heroConfig.bonusDmg + this.bonusAtk) * 0.45);
      const stagMult =
        this.staggerTimer > 0 ? 1.55 * this.passives.staggerBonusMult : 1;
      const dmg = Math.round(
        base * stagMult * this.getTotalDmgMult() * (isCrit ? 1.5 : 1),
      );

      this.bossHp = Math.max(0, this.bossHp - dmg);
      this.bossHitFlash = 0.14;
      this.atb = Math.min(
        100,
        this.atb + (isFinisher ? 26 : 18) * this.passives.atbRateMult,
      );
      this.rupture = Math.min(
        100,
        this.rupture + (isFinisher ? 11 : 7) * this.passives.ultGainMult,
      );
      if (this.staggerTimer <= 0) {
        this.stagger = Math.min(100, this.stagger + (isFinisher ? 12 : 7));
      }
      if (isFinisher && this.passives.lifestealOnFinisher > 0) {
        this.hp = Math.min(
          this.maxHp,
          this.hp + this.passives.lifestealOnFinisher,
        );
      } else if (isCrit && this.passives.weaponLifesteal > 0) {
        this.hp = Math.min(
          this.maxHp,
          this.hp + this.passives.weaponLifesteal,
        );
      }
      if (this.passives.burnDps > 0) {
        this.burnTimer = 4.2;
      }
      this.combo++;
      this.comboDecayTimer = 3.5;
      this.addStyle(isFinisher || isCrit ? 10 : 5);
      this.shakeIntensity = isFinisher || isCrit ? 0.18 : 0.08;
      this.sound.slash(isFinisher || isCrit);
      this.spawnSlashVfx(isCrit ? 0xff2a6d : isFinisher ? 0xffc300 : 0x00f5d4);

      this.onFloatingPop?.({
        text: `-${dmg}`,
        subtext: isCrit
          ? "CRITIQUE !"
          : isFinisher
            ? "COMBO FINISHER !"
            : undefined,
        color: isCrit ? "#ff2a6d" : isFinisher ? "#ffc300" : "#67e8f9",
        big: isFinisher || isCrit,
        x: 0.48 + (Math.random() - 0.5) * 0.1,
        y: 0.34 + (Math.random() - 0.5) * 0.06,
      });

      this.checkBossStaggerAndVictory();
    } else {
      // Too far: fire a quick ranged energy bolt while closing in!
      this.sound.arrowVolley(false);
      this.spawnArrowVolley(0x00f5d4);
      const dmg = Math.round(
        (8 + Math.round(this.bonusAtk * 0.25)) * this.getTotalDmgMult(),
      );
      this.bossHp = Math.max(0, this.bossHp - dmg);
      this.atb = Math.min(100, this.atb + 12 * this.passives.atbRateMult);
      this.addStyle(3);
      this.onFloatingPop?.({
        text: `-${dmg}`,
        color: "#94a3b8",
        x: 0.52,
        y: 0.36,
      });
      this.checkBossStaggerAndVictory();
    }
  }

  public triggerGuard() {
    if (this.outcome !== "fighting" || this.guardTimer > 0) return;
    this.guarding = true;
    this.guardTimer = 1.4;
    this.counterWindow = parryTime;
    this.sound.uiClick();
    this.statusText = "Garde · Au dernier instant, tu ripostes !";
  }

  /**
   * Tactical ATB Skill (Costs 100 ATB, or 85 with Strategia Rank 2!)
   */
  public executeMove(moveIndex: 0 | 1 | 2) {
    if (this.outcome !== "fighting" || this.atb < this.passives.atbCost) return;
    this.atb = Math.max(0, this.atb - this.passives.atbCost);
    this.guarding = false;
    this.guardTimer = 0;
    this.counterWindow = 0;
    this.hero.setWeaponMode(moveIndex);
    this.attackAnimDur = 0.65;
    this.attackAnimTimer = 0.65;
    this.camMode = "skill";
    this.camTimer = 0.68;

    const dx = this.bossBasePos.x - this.heroPos.x;
    const dz = this.bossBasePos.z - this.heroPos.z;
    this.heroYaw = Math.atan2(dx, dz);

    const move = SIMPLE_MOVES[moveIndex];
    const weak = moveIndex === this.bossForm || this.staggerTimer > 0;

    let dmg = weak
      ? 52 + this.heroConfig.bonusDmg + this.bonusAtk
      : 18 + Math.round(this.bonusAtk * 0.4);
    if (this.staggerTimer > 0) {
      dmg = Math.round(dmg * 1.5 * this.passives.staggerBonusMult);
    }
    dmg = Math.round(dmg * this.getTotalDmgMult());

    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossHitFlash = 0.28;

    if (moveIndex === 0) {
      this.sound.slash(weak);
      this.spawnSlashVfx(move.color);
      // Dash right up to the boss for melee impact!
      const len = Math.max(0.1, Math.hypot(dx, dz));
      this.heroPos.x = this.bossBasePos.x - (dx / len) * 3.8;
      this.heroPos.z = this.bossBasePos.z - (dz / len) * 3.8;
    } else if (moveIndex === 1) {
      this.sound.arrowVolley(weak);
      this.spawnArrowVolley(move.color);
    } else {
      this.sound.shockwave(weak);
      this.spawnShockwave(move.color);
    }

    if (weak) {
      this.combo += 2;
      this.comboDecayTimer = 4.0;
      this.addStyle(18);
      this.rupture = Math.min(100, this.rupture + 30);
      if (this.staggerTimer <= 0) {
        this.stagger = Math.min(100, this.stagger + 48);
      }
      this.shakeIntensity = 0.34;
      this.slowMoTimer = 0.22;
      const weakHeal = this.heroConfig.healOnWeak + this.passives.weakHealBonus;
      if (weakHeal > 0) {
        this.hp = Math.min(this.maxHp, this.hp + weakHeal);
      }
      this.onFloatingPop?.({
        text: `-${dmg}`,
        subtext: "FAIBLESSE !",
        color: move.colorHex,
        big: true,
        x: 0.54,
        y: 0.3,
      });
      this.shiftBossForm();
      this.statusText = `💥 FAIBLESSE ! Prochain : ${this.chapter.forms[this.bossForm].shortCue}`;
    } else {
      this.shakeIntensity = 0.12;
      this.onFloatingPop?.({
        text: `-${dmg}`,
        subtext: "RÉSISTÉ",
        color: "#94a3b8",
        x: 0.55,
        y: 0.34,
      });
      this.statusText = `❌ Résisté ! ${this.chapter.forms[this.bossForm].shortCue}`;
    }

    this.checkBossStaggerAndVictory();
  }

  public executeRupture() {
    if (this.outcome !== "fighting" || this.rupture < 100) return;
    this.rupture = 0;
    this.atb = Math.min(100, this.atb + 60);
    this.attackAnimDur = 1.1;
    this.attackAnimTimer = 1.1;
    this.camMode = "rupture";
    this.camTimer = 1.3;
    this.shakeIntensity = 0.55;
    this.staggerTimer = 6.0;
    this.stagger = 100;
    this.allOutUsedThisStagger = false;
    this.clearHazards();
    this.addStyle(24);

    const dmg = Math.round(
      (105 + this.heroConfig.bonusDmg * 1.5 + this.bonusAtk * 1.5) *
        this.getTotalDmgMult() *
        this.passives.ultDamageMult,
    );
    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossHitFlash = 0.6;
    this.sound.ruptureBoom();

    this.onCutIn?.("ATTAQUE ULTIME !", this.heroConfig.accentHex);
    this.spawnRuptureBeams();

    this.onFloatingPop?.({
      text: `-${dmg}`,
      subtext: "CHOC · ULTIME !",
      color: "#ff2a6d",
      big: true,
      x: 0.52,
      y: 0.26,
    });
    this.statusText = "🔥 BOSS ÉTOURDI ! Lance l'ASSAUT !";
    this.checkBossStaggerAndVictory();
  }

  private checkBossStaggerAndVictory() {
    if (this.bossHp <= 0) {
      this.outcome = "victory";
      this.clearHazards();
      this.statusText = this.chapter.victoryLine;
      this.sound.ruptureBoom();
      this.spawnShockwave(0x00f5d4);
      this.spawnShockwave(0xff2a6d);
      return;
    }

    if (this.stagger >= 100 && this.staggerTimer <= 0) {
      this.staggerTimer = 5.8;
      this.allOutUsedThisStagger = false;
      this.clearHazards();
      this.sound.weakChime();
      this.slowMoTimer = 0.3;
      this.addStyle(16);
      this.onFloatingPop?.({
        text: "CHOC !",
        subtext: "ASSAUT GÉNÉRAL PRÊT !",
        color: "#ff2a6d",
        big: true,
        x: 0.5,
        y: 0.22,
      });
      this.statusText =
        "🔥 GARDE BRISÉE ! Appuie sur 💥 ASSAUT GÉNÉRAL (X) !";
    }
  }

  private shiftBossForm() {
    const next = (this.bossForm + 1 + Math.floor(Math.random() * 2)) % 3;
    this.bossForm = next;
    const f = this.chapter.forms[next];
    this.bossCoreMat.color.setHex(f.color);
    this.bossCoreMat.emissive.setHex(f.color);
    this.bossAuraMat.color.setHex(f.color);
    this.bossLight.color.setHex(f.color);
  }

  /**
   * Spawns telegraphed 3D glowing crimson danger zones on the arena floor for the player to Dodge!
   */
  private spawnSingularityMeteors(count = 3) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.7;
      const dist = i === 0 ? 0.5 : 3.0 + Math.random() * 2.5;
      const tx = Math.max(
        -9.5,
        Math.min(9.5, this.heroPos.x + Math.cos(ang) * dist),
      );
      const tz = Math.max(
        -9.5,
        Math.min(9.5, this.heroPos.z + Math.sin(ang) * dist),
      );
      const radius = 2.55;
      const g = new THREE.Group();
      const border = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.14, radius, 32),
        new THREE.MeshBasicMaterial({
          color: 0xc084fc,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.95,
        }),
      );
      border.rotation.x = -Math.PI / 2;
      border.position.set(tx, 0.08, tz);

      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 32),
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.34,
        }),
      );
      fill.rotation.x = -Math.PI / 2;
      fill.position.set(tx, 0.07, tz);
      fill.scale.set(0.05, 0.05, 1);

      g.add(border, fill);
      this.group.add(g);
      this.hazards.push({
        kind: "circle",
        mesh: g,
        fillMesh: fill,
        x: tx,
        z: tz,
        radius,
        age: 0,
        duration: 1.38 + i * 0.26,
        resolved: false,
      });
    }
    this.statusText = "🌌 MÉTÉORES ! Sors des cercles violets !";
  }

  private spawnBossHazard() {
    if (this.outcome !== "fighting" || this.staggerTimer > 0) return;
    this.bossAttackAnim = 0.55;
    const roll = Math.random();
    const hasLaser = Boolean(this.chapter.hasRotatingLasers);
    const hasMeteors = Boolean(this.chapter.hasSingularityMeteors);

    if (hasMeteors && roll < 0.3) {
      this.spawnSingularityMeteors(this.phase2Triggered ? 4 : 3);
      return;
    }

    if (hasLaser && roll < (hasMeteors ? 0.58 : 0.38)) {
      // Sweeping 360° Cyber-Dragon Laser Beam (JUMP over or PERFECT DODGE through!)
      const g = new THREE.Group();
      g.position.set(this.bossBasePos.x, 0.72, this.bossBasePos.z);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 14.5, 10),
        new THREE.MeshBasicMaterial({
          color: 0xc084fc,
          transparent: true,
          opacity: 0.92,
        }),
      );
      beam.rotation.z = Math.PI / 2;
      beam.position.x = 7.25;
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 14.5, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      core.rotation.z = Math.PI / 2;
      core.position.x = 7.25;
      g.add(beam, core);
      const startAngle =
        Math.atan2(
          this.heroPos.z - this.bossBasePos.z,
          this.heroPos.x - this.bossBasePos.x,
        ) - 1.15;
      g.rotation.y = -startAngle;
      this.group.add(g);
      this.hazards.push({
        kind: "laser",
        mesh: g,
        fillMesh: beam,
        x: this.bossBasePos.x,
        z: this.bossBasePos.z,
        radius: 14.5,
        age: 0,
        duration: 3.1,
        resolved: false,
        angle: startAngle,
        hitCd: 0,
      });
      this.statusText = "⚡ LASER ! Saute (⬆️) ou Esquive (💨) !";
      return;
    }

    const useRing = roll < (hasLaser ? 0.68 : 0.38);

    if (useRing) {
      // Expanding arena-wide crimson shockwave ring!
      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.88, 1.0, 48),
        new THREE.MeshBasicMaterial({
          color: 0xff2a6d,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(this.bossBasePos.x, 0.12, this.bossBasePos.z);
      g.add(ring);
      this.group.add(g);
      this.hazards.push({
        kind: "ring",
        mesh: g,
        fillMesh: ring,
        x: this.bossBasePos.x,
        z: this.bossBasePos.z,
        radius: 2.5,
        age: 0,
        duration: 2.2,
        resolved: false,
      });
      this.statusText = "🦘 ONDE ! Saute par-dessus (⬆️) !";
    } else {
      // 2 Telegraphed Crimson Meteor Circles (one under hero, one flanking)
      const spots: [number, number][] = [
        [this.heroPos.x, this.heroPos.z],
        [
          this.heroPos.x + (Math.random() - 0.5) * 6.5,
          this.heroPos.z + (Math.random() - 0.5) * 6.5,
        ],
      ];
      spots.forEach(([hx, hz]) => {
        const dist = Math.hypot(hx, hz);
        const cx = dist > 11 ? (hx / dist) * 11 : hx;
        const cz = dist > 11 ? (hz / dist) * 11 : hz;
        const r = 2.6;

        const g = new THREE.Group();
        g.position.set(cx, 0.08, cz);

        const border = new THREE.Mesh(
          new THREE.RingGeometry(r - 0.12, r, 32),
          new THREE.MeshBasicMaterial({
            color: 0xff2a6d,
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
            opacity: 0.35,
            side: THREE.DoubleSide,
          }),
        );
        fill.rotation.x = -Math.PI / 2;
        fill.scale.setScalar(0.05);

        g.add(border, fill);
        this.group.add(g);
        this.hazards.push({
          kind: "circle",
          mesh: g,
          fillMesh: fill,
          x: cx,
          z: cz,
          radius: r,
          age: 0,
          duration: 1.45,
          resolved: false,
        });
      });
      this.statusText = "💨 ZONE ROUGE ! Esquive le cercle !";
    }
  }

  private clearHazards() {
    this.hazards.forEach((h) => this.group.remove(h.mesh));
    this.hazards = [];
  }

  private applyBossHitToPlayer(baseDmg: number, originX: number, originZ: number) {
    if (this.counterPending) return;
    if (this.guarding && this.counterWindow > 0 && this.invulnTimer <= 0) {
      this.counterWindow = 0;
      this.counterPending = true;
      this.slowMoTimer = 0.22;
      this.sound.weakChime();
      this.addStyle(28);
      this.rupture = Math.min(100, this.rupture + 25);
      const damage = Math.round(baseDmg * 1.5);
      this.bossHp = Math.max(0, this.bossHp - damage);
      this.stagger = Math.min(100, this.stagger + 28);
      this.statusText = "Contre parfait ! Riposte et +28 choc";
      this.onFloatingPop?.({text: "-" + damage, subtext: "CONTRE PARFAIT", color:"#ffe084", big:true, x:.5,y:.48});
      return;
    }
    if (this.invulnTimer > 0) {
      // PERFECT DODGE REWARD!
      this.invulnTimer = 0.5;
      this.slowMoTimer = 0.35;
      this.perfectDodges++;
      this.addStyle(22);
      this.atb = Math.min(100, this.atb + 38 * this.passives.atbRateMult);
      this.rupture = Math.min(100, this.rupture + 28);
      this.assistCharge = Math.min(100, this.assistCharge + 18);
      this.sound.weakChime();
      this.onFloatingPop?.({
        text: "ESQUIVE !",
        subtext: "PARFAITE +38 ATB",
        color: "#00f5d4",
        big: true,
        x: 0.34,
        y: 0.44,
      });
      this.statusText = "⚡ ESQUIVE PARFAITE ! +Énergie & Style !";
      return;
    }

    let dmg = Math.max(
      8,
      baseDmg - this.heroConfig.damageReduce - this.passives.chipDamageReduce,
    );
    if (this.guarding) {
      dmg = Math.max(4, Math.round(dmg * 0.25));
      this.rupture = Math.min(100, this.rupture + 22);
      this.atb = Math.min(100, this.atb + 20 * this.passives.atbRateMult);
      this.addStyle(10);
      this.sound.uiClick();
      this.onFloatingPop?.({
        text: `-${dmg}`,
        subtext: "PARÉ !",
        color: "#00f5d4",
        x: 0.34,
        y: 0.48,
      });
      this.statusText = "🛡️ Bien paré ! +22% Ultime !";
    } else {
      this.combo = 0;
      this.addStyle(-28);
      this.shakeIntensity = 0.28;
      this.sound.hitPlayer();
      this.onFloatingPop?.({
        text: `-${dmg}`,
        subtext: "TOUCHÉ !",
        color: "#ff2a6d",
        x: 0.34,
        y: 0.48,
      });
      this.statusText = "💥 Touché ! Esquive (💨) ou Saute (⬆️) !";
    }

    this.hp = Math.max(0, this.hp - dmg);
    this.spawnPillarAt(originX, originZ, 0xff2a6d);

    if (this.hp <= 0) {
      if (this.passives.endureOnce && !this.endureUsed) {
        this.endureUsed = true;
        this.hp = 1;
        this.invulnTimer = 1.6;
        this.sound.weakChime();
        this.spawnRingAt(this.heroPos.x, this.heroPos.z, 0xffb703);
        this.onFloatingPop?.({
          text: "1 PV !",
          subtext: "ESPRIT REBELLE (NOX)",
          color: "#ffb703",
          big: true,
          x: 0.36,
          y: 0.4,
        });
        this.statusText = "★ ESPRIT REBELLE ! Le lien avec Nox t'empêche de tomber !";
        return;
      }
      this.outcome = "defeat";
      this.clearHazards();
      this.statusText =
        "K.O. ! Passe à la Boutique Tech ou entraîne-toi sur la Place !";
    }
  }

  private spawnRingAt(x: number, z: number, color: number) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.85, 28),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.16, z);
    this.group.add(ring);
    this.vfxList.push({ mesh: ring, age: 0, maxAge: 0.42, kind: "ring" });
  }

  private spawnPillarAt(x: number, z: number, color: number) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.35, 16, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    beam.position.set(x, 8, z);
    this.group.add(beam);
    this.vfxList.push({ mesh: beam, age: 0, maxAge: 0.45, kind: "beam" });
  }

  private spawnSlashVfx(color: number) {
    const target = this.bossRoot.position
      .clone()
      .add(new THREE.Vector3(0, 2, 0));
    for (let i = 0; i < 2; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(2.5, 0.16, 8, 28, Math.PI * 1.15),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.95,
        }),
      );
      arc.position.copy(target);
      arc.rotation.set(0.5 * (i === 0 ? 1 : -1), 0.3, i * 1.2 - 0.6);
      this.group.add(arc);
      this.vfxList.push({ mesh: arc, age: 0, maxAge: 0.4, kind: "slash" });
    }
  }

  private spawnArrowVolley(color: number) {
    const start = this.heroPos.clone().add(new THREE.Vector3(0, 1.5, 0));
    const target = this.bossRoot.position
      .clone()
      .add(new THREE.Vector3(0, 2.2, 0));
    for (let i = 0; i < 5; i++) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 1.9, 6),
        new THREE.MeshBasicMaterial({ color }),
      );
      bolt.position
        .copy(start)
        .add(new THREE.Vector3((i - 2) * 0.4, 0.2 * (i % 2), 0));
      bolt.lookAt(target);
      bolt.rotateX(Math.PI / 2);
      this.group.add(bolt);
      const dir = target
        .clone()
        .sub(bolt.position)
        .normalize()
        .multiplyScalar(30);
      this.vfxList.push({
        mesh: bolt,
        vel: dir,
        age: 0,
        maxAge: 0.45,
        kind: "bolt",
      });
    }
  }

  private spawnShockwave(color: number) {
    this.spawnRingAt(this.bossBasePos.x, this.bossBasePos.z, color);
  }

  private spawnRuptureBeams() {
    [0x00f5d4, 0xffc300, 0xff2a6d].forEach((col, i) => {
      this.spawnPillarAt(
        this.bossBasePos.x + (i - 1) * 1.4,
        this.bossBasePos.z,
        col,
      );
    });
    this.spawnShockwave(0xff2a6d);
  }

  public update(
    rawDt: number,
    time: number,
    camera: THREE.PerspectiveCamera,
    input: { moveX: number; moveZ: number; sprint: boolean },
  ) {
    // Cinematic FF7 Remake slow-mo factor on Perfect Dodge / Stagger!
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
    }
    const dt = this.slowMoTimer > 0 ? rawDt * 0.35 : rawDt;

    this.arenaRings.forEach((r, i) => {
      r.rotation.z = time * (i % 2 === 0 ? 0.35 : -0.28);
    });
    this.shards.forEach((s, i) => {
      s.position.y += Math.sin(time * 1.3 + i) * dt * 0.4;
      s.rotation.y += dt * 0.25;
    });

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    const dashTime = this.dashTimer;
    this.dashTimer = Math.max(0, dashTime - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.lightAttackCd > 0) this.lightAttackCd = Math.max(0, this.lightAttackCd - dt);
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) this.combo = 0;
    }

    if (this.outcome === "fighting") {
      // Passive ATB trickle + Ally Assist recharge + Overdrive countdown!
      this.atb = Math.min(100, this.atb + dt * 14 * this.passives.atbRateMult);
      this.assistCharge = Math.min(
        100,
        this.assistCharge + dt * (8.5 / this.passives.assistCooldownMult),
      );
      if (this.overdriveTimer > 0) {
        this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
      }
      if (this.comboDecayTimer <= 0 && this.stylePoints > 0) {
        this.stylePoints = Math.max(0, this.stylePoints - dt * 5.5);
      }

      this.counterWindow = Math.max(0, this.counterWindow - dt);
      if (this.guardTimer > 0) {
        this.guardTimer -= dt;
        if (this.guardTimer <= 0) this.guarding = false;
      }

      if (this.staggerTimer > 0) {
        this.staggerTimer -= dt;
        this.stagger = Math.max(0, (this.staggerTimer / 5.8) * 100);
        this.bossCharge = 0;
      } else {
        this.hazardCooldown -= dt;
        this.bossCharge = Math.max(
          0,
          Math.min(100, (1 - this.hazardCooldown / 3.4) * 100),
        );
        if (this.hazardCooldown <= 0) {
          this.spawnBossHazard();
          this.hazardCooldown = Math.max(2.1, 3.5 - this.chapter.id * 0.35);
        }
      }
    }

    // Free 3D Action Movement inside the 12.8m Rift Arena!
    const mag = Math.hypot(input.moveX, input.moveZ);
    let desiredVx = 0;
    let desiredVz = 0;
    if (dashTime > 0) {
      // Integrate the easing curve over the frame, including the final partial step.
      const distance = (t: number) => t * (10 + 9 * t / 0.26);
      const burst = (distance(dashTime) - distance(this.dashTimer)) / Math.max(dt, 1e-6);
      desiredVx = this.dashDirX * burst;
      desiredVz = this.dashDirZ * burst;
    } else if (mag > 0.05 && this.outcome === "fighting") {
      const nx = input.moveX / Math.max(1, mag);
      const nz = input.moveZ / Math.max(1, mag);
      const maxSpd = input.sprint ? 10.5 : 8.0;
      desiredVx = nx * maxSpd;
      desiredVz = nz * maxSpd;
    }

    const accel = this.dashTimer > 0 ? 28 : 13;
    this.velX += (desiredVx - this.velX) * -Math.expm1(-dt * accel);
    this.velZ += (desiredVz - this.velZ) * -Math.expm1(-dt * accel);

    const nextX = this.heroPos.x + this.velX * dt;
    const nextZ = this.heroPos.z + this.velZ * dt;
    const arenaDist = Math.hypot(nextX, nextZ);
    if (arenaDist < 12.8) {
      // Keep out of the boss core center (radius 3.2m)
      const bossDist = Math.hypot(
        nextX - this.bossBasePos.x,
        nextZ - this.bossBasePos.z,
      );
      if (bossDist > 3.2) {
        this.heroPos.x = nextX;
        this.heroPos.z = nextZ;
      }
    }

    // Real 3D Jump & Gravity Physics
    if (this.heroPos.y > 0 || this.velY > 0) {
      this.heroPos.y += (this.velY - 13.25 * dt) * dt;
      this.velY -= 26.5 * dt;
      if (this.heroPos.y <= 0) {
        this.heroPos.y = 0;
        this.velY = 0;
      }
    }

    const spd = Math.hypot(this.velX, this.velZ);
    if (spd > 0.3 && this.attackAnimTimer <= 0) {
      const targetYaw = Math.atan2(this.velX, this.velZ);
      let diff = targetYaw - this.heroYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heroYaw += diff * Math.min(1, dt * 14);
    }

    let attackPhase = 0;
    if (this.attackAnimTimer > 0) {
      this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
      attackPhase = 1 - this.attackAnimTimer / this.attackAnimDur;
    }

    const airborne = this.heroPos.y > 0.08;
    this.hero.root.position.copy(this.heroPos);
    this.hero.root.rotation.y = this.heroYaw;
    this.hero.auraRing.position.y = 0.03 - this.heroPos.y;
    this.hero.updateAnim(
      dt,
      time,
      spd,
      attackPhase,
      this.guarding,
      this.dashTimer > 0,
      this.comboStep,
      airborne,
    );

    // Bastion Branch Talent: Style Rank A/S/SSS Passive HP Regen
    if (
      this.outcome === "fighting" &&
      this.passives.styleRegenPerSec > 0 &&
      this.stylePoints >= 54 &&
      this.hp < this.maxHp
    ) {
      this.hp = Math.min(
        this.maxHp,
        this.hp + this.passives.styleRegenPerSec * dt,
      );
    }

    // Architecte Zéro · Singularité orbiting clones & Phase 2 transition at 50% HP!
    if (this.singularityClones.length > 0) {
      this.singularityClones[0].rotation.z = time * 1.15;
      for (let i = 1; i < this.singularityClones.length; i++) {
        const a = time * 1.35 + ((i - 1) / 3) * Math.PI * 2;
        const c = this.singularityClones[i];
        c.position.set(
          Math.cos(a) * 4.4,
          2.7 + Math.sin(time * 2.5 + i) * 0.45,
          Math.sin(a) * 4.4,
        );
        c.rotation.y = -a;
      }
    }
    if (
      this.outcome === "fighting" &&
      this.chapter.hasSingularityMeteors &&
      !this.phase2Triggered &&
      this.bossHp > 0 &&
      this.bossHp <= this.bossMaxHp * 0.5
    ) {
      this.phase2Triggered = true;
      this.shakeIntensity = 0.45;
      this.onCutIn?.("PHASE 2 · SINGULARITÉ !", "#c084fc");
      this.sound.ruptureBoom();
      this.spawnSingularityMeteors(4);
    }

    // Armory / Persona Card Burn DOT tick
    if (
      this.outcome === "fighting" &&
      this.burnTimer > 0 &&
      this.passives.burnDps > 0 &&
      this.bossHp > 0
    ) {
      this.burnTimer = Math.max(0, this.burnTimer - dt);
      this.burnTickAccum += dt;
      if (this.burnTickAccum >= 1.0) {
        this.burnTickAccum -= 1.0;
        const burnDmg = Math.round(this.passives.burnDps);
        this.bossHp = Math.max(0, this.bossHp - burnDmg);
        this.bossHitFlash = 0.1;
        this.onFloatingPop?.({
          text: `🔥 -${burnDmg}`,
          subtext: "BRÛLURE",
          color: "#fb923c",
          big: false,
          x: 0.5 + (Math.random() - 0.5) * 0.14,
          y: 0.34,
        });
        this.checkBossStaggerAndVictory();
      }
    }

    // Live 3D AI Companion (orbits Boss, attacks periodically, heals or staggers!)
    if (this.outcome === "fighting") {
      this.companionOrbitAngle += dt * 0.58;
      const targetCompX =
        this.bossBasePos.x + Math.cos(this.companionOrbitAngle) * 6.4;
      const targetCompZ =
        this.bossBasePos.z + Math.sin(this.companionOrbitAngle) * 6.4;
      const prevX = this.companionPos.x;
      const prevZ = this.companionPos.z;
      this.companionPos.x += (targetCompX - this.companionPos.x) * Math.min(1, dt * 3.2);
      this.companionPos.z += (targetCompZ - this.companionPos.z) * Math.min(1, dt * 3.2);
      const compSpd = Math.hypot(
        this.companionPos.x - prevX,
        this.companionPos.z - prevZ,
      ) / Math.max(0.001, dt);
      this.companionYaw = Math.atan2(
        this.bossBasePos.x - this.companionPos.x,
        this.bossBasePos.z - this.companionPos.z,
      );

      this.companionAttackCd -= dt * this.passives.companionPowerMult;
      if (this.companionAttackCd <= 0) {
        this.companionAttackCd = 3.2;
        this.companionAttackAnim = 0.42;
        const compDmg = Math.round(
          (11 + this.bonusAtk * 0.22) * this.passives.companionPowerMult,
        );
        this.bossHp = Math.max(0, this.bossHp - compDmg);
        this.bossHitFlash = Math.max(this.bossHitFlash, 0.1);
        if (this.staggerTimer <= 0) {
          this.stagger = Math.min(
            100,
            this.stagger +
              (this.companionConfig.preset === "soren" ? 10 : 5),
          );
        }
        if (
          this.companionConfig.preset === "mina" &&
          this.hp < this.maxHp * 0.85
        ) {
          const hAmt = Math.round(7 * this.passives.companionPowerMult);
          this.hp = Math.min(this.maxHp, this.hp + hAmt);
        }
        this.spawnArrowVolley(this.companionConfig.accentColor);
        this.onFloatingPop?.({
          text: `-${compDmg}`,
          subtext: `${this.companionConfig.name.toUpperCase()} IA`,
          color: this.companionConfig.accentHex,
          x: 0.62,
          y: 0.36,
        });
        this.checkBossStaggerAndVictory();
      }
      if (this.companionAttackAnim > 0) {
        this.companionAttackAnim = Math.max(0, this.companionAttackAnim - dt);
      }
      this.companionRig.root.position.copy(this.companionPos);
      this.companionRig.root.rotation.y = this.companionYaw;
      this.companionRig.updateAnim(
        dt,
        time + 0.9,
        compSpd,
        this.companionAttackAnim > 0 ? 1 - this.companionAttackAnim / 0.42 : 0,
        false,
        false,
        1,
        false,
      );
    } else {
      this.companionRig.updateAnim(dt, time + 0.9, 0);
    }

    // Update Telegraphed 3D Ground Hazards (Circles, Shockwave Rings & Dragon Rotating Lasers)
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.age += dt;
      const t = h.age / h.duration;

      if (h.kind === "circle") {
        h.fillMesh.scale.setScalar(Math.min(1, t));
        if (t >= 1 && !h.resolved) {
          h.resolved = true;
          this.spawnPillarAt(h.x, h.z, 0xff2a6d);
          const d = Math.hypot(this.heroPos.x - h.x, this.heroPos.z - h.z);
          if (d <= h.radius + 0.35) {
            this.applyBossHitToPlayer(22 + this.chapter.id * 6, h.x, h.z);
          }
          this.group.remove(h.mesh);
          this.hazards.splice(i, 1);
        }
      } else if (h.kind === "laser") {
        h.angle = (h.angle ?? 0) + dt * 1.65;
        h.mesh.rotation.y = -h.angle;
        if (h.hitCd && h.hitCd > 0) h.hitCd -= dt;
        const dx = this.heroPos.x - h.x;
        const dz = this.heroPos.z - h.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 2.2 && dist < h.radius && (!h.hitCd || h.hitCd <= 0)) {
          const heroAng = Math.atan2(dz, dx);
          let aDiff = heroAng - (h.angle ?? 0);
          while (aDiff > Math.PI) aDiff -= Math.PI * 2;
          while (aDiff < -Math.PI) aDiff += Math.PI * 2;
          if (Math.abs(aDiff) < 0.12) {
            h.hitCd = 0.7;
            if (this.heroPos.y > 0.65) {
              this.atb = Math.min(100, this.atb + 24 * this.passives.atbRateMult);
              this.addStyle(18);
              this.sound.weakChime();
              this.onFloatingPop?.({
                text: "SAUT !",
                subtext: "LASER ÉVITÉ +24 ATB",
                color: "#c084fc",
                big: true,
                x: 0.36,
                y: 0.4,
              });
            } else {
              this.applyBossHitToPlayer(
                20 + this.chapter.id * 4,
                this.heroPos.x,
                this.heroPos.z,
              );
            }
          }
        }
        if (t >= 1) {
          this.group.remove(h.mesh);
          this.hazards.splice(i, 1);
        }
      } else {
        // Expanding shockwave ring — can JUMP cleanly over it!
        h.radius += dt * 7.6;
        h.fillMesh.scale.set(h.radius, h.radius, 1);
        const d = Math.hypot(this.heroPos.x - h.x, this.heroPos.z - h.z);
        if (!h.resolved && Math.abs(d - h.radius) < 0.72) {
          h.resolved = true;
          if (this.heroPos.y > 0.62) {
            this.atb = Math.min(100, this.atb + 28 * this.passives.atbRateMult);
            this.rupture = Math.min(
              100,
              this.rupture + 18 * this.passives.ultGainMult,
            );
            this.assistCharge = Math.min(100, this.assistCharge + 14);
            this.addStyle(20);
            this.sound.weakChime();
            this.onFloatingPop?.({
              text: "SAUT !",
              subtext: "ONDE ÉVITÉE +28 ATB",
              color: "#38bdf8",
              big: true,
              x: 0.34,
              y: 0.42,
            });
            this.statusText = "🦘 SAUT PARFAIT PAR-DESSUS L'ONDE ! +28 ATB & STYLE !";
          } else {
            this.applyBossHitToPlayer(
              18 + this.chapter.id * 5,
              this.heroPos.x,
              this.heroPos.z,
            );
          }
        }
        if (h.radius > 14.5) {
          this.group.remove(h.mesh);
          this.hazards.splice(i, 1);
        }
      }
    }

    // Victory and stagger can clear the hazard list. Wait until iteration is complete.
    if (this.counterPending) {
      this.counterPending = false;
      this.checkBossStaggerAndVictory();
    }

    // Flap Cyber Dragon wings when present!
    this.dragonWings.forEach((w, idx) => {
      const side = idx < 2 ? -1 : 1;
      w.rotation.y = side * (0.28 + Math.sin(time * 3.8 + idx) * 0.24);
    });

    // Boss 3D Animation & Posture
    const targetElev =
      this.outcome === "victory"
        ? -4.5
        : this.staggerTimer > 0
          ? 0.2
          : this.chapter.forms[this.bossForm].elevation;

    this.bossRoot.position.y +=
      (targetElev + Math.sin(time * 2.4) * 0.26 - this.bossRoot.position.y) *
      Math.min(1, dt * 5);

    // Boss turns subtly to face the moving hero!
    const bossYaw = Math.atan2(
      this.heroPos.x - this.bossBasePos.x,
      this.heroPos.z - this.bossBasePos.z,
    );
    this.bossRoot.rotation.y +=
      (bossYaw - this.bossRoot.rotation.y) * Math.min(1, dt * 3);

    if (this.bossAttackAnim > 0) {
      this.bossAttackAnim = Math.max(0, this.bossAttackAnim - dt);
    }
    this.bossCore.rotation.y = time * 1.4;
    this.bossCoreMat.emissiveIntensity =
      this.bossHitFlash > 0 ? 4.5 : 1.9 + Math.sin(time * 4) * 0.35;
    if (this.bossHitFlash > 0) this.bossHitFlash -= dt;

    this.bossHeads.forEach((h, idx) => {
      h.position.y =
        (idx === 1 ? 3.35 : 2.6) + Math.sin(time * 3.1 + idx * 1.7) * 0.24;
      h.rotation.x =
        this.staggerTimer > 0 ? 0.55 : Math.cos(time * 2.2 + idx) * 0.14;
    });

    const shieldRadius =
      this.bossForm === 2 ? 2.1 : this.bossForm === 1 ? 3.9 : 3.3;
    this.bossShields.forEach((plate, i) => {
      const ang =
        time * (this.bossForm === 2 ? 2.4 : 0.9) + (i / 6) * Math.PI * 2;
      plate.position.set(
        Math.cos(ang) * shieldRadius,
        1.8 + (this.bossForm === 1 ? Math.sin(ang * 2) * 0.7 : 0),
        Math.sin(ang) * shieldRadius,
      );
      plate.lookAt(
        this.bossRoot.position.x,
        this.bossRoot.position.y + 1.8,
        this.bossRoot.position.z,
      );
    });
    this.bossAuraRing.rotation.z = time * 1.2;

    // Update active VFX
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.age += dt;
      const t = v.age / v.maxAge;
      if (t >= 1) {
        this.group.remove(v.mesh);
        this.vfxList.splice(i, 1);
        continue;
      }
      if (v.kind === "bolt" && v.vel) {
        v.mesh.position.addScaledVector(v.vel, dt);
      } else if (v.kind === "ring") {
        const s = 1 + t * 6.5;
        v.mesh.scale.set(s, s, 1);
        ((v.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
          1 - t;
      } else if (v.kind === "slash") {
        v.mesh.rotation.z += dt * 11;
        const s = 1 + t * 0.85;
        v.mesh.scale.set(s, s, s);
        ((v.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
          1 - t;
      } else if (v.kind === "beam") {
        ((v.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
          1 - t;
      }
    }

    // Dynamic Action-JRPG Camera tracking both Hero and Boss!
    if (this.camTimer > 0) {
      this.camTimer -= dt;
      if (this.camTimer <= 0) this.camMode = "action";
    }

    // Portrait-adaptive FOV & distance so vertical phones frame Hero + Boss + Shockwaves cleanly!
    const portraitBoost = Math.max(0, 1 - camera.aspect);
    const targetFov = 52 + portraitBoost * 16;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, rawDt * 8);
      camera.updateProjectionMatrix();
    }

    const camTargetPos = new THREE.Vector3(
      this.heroPos.x * 0.72,
      5.6 + portraitBoost * 1.3,
      this.heroPos.z + 9.4 + portraitBoost * 3.6,
    );
    const desiredLook = new THREE.Vector3(
      this.heroPos.x * 0.28,
      2.0 + targetElev * 0.25,
      this.bossBasePos.z * 0.65,
    );

    if (this.camMode === "rupture") {
      const orbit = time * 4.2;
      camTargetPos.set(
        Math.cos(orbit) * (9.5 + portraitBoost * 2.5),
        4.6 + portraitBoost * 0.8,
        this.bossBasePos.z + Math.sin(orbit) * (9.5 + portraitBoost * 2.5),
      );
      desiredLook.copy(this.bossRoot.position).add(new THREE.Vector3(0, 2, 0));
    } else if (this.camMode === "skill") {
      camTargetPos.set(
        this.heroPos.x * 0.5 + 4.8,
        3.8 + portraitBoost * 0.9,
        this.heroPos.z + 5.8 + portraitBoost * 2.6,
      );
      desiredLook.copy(this.bossRoot.position).add(new THREE.Vector3(0, 1.8, 0));
    }

    camera.position.lerp(camTargetPos, Math.min(1, rawDt * 6.5));
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - rawDt * 1.5);
      camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
    }
    this.camLookSmooth.lerp(desiredLook, Math.min(1, rawDt * 8));
    camera.lookAt(this.camLookSmooth);
  }
}

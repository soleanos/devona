import * as THREE from "three";
import { BossChapter, HeroConfig } from "../game/data";
import { CharacterRig, createCharacterRig } from "../world/character";
import { SoundEngine } from "../audio/sound";

export interface CombatSnapshot {
  hp: number;
  maxHp: number;
  bossHp: number;
  bossMaxHp: number;
  atb: number; // 0..100
  rupture: number; // 0..100
  bossForm: number; // 0 | 1 | 2
  bossCharge: number; // 0..100
  guarding: boolean;
  staggered: boolean;
  combo: number;
  statusText: string;
  outcome: "fighting" | "victory" | "defeat";
}

export interface FloatingPop {
  text: string;
  subtext?: string;
  color: string;
  big?: boolean;
  x: number; // normalized 0..1
  y: number;
}

interface ActiveVfx {
  mesh: THREE.Object3D;
  vel?: THREE.Vector3;
  age: number;
  maxAge: number;
  kind: "slash" | "bolt" | "ring" | "beam" | "spark";
  target?: THREE.Vector3;
}

export class CombatArena {
  public readonly group = new THREE.Group();
  private hero: CharacterRig;
  private heroConfig: HeroConfig;
  private chapter: BossChapter;
  private sound: SoundEngine;
  private terminalBoosts: Set<number>;

  // Boss 3D rig
  private bossRoot = new THREE.Group();
  private bossCore: THREE.Mesh;
  private bossCoreMat: THREE.MeshStandardMaterial;
  private bossAuraMat: THREE.MeshBasicMaterial;
  private bossAuraRing: THREE.Mesh;
  private bossHeads: THREE.Group[] = [];
  private bossShields: THREE.Mesh[] = [];
  private bossLight: THREE.PointLight;
  private arenaRings: THREE.Mesh[] = [];
  private shards: THREE.Mesh[] = [];

  // Combat state
  private hp = 120;
  private maxHp = 120;
  private bossHp = 260;
  private bossMaxHp = 260;
  private atb = 100;
  private rupture = 35;
  private bossForm = 0;
  private bossCharge = 0;
  private guarding = false;
  private guardTimer = 0;
  private staggerTimer = 0;
  private combo = 0;
  private outcome: "fighting" | "victory" | "defeat" = "fighting";
  private statusText = "";

  // Animation & Camera director
  private heroBasePos = new THREE.Vector3(-2.6, 0, 5.2);
  private heroCurrentPos = new THREE.Vector3(-2.6, 0, 5.2);
  private bossBasePos = new THREE.Vector3(0.4, 1.4, -4.2);
  private attackAnimTimer = 0;
  private attackMoveKind: 0 | 1 | 2 | 3 = 0;
  private bossAttackAnim = 0;
  private bossHitFlash = 0;
  private camMode: "idle" | "dash" | "ranged" | "shock" | "rupture" | "bossHit" =
    "idle";
  private camTimer = 0;
  private shakeIntensity = 0;
  private vfxList: ActiveVfx[] = [];

  public onFloatingPop?: (pop: FloatingPop) => void;
  public onCutIn?: (label: string, colorHex: string) => void;

  constructor(
    heroConfig: HeroConfig,
    chapter: BossChapter,
    sound: SoundEngine,
    terminalBoosts: Set<number>,
    initialRupture = 35,
  ) {
    this.heroConfig = heroConfig;
    this.chapter = chapter;
    this.sound = sound;
    this.terminalBoosts = terminalBoosts;
    this.maxHp = heroConfig.hp + chapter.id * 25;
    this.hp = this.maxHp;
    this.bossMaxHp = chapter.bossMaxHp;
    this.bossHp = this.bossMaxHp;
    this.rupture = Math.min(100, initialRupture);
    this.bossForm = 0;
    this.statusText = chapter.forms[0].cue;

    // Dramatic Rift Lighting
    const hemi = new THREE.HemisphereLight(0x88b2ff, 0x220828, 0.9);
    this.group.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xeef6ff, 1.6);
    keyLight.position.set(10, 18, 12);
    keyLight.castShadow = true;
    this.group.add(keyLight);

    const crimsonRim = new THREE.DirectionalLight(0xff2a6d, 1.3);
    crimsonRim.position.set(-14, 10, -14);
    this.group.add(crimsonRim);

    // Hexagonal Obsidian Rift Platform
    const plat = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 10.2, 1.2, 6),
      new THREE.MeshStandardMaterial({
        color: 0x0c0e1c,
        roughness: 0.25,
        metalness: 0.65,
      }),
    );
    plat.position.y = -0.6;
    plat.receiveShadow = true;
    this.group.add(plat);

    const hexBorder = new THREE.Mesh(
      new THREE.RingGeometry(10.8, 11.4, 6),
      new THREE.MeshBasicMaterial({
        color: 0xff2a6d,
        side: THREE.DoubleSide,
      }),
    );
    hexBorder.rotation.x = -Math.PI / 2;
    hexBorder.rotation.z = Math.PI / 6;
    hexBorder.position.y = 0.03;
    this.group.add(hexBorder);

    // Floating Abyss Rings & Crystal Shards
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(15 + i * 4.5, 0.1, 8, 48),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xff2a6d : 0x00f5d4,
          transparent: true,
          opacity: 0.35 - i * 0.07,
        }),
      );
      ring.rotation.x = Math.PI / 2 + (i - 1) * 0.2;
      ring.position.y = -3 + i * 4.5;
      this.group.add(ring);
      this.arenaRings.push(ring);
    }

    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x161229,
      emissive: 0x450920,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.7,
    });
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const dist = 14.5 + (i % 3) * 3;
      const shard = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 3.8 + (i % 3) * 1.4, 5),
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

    // Hero Rig
    this.hero = createCharacterRig(
      heroConfig.accentColor,
      heroConfig.secondaryColor,
    );
    this.hero.root.position.copy(this.heroBasePos);
    this.hero.root.rotation.y = Math.atan2(
      this.bossBasePos.x - this.heroBasePos.x,
      this.bossBasePos.z - this.heroBasePos.z,
    );
    this.group.add(this.hero.root);

    // Towering 3D Hydra Boss
    this.bossRoot.position.copy(this.bossBasePos);
    this.group.add(this.bossRoot);

    this.bossCoreMat = new THREE.MeshStandardMaterial({
      color: chapter.forms[0].color,
      emissive: chapter.forms[0].color,
      emissiveIntensity: 1.8,
      roughness: 0.2,
      metalness: 0.7,
    });
    const darkArmorMat = new THREE.MeshStandardMaterial({
      color: 0x2b3054,
      emissive: 0x161233,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.72,
    });

    // Core body
    this.bossCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.55, 1),
      this.bossCoreMat,
    );
    this.bossCore.position.y = 1.6;
    this.bossCore.castShadow = true;
    this.bossRoot.add(this.bossCore);

    const torsoShell = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 3.2, 6),
      darkArmorMat,
    );
    torsoShell.position.y = 1.4;
    torsoShell.rotation.x = Math.PI;
    this.bossRoot.add(torsoShell);

    // 3 Articulated Hydra Heads
    for (let h = 0; h < 3; h++) {
      const headGroup = new THREE.Group();
      const offsetX = (h - 1) * 1.9;
      const offsetY = h === 1 ? 3.2 : 2.55;
      headGroup.position.set(offsetX, offsetY, 0.55);

      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.42, 1.5, 6),
        darkArmorMat,
      );
      neck.position.set(0, -0.65, -0.35);
      neck.rotation.x = 0.45;
      headGroup.add(neck);

      const skull = new THREE.Mesh(
        new THREE.ConeGeometry(0.62, 1.65, 5),
        darkArmorMat,
      );
      skull.rotation.x = Math.PI / 2;
      skull.castShadow = true;
      headGroup.add(skull);

      const jawGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.18, 0.7),
        this.bossCoreMat,
      );
      jawGlow.position.set(0, -0.12, 0.35);
      headGroup.add(jawGlow);

      // Horns
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.9, 4),
          this.bossCoreMat,
        );
        horn.position.set(side * 0.38, 0.35, -0.25);
        horn.rotation.set(-0.5, 0, side * -0.45);
        headGroup.add(horn);
      });

      this.bossRoot.add(headGroup);
      this.bossHeads.push(headGroup);
    }

    // 6 Orbiting Armor / Hexagonal Port Plates
    for (let i = 0; i < 6; i++) {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.7, 0.18, 6),
        darkArmorMat,
      );
      plate.rotation.x = Math.PI / 2;
      const trim = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.05, 6, 6),
        this.bossCoreMat,
      );
      plate.add(trim);
      this.bossRoot.add(plate);
      this.bossShields.push(plate);
    }

    this.bossAuraMat = new THREE.MeshBasicMaterial({
      color: chapter.forms[0].color,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
    });
    this.bossAuraRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.1, 32),
      this.bossAuraMat,
    );
    this.bossAuraRing.rotation.x = -Math.PI / 2;
    this.bossAuraRing.position.set(this.bossBasePos.x, 0.05, this.bossBasePos.z);
    this.group.add(this.bossAuraRing);

    this.bossLight = new THREE.PointLight(chapter.forms[0].color, 10, 18);
    this.bossLight.position.set(0, 3.5, -3.5);
    this.group.add(this.bossLight);
  }

  public getSnapshot(): CombatSnapshot {
    return {
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.maxHp,
      bossHp: Math.max(0, Math.round(this.bossHp)),
      bossMaxHp: this.bossMaxHp,
      atb: Math.min(100, Math.round(this.atb)),
      rupture: Math.min(100, Math.round(this.rupture)),
      bossForm: this.bossForm,
      bossCharge: Math.min(100, Math.round(this.bossCharge)),
      guarding: this.guarding,
      staggered: this.staggerTimer > 0,
      combo: this.combo,
      statusText: this.statusText,
      outcome: this.outcome,
    };
  }

  public triggerGuard() {
    if (this.outcome !== "fighting" || this.guardTimer > 0) return;
    this.guarding = true;
    this.guardTimer = 1.6;
    this.sound.uiClick();
    this.statusText = "GARDE CINÉTIQUE ACTIVE ! (-70% dégâts + Focus)";
  }

  public executeMove(moveIndex: 0 | 1 | 2) {
    if (this.outcome !== "fighting" || this.atb < 100) return;
    this.atb = 0;
    this.guarding = false;
    this.guardTimer = 0;
    this.hero.setWeaponMode(moveIndex);
    this.attackMoveKind = moveIndex;
    this.attackAnimTimer = 0.72;

    const weak = moveIndex === this.bossForm || this.staggerTimer > 0;
    const boosted = this.terminalBoosts.has(moveIndex) ? 1.2 : 1.0;

    let dmg = weak
      ? (44 + this.heroConfig.bonusDmg) * boosted
      : 14 * boosted;
    if (this.staggerTimer > 0) dmg *= 1.3;
    dmg = Math.round(dmg);

    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossHitFlash = 0.25;

    if (moveIndex === 0) {
      this.camMode = "dash";
      this.camTimer = 0.72;
      this.sound.slash(weak);
      this.spawnSlashVfx(this.chapter.moves[0].color);
    } else if (moveIndex === 1) {
      this.camMode = "ranged";
      this.camTimer = 0.75;
      this.sound.arrowVolley(weak);
      this.spawnArrowVolley(this.chapter.moves[1].color);
    } else {
      this.camMode = "shock";
      this.camTimer = 0.78;
      this.sound.shockwave(weak);
      this.spawnShockwave(this.chapter.moves[2].color);
    }

    if (weak) {
      this.combo++;
      this.rupture = Math.min(100, this.rupture + 34);
      this.atb = 35; // "1 MORE!" style bonus ATB charge
      this.shakeIntensity = 0.32;
      if (this.heroConfig.healOnWeak > 0) {
        this.hp = Math.min(this.maxHp, this.hp + this.heroConfig.healOnWeak);
      }
      this.onFloatingPop?.({
        text: `-${dmg}`,
        subtext: "FAILLE !",
        color: this.chapter.moves[moveIndex].colorHex,
        big: true,
        x: 0.54,
        y: 0.32,
      });
      this.statusText = `FAILLE EXPLOITÉE ! ${this.chapter.moves[moveIndex].name} brise la posture !`;
      this.shiftBossForm();
    } else {
      this.combo = 0;
      this.shakeIntensity = 0.12;
      this.onFloatingPop?.({
        text: `-${dmg}`,
        subtext: "RÉSISTÉ",
        color: "#94a3b8",
        x: 0.55,
        y: 0.35,
      });
      this.statusText = `Dévié ! Observe la couleur 3D : ${this.chapter.forms[this.bossForm].cue}`;
      this.bossCharge = Math.min(100, this.bossCharge + 28);
    }

    if (this.bossHp <= 0) {
      this.outcome = "victory";
      this.statusText = this.chapter.victoryLine;
      this.sound.ruptureBoom();
      this.spawnShockwave(0x00f5d4);
      this.spawnShockwave(0xff2a6d);
    }
  }

  public executeRupture() {
    if (this.outcome !== "fighting" || this.rupture < 100) return;
    this.rupture = 0;
    this.atb = 50;
    this.attackMoveKind = 3;
    this.attackAnimTimer = 1.25;
    this.camMode = "rupture";
    this.camTimer = 1.35;
    this.shakeIntensity = 0.55;
    this.staggerTimer = 5.5;
    this.bossCharge = 0;

    const dmg = Math.round(98 + this.heroConfig.bonusDmg * 1.5);
    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossHitFlash = 0.6;
    this.sound.ruptureBoom();

    this.onCutIn?.("RUPTURE TOTALE !", this.heroConfig.accentHex);
    this.spawnRuptureBeams();

    this.onFloatingPop?.({
      text: `-${dmg}`,
      subtext: "CHOC · RUPTURE !",
      color: "#ff2a6d",
      big: true,
      x: 0.52,
      y: 0.28,
    });
    this.statusText = "RUPTURE ! L'Hydre est en CHOC — toutes vos attaques percent sa garde !";

    if (this.bossHp <= 0) {
      this.outcome = "victory";
      this.statusText = this.chapter.victoryLine;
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

  private triggerBossAttack() {
    if (this.outcome !== "fighting") return;
    this.bossCharge = 0;
    this.bossAttackAnim = 0.65;
    this.camMode = "bossHit";
    this.camTimer = 0.6;
    this.shakeIntensity = 0.28;
    this.sound.hitPlayer();

    let rawDmg = 22 + this.chapter.id * 6 - this.heroConfig.damageReduce;
    if (this.guarding) {
      rawDmg = Math.max(4, Math.round(rawDmg * 0.3));
      this.rupture = Math.min(100, this.rupture + 22);
      this.onFloatingPop?.({
        text: `-${rawDmg}`,
        subtext: "PARADE !",
        color: "#00f5d4",
        x: 0.32,
        y: 0.52,
      });
      this.statusText = "Parade parfaite ! +22% Jauge de Rupture !";
    } else {
      rawDmg = Math.max(8, rawDmg);
      this.onFloatingPop?.({
        text: `-${rawDmg}`,
        subtext: "RIPOSTE",
        color: "#ff2a6d",
        x: 0.32,
        y: 0.52,
      });
      this.statusText = `L'Hydre contre-attaque ! ${this.chapter.forms[this.bossForm].cue}`;
    }

    this.hp = Math.max(0, this.hp - rawDmg);
    this.spawnBossBeam();

    if (this.hp <= 0) {
      this.outcome = "defeat";
      this.statusText = "Système surchargé… Réessayez la Faille ou calibrez les terminaux du campus !";
    } else {
      this.shiftBossForm();
    }
  }

  private spawnSlashVfx(color: number) {
    const target = this.bossRoot.position.clone().add(new THREE.Vector3(0, 2, 0));
    for (let i = 0; i < 2; i++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(2.4, 0.14, 8, 28, Math.PI * 1.1),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.95,
        }),
      );
      arc.position.copy(target);
      arc.rotation.set(0.5 * (i === 0 ? 1 : -1), 0.3, i * 1.2 - 0.6);
      this.group.add(arc);
      this.vfxList.push({ mesh: arc, age: 0, maxAge: 0.42, kind: "slash" });
    }
  }

  private spawnArrowVolley(color: number) {
    const start = this.heroCurrentPos.clone().add(new THREE.Vector3(0, 1.5, 0));
    const target = this.bossRoot.position.clone().add(new THREE.Vector3(0, 2.2, 0));
    for (let i = 0; i < 5; i++) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6),
        new THREE.MeshBasicMaterial({ color }),
      );
      bolt.position.copy(start).add(new THREE.Vector3((i - 2) * 0.45, 0.25 * (i % 2), 0));
      bolt.lookAt(target);
      bolt.rotateX(Math.PI / 2);
      this.group.add(bolt);
      const dir = target.clone().sub(bolt.position).normalize().multiplyScalar(28);
      this.vfxList.push({
        mesh: bolt,
        vel: dir,
        age: 0,
        maxAge: 0.48,
        kind: "bolt",
      });
    }
  }

  private spawnShockwave(color: number) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 1.2, 32),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.bossBasePos.x, 0.25, this.bossBasePos.z);
    this.group.add(ring);
    this.vfxList.push({ mesh: ring, age: 0, maxAge: 0.6, kind: "ring" });
  }

  private spawnRuptureBeams() {
    const colors = [0x00f5d4, 0xffc300, 0xff2a6d];
    colors.forEach((col, i) => {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.9, 18, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        }),
      );
      beam.position.set(
        this.bossBasePos.x + (i - 1) * 1.1,
        7.5,
        this.bossBasePos.z,
      );
      this.group.add(beam);
      this.vfxList.push({ mesh: beam, age: 0, maxAge: 0.95, kind: "beam" });
    });
    this.spawnShockwave(0xff2a6d);
  }

  private spawnBossBeam() {
    const start = this.bossRoot.position.clone().add(new THREE.Vector3(0, 2.2, 1));
    const end = this.heroCurrentPos.clone().add(new THREE.Vector3(0, 1.2, 0));
    const mid = start.clone().lerp(end, 0.5);
    const len = start.distanceTo(end);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.45, len, 10),
      new THREE.MeshBasicMaterial({
        color: 0xff1e56,
        transparent: true,
        opacity: 0.9,
      }),
    );
    beam.position.copy(mid);
    beam.lookAt(end);
    beam.rotateX(Math.PI / 2);
    this.group.add(beam);
    this.vfxList.push({ mesh: beam, age: 0, maxAge: 0.45, kind: "beam" });
  }

  public update(dt: number, time: number, camera: THREE.PerspectiveCamera) {
    // Environment animation
    this.arenaRings.forEach((r, i) => {
      r.rotation.z = time * (i % 2 === 0 ? 0.35 : -0.28);
    });
    this.shards.forEach((s, i) => {
      s.position.y += Math.sin(time * 1.3 + i) * dt * 0.4;
      s.rotation.y += dt * 0.25;
    });

    // Combat timers
    if (this.outcome === "fighting") {
      this.atb = Math.min(100, this.atb + dt * 58);

      if (this.guardTimer > 0) {
        this.guardTimer -= dt;
        if (this.guardTimer <= 0) this.guarding = false;
      }

      if (this.staggerTimer > 0) {
        this.staggerTimer -= dt;
      } else {
        const chargeRate = 11.5 + this.chapter.id * 3.5;
        this.bossCharge += dt * chargeRate;
        if (this.bossCharge >= 100) {
          this.triggerBossAttack();
        }
      }
    }

    // Hero dash / attack animation
    let attackPhase = 0;
    if (this.attackAnimTimer > 0) {
      this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
      attackPhase = 1 - this.attackAnimTimer / (this.attackMoveKind === 3 ? 1.25 : 0.72);
      if (this.attackMoveKind === 0) {
        const dashT = Math.sin(attackPhase * Math.PI);
        this.heroCurrentPos.lerpVectors(
          this.heroBasePos,
          this.bossBasePos.clone().add(new THREE.Vector3(-0.8, 0, 2.8)),
          dashT,
        );
      } else {
        this.heroCurrentPos.lerp(this.heroBasePos, dt * 8);
      }
    } else {
      this.heroCurrentPos.lerp(this.heroBasePos, dt * 8);
    }

    this.hero.root.position.copy(this.heroCurrentPos);
    this.hero.updateAnim(dt, time, this.attackMoveKind === 0 && attackPhase > 0 ? 10 : 0, attackPhase, this.guarding);

    // Boss 3D form posture & animation
    const targetElev =
      this.outcome === "victory"
        ? -4.5
        : this.staggerTimer > 0
          ? 0.2
          : this.chapter.forms[this.bossForm].elevation;

    this.bossRoot.position.y +=
      (targetElev + Math.sin(time * 2.4) * 0.28 - this.bossRoot.position.y) *
      Math.min(1, dt * 5);

    if (this.bossAttackAnim > 0) {
      this.bossAttackAnim = Math.max(0, this.bossAttackAnim - dt);
      const lunge = Math.sin((this.bossAttackAnim / 0.65) * Math.PI);
      this.bossRoot.position.z = this.bossBasePos.z + lunge * 2.2;
    } else {
      this.bossRoot.position.z +=
        (this.bossBasePos.z - this.bossRoot.position.z) * Math.min(1, dt * 6);
    }

    this.bossCore.rotation.y = time * 1.4;
    this.bossCore.rotation.x = Math.sin(time * 1.1) * 0.3;

    if (this.bossHitFlash > 0) {
      this.bossHitFlash -= dt;
      this.bossCoreMat.emissiveIntensity = 4.2;
    } else {
      this.bossCoreMat.emissiveIntensity = 1.6 + Math.sin(time * 4) * 0.35;
    }

    // Undulating 3 Hydra heads
    this.bossHeads.forEach((h, idx) => {
      h.position.y =
        (idx === 1 ? 3.2 : 2.55) + Math.sin(time * 3.1 + idx * 1.7) * 0.26;
      h.rotation.y = Math.sin(time * 1.8 + idx * 2.1) * 0.28;
      h.rotation.x =
        this.staggerTimer > 0 ? 0.55 : Math.cos(time * 2.2 + idx) * 0.14;
    });

    // 6 Orbiting armor plates change formation per Boss Form!
    const shieldRadius =
      this.bossForm === 2 ? 2.1 : this.bossForm === 1 ? 3.8 : 3.2;
    this.bossShields.forEach((plate, i) => {
      const ang = time * (this.bossForm === 2 ? 2.4 : 0.9) + (i / 6) * Math.PI * 2;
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
    this.bossLight.position.set(
      this.bossRoot.position.x,
      this.bossRoot.position.y + 2.5,
      this.bossRoot.position.z + 1.5,
    );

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
        const s = 1 + t * 8.5;
        v.mesh.scale.set(s, s, 1);
        ((v.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
          1 - t;
      } else if (v.kind === "slash") {
        v.mesh.rotation.z += dt * 11;
        const s = 1 + t * 0.9;
        v.mesh.scale.set(s, s, s);
        ((v.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
          1 - t;
      } else if (v.kind === "beam") {
        ((v.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
          1 - t;
      }
    }

    // Persona 5 / FF7 Cinematic Camera Director
    if (this.camTimer > 0) {
      this.camTimer -= dt;
      if (this.camTimer <= 0) this.camMode = "idle";
    }

    let camTargetPos = new THREE.Vector3(
      -5.8 + Math.sin(time * 0.55) * 0.7,
      3.6 + Math.cos(time * 0.4) * 0.2,
      12.2,
    );
    let camLook = new THREE.Vector3(0.2, 2.3 + targetElev * 0.3, -3.5);

    if (this.camMode === "dash") {
      camTargetPos.set(4.5, 2.4, 2.0);
      camLook.copy(this.bossRoot.position).add(new THREE.Vector3(0, 1.8, 0));
    } else if (this.camMode === "ranged") {
      camTargetPos.set(-4.2, 1.8, 8.2);
      camLook.copy(this.bossRoot.position).add(new THREE.Vector3(0, 2.4, 0));
    } else if (this.camMode === "shock") {
      camTargetPos.set(0.5, 7.6, 8.5);
      camLook.set(0.2, 1.2, -3.8);
    } else if (this.camMode === "rupture") {
      const orbit = time * 4.5;
      camTargetPos.set(
        Math.cos(orbit) * 8.5,
        4.2,
        this.bossBasePos.z + Math.sin(orbit) * 8.5,
      );
      camLook.copy(this.bossRoot.position).add(new THREE.Vector3(0, 2.0, 0));
    } else if (this.camMode === "bossHit") {
      camTargetPos.set(2.4, 2.6, 7.8);
      camLook.copy(this.heroCurrentPos).add(new THREE.Vector3(0, 1.4, 0));
    }

    camera.position.lerp(camTargetPos, Math.min(1, dt * 6.5));

    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
      camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
    }

    camera.lookAt(camLook);
  }
}

import * as THREE from "three";
import { HeroConfig, TIME_SLOTS, TimeSlot, ZoneId } from "../game/data";
import { CharacterRig, createCharacterRig } from "./character";
import { createCampusFloorTextures } from "./textures";

export interface ZoneInteractable {
  id: string;
  kind: "activity" | "travel" | "dungeon";
  label: string;
  sublabel: string;
  position: THREE.Vector3;
  radius: number;
  accentHex: string;
  targetZone?: ZoneId;
  activityId?: "train" | "class" | "hangout";
}

interface Obstacle {
  x: number;
  z: number;
  r: number;
}

export class CampusWorld {
  public readonly group = new THREE.Group();
  public player: CharacterRig;
  public playerPos = new THREE.Vector3(0, 0, 8);
  public playerYaw = Math.PI;
  public cameraYaw = 0;
  public cameraPitch = 0.34;
  public currentZone: ZoneId = "plaza";

  private zoneGroups: Record<ZoneId, THREE.Group> = {
    plaza: new THREE.Group(),
    school: new THREE.Group(),
    hideout: new THREE.Group(),
  };
  private zoneInteractables: Record<ZoneId, ZoneInteractable[]> = {
    plaza: [],
    school: [],
    hideout: [],
  };
  private zoneObstacles: Record<ZoneId, Obstacle[]> = {
    plaza: [],
    school: [],
    hideout: [],
  };
  private zoneBounds: Record<ZoneId, number> = {
    plaza: 22.8,
    school: 11.2,
    hideout: 11.2,
  };
  private zoneSpawns: Record<ZoneId, THREE.Vector3> = {
    plaza: new THREE.Vector3(0, 0, 8.5),
    school: new THREE.Vector3(0, 0, 7.2),
    hideout: new THREE.Vector3(0, 0, 7.2),
  };

  private sunDir: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private heroLight: THREE.PointLight;
  private animatedSpinners: THREE.Object3D[] = [];
  private portalRings: THREE.Mesh[] = [];
  private npcRigs: CharacterRig[] = [];
  private particles: THREE.Points;

  constructor(hero: HeroConfig) {
    // Shared dynamic lighting (updates with Morning / Afternoon / Evening!)
    this.hemi = new THREE.HemisphereLight(0xbbe6ff, 0x8c6d53, 1.35);
    this.group.add(this.hemi);

    this.sunDir = new THREE.DirectionalLight(0xfff5e4, 2.0);
    this.sunDir.position.set(18, 32, 16);
    this.sunDir.castShadow = true;
    this.sunDir.shadow.mapSize.set(1024, 1024);
    const d = 28;
    this.sunDir.shadow.camera.left = -d;
    this.sunDir.shadow.camera.right = d;
    this.sunDir.shadow.camera.top = d;
    this.sunDir.shadow.camera.bottom = -d;
    this.group.add(this.sunDir);

    const texLoader = new THREE.TextureLoader();

    // Build all 3 3D zones
    this.buildPlaza(texLoader);
    this.buildSchool(texLoader);
    this.buildHideout(texLoader);

    this.group.add(
      this.zoneGroups.plaza,
      this.zoneGroups.school,
      this.zoneGroups.hideout,
    );

    // Floating ambient particles
    const count = 180;
    const posArr = new Float32Array(count * 3);
    const colArr = new Float32Array(count * 3);
    const c1 = new THREE.Color(0x00f5d4);
    const c2 = new THREE.Color(0xfef08a);
    for (let i = 0; i < count; i++) {
      const rad = 2 + Math.random() * 20;
      const a = Math.random() * Math.PI * 2;
      posArr[i * 3] = Math.cos(a) * rad;
      posArr[i * 3 + 1] = 0.5 + Math.random() * 11;
      posArr[i * 3 + 2] = Math.sin(a) * rad;
      const col = Math.random() > 0.45 ? c1 : c2;
      colArr[i * 3] = col.r;
      colArr[i * 3 + 1] = col.g;
      colArr[i * 3 + 2] = col.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
    this.particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        size: 0.18,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
      }),
    );
    this.group.add(this.particles);

    // Player character
    this.player = createCharacterRig(hero.preset);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.group.add(this.player.root);

    this.heroLight = new THREE.PointLight(hero.accentColor, 3.2, 9);
    this.group.add(this.heroLight);

    this.setZone("plaza");
  }

  private buildPlaza(texLoader: THREE.TextureLoader) {
    const g = this.zoneGroups.plaza;
    const obs = this.zoneObstacles.plaza;
    const inter = this.zoneInteractables.plaza;

    // Panoramic b0.webp Academy Dome
    const skyTex = texLoader.load("assets/art/b0.webp");
    skyTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.wrapS = THREE.RepeatWrapping;
    skyTex.repeat.set(2, 1);

    const panorama = new THREE.Mesh(
      new THREE.CylinderGeometry(80, 80, 52, 40, 1, true),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
      }),
    );
    panorama.position.y = 18;
    g.add(panorama);

    const floorTex = createCampusFloorTextures();
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 27, 1, 48),
      new THREE.MeshStandardMaterial({
        map: floorTex.map,
        bumpMap: floorTex.bumpMap,
        bumpScale: 0.08,
        emissive: 0xffffff,
        emissiveMap: floorTex.emissiveMap,
        emissiveIntensity: 0.65,
        roughness: 0.42,
        metalness: 0.18,
      }),
    );
    floor.position.y = -0.5;
    floor.receiveShadow = true;
    g.add(floor);

    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.35,
      metalness: 0.12,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.75,
    });
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0x9a3412,
      emissiveIntensity: 0.25,
      side: THREE.DoubleSide,
    });

    // Central Training Crystal
    const centerBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 2.5, 0.85, 8),
      marbleMat,
    );
    centerBase.position.y = 0.425;
    centerBase.castShadow = true;
    g.add(centerBase);
    obs.push({ x: 0, z: 0, r: 2.7 });

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshStandardMaterial({
        color: 0x00f5d4,
        emissive: 0x00c2ff,
        emissiveIntensity: 1.6,
        roughness: 0.1,
      }),
    );
    crystal.position.y = 2.8;
    g.add(crystal);
    this.animatedSpinners.push(crystal);

    inter.push({
      id: "plaza-train",
      kind: "activity",
      activityId: "train",
      label: "CRISTAL D'ENTRAÎNEMENT",
      sublabel: "S'entraîner (+10 PV & +4 ATQ · Passe le temps)",
      position: new THREE.Vector3(0, 3.2, 0),
      radius: 4.0,
      accentHex: "#00f5d4",
    });

    // Colonnade + Banners + Trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      if (Math.abs(Math.sin(ang)) < 0.28 && Math.cos(ang) < -0.5) continue;
      const px = Math.sin(ang) * 23.2;
      const pz = Math.cos(ang) * 23.2;

      const col = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 9.0, 1.4),
        marbleMat,
      );
      col.position.set(px, 4.5, pz);
      col.lookAt(0, 4.5, 0);
      g.add(col);
      obs.push({ x: px, z: pz, r: 1.3 });

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.4, 1.8),
        goldMat,
      );
      cap.position.set(px, 9.1, pz);
      cap.lookAt(0, 9.1, 0);
      g.add(cap);

      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 3.6),
        bannerMat,
      );
      banner.position.set(Math.sin(ang) * 22.3, 6.0, Math.cos(ang) * 22.3);
      banner.lookAt(0, 6.0, 0);
      g.add(banner);

      if (i % 2 === 0) {
        const tAng = ang + Math.PI / 12;
        const tx = Math.sin(tAng) * 18.2;
        const tz = Math.cos(tAng) * 18.2;
        if (Math.abs(tx) > 5 || tz > -8) {
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.34, 2.4, 7),
            trunkMat,
          );
          trunk.position.set(tx, 1.2, tz);
          g.add(trunk);
          const canopy = new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.6, 1),
            leafMat,
          );
          canopy.position.set(tx, 3.0, tz);
          g.add(canopy);
          obs.push({ x: tx, z: tz, r: 1.4 });
        }
      }
    }

    // West Portal: L'ÉCOLE (Salle de Classe)
    this.addZoneArch(g, -14.5, 0, Math.PI / 2, 0x38bdf8);
    inter.push({
      id: "door-school",
      kind: "travel",
      targetZone: "school",
      label: "🏫 ALLER À L'ÉCOLE",
      sublabel: "Salle de classe · Suivre les cours (+ATQ)",
      position: new THREE.Vector3(-14.5, 3.2, 0),
      radius: 4.2,
      accentHex: "#38bdf8",
    });

    // East Portal: TERRASSE / REPAIRE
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
      emissiveIntensity: 2.5,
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
  }

  private buildSchool(texLoader: THREE.TextureLoader) {
    const g = this.zoneGroups.school;
    const obs = this.zoneObstacles.school;
    const inter = this.zoneInteractables.school;

    // Classroom panoramic backdrop using b1.webp
    const schoolTex = texLoader.load("assets/art/b1.webp");
    schoolTex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 36, 26, 32, 1, true),
      new THREE.MeshBasicMaterial({
        map: schoolTex,
        side: THREE.BackSide,
        fog: false,
      }),
    );
    dome.position.y = 8;
    dome.rotation.y = Math.PI * 0.5;
    g.add(dome);

    // Polished warm wood classroom floor
    const woodFloor = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.8, 22),
      new THREE.MeshStandardMaterial({
        color: 0x8a5a36,
        roughness: 0.32,
        metalness: 0.15,
      }),
    );
    woodFloor.position.y = -0.4;
    woodFloor.receiveShadow = true;
    g.add(woodFloor);

    // Glowing Holographic Chalkboard at front (z = -9.5)
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 4.4, 0.35),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.4,
        metalness: 0.6,
      }),
    );
    boardFrame.position.set(0, 3.2, -9.8);
    g.add(boardFrame);

    const boardScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(10.8, 3.8),
      new THREE.MeshStandardMaterial({
        color: 0x083344,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.85,
      }),
    );
    boardScreen.position.set(0, 3.2, -9.6);
    g.add(boardScreen);

    // Teacher's Desk
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x6b4423,
      roughness: 0.45,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.65,
      roughness: 0.3,
    });
    const teacherDesk = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.05, 1.3),
      deskMat,
    );
    teacherDesk.position.set(0, 0.525, -6.4);
    teacherDesk.castShadow = true;
    g.add(teacherDesk);
    obs.push({ x: 0, z: -6.4, r: 1.7 });

    // Student Desks (2 side columns leaving wide center aisle for easy movement!)
    [-6.2, -3.4, 3.4, 6.2].forEach((dx) => {
      [-2.2, 1.4, 4.8].forEach((dz) => {
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.12, 1.0),
          deskMat,
        );
        top.position.set(dx, 0.9, dz);
        top.castShadow = true;
        g.add(top);

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.85, 0.8),
          metalMat,
        );
        base.position.set(dx, 0.425, dz);
        g.add(base);
        obs.push({ x: dx, z: dz, r: 1.05 });
      });
    });

    // Professeure Strategia standing at the front
    const strategia = createCharacterRig("strategia", true);
    strategia.root.position.set(0, 0, -7.8);
    strategia.root.rotation.y = 0;
    g.add(strategia.root);
    this.npcRigs.push(strategia);

    inter.push({
      id: "school-class",
      kind: "activity",
      activityId: "class",
      label: "📚 SUIVRE LE COURS (STRATEGIA)",
      sublabel: "Augmente ton ATQ (+8) · Passe le temps",
      position: new THREE.Vector3(0, 2.6, -6.4),
      radius: 4.2,
      accentHex: "#00f5d4",
    });

    // Exit door back to Plaza
    this.addZoneArch(g, 0, 10.2, 0, 0xf59e0b);
    inter.push({
      id: "school-exit",
      kind: "travel",
      targetZone: "plaza",
      label: "← RETOUR PLACE CENTRALE",
      sublabel: "Sortir de l'École",
      position: new THREE.Vector3(0, 3.0, 9.6),
      radius: 3.6,
      accentHex: "#f59e0b",
    });
  }

  private buildHideout(texLoader: THREE.TextureLoader) {
    const g = this.zoneGroups.hideout;
    const obs = this.zoneObstacles.hideout;
    const inter = this.zoneInteractables.hideout;

    // Sunset Rooftop Café panorama using b2.webp
    const cafeTex = texLoader.load("assets/art/b2.webp");
    cafeTex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 42, 30, 32, 1, true),
      new THREE.MeshBasicMaterial({
        map: cafeTex,
        side: THREE.BackSide,
        fog: false,
      }),
    );
    dome.position.y = 10;
    dome.rotation.y = Math.PI * 0.5;
    g.add(dome);

    // Warm sunset wooden rooftop terrace floor
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(13, 13.5, 0.8, 24),
      new THREE.MeshStandardMaterial({
        color: 0x7c4a2d,
        roughness: 0.45,
        metalness: 0.1,
      }),
    );
    deck.position.y = -0.4;
    deck.receiveShadow = true;
    g.add(deck);

    // Warm hanging string lights overhead
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = -4; i <= 4; i++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), bulbMat);
      bulb.position.set(i * 2.1, 4.6 - Math.cos(i * 0.35) * 0.4, -2.5);
      g.add(bulb);
    }
    const cafeLight = new THREE.PointLight(0xffb703, 8, 22);
    cafeLight.position.set(0, 4.5, -2);
    g.add(cafeLight);

    // Round Café Tables + Orange Parasols
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21 });
    const parasolMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      side: THREE.DoubleSide,
    });
    const tableCoords = [
      { x: 0, z: -3.2, big: true },
      { x: -6.2, z: -1.5, big: false },
      { x: 6.2, z: -1.5, big: false },
    ];
    tableCoords.forEach((tc) => {
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(tc.big ? 1.5 : 1.0, tc.big ? 1.5 : 1.0, 0.14, 16),
        tableMat,
      );
      top.position.set(tc.x, 1.0, tc.z);
      g.add(top);

      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, 1.0, 8),
        tableMat,
      );
      leg.position.set(tc.x, 0.5, tc.z);
      g.add(leg);

      if (!tc.big) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6),
          tableMat,
        );
        pole.position.set(tc.x, 2.1, tc.z);
        g.add(pole);
        const shade = new THREE.Mesh(
          new THREE.ConeGeometry(2.1, 0.85, 8),
          parasolMat,
        );
        shade.position.set(tc.x, 3.8, tc.z);
        g.add(shade);
      }
      obs.push({ x: tc.x, z: tc.z, r: tc.big ? 1.8 : 1.3 });
    });

    // Holographic Dungeon Map floating on the main Hideout table!
    const holoMap = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: 0xff2a6d,
        emissive: 0xff2a6d,
        emissiveIntensity: 2.2,
      }),
    );
    holoMap.position.set(0, 1.85, -3.2);
    g.add(holoMap);
    this.animatedSpinners.push(holoMap);

    // Nox waiting by the café table
    const nox = createCharacterRig("nox", true);
    nox.root.position.set(-2.6, 0, -4.4);
    nox.root.rotation.y = 0.45;
    g.add(nox.root);
    this.npcRigs.push(nox);

    inter.push({
      id: "hideout-nox",
      kind: "activity",
      activityId: "hangout",
      label: "☕ PASSER DU TEMPS AVEC NOX",
      sublabel: "Lien Social +1 · +20 PV Max & +20% Ultime",
      position: new THREE.Vector3(-2.6, 2.4, -4.4),
      radius: 3.4,
      accentHex: "#ffb703",
    });

    inter.push({
      id: "hideout-dungeon",
      kind: "dungeon",
      label: "🔥 LANCER LE DONJON (RÉUNION)",
      sublabel: "Infiltrer le Palais maintenant !",
      position: new THREE.Vector3(0, 2.6, -3.2),
      radius: 3.4,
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
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const pillarGeo = new THREE.BoxGeometry(0.32, 3.8, 0.32);
    const left = new THREE.Mesh(pillarGeo, mat);
    left.position.set(-1.5, 1.9, 0);
    const right = new THREE.Mesh(pillarGeo, mat);
    right.position.set(1.5, 1.9, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.32, 0.36), mat);
    top.position.set(0, 3.8, 0);
    const veil = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 3.5),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
      }),
    );
    veil.position.set(0, 1.8, 0);
    arch.add(left, right, top, veil);
    arch.position.set(x, 0, z);
    arch.rotation.y = rotY;
    parent.add(arch);
  }

  public setZone(zone: ZoneId) {
    this.currentZone = zone;
    this.zoneGroups.plaza.visible = zone === "plaza";
    this.zoneGroups.school.visible = zone === "school";
    this.zoneGroups.hideout.visible = zone === "hideout";
    this.playerPos.copy(this.zoneSpawns[zone]);
    this.playerYaw = Math.PI;
    this.cameraYaw = 0;
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
  }

  public applyTimeSlot(slot: TimeSlot) {
    const cfg = TIME_SLOTS[slot];
    this.sunDir.intensity = cfg.lightIntensity;
    if (slot === 0) {
      this.sunDir.color.setHex(0xfff5e4);
      this.hemi.color.setHex(0xbbe6ff);
    } else if (slot === 1) {
      this.sunDir.color.setHex(0xffb870);
      this.hemi.color.setHex(0xfde68a);
    } else {
      this.sunDir.color.setHex(0xa5b4fc);
      this.hemi.color.setHex(0x6d28d9);
    }
  }

  public setHero(hero: HeroConfig) {
    this.group.remove(this.player.root);
    this.player = createCharacterRig(hero.preset);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.group.add(this.player.root);
    this.heroLight.color.setHex(hero.accentColor);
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
      s.rotation.y = time * 1.2 + idx;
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
      let y = pAttr.getY(i) + dt * 0.4;
      if (y > 12) y = 0.4;
      pAttr.setY(i, y);
    }
    pAttr.needsUpdate = true;

    if (isTitleMode) {
      // Showcase the selected 3D anime character heroically on the right side of the Title Screen
      this.player.root.position.set(0, 0, 8.5);
      this.player.root.rotation.y = -0.22 + Math.sin(time * 0.5) * 0.22;
      this.player.updateAnim(dt, time, 0);
      camera.position.set(
        -1.2 + Math.sin(time * 0.35) * 0.2,
        1.48 + Math.cos(time * 0.4) * 0.04,
        11.15,
      );
      camera.lookAt(-0.72, 1.15, 8.5);
      this.heroLight.color.setHex(0xfff1e0);
      this.heroLight.intensity = 2.2;
      this.heroLight.position.set(-0.6, 2.2, 10.6);
      return null;
    }
    this.heroLight.intensity = 3.2;

    this.cameraYaw -= input.camTurn * dt * 2.2;

    const mag = Math.hypot(input.moveX, input.moveZ);
    let speed = 0;
    if (mag > 0.05) {
      const nx = input.moveX / Math.max(1, mag);
      const nz = input.moveZ / Math.max(1, mag);
      const maxSpeed = input.sprint ? 11.4 : 7.0;
      speed = maxSpeed * Math.min(1, mag);

      const sin = Math.sin(this.cameraYaw);
      const cos = Math.cos(this.cameraYaw);
      const wx = nx * cos + nz * sin;
      const wz = -nx * sin + nz * cos;

      const nextX = this.playerPos.x + wx * speed * dt;
      const nextZ = this.playerPos.z + wz * speed * dt;

      const bound = this.zoneBounds[this.currentZone];
      const inside =
        this.currentZone === "school"
          ? Math.abs(nextX) < bound && Math.abs(nextZ) < 10.2
          : Math.hypot(nextX, nextZ) < bound;

      if (inside) {
        let blocked = false;
        for (const p of this.zoneObstacles[this.currentZone]) {
          if (Math.hypot(nextX - p.x, nextZ - p.z) < p.r) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          this.playerPos.x = nextX;
          this.playerPos.z = nextZ;
        }
      }

      const targetYaw = Math.atan2(wx, wz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 11);
    }

    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.player.updateAnim(dt, time, speed);
    this.heroLight.position.set(this.playerPos.x, 2.2, this.playerPos.z);

    const camDist = this.currentZone === "plaza" ? 7.4 : 6.2;
    const desiredCamPos = new THREE.Vector3(
      this.playerPos.x +
        Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist,
      this.playerPos.y + 2.0 + Math.sin(this.cameraPitch) * camDist,
      this.playerPos.z +
        Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist,
    );
    camera.position.lerp(desiredCamPos, Math.min(1, dt * 8));
    camera.lookAt(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);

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

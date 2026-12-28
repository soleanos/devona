import * as THREE from "three";
import { CAMPUS_TERMINALS, HeroConfig } from "../game/data";
import { CharacterRig, createCharacterRig } from "./character";
import { createCampusFloorTextures } from "./textures";

export interface CampusInteractable {
  id: string;
  kind: "terminal" | "npc" | "portal";
  label: string;
  sublabel: string;
  position: THREE.Vector3;
  radius: number;
  terminalIndex?: number;
  npcId?: "strategia" | "nox";
  accentHex: string;
}

export class CampusWorld {
  public readonly group = new THREE.Group();
  public player: CharacterRig;
  public playerPos = new THREE.Vector3(0, 0, 9);
  public playerYaw = Math.PI;
  public cameraYaw = 0;
  public cameraPitch = 0.34;
  public interactables: CampusInteractable[] = [];
  public activatedTerminals = new Set<number>();

  private terminalCrystals: THREE.Mesh[] = [];
  private terminalBeams: THREE.Mesh[] = [];
  private npcs: { rig: CharacterRig; baseRot: number }[] = [];
  private portalRings: THREE.Mesh[] = [];
  private skyRings: THREE.Mesh[] = [];
  private particles: THREE.Points;
  private portalLight: THREE.PointLight;
  private heroLight: THREE.PointLight;
  private pillars: { x: number; z: number; r: number }[] = [];

  constructor(hero: HeroConfig) {
    // Sunlit Mediterranean-futuristic lighting matching b0.webp
    const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x8c6d53, 1.35);
    this.group.add(hemi);

    const sunDir = new THREE.DirectionalLight(0xfff5e4, 2.0);
    sunDir.position.set(18, 32, 16);
    sunDir.castShadow = true;
    sunDir.shadow.mapSize.set(1024, 1024);
    sunDir.shadow.camera.near = 2;
    sunDir.shadow.camera.far = 85;
    const d = 28;
    sunDir.shadow.camera.left = -d;
    sunDir.shadow.camera.right = d;
    sunDir.shadow.camera.top = d;
    sunDir.shadow.camera.bottom = -d;
    this.group.add(sunDir);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rimLight.position.set(-18, 12, -24);
    this.group.add(rimLight);

    // Panoramic 3D Horizon Dome using b0.webp
    const texLoader = new THREE.TextureLoader();
    const skyTex = texLoader.load("assets/art/b0.webp");
    skyTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.wrapS = THREE.RepeatWrapping;
    skyTex.repeat.set(2, 1);

    const panorama = new THREE.Mesh(
      new THREE.CylinderGeometry(82, 82, 54, 48, 1, true),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
      }),
    );
    panorama.position.y = 18;
    this.group.add(panorama);

    // Bright sky cap overhead
    const skyCap = new THREE.Mesh(
      new THREE.CircleGeometry(84, 32),
      new THREE.MeshBasicMaterial({
        color: 0x3b82f6,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    skyCap.rotation.x = Math.PI / 2;
    skyCap.position.y = 44.5;
    this.group.add(skyCap);

    // High-res Procedural Compass-Rose Travertine Courtyard Floor
    const floorTex = createCampusFloorTextures();
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex.map,
      bumpMap: floorTex.bumpMap,
      bumpScale: 0.08,
      emissive: 0xffffff,
      emissiveMap: floorTex.emissiveMap,
      emissiveIntensity: 0.75,
      roughness: 0.42,
      metalness: 0.18,
    });
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(26.5, 27.5, 1.0, 48),
      floorMat,
    );
    floor.position.y = -0.5;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Low marble balustrade ring around plaza edge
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
      roughness: 0.6,
      side: THREE.DoubleSide,
    });

    // Central Academy Armillary / Crystal Spire
    const centerBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.7, 0.85, 8),
      marbleMat,
    );
    centerBase.position.y = 0.425;
    centerBase.castShadow = true;
    centerBase.receiveShadow = true;
    this.group.add(centerBase);
    this.pillars.push({ x: 0, z: 0, r: 2.8 });

    const centerTrim = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.09, 8, 32),
      goldMat,
    );
    centerTrim.rotation.x = Math.PI / 2;
    centerTrim.position.y = 0.86;
    this.group.add(centerTrim);

    const centerCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshStandardMaterial({
        color: 0x00f5d4,
        emissive: 0x00c2ff,
        emissiveIntensity: 1.6,
        roughness: 0.1,
        metalness: 0.35,
      }),
    );
    centerCrystal.position.y = 2.85;
    this.group.add(centerCrystal);
    this.terminalCrystals.push(centerCrystal);

    const centerLight = new THREE.PointLight(0x00f5d4, 5, 16);
    centerLight.position.set(0, 3.2, 0);
    this.group.add(centerLight);

    // White Marble Academy Colonnade + Orange Banners + Stylized Trees
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c3d2e,
      roughness: 0.85,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.65,
    });
    const leafMat2 = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.7,
    });

    const pillarCount = 12;
    for (let i = 0; i < pillarCount; i++) {
      const ang = (i / pillarCount) * Math.PI * 2;
      // Leave wide ceremonial opening near the northern Rift portal
      if (Math.abs(Math.sin(ang)) < 0.28 && Math.cos(ang) < -0.5) continue;
      const px = Math.sin(ang) * 23.2;
      const pz = Math.cos(ang) * 23.2;

      const col = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 9.2, 1.45),
        marbleMat,
      );
      col.position.set(px, 4.6, pz);
      col.lookAt(0, 4.6, 0);
      col.castShadow = true;
      col.receiveShadow = true;
      this.group.add(col);
      this.pillars.push({ x: px, z: pz, r: 1.3 });

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.45, 1.85),
        goldMat,
      );
      cap.position.set(px, 9.3, pz);
      cap.lookAt(0, 9.3, 0);
      this.group.add(cap);

      // Hanging Academy Orange Banner (matching b0.webp)
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 3.8),
        bannerMat,
      );
      banner.position.set(
        Math.sin(ang) * 22.3,
        6.2,
        Math.cos(ang) * 22.3,
      );
      banner.lookAt(0, 6.2, 0);
      this.group.add(banner);

      // Stylized Academy trees between alternating pillars
      if (i % 2 === 0) {
        const tAng = ang + Math.PI / pillarCount;
        const tx = Math.sin(tAng) * 18.8;
        const tz = Math.cos(tAng) * 18.8;
        if (!(Math.abs(tx) < 5 && tz < -10)) {
          const planter = new THREE.Mesh(
            new THREE.CylinderGeometry(1.35, 1.45, 0.55, 8),
            marbleMat,
          );
          planter.position.set(tx, 0.275, tz);
          this.group.add(planter);

          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.34, 2.4, 7),
            trunkMat,
          );
          trunk.position.set(tx, 1.5, tz);
          trunk.castShadow = true;
          this.group.add(trunk);

          const c1 = new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.65, 1),
            leafMat,
          );
          c1.position.set(tx, 3.2, tz);
          c1.castShadow = true;
          this.group.add(c1);

          const c2 = new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.2, 1),
            leafMat2,
          );
          c2.position.set(tx + 0.7, 3.6, tz - 0.5);
          this.group.add(c2);
          this.pillars.push({ x: tx, z: tz, r: 1.55 });
        }
      }
    }

    // Giant Celestial Academy Rings floating in the sky (matching b0.webp)
    for (let i = 0; i < 2; i++) {
      const sRing = new THREE.Mesh(
        new THREE.TorusGeometry(20 + i * 9, 0.25, 10, 64),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          emissive: i === 0 ? 0x38bdf8 : 0xf59e0b,
          emissiveIntensity: 0.7,
          roughness: 0.25,
          metalness: 0.6,
        }),
      );
      sRing.position.y = 18 + i * 4.5;
      sRing.rotation.x = Math.PI / 2 + (i === 0 ? 0.22 : -0.16);
      this.group.add(sRing);
      this.skyRings.push(sRing);
    }

    // 3 Interactive Strategy Terminals
    CAMPUS_TERMINALS.forEach((t, idx) => {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 1.05, 1.15, 6),
        marbleMat,
      );
      base.position.set(t.x, 0.575, t.z);
      base.castShadow = true;
      base.receiveShadow = true;
      this.group.add(base);
      this.pillars.push({ x: t.x, z: t.z, r: 1.25 });

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.54, 0),
        new THREE.MeshStandardMaterial({
          color: t.color,
          emissive: t.color,
          emissiveIntensity: 2.0,
          roughness: 0.12,
          metalness: 0.3,
        }),
      );
      crystal.position.set(t.x, 2.05, t.z);
      this.group.add(crystal);
      this.terminalCrystals.push(crystal);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.45, 5.2, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: t.color,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
        }),
      );
      beam.position.set(t.x, 2.6, t.z);
      this.group.add(beam);
      this.terminalBeams.push(beam);

      const tLight = new THREE.PointLight(t.color, 4.5, 10);
      tLight.position.set(t.x, 2.2, t.z);
      this.group.add(tLight);

      this.interactables.push({
        id: `terminal-${idx}`,
        kind: "terminal",
        label: t.name,
        sublabel: "Calibrer la stratégie (+20% ATQ)",
        position: new THREE.Vector3(t.x, 2.6, t.z),
        radius: 3.4,
        terminalIndex: idx,
        accentHex: t.colorHex,
      });
    });

    // NPCs: Professeure Strategia & Nox
    const strategia = createCharacterRig(0x00f5d4, 0x1e3a5f, true);
    strategia.root.position.set(-4.5, 0, -4.5);
    strategia.root.rotation.y = 0.55;
    this.group.add(strategia.root);
    this.npcs.push({ rig: strategia, baseRot: 0.55 });
    this.interactables.push({
      id: "npc-strategia",
      kind: "npc",
      label: "Professeure Strategia",
      sublabel: "Parler · Briefing tactique",
      position: new THREE.Vector3(-4.5, 2.3, -4.5),
      radius: 3.2,
      npcId: "strategia",
      accentHex: "#00f5d4",
    });

    const nox = createCharacterRig(0xffb703, 0x2a1b3d, true);
    nox.root.position.set(5.2, 0, -5.0);
    nox.root.rotation.y = -0.6;
    this.group.add(nox.root);
    this.npcs.push({ rig: nox, baseRot: -0.6 });
    this.interactables.push({
      id: "npc-nox",
      kind: "npc",
      label: "Nox · Promotion 01",
      sublabel: "Parler · Charge de Rupture +50%",
      position: new THREE.Vector3(5.2, 2.3, -5.0),
      radius: 3.2,
      npcId: "nox",
      accentHex: "#ffb703",
    });

    // Northern Rift Portal ("LA FAILLE") tearing open the sunlit Academy
    const portalPos = new THREE.Vector3(0, 3.2, -18.5);
    const portalMat = new THREE.MeshStandardMaterial({
      color: 0xff2a6d,
      emissive: 0xff1e56,
      emissiveIntensity: 2.6,
      roughness: 0.15,
      metalness: 0.7,
    });
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.9 - i * 0.58, 0.14 - i * 0.02, 12, 40),
        portalMat,
      );
      ring.position.copy(portalPos);
      this.group.add(ring);
      this.portalRings.push(ring);
    }

    const vortexCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.25, 32),
      new THREE.MeshBasicMaterial({
        color: 0x2d0626,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    );
    vortexCore.position.copy(portalPos);
    this.group.add(vortexCore);

    this.portalLight = new THREE.PointLight(0xff2a6d, 14, 24);
    this.portalLight.position.set(0, 3.5, -17.0);
    this.group.add(this.portalLight);

    this.interactables.push({
      id: "portal-faille",
      kind: "portal",
      label: "ENTRER DANS LA FAILLE",
      sublabel: "Lancer le combat 3D contre le Boss",
      position: new THREE.Vector3(0, 3.4, -18.0),
      radius: 4.8,
      accentHex: "#ff2a6d",
    });

    // Floating sunlit pollen / cyan data-mote particles
    const count = 240;
    const posArr = new Float32Array(count * 3);
    const colArr = new Float32Array(count * 3);
    const c1 = new THREE.Color(0x00f5d4);
    const c2 = new THREE.Color(0xfef08a);
    for (let i = 0; i < count; i++) {
      const rad = 3 + Math.random() * 25;
      const a = Math.random() * Math.PI * 2;
      posArr[i * 3] = Math.cos(a) * rad;
      posArr[i * 3 + 1] = 0.5 + Math.random() * 14;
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
        size: 0.2,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
      }),
    );
    this.group.add(this.particles);

    // Player character
    this.player = createCharacterRig(hero.accentColor, hero.secondaryColor);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.group.add(this.player.root);

    this.heroLight = new THREE.PointLight(hero.accentColor, 3.5, 9);
    this.group.add(this.heroLight);
  }

  public setHero(hero: HeroConfig) {
    this.group.remove(this.player.root);
    this.player = createCharacterRig(hero.accentColor, hero.secondaryColor);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.group.add(this.player.root);
    this.heroLight.color.setHex(hero.accentColor);
  }

  public markTerminalActivated(index: number) {
    this.activatedTerminals.add(index);
    const beam = this.terminalBeams[index];
    if (beam) {
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.55;
      beam.scale.set(1.4, 1.5, 1.4);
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
  ): CampusInteractable | null {
    this.terminalCrystals.forEach((c, idx) => {
      c.rotation.y = time * (idx === 0 ? 0.6 : 1.5) + idx;
      c.position.y = (idx === 0 ? 2.85 : 2.05) + Math.sin(time * 2.3 + idx) * 0.16;
    });

    this.portalRings.forEach((r, idx) => {
      r.rotation.z = time * (idx % 2 === 0 ? 1.2 : -1.6);
      r.rotation.x = Math.sin(time * 0.9 + idx) * 0.25;
      r.rotation.y = Math.cos(time * 0.8 + idx) * 0.22;
    });
    this.portalLight.intensity = 12 + Math.sin(time * 4.5) * 3.5;

    this.skyRings.forEach((r, idx) => {
      r.rotation.z = time * (idx % 2 === 0 ? 0.09 : -0.07);
    });

    const pAttr = this.particles.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    for (let i = 0; i < pAttr.count; i++) {
      let y = pAttr.getY(i) + dt * 0.45;
      if (y > 14.5) y = 0.4;
      pAttr.setY(i, y);
    }
    pAttr.needsUpdate = true;

    this.npcs.forEach((n, i) => {
      n.rig.updateAnim(dt, time + i * 1.3, 0);
    });

    if (isTitleMode) {
      const angle = time * 0.16;
      camera.position.set(
        Math.sin(angle) * 14.5,
        5.8 + Math.sin(time * 0.3) * 0.7,
        Math.cos(angle) * 14.5 + 3,
      );
      camera.lookAt(0, 2.3, -4);
      this.player.updateAnim(dt, time, 0);
      this.heroLight.position.set(this.playerPos.x, 2.0, this.playerPos.z);
      return null;
    }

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

      const dist = Math.hypot(nextX, nextZ);
      if (dist < 23.0) {
        let blocked = false;
        for (const p of this.pillars) {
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

    const camDist = 7.4;
    const desiredCamPos = new THREE.Vector3(
      this.playerPos.x +
        Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist,
      this.playerPos.y + 2.1 + Math.sin(this.cameraPitch) * camDist,
      this.playerPos.z +
        Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist,
    );
    camera.position.lerp(desiredCamPos, Math.min(1, dt * 8));
    camera.lookAt(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z);

    let closest: CampusInteractable | null = null;
    let bestDist = Infinity;
    for (const item of this.interactables) {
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

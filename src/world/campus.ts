import * as THREE from "three";
import { CAMPUS_TERMINALS, HeroConfig } from "../game/data";
import { CharacterRig, createCharacterRig } from "./character";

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
    // Ambient & twilight directional lighting
    const hemi = new THREE.HemisphereLight(0x7cc6ff, 0x151326, 0.95);
    this.group.add(hemi);

    const moonDir = new THREE.DirectionalLight(0xd9e8ff, 1.5);
    moonDir.position.set(16, 28, 14);
    moonDir.castShadow = true;
    moonDir.shadow.mapSize.set(1024, 1024);
    moonDir.shadow.camera.near = 2;
    moonDir.shadow.camera.far = 80;
    const d = 28;
    moonDir.shadow.camera.left = -d;
    moonDir.shadow.camera.right = d;
    moonDir.shadow.camera.top = d;
    moonDir.shadow.camera.bottom = -d;
    this.group.add(moonDir);

    const rimLight = new THREE.DirectionalLight(0xff2a6d, 0.85);
    rimLight.position.set(-18, 12, -24);
    this.group.add(rimLight);

    // Main courtyard floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0e1322,
      roughness: 0.28,
      metalness: 0.55,
    });
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 27, 0.8, 32),
      floorMat,
    );
    floor.position.y = -0.4;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Glowing geometric grid & energy conduits on floor
    const ringRadii = [4.5, 11.5, 19.5, 25.2];
    ringRadii.forEach((r, idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.08, r + 0.08, 64),
        new THREE.MeshBasicMaterial({
          color: idx === 3 ? 0xff2a6d : 0x00f5d4,
          transparent: true,
          opacity: idx === 3 ? 0.65 : 0.35,
          side: THREE.DoubleSide,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      this.group.add(ring);
    });

    // Radial light strips leading to the portal & terminals
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 22),
        new THREE.MeshBasicMaterial({
          color: i === 4 ? 0xff2a6d : 0x00f5d4,
          transparent: true,
          opacity: i === 4 ? 0.6 : 0.22,
          side: THREE.DoubleSide,
        }),
      );
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = ang;
      strip.position.set(Math.sin(ang) * 13, 0.025, Math.cos(ang) * 13);
      this.group.add(strip);
    }

    // Central Academy Monolith / Crystal Fountain
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x161d33,
      roughness: 0.35,
      metalness: 0.6,
    });
    const centerBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.6, 0.8, 6),
      pedestalMat,
    );
    centerBase.position.y = 0.4;
    centerBase.castShadow = true;
    centerBase.receiveShadow = true;
    this.group.add(centerBase);
    this.pillars.push({ x: 0, z: 0, r: 2.8 });

    const centerCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({
        color: 0x00f5d4,
        emissive: 0x00c2ff,
        emissiveIntensity: 1.4,
        roughness: 0.12,
        metalness: 0.4,
      }),
    );
    centerCrystal.position.y = 2.8;
    this.group.add(centerCrystal);
    this.terminalCrystals.push(centerCrystal);

    const centerLight = new THREE.PointLight(0x00f5d4, 6, 16);
    centerLight.position.set(0, 3.2, 0);
    this.group.add(centerLight);

    // Monumental Academy Colonnade & Neon Arches
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x12182b,
      roughness: 0.4,
      metalness: 0.5,
    });
    const pillarCount = 12;
    for (let i = 0; i < pillarCount; i++) {
      const ang = (i / pillarCount) * Math.PI * 2;
      // Leave wide ceremonial opening near the northern portal
      if (Math.abs(Math.sin(ang)) < 0.25 && Math.cos(ang) < -0.5) continue;
      const px = Math.sin(ang) * 23.2;
      const pz = Math.cos(ang) * 23.2;

      const col = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 9.5, 1.4),
        pillarMat,
      );
      col.position.set(px, 4.75, pz);
      col.lookAt(0, 4.75, 0);
      col.castShadow = true;
      col.receiveShadow = true;
      this.group.add(col);
      this.pillars.push({ x: px, z: pz, r: 1.2 });

      const neon = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 7.6, 0.16),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x00f5d4 : 0xff2a6d,
        }),
      );
      neon.position.set(
        Math.sin(ang) * 22.4,
        4.6,
        Math.cos(ang) * 22.4,
      );
      this.group.add(neon);
    }

    // Floating holographic rings in the night sky
    for (let i = 0; i < 3; i++) {
      const sRing = new THREE.Mesh(
        new THREE.TorusGeometry(13 + i * 6.5, 0.08, 8, 64),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0xff2a6d : 0x00f5d4,
          transparent: true,
          opacity: 0.32 - i * 0.06,
        }),
      );
      sRing.position.y = 14 + i * 3.5;
      sRing.rotation.x = Math.PI / 2 + (i - 1) * 0.12;
      this.group.add(sRing);
      this.skyRings.push(sRing);
    }

    // 3 Interactive Strategy Terminals
    CAMPUS_TERMINALS.forEach((t, idx) => {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 1.05, 1.15, 6),
        pedestalMat,
      );
      base.position.set(t.x, 0.575, t.z);
      base.castShadow = true;
      base.receiveShadow = true;
      this.group.add(base);
      this.pillars.push({ x: t.x, z: t.z, r: 1.2 });

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.5, 0),
        new THREE.MeshStandardMaterial({
          color: t.color,
          emissive: t.color,
          emissiveIntensity: 1.6,
          roughness: 0.15,
          metalness: 0.4,
        }),
      );
      crystal.position.set(t.x, 2.05, t.z);
      this.group.add(crystal);
      this.terminalCrystals.push(crystal);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.42, 4.5, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: t.color,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
        }),
      );
      beam.position.set(t.x, 2.4, t.z);
      this.group.add(beam);
      this.terminalBeams.push(beam);

      const tLight = new THREE.PointLight(t.color, 3.5, 9);
      tLight.position.set(t.x, 2.2, t.z);
      this.group.add(tLight);

      this.interactables.push({
        id: `terminal-${idx}`,
        kind: "terminal",
        label: t.name,
        sublabel: "Calibrer la stratégie (+20% ATQ)",
        position: new THREE.Vector3(t.x, 2.5, t.z),
        radius: 3.2,
        terminalIndex: idx,
        accentHex: t.colorHex,
      });
    });

    // NPCs: Professeure Strategia & Nox
    const strategia = createCharacterRig(0x00f5d4, 0x1c2541, true);
    strategia.root.position.set(-4.5, 0, -4.5);
    strategia.root.rotation.y = 0.55;
    this.group.add(strategia.root);
    this.npcs.push({ rig: strategia, baseRot: 0.55 });
    this.interactables.push({
      id: "npc-strategia",
      kind: "npc",
      label: "Professeure Strategia",
      sublabel: "Parler · Briefing tactique & soin",
      position: new THREE.Vector3(-4.5, 2.3, -4.5),
      radius: 3.0,
      npcId: "strategia",
      accentHex: "#00f5d4",
    });

    const nox = createCharacterRig(0xffb703, 0x24192e, true);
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
      radius: 3.0,
      npcId: "nox",
      accentHex: "#ffb703",
    });

    // Northern Rift Portal ("LA FAILLE")
    const portalPos = new THREE.Vector3(0, 3.2, -18.5);
    const portalMat = new THREE.MeshStandardMaterial({
      color: 0xff2a6d,
      emissive: 0xff1e56,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.7,
    });
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.8 - i * 0.55, 0.12 - i * 0.02, 12, 40),
        portalMat,
      );
      ring.position.copy(portalPos);
      this.group.add(ring);
      this.portalRings.push(ring);
    }

    const vortexCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.15, 32),
      new THREE.MeshBasicMaterial({
        color: 0x450920,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    vortexCore.position.copy(portalPos);
    this.group.add(vortexCore);

    this.portalLight = new THREE.PointLight(0xff2a6d, 12, 22);
    this.portalLight.position.set(0, 3.5, -17.2);
    this.group.add(this.portalLight);

    this.interactables.push({
      id: "portal-faille",
      kind: "portal",
      label: "ENTRER DANS LA FAILLE",
      sublabel: "Lancer le combat 3D contre le Boss",
      position: new THREE.Vector3(0, 3.4, -18.0),
      radius: 4.5,
      accentHex: "#ff2a6d",
    });

    // Atmospheric data-ember / cherry-blossom particles
    const count = 260;
    const posArr = new Float32Array(count * 3);
    const colArr = new Float32Array(count * 3);
    const c1 = new THREE.Color(0x00f5d4);
    const c2 = new THREE.Color(0xff2a6d);
    for (let i = 0; i < count; i++) {
      const rad = 3 + Math.random() * 26;
      const a = Math.random() * Math.PI * 2;
      posArr[i * 3] = Math.cos(a) * rad;
      posArr[i * 3 + 1] = 0.4 + Math.random() * 14;
      posArr[i * 3 + 2] = Math.sin(a) * rad;
      const col = Math.random() > 0.35 ? c1 : c2;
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
        opacity: 0.85,
      }),
    );
    this.group.add(this.particles);

    // Player character
    this.player = createCharacterRig(hero.accentColor, hero.secondaryColor);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.group.add(this.player.root);

    this.heroLight = new THREE.PointLight(hero.accentColor, 3.2, 8);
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
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.5;
      beam.scale.set(1.35, 1.5, 1.35);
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
    // Animate environment
    this.terminalCrystals.forEach((c, idx) => {
      c.rotation.y = time * (idx === 0 ? 0.6 : 1.4) + idx;
      c.position.y = (idx === 0 ? 2.8 : 2.05) + Math.sin(time * 2.3 + idx) * 0.16;
    });

    this.portalRings.forEach((r, idx) => {
      r.rotation.z = time * (idx % 2 === 0 ? 1.1 : -1.5);
      r.rotation.x = Math.sin(time * 0.9 + idx) * 0.25;
      r.rotation.y = Math.cos(time * 0.8 + idx) * 0.22;
    });
    this.portalLight.intensity = 10 + Math.sin(time * 4.5) * 3;

    this.skyRings.forEach((r, idx) => {
      r.rotation.z = time * (idx % 2 === 0 ? 0.12 : -0.09);
    });

    const pAttr = this.particles.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    for (let i = 0; i < pAttr.count; i++) {
      let y = pAttr.getY(i) + dt * 0.45;
      if (y > 14.5) y = 0.3;
      pAttr.setY(i, y);
    }
    pAttr.needsUpdate = true;

    this.npcs.forEach((n, i) => {
      n.rig.updateAnim(dt, time + i * 1.3, 0);
    });

    if (isTitleMode) {
      // Sweeping PS5-style title camera around the hero & courtyard
      const angle = time * 0.18;
      camera.position.set(
        Math.sin(angle) * 14,
        5.5 + Math.sin(time * 0.3) * 0.8,
        Math.cos(angle) * 14 + 3,
      );
      camera.lookAt(0, 2.2, -4);
      this.player.updateAnim(dt, time, 0);
      this.heroLight.position.set(
        this.playerPos.x,
        2.0,
        this.playerPos.z,
      );
      return null;
    }

    // Camera yaw turn
    this.cameraYaw -= input.camTurn * dt * 2.2;

    // Movement relative to camera yaw
    const mag = Math.hypot(input.moveX, input.moveZ);
    let speed = 0;
    if (mag > 0.05) {
      const nx = input.moveX / Math.max(1, mag);
      const nz = input.moveZ / Math.max(1, mag);
      const maxSpeed = input.sprint ? 11.2 : 6.8;
      speed = maxSpeed * Math.min(1, mag);

      const sin = Math.sin(this.cameraYaw);
      const cos = Math.cos(this.cameraYaw);
      const wx = nx * cos + nz * sin;
      const wz = -nx * sin + nz * cos;

      const nextX = this.playerPos.x + wx * speed * dt;
      const nextZ = this.playerPos.z + wz * speed * dt;

      // Courtyard circular boundary
      const dist = Math.hypot(nextX, nextZ);
      if (dist < 22.8) {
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

      // Smoothly rotate character toward movement direction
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

    // Smooth 3rd-person orbit camera
    const camDist = 7.4;
    const desiredCamPos = new THREE.Vector3(
      this.playerPos.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist,
      this.playerPos.y + 2.1 + Math.sin(this.cameraPitch) * camDist,
      this.playerPos.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist,
    );
    camera.position.lerp(desiredCamPos, Math.min(1, dt * 8));
    const lookTarget = new THREE.Vector3(
      this.playerPos.x,
      this.playerPos.y + 1.6,
      this.playerPos.z,
    );
    camera.lookAt(lookTarget);

    // Detect closest interactable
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

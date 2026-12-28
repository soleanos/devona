import * as THREE from "three";
import { CharacterPresetId } from "../game/data";

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponGroup: THREE.Group;
  auraRing: THREE.Mesh;
  setWeaponMode: (mode: 0 | 1 | 2) => void;
  updateAnim: (
    dt: number,
    time: number,
    speed: number,
    attackPhase?: number,
    guarding?: boolean,
  ) => void;
}

interface PresetSpec {
  skin: string;
  skinHex: number;
  hairHex: number;
  hairShadowHex: number;
  hairHighlightHex?: number;
  eyeColor: string;
  eyeSecondary: string;
  browColor: string;
  jacketHex: number;
  jacketInnerHex: number;
  shirtHex: number;
  trimHex: number;
  pantsHex: number;
  bootsHex: number;
  accentHex: number;
  scarfHex?: number;
  build: "slim" | "athletic" | "heroic";
  heightScale: number;
  skirt?: boolean;
  glasses?: "round" | "cateye";
  smileStyle: "smirk" | "confident" | "gentle" | "grin";
}

const PRESETS: Record<CharacterPresetId, PresetSpec> = {
  kai: {
    skin: "#fce0c8",
    skinHex: 0xfce0c8,
    hairHex: 0x1e2550,
    hairShadowHex: 0x131736,
    hairHighlightHex: 0x24ecff,
    eyeColor: "#00c8e8",
    eyeSecondary: "#0e4d7a",
    browColor: "#161c3d",
    jacketHex: 0x1f3260,
    jacketInnerHex: 0x131e3b,
    shirtHex: 0x172038,
    trimHex: 0xf8f3e6,
    pantsHex: 0x192033,
    bootsHex: 0x20273b,
    accentHex: 0x00f5d4,
    scarfHex: 0xe6392e,
    build: "athletic",
    heightScale: 1.0,
    smileStyle: "smirk",
  },
  soren: {
    skin: "#c68152",
    skinHex: 0xc68152,
    hairHex: 0xedf0f5,
    hairShadowHex: 0xc2cbd6,
    hairHighlightHex: 0xffffff,
    eyeColor: "#7c94b8",
    eyeSecondary: "#334155",
    browColor: "#3e2e26",
    jacketHex: 0x1d2945,
    jacketInnerHex: 0x11182b,
    shirtHex: 0x131b2e,
    trimHex: 0xf5c851,
    pantsHex: 0x1a2236,
    bootsHex: 0x2c3957,
    accentHex: 0x38bdf8,
    build: "heroic",
    heightScale: 1.07,
    smileStyle: "confident",
  },
  mina: {
    skin: "#ca885b",
    skinHex: 0xca885b,
    hairHex: 0xf786a8,
    hairShadowHex: 0xd65c82,
    hairHighlightHex: 0xffb8cf,
    eyeColor: "#28b878",
    eyeSecondary: "#135c3d",
    browColor: "#8a3e54",
    jacketHex: 0xf7f4eb,
    jacketInnerHex: 0xd9d4c7,
    shirtHex: 0x1c2540,
    trimHex: 0xf5c851,
    pantsHex: 0x1c243d,
    bootsHex: 0x262e47,
    accentHex: 0x34d399,
    build: "slim",
    heightScale: 0.98,
    skirt: true,
    glasses: "round",
    smileStyle: "gentle",
  },
  strategia: {
    skin: "#fce0c8",
    skinHex: 0xfce0c8,
    hairHex: 0xc93e24,
    hairShadowHex: 0x8f2715,
    hairHighlightHex: 0xeb6440,
    eyeColor: "#d9821e",
    eyeSecondary: "#6e3809",
    browColor: "#7c2214",
    jacketHex: 0x1e3261,
    jacketInnerHex: 0x132040,
    shirtHex: 0xffffff,
    trimHex: 0xf5c851,
    pantsHex: 0x172447,
    bootsHex: 0x1f263b,
    accentHex: 0xf97316,
    build: "slim",
    heightScale: 1.03,
    skirt: true,
    glasses: "cateye",
    smileStyle: "confident",
  },
  nox: {
    skin: "#f6caa7",
    skinHex: 0xf6caa7,
    hairHex: 0xf2c25e,
    hairShadowHex: 0xc48e31,
    hairHighlightHex: 0xffe494,
    eyeColor: "#e68a19",
    eyeSecondary: "#783f04",
    browColor: "#7c5821",
    jacketHex: 0x1c2640,
    jacketInnerHex: 0xf97316,
    shirtHex: 0xffffff,
    trimHex: 0xf97316,
    pantsHex: 0x1b2033,
    bootsHex: 0x283047,
    accentHex: 0xff9f1c,
    build: "athletic",
    heightScale: 1.04,
    smileStyle: "grin",
  },
};

// Crisp bright anime cel-shading gradient (warm bright lit band + clean mid shadow, never muddy black)
let cachedGradientMap: THREE.DataTexture | null = null;
function getToonGradient(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const data = new Uint8Array([
    158, 158, 168, 255,
    218, 218, 224, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

const outlineMat = new THREE.MeshBasicMaterial({
  color: 0x111528,
  side: THREE.BackSide,
});

function makeToonMat(
  color: number,
  opts?: {
    emissive?: number;
    emissiveIntensity?: number;
    side?: THREE.Side;
    map?: THREE.Texture;
  },
) {
  return new THREE.MeshToonMaterial({
    color: opts?.map ? 0xffffff : color,
    map: opts?.map ?? null,
    gradientMap: getToonGradient(),
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    side: opts?.side ?? THREE.FrontSide,
  });
}

// Only apply inverted-hull outline on CLOSED meshes so inner backfaces never occlude features!
function addOutline(mesh: THREE.Mesh, thickness = 1.035) {
  const out = new THREE.Mesh(mesh.geometry, outlineMat);
  out.scale.setScalar(thickness);
  mesh.add(out);
  return mesh;
}

/**
 * Builds a tapered curved anime hair strand along a 3D spline with pointed tip!
 */
function createCurvedStrand(
  points: [number, number, number][],
  baseRadius: number,
  mat: THREE.Material,
  radialSegments = 6,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
  );
  const tubularSegments = 12;
  const geo = new THREE.TubeGeometry(
    curve,
    tubularSegments,
    baseRadius,
    radialSegments,
    false,
  );
  // Taper radius smoothly from root to sharp anime point!
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    // Swell slightly near root, taper sharply to tip
    const scale =
      t < 0.25 ? 0.75 + t : Math.max(0.06, Math.pow(1 - (t - 0.25) / 0.75, 1.35));
    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j;
      v.fromBufferAttribute(pos, idx);
      v.sub(center).multiplyScalar(scale).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Paints a crisp, vibrant Persona 5 style anime face onto a 512x512 canvas
 * applied directly to a sculpted curved face visor/mask blended seamlessly into the skin head.
 */
function createAnimeFacePlateTexture(spec: PresetSpec): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, s, s);

  const cx = s * 0.5;
  const cy = s * 0.54;

  // Soft anime blush cheeks
  [-1, 1].forEach((side) => {
    const bx = cx + side * 126;
    const by = cy + 68;
    const g = ctx.createRadialGradient(bx, by, 8, bx, by, 54);
    g.addColorStop(0, "rgba(255, 100, 120, 0.36)");
    g.addColorStop(1, "rgba(255, 100, 120, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, 54, 0, Math.PI * 2);
    ctx.fill();
  });

  // Big bold Persona 5 style anime eyes
  const drawEye = (side: -1 | 1) => {
    const ex = cx + side * 108;
    const ey = cy - 4;
    ctx.save();
    ctx.translate(ex, ey);

    // Crisp white sclera with sharp anime cut
    ctx.beginPath();
    ctx.moveTo(-64 * side, 4);
    ctx.quadraticCurveTo(0, -52, 68 * side, -16);
    ctx.quadraticCurveTo(50 * side, 44, -6 * side, 44);
    ctx.quadraticCurveTo(-52 * side, 42, -64 * side, 4);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    // Rich vertical gradient iris
    ctx.save();
    ctx.clip();
    const irisGrad = ctx.createLinearGradient(0, -38, 0, 42);
    irisGrad.addColorStop(0, "#080d1f");
    irisGrad.addColorStop(0.28, spec.eyeSecondary);
    irisGrad.addColorStop(0.68, spec.eyeColor);
    irisGrad.addColorStop(1, "#ccffff");
    ctx.beginPath();
    ctx.ellipse(side * -4, 4, 38, 40, 0, 0, Math.PI * 2);
    ctx.fillStyle = irisGrad;
    ctx.fill();

    // Deep pupil
    ctx.beginPath();
    ctx.ellipse(side * -4, 6, 15, 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#060916";
    ctx.fill();

    // Dual crisp anime specular highlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-16, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(15, 18, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bold Persona-style upper eyelash wing
    ctx.strokeStyle = "#0c1020";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-66 * side, 4);
    ctx.quadraticCurveTo(0, -56, 74 * side, -22);
    ctx.stroke();

    // Eyelid crease line
    ctx.strokeStyle = "rgba(25, 18, 25, 0.7)";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-46 * side, -46);
    ctx.quadraticCurveTo(0, -70, 50 * side, -42);
    ctx.stroke();

    // Lower lash line
    ctx.strokeStyle = "#161b30";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-36 * side, 42);
    ctx.quadraticCurveTo(0, 48, 42 * side, 36);
    ctx.stroke();

    // Expressive bold eyebrow
    ctx.strokeStyle = spec.browColor;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-62 * side, -72);
    ctx.quadraticCurveTo(0, -90, 64 * side, -64);
    ctx.stroke();

    ctx.restore();
  };

  drawEye(-1);
  drawEye(1);

  // Clean anime nose shadow
  ctx.fillStyle = "rgba(85, 42, 28, 0.55)";
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy + 44);
  ctx.lineTo(cx + 12, cy + 72);
  ctx.lineTo(cx - 5, cy + 74);
  ctx.closePath();
  ctx.fill();

  // Confident crisp anime mouth
  ctx.strokeStyle = "#221010";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  if (spec.smileStyle === "grin") {
    ctx.beginPath();
    ctx.moveTo(cx - 54, cy + 114);
    ctx.quadraticCurveTo(cx, cy + 148, cx + 56, cy + 110);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.stroke();
  } else if (spec.smileStyle === "smirk") {
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + 122);
    ctx.quadraticCurveTo(cx + 12, cy + 134, cx + 48, cy + 110);
    ctx.stroke();
  } else if (spec.smileStyle === "gentle") {
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 118);
    ctx.quadraticCurveTo(cx, cy + 138, cx + 34, cy + 118);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy + 120);
    ctx.quadraticCurveTo(cx, cy + 134, cx + 44, cy + 114);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds an anatomical anime head (rounded cranium + tapered cheeks + refined chin) using LatheGeometry!
 */
function createAnimeHeadGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.215), // refined chin tip
    new THREE.Vector2(0.055, -0.198), // jawline
    new THREE.Vector2(0.118, -0.155), // lower cheek
    new THREE.Vector2(0.172, -0.085), // mid cheek
    new THREE.Vector2(0.198, 0.0), // eye level
    new THREE.Vector2(0.204, 0.08), // forehead
    new THREE.Vector2(0.188, 0.155), // upper cranium
    new THREE.Vector2(0.13, 0.212),
    new THREE.Vector2(0.0, 0.232), // top crown
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  // Slightly elongate front-to-back for genuine anime profile
  geo.scale(0.96, 1.0, 1.02);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a contoured humanoid torso (athletic chest -> slim waist -> hips) via LatheGeometry!
 */
function createContouredTorsoGeometry(build: PresetSpec["build"]): THREE.LatheGeometry {
  const s = build === "heroic" ? 1.18 : build === "slim" ? 0.88 : 1.0;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.145 * s, 0.02), // hip base
    new THREE.Vector2(0.155 * s, 0.08), // hips
    new THREE.Vector2(0.132 * s, 0.19), // tapered waist
    new THREE.Vector2(0.168 * s, 0.34), // ribcage
    new THREE.Vector2(0.215 * s, 0.48), // broad shoulders / chest
    new THREE.Vector2(0.18 * s, 0.56), // clavicles
    new THREE.Vector2(0.075, 0.6), // collar base
    new THREE.Vector2(0.0, 0.6),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.12, 1.0, 0.68); // wider shoulders, flatter front/back like real anime human!
  geo.computeVertexNormals();
  return geo;
}

function addSculptedHair(
  head: THREE.Group,
  preset: CharacterPresetId,
  spec: PresetSpec,
) {
  const hairMat = makeToonMat(spec.hairHex);
  const hiMat = makeToonMat(spec.hairHighlightHex ?? spec.hairHex, {
    emissive: preset === "kai" ? 0x00d9ff : 0x000000,
    emissiveIntensity: preset === "kai" ? 0.45 : 0,
  });
  const goldMat = makeToonMat(0xf5c851, {
    emissive: 0xd97706,
    emissiveIntensity: 0.2,
  });

  // Closed upper hair volume dome
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.236, 20, 16),
    hairMat,
  );
  hairCap.position.set(0, 0.085, -0.025);
  hairCap.scale.set(1.04, 0.94, 1.05);
  head.add(hairCap);

  if (preset === "kai") {
    // Layered Persona-style swept bob strictly around BACK and SIDES
    for (let i = 0; i < 11; i++) {
      const a = -0.1 * Math.PI + (i / 10) * Math.PI * 1.2;
      const sx = Math.cos(a) * 0.21;
      const sz = -Math.sin(a) * 0.21;
      head.add(
        createCurvedStrand(
          [
            [sx * 0.72, 0.22, sz * 0.72],
            [sx * 1.2, 0.04, sz * 1.15],
            [sx * 1.08, -0.19, sz * 1.05],
          ],
          0.072,
          hairMat,
        ),
      );
    }
    // Swept anime fringe bangs across the forehead (stopping cleanly at eyebrow level!)
    const fringeSpecs: { pts: [number, number, number][]; r: number; cyan?: boolean }[] = [
      {
        // Signature bright cyan highlight streak sweeping diagonally across left brow!
        pts: [
          [-0.02, 0.24, 0.14],
          [-0.12, 0.13, 0.225],
          [-0.21, -0.1, 0.165],
        ],
        r: 0.052,
        cyan: true,
      },
      {
        pts: [
          [-0.06, 0.24, 0.13],
          [-0.17, 0.09, 0.195],
          [-0.22, -0.15, 0.13],
        ],
        r: 0.056,
      },
      {
        pts: [
          [0.01, 0.24, 0.15],
          [-0.02, 0.15, 0.235],
          [-0.05, 0.05, 0.22],
        ],
        r: 0.055,
      },
      {
        pts: [
          [0.04, 0.24, 0.15],
          [0.07, 0.15, 0.232],
          [0.05, 0.045, 0.22],
        ],
        r: 0.052,
      },
      {
        pts: [
          [0.08, 0.23, 0.13],
          [0.14, 0.13, 0.215],
          [0.17, 0.02, 0.19],
        ],
        r: 0.056,
      },
      {
        pts: [
          [0.1, 0.22, 0.1],
          [0.2, 0.07, 0.16],
          [0.21, -0.15, 0.11],
        ],
        r: 0.058,
      },
    ];
    fringeSpecs.forEach((f) => {
      head.add(createCurvedStrand(f.pts, f.r, f.cyan ? hiMat : hairMat));
    });

    // Twin vivid orange chevron hairpins clearly visible on Kaï's left temple!
    const pinMat = new THREE.MeshBasicMaterial({ color: 0xff8a1e });
    [0, 1].forEach((p) => {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.026, 0.028), pinMat);
      pin.position.set(0.215, 0.12 - p * 0.046, 0.165);
      pin.rotation.set(0, 0.55, -0.35);
      head.add(pin);
    });
  } else if (preset === "soren") {
    // Tousled fluffy white-silver curved anime waves on top + dark shaved undercut
    const undercut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.175, 0.13, 14),
      makeToonMat(0x52525b),
    );
    undercut.position.set(0, -0.015, -0.025);
    head.add(undercut);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 0.15;
      head.add(
        createCurvedStrand(
          [
            [Math.cos(a) * 0.05, 0.23, Math.sin(a) * 0.05 - 0.02],
            [Math.cos(a) * r * 1.15, 0.27 + (i % 2) * 0.03, Math.sin(a) * r * 1.15],
            [Math.cos(a) * r * 1.55, 0.13, Math.sin(a) * r * 1.55],
          ],
          0.062,
          i % 3 === 0 ? hiMat : hairMat,
        ),
      );
    }
    // Swept white forehead curls (above eyes)
    [-0.08, 0.02, 0.11].forEach((x, i) => {
      head.add(
        createCurvedStrand(
          [
            [x, 0.23, 0.1],
            [x - 0.04, 0.17, 0.21],
            [x - 0.09, 0.07 + i * 0.01, 0.19],
          ],
          0.046,
          hairMat,
        ),
      );
    });
    // Gold diamond earring
    const earring = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), goldMat);
    earring.scale.set(0.6, 1.5, 0.6);
    earring.position.set(0.205, -0.065, 0.01);
    head.add(earring);
  } else if (preset === "mina") {
    // High voluminous pink ponytail + gold scrunchy + long shoulder braid
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.02, 8, 16),
      goldMat,
    );
    band.position.set(0, 0.23, -0.15);
    band.rotation.x = 0.72;
    head.add(band);

    // Flowing ponytail curves
    [-0.07, 0, 0.07].forEach((ox, idx) => {
      head.add(
        createCurvedStrand(
          [
            [ox * 0.4, 0.25, -0.17],
            [ox * 1.8, 0.24, -0.34],
            [ox * 2.2, -0.08, -0.38],
            [ox * 1.6, -0.36, -0.3],
          ],
          idx === 1 ? 0.095 : 0.072,
          idx === 1 ? hiMat : hairMat,
        ),
      );
    });
    // Graceful pink side bangs framing face
    [-1, 1].forEach((s) => {
      head.add(
        createCurvedStrand(
          [
            [s * 0.06, 0.22, 0.12],
            [s * 0.17, 0.1, 0.18],
            [s * 0.18, -0.15, 0.13],
          ],
          0.048,
          hairMat,
        ),
      );
    });
    // Sculpted pink braid falling down front-right shoulder
    for (let b = 0; b < 7; b++) {
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.048 - b * 0.003, 10, 10),
        b % 2 === 0 ? hairMat : hiMat,
      );
      bead.scale.set(1.0, 1.25, 0.85);
      bead.position.set(-0.185 - b * 0.008, 0.02 - b * 0.072, 0.12 + b * 0.012);
      head.add(bead);
    }
    // Mint crystal earrings
    const gemMat = makeToonMat(0x2dd4bf, {
      emissive: 0x14b8a6,
      emissiveIntensity: 0.65,
    });
    [-1, 1].forEach((s) => {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), gemMat);
      gem.scale.set(0.65, 1.45, 0.65);
      gem.position.set(s * 0.205, -0.065, 0.01);
      head.add(gem);
    });
  } else if (preset === "strategia") {
    // Rich auburn bun updo + golden hairsticks + wavy side strands
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), hairMat);
    bun.position.set(0, 0.23, -0.14);
    head.add(bun);

    [-0.12, 0.12].forEach((offset, idx) => {
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.006, 0.42, 6),
        goldMat,
      );
      stick.position.set(-0.08, 0.26 + idx * 0.03, -0.12);
      stick.rotation.z = 1.05 + offset;
      head.add(stick);
    });

    [-1, 1].forEach((s) => {
      head.add(
        createCurvedStrand(
          [
            [s * 0.05, 0.22, 0.11],
            [s * 0.18, 0.08, 0.17],
            [s * 0.15, -0.1, 0.15],
            [s * 0.2, -0.26, 0.11],
          ],
          0.052,
          hiMat,
        ),
      );
    });
  } else if (preset === "nox") {
    // Dynamic wild golden-blonde anime spikes radiating cleanly above brow
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      head.add(
        createCurvedStrand(
          [
            [Math.cos(a) * 0.06, 0.2, Math.sin(a) * 0.06 - 0.02],
            [Math.cos(a) * 0.19, 0.26 + (i % 2) * 0.04, Math.sin(a) * 0.19],
            [Math.cos(a) * 0.31, 0.16, Math.sin(a) * 0.31],
          ],
          0.058,
          i % 2 === 0 ? hairMat : hiMat,
        ),
      );
    }
    [-0.1, 0, 0.1].forEach((x) => {
      head.add(
        createCurvedStrand(
          [
            [x, 0.23, 0.11],
            [x * 1.2, 0.17, 0.21],
            [x * 1.5, 0.075, 0.195],
          ],
          0.044,
          hiMat,
        ),
      );
    });
  }

  // Stylized Glasses for Mina (round) & Strategia (cat-eye)
  if (spec.glasses) {
    [-1, 1].forEach((s) => {
      const frame = new THREE.Mesh(
        new THREE.TorusGeometry(
          spec.glasses === "round" ? 0.058 : 0.052,
          0.008,
          8,
          20,
        ),
        goldMat,
      );
      frame.position.set(s * 0.075, 0.005, 0.212);
      if (spec.glasses === "cateye") {
        frame.scale.set(1.22, 0.68, 1);
        frame.rotation.z = s * 0.2;
      }
      head.add(frame);
    });
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.01, 0.01),
      goldMat,
    );
    bridge.position.set(0, 0.008, 0.215);
    head.add(bridge);
  }
}

export function createCharacterRig(
  preset: CharacterPresetId,
  isNpc = false,
): CharacterRig {
  const spec = PRESETS[preset];
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(spec.heightScale);
  root.add(body);

  const jacketMat = makeToonMat(spec.jacketHex);
  const innerMat = makeToonMat(spec.jacketInnerHex);
  const shirtMat = makeToonMat(spec.shirtHex);
  const trimMat = makeToonMat(spec.trimHex);
  const pantsMat = makeToonMat(spec.pantsHex);
  const bootsMat = makeToonMat(spec.bootsHex);
  const skinMat = makeToonMat(spec.skinHex);
  const gloveMat = makeToonMat(0x181e33);
  const accentMat = makeToonMat(spec.accentHex, {
    emissive: spec.accentHex,
    emissiveIntensity: 1.35,
  });

  const buildMult =
    spec.build === "heroic" ? 1.18 : spec.build === "slim" ? 0.9 : 1.0;

  // === SCULPTED HUMANOID TORSO & TAILORED JACKET ===
  const torso = addOutline(
    new THREE.Mesh(createContouredTorsoGeometry(spec.build), jacketMat),
    1.03,
  );
  torso.position.y = 0.89;
  torso.castShadow = true;
  body.add(torso);

  // V-neck shirt panel
  const shirtV = new THREE.Mesh(
    new THREE.BoxGeometry(0.14 * buildMult, 0.38, 0.06),
    shirtMat,
  );
  shirtV.position.set(0, 1.24, 0.115);
  body.add(shirtV);

  // Crisp angled lapels & shoulder epaulets
  [-1, 1].forEach((s) => {
    const lapel = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.42, 0.04),
      trimMat,
    );
    lapel.position.set(s * 0.085 * buildMult, 1.25, 0.132);
    lapel.rotation.z = s * 0.16;
    body.add(lapel);

    const epaulet = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.1, 6, 10),
      trimMat,
    );
    epaulet.rotation.z = Math.PI / 2 - s * 0.25;
    epaulet.position.set(s * 0.22 * buildMult, 1.44, 0);
    body.add(epaulet);
  });

  // High stylized popped academy collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.155, 0.13, 14, 1, true, Math.PI * 0.2, Math.PI * 1.6),
    jacketMat,
  );
  collar.rotation.y = Math.PI;
  collar.position.set(0, 1.5, -0.01);
  body.add(collar);

  // Waist belt + gold/white buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.148 * buildMult,
      0.152 * buildMult,
      0.075,
      16,
    ),
    innerMat,
  );
  belt.scale.set(1.12, 1, 0.72);
  belt.position.y = 1.04;
  body.add(belt);

  const beltBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.065, 0.03),
    trimMat,
  );
  beltBuckle.position.set(0, 1.04, 0.125);
  body.add(beltBuckle);

  // Smooth pelvis/hip bridge connecting torso and upper thighs cleanly
  const hipBridge = addOutline(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.155 * buildMult, 0.168 * buildMult, 0.2, 14),
      pantsMat,
    ),
    1.03,
  );
  hipBridge.scale.set(1.12, 1, 0.78);
  hipBridge.position.y = 0.91;
  body.add(hipBridge);

  // Pleated Skirt or Flared Coat-Tails
  const coatTailGroup = new THREE.Group();
  coatTailGroup.position.set(0, 1.02, 0);
  body.add(coatTailGroup);

  if (spec.skirt) {
    const skirtMesh = addOutline(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.27, 0.36, 16),
        jacketMat,
      ),
      1.03,
    );
    skirtMesh.position.y = -0.18;
    skirtMesh.scale.set(1.06, 1, 0.85);
    coatTailGroup.add(skirtMesh);
  } else {
    // Dynamic split Persona-style long coat tails
    [-1, 1].forEach((s) => {
      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(0.16 * buildMult, 0.52, 0.035),
        jacketMat,
      );
      tail.position.set(s * 0.1 * buildMult, -0.27, -0.11);
      tail.rotation.set(0.22, s * 0.28, s * 0.08);
      tail.castShadow = true;
      coatTailGroup.add(tail);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.165 * buildMult, 0.03, 0.04),
        trimMat,
      );
      trim.position.set(s * 0.1 * buildMult, -0.52, -0.165);
      trim.rotation.set(0.22, s * 0.28, s * 0.08);
      coatTailGroup.add(trim);
    });
  }

  // === SIGNATURE CHARACTER ACCESSORIES ===
  let scarfTail: THREE.Mesh | null = null;
  if (preset === "kai" && spec.scarfHex) {
    const scarfMat = makeToonMat(spec.scarfHex);
    const scarfWrap = addOutline(
      new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.062, 12, 20), scarfMat),
      1.035,
    );
    scarfWrap.rotation.x = Math.PI / 2;
    scarfWrap.position.set(0, 1.49, 0.015);
    body.add(scarfWrap);

    // Sculpted front drape
    const drape = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.22, 0.055),
      scarfMat,
    );
    drape.position.set(-0.03, 1.37, 0.145);
    drape.rotation.z = 0.2;
    body.add(drape);

    // Flowing curved rear scarf tail
    scarfTail = createCurvedStrand(
      [
        [0.05, 1.48, -0.14],
        [0.14, 1.24, -0.28],
        [0.08, 0.92, -0.34],
      ],
      0.065,
      scarfMat,
    );
    body.add(scarfTail);
  } else if (preset === "soren") {
    // Glowing cyan chest crystal + iconic white-gold armored shoulder shield pauldron!
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.072, 0),
      accentMat,
    );
    core.scale.set(0.8, 1.65, 0.5);
    core.position.set(0, 1.3, 0.16);
    body.add(core);

    const pauldron = addOutline(
      new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), makeToonMat(0xf1f5f9)),
      1.04,
    );
    pauldron.scale.set(0.85, 1.1, 1.15);
    pauldron.position.set(0.32, 1.44, 0.01);
    pauldron.rotation.z = -0.32;
    body.add(pauldron);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.022, 8, 18),
      accentMat,
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0.42, 1.43, 0.02);
    body.add(ring);
  } else if (preset === "mina") {
    const chestBuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.068, 0.035),
      trimMat,
    );
    chestBuckle.position.set(0, 1.27, 0.15);
    body.add(chestBuckle);

    const heartBadge = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.042, 0),
      accentMat,
    );
    heartBadge.position.set(-0.24, 1.34, 0.075);
    body.add(heartBadge);
  } else if (preset === "strategia") {
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.34, 0.025),
      accentMat,
    );
    tie.position.set(0, 1.26, 0.148);
    body.add(tie);
  } else if (preset === "nox") {
    // Iconic DJ Headphones resting around neck (from p4.webp!)
    const hpMat = makeToonMat(0x181c2c);
    const orangeGlow = makeToonMat(0xff8800, {
      emissive: 0xff6b00,
      emissiveIntensity: 0.9,
    });
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.155, 0.025, 8, 20, Math.PI * 1.4),
      hpMat,
    );
    band.rotation.x = Math.PI / 2;
    band.rotation.z = -Math.PI * 0.2;
    band.position.set(0, 1.48, 0.01);
    body.add(band);

    [-1, 1].forEach((s) => {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.052, 12),
        hpMat,
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.135, 1.44, 0.125);
      body.add(cup);
      const glow = new THREE.Mesh(
        new THREE.TorusGeometry(0.048, 0.012, 6, 12),
        orangeGlow,
      );
      glow.rotation.y = Math.PI / 2;
      glow.position.set(s * 0.165, 1.44, 0.125);
      body.add(glow);
    });
  }

  // === NECK & SCULPTED ANIME HEAD + CRISP PAINTED FACE PLATE ===
  const neck = addOutline(
    new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.16, 12), skinMat),
    1.04,
  );
  neck.position.y = 1.54;
  body.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.75, 0.01);
  body.add(head);

  // Sculpted anime skull + tapered chin
  const headBase = addOutline(
    new THREE.Mesh(createAnimeHeadGeometry(), skinMat),
    1.032,
  );
  headBase.castShadow = true;
  head.add(headBase);

  // Curved transparent anime face decal cleanly hugging the front (+Z) of the sculpted head!
  const facePlateTex = createAnimeFacePlateTexture(spec);
  const facePatchGeo = new THREE.SphereGeometry(
    0.212,
    24,
    18,
    Math.PI * 0.22,
    Math.PI * 0.56,
    Math.PI * 0.26,
    Math.PI * 0.48,
  );
  const facePatch = new THREE.Mesh(
    facePatchGeo,
    new THREE.MeshBasicMaterial({
      map: facePlateTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  // In Three.js SphereGeometry: z = r * sin(phi) * sin(theta), so phi=PI/2 is +Z!
  facePatch.scale.set(0.96, 1.0, 1.02);
  facePatch.position.set(0, -0.01, 0.006);
  head.add(facePatch);

  // Ears
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
    ear.scale.set(0.5, 1.15, 0.72);
    ear.position.set(s * 0.192, -0.015, 0.0);
    head.add(ear);
  });

  addSculptedHair(head, preset, spec);

  // === JOINTED CAPSULE ARMS (Natural Heroic Bend!) ===
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.255 * buildMult, 1.43, 0);

    const upper = addOutline(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.056 * buildMult, 0.21, 6, 10), jacketMat),
      1.04,
    );
    upper.position.set(side * 0.02, -0.14, 0);
    upper.rotation.z = side * 0.14;
    upper.castShadow = true;
    arm.add(upper);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(side * 0.045, -0.29, 0);
    forearmPivot.rotation.x = -0.34; // Natural elbow bend!
    arm.add(forearmPivot);

    const forearm = addOutline(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.048 * buildMult, 0.2, 6, 10), jacketMat),
      1.04,
    );
    forearm.position.y = -0.14;
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.052 * buildMult, 0.013, 6, 12),
      trimMat,
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.24;
    forearmPivot.add(cuff);

    const hand = addOutline(
      new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), gloveMat),
      1.05,
    );
    hand.scale.set(0.9, 1.15, 0.85);
    hand.position.y = -0.3;
    forearmPivot.add(hand);

    return { arm, forearmPivot };
  };

  const leftArmObj = makeArm(-1);
  const rightArmObj = makeArm(1);
  const leftArm = leftArmObj.arm;
  const rightArm = rightArmObj.arm;
  body.add(leftArm, rightArm);

  // === JOINTED CAPSULE LEGS + SCULPTED ANIME BOOTS ===
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.105 * buildMult, 0.88, 0);

    const thigh = addOutline(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.072 * buildMult, 0.3, 6, 10), pantsMat),
      1.035,
    );
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = addOutline(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.06 * buildMult, 0.3, 6, 10), bootsMat),
      1.035,
    );
    shin.position.y = -0.6;
    shin.castShadow = true;
    leg.add(shin);

    const bootBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.068 * buildMult, 0.015, 6, 12),
      trimMat,
    );
    bootBand.rotation.x = Math.PI / 2;
    bootBand.position.y = -0.44;
    leg.add(bootBand);

    const bootFoot = addOutline(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.14, 6, 10), bootsMat),
      1.04,
    );
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.position.set(0, -0.81, 0.055);
    bootFoot.castShadow = true;
    leg.add(bootFoot);

    return leg;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // === STYLIZED JRPG WEAPONS (Cleanly Gripped in Right Hand) ===
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.3, 0.02);
  rightArmObj.forearmPivot.add(weaponGroup);

  // 0: Sleek Cyber Katana (steel spine + razor glowing energy edge)
  const bladeMesh = new THREE.Group();
  bladeMesh.rotation.x = Math.PI * 0.58;
  bladeMesh.rotation.z = -0.18;
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.022, 0.28, 8),
    gloveMat,
  );
  const tsuba = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.14), trimMat);
  tsuba.position.y = 0.14;
  const edgeMat = makeToonMat(spec.accentHex, {
    emissive: spec.accentHex,
    emissiveIntensity: 0.65,
  });
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 1.08, 0.055),
    edgeMat,
  );
  blade.position.set(0, 0.68, 0.02);
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 1.06, 0.038),
    makeToonMat(0x28324d),
  );
  spine.position.set(0, 0.67, -0.018);
  bladeMesh.add(hilt, tsuba, blade, spine);

  // 1: Photon Bow
  const bowMesh = new THREE.Group();
  const bowArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.032, 8, 22, Math.PI * 1.15),
    accentMat,
  );
  bowArc.rotation.z = -Math.PI * 0.58;
  bowArc.rotation.y = Math.PI / 2;
  bowArc.position.set(0, 0.04, 0.28);
  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 1.0, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  bowString.position.set(0, 0.04, 0.1);
  bowMesh.add(bowArc, bowString);
  bowMesh.visible = false;

  // 2: Kinetic Impulse Gauntlet
  const gauntletMesh = new THREE.Group();
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), accentMat);
  orb.position.set(0, -0.02, 0.14);
  const orbRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.02, 8, 20),
    trimMat,
  );
  orbRing.position.set(0, -0.02, 0.14);
  gauntletMesh.add(orb, orbRing);
  gauntletMesh.visible = false;

  if (!isNpc) {
    weaponGroup.add(bladeMesh, bowMesh, gauntletMesh);
  }

  // Ground tactical aura ring
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.56, 32),
    new THREE.MeshBasicMaterial({
      color: spec.accentHex,
      transparent: true,
      opacity: isNpc ? 0.3 : 0.6,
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
    const freq = speed > 7.5 ? 12.5 : 8.5;
    const stride = moving ? Math.sin(time * freq) : 0;
    const amp = moving ? Math.min(0.8, speed * 0.088) : 0;

    if (moving) {
      leftLeg.rotation.set(stride * amp, 0, -0.04);
      rightLeg.rotation.set(-stride * amp, 0, 0.04);
    } else {
      // Heroic contrapposto JRPG idle stance (never stiff parallel legs!)
      leftLeg.rotation.set(-0.08, 0.12, -0.07);
      rightLeg.rotation.set(0.08, -0.12, 0.07);
    }

    body.position.y = moving
      ? Math.abs(Math.cos(time * freq)) * 0.085
      : Math.sin(time * 2.4) * 0.022;
    body.rotation.x = moving ? Math.min(0.22, speed * 0.022) : 0;

    head.rotation.y = moving ? 0 : Math.sin(time * 1.1) * 0.07;
    head.rotation.z = moving ? Math.sin(time * freq) * 0.035 : 0;

    coatTailGroup.rotation.x =
      (moving ? 0.36 : 0.04) + Math.sin(time * (moving ? 11 : 2.6)) * 0.07;
    if (scarfTail) {
      scarfTail.rotation.x =
        (moving ? 0.45 : 0.06) + Math.sin(time * (moving ? 13 : 3.1)) * 0.1;
    }

    if (attackPhase > 0) {
      const swing = Math.sin(attackPhase * Math.PI);
      rightArm.rotation.x = -2.2 * swing;
      rightArm.rotation.z = -0.45 * swing;
      leftArm.rotation.x = 0.5 * swing;
      body.rotation.y = -0.48 * swing;
    } else if (guarding) {
      rightArm.rotation.x = -1.25;
      rightArm.rotation.z = 0.45;
      leftArm.rotation.x = -1.25;
      leftArm.rotation.z = -0.45;
      body.rotation.y = 0;
    } else if (moving) {
      leftArm.rotation.set(-stride * amp * 0.85, 0, -0.14);
      rightArm.rotation.set(stride * amp * 0.85, 0, 0.14);
      body.rotation.y = 0;
    } else {
      // Confident anime JRPG ready stance!
      leftArm.rotation.set(0.12, 0, -0.16);
      rightArm.rotation.set(-0.22, 0, 0.18);
      body.rotation.y = 0;
    }

    auraRing.rotation.z = time * 0.65;
  };

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponGroup,
    auraRing,
    setWeaponMode,
    updateAnim,
  };
}

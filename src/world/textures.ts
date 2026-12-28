import * as THREE from "three";

export interface FloorTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

function makeCanvas(size = 1024) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx, size };
}

/**
 * Generates a high-detail sunlit Academy courtyard compass-rose & stone tile texture
 * matching the aesthetic of assets/art/b0.webp.
 */
export function createCampusFloorTextures(): FloorTextureSet {
  const { canvas: diffC, ctx: d, size } = makeCanvas(1024);
  const { canvas: bumpC, ctx: b } = makeCanvas(1024);
  const { canvas: emisC, ctx: e } = makeCanvas(1024);
  const cx = size / 2;
  const cy = size / 2;

  // Base warm travertine / sunlit terracotta-sandstone gradient
  const grad = d.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  grad.addColorStop(0, "#e6c9a8");
  grad.addColorStop(0.35, "#d8b48e");
  grad.addColorStop(0.75, "#c19b77");
  grad.addColorStop(1, "#9c7c5f");
  d.fillStyle = grad;
  d.fillRect(0, 0, size, size);

  b.fillStyle = "#909090";
  b.fillRect(0, 0, size, size);

  e.fillStyle = "#000000";
  e.fillRect(0, 0, size, size);

  // Radial stone rings & masonry joints
  const rings = [90, 175, 260, 355, 445, 495];
  rings.forEach((r, idx) => {
    d.beginPath();
    d.arc(cx, cy, r, 0, Math.PI * 2);
    d.strokeStyle = idx % 2 === 0 ? "#8a684b" : "#f3dfc6";
    d.lineWidth = idx === 1 || idx === 4 ? 10 : 4;
    d.stroke();

    b.beginPath();
    b.arc(cx, cy, r, 0, Math.PI * 2);
    b.strokeStyle = "#303030";
    b.lineWidth = 5;
    b.stroke();

    // Subtle glowing academy energy conduits
    if (idx === 1 || idx === 3 || idx === 5) {
      e.beginPath();
      e.arc(cx, cy, r, 0, Math.PI * 2);
      e.strokeStyle = idx === 5 ? "#ff5c8a" : "#00f5d4";
      e.lineWidth = 4;
      e.stroke();
    }
  });

  // Radial paving stone segments
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const inner = i % 2 === 0 ? 90 : 175;
    d.beginPath();
    d.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    d.lineTo(cx + Math.cos(a) * 500, cy + Math.sin(a) * 500);
    d.strokeStyle = "rgba(110, 80, 56, 0.55)";
    d.lineWidth = 3;
    d.stroke();

    b.beginPath();
    b.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    b.lineTo(cx + Math.cos(a) * 500, cy + Math.sin(a) * 500);
    b.strokeStyle = "#404040";
    b.lineWidth = 3;
    b.stroke();
  }

  // Central Academy Compass Rose (matching b0.webp)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 160 : 115;
    d.save();
    d.translate(cx, cy);
    d.rotate(a);
    d.beginPath();
    d.moveTo(0, 0);
    d.lineTo(18, -36);
    d.lineTo(0, -len);
    d.lineTo(-18, -36);
    d.closePath();
    d.fillStyle = i % 2 === 0 ? "#243b55" : "#d97706";
    d.fill();
    d.strokeStyle = "#fff7ed";
    d.lineWidth = 3;
    d.stroke();
    d.restore();
  }

  // Subtle stone grain noise
  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = Math.random() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(40,25,15,0.06)";
    d.fillStyle = shade;
    d.fillRect(x, y, 3, 3);
  }

  const map = new THREE.CanvasTexture(diffC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  const emissiveMap = new THREE.CanvasTexture(emisC);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, bumpMap, emissiveMap };
}

/**
 * Generates a high-contrast reflective obsidian + neon magenta/cyan circuit arena floor
 * matching assets/art/b3.webp.
 */
export function createRiftFloorTextures(): FloorTextureSet {
  const { canvas: diffC, ctx: d, size } = makeCanvas(1024);
  const { canvas: bumpC, ctx: b } = makeCanvas(1024);
  const { canvas: emisC, ctx: e } = makeCanvas(1024);
  const cx = size / 2;
  const cy = size / 2;

  const grad = d.createRadialGradient(cx, cy, 20, cx, cy, size * 0.52);
  grad.addColorStop(0, "#1c1236");
  grad.addColorStop(0.55, "#0d0c1f");
  grad.addColorStop(1, "#060611");
  d.fillStyle = grad;
  d.fillRect(0, 0, size, size);

  b.fillStyle = "#808080";
  b.fillRect(0, 0, size, size);

  e.fillStyle = "#000000";
  e.fillRect(0, 0, size, size);

  // Glowing tech grid
  const step = 64;
  d.strokeStyle = "rgba(56, 189, 248, 0.2)";
  d.lineWidth = 2;
  b.strokeStyle = "#353535";
  b.lineWidth = 3;
  for (let i = 0; i <= size; i += step) {
    d.beginPath();
    d.moveTo(i, 0);
    d.lineTo(i, size);
    d.stroke();
    d.beginPath();
    d.moveTo(0, i);
    d.lineTo(size, i);
    d.stroke();

    b.beginPath();
    b.moveTo(i, 0);
    b.lineTo(i, size);
    b.stroke();
    b.beginPath();
    b.moveTo(0, i);
    b.lineTo(size, i);
    b.stroke();
  }

  // Concentric neon magic/cyber rings
  [120, 230, 345, 455].forEach((r, idx) => {
    const col = idx % 2 === 0 ? "#ff2a6d" : "#00f5d4";
    e.beginPath();
    e.arc(cx, cy, r, 0, Math.PI * 2);
    e.strokeStyle = col;
    e.lineWidth = idx === 3 ? 10 : 5;
    e.stroke();

    d.beginPath();
    d.arc(cx, cy, r, 0, Math.PI * 2);
    d.strokeStyle = col;
    d.lineWidth = 4;
    d.stroke();
  });

  // Radial glowing circuit rays
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    e.beginPath();
    e.moveTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
    e.lineTo(cx + Math.cos(a) * 465, cy + Math.sin(a) * 465);
    e.strokeStyle = i % 2 === 0 ? "#00f5d4" : "#ff2a6d";
    e.lineWidth = 3;
    e.stroke();
  }

  const map = new THREE.CanvasTexture(diffC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  const emissiveMap = new THREE.CanvasTexture(emisC);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, bumpMap, emissiveMap };
}

/**
 * Generates metallic cyber-dragon armor plate texture with glowing circuit seams for the Hydra boss.
 */
export function createHydraArmorTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const { canvas: diffC, ctx: d, size } = makeCanvas(512);
  const { canvas: bumpC, ctx: b } = makeCanvas(512);

  d.fillStyle = "#1f2442";
  d.fillRect(0, 0, size, size);
  b.fillStyle = "#707070";
  b.fillRect(0, 0, size, size);

  // Overlapping angular dragon scales / mech plating
  const rows = 8;
  const cols = 8;
  const w = size / cols;
  const h = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ox = c * w + (r % 2 ? w / 2 : 0);
      const oy = r * h;
      d.beginPath();
      d.moveTo(ox, oy);
      d.lineTo(ox + w * 0.5, oy + h * 0.85);
      d.lineTo(ox - w * 0.5, oy + h * 0.85);
      d.closePath();
      d.fillStyle = (r + c) % 2 === 0 ? "#2a3159" : "#1c223f";
      d.fill();
      d.strokeStyle = "#67e8f9";
      d.lineWidth = 1.5;
      d.stroke();

      b.beginPath();
      b.moveTo(ox, oy);
      b.lineTo(ox + w * 0.5, oy + h * 0.85);
      b.lineTo(ox - w * 0.5, oy + h * 0.85);
      b.closePath();
      b.fillStyle = "#c8c8c8";
      b.fill();
      b.strokeStyle = "#202020";
      b.lineWidth = 3;
      b.stroke();
    }
  }

  const map = new THREE.CanvasTexture(diffC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

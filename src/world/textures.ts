import * as THREE from "three";

export interface FloorTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export interface SimplePBR {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function makeCanvas(w = 1024, h = w) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx, w, h };
}

/**
 * Sunlit Academy courtyard compass-rose & stone tile texture matching assets/art/b0.webp.
 */
export function createCampusFloorTextures(): FloorTextureSet {
  const { canvas: diffC, ctx: d, w: size } = makeCanvas(1024);
  const { canvas: bumpC, ctx: b } = makeCanvas(1024);
  const { canvas: emisC, ctx: e } = makeCanvas(1024);
  const cx = size / 2;
  const cy = size / 2;

  const grad = d.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  grad.addColorStop(0, "#ebd2b5");
  grad.addColorStop(0.35, "#dbb994");
  grad.addColorStop(0.75, "#c59f79");
  grad.addColorStop(1, "#a28060");
  d.fillStyle = grad;
  d.fillRect(0, 0, size, size);

  b.fillStyle = "#909090";
  b.fillRect(0, 0, size, size);

  e.fillStyle = "#000000";
  e.fillRect(0, 0, size, size);

  const rings = [90, 175, 260, 355, 445, 495];
  rings.forEach((r, idx) => {
    d.beginPath();
    d.arc(cx, cy, r, 0, Math.PI * 2);
    d.strokeStyle = idx % 2 === 0 ? "#8a684b" : "#f6e5cf";
    d.lineWidth = idx === 1 || idx === 4 ? 10 : 4;
    d.stroke();

    b.beginPath();
    b.arc(cx, cy, r, 0, Math.PI * 2);
    b.strokeStyle = "#303030";
    b.lineWidth = 5;
    b.stroke();

    if (idx === 1 || idx === 3 || idx === 5) {
      e.beginPath();
      e.arc(cx, cy, r, 0, Math.PI * 2);
      e.strokeStyle = idx === 5 ? "#ff5c8a" : "#00f5d4";
      e.lineWidth = 4;
      e.stroke();
    }
  });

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

  // Central Academy Compass Rose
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

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    d.fillStyle =
      Math.random() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(40,25,15,0.06)";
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
 * Veined classical marble with vertical architectural flutes + gold bands for Plaza columns & walls.
 */
export function createMarbleColumnTextures(): SimplePBR {
  const { canvas: diffC, ctx: d, w, h } = makeCanvas(512, 512);
  const { canvas: bumpC, ctx: b } = makeCanvas(512, 512);

  d.fillStyle = "#f4efe6";
  d.fillRect(0, 0, w, h);
  b.fillStyle = "#888888";
  b.fillRect(0, 0, w, h);

  // Subtle marble veins
  for (let i = 0; i < 45; i++) {
    d.beginPath();
    let x = Math.random() * w;
    let y = Math.random() * h;
    d.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 90;
      y += Math.random() * 60;
      d.lineTo(x, y);
    }
    d.strokeStyle = "rgba(180, 168, 152, 0.28)";
    d.lineWidth = 2;
    d.stroke();
  }

  // Vertical architectural fluting channels
  const flutes = 8;
  const fw = w / flutes;
  for (let i = 0; i < flutes; i++) {
    const gx = i * fw;
    const fg = d.createLinearGradient(gx, 0, gx + fw, 0);
    fg.addColorStop(0, "rgba(120,110,98,0.22)");
    fg.addColorStop(0.2, "rgba(255,255,255,0.25)");
    fg.addColorStop(0.5, "rgba(200,190,175,0.12)");
    fg.addColorStop(0.8, "rgba(255,255,255,0.25)");
    fg.addColorStop(1, "rgba(120,110,98,0.22)");
    d.fillStyle = fg;
    d.fillRect(gx, 48, fw, h - 96);

    const bg = b.createLinearGradient(gx, 0, gx + fw, 0);
    bg.addColorStop(0, "#ffffff");
    bg.addColorStop(0.5, "#3a3a3a");
    bg.addColorStop(1, "#ffffff");
    b.fillStyle = bg;
    b.fillRect(gx + 4, 48, fw - 8, h - 96);
  }

  // Ornate gold top & bottom architectural molding trim
  d.fillStyle = "#d99b26";
  d.fillRect(0, 12, w, 18);
  d.fillRect(0, h - 30, w, 18);
  d.fillStyle = "#243b55";
  d.fillRect(0, 32, w, 8);
  d.fillRect(0, h - 40, w, 8);

  const map = new THREE.CanvasTexture(diffC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * Ornate orange-crimson silk Academy banner with golden Devona crest emblem.
 */
export function createAcademyBannerTexture(): THREE.CanvasTexture {
  const { canvas, ctx, w, h } = makeCanvas(256, 512);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#ea580c");
  g.addColorStop(0.6, "#c2410c");
  g.addColorStop(1, "#9a3412");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Gold border frame
  ctx.strokeStyle = "#fde68a";
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, w - 32, h - 32);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Golden Academy 8-point star emblem in center
  ctx.save();
  ctx.translate(w / 2, h * 0.44);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(14, -18);
    ctx.lineTo(0, 0);
    ctx.lineTo(-14, -18);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? "#fef3c7" : "#f59e0b";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fillStyle = "#fffbeb";
  ctx.fill();
  ctx.restore();

  // Horizontal decorative chevron bars
  ctx.fillStyle = "#fde68a";
  ctx.fillRect(54, h * 0.72, w - 108, 6);
  ctx.fillRect(78, h * 0.76, w - 156, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Warm polished herringbone / plank wood classroom floor with rich wood grain & bump seams.
 */
export function createWoodParquetTextures(isDeck = false): SimplePBR {
  const { canvas: diffC, ctx: d, w, h } = makeCanvas(512, 512);
  const { canvas: bumpC, ctx: b } = makeCanvas(512, 512);

  d.fillStyle = isDeck ? "#6e4228" : "#9c663c";
  d.fillRect(0, 0, w, h);
  b.fillStyle = "#909090";
  b.fillRect(0, 0, w, h);

  const rows = isDeck ? 8 : 12;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const cols = isDeck ? 2 : 4;
    const cw = w / cols;
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const shade = ((r * 7 + c * 13) % 5) - 2;
      const baseR = (isDeck ? 112 : 162) + shade * 8;
      const baseG = (isDeck ? 68 : 108) + shade * 6;
      const baseB = (isDeck ? 42 : 64) + shade * 4;
      d.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      d.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      // Wood grain streaks
      d.fillStyle = "rgba(40, 20, 8, 0.12)";
      for (let g = 0; g < 6; g++) {
        d.fillRect(x + 4, y + 5 + g * (rh / 7), cw - 8, 2);
      }

      b.strokeStyle = "#202020";
      b.lineWidth = 4;
      b.strokeRect(x, y, cw, rh);
    }
  }

  const map = new THREE.CanvasTexture(diffC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);

  return { map, bumpMap };
}

/**
 * Glowing holographic futuristic classroom chalkboard matching b1.webp!
 */
export function createHologramBoardTexture(): THREE.CanvasTexture {
  const { canvas, ctx, w, h } = makeCanvas(1024, 384);

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#051b26");
  bg.addColorStop(0.5, "#082f42");
  bg.addColorStop(1, "#041621");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle holographic blueprint grid
  ctx.strokeStyle = "rgba(0, 245, 212, 0.14)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#22e6f5";
  ctx.fillStyle = "#67e8f9";
  ctx.lineWidth = 3;

  // Left blueprint: Strategy Sword schematic
  ctx.save();
  ctx.translate(185, 190);
  ctx.rotate(0.28);
  ctx.beginPath();
  ctx.moveTo(0, -110);
  ctx.lineTo(14, -75);
  ctx.lineTo(10, 50);
  ctx.lineTo(-10, 50);
  ctx.lineTo(-14, -75);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeRect(-32, 50, 64, 12);
  ctx.strokeRect(-7, 62, 14, 42);
  ctx.restore();

  // Center blueprint: Hexagonal Architecture diagram
  ctx.save();
  ctx.translate(w / 2, 175);
  [78, 46].forEach((rad) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  });
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.fillText("DOMAINE", 0, 7);
  ctx.font = "bold 16px monospace";
  ctx.fillStyle = "#fde047";
  ctx.fillText("PORTS & ADAPTATEURS", 0, 118);
  ctx.restore();

  // Right blueprint: Strategy Bow + Interface code snippet
  ctx.save();
  ctx.translate(820, 190);
  ctx.beginPath();
  ctx.arc(-20, 0, 95, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(5, -92);
  ctx.lineTo(5, 92);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-45, 0);
  ctx.lineTo(80, 0);
  ctx.stroke();
  ctx.restore();

  // Header & code lines
  ctx.fillStyle = "#00f5d4";
  ctx.font = "bold 22px monospace";
  ctx.textAlign = "left";
  ctx.fillText("ACADEMIE DEVONA // ARCHITECTURE & DESIGN PATTERNS", 34, 42);
  ctx.font = "15px monospace";
  ctx.fillStyle = "#bae6fd";
  ctx.fillText("interface Arme { int frapper(); }", 34, 345);
  ctx.fillText("SOLID · STRATEGY · HEXAGONE · TDD", 660, 345);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rich wooden bookcase packed with colorful books for the 3D School classroom walls.
 */
export function createBookshelfTexture(): THREE.CanvasTexture {
  const { canvas, ctx, w, h } = makeCanvas(512, 512);
  ctx.fillStyle = "#3b2314";
  ctx.fillRect(0, 0, w, h);

  const palette = ["#b91c1c", "#1d4ed8", "#0f766e", "#d97706", "#6d28d9", "#e2e8f0", "#0284c7"];
  const shelves = 5;
  const sh = h / shelves;
  for (let r = 0; r < shelves; r++) {
    const sy = r * sh;
    // Wooden shelf plank
    ctx.fillStyle = "#6b4226";
    ctx.fillRect(0, sy + sh - 14, w, 14);
    ctx.fillStyle = "#855432";
    ctx.fillRect(0, sy + sh - 14, w, 4);

    let x = 10;
    let idx = r * 11;
    while (x < w - 24) {
      const bw = 16 + ((idx * 17) % 18);
      const bh = sh * (0.58 + ((idx * 7) % 24) / 100);
      ctx.fillStyle = palette[idx % palette.length];
      ctx.fillRect(x, sy + sh - 14 - bh, bw - 2, bh);
      // Spine gold stripe
      ctx.fillStyle = "rgba(254, 240, 138, 0.75)";
      ctx.fillRect(x + 2, sy + sh - 14 - bh + 12, bw - 6, 4);
      x += bw + 1;
      idx++;
    }
  }
  // Outer cabinet frame
  ctx.strokeStyle = "#54321c";
  ctx.lineWidth = 18;
  ctx.strokeRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sunlit futuristic arched Academy window wall texture.
 */
export function createSunlitWindowTexture(): THREE.CanvasTexture {
  const { canvas, ctx, w, h } = makeCanvas(512, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#38bdf8");
  sky.addColorStop(0.55, "#bae6fd");
  sky.addColorStop(1, "#fef3c7");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit cloud beams
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.beginPath();
  ctx.moveTo(60, 0);
  ctx.lineTo(220, 0);
  ctx.lineTo(120, h);
  ctx.lineTo(-20, h);
  ctx.closePath();
  ctx.fill();

  // Dark steel architectural window mullions
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 18;
  ctx.strokeRect(0, 0, w, h);
  ctx.lineWidth = 10;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo((w / 4) * i, 0);
    ctx.lineTo((w / 4) * i, h);
    ctx.stroke();
  }
  for (let j = 1; j < 4; j++) {
    ctx.beginPath();
    ctx.moveTo(0, (h / 4) * j);
    ctx.lineTo(w, (h / 4) * j);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Reflective obsidian + neon magenta/cyan circuit arena floor matching assets/art/b3.webp.
 */
export function createRiftFloorTextures(): FloorTextureSet {
  const { canvas: diffC, ctx: d, w: size } = makeCanvas(1024);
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
 * Metallic cyber-dragon armor plate texture with glowing circuit seams for the Hydra boss.
 */
export function createHydraArmorTexture(): SimplePBR {
  const { canvas: diffC, ctx: d, w: size } = makeCanvas(512);
  const { canvas: bumpC, ctx: b } = makeCanvas(512);

  d.fillStyle = "#1f2442";
  d.fillRect(0, 0, size, size);
  b.fillStyle = "#707070";
  b.fillRect(0, 0, size, size);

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

import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { SubsurfaceScatteringShader } from "three/examples/jsm/shaders/SubsurfaceScatteringShader.js";
import type { TimeSlot } from "../game/data";

const key = "devona.graphics";
const picker = document.querySelector<HTMLSelectElement>("#graphics")!;
let preset = matchMedia("(pointer: coarse)").matches ? "balanced" : "high";
try {
  preset = localStorage.getItem(key) || preset;
} catch {}
picker.value = preset;
picker.onchange = () => {
  try {
    localStorage.setItem(key, picker.value);
    location.reload();
  } catch {
    picker.value = preset;
    alert("Stockage indisponible. Réglage inchangé.");
  }
};
export const high = preset === "high";
export const eco = preset === "eco";

// Pack roughness in G and generate tangent-space normals from the height field.
export function relief(height: T.CanvasTexture) {
  if (eco) return { bumpMap: height, bumpScale: 0.06 };
  const canvas = document.createElement("canvas");
  const n = (canvas.width = canvas.height = high ? 512 : 256);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(height.image, 0, 0, n, n);
  const pixels = ctx.getImageData(0, 0, n, n);
  const normals = ctx.createImageData(n, n);
  const sample = (x: number, y: number) =>
    pixels.data[4 * (((y + n) % n) * n + ((x + n) % n))] / 255;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * (y * n + x);
      const dx = sample(x - 1, y) - sample(x + 1, y);
      const dy = sample(x, y + 1) - sample(x, y - 1);
      const f = 127 / Math.hypot(dx, dy, 1);
      normals.data.set([128 + dx * f, 128 + dy * f, 128 + f, 255], i);
      pixels.data[i + 1] = 250 - 74 * sample(x, y);
    }
  function texture(data: ImageData) {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    c.getContext("2d")!.putImageData(data, 0, 0);
    const t = new T.CanvasTexture(c);
    t.wrapS = height.wrapS;
    t.wrapT = height.wrapT;
    t.repeat.copy(height.repeat);
    return t;
  }
  return {
    normalMap: texture(normals),
    roughnessMap: texture(pixels),
    displacementMap: high ? height : null,
    displacementScale: 0.012,
    displacementBias: -0.012,
  };
}

// Linear half-float panorama with a bright solar lobe aligned to the key light.
export function sky(source: T.CanvasTexture, slot: TimeSlot): T.Texture {
  if (eco) return source;
  const w = 512,
    h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(source.image, 0, 0, w, h);
  const rgb = ctx.getImageData(0, 0, w, h).data;
  const data = new Uint16Array(w * h * 4);
  const sun = [
    new T.Vector3(18, 32, 16),
    new T.Vector3(-24, 14, 18),
    new T.Vector3(-14, 24, -18),
  ][slot].normalize();
  const color = new T.Color();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = 2 * Math.PI * ((x + 0.5) / w - 0.5),
        b = Math.PI * ((y + 0.5) / h - 0.5);
      const dot =
        Math.cos(b) * (sun.x * Math.cos(a) + sun.z * Math.sin(a)) +
        sun.y * Math.sin(b);
      const light =
        (slot === 2 ? 0.12 : 1) *
        (18 * Math.exp(2800 * (dot - 1)) + 1.6 * Math.exp(55 * (dot - 1)));
      const j = 4 * ((h - 1 - y) * w + x),
        i = 4 * (y * w + x);
      color.setRGB(
        rgb[j] / 255,
        rgb[j + 1] / 255,
        rgb[j + 2] / 255,
        T.SRGBColorSpace,
      );
      data[i] = T.DataUtils.toHalfFloat(color.r + light);
      data[i + 1] = T.DataUtils.toHalfFloat(color.g + light * 0.85);
      data[i + 2] = T.DataUtils.toHalfFloat(color.b + light * 0.63);
      data[i + 3] = 15360;
    }
  source.dispose();
  const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  t.mapping = T.EquirectangularReflectionMapping;
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function ornament(group: T.Group, gold: T.Material) {
  if (eco) return;
  const count = 96;
  const ticks = new T.InstancedMesh(
    new T.BoxGeometry(0.026, 0.038, 0.14),
    gold,
    count,
  );
  const obj = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count;
    obj.position.set(2.51 * Math.sin(a), 0.36, 2.51 * Math.cos(a));
    obj.rotation.y = a;
    obj.scale.z = i % 8 === 0 ? 2 : 1;
    obj.updateMatrix();
    ticks.setMatrixAt(i, obj.matrix);
  }
  group.add(ticks);
  const rim = new T.Mesh(
    new T.TorusGeometry(2.64, 0.032, high ? 24 : 8, high ? 256 : 96),
    gold,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.35;
  group.add(rim);
}

export function jade() {
  const shader = SubsurfaceScatteringShader;
  const uniforms = T.UniformsUtils.clone(shader.uniforms);
  const thickness = new T.DataTexture(
    new Uint8Array([185, 185, 185, 255]),
    1,
    1,
  );
  thickness.needsUpdate = true;
  uniforms.thicknessMap.value = thickness;
  uniforms.diffuse.value.setHex(0x08655f);
  uniforms.emissive.value.setHex(0x00887e);
  uniforms.thicknessColor.value.setHex(0x48ffdf);
  return new T.ShaderMaterial({
    uniforms,
    lights: true,
    vertexShader: shader.vertexShader,
    fragmentShader: shader.fragmentShader,
  });
}

export function polishedFloor(group: T.Group) {
  if (!high) return;
  const mirror = new Reflector(new T.PlaneGeometry(23.8, 21.8), {
    textureWidth: 512,
    textureHeight: 512,
    color: 0x808080,
    clipBias: 0.003,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = 0.003;
  const mat = mirror.material as T.ShaderMaterial;
  mat.transparent = true;
  mat.depthWrite = false;
  mat.fragmentShader = mat.fragmentShader.replace(
    "#include <tonemapping_fragment>",
    "gl_FragColor.a = 0.13;\n#include <tonemapping_fragment>",
  );
  group.add(mirror);
}

import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export type Point = [number, number, number];
export const sides = [-1, 1];
export function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
// Bake the sculpted sections into one indexed mesh per moving part and finish.
export function sculpt() {
  const groups = new Map<T.Object3D, Map<boolean, T.BufferGeometry[]>>();
  const steel = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 27,
    specular: 0x303038,
  });
  const light = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const luminous = [0x60ffe1, 0xff5418, 0xffdb82, 0xd4fff8];
  function add(
    parent: T.Object3D,
    c: number,
    g: T.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    g.deleteAttribute("uv");
    const color = new T.Color(c),
      v = g.getAttribute("position"),
      colors = new Float32Array(v.count * 3);
    for (let i = 0; i < v.count; i++) color.toArray(colors, 3 * i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    if (!groups.has(parent)) groups.set(parent, new Map());
    const bucket = groups.get(parent)!,
      glow = luminous.includes(c);
    if (!bucket.has(glow)) bucket.set(glow, []);
    bucket.get(glow)!.push(g);
  }
  function finish() {
    for (const [parent, bucket] of groups)
      for (const [glow, parts] of bucket) {
        const geometry = mergeGeometries(parts);
        parent.add(new T.Mesh(geometry, glow ? light : steel));
        for (const g of parts) g.dispose();
      }
    groups.clear();
  }
  function oval(
    p: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
  ) {
    add(
      p,
      c,
      new T.SphereGeometry(1, 12, 8).scale(w, h, d),
      x,
      y,
      z,
      rx,
      0,
      rz,
    );
  }
  function ring(
    p: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    width: number,
    rx = 0,
    ry = 0,
  ) {
    add(p, c, new T.TorusGeometry(r, width, 6, 24), x, y, z, rx, ry);
  }
  // Rows of elliptical cross sections, bottom to top: height, radii, horizontal offsets.
  function loft(
    p: T.Object3D,
    c: number,
    rows: number[][],
    n = 16,
    start = 0,
    end = Math.PI * 2,
  ) {
    const verts: number[] = [],
      idx: number[] = [];
    rows.forEach(([y, w, d, x = 0, z = 0], j) => {
      for (let i = 0; i <= n; i++) {
        const a = start + ((end - start) * i) / n;
        verts.push(x + w * Math.sin(a), y, z + d * Math.cos(a));
        const k = j * (n + 1) + i;
        if (j && i) idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(p, c, g);
  }
  function line(p: T.Object3D, c: number, r: number, ...pts: Point[]) {
    const curve = new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a)));
    add(
      p,
      c,
      new T.TubeGeometry(
        curve,
        pts.length === 2 ? 1 : pts.length * 3,
        r,
        6,
        false,
      ),
    );
  }
  function point(p: T.Object3D, c: number, r: number, a: Point, b: Point) {
    const v = new T.Vector3(...a),
      d = new T.Vector3(...b).sub(v);
    const g = new T.ConeGeometry(r, d.length(), 8);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        d.clone().normalize(),
      ),
    );
    v.addScaledVector(d, 0.5);
    add(p, c, g, v.x, v.y, v.z);
  }
  return { add, oval, loft, ring, line, point, finish };
}

import * as T from "three";
import { joint, sculpt, sides } from "./sculpt";
const iron = 0x172636,
  black = 0x0d1523,
  bronze = 0xad6032,
  gold = 0xf0af5c,
  sea = 0x246260,
  bone = 0xf4e1b5,
  hot = 0xff5418,
  white = 0xffdb82,
  glass = 0x278a96;
export function abyss(body: T.Group, name: string, anchor: T.Group) {
  const { line, point, ring, oval, loft, finish } = sculpt();
  const motions: ((t: number, charge: number, hit: number) => void)[] = [];
  const pi = Math.PI;
  function port(p: T.Group, y: number, z: number, r: number) {
    ring(p, black, 0, y, z, r, 0.19 * r);
    ring(p, gold, 0, y, z + 0.08 * r, r * 0.9, 0.066 * r);
    oval(p, hot, 0, y, z, r * 0.84, r * 0.84, r * 0.38);
    oval(p, white, 0, y, z + 0.31 * r, r * 0.28, r * 0.55, r * 0.12);
    for (let i = 0; i < 10; i++) {
      const a = (i * pi) / 5;
      oval(
        p,
        bronze,
        r * Math.sin(a),
        y + r * Math.cos(a),
        z + 0.16 * r,
        0.09 * r,
        0.09 * r,
        0.075 * r,
      );
    }
  }
  if (name === "Le Scaphandrier") {
    const suit = joint(body, 0, 1.04);
    loft(suit, iron, [
      [-0.36, 0.37, 0.31],
      [-0.12, 0.52, 0.39],
      [0.12, 0.48, 0.41],
      [0.58, 0.74, 0.5],
      [0.82, 0.64, 0.41],
      [0.97, 0.36, 0.33],
    ]);
    loft(suit, sea, [
      [0.27, 0.53, 0.44],
      [0.54, 0.766, 0.535],
      [0.73, 0.707, 0.482],
      [0.84, 0.56, 0.45],
    ]);
    for (const y of [-0.08, 0.04, 0.16, 0.29])
      loft(suit, bronze, [
        [y, 0.55, 0.437],
        [y + 0.044, 0.55, 0.44],
      ]);
    for (const y of [0.86, 0.95, 1.035])
      ring(suit, y === 0.95 ? gold : bronze, 0, y, 0, 0.49, 0.065, pi / 2);
    oval(suit, bronze, 0, 1.27, 0, 0.536, 0.556, 0.516);
    port(suit, 1.28, 0.422, 0.385);
    for (let i = -1; i <= 1; i++)
      line(
        suit,
        iron,
        0.019,
        [i * 0.147, 1.01, 0.471],
        [i * 0.147, 1.285, 0.59],
        [i * 0.147, 1.55, 0.471],
      );
    port(suit, 0.57, 0.53, 0.142);
    for (const s of sides) {
      const x = s * 0.357;
      const boot = joint(body, x, 0, s * 0.14);
      loft(boot, black, [
        [0.07, 0.282, 0.441, 0, 0.087],
        [0.23, 0.281, 0.372, 0, 0.068],
        [0.41, 0.206, 0.244],
        [0.63, 0.213, 0.231],
        [0.86, 0.247, 0.251],
        [1.09, 0.212, 0.212],
      ]);
      loft(boot, sea, [
        [0.012, 0.309, 0.466, 0, 0.09],
        [0.145, 0.315, 0.463, 0, 0.09],
        [0.236, 0.28, 0.434, 0, 0.08],
        [0.289, 0.224, 0.24],
      ]);
      for (const y of [0.29, 0.42, 0.71])
        ring(boot, bronze, 0, y, 0, 0.238, 0.038, pi / 2);
      oval(boot, bronze, 0, 0.583, 0.186, 0.234, 0.204, 0.137);
      ring(boot, gold, 0, 0.59, 0.312, 0.107, 0.015);
      line(
        suit,
        black,
        0.066,
        [s * 0.424, 1.3, 0],
        [s * 0.661, 1.18, 0.18],
        [s * 0.538, 0.65, 0.472],
        [s * 0.29, 0.31, 0.392],
      );
      ring(suit, bronze, s * 0.502, 1.31, 0, 0.17, 0.039, 0, pi / 2);
      oval(suit, sea, s * 0.73, 0.665, 0, 0.401, 0.367, 0.437);
      ring(suit, bronze, s * 0.753, 0.605, 0, 0.415, 0.046, pi / 2);
      for (let i = 0; i < 5; i++) {
        const u = i * 0.52;
        oval(
          suit,
          gold,
          s * (0.751 + 0.382 * Math.cos(u)),
          0.675,
          0.408 * Math.sin(u),
          0.037,
          0.037,
          0.037,
        );
        const bx = s * (0.45 + i * 0.123),
          by = 0.837 + 0.25 * Math.sin(i * 3),
          bz = -0.205;
        line(
          suit,
          iron,
          0.043,
          [bx, 0.68, bz],
          [bx + 0.11 * s, by + 0.3, bz],
          [bx + 0.23 * s, by + 0.47, bz - 0.04],
        );
        point(
          suit,
          black,
          0.06,
          [bx + 0.23 * s, by + 0.45, bz - 0.04],
          [bx + 0.27 * s, by + 0.75, bz - 0.12],
        );
        point(
          suit,
          iron,
          0.049,
          [bx + 0.11 * s, by + 0.3, bz],
          [bx + 0.34 * s, by + 0.39, bz + 0.067],
        );
      }
      const arm = s === 1 ? anchor : new T.Group();
      suit.add(arm);
      arm.position.set(0.739 * s, 0.58, 0);
      line(
        arm,
        iron,
        0.215,
        [0, 0, 0],
        [s * 0.167, -0.112, 0.32],
        [s * 0.207, -0.05, 0.75],
      );
      for (const z of [0.32, 0.45, 0.67])
        ring(arm, bronze, s * 0.19, -0.09, z, 0.221, 0.038);
      oval(arm, sea, 0.182 * s, -0.08, 0.536, 0.24, 0.25, 0.232);
      oval(arm, black, 0.212 * s, -0.056, 0.816, 0.224, 0.21, 0.23);
      for (let k = 0; k < 4; k++)
        oval(
          arm,
          bronze,
          s * (0.081 + 0.084 * k),
          -0.101,
          0.987,
          0.061,
          0.14,
          0.08,
        );
      if (s < 0)
        motions.push((t, c, h) => {
          arm.rotation.x = 1.07 + 0.09 * Math.sin(t * 2) - c * 0.85 + h * 0.5;
        });
    }
    anchor.rotation.z = -0.66;
    const axe = joint(anchor, 0.214, -0.054, 0.827);
    line(axe, iron, 0.076, [0, -0.418, 0], [0, 1.33, 0]);
    ring(axe, bronze, 0, -0.462, 0, 0.131, 0.034);
    line(axe, bronze, 0.047, [-0.344, 0.253, 0], [0.344, 0.253, 0]);
    for (const s of sides) {
      line(
        axe,
        iron,
        0.089,
        [0, 1.29, 0],
        [s * 0.398, 1.186, 0],
        [s * 0.667, 0.79, 0],
      );
      point(axe, sea, 0.202, [s * 0.63, 0.887, 0], [s * 0.72, 0.46, 0]);
      line(
        axe,
        gold,
        0.013,
        [0, 1.355, 0.016],
        [s * 0.44, 1.224, 0.035],
        [s * 0.68, 0.87, 0.073],
      );
    }
    for (let i = 0; i < 7; i++)
      ring(
        axe,
        i % 2 ? bronze : iron,
        -0.071 * i,
        -0.635 - i * 0.093,
        0.008,
        0.072,
        0.018,
        0,
        i % 2 ? 1.27 : 0,
      );
    motions.push((t, c, h) => {
      suit.rotation.y = 0.055 * Math.sin(t * 1.6) + c * 0.39 - h * 0.76;
      suit.rotation.x = 0.025 * Math.sin(t * 2) - c * 0.13 + h * 0.36;
      anchor.rotation.z = -0.66 + c * 0.19 + h * 0.32;
    });
  } else if (name === "Drone de plage") {
    const core = joint(body, 0, 1);
    oval(core, iron, 0, 0, 0, 0.563, 0.357, 0.41);
    port(core, 0, 0.342, 0.237);
    for (const s of sides) {
      const wing = joint(core, 0.385 * s);
      loft(
        wing,
        bone,
        [
          [-0.18, 0.21, 0.295, 0.154 * s],
          [-0.026, 0.472, 0.377, 0.391 * s],
          [0.111, 0.497, 0.381, 0.445 * s],
          [0.158, 0.236, 0.21, 0.124 * s],
        ],
        8,
      );
      ring(wing, iron, 0.741 * s, 0.127, 0, 0.392, 0.074, pi / 2);
      ring(wing, hot, 0.741 * s, 0.134, 0, 0.329, 0.017, pi / 2);
      const rotor = joint(wing, 0.741 * s, 0.18, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i * pi * 2) / 3;
        point(
          rotor,
          black,
          0.061,
          [0, 0, 0],
          [0.32 * Math.cos(a), 0, 0.32 * Math.sin(a)],
        );
      }
      line(
        wing,
        iron,
        0.09,
        [0.163 * s, -0.096, 0],
        [0.233 * s, -0.261, 0.375],
      );
      oval(wing, hot, 0.235 * s, -0.272, 0.407, 0.066, 0.059, 0.044);
      motions.push((t, c, h) => {
        rotor.rotation.y = t * 21 * s;
        wing.rotation.z = s * (0.12 * Math.sin(3 * t) + c * 0.75 - h * 0.59);
      });
    }
    motions.push((t, c, h) => {
      core.position.y = 1 + 0.13 * Math.sin(t * 3) + c * 0.44 - h * 0.25;
      core.rotation.x = 0.19 - c * 0.35 + h * 0.44;
    });
  } else {
    const levi = name === "Léviathan de verre",
      scale = levi ? 1 : 0.86;
    const head = joint(body, 0, levi ? 1.9 : 1.04, 0.36);
    head.scale.setScalar(scale);
    const jaw = joint(head, 0, -0.12, 0.02);
    oval(head, levi ? glass : iron, 0, 0.134, 0, 0.554, 0.408, 0.586);
    oval(head, black, 0, -0.049, 0.276, 0.47, 0.184, 0.441);
    oval(jaw, sea, 0, -0.099, 0.335, 0.402, 0.132, 0.52);
    oval(head, bone, 0, 0.067, 0.482, 0.389, 0.15, 0.389);
    oval(head, iron, 0, 0.11, 0.744, 0.212, 0.099, 0.156);
    for (const s of sides) {
      oval(head, hot, 0.288 * s, 0.222, 0.489, 0.129, 0.048, 0.053, s * 0.47);
      point(
        head,
        bone,
        0.164,
        [s * 0.368, 0.264, 0.141],
        [s * 0.727, 0.88, -0.474],
      );
      for (let i = 0; i < 6; i++) {
        const a = 0.192 + i * 0.223,
          x = s * 0.36 * Math.sin(a),
          z = 0.392 + 0.404 * Math.cos(a);
        point(
          head,
          bone,
          0.044,
          [x, 0.039, z],
          [x, -0.126 - (i % 3) * 0.039, z + 0.036],
        );
        point(jaw, bone, 0.042, [x, -0.031, z - 0.05], [x, 0.104, z - 0.023]);
        point(
          head,
          levi ? glass : sea,
          0.128,
          [s * 0.421, 0.105 - i * 0.06, -0.12],
          [s * (0.83 + 0.073 * i), 0.43 - i * 0.216, -0.527],
        );
      }
    }
    motions.push((t, c, h) => {
      jaw.rotation.x = 0.24 + 0.075 * Math.sin(t * 4) + 0.74 * c - 0.86 * h;
      head.rotation.x = -0.41 * c + 0.52 * h;
      head.position.z = 0.36 - 0.16 * c + 0.68 * h;
    });
    if (levi) {
      for (let i = 0; i < 13; i++) {
        const q = i / 12,
          r = 0.514 - 0.341 * q,
          part = joint(
            body,
            0,
            1.87 - 1.54 * Math.sin(q * 2.35),
            -0.12 - i * 0.249,
          );
        oval(part, sea, 0, 0, 0, r, r * 0.973, r);
        ring(part, bronze, 0, 0, 0.033, r, 0.028);
        for (const s of sides)
          point(
            part,
            i % 2 ? glass : 0x79d4de,
            r * 0.42,
            [s * r * 0.43, r * 0.41, 0],
            [s * r * 1.51, r * 1.93, -0.33],
          );
        motions.push((t, c, h) => {
          part.position.x = Math.sin(q * 6 - t * 2) * q * 1.56;
          part.position.z = -0.12 - i * 0.249 + (0.53 * h - 0.13 * c) * (1 - q);
        });
      }
    } else {
      oval(body, iron, 0, 0.818, -0.55, 0.52, 0.451, 0.934);
      for (const s of sides)
        for (const z of [0.12, -1.03]) {
          const leg = joint(body, s * 0.394, 0.76, z);
          line(
            leg,
            sea,
            0.133,
            [0, 0, 0],
            [s * 0.112, -0.287, -0.165],
            [s * 0.156, -0.623, 0.027],
          );
          oval(leg, iron, s * 0.156, -0.616, 0.121, 0.19, 0.132, 0.239);
          for (let k = -1; k <= 1; k++)
            point(
              leg,
              bone,
              0.056,
              [s * 0.156 + k * 0.094, -0.604, 0.252],
              [s * 0.156 + k * 0.094, -0.732, 0.455],
            );
          motions.push((_t, c, h) => {
            leg.rotation.x = z > 0 ? c * 0.41 - h * 0.91 : 0;
          });
        }
    }
  }
  finish();
  return (t: number, progress: number) => {
    const c = T.MathUtils.smoothstep(progress, 0, 0.7),
      h = T.MathUtils.smoothstep(progress, 0.72, 1);
    for (const animate of motions) animate(t, c, h);
  };
}

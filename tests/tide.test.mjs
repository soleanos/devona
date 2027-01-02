import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chapters,
  readPath,
  resolveImpact,
  parryTime,
} from "../src/game/tide.ts";
test("Une garde tardive riposte, une garde expirée laisse passer le coup", () => {
  assert.equal(resolveImpact(2, 0, 0, parryTime - 0.29), "counter");
  assert.equal(resolveImpact(2, 0, 0, 0), "hit");
});
test("Un coup esquivé ne donne pas de contre gratuit", () => {
  for (const args of [
    [3.2, 0, 0],
    [1, 1.2, 0],
    [1, 0, 0.1],
  ])
    assert.equal(resolveImpact(...args, parryTime), "miss");
});
test("Les 64 combinaisons de choix sont rechargeables et les données corrompues sont ignorées", () => {
  for (let i = 0; i < 64; i++) {
    const path = chapters.map((_, j) => (i >> j) & 1);
    assert.deepEqual(readPath(JSON.stringify(path)), path);
    path.forEach((v, j) => assert.ok(chapters[j].echo[v]));
  }
  for (const v of ["[", "null", "[1,2]", "[0,0,1,1,1,1,0]", "false"])
    assert.deepEqual(readPath(v), []);
});
import { Duel } from "../src/game/duel.ts";
test("Un tour attend une commande, facture les PA et récompense le bon timing", () => {
  const d = new Duel(80, 20, true, 0);
  d.tick(100);
  d.input(1);
  assert.equal(d.phase, "choice");
  d.input(0);
  d.tick(0.9);
  d.input(0);
  assert.equal(d.life, 14);
  assert.equal(d.ap, 4);
  d.tick(0.7);
  d.tick(1.3);
  d.input(1);
  assert.equal(d.life, 10);
  d.tick(0.7);
  d.tick(0.83);
  d.input(0);
  d.tick(0.7);
  assert.equal(d.hp, 80);
  assert.equal(d.phase, "choice");
});
test("Une parade trop tôt verrouille la frappe, le bouclier réduit les dégâts", () => {
  const d = new Duel(80, 30, false, 1);
  d.input(3);
  d.tick(2);
  d.tick(1);
  d.input(1);
  assert.ok(d.locked);
  d.tick(2);
  assert.equal(d.hp, 75);
});
test("Rupture exige trois charges puis rend la main", () => {
  const d = new Duel(60, 40, true, 5);
  d.input(4);
  assert.equal(d.phase, "choice");
  d.sync = 3;
  d.input(4);
  d.tick(1.3);
  d.tick(1);
  assert.equal(d.phase, "choice");
  assert.equal(d.life, 28);
  assert.equal(d.sync, 0);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { attack, chapters, fresh, heroes, intent } from "../src/game/engine.js";

test("all classes can clear both encounters without the optional bonus", () => {
  for (let hero = 0; hero < heroes.length; hero++) {
    for (let day = 0; day < chapters.length; day++) {
      let r = { ...fresh(hero, day), stage: "fight" as const } as ReturnType<
        typeof fresh
      >;
      for (let i = 0; i < 20 && r.stage === "fight" && r.hp > 0; i++)
        r = attack(r, r.focus === 2 ? 3 : intent(r));
      assert.equal(
        r.stage,
        "won",
        heroes[hero].name + " / " + chapters[day].topic,
      );
      assert.ok(r.hp > 0);
      assert.equal(r.boss, 0);
    }
  }
});
test("wrong strategy deals less damage, increases incoming damage and does not charge Rupture", () => {
  const r = { ...fresh(0), stage: "fight" as const };
  const right = attack(r, intent(r)),
    wrong = attack(r, (intent(r) + 1) % 3);
  assert.ok(right.boss < wrong.boss);
  assert.ok(right.hp > wrong.hp);
  assert.equal(right.focus, 1);
  assert.equal(wrong.focus, 0);
});
test("Rupture needs two charges and deals 50 damage without retaliation", () => {
  let r = { ...fresh(1), stage: "fight" as const } as ReturnType<typeof fresh>;
  assert.equal(attack(r, 3), r);
  r = attack(r, intent(r));
  r = attack(r, intent(r));
  assert.equal(r.focus, 2);
  const next = attack(r, 3);
  assert.equal(next.focus, 0);
  assert.equal(next.boss, Math.max(0, r.boss - 50));
  assert.equal(next.hp, r.hp);
});
test("terminal states and invalid actions reject attacks", () => {
  const r = { ...fresh(1), stage: "fight" as const };
  for (const dead of [
    { ...r, hp: 0 },
    { ...r, stage: "won" as const },
    fresh(1),
  ]) {
    assert.equal(attack(dead, 0), dead);
  }
  for (const i of [-1, 4, 0.5, NaN]) assert.equal(attack(r, i), r);
});
test("class passives and optional relationship bonuses apply", () => {
  const run = (i: number, bond: number) => ({
    ...fresh(i),
    stage: "fight" as const,
    bond,
  });
  const normal = attack(run(0, 0), 1),
    boost = attack(run(0, 1), 1);
  assert.equal(normal.boss - boost.boss, 4);
  assert.equal(attack(run(0, 2), 1).hp - normal.hp, 3);
  assert.equal(attack(run(1, 0), 1).hp, 114);
  assert.equal(attack(run(2, 0), 1).hp, 97);
});

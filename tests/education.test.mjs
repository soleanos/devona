import { test } from "node:test";
import assert from "node:assert/strict";
import { SANDBOX_CHALLENGES, runSandboxCode } from "../src/game/sandbox.ts";
import { INCIDENTS, incidentPassed } from "../src/game/incidents.ts";

test("identifiants de défis uniques et solutions valides", () => {
  assert.equal(new Set(SANDBOX_CHALLENGES.map(c => c.id)).size, SANDBOX_CHALLENGES.length);
  for (const challenge of SANDBOX_CHALLENGES) {
    assert.equal(runSandboxCode(challenge, challenge.solutionCode).allPassed, true, challenge.id);
  }
});
test("erreurs de code retournées sans exception", () => {
  assert.equal(runSandboxCode(SANDBOX_CHALLENGES[0], "function {").allPassed, false);
  assert.equal(runSandboxCode(SANDBOX_CHALLENGES[0], "function totalDegats(){throw Error('test')}").allPassed, false);
});
test("incidents : toutes les bonnes décisions sont nécessaires", () => {
  assert.equal(new Set(INCIDENTS.map(c=>c.id)).size, INCIDENTS.length);
  for (const incident of INCIDENTS) {
    const correct = incident.steps.map(s => s.correct);
    assert.ok(incidentPassed(incident, correct));
    assert.ok(!incidentPassed(incident, []));
    for (let i=0;i<correct.length;i++) {
      const wrong = [...correct];
      wrong[i] = (wrong[i]+1) % incident.steps[i].options.length;
      assert.ok(!incidentPassed(incident, wrong));
    }
  }
});

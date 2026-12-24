import test from "node:test";
import assert from "node:assert/strict";
import { simulate } from "./model.js";
test("retry accounting conserves clients, respects outage and bounds attempts", () => {
  for (const policy of ["Fixed", "Exponential", "Randomized"]) {
    const config = { clients: 500, outage: 6, capacity: 35, seed: 17 };
    const result = simulate(config, policy);
    assert.equal(result.completed + result.exhausted + result.pending, 500);
    assert.ok(result.attempts <= 6000);
    assert.ok(result.p95 >= 6);
    assert.deepEqual(simulate(config, policy), result);
    assert.equal(
      simulate({ ...config, clients: 20, outage: 0 }, policy).attempts,
      20,
    );
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { levels } from "./levels.js";
test("room and voice windows stay separate, including the first speech peak", () => {
  const samples = Array.from({ length: 100 }, (_, i) => ({
    power: i < 30 ? 0.0001 : 0.01,
    peak: i === 30 ? 0.99 : 0.1,
  }));
  const result = levels(samples);
  assert.equal(result.clipped, 1);
  assert.equal(result.quiet.toFixed(1), "-40.0");
  assert.equal(result.speech.toFixed(1), "-20.0");
});

import test from "node:test";
import assert from "node:assert/strict";
import { estimate } from "./model.js";
test("setup time lowers effective pay, fees apply only to accepted clips", () => {
  assert.deepEqual(
    estimate({
      minutes: 60,
      extra: 30,
      fee: 10,
      pass: 50,
      rate: 10,
      target: 5,
    }),
    { net: 4.5, effective: 3, required: 16.67 },
  );
});

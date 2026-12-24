import test from "node:test";
import assert from "node:assert/strict";
import { plan } from "./model.js";
test("constant power target", () => {
  const report = plan("Fan,50,2\nLED,10,2", 240, 4);
  assert.equal(report.runtime, 2);
  assert.equal(report.cut, 60);
  assert.throws(() => plan("Fan,20,-1", 100, 1));
});

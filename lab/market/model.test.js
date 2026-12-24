import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "./model.js";
test("sessions ordered, duplicate dates rejected, drawdown relative to prior peak", () => {
  const csv = "2026-01-03,75,80\n2026-01-02,100,0\n2026-01-01,80,1";
  const result = analyze(csv);
  assert.deepEqual(
    [result.start, result.end, result.rows[2].drawdown],
    [1, 2, -25],
  );
  assert.throws(() => analyze(csv + "\n2026-01-01,1,1"));
  assert.throws(() => analyze(csv + "\n2026-02-30,1,1"));
});

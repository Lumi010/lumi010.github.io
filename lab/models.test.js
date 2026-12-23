import test from "node:test";
import assert from "node:assert/strict";
import { simulate, trace } from "./cache/model.js";
import { plan } from "./backup/model.js";
import { analyze } from "./market/model.js";

test("cache capacity, repeated keys and FIFO anomaly", () => {
  const sequence = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  assert.deepEqual(simulate([1, 1, 2, 2], 1), { FIFO: 2, LRU: 2, Clock: 2 });
  assert.equal(simulate(sequence, 3).FIFO, 3);
  assert.equal(simulate(sequence, 4).FIFO, 2);
  assert.deepEqual(simulate(trace("scan", 1), 64), {
    FIFO: 0,
    LRU: 0,
    Clock: 0,
  });
  assert.deepEqual(trace("mixed", 4), trace("mixed", 4));
});
test("constant power target", () => {
  const report = plan("Fan,50,2\nLED,10,2", 240, 4);
  assert.equal(report.runtime, 2);
  assert.equal(report.cut, 60);
  assert.throws(() => plan("Fan,20,-1", 100, 1));
});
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

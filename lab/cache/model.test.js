import test from "node:test";
import assert from "node:assert/strict";
import { simulate, trace } from "./model.js";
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

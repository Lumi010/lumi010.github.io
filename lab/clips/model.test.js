import test from "node:test";
import assert from "node:assert/strict";
import { coverage, timestamp } from "./model.js";
test("coverage excludes overlaps and keeps gaps", () => {
  assert.equal(
    coverage([
      { start: 5, end: 9 },
      { start: 2, end: 6 },
      { start: 10, end: 11 },
      { start: 3, end: 4 },
    ]),
    8,
  );
  assert.equal(timestamp(3723999), "01:02:03.999");
});

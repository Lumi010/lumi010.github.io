import test from "node:test";
import assert from "node:assert/strict";
import { parse, schedule } from "./model.js";
test("arrivals precede requeue at quantum boundary", () => {
  const jobs = parse("A,0,6\nB,2,1\nC,15,1");
  const result = schedule(jobs, "RR", 2);
  assert.equal(result.jobs[1].response, 0);
  assert.equal(result.jobs[0].turnaround, 7);
  assert.equal(result.jobs[2].wait, 0);
  assert.equal(result.time, 16);
});
test("non-preemptive shortest job and idle gaps", () => {
  const result = schedule(parse("A,3,4\nB,4,6\nC,4,1"), "SJF", 1);
  assert.deepEqual(
    result.segments.map((r) => r.id),
    [0, 2, 1],
  );
  assert.equal(result.time, 14);
});

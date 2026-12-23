import test from "node:test";
import assert from "node:assert/strict";
import { parse, schedule } from "./model.js";
import { match } from "../credits/model.js";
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
test("credit matching uses hundredths and rejects duplicate course codes", () => {
  assert.equal(match("Math,1.1", "A,math,0.8\nB,Math,0.3")[0].missing, 0);
  assert.throws(() => match("Math,3", "A,Math,1\na,Math,2"));
  assert.throws(() => match("Math,3", "A,English,2"));
});

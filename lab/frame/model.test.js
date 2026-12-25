import test from "node:test";
import assert from "node:assert/strict";
import { validate, restore, audit, timeline, csv } from "./model.js";
import { archive } from "./storage.js";
const row = (start, end) => ({
  start,
  end,
  label: "Test",
  note: "",
  approved: false,
});
test("Overlapping labels use union coverage and reuse free lanes", () => {
  const rows = validate([row(5, 6), row(1, 8), row(2, 5), row(9, 10)], 10);
  const result = audit(rows, 10);
  assert.deepEqual(result.gaps, [
    [0, 1],
    [8, 9],
  ]);
  assert.equal(result.coverage, 0.8);
  assert.equal(result.overlaps.size, 3);
  assert.deepEqual(timeline(rows), [0, 1, 1, 0]);
});
test("Adjacent intervals need no review for overlap", () => {
  const a = audit([row(0, 4), row(4, 5)], 5);
  assert.equal(a.coverage, 1);
  assert.equal(a.overlaps.size, 0);
});
test("Invalid times rejected before import", () => {
  for (const r of [row(-1, 1), row(0, 0), row(1, 7), row(0.1, 3)])
    assert.throws(() => validate([r], 5));
});
test("Projects round trip only against matching footage", () => {
  const data = JSON.parse(archive("abc", 5, [row(0, 2)]));
  assert.deepEqual(restore(data, "abc", 5), data.rows);
  assert.throws(() => restore(data, "other", 5));
  assert.throws(() => restore(data, "abc", 4));
});
test("CSV escapes quotes and neutralizes formula prefixes", () => {
  const result = csv([{ ...row(0, 2), label: "=5", note: 'a,"b"' }]);
  assert.ok(result.includes('"\'=5","a,""b"""'));
});
import { subtitles } from "./model.js";
test("WebVTT retains hours, milliseconds and literal tags", () => {
  assert.equal(
    subtitles([{ ...row(3600001, 3601234), note: "<b>\n\nA" }]),
    "WEBVTT\n\n01:00:00.001 --> 01:00:01.234\nTest\n&lt;b&gt; A\n\n",
  );
});

import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

test("published table matches the 12-slot experiment", () => {
  const report = readFileSync(new URL("README.md", import.meta.url), "utf8");
  const data = readFileSync(new URL("results.csv", import.meta.url), "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(1);
  const names = {
    local: "Hot working set",
    mixed: "Mixed",
    uniform: "Uniform",
    scan: "Sequential",
  };
  assert.equal(data.length, 24);
  for (const [pattern, name] of Object.entries(names)) {
    const row = data
      .find((line) => line.startsWith(pattern + ",12,"))
      .split(",");
    assert.equal(Number(row[2]), 2000);
    const fields = report
      .split(/\r?\n/)
      .find((line) => line.startsWith("| " + name + " |"))
      .split("|")
      .map((column) => column.trim());
    for (const i of [3, 4, 5, 6]) {
      const value = Number.parseFloat(fields[i - 1]);
      assert.ok(
        Math.abs(value - Number(row[i])) <= 0.005,
        pattern + " " + fields[i - 1],
      );
    }
  }
});

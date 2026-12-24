import { test } from "node:test";
import assert from "node:assert/strict";
import { fingerprint, issue, archiveName } from "./rules.js";
import { samples } from "./samples.js";

test("same contents under different filenames flag both rows", async () => {
  const rows = await Promise.all(samples().map(async file => ({
    file, format: "PDF", name: file.name, limit: 2, info: await fingerprint(file)
  })));
  assert.equal(issue(rows[0], rows), "");
  assert.equal(issue(rows[2], rows), "Duplicate of row 4");
  assert.equal(issue(rows[3], rows), "Duplicate of row 3");
  rows.pop();
  assert.equal(issue(rows[2], rows), "");
  rows[0].name = "../../abc";
  assert.equal(archiveName(rows[0], 0), "01--abc.pdf");
});

test("reject renamed text and files above the decimal byte budget", async () => {
  const file = new File(["example"], "scan.pdf");
  const row = {name:"scan", file, format:"PDF", limit:1, info:await fingerprint(file)};
  assert.match(issue(row, [row]), /format/);
  row.file = new File([new Uint8Array(1_000_001)], "big.pdf");
  assert.match(issue(row, [row]), /Over/);
});
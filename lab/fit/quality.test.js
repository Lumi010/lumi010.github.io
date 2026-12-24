import test from "node:test";
import assert from "node:assert/strict";
import { fitQuality } from "./quality.js";
test("quality accepts the limit exactly and signals when it needs fewer pixels", async () => {
  const encode = (q) => ({ size: Math.round(q * 100) });
  assert.equal((await fitQuality(75, encode)).size, 75);
  assert.equal(await fitQuality(44, encode), undefined);
  await assert.rejects(
    fitQuality(60, () => null),
    /encode/,
  );
});

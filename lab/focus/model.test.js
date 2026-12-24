import test from "node:test";
import assert from "node:assert/strict";
import { inspect } from "./model.js";
test("flat image and high contrast center", () => {
  const image = new Uint8ClampedArray(100).fill(255);
  const blank = inspect(image, 5, 5);
  assert.equal(blank.detail, 0);
  assert.equal(blank.bright, 100);
  image.fill(0, 48, 51);
  const spot = inspect(image, 5, 5);
  assert.equal(spot.dark, 4);
  assert.ok(spot.detail > 0);
  assert.equal(spot.edges[12], 1020);
});

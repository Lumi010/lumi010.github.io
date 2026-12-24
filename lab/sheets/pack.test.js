import { pack } from "./pack.js";
import assert from "node:assert/strict";
import test from "node:test";
test("single full-page label and no-fit dimensions", () => {
  assert.equal(pack(2100, 2970, 2100, 2970, 0, 0).length, 1);
  assert.equal(pack(2100, 2970, 3000, 3000, 0, 0).length, 0);
});
test("mixed orientations preserve margins, shape and gaps", () => {
  for (let w = 220; w <= 830; w += 33) {
    const rows = pack(2100, 2970, w, 408, 80, 20);
    rows.forEach((a, i) => {
      assert.equal(a.width * a.height, w * 408);
      assert.ok(
        a.x >= 80 &&
          a.y >= 80 &&
          a.x + a.width <= 2020 &&
          a.y + a.height <= 2890,
      );
      for (const b of rows.slice(i + 1))
        assert.ok(
          a.x + a.width + 20 <= b.x ||
            b.x + b.width + 20 <= a.x ||
            a.y + a.height + 20 <= b.y ||
            b.y + b.height + 20 <= a.y,
        );
    });
  }
});

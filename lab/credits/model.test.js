import test from "node:test";
import assert from "node:assert/strict";
import { match } from "./model.js";
test("credit matching uses hundredths and rejects duplicate course codes", () => {
  assert.equal(match("Math,1.1", "A,math,0.8\nB,Math,0.3")[0].missing, 0);
  assert.throws(() => match("Math,3", "A,Math,1\na,Math,2"));
  assert.throws(() => match("Math,3", "A,English,2"));
});

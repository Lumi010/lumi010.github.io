import { driver, advance, boost } from "./race.js";
import test from "node:test";
import assert from "node:assert/strict";
import { evaluate, train, course, randomSource } from "./agent.js";
test("trained policy beats random on fixed unseen courses", () => {
  const baseline = evaluate(train(0).table);
  const trained = evaluate(train(250).table);
  assert.ok(trained.pads > baseline.pads + 0.35);
  assert.ok(trained.blocks < baseline.blocks);
  assert.deepEqual(train(15), train(15));
});
test("charge consumed once and impacts cancel nitro", () => {
  const car = driver();
  const track = course(randomSource(12));
  assert.equal(boost(car), false);
  car.charge = 3;
  assert.equal(boost(car), true);
  assert.equal(boost(car), false);
  car.distance = 0.999;
  car.x = car.lane = track[0].block;
  assert.equal(advance(car, 0.01, track), -3);
  assert.equal(car.nitro, 0);
  assert.equal(car.passed, 1);
});
test("a gate scores only once, including penalties and clear lanes", () => {
  const car = driver();
  const track = [
    { pad: 1, block: 2 },
    { pad: 0, block: 1 },
    { pad: 0, block: 2 },
  ];
  for (const [index, total] of [2, -1, -1].entries()) {
    car.distance = index + 0.999;
    advance(car, 0.01, track);
    advance(car, 0.01, track);
    assert.equal(car.score, total);
  }
  assert.equal(car.crashes, 1);
  assert.equal(car.hits, 1);
});

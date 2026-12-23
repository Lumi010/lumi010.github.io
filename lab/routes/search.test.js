import { test } from "node:test";
import assert from "node:assert/strict";
import { solve, grid, goal, start } from "./search.js";
test("weighted map trades moves for cost", () => {
  const map = grid();
  const bfs = solve(map, "BFS");
  const optimal = solve(map, "Dijkstra");
  assert.ok(bfs.path.length < optimal.path.length);
  assert.ok(bfs.cost > optimal.cost);
  assert.equal(solve(map, "A*").cost, optimal.cost);
});
test("reachable and disconnected terrain", () => {
  const map = grid().fill(0);
  map[start] = map[goal] = 1;
  for (const method of ["A*", "Dijkstra", "BFS"]) {
    assert.deepEqual(solve(map, method).path, []);
    assert.equal(solve(grid().fill(1), method).cost, 28);
  }
});
test("A* matches Dijkstra across seeded layouts", () => {
  let seed = 3;
  for (let i = 0; i < 100; i++) {
    const cells = grid().map(() => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return [0, 1, 1, 6][seed >>> 30];
    });
    cells[start] = cells[goal] = 1;
    assert.equal(solve(cells, "A*").cost, solve(cells, "Dijkstra").cost);
  }
});

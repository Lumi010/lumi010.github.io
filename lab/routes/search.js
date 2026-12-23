export const columns = 31,
  rows = 19;
export const start = columns * 9 + 1,
  goal = columns * 10 - 2;
export function grid() {
  const cells = Array(columns * rows).fill(1);
  for (let i = 7; i < 23; i++) cells[9 * columns + i] = 6;
  for (let y = 3; y < 17; y++) if (y !== 9) cells[y * columns + 20] = 0;
  for (let y = 0; y < 13; y++) if (y !== 9) cells[y * columns + 10] = 0;
  return cells;
}
export function solve(cells, method) {
  const queue = [start],
    previous = new Map(),
    cost = new Map([[start, 0]]);
  const settled = new Set();
  const heuristic = (node) =>
    Math.abs((node % columns) - (goal % columns)) +
    Math.abs(Math.floor(node / columns) - 9);
  function priority(node) {
    return cost.get(node) + (method === "A*" ? heuristic(node) : 0);
  }
  while (queue.length) {
    if (method !== "BFS") queue.sort((a, b) => priority(a) - priority(b));
    const node = queue.shift();
    if (settled.has(node)) continue;
    settled.add(node);
    if (node === goal) break;
    const neighbors = [node - columns, node + columns];
    if (node % columns) neighbors.push(node - 1);
    if (node % columns < columns - 1) neighbors.push(node + 1);
    for (const next of neighbors) {
      if (!cells[next] || settled.has(next)) continue;
      const candidate = cost.get(node) + cells[next];
      if (cost.has(next) && (method === "BFS" || candidate >= cost.get(next)))
        continue;
      cost.set(next, candidate);
      previous.set(next, node);
      queue.push(next);
    }
  }
  const path = [];
  if (settled.has(goal))
    for (let n = goal; n !== undefined; n = previous.get(n)) path.push(n);
  return { path: path.reverse(), cost: cost.get(goal), explored: [...settled] };
}

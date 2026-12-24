export const length = 32;
export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function course(random) {
  return Array.from({ length }, () => {
    const pad = Math.floor(random() * 3);
    return { pad, block: (pad + 1 + Math.floor(random() * 2)) % 3 };
  });
}
export const reward = (lane, gate) =>
  lane === gate.pad ? 2 : lane === gate.block ? -3 : 0;
export const move = (lane, action) =>
  Math.max(0, Math.min(2, lane + action - 1));
export function values(table, lane, gate) {
  const key = lane * 9 + gate.pad * 3 + gate.block;
  return (table[key] ??= [0, 0, 0]);
}
export function choose(row, random, epsilon = 0) {
  if (random() < epsilon) return Math.floor(random() * 3);
  const best = Math.max(...row);
  const ties = [0, 1, 2].filter((a) => row[a] === best);
  return ties[Math.floor(random() * ties.length)];
}
export function train(count) {
  const table = [],
    history = [],
    random = randomSource(86);
  for (let episode = 0; episode < count; episode++) {
    const gates = course(random);
    let lane = 1,
      total = 0;
    for (let i = 0; i < length; i++) {
      const row = values(table, lane, gates[i]);
      const action = choose(
        row,
        random,
        Math.max(0.07, 0.85 * Math.exp(-episode / 40)),
      );
      lane = move(lane, action);
      const score = reward(lane, gates[i]);
      const future =
        i === length - 1 ? 0 : Math.max(...values(table, lane, gates[i + 1]));
      row[action] += 0.16 * (score + 0.8 * future - row[action]);
      total += score;
    }
    history.push(total);
  }
  return { table, history };
}
export function evaluate(table) {
  const random = randomSource(93478);
  let pads = 0,
    blocks = 0;
  for (let trial = 0; trial < 64; trial++) {
    let lane = 1;
    for (const g of course(random)) {
      lane = move(lane, choose(values(table, lane, g), random));
      if (lane === g.pad) pads++;
      if (lane === g.block) blocks++;
    }
  }
  return { pads: pads / (64 * length), blocks: blocks / (64 * length) };
}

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
export function driver() {
  return {
    lane: 1,
    x: 1,
    distance: 0,
    charge: 0,
    speed: 0,
    slow: 0,
    nitro: 0,
    passed: 0,
    hits: 0,
    score: 0,
    crashes: 0,
  };
}
export function advance(car, dt, gates) {
  car.x +=
    Math.sign(car.lane - car.x) * Math.min(Math.abs(car.lane - car.x), dt * 6);
  const speed =
    car.slow > 0 ? 0.52 : car.nitro > 0 ? 1.75 : car.speed > 0 ? 1.27 : 1;
  car.distance += dt * speed * 0.94;
  for (const timer of ["slow", "nitro", "speed"])
    car[timer] = Math.max(0, car[timer] - dt);
  if (car.passed < length && car.distance >= car.passed + 1) {
    const result = reward(Math.round(car.x), gates[car.passed++]);
    car.score += result;
    if (result === 2) {
      car.hits++;
      car.charge = Math.min(3, car.charge + 1);
      car.speed = 0.53;
    }
    if (result === -3) {
      car.crashes++;
      car.slow = 0.72;
      car.speed = car.nitro = 0;
    }
    return result;
  }
}
export function boost(car) {
  if (car.charge < 3 || car.slow > 0 || car.nitro > 0) return false;
  car.nitro = 1.35;
  car.charge = 0;
  return true;
}

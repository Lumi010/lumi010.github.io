import { length, reward } from "./agent.js";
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

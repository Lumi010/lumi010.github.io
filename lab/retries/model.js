export function simulate({ clients, outage, capacity, seed }, policy) {
  const horizon = 120;
  const queue = Array.from({ length: horizon + 1 }, () => []);
  const traffic = [];
  const success = [];
  queue[0] = Array(clients).fill(1);
  let exhausted = 0;
  for (let t = 0; t <= horizon; t++) {
    const requests = queue[t];
    traffic.push(requests.length);
    let remaining = t < outage ? 0 : capacity;
    for (const attempt of requests) {
      if (remaining > 0) {
        remaining--;
        success.push(t);
        continue;
      }
      if (attempt === 12) {
        exhausted++;
        continue;
      }
      let delay = policy === "Fixed" ? 2 : Math.min(32, 2 ** (attempt - 1));
      if (policy === "Randomized") {
        seed = (1664525 * seed + 1013904223) >>> 0;
        delay = 1 + Math.floor((seed / 4294967296) * delay);
      }
      if (t + delay <= horizon) queue[t + delay].push(attempt + 1);
    }
  }
  return {
    policy,
    traffic,
    completed: success.length,
    exhausted,
    pending: clients - success.length - exhausted,
    attempts: traffic.reduce((a, b) => a + b, 0),
    p95: success[Math.ceil(success.length * 0.95) - 1],
  };
}

export function trace(pattern, seed) {
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  return Array.from({ length: 4096 }, (_, i) => {
    if (pattern === "scan" || (pattern === "mixed" && i % 512 < 256))
      return i % 128;
    if (pattern !== "uniform" && random() < 0.85)
      return Math.floor(random() * 8);
    return Math.floor(random() * 128);
  });
}
export function simulate(stream, size) {
  const fifo = new Set(),
    lru = new Set(),
    clock = new Map(),
    pages = [];
  let hand = 0;
  const hits = { LRU: 0, FIFO: 0, Clock: 0 };
  for (const page of stream) {
    if (fifo.has(page)) hits.FIFO++;
    else {
      if (fifo.size === size) fifo.delete(fifo.values().next().value);
      fifo.add(page);
    }
    if (lru.delete(page)) hits.LRU++;
    else if (lru.size === size) lru.delete(lru.keys().next().value);
    lru.add(page);
    if (clock.has(page)) hits.Clock++;
    else {
      while (clock.get(pages[hand])) {
        clock.set(pages[hand], false);
        hand = (hand + 1) % size;
      }
      clock.delete(pages[hand]);
      pages[hand] = page;
      hand = (hand + 1) % size;
    }
    clock.set(page, true);
  }
  return hits;
}
export function experiment(pattern, seed, size) {
  const rows = [];
  for (let i = 0; i < 30; i++) {
    const stream = trace(pattern, seed + i);
    for (const slots of new Set([1, 2, 4, 8, 16, 32, 64, size])) {
      rows.push({ pattern, seed: seed + i, slots, ...simulate(stream, slots) });
    }
  }
  return rows;
}

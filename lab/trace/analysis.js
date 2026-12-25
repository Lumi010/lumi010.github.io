const finite = (n) => Number.isFinite(n) && n >= 0;
export const phases = ["blocked", "dns", "connect", "send", "wait", "receive"];
export function parseHar(data) {
  const entries = data?.log?.entries;
  if (!Array.isArray(entries) || entries.length > 30000)
    throw Error("Choose a HAR with up to 30,000 requests.");
  const rows = [];
  for (const entry of entries) {
    const start = Date.parse(entry?.startedDateTime),
      response = entry?.response;
    if (
      !Number.isFinite(start) ||
      !response ||
      !finite(entry.time) ||
      entry.time > 86400000
    )
      continue;
    let url;
    try {
      url = new URL(entry.request.url);
    } catch {
      continue;
    }
    if (!["http:", "https:"].includes(url.protocol)) continue;
    const method = String(entry.request.method || "GET")
      .toUpperCase()
      .slice(0, 16);
    const type = String(response.content?.mimeType || "unknown")
      .split(";")[0]
      .toLowerCase();
    const timings = phases.map((p) =>
      finite(entry.timings?.[p]) ? entry.timings[p] : 0,
    );
    const total = timings.reduce((a, b) => a + b, 0);
    // HAR includes TLS within connect. Never add ssl a second time.
    const scale = total > entry.time ? entry.time / total : 1;
    const status = Number.isInteger(response.status) ? response.status : 0;
    rows.push({
      start,
      method,
      type,
      host: url.host,
      path: url.pathname,
      key: method + " " + url.origin + url.pathname,
      status,
      error: status === 0 || status >= 400,
      bytes: finite(response.bodySize) ? response.bodySize : null,
      time: entry.time,
      parts: [
        ...timings.map((n) => n * scale),
        Math.max(0, entry.time - total),
      ],
    });
  }
  if (!rows.length) throw Error("No timed HTTP requests found.");
  rows.sort((a, b) => a.start - b.start);
  const origin = rows[0].start;
  for (const r of rows) r.start -= origin;
  return { rows, skipped: entries.length - rows.length };
}
export function metrics(rows) {
  const times = rows.map((r) => r.time).sort((a, b) => a - b);
  const events = rows
    .flatMap((r) =>
      r.time
        ? [
            [r.start, 1],
            [r.start + r.time, -1],
          ]
        : [],
    )
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let live = 0,
    peak = 0,
    busy = 0,
    last = 0;
  for (const [t, d] of events) {
    if (live) busy += t - last;
    live += d;
    peak = Math.max(peak, live);
    last = t;
  }
  return {
    count: rows.length,
    span: Math.max(0, ...rows.map((r) => r.start + r.time)),
    busy,
    peak,
    p95: times[Math.ceil(times.length * 0.95) - 1] ?? 0,
    bytes: rows.reduce((s, r) => s + (r.bytes ?? 0), 0),
    unknown: rows.filter((r) => r.bytes === null).length,
    errors: rows.filter((r) => r.error).length,
  };
}
export function compare(before, after) {
  const groups = new Map();
  for (const [side, rows] of [
    ["before", before],
    ["after", after],
  ]) {
    for (const r of rows) {
      if (!groups.has(r.key))
        groups.set(r.key, {
          key: r.key,
          before: 0,
          after: 0,
          oldCount: 0,
          newCount: 0,
        });
      const g = groups.get(r.key);
      g[side] += r.time;
      g[side === "before" ? "oldCount" : "newCount"]++;
    }
  }
  return [...groups.values()]
    .map((g) => ({ ...g, delta: g.after - g.before }))
    .sort((a, b) => b.delta - a.delta);
}
export function check(stats, limits) {
  return ["span", "p95", "bytes", "errors"].map((key) => {
    const limit = limits[key];
    if (!finite(limit)) throw Error("Expected a nonnegative budget for " + key);
    return {
      key,
      limit,
      value: stats[key],
      state:
        stats[key] > limit
          ? "over"
          : key === "bytes" && stats.unknown
            ? "unknown"
            : "pass",
    };
  });
}
export function report(trace, limits) {
  const stats = metrics(trace.rows);
  return {
    version: 1,
    skipped: trace.skipped,
    stats,
    budgets: check(stats, limits),
  };
}

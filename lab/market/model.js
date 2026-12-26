export function analyze(text, { requireVolume = true } = {}) {
  const lines = text.trim().split(/\r?\n/);
  const separator = lines[0].includes("\t") ? "\t" : ",";
  if (/^"?date"?\s*[,\t]/i.test(lines[0])) lines.shift();
  if (lines.length < 2 || lines.length > 20000)
    throw Error("Use 2–20,000 daily rows.");
  const rows = lines
    .map((line, i) => {
      const fields = line.split(separator === "\t" ? /\t/ : /,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map((field) => field.trim().replace(/^"|"$/g, ""));
      const [date, price, amount] = fields;
      const close = Number(price),
        volume = Number((amount ?? "0").replace(/(?<=\d),(?=\d{3}(?:,|$))/g, ""));
      if (
        (fields.length !== 3 && (requireVolume || fields.length !== 2)) ||
        !/^\d{4}-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date ||
        !(close > 0) ||
        !Number.isFinite(close) ||
        (fields.length === 3 && !amount) ||
        volume < 0 ||
        !Number.isSafeInteger(volume)
      )
        throw Error("Invalid date, price or volume on data row " + (i + 1));
      return { date, close, volume };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  let peak = 0,
    start = 0,
    end = 0,
    rolling = 0;
  rows.forEach((row, i) => {
    if (i && row.date === rows[i - 1].date)
      throw Error("Duplicate session " + row.date);
    if (row.close > rows[peak].close) peak = i;
    row.drawdown = 100 * (row.close / rows[peak].close - 1);
    if (row.drawdown < rows[end].drawdown) {
      start = peak;
      end = i;
    }
    rolling += row.close - (rows[i - 20]?.close || 0);
    row.average = rolling / Math.min(i + 1, 20);
  });
  return { rows, start, end };
}

export function describeDrop({ rows, start, end }) {
  if (start === end) return null;
  const preceding = rows.slice(Math.max(0, end - 20), end);
  const averageVolume = preceding.reduce((sum, row) => sum + row.volume, 0) / preceding.length;
  const recovery = rows.findIndex((row, index) => index > end && row.close >= rows[start].close);
  return {
    sessionsToLow: end - start,
    baselineSessions: preceding.length,
    averageVolume,
    volumeRatio: averageVolume > 0 ? rows[end].volume / averageVolume : null,
    recovery: recovery < 0 ? null : { date: rows[recovery].date, sessions: recovery - end },
    sessionsAfterLow: rows.length - 1 - end,
    gapToPeak: Math.max(0, 100 * (1 - rows.at(-1).close / rows[start].close)),
    rebounds: [5, 20].map((sessions) => ({
      sessions,
      change: rows[end + sessions]
        ? 100 * (rows[end + sessions].close / rows[end].close - 1)
        : null,
    })),
  };
}

export function compareDrop(history, benchmarkRows) {
  if (history.start === history.end) return null;
  const peak = history.rows[history.start];
  const low = history.rows[history.end];
  const benchmark = new Map(benchmarkRows.map((row) => [row.date, row.close]));
  const first = benchmark.get(peak.date);
  const last = benchmark.get(low.date);
  if (first === undefined || last === undefined)
    return { missing: [peak.date, low.date].filter((date) => !benchmark.has(date)) };
  const stockChange = 100 * (low.close / peak.close - 1);
  const benchmarkChange = 100 * (last / first - 1);
  return { peak: peak.date, low: low.date, stockChange, benchmarkChange, difference: stockChange - benchmarkChange };
}

export function screenSessions(rows, { minimumMove, minimumVolume }) {
  const matches = [];
  const first = Math.max(20, rows.length - 30);
  let assessed = 0;
  for (let index = first; index < rows.length; index++) {
    const row = rows[index];
    const baseline = rows.slice(index - 20, index);
    const averageVolume = baseline.reduce((total, session) => total + session.volume, 0) / 20;
    if (averageVolume === 0) continue;
    assessed++;
    const move = 100 * (row.close - rows[index - 1].close) / rows[index - 1].close;
    const relativeVolume = row.volume / averageVolume;
    if (Math.abs(move) >= minimumMove && relativeVolume >= minimumVolume) {
      matches.push({ index, date: row.date, move, relativeVolume });
    }
  }
  return { assessed, matches: matches.reverse() };
}

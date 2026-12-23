export function analyze(text) {
  const lines = text.trim().split(/\r?\n/);
  if (/^date,/i.test(lines[0])) lines.shift();
  if (lines.length < 2 || lines.length > 20000)
    throw Error("Use 2–20,000 daily rows.");
  const rows = lines
    .map((line, i) => {
      const fields = line.split(",").map((s) => s.trim());
      const [date, price, amount] = fields;
      const close = Number(price),
        volume = Number(amount);
      if (
        fields.length !== 3 ||
        !/^\d{4}-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date ||
        !(close > 0) ||
        !Number.isFinite(close) ||
        !amount ||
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

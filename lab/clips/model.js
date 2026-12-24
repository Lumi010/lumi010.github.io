export function coverage(rows) {
  let end = 0,
    total = 0;
  for (const row of [...rows].sort((a, b) => a.start - b.start)) {
    total += Math.max(0, row.end - Math.max(end, row.start));
    end = Math.max(end, row.end);
  }
  return total;
}
export function timestamp(ms) {
  const seconds = Math.floor(ms / 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    pad(Math.floor(seconds / 3600)) +
    ":" +
    pad(Math.floor(seconds / 60) % 60) +
    ":" +
    pad(seconds % 60) +
    "." +
    String(ms % 1000).padStart(3, "0")
  );
}

import { get, metrics, form, download } from "../ui.js";
import { analyze } from "./model.js";
const run = form(() => {
  const { rows, start, end } = analyze(get("data").value);
  const values = rows.map((r) => r.close);
  const low = Math.min(...values),
    span = Math.max(...values) - low || 1;
  const volume = Math.max(1, ...rows.map((r) => r.volume));
  const ctx = document.querySelector("canvas").getContext("2d");
  const step = 880 / (rows.length - 1);
  ctx.clearRect(0, 0, 960, 440);
  ctx.fillStyle = "#f4a84a44";
  ctx.fillRect(40 + start * step, 0, (end - start) * step, 440);
  ctx.fillStyle = "#a7cfe6";
  rows.forEach((r, i) =>
    ctx.fillRect(
      40 + i * step,
      410,
      Math.max(1, 0.65 * step),
      (-r.volume / volume) * 90,
    ),
  );
  ctx.beginPath();
  ctx.strokeStyle = "#6de9b7";
  ctx.lineWidth = 3;
  rows.forEach((r, i) =>
    ctx.lineTo(40 + i * step, 280 - (245 * (r.close - low)) / span),
  );
  ctx.stroke();
  const last = rows.at(-1);
  metrics({
    "Price change": (100 * (last.close / rows[0].close - 1)).toFixed(2) + "%",
    "Max drawdown": rows[end].drawdown.toFixed(2) + "%",
    "Trailing mean": last.average.toFixed(2),
  });
  get("range").textContent = rows[0].date + " — " + last.date;
  get("summary").textContent =
    (get("data").value === sample ? "Synthetic example. " : "") +
    (start === end
      ? "No decline."
      : "Largest decline from " +
        rows[start].date +
        " (" +
        rows[start].close +
        ") to " +
        rows[end].date +
        " (" +
        rows[end].close +
        ").");
  get("save").disabled = false;
  get("save").onclick = () =>
    download(
      "sessions.csv",
      new Blob([
        [
          "date,close,volume,drawdown_pct,trailing_mean",
          ...rows.map((r) => Object.values(r).join(",")),
        ].join("\n"),
      ]),
    );
});
const sample =
  "date,close,volume\n" +
  Array.from({ length: 90 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)))
    .filter((d) => d.getUTCDay() % 6)
    .map((d, i) =>
      [
        d.toISOString().slice(0, 10),
        (
          120 +
          i * 0.5 +
          Math.sin(i / 4) * 7 +
          2 * Math.sin(i * 2) -
          25 * Math.exp(-((i - 42) ** 2) / 38)
        ).toFixed(2),
        Math.round(250000 + 130000 * Math.cos(i * 1.7)),
      ].join(","),
    )
    .join("\n");
function reset() {
  get("data").value = sample;
  run();
}
get("data").oninput = () => {
  get("save").disabled = true;
  get("summary").textContent = "Results show the last valid run.";
};
get("reset").onclick = reset;
reset();

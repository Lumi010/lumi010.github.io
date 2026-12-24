import { get } from "../ui.js";

export function plotSessions(rows, start, end) {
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

  const chart = ctx.canvas;
  const series = ctx.getImageData(0, 0, chart.width, chart.height);
  const slider = get("session");
  slider.max = rows.length - 1;
  function inspect(index) {
    const { date, close, volume, drawdown } = rows[index];
    slider.value = index;
    get("quote").textContent = [date, "Close " + close.toFixed(2),
      "Volume " + volume.toLocaleString("en-US"), "Drawdown " + drawdown.toFixed(2) + "%"].join(" · ");
    ctx.putImageData(series, 0, 0);
    ctx.fillStyle = "#fff9";
    ctx.fillRect(40 + index * step, 16, 2, 396);
  }
  slider.oninput = () => inspect(slider.valueAsNumber);
  chart.onpointermove = (event) => {
    const rect = chart.getBoundingClientRect();
    const x = (event.clientX - rect.left) * chart.width / rect.width;
    inspect(Math.max(0, Math.min(rows.length - 1, Math.round((x - 40) / step))));
  };
  inspect(rows.length - 1);
}

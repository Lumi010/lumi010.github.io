import { get } from "../ui.js";

export function plotSessions(rows, start, end) {
  const values = rows.map(({ close }) => close);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = high - low || 1;
  const volume = Math.max(1, ...rows.map((row) => row.volume));
  const chart = document.querySelector("canvas");
  const ctx = chart.getContext("2d");
  const left = 84;
  const step = 844 / (rows.length - 1);
  const x = (index) => left + index * step;
  const y = (price) => 250 - (price - low) * 208 / span;
  ctx.clearRect(0, 0, chart.width, chart.height);
  ctx.fillStyle = "#f4a84a38";
  if (start !== end) ctx.fillRect(x(start), 24, x(end) - x(start), 336);

  ctx.font = "18px system-ui";
  for (const fraction of high === low ? [0] : [0, 0.25, 0.5, 0.75, 1]) {
    const price = low + fraction * span;
    const height = y(price);
    ctx.fillStyle = "#dde5dc";
    ctx.fillRect(left, height, 844, 1);
    ctx.fillStyle = "#425955";
    ctx.textAlign = "right";
    ctx.fillText(price.toLocaleString("en-US", { maximumFractionDigits: 2 }), left - 8, height + 5);
  }
  ctx.fillStyle = "#7798bb";
  rows.forEach((row, index) =>
    ctx.fillRect(x(index) - Math.min(6, step / 3), 356, Math.min(12, Math.max(1, step * 0.66)), -row.volume / volume * 72)
  );
  ctx.beginPath();
  ctx.strokeStyle = "#116356";
  ctx.lineWidth = 3;
  rows.forEach((row, index) => ctx.lineTo(x(index), y(row.close)));
  ctx.stroke();

  ctx.fillStyle = "#425955";
  ctx.textAlign = "left";
  ctx.fillText(rows[0].date, left, 384);
  ctx.textAlign = "right";
  ctx.fillText(rows.at(-1).date, x(rows.length - 1), 384);

  const series = ctx.getImageData(0, 0, chart.width, chart.height);
  const slider = get("session");
  slider.max = rows.length - 1;
  function inspect(index) {
    const { date, close, volume, drawdown } = rows[index];
    slider.value = index;
    get("quote").textContent = [date, "Close " + close.toFixed(2),
      "Volume " + volume.toLocaleString("en-US"), "Drawdown " + drawdown.toFixed(2) + "%"].join(" · ");
    ctx.putImageData(series, 0, 0);
    ctx.fillStyle = "#2e493b75";
    ctx.fillRect(x(index), 24, 2, 336);
  }
  slider.oninput = () => inspect(slider.valueAsNumber);
  chart.onpointermove = (event) => {
    const rect = chart.getBoundingClientRect();
    const chartX = (event.clientX - rect.left) * chart.width / rect.width;
    inspect(Math.max(0, Math.min(rows.length - 1, Math.round((chartX - left) / step))));
  };
  inspect(rows.length - 1);
}

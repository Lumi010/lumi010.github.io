import { get } from "../ui.js";

let resizeObserver;
let repaint;

export function plotSessions(rows, peak, low) {
  const canvas = document.querySelector("canvas");
  const context = canvas.getContext("2d");
  const background = document.createElement("canvas");
  const layer = background.getContext("2d");
  const slider = get("session");
  const range = get("chart-range");
  const drop = get("show-drop");
  let first = 0;
  let last = rows.length - 1;
  let selected = last;
  let geometry;

  slider.max = last;
  drop.disabled = peak === low;

  function setRange() {
    last = rows.length - 1;
    first = range.value === "all" ? 0 : Math.max(0, rows.length - Number(range.value));
    selected = Math.min(last, Math.max(first, selected));
    draw();
  }

  function draw() {
    const width = Math.round(canvas.clientWidth);
    const height = Math.round(canvas.clientHeight);
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = background.width = Math.round(width * scale);
    canvas.height = background.height = Math.round(height * scale);
    const left = width < 440 ? 52 : 74;
    const right = width - 14;
    const priceTop = 29;
    const priceBottom = Math.round(height * .66);
    const volumeTop = priceBottom + 35;
    const volumeBottom = height - 32;
    const visible = rows.slice(first, last + 1);
    const prices = visible.flatMap((row) => row.average ? [row.close, row.average] : [row.close]);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const padding = (max - min || max * .1 || 1) * .08;
    const floor = Math.max(0, min - padding);
    const ceiling = max + padding;
    const maxVolume = Math.max(1, ...visible.map((row) => row.volume));
    const step = (right - left) / (last - first || 1);
    const x = (index) => left + (index - first) * step;
    const y = (price) => priceBottom - (price - floor) / (ceiling - floor) * (priceBottom - priceTop);
    geometry = { left, step, x, y, volumeBottom };

    layer.setTransform(scale, 0, 0, scale, 0, 0);
    layer.font = "12px system-ui";
    layer.fillStyle = "#40554a";
    layer.fillText("Closing price", left, 16);
    layer.fillText("Volume", left, volumeTop - 13);
    if (peak !== low && low >= first && peak <= last) {
      const bandStart = x(Math.max(first, peak));
      const bandEnd = x(Math.min(last, low));
      layer.fillStyle = "#f4e8d5";
      layer.fillRect(bandStart, priceTop, bandEnd - bandStart, priceBottom - priceTop);
    }

    const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
    function gridLine(height, label) {
      layer.fillStyle = "#dde6e0";
      layer.fillRect(left, height, right - left, 1);
      layer.textAlign = "right";
      layer.fillStyle = "#40554a";
      layer.fillText(label, left - 7, height + 4);
      layer.textAlign = "left";
    }
    for (const fraction of [0, .25, .5, .75, 1]) {
      const price = floor + (ceiling - floor) * fraction;
      gridLine(y(price), price.toLocaleString("en", { maximumFractionDigits: 2, notation: price >= 10000 ? "compact" : "standard" }));
    }
    gridLine(volumeTop, compact.format(maxVolume));
    gridLine(volumeBottom, "0");

    visible.forEach((row, offset) => {
      const barWidth = Math.min(8, Math.max(.5, step * .62));
      const barHeight = (row.volume / maxVolume) * (volumeBottom - volumeTop);
      layer.fillStyle = "#8aadb8";
      layer.fillRect(x(first + offset) - barWidth / 2, volumeBottom - barHeight, barWidth, barHeight);
    });
    function line(key, color, dashed) {
      layer.beginPath();
      layer.setLineDash(dashed ? [5, 4] : []);
      layer.strokeStyle = color;
      layer.lineWidth = dashed ? 1.4 : 2;
      visible.forEach((row, index) => layer.lineTo(x(first + index), y(row[key])));
      layer.stroke();
      layer.setLineDash([]);
    }
    line("average", "#6960a4", true);
    line("close", "#116356", false);

    const ticks = Math.min(4, visible.length - 1, width < 460 ? 2 : 4);
    for (let tick = 0; tick <= ticks; tick++) {
      const index = first + Math.round((last - first) * tick / Math.max(1, ticks));
      layer.fillStyle = "#40554a";
      layer.textAlign = tick === 0 ? "left" : tick === ticks ? "right" : "center";
      layer.fillText(rows[index].date, x(index), height - 10);
    }
    inspect(selected);
  }

  function inspect(index) {
    selected = index;
    slider.value = index;
    const { date, close, volume, drawdown } = rows[index];
    const parts = [date, "Close " + close.toFixed(2), "Volume " + volume.toLocaleString("en-US"), "Drawdown " + drawdown.toFixed(2) + "%"];
    if (index > 0) {
      const previous = rows[index - 1].close;
      const move = (close - previous) / previous * 100;
      parts.splice(2, 0, "Day move " + (move > 0 ? "+" : "") + move.toFixed(2) + "%");
    }
    get("quote").textContent = parts.join(" · ");
    if (!geometry) return;
    const { x, y, volumeBottom } = geometry;
    const scale = Math.min(devicePixelRatio || 1, 2);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(background, 0, 0);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const position = x(index);
    context.fillStyle = "#425c52";
    context.fillRect(position, 29, 1, volumeBottom - 29);
    context.beginPath();
    context.arc(position, y(close), 4.5, 0, 2 * Math.PI);
    context.fillStyle = "#116356";
    context.fill();
    context.strokeStyle = "white";
    context.lineWidth = 1.5;
    context.stroke();
  }

  drop.onclick = () => {
    first = Math.max(0, peak - 5);
    last = Math.min(rows.length - 1, low + 5);
    selected = low;
    if (!range.querySelector('option[value="drop"]')) range.add(new Option("Biggest drop", "drop"));
    range.value = "drop";
    draw();
  };
  const oldDrop = range.querySelector('option[value="drop"]');
  if (oldDrop) oldDrop.remove();
  if (!range.value) range.value = "60";
  range.onchange = () => range.value === "drop" ? drop.click() : setRange();
  slider.oninput = () => {
    const index = slider.valueAsNumber;
    if (index < first || index > last) {
      range.value = "all";
      first = 0;
      last = rows.length - 1;
      selected = index;
      draw();
    } else {
      inspect(index);
    }
  };
  canvas.onpointermove = (event) => {
    if (!geometry || event.pointerType === "touch") return;
    const position = event.clientX - canvas.getBoundingClientRect().left;
    inspect(Math.max(first, Math.min(last, first + Math.round((position - geometry.left) / geometry.step))));
  };
  if (!resizeObserver) {
    resizeObserver = new ResizeObserver(() => repaint?.());
    resizeObserver.observe(canvas);
  }
  repaint = draw;
  setRange();
}

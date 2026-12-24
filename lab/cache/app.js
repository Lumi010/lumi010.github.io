import { get, number, metrics, bars, form, download } from "../ui.js";
const policies = ["LRU", "FIFO", "Clock"];
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const worker = new Worker("worker.js", { type: "module" });
const run = form(() => {
  get("settings").querySelector("button").disabled = true;
  get("export").disabled = true;
  const size = number("size");
  get("delta").textContent = "Running matched trials…";
  worker.onmessage = ({ data }) => {
    const trials = (n) => data.filter((r) => r.slots === n);
    const rate = (n, p) => (mean(trials(n).map((row) => row[p])) * 100) / 4096;
    const diff = trials(size).map((r) => ((r.LRU - r.FIFO) * 100) / 4096);
    const avg = mean(diff);
    const width =
      2.045 *
      Math.sqrt(diff.reduce((sum, d) => sum + (d - avg) ** 2, 0) / 29 / 30);
    metrics({ Slots: size, Trials: 30, "Requests / trial": "4,096" });
    bars(policies.map((p) => [p, rate(size, p)]));
    get("delta").textContent =
      "LRU minus FIFO: " +
      avg.toFixed(2) +
      " percentage points (95% interval " +
      (avg - width).toFixed(2) +
      " to " +
      (avg + width).toFixed(2) +
      ").";
    const ctx = document.querySelector("canvas").getContext("2d");
    ctx.clearRect(0, 0, 900, 350);
    ctx.font = "20px monospace";
    ctx.fillStyle = "#eee";
    for (const y of [0, 50, 100]) ctx.fillText(y + "%", 12, 300 - y * 2.6);
    policies.forEach((p, index) => {
      ctx.beginPath();
      ctx.lineWidth = 4;
      ctx.strokeStyle = ["#64efb7", "#ffce5e", "#ff87ad"][index];
      [1, 2, 4, 8, 16, 32, 64].forEach((n, i) => {
        ctx.lineTo(90 + i * 127, 294 - rate(n, p) * 2.6);
        ctx.fillText(n, 86 + i * 127, 333);
      });
      ctx.stroke();
    });
    get("export").onclick = () =>
      download(
        "cache-hits.csv",
        new Blob([
          [
            "pattern,seed,slots,LRU_hits,FIFO_hits,Clock_hits",
            ...data.map((row) => Object.values(row).join(",")),
          ].join("\n"),
        ]),
      );
    get("export").disabled = false;
    get("settings").querySelector("button").disabled = false;
  };
  worker.postMessage([get("pattern").value, number("seed"), size]);
});
run();
async function loadStudy() {
  const response = await fetch("results.csv");
  if (!response.ok) throw Error("Results unavailable");
  const records = (await response.text())
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(","));
  const labels = {
    local: "Hot working set",
    uniform: "Uniform",
    scan: "Sequential",
    mixed: "Mixed",
  };
  function display() {
    const selected = records.filter(
      (row) => row[1] === get("referenceSize").value,
    );
    get("studyRows").replaceChildren(
      ...selected.map(([pattern, , , lru, fifo, clock, delta]) => {
        const p = document.createElement("p");
        p.textContent =
          labels[pattern] +
          " · LRU " +
          (+lru).toFixed(2) +
          "% · FIFO " +
          (+fifo).toFixed(2) +
          "% · Clock " +
          (+clock).toFixed(2) +
          "% · LRU minus FIFO " +
          (+delta).toFixed(3) +
          " pp";
        return p;
      }),
    );
  }
  get("referenceSize").onchange = display;
  display();
}
loadStudy().catch(
  () =>
    (get("studyRows").textContent =
      "Could not load the comparison. Use the results link below."),
);

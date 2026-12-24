import { train, evaluate, length } from "./agent.js";
import { get, download } from "../ui.js";
export function createTrainingPanel(storage) {
  let agent;
  let custom = Math.min(2000, Math.max(0, Math.floor(storage.read("runs"))));
  const level = get("level");
  if (custom) level.value = "custom";
  const baseline = evaluate(train(0).table);
  const percent = (value) => (value * 100).toFixed(1) + "%";
  let lastEvaluation = baseline;
  function prepare(previous = baseline) {
    get("comparison").dataset.label = "Rookie → selected rival";
    const count = level.value === "custom" ? custom : Number(level.value);
    agent = train(count);
    get("runs").textContent = count;
    const evaluation = evaluate(agent.table);
    get("rate").textContent = percent(evaluation.pads);
    for (const key of ["pads", "blocks"]) {
      const before = document.createElement("span");
      before.textContent = percent(previous[key]) + " → ";
      const after = document.createElement("b");
      after.textContent = percent(evaluation[key]);
      const gain =
        (evaluation[key] - previous[key]) * (key === "pads" ? 1 : -1);
      after.className = gain > 0 ? "lime" : gain < 0 ? "loss" : "";
      get(key).replaceChildren(before, after);
    }
    const change = (evaluation.pads - previous.pads) * length;
    const delta = Math.abs(change).toFixed(1);
    get("progressNote").textContent = !count
      ? "Train the rookie, then race it again."
      : Number(delta) === 0
        ? "About the same number of pads per test race."
        : delta +
          (change > 0 ? " more" : " fewer") +
          " pads per race on average across 64 test tracks.";
    lastEvaluation = evaluation;
    const history = agent.history;
    const points = history.map((_, i) => {
      const sample = history.slice(Math.max(i - 9, 0), i + 1);
      const avg = sample.reduce((a, b) => a + b, 0) / sample.length;
      return (
        (i * 279) / Math.max(1, count - 1) + "," + (80 - (avg + 96) * 0.48)
      );
    });
    get("curve").innerHTML =
      '<polyline pathLength="1" fill="none" stroke="#ddff58" stroke-width="2" points="' +
      points.join(" ") +
      '"/>';
    get("caption").textContent = count
      ? "Average points over the last 10 practice races"
      : "Untrained · the rival chooses randomly.";
    get("train").textContent =
      count >= 2000
        ? "Training complete"
        : "Train " + Math.min(50, 2000 - count) + " more races";
    get("train").disabled = count >= 2000;
    get("export").disabled = !count;
    get("values").textContent = "—";
    get("action").textContent = "WAITING";
    get("feedback").textContent =
      "Start a race to see which lane the AI picks.";
  }
  level.onchange = () => prepare();
  get("train").onclick = () => {
    custom = Math.min(2000, agent.history.length + 50);
    storage.save("runs", custom);
    level.value = "custom";
    prepare(lastEvaluation);
    get("comparison").dataset.label = "Before → after training";
  };
  get("export").onclick = () =>
    download(
      "neon-training.csv",
      new Blob([
        [
          "episode,reward",
          ...agent.history.map((r, i) => i + 1 + "," + r),
        ].join("\n"),
      ]),
    );

  prepare();
  return {
    get table() {
      return agent.table;
    },
    setRacing(active) {
      level.disabled = active;
      get("train").disabled = active || agent.history.length >= 2000;
    },
  };
}

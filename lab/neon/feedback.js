import { get } from "../ui.js";

export const signed = (value) =>
  value > 0 ? "+" + value : String(value).replace("-", "−");

let decision;

export function clearDecisions() {
  decision = null;
  get("decisions").replaceChildren();
}

export function rememberMove(lane, action, estimate) {
  decision = { lane, action, estimate };
}

export function recordOutcome(gate, value) {
  const label = value > 0 ? "PAD" : value < 0 ? "HIT" : "CLEAR";
  if (!decision) return;
  const { lane, action, estimate } = decision;
  const row = document.createElement("tr");
  for (const item of [gate, lane + 1, action, estimate.toFixed(2), label + " " + signed(value)]) {
    const cell = document.createElement("td");
    cell.textContent = item;
    row.append(cell);
  }
  row.lastChild.className = value < 0 ? "loss" : "lime";
  get("decisions").prepend(row);
}

export function showReward(ai, value, point, finished) {
  const tone = value > 0 ? "win" : value < 0 ? "loss" : "neutral";
  const label = value > 0 ? "PAD" : value < 0 ? "HIT" : "CLEAR";
  const mark = get("trail").children[ai.passed - 1];
  mark.className = tone;
  mark.title = "Gate " + ai.passed + " · " + label + " " + signed(value);
  get("score").textContent = signed(ai.score);
  const lastGate = get("lastGate");
  lastGate.className = tone;
  lastGate.textContent = label + " " + signed(value);
  get("feedback").textContent =
    "Pads " +
    ai.hits +
    " · Crashes " +
    ai.crashes +
    " · Clear " +
    (ai.passed - ai.hits - ai.crashes);
  if (finished) return;
  const tag = document.createElement("div");
  tag.className = "floatReward " + tone;
  tag.style.left =
    (point ? Math.min(86, Math.max(14, point.x / 6.4)) : 82) + "%";
  tag.style.top = (point ? Math.max(40, point.y / 3.6) : 65) + "%";
  const text = document.createElement("span");
  text.textContent = "AI " + label;
  tag.append(text, signed(value));
  tag.addEventListener("animationend", () => tag.remove(), { once: true });
  get("rewards").append(tag);
}

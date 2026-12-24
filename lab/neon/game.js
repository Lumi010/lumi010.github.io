import { draw } from "./art.js";
import {
  advance,
  boost,
  course,
  choose,
  driver,
  evaluate,
  length,
  move,
  randomSource,
  train,
  values,
} from "./agent.js";
import { download, get } from "../ui.js";
const actions = ["LEFT", "STAY", "RIGHT"];
let player,
  ai,
  track,
  agent,
  random,
  phase = "ready",
  time = 0,
  last = 0,
  notice = 0,
  seed = 86;
const storage = {
  read(key) {
    try {
      return Number(localStorage.getItem("split-" + key)) || 0;
    } catch {
      return 0;
    }
  },
  save(key, value) {
    try {
      localStorage.setItem("split-" + key, value);
    } catch {}
  },
};
let best = storage.read("best"),
  custom = Math.min(2000, Math.max(0, Math.floor(storage.read("runs"))));
const level = get("level");
if (custom) level.value = "custom";
const baseline = evaluate(train(0).table);
const signed = (value) =>
  value > 0 ? "+" + value : String(value).replace("-", "−");
const percent = (value) => (value * 100).toFixed(1) + "%";
let lastEvaluation = baseline;
let pending;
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
    const gain = (evaluation[key] - previous[key]) * (key === "pads" ? 1 : -1);
    after.className = gain > 0 ? "lime" : gain < 0 ? "loss" : "";
    get(key).replaceChildren(before, after);
  }
  lastEvaluation = evaluation;
  const history = agent.history;
  const points = history.map((_, i) => {
    const sample = history.slice(Math.max(i - 9, 0), i + 1);
    const avg = sample.reduce((a, b) => a + b, 0) / sample.length;
    return (i * 279) / Math.max(1, count - 1) + "," + (80 - (avg + 96) * 0.48);
  });
  get("curve").innerHTML =
    '<polyline pathLength="1" fill="none" stroke="#ddff58" stroke-width="2" points="' +
    points.join(" ") +
    '"/>';
  get("caption").textContent = count
    ? "Mean reward · trailing 10 training races"
    : "Untrained · the rival chooses randomly.";
  get("train").textContent =
    count >= 2000
      ? "Training complete"
      : "Train " + Math.min(50, 2000 - count) + " more races";
  get("train").disabled = count >= 2000;
  get("export").disabled = !count;
  get("values").textContent = "—";
  get("action").textContent = "WAITING";
  get("feedback").textContent = "Race to see the value of each move.";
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
      ["episode,reward", ...agent.history.map((r, i) => i + 1 + "," + r)].join(
        "\n",
      ),
    ]),
  );
function record() {
  get("record").textContent = "BEST  " + (best ? best.toFixed(2) + "s" : "—");
}
function reset() {
  pending = undefined;
  get("rewards").replaceChildren();
  get("trail").replaceChildren(
    ...Array.from({ length }, () => document.createElement("i")),
  );
  get("score").textContent = "0";
  get("lastGate").textContent = "READY";
  get("lastGate").className = "";
  get("feedback").textContent = "Race to see the value of each move.";
  track = course(randomSource(seed));
  random = randomSource(seed + 999);
  player = driver();
  ai = driver();
  time = 0;
  notice = 0;
  get("flash").textContent = "";
}
function decide() {
  const gate = track[ai.passed];
  const row = values(agent.table, ai.lane, gate);
  const action = choose(row, random);
  ai.lane = move(ai.lane, action);
  get("action").textContent = actions[action];
  get("values").replaceChildren(
    ...row.map((value, i) => {
      const span = document.createElement("span");
      span.textContent = ["← ", "• ", "→ "][i] + value.toFixed(2);
      if (i === action) span.className = "lime";
      return span;
    }),
  );
}
function message(title, subtitle, button) {
  get("rewards").replaceChildren();
  get("message").hidden = false;
  get("result").textContent = title;
  get("badge").textContent = subtitle;
  get("start").textContent = button;
  get("pause").hidden = true;
  get("flash").textContent = "";
}
function start(same = false) {
  if (phase === "playing") return;
  if (phase !== "paused") {
    if (phase === "finished" && same !== true)
      seed = (Math.random() * 4294967296) >>> 0;
    reset();
    decide();
    level.disabled = get("train").disabled = true;
  }
  get("retry").hidden = true;
  get("message").hidden = true;
  get("pause").hidden = false;
  phase = "playing";
  last = performance.now();
  document.activeElement.blur();
}
function pause() {
  if (phase === "playing") {
    phase = "paused";
    message("PAUSED", "SUNSET HIGHWAY", "Resume ▸");
  } else if (phase === "paused") start();
}
function notify(text, color) {
  get("flash").textContent = text;
  get("flash").style.color = color;
  notice = 0.45;
}
function finish() {
  phase = "finished";
  const won = player.passed === length && player.distance >= ai.distance;
  if (player.passed === length && (!best || time < best)) {
    best = time;
    storage.save("best", best);
    record();
  }
  message(
    won ? "YOU WIN" : "AI WINS",
    time.toFixed(2) +
      "s · " +
      player.hits +
      " PADS · " +
      signed(ai.score) +
      " AI REWARD",
    "Race again ▸",
  );
  get("retry").hidden = false;
  level.disabled = false;
  get("train").disabled = agent.history.length >= 2000;
}
function steer(direction) {
  if (phase !== "playing") return;
  player.lane = move(player.lane, direction + 1);
}
function nitro() {
  if (phase === "playing" && boost(player)) notify("NITRO", "#ddff58");
}
get("retry").onclick = () => start(true);
get("left").onclick = () => steer(-1);
get("right").onclick = () => steer(1);
get("boost").onclick = nitro;
get("pause").onclick = pause;
get("start").onclick = start;
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "SELECT" || e.target.tagName === "SUMMARY") return;
  if (e.repeat) return;
  if (e.code === "KeyP") pause();
  if (e.code === "Space") {
    if (phase !== "playing" && e.target.tagName === "BUTTON") return;
    e.preventDefault();
    if (phase === "playing") nitro();
    else start();
  }
  if (phase !== "playing") return;
  if (["KeyA", "ArrowLeft"].includes(e.code)) {
    e.preventDefault();
    steer(-1);
  }
  if (["KeyD", "ArrowRight"].includes(e.code)) {
    e.preventDefault();
    steer(1);
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && phase === "playing") pause();
});
function rewardEvent(value, point) {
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
  if (phase === "finished") return;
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
function tick(dt) {
  time += dt;
  notice -= dt;
  if (notice <= 0 && get("flash").textContent) get("flash").textContent = "";
  const result = advance(player, dt, track);
  if (result === 2)
    notify(player.charge === 3 ? "NITRO READY" : "+ SPEED", "#79faff");
  if (result === -3) notify("IMPACT", "#ff93a7");
  const outcome = advance(ai, dt, track);
  boost(ai);
  if (outcome !== undefined) {
    pending = outcome;
    if (ai.passed < length) decide();
  }
  if (player.passed === length || ai.passed === length) finish();
}
function render() {
  const point = draw(player, ai, track, time);
  if (pending !== undefined) {
    rewardEvent(pending, point);
    pending = undefined;
  }
  const gap = player.distance - ai.distance;
  get("gates").textContent =
    String(player.passed).padStart(2, "0") + " / " + length;
  get("time").textContent = time.toFixed(2);
  get("rank").textContent = time === 0 ? "—" : gap >= 0 ? "1ST" : "2ND";
  get("playerBar").style.width =
    Math.min(100, (player.distance * 100) / length) + "%";
  get("aiBar").style.width = Math.min(100, (ai.distance * 100) / length) + "%";
  get("charge").textContent =
    "◆".repeat(player.charge) + "◇".repeat(3 - player.charge);
  get("boost").classList.toggle("ready", player.charge === 3);
  get("gap").textContent =
    time === 0
      ? "Ready"
      : Math.abs(gap) < 0.01
        ? "Neck and neck"
        : Math.abs(gap).toFixed(2) + " gates " + (gap > 0 ? "ahead" : "behind");
}
function frame(now) {
  if (phase === "playing") {
    let dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    while (dt > 0 && phase === "playing") {
      const step = Math.min(dt, 1 / 120);
      tick(step);
      dt -= step;
    }
    render();
  }
  requestAnimationFrame(frame);
}
prepare();
reset();
record();
render();
requestAnimationFrame(frame);

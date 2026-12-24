import { get, number, download, form, metrics } from "../ui.js";
import { simulate } from "./model.js";
const run = form(() => {
  const config = Object.fromEntries(
    ["clients", "outage", "capacity", "seed"].map((k) => [k, number(k)]),
  );
  const results = ["Fixed", "Exponential", "Randomized"].map((policy) =>
    simulate(config, policy),
  );
  metrics(
    Object.fromEntries(
      results.map((r) => [
        r.policy + " success",
        ((r.completed / config.clients) * 100).toFixed(1) + "%",
      ]),
    ),
  );
  const ctx = document.querySelector("canvas").getContext("2d");
  ctx.clearRect(0, 0, 920, 400);
  ctx.fillStyle = "#ffffff18";
  ctx.fillRect(65, 20, config.outage * 6.8, 325);
  ctx.fillStyle = "#ffffff";
  ctx.font = "18px monospace";
  for (let t = 0; t <= 120; t += 20) ctx.fillText(t + "s", 59 + t * 6.8, 377);
  for (const count of [0, Math.ceil(config.clients / 2), config.clients])
    ctx.fillText(count, 7, 345 - (count / config.clients) * 310);
  get("details").replaceChildren(
    ...results.map((r, i) => {
      ctx.fillStyle = ["#ffa469", "#66efb1", "#82afff"][i];
      r.traffic.forEach((value, t) =>
        ctx.fillRect(
          65 + t * 6.8 + i * 2.2,
          341,
          2.2,
          (-value / config.clients) * 310,
        ),
      );
      const p = document.createElement("p");
      p.textContent =
        r.policy +
        " · " +
        r.attempts +
        " attempts · " +
        r.completed +
        " delivered · " +
        r.exhausted +
        " exhausted · " +
        r.pending +
        " pending · p95 for delivered requests " +
        (r.p95 === undefined ? "unavailable" : r.p95 + "s");
      return p;
    }),
  );
  get("save").onclick = () =>
    download(
      "traffic.csv",
      new Blob([
        [
          "second,fixed,exponential,randomized",
          ...results[0].traffic.map((_, i) =>
            [i, ...results.map((r) => r.traffic[i])].join(","),
          ),
        ].join("\n"),
      ]),
    );
});
run();

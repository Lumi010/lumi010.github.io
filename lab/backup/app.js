import { plan } from "./model.js";
import { form, get, number, metrics, bars } from "../ui.js";
const run = form(() => {
  const energy =
    (number("volts") * number("capacity") * number("usable") * number("eff")) /
    10000;
  const { load, runtime, rows, cut } = plan(
    get("loads").value,
    energy,
    number("hours"),
  );
  metrics({
    "Total draw": load.toFixed(1) + " W",
    "Usable energy": energy.toFixed() + " Wh",
    Runtime: runtime.toFixed(2) + " h",
  });
  bars(rows.map((r) => [r.name, (r.watts / load) * 100]));
  const options = get("options");
  options.textContent = cut
    ? "Reduce by at least " + Math.ceil(cut) + " W to reach your target."
    : "Estimated energy covers the target.";
  let remaining = load;
  for (const row of rows) {
    if (remaining <= energy / number("hours")) break;
    remaining -= row.watts;
    const step = document.createElement("p");
    step.textContent =
      "Switch off " +
      row.name +
      " (" +
      row.watts +
      " W) → " +
      (remaining > 0.001
        ? (energy / remaining).toFixed(2) + " h with remaining loads"
        : "No load left. Try a smaller appliance.");
    options.append(step);
  }
});
run();

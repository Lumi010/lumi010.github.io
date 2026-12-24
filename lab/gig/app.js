import { estimate } from "./model.js";
import { number, form, metrics, get } from "../ui.js";
const run = form(() => {
  const { net, effective, required } = estimate({
    minutes: number("minutes"),
    extra: number("extra"),
    fee: number("fee"),
    pass: number("pass"),
    rate: number("rate"),
    target: number("target"),
  });
  const usd = (n) => "$" + n.toFixed(2);
  metrics({
    "Net payout": usd(net),
    "Effective / h": usd(effective),
    "Required offer / h": usd(required),
  });
  get("summary").textContent =
    effective >= number("target")
      ? "Meets the target at this approval rate."
      : "Below target by " +
        usd(number("target") - effective) +
        " per hour worked.";
  get("chart").replaceChildren(
    ...[25, 50, 75, 90, 100].map((pass) => {
      const row = document.createElement("div");
      row.className = "bar";
      const meter = document.createElement("meter");
      meter.max = 100;
      meter.value = pass;
      row.append(pass + "%", meter, usd((effective * pass) / number("pass")));
      return row;
    }),
  );
});
run();

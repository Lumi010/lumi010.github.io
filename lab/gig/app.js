import { number, form, metrics, get } from "../ui.js";
const run = form(() => {
  const hours = number("minutes") / 60;
  const total = hours + number("extra") / 60;
  const paid = (hours * (1 - number("fee") / 100) * number("pass")) / 100;
  const net = paid * number("rate");
  const target = (number("target") * total) / paid;
  const usd = (n) => "$" + n.toFixed(2);
  metrics({
    "Net payout": usd(net),
    "Effective / h": usd(net / total),
    "Required offer / h": usd(Math.ceil(target * 100) / 100),
  });
  get("summary").textContent =
    net / total >= number("target")
      ? "Meets the target at this approval rate."
      : "Below target by " +
        usd(number("target") - net / total) +
        " per hour worked.";
  get("chart").replaceChildren(
    ...[25, 50, 75, 90, 100].map((pass) => {
      const row = document.createElement("div");
      row.className = "bar";
      const meter = document.createElement("meter");
      meter.max = 100;
      meter.value = pass;
      row.append(
        pass + "%",
        meter,
        usd(((net / total) * pass) / number("pass")),
      );
      return row;
    }),
  );
});
run();

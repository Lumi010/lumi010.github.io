import { plotSessions } from "./chart.js";
import { get, metrics, form, download } from "../ui.js";
import { analyze, describeDrop } from "./model.js";

const example = `date,close,volume
2026-01-05,100,240000
2026-01-06,104,270000
2026-01-07,108,285000
2026-01-08,105,280000
2026-01-09,97,520000
2026-01-12,90,610000
2026-01-13,94,410000
2026-01-14,96,335000
2026-01-15,101,310000
2026-01-16,103,280000`;

let displayedFile;
const csvBlob = (text) => new Blob([text], { type: "text/csv" });

function show(text, label) {
  const history = analyze(text);
  const { rows, start, end } = history;
  plotSessions(rows, start, end);
  const first = rows[0];
  const last = rows.at(-1);
  const peak = rows[start];
  const trough = rows[end];
  displayedFile = label;
  get("dataset").textContent = label;
  get("range").textContent = first.date + " to " + last.date + " · " + rows.length + " trading sessions";
  metrics({
    "Closing price change": (100 * (last.close / first.close - 1)).toFixed(2) + "%",
    "Largest peak-to-trough drop": trough.drawdown.toFixed(2) + "%",
    "Latest close": last.close.toFixed(2),
  });
  get("summary").textContent = start === end
    ? "Closing prices did not fall below an earlier high in this range."
    : `The largest drop went from ${peak.close.toFixed(2)} on ${peak.date} to ${trough.close.toFixed(2)} on ${trough.date}. Volume on the low day was ${trough.volume.toLocaleString("en-US")} shares.`;
  renderComparison(describeDrop(history));
  get("save").onclick = () => download("sessions.csv", csvBlob(
    ["date,close,volume,drawdown_pct,trailing_mean",
      ...rows.map(({ date, close, volume, drawdown, average }) =>
        [date, close, volume, drawdown, average].join(","))].join("\n")
  ));
}

function renderComparison(drop) {
  const list = get("comparison");
  list.replaceChildren();
  if (!drop) return;
  const volume = drop.volumeRatio === null
    ? "Earlier average was zero"
    : `${drop.volumeRatio.toFixed(2)}× average of the previous ${drop.baselineSessions} sessions`;
  const recovery = drop.recovery
    ? `${drop.recovery.date} · ${drop.recovery.sessions} sessions after the low`
    : `Peak not regained over the next ${drop.sessionsAfterLow} recorded sessions`;
  const items = [
    ["Peak to low", `${drop.sessionsToLow} trading sessions`],
    ["Volume on the low day", volume],
    ["First close back at the peak", recovery],
    ["Latest close vs. that peak", drop.gapToPeak ? `${drop.gapToPeak.toFixed(2)}% below` : "At or above"],
    ...drop.rebounds.map(({ sessions, change }) => [
      `Change ${sessions} sessions after the low`,
      change === null ? "Insufficient history" : `${change > 0 ? "+" : ""}${change.toFixed(2)}%`,
    ]),
  ];
  for (const [label, value] of items) {
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value;
    list.append(term, description);
  }
}

function loadExample() {
  get("status").textContent = "";
  show(example, "Example data · Fictional stock");
}

let uploadRequest = 0;
get("reset").onclick = () => { uploadRequest++; loadExample(); };
get("example").onclick = () => download("fictional-stock-example.csv", csvBlob(example));
get("upload").onchange = async (event) => {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;
  const request = ++uploadRequest;
  get("status").textContent = "Reading CSV…";
  try {
    if (file.size > 4000000) throw Error("Use a CSV smaller than 4 MB.");
    const text = await file.text();
    if (request !== uploadRequest) return;
    show(text, file.name);
    get("status").textContent = "CSV loaded.";
  } catch (error) {
    if (request === uploadRequest)
      get("status").textContent = error.message + " Still showing " + displayedFile + ".";
  }
};
form(() => {
  uploadRequest++;
  show(get("data").value, "Pasted CSV");
});
loadExample();

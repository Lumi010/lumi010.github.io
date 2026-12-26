import { plotSessions } from "./chart.js?v=2";
import { get, metrics, form, download } from "../ui.js";
import { analyze, compareDrop, describeDrop, screenSessions } from "./model.js";

const earlierSessions = Array.from({ length: 28 }, (_, index) => {
  const date = new Date(Date.UTC(2025, 11, 8 + index));
  if (date.getUTCDay() === 0 || date.getUTCDay() === 6) return null;
  return `${date.toISOString().slice(0, 10)},${96 + index % 5},240000`;
}).filter(Boolean).join("\n");

const example = `date,close,volume
${earlierSessions}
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
let stockHistory;
let benchmark;
let benchmarkRequest = 0;

function renderBenchmark() {
  const result = get("relative");
  result.textContent = "";
  if (!benchmark) return;
  const comparison = compareDrop(stockHistory, benchmark);
  if (!comparison) {
    result.textContent = "This stock history has no peak-to-trough decline to compare.";
    return;
  }
  if (comparison.missing) {
    result.textContent = "Benchmark comparison requires closing prices on " + comparison.missing.join(" and ") + ".";
    return;
  }
  const { peak, low, stockChange, benchmarkChange, difference } = comparison;
  const percent = (value) => (value > 0 ? "+" : "") + value.toFixed(2) + "%";
  const spread = Math.abs(difference).toFixed(2);
  const relative = spread === "0.00"
    ? "Both moved by the same percentage."
    : `The stock ${difference < 0 ? "underperformed" : "outperformed"} the benchmark by ${spread} percentage points.`;
  result.textContent = `From ${peak} to ${low}, the stock changed ${percent(stockChange)} and the benchmark changed ${percent(benchmarkChange)}. ${relative}`;
}

get("benchmark").onchange = async (event) => {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;
  const request = ++benchmarkRequest;
  try {
    if (file.size > 4000000) throw Error("Use a CSV smaller than 4 MB.");
    const parsed = analyze(await file.text(), { requireVolume: false });
    if (request !== benchmarkRequest) return;
    benchmark = parsed.rows;
    get("benchmark-status").textContent = "Comparing with " + file.name;
    get("remove-benchmark").hidden = false;
    renderBenchmark();
  } catch (error) {
    if (request !== benchmarkRequest) return;
    get("benchmark-status").textContent = error.message + (benchmark ? " The previous benchmark is still loaded." : "");
  }
};
get("remove-benchmark").onclick = () => {
  benchmarkRequest++;
  benchmark = undefined;
  get("benchmark-status").textContent = "";
  get("remove-benchmark").hidden = true;
  renderBenchmark();
};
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
  stockHistory = history;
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
  renderScreen();
  renderBenchmark();
  get("save").onclick = () => download("sessions.csv", csvBlob(
    ["date,close,volume,drawdown_pct,trailing_mean",
      ...rows.map(({ date, close, volume, drawdown, average }) =>
        [date, close, volume, drawdown, average].join(","))].join("\n")
  ));
}

function renderScreen() {
  const results = get("screen-results");
  const status = get("screen-status");
  const move = get("screen-move");
  const volume = get("screen-volume");
  results.replaceChildren();
  if (!move.validity.valid || !volume.validity.valid) {
    status.textContent = "Enter a price move of at least 0.1% and a volume multiple of at least 1.";
    return;
  }
  const { assessed, matches } = screenSessions(stockHistory.rows, {
    minimumMove: move.valueAsNumber,
    minimumVolume: volume.valueAsNumber,
  });
  if (stockHistory.rows.length < 21) {
    status.textContent = "Upload at least 21 trading sessions to calculate the baseline.";
    return;
  }
  status.textContent = `${matches.length} matches across ${assessed} sessions with a usable volume baseline.`;
  if (!matches.length) return;
  const table = document.createElement("table");
  const header = table.createTHead().insertRow();
  for (const label of ["Session", "Price move", "Volume vs. average"]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = label;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const match of matches) {
    const row = body.insertRow();
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = match.date;
    button.onclick = () => {
      const slider = get("session");
      slider.value = match.index;
      slider.dispatchEvent(new Event("input"));
      get("quote").scrollIntoView({ block: "center" });
      slider.focus({ preventScroll: true });
    };
    row.insertCell().append(button);
    row.insertCell().textContent = (match.move > 0 ? "+" : "") + match.move.toFixed(2) + "%";
    row.insertCell().textContent = match.relativeVolume.toFixed(2) + "×";
  }
  results.append(table);
}
get("screen-move").oninput = renderScreen;
get("screen-volume").oninput = renderScreen;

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

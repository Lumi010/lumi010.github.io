import {
  parseHar,
  metrics,
  phases,
  compare,
  check,
  report,
} from "./analysis.js";
import { example } from "./sample.js";
const $ = (id) => document.getElementById(id);
const colors = [
  "#9c99b4",
  "#cd8e24",
  "#8762dc",
  "#696f7d",
  "#2146bb",
  "#10a586",
  "#c8c8c8",
];
const names = [...phases, "other"];
const ms = (n) => Math.round(n) + " ms",
  size = (n) =>
    n == null
      ? "unknown"
      : n >= 1e6
        ? (n / 1e6).toFixed(2) + " MB"
        : (n / 1000).toFixed(1) + " kB";
function element(tag, text, parent) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
function pair(parent, key, value) {
  const line = element("div", "", parent);
  line.className = "pair";
  element("span", key, line);
  element("span", value, line);
  return line;
}
let current,
  baseline,
  stats,
  mode = "waterfall",
  page = 0,
  loadingBase;
const labels = {
  span: "Span (ms)",
  p95: "P95 (ms)",
  bytes: "Body (B)",
  errors: "Failures",
};
const limits = { span: 2000, p95: 800, bytes: 2000000, errors: 0 };
for (const key of Object.keys(labels)) {
  const line = element("label", labels[key], $("limits"));
  line.className = "pair";
  const input = element("input", "", line);
  input.type = "number";
  input.min = 0;
  input.value = limits[key];
  input.oninput = () => {
    limits[key] = input.valueAsNumber;
    budgets();
  };
  element("span", "", line).id = key;
}
function budgets() {
  const valid =
    $("limits").checkValidity() && Object.values(limits).every(Number.isFinite);
  $("report").disabled = $("policy").disabled = !valid;
  for (const key of Object.keys(labels)) $(key).textContent = "—";
  if (valid)
    for (const b of check(stats, limits)) {
      $(b.key).textContent = b.state;
      $(b.key).className = b.state;
    }
}
function setup() {
  if (!current) return;
  stats = metrics(current.rows);
  $("state").textContent =
    "Current · " +
    current.name +
    "   /   Baseline · " +
    (baseline?.name ?? "none") +
    "   /   " +
    current.skipped +
    " skipped";
  $("summary").replaceChildren();
  for (const [k, v] of [
    ["Requests", stats.count],
    ["Elapsed span", ms(stats.span)],
    ["P95 duration", ms(stats.p95)],
    ["Body size", size(stats.bytes) + (stats.unknown ? " + ?" : "")],
    ["Failures", stats.errors],
  ]) {
    element("strong", v, element("div", k, $("summary")));
  }
  $("kind").options.length = 1;
  for (const type of new Set(
    [...current.rows, ...(baseline?.rows ?? [])].map((r) => r.type),
  ))
    $("kind").add(new Option(type, type));
  $("search").value = "";
  $("errors").checked = false;
  $("sort").selectedIndex = 0;
  $("diff").disabled = !baseline;
  budgets();
  switchMode("waterfall");
}
let reader;
function read(file) {
  if (reader) reader.terminate();
  reader = new Worker("./reader.js", { type: "module" });
  return new Promise((resolve, reject) => {
    reader.onmessage = ({ data }) => {
      reader.terminate();
      data ? resolve(data) : reject();
    };
    reader.onerror = () => {
      reader.terminate();
      reject();
    };
    reader.postMessage(file);
  });
}
function demo() {
  reader?.terminate();
  current = { ...parseHar(example(true)), name: "Example shop (after)" };
  baseline = { ...parseHar(example(false)), name: "Example shop (before)" };
  setup();
}
function choose(base) {
  loadingBase = base;
  $("file").click();
}
$("base").onclick = () => choose(true);
$("open").onclick = () => choose(false);
$("demo").onclick = demo;
$("file").onchange = async (e) => {
  const file = e.target.files[0],
    base = loadingBase;
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 50000000) throw Error();
    $("state").textContent = "Reading local recording…";
    const trace = { ...(await read(file)), name: file.name, real: true };
    if (base) {
      baseline = trace;
      if (!current.real) current = trace;
    } else {
      current = trace;
      if (!baseline?.real) baseline = null;
    }
    setup();
    if (base && current === trace) {
      $("state").textContent =
        "Baseline loaded. Now choose Open HAR for the current trace.";
    }
  } catch {
    $("state").textContent =
      "Cannot open file. Choose a HAR up to 50 MB with 1–30,000 timed HTTP requests. Previous view retained.";
  }
};
function switchMode(next) {
  mode = next;
  for (const id of ["waterfall", "diff", "domains"])
    $(id).ariaPressed = String(mode === id);
  $("sort").hidden = mode !== "waterfall";
  $("legend").replaceChildren();
  if (mode === "waterfall")
    names.forEach((n, i) => {
      const item = element("span", n, $("legend")),
        dot = document.createElement("i");
      dot.style.background = colors[i];
      item.prepend(dot);
    });
  else
    $("legend").textContent =
      mode === "diff"
        ? "Endpoint • calls before → after • summed durations • change"
        : "Host • calls • known body size • P95";
  reset();
}
for (const id of ["waterfall", "diff", "domains"])
  $(id).onclick = () => switchMode(id);
function reset() {
  page = 0;
  render();
}
for (const id of ["search", "kind", "errors", "sort"]) $(id).oninput = reset;
function inspect(row, item) {
  const panel = $("detail");
  panel.replaceChildren();
  $("table").querySelector(".active")?.classList.remove("active");
  row.classList.add("active");
  if (mode === "diff") {
    element("h2", item.key, panel);
    pair(panel, "Baseline", ms(item.before));
    pair(panel, "Current", ms(item.after));
    pair(panel, "Call count", item.oldCount + " → " + item.newCount);
    element(
      "small",
      "Summed durations can exceed elapsed time. Check repeated calls and parallel requests.",
      panel,
    );
  } else if (mode === "domains") {
    element("h2", item.host, panel);
    pair(panel, "Peak parallel", item.peak);
    pair(panel, "Active time", ms(item.busy));
    pair(panel, "Unknown sizes", item.unknown);
    pair(panel, "Failures", item.errors);
  } else {
    element("h2", item.method + " " + item.path, panel);
    element(
      "small",
      item.host + " • " + item.status + " • " + size(item.bytes),
      panel,
    );
    pair(panel, "Start", ms(item.start));
    item.parts.forEach((t, i) => {
      if (t)
        pair(panel, names[i], ms(t)).style.color =
          colors[i] === "#c8c8c8" ? "#444" : colors[i];
    });
    pair(panel, "Total", ms(item.time));
    const biggest = item.parts.indexOf(Math.max(...item.parts));
    element(
      "small",
      [
        "Check parallel request queues.",
        "Check host count and DNS caching.",
        "Inspect connection reuse and TLS.",
        "Inspect request payload size.",
        "Check server processing and round-trip latency.",
        "Compare body size, caching and compression.",
        "The capture lacks complete phase timing.",
      ][biggest],
      panel,
    );
  }
}
function render() {
  const q = $("search").value.toLowerCase();
  const matches = (r) =>
    (!$("errors").checked || r.error) &&
    (!$("kind").value || r.type === $("kind").value) &&
    r.key.toLowerCase().includes(q);
  let rows = current.rows.filter(matches);
  if (mode === "diff") rows = compare(baseline.rows.filter(matches), rows);
  else if (mode === "domains") {
    const groups = new Map();
    for (const r of rows) {
      if (!groups.has(r.host)) groups.set(r.host, []);
      groups.get(r.host).push(r);
    }
    rows = [...groups]
      .map(([host, list]) => ({ host, ...metrics(list) }))
      .sort((a, b) => b.bytes - a.bytes);
  } else if ($("sort").selectedIndex === 1)
    rows.sort((a, b) => b.time - a.time);
  else if ($("sort").selectedIndex === 2)
    rows.sort((a, b) => b.bytes - a.bytes);
  const table = $("table");
  table.replaceChildren();
  $("detail").textContent = "No matches";
  if (mode === "waterfall") {
    const axis = element("div", "", table);
    axis.className = "row axis";
    for (const t of ["Resource", "HTTP", "0 → " + ms(stats.span), "Duration"])
      element("span", t, axis);
  }
  const offset = page * 30;
  $("prev").disabled = !page;
  $("next").disabled = offset + 30 >= rows.length;
  $("count").textContent = rows.length
    ? offset +
      1 +
      "–" +
      Math.min(rows.length, offset + 30) +
      " of " +
      rows.length
    : "0 requests";
  rows.slice(offset, offset + 30).forEach((item, i) => {
    const row = element("button", "", table);
    row.className = "row";
    const field = (t) => element("span", t, row);
    if (mode === "waterfall") {
      field(item.path.split("/").pop() || item.host);
      row.title = item.key;
      field(item.status).className = item.error ? "over" : "";
      const plot = field("");
      plot.className = "plot";
      const percent = (n) => (100 * n) / (stats.span || 1) + "%";
      item.parts.forEach((t, index) => {
        const bar = element("b", "", plot);
        bar.style.background = colors[index];
        bar.style.width = percent(t);
        if (!index) bar.style.marginLeft = percent(item.start);
      });
      field(ms(item.time));
    } else if (mode === "domains") {
      field(item.host);
      field(item.count);
      field(size(item.bytes) + (item.unknown ? " + ?" : ""));
      field(ms(item.p95));
    } else {
      field(item.key.split("/").pop() || item.key);
      row.title = item.key;
      field(item.oldCount + "→" + item.newCount);
      field(ms(item.before) + " → " + ms(item.after));
      field((item.delta > 0 ? "+" : "") + ms(item.delta)).className =
        item.delta > 0 ? "over" : "pass";
    }
    row.onclick = () => inspect(row, item);
    if (!i) row.click();
  });
}
$("prev").onclick = () => {
  page--;
  render();
};
$("next").onclick = () => {
  page++;
  render();
};
function download(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$("policy").onclick = () => download("limits", limits);
$("report").onclick = () => download("summary", report(current, limits));
demo();

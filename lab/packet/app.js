import { MB, fingerprint, issue, archiveName } from "./rules.js";
import { zipSync } from "./fflate.js";

const get = id => document.getElementById(id);
const rows = [];
let exporting = false;
let revision = 0;

function review() {
  const total = rows.reduce((sum, row) => sum + (row.file?.size || 0), 0);
  let ready = 0;
  for (const row of rows) {
    const reason = issue(row, rows);
    const output = row.element.querySelector("output");
    output.textContent = reason || "✓ Ready";
    output.classList.toggle("ready", !reason);
    if (!reason) ready++;
    row.element.querySelector("span").textContent = row.file?.name || "Choose file";
  }
  get("count").textContent = ready + " of " + rows.length + " ready";
  const progress = document.querySelector("progress");
  progress.max = rows.length || 1;
  progress.value = ready;
  get("size").textContent = (total / MB).toFixed(2) + " MB selected · 60 MB maximum";
  get("save").disabled = exporting || !rows.length || ready !== rows.length || total > 60 * MB;
  get("add").disabled = rows.length >= 30;
}

function changed() {
  revision++;
  get("status").textContent = "";
  review();
}

async function assign(row, file) {
  row.file = file;
  row.info = null;
  row.error = "";
  changed();
  if (!file || file.size > 20 * MB) return;
  try {
    const info = await fingerprint(file);
    if (row.file === file) row.info = info;
  } catch {
    if (row.file === file) row.error = "Read failed. Use HTTPS or localhost.";
  }
  review();
}

function add(name, format = "PDF", limit = 2) {
  const element = get("row").content.firstElementChild.cloneNode(true);
  const row = { name, format, limit, element };
  rows.push(row);
  get("list").append(element);
  const [title, size, picker] = element.querySelectorAll("input");
  const type = element.querySelector("select");
  title.value = name;
  size.value = limit;
  type.value = format;
  title.oninput = () => { row.name = title.value; changed(); };
  size.oninput = () => { row.limit = size.validity.valid ? size.valueAsNumber : 0; changed(); };
  type.onchange = () => { row.format = type.value; changed(); };
  picker.onchange = () => {
    if (picker.files.length) assign(row, picker.files[0]);
    picker.value = "";
  };
  element.ondragover = event => event.preventDefault();
  element.ondrop = event => {
    event.preventDefault();
    if (event.dataTransfer.files.length) assign(row, event.dataTransfer.files[0]);
  };
  element.querySelector("button").onclick = () => {
    rows.splice(rows.indexOf(row), 1);
    element.remove();
    changed();
  };
  changed();
}

get("add").onclick = () => add("Document " + (rows.length + 1));
get("clear").onclick = () => rows.forEach(row => assign(row, null));
get("sample").onclick = async () => {
  if (!confirm("Load example rows? This replaces the current checklist and selected files.")) return;
  const before = revision;
  const { samples } = await import("./samples.js");
  if (before !== revision) return;
  reset();
  samples().forEach((file, i) => { if (rows[i]) assign(rows[i], file); });
};

get("save").onclick = async () => {
  const snapshot = revision;
  exporting = true;
  review();
  try {
    const entries = {};
    for (const [index, row] of rows.entries()) {
      const file = row.file;
      entries[archiveName(row, index)] = new Uint8Array(await file.arrayBuffer());
      if (snapshot !== revision) return;
    }
    const zip = new Blob([zipSync(entries, { level: 0 })], { type: "application/zip" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(zip);
    link.download = "application.zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    get("status").textContent = "ZIP prepared. Review the files before submitting.";
  } catch {
    get("status").textContent = "Could not build the ZIP. Reselect your files and retry.";
  } finally {
    exporting = false;
    review();
  }
};

function reset() {
  rows.length = 0;
  get("list").replaceChildren();
  add("Academic transcript");
  add("Degree certificate");
  add("Academic CV", "PDF", 1);
  add("Motivation letter", "PDF", 1);
  add("Photograph", "JPG", 0.5);
}
reset();

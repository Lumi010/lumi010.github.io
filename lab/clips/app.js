import { get, form, metrics, download } from "../ui.js";
import { coverage, timestamp } from "./model.js";
const video = document.querySelector("video");
let rows = [],
  start = null,
  dirty = false;
const time = () => Math.round(video.currentTime * 1000);
function render() {
  metrics({
    Clips: rows.length,
    "Unique seconds": (coverage(rows) / 1000).toFixed(2),
  });
  get("export").disabled = !rows.length;
  get("segments").replaceChildren(
    ...rows.map((row) => {
      const el = document.createElement("div");
      const button = document.createElement("button");
      button.textContent =
        timestamp(row.start) +
        " → " +
        timestamp(row.end) +
        " · " +
        row.category;
      button.onclick = () => {
        video.pause();
        video.currentTime = row.start / 1000;
      };
      const note = document.createElement("p");
      note.textContent = row.note;
      note.style.overflowWrap = "anywhere";
      const remove = document.createElement("button");
      remove.textContent = "Remove marker";
      remove.style.cssText =
        "width:auto;background:#f3e8e3;color:#892c18;padding:6px 10px";
      remove.onclick = () => {
        rows = rows.filter((item) => item !== row);
        dirty = !!rows.length;
        render();
      };
      el.append(button, note, remove);
      return el;
    }),
  );
}
get("file").onchange = () => {
  const file = get("file").files[0];
  if (!file) return;
  if (dirty && !confirm("Discard unsaved markers and switch videos?")) {
    get("file").value = "";
    return;
  }
  if (video.src) URL.revokeObjectURL(video.src);
  rows = [];
  start = null;
  dirty = false;
  get("status").textContent = "";
  get("hint").textContent =
    "Press I and O or use the buttons. Click any interval to return to its start.";
  get("note").value = "";
  video.src = URL.createObjectURL(file);
  render();
};
video.onerror = () =>
  (get("status").textContent =
    "This browser cannot play the recording. Try a supported video format.");
get("mark").onclick = () => {
  if (!video.readyState) {
    get("status").textContent = "Load a video first.";
    return;
  }
  start = time();
  get("status").textContent = "";
  get("hint").textContent =
    "Start marked at " +
    timestamp(start) +
    ". Move forward to save an interval.";
};
const save = form(() => {
  if (start === null || !video.readyState || time() <= start)
    throw Error("Mark a start and move to a later time.");
  rows.push({
    start,
    end: time(),
    category: get("category").value,
    note: get("note").value,
  });
  rows.sort((a, b) => a.start - b.start);
  dirty = true;
  start = null;
  get("note").value = "";
  get("hint").textContent = "Saved. Click an interval to jump to its start.";
  render();
});
get("export").onclick = () => {
  download(
    "markers.json",
    new Blob([JSON.stringify({ unit: "milliseconds", rows }, null, 2)], {
      type: "application/json",
    }),
  );
  dirty = false;
};
document.addEventListener("keydown", (event) => {
  if (
    event.repeat ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.target.matches("input,select,textarea")
  )
    return;
  if (event.code === "KeyI") get("mark").click();
  if (event.code === "KeyO") save();
});
window.addEventListener("beforeunload", (event) => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = true;
  }
});
render();

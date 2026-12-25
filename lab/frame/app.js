import { validate, audit, timeline, restore, csv, subtitles } from "./model.js";
import { archive, cacheKey, fingerprint, download } from "./storage.js";
const $ = (id) => document.getElementById(id),
  video = $("video");
const format = (ms) => (ms / 1000).toFixed(3);
const examples = [
  [0, 3100, "Approach", "Watch the heading as the opening comes into view."],
  [3100, 4900, "Gap crossing", "Inspect clearance from the wall."],
  [4900, 8100, "Turn", "Review the bend after the opening."],
  [20500, 23500, "Goal approach", "Check the final correction."],
].map(([start, end, label, note], i) => ({
  start,
  end,
  label,
  note,
  approved: i < 2,
}));
let source,
  duration = 0,
  rows = [],
  editing,
  mediaUrl,
  request = 0;
const past = [],
  future = [];
function report(msg) {
  $("state").textContent = msg;
}
function snapshot() {
  return archive(source, duration, rows);
}
function save() {
  try {
    localStorage.setItem(cacheKey(source), snapshot());
    report("Saved locally");
  } catch {
    report("Storage unavailable • save JSON");
  }
}
function range() {
  return ["start", "end"].map((id) => Math.round(Number($(id).value) * 1000));
}
function setRange(start, end) {
  $("start").value = format(start);
  $("end").value = format(end);
}
function loop(enabled) {
  $("loop").setAttribute("aria-pressed", enabled);
}
function reset() {
  editing = null;
  $("tag").value = $("note").value = "";
  $("save").textContent = "Add interval";
  $("cancel").hidden = true;
  loop(false);
}
function apply(next) {
  if (!source) return;
  const checked = validate(next, duration);
  past.push(rows);
  if (past.length > 50) past.shift();
  future.length = 0;
  rows = checked;
  changed();
}
function changed() {
  reset();
  save();
  render();
}
function move(from, to) {
  if (from.length) {
    to.push(rows);
    rows = from.pop();
    changed();
  }
}
$("undo").onclick = () => move(past, future);
$("redo").onclick = () => move(future, past);
function edit(r) {
  video.pause();
  editing = r;
  loop(false);
  setRange(r.start, r.end);
  video.currentTime = r.start / 1000;
  $("tag").value = r.label;
  $("note").value = r.note;
  $("save").textContent = "Update";
  $("cancel").hidden = false;
}
function button(parent, title, action) {
  const b = document.createElement("button");
  b.textContent = title;
  b.onclick = action;
  parent.append(b);
  return b;
}
function render() {
  $("undo").disabled = !past.length;
  $("redo").disabled = !future.length;
  const { gaps, coverage, overlaps } = audit(rows, duration);
  $("stats").textContent =
    Math.round(coverage * 1000) / 10 +
    "% covered · " +
    rows.filter((r) => r.approved).length +
    "/" +
    rows.length +
    " reviewed · " +
    overlaps.size +
    " overlapping";
  $("gap").disabled = !gaps.length;
  $("gap").textContent = gaps.length
    ? "Inspect first gap · " + gaps.length + " remaining"
    : "No gaps";
  $("gap").onclick = () => {
    reset();
    setRange(...gaps[0]);
    video.pause();
    video.currentTime = gaps[0][0] / 1000;
  };
  $("labels").replaceChildren(
    ...Array.from(new Set(rows.map((r) => r.label)), (s) => new Option(s, s)),
  );
  const tracks = $("tracks"),
    list = $("rows"),
    lanes = timeline(rows);
  tracks.replaceChildren();
  list.replaceChildren();
  tracks.style.height = Math.min(112, (Math.max(0, ...lanes) + 1) * 28) + "px";
  rows.forEach((r, i) => {
    const open = () => edit(r);
    const block = button(tracks, r.label, open);
    Object.assign(block.style, {
      top: lanes[i] * 28 + "px",
      left: (r.start / duration) * 100 + "%",
      width: ((r.end - r.start) / duration) * 100 + "%",
    });
    block.title = r.label;
    if (r.approved) block.className = "ok";
    if (
      ($("filter").value === "Pending" && r.approved) ||
      ($("filter").value === "Overlaps" && !overlaps.has(r))
    )
      return;
    const card = document.createElement("article");
    button(card, r.label + " ↗", open);
    const note = document.createElement("p"),
      time = document.createElement("time");
    note.textContent = r.note;
    time.textContent =
      format(r.start) +
      " – " +
      format(r.end) +
      " s" +
      (overlaps.has(r) ? " • overlap" : "");
    card.append(note, time);
    const actions = document.createElement("div");
    actions.className = "bar";
    button(actions, r.approved ? "✓ Reviewed" : "Approve", () =>
      apply(rows.map((x) => (x === r ? { ...x, approved: !x.approved } : x))),
    );
    button(actions, "Replay", () => {
      edit(r);
      loop(true);
      play();
    });
    button(actions, "Delete", () => apply(rows.filter((x) => x !== r)));
    card.append(actions);
    list.append(card);
  });
  if (!list.children.length) list.textContent = "No matching intervals.";
  const line = document.createElement("i");
  line.id = "cursor";
  tracks.append(line);
  tick();
}
$("filter").onchange = render;
$("editor").onsubmit = (e) => {
  e.preventDefault();
  const [start, end] = range();
  try {
    apply([
      ...rows.filter((r) => r !== editing),
      {
        start,
        end,
        label: $("tag").value,
        note: $("note").value,
        approved: false,
      },
    ]);
    setRange(end, duration);
  } catch (err) {
    report(err.message);
  }
};
$("cancel").onclick = () => {
  reset();
  setRange(0, duration);
};
function tick() {
  if (!duration) return;
  const ms = Math.round(video.currentTime * 1000);
  $("seek").value = ms;
  $("time").textContent = format(ms) + " / " + format(duration) + " s";
  if ($("cursor")) $("cursor").style.left = (ms / duration) * 100 + "%";
  const [start, end] = range();
  if (
    !video.paused &&
    $("loop").ariaPressed === "true" &&
    end > start &&
    ms >= end
  )
    video.currentTime = start / 1000;
}
let animation;
function refresh() {
  if (!video.paused) {
    tick();
    animation = requestAnimationFrame(refresh);
  }
}
function play() {
  video.play().catch(() => report("Playback unavailable"));
}
video.onplay = () => {
  cancelAnimationFrame(animation);
  $("play").textContent = "Ⅱ Pause";
  refresh();
};
video.onpause = () => {
  $("play").textContent = "▶ Play";
};
video.onended = () => {
  const [a, b] = range();
  if ($("loop").ariaPressed === "true" && b > a) {
    video.currentTime = a / 1000;
    play();
  }
};
video.ontimeupdate = tick;
$("play").onclick = video.onclick = () =>
  video.paused ? play() : video.pause();
$("speed").onchange = () => (video.playbackRate = Number($("speed").value));
$("seek").oninput = (e) => {
  video.currentTime = e.target.value / 1000;
  tick();
};
$("loop").onclick = () => {
  const [a, b] = range();
  if (a >= b || a < 0 || b > duration)
    return report("Choose a valid range first.");
  const on = $("loop").ariaPressed !== "true";
  loop(on);
  if (on) {
    video.currentTime = a / 1000;
    play();
  }
};
$("markIn").onclick = () => ($("start").value = video.currentTime.toFixed(3));
$("markOut").onclick = () => ($("end").value = video.currentTime.toFixed(3));
document.addEventListener("keydown", (e) => {
  if (
    e.target.matches("input,select,textarea") ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  const key = e.key.toLowerCase();
  if (key === " ") {
    e.preventDefault();
    $("play").click();
  }
  if (key === "i") $("markIn").click();
  if (key === "o") $("markOut").click();
  if (key === "arrowleft" || key === "arrowright") {
    e.preventDefault();
    video.pause();
    video.currentTime += key === "arrowleft" ? -0.1 : 0.1;
  }
});
async function open(file) {
  const token = ++request;
  try {
    const key = file ? await fingerprint(file) : "drone-v1";
    if (token !== request) return;
    const url = file ? URL.createObjectURL(file) : "flight.mp4";
    const probe = document.createElement("video");
    try {
      await new Promise((ok, fail) => {
        probe.onloadedmetadata = ok;
        probe.onerror = () =>
          fail(Error("Unsupported video. Try MP4 or WebM."));
        probe.preload = "metadata";
        probe.src = url;
      });
      if (!Number.isFinite(probe.duration) || probe.duration <= 0)
        throw Error("Video needs a finite duration.");
    } finally {
      if (
        file &&
        (token !== request ||
          !(probe.duration > 0 && Number.isFinite(probe.duration)))
      )
        URL.revokeObjectURL(url);
    }
    if (token !== request) return;
    video.pause();
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    mediaUrl = file ? url : null;
    source = key;
    duration = Math.round(probe.duration * 1000);
    $("name").textContent = file
      ? file.name
      : "Flight 01 / Sensor-guided PPO · Example";
    $("seek").max = duration;
    video.src = url;
    video.playbackRate = Number($("speed").value);
    if (!file) video.currentTime = 7;
    past.length = future.length = 0;
    reset();
    setRange(0, duration);
    $("filter").value = "All";
    rows = file ? [] : validate(examples, duration);
    report("Local only");
    try {
      const data = localStorage.getItem(cacheKey(source));
      if (data) {
        rows = restore(JSON.parse(data), source, duration);
        report("Restored locally");
      }
    } catch {
      report("Could not restore notes");
    }
    render();
  } catch (e) {
    report(e.message);
  }
}
$("sample").onclick = () => open();
$("open").onclick = () => $("file").click();
$("file").onchange = (e) => {
  if (e.target.files.length) open(e.target.files[0]);
  e.target.value = "";
};
$("load").onclick = () => $("json").click();
$("json").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    if (f.size > 8000000) throw Error("Project too large");
    const data = restore(JSON.parse(await f.text()), source, duration);
    if (!rows.length || confirm("Replace current intervals? You can undo."))
      apply(data);
  } catch (err) {
    report(err.message);
  }
};
$("clear").onclick = () => {
  if (confirm("Remove local annotations for this clip?")) {
    apply([]);
    past.length = 0;
    render();
  }
};
$("vtt").onclick = () =>
  download("annotations.vtt", subtitles(rows), "text/vtt");
$("project").onclick = () =>
  download("annotations.json", snapshot(), "application/json");
$("csv").onclick = () => download("annotations.csv", csv(rows), "text/csv");
open();

import { parse, schedule } from "./model.js";
import { metrics, get, form, number, download } from "../ui.js";
const color = (id) => "hsl(" + ((id * 93 + 160) % 360) + " 70% 65%)";
const run = form(() => {
  const input = parse(get("jobs").value);
  const rows = ["policy,job,arrival,burst,response,wait,turnaround"];
  const info = {};
  get("timeline").replaceChildren();
  for (const policy of ["FCFS", "SJF", "RR"]) {
    const { jobs, segments, time } = schedule(input, policy, number("quantum"));
    const avg = (key) =>
      (jobs.reduce((s, j) => s + j[key], 0) / jobs.length).toFixed(2);
    info[policy + " mean wait"] = avg("wait");
    const title = document.createElement("p");
    title.textContent =
      policy +
      " · response " +
      avg("response") +
      " · turnaround " +
      avg("turnaround");
    const canvas = document.createElement("canvas");
    canvas.width = 1100;
    canvas.height = 80;
    const ctx = canvas.getContext("2d");
    for (const segment of segments) {
      ctx.fillStyle = color(segment.id);
      const unit = canvas.width / time;
      ctx.fillRect(
        segment.start * unit,
        5,
        Math.max(0.5, segment.duration * unit - 1),
        70,
      );
    }
    const detail = document.createElement("p");
    detail.textContent =
      "Point at a segment to inspect it. End time " + time + ".";
    canvas.onpointermove = (e) => {
      const t = (e.offsetX / canvas.clientWidth) * time;
      const s = segments.find((s) => t >= s.start && t < s.start + s.duration);
      detail.textContent = s
        ? input[s.id].name + " · " + s.start + " to " + (s.start + s.duration)
        : "Idle";
    };
    get("timeline").append(title, canvas, detail);
    for (const job of jobs)
      rows.push(
        [
          policy,
          job.name,
          job.arrival,
          job.burst,
          job.response,
          job.wait,
          job.turnaround,
        ].join(","),
      );
  }
  metrics(info);
  get("save").disabled = false;
  get("save").onclick = () => download("jobs.csv", new Blob([rows.join("\n")]));
});
get("settings").oninput = () => (get("save").disabled = true);
run();

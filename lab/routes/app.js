import { get, metrics, form } from "../ui.js";
import { columns, grid, solve, start, goal } from "./search.js";
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
let cells = grid(),
  frame;
const hash = location.hash.slice(1);
if (/^[016]{589}$/.test(hash)) {
  cells = Array.from(hash, Number);
  cells[start] = cells[goal] = 1;
}
function draw(visited, path) {
  cells.forEach((value, i) => {
    const x = (i % columns) * 25,
      y = Math.floor(i / columns) * 25;
    ctx.fillStyle = ["#143536", "#faf8ed"][value] || "#f4c370";
    ctx.fillRect(x + 1, y + 1, 24, 24);
    if (visited.has(i)) {
      ctx.fillStyle = "#34cab673";
      ctx.fillRect(x + 1, y + 1, 24, 24);
    }
    if (i === start || i === goal) {
      ctx.fillStyle = "#112928";
      ctx.font = "bold 18px system-ui";
      ctx.fillText(i === start ? "S" : "G", x + 6, y + 19);
    }
  });
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#db4b36";
  ctx.beginPath();
  for (const i of path)
    ctx.lineTo((i % columns) * 25 + 12, Math.floor(i / columns) * 25 + 12);
  ctx.stroke();
}
function update(replay = false) {
  cancelAnimationFrame(frame);
  get("table").replaceChildren();
  for (const name of ["A*", "Dijkstra", "BFS"]) {
    const { explored, path, cost } = solve(cells, name);
    const line = document.createElement("p");
    line.textContent =
      name +
      " · " +
      (path.length
        ? path.length - 1 + " moves · cost " + cost
        : "unreachable") +
      " · " +
      explored.length +
      " explored";
    get("table").append(line);
    if (name !== get("engine").value) continue;
    metrics({
      "Path cost": cost ?? "Blocked",
      Explored: explored.length,
      Moves: path.length ? path.length - 1 : "—",
    });
    if (!replay) {
      draw(new Set(explored), path);
      continue;
    }
    const began = performance.now();
    function tick(now) {
      const count = Math.floor((now - began) / 7);
      draw(
        new Set(explored.slice(0, count)),
        count >= explored.length ? path : [],
      );
      if (count < explored.length) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
}
function paint(e) {
  const box = canvas.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width,
    y = (e.clientY - box.top) / box.height;
  if (x < 0 || y < 0 || x >= 1 || y >= 1) return;
  const index = Math.floor(x * columns) + columns * Math.floor(y * 19);
  if (index === start || index === goal) return;
  cells[index] = Number(get("brush").value);
  draw(new Set(), []);
}
canvas.onpointerdown = (e) => {
  cancelAnimationFrame(frame);
  canvas.setPointerCapture(e.pointerId);
  paint(e);
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) paint(e);
};
canvas.onlostpointercapture = () => update();
get("reset").onclick = () => {
  cells = grid();
  update();
};
get("empty").onclick = () => {
  cells.fill(1);
  update();
};
get("share").onclick = async () => {
  location.hash = cells.join("");
  try {
    await navigator.clipboard.writeText(location.href);
    get("status").textContent = "Map link copied.";
  } catch {
    get("status").textContent = "Copy the address from your browser.";
  }
};
get("engine").onchange = () => update();
form(() => update(true));
update();

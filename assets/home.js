const work = [
  [
    "Neon Split",
    "Games",
    "neon",
    "Race a Q-learning rival across 32 gates. Train it, inspect its lane decisions and beat your best time.",
    "neon",
    "#181522",
    "#ddff58",
  ],
  [
    "Cache Bench",
    "Research",
    "cache",
    "Run three eviction policies against the same trace. Inspect the hit rates, paired intervals and raw trials.",
    "lines",
    "#103932",
    "#a9f4c9",
  ],
  [
    "Drone navigation in wind",
    "Research",
    "../../research/drone-navigation",
    "I built a quadcopter simulator in PyBullet and compared how two PPO policies navigate wind and narrow openings.",
    "route",
    "#d8ded1",
    "#124c3f",
  ],
  [
    "Session Lens",
    "Tools",
    "market",
    "Load a daily price CSV to find the largest drawdown and compare it with volume.",
    "lines",
    "#272543",
    "#f2c5ed",
  ],
  [
    "Route Lab",
    "Research",
    "routes",
    "Draw a map and replay A*, Dijkstra and breadth-first search. Compare cost, distance and explored cells.",
    "route",
    "#26334d",
    "#b9daff",
  ],
  [
    "CPU Timeline",
    "Systems",
    "scheduler",
    "Compare the response time of short interactive jobs under three CPU schedulers.",
    "bars",
    "#d0e3cf",
    "#234a37",
  ],
  [
    "Credit Ledger",
    "Tools",
    "credits",
    "Match coursework to subject requirements and export a gap report without double-counting credits.",
    "frame",
    "#ece1b6",
    "#623d21",
  ],
  [
    "Clip Log",
    "Tools",
    "clips",
    "Review local gameplay, mark audio problems or highlights and export a timestamped edit list.",
    "wave",
    "#3b293c",
    "#fdaec7",
  ],
  [
    "Room Tone",
    "Tools",
    "mic",
    "Check speech levels, room noise and possible clipping before a recording session.",
    "wave",
    "#f3d08d",
    "#442e1c",
  ],
  [
    "Retry Storm",
    "Systems",
    "retries",
    "Simulate thousands of clients reconnecting after downtime and see how jitter changes recovery.",
    "bars",
    "#202e36",
    "#f8af72",
  ],
  [
    "Delivery Desk",
    "Systems",
    "https://github.com/Lumi010/delivery-desk",
    "A Python service for retrying failed webhook deliveries after an outage.",
    "pulse",
    "#18344a",
    "#97cdf5",
  ],
  [
    "Sheet Press",
    "Tools",
    "sheets",
    "Fit more labels on A4, A3 or Letter paper using mixed orientations. Export a print-size SVG.",
    "frame",
    "#f1c78c",
    "#7a371a",
  ],
  [
    "Focus Check",
    "Tools",
    "focus",
    "Compare two document photos with local edge detection and exposure overlays.",
    "lines",
    "#efe1cc",
    "#345646",
  ],
  [
    "Upload Fit",
    "Tools",
    "fit",
    "Fit an image under a file-size limit without uploading it to a server.",
    "frame",
    "#e4dded",
    "#573a78",
  ],
  [
    "Backup Clock",
    "Tools",
    "backup",
    "Plan which appliances to keep running during a power cut with a limited battery.",
    "bars",
    "#103932",
    "#d3ff96",
  ],
  [
    "RL Gridworld",
    "Research",
    "https://lumi010.github.io/rl-gridworld/",
    "Design a maze and watch how a change in reward shapes the routes two agents learn.",
    "route",
    "#f4ca9a",
    "#90452e",
  ],
  [
    "Gig Gauge",
    "Tools",
    "gig",
    "Compare effective pay after rejected recordings, fees and time spent setting up.",
    "bars",
    "#422639",
    "#ffb8bc",
  ],
  [
    "Capture Check",
    "Tools",
    "CaptureCheck",
    "Batch-check WAV files against a recording brief before delivery.",
    "wave",
    "#cbd9ef",
    "#2e3d5c",
  ],
  [
    "Deadline Desk",
    "Tools",
    "DeadlineDesk",
    "Organize applications locally and export deadlines to a calendar.",
    "frame",
    "#edd5c4",
    "#843d25",
  ],
  [
    "LoadShift",
    "Systems",
    "https://lumi010.github.io/loadshift/",
    "Explore a power scheduling project built around household energy constraints.",
    "bars",
    "#262e46",
    "#cedbff",
  ],
];
function draw(canvas, type, bg, ink) {
  const c = canvas.getContext("2d");
  c.fillStyle = bg;
  c.fillRect(0, 0, 960, 420);
  c.strokeStyle = c.fillStyle = ink;
  c.translate(480, 210);
  for (let i = 0; i < 54; i++) {
    c.beginPath();
    c.lineWidth = 2;
    if (type === "pulse") {
      c.ellipse(0, 0, 65 + i * 4, 58 + i, i * 0.056, 0, Math.PI * 2);
    } else if (type === "frame") {
      c.rotate(0.041);
      c.roundRect(-65 - 2 * i, -65 - 2 * i, 130 + 4 * i, 130 + 4 * i, 18);
    } else if (type === "bars") {
      const height = 45 + 210 * Math.pow(Math.sin(i * 0.14), 2);
      c.fillRect(i * 12 - 324, -height / 2, 8, height);
    } else if (type === "wave") {
      for (let k = 0; k < 4; k++) {
        const x = (4 * i + k - 108) * 3.6;
        const h =
          8 +
          Math.exp((-x * x) / 44000) *
            (68 + 55 * Math.sin(x * 0.043) + 33 * Math.cos(x * 1.8));
        c.fillRect(x, -h, 2, 2 * h);
      }
    } else if (type === "route") {
      c.moveTo(-340, i * 5 - 130);
      c.bezierCurveTo(-75, i * 5 - 130, 50, 235 - 7 * i, 320, 80 - i * 3);
      c.moveTo(260 - i * 9, -170);
      c.lineTo(260 - i * 9, -135);
    } else {
      for (let x = -360; x <= 360; x += 5)
        c.lineTo(
          x,
          i * 4 -
            106 +
            65 * Math.sin(x / 90 + i * 0.05) +
            32 * Math.sin(x / 38 + i * 0.025),
        );
    }
    c.stroke();
  }
}
const filters = document.querySelector("#filters");
const params = new URLSearchParams(location.search);
const query = document.querySelector("#query");
let selected = "All";
function list(group) {
  selected = group;
  const needle = query.value.trim().toLowerCase();
  const matches = work.filter(
    ([title, category, , description]) =>
      (group === "All" || category === group) &&
      [title, category, description].join(" ").toLowerCase().includes(needle),
  );
  document.querySelector("#count").textContent =
    matches.length + " of " + work.length + " projects";
  for (const b of filters.children)
    b.setAttribute("aria-pressed", b.textContent === group);
  document.querySelector("#projects").replaceChildren(
    ...matches.map(([title, category, path, description, type, bg, ink]) => {
      const card = document.createElement("article");
      const link = document.createElement("a");
      link.href = path.startsWith("https") ? path : "lab/" + path + "/";
      if (path.startsWith("..")) link.href = "research/drone-navigation/";
      link.innerHTML =
        '<canvas width="960" height="420" aria-hidden="true"></canvas><small>' +
        category +
        "</small><h3>" +
        title +
        "<span>↗</span></h3>";
      if (type === "neon") {
        const cover = document.createElement("img");
        cover.alt = "Neon Split sunset highway with two racing cars";
        cover.src = "assets/neon.jpg";
        link.firstChild.replaceWith(cover);
      } else draw(link.firstChild, type, bg, ink);
      const p = document.createElement("p");
      p.textContent = description;
      card.append(link, p);
      return card;
    }),
  );
}
for (const category of ["All", "Games", "Research", "Systems", "Tools"]) {
  const button = document.createElement("button");
  button.textContent = category;
  button.onclick = () => {
    const target = new URL(location.href);
    if (category === "All") target.searchParams.delete("category");
    else target.searchParams.set("category", category);
    target.hash = "work";
    history.replaceState(null, "", target);
    list(category);
  };
  filters.append(button);
}
query.oninput = () => list(selected);
list(
  ["Games", "Research", "Systems", "Tools"].includes(params.get("category"))
    ? params.get("category")
    : "All",
);
const canvas = document.querySelector("#field");
const ctx = canvas.getContext("2d");
function terrain(phase) {
  ctx.clearRect(0, 0, 960, 900);
  for (let row = 0; row <= 96; row++) {
    ctx.beginPath();
    for (let col = 0; col <= 152; col++) {
      const x = col / 76 - 1,
        y = row / 48 - 1;
      const height =
        Math.exp(-3.4 * (x * x + y * y)) *
        (212 +
          136 * Math.sin(5 * x + 3 * y + phase) +
          95 * Math.cos(6 * y - 3 * x));
      ctx.lineTo(480 + x * 324 - y * 136, 520 + y * 216 + x * 91 - height);
    }
    ctx.fillStyle = "#f8f7f1";
    ctx.strokeStyle = row < 52 ? "#d84c21" : "#143f35";
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.lineTo(940, 900);
    ctx.lineTo(0, 900);
    ctx.fill();
  }
}
terrain(0.7);
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  canvas.parentElement.onpointermove = (e) =>
    terrain((e.clientX / innerWidth) * 2);
}

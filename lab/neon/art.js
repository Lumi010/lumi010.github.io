import { randomSource, length } from "./agent.js";
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
let c = ctx;
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}
function poly(fill, ...pts) {
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2)
    c.lineTo(Math.round(pts[i]), Math.round(pts[i + 1]));
  c.closePath();
  c.fill();
}
function gradient(y, end, ...colors) {
  const g = c.createLinearGradient(0, y, 0, end);
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
const sky = document.createElement("canvas");
sky.width = 640;
sky.height = 168;
function skyline() {
  c = sky.getContext("2d");
  const random = randomSource(77);
  box(
    0,
    0,
    640,
    168,
    gradient(0, 153, "#14113f", "#502484", "#e34991", "#ffae60"),
  );
  for (let i = 0; i < 190; i++)
    box(random() * 640, random() * 92, 1, 1, "#ffe2e5a6");
  const glow = c.createRadialGradient(320, 114, 12, 320, 114, 120);
  glow.addColorStop(0, "#ff973e");
  glow.addColorStop(1, "#ff602000");
  box(0, 0, 640, 168, glow);
  const sun = gradient(47, 156, "#fffc9c", "#ffbe55", "#ff485d");
  for (let y = -57; y <= 57; y++) {
    if (y > 0 && y % 8 < Math.ceil(y / 14)) continue;
    const w = Math.sqrt(57 ** 2 - y * y);
    box(320 - w, 104 + y, w * 2, 1, sun);
  }
  for (let i = 0; i < 40; i++)
    box(
      random() * 640,
      65 + random() * 70,
      8 + random() * 67,
      1 + random() * 2,
      "#ffb08f3b",
    );
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < 640; x++) {
      const height =
        (Math.abs(x - 320) / 320) *
          (45 + 20 * Math.sin(x * 0.052 + layer) + 10 * Math.cos(x * 0.12)) +
        12 * Math.sin(x * 0.03 + layer);
      const y = 142 + layer * 8 - height + random() * 2;
      box(x, y, 1, 170 - y, ["#873971", "#562967", "#291951"][layer]);
    }
  }
  for (let i = 0; i < 105; i++) {
    const x = random() * 640,
      w = 6 + random() * 20;
    const h =
      7 + Math.pow(random(), 2) * Math.min(88, Math.abs(x - 320) * 0.38);
    const y = 166 - h;
    box(x, y, w, h, "#20173f");
    box(x, y, w, 1, "#d050aa");
    if (h > 48) {
      box(x + w / 2, y - 13, 1, 14, "#261738");
      box(x + w / 2, y - 14, 2, 2, "#ff647f");
    }
    for (let j = 2; j < w - 2; j += 4)
      for (let k = 4; k < h; k += 5)
        if (random() < 0.35)
          box(x + j, y + k, 2, 2, random() < 0.5 ? "#8748ac" : "#f18491");
  }
  c = ctx;
}
skyline();
function palm(x, y, s, dir) {
  c.save();
  c.translate(x, y);
  c.scale(s * dir, s);
  const dark = "#100e28";
  poly(dark, -4, 0, 2, -30, 1, -60, 8, -30, 4, 0);
  for (const side of [-1, 1])
    for (let leaf = 0; leaf < 3; leaf++) {
      const w = [42, 34, 19][leaf],
        h = [-8, 10, 21][leaf];
      for (let j = 0; j < 12; j++) {
        const t = j / 12;
        const a = side * w * t,
          b = -59 - h * t - 12 * Math.sin(t * Math.PI);
        poly(
          dark,
          a,
          b,
          a + side * (w / 12 + 2),
          b - 2 + 3 * t,
          a + side * 6,
          b + 9 - 5 * t,
        );
      }
    }
  c.restore();
}
function car(x, y, s, rival, nitro) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(s, s);
  const base = rival ? "#ff3d98" : "#cbfa37",
    shade = rival ? "#a31664" : "#65991c",
    light = rival ? "#ff9bdb" : "#f6ffac";
  const dark = "#0a0a1c";
  box(-54, -7, 108, 10, "#050615a8");
  box(-43, -3, 86, 5, rival ? "#ff229972" : "#bcff537a");
  for (const side of [-1, 1]) {
    box(side * 37 - 8, -18, 16, 18, dark);
    if (nitro)
      poly(
        "#45f4ff",
        side * 26 - 7,
        -6,
        side * 26,
        20 + Math.random() * 18,
        side * 26 + 7,
        -6,
      );
  }
  poly(
    dark,
    -47,
    -7,
    -50,
    -24,
    -34,
    -29,
    -24,
    -41,
    24,
    -41,
    34,
    -29,
    50,
    -24,
    47,
    -7,
  );
  poly(
    base,
    -45,
    -9,
    -48,
    -24,
    -32,
    -27,
    -23,
    -39,
    23,
    -39,
    32,
    -27,
    48,
    -24,
    45,
    -9,
  );
  poly("#261638", -29, -27, -21, -37, 21, -37, 29, -27);
  poly("#493574", -26, -29, -20, -36, 15, -36, 4, -29);
  for (let i = 0; i < 3; i++)
    box(-22 - i * 2, -35 + i * 3, 44 + 4 * i, 1, "#13142c");
  box(-47, -24, 94, 3, light);
  box(-45, -21, 90, 11, shade);
  box(-43, -20, 86, 8, dark);
  box(-11, -18, 22, 6, "#dbdcfb");
  box(-7, -17, 14, 4, "#4b4063");
  box(-40, -9, 80, 4, dark);
  for (const side of [-1, 1]) {
    box(side * 36 - 3, -31, 6, 7, dark);
    box(side * 29 - 13, -19, 26, 6, "#fd124f");
    box(side * 29 - 12, -18, 24, 2, "#ffcebd");
    box(side * 26 - 5, -8, 10, 4, "#575371");
    box(side * 26 - 4, -7, 8, 2, dark);
  }
  box(-50, -32, 100, 4, dark);
  box(-50, -32, 100, 1, light);
  c.restore();
}
function gate(x, y, s, block) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  if (block) {
    box(-61, -36, 122, 37, "#591438");
    box(-60, -34, 120, 29, "#fa3156");
    for (let i = -54; i < 50; i += 25)
      poly("#380e2b", i, -30, i + 12, -30, i + 22, -10, i + 10, -10);
    box(-60, -36, 120, 4, "#ffbfd0");
    box(-60, -6, 120, 3, "#ff8798");
  } else {
    poly("#047797", -60, 6, -50, -18, 50, -18, 60, 6);
    for (let j = 0; j < 2; j++) {
      const t = j * 10;
      poly(
        "#80fffc",
        -42,
        t - 6,
        0,
        t - 16,
        42,
        t - 6,
        42,
        t - 1,
        0,
        t - 11,
        -42,
        t - 1,
      );
    }
  }
  c.restore();
}
export function draw(player, ai, track, clock) {
  c.drawImage(sky, 0, 0);
  box(0, 166, 640, 194, gradient(166, 360, "#853672", "#281448", "#130f29"));
  const d = player.distance;
  const bend = Math.sin(d * 0.38) * 48;
  const center = (t) => 320 + bend * (1 - t) ** 2;
  const width = (t) => 20 + t * 300;
  const project = (z) => 1 / (1 + z * 2.05);
  for (let y = 166; y < 360; y++) {
    const t = (y - 166) / 136;
    const x = center(t),
      w = width(t);
    const z = (1 / Math.max(0.001, t) - 1) / 2.05 + d;
    const stripe = Math.floor(z * 12) % 2;
    if (stripe && t > 0.04) box(0, y, 640, 1, "#9f38b02a");
    box(x - w * 1.07, y, w * 2.14, 1, stripe ? "#fd6595" : "#fff5e4");
    box(x - w, y, w * 2, 1, stripe ? "#24213b" : "#26223f");
    for (const sign of [-1, 1]) {
      box(x + sign * w * 0.974, y, 1 + w * 0.01, 1, "#bca5d9");
      if (z % 0.32 < 0.18)
        box(x + (sign * w) / 3, y, 1 + w * 0.013, 1, "#9786b5");
    }
  }
  for (let i = 21; i >= 0; i--) {
    const t = project((i + 1 - ((d * 2) % 1)) * 0.5);
    for (const side of [-1, 1]) {
      const x = center(t) + side * (width(t) * 1.26 + 8);
      palm(x, 166 + 136 * t, t * 3, side);
      box(
        x - side * width(t) * 0.12,
        166 + 95 * t,
        Math.max(1, 4 * t),
        40 * t,
        "#ffa3c5",
      );
    }
  }
  const objects = [];
  for (let i = player.passed; i < Math.min(length, player.passed + 5); i++) {
    const z = i + 1 - d;
    const t = project(z);
    const x = center(t),
      y = 166 + t * 136;
    objects.push({
      z,
      paint: () => {
        gate(x + ((track[i].pad - 1) * width(t) * 2) / 3, y, t, false);
        gate(x + ((track[i].block - 1) * width(t) * 2) / 3, y, t, true);
      },
    });
  }
  let rivalPoint = null;
  const lead = ai.distance - d;
  if (lead > -0.12 && lead < 6) {
    const t = project(Math.max(0.04, lead));
    objects.push({
      z: lead,
      paint: () => {
        const x = center(t) + ((ai.x - 1) * width(t) * 2) / 3,
          y =
            166 +
            136 * t -
            40 *
              Math.max(0, 1 - Math.abs(player.x - ai.x) * 1.6) *
              Math.max(0, 1 - Math.abs(lead) * 3);
        c.globalAlpha =
          Math.abs(player.x - ai.x) < 0.6 && lead < 0.6 ? 0.48 : 1;
        rivalPoint = { x, y: y - 53 * t };
        car(x, y, t * 0.94, true, ai.nitro > 0);
        c.globalAlpha = 1;
        c.fillStyle = "#ff9bd5";
        c.textAlign = "center";
        c.font = "bold 10px monospace";
        c.fillText("AI", x, y - 46 * t);
      },
    });
  }
  objects.sort((a, b) => b.z - a.z).forEach((o) => o.paint());
  car(
    320 + (player.x - 1) * 213,
    305 + Math.sin(clock * 14),
    1.18,
    false,
    player.nitro > 0,
  );
  if (player.slow > 0) box(0, 0, 640, 360, "#ff16411c");
  return rivalPoint;
}

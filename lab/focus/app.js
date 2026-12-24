import { inspect } from "./model.js";
import { get, form } from "../ui.js";
let images = [],
  generation = 0;
function sample(index) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 650;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fffdf6";
  context.fillRect(0, 0, 900, 650);
  if (index) context.filter = "blur(3px)";
  context.fillStyle = "#11392f";
  context.font = "bold 46px Georgia";
  context.fillText("Field notes", 55, 95);
  context.font = "26px monospace";
  for (let i = 0; i < 10; i++)
    context.fillText(
      "Sample " +
        String(i + 1).padStart(2, "0") +
        "    Aperture f/8    Test sheet",
      55,
      175 + i * 44,
    );
  return canvas;
}
async function load(file, index) {
  const source = file ? await createImageBitmap(file) : sample(index);
  try {
    const s = 900 / Math.max(source.width, source.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(3, Math.round(source.width * s));
    canvas.height = Math.max(3, Math.round(source.height * s));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const original = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      canvas,
      ctx,
      original,
      ...inspect(original.data, canvas.width, canvas.height),
    };
  } finally {
    source.close?.();
  }
}
function paint() {
  const mode = get("layer").value;
  get("legend").textContent =
    mode === "Original"
      ? "Compare text and corners at a similar scale."
      : mode === "Exposure"
        ? "Red marks near-white pixels. Blue marks near-black pixels."
        : "Brighter pixels indicate stronger local contrast.";
  get("comparison").replaceChildren(
    ...images.map(
      ({ canvas, ctx, original, gray, edges, detail, dark, bright }, index) => {
        const display = new ImageData(
          new Uint8ClampedArray(original.data),
          canvas.width,
          canvas.height,
        );
        if (mode !== "Original")
          for (let i = 0; i < gray.length; i++) {
            if (mode === "Edge strength") {
              const value = edges[i] * 3;
              display.data.fill(value, i * 4, i * 4 + 3);
            } else if (gray[i] < 8 || gray[i] >= 250)
              display.data.set(
                gray[i] < 8 ? [20, 100, 250] : [240, 60, 35],
                i * 4,
              );
          }
        ctx.putImageData(display, 0, 0);
        const block = document.createElement("div");
        const title = document.createElement("h2");
        title.textContent =
          (index ? "B" : "A") + " · Detail " + detail.toFixed(1);
        const stats = document.createElement("p");
        stats.textContent =
          dark.toFixed(1) + "% dark · " + bright.toFixed(1) + "% bright";
        block.append(title, canvas, stats);
        return block;
      },
    ),
  );
}
const run = form(async () => {
  const token = ++generation;
  const files = ["left", "right"].map((id) => get(id).files[0]);
  if (Boolean(files[0]) !== Boolean(files[1]))
    throw Error("Choose both photos for comparison.");
  const results = await Promise.all(files.map(load));
  if (token !== generation) return;
  images = results;
  const gap = images[0].detail - images[1].detail;
  get("summary").textContent =
    (files[0] ? "Local photos. " : "Synthetic example. ") +
    (Math.abs(gap) < 0.1
      ? "Similar edge scores."
      : (gap > 0 ? "A" : "B") +
        " has stronger edge variation. Check for noise before choosing.");
  paint();
});
get("layer").onchange = paint;
get("demo").onclick = () => {
  get("settings").reset();
  run();
};
for (const id of ["left", "right"])
  get(id).onchange = () => {
    generation++;
    get("summary").textContent =
      "Press Compare locally to refresh these results.";
  };
run();

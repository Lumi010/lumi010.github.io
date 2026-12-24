import { get, form, number, metrics, download } from "../ui.js";
import { pack } from "./pack.js";
const sizes = { A4: [2100, 2970], Letter: [2159, 2794], A3: [2970, 4200] };
const unit = (id) => Math.round(number(id) * 10);
const sheet = get("sheet");
let revision = 0;
const run = form(async () => {
  const request = ++revision;
  get("save").disabled = true;
  const [pw, ph] = sizes[get("paper").value];
  const width = unit("width"),
    height = unit("height");
  const cells = pack(pw, ph, width, height, unit("margin"), unit("gap"));
  if (!cells.length)
    throw Error("No label fits. Reduce the dimensions or select larger paper.");
  const file = get("art").files[0];
  let image = "";
  if (file) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      throw Error("Choose a JPG, PNG or WebP.");
    const bitmap = await createImageBitmap(file);
    const clean = document.createElement("canvas");
    const scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height));
    clean.width = Math.max(1, Math.round(bitmap.width * scale));
    clean.height = Math.max(1, Math.round(bitmap.height * scale));
    clean.getContext("2d").drawImage(bitmap, 0, 0, clean.width, clean.height);
    bitmap.close();
    image =
      '<defs><image id="artwork" width="' +
      width +
      '" height="' +
      height +
      '" href="' +
      clean.toDataURL() +
      '"/></defs>';
  }
  const pieces = cells.map((cell, i) => {
    const turn = cell.width !== width;
    const transform =
      "translate(" +
      (cell.x + (turn ? cell.width : 0)) +
      " " +
      cell.y +
      ") rotate(" +
      (turn ? 90 : 0) +
      ")";
    const content = file
      ? '<use href="#artwork"/>'
      : '<text font-family="sans-serif" font-size="44" text-anchor="middle" x="' +
        width / 2 +
        '" y="' +
        (height / 2 + 15) +
        '">' +
        (i + 1) +
        "</text>";
    return (
      '<g transform="' +
      transform +
      '">' +
      content +
      '<rect width="' +
      width +
      '" height="' +
      height +
      '" fill="none" stroke="#657774" stroke-width="1"/></g>'
    );
  });
  const xml =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    pw / 10 +
    'mm" height="' +
    ph / 10 +
    'mm" viewBox="0 0 ' +
    pw +
    " " +
    ph +
    '"><rect width="100%" height="100%" fill="white"/>' +
    image +
    pieces.join("") +
    "</svg>";
  const blob = new Blob([xml], { type: "image/svg+xml" });
  const img = new Image();
  img.src = URL.createObjectURL(blob);
  try {
    await img.decode();
    if (request !== revision) return;
    sheet.width = pw;
    sheet.height = ph;
    sheet.style.border = "1px solid #ced9d2";
    sheet.getContext("2d").drawImage(img, 0, 0, pw, ph);
    metrics({
      Labels: cells.length,
      Rotated: cells.filter((r) => r.width !== width).length,
      "Used area":
        ((100 * cells.length * width * height) / pw / ph).toFixed(1) + "%",
    });
    get("save").disabled = false;
    get("save").onclick = () => download("print-sheet.svg", blob);
    get("result").textContent =
      get("paper").value + " · " + width / 10 + " × " + height / 10 + " mm";
  } finally {
    URL.revokeObjectURL(img.src);
  }
});
get("settings").oninput = () => {
  revision++;
  get("save").disabled = true;
  get("result").textContent = "Plan again to update this preview.";
};
run();

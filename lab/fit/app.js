import { form, get, number, metrics, download } from "../ui.js";
let preview;
function clear() {
  get("save").disabled = true;
  get("preview").hidden = true;
  get("metrics").replaceChildren();
  get("hint").hidden = false;
  if (preview) URL.revokeObjectURL(preview);
}
get("settings").oninput = clear;
form(async () => {
  clear();
  const file = get("file").files[0];
  const controls = [...get("settings").elements];
  const limit = number("limit") * 1000;
  const edge = number("edge");
  controls.forEach((c) => (c.disabled = true));
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 24; attempt++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let low = 45,
        high = 96,
        best;
      while (low <= high) {
        const quality = Math.floor((low + high) / 2);
        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", quality / 100),
        );
        if (!blob) throw Error("Could not encode this image.");
        if (blob.size <= limit) {
          best = blob;
          low = quality + 1;
        } else high = quality - 1;
      }
      if (best) {
        preview = URL.createObjectURL(best);
        get("preview").src = preview;
        get("preview").hidden = false;
        get("hint").hidden = true;
        metrics({
          "Original KB": Math.ceil(file.size / 1000),
          "Output KB": Math.ceil(best.size / 1000),
          Pixels: canvas.width + "×" + canvas.height,
        });
        get("save").onclick = () =>
          download(file.name.replace(/\.[^.]+$/, "") + "-fit.jpg", best);
        get("save").disabled = false;
        return;
      }
      scale *= 0.8;
    }
    throw Error("Try a larger file limit.");
  } finally {
    bitmap?.close();
    controls.forEach((c) => (c.disabled = false));
  }
});

import { get, form, metrics } from "../ui.js";
const ctx = document.querySelector("canvas").getContext("2d");
const db = (power) => 10 * Math.log10(Math.max(power, 1e-10));
function render(samples) {
  ctx.clearRect(0, 0, 900, 320);
  samples.forEach(({ power, peak }, i) => {
    ctx.fillStyle = peak >= 0.99 ? "#ff8964" : i < 30 ? "#eec967" : "#79e9bd";
    ctx.fillRect(i * 9, 320, 7, -Math.max(2, 310 + db(power) * 4));
  });
  if (samples.length !== 100) return;
  const rms = (group) =>
    db(group.reduce((sum, s) => sum + s.power, 0) / group.length);
  const quiet = rms(samples.slice(0, 30)),
    speech = rms(samples.slice(30));
  const clipped = samples.filter((s) => s.peak >= 0.99).length;
  metrics({
    "Room dBFS": quiet.toFixed(1),
    "Speech dBFS": speech.toFixed(1),
    "Gap in dB": (speech - quiet).toFixed(1),
  });
  get("result").textContent = clipped
    ? clipped + " near-clipping windows. Try lowering input gain."
    : speech - quiet < 12
      ? "Low separation. Move closer or reduce background noise."
      : "Clear separation in this sample. No near-clipping peaks detected.";
}
function demo() {
  get("stage").textContent = "Synthetic example · quiet then speech";
  render(
    Array.from({ length: 100 }, (_, i) => ({
      power: i < 30 ? 0.000004 : 0.004 + 0.038 * Math.sin(i) ** 2,
      peak: 0.7,
    })),
  );
}
get("demo").onclick = demo;
demo();
form(async () => {
  const buttons = document.querySelectorAll("button");
  buttons.forEach((b) => (b.disabled = true));
  let stream, context;
  try {
    context = new AudioContext();
    await context.resume();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        noiseSuppression: false,
        autoGainControl: false,
        echoCancellation: false,
      },
    });
    const meter = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(meter);
    const buffer = new Float32Array(meter.fftSize);
    const samples = [];
    get("metrics").replaceChildren();
    get("result").textContent = "";
    for (let i = 0; i < 100; i++) {
      get("stage").textContent =
        (i < 30 ? "Stay quiet · " : "Speak now · ") +
        Math.ceil(((i < 30 ? 30 : 100) - i) / 10) +
        " s";
      await new Promise((resolve) => setTimeout(resolve, 100));
      meter.getFloatTimeDomainData(buffer);
      samples.push({
        power: buffer.reduce((sum, x) => sum + x * x, 0) / buffer.length,
        peak: buffer.reduce((p, x) => Math.max(p, Math.abs(x)), 0),
      });
      render(samples);
    }
    get("stage").textContent = "Microphone sample complete";
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
    await context?.close();
    buttons.forEach((b) => (b.disabled = false));
  }
});

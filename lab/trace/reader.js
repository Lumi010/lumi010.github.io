import { parseHar } from "./analysis.js";
// Discard the original HAR in this worker. Only derived rows reach the UI.
self.onmessage = async ({ data: file }) => {
  try {
    const trace = parseHar(JSON.parse(await file.text()));
    self.postMessage(trace);
  } catch {
    self.postMessage(null);
  }
};

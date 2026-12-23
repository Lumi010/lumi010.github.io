import { analyzeWave, MAX_FILE_BYTES } from './wave.js';

let latestRun = 0;

self.addEventListener('message', async ({ data: { runId, files, floor } }) => {
  latestRun = runId;
  const results = [];
  for (const file of files) {
    if (runId !== latestRun) return;
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error('File exceeds the 25 MB limit.');
      results.push({ name: file.name, report: analyzeWave(await file.arrayBuffer(), floor) });
    } catch (error) {
      results.push({ name: file.name, error: error.message });
    }
  }
  if (runId === latestRun) self.postMessage({ runId, results });
});

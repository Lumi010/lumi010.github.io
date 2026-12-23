import { trace, simulate } from "./model.js";
import { availableParallelism } from "node:os";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";

const patterns = ["local", "mixed", "uniform", "scan"];
const capacities = [4, 8, 12, 16, 32, 64];
if (isMainThread) {
  const count = Number(process.argv[2] || 100);
  if (!Number.isInteger(count) || count < 1 || count > 10000)
    throw Error("Choose 1–10000 seeds");
  const jobs = Math.min(3, availableParallelism(), count);
  const results = await Promise.all(
    Array.from(
      { length: jobs },
      (_, offset) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: { count, jobs, offset },
          });
          worker.once("error", reject);
          worker.once("message", resolve);
        }),
    ),
  );
  console.log(
    "workload,slots,seeds,LRU_pct,FIFO_pct,Clock_pct,paired_LRU_minus_FIFO_pp,standard_error_pp",
  );
  for (const pattern of patterns) {
    for (const capacity of capacities) {
      const entries = results
        .flat()
        .filter((row) => row.pattern === pattern && row.capacity === capacity);
      const mean = (key) =>
        entries.reduce((sum, row) => sum + row[key], 0) / count;
      const delta = mean("diff");
      const se =
        count > 1
          ? Math.sqrt(
              entries.reduce((sum, row) => sum + (row.diff - delta) ** 2, 0) /
                (count * (count - 1)),
            )
          : NaN;
      const columns = ["LRU", "FIFO", "Clock"]
        .map(mean)
        .concat(delta, se)
        .map((v) => ((v * 100) / 4096).toFixed(5));
      console.log([pattern, capacity, count, ...columns].join(","));
    }
  }
} else {
  const { count, jobs, offset } = workerData;
  const entries = [];
  for (let seed = 1 + offset; seed <= count; seed += jobs) {
    for (const pattern of patterns) {
      const stream = trace(pattern, seed);
      for (const capacity of capacities) {
        const hits = simulate(stream, capacity);
        entries.push({
          pattern,
          capacity,
          ...hits,
          diff: hits.LRU - hits.FIFO,
        });
      }
    }
  }
  parentPort.postMessage(entries);
}

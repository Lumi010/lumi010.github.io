import { readFileSync, statSync } from "node:fs";
import { parseHar, report } from "./analysis.js";
try {
  const [, , file, policy] = process.argv;
  if (!file || !policy)
    throw Error("Usage: node budget.mjs capture.har limits.json");
  if (statSync(file).size > 50000000) throw Error("HAR exceeds 50 MB");
  const read = (path) =>
    JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
  const summary = report(parseHar(read(file)), read(policy));
  console.log(JSON.stringify(summary, null, 2));
  if (summary.budgets.some((b) => b.state !== "pass")) process.exitCode = 1;
} catch {
  console.error(
    "Expected a valid HAR (≤50 MB) and budget. Run node budget.mjs capture.har limits.json",
  );
  process.exitCode = 2;
}

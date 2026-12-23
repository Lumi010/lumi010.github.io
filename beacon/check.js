import { collect } from "./sources.js";
import { setTimeout as wait } from "node:timers/promises";

const runs = process.argv.includes("--soak") ? 10 : 1;
for (let pass = 0; pass < runs; pass++) {
  if (pass) await wait(9 * 60 * 1000);
  const results = await collect(["OGDC"]);
  console.log(
    new Date().toISOString(),
    results.map((r) => r.source + "=" + (r.error || r.items.length)).join(" "),
  );
  if (results.some((r) => r.error)) process.exitCode = 1;
}

import test from "node:test";
import assert from "node:assert/strict";
import { metrics, compare, parseHar, report, check } from "./analysis.js";
import { example } from "./sample.js";
const current = parseHar(example(true)),
  old = parseHar(example(false));
test("Repeated endpoints are grouped without their query strings", () => {
  const delta = compare(old.rows, current.rows)[0];
  assert.equal(delta.key, "GET https://shop.example/api/products");
  assert.equal(delta.newCount, 2);
  assert.equal(delta.delta, 1963);
});
test("Overlap counts parallel work once, including adjacent boundaries", () => {
  const m = metrics(
    [
      [0, 10],
      [5, 5],
      [10, 2],
      [16, 2],
    ].map(([start, time]) => ({ start, time })),
  );
  assert.equal(m.busy, 14);
  assert.equal(m.peak, 2);
  assert.equal(m.span, 18);
  assert.equal(m.p95, 10);
});
test("Unmeasured sizes cannot silently pass", () => {
  const har = example(true);
  har.log.entries[0].response.bodySize = -1;
  const stats = metrics(parseHar(har).rows);
  const states = check(stats, {
    span: 3000,
    p95: 800,
    bytes: 4000000,
    errors: 0,
  });
  assert.deepEqual(
    states.map((s) => s.state),
    ["pass", "over", "unknown", "over"],
  );
});
test("Credentials, fragments, query strings and request bodies stay out of rows", () => {
  const har = example(false);
  Object.assign(har.log.entries[0].request, {
    url: "https://private:secret@shop.example/private-path?a=secret#secret",
    postData: { text: "secret" },
  });
  const trace = parseHar(har);
  assert.ok(!JSON.stringify(trace).includes("secret"));
  assert.ok(
    !JSON.stringify(
      report(trace, { span: 1, p95: 1, bytes: 1, errors: 1 }),
    ).includes("private-path"),
  );
});
test("Incomplete phases and nested TLS do not inflate totals", () => {
  const har = example(false);
  har.log.entries.push(null);
  har.log.entries[0].timings = { ssl: 30, connect: 50, send: -1 };
  const trace = parseHar(har);
  assert.equal(trace.skipped, 1);
  assert.deepEqual(trace.rows[0].parts, [0, 0, 50, 0, 0, 0, 168]);
  assert.throws(() => parseHar({ log: { entries: [] } }));
});

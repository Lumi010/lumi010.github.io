import test from "node:test";
import assert from "node:assert/strict";
import { analyze, compareDrop, describeDrop } from "./model.js";
test("sessions ordered, duplicate dates rejected, drawdown relative to prior peak", () => {
  const csv = "2026-01-03,75,80\n2026-01-02,100,0\n2026-01-01,80,1";
  const result = analyze(csv);
  assert.deepEqual(
    [result.start, result.end, result.rows[2].drawdown],
    [1, 2, -25],
  );
  assert.throws(() => analyze(csv + "\n2026-01-01,1,1"));
  assert.throws(() => analyze(csv + "\n2026-02-30,1,1"));
});

test("pasted spreadsheet data compares low-day volume and tracks recovery", () => {
  const history = analyze('Date\tClose\tVolume\n2026-01-01\t100\t1,000\n2026-01-02\t90\t3,000\n2026-01-05\t100\t800');
  const drop = describeDrop(history);
  assert.equal(drop.volumeRatio, 3);
  assert.equal(drop.baselineSessions, 1);
  assert.equal(drop.sessionsToLow, 1);
  assert.deepEqual(drop.recovery, { date: "2026-01-05", sessions: 1 });
  assert.equal(drop.gapToPeak, 0);
  assert.equal(drop.rebounds[0].change, null);
  assert.equal(describeDrop(analyze("2026-01-01,90,100\n2026-01-02,100,50")), null);
  assert.equal(analyze('Date,Close,Volume\n2026-01-01,100,"1,000"\n2026-01-02,90,"3,000"').rows[1].volume, 3000);
});

test("benchmark compares exact event dates and reports a missing date", () => {
  const stock = analyze("date,close,volume\n2026-01-05,100,1\n2026-01-06,85,2");
  const benchmark = analyze("date,close\n2026-01-05,1000\n2026-01-06,970", { requireVolume: false });
  const relative = compareDrop(stock, benchmark.rows);
  assert.equal(relative.difference.toFixed(2), "-12.00");
  assert.deepEqual(compareDrop(stock, benchmark.rows.slice(0, 1)), { missing: ["2026-01-06"] });
  assert.throws(() => analyze("date,close\n2026-01-05,1000\n2026-01-06,970"));
});

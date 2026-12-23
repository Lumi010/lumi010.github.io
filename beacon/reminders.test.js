import test from "node:test";
import assert from "node:assert/strict";
import { pakistanTime, reminders } from "./reminders.js";
test("PKT date validation crosses midnight", () => {
  assert.equal(
    pakistanTime("2027-01-01 02:00"),
    Date.parse("2026-12-31T21:00:00Z"),
  );
  assert.ok(Number.isNaN(pakistanTime("2027-02-29 16:00")));
});
test("delivery retry, duplicate prevention and missed wakeup", async () => {
  const db = reminders(":memory:");
  const due = pakistanTime("2027-02-05 09:00");
  const options = {
    getSubcommand: () => "add",
    getString: (key) => (key === "label" ? "MUET" : "2027-02-05 09:00"),
  };
  const log = [];
  assert.match(db.handle(options, 0), /Saved/);
  assert.match(db.handle(options, 0), /Already/);
  await assert.rejects(
    db.tick(async () => {
      throw Error("offline");
    }, due - 8000000),
  );
  for (const time of [due - 8000000, due - 7000000, due + 1000, due + 2000])
    await db.tick((msg) => log.push(msg), time);
  assert.equal(log.length, 2);
  assert.match(log[1], /reached/);
  db.close();
});

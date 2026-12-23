import { DatabaseSync } from "node:sqlite";
import { SlashCommandBuilder, escapeMarkdown } from "discord.js";

export const reminderCommand = new SlashCommandBuilder()
  .setName("deadline")
  .setDescription("Private application reminders in Pakistan time")
  .addSubcommand((s) =>
    s
      .setName("add")
      .setDescription("Add a reminder")
      .addStringOption((o) =>
        o
          .setName("label")
          .setDescription("What is due?")
          .setMaxLength(100)
          .setRequired(true),
      )
      .addStringOption((o) =>
        o
          .setName("when")
          .setDescription("YYYY-MM-DD HH:mm in Pakistan time")
          .setRequired(true),
      ),
  )
  .addSubcommand((s) => s.setName("list").setDescription("Upcoming deadlines"))
  .addSubcommand((s) =>
    s
      .setName("remove")
      .setDescription("Cancel a reminder")
      .addIntegerOption((o) =>
        o
          .setName("id")
          .setDescription("Number from list")
          .setRequired(true)
          .setMinValue(1),
      ),
  );

export function pakistanTime(text) {
  if (!/^\d{4}-\d\d-\d\d ([01]\d|2[0-3]):[0-5]\d$/.test(text)) return NaN;
  const utc = Date.parse(text.replace(" ", "T") + ":00Z");
  if (
    !Number.isFinite(utc) ||
    new Date(utc).toISOString().slice(0, 10) !== text.slice(0, 10)
  )
    return NaN;
  return utc - 5 * 3600000;
}
function describe(row) {
  return (
    "#" +
    row.id +
    " " +
    escapeMarkdown(row.label) +
    " · <t:" +
    Math.floor(row.due / 1000) +
    ":f>"
  );
}
export function reminders(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS reminders(id INTEGER PRIMARY KEY AUTOINCREMENT,label TEXT NOT NULL,due INTEGER NOT NULL, stage INTEGER DEFAULT 0, UNIQUE(label,due));`);
  let busy = false;
  return {
    handle(options, now = Date.now()) {
      const action = options.getSubcommand();
      if (action === "list") {
        const rows = db
          .prepare("SELECT * FROM reminders WHERE stage<3 ORDER BY due LIMIT 8")
          .all();
        return rows.map(describe).join("\n") || "No upcoming deadlines.";
      }
      if (action === "remove") {
        return db
          .prepare("DELETE FROM reminders WHERE id=?")
          .run(options.getInteger("id")).changes
          ? "Cancelled."
          : "Unknown reminder.";
      }
      const label = options.getString("label").trim();
      const due = pakistanTime(options.getString("when"));
      if (!label || !Number.isFinite(due) || due <= now)
        return "Enter a label and a future time as YYYY-MM-DD HH:mm PKT.";
      const row = db
        .prepare(
          "INSERT OR IGNORE INTO reminders(label,due) VALUES(?,?) RETURNING *",
        )
        .get(label, due);
      return row ? "Saved " + describe(row) : "Already saved.";
    },
    async tick(send, now = Date.now()) {
      if (busy) return;
      busy = true;
      try {
        db.prepare("DELETE FROM reminders WHERE stage=3 AND due<?").run(
          now - 86400000,
        );
        const candidates = db
          .prepare(
            "SELECT * FROM reminders WHERE stage<3 AND due<=? ORDER BY due",
          )
          .all(now + 86400000);
        for (const row of candidates) {
          const stage = row.due <= now ? 3 : row.due - now <= 3600000 ? 2 : 1;
          if (stage <= row.stage) continue;
          const label = [
            "",
            "Due within 24 hours",
            "Due within one hour",
            "Deadline reached",
          ][stage];
          await send(label + " · " + describe(row));
          db.prepare("UPDATE reminders SET stage=? WHERE id=?").run(
            stage,
            row.id,
          );
        }
      } finally {
        busy = false;
      }
    },
    close: () => db.close(),
  };
}

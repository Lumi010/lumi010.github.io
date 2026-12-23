import { DatabaseSync } from "node:sqlite";

export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS watch(symbol TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS seen(url TEXT PRIMARY KEY,title TEXT,stamp INTEGER);`);
  const list = () =>
    db
      .prepare("SELECT symbol FROM watch ORDER BY symbol")
      .all()
      .map((row) => row.symbol);
  return {
    list,
    edit(symbol, remove = false) {
      if (remove) db.prepare("DELETE FROM watch WHERE symbol=?").run(symbol);
      else {
        if (list().length >= 10) throw Error("Watchlist limit is 10.");
        db.prepare("INSERT OR IGNORE INTO watch VALUES(?)").run(symbol);
      }
      return list();
    },
    fresh(item) {
      const row = db
        .prepare("SELECT title,stamp FROM seen WHERE url=?")
        .get(item.url);
      return (
        !row ||
        row.title !== item.title ||
        Date.now() - row.stamp > 7 * 86400000
      );
    },
    sent(items) {
      const save = db.prepare("INSERT OR REPLACE INTO seen VALUES(?,?,?)");
      for (const item of items) save.run(item.url, item.title, Date.now());
      db.prepare("DELETE FROM seen WHERE stamp<?").run(
        Date.now() - 30 * 86400000,
      );
    },
    close: () => db.close(),
  };
}

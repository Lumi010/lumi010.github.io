import { test } from "node:test";
import assert from "node:assert/strict";
import { openStore } from "./store.js";
import { scholarships, quote, topics, stock } from "./sources.js";
test("filter archived and unrelated links", () => {
  const links = scholarships(
    '<a href="/lao/new">New scholarship</a><a href="/lao/archive">Inactive scholarships</a><a href="https://example.com/lao/x">Scholarship</a>',
  );
  assert.equal(links.length, 1);
  assert.equal(links[0].url, "https://www.hec.gov.pk/lao/new");
});
test("feed parsing and invalid ticker", async () => {
  assert.equal(
    quote('<div class="quote__close">Rs.120.34</div>', "ABC").title.trim(),
    "ABC · PKR 120.34",
  );
  assert.throws(() => quote("", "XX"));
  await assert.rejects(stock("../ABC"));
  assert.equal(topics("<item><title>sports</title></item>")[0].title, "sports");
});
test("watchlist and delivery deduplication", () => {
  const store = openStore(":memory:");
  store.edit("OGDC");
  store.edit("OGDC");
  assert.deepEqual(store.list(), ["OGDC"]);
  assert.deepEqual(store.edit("OGDC", true), []);
  const item = { title: "Test", url: "https://example.com" };
  assert.ok(store.fresh(item));
  store.sent([item]);
  assert.ok(!store.fresh(item));
  assert.ok(store.fresh({ ...item, title: "Changed" }));
  store.close();
});

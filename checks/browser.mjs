import { chromium } from "playwright-core";

import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:8622/";

const browser = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const errors = [];
try {
  for (const width of [1300, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 860 } });
    page.setDefaultTimeout(12000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base);
    await page.waitForSelector("#projects article:visible");

    assert.equal(await page.locator("article").count(), 20);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.getByRole("button", { name: "Games", exact: true }).click();
    assert.equal(
      await page.locator("article:visible a").getAttribute("href"),
      "lab/neon/",
    );
    await page.getByRole("button", { name: "Research", exact: true }).click();
    assert.equal(await page.locator("article:visible").count(), 4);
    await page.locator("#query").fill("cache");
    assert.equal(await page.locator("article:visible").count(), 1);
    await page.locator("#query").clear();
    await page.reload();
    await page.waitForSelector("#projects article:visible");
    assert.equal(await page.locator("article:visible").count(), 4);
    for (const path of [
      "neon",
      "focus",
      "sheets",
      "retries",
      "clips",
      "credits",
      "scheduler",
      "routes",
      "cache",
      "backup",
      "fit",
      "market",
      "gig",
      "mic",
      "DeadlineDesk",
      "CaptureCheck",
    ]) {
      await page.goto(base + "lab/" + path + "/");
      if (path === "neon") {
        await page.selectOption("#level", "0");
        assert.equal(await page.textContent("#rate"), "33.8%");
        await page.click("#start");
        await page.waitForSelector(".floatReward.loss");
        assert.match(await page.textContent(".floatReward.loss"), /−3/);
        await page.reload();
        await page.selectOption("#level", "0");
        await page.click("#train");
        assert.equal(await page.textContent("#runs"), "50");
        assert.match(
          await page.textContent("#progressNote"),
          /more pads per race/,
        );
        await page.click("#start");
        await page.click("#right");
        await page.waitForSelector(".floatReward.win");
        assert.equal(await page.textContent("#score"), "+2");
        await page.keyboard.press("p");
        assert.equal(await page.textContent("#result"), "PAUSED");
        await page.click("#start");
        assert.ok(await page.isHidden("#message"));
      }
      if (path === "focus") {
        await page.locator("#left").setInputFiles("assets/preview.jpg");
        await page.locator("#right").setInputFiles("assets/preview.jpg");
        await page.locator("form button").first().click();
        await page.getByText("Local photos. Similar edge scores.").waitFor();
        await page.locator("#layer").selectOption({ label: "Exposure" });
        assert.equal(await page.locator("canvas").count(), 2);
      }
      if (path === "sheets") {
        await page.locator("#art").setInputFiles("assets/gridworld.png");
        await page.locator("form button").click();
        const download = page.waitForEvent("download");
        await page.locator("#save").click();
        const { readFileSync } = await import("node:fs");
        const xml = readFileSync(await (await download).path(), "utf8");
        assert.match(xml, /data:image\/png;base64/);
        assert.match(xml, /width="210mm"/);
      }
      if (path === "cache") await page.waitForSelector("#studyRows p");
      if (path === "clips") {
        await page.locator("#file").setInputFiles("assets/goal-guided.mp4");
        await page.waitForFunction(
          () => document.querySelector("video").readyState > 0,
        );
        await page.locator("#mark").click();
        await page.evaluate(
          () => (document.querySelector("video").currentTime = 0.5),
        );
        await page.waitForFunction(
          () => document.querySelector("video").readyState >= 2,
        );
        await page.locator("form button").nth(1).click();
        const download = page.waitForEvent("download");
        await page.locator("#export").click();
        assert.equal((await download).suggestedFilename(), "markers.json");
      }
      if (path === "cache") {
        await page.waitForSelector(".bar");
        const download = page.waitForEvent("download");
        await page.locator("#export").click();
        assert.equal((await download).suggestedFilename(), "cache-hits.csv");
      }
      if (path === "mic" && width === 1300) {
        await page.locator("form button").first().click();
        await page
          .getByText("Microphone sample complete")
          .waitFor({ timeout: 20000 });
      }
      if (path === "fit") {
        await page.locator("#file").setInputFiles("assets/gridworld.png");
        await page.locator("#limit").fill("60");
        await page.locator("form button").click();
        const download = page.waitForEvent("download");
        await page.locator("#save").click();
        const { statSync } = await import("node:fs");
        assert.ok(statSync(await (await download).path()).size <= 60000);
      }
      if (path === "market") {
        await page.locator("#data").fill("bad");
        await page.locator("form button").first().click();
        assert.ok(await page.locator("#status").textContent());
      }
      if (path === "backup" || path === "gig")
        assert.ok(await page.locator("strong").count());
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      )
        errors.push("overflow " + path + " " + width);
    }
    await page.close();
  }
  console.log(errors.length ? errors : "Portfolio browser checks passed.");
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}

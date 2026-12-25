import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { example } from "../lab/trace/sample.js";
const base = process.env.BASE || "http://127.0.0.1:8763/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  if (process.env.RECORD) {
    const context = await browser.newContext({
      recordHar: { path: "../local-check.har", content: "omit" },
    });
    const capture = await context.newPage();
    await capture.goto(base + "lab/frame/?test=private-test");
    await capture.waitForSelector("article");
    await context.close();
  }
  for (const width of [1360, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());
    page.setDefaultTimeout(7000);
    const click = (x) => page.locator(x).first().click();
    const download = async (id) => {
      const promise = page.waitForEvent("download");
      await click(id);
      return readFileSync(await (await promise).path(), "utf8");
    };
    for (const app of ["frame", "trace"]) {
      await page.goto(base + "lab/" + app + "/");
      await page.waitForSelector(app === "frame" ? "article" : "button.row");
      if (app === "frame")
        await page.waitForFunction(
          () =>
            document.querySelector("video").readyState >= 2 &&
            !document.querySelector("video").seeking,
        );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        app + " overflow " + width,
      );
      if (process.env.SHOTS && width === 1360)
        await page.screenshot({
          path: "lab/" + app + "/demo.jpg",
          quality: 90,
        });
      if (app === "frame") {
        await click("#gap");
        await page.fill("#tag", "Correction");
        await click("#save");
        await page.getByText("1 remaining").waitFor();
        await click("#undo");
        await click("#redo");
        await page.reload();
        await page.getByText("Restored locally").waitFor();
        const data = await download("#project");
        assert.equal(JSON.parse(data).rows.length, 5);
        await click("#clear");
        await page.setInputFiles("#json", {
          name: "test.json",
          mimeType: "application/json",
          buffer: Buffer.from(data),
        });
        await page.waitForSelector("article");
        assert.ok((await download("#csv")).includes("Correction"));
        assert.ok(
          (await download("#vtt")).includes("00:00:08.100 --> 00:00:20.500"),
        );
        await page.setInputFiles("#file", "lab/frame/flight.mp4");
        await page.getByText("flight.mp4", { exact: true }).waitFor();
        assert.equal(await page.locator("article").count(), 0);
      } else {
        await click("#diff");
        assert.ok((await page.textContent("#detail")).includes("api/products"));
        await click("#domains");
        await click("#waterfall");
        await click("#errors");
        assert.equal(await page.locator("button.row").count(), 1);
        const put = (slow) =>
          page.setInputFiles("#file", {
            name: "test.har",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify(example(slow))),
          });
        await put(false);
        await page.waitForFunction(() =>
          document.querySelector("#state").textContent.includes("test.har"),
        );
        assert.equal(JSON.parse(await download("#report")).stats.errors, 0);
        const chooser = page.waitForEvent("filechooser");
        await click("#base");
        await (
          await chooser
        ).setFiles({
          name: "old.har",
          mimeType: "application/json",
          buffer: Buffer.from(JSON.stringify(example(true))),
        });
        await page.getByText(/old.har/).waitFor();
        await click("#diff");
        if (process.env.RECORD) {
          await page.setInputFiles("#file", "../local-check.har");
          await page.getByText(/local-check.har/).waitFor();
          const result = await download("#report");
          assert.ok(JSON.parse(result).stats.count > 3);
          assert.ok(!result.includes("private-test"));
        }
      }
      console.log(app, width, "passed");
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}

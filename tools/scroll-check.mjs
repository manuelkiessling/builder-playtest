import { chromium, devices } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false },
  logLevel: "error",
});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage(devices["iPhone 13 Pro Max"]);
  const client = await page.context().newCDPSession(page);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const url = new URL(
    process.env.BUILT ? "docs/" : "",
    server.resolvedUrls.local[0],
  );
  url.searchParams.set("skin", process.env.SKIN ?? "bay");
  url.searchParams.set("labor", "air");
  await page.addInitScript(() =>
    localStorage.setItem("werkfeld.resolution", "270"),
  );
  await page.goto(url.href);
  await page
    .locator("#loading")
    .waitFor({ state: "detached", timeout: 120000 });
  const panel = page.locator("#precision");
  const touch = (type, x, y) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  async function swipe(x, y, dx, dy) {
    await touch("touchStart", x, y);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", x + (dx * i) / 8, y + (dy * i) / 8);
      await page.waitForTimeout(24);
    }
    await touch("touchEnd");
    await page.waitForTimeout(420);
  }
  const dim = await panel.boundingBox();
  const scroll = async (up) =>
    swipe(
      dim.x + dim.width * 0.52,
      dim.y + dim.height * (up ? 0.82 : 0.18),
      0,
      dim.height * (up ? -0.64 : 0.64),
    );
  const read = () =>
    panel.evaluate((el) => ({
      offset: el.scrollTop,
      rest: el.scrollHeight - el.clientHeight - el.scrollTop,
    }));
  console.log("Assembly", await read());
  await scroll(true);
  assert.ok((await read()).offset > 30);
  for (let i = 0; i < 10 && (await read()).rest > 1; i++) await scroll(true);
  assert.ok((await read()).rest <= 1);
  await scroll(false);
  assert.ok((await read()).rest > 30);
  await page.locator("[data-pick='1']").tap();
  await page.locator("#adjust").tap();
  const power = page.locator("#tune-power");
  await power.scrollIntoViewIfNeeded();
  const box = await power.boundingBox();
  const before = await power.inputValue();
  await swipe(
    box.x + box.width * 0.65,
    box.y + box.height / 2,
    box.width * 0.2,
    0,
  );
  assert.notEqual(await power.inputValue(), before);
  console.log(
    "Detail",
    await read(),
    "power",
    before,
    await power.inputValue(),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}

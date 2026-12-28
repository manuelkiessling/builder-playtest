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
  page.setDefaultTimeout(90000);
  await page.locator("#deploy").tap();
  await page.getByText("Use my build", { exact: true }).tap();
  await page.locator("#interact").tap();
  const pods = page.locator(".rideDeck .pod");
  await pods.first().waitFor();
  assert.equal(await pods.count(), 3);
  const point = async (name, id, x, y) => {
    const box = await pods
      .filter({ hasText: name })
      .locator("svg")
      .boundingBox();
    return {
      id,
      x: box.x + box.width / 2 + x * box.height,
      y: box.y + box.height / 2 + y * box.height,
    };
  };
  const send = (type, ...touchPoints) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints });
  const wait = async (str) =>
    page.waitForFunction(
      (t) => document.querySelector("#telemetry").textContent.includes(t),
      str,
    );
  for (const [width, height] of [
    [428, 926],
    [926, 428],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const throttle = await point("Throttle", 1, 0, -0.45);
    const stick = await point("Flight controls", 2, 0.38, 0.05);
    assert.ok(throttle.x < width * 0.25 && stick.x > width * 0.75);
    await send("touchStart", throttle);
    await send("touchStart", throttle, stick);
    await wait("Rudder 40°");
    assert.equal(
      await pods
        .filter({ hasText: "Flight controls" })
        .locator("output")
        .innerText(),
      "100 / 0 %",
    );
    assert.ok(
      (
        await pods.filter({ hasText: "Throttle" }).locator("output").innerText()
      ).includes("100 %"),
    );
    console.log(width, await page.locator("#telemetry").innerText());
    if (process.env.SHOT)
      await page.screenshot({
        path: process.env.SHOT + "/touch-" + width + ".png",
      });
    await send(
      "touchMove",
      throttle,
      await point("Flight controls", 2, -0.38, 0),
    );
    await wait("Rudder -40°");
    await send("touchMove", throttle, await point("Flight controls", 2, 0, 0));
    await wait("Rudder 0°");
    assert.equal(
      await pods.filter({ hasText: "Throttle" }).locator("output").innerText(),
      "100 %",
    );
    await send("touchEnd");
    await page.waitForFunction(
      () => document.querySelector(".rideDeck output").textContent === "0 %",
    );
    await page.locator("#recover").tap();
    if (!(await pods.count())) await page.locator("#interact").tap();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}

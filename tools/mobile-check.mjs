import { webkit, chromium, devices } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false },
  logLevel: "error",
});
await server.listen();
const base = new URL("docs/", server.resolvedUrls.local[0]);
const wk = process.env.BROWSER !== "chromium";
const browser = await (wk ? webkit : chromium).launch({
  executablePath: process.env.BROWSER_PATH || undefined,
  args: wk ? [] : ["--enable-unsafe-swiftshader"],
});
try {
  const device = devices["iPhone 13 Pro Max"];
  const page = await browser.newPage(device);
  page.setDefaultTimeout(180000);
  const errors = [],
    downloads = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      (m.type() === "warning" && m.text().includes("Werft"))
    ) {
      console.error(m.text().slice(0, 400));
      errors.push(m.text());
    }
  });
  page.on("request", (req) => downloads.push(new URL(req.url()).pathname));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(base + "?skin=yard");
  await page.waitForSelector("#skin[title]");
  const inspect = () =>
    page.evaluate(() => {
      const canvas = document.querySelector("#world canvas");
      return {
        skin: document.documentElement.dataset.skin,
        viewport: [innerWidth, innerHeight],
        buffer: [canvas.width, canvas.height],
        ratio: devicePixelRatio,
      };
    });
  const layout = await inspect();
  console.log(layout);
  assert.equal(layout.skin, "yard");
  assert.equal(Math.min(...layout.buffer), 480);
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll("nav img")].every(
        (i) => i.naturalWidth > 0,
      ) && !sessionStorage.getItem("werkfeld.startingYard"),
  );
  const assets = downloads.filter((s) => s.includes("/yard/"));
  console.log(assets.length, "assets");
  assert.equal(assets.length, 48);
  await page.selectOption("#resolution", "textures");
  console.log(await page.locator("dialog").innerText());
  await page.getByText("Schließen", { exact: true }).tap();
  assert.ok(assets.some((s) => s.endsWith("old_tyre.glb")));
  assert.ok(assets.every((s) => s.includes("/compact/")));
  for (const name of [
    "fir_sapling_medium.glb",
    "tree_small_02.webp",
    "industrial_sunset_02.hdr",
    "overhead_crane.glb",
  ])
    assert.ok(
      assets.some((s) => s.endsWith(name)),
      name,
    );
  assert.ok(downloads.some((s) => s.includes("/pipeline-")));
  if (process.env.SHOT)
    await page.screenshot({
      path: process.env.SHOT + "-home.png",
      scale: "css",
    });
  await page.locator("#skin").tap();
  await page.waitForSelector('html[data-skin="bay"]', { state: "attached" });
  await page.locator("#skin").tap();
  await page.waitForSelector('html[data-skin="yard"]', { state: "attached" });
  assert.equal(
    downloads.filter((s) => s.includes("/yard/") && !s.includes("/thumb-"))
      .length,
    assets.filter((s) => !s.includes("/thumb-")).length,
  );
  console.log("switch OK");
  await page.setViewportSize({
    width: device.viewport.height,
    height: device.viewport.width,
  });
  await page.waitForFunction(() => innerWidth > innerHeight);
  await page.locator("#deploy").tap();
  await page.getByText("Leihaufbau ausprobieren").tap();
  await page.waitForSelector("#telemetry:not(:empty)");
  const field = await inspect();
  console.log("field", field);
  assert.equal(field.buffer[1], 480);
  await page.locator("#interact").tap();
  await page.waitForFunction(() =>
    document.querySelector("#telemetry").textContent.includes("km/h"),
  );
  if (process.env.SHOT)
    await page.screenshot({
      path: process.env.SHOT + "-field.png",
      scale: "css",
    });
  await page.selectOption("#resolution", "360");
  assert.equal((await inspect()).buffer[1], 360);
  await page.locator("#return").tap();
  await page.waitForSelector("#deploy:visible");
  assert.deepEqual(errors, []);
  await page.close();
  const recovery = await browser.newPage(device);
  const requests = [];
  recovery.on("request", (request) => requests.push(request.url()));
  await recovery.addInitScript(() =>
    sessionStorage.setItem("werkfeld.startingYard", String(Date.now())),
  );
  await recovery.goto(base + "?skin=yard");
  const retry = await recovery.waitForSelector("#recovery");
  const url = new URL(await retry.getAttribute("href"));
  assert.equal(url.searchParams.get("skin"), "yard");
  assert.equal(url.searchParams.get("retry"), "270");
  assert.equal(requests.filter((s) => s.includes("/yard/")).length, 0);
  console.log("recovery OK");
  console.log("Passed");
} finally {
  await browser.close();
  await server.close();
}

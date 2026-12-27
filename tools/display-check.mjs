import { chromium } from "playwright";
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
  const viewport = { width: 3840, height: 2160 };
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(155000);
  const errors = [],
    requests = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      (m.type() === "warning" && m.text().includes("Werft"))
    )
      errors.push(m.text());
  });
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(
    new URL("docs/?skin=yard", server.resolvedUrls.local[0]).href,
  );
  await page.waitForSelector("#skin[title]");
  const inspect = () =>
    page.evaluate(() => {
      const canvas = document.querySelector("#world canvas"),
        gl = canvas.getContext("webgl2");
      return {
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        css: [canvas.clientWidth, canvas.clientHeight],
      };
    });
  const size = await inspect();
  console.log("4K", size);
  assert.deepEqual(size, {
    buffer: [1706, 960],
    css: [3840, 2160],
  });
  assert.ok(requests.some((r) => r.includes("/pipeline-")));
  assert.ok(requests.some((r) => r.endsWith("/yard/old_tyre.glb")));
  assert.ok(!requests.some((r) => r.includes("/compact/")));
  await page.selectOption("#resolution", "textures");
  console.log("Texture profile", await page.locator("dialog").innerText());
  await page.getByText("Schließen", { exact: true }).click();
  await page.selectOption("#resolution", "480");
  assert.deepEqual((await inspect()).buffer, [854, 480]);
  await page.mouse.click(viewport.width * 0.5, viewport.height * 0.48);
  await page.locator("#cancel").waitFor();
  console.log("Picked", await page.locator("#context").innerText());
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForFunction(
    () => document.querySelector("#world canvas").clientWidth === 1920,
  );
  assert.deepEqual((await inspect()).buffer, [854, 480]);
  await page.locator("#deploy").click();
  await page.getByText("Leihaufbau ausprobieren").click();
  await page.waitForSelector("#telemetry:not(:empty)");
  console.log("Field", await inspect());
  await page.keyboard.press("e");
  await page.waitForFunction(() =>
    document.querySelector("#telemetry").textContent.includes("km/h"),
  );
  assert.deepEqual((await inspect()).buffer, [854, 480]);
  await page.selectOption("#resolution", "720");
  assert.deepEqual((await inspect()).buffer, [1280, 720]);
  assert.match(await page.locator("#telemetry").textContent(), /km\/h/);
  await page.locator("#return").evaluate((b) => b.click());
  assert.equal(await page.inputValue("#resolution"), "720");
  await page.reload();
  await page.waitForSelector("#skin[title]");
  assert.deepEqual((await inspect()).buffer, [1280, 720]);
  assert.deepEqual(errors, []);
  console.log("Passed");
} finally {
  await browser.close();
  await server.close();
}

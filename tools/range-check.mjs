import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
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
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  page.setDefaultTimeout(155000);
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err);
  });
  const url = new URL(
    process.env.BUILT ? "docs/" : "",
    server.resolvedUrls.local[0],
  );
  url.searchParams.set("skin", process.env.SKIN ?? "bay");
  url.searchParams.set("labor", "air");
  const loc = (s) => page.locator(s);
  const key = (k) => page.keyboard.press(k);

  async function shot(n) {
    if (!process.env.SHOT) return;
    await mkdir(process.env.SHOT, { recursive: true });
    await page.screenshot({ path: process.env.SHOT + "/" + n + ".png" });
  }
  await page.addInitScript(() => {
    localStorage.setItem("werkfeld.resolution", "270");
    window.startup = { uncovered: 0, waiting: 0 };
    function observe() {
      const start = document.documentElement.hasAttribute("data-starting");
      if (!start) return;
      const cover = document.querySelector("#loading");
      const ui = document.querySelector("#deploy");
      if (ui && getComputedStyle(ui).visibility === "visible")
        window.startup.uncovered++;
      if (cover && getComputedStyle(cover).visibility === "visible")
        window.startup.waiting++;
      requestAnimationFrame(observe);
    }
    requestAnimationFrame(observe);
  });
  await page.goto(url.href);
  await loc("#shelf").waitFor();
  await loc("#loading").waitFor({ state: "detached" });
  const boot = await page.evaluate(() => ({
    ...window.startup,
    skin: document.documentElement.dataset.skin,
  }));
  console.log(boot);
  assert.equal(boot.skin, url.searchParams.get("skin"));
  assert.equal(boot.uncovered, 0);
  assert.ok(boot.waiting > 0);
  await shot("workshop");
  await key("Tab");
  await loc("#launchBoard").click();
  await loc("#telemetry:not(:empty)").waitFor();
  await loc("#rangeChart").waitFor();
  await shot("runway");
  await key("Shift+m");
  await loc("#rangeChart[aria-expanded=true]").waitFor();
  await shot("map");
  await key("Escape");
  await loc("#rangeChart[aria-expanded=false]").waitFor();
  await key("e");
  await page.waitForFunction(() =>
    document.querySelector("#telemetry").textContent.includes("km/h"),
  );
  await key("c");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () =>
      /km\/h · [3-9]\d* m ·/.test(
        document.querySelector("#telemetry").textContent,
      ),
    null,
    { timeout: 230000 },
  );
  await shot("takeoff");
  await page.keyboard.down("d");
  await page.waitForFunction(
    () => /^R 1\d\d m/.test(document.querySelector(".trackInfo").innerText),
    null,
    { timeout: 150000 },
  );
  assert.ok(
    await loc(".trackLine").evaluate((line) => line.points.length > 20),
  );
  assert.equal(
    await loc(".projection").evaluate((line) => line.points.length),
    25,
  );
  console.log("Turn", await loc(".trackInfo").innerText());
  await shot("turn");
  await loc("#rangeChart").click();
  await loc("#rangeChart[aria-expanded=true]").waitFor();
  await loc("#rangeChart.wide .flightNotes").waitFor();
  await shot("path");
  await key("Escape");
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  // Exercise the modifier through the real keyboard adapter, including
  // releasing it while the pitch key is still held.
  await page.keyboard.down("Shift");
  await page.keyboard.down("ArrowUp");
  const stickAt = (value) =>
    page.waitForFunction(
      (value) =>
        [...document.querySelectorAll(".rideDeck output")].some((e) =>
          e.textContent.endsWith(" / " + value + " %"),
        ),
      value,
    );
  await stickAt(50);
  await page.keyboard.up("Shift");
  await stickAt(100);
  await page.waitForFunction(() =>
    document
      .querySelector(".mapInfo span:last-child")
      .textContent.startsWith("-"),
  );
  await shot("descent");
  await page.keyboard.up("ArrowUp");
  await loc("#return").click();
  await loc("#shelf").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Loading cover, chart controls, takeoff, half stick, descent and return OK",
  );
} finally {
  await browser.close();
  await server.close();
}

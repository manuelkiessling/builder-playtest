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
  page.setDefaultTimeout(45000);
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
  url.searchParams.set("labor", "road");
  const loc = (s) => page.locator(s);
  const key = (k) => page.keyboard.press(k);
  const shot = async (n) => {
    if (process.env.SHOT)
      await page.screenshot({ path: process.env.SHOT + "/" + n + ".png" });
  };
  if (process.env.SHOT) await mkdir(process.env.SHOT, { recursive: true });
  await page.addInitScript(() =>
    localStorage.setItem("werkfeld.resolution", "270"),
  );
  await page.goto(url.href);
  await loc("#shelf").waitFor();
  assert.equal(await loc("html").getAttribute("lang"), "en");
  assert.equal(await loc("nav [data-part]:visible").count(), 5);
  assert.match(await loc("#plan").innerText(), /GT/i);
  console.log("Chassis tray OK");
  await shot("chassis");
  await key("Tab");
  await loc(".port").first().waitFor();
  assert.equal(await loc(".port").count(), 12);
  await loc('[data-slot="4"]').click();
  await loc(".pulses button").first().click();
  assert.match(await loc(".result").innerText(), /Stopped in/);
  console.log(await loc(".result").innerText());
  await shot("brake");
  await page.keyboard.down("w");
  await page.waitForFunction(() =>
    /Gear 1/.test(document.querySelector("#mechanics").textContent),
  );
  await key("g");
  await page.waitForFunction(() =>
    /Gear 2/.test(document.querySelector("#mechanics").textContent),
  );
  await page.keyboard.down("d");
  await page.waitForFunction(() =>
    /Steering [1-9]\d*°/.test(document.querySelector("#mechanics").textContent),
  );
  const readout = await loc("#mechanics").innerText();
  assert.match(readout, /Differential A\/B/i);
  assert.match(readout, /compression/i);
  console.log(readout);
  await shot("corner");
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await page.keyboard.down("Space");
  await page.waitForFunction(() =>
    /0.0 km\/h/.test(document.querySelector("#motion").textContent),
  );
  await page.keyboard.up("Space");
  await key("Escape");
  await loc("#launchBoard").click();
  await loc("#telemetry:not(:empty)").waitFor();
  await key("e");
  await page.keyboard.down("w");
  await page.waitForFunction(() =>
    /Gear 1/.test(document.querySelector("#telemetry").textContent),
  );
  await key("g");
  await page.waitForFunction(() =>
    /Gear 2/.test(document.querySelector("#telemetry").textContent),
  );
  console.log(await loc("#telemetry").innerText());
  await shot("road");
  await page.keyboard.up("w");
  await key("Escape");
  await loc("#shelf").waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}

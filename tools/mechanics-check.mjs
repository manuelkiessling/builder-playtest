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
  page.setDefaultTimeout(90000);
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
  await shot("drive");
  assert.match(await loc("#plan").innerText(), /2 driven · 2 steered/);
  await key("t");
  await key("t");
  await key("1");
  assert.match(await loc("#context").innerText(), /Motor/);
  await key("Escape");
  await key("t");
  await key("t");
  await key("3");
  assert.match(await loc("#context").innerText(), /Wheel/);
  await key("Escape");
  await key("Tab");
  await loc(".port").first().waitFor();
  assert.equal(await loc(".port").count(), 12);
  await page.keyboard.down("d");
  await page.waitForFunction(() =>
    document.querySelector("#mechanics")?.textContent.includes("32°"),
  );
  assert.match(await loc("#motion").innerText(), /0.0 km\/h/);
  await shot("steer");
  await page.keyboard.up("d");
  await key("Escape");
  await loc("#commitMap").click();
  await loc('a[href*="labor=air"]').click();
  await loc("#shelf").waitFor();
  assert.match(
    await loc("#plan").innerText(),
    /4 wings · 4 attached control surfaces/,
  );
  await shot("flight");
  await key("Tab");
  await loc(".port").first().waitFor();
  assert.equal(await loc(".port").count(), 10);
  await loc('[data-slot="3"]').click();
  await loc("[data-pulse=d]").click();
  assert.match(
    await loc(".result").innerText(),
    /R \d+°.*Steering 15°.*Rudder 40°/,
  );
  await loc("[data-pulse=arrowdown]").click();
  assert.match(await loc(".result").innerText(), /Pitch [1-9]/);
  const pitch = async () =>
    Number((await loc(".result").innerText()).match(/Pitch (-?\d+)/)[1]);
  const up = await pitch();
  await loc("[data-pulse=arrowup]").click();
  assert.ok((await pitch()) < up - 5);
  await shot("stick");
  await page.keyboard.down("w");
  await page.waitForFunction(() =>
    /Lift [1-9]/.test(document.querySelector("#mechanics")?.textContent),
  );
  await loc(".loom .vector").nth(3).waitFor({ state: "attached" });
  await shot("lift");
  await page.keyboard.up("w");
  await key("Escape");
  await loc("#launchBoard").click();
  await loc("#telemetry:not(:empty)").waitFor();
  await key("e");
  await page.waitForFunction(() =>
    document.querySelector("#telemetry").textContent.includes("Pitch"),
  );
  await key("c");
  await page.keyboard.down("w");
  await page.waitForFunction(() =>
    /[1-9]\d km\/h/.test(document.querySelector("#telemetry").textContent),
  );
  await shot("field");
  await page.waitForFunction(
    () =>
      /km\/h · [1-9]\d* m ·/.test(
        document.querySelector("#telemetry").textContent,
      ),
    null,
    { timeout: 240000 },
  );
  await page.keyboard.down("d");
  await page.waitForFunction(() =>
    /Roll [5-9]°|Roll [1-9]\d°/.test(
      document.querySelector("#telemetry").textContent,
    ),
  );
  await shot("bank");
  console.log(await loc("#telemetry").innerText());
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await key("Escape");
  await loc("#shelf").waitFor();
  const saved = await page.evaluate(() =>
    [
      "werkfeld.build.3.road",
      "werkfeld.build.5.air",
      "werkfeld.build.2.blank",
    ].map((k) => JSON.parse(localStorage.getItem(k))),
  );
  assert.ok(
    saved[0].blocks.find((b) => b.id === 6).board &&
      saved[1].blocks.find((b) => b.id === 6).board,
  );
  assert.equal(saved[2], null);
  assert.deepEqual(errors, []);
  console.log(
    "Both editable labs, passive wheels, angle at rest, pitch comparison, lift, field controls and save isolation OK",
  );
} finally {
  await browser.close();
  await server.close();
}

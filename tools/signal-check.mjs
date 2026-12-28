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
  const click = (s) => loc(s).click();
  const node = (type) => '.sgNode[data-kind="' + type + '"]';
  const pin = (type, p) => node(type) + ' [data-pin="' + p + '"]';
  await key("Tab");
  await click('[data-slot="1"]');
  await page.getByText("Steering hubs · 2", { exact: true }).click();
  await page.getByText("Process signal →", { exact: true }).click();
  assert.equal(await loc(".sgNode").count(), 2);
  await click(".sgInsert");
  await click('[data-insert="multiply"]');
  await click('[data-menu="Sensor"]');
  await click('[data-sensor="speed"]');
  await click(pin("sensor", "out"));
  await click('[data-menu="Math"]');
  await click('[data-add="curve"]');
  await click(pin("curve", "out"));
  await click(pin("multiply", 1));
  assert.equal(await loc(".sgBad").count(), 0);
  await page.getByText("Arrange", { exact: true }).click();
  await shot("manual");
  await click("#leave");
  await loc(".builder").waitFor({ state: "detached" });
  await key("Tab");
  await click("#signals");
  await shot("empty");
  await click('[data-preset="hold"]');
  assert.equal(await loc(".sgBad").count(), 0);
  assert.equal(await loc(".sgNode").count(), 9);
  await shot("hold");
  await key("Control+z");
  await click('[data-preset="speed"]');
  assert.equal(await loc(".sgNode").count(), 5);
  await shot("speed");
  await click(pin("multiply", 1));
  assert.equal(await loc(".sgBad").count(), 2);
  await click(pin("curve", "out"));
  await click(pin("multiply", 1));
  assert.equal(await loc(".sgBad").count(), 0);
  await loc(pin("control", "out")).dragTo(loc(pin("multiply", 1)));
  assert.equal(await loc(".sgBad").count(), 0);
  await key("Control+z");
  await click(node("curve"));
  const point = await loc('.sgCurve [data-index="1"]').boundingBox();
  await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    point.x + point.width / 2,
    point.y + point.height / 2 + 12,
    { steps: 5 },
  );
  await page.mouse.up();
  assert.ok(
    +(await page.getByLabel("Y 2", { exact: true }).inputValue()) < 0.6,
  );
  await key("Control+z");
  await page.getByLabel("Y 2", { exact: true }).fill("0.4");
  await key("Enter");
  if (!(await loc(".sgControls .pod").count())) await click("#runBoard");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () =>
      parseFloat(
        document.querySelector('[data-kind="sensor"] output').textContent,
      ) > 45,
  );
  await page.keyboard.down("d");
  await page.waitForFunction(
    () =>
      parseFloat(
        document.querySelector('.sgNode[data-kind="output"] output')
          .textContent,
      ) > 0.1,
  );
  await shot("live");
  console.log("Live", await loc(".sgNode output").allTextContents());
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await key("Escape");
  await click(node("output"));
  await click("#wireSignal");
  assert.equal(await loc(".port.linked").count(), 2);
  await shot("targets");
  await page.keyboard.down("d");
  await page.waitForFunction(() =>
    document.querySelector("#mechanics").textContent.includes("32°"),
  );
  await page.keyboard.up("d");
  await key("Escape");
  await click("#commitMap");
  await loc(".builder").waitFor({ state: "detached" });
  await key("Tab");
  await click("#signals");
  await click(node("curve"));
  assert.equal(
    await page.getByLabel("Y 2", { exact: true }).inputValue(),
    "0.4",
  );
  await click('[data-menu="Sensor"]');
  await click('[data-sensor="wheel"]');
  await loc(".sgMap button").first().click();
  await shot("picker");
  await click('[data-menu="Math"]');
  await click('[data-add="subtract"]');
  await click(pin("subtract", "out"));
  await click(pin("subtract", 0));
  assert.match(await loc(".sgStatus span").innerText(), /Circular/);
  await click("#leave");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage["werkfeld.build.2.road"]).blocks.find(
      (b) => b.board,
    ),
  );
  assert.equal(saved.logic.length, 5);
  assert.equal(saved.board.find((c) => c.type === "wheel").outputs.length, 0);
  url.searchParams.set("labor", "air");
  await page.goto(url.href);
  await loc("#shelf").waitFor();
  await key("Tab");
  await click("#signals");
  await click('[data-preset="damping"]');
  assert.equal(await loc(".sgNode").count(), 5);
  assert.equal(await loc(".sgBad").count(), 0);
  await shot("damping");
  await click(node("output"));
  await click("#wireSignal");
  assert.equal(await loc(".port.linked").count(), 2);
  assert.deepEqual(errors, []);
  console.log(
    "Signal graph, live data, 3D wiring, save, cycle protection, cancel OK",
  );
} finally {
  await browser.close();
  await server.close();
}

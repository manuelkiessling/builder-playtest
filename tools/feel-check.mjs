import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { rotorLab } from "../src/core/fixtures.js";
import { mkdir, readFile } from "node:fs/promises";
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
  await page.addInitScript(() =>
    localStorage.setItem("werkfeld.resolution", "270"),
  );
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  const url = new URL(
    process.env.BUILT ? "docs/" : "",
    server.resolvedUrls.local[0],
  );
  url.searchParams.set("skin", process.env.SKIN ?? "bay");
  if (process.env.SHOT) await mkdir(process.env.SHOT, { recursive: true });
  const shot = async (n) => {
    if (process.env.SHOT)
      await page.screenshot({ path: process.env.SHOT + "/" + n + ".png" });
  };
  const count = async (n) =>
    assert.equal(await page.locator(".port.linked").count(), n);
  const click = async (selector) => page.locator(selector).click();
  const press = (key) => page.keyboard.press(key);
  const text = (selector) => page.locator(selector).textContent();
  const expected = rotorLab()
    .filter((b) => b.uid && b.pos[0] > 0)
    .map((b) => b.uid)
    .sort();
  const links = () =>
    page
      .locator(".port.linked")
      .evaluateAll((els) => els.map((el) => el.dataset.uid).sort());
  await page.goto(url.href + "&labor=rotoren");
  await page.waitForSelector(".port");
  assert.equal(await page.locator(".port").count(), 17);
  assert.equal(await page.locator('[aria-label="Modul"]').count(), 0);
  const rawRects = await page
    .locator(".port")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
  for (const [i, p] of rawRects.entries())
    assert(
      !rawRects
        .slice(0, i)
        .some((q) => Math.abs(p.x - q.x) < 29 && Math.abs(p.y - q.y) < 29),
    );
  await page.evaluate(() => {
    window.actions = 0;
    document.addEventListener("click", () => window.actions++);
  });
  await page.getByText("Left · 8", { exact: true }).click();
  await click("#newLink");
  const actions = await page.evaluate(() => window.actions);
  assert.equal(actions, 2);
  assert.deepEqual(await links(), expected);
  console.log({ actions, correct: 8, unintended: 0 });
  await shot("group");
  await press("Control+z");
  await count(0);
  await press("Control+Shift+z");
  await count(8);
  await press("Control+z");
  const source = await page.locator(".jack").boundingBox(),
    target = await page.locator(".port").first().boundingBox();
  await page.mouse.move(
    source.x + source.width / 2,
    source.y + source.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    target.x + target.width / 2,
    target.y + target.height / 2,
    { steps: 5 },
  );
  await page.mouse.up();
  await count(1);
  await page.locator(".port").first().click({ button: "right" });
  await count(0);
  const left = await page.locator(".port").evaluateAll(
    (els, ids) =>
      els
        .filter((el) => ids.includes(el.dataset.uid))
        .map((el) => {
          const b = el.getBoundingClientRect();
          return [b.x + b.width / 2, b.y + b.height / 2];
        }),
    expected,
  );
  await page.keyboard.down("Shift");
  await page.mouse.move(
    Math.min(...left.map((p) => p[0])) - 23,
    Math.min(...left.map((p) => p[1])) - 21,
  );
  await page.mouse.down();
  await page.mouse.move(
    Math.max(...left.map((p) => p[0])) + 15,
    Math.max(...left.map((p) => p[1])) + 20,
    { steps: 4 },
  );
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await click("#newLink");
  assert.deepEqual(await links(), expected);
  console.log("Wire drag, right-click, undo, redo and marquee OK");
  await page.keyboard.down("r");
  await page.waitForFunction(
    () => document.querySelectorAll(".port.powered").length === 8,
  );
  await page.waitForFunction(() =>
    document.querySelector("#watts").textContent.startsWith("608.0"),
  );
  await page.keyboard.up("r");
  await shot("power");
  await click("#zero");
  await page.waitForFunction(() => !document.querySelector(".powered"));
  await press("Escape");
  await click("#commitMap");
  await page.waitForSelector("#world canvas");
  const stored = await page.evaluate(
    () =>
      JSON.parse(localStorage["werkfeld.build.2.rotors"]).find((b) => b.board)
        .board[0].outputs,
  );
  assert.deepEqual(stored.map((o) => o.to).sort(), expected);
  await page.reload();
  await page.waitForSelector(".port.linked");
  await count(8);
  await press("Escape");
  await page.waitForSelector("#world canvas");
  await page.goto(url.href);
  await click("#cockpit");
  await page.keyboard.down("d");
  await page.keyboard.down("w");
  await page.waitForFunction(() =>
    document.querySelector("#motion").textContent.includes("R "),
  );
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await shot("wheel");
  await press("Escape");
  await click('[data-pulse="d"]');
  const before = await text(".result");
  assert.match(before, /R \d+/);
  await page.getByText("Steering hubs · 2", { exact: true }).click();
  await click('[title="Invert signal"]');
  await click('[data-pulse="d"]');
  const after = await text(".result");
  assert.match(after, /L \d+.*Previous.*R \d+/);
  console.log(after);
  await shot("pulse");
  await page.getByLabel("Gain").fill("-50");
  await click('[data-pulse="d"]');
  const half = await text(".result");
  const degrees = (s) => Number(s.match(/L (\d+)/)?.[1]);
  assert.ok(degrees(half) > 0 && degrees(half) < degrees(after));
  assert.equal(await page.locator(".port.negative").count(), 2);
  console.log(half);
  await click("#leave");
  await page.waitForSelector("#world canvas");
  await click("#cockpit");
  await click('[data-slot="1"]');
  await click('[data-pulse="d"]');
  assert.equal(await text(".result"), before);
  await click("#launchBoard");
  await page.waitForSelector("#telemetry:not(:empty)");
  await press("e");
  await page.waitForFunction(() =>
    document.querySelector("#telemetry").textContent.includes("km/h"),
  );
  await click("#wire");
  await page.waitForSelector(".builder .stage canvas");
  await press("d");
  await page.waitForSelector(".builder.testing");
  await click("#leave");
  await page.waitForSelector("#world canvas");
  await click("#return");
  await page.waitForSelector("#cockpit");
  const saved = await page.evaluate(
    () => localStorage["werkfeld.build.2.rotors"],
  );
  await page.goto(url.href + "&labor=rotoren&studie=1");
  await page.waitForSelector(".port");
  await count(0);
  await click(".trial button");
  await page.getByText("Left · 8", { exact: true }).click();
  await click("#newLink");
  await page.keyboard.down("r");
  await page.waitForSelector(".trialResult[open]");
  await page.keyboard.up("r");
  await shot("survey");
  await page
    .locator(".trialResult fieldset")
    .first()
    .locator("button")
    .nth(2)
    .click();
  const download = page.waitForEvent("download");
  await click("#exportTrial");
  const trial = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  assert.equal(trial.actions, 3);
  assert.equal(trial.wiringActions, 2);
  assert.equal(trial.fun, 3);
  assert.equal(trial.wrong, 0);
  assert.equal(trial.success, true);
  await click("#endTrial");
  await click("#leave");
  await page.waitForSelector("#world canvas");
  assert.equal(
    await page.evaluate(() => localStorage["werkfeld.build.2.rotors"]),
    saved,
  );
  await page.reload();
  await click(".trial button");
  await page.getByText("Right · 8", { exact: true }).click();
  await click("#newLink");
  await press("Control+z");
  await click(".trial button");
  const aborted = page.waitForEvent("download");
  await click("#exportTrial");
  const failure = JSON.parse(
    await readFile(await (await aborted).path(), "utf8"),
  );
  assert.equal(failure.success, false);
  assert.equal(failure.wrong, 8);
  assert.equal(failure.undo, 1);
  assert.equal(failure.wiringActions, undefined);
  console.log("Trial success, wrong group, undo, abort and local JSON OK");
  assert.deepEqual(errors, []);
  console.log("Field, cancellation, save, reopen and keyboard focus OK");
} finally {
  await browser.close();
  await server.close();
}

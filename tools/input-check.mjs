import { chromium, webkit, devices } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { initialBuild } from "../src/core/index.js";
import { mkdir } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false },
  logLevel: "error",
});
await server.listen();
const url = new URL(
  process.env.BUILT ? "docs/" : "",
  server.resolvedUrls.local[0],
);
url.searchParams.set("skin", "bay");
const saved = initialBuild();
saved.stock = [32, 20, 20];
saved.blocks.push(
  ...[-2, 2].map((x) => ({ id: 2, pos: [x, 0, 0], dir: 0, uid: "wheel" + x })),
);
async function check(browser, touch) {
  const page = await browser.newPage(
    touch
      ? devices["iPhone 13 Pro Max"]
      : { viewport: { width: 1366, height: 768 } },
  );
  const errors = [];
  page.setDefaultTimeout(40000);
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err);
  });
  const get = (sel) => page.locator(sel);
  const shot = async (n) => {
    if (process.env.SHOT)
      await page.screenshot({ path: process.env.SHOT + "/" + n + ".png" });
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.werkfeld2));
  const press = (k) => page.keyboard.press(k);
  const click = (sel) => (touch ? get(sel).tap() : get(sel).click());
  const at = (...args) =>
    touch ? page.touchscreen.tap(...args) : page.mouse.click(...args);
  await page.addInitScript((s) => {
    localStorage.werkfeld2 = JSON.stringify(s);
    localStorage.setItem("werkfeld.resolution", "270");
  }, saved);
  await page.goto(url.href);
  await page.waitForSelector("nav img");
  await page.waitForFunction(
    () => document.querySelector(".site").style.left !== "",
  );
  const { width: w, height: h } = page.viewportSize();
  // Projection of the start pose in the orthographic skin, in CSS pixels.
  function cell(x, y, z, zoom = 1) {
    const hor = Math.hypot(13, 22),
      len = Math.hypot(hor, 16.85);
    const px = (w / Math.min(24, Math.max(14.5, (w / h) * 13.4))) * zoom;
    return [
      Math.round(w / 2 + (px * (22 * x - 13 * z)) / hor),
      Math.round(
        h / 2 -
          px *
            (((y + 0.39) * hor) / len -
              (16.85 * (x * 13 + z * 22)) / (hor * len)),
      ),
    ];
  }
  const right = cell(2, 0, 0),
    left = cell(-2, 0, 0);
  const moved = structuredClone(saved);
  const wheel = moved.blocks[5];
  wheel.pos = [1, 1, 0];
  wheel.dir = 1;
  if (touch) {
    await at(...right);
    await shot("touch-select");
    await click("#move");
    await click("#turn");
    await shot("touch-hold");
    await at(...cell(1, 1, 0, (14.5 * 0.7) / 5.5));
    assert.deepEqual(await state(), moved);
    await click("#undo");
    assert.deepEqual(await state(), saved);
    await click("#redo");
    assert.deepEqual(await state(), moved);
    await click("#cockpit");
    await get(".port").first().waitFor();
    assert.ok((await get(".stage").boundingBox()).height > 200);
    await shot("touch-board");
    await click("#multi");
    await get(".port").first().tap();
    await get(".port").last().tap();
    assert.equal(await get(".port.picked").count(), 2);
    await click("#leave");
    console.log("Touch move, rotation, history and multi-selection OK");
  } else {
    const drag = async (target) => {
      await page.mouse.move(...right);
      await page.mouse.down();
      await page.mouse.move(...target, { steps: 5 });
    };
    await drag(cell(1, 1, 0));
    await press("r");
    assert.deepEqual(await state(), saved);
    await shot("hold");
    await page.mouse.up();
    assert.deepEqual(await state(), moved);
    await press("Control+z");
    assert.deepEqual(await state(), saved);
    await press("Control+Shift+z");
    assert.deepEqual(await state(), moved);
    await press("Meta+z");
    assert.deepEqual(await state(), saved);
    console.log("Move + rotate is a single undoable edit");
    await drag([450, 240]);
    await page.mouse.up();
    assert.deepEqual(await state(), saved);
    await drag(cell(1, 1, 0));
    await page.mouse.wheel(0, 100);
    await get("#turn").filter({ hasText: "+X" }).waitFor();
    await press("Escape");
    await page.mouse.up();
    assert.deepEqual(await state(), saved);
    await page.mouse.move(...right);
    await press("Shift+r");
    assert.equal((await state()).blocks[5].dir, 3);
    await press("r");
    assert.deepEqual(await state(), saved);
    await press("q");
    await page.keyboard.down("Shift");
    await at(...cell(3, 0, 0));
    await page.keyboard.up("Shift");
    await at(...cell(-3, 0, 0));
    const clone = await state();
    assert.equal(clone.blocks.length, 8);
    assert.deepEqual(clone.stock, [30, 18, 16]);
    assert.ok(clone.blocks.slice(-2).every((b) => b.id === 2 && !b.uid));
    await press("Control+z");
    await press("Control+z");
    assert.deepEqual(await state(), saved);
    await page.mouse.move(...right);
    await press("g");
    await press("r");
    await at(...cell(1, 1, 0));
    assert.deepEqual(await state(), moved);
    await press("z");
    await page.mouse.move(...left);
    await press("Delete");
    assert.equal((await state()).blocks.length, 5);
    await press("Control+z");
    console.log("Cancel, wheel, reverse, repeat, pick, G and Delete OK");
    await page.mouse.move(...right);
    await press("f");
    await page.mouse.move(w / 2, h / 2);
    assert.match(await get("#partCue").textContent(), /Wheel/);
    await press("c");
    await page.mouse.move(400, 270);
    await page.keyboard.down("Alt");
    await drag(cell(1, 1, 0));
    await page.mouse.up();
    await page.keyboard.up("Alt");
    assert.deepEqual(await state(), saved);
    await press("c");
    await press("Tab");
    await get(".port").first().waitFor();
    await get("#titleInput").fill("Test");
    await press("Control+a");
    await page.keyboard.type("RZ");
    await press("Enter");
    assert.equal(await get("#titleInput").inputValue(), "RZ");
    await press("Control+a");
    await press("Delete");
    assert.equal(await get(".port.linked").count(), 0);
    await press("Enter");
    assert.equal(await get(".port.linked").count(), 4);
    await press("Control+i");
    assert.equal(await get(".port.negative").count(), 4);
    await press("-");
    assert.equal(await get(".route input").inputValue(), "-95");
    await press("+");
    assert.equal(await get(".route input").inputValue(), "-100");
    await press("Shift+Enter");
    await get(".builder.testing").waitFor();
    await press("Escape");
    await click("#leave");
    await get("#world canvas").waitFor();
    await press("Space");
    await get("#readout:not(:empty)").waitFor();
    await press("Escape");
    await get("dialog[open]").waitFor();
    await press("Escape");
    await get("dialog[open]").waitFor({ state: "hidden" });
    await press("Enter");
    await page.getByText("Try a loaner", { exact: true }).click();
    await get("#telemetry:not(:empty)").waitFor();
    await press("Tab");
    await get(".builder[open]").waitFor();
    await press("Escape");
    await get("#world canvas").waitFor();
    await press("Escape");
    await get("#cockpit").waitFor();
    console.log("Scoped workshop, cockpit, quick test, field and text keys OK");
  }
  assert.deepEqual(errors, []);
  await page.close();
}
try {
  if (process.env.SHOT) await mkdir(process.env.SHOT, { recursive: true });
  for (const touch of [false, true]) {
    if ((touch && process.env.DESKTOP) || (!touch && process.env.TOUCH))
      continue;
    const wk = touch && process.env.WEBKIT;
    const browser = await (wk ? webkit : chromium).launch(
      wk
        ? {}
        : {
            executablePath: process.env.CHROMIUM,
            args: ["--enable-unsafe-swiftshader"],
          },
    );
    try {
      await check(browser, touch);
    } finally {
      await browser.close();
    }
  }
} finally {
  await server.close();
}

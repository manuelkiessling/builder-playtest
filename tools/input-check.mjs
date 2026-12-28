import { chromium, webkit, devices } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { precisionBlank, createWorkshop } from "../src/core/index.js";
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
const seed = createWorkshop({
  blocks: precisionBlank(),
  stock: [36, 22, 24],
  goal: 3,
  won: [],
});
for (const face of [3, 1]) {
  const parent = seed.snapshot().blocks.length + 1;
  assert.equal(
    seed.place({ id: 8, params: { width: 0.52 }, pos: { parent: 1, face } }),
    null,
  );
  assert.equal(seed.place({ id: 2, pos: { parent, face } }), null);
}
const saved = JSON.parse(JSON.stringify(seed.snapshot()));
saved.blocks[4].uid = "wheel-right";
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
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage["werkfeld.build.2.blank"]));
  const press = (k) => page.keyboard.press(k);
  const click = (sel) => (touch ? get(sel).tap() : get(sel).click());
  const at = (...args) =>
    touch ? page.touchscreen.tap(...args) : page.mouse.click(...args);
  await page.addInitScript((s) => {
    localStorage["werkfeld.build.2.blank"] = JSON.stringify(s);
    localStorage.setItem("werkfeld.resolution", "270");
  }, saved);
  await page.goto(url.href);
  await page.waitForSelector("nav img");
  await page.waitForFunction(
    () => document.querySelector(".site").style.left !== "",
  );
  const { width: w, height: h } = page.viewportSize();
  // Projection of the start pose in the orthographic skin, in CSS pixels.
  function cell(x, z) {
    const hor = Math.hypot(17, 21),
      len = Math.hypot(hor, 9);
    const px = (w / Math.min(24, Math.max(14.5, (w / h) * 13.4))) * 4;
    return [
      Math.round(w / 2 + (px * (21 * x - 17 * z)) / hor),
      Math.round(
        h / 2 -
          px * ((0.04 * hor) / len - (9 * (17 * x + 21 * z)) / (hor * len)),
      ),
    ];
  }
  const right = cell(0.815, 0),
    left = cell(-0.815, 0);
  const moved = structuredClone(saved);
  const wheel = moved.blocks[4];
  wheel.pos = [0, -0.18, 1.155];
  wheel.dir = 1;
  wheel.m.parent = 1;
  wheel.m.face = 0;
  if (touch) {
    await click("#cutaway");
    await click('[data-pick="5"]');
    await shot("touch-select");
    await click("#move");
    await click("#turn");
    await shot("touch-hold");
    await click('[data-pick="1"]');
    await click('[data-face="0"]');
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
    await drag(cell(0, 1.155));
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
    await drag(cell(0, 1.155));
    await page.mouse.wheel(0, 100);
    await get("#turn").filter({ hasText: "+X" }).waitFor();
    await press("Escape");
    await page.mouse.up();
    assert.deepEqual(await state(), saved);
    await page.mouse.move(...right);
    await press("Shift+r");
    assert.equal((await state()).blocks[4].dir, 3);
    await press("r");
    assert.deepEqual(await state(), saved);
    await press("Escape");
    await press("q");
    await press("r");
    await page.keyboard.down("Shift");
    await at(...cell(0, 1.155));
    await page.keyboard.up("Shift");
    await at(...cell(0, -1.155));
    const clone = await state();
    assert.equal(clone.blocks.length, 7);
    assert.deepEqual(clone.stock, [30, 18, 16]);
    assert.ok(clone.blocks.slice(-2).every((b) => b.id === 2 && !b.uid));
    await press("Control+z");
    await press("Control+z");
    assert.deepEqual(await state(), saved);
    await page.mouse.move(...right);
    await press("g");
    await press("r");
    await at(...cell(0, 1.155));
    assert.deepEqual(await state(), moved);
    await press("z");
    await page.mouse.move(...left);
    await press("Delete");
    assert.equal((await state()).blocks.length, 4);
    await press("Control+z");
    console.log("Cancel, wheel, reverse, repeat, pick, G and Delete OK");
    await page.mouse.move(...right);
    await press("f");
    await page.waitForTimeout(380);
    assert.equal(await get("#precision").getAttribute("data-level"), "Branch");
    assert.match(await get("#precision").innerText(), /Wheel/i);
    await press("c");
    await page.mouse.move(400, 270);
    await page.keyboard.down("Alt");
    await drag(cell(0, 1.155));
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
    assert.equal(await get("#test,#readout,dialog[open]").count(), 0);
    await get("nav").waitFor();
    await press("Enter");
    await page.getByText("Try a loaner", { exact: true }).click();
    await get("#telemetry:not(:empty)").waitFor();
    await press("Tab");
    await get(".builder[open]").waitFor();
    await press("Escape");
    await get("#world canvas").waitFor();
    await press("Escape");
    await get("#cockpit").waitFor();
    console.log("Scoped workshop, cockpit, field and text keys OK");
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

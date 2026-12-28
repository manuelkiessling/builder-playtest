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
  page.setDefaultTimeout(process.env.SKIN === "yard" ? 155000 : 55000);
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

  const road = () =>
    page.evaluate(() => {
      const key = Object.keys(localStorage).find(
        (k) => k.startsWith("werkfeld.build.") && k.endsWith(".road"),
      );
      const { previous, ...active } = JSON.parse(localStorage.getItem(key));
      return { active, previous };
    });
  const original = (await road()).active;
  await shot("road");
  await key("x");
  await page.waitForTimeout(600);
  await shot("open");
  await loc("[data-pick='11']").click();
  await loc("#adjust").click();
  await loc("#tune-grip").press("ArrowLeft");
  assert.equal(await loc("#tune-grip").inputValue(), "1.17");
  await shot("tire");
  const modified = (await road()).active;
  assert.notDeepEqual(modified, original);
  const restore = page.getByRole("button", {
    name: "Restore official blueprint",
    exact: true,
  });
  const previous = page.getByRole("button", {
    name: "Restore previous version",
    exact: true,
  });
  await page.reload();
  await loc("#loading").waitFor({ state: "detached" });
  await loc("#blueprint").click();
  await key("Escape");
  assert.deepEqual((await road()).active, modified);
  await loc("#blueprint").click();
  await shot("official");
  await restore.click();
  assert.deepEqual(await road(), { active: original, previous: modified });
  await page.setViewportSize({ width: 428, height: 926 });
  await page.reload();
  await loc("#loading").waitFor({ state: "detached" });
  await shot("blueprint-mobile");
  await loc("#blueprint").click();
  assert.equal(await restore.count(), 0);
  await previous.click();
  assert.deepEqual(await road(), { active: modified, previous: original });
  await page.setViewportSize({ width: 1366, height: 768 });
  await loc("#reset").click();
  await restore.click();
  assert.deepEqual(await road(), { active: original, previous: modified });
  await page.reload();
  await loc("#loading").waitFor({ state: "detached" });
  await loc("#shelf").waitFor();
  await key("x");
  await loc("[data-pick='8']").click();
  await loc("#tune-spring").waitFor();
  await loc("#tune-spring").press("ArrowRight");
  assert.equal(await loc("#tune-spring").inputValue(), "31000");
  await loc("#precision .precisionBar button").last().click();
  await page.waitForTimeout(600);
  await shot("close");
  assert.equal(await loc("#precision").getAttribute("data-level"), "Branch");
  await key("f");
  await loc('#precision[data-level="Part"]').waitFor();
  await loc("#tune-damping").waitFor();
  await page.waitForTimeout(380);
  await shot("detail");
  await key("Escape");
  await loc('#precision[data-level="Branch"]').waitFor();
  await key("Escape");
  await loc('#precision[data-level="Build"]').waitFor();
  await key("Control+z");
  await key("c");
  await key("Tab");
  await loc("#launchBoard").waitFor();
  await page.waitForTimeout(600);
  await shot("bench");
  await loc("#launchBoard").click();
  await loc("#telemetry:not(:empty)").waitFor();
  await key("e");
  await page.waitForFunction(() =>
    document.querySelector("#telemetry").textContent.includes("km/h"),
  );
  await shot("wheel");
  await key("c");
  await page.waitForTimeout(1000);
  await shot("ride");
  url.searchParams.set("labor", "air");
  await page.goto(url.href);
  await loc("#loading").waitFor({ state: "detached" });
  await loc("#precision").waitFor();
  await page.waitForTimeout(600);
  await shot("air");
  if (process.env.SKIN !== "yard") {
    await loc('a[href*="labor=blank"]').click();
    await loc("#precision").waitFor();
    await loc("[data-kit=steering]").hover();
    await page.waitForTimeout(500);
    await shot("kits");
    await loc("[data-pick='1']").click();
    await key("t");
    await key("2");
    await loc("[data-face='1']").click();
    await key("t");
    await key("t");
    await key("3");
    await loc("[data-face='1']").click();
    await key("Escape");
    await loc("[data-pick='2']").click();
    await key("t");
    await key("t");
    await key("3");
    const left = loc("[data-face='1']");
    assert.match(await left.innerText(), /insert/i);
    await left.click();
    await key("Escape");
    await loc("[data-pick='2']").click();
    await page.getByText("Mirror branch", { exact: true }).click();
    await key("Escape");
    await key("x");
    assert.equal(await loc("[data-pick]").count(), 7);
    await page.reload();
    await loc("#cutaway").click();
    await loc("[data-pick='7']").waitFor();
    await loc("#reset").click();
    await loc("dialog[open]")
      .getByRole("button", { name: "Start over", exact: true })
      .click();
    for (const k of ["steering", "drive", "station"])
      await loc("[data-kit=" + k + "]").click();
    assert.match(await loc("#plan").innerText(), /2 driven · 2 steered/);
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage["werkfeld.build.2.blank"]).blocks.length,
      ),
      24,
    );
    await page.waitForTimeout(400);
    await shot("assembled");

    await loc("[data-pick='2']").click();
    await loc('#precision[data-level="Branch"]').waitFor();
    assert.equal(await loc("[data-kit]").count(), 0);
    await key("Escape");
    await loc("#cutaway").click();
    await loc("[data-pick='7']").click();
    for (let n = 0; n < 3 && !(await loc('[data-part="8"]').isVisible()); n++)
      await key("t");
    await key("2");
    await loc("[data-face='1']").click();
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage["werkfeld.build.2.blank"]).blocks.length,
      ),
      25,
    );
    await key("Control+z");
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage["werkfeld.build.2.blank"]).blocks.length,
      ),
      24,
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}

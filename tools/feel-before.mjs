import assert from "node:assert/strict";
import { chromium } from "playwright";
import { rotorLab } from "../src/core/fixtures.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  await page.addInitScript(
    (blocks) =>
      localStorage.setItem(
        "werkfeld2",
        JSON.stringify({ blocks, stock: [0, 0, 0], goal: 3, won: [] }),
      ),
    rotorLab(),
  );
  await page.goto(process.argv[2]);
  await page.click("#cockpit");
  const left = rotorLab().filter((b) => b.id === 5 && b.pos[0] > 0);
  let changes = 0,
    opened = 0;
  for (let i = 0; i < left.length; i++) {
    await page.click("#newLink");
    const menu = page.locator('[aria-label="Modul"]').last();
    if ((await menu.inputValue()) !== left[i].uid) {
      await menu.selectOption(left[i].uid);
      changes++;
    }
    if (i === 7) opened = await page.locator('[aria-label="Modul"]').count();
  }
  assert.deepEqual(
    await page
      .locator('[aria-label="Modul"]')
      .evaluateAll((els) => els.map((e) => e.value)),
    left.map((b) => b.uid),
  );
  console.log({
    opens: left.length,
    changes,
    opened,
    duplicates: await page
      .locator('[aria-label="Modul"]')
      .evaluateAll((els) => els.length - new Set(els.map((e) => e.value)).size),
  });
  await page.screenshot({ path: "/tmp/oldLab.png" });
} finally {
  await browser.close();
}

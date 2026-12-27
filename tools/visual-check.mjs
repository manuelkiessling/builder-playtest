import { gallery } from "./gallery.mjs";
// Run with npm run visual -- <output-directory> [case ...]. Test-only Vite
// client. It never writes to the playtest's browser storage or deployed build.
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "vite";
import { measure } from "./visual-metrics.mjs";

const [folder = "visual-results", ...selected] = process.argv.slice(2);
await mkdir(folder, { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false },
  logLevel: "error",
});
await server.listen();
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ??
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const width = Number(process.env.WIDTH ?? 1280),
    height = Math.round((width * 9) / 16);
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(String(e));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      (m.type() === "warning" && m.text().includes("Shipyard"))
    )
      errors.push(m.text().slice(0, 800));
  });
  await page.goto(server.resolvedUrls.local[0] + "tools/visual.html");
  await page.waitForFunction(() => window.review !== undefined, null, {
    timeout: 120000,
  });
  const cases = await page.evaluate(() => window.review.cases);
  const variants = await page.evaluate(() => window.review.variants);
  const results = {};
  for (const name of selected.length ? selected : cases) {
    if (!cases.includes(name) && !variants.includes(name))
      throw new Error("Unknown view " + name);
    const url = await page.evaluate(
      (name) => window.review.capture(name),
      name,
    );
    const buffer = Buffer.from(url.split(",")[1], "base64");
    await writeFile(join(folder, name + ".png"), buffer);
    results[name] = measure(PNG.sync.read(buffer));
    console.log(name, results[name]);
    if (
      results[name].range < 12 ||
      results[name].blackPercent > 10 ||
      results[name].whitePercent > 10
    )
      errors.push(
        name + " has low contrast or strong clipping. Check rendering.",
      );
  }
  await writeFile(
    join(folder, "report.json"),
    JSON.stringify({ width, height, results, errors }, null, 2),
  );
  await gallery(folder, { width, height, results }, process.env.BASELINE);
  if (errors.length) throw new Error(errors.join("\n"));
} finally {
  await browser.close();
  await server.close();
}

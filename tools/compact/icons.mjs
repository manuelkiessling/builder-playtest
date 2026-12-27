// Bake each preview with the same camera and material setup as the live
// workshop. Phones then avoid a second set of shaders and canvas readbacks.
import { chromium } from "playwright";
import { createServer } from "vite";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
const server = await createServer({
  root,
  server: { host: "127.0.0.1", port: 0, hmr: false },
  logLevel: "error",
});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err));
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      (m.type() === "warning" && m.text().includes("Werft"))
    )
      errors.push(m.text());
  });
  const url = server.resolvedUrls.local[0] + "icons.html";
  await page.route(url, (r) =>
    r.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  await page.goto(url);
  const images = await page.evaluate(async () => {
    const { skinsFor, workshopView } = await import("/src/three/index.js");
    const yard = { ...skinsFor(true).yard, thumbnail: undefined };
    await yard.prepare();
    return workshopView(document.body, yard, { compact: true }).reskin(yard);
  });
  if (errors.length) throw Error(errors.join("\n"));
  for (const [id, url] of images.entries()) {
    const png = Buffer.from(url.split(",")[1], "base64");
    await writeFile(root + "public/yard/compact/thumb-" + id + ".png", png);
  }
} finally {
  await browser.close();
  await server.close();
}

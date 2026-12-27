// Point this at the unpacked Poly Haven
// glTF downloads, one directory per asset, including the original textures.
import { chromium } from "playwright";
import { createServer } from "vite";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const dir = resolve(process.argv[2]);
const server = await createServer({
  server: {
    host: "127.0.0.1",
    port: 0,
    hmr: false,
    fs: { allow: [process.cwd(), dir] },
  },
  logLevel: "error",
});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [name, res] of [
    ["fir_sapling_medium", 512],
    ["tree_small_02", 320],
    ["grass_medium_01", 128],
    ["weed_plant_02", 128],
  ]) {
    if (process.argv[3] && name !== process.argv[3]) continue;
    const page = await browser.newPage();
    page.on("console", (m) => {
      if (m.type() !== "warning") console.log(m.text().slice(0, 200));
    });
    await page.route("**/visual.html", (r) =>
      r.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await page.goto(server.resolvedUrls.local[0] + "tools/visual.html");
    await page.waitForLoadState("domcontentloaded");
    const result = await page.evaluate(
      async ({ src, name, res }) => {
        const T = await import("/node_modules/three/build/three.module.js");
        const { GLTFLoader } =
          await import("/node_modules/three/examples/jsm/loaders/GLTFLoader.js");
        const { scene } = await new GLTFLoader().loadAsync(src);
        const mesh =
          name === "grass_medium_01"
            ? scene.getObjectByName("grass_medium_01_large_a_LOD0")
            : scene.children[0];
        const stage = new T.Scene();
        stage.add(mesh);
        const box = new T.Box3().setFromObject(mesh),
          size = box.getSize(new T.Vector3()),
          center = box.getCenter(new T.Vector3());
        console.log(name, JSON.stringify(size));
        const w = Math.max(size.x, size.z) * 1.02,
          h = size.y * 1.02;
        mesh.position.sub(center);
        if (name === "fir_sapling_medium") {
          // Interleave a narrower, rotated set of boughs below the leader.
          const extra = mesh.clone();
          extra.rotation.y = 2.36;
          extra.scale.setScalar(0.92);
          extra.position.y -= h * 0.027;
          stage.add(extra);
        }
        stage.traverse((o) => {
          if (!o.isMesh) return;
          o.material = new T.MeshBasicMaterial({
            map: o.material.map,
            color: o.material.color,
            side: T.DoubleSide,
            alphaTest: 0.35,
          });
        });
        const renderer = new T.WebGLRenderer({
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
          premultipliedAlpha: false,
        });
        renderer.setSize(res * 4, res * 4);
        renderer.setClearColor(0, 0);
        renderer.autoClear = false;
        renderer.clear();
        for (let i = 0; i < 16; i++) {
          const top = i >= 12,
            n = top ? 4 : 6,
            k = top ? i - 12 : i % 6,
            d = top ? h : w;
          const camera = new T.OrthographicCamera(
            -w / 2,
            w / 2,
            (top ? w : h) / 2,
            -(top ? w : h) / 2,
            d * (0.5 + k / n),
            d * (0.5 + (k + 1) / n),
          );
          if (top) camera.rotation.x = -Math.PI / 2;
          else if (i >= 6) camera.rotation.y = Math.PI / 2;
          camera.position.set(0, 0, d).applyQuaternion(camera.quaternion);
          renderer.setViewport(
            (i % 4) * res,
            Math.floor(i / 4) * res,
            res,
            res,
          );
          renderer.render(stage, camera);
        }
        return {
          aspect: w / h,
          data: renderer.domElement.toDataURL("image/webp", 0.92),
        };
      },
      { name, res, src: "/@fs/" + dir + "/" + name + "/" + name + ".gltf" },
    );
    console.log(name, result.aspect);
    await writeFile(
      "public/yard/" + name + ".webp",
      Buffer.from(result.data.split(",")[1], "base64"),
    );
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}

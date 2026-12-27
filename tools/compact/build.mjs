// Offline only. Keep the vertex data, indices, materials and scene graph.
// Only the dimensions of texture images change.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import sharp from "sharp";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { FloatType } from "three";
import {
  readFile,
  mkdir,
  writeFile,
  readdir,
  copyFile,
} from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../public/yard/", import.meta.url));
const dest = root + "compact/";
await mkdir(dest, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const resize = (source, size) =>
  sharp(source).resize(size, size, { fit: "inside", withoutEnlargement: true });
for (const file of await readdir(root)) {
  if (file.endsWith(".glb")) {
    const doc = await io.read(root + file);
    for (const texture of doc.getRoot().listTextures()) {
      const data = await resize(texture.getImage(), 384)
        .webp({ quality: 93 })
        .toBuffer();
      texture.setImage(data);
    }
    await io.write(dest + file, doc);
  } else if (file.endsWith(".jpg")) {
    await resize(root + file, 512)
      .jpeg({ quality: 93, chromaSubsampling: "4:4:4" })
      .toFile(dest + file);
  } else if (file.endsWith(".webp")) {
    const size = file.startsWith("fir_") ? 1024 : 640;
    if ((await sharp(root + file).metadata()).width <= size)
      await copyFile(root + file, dest + file);
    else
      await resize(root + file, size)
        .webp({ quality: 94 })
        .toFile(dest + file);
  } else if (file.endsWith(".hdr")) await panorama(file);
}
async function panorama(name) {
  // Box filter in linear light to preserve solar energy. Three's HDRLoader also
  // accepts flat Radiance RGBE, avoiding a second decoder for the small sky.
  const file = await readFile(root + name);
  const { data, width, height } = new HDRLoader()
    .setDataType(FloatType)
    .parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  const w = 512,
    h = 256,
    k = width / w;
  if (!Number.isInteger(k) || height !== h * k)
    throw Error("Expected 2:1 panorama");
  const rgbe = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sum = [0, 0, 0];
      for (let j = 0; j < k; j++)
        for (let i = 0; i < k; i++) {
          const start = ((y * k + j) * width + x * k + i) * 4;
          for (let c = 0; c < 3; c++) sum[c] += data[start + c] / (k * k);
        }
      const power = Math.ceil(Math.log2(Math.max(...sum, 1e-8)));
      const offset = (y * w + x) * 4;
      for (let c = 0; c < 3; c++)
        rgbe[offset + c] = Math.round((255 * sum[c]) / 2 ** power);
      rgbe[offset + 3] = power + 128;
    }
  const header = Buffer.from(
    `#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`,
  );
  await writeFile(dest + name, Buffer.concat([header, rgbe]));
}

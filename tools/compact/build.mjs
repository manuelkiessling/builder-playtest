// Offline only. Run npm ci in the root and in tools/compact before rebuilding.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, simplify } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { FloatType } from "three";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  compactMaterials,
  compactModels,
} from "../../src/three/yard/compact.js";

const root = fileURLToPath(new URL("../../public/yard/", import.meta.url));
const dest = root + "compact/";
await mkdir(dest, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const resize = (source, size) =>
  sharp(source).resize(size, size, { fit: "inside", withoutEnlargement: true });
await MeshoptSimplifier.ready;
for (const [name, [width, ratio]] of Object.entries(compactModels)) {
  const doc = await io.read(root + name + ".glb");
  if (ratio < 1)
    await doc.transform(
      simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.025 }),
      prune(),
    );
  for (const texture of doc.getRoot().listTextures()) {
    const data = await resize(texture.getImage(), width)
      .webp({ quality: 86 })
      .toBuffer();
    texture.setImage(data);
  }
  await io.write(dest + name + ".glb", doc);
}
async function jpg(file, width) {
  await resize(root + file, width)
    .jpeg({ quality: 88, chromaSubsampling: "4:4:4" })
    .toFile(dest + file);
}
for (const [name, size] of Object.entries(compactMaterials))
  for (const suffix of ["diff", "nor_gl", "arm"])
    await jpg(name + "_" + suffix + ".jpg", size);
await jpg("aerial_grass_rock_diff.jpg", 512);

// Box filter in linear light to preserve solar energy. Three's HDRLoader also
// accepts flat Radiance RGBE, avoiding a second decoder for the small sky.
const file = await readFile(root + "sky.hdr");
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
await writeFile(dest + "sky.hdr", Buffer.concat([header, rgbe]));

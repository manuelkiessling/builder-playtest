import * as T from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { catalog, loadProps } from "./props.js";
import { compactModels } from "./compact.js";

// One quality profile for the lifetime of a page. Rotating a phone or changing
// skins must never load a second copy of the texture set.
let ready;
export const surfaces = {};
async function panorama(url) {
  const image = await new HDRLoader().loadAsync(url);
  image.mapping = T.EquirectangularReflectionMapping;
  return image;
}

async function load(progress, compact) {
  const base = compact ? "yard/compact/" : "yard/";
  const url = (file) => new URL(base + file, document.baseURI).href;
  const anisotropy = compact ? 2 : 8;
  const texture = async (file, isColor) => {
    const t = await new T.TextureLoader().loadAsync(url(file));
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = anisotropy;
    if (isColor) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  async function surface(name) {
    const [map, normalMap, arm] = await Promise.all(
      ["diff", "nor_gl", "arm"].map((k) =>
        texture(name + "_" + k + ".jpg", k === "diff"),
      ),
    );
    return { map, normalMap, aoMap: arm, roughnessMap: arm, metalnessMap: arm };
  }
  const jobs = {
    sky: () => panorama(url("sky.hdr")),
    meadow: () => texture("aerial_grass_rock_diff.jpg", true),
    concrete: () => surface("concrete_floor_02"),
    steel: () => surface("rusty_metal_04"),
    road: () => surface("asphalt_02"),
    leather: () => surface("brown_leather"),
    paint: () => surface("rusty_painted_metal"),
    roof: () => surface("worn_corrugated_iron"),
  };
  if (!compact)
    jobs.environment = () => panorama(url("industrial_sunset_02.hdr"));
  const tasks = [
    ...Object.entries(jobs).map(([name, job]) => async () => {
      surfaces[name] = await job();
    }),
    ...loadProps(
      url,
      compact ? Object.keys(compactModels) : catalog,
      anisotropy,
    ),
  ];
  // Limit peak decoder memory, including the embedded WebP images in GLBs.
  let count = 0;
  async function run(task) {
    try {
      await task();
    } catch (error) {
      console.warn("Werft", error);
    }
    progress?.(++count / tasks.length);
  }
  if (compact) {
    for (const task of tasks) await run(task);
    surfaces.environment = surfaces.sky;
  } else await Promise.all(tasks.map(run));
}
export function prepare(progress, compact = false) {
  return (ready ??= load(progress, compact));
}

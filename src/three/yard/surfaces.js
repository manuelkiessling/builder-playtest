import * as T from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { loadProps } from "./props.js";

// These are resolved relative to index.html, also on project Pages subpaths.
const url = (file) => new URL("yard/" + file, document.baseURI).href;
let ready;
export const surfaces = {};
async function texture(file, isColor) {
  const t = await new T.TextureLoader().loadAsync(url(file));
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  if (isColor) t.colorSpace = T.SRGBColorSpace;
  return t;
}
async function surface(name) {
  const [map, normalMap, arm] = await Promise.all(
    ["diff", "nor_gl", "arm"].map((k) =>
      texture(name + "_" + k + ".jpg", k === "diff"),
    ),
  );
  return { map, normalMap, aoMap: arm, roughnessMap: arm, metalnessMap: arm };
}
async function panorama(file) {
  const image = await new HDRLoader().loadAsync(url(file));
  image.mapping = T.EquirectangularReflectionMapping;
  return image;
}
async function load(progress) {
  const jobs = {
    environment: panorama("industrial_sunset_02.hdr"),
    sky: panorama("sky.hdr"),
    meadow: texture("aerial_grass_rock_diff.jpg", true),
    concrete: surface("concrete_floor_02"),
    steel: surface("rusty_metal_04"),
    road: surface("asphalt_02"),
    leather: surface("brown_leather"),
    paint: surface("rusty_painted_metal"),
    roof: surface("worn_corrugated_iron"),
  };
  const tasks = [
    ...Object.entries(jobs).map(async ([name, promise]) => {
      surfaces[name] = await promise;
    }),
    ...loadProps(url),
  ];
  let count = 0;
  await Promise.all(
    tasks.map(async (task) => {
      try {
        await task;
      } catch (error) {
        console.warn("Werft", error);
      }
      progress?.(++count / tasks.length);
    }),
  );
}
export function prepare(progress) {
  return (ready ??= load(progress));
}

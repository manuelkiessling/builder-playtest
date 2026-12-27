import * as T from "three";
import { prepare as prepareAssets } from "./surfaces.js";
export { setup, sunOffset } from "./daylight.js";
export { landscape, coast } from "./world.js";
export { character, hardware } from "./crew.js";
export {
  mountHeight,
  lens,
  module3,
  contact,
  attach,
  snap,
  animate,
} from "./modules.js";
export const exhaust = 0xff9949;
let draw;
export async function prepare(progress, textures) {
  await Promise.all([
    prepareAssets(progress, textures),
    import("./pipeline.js").then((m) => (draw = m.render)),
  ]);
}
export function render(renderer, scene, camera) {
  if (draw) draw(renderer, scene, camera);
  else renderer.render(scene, camera);
}

export const toneMapping = T.AgXToneMapping,
  exposure = 1.18;

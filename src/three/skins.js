import { prepare as prepareAssets } from "./yard/surfaces.js";
import { setup, landscape, module3 } from "./art.js";
import { coast, character } from "./coast.js";
import { hardware } from "./hardware.js";
import * as yard from "./yard/index.js";

const bay = { setup, landscape, module3, coast, character, hardware };
export const skins = { bay, yard };

// Same 3D module and animation contract, without the desktop postprocessing
// import, mirror camera, high-resolution shadow maps or full-size assets.
const compactYard = {
  ...yard,
  thumbnail: (id) =>
    new URL("yard/compact/thumb-" + id + ".png", document.baseURI).href,
  prepare: (progress) => prepareAssets(progress, true),
  setup: (scene) => yard.setup(scene, true),
  landscape: (scene) => yard.landscape(scene, true),
  coast: (map, renderer) => yard.coast(map, renderer, true),
  render: (renderer, scene, camera) => renderer.render(scene, camera),
};
export function skinsFor(compact) {
  return compact ? { bay, yard: compactYard } : skins;
}

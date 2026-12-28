import * as T from "three";
import {
  roadLab,
  createField,
  outputs,
  initialBuild,
} from "../src/core/index.js";
import { skins, machineView, fieldView } from "../src/three/index.js";
import { coastMap } from "../src/world/coast.js";
import { names, keyLabel } from "../src/web/labels.js";
const skin = skins.yard;
const renderer = new T.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
renderer.toneMapping = skin.toneMapping;
renderer.toneMappingExposure = skin.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
await skin.prepare();
await document.fonts.ready;
const yard = new T.Scene();
skin.setup(yard);
skin.landscape(yard);
const blocks = roadLab();
import { aim } from "../src/three/yard/daylight.js";
const sun = yard.getObjectByName("late-sun"),
  original = sun.position.clone();
const rigs = {
  side: [-21, 11, -14],
  edge: [-19, 9, -12],
  front: [22, 8, 7],
  grazing: [-27, 7, -10],
};

const cameras = {
  wheel: [[3.48, 0.88, 1.22], [1.94, 0.48, 0], 39],
  machine: [[4.55, 2.1, 5.9], [0, 0.8, 0], 37],
  detail: [[1.68, 1.39, 1.52], [0.08, 0.46, 0.05], 40],
  overview: [[9, 8, 15], [0, 0.42, 0], 36],
};
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
const photos = {
  factory_yard: [0.4, -0.14],
  rural_asphalt_road: [1.57, -0.08],
};
// Same stand of trees through a continuous walk from the road to the trunk.
const approaches = { woodland: 30, verge: 15, needles: 5 };
async function capture(name) {
  if (name in photos) {
    const [yaw, pitch] = photos[name];
    const ref = new T.Scene();
    const env = await new HDRLoader().loadAsync(
      "/tools/reference/" + name + ".hdr",
    );
    env.mapping = T.EquirectangularReflectionMapping;
    ref.background = env;
    const camera = new T.PerspectiveCamera(
      62,
      innerWidth / innerHeight,
      0.01,
      100,
    );
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    renderer.render(ref, camera);
    env.dispose();
    return renderer.domElement.toDataURL();
  }

  if (name in cameras || name in rigs) {
    aim(yard, sun, name in rigs ? new T.Vector3(...rigs[name]) : original);
    if (name in rigs) name = "machine";
    const [eye, lookAt, fov] = cameras[name];
    const camera = new T.PerspectiveCamera(
      fov,
      innerWidth / innerHeight,
      0.05,
      160,
    );
    camera.position.set(...eye);
    camera.lookAt(...lookAt);
    camera.userData.focusDistance = camera.position.distanceTo(
      new T.Vector3(...lookAt),
    );
    const root = new T.Group();
    yard.add(root);
    const build = name === "detail" ? initialBuild().blocks : blocks;
    const model = machineView(root, build, "build", outputs(build), skin);
    skin.render(renderer, yard, camera);
    model.dispose();
    root.removeFromParent();
  } else {
    const game = createField(blocks, coastMap, names);
    const first = name === "cockpit";
    if (first || name === "drive") game.interact();
    if (name === "drive") {
      game.controls.key("w", true);
      for (let i = 0; i < 120; i++) game.advance(1 / 60);
    }
    const view = game.snapshot();
    const offset = approaches[name];
    if (offset) {
      const x = -13.326 + offset * 0.55,
        z = 30.406 - offset * Math.sqrt(1 - 0.55 ** 2);
      Object.assign(view.actor, { x, z, y: coastMap.height(x, z) });
    }
    const display = fieldView(renderer, skin, coastMap, blocks, view, keyLabel);
    display.panel(game.board, game.controls);
    display.present(view, 0, {
      azimuth: offset ? -Math.asin(0.55) : 0,
      pitch: offset ? -0.12 : first ? 0.17 : 0.285,
      first: first || !!offset,
      physical: first,
      page: 0,
    });
    display.dispose();
  }
  return renderer.domElement.toDataURL();
}
window.review = {
  variants: Object.keys(rigs),
  cases: [
    ...Object.keys(photos),
    ...Object.keys(cameras),
    "cockpit",
    "drive",
    "walk",
    ...Object.keys(approaches),
  ],
  capture,
};

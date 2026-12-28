import { patches } from "./patches.js";
import { markGround } from "./testGround.js";
import { terrain } from "./terrain.js";
import * as T from "three";
import { V, group, tube, box, batch } from "./art.js";

const asphalt = 0x536064,
  navy = 0x273b47,
  steel = 0x788e98,
  white = 0xfff6d8,
  amber = 0xffaf24,
  rust = 0xcd5331;
export function coast(map) {
  const { height, road, trees, sheds, stations, layout, bounds } = map;
  const scene = new T.Scene(),
    g = group(scene);
  let seed = 341;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  scene.background = new T.Color(0x9bd2e5);
  scene.fog = new T.Fog(0xc9e5e4, 34, 170);
  scene.add(new T.HemisphereLight(0xfffcf4, 0xb8c1ce, 1.67));
  const sun = new T.DirectionalLight(0xffebcc, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    top: 23,
    bottom: -23,
    near: 1,
    far: 110,
  });
  sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);
  box(
    g,
    0x409fb6,
    0,
    -3.3,
    (bounds.zmin + bounds.zmax) / 2,
    bounds.xmax - bounds.xmin + 512,
    0.3,
    bounds.zmax - bounds.zmin + 512,
  );
  const { updateTerrain } = terrain(scene, map, asphalt, 0xd4b986, 0x86aa62);
  markGround(scene, layout, white, amber, rust, navy);
  for (let i = 0; i < 100; i++) {
    const a = (2 * Math.PI * i) / 100;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const r =
      1 /
        Math.max(
          Math.abs(dx) / (bounds.xmax + 90),
          Math.abs(dz) / ((bounds.zmax - bounds.zmin) / 2 + 90),
        ) +
      rand() * 44;
    const h = 25 + rand() * 65;
    tube(
      g,
      i % 2 ? 0x648384 : 0x587475,
      dx * r,
      h / 2 - 5,
      (bounds.zmin + bounds.zmax) / 2 + dz * r,
      42 + rand() * 42,
      h,
      0,
      7,
    );
  }
  // Share one tree's geometry across the range, grouped for frustum culling.
  const pine = new T.Group();
  tube(pine, 0x674735, 0, 0.22, 0, 0.026, 0.55, 0.018, 6);
  for (let j = 0; j < 3; j++)
    tube(
      pine,
      [0x225b4b, 0x287358, 0x428759][j],
      0,
      0.42 + 0.2 * j,
      0,
      0.24 - 0.045 * j,
      0.51,
      0,
      7,
    );
  batch(pine);
  const pose = new T.Object3D();
  for (const patch of patches(trees)) {
    const meshes = pine.children.map(({ geometry, material }) => {
      const mesh = new T.InstancedMesh(geometry, material, patch.items.length);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    });
    patch.items.forEach(({ x, z, h }, i) => {
      pose.position.set(x, height(x, z), z);
      pose.scale.setScalar(h);
      pose.updateMatrix();
      for (const mesh of meshes) mesh.setMatrixAt(i, pose.matrix);
    });
  }
  seed = 497227613; // Preserve the original decoration stream independently of tree generation.
  for (let i = 0; i < 1600; i++) {
    let x = rand() * 192 - 73,
      z = rand() * 245 - 60;
    if (road(x, z)) continue;
    let k = rand() * 0.32;
    box(
      g,
      rand() > 0.5 ? 0x6a9756 : 0xa9b962,
      x,
      height(x, z) + k * 0.3,
      z,
      k + 0.1,
      k,
      0.13,
    ).rotation.z = rand();
  }
  for (let i = 0; i < 270; i++) {
    const x = bounds.xmin + 16 + rand() * 8,
      z = bounds.zmin + rand() * (bounds.zmax - bounds.zmin);
    const h = 0.65 + rand() * 1.5;
    box(g, 0x788486, x, height(x, z) + 0.1, z, h, h, h).rotation.y = rand() * 3;
  }
  function shed(x, z, col) {
    let f = group(g, x, height(x, z), z);
    box(f, col, 0, 1.9, 0, 9, 5, 8);
    box(f, navy, 0, 4.55, 0, 9.7, 0.35, 8.7);
    for (let i = -4; i <= 4; i++) box(f, steel, i, 1.91, -4, 0.09, 4.9, 0.12);
    box(f, navy, 0, 1.63, -4.12, 3, 3.55, 0.18);
    for (let i = 1; i < 9; i++)
      box(f, steel, 0, i * 0.37, -4.24, 2.85, 0.29, 0.12);
    for (let s of [-1, 1]) box(f, 0x9dd4da, s * 3, 2.6, -4.16, 1.8, 1, 0.08);
  }
  const colorsByShed = [0xc45c37, 0xaa6542, 0xc58543, steel, 0x41667a];
  sheds.forEach(([x, z], i) =>
    shed(x, z, colorsByShed[i % colorsByShed.length]),
  );
  for (let n = 0; n < 3; n++)
    for (let j = 0; j < 4 - n; j++) {
      let t = tube(
        g,
        0x87572e,
        layout.timber.x - 1.74 + n * 0.58 + j * 1.16,
        0.57 + n,
        layout.timber.z,
        0.59,
        6,
        0.59,
        9,
      );
      t.rotation.x = 1.57;
    }
  for (let { x, z, resource, terminalX } of stations) {
    let f = group(g, terminalX, height(terminalX, z), z);
    box(f, navy, 0, 1, 0, 1.25, 2.2, 1.25, 0.06);
    box(f, amber, 0, 1.15, 0, 1.35, 1.5, 1.35);
    box(f, 0x43e8d1, 0, 2.22, 0, 0.85, 0.27, 0.85);
    tube(f, navy, 0, 4, 0, 0.07, 5);
    box(f, amber, 0.86, 5.9, 0, 1.74, 1.05, 0.08);
    if (resource === 1) {
      let t = group(g, x + 15, height(x + 15, z - 5), z - 5);
      for (let j = 0; j < 8; j++)
        tube(
          t,
          j % 2 ? white : rust,
          0,
          j * 3 + 1.5,
          0,
          1 - j * 0.1,
          3,
          0.9 - j * 0.1,
          6,
        );
      for (let j = 0; j < 3; j++) box(t, navy, 0, 13 + j * 4, 0, 5, 0.3, 0.4);
    }
    if (resource === 2) {
      let t = group(g, x + 24, height(x + 24, z + 26), z + 26);
      for (let j = 0; j < 4; j++)
        tube(
          t,
          j % 2 ? white : rust,
          0,
          j * 4 + 2,
          0,
          3 - j * 0.3,
          4,
          2.7 - j * 0.3,
        );
      tube(t, navy, 0, 16, 0, 2.7, 0.5);
      tube(t, amber, 0, 17, 0, 1.5, 2);
      tube(t, navy, 0, 18.6, 0, 2.4, 1.3, 0);
    }
  }
  batch(g);
  return { scene, sun, updateTerrain };
}

export function character() {
  let root = new T.Group(),
    body = group(root),
    legs = [],
    arms = [];
  box(body, 0x203445, 0, 1.01, 0, 0.49, 0.59, 0.32, 0.05);
  box(body, 0xe68c32, 0, 1.25, 0, 0.56, 0.22, 0.35, 0.04);
  box(body, 0x594431, 0, 1.08, -0.2, 0.38, 0.42, 0.18, 0.04);
  box(body, 0xffbf89, 0, 1.54, 0, 0.33, 0.36, 0.33, 0.04);
  box(body, navy, 0, 1.69, 0, 0.39, 0.2, 0.4, 0.06);
  box(body, navy, 0, 1.56, 0.17, 0.34, 0.12, 0.06);
  for (let i of [-1, 1]) {
    let a = group(body, i * 0.32, 1.29, 0);
    arms.push(a);
    box(a, 0xda7028, 0, -0.23, 0, 0.17, 0.49, 0.21, 0.03);
    box(a, 0x382e28, 0, -0.51, 0, 0.15, 0.15, 0.16, 0.03);
    let l = group(body, i * 0.14, 0.76, 0);
    legs.push(l);
    box(l, navy, 0, -0.2, 0, 0.21, 0.42, 0.22, 0.03);
    let knee = group(l, 0, -0.4, 0);
    box(knee, navy, 0, -0.16, 0, 0.19, 0.32, 0.2, 0.03);
    box(knee, 0x292f34, 0, -0.31, 0.04, 0.22, 0.13, 0.31, 0.03);
  }
  return {
    root,
    pose(seated, stride) {
      body.position.y = seated ? -0.72 : 0;
      for (let i = 0; i < 2; i++) {
        legs[i].rotation.x = seated ? -1.5 : stride * (i ? 1 : -1);
        legs[i].children[1].rotation.x = seated
          ? 1.5
          : Math.max(0, -legs[i].rotation.x);
        arms[i].rotation.x = seated ? -0.76 : -legs[i].rotation.x * 0.7;
      }
    },
  };
}

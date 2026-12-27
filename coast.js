import * as T from "three";
import { V, group, tube, box, batch } from "./art.js";

export const stations = [
  { x: 0, z: 49, name: "Sägewerk", resource: 0 },
  { x: 49, z: 108, name: "Funkmast", resource: 1 },
  { x: -48, z: 124, name: "Hafen", resource: 2 },
];
export const height = (x, z) =>
  Math.sin(x * 0.05) * 1.3 * Math.sin(z * 0.04) + 1.4 * Math.sin(z * 0.046);
const asphalt = 0x536064,
  navy = 0x273b47,
  steel = 0x788e98,
  white = 0xfff6d8,
  amber = 0xffaf24,
  rust = 0xcd5331;
export const bounds = { xmin: -74, xmax: 108, zmin: -60, zmax: 176 };
export function coast() {
  const scene = new T.Scene(),
    g = group(scene),
    obstacles = [];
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
  const block = (x, z, r, h) =>
    obstacles.push({ x, z, r, top: height(x, z) + h });
  box(g, 0x409fb6, 0, -3.3, 40, 600, 0.3, 600);
  // A single terrain mesh paints the roads directly onto the elevation field.
  const geo = new T.PlaneGeometry(208, 264, 208, 264)
    .rotateX(-Math.PI / 2)
    .translate(24, 0, 58);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  function road(x, z) {
    return (
      (Math.abs(x) < 5 && z > -29 && z < 142) ||
      (Math.abs(x) < 63 && (Math.abs(z - 108) < 5 || Math.abs(z - 124) < 5)) ||
      (Math.abs(x + 48) < 5 && z > 106 && z < 128) ||
      (Math.abs(x) < 11 && Math.abs(z) < 10)
    );
  }
  const ground = geo.toNonIndexed(),
    points = ground.attributes.position,
    colors = [];
  for (let i = 0; i < points.count; i += 3) {
    let x =
      Math.floor(
        (points.getX(i) + points.getX(i + 1) + points.getX(i + 2)) / 3,
      ) + 0.5;
    let z =
      Math.floor(
        (points.getZ(i) + points.getZ(i + 1) + points.getZ(i + 2)) / 3,
      ) + 0.5;
    let color = new T.Color(
      road(x, z) ? asphalt : x < -69 ? 0xd4b986 : 0x86aa62,
    ).multiplyScalar(0.91 + 0.14 * rand());
    for (let j = 0; j < 3; j++) colors.push(...color.toArray());
  }
  ground.computeVertexNormals();
  ground.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  let floor = new T.Mesh(
    ground,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  );
  floor.receiveShadow = true;
  scene.add(floor);
  function paint(x, z, w, d, c) {
    let line = box(g, c, x, height(x, z) + 0.025, z, w, 0.012, d);
    line.rotation.x = (height(x, z - 1) - height(x, z + 1)) * 0.5;
    line.rotation.z = (height(x + 1, z) - height(x - 1, z)) * 0.5;
  }
  for (let z = 9; z < 140; z += 6) {
    paint(0, z, 0.15, 2.7, white);
    for (let i of [-1, 1]) {
      paint(i * 4.65, z, 0.1, 5.97, white);
      if (z % 12 === 9 && z < 100) {
        let post = group(g, i * 5.7, height(i * 5.7, z), z);
        box(post, white, 0, 0.49, 0, 0.16, 1, 0.16);
        box(post, navy, 0, 0.83, 0, 0.18, 0.23, 0.18);
        box(post, amber, 0, 0.84, -0.1, 0.12, 0.1, 0.02);
      }
    }
  }
  for (let i = 0; i < 76; i++) {
    let a = i * 2.4,
      r = 148 + rand() * 65,
      h = 18 + rand() * 47;
    tube(
      g,
      i % 2 ? 0x648384 : 0x587475,
      Math.sin(a) * r,
      h * 0.5 - 5,
      54 + Math.cos(a) * r,
      24 + rand() * 34,
      h,
      0,
      7,
    );
  }
  for (let i = 0; i < 810; i++) {
    let x = rand() * 188 - 67,
      z = rand() * 254 - 65;
    if (
      road(x, z) ||
      Math.abs(x) < 10 ||
      Math.abs(z - 108) < 8 ||
      Math.abs(z - 124) < 8 ||
      stations.some((s) => Math.hypot(s.x - x, s.z - z) < 18) ||
      Math.hypot(x, z) < 22
    )
      continue;
    let t = group(g, x, height(x, z), z),
      h = 3 + rand() * 8;
    tube(t, 0x674735, 0, h * 0.22, 0, 0.26, h * 0.55, 0.18, 6);
    for (let j = 0; j < 3; j++)
      tube(
        t,
        [0x225b4b, 0x287358, 0x428759][j],
        0,
        h * (0.42 + 0.2 * j),
        0,
        h * (0.24 - 0.045 * j),
        0.51 * h,
        0,
        7,
      );
    block(x, z, 0.32, h);
  }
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
  for (let i = 0; i < 160; i++) {
    let x = -74 + rand() * 3,
      z = rand() * 250 - 65;
    let h = 0.65 + rand() * 1.5;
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
    for (let a = -3; a <= 3; a += 2)
      for (let b = -3; b <= 3; b += 2) block(x + a, z + b, 1.47, 4.8);
  }
  shed(-14, 5, 0xc45c37);
  shed(14, 56, 0xaa6542);
  shed(24, 55, 0xc58543);
  shed(57, 119, steel);
  shed(-61, 136, 0x41667a);
  for (let n = 0; n < 3; n++)
    for (let j = 0; j < 4 - n; j++) {
      let t = tube(
        g,
        0x87572e,
        10 + n * 0.58 + j * 1.16,
        height(10, 44) + 0.57 + n,
        44,
        0.59,
        6,
        0.59,
        9,
      );
      t.rotation.x = 1.57;
    }
  for (let i = 42; i <= 46; i += 2)
    for (let x = 10; x < 14; x += 1.2) block(x, i, 1.08, 3);
  for (let { x, z, resource } of stations) {
    let f = group(g, x + 6.6, height(x + 6.6, z), z);
    box(f, navy, 0, 1, 0, 1.25, 2.2, 1.25, 0.06);
    box(f, amber, 0, 1.15, 0, 1.35, 1.5, 1.35);
    box(f, 0x43e8d1, 0, 2.22, 0, 0.85, 0.27, 0.85);
    tube(f, navy, 0, 4, 0, 0.07, 5);
    box(f, amber, 0.86, 5.9, 0, 1.74, 1.05, 0.08);
    block(x + 6.6, z, 0.73, 2.4);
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
      block(x + 15, z - 5, 1, 24);
    }
    if (resource === 2) {
      let t = group(g, x - 18, height(x - 18, z + 5), z + 5);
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
      block(x - 18, z + 5, 3, 19);
    }
  }
  batch(g);
  return { scene, sun, obstacles };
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

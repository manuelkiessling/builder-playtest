import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { dirs } from "../core/index.js";
export const V = (...a) => new T.Vector3(...a);
const mats = {},
  geos = {};
export const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
function mesh(g, geo, c, x, y, z) {
  let m = new T.Mesh(
    geo,
    (mats[c] ??= new T.MeshStandardMaterial({
      color: c,
      roughness: 0.78,
      flatShading: true,
    })),
  );
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
export function box(g, c, x, y, z, w, h, d, r = 0) {
  let k = [w, h, d, r];
  return mesh(
    g,
    (geos[k] ??= r
      ? new RoundedBoxGeometry(w, h, d, 1, r)
      : new T.BoxGeometry(w, h, d)),
    c,
    x,
    y,
    z,
  );
}
export function tube(g, c, x, y, z, r, h, top = r, N = 16) {
  let k = ["c", r, h, top, N];
  return mesh(
    g,
    (geos[k] ??= new T.CylinderGeometry(top, r, h, N)),
    c,
    x,
    y,
    z,
  );
}
const ink = 0x203142,
  metal = 0x607586,
  pale = 0xfff8de,
  orange = 0xff6821,
  mint = 0x41ffe1,
  black = 0x142331;
const wheelRadius = 0.5;
export function rollWheel(module, dx, dz, oldYaw, newYaw) {
  // Project chassis travel onto this wheel's forward axis, including its
  // extra travel around the turn centre when the chassis changes heading.
  const yaw = (oldYaw + newYaw) / 2;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const x = c * dx - s * dz + module.position.z * (newYaw - oldYaw);
  const z = s * dx + c * dz - module.position.x * (newYaw - oldYaw);
  const forward = V(0, 0, 1).applyQuaternion(module.quaternion);
  const distance = x * forward.x + z * forward.z;
  module.getObjectByName("axle").rotation.x += distance / wheelRadius;
}

const templates = new Map();
export function module3(id) {
  if (!templates.has(id)) templates.set(id, buildPart(id));
  return templates.get(id).clone();
}
function buildPart(id) {
  let g = new T.Group();
  if (id < 2) {
    box(g, ink, 0, 0, 0, 0.96, 0.96, 0.96, 0.09);
    for (let i = 0; i < 6; i++) {
      let f = group(g);
      f.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dirs[i]));
      box(f, id ? orange : pale, 0, 0, 0.438, 0.85, 0.85, 0.12, 0.05);
      box(f, ink, 0, 0, 0.508, 0.56, 0.52, 0.03, 0.035);
      if (id) {
        for (let j = -1; j < 2; j++)
          box(f, mint, j * 0.132, 0, 0.53, 0.085, 0.23, 0.03);
      } else {
        tube(f, metal, 0, 0, 0.537, 0.21, 0.045, 0.21, 8).rotation.x = 1.57;
        tube(f, ink, 0, 0, 0.562, 0.132, 0.02, 0.132, 8).rotation.x = 1.57;
      }
      for (let k of [-1, 1])
        for (let l of [-1, 1])
          box(f, metal, k * 0.32, l * 0.32, 0.506, 0.053, 0.053, 0.02);
    }
  }
  if (id === 2) {
    // Keep the cylinder alignment separate from rotation about local X.
    const axle = group(g);
    axle.name = "axle";
    let wheel = group(axle);
    wheel.rotation.z = Math.PI / 2;
    tube(wheel, black, 0, 0, 0, 0.47, 0.59, 0.47, 28);
    for (let i = 0; i < 22; i++) {
      let a = (i * Math.PI) / 11;
      box(
        wheel,
        ink,
        (wheelRadius - 0.033) * Math.sin(a),
        0,
        (wheelRadius - 0.033) * Math.cos(a),
        0.106,
        0.62,
        0.066,
        0.015,
      ).rotation.y = a;
    }
    for (let i of [-1, 1]) {
      tube(wheel, metal, 0, i * 0.32, 0, 0.33, 0.06);
      tube(wheel, orange, 0, i * 0.37, 0, 0.26, 0.055, 0.26, 8);
      tube(wheel, ink, 0, i * 0.41, 0, 0.13, 0.06, 0.13, 6);
    }
  }
  if (id === 3 || id === 4) {
    let f = group(g);
    f.rotation.x = id === 3 ? -1.57 : 1.57;
    box(f, ink, 0, -0.25, 0, 0.8, 0.41, 0.8, 0.09);
    tube(f, id === 4 ? 0xffbe28 : pale, 0, 0.01, 0, 0.34, 0.45, 0.46);
    tube(f, ink, 0, 0.29, 0, 0.475, 0.22);
    tube(f, id === 4 ? 0xfff69d : 0x36c8ff, 0, 0.41, 0, 0.37, 0.036);
    if (id === 3) tube(f, black, 0, 0.44, 0, 0.26, 0.05);
  }
  if (id === 5) {
    let f = group(g);
    f.name = "rotor";
    f.rotation.x = 1.57;
    tube(f, ink, 0, -0.15, 0, 0.28, 0.58);
    tube(f, orange, 0, 0.05, 0, 0.32, 0.17);
    for (let a = 0; a < 3; a++) {
      let b = group(f);
      b.rotation.y = a * 2.094;
      box(b, pale, 0.28, 0.25, 0, 0.45, 0.08, 0.15, 0.035).rotation.x = 0.32;
    }
    tube(f, metal, 0, 0.22, 0, 0.14, 0.22, 0.11);
  }
  if (id === 6) {
    box(g, metal, 0, -0.34, 0, 0.92, 0.3, 0.92, 0.06);
    box(g, ink, 0, -0.15, 0, 0.78, 0.2, 0.77, 0.06);
    box(g, orange, 0, 0.2, -0.37, 0.82, 0.92, 0.19, 0.07).rotation.x = -0.13;
    box(g, black, 0, 0.25, -0.258, 0.6, 0.62, 0.12, 0.04);
    for (let i of [-1, 1]) {
      box(g, ink, i * 0.41, 0, 0, 0.11, 0.44, 0.77, 0.035);
      box(g, orange, i * 0.41, 0.24, 0.18, 0.13, 0.06, 0.33);
      tube(g, metal, i * 0.41, 0.36, 0.25, 0.037, 0.24);
      box(g, black, i * 0.41, 0.49, 0.25, 0.106, 0.12, 0.1, 0.02);
    }
  }
  return g;
}
export function setup(scene) {
  scene.add(new T.HemisphereLight(0xfffaff, 0xacc4d9, 1.88));
  let sun = new T.DirectionalLight(0xffefd2, 2.38);
  sun.position.set(-7, 16, 6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 1,
    far: 48,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0002;
  scene.add(sun);
}
export function batch(g) {
  let bins = new Map();
  g.updateMatrixWorld();
  g.traverse((o) => {
    if (o.isMesh) {
      let a = bins.get(o.material) || [];
      a.push(
        (o.geometry.index
          ? o.geometry.toNonIndexed()
          : o.geometry.clone()
        ).applyMatrix4(o.matrixWorld),
      );
      bins.set(o.material, a);
    }
  });
  g.clear();
  for (let [m, a] of bins) {
    let b = new T.Mesh(mergeGeometries(a), m);
    b.castShadow = b.receiveShadow = true;
    g.add(b);
    a.forEach((k) => k.dispose());
  }
}
export const sites = [
  [-6, 0, 3.8],
  [0.4, 0, -7.2],
  [6.3, 0, 0.5],
];
export function landscape(scene) {
  let seed = 547,
    R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let g = group(scene);
  scene.background = new T.Color(0x74c9d3);
  scene.fog = new T.FogExp2(0x9fe0ea, 0.008);
  box(g, 0x40b8c5, 0, -1.62, 0, 180, 0.2, 180);
  for (let i = 0; i < 800; i++)
    box(
      g,
      R() < 0.5 ? 0x83dfdb : 0x49c7ce,
      (R() - 0.5) * 68,
      -1.505,
      (R() - 0.5) * 68,
      0.25 + R() * 1.6,
      0.01,
      0.04 + R() * 0.09,
    );
  for (let x = -11; x <= 11; x++)
    for (let z = -11; z <= 11; z++) {
      let r = Math.hypot(x, z) + R() * 0.93;
      if (r > 10.9) continue;
      let y = r < 9 ? -0.22 : -0.38 - R() * 0.5;
      box(g, 0x716757, x, y - 1.08, z, 1.02, 2, 1.02);
      box(
        g,
        r > 9.45
          ? 0xeac88c
          : [0x91bd65, 0x96c569, 0x9dc66b, 0x94c267][Math.floor(R() * 4)],
        x,
        y - 0.08,
        z,
        1.005,
        0.22,
        1.005,
      );
      if (r < 5 || sites.some(([a, , b]) => Math.hypot(a - x, b - z) < 1.9))
        continue;
      if (r < 9.5 && R() < 0.28 && (z + x * 0.58 < 2 || Math.abs(x) > 7)) {
        let h = 1.3 + R() * 2.2;
        tube(g, 0x755338, x, y + h * 0.19, z, 0.13, h * 0.47, 0.11, 7);
        for (let i = 0; i < 3; i++)
          tube(
            g,
            [0x196357, 0x248261, 0x3e9b60][i],
            x,
            y + h * (0.48 + i * 0.19),
            z,
            h * (0.28 - i * 0.048),
            h * 0.52,
            0,
            7,
          );
      } else if (R() < 0.26) {
        let d = 0.18 + R() * 0.52;
        mesh(
          g,
          new T.DodecahedronGeometry(d),
          R() < 0.5 ? 0x849292 : 0xb8b8a2,
          x,
          y,
          z,
        ).rotation.x = R() * 3;
      } else if (r < 9.4)
        for (let k = 0; k < 4; k++)
          box(
            g,
            k === 3 && R() < 0.35 ? 0xffd24b : 0x629f52,
            x + R() * 0.45,
            y + 0.085,
            z + R() * 0.42,
            0.071,
            0.12 + R() * 0.23,
            0.065,
          ).rotation.z = R() - 0.5;
    }
  for (let i = 0; i < 50; i++) {
    let a = R() * 6.28,
      d = 11.6 + R() * 3,
      h = 0.3 + R() * 0.78;
    mesh(
      g,
      new T.DodecahedronGeometry(h),
      0x6a8583,
      Math.cos(a) * d,
      -1.6,
      Math.sin(a) * d,
    );
  }
  box(g, ink, 0, -0.19, 0, 8.35, 0.32, 8.35, 0.06);
  for (let x = -3; x <= 3; x++)
    for (let z = -3; z <= 3; z++) {
      box(
        g,
        (x + z) % 2 ? 0x87969a : 0x8c9da1,
        x,
        -0.07,
        z,
        0.986,
        0.14,
        0.986,
        0.018,
      );
      for (let i of [-1, 1])
        box(g, metal, x + i * 0.4, 0.003, z + 0.4, 0.04, 0.008, 0.04);
    }
  for (let i = 0; i < 4; i++) {
    let f = group(g);
    f.rotation.y = i * 1.57;
    box(f, metal, 0, -0.065, 3.78, 7.63, 0.13, 0.53);
    box(f, pale, 0, 0.008, 3.54, 6.85, 0.012, 0.05);
    for (let j of [-1, 1]) {
      box(f, ink, j * 2.86, 0.013, 3.83, 1.32, 0.02, 0.31);
      for (let k = 0; k < 5; k++)
        box(
          f,
          0xffbd33,
          j * 2.86 + k * 0.25 - 0.5,
          0.028,
          3.83,
          0.135,
          0.012,
          0.3,
        ).rotation.y = 0.38;
    }
    box(f, 0xffa428, 3.81, 0.045, 3.81, 0.58, 0.23, 0.58, 0.045);
    box(f, ink, 3.81, 0.18, 3.81, 0.33, 0.07, 0.33);
    box(f, mint, 3.81, 0.22, 3.81, 0.23, 0.03, 0.23);
  }
  sites.forEach(([x, y, z], i) => {
    let f = group(g, x, -0.13, z);
    box(f, 0xb3986d, 0, -0.05, 0, 2.9, 0.13, 2.55, 0.05);
    if (!i) {
      for (let k = 0; k < 7; k++) {
        let b = group(f, R() - 0.5, k * 0.15, R() - 0.5);
        b.rotation.y = R() * 2;
        for (let h of [-1, 1])
          box(
            b,
            k % 2 ? 0x8c4f38 : metal,
            0,
            0.1 + h * 0.065,
            0,
            1.96,
            0.055,
            0.38,
          );
        box(b, ink, 0, 0.1, 0, 1.96, 0.12, 0.08);
      }
    }
    if (i === 1)
      for (let k = 0; k < 16; k++) {
        let r = 0.3 + R() * 0.55;
        mesh(
          f,
          new T.DodecahedronGeometry(r),
          [0xab5233, 0xff8837, 0x8c4b35, 0xdb7137][k % 4],
          (R() - 0.5) * 1.8,
          R() * 0.7,
          (R() - 0.5) * 1.3,
        ).rotation.z = R() * 4;
      }
    if (i === 2)
      for (let k = 0; k < 3; k++)
        for (let j = 0; j <= k; j++) {
          let t = group(f, (k - 1) * 0.84, j * 0.35 + 0.2, (k % 2) - 0.5);
          tube(t, black, 0, 0, 0, 0.48, 0.34);
          tube(t, metal, 0, 0.18, 0, 0.28, 0.02);
          tube(t, ink, 0, 0.2, 0, 0.21, 0.02);
          for (let a = 0; a < 16; a++)
            box(
              t,
              ink,
              0.47 * Math.sin(a * 0.393),
              0,
              0.47 * Math.cos(a * 0.393),
              0.15,
              0.32,
              0.08,
            ).rotation.y = a * 0.393;
        }
  });
  batch(g);
}

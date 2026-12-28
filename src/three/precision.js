import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { specFor } from "../core/index.js";
import { group, box, tube } from "./shapes.js";
const finishes = new Map();
function material(color, metalness = 0.25, roughness = 0.38, opacity = 1) {
  const key = [color, metalness, roughness, opacity].join();
  if (!finishes.has(key))
    finishes.set(
      key,
      new T.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        opacity,
        transparent: opacity < 1,
        depthWrite: opacity === 1,
        side: opacity < 1 ? T.DoubleSide : T.FrontSide,
      }),
    );
  return finishes.get(key);
}
function fit(mesh, finish) {
  mesh.material = finish;
  return mesh;
}
function bar(g, mat, x, y, z, w, h, d, r = 0) {
  return fit(box(g, 0, x, y, z, w, h, d, r), mat);
}
function disc(g, mat, x, r, w) {
  const m = fit(tube(g, 0, x, 0, 0, r, w, r, 48), mat);
  m.rotation.z = Math.PI / 2;
  return m;
}
function loft(root, s, paint, trim, glass, owned) {
  const [w, h, d] = s.size;
  const geo = new RoundedBoxGeometry(
    w,
    h,
    d,
    3,
    Math.min(w, h, d, 0.52) * 0.19,
  );
  owned.push(geo);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w,
      y = p.getY(i) / h,
      z = p.getZ(i) / d,
      t = y + 0.5,
      u = z + 0.5;
    p.setXYZ(
      i,
      x * (1 - 0.12 * t - 0.19 * Math.pow(2 * z, 6)),
      t * (1 - s.slope * u * u) - 0.5,
      z * (1 - 2 * s.rake * t),
    );
  }
  geo.computeVertexNormals();
  const shell = new T.Mesh(
    geo,
    s.finish === 1 ? glass : s.finish === 2 ? trim : paint,
  );
  shell.castShadow = s.finish !== 1;
  shell.receiveShadow = true;
  root.add(shell);
  if (s.finish === 1) {
    // Pillars and belt rail follow the tapered section, in local space.
    for (const side of [-1, 1]) {
      bar(root, trim, side * 0.479, -0.467, 0, 0.03, 0.066, 0.87);
      for (const z of [-0.47, -0.07, 0.47]) {
        const end = new T.Vector3(
            side * (0.447 - 0.085 * Math.pow(z * 2, 6)),
            0.48 - s.slope * (z + 0.5) ** 2,
            z * (1 - 2 * s.rake),
          ),
          start = new T.Vector3(
            side * (0.506 - 0.085 * Math.pow(z * 2, 6)),
            -0.48,
            z,
          ),
          mid = start.clone().lerp(end, 0.5),
          axis = end.sub(start);
        const beam = bar(
          root,
          trim,
          ...mid.toArray(),
          0.04,
          axis.length(),
          0.029,
        );
        beam.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          axis.normalize(),
        );
      }
    }
    bar(root, paint, 0, 0.49, 0, 0.82, 0.055, 1 - 2 * s.rake);
  }
}
export function precisionMesh(b, skin, owned) {
  const s = specFor(b),
    root = new T.Group(),
    yard = !!skin.lens;
  const paint = material(yard ? 0xac391b : 0xf95422, yard ? 0.52 : 0.18, 0.29);
  const trim = material(0x1b2530, 0.55),
    rim = material(yard ? 0xb9b7ac : 0xe2edff, 0.74, 0.27),
    rubber = material(0x11151b, 0, 0.87);
  const glass = material(yard ? 0x162632 : 0x358fa6, 0.26, 0.13, 0.71);
  switch (s.kind) {
    case "fairing":
      loft(root, s, paint, trim, glass, owned);
      break;
    case "lamp":
      bar(root, trim, 0, 0, 0, 1, 1, 1, 0.12);
      bar(
        root,
        material(b.dir === 2 ? 0xce1610 : 0xfff0cc, 0.05),
        0,
        0,
        0.46,
        0.91,
        0.54,
        0.11,
      );
      break;
    case "wheel": {
      const axle = group(root);
      axle.name = "axle";
      disc(axle, rubber, 0, 0.49, 0.92);
      for (const side of [-1, 1]) {
        disc(axle, rubber, side * 0.46, 0.46, 0.075);
        disc(axle, rim, side * 0.49, 0.322, 0.032);
        disc(axle, trim, side * 0.51, 0.291, 0.016);
        disc(axle, rim, side * 0.528, 0.083, 0.045);
        for (let i = 0; i < 5; i++) {
          const g = group(axle, side * 0.522);
          g.rotation.x = i * Math.PI * 0.4;
          bar(g, rim, 0, 0.176, 0, 0.038, 0.24, 0.046).rotation.x = 0.12;
        }
      }
      for (const x of [-0.33, 0, 0.33]) disc(axle, rubber, x, 0.5, 0.29);
      break;
    }
    case "wing":
    case "flap":
    case "rudder":
    case "fin": {
      const g = group(root);
      const [w, h, d] = s.size;
      // Undo non-uniform scaling before rotating the physical hinge.
      g.scale.set(1 / w, 1 / h, 1 / d);
      const pivot = group(g, 0, 0, s.flap ? d / 2 : 0);
      if (s.flap) pivot.name = s.vertical ? "rudder" : "hinge";
      else pivot.rotation.x = -(s.incidence || 0);
      const body = group(pivot, 0, 0, s.flap ? -d / 2 : 0);
      bar(body, s.flap ? trim : rim, 0, 0, 0, w, h, d, Math.min(h, w) * 0.45);
      for (const k of [-1, 1])
        if (s.vertical || s.finArea)
          bar(
            body,
            paint,
            0,
            k * h * 0.464,
            0,
            w * 1.013,
            h * 0.044,
            d * 1.002,
          );
        else
          bar(
            body,
            paint,
            k * w * 0.464,
            0,
            0,
            w * 0.044,
            h * 1.013,
            d * 1.002,
          );
      break;
    }
    case "battery":
      bar(root, trim, 0, 0, 0, 1, 1, 1, 0.05);
      for (let k = -2; k <= 2; k++)
        bar(root, rim, 0, 0.49, k * 0.17, 0.83, 0.04, 0.05);
      break;
    case "suspension":
      root.add(skin.module3(b.id));
      disc(root, trim, 0, 0.088, 1);
      break;
    case "beam":
      bar(root, trim, 0, 0, 0, 1, 1, 1, 0.07);
      break;
    default:
      root.add(skin.module3(b.id));
  }
  root.scale.set(...s.size);
  return root;
}

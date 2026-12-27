import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const V = (...a) => new T.Vector3(...a);
const mats = {},
  geos = {};
export const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
export function mesh(g, geo, c, x, y, z) {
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

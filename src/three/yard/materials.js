import * as T from "three";
import { surfaces } from "./surfaces.js";
export const dark = 0x232524,
  metal = 0x68706d,
  alloy = 0xabb2ad,
  ivory = 0xd4c59a,
  oxide = 0xad3816,
  gold = 0xf4af32,
  timber = 0x714832,
  rust = 0xa35032;

const materials = new Map();
export function finish(g) {
  const { steel } = surfaces;
  g.traverse((o) => {
    if (!o.isMesh || o.material.map) return;
    const c = o.material.color.getHex();
    if (!materials.has(c)) {
      const bare = c === metal || c === alloy;
      const material = new T.MeshStandardMaterial({
        color: c,
        roughness: bare ? 0.36 : 0.68,
        metalness: bare ? 0.84 : 0,
      });
      if (c === 0x5b6150 && surfaces.leather) {
        material.normalMap = surfaces.leather.normalMap;
        material.roughness = 0.91;
      } else if (c === 0x474942 && surfaces.paint)
        Object.assign(material, surfaces.paint, {
          color: new T.Color(0x958c7c),
          metalness: 0.7,
          roughness: 0.82,
        });
      else if (c === 0x435456 && surfaces.roof)
        Object.assign(material, surfaces.roof, {
          color: new T.Color(0xaca096),
          metalness: 0.9,
          roughness: 0.94,
        });
      else if (c === 0x37291b && surfaces.leather)
        Object.assign(material, surfaces.leather, {
          color: new T.Color(0x867560),
          roughness: 0.82,
        });
      else if (c === rust && steel)
        Object.assign(material, steel, {
          color: new T.Color(0xebebdf),
          metalness: 1,
          roughness: 0.92,
        });
      else if (steel && [metal, alloy, oxide, gold].includes(c)) {
        material.normalMap = steel.normalMap;
        material.normalScale.set(0.2, 0.2);
        material.roughnessMap = steel.roughnessMap;
        material.roughness = bare ? 0.72 : 1;
      }
      materials.set(c, material);
    }
    o.material = materials.get(c);
  });
  return g;
}

import { engineeringPart } from "../engineering.js";
import * as T from "three";
import { group, box, tube } from "../art.js";
import {
  dark,
  metal,
  alloy,
  ivory,
  oxide,
  gold,
  rust,
  finish,
} from "./materials.js";
import { parts } from "../../core/index.js";
import { place, prop } from "./props.js";
export const mountHeight = 0.5,
  lens = 36;
export function attach(root, axis) {
  const bracket = group(root);
  bracket.name = "bracket";
  bracket.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
  tube(bracket, metal, 0, 0.302, 0, 0.073, 0.396, 0.073, 24);
  tube(bracket, rust, 0, 0.406, 0, 0.093, 0.132, 0.093, 24);
  for (const y of [0.368, 0.422, 0.452])
    tube(bracket, dark, 0, y, 0, 0.099, 0.012, 0.099, 24);
  tube(bracket, alloy, 0, 0.479, 0, 0.147, 0.039, 0.147, 24);
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3;
    tube(
      bracket,
      metal,
      0.121 * Math.cos(a),
      0.455,
      0.121 * Math.sin(a),
      0.014,
      0.026,
      0.014,
      6,
    );
  }
  finish(bracket);
}
function module(kind) {
  const part = engineeringPart(kind, {
    ink: dark,
    metal: alloy,
    pale: 0x435456,
    orange: oxide,
    mint: gold,
  });
  if (part) return finish(part);
  const g = new T.Group();
  const pair = [-1, 1];
  switch (kind) {
    case "beam":
      for (const i of pair)
        for (const j of pair) {
          box(g, alloy, 0.38 * i, 0.38 * j, 0, 0.14, 0.14, 0.98, 0.012);
          for (const z of pair)
            tube(
              g,
              dark,
              i * 0.38,
              j * 0.38,
              z * 0.496,
              0.043,
              0.025,
              0.043,
              6,
            ).rotation.x = Math.PI / 2;
          box(g, rust, 0, 0.36 * i, 0.39 * j, 0.68, 0.15, 0.17);
          box(g, metal, 0.39 * i, 0, 0.39 * j, 0.15, 0.68, 0.17);
          box(g, gold, 0.38 * i, 0.457 * j, 0, 0.052, 0.018, 0.55);
        }
      for (const i of pair) {
        box(g, alloy, 0.38 * i, 0, 0, 0.08, 0.105, 1.03).rotation.x = 0.74;
        box(g, alloy, 0, 0, 0.38 * i, 0.105, 1.03, 0.08).rotation.z = 0.78;
      }
      box(g, dark, 0, 0, 0, 0.6, 0.6, 0.6, 0.08);
      break;
    case "battery":
      if (prop("portable_generator")) {
        place(g, "portable_generator", 0, -0.37, 0, Math.PI, 1.15);
        box(g, rust, 0, -0.425, 0, 0.98, 0.11, 0.86, 0.012);
        for (const i of [-1, 1]) {
          box(g, metal, i * 0.28, 0.385, 0, 0.069, 0.056, 0.81, 0.009);
          box(g, metal, i * 0.28, 0.02, -0.39, 0.069, 0.74, 0.05, 0.009);
        }
        box(g, dark, 0, 0.39, 0, 0.43, 0.099, 0.46, 0.017);
        tube(g, oxide, 0.125, 0.45, 0.12, 0.046, 0.048, 0.046, 10);
        tube(g, alloy, -0.125, 0.45, 0.12, 0.046, 0.048, 0.046, 10);
        break;
      }
      box(g, dark, 0, 0, 0, 0.92, 0.92, 0.92, 0.045);
      box(g, gold, 0, -0.045, 0, 0.939, 0.66, 0.94, 0.03);
      for (const i of pair) {
        box(g, metal, 0, i * 0.426, 0, 0.954, 0.092, 0.962, 0.02);
        for (const j of pair) {
          box(g, rust, i * 0.34, 0, 0, 0.075, 0.968, 0.965, 0.01);
          tube(g, alloy, i * 0.34, 0.486, j * 0.39, 0.043, 0.039, 0.043, 6);
        }
        tube(g, i === 1 ? oxide : dark, i * 0.19, 0.48, -0.205, 0.074, 0.084);
        tube(g, alloy, i * 0.19, 0.524, -0.205, 0.051, 0.035, 0.051, 6);
        box(g, dark, 0, -0.016, i * 0.47, 0.45, 0.239, 0.022, 0.005);
        for (let j = 0; j < 4; j++)
          box(g, alloy, 0, 0.045 - 0.049 * j, i * 0.485, 0.35, 0.015, 0.008);
      }
      box(g, dark, 0, 0.48, 0.12, 0.43, 0.09, 0.16, 0.03);
      box(g, metal, 0, 0.534, 0.12, 0.34, 0.031, 0.072, 0.013);
      break;
    case "wheel": {
      const axle = group(g);
      axle.name = "axle";
      const tire = group(axle);
      tire.rotation.z = Math.PI / 2;
      if (prop("old_tyre") && prop("rusted_wheel_rim_01")) {
        const assembly = group(tire);
        assembly.rotation.x = Math.PI / 2;
        const tyre = place(assembly, "old_tyre", 0, 0, 0);
        const rim = place(assembly, "rusted_wheel_rim_01", 0, 0, 0);
        for (const [obj, diameter, depth] of [
          [tyre, 1, 0.41],
          [rim, 0.635, 0.395],
        ]) {
          const [x, y, z] = obj.userData.size;
          obj.position.y = -diameter / 2;
          obj.scale.set(diameter / x, diameter / y, depth / z);
        }
        tube(tire, metal, 0, 0, 0, 0.069, 0.29, 0.069, 32);
        for (const i of pair) {
          tube(tire, rust, 0, 0.128 * i, 0, 0.118, 0.027, 0.118, 36);
          tube(tire, metal, 0, 0.149 * i, 0, 0.064, 0.03, 0.064, 32);
          tube(tire, dark, 0, 0.162 * i, 0, 0.046, 0.023, 0.046, 16);
          tube(tire, alloy, 0, 0.176 * i, 0, 0.034, 0.016, 0.034, 6);
          for (let n = 0; n < 6; n++) {
            const a = (n * Math.PI) / 3,
              x = 0.092 * Math.cos(a),
              z = 0.092 * Math.sin(a);
            tube(tire, dark, x, i * 0.144, z, 0.018, 0.009, 0.018, 16);
            tube(tire, alloy, x, i * 0.154, z, 0.014, 0.017, 0.014, 6);
          }
        }
        break;
      }
      tube(tire, dark, 0, 0, 0, 0.46, 0.59, 0.46, 24);
      for (let i = 0; i < 16; i++) {
        const tread = group(tire);
        tread.rotation.y = (i * Math.PI) / 8;
        box(tread, 0x20201f, 0, 0, 0.466, 0.145, 0.61, 0.05).rotation.z = 0.18;
      }
      for (const i of pair) {
        tube(tire, alloy, 0, i * 0.3, 0, 0.36, 0.025, 0.36, 24);
        tube(tire, metal, 0, i * 0.32, 0, 0.315, 0.04, 0.315, 12);
        tube(tire, dark, 0, i * 0.35, 0, 0.235, 0.055, 0.235, 6);
        tube(tire, metal, 0, i * 0.39, 0, 0.13, 0.06, 0.113, 16);
        for (let j = 0; j < 8; j++)
          tube(
            tire,
            alloy,
            0.18 * Math.sin((j * Math.PI) / 4),
            i * 0.388,
            0.18 * Math.cos((j * Math.PI) / 4),
            0.026,
            0.036,
            0.026,
            6,
          );
      }
      break;
    }
    case "jet":
    case "lamp": {
      const jet = kind === "jet";
      if (!jet && prop("portable_searchlight")) {
        place(g, "portable_searchlight", 0, -0.32, 0, Math.PI, 3.55);
        box(g, metal, 0, -0.37, 0, 0.69, 0.14, 0.81, 0.036);
        break;
      }
      const f = group(g);
      f.rotation.x = jet ? -Math.PI / 2 : Math.PI / 2;
      tube(f, metal, 0, 0, 0, 0.33, 0.79, 0.48, 8);
      for (let i = 0; i < 4; i++)
        tube(
          f,
          i === 2 ? (jet ? oxide : gold) : dark,
          0,
          i * 0.18 - 0.25,
          0,
          0.46,
          0.09,
          0.46,
          8,
        );
      tube(f, jet ? oxide : gold, 0, 0.41, 0, 0.38, 0.07, 0.38, 8);
      if (jet) tube(f, dark, 0, 0.46, 0, 0.27, 0.04, 0.27, 8);
      else
        for (let i = -1; i <= 1; i++)
          box(f, alloy, 0, 0.46, i * 0.16, 0.68, 0.035, 0.038);
      break;
    }
    case "rotor": {
      const f = group(g);
      f.rotation.x = Math.PI / 2;
      tube(f, metal, 0, -0.16, 0, 0.26, 0.56, 0.18, 8);
      const rotor = group(f);
      rotor.name = "rotor";
      for (let i = 0; i < 5; i++) {
        const blade = group(rotor);
        blade.rotation.y = (i * 2 * Math.PI) / 5;
        box(blade, alloy, 0.25, 0.19, 0.04, 0.4, 0.055, 0.14).rotation.x = 0.42;
        box(blade, ivory, 0.454, 0.19, 0.04, 0.048, 0.077, 0.14);
      }
      tube(f, dark, 0, 0.26, 0, 0.16, 0.17, 0.1, 8);
      tube(f, oxide, 0, 0.36, 0, 0.09, 0.04);
      break;
    }
    case "seat":
      const leather = 0x37291b;
      box(g, rust, 0, -0.466, 0, 0.84, 0.06, 0.8, 0.013);
      box(g, metal, 0, -0.26, 0, 0.84, 0.065, 0.8, 0.025);
      for (let j = 0; j < 5; j++)
        box(
          g,
          dark,
          0,
          -0.425 + j * 0.031,
          0,
          0.67 - (j % 2) * 0.052,
          0.033,
          0.64 - (j % 2) * 0.052,
          0.015,
        );
      box(g, leather, 0, -0.171, 0, 0.78, 0.149, 0.76, 0.072);
      const back = group(g, 0, 0.158, -0.348);
      back.rotation.x = -0.14;
      box(back, leather, 0, 0, 0, 0.733, 0.79, 0.162, 0.076);
      for (let n = -3; n <= 3; n++) {
        box(back, leather, 0, n * 0.09, 0.054, 0.507, 0.098, 0.128, 0.045);
        box(g, leather, n * 0.071, -0.142, 0.019, 0.082, 0.135, 0.69, 0.038);
      }
      for (const i of pair) {
        box(back, leather, i * 0.299, 0, 0.07, 0.131, 0.766, 0.199, 0.06);
        box(back, metal, i * 0.257, -0.035, -0.086, 0.053, 0.68, 0.034, 0.009);
        tube(back, alloy, i * 0.129, 0.402, 0, 0.018, 0.212);
        box(g, metal, i * 0.38, -0.046, -0.205, 0.047, 0.385, 0.066, 0.015);
        box(g, leather, i * 0.38, 0.135, 0.009, 0.099, 0.087, 0.552, 0.042);
        box(g, metal, i * 0.356, -0.302, 0, 0.053, 0.059, 0.781, 0.009);
        tube(g, alloy, i * 0.382, -0.165, -0.22, 0.066, 0.065).rotation.z =
          Math.PI / 2;
        box(g, oxide, i * 0.42, -0.151, -0.217, 0.025, 0.048, 0.095, 0.01);
      }
      box(back, leather, 0, 0.543, 0, 0.48, 0.224, 0.198, 0.081);
  }
  return finish(g);
}
const templates = new Map();
export function module3(id) {
  const { kind } = parts[id];
  if (!templates.has(kind)) templates.set(kind, module(kind));
  return templates.get(kind).clone();
}
export function animate(o, t, power) {
  const flame = o.getObjectByName("exhaust");
  if (flame)
    flame.scale.x = flame.scale.z = 0.66 + 0.25 * Math.sin(t * 35) * power;
}
export function snap(o, p) {
  o.scale.set(1, 0.04 + 0.96 * p, 1);
  o.position.y = o.userData.mountY + 1.25 * (1 - p) ** 3;
}

// A small, soft patch fills the gap between shadow texels at the tyre.
// It is independent of the spinning hub and excluded from hit tests.
const patch = new T.PlaneGeometry(0.76, 0.64).rotateX(-Math.PI / 2);
const shade = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec2 vUv;
 void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 vUv;
 void main(){
 float r=length((vUv-.5)*2.);
 gl_FragColor=vec4(.008,.006,.003,.76*(1.-smoothstep(.15,1.,r)));
 }`,
});
export function contact(root, kind) {
  const mesh = new T.Mesh(patch, shade);
  if (kind === "wheel") mesh.scale.set(1.38, 1, 1.56);
  else mesh.scale.set(2.15, 1, 2.5);
  mesh.quaternion.copy(root.quaternion).invert();
  if (kind === "wheel") mesh.quaternion.identity();
  mesh.position
    .set(0, -0.489, 0)
    .applyQuaternion(root.quaternion.clone().invert());
  mesh.raycast = () => {};
  root.add(mesh);
  return mesh;
}

import * as T from "three";
import { group, box, tube } from "./shapes.js";

// Local X is the shaft / hinge axis. Each skin supplies its own finishes.
export function engineeringPart(kind, palette = {}) {
  const {
    ink = 0x203142,
    metal = 0x607586,
    pale = 0xfff8de,
    orange = 0xff6821,
    mint = 0x41ffe1,
  } = palette;
  const root = new T.Group();
  function bar(g, c, x, y, z, r, len, n = 24) {
    const b = tube(g, c, x, y, z, r, len, r, n);
    b.rotation.z = Math.PI / 2;
    return b;
  }
  if (["motor", "shaft", "steering"].includes(kind)) {
    const spindle = group(root);
    spindle.name = "spindle";
    bar(spindle, metal, 0, 0, 0, 0.099, 1.015);
    for (const side of [-1, 1]) {
      bar(spindle, ink, side * 0.44, 0, 0, 0.178, 0.1, 12);
      bar(spindle, orange, side * 0.39, 0, 0, 0.155, 0.05);
      box(spindle, mint, side * 0.44, 0.153, 0, 0.095, 0.044, 0.045);
    }
    if (kind === "motor") {
      bar(root, ink, 0, 0, 0, 0.35, 0.72);
      for (const side of [-1, 1]) {
        bar(root, metal, side * 0.34, 0, 0, 0.385, 0.066);
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4;
          bar(
            root,
            pale,
            side * 0.377,
            0.31 * Math.cos(a),
            0.31 * Math.sin(a),
            0.025,
            0.023,
            6,
          );
        }
      }
      for (let i = -4; i <= 4; i++)
        bar(root, i === 0 ? mint : orange, i * 0.065, 0, 0, 0.396, 0.033);
      box(root, ink, 0, 0.35, 0, 0.42, 0.18, 0.37, 0.025);
      for (const side of [-1, 1])
        tube(
          root,
          side === 1 ? orange : pale,
          side * 0.11,
          0.45,
          0,
          0.043,
          0.07,
        );
      box(root, metal, 0, -0.409, 0, 0.76, 0.1, 0.76, 0.03);
    } else if (kind === "shaft") {
      bar(spindle, orange, 0, 0, 0, 0.16, 0.66, 8);
      box(spindle, pale, 0, 0.146, 0, 0.49, 0.038, 0.057);
      for (const side of [-1, 1]) {
        bar(root, ink, side * 0.29, 0, 0, 0.246, 0.14, 12);
        box(root, metal, side * 0.29, -0.19, 0, 0.135, 0.36, 0.33, 0.025);
      }
      box(root, ink, 0, -0.389, 0, 0.78, 0.08, 0.54, 0.022);
    } else {
      box(root, ink, 0, -0.17, 0, 0.68, 0.26, 0.56, 0.05);
      const knuckle = group(root);
      knuckle.name = "knuckle";
      tube(knuckle, metal, 0, 0.082, 0, 0.31, 0.36, 0.31, 18);
      tube(knuckle, orange, 0, 0.285, 0, 0.32, 0.073, 0.32, 18);
      box(knuckle, ink, 0, 0.323, 0, 0.13, 0.025, 0.5, 0.012);
      box(knuckle, mint, 0, 0.34, 0.2, 0.1, 0.02, 0.12);
      for (const sign of [-1, 1])
        box(knuckle, metal, sign * 0.275, 0.07, 0.29, 0.26, 0.115, 0.11, 0.015);
    }
    return root;
  }
  if (!["wing", "flap", "fin"].includes(kind)) return;
  const foil = group(root);
  if (kind === "flap") {
    foil.name = "hinge";
    foil.position.z = 0.47;
    bar(root, metal, 0, 0, 0.47, 0.057, 0.96);
    for (const x of [-0.31, 0.31]) bar(root, ink, x, 0, 0.47, 0.084, 0.19);
  }
  if (kind === "fin") foil.rotation.z = Math.PI / 2;
  const depth = kind === "flap" ? 0.91 : 1,
    mid = kind === "flap" ? -0.47 : 0;
  const chord = new T.Shape();
  chord.moveTo(0, 0.5 * depth);
  chord.bezierCurveTo(0.17, 0.5 * depth, 0.095, -0.17, 0.012, -0.5 * depth);
  chord.lineTo(-0.022, -0.5 * depth);
  chord.bezierCurveTo(-0.055, -0.24, -0.106, 0.49 * depth, 0, 0.5 * depth);
  const geom = new T.ExtrudeGeometry(chord, {
    depth: 0.99,
    bevelEnabled: false,
    curveSegments: 12,
  });
  const body = new T.Mesh(
    geom,
    new T.MeshStandardMaterial({
      color: kind === "flap" ? orange : pale,
      roughness: 0.48,
      side: T.DoubleSide,
    }),
  );

  // map shape (u,v,span) to (span,u,v)
  body.quaternion.set(0.5, 0.5, 0.5, 0.5);
  body.position.set(-0.495, 0, mid);
  body.castShadow = body.receiveShadow = true;
  foil.add(body);
  for (const side of [-1, 1]) {
    box(foil, metal, side * 0.45, 0.09, mid + 0.15, 0.019, 0.014, 0.32);
    box(foil, ink, side * 0.43, 0.065, mid - 0.176, 0.05, 0.024, 0.046);
  }
  box(foil, ink, 0, 0.08, mid + 0.346, 0.987, 0.017, 0.041);
  box(
    foil,
    kind === "flap" ? ink : orange,
    0,
    0.065,
    mid - 0.211,
    0.987,
    0.018,
    0.064,
  ).rotation.x = -0.14;
  return root;
}

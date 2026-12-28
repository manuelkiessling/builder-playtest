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
  if (kind === "gearbox" || kind === "differential") {
    const split = kind === "differential";
    if (split) bar(root, metal, 0, 0, 0, 0.323, 0.58, 12);
    else box(root, ink, 0, -0.05, 0, 0.68, 0.52, 0.7);
    for (const side of [-1, 1]) {
      const axle = group(root);
      axle.name = side === 1 ? "output" : "opposite";
      bar(axle, metal, side * 0.36, 0, 0, 0.1, 0.29);
      bar(
        axle,
        split || side === 1 ? mint : orange,
        side * 0.44,
        0,
        0,
        0.148,
        0.087,
        12,
      );
      box(axle, ink, side * 0.44, 0.145, 0, 0.07, 0.028, 0.045);
      const r = split ? 0.31 : side === 1 ? 0.285 : 0.21;
      bar(axle, split ? ink : metal, side * 0.16, 0, 0, r, 0.09, 16);
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8;
        box(
          axle,
          split ? metal : orange,
          side * 0.16,
          r * Math.sin(a),
          r * Math.cos(a),
          0.098,
          0.06,
          0.06,
        ).rotation.x = -a;
      }
    }
    if (split) {
      const pinion = group(root);
      pinion.name = "pinion";
      tube(pinion, metal, 0, 0, -0.36, 0.119, 0.3).rotation.x = Math.PI / 2;
      tube(pinion, orange, 0, 0, -0.44, 0.167, 0.07).rotation.x = Math.PI / 2;
      box(pinion, ink, 0.16, 0, -0.44, 0.04, 0.06, 0.07);
    } else {
      for (let j = -2; j <= 2; j++)
        box(root, metal, j * 0.12, -0.08, -0.36, 0.035, 0.34, 0.04);
      box(root, pale, 0, -0.29, 0, 0.72, 0.08, 0.74);
    }
    return root;
  }
  if (kind === "brake") {
    const axle = group(root);
    axle.name = "spindle";
    bar(axle, ink, 0, 0, 0, 0.106, 1.01);
    bar(axle, pale, 0, 0, 0, 0.387, 0.073, 48);
    bar(axle, metal, 0, 0, 0, 0.192, 0.2, 12);
    for (let i = 0; i < 20; i++)
      bar(
        axle,
        ink,
        0,
        0.31 * Math.sin((i * Math.PI) / 10),
        0.31 * Math.cos((i * Math.PI) / 10),
        0.022,
        0.08,
        8,
      );
    box(root, orange, 0, 0.33, 0, 0.32, 0.15, 0.38);
    for (const side of [-1, 1]) {
      const pad = box(root, ink, side * 0.1, 0.27, 0, 0.07, 0.16, 0.3);
      pad.name = side > 0 ? "padA" : "padB";
    }
    return root;
  }
  if (kind === "suspension") {
    tube(root, ink, 0, 0.37, 0, 0.28, 0.135);
    tube(root, metal, 0, 0.16, 0, 0.095, 0.48);
    const coil = group(root);
    coil.name = "coil";
    coil.position.y = 0.32;
    const points = Array.from(
      { length: 145 },
      (_, j) =>
        new T.Vector3(
          0.19 * Math.sin((j * Math.PI) / 12),
          (-0.68 * j) / 144,
          0.19 * Math.cos((j * Math.PI) / 12),
        ),
    );
    coil.add(
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 144, 0.037, 8),
        new T.MeshStandardMaterial({ color: orange, roughness: 0.42 }),
      ),
    );
    const piston = group(root);
    piston.name = "piston";
    tube(piston, metal, 0, -0.36, 0, 0.245, 0.081);
    tube(piston, pale, 0, -0.12, 0, 0.058, 0.77);
    return root;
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
  if (kind === "rudder") {
    const surface = engineeringPart("flap", palette);
    surface.rotation.z = Math.PI / 2;
    return surface;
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

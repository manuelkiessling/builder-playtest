import { box, group } from "./shapes.js";
import { batch } from "./art.js";

// Surface markings use the same metre coordinates as the contact model.
// In this frame an observer looking north (+Z) sees +X to the left.
export function markGround(
  scene,
  { runways, circuit: c, lane, pad },
  white,
  yellow,
  red,
  dark,
) {
  const root = group(scene);
  const paint = (x, z, w, d, color = white, yaw = 0) => {
    box(root, color, x, 0.022, z, w, 0.01, d).rotation.y = yaw;
  };
  for (const r of runways) {
    for (const side of [-1, 1]) {
      const edge = r.x + side * (r.width / 2 - 0.65);
      for (let z = r.start; z < r.end; z += 4) {
        if (Math.abs(z + 2) > 6 && Math.abs(z + 2 - c.end) > 6)
          paint(edge, z + 2, 0.28, 4);
        if (
          (z - r.start) % 20 === 0 &&
          Math.abs(z) > 6 &&
          Math.abs(z - c.end) > 6
        ) {
          box(root, dark, edge + side * 1.6, 0.1, z, 0.38, 0.2, 0.38);
          box(
            root,
            z > r.end - 50 ? red : white,
            edge + side * 1.6,
            0.24,
            z,
            0.29,
            0.12,
            0.29,
          );
        }
      }
      // Threshold bars, aiming blocks and reciprocal runway designators.
      const threshold = group(root, r.x, 0, side > 0 ? r.start : r.end);
      if (side < 0) threshold.rotation.y = Math.PI;
      const bar = (x, z, w, d) =>
        box(threshold, white, x, 0.025, z, w, 0.01, d);
      bar(0, 1, r.width - 1, 0.55);
      for (const sign of [-1, 1]) {
        for (let k = 0; k < 5; k++) bar(sign * (2.15 + 2.55 * k), 9, 1.31, 11);
        bar(8 * sign, 48, 2.4, 11);
        for (const m of [80, 110]) bar(sign * 8, m, 0.76, 6);
      }
      const digits = side > 0 ? ["abcdg", "acdefg"] : ["bc", "abcdefg"];
      for (const [i, digit] of digits.entries()) {
        const x = 3.1 - i * 6.2;
        for (const [j, key] of [..."agd"].entries())
          if (digit.includes(key)) bar(x, 29 - 5 * j, 4.2, 0.88);
        for (const [j, key] of [..."bcfe"].entries())
          if (digit.includes(key))
            bar(x + (j < 2 ? -1.68 : 1.68), 26.5 - (j % 2) * 5, 0.84, 4.6);
      }
    }
    for (let z = r.start + 40; z < r.end - 35; z += 12) paint(r.x, z, 0.36, 6);
  }
  // A flat taxiway leads to the circular test pad, and to the oval circuit.
  for (const z of [0, c.end])
    for (let x = -70; x <= 137; x += 5) {
      if (Math.abs(x) > 17) paint(x, z, 4.8, 0.2, yellow, 0);
    }
  for (let z = 6; z < 221; z += 6) {
    for (const side of [-1, 1]) paint(c.x + side * c.radius, z, 0.17, 3);
    if (Math.abs(z - pad.z) > pad.radius) paint(pad.x, z, 0.17, 3, yellow);
  }
  function ring(cx, cz, radius, start, end, n, width, striped) {
    const step = (end - start) / n;
    for (let j = 0; j < n; j++) {
      const a = start + step * (j + 0.5);
      paint(
        cx + radius * Math.cos(a),
        cz + radius * Math.sin(a),
        width,
        radius * step * 1.01,
        striped && j % 2 ? red : white,
        -a,
      );
    }
  }
  for (const end of [true, false]) {
    const start = end ? 0 : Math.PI;
    for (const s of [-1, 1])
      ring(
        c.x,
        end ? c.end : c.start,
        c.radius + s * (c.width / 2 - 0.56),
        start,
        start + Math.PI,
        64,
        0.88,
        true,
      );
  }
  for (const radius of [10, 20, 30])
    ring(pad.x, pad.z, radius, 0, Math.PI * 2, 72, 0.22, false);
  for (const dx of [-4, 4]) paint(pad.x + dx, pad.z, 1.7, 13);
  paint(pad.x, pad.z, 8, 1.7);
  // The two-metre humps follow the same profile the tires sample.
  for (let z = lane.start; z < lane.end; z += lane.spacing) {
    const amplitude = lane.amplitude(z),
      step = lane.length / 8;
    for (let j = 0; j < 8; j++) {
      const rise = (i) => amplitude * Math.sin((i * Math.PI) / 8) ** 2;
      const a = rise(j),
        b = rise(j + 1);
      box(
        root,
        j < 2 || j > 5 ? yellow : dark,
        lane.x,
        0.01 + (a + b) / 2,
        z + (j + 0.5) * step,
        lane.width,
        0.014,
        Math.hypot(step, b - a),
      ).rotation.x = -Math.atan2(b - a, step);
    }
  }
  // Decals must stay above the pavement, even at shallow viewing angles.
  // Use local copies so the depth bias never propagates to vehicle materials.
  batch(root);
  for (const mesh of root.children) {
    mesh.castShadow = false;
    mesh.material = mesh.material.clone();
    mesh.material.polygonOffset = true;
    mesh.material.polygonOffsetFactor = -0.08;
    mesh.material.polygonOffsetUnits = -3;
  }
}

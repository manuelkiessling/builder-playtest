import { dimensions, portNeighbor, specFor } from "./assembly.js";
import { parts, dirs, stats, blocked } from "./structure.js";

export const gravity = 9.81;

import { transmission } from "./transmission.js";
// Integrate a projected rectangle union. Each strip contributes the largest
// local drag coefficient once, even with many nested shells. Lifting surfaces
// carry their own drag polar and are excluded here.
function projectedDrag(nodes, axis) {
  const u = (axis + 1) % 3,
    v = (axis + 2) % 3;
  const rects = nodes
    .filter((n) => n.spec.drag > 0)
    .map((n) => ({
      x: n.arm[u] - n.size[u] / 2,
      end: n.arm[u] + n.size[u] / 2,
      lo: n.arm[v] - n.size[v] / 2,
      hi: n.arm[v] + n.size[v] / 2,
      cd: n.spec.drag,
    }));
  const edges = [...new Set(rects.flatMap((r) => [r.x, r.end]))].sort(
    (a, b) => a - b,
  );
  let area = 0;
  for (let j = 1; j < edges.length; j++) {
    const strip = rects.filter((r) => r.x < edges[j] && r.end > edges[j - 1]);
    const y = [...new Set(strip.flatMap((r) => [r.lo, r.hi]))].sort(
      (a, b) => a - b,
    );
    for (let i = 1; i < y.length; i++) {
      let max = 0;
      for (const r of strip)
        if (r.lo < y[i] && r.hi > y[i - 1]) max = Math.max(r.cd, max);
      area += max * (y[i] - y[i - 1]) * (edges[j] - edges[j - 1]);
    }
  }
  return area;
}
export function mechanisms(blocks) {
  const nodes = blocks.map((b, i) => {
    const spec = specFor(b),
      dir = b.dir ?? 0,
      [x, , z] = dirs[dir];
    const at = (dx, dz) => portNeighbor(blocks, b, [dx, 0, dz]);
    return {
      i,
      spec,
      size: dimensions(b),
      dir,
      x,
      z,
      blocked: blocked(blocks, b),
      sides: [at(z, -x), at(-z, x)],
      back: at(-x, -z),
      links: [],
      network: -1,
    };
  });
  const { shafts, segments } = transmission(nodes);

  for (const wheel of nodes.filter((n) => n.spec.ground)) {
    let prev = wheel;
    const stack = [];
    for (
      let n = nodes[wheel.links[0]];
      n?.spec.axle === "through" && !stack.includes(n);
    ) {
      stack.push(n);
      const next = nodes[n.links.find((i) => i !== prev.i)];
      prev = n;
      n = next;
    }
    // Only one hub can claim a given strut or knuckle.
    for (const n of stack)
      if (n.spec.spring || n.spec.steer) {
        const slot = n.spec.spring ? "strut" : "knuckle";
        if (n.wheel != null || (wheel[slot] != null && wheel[slot] !== n.i)) {
          n.issue = "ambiguous";
          continue;
        }
        wheel[slot] = n.i;
        n.wheel = wheel.i;
      }
  }
  for (const a of nodes) {
    if (a.spec.spring && a.wheel == null) a.issue = "noSpringWheel";
    if (a.spec.area || a.spec.finArea) {
      const flap = nodes[a.back];
      if (
        flap?.spec.flap &&
        !!flap.spec.vertical === !!a.spec.finArea &&
        flap.dir === a.dir
      ) {
        a.hinge = flap.i;
        flap.panel = a.i;
      }
    }
  }
  for (const node of nodes) {
    const { spec, network } = node,
      shaft = shafts[network];
    if (spec.torque && !shaft.hubs.length) node.issue = "noHub";
    if (
      spec.steer &&
      node.wheel == null &&
      !node.links.some((j) => nodes[j].knuckle === node.i)
    )
      node.issue = "noWheel";
    if (spec.flap && node.panel === undefined) node.issue = "noPanel";
    if (spec.ground) {
      node.driven = !!shaft?.motors.length;
    }
  }
  const { center, mass } = stats(blocks);
  const inertia = [0, 0, 0];
  for (const n of nodes) {
    n.arm = blocks[n.i].pos.map((v, k) => v - center[k]);
    for (let k = 0; k < 3; k++)
      inertia[k] +=
        n.spec.mass *
        ((n.size[(k + 1) % 3] ** 2 + n.size[(k + 2) % 3] ** 2) / 12 +
          n.arm[(k + 1) % 3] ** 2 +
          n.arm[(k + 2) % 3] ** 2);
  }
  const wheels = nodes.filter((n) => n.spec.ground);
  const drag = [0, 1, 2].map((axis) => projectedDrag(nodes, axis));
  for (const n of nodes) {
    if (n.spec.ground && n.knuckle != null) {
      const axis = n.dir % 2 ? 0 : 2,
        side = 2 - axis;
      const fixed = wheels.filter(
        (w) => w.knuckle == null && w.dir % 2 === n.dir % 2,
      );
      if (!fixed.length) continue;
      const pivot = fixed.reduce((s, w) => s + w.arm[axis], 0) / fixed.length;
      const base = n.arm[axis] - pivot;
      if (Math.abs(base) > 0.1)
        n.ackermann =
          ((n.arm[side] -
            fixed.reduce((s, w) => s + w.arm[side], 0) / fixed.length) /
            base) *
          (axis === 2 ? 1 : -1);
    }
  }
  // Ground rotation about the aft contact line ends at the first tail strike.
  const floor = (n) =>
    n.arm[1] - n.size[1] / 2 - (nodes[n.strut]?.spec.travel ?? 0) / 2;
  const bottom = Math.min(...nodes.map(floor));
  const aft = Math.min(
    ...wheels.filter((n) => floor(n) <= bottom + 0.001).map((n) => n.arm[2]),
  );
  const rotation =
    aft < 0 && wheels.some((n) => n.arm[2] > 0)
      ? {
          aft,
          stop: Math.min(
            0.25,
            ...nodes
              .filter((n) => !n.spec.ground && n.arm[2] - n.size[2] / 2 < aft)
              .map((n) =>
                Math.atan2(floor(n) - bottom, aft - n.arm[2] + n.size[2] / 2),
              ),
          ),
        }
      : null;
  return {
    rotation,
    drag,
    nodes,
    shafts,
    segments,
    mass,
    center,
    inertia,
    weight: mass * gravity,
    contacts: wheels.length,
  };
}

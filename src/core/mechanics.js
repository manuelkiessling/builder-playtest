import { parts, dirs, stats, blocked } from "./structure.js";

export const gravity = 9.81;

import { transmission } from "./transmission.js";
export function mechanisms(blocks) {
  const cells = new Map(blocks.map((b, i) => [b.pos.join(), i]));
  const nodes = blocks.map((b, i) => {
    const spec = parts[b.id],
      dir = b.dir ?? 0,
      [x, , z] = dirs[dir];
    const at = (dx, dz) =>
      cells.get([b.pos[0] + dx, b.pos[1], b.pos[2] + dz].join());
    return {
      i,
      spec,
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
  for (const a of nodes) {
    if (a.spec.spring) {
      const [x, y, z] = blocks[a.i].pos;
      const wheel = nodes[cells.get([x, y - 1, z].join())];
      if (wheel?.spec.ground) {
        wheel.strut = a.i;
        a.wheel = wheel.i;
      } else a.issue = "noSpringWheel";
    }
    if (a.spec.area) {
      const flap = nodes[a.back];
      if (flap?.spec.flap && flap.dir === a.dir) {
        a.hinge = flap.i;
        flap.panel = a.i;
      }
    }
  }
  for (const node of nodes) {
    const { spec, network } = node,
      shaft = shafts[network];
    if (spec.torque && !shaft.hubs.length) node.issue = "noHub";
    if (spec.steer && !node.links.some((j) => nodes[j].knuckle === node.i))
      node.issue = "noWheel";
    if (spec.flap && node.panel === undefined) node.issue = "noPanel";
    if (spec.ground) {
      node.driven = !!shaft?.motors.length;
      if (blocks[node.i].pos[1] !== 0) node.issue = "airborne";
    }
  }
  const { center, mass } = stats(blocks);
  const inertia = [0, 0, 0];
  for (const n of nodes) {
    n.arm = blocks[n.i].pos.map((v, k) => v - center[k]);
    for (let k = 0; k < 3; k++)
      inertia[k] +=
        n.spec.mass *
        (1 / 6 + n.arm[(k + 1) % 3] ** 2 + n.arm[(k + 2) % 3] ** 2);
  }
  return {
    nodes,
    shafts,
    segments,
    mass,
    center,
    inertia,
    weight: mass * gravity,
    contacts: nodes.filter((n) => n.spec.ground && blocks[n.i].pos[1] === 0)
      .length,
  };
}

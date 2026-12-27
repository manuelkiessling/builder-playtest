import { parts, dirs, stats, blocked } from "./structure.js";

export const gravity = 9.81;

// One mechanical port on each side of the local X axis. A hub terminates
// the shaft, a knuckle transmits rotation and also sets the adjacent hub's angle.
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
  const shafts = [];
  for (const a of nodes) {
    if (a.spec.axle) {
      for (const j of a.sides) {
        const b = nodes[j];
        if (
          !b?.spec.axle ||
          a.dir % 2 !== b.dir % 2 ||
          (a.spec.ground && b.spec.ground)
        )
          continue;
        a.links.push(j);
      }
    }
    if (a.spec.area) {
      const flap = nodes[a.back];
      if (flap?.spec.flap && flap.dir === a.dir) {
        a.hinge = flap.i;
        flap.panel = a.i;
      }
    }
  }
  // A terminal hub cannot join two independent shafts or two steering servos.
  for (const n of nodes) {
    if (!n.spec.ground) continue;
    if (n.links.length > 1) {
      n.issue = "ambiguous";
      for (const i of n.links)
        nodes[i].links = nodes[i].links.filter((j) => j !== n.i);
      n.links = [];
    } else if (nodes[n.links[0]]?.spec.steer) n.knuckle = n.links[0];
  }
  for (const start of nodes) {
    if (!start.spec.axle || start.spec.ground || start.network !== -1) continue;
    const group = { motors: [], hubs: [], members: [], axis: start.dir % 2 };
    const index = shafts.push(group) - 1,
      queue = [start];
    while (queue.length) {
      const node = queue.pop();
      if (node.network !== -1) continue;
      node.network = index;
      node.sign = node.dir >= 2 ? -1 : 1;
      group.members.push(node.i);
      if (node.spec.torque) group.motors.push(node.i);
      if (node.spec.ground) group.hubs.push(node.i);
      else for (const i of node.links) queue.push(nodes[i]);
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
    mass,
    center,
    inertia,
    weight: mass * gravity,
    contacts: nodes.filter((n) => n.spec.ground && blocks[n.i].pos[1] === 0)
      .length,
  };
}

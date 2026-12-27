// Rigid ports share one angular velocity. A gearbox and an open differential
// instead contribute one ideal constraint each. All velocities use the same
// sign convention per world-aligned shaft (+X or -Z in the build frame).
export function transmission(nodes) {
  const parent = [];
  const root = (i) => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const join = (i, j) => {
    parent[root(i)] = root(j);
  };
  for (const n of nodes) {
    const p = n.spec;
    if (!p.axle) continue;
    n.sign = n.dir >= 2 ? -1 : 1;
    n.neighbors = p.differential ? [...n.sides, n.back] : n.sides;
    n.ports = n.neighbors.map(() => parent.push(parent.length) - 1);
  }
  for (const n of nodes) {
    if (!n.ports) continue;
    n.edges = [];
    n.neighbors.forEach((j, k) => {
      const other = nodes[j],
        reverse = other?.neighbors?.indexOf(n.i);
      if (!(reverse >= 0) || (n.spec.ground && other.spec.ground)) return;
      n.edges.push({ j, k, reverse });
    });
    if (n.spec.ground && n.edges.length > 1) n.issue = "ambiguous";
  }
  for (const n of nodes) {
    if (!n.ports) continue;
    if (!n.spec.differential && !n.spec.ratios) join(...n.ports);
    if (n.issue) continue;
    for (const { j, k, reverse } of n.edges) {
      if (nodes[j].issue) continue;
      join(n.ports[k], nodes[j].ports[reverse]);
      n.links.push(j);
      if (n.spec.ground && nodes[j].spec.steer) n.knuckle = j;
    }
  }
  const segments = [],
    ids = new Map(),
    shafts = [];
  for (const n of nodes) {
    if (!n.ports) continue;
    n.ports = n.ports.map((i) => {
      const key = root(i);
      if (!ids.has(key)) ids.set(key, segments.push({ inertia: 0 }) - 1);
      return ids.get(key);
    });
    for (const i of new Set(n.ports))
      segments[i].inertia += n.spec.inertia ?? (n.spec.torque ? 0.12 : 0.035);
    if (n.network >= 0 || (n.spec.ground && !n.links.length)) continue;
    const group = { members: [], motors: [], hubs: [], axis: n.dir % 2 };
    const network = shafts.push(group) - 1;
    const queue = [n];
    while (queue.length) {
      const a = queue.pop();
      if (a.network >= 0) continue;
      a.network = network;
      group.members.push(a.i);
      if (a.spec.ground) group.hubs.push(a.i);
      if (a.spec.torque) group.motors.push(a.i);
      for (const j of a.links) queue.push(nodes[j]);
    }
  }
  return { segments, shafts };
}

export function startDrive(rig, s, data, dt) {
  const inv = rig.segments.map((p) => 1 / p.inertia);
  const w = inv.map((v, k) => (s.speeds?.[k] || 0) / (1 + 0.006 * v * dt));
  const rows = [];
  for (const n of rig.nodes) {
    if (!n.ports) continue;
    const i = n.ports[0],
      p = n.spec,
      m = data[n.i];
    if (p.torque) {
      const u = m.drive * n.sign;
      m.torque =
        p.torque *
        (u - Math.abs(u) * Math.max(-1, Math.min(1, w[i] / p.noLoad)));
      w[i] += inv[i] * dt * m.torque;
    }
    let coeff,
      limit = Infinity;
    if (p.ratios) {
      const target = Math.round(m.drive * (p.ratios.length - 1));
      m.gear = 1 + Math.max(0, Math.min(p.ratios.length - 1, target));
      m.ratio = p.ratios[m.gear - 1];
      coeff = [-m.ratio, 1];
    } else if (p.differential) {
      // A quarter turn exchanges the local axle and pinion reference axes.
      coeff = [-0.5, -0.5, n.dir % 2 ? -1 : 1];
    } else if (p.brake) {
      limit = p.brake * Math.abs(m.drive) * dt;
      coeff = [1];
    } else continue;
    const ports = n.ports.slice(0, coeff.length);
    let denom = 0;
    for (let k = 0; k < ports.length; k++)
      for (let j = 0; j < ports.length; j++)
        if (ports[k] === ports[j]) denom += coeff[k] * coeff[j] * inv[ports[k]];
    if (denom > 0) rows.push({ m, ports, coeff, denom, limit, impulse: 0 });
  }
  // Project J*w=0 using impulses along J^T. Reciprocal torques do no net
  // work across an ideal gear pair. Brakes can only remove kinetic energy.
  function solve() {
    for (const row of rows) {
      const { ports, coeff, limit } = row;
      let error = 0;
      for (let k = 0; k < ports.length; k++) error += coeff[k] * w[ports[k]];
      const impulse = Math.max(
        -limit,
        Math.min(limit, row.impulse - error / row.denom),
      );
      for (let k = 0; k < ports.length; k++)
        w[ports[k]] += inv[ports[k]] * coeff[k] * (impulse - row.impulse);
      row.impulse = impulse;
    }
  }
  function finish() {
    // Close the internal constraints after the final tire impulse.
    if (rows.length > 1) for (let k = 0; k < 48; k++) solve();
    s.speeds = w;
    for (const n of rig.nodes) {
      if (!n.ports) continue;
      const m = data[n.i];
      m.omega = w[n.ports[0]];
      if (n.spec.ground) m.spin = n.sign * m.omega;
      if (n.spec.ratios || n.spec.differential)
        m.rpmPorts = n.ports.map((k) => (w[k] * 30) / Math.PI);
    }
    for (const row of rows) {
      row.m.portTorque = row.coeff.map((c) => (c * row.impulse) / dt);
      if (isFinite(row.limit))
        row.m.brakeTorque = Math.abs(row.m.portTorque[0]);
    }
  }
  return { w, inv, solve, finish };
}

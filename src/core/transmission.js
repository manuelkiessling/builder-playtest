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
      // Constant torque up to base speed, then constant electrical power.
      // Fade at the winding speed limit. Opposing current still brakes.
      const speed = Math.max(0, Math.sign(u) * w[i]);
      const available = Math.min(p.torque, (900 * p.load) / Math.max(1, speed));
      m.torque =
        u * available * Math.min(1, Math.max(0, (1 - speed / p.noLoad) * 8));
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
    rows.push({ m, ports, coeff, limit, impulse: 0 });
  }
  // Orthogonalize ideal shaft constraints in the inverse-inertia metric.
  // A light pinion between a heavy axle and a high-ratio gearbox makes
  // sequential projection converge too slowly, especially with large tyres.
  const basis = [];
  const brakes = rows.filter((r) => Number.isFinite(r.limit));
  for (const [index, row] of rows.entries()) {
    if (Number.isFinite(row.limit)) continue;
    const axis = new Float64Array(w.length),
      weights = new Float64Array(rows.length);
    row.ports.forEach((p, k) => {
      axis[p] += row.coeff[k];
    });
    weights[index] = 1;
    for (const q of basis) {
      let scale = 0;
      for (let j = 0; j < w.length; j++) scale += axis[j] * inv[j] * q.axis[j];
      scale /= q.norm;
      for (let j = 0; j < w.length; j++) axis[j] -= scale * q.axis[j];
      for (let j = 0; j < rows.length; j++) weights[j] -= scale * q.weights[j];
    }
    const norm = axis.reduce((sum, a, i) => sum + a * a * inv[i], 0);
    if (norm > 1e-12) basis.push({ axis, weights, norm });
  }
  function solve() {
    for (const brake of brakes) {
      const i = brake.ports[0];
      const impulse = Math.max(
        -brake.limit,
        Math.min(brake.limit, brake.impulse - w[i] / inv[i]),
      );
      w[i] += inv[i] * (impulse - brake.impulse);
      brake.impulse = impulse;
    }
    for (const { axis, weights, norm } of basis) {
      let error = 0;
      for (let i = 0; i < w.length; i++) error += axis[i] * w[i];
      const impulse = -error / norm;
      for (let i = 0; i < w.length; i++) w[i] += inv[i] * axis[i] * impulse;
      for (let i = 0; i < rows.length; i++)
        rows[i].impulse += weights[i] * impulse;
    }
  }
  function finish() {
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

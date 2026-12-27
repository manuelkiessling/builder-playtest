import { dirs, stats, demandFor } from "./structure.js";
import { mechanisms, gravity } from "./mechanics.js";
const limit = (v, m) => Math.max(-m, Math.min(m, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const rad = Math.PI / 180;
// Local +Z forward, +X left. Yaw left, pitch nose up, roll left edge up.
// Columns of Ry(yaw) Rx(-pitch) Rz(roll), shared with the view contract.
export function bodyAxes(s) {
  const c = Math.cos(s.angle),
    d = Math.sin(s.angle),
    p = Math.cos(s.pitch || 0),
    q = Math.sin(s.pitch || 0),
    r = Math.cos(s.roll || 0),
    t = Math.sin(s.roll || 0);
  return [
    [c * r - d * q * t, p * t, -d * r - c * q * t],
    [-c * t - d * q * r, p * r, d * t - c * q * r],
    [d * p, q, c * p],
  ];
}
export function transform(axes, v) {
  return [0, 1, 2].map(
    (k) => axes[0][k] * v[0] + axes[1][k] * v[1] + axes[2][k] * v[2],
  );
}
// Positions in the motion record measure displacement of the centre of mass.
// Rotate the whole assembly about it, even when the initial build is asymmetric.
export function originOffset(s, center) {
  const pivot = [center[0], center[1] + 0.5, center[2]];
  const rotated = transform(bodyAxes(s), pivot);
  return pivot.map((v, k) => v - rotated[k]);
}
export function step(blocks, s, dt, signals, rig = mechanisms(blocks)) {
  const { nodes, shafts, mass, inertia, contacts } = rig;
  const { rate } = stats(blocks, signals);
  const axes = bodyAxes(s),
    v = [s.vx, s.vy, s.vz],
    local = axes.map((a) => dot(a, v));
  const force = [0, 0, 0],
    moment = [0, 0, 0],
    grounded = s.y <= 0.001;
  const pitch = s.pitch || 0,
    roll = s.roll || 0,
    wx = -(s.pitchRate || 0),
    wy = s.yawRate || 0,
    wz = s.rollRate || 0;
  function velocity([x, y, z]) {
    return [
      local[0] + wy * z - wz * y,
      local[1] + wz * x - wx * z,
      local[2] + wx * y - wy * x,
    ];
  }
  function apply(i, fx, fy, fz) {
    const [x, y, z] = nodes[i].arm;
    data[i].force = Object.freeze([fx, fy, fz]);
    force[0] += fx;
    force[1] += fy;
    force[2] += fz;
    moment[0] += y * fz - z * fy;
    moment[1] += z * fx - x * fz;
    moment[2] += x * fy - y * fx;
  }
  s.light = 0;
  s.lift = 0;
  const data = nodes.map((n) => {
    const drive = n.blocked ? 0 : demandFor(blocks[n.i], signals) * rate;
    const target = n.issue
      ? 0
      : ((n.spec.flap || 0) - (n.spec.steer || 0)) * drive * rad;
    const prev = s.parts?.[n.i]?.angle ?? 0;
    return { angle: prev + limit(target - prev, dt * 2.7), drive };
  });
  // Torque-speed curve, shaft inertia and reaction torque at the contact patch.
  // A component has one angular velocity. Adding hubs shares its available torque.
  const rotors = shafts.map((group) => {
    const omega = s.parts?.[group.members[0]]?.omega ?? 0;
    let torque = 0;
    for (const i of group.motors) {
      const n = nodes[i],
        u = data[i].drive * n.sign;
      data[i].torque =
        n.spec.torque * (u - Math.abs(u) * limit(omega / n.spec.noLoad, 1));
      torque += data[i].torque;
    }
    return { omega, torque: torque - omega * 0.075 };
  });
  for (const n of nodes) {
    const { i, spec, arm, x, z } = n,
      m = data[i];
    s.light += (spec.light || 0) * m.drive;
    if (spec.force)
      apply(i, ...dirs[n.dir].map((k) => k * m.drive * spec.force));
    if (spec.ground) {
      m.angle = data[n.knuckle]?.angle ?? 0;
      const a = (n.dir * Math.PI) / 2 + m.angle,
        c = Math.cos(a),
        d = Math.sin(a);
      const [vx, , vz] = velocity(arm),
        speed = d * vx + c * vz;
      const shaft = rotors[n.network],
        radius = spec.radius;
      const contact = grounded && blocks[i].pos[1] === 0;
      m.spin = shaft
        ? shaft.omega * n.sign
        : contact
          ? speed / radius
          : (s.parts?.[i]?.spin ?? 0) * Math.exp(-dt * 0.2);
      if (!contact) continue;
      const grip = (1.35 * rig.weight) / contacts;
      const traction = shaft ? limit((m.spin * radius - speed) * 19, grip) : 0;
      const side = limit(
        (-(vx * c - vz * d) * mass * 11) / contacts,
        Math.sqrt(Math.max(0, grip ** 2 - traction ** 2)),
      );
      if (shaft) shaft.torque -= traction * radius * n.sign;
      m.traction = traction;
      apply(i, traction * d + side * c, 0, traction * c - side * d);
    }
    if (spec.area || spec.finArea) {
      const [vx, up, vz] = velocity(arm);
      const forward = x * vx + z * vz,
        cross = z * vx - x * vz;
      if (spec.finArea) {
        const side =
          -0.5 *
          1.225 *
          spec.finArea *
          cross *
          Math.hypot(forward, cross) *
          1.6;
        apply(i, z * side, 0, -x * side);
      }
      if (!spec.area) continue;
      if (forward <= 0) {
        m.lift = 0;
        m.drag = 0;
        m.stalled = false;
        continue;
      }
      const speed = Math.hypot(forward, up),
        q = 0.5 * 1.225 * speed ** 2 * spec.area;
      const flap = data[n.hinge]?.angle ?? 0;
      const alpha = spec.incidence - Math.atan2(up, forward) + flap * 0.55;
      const stall = Math.max(0, Math.abs(alpha) - 0.29);
      const cl = limit(5.1 * alpha, 1.48) / (1 + stall * 6);
      const lift = q * cl,
        drag =
          q *
          (0.032 +
            0.064 * cl ** 2 +
            0.32 * flap ** 2 +
            0.5 * Math.sin(stall) ** 2);
      const axial = -(drag * forward + lift * up) / speed;
      m.lift = (lift * forward - drag * up) / speed;
      m.drag = drag;
      m.stalled = stall > 0;
      // Vertical share of the aerodynamic force in the world frame.
      s.lift += axes[1][1] * m.lift + axial * (x * axes[0][1] + z * axes[2][1]);
      apply(i, axial * x, m.lift, axial * z);
    }
  }
  shafts.forEach((g, k) => {
    const r = rotors[k],
      omega =
        r.omega +
        (dt * r.torque) /
          (0.18 + 0.16 * g.hubs.length + 0.04 * g.members.length);
    for (const i of g.members) {
      data[i].omega = omega;
      if (nodes[i].spec.ground) data[i].spin = omega * nodes[i].sign;
    }
  });
  s.parts = data;
  const world = transform(axes, force);
  s.yawRate = limit(
    (wy + (dt * moment[1]) / inertia[1]) *
      Math.exp(-dt * (grounded ? 1.1 : 1.55)),
    2.4,
  );
  s.angle += s.yawRate * dt;
  // Simplified ground support and bounded attitude for the small play area.
  if (!grounded || s.vy > 0) {
    s.pitchRate = limit(
      (-wx + dt * (-moment[0] / inertia[0] - pitch * 2.4)) *
        Math.exp(-dt * 3.1),
      1.6,
    );
    s.rollRate = limit(
      (wz + dt * (moment[2] / inertia[2] - roll * 1.8)) * Math.exp(-dt * 2.6),
      2,
    );
    s.pitch = limit(pitch + s.pitchRate * dt, 0.88);
    s.roll = limit(roll + s.rollRate * dt, 1.12);
  } else {
    s.pitchRate = s.rollRate = 0;
    s.pitch = s.roll = 0;
  }
  const friction = grounded ? (contacts ? 0.23 : 0.54) : 0.14;
  s.vx += dt * (world[0] / mass - s.vx * friction);
  s.vz += dt * (world[2] / mass - s.vz * friction);
  s.vy += dt * (world[1] / mass - gravity - s.vy * 0.45);
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.z += s.vz * dt;
  if (s.y < 0) {
    s.y = 0;
    s.vy = Math.max(0, s.vy);
  }
  s.offset = originOffset(s, rig.center);
  s.range = Math.max(s.range, Math.hypot(s.x, s.z));
  s.height = Math.max(s.height, s.y);
  s.t += dt;
}

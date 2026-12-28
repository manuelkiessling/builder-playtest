import { dirs, stats, demandFor } from "./structure.js";
import { mechanisms, gravity } from "./mechanics.js";
import { groundStep } from "./ground.js";
const limit = (v, m) => Math.max(-m, Math.min(m, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const liftSlope = 5.1;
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
export function supportedAxes(s) {
  return bodyAxes({
    ...s,
    pitch: (s.pitch || 0) + (s.tiltZ || 0),
    roll: (s.roll || 0) + (s.tiltX || 0),
  });
}
export function originOffset(s, center) {
  const pivot = [center[0], center[1] + 0.5, center[2]];
  const rotated = transform(supportedAxes(s), pivot);
  return pivot.map((v, k) => v - rotated[k]);
}
export function step(
  blocks,
  s,
  dt,
  signals,
  rig = mechanisms(blocks),
  surface,
) {
  if (!(dt > 0)) return;
  const { nodes, mass, inertia } = rig;
  const { rate } = stats(blocks, signals);
  const axes = bodyAxes(s),
    v = [s.vx, s.vy, s.vz],
    local = axes.map((a) => dot(a, v));
  const force = [0, 0, 0],
    moment = [0, 0, 0],
    grounded = s.y <= 0.001;
  // Euler angle rates are not local angular velocities. Project the
  // world yaw and pitched hinge axes into the body frame for local flow.
  const pitch = s.pitch || 0,
    roll = s.roll || 0,
    cr = Math.cos(roll),
    sr = Math.sin(roll),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch),
    pitchRate = s.pitchRate || 0,
    yawRate = s.yawRate || 0,
    rollRate = s.rollRate || 0,
    wx = -pitchRate * cr + yawRate * cp * sr,
    wy = pitchRate * sr + yawRate * cp * cr,
    wz = rollRate + yawRate * sp;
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
  // Scale the existing roll return with the wings' aerodynamic damping.
  // A wide wing otherwise resists levelling long after the stick centres.
  let rollDamping = 0;
  s.light = 0;
  s.lift = 0;
  const data = nodes.map((n) => {
    const request = demandFor(blocks[n.i], signals);
    // A selector encodes a discrete position. Reduced supply must not
    // silently downshift a gearbox or move its teeth with no actuator power.
    const drive = n.blocked
      ? 0
      : n.spec.ratios
        ? rate > 0
          ? request
          : (s.parts?.[n.i]?.drive ?? 0)
        : request * rate;
    // The rack sets travel. Tyre grip limits the resulting turn, not the input.
    const target = n.issue
      ? 0
      : ((n.spec.flap || 0) - (n.spec.steer || 0)) * rad * drive;
    const prev = s.parts?.[n.i]?.angle ?? 0;
    return { angle: prev + limit(target - prev, dt * 2.7), drive };
  });
  for (const n of nodes) {
    const { i, spec, arm, x, z } = n,
      m = data[i];
    s.light += (spec.light || 0) * m.drive;
    if (spec.force)
      apply(i, ...dirs[n.dir].map((k) => k * m.drive * spec.force));
    if (spec.area || spec.finArea) {
      const [vx, up, vz] = velocity(arm);
      const forward = x * vx + z * vz,
        cross = z * vx - x * vz;
      if (spec.finArea) {
        const speed = Math.hypot(forward, cross);
        if (!speed) continue;
        // The fin sees local sideslip, including yaw at its moment arm.
        // Only the fraction spanned by the hinge receives rudder input.
        const rudder = nodes[n.hinge];
        const deflection =
          rudder && forward > 0
            ? data[n.hinge].angle * Math.min(1, rudder.spec.span / spec.height)
            : 0;
        const slip = Math.atan2(cross, Math.abs(forward));
        const cy = limit(3.2 * (0.55 * deflection - slip), 1.25);
        const cd =
          0.018 + 0.08 * cy ** 2 + 0.32 * deflection ** 2 + Math.sin(slip) ** 2;
        const q = 0.5 * 1.225 * speed ** 2 * spec.finArea;
        // Resolve lift perpendicular to the flow and drag against it.
        const side = (q * (cy * Math.abs(forward) - cd * cross)) / speed;
        const axial =
          (-q * (cy * cross * Math.sign(forward) + cd * forward)) / speed;
        apply(i, z * side + x * axial, 0, -x * side + z * axial);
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
      rollDamping +=
        0.5 * 1.225 * forward * spec.area * liftSlope * arm[0] ** 2;
      const cl = limit(liftSlope * alpha, 1.48) / (1 + stall * 6);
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

  for (let k = 0; k < 3; k++)
    force[k] -= 0.5 * 1.225 * rig.drag[k] * local[k] * Math.abs(local[k]);
  const world = transform(axes, force);
  // Inverse projection of body angular accelerations. On a banked
  // wing an elevator moment changes heading too. The simplified model
  // omits gyroscopic coupling and keeps pitch clear of the pole.
  const pitchAccel = -moment[0] / inertia[0],
    yawAccel = moment[1] / inertia[1];
  const headingAccel = (yawAccel * cr - pitchAccel * sr) / cp;
  s.yawRate = limit(
    (yawRate + dt * headingAccel) * Math.exp(-dt * (grounded ? 0.1 : 1.55)),
    2.4,
  );

  const load = grounded ? Math.max(0, rig.weight - world[1]) : 0;
  // The nose can rise while the aft wheels still carry weight. The
  // ground reaction about the centre of mass opposes the elevator.
  const pivot = load > 0 ? rig.rotation : null;
  const pitchMoment = -moment[0] + (pivot ? pivot.aft * load : 0);
  const pitchInertia = inertia[0] + (pivot ? mass * pivot.aft ** 2 : 0);
  s.pitchRate = limit(
    (pitchRate +
      dt * ((pitchMoment / pitchInertia) * cr + yawAccel * sr - pitch * 2.4)) *
      Math.exp(-dt * 3.1),
    1.6,
  );
  if (!load) {
    s.pitch = limit(pitch + s.pitchRate * dt, 0.88);
    const returnRate = 2.3 + (1.03 * rollDamping) / inertia[2];
    s.rollRate = limit(
      (rollRate +
        dt * (moment[2] / inertia[2] - headingAccel * sp - roll * returnRate)) *
        Math.exp(-dt * 2.6),
      2,
    );
    s.roll = limit(roll + s.rollRate * dt, 1.12);
    if (Math.abs(s.roll) === 1.12) s.rollRate = 0;
    if (Math.abs(s.pitch) === 0.88) s.pitchRate = 0;
  } else {
    const stop = pivot?.stop ?? 0;
    s.pitch = Math.max(0, Math.min(stop, pitch + s.pitchRate * dt));
    if (s.pitch === 0 || s.pitch === stop) s.pitchRate = 0;
    s.rollRate = s.roll = 0;
  }
  const beforeX = s.vx,
    beforeZ = s.vz;
  s.vx += dt * (world[0] / mass);
  s.vz += dt * (world[2] / mass);
  groundStep(blocks, rig, s, data, dt, load, surface);
  s.parts = data;
  const dx = s.vx - beforeX,
    dz = s.vz - beforeZ;
  const blend = 1 - Math.exp(-dt * 12);
  s.ax =
    (1 - blend) * (s.ax || 0) +
    (blend * (axes[0][0] * dx + axes[0][2] * dz)) / dt;
  s.az =
    (1 - blend) * (s.az || 0) +
    (blend * (axes[2][0] * dx + axes[2][2] * dz)) / dt;
  s.angle += s.yawRate * dt;
  s.vy += dt * (world[1] / mass - gravity);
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

import { startDrive } from "./transmission.js";

const tireStiffness = 125000; // N/m at the contact patch
const clamp = (v, b) => Math.max(-b, Math.min(b, v));

// Solve the support plane in heave, roll and pitch. The three unknowns
// minimize elastic energy plus gravitational potential. Only pads under
// compression contribute. Linear damping uses the preceding compression.
function support(pads, load, s, dt, height) {
  let h = s.ride ?? Math.max(...pads.map((p) => p.top)),
    a = s.tiltX || 0,
    b = s.tiltZ || 0;
  const x0 = clamp((-(s.ax || 0) * height) / 9.81, 0.65);
  const z0 = clamp((-(s.az || 0) * height) / 9.81, 0.65);
  const rotating = s.pitch > 0;
  for (let it = 0; it < 32; it++) {
    let f = -load,
      u = -load * x0,
      v = -load * z0,
      xx = 50,
      xz = 0,
      zz = 50,
      xh = 0,
      zh = 0,
      hh = 1;
    for (const p of pads) {
      const { x, z, top, spring, old } = p;
      const travel = spring?.travel || 0;
      const depth = top - h - a * x - b * z;
      // Solve tyre and strut in series. A damper unloading into a dip can
      // extend at its free rebound rate, but cannot pull the tyre down.
      const tire = p.tire || 1250000;
      const damping = (spring?.damping || 0) / dt;
      const k = (spring?.spring || 0) + damping;
      const free = k ? (damping * old) / k : 0;
      const deflection = (tire * depth + damping * old) / (tire + k);
      p.compression = Math.min(travel, Math.max(free, deflection));
      p.normal = tire * Math.max(0, depth - p.compression);
      if (depth < free) continue;
      const slope = deflection >= travel ? tire : (tire * k) / (tire + k);
      f += p.normal;
      u += p.normal * x;
      v += p.normal * z;
      xx += slope * x * x;
      xz += slope * x * z;
      zz += slope * z * z;
      xh += slope * x;
      zh += slope * z;
      hh += slope;
    }
    if (rotating) {
      v = xz = zh = 0;
    }
    if (Math.max(Math.abs(f), Math.abs(u), Math.abs(v)) < 1e-5) break;
    xx -= (xh * xh) / hh;
    xz -= (xh * zh) / hh;
    zz -= (zh * zh) / hh;
    u -= (xh * f) / hh;
    v -= (zh * f) / hh;
    const det = xx * zz - xz * xz;
    const da = clamp((zz * u - xz * v) / det, 0.02),
      db = clamp((xx * v - xz * u) / det, 0.02);
    const na = clamp(a + da, 0.16),
      nb = rotating ? 0 : clamp(b + db, 0.16);
    h += clamp((f - xh * (na - a) - zh * (nb - b)) / hh, 0.025);
    a = na;
    b = nb;
  }
  const total = pads.reduce((sum, p) => sum + p.normal, 0);
  for (const p of pads) p.normal = total ? (p.normal * load) / total : 0;
  s.ride = h;
  s.tiltX = a;
  s.tiltZ = b;
}

export function groundStep(blocks, rig, s, data, dt, load, surface) {
  const drive = startDrive(rig, s, data, dt);
  const pads = [];
  const c = Math.cos(s.angle),
    d = Math.sin(s.angle);
  for (const n of rig.nodes) {
    const {
      i,
      spec,
      arm: [x, , z],
    } = n;
    if (spec.ground) {
      data[i].angle = data[n.knuckle]?.angle ?? 0;
      if (n.ackermann) {
        const t = Math.tan(data[i].angle);
        data[i].angle = Math.atan2(t, Math.max(0.35, 1 - t * n.ackermann));
      }
      const travel = rig.nodes[n.strut]?.spec.travel || 0;
      data[i].extension = travel / 2;
    }
    if (load <= 0) continue;
    const spring = rig.nodes[n.strut]?.spec;
    const px = s.x + c * x + d * z,
      pz = s.z + c * z - d * x;
    const ground = surface?.(px, pz);
    // Average short ripples over a rolling footprint, including the tyre shoulders.
    let bump = ground?.bump || 0;
    if (bump && spec.ground) {
      const yaw = s.angle + (n.dir * Math.PI) / 2 + data[i].angle;
      const fx = Math.sin(yaw),
        fz = Math.cos(yaw);
      const sample = (u, v) =>
        surface(px + u * fx + v * fz, pz + u * fz - v * fx)?.bump || 0;
      const length = 0.46 * spec.radius,
        half = 0.45 * spec.width;
      bump =
        (2 * bump +
          sample(length, 0) +
          sample(-length, 0) +
          sample(0, half) +
          sample(0, -half)) /
        6;
    }
    pads.push({
      x,
      z,
      n,
      spring,
      tire: n.spec.ground ? tireStiffness : 0,
      old: s.parts?.[i]?.compression || 0,
      grip: ground?.grip ?? 1,
      top:
        n.size[1] / 2 -
        blocks[i].pos[1] -
        0.5 +
        bump -
        z * Math.sin(s.pitch) +
        (data[i].extension || 0),
    });
  }
  s.scrape = 0;
  if (pads.length) support(pads, load, s, dt, rig.center[1] + 0.5);
  else {
    s.ride = s.tiltX = s.tiltZ = 0;
  }
  const contacts = [];
  let vx = c * s.vx - d * s.vz,
    vz = d * s.vx + c * s.vz;
  for (const { n, normal, x, z, compression, grip, spring } of pads) {
    const m = data[n.i],
      p = n.spec;
    m.normal = normal;
    if (spring) {
      m.compression = compression;
      m.extension -= compression;
      Object.assign(data[n.strut], {
        compression,
        normal,
        extension: m.extension,
      });
    }
    if (!normal) continue;
    if (!p.ground) s.scrape += normal;
    const heading = (n.dir * Math.PI) / 2 + m.angle;
    const fx = p.ground ? Math.sin(heading) : 0,
      fz = p.ground ? Math.cos(heading) : 1;
    const j = n.ports?.[0],
      radius = p.ground ? p.radius * n.sign : 0;
    // Linear tyre region: lateral force / normal load ≈ −14 tan(α).
    // Longitudinal slip uses the same patch speed with a stiffer tread.
    // Implicit compliance in velocity per impulse keeps light wheels stable.
    const arm = z * fx - x * fz;
    const rollingSpeed = Math.abs(vx * fx + vz * fz + s.yawRate * arm);
    const compliance = p.ground
      ? Math.max(0.7, rollingSpeed) / (normal * dt)
      : 0;
    contacts.push({
      m,
      p,
      j,
      radius,
      fx,
      fz,
      arm,
      side: z * fz + x * fx,
      cap: normal * grip * dt,
      longitudinal: compliance / 18,
      lateral: compliance / 14,
      roll: (p.rolling || 0) * p.radius * normal * dt,
      rolling: 0,
      a: 0,
      b: 0,
    });
  }
  // Vehicle and shafts receive opposite impulses at each patch. Longitudinal
  // and lateral impulses share a Coulomb disk. A stopped shaft can still skid.
  const im = 1 / rig.mass,
    ii = 1 / rig.inertia[1];
  const { w, inv } = drive;
  for (let k = 0; k < 32; k++) {
    for (const q of contacts) {
      const { p, j, radius, fx, fz, arm, side, cap } = q;
      const wheel = p.ground;
      if (wheel) {
        const torque = clamp(q.rolling - w[j] / inv[j], q.roll);
        w[j] += inv[j] * (torque - q.rolling);
        q.rolling = torque;
      }
      const forward =
        vx * fx + vz * fz + s.yawRate * arm - (wheel ? radius * w[j] : 0);
      const lateral = vx * fz - vz * fx + s.yawRate * side;
      const slip = q.longitudinal;
      let a =
        q.a -
        (forward + slip * q.a) /
          (im + ii * arm * arm + (wheel ? radius * radius * inv[j] : 0) + slip);
      let b =
        q.b - (lateral + q.lateral * q.b) / (im + ii * side * side + q.lateral);
      const mag = Math.hypot(a, b);
      const max = cap * (wheel ? p.grip : mag > cap * 0.76 ? 0.59 : 0.76);
      if (mag > max) {
        a *= max / mag;
        b *= max / mag;
      }
      const da = a - q.a,
        db = b - q.b;
      vx += im * (da * fx + db * fz);
      vz += im * (da * fz - db * fx);
      s.yawRate += ii * (da * arm + db * side);
      if (wheel) w[j] -= da * radius * inv[j];
      q.a = a;
      q.b = b;
    }
    drive.solve();
  }
  drive.finish();
  for (const q of contacts) {
    if (q.p.ground) q.m.traction = q.a / dt;
    const [x, y, z] = q.m.force ?? [0, 0, 0];
    q.m.force = Object.freeze([
      x + (q.a * q.fx + q.b * q.fz) / dt,
      y,
      z + (q.a * q.fz - q.b * q.fx) / dt,
    ]);
  }
  s.vx = c * vx + d * vz;
  s.vz = c * vz - d * vx;
}

// Use the same support equation with zero damping rate. A static readout
// must never advance a live bench or alter its spring history.
export function restingLoads(blocks, rig) {
  const pads = rig.nodes.map((n) => {
    const spring = rig.nodes[n.strut]?.spec;
    const [x, , z] = n.arm;
    return {
      x,
      z,
      spring,
      tire: n.spec.ground ? tireStiffness : 0,
      old: 0,
      top: n.size[1] / 2 - blocks[n.i].pos[1] - 0.5 + (spring?.travel ?? 0) / 2,
    };
  });
  support(pads, rig.weight, {}, Infinity, rig.center[1] + 0.5);
  return pads.map(({ normal, compression }) => ({ normal, compression }));
}
